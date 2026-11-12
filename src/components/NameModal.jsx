import { useState } from "react";

// 처음 들어왔을 때 이름 입력
export default function NameModal({ onSave }) {
  const [value, setValue] = useState("");
  const save = () => {
    const v = value.trim();
    if (v) onSave(v);
  };
  return (
    <div className="overlay show" id="nameOverlay">
      <div className="modal">
        <div className="modalHead">
          <h3>name 입력</h3>
          <div />
        </div>
        <div className="modalBody">
          <div className="field">
            <label>name</label>
            <input
              autoFocus
              placeholder="예: Emily"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
            />
          </div>
          <div className="hint">
            이 이름은 타이틀(예: <b>Emily-in-World</b>)과 여행 제목에 사용된다.
          </div>
        </div>
        <div className="modalFoot">
          <button className="btn primary" onClick={save}>
            저장
          </button>
        </div>
      </div>
    </div>
  );
}
