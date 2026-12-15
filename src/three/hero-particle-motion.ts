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
