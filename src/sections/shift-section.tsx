import { SceneFallback } from "@/three/scene-fallback-lazy";

export function ShiftSection() {
  return (
    <section
      id="shift"
      aria-labelledby="shift-heading"
      className="relative min-h-svh bg-paper px-6 py-12 text-light-primary"
    >
      <SceneFallback section="shift" />
      <div className="section-reveal relative z-20 mx-auto max-w-[40rem]">
        <h2 id="shift-heading" className="text-3xl font-bold break-keep">
          AI와 함께 커지는 일도 있다
        </h2>
      </div>
    </section>
  );
}
