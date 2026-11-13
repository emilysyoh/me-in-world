import { useEffect, useRef, useState } from "react";
import { usePhotoUrl } from "../lib/photos.js";

// 크게 보기
export function PhotoLightbox({ url, alt, caption, onClose, onPrev, onNext, counter }) {
  // 키보드: ← → 로 넘기기, Esc 로 닫기
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && onPrev) onPrev();
      else if (e.key === "ArrowRight" && onNext) onNext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext]);

  // 폰: 옆으로 쓸어서 넘기기
  const touch = useRef(null);
  const stop = (e) => e.stopPropagation();

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-label="사진 크게 보기"
      onClick={onClose}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (dx > 50 && onPrev) onPrev();
        else if (dx < -50 && onNext) onNext();
      }}
    >
      {url ? <img src={url} alt={alt} onClick={stop} /> : <span className="photoBusy" style={{ color: "#fff" }}>…</span>}
      {caption && <div className="lightboxCap">{caption}</div>}
      {counter && <div className="lightboxCount">{counter}</div>}
      {onPrev && (
        <button type="button" className="lightboxNav prev" aria-label="이전 사진" onClick={(e) => (stop(e), onPrev())}>
          ‹
        </button>
      )}
      {onNext && (
        <button type="button" className="lightboxNav next" aria-label="다음 사진" onClick={(e) => (stop(e), onNext())}>
          ›
        </button>
      )}
      <button type="button" className="lightboxClose" aria-label="닫기" onClick={onClose}>
        ✕
      </button>
    </div>
  );
}

// 스팟 사진 칸: 사진이 있으면 미리보기 + (대표 사진 / 바꾸기 / 삭제), 없으면 아무것도 안 보임
export default function StopPhoto({ stop, readOnly, isCover, busy, onPick, onRemove, onSetCover, onAdjust }) {
  const url = usePhotoUrl(stop.photo?.path);
  const [open, setOpen] = useState(false);
  const fileRef = useRef(null);
  if (!stop.photo?.path && !busy) return null;

  return (
    <div className="photoRow">
      <button type="button" className="photoThumb" onClick={() => url && setOpen(true)} aria-label="사진 크게 보기">
        {busy ? <span className="photoBusy">올리는 중…</span> : url ? <img src={url} alt={stop.name || "스팟 사진"} /> : <span className="photoBusy">…</span>}
        {isCover && !busy && <span className="coverTag">대표</span>}
      </button>
      {!readOnly && !busy && (
        <div className="photoActions">
          <button type="button" className={"photoAct" + (isCover ? " on" : "")} onClick={onSetCover}>
            {isCover ? "★ 대표 사진" : "☆ 대표 사진으로"}
          </button>
          {isCover && onAdjust && (
            <button type="button" className="photoAct" onClick={onAdjust}>
              ✂ 위치 조정
            </button>
          )}
          <button type="button" className="photoAct" onClick={() => fileRef.current.click()}>
            바꾸기
          </button>
          <button type="button" className="photoAct danger" onClick={onRemove}>
            삭제
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files && e.target.files[0];
              e.target.value = "";
              if (f) onPick(f);
            }}
          />
        </div>
      )}
      {open && url && <PhotoLightbox url={url} alt={stop.name || "스팟 사진"} onClose={() => setOpen(false)} />}
    </div>
  );
}

// 스팟 카드의 📷 버튼 (사진이 없을 때 올리기)
export function PhotoAddButton({ onPick, disabled }) {
  const fileRef = useRef(null);
  return (
    <>
      <button type="button" className="iconBtnPhoto" title="사진 올리기 (스팟마다 1장)" disabled={disabled} onClick={() => fileRef.current.click()}>
        📷
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = "";
          if (f) onPick(f);
        }}
      />
    </>
  );
}
