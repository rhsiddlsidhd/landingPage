import { PerformanceMonitor } from "@react-three/drei/core/PerformanceMonitor.js";
import { Canvas, useThree } from "@react-three/fiber";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { HeroParticles } from "./hero-particles";
import { sceneStore } from "./scene-store";
import { tierConfig } from "./tier-config";

function WatchContextLoss() {
  const renderer = useThree((state) => state.gl);
  useLayoutEffect(() => {
    const canvas = renderer.domElement;
    canvas.addEventListener("webglcontextlost", sceneStore.fallback);
    if (renderer.getContext().isContextLost()) sceneStore.fallback();
    return () => {
      canvas.removeEventListener("webglcontextlost", sceneStore.fallback);
    };
  }, [renderer]);
  return null;
}

export default function SceneCanvas({
  iconPositions,
}: {
  iconPositions: readonly Float32Array[];
}) {
  const { tier, sceneVisible } = useSyncExternalStore(
    sceneStore.subscribe,
    sceneStore.getSnapshot,
  );
  if (tier === 0) return null;
  const { dpr, particleCount } = tierConfig[tier];
  return (
    <div
      aria-hidden="true"
      data-hero-canvas
      className="pointer-events-none fixed top-0 left-0 z-10 h-lvh w-full"
      style={{ visibility: sceneVisible ? "visible" : "hidden" }}
    >
      <Canvas
        dpr={dpr}
        frameloop={sceneVisible ? "always" : "never"}
        gl={{ antialias: false }}
        resize={{ scroll: false }}
      >
        <WatchContextLoss />
        <HeroParticles
          iconPositions={iconPositions}
          particleCount={particleCount}
          tier={tier}
        />
        {sceneVisible && (
          // Reset samples per tier and ignore inclines so only declines count.
          // Drei falls back when flipped > flipflops, so tier 1 allows zero.
          <PerformanceMonitor
            key={tier}
            bounds={(refreshRate) => [refreshRate > 100 ? 60 : 40, Infinity]}
            flipflops={tier === 1 ? 0 : Infinity}
            onDecline={sceneStore.decline}
            onFallback={sceneStore.fallback}
          />
        )}
      </Canvas>
    </div>
  );
}
