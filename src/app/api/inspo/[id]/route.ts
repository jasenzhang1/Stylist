import { deleteImage, update } from "@/lib/db";
import { startInspoAnalysis } from "@/lib/jobs";

// POST = retry analysis
export async function POST(_req: Request, ctx: RouteContext<"/api/inspo/[id]">) {
  const { id } = await ctx.params;
  const image = await update((db) => {
    const item = db.inspo.find((x) => x.id === id);
    if (!item) return null;
    Object.assign(item, { status: "analyzing", error: undefined });
    return item.image;
  });
  if (!image) return Response.json({ error: "not found" }, { status: 404 });
  startInspoAnalysis(id, image);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/inspo/[id]">) {
  const { id } = await ctx.params;
  const image = await update((db) => {
    const i = db.inspo.findIndex((x) => x.id === id);
    if (i < 0) return null;
    return db.inspo.splice(i, 1)[0].image;
  });
  if (image) await deleteImage(image);
  return Response.json({ ok: true });
}
