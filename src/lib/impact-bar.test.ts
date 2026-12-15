import assert from "node:assert/strict";
import { test } from "node:test";
import { impactBarPercent } from "./impact-bar.ts";

for (const [score, percent] of [
  [0, 0],
  [1, 100],
  [0.29, 29],
  [0.2916, 29.2],
  [-0.1, 0],
  [1.2, 100],
]) {
  test(`impactBarPercent converts ${score} to ${percent}%`, () => {
    assert.equal(impactBarPercent(score), percent);
  });
}
