---
status: accepted
date: 2026-12-14
---

# 번들 예산과 Lighthouse CI 측정 대상을 정한다

## Context and Problem Statement

ADR-0011은 PR마다 Lighthouse CI를 돌리고, 모바일 Performance가 90점 미만이거나 번들 예산을 넘으면 실패로 처리한다고 정했다. 예산 수치와 측정 대상은 정하지 않았다. 몇 KB를 상한으로 두고, 무엇을 측정할 것인가?

템플릿 상태의 첫 화면 JS는 gzip 178KB다. 대부분이 React와 Next 런타임이다.

## Considered Options

- 예산: 권장안(220 / 300 / 60KB), 엄격안(200 / 250 / 40KB), 느슨안(250 / 350 / 80KB)
- 측정 대상: GitHub Actions에서 로컬 `next build && next start`, Vercel Preview URL

## Decision Outcome

권장안과 로컬 build+start를 택한다.

| 대상 | 상한(gzip) | 검사 |
|---|---|---|
| 첫 화면 JS(라우트 HTML이 불러오는 chunk 합) | 220KB | `scripts/check-bundle-budget.mjs`가 모든 라우트를 검사 |
| 지연 로드 chunk 하나(3D 장면 등) | 300KB | 같은 스크립트가 첫 화면에 없는 chunk를 하나씩 검사 |
| 비교 도구 chunk(데이터 JSON 제외) | 60KB | 아직 자동 검사하지 않음. 비교 도구를 만들 때 chunk를 식별해 검사를 추가한다 |

- 수치는 `bundle-budget.json`에 둔다.
- 220KB는 GSAP 코어와 ScrollTrigger(약 40KB)가 첫 화면에 들어갈 여유다.
- Lighthouse CI는 `lighthouserc.json`으로 설정한다. 기본 모바일 설정으로 3회 측정하고, 중앙값 run의 Performance가 0.9 미만이면 실패한다.
- 워크플로는 `.github/workflows/performance.yml`이다. `main` 대상 PR에서 돈다. 리포트는 Actions artifact로 남기고 외부 저장소에 올리지 않는다.
- 로컬 build+start를 택한 이유: Vercel 배포를 기다리지 않고 결과가 일정하다. Preview URL은 Vercel Authentication 보호를 우회하는 설정이 필요하다.

### Consequences

- Good, because 번들이 커지는 변경을 merge 전에 막는다.
- Good, because Vercel 설정 없이 PR만으로 검사가 돈다.
- Bad, because 로컬 서버는 Vercel CDN과 압축 조건이 달라서 실제 배포 점수와 차이가 날 수 있다. 실제 배포는 Speed Insights RES와 실기기 테스트로 본다(ADR-0011).
- Bad, because CPU가 느린 개발 PC에서는 TBT가 흔들려 점수가 낮게 나온다. 합격 판정은 CI runner의 결과를 기준으로 한다.

## More Information

- `@lhci/cli` 0.17.0
- https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md
