# me-in-world

`{name}-in-World` 여행 기록 웹앱 (React + Vite).

## 구조
- `src/App.jsx` — 전체 화면 흐름 (홈 ↔ 여행 상세, 모달)
- `src/components/` — 화면 조각 (여행 카드, 캘린더, 스팟 카드, 지도 등)
- `src/lib/` — 데이터·저장·지도 검색 도우미
  - `storage.js` — 저장 위치 (지금은 브라우저, 나중에 Supabase로 교체)
  - `geocode.js` — 주소 → 좌표 (국내: 카카오, 해외: OSM)
- `src/config.js` — 카카오 키 등 설정
- `public/logo.gif` — 로고

## 배포
GitHub에 올리면 Vercel이 자동으로 빌드·배포한다 (Framework: Vite).

## 계정·DB (Supabase)
- 설정값: `src/config.js` 의 `SUPABASE_URL`, `SUPABASE_KEY` (publishable 키만. secret 키 금지)
- DB 구조·보안 규칙: `supabase/schema.sql` → Supabase SQL Editor 에서 실행
- 추가 SQL: `002_character.sql`(캐릭터), `003_photos.sql`(사진 저장소)
- 로그인: 이메일+비밀번호 (가입 시 인증 메일, 비밀번호 찾기 메일). 공개 페이지: `/#/u/아이디`
- 저장: `src/CloudApp.jsx` 가 바뀐 여행만 골라 저장 (`src/lib/cloud.js`)
