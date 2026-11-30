# 지금 상태와 다음 할 일

새로 이어받는 사람(또는 AI 도구)은 이 문서부터 읽는다. 작업을 끝낼 때마다 갱신한다. 마지막 갱신: 2026-11-30.

## 한눈에

| 항목 | 상태 |
|---|---|
| 배포 | https://hankkeut-gules.vercel.app/ (main push → Vercel 자동 배포) |
| 버전 | `v0.6.3` — 제품 마일스톤 SemVer, `/changelog` · `CHANGELOG.md` · 홈 새 버전 배너 ([ADR 0009](adr/0009-versioning-and-changelog.md)) |
| 저장소 | https://github.com/donghoon-dev/hankkeut |
| 문제 | 510개 (맞춤법 174, 띄어쓰기 168, 어휘 168). 처음 78개 이후 추가분 432개는 모두 원문 대조 검수를 거침([검수 기록](reviews/content/)). 3지선다 52개 |
| 학습·복습 | 학습 1회 = 3문제(약 1분), 영역 선택(`전체`/`맞춤법`/`띄어쓰기`/`어휘`, [ADR 0010](adr/0010-three-question-set-and-scope.md)), 라이트너 상자 9단계(1~180일), 새 문제 최소 1개 보장 + 난이도/인기 가중치([ADR 0011](adr/0011-bookmarks-sync-and-question-stats.md)), 끝까지 도전 모드 ([learning-design.md](product/learning-design.md)) |
| 화면·접근성 | 밝은·어두운 모드 WCAG AA 통과, 뒤로 가기 확인, 320px 해설 스크롤, 44px 터치 영역, 띄어쓰기 교정 기호(`∨`/`‿`), 조항 바로가기 링크, 문법 용어 24개 터치 풀이(`GlossaryText`), 내 단어장(`Wordbook`), 해설 오답률 배지 완료 ([design.md](product/design.md)) |
| 신고 | 해설 아래 링크 → GitHub 이슈, 라벨 `report` ([ADR 0007](adr/0007-report-via-github-issues.md)) |
| 로그인·동기화 | 코드·콘솔·Google OAuth 프로덕션 게시(`In production`)·`0001`/`0002` SQL 모두 완료, `/privacy` 반영. 실기기 로그인·동기화 동작 확인만 남음 ([ADR 0008](adr/0008-optional-login-supabase.md), [ADR 0011](adr/0011-bookmarks-sync-and-question-stats.md)) |
| 확인 | `npm test` 63개, `npm run lint`, `npm run content:check`, `npm run build` 통과 |

## 사람이 해야 하는 일 (콘솔)

- [x] Supabase 프로젝트 만들기 (서울, 자동 API 권한 끔, RLS 자동 켬)
- [x] SQL Editor에서 `supabase/migrations/0001_answer_events.sql` 실행
- [x] Google Cloud OAuth 클라이언트(Web) 생성 (`hankkeut`) → Supabase Google Provider 활성화·저장
- [x] Supabase → Authentication → URL Configuration: Site URL `https://hankkeut-gules.vercel.app`, Redirect URLs에 `https://hankkeut-gules.vercel.app/**`와 `http://localhost:3123/**`
- [x] Vercel 환경 변수 2개(`.env.example`) 넣고 다시 배포 (실서비스 홈 화면에 "기록 지키기" 카드 확인)
- [x] Google Auth Platform → Branding(`한 끗`, `https://hankkeut-gules.vercel.app/privacy`) 저장 후 Audience `Publish app` 완료 (`In production`)
- [ ] Supabase SQL Editor에서 `supabase/migrations/0003_unsure_stats.sql` 실행 (문제 통계에 "헷갈렸어요" 수 반영. 안 해도 앱은 예전처럼 동작)
- [x] Supabase SQL Editor에서 `supabase/migrations/0002_bookmarks_and_stats.sql` 실행 완료 (단어장 서버 동기화 + 문제별 오답률·가중치 집계 활성화, [ADR 0011](adr/0011-bookmarks-sync-and-question-stats.md))

`.env.local`은 만든 사람의 컴퓨터에만 있다. 다른 컴퓨터에서 로그인까지 띄우려면 Supabase 대시보드 → Project Settings → API에서 URL과 publishable 키를 다시 복사한다(둘 다 공개 값). DB 비밀번호는 앱이 쓰지 않고 어디에도 적어 두지 않았다. 필요하면 대시보드에서 재설정한다.

## 다음 작업 (우선순위 순)

1. **실기기 확인**: 실서비스(`https://hankkeut-gules.vercel.app/`)에서 Google 로그인 → 답 기록 + 단어장 기기 간 동기화 → 아이폰 PWA 복귀 동작을 확인한다(안 되면 이메일 6자리 코드 검토, ADR 0008).
2. **문제 다듬기**: 500문제 달성. 이제 양보다 질: 2지선다 기존 문제 중 헷갈리는 형태가 셋 이상인 것은 id를 유지한 채 보기를 늘리고, 오답률이 쌓이면 정답률 90%+·30%- 문제부터 재검수(정답률은 "헷갈렸어요" 답을 뺀 값, `unsure_count`)([pipeline.md](content/pipeline.md) 4단계). 추가는 [batch-workflow.md](content/batch-workflow.md) 순서로(`v1.0.0` 정식 기준).
3. **남은 다듬기(선택)**: Pretendard 글꼴 self-host 검토(오프라인 일관성), [첫 리뷰](reviews/2026-11-29-first-review.md) 잔여 항목.

열린 결정은 [docs/README.md "결정 필요"](README.md#결정-필요-열려-있는-질문).

## 알아 두면 좋은 것

- 학습 기록은 기기 `localStorage`의 `hankkeut:journal`(답 이벤트 + 기준점 + `userId`). 예전 키 `hankkeut:progress`는 첫 실행 때 기준점으로 옮기고 지우지 않는다. 구조를 바꾸면 `src/lib/journal.ts`의 `parseJournal`과 테스트를 함께 고친다.
- 기기 저장 보조 키: `hankkeut:scope`(마지막 학습 영역), `hankkeut:seen-version`(확인한 버전 노트), `hankkeut:bookmarks`(내 단어장 `v2` LWW, 로그인 시 `user_bookmarks`와 동기화), `hankkeut:endless-best`(끝까지 도전 영역별 최고 기록), `hankkeut:question-stats`(공개 문제 통계 캐시, TTL 1시간).
- 계정 전환 시 이전 계정의 기록과 단어장이 섞이지 않도록 `forUser()`와 `forBookmarksUser()`가 `userId`가 다르면 로컬 상태를 새로 시작한다([ADR 0008](adr/0008-optional-login-supabase.md), [ADR 0011](adr/0011-bookmarks-sync-and-question-stats.md)).
- 서비스 워커(`public/sw.js`, 현재 `v2`)는 `res.ok` 정상 응답만 캐시하고, 첫 방문 직후 `RegisterServiceWorker`가 `WARM_URLS` 메시지로 `/_next/static/` 자산을 미리 채운다([ADR 0004](adr/0004-pwa.md)).
- 출처 링크(`src/data/refs.ts`)는 국립국어원 원문 HTML에서 추출한 `#a번호` 앵커를 자동으로 붙인다. 새 조항을 추가할 때 `src/data/refs.test.ts`가 앵커 누락을 잡는다.
- 문제 id는 절대 바꾸지 않는다. 기기마다 복습 기록·단어장·문제 통계가 id에 묶여 있다.
- `AGENTS.md`의 Next.js 안내 블록은 `next dev`가 다시 써 넣는다. 지우지 않는다.
