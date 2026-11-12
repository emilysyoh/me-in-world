import { useState } from "react";
import { sendLoginLink, signInWithPassword, signUpWithPassword, sendPasswordReset } from "../lib/cloud.js";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

// 로그인 화면: 비밀번호 로그인/가입 + 메일 링크 로그인
export default function Login() {
  const [tab, setTab] = useState("password"); // password | link
  const [mode, setMode] = useState("login"); // login | signup  (비밀번호 탭에서)
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(""); // 보낸 메일 종류 안내 문구

  const em = email.trim();

  async function run(fn) {
    setBusy(true);
    setErr("");
    try {
      await fn();
    } catch (e) {
      setErr(e.message || "문제가 생겼어요.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    if (!EMAIL_RE.test(em)) return setErr("이메일 주소를 확인해 주세요.");

    if (tab === "link") {
      return run(async () => {
        await sendLoginLink(em);
        setSent("로그인 링크를 보냈어요. 메일의 링크를 누르면 바로 로그인돼요.");
      });
    }
    if (pw.length < 8) return setErr("비밀번호는 8자 이상으로 해 주세요.");
    if (mode === "signup") {
      if (pw !== pw2) return setErr("비밀번호 확인이 달라요.");
      return run(async () => {
        const loggedIn = await signUpWithPassword(em, pw);
        if (!loggedIn) setSent("인증 메일을 보냈어요. 메일의 링크를 눌러 가입을 마치면 바로 시작돼요.");
      });
    }
    return run(() => signInWithPassword(em, pw));
  }

  function forgot() {
    if (!EMAIL_RE.test(em)) return setErr("위에 이메일을 먼저 입력해 주세요.");
    run(async () => {
      await sendPasswordReset(em);
      setSent("비밀번호 재설정 메일을 보냈어요. 메일의 링크를 누르면 새 비밀번호를 정할 수 있어요.");
    });
  }

  return (
    <div className="authWrap">
      <form className="authCard" onSubmit={submit}>
        <div className="authBrand">
          <span>me-in-World</span>
          <img src="/logo.gif" alt="" />
        </div>

        {sent ? (
          <>
            <div style={{ fontWeight: 700 }}>📮 메일함을 확인해 주세요</div>
            <div className="hint" style={{ margin: 0 }}>
              <b>{em}</b> — {sent}
              <br />
              메일이 안 보이면 스팸함도 확인해 주세요.
            </div>
            <button type="button" className="btn" onClick={() => setSent("")}>
              돌아가기
            </button>
          </>
        ) : (
          <>
            <div className="authTabs">
              <button type="button" className={tab === "password" ? "active" : ""} onClick={() => (setTab("password"), setErr(""))}>
                비밀번호
              </button>
              <button type="button" className={tab === "link" ? "active" : ""} onClick={() => (setTab("link"), setErr(""))}>
                메일 링크
              </button>
            </div>

            <input type="email" autoFocus autoComplete="email" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} />

            {tab === "password" ? (
              <>
                <input
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder={mode === "signup" ? "비밀번호 (8자 이상)" : "비밀번호"}
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                />
                {mode === "signup" && (
                  <input type="password" autoComplete="new-password" placeholder="비밀번호 확인" value={pw2} onChange={(e) => setPw2(e.target.value)} />
                )}
                {err && <div className="authErr">{err}</div>}
                <button className="btn primary" disabled={busy}>
                  {busy ? "잠시만요..." : mode === "signup" ? "가입하기" : "로그인"}
                </button>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <button type="button" className="linkBtn" onClick={() => (setMode(mode === "signup" ? "login" : "signup"), setErr(""))}>
                    {mode === "signup" ? "이미 계정이 있어요 → 로그인" : "처음이에요 → 가입하기"}
                  </button>
                  {mode === "login" && (
                    <button type="button" className="linkBtn" onClick={forgot}>
                      비밀번호를 잊었어요
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="hint" style={{ margin: 0 }}>
                  비밀번호 없이, 메일로 받은 링크를 눌러 로그인해요. 처음이면 자동으로 가입돼요.
                </div>
                {err && <div className="authErr">{err}</div>}
                <button className="btn primary" disabled={busy}>
                  {busy ? "보내는 중..." : "로그인 링크 받기"}
                </button>
              </>
            )}
          </>
        )}
      </form>
    </div>
  );
}
