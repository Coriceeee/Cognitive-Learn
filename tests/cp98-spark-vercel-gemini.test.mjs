import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import statusHandler from "../api/cla-gemini-status.ts";
import { allowGeminiOrigin } from "../server/geminiCors.js";
import { resolveClaApiBaseUrl } from "../src/lib/claApiBase.ts";
import { resolveLiveFirebaseDefines } from "../tools/cla_vite_firebase_env.ts";
import { resolveLiveApiDefines } from "../tools/cla_vite_api_env.ts";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const ORIGINS = ["https://cognitivelearn.ai.vn", "https://cognitive-learn-ai.web.app", "https://cognitive-learn-ai.firebaseapp.com"];
function mockResponse() {
  return { headers: {}, statusCode: 200, body: undefined, ended: false,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }, end() { this.ended = true; return this; } };
}

test("CP98.01 Firebase Hosting resolves Gemini API to an approved HTTPS Vercel origin", () => {
  assert.equal(resolveClaApiBaseUrl({ hostname: "cognitivelearn.ai.vn", protocol: "https:", isDev: false, baseUrl: "https://cla-api-example.vercel.app" }), "https://cla-api-example.vercel.app");
  assert.throws(() => resolveClaApiBaseUrl({ hostname: "cognitivelearn.ai.vn", protocol: "https:", isDev: false, baseUrl: "" }), /VITE_API_BASE_URL/i);
  assert.throws(() => resolveClaApiBaseUrl({ hostname: "cognitivelearn.ai.vn", protocol: "https:", isDev: false, baseUrl: "https://cognitivelearn.ai.vn" }), /vercel/i);
  assert.throws(() => resolveClaApiBaseUrl({ hostname: "cognitivelearn.ai.vn", protocol: "https:", isDev: false, baseUrl: "http://cla-api-example.vercel.app" }), /HTTPS origin/);
  assert.throws(() => resolveClaApiBaseUrl({ hostname: "cognitivelearn.ai.vn", protocol: "https:", isDev: false, baseUrl: "https://attacker.example" }), /vercel\.app/i);
  assert.throws(() => resolveClaApiBaseUrl({ hostname: "cognitivelearn.ai.vn", protocol: "https:", isDev: false, baseUrl: "https://cla-api-example.vercel.app/path" }), /không chứa đường dẫn/);
  assert.throws(() => resolveClaApiBaseUrl({ hostname: "cognitivelearn.ai.vn", protocol: "https:", isDev: false, baseUrl: "https://cla-api-example.vercel.app:8443" }), /HTTPS origin/);
});

test("CP98.02 localhost never forwards Firebase ID tokens to a stale remote URL", () => {
  assert.equal(resolveClaApiBaseUrl({ hostname: "localhost", protocol: "http:", isDev: true, baseUrl: "https://cla-api-example.vercel.app" }), "");
  assert.equal(resolveClaApiBaseUrl({ hostname: "127.0.0.1", protocol: "http:", isDev: true, baseUrl: "" }), "");
});

test("CP98.03 Vercel-hosted SPA uses same-origin APIs and all Firebase clients share one resolver", () => {
  assert.equal(resolveClaApiBaseUrl({ hostname: "cla-api-example.vercel.app", protocol: "https:", isDev: false, baseUrl: "" }), "");
  for (const path of ["src/components/common/FloatingAdvisorChat.tsx", "src/lib/geminiLumenClient.ts", "src/lib/geminiAdmissionClient.ts", "src/components/common/PublicSourceSearchPanel.tsx", "src/components/common/NationalSourceDiscoveryPanel.tsx"]) {
    const source = read(path);
    assert.match(source, /getClaApiBaseUrl\(\)/);
    assert.doesNotMatch(source, /Cloud Functions Gemini|Firebase Functions Gemini/);
  }
});

