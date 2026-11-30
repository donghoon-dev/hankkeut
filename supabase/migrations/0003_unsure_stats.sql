-- 한 끗: 문제 통계에 "헷갈렸어요"(맞혔지만 찍음) 수 추가 (docs/adr/0011-bookmarks-sync-and-question-stats.md)
-- Supabase 대시보드 > SQL Editor에 붙여 넣고 실행한다. 여러 번 실행해도 안전하다. 0002 다음에 실행한다.
-- 화면의 "오답률"은 그대로 틀린 답만 센다. unsure_count는 출제 가중치와 재검수 후보 고르기에만 쓴다.

alter table public.question_stats
  add column if not exists unsure_count integer not null default 0 check (unsure_count >= 0);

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
      count(*) filter (where not correct)::integer as wrong_count,
      count(*) filter (where correct and unsure)::integer as unsure_count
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
      coalesce(ans.unsure_count, 0) as unsure_count,
      coalesce(bm.bookmark_count, 0) as bookmark_count
    from ans
    full outer join bm on ans.question_id = bm.question_id
  )
  insert into public.question_stats (question_id, attempts, wrong_count, unsure_count, bookmark_count, updated_at)
  select question_id, attempts, wrong_count, unsure_count, bookmark_count, now()
  from combined
  on conflict (question_id) do update set
    attempts = excluded.attempts,
    wrong_count = excluded.wrong_count,
    unsure_count = excluded.unsure_count,
    bookmark_count = excluded.bookmark_count,
    updated_at = excluded.updated_at;
end;
$$;

revoke all on function public.refresh_question_stats() from public, anon, authenticated;

-- 바로 한 번 채운다.
select public.refresh_question_stats();
