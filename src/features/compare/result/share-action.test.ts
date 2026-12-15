import assert from "node:assert/strict";
import { test } from "node:test";
import { getShareAction } from "./share-action.ts";

test("uses native share when available and reports success", () => {
  assert.equal(getShareAction(true), "share");
  assert.equal(getShareAction(true, { ok: true }), "complete");
});

test("treats a native AbortError as cancellation", () => {
  const error = new DOMException("Cancelled", "AbortError");
  assert.equal(getShareAction(true, { ok: false, error }), "cancelled");
});

test("uses clipboard when native share is absent and reports success", () => {
  assert.equal(getShareAction(false), "copy");
  assert.equal(getShareAction(false, { ok: true }), "complete");
});

test("reports clipboard rejection as a copy failure", () => {
  const error = new DOMException("Clipboard blocked", "NotAllowedError");
  assert.equal(getShareAction(false, { ok: false, error }), "copy-failed");
});
