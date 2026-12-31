import { readProductConsent, type ProductConsentState } from "../src/lib/studentConsentPolicy.ts";

type PlainRecord = Record<string, unknown>;

function asRecord(value: unknown): PlainRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as PlainRecord
    : null;
}

function stringField(fields: PlainRecord, key: string): string | undefined {
  const field = asRecord(fields[key]);
  return typeof field?.stringValue === "string" ? field.stringValue : undefined;
}

function booleanField(fields: PlainRecord, key: string): boolean | undefined {
  const field = asRecord(fields[key]);
  return typeof field?.booleanValue === "boolean" ? field.booleanValue : undefined;
}

function integerField(fields: PlainRecord, key: string): number | undefined {
  const field = asRecord(fields[key]);
  const raw = field?.integerValue;
  const value = typeof raw === "string" || typeof raw === "number" ? Number(raw) : Number.NaN;
  return Number.isSafeInteger(value) ? value : undefined;
}

/**
 * Decode only the exact Firestore REST fields used by student_consents/{uid}.
 * Missing, malformed, stale, withdrawn, cross-account or research-enabled records
 * never grant permission to send learner context to an external AI provider.
 */
export function readProductConsentFromFirestoreRest(
  document: unknown,
  uid: string,
): ProductConsentState {
  const fields = asRecord(asRecord(document)?.fields);
  if (!fields) return "missing";

  return readProductConsent({
    userId: stringField(fields, "userId"),
    schemaVersion: integerField(fields, "schemaVersion"),
    noticeVersion: stringField(fields, "noticeVersion"),
    productAccepted: booleanField(fields, "productAccepted"),
    researchConsent: booleanField(fields, "researchConsent"),
  }, uid);
}
