import { handle } from "@/lib/api";
import { getStore } from "@/lib/store";
import { parseName } from "@/lib/validate";

export function GET(request: Request) {
  return handle(request, async (userId) => ({
    albums: await (await getStore(userId)).listAlbums(),
  }));
}

export function POST(request: Request) {
  return handle(request, async (userId) => {
    const name = parseName((await request.json())?.name);
    return (await getStore(userId)).createAlbum(name);
  });
}
