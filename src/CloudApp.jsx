import { useEffect, useRef, useState } from "react";
import Workspace from "./Workspace.jsx";
import { fetchMyTrips, upsertTrips, deleteTrips, signOut, updateCharacter } from "./lib/cloud.js";
import CharacterPicker from "./components/CharacterPicker.jsx";
import { loadState } from "./lib/storage.js";
import { LS_KEY } from "./config.js";
import { publicUrl, shareLink, tripSlugs, tripUrl } from "./lib/share.js";
import { uploadStopPhoto } from "./lib/photos.js";
import SetPasswordModal from "./components/SetPasswordModal.jsx";

// 화면 설정(카드/캘린더, 연도)은 기기마다 브라우저에 저장
function loadPrefs(uid) {
  try {
    return JSON.parse(localStorage.getItem(`miw_prefs_${uid}`)) || {};
  } catch (e) {
    return {};
  }
}
function savePrefs(uid, st) {
  try {
    localStorage.setItem(`miw_prefs_${uid}`, JSON.stringify({ viewMode: st.viewMode, calendarYear: st.calendarYear, calendarMonth: st.calendarMonth }));
  } catch (e) {
    /* 무시 */
  }
}

// 이 브라우저에 로그인 전부터 있던 여행 (예시 여행 제외)
function localTrips() {
  try {
    if (!localStorage.getItem(LS_KEY) || localStorage.getItem("miw_local_moved")) return [];
  } catch (e) {
    return [];
  }
  return loadState().trips.filter((t) => !t._sample);
}

// 처음 저장하는 여행은 목록 순서대로 저장 시각을 조금씩 다르게 준다 (불러올 때 순서 유지)
function createdAtFor(trips, ids) {
  const now = Date.now();
  const out = {};
  trips.forEach((t, i) => {
    if (ids.has(t.id)) out[t.id] = new Date(now - i * 1000).toISOString();
  });
  return out;
}

// "11월 12일 14시 03분 21초에 저장됨"
function savedTip(save, at) {
  if (save === "saving") return "저장하는 중이에요";
  if (save === "error") return "저장하지 못했어요 · 눌러서 다시 시도";
  if (!at) return "아직 저장한 내용이 없어요";
  const p = (n) => String(n).padStart(2, "0");
  return `${at.getMonth() + 1}월 ${at.getDate()}일 ${p(at.getHours())}시 ${p(at.getMinutes())}분 ${p(at.getSeconds())}초에 저장됨`;
}

