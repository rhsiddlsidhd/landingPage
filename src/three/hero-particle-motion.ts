const HERO_ICON_COUNT = 5;
const HOLD_SECONDS = 1.8;
const MORPH_SECONDS = 0.9;
const ICON_SECONDS = HOLD_SECONDS + MORPH_SECONDS;

export const HERO_CYCLE_SECONDS = HERO_ICON_COUNT * ICON_SECONDS;

function clampProgress(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function getHeroIconMorph(elapsed: number) {
  const cycleTime = elapsed % HERO_CYCLE_SECONDS;
  const from = Math.floor(cycleTime / ICON_SECONDS);
  const progress = clampProgress(
    (cycleTime - from * ICON_SECONDS - HOLD_SECONDS) / MORPH_SECONDS,
  );
  return {
    from,
    to: (from + 1) % HERO_ICON_COUNT,
    morph: progress * progress * (3 - 2 * progress),
  };
}

export function getScatterProgress(
  scrollY: number,
  heroHeight: number,
  threatHeight: number,
) {
  const distance = heroHeight + threatHeight * 0.5;
  return distance > 0 ? clampProgress(scrollY / distance) : 0;
}
