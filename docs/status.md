# 지금 상태와 다음 할 일

새로 이어받는 사람(또는 AI 도구)은 이 문서부터 읽는다. 작업을 끝낼 때마다 갱신한다. 마지막 갱신: 2026-11-29.

## 한눈에

| 항목 | 상태 |
|---|---|
| 배포 | https://hankkeut-gules.vercel.app/ (main push → Vercel 자동 배포) |
| 저장소 | https://github.com/donghoon-dev/hankkeut |
| 문제 | 197개 (맞춤법 76, 띄어쓰기 59, 어휘 62). 2026-11-29 추가분 119개는 원문 대조 검수를 거침 |
| 복습 | Leitner 상자 9단계(1~180일), 영역마다 하루 새 문제 1개 보장, 틀린 문제 한 번 더 ([learning-design.md](product/learning-design.md)) |
| 화면·접근성 | 밝은·어두운 모드 WCAG AA 통과, 뒤로 가기 확인, 320px 해설 스크롤, 44px 터치 영역, 띄어쓰기 교정 기호(`∨`/`‿`), 조항 바로가기 링크 완료 ([design.md](product/design.md)) |
| 신고 | 해설 아래 링크 → GitHub 이슈, 라벨 `report` ([ADR 0007](adr/0007-report-via-github-issues.md)) |
| 로그인 | 코드·콘솔·Google OAuth 프로덕션 게시(`In production`) 완료, `/privacy` 반영. 실기기(PC·아이폰 PWA) 로그인 동작 확인만 남음 ([ADR 0008](adr/0008-optional-login-supabase.md)) |
| 확인 | `npm test` 46개, `npm run lint`, `npm run content:check`, `npm run build` 통과 |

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

1. **로그인 실제 확인**: 실서비스(`https://hankkeut-gules.vercel.app/`)에서 Google 로그인 → 기존 기록이 올라가는지 → 다른 기기에서 보이는지 → 앱 복귀 시 자동 동기화되는지 확인한다. 특히 아이폰 홈 화면 앱(PWA)에서 Google 로그인 후 앱으로 돌아오는지 확인한다. 안 되면 이메일 6자리 코드 로그인을 검토한다(ADR 0008 "확인 필요").
2. **문제 더 늘리기**: [batch-workflow.md](content/batch-workflow.md) 순서로. 지금 양이면 하루 1회 기준 맞춤법이 약 6~10주 분량.
3. **남은 화면·품질 다듬기** (선택): 문법 용어(의존 명사, 보조 용언 등) 한 줄 풀이, Pretendard 글꼴 self-host 검토(오프라인 일관성), [첫 리뷰](reviews/2026-11-29-first-review.md) 잔여 항목.

열린 결정은 [docs/README.md "결정 필요"](README.md#결정-필요-열려-있는-질문).

## 알아 두면 좋은 것

- 학습 기록은 기기 `localStorage`의 `hankkeut:journal`(답 이벤트 + 기준점 + `userId`). 예전 키 `hankkeut:progress`는 첫 실행 때 기준점으로 옮기고 지우지 않는다. 구조를 바꾸면 `src/lib/journal.ts`의 `parseJournal`과 테스트를 함께 고친다.
- 계정 전환 시 이전 계정의 기록과 이벤트 UUID가 섞이지 않도록 `forUser()`가 `userId`가 다르면 로컬 저널을 새로 시작한다([ADR 0008](adr/0008-optional-login-supabase.md)).
- 서비스 워커(`public/sw.js`, 현재 `v2`)는 `res.ok` 정상 응답만 캐시하고, 첫 방문 직후 `RegisterServiceWorker`가 `WARM_URLS` 메시지로 `/_next/static/` 자산을 미리 채운다([ADR 0004](adr/0004-pwa.md)).
- 출처 링크(`src/data/refs.ts`)는 국립국어원 원문 HTML에서 추출한 `#a번호` 앵커를 자동으로 붙인다. 새 조항을 추가할 때 `src/data/refs.test.ts`가 앵커 누락을 잡는다.
- 문제 id는 절대 바꾸지 않는다. 기기마다 복습 기록이 id에 묶여 있다.
- `AGENTS.md`의 Next.js 안내 블록은 `next dev`가 다시 써 넣는다. 지우지 않는다.
