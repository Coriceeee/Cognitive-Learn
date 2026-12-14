import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseMoetDirectoryCsv} from "../src/lib/moetDirectoryImport.ts";
import {officialMoetDirectorySource} from "../src/lib/institutionDiscovery.ts";

test("CP141 parses official Ministry code/name columns and never guesses local IDs",()=>{
  const csv='\uFEFFSTT,Mã đơn vị,Tên đơn vị,Xem\n1,AIS,"HỌC VIỆN QUỐC TẾ",\n2,C05,"TRƯỜNG CAO ĐẲNG SƯ PHẠM HÀ GIANG",\n';
  const result=parseMoetDirectoryCsv(csv,2);
  assert.equal(result.observedUnits,2);
  assert.equal(result.countMatchesReported,true);
  assert.deepEqual(result.entries,[
    {code:"AIS",name:"HỌC VIỆN QUỐC TẾ",localId:null},
    {code:"C05",name:"TRƯỜNG CAO ĐẲNG SƯ PHẠM HÀ GIANG",localId:null},
  ]);
});

test("CP141 accepts semicolon exports and quoted delimiters without splitting institution names",()=>{
  const csv='Mã đơn vị;Tên đơn vị\nAUV;"TRƯỜNG ĐẠI HỌC MỸ TẠI VIỆT NAM, CƠ SỞ HÀ NỘI"\n';
  const result=parseMoetDirectoryCsv(csv,1);
  assert.equal(result.entries[0].name,"TRƯỜNG ĐẠI HỌC MỸ TẠI VIỆT NAM, CƠ SỞ HÀ NỘI");
  assert.equal(result.countMatchesReported,true);
});

test("CP141 reports count mismatch and never treats a partial export as complete",()=>{
  const result=parseMoetDirectoryCsv('Mã đơn vị,Tên đơn vị\nAIS,HỌC VIỆN QUỐC TẾ\n',405);
  assert.equal(result.reportedUnits,405);
  assert.equal(result.observedUnits,1);
  assert.equal(result.countMatchesReported,false);
  assert.match(result.warnings[0],/405 đơn vị nhưng tệp có 1 dòng/);
});

test("CP141 rejects missing columns, malformed codes, blank names and duplicate codes",()=>{
  assert.throws(()=>parseMoetDirectoryCsv('Code,Name\nAIS,Academy\n'),/Không tìm thấy/);
  assert.throws(()=>parseMoetDirectoryCsv('Mã đơn vị,Tên đơn vị\nA!,Trường A\n'),/Mã đơn vị không hợp lệ/);
  assert.throws(()=>parseMoetDirectoryCsv('Mã đơn vị,Tên đơn vị\nAIS,\n'),/Tên đơn vị không hợp lệ/);
  assert.throws(()=>parseMoetDirectoryCsv('Mã đơn vị,Tên đơn vị\nAIS,Trường A\nAIS,Trường B\n'),/mã đơn vị có nhiều tên/);
});

test("CP141 import source metadata matches the Ministry admissions portal snapshot",()=>{
  assert.equal(officialMoetDirectorySource.url,"https://tuyensinh.moet.gov.vn/ts/thong-tin");
  assert.equal(officialMoetDirectorySource.reportedUnits,405);
  assert.equal(officialMoetDirectorySource.asOf,"2026-11-25");
  const cli=readFileSync("tools/prepare_moet_directory_review.mjs","utf8");
  const coverage=readFileSync("tools/atlas_national_coverage.mjs","utf8");
  assert.match(cli,/complete:reviewedComplete/);
  assert.match(cli,/PENDING_OPERATOR_REVIEW/);
  assert.match(cli,/No institution\/programme\/cutoff data was written/);
  assert.match(coverage,/nationalCoverage:null/);
  assert.match(coverage,/OPERATOR_DECLARED_COMPLETE_NOT_INDEPENDENTLY_VERIFIED/);
});
