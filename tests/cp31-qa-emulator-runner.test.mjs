import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const runner = read("tools/cp31_browser_qa_emulator.mjs");
const config = JSON.parse(read("firebase.emulator.cp31.json"));
const pkg = JSON.parse(read("package.json"));

test("CP31 emulator browser QA is bound to the fixed demo project and loopback ports", () => {
  assert.equal(config.firestore.rules, "firestore.rules.CANDIDATE_CP143");
  assert.equal(config.emulators.auth.host, "127.0.0.1");
  assert.equal(config.emulators.auth.port, 9099);
  assert.equal(config.emulators.firestore.host, "127.0.0.1");
  assert.equal(config.emulators.firestore.port, 8080);
  assert.match(runner, /const PROJECT_ID = "demo-cla-mvp"/);
  assert.match(runner, /const AUTH_ORIGIN = "http:\/\/127\.0\.0\.1:9099"/);
  assert.match(runner, /const FIRESTORE_ORIGIN = "http:\/\/127\.0\.0\.1:8080"/);
  assert.match(runner, /const APP_ORIGIN = "http:\/\/127\.0\.0\.1:3000"/);
  assert.doesNotMatch(runner, /cognitive-learn-ai|cognitive-learn\.vercel\.app/);
});

test("CP31 emulator QA requires explicit opt-in and never overwrites a developer env file", () => {
  assert.match(runner, /CLA_CP31_ALLOW_LOCAL_EMULATOR_QA/);
  assert.match(runner, /process\.env\.CI !== "true"/);
  assert.match(runner, /flag: "wx"/);
  assert.match(runner, /Refusing to overwrite an existing \.env\.development\.local/);
  assert.match(runner, /if \(envCreated\) await unlink\(ENV_PATH\)/);
});

test("CP31 browser QA creates four ephemeral synthetic accounts with random passwords", () => {
  assert.match(runner, /randomBytes\(24\)/);
  for (const role of ["ADMIN", "STUDENT", "TEACHER", "PARENT"]) {
    assert.ok(runner.includes(`key: "${role}"`), role);
  }
  assert.match(runner, /accounts:signUp/);
  assert.match(runner, /Authorization: "Bearer owner"/);
  assert.match(runner, /active: \{ booleanValue: true \}/);
  assert.match(runner, /CLA_E2E_QA_ACK: "I_USE_SYNTHETIC_QA_ACCOUNTS"/);
});

test("CP31 emulator QA runs the real Chromium runner and audits its 72-case report", () => {
  assert.match(runner, /createServer\(/);
  assert.match(runner, /import \{ spawn \} from "node:child_process"/);
  assert.doesNotMatch(runner, /spawnSync/);
  assert.match(runner, /await runPython/);
  assert.match(runner, /CLA_FIREBASE_QA = "true"/);
  assert.match(runner, /tools\/cp31_browser_e2e\.py/);
  assert.match(runner, /tools\/cp31_browser_gate\.py/);
  assert.match(pkg.scripts["qa:cp31:emulator"], /firebase emulators:exec/);
  assert.match(pkg.scripts["qa:cp31:emulator"], /--only auth,firestore/);
  assert.match(pkg.scripts["qa:cp31:emulator"], /firebase\.emulator\.cp31\.json/);
});
