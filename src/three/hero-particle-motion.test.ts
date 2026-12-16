import assert from "node:assert/strict";
import { test } from "node:test";
import {
  easeHeroMorph,
  getGatherRange,
  getHeroMorphStep,
  getPuzzlePlacement,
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

test("gathers as shift approaches the top of the viewport", () => {
  assert.deepEqual(getGatherRange(800, 1200, 600), { start: 900, end: 1140 });
});

test("gathers at least 64px after scatter over at least 1px", () => {
  assert.deepEqual(getGatherRange(900, 1200, 600), { start: 964, end: 1140 });
  assert.deepEqual(getGatherRange(1100, 1200, 600), { start: 1164, end: 1165 });
});

test("limits the mobile puzzle to the space below the text", () => {
  const puzzle = getPuzzlePlacement({
    width: 360,
    shiftTop: 1100,
    shiftBottom: 1660,
    textRight: 320,
    textBottom: 1510,
    baseRadius: 86,
    pointRadius: 1,
  });
  assert.deepEqual(puzzle, { x: 180, y: 1597, radius: 62 });
  assert.equal(puzzle.y - puzzle.radius - 1, 1510 + 24);
  assert.equal(puzzle.y + puzzle.radius + 1, 1660);
});

test("centers the puzzle below the text when a wide layout has too little side space", () => {
  const puzzle = getPuzzlePlacement({
    width: 768,
    shiftTop: 1400,
    shiftBottom: 2040,
    textRight: 704,
    textBottom: 1820,
    baseRadius: 108,
    pointRadius: 2,
  });
  assert.deepEqual(puzzle, { x: 384, y: 1942, radius: 96 });
  assert.equal(puzzle.y - puzzle.radius - 2, 1820 + 24);
});

test("centers the desktop puzzle vertically and fits it beside the text column", () => {
  const puzzle = getPuzzlePlacement({
    width: 1280,
    shiftTop: 1400,
    shiftBottom: 2200,
    textRight: 960,
    textBottom: 1490,
    baseRadius: 150,
    pointRadius: 1,
  });
  assert.deepEqual(puzzle, { x: 1120, y: 1800, radius: 135 });
  assert.equal(puzzle.x - puzzle.radius - 1, 960 + 24);
  assert.equal(puzzle.x + puzzle.radius + 1, 1280 - 24);
});
