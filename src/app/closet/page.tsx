"use client";
import { useState } from "react";
import PhotoUploader from "@/components/PhotoUploader";
import { api, imgSrc } from "@/lib/client";
import { usePoll } from "@/lib/usePoll";
import type { WardrobeItem } from "@/lib/types";

const CATEGORIES = ["all", "top", "bottom", "dress", "outerwear", "shoes", "bag", "accessory", "other"];

export default function ClosetPage() {
  const { data: items = [], reload } = usePoll<WardrobeItem[]>("/api/wardrobe", (d) =>
    d.some((i) => i.status === "analyzing"),
  );
  const [cat, setCat] = useState("all");
  const counts = new Map<string, number>();
  for (const i of items) {
    const c = i.analysis?.category ?? "other";
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const shown = items.filter((i) => cat === "all" || i.analysis?.category === cat);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl md:text-5xl">Your closet</h1>
        <p className="mt-1 text-muted">
          {items.length ? `${items.length} pieces. ` : ""}Your stylist builds every week around what you already own.
        </p>
      </div>

      <PhotoUploader
        endpoint="/api/wardrobe"
        label="Add clothes"
        hint="One item per photo, laid flat or on a hanger, in good light. You can pick lots of photos at once."
        onUploaded={reload}
      />

      {items.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {CATEGORIES.filter((c) => c === "all" || counts.has(c)).map((c) => (
            <button key={c} className="chip capitalize" data-on={cat === c} onClick={() => setCat(c)}>
              {c} {c === "all" ? items.length : counts.get(c)}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((item) => (
          <ClosetCard key={item.id} item={item} onChange={reload} />
        ))}
      </div>
    </div>
  );
}

function ClosetCard({ item, onChange }: { item: WardrobeItem; onChange: () => void }) {
  const a = item.analysis;
  return (
    <div className="card overflow-hidden">
      <div className="relative aspect-[4/5] bg-line/40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgSrc(item.image)} alt={a?.name ?? "Wardrobe item"} className="h-full w-full object-cover" />
        {item.status === "analyzing" && (
          <div className="absolute inset-x-2 bottom-2 rounded-full bg-bg/90 px-3 py-1 text-center text-xs">
            Cataloging…
          </div>
        )}
      </div>
      <div className="space-y-1.5 p-3">
        {a ? (
          <>
            <p className="text-sm font-medium leading-snug">{a.name}</p>
            <p className="text-xs text-muted">
              {a.colors.join(", ")} · {a.formality}
            </p>
            <div className="flex flex-wrap gap-1">
              {a.styleTags.slice(0, 3).map((t) => (
                <span key={t} className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px]">
                  {t}
                </span>
              ))}
            </div>
          </>
        ) : item.status === "error" ? (
          <p className="text-xs text-accent">{item.error ?? "Couldn't read this photo"}</p>
        ) : (
          <p className="text-xs text-muted">Looking at this piece…</p>
        )}
        <div className="flex gap-3 pt-1 text-xs text-muted">
          {item.status === "error" && (
            <button
              className="underline"
              onClick={async () => {
                await api(`/api/wardrobe/${item.id}`, { method: "POST" });
                onChange();
              }}
            >
              Retry
            </button>
          )}
          <button
            className="underline"
            onClick={async () => {
              if (!confirm("Remove this piece from your closet?")) return;
              await api(`/api/wardrobe/${item.id}`, { method: "DELETE" });
              onChange();
            }}
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
