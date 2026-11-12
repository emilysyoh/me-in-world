// 카카오 JavaScript 키 — 브라우저용 공개 키라 코드에 있어도 괜찮다.
// 대신 Kakao Developers > 플랫폼 > Web 에 이 사이트 주소가 등록돼 있어야 동작한다.
export const KAKAO_JS_KEY = "4ae853f102b820af7de91ec5fd91143a"; // Kakao 앱: Emily-in-World (ID 1392613) — 계정의 카카오맵 무료 쿼터가 이 앱에 있음

// 브라우저 저장소 키 (예전 HTML 버전과 같은 이름 → 같은 주소에서 열면 데이터가 이어진다)
export const LS_KEY = "name_in_world_state_v1";

// Supabase (계정·데이터베이스). 비어 있으면 로그인 없이 이 브라우저에만 저장하는 모드로 동작한다.
// publishable/anon 키는 공개돼도 괜찮은 키다. (secret/service_role 키는 절대 넣지 않는다)
export const SUPABASE_URL = "https://nifwhulqcwdbmebtmoat.supabase.co";
export const SUPABASE_KEY = "sb_publishable_nkPrDsd55xW2cHzh4-BrpA_WQj0n1gU";
