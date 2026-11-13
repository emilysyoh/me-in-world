// 여행 테마 컬러 프리셋
export const THEME_PRESETS = [
  { key: "Apricot", themeAccent: "#F2AA84", titleColor: "#B54E29", queryBg: "#FCEEE6", onAccent: "#FFFFFF" },
  { key: "Sky", themeAccent: "#BFE7FB", titleColor: "#0B4A6E", queryBg: "#F2FAFE", onAccent: "#111827" },
  { key: "Pink", themeAccent: "#F3D4E7", titleColor: "#7A2F57", queryBg: "#FDF6FA", onAccent: "#111827" },
  { key: "Lavender", themeAccent: "#D2CEF6", titleColor: "#3F3A86", queryBg: "#F6F5FD", onAccent: "#111827" },
  { key: "Mint", themeAccent: "#BCFCDF", titleColor: "#0F6B5B", queryBg: "#F2FEF9", onAccent: "#111827" },
  { key: "Yellow", themeAccent: "#FFFFB7", titleColor: "#766500", queryBg: "#FFFFF1", onAccent: "#111827" },
  { key: "White", themeAccent: "#F6F7F9", titleColor: "#111827", queryBg: "#FDFDFE", onAccent: "#111827" },
  { key: "Cocoa", themeAccent: "#D3C1B5", titleColor: "#5A3D2E", queryBg: "#F6F3F0", onAccent: "#FFFFFF" },
];

export function presetByKey(k) {
  return THEME_PRESETS.find((p) => p.key === k) || THEME_PRESETS[0];
}

export function presetForTrip(trip) {
  if (!trip) return THEME_PRESETS[0];
  if (trip.themeKey === "custom" && trip.color) return deriveTheme(trip.color);
  if (trip.themeKey) return presetByKey(trip.themeKey);
  const c = String(trip.color || trip.themeAccent || "").toLowerCase();
  return THEME_PRESETS.find((p) => p.themeAccent.toLowerCase() === c) || THEME_PRESETS[0];
}

// 예전 데이터에 빠진 색상 필드를 채운다 (원본을 직접 고친다)
export function hydrateTripPalette(trip) {
  const p = presetForTrip(trip);
  // 직접 고른 색은 글씨색을 지금 규칙으로 다시 계산 (예전에 어둡게 저장된 것 고치기)
  if (trip.themeKey === "custom" && trip.color) {
    trip.titleColor = p.titleColor;
    trip.onAccent = p.onAccent;
  }
  if (!trip.themeKey) trip.themeKey = p.key;
  if (!trip.color) trip.color = p.themeAccent;
  if (!trip.titleColor) trip.titleColor = p.titleColor;
  if (!trip.queryBg) trip.queryBg = p.queryBg;
  if (!trip.onAccent) trip.onAccent = p.onAccent;
  return trip;
}

export function applyPreset(trip, themeKey) {
  const p = presetByKey(themeKey);
  trip.themeKey = p.key;
  trip.color = p.themeAccent;
  trip.titleColor = p.titleColor;
  trip.queryBg = p.queryBg;
  trip.onAccent = p.onAccent;
}

// ===== 아무 색(hex)으로 테마 만들기 =====
export function normalizeHex(v) {
  let h = String(v || "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/i.test(h) ? "#" + h.toUpperCase() : null;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("").toUpperCase();
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hslToRgb(h, s, l) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const f = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
}
function luminance([r, g, b]) {
  const c = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// 배경색 위에서 잘 읽히는 같은 계열 글씨색
// 기본은 진한 글씨, 배경이 어두워 진한 글씨가 안 읽히면 아예 밝은 글씨로 뒤집는다
function titleFor(rgb) {
  const [h, s] = rgbToHsl(...rgb);
  const sat = s < 0.08 ? s : Math.min(0.75, Math.max(0.35, s)); // 회색은 회색 그대로
  const at = (l) => hslToRgb(h, sat, l);
  const useLight = contrast(at(1), rgb) > contrast(at(0.06), rgb); // 끝까지 밀었을 때 더 잘 보이는 쪽
  // 대비가 모자라면 더 진하게 / 더 밝게 밀어준다
  const steps = useLight ? [0.93, 0.96, 0.985, 1] : [0.27, 0.2, 0.13, 0.06];
  let pick = at(steps[0]);
  for (const l of steps) {
    pick = at(l);
    if (contrast(pick, rgb) >= 4.5) break;
  }
  return rgbToHex(...pick);
}

// 고른 색 하나로 카드 글씨색·입력칸 배경·버튼 글씨색을 자동으로 만든다
export function deriveTheme(hex) {
  const accent = normalizeHex(hex) || "#BFE7FB";
  const rgb = hexToRgb(accent);
  const title = titleFor(rgb);
  const query = rgbToHex(...rgb.map((v) => v + (255 - v) * 0.86)); // 아주 연한 색
  const onAccent = contrast([255, 255, 255], rgb) > contrast([17, 24, 39], rgb) ? "#FFFFFF" : "#111827";
  return { key: "custom", themeAccent: accent, titleColor: title, queryBg: query, onAccent };
}

// themeKey 가 프리셋 이름이면 프리셋, "custom" 이면 customHex 로 테마 적용
export function applyTheme(trip, themeKey, customHex) {
  if (themeKey === "custom") {
    const t = deriveTheme(customHex);
    trip.themeKey = "custom";
    trip.color = t.themeAccent;
    trip.titleColor = t.titleColor;
    trip.queryBg = t.queryBg;
    trip.onAccent = t.onAccent;
  } else {
    applyPreset(trip, themeKey);
  }
}

// 지도 경로 선 색: 테마 색의 진한 버전 (어떤 테마든 지도 위에서 잘 보이게)
export function lineColorFor(hex) {
  const accent = normalizeHex(hex) || "#BFE7FB";
  const [h, s0, l] = rgbToHsl(...hexToRgb(accent));
  const s = s0 < 0.25 ? s0 * 0.5 : Math.min(0.8, Math.max(0.5, s0)); // 흰색·회색 테마는 진한 회색
  return rgbToHex(...hslToRgb(h, s, Math.min(l, 0.4)));
}
