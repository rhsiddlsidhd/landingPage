"use client";

import { useSyncExternalStore } from "react";
import { sceneStore } from "./scene-store";

export function SceneFallback({
  section,
}: {
  section: "hero" | "shift" | "concept";
}) {
  const { mode } = useSyncExternalStore(
    sceneStore.subscribe,
    sceneStore.getSnapshot,
    sceneStore.getServerSnapshot,
  );
  if (mode !== "fallback") return null;

  const hero = section === "hero";
  const path = `/fallback/${section}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Prebuilt WebPs have their own responsive sources.
    <img
      alt=""
      aria-hidden="true"
      className={`pointer-events-none absolute right-6 h-auto opacity-40 ${hero ? "bottom-6 w-28 sm:w-40" : "bottom-12 w-[min(70vw,24rem)]"}`}
      src={`${path}-720.webp`}
      srcSet={`${path}-720.webp 720w, ${path}-1440.webp 1440w`}
      sizes={
        hero
          ? "(min-width: 640px) 160px, 112px"
          : "(min-width: 549px) 384px, 70vw"
      }
      width={720}
      height={720}
      loading="lazy"
      decoding="async"
      fetchPriority="low"
    />
  );
}
