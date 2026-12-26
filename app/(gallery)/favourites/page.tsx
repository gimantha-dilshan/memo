import type { Metadata } from "next";
import MediaBrowser from "@/components/MediaBrowser";

export const metadata: Metadata = { title: "Favourites - Memo" };

export default function FavouritesPage() {
  return (
    <MediaBrowser
      title="Favourites"
      favourites
      empty={{ title: "No favourites yet", text: "Tap the heart on a photo or video to keep it here." }}
    />
  );
}
