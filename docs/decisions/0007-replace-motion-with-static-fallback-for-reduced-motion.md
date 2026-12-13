---
status: accepted
date: 2026-12-13
---

# prefers-reduced-motion에서는 animation을 정적 대체로 바꾼다

## Context and Problem Statement

OS에서 "동작 줄이기"를 켠 사용자(어지럼증, 전정 장애 등)에게 3D와 스크롤 animation을 어떻게 보여 줄 것인가?

## Considered Options

- 정적 대체
- 축소 (3D는 유지하고 카메라 이동과 morph만 제거)
- 정적 대체 + 페이지 안 모션 토글

## Decision Outcome

Chosen option: "정적 대체".

- 3D는 정지 이미지로 대체하고, 3D 번들은 받지 않는다.
- 스크롤 animation은 끄고, 숫자는 카운트업 없이 최종값만 보여 준다.
- 마이크로 인터랙션은 짧은 페이드만 남긴다.

### Consequences

- Good, because 저사양 등급의 정적 자산을 재사용해 추가 작업이 거의 없다(ADR-0006).
- Good, because 3D 번들을 받지 않아 성능도 좋아진다.
- Bad, because OS 설정을 켜지 않은 사용자는 페이지 안에서 모션을 끌 수 없다.
