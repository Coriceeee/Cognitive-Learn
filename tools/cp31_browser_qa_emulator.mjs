#!/usr/bin/env node
/**
 * CP31: run the 72-case Chromium Nexus acceptance suite against isolated
 * Firebase Auth/Firestore emulators. Creates synthetic accounts only.
 * Never targets production Firebase or a deployed website.
 */
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { access, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROJECT_ID = "demo-cla-mvp";
const API_KEY = "fake-api-key";
const AUTH_ORIGIN = "http://127.0.0.1:9099";
const FIRESTORE_ORIGIN = "http://127.0.0.1:8080";
const APP_ORIGIN = "http://127.0.0.1:3000";
const ENV_PATH = path.join(ROOT, ".env.development.local");
const ENV_CONTENT = [
  "VITE_FIREBASE_API_KEY=fake-api-key",
  "VITE_FIREBASE_AUTH_DOMAIN=demo-cla-mvp.firebaseapp.com",
  "VITE_FIREBASE_PROJECT_ID=demo-cla-mvp",
  "VITE_FIREBASE_STORAGE_BUCKET=demo-cla-mvp.appspot.com",
  "VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890",
  "VITE_FIREBASE_APP_ID=1:1234567890:web:cla-mvp-demo",
  "VITE_CLA_STUDENT_CONSENT_GATE=true",
  "",
].join("\n");

const QA_USERS = [
  { key: "ADMIN", role: "admin", email: "cla-cp31-admin@cla.test", fullName: "CLA QA Admin" },
  { key: "STUDENT", role: "student", email: "cla-cp31-student@cla.test", fullName: "CLA QA Student" },
  { key: "TEACHER", role: "teacher", email: "cla-cp31-teacher@cla.test", fullName: "CLA QA Retired Teacher" },
  { key: "PARENT", role: "parent", email: "cla-cp31-parent@cla.test", fullName: "CLA QA Retired Parent" },
];

function assertSafeRuntime() {
  if (process.env.CLA_CP31_ALLOW_LOCAL_EMULATOR_QA !== "I_ACCEPT_LOCAL_EMULATOR_ONLY" && process.env.CI !== "true") {
    throw new Error("Set CLA_CP31_ALLOW_LOCAL_EMULATOR_QA only when intentionally running isolated local emulator QA.");
  }
  const expectedHosts = {
    FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  };
  for (const [name, expected] of Object.entries(expectedHosts)) {
    const value = process.env[name];
    if (value && value !== expected) {
      throw new Error("Refusing non-loopback or mismatched emulator host configuration.");
    }
  }
}

async function createAuthUser(user, password) {
  const response = await fetch(
    `${AUTH_ORIGIN}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, password, returnSecureToken: true }),
    },
  );
  if (!response.ok) throw new Error(`Auth Emulator could not create synthetic ${user.key} account (HTTP ${response.status}).`);
  const data = await response.json();
  if (typeof data.localId !== "string" || !data.localId) {
    throw new Error(`Auth Emulator returned no UID for synthetic ${user.key} account.`);
  }
  return data.localId;
}

async function seedOwnAccountDocument(uid, user) {
  const url = `${FIRESTORE_ORIGIN}/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
  const fields = {
    email: { stringValue: user.email },
    role: { stringValue: user.role },
    fullName: { stringValue: user.fullName },
    active: { booleanValue: true },
    createdAt: { stringValue: new Date().toISOString() },
  };
  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: "Bearer owner",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields }),
  });
  if (!response.ok) {
    throw new Error(`Firestore Emulator could not seed the synthetic ${user.key} account document (HTTP ${response.status}).`);
  }
}

