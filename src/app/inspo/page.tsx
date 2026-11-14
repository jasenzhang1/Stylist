"use client";
import PhotoUploader from "@/components/PhotoUploader";
import { api, imgSrc } from "@/lib/client";
import { usePoll } from "@/lib/usePoll";
import type { InspoItem } from "@/lib/types";

export default function InspoPage() {
  const { data: items = [], reload } = usePoll<InspoItem[]>("/api/inspo", (d) =>
    d.some((i) => i.status === "analyzing"),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl md:text-5xl">Inspiration</h1>
        <p className="mt-1 text-muted">
          Looks you love: screenshots from Instagram, TikTok, Pinterest, street style, celebrities. This is how your
          stylist learns your taste.
        </p>
      </div>

      <PhotoUploader
        endpoint="/api/inspo"
        label="Add inspiration"
        hint="Screenshots work great. Add a handful of looks to start; more is better."
        onUploaded={reload}
      />

      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
        {items.map((item) => (
          <div key={item.id} className="card mb-3 break-inside-avoid overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc(item.image)} alt={item.analysis?.vibe ?? "Inspiration"} className="w-full" />
            <div className="space-y-1.5 p-3">
              {item.analysis ? (
                <>
                  <p className="text-sm leading-snug">{item.analysis.vibe}</p>
                  <div className="flex flex-wrap gap-1">
                    {item.analysis.styleTags.slice(0, 4).map((t) => (
                      <span key={t} className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px]">
                        {t}
                      </span>
                    ))}
                  </div>
                </>
              ) : item.status === "error" ? (
                <p className="text-xs text-accent">{item.error}</p>
              ) : (
                <p className="text-xs text-muted">Studying this look…</p>
              )}
              <div className="flex gap-3 pt-1 text-xs text-muted">
                {item.status === "error" && (
                  <button
                    className="underline"
                    onClick={async () => {
                      await api(`/api/inspo/${item.id}`, { method: "POST" });
                      reload();
                    }}
                  >
                    Retry
                  </button>
                )}
                <button
                  className="underline"
                  onClick={async () => {
                    await api(`/api/inspo/${item.id}`, { method: "DELETE" });
                    reload();
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
