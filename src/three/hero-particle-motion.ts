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
}: {
  width: number;
  shiftTop: number;
  shiftBottom: number;
  textRight: number;
  textBottom: number;
  baseRadius: number;
  pointRadius: number;
}) {
  const gap = 24;
  const left = Math.max(width / 2, textRight + gap);
  const right = width - gap;
  const sideRadius = (right - left) / 2 - pointRadius;
  const besideText = width >= 768 && sideRadius >= 48;
  const top = besideText ? shiftTop : textBottom + gap;
  const radius = Math.max(
    0,
    Math.min(
      baseRadius,
      besideText ? sideRadius : width / 2 - pointRadius,
      (shiftBottom - top) / 2 - pointRadius,
    ),
  );
  const preferredX = width * (width >= 1280 ? 0.83 : 0.8);
  return {
    x: besideText
      ? Math.min(
          right - radius - pointRadius,
          Math.max(left + radius + pointRadius, preferredX),
        )
      : width / 2,
    y: (top + shiftBottom) / 2,
    radius,
  };
}
