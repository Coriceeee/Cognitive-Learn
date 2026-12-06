import type { AspirationDraftChoice } from './atlasAspirationDraft2026';

/** Browser-memory-only worksheet continuity. Not a database, backup, or security boundary. */
const MAX_ITEMS = 15;
const SESSION_TTL_MS = 30 * 60_000;
type SessionDraft = { uid: string; items: AspirationDraftChoice[]; updatedAt: number };
let active: SessionDraft | null = null;

function validUid(uid: unknown): uid is string {
  return typeof uid === 'string' && uid.trim().length > 0 && uid.length <= 128;
}
function isChoice(value: unknown): value is AspirationDraftChoice {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string' && !!item.id.trim()
    && typeof item.universityName === 'string' && !!item.universityName.trim()
    && typeof item.majorName === 'string' && !!item.majorName.trim()
    && typeof item.majorCode === 'string' && !!item.majorCode.trim()
    && item.year === 2026
    && typeof item.teacherTraining === 'boolean'
    && ['ptit_bvh_source_2026', 'national_source_2026', 'student_entered'].includes(String(item.origin))
    && (item.sourceUrl === null || typeof item.sourceUrl === 'string')
    && Array.isArray(item.combinations) && item.combinations.every(code => typeof code === 'string');
}
function clone(items: readonly AspirationDraftChoice[]): AspirationDraftChoice[] {
  return items.map(item => ({ ...item, combinations: [...item.combinations] }));
}

export function readAtlasAspirationDraft(uid: string, now = Date.now()): AspirationDraftChoice[] {
  if (!validUid(uid) || !Number.isSafeInteger(now) || !active) return [];
  if (active.uid !== uid || now < active.updatedAt || now - active.updatedAt >= SESSION_TTL_MS) {
    active = null;
    return [];
  }
  return clone(active.items);
}

export function writeAtlasAspirationDraft(uid: string, items: readonly AspirationDraftChoice[], now = Date.now()): boolean {
  if (!validUid(uid) || !Number.isSafeInteger(now) || !Array.isArray(items) || items.length > MAX_ITEMS || !items.every(isChoice)) {
    if (active?.uid === uid) active = null;
    return false;
  }
  if (active?.uid === uid && now < active.updatedAt) {
    active = null;
    return false;
  }
  active = { uid, items: clone(items), updatedAt: now };
  return true;
}

export function clearAtlasAspirationDraft(uid?: string): void {
  if (uid === undefined || active?.uid === uid) active = null;
}

/** Clear a prior owner's worksheet on auth identity changes, including sign-out. */
export function clearAtlasAspirationDraftOnOwnerChange(previousUid: string | null, nextUid: string | null): boolean {
  if (previousUid === nextUid) return false;
  clearAtlasAspirationDraft(previousUid ?? undefined);
  return true;
}
