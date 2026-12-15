import { randomUUID } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { getRecipeCategories } from "./categories";
import { getSupabase } from "./supabase";
import type {
  CategoryId,
  CoupangProduct,
  Difficulty,
  Ingredient,
  Recipe,
  RecipeInput,
  RecipeStep,
} from "./types";

export const RECIPES_TAG = "recipes";
export const RECIPES_PAGE_SIZE = 8;

const TABLE = "recipes";

/** 목록 조회 시 대용량 JSONB(ingredients, steps, coupang_products)를 제외한 요약 컬럼 */
const SUMMARY_COLUMNS =
  "id, title, description, category, categories, tags, thumbnail_url, cook_time_minutes, difficulty, servings, published, recommended, created_at, updated_at";

interface RecipeRow {
  id: string;
  title: string;
  description: string;
  category: CategoryId;
  categories: CategoryId[] | null;
  tags?: string[] | null;
  thumbnail_url: string;
  cook_time_minutes: number;
  difficulty: Difficulty;
  servings: number;
  ingredients: Ingredient[] | null;
  steps: RecipeStep[] | null;
  coupang_products: CoupangProduct[] | null;
  published: boolean;
  recommended: boolean;
  view_count?: number | null;
  created_at: string;
  updated_at: string;
}

function toRecipe(row: RecipeRow): Recipe {
  const categories =
    Array.isArray(row.categories) && row.categories.length > 0
      ? row.categories
      : [row.category];

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    category: row.category,
    categories,
    tags: Array.isArray(row.tags) ? row.tags : [],
    thumbnailUrl: row.thumbnail_url ?? "",
    cookTimeMinutes: row.cook_time_minutes,
    difficulty: row.difficulty,
    servings: row.servings,
    ingredients: row.ingredients ?? [],
    steps: row.steps ?? [],
    coupangProducts: row.coupang_products ?? [],
    published: row.published,
    recommended: row.recommended,
    viewCount: row.view_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toRowPatch(patch: Partial<RecipeInput>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.description !== undefined) row.description = patch.description;
  if (patch.category !== undefined) row.category = patch.category;
  if (patch.categories !== undefined) row.categories = patch.categories;
  if (patch.tags !== undefined) row.tags = patch.tags;
  if (patch.thumbnailUrl !== undefined) row.thumbnail_url = patch.thumbnailUrl;
  if (patch.cookTimeMinutes !== undefined) {
    row.cook_time_minutes = patch.cookTimeMinutes;
  }
  if (patch.difficulty !== undefined) row.difficulty = patch.difficulty;
  if (patch.servings !== undefined) row.servings = patch.servings;
  if (patch.ingredients !== undefined) row.ingredients = patch.ingredients;
  if (patch.steps !== undefined) row.steps = patch.steps;
  if (patch.coupangProducts !== undefined) {
    row.coupang_products = patch.coupangProducts;
  }
  if (patch.published !== undefined) row.published = patch.published;
  if (patch.recommended !== undefined) row.recommended = patch.recommended;
  return row;
}

// ---------- 저수준 읽기 (관리자용) ----------

/** 캐시를 거치지 않는 전체 조회 (관리자용, 비공개 포함) */
export async function readAllRecipes(): Promise<Recipe[]> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`레시피 목록 조회 실패: ${error.message}`);
  return ((data ?? []) as RecipeRow[]).map(toRecipe);
}

// ---------- 프론트용 조회 (캐시됨) ----------

export interface RecipePageResult {
  recipes: Recipe[];
  total: number;
  hasMore: boolean;
}

/**
 * 공개 레시피를 최신순으로 필요한 만큼(기본 8개)만 잘라 조회합니다.
 * 메인과 카테고리 목록의 최초 진입 및 '더보기' 호출에 공통으로 사용합니다.
 */
export async function getPublishedRecipesPage({
  offset = 0,
  limit = RECIPES_PAGE_SIZE,
  category,
}: {
  offset?: number;
  limit?: number;
  category?: CategoryId;
} = {}): Promise<RecipePageResult> {
  "use cache";
  cacheTag(RECIPES_TAG);
  cacheLife("hours");

  const safeOffset = Math.max(0, Math.floor(offset));
  const safeLimit = Math.max(1, Math.min(48, Math.floor(limit)));

  let query = getSupabase()
    .from(TABLE)
    .select(SUMMARY_COLUMNS, { count: "exact" })
    .eq("published", true);

  if (category) {
    query = query.or(`category.eq.${category},categories.cs.{"${category}"}`);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(safeOffset, safeOffset + safeLimit - 1);

  if (error) throw new Error(`공개 레시피 목록 조회 실패: ${error.message}`);

  const recipes = ((data ?? []) as RecipeRow[]).map(toRecipe);
  const total = count ?? recipes.length;
  return {
    recipes,
    total,
    hasMore: safeOffset + recipes.length < total,
  };
}

export async function getPublishedRecipes(): Promise<Recipe[]> {
  "use cache";
  cacheTag(RECIPES_TAG);
  cacheLife("hours");

  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`공개 레시피 조회 실패: ${error.message}`);
  return ((data ?? []) as RecipeRow[]).map(toRecipe);
}

export async function getPublishedRecipe(id: string): Promise<Recipe | null> {
  "use cache";
  cacheTag(RECIPES_TAG);
  cacheLife("hours");

  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("*")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();

  if (error) throw new Error(`레시피 조회 실패: ${error.message}`);
  return data ? toRecipe(data as RecipeRow) : null;
}

