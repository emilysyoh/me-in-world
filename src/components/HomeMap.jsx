import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { geocode } from "../lib/geocode.js";
import { cardTitleLines } from "../lib/trip.js";

const CACHE_KEY = "miw_where_geo"; // 여행지 이름 → 좌표 (한 번 찾으면 저장)

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
  } catch (e) {
    return {};
  }
}
function writeCache(c) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch (e) {
    /* 무시 */
  }
}

// 여행 하나의 위치: 스팟 좌표들의 가운데. 스팟이 없으면 null (여행지 이름으로 찾음)
function centerOfStops(trip) {
  const pts = [];
  for (const d of trip.days || []) for (const s of d.stops || []) if (s.lat && s.lng) pts.push([s.lat, s.lng]);
  if (!pts.length) return null;
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
}

const esc = (s) => String(s || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// 홈 '지도' 보기: 여행마다 핀 하나, 누르면 그 여행으로
export default function HomeMap({ trips, userName, onOpen }) {
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const [points, setPoints] = useState({}); // tripId -> [lat, lng]
  const [pending, setPending] = useState(0);

  // 1) 위치 계산 (스팟 → 저장된 여행지 좌표 → 여행지 이름 검색)
  useEffect(() => {
    let cancelled = false;
    const cache = readCache();
    const next = {};
    const toFind = [];
    for (const t of trips) {
      const c = centerOfStops(t);
      const key = String(t.where || "").trim().toLowerCase();
      if (c) next[t.id] = c;
      else if (key && cache[key]) next[t.id] = cache[key];
      else if (key) toFind.push(t);
    }
    setPoints(next);
    setPending(toFind.length);

    (async () => {
      for (const t of toFind) {
        if (cancelled) return;
        const key = String(t.where).trim().toLowerCase();
        try {
          const r = await geocode(t.where, !!t.isDomestic);
          if (r && !cancelled) {
            cache[key] = [r.lat, r.lng];
            writeCache(cache);
            setPoints((p) => ({ ...p, [t.id]: [r.lat, r.lng] }));
          }
        } catch (e) {
          /* 못 찾으면 그 여행만 지도에서 빠진다 */
        }
        if (!cancelled) setPending((n) => n - 1);
        await new Promise((res) => setTimeout(res, 1100)); // 무료 검색 서비스 예절: 1초에 1번
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [trips]);

  // 2) 지도 만들기
  useEffect(() => {
    const map = L.map(boxRef.current, { zoomControl: true, worldCopyJump: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    map.setView([30, 110], 3);
    mapRef.current = { map, layer: L.layerGroup().addTo(map) };
    setTimeout(() => map.invalidateSize(), 0);
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 3) 핀 그리기
  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    m.layer.clearLayers();
    const latlngs = [];
    for (const t of trips) {
      const p = points[t.id];
      if (!p) continue;
      latlngs.push(p);
      const [who, where] = cardTitleLines(t, userName);
      const html = `<div class="tripPin" style="--accent:${esc(t.color || "#e5e7eb")};--titleColor:${esc(t.titleColor || "#111827")}">
        <b>${esc(where.replace(/^in /, ""))}</b><span>${esc(t.startDate ? t.startDate.slice(0, 7).replace("-", ".") : "")}</span></div>`;
      L.marker(p, { icon: L.divIcon({ html, className: "", iconSize: null, iconAnchor: [0, 0] }), title: `${who} ${where}` })
        .on("click", () => onOpen(t.id))
        .addTo(m.layer);
    }
    if (latlngs.length === 1) m.map.setView(latlngs[0], 6);
    else if (latlngs.length > 1) m.map.fitBounds(latlngs, { padding: [60, 60], maxZoom: 7 });
  }, [points, trips, userName, onOpen]);

  const shown = trips.filter((t) => points[t.id]).length;

  return (
    <div className="homeMapWrap">
      <div ref={boxRef} className="homeMap" />
      <div className="homeMapInfo">
        {pending > 0
          ? `여행지 위치 찾는 중… (${pending})`
          : shown < trips.length
            ? `여행 ${trips.length}개 중 ${shown}개를 지도에 표시했어요 · 위치를 못 찾은 여행은 스팟에 주소를 넣어 주세요`
            : `여행 ${shown}개 · 핀을 누르면 그 여행으로 가요`}
      </div>
    </div>
  );
}
