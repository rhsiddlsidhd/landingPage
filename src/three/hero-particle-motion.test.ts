import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getHeroIconMorph,
  getScatterProgress,
} from "./hero-particle-motion.ts";

test("holds and cycles through five job icons, skipping puzzle", () => {
  const iconSeconds = 2.7;
  for (let from = 0; from < 5; from++) {
    const elapsed = from * iconSeconds + 1;
    assert.deepEqual(getHeroIconMorph(elapsed), {
      from,
      to: (from + 1) % 5,
      morph: 0,
    });
  }
  assert.deepEqual(getHeroIconMorph(13.5), getHeroIconMorph(0));
});

test("eases each 0.9 second morph after the 1.8 second hold", () => {
  assert.equal(getHeroIconMorph(1.8).morph, 0);
  assert.ok(Math.abs(getHeroIconMorph(2.025).morph - 0.15625) < 1e-9);
  assert.ok(Math.abs(getHeroIconMorph(2.25).morph - 0.5) < 1e-9);
  assert.ok(Math.abs(getHeroIconMorph(2.475).morph - 0.84375) < 1e-9);
  assert.ok(getHeroIconMorph(2.699).morph > 0.9999);
  assert.deepEqual(getHeroIconMorph(2.7), { from: 1, to: 2, morph: 0 });
});

test("clamps scatter over the hero and the first half of the threat section", () => {
  assert.equal(getScatterProgress(-20, 600, 800), 0);
  assert.equal(getScatterProgress(0, 600, 800), 0);
  assert.equal(getScatterProgress(600, 600, 800), 0.6);
  assert.equal(getScatterProgress(800, 600, 800), 0.8);
  assert.equal(getScatterProgress(1000, 600, 800), 1);
  assert.equal(getScatterProgress(1400, 600, 800), 1);
  assert.equal(getScatterProgress(30, 0, 0), 0);
});
