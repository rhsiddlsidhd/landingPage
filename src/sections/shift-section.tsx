import { CompareCta } from "@/components/ui/compare-cta";
import { StatCard } from "@/components/ui/stat-card";
import { SceneFallback } from "@/three/scene-fallback-lazy";
import { shiftStats } from "./section-stats";

export function ShiftSection() {
  return (
    <section
      id="shift"
      aria-labelledby="shift-heading"
      className="relative min-h-svh bg-paper px-6 py-12 text-light-primary"
    >
      <div className="relative z-20 mx-auto max-w-[40rem] md:max-w-6xl">
        <div className="md:grid md:grid-cols-[minmax(0,40rem)_minmax(12rem,1fr)] md:gap-x-6">
          <div data-shift-content className="max-w-[40rem] self-start">
            <h2
              id="shift-heading"
              className="section-reveal text-3xl font-bold break-keep"
            >
              사라지는 일보다, 바뀌는 일이 더 많아.
            </h2>
            <p className="mt-4 text-base leading-relaxed break-keep">
              지금 기술로 업무 전부가 자동화되는 직업은 거의 없어요. 직업은 여러
              업무의 묶음이라, 일부 업무가 바뀌어도 사람이 해야 할 일이 남아요.
              다만 그 직업의 일자리 수가 그대로 유지된다는 뜻은 아니에요. 같은
              일을 더 적은 사람이 하게 될 수도 있거든요.
            </p>
            <p className="mt-3 text-base text-light-secondary">
              <cite className="not-italic">
                Gmyrek 외(2025), ILO Working Paper 140, p.44
              </cite>
            </p>
          </div>
          <div
            data-scene-stage
            aria-hidden="true"
            className="relative h-40 md:h-auto md:min-h-64"
          >
            <SceneFallback section="shift" />
          </div>
        </div>
        <ul role="list" className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {shiftStats.map((stat) => (
            <StatCard key={stat.id} {...stat} tone="light" />
          ))}
        </ul>
        <div className="mt-8">
          <CompareCta tone="light">네 직업은 어느 쪽일까?</CompareCta>
        </div>
      </div>
    </section>
  );
}
