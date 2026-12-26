# AI 시대, 내 직업은?

> 관심 직업 1~3개의 AI 영향도를 업무 단위로 보고 비교하는 스크롤 스토리텔링 랜딩페이지

- [AI 시대, 내 직업은? 배포 사이트](https://ai-jobs-vs.vercel.app)
- [간호사와 중·고등 교사 비교 결과 예시](https://ai-jobs-vs.vercel.app/jobs?j=nurse,secondary-teacher)

![AI 시대, 내 직업은? 미리보기](https://ai-jobs-vs.vercel.app/opengraph-image)

## 주요 기능

- **직업 비교**: 직업 64개를 직업명, 별칭, 초성으로 검색해 최대 3개까지 고르고, 업무별 AI 영향도를 점수와 라벨로 비교
- **결과 공유**: 선택한 직업을 정렬해 `/jobs?j=` 주소 하나로 통일하고, 결과마다 OG 이미지를 생성. Web Share API를 쓸 수 없으면 링크 복사로 대체
- **3D 스크롤 연출**: 하나의 Canvas에서 직업 아이콘 파티클과 업무 블록을 GSAP ScrollTrigger로 스크롤에 연동
- **기기별 품질 조절**: 메모리와 CPU 코어 수로 파티클 수와 해상도를 정하고, 저사양 기기나 `prefers-reduced-motion` 환경에서는 3D 코드를 받지 않고 정지 이미지를 표시
- **성능 검사 자동화**: PR마다 번들 예산(첫 로드 JS 220KB, 지연 chunk 300KB, gzip 기준)과 모바일 Lighthouse 성능 점수 90점 이상을 검사

## 기술 스택

- **Language**: TypeScript
- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS 4, Three.js, React Three Fiber, GSAP
- **Etc**: Vercel, GitHub Actions, Playwright, Lighthouse CI, ESLint, Prettier

## 아키텍처

백엔드와 DB 없이 정적 JSON으로 동작합니다. `data/`의 원본과 매핑 CSV를 `scripts/`가 `src/data/`의 JSON으로 변환하고, 생성된 JSON은 커밋합니다. CI는 JSON을 다시 생성해 커밋된 내용과 같은지 확인합니다.

`src/proxy.ts`는 결과 주소를 렌더링 전에 검사해 잘못된 선택은 404로, 순서가 다른 주소는 정렬된 주소로 보냅니다. 인기 직업 10개의 단독·2개 조합 결과는 빌드할 때 만들고, 나머지는 첫 요청 때 생성합니다.

```
├── data/
│   ├── raw/          # ILO 원본 데이터와 출처
│   └── mapping/      # 직업과 ISCO-08 코드 매핑, 업무 한국어 번역
├── scripts/          # 데이터·파티클·OG 폰트 생성, 번들 예산 검사
├── e2e/              # Playwright 테스트
├── public/           # 파티클 좌표, 3D 대체 이미지
└── src/
    ├── app/          # 라우트, 메타데이터, OG 이미지
    ├── sections/     # 랜딩페이지 섹션 6개
    ├── features/
    │   └── compare/  # 직업 검색·선택, 비교 결과, 공유
    ├── three/        # 3D 장면, 셰이더, 품질 등급
    ├── components/   # 공통 UI
    ├── lib/          # 주소 검증, 데이터 조회, 영향도 라벨
    ├── data/         # 생성된 직업 JSON
    └── proxy.ts      # 결과 주소 검사와 rewrite
```

## 시작하기

### 요구 환경

- Node.js 24 (CI 기준)

### 설치 및 실행

```bash
npm ci
npm run dev
```

환경변수 없이 `http://localhost:3000`에서 실행됩니다.

커밋할 때 staged 파일을 검사하려면 pre-commit 훅을 켭니다(선택).

```bash
git config core.hooksPath .githooks
```

### 검사

```bash
# 정적 검사와 단위 테스트
npm run typecheck
npm run lint
npm run format:check
npm test

# 빌드 결과 검사
npm run build
npm run budget
npm run lhci

# E2E 테스트 (빌드 후 실행)
npx playwright install chromium webkit
npm run test:perf
```

### 데이터 수정

`data/mapping/`의 CSV를 고친 뒤 JSON을 다시 생성하고 검사합니다. 열 구성과 번역 규칙은 [매핑 데이터 안내](data/mapping/README.md)에 있습니다.

```bash
npm run data:build
npm run data:check
```

## 데이터 출처

AI 영향도는 [ILO Working Paper 140](https://doi.org/10.54394/HETP0387)(Gmyrek 외, 2025)의 직업별 생성형 AI 노출 점수를 사용하며, 원본은 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)으로 배포됩니다. 점수는 AI가 업무를 수행할 수 있는 기술적 잠재력을 뜻하며, 일자리가 사라진다는 예측이 아닙니다.

업무 문장의 한국어 번역과 데이터 가공은 이 프로젝트에서 했으며 ILO가 검토하거나 보증하지 않았습니다. 변경 사항과 면책 문구 전문은 [ILO 데이터 출처 문서](data/raw/SOURCE.md)에 있습니다.
