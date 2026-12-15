import {
  HERO_QUESTION_HEAD,
  HERO_QUESTION_TAIL,
  HERO_YEARS,
} from "@/lib/hero-question";
import { SceneFallback } from "@/three/scene-fallback-lazy";

export function HeroSection() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[calc(100svh-var(--site-header-height))] items-center bg-ink px-6 py-12 text-dark-primary"
    >
      <SceneFallback section="hero" />
      <div
        data-hero-content
        className="relative z-20 mx-auto w-full max-w-[40rem]"
      >
        <h1
          id="hero-heading"
          className="text-4xl font-bold break-keep sm:text-6xl"
        >
          {HERO_QUESTION_HEAD}{" "}
          <span className="font-mono tabular-nums">{HERO_YEARS}</span>
          {HERO_QUESTION_TAIL}
        </h1>
        <a
          href="#compare"
          className="mt-6 inline-flex min-h-[44px] items-center rounded-full border border-lime px-5 py-2 font-semibold text-lime underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:underline active:decoration-2"
        >
          바로 비교하기
        </a>
      </div>
    </section>
  );
}
