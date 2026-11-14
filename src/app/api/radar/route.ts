import { connection } from "next/server";
import { read, update } from "@/lib/db";
import { startRadarScan } from "@/lib/jobs";

export async function GET() {
  await connection();
  const db = await read();
  return Response.json({ items: db.radar, scan: db.radarScan, watchlist: db.watchlist });
}

// Start a scan
export async function POST() {
  const started = await update((db) => {
    if (db.radarScan.status === "working") return false;
    db.radarScan = { ...db.radarScan, status: "working", progress: [], error: undefined };
    return true;
  });
  if (!started) return Response.json({ error: "Already scanning — hang tight" }, { status: 409 });
  startRadarScan();
  return Response.json({ ok: true });
}
