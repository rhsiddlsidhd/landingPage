---
status: accepted
date: 2026-12-13
---

# 성능은 실기기와 Lighthouse CI로 검증한다

## Context and Problem Statement

성능이 1순위다. 출시 전에, 그리고 변경할 때마다 성능 기준을 어떻게 지킬 것인가?

## Decision Outcome

- **실기기:** 저사양 Android와 iPhone 각 1대에서 확인한다. 브라우저는 Chrome, Samsung Internet, Safari다.
- **Lighthouse CI:** PR마다 돌린다. 모바일 Performance가 90점 미만이거나 번들 예산을 넘으면 실패로 처리한다.
- **A/B 테스트:** 출시할 때는 실행하지 않는다. 가설만 남기고 방문자가 쌓이면 실행한다.
  - 가설 1: Hero 질문형("네가 꿈꾸는 직업, 10년 뒤에도 있을까?") vs 행동형("AI 시대, 관심 직업 3개를 3분 만에 비교해 봐."), 비교 완료율 기준
- **실사용자 지표:** Vercel Speed Insights의 Real Experience Score(RES)를 본다. Hobby 플랜은 개별 CWV를 제공하지 않으므로, 개별 지표 검증은 Lighthouse CI와 실기기 테스트가 맡는다(ADR-0013).

### Consequences

- Good, because 성능이 나빠지는 변경을 merge 전에 막는다.
- Bad, because 번들 예산 수치를 구현 초기에 정해야 한다.
