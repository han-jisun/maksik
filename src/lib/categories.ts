import type { CategoryId, Difficulty } from "./types";

export interface Category {
  id: CategoryId;
  label: string;
  description: string;
  /** 검색 엔진 노출용 페이지 제목 */
  seoTitle: string;
  /** 검색 엔진 노출용 메타 설명 */
  seoDescription: string;
  /** 카테고리 대표 검색 키워드 */
  keywords: string[];
}

export const CATEGORIES: Category[] = [
  {
    id: "simple",
    label: "간편한끼",
    description: "간편하고 빠르게 만들어 먹는 자취 요리, 한그릇 요리",
    seoTitle: "간편한 요리 · 자취요리 레시피 (간편한끼)",
    seoDescription:
      "퇴근 후 10분~15분 만에 뚝딱 만드는 간편한 요리, 자취요리, 초간단 한그릇 집밥 레시피를 모았습니다.",
    keywords: [
      "간편한 요리",
      "자취요리",
      "초간단 요리",
      "10분 요리",
      "자취생 레시피",
      "한그릇 요리",
      "간편한끼",
    ],
  },
  {
    id: "diet",
    label: "식단한끼",
    description: "가볍고 부담 없는 건강식 다이어트 요리",
    seoTitle: "다이어트 요리 · 건강 식단 레시피 (식단한끼)",
    seoDescription:
      "맛있고 가볍게 즐기는 다이어트 요리, 저칼로리·고단백 식단 관리 레시피를 쉽고 간단하게 따라 해 보세요.",
    keywords: [
      "다이어트 요리",
      "다이어트 레시피",
      "식단 관리",
      "저칼로리 요리",
      "고단백 식단",
      "건강식 레시피",
      "식단한끼",
    ],
  },
  {
    id: "special",
    label: "특별한끼",
    description: "주말, 손님 초대, 배달요리가 지겨울 때, 몸보신이 필요할 때",
    seoTitle: "특별한 날 · 손님 초대 요리 레시피 (특별한끼)",
    seoDescription:
      "주말 홈파티, 기념일, 손님 초대에 어울리는 근사한 집밥과 특별요리 레시피를 모았습니다.",
    keywords: [
      "특별한 요리",
      "손님 초대 요리",
      "홈파티 요리",
      "주말 요리",
      "집들이 음식",
      "특별한끼",
    ],
  },
  {
    id: "seasonal",
    label: "제철한끼",
    description: "계절 식재료를 활용한 요리",
    seoTitle: "제철 요리 · 계절 식재료 레시피 (제철한끼)",
    seoDescription:
      "계절마다 가장 맛있는 제철 식재료로 만드는 건강한 집밥과 제철요리 레시피를 소개합니다.",
    keywords: [
      "제철 요리",
      "제철 식재료",
      "계절 요리",
      "집밥 레시피",
      "제철한끼",
    ],
  },
];

export const DIFFICULTIES: Difficulty[] = ["쉬움", "보통", "어려움"];

export function isCategoryId(value: unknown): value is CategoryId {
  return CATEGORIES.some((c) => c.id === value);
}

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

/** 다중 카테고리가 없으면 대표 category 를 배열로 돌려줍니다. */
export function getRecipeCategories(recipe: {
  category: CategoryId;
  categories?: CategoryId[];
}): CategoryId[] {
  if (recipe.categories && recipe.categories.length > 0) {
    return recipe.categories;
  }
  return [recipe.category];
}
