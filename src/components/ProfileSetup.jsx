import { useState } from "react";
import { createProfile, signOut, USERNAME_RE } from "../lib/cloud.js";
import { DEFAULT_CHARACTER, DEFAULT_BAG, characterSrc } from "../lib/characters.js";
import CharacterPicker from "./CharacterPicker.jsx";

// 처음 로그인한 사람: 이름 + 공개 주소용 아이디 정하기
export default function ProfileSetup({ session, onDone }) {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [pick, setPick] = useState({ character: DEFAULT_CHARACTER, bag: DEFAULT_BAG });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handle = username.trim().toLowerCase();
  const validHandle = USERNAME_RE.test(handle);

  async function submit(e) {
    e.preventDefault();
    if (!displayName.trim()) return setErr("이름을 입력해 주세요.");
    if (!validHandle) return setErr("아이디는 영어 소문자·숫자·-·_ 로 3~20자예요.");
    setBusy(true);
    setErr("");
    try {
      onDone(await createProfile(session.user.id, handle, displayName.trim(), pick.character, pick.bag));
    } catch (e2) {
      setErr(e2.message || "저장하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authWrap">
      <form className="authCard" onSubmit={submit}>
        <div className="authBrand">
          <span>{displayName.trim() || "{name}"}-in-World</span>
          <img src={characterSrc(pick.character, pick.bag)} alt="" />
        </div>
        <div className="field">
          <label>이름 (타이틀과 여행 제목에 쓰여요)</label>
          <input autoFocus placeholder="예: Emily" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </div>
        <div className="field">
          <label>함께 여행할 캐릭터</label>
          <CharacterPicker value={pick} onChange={setPick} />
        </div>
        <div className="field">
          <label>아이디 (공개 페이지 주소)</label>
          <input placeholder="예: emily" value={username} onChange={(e) => setUsername(e.target.value)} />
          <div className="hint" style={{ margin: 0 }}>
            {window.location.host}/#/u/<b>{handle || "아이디"}</b>
            {username && !validHandle && " — 영어 소문자·숫자·-·_ 로 3~20자"}
          </div>
        </div>
        {err && <div className="authErr">{err}</div>}
        <button className="btn primary" disabled={busy}>
          {busy ? "저장 중..." : "시작하기"}
        </button>
        <button type="button" className="btn ghost small" onClick={signOut}>
          다른 계정으로 로그인
        </button>
      </form>
    </div>
  );
}
