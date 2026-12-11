import type { MetadataRoute } from "next";
import { CITY_PAGES } from "@/lib/cities";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/city`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    ...CITY_PAGES.map((d) => ({ url: `${SITE_URL}/city/${d.id}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.7 })),
    ...["imprint", "privacy", "terms"].map((p) => ({ url: `${SITE_URL}/legal/${p}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
