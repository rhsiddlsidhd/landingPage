// ADR-0025 sets the frame time budget at 16.7 ms.
export const FRAME_BUDGET_MS = 16.7;

// requestAnimationFrame intervals jitter around 16.67 ms even when no frame
// is dropped, so the p95 check allows 1 ms of timer error (ADR-0025).
export const FRAME_TIMER_TOLERANCE_MS = 1;
export const FRAME_P95_LIMIT_MS = FRAME_BUDGET_MS + FRAME_TIMER_TOLERANCE_MS;

// Half of the expected 60 fps over a 10-second scroll.
export const MIN_FRAMES = 300;

export function calculateFrameStats(timestamps: readonly number[]) {
  const deltas: number[] = [];
  for (let index = 1; index < timestamps.length; index++) {
    // Nanosecond precision removes floating-point noise at the budget boundary.
    deltas.push(Number((timestamps[index] - timestamps[index - 1]).toFixed(6)));
  }

  const frames = deltas.length;
  if (frames === 0) {
    return { frames, p50: 0, p95: 0, max: 0, droppedOver16_7: 0 };
  }

  deltas.sort((a, b) => a - b);
  const middle = Math.floor(frames / 2);
  return {
    frames,
    p50:
      frames % 2 === 0
        ? (deltas[middle - 1] + deltas[middle]) / 2
        : deltas[middle],
    p95: deltas[Math.ceil(frames * 0.95) - 1],
    max: deltas[frames - 1],
    droppedOver16_7: deltas.filter((delta) => delta > FRAME_BUDGET_MS).length,
  };
}