// 로그인한 사람의 여행 화면: 바뀐 여행만 골라 Supabase에 저장한다
export default function CloudApp({ session, profile }) {
  const uid = session.user.id;
  const [trips, setTrips] = useState(null); // null = 불러오는 중
  const [loadErr, setLoadErr] = useState("");
  const [save, setSave] = useState("saved"); // saving | saved | error
  const [lastSaved, setLastSaved] = useState(null); // 마지막으로 저장된 시각
  const [version, setVersion] = useState(0); // 데이터를 통째로 바꿀 때 화면 새로 만들기
  const [pendingLocal, setPendingLocal] = useState([]);
  const [shareMsg, setShareMsg] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pick, setPick] = useState({ character: profile.character || "rabbit", bag: profile.bag || "strawberry" });
  const [charOpen, setCharOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const menuRef = useRef(null);

  // 계정 메뉴 바깥을 누르면 닫기
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuOpen]);

  const known = useRef(new Set()); // DB에 이미 있는 여행 id
  const latest = useRef([]); // 가장 최근 여행 목록
  const pendingUp = useRef(new Set());
  const pendingDel = useRef(new Set());
  const timer = useRef(null);
  const flushing = useRef(false);

  async function load() {
    setLoadErr("");
    try {
      const { trips: list, lastSaved: ls } = await fetchMyTrips(uid);
      setLastSaved(ls);
      known.current = new Set(list.map((t) => t.id));
      latest.current = list;
      setTrips(list);
      setVersion((v) => v + 1);
      if (!list.length) setPendingLocal(localTrips());
    } catch (e) {
      setLoadErr(e.message || "불러오지 못했어요.");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  // 저장 안 된 변경이 있으면 창을 닫을 때 경고
  useEffect(() => {
    const warn = (e) => {
      if (pendingUp.current.size || pendingDel.current.size || flushing.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  async function flush() {
    if (flushing.current) return schedule();
    if (!pendingUp.current.size && !pendingDel.current.size) return;
    flushing.current = true;
    setSave("saving");
    const upIds = new Set(pendingUp.current);
    const delIds = [...pendingDel.current];
    pendingUp.current.clear();
    pendingDel.current.clear();
    const ups = latest.current.filter((t) => upIds.has(t.id));
    const fresh = new Set(ups.filter((t) => !known.current.has(t.id)).map((t) => t.id));
    try {
      await upsertTrips(uid, ups, createdAtFor(latest.current, fresh));
      fresh.forEach((id) => known.current.add(id));
      await deleteTrips(uid, delIds);
      delIds.forEach((id) => known.current.delete(id));
      setLastSaved(new Date());
      setSave(pendingUp.current.size || pendingDel.current.size ? "saving" : "saved");
    } catch (e) {
      upIds.forEach((id) => pendingUp.current.add(id)); // 다음에 다시 시도
      delIds.forEach((id) => pendingDel.current.add(id));
      setSave("error");
    } finally {
      flushing.current = false;
    }
  }

  function schedule() {
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
  }

  function onChange(prev, next) {
    savePrefs(uid, next);
    latest.current = next.trips;
    const before = new Map(prev.trips.map((t) => [t.id, JSON.stringify(t)]));
    const nowIds = new Set();
    for (const t of next.trips) {
      nowIds.add(t.id);
      if (before.get(t.id) !== JSON.stringify(t)) {
        pendingUp.current.add(t.id);
        pendingDel.current.delete(t.id);
      }
    }
    for (const id of before.keys()) {
      if (!nowIds.has(id)) {
        pendingUp.current.delete(id);
        pendingDel.current.add(id); // DB에 없으면 지워도 아무 일 없다
      }
    }
    if (pendingUp.current.size || pendingDel.current.size) {
      setSave("saving");
      schedule();
    }
  }

  async function moveLocalTrips() {
    setSave("saving");
    try {
      await upsertTrips(uid, pendingLocal, createdAtFor(pendingLocal, new Set(pendingLocal.map((t) => t.id))));
      setPendingLocal([]);
      try {
        localStorage.setItem("miw_local_moved", new Date().toISOString()); // 한 번 옮긴 뒤엔 다시 묻지 않기
      } catch (e) {
        /* 무시 */
      }
      setSave("saved");
      await load();
    } catch (e) {
      setSave("error");
      alert("옮기지 못했어요: " + (e.message || ""));
    }
  }

  async function sharePublicLink() {
    const url = publicUrl(profile.username);
    const r = await shareLink(url, `${profile.display_name}-in-World`);
    if (r === "failed") window.prompt("아래 주소를 복사해서 공유하세요", url);
    setShareMsg(r === "copied" ? "복사됨!" : "");
    setTimeout(() => setShareMsg(""), 2000);
  }

  function flashNotice(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2600);
  }

  if (loadErr) {
    return (
      <div className="authWrap">
        <div className="authCard">
          <div className="authErr">여행을 불러오지 못했어요. ({loadErr})</div>
          <button className="btn primary" onClick={load}>
            다시 시도
          </button>
          <button className="btn ghost small" onClick={signOut}>
            로그아웃
          </button>
        </div>
      </div>
    );
  }
  if (!trips) return <div className="authWrap hint">불러오는 중...</div>;

  const prefs = loadPrefs(uid);
  const initial = {
    userName: profile.display_name,
    viewMode: ["calendar", "map"].includes(prefs.viewMode) ? prefs.viewMode : "cards",
    calendarYear: prefs.calendarYear || new Date().getFullYear(),
    calendarMonth: prefs.calendarMonth ?? new Date().getMonth(),
    trips,
  };

  const saveLabel = { saving: "저장 중…", saved: "저장됨 ✓", error: "⚠ 저장 실패 · 다시 시도" }[save];

  return (
    <Workspace
      key={version}
      photoApi={{ upload: (tripId, stopId, file) => uploadStopPhoto(uid, tripId, stopId, file) }}
      character={pick.character}
      bag={pick.bag}
      tripLink={(t, all) => (t.visibility === "public" ? tripUrl(profile.username, tripSlugs(all).get(t.id)) : null)}
      initial={initial}
      onChange={onChange}
      cloud
      banner={
        pendingLocal.length > 0 && (
          <div className="banner">
            <span>이 브라우저에 로그인 전에 만든 여행 {pendingLocal.length}개가 있어요. 내 계정으로 옮길까요?</span>
            <span style={{ display: "flex", gap: 8 }}>
              <button className="btn small primary" onClick={moveLocalTrips}>
                옮기기
              </button>
              <button className="btn small ghost" onClick={() => setPendingLocal([])}>
                나중에
              </button>
            </span>
          </div>
        )
      }
      leadingActions={
        <span
          className={"saveState" + (save === "error" ? " err" : "")}
          data-tip={savedTip(save, lastSaved)}
          tabIndex={0}
          onClick={() => save === "error" && flush()}
        >
          {saveLabel}
        </span>
      }
      shareAction={
        <button className="ioBtn" title={`내 공개 페이지: ${publicUrl(profile.username)}`} onClick={sharePublicLink}>
          {shareMsg || (
            <>
              🔗 <span className="lbl">내 링크 공유</span>
            </>
          )}
        </button>
      }
      trailingActions={
        <>
          <div className="menuWrap" ref={menuRef}>
            <button className="ioBtn" onClick={() => setMenuOpen((o) => !o)}>
              계정 ▾
            </button>
            {menuOpen && (
              <div className="menu">
                <div className="menuInfo">
                  @{profile.username}
                  <br />
                  {session.user.email}
                </div>
                <button onClick={() => window.open(publicUrl(profile.username), "_blank")}>🌐 내 공개 페이지 보기</button>
                <button onClick={() => (setCharOpen(true), setMenuOpen(false))}>🐾 캐릭터 바꾸기</button>
                <button onClick={() => (setPwOpen(true), setMenuOpen(false))}>🔑 비밀번호 변경</button>
                <button
                  onClick={async () => {
                    await flush();
                    signOut();
                  }}
                >
                  로그아웃
                </button>
              </div>
            )}
          </div>
          {pwOpen && (
            <SetPasswordModal
              onClose={() => setPwOpen(false)}
              onDone={() => {
                setPwOpen(false);
                flashNotice("비밀번호를 저장했어요");
              }}
            />
          )}
          {charOpen && (
            <div className="overlay show" onMouseDown={(e) => e.target === e.currentTarget && setCharOpen(false)}>
              <div className="modal" style={{ width: "min(520px,100%)" }}>
                <div className="modalHead" style={{ background: "#e5e7eb" }}>
                  <h3>캐릭터 바꾸기</h3>
                  <button type="button" className="btn ghost small" onClick={() => setCharOpen(false)}>
                    닫기
                  </button>
                </div>
                <div className="modalBody">
                  <CharacterPicker
                    value={pick}
                    onChange={async (next) => {
                      const prev = pick;
                      setPick(next);
                      try {
                        await updateCharacter(uid, next);
                        Object.assign(profile, next);
                      } catch (e) {
                        setPick(prev);
                        alert("저장하지 못했어요. Supabase에 캐릭터 칸(002_character.sql)이 추가됐는지 확인해 주세요.");
                      }
                    }}
                  />
                </div>
                <div className="modalFoot">
                  <button type="button" className="btn primary" onClick={() => (setCharOpen(false), flashNotice("캐릭터를 저장했어요"))}>
                    완료
                  </button>
                </div>
              </div>
            </div>
          )}
          {notice && <div className="toast">{notice}</div>}
        </>
      }
    />
  );
}
