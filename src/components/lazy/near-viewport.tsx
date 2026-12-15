"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";

type NearViewportProps = {
  loadComponent: () => Promise<{ default: ComponentType }>;
  rootMargin: string;
  minHeight: number;
  fallback: ReactNode;
  renderError: (retry: () => void) => ReactNode;
};

export function NearViewport({
  loadComponent,
  rootMargin,
  minHeight,
  fallback,
  renderError,
}: NearViewportProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const [retries, setRetries] = useState(0);
  const [Content, setContent] = useState<ComponentType | "error" | null>(null);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;

    let active = true;
    let observer: IntersectionObserver | undefined;

    async function load() {
      try {
        const { default: Component } = await loadComponent();
        if (active) setContent(() => Component);
      } catch {
        if (active) setContent("error");
      }
    }

    if (retries > 0 || typeof IntersectionObserver === "undefined") {
      void load();
    } else {
      observer = new IntersectionObserver(
        (entries, observer) => {
          if (!active || !entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          void load();
        },
        { rootMargin },
      );
      observer.observe(slot);
    }

    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [loadComponent, retries, rootMargin]);

  function retry() {
    setContent(null);
    setRetries((count) => count + 1);
  }

  let children = fallback;
  if (Content === "error") children = renderError(retry);
  else if (Content) children = <Content />;

  return (
    <div ref={slotRef} style={{ minHeight }}>
      {children}
    </div>
  );
}
