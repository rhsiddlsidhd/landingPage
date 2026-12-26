# ADR-0003 스크롤 animation

## 현재 결정

- 단순 등장과 진행 바는 CSS scroll-driven animations로, 3D 값은 GSAP ScrollTrigger로 움직인다.
- CSS animation의 기본 상태는 "보임"이다. `@supports (animation-timeline: scroll())`와 `prefers-reduced-motion: no-preference`일 때만 켠다.
- 움직이는 속성은 `opacity`와 `transform`/`translate`뿐이다.

## 변경 이력

- GSAP 로드 시점은 [ADR-0018](0018-gsap-loading.md)로 대체했다.
- Safari 26.0~26.4는 실기기에서 확인하기로 했으나 실기기를 확보하지 못했다. WebKit 근사 확인과 출시 후 Speed Insights RES로 본다([ADR-0025](0025-playwright-performance.md)).
