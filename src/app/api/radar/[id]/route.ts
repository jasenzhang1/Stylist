import { update } from "@/lib/db";
import type { RadarItem } from "@/lib/types";

// PATCH { status: "new" | "saved" | "dismissed" }
export async function PATCH(req: Request, ctx: RouteContext<"/api/radar/[id]">) {
  const { id } = await ctx.params;
  const { status } = (await req.json()) as { status: RadarItem["status"] };
  if (!["new", "saved", "dismissed"].includes(status))
    return Response.json({ error: "bad status" }, { status: 400 });
  const ok = await update((db) => {
    const item = db.radar.find((r) => r.id === id);
    if (item) item.status = status;
    return !!item;
  });
  return Response.json({ ok }, { status: ok ? 200 : 404 });
}
