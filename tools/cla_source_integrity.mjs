import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const EMPTY_SHA256 = createHash('sha256').update(Buffer.alloc(0)).digest('hex');
const HASH = /^[a-f0-9]{64}$/i;

// Transport observations are never semantic verification or publication approval.
export function classifyObservation(entry) {
  const e = entry && typeof entry === 'object' ? entry : {};
  const status = Number.isInteger(e.status) ? e.status : null;
  const hash = typeof e.contentHash === 'string' ? e.contentHash.trim().toLowerCase() : null;
  const hashState = !hash ? 'MISSING' : !HASH.test(hash) ? 'INVALID' : hash === EMPTY_SHA256 ? 'EMPTY_PAYLOAD_HASH' : 'PRESENT';
  const bytes = Number.isSafeInteger(e.contentLength) && e.contentLength >= 0 ? e.contentLength : null;
  let transport = 'HTTP_OTHER';
  if (status === null || status < 0 || (status !== 0 && (status < 100 || status > 599))) transport = 'INVALID_STATUS';
  else if (status === 0) transport = 'FETCH_FAILED';
  else if (status === 404 || status === 410) transport = 'NOT_FOUND_OR_GONE';
  else if (status === 401 || status === 403) transport = 'ACCESS_RESTRICTED';
  else if (status === 429) transport = 'RATE_LIMITED';
  else if (status >= 500) transport = 'SERVER_ERROR';
  else if (status === 200) transport = 'HTTP_200';
  else if (status >= 400) transport = 'HTTP_CLIENT_OR_CUSTOM_ERROR';
  const integrity = transport !== 'HTTP_200' ? 'NO_USABLE_CONTENT_EVIDENCE' : bytes === 0 || hashState === 'EMPTY_PAYLOAD_HASH' ? 'EMPTY_CONTENT' : hashState !== 'PRESENT' ? 'HASH_UNAVAILABLE' : bytes === null ? 'HASH_PRESENT_LENGTH_UNKNOWN' : 'NONEMPTY_PAYLOAD_HASH_PRESENT';
  return { status, transport, hashState, integrity, contentLength: bytes, contentHash: hash,
    finalUrl: typeof e.finalUrl === 'string' ? e.finalUrl : null,
    contentType: typeof e.contentType === 'string' ? e.contentType : null,
    retrievedAt: typeof e.retrievedAt === 'string' ? e.retrievedAt : null,
    contentReview: 'NOT_ASSESSED_BY_THIS_TOOL', publicationApproval: 'NOT_ASSESSED_BY_THIS_TOOL' };
}

// Adapter for the existing watcher: pass the actual response bytes, not a string
// or Content-Length header. Preserve a separate diagnostic hash on error pages.
export function captureObservation({status, finalUrl = null, contentType = null, body, retrievedAt, fetchError = null}) {
  if (body != null && !Buffer.isBuffer(body) && !(body instanceof Uint8Array)) throw new TypeError('body must be raw bytes');
  const payload = body == null ? null : Buffer.from(body);
  const digest = payload?.length ? createHash('sha256').update(payload).digest('hex') : null;
  return {status, finalUrl, contentType, retrievedAt: retrievedAt ?? new Date().toISOString(),
    contentLength: payload?.length ?? null,
    contentHash: status === 200 ? digest : null,
    diagnosticBodyHash: status !== 200 ? digest : null, fetchError};
}

export function auditBaseline(baseline) {
  if (!baseline || !baseline.sources || typeof baseline.sources !== 'object' || Array.isArray(baseline.sources)) throw new Error('Expected baseline.sources object');
  const rows = Object.entries(baseline.sources).map(([url, entry]) => ({url, ...classifyObservation(entry)}));
  const count = key => rows.reduce((out, row) => { const value = String(row[key]); out[value] = (out[value] ?? 0) + 1; return out; }, {});
  return { schema: 'cla-source-integrity-report-v1', scope: 'LOCAL_BASELINE_ONLY',
    auditedAt: new Date().toISOString(), totalSources: rows.length, statusCounts: count('status'),
    transportCounts: count('transport'), hashCounts: count('hashState'), integrityCounts: count('integrity'),
    http200: rows.filter(r => r.status === 200).length,
    nonHttp200: rows.filter(r => r.status !== 200).length,
    reviewQueue: rows.filter(r => r.integrity !== 'NONEMPTY_PAYLOAD_HASH_PRESENT').map(r => ({url:r.url, transport:r.transport, integrity:r.integrity, hashState:r.hashState})),
    semanticAccuracy: null, verifiedSources: null, publicationApproval: null,
    notes: ['No network requests performed.','A hash is not proof of content correctness or official authorship.','Existing historical evidence and review statuses are not overwritten.'], rows};
}

function main() {
  const [input = '.github/admissions-source-baseline.json', output = 'reports/admission/cla_source_integrity.json'] = process.argv.slice(2);
  if (resolve(input) === resolve(output)) throw new Error('Refusing to overwrite input baseline');
  const baseline = JSON.parse(readFileSync(input,'utf8').replace(/^\uFEFF/,''));
  const report = auditBaseline(baseline);
  report.inputSha256 = createHash('sha256').update(readFileSync(input)).digest('hex');
  mkdirSync(dirname(output),{recursive:true});
  writeFileSync(output, JSON.stringify(report,null,2)+'\n', 'utf8');
  console.log(JSON.stringify({totalSources: report.totalSources, http200: report.http200, nonHttp200: report.nonHttp200, statusCounts: report.statusCounts, hashCounts: report.hashCounts, integrityCounts: report.integrityCounts, report: output},null,2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
