-- 한끗: 선택형 로그인 사용자의 학습 기록 (docs/adr/0008-optional-login-supabase.md)
-- Supabase 대시보드 > SQL Editor에 붙여 넣고 실행한다. 여러 번 실행해도 안전하다.

-- 답 하나 = 한 줄. 추가만 하고 고치거나 지우지 않는다(append-only).
-- id는 기기에서 만든 UUID라 같은 답을 여러 번 보내도 한 번만 저장된다(멱등).
create table if not exists public.answer_events (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  set_id      uuid not null,
  question_id text not null check (char_length(question_id) between 1 and 64),
  correct     boolean not null,
  unsure      boolean not null default false,
  day         date not null,
  answered_at timestamptz not null,
  created_at  timestamptz not null default now()
);

create index if not exists answer_events_user_time on public.answer_events (user_id, answered_at);

-- 이벤트 도입 전 기기 기록. 기기마다 한 번 올린다.
create table if not exists public.baselines (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  device_id  uuid not null,
  progress   jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, device_id)
);

-- 로그인한 사용자에게 읽기·추가만 허용한다. 수정·삭제 권한은 주지 않는다.
alter table public.answer_events enable row level security;
alter table public.baselines enable row level security;

revoke all on public.answer_events, public.baselines from anon, authenticated;
grant select, insert on public.answer_events, public.baselines to authenticated;

-- 자기 기록만 (RLS)
drop policy if exists "own events: read" on public.answer_events;
create policy "own events: read" on public.answer_events
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own events: add" on public.answer_events;
create policy "own events: add" on public.answer_events
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "own baselines: read" on public.baselines;
create policy "own baselines: read" on public.baselines
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own baselines: add" on public.baselines;
create policy "own baselines: add" on public.baselines
  for insert to authenticated with check ((select auth.uid()) = user_id);
