import { useFrame, useThree } from "@react-three/fiber";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  NormalBlending,
  Sphere,
  Vector2,
  type BufferGeometry,
  type ShaderMaterial,
  type WebGLRenderer,
} from "three";
import { getPuzzlePlacement } from "./hero-particle-motion";
import type { SceneMotion } from "./scene-motion";
import { observeSceneResize } from "./scene-resize";
import {
  particleFragmentShader,
  particleVertexShader,
} from "./shaders/hero-particles";

const CONTENT_GAP = 24;
const MIN_MOBILE_RADIUS = 24;

export function HeroParticles({
  iconPositions,
  motion,
  particleCount,
  onDraw,
}: {
  iconPositions: readonly Float32Array[];
  motion: RefObject<SceneMotion | null>;
  particleCount: number;
  onDraw: (renderer: WebGLRenderer) => void;
}) {
  const geometry = useRef<BufferGeometry>(null!);
  const material = useRef<ShaderMaterial>(null!);
  const fromIcon = useRef(0);
  const targetIcon = useRef(1);
  const shiftLayout = useRef<{
    top: number;
    bottom: number;
    puzzleY: number;
  } | null>(null);
  const { width, height } = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const fieldCount = Math.ceil(particleCount * 0.1);

  // Tiers only decline. Keep the original buffers and shrink the draw range.
  const [capacity] = useState(particleCount);
  const shapes = useMemo(
    () =>
      iconPositions.map(
        (positions) =>
          new BufferAttribute(positions.subarray(0, capacity * 2), 2),
      ),
    [capacity, iconPositions],
  );
  const seeds = useMemo(() => {
    const values = new Float32Array(shapes[0].count * 3);
    let state = 41;
    function random() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 2 ** 32;
    }
    for (let i = 0; i < values.length; i += 3) {
      values[i] = random() * 2 - 1;
      values[i + 1] = random() * 2 - 1;
      values[i + 2] = random(); // Morph delay and drift phase
      random(); // Preserve the existing position and phase sequence.
    }
    return new BufferAttribute(values, 3);
  }, [shapes]);
  const initialUniforms = useMemo(
    () => ({
      uDarkColor: { value: new Color("#c6ff00") },
      uLightColor: { value: new Color("#527a00") },
      uLightBoundary: { value: 0 },
      uCenter: { value: new Vector2() },
      uScale: { value: new Vector2() },
      uPuzzleCenter: { value: new Vector2() },
      uPuzzleScale: { value: new Vector2() },
      uPointSize: { value: 1 },
      uOpacity: { value: 0 },
      uMorph: { value: 0 },
      uScatter: { value: 0 },
      uGather: { value: 0 },
      uDriftPhase: { value: 0 },
      uFieldCount: { value: 0 },
    }),
    [],
  );

  useLayoutEffect(() => {
    const particleGeometry = geometry.current;
    // Three still computes a sphere for sorting with frustum culling off.
    // The icon coordinates are in [-1, 1]² and the shader places the points.
    particleGeometry.boundingSphere = new Sphere(undefined, Math.SQRT2);
    particleGeometry.setAttribute("position", shapes[0]);
    particleGeometry.setAttribute("aTarget", shapes[1]);
    particleGeometry.setAttribute("aSeed", seeds);
    fromIcon.current = 0;
    targetIcon.current = 1;
    return () => {
      // Disposal releases attached attributes, including cached morph shapes.
      shapes.forEach((shape, index) => {
        particleGeometry.setAttribute(`shape${index}`, shape);
      });
      particleGeometry.dispose();
      shapes.forEach((_, index) =>
        particleGeometry.deleteAttribute(`shape${index}`),
      );
    };
  }, [seeds, shapes]);

  useLayoutEffect(() => {
    const hero = document.getElementById("hero");
    const threat = document.getElementById("threat");
    const shift = document.getElementById("shift");
    const shiftContent = shift?.querySelector("[data-shift-content]");
    const content = hero?.querySelector("[data-hero-content]");
    if (
      !hero ||
      !threat ||
      !content ||
      !shift ||
      !shiftContent ||
      !width ||
      !height
    )
      return;

    const shiftStage = shift.querySelector("[data-scene-stage]");
    const wrapper = canvas.closest<HTMLElement>("[data-hero-canvas]");
    const { uniforms } = material.current;
    const wide = width >= 768;
    const baseRadius = Math.min(width * 0.24, height * 0.17, 150);
    const pointSize = Math.min(2.2, Math.max(1.5, height / 400));
    const pointRadius = Math.ceil(pointSize / 2);
    const centerX = wide ? (width >= 1280 ? 0.83 : 0.8) : 0.5;
    const measure = () => {
      const scrollY = window.scrollY;
      const heroBounds = hero.getBoundingClientRect();
      let radius = baseRadius;
      let centerY = height * (width >= 1280 ? 0.56 : 0.74);
      let opacity = 0.48;
      if (!wide) {
        // The fixed canvas starts at viewport y=0. Measure the hero at scroll y=0.
        // Start below all hero copy, including the scroll hint under the CTA.
        const top =
          content.getBoundingClientRect().bottom + scrollY + CONTENT_GAP;
        const bottom = Math.min(height, heroBounds.bottom + scrollY);
        const maxRadius = (bottom - top) / 2 - pointRadius;
        const minRadius = Math.min(baseRadius, MIN_MOBILE_RADIUS);
        radius = Math.min(baseRadius, Math.max(minRadius, maxRadius));
        const fits = maxRadius >= minRadius;
        centerY = fits ? (top + bottom) / 2 : bottom - radius - pointRadius;
        opacity = fits ? 0.4 : 0.12;
      }
      uniforms.uCenter.value.set(centerX * 2 - 1, 1 - (2 * centerY) / height);
      uniforms.uScale.value.set((2 * radius) / width, (2 * radius) / height);
      uniforms.uPointSize.value = pointSize * dpr;
      uniforms.uOpacity.value = opacity;

      const shiftBounds = shift.getBoundingClientRect();
      const textBounds = shiftContent.getBoundingClientRect();
      const stageBounds = shiftStage?.getBoundingClientRect();
      const shiftTop = shiftBounds.top + scrollY;
      const shiftBottom = shiftBounds.bottom + scrollY;
      const puzzle = getPuzzlePlacement({
        width,
        shiftTop,
        shiftBottom,
        textRight: textBounds.right,
        textBottom: textBounds.bottom + scrollY,
        baseRadius,
        pointRadius,
        stage: stageBounds && {
          left: stageBounds.left,
          right: stageBounds.right,
          top: stageBounds.top + scrollY,
          bottom: stageBounds.bottom + scrollY,
        },
      });
      shiftLayout.current = {
        top: shiftTop,
        bottom: shiftBottom,
        puzzleY: puzzle.y,
      };
      uniforms.uPuzzleCenter.value.x = (2 * puzzle.x) / width - 1;
      uniforms.uPuzzleScale.value.set(
        (2 * puzzle.radius) / width,
        (2 * puzzle.radius) / height,
      );
      if (wrapper) {
        wrapper.dataset.heroCloudTop = String(centerY - radius - pointRadius);
      }
      invalidate();
    };
    const observer = observeSceneResize(
      measure,
      hero,
      threat,
      content,
      shift,
      shiftContent,
      shiftStage,
    );
    measure();
    return () => {
      observer.disconnect();
      if (wrapper) delete wrapper.dataset.heroCloudTop;
    };
  }, [canvas, dpr, height, invalidate, width]);

  useFrame(() => {
    const layout = shiftLayout.current;
    if (!motion.current || !layout) return;
    const { scatter, gather, scrollY, from, to, morph, drift } =
      motion.current.state;
    const shader = material.current;
    const { uniforms } = shader;
    const shiftTop = layout.top - scrollY;
    const shiftPassed = scrollY >= layout.bottom;
    const lightVisible = shiftTop < height && !shiftPassed;
    const blending = lightVisible ? NormalBlending : AdditiveBlending;
    if (shader.blending !== blending) shader.blending = blending;
    // gl_FragCoord counts framebuffer pixels from the bottom of the canvas.
    uniforms.uLightBoundary.value = canvas.height - shiftTop * dpr;
    uniforms.uPuzzleCenter.value.y =
      1 - (2 * (layout.puzzleY - scrollY)) / height;
    uniforms.uScatter.value = scatter;
    uniforms.uGather.value = gather;
    uniforms.uDriftPhase.value = drift;
    uniforms.uFieldCount.value = fieldCount;
    const drawCount = shiftPassed
      ? 0
      : scatter === 1 && gather === 0
        ? fieldCount
        : particleCount;
    if (geometry.current.drawRange.count !== drawCount) {
      geometry.current.setDrawRange(0, drawCount);
    }
    if (from !== fromIcon.current) {
      geometry.current.setAttribute("position", shapes[from]);
      fromIcon.current = from;
    }
    // The icon target is unused once the particles start gathering.
    const target = gather > 0 ? shapes.length - 1 : to;
    if (target !== targetIcon.current) {
      geometry.current.setAttribute("aTarget", shapes[target]);
      targetIcon.current = target;
    }
    uniforms.uMorph.value = morph;
  });

  return (
    <points frustumCulled={false} onAfterRender={onDraw}>
      <bufferGeometry
        ref={geometry}
        drawRange={{ start: 0, count: particleCount }}
      />
      <shaderMaterial
        ref={material}
        uniforms={initialUniforms}
        vertexShader={particleVertexShader}
        fragmentShader={particleFragmentShader}
        blending={AdditiveBlending}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}
