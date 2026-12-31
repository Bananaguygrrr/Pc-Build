import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getCatalog } from "@/db/queries";
import { CATEGORIES } from "@/domain/types";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { entries } = await getCatalog();
  const paths = [
    "/",
    "/teile",
    ...CATEGORIES.map((category) => `/teile?kategorie=${category}`),
    "/methodik",
    "/impressum",
    "/datenschutz",
    ...entries.map(({ part }) => `/teil/${part.slug}`),
  ];
  return paths.map((path) => ({ url: new URL(path, site.url).href }));
}
