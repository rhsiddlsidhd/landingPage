import assert from "node:assert/strict";
import { test } from "node:test";
import {
  encodePoints,
  normalizePoint,
  sampleStroke,
  seededRandom,
} from "./build-particles.ts";

test("normalizes pixel coordinates with the origin at the center and Y up", () => {
  assert.deepEqual(normalizePoint(0, 0, 8, 4), [-1, 1]);
  assert.deepEqual(normalizePoint(4, 2, 8, 4), [0, 0]);
  assert.deepEqual(normalizePoint(8, 4, 8, 4), [1, -1]);
});

test("samples exactly 3,400 points from the stroke pixels", () => {
  const points = sampleStroke(Uint8Array.of(255, 0, 127, 255), 2, 2, 3400, 5);
  assert.equal(points.length, 6800);
  let topLeft = 0;
  for (let i = 0; i < points.length; i += 2) {
    const [x, y] = [points[i], points[i + 1]];
    assert.ok(x >= -1 && x <= 1 && y >= -1 && y <= 1);
    if (x < 0) {
      assert.ok(y > 0);
      topLeft++;
    } else {
      assert.ok(y <= 0);
    }
  }
  assert.ok(topLeft > 1500 && topLeft < 1900);
  assert.throws(() => sampleStroke(Uint8Array.of(0), 1, 1, 1, 1), /empty/);
});

test("a seed reproduces the PRNG stream and the binary particle data", () => {
  const random = seededRandom(1);
  assert.equal(random(), 1015568748 / 2 ** 32);
  assert.equal(random(), 1586005467 / 2 ** 32);
  const mask = Uint8Array.of(0, 255, 255, 0);
  const encodeSample = (seed: number) =>
    encodePoints(sampleStroke(mask, 2, 2, 3400, seed));
  assert.deepEqual(encodeSample(1), encodeSample(1));
  assert.notDeepEqual(encodeSample(1), encodeSample(2));
  assert.deepEqual(
    encodePoints(Float32Array.of(1, -0.5)),
    Buffer.from([0, 0, 128, 63, 0, 0, 0, 191]),
  );
});
