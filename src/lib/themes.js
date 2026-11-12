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
  if (trip.themeKey) return presetByKey(trip.themeKey);
  const c = String(trip.color || trip.themeAccent || "").toLowerCase();
  return THEME_PRESETS.find((p) => p.themeAccent.toLowerCase() === c) || THEME_PRESETS[0];
}

// 예전 데이터에 빠진 색상 필드를 채운다 (원본을 직접 고친다)
export function hydrateTripPalette(trip) {
  const p = presetForTrip(trip);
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
