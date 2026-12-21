import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/categories";
import { getPublishedRecipes } from "@/lib/recipes";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const recipes = await getPublishedRecipes();

  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/privacy"), changeFrequency: "monthly", priority: 0.3 },
    ...CATEGORIES.map((category) => ({
      url: absoluteUrl(`/category/${category.id}`),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...recipes.map((recipe) => ({
      url: absoluteUrl(`/recipe/${recipe.id}`),
      lastModified: recipe.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
