import assert from "node:assert/strict";
import { test } from "node:test";
import jobsIndex from "../data/jobs-index.json" with { type: "json" };
import { parseSelection } from "./pair.ts";
import { getPopularResults } from "./popular-results.ts";

test("the ten most popular jobs produce ten single-job and 45 distinct two-job selections", () => {
  const popularSlugs = new Set(
    jobsIndex
      .filter(({ popularRank }) => popularRank <= 10)
      .map(({ slug }) => slug),
  );
  const results = getPopularResults().map(({ pair }) => pair);

  assert.equal(popularSlugs.size, 10);
  assert.equal(results.length, 55);
  assert.equal(new Set(results).size, 55);
  const singles = results.filter((selection) => popularSlugs.has(selection));
  assert.deepEqual(new Set(singles), popularSlugs);
  const twoJobSelections = results.filter(
    (selection) => !popularSlugs.has(selection),
  );
  assert.equal(twoJobSelections.length, 45);
  for (const selection of twoJobSelections) {
    const parsed = parseSelection(selection, popularSlugs);
    assert.ok(
      parsed.ok && parsed.isCanonical && parsed.slugs.length === 2,
      selection,
    );
  }
});
