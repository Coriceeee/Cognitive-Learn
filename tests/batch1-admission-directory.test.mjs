import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {
  admissionYears, officialUniversities, officialAdmissionRegistryMeta,
  getAdmissionYearStatus, findOfficialUniversities,
} from "../src/data/officialAdmissionSources.ts";
import {
  institutionDiscovery, institutionDiscoverySource, institutionDiscoverySummary, searchInstitutions,
} from "../src/lib/institutionDiscovery.ts";

test("Batch 1 CP141 tracks 2027 without fabricating source records",()=>{
  assert.ok(admissionYears.includes(2027));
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
  assert.equal(officialAdmissionRegistryMeta.lastReviewedAt,"2026-11-11");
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
  assert.match(coverage,/admissionYears/);
  assert.match(tool,/\[2027,2026,2025,2024\]/);
});
