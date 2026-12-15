import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeDraft, resolveUniversityAlias } from "../api/gemini-admission-reader.ts";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const university = resolveUniversityAlias("CTU");

function completeModelDraft(overrides = {}) {
  return {
    universityName: "Đại học Cần Thơ",
    sourceYear: 2026,
    sourceUrl: "https://untrusted-model.example/fake-admissions",
    sourceTitle: "Tiêu đề do mô hình tự ghi",
    sourceType: "official_website",
    programs: [{
      majorName: "Công nghệ thông tin",
      majorCode: "7480201",
      combinations: ["A00"],
      methods: ["THPT"],
      tuitionLabel: "Theo thông báo chính thức",
      notes: "Bản nháp",
    }],
    ...overrides,
  };
}

test("CP22-P2-13 Atlas accepts source URL/title only from Google Search grounding, not model-authored fields", () => {
  const draft = normalizeDraft({
    draft: completeModelDraft(),
    requestedYear: 2026,
    resolvedUniversity: university,
    groundingUrl: "https://www.ctu.edu.vn/tuyen-sinh/de-an-2026.pdf",
    groundingTitle: "Đề án tuyển sinh 2026 · Đại học Cần Thơ",
  });
  assert.equal(draft.sourceUrl, "https://www.ctu.edu.vn/tuyen-sinh/de-an-2026.pdf");
  assert.equal(draft.sourceTitle, "Đề án tuyển sinh 2026 · Đại học Cần Thơ");
  assert.equal(draft.requiresHumanReview, true);
  assert.equal(draft.requiresAiVerification, true);
  assert.equal(draft.verificationMode, "GEMINI_SEARCH_CANDIDATE_REQUIRES_HUMAN_REVIEW");
  assert.equal(draft.completenessScore, 100);
  assert.equal("confidence" in draft, false);
});

test("CP22-P2-14 missing grounding cannot be replaced by a model-invented URL or title", () => {
  const draft = normalizeDraft({
    draft: completeModelDraft(),
    requestedYear: 2026,
    resolvedUniversity: university,
    groundingUrl: "",
    groundingTitle: "",
  });
  assert.equal(draft.sourceUrl, "");
  assert.equal(draft.sourceTitle, "Chưa có tiêu đề nguồn");
  assert.ok(draft.warnings.some(x => x.includes("liên kết nguồn")));
  assert.ok(draft.warnings.some(x => x.includes("tiêu đề nguồn")));
  assert.ok(draft.completenessScore < 100);
  assert.equal(draft.requiresHumanReview, true);
});

test("CP22-P2-15 future or malformed source years fall back to requested year and require review", () => {
  const draft = normalizeDraft({
    draft: completeModelDraft({ sourceYear: 2035 }),
    requestedYear: 2026,
    resolvedUniversity: university,
    groundingUrl: "https://www.ctu.edu.vn/admissions",
    groundingTitle: "Thông báo tuyển sinh",
  });
  assert.equal(draft.sourceYear, 2026);
  assert.ok(draft.warnings.some(x => x.includes("Năm dữ liệu do Gemini đề xuất")));
  assert.equal(draft.requiresHumanReview, true);
});

test("CP22-P2-16 Gemini admission draft remains pending in Atlas and never marks the university verified", () => {
  const hook = read("src/page/atlas/hooks/useAtlasKnowledge.ts");
  assert.match(hook, /function getStatusFromDraft/);
  assert.match(hook, /if \(hasPrograms\) \{\s*return "pending"/);
  assert.match(hook, /verified: sourceStatus === "verified"/);
  assert.match(hook, /status: sourceStatus/);
  assert.match(hook, /await persist\(/);
});

test("CP22-P2-17 Atlas UI labels the output as an unverified draft, not confidence or probability", () => {
  const panel = read("src/page/atlas/components/AtlasGeminiReaderPanel.tsx");
  const client = read("src/lib/geminiAdmissionClient.ts");
  assert.match(panel, /BẢN NHÁP AI · CHỜ XÁC MINH/);
  assert.match(panel, /Độ đầy đủ trường dữ liệu/);
  assert.match(panel, /Bản nháp chưa được xác minh độc lập/);
  assert.match(panel, /Lưu bản nháp chờ xác minh/);
  assert.doesNotMatch(panel, /draft\.confidence|% tin cậy/);
  assert.match(client, /completenessScore\?: number/);
  assert.doesNotMatch(client, /confidence\?: number/);
});
