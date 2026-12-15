"use client";

import {
  Component,
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";
import { particleManifest } from "./particles-manifest";
import { detectBrowserQualityTier } from "./quality-tier";
import { sceneStore } from "./scene-store";

async function loadHeroPositions(signal: AbortSignal) {
  const { pointCount, icons } = particleManifest;
  const response = await fetch(icons[0].path, { signal });
  if (!response.ok) throw new Error("Could not load hero particles.");

  const source = new DataView(await response.arrayBuffer());
  if (source.byteLength !== pointCount * 8) {
    throw new Error("Invalid hero particle data size.");
  }
  const positions = new Float32Array(pointCount * 3);
  for (let i = 0; i < pointCount; i++) {
    positions[i * 3] = source.getFloat32(i * 8, true);
    positions[i * 3 + 1] = source.getFloat32(i * 8 + 4, true);
  }
  return positions;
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
    SceneCanvas: ComponentType<{ positions: Float32Array }>;
    positions: Float32Array;
  } | null>(null);
  const { mode } = useSyncExternalStore(
    sceneStore.subscribe,
    sceneStore.getSnapshot,
    sceneStore.getServerSnapshot,
  );

  useEffect(() => {
    const controller = new AbortController();
    let cancelIdle: (() => void) | undefined;
    let observer: IntersectionObserver | undefined;

    async function prepareScene() {
      const tier = detectBrowserQualityTier();
      if (tier === 0) {
        sceneStore.start(tier);
        return;
      }

      try {
        const [{ default: SceneCanvas }, positions] = await Promise.all([
          import("./scene-canvas"),
          loadHeroPositions(controller.signal),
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
          setScene({ SceneCanvas, positions });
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

    function schedulePreparation() {
      scheduleIdle(() => void prepareScene());
    }

    if (document.readyState === "complete") schedulePreparation();
    else window.addEventListener("load", schedulePreparation, { once: true });

    return () => {
      window.removeEventListener("load", schedulePreparation);
      controller.abort();
      cancelIdle?.();
      observer?.disconnect();
      sceneStore.reset();
    };
  }, []);

  if (mode !== "3d" || !scene) return null;
  const { SceneCanvas, positions } = scene;
  return (
    <SceneErrorBoundary>
      <SceneCanvas positions={positions} />
    </SceneErrorBoundary>
  );
}
