import { refreshStyleDna } from "@/lib/jobs";

export async function POST() {
  try {
    return Response.json({ styleDna: await refreshStyleDna() });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
