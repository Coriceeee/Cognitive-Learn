import type { NoesisEvidenceRecordView } from "./noesisEvidenceRecord.ts";
import { NOESIS_INDEX_SPEC } from "./noesisIndexSpecification.ts";

export const NOESIS_EVIDENCE_ARCHIVE_VERSION = "cla-noesis-evidence-archive-v1" as const;
export const NOESIS_ARCHIVE_HASH_ALGORITHM = "SHA-256" as const;
export const NOESIS_INPUT_FIELD_SCHEMA_VERSION = "cla-noesis-input-fields-v1" as const;
export const NOESIS_INPUT_FIELD_ORDER = [
  "SCI", "sci", "actionConsistency", "studyConsistency", "planCompletionRate",
  "MAS", "mas", "motivationLevel", "motivation",
  "CSL", "csl", "learningStrategy", "CRI", "cri",
  "GVI", "gvi", "goalSwitchFrequency", "BDI", "bdi",
  "previousPlanCompletionRate", "FRI", "fri", "taskAbandonmentRate", "contextSwitchRate",
] as const;

export type NoesisArchiveDataScope = "student" | "demo";
export type NoesisArchiveIndexCode = keyof typeof NOESIS_INDEX_SPEC;
export type NoesisArchiveFactorCode = "SCI" | "MAS" | "CSL" | "CRI";

type CanonicalJson = null | boolean | number | string | CanonicalJson[] | { [key: string]: CanonicalJson };
type NoesisSnapshotIndex = {
  value: number | null;
  status: NoesisEvidenceRecordView["indices"][number]["status"];
  inputMask: number;
  sourceVerification: "NOT_INDEPENDENTLY_VERIFIED";
};
type NoesisSnapshotPayload = {
  schemaVersion: 1;
  archiveVersion: typeof NOESIS_EVIDENCE_ARCHIVE_VERSION;
  snapshotId: string;
  recordId: string;
  recordKind: "NOESIS_INPUT_SNAPSHOT";
  dataScope: NoesisArchiveDataScope;
  purpose: "PRODUCT_EXPLANATION";
  researchConsent: false;
  researchUse: "NOT_AUTHORIZED";
  mappingVersion: string;
  specificationVersion: string;
  capturedAt: string | null;
  capturedAtMeaning: "VECTOR_GENERATED_NOT_RAW_INPUT_CAPTURE";
  inputFieldSchemaVersion: typeof NOESIS_INPUT_FIELD_SCHEMA_VERSION;
  inputValues: Array<number | null>;
  indices: Record<NoesisArchiveIndexCode, NoesisSnapshotIndex>;
  hashAlgorithm: typeof NOESIS_ARCHIVE_HASH_ALGORITHM;
};
export type NoesisImmutableInputSnapshot = NoesisSnapshotPayload & { snapshotHash: string };

type NoesisEvidenceFactor = { value: number; weight: number; contribution: number };
type NoesisEvidenceRecordPayload = {
  schemaVersion: 1;
  archiveVersion: typeof NOESIS_EVIDENCE_ARCHIVE_VERSION;
  recordId: string;
  resultId: string;
  recordKind: "NOESIS_PRODUCT_EVIDENCE";
  dataScope: NoesisArchiveDataScope;
  purpose: "PRODUCT_EXPLANATION";
  researchConsent: false;
  researchUse: "NOT_AUTHORIZED";
  inputSnapshotId: string;
  inputSnapshotHash: string;
  inputSnapshot: NoesisImmutableInputSnapshot;
  engine: {
    name: "CognitiveEngine";
    mappingVersion: string;
    specificationVersion: string;
    featureVersion: string;
    datasetVersion: null;
    modelVersion: null;
    codeCommitHash: string | null;
  };
  output: {
    value: number | null;
    unit: "điểm trên thang 0–100";
    status: "AVAILABLE" | "INSUFFICIENT_DATA";
    traceStatus: "TRACE_MATCH" | "INCONSISTENT" | "INSUFFICIENT_DATA";
  };
  factors: Partial<Record<NoesisArchiveFactorCode, NoesisEvidenceFactor>>;
  uncertainty: { status: "NOT_CALIBRATED"; value: null };
  evidenceRefs: readonly ["NOESIS_INPUT_SNAPSHOT", "NOESIS_INDEX_SPEC", "NOESIS_COMPOSITE_TRACE"];
  limitations: string[];
  humanOverride: null;
  hashAlgorithm: typeof NOESIS_ARCHIVE_HASH_ALGORITHM;
};
export type NoesisImmutableEvidenceRecord = NoesisEvidenceRecordPayload & { recordHash: string };
export type NoesisImmutableEvidenceBundle = {
  snapshot: NoesisImmutableInputSnapshot;
  record: NoesisImmutableEvidenceRecord;
};
export type NoesisArchiveIntegrity = {
  valid: boolean;
  failures: string[];
};

