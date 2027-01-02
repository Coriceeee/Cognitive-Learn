import { checkCriterion, eligibilityCriteria, STRUCTURED_EVIDENCE_VERSION } from '../data/structuredAdmissionEvidence.ts';
import type { CriterionContext, CriterionInputs, EligibilityCriterion } from '../data/structuredAdmissionEvidence.ts';

export const ELIGIBILITY_COMPARISON_VERSION = 'cla-structured-eligibility-comparison-v1';
export type ConditionField = EligibilityCriterion['field'];
export type SelfReportedConditions = Partial<Record<ConditionField, string>>;
export type ConditionOption = Readonly<{ id: string; context: Readonly<CriterionContext>; fields: readonly ConditionField[] }>;
const sameContext = (rule: CriterionContext, context: CriterionContext) =>
  rule.institutionId === context.institutionId && rule.admissionYear === context.admissionYear &&
  rule.scope === context.scope && rule.method === context.method;

/** Only contexts actually present in the source register are selectable. */
export function conditionOptions(year: number): ConditionOption[] {
  const options = new Map<string, ConditionOption>();
  for (const rule of eligibilityCriteria.filter(r => r.admissionYear === year)) {
    const context = {institutionId: rule.institutionId, admissionYear: rule.admissionYear, scope: rule.scope, method: rule.method};
    const id = JSON.stringify([context.institutionId, context.admissionYear, context.scope, context.method]);
    const previous = options.get(id);
    const fields = Array.from(new Set([...(previous?.fields ?? []), rule.field]));
    options.set(id, {id, context, fields});
  }
  return [...options.values()];
}

/** Explicit text inputs only. Do not coerce missing, malformed or unsupported values to zero. */
export function parseConditionInput(field: ConditionField, raw: unknown): number | undefined {
  if (typeof raw !== 'string') return undefined;
  const text = raw.trim();
  if (!(field === 'wishRank' ? /^[1-9]\d{0,3}$/ : /^\d{4}$/).test(text)) return undefined;
  const value = Number(text);
  return (field === 'wishRank' ? value >= 1 && value <= 1000 : value >= 1900 && value <= 2100) ? value : undefined;
}

/** Partial rule-by-rule comparison, not an eligibility or admission verdict. No writes. */
export function compareSelfReportedConditions(context: CriterionContext, raw: SelfReportedConditions) {
  const rules = eligibilityCriteria.filter(rule => sameContext(rule, context));
  const values: CriterionInputs = {};
  for (const rule of rules) values[rule.field] = parseConditionInput(rule.field, raw[rule.field]);
  const rows = rules.map(rule => ({rule, status: checkCriterion(rule.id, context, values).status}));
  return {
    version: ELIGIBILITY_COMPARISON_VERSION, evidenceVersion: STRUCTURED_EVIDENCE_VERSION,
    scope: 'PARTIAL_CONDITIONS_ONLY' as const, inputOrigin: 'SELF_REPORTED_ASSUMPTIONS' as const,
    context: {...context}, rows,
    counts: {checked: rows.length, matches: rows.filter(r => r.status === 'MATCHES_CHECKED_CONDITION').length,
      nonmatches: rows.filter(r => r.status === 'DOES_NOT_MATCH_CHECKED_CONDITION').length,
      unknown: rows.filter(r => r.status === 'UNKNOWN').length},
    overallEligibility: 'NOT_ASSESSED' as const,
  };
}
