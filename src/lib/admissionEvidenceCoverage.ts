import {
  admissionCoverageYears,
  officialAdmissionRegistryMeta,
  officialUniversities,
  type AdmissionYear,
  type OfficialUniversity,
} from "../data/officialAdmissionSources.ts";
import { nationalCutoffs, type NationalCutoff } from "./nationalAdmissionRegistry.ts";
import {
  buildNationalPathwayCatalogue,
  type PathwayProgram,
} from "./nationalAdmissionPathways2026.ts";

export type AdmissionEvidenceFacet =
  | "official_source"
  | "methods"
  | "programmes"
  | "combinations"
  | "quotas"
  | "cutoffs";

export type AdmissionEvidenceTask = {
  id: string;
  institutionId: string;
  institutionName: string;
  year: AdmissionYear;
  facet: AdmissionEvidenceFacet;
  priority: "P1_2027_MONITOR" | "P1_2026_BACKFILL" | "P2_HISTORICAL_BACKFILL";
  sourceUrl: string;
  action:
    | "CHECK_2027_OFFICIAL_SOURCE"
    | "VERIFY_OFFICIAL_YEAR_SOURCE"
    | "REVIEW_METHODS_AND_CONDITIONS"
    | "IMPORT_OFFICIAL_PROGRAMMES"
    | "MAP_PUBLISHED_COMBINATIONS"
    | "IMPORT_PUBLISHED_QUOTAS"
    | "IMPORT_YEAR_METHOD_SCALE_CUTOFFS";
  note: string;
};

export type AdmissionEvidenceCoverageRow = {
  institutionId: string;
  institutionName: string;
  year: AdmissionYear;
  sourceUrl: string | null;
  reviewUrl: string;
  sourceStatus: "SOURCE_AVAILABLE" | "NOT_IN_LOCAL_REGISTRY";
  methodsStatus:
    | "METHODS_REVIEWED"
    | "SOURCE_AVAILABLE_NEEDS_METHOD_REVIEW"
    | "NO_YEAR_SOURCE_IN_LOCAL_REGISTRY";
  programmeStatus:
    | "PROGRAMME_RECORDS_IMPORTED"
    | "NO_LOCAL_PROGRAMME_RECORDS"
    | "NOT_TRACKED_FOR_YEAR";
  combinationStatus:
    | "MAPPED_RECORDS_PRESENT"
    | "PARTIALLY_MAPPED"
    | "NO_LOCAL_COMBINATION_EVIDENCE"
    | "UNMAPPED_EVIDENCE_ONLY"
    | "NOT_TRACKED_FOR_YEAR";
  quotaStatus:
    | "PUBLISHED_QUOTA_RECORDS_PRESENT"
    | "NO_LOCAL_QUOTA_RECORDS"
    | "NOT_TRACKED_FOR_YEAR";
  cutoffStatus: "CUTOFF_RECORDS_PRESENT" | "NO_LOCAL_CUTOFF_RECORDS" | "NOT_ASSESSED_NO_YEAR_SOURCE";
  counts: {
    methodTags: number;
    programmeRecords: number;
    combinationEvidence: number;
    mappedCombinationEvidence: number;
    unmappedCombinationEvidence: number;
    quotaProgrammeRecords: number;
    cutoffRecords: number;
  };
  priority: AdmissionEvidenceTask["priority"];
  missingFacets: AdmissionEvidenceFacet[];
  note: string;
};

const taskAction: Record<AdmissionEvidenceFacet, AdmissionEvidenceTask["action"]> = {
  official_source: "VERIFY_OFFICIAL_YEAR_SOURCE",
  methods: "REVIEW_METHODS_AND_CONDITIONS",
  programmes: "IMPORT_OFFICIAL_PROGRAMMES",
  combinations: "MAP_PUBLISHED_COMBINATIONS",
  quotas: "IMPORT_PUBLISHED_QUOTAS",
  cutoffs: "IMPORT_YEAR_METHOD_SCALE_CUTOFFS",
};

function priorityFor(year: AdmissionYear): AdmissionEvidenceTask["priority"] {
  if (year === 2027) return "P1_2027_MONITOR";
  if (year === 2026) return "P1_2026_BACKFILL";
  return "P2_HISTORICAL_BACKFILL";
}

/**
 * Audits only CLA's curated registry and imported records. A missing local record
 * is never interpreted as proof that an institution did not publish that fact.
 */
