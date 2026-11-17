import { useLayoutEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import EmojiPicker from "./EmojiPicker.jsx";
import StopPhoto, { PhotoAddButton } from "./StopPhoto.jsx";

const two = (v) => (v || "").replace(/\D/g, "").slice(0, 2);

function joinTime(hh, mm) {
  const h = two(hh);
  const m = two(mm);
  return h || m ? `${h.padStart(2, "0")}:${m.padStart(2, "0")}` : "";
}

// 스팟 카드 하나: 이모지 · 시간 · 이름 · 검색어(Query) · 인식 상태
// photo: 사진 기능(계정 모드에서만) { isCover, busy, onPick(file), onRemove(), onSetCover() }
// 캡션 입력칸: 길면 줄이 늘어나는 입력칸 (Enter 는 줄바꿈 대신 반영)
function AutoGrowText({ value, ...rest }) {
  const ref = useRef(null);
  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  };
  useLayoutEffect(fit, [value]);
  useLayoutEffect(() => {
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => ro && ro.disconnect();
  }, []);
  return <textarea ref={ref} rows={1} value={value} {...rest} />;
}

export default function StopCard({ stop, index, status, readOnly = false, photo = null, onSave, onApply, onDelete }) {
  // 왼쪽 손잡이로만 끌어서 순서 바꾸기 (폰에서도 스크롤과 안 헷갈림)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: stop.id, disabled: readOnly });
  const [hh, setHh] = useState((stop.time || "").split(":")[0] || "");
  const [mm, setMm] = useState((stop.time || "").split(":")[1] || "");
  const [name, setName] = useState(stop.name || "");
  const [query, setQuery] = useState(stop.query || "");

  const fields = () => ({ time: joinTime(hh, mm), name: name.trim(), query: query.trim() });
  const saveQuiet = () => onSave({ time: joinTime(hh, mm), name: name.trim() }); // 칸에서 나갈 때 자동 저장
  const apply = () => onApply(fields());
  const onEnter = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      apply();
    }
  };

  let statusEl = <span style={{ opacity: 0 }}>.</span>;
  if (stop.query) {
    if (stop.lat && stop.lng) {
      statusEl = (
        <>
          <span className="statusDot">✓</span>
          <span>인식 완료</span>
        </>
      );
    } else if (status === "fail") {
      statusEl = <span>⚠ 위치 자동 인식 실패 — Query를 더 정확한 주소/지점명으로 바꿔</span>;
    } else if (status === "error") {
      statusEl = <span>⚠ 네트워크/인식 오류 — 다시 시도</span>;
    } else {
      statusEl = (
        <>
          <span className="statusDot">⏳</span>
          <span>자동 인식 중...</span>
        </>
      );
    }
  }

  // 보기 전용 (남의 공개 페이지)
  if (readOnly) {
    return (
      <div className="stop stopView">
        <div className="stopViewMain">
        <div className="spotHeader" style={{ gridTemplateColumns: "34px 52px 1fr" }}>
          <span className="emojiBtn">{stop.emoji || "📍"}</span>
          <div className="timeWrap" style={{ fontSize: 12, color: "rgba(17,24,39,.75)" }}>{stop.time || ""}</div>
          <div className="spotNameWrap">
            <div className="spotNum">{index + 1}.</div>
            <b style={{ fontSize: 12 }}>{stop.name || "Spot"}</b>
          </div>
        </div>
        {stop.query && <div className="stopQuery">{stop.query}</div>}
        </div>
        {stop.photo?.path && <StopPhoto stop={stop} readOnly isCover={photo?.isCover} />}
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      className={"stop stopEdit" + (isDragging ? " dragging" : "")}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <button type="button" className="dragHandle" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label="끌어서 순서 바꾸기" title="끌어서 순서 바꾸기">
        <span />
      </button>
      <div className="stopBody">
      <div className="spotHeader">
        <EmojiPicker value={stop.emoji || "📍"} onPick={(emoji) => onSave({ time: joinTime(hh, mm), name: name.trim(), emoji })} />

        <div className="timeCell">
          <div className="timeWrap">
            <input
              inputMode="numeric"
              maxLength={2}
              placeholder="HH"
              value={hh}
              onChange={(e) => {
                const v = two(e.target.value);
                setHh(v);
                if (v.length === 2) e.target.parentElement.querySelectorAll("input")[1].focus();
              }}
              onBlur={saveQuiet}
              onKeyDown={onEnter}
            />
            <span className="colon">:</span>
            <input
              inputMode="numeric"
              maxLength={2}
              placeholder="MM"
              value={mm}
              onChange={(e) => setMm(two(e.target.value))}
              onBlur={saveQuiet}
              onKeyDown={onEnter}
            />
          </div>
        </div>

        <div className="spotNameWrap">
          <div className="spotNum">{index + 1}.</div>
          <AutoGrowText
            className="captionInput"
            value={name}
            placeholder="캡션 입력"
            onChange={(e) => setName(e.target.value)}
            onBlur={saveQuiet}
            onKeyDown={onEnter}
          />
        </div>

        <button className="iconBtnX" title="삭제" onClick={onDelete}>
          X
        </button>
      </div>

      <div className="qRow" style={photo && !stop.photo?.path ? { gridTemplateColumns: "minmax(0,1fr) 40px 40px" } : undefined}>
        <input value={query} placeholder="Query (주소/지점명)" onChange={(e) => setQuery(e.target.value)} onKeyDown={onEnter} />
        <button className="iconBtnCheck" title="적용" onClick={apply}>
          ✓
        </button>
        {photo && !stop.photo?.path && <PhotoAddButton disabled={photo.busy} onPick={photo.onPick} />}
      </div>

      {photo && (
        <StopPhoto
          stop={stop}
          isCover={photo.isCover}
          busy={photo.busy}
          onPick={photo.onPick}
          onRemove={photo.onRemove}
          onSetCover={photo.onSetCover}
          onAdjust={photo.onAdjust}
        />
      )}

      <div className="spotFoot">
        <div className="statusLine">{statusEl}</div>
        <div className="hintRight">Enter로 반영</div>
      </div>
      </div>
    </div>
  );
}
