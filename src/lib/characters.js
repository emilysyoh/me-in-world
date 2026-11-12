// 캐릭터 목록 (그림 파일: public/characters/<id>.svg, 만드는 스크립트: scripts/characters.mjs)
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

export const DEFAULT_CHARACTER = "rabbit";

export function characterSrc(id) {
  const ok = CHARACTERS.some((c) => c.id === id);
  return `/characters/${ok ? id : DEFAULT_CHARACTER}.svg`;
}
