import { FormEvent, useEffect, useState } from "react";
import claLogo from "../../assets/logo cla.webp";
import { ArrowRight, LockKeyhole, Mail, UserRound } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  type User,
  type UserCredential,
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
import { googleBrowserHints, sameOriginGoogleRedirect, googleLoginFlow, googleExternalBrowserMessage, googleSignInGuidance, androidGoogleBrowserIntent, iosGoogleBrowserHandoff } from "../../lib/googleLoginPolicy";
import "../../styles.css";
import "../../styles/login-polish.css";

// Firebase consumes redirect results once. Reuse across React StrictMode effect replays.
let googleRedirectResult: Promise<UserCredential | null> | undefined;

type UserRole = AccountRole;
type AuthMode = "login" | "register";

function describeSignInError(error: unknown, authenticated = false): string {
  const code = firebaseErrorCode(error);

  const googleGuidance = googleSignInGuidance(code);
  if (googleGuidance) return googleGuidance;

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
  const [offerGoogleRedirect, setOfferGoogleRedirect] = useState(false);
  const browser = googleBrowserHints(typeof navigator === "undefined" ? "" : navigator.userAgent, typeof navigator === "undefined" ? 0 : navigator.maxTouchPoints);
  const redirectReady = sameOriginGoogleRedirect({protocol: typeof window === "undefined" ? undefined : window.location.protocol, host: typeof window === "undefined" ? undefined : window.location.host, authDomain: auth.app?.options?.authDomain, emulator: Boolean(auth.emulatorConfig)});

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

  async function finishGoogleLogin(user: User) {
    if (auth.currentUser?.uid !== user.uid) throw new Error("Google session changed");
    const role: UserRole = "student";
    await createUserProfile(user.uid, user.email, role, user.displayName);
    if (auth.currentUser?.uid !== user.uid) throw new Error("Google session changed");
    // Fresh server role check, including active flag; preserve existing Admin profile.
    await verifyAndRedirect(user.uid);
  }

  useEffect(() => {
    if (!redirectReady) return;
    let active = true;
    setLoading(true);
    googleRedirectResult ??= getRedirectResult(auth);
    void googleRedirectResult.then(async credential => {
      if (!active || !credential) return;
      setMessage("Đã xác thực Google. Đang kiểm tra tài khoản...");
      await finishGoogleLogin(credential.user);
    }).catch(error => {
      if (active) setMessage(describeSignInError(error, Boolean(auth.currentUser)));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [redirectReady]);

  async function handleGoogleLogin(explicitRedirect = false) {
    setOfferGoogleRedirect(false);
    setAuthNetworkError(false);
    setAuthProbeMessage("");
    const flow = googleLoginFlow({...browser, redirectReady, explicitRedirect});
    if (flow === "external-browser") {
      // A user-initiated Android handoff may be supported by the host app.
      // Never run Google OAuth inside a known embedded browser.
      setMessage(googleExternalBrowserMessage);
      const intent = androidGoogleBrowserIntent(navigator.userAgent, window.location.origin) ??
        iosGoogleBrowserHandoff(navigator.userAgent, window.location.origin, navigator.maxTouchPoints);
      if (intent) {
        try { window.location.href = intent; } catch { /* Keep the manual browser instructions. */ }
      }
      return;
    }
    if (flow === "redirect-unavailable") {
      setMessage("Chế độ chuyển trang chưa được cấu hình trên tên miền này. " + googleExternalBrowserMessage);
      return;
    }
    try {
      setLoading(true);
      setMessage("Đang đăng nhập bằng Google...");
      const provider = new GoogleAuthProvider();
      if (flow === "redirect") {
        // Firebase SDK owns OAuth state and reports unsupported browser storage.
        // Do not create application-managed storage keys or OAuth credentials.
        await signInWithRedirect(auth, provider);
        return;
      }
      const credential = await signInWithPopup(auth, provider);
      await finishGoogleLogin(credential.user);
    } catch (error) {
      const code = firebaseErrorCode(error);
      console.warn("CLA Google sign-in failed:", code);
      setOfferGoogleRedirect(code === "auth/popup-blocked" && redirectReady);
      setAuthNetworkError(code === "auth/network-request-failed");
      setMessage(describeSignInError(error, Boolean(auth.currentUser)));
    } finally {
      setLoading(false);
    }
  }


  return (
    <main className="login-page cla-login-shell cla-login-minimal cla-login-reference">
      <svg className="cla-login-color-ribbons" viewBox="0 0 1440 280" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="claRibbonIce" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d9efff" stopOpacity=".88" />
            <stop offset="48%" stopColor="#eaf3ff" stopOpacity=".72" />
            <stop offset="100%" stopColor="#e5ddff" stopOpacity=".84" />
          </linearGradient>
          <linearGradient id="claRibbonBlue" x1="0" y1="0" x2="1" y2=".2">
            <stop offset="0%" stopColor="#73bafa" stopOpacity=".48" />
            <stop offset="52%" stopColor="#a8d8ff" stopOpacity=".36" />
            <stop offset="100%" stopColor="#b9a7fa" stopOpacity=".44" />
          </linearGradient>
          <linearGradient id="claRibbonLavender" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#b7d9ff" stopOpacity=".42" />
            <stop offset="48%" stopColor="#d9e7ff" stopOpacity=".56" />
            <stop offset="100%" stopColor="#cbb5ff" stopOpacity=".64" />
          </linearGradient>
          <linearGradient id="claRibbonViolet" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4c9ef0" stopOpacity=".22" />
            <stop offset="48%" stopColor="#a7b9fa" stopOpacity=".34" />
            <stop offset="78%" stopColor="#b98af0" stopOpacity=".48" />
            <stop offset="100%" stopColor="#8b65df" stopOpacity=".3" />
          </linearGradient>
          <linearGradient id="claRibbonHighlight" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="32%" stopColor="#fff" stopOpacity=".84" />
            <stop offset="70%" stopColor="#fff" stopOpacity=".92" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="claRibbonGlow">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity=".22" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse className="cla-ribbon-glow" cx="1190" cy="210" rx="300" ry="115" fill="url(#claRibbonGlow)" />
        <path className="cla-ribbon-layer cla-ribbon-ice" d="M0 104 C170 56 300 82 470 132 C640 183 790 176 970 119 C1150 62 1300 74 1440 112 L1440 280 H0Z" fill="url(#claRibbonIce)" />
        <path className="cla-ribbon-layer cla-ribbon-blue" d="M0 148 C170 103 310 124 480 169 C650 215 810 208 990 158 C1160 111 1300 126 1440 160 L1440 280 H0Z" fill="url(#claRibbonBlue)" />
        <path className="cla-ribbon-layer cla-ribbon-lavender" d="M0 190 C175 151 315 161 488 204 C655 247 820 239 995 194 C1165 151 1305 165 1440 198 L1440 280 H0Z" fill="url(#claRibbonLavender)" />
        <path className="cla-ribbon-layer cla-ribbon-violet" d="M0 226 C180 192 325 199 500 236 C675 273 830 267 1005 229 C1175 192 1310 207 1440 235 L1440 280 H0Z" fill="url(#claRibbonViolet)" />
        <path className="cla-ribbon-edge" d="M0 190 C175 151 315 161 488 204 C655 247 820 239 995 194 C1165 151 1305 165 1440 198" fill="none" stroke="url(#claRibbonHighlight)" strokeWidth="2.2" />
        <path className="cla-ribbon-glint" d="M0 229 C180 195 325 202 500 239 C675 276 830 270 1005 232 C1175 195 1310 210 1440 238" fill="none" stroke="url(#claRibbonHighlight)" strokeWidth="1.2" />
      </svg>
      <section className="cla-login-hero-minimal cla-login-hero-panel" aria-labelledby="cla-login-journey-title">
        <header className="cla-login-topbar">
          <div className="cla-login-brand" role="img" aria-label="COGNITIVE LEARN AI">
            <img src={claLogo} alt="" aria-hidden="true" className="cla-login-brand__mark" />
          </div>
        </header>

        <div className="cla-login-hero-content">
          <h1 id="cla-login-journey-title">
            Hiểu rõ hôm nay,<br />
            kiến tạo <em>ngày mai.</em>
          </h1>

                  
          <div className="cla-login-message-slot">
            <span className="cla-login-message-accent" aria-hidden="true" />
            <p className="cla-login-message-copy">
              Bạn có thể chưa biết mình sẽ đi đâu,<br />
              nhưng bạn luôn có thể bắt đầu từ việc<br />
              tin vào chính mình.
            </p>
          </div>
</div>

        <div className="cla-login-journey" aria-label="Hành trình từ hồ sơ đến định hướng">
          <svg className="cla-login-journey-track" viewBox="0 0 760 190" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="claJourneyGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#28a8ed" />
                <stop offset="48%" stopColor="#4b9ce9" />
                <stop offset="100%" stopColor="#a34fe7" />
              </linearGradient>
            </defs>
            <path className="cla-login-journey-track-shadow" d="M68 135 C125 108 171 95 236 95 C330 95 442 109 524 74 C588 47 645 31 692 31" />
            <path className="cla-login-journey-track-line" d="M68 135 C125 108 171 95 236 95 C330 95 442 109 524 74 C588 47 645 31 692 31" />
            <path className="cla-login-journey-flow" pathLength={760} d="M68 135 C125 108 171 95 236 95 C330 95 442 109 524 74 C588 47 645 31 692 31" />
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
              <path className="compass-needle" d="m82 25-17 43-43 27 17-43Z" fill="url(#claCompassNeedle)" />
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

              </section>

      <div className="cla-login-right-column">
        <div className="cla-login-purpose-block">
          <h2 className="cla-login-purpose-title">
            <span>Khám phá năng lực,</span>
            <span>chọn đúng tương lai</span>
          </h2>
          <p className="cla-login-purpose">
            Hệ thống trí tuệ nhân tạo hỗ trợ phân tích năng lực, định hướng nghề nghiệp và tư vấn tuyển sinh cho học sinh THPT
          </p>
        </div>
        <section className="auth-side cla-login-auth" aria-label="Đăng nhập Cognitive Learn AI">
          <section className="login-card" aria-labelledby="cla-login-card-title">
            <div className="login-card-head">
              <h2 id="cla-login-card-title">{mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}</h2>
              <span className="cla-login-card-subtitle">
                {mode === "login" ? "Tiếp tục hành trình của bạn." : "Tạo tài khoản để bắt đầu."}
              </span>
            </div>

            <p className="cla-login-privacy-brief">Bản thử nghiệm: chỉ dùng dữ liệu giả lập. <a href="/cla-privacy.html" target="_blank" rel="noopener noreferrer">Quyền riêng tư</a> · <a href="/cla-privacy.html#terms" target="_blank" rel="noopener noreferrer">Điều kiện sử dụng</a></p>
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
                    <svg className={passwordVisible ? "cla-password-eyes is-visible" : "cla-password-eyes"} viewBox="0 0 24 24" aria-hidden="true">
                      <path className="cla-password-eyes__open" d="M2.5 12C4.7 8.5 8 6.6 12 6.6s7.3 1.9 9.5 5.4c-2.2 3.5-5.5 5.4-9.5 5.4S4.7 15.5 2.5 12Z" />
                      <circle className="cla-password-eyes__iris" cx="14.1" cy="12" r="2.7" />
                      <circle className="cla-password-eyes__pupil" cx="14.7" cy="12" r="1.35" />
                      <circle className="cla-password-eyes__glint" cx="13.4" cy="11.1" r=".6" />
                      <path className="cla-password-eyes__slash" d="M4 4 20 20" />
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
                onClick={() => void handleGoogleLogin()}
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
                <span>{browser.embedded ? "Đăng nhập bằng Google · Mở trình duyệt" : "Đăng nhập bằng Google"}</span>
              </button>

              {offerGoogleRedirect && (
                <button type="button" className="cla-login-resume-button" disabled={loading} onClick={() => void handleGoogleLogin(true)}>
                  Thử đăng nhập Google bằng chuyển trang
                </button>
              )}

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

          </main>
  );
}