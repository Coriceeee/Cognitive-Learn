import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  officialUniversities,
  officialAdmissionRegistryMeta,
  getAdmissionYearStatus,
} from "../src/data/officialAdmissionSources.ts";
import {
  institutionDiscovery,
  institutionDiscoverySummary,
} from "../src/lib/institutionDiscovery.ts";
import { institutionDiscoveryCrosswalk } from "../src/data/institutionDiscovery2026.ts";
import assert from "node:assert/strict";
import {
  nationalAdmissionUnits2026,
  nationalAdmissionUnitSource,
} from "../src/data/nationalAdmissionUnits2026.ts";
import {
  nationalAdmissionUnits,
  searchNationalAdmissionUnits,
  summarizeNationalAdmissionUnits,
  validateNationalAdmissionUnits,
} from "../src/lib/nationalInstitutionCatalog.ts";
import {
  buildMoetAdmissionSnapshot,
  parseMoetDirectoryHtml,
} from "../tools/import_moet_admission_units.mjs";


test("CP141 expands the curated admission registry with four source-verified 2026 institutions", () => {
  const expected = [
    ["hvnh", "NHH", "https://hvnh.edu.vn/hvnh/vi/thong-tin-tuyen-sinh/hoc-vien-ngan-hang-cong-bo-phuong-thuc-xet-tuyen-dai-hoc-chinh-quy-nam-2026-3537.html"],
    ["hvtc", "HTC", "https://xettuyen.hvtc.edu.vn/Template/To%20gap%20TTTS%202026.pdf"],
    ["haui", "DCN", "https://haui.edu.vn/tin-tuc/thong-bao-tuyen-sinh-dai-hoc-chinh-quy-nam-2026"],
    ["ntu", "TSN", "https://tuyensinh.ntu.edu.vn/trang-chu/de-an-tuyen-sinh"],
  ];
  for (const [id, code, source] of expected) {
    const school = officialUniversities.find(row => row.id === id);
    assert.ok(school, `missing registry record: ${id}`);
    assert.equal(school.admissionCode, code);
    assert.ok(school.admissionCodeSource);
    const year = school.years.find(row => row.year === 2026);
    assert.ok(year);
    assert.equal(year.schemeUrl, source);
    assert.equal(year.detailsStatus, "institution_method_verified");
    assert.ok(year.methods.length > 0);
    assert.equal(year.cutoffUrl, undefined, "do not invent a cutoff source");
    assert.equal(school.years.some(row => row.year === 2025 || row.year === 2024), false);
  }
  assert.equal(officialUniversities.length, 36);
  assert.equal(new Set(officialUniversities.map(row => row.id)).size, 36);
  assert.equal(officialAdmissionRegistryMeta.lastReviewedAt, "2026-12-16");
  const year2026 = getAdmissionYearStatus(2026);
  assert.equal(year2026.institutionsWithSources, 36);
  assert.equal(year2026.methodVerifiedCount, 21);
});

test("CP141 links only the exact survey identities that now have reviewed admission sources", () => {
  assert.equal(institutionDiscoveryCrosswalk[12], "ntu");
  assert.equal(institutionDiscoveryCrosswalk[64], "haui");
  assert.equal(institutionDiscoveryCrosswalk[75], "hvtc");
  const summary = institutionDiscoverySummary();
  assert.equal(summary.entries, 109);
  assert.equal(summary.surveyEntries, 99);
  assert.equal(summary.registryEntries, 36);
  assert.equal(summary.explicitlyLinked, 26);
  assert.equal(summary.discoveryOnly, 73);
  assert.ok(institutionDiscovery.some(row => row.registryId === "hvnh" && row.directoryRow === null));
});

test("official portal snapshot preserves exact source identity and partial scope", () => {
  assert.equal(nationalAdmissionUnitSource.url, "https://tuyensinh.moet.gov.vn/ts/thong-tin");
  assert.equal(nationalAdmissionUnitSource.sourceReportedTotal, 405);
  assert.equal(nationalAdmissionUnitSource.snapshotEntries, 405);
  assert.equal(nationalAdmissionUnitSource.completeness, "PARTIAL");
  assert.equal(nationalAdmissionUnitSource.nationalDenominator, null);
  assert.equal(nationalAdmissionUnits.length, 405);
  assert.deepEqual(validateNationalAdmissionUnits().errors, []);
});

