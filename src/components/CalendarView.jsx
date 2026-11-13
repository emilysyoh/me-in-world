import { useMemo, useState } from "react";
import { parseDate, titleForTrip } from "../lib/trip.js";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const DAY = 24 * 60 * 60 * 1000;

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// 한 주(7일) 안에 걸친 여행들을 막대로 배치: 겹치면 아래 줄로
function layoutWeek(weekStart, trips) {
  const weekEnd = new Date(weekStart.getTime() + 6 * DAY);
  const segs = [];
  for (const t of trips) {
    if (t._s > weekEnd || t._e < weekStart) continue;
    const s = t._s < weekStart ? weekStart : t._s;
    const e = t._e > weekEnd ? weekEnd : t._e;
    segs.push({
      trip: t,
      col: Math.round((s - weekStart) / DAY), // 0~6
      span: Math.round((e - s) / DAY) + 1,
      startsHere: t._s >= weekStart,
      endsHere: t._e <= weekEnd,
    });
  }
  // 왼쪽부터, 지난주에서 이어지는 여행 먼저, 긴 여행 먼저
  segs.sort((a, b) => a.col - b.col || Number(a.startsHere) - Number(b.startsHere) || b.span - a.span);
  const lanes = []; // 각 줄에서 마지막으로 차지한 칸
  for (const seg of segs) {
    let lane = lanes.findIndex((end) => end < seg.col);
    if (lane === -1) {
      lane = lanes.length;
      lanes.push(-1);
    }
    lanes[lane] = seg.col + seg.span - 1;
    seg.lane = lane;
  }
  return { segs, laneCount: lanes.length };
}

// 날짜가 있는 여행만, 시작 ≤ 끝으로 정리
function useDated(trips) {
  return useMemo(
    () =>
      trips
        .map((t) => ({ ...t, _s: parseDate(t.startDate), _e: parseDate(t.endDate) }))
        .filter((t) => t._s && t._e)
        .map((t) => (t._s > t._e ? { ...t, _s: t._e, _e: t._s } : t))
        .sort((a, b) => a._s - b._s),
    [trips]
  );
}

// 홈: 달력 — 기본은 1년(월 달력 12개), 달 제목을 누르면 그 달 크게 보기
export default function CalendarView(props) {
  const [mode, setMode] = useState("year");
  return mode === "year" ? (
    <YearCalendar
      {...props}
      onPickMonth={(m) => {
        props.onNav(props.year, m);
        setMode("month");
      }}
    />
  ) : (
    <MonthCalendar {...props} onBack={() => setMode("year")} />
  );
}

