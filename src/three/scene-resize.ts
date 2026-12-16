const initialSizeTolerance = 0.05;

// ResizeObserver reports the initial size even if nothing changed. Compare
// with the synchronous layout, allowing for rounding at fractional DPRs.
export function observeSceneResize(
  onResize: () => void,
  ...elements: (Element | null)[]
) {
  const initial = new Map<Element, DOMRect>();
  const observer = new ResizeObserver((entries) => {
    let changed = false;
    for (const { target, borderBoxSize } of entries) {
      const before = initial.get(target);
      initial.delete(target);
      const size = borderBoxSize?.[0];
      if (
        !before ||
        !size ||
        size.inlineSize < before.width - initialSizeTolerance ||
        size.inlineSize > before.width + initialSizeTolerance ||
        size.blockSize < before.height - initialSizeTolerance ||
        size.blockSize > before.height + initialSizeTolerance
      ) {
        changed = true;
      }
    }
    if (changed) onResize();
  });
  for (const element of elements) {
    if (!element) continue;
    initial.set(element, element.getBoundingClientRect());
    observer.observe(element);
  }
  return observer;
}
