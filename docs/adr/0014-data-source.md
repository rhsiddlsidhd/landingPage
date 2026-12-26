# ADR-0014 데이터 출처

## 현재 결정

- ILO WP140(Gmyrek 외 2025)의 `Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx`를 쓴다. 라이선스는 CC BY 4.0이다.
- 업무 블록 영향도는 `score_2025`, 직업 요약은 `mean_score_2025`를 쓴다([ADR-0020](0020-data-pipeline.md)).
- `Task_ISCO`는 한국어로 번역하고 출처와 ILO 면책 문구를 붙인다. ILO 로고는 쓰지 않는다.
- 점수는 기술적 잠재력이지 일자리 소멸 예측이 아님을 방법론과 FAQ에 밝힌다.

## 변경 이력

- 직업 요약 점수를 `mean_score_2025`와 `potential25` 중에서 고르기로 했고 컬럼은 확인 전이었다. 2026-12-14에 원본을 확인해 [ADR-0020](0020-data-pipeline.md)으로 확정했다.
