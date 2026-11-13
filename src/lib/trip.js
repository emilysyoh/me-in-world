// 여행 데이터 관련 작은 도우미 함수들

export function uid() {
  return Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
}

export function parseDate(s) {
  if (!s) return null;
  const d = new Date(String(s).trim() + "T00:00:00");
  return isNaN(d.getTime()) ? null : d;
}

export function daysBetween(a, b) {
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

// "Emily, Amy in SHANGHAI"
export function titleForTrip(trip, userName) {
  const where = (trip.where || "").trim() || "Trip";
  if (trip.withMode === "with" && (trip.withWhom || "").trim()) {
    return `${userName}, ${trip.withWhom.trim()} in ${where}`;
  }
  return `${userName} in ${where}`;
}

// 홈 카드용 두 줄 제목: ["Emily, Amy", "in SHANGHAI"]
export function cardTitleLines(trip, userName) {
  const me = (trip.name || userName || "Me").trim() || "Me";
  const withWhom = String(trip.withWhom || "").trim();
  const withMode = trip.withMode || (withWhom ? "with" : "alone");
  const who = withMode === "alone" || !withWhom ? me : `${me}, ${withWhom}`;
  return [who, `in ${trip.where || trip.destination || "Trip"}`];
}

export function dateRangeLabel(trip) {
  if (!trip.startDate || !trip.endDate) return "기간: 미정";
  if (trip.startDate === trip.endDate) return `기간: ${trip.startDate}`; // 당일치기
  return `기간: ${trip.startDate} ~ ${trip.endDate}`;
}

export function defaultDays(n = 3) {
  return Array.from({ length: n }, (_, i) => ({ id: uid(), label: `Day ${i + 1}`, stops: [] }));
}

// 여행 기간이 바뀌면 Day 개수를 맞춘다 (기존 Day의 스팟은 유지)
export function resizeDays(trip) {
  const s = parseDate(trip.startDate);
  const e = parseDate(trip.endDate);
  if (!s || !e) return;
  const n = daysBetween(s, e) + 1;
  if (n <= 0) return;
  const old = trip.days || [];
  const next = [];
  for (let i = 0; i < n; i++) {
    if (i < old.length) next.push({ ...old[i], label: `Day ${i + 1}` });
    else next.push({ id: uid(), label: `Day ${i + 1}`, stops: [] });
  }
  trip.days = next;
}

export function newStop() {
  return { id: uid(), time: "", emoji: "📍", name: "", query: "" };
}

// 카드용 날짜: 연도가 같으면 끝 날짜의 연도는 생략 → "2026-05-23 ~ 05-25"
// 연도가 다르면 둘 다 → "2025-12-30 ~ 2026-01-02"
export function cardDateRange(start, end) {
  const s = String(start);
  const e = String(end);
  if (s === e) return s; // 당일치기
  return s.slice(0, 4) === e.slice(0, 4) ? `${s} ~ ${e.slice(5)}` : `${s} ~ ${e}`;
}
