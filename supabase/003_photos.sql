-- 스팟 사진 기능 (한 번만 실행, 여러 번 실행해도 안전)
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 Run
--
-- 사진은 비공개 저장소(trip-photos)에 '<유저id>/<여행id>/<스팟id>-<시각>.jpg' 로 저장한다.
-- - 내 사진: 나만 올리고, 보고, 지울 수 있다
-- - 남의 사진: 그 여행이 '공개'일 때만 볼 수 있다

-- 1) 저장소 만들기 (비공개, 한 장 최대 5MB, 이미지 파일만)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-photos', 'trip-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 2) 보기: 내 사진이거나, 공개된 여행의 사진
drop policy if exists "trip photos read" on storage.objects;
create policy "trip photos read" on storage.objects
  for select using (
    bucket_id = 'trip-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.trips t
        where t.owner_id::text = (storage.foldername(name))[1]
          and t.id = (storage.foldername(name))[2]
          and t.visibility = 'public'
      )
    )
  );

-- 3) 올리기·바꾸기·지우기: 내 폴더만
drop policy if exists "trip photos insert own" on storage.objects;
create policy "trip photos insert own" on storage.objects
  for insert with check (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "trip photos update own" on storage.objects;
create policy "trip photos update own" on storage.objects
  for update using (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "trip photos delete own" on storage.objects;
create policy "trip photos delete own" on storage.objects
  for delete using (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = auth.uid()::text);
