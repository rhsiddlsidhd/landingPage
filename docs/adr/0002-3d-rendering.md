# ADR-0002 3D 렌더링

## 현재 결정

- React Three Fiber를 쓴다.
- `<Canvas frameloop="demand">`로 두고, GSAP `onUpdate`에서 `invalidate()`로 렌더를 요청한다.
- 파티클 morph는 vertex shader에서 보간한다.
- uniform과 카메라는 ref로 바꾸고 `setState`를 쓰지 않는다.
- `dpr`은 `[1, 1.5]` 안에서 조절한다.
- Canvas는 `next/dynamic`이 아니라 지연 로드 게이트가 브라우저에서만 불러온다([ADR-0021](0021-canvas-placement.md)).

## 버린 대안

- `gsap.ticker`와 `frameloop="never"`를 묶어 직접 렌더하는 패턴

## 변경 이력

- 2026-12-13: 확인한 버전은 fiber 9.8.2, drei 10.7.9, three 0.187.0, gsap 3.15.1, @gsap/react 2.1.2다.
- 처음에는 Canvas를 `next/dynamic`과 `ssr: false`로 불러오기로 했다.
- 2026-12-16: drei `PerformanceMonitor`로 `dpr`을 조절하는 조항은 ADR-0021로 대체했다. drei 의존성도 제거했다.
