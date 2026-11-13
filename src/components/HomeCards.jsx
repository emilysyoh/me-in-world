import { DndContext, MouseSensor, TouchSensor, KeyboardSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, useSortable, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cardTitleLines, cardDateRange } from "../lib/trip.js";
import { usePhotoUrl, findPhotoMeta, coverImgStyle } from "../lib/photos.js";

// 여행 카드 하나 (끌어서 순서 바꾸기 가능)
function TripCard({ trip, userName, readOnly, showVisibility, onOpen, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: trip.id, disabled: readOnly });
  const [who, where] = cardTitleLines(trip, userName);
  const cover = usePhotoUrl(trip.coverPhoto); // 대표 사진 (없으면 테마 색)
  return (
    <div
      ref={setNodeRef}
      className={"tripCard" + (isDragging ? " dragging" : "") + (readOnly ? "" : " draggable") + (cover ? " withCover" : "")}
      style={{
        "--accent": trip.color || "#e5e7eb",
        "--titleColor": trip.titleColor || "#111827",
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      onClick={() => onOpen(trip.id)}
      {...(readOnly ? { role: "button", tabIndex: 0 } : { ...attributes, ...listeners, "aria-roledescription": "끌어서 순서를 바꿀 수 있는 여행 카드" })}
      onKeyDown={(e) => {
        if (readOnly && (e.key === "Enter" || e.key === " ")) onOpen(trip.id);
        else if (!readOnly && listeners?.onKeyDown) listeners.onKeyDown(e);
      }}
    >
      {showVisibility &&
        (trip.visibility === "public" ? (
          <span className="visBadge" title="공개된 여행">
            🌐 공개
          </span>
        ) : (
          <span className="visBadge private" title="나만 보는 여행">
            🔒 비공개
          </span>
        ))}
      {!readOnly && (
        <button
          className="tripDelBtn"
          type="button"
          title="삭제"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete(trip.id);
          }}
        >
          ×
        </button>
      )}
      <div className="tripTitle">
        {who}
        <br />
        {where}
      </div>
      <div className="tripDates">{trip.startDate && trip.endDate ? cardDateRange(trip.startDate, trip.endDate) : "날짜 미정"}</div>
      {cover && (
        <div className="tripCover">
          <div className="tripCoverFrame">
            <img
              src={cover}
              alt=""
              draggable={false}
              style={coverImgStyle(findPhotoMeta(trip, trip.coverPhoto), trip.coverCrop?.path === trip.coverPhoto ? trip.coverCrop : null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// 홈: 여행 카드 목록 + 추가 카드
export default function HomeCards({ trips, userName, readOnly = false, showVisibility = false, onOpen, onDelete, onAdd, onReorder }) {
  // 마우스: 살짝 끌면(6px) 드래그 → 그냥 누르면 여행 열기
  // 터치: 꾹 누르고(0.35초) 끌어야 드래그 → 그냥 쓸면 평소처럼 스크롤
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  return (
    <div id="cardsView">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over && active.id !== over.id) onReorder && onReorder(active.id, over.id);
        }}
      >
        <SortableContext items={trips.map((t) => t.id)} strategy={rectSortingStrategy}>
          <div className="grid" id="tripGrid">
            {trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                userName={userName}
                readOnly={readOnly}
                showVisibility={showVisibility}
                onOpen={onOpen}
                onDelete={onDelete}
              />
            ))}
            {!readOnly && (
              <div className="tripCard tripPlus" onClick={onAdd}>
                +
              </div>
            )}
            {readOnly && !trips.length && <div className="hint">아직 공개된 여행이 없어요.</div>}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
