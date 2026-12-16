import { CompareCta } from "@/components/ui/compare-cta";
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
        <p className="mt-4 text-lg break-keep text-dark-secondary">
          관심 직업 3개, 3분 만에 AI 영향도를 비교해 봐.
        </p>
        <div className="mt-6">
          <CompareCta tone="dark">바로 비교하기</CompareCta>
        </div>
        <p className="mt-8 text-base text-dark-secondary">
          먼저 데이터부터 볼래? 아래로 <span aria-hidden="true">↓</span>
        </p>
      </div>
    </section>
  );
}