async function seedStudentProductConsent(uid) {
  const url = FIRESTORE_ORIGIN + "/v1/projects/" + PROJECT_ID + "/databases/(default)/documents/student_consents/" + encodeURIComponent(uid);
  const fields = {
    userId: { stringValue: uid },
    schemaVersion: { integerValue: "1" },
    noticeVersion: { stringValue: "cla-student-privacy-v1" },
    productAccepted: { booleanValue: true },
    researchConsent: { booleanValue: false },
    updatedAt: { timestampValue: new Date().toISOString() },
  };
  const response = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!response.ok) {
    throw new Error("Firestore Emulator could not seed product consent for the synthetic Student account (HTTP " + response.status + ").");
  }
}

async function waitForApp(server) {
  let stableResponses = 0;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.httpServer?.listening) {
      try {
        const response = await fetch(APP_ORIGIN, { headers: { Accept: "text/html", "Cache-Control": "no-cache" } });
        if (response.ok && (response.headers.get("content-type") || "").toLowerCase().includes("text/html")) {
          const html = await response.text();
          if (html.includes('name="cla-firebase-project-id"') && html.includes(PROJECT_ID)) {
            stableResponses += 1;
            if (stableResponses >= 3) return;
          } else {
            stableResponses = 0;
          }
        } else {
          stableResponses = 0;
        }
      } catch { stableResponses = 0; /* Vite is still starting. */ }
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error("QA Vite server did not expose three stable HTML responses for the expected demo Firebase project.");
}

function runPython(args, env) {
  const executable = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { cwd: ROOT, env, stdio: "inherit" });
    child.once("error", () => reject(new Error(`Could not start ${path.basename(executable)}.`)));
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${args.join(" ")} failed with exit code ${code ?? signal ?? "unknown"}.`));
    });
  });
}

async function main() {
  assertSafeRuntime();
  try {
    await access(ENV_PATH);
    throw new Error("Refusing to overwrite an existing .env.development.local; preserve the developer's local configuration.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  let envCreated = false;
  let vite;
  try {
    await writeFile(ENV_PATH, ENV_CONTENT, { encoding: "utf8", flag: "wx" });
    envCreated = true;

    const password = `QaOnly-${randomBytes(24).toString("base64url")}!`;
    const accountEnv = {};
    const accountUids = {};
    for (const user of QA_USERS) {
      const uid = await createAuthUser(user, password);
      accountUids[user.key] = uid;
      await seedOwnAccountDocument(uid, user);
      accountEnv[`CLA_E2E_${user.key}_EMAIL`] = user.email;
      accountEnv[`CLA_E2E_${user.key}_PASSWORD`] = password;
    }

    process.env.CLA_FIREBASE_QA = "true";
    vite = await createServer({
      root: ROOT,
      mode: "development",
      server: { host: "127.0.0.1", port: 3000, strictPort: true, open: false },
    });
    await vite.listen();
    await waitForApp(vite);

    const qaEnv = {
      ...process.env,
      ...accountEnv,
      CLA_E2E_QA_ACK: "I_USE_SYNTHETIC_QA_ACCOUNTS",
      CLA_E2E_QA_PROJECT_ID: PROJECT_ID,
      CLA_E2E_BASE_URL: APP_ORIGIN,
    };
    await runPython(["tools/cp31_browser_e2e.py", "--base-url", APP_ORIGIN, "--qa-project-id", PROJECT_ID], qaEnv);
    await runPython(["tools/cp31_browser_gate.py"], qaEnv);
    await seedStudentProductConsent(accountUids.STUDENT);
    await runPython(["tools/cp68_student_ux_e2e.py", "--base-url", APP_ORIGIN, "--project-id", PROJECT_ID], qaEnv);
    process.stdout.write("CP31 + CP68 ISOLATED EMULATOR BROWSER QA PASS: 72 Nexus + 51 Student UX cases; synthetic accounts only; not production attestation.\n");
  } finally {
    if (vite) await vite.close();
    if (envCreated) await unlink(ENV_PATH).catch(() => {});
  }
}

main().catch(error => {
  process.stderr.write(`CP31 ISOLATED EMULATOR BROWSER QA BLOCKED: ${error instanceof Error ? error.message : "Unknown failure"}\n`);
  process.exitCode = 1;
});
