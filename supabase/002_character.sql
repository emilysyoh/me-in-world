-- 캐릭터·보따리 기능 추가 (한 번만 실행, 여러 번 실행해도 안전)
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 Run
alter table public.profiles add column if not exists character text not null default 'rabbit';
alter table public.profiles add column if not exists bag text not null default 'strawberry';
