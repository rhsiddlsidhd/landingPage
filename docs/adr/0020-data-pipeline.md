# ADR-0020 데이터 파이프라인

## 현재 결정

- xlsx는 한 번만 CSV로 바꿔 원본과 함께 `data/raw/`에 커밋한다. 변환 절차와 해시는 `data/raw/SOURCE.md`에 적는다. xlsx 파서 의존성은 추가하지 않는다.
- 매핑 표는 CSV다.
  - `data/mapping/jobs.csv`: slug, name_ko, aliases(`|`로 구분), field, isco08, popular_rank, rationale
  - `data/mapping/tasks-ko.csv`: task_id, isco08, task_en, task_ko
- `scripts/`가 결정적 출력(정렬, timestamp 없음)으로 `src/data/`를 만들고 그 결과를 커밋한다.
- CI는 다시 생성해 diff가 없는지 검사한다. Vercel 빌드는 생성하지 않는다.
- 업무 블록 영향도는 `score_2025`, 직업 요약은 `mean_score_2025`다.

## 근거

2026-12-14에 확인한 원본은 다음과 같다.

- Sheet1에 업무 3,265행, 4자리 ISCO 427개가 있다. 직업당 업무는 2~14개(중앙값 8)다. 직업 50개면 번역할 문장은 약 400개다.
- `score_2025`는 0.0475~0.7625, `mean_score_2025`는 0.09~0.70이다.
- `potential25`는 직업 단위 범주 문자열이라 숫자로 쓰지 않는다.
