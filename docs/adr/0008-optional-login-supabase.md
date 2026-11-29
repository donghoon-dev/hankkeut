# 0008. 선택형 로그인: Supabase + Google, 답 기록(이벤트 로그) 동기화

- 날짜: 2026-11-29
- 구분: 개발·제품
- 상태: 채택 (구현 중). [ADR 0002](0002-local-first-no-login.md)를 보완한다.

## 상황

지금은 학습 기록이 기기 브라우저에만 있다([ADR 0002](0002-local-first-no-login.md)). 그래서 생기는 문제가 셋이다.

- 아이폰 홈 화면 앱을 지우거나 브라우저 데이터를 정리하면 기록이 사라진다.
- 폰과 PC에서 기록이 따로 논다.
- 아이폰에서는 Safari와 홈 화면 앱의 저장 공간이 다르다.

다만 "가입 없이 바로 시작"은 지켜야 한다.

## 선택지

**만드는 방식**
1. **Supabase**: 로그인(Auth)과 Postgres를 함께 제공한다. 무료 범위로 충분하다. 행 단위 보안(Row Level Security, RLS)으로 "자기 기록만 읽고 쓰기"를 DB에서 강제한다.
2. Auth.js + Neon Postgres + Next.js API: 모두 직접 만든다. 배울 거리는 많지만 작업량이 크다.

**동기화 방식**
1. **답 기록(이벤트 로그)**: 답 하나하나를 고유 id와 함께 쌓는다. 복습 상태는 이 기록을 처음부터 다시 계산해서 만든다.
2. 상태 스냅숏: 기기의 `Progress`를 통째로 올린다. 단순하지만, 두 기기에서 따로 풀면 한쪽이 덮어써진다.

## 결정

Supabase + Google 로그인 + 이벤트 로그.

- **비회원이 기본이다.** 로그인 없이 지금처럼 쓴다. 로그인은 "기록 지키기"로 선택하게 한다.
- **기기 안에서도 이벤트를 쌓는다.** 비회원일 때도 답을 이벤트로 저장해 두면, 가입할 때 그대로 올리기만 하면 된다.
- **멱등성(Idempotency)**: 이벤트 id(UUID)는 기기에서 만든다. 서버는 id가 기본 키라 같은 이벤트가 두 번 와도 한 번만 저장한다(`on conflict do nothing`). 네트워크가 끊겨서 다시 보내도 중복이 생기지 않는다.
- **충돌이 없다.** 두 기기의 이벤트를 합쳐 날짜·시간순으로 다시 계산하면 같은 결과가 나온다. 이벤트는 수정하거나 지우지 않는다(추가 전용, append-only).
- **기존 기록은 기준점(baseline)으로 옮긴다.** 이벤트 도입 전의 `Progress`는 답 단위 기록이 없다. 그래서 가입할 때 한 번 기준점으로 올리고, 그 위에 이벤트를 다시 계산한다. 기준점이 여러 개면(두 기기에서 각각 비회원으로 쓰다 가입) 문제마다 더 많이 푼 쪽을, 날짜마다 더 큰 값을 쓴다.
- **계정 전환 분리와 포그라운드 동기화.** 저널에 마지막 동기화 계정(`userId`)을 남겨, 비회원 첫 로그인과 같은 계정 재로그인은 기록을 그대로 이어 쓰고, 다른 Google 계정으로 바꿀 때는 이전 계정의 이벤트와 UUID가 섞이지 않게 로컬 저널을 새로 시작한다. 앱으로 다시 돌아올 때(`visibilitychange`)와 진행 중 동기화가 끝난 직후 재시도(`rerun`)로 기기 간 누락을 막는다.

**데이터 구조 (초안)**

| 테이블 | 열 | RLS |
|---|---|---|
| `answer_events` | `id uuid PK`, `user_id uuid → auth.users`, `set_id uuid`, `question_id text`, `correct bool`, `unsure bool`, `day date`(기기 현지 날짜), `answered_at timestamptz`, `created_at` | 본인 것만 select·insert. update·delete 없음 |
| `baselines` | `user_id`, `device_id`, `progress jsonb`, `created_at` | 본인 것만 select·insert |

## 결과

- 화면에서 회원과 비회원의 차이를 알려 준다. 비회원 기록은 이 기기에만 있고 지워질 수 있으며, 다른 기기에서는 볼 수 없다.
- 로그인한 사람의 기록이 서버에 남는다. 문제별 정답률 같은 운영 신호를 나중에 여기서 볼 수 있다([pipeline.md](../content/pipeline.md) ⑥).
- 기기 저장 용량: 이벤트 하나에 약 100바이트, 하루 10개 안팎이라 1년에 약 0.4MB다. 문제없다.
- 비용: Supabase 무료 범위(DB 500MB, 월간 활성 사용자 5만 명)다. 넘을 일이 생기면 다시 본다.
- 다시 볼 조건: 카카오 로그인 요청이 있을 때(Supabase에서 추가할 수 있다). 이벤트가 많아져 다시 계산하는 게 느려질 때(기준점을 주기적으로 새로 만든다).

## 설정 순서 (콘솔에서 사람이 한다)

1. Supabase 프로젝트: 리전 서울, "Grant API access to new tables automatically" 끔, "Enable RLS automatically" 켬.
2. `supabase/migrations/0001_answer_events.sql`을 SQL Editor에서 실행한다.
3. Google Cloud에서 OAuth 클라이언트(Web)를 만든다. 리디렉션 URI는 `https://<project-ref>.supabase.co/auth/v1/callback`. Client ID와 secret은 Supabase → Authentication → Providers → Google에만 넣는다.
4. Supabase → Authentication → URL Configuration: Site URL과 Redirect URLs에 배포 주소와 `http://localhost:3123/**`를 넣는다.
5. Vercel 환경 변수 두 개(`.env.example`)를 넣고 다시 배포한다.

DB 비밀번호와 secret 키는 앱이 쓰지 않는다. 저장소나 대화에 두지 않는다.

## 구현

| 파일 | 역할 |
|---|---|
| `src/lib/journal.ts` | 답 기록(이벤트)과 기준점, 다시 계산(replay), 합치기 |
| `src/lib/store.ts` | journal을 React에 연결, 학습 1회를 이벤트로 저장 |
| `src/lib/sync.ts` | 로그인 상태, 올리기·받기·합치기 |
| `src/components/Account.tsx` | 홈 화면의 "기록 지키기" 카드 |

**확인 필요**: 아이폰 홈 화면 앱(PWA)에서 Google 로그인 후 앱으로 돌아오는지 실기기에서 확인한다. Safari로 돌아가 버리면 PWA와 Safari의 저장 공간이 달라 로그인이 앱에 반영되지 않을 수 있다. 그 경우 이메일 6자리 코드 로그인을 대안으로 검토한다.
