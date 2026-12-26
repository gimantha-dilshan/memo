import { handle } from "@/lib/api";
import { getStore } from "@/lib/store";
import { parseUpload } from "@/lib/validate";

// Only file details pass through here. The bytes go from the browser to Google.
export function POST(request: Request) {
  return handle(request, async (userId) => {
    const file = parseUpload(await request.json());
    const store = await getStore(userId);
    return store.createUpload(file, request.headers.get("origin")!);
  });
}
