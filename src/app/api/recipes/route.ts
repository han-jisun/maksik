import { toSummary } from "@/components/recipe/RecipeList";
import { isCategoryId } from "@/lib/categories";
import { getPublishedRecipesPage, RECIPES_PAGE_SIZE } from "@/lib/recipes";
import type { CategoryId } from "@/lib/types";

/** 공개 레시피 페이지네이션 조회 (더보기 클릭 시 호출) */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const rawOffset = Number(searchParams.get("offset") ?? "0");
  const rawLimit = Number(searchParams.get("limit") ?? String(RECIPES_PAGE_SIZE));
  const rawCategory = searchParams.get("category");

  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(24, Math.floor(rawLimit))
      : RECIPES_PAGE_SIZE;

  let category: CategoryId | undefined;
  if (rawCategory) {
    if (!isCategoryId(rawCategory)) {
      return Response.json(
        { error: "올바르지 않은 카테고리입니다." },
        { status: 400 },
      );
    }
    category = rawCategory;
  }

  try {
    const page = await getPublishedRecipesPage({ offset, limit, category });
    return Response.json({
      recipes: page.recipes.map(toSummary),
      total: page.total,
      hasMore: page.hasMore,
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "레시피를 불러오지 못했습니다.",
      },
      { status: 500 },
    );
  }
}