test("CP98.04 exact-origin CORS allows configured Firebase origins and same-origin Vercel only", () => {
  const old = process.env.CORS_ALLOWED_ORIGINS;
  const oldNodeEnv = process.env.NODE_ENV;
  process.env.CORS_ALLOWED_ORIGINS = ORIGINS.join(",");
  process.env.NODE_ENV = "production";
  try {
    for (const origin of ORIGINS) {
      const res = mockResponse();
      assert.equal(allowGeminiOrigin({ method: "POST", headers: { origin, host: "cla-api-example.vercel.app" } }, res, "POST, OPTIONS"), true);
      assert.equal(res.headers["access-control-allow-origin"], origin);
      assert.equal(res.headers["access-control-allow-credentials"], undefined);
    }
    const denied = mockResponse();
    assert.equal(allowGeminiOrigin({ method: "POST", headers: { origin: "https://attacker.example", host: "cla-api-example.vercel.app" } }, denied, "POST, OPTIONS"), false);
    const same = mockResponse();
    assert.equal(allowGeminiOrigin({ method: "POST", headers: { origin: "https://cla-api-example.vercel.app", host: "cla-api-example.vercel.app" } }, same, "POST, OPTIONS"), true);
  } finally {
    if (old === undefined) delete process.env.CORS_ALLOWED_ORIGINS; else process.env.CORS_ALLOWED_ORIGINS = old;
    if (oldNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = oldNodeEnv;
  }
});

test("CP98.04A canonical CLA production origins pass preflight even when Vercel CORS env is unset", () => {
  const old = process.env.CORS_ALLOWED_ORIGINS;
  const oldNodeEnv = process.env.NODE_ENV;
  delete process.env.CORS_ALLOWED_ORIGINS;
  process.env.NODE_ENV = "production";
  try {
    for (const origin of ORIGINS) {
      const res = mockResponse();
      assert.equal(
        allowGeminiOrigin({ method: "OPTIONS", headers: { origin, host: "cognitive-learn.vercel.app" } }, res, "POST, OPTIONS"),
        true,
        `canonical origin should pass preflight: ${origin}`,
      );
      assert.equal(res.headers["access-control-allow-origin"], origin);
      assert.equal(res.headers["access-control-allow-methods"], "POST, OPTIONS");
      assert.match(res.headers["access-control-allow-headers"], /Authorization/i);
      assert.match(res.headers["access-control-allow-headers"], /Content-Type/i);
      assert.equal(res.headers["vary"], "Origin");
    }
    const denied = mockResponse();
    assert.equal(
      allowGeminiOrigin({ method: "OPTIONS", headers: { origin: "https://attacker.example", host: "cognitive-learn.vercel.app" } }, denied, "POST, OPTIONS"),
      false,
    );
    assert.equal(denied.headers["access-control-allow-origin"], undefined);
  } finally {
    if (old === undefined) delete process.env.CORS_ALLOWED_ORIGINS; else process.env.CORS_ALLOWED_ORIGINS = old;
    if (oldNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = oldNodeEnv;
  }
});

test("CP98.05 status endpoint returns configuration flags only and never leaks secrets", () => {
  const keys = ["GEMINI_API_KEY", "FIREBASE_WEB_API_KEY", "FIREBASE_PROJECT_ID", "GEMINI_MODEL", "CORS_ALLOWED_ORIGINS"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  process.env.GEMINI_API_KEY = "secret-test-value";
  process.env.FIREBASE_WEB_API_KEY = "firebase-test-key";
  process.env.FIREBASE_PROJECT_ID = "cognitive-learn-ai";
  process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
  process.env.CORS_ALLOWED_ORIGINS = ORIGINS.join(",");
  try {
    const res = mockResponse();
    statusHandler({ method: "GET", headers: { origin: ORIGINS[0], host: "cla-api-example.vercel.app" } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.configured, true);
    assert.equal(res.body.backend, "Vercel Functions");
    assert.equal(res.body.model, "gemini-3.5-flash-lite");
    assert.equal(res.body.recommendedModel, "gemini-3.5-flash-lite");
    assert.equal(res.body.modelIsRecommended, true);
    assert.deepEqual(res.body.missing, []);
    assert.equal(JSON.stringify(res.body).includes("secret-test-value"), false);
    assert.equal(res.headers["access-control-allow-origin"], ORIGINS[0]);
    const missing = mockResponse();
    delete process.env.GEMINI_API_KEY;
    statusHandler({ method: "GET", headers: { host: "cla-api-example.vercel.app" } }, missing);
    assert.equal(missing.body.configured, false);
    assert.ok(missing.body.missing.includes("GEMINI_API_KEY"));
    const oldModel = mockResponse();
    process.env.GEMINI_MODEL = "gemini-2.5-flash";
    statusHandler({ method: "GET", headers: { origin: ORIGINS[0], host: "cla-api-example.vercel.app" } }, oldModel);
    assert.equal(oldModel.body.modelIsRecommended, false);
    delete process.env.GEMINI_MODEL;
    const fallback = mockResponse();
    statusHandler({ method: "GET", headers: { origin: ORIGINS[0], host: "cla-api-example.vercel.app" } }, fallback);
    assert.equal(fallback.body.model, "gemini-3.5-flash-lite");
    assert.equal(fallback.body.modelIsRecommended, true);
  } finally {
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
  }
});

test("CP98.06 all Gemini endpoints share CORS and retain Firebase authentication", () => {
  for (const path of ["api/gemini-chat.ts", "api/gemini-lumen.ts", "api/gemini-admission-reader.ts", "api/public-source-search.ts", "api/cla-gemini-status.ts"]) assert.match(read(path), /allowGeminiOrigin\(/);
  assert.match(read("api/gemini-chat.ts"), /authenticatedRole\(bearer\[1\], firebaseKey, project\)/);
  assert.match(read("api/gemini-lumen.ts"), /verifyFirebaseUser\(token, firebaseWebKey\)/);
  assert.match(read("api/gemini-admission-reader.ts"), /lookupFirebaseUser\(bearer\[1\], firebaseWebKey\)/);
  for (const path of ["api/gemini-chat.ts", "api/gemini-lumen.ts", "api/gemini-admission-reader.ts"]) {
    assert.match(read(path), /process\.env\.GEMINI_API_KEY/);
    assert.doesNotMatch(read(path), /VITE_GEMINI_API_KEY/);
  }
  for (const path of ["src/components/common/FloatingAdvisorChat.tsx", "src/lib/geminiLumenClient.ts", "src/lib/geminiAdmissionClient.ts"]) assert.doesNotMatch(read(path), /GEMINI_API_KEY/);
});

test("CP98.07 Spark deploy is Hosting-only and preflights Vercel", () => {
  const deploy = read("DEPLOY_CLA_SPARK_HOSTING.cmd");
  assert.match(deploy, /verify-cp93-production\.mjs/);
  assert.match(deploy, /firebase deploy --only hosting/);
  assert.doesNotMatch(deploy, /firebase deploy --only functions/);
  assert.match(deploy, /vercel_failed/);
  assert.match(read("tools/verify-cp93-production.mjs"), /approvedHost/);
  const guide = read("docs/CP98_SPARK_VERCEL_GEMINI_RELEASE.md");
  assert.match(guide, /Firebase Spark/);
  assert.match(guide, /CORS_ALLOWED_ORIGINS/);
  assert.match(guide, /VITE_API_BASE_URL/);
  assert.ok(guide.includes("https://cognitivelearn.ai.vn"));
  assert.ok(guide.includes("https://<project-name>.vercel.app"));
  assert.ok(guide.includes("Không tạo hoặc sử dụng domain API tùy chỉnh"));
  assert.match(guide, /GEMINI_API_KEY/);
});

test("CP98.08 Vercel API directory contains only real route handlers, shared utilities live outside api", () => {
  const apiFiles = readdirSync(new URL("../api/", import.meta.url));
  assert.equal(apiFiles.includes("geminiTransport.ts"), false);
  assert.equal(apiFiles.includes("vercelTypes.ts"), false);
  assert.ok(readdirSync(new URL("../server/", import.meta.url)).includes("geminiTransport.ts"));
  assert.ok(readdirSync(new URL("../server/", import.meta.url)).includes("vercelTypes.ts"));
});

test("CP98.09 every deployed Vercel route imports shared request types from outside the api route directory", () => {
  for (const path of ["api/health.ts", "api/public-source-search.ts", "api/gemini-chat.ts", "api/gemini-lumen.ts", "api/gemini-admission-reader.ts", "api/cla-gemini-status.ts"]) {
    const source = read(path);
    assert.doesNotMatch(source, /from ["']\.\/vercelTypes/);
    assert.match(source, /server\/vercelTypes/);
  }
});


test("CP98.10 production build embeds only the validated LIVE Firebase project", () => {
  const previousCI = process.env.CI;
  delete process.env.CI;
  try {
  const env = {
    VITE_FIREBASE_API_KEY: "AIzaSyAAAAAAAAAAAAAAAAAAAAAAAA",
    VITE_FIREBASE_AUTH_DOMAIN: "cognitive-learn-ai.firebaseapp.com",
    VITE_FIREBASE_PROJECT_ID: "cognitive-learn-ai",
    VITE_FIREBASE_STORAGE_BUCKET: "cognitive-learn-ai.firebasestorage.app",
    VITE_FIREBASE_MESSAGING_SENDER_ID: "203694464416",
    VITE_FIREBASE_APP_ID: "1:203694464416:web:733b2758b2dfa0406418c5",
  };
  const defines = resolveLiveFirebaseDefines("build", false, env);
  assert.equal(JSON.parse(defines["import.meta.env.VITE_FIREBASE_PROJECT_ID"]), "cognitive-learn-ai");
  assert.equal(JSON.parse(defines["import.meta.env.VITE_FIREBASE_API_KEY"]), env.VITE_FIREBASE_API_KEY);
  assert.equal(JSON.parse(defines["import.meta.env.VITE_USE_FIREBASE_EMULATORS"]), "false");
  assert.throws(
    () => resolveLiveFirebaseDefines("build", false, { ...env, VITE_FIREBASE_PROJECT_ID: "demo-cla-mvp" }),
    /demo-cla-mvp.*cognitive-learn-ai/i,
  );
  assert.deepEqual(resolveLiveFirebaseDefines("serve", true, {}), {});
  } finally {
    if (previousCI === undefined) delete process.env.CI; else process.env.CI = previousCI;
  }
});

test("CP98.11 Firebase Hosting LIVE build explicitly injects the exact Vercel Production API origin", () => {
  const env = { VITE_API_BASE_URL: "https://cognitive-learn.vercel.app" };
  const defines = resolveLiveApiDefines("build", "live", false, env);
  assert.equal(
    JSON.parse(defines["import.meta.env.VITE_API_BASE_URL"]),
    "https://cognitive-learn.vercel.app",
  );
  for (const invalid of [
    "",
    "https://cognitivelearn.ai.vn",
    "https://preview-cognitive-learn.vercel.app",
    "http://cognitive-learn.vercel.app",
    "https://cognitive-learn.vercel.app/api",
  ]) {
    assert.throws(
      () => resolveLiveApiDefines("build", "live", false, { VITE_API_BASE_URL: invalid }),
      /CLA API LIVE/i,
    );
  }
  const viteConfig = read("vite.config.ts");
  assert.match(viteConfig, /resolveLiveApiDefines/);
  assert.match(viteConfig, /\.\.\.apiDefines/);
});

test("CP98.12 Vercel API routes load CORS from Node-native JavaScript ESM, not a runtime TypeScript import", () => {
  const routes = [
    "api/cla-gemini-status.ts",
    "api/gemini-chat.ts",
    "api/gemini-lumen.ts",
    "api/gemini-admission-reader.ts",
    "api/public-source-search.ts",
  ];
  for (const route of routes) {
    const source = read(route);
    assert.match(source, /from ["']\.\.\/server\/geminiCors\.js["']/);
    assert.doesNotMatch(source, /from ["']\.\.\/server\/geminiCors\.ts["']/);
  }
  const runtime = read("server/geminiCors.js");
  assert.match(runtime, /export function allowGeminiOrigin/);
  assert.doesNotMatch(runtime, /import type|:\\s*Vercel(Request|Response)|\.ts["']/);
  assert.match(read("server/geminiCors.d.ts"), /allowGeminiOrigin/);
  assert.doesNotMatch(runtime, /:\s*boolean|:\s*string/);
});


test("CP98.13 all deployed Gemini routes default to Gemini 3.5 Flash-Lite", () => {
  for (const path of ["api/cla-gemini-status.ts", "api/gemini-chat.ts", "api/gemini-lumen.ts", "api/gemini-admission-reader.ts"]) {
    const source = read(path);
    assert.ok(source.includes("gemini-3.5-flash-lite"), path + " must default to Gemini 3.5 Flash-Lite");
    assert.doesNotMatch(source, /gemini-2\\.5-flash/);
  }
  assert.ok(read(".env.example").includes("GEMINI_MODEL=gemini-3.5-flash-lite"));
  assert.ok(read("docs/CP98_SPARK_VERCEL_GEMINI_RELEASE.md").includes("gemini-3.5-flash-lite"));
});
