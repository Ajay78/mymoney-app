export type ImportLookupStatus = "committed" | "not_found_now" | "expired" | "in_progress" | "rejected" | "unavailable";
export type ImportRecoveryClassification = "committed" | "not_committed" | "unknown" | "blocked";

export type ImportRecoveryEvidence = Readonly<{
  lookup: ImportLookupStatus;
  candidateReadBackMatches: boolean;
  preImportReadBackMatches: boolean;
  fullReconciliationPassed: boolean;
}>;

/**
 * Classifies an ambiguous response without performing a retry or mutation.
 * Unknown evidence always remains blocked from normal editing and resubmission.
 */
export function classifyAmbiguousImportOutcome(evidence: ImportRecoveryEvidence): ImportRecoveryClassification {
  if (evidence.lookup === "committed") {
    if (evidence.fullReconciliationPassed && evidence.candidateReadBackMatches) return "committed";
    if (evidence.fullReconciliationPassed || evidence.candidateReadBackMatches) return "blocked";
    return "unknown";
  }
  // A transiently missing idempotency row and an unchanged snapshot do not
  // prove that the original request cannot still commit. Only an explicit,
  // terminal server rejection plus unchanged pre-import state is conclusive.
  if (evidence.lookup === "rejected") {
    return evidence.preImportReadBackMatches && !evidence.candidateReadBackMatches ? "not_committed" : "blocked";
  }
  return "unknown";
}

export type ImportRecoveryState =
  | Readonly<{ status: "prepared"; idempotencyKey: string; requestSha256: string }>
  | Readonly<{ status: "submitted"; idempotencyKey: string; requestSha256: string }>
  | Readonly<{ status: "ambiguous"; idempotencyKey: string; requestSha256: string }>
  | Readonly<{ status: "committed"; idempotencyKey: string; requestSha256: string }>
  | Readonly<{ status: "not_committed"; idempotencyKey: string; requestSha256: string }>
  | Readonly<{ status: "blocked"; idempotencyKey: string; requestSha256: string; reason: string }>;

export function markImportSubmitted(state: ImportRecoveryState): ImportRecoveryState {
  if (state.status !== "prepared") throw new Error("Only a prepared import can be submitted.");
  return { status: "submitted", idempotencyKey: state.idempotencyKey, requestSha256: state.requestSha256 };
}
export function markImportAmbiguous(state: ImportRecoveryState): ImportRecoveryState {
  if (state.status !== "submitted") throw new Error("Only a submitted import can have an ambiguous outcome.");
  return { status: "ambiguous", idempotencyKey: state.idempotencyKey, requestSha256: state.requestSha256 };
}
export function applyImportRecoveryEvidence(
  state: ImportRecoveryState,
  evidence: ImportRecoveryEvidence
): ImportRecoveryState {
  if (state.status !== "ambiguous") throw new Error("Recovery evidence can only be applied to an ambiguous import.");
  const classification = classifyAmbiguousImportOutcome(evidence);
  const base = { idempotencyKey: state.idempotencyKey, requestSha256: state.requestSha256 };
  if (classification === "committed") return { status: "committed", ...base };
  if (classification === "not_committed") return { status: "not_committed", ...base };
  return {
    status: "blocked", ...base,
    reason: classification === "blocked"
      ? "Server and read-back evidence conflict; preserve both snapshots and require reviewed recovery."
      : "The commit outcome is not proven. Do not retry, compensate, or resume editing.",
  };
}

/** Verifies that any later retry is byte-for-byte the same idempotent request. */
export async function sha256ImportRequest(requestBody: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error("Secure request fingerprinting is unavailable.");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(requestBody));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
