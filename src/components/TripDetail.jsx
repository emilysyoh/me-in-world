import { useEffect, useRef, useState } from "react";
import { titleForTrip, dateRangeLabel, newStop } from "../lib/trip.js";
import { geocode } from "../lib/geocode.js";
import StopCard from "./StopCard.jsx";
import { shareLink } from "../lib/share.js";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import TripMap from "./TripMap.jsx";
import { removePhotos, findPhotoMeta } from "../lib/photos.js";
import CoverCropModal from "./CoverCropModal.jsx";
import PhotoGallery from "./PhotoGallery.jsx";
import { lineColorFor } from "../lib/themes.js";

// 여행 상세: Day 탭 + 스팟 목록 + 지도
// photoApi: 계정 모드일 때만 { upload(tripId, stopId, file) → {path,w,h} }
const LEFT_DEFAULT = 420;

export default function TripDetail({ trip, userName, update, onEdit, readOnly = false, showVisibility = false, photoApi = null, tripLink = null }) {
  const [linkMsg, setLinkMsg] = useState("");
  const [dayIdx, setDayIdx] = useState(0);
  const [gallery, setGallery] = useState(false); // "모아보기" 탭

  // 왼쪽(카드)·오른쪽(지도) 너비: 가운데 경계선을 끌어서 조절 (PC), 브라우저에 기억
  const contentRef = useRef(null);
  const [leftW, setLeftW] = useState(() => {
    try {
      return Number(localStorage.getItem("miw_leftW")) || LEFT_DEFAULT;
    } catch (e) {
      return LEFT_DEFAULT;
    }
  });
  function clampLeft(w) {
    const total = contentRef.current?.getBoundingClientRect().width || 1200;
    return Math.round(Math.max(300, Math.min(w, total - 320)));
  }
  function saveLeftW(w) {
    setLeftW(w);
    try {
      localStorage.setItem("miw_leftW", String(w));
    } catch (e) {
      /* 무시 */
    }
  }
  function startSplit(e) {
    e.preventDefault();
    const box = contentRef.current.getBoundingClientRect();
    let last = leftW;
    document.body.classList.add("splitting");
    const move = (ev) => {
      last = clampLeft(ev.clientX - box.left);
      setLeftW(last);
    };
    const up = () => {
      document.body.classList.remove("splitting");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      saveLeftW(last);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  const [geoStatus, setGeoStatus] = useState({}); // stopId -> "pending" | "fail" | "error"
  const attempted = useRef(new Set()); // 같은 검색어를 반복 요청하지 않게
  const [photoBusy, setPhotoBusy] = useState({}); // stopId -> true (올리는 중)
  const [cropPath, setCropPath] = useState(null); // 위치 조정 중인 대표 사진

  const safeDayIdx = Math.min(dayIdx, trip.days.length - 1);
  const day = trip.days[safeDayIdx];

  // 이 여행의 특정 스팟을 고치는 도우미
  function editStop(stopId, mutator) {
    update((st) => {
      const t = st.trips.find((x) => x.id === trip.id);
      const d = t && t.days[safeDayIdx];
      const s = d && d.stops.find((x) => x.id === stopId);
      if (s) mutator(s, d);
    });
  }

  // 이 여행 자체를 고치는 도우미 (대표 사진 등)
  function editTrip(mutator) {
    update((st) => {
      const t = st.trips.find((x) => x.id === trip.id);
      if (t) mutator(t);
    });
  }

  // ===== 사진 =====
  async function pickPhoto(stopId, file) {
    setPhotoBusy((b) => ({ ...b, [stopId]: true }));
    try {
      const meta = await photoApi.upload(trip.id, stopId, file);
      let old = null;
      editTrip((t) => {
        for (const d of t.days) {
          const s = d.stops.find((x) => x.id === stopId);
          if (!s) continue;
          old = s.photo?.path || null;
          s.photo = meta;
        }
        // 대표 사진이 없으면 첫 사진을 대표로, 바꾼 사진이 대표였으면 새 사진으로
        if (!t.coverPhoto || t.coverPhoto === old) t.coverPhoto = meta.path;
      });
      if (old) removePhotos([old]);
    } catch (e) {
      alert(e.message || "사진을 올리지 못했어요.");
    } finally {
      setPhotoBusy((b) => ({ ...b, [stopId]: false }));
    }
  }

  function removeStopPhoto(stopId) {
    if (!confirm("이 스팟 사진을 지울까요?")) return;
    let old = null;
    editTrip((t) => {
      for (const d of t.days) {
        const s = d.stops.find((x) => x.id === stopId);
        if (!s || !s.photo) continue;
        old = s.photo.path;
        s.photo = null;
      }
      if (old && t.coverPhoto === old) t.coverPhoto = null;
    });
    if (old) removePhotos([old]);
  }

  function setCover(path) {
    const turningOn = trip.coverPhoto !== path;
    editTrip((t) => {
      t.coverPhoto = turningOn ? path : null; // 한 번 더 누르면 대표 해제
    });
    if (turningOn) setCropPath(path); // 대표로 고르면 바로 위치 조정 창
  }

  // 좌표가 없는 스팟은 자동으로 위치 인식
  useEffect(() => {
    if (readOnly) return; // 남의 페이지에서는 저장하지 않는다
    for (const s of day.stops) {
      if (!s.query || (s.lat && s.lng)) continue;
      const key = `${s.id}|${s.query}`;
      if (attempted.current.has(key)) continue;
      attempted.current.add(key);
      setGeoStatus((g) => ({ ...g, [s.id]: "pending" }));
      geocode(s.query, trip.isDomestic)
        .then((r) => {
          if (!r) {
            setGeoStatus((g) => ({ ...g, [s.id]: "fail" }));
            return;
          }
          setGeoStatus((g) => ({ ...g, [s.id]: undefined }));
          editStop(s.id, (stop) => {
            if (stop.query !== s.query) return; // 그사이 검색어가 바뀌었으면 무시
            stop.lat = r.lat;
            stop.lng = r.lng;
            stop._display = r.display;
          });
        })
        .catch(() => setGeoStatus((g) => ({ ...g, [s.id]: "error" })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, trip.isDomestic, readOnly]);

  function addStop() {
    update((st) => {
      st.trips.find((x) => x.id === trip.id).days[safeDayIdx].stops.push(newStop());
    });
  }

  function reorder(from, to) {
    if (from == null || to == null || from === to) return;
    update((st) => {
      const arr = st.trips.find((x) => x.id === trip.id).days[safeDayIdx].stops;
      if (from < 0 || from >= arr.length || to < 0 || to >= arr.length) return;
      const [moved] = arr.splice(from, 1);
      arr.splice(to, 0, moved);
    });
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  return (
    <div id="detailView">
      <div className="detailWrap">
        <div className="detailTop">
          <div>
            <h2>{titleForTrip(trip, userName)}</h2>
            <div className="meta">
              {dateRangeLabel(trip)}
              {showVisibility && (trip.visibility === "public" ? " · 🌐 공개" : " · 🔒 비공개")}
            </div>
          </div>
          <div className="tripHeaderRight">
            {tripLink && (
              <button
                type="button"
                className="ioBtn tripLinkBtn"
                title={tripLink}
                onClick={async () => {
                  const r = await shareLink(tripLink, titleForTrip(trip, userName));
                  if (r === "failed") window.prompt("아래 주소를 복사해서 공유하세요", tripLink);
                  setLinkMsg(r === "copied" ? "복사됨!" : "");
                  setTimeout(() => setLinkMsg(""), 2000);
                }}
              >
                {linkMsg || "🔗 이 여행 링크"}
              </button>
            )}
            {!readOnly && (
              <button id="detailGearBtn" type="button" aria-label="편집" onClick={onEdit}>
                ⚙️
              </button>
            )}
            <div className="themeDot" style={{ background: trip.color || "#ddd" }} />
          </div>
        </div>

        <div className="dayTabs">
          {trip.days.map((d, i) => (
            <button
              key={d.id}
              className={"tab" + (!gallery && i === safeDayIdx ? " active" : "")}
              onClick={() => {
                setDayIdx(i);
                setGallery(false);
              }}
            >
              {d.label || `Day ${i + 1}`}
            </button>
          ))}
          <button className={"tab galTab" + (gallery ? " active" : "")} onClick={() => setGallery(true)}>
            📷 모아보기
          </button>
        </div>

        {gallery ? (
          <PhotoGallery trip={trip} />
        ) : (
        <div className="content" ref={contentRef} style={{ "--leftW": leftW + "px" }}>
          <div
            className="splitter"
            role="separator"
            aria-orientation="vertical"
            aria-label="카드·지도 너비 조절"
            title="끌어서 너비 조절 (더블클릭: 원래대로)"
            onPointerDown={startSplit}
            onDoubleClick={() => saveLeftW(LEFT_DEFAULT)}
          />
          <div className="left">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              modifiers={[restrictToVerticalAxis]}
              onDragEnd={({ active, over }) => {
                if (!over || active.id === over.id) return;
                reorder(day.stops.findIndex((x) => x.id === active.id), day.stops.findIndex((x) => x.id === over.id));
              }}
            >
            <SortableContext items={day.stops.map((x) => x.id)} strategy={verticalListSortingStrategy}>
            <div id="stopsList">
              {day.stops.map((s, i) => (
                <StopCard
                  key={s.id}
                  stop={s}
                  index={i}
                  status={geoStatus[s.id]}
                  readOnly={readOnly}
                  photo={
                    readOnly
                      ? { isCover: !!s.photo?.path && trip.coverPhoto === s.photo.path }
                      : photoApi && {
                          isCover: !!s.photo?.path && trip.coverPhoto === s.photo.path,
                          busy: !!photoBusy[s.id],
                          onPick: (f) => pickPhoto(s.id, f),
                          onRemove: () => removeStopPhoto(s.id),
                          onSetCover: () => setCover(s.photo.path),
                          onAdjust: () => setCropPath(s.photo.path),
                        }
                  }
                  onSave={(patch) => editStop(s.id, (stop) => Object.assign(stop, patch))}
                  onApply={(patch) => {
                    // 다시 인식: 좌표를 지우면 위 자동 인식이 다시 돈다
                    attempted.current.delete(`${s.id}|${patch.query}`);
                    editStop(s.id, (stop) => Object.assign(stop, patch, { lat: null, lng: null, _display: null }));
                  }}
                  onDelete={() => {
                    const path = s.photo?.path;
                    editTrip((t) => {
                      const d = t.days[safeDayIdx];
                      d.stops = d.stops.filter((x) => x.id !== s.id);
                      if (path && t.coverPhoto === path) t.coverPhoto = null;
                    });
                    if (path) removePhotos([path]);
                  }}
                />
              ))}
            </div>
            </SortableContext>
            </DndContext>
            {!readOnly && (
              <button className="btn" style={{ width: "100%", marginTop: 8 }} onClick={addStop}>
                스팟 추가
              </button>
            )}
            {!readOnly && <div className="hint">
              • Query 수정 후 <b>Enter</b> 치면 해당 스팟만 다시 인식한다.
              <br />• 저장은 자동이다. (홈의 <b>백업</b>으로 파일 보관 가능)
              <br />• 스팟 카드 왼쪽 <b>⋮⋮ 손잡이</b>를 끌어서 순서를 바꿀 수 있다.
            </div>}
            {readOnly && !day.stops.length && <div className="hint">이 날은 아직 스팟이 없어요.</div>}
          </div>
          <div className="right">
            <TripMap isDomestic={!!trip.isDomestic} stops={day.stops} lineColor={lineColorFor(trip.color)} />
          </div>
        </div>
        )}
      </div>
      {cropPath && findPhotoMeta(trip, cropPath) && (
        <CoverCropModal
          meta={findPhotoMeta(trip, cropPath)}
          crop={trip.coverCrop?.path === cropPath ? trip.coverCrop : null}
          onClose={() => setCropPath(null)}
          onSave={(crop) => {
            editTrip((t) => {
              t.coverCrop = crop;
            });
            setCropPath(null);
          }}
        />
      )}
    </div>
  );
}
