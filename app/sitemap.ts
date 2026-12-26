import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Public pages only. Add new ones here, and to isPublic in proxy.ts. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacy", "/tos"].map((path) => ({ url: `${SITE_URL}${path}` }));
}
