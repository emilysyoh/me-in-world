import { useEffect, useRef, useState } from "react";
import { downloadBackup, parseBackup, mergeImported } from "./lib/storage.js";
import { applyTheme } from "./lib/themes.js";
import { characterSrc, bagLightColor } from "./lib/characters.js";
import { removePhotos, tripPhotoPaths } from "./lib/photos.js";
import { uid, resizeDays, defaultDays } from "./lib/trip.js";
import HomeCards from "./components/HomeCards.jsx";
import CalendarView from "./components/CalendarView.jsx";
import HomeMap from "./components/HomeMap.jsx";
import TripDetail from "./components/TripDetail.jsx";
import NameModal from "./components/NameModal.jsx";
import TripModal from "./components/TripModal.jsx";

/**
 * 여행 화면 전체 (홈 카드/캘린더 ↔ 여행 상세)
 * - initial: { userName, viewMode, calendarYear, trips }
 * - onChange(prev, next): 바뀔 때마다 호출 (저장은 바깥에서 결정: 브라우저 or Supabase)
 * - readOnly: 남의 공개 페이지처럼 보기만 할 때
 * - cloud: 계정 모드면 공개/비공개 선택을 보여준다
 * - leadingActions / shareAction / trailingActions: 홈 오른쪽 위 버튼들
 *   순서: [leading(저장됨)] [+] [카드·캘린더·지도] [share] [백업·가져오기] [trailing(계정)]
 */
