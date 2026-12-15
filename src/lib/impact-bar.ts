export function impactBarPercent(score: number): number {
  const clampedScore = Math.min(1, Math.max(0, score));
  return Math.round(clampedScore * 1000) / 10;
}
