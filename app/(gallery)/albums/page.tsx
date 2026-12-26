import type { Metadata } from "next";
import AlbumList from "@/components/AlbumList";

export const metadata: Metadata = { title: "Albums - Memo" };

export default function AlbumsPage() {
  return <AlbumList />;
}