const INDEX_CODES = Object.keys(NOESIS_INDEX_SPEC) as NoesisArchiveIndexCode[];
const FACTOR_CODES: readonly NoesisArchiveFactorCode[] = ["SCI", "MAS", "CSL", "CRI"];
const SAFE_INPUT_KEYS = new Set(Object.values(NOESIS_INDEX_SPEC).flatMap(item => [...item.productionInputs]));
const SAFE_STATUSES = new Set<NoesisEvidenceRecordView["indices"][number]["status"]>([
  "OBSERVED_INPUT", "DIRECT_VALUE", "DERIVED", "MISSING",
  "SOURCE_METADATA_UNAVAILABLE", "INCONSISTENT_METADATA",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const COMMIT = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function normalizeCanonical(value: unknown, seen: Set<object>): CanonicalJson {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("NOESIS_ARCHIVE_NON_FINITE_NUMBER");
    return Object.is(value, -0) ? 0 : value;
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) throw new Error("NOESIS_ARCHIVE_CIRCULAR_VALUE");
    seen.add(value);
    const normalized = value.map(item => normalizeCanonical(item, seen));
    seen.delete(value);
    return normalized;
  }
  if (!isPlainRecord(value)) throw new Error("NOESIS_ARCHIVE_NON_PLAIN_OBJECT");
  if (seen.has(value)) throw new Error("NOESIS_ARCHIVE_CIRCULAR_VALUE");
  seen.add(value);
  const normalized: Record<string, CanonicalJson> = {};
  for (const key of Object.keys(value).sort()) {
    if (["__proto__", "prototype", "constructor"].includes(key)) {
      throw new Error("NOESIS_ARCHIVE_UNSAFE_KEY");
    }
    const item = value[key];
    if (item === undefined) throw new Error("NOESIS_ARCHIVE_UNDEFINED_VALUE");
    normalized[key] = normalizeCanonical(item, seen);
  }
  seen.delete(value);
  return normalized;
}

/** RFC-8259-compatible deterministic JSON for the explicitly supported archive value types. */
export function canonicalNoesisEvidenceJson(value: unknown): string {
  return JSON.stringify(normalizeCanonical(value, new Set()));
}

export async function sha256NoesisEvidence(value: unknown): Promise<string> {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle || typeof TextEncoder === "undefined") {
    throw new Error("NOESIS_ARCHIVE_CRYPTO_UNAVAILABLE");
  }
  const bytes = new TextEncoder().encode(canonicalNoesisEvidenceJson(value));
  const digest = await cryptoApi.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function createUuid(): string {
  if (typeof globalThis.crypto?.randomUUID !== "function") {
    throw new Error("NOESIS_ARCHIVE_SECURE_UUID_UNAVAILABLE");
  }
  return globalThis.crypto.randomUUID().toLowerCase();
}

function validNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

