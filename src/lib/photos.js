// 스팟 사진: 줄이기 → 비공개 저장소에 올리기 → 잠깐 쓰는 주소(서명 URL)로 보여주기
import { useEffect, useState } from "react";
import { supabase } from "./cloud.js";

const BUCKET = "trip-photos";
const MAX_EDGE = 1600; // 긴 변 최대 px
const QUALITY = 0.82;
const URL_TTL = 60 * 60 * 24; // 서명 주소 유효 시간: 하루

// ===== 줄이기 =====
async function decode(file) {
  if (window.createImageBitmap) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" }); // 휴대폰 사진 회전 반영
    } catch (e) {
      /* 아래 방식으로 */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

// 반환: { blob, width, height }
export async function resizeImage(file) {
  let img;
  try {
    img = await decode(file);
  } catch (e) {
    throw new Error("이 사진 형식은 열 수 없어요. JPG나 PNG로 올려 주세요. (아이폰 HEIC는 휴대폰에서 바로 올리면 자동으로 바뀌어요)");
  }
  const w0 = img.width;
  const h0 = img.height;
  const scale = Math.min(1, MAX_EDGE / Math.max(w0, h0));
  const width = Math.round(w0 * scale);
  const height = Math.round(h0 * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // 투명 PNG 배경
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  if (img.close) img.close();
  const blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("사진을 줄이지 못했어요."))), "image/jpeg", QUALITY));
  return { blob, width, height };
}

// ===== 올리기 / 지우기 =====
// 반환: { path, w, h }  (스팟의 photo 칸에 그대로 저장)
export async function uploadStopPhoto(uid, tripId, stopId, file) {
  const { blob, width, height } = await resizeImage(file);
  const path = `${uid}/${tripId}/${stopId}-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) {
    if (/bucket/i.test(error.message || "")) throw new Error("사진 저장소가 아직 없어요. Supabase에서 003_photos.sql 을 실행해 주세요.");
    throw new Error("사진을 올리지 못했어요: " + (error.message || ""));
  }
  return { path, w: width, h: height };
}

export async function removePhotos(paths) {
  const list = (paths || []).filter(Boolean);
  if (!list.length) return;
  list.forEach((p) => cache.delete(p));
  await supabase.storage.from(BUCKET).remove(list); // 실패해도 앱 사용엔 지장 없음
}

// 여행 하나에 들어 있는 모든 사진 경로
export function tripPhotoPaths(trip) {
  const out = [];
  for (const d of trip?.days || []) for (const s of d.stops || []) if (s.photo?.path) out.push(s.photo.path);
  return out;
}

// ===== 보여주기: 서명 주소 묶어서 받고 기억해두기 =====
const cache = new Map(); // path -> { url, exp }
const waiting = new Set();
let timer = null;
const listeners = new Set();

function flushQueue() {
  timer = null;
  const paths = [...waiting];
  waiting.clear();
  if (!paths.length || !supabase) return;
  supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, URL_TTL)
    .then(({ data }) => {
      const exp = Date.now() + (URL_TTL - 600) * 1000;
      for (const row of data || []) if (row.signedUrl && row.path) cache.set(row.path, { url: row.signedUrl, exp });
      listeners.forEach((fn) => fn());
    })
    .catch(() => {});
}

function want(path) {
  const hit = cache.get(path);
  if (hit && hit.exp > Date.now()) return hit.url;
  waiting.add(path);
  if (!timer) timer = setTimeout(flushQueue, 30);
  return null;
}

// 사진 경로 → 보여줄 주소 (처음엔 null, 받아오면 다시 그림)
export function usePhotoUrl(path) {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  return path ? want(path) : null;
}
