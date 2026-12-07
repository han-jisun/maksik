export const SITE_NAME = "막식가의 레시피";
export const SITE_TITLE =
  "막식가의 레시피 — 간편한 요리 · 다이어트 요리 · 자취요리 레시피";
export const SITE_DESCRIPTION =
  "퇴근 후 막간을 이용한 식단 기록. 간편한끼, 식단한끼, 특별한끼, 제철한끼 레시피 모음. AI 가 아닌 직접 만들어 먹은 후기";
export const SITE_KEYWORDS = [
  "막식가의 레시피",
  "다이어트 요리",
  "다이어트 레시피",
  "간편한 요리",
  "자취요리",
  "자취생 레시피",
  "초간단 요리",
  "10분 요리",
  "식단 관리",
  "집밥 레시피",
  "한그릇 요리",
  "간편한끼",
  "식단한끼",
  "제철요리",
];
const CANONICAL_SITE_URL = "https://maksik-recipe.com";
const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

// Vercel 기본 도메인(*.vercel.app)이 환경 변수에 남아 있더라도 대표 도메인을 사용합니다.
export const SITE_URL = (
  envSiteUrl && !/\.vercel\.app(?:\/|$)/i.test(envSiteUrl)
    ? envSiteUrl
    : CANONICAL_SITE_URL
).replace(/\/$/, "");

// TODO: 실제로 수신 가능한 문의 메일 주소로 바꿔 주세요.
export const CONTACT_EMAIL = "contact@maksik-recipe.com";

export const COUPANG_DISCLOSURE =
  "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export function formatCookTime(minutes: number): string {
  if (minutes < 60) return `${minutes}분`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}
