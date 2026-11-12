import { CHARACTERS, characterSrc } from "../lib/characters.js";

// 캐릭터 고르기: 8마리 중 하나
export default function CharacterPicker({ value, onChange }) {
  return (
    <div className="charGrid" role="radiogroup" aria-label="캐릭터">
      {CHARACTERS.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          className={"charOpt" + (value === c.id ? " on" : "")}
          onClick={() => onChange(c.id)}
        >
          <img src={characterSrc(c.id)} alt="" />
          <span>{c.name}</span>
        </button>
      ))}
    </div>
  );
}
