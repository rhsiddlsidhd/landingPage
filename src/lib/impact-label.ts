// ADR-0026: 요약과 업무 블록에 같은 점수 경계를 적용한다.
export const MODERATE_IMPACT_MIN = 0.4;
export const HIGH_IMPACT_MIN = 0.5;
export const VERY_HIGH_IMPACT_MIN = 0.6;

export const SUMMARY_BASIS_NOTE = "평균 점수 기준";
export const TASK_BLOCK_FOOTNOTE = "표시용 구간, ILO 정의 아님";

export const IMPACT_LABELS = [
  "영향도 낮음",
  "영향도 보통",
  "영향도 높음",
  "영향도 매우 높음",
] as const;

export type ImpactLabel = (typeof IMPACT_LABELS)[number];

export function formatImpact(v: number): string {
  return (Math.floor(v * 100 + 1e-9) / 100).toFixed(2);
}

// summaryImpact는 원본 mean_score_2025를 그대로 넘긴다. 코드에서 평균을 내면 경계에서 부동소수 오차가 생긴다.
export function getImpactLabel(score: number): {
  level: 1 | 2 | 3 | 4;
  label: ImpactLabel;
} {
  if (!Number.isFinite(score) || score < 0 || score > 1) {
    throw new RangeError(
      "Impact score must be a finite number between 0 and 1.",
    );
  }

  if (score < MODERATE_IMPACT_MIN) return { level: 1, label: IMPACT_LABELS[0] };
  if (score < HIGH_IMPACT_MIN) return { level: 2, label: IMPACT_LABELS[1] };
  if (score < VERY_HIGH_IMPACT_MIN)
    return { level: 3, label: IMPACT_LABELS[2] };
  return { level: 4, label: IMPACT_LABELS[3] };
}
