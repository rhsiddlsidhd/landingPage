---
status: accepted
date: 2026-12-13
---

# 3D 장면과 비교 도구는 화면에 가까워질 때 불러온다

## Context and Problem Statement

3D 장면(R3F)과 비교 도구는 크다. 페이지를 열자마자 받으면 LCP와 INP가 나빠진다. Next.js의 `dynamic()`은 렌더링되는 순간 chunk를 받고, viewport 기준으로 불러오는 내장 기능은 없다(ADR-0001). 어떻게 늦게 불러올 것인가?

## Decision Outcome

`IntersectionObserver`로 요소가 화면에 가까워졌는지 감지하고, 그때 `next/dynamic` 컴포넌트를 조건부로 렌더링한다.

- 비교 도구: 섹션이 화면에 가까워질 때(`rootMargin`으로 미리 거리를 둔다) 불러온다.
- 3D 장면: Hero 헤드라인(LCP 대상)이 그려진 뒤에 불러온다.

### Consequences

- Good, because 첫 번들에서 3D와 비교 도구 코드가 빠진다.
- Bad, because 보이기 전까지 그 부분의 HTML이 없다. CLS를 막도록 placeholder의 높이를 고정해야 한다.
- Bad, because `ssr: false`는 Server Component에서 쓸 수 없으므로, 이 로직은 Client Component 안에 둔다.
