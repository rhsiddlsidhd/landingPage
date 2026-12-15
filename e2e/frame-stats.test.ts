import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateFrameStats } from "./frame-stats.ts";

test("returns zero stats when there is no frame interval", () => {
  const expected = { frames: 0, p50: 0, p95: 0, max: 0, droppedOver16_7: 0 };
  assert.deepEqual(calculateFrameStats([]), expected);
  assert.deepEqual(calculateFrameStats([100]), expected);
});

test("uses sorted intervals for median, nearest-rank p95, and maximum", () => {
  const timestamps = [100, 120];
  for (let delta = 1; delta < 20; delta++) {
    timestamps.push(timestamps[timestamps.length - 1] + delta);
  }

  assert.deepEqual(calculateFrameStats(timestamps), {
    frames: 20,
    p50: 10.5,
    p95: 19,
    max: 20,
    droppedOver16_7: 4,
  });
});

test("counts only intervals strictly over 16.7 ms", () => {
  assert.deepEqual(calculateFrameStats([1000, 1016.7, 1033.5]), {
    frames: 2,
    p50: 16.75,
    p95: 16.8,
    max: 16.8,
    droppedOver16_7: 1,
  });
});
