import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/city/", "/share", "/legal/"], disallow: ["/admin", "/api/", "/onboarding/", "/chats", "/likes", "/you", "/trips", "/discover"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
