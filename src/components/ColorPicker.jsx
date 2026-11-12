import { useState } from "react";
import { THEME_PRESETS, normalizeHex } from "../lib/themes.js";

// 테마 컬러: 기본 팔레트 + 직접 고르기(색상판 / HEX 코드)
export default function ColorPicker({ themeKey, customHex, onChange }) {
  const [hexText, setHexText] = useState(customHex || "#");
  const isCustom = themeKey === "custom";
  const current = isCustom ? normalizeHex(customHex) || "#BFE7FB" : null;

  function pickCustom(hex) {
    const h = normalizeHex(hex);
    if (!h) return;
    setHexText(h);
    onChange("custom", h);
  }

  return (
    <div className="colorPicker">
      <div className="swatches" role="radiogroup" aria-label="테마 컬러">
        {THEME_PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            role="radio"
            aria-checked={themeKey === p.key}
            title={p.key}
            className={"swatch" + (themeKey === p.key ? " on" : "")}
            style={{ background: p.themeAccent }}
            onClick={() => onChange(p.key)}
          />
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={isCustom}
          title="직접 고르기"
          className={"swatch rainbow" + (isCustom ? " on" : "")}
          style={isCustom ? { background: current } : undefined}
          onClick={() => pickCustom(normalizeHex(customHex) || "#9AD0C2")}
        >
          {!isCustom && <span aria-hidden="true">＋</span>}
        </button>
      </div>

      {isCustom && (
        <div className="customColor">
          <label className="colorWell" title="색상판에서 고르기">
            <input type="color" value={current} onChange={(e) => pickCustom(e.target.value)} aria-label="색상판" />
          </label>
          <input
            className="hexInput"
            value={hexText}
            maxLength={7}
            spellCheck={false}
            aria-label="HEX 코드"
            placeholder="#A1B2C3"
            onChange={(e) => {
              const v = e.target.value.startsWith("#") ? e.target.value : "#" + e.target.value;
              setHexText(v);
              if (normalizeHex(v) && v.replace("#", "").length === 6) pickCustom(v);
            }}
            onBlur={() => setHexText(current)}
          />
          <span className="hint" style={{ margin: 0 }}>글씨색은 고른 색에 맞춰 자동으로 정해져요</span>
        </div>
      )}
    </div>
  );
}
