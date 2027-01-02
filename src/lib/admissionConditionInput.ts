/** Shared strict input contract for ORIGO and ATLAS; no missing-to-zero coercion. */
export type AdmissionConditionField = 'graduationYear' | 'examYear' | 'vsatYear' | 'wishRank';
export function parseConditionInput(field: AdmissionConditionField, raw: unknown): number | undefined {
  if (typeof raw !== 'string') return undefined;
  const text = raw.trim();
  if (!(field === 'wishRank' ? /^[1-9]\d{0,3}$/ : /^\d{4}$/).test(text)) return undefined;
  const value = Number(text);
  return (field === 'wishRank' ? value >= 1 && value <= 1000 : value >= 1900 && value <= 2100) ? value : undefined;
}
