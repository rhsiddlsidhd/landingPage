// ResizeObserver reports the initial size even if nothing changed. Compare
// that delivery with the synchronous layout, including fractional CSS pixels.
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
        before.width !== size.inlineSize ||
        before.height !== size.blockSize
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
