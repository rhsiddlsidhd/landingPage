---
status: accepted
date: 2026-12-13
---

# 3D 품질은 기기 성능 등급에 따라 단계적으로 낮춘다

## Context and Problem Statement

저사양 모바일에서 3D/WebGL을 그대로 돌리면 60fps와 모바일 Lighthouse 90점을 함께 지키기 어렵다. 저사양 기기에서 3D를 어떻게 처리할 것인가?

## Considered Options

- 단계적 품질 조절
- 저사양 기기는 대체 이미지만
- 모든 기기에서 동일한 품질

## Decision Outcome

Chosen option: "단계적 품질 조절". 기기 성능을 감지해 해상도, 파티클 수, 효과를 줄인다. 가장 낮은 등급에서는 정적 이미지나 영상으로 대체한다.

### Consequences

- Good, because 고사양 기기에서는 연출을 살리고, 저사양 기기에서도 성능 기준을 지킨다.
- Good, because 가장 낮은 등급의 정적 자산을 `prefers-reduced-motion` 대체에도 재사용한다(ADR-0007).
- Bad, because 등급마다 테스트해야 한다.

### Confirmation

등급별 파티클 수의 기준점으로 ValiCred 사례(파티클 3,400여 개, 12가지 형태로 morph)를 참고한다.

## Pros and Cons of the Options

### 저사양 기기는 대체 이미지만

- Good, because 가장 단순하다.
- Bad, because 중간 등급의 기기도 3D를 전혀 보지 못한다.

### 모든 기기에서 동일한 품질

- Good, because 등급별로 관리할 필요가 없다.
- Bad, because 저사양 기준에 맞춰야 해서 장면의 복잡도가 크게 제한된다.
