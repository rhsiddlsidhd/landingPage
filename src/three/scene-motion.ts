import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createFrameSampler } from "./frame-sampler";
import {
  easeHeroMorph,
  getHeroMorphStep,
  HERO_ICON_COUNT,
  HERO_MORPH_SECONDS,
} from "./hero-particle-motion";
import type { SceneTier } from "./tier-config";

gsap.registerPlugin(ScrollTrigger);

export type SceneMotion = ReturnType<typeof createSceneMotion>;

export function createSceneMotion({
  invalidate,
  hero,
  threat,
  onDecline,
  onFallback,
  tier,
}: {
  invalidate: () => void;
  hero: HTMLElement;
  threat: HTMLElement | null;
  onDecline: () => void;
  onFallback: () => void;
  tier: SceneTier;
}) {
  const state = { scatter: 0, from: 0, to: 1, morph: 0, drift: 0 };
  const sampler = createFrameSampler();
  const cycle = gsap.timeline({ paused: true, repeat: -1 });
  let active = false;
  let disposed = false;
  let morphing = false;
  let sampling = false;
  let lastScrollUpdate = -Infinity;
  let heroHeight = 0;

  function stopSampling() {
    gsap.ticker.remove(sampleFrame);
    sampling = false;
    sampler.pause();
  }

  function sampleFrame() {
    // Use real time so GSAP's lag smoothing cannot hide a background-tab gap.
    const now = performance.now();
    if (!(morphing && !cycle.paused()) && now - lastScrollUpdate > 150) {
      stopSampling();
      return;
    }
    if (document.hidden) {
      sampler.pause();
      return;
    }
    if (sampler.sample(now)) {
      sampler.reset();
      if (tier === 1) onFallback();
      else onDecline();
    }
  }

  function startSampling() {
    if (!sampling) {
      sampling = true;
      gsap.ticker.add(sampleFrame);
    }
  }

  function render() {
    if (active) invalidate();
  }

  for (let from = 0; from < HERO_ICON_COUNT; from++) {
    const { to, start } = getHeroMorphStep(from);
    const tween = { morph: 0 };
    cycle.fromTo(
      tween,
      { morph: 0 },
      {
        morph: 1,
        duration: HERO_MORPH_SECONDS,
        ease: easeHeroMorph,
        immediateRender: false,
        onStart: () => {
          state.from = from;
          state.to = to;
          state.morph = 0;
          morphing = true;
          startSampling();
          render();
        },
        onUpdate: () => {
          // A fromTo tween can render its start value before onStart fires.
          if (!morphing || state.from !== from) return;
          state.morph = tween.morph;
          render();
        },
        onComplete: () => {
          morphing = false;
        },
      },
      start,
    );
  }

  function syncScroll(trigger: ScrollTrigger) {
    state.scatter = trigger.progress;
    state.drift = trigger.progress * Math.PI * 2;
    cycle.paused(state.scatter === 1 || window.scrollY >= heroHeight);
    if (morphing && !cycle.paused()) startSampling();
    render();
  }

  const scroll = ScrollTrigger.create({
    start: 0,
    end: () => {
      heroHeight = hero.getBoundingClientRect().height;
      return heroHeight + (threat?.getBoundingClientRect().height ?? 0) * 0.5;
    },
    scrub: true,
    onUpdate: (trigger) => {
      if (!active) return;
      lastScrollUpdate = performance.now();
      startSampling();
      syncScroll(trigger);
    },
    onRefresh: (trigger) => {
      if (!active) return;
      // An individual refresh can leave progress stale until the next update.
      trigger.update();
      syncScroll(trigger);
    },
  });
  scroll.disable(false);

  const resize = new ResizeObserver(() => scroll.refresh());
  const content = hero.querySelector("[data-hero-content]");

  return {
    state,
    setActive(next: boolean) {
      if (disposed || next === active) return;
      active = next;
      if (active) {
        scroll.enable(false);
        resize.observe(hero);
        if (threat) resize.observe(threat);
        if (content) resize.observe(content);
      } else {
        resize.disconnect();
        scroll.disable(false);
        cycle.pause();
        lastScrollUpdate = -Infinity;
        stopSampling();
      }
    },
    setTier(next: SceneTier) {
      if (disposed || next === tier) return;
      tier = next;
      sampler.reset();
      render();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      active = false;
      resize.disconnect();
      scroll.kill();
      cycle.kill();
      stopSampling();
      document.documentElement.style.removeProperty("scroll-behavior");
    },
  };
}
