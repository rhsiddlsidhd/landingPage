import assert from "node:assert/strict";
import { test } from "node:test";
import { getScenePlacement } from "./scene-placement.ts";
import {
  blockBox,
  blockView,
  getBlockPlacement,
  getSplitRange,
  taskBlocks,
} from "./task-block-layout.ts";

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

test("splits as concept moves from 60% to 10% of the viewport", () => {
  const top = 2400;
  for (const [width, height, textRight] of [
    [360, 640, 310],
    [768, 1024, 350],
    [1280, 800, 610],
  ]) {
    const { solidBottom } = getBlockPlacement(
      { top, bottom: top + height, textRight, textBottom: top + 84 },
      width,
      height,
    );
    assert.deepEqual(getSplitRange(top, height, 4000, solidBottom), {
      start: top - height * 0.6,
      end: top - height * 0.1,
    });
  }
});

test("finishes at page end even if a short final section cannot reach 60%", () => {
  assert.deepEqual(getSplitRange(2400, 800, 2100, 2640), {
    start: 1920,
    end: 2100,
  });
  assert.deepEqual(getSplitRange(2400, 800, 1800, 2640), {
    start: 1600,
    end: 1800,
  });
});

test("six boxes tile a 120 by 54 job with constant depth", () => {
  assert.equal(taskBlocks.length, 6);
  const cells = new Set<string>();
  for (const { x, y, width, height, depth } of taskBlocks) {
    assert.equal(depth, 24);
    for (let i = x - width / 2; i < x + width / 2; i++) {
      for (let j = y - height / 2; j < y + height / 2; j++) {
        assert.ok(i >= -60 && i < 60 && j >= -27 && j < 27);
        assert.ok(!cells.has(`${i},${j}`));
        cells.add(`${i},${j}`);
      }
    }
  }
  assert.equal(cells.size, 120 * 54);
});

function project(block: (typeof taskBlocks)[number], split: number) {
  const xs: number[] = [];
  const ys: number[] = [];
  const [xx, xy, xz, yx, yy, yz] = blockView;
  for (const x of [block.x - block.width / 2, block.x + block.width / 2]) {
    for (const y of [block.y - block.height / 2, block.y + block.height / 2]) {
      for (const z of [-block.depth / 2, block.depth / 2]) {
        xs.push(xx * x + xy * y + xz * z + split * block.dx);
        ys.push(yx * x + yy * y + yz * z + split * block.dy);
      }
    }
  }
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    bottom: Math.min(...ys),
    top: Math.max(...ys),
  };
}

test("waits for the intact block to fit on short viewports or below tall text", () => {
  const top = 2400;
  const intact = taskBlocks.map((block) => project(block, 0));
  const projectedTop = Math.max(...intact.map((block) => block.top));
  const projectedBottom = Math.min(...intact.map((block) => block.bottom));
  for (const [width, height, textHeight] of [
    [667, 375, 36],
    [740, 360, 36],
    [844, 390, 36],
    [360, 640, 360],
  ]) {
    const { y, scale, solidBottom } = getBlockPlacement(
      {
        top,
        bottom: top + height,
        textRight: width < 768 ? 310 : 350,
        textBottom: top + 48 + textHeight,
      },
      width,
      height,
    );
    const { start, end } = getSplitRange(top, height, 4000, solidBottom);
    assert.ok(start > top - height * 0.6);
    assert.ok(y - scale * projectedTop >= start);
    assert.ok(Math.abs(y - scale * projectedBottom - start - height) < 1e-9);
    assert.equal(end, Math.max(top - height * 0.1, start + height * 0.3));
  }
});

test("both endpoints fit the projected box and all six tasks separate", () => {
  const epsilon = 1e-9;
  for (const split of [0, 1]) {
    const boxes = taskBlocks.map((block) => project(block, split));
    for (const [index, a] of boxes.entries()) {
      assert.ok(Math.max(-a.left, a.right) <= blockBox.width / 2 + epsilon);
      assert.ok(Math.max(-a.bottom, a.top) <= blockBox.height / 2 + epsilon);
      if (split === 0) continue;
      for (const b of boxes.slice(index + 1)) {
        const gap = Math.max(
          b.left - a.right,
          a.left - b.right,
          b.bottom - a.top,
          a.bottom - b.top,
        );
        assert.ok(gap >= 12 - epsilon);
      }
    }
  }
});

test("fits below the heading on mobile and when the side is too narrow", () => {
  for (const width of [360, 768]) {
    const bounds = {
      top: 1700,
      bottom: 2260,
      textRight: width - 144,
      textBottom: 1784,
    };
    const { x, y, scale } = getBlockPlacement(bounds, width, 560);
    assert.equal(x, width / 2);
    assert.ok(scale > 0);
    assert.ok(scale * blockBox.width <= width - 48);
    assert.ok(y - (scale * blockBox.height) / 2 >= bounds.textBottom + 24);
    assert.ok(y + (scale * blockBox.height) / 2 <= bounds.top + 560 * 0.4);
  }
});

test("fits beside the heading even in a short wide section", () => {
  const bounds = { top: 1200, bottom: 1380, textRight: 880, textBottom: 1290 };
  const { x, y, scale } = getBlockPlacement(bounds, 1280, 800);
  assert.ok(scale > 0);
  assert.ok(x - (scale * blockBox.width) / 2 >= bounds.textRight + 24);
  assert.ok(x + (scale * blockBox.width) / 2 <= 1280 - 24);
  assert.ok(y - (scale * blockBox.height) / 2 >= bounds.top);
  assert.ok(y + (scale * blockBox.height) / 2 <= bounds.bottom);
});
