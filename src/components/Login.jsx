import { useState } from "react";
import { signInWithPassword, signUpWithPassword, sendPasswordReset, getRemember, setRemember, takeSignOutNote } from "../lib/cloud.js";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

// 로그인 화면: [로그인] / [회원가입] 탭
export default function Login() {
  const [tab, setTab] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(""); // 보낸 메일 종류 안내 문구
  const [remember, setRememberState] = useState(getRemember);
  const [note] = useState(takeSignOutNote); // 직접 누르지 않았는데 로그아웃됐던 시각

  const em = email.trim();

  async function run(fn) {
    setRemember(remember);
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
    if (pw.length < 8) return setErr(tab === "signup" ? "비밀번호는 8자 이상으로 해 주세요." : "비밀번호를 입력해 주세요.");
    if (tab === "signup") {
      if (pw !== pw2) return setErr("비밀번호 확인이 달라요.");
      return run(async () => {
        const loggedIn = await signUpWithPassword(em, pw);
        if (!loggedIn) setSent("인증 메일을 보냈어요. 메일의 링크를 눌러 가입을 마치면 바로 시작돼요.");
      });
    }
    return run(() => signInWithPassword(em, pw));
  }

  function switchTab(t) {
    setTab(t);
    setErr("");
    setPw2("");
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
          <span>Me-in-World</span>
          <img src="/characters/rabbit.svg" alt="" />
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
              <button type="button" className={tab === "login" ? "active" : ""} onClick={() => switchTab("login")}>
                로그인
              </button>
              <button type="button" className={tab === "signup" ? "active" : ""} onClick={() => switchTab("signup")}>
                회원가입
              </button>
            </div>

            <input type="email" autoFocus autoComplete="email" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input
              type="password"
              autoComplete={tab === "signup" ? "new-password" : "current-password"}
              placeholder={tab === "signup" ? "비밀번호 (8자 이상)" : "비밀번호"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
            {tab === "signup" && (
              <input type="password" autoComplete="new-password" placeholder="비밀번호 확인" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            )}
            <label className="rememberRow">
              <input type="checkbox" checked={remember} onChange={(e) => setRememberState(e.target.checked)} />
              로그인 상태 유지
              {!remember && <span className="hint">(창을 닫으면 로그아웃돼요)</span>}
            </label>
            {note && !err && (
              <div className="hint" style={{ margin: 0 }}>
                {note.toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" })}에 로그인이 풀렸어요. 다시 로그인해 주세요.
              </div>
            )}
            {err && <div className="authErr">{err}</div>}
            <button className="btn primary" disabled={busy}>
              {busy ? "잠시만요..." : tab === "signup" ? "가입하기" : "로그인"}
            </button>

            {tab === "login" ? (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="button" className="linkBtn" onClick={forgot}>
                  비밀번호를 잊었어요
                </button>
              </div>
            ) : (
              <div className="hint" style={{ margin: 0 }}>
                가입하면 인증 메일이 가요. 메일의 링크를 누르면 가입이 끝나요.
              </div>
            )}
          </>
        )}
      </form>
    </div>
  );
}
