// 공개 페이지 주소 공유: 휴대폰에서는 공유 창(카톡 등), 컴퓨터에서는 클립보드 복사
export function publicUrl(username) {
  return `${window.location.origin}/#/u/${username}`;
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
