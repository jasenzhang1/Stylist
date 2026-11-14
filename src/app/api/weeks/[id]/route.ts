import { connection } from "next/server";
import { read, update } from "@/lib/db";
import type { FeedbackValue } from "@/lib/types";

export async function GET(_req: Request, ctx: RouteContext<"/api/weeks/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const db = await read();
  const week = id === "latest" ? db.weeks.at(-1) : db.weeks.find((w) => w.id === id);
  if (!week) return Response.json(null);
  return Response.json(week);
}

// PATCH { productId, value: "love" | "nope" | "bought" | null }
export async function PATCH(req: Request, ctx: RouteContext<"/api/weeks/[id]">) {
  const { id } = await ctx.params;
  const { productId, value } = (await req.json()) as { productId: string; value: FeedbackValue | null };
  const ok = await update((db) => {
    const week = db.weeks.find((w) => w.id === id);
    if (!week?.result?.products.some((p) => p.id === productId)) return false;
    if (value) week.feedback[productId] = value;
    else delete week.feedback[productId];
    return true;
  });
  return Response.json({ ok }, { status: ok ? 200 : 404 });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/weeks/[id]">) {
  const { id } = await ctx.params;
  await update((db) => {
    db.weeks = db.weeks.filter((w) => w.id !== id || w.status === "working");
  });
  return Response.json({ ok: true });
}
