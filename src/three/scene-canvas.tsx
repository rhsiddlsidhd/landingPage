import { Canvas, useThree } from "@react-three/fiber";
import { useLayoutEffect, useSyncExternalStore } from "react";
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
  positions,
}: {
  positions: Float32Array;
}) {
  const { tier, sceneVisible } = useSyncExternalStore(
    sceneStore.subscribe,
    sceneStore.getSnapshot,
  );
  if (tier === 0) return null;
  const { dpr, particleCount } = tierConfig[tier];
  // PerformanceMonitor returns with the animated scene (#41) because demand mode makes its FPS samples meaningless.
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
      style={{ visibility: sceneVisible ? "visible" : "hidden" }}
    >
      <Canvas
        dpr={dpr}
        frameloop={sceneVisible ? "demand" : "never"}
        gl={{ antialias: false }}
        resize={{ scroll: false }}
      >
        <WatchContextLoss />
        <points>
          <bufferGeometry drawRange={{ start: 0, count: particleCount }}>
            <bufferAttribute
              attach="attributes-position"
              args={[positions, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            color="#c6ff00"
            size={0.025}
            transparent
            opacity={0.4}
          />
        </points>
      </Canvas>
    </div>
  );
}
