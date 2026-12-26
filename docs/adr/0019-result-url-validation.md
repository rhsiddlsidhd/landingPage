# ADR-0019 결과 URL 검증 위치

## 현재 결정

- `src/proxy.ts`가 렌더 전에 검사한다. matcher는 `/jobs`, `/vs/:path*`, `/results/:path*`이고 판정은 `src/lib/pair-route.ts`가 한다.
- `/jobs`의 `j`가 형식 오류, 없는 직업, 0개, 4개 이상, 중복이면 404다. 정렬이 다르면 정렬된 `/jobs?j=`로 308이다.
- `/vs/`는 `/jobs?j=`로 308이다.
- `/results/[pair]`는 redirect하지 않고, canonical이 아니면 404다. 이 경로의 canonical URL은 `/jobs?j=`다.
- `/opengraph-image` 하위 경로는 떼고 pair를 검사한다.
- page와 `opengraph-image`는 같은 파서로 다시 검사하고 `notFound()`를 보조로 둔다.

## 근거

- cacheComponents에서 빌드 때 만들지 않은 pair의 첫 요청은 shell을 먼저 streaming한다. 그래서 page 최상위의 `notFound()`와 `permanentRedirect()`도 200을 돌려줬다. 본문에는 noindex가 있었고, 두 번째 요청부터 404와 308이 나왔다(2026-12-14 spike).
- rewrite된 요청에 proxy가 다시 도는지는 문서에 명시가 없다. 그 동작에 기대지 않으려고 `/results/`에서는 redirect하지 않는다.

## 남은 확인

- 카카오톡 OG 누락은 로컬에서 재현되지 않았다. Preview에서 카카오 공유 디버거로 확인하고, 빠지면 `htmlLimitedBots`에 기본 목록과 `kakaotalk-scrap`을 합쳐 지정한다.

## 변경 이력

- 처음에는 matcher가 `/vs/:path*` 하나였고, 1개 선택도 404였다. 정렬이 다르면 canonical `/vs/` 주소로 308이었다.
- 2026-12-16(#111): `/jobs?j=` 공개 주소에 맞춰 matcher와 판정을 바꿨다.
