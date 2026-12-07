import {
  Avocado,
  Carrot,
  Chili,
  DoodleDefs,
  Lemon,
  Onion,
  Plate,
  Tomato,
} from "@/components/common/Doodles";
import SearchBar from "@/components/common/SearchBar";
import HomeRecipes from "@/components/recipe/HomeRecipes";
import { toSummary } from "@/components/recipe/RecipeList";
import { getPublishedRecipesPage, RECIPES_PAGE_SIZE } from "@/lib/recipes";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import styles from "./page.module.scss";

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  inLanguage: "ko-KR",
  potentialAction: {
    "@type": "SearchAction",
    target: `${absoluteUrl("/search")}?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

export default async function HomePage() {
  const { recipes, total } = await getPublishedRecipesPage({
    offset: 0,
    limit: RECIPES_PAGE_SIZE,
  });
  const summaries = recipes.map(toSummary);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* 요리책 표지: 접시 안에 제목, 둘레에 손그림 */}
      <section className={styles.cover}>
        <DoodleDefs />
        <Tomato className={`${styles.art} ${styles.topLeft}`} />
        <Carrot className={`${styles.art} ${styles.topRight}`} />
        <Lemon className={`${styles.art} ${styles.midRight}`} />
        <Chili className={`${styles.art} ${styles.bottomLeft}`} />
        <Avocado className={`${styles.art} ${styles.bottomRight}`} />
        <Onion className={`${styles.art} ${styles.midLeft}`} />

        <div className={styles.plate}>
          <Plate className={styles.plateArt} />
          <div className={styles.plateText}>
            <p className={styles.eyebrow}>퇴근 후 직접 만들어먹는</p>
            <h1 className={styles.title}>
              막식가의
              <br />
              레시피
            </h1>
          </div>
        </div>
      </section>
      <div className={styles.search}>
        <SearchBar />
      </div>
      <HomeRecipes recipes={summaries} total={total} />
    </>
  );
}
