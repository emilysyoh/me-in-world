import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { loadKakao } from "../lib/kakao.js";

const esc = (s) =>
  String(s || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const popupHtml = (s) => `<b>${esc(s.emoji || "📍")} ${esc(s.name || "Spot")}</b><br/>${esc(s.query || "")}`;

const DEFAULT_VIEW = {
  kakao: { lat: 36.4, lng: 127.9, kakaoLevel: 12 }, // 한국 전체
  leaflet: { lat: 31.2304, lng: 121.4737, zoom: 6 },
};

// 지도: 국내 여행은 카카오맵, 해외 여행은 OpenStreetMap(Leaflet)
// 카카오가 안 뜨면 자동으로 OSM으로 대신 보여준다.
export default function TripMap({ isDomestic, stops, lineColor = "#3B82F6" }) {
  const boxRef = useRef(null);
  const engineRef = useRef(null); // { type, map, ... }
  const [ready, setReady] = useState(0); // 지도가 새로 만들어질 때마다 증가
  const [kakaoFailed, setKakaoFailed] = useState(false);

  // 1) 지도 만들기 (국내/해외가 바뀌면 다시 만든다)
  useEffect(() => {
    let cancelled = false;
    const box = boxRef.current;
    setKakaoFailed(false);

    function makeLeaflet() {
      const map = L.map(box, { zoomControl: true, attributionControl: true });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(map);
      const layer = L.layerGroup().addTo(map);
      const line = L.polyline([], { weight: 4, opacity: 0.85 }).addTo(map);
      const v = DEFAULT_VIEW.leaflet;
      map.setView([v.lat, v.lng], v.zoom);
      engineRef.current = { type: "leaflet", map, layer, line };
      setTimeout(() => map.invalidateSize(), 0);
      setReady((n) => n + 1);
    }

    if (isDomestic) {
      loadKakao()
        .then((kakao) => {
          if (cancelled) return;
          const v = DEFAULT_VIEW.kakao;
          const map = new kakao.maps.Map(box, { center: new kakao.maps.LatLng(v.lat, v.lng), level: v.kakaoLevel });
          const line = new kakao.maps.Polyline({ path: [], strokeWeight: 4, strokeOpacity: 0.85 });
          line.setMap(map);
          engineRef.current = { type: "kakao", kakao, map, line, items: [] };
          setTimeout(() => map.relayout(), 0);
          setReady((n) => n + 1);
        })
        .catch(() => {
          if (cancelled) return;
          setKakaoFailed(true);
          makeLeaflet(); // 카카오 실패 → OSM
        });
    } else {
      makeLeaflet();
    }

    return () => {
      cancelled = true;
      const eng = engineRef.current;
      if (eng && eng.type === "leaflet") eng.map.remove();
      engineRef.current = null;
      if (box) box.innerHTML = "";
    };
  }, [isDomestic]);

  // 지도 칸 크기가 바뀌면(너비 조절 등) 지도도 다시 맞춘다
  useEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const eng = engineRef.current;
      if (!eng) return;
      if (eng.type === "leaflet") eng.map.invalidateSize();
      else eng.map.relayout();
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // 선 색: 여행 테마 색의 진한 버전
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.type === "leaflet") eng.line.setStyle({ color: lineColor });
    else eng.line.setOptions({ strokeColor: lineColor });
  }, [ready, lineColor]);

  // 2) 마커·선 다시 그리기 (스팟이 바뀔 때마다)
  const placed = stops.filter((s) => s.lat && s.lng);
  const sig = JSON.stringify(placed.map((s) => [s.id, s.lat, s.lng, s.emoji, s.name, s.query]));

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    if (eng.type === "leaflet") {
      eng.layer.clearLayers();
      placed.forEach((s) => {
        const icon = L.divIcon({ html: `<div class="emojiBadge">${esc(s.emoji || "📍")}</div>`, className: "", iconSize: [34, 34], iconAnchor: [17, 17] });
        L.marker([s.lat, s.lng], { icon }).bindPopup(popupHtml(s)).addTo(eng.layer);
      });
      const pts = placed.map((s) => [s.lat, s.lng]);
      eng.line.setLatLngs(pts);
      if (pts.length === 1) eng.map.setView(pts[0], 15);
      else if (pts.length > 1) eng.map.fitBounds(pts, { padding: [30, 30] });
    } else {
      const { kakao, map } = eng;
      eng.items.forEach(({ overlay, info }) => {
        overlay.setMap(null);
        info.close();
      });
      eng.items = placed.map((s) => {
        const pos = new kakao.maps.LatLng(s.lat, s.lng);
        const el = document.createElement("div");
        el.className = "emojiBadge";
        el.textContent = s.emoji || "📍";
        const overlay = new kakao.maps.CustomOverlay({ position: pos, content: el, yAnchor: 0.5 });
        overlay.setMap(map);
        const info = new kakao.maps.InfoWindow({
          position: pos,
          content: `<div style="padding:10px 12px;line-height:1.35;">${popupHtml(s)}</div>`,
        });
        el.addEventListener("click", () => {
          eng.items.forEach((it) => it.info.close());
          map.panTo(pos);
          info.open(map);
        });
        return { overlay, info, pos };
      });
      eng.line.setPath(eng.items.map((it) => it.pos));
      if (eng.items.length === 1) {
        map.setLevel(4);
        map.setCenter(eng.items[0].pos);
      } else if (eng.items.length > 1) {
        const b = new kakao.maps.LatLngBounds();
        eng.items.forEach((it) => b.extend(it.pos));
        map.setBounds(b);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, ready]);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div id="map" ref={boxRef} />
      {kakaoFailed && (
        <div className="mapNotice">
          카카오맵을 불러오지 못해 OSM으로 표시 중이에요. Kakao Developers → 플랫폼 → Web에 <b>{window.location.origin}</b> 이 등록돼 있는지 확인해 주세요.
        </div>
      )}
    </div>
  );
}
