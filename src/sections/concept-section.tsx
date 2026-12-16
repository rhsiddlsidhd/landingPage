import { SceneFallback } from "@/three/scene-fallback-lazy";

export function ConceptSection() {
  return (
    <section
      id="concept"
      aria-labelledby="concept-heading"
      className="relative min-h-svh bg-paper px-6 py-12 text-light-primary"
    >
      <div className="relative z-20 mx-auto max-w-[40rem] md:grid md:max-w-6xl md:grid-cols-[minmax(0,40rem)_minmax(12rem,1fr)] md:gap-x-6">
        <div
          data-concept-content
          className="max-w-[40rem] self-start text-base leading-relaxed break-keep"
        >
          <h2
            id="concept-heading"
            className="section-reveal text-3xl font-bold break-keep"
          >
            직업은 하나의 덩어리가 아니야.
          </h2>
          <p className="mt-4">
            직업은 여러 업무 블록으로 이뤄져 있어요. 간호사라면 환자와 가족의
            질문에 답하기, 간호 계획 세우기, 상처 처치 같은 업무가 함께 있죠.
            AI는 직업을 통째로 가져가지 않아요. 업무 블록마다 영향을 받는 정도가
            달라요.
          </p>
          <h3 className="mt-8 text-xl font-bold">읽는 법</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-light-secondary">
            <li>블록마다 AI 영향도가 0~1 사이 숫자로 표시돼요.</li>
            <li>
              숫자가 높을수록 지금 생성형 AI가 그 업무를 할 수 있는 정도가 커요.
            </li>
            <li>
              영향도가 높을수록 일하는 방식이 바뀔 여지가 커요. 다만 실제로
              바뀔지는 비용, 규제, 회사 결정에 따라 달라요.
            </li>
          </ul>
          <p className="mt-8 text-xl font-semibold">
            이제 네 직업을 블록으로 쪼개 볼 차례야.
          </p>
        </div>
        <div
          data-scene-stage
          aria-hidden="true"
          className="relative h-48 md:h-auto md:min-h-64"
        >
          <SceneFallback section="concept" />
        </div>
      </div>
    </section>
  );
}
