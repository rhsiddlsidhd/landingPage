"use client";

import {
  Component,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { particleManifest } from "./particles-manifest";
import { detectBrowserQualityTier } from "./quality-tier";
import { sceneStore } from "./scene-store";

export const SCENE_START_DELAY_MS = 6_000;
const startEvents = ["scroll", "wheel", "pointerdown", "touchstart", "keydown"];

async function loadIconPositions(signal: AbortSignal) {
  const { pointCount, icons } = particleManifest;
  const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  const length = pointCount * 2;
  return Promise.all(
    icons.map(async ({ name, path }) => {
      const response = await fetch(path, { signal });
      if (!response.ok) throw new Error(`Could not load ${name} particles.`);

      const buffer = await response.arrayBuffer();
      if (buffer.byteLength !== length * Float32Array.BYTES_PER_ELEMENT) {
        throw new Error(`Invalid ${name} particle data size.`);
      }
      if (littleEndian) return new Float32Array(buffer);

      const source = new DataView(buffer);
      const positions = new Float32Array(length);
      for (let i = 0; i < positions.length; i++) {
        positions[i] = source.getFloat32(
          i * Float32Array.BYTES_PER_ELEMENT,
          true,
        );
      }
      return positions;
    }),
  );
}

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    sceneStore.fallback();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function SceneGate() {
  const [scene, setScene] = useState<{
    SceneCanvas: typeof import("./scene-canvas").default;
    createMotion: typeof import("./scene-motion").createSceneMotion;
    iconPositions: readonly Float32Array[];
  } | null>(null);
  const { mode } = useSyncExternalStore(
    sceneStore.subscribe,
    sceneStore.getSnapshot,
    sceneStore.getServerSnapshot,
  );

  useEffect(() => {
    const controller = new AbortController();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let loaded = false;
    let interactedBeforeLoad = false;
    let startTimer: number | undefined;
    let cancelIdle: (() => void) | undefined;
    let observer: IntersectionObserver | undefined;

    async function prepareScene() {
      const tier = detectBrowserQualityTier();
      if (tier === 0) {
        sceneStore.start(tier);
        return;
      }

      try {
        const [{ default: SceneCanvas }, { createSceneMotion }, iconPositions] =
          await Promise.all([
            import("./scene-canvas"),
            import("./scene-motion"),
            loadIconPositions(controller.signal),
          ]);
        if (controller.signal.aborted) return;

        scheduleIdle(() => {
          const concept = document.getElementById("concept");
          const sceneSections = document.getElementById("scene-sections");
          if (concept && sceneSections) {
            const updateVisibility = () => {
              sceneStore.setSceneVisible(
                concept.getBoundingClientRect().bottom > 0,
              );
            };
            updateVisibility();
            observer = new IntersectionObserver(updateVisibility);
            observer.observe(concept);
            // The group also crosses the viewport edge if a jump skips #concept.
            observer.observe(sceneSections);
          }
          setScene({
            SceneCanvas,
            createMotion: createSceneMotion,
            iconPositions,
          });
          sceneStore.start(tier);
        });
      } catch {
        if (controller.signal.aborted) return;
        controller.abort();
        sceneStore.fallback();
      }
    }

    function scheduleIdle(callback: () => void) {
      if (typeof window.requestIdleCallback === "function") {
        const handle = window.requestIdleCallback(callback, { timeout: 2000 });
        cancelIdle = () => window.cancelIdleCallback(handle);
      } else {
        const handle = window.setTimeout(callback, 0);
        cancelIdle = () => window.clearTimeout(handle);
      }
    }

    function clearStartTrigger() {
      window.clearTimeout(startTimer);
      startTimer = undefined;
      for (const event of startEvents) {
        window.removeEventListener(event, handleStartEvent);
      }
    }

    function schedulePreparation() {
      clearStartTrigger();
      scheduleIdle(() => void prepareScene());
    }

    function handleStartEvent() {
      if (loaded) {
        schedulePreparation();
        return;
      }
      interactedBeforeLoad = true;
      clearStartTrigger();
    }

    function handleLoad() {
      if (reducedMotion.matches) {
        clearStartTrigger();
        sceneStore.fallback();
        return;
      }
      if (detectBrowserQualityTier() === 0) {
        clearStartTrigger();
        sceneStore.start(0);
        return;
      }
      loaded = true;
      if (interactedBeforeLoad) {
        schedulePreparation();
        return;
      }
      startTimer = window.setTimeout(schedulePreparation, SCENE_START_DELAY_MS);
    }

    function cancelPreparation() {
      window.removeEventListener("load", handleLoad);
      clearStartTrigger();
      controller.abort();
      cancelIdle?.();
      observer?.disconnect();
    }

    function handleMotionChange(event: MediaQueryListEvent) {
      if (!event.matches || sceneStore.getSnapshot().mode === "fallback")
        return;
      cancelPreparation();
      sceneStore.fallback();
    }

    reducedMotion.addEventListener("change", handleMotionChange);
    for (const event of startEvents) {
      window.addEventListener(event, handleStartEvent, { passive: true });
    }
    if (document.readyState === "complete") handleLoad();
    else window.addEventListener("load", handleLoad, { once: true });

    return () => {
      reducedMotion.removeEventListener("change", handleMotionChange);
      cancelPreparation();
      sceneStore.reset();
    };
  }, []);

  if (mode !== "3d" || !scene) return null;
  const { SceneCanvas, createMotion, iconPositions } = scene;
  return (
    <SceneErrorBoundary>
      <SceneCanvas createMotion={createMotion} iconPositions={iconPositions} />
    </SceneErrorBoundary>
  );
}
