/** Explicit, short-lived in-memory handoff. No database writes, URL parameters or browser storage.
 * A preference is not an eligibility result or a score target. */
export type AdmissionGoal = { majorName: string; universityName: string; majorCode: string; year: number };
type PendingGoal = { uid: string; goal: AdmissionGoal; createdAt: number; expires: number };
let pending: PendingGoal | null = null;
const HANDOFF_TTL_MS = 5 * 60_000;
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function normalizeField(value: unknown, maxCodePoints: number): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.normalize('NFC').replace(/[\\u0000-\\u001f\\u007f-\\u009f]/g, ' ').replace(/\\s+/g, ' ').trim();
  const bounded = Array.from(normalized).slice(0, maxCodePoints).join('').trim();
  return bounded || null;
}
export function stageAdmissionGoal(uid: string, goal: AdmissionGoal, now = Date.now()): boolean {
  // Fail closed: a malformed new attempt must never leave an older goal pending.
  pending = null;
  if (typeof uid !== 'string' || !uid.trim() || uid.length > 128 || !Number.isFinite(now) || !isRecord(goal)) return false;
  const majorName = normalizeField(goal.majorName, 120);
  const universityName = normalizeField(goal.universityName, 120);
  const majorCode = normalizeField(goal.majorCode, 30);
  const year = goal.year;
  const expires = now + HANDOFF_TTL_MS;
  if (!majorName || !universityName || !majorCode || !Number.isSafeInteger(year) || (year as number) < 2000 || (year as number) > 2100 || !Number.isFinite(expires)) return false;
  pending = { uid, goal: { majorName, universityName, majorCode, year: year as number }, createdAt: now, expires };
  return true;
}
export function readAdmissionGoal(uid: string, now = Date.now()): AdmissionGoal | null {
  if (!pending) return null;
  if (!uid || pending.uid !== uid || !Number.isFinite(now) || now < pending.createdAt || now >= pending.expires) { pending = null; return null; }
  return { ...pending.goal };
}
export function clearAdmissionGoal(): void { pending = null; }
export function formatAdmissionGoal(goal: AdmissionGoal): string {
  const suffix = ` (${goal.majorCode}, ${goal.year})`;
  const available = 120 - suffix.length;
  const name = `${goal.majorName} · ${goal.universityName}`;
  return (name.length > available ? name.slice(0, available - 1) + "…" : name) + suffix;
}
