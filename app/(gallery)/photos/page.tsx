import type { Metadata } from "next";
import MediaBrowser from "@/components/MediaBrowser";

export const metadata: Metadata = { title: "Photos - Memo" };

export default function PhotosPage() {
  return (
    <MediaBrowser
      title="Photos"
      empty={{ title: "No photos yet", text: "Use Upload, or drag photos and videos onto this page." }}
    />
  );
}
