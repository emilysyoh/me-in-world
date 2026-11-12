import { useEffect, useRef, useState } from "react";
import { loadState, saveState, downloadBackup, parseBackup, mergeImported } from "./lib/storage.js";
import { applyPreset } from "./lib/themes.js";
import { uid, resizeDays, defaultDays } from "./lib/trip.js";
import HomeCards from "./components/HomeCards.jsx";
import CalendarView from "./components/CalendarView.jsx";
import TripDetail from "./components/TripDetail.jsx";
import NameModal from "./components/NameModal.jsx";
import TripModal from "./components/TripModal.jsx";

export default function App() {
  const [state, setState] = useState(loadState);
  const [currentTripId, setCurrentTripId] = useState(null);
  const [tripModal, setTripModal] = useState(null); // null | {mode:"create"} | {mode:"edit", tripId}
  const [toast, setToast] = useState("");
  const fileRef = useRef(null);

  // 상태를 바꾸는 유일한 통로: 복사본을 고친 뒤 저장한다
  function update(mutator) {
    setState((prev) => {
      const next = structuredClone(prev);
      mutator(next);
      saveState(next);
      return next;
    });
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  const name = state.userName || "{name}";
  const currentTrip = state.trips.find((t) => t.id === currentTripId) || null;

  // 탭 제목, 화면 모드(홈/상세), 상세 화면 테마색
  useEffect(() => {
    document.title = `${name}-in-World`;
  }, [name]);
  useEffect(() => {
    const body = document.body;
    body.classList.toggle("home-mode", !currentTrip);
    body.classList.toggle("detail-mode", !!currentTrip);
    if (currentTrip) document.documentElement.style.setProperty("--detailAccent", currentTrip.color || "#e5e7eb");
    else document.documentElement.style.removeProperty("--detailAccent");
  }, [currentTrip]);

  // 여행 저장 (추가/편집)
  function saveTrip(form) {
    update((st) => {
      if (form.id) {
        const t = st.trips.find((x) => x.id === form.id);
        if (!t) return;
        Object.assign(t, {
          where: form.where,
          isDomestic: form.isDomestic,
          withMode: form.withMode,
          withWhom: form.withWhom,
          startDate: form.startDate,
          endDate: form.endDate,
        });
        applyPreset(t, form.themeKey);
        resizeDays(t);
      } else {
        const t = {
          id: uid(),
          where: form.where,
          startDate: form.startDate,
          endDate: form.endDate,
          withMode: form.withMode,
          withWhom: form.withWhom,
          isDomestic: form.isDomestic,
          visibility: "private",
          days: [],
        };
        applyPreset(t, form.themeKey);
        if (t.startDate && t.endDate) resizeDays(t);
        else t.days = defaultDays(3);
        st.trips.unshift(t);
      }
    });
    setTripModal(null);
  }

  function deleteTrip(id) {
    if (!confirm("이 여행 프로젝트를 삭제할까?")) return;
    update((st) => {
      st.trips = st.trips.filter((t) => t.id !== id);
    });
    if (currentTripId === id) setCurrentTripId(null);
    setTripModal(null);
  }

  async function onImportFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const imported = parseBackup(await file.text());
      if (!confirm(`여행 ${imported.trips.length}개를 가져올까요?\n(같은 여행은 파일 내용으로 바뀌고, 나머지는 그대로 유지돼요)`)) return;
      update((st) => {
        const merged = mergeImported(st, imported);
        delete merged._count;
        Object.assign(st, merged);
      });
      showToast(`여행 ${imported.trips.length}개를 가져왔어요`);
    } catch (err) {
      alert("가져오기 실패: " + (err.message || "파일을 읽을 수 없어요"));
    }
  }

  return (
    <div className="app">
      <div className="topbar">
        <div className="brandWrap">
          <div className="brand" id="brand">
            <span id="brandText">{name}-in-World</span>
            <img id="brandLogo" src="/logo.gif" alt="" />
          </div>
        </div>

        {!currentTrip ? (
          <div className="actions" id="homeActions">
            <button className="ioBtn" title="모든 여행을 파일로 저장" onClick={() => downloadBackup(state)}>
              백업
            </button>
            <button className="ioBtn" title="백업 파일에서 여행 불러오기" onClick={() => fileRef.current.click()}>
              가져오기
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImportFile} />
            <div className="seg" id="viewSeg">
              <button className={state.viewMode !== "calendar" ? "active" : ""} onClick={() => update((st) => (st.viewMode = "cards"))}>
                카드
              </button>
              <button className={state.viewMode === "calendar" ? "active" : ""} onClick={() => update((st) => (st.viewMode = "calendar"))}>
                캘린더
              </button>
            </div>
            <button className="btn primary" id="addTripBtn" onClick={() => setTripModal({ mode: "create" })}>
              ＋
            </button>
          </div>
        ) : (
          <div className="actions" id="detailActions">
            <button className="btn ghost small" onClick={() => setCurrentTripId(null)}>
              ← 홈
            </button>
          </div>
        )}
      </div>

      {!currentTrip &&
        (state.viewMode === "calendar" ? (
          <CalendarView
            trips={state.trips}
            userName={state.userName || "Me"}
            year={state.calendarYear}
            onYear={(y) => update((st) => (st.calendarYear = y))}
            onOpen={setCurrentTripId}
          />
        ) : (
          <HomeCards
            trips={state.trips}
            userName={state.userName}
            onOpen={setCurrentTripId}
            onDelete={deleteTrip}
            onAdd={() => setTripModal({ mode: "create" })}
          />
        ))}

      {currentTrip && (
        <TripDetail
          key={currentTrip.id}
          trip={currentTrip}
          userName={state.userName || "Me"}
          update={update}
          onEdit={() => setTripModal({ mode: "edit", tripId: currentTrip.id })}
        />
      )}

      {!state.userName && <NameModal onSave={(v) => update((st) => (st.userName = v))} />}

      {tripModal && (
        <TripModal
          trip={tripModal.mode === "edit" ? state.trips.find((t) => t.id === tripModal.tripId) : null}
          onClose={() => setTripModal(null)}
          onSave={saveTrip}
          onDelete={deleteTrip}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
