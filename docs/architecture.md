# 아키텍처

이 문서는 ADR에 흩어진 결정을 한곳에 모은 개요다. 결정의 근거는 각 ADR에 있다. 코드 구조를 바꾸는 PR은 이 문서도 함께 고친다.

## 한눈에 보기

백엔드와 DB가 없는 Next.js 16.5 App Router 사이트다(ADR-0001, 0004). 데이터는 빌드 전에 스크립트가 만든 정적 JSON이다. 서버 연산은 비교 결과 페이지와 그 OG 이미지를 처음 요청받을 때만 일어나고, 결과는 저장해 재사용한다(ADR-0016).

## 라우트

| 경로 | 렌더링 | 내용 | ADR |
|---|---|---|---|
| `/` | 빌드 때 정적 생성 | 스토리 섹션 6개와 비교 도구 | 0008 |
| `/vs/[pair]` | 인기 조합은 빌드 때, 나머지는 첫 요청 때 생성 후 저장 | 비교 결과, 공유 카드, 출처 | 0016 |
| `/vs/[pair]/opengraph-image` | `/vs/[pair]`와 같음 | 결과별 OG 이미지 | 0010, 0016 |
| `/opengraph-image` | 빌드 때 정적 생성 | 랜딩페이지 OG 이미지 | — |

비교 완료율은 `/vs/` 경로의 페이지뷰 비율로 센다(ADR-0013).

## 데이터 흐름

```mermaid
flowchart LR
  raw["data/raw/<br/>ILO WP140 xlsx"] --> build["scripts/<br/>JSON 생성"]
  map["data/mapping/<br/>직업명·별칭·slug·ISCO"] --> build
  build --> index["src/data/<br/>색인 JSON"]
  build --> jobs["src/data/<br/>직업별 상세 JSON"]
  index --> tool["비교 도구<br/>(Client, 지연 로드)"]
  tool -- "직업 2~3개 선택 후 이동" --> result["/vs/[pair]<br/>(Server)"]
  jobs --> result
  jobs --> og["opengraph-image"]
```

- 색인은 검색, 초성 검색, 인기 직업 칩, 비슷한 직업 추천에 쓴다. 상세는 결과 페이지와 OG 이미지가 고른 직업만 읽는다(ADR-0017).
- 원본 점수는 ILO WP140의 ISCO-08 업무 단위 점수다. 업무 설명은 한국어로 번역하고 출처와 번역 면책 문구를 표시한다(ADR-0014).
- 한국어 직업명은 인기 직업 30~50개를 ISCO-08에 직접 매핑한다(ADR-0012).

## Server와 Client 경계

기본은 Server Component다. 브라우저 API나 상호작용이 필요한 부분만 Client Component로 만든다.

| 부분 | 종류 | 불러오는 시점 | ADR |
|---|---|---|---|
| 섹션 본문 텍스트 | Server | 첫 HTML에 포함 | 0008 |
| CSS scroll-driven animation | CSS | 첫 HTML에 포함 | 0003 |
| GSAP ScrollTrigger 연출 | Client | 첫 화면 | 0003 |
| 3D 장면(R3F) | Client, `ssr: false` | Hero 헤드라인이 그려진 뒤 | 0002, 0005, 0006 |
| 비교 도구 | Client | 섹션이 화면에 가까워질 때 | 0005, 0010 |
| 결과 페이지 본문 | Server | 첫 HTML에 포함 | 0016 |
| 공유 버튼 | Client | 결과 페이지 | 0010 |
| Analytics, Speed Insights | Client | layout | 0013 |

## 성능 장치

- 3D는 `frameloop="demand"`로 두고 GSAP `onUpdate`에서 `invalidate()`로 렌더를 요청한다(ADR-0002).
- 기기 등급에 따라 3D 품질을 낮추고, 저사양 기기와 reduced-motion에서는 `public/fallback/`의 정지 이미지로 바꾼다(ADR-0006, 0007).
- PR마다 번들 예산과 모바일 Lighthouse CI를 검사한다. 첫 화면 JS 220KB, 지연 로드 chunk 300KB, 비교 도구 chunk 60KB(gzip)다(ADR-0011, 0015).

## 외부 서비스

| 서비스 | 쓰임 | 플랜 |
|---|---|---|
| Vercel | 호스팅, Preview 배포, `main` merge 시 프로덕션 배포 | Hobby |
| Vercel Web Analytics, Speed Insights | 페이지뷰, Real Experience Score | Hobby(ADR-0013) |
| GitHub Actions | 번들 예산, Lighthouse CI | 무료(public 저장소) |
