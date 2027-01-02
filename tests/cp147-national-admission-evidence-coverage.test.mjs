import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  admissionCoverageYears,
  officialUniversities,
} from "../src/data/officialAdmissionSources.ts";
import { buildAdmissionEvidenceCoverage } from "../src/lib/admissionEvidenceCoverage.ts";
import { auditNationalCoverage } from "../src/lib/nationalCoverageAudit.ts";
const baseline = auditNationalCoverage();

const coverage = buildAdmissionEvidenceCoverage();

test("CP147 coverage matrix is bounded to the curated registry, not a national denominator", () => {
  assert.equal(coverage.scope, "CURATED_REGISTRY_ONLY");
  assert.equal(coverage.nationalDenominator, null);
  assert.equal(coverage.rows.length, officialUniversities.length * admissionCoverageYears.length);
  assert.equal(coverage.rows.length, 144);
  assert.equal(coverage.summary.find((row) => row.year === 2026)?.registryInstitutions, 36);
});

test("CP147 2026 source, method, cutoff and programme coverage matches the existing audited baseline", () => {
  const row = coverage.summary.find((item) => item.year === 2026);
  assert.equal(row?.institutionsWithSources, 36);
  const audited = baseline.summary.find((item) => item.year === 2026);
  assert.equal(row?.methodsReviewed, audited?.methodSchools);
  assert.equal(row?.institutionsWithCutoffs, audited?.cutoffSchools);
  assert.equal(row?.institutionsWithProgrammes, audited?.programSchools);
  assert.equal(row?.institutionsWithCombinationEvidence, audited?.combinationSchools);
  assert.ok((row?.institutionsWithMappedCombinations ?? 0) > 0);
  assert.ok((row?.institutionsWithPublishedQuotas ?? 0) > 0);
});

test("CP147 2025 and 2024 history remains separate and is not filled from 2026", () => {
  const y2025 = coverage.summary.find((row) => row.year === 2025);
  const y2024 = coverage.summary.find((row) => row.year === 2024);
  assert.equal(y2025?.institutionsWithSources, 13);
  assert.equal(y2025?.methodsReviewed, 7);
  assert.equal(y2025?.institutionsWithCutoffs, baseline.summary.find((row) => row.year === 2025)?.cutoffSchools);
  assert.equal(y2024?.institutionsWithSources, 12);
  assert.equal(y2024?.methodsReviewed, 8);
  assert.equal(y2024?.institutionsWithCutoffs, baseline.summary.find((row) => row.year === 2024)?.cutoffSchools);
  const ftu = coverage.rows.find((row) => row.institutionId === "ftu" && row.year === 2025);
  assert.equal(ftu?.methodsStatus, "SOURCE_AVAILABLE_NEEDS_METHOD_REVIEW");
  assert.equal(ftu?.counts.cutoffRecords, 0);
});

test("CP147 2027 missing records are monitoring tasks, never a claim that a school has not published", () => {
  const row = coverage.rows.find((item) => item.institutionId === "hust" && item.year === 2027);
  assert.equal(row?.sourceStatus, "NOT_IN_LOCAL_REGISTRY");
  assert.equal(row?.methodsStatus, "NO_YEAR_SOURCE_IN_LOCAL_REGISTRY");
  assert.equal(row?.cutoffStatus, "NOT_ASSESSED_NO_YEAR_SOURCE");
  assert.equal(row?.priority, "P1_2027_MONITOR");
  assert.match(row?.note ?? "", /không phải bằng chứng trường chưa công bố/);
  assert.ok(coverage.tasks.some((task) =>
    task.institutionId === "hust" &&
    task.year === 2027 &&
    task.action === "CHECK_2027_OFFICIAL_SOURCE",
  ));
  assert.equal(coverage.tasks.some((task) => task.institutionId === "hust" && task.year === 2027 && task.facet === "methods"), false);
  assert.equal(row?.missingFacets.includes("cutoffs"), false);
});

test("CP147 quota and cutoff gaps are described as missing local evidence, not zero school policy", () => {
  const row = coverage.rows.find((item) => item.institutionId === "hust" && item.year === 2026);
  assert.ok(row);
  assert.equal(row.cutoffStatus, "CUTOFF_RECORDS_PRESENT");
  const withoutCutoff = coverage.rows.find((item) => item.institutionId === "tdtu" && item.year === 2025);
  assert.equal(withoutCutoff?.cutoffStatus, "NO_LOCAL_CUTOFF_RECORDS");
  assert.match(withoutCutoff?.note ?? "", /không phải độ phủ toàn quốc/);
});

