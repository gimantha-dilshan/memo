import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site";
import Landing from "./_landing/Landing";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

// Tells search engines the site's name and what kind of app this is.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: "Memo", alternateName: "Memo by SpineGrid" },
    {
      "@type": "WebApplication",
      name: "Memo",
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any",
      image: `${SITE_URL}/icons/icon-512.png`,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@type": "Organization", name: "SpineGrid" },
    },
  ],
};

export default async function HomePage() {
  const { userId } = await auth();
  if (userId) redirect("/photos");
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <Landing />
    </>
  );
}
