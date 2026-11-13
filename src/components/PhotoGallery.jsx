import { useState } from "react";
import { usePhotoUrl } from "../lib/photos.js";
import { PhotoLightbox } from "./StopPhoto.jsx";

// 사진 한 장 + 이모지·캡션·위치 겹쳐 보이기
// 크게 보기 (모아보기 안에서 좌우로 넘기기)
function GalleryLightbox({ items, index, setIndex, onClose }) {
  const it = items[index];
  const url = usePhotoUrl(it.stop.photo.path);
  const n = items.length;
  return (
    <PhotoLightbox
      url={url}
      alt={it.stop.name || "여행 사진"}
      caption={`${it.stop.emoji || "📍"} ${it.stop.name || "Spot"}${it.stop.query ? " · " + it.stop.query : ""}`}
      counter={n > 1 ? `${index + 1} / ${n}` : null}
      onPrev={n > 1 ? () => setIndex((index - 1 + n) % n) : null}
      onNext={n > 1 ? () => setIndex((index + 1) % n) : null}
      onClose={onClose}
    />
  );
}

function Tile({ item, onOpen }) {
  const url = usePhotoUrl(item.stop.photo.path);
  return (
    <button type="button" className="galTile" onClick={onOpen}>
      {url ? <img src={url} alt={item.stop.name || "여행 사진"} loading="lazy" /> : <span className="photoBusy">…</span>}
      <span className="galDay">{item.dayLabel}</span>
      {item.isCover && <span className="coverTag galCover">대표</span>}
      <span className="galCap">
        <span className="galTitle">
          <span className="galEmoji">{item.stop.emoji || "📍"}</span>
          <span>{item.stop.name || "Spot"}</span>
        </span>
        {(item.stop.query || item.stop.time) && (
          <span className="galWhere">
            {item.stop.time && <span>{item.stop.time}</span>}
            {item.stop.time && item.stop.query && " · "}
            {item.stop.query}
          </span>
        )}
      </span>
    </button>
  );
}

// 모아보기: 이 여행에 올린 사진 전체 (Day 순서 → 스팟 순서)
export default function PhotoGallery({ trip }) {
  const [open, setOpen] = useState(null);
  const items = [];
  trip.days.forEach((d, i) =>
    (d.stops || []).forEach((s) => {
      if (s.photo?.path) items.push({ stop: s, dayLabel: d.label || `Day ${i + 1}`, isCover: trip.coverPhoto === s.photo.path });
    })
  );

  if (!items.length) return <div className="galEmpty hint">아직 올린 사진이 없어요. Day 탭에서 스팟마다 📷 으로 사진을 올리면 여기 모여요.</div>;

  return (
    <div className="gallery">
      {items.map((it, i) => (
        <Tile key={it.stop.id} item={it} onOpen={() => setOpen(i)} />
      ))}
      {open !== null && open < items.length && <GalleryLightbox items={items} index={open} setIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}
