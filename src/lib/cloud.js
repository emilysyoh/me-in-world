// Supabase 연결: 로그인, 프로필, 여행 저장/불러오기
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_KEY } from "../config.js";
import { normalizeState } from "./storage.js";

// ===== 로그인 기억하기 =====
// "로그인 상태 유지" 켜짐(기본) → localStorage: 브라우저를 껐다 켜도 유지
// 꺼짐 → sessionStorage: 창(탭)을 닫으면 로그아웃 (공용 PC용)
const REMEMBER_KEY = "miw_remember";
const NOTE_KEY = "miw_signout_note";
function safe(fn, fallback = null) {
  try {
    return fn();
  } catch {
    return fallback;
  }
}
export function getRemember() {
  return safe(() => localStorage.getItem(REMEMBER_KEY) !== "0", true);
}
export function setRemember(on) {
  safe(() => localStorage.setItem(REMEMBER_KEY, on ? "1" : "0"));
}
const authStorage = {
  getItem: (k) => safe(() => localStorage.getItem(k)) ?? safe(() => sessionStorage.getItem(k)),
  setItem: (k, v) => {
    const keep = getRemember();
    safe(() => (keep ? localStorage : sessionStorage).setItem(k, v));
    safe(() => (keep ? sessionStorage : localStorage).removeItem(k));
  },
  removeItem: (k) => {
    safe(() => localStorage.removeItem(k));
    safe(() => sessionStorage.removeItem(k));
  },
};

// 브라우저가 공간이 부족할 때 이 사이트 데이터를 함부로 지우지 않게 요청
export function askPersistentStorage() {
  safe(() => navigator.storage?.persist?.()?.catch(() => {}));
}

// 직접 누르지 않았는데 로그아웃된 경우 기록해 두고 로그인 화면에서 알려준다
let manualSignOut = false;
export function noteUnexpectedSignOut() {
  if (manualSignOut) return;
  safe(() => localStorage.setItem(NOTE_KEY, String(Date.now())));
}
export function takeSignOutNote() {
  const v = safe(() => localStorage.getItem(NOTE_KEY));
  safe(() => localStorage.removeItem(NOTE_KEY));
  return v ? new Date(Number(v)) : null;
}

// 테스트용 가짜 클라이언트를 끼울 수 있게 해둔다
export const supabase =
  (typeof window !== "undefined" && window.__MOCK_SUPABASE__) ||
  (SUPABASE_URL && SUPABASE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: authStorage },
      })
    : null);

export const cloudEnabled = !!supabase;

export const USERNAME_RE = /^[a-z0-9_-]{3,20}$/;

// ===== 로그인 =====
export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

// cb(session, event) — event 가 "PASSWORD_RECOVERY" 면 비밀번호 재설정 링크로 들어온 것
export function onAuthChange(cb) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => cb(session, event));
  return () => data.subscription.unsubscribe();
}

// Supabase 영어 오류 → 한국어 안내
export function koAuthError(e) {
  const m = (e && e.message) || "";
  if (/invalid login credentials/i.test(m)) return "이메일 또는 비밀번호가 맞지 않아요.";
  if (/email not confirmed/i.test(m)) return "이메일 인증이 아직 안 됐어요. 가입할 때 받은 메일의 링크를 먼저 눌러 주세요.";
  if (/already registered|already been registered/i.test(m)) return "이미 가입된 이메일이에요. 로그인하거나 '비밀번호를 잊었어요'를 눌러 주세요.";
  if (/password should be|at least/i.test(m)) return "비밀번호는 8자 이상으로 해 주세요.";
  if (/rate|limit|too many/i.test(m)) return "요청이 너무 잦아요. 잠시 뒤에 다시 시도해 주세요.";
  if (/same.*password|different from the old/i.test(m)) return "이전과 다른 비밀번호를 입력해 주세요.";
  return m || "문제가 생겼어요. 다시 시도해 주세요.";
}

const redirectTo = () => window.location.origin + window.location.pathname;

export async function signInWithPassword(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(koAuthError(error));
}

// 반환값: true = 바로 로그인됨, false = 인증 메일 확인 필요
export async function signUpWithPassword(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo() } });
  if (error) throw new Error(koAuthError(error));
  // 이미 가입된 이메일이면 Supabase가 빈 identities 를 돌려준다
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error(koAuthError({ message: "already registered" }));
  }
  return !!data.session;
}