test("official admission unit codes preserve case and accept hyphenated identifiers", () => {
  const html = "<table><tr><th>STT</th><th>Mã đơn vị</th><th>Tên đơn vị</th></tr><tr><td>1</td><td>dbdhss</td><td>TRƯỜNG DỰ BỊ ĐẠI HỌC DÂN TỘC SẦM SƠN</td></tr><tr><td>2</td><td>YHB-THC</td><td>PHÂN HIỆU TRƯỜNG ĐẠI HỌC Y HÀ NỘI TẠI TỈNH THANH HÓA</td></tr></table>";
  const parsed = parseMoetDirectoryHtml(html);
  assert.equal(parsed[0].code, "dbdhss");
  assert.equal(parsed[1].code, "YHB-THC");
  const snapshot = buildMoetAdmissionSnapshot(parsed, {
    asOf: "2026-11-25",
    reportedTotal: 2,
    retrievedAt: "2026-12-16T00:00:00.000Z",
  });
  assert.equal(snapshot.entries[0].code, "dbdhss");
  assert.equal(snapshot.entries[1].code, "YHB-THC");
  const audit = validateNationalAdmissionUnits([
    { ...nationalAdmissionUnits2026[0], sourceRow: 21, code: "dbdhss" },
    { ...nationalAdmissionUnits2026[1], sourceRow: 22, code: "YHB-THC" },
  ]);
  assert.deepEqual(audit.errors, []);
});

test("university, college, and unclassified units are counted separately", () => {
  const summary = summarizeNationalAdmissionUnits();
  assert.equal(summary.higherEducationUnits, 10);
  assert.equal(summary.collegeUnits, 39);
  assert.equal(summary.unclassifiedUnits, 356);
  assert.equal(summary.campusUnits, 1);
  assert.equal(summary.nationalDenominator, null);
  assert.equal(summary.sourceComplete, false);
});

test("official code search and accent-insensitive name search work", () => {
  assert.equal(searchNationalAdmissionUnits("C05")[0].name, "TRƯỜNG CAO ĐẲNG SƯ PHẠM HÀ GIANG");
  assert.equal(searchNationalAdmissionUnits("cao dang cao bang")[0].code, "C06");
  assert.equal(searchNationalAdmissionUnits("BKA")[0].name, "ĐẠI HỌC BÁCH KHOA HÀ NỘI");
  const lowercaseCode = { ...nationalAdmissionUnits[0], code: "dbdhss" };
  const hyphenatedCode = { ...nationalAdmissionUnits[1], code: "YHB-THC" };
  assert.equal(searchNationalAdmissionUnits("DBDHSS", [lowercaseCode])[0].code, "dbdhss");
  assert.equal(searchNationalAdmissionUnits("yhb-thc", [hyphenatedCode])[0].code, "YHB-THC");
  assert.equal(searchNationalAdmissionUnits("not-a-real-unit").length, 0);
});

test("campus parent relation is explicit and does not merge the parent identity", () => {
  const campus = nationalAdmissionUnits.find((row) => row.code === "BVS");
  const parent = nationalAdmissionUnits.find((row) => row.code === "BVH");
  assert.equal(campus.parentCode, "BVH");
  assert.equal(campus.unitKind, "CAMPUS");
  assert.equal(parent.unitKind, "INSTITUTION");
  assert.notEqual(campus.id, parent.id);
});

test("duplicate official codes are surfaced for review instead of silently merged", () => {
  const rows = [
    ...nationalAdmissionUnits2026,
    { ...nationalAdmissionUnits2026[0], sourceRow: 406, name: "HỌC VIỆN QUỐC TẾ - DÒNG LẶP" },
  ];
  const audit = validateNationalAdmissionUnits(rows);
  assert.equal(audit.valid, true);
  assert.deepEqual(audit.duplicateCodes, ["AIS"]);
});

test("invalid parent links and duplicate source row numbers fail closed", () => {
  const invalidParent = [{ ...nationalAdmissionUnits2026[0], parentCode: "UNKNOWN" }];
  assert.equal(validateNationalAdmissionUnits(invalidParent).valid, false);
  const duplicateRow = [nationalAdmissionUnits2026[0], { ...nationalAdmissionUnits2026[1], sourceRow: 1 }];
  assert.equal(validateNationalAdmissionUnits(duplicateRow).valid, false);
});

