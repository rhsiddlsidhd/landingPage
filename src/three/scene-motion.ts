import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createFrameSampler } from "./frame-sampler";
import {
  easeHeroMorph,
  getGatherRange,
  getHeroMorphStep,
  HERO_ICON_COUNT,
  HERO_MORPH_SECONDS,
} from "./hero-particle-motion";
import { observeSceneResize } from "./scene-resize";
import { getBlockPlacement, getSplitRange } from "./task-block-layout";
import type { SceneTier } from "./tier-config";

gsap.registerPlugin(ScrollTrigger);

export type SceneMotion = ReturnType<typeof createSceneMotion>;

export function createSceneMotion({
  invalidate,
  hero,
  threat,
  shift,
  concept,
  onDecline,
  onFallback,
  tier,
}: {
  invalidate: () => void;
  hero: HTMLElement;
  threat: HTMLElement | null;
  shift: HTMLElement;
  concept: HTMLElement;
  onDecline: () => void;
  onFallback: () => void;
  tier: SceneTier;
}) {
  const conceptContent = concept.querySelector("[data-concept-content]");
  const conceptStage = concept.querySelector("[data-scene-stage]");
  if (!conceptContent) throw new Error("Missing concept content");

  const state = {
    scatter: 0,
    gather: 0,
    split: 0,
    blocksVisible: false,
    blocks: { x: 0, y: 0, scale: 0 },
    scrollY: 0,
    from: 0,
    to: 1,
    morph: 0,
    drift: 0,
  };
  const sampler = createFrameSampler();
  const cycle = gsap.timeline({ paused: true, repeat: -1 });
  // Non-timeline triggers refresh synchronously in create(), including onRefresh.
  let active = true;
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

  function sampleScroll() {
    lastScrollUpdate = performance.now();
    startSampling();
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

  function trackScroll(
    start: number | (() => number),
    end: () => number,
    sync: (trigger: ScrollTrigger) => void,
  ) {
    function update(trigger: ScrollTrigger) {
      state.scrollY = window.scrollY;
      sync(trigger);
      render();
    }

    return ScrollTrigger.create({
      start,
      end,
      scrub: true,
      onUpdate: (trigger) => {
        if (!active) return;
        sampleScroll();
        update(trigger);
      },
      onRefresh: (trigger) => {
        if (!active) return;
        // An individual refresh can leave progress stale until the next update.
        trigger.update();
        update(trigger);
      },
    });
  }

  const scatter = trackScroll(
    0,
    () => {
      heroHeight = hero.getBoundingClientRect().height;
      return heroHeight + (threat?.getBoundingClientRect().height ?? 0) * 0.5;
    },
    (trigger) => {
      state.scatter = trigger.progress;
      state.drift = trigger.progress * Math.PI * 2;
      cycle.paused(state.scatter === 1 || state.scrollY >= heroHeight);
      if (morphing && !cycle.paused()) startSampling();
    },
  );

  function progress({ start, end }: { start: number; end: number }) {
    if (end <= start) return state.scrollY >= end ? 1 : 0;
    return Math.max(0, Math.min(1, (state.scrollY - start) / (end - start)));
  }

  let gatherRange = { start: 0, end: 1 };
  let shiftBottom = 0;
  const gather = trackScroll(
    () => {
      const bounds = shift.getBoundingClientRect();
      const shiftTop = bounds.top + window.scrollY;
      const viewportHeight = window.innerHeight;
      shiftBottom = bounds.bottom + window.scrollY;
      gatherRange = getGatherRange(scatter.end, shiftTop, viewportHeight);
      return Math.floor(Math.min(scatter.end, shiftTop - viewportHeight));
    },
    // Keep rendering through the exit, including fractional section bounds.
    () => Math.ceil(Math.max(gatherRange.end, shiftBottom)),
    () => {
      state.gather = progress(gatherRange);
    },
  );

  let splitRange = { start: 0, end: 1 };
  let entry = 0;
  let exit = 0;
  const split = trackScroll(
    () => {
      const scrollY = window.scrollY;
      const bounds = concept.getBoundingClientRect();
      const text = conceptContent.getBoundingClientRect();
      const stage = conceptStage?.getBoundingClientRect();
      const top = bounds.top + scrollY;
      const viewport = window.innerHeight;
      entry = top - viewport;
      exit = bounds.bottom + scrollY;
      const placement = getBlockPlacement(
        {
          top,
          bottom: exit,
          textRight: text.right,
          textBottom: text.bottom + scrollY,
        },
        bounds.width,
        viewport,
        stage && {
          left: stage.left,
          right: stage.right,
          top: stage.top + scrollY,
          bottom: stage.bottom + scrollY,
        },
      );
      state.blocks = placement;
      splitRange = getSplitRange(
        top,
        viewport,
        document.documentElement.scrollHeight - viewport,
        placement.solidBottom,
      );
      return Math.floor(entry);
    },
    () => Math.ceil(exit),
    () => {
      state.blocksVisible = state.scrollY > entry && state.scrollY < exit;
      state.split = progress(splitRange);
    },
  );

  // Gather depends on the refreshed scatter end.
  const triggers = [scatter, gather, split];
  const content = hero.querySelector("[data-hero-content]");
  const shiftContent = shift.querySelector("[data-shift-content]");
  function observe() {
    return observeSceneResize(
      () => {
        if (active) triggers.forEach((trigger) => trigger.refresh());
      },
      hero,
      threat,
      shift,
      shiftContent,
      concept,
      conceptContent,
      conceptStage,
      content,
    );
  }
  let resize = observe();

  return {
    state,
    setActive(next: boolean) {
      if (disposed || next === active) return;
      active = next;
      if (active) {
        triggers.forEach((trigger) => trigger.enable(false));
        resize = observe();
      } else {
        resize.disconnect();
        triggers.forEach((trigger) => trigger.disable(false));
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
      triggers.forEach((trigger) => trigger.kill());
      cycle.kill();
      stopSampling();
      document.documentElement.style.removeProperty("scroll-behavior");
    },
  };
}
