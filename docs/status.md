# 지금 상태와 다음 할 일

새로 이어받는 사람(또는 AI 도구)은 이 문서부터 읽는다. 작업을 끝낼 때마다 갱신한다. 마지막 갱신: 2026-11-29.

## 한눈에

| 항목 | 상태 |
|---|---|
| 배포 | https://hankkeut-gules.vercel.app/ (main push → Vercel 자동 배포) |
| 버전 | `v0.5.0` — 제품 마일스톤 SemVer, `/changelog` · `CHANGELOG.md` · 홈 새 버전 배너 ([ADR 0009](adr/0009-versioning-and-changelog.md)) |
| 저장소 | https://github.com/donghoon-dev/hankkeut |
| 문제 | 197개 (맞춤법 76, 띄어쓰기 59, 어휘 62). 2026-11-29 추가분 119개는 원문 대조 검수를 거침 |
| 학습·복습 | 학습 1회 = 3문제(약 1분), 영역 선택(`전체`/`맞춤법`/`띄어쓰기`/`어휘`, [ADR 0010](adr/0010-three-question-set-and-scope.md)), 라이트너 상자 9단계(1~180일), 새 문제 최소 1개 보장, 끝까지 도전 모드 ([learning-design.md](product/learning-design.md)) |
| 화면·접근성 | 밝은·어두운 모드 WCAG AA 통과, 뒤로 가기 확인, 320px 해설 스크롤, 44px 터치 영역, 띄어쓰기 교정 기호(`∨`/`‿`), 조항 바로가기 링크, 문법 용어 24개 터치 풀이(`GlossaryText`), 내 단어장(`Wordbook`) 완료 ([design.md](product/design.md)) |
| 신고 | 해설 아래 링크 → GitHub 이슈, 라벨 `report` ([ADR 0007](adr/0007-report-via-github-issues.md)) |
| 로그인 | 코드·콘솔·Google OAuth 프로덕션 게시(`In production`) 완료, `/privacy` 반영. 실기기(PC·아이폰 PWA) 로그인 동작 확인만 남음 ([ADR 0008](adr/0008-optional-login-supabase.md)) |
| 확인 | `npm test` 57개, `npm run lint`, `npm run content:check`, `npm run build` 통과 |

## 사람이 해야 하는 일 (콘솔)

선택형 로그인을 켜기 위한 콘솔 설정을 모두 마쳤다. 자세한 순서는 [ADR 0008 "설정 순서"](adr/0008-optional-login-supabase.md#설정-순서-콘솔에서-사람이-한다).

- [x] Supabase 프로젝트 만들기 (서울, 자동 API 권한 끔, RLS 자동 켬)
- [x] SQL Editor에서 `supabase/migrations/0001_answer_events.sql` 실행
- [x] Google Cloud OAuth 클라이언트(Web) 생성 (`hankkeut`) → Supabase Google Provider 활성화·저장
- [x] Supabase → Authentication → URL Configuration: Site URL `https://hankkeut-gules.vercel.app`, Redirect URLs에 `https://hankkeut-gules.vercel.app/**`와 `http://localhost:3123/**`
- [x] Vercel 환경 변수 2개(`.env.example`) 넣고 다시 배포 (실서비스 홈 화면에 "기록 지키기" 카드 확인)
- [x] Google Auth Platform → Branding(`한 끗`, `https://hankkeut-gules.vercel.app/privacy`) 저장 후 Audience `Publish app` 완료 (`In production`)

`.env.local`은 만든 사람의 컴퓨터에만 있다. 다른 컴퓨터에서 로그인까지 띄우려면 Supabase 대시보드 → Project Settings → API에서 URL과 publishable 키를 다시 복사한다(둘 다 공개 값). DB 비밀번호는 앱이 쓰지 않고 어디에도 적어 두지 않았다. 필요하면 대시보드에서 재설정한다.

## 다음 작업 (우선순위 순)

1. **6단계 — 단어장 서버 동기화 + 전체 오답률 표시 + 난이도/인기 기반 출제 우선순위 자동 조정** (`v0.6.0` 예정): 백엔드 스키마·집계 방식 결정 후 `0002` SQL 마이그레이션과 클라이언트 연동 진행.
2. **병행/상시**: 실기기(PC·아이폰 PWA) Google 로그인 동작 확인(안 되면 이메일 6자리 코드 검토, ADR 0008), [batch-workflow.md](content/batch-workflow.md)로 문제 늘리기, Pretendard 글꼴 self-host 검토.

열린 결정은 [docs/README.md "결정 필요"](README.md#결정-필요-열려-있는-질문).

## 알아 두면 좋은 것

- 학습 기록은 기기 `localStorage`의 `hankkeut:journal`(답 이벤트 + 기준점 + `userId`). 예전 키 `hankkeut:progress`는 첫 실행 때 기준점으로 옮기고 지우지 않는다. 구조를 바꾸면 `src/lib/journal.ts`의 `parseJournal`과 테스트를 함께 고친다.
- 기기 전용 설정·보조 저장 키: `hankkeut:scope`(마지막 학습 영역), `hankkeut:seen-version`(확인한 버전 노트), `hankkeut:bookmarks`(내 단어장, 추후 Supabase 동기화 대상), `hankkeut:endless-best`(끝까지 도전 영역별 최고 기록).
- 계정 전환 시 이전 계정의 기록과 이벤트 UUID가 섞이지 않도록 `forUser()`가 `userId`가 다르면 로컬 저널을 새로 시작한다([ADR 0008](adr/0008-optional-login-supabase.md)).
- 서비스 워커(`public/sw.js`, 현재 `v2`)는 `res.ok` 정상 응답만 캐시하고, 첫 방문 직후 `RegisterServiceWorker`가 `WARM_URLS` 메시지로 `/_next/static/` 자산을 미리 채운다([ADR 0004](adr/0004-pwa.md)).
- 출처 링크(`src/data/refs.ts`)는 국립국어원 원문 HTML에서 추출한 `#a번호` 앵커를 자동으로 붙인다. 새 조항을 추가할 때 `src/data/refs.test.ts`가 앵커 누락을 잡는다.
- 문제 id는 절대 바꾸지 않는다. 기기마다 복습 기록과 단어장이 id에 묶여 있다.
- `AGENTS.md`의 Next.js 안내 블록은 `next dev`가 다시 써 넣는다. 지우지 않는다.
