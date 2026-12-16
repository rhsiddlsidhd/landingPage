import assert from "node:assert/strict";
import { test } from "node:test";
import { particleManifest } from "./particles-manifest.ts";
import { tierConfig } from "./tier-config.ts";

test("sets particle count and DPR range for each scene tier", () => {
  assert.deepEqual(tierConfig, {
    1: { dpr: [1, 1], particleCount: 1200 },
    2: { dpr: [1, 1.25], particleCount: 2200 },
    3: { dpr: [1, 1.5], particleCount: 3400 },
  });
});

test("fits every tier's particle count in the generated icon buffers", () => {
  for (const [tier, { particleCount }] of Object.entries(tierConfig)) {
    assert.ok(
      particleCount <= particleManifest.pointCount,
      `Tier ${tier} draws ${particleCount} particles from a ${particleManifest.pointCount}-point buffer`,
    );
  }
});
