# ADR-0013 지표

## 현재 결정

- Vercel Analytics와 Speed Insights를 Hobby 플랜으로 쓴다.
- 주 지표인 비교 완료율만 경로 페이지뷰로 센다. 산식은 [ADR-0024](0024-completion-rate.md)에 있다.
- 보조 지표와 개별 Core Web Vitals는 범위 밖이다.
- Hobby 사용량(대역폭, 함수 호출, OG 이미지 생성)은 공개 뒤 2주 동안 매주, 그 뒤 매월 1회 대시보드에서 확인한다.
- 도메인은 `ai-jobs-vs.vercel.app`을 유지한다([ADR-0023](0023-mvp-spec.md)).

## 근거

- Hobby 플랜에는 커스텀 이벤트가 없다.

## 변경 이력

- 2026-12-16(#46): 사용량 확인 주기와 도메인 유지를 추가했다.