function validCapturedAt(value: unknown): value is string {
  return typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
}

function validView(view: NoesisEvidenceRecordView): void {
  if (!view || view.schemaVersion !== "cla-noesis-evidence-view-v1"
    || !view.engine || typeof view.engine.mappingVersion !== "string"
    || !view.engine.mappingVersion.trim() || view.engine.mappingVersion === "UNKNOWN"
    || typeof view.engine.specificationVersion !== "string"
    || !view.engine.specificationVersion.trim()
    || !Array.isArray(view.indices) || view.indices.length !== 7
    || !Array.isArray(view.factors)
    || !["AVAILABLE", "INSUFFICIENT_DATA"].includes(view.output?.status)
    || !["TRACE_MATCH", "INCONSISTENT", "INSUFFICIENT_DATA"].includes(view.output?.traceStatus)) {
    throw new Error("NOESIS_ARCHIVE_INVALID_VIEW");
  }
  const codes = view.indices.map(item => item.code);
  if (new Set(codes).size !== 7 || INDEX_CODES.some(code => !codes.includes(code))) {
    throw new Error("NOESIS_ARCHIVE_INVALID_INDEX_SET");
  }
  for (const item of view.indices) {
    if (!SAFE_STATUSES.has(item.status) || (item.value !== null && !validNumber(item.value))
      || !Array.isArray(item.fields) || item.fields.length > 8
      || item.sourceVerification !== "NOT_INDEPENDENTLY_VERIFIED") {
      throw new Error("NOESIS_ARCHIVE_INVALID_INDEX");
    }
    for (const field of item.fields) {
      if (!SAFE_INPUT_KEYS.has(field.key) || !validNumber(field.value)
        || !["%", "lần/tháng", "điểm"].includes(field.unit)) {
        throw new Error("NOESIS_ARCHIVE_INVALID_INPUT_FIELD");
      }
    }
  }
  if ((view.output.value !== null && !validNumber(view.output.value))
    || (view.output.status === "AVAILABLE" && view.output.value === null)
    || (view.output.status === "INSUFFICIENT_DATA" && view.output.value !== null)) {
    throw new Error("NOESIS_ARCHIVE_INVALID_OUTPUT");
  }
  if (view.output.traceStatus === "TRACE_MATCH") {
    if (view.factors.length !== FACTOR_CODES.length
      || FACTOR_CODES.some(code => !view.factors.some(factor => factor.code === code))) {
      throw new Error("NOESIS_ARCHIVE_INVALID_FACTOR_TRACE");
    }
    for (const factor of view.factors) {
      if (!FACTOR_CODES.includes(factor.code as NoesisArchiveFactorCode)
        || !validNumber(factor.value)
        || !Number.isFinite(factor.weight) || factor.weight < 0 || factor.weight > 1
        || !Number.isFinite(factor.contribution) || factor.contribution < 0 || factor.contribution > 100) {
        throw new Error("NOESIS_ARCHIVE_INVALID_FACTOR");
      }
    }
  } else if (view.factors.length !== 0) {
    throw new Error("NOESIS_ARCHIVE_UNVERIFIED_FACTORS");
  }
}

function withoutKey(value: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy = { ...value };
  delete copy[key];
  return copy;
}

