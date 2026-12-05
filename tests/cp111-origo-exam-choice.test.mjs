import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getExamElectiveCodesForCurriculum } from "../src/page/seed/services/academicCurriculum.ts";

const engine = readFileSync("src/lib/examChoiceEngine.ts", "utf8");

test("CP111: ORIGO catalog contains every official 2026 exam elective and all language variants", () => {
  for (const label of [
    'label: "Tiếng Anh"', 'label: "Tiếng Nga"', 'label: "Tiếng Pháp"',
    'label: "Tiếng Trung Quốc"', 'label: "Tiếng Đức"', 'label: "Tiếng Nhật"',
    'label: "Tiếng Hàn"', 'label: "Giáo dục kinh tế và pháp luật"',
    'label: "Công nghệ Công nghiệp"', 'label: "Công nghệ Nông nghiệp"',
  ]) assert.ok(engine.includes(label), `missing ${label}`);
  assert.match(engine, /getExamElectiveCatalogForCurriculum/);
  assert.match(engine, /eligibilityLabel:/);
});

test("CP111: KTPL and both Technology orientations are enabled only when studied in grade 12", () => {
  const currentFour = ["Vật lý", "Sinh học", "Địa lý", "Tin học"];
  const eligible = new Set(getExamElectiveCodesForCurriculum("Tiếng Anh", currentFour));
  assert.equal(eligible.has("civicEducation"), false);
  assert.equal(eligible.has("technologyIndustry"), false);
  assert.equal(eligible.has("technologyAgriculture"), false);
  assert.equal(eligible.has("history"), true);

  const fourWithTechAndKtpl = ["Vật lý", "Giáo dục kinh tế và pháp luật", "Công nghệ", "Tin học"];
  const eligibleWithTechAndKtpl = new Set(getExamElectiveCodesForCurriculum("Tiếng Anh", fourWithTechAndKtpl));
  assert.equal(eligibleWithTechAndKtpl.has("civicEducation"), true);
  assert.equal(eligibleWithTechAndKtpl.has("technologyIndustry"), true);
  assert.equal(eligibleWithTechAndKtpl.has("technologyAgriculture"), true);
});

test("CP111: foreign-language exam option may differ from school foreign language", () => {
  const eligible = getExamElectiveCodesForCurriculum("Tiếng Anh", ["Vật lý", "Sinh học", "Địa lý", "Tin học"]);
  for (const code of ["english", "russian", "french", "chinese", "german", "japanese", "korean"]) {
    assert.ok(eligible.includes(code), `missing language option ${code}`);
  }
});

test("CP111: ORIGO lets students revise the saved exam pair and shows unavailable subjects transparently", () => {
  const ui = readFileSync("src/page/seed/StudentProfilePage.tsx", "utf8");
  assert.match(ui, /getExamElectiveCatalogForCurriculum/);
  assert.match(ui, /disabled=\{!option\.eligible \|\| !profileReady \|\| selectedElectives\.length !== 4\}/);
  assert.match(ui, /Có thể cập nhật phương án dự kiến/);
  assert.match(ui, /đồng bộ lựa chọn mới sang ATLAS/);
  assert.doesNotMatch(ui, /lockedExamElectives/);
  assert.match(ui, /option\.label/);
  assert.match(ui, /option\.eligible/);
  assert.match(ui, /option\.eligibilityLabel/);
});


test("CP111: explicit clear is persisted so profile and transcript cannot retain a stale pair", () => {
  const identity = readFileSync("src/page/seed/services/academicIdentity.ts", "utf8");
  const ui = readFileSync("src/page/seed/StudentProfilePage.tsx", "utf8");
  assert.match(identity, /examChoiceWasExplicitlyCleared/);
  assert.match(ui, /examElectives: selectedExamElectives\.length === 2 \? \[\.\.\.selectedExamElectives\] : null/);
  assert.doesNotMatch(ui, /lockedExamElectives/);
});
