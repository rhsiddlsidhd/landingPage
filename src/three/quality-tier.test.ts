import assert from "node:assert/strict";
import { test } from "node:test";
import { detectQualityTier, type QualityTier } from "./quality-tier.ts";

const baseline = {
  reducedMotion: false,
  webGLAvailable: true,
  deviceMemory: 8,
  hardwareConcurrency: 8,
};
const cases: [string, Partial<typeof baseline>, QualityTier][] = [
  ["reduced motion", { reducedMotion: true }, 0],
  ["no WebGL", { webGLAvailable: false }, 0],
  ["at most 2 GB", { deviceMemory: 2 }, 0],
  ["at most 2 cores", { hardwareConcurrency: 2 }, 0],
  ["at most 4 GB", { deviceMemory: 4 }, 1],
  ["at most 4 cores", { hardwareConcurrency: 4 }, 1],
  ["mid-range memory", { deviceMemory: 6 }, 2],
  ["mid-range cores", { hardwareConcurrency: 6 }, 2],
  ["memory unreported", { deviceMemory: undefined }, 2],
  ["core count unreported", { hardwareConcurrency: undefined }, 2],
  [
    "known low-end memory takes priority",
    { deviceMemory: 2, hardwareConcurrency: undefined },
    0,
  ],
  [
    "known low-end cores take priority",
    { deviceMemory: undefined, hardwareConcurrency: 4 },
    1,
  ],
  ["at least 8 GB and 8 cores", {}, 3],
];

for (const [name, environment, expected] of cases) {
  test(name, () => {
    assert.equal(detectQualityTier({ ...baseline, ...environment }), expected);
  });
}
