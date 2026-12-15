import assert from "node:assert/strict";
import { test } from "node:test";
import jobsIndex from "../data/jobs-index.json" with { type: "json" };
import { parsePair } from "./pair.ts";
import { getPopularPairs } from "./popular-pairs.ts";

test("the six most popular jobs produce 15 distinct canonical pairs", () => {
  const rankedJobs: readonly { slug: string; popularRank?: number }[] =
    jobsIndex;
  const popularSlugs = new Set(
    rankedJobs
      .filter(({ popularRank }) => popularRank != null && popularRank <= 6)
      .map(({ slug }) => slug),
  );
  const pairs = getPopularPairs().map(({ pair }) => pair);

  assert.equal(popularSlugs.size, 6);
  assert.equal(pairs.length, 15);
  assert.equal(new Set(pairs).size, 15);
  for (const pair of pairs) {
    const parsed = parsePair(pair, popularSlugs);
    assert.ok(
      parsed.ok && parsed.isCanonical && parsed.slugs.length === 2,
      pair,
    );
  }
});
