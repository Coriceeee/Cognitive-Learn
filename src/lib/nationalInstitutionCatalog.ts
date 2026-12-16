import { nationalAdmissionUnits2026, nationalAdmissionUnitSource, type NationalAdmissionUnitSeed } from "../data/nationalAdmissionUnits2026.ts";
import { foldInstitution } from "./institutionDiscovery.ts";

export type NationalAdmissionUnit = NationalAdmissionUnitSeed & {
  id: string;
  sourceId: string;
  sourceUrl: string;
  sourceAsOf: string;
  evidenceStatus: "SOURCE_LISTED";
};

export type NationalAdmissionUnitAudit = {
  valid: boolean;
  errors: string[];
  duplicateCodes: string[];
};

const validEducationLevels = new Set(["HIGHER_EDUCATION", "COLLEGE", "UNKNOWN"]);
const validUnitKinds = new Set(["INSTITUTION", "CAMPUS", "UNKNOWN"]);

export function validateNationalAdmissionUnits(
  rows: readonly NationalAdmissionUnitSeed[] = nationalAdmissionUnits2026,
): NationalAdmissionUnitAudit {
  const errors: string[] = [];
  const seenRows = new Set<number>();
  const codeCounts = new Map<string, number>();
  const codes = new Set(rows.map((row) => row.code));

  for (const row of rows) {
    if (!Number.isInteger(row.sourceRow) || row.sourceRow < 1) {
      errors.push("sourceRow must be a positive integer");
    } else if (seenRows.has(row.sourceRow)) {
      errors.push("duplicate sourceRow: " + row.sourceRow);
    } else {
      seenRows.add(row.sourceRow);
    }

    if (typeof row.code !== "string" || row.code.length < 2 || row.code.length > 20 || !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(row.code)) {
      errors.push("invalid official unit code at source row " + row.sourceRow);
    } else {
      codeCounts.set(row.code, (codeCounts.get(row.code) ?? 0) + 1);
    }

    if (typeof row.name !== "string" || !row.name.trim() || row.name.length > 300) {
      errors.push("invalid official unit name at source row " + row.sourceRow);
    }

    if (!validEducationLevels.has(row.educationLevel)) {
      errors.push("invalid educationLevel at source row " + row.sourceRow);
    }

    if (!validUnitKinds.has(row.unitKind)) {
      errors.push("invalid unitKind at source row " + row.sourceRow);
    }

    if (row.parentCode !== null && !codes.has(row.parentCode)) {
      errors.push("unknown parentCode " + row.parentCode + " at source row " + row.sourceRow);
    }
  }

  const duplicateCodes = [...codeCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([code]) => code)
    .sort();

  return { valid: errors.length === 0, errors, duplicateCodes };
}

export const nationalAdmissionUnits: NationalAdmissionUnit[] = nationalAdmissionUnits2026.map((row) => ({
  ...row,
  id: nationalAdmissionUnitSource.id + ":" + row.sourceRow,
  sourceId: nationalAdmissionUnitSource.id,
  sourceUrl: nationalAdmissionUnitSource.url,
  sourceAsOf: nationalAdmissionUnitSource.sourceAsOf,
  evidenceStatus: "SOURCE_LISTED",
}));

export function searchNationalAdmissionUnits(
  query: string,
  rows: readonly NationalAdmissionUnit[] = nationalAdmissionUnits,
): NationalAdmissionUnit[] {
  const q = foldInstitution(query);
  if (!q) return [...rows].sort((a, b) => a.name.localeCompare(b.name, "vi"));

  return rows
    .filter((row) => {
      const name = foldInstitution(row.name);
      const code = foldInstitution(row.code);
      return code === q || name === q || name.startsWith(q) ||
        q.split(" ").every((token) => name.includes(token));
    })
    .sort((a, b) => {
      const aExact = foldInstitution(a.code) === q || foldInstitution(a.name) === q;
      const bExact = foldInstitution(b.code) === q || foldInstitution(b.name) === q;
      return Number(bExact) - Number(aExact) || a.name.localeCompare(b.name, "vi");
    });
}

export function summarizeNationalAdmissionUnits(
  rows: readonly NationalAdmissionUnit[] = nationalAdmissionUnits,
) {
  return {
    scope: "OFFICIAL_ADMISSION_PORTAL_SNAPSHOT" as const,
    sourceReportedUnits: nationalAdmissionUnitSource.sourceReportedTotal,
    snapshotEntries: rows.length,
    higherEducationUnits: rows.filter((row) => row.educationLevel === "HIGHER_EDUCATION").length,
    collegeUnits: rows.filter((row) => row.educationLevel === "COLLEGE").length,
    unclassifiedUnits: rows.filter((row) => row.educationLevel === "UNKNOWN").length,
    campusUnits: rows.filter((row) => row.unitKind === "CAMPUS").length,
    nationalDenominator: null,
    sourceComplete: nationalAdmissionUnitSource.completeness === "SOURCE_COMPLETE",
  };
}
