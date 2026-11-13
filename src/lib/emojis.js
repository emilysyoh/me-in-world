// 전체 이모지 목록 (유니코드 표준 · 분류별 · 한국어 이름/검색어)
// 처음 이모지 창을 열 때 한 번만 불러온다.

export const EMOJI_GROUPS = [
  { id: "recent", label: "최근", icon: "🕘" },
  { id: 0, label: "얼굴·감정", icon: "😀" },
  { id: 1, label: "사람", icon: "🧑" },
  { id: 3, label: "동물·자연", icon: "🐻" },
  { id: 4, label: "음식", icon: "🍔" },
  { id: 5, label: "여행·장소", icon: "✈️" },
  { id: 6, label: "활동", icon: "⚽" },
  { id: 7, label: "사물", icon: "💡" },
  { id: 8, label: "기호", icon: "💟" },
  { id: 9, label: "국기", icon: "🏁" },
];

let cache = null;

// [{ e: "🐵", n: "원숭이 얼굴", g: 3, k: "원숭이 얼굴 동물 바나나 ... monkey face animal ..." }]
// 검색어는 한국어 + 영어 둘 다 넣는다
export async function loadEmojis() {
  if (cache) return cache;
  const [mod, enMod] = await Promise.all([import("emojibase-data/ko/compact.json"), import("emojibase-data/en/compact.json")]);
  const data = mod.default || mod;
  const en = new Map((enMod.default || enMod).map((x) => [x.hexcode, [x.label, ...(x.tags || [])].join(" ")]));
  cache = data
    .filter((x) => typeof x.group === "number" && x.group !== 2) // 2 = 피부색 등 조합용 부품
    .sort((a, b) => a.order - b.order)
    .map((x) => ({
      e: x.unicode,
      n: x.label,
      g: x.group,
      k: [x.label, ...(x.tags || []), en.get(x.hexcode) || ""].join(" ").toLowerCase(),
    }));
  return cache;
}

const RECENT_KEY = "miw_recent_emojis";

export function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch (e) {
    return [];
  }
}

export function pushRecent(emoji) {
  try {
    const list = [emoji, ...getRecent().filter((x) => x !== emoji)].slice(0, 32);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (e) {
    /* 무시 */
  }
}
