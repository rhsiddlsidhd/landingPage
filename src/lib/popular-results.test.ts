import assert from "node:assert/strict";
import { test } from "node:test";
import jobsIndex from "../data/jobs-index.json" with { type: "json" };
import { parsePair } from "./pair.ts";
import { getPopularResults } from "./popular-results.ts";

test("the ten most popular jobs produce ten singles and 45 distinct canonical pairs", () => {
  const rankedJobs: readonly { slug: string; popularRank?: number }[] =
    jobsIndex;
  const popularSlugs = new Set(
    rankedJobs
      .filter(({ popularRank }) => popularRank != null && popularRank <= 10)
      .map(({ slug }) => slug),
  );
  const results = getPopularResults().map(({ pair }) => pair);

  assert.equal(popularSlugs.size, 10);
  assert.equal(results.length, 55);
  assert.equal(new Set(results).size, 55);
  const singles = results.filter((pair) => popularSlugs.has(pair));
  assert.deepEqual(new Set(singles), popularSlugs);
  const pairs = results.filter((pair) => !popularSlugs.has(pair));
  assert.equal(pairs.length, 45);
  for (const pair of pairs) {
    const parsed = parsePair(pair, popularSlugs);
    assert.ok(
      parsed.ok && parsed.isCanonical && parsed.slugs.length === 2,
      pair,
    );
  }
});
