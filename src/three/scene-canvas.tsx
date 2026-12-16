import { Canvas, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { WebGLRenderer, type WebGLRendererParameters } from "three";
import { HeroParticles } from "./hero-particles";
import type { createSceneMotion, SceneMotion } from "./scene-motion";
import { sceneStore } from "./scene-store";
import { TaskBlocks } from "./task-blocks";
import { tierConfig, type SceneTier } from "./tier-config";

type SceneCanvasProps = {
  createMotion: typeof createSceneMotion;
  iconPositions: readonly Float32Array[];
};

async function createRenderer(defaults: WebGLRendererParameters) {
  const renderer = new WebGLRenderer({ ...defaults, antialias: false });
  renderer.debug.onShaderError = (
    gl,
    program,
    vertexShader,
    fragmentShader,
  ) => {
    console.error(
      "Scene shader error",
      gl.getProgramInfoLog(program),
      gl.getShaderInfoLog(vertexShader),
      gl.getShaderInfoLog(fragmentShader),
    );
    sceneStore.fallback();
  };
  // R3F mounts synchronously for a synchronous factory. It owns and releases
  // the renderer even if the root unmounts while this promise is pending.
  await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  return renderer;
}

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

function SceneObjects({
  createMotion,
  iconPositions,
  onReady,
  sceneVisible,
  tier,
}: SceneCanvasProps & {
  onReady: (ready: boolean) => void;
  sceneVisible: boolean;
  tier: SceneTier;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const get = useThree((state) => state.get);
  const motion = useRef<SceneMotion | null>(null);

  useLayoutEffect(() => {
    const hero = document.getElementById("hero");
    const threat = document.getElementById("threat");
    const shift = document.getElementById("shift");
    const concept = document.getElementById("concept");
    if (!hero || !shift || !concept) return sceneStore.fallback();
    if (sceneStore.getSnapshot().tier === 0) return;

    // Submit the shaders now. Let the driver link while the next task
    // measures scroll ranges, before the first draw queries the program.
    const { gl, scene, camera } = get();
    gl.compile(scene, camera);
    const task = window.setTimeout(() => {
      const { tier, sceneVisible } = sceneStore.getSnapshot();
      if (tier === 0) return;
      try {
        motion.current = createMotion({
          invalidate,
          hero,
          threat,
          shift,
          concept,
          tier,
          onDecline: sceneStore.decline,
          onFallback: sceneStore.fallback,
        });
        motion.current.setActive(sceneVisible);
        onReady(true);
      } catch (error) {
        console.error("Scene motion setup failed", error);
        sceneStore.fallback();
      }
    }, 0);
    return () => {
      window.clearTimeout(task);
      motion.current?.dispose();
      motion.current = null;
    };
  }, [createMotion, get, invalidate, onReady]);

  useLayoutEffect(() => {
    motion.current?.setTier(tier);
    motion.current?.setActive(sceneVisible);
  }, [createMotion, invalidate, sceneVisible, tier]);

  function markDrawn(renderer: WebGLRenderer) {
    const { dataset } = renderer.domElement;
    const { points, triangles } = renderer.info.render;
    if (dataset.sceneTier !== String(tier) && (points > 0 || triangles > 0)) {
      dataset.sceneTier = String(tier);
    }
  }

  return (
    <>
      <HeroParticles
        iconPositions={iconPositions}
        motion={motion}
        particleCount={tierConfig[tier].particleCount}
        onDraw={markDrawn}
      />
      <TaskBlocks motion={motion} onDraw={markDrawn} />
    </>
  );
}

export default function SceneCanvas(props: SceneCanvasProps) {
  const [ready, setReady] = useState(false);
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
        frameloop={sceneVisible && ready ? "demand" : "never"}
        gl={createRenderer}
        resize={{ scroll: false }}
      >
        <WatchContextLoss />
        <SceneObjects
          {...props}
          onReady={setReady}
          sceneVisible={sceneVisible}
          tier={tier}
        />
      </Canvas>
    </div>
  );
}
