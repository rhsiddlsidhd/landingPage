# ADR-0021 3D Canvas 배치와 시작

## 현재 결정

배치

- fixed 배경 Canvas 하나를 섹션 0~3이 함께 쓴다. 섹션 3이 지나면 canvas를 숨기고 렌더를 멈춘다.
- 섹션 2·3의 3D 모양(퍼즐, 업무 블록)과 정지 이미지는 각 섹션의 `[data-scene-stage]` 사각형 가운데에 맞춰 그 안에만 그린다. 무대는 모바일에서 글 아래 `h-48`, md 이상에서 글 옆 열이다. 무대가 없으면 예전 배치를 쓴다.
- 무대에 맞추는 배치에서는 `width >= 768` 같은 고정 폭 판정을 쓰지 않는다. 무대가 없는 배치에는 기존 폭 판정이 남아 있다.
- 스크롤 구간은 섹션 경계로 계산한다.

시작

- load 뒤 첫 상호작용(scroll, wheel, pointerdown, touchstart, keydown)이나 load 뒤 6초 중 먼저 오는 때 시작한다. load 전에 상호작용이 있었으면 load 직후 시작한다.
- 시작 전에는 Hero 정지 이미지를 보인다. reduced-motion과 tier 0은 load 때 바로 정지 이미지로 확정한다.
- renderer 생성, 장면 mount와 shader compile, 스크롤 연출 생성, 첫 렌더를 서로 다른 task로 나눈다. `ready` 전에는 frameloop가 `never`다.
- 시작할 때 ScrollTrigger refresh를 추가하거나 위 작업을 한 task로 합치지 않는다. Lighthouse가 다시 0.9 아래로 내려갈 수 있다.

렌더와 품질

- 보이는 동안 `frameloop="demand"`이고 렌더는 GSAP 콜백의 `invalidate()`로만 요청한다.
- `src/three/frame-sampler.ts`가 morph나 스크롤이 진행되는 동안의 frame 간격만 잰다. 약 1초 구간 최근 5개 중 3개가 40fps 미만이면 등급을 내리고, 등급 1이면 정지 이미지로 바꾼다. 화면 주사율과 관계없이 기준은 같다.
- `@react-three/drei`는 쓰지 않는다. 다시 필요하면 필요한 것만 import하고 3D chunk 여유 안에서 추가한다.

## 근거

- Canvas가 하나면 WebGL context도 하나이고 파티클을 섹션 사이에 재사용할 수 있다.
- CSS breakpoint는 스크롤바를 포함하고 JS 폭은 포함하지 않는다. 둘이 어긋나면 모양이 0 크기가 된다.
- load 뒤 idle에 시작하면 three.js 평가(약 209ms)와 장면 생성이 Lighthouse TBT 구간에 들어가, 느린 CI runner에서 `/` 성능이 0.89로 떨어졌다. 시작을 늦추자 같은 속도대의 TBT가 378~459ms에서 81~134ms로 줄고 중앙값은 0.99~1.0이 됐다(PR #107).
- drei `PerformanceMonitor`는 `useFrame` 표본으로 fps를 잰다. demand에서는 invalidate 빈도를 재게 되어 멀쩡한 기기를 강등한다.

## 받아들인 한계

- 30fps로 제한된 기기는 정지 이미지로 내려간다.
- e2e에서 3D를 기다리는 테스트는 먼저 시작 이벤트를 보내야 한다.

## 변경 이력

- 2026-12-14: 최소 장면(fiber, drei `PerformanceMonitor`, three)의 지연 chunk가 235.9KB였다. 상한 300KB까지 64KB가 남아 drei는 필요한 것만 import하기로 했다. `PerformanceMonitor`는 headless에서 오판이 재현되지 않아 유지했다.
- 2026-12-15(#40): 장면이 정적인 동안 `demand`로 두고 `PerformanceMonitor`를 붙이지 않기로 했다. 파티클이 움직일 때 `"always"`와 함께 붙일 계획이었다. load 뒤 첫 idle에 등급 판정과 prefetch, 다음 idle에 mount했다. CPU 4x에서 chunk 평가 434ms와 mount 472ms가 긴 프레임으로 한 번 남았다.
- 2026-12-16(#42): 항상 `demand`로 두고 `PerformanceMonitor` 대신 `frame-sampler.ts`를 쓰기로 했다.
- 2026-12-16(#96): 시작 작업을 여러 task로 나눴다.
- 2026-12-16(#104): `[data-scene-stage]` 배치를 도입했다.
- 2026-12-16(#106): 시작 시점을 첫 상호작용이나 6초로 늦췄다.
- 2026-12-16(#99): 쓰지 않는 drei 의존성을 제거했다.
