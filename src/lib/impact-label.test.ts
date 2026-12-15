import assert from "node:assert/strict";
import { test } from "node:test";

import {
  formatImpact,
  getImpactLabel,
  HIGH_IMPACT_MIN,
  MODERATE_IMPACT_MIN,
  SUMMARY_BASIS_NOTE,
  TASK_BLOCK_FOOTNOTE,
  VERY_HIGH_IMPACT_MIN,
} from "./impact-label.ts";

for (const [score, formatted] of [
  [0.596, "0.59"],
  [0.5799999999999, "0.58"],
  [0.4999, "0.49"],
  [0.6, "0.60"],
] as const) {
  test(`formatImpact displays ${score} as ${formatted}`, () => {
    assert.equal(formatImpact(score), formatted);
  });
}

for (const [score, level, label] of [
  [0, 1, "영향도 낮음"],
  [0.3999, 1, "영향도 낮음"],
  [0.4, 2, "영향도 보통"],
  [0.4999, 2, "영향도 보통"],
  [0.5, 3, "영향도 높음"],
  [0.5999, 3, "영향도 높음"],
  [0.6, 4, "영향도 매우 높음"],
  [1, 4, "영향도 매우 높음"],
] as const) {
  test(`getImpactLabel returns level ${level} at ${score}`, () => {
    assert.deepEqual(getImpactLabel(score), { level, label });
    assert.doesNotMatch(getImpactLabel(score).label, /위험|대체|확률/);
  });
}

for (const score of [-0.1, 1.1, NaN, Infinity, -Infinity]) {
  test(`getImpactLabel rejects ${score}`, () => {
    assert.throws(() => getImpactLabel(score), RangeError);
  });
}

test("impact labels expose the ADR-0026 boundaries and notes", () => {
  assert.deepEqual(
    [MODERATE_IMPACT_MIN, HIGH_IMPACT_MIN, VERY_HIGH_IMPACT_MIN],
    [0.4, 0.5, 0.6],
  );
  assert.equal(SUMMARY_BASIS_NOTE, "평균 점수 기준");
  assert.equal(TASK_BLOCK_FOOTNOTE, "표시용 구간, ILO 정의 아님");
});
