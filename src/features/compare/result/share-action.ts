type ShareOutcome = { ok: true } | { ok: false; error: unknown };

export function getShareAction(canShare: boolean, outcome?: ShareOutcome) {
  if (!outcome) return canShare ? "share" : "copy";
  if (outcome.ok) return "complete";
  if (
    canShare &&
    outcome.error instanceof Error &&
    outcome.error.name === "AbortError"
  ) {
    return "cancelled";
  }
  return canShare ? "share-failed" : "copy-failed";
}
