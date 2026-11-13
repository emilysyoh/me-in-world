import { romanize } from "./romanize.js";
// 공개 페이지 주소 공유: 휴대폰에서는 공유 창(카톡 등), 컴퓨터에서는 클립보드 복사
export function publicUrl(username) {
  return `${window.location.origin}/u/${username}`;
}

// 새로고침 없이 주소만 바꾸기 (공개 페이지 안에서 여행 열고 닫을 때)
export function navigate(path) {
  if (window.location.pathname + window.location.hash === path) return;
  window.history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    // 오래된 브라우저용
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e2) {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

// 반환: "shared" | "copied" | "failed"
export async function shareLink(url, title) {
  const isTouch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  if (isTouch && navigator.share) {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (e) {
      if (e && e.name === "AbortError") return "shared"; // 사용자가 공유 창을 닫음
    }
  }
  return (await copyText(url)) ? "copied" : "failed";
}

export { copyText };

// ===== 여행별 공개 주소: /u/아이디/여행이름 =====
function slugify(s) {
  const v = romanize(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // é → e
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return v || "trip";
}

// 공개된 여행들에 겹치지 않는 주소 이름을 붙인다 (보는 사람·주인 모두 같은 결과가 나오게 날짜·id 순으로 정함)
// 같은 이름이면 시작 날짜를 붙이고(busan-2026-07-23), 그래도 겹치면 -2, -3
export function tripSlugs(trips) {
  const pub = (trips || []).filter((t) => t.visibility === "public");
  const sorted = [...pub].sort((a, b) => String(a.startDate || "9999").localeCompare(String(b.startDate || "9999")) || String(a.id).localeCompare(String(b.id)));
  const base = new Map(sorted.map((t) => [t.id, slugify(t.where)]));
  const count = {};
  for (const s of base.values()) count[s] = (count[s] || 0) + 1;
  const used = new Set();
  const out = new Map();
  for (const t of sorted) {
    let s = base.get(t.id);
    if (count[s] > 1 && t.startDate) s = `${s}-${t.startDate}`;
    let final = s;
    for (let n = 2; used.has(final); n++) final = `${s}-${n}`;
    used.add(final);
    out.set(t.id, final);
  }
  return out;
}

export function tripUrl(username, slug) {
  return `${publicUrl(username)}/${encodeURIComponent(slug)}`;
}
