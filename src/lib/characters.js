// 캐릭터(동물) × 보따리(과일) 목록
// 그림 파일: public/characters/<동물>-<과일>.svg  (만드는 스크립트: scripts/characters.mjs)
export const CHARACTERS = [
  { id: "rabbit", name: "토끼" },
  { id: "bear", name: "곰" },
  { id: "cat", name: "고양이" },
  { id: "dog", name: "강아지" },
  { id: "penguin", name: "펭귄" },
  { id: "fox", name: "여우" },
  { id: "panda", name: "판다" },
  { id: "duck", name: "오리" },
];

export const FRUITS = [
  { id: "strawberry", name: "딸기", color: "#E5484D" },
  { id: "peach", name: "복숭아", color: "#FF9E8F" },
  { id: "tangerine", name: "귤", color: "#FF9A2E" },
  { id: "lemon", name: "레몬", color: "#F5C518" },
  { id: "watermelon", name: "수박", color: "#4FAE5B" },
  { id: "grape", name: "포도", color: "#8E6CC9" },
];

export const DEFAULT_CHARACTER = "rabbit";
export const DEFAULT_BAG = "strawberry";

export function characterSrc(id, bag) {
  const c = CHARACTERS.some((x) => x.id === id) ? id : DEFAULT_CHARACTER;
  const f = FRUITS.some((x) => x.id === bag) ? bag : DEFAULT_BAG;
  return `/characters/${c}-${f}.svg`;
}

export function fruitSrc(bag) {
  return `/characters/fruit-${bag}.svg`;
}

// 고른 과일 색을 하얗게 섞은 연한 색 (버튼 배경용)
export function bagLightColor(bag, amount = 0.72) {
  const f = FRUITS.find((x) => x.id === bag) || FRUITS[0];
  const n = parseInt(f.color.slice(1), 16);
  const mix = (v) => Math.round(v + (255 - v) * amount);
  const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
  return `rgb(${r}, ${g}, ${b})`;
}
