import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPairTitle } from "./pair-title.ts";

test("formats a single job title without a comparison", () => {
  assert.equal(formatPairTitle(["간호사"]), "간호사, AI 영향도는?");
});

test("formats a two-job title in the supplied order", () => {
  assert.equal(
    formatPairTitle(["의사", "간호사"]),
    "의사 vs 간호사, AI 영향도는?",
  );
});

test("formats a three-job title in the supplied order", () => {
  assert.equal(
    formatPairTitle(["의사", "간호사", "약사"]),
    "의사 vs 간호사 vs 약사, AI 영향도는?",
  );
});
