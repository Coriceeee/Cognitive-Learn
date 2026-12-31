/** Browser hints select a supported OAuth flow; never bypass provider restrictions. */
export function googleBrowserHints(userAgent:string,maxTouchPoints=0){
 const ua=userAgent||'';
 return {
  embedded:/Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|BytedanceWebview|Line\/|;\s*wv\)/i.test(ua),
  mobile:/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua)||(/Macintosh/i.test(ua)&&maxTouchPoints>1),
 };
}
export function sameOriginGoogleRedirect(input:{protocol?:string;host?:string;authDomain?:string;emulator?:boolean}){
 return !input.emulator&&input.protocol==='https:'&&typeof input.host==='string'&&input.host.length>0&&input.authDomain===input.host;
}
export function googleLoginFlow(input:{embedded:boolean;mobile:boolean;redirectReady:boolean;explicitRedirect?:boolean}):'external-browser'|'redirect'|'popup'|'redirect-unavailable'{
 if(input.embedded)return 'external-browser';
 if(input.explicitRedirect)return input.redirectReady?'redirect':'redirect-unavailable';
 return input.mobile&&input.redirectReady?'redirect':'popup';
}
export const CLA_GOOGLE_LOGIN_URL = 'https://cognitivelearn.ai.vn/';
/** Only the canonical HTTPS site can be handed to an installed Android Chrome. No auth tokens or user-controlled URL. */
export function androidGoogleBrowserIntent(userAgent:string,origin:string):string|null {
 if(origin!=='https://cognitivelearn.ai.vn'||!/Android/i.test(userAgent)||!googleBrowserHints(userAgent).embedded)return null;
 return 'intent://cognitivelearn.ai.vn/#Intent;scheme=https;package=com.android.chrome;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url='+encodeURIComponent(CLA_GOOGLE_LOGIN_URL)+';end';
}
/** Best-effort user-initiated iOS Safari handoff. The host may reject this
 * non-standard scheme; never use it for an OAuth request or credentials. */
export function iosGoogleBrowserHandoff(userAgent:string,origin:string,maxTouchPoints=0):string|null {
 const hints=googleBrowserHints(userAgent,maxTouchPoints);
 if(origin!=='https://cognitivelearn.ai.vn'||!hints.embedded||!/Zalo/i.test(userAgent))return null;
 if(!/iPhone|iPad|iPod/i.test(userAgent)&&!(/Macintosh/i.test(userAgent)&&maxTouchPoints>1))return null;
 return 'x-safari-https://cognitivelearn.ai.vn/';
}
export const googleExternalBrowserMessage='Chọn ⋯ → Mở bằng trình duyệt → Đăng nhập bằng Google. Dùng tài khoản hiện có.';
export function googleSignInGuidance(code:string):string|null{
 switch(code){
  case 'auth/popup-blocked': return 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Hãy dùng chế độ chuyển trang nếu có, hoặc mở website trực tiếp bằng Safari/Chrome và thử lại.';
  case 'auth/popup-closed-by-user':
  case 'auth/cancelled-popup-request': return 'Đăng nhập Google chưa hoàn tất. Bạn có thể thử lại khi sẵn sàng.';
  case 'auth/web-storage-unsupported':
  case 'auth/missing-initial-state':
  case 'auth/invalid-auth-event': return 'Trình duyệt không giữ được phiên xác thực Google. Hãy mở website trực tiếp bằng Safari/Chrome và bắt đầu đăng nhập lại trong cùng một tab.';
  case 'auth/unauthorized-domain':
  case 'auth/operation-not-allowed':
  case 'auth/operation-not-supported-in-this-environment': return 'Đăng nhập Google chưa được hỗ trợ trong trình duyệt hoặc tên miền này. Hãy dùng email/mật khẩu nếu đã thiết lập hoặc liên hệ quản trị.';
  case 'auth/account-exists-with-different-credential': return 'Email đã liên kết với phương thức đăng nhập khác. Hãy đăng nhập bằng phương thức cũ; không tạo tài khoản trùng.';
  default:return null;
 }
}