export default function Workspace({ initial, onChange, readOnly = false, cloud = false, leadingActions = null, shareAction = null, trailingActions = null, banner = null, character, bag, photoApi = null, openTripId = undefined, onTripOpen = null, tripLink = null }) {
  const [state, setState] = useState(initial);
  const stateRef = useRef(initial);
  const [currentTripId, setCurrentTripIdRaw] = useState(openTripId ?? null);
  // 주소(/u/아이디/여행)로 여행을 여닫을 수 있게: 바깥에서 정해주면 따른다
  useEffect(() => {
    if (openTripId !== undefined) setCurrentTripIdRaw(openTripId);
  }, [openTripId]);
  function setCurrentTripId(id) {
    setCurrentTripIdRaw(id);
    if (onTripOpen) onTripOpen(id);
    if (id) window.scrollTo(0, 0);
  }
  const [tripModal, setTripModal] = useState(null); // null | {mode:"create"} | {mode:"edit", tripId}
  const [toast, setToast] = useState("");
  const fileRef = useRef(null);

  // 상태를 바꾸는 유일한 통로: 복사본을 고친 뒤 바깥에 알린다
  function update(mutator) {
    const prev = stateRef.current;
    const next = structuredClone(prev);
    mutator(next);
    next.trips.forEach((t, i) => (t.sortIndex = i)); // 홈 카드 순서 저장용
    stateRef.current = next;
    setState(next);
    onChange && onChange(prev, next);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  const name = state.userName || "{name}";
  const currentTrip = state.trips.find((t) => t.id === currentTripId) || null;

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
          visibility: form.visibility,
        });
        applyTheme(t, form.themeKey, form.customHex);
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
          visibility: form.visibility,
          days: [],
        };
        applyTheme(t, form.themeKey, form.customHex);
        if (t.startDate && t.endDate) resizeDays(t);
        else t.days = defaultDays(3);
        st.trips.unshift(t);
      }
    });
    setTripModal(null);
  }

  function deleteTrip(id) {
    if (!confirm("정말 이 카드를 삭제하시겠습니까?")) return;
    const paths = tripPhotoPaths(stateRef.current.trips.find((t) => t.id === id));
    if (paths.length && photoApi) removePhotos(paths);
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
          <div
            className="brand"
            id="brand"
            role="link"
            tabIndex={0}
            title="홈으로"
            style={{ cursor: "pointer" }}
            onClick={() => {
              if (currentTripId) setCurrentTripId(null);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (currentTripId) setCurrentTripId(null);
                window.scrollTo(0, 0);
              }
            }}
          >
            <span id="brandText">{name}-in-World</span>
            <img id="brandLogo" src={characterSrc(character, bag)} alt="" />
          </div>
        </div>

        {!currentTrip ? (
          <div className="actions" id="homeActions">
            {leadingActions}
            {!readOnly && (
              <button
                className="btn"
                id="addTripBtn"
                title="새 여행"
                aria-label="새 여행"
                style={{ "--plusBg": bagLightColor(bag) }}
                onClick={() => setTripModal({ mode: "create" })}
              >
                ＋
              </button>
            )}
            <div className="seg" id="viewSeg">
              <button className={state.viewMode !== "calendar" && state.viewMode !== "map" ? "active" : ""} onClick={() => update((st) => (st.viewMode = "cards"))} aria-label="카드 보기" title="카드">
                🗂️ <span className="lbl">카드</span>
              </button>
              <button className={state.viewMode === "calendar" ? "active" : ""} onClick={() => update((st) => (st.viewMode = "calendar"))} aria-label="캘린더 보기" title="캘린더">
                📅 <span className="lbl">캘린더</span>
              </button>
              <button className={state.viewMode === "map" ? "active" : ""} onClick={() => update((st) => (st.viewMode = "map"))} aria-label="지도 보기" title="지도">
                🗺️ <span className="lbl">지도</span>
              </button>
            </div>
            {shareAction}
            <span className="actionsBreak" aria-hidden="true" />
            {!readOnly && (
              <>
                <div className="seg ioSeg" role="group" aria-label="백업">
                  <button type="button" title="모든 여행을 파일로 저장" onClick={() => downloadBackup(state)}>
                    데이터 백업
                  </button>
                  <button type="button" title="백업 파일에서 여행 불러오기" onClick={() => fileRef.current.click()}>
                    데이터 가져오기
                  </button>
                </div>
                <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImportFile} />
              </>
            )}
            {trailingActions}
          </div>
        ) : (
          <div className="actions" id="detailActions">
            <button className="btn ghost small" onClick={() => setCurrentTripId(null)}>
              ← 홈
            </button>
          </div>
        )}
      </div>

      {banner}

      {!currentTrip &&
        (state.viewMode === "map" ? (
          <HomeMap trips={state.trips} userName={state.userName || "Me"} onOpen={setCurrentTripId} />
        ) : state.viewMode === "calendar" ? (
          <CalendarView
            trips={state.trips}
            userName={state.userName || "Me"}
            year={state.calendarYear}
            month={state.calendarMonth ?? new Date().getMonth()}
            onNav={(y, m) =>
              update((st) => {
                st.calendarYear = y;
                st.calendarMonth = m;
              })
            }
            onOpen={setCurrentTripId}
          />
        ) : (
          <HomeCards
            trips={state.trips}
            userName={state.userName}
            readOnly={readOnly}
            showVisibility={cloud}
            onOpen={setCurrentTripId}
            onDelete={deleteTrip}
            onAdd={() => setTripModal({ mode: "create" })}
            onReorder={(fromId, toId) =>
              update((st) => {
                const from = st.trips.findIndex((t) => t.id === fromId);
                const to = st.trips.findIndex((t) => t.id === toId);
                if (from < 0 || to < 0) return;
                const [moved] = st.trips.splice(from, 1);
                st.trips.splice(to, 0, moved);
              })
            }
          />
        ))}

      {currentTrip && (
        <TripDetail
          key={currentTrip.id}
          trip={currentTrip}
          userName={state.userName || "Me"}
          update={update}
          readOnly={readOnly}
          showVisibility={cloud}
          photoApi={photoApi}
          tripLink={tripLink ? tripLink(currentTrip, state.trips) : null}
          onEdit={() => setTripModal({ mode: "edit", tripId: currentTrip.id })}
        />
      )}

      {!readOnly && !cloud && !state.userName && <NameModal onSave={(v) => update((st) => (st.userName = v))} />}

      {tripModal && (
        <TripModal
          trip={tripModal.mode === "edit" ? state.trips.find((t) => t.id === tripModal.tripId) : null}
          cloud={cloud}
          onClose={() => setTripModal(null)}
          onSave={saveTrip}
          onDelete={deleteTrip}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
