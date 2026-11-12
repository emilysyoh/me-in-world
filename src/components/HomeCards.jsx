import { cardTitleLines, cardDateRange } from "../lib/trip.js";

// 홈: 여행 카드 목록 + 추가 카드
export default function HomeCards({ trips, userName, readOnly = false, showVisibility = false, onOpen, onDelete, onAdd }) {
  return (
    <div id="cardsView">
      <div className="grid" id="tripGrid">
        {trips.map((trip) => {
          const [who, where] = cardTitleLines(trip, userName);
          return (
            <div
              key={trip.id}
              className="tripCard"
              style={{ "--accent": trip.color || "#e5e7eb", "--titleColor": trip.titleColor || "#111827" }}
              onClick={() => onOpen(trip.id)}
            >
              {showVisibility && trip.visibility === "public" && (
                <span className="visBadge" title="공개된 여행">🌐 공개</span>
              )}
              {!readOnly && <button
                className="tripDelBtn"
                type="button"
                title="삭제"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(trip.id);
                }}
              >
                ×
              </button>}
              <div className="tripTitle">
                {who}
                <br />
                {where}
              </div>
              <div className="tripDates">
                {trip.startDate && trip.endDate ? cardDateRange(trip.startDate, trip.endDate) : "날짜 미정"}
              </div>
            </div>
          );
        })}
        {!readOnly && (
          <div className="tripCard tripPlus" onClick={onAdd}>
            +
          </div>
        )}
        {readOnly && !trips.length && <div className="hint">아직 공개된 여행이 없어요.</div>}
      </div>
    </div>
  );
}
