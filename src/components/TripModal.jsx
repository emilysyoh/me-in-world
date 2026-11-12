import { useState } from "react";
import ColorPicker from "./ColorPicker.jsx";

// 여행 추가 / 편집 모달
export default function TripModal({ trip, cloud = false, onClose, onSave, onDelete }) {
  const editing = !!trip;
  const [where, setWhere] = useState(trip?.where || "");
  const [isDomestic, setIsDomestic] = useState(trip ? !!trip.isDomestic : false);
  const [withMode, setWithMode] = useState(trip?.withMode === "with" ? "with" : "alone");
  const [withWhom, setWithWhom] = useState(trip?.withWhom || "");
  const [tbd, setTbd] = useState(trip ? !(trip.startDate && trip.endDate) : true);
  const [startDate, setStartDate] = useState(trip?.startDate || "");
  const [endDate, setEndDate] = useState(trip?.endDate || "");
  const [themeKey, setThemeKey] = useState(trip?.themeKey || "Sky");
  const [customHex, setCustomHex] = useState(trip?.themeKey === "custom" ? trip.color : "");
  const [visibility, setVisibility] = useState(trip?.visibility === "public" ? "public" : "private");

  function save() {
    let s = null;
    let e = null;
    if (!tbd) {
      s = startDate || null;
      e = endDate || null;
      if (s && e && s > e) [s, e] = [e, s];
    }
    onSave({
      id: trip?.id,
      where: where.trim(),
      isDomestic,
      withMode,
      withWhom: withMode === "with" ? withWhom.trim() : "",
      startDate: s,
      endDate: e,
      themeKey,
      customHex,
      visibility,
    });
  }

  return (
    <div className="overlay show" id="tripOverlay">
      <div className="modal">
        <div className="modalHead">
          <h3>{editing ? "여행 편집" : "여행 추가"}</h3>
          <button className="btn ghost small" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="modalBody">
          <div className="field">
            <label>Where</label>
            <input placeholder="예: Shanghai" value={where} onChange={(e) => setWhere(e.target.value)} />
          </div>

          <div className="field">
            <label>국내/해외</label>
            <div className="tog">
              <div className={"chip" + (isDomestic ? " active" : "")} onClick={() => setIsDomestic(true)}>
                국내 (카카오맵)
              </div>
              <div className={"chip" + (!isDomestic ? " active" : "")} onClick={() => setIsDomestic(false)}>
                해외 (OSM)
              </div>
            </div>
            <div className="hint" style={{ marginTop: 6 }}>
              국내 여행은 카카오 지오코딩·카카오맵, 해외 여행은 OpenStreetMap(OSM) 지오코딩·지도 사용.
            </div>
          </div>

          <div className="field">
            <label>With whom</label>
            <div className="tog">
              <div className={"chip" + (withMode === "alone" ? " active" : "")} onClick={() => setWithMode("alone")}>
                Alone
              </div>
              <div className={"chip" + (withMode === "with" ? " active" : "")} onClick={() => setWithMode("with")}>
                With someone
              </div>
              <input
                placeholder="예: Amy"
                style={{ flex: 1, minWidth: 180 }}
                disabled={withMode !== "with"}
                value={withMode === "with" ? withWhom : ""}
                onChange={(e) => setWithWhom(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>When</label>
            <div className="tog">
              <input type="checkbox" checked={tbd} onChange={(e) => setTbd(e.target.checked)} />
              <span style={{ fontWeight: 700, color: "var(--muted)" }}>미정</span>
            </div>
            <div className={"dateRange" + (tbd ? " off" : "")}>
              <input type="date" disabled={tbd} value={tbd ? "" : startDate} onChange={(e) => setStartDate(e.target.value)} />
              <span className="dateTilde">~</span>
              <input type="date" disabled={tbd} value={tbd ? "" : endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label>테마 컬러</label>
            <ColorPicker
              themeKey={themeKey}
              customHex={customHex}
              onChange={(key, hex) => {
                setThemeKey(key);
                if (hex) setCustomHex(hex);
              }}
            />
          </div>

          {cloud && (
            <div className="field">
              <label>공개 범위</label>
              <div className="tog">
                <div className={"chip" + (visibility === "private" ? " active" : "")} onClick={() => setVisibility("private")}>
                  🔒 비공개
                </div>
                <div className={"chip" + (visibility === "public" ? " active" : "")} onClick={() => setVisibility("public")}>
                  🌐 공개
                </div>
              </div>
              <div className="hint" style={{ marginTop: 6 }}>
                공개하면 내 공개 페이지 주소를 아는 누구나 이 여행의 날짜·장소·일정을 볼 수 있어요. 다가오는 여행은 비공개를 추천해요.
              </div>
            </div>
          )}

          {editing && (
            <div className="modalDeleteRow">
              <button className="btn danger full" onClick={() => onDelete(trip.id)}>
                삭제
              </button>
            </div>
          )}

          <div className="hint">
            • With someone 선택 시 제목이 <b>{"{name}"}, Amy in Danang</b> 형태가 된다.
            <br />• When 미정이면 캘린더에 표시되지 않는다.
          </div>
        </div>
        <div className="modalFoot">
          <button className="btn primary" id="saveTripBtn" onClick={save}>
            저장
          </button>
        </div>
      </div>
    </div>
  );
}
