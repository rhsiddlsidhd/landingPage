import assert from "node:assert/strict";
import { test } from "node:test";
import { createFrameSampler } from "./frame-sampler.ts";

function sampleWindows(sampler = createFrameSampler()) {
  let time = 0;
  sampler.sample(time);
  return (delta: number, count = Math.ceil(1000 / delta)) =>
    Array.from({ length: count }, () => sampler.sample((time += delta)));
}

test("declines on the third slow window within the last five", () => {
  const sample = sampleWindows();
  for (const delta of [35, 25, 35, 16]) {
    assert.ok(sample(delta).every((declined) => !declined));
  }
  const results = sample(35);
  assert.equal(results.indexOf(true), results.length - 1);
});

test("drops older windows and keeps 40 FPS within budget", () => {
  const sample = sampleWindows();
  for (const delta of [35, 25, 25, 25, 35, 35, 25]) {
    assert.ok(sample(delta).every((declined) => !declined));
  }
});

test("ignores the first frame, inactive time, and gaps over 250 ms", () => {
  const sampler = createFrameSampler();
  const sample = sampleWindows(sampler);
  for (let burst = 0; burst < 30; burst++) {
    sampler.pause();
    assert.deepEqual(sample(200, 1), [false]);
    assert.ok(sample(251, 20).every((declined) => !declined));
    assert.ok(sample(16, 10).every((declined) => !declined));
  }
});

test("waits for enough samples at very low FPS and resets on tier change", () => {
  const sampler = createFrameSampler();
  const sample = sampleWindows(sampler);
  assert.ok(sample(100, 59).every((declined) => !declined));
  assert.deepEqual(sample(100, 1), [true]);

  sampler.reset();
  const nextTier = sampleWindows(sampler);
  assert.ok(nextTier(35, 86).every((declined) => !declined));
  assert.deepEqual(nextTier(35, 1), [true]);
});