export async function buildNoesisImmutableEvidenceBundle(
  view: NoesisEvidenceRecordView,
  options: { dataScope: NoesisArchiveDataScope; codeCommitHash?: string | null },
): Promise<NoesisImmutableEvidenceBundle> {
  validView(view);
  if (options.dataScope !== "student" && options.dataScope !== "demo") {
    throw new Error("NOESIS_ARCHIVE_INVALID_DATA_SCOPE");
  }
  const codeCommitHash = options.codeCommitHash && COMMIT.test(options.codeCommitHash)
    ? options.codeCommitHash.toLowerCase() : null;
  const snapshotId = createUuid();
  const recordId = createUuid();
  const inputValues: Record<string, number> = {};
  const indices = {} as Record<NoesisArchiveIndexCode, NoesisSnapshotIndex>;

  for (const item of view.indices) {
    const inputCodes = [...new Set(item.fields.map(field => NOESIS_INPUT_FIELD_ORDER.indexOf(field.key as typeof NOESIS_INPUT_FIELD_ORDER[number])))].filter(code => code >= 0).sort((a, b) => a - b);
    for (const field of item.fields) {
      const previous = inputValues[field.key];
      if (previous !== undefined && previous !== field.value) {
        throw new Error("NOESIS_ARCHIVE_CONFLICTING_INPUT_VALUE");
      }
      inputValues[field.key] = field.value;
    }
    indices[item.code] = {
      value: item.value,
      status: item.status,
      inputMask: inputCodes.reduce((mask, code) => mask | (1 << code), 0),
      sourceVerification: "NOT_INDEPENDENTLY_VERIFIED",
    };
  }

  const snapshotPayload: NoesisSnapshotPayload = {
    schemaVersion: 1,
    archiveVersion: NOESIS_EVIDENCE_ARCHIVE_VERSION,
    snapshotId,
    recordId,
    recordKind: "NOESIS_INPUT_SNAPSHOT",
    dataScope: options.dataScope,
    purpose: "PRODUCT_EXPLANATION",
    researchConsent: false,
    researchUse: "NOT_AUTHORIZED",
    mappingVersion: view.engine.mappingVersion,
    specificationVersion: view.engine.specificationVersion,
    capturedAt: validCapturedAt(view.generatedAt) ? view.generatedAt : null,
    capturedAtMeaning: "VECTOR_GENERATED_NOT_RAW_INPUT_CAPTURE",
    inputFieldSchemaVersion: NOESIS_INPUT_FIELD_SCHEMA_VERSION,
    inputValues: NOESIS_INPUT_FIELD_ORDER.map(key => inputValues[key] ?? null),
    indices,
    hashAlgorithm: NOESIS_ARCHIVE_HASH_ALGORITHM,
  };
  const snapshotHash = await sha256NoesisEvidence(snapshotPayload);
  const snapshot: NoesisImmutableInputSnapshot = { ...snapshotPayload, snapshotHash };

  const factors: Partial<Record<NoesisArchiveFactorCode, NoesisEvidenceFactor>> = {};
  if (view.output.traceStatus === "TRACE_MATCH") {
    for (const factor of view.factors) {
      factors[factor.code as NoesisArchiveFactorCode] = {
        value: factor.value,
        weight: factor.weight,
        contribution: factor.contribution,
      };
    }
  }
  const limitations = [
    "PROXY_NOT_VALIDATED",
    "SOURCE_NOT_INDEPENDENTLY_VERIFIED",
    "CONFIDENCE_NOT_CALIBRATED",
    "DATASET_VERSION_UNAVAILABLE",
    "RESEARCH_CONSENT_NOT_GRANTED",
    "CAUSAL_CLAIM_NOT_SUPPORTED",
  ];
  if (!codeCommitHash) limitations.push("CODE_COMMIT_HASH_UNAVAILABLE");

  const recordPayload: NoesisEvidenceRecordPayload = {
    schemaVersion: 1,
    archiveVersion: NOESIS_EVIDENCE_ARCHIVE_VERSION,
    recordId,
    resultId: recordId,
    recordKind: "NOESIS_PRODUCT_EVIDENCE",
    dataScope: options.dataScope,
    purpose: "PRODUCT_EXPLANATION",
    researchConsent: false,
    researchUse: "NOT_AUTHORIZED",
    inputSnapshotId: snapshotId,
    inputSnapshotHash: snapshotHash,
    inputSnapshot: snapshot,
    engine: {
      name: "CognitiveEngine",
      mappingVersion: view.engine.mappingVersion,
      specificationVersion: view.engine.specificationVersion,
      featureVersion: view.engine.specificationVersion,
      datasetVersion: null,
      modelVersion: null,
      codeCommitHash,
    },
    output: {
      value: view.output.value,
      unit: view.output.unit,
      status: view.output.status,
      traceStatus: view.output.traceStatus,
    },
    factors,
    uncertainty: { status: "NOT_CALIBRATED", value: null },
    evidenceRefs: ["NOESIS_INPUT_SNAPSHOT", "NOESIS_INDEX_SPEC", "NOESIS_COMPOSITE_TRACE"],
    limitations,
    humanOverride: null,
    hashAlgorithm: NOESIS_ARCHIVE_HASH_ALGORITHM,
  };
  const recordHash = await sha256NoesisEvidence(recordPayload);
  const record: NoesisImmutableEvidenceRecord = { ...recordPayload, recordHash };
  return { snapshot, record };
}

