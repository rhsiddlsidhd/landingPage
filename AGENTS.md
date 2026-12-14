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

## 규칙과 결정의 위치

프로젝트 규칙, 아키텍처 결정(ADR), 성능 기준, 용어집, 리뷰 체크리스트는 저장소 밖의 로컬 메모리에 있다. 작업 전에 색인 `~/.claude/projects/C--dev-projects-landingPage/memory/MEMORY.md`를 읽고, 작업에 맞는 파일을 연다. 이 파일에 규칙을 다시 쓰지 않는다.

- `planning/`은 별도 private 저장소이고 `.gitignore`로 제외한다. 그 내용을 이 저장소에 커밋하지 않는다.
- 성능이 1순위다. PR은 번들 예산(`npm run budget`)과 모바일 Lighthouse CI(`npm run lhci`)를 통과해야 한다.
