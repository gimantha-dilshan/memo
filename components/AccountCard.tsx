"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

/** Desktop side rail: who is signed in, with sign out always in view. */
export default function AccountCard() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [busy, setBusy] = useState(false);

  if (!user) {
    return <div className="h-[118px] animate-pulse rounded-2xl bg-raised motion-reduce:animate-none" />;
  }

  const email = user.primaryEmailAddress?.emailAddress ?? "";
  return (
    <AccountCardView
      name={user.fullName || email || "Your account"}
      email={email}
      imageUrl={user.imageUrl}
      busy={busy}
      onSignOut={async () => {
        setBusy(true);
        try {
          await signOut({ redirectUrl: "/" });
        } catch (error) {
          console.error("Sign out failed", error);
          setBusy(false);
        }
      }}
    />
  );
}

interface ViewProps {
  name: string;
  email: string;
  imageUrl: string;
  busy: boolean;
  onSignOut: () => void;
}

export function AccountCardView({ name, email, imageUrl, busy, onSignOut }: ViewProps) {
  return (
    <section aria-label="Account" className="overflow-hidden rounded-2xl border border-line bg-bg">
      <Link href="/settings" title="Account settings" className="flex items-center gap-3 p-3 transition-colors hover:bg-raised focus-visible:-outline-offset-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt="" width={40} height={40} referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-full bg-raised object-cover" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[15px] font-semibold">{name}</span>
          {email && email !== name && <span className="mt-1 block truncate text-xs text-muted" title={email}>{email}</span>}
        </span>
      </Link>
      <button
        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 border-t border-line text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-ink focus-visible:-outline-offset-2 disabled:cursor-default disabled:opacity-60"
        disabled={busy}
        onClick={onSignOut}
      >
        <LogOut size={16} /> {busy ? "Signing out…" : "Sign out"}
      </button>
    </section>
  );
}
