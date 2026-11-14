import { connection } from "next/server";
import { newId, read, saveImage, update } from "@/lib/db";
import { startWardrobeAnalysis } from "@/lib/jobs";

export async function GET() {
  await connection();
  const db = await read();
  return Response.json(db.wardrobe.toReversed());
}

export async function POST(req: Request) {
  const { image } = (await req.json()) as { image?: string };
  if (!image) return Response.json({ error: "image required" }, { status: 400 });
  let name: string;
  try {
    name = await saveImage(image);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
  const item = { id: newId(), image: name, createdAt: new Date().toISOString(), status: "analyzing" as const };
  await update((db) => void db.wardrobe.push(item));
  startWardrobeAnalysis(item.id, name);
  return Response.json(item);
}
