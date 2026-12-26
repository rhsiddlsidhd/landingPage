# ADR-0016 결과 URL

## 현재 결정

- 공개 결과 주소는 `/jobs?j=a,b,c`이고 직업은 1~3개다. slug를 쉼표로 잇고, 정렬한 순서가 canonical이다.
- 페이지는 `searchParams`를 읽지 않는다. proxy가 `/jobs?j=`를 내부 경로 `/results/<a-vs-b>`로 rewrite해 정적 결과 페이지를 재사용한다.
- 옛 공개 주소 `/vs/…`는 `/jobs?j=`로 308 redirect한다.
- slug는 영어 kebab-case다. 한 번 정하면 바꾸지 않고, `vs`라는 낱말을 쓰지 않는다. 내부 경로가 `-vs-`를 구분자로 쓰기 때문이다.
- `generateStaticParams`는 인기 조합만 만든다.
- 결과별 OG 이미지는 같은 세그먼트의 `opengraph-image.tsx`가 만든다.
- 제목은 1개면 "간호사, AI 영향도는?", 2~3개면 "의사 vs 간호사, AI 영향도는?"이다.

검증 규칙은 [ADR-0019](0019-result-url-validation.md)에 있다.

## 근거

- Preview 측정에서 rewrite의 LCP는 약 906ms로 기존과 같았다. `searchParams`를 직접 렌더하면 약 2,500ms였다(PR #110).

## 변경 이력

- 처음에는 `/vs/[pair]`가 공개 주소였다(예: `/vs/developer-vs-nurse`). 없는 slug, 1개, 4개 이상은 `notFound()`로 처리하고, params를 읽는 부분은 `<Suspense>`로 감싸기로 했다.
- 2026-12-14: 검증 위치와 Suspense 조항을 ADR-0019로 대체했다.
- 2026-12-16(#111): 공개 주소를 `/jobs?j=`로 바꾸고 직업 1개도 허용했다.
