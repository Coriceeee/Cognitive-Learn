import test from "node:test";
import assert from "node:assert/strict";
import {exploreCareer, CAREER_EXPLORATION_VERSION} from "../src/lib/careerExploration.ts";

const evidence=(scores)=>({termId:"grade11:semester2",termLabel:"Lớp 11 · HK II",source:"student_transcripts",scores});
const row=(result,id)=>result.rows.find(item=>item.id===id);

test("Batch 1 CP140 returns all nine exploration domains without inventing preferences",()=>{
  const result=exploreCareer({},null,null);
  assert.equal(result.version,CAREER_EXPLORATION_VERSION);
  assert.equal(result.rows.length,9);
  assert.ok(result.rows.every(item=>item.interest===null&&item.academic===null&&item.preferenceIndex===null));
  assert.equal(result.probability,null);
});

test("Batch 1 CP140 explains interest and same-term academic evidence separately",()=>{
  const result=exploreCareer({technology:4},evidence({math:8,informatics:10}),50);
  const technology=row(result,"technology");
  assert.equal(technology.interest,100);
  assert.equal(technology.academic,90);
  assert.match(technology.interestExplanation,/tự đánh giá/);
  assert.match(technology.academicExplanation,/cùng học kỳ Lớp 11/);
  assert.deepEqual(technology.careerAreas,["Phát triển phần mềm","Khoa học dữ liệu","Trí tuệ nhân tạo","An toàn thông tin"]);
  assert.ok(technology.skillsToExplore.includes("Lập trình cơ bản"));
  assert.ok(technology.conditionChecks.length>=2);
});

test("Batch 1 CP140 leaves missing and non-applicable school evidence missing",()=>{
  const result=exploreCareer({education:4,creative:4,engineering:3},evidence({math:8}),50);
  assert.equal(row(result,"engineering").academic,null);
  assert.equal(row(result,"education").status,"NOT_APPLICABLE");
  assert.equal(row(result,"creative").status,"NOT_APPLICABLE");
  assert.match(row(result,"engineering").academicExplanation,/không thay dữ liệu thiếu bằng 0/);
});

test("Batch 1 CP140 never calls an exploration rubric a validated career probability",()=>{
  const result=exploreCareer({health:4},evidence({biology:9,chemistry:8}),50);
  assert.equal(result.probability,null);
  assert.ok(result.limitations.some(value=>value.includes("chưa kiểm định tâm trắc")));
  assert.ok(result.limitations.some(value=>value.includes("Điều kiện cá nhân")));
});
