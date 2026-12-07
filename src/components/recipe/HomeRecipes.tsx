import CategoryTabs from "@/components/common/CategoryTabs";
import { CATEGORIES } from "@/lib/categories";
import PaginatedRecipeList from "./PaginatedRecipeList";
import type { RecipeSummary } from "./RecipeList";
import styles from "./HomeRecipes.module.scss";

const CATEGORY_HREFS = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, `/category/${c.id}`]),
);

interface Props {
  recipes: RecipeSummary[];
  total: number;
}

export default function HomeRecipes({ recipes, total }: Props) {
  return (
    <>
      <CategoryTabs active={null} showAll={false} hrefs={CATEGORY_HREFS} />

      <section className={styles.section} aria-label="레시피 목록">
        <PaginatedRecipeList
          initialRecipes={recipes}
          total={total}
          emptyMessage="아직 등록된 레시피가 없어요."
        />
      </section>
    </>
  );
}
