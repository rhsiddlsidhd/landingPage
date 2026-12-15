type ShareOutcome = { ok: true } | { ok: false; error: unknown };

export function classifyShareOutcome(
  method: "share" | "copy",
  outcome: ShareOutcome,
) {
  if (outcome.ok) return "complete";
  if (method === "copy") return "copy-failed";
  if (outcome.error instanceof Error && outcome.error.name === "AbortError") {
    return "cancelled";
  }
  return "copy";
}
