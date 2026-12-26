import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import GalleryShell from "@/components/GalleryShell";
import Reconnect from "@/components/Reconnect";
import { DriveAuthError } from "@/lib/drive/errors";
import { getStore } from "@/lib/store";

// Private pages stay out of search results.
export const metadata: Metadata = { robots: { index: false } };

export default async function GalleryLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  // First login creates the "My Gallery" folder here.
  let connected = true;
  try {
    await (await getStore(userId)).ensureReady();
  } catch (error) {
    if (!(error instanceof DriveAuthError)) throw error;
    connected = false;
  }

  return connected ? <GalleryShell>{children}</GalleryShell> : <Reconnect />;
}