export async function verifyNoesisImmutableEvidenceBundle(
  bundle: NoesisImmutableEvidenceBundle,
): Promise<NoesisArchiveIntegrity> {
  const failures: string[] = [];
  try {
    if (!bundle?.snapshot || !bundle?.record) return { valid: false, failures: ["BUNDLE_MISSING"] };
    const { snapshot, record } = bundle;
    if (!UUID.test(snapshot.snapshotId) || !UUID.test(snapshot.recordId) || !UUID.test(record.recordId)
      || record.resultId !== record.recordId || snapshot.recordId !== record.recordId) failures.push("IDENTIFIER_INVALID");
    if (snapshot.dataScope !== record.dataScope) failures.push("DATA_SCOPE_MISMATCH");
    if (!["student", "demo"].includes(snapshot.dataScope)
      || snapshot.archiveVersion !== NOESIS_EVIDENCE_ARCHIVE_VERSION
      || record.archiveVersion !== NOESIS_EVIDENCE_ARCHIVE_VERSION
      || snapshot.recordKind !== "NOESIS_INPUT_SNAPSHOT"
      || record.recordKind !== "NOESIS_PRODUCT_EVIDENCE"
      || snapshot.purpose !== "PRODUCT_EXPLANATION"
      || record.purpose !== "PRODUCT_EXPLANATION") failures.push("SCHEMA_OR_PURPOSE_MISMATCH");
    if (record.inputSnapshotId !== snapshot.snapshotId
      || record.inputSnapshotHash !== snapshot.snapshotHash
      || canonicalNoesisEvidenceJson(record.inputSnapshot) !== canonicalNoesisEvidenceJson(snapshot)) {
      failures.push("SNAPSHOT_REFERENCE_MISMATCH");
    }
    if (record.researchConsent !== false || snapshot.researchConsent !== false
      || record.researchUse !== "NOT_AUTHORIZED" || snapshot.researchUse !== "NOT_AUTHORIZED") {
      failures.push("RESEARCH_SCOPE_MISMATCH");
    }
    if (snapshot.hashAlgorithm !== NOESIS_ARCHIVE_HASH_ALGORITHM
      || record.hashAlgorithm !== NOESIS_ARCHIVE_HASH_ALGORITHM) failures.push("HASH_ALGORITHM_MISMATCH");
    const expectedSnapshotHash = await sha256NoesisEvidence(withoutKey(snapshot as unknown as Record<string, unknown>, "snapshotHash"));
    const expectedRecordHash = await sha256NoesisEvidence(withoutKey(record as unknown as Record<string, unknown>, "recordHash"));
    if (expectedSnapshotHash !== snapshot.snapshotHash) failures.push("SNAPSHOT_HASH_MISMATCH");
    if (expectedRecordHash !== record.recordHash) failures.push("RECORD_HASH_MISMATCH");
  } catch {
    failures.push("INTEGRITY_CHECK_ERROR");
  }
  return { valid: failures.length === 0, failures };
}
