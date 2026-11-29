# 한끗 (작업명)

> 하루 2분, 한 끗 다른 우리말

맞춤법·띄어쓰기·어휘를 하루 6문제씩 익히는 웹앱. 모든 해설에 국립국어원 출처(「한글 맞춤법」·「표준어 규정」·「표준국어대사전」)가 붙어 있고, 연속 학습 일수와 잔디로 매일 돌아오게 한다. 홈 화면에 설치하면 앱처럼 쓸 수 있다(PWA).

- 기획과 결정: [docs/](docs/README.md)
- 지금 상태와 다음 할 일: [docs/status.md](docs/status.md)
- AI 도구 작업 규칙: [AGENTS.md](AGENTS.md) (도구 공통. `CLAUDE.md`는 이 파일을 가리키기만 한다)
- 문제 작성 규칙: [docs/content/style-guide.md](docs/content/style-guide.md)

## 실행

```bash
npm install
npm run dev
```

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 (http://localhost:3000) |
| `npm test` | 학습 로직 테스트 (vitest) |
| `npm run content:check` | 문제 JSON 검증 |
| `npm run content:merge -- <영역>` | 검수한 초안 합치기 ([batch-workflow.md](docs/content/batch-workflow.md)) |
| `npm run build` | 검증 후 production 빌드 |
| `npm run lint` | ESLint |

서비스 워커는 production 빌드에서만 등록된다. PWA를 확인하려면 `npm run build && npm start`.

선택형 로그인(Supabase)을 쓰려면 `.env.example`을 `.env.local`로 복사해 값을 채운다. 없으면 로그인 카드만 숨고 나머지는 그대로 동작한다.

## 구조

```
content/questions/   문제 은행 (spelling, spacing, vocab).json
content/drafts/      초안·검수 작업 폴더 (Git 제외)
scripts/             콘텐츠 검증·초안 합치기 스크립트
src/app/             페이지, 매니페스트, 아이콘
src/components/      화면 (Home, Quiz, Result, Grass, InstallHint, Account)
src/data/            문제 타입, 출처 URL 생성, 로더
src/lib/             학습 로직 (간격 반복, 연속 학습, 잔디), 답 기록(journal), 동기화(sync), 신고 링크
public/sw.js         서비스 워커
supabase/migrations/ DB 테이블·권한·RLS (Supabase SQL Editor에서 실행)
docs/                기획, 설계, 의사결정 기록(ADR), 진행 기록
```

## 배포

Vercel에 GitHub 저장소를 연결하면 main 푸시마다 자동 배포된다. 환경 변수는 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 두 개다(둘 다 공개 값). 설정 순서는 [ADR 0008](docs/adr/0008-optional-login-supabase.md).
