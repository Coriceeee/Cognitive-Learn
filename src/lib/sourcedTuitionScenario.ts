import { tuitionEvidence, STRUCTURED_EVIDENCE_VERSION } from '../data/structuredAdmissionEvidence.ts';
import { compareAnnualBudget, parseAnnualBudgetAmount } from './annualBudgetScenario.ts';

export const SOURCED_TUITION_SCENARIO_VERSION = 'cla-sourced-tuition-preview-v1';
export type TuitionScenarioAssumptions = {
  budget: string; living: string; other: string; tuitionCap: string; stressPercent: number;
};

export function findTuitionById(id: string) {
  return tuitionEvidence.find(row => row.id === id) ?? null;
}

/** Only an exact, unique source ID is accepted. No personal data or cost is encoded in the URL. */
export function tuitionIdFromSearch(search: string): string {
  const ids = new URLSearchParams(search).getAll('tuitionEvidence');
  return ids.length === 1 && findTuitionById(ids[0]) ? ids[0] : '';
}

/** Preview only: never mutate a draft; exclude all aid from both comparisons. */
export function buildSourcedTuitionScenario(id: string, assumptions: TuitionScenarioAssumptions) {
  const evidence = findTuitionById(id);
  if (!evidence) return { status: 'NO_SOURCE' as const };
  const result = compareAnnualBudget({
    budget: parseAnnualBudgetAmount(assumptions.budget), tuition: evidence.amount,
    living: parseAnnualBudgetAmount(assumptions.living), other: parseAnnualBudgetAmount(assumptions.other),
    tuitionCap: assumptions.tuitionCap.trim() === '' ? null : parseAnnualBudgetAmount(assumptions.tuitionCap),
    confirmedAid: 0, possibleAid: 0, stressPercent: assumptions.stressPercent,
  });
  if (!result) return { status: 'INCOMPLETE_OR_INVALID_INPUT' as const, evidence };
  return { status: 'READY' as const, evidence, evidenceVersion: STRUCTURED_EVIDENCE_VERSION,
    version: SOURCED_TUITION_SCENARIO_VERSION, budgetEngineVersion: result.version,
    aidAssumption: 'EXCLUDED_FROM_COMPARISON' as const,
    total: result.total, tuitionCapStatus: result.tuitionCapStatus,
    rows: result.rows.filter(row => row.id === 'confirmed' || row.id === 'stress') };
}
