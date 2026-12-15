"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";

type NearViewportProps = {
  loadComponent: () => Promise<{ default: ComponentType }>;
  rootMargin: string;
  minHeight: number;
  fallback: ReactNode;
  renderError: (retry: () => void) => ReactNode;
  // Screen reader text for the retrying and failed states. The live region
  // stays mounted so that changes to it are announced.
  statusText: { loading: string; error: string };
};

export function NearViewport({
  loadComponent,
  rootMargin,
  minHeight,
  fallback,
  renderError,
  statusText,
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

    if (retries > 0) {
      // The retry button unmounts, so keep keyboard focus inside the slot.
      slot.focus();
      void load();
    } else if (typeof IntersectionObserver === "undefined") {
      void load();
    } else {
      observer = new IntersectionObserver(
        (entries, self) => {
          if (!active || !entries.some((entry) => entry.isIntersecting)) return;
          self.disconnect();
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

  let status = "";
  if (Content === "error") status = statusText.error;
  else if (!Content && retries > 0) status = statusText.loading;

  return (
    <div ref={slotRef} tabIndex={-1} style={{ minHeight, outline: "none" }}>
      <p role="status" className="sr-only">
        {status}
      </p>
      {children}
    </div>
  );
}
