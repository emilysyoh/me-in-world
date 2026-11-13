// 링크 미리보기용 그림(1200×630 JPG) 만들기: public/og/<동물>-<과일>.jpg
// 실행: node scripts/og-images.mjs  (playwright 필요)
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "fs";
import { CHARACTERS, FRUITS, bagLightColor } from "../src/lib/characters.js";

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of CHARACTERS)
  for (const f of FRUITS) {
    const svg = readFileSync(new URL(`../public/characters/${c.id}-${f.id}.svg`, import.meta.url), "utf8");
    const bg = bagLightColor(f.id, 0.8);
    const bg2 = bagLightColor(f.id, 0.62);
    await p.setContent(`<html><body style="margin:0;width:1200px;height:630px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 45%, ${bg} 0%, ${bg} 45%, ${bg2} 100%)">
      <div style="height:640px;width:640px;margin-top:20px;display:flex;align-items:center;justify-content:center">${svg.replace("<svg", '<svg style="height:100%;width:auto"')}</div></body></html>`);
    // 움직이는 그림은 첫 장면에서 멈춰서 찍는다
    await p.addStyleTag({ content: "*{animation:none!important}" });
    writeFileSync(new URL(`../public/og/${c.id}-${f.id}.jpg`, import.meta.url), await p.screenshot({ type: "jpeg", quality: 88 }));
  }
await b.close();
console.log("done");