export function buildAdmissionEvidenceCoverage(
  schools: readonly OfficialUniversity[] = officialUniversities,
  cutoffs: readonly NationalCutoff[] = nationalCutoffs,
  programmes: readonly PathwayProgram[] = buildNationalPathwayCatalogue(),
) {
  const rows: AdmissionEvidenceCoverageRow[] = schools.flatMap((school) =>
    admissionCoverageYears.map((year) => {
      const source = school.years.find((item) => item.year === year);
      const yearCutoffs = cutoffs.filter(
        (item) => item.universityId === school.id && item.year === year,
      );
      const yearProgrammes = programmes.filter(
        (item) => item.universityId === school.id && item.year === year,
      );
      const combinationEvidence = yearProgrammes.reduce(
        (total, item) => total + item.evidence.length,
        0,
      );
      const mappedCombinationEvidence = yearProgrammes.reduce(
        (total, item) =>
          total + item.evidence.filter((evidence) => evidence.subjects !== null).length,
        0,
      );
      const unmappedCombinationEvidence =
        combinationEvidence - mappedCombinationEvidence;
      const quotaProgrammeRecords = yearProgrammes.filter(
        (item) => Number.isFinite(item.publishedQuota) && (item.publishedQuota ?? 0) > 0,
      ).length;
      const programmeTracked = year === 2026;
      const sourceStatus = source ? "SOURCE_AVAILABLE" : "NOT_IN_LOCAL_REGISTRY";
      const methodsStatus = !source
        ? "NO_YEAR_SOURCE_IN_LOCAL_REGISTRY"
        : source.detailsStatus === "institution_method_verified"
          ? "METHODS_REVIEWED"
          : "SOURCE_AVAILABLE_NEEDS_METHOD_REVIEW";
      const programmeStatus = !programmeTracked
        ? "NOT_TRACKED_FOR_YEAR"
        : yearProgrammes.length
          ? "PROGRAMME_RECORDS_IMPORTED"
          : "NO_LOCAL_PROGRAMME_RECORDS";
      const combinationStatus = !programmeTracked
        ? "NOT_TRACKED_FOR_YEAR"
        : combinationEvidence === 0
          ? "NO_LOCAL_COMBINATION_EVIDENCE"
          : mappedCombinationEvidence === 0
            ? "UNMAPPED_EVIDENCE_ONLY"
            : unmappedCombinationEvidence > 0
            ? "PARTIALLY_MAPPED"
            : "MAPPED_RECORDS_PRESENT";
      const quotaStatus = !programmeTracked
        ? "NOT_TRACKED_FOR_YEAR"
        : quotaProgrammeRecords > 0
          ? "PUBLISHED_QUOTA_RECORDS_PRESENT"
          : "NO_LOCAL_QUOTA_RECORDS";
      const cutoffStatus = year === 2027 && !source
        ? "NOT_ASSESSED_NO_YEAR_SOURCE"
        : yearCutoffs.length
          ? "CUTOFF_RECORDS_PRESENT"
          : "NO_LOCAL_CUTOFF_RECORDS";

      const missingFacets: AdmissionEvidenceFacet[] = [];
      if (!source) missingFacets.push("official_source");
      if (source && methodsStatus !== "METHODS_REVIEWED") missingFacets.push("methods");
      if (programmeTracked && yearProgrammes.length === 0) missingFacets.push("programmes");
      if (
        programmeTracked &&
        (mappedCombinationEvidence === 0 || unmappedCombinationEvidence > 0)
      ) missingFacets.push("combinations");
      if (programmeTracked && quotaProgrammeRecords === 0) missingFacets.push("quotas");
      if (year !== 2027 && yearCutoffs.length === 0) missingFacets.push("cutoffs");

      return {
        institutionId: school.id,
        institutionName: school.name,
        year,
        sourceUrl: source?.schemeUrl ?? null,
        reviewUrl: source?.schemeUrl ?? school.portalUrl,
        sourceStatus,
        methodsStatus,
        programmeStatus,
        combinationStatus,
        quotaStatus,
        cutoffStatus,
        counts: {
          methodTags: source?.methods.length ?? 0,
          programmeRecords: yearProgrammes.length,
          combinationEvidence,
          mappedCombinationEvidence,
          unmappedCombinationEvidence,
          quotaProgrammeRecords,
          cutoffRecords: yearCutoffs.length,
        },
        priority: priorityFor(year),
        missingFacets,
        note: year === 2027 && !source
          ? "Chưa có nguồn năm 2027 trong registry CLA. Đây không phải bằng chứng trường chưa công bố; cần kiểm tra cổng chính thức của từng trường."
          : "Số liệu phản ánh bản ghi hiện có trong CLA, không phải độ phủ toàn quốc hoặc khẳng định cơ sở không có dữ liệu.",
      };
    }),
  );

  const summary = admissionCoverageYears.map((year) => {
    const yearRows = rows.filter((row) => row.year === year);
    return {
      year,
      registryInstitutions: yearRows.length,
      institutionsWithSources: yearRows.filter((row) => row.sourceStatus === "SOURCE_AVAILABLE").length,
      methodsReviewed: yearRows.filter((row) => row.methodsStatus === "METHODS_REVIEWED").length,
      archiveOnlyOrNeedsReview: yearRows.filter(
        (row) => row.methodsStatus === "SOURCE_AVAILABLE_NEEDS_METHOD_REVIEW",
      ).length,
      institutionsWithCutoffs: yearRows.filter((row) => row.counts.cutoffRecords > 0).length,
      institutionsWithProgrammes: yearRows.filter((row) => row.counts.programmeRecords > 0).length,
      institutionsWithCombinationEvidence: yearRows.filter(
        (row) => row.counts.combinationEvidence > 0,
      ).length,
      institutionsWithMappedCombinations: yearRows.filter(
        (row) => row.counts.mappedCombinationEvidence > 0,
      ).length,
      institutionsWithPublishedQuotas: yearRows.filter(
        (row) => row.counts.quotaProgrammeRecords > 0,
      ).length,
    };
  });

  const tasks: AdmissionEvidenceTask[] = rows.flatMap((row) =>
    row.missingFacets.map((facet) => ({
      id: [row.institutionId, row.year, facet].join(":"),
      institutionId: row.institutionId,
      institutionName: row.institutionName,
      year: row.year,
      facet,
      priority: row.priority,
      sourceUrl: row.reviewUrl,
      action: row.year === 2027 && facet === "official_source"
        ? "CHECK_2027_OFFICIAL_SOURCE"
        : taskAction[facet],
      note: row.note,
    })),
  );

  const schemaGaps = [
    {
      facet: "tuition",
      status: "NOT_STRUCTURED",
      note: "Chưa có mô hình dữ liệu học phí theo năm, chương trình, cơ sở, loại phí và lộ trình thu.",
      nextAction: "Thiết kế bản ghi học phí có nguồn, thời hạn hiệu lực và phân biệt mức dự kiến với mức chính thức.",
    },
    {
      facet: "scholarships",
      status: "NOT_STRUCTURED",
      note: "Chưa có mô hình dữ liệu học bổng theo quỹ, điều kiện, số lượng, giá trị và hạn đăng ký.",
      nextAction: "Thiết kế bản ghi học bổng riêng; không suy ra quyền lợi từ nội dung quảng bá.",
    },
    {
      facet: "eligibility",
      status: "NOT_STRUCTURED",
      note: "Điều kiện xét tuyển chưa được chuẩn hóa đầy đủ thành quy tắc theo ngành, phương thức và năm.",
      nextAction: "Chuẩn hóa điều kiện, ngưỡng, ngoại lệ và minh chứng theo từng đề án tuyển sinh.",
    },
  ] as const;

  const taskCountsByFacet = Object.fromEntries(
    (["official_source", "methods", "programmes", "combinations", "quotas", "cutoffs"] as const)
      .map((facet) => [facet, tasks.filter((task) => task.facet === facet).length]),
  );

  return {
    scope: "CURATED_REGISTRY_ONLY" as const,
    registryReviewedAt: officialAdmissionRegistryMeta.lastReviewedAt,
    nationalDenominator: null,
    rows,
    summary,
    tasks,
    taskCountsByFacet,
    schemaGaps,
    limitations: [
      "The 36-institution registry is curated and is not a national census.",
      "The 2027 missing-source state means not found in the local registry, not proof of non-publication.",
      "Programme, combination and quota coverage is currently tracked only for the 2026 pathway catalogue.",
      "No local cutoff row means not imported into CLA, not that the institution has no cutoff.",
      "Tuition, scholarships and structured eligibility remain schema gaps.",
    ],
  };
}
