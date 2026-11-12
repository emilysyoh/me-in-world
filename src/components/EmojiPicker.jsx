import { useEffect, useRef, useState } from "react";

export const EMOJIS = [
  "✈️", "📍", "📸", "🛍️", "🧋", "🍜", "🥟", "🍲", "☕", "🍰", "🛳️", "🌉", "🏙️", "🧖‍♀️",
  "💅", "🧸", "🎀", "🩷", "🩶", "⭐", "🧭", "🚇", "🚕", "🏨", "🛫", "🛬", "🌳", "🏛️",
  "🧁", "🍸", "🍹", "🥂", "🥢", "🍢", "🍖", "🎡", "🪩", "👙", "👗", "🖼️", "📿",
];

// 스팟 이모지 선택 버튼 + 팝업
export default function EmojiPicker({ value, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  return (
    <div className="emojiCell" style={{ position: "relative" }} ref={ref}>
      <button className="emojiBtn" title="이모지 선택" onClick={() => setOpen((o) => !o)}>
        {value}
      </button>
      <div className={"emojiPop" + (open ? " open" : "")} aria-hidden={!open}>
        {EMOJIS.map((e) => (
          <button
            key={e}
            className="emojiOpt"
            type="button"
            onClick={() => {
              setOpen(false);
              onPick(e);
            }}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
