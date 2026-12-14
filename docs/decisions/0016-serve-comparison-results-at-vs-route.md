---
status: accepted
date: 2026-12-14
---

# 비교 결과는 `/vs/[pair]` 경로로 보여 준다

## Context and Problem Statement

비교 결과는 전용 경로의 페이지뷰로 완료율을 센다(ADR-0013). 결과를 공유하면 동적 OG 이미지에 비교 내용이 보여야 한다(ADR-0010). 결과 URL을 어떻게 만들 것인가?

Next.js 16.5 문서에 따르면 `opengraph-image`는 경로 파라미터(`params`)만 받고 쿼리 문자열은 받지 않는다. 직업 50개에서 2~3개를 고르는 조합은 약 2만 개라 빌드 때 모두 만들 수 없다.

## Considered Options

- 경로 세그먼트 `/vs/[pair]`
- 경로 세그먼트 `/compare/[pair]`
- 쿼리 문자열 `/compare/result?jobs=...`

## Decision Outcome

Chosen option: "경로 세그먼트 `/vs/[pair]`". 짧고, 공유했을 때 "A vs B"로 읽힌다.

- `pair`는 직업 slug를 `-vs-`로 잇는다. 예: `/vs/developer-vs-nurse`, `/vs/developer-vs-nurse-vs-teacher`.
- 직업 slug는 영어 소문자 kebab-case이고, 매핑 표(ADR-0012)에 열로 둔다. slug에 `vs`라는 낱말을 쓰지 않는다.
- 같은 조합이 여러 URL로 나뉘지 않도록, slug를 정해진 순서로 정렬한 URL을 canonical로 둔다.
- 없는 slug, 직업 1개, 4개 이상이면 `notFound()`로 처리한다.
- `generateStaticParams`로 인기 조합 몇 개만 빌드 때 만들고, 나머지는 첫 요청 때 만들어 저장한다. Cache Components에서 params는 런타임 데이터이므로 params를 읽는 부분은 `<Suspense>`로 감싼다.
- 같은 세그먼트에 `opengraph-image.tsx`를 두어 결과별 OG 이미지를 만든다.
- ADR-0013의 "`/compare/result`"는 예시였다. 완료율은 `/vs/` 경로의 페이지뷰로 센다.

### Consequences

- Good, because 결과마다 OG 이미지가 달라 공유했을 때 내용이 보인다.
- Good, because 경로 하나로 완료율을 셀 수 있다.
- Bad, because 처음 요청된 조합은 Vercel Function에서 만들어진다. 정적 페이지만 쓸 때보다 첫 응답이 느리다. Hobby 플랜의 함수 한도 안이다.
- Bad, because 직업 slug를 바꾸면 이미 공유된 링크가 깨진다. slug는 한 번 정하면 바꾸지 않는다.

## Pros and Cons of the Options

### 경로 세그먼트 `/compare/[pair]`

- Good, because 뜻이 가장 명확하다.
- Bad, because 공유 URL이 길다.

### 쿼리 문자열 `/compare/result?jobs=...`

- Good, because 페이지가 완전히 정적이고 서버가 필요 없다.
- Bad, because OG 이미지가 모든 결과에서 같아져 ADR-0010을 지킬 수 없다.

## More Information

- `node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/opengraph-image.md` (`params`)
- `node_modules/next/dist/docs/app/api-reference/file-conventions/dynamic-routes.md` ("With Cache Components")
