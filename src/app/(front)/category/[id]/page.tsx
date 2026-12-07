import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PaginatedRecipeList from "@/components/recipe/PaginatedRecipeList";
import { toSummary } from "@/components/recipe/RecipeList";
import { CATEGORIES, isCategoryId } from "@/lib/categories";
import { getPublishedRecipesPage, RECIPES_PAGE_SIZE } from "@/lib/recipes";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import styles from "./page.module.scss";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isCategoryId(id)) return { title: "카테고리를 찾을 수 없어요" };

  const current = CATEGORIES.find((c) => c.id === id);
  const title = current?.seoTitle ?? current?.label ?? id;
  const description = current?.seoDescription ?? current?.description;
  const canonical = `/category/${id}`;

  return {
    title,
    description,
    keywords: current?.keywords,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title: `${title} | ${SITE_NAME}`,
      description,
      url: absoluteUrl(canonical),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
    },
  };
}

export default function CategoryPage({ params }: Props) {
  return (
    <>
      <header className={styles.topHeader}>
        <Link href="/" className={styles.iconBtn} aria-label="홈으로 돌아가기">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
        </Link>

        <Link href="/" className={styles.brand}>
          <span className={styles.brandSub}>Maksik&rsquo;s Cookbook</span>
          <span className={styles.brandTitle}>{SITE_NAME}</span>
        </Link>

        <Link href="/search" className={styles.iconBtn} aria-label="레시피 검색">
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </Link>
      </header>
      <Suspense fallback={<p className={styles.loading}>불러오는 중…</p>}>
        <CategoryContent params={params} />
      </Suspense>
    </>
  );
}

async function CategoryContent({ params }: Props) {
  const { id } = await params;
  if (!isCategoryId(id)) notFound();

  const current = CATEGORIES.find((c) => c.id === id);
  const { recipes, total } = await getPublishedRecipesPage({
    offset: 0,
    limit: RECIPES_PAGE_SIZE,
    category: id,
  });
  const summaries = recipes.map(toSummary);

  const jsonLd = {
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
            name: current?.label ?? id,
            item: absoluteUrl(`/category/${id}`),
          },
        ],
      },
      {
        "@type": "CollectionPage",
        name: current?.seoTitle ?? current?.label ?? id,
        description: current?.seoDescription ?? current?.description,
        url: absoluteUrl(`/category/${id}`),
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: total,
          itemListElement: summaries.map((recipe, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            url: absoluteUrl(`/recipe/${recipe.id}`),
            name: recipe.title,
          })),
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className={styles.header}>
        <h1 className={styles.title}>{current?.label}</h1>
        {current ? <p className={styles.sub}>{current.description}</p> : null}
      </div>

      <p className={styles.count}>총 {total}개의 레시피</p>

      <PaginatedRecipeList
        key={id}
        initialRecipes={summaries}
        total={total}
        category={id}
        emptyMessage="이 장에는 아직 레시피가 없어요."
      />
    </>
  );
}
