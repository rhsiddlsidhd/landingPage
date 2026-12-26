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

AI와 일자리를 다루는 스크롤 스토리텔링 랜딩페이지다. 취준생과 학생이 관심 직업 1~3개의 AI 영향도를 보고 비교하며 공유한다.

## 규칙과 결정의 위치

- 코드 규칙과 작업 skill은 git에 올리지 않고 로컬 `.claude/rules/`, `.claude/skills/`에 둔다. `.claude/rules/`가 없으면 작업 전에 사용자에게 복원을 요청한다.
- 기술 결정과 근거는 `docs/adr/`에 있다. 구조, 의존성, 성능 기준을 바꾸기 전에 `docs/adr/README.md` 목차에서 관련 ADR을 찾아 읽는다.
- 성능이 1순위다. PR은 번들 예산(`npm run budget`)과 모바일 Lighthouse CI(`npm run lhci`)를 통과해야 한다.
- `main`의 필수 검사 목록은 ruleset `protect-main`이 원본이다. workflow에 path 필터를 넣으면 필수 검사가 돌지 않아 PR이 막히므로 함께 확인한다.
