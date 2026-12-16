import { SceneFallback } from "@/three/scene-fallback-lazy";

export function ConceptSection() {
  return (
    <section
      id="concept"
      aria-labelledby="concept-heading"
      className="relative min-h-svh bg-paper px-6 py-12 text-light-primary"
    >
      <SceneFallback section="concept" />
      <div className="relative z-20 mx-auto max-w-[40rem]">
        <div data-concept-content className="w-fit">
          <h2
            id="concept-heading"
            className="section-reveal text-3xl font-bold break-keep"
          >
            직업은 업무의 묶음이다
          </h2>
        </div>
      </div>
    </section>
  );
}
