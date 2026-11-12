// 여행 떠나는 동물 캐릭터 8종 SVG 만들기
// 실행: node scripts/characters.mjs  → public/characters/<id>.svg
// 모든 동물이 같은 틀(몸·다리·목도리·딸기 보따리·걷는 동작)을 쓰고, 귀·얼굴·색만 다르다.
import { writeFileSync, mkdirSync } from "node:fs";

const L = "#2B2622"; // 선 색
const SW = 3; // 선 굵기

export const CHARACTERS = [
  {
    id: "rabbit", name: "토끼", body: "#FFFFFF",
    tail: `<path d="M102 116 c-2 -8 6 -12 10 -8 c5 -3 11 2 8 7 c4 4 0 11 -6 10 c-3 5 -11 3 -12 -2 z" fill="#FFFFFF" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`,
    farEar: (c) => `<path d="M84 46 c2 -20 10 -38 19 -35 c8 4 1 24 -9 40 z" fill="${c.body}"/><path d="M88 43 c2 -13 7 -25 12 -23 c4 3 0 15 -6 26 z" fill="#F8B4C4" stroke="none"/>`,
    nearEar: (c) => `<path d="M58 50 c-9 -19 -10 -39 0 -44 c10 -3 15 19 14 41 z" fill="${c.body}"/><path d="M62 46 c-5 -13 -6 -27 -1 -31 c5 -1 8 15 7 29 z" fill="#F8B4C4" stroke="none"/>`,
  },
  {
    id: "bear", name: "곰", body: "#C68B59",
    farEar: (c) => `<circle cx="96" cy="44" r="10" fill="${c.body}"/><circle cx="96" cy="44" r="5" fill="#8C5A35" stroke="none"/>`,
    nearEar: (c) => `<circle cx="56" cy="44" r="11" fill="${c.body}"/><circle cx="56" cy="44" r="5.5" fill="#8C5A35" stroke="none"/>`,
    muzzle: `<ellipse cx="68" cy="72" rx="11" ry="8" fill="#EBC9A4" stroke="none"/>`,
    nose: "dark",
  },
  {
    id: "cat", name: "고양이", body: "#F6C28B",
    farEar: (c) => `<path d="M86 44 L100 20 L106 48 z" fill="${c.body}"/><path d="M91 41 L99 27 L102 44 z" fill="#F8B4C4" stroke="none"/>`,
    nearEar: (c) => `<path d="M50 52 L52 22 L72 40 z" fill="${c.body}"/><path d="M55 46 L56 30 L67 40 z" fill="#F8B4C4" stroke="none"/>`,
    headMarks: `<path d="M74 40 v8 M80 40 v7 M86 41 v6" stroke="#D98B45" stroke-width="3" stroke-linecap="round"/>`,
    whiskers: true,
  },
  {
    id: "dog", name: "강아지", body: "#F3E1C7",
    farEar: () => `<path d="M100 44 c12 -1 19 19 14 31 c-6 4 -12 -7 -15 -19 z" fill="#B07A4F"/>`,
    nearEarFront: `<path d="M50 46 c-12 2 -15 24 -9 33 c7 3 11 -9 13 -22 z" fill="#B07A4F" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`,
    headMarks: `<ellipse cx="84" cy="58" rx="8" ry="7" fill="#E2C49F" stroke="none"/>`,
    muzzle: `<ellipse cx="68" cy="72" rx="10" ry="7" fill="#FFF6EA" stroke="none"/>`,
    nose: "dark",
  },
  {
    id: "penguin", name: "펭귄", body: "#2F3A4A", legs: "#F4A340", hand: "#2F3A4A",
    belly: `<path d="M58 106 c0 -12 8 -20 20 -20 s20 8 20 20 c0 10 -8 16 -20 16 s-20 -6 -20 -16 z" fill="#FFFFFF" stroke="none"/>`,
    face: `<path d="M56 74 c-6 -10 -2 -24 10 -26 c6 -1 10 2 12 6 c4 -4 10 -5 14 -1 c8 8 4 22 -8 26 c-10 3 -22 3 -28 -5 z" fill="#FFFFFF" stroke="none"/>`,
    beak: true,
  },
  {
    id: "fox", name: "여우", body: "#F08A3C",
    farEar: (c) => `<path d="M86 44 L102 18 L108 48 z" fill="${c.body}"/><path d="M98 25 L102 18 L104 30 z" fill="${L}" stroke="none"/>`,
    nearEar: (c) => `<path d="M48 52 L50 20 L72 40 z" fill="${c.body}"/><path d="M49 32 L50 20 L57 27 z" fill="${L}" stroke="none"/>`,
    face: `<path d="M50 70 c8 -4 16 -2 20 2 c4 -4 14 -6 22 -2 c2 10 -8 18 -21 18 c-12 0 -21 -8 -21 -18 z" fill="#FFFFFF" stroke="none"/>`,
    nose: "dark",
  },
  {
    id: "panda", name: "판다", body: "#FFFFFF", legs: "#2B2622", hand: "#2B2622",
    farEar: () => `<circle cx="96" cy="44" r="10" fill="${L}"/>`,
    nearEar: () => `<circle cx="56" cy="44" r="11" fill="${L}"/>`,
    eyePatches: `<ellipse cx="62" cy="63" rx="7" ry="8.5" fill="${L}" transform="rotate(-20 62 63)"/><ellipse cx="81" cy="62" rx="6" ry="7.5" fill="${L}" transform="rotate(20 81 62)"/>`,
    nose: "dark",
  },
  {
    id: "duck", name: "오리", body: "#FFD95A", legs: "#F4A340",
    tuft: `<path d="M76 40 c-2 -8 2 -12 6 -10 c-4 2 -4 6 -2 10 M80 40 c2 -7 7 -9 10 -6 c-5 1 -7 4 -7 7" stroke="${L}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    beak: true,
  },
];

// 보따리 과일: 모두 (128,80) 근처에서 막대에 묶여 매달린다
export const FRUITS = [
  {
    id: "strawberry", scarf: "#E5484D", name: "딸기",
    draw: () => `<path d="M112 80 c6 -7 26 -7 32 0 c6 10 -4 28 -16 34 c-12 -6 -22 -24 -16 -34 z" fill="#E5484D" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>
      <g fill="#FFE08A"><ellipse cx="120" cy="88" rx="1.4" ry="2.2" transform="rotate(-15 120 88)"/><ellipse cx="129" cy="86" rx="1.4" ry="2.2"/><ellipse cx="138" cy="88" rx="1.4" ry="2.2" transform="rotate(15 138 88)"/><ellipse cx="124" cy="96" rx="1.4" ry="2.2" transform="rotate(-10 124 96)"/><ellipse cx="134" cy="96" rx="1.4" ry="2.2" transform="rotate(10 134 96)"/><ellipse cx="129" cy="104" rx="1.4" ry="2.2"/></g>
      <path d="M128 80 l-10 -2 l6 -4 l-2 -7 l6 4 l6 -4 l-1 7 l7 3 l-10 3 z" fill="#5DB86A" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>`,
  },
  {
    id: "peach", scarf: "#FF9E8F", name: "복숭아",
    draw: () => `<path d="M128 80 c-14 -2 -20 10 -18 20 c2 10 10 15 18 15 s16 -5 18 -15 c2 -10 -4 -22 -18 -20 z" fill="#FFB3A7" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>
      <path d="M128 83 c-5 9 -5 21 0 30" stroke="#E8897B" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="136" cy="92" rx="4" ry="6" fill="#FFFFFF" opacity=".35"/>
      <path d="M128 80 c4 -8 12 -10 16 -8 c-2 6 -10 10 -16 8 z" fill="#5DB86A" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>`,
  },
  {
    id: "tangerine", scarf: "#FF9A2E", name: "귤",
    draw: () => `<circle cx="128" cy="98" r="17" fill="#FFA53B" stroke="${L}" stroke-width="${SW}"/>
      <g fill="#E8861C"><circle cx="121" cy="94" r="1.2"/><circle cx="133" cy="92" r="1.2"/><circle cx="126" cy="104" r="1.2"/><circle cx="137" cy="101" r="1.2"/><circle cx="119" cy="103" r="1.2"/></g>
      <ellipse cx="135" cy="92" rx="3.5" ry="5" fill="#FFFFFF" opacity=".35"/>
      <path d="M128 81 v-4" stroke="${L}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M128 79 c5 -7 13 -8 17 -5 c-3 6 -11 8 -17 5 z" fill="#5DB86A" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>`,
  },
  {
    id: "lemon", scarf: "#F5C518", name: "레몬",
    draw: () => `<path d="M114 98 c-2 -2 -2 -5 1 -6 c4 -10 22 -14 30 -4 c3 0 4 3 2 6 c2 8 -6 18 -16 18 c-10 0 -17 -6 -17 -14 z" fill="#FFE45C" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>
      <ellipse cx="134" cy="96" rx="4" ry="5" fill="#FFFFFF" opacity=".4"/>
      <path d="M128 85 v-6" stroke="${L}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M128 81 c5 -7 13 -8 17 -5 c-3 6 -11 8 -17 5 z" fill="#5DB86A" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>`,
  },
  {
    id: "watermelon", scarf: "#4FAE5B", name: "수박",
    draw: () => `<circle cx="128" cy="98" r="18" fill="#6BBE5A" stroke="${L}" stroke-width="${SW}"/>
      <path d="M128 81 c-6 6 -6 28 0 34 M119 84 c-6 6 -6 22 -1 28 M137 84 c6 6 6 22 1 28" stroke="#2F7D32" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M133 82 q3 3.3 0 6.6 q-3 3.3 0 6.6 q3 3.3 0 6.6 q-3 3.3 0 6.6 q3 3.3 0 6.6" stroke="#2F7D32" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M128 80 c0 -4 2 -6 5 -6" stroke="${L}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  },
  {
    id: "grape", scarf: "#8E6CC9", name: "포도",
    draw: () => `<g fill="#8E6CC9" stroke="${L}" stroke-width="2.5">
        <circle cx="128" cy="111" r="6"/><circle cx="121" cy="103" r="6"/><circle cx="135" cy="103" r="6"/>
        <circle cx="116" cy="94" r="6"/><circle cx="128" cy="95" r="6"/><circle cx="140" cy="94" r="6"/>
        <circle cx="122" cy="86" r="6"/><circle cx="134" cy="86" r="6"/></g>
      <g fill="#FFFFFF" opacity=".45"><circle cx="126" cy="93" r="1.6"/><circle cx="133" cy="101" r="1.6"/><circle cx="120" cy="84" r="1.6"/></g>
      <path d="M128 80 c5 -7 13 -8 17 -5 c-3 6 -11 8 -17 5 z" fill="#5DB86A" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>`,
  },
];

function svg(c, f = FRUITS[0]) {
  const legs = c.legs || c.body;
  const hand = c.hand || c.body;
  const eyeW = (x, y, r = 1) => (c.eyePatches ? `<circle cx="${x + 1}" cy="${y - 1.4}" r="${r}" fill="#FFFFFF"/>` : `<circle cx="${x + 1}" cy="${y - 1.4}" r="${r}" fill="#FFFFFF"/>`);
  const noseMouth = c.beak
    ? `<path d="M58 70 c4 -5 16 -5 20 0 c-2 6 -6 8 -10 8 s-8 -2 -10 -8 z" fill="#F4A340" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/><path d="M59 71 c6 2 12 2 18 0" stroke="${L}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : c.nose === "dark"
      ? `<ellipse cx="68" cy="68" rx="4" ry="3" fill="${L}"/><path d="M68 71 v3 m0 0 c-2 3 -5 3 -6 1 m6 -1 c2 3 5 3 6 1" stroke="${L}" stroke-width="2" fill="none" stroke-linecap="round"/>`
      : `<path d="M68 67.5 h6 l-3 3 z" fill="#E5484D" stroke="${L}" stroke-width="1.5" stroke-linejoin="round"/><path d="M71 70.5 v3 m0 0 c-2 3 -5 3 -6 1 m6 -1 c2 3 5 3 6 1" stroke="${L}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const whiskers = c.whiskers
    ? `<path d="M50 70 h-8 M50 74 l-7 3 M90 69 h8 M90 73 l7 3" stroke="${L}" stroke-width="1.8" stroke-linecap="round"/>`
    : "";
  const cheeks = c.id === "penguin" || c.id === "panda"
    ? `<ellipse cx="55" cy="72" rx="4.2" ry="2.8" fill="#F8B4C4" opacity=".9"/><ellipse cx="88" cy="71" rx="3.8" ry="2.6" fill="#F8B4C4" opacity=".9"/>`
    : `<ellipse cx="55" cy="71" rx="4.6" ry="3" fill="#F8B4C4" opacity=".9"/><ellipse cx="88" cy="70.5" rx="4" ry="2.8" fill="#F8B4C4" opacity=".9"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -10 160 170" width="160" height="170" role="img" aria-label="${f.name} 보따리를 메고 여행 떠나는 ${c.name}">
  <style>
    .walk { animation: bob .6s ease-in-out infinite; }
    .legL { animation: stepL .6s ease-in-out infinite; transform-origin: 68px 124px; }
    .legR { animation: stepR .6s ease-in-out infinite; transform-origin: 88px 124px; }
    .bindle { animation: swing .6s ease-in-out infinite; transform-origin: 54px 108px; }
    .ears { animation: flop .6s ease-in-out infinite; transform-origin: 74px 44px; }
    .shadow { animation: shadow .6s ease-in-out infinite; transform-origin: 80px 150px; }
    .armR { animation: arm .6s ease-in-out infinite; transform-origin: 96px 96px; }
    @keyframes arm { 0%,100% { transform: rotate(8deg) } 50% { transform: rotate(-10deg) } }
    @keyframes bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
    @keyframes stepL { 0%,100% { transform: rotate(18deg) } 50% { transform: rotate(-14deg) } }
    @keyframes stepR { 0%,100% { transform: rotate(-14deg) } 50% { transform: rotate(18deg) } }
    @keyframes swing { 0%,100% { transform: rotate(-4deg) } 50% { transform: rotate(5deg) } }
    @keyframes flop { 0%,100% { transform: rotate(-4deg) } 50% { transform: rotate(2deg) } }
    @keyframes shadow { 0%,100% { transform: scaleX(1); opacity: .18 } 50% { transform: scaleX(.86); opacity: .12 } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
  <ellipse class="shadow" cx="80" cy="150" rx="34" ry="6" fill="${L}" opacity=".18"/>
  <g stroke="${L}" stroke-width="${SW}" stroke-linejoin="round" fill="${legs}">
    <path class="legR" d="M82 120 h12 v12 a6 6 0 0 1 -6 6 h-1 a6 6 0 0 1 -6 -6 z"/>
    <path class="legL" d="M62 120 h12 v12 a6 6 0 0 1 -6 6 h-1 a6 6 0 0 1 -6 -6 z"/>
  </g>
  <g class="walk">
    ${c.farEar ? `<g class="ears" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round">${c.farEar(c)}</g>` : ""}
    ${c.tail || ""}
    <path d="M48 104 c0 -18 14 -28 30 -28 s30 10 30 28 c0 14 -10 22 -30 22 s-30 -8 -30 -22 z" fill="${c.body}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>
    ${c.belly || ""}
    <circle class="armR" cx="101" cy="105" r="5.5" fill="${hand}" stroke="${L}" stroke-width="${SW}"/>
    <path d="M52 86 c14 8 34 8 48 0 l2 8 c-16 9 -36 9 -52 0 z" fill="${f.scarf}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M58 92 l-6 15 l10 -2 z" fill="${f.scarf}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>
    <g class="bindle">
      <path d="M50 110 L124 76" stroke="#8A5A3B" stroke-width="4.5" stroke-linecap="round"/>
      ${f.draw()}
    </g>
    <circle cx="54" cy="108" r="5.5" fill="${hand}" stroke="${L}" stroke-width="${SW}"/>
    ${c.nearEar ? `<g class="ears" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round">${c.nearEar(c)}</g>` : ""}
    <path d="M48 66 c0 -16 13 -28 30 -28 c17 0 30 11 30 26 c0 15 -13 26 -31 26 c-16 0 -29 -9 -29 -24 z" fill="${c.body}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>
    ${c.tuft || ""}
    ${c.face || ""}
    ${c.headMarks || ""}
    ${c.muzzle || ""}
    ${c.eyePatches || ""}
    ${c.nearEarFront ? `<g class="ears">${c.nearEarFront}</g>` : ""}
    ${c.eyePatches
      ? `<ellipse cx="62" cy="62" rx="2.9" ry="3.3" fill="#FFFFFF"/><ellipse cx="80" cy="61.5" rx="2.6" ry="3" fill="#FFFFFF"/>
    <circle cx="63" cy="61" r="1.2" fill="${L}"/><circle cx="80.9" cy="60.5" r="1.1" fill="${L}"/>`
      : `<ellipse cx="62" cy="62" rx="3" ry="3.6" fill="${L}"/>
    <ellipse cx="80" cy="61.5" rx="2.6" ry="3.3" fill="${L}"/>
    ${eyeW(62, 62)}${eyeW(80, 61.6, 0.9)}`}
    ${cheeks}
    ${noseMouth}
    ${whiskers}
  </g>
</svg>
`;
}

mkdirSync(new URL("../public/characters/", import.meta.url), { recursive: true });
for (const c of CHARACTERS) {
  for (const f of FRUITS) writeFileSync(new URL(`../public/characters/${c.id}-${f.id}.svg`, import.meta.url), svg(c, f));
  writeFileSync(new URL(`../public/characters/${c.id}.svg`, import.meta.url), svg(c, FRUITS[0])); // 기본(딸기)
}
// 과일만 있는 아이콘 (고르기 화면용)
for (const f of FRUITS) {
  writeFileSync(
    new URL(`../public/characters/fruit-${f.id}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="104 66 48 54" width="48" height="54" role="img" aria-label="${f.name}">${f.draw()}</svg>\n`
  );
}
console.log("made", CHARACTERS.length * FRUITS.length, "characters +", FRUITS.length, "fruit icons");
