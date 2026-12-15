import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import HomeLink from "@/components/common/HomeLink";
import AdSection from "@/components/recipe/AdSection";
import RecipeImage from "@/components/recipe/RecipeImage";
import RecipeList, { toSummary } from "@/components/recipe/RecipeList";
import RecipeView from "@/components/recipe/RecipeView";
import RecipeViewTracker from "@/components/recipe/RecipeViewTracker";
import {
  CATEGORIES,
  categoryLabel,
  getRecipeCategories,
} from "@/lib/categories";
import { getPublishedRecipe, getRelatedRecipes } from "@/lib/recipes";
import { absoluteUrl, formatCookTime, SITE_NAME } from "@/lib/site";
import type { Recipe } from "@/lib/types";
import styles from "./page.module.scss";

type Props = { params: Promise<{ id: string }> };

function buildRecipeKeywords(recipe: Recipe): string[] {
  const customTags = recipe.tags ?? [];
  const categoryIds = getRecipeCategories(recipe);
  const categoryKeywords = categoryIds.flatMap(
    (catId) => CATEGORIES.find((c) => c.id === catId)?.keywords ?? [],
  );
  const ingredientNames = recipe.ingredients
    .slice(0, 6)
    .map((i) => i.name)
    .filter(Boolean);

  return Array.from(
    new Set([
      ...customTags,
      recipe.title,
      `${recipe.title} 레시피`,
      `${recipe.title} 만들기`,
      ...categoryKeywords,
      ...ingredientNames,
    ]),
  );
}

function buildRecipeDescription(recipe: Recipe): string {
  if (recipe.description.trim()) return recipe.description.trim();
  const labels = getRecipeCategories(recipe).map(categoryLabel).join(" · ");
  const mainIngredients = recipe.ingredients
    .slice(0, 4)
    .map((i) => i.name)
    .filter(Boolean)
    .join(", ");
  const tagText =
    recipe.tags && recipe.tags.length > 0
      ? ` ${recipe.tags.slice(0, 4).map((t) => `#${t}`).join(" ")}`
      : "";
  const ingText = mainIngredients ? ` 주재료(${mainIngredients})로` : "";
  return `${recipe.title} 만드는 법.${ingText} ${formatCookTime(recipe.cookTimeMinutes)} 만에 쉽게 따라 하는 ${labels} 레시피입니다.${tagText}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const recipe = await getPublishedRecipe(id);
  if (!recipe) return { title: "레시피를 찾을 수 없어요" };

  const description = buildRecipeDescription(recipe);
  const keywords = buildRecipeKeywords(recipe);
  const images = recipe.thumbnailUrl ? [recipe.thumbnailUrl] : undefined;
  const canonical = `/recipe/${recipe.id}`;

  return {
    title: `${recipe.title} 레시피`,
    description,
    keywords,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: `${recipe.title} 레시피 | ${SITE_NAME}`,
      description,
      url: absoluteUrl(canonical),
      publishedTime: recipe.createdAt,
      modifiedTime: recipe.updatedAt,
      tags: recipe.tags && recipe.tags.length > 0 ? recipe.tags : undefined,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${recipe.title} 레시피 | ${SITE_NAME}`,
      description,
      images,
    },
  };
}

/** 구글·네이버 검색 결과에 썸네일·조리 시간·경로가 노출되도록 하는 JSON-LD */
function buildJsonLd(recipe: Recipe) {
  const stepImages = recipe.steps.map((s) => s.imageUrl).filter(Boolean);
  const images = [recipe.thumbnailUrl, ...stepImages]
    .filter(Boolean)
    .map(absoluteUrl);
  const description = buildRecipeDescription(recipe);
  const keywords = buildRecipeKeywords(recipe).join(", ");
  const primaryCatLabel = categoryLabel(recipe.category);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "홈",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: primaryCatLabel,
            item: absoluteUrl(`/category/${recipe.category}`),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: recipe.title,
            item: absoluteUrl(`/recipe/${recipe.id}`),
          },
        ],
      },
      {
        "@type": "Recipe",
        name: recipe.title,
        description,
        keywords,
        image: images.length > 0 ? images : undefined,
        author: { "@type": "Person", name: "막식가" },
        publisher: { "@type": "Organization", name: SITE_NAME },
        datePublished: recipe.createdAt,
        dateModified: recipe.updatedAt,
        cookTime: `PT${recipe.cookTimeMinutes}M`,
        totalTime: `PT${recipe.cookTimeMinutes}M`,
        recipeYield: `${recipe.servings}인분`,
        recipeCategory: getRecipeCategories(recipe)
          .map(categoryLabel)
          .join(", "),
        recipeCuisine: "한식",
        recipeIngredient: recipe.ingredients.map((i) =>
          `${i.name} ${i.amount}`.trim(),
        ),
        recipeInstructions: recipe.steps.map((step) => ({
          "@type": "HowToStep",
          position: step.stepNumber,
          name: `${step.stepNumber}단계`,
          text: step.description || `${step.stepNumber}단계`,
          image: step.imageUrl ? absoluteUrl(step.imageUrl) : undefined,
          url: absoluteUrl(`/recipe/${recipe.id}#step-${step.stepNumber}`),
        })),
      },
    ],
  };
}

