import type { QualityTier } from "./quality-tier.ts";

export type SceneTier = Exclude<QualityTier, 0>;

export const tierConfig = {
  1: { dpr: [1, 1], particleCount: 1200 },
  2: { dpr: [1, 1.25], particleCount: 2200 },
  3: { dpr: [1, 1.5], particleCount: 3400 },
} satisfies Record<SceneTier, { dpr: [number, number]; particleCount: number }>;
