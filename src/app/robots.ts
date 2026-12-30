import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Geteilte Zusammenstellungen (`?b=`) gehören nicht in Suchmaschinen.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/*?b="] },
    sitemap: new URL("/sitemap.xml", site.url).href,
  };
}
