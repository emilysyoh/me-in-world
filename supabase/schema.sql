-- me-in-world 데이터베이스 설정
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 Run 한 번이면 된다.
-- 여러 번 실행해도 안전하게 작성했다.

-- ===== 1. 프로필: 유저마다 하나 =====
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null unique
               check (username ~ '^[a-z0-9_-]{3,20}$'),   -- 공개 주소용 아이디 (#/u/아이디)
  display_name text not null default '',                  -- 화면에 보이는 이름 ({name}-in-World)
  character    text not null default 'rabbit',            -- 로고 자리에 나오는 동물 캐릭터
  bag          text not null default 'strawberry',        -- 캐릭터가 멘 보따리 과일
  created_at   timestamptz not null default now()
);

-- 이미 만들어진 DB에 캐릭터 칸 추가 (처음 만들 때는 위에서 이미 생김)
alter table public.profiles add column if not exists character text not null default 'rabbit';
alter table public.profiles add column if not exists bag text not null default 'strawberry';

-- ===== 2. 여행: 유저마다 여러 개 =====
create table if not exists public.trips (
  owner_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,                               -- 앱에서 만든 여행 id (예전 데이터 id 그대로)
  visibility text not null default 'private'
             check (visibility in ('private', 'public')),
  data       jsonb not null,                              -- 여행지·날짜·테마·Day·스팟 전체
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create index if not exists trips_public_idx on public.trips (owner_id) where visibility = 'public';

-- 수정 시각 자동 기록
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trips_touch on public.trips;
create trigger trips_touch before update on public.trips
  for each row execute function public.touch_updated_at();

-- ===== 3. 보안 규칙 (RLS) =====
alter table public.profiles enable row level security;
alter table public.trips    enable row level security;

-- 프로필: 누구나 볼 수 있음(공개 페이지용), 수정은 본인만
drop policy if exists "profiles readable by all" on public.profiles;
create policy "profiles readable by all" on public.profiles
  for select using (true);

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- 여행: 내 여행은 전부, 남의 여행은 '공개'만 볼 수 있음
drop policy if exists "trips read own or public" on public.trips;
create policy "trips read own or public" on public.trips
  for select using (owner_id = auth.uid() or visibility = 'public');

-- 여행 추가·수정·삭제는 본인 것만
drop policy if exists "trips insert own" on public.trips;
create policy "trips insert own" on public.trips
  for insert with check (owner_id = auth.uid());

drop policy if exists "trips update own" on public.trips;
create policy "trips update own" on public.trips
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "trips delete own" on public.trips;
create policy "trips delete own" on public.trips
  for delete using (owner_id = auth.uid());
