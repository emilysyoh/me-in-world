// 카카오맵 SDK를 필요할 때 한 번만 불러온다 (국내 여행에서만 사용)
import { KAKAO_JS_KEY } from "../config.js";

let loading = null;

export function loadKakao() {
  if (window.kakao && window.kakao.maps && window.kakao.maps.Map) return Promise.resolve(window.kakao);
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_JS_KEY}&libraries=services&autoload=false`;
    script.async = true;
    const timer = setTimeout(() => reject(new Error("kakao timeout")), 10000);
    script.onload = () => {
      try {
        window.kakao.maps.load(() => {
          clearTimeout(timer);
          resolve(window.kakao);
        });
      } catch (e) {
        clearTimeout(timer);
        reject(e);
      }
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("kakao sdk load failed"));
    };
    document.head.appendChild(script);
  }).catch((e) => {
    loading = null; // 다음에 다시 시도할 수 있게
    throw e;
  });

  return loading;
}
