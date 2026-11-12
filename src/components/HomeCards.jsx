import { cardTitleLines } from "../lib/trip.js";

// 홈: 여행 카드 목록 + 추가 카드
export default function HomeCards({ trips, userName, onOpen, onDelete, onAdd }) {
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
              <button
                className="tripDelBtn"
                type="button"
                title="삭제"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(trip.id);
                }}
              >
                ×
              </button>
              <div className="tripTitle">
                {who}
                <br />
                {where}
              </div>
              <div className="tripDates">
                {trip.startDate && trip.endDate ? `${trip.startDate} ~ ${trip.endDate}` : "When: 미정"}
              </div>
            </div>
          );
        })}
        <div className="tripCard tripPlus" onClick={onAdd}>
          +
        </div>
      </div>
    </div>
  );
}
