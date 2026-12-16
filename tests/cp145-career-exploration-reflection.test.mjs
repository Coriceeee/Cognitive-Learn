import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DEFAULT_CAREER_EXPLORATION_PROFILE,
  buildCareerExplorationReflection,
} from "../src/lib/careerExploration.ts";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const profile = {
  ratings: { technology: 4, health: 2 },
  conditionAnswers: { technology: { first: "YES", second: "UNSURE" } },
  combineWithAcademic: true,
  interestWeight: 65,
  activities: ["analyze", "build"],
  skills: { problemSolving: 4, communication: 3 },
  values: ["impact", "learning"],
  workPreferences: ["teamwork", "data"],
  experienceSummary: "Làm dự án phân tích dữ liệu ở câu lạc bộ.",
  evidenceSummary: "Có sản phẩm demo và phản hồi của giáo viên.",
};

test("CP145 turns every persisted v2 profile domain into a readable self-reflection summary", () => {
  const result = buildCareerExplorationReflection(profile);
  assert.deepEqual(result.activities.map(item => item.id), profile.activities);
  assert.deepEqual(result.skills.map(item => [item.id, item.selfRating]), [
    ["problemSolving", 4], ["communication", 3],
  ]);
  assert.deepEqual(result.values.map(item => item.id), profile.values);
  assert.deepEqual(result.workPreferences.map(item => item.id), profile.workPreferences);
  assert.equal(result.experienceProvided, true);
  assert.equal(result.evidenceProvided, true);
  assert.deepEqual(result.conditionAnswerCounts, { yes: 1, no: 0, unsure: 1 });
  assert.equal(result.validationActions.length, 2);
  assert.ok(result.reflectionPrompts.length >= 4);
  assert.equal("probability" in result, false);
  assert.equal("careerFitScore" in result, false);
});

test("CP145 keeps missing self-reported domains empty and never invents preferences", () => {
  const result = buildCareerExplorationReflection(DEFAULT_CAREER_EXPLORATION_PROFILE);
  assert.deepEqual(result.activities, []);
  assert.deepEqual(result.skills, []);
  assert.deepEqual(result.values, []);
  assert.deepEqual(result.workPreferences, []);
  assert.equal(result.experienceProvided, false);
  assert.equal(result.evidenceProvided, false);
  assert.deepEqual(result.validationActions, []);
  assert.deepEqual(result.reflectionPrompts, []);
  assert.deepEqual(result.conditionAnswerCounts, { yes: 0, no: 0, unsure: 0 });
});

test("CP145 labels skills as self-reported and validates them through evidence prompts rather than ranking careers", () => {
  const result = buildCareerExplorationReflection(profile);
  assert.ok(result.skills.every(item => Number.isInteger(item.selfRating) && item.selfRating >= 0 && item.selfRating <= 4));
  assert.ok(result.reflectionPrompts.some(prompt => prompt.includes("tự nhận xét") || prompt.includes("tự đánh giá")));
  assert.match(read("src/page/atlas/components/AtlasCareerExploration.tsx"), /buildCareerExplorationReflection\(profileSnapshot\)/);
  assert.match(read("src/page/atlas/components/AtlasCareerExploration.tsx"), /Tổng hợp từ hồ sơ tự phản ánh/);
  assert.match(read("src/page/atlas/components/AtlasCareerExploration.tsx"), /Trải nghiệm nhỏ để kiểm chứng điều bạn quan tâm/);
});
