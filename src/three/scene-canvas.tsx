import { Canvas, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { HeroParticles } from "./hero-particles";
import type { createSceneMotion, SceneMotion } from "./scene-motion";
import { sceneStore } from "./scene-store";
import { tierConfig, type SceneTier } from "./tier-config";

type SceneCanvasProps = {
  createMotion: typeof createSceneMotion;
  iconPositions: readonly Float32Array[];
};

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

function SceneParticles({
  createMotion,
  iconPositions,
  sceneVisible,
  tier,
}: SceneCanvasProps & { sceneVisible: boolean; tier: SceneTier }) {
  const invalidate = useThree((state) => state.invalidate);
  const motion = useRef<SceneMotion | null>(null);

  useLayoutEffect(() => {
    const hero = document.getElementById("hero");
    const threat = document.getElementById("threat");
    const shift = document.getElementById("shift");
    const { tier } = sceneStore.getSnapshot();
    if (!hero || !shift || tier === 0) return;

    const controller = createMotion({
      invalidate,
      hero,
      threat,
      shift,
      tier,
      onDecline: sceneStore.decline,
      onFallback: sceneStore.fallback,
    });
    motion.current = controller;
    return () => {
      controller.dispose();
      motion.current = null;
    };
  }, [createMotion, invalidate]);

  useLayoutEffect(() => {
    motion.current?.setTier(tier);
    motion.current?.setActive(sceneVisible);
  }, [createMotion, invalidate, sceneVisible, tier]);

  return (
    <HeroParticles
      iconPositions={iconPositions}
      motion={motion}
      particleCount={tierConfig[tier].particleCount}
      tier={tier}
    />
  );
}

export default function SceneCanvas(props: SceneCanvasProps) {
  const { tier, sceneVisible } = useSyncExternalStore(
    sceneStore.subscribe,
    sceneStore.getSnapshot,
  );
  if (tier === 0) return null;
  const { dpr } = tierConfig[tier];
  return (
    <div
      aria-hidden="true"
      data-hero-canvas
      className="pointer-events-none fixed top-0 left-0 z-10 h-lvh w-full"
      style={{ visibility: sceneVisible ? "visible" : "hidden" }}
    >
      <Canvas
        dpr={dpr}
        frameloop={sceneVisible ? "demand" : "never"}
        gl={{ antialias: false }}
        resize={{ scroll: false }}
      >
        <WatchContextLoss />
        <SceneParticles {...props} sceneVisible={sceneVisible} tier={tier} />
      </Canvas>
    </div>
  );
}
