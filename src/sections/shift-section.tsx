import { CompareCta } from "@/components/ui/compare-cta";
import { SceneFallback } from "@/three/scene-fallback-lazy";

export function ShiftSection() {
  return (
    <section
      id="shift"
      aria-labelledby="shift-heading"
      className="relative min-h-svh bg-paper px-6 py-12 text-light-primary"
    >
      <SceneFallback section="shift" />
      <div className="relative z-20 mx-auto max-w-[40rem]">
        <div data-shift-content className="w-fit">
          <h2
            id="shift-heading"
            className="section-reveal text-3xl font-bold break-keep"
          >
            AI와 함께 커지는 일도 있다
          </h2>
          {/* Inside data-shift-content so the 3D puzzle is placed below it. */}
          <div className="mt-6">
            <CompareCta tone="light">네 직업은 어느 쪽일까?</CompareCta>
          </div>
        </div>
      </div>
    </section>
  );
}
