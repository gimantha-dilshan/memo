import type { Metadata } from "next";
import MediaBrowser from "@/components/MediaBrowser";

export const metadata: Metadata = { title: "Trash - Memo" };

export default function TrashPage() {
  return (
    <MediaBrowser
      title="Trash"
      trashed
      empty={{ title: "Trash is empty", text: "Deleted items stay in your Google Drive trash for 30 days." }}
    />
  );
}
