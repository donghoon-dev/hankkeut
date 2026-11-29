# 한끗 작업 규칙 (AI 도구 공통)

이 파일이 AI 코딩 도구(Claude Code, Codex, Cursor, Gemini 등)에 주는 유일한 규칙이다. 도구별 파일(`CLAUDE.md` 등)은 이 파일을 가리키기만 한다. 규칙은 여기에만 쓴다.

맞춤법·띄어쓰기·어휘 학습 웹앱. 전체 안내는 `README.md`, 기획과 결정은 `docs/README.md`.
**지금 상태와 다음 할 일은 `docs/status.md`부터 읽는다.**

**만든 사람이 매일 쓰려고 만든 개인 앱이다.** 수익, 마케팅, 실험 중단 기준으로 판단하거나 제안하지 않는다. 판단 기준은 "매일 쓰고 싶은가": 콘텐츠의 정확성과 양, 복습 흐름, 마찰.

## 문서가 먼저다

- 기획, 제품, 개발 결정은 모두 `docs/`에 남긴다. 결정은 `docs/adr/`에 ADR로 쓰고 목록을 갱신한다.
- 코드나 콘텐츠 규칙을 바꾸면 **같은 커밋에서** 관련 문서도 고친다.
- 사용자에게 물어야 할 결정은 `docs/README.md`의 "결정 필요"에 올린다. 백엔드 설계 결정(저장소, 동기화, 수집 API, 멱등성, 데이터 보관 등)은 혼자 정하지 말고 선택지와 추천을 들고 묻는다. 배울 거리가 있으면 함께 설명한다.
- 작업한 날은 `docs/journal.md`에 한두 줄 남긴다. 작업을 끝낼 때 `docs/status.md`를 갱신한다.
- 대화나 도구 메모리에만 있는 사실을 남기지 않는다. 다음 작업자가 알아야 하면 저장소에 쓴다.

## 콘텐츠

- 문제는 `content/questions/*.json`. 규칙은 `docs/content/style-guide.md`. 고친 뒤 `npm run content:check`.
- 출처는 국립국어원 자료 세 가지만 ([ADR 0006](docs/adr/0006-official-sources-only.md)). 출처 없는 문제는 넣지 않는다.
- 어휘는 실제로 많이 쓰이는 말만. 뜻(words)과 예문 필수.
- 문제 id는 바꾸지 않는다 (사용자 복습 기록이 묶여 있음).
- 여러 문제를 한꺼번에 추가할 때는 `docs/content/batch-workflow.md`(초안 → 원문 대조 검수 → 합치기)를 따른다.

## 화면 문구

- 단위는 "학습 1회". "판" 같은 게임식 표현 금지. 해요체.
- 자세한 원칙: `docs/product/design.md`

## 비밀 값

- 앱이 쓰는 값은 공개 값 두 개뿐이다(`.env.example`). DB 비밀번호, Supabase secret·service_role 키, Google client secret은 저장소·대화·로그에 두지 않는다. `.env.local`은 커밋하지 않는다.

## 확인과 커밋

- 변경 후 `npm test`, `npm run lint`, `npm run build`.
- 커밋 메시지는 짧은 영어 한 줄. AI 작성 표시(Co-Authored-By, "Generated with ..." 등)를 넣지 않는다.
- main에 push하면 Vercel이 자동 배포한다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