/** 같은 카테고리 우선, 부족하면 최신 공개 레시피로 채워 관련 레시피 목록을 반환합니다. */
export async function getRelatedRecipes(
  recipeId: string,
  categories: CategoryId[],
  limit = 4,
): Promise<Recipe[]> {
  "use cache";
  cacheTag(RECIPES_TAG);
  cacheLife("hours");

  const supabase = getSupabase();
  const seen = new Set<string>([recipeId]);
  const results: Recipe[] = [];

  if (categories.length > 0) {
    const orFilter = categories
      .flatMap((c) => [`category.eq.${c}`, `categories.cs.{"${c}"}`])
      .join(",");

    const { data } = await supabase
      .from(TABLE)
      .select(SUMMARY_COLUMNS)
      .eq("published", true)
      .neq("id", recipeId)
      .or(orFilter)
      .order("created_at", { ascending: false })
      .limit(limit);

    for (const row of (data ?? []) as RecipeRow[]) {
      if (!seen.has(row.id)) {
        seen.add(row.id);
        results.push(toRecipe(row));
      }
    }
  }

  if (results.length < limit) {
    const { data } = await supabase
      .from(TABLE)
      .select(SUMMARY_COLUMNS)
      .eq("published", true)
      .neq("id", recipeId)
      .order("created_at", { ascending: false })
      .limit(limit + seen.size);

    for (const row of (data ?? []) as RecipeRow[]) {
      if (results.length >= limit) break;
      if (!seen.has(row.id)) {
        seen.add(row.id);
        results.push(toRecipe(row));
      }
    }
  }

  return results;
}

/** 제목 · 설명 · 재료명 · 해시태그 기준 검색 */
export async function searchRecipes(
  query: string,
  category?: CategoryId,
): Promise<Recipe[]> {
  const recipes = await getPublishedRecipes();
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.replace(/^#+/, ""))
    .filter(Boolean);

  return recipes.filter((recipe) => {
    if (category && !getRecipeCategories(recipe).includes(category)) {
      return false;
    }
    if (terms.length === 0) return true;

    const haystack = [
      recipe.title,
      recipe.description,
      ...(recipe.tags ?? []),
      ...recipe.ingredients.map((i) => i.name),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

// ---------- 관리자용 변경 ----------

export async function getRecipeForAdmin(id: string): Promise<Recipe | null> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`관리자 레시피 조회 실패: ${error.message}`);
  return data ? toRecipe(data as RecipeRow) : null;
}

function isMissingTagsColumnError(message: string): boolean {
  return /['"]?tags['"]?/i.test(message) && /(schema cache|does not exist|column)/i.test(message);
}

export async function createRecipe(input: RecipeInput): Promise<Recipe> {
  const now = new Date().toISOString();

  for (let attempt = 0; attempt < 5; attempt++) {
    const id = randomUUID().slice(0, 8);
    const row = {
      id,
      ...toRowPatch(input),
      categories: input.categories ?? [input.category],
      created_at: now,
      updated_at: now,
    };
    let { data, error } = await getSupabase()
      .from(TABLE)
      .insert(row)
      .select("*")
      .single();

    if (error && isMissingTagsColumnError(error.message)) {
      if (input.tags && input.tags.length > 0) {
        throw new Error(
          "해시태그 저장을 위해 Supabase recipes 테이블에 tags 컬럼을 먼저 추가해 주세요. (ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}';)",
        );
      }
      const { tags: _ignored, ...rowWithoutTags } = row as Record<string, unknown>;
      void _ignored;
      ({ data, error } = await getSupabase()
        .from(TABLE)
        .insert(rowWithoutTags)
        .select("*")
        .single());
    }

    if (!error) return toRecipe(data as RecipeRow);
    if (error.code !== "23505") {
      throw new Error(`레시피 등록 실패: ${error.message}`);
    }
  }

  throw new Error("레시피 ID 생성에 실패했습니다.");
}

export async function updateRecipe(
  id: string,
  patch: Partial<RecipeInput>,
): Promise<Recipe | null> {
  const row = {
    ...toRowPatch(patch),
    updated_at: new Date().toISOString(),
  };
  let { data, error } = await getSupabase()
    .from(TABLE)
    .update(row)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error && isMissingTagsColumnError(error.message)) {
    if (patch.tags && patch.tags.length > 0) {
      throw new Error(
        "해시태그 저장을 위해 Supabase recipes 테이블에 tags 컬럼을 먼저 추가해 주세요. (ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}';)",
      );
    }
    const { tags: _ignored, ...rowWithoutTags } = row as Record<string, unknown>;
    void _ignored;
    ({ data, error } = await getSupabase()
      .from(TABLE)
      .update(rowWithoutTags)
      .eq("id", id)
      .select("*")
      .maybeSingle());
  }

  if (error) throw new Error(`레시피 수정 실패: ${error.message}`);
  return data ? toRecipe(data as RecipeRow) : null;
}

export async function deleteRecipe(id: string): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw new Error(`레시피 삭제 실패: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

/** 공개 레시피 조회수 1 증가 (RPC 우선, 미생성 시 일반 업데이트 폴백) */
export async function incrementRecipeView(id: string): Promise<boolean> {
  const supabase = getSupabase();
  const { error: rpcError } = await supabase.rpc("increment_recipe_view", {
    recipe_id: id,
  });
  if (!rpcError) return true;

  const { data, error: selectError } = await supabase
    .from(TABLE)
    .select("view_count")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();

  if (selectError || !data) return false;

  const current =
    typeof (data as { view_count?: unknown }).view_count === "number"
      ? (data as { view_count: number }).view_count
      : 0;

  const { error: updateError } = await supabase
    .from(TABLE)
    .update({ view_count: current + 1 })
    .eq("id", id)
    .eq("published", true);

  return !updateError;
}
