---
status: accepted
date: 2026-12-13
---

# 직업별 AI 영향도 데이터는 정적 JSON으로 제공한다

## Context and Problem Statement

비교 도구는 공개 연구 자료의 직업별 AI 노출도 데이터를 보여 준다. 데이터를 어떻게 저장하고 제공할 것인가?

## Considered Options

- 정적 JSON
- DB + API

## Decision Outcome

Chosen option: "정적 JSON". 백엔드는 두지 않는다. 결과 화면에 출처를 표시한다.

### Consequences

- Good, because 연구 자료는 보통 1년에 한 번 정도 갱신되고, 방문자는 읽기만 하며, 크기가 작다(gzip 수십 KB 예상).
- Good, because CDN에서 캐시된 파일을 받아 서버 응답을 기다리지 않는다.
- Bad, because JSON 전체를 페이지 코드와 함께 import하면 JS 번들이 커진다. 비교 도구가 화면에 가까워질 때 불러온다(ADR-0005).

정적 JSON이 맞지 않게 되는 조건은 세 가지다. 투표처럼 사용자가 데이터를 만들 때, 개발자가 아닌 사람이 데이터를 자주 고칠 때, 데이터가 수만 건 이상일 때다. 이 중 하나가 생기면 이 결정을 다시 검토한다.
