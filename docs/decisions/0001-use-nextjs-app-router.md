---
status: accepted
date: 2026-12-13
---

# Next.js App Router를 프레임워크로 쓴다

## Context and Problem Statement

이 페이지는 animation이 많지만 저사양 모바일에서도 LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1, 모바일 Lighthouse Performance 90점 이상을 지켜야 한다. 본문은 검색엔진이 읽을 수 있는 HTML이어야 하고, 비교 결과를 담은 동적 OG 이미지가 필요하다. 어떤 프레임워크로 만들 것인가?

## Considered Options

- Next.js 16.5 (App Router)
- Astro

## Decision Outcome

Chosen option: "Next.js 16.5 (App Router)". 익숙한 스택이고 채용 시장 수요가 크며, 동적 OG 이미지를 `next/og`로 바로 만들 수 있다.

### Consequences

- Good, because Server Component는 자동으로 코드가 나뉘고, `next/og`로 OG 이미지를 바로 만든다.
- Bad, because React와 Next 런타임이 항상 포함된다. 번들 예산을 더 엄격히 관리해야 한다.
- Bad, because viewport 기준 lazy loading은 내장 기능이 없어 직접 조합해야 한다(ADR-0005).

## Pros and Cons of the Options

### Next.js 16.5 (App Router)

- Good, because 익숙한 스택이고 생태계와 채용 시장 수요가 가장 크다.
- Good, because `next/og`가 기본 제공된다.
- Bad, because 공식 문서(lazy-loading 가이드, 2026-12-04 갱신)에 viewport 기준으로 불러오는 내장 기능이 없다. `dynamic()`은 렌더링되는 순간 chunk를 받는다.

### Astro

- Good, because 기본 JS가 0KB이고, `client:visible`과 `client:idle` 지시어로 hydrate 시점을 고를 수 있다.
- Good, because `client:visible`은 HTML을 먼저 그려 두고 JS만 늦게 받는다.
- Bad, because `.astro` 문법을 새로 익혀야 하고, island 사이의 상태 공유에 별도 store가 필요하다.
- Bad, because 국내 채용 시장 인지도가 Next.js보다 낮다.

## More Information

- <https://nextjs.org/docs/app/guides/lazy-loading>
- <https://docs.astro.build/en/reference/directives-reference/>
