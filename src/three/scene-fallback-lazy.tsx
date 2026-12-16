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
  const hero = section === "hero";
  if (mode === "3d" || (mode === "pending" && !hero)) return null;

  const path = `/fallback/${section}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Prebuilt WebPs have their own responsive sources.
    <img
      alt=""
      aria-hidden="true"
      className={`pointer-events-none absolute opacity-40 ${hero ? "right-6 bottom-6 h-auto w-28 sm:w-40" : "inset-0 m-auto h-full max-h-32 w-auto max-w-full object-contain md:mr-0 md:max-h-72"}`}
      src={`${path}-720.webp`}
      srcSet={`${path}-720.webp 720w, ${path}-1440.webp 1440w`}
      sizes={
        hero
          ? "(min-width: 640px) 160px, 112px"
          : "(min-width: 768px) 288px, 128px"
      }
      width={720}
      height={720}
      loading="lazy"
      decoding="async"
      fetchPriority="low"
    />
  );
}
