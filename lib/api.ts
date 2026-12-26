import "server-only";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { DriveAuthError, DriveError } from "@/lib/drive/errors";

function fail(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status });
}

/** Signed-in check, same-origin check and error mapping for every API route. */
export async function handle(request: Request, run: (userId: string) => Promise<unknown>) {
  const { userId } = await auth();
  if (!userId) return fail(401, "signedOut", "Please sign in again.");

  if (request.method !== "GET") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return fail(403, "origin", "Request blocked.");
  }

  try {
    const data = await run(userId);
    return NextResponse.json(data ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof DriveAuthError) {
      return fail(403, "reconnect", "Reconnect Google Drive to continue.");
    }
    if (error instanceof RangeError || error instanceof SyntaxError) {
      return fail(400, "badRequest", "That request was not valid.");
    }
    if (error instanceof DriveError) {
      if (error.reason === "storageQuotaExceeded") {
        return fail(507, error.reason, "Your Google Drive is full.");
      }
      if (error.reason === "notTrashed") {
        return fail(409, error.reason, "It is no longer in the trash, so it was not deleted.");
      }
      if (error.status === 404) return fail(404, "notFound", "That item no longer exists.");
      console.error("Drive error", error.status, error.reason, error.message);
      return fail(502, error.reason, "Google Drive did not respond as expected. Try again.");
    }
    console.error(error);
    return fail(500, "server", "Something went wrong. Try again.");
  }
}
