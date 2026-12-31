import { EmailAuthProvider, getIdTokenResult, linkWithCredential, reload, type User } from "firebase/auth";
import { doc, getDocFromServer } from "firebase/firestore";
import { auth, db } from "./firebase";
import { checkAccountDocument, readAccountDocumentWithRetry } from "./accountVerification";

const RECENT_LOGIN_MS = 5 * 60 * 1000;

export function mayOfferQrPassword(user: Pick<User, "email" | "emailVerified" | "providerData"> | null | undefined) {
  return Boolean(user?.email && user.emailVerified &&
    user.providerData.some(provider => provider.providerId === "google.com") &&
    !user.providerData.some(provider => provider.providerId === "password"));
}

export function validQrPassword(password: string, confirm: string) {
  return password === confirm && password.length >= 12 && password.length <= 128;
}

function assertSameAccount(user: User, uid: string, email: string) {
  if (user.uid !== uid || auth.currentUser?.uid !== uid || user.email !== email || auth.currentUser.email !== email) {
    throw new Error("CLA_QR_ACCOUNT_CHANGED");
  }
}

/** Link a new provider to the existing verified Student UID. Never creates a user or writes a profile. */
export async function linkQrPassword(uid: string, password: string, confirm: string): Promise<void> {
  if (!validQrPassword(password, confirm)) throw new Error("CLA_QR_PASSWORD_INVALID");
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.email || !mayOfferQrPassword(user)) {
    throw new Error("CLA_QR_NOT_ELIGIBLE");
  }
  const email = user.email;
  await reload(user);
  assertSameAccount(user, uid, email);
  if (!mayOfferQrPassword(user)) throw new Error("CLA_QR_NOT_ELIGIBLE");
  const token = await getIdTokenResult(user, true);
  const authenticatedAt = Date.parse(token.authTime);
  const snapshot = await readAccountDocumentWithRetry(() => getDocFromServer(doc(db, "users", uid)));
  const account = checkAccountDocument(snapshot.exists(), snapshot.exists() ? snapshot.data() : null);
  assertSameAccount(user, uid, email);
  if (account.status !== "ready" || account.role !== "student" || !mayOfferQrPassword(user)) {
    throw new Error("CLA_QR_NOT_ELIGIBLE");
  }
  const age = Date.now() - authenticatedAt;
  if (!Number.isFinite(age) || age < 0 || age > RECENT_LOGIN_MS) {
    throw new Error("CLA_QR_RECENT_LOGIN_REQUIRED");
  }
  const result = await linkWithCredential(user, EmailAuthProvider.credential(email, password));
  if (result.user.uid !== uid || auth.currentUser?.uid !== uid) throw new Error("CLA_QR_ACCOUNT_CHANGED");
}
