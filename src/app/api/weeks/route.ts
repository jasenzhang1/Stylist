import { connection } from "next/server";
import { newId, read, update } from "@/lib/db";
import { startWeek } from "@/lib/jobs";
import type { Week, WeekRequest } from "@/lib/types";

export async function GET() {
  await connection();
  const db = await read();
  // list view: newest first, without the heavy result payload
  return Response.json(
    db.weeks.toReversed().map(({ id, createdAt, request, status, result }) => ({
      id,
      createdAt,
      request,
      status,
      theme: result?.theme,
    })),
  );
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<WeekRequest>;
  const vibe = body.vibe?.trim();
  if (!vibe) return Response.json({ error: "Tell me the vibe you want this week" }, { status: 400 });
  const db = await read();
  if (db.weeks.some((w) => w.status === "working"))
    return Response.json({ error: "Already planning a week — hang tight" }, { status: 409 });

  const request: WeekRequest = {
    vibe,
    occasions: body.occasions?.trim() ?? "",
    notes: body.notes?.trim() ?? "",
    budgetMax: body.budgetMax ? Number(body.budgetMax) : undefined,
  };
  const week: Week = {
    id: newId(),
    createdAt: new Date().toISOString(),
    request,
    status: "working",
    progress: [],
    feedback: {},
  };
  await update((d) => void d.weeks.push(week));
  startWeek(week.id, request);
  return Response.json(week);
}
