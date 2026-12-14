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
        <header className="cla-login-topbar">
          <a className="cla-login-brand" href="/" aria-label="Cognitive Learn AI">
            <img src="/cla-icon-512.png" alt="" aria-hidden="true" className="cla-login-brand__mark" />
            <span className="cla-login-brand__wordmark" aria-hidden="true">
              <span>COGNITIVE</span>
              <strong>LEARN</strong>
            </span>
          </a>
        </header>

        <div className="cla-login-hero-content">
          <h1 id="cla-login-journey-title">
            Hiểu rõ hôm nay,<br />
            kiến tạo <em>ngày mai.</em>
          </h1>

          <div className="cla-login-message-slot" aria-hidden="true">
            <span className="cla-login-message-accent" />
            <span className="cla-login-message-space" />
          </div>
        </div>

        <div className="cla-login-journey" aria-label="Hành trình từ hồ sơ đến định hướng">
          <svg className="cla-login-journey-track" viewBox="0 0 760 220" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="claJourneyGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#28a8ed" />
                <stop offset="48%" stopColor="#4b9ce9" />
                <stop offset="100%" stopColor="#a34fe7" />
              </linearGradient>
            </defs>
            <path className="cla-login-journey-track-shadow" d="M12 184 C92 150 152 130 228 132 C302 134 354 144 430 116 C516 83 612 59 742 28" />
            <path className="cla-login-journey-track-line" d="M12 184 C92 150 152 130 228 132 C302 134 354 144 430 116 C516 83 612 59 742 28" />
            <circle cx="42" cy="169" r="8" />
            <circle cx="207" cy="133" r="8" />
            <circle cx="438" cy="113" r="8" />
            <circle cx="594" cy="69" r="8" />
          </svg>

          <div className="cla-login-journey-step step-profile">
            <span className="cla-login-journey-icon">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <rect x="7" y="4.5" width="18" height="23" rx="3" />
                <path d="M11 11h10M11 16h10M11 21h7" />
              </svg>
            </span>
            <span>Hồ sơ</span>
          </div>

          <div className="cla-login-journey-step step-analysis">
            <span className="cla-login-journey-icon">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M5 27V17h6v10M13 27V10h6v17M21 27V4h6v23" />
                <path d="M5 13 13 7l6 3 8-7" />
              </svg>
            </span>
            <span>Phân tích</span>
          </div>

          <div className="cla-login-journey-compass" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <defs>
                <linearGradient id="claCompassNeedle" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#24b8ec" />
                  <stop offset="55%" stopColor="#2479e8" />
                  <stop offset="100%" stopColor="#8b43e8" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="55" className="compass-outer" />
              <circle cx="60" cy="60" r="44" className="compass-inner" />
              <path d="M60 13v8M60 99v8M13 60h8M99 60h8" className="compass-ticks" />
              <path d="m82 25-17 43-43 27 17-43Z" fill="url(#claCompassNeedle)" />
              <path d="m82 25-17 43-8-8Z" fill="#fff" opacity=".88" />
              <circle cx="60" cy="60" r="4.5" className="compass-center" />
            </svg>
          </div>

          <div className="cla-login-journey-step step-forecast">
            <span className="cla-login-journey-icon">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M5 27V18h5v9M13 27V12h5v15M21 27V6h5v21" />
                <path d="m5 13 8-6 6 2 8-7M22 2h5v5" />
              </svg>
            </span>
            <span>Dự báo</span>
          </div>

          <div className="cla-login-journey-step step-direction">
            <span className="cla-login-journey-icon">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M4 12 16 5l12 7-12 7Z" />
                <path d="M9 16v7c4 4 10 4 14 0v-7M27 13v9" />
                <path d="M27 22v3" />
              </svg>
            </span>
            <span>Định hướng</span>
          </div>
        </div>

        <div className="cla-login-compass-decoration" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" />
            <circle cx="50" cy="50" r="31" />
            <path d="M50 5 58 43 95 50 58 57 50 95 42 57 5 50 42 43Z" />
            <path d="m50 19 8 31-8 31-8-31Z" />
          </svg>
        </div>
      </section>

      <div className="cla-login-right-column">
        <section className="auth-side cla-login-auth" aria-label="Đăng nhập Cognitive Learn AI">
          <section className="login-card" aria-labelledby="cla-login-card-title">
            <div className="login-card-head">
              <p>{mode === "login" ? "ĐĂNG NHẬP HỆ THỐNG" : "TẠO TÀI KHOẢN"}</p>
              <h2 id="cla-login-card-title">{mode === "login" ? "Đăng nhập" : "Bắt đầu hành trình"}</h2>
              <span className="cla-login-card-subtitle">
                {mode === "login" ? "Tiếp tục hành trình của bạn." : "Tạo tài khoản để bắt đầu."}
              </span>
            </div>

            {mode === "login" && (
              <>
                <p className="cla-login-intro">Đăng nhập bằng tài khoản Cognitive Learn đã được cấp.</p>
                <div className="cla-login-account-note">
                  <ShieldCheck aria-hidden="true" />
                  <span>Tài khoản học sinh được tạo tự động. Admin sử dụng tài khoản đã được cấp quyền.</span>
                </div>
              </>
            )}

            <form className="login-form cla-login-form" onSubmit={mode === "login" ? handleLogin : handleRegister}>
              {mode === "register" && (
                <label className="cla-login-field">
                  <span>Họ và tên</span>
                  <div className="cla-login-input-shell">
                    <UserRound aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Nhập họ và tên"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      required
                      autoComplete="name"
                    />
                  </div>
                </label>
              )}

              <label className="cla-login-field">
                <span>Email</span>
                <div className="cla-login-input-shell">
                  <Mail aria-hidden="true" />
                  <input
                    type="email"
                    placeholder="Nhập email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    autoComplete="email"
                    inputMode="email"
                  />
                </div>
              </label>

              <label className="cla-login-field">
                <span>Mật khẩu</span>
                <div className="password-field cla-login-input-shell cla-login-password-field">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    type={passwordVisible ? "text" : "password"}
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    minLength={6}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                  />
                  <button
                    type="button"
                    className={passwordVisible ? "peek-toggle is-peeking" : "peek-toggle"}
                    onClick={() => setPasswordVisible((current) => !current)}
                    aria-label={passwordVisible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    aria-pressed={passwordVisible}
                  >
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
                  <button
                    type="button"
                    className="auth-reset-button"
                    disabled={loading}
                    onClick={() => void handlePasswordReset()}
                  >
                    Quên mật khẩu?
                  </button>
                </div>
              )}

              <button type="submit" className="cla-login-submit" disabled={loading}>
                <span>
                  {loading
                    ? (mode === "login" ? "Đang đăng nhập..." : "Đang tạo tài khoản...")
                    : (mode === "login" ? "Đăng nhập" : "Tạo tài khoản")}
                </span>
                {!loading && <ArrowRight aria-hidden="true" />}
              </button>

              <button
                type="button"
                className="google-button cla-login-google-button"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <span className="cla-login-google-mark" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <path fill="#4285F4" d="M21.35 12.2c0-.72-.06-1.42-.18-2.1H12v3.98h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.27Z" />
                    <path fill="#34A853" d="M12 22c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.74 9.74 0 0 0 12 22Z" />
                    <path fill="#FBBC05" d="M6.54 14.08A5.85 5.85 0 0 1 6.24 12c0-.72.12-1.42.3-2.08V7.39H3.3A9.96 9.96 0 0 0 2.25 12c0 1.65.4 3.21 1.05 4.61l3.24-2.53Z" />
                    <path fill="#EA4335" d="M12 5.89c1.43 0 2.72.49 3.73 1.47l2.8-2.8C16.83 2.97 14.63 2 12 2a9.74 9.74 0 0 0-8.7 5.39l3.24 2.53C7.31 7.61 9.46 5.89 12 5.89Z" />
                  </svg>
                </span>
                <span>Đăng nhập bằng Google</span>
              </button>

              <p className="auth-switch cla-login-auth-switch">
                {mode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "register" : "login");
                    setMessage("");
                    setAuthNetworkError(false);
                    setAuthProbeMessage("");
                  }}
                >
                  {mode === "login" ? "Đăng ký ngay" : "Đăng nhập"}
                </button>
              </p>

              {hasAuthenticatedSession && mode === "login" && (
                <button
                  type="button"
                  className="cla-login-resume-button"
                  onClick={handleResumeVerification}
                  disabled={loading}
                >
                  Thử lại xác minh quyền
                </button>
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

      <div className="cla-login-wave-art" aria-hidden="true">
        <svg viewBox="0 0 1600 250" preserveAspectRatio="none">
          <defs>
            <linearGradient id="claWaveBlue" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#58b5f3" stopOpacity=".24" />
              <stop offset="52%" stopColor="#8ca8f5" stopOpacity=".18" />
              <stop offset="100%" stopColor="#66aaf1" stopOpacity=".24" />
            </linearGradient>
            <linearGradient id="claWaveViolet" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7daaf4" stopOpacity=".08" />
              <stop offset="50%" stopColor="#9a6fe8" stopOpacity=".22" />
              <stop offset="100%" stopColor="#8c7aee" stopOpacity=".08" />
            </linearGradient>
          </defs>
          <path d="M0 116 C190 42 320 190 520 143 S850 58 1050 126 1360 185 1600 82 V250 H0Z" fill="url(#claWaveBlue)" />
          <path d="M0 174 C240 92 365 225 600 176 S925 92 1110 162 1400 215 1600 136 V250 H0Z" fill="url(#claWaveViolet)" />
          <path d="M0 205 C260 140 390 248 640 206 S1010 133 1220 192 1460 232 1600 188" fill="none" stroke="#fff" strokeOpacity=".78" strokeWidth="3" />
        </svg>
      </div>
    </main>
  );
}