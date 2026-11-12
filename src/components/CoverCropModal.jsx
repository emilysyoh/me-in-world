import { useEffect, useRef, useState } from "react";
import { usePhotoUrl, clampCrop, coverImgStyle, panCrop } from "../lib/photos.js";

// 대표 사진 위치·확대 조정 (카드 액자 16:10 그대로 미리보기)
export default function CoverCropModal({ meta, crop, onSave, onClose }) {
  const url = usePhotoUrl(meta.path);
  const [c, setC] = useState(() => clampCrop(meta, crop));
  const frameRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function down(e) {
    e.preventDefault();
    frameRef.current.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: c };
  }
  function move(e) {
    if (!drag.current) return;
    const w = frameRef.current.getBoundingClientRect().width;
    setC(panCrop(meta, drag.current.start, e.clientX - drag.current.x, e.clientY - drag.current.y, w));
  }
  function up() {
    drag.current = null;
  }
  function wheel(e) {
    setC((prev) => clampCrop(meta, { ...prev, zoom: prev.zoom * (e.deltaY < 0 ? 1.06 : 1 / 1.06) }));
  }

  return (
    <div className="overlay show" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal cropModal">
        <div className="modalHead" style={{ background: "#e5e7eb" }}>
          <h3>대표 사진 위치 조정</h3>
          <button type="button" className="btn ghost small" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="modalBody">
          <div
            ref={frameRef}
            className="cropFrame"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onWheel={wheel}
            aria-label="사진을 끌어서 보일 부분을 옮기세요"
          >
            {url ? <img src={url} alt="" draggable={false} style={coverImgStyle(meta, c)} /> : <span className="photoBusy">불러오는 중…</span>}
          </div>
          <div className="cropTools">
            <span aria-hidden="true">－</span>
            <input
              type="range"
              min="1"
              max="4"
              step="0.01"
              value={c.zoom}
              aria-label="확대"
              onChange={(e) => setC(clampCrop(meta, { ...c, zoom: Number(e.target.value) }))}
            />
            <span aria-hidden="true">＋</span>
            <button type="button" className="photoAct" onClick={() => setC(clampCrop(meta, { cx: 0.5, cy: 0.5, zoom: 1 }))}>
              처음대로
            </button>
          </div>
          <div className="hint" style={{ margin: 0 }}>
            사진을 끌어서 보일 부분을 옮기고, 슬라이더(또는 마우스 휠)로 확대해요. 홈 카드에 이 모양 그대로 나와요.
          </div>
        </div>
        <div className="modalFoot">
          <button type="button" className="btn primary" onClick={() => onSave({ path: meta.path, cx: c.cx, cy: c.cy, zoom: c.zoom })}>
            저장
          </button>
        </div>
      </div>
    </div>
  );
}
