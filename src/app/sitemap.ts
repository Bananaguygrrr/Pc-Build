import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getCatalog } from "@/db/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { entries } = await getCatalog();
  const paths = [
    "/",
    "/methodik",
    "/impressum",
    "/datenschutz",
    ...entries.map(({ part }) => `/teil/${part.slug}`),
  ];
  return paths.map((path) => ({ url: new URL(path, site.url).href }));
}
