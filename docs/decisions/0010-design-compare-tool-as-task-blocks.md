---
status: accepted
date: 2026-12-13
---

# 비교 도구는 직업을 업무 블록으로 보여 준다

## Context and Problem Statement

방문자는 관심 직업 2~3개를 골라 AI 영향도를 비교한다. 직업을 어떻게 찾게 하고, 결과를 어떻게 보여 줄 것인가?

## Considered Options

- 결과 표현: 업무 블록 / 나란히 놓은 막대 / 막대 + 펼치면 업무 블록
- 찾기: 검색 + 인기 직업 칩 / 분야별 탐색 / 둘 다

## Decision Outcome

- **찾기:** 초성 검색을 지원하는 자동완성 검색과 인기 직업 칩을 둔다.
- **결과:** 직업마다 업무 블록을 쌓고, 블록마다 AI 영향도를 숫자와 라벨로 함께 표시한다. 핵심 개념 섹션(ADR-0008)의 표현을 2D로 다시 쓴다.
- **검색 실패:** "이 직업은 아직 없어요"라고 알리고, 같은 분야의 비슷한 직업을 추천한다.
- **공유:** 비교 결과를 카드로 만들어 공유하고, 동적 OG 이미지에도 결과가 보인다.
- **용어:** "대체 확률"이 아니라 "AI 영향도"로 쓴다. AI 노출도는 단기 실직으로 곧바로 이어지지 않는다(Chicago Fed, 2026).

### Consequences

- Good, because 스토리의 핵심 개념과 도구가 하나로 이어진다.
- Neutral, because 업무 단위 데이터는 ILO WP140에 있다(ADR-0014). 업무 설명은 영어라 한국어로 번역해야 한다.

### Confirmation

검증할 상태: 검색 결과 없음, 선택 중(1개, 2개, 3개), 결과, 공유 완료. 영향도는 색만으로 나타내지 않는다.

## More Information

- <https://www.chicagofed.org/-/media/publications/working-papers/2026/wp2026-12.pdf?sc_lang=en>
- <https://www.ilo.org/resource/article/how-might-generative-ai-impact-different-occupations>
- <https://github.com/pgmyrek/2025_GenAI_scores_ISCO08>
