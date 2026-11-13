// 공개 페이지 링크 미리보기 (카톡·문자·인스타 등)
// /u/아이디(/여행) 로 들어오면 index.html 에 그 사람의 이름·캐릭터(또는 여행 대표 사진)를 넣어서 돌려준다.
// 링크 미리보기 봇은 자바스크립트를 실행하지 않아서, 서버에서 미리 넣어줘야 한다.
import { SUPABASE_URL, SUPABASE_KEY } from "../src/config.js";
import { tripSlugs } from "../src/lib/share.js";

const CHARS = ["rabbit", "bear", "cat", "dog", "penguin", "fox", "panda", "duck"];
const BAGS = ["strawberry", "peach", "tangerine", "lemon", "watermelon", "grape"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function rest(path) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: SUPABASE_KEY } });
  if (!r.ok) throw new Error("supabase " + r.status);
  return r.json();
}

// 공개 여행의 대표 사진: 30일짜리 서명 주소
async function signedPhoto(path) {
  try {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/trip-photos/${path.split("/").map(encodeURIComponent).join("/")}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 60 * 60 * 24 * 30 }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const u = j.signedURL || j.signedUrl;
    return u ? `${SUPABASE_URL}/storage/v1${u.startsWith("/") ? "" : "/"}${u}` : null;
  } catch (e) {
    return null;
  }
}

function fmtDate(d) {
  const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}.${Number(m[2])}.${Number(m[3])}` : "";
}

export async function buildMeta(pathname, origin) {
  const m = String(pathname).match(/^\/u\/([a-z0-9_-]+)(?:\/([^/?#]+))?/i);
  if (!m) return null;
  const username = m[1].toLowerCase();
  let slug = null;
  try {
    slug = m[2] ? decodeURIComponent(m[2]).toLowerCase() : null;
  } catch (e) {
    slug = null;
  }
  const [profile] = await rest(`profiles?username=eq.${encodeURIComponent(username)}&select=id,username,display_name,character,bag`);
  if (!profile) return null;
  const name = profile.display_name || profile.username;
  const ch = CHARS.includes(profile.character) ? profile.character : "rabbit";
  const bag = BAGS.includes(profile.bag) ? profile.bag : "strawberry";
  const meta = {
    title: `${name}-in-World`,
    description: `@${profile.username} 님의 여행 기록`,
    image: `${origin}/og/${ch}-${bag}.jpg`,
    url: `${origin}/u/${profile.username}`,
    siteName: `${name}-in-World`,
  };
  const rows = await rest(`trips?owner_id=eq.${profile.id}&visibility=eq.public&select=id,visibility,data`);
  const trips = rows.map((r) => ({ ...r.data, id: r.id, visibility: r.visibility }));
  if (!slug) {
    meta.description = `@${profile.username} 님의 공개 여행 ${trips.length}개 · 카드·캘린더·지도로 보기`;
    return meta;
  }
  const slugs = tripSlugs(trips);
  const trip = trips.find((t) => slugs.get(t.id) === slug);
  if (!trip) return meta;
  const who = trip.withMode === "with" && trip.withWhom ? `${name}, ${trip.withWhom}` : name;
  const dates = trip.startDate ? `${fmtDate(trip.startDate)}${trip.endDate && trip.endDate !== trip.startDate ? " ~ " + fmtDate(trip.endDate) : ""}` : "";
  const nStops = (trip.days || []).reduce((n, d) => n + (d.stops || []).length, 0);
  meta.title = `${who} in ${trip.where || "World"}`;
  meta.description = [dates, nStops ? `${(trip.days || []).length}일 · 스팟 ${nStops}곳` : "", `${name}-in-World`].filter(Boolean).join(" · ");
  meta.url = `${origin}/u/${profile.username}/${encodeURIComponent(slug)}`;
  if (trip.coverPhoto) meta.image = (await signedPhoto(trip.coverPhoto)) || meta.image;
  return meta;
}

export function injectMeta(html, meta) {
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(meta.siteName || meta.title)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:image" content="${esc(meta.image)}" />`,
    `<meta property="og:url" content="${esc(meta.url)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
  // 기본으로 들어 있던 제목·미리보기 태그를 빼고 새로 넣는다
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/\s*<meta\s+(?:property="og:[^"]+"|name="description"|name="twitter:[^"]+")[^>]*>/gi, "")
    .replace(/<\/head>/i, `    ${tags}\n  </head>`);
}

export default async function handler(req, res) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const origin = `${proto}://${host}`;
  const pathname = "/u/" + String(req.query.p || "").replace(/^\/+/, "");
  let html;
  try {
    html = await (await fetch(`${origin}/index.html`)).text();
  } catch (e) {
    res.status(502).send("잠시 후 다시 시도해 주세요.");
    return;
  }
  try {
    const meta = await buildMeta(pathname, origin);
    if (meta) html = injectMeta(html, meta);
  } catch (e) {
    // 미리보기 정보를 못 가져와도 페이지는 그대로 연다
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400");
  res.status(200).send(html);
}
