import { handle } from "@/lib/api";
import { getGoogleToken } from "@/lib/google-token";

// The browser needs a short-lived token to read media straight from Google.
// The drive.file scope limits it to files this app created.
export function GET(request: Request) {
  return handle(request, (userId) => getGoogleToken(userId));
}
