import { update } from "@/lib/db";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/watchlist/[id]">) {
  const { id } = await ctx.params;
  await update((db) => {
    db.watchlist = db.watchlist.filter((w) => w.id !== id);
  });
  return Response.json({ ok: true });
}
