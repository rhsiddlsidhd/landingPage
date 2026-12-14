---
status: accepted
date: 2026-12-14
---

# 비교 데이터는 색인과 직업별 파일로 나눈다

## Context and Problem Statement

비교 데이터는 정적 JSON이다(ADR-0004). 직업 30~50개에 업무 설명 한국어 번역까지 들어가면 수십에서 수백 KB가 된다. 비교 도구는 화면에 가까워질 때 불러오고(ADR-0005), 결과는 `/vs/[pair]`에서 보여 준다(ADR-0016). 데이터를 어떻게 나눌 것인가?

## Considered Options

- 색인 파일 하나와 직업별 상세 파일
- 파일 하나

## Decision Outcome

Chosen option: "색인 파일 하나와 직업별 상세 파일".

- **색인:** 직업마다 slug, 한국어 직업명, 별칭, 초성, 분야, ISCO-08 코드를 담는다. 검색, 초성 검색, 인기 직업 칩, 비슷한 직업 추천이 쓴다. 비교 도구와 함께 불러온다.
- **직업별 상세:** 업무 목록, 업무별 AI 영향도, 같은 ISCO 코드로 묶인 직업 안내를 담는다. 결과 페이지가 고른 직업의 파일만 읽는다.
- 두 종류 모두 `scripts/`가 원본과 매핑 표로 생성한다. 손으로 고치지 않는다.

### Consequences

- Good, because 비교 도구를 열 때 받는 데이터가 색인뿐이라 작다.
- Good, because 결과 페이지는 서버에서 필요한 파일만 읽어 렌더링한다.
- Bad, because 색인과 상세의 slug가 어긋나지 않는지 빌드 스크립트에서 검사해야 한다.

## Pros and Cons of the Options

### 파일 하나

- Good, because 생성과 로딩이 단순하다.
- Bad, because 비교 도구를 열 때 모든 직업의 업무 설명까지 받는다.
