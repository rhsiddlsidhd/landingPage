import { CompareLazy } from "@/features/compare/compare-lazy";

export function CompareSection() {
  return (
    <section
      id="compare"
      aria-labelledby="compare-heading"
      tabIndex={-1}
      className="min-h-svh bg-paper px-6 py-12 text-light-primary focus:outline-none"
    >
      <div className="section-reveal mx-auto max-w-[40rem]">
        <h2 id="compare-heading" className="text-3xl font-bold break-keep">
          관심 직업 3개, 나란히 놓고 보자.
        </h2>
        <p className="mt-3 text-base text-light-secondary">
          2~3개를 고르면 업무 블록별 AI 영향도를 비교해 줘요.
        </p>
        <CompareLazy />
      </div>
    </section>
  );
}
