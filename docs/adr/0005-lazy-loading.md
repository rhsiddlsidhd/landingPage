# ADR-0005 지연 로드

## 현재 결정

- 비교 도구는 `IntersectionObserver`로 감지하고 `rootMargin`으로 미리 불러온다.
- 3D는 Hero 헤드라인(LCP) 뒤에 불러온다. 정확한 시점은 [ADR-0021](0021-canvas-placement.md)에 있다.
- placeholder 높이를 고정해 CLS를 막는다. 예약 높이는 360px 폭의 실제 내용 높이 이상으로 둔다.
- 실패 뒤 재시도가 필요하면 `next/dynamic` 대신 `NearViewport`가 로더 함수(`() => import(...)`)를 직접 들고 재시도 때 다시 부른다.

## 근거

- `React.lazy`는 실패한 로드를 캐시해 재시도할 수 없다. 로더 함수를 직접 불러도 chunk 분리는 같다.

## 변경 이력

- 처음에는 감지 뒤 `next/dynamic` 컴포넌트를 조건부로 렌더링하기로 했다.
- 2026-12-15(#31): 재시도 조항과 예약 높이 기준을 추가했다.
