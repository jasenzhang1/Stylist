import { connection } from "next/server";
import { read, update } from "@/lib/db";
import { emptyProfile, type Profile } from "@/lib/types";

export async function GET() {
  await connection();
  const db = await read();
  return Response.json(db.profile);
}

export async function PUT(req: Request) {
  const body = (await req.json()) as Partial<Profile>;
  const profile = await update((db) => {
    const { styleDna, styleDnaAt } = db.profile; // written by Claude, not the form
    db.profile = {
      ...emptyProfile,
      ...body,
      sizes: { ...emptyProfile.sizes, ...body.sizes },
      budget: {
        min: Math.max(0, Number(body.budget?.min) || 0),
        max: Math.max(0, Number(body.budget?.max) || emptyProfile.budget.max),
      },
      styleDna,
      styleDnaAt,
      updatedAt: new Date().toISOString(),
    };
    return db.profile;
  });
  return Response.json(profile);
}
