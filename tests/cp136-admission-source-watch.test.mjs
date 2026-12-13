import test from "node:test";
import assert from "node:assert/strict";
import {
  classifySourceChange,
  extractAdmissionSourceUrls,
  hashSourceBody,
  normalizeSourceBody,
} from "../tools/atlas_admission_source_watch.mjs";

test("source watcher extracts only official scheme, cutoff and portal URLs and deduplicates them", () => {
  const source = `
    portalUrl: "https://school.example/admission",
    schemeUrl: "https://school.example/2026",
    cutoffUrl: "https://school.example/cutoff",
    applicationUrl: "https://apply.example/form",
    schemeUrl: "https://school.example/2026"
  `;
  assert.deepEqual(extractAdmissionSourceUrls(source), [
    "https://school.example/2026",
    "https://school.example/admission",
    "https://school.example/cutoff",
  ]);
});

test("HTML normalization ignores script, style and markup noise", () => {
  const html = '<html><style>.x{color:red}</style><script>nonce=123</script><body><h1>Đề án tuyển sinh</h1><p>Năm 2027</p></body></html>';
  assert.equal(normalizeSourceBody(html, "text/html"), "Đề án tuyển sinh Năm 2027");
  assert.equal(
    hashSourceBody(html, "text/html"),
    hashSourceBody('<body><h1>Đề án tuyển sinh</h1><p>Năm 2027</p></body>', "text/html"),
  );
});

test("source watcher detects changed content and HTTP status", () => {
  const previous = { status: 200, contentHash: "old" };
  assert.equal(classifySourceChange(previous, { status: 200, contentHash: "new" }), "CONTENT_CHANGED");
  assert.equal(classifySourceChange(previous, { status: 404, contentHash: "not-found" }), "HTTP_STATUS_CHANGED");
  assert.equal(classifySourceChange(previous, { status: 0, contentHash: null }), "FETCH_ERROR");
});

test("source watcher does not repeat alerts for unchanged or persistently unavailable pages", () => {
  assert.equal(classifySourceChange({ status: 200, contentHash: "same" }, { status: 200, contentHash: "same" }), null);
  assert.equal(classifySourceChange({ status: 0, contentHash: null }, { status: 0, contentHash: null }), null);
  assert.equal(classifySourceChange(null, { status: 200, contentHash: "first" }), "NEW_SOURCE");
});
