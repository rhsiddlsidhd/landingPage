import { CountUp } from "@/components/ui/count-up";
import { StatCard } from "@/components/ui/stat-card";
import { threatStats } from "./section-stats";

export function ThreatSection() {
  return (
    <section
      id="threat"
      aria-labelledby="threat-heading"
      className="min-h-svh bg-ink px-6 py-12 text-dark-primary"
    >
      <div className="section-reveal relative z-20 mx-auto max-w-[40rem] md:max-w-6xl">
        <h2 id="threat-heading" className="text-3xl font-bold break-keep">
          불안, 소문일까 숫자일까? 직접 보자.
        </h2>
        <p className="mt-4 max-w-[40rem] text-base leading-relaxed break-keep text-dark-secondary">
          AI가 할 수 있는 일이 빠르게 늘고 있어요. 얼마나 넓은지 세 가지 숫자로
          볼게요.
        </p>
        <ul role="list" className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {threatStats.map((stat) => (
            <StatCard key={stat.id} {...stat} tone="dark" />
          ))}
        </ul>
        <p className="mt-8 text-xl font-semibold break-keep">
          그런데 숫자는 이쪽만 있는 게 아니야.
        </p>
      </div>
      <CountUp scope="#threat" />
    </section>
  );
}
