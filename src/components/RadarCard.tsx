"use client";
import { useState } from "react";
import { countdown, daysUntil, downloadIcs, formatDate } from "@/lib/radar";
import type { RadarItem, WatchEntry } from "@/lib/types";

const TYPE_LABEL: Record<RadarItem["type"], string> = {
  drop: "Drop",
  restock: "Restock",
  collab: "Collab",
  sale: "Sale",
  release: "Release",
  event: "Event",
};

export default function RadarCard({
  item,
  watch,
  onStatus,
  compact = false,
}: {
  item: RadarItem;
  watch?: WatchEntry;
  onStatus?: (status: RadarItem["status"]) => void;
  compact?: boolean;
}) {
  const [imgOk, setImgOk] = useState(true);
  const urgent = item.date != null && daysUntil(item.date) >= 0 && daysUntil(item.date) <= 2;
  const past = item.date != null && daysUntil(item.date) < 0;

  return (
    <article className={`card flex gap-4 p-3 ${past ? "opacity-70" : ""}`}>
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        className={`relative shrink-0 overflow-hidden rounded-xl bg-line/40 ${compact ? "size-20" : "size-20 sm:size-32"}`}
      >
        {item.imageUrl && imgOk ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt=""
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
            onError={() => setImgOk(false)}
          />
        ) : (
          <span className="grid h-full place-items-center p-2 text-center font-display text-lg leading-tight text-muted">
            {item.brand}
          </span>
        )}
      </a>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider">
          <span className={urgent ? "rounded-full bg-accent px-2 py-0.5 text-bg" : "text-accent"}>
            {countdown(item)}
          </span>
          <span className="text-muted">· {TYPE_LABEL[item.type]}</span>
          {item.status === "new" && <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px]">New</span>}
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-muted">{item.brand}</p>
          <a href={item.url} target="_blank" rel="noreferrer" className="font-medium leading-snug hover:underline">
            {item.title}
          </a>
        </div>
        {!compact && (
          <>
            <p className="text-sm leading-relaxed">{item.summary}</p>
            <p className="text-sm text-muted">{item.why}</p>
          </>
        )}
        <p className="text-xs text-muted">
          {[
            item.date ? formatDate(item.date) : item.dateText,
            item.time,
            item.price,
            watch ? `Watching ${watch.name}` : item.watchId ? null : "Suggested for you",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {onStatus && (
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              className="btn-ghost px-3 py-1 text-xs"
              style={item.status === "saved" ? { background: "var(--accent)", color: "var(--bg)", borderColor: "var(--accent)" } : undefined}
              onClick={() => onStatus(item.status === "saved" ? "new" : "saved")}
            >
              {item.status === "saved" ? "★ Saved" : "☆ Save"}
            </button>
            {item.date && !past && (
              <button className="btn-ghost px-3 py-1 text-xs" onClick={() => downloadIcs(item)}>
                Add to calendar
              </button>
            )}
            <button className="btn-ghost px-3 py-1 text-xs text-muted" onClick={() => onStatus("dismissed")}>
              Not interested
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
