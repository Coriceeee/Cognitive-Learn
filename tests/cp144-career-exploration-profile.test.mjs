import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_CAREER_EXPLORATION_PROFILE, copyCareerExplorationProfile, exploreCareer, isCareerExplorationProfile } from "../src/lib/careerExploration.ts";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const profile = { ratings: { technology: 4, health: 2 }, conditionAnswers: { technology: { first: "YES", second: "UNSURE" } }, combineWithAcademic: true, interestWeight: 65 };
test("CP144 accepts the exact bounded self-reported career profile schema", () => {
  assert.equal(isCareerExplorationProfile(DEFAULT_CAREER_EXPLORATION_PROFILE), true);
  assert.equal(isCareerExplorationProfile(profile), true);
});
test("CP144 rejects unknown domains, out-of-range ratings, invalid answers and weights", () => {
  for (const invalid of [
    { ...profile, ratings: { technology: 5 } }, { ...profile, ratings: { technology: 2.5 } },
    { ...profile, ratings: { unknown: 4 } }, { ...profile, conditionAnswers: { technology: { first: "MAYBE" } } },
    { ...profile, conditionAnswers: { technology: { third: "YES" } } }, { ...profile, interestWeight: 101 },
    { ...profile, combineWithAcademic: "true" }, { ...profile, privateNote: "not in schema" },
  ]) assert.equal(isCareerExplorationProfile(invalid), false);
});
test("CP144 keeps partial interest data missing instead of treating it as a negative preference", () => {
  const result = exploreCareer({ technology: 4 }, null, null);
  assert.equal(result.rows.find(row => row.id === "technology").interest, 100);
  assert.equal(result.rows.find(row => row.id === "health").interest, null);
  assert.equal(result.probability, null);
  assert.equal(result.comparableCount, 0);
});
test("CP144 copy helper isolates nested condition answers from later UI edits", () => {
  const copy = copyCareerExplorationProfile(profile);
  copy.conditionAnswers.technology.first = "NO";
  assert.equal(profile.conditionAnswers.technology.first, "YES");
});
test("CP144 profile storage is owner-scoped, server-confirmed, revisioned and included in privacy inventory", () => {
  const repository = read("src/lib/careerExplorationRepository.ts");
  const rules = read("firestore.rules.CANDIDATE_CP143");
  const status = read("src/page/seed/StudentStorageStatusPage.tsx");
  const lifecycle = read("functions-privacy/src/userDataLifecycle.mjs");
  const component = read("src/page/atlas/components/AtlasCareerExploration.tsx");
  assert.match(repository,/getDocFromServer/);
  assert.match(repository,/runTransaction\(db/);
  assert.match(repository,/isServerConfirmedSnapshot/);
  assert.match(repository,/new DraftConflictError/);
  assert.match(rules,/match \/career_exploration_profiles\/\{uid\}/);
  assert.match(rules,/validCareerExplorationProfile\(uid\)/);
  assert.match(status,/career_exploration_profiles/);
  assert.match(lifecycle,/career_exploration_profiles/);
  assert.doesNotMatch(component,/localStorage|sessionStorage|indexedDB/);
});
test("CP144 career exploration remains a self-report and produces no career-fit probability", () => {
  const result = exploreCareer(profile.ratings, null, 65);
  assert.equal(result.probability, null);
  assert.ok(result.limitations.some(value => value.includes("chưa kiểm định tâm trắc")));
  assert.ok(result.limitations.some(value => value.includes("tự báo cáo")));
});
