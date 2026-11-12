// 저장소 계층: 지금은 브라우저(localStorage)에 저장한다.
// 나중에 Supabase로 옮길 때는 이 파일의 load/save만 바꾸면 된다.
import { LS_KEY } from "../config.js";
import { presetByKey, hydrateTripPalette } from "./themes.js";
import { uid, defaultDays } from "./trip.js";

const EXPORT_APP = "name-in-world";
const EXPORT_VERSION = 1;

// 예전 버전 데이터도 그대로 읽을 수 있게 빠진 값을 채운다
export function normalizeState(raw) {
  const state = raw && typeof raw === "object" ? raw : {};
  if (typeof state.userName !== "string") state.userName = "";
  if (!["calendar", "map"].includes(state.viewMode)) state.viewMode = "cards";
  if (state.calendarYear == null) state.calendarYear = new Date().getFullYear();
  if (state.calendarMonth == null) state.calendarMonth = new Date().getMonth();
  if (!Array.isArray(state.trips)) state.trips = [];
  // 모달 작업용 임시값은 저장하지 않는다
  delete state._modalWithMode;
  delete state._modalTripRegion;

  for (const t of state.trips) {
    if (!t.id) t.id = uid();
    if (typeof t.isDomestic !== "boolean") {
      t.isDomestic = /[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(String(t.where || "")); // 한글이면 국내로 가정
    }
    if (!t.visibility) t.visibility = "private"; // 나중에 공개 기능용
    hydrateTripPalette(t);
    if (!Array.isArray(t.days) || !t.days.length) t.days = defaultDays();
    for (const d of t.days) {
      if (!d.id) d.id = uid();
      if (!Array.isArray(d.stops)) d.stops = [];
      for (const s of d.stops) {
        if (!s.id) s.id = uid();
      }
    }
  }
  return state;
}

function seedState() {
  const sky = presetByKey("Sky");
  return {
    userName: "",
    viewMode: "cards",
    calendarYear: new Date().getFullYear(),
    trips: [
      {
        id: uid(),
        where: "SHANGHAI",
        startDate: "2025-05-23",
        endDate: "2025-05-25",
        withMode: "with",
        withWhom: "Amy",
        isDomestic: false,
        visibility: "private",
        _sample: true, // 처음 보여주는 예시 여행 — 백업을 가져오면 자동으로 빠진다
        themeKey: "Sky",
        color: sky.themeAccent,
        titleColor: sky.titleColor,
        queryBg: sky.queryBg,
        onAccent: sky.onAccent,
        days: defaultDays(3),
      },
    ],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const st = normalizeState(JSON.parse(raw));
      if (st.trips.length) return st;
      return { ...st, trips: seedState().trips };
    }
  } catch (e) {
    /* 저장소를 못 읽으면 새로 시작 */
  }
  return normalizeState(seedState());
}

export function saveState(state) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch (e) {
    /* 사생활 보호 모드 등에서는 저장이 막힐 수 있다 */
  }
}

// ===== 백업(내보내기) / 가져오기 =====

export function downloadBackup(state) {
  const payload = {
    app: EXPORT_APP,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    data: { userName: state.userName, trips: state.trips },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = URL.createObjectURL(blob);
  a.download = `${state.userName || "name"}-in-World_backup_${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 백업 파일(새 형식) 또는 예전 HTML 버전의 저장값(옛 형식) 모두 받는다
export function parseBackup(text) {
  const json = JSON.parse(text);
  const data = json && json.app === EXPORT_APP && json.data ? json.data : json;
  if (!data || !Array.isArray(data.trips)) throw new Error("여행 데이터가 없는 파일이에요.");
  return normalizeState({ userName: data.userName || "", trips: data.trips });
}

// 같은 id의 여행은 가져온 것으로 덮어쓰고, 새 여행은 추가한다
export function mergeImported(state, imported) {
  const byId = new Map(state.trips.map((t) => [t.id, t]));
  for (const t of imported.trips) byId.set(t.id, t);
  const importedIds = new Set(imported.trips.map((t) => t.id));
  const trips = [...imported.trips, ...state.trips.filter((t) => !importedIds.has(t.id) && !t._sample)];
  return {
    ...state,
    userName: state.userName || imported.userName,
    trips,
    _count: { added: imported.trips.length, total: byId.size },
  };
}
