# 0011. 단어장 서버 동기화와 문제별 오답률·가중치 출제 알고리즘

- 날짜: 2026-11-29
- 구분: 개발·제품
- 상태: 채택

## 상황

1. `v0.4.0`에서 추가한 내 단어장(즐겨찾기)은 기기 `localStorage`에만 남아 있어 로그인 사용자의 다른 기기로 이어지지 않는다.
2. 여러 사람이 풀면서 쌓이는 데이터로 **해설 화면에 문제별 오답률**을 보여 주고, **너무 쉬운(정답률이 높은) 문제는 새 문제 출제 우선순위를 낮추며**, **긍정 평가(`☆ 담기`)가 많은 문제는 우선순위를 높이고** 싶다.
3. 다만 [ADR 0002](0002-local-first-no-login.md)와 [ADR 0008](0008-optional-login-supabase.md)의 원칙("비회원은 서버에 아무 기록도 보내지 않음", "개인 기록은 본인만 열람")은 그대로 지켜야 한다.

## 선택지

### 1) 통계 수집 대상
1. **로그인 사용자 기록(`answer_events` + `user_bookmarks`)만 서버에서 주기 집계 (채택)**: 비회원은 여전히 서버 전송 0. 개인정보처리방침의 핵심 약속을 유지하고 스팸·조작 방어 부담이 없다.
2. **비회원 익명 수집 API 추가**: 표본은 더 빨리 쌓이지만, 비회원 무전송 원칙을 깨고 rate limit·중복 방어가 필요하다.

### 2) 긍정 평가 신호
1. **`☆ 담기(단어장)` 겸용 (채택)**: 해설 화면 버튼 수를 늘리지 않고, 실제로 다시 보고 싶은 가치 있는 문제를 자연스럽게 신호로 삼는다.
2. **별도 `좋아요` 버튼 추가**: 명시적이지만 `헷갈렸어요`·`담기` 옆에 버튼이 하나 더 늘어 화면이 복잡해진다.

### 3) 단어장 동기화 방식
1. **Last-Write-Wins(LWW) Tombstone (`saved boolean` + `updated_at`) (채택)**: 삭제를 행 제거(`DELETE`)로 처리하면 오프라인 기기와 합칠 때 삭제한 항목이 되살아난다. `saved = false`와 시각을 함께 보관하면 어느 기기에서든 최신 토글이 이긴다.
2. **행 삭제(`DELETE`) 기반 동기화**: 구현은 단순하지만 오프라인 해제 시 부활(resurrection) 버그가 생긴다.

## 결정

- **단어장 동기화**: `public.user_bookmarks(user_id, question_id, saved, updated_at)` 테이블을 두고 본인만 `select/insert/update`할 수 있게 RLS를 건다. 로컬(`hankkeut:bookmarks`, `v2`)과 `updated_at` 비교(LWW)로 합친다.
- **공개 통계 테이블 + `SECURITY DEFINER` 주기 집계**:
  - `public.question_stats(question_id, attempts, wrong_count, bookmark_count, updated_at)` 테이블은 `anon`/`authenticated`에게 **읽기 전용**으로 연다. 개인 식별자(`user_id`)는 포함하지 않는다.
  - `public.refresh_question_stats()`(`SECURITY DEFINER`, `search_path = public`)만 `answer_events`와 `user_bookmarks`를 읽어 숫자 합계로 갱신한다.
  - `public.maybe_refresh_question_stats()`는 마지막 갱신으로부터 **6시간 이상** 지났을 때만 집계를 실행한다. 로그인 사용자의 동기화 시점에 백그라운드로 호출해 별도 크론 서버 없이 하루 최대 4회 자동 갱신한다(원하면 `pg_cron`도 병행 가능).
- **오답률 표시 기준** (`src/lib/stats.ts`):
  - 표본이 적을 때 왜곡을 막기 위해 **`attempts >= 10`** 인 문제에만 해설 화면에 `오답률 N%`를 표시한다(`Math.round(wrongCount / attempts * 100)`).
- **새 문제 출제 우선순위 가중치 알고리즘** (`src/lib/stats.ts`, `src/lib/session.ts`):
  - 복습(Leitner 간격 반복) 규칙은 그대로 유지하고, **처음 보는 문제(`fresh`) 후보의 순서**에만 가중치 비복원 추출(Efraimidis-Spirakis 알고리즘: 각 후보 $i$에 키 $k_i = u_i^{1/w_i}$, $u_i \sim U(0,1)$를 매겨 내림차순 정렬)을 적용한다.
  - **`attempts < 20`** 인 문제는 표본이 충분하지 않으므로 기본 가중치 `1.0`을 쓴다.
  - **`attempts >= 20`** 일 때:
    - 정답률 `accuracy = 1 - (wrongCount + unsureCount) / attempts`. "헷갈렸어요"로 맞힌 답은 아는 것으로 치지 않는다(2026-11-30 추가, `0003`). 화면의 오답률 배지는 틀린 답만 센다:
      - `accuracy >= 0.90` (너무 쉬운 문제): `× 0.35` (우선순위 대폭 하향)
      - `accuracy >= 0.80` (다소 쉬운 문제): `× 0.70`
      - `accuracy < 0.80` (헷갈리는 문제): `× 1.25`
    - 즐겨찾기 비율 `bookmarkRate = bookmarkCount / attempts`:
      - 인기 보정 `× (1 + min(bookmarkRate × 4, 0.8))` (최대 `× 1.8`, 한 문제가 독점하지 않게 상한)
    - 최종 가중치는 `[0.25, 2.5]` 범위로 제한한다.
  - 클라이언트는 `question_stats`를 앱 시작 시 1회 가볍게 받아 `localStorage`(`hankkeut:question-stats`, TTL 1시간)에 캐시하므로 오프라인에서도 지연 없이 동작한다.

## 결과

- 개인 학습 기록의 RLS 경계를 깨지 않고도 모든 사용자(비회원 포함)가 문제별 오답률과 개선된 출제 순서를 누린다.
- 초반에 표본이 쌓이기 전에는 가중치가 `1.0`(균등 무작위)이고 오답률 배지도 숨겨져 어색하지 않다.
- SQL 파일: [0002_bookmarks_and_stats.sql](../../supabase/migrations/0002_bookmarks_and_stats.sql). Supabase SQL Editor에서 한 번 실행하면 활성화된다.
- 2026-11-30 추가: [0003_unsure_stats.sql](../../supabase/migrations/0003_unsure_stats.sql)이 `question_stats.unsure_count`(맞혔지만 "헷갈렸어요")를 더하고 집계 함수를 바꾼다. 실행 전에는 클라이언트가 그 열 없이 읽어 예전처럼 동작한다.
- 재검토 조건: 사용자가 수천 명 규모로 커져 `refresh_question_stats()` 전체 스캔이 느려지면 `pg_cron` 야간 배치나 증분 집계로 전환한다.
