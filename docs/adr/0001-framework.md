# ADR-0001 프레임워크

## 현재 결정

- Next.js 16.5 App Router를 쓴다.
- 동적 OG 이미지는 `next/og`로 만든다.
- viewport 기준 지연 로드는 내장 기능이 없어 직접 조합한다([ADR-0005](0005-lazy-loading.md)).

## 버린 대안

- Astro
