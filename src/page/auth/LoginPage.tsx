import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { doc, getDocFromServer, setDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import {
  checkAccountDocument,
  firebaseErrorCode,
  readAccountDocumentWithRetry,
  type AccountRole,
} from "../../lib/accountVerification";
import { probeFirebaseAuthConnection } from "../../lib/authConnectionDiagnostics";
import "../../styles.css";

type UserRole = AccountRole;
type AuthMode = "login" | "register";

function describeSignInError(error: unknown, authenticated = false): string {
  const code = firebaseErrorCode(error);

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Thông tin đăng nhập chưa đúng. Hãy kiểm tra email và mật khẩu.";
    case "auth/user-disabled":
      return "Tài khoản Firebase Authentication đã bị vô hiệu hóa. Hãy kiểm tra trong Firebase Console.";
    case "auth/too-many-requests":
      return "Firebase tạm giới hạn đăng nhập do có nhiều yêu cầu. Hãy thử lại sau.";
    case "auth/network-request-failed":
      return "Không kết nối được Firebase Authentication. Hãy kiểm tra mạng.";
    case "permission-denied":
      return "Đã xác thực tài khoản, nhưng Firestore từ chối đọc hồ sơ vai trò. Kiểm tra Firestore Rules của users/{uid}.";
    case "unavailable":
    case "deadline-exceeded":
    case "aborted":
      return authenticated
        ? "Đã xác thực tài khoản, nhưng Cloud Firestore chưa phản hồi để xác minh quyền. Hãy thử lại xác minh quyền; kiểm tra mạng, Firestore Database và Firebase Project nếu vẫn lỗi."
        : "Cloud Firestore chưa phản hồi. Kiểm tra mạng và Firebase Project.";
    default:
      return "Không thể hoàn tất đăng nhập. Kiểm tra Console để xác định lỗi Firebase (" + code + ").";
  }
}

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasAuthenticatedSession, setHasAuthenticatedSession] = useState(false);
  const [authNetworkError, setAuthNetworkError] = useState(false);
  const [authProbeMessage, setAuthProbeMessage] = useState("");
  const [authProbeLoading, setAuthProbeLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => setHasAuthenticatedSession(Boolean(user)),
      () => setHasAuthenticatedSession(false),
    );
    return unsubscribe;
  }, []);

  async function handleAuthNetworkProbe() {
    setAuthProbeLoading(true);
    setAuthProbeMessage("Đang kiểm tra kết nối Firebase (không gửi email, mật khẩu hoặc ID token)...");
    try {
      const result = await probeFirebaseAuthConnection({
        projectId: auth.app.options.projectId,
        apiKey: auth.app.options.apiKey,
        authEmulator: Boolean(auth.emulatorConfig),
        browserOnline: navigator.onLine,
      });
      setAuthProbeMessage(`${result.code}: ${result.message}`);
    } finally {
      setAuthProbeLoading(false);
    }
  }

  function normalizeEmail(value: string) {
    return value.trim().toLowerCase();
  }

  async function createUserProfile(
    uid: string,
    userEmail: string | null,
    role: UserRole,
    name?: string | null
  ) {
    const userRef = doc(db, "users", uid);
    const userSnapshot = await readAccountDocumentWithRetry(() => getDocFromServer(userRef));

    if (userSnapshot.exists()) {
      return userSnapshot.data();
    }

    const profile = {
      email: normalizeEmail(userEmail || ""),
      role,
      fullName: name || "Người dùng mới",
      active: true,
      createdAt: new Date().toISOString(),
    };

    await setDoc(userRef, profile);
    return profile;
  }

  function redirectByRole(role: UserRole) {
    // Login role always comes from a fresh Firestore read, never a UI tab or email.
    window.location.href = role === "admin" ? "/admin" : `/${role}`;
  }

  async function verifyAndRedirect(uid: string) {
    const snapshot = await readAccountDocumentWithRetry(() =>
      getDocFromServer(doc(db, "users", uid)),
    );
    const account = checkAccountDocument(snapshot.exists(), snapshot.exists() ? snapshot.data() : null);
    if (account.status !== "ready") {
      if (account.status === "no-profile") {
        setMessage("Firebase đã xác thực, nhưng chưa có hồ sơ users/{uid}. Cần cấp hồ sơ hợp lệ trong đúng Firebase Project.");
      } else if (account.status === "inactive") {
        setMessage("Tài khoản chưa có active: true hoặc đang bị khóa. Hãy kiểm tra hồ sơ trong Firestore.");
      } else {
        setMessage("Vai trò tài khoản không hợp lệ. CLA chỉ hỗ trợ tài khoản học sinh và quản trị nội bộ; liên hệ hỗ trợ nếu cần xác minh tài khoản cũ.");
      }
      return;
    }
    redirectByRole(account.role);
  }

  async function handleResumeVerification() {
    const user = auth.currentUser;
    if (!user) {
      setMessage("Phiên đăng nhập không còn hiệu lực. Hãy đăng nhập lại.");
      return;
    }
    try {
      setLoading(true);
      setMessage("Đang xác minh lại vai trò từ Firestore...");
      await verifyAndRedirect(user.uid);
    } catch (error) {
      console.error("CLA role verification failed:", error);
      setMessage(describeSignInError(error, true));
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset() {
    const address = normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) {
      setMessage("Nhập địa chỉ email hợp lệ để yêu cầu đặt lại mật khẩu.");
      return;
    }
    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, address);
      // Never reveal whether the email exists in Firebase Authentication.
      setMessage("Nếu tài khoản email này tồn tại và đủ điều kiện, Firebase sẽ gửi hướng dẫn đặt lại mật khẩu. Kiểm tra hộp thư và spam.");
    } catch (error) {
      const code = firebaseErrorCode(error);
      if (code === "auth/too-many-requests") {
        setMessage("Quá nhiều yêu cầu. Hãy thử lại sau.");
      } else if (code === "auth/network-request-failed") {
        setMessage("Không kết nối được. Vui lòng kiểm tra mạng rồi thử lại.");
      } else {
        // Generic response avoids email enumeration, including user-not-found.
        setMessage("Nếu tài khoản email này tồn tại và đủ điều kiện, hướng dẫn đặt lại mật khẩu sẽ được gửi.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let authenticated = false;
    try {
      setLoading(true);
      setAuthNetworkError(false);
      setAuthProbeMessage("");
      setMessage("Đang xác thực tài khoản với Firebase...");
      const credential = await signInWithEmailAndPassword(
        auth,
        normalizeEmail(email),
        password,
      );
      authenticated = true;
      setMessage("Đã xác thực. Đang kiểm tra vai trò từ Firestore...");
      await verifyAndRedirect(credential.user.uid);
    } catch (error) {
      console.error("CLA login failed:", error);
      setAuthNetworkError(firebaseErrorCode(error) === "auth/network-request-failed");
      setMessage(describeSignInError(error, authenticated));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setLoading(true);
      setMessage("Đang tạo tài khoản...");

      const normalizedEmail = normalizeEmail(email);
      // New registrations cannot create an administrator account.
      // Admin access must be provisioned by a trusted server/admin process.
      const role: UserRole = "student";

      const credential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        password
      );

      await createUserProfile(
        credential.user.uid,
        credential.user.email,
        role,
        fullName
      );

      window.location.href = `/${role}`;
    } catch (error) {
      console.error(error);
      setMessage("Không thể tạo tài khoản. Email có thể đã được sử dụng.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    try {
      setLoading(true);
      setMessage("Đang đăng nhập bằng Google...");

      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);

      const role: UserRole = "student";

      const profile = await createUserProfile(
        credential.user.uid,
        credential.user.email,
        role,
        credential.user.displayName
      );

      const check = checkAccountDocument(true, profile);
      if (check.status !== "ready") {
        setMessage("Hồ sơ tài khoản không hợp lệ hoặc chưa được kích hoạt. Kiểm tra role và active: true trong Firestore.");
        return;
      }
      redirectByRole(check.role);
    } catch (error) {
      console.error(error);
      setMessage(describeSignInError(error));
    } finally {
      setLoading(false);
    }
  }


  return (
    <main className="login-page cla-login-shell cla-login-minimal cla-login-reference">
      <section className="cla-login-hero-minimal cla-login-hero-panel" aria-labelledby="cla-login-journey-title">
        <div className="cla-login-hero-minimal__copy">
          <span className="cla-login-hero-badge">COGNITIVE LEARN AI</span>
          <h1 id="cla-login-journey-title">
            Hiểu học lực.<br className="cla-login-desktop-break" />
            Khám phá ngành nghề.<br className="cla-login-desktop-break" />
            Chọn trường có căn cứ.<br className="cla-login-desktop-break" />
            Lập chiến lược nguyện vọng.
          </h1>
          <p>CLA là trợ lý AI tư vấn tuyển sinh và hướng nghiệp: phân tích học bạ, giúp bạn khám phá ngành nghề, đối chiếu trường và phương thức xét tuyển, rồi mô phỏng các phương án học tập để xây dựng kế hoạch hướng tới nguyện vọng.</p>
        </div>
        <div className="cla-login-student-preview" aria-hidden="true">
          <span className="cla-login-preview-dot dot-cyan" />
          <span className="cla-login-preview-dot dot-pink" />
          <span className="cla-login-preview-dot dot-green" />
          <span className="cla-login-preview-dot dot-yellow" />
          <div className="cla-login-student-card">
            <div className="cla-login-student-avatar"><span>A</span></div>
            <strong className="cla-login-student-name">Hồ sơ minh họa</strong>
            <span className="cla-login-student-role">Dữ liệu mẫu · không phải kết quả thật</span>
            <span className="cla-login-student-goal">Nguyện vọng minh họa: CNTT</span>
            <div className="cla-login-student-metrics">
              <div className="cla-login-student-metric"><strong>78</strong><span>SCI</span></div>
              <div className="cla-login-student-metric"><strong>64</strong><span>MAS</span></div>
              <div className="cla-login-student-metric"><strong>82</strong><span>CSL</span></div>
              <div className="cla-login-student-metric"><strong>25.6</strong><span>Kịch bản điểm</span></div>
            </div>
            <div className="cla-login-student-recommendation">
              <span className="cla-login-recommendation-dot" />
              <p>Gợi ý minh họa: tăng 2 buổi Toán mỗi tuần và theo dõi thay đổi sau 14 ngày.</p>
            </div>
          </div>
        </div>
      </section>
      <div className="cla-login-right-column">
        <header className="cla-login-topbar">
          <a className="cla-login-brand" href="/" aria-label="Cognitive Learn AI">
            <img src="/cla-icon-512.png" alt="" aria-hidden="true" className="cla-login-brand__mark" />
            <span className="cla-login-brand__wordmark" aria-hidden="true">
              <span>COGNITIVE</span>
              <strong>LEARN</strong>
            </span>
          </a>
        </header>
        <p className="cla-login-product-heading">Trợ lý AI tư vấn tuyển sinh &amp; hướng nghiệp</p>
      <section className="auth-side cla-login-auth" aria-label="Đăng nhập Cognitive Learn AI">
        <section className="login-card" aria-labelledby="cla-login-card-title">
          <div className="login-card-head">
            <p>{mode === "login" ? "ĐĂNG NHẬP HỆ THỐNG" : "TẠO TÀI KHOẢN"}</p>
            <h2 id="cla-login-card-title">{mode === "login" ? "Chào mừng đến với Cognitive Learn" : "Bắt đầu hành trình"}</h2>
          </div>
          {mode === "login" && (
            <>
              <p className="cla-login-intro">Đăng nhập bằng tài khoản hiện có; nếu được cấp vai trò Admin, hệ thống tự chuyển đến trang quản trị.</p>
              <div className="cla-login-account-note">
                <ShieldCheck aria-hidden="true" />
                <span>Tài khoản học sinh được tạo tự động. Quản trị viên đăng nhập bằng tài khoản đã được cấp quyền.</span>
              </div>
            </>
          )}
          <form className="login-form cla-login-form" onSubmit={mode === "login" ? handleLogin : handleRegister}>
            {mode === "register" && (
              <label className="cla-login-field">
                <span>Họ và tên</span>
                <div className="cla-login-input-shell">
                  <UserRound aria-hidden="true" />
                  <input type="text" placeholder="Nhập họ và tên" value={fullName}
                    onChange={(event) => setFullName(event.target.value)} required autoComplete="name" />
                </div>
              </label>
            )}
            <label className="cla-login-field">
              <span>Email</span>
              <div className="cla-login-input-shell">
                <Mail aria-hidden="true" />
                <input type="email" placeholder="Nhập email" value={email}
                  onChange={(event) => setEmail(event.target.value)} required autoComplete="email" inputMode="email" />
              </div>
            </label>
            <label className="cla-login-field">
              <span>Mật khẩu</span>
              <div className="password-field cla-login-input-shell cla-login-password-field">
                <LockKeyhole aria-hidden="true" />
                <input type={passwordVisible ? "text" : "password"} placeholder="Nhập mật khẩu"
                  value={password} onChange={(event) => setPassword(event.target.value)}
                  required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} />
                <button type="button" className={passwordVisible ? "peek-toggle is-peeking" : "peek-toggle"}
                  onClick={() => setPasswordVisible((current) => !current)}
                  aria-label={passwordVisible ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-pressed={passwordVisible}>
                  <svg className={passwordVisible ? "cla-password-eyes is-visible" : "cla-password-eyes"} viewBox="0 0 48 22" aria-hidden="true">
                    <path className="cla-password-eyes__outline" d="M2 11c2.5-4.2 6.3-6.5 10.5-6.5S20.5 6.8 23 11c-2.5 4.2-6.3 6.5-10.5 6.5S4.5 15.2 2 11Z" />
                    <circle className="cla-password-eyes__pupil" cx="15" cy="11" r="3" />
                    <path className="cla-password-eyes__outline" d="M25 11c2.5-4.2 6.3-6.5 10.5-6.5S43.5 6.8 46 11c-2.5 4.2-6.3 6.5-10.5 6.5S27.5 15.2 25 11Z" />
                    <circle className="cla-password-eyes__pupil" cx="38" cy="11" r="3" />
                  </svg>
                </button>
              </div>
            </label>
            {mode === "login" && (
              <div className="cla-login-form-options">
                <button type="button" className="auth-reset-button" disabled={loading}
                  onClick={() => void handlePasswordReset()}>Quên mật khẩu? Gửi email khôi phục</button>
              </div>
            )}
            <button type="submit" className="cla-login-submit" disabled={loading}>
              <span>{loading ? (mode === "login" ? "Đang đăng nhập..." : "Đang tạo tài khoản...") : (mode === "login" ? "Đăng nhập" : "Tạo tài khoản")}</span>
              {!loading && <ArrowRight aria-hidden="true" />}
            </button>
            <button type="button" className="google-button cla-login-google-button"
              onClick={handleGoogleLogin} disabled={loading}>
              <span className="cla-login-google-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path fill="#4285F4" d="M21.35 12.2c0-.72-.06-1.42-.18-2.1H12v3.98h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.27Z"/>
                  <path fill="#34A853" d="M12 22c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.74 9.74 0 0 0 12 22Z"/>
                  <path fill="#FBBC05" d="M6.54 14.08A5.85 5.85 0 0 1 6.24 12c0-.72.12-1.42.3-2.08V7.39H3.3A9.96 9.96 0 0 0 2.25 12c0 1.65.4 3.21 1.05 4.61l3.24-2.53Z"/>
                  <path fill="#EA4335" d="M12 5.89c1.43 0 2.72.49 3.73 1.47l2.8-2.8C16.83 2.97 14.63 2 12 2a9.74 9.74 0 0 0-8.7 5.39l3.24 2.53C7.31 7.61 9.46 5.89 12 5.89Z"/>
                </svg>
              </span>
              <span>Đăng nhập bằng Google</span>
            </button>
            <p className="auth-switch cla-login-auth-switch">
              {mode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
              <button type="button" onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setMessage("");
                setAuthNetworkError(false);
                setAuthProbeMessage("");
              }}>{mode === "login" ? "Tạo tài khoản" : "Đăng nhập"}</button>
            </p>
            {hasAuthenticatedSession && mode === "login" && (
              <button type="button" className="cla-login-resume-button"
                onClick={handleResumeVerification} disabled={loading}>Thử lại xác minh quyền</button>
            )}
            {message && <p className="login-message" role="status" aria-live="polite">{message}</p>}
            {authNetworkError && (
              <div className="cla-auth-network-help">
                <button type="button" onClick={() => void handleAuthNetworkProbe()} disabled={authProbeLoading}>
                  {authProbeLoading ? "Đang kiểm tra Firebase..." : "Kiểm tra kết nối Firebase"}
                </button>
                {authProbeMessage && <p role="status" aria-live="polite">{authProbeMessage}</p>}
              </div>
            )}
          </form>
        </section>
      </section>
      </div>
    </main>
  );
}