export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
  if (error) throw new Error(koAuthError(error));
}

export async function setPassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(koAuthError(error));
}

export async function signOut() {
  manualSignOut = true;
  safe(() => localStorage.removeItem(NOTE_KEY));
  await supabase.auth.signOut();
}

// ===== 프로필 =====
export async function getMyProfile(uid) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createProfile(uid, username, displayName, character, bag) {
  const row = { id: uid, username, display_name: displayName, character, bag };
  let { data, error } = await supabase.from("profiles").insert(row).select().single();
  // DB에 캐릭터 칸이 아직 없으면(002_character.sql 실행 전) 캐릭터 없이 저장
  if (error && /character|bag/i.test(error.message || "") && error.code !== "23505") {
    delete row.character;
    delete row.bag;
    ({ data, error } = await supabase.from("profiles").insert(row).select().single());
  }
  if (error) {
    if (error.code === "23505") throw new Error("이미 누가 쓰고 있는 아이디예요.");
    throw error;
  }
  return data;
}

// patch: { character, bag }
export async function updateCharacter(uid, patch) {
  const { error } = await supabase.from("profiles").update(patch).eq("id", uid);
  if (error) throw error;
}

export async function updateDisplayName(uid, displayName) {
  const { error } = await supabase.from("profiles").update({ display_name: displayName }).eq("id", uid);
  if (error) throw error;
}

// ===== 여행 =====
// DB 한 줄 ↔ 앱의 여행 객체
function rowToTrip(row) {
  return { ...row.data, id: row.id, visibility: row.visibility };
}

function tripToRow(uid, trip) {
  const { id, visibility, ...data } = trip;
  delete data._sample;
  return { owner_id: uid, id, visibility: visibility === "public" ? "public" : "private", data };
}

export async function fetchMyTrips(uid) {
  const { data, error } = await supabase
    .from("trips")
    .select("id, visibility, data, created_at, updated_at")
    .eq("owner_id", uid)
    .order("created_at", { ascending: false });
  if (error) throw error;
  // 가장 마지막으로 저장된 시각 (저장됨 표시용)
  const times = data.map((r) => Date.parse(r.updated_at || r.created_at)).filter((x) => !isNaN(x));
  const lastSaved = times.length ? new Date(Math.max(...times)) : null;
  const trips = normalizeState({ trips: data.map(rowToTrip) }).trips;
  // 카드 순서: 직접 옮긴 순서(sortIndex)가 있으면 그 순서, 없으면 최근에 만든 순
  if (trips.some((t) => typeof t.sortIndex === "number")) {
    trips.sort((a, b) => (a.sortIndex ?? -1) - (b.sortIndex ?? -1));
  }
  return { trips, lastSaved };
}

// createdAt: 처음 저장하는 여행만 넘긴다 (목록 순서 유지용)
export async function upsertTrips(uid, trips, createdAtById = {}) {
  if (!trips.length) return;
  // 한 번에 보내는 줄들은 칸 구성이 같아야 해서, 처음 저장하는 여행(만든 시각 포함)과 나머지를 나눠 보낸다
  const fresh = [];
  const others = [];
  for (const t of trips) {
    const row = tripToRow(uid, t);
    if (createdAtById[t.id]) {
      row.created_at = createdAtById[t.id];
      fresh.push(row);
    } else others.push(row);
  }
  for (const rows of [fresh, others]) {
    if (!rows.length) continue;
    const { error } = await supabase.from("trips").upsert(rows, { onConflict: "owner_id,id" });
    if (error) throw error;
  }
}

export async function deleteTrips(uid, ids) {
  if (!ids.length) return;
  const { error } = await supabase.from("trips").delete().eq("owner_id", uid).in("id", ids);
  if (error) throw error;
}

// ===== 공개 페이지 =====
export async function fetchPublicPage(username) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  if (!profile) return null;
  const { data, error: e2 } = await supabase
    .from("trips")
    .select("id, visibility, data, created_at")
    .eq("owner_id", profile.id)
    .eq("visibility", "public")
    .order("created_at", { ascending: false });
  if (e2) throw e2;
  const trips = normalizeState({ trips: data.map(rowToTrip) }).trips;
  if (trips.some((t) => typeof t.sortIndex === "number")) trips.sort((a, b) => (a.sortIndex ?? -1) - (b.sortIndex ?? -1));
  return { profile, trips };
}
