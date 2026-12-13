import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_FILE = path.join(ROOT, "src/data/officialAdmissionSources.ts");
const BASELINE_FILE = path.join(ROOT, ".github/admissions-source-baseline.json");
const REPORT_FILE = path.join(ROOT, "reports/admission-source-watch.json");
const USER_AGENT = "CLA-Admission-Source-Watch/1.0 (+official-source-change-detection)";
const CONCURRENCY = 5;
const TIMEOUT_MS = 20_000;

export function extractAdmissionSourceUrls(sourceText) {
  const urls = new Set();
  const pattern = /\b(?:schemeUrl|cutoffUrl|portalUrl)\s*:\s*["'](https?:\/\/[^"']+)["']/g;
  for (const match of sourceText.matchAll(pattern)) urls.add(match[1]);
  return [...urls].sort();
}

export function normalizeSourceBody(body, contentType = "") {
  const text = Buffer.isBuffer(body) ? body.toString("utf8") : String(body ?? "");
  if (!/(text\/html|application\/xhtml\+xml)/i.test(contentType)) return text;
  return text
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function hashSourceBody(body, contentType = "") {
  const isHtml = /(text\/html|application\/xhtml\+xml)/i.test(contentType);
  const content = Buffer.isBuffer(body) && !isHtml
    ? body
    : normalizeSourceBody(body, contentType);
  return createHash("sha256").update(content).digest("hex");
}

export function classifySourceChange(previous, current) {
  if (!previous) return "NEW_SOURCE";
  if (current.status !== previous.status) {
    return current.status === 0 ? "FETCH_ERROR" : "HTTP_STATUS_CHANGED";
  }
  if (current.status === 0) return null;
  if (previous.contentHash && current.contentHash && previous.contentHash !== current.contentHash) {
    return "CONTENT_CHANGED";
  }
  return null;
}

async function inspectSource(url) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml,application/pdf,*/*;q=0.8" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const contentType = response.headers.get("content-type") ?? "";
    const body = Buffer.from(await response.arrayBuffer());
    return {
      url,
      finalUrl: response.url,
      status: response.status,
      contentType,
      contentHash: hashSourceBody(body, contentType),
      checkedAt: new Date().toISOString(),
    };
  } catch (error) {
    return {
      url,
      finalUrl: null,
      status: 0,
      contentType: "",
      contentHash: null,
      checkedAt: new Date().toISOString(),
      error: error instanceof Error ? error.name : "UnknownError",
    };
  }
}

async function inspectAll(urls) {
  const snapshots = [];
  for (let index = 0; index < urls.length; index += CONCURRENCY) {
    const batch = urls.slice(index, index + CONCURRENCY);
    snapshots.push(...await Promise.all(batch.map(inspectSource)));
  }
  return snapshots;
}

async function readBaseline() {
  try {
    const parsed = JSON.parse(await readFile(BASELINE_FILE, "utf8"));
    return parsed?.schema === "cla-admission-source-baseline-v1" && parsed.sources && typeof parsed.sources === "object"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

async function main() {
  const sourceText = await readFile(SOURCE_FILE, "utf8");
  const urls = extractAdmissionSourceUrls(sourceText);
  if (!urls.length) throw new Error("No official admission source URLs found.");

  const previous = await readBaseline();
  const snapshots = await inspectAll(urls);
  const changes = previous
    ? [
        ...snapshots.flatMap(current => {
          const changeType = classifySourceChange(previous.sources[current.url], current);
          return changeType ? [{ changeType, ...current, previous: previous.sources[current.url] ?? null }] : [];
        }),
        ...Object.keys(previous.sources)
          .filter(url => !urls.includes(url))
          .map(url => ({ changeType: "SOURCE_REMOVED", url, previous: previous.sources[url] })),
      ]
    : [];

  const failedSources = snapshots.filter(item => item.status === 0 || item.status >= 400);
  const baseline = {
    schema: "cla-admission-source-baseline-v1",
    sources: Object.fromEntries(snapshots.map(item => [item.url, {
      status: item.status,
      finalUrl: item.finalUrl,
      contentHash: item.contentHash,
    }])),
  };
  const report = {
    schema: "cla-admission-source-watch-v1",
    generatedAt: new Date().toISOString(),
    status: previous ? (changes.length || failedSources.length ? "REVIEW_REQUIRED" : "NO_CHANGES") : "BOOTSTRAPPED",
    sourceCount: urls.length,
    changedCount: changes.length,
    unavailableCount: failedSources.length,
    changes,
    failedSources,
    limitations: "This workflow detects source-page changes and availability only. It does not interpret, approve or publish admission methods. Admin must review the official notice and update the registry manually.",
  };

  await mkdir(path.dirname(BASELINE_FILE), { recursive: true });
  await mkdir(path.dirname(REPORT_FILE), { recursive: true });
  await writeFile(BASELINE_FILE, JSON.stringify(baseline, null, 2) + "\n", "utf8");
  await writeFile(REPORT_FILE, JSON.stringify(report, null, 2) + "\n", "utf8");
  process.stdout.write(JSON.stringify({
    status: report.status,
    sources: report.sourceCount,
    changed: report.changedCount,
    unavailable: report.unavailableCount,
    report: path.relative(ROOT, REPORT_FILE),
  }, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.stack : String(error)) + "\n");
    process.exitCode = 1;
  });
}
