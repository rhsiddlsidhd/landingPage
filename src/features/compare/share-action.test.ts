import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyShareOutcome } from "./share-action.ts";

test("reports native share success", () => {
  assert.equal(classifyShareOutcome("share", { ok: true }), "complete");
});

test("treats a native AbortError as cancellation", () => {
  const error = new DOMException("Cancelled", "AbortError");
  assert.equal(
    classifyShareOutcome("share", { ok: false, error }),
    "cancelled",
  );
});

test("falls back to clipboard on a native share failure", () => {
  const error = new DOMException("Share blocked", "NotAllowedError");
  assert.equal(classifyShareOutcome("share", { ok: false, error }), "copy");
  assert.equal(classifyShareOutcome("copy", { ok: true }), "complete");
});

test("reports clipboard rejection as a copy failure", () => {
  const error = new DOMException("Clipboard aborted", "AbortError");
  assert.equal(
    classifyShareOutcome("copy", { ok: false, error }),
    "copy-failed",
  );
});

test("falls back to clipboard on a non-Error share rejection", () => {
  assert.equal(
    classifyShareOutcome("share", { ok: false, error: "AbortError" }),
    "copy",
  );
});
