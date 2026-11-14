"use client";

// Browser-side helpers.

/** Downscale a photo to a JPEG data URL (max edge `max` px) before upload. */
export async function resizeImage(file: File, max = 1280): Promise<string> {
  let source: CanvasImageSource;
  let w: number;
  let h: number;
  try {
    const bitmap = await createImageBitmap(file);
    source = bitmap;
    w = bitmap.width;
    h = bitmap.height;
  } catch {
    // Fallback for browsers that can't decode via createImageBitmap
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    source = img;
    w = img.naturalWidth;
    h = img.naturalHeight;
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { "content-type": "application/json" } : undefined,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

export const imgSrc = (name: string) => `/api/images/${name}`;

export function money(n: number | null, currency = "USD") {
  if (n == null) return "";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: n % 1 ? 2 : 0,
    }).format(n);
  } catch {
    return `$${n}`;
  }
}
