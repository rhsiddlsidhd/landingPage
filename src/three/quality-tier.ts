export type QualityTier = 0 | 1 | 2 | 3;

type QualityEnvironment = {
  reducedMotion: boolean;
  webGLAvailable: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
};

export function detectQualityTier({
  reducedMotion,
  webGLAvailable,
  deviceMemory = Infinity,
  hardwareConcurrency = Infinity,
}: QualityEnvironment): QualityTier {
  if (
    reducedMotion ||
    !webGLAvailable ||
    deviceMemory <= 2 ||
    hardwareConcurrency <= 2
  ) {
    return 0;
  }
  if (deviceMemory <= 4 || hardwareConcurrency <= 4) return 1;
  if (
    Number.isFinite(deviceMemory) &&
    Number.isFinite(hardwareConcurrency) &&
    deviceMemory >= 8 &&
    hardwareConcurrency >= 8
  ) {
    return 3;
  }
  // Canvas clamps the browser's DPR to the range for the selected tier.
  return 2;
}

export function detectBrowserQualityTier(): QualityTier {
  const tier = detectQualityTier({
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches,
    webGLAvailable: true,
    deviceMemory: (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
  });
  if (tier === 0) return 0;

  const canvas = document.createElement("canvas");
  try {
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return 0;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return tier;
  } catch {
    return 0;
  }
}
