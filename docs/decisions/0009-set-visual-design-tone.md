---
status: accepted
date: 2026-12-13
---

# 시각 디자인 톤을 정한다

## Context and Problem Statement

스토리 흐름(불안 → 반전 → 이해 → 행동)을 시각으로도 전달하면서, 성능 기준과 WCAG AA를 지키는 컬러, 폰트, 3D 스타일이 필요하다.

## Decision Outcome

- **컬러:** 다크에서 라이트로 전환한다. 0~1번 섹션은 어둡게, 2번 반전부터 밝아진다. 강조색은 일렉트릭 라임 하나이고, 배경에 맞춰 명도만 다른 두 단계로 써서 양쪽 모두 WCAG AA를 지킨다.
- **폰트:** 제목과 본문은 Pretendard(동적 서브셋), 통계 숫자는 영문과 숫자만 담은 모노스페이스 폰트다.
- **아이콘:** 라인 아이콘(Lucide). 필요한 아이콘만 import한다. 별도의 일러스트는 두지 않는다.
- **3D:** 빛나는 점 파티클과 그림자 없는 단색 블록이다. 배경이 밝아지는 구간에서는 파티클을 additive blending(빛나는 점)에서 normal blending(진한 잉크 점)으로 바꾼다.

### Consequences

- Good, because 색의 변화로 스토리 흐름이 드러난다.
- Good, because 그림자와 조명이 없는 3D 스타일이라 GPU 비용이 작다.
- Bad, because additive blending은 밝은 배경에서 사라지므로, 전환 구간에서 blending을 바꾸는 처리가 필요하다.
- Bad, because 강조색이 다크와 라이트 양쪽에서 대비를 지키도록 두 단계로 관리해야 한다.

## More Information

주 레퍼런스는 The Illusion of Separateness(3D 연출 기법)이고, 무드는 이 페이지의 주제에 맞게 바꾼다.

- <https://www.awwwards.com/sites/the-illusion-of-separateness>
