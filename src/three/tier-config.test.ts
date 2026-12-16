import assert from "node:assert/strict";
import { test } from "node:test";
import { tierConfig } from "./tier-config.ts";

test("sets particle count and DPR range for each scene tier", () => {
  assert.deepEqual(tierConfig, {
    1: { dpr: [1, 1], particleCount: 1200 },
    2: { dpr: [1, 1.25], particleCount: 2200 },
    3: { dpr: [1, 1.5], particleCount: 3400 },
  });
});
