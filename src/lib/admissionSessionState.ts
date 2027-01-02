import { parseConditionInput } from './admissionConditionInput.ts';
import type { AdmissionConditionField } from './admissionConditionInput.ts';

export const ADMISSION_SESSION_YEAR = 2027;
export const SHARED_ADMISSION_FIELDS = ['graduationYear', 'examYear', 'vsatYear'] as const;
export type SharedAdmissionField = typeof SHARED_ADMISSION_FIELDS[number];
export type AdmissionSessionInputs = Partial<Record<SharedAdmissionField, string>>;
export type AdmissionSessionRecord = Readonly<{
  year: number; origin: 'SELF_REPORTED_ASSUMPTIONS'; values: Readonly<AdmissionSessionInputs>;
}>;

/** Only reusable year fields. Wish rank belongs to a selected programme, never a general profile. */
export function createAdmissionSession(raw: AdmissionSessionInputs, year: number): AdmissionSessionRecord | null {
  if (year !== ADMISSION_SESSION_YEAR || !raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (Object.keys(raw).some(key => !SHARED_ADMISSION_FIELDS.includes(key as SharedAdmissionField))) return null;
  const values: AdmissionSessionInputs = {};
  for (const field of SHARED_ADMISSION_FIELDS) {
    const value = raw[field];
    if (value === undefined || (typeof value === 'string' && !value.trim())) continue;
    const parsed = parseConditionInput(field, value);
    if (parsed === undefined) return null;
    values[field] = String(parsed);
  }
  if (!Object.keys(values).length) return null;
  return {year, origin:'SELF_REPORTED_ASSUMPTIONS', values};
}

/** Explicit import only: exact year, applicable fields, never overwrite a nonblank input. */
export function fillMissingAdmissionInputs(record: AdmissionSessionRecord | null, year: number,
  fields: readonly AdmissionConditionField[], current: Partial<Record<AdmissionConditionField,string>>) {
  const next = {...current};
  if (!record || record.year !== year || record.origin !== 'SELF_REPORTED_ASSUMPTIONS') return next;
  for (const field of SHARED_ADMISSION_FIELDS) {
    const value = record.values[field];
    if (fields.includes(field) && !(current[field] ?? '').trim() && parseConditionInput(field,value) !== undefined) next[field] = value;
  }
  return next;
}

export type AdmissionSessionOwner = Readonly<{uid:string; generation:number}>;
export function sameAdmissionSession(a: AdmissionSessionOwner | null, b: AdmissionSessionOwner | null, currentUid: string | undefined) {
  return !!a && !!b && !!currentUid && a.uid === currentUid && b.uid === currentUid && a.generation === b.generation;
}
