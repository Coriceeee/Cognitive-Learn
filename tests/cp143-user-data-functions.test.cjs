const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const functions = read("functions-privacy/index.mjs");
const policy = read("functions-privacy/src/userDataLifecycle.mjs");

test("CP143 export callable is opt-in, authenticated, recent-auth and bounded", () => {
  assert.ok(functions.includes('process.env.CLA_USER_DATA_EXPORT_ENABLED !== "true"'));
  assert.ok(functions.includes("getAuth().verifyIdToken(token, true)"));
  assert.ok(functions.includes("validateUserDataExportRequest(request.data)"));
  assert.ok(functions.includes("USER_DATA_EXPORT_MAX_DOCUMENTS"));
  assert.ok(functions.includes("USER_DATA_EXPORT_MAX_DEPTH"));
  assert.ok(functions.includes('Buffer.byteLength(json, "utf8")'));
  assert.ok(functions.includes('createHash("sha256")'));
  assert.ok(functions.includes("getAuth().getUser(uid)"));
  assert.ok(functions.includes("authentication,"));
  assert.ok(policy.includes("authentication,"));
  assert.ok(policy.includes("Firestore server snapshot"));
});

test("CP143 account erasure is opt-in, explicitly confirmed and deletes owned Firestore trees", () => {
  assert.ok(functions.includes('process.env.CLA_ACCOUNT_ERASURE_ENABLED !== "true"'));
  assert.ok(functions.includes("validateUserDataErasureRequest(request.data)"));
  assert.ok(functions.includes("privacy_deletion_requests/${uid}"));
  assert.ok(functions.includes("privacy_deletion_audit/${command.requestId}"));
  assert.ok(functions.includes("db.recursiveDelete(userRef)"));
  assert.ok(functions.includes("getAuth().deleteUser(uid)"));
  assert.ok(functions.includes("await userRef.set(originalUserData)"));
  assert.doesNotMatch(functions, /request\.data\.uid/);
});

test("CP143 Storage cleanup is scoped to the authenticated UID prefix and is explicit when unconfigured", () => {
  assert.ok(functions.includes('bucket.deleteFiles({ prefix: `users/${uid}/` })'));
  assert.ok(functions.includes('return "NOT_CONFIGURED"'));
  assert.ok(policy.includes("binaryFilesIncluded: false"));
});

test("CP143 privacy deployment flags remain disabled in committed examples", () => {
  const frontendEnv = read(".env.example");
  const backendEnv = read("functions-privacy/.env.example");
  assert.ok(frontendEnv.includes("VITE_CLA_USER_DATA_EXPORT_ENABLED=false"));
  assert.ok(frontendEnv.includes("VITE_CLA_ACCOUNT_ERASURE_ENABLED=false"));
  assert.ok(backendEnv.includes("CLA_USER_DATA_EXPORT_ENABLED=false"));
  assert.ok(backendEnv.includes("CLA_ACCOUNT_ERASURE_ENABLED=false"));
  assert.ok(backendEnv.includes("CLA_STORAGE_BUCKET="));
});
