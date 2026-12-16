import { getScenePlacement, type SceneStage } from "./scene-placement.ts";

export function getSplitRange(
  top: number,
  viewport: number,
  maxScroll: number,
  solidBottom: number,
) {
  const start = Math.max(top - viewport * 0.6, solidBottom - viewport);
  const end = Math.min(
    Math.max(top - viewport * 0.1, start + viewport * 0.3),
    maxScroll,
  );
  // If even the start is unreachable, use the visible part of the approach.
  return { start: Math.max(0, start < end ? start : top - viewport), end };
}

const widths = [36, 44, 40];
const heights = [24, 30];
const depth = 24;
const gap = 12;
const jobWidth = widths.reduce((sum, width) => sum + width);
const jobHeight = heights[0] + heights[1];

// Orthographic view, yaw -30 degrees and elevation 22 degrees.
const yaw = Math.PI / 6;
const elevation = (22 * Math.PI) / 180;
const c = Math.cos(yaw);
const s = Math.sin(yaw);
const up = Math.cos(elevation);
const tilt = Math.sin(elevation);
// The intact block's lowest projected corner is half its projected height below center.
const solidHalfHeight =
  (jobHeight * up + (jobWidth * s + depth * c) * tilt) / 2;
export const blockView = [
  c,
  0,
  -s,
  -s * tilt,
  up,
  -c * tilt,
  s * up,
  tilt,
  c * up,
] as const;

const columnGap = depth * s + gap;
const rowGap = (Math.max(...widths) * s + depth * c) * tilt + gap;
export const blockBox = {
  width: jobWidth * c + depth * s + 2 * columnGap,
  height: jobHeight * up + 2 * rowGap - gap,
};

export const taskBlocks = heights.flatMap((height, row) => {
  const y = row === 0 ? heights[1] / 2 : -heights[0] / 2;
  let left = -jobWidth / 2;
  return widths.map((width, column) => {
    const x = left + width / 2;
    left += width;
    return {
      x,
      y,
      width,
      height,
      depth,
      // Align the projected rows and leave room for the exposed side faces.
      dx: (column - 1) * columnGap,
      dy: x * s * tilt + (0.5 - row) * rowGap,
      delay: (row * widths.length + column) * 0.025,
    };
  });
});

export function getBlockPlacement(
  bounds: {
    top: number;
    bottom: number;
    textRight: number;
    textBottom: number;
  },
  width: number,
  viewport: number,
  stage?: SceneStage,
) {
  // Without a stage, fit the blocks in the portion revealed at the nominal split start.
  const placement = getScenePlacement({
    ...bounds,
    bottom: stage
      ? bounds.bottom
      : Math.min(
          bounds.bottom,
          Math.max(bounds.top + viewport * 0.4, bounds.textBottom + 128),
        ),
    width,
    maxWidth: stage ? 384 : Math.min(384, width - 48),
    aspect: blockBox.width / blockBox.height,
    padding: 0,
    stage,
  });
  const scale = placement.width / blockBox.width;
  return {
    x: placement.x,
    y: placement.y,
    scale,
    solidBottom: placement.y + scale * solidHalfHeight,
  };
}
