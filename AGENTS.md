<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md

AI와 일자리를 다루는 스크롤 스토리텔링 랜딩페이지다. 취준생과 학생이 관심 직업 2~3개의 AI 영향도를 비교하고 공유한다.

## 우선순위

성능이 1순위다. 저사양 모바일까지 아래 기준을 지킨다. 연출과 성능이 충돌하면 성능을 택한다.

- Core Web Vitals (모바일, p75): LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1
- 모바일 Lighthouse Performance 90점 이상
- animation이 도는 동안 60fps 유지

## 설계 결정

설계 결정은 `docs/decisions/`에 MADR 형식(`NNNN-title-with-dashes.md`)으로 기록한다. 새 ADR은 `docs/decisions/template.md`를 복사해 쓴다. 구현 전에 `docs/architecture.md`와 관련 ADR을 읽는다. 결정을 바꿀 때는 기존 파일을 고치지 않고 새 ADR을 만든 뒤, 기존 ADR의 `status`를 `superseded by ADR-NNNN`으로 바꾼다.

## 디렉토리 구조

애플리케이션 코드는 `src/`에 두고, 라우트가 아닌 코드는 `app` 밖에 둔다.

| 경로 | 담는 것 | 규칙 |
|---|---|---|
| `src/app/` | 라우트, layout, 메타데이터, OG 이미지 | 라우팅 파일만 둔다. 비교 결과는 `/vs/[pair]`로 만든다(ADR-0013, 0016) |
| `src/sections/` | 스토리 섹션 6개(Hero, 위협, 반전, 핵심 개념, 비교, 공유와 출처) | 기본은 Server Component. 본문 텍스트는 HTML로 렌더링한다(ADR-0008) |
| `src/features/compare/` | 비교 도구(검색, 초성 검색, 업무 블록 결과, 공유) | Client Component. 화면에 가까워질 때 불러온다(ADR-0005, 0010) |
| `src/three/` | R3F 장면, 파티클, 블록, 품질 등급 | `'use client'`. `shaders/`에 GLSL을 둔다(ADR-0002, 0006) |
| `src/motion/` | GSAP 설정, ScrollTrigger, reduced-motion 처리 | `useGSAP`로 정리를 보장한다(ADR-0003, 0007) |
| `src/components/ui/` | 버튼 같은 공통 UI | 섹션이나 기능에 종속되지 않는 것만 둔다 |
| `src/lib/` | 공통 함수(한글 초성 추출 등) | React에 의존하지 않는다 |
| `src/data/` | 빌드된 정적 JSON(색인, 직업별 상세) | `scripts/`가 생성한다. 손으로 고치지 않는다(ADR-0004, 0017) |
| `data/raw/` | 원본 데이터(ILO WP140 xlsx) | 출처와 라이선스를 지킨다(ADR-0014) |
| `data/mapping/` | 한국어 직업명, 별칭, slug, ISCO-08 매핑 표 | slug는 한 번 정하면 바꾸지 않는다(ADR-0012, 0016) |
| `scripts/` | 원본과 매핑 표를 정적 JSON으로 바꾸는 스크립트, 번들 예산 검사 | 예산 수치는 `bundle-budget.json`(ADR-0015) |
| `public/fallback/` | 3D 대체 정지 이미지 | 저사양 등급과 reduced-motion이 함께 쓴다(ADR-0006, 0007) |

## 구현 원칙

### 성능

- 라이브러리, 자산, animation을 추가할 때마다 번들 크기와 메인 스레드 비용을 먼저 따진다.
- animation은 `transform`과 `opacity` 위주로 만든다.
- 이미지는 WebP/AVIF로 쓰고 width/height를 명시한다.
- 폰트는 `font-display: swap`과 서브셋을 적용한다.
- 첫 화면 아래의 리소스는 lazy load한다(ADR-0005).
- PR은 번들 예산(`npm run budget`)과 모바일 Lighthouse CI(`npm run lhci`)를 통과해야 한다(ADR-0011, 0015).
- 3D는 `<Canvas frameloop="demand">`로 두고, GSAP `onUpdate`에서 `invalidate()`로 렌더를 요청한다. 파티클 morph는 vertex shader에서 보간한다(ADR-0002).

### 모션

- 모든 animation은 스토리 단계에 묶는다. 장식만을 위한 animation은 넣지 않는다.
- 버튼과 링크에는 hover, focus, active 상태를 둔다.
- 스크롤 animation이 콘텐츠 노출을 늦추지 않는다. 텍스트는 animation 없이도 읽을 수 있어야 한다.
- `prefers-reduced-motion`을 지원한다(ADR-0007).
- CSS scroll-driven animations는 요소의 기본 상태를 "보임"으로 두고, `@supports (animation-timeline: scroll())`와 `prefers-reduced-motion: no-preference` 안에서만 켠다(ADR-0003).

### 반응형

- 모바일 퍼스트로 만든다. 브레이크포인트는 360 / 768 / 1280 / 1920이다.
- 터치 타깃은 44×44px 이상, 모바일 본문 텍스트는 16px 이상이다.
- 가로 스크롤이 생기지 않는다.
- 모바일 첫 화면에 Primary CTA가 보인다.

### 시각

- 간격은 4/8px 그리드를 따른다.
- 폰트는 2종 이하로 쓴다(ADR-0009).
- 컬러는 브랜드 컬러, 강조색, 중립색의 역할을 나누고 60-30-10 비율을 지킨다.

### 접근성

- 텍스트 명도 대비는 WCAG AA 이상이다(본문 4.5:1, 큰 글씨 3:1).
- 이미지에는 alt가 있다.
- 키보드만으로 모든 요소를 조작할 수 있다.
- 색만으로 정보를 전달하지 않는다.
- 시맨틱 마크업과 헤딩 순서를 지킨다. H1은 하나만 쓴다.

### SEO와 공유

- 본문 텍스트는 HTML로 렌더링한다. WebGL canvas 안에 텍스트를 넣지 않는다.
- title, meta description, OG 이미지, Twitter 카드, favicon을 둔다.

### 데이터와 카피

- 모든 통계에는 출처를 표시한다.
- 결과는 "대체 확률"이 아니라 "AI 영향도"로 표현한다.
- 실존 정치인, 정당, 특정 집단을 겨냥하거나 비하하지 않는다.

## 문서 위치

문서는 누가 쓰는지, 언제 바뀌는지, 공개해도 되는지로 나눈다.

| 위치 | 담는 문서 | 기준 |
|---|---|---|
| `docs/decisions/` | ADR과 ADR 템플릿 | 코드가 따라야 하는 결정. accepted ADR은 고치지 않고 새 ADR로 대체한다 |
| `docs/architecture.md` | 라우트, 데이터 흐름, Server와 Client 경계, 외부 서비스 | 코드와 같은 PR에서 고친다 |
| `AGENTS.md` | 지켜야 할 규칙 | 짧게 쓰고 설명은 위 문서로 링크한다 |
| `planning/` | 목표, 방문자, 카피, 레퍼런스, WBS, 리스크 대장과 각 템플릿 | 코드와 따로 바뀌는 관리 문서. 별도 private 저장소다 |

- `planning/`은 `.gitignore`로 제외한다. `planning/`의 내용을 이 저장소에 커밋하지 않는다.
- 리스크 대응이 기술 결정으로 이어지면 그 결정은 ADR로 남기고, 리스크 대장에서 ADR을 링크한다.
