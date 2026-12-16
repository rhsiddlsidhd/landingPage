import { getScenePlacement, type SceneStage } from "./scene-placement.ts";

export const HERO_ICON_COUNT = 5;
const HERO_HOLD_SECONDS = 1.8;
export const HERO_MORPH_SECONDS = 0.9;
const HERO_ICON_SECONDS = HERO_HOLD_SECONDS + HERO_MORPH_SECONDS;

export function easeHeroMorph(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

export function getHeroMorphStep(from: number) {
  return {
    to: (from + 1) % HERO_ICON_COUNT,
    start: from * HERO_ICON_SECONDS + HERO_HOLD_SECONDS,
  };
}

export function getGatherRange(
  scatterEnd: number,
  shiftTop: number,
  viewportHeight: number,
) {
  const start = Math.max(scatterEnd + 64, shiftTop - 0.5 * viewportHeight);
  return { start, end: Math.max(start + 1, shiftTop - 0.1 * viewportHeight) };
}

export function getPuzzlePlacement({
  width,
  shiftTop,
  shiftBottom,
  textRight,
  textBottom,
  baseRadius,
  pointRadius,
  stage,
}: {
  width: number;
  shiftTop: number;
  shiftBottom: number;
  textRight: number;
  textBottom: number;
  baseRadius: number;
  pointRadius: number;
  stage?: SceneStage;
}) {
  const placement = getScenePlacement({
    width,
    top: shiftTop,
    bottom: shiftBottom,
    textRight,
    textBottom,
    maxWidth: baseRadius * 2,
    aspect: 1,
    padding: pointRadius,
    stage,
  });
  return { x: placement.x, y: placement.y, radius: placement.width / 2 };
}
