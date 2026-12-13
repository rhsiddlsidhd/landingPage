---
status: accepted
date: 2026-12-13
---

# 3D는 React Three Fiber로 만든다

## Context and Problem Statement

Hero의 파티클, 반전 섹션의 파티클 재배열, 핵심 개념 섹션의 블록 분해를 3D로 만든다. 어떤 3D 라이브러리를 쓸 것인가?

## Considered Options

- React Three Fiber
- Three.js (직접 사용)
- OGL

## Decision Outcome

Chosen option: "React Three Fiber". React 컴포넌트 방식으로 3D를 작성해 Next.js와 같은 방식으로 다룰 수 있다.

### Consequences

- Good, because 3D 장면을 React 컴포넌트와 상태로 다룰 수 있다.
- Bad, because React 위에 한 층이 더 얹혀 런타임 비용이 늘어난다.
- Bad, because GSAP ScrollTrigger와 함께 쓸 때 렌더 주기를 직접 관리해야 한다. 참고한 Trionn 팀은 이 이유로 R3F를 쓰지 않았다. 아래 Confirmation의 패턴으로 해결한다.

### Confirmation

파티클 morph는 vertex shader 안에서 위치를 보간한다. 매 프레임 JS로 좌표를 바꾸지 않는다.

2026-12-13에 공식 문서로 확인한 렌더 주기 제어 패턴은 다음과 같다.

- `<Canvas frameloop="demand">`로 두어, 변경이 있을 때만 렌더한다. 멈춰 있을 때 GPU 부하가 거의 없다.
- GSAP timeline의 `onUpdate`에서 `invalidate()`를 호출해 렌더를 요청한다. 같은 프레임 안에서 여러 번 호출해도 렌더는 한 번이다.
- uniform과 카메라 값은 ref나 uniform 객체를 직접 바꾼다. `setState`를 쓰지 않는다.
- GSAP 코드는 `useGSAP`(`@gsap/react`)로 감싸 언마운트할 때 ScrollTrigger까지 정리한다.
- 기기 등급별 품질은 drei `PerformanceMonitor`의 `onDecline`과 `onIncline`에서 `dpr`을 바꿔 조절한다(ADR-0006). `dpr` 상한은 `[1, 1.5]` 정도로 둔다.
- Canvas는 Client Component 안에서 `next/dynamic`의 `ssr: false`로 불러온다. `three`는 JS로 배포되므로 `transpilePackages`가 필요 없다(Next.js 16.5 문서: 원본 TS/JSX를 배포하는 패키지만 해당).
- `gsap.ticker`와 `frameloop="never"`, `advance()`를 엮는 방식은 공식 문서에 없는 패턴이라 쓰지 않는다.

구현 초기에 확인할 것: scrub 중 timeline의 `onUpdate`가 매 프레임 호출되는지, `demand` 모드에서 `PerformanceMonitor`의 FPS 표본이 충분한지.

## Pros and Cons of the Options

### Three.js (직접 사용)

- Good, because 필요한 기능만 import해 번들을 줄일 수 있고, render loop를 직접 제어한다.
- Bad, because React 컴포넌트 구조와 따로 관리해야 한다.

### OGL

- Good, because 훨씬 가볍다.
- Bad, because 기능과 자료가 적다.

## More Information

확인한 버전(2026-12-13): `@react-three/fiber` 9.8.2(peer `react >=19 <19.4`), `@react-three/drei` 10.7.9, `three` 0.187.0, `gsap` 3.15.1, `@gsap/react` 2.1.2, `next` 16.5.1.

- <https://r3f.docs.pmnd.rs/advanced/scaling-performance>
- <https://r3f.docs.pmnd.rs/api/hooks>
- <https://drei.docs.pmnd.rs/performances/performance-monitor>
- <https://gsap.com/resources/React/>
- <https://tympanus.net/codrops/2026/07/15/the-architecture-behind-trionn-coordinating-gsap-three-js-lenis-and-web-audio/>
