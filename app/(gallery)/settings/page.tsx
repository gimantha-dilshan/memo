import type { Metadata } from "next";
import Link from "next/link";
import { UserProfile } from "@clerk/nextjs";
import PageHeader from "@/components/PageHeader";
import StorageMeter from "@/components/StorageMeter";
import ThemeSwitch from "@/components/ThemeSwitch";

export const metadata: Metadata = { title: "Settings - Memo" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="space-y-8 px-4 pt-2 pb-12 md:px-8">
        <section>
          <h2 className="mb-2 font-semibold">Theme</h2>
          <ThemeSwitch />
        </section>
        <section>
          <h2 className="mb-2 font-semibold">Storage</h2>
          <StorageMeter />
          <p className="mt-4 max-w-prose text-muted">
            Your files are in the <strong>My Gallery</strong> folder of your{" "}
            <a className="text-accent underline underline-offset-4" href="https://drive.google.com" target="_blank" rel="noreferrer">
              Google Drive
            </a>{" "}
            and count towards your Google storage.
          </p>
        </section>
        <section>
          <h2 className="mb-2 font-semibold">Account and devices</h2>
          <UserProfile routing="hash" />
        </section>
        <p className="flex gap-6">
          <Link className="text-accent underline underline-offset-4" href="/privacy">Privacy policy</Link>
          <Link className="text-accent underline underline-offset-4" href="/tos">Terms of service</Link>
        </p>
      </div>
    </>
  );
}