// 큰 월 달력 (‹ › 로 달 이동)
function MonthCalendar({ trips, userName, year, month, onNav, onOpen, onBack }) {
  const today = new Date();
  const dated = useDated(trips);

  // 달력에 그릴 주들: 그 달 1일이 있는 주의 일요일부터, 말일이 있는 주의 토요일까지
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const gridStart = new Date(year, month, 1 - first.getDay());
  const weeks = [];
  for (let ws = gridStart; ws <= last; ws = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 7)) weeks.push(ws);

  const inThisMonth = dated.filter((t) => !(t._e < first || t._s > last)).length;
  const undated = trips.length - dated.length;

  const go = (delta) => {
    const d = new Date(year, month + delta, 1);
    onNav(d.getFullYear(), d.getMonth());
  };

  return (
    <div id="calendarView" className="cal">
      <div className="calHead">
        <div className="calNav">
          <button type="button" className="calArrow" aria-label="이전 달" onClick={() => go(-1)}>
            ‹
          </button>
          <h2 className="calTitle">
            {year}년 {month + 1}월
          </h2>
          <button type="button" className="calArrow" aria-label="다음 달" onClick={() => go(1)}>
            ›
          </button>
        </div>
        <div className="calTools">
          <span className="calCount">{inThisMonth ? `이 달의 여행 ${inThisMonth}개` : "이 달엔 여행이 없어요"}</span>
          <button type="button" className="calToday" onClick={onBack}>
            1년 보기
          </button>
          <button type="button" className="calToday" onClick={() => onNav(today.getFullYear(), today.getMonth())}>
            오늘
          </button>
        </div>
      </div>

      <div className="calGrid">
        <div className="calWeekdays">
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={"calWd" + (i === 0 ? " sun" : i === 6 ? " sat" : "")}>
              {w}
            </div>
          ))}
        </div>

        {weeks.map((ws) => {
          const { segs, laneCount } = layoutWeek(ws, dated);
          return (
            <div
              key={ws.toISOString()}
              className="calWeek"
              style={{ gridTemplateRows: `30px repeat(${Math.max(laneCount, 2)}, 26px) 1fr` }}
            >
              {Array.from({ length: 7 }, (_, i) => {
                const d = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i);
                const other = d.getMonth() !== month;
                const cls = ["calDay", other && "other", i === 0 && "sun", i === 6 && "sat", sameDay(d, today) && "today"]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <div key={i} className={cls} style={{ gridColumn: i + 1 }}>
                    <span>{d.getDate()}</span>
                  </div>
                );
              })}
              {segs.map((seg) => (
                <button
                  key={seg.trip.id}
                  type="button"
                  className={"calBar" + (seg.startsHere ? " start" : "") + (seg.endsHere ? " end" : "")}
                  style={{
                    gridColumn: `${seg.col + 1} / span ${seg.span}`,
                    gridRow: seg.lane + 2,
                    background: seg.trip.color || "#e5e7eb",
                    color: seg.trip.titleColor || "#111827",
                  }}
                  title={titleForTrip(seg.trip, userName)}
                  onClick={() => onOpen(seg.trip.id)}
                >
                  {seg.startsHere || seg.col === 0 ? titleForTrip(seg.trip, userName) : ""}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      {undated > 0 && <div className="hint">날짜가 미정인 여행 {undated}개는 달력에 나오지 않아요. 여행 편집에서 날짜를 넣으면 바로 표시돼요.</div>}
    </div>
  );
}

const md = (d) => `${d.getMonth() + 1}.${d.getDate()}`;

// 1년 보기: 월 달력 12개 (‹ › 로 연도 이동)
function YearCalendar({ trips, userName, year, onNav, onOpen, onPickMonth }) {
  const today = new Date();
  const dated = useDated(trips);
  const yStart = new Date(year, 0, 1);
  const yEnd = new Date(year, 11, 31);
  const inYear = dated.filter((t) => !(t._e < yStart || t._s > yEnd)).length;
  const undated = trips.length - dated.length;

  return (
    <div id="calendarView" className="cal">
      <div className="calHead">
        <div className="calNav">
          <button type="button" className="calArrow" aria-label="이전 해" onClick={() => onNav(year - 1, 0)}>
            ‹
          </button>
          <h2 className="calTitle">{year}년</h2>
          <button type="button" className="calArrow" aria-label="다음 해" onClick={() => onNav(year + 1, 0)}>
            ›
          </button>
        </div>
        <div className="calTools">
          <span className="calCount">{inYear ? `${year}년 여행 ${inYear}개` : "이 해엔 여행이 없어요"}</span>
          <button type="button" className="calToday" onClick={() => onNav(today.getFullYear(), today.getMonth())}>
            올해
          </button>
        </div>
      </div>

      <div className="yearGridCal">
        {Array.from({ length: 12 }, (_, m) => {
          const first = new Date(year, m, 1);
          const last = new Date(year, m + 1, 0);
          const lead = first.getDay();
          const monthTrips = dated.filter((t) => !(t._e < first || t._s > last));
          const cells = [];
          for (let i = 0; i < lead; i++) cells.push(null);
          for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(year, m, d));
          return (
            <section key={m} className="miniMonth" aria-label={`${m + 1}월`}>
              <button type="button" className="miniTitle" onClick={() => onPickMonth(m)} title="이 달 크게 보기">
                {m + 1}월
              </button>
              <div className="miniGrid">
                {["일", "월", "화", "수", "목", "금", "토"].map((w, i) => (
                  <span key={w} className={"miniWd" + (i === 0 ? " sun" : i === 6 ? " sat" : "")}>
                    {w}
                  </span>
                ))}
                {cells.map((d, i) => {
                  if (!d) return <span key={"e" + i} />;
                  const hits = monthTrips.filter((t) => d >= t._s && d <= t._e);
                  const t = hits[0];
                  const dow = d.getDay();
                  const isToday = sameDay(d, today);
                  if (!t) {
                    return (
                      <span key={i} className={"miniDay" + (dow === 0 ? " sun" : dow === 6 ? " sat" : "") + (isToday ? " today" : "")}>
                        {d.getDate()}
                      </span>
                    );
                  }
                  const roundL = sameDay(d, t._s) || dow === 0 || d.getDate() === 1;
                  const roundR = sameDay(d, t._e) || dow === 6 || d.getDate() === last.getDate();
                  return (
                    <button
                      key={i}
                      type="button"
                      className={"miniDay on" + (roundL ? " rl" : "") + (roundR ? " rr" : "") + (isToday ? " today" : "")}
                      style={{ background: t.color || "#e5e7eb", color: t.titleColor || "#111827" }}
                      title={hits.map((h) => titleForTrip(h, userName)).join(" · ")}
                      onClick={() => onOpen(t.id)}
                    >
                      {d.getDate()}
                      {hits.length > 1 && <i className="miniMore" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              {monthTrips.length > 0 && (
                <div className="miniTrips">
                  {monthTrips.map((t) => (
                    <button key={t.id} type="button" className="miniTrip" onClick={() => onOpen(t.id)}>
                      <i style={{ background: t.color || "#e5e7eb" }} aria-hidden="true" />
                      <span className="miniTripName">{titleForTrip(t, userName)}</span>
                      <span className="miniTripDate">
                        {md(t._s) === md(t._e) ? md(t._s) : `${md(t._s)}–${md(t._e)}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {undated > 0 && <div className="hint">날짜가 미정인 여행 {undated}개는 달력에 나오지 않아요. 여행 편집에서 날짜를 넣으면 바로 표시돼요.</div>}
    </div>
  );
}
