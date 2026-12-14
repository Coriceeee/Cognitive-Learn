import { createHash, timingSafeEqual } from "node:crypto";

export const EVIDENCE_CANONICALIZATION_VERSION = "cla-json-c14n-v1";
const SHA256_PATTERN = /^[a-f0-9]{64}$/;

function assertUnicodeScalarString(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        throw new TypeError("Evidence canonicalization rejects unpaired UTF-16 surrogates.");
      }
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      throw new TypeError("Evidence canonicalization rejects unpaired UTF-16 surrogates.");
    }
  }
}

function canonicalize(value, ancestors) {
  if (value === null) return "null";
  if (typeof value === "string") {
    assertUnicodeScalarString(value);
    return JSON.stringify(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Evidence canonicalization requires finite numbers.");
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (typeof value !== "object") {
    throw new TypeError(`Unsupported evidence value type: ${typeof value}.`);
  }
  if (ancestors.has(value)) throw new TypeError("Evidence canonicalization rejects cyclic values.");
  ancestors.add(value);

  try {
    if (Array.isArray(value)) {
      const keys = Reflect.ownKeys(value);
      if (keys.some(key => {
        if (typeof key !== "string") return true;
        if (key === "length") return false;
        if (!/^(0|[1-9]\d*)$/.test(key)) return true;
        const index = Number(key);
        return !Number.isSafeInteger(index) || index >= value.length;
      })) {
        throw new TypeError("Evidence arrays cannot contain symbol or non-index properties.");
      }
      if (Object.keys(value).length !== value.length) {
        throw new TypeError("Evidence canonicalization rejects sparse arrays and hidden array values.");
      }
      const items = [];
      for (let index = 0; index < value.length; index += 1) {
        if (!Object.hasOwn(value, index)) throw new TypeError("Evidence canonicalization rejects sparse arrays.");
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
          throw new TypeError("Evidence arrays must contain enumerable data properties only.");
        }
        items.push(canonicalize(descriptor.value, ancestors));
      }
      return `[${items.join(",")}]`;
    }

    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Evidence objects must be plain objects.");
    }
    const keys = Reflect.ownKeys(value);
    if (keys.some(key => typeof key !== "string")) {
      throw new TypeError("Evidence objects cannot contain symbol keys.");
    }
    const entries = [];
    for (const key of keys) {
      assertUnicodeScalarString(key);
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        throw new TypeError("Evidence objects must contain enumerable data properties only.");
      }
      entries.push([key, descriptor.value]);
    }
    entries.sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0);
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalize(item, ancestors)}`).join(",")}}`;
  } finally {
    ancestors.delete(value);
  }
}

/**
 * Deterministic JSON serialization for evidence envelopes.
 * Arrays preserve order; plain-object keys use JavaScript UTF-16 code-unit order.
 * Only JSON primitives, dense arrays and plain objects are accepted.
 */
export function canonicalizeEvidenceValue(value) {
  return canonicalize(value, new WeakSet());
}

export function computeSha256(value) {
  return createHash("sha256").update(canonicalizeEvidenceValue(value), "utf8").digest("hex");
}

function evidencePayloadWithoutHash(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new TypeError("Evidence record must be a plain object.");
  }
  const prototype = Object.getPrototypeOf(record);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError("Evidence record must be a plain object.");
  }
  const payload = Object.create(null);
  const keys = Reflect.ownKeys(record);
  if (keys.some(key => typeof key !== "string")) {
    throw new TypeError("Evidence records cannot contain symbol keys.");
  }
  for (const key of keys) {
    if (key === "integrityHash") continue;
    const descriptor = Object.getOwnPropertyDescriptor(record, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError("Evidence records must contain enumerable data properties only.");
    }
    payload[key] = descriptor.value;
  }
  return payload;
}

/** Hashes the complete immutable envelope, excluding only its integrityHash field. */
export function computeEvidenceIntegrityHash(record) {
  return computeSha256(evidencePayloadWithoutHash(record));
}

/** Returns false for absent/malformed hashes or any canonicalization failure. */
export function verifyEvidenceIntegrityHash(record) {
  try {
    const descriptor = record && typeof record === "object"
      ? Object.getOwnPropertyDescriptor(record, "integrityHash")
      : null;
    const supplied = descriptor && Object.hasOwn(descriptor, "value") ? descriptor.value : null;
    if (typeof supplied !== "string" || !SHA256_PATTERN.test(supplied)) return false;
    const expected = computeEvidenceIntegrityHash(record);
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(supplied, "hex"));
  } catch {
    return false;
  }
}
