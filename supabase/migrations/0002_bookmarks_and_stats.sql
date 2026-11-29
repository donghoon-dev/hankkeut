-- 한 끗: 단어장(즐겨찾기) 동기화 + 문제별 오답률·인기 집계 (docs/adr/0011-bookmarks-sync-and-question-stats.md)
-- Supabase 대시보드 > SQL Editor에 붙여 넣고 실행한다. 여러 번 실행해도 안전하다.

-- 1) 로그인 사용자의 단어장(즐겨찾기).
--    오프라인 해제 충돌을 막기 위해 hard DELETE 대신 saved boolean + updated_at(Last-Write-Wins)을 쓴다.
create table if not exists public.user_bookmarks (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id text not null check (char_length(question_id) between 1 and 64),
  saved       boolean not null default true,
  updated_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);

create index if not exists user_bookmarks_question_saved
  on public.user_bookmarks (question_id) where saved = true;

alter table public.user_bookmarks enable row level security;

revoke all on public.user_bookmarks from anon, authenticated;
grant select, insert, update on public.user_bookmarks to authenticated;

drop policy if exists "own bookmarks: read" on public.user_bookmarks;
create policy "own bookmarks: read" on public.user_bookmarks
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own bookmarks: add" on public.user_bookmarks;
create policy "own bookmarks: add" on public.user_bookmarks
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "own bookmarks: update" on public.user_bookmarks;
create policy "own bookmarks: update" on public.user_bookmarks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2) 문제별 공개 통계 테이블 (개인정보·user_id 없음, 읽기 전용).
--    로그인 사용자들의 answer_events와 user_bookmarks를 주기 집계해 채운다.
create table if not exists public.question_stats (
  question_id    text primary key check (char_length(question_id) between 1 and 64),
  attempts       integer not null default 0 check (attempts >= 0),
  wrong_count    integer not null default 0 check (wrong_count >= 0),
  bookmark_count integer not null default 0 check (bookmark_count >= 0),
  updated_at     timestamptz not null default now()
);

alter table public.question_stats enable row level security;

revoke all on public.question_stats from anon, authenticated;
grant select on public.question_stats to anon, authenticated;

drop policy if exists "question stats: public read" on public.question_stats;
create policy "question stats: public read" on public.question_stats
  for select to anon, authenticated using (true);

-- 3) 전체 집계 함수 (SECURITY DEFINER).
--    answer_events와 user_bookmarks의 RLS를 우회하지 않고도 숫자 합계만 question_stats에 반영한다.
create or replace function public.refresh_question_stats()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  with ans as (
    select
      question_id,
      count(*)::integer as attempts,
      count(*) filter (where not correct)::integer as wrong_count
    from public.answer_events
    group by question_id
  ),
  bm as (
    select
      question_id,
      count(*)::integer as bookmark_count
    from public.user_bookmarks
    where saved = true
    group by question_id
  ),
  combined as (
    select
      coalesce(ans.question_id, bm.question_id) as question_id,
      coalesce(ans.attempts, 0) as attempts,
      coalesce(ans.wrong_count, 0) as wrong_count,
      coalesce(bm.bookmark_count, 0) as bookmark_count
    from ans
    full outer join bm on ans.question_id = bm.question_id
  )
  insert into public.question_stats (question_id, attempts, wrong_count, bookmark_count, updated_at)
  select question_id, attempts, wrong_count, bookmark_count, now()
  from combined
  on conflict (question_id) do update set
    attempts = excluded.attempts,
    wrong_count = excluded.wrong_count,
    bookmark_count = excluded.bookmark_count,
    updated_at = excluded.updated_at;
end;
$$;

revoke all on function public.refresh_question_stats() from public, anon, authenticated;

-- 4) 6시간 이상 지났을 때만 집계를 갱신하는 안전한 진입점 RPC.
--    별도 유료 크론 서버 없이도 로그인 사용자의 동기화 시점에 최대 하루 4회 자동 갱신된다.
create or replace function public.maybe_refresh_question_stats()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  last_run timestamptz;
begin
  select max(updated_at) into last_run from public.question_stats;
  if last_run is null or last_run < now() - interval '6 hours' then
    perform public.refresh_question_stats();
    return true;
  end if;
  return false;
end;
$$;

revoke all on function public.maybe_refresh_question_stats() from public, anon, authenticated;
grant execute on function public.maybe_refresh_question_stats() to authenticated;

-- 참고: pg_cron 확장을 켠 경우 아래처럼 매일 새벽 4시(UTC 19:00) 정기 실행도 걸 수 있다.
-- select cron.schedule('refresh-question-stats', '0 19 * * *', 'select public.refresh_question_stats();');