test("CP147 exposes tuition, scholarship and structured eligibility as schema blockers", () => {
  assert.deepEqual(
    coverage.schemaGaps.map((item) => item.facet),
    ["tuition", "scholarships", "eligibility"],
  );
  assert.ok(coverage.schemaGaps.every((item) => item.status === "NOT_STRUCTURED"));
  assert.equal(coverage.taskCountsByFacet.official_source, 83);
  assert.ok(coverage.tasks.every((task) => task.sourceUrl.startsWith("https://")));
});

test("CP147 injected source fixtures preserve exact school and year matching", () => {
  const school = officialUniversities.find((item) => item.id === "ftu");
  assert.ok(school);
  const one = buildAdmissionEvidenceCoverage([school], [], []);
  assert.equal(one.rows.length, admissionCoverageYears.length);
  const y2026 = one.rows.find((item) => item.year === 2026);
  assert.equal(y2026?.sourceStatus, "SOURCE_AVAILABLE");
  assert.equal(y2026?.methodsStatus, "METHODS_REVIEWED");
  assert.equal(y2026?.counts.cutoffRecords, 0);
  assert.equal(y2026?.counts.programmeRecords, 0);
});

import { admissionNotices2027, buildAdmissionNoticeWatch2027 } from "../src/data/admissionNoticeWatch2027.ts";

test("2027 notice discovery is separate from verified method and eligibility coverage", () => {
  const w = buildAdmissionNoticeWatch2027(officialUniversities);
  assert.equal(w.registryInstitutions, 36);
  assert.equal(w.noticesLocated, 26);
  assert.equal(w.provisionalNotices, 8);
  assert.equal(w.publishedNotices, 18);
  assert.equal(w.notReviewedInBatch, 10);
  assert.equal(w.methodsPromoted, 0);
  assert.equal(w.eligibilityPromoted, 0);
  assert.equal(w.rows.length, 36);
  assert.equal(new Set(w.rows.map(r => r.institutionId)).size, 36);
  assert.equal(w.rows.find(r => r.institutionId === "ptit")?.sourceStatus, "PROVISIONAL_NOTICE");
  assert.equal(w.rows.find(r => r.institutionId === "uit")?.sourceStatus, "PUBLISHED_NOTICE");
  assert.equal(w.rows.find(r => r.institutionId === "ctump")?.sourceStatus, "PROVISIONAL_NOTICE");
  assert.equal(w.rows.find(r => r.institutionId === "hust")?.sourceStatus, "PROVISIONAL_NOTICE");
  assert.equal(w.rows.find(r => r.institutionId === "agu")?.sourceStatus, "NOT_REVIEWED_IN_THIS_BATCH");
  assert.equal(w.rows.find(r => r.institutionId === "ump")?.sourceStatus, "PUBLISHED_NOTICE");
  assert.equal(w.rows.find(r => r.institutionId === "vnuump")?.sourceStatus, "PUBLISHED_NOTICE");
  assert.equal(buildAdmissionEvidenceCoverage().summary.find(r => r.year === 2027)?.institutionsWithSources, 0);
});

test("2027 discovery rejects mismatched institutions, duplicates, years and deceptive hosts", () => {
  const n = admissionNotices2027[0];
  for (const bad of [
    {...n, sourceUrl: "https://neu.edu.vn.example.com/2027"},
    {...n, sourceUrl: "http://neu.edu.vn/2027"},
    {...n, institutionId: "ctump"},
    {...n, year: 2026},
    {...n, sourceStatus: "VERIFIED_ELIGIBILITY"},
  ]) assert.throws(() => buildAdmissionNoticeWatch2027(officialUniversities, [bad]));
  assert.throws(() => buildAdmissionNoticeWatch2027(officialUniversities, [n, n]));
});

test("student notice panel is scoped to 2027 and stays separate from verified-method results", () => {
  const page = readFileSync(new URL("../src/page/atlas/components/OfficialAdmissionsExplorer.tsx", import.meta.url), "utf8");
  const start = page.indexOf('{year === 2027 && <section className="cla-source-coverage" id="atlas-notice-watch-2027"');
  const end = page.indexOf("</section>}", start);
  assert.ok(start >= 0 && end > start);
  const block = page.slice(start,end);
  assert.match(block,/noticeWatch\.noticesLocated/);
  assert.match(block,/noticeRows\.slice\(0,8\)/);
  assert.match(block,/PROVISIONAL_NOTICE/);
  assert.match(block,/NOT_REVIEWED_IN_THIS_BATCH/);
  assert.match(block,/href=\{row\.sourceUrl\}/);
  assert.match(block,/rel="noopener noreferrer"/);
  assert.match(block,/không được dùng để tính điểm hoặc xác suất trúng tuyển/);
  assert.doesNotMatch(block,/selected\.methods|cutoffUrl|setDoc\(|addDoc\(/);
  assert.match(page,/findOfficialUniversities\(field, year, method\)/);
  assert.match(page,/ministrySummary\.sourceComplete/);
  assert.doesNotMatch(page,/20 dòng snapshot/);
});
