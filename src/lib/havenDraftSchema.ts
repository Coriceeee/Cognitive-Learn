import { officialScholarships } from "../data/officialScholarships";
import { parseAnnualBudgetAmount } from "./annualBudgetScenario";

export type HavenBudgetScenarioDraft = {
  budget: string;
  tuition: string;
  living: string;
  other: string;
  confirmedAid: string;
  possibleAid: string;
  tuitionCap: string;
  stressPercent: number;
};

export type HavenScholarshipChecklistDraft = Record<string, string[]>;

export const DEFAULT_HAVEN_BUDGET_SCENARIO: HavenBudgetScenarioDraft = {
  budget: "",
  tuition: "",
  living: "",
  other: "",
  confirmedAid: "",
  possibleAid: "",
  tuitionCap: "",
  stressPercent: 15,
};

const amountFields = [
  "budget", "tuition", "living", "other", "confirmedAid", "possibleAid", "tuitionCap",
] as const;

export function normalizeHavenBudgetScenarioDraft(raw: unknown): HavenBudgetScenarioDraft {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_HAVEN_BUDGET_SCENARIO };
  }
  const record = raw as Record<string, unknown>;
  const text = (value: unknown) => {
    if (typeof value === "string") return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
  };
  const stress = record.stressPercent;
  return {
    budget: text(record.budget),
    tuition: text(record.tuition),
    living: text(record.living),
    other: text(record.other),
    confirmedAid: text(record.confirmedAid),
    possibleAid: text(record.possibleAid),
    tuitionCap: text(record.tuitionCap),
    stressPercent: typeof stress === "number" && Number.isInteger(stress)
      ? Math.min(100, Math.max(0, stress))
      : DEFAULT_HAVEN_BUDGET_SCENARIO.stressPercent,
  };
}

/** Blank fields are valid drafts; any entered amount must match the calculator's VND integer contract. */
export function isValidHavenBudgetScenarioDraft(value: HavenBudgetScenarioDraft): boolean {
  return amountFields.every(key => {
    const raw = value[key].trim();
    if (!raw) return true;
    const amount = parseAnnualBudgetAmount(raw);
    return Number.isSafeInteger(amount) && amount >= 0 && amount <= 1e12;
  }) && Number.isInteger(value.stressPercent)
    && value.stressPercent >= 0 && value.stressPercent <= 100;
}

const allowedChecklist = new Map(
  officialScholarships.map(item => [item.id, new Set(item.documentChecks)] as const),
);

/** Persist only checklist items that actually exist in the official scholarship source register. */
export function normalizeHavenScholarshipChecklistDraft(raw: unknown): HavenScholarshipChecklistDraft {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: HavenScholarshipChecklistDraft = {};
  for (const [id, values] of Object.entries(raw as Record<string, unknown>)) {
    const allowed = allowedChecklist.get(id);
    if (!allowed || !Array.isArray(values)) continue;
    const selected = [...new Set(values.filter((value): value is string =>
      typeof value === "string" && allowed.has(value)))];
    if (selected.length) result[id] = selected;
  }
  return result;
}
