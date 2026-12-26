# ADR-0027 Pretendard 동적 서브셋

2026-12-15에 정했다.

## 현재 결정

- 본문 폰트는 Pretendard Variable 1.3.9의 self-hosted 동적 서브셋(unicode-range woff2 92조각)이다. `globals.css`에서 불러오고 `font-display: swap`을 쓴다.

## 근거

`next/font/local` 단일 가변 파일과 CI Lighthouse(모바일, 3회 중앙값)로 비교했다(#62, #63).

| 방식        | 폰트 전송량 | LCP   | CLS |
| ----------- | ----------- | ----- | --- |
| 동적 서브셋 | 153KB       | 910ms | 0   |
| 단일 파일   | 2,010KB     | 768ms | 0   |

- 단일 파일의 LCP가 빠른 것은 swap fallback이 먼저 그려진 결과다. 전송량은 13배다.

## 받아들인 비용

- 16KB CSS가 렌더를 차단한다.
- size-adjust fallback이 없다.

## 남은 확인

- 측정 페이지가 placeholder였으므로 Hero CLS ≤ 0.1은 #27에서 다시 확인하기로 했다.
