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
    {sourceRow:1,sourceRowProvided:true,code:"AIS",name:"HỌC VIỆN QUỐC TẾ",localId:null,duplicateCode:false,duplicateNameConflict:false,rowIssues:[]},
    {sourceRow:2,sourceRowProvided:true,code:"C05",name:"TRƯỜNG CAO ĐẲNG SƯ PHẠM HÀ GIANG",localId:null,duplicateCode:false,duplicateNameConflict:false,rowIssues:[]},
  ]);
  assert.equal(result.sourceRowSource,"OFFICIAL_STT");
  assert.equal(result.sourceRowsContiguous,true);
  assert.deepEqual(result.duplicateCodes,[]);
});

test("CP141 preserves official code case and supports hyphenated unit codes",()=>{
  const result=parseMoetDirectoryCsv('STT,Mã đơn vị,Tên đơn vị\n1,dbdhss,TRƯỜNG DỰ BỊ ĐẠI HỌC DÂN TỘC SẦM SƠN\n2,AIS,HỌC VIỆN QUỐC TẾ\n3,YHB-THC,PHÂN HIỆU TRƯỜNG ĐẠI HỌC Y HÀ NỘI TẠI TỈNH THANH HÓA\n',3);
  assert.equal(result.entries[0].code,"dbdhss");
  assert.equal(result.entries[1].code,"AIS");
  assert.equal(result.entries[2].code,"YHB-THC");
  assert.deepEqual(result.duplicateCodes,[]);
});

test("CP141 accepts semicolon exports and quoted delimiters without splitting institution names",()=>{
  const csv='Mã đơn vị;Tên đơn vị\nAUV;"TRƯỜNG ĐẠI HỌC MỸ TẠI VIỆT NAM, CƠ SỞ HÀ NỘI"\n';
  const result=parseMoetDirectoryCsv(csv,1);
  assert.equal(result.entries[0].name,"TRƯỜNG ĐẠI HỌC MỸ TẠI VIỆT NAM, CƠ SỞ HÀ NỘI");
  assert.equal(result.entries[0].sourceRow,1);
  assert.equal(result.entries[0].sourceRowProvided,false);
  assert.equal(result.sourceRowSource,"CSV_ROW_ORDER");
  assert.equal(result.countMatchesReported,true);
});

test("CP145 requires an official STT value for every row before a source-complete declaration",()=>{
  const result=parseMoetDirectoryCsv('STT,Mã đơn vị,Tên đơn vị\n,ABC,Trường A\n2,DEF,Trường B\n',2);
  assert.equal(result.sourceRowSource,"OFFICIAL_STT");
  assert.equal(result.sourceRowsContiguous,true);
  assert.equal(result.entries[0].sourceRowProvided,false);
  assert.ok(result.entries[0].rowIssues.includes("SOURCE_ROW_FALLBACK_TO_CSV_ORDER"));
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
  assert.throws(()=>parseMoetDirectoryCsv("Mã đơn vị,Tên đơn vị\nA--B,Trường A\n"),/Mã đơn vị không hợp lệ/);
  const duplicate=parseMoetDirectoryCsv('STT,Mã đơn vị,Tên đơn vị\n1,AIS,Trường A\n2,AIS,Trường B\n',2);
  assert.equal(duplicate.entries.length,2);
  assert.deepEqual(duplicate.duplicateCodes,["AIS"]);
  assert.equal(duplicate.duplicateCodeRows,2);
  assert.ok(duplicate.entries.every(row=>row.duplicateCode&&row.duplicateNameConflict&&row.localId===null));
  assert.ok(duplicate.warnings.some(warning=>warning.includes("không tự gộp")));
});

test("CP141 import source metadata matches the Ministry admissions portal snapshot",()=>{
  assert.equal(officialMoetDirectorySource.url,"https://tuyensinh.moet.gov.vn/ts/thong-tin");
  assert.equal(officialMoetDirectorySource.reportedUnits,405);
  assert.equal(officialMoetDirectorySource.asOf,"2026-11-25");
  const cli=readFileSync("tools/prepare_moet_directory_review.mjs","utf8");
  const coverage=readFileSync("tools/atlas_national_coverage.mjs","utf8");
  assert.match(cli,/cla-moet-directory-review-v2/);
  assert.match(cli,/PENDING_DUPLICATE_CODE_REVIEW/);
  assert.match(cli,/sourceRowsContiguous/);
  assert.match(coverage,/duplicateCodes/);
  assert.match(coverage,/DUPLICATE_CODES_PENDING_REVIEW/);
  assert.match(coverage,/A-Za-z0-9/);
  assert.match(coverage,/nationalCoverage:null/);
});
