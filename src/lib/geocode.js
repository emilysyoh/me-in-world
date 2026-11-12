// 주소/장소 이름 → 좌표
// 국내 여행: 카카오(주소 검색 → 키워드 검색) → 실패하면 OSM
// 해외 여행: OSM(Nominatim) → 실패하면 Photon
import { loadKakao } from "./kakao.js";

// 도로명 주소 띄어쓰기 보정: "남해대로495번길" → "남해대로 495번길"
function normalizeKR(s) {
  let t = String(s || "");
  t = t.replace(/[​-‍﻿]/g, "");
  t = t.replace(/\s+/g, " ").trim();
  t = t.replace(/(대로|로|길)(?=\d)/g, "$1 ");
  t = t.replace(/(번길|길)(?=\d)/g, "$1 ");
  t = t.replace(/\s*,\s*/g, " ");
  return t.replace(/\s+/g, " ").trim();
}

function queryVariants(q0) {
  const qNorm = normalizeKR(q0);
  const out = [];
  const push = (v) => {
    v = String(v || "").trim();
    if (v && !out.includes(v)) out.push(v);
  };
  push(q0);
  push(qNorm);
  push("대한민국 " + q0);
  push("대한민국 " + qNorm);
  if (/남해군/.test(q0) && !/(경상남도|경남)/.test(q0)) {
    push("경상남도 " + q0);
    push("경남 " + q0);
    push("경상남도 " + qNorm);
    push("경남 " + qNorm);
  }
  return out;
}

async function geocodeKakao(q0) {
  const kakao = await loadKakao();
  const { services } = kakao.maps;
  const geocoder = new services.Geocoder();
  const places = new services.Places();
  const variants = queryVariants(q0);

  for (const v of variants) {
    const r = await new Promise((resolve) =>
      geocoder.addressSearch(v, (result, status) => {
        if (status === services.Status.OK && result && result.length) {
          const top = result[0];
          resolve({ lat: parseFloat(top.y), lng: parseFloat(top.x), display: top.address_name || v, source: "kakao_address" });
        } else resolve(null);
      })
    );
    if (r) return r;
  }
  for (const v of variants) {
    const r = await new Promise((resolve) =>
      places.keywordSearch(v, (data, status) => {
        if (status === services.Status.OK && data && data.length) {
          const top = data[0];
          resolve({ lat: parseFloat(top.y), lng: parseFloat(top.x), display: top.place_name || v, source: "kakao_keyword" });
        } else resolve(null);
      })
    );
    if (r) return r;
  }
  return null;
}

async function geocodeNominatim(q0) {
  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q0);
  const res = await fetch(url, { headers: { "Accept-Language": "ko-KR,ko,en" } });
  if (!res.ok) throw new Error("nominatim " + res.status);
  const data = await res.json();
  if (!data || !data.length) return null;
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), display: data[0].display_name || q0, source: "nominatim" };
}

async function geocodePhoton(q0) {
  const res = await fetch("https://photon.komoot.io/api/?limit=1&q=" + encodeURIComponent(q0));
  if (!res.ok) throw new Error("photon " + res.status);
  const data = await res.json();
  const f = data && data.features && data.features[0];
  if (!f) return null;
  const p = f.properties || {};
  return {
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
    display: [p.name, p.street, p.city, p.country].filter(Boolean).join(", ") || q0,
    source: "photon",
  };
}

// 결과: {lat,lng,display,source} 또는 null(못 찾음). 네트워크 오류면 throw.
export async function geocode(query, isDomestic) {
  const q0 = String(query || "").trim();
  if (!q0) return null;

  if (isDomestic) {
    try {
      const r = await geocodeKakao(q0);
      if (r) return r;
    } catch (e) {
      /* 카카오 실패 → OSM으로 */
    }
  }

  let networkError = null;
  try {
    const r = await geocodeNominatim(q0);
    if (r) return r;
  } catch (e) {
    networkError = e;
  }
  try {
    return await geocodePhoton(q0);
  } catch (e) {
    throw networkError || e;
  }
}
