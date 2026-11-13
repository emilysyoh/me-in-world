-- GIF(움직이는 사진) 올리기 허용 (한 번만 실행, 여러 번 실행해도 안전)
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 Run
-- JPG·PNG·WebP 는 앱이 자동으로 줄여서 JPG 로 올리고, GIF 는 움직임을 지키려고 원본(최대 10MB) 그대로 올린다.
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'trip-photos';
