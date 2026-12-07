"use client";

import { useState } from "react";
import type { CategoryId } from "@/lib/types";
import RecipeList, { type RecipeSummary } from "./RecipeList";
import styles from "./PaginatedRecipeList.module.scss";

const PAGE_SIZE = 8;

interface Props {
  /** 서버에서 최초 8개만 조회해 넘긴 초기 목록 */
  initialRecipes: RecipeSummary[];
  /** 전체 레시피 개수 */
  total: number;
  /** 카테고리 페이지일 때 전달 (더보기 요청 시 동일 카테고리로 조회) */
  category?: CategoryId;
  emptyMessage?: string;
}

/**
 * 2열 레시피 목록 + 8개 단위 '더보기' 지연 로딩.
 * 최초 진입 시에는 8개만 렌더링하고, '더보기' 클릭 시에만 다음 8개를 API 로 요청합니다.
 */
export default function PaginatedRecipeList({
  initialRecipes,
  total: initialTotal,
  category,
  emptyMessage = "아직 등록된 레시피가 없어요.",
}: Props) {
  const [recipes, setRecipes] = useState<RecipeSummary[]>(initialRecipes);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const hasMore = recipes.length < total;

  async function loadMore() {
    if (loading || !hasMore) return;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      offset: String(recipes.length),
      limit: String(PAGE_SIZE),
    });
    if (category) params.set("category", category);

    try {
      const response = await fetch(`/api/recipes?${params.toString()}`);
      const data = (await response.json().catch(() => null)) as {
        recipes?: RecipeSummary[];
        total?: number;
        error?: string;
      } | null;

      if (!response.ok || !Array.isArray(data?.recipes)) {
        setError(data?.error ?? "레시피를 더 불러오지 못했습니다.");
        return;
      }

      setRecipes((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        const next = data.recipes!.filter((r) => !seen.has(r.id));
        return [...prev, ...next];
      });
      if (typeof data.total === "number") {
        setTotal(data.total);
      }
    } catch {
      setError("네트워크 오류로 레시피를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <RecipeList recipes={recipes} layout="grid" emptyMessage={emptyMessage} />

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}

      {hasMore ? (
        <div className={styles.moreWrap}>
          <button
            type="button"
            className={styles.moreButton}
            onClick={() => void loadMore()}
            disabled={loading}
          >
            {loading ? (
              "불러오는 중…"
            ) : (
              <>
                더보기
                <span className={styles.moreCount}>
                  ({recipes.length} / {total})
                </span>
              </>
            )}
          </button>
        </div>
      ) : null}
    </>
  );
}
