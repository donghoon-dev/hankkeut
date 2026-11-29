# 지금 상태와 다음 할 일

새로 이어받는 사람(또는 AI 도구)은 이 문서부터 읽는다. 작업을 끝낼 때마다 갱신한다. 마지막 갱신: 2026-11-29.

## 한눈에

| 항목 | 상태 |
|---|---|
| 배포 | https://hankkeut-gules.vercel.app/ (main push → Vercel 자동 배포) |
| 저장소 | https://github.com/donghoon-dev/hankkeut |
| 문제 | 197개 (맞춤법 76, 띄어쓰기 59, 어휘 62). 2026-11-29 추가분 119개는 원문 대조 검수를 거침 |
| 복습 | Leitner 상자 9단계(1~180일), 영역마다 하루 새 문제 1개 보장, 틀린 문제 한 번 더 ([learning-design.md](product/learning-design.md)) |
| 신고 | 해설 아래 링크 → GitHub 이슈, 라벨 `report` ([ADR 0007](adr/0007-report-via-github-issues.md)) |
| 로그인 | 코드 완료, **콘솔 설정 전이라 화면에서 숨겨져 있음** ([ADR 0008](adr/0008-optional-login-supabase.md)) |
| 확인 | `npm test` 33개, lint, build 통과 |

## 사람이 해야 하는 일 (콘솔)

선택형 로그인을 켜려면 아래가 필요하다. 자세한 순서는 [ADR 0008 "설정 순서"](adr/0008-optional-login-supabase.md#설정-순서-콘솔에서-사람이-한다).

- [x] Supabase 프로젝트 만들기 (서울, 자동 API 권한 끔, RLS 자동 켬)
- [ ] SQL Editor에서 `supabase/migrations/0001_answer_events.sql` 실행
- [ ] Google Cloud OAuth 클라이언트(Web). 리디렉션 URI: `https://<project-ref>.supabase.co/auth/v1/callback`. Client ID·secret은 Supabase → Authentication → Providers → Google에만
- [ ] Supabase → Authentication → URL Configuration: Site URL `https://hankkeut-gules.vercel.app`, Redirect URLs에 그 주소와 `http://localhost:3123/**`
- [ ] Vercel 환경 변수 2개(`.env.example`) 넣고 다시 배포

`.env.local`은 만든 사람의 컴퓨터에만 있다. 다른 컴퓨터에서 로그인까지 띄우려면 Supabase 대시보드 → Project Settings → API에서 URL과 publishable 키를 다시 복사한다(둘 다 공개 값). DB 비밀번호는 앱이 쓰지 않고 어디에도 적어 두지 않았다. 필요하면 대시보드에서 재설정한다.

## 다음 작업 (우선순위 순)

1. **로그인 실제 확인** (콘솔 설정 뒤): 로그인 → 기존 기록이 올라가는지 → 다른 기기에서 보이는지. 특히 아이폰 홈 화면 앱(PWA)에서 Google 로그인 후 앱으로 돌아오는지. 안 되면 이메일 6자리 코드 로그인을 검토한다(ADR 0008 "확인 필요").
2. **화면 마찰** ([첫 리뷰 3순위](reviews/2026-11-29-first-review.md#3순위-화면과-마찰)): 밝은 모드 색 대비, 뒤로 가기가 학습을 버리고 앱을 닫음, 320px에서 해설이 버튼에 가림, 결과 화면에 내가 고른 답, 잔디 1단계가 안 보임, 44px 미만 터치 영역.
3. **문제 더 늘리기**: [batch-workflow.md](content/batch-workflow.md) 순서로. 지금 양이면 하루 1회 기준 맞춤법이 약 6~10주 분량.
4. **출처 링크가 조항으로 바로 가게** (첫 리뷰 1순위 3번). 지금은 규정 첫 페이지로 간다.

열린 결정은 [docs/README.md "결정 필요"](README.md#결정-필요-열려-있는-질문).

## 알아 두면 좋은 것

- 학습 기록은 기기 `localStorage`의 `hankkeut:journal`(답 이벤트 + 기준점). 예전 키 `hankkeut:progress`는 첫 실행 때 기준점으로 옮기고 지우지 않는다. 구조를 바꾸면 `src/lib/journal.ts`의 `parseJournal`과 테스트를 함께 고친다.
- 문제 id는 절대 바꾸지 않는다. 기기마다 복습 기록이 id에 묶여 있다.
- `AGENTS.md`의 Next.js 안내 블록은 `next dev`가 다시 써 넣는다. 지우지 않는다.
