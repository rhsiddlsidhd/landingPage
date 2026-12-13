---
status: accepted
date: 2026-12-13
---

# 지표는 Vercel Analytics Hobby 플랜으로, 주 지표만 측정한다

## Context and Problem Statement

주 지표는 비교 완료율이다. 보조 지표는 공유 클릭률, 섹션별 도달률, "바로 비교하기" 클릭률, 실사용자 CWV다. 분석 도구는 Vercel Web Analytics와 Speed Insights로 정했다. 2026-12-13에 공식 문서를 확인한 결과는 다음과 같다.

- 커스텀 이벤트는 Pro와 Enterprise 플랜에서만 쓸 수 있다("Custom Events are available on Enterprise and Pro plans").
- Hobby의 Web Analytics는 월 50,000 이벤트를 팀 전체가 공유하고, 보고 기간은 1개월이다.
- Hobby의 Speed Insights는 Real Experience Score(RES)만 제공한다. LCP, INP, CLS 각각을 보려면 Pro에 Speed Insights Plus($10/월)가 필요하다.
- Hobby는 개인 또는 비상업적 용도로만 쓸 수 있다. 개인 포트폴리오는 여기에 해당하는 것으로 보이지만, 명시적인 문구는 없다.

어떤 플랜으로 어떤 지표를 수집할 것인가?

## Considered Options

- Hobby + 지표 축소
- Pro 플랜
- Vercel 밖의 다른 분석 도구

## Decision Outcome

Chosen option: "Hobby + 지표 축소".

- `<Analytics />`(`@vercel/analytics/next`)와 `<SpeedInsights />`를 layout에 넣는다.
- 비교 완료율은 비교 결과를 전용 경로(예: `/compare/result`)로 보여 주고, 그 페이지뷰 비율로 계산한다.
- 공유 클릭률, 섹션별 도달률, "바로 비교하기" 클릭률, 실사용자 개별 CWV는 범위에서 뺀다.
- 성능 기준(LCP, INP, CLS 각각)은 Lighthouse CI와 실기기 테스트로 검증한다(ADR-0011).

### Consequences

- Good, because 비용이 들지 않는다.
- Good, because 주 지표는 계속 측정할 수 있다.
- Bad, because 보조 지표를 볼 수 없어, 어느 섹션에서 이탈하는지 알 수 없다.
- Bad, because 실사용자의 개별 CWV를 볼 수 없다.
- Bad, because 비교 결과에 전용 경로가 생겨 라우팅 설계에 영향을 준다.

### Confirmation

App Router에서 전용 경로로 이동할 때 페이지뷰가 기록되는지, 구현 초기에 확인한다. query나 hash만 바뀌는 방식은 기록되지 않을 수 있으므로 경로 기반으로 만든다.

## More Information

- <https://vercel.com/docs/analytics/custom-events>
- <https://vercel.com/docs/analytics/limits-and-pricing>
- <https://vercel.com/docs/speed-insights/limits-and-pricing>
- <https://vercel.com/legal/terms>
