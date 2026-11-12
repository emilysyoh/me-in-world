import { useState } from "react";
import { setPassword } from "../lib/cloud.js";

// 비밀번호 설정/변경 (메일 링크로 가입한 사람, 비밀번호 재설정 링크로 들어온 사람)
export default function SetPasswordModal({ title = "비밀번호 설정", onClose, onDone }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save(e) {
    e.preventDefault();
    if (pw.length < 8) return setErr("비밀번호는 8자 이상으로 해 주세요.");
    if (pw !== pw2) return setErr("비밀번호 확인이 달라요.");
    setBusy(true);
    setErr("");
    try {
      await setPassword(pw);
      onDone && onDone();
    } catch (e2) {
      setErr(e2.message || "저장하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay show">
      <form className="modal" style={{ width: "min(440px,100%)" }} onSubmit={save}>
        <div className="modalHead" style={{ background: "#e5e7eb" }}>
          <h3>{title}</h3>
          {onClose && (
            <button type="button" className="btn ghost small" onClick={onClose}>
              닫기
            </button>
          )}
        </div>
        <div className="modalBody">
          <div className="field">
            <label>새 비밀번호 (8자 이상)</label>
            <input type="password" autoFocus autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </div>
          <div className="field">
            <label>새 비밀번호 확인</label>
            <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </div>
          {err && <div className="authErr">{err}</div>}
          <div className="hint" style={{ margin: 0 }}>
            설정하면 다음부터 이메일 + 비밀번호로 로그인할 수 있어요. 메일 링크 로그인도 계속 쓸 수 있어요.
          </div>
        </div>
        <div className="modalFoot">
          <button className="btn primary" disabled={busy}>
            {busy ? "저장 중..." : "저장"}
          </button>
        </div>
      </form>
    </div>
  );
}
