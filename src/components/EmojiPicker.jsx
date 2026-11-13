import { useEffect, useMemo, useRef, useState } from "react";
import { EMOJI_GROUPS, loadEmojis, getRecent, pushRecent } from "../lib/emojis.js";

// 스팟 이모지 선택: 분류 탭 + 검색 (전체 이모지)
export default function EmojiPicker({ value, onPick }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(null);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const ref = useRef(null);

  // 바깥을 누르면 닫기
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  // 처음 열 때 이모지 목록 불러오기, 최근 사용이 있으면 최근 탭부터
  useEffect(() => {
    if (!open) return;
    setQ("");
    setTab(getRecent().length ? "recent" : 0);
    if (!all) loadEmojis().then(setAll).catch(() => setAll([]));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    if (!all) return [];
    const query = q.trim().toLowerCase();
    if (query) return all.filter((x) => x.k.includes(query) || x.e === query).slice(0, 240);
    if (tab === "recent") {
      const byChar = new Map(all.map((x) => [x.e, x]));
      return getRecent().map((e) => byChar.get(e) || { e, n: e });
    }
    return all.filter((x) => x.g === tab);
  }, [all, tab, q]);

  function pick(e) {
    pushRecent(e);
    setOpen(false);
    onPick(e);
  }

  const groupLabel = q.trim() ? `검색 결과 ${shown.length}개` : EMOJI_GROUPS.find((g) => g.id === tab)?.label;

  return (
    <div className="emojiCell" style={{ position: "relative" }} ref={ref}>
      <button type="button" className="emojiBtn" title="이모지 선택" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {value}
      </button>
      {open && (
        <div className="emojiPanel" role="dialog" aria-label="이모지 선택">
          <input
            className="emojiSearch"
            autoFocus
            placeholder="검색 (예: 카페, plane, heart)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="emojiTabs" role="tablist">
            {EMOJI_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={!q && tab === g.id}
                title={g.label}
                className={!q && tab === g.id ? "on" : ""}
                onClick={() => {
                  setQ("");
                  setTab(g.id);
                }}
              >
                {g.icon}
              </button>
            ))}
          </div>
          <div className="emojiGroupLabel">{groupLabel}</div>
          <div className="emojiGrid">
            {!all && <div className="emojiEmpty">불러오는 중...</div>}
            {all && !shown.length && <div className="emojiEmpty">{tab === "recent" && !q ? "아직 최근에 쓴 이모지가 없어요" : "찾는 이모지가 없어요"}</div>}
            {shown.map((x) => (
              <button key={x.e} type="button" className="emojiOpt" title={x.n} onClick={() => pick(x.e)}>
                {x.e}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
