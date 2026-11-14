import { loadImage } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/images/[name]">) {
  const { name } = await ctx.params;
  try {
    const { data, mediaType } = await loadImage(name);
    return new Response(new Uint8Array(data), {
      headers: { "content-type": mediaType, "cache-control": "private, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("not found", { status: 404 });
  }
}
