import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AlbumView from "@/components/AlbumView";
import { isDriveId } from "@/lib/drive/query";

export const metadata: Metadata = { title: "Album - Memo" };

export default async function AlbumPage({ params }: PageProps<"/albums/[id]">) {
  const { id } = await params;
  if (!isDriveId(id)) notFound();
  return <AlbumView key={id} id={id} />;
}
