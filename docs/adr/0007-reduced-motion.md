# ADR-0007 reduced-motion

## 현재 결정

`prefers-reduced-motion: reduce`이면 다음을 지킨다.

- 3D를 정지 이미지로 바꾸고 3D 번들을 받지 않는다.
- 스크롤 animation을 끄고 숫자는 최종값만 보인다.
- 마이크로 인터랙션은 짧은 페이드만 쓴다.
