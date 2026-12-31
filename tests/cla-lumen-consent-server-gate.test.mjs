import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readProductConsentFromFirestoreRest } from "../server/studentProductConsent.ts";
import { STUDENT_NOTICE_VERSION } from "../src/lib/studentConsentPolicy.ts";

const uid = "student_consent_001";
const makeDocument = (overrides = {}) => ({
  fields: {
    userId: { stringValue: uid },
    schemaVersion: { integerValue: "1" },
    noticeVersion: { stringValue: STUDENT_NOTICE_VERSION },
    productAccepted: { booleanValue: true },
    researchConsent: { booleanValue: false },
    ...overrides,
  },
});

test("Lumen server accepts only exact, current, owner-bound product consent", () => {
  assert.equal(readProductConsentFromFirestoreRest(makeDocument(), uid), "accepted");
  assert.equal(readProductConsentFromFirestoreRest(makeDocument(), "another_student_001"), "missing");
});

test("missing, stale, withdrawn and malformed consent fail closed", () => {
  assert.equal(readProductConsentFromFirestoreRest(null, uid), "missing");
  assert.equal(readProductConsentFromFirestoreRest(makeDocument({ noticeVersion: { stringValue: "old" } }), uid), "outdated");
  assert.equal(readProductConsentFromFirestoreRest(makeDocument({ productAccepted: { booleanValue: false } }), uid), "withdrawn");
  assert.equal(readProductConsentFromFirestoreRest(makeDocument({ researchConsent: { booleanValue: true } }), uid), "withdrawn");
  assert.equal(readProductConsentFromFirestoreRest(makeDocument({ schemaVersion: { integerValue: "2" } }), uid), "missing");
  assert.equal(readProductConsentFromFirestoreRest(makeDocument({ userId: { stringValue: "" } }), uid), "missing");
});

test("Gemini Lumen verifies server consent before any external Gemini request", () => {
  const api = readFileSync("api/gemini-lumen.ts", "utf8");
  const roleCheck = api.indexOf('const role = await checkActiveAccount(token, firebaseProjectId, uid)');
  const consentCheck = api.indexOf('await checkStudentProductConsent(token, firebaseProjectId, uid)');
  const geminiCall = api.indexOf('await callGemini(geminiKey, model, context)');
  assert.ok(roleCheck >= 0);
  assert.ok(consentCheck > roleCheck);
  assert.ok(geminiCall > consentCheck);
  assert.match(api, /if \(role === "student"\) await checkStudentProductConsent/);
  assert.match(api, /client-side route gating is not trusted/);
});

test("student-facing notice explains the optional Lumen Gemini payload and local fallback", () => {
  const consent = readFileSync("src/page/seed/StudentConsentPage.tsx", "utf8");
  const privacy = readFileSync("public/cla-privacy.html", "utf8");
  for (const text of ["Gemini Lumen", "chỉ số Cognitive", "thói quen học", "mục tiêu ngành", "phân tích nội bộ"]) {
    assert.ok(consent.includes(text), "consent notice missing " + text);
    assert.ok(privacy.includes(text), "public privacy notice missing " + text);
  }
  for (const text of ["trợ lý chat", "tối đa tám lượt", "không nhập dữ liệu nhạy cảm"]) {
    assert.ok(consent.includes(text), "consent chat notice missing " + text);
    assert.ok(privacy.includes(text), "public chat notice missing " + text);
  }
  assert.equal((consent.match(/<p(?=[\\s>])/g) || []).length, (consent.match(/<\\/p>/g) || []).length,
    "student consent JSX paragraphs must remain balanced");
});

test("Gemini chat verifies Student consent after local answers and before external Gemini", () => {
  const api = readFileSync("api/gemini-chat.ts", "utf8");
  const identity = api.indexOf('const identity = await authenticatedRole(bearer[1], firebaseKey, project)');
  const localAnswers = api.indexOf('const redirect = routeAdvisorQuestion(question)');
  const consentCheck = api.indexOf('await checkStudentProductConsent(bearer[1], project, uid)');
  const geminiCall = api.indexOf('await remoteJson(`https://generativelanguage.googleapis.com');
  assert.ok(identity >= 0);
  assert.ok(localAnswers > identity);
  assert.ok(consentCheck > localAnswers);
  assert.ok(geminiCall > consentCheck);
  assert.match(api, /if \(identity\.role === "student"\) await checkStudentProductConsent/);
});
