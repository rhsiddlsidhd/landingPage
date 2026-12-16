import assert from "node:assert/strict";
import { test } from "node:test";
import { getScenePlacement } from "./scene-placement.ts";

test("centers shapes in the measured stage at wide and narrow widths", () => {
  const bounds = { top: 450, bottom: 1350, textRight: 704, textBottom: 500 };
  assert.deepEqual(
    getScenePlacement({
      ...bounds,
      width: 1920,
      maxWidth: 300,
      aspect: 1,
      padding: 0,
      stage: { left: 728, right: 1216, top: 1000, bottom: 1300 },
    }),
    { x: 972, y: 1150, width: 300 },
  );
  assert.deepEqual(
    getScenePlacement({
      ...bounds,
      width: 360,
      maxWidth: 172,
      aspect: 1,
      padding: 2,
      stage: { left: 24, right: 336, top: 500, bottom: 692 },
    }),
    { x: 180, y: 596, width: 172 },
  );
});

test("returns a zero-width shape when the measured stage has no height", () => {
  assert.deepEqual(
    getScenePlacement({
      width: 360,
      top: 450,
      bottom: 1350,
      textRight: 336,
      textBottom: 500,
      maxWidth: 172,
      aspect: 1,
      padding: 2,
      stage: { left: 24, right: 336, top: 500, bottom: 500 },
    }),
    { x: 180, y: 500, width: 0 },
  );
});
