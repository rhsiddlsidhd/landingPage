const WINDOW_MS = 1000;
const MIN_SAMPLES = 20;
const MAX_DELTA_MS = 250;
const MIN_FPS = 40;
const HISTORY_SIZE = 5;
const SLOW_WINDOWS_TO_DECLINE = 3;

export function createFrameSampler() {
  let previousTime: number | undefined;
  let elapsed = 0;
  let samples = 0;
  const slowWindows: boolean[] = [];

  return {
    sample(time: number) {
      const delta = time - (previousTime ?? time);
      previousTime = time;
      if (delta <= 0 || delta > MAX_DELTA_MS) return false;

      elapsed += delta;
      samples++;
      if (elapsed < WINDOW_MS || samples < MIN_SAMPLES) return false;

      slowWindows.push((samples * 1000) / elapsed < MIN_FPS);
      if (slowWindows.length > HISTORY_SIZE) slowWindows.shift();
      elapsed = 0;
      samples = 0;
      return slowWindows.filter(Boolean).length >= SLOW_WINDOWS_TO_DECLINE;
    },
    pause() {
      previousTime = undefined;
    },
    reset() {
      previousTime = undefined;
      elapsed = 0;
      samples = 0;
      slowWindows.length = 0;
    },
  };
}
