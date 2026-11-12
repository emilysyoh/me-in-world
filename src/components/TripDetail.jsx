import { useEffect, useRef, useState } from "react";
import { titleForTrip, dateRangeLabel, newStop } from "../lib/trip.js";
import { geocode } from "../lib/geocode.js";
import StopCard from "./StopCard.jsx";
import TripMap from "./TripMap.jsx";

// 여행 상세: Day 탭 + 스팟 목록 + 지도
export default function TripDetail({ trip, userName, update, onEdit, readOnly = false, showVisibility = false }) {
  const [dayIdx, setDayIdx] = useState(0);
  const [geoStatus, setGeoStatus] = useState({}); // stopId -> "pending" | "fail" | "error"
  const attempted = useRef(new Set()); // 같은 검색어를 반복 요청하지 않게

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

  const dragFrom = useRef(null);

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
            <button key={d.id} className={"tab" + (i === safeDayIdx ? " active" : "")} onClick={() => setDayIdx(i)}>
              {d.label || `Day ${i + 1}`}
            </button>
          ))}
        </div>

        <div className="content">
          <div className="left">
            <div id="stopsList">
              {day.stops.map((s, i) => (
                <StopCard
                  key={s.id}
                  stop={s}
                  index={i}
                  status={geoStatus[s.id]}
                  readOnly={readOnly}
                  onSave={(patch) => editStop(s.id, (stop) => Object.assign(stop, patch))}
                  onApply={(patch) => {
                    // 다시 인식: 좌표를 지우면 위 자동 인식이 다시 돈다
                    attempted.current.delete(`${s.id}|${patch.query}`);
                    editStop(s.id, (stop) => Object.assign(stop, patch, { lat: null, lng: null, _display: null }));
                  }}
                  onDelete={() =>
                    editStop(s.id, (stop, d) => {
                      d.stops = d.stops.filter((x) => x.id !== stop.id);
                    })
                  }
                  onDragStart={() => (dragFrom.current = i)}
                  onDrop={() => {
                    reorder(dragFrom.current, i);
                    dragFrom.current = null;
                  }}
                />
              ))}
            </div>
            {!readOnly && (
              <button className="btn" style={{ width: "100%", marginTop: 8 }} onClick={addStop}>
                스팟 추가
              </button>
            )}
            {!readOnly && <div className="hint">
              • Query 수정 후 <b>Enter</b> 치면 해당 스팟만 다시 인식한다.
              <br />• 저장은 자동이다. (홈의 <b>백업</b>으로 파일 보관 가능)
              <br />• 스팟 카드는 <b>드래그</b>해서 순서를 바꿀 수 있다.
            </div>}
            {readOnly && !day.stops.length && <div className="hint">이 날은 아직 스팟이 없어요.</div>}
          </div>
          <div className="right">
            <TripMap isDomestic={!!trip.isDomestic} stops={day.stops} />
          </div>
        </div>
      </div>
    </div>
  );
}
