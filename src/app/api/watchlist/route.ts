import { newId, update } from "@/lib/db";
import type { WatchEntry } from "@/lib/types";

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<WatchEntry>;
  const name = body.name?.trim();
  if (!name) return Response.json({ error: "Name required" }, { status: 400 });
  const entry: WatchEntry = {
    id: newId(),
    name,
    kind: body.kind === "item" ? "item" : "store",
    notes: body.notes?.trim() ?? "",
    createdAt: new Date().toISOString(),
  };
  const added = await update((db) => {
    if (db.watchlist.some((w) => w.name.toLowerCase() === name.toLowerCase())) return false;
    db.watchlist.push(entry);
    return true;
  });
  if (!added) return Response.json({ error: "Already watching that" }, { status: 409 });
  return Response.json(entry);
}
