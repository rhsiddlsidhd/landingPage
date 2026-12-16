export function getScenePlacement({
  width,
  top,
  bottom,
  textRight,
  textBottom,
  maxWidth,
  aspect,
  padding,
}: {
  width: number;
  top: number;
  bottom: number;
  textRight: number;
  textBottom: number;
  maxWidth: number;
  aspect: number;
  padding: number;
}) {
  const gap = 24;
  const left = Math.max(width / 2, textRight + gap);
  const right = width - gap;
  const sideWidth = right - left - 2 * padding;
  const besideText = width >= 768 && sideWidth >= 96 * aspect;
  const start = besideText ? top : textBottom + gap;
  const fittedWidth = Math.max(
    0,
    Math.min(
      maxWidth,
      besideText ? sideWidth : width - 2 * padding,
      (bottom - start - 2 * padding) * aspect,
    ),
  );
  const preferredX = width * (width >= 1280 ? 0.83 : 0.8);
  const margin = fittedWidth / 2 + padding;
  return {
    x: besideText
      ? Math.min(right - margin, Math.max(left + margin, preferredX))
      : width / 2,
    y: (start + bottom) / 2,
    width: fittedWidth,
  };
}
