import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {summarizeNationalAdmissionUnits} from "../src/lib/nationalInstitutionCatalog.ts";
import {nationalAdmissionUnitSource} from "../src/data/nationalAdmissionUnits2026.ts";
import {
  admissionYears, admissionYearOptions, admissionCoverageYears, officialUniversities, officialAdmissionRegistryMeta,
  getAdmissionYearStatus, findOfficialUniversities,
} from "../src/data/officialAdmissionSources.ts";
import {
  institutionDiscovery, institutionDiscoverySource, institutionDiscoverySummary, searchInstitutions,
  officialMoetDirectorySource, vocationalProgrammeCatalogSource,
} from "../src/lib/institutionDiscovery.ts";

test("Batch 1 CP141 tracks 2027 without fabricating source records",()=>{
  assert.equal(admissionYears.length,3);
  assert.ok(admissionYearOptions.includes(2027));
  assert.ok(admissionCoverageYears.includes(2027));
  const status=getAdmissionYearStatus(2027);
  assert.equal(status.status,"NO_VERIFIED_SOURCE_IN_REGISTRY");
  assert.equal(status.sourceCount,0);
  assert.equal(findOfficialUniversities("",2027).length,0);
  assert.ok(status.message.includes("không khẳng định các trường chưa công bố"));
});

test("Batch 1 CP141 preserves existing 2026 sources and explicitly reports partial coverage",()=>{
  const status=getAdmissionYearStatus(2026);
  assert.ok(status.sourceCount>0);
  assert.ok(status.institutionsWithSources>0);
  assert.ok(findOfficialUniversities("",2026).length>0);
  assert.match(officialAdmissionRegistryMeta.coverageStatement,/không phải toàn bộ/);
  assert.equal(officialAdmissionRegistryMeta.lastReviewedAt,"2026-12-16");
});

test("Batch 1 CP141 exposes the official Ministry snapshot separately from the partial discovery survey",()=>{
  const ui=readFileSync("src/page/atlas/components/OfficialAdmissionsExplorer.tsx","utf8");
  assert.match(ui,/Danh mục đơn vị tuyển sinh của Bộ/);
  assert.match(ui,/searchNationalAdmissionUnits/);
  assert.match(ui,/summarizeNationalAdmissionUnits/);
  assert.match(ui,/snapshotEntries/);
  assert.match(ui,/Chỉ xác nhận có tên trong nguồn Bộ/);
  assert.match(ui,/ministrySummary\.snapshotEntries !== ministrySummary\.sourceReportedUnits/);
  assert.match(ui,/ministrySummary\.sourceComplete/);
  assert.match(ui,/đã nhập đủ số dòng theo tổng số công bố/);
  assert.match(ui,/chưa đối chiếu độc lập toàn bộ nguồn/);
  assert.match(ui,/nationalAdmissionUnitSource\.sourceAsOf/);

  const snapshot=summarizeNationalAdmissionUnits();
  assert.equal(snapshot.snapshotEntries,405);
  assert.equal(snapshot.sourceReportedUnits,405);
  assert.equal(snapshot.sourceComplete,false);
  assert.equal(snapshot.nationalDenominator,null);
  assert.equal(nationalAdmissionUnitSource.sourceAsOf,"2026-12-24");
});

test("Batch 1 CP141 institution discovery remains a partial survey index, not a national denominator",()=>{
  const summary=institutionDiscoverySummary();
  assert.equal(summary.scope,"PARTIAL_DISCOVERY_INDEX");
  assert.equal(summary.nationalDenominator,null);
  assert.equal(summary.entries,institutionDiscovery.length);
  assert.equal(institutionDiscoverySource.scope,"PARTIAL_SURVEY_INSTITUTION_LIST");
  assert.ok(summary.discoveryOnly>0);
  assert.ok(searchInstitutions("", "DISCOVERY_ONLY").length>0);
});

test("Batch 1 CP141 records the Ministry portal's 405-unit snapshot without claiming local import",()=>{
  assert.equal(officialMoetDirectorySource.reportedUnits,405);
  assert.equal(officialMoetDirectorySource.asOf,"2026-11-25");
  assert.equal(officialMoetDirectorySource.scope,"MINISTRY_PORTAL_REPORTED_UNITS_NOT_YET_IMPORTED");
  assert.equal(vocationalProgrammeCatalogSource.name,"Thông tư 77/2026/TT-BGDĐT");
  assert.equal(vocationalProgrammeCatalogSource.effectiveFrom,"2026-12-01");
});

test("Batch 1 CP141 does not promote discovery-only names to verified admission records",()=>{
  const row=institutionDiscovery.find(item=>item.status==="DISCOVERY_ONLY");
  assert.ok(row);
  assert.equal(row.registryId,null);
  assert.equal(row.admissionCode,null);
  assert.equal(row.portal,null);
});

test("Batch 1 CP141 UI distinguishes 2027 source status and the partial university survey from national coverage",()=>{
  const ui=readFileSync("src/page/atlas/components/OfficialAdmissionsExplorer.tsx","utf8");
  const coverage=readFileSync("src/lib/nationalCoverageAudit.ts","utf8");
  const tool=readFileSync("tools/atlas_national_coverage.mjs","utf8");
  assert.match(ui,/useState<AdmissionYear>\(2027\)/);
  assert.match(ui,/getAdmissionYearStatus\(year\)/);
  assert.match(ui,/không phải mẫu số toàn quốc/);
  assert.match(ui,/không bao gồm đầy đủ các trường cao đẳng/);
  assert.match(coverage,/admissionCoverageYears/);
  assert.match(tool,/\[2027,2026,2025,2024\]/);
});
