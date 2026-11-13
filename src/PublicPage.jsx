import { useEffect, useMemo, useState } from "react";
import Workspace from "./Workspace.jsx";
import { fetchPublicPage } from "./lib/cloud.js";
import { publicUrl, shareLink, tripSlugs, tripUrl } from "./lib/share.js";

// 남의 공개 페이지: #/u/아이디 (로그인 없이 볼 수 있음, 보기 전용)
// 여행 하나: #/u/아이디/여행이름 (예: #/u/emily/busan)
export default function PublicPage({ username, tripSlug = null }) {
  const [page, setPage] = useState(undefined); // undefined = 불러오는 중, null = 없음
  const [err, setErr] = useState("");
  const [shareMsg, setShareMsg] = useState("");

  useEffect(() => {
    setPage(undefined);
    fetchPublicPage(username)
      .then(setPage)
      .catch((e) => setErr(e.message || "불러오지 못했어요."));
  }, [username]);

  const slugs = useMemo(() => tripSlugs(page?.trips), [page]);
  const openTripId = useMemo(() => {
    if (!page || !tripSlug) return null;
    for (const [id, sl] of slugs) if (sl === tripSlug) return id;
    return page.trips.some((t) => t.id === tripSlug) ? tripSlug : null; // 예전 주소(id)도 열리게
  }, [page, slugs, tripSlug]);

  if (err) return <div className="authWrap authErr">{err}</div>;
  if (page === undefined) return <div className="authWrap hint">불러오는 중...</div>;
  if (page === null) {
    return (
      <div className="authWrap">
        <div className="authCard">
          <div style={{ fontWeight: 700 }}>@{username} 님을 찾을 수 없어요.</div>
          <a className="btn" href="#/">
            내 여행으로 가기
          </a>
        </div>
      </div>
    );
  }

  return (
    <Workspace
      key={username}
      readOnly
      openTripId={openTripId}
      onTripOpen={(id) => {
        const next = id && slugs.get(id) ? `#/u/${page.profile.username}/${encodeURIComponent(slugs.get(id))}` : `#/u/${page.profile.username}`;
        if (window.location.hash !== next) window.location.hash = next;
      }}
      tripLink={(t) => (slugs.get(t.id) ? tripUrl(page.profile.username, slugs.get(t.id)) : null)}
      character={page.profile.character}
      bag={page.profile.bag}
      initial={{ userName: page.profile.display_name, viewMode: "cards", calendarYear: new Date().getFullYear(), calendarMonth: new Date().getMonth(), trips: page.trips }}
      shareAction={
        <button
          className="ioBtn"
          onClick={async () => {
            const url = publicUrl(page.profile.username);
            const r = await shareLink(url, `${page.profile.display_name}-in-World`);
            if (r === "failed") window.prompt("아래 주소를 복사해서 공유하세요", url);
            setShareMsg(r === "copied" ? "복사됨!" : "");
            setTimeout(() => setShareMsg(""), 2000);
          }}
        >
          {shareMsg || (
            <>
              🔗 <span className="lbl">링크 공유</span>
            </>
          )}
        </button>
      }
      trailingActions={
        <a className="ioBtn" href="#/" style={{ textDecoration: "none" }}>
          나도 만들기
        </a>
      }
      banner={
        tripSlug && !openTripId ? (
          <div className="banner" style={{ fontWeight: 500 }}>
            <span>이 여행은 없거나 비공개로 바뀌었어요. 다른 공개 여행을 둘러보세요.</span>
          </div>
        ) : (
        <div className="banner" style={{ fontWeight: 500 }}>
          <span>
            🌐 <b>@{page.profile.username}</b> 님이 공개한 여행이에요.
          </span>
        </div>
        )
      }
    />
  );
}
