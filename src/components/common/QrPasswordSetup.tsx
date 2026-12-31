import { useState, type FormEvent } from "react";
import { auth } from "../../lib/firebase";
import { firebaseErrorCode } from "../../lib/accountVerification";
import { linkQrPassword, validQrPassword } from "../../lib/qrPasswordLink";
import "./QrPasswordSetup.css";

export default function QrPasswordSetup({ uid }: { uid: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || done || auth.currentUser?.uid !== uid || !validQrPassword(password, confirm)) return;
    setBusy(true);
    setMessage("");
    try {
      await linkQrPassword(uid, password, confirm);
      setDone(true);
      setMessage("Đã thiết lập mật khẩu CLA cho tài khoản hiện tại. Bạn có thể dùng email này và mật khẩu CLA khi quét mã QR bằng Zalo.");
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      const code = firebaseErrorCode(error);
      if (reason === "CLA_QR_RECENT_LOGIN_REQUIRED" || code === "auth/requires-recent-login") {
        setMessage("Hãy đăng xuất và đăng nhập lại bằng Google trên Safari/Chrome, sau đó thiết lập mật khẩu trong vòng 5 phút.");
      } else if (code === "auth/weak-password" || code === "auth/password-does-not-meet-requirements") {
        setMessage("Mật khẩu chưa đáp ứng chính sách Firebase. Hãy chọn mật khẩu mạnh hơn.");
      } else if (["auth/email-already-in-use", "auth/credential-already-in-use", "auth/provider-already-linked"].includes(code)) {
        setMessage("Phương thức này đã được liên kết hoặc email có xung đột. Không tạo tài khoản mới; hãy dùng phương thức cũ hoặc liên hệ hỗ trợ.");
      } else {
        setMessage("Chưa thể thiết lập mật khẩu. Hãy kiểm tra phiên đăng nhập và kết nối; không tạo tài khoản trùng.");
      }
    } finally {
      setPassword("");
      setConfirm("");
      setBusy(false);
    }
  }

  return <details className="cla-qr-password-setup">
    <summary>Thiết lập mật khẩu CLA để đăng nhập qua QR</summary>
    <p>Dùng cho tài khoản học sinh đã xác minh email bằng Google. Mật khẩu này chỉ dành cho CLA, không phải mật khẩu Gmail. Giữ nguyên tài khoản và dữ liệu hiện có.</p>
    {!done && <form onSubmit={submit}>
      <label>Mật khẩu CLA mới<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required disabled={busy} value={password} onChange={event=>setPassword(event.target.value)}/></label>
      <label>Nhập lại mật khẩu<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required disabled={busy} value={confirm} onChange={event=>setConfirm(event.target.value)}/></label>
      <button type="submit" disabled={busy || !validQrPassword(password,confirm)}>{busy ? "Đang xác minh..." : "Thiết lập mật khẩu"}</button>
    </form>}
    {message && <p role="status" aria-live="polite">{message}</p>}
  </details>;
}
