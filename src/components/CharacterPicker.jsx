import { CHARACTERS, FRUITS, characterSrc, fruitSrc } from "../lib/characters.js";

// 캐릭터 고르기: 동물 8 × 보따리 과일 6
// value: { character, bag },  onChange({ character, bag })
export default function CharacterPicker({ value, onChange }) {
  const { character, bag } = value;
  return (
    <div className="charPicker">
      <div className="charLabel">동물</div>
      <div className="charGrid" role="radiogroup" aria-label="동물">
        {CHARACTERS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={character === c.id}
            className={"charOpt" + (character === c.id ? " on" : "")}
            onClick={() => onChange({ character: c.id, bag })}
          >
            <img src={characterSrc(c.id, bag)} alt="" />
            <span>{c.name}</span>
          </button>
        ))}
      </div>
      <div className="charLabel">보따리</div>
      <div className="fruitGrid" role="radiogroup" aria-label="보따리 과일">
        {FRUITS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={bag === f.id}
            className={"fruitOpt" + (bag === f.id ? " on" : "")}
            onClick={() => onChange({ character, bag: f.id })}
          >
            <img src={fruitSrc(f.id)} alt="" />
            <span>{f.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
