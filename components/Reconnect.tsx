"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { useState } from "react";
import { DRIVE_SCOPE } from "@/lib/drive/constants";

export default function Reconnect() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function reconnect() {
    const google = user?.externalAccounts.find((a) => a.provider === "google");
    if (!google) return setError("No Google account is linked. Sign out, then sign in with Google.");
    setBusy(true);
    try {
      const updated = await google.reauthorize({
        additionalScopes: [DRIVE_SCOPE],
        redirectUrl: `${window.location.origin}/photos`,
        oidcPrompt: "consent",
      });
      const url = updated.verification?.externalVerificationRedirectURL;
      if (!url) throw new Error("No redirect");
      window.location.assign(url.href);
    } catch (e) {
      console.error(e);
      setBusy(false);
      setError("That did not work. Sign out, then sign in again.");
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-content-center px-6 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Connect Google Drive</h1>
      <p className="mt-3 text-muted">
        Memo keeps your photos in your Drive. On Google&apos;s screen, tick the box that lets Memo
        see and manage its own files. It cannot read the rest of your Drive.
      </p>
      <button className="btn btn-primary mt-6" onClick={reconnect} disabled={busy || !user}>
        Connect Google Drive
      </button>
      <button className="btn mt-2" onClick={() => signOut({ redirectUrl: "/" })}>
        Sign out
      </button>
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </main>
  );
}
