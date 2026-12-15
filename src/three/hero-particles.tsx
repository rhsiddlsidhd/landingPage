import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  Vector2,
  type Blending,
  type BufferGeometry,
  type ColorRepresentation,
  type ShaderMaterial,
} from "three";
import {
  getHeroIconMorph,
  getScatterProgress,
  HERO_CYCLE_SECONDS,
} from "./hero-particle-motion";
import {
  particleFragmentShader,
  particleVertexShader,
} from "./shaders/hero-particles";
import type { SceneTier } from "./tier-config";

const TAU = Math.PI * 2;
const CTA_GAP = 24;
const MIN_MOBILE_RADIUS = 24;

export function HeroParticles({
  iconPositions,
  particleCount,
  tier,
  blending = AdditiveBlending,
  color = "#c6ff00",
}: {
  iconPositions: readonly Float32Array[];
  particleCount: number;
  tier: SceneTier;
  blending?: Blending;
  color?: ColorRepresentation;
}) {
  const geometry = useRef<BufferGeometry>(null!);
  const material = useRef<ShaderMaterial>(null!);
  const drawnTier = useRef<SceneTier | null>(null);
  const fromIcon = useRef(0);
  const elapsed = useRef(0);
  const sectionHeights = useRef({ hero: 0, threat: 0 });
  const { width, height } = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const canvas = useThree((state) => state.gl.domElement);
  const fieldCount = Math.ceil(particleCount * 0.1);

  const shapes = useMemo(
    () => iconPositions.map((positions) => new BufferAttribute(positions, 2)),
    [iconPositions],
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
      uColor: { value: new Color() },
      uCenter: { value: new Vector2() },
      uScale: { value: new Vector2() },
      uPointSize: { value: 1 },
      uOpacity: { value: 0 },
      uMorph: { value: 0 },
      uScatter: { value: 0 },
      uDriftPhase: { value: 0 },
      uFieldCount: { value: 0 },
    }),
    [],
  );

  useLayoutEffect(() => {
    material.current.uniforms.uColor.value.set(color);
  }, [color]);

  useLayoutEffect(() => {
    const particleGeometry = geometry.current;
    const { from, to } = getHeroIconMorph(elapsed.current);
    particleGeometry.setAttribute("position", shapes[from]);
    particleGeometry.setAttribute("aTarget", shapes[to]);
    particleGeometry.setAttribute("aSeed", seeds);
    fromIcon.current = from;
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
    const content = hero?.querySelector("[data-hero-content]");
    const cta = content?.querySelector('a[href="#compare"]');
    if (!hero || !threat || !content || !cta || !width || !height) return;

    const wrapper = canvas.closest<HTMLElement>("[data-hero-canvas]");
    const { uniforms } = material.current;
    const wide = width >= 768;
    const baseRadius = Math.min(width * 0.24, height * 0.17, 150);
    const pointSize = Math.min(2.2, Math.max(1.5, height / 400));
    const pointRadius = Math.ceil(pointSize / 2);
    const centerX = wide ? (width >= 1280 ? 0.83 : 0.8) : 0.5;
    const measure = () => {
      const heroBounds = hero.getBoundingClientRect();
      sectionHeights.current = {
        hero: heroBounds.height,
        threat: threat.getBoundingClientRect().height,
      };
      let radius = baseRadius;
      let centerY = height * (width >= 1280 ? 0.56 : 0.74);
      let opacity = 0.48;
      if (!wide) {
        // The fixed canvas starts at viewport y=0. Measure the hero at scroll y=0.
        const top =
          cta.getBoundingClientRect().bottom + window.scrollY + CTA_GAP;
        const bottom = Math.min(height, heroBounds.bottom + window.scrollY);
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
      if (wrapper) {
        wrapper.dataset.heroCloudTop = String(centerY - radius - pointRadius);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    observer.observe(threat);
    observer.observe(content);
    return () => {
      observer.disconnect();
      if (wrapper) delete wrapper.dataset.heroCloudTop;
    };
  }, [canvas, dpr, height, width]);

  useFrame((_, delta) => {
    const { uniforms } = material.current;
    const scrollY = window.scrollY;
    const { hero, threat } = sectionHeights.current;
    const scatter = getScatterProgress(scrollY, hero, threat);
    const frameSeconds = Math.min(delta, 0.1);
    uniforms.uScatter.value = scatter;
    uniforms.uFieldCount.value = fieldCount;
    const drawCount = scatter === 1 ? fieldCount : particleCount;
    if (geometry.current.drawRange.count !== drawCount) {
      geometry.current.setDrawRange(0, drawCount);
    }
    if (scatter > 0) {
      uniforms.uDriftPhase.value =
        (uniforms.uDriftPhase.value + frameSeconds * 0.35) % TAU;
    }
    if (scatter === 1 || scrollY >= hero) return;

    elapsed.current = (elapsed.current + frameSeconds) % HERO_CYCLE_SECONDS;
    const { from, to, morph } = getHeroIconMorph(elapsed.current);
    if (from !== fromIcon.current) {
      // Two vertex inputs per draw. Three caches each shape's static GPU buffer.
      geometry.current.setAttribute("position", shapes[from]);
      geometry.current.setAttribute("aTarget", shapes[to]);
      fromIcon.current = from;
    }
    uniforms.uMorph.value = morph;
  });

  return (
    <points
      frustumCulled={false}
      onAfterRender={(renderer) => {
        if (drawnTier.current === tier || renderer.info.render.points === 0) {
          return;
        }
        // Expose the quality tier once its points have been drawn.
        renderer.domElement.dataset.sceneTier = String(tier);
        drawnTier.current = tier;
      }}
    >
      <bufferGeometry
        ref={geometry}
        drawRange={{ start: 0, count: particleCount }}
      />
      <shaderMaterial
        ref={material}
        uniforms={initialUniforms}
        vertexShader={particleVertexShader}
        fragmentShader={particleFragmentShader}
        blending={blending}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}
