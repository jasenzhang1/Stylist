import "server-only";

// Best-effort: read a product page and pull its og:image (or twitter:image).
export async function findProductImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; StylistBot/1.0)",
        accept: "text/html",
      },
      redirect: "follow",
    });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 400_000);
    const patterns = [
      /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
      /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    ];
    for (const re of patterns) {
      const m = re.exec(html);
      if (m) return new URL(m[1].replace(/&amp;/g, "&"), res.url).toString();
    }
  } catch {
    // ignore — the card just shows without a photo
  }
  return null;
}
