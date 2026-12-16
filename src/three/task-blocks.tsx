import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  InstancedBufferAttribute,
  Matrix3,
  Matrix4,
  Vector2,
  type InstancedMesh,
  type ShaderMaterial,
  type WebGLRenderer,
} from "three";
import type { SceneMotion } from "./scene-motion";
import { blockFragmentShader, blockVertexShader } from "./shaders/task-blocks";
import { blockView, taskBlocks } from "./task-block-layout";

const offsets = new Float32Array(
  taskBlocks.flatMap(({ dx, dy, delay }) => [dx, dy, delay]),
);

export function TaskBlocks({
  motion,
  onDraw,
}: {
  motion: RefObject<SceneMotion | null>;
  onDraw: (renderer: WebGLRenderer) => void;
}) {
  const mesh = useRef<InstancedMesh>(null!);
  const material = useRef<ShaderMaterial>(null!);
  const uniforms = useMemo(
    () => ({
      uView: { value: new Matrix3().set(...blockView) },
      uCenter: { value: new Vector2() },
      uScale: { value: new Vector2() },
      uSplit: { value: 0 },
    }),
    [],
  );

  useLayoutEffect(() => {
    const blocks = mesh.current;
    // Keep the offset attached until Fiber disposes the geometry and its buffers.
    blocks.geometry.setAttribute(
      "aOffset",
      new InstancedBufferAttribute(offsets, 3),
    );
    const matrix = new Matrix4();
    taskBlocks.forEach(({ x, y, width, height, depth }, index) => {
      matrix.makeScale(width, height, depth).setPosition(x, y, 0);
      blocks.setMatrixAt(index, matrix);
    });
    blocks.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ size: { width, height } }) => {
    const state = motion.current?.state;
    mesh.current.visible = !!state?.blocksVisible;
    if (!state?.blocksVisible) return;
    const { x, y, scale } = state.blocks;
    const { uniforms } = material.current;
    uniforms.uCenter.value.set(
      (2 * x) / width - 1,
      1 - (2 * (y - state.scrollY)) / height,
    );
    uniforms.uScale.value.set((2 * scale) / width, (2 * scale) / height);
    uniforms.uSplit.value = state.split;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, taskBlocks.length]}
      visible={false}
      frustumCulled={false}
      onAfterRender={onDraw}
    >
      <boxGeometry />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={blockVertexShader}
        fragmentShader={blockFragmentShader}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
