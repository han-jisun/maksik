import Link from "next/link";
import { categoryLabel, getRecipeCategories } from "@/lib/categories";
import { formatCookTime } from "@/lib/site";
import type { Recipe } from "@/lib/types";
import RecipeImage from "./RecipeImage";
import styles from "./RecipeList.module.scss";

/** 목록 화면에 필요한 필드만 추린 레시피 요약 */
export type RecipeSummary = Pick<
  Recipe,
  | "id"
  | "title"
  | "description"
  | "category"
  | "categories"
  | "thumbnailUrl"
  | "cookTimeMinutes"
  | "difficulty"
  | "recommended"
  | "viewCount"
>;

export function toSummary(recipe: Recipe): RecipeSummary {
  const {
    id,
    title,
    description,
    category,
    categories,
    thumbnailUrl,
    cookTimeMinutes,
    difficulty,
    recommended,
    viewCount,
  } = recipe;
  return {
    id,
    title,
    description,
    category,
    categories,
    thumbnailUrl,
    cookTimeMinutes,
    difficulty,
    recommended,
    viewCount,
  };
}

interface Props {
  recipes: RecipeSummary[];
  /** grid: 2열 카드, row: 가로 스크롤 */
  layout?: "grid" | "row";
  emptyMessage?: string;
}

export default function RecipeList({
  recipes,
  layout = "grid",
  emptyMessage = "아직 등록된 레시피가 없어요.",
}: Props) {
  if (recipes.length === 0) {
    return <p className={styles.empty}>{emptyMessage}</p>;
  }

  return (
    <ul className={layout === "row" ? styles.row : styles.grid}>
      {recipes.map((recipe, index) => (
        <li key={recipe.id} className={styles.item}>
          <Link href={`/recipe/${recipe.id}`} className={styles.card}>
            <RecipeImage
              src={recipe.thumbnailUrl}
              alt={recipe.title}
              category={recipe.category}
              ratio="1/1"
              sizes="(max-width: 600px) 50vw, 280px"
              priority={index < 2}
            />
            <div className={styles.body}>
              <div className={styles.badges}>
                {getRecipeCategories(recipe).map((cat) => (
                  <span key={cat} className={`${styles.badge} ${styles[cat]}`}>
                    {categoryLabel(cat)}
                  </span>
                ))}
              </div>
              <h3 className={styles.title}>{recipe.title}</h3>
              <p className={styles.meta}>
                {formatCookTime(recipe.cookTimeMinutes)} · {recipe.difficulty}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
