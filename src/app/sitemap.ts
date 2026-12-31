import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getCatalog } from "@/data/queries";
import { CATEGORIES } from "@/domain/types";

export default function sitemap(): MetadataRoute.Sitemap {
  const { entries } = getCatalog();
  const paths = [
    "/",
    "/teile",
    "/3d",
    ...CATEGORIES.map((category) => `/teile?kategorie=${category}`),
    "/methodik",
    "/impressum",
    "/datenschutz",
    ...entries.map(({ part }) => `/teil/${part.slug}`),
  ];
  return paths.map((path) => ({ url: new URL(path, site.url).href }));
}
