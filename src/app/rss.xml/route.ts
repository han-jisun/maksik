import { categoryLabel, getRecipeCategories } from "@/lib/categories";
import { getPublishedRecipes } from "@/lib/recipes";
import {
  absoluteUrl,
  formatCookTime,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * RSS 2.0 피드 (/rss.xml).
 * 네이버 서치어드바이저 및 RSS 리더가 최신 레시피를 빠르게 수집하도록 제공합니다.
 */
export async function GET() {
  const recipes = (await getPublishedRecipes()).slice(0, 50);
  const lastBuildDate = recipes[0]
    ? new Date(recipes[0].updatedAt || recipes[0].createdAt).toUTCString()
    : new Date().toUTCString();

  const itemsXml = recipes
    .map((recipe) => {
      const link = absoluteUrl(`/recipe/${recipe.id}`);
      const pubDate = new Date(recipe.createdAt).toUTCString();
      const catLabels = getRecipeCategories(recipe).map(categoryLabel);
      const allCategories = Array.from(
        new Set([...catLabels, ...(recipe.tags ?? [])]),
      );

      const mainIngredients = recipe.ingredients
        .slice(0, 4)
        .map((i) => i.name)
        .filter(Boolean)
        .join(", ");
      const description =
        recipe.description.trim() ||
        `${recipe.title} 만드는 법.${mainIngredients ? ` 주재료(${mainIngredients})로` : ""} ${formatCookTime(recipe.cookTimeMinutes)} 만에 완성하는 ${catLabels.join(" · ")} 레시피입니다.`;

      const categoryTags = allCategories
        .map((c) => `      <category>${escapeXml(c)}</category>`)
        .join("\n");

      return [
        "    <item>",
        `      <title>${escapeXml(recipe.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <description>${escapeXml(description)}</description>`,
        `      <pubDate>${pubDate}</pubDate>`,
        categoryTags,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const rssUrl = absoluteUrl("/rss.xml");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>ko</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(rssUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
