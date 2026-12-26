import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Sign-in and gallery pages are not blocked here: they carry a noindex tag,
// which search engines can only see if they may open the page.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/_drive/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
