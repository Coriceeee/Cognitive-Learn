import { FormEvent, useEffect, useState } from "react";
import { Activity, ArrowRight, BookOpen, BrainCircuit, ChartNoAxesCombined, Check, Compass, Eye, EyeOff, FileText, GraduationCap, Layers, LockKeyhole, Mail, ShieldCheck, Sparkles, Target, UserRound } from "lucide-react";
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
import appLogo from "../../assets/logo cla.png";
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
    <main className="login-page cla-login-shell">
      <header className="cla-login-topbar">
        <a className="cla-login-brand" href="/" aria-label="Cognitive Learn AI - Trang đăng nhập">
          <img src={appLogo} alt="Cognitive Learn AI" className="cla-login-brand__logo" />
          <span className="cla-login-brand__divider" aria-hidden="true" />
          <span className="cla-login-brand__copy">
            <strong>COGNITIVE LEARN AI</strong>
            <small>HỌC TẬP · ĐỊNH HƯỚNG · PHÁT TRIỂN</small>
          </span>
        </a>
        <div className="cla-login-topbar__badge">
          <span className="cla-login-live-dot" />
          NỀN TẢNG DÀNH CHO HỌC SINH THPT
        </div>
      </header>

      <section className="login-left profile-showcase-left cla-login-first-journey cla-login-hero" aria-labelledby="cla-login-journey-title">
        <div className="cla-login-first-journey__intro cla-login-hero-copy">
          <span>COGNITIVE LEARN AI · HÀNH TRÌNH HỌC SINH</span>
          <h1 id="cla-login-journey-title">Hiểu bản thân.<br /><strong>Chọn đúng tương lai.</strong></h1>
          <p>Đừng chọn ngành bằng cảm tính. CLA kết nối học bạ, năng lực học tập và thông tin tuyển sinh để bạn hiểu mình, so sánh lựa chọn và biết bước tiếp theo.</p>
          <ul className="cla-login-benefits" aria-label="Những việc Cognitive Learn AI hỗ trợ">
            <li><span><Check aria-hidden="true" /></span>Phân tích năng lực từ dữ liệu học tập</li>
            <li><span><Check aria-hidden="true" /></span>Khám phá ngành và trường có căn cứ</li>
            <li><span><Check aria-hidden="true" /></span>Lập kế hoạch và theo dõi tiến bộ</li>
          </ul>
        </div>

        <div className="cla-login-visual-stage" aria-hidden="true">
          <div className="cla-login-visual-stage__glow" />
          <div className="cla-login-visual-stage__orbit cla-login-visual-stage__orbit--one" />
          <div className="cla-login-visual-stage__orbit cla-login-visual-stage__orbit--two" />
          <div className="cla-login-visual-stage__orbit cla-login-visual-stage__orbit--three" />
          <div className="cla-login-neural-core">
            <div className="cla-login-neural-core__icon"><BrainCircuit strokeWidth={1.45} /></div>
            <span>COGNITIVE<br />ENGINE</span>
          </div>

          <div className="cla-login-visual-card cla-login-visual-card--north">
            <span className="cla-login-visual-card__icon"><GraduationCap /></span>
            <span className="cla-login-visual-card__copy"><small>03 / ATLAS</small><strong>Ngành & trường</strong></span>
          </div>
          <div className="cla-login-visual-card cla-login-visual-card--west">
            <span className="cla-login-visual-card__icon"><BookOpen /></span>
            <span className="cla-login-visual-card__copy"><small>01 / ORIGO</small><strong>Hồ sơ học tập</strong></span>
          </div>
          <div className="cla-login-visual-card cla-login-visual-card--east">
            <span className="cla-login-visual-card__icon"><ChartNoAxesCombined /></span>
            <span className="cla-login-visual-card__copy"><small>02 / NOESIS</small><strong>Hiểu năng lực</strong></span>
          </div>
          <div className="cla-login-visual-card cla-login-visual-card--south">
            <span className="cla-login-visual-card__icon"><Target /></span>
            <span className="cla-login-visual-card__copy"><small>04 / PRONOIA</small><strong>Mô phỏng lựa chọn</strong></span>
          </div>
          <span className="cla-login-visual-caption">DỮ LIỆU → THẤU HIỂU → LỰA CHỌN</span>
        </div>

        <ol className="cla-login-first-journey__steps" aria-label="Bốn bước sử dụng CLA">
          <li><span>01</span><div><strong>Tạo hồ sơ học tập</strong><small>Nhập thông tin và điểm số bạn đang có.</small></div></li>
          <li><span>02</span><div><strong>Hiểu năng lực</strong><small>Xem điểm mạnh, khoảng trống và dự báo khi đủ dữ liệu.</small></div></li>
          <li><span>03</span><div><strong>Khám phá ngành và trường</strong><small>So sánh tổ hợp, phương thức và thông tin tuyển sinh.</small></div></li>
          <li><span>04</span><div><strong>Lập kế hoạch học tập</strong><small>Chọn việc cần làm và nhìn lại tiến độ theo tuần.</small></div></li>
        </ol>

        <div className="cla-login-first-journey__prepare">
          <article><strong>Bạn cần chuẩn bị</strong><p>Bạn có thể bổ sung hồ sơ từng bước, không cần chuẩn bị mọi thứ ngay từ đầu.</p></article>
          <article><strong>Chưa cần quyết định ngay</strong><p>CLA cung cấp căn cứ và gợi ý. Bạn là người quyết định cuối cùng.</p></article>
        </div>
        <p className="cla-login-first-journey__trust">Điểm thiếu không tự thành 0 · Không tự áp đặt nguyện vọng · Bạn là người quyết định cuối cùng</p>
      </section>

      <section className="auth-side cla-login-auth" aria-label="Đăng nhập Cognitive Learn AI">
        <div className="cla-login-auth__eyebrow">
          <span>SECURE STUDENT ACCESS</span>
          <span>COGNITIVE LEARN / 01</span>
        </div>
        <section className="login-card" aria-labelledby="cla-login-card-title">
          <div className="cla-login-card__topline">
            <span className="cla-login-card__access"><span className="cla-login-live-dot" /> CỔNG TRUY CẬP</span>
            <span className="cla-login-card__security"><ShieldCheck aria-hidden="true" /> Xác minh bảo mật</span>
          </div>

          <div className="login-card-head">
            <p>{mode === "login" ? "ĐĂNG NHẬP ĐỂ TIẾP TỤC" : "BẮT ĐẦU HÀNH TRÌNH CỦA BẠN"}</p>
            <h2 id="cla-login-card-title">{mode === "login" ? "Chào mừng bạn trở lại." : "Tạo tài khoản học sinh."}</h2>
            <span>{mode === "login" ? "Đăng nhập để xem hồ sơ, tiếp tục phân tích và cập nhật kế hoạch học tập." : "Tạo tài khoản để bắt đầu. Bạn có thể bổ sung học bạ và mục tiêu sau khi đăng nhập."}</span>
          </div>

          <div className="login-role-hint cla-login-role-note">
            <div className="cla-login-role-note__badges">
              <span><GraduationCap aria-hidden="true" /> Học sinh</span>
              <span><ShieldCheck aria-hidden="true" /> Quản trị viên</span>
            </div>
            <p>Tài khoản học sinh được tạo tự động. Quản trị viên sử dụng tài khoản đã được cấp quyền. Hệ thống xác định vai trò từ hồ sơ Firestore.</p>
          </div>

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
                  {passwordVisible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </label>

            {mode === "login" && (
              <div className="cla-login-form-options">
                <span><ShieldCheck aria-hidden="true" /> Phiên đăng nhập được bảo vệ</span>
                <button type="button" className="auth-reset-button" disabled={loading}
                  onClick={() => void handlePasswordReset()}>
                  Quên mật khẩu? Gửi email khôi phục
                </button>
              </div>
            )}

            <button type="submit" className="cla-login-submit" disabled={loading}>
              <span>{loading ? (mode === "login" ? "Đang đăng nhập..." : "Đang tạo tài khoản...") : (mode === "login" ? "Đăng nhập" : "Tạo tài khoản")}</span>
              {!loading && <ArrowRight aria-hidden="true" />}
            </button>

            <div className="cla-login-divider"><span>HOẶC TIẾP TỤC VỚI</span></div>
            <button type="button" className="google-button cla-login-google-button"
              onClick={handleGoogleLogin} disabled={loading}>
              <span className="cla-login-google-mark" aria-hidden="true">G</span>
              <span>Đăng nhập bằng Google</span>
            </button>

            <p className="auth-switch cla-login-auth-switch">
              {mode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
              <button type="button" onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setMessage("");
                setAuthNetworkError(false);
                setAuthProbeMessage("");
              }}>
                {mode === "login" ? "Tạo tài khoản" : "Đăng nhập"}
              </button>
            </p>

            {hasAuthenticatedSession && mode === "login" && (
              <button type="button" className="cla-login-resume-button"
                onClick={handleResumeVerification} disabled={loading}>
                Thử lại xác minh quyền (không cần nhập mật khẩu)
              </button>
            )}
            {message && <p className="login-message" role="status" aria-live="polite">{message}</p>}
            {authNetworkError && (
              <div className="cla-auth-network-help">
                <button type="button" onClick={() => void handleAuthNetworkProbe()} disabled={authProbeLoading}>
                  {authProbeLoading ? "Đang kiểm tra Firebase..." : "Kiểm tra kết nối Firebase (không gửi mật khẩu)"}
                </button>
                {authProbeMessage && <p role="status" aria-live="polite">{authProbeMessage}</p>}
              </div>
            )}
          </form>
          <p className="cla-login-card-footnote"><ShieldCheck aria-hidden="true" /> Vai trò tài khoản được xác minh từ dữ liệu hệ thống, không chọn thủ công trên màn hình này.</p>
        </section>
      </section>

      <nav className="cla-login-module-strip" aria-label="Sáu phân hệ Cognitive Learn AI">
        <div className="cla-login-module-strip__intro">
          <span>ONE CONNECTED JOURNEY</span>
          <strong>Sáu phân hệ.<br />Một hành trình.</strong>
        </div>
        <ul>
          <li><span><BookOpen aria-hidden="true" /></span><div><strong>ORIGO</strong><small>Hồ sơ & học tập</small></div></li>
          <li><span><ChartNoAxesCombined aria-hidden="true" /></span><div><strong>NOESIS</strong><small>Phân tích & dự báo</small></div></li>
          <li><span><GraduationCap aria-hidden="true" /></span><div><strong>ATLAS</strong><small>Ngành & tuyển sinh</small></div></li>
          <li><span><Layers aria-hidden="true" /></span><div><strong>PRONOIA</strong><small>Mô phỏng & quyết định</small></div></li>
          <li><span><FileText aria-hidden="true" /></span><div><strong>EVIDENTIA</strong><small>Bằng chứng & hành trình</small></div></li>
          <li><span><Activity aria-hidden="true" /></span><div><strong>PRAXIS</strong><small>Hành động & thích ứng</small></div></li>
        </ul>
      </nav>
    </main>
  );
}