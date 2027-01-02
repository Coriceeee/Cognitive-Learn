import { checkCriterion, eligibilityCriteria, STRUCTURED_EVIDENCE_VERSION } from '../data/structuredAdmissionEvidence.ts';
import type { CriterionContext, CriterionInputs, EligibilityCriterion } from '../data/structuredAdmissionEvidence.ts';
import { parseConditionInput } from './admissionConditionInput.ts';
export { parseConditionInput } from './admissionConditionInput.ts';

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
