import { randomBytes } from "node:crypto";

const PSEUDONYM_PATTERN = /^rp_[A-Za-z0-9_-]{32}$/;

/**
 * Generate a random, non-derived research identifier.
 * The UID-to-pseudonym mapping must be stored separately in the restricted
 * research_identity_map store; this value alone cannot reveal an account UID.
 */
export function generateResearchPseudonym(randomBytesFn = randomBytes) {
  const bytes = randomBytesFn(24);
  if (!Buffer.isBuffer(bytes) || bytes.length !== 24) {
    throw new TypeError("Research pseudonym generator must return exactly 24 random bytes.");
  }
  return `rp_${bytes.toString("base64url")}`;
}

export function isResearchPseudonym(value) {
  return typeof value === "string" && PSEUDONYM_PATTERN.test(value);
}
