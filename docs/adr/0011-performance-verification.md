# ADR-0011 성능 검증

## 현재 결정

- PR마다 Lighthouse CI를 돌린다.
- 실사용자 성능은 Speed Insights RES로 본다.
- A/B 테스트는 출시 후로 미룬다. 가설은 Hero의 질문형과 행동형 비교다.

## 변경 이력

- 처음에는 저사양 Android와 iPhone 각 1대(Chrome, Samsung Internet, Safari)로 확인하기로 했다. 2026-12-14에 [ADR-0025](0025-playwright-performance.md)로 대체했다.
