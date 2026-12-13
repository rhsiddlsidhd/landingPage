---
status: accepted
date: 2026-12-13
---

# AI 영향도 데이터는 ILO WP140의 업무 단위 점수를 쓴다

## Context and Problem Statement

비교 도구는 직업을 업무 블록으로 보여 주고, 블록마다 AI 영향도를 표시한다(ADR-0010). 그래서 ISCO-08 코드에 맞물리는 업무 단위 점수가 필요하다. 어떤 데이터를 쓸 것인가?

## Considered Options

- ILO WP140 (Gmyrek 외, 2025)
- Eloundou 외 "GPTs are GPTs"
- Felten AIOE
- Anthropic Economic Index

## Decision Outcome

Chosen option: "ILO WP140 (Gmyrek 외, 2025)".

- 원본은 저자 GitHub의 `Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx`다. ISCO-08 4자리 직업 427개, 업무 3,265행이고, 행마다 `ISCO_08` 코드가 있다.
- 매핑한 인기 직업(ADR-0012)의 `ISCO_08` 행만 뽑아 정적 JSON으로 만든다(ADR-0004).
- 블록의 영향도는 `score_2025`(0~1)로 정한다. 직업 요약은 `mean_score_2025`나 `potential25`로 보여 준다.
- 업무 설명(`Task_ISCO`)은 영어라 한국어로 번역한다.
- 출처 표기 예: "Gmyrek et al. 2025, ILO Working Paper 140, CC BY 4.0. 번역·변형 포함."

### Consequences

- Good, because ISCO-08 코드와 업무 단위 점수가 바로 맞물려 교차표가 필요 없다.
- Good, because CC BY 4.0이라 출처를 밝히면 재사용할 수 있다.
- Bad, because 업무 설명을 번역해야 한다. 직업 30~50개에 직업당 업무가 대략 5~12개이므로, 수백 문장 규모가 될 수 있다.
- Bad, because 번역하거나 변형하면 CC BY 조건에 따라 ILO 면책 문구를 붙여야 한다. ILO 로고는 쓸 수 없다.
- Bad, because 점수는 대부분 GPT-4o와 Gemini의 예측 평균이다(3,265개 중 46개만 전문가가 조정). 일자리 소멸 예측이 아니라 기술적 잠재력이다. 이 점을 방법론과 FAQ에 밝힌다.

### Confirmation

- xlsx를 직접 열어 컬럼과 값을 확인한다. 이번 조사에서는 저장소의 DATA_DICTIONARY.md로만 스키마를 확인했다.
- 매핑한 직업마다 업무 행이 실제로 있는지 확인한다.

## Pros and Cons of the Options

### Eloundou 외 "GPTs are GPTs"

- Good, because 업무 단위 데이터가 있고 MIT 라이선스다.
- Bad, because O*NET-SOC 기준이라 ISCO로 바꾸려면 교차표를 거쳐야 하고, 대응이 1:N이라 손실이 생긴다.

### Felten AIOE

- Bad, because 업무 단위 데이터가 없는 직업 단위 지수이고, 라이선스 파일이 없다.

### Anthropic Economic Index

- Bad, because 실제 사용량 데이터라 "노출도"와 개념이 다르다. 스키마를 확인하지 못했다.

## More Information

- <https://github.com/pgmyrek/2025_GenAI_scores_ISCO08>
- <https://pgmyrek.github.io/2025_GenAI_scores_ISCO08/>
- <https://github.com/openai/GPTs-are-GPTs>
