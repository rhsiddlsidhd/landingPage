import { CompareCta } from "@/components/ui/compare-cta";

export function SourcesSection() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="min-h-svh bg-paper px-6 py-12 text-light-primary"
    >
      <div className="section-reveal mx-auto max-w-[40rem]">
        <h2 id="sources-heading" className="text-3xl font-bold break-keep">
          출처와 방법론
        </h2>
        <div className="mt-6">
          <CompareCta tone="light">다른 직업도 비교해 봐</CompareCta>
        </div>
      </div>
    </section>
  );
}
