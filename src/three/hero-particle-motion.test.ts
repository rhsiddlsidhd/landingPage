import assert from "node:assert/strict";
import { test } from "node:test";
import {
  easeHeroMorph,
  getHeroMorphStep,
  HERO_ICON_COUNT,
  HERO_MORPH_SECONDS,
} from "./hero-particle-motion.ts";

test("leaves a 1.8 second hold before each 0.9 second morph", () => {
  assert.equal(HERO_MORPH_SECONDS, 0.9);
  const starts = Array.from({ length: HERO_ICON_COUNT }, (_, from) =>
    getHeroMorphStep(from).start.toFixed(1),
  );
  assert.deepEqual(starts, ["1.8", "4.5", "7.2", "9.9", "12.6"]);
});

test("cycles through five job icons, skipping puzzle", () => {
  const targets = Array.from(
    { length: HERO_ICON_COUNT },
    (_, from) => getHeroMorphStep(from).to,
  );
  assert.deepEqual(targets, [1, 2, 3, 4, 0]);
});

test("uses smoothstep during each morph", () => {
  assert.deepEqual(
    [0, 0.25, 0.5, 0.75, 1].map(easeHeroMorph),
    [0, 0.15625, 0.5, 0.84375, 1],
  );
});
