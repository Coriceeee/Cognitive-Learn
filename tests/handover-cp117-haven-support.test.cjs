const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = relative => fs.readFileSync(path.join(__dirname, "..", relative), "utf8");

test("CP117-01: HAVEN budget assumptions and scholarship checklist are part of the Firestore draft", () => {
  const page = read("src/page/haven/HavenPage.tsx");
  const budget = read("src/page/haven/HavenBudgetScenario.tsx");
  const scholarship = read("src/page/haven/HavenScholarshipExplorer.tsx");

  assert.match(page, /useModuleDraft<HavenModuleDraft>\("haven"\)/);
  assert.match(page, /await saveDraft\(\{[\s\S]*budgetScenario,[\s\S]*scholarshipChecklist,[\s\S]*\}\)/);
  assert.match(page, /Lưu dữ liệu HAVEN/);
  assert.match(page, /renderDraftSavePanel\(\)/);
  assert.match(page, /onCheckedChange=\{update =>/);
  assert.match(budget, /value: HavenBudgetScenarioDraft/);
  assert.match(budget, /onChange: \(value: HavenBudgetScenarioDraft\) => void/);
  assert.doesNotMatch(budget, /useState/);
  assert.doesNotMatch(budget, /Không lưu hoặc gửi dữ liệu/);
  assert.doesNotMatch(scholarship, /chỉ tồn tại trong phiên trang/);
});

test("CP117-02: PRONOIA autosaves finance, decision constraints and gap inputs to Firestore", () => {
  const page = read("src/page/orion/OrionPage.tsx");

  assert.match(page, /useModuleDraft<\{[^\n]*budgetScenario\?:HavenBudgetScenarioDraft;decisionHours\?:string;decisionRisk\?:OrionRiskLevel\|"";gapSubjects\?:ScoreKey\[\];gapTotal\?:string\}>\("orion"\)/);
  assert.match(page, /currentDraft = \{[^\n]*budgetScenario, decisionHours, decisionRisk, gapSubjects, gapTotal \}/);
  assert.match(page, /await saveDraft\(\{targetMajor, weeksLeft, scores, targets, seedSyncVersion, seedSubjectsSnapshot, budgetScenario, decisionHours, decisionRisk, gapSubjects, gapTotal\}\)/);
  assert.match(page, /setHours=\{value=>\{markLocalEdit\(\);setDecisionHours\(value\);\}\}/);
  assert.match(page, /setRisk=\{value=>\{markLocalEdit\(\);setDecisionRisk\(value\);\}\}/);
  assert.match(page, /markLocalEdit\(\);setGapTotal\(e\.target\.value\)/);
  assert.doesNotMatch(page, /không lưu hồ sơ/);
});

test("CP117-03: scholarship checklist updates are controlled and restricted to official source items", () => {
  const scholarship = read("src/page/haven/HavenScholarshipExplorer.tsx");
  const schema = read("src/lib/havenDraftSchema.ts");

  assert.match(scholarship, /checked: Record<string, string\[\]>/);
  assert.match(scholarship, /onCheckedChange\(current =>/);
  assert.match(schema, /officialScholarships\.map/);
  assert.match(schema, /allowed\.has\(value\)/);
  assert.match(schema, /normalizeHavenScholarshipChecklistDraft/);
});

test("CP117-04: budget draft normalization and validation preserve partial inputs safely", () => {
  const schema = read("src/lib/havenDraftSchema.ts");
  const budget = read("src/page/haven/HavenBudgetScenario.tsx");

  assert.match(schema, /DEFAULT_HAVEN_BUDGET_SCENARIO/);
  assert.match(schema, /normalizeHavenBudgetScenarioDraft/);
  assert.match(schema, /Number\.isSafeInteger\(amount\)/);
  assert.match(schema, /value\.stressPercent >= 0 && value\.stressPercent <= 100/);
  assert.match(budget, /value: HavenBudgetScenarioDraft/);
  assert.match(budget, /onChange\(\{ \.\.\.value, \[key\]: next \}\)/);
});

test("CP117-05: HAVEN and PRONOIA drafts use owner-scoped Firestore documents", () => {
  const hook = read("src/lib/useModuleDraft.ts");
  const rules = read("firestore.rules.CANDIDATE_CP143");

  assert.match(hook, /doc\(db, collections\[moduleName\], user\.uid\)/);
  assert.match(hook, /runTransaction\(db, async transaction/);
  assert.match(hook, /transaction\.set\(ref,/);
  assert.match(rules, /match \/orion_drafts\/\{uid\}/);
  assert.match(rules, /match \/haven_drafts\/\{uid\}/);
});

test("CP117-06: canonical ATLAS scholarship workspace persists checklist to the same owner-scoped HAVEN Firestore draft", () => {
  const workspace = read("src/page/atlas/components/AtlasScholarshipWorkspace.tsx");
  const explorer = read("src/page/haven/HavenScholarshipExplorer.tsx");
  assert.match(workspace, /useModuleDraft<ScholarshipDraft>\("haven"\)/);
  assert.match(workspace, /checked=\{checked\}/);
  assert.match(workspace, /onCheckedChange=\{updateChecklist\}/);
  assert.match(workspace, /await save\(\{/);
  assert.match(workspace, /scholarshipChecklist: normalizeHavenScholarshipChecklistDraft\(checked\)/);
  assert.match(workspace, /acceptRemote\(\)/);
  assert.match(explorer, /bản nháp hỗ trợ trên Firestore/);
});
