import { handle } from "@/lib/api";
import { getStore } from "@/lib/store";
import { parsePatch } from "@/lib/validate";

export function PATCH(request: Request, ctx: RouteContext<"/api/media/[id]">) {
  return handle(request, async (userId) => {
    const { id } = await ctx.params;
    const patch = parsePatch(await request.json());
    const store = await getStore(userId);
    await store.updateMedia(id, patch);
  });
}

/** Deletes a trashed file for good. */
export function DELETE(request: Request, ctx: RouteContext<"/api/media/[id]">) {
  return handle(request, async (userId) => {
    const { id } = await ctx.params;
    await (await getStore(userId)).deleteForever(id);
  });
}
