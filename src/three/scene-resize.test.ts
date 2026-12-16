import assert from "node:assert/strict";
import { test } from "node:test";
import { observeSceneResize } from "./scene-resize.ts";

function section() {
  return {
    getBoundingClientRect: () => ({ width: 360, height: 640.5 }),
  } as Element;
}

function entry(target: Element, height = 640.5) {
  const borderBoxSize: readonly ResizeObserverSize[] = [
    { inlineSize: 360, blockSize: height },
  ];
  return { target, borderBoxSize } as ResizeObserverEntry;
}

test("ignores only unchanged initial sizes, even across separate deliveries", (t) => {
  const original = globalThis.ResizeObserver;
  t.after(() => {
    globalThis.ResizeObserver = original;
  });
  let deliver: ResizeObserverCallback;
  globalThis.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      deliver = callback;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  const hero = section();
  const shift = section();
  const content = section();
  let refreshes = 0;
  const observer = observeSceneResize(
    () => refreshes++,
    hero,
    null,
    shift,
    content,
  );
  deliver!([entry(hero)], observer);
  assert.equal(refreshes, 0);

  // A font loaded before the first notification for these two sections.
  deliver!([entry(shift, 641), entry(content, 651)], observer);
  assert.equal(refreshes, 1);

  // Returning to the original dimensions is also a real resize.
  deliver!([entry(shift), entry(content)], observer);
  assert.equal(refreshes, 2);
});
