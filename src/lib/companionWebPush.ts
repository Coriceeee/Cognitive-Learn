/** Optional standard Web Push transport for CLA installed PWA / supported browsers.
 * No Firebase messaging token or service-account key is shipped to the browser.
 * Subscription details are stored under the signed-in student's UID and never
 * logged or placed in the main daily_companion record. Device ownership is
 * derived from the browser subscription and verified against Firestore; no
 * browser Web Storage is used as a durable ownership database.
 */
import { doc, deleteDoc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { STUDENT_CONSENT_GATE_ENABLED } from './studentConsentConfig';

const PUBLIC_VAPID_KEY=import.meta.env.VITE_CLA_WEB_PUSH_VAPID_PUBLIC_KEY as string | undefined;

function keyBytes(base64Url:string):Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]{60,100}$/.test(base64Url)) throw new Error('Public VAPID key is invalid');
  const base64=base64Url.replace(/-/g,'+').replace(/_/g,'/');
  const raw=atob(base64.padEnd(Math.ceil(base64.length/4)*4,'='));
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function deviceId(endpoint:string):Promise<string> {
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(digest).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
}
async function currentSubscription():Promise<PushSubscription|null> {
  if (typeof navigator==='undefined' || !('serviceWorker' in navigator)) return null;
  const sw=await navigator.serviceWorker.getRegistration('/');
  return (await sw?.pushManager.getSubscription())??null;
}
export function webPushAvailable():boolean {
  return typeof window!=='undefined' && window.isSecureContext && 'serviceWorker' in navigator
    && 'PushManager' in window && 'Notification' in window;
}
export function webPushConfigured():boolean {return !!PUBLIC_VAPID_KEY;}
async function registration() {
  return navigator.serviceWorker.register('/cla-companion-sw.js',{scope:'/'});
}
function ref(uid:string,id:string){return doc(db,'companion_push_devices',uid,'subscriptions',id);}

async function hasCurrentPushRecord(uid:string, subscription:PushSubscription):Promise<boolean> {
  if (!uid || auth.currentUser?.uid!==uid) return false;
  const id=await deviceId(subscription.endpoint);
  if (auth.currentUser?.uid!==uid) return false;
  const snapshot=await getDocFromServer(ref(uid,id));
  const data=snapshot.exists()?snapshot.data():null;
  return auth.currentUser?.uid===uid && data?.userId===uid
    && data.enabled===true && data.endpoint===subscription.endpoint;
}

/** Read-only status check for the currently installed browser subscription. */
export async function isCurrentPushDeviceRegistered(uid:string):Promise<boolean> {
  const subscription=await currentSubscription();
  if (!subscription || !uid || auth.currentUser?.uid!==uid) return false;
  try {return await hasCurrentPushRecord(uid,subscription);}
  catch {return false;}
}

/** Resolve the current browser subscription to an owner-scoped server record.
 * Unknown, foreign or unverifiable subscriptions are revoked locally (fail closed).
 */
export async function localPushOwner(uid:string):Promise<boolean> {
  const subscription=await currentSubscription();
  if (!subscription) return false;
  if (!uid || auth.currentUser?.uid!==uid) {
    await subscription.unsubscribe();
    return false;
  }
  try {
    if (await hasCurrentPushRecord(uid,subscription)) return true;
  } catch {
    // A cached or unverified ownership record must never keep another user's
    // endpoint active on this browser.
  }
  await subscription.unsubscribe();
  return false;
}

/** Called ONLY in response to a button click, after product consent and schedule. */
export async function enableCompanionWebPush(uid:string, consentAccepted:boolean, scheduleEnabled:boolean) {
  if (!STUDENT_CONSENT_GATE_ENABLED || !consentAccepted || !scheduleEnabled || auth.currentUser?.uid!==uid)
    throw new Error('Cần xác minh tài khoản, đồng ý dữ liệu và bật lịch trước khi đăng ký nhắc nền.');
  if (!webPushAvailable() || !PUBLIC_VAPID_KEY)
    throw new Error('Thiết bị hoặc dự án chưa cấu hình Web Push qua HTTPS và VAPID.');
  const permission=await Notification.requestPermission();
  if (permission!=='granted') throw new Error('Trình duyệt chưa cho phép gửi thông báo.');

  // If this browser still carries another account's endpoint, revoke it before
  // registering the current owner. A matching Firestore record is retained.
  await localPushOwner(uid);
  const sw=await registration();
  let subscription=await sw.pushManager.getSubscription();
  if (!subscription) {
    subscription=await sw.pushManager.subscribe({
      userVisibleOnly:true,
      applicationServerKey:keyBytes(PUBLIC_VAPID_KEY),
    });
  }
  const json=subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth)
    throw new Error('Subscription không đầy đủ.');
  const id=await deviceId(json.endpoint);
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!zone || zone.length>64) throw new Error('Không xác định được múi giờ thiết bị.');
  if (auth.currentUser?.uid!==uid) {
    await subscription.unsubscribe();
    throw new Error('Tài khoản đã đổi trong lúc đăng ký.');
  }
  try {
    await setDoc(ref(uid,id),{userId:uid,schemaVersion:1,enabled:true,
      timeZone:zone,endpoint:json.endpoint,keys:{p256dh:json.keys.p256dh,auth:json.keys.auth},
      updatedAt:serverTimestamp()});
    if (auth.currentUser?.uid!==uid) {
      try {await deleteDoc(ref(uid,id));} catch {/* Rules may reject cleanup after the account changed. */}
      await subscription.unsubscribe();
      throw new Error('Tài khoản đã đổi trong lúc đăng ký.');
    }
  } catch (error) {
    try {await deleteDoc(ref(uid,id));} catch {/* Preserve the original error; server cleanup handles stale endpoints. */}
    try {await subscription.unsubscribe();} catch {/* The endpoint is no longer considered active by this client. */}
    throw error;
  }
}

/** Deletes this device's owner-scoped server record and unsubscribes the browser. */
export async function disableCompanionWebPush(uid?:string) {
  const subscription=await currentSubscription();
  let cloudError:unknown;
  if (subscription && uid && auth.currentUser?.uid===uid) {
    try {
      const id=await deviceId(subscription.endpoint);
      await deleteDoc(ref(uid,id));
    } catch(error) {cloudError=error;}
  }
  try {await subscription?.unsubscribe();} catch(error) {if(!cloudError)cloudError=error;}
  if (cloudError) throw new Error('Đã tắt nhắc trên thiết bị, nhưng chưa xác nhận được việc xóa đăng ký trên tài khoản.');
}
