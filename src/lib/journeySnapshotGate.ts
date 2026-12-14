/**
 * CP70 — a shared, fail-closed boundary for Firestore closed-loop snapshots.
 * A server-acknowledged document is NOT proof that a student's self-report is true.
 */
import { isJourneyCycle, type JourneyCycle } from "./closedLoopJourney.ts";

export type JourneySnapshotMetadata = { fromCache: boolean; hasPendingWrites: boolean };
export type JourneySnapshotDocument = { id: string; data: unknown };
export type JourneySnapshotDecision =
  | { state: "WAITING_FOR_SERVER"; cycles: [] }
  | { state: "INVALID"; cycles: [] }
  | { state: "VERIFIED_EMPTY"; cycles: [] }
  | { state: "VERIFIED"; cycles: JourneyCycle[] };

/** No cached/pending value may reach cycle state or a student's next-action panel. */
export function assessJourneySnapshot(
  uid: string,
  records: readonly JourneySnapshotDocument[],
  metadata: JourneySnapshotMetadata,
): JourneySnapshotDecision {
  // CP140: strict snapshot integrity
  if (!uid) {
    return { state: "WAITING_FOR_SERVER", cycles: [] };
  }

  if (
    typeof uid !== "string" ||
    !uid.trim() ||
    uid.length > 128 ||
    !metadata ||
    typeof metadata.fromCache !== "boolean" ||
    typeof metadata.hasPendingWrites !== "boolean"
  ) {
    return { state: "INVALID", cycles: [] };
  }

  if (metadata.fromCache || metadata.hasPendingWrites) {
    return { state: "WAITING_FOR_SERVER", cycles: [] };
  }

  if (!Array.isArray(records) || records.length > 8) {
    return { state: "INVALID", cycles: [] };
  }

  const validated: JourneyCycle[] = [];
  const seen = new Set<string>();

  for (const record of records) {
    if (!record || typeof record.id !== "string" || seen.has(record.id)) {
      return { state: "INVALID", cycles: [] };
    }

    const value = record.data;

    if (!isJourneyCycle(value) || value.userId !== uid || record.id !== value.id) {
      return { state: "INVALID", cycles: [] };
    }

    seen.add(record.id);
    validated.push(value);
  }
  return validated.length
    ? { state: "VERIFIED", cycles: validated }
    : { state: "VERIFIED_EMPTY", cycles: [] };
}
