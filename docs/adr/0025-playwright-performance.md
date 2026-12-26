# ADR-0025 Playwright 성능 검증

2026-12-14에 정했다. [ADR-0011](0011-performance-verification.md)의 실기기 확인을 대체한다.

## 현재 결정

- Chromium에 저사양 모바일 프로필(viewport 360×640, DPR 2, 터치)과 CDP CPU 4x 감속을 건다. `/`와 결과 페이지를 끝까지 스크롤하며 10초 구간의 frame time을 잰다.
- frame time은 requestAnimationFrame 간격으로 잰다. 합격선은 p95 ≤ 16.7ms이고, 판정은 타이머 오차 1ms를 더한 17.7ms로 한다.
- `/`의 합격선은 3D를 받지 않는 tier 0 경로에 건다. 이 경로에서도 CSS 모션은 켠다. 3D를 켠 경로(`home-3d-tier1~3`)의 p95는 기록만 하고, 3D 모드와 요청한 등급이 적용됐는지는 검사한다.
- WebKit 프로젝트로 Safari 계열 동작을 근사 확인하고 frame time은 기록만 한다.
- `@playwright/test`는 devDependency로만 둔다.

## 근거

- 실기기를 확보할 수 없었다.
- 프레임을 놓치지 않아도 간격이 16.6~16.8ms로 흔들린다.
- CI의 headless Chromium은 GPU 없이 SwiftShader로 WebGL을 그린다. CPU 4x와 겹치면 파티클을 매 프레임 그리는 `/`의 p95가 33ms가 된다. 점 수(600~3,400)나 dpr(0.5)을 줄여도 안정적으로 통과하지 않았다.

## 받아들인 한계

- GPU, 발열, 메모리, Samsung Internet, 실제 iOS Safari는 재현하지 못한다. 출시 후 Speed Insights RES로 확인한다.

## 변경 이력

- 처음에는 frame time을 trace로 재기로 했다.
- 2026-12-15(#45): 측정 방식을 requestAnimationFrame 간격으로 정하고 타이머 오차 1ms를 허용했다.
- 2026-12-15(#41): 3D를 켠 경로를 합격선에서 뺐다. 이때는 합격선을 reduced-motion 경로에 걸고 3D 경로는 기록만 하기로 했다. 지금 테스트는 위의 현재 결정대로 동작한다.
