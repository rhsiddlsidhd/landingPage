# ADR-0018 GSAP 로드 시점

## 현재 결정

- GSAP와 ScrollTrigger는 첫 화면 JS에 넣지 않는다. Hero와 첫 화면 연출은 CSS만 쓴다.
- GSAP는 3D를 시작할 때 장면 chunk와 함께 불러온다. 시작 시점은 [ADR-0021](0021-canvas-placement.md)에 있다.
- three chunk와 나눠 chunk마다 300KB를 넘지 않게 한다.
- reduced-motion이면 불러오지 않는다.
- 첫 화면에 남는 모듈(`scene-store.ts`, `quality-tier.ts` 등)은 `gsap`와 `three`를 import하지 않는다. ESLint `no-restricted-imports`가 막는다.

## 근거

- 2026-12-14 spike에서 GSAP를 첫 화면에 넣자 `/`가 178.0KB에서 221.4KB로 늘어 예산 220KB([ADR-0015](0015-performance-budget.md))를 넘었다. 예산은 그대로 두었다.

## 변경 이력

- 처음에는 Hero 헤드라인(LCP)이 그려진 뒤 idle 때 불러오기로 했다.
- 2026-12-16: 3D 시작 때 장면 chunk와 함께 불러오도록 바꿨다.
