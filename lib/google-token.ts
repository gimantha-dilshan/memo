import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { DRIVE_SCOPE } from "@/lib/drive/constants";
import { DriveAuthError } from "@/lib/drive/errors";

/** Clerk stores the Google refresh token and hands us a fresh access token. */
export async function getGoogleToken(userId: string) {
  const client = await clerkClient();
  let tokens;
  try {
    tokens = await client.users.getUserOauthAccessToken(userId, "google");
  } catch (error) {
    const status = (error as { status?: number }).status;
    // 4xx: the grant was revoked or never existed. Anything else is a real fault.
    if (status && status >= 400 && status < 500 && status !== 429) {
      console.warn("Clerk could not return a Google token", status);
      throw new DriveAuthError();
    }
    throw error;
  }

  const grant = tokens.data[0];
  if (!grant?.token) throw new DriveAuthError();
  if (grant.scopes && !grant.scopes.includes(DRIVE_SCOPE)) throw new DriveAuthError();
  return { token: grant.token, expiresAt: (grant as { expiresAt?: number }).expiresAt ?? null };
}
