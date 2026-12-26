import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Memo",
    short_name: "Memo",
    description: "Photos and videos, kept in your own Google Drive.",
    start_url: "/photos",
    display: "standalone",
    background_color: "#f6f7f6",
    theme_color: "#0f6b62",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
