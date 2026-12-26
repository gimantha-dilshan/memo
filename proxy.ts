import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { SITE_URL } from "@/lib/site";

// API routes check the session themselves and answer with 401 JSON.
const isPublic = createRouteMatcher(["/", "/privacy", "/tos", "/robots.txt", "/sitemap.xml", "/sign-in(.*)", "/sign-up(.*)", "/api(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublic(req)) await auth.protect();
}, {
  // In production only accept sessions made on this site, not on a sibling subdomain.
  authorizedParties: process.env.VERCEL_ENV === "production" ? [SITE_URL] : undefined,
  // Added to Clerk's own defaults. Limits where a page can load from and send to.
  contentSecurityPolicy: {
    directives: {
      "connect-src": ["https://www.googleapis.com"],
      "img-src": ["blob:", "data:", "https://*.googleusercontent.com"],
      "media-src": ["self", "blob:"],
      "object-src": ["none"],
      "base-uri": ["self"],
      "frame-ancestors": ["self"],
    },
  },
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