export default function RecipePage({ params }: Props) {
  return (
    // 미리 생성되지 않은 주소로 이동할 때도 화면이 바로 뜨도록,
    // URL(params)에 의존하는 본문은 Suspense 안에서 렌더링합니다.
    <>
      <HomeLink />
      <Suspense fallback={<RecipeSkeleton />}>
        <RecipeContent params={params} />
      </Suspense>
    </>
  );
}

function RecipeSkeleton() {
  return (
    <div className={styles.skeleton} role="status" aria-label="레시피를 불러오는 중">
      <div className={styles.skeletonHero} />
      <div className={styles.skeletonLine} />
      <div className={styles.skeletonLine} />
    </div>
  );
}

async function RecipeContent({ params }: Props) {
  const { id } = await params;
  const recipe = await getPublishedRecipe(id);
  if (!recipe) notFound();

  const related = (
    await getRelatedRecipes(recipe.id, getRecipeCategories(recipe), 4)
  ).map(toSummary);

  return (
    <article className={styles.detail}>
      <RecipeViewTracker id={recipe.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildJsonLd(recipe)).replace(/</g, "\\u003c"),
        }}
      />


      <RecipeView
        steps={recipe.steps}
        category={recipe.category}
        cover={
          // 책의 장 첫머리처럼: 분류 → 제목 → 소개 → 사진 → 요약
          <header className={styles.header} data-recipe-cover>
            <div className={styles.badges}>
              {getRecipeCategories(recipe).map((cat) => (
                <span key={cat} className={`${styles.badge} ${styles[cat]}`}>
                  {categoryLabel(cat)}
                </span>
              ))}
            </div>
            <h1 className={styles.title}>{recipe.title}</h1>
            {recipe.description ? (
              <p className={styles.description}>{recipe.description}</p>
            ) : null}

            {/* data-cover-photo: 카드 보기에서 사진을 카드 맨 위에 꽉 차게 올리는 데 씁니다. */}
            <div className={styles.hero} data-cover-photo>
              <RecipeImage
                src={recipe.thumbnailUrl}
                alt={recipe.title}
                category={recipe.category}
                ratio="1/1"
                priority
              />
            </div>

            <dl className={styles.meta}>
              <div>
                <dt>소요 시간</dt>
                <dd>{formatCookTime(recipe.cookTimeMinutes)}</dd>
              </div>
              <div>
                <dt>난이도</dt>
                <dd>{recipe.difficulty}</dd>
              </div>
              <div>
                <dt>분량</dt>
                <dd>{recipe.servings}인분</dd>
              </div>
            </dl>
          </header>
        }
        ingredients={
          <section aria-labelledby="ingredients">
            <h2 id="ingredients" className={styles.heading}>
              재료
              <span className={styles.servings}>
                {recipe.servings}인분 기준, 1T = 밥숟갈 1큰술
              </span>
            </h2>
            <ul className={styles.ingredients}>
              {recipe.ingredients.map((item, index) => (
                <li key={`${item.name}-${index}`}>
                  <span className={styles.ingredientName}>
                    {item.name}
                    {item.required ? (
                      <span className={styles.requiredBadge}>필수</span>
                    ) : null}
                  </span>
                  <span className={styles.leader} aria-hidden="true" />
                  <span className={styles.amount}>{item.amount}</span>
                </li>
              ))}
            </ul>
          </section>
        }
      />

      <AdSection products={recipe.coupangProducts} />

      {related.length > 0 ? (
        <section className={styles.related} aria-labelledby="related-recipes">
          <p className={styles.eyebrow}>More Recipes</p>
          <h2 id="related-recipes" className={styles.heading}>
            함께 보면 좋은 레시피
          </h2>
          <RecipeList recipes={related} layout="grid" />
        </section>
      ) : null}
    </article>
  );
}