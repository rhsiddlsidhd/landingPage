"use client";

import { useEffect } from "react";

// Start once the number is inside the lower edge of the viewport by 20%.
// A ratio threshold could never be met if an ancestor clips the span.
const rootMargin = "0px 0px -20% 0px";
const durationMs = 900;

export function CountUp({ scope }: { scope: string }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    // Measure after web fonts swap so the reserved width matches the final text.
    void document.fonts.ready.then(() => {
      if (!cancelled) cleanup = start();
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };

    function start() {
      const belowFold = Array.from(
        document.querySelectorAll<HTMLElement>(`${scope} [data-count-to]`),
        (element) => ({ element, rect: element.getBoundingClientRect() }),
      ).filter(({ rect }) => rect.top >= window.innerHeight);
      if (belowFold.length === 0) return undefined;

      const pending = new Map<
        HTMLElement,
        { finalText: string; frame?: number }
      >();
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;

            const element = entry.target as HTMLElement;
            const animation = pending.get(element);
            if (!animation || animation.frame !== undefined) continue;

            const target = Number(element.dataset.countTo);
            let start: number | undefined;
            const tick = (now: number) => {
              start ??= now;
              const progress = (now - start) / durationMs;
              if (progress >= 1) {
                element.textContent = animation.finalText;
                element.style.removeProperty("min-width");
                observer.unobserve(element);
                pending.delete(element);
                return;
              }

              const eased = 1 - (1 - progress) ** 3;
              const text = String(Math.floor(target * eased));
              if (element.textContent !== text) element.textContent = text;
              animation.frame = requestAnimationFrame(tick);
            };

            animation.frame = requestAnimationFrame(tick);
          }
        },
        { rootMargin },
      );

      for (const { element, rect } of belowFold) {
        pending.set(element, { finalText: element.textContent ?? "" });
        element.style.minWidth = `${rect.width}px`;
        element.textContent = "0";
        observer.observe(element);
      }

      return () => {
        observer.disconnect();
        for (const [element, { finalText, frame }] of pending) {
          if (frame !== undefined) cancelAnimationFrame(frame);
          element.textContent = finalText;
          element.style.removeProperty("min-width");
        }
      };
    }
  }, [scope]);

  return null;
}
