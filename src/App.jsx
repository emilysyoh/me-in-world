import { useEffect, useState } from "react";
import Workspace from "./Workspace.jsx";
import CloudApp from "./CloudApp.jsx";
import PublicPage from "./PublicPage.jsx";
import Login from "./components/Login.jsx";
import ProfileSetup from "./components/ProfileSetup.jsx";
import SetPasswordModal from "./components/SetPasswordModal.jsx";
import { loadState, saveState } from "./lib/storage.js";
import { cloudEnabled, getSession, onAuthChange, getMyProfile, signOut, noteUnexpectedSignOut, askPersistentStorage } from "./lib/cloud.js";

// 주소 읽기: /u/아이디(/여행) → 공개 페이지, 그 외 → 내 여행
// 예전 주소(#/u/아이디/여행)도 받아서 새 주소로 바꿔준다
function readRoute() {
  const old = window.location.hash.match(/^#(\/u\/[^?#]+)/i);
  if (old) window.history.replaceState(null, "", old[1]);
  const m = window.location.pathname.match(/^\/u\/([a-z0-9_-]+)(?:\/([^/?#]+))?/i);
  if (!m) return { page: "home" };
  let trip = null;
  try {
    trip = m[2] ? decodeURIComponent(m[2]).toLowerCase() : null;
  } catch (e) {
    trip = m[2] || null;
  }
  return { page: "public", username: m[1].toLowerCase(), trip };
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => {
      window.removeEventListener("hashchange", on);
      window.removeEventListener("popstate", on);
    };
  }, []);

  if (route.page === "public") {
    if (!cloudEnabled) return <div className="authWrap hint">공개 페이지는 계정 기능이 켜진 뒤에 볼 수 있어요.</div>;
    return <PublicPage username={route.username} tripSlug={route.trip} />;
  }

  // Supabase 설정 전: 이 브라우저에만 저장하는 예전 방식
  if (!cloudEnabled) return <Workspace initial={loadState()} onChange={(_prev, next) => saveState(next)} />;

  return <SignedInGate />;
}

// 로그인 → 프로필 → 내 여행
function SignedInGate() {
  const [session, setSession] = useState(undefined); // undefined = 확인 중
  const [profile, setProfile] = useState(undefined);
  const [err, setErr] = useState("");
  const [recovery, setRecovery] = useState(false); // 비밀번호 재설정 메일 링크로 들어옴

  useEffect(() => {
    getSession().then((s) => {
      setSession(s || null);
      if (s) askPersistentStorage();
    });
    return onAuthChange((s, event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_IN") askPersistentStorage();
      if (event === "SIGNED_OUT") noteUnexpectedSignOut();
      // 토큰 새로고침 때마다 화면을 다시 그리지 않도록, 사용자가 바뀔 때만 갱신
      setSession((prev) => (prev && s && prev.user.id === s.user.id ? prev : s || null));
    });
  }, []);

  const userId = session?.user?.id;
  useEffect(() => {
    if (!userId) {
      setProfile(undefined);
      return;
    }
    setErr("");
    getMyProfile(userId)
      .then((p) => setProfile(p || null))
      .catch((e) => setErr(e.message || "프로필을 불러오지 못했어요."));
  }, [userId]);

  if (session === undefined) return <div className="authWrap hint">불러오는 중...</div>;
  if (!session) return <Login />;
  if (err)
    return (
      <div className="authWrap">
        <div className="authCard">
          <div className="authErr">{err}</div>
          <button className="btn" onClick={signOut}>
            로그아웃
          </button>
        </div>
      </div>
    );
  if (profile === undefined) return <div className="authWrap hint">불러오는 중...</div>;
  const recoveryModal = recovery && (
    <SetPasswordModal title="새 비밀번호 설정" onClose={() => setRecovery(false)} onDone={() => setRecovery(false)} />
  );
  if (!profile)
    return (
      <>
        <ProfileSetup session={session} onDone={setProfile} />
        {recoveryModal}
      </>
    );
  return (
    <>
      <CloudApp key={userId} session={session} profile={profile} />
      {recoveryModal}
    </>
  );
}
