import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * 관리자 세션 토큰 (만료시각.서명) 생성/검증.
 * proxy.ts 와 Route Handler 양쪽에서 쓰기 위해 next/headers 에 의존하지 않습니다.
 */
export const SESSION_COOKIE = "maksik_admin";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7일

// TODO: 추후 환경 변수(ADMIN_PASSWORD, SESSION_SECRET)로 완전히 전환하고 아래 임시 기본값을 제거합니다.
const TEMP_ADMIN_PASSWORD = "1126";
const TEMP_SESSION_SECRET = "maksik-admin-temp-session-secret-1126";

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || TEMP_SESSION_SECRET;
}

function getAdminPassword(): string {
  // TODO: 나중에 환경 변수(process.env.ADMIN_PASSWORD)로 전환합니다.
  return TEMP_ADMIN_PASSWORD;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function createSessionToken(): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const expires = String(Date.now() + SESSION_MAX_AGE * 1000);
  return `${expires}.${sign(expires, secret)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  const secret = getSessionSecret();
  if (!secret || !token) return false;

  const [expires, signature, ...rest] = token.split(".");
  if (!expires || !signature || rest.length > 0) return false;
  if (!safeEqual(signature, sign(expires, secret))) return false;

  const expiresAt = Number(expires);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export function checkAdminPassword(input: unknown): boolean {
  const password = getAdminPassword();
  if (!password || typeof input !== "string") return false;
  return safeEqual(input.trim(), password);
}
