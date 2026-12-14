import assert from "node:assert/strict";
import { test } from "node:test";

import budget from "../bundle-budget.json" with { type: "json" };

// ADR-0015 fixes these limits. Raising one needs a new ADR, not a quiet edit.
test("bundle budget matches ADR-0015", () => {
  assert.equal(budget.firstLoadKB, 220);
  assert.equal(budget.lazyChunkKB, 300);
});
