import { CompareLazy } from "@/features/compare/compare-lazy";

export function CompareSection() {
  return (
    <section
      id="compare"
      aria-labelledby="compare-heading"
      className="min-h-svh bg-paper px-6 py-12 text-light-primary"
    >
      <div className="section-reveal mx-auto max-w-[40rem]">
        <h2 id="compare-heading" className="text-3xl font-bold break-keep">
          그럼 네 진로는?
        </h2>
        <CompareLazy />
      </div>
    </section>
  );
}