test("MOET HTML parser extracts code and name without inventing classifications", () => {
  const html = [
    "<table>",
    "<tr><th>STT</th><th>Mã đơn vị</th><th>Tên đơn vị</th></tr>",
    "<tr><td>1</td><td>ABC</td><td>TRƯỜNG ĐẠI HỌC A &amp; B</td></tr>",
    "<tr><td>2</td><td>C05</td><td>TRƯỜNG CAO ĐẲNG C</td></tr>",
    "</table>",
  ].join("");
  const rows = parseMoetDirectoryHtml(html);
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => row.code !== "STT"));
  assert.equal(rows[0].code, "ABC");
  assert.equal(rows[0].name, "TRƯỜNG ĐẠI HỌC A & B");
  assert.equal(rows[0].educationLevel, "UNKNOWN");
  assert.equal(rows[0].unitKind, "UNKNOWN");
  assert.equal(rows[1].sourceRow, 2);
});

test("import snapshot never equates a source-reported total with national coverage", () => {
  const rows = parseMoetDirectoryHtml(
    "<table><tr><td>1</td><td>ABC</td><td>TRƯỜNG A</td></tr></table>",
  );
  const snapshot = buildMoetAdmissionSnapshot(rows, {
    asOf: "2026-11-25",
    reportedTotal: 405,
    retrievedAt: "2026-12-13T00:00:00.000Z",
  });
  assert.equal(snapshot.parsedRows, 1);
  assert.equal(snapshot.sourceReportedTotal, 405);
  assert.equal(snapshot.completeForSource, false);
  assert.equal(snapshot.nationalDenominator, null);
  assert.throws(
    () => buildMoetAdmissionSnapshot(rows, {
      asOf: "2026-11-25",
      reportedTotal: 405,
      assertComplete: true,
    }),
    /Cannot assert source completeness/,
  );
  assert.throws(
    () => buildMoetAdmissionSnapshot([
      { ...rows[0], sourceRow: 1 },
      { ...rows[0], sourceRow: 3 },
    ], {
      asOf: "2026-11-25",
      reportedTotal: 2,
      assertComplete: true,
    }),
    /missing source row numbers/,
  );
});

test("import preserves duplicate codes and requires full row count before complete assertion", () => {
  const rows = [
    { sourceRow: 1, code: "ABC", name: "TRƯỜNG A", educationLevel: "UNKNOWN", unitKind: "UNKNOWN", parentCode: null },
    { sourceRow: 2, code: "ABC", name: "PHÂN HIỆU A", educationLevel: "UNKNOWN", unitKind: "UNKNOWN", parentCode: null },
  ];
  const snapshot = buildMoetAdmissionSnapshot(rows, {
    asOf: "2026-11-25",
    reportedTotal: 2,
    assertComplete: true,
  });
  assert.equal(snapshot.completeForSource, true);
  assert.deepEqual(snapshot.duplicateCodes, ["ABC"]);
  assert.equal(snapshot.entries.length, 2);
});

test("CP146 Ministry admission units are searchable in the student discovery directory without upgrading evidence status", () => {
  const ui = readFileSync("src/components/common/InstitutionDiscoveryDirectory.tsx", "utf8");
  const summary = summarizeNationalAdmissionUnits();
  assert.equal(summary.snapshotEntries, 405);
  assert.equal(summary.sourceReportedUnits, 405);
  assert.equal(summary.nationalDenominator, null);
  assert.equal(summary.sourceComplete, false);
  assert.equal(searchNationalAdmissionUnits("C05")[0].code, "C05");
  assert.equal(nationalAdmissionUnits[0].evidenceStatus, "SOURCE_LISTED");
  assert.match(ui, /searchNationalAdmissionUnits\(officialQuery\)/);
  assert.match(ui, /officialSummary\.snapshotEntries/);
  assert.match(ui, /officialSummary\.sourceReportedUnits/);
  assert.match(ui, /Được liệt kê trên cổng Bộ · chưa xác minh ngành, phương thức hoặc chỉ tiêu tuyển sinh/);
  assert.match(ui, /onChoose\(row\.name\)/);
  assert.doesNotMatch(ui, /fetch\(|setDoc\(|localStorage|sessionStorage|dangerouslySetInnerHTML/);
});