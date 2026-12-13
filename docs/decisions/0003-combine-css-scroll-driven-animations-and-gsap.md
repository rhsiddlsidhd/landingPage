---
status: accepted
date: 2026-12-13
---

# 스크롤 animation은 CSS scroll-driven animations와 GSAP를 함께 쓴다

## Context and Problem Statement

스크롤에 따라 요소가 등장하고, 숫자가 올라가고, 3D 파티클과 카메라가 움직인다. 60fps를 지키면서 이 animation들을 어떻게 만들 것인가?

## Considered Options

- CSS scroll-driven animations + GSAP ScrollTrigger
- GSAP만 사용
- CSS만 사용

## Decision Outcome

Chosen option: "CSS scroll-driven animations + GSAP ScrollTrigger".

- 단순한 등장 효과와 스크롤 진행 바는 CSS scroll-driven animations(`animation-timeline`)로 만든다.
- 3D 값(파티클 morph 진행률, 카메라 위치)을 움직이는 장면은 GSAP ScrollTrigger로 만든다.

### Consequences

- Good, because CSS scroll-driven animations는 메인 스레드 밖에서 돌아 가장 가볍다.
- Good, because GSAP는 CSS 속성이 아닌 JS 값(shader uniform, 카메라 위치)도 스크롤에 묶을 수 있다.
- Bad, because 두 방식을 함께 관리해야 한다.
- Bad, because GSAP 본체와 ScrollTrigger가 gzip 기준 약 40KB를 차지한다.

### Confirmation

2026-12-13에 지원 여부를 확인했다. Chrome/Edge 115, Safari 26.0, Samsung Internet 23, Firefox 159(2026-10-27)부터 기본 지원하며, MDN 기준 Baseline 2026 Newly available이다.

- 요소의 기본 상태는 "보임"이다. animation은 `@supports (animation-timeline: scroll())`와 `prefers-reduced-motion: no-preference`가 둘 다 맞을 때만 켠다.
- animation 대상은 `opacity`, `transform`/`translate`로 한정한다.
- Safari는 타임라인이 많으면 스크롤이 버벅인다는 보고가 있어, 스크롤 animation을 쓰는 요소 수를 적게 유지한다.
- Safari 26.4의 `translate` 키프레임 회귀와 26.5 이전의 `view()` 진행도 버그 보고가 있다(버그 페이지는 직접 확인하지 않음). iOS 26.0~26.4 실기기에서 QA한다.

## Pros and Cons of the Options

### GSAP만 사용

- Good, because 하나의 방식으로 통일된다.
- Bad, because 모든 효과가 메인 스레드에서 돈다.

### CSS만 사용

- Good, because 라이브러리가 없어 가장 가볍다.
- Bad, because CSS 속성만 움직일 수 있어 3D와 맞물리는 장면을 만들 수 없다.
