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
  { id: "strawberry", name: "딸기" },
  { id: "peach", name: "복숭아" },
  { id: "tangerine", name: "귤" },
  { id: "lemon", name: "레몬" },
  { id: "watermelon", name: "수박" },
  { id: "grape", name: "포도" },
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
