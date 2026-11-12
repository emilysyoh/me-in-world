import { useState } from "react";
import { parseDate, titleForTrip } from "../lib/trip.js";
import { presetForTrip } from "../lib/themes.js";

const MONTHS = [
  "1 January", "2 February", "3 March", "4 April", "5 May", "6 June",
  "7 July", "8 August", "9 September", "10 October", "11 November", "12 December",
];
const YEARS = Array.from({ length: 11 }, (_, i) => 2020 + i);

// 홈: 연도별 캘린더 (월마다 그 달에 걸친 여행 막대)
export default function CalendarView({ trips, userName, year, onYear, onOpen }) {
  const [yearOpen, setYearOpen] = useState(false);

  return (
    <div id="calendarView">
      <div className="calendarBar">
        <button className="yearBtn" id="yearBtn" onClick={() => setYearOpen(true)}>
          {year} ▾
        </button>
        <div className="hint" style={{ margin: 0, maxWidth: 520 }}>
          When이 <b>미정</b>인 여행은 캘린더에 표시되지 않는다. (Trip Detail에서 날짜를 넣으면 자동 표시됨)
        </div>
      </div>

      <div className="months" id="monthsGrid">
        {MONTHS.map((label, m) => {
          const monthStart = new Date(year, m, 1);
          const monthEnd = new Date(year, m + 1, 0);
          const inMonth = trips.filter((t) => {
            const s = parseDate(t.startDate);
            const e = parseDate(t.endDate);
            return s && e && !(e < monthStart || s > monthEnd);
          });
          return (
            <div className="monthCell" key={label}>
              <div className="monthHead">{label}</div>
              <div className="monthBody">
                {inMonth.map((t) => (
                  <div
                    key={t.id}
                    className="tripBar"
                    style={{ "--accent": t.color || presetForTrip(t).themeAccent }}
                    title={titleForTrip(t, userName)}
                    onClick={() => onOpen(t.id)}
                  >
                    {titleForTrip(t, userName)}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {yearOpen && (
        <div className="modalOverlay show" onClick={(e) => e.target === e.currentTarget && setYearOpen(false)}>
          <div className="modalCard" role="dialog" aria-modal="true" aria-label="연도 선택">
            <div className="modalHead2">
              <div className="modalTitle">연도 선택</div>
              <button className="modalClose" type="button" onClick={() => setYearOpen(false)}>
                ✕
              </button>
            </div>
            <div className="yearGrid">
              {YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  className={"yearOpt" + (y === year ? " active" : "")}
                  onClick={() => {
                    onYear(y);
                    setYearOpen(false);
                  }}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
