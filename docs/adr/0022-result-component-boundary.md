# ADR-0022 결과 컴포넌트 경계

## 현재 결정

- 비교 도구(Client)는 직업을 고른 뒤 결과 페이지로 이동하는 선택기다. 결과를 직접 그리지 않는다.
- 업무 블록 결과는 `'use client'` 없는 공유 컴포넌트(`src/features/compare/result/`)이고, 결과 페이지가 Server에서 렌더한다.
- 색인 JSON은 비교 도구 chunk와 분리해 따로 동적 import한다. 60KB 예산에서 빼고 지연 chunk 상한 300KB로 검사한다.
- `features/compare/`에 barrel(`index.ts`)을 두지 않는다.

## 근거

- barrel이 있으면 결과 페이지가 공유 버튼을 import할 때 검색 코드까지 딸려 온다.

## 변경 이력

- 2026-12-16(#111): 이동할 주소가 `/vs/[pair]`에서 `/jobs?j=`로 바뀌었다([ADR-0016](0016-result-url.md)).
