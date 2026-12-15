import assert from "node:assert/strict";
import { test } from "node:test";
import type { JobDetail, Slug } from "../../../lib/types.ts";
import { getSameIscoPairs } from "./same-isco-pairs.ts";

function job(slug: string, ...sameIscoSlugs: string[]): JobDetail {
  return {
    slug: slug as Slug,
    name: slug,
    isco08: "",
    summaryImpact: 0,
    tasks: [],
    sameIscoSlugs: sameIscoSlugs as Slug[],
  };
}

test("shows only selected pairs with reciprocal same-ISCO links", () => {
  const first = job("first", "second", "unselected");
  const second = job("second", "first", "third");
  const third = job("third");

  assert.deepEqual(getSameIscoPairs([first, second, third]), [[first, second]]);
  assert.deepEqual(getSameIscoPairs([second, third]), []);
});

test("shows each pair once when all three jobs share a group", () => {
  const first = job("first", "second", "third");
  const second = job("second", "first", "third");
  const third = job("third", "first", "second");

  assert.deepEqual(getSameIscoPairs([first, second, third]), [
    [first, second],
    [first, third],
    [second, third],
  ]);
});
