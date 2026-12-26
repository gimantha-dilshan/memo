import { handle } from "@/lib/api";
import { getStore } from "@/lib/store";

export function GET(request: Request) {
  return handle(request, async (userId) => (await getStore(userId)).getStorage());
}
