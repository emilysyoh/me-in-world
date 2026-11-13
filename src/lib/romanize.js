// 한글 → 영문 (국어의 로마자 표기법, 자주 쓰는 소리 규칙만): 부산 busan, 고성 goseong, 강릉 gangneung
const INI = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const MED = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const FIN = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];
// 받침 뒤에 모음(ㅇ)이 오면 받침 소리가 다음 글자로 넘어간다: 독도 dokdo, 한국어 hangugeo
const FIN_LINK = { 1: "g", 2: "kk", 7: "d", 8: "r", 17: "b", 19: "s", 20: "ss", 22: "j", 23: "ch", 24: "k", 25: "t", 26: "p", 27: "" };

export function romanize(text) {
  const chars = [...String(text || "")];
  const sy = chars.map((c) => {
    const code = c.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return null;
    return { i: Math.floor(code / 588), m: Math.floor((code % 588) / 28), f: code % 28 };
  });
  let out = "";
  chars.forEach((c, k) => {
    const s = sy[k];
    if (!s) {
      out += c;
      return;
    }
    const prev = sy[k - 1];
    const next = sy[k + 1];
    let ini = INI[s.i];
    if (s.i === 5 && prev) ini = prev.f === 8 ? "l" : prev.f === 4 ? "l" : "n"; // ㄹ: 앞 받침 ㄹ/ㄴ → l, 그 밖 → n (강릉 gangneung, 신라 silla)
    if (s.i === 5 && !prev) ini = "r";
    let fin = FIN[s.f];
    if (next && next.i === 11 && s.f in FIN_LINK) fin = FIN_LINK[s.f];
    if (next && next.i === 5 && s.f === 4) fin = "l"; // 신라 → silla
    out += ini + MED[s.m] + fin;
  });
  return out;
}
