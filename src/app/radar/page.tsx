"use client";
import { useEffect, useState } from "react";
import RadarCard from "@/components/RadarCard";
import { api } from "@/lib/client";
import { GROUP_LABELS, groupOf, hoursSince as hoursAgo, sortRadar, type RadarGroup } from "@/lib/radar";
import { usePoll } from "@/lib/usePoll";
import type { Profile, RadarItem, RadarScan, WatchEntry } from "@/lib/types";

type RadarData = { items: RadarItem[]; scan: RadarScan; watchlist: WatchEntry[] };

export default function RadarPage() {
  const { data, reload, setData } = usePoll<RadarData>("/api/radar", (d) => d.scan.status === "working", 3000);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [filter, setFilter] = useState<string>("all"); // "all" | "saved" | "suggested" | watch id
  const [error, setError] = useState("");

  useEffect(() => {
    api<Profile>("/api/profile").then(setProfile, () => {});
  }, []);

  if (!data) return <p className="text-muted">Loading…</p>;
  const { items, scan, watchlist } = data;
  const watchById = new Map(watchlist.map((w) => [w.id, w]));

  async function scanNow() {
    setError("");
    try {
      await api("/api/radar", { method: "POST" });
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function setStatus(item: RadarItem, status: RadarItem["status"]) {
    setData({ ...data!, items: data!.items.map((r) => (r.id === item.id ? { ...r, status } : r)) });
    await api(`/api/radar/${item.id}`, { method: "PATCH", json: { status } }).catch(() => reload());
  }

  const visible = sortRadar(
    items.filter((r) => {
      if (r.status === "dismissed") return false;
      if (filter === "saved") return r.status === "saved";
      if (filter === "suggested") return !r.watchId;
      if (filter !== "all") return r.watchId === filter;
      return true;
    }),
  );
  const groups = (["soon", "later", "tba", "recent"] as RadarGroup[])
    .map((g) => ({ g, items: visible.filter((r) => groupOf(r) === g) }))
    .filter((x) => x.items.length);

  const hoursSince = scan.lastScanAt ? hoursAgo(scan.lastScanAt) : Infinity;
  const savedCount = items.filter((r) => r.status === "saved").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl md:text-5xl">Radar</h1>
          <p className="mt-1 max-w-xl text-muted">
            Drops, restocks, collabs and sales coming up from the stores and pieces you&apos;re watching, plus a few
            your stylist thinks you&apos;d want to know about.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <button className="btn" onClick={scanNow} disabled={scan.status === "working"}>
            {scan.status === "working" ? "Scanning…" : "Scan now"}
          </button>
          <span className={`text-xs ${hoursSince > 24 ? "text-accent" : "text-muted"}`}>
            {scan.lastScanAt
              ? `Last scanned ${hoursSince < 1 ? "just now" : hoursSince < 48 ? `${Math.round(hoursSince)}h ago` : `${Math.round(hoursSince / 24)} days ago`}`
              : "Never scanned"}
          </span>
        </div>
      </div>

      {error && <p className="text-sm text-accent">{error}</p>}
      {scan.status === "error" && <p className="card p-4 text-sm text-accent">Last scan didn&apos;t finish: {scan.error}</p>}
      {scan.status === "working" && (
        <section className="card space-y-3 p-5">
          <div className="flex items-center gap-3">
            <span className="size-3 animate-ping rounded-full bg-accent" />
            <p className="font-medium">Checking release calendars and news…</p>
          </div>
          <ul className="space-y-1.5 text-sm text-muted">
            {scan.progress.slice(-6).map((l, i) => (
              <li key={i} className="truncate">
                {l}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Watchlist watchlist={watchlist} profile={profile} onChange={reload} />

      {items.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <button className="chip" data-on={filter === "all"} onClick={() => setFilter("all")}>
            Everything
          </button>
          <button className="chip" data-on={filter === "saved"} onClick={() => setFilter("saved")}>
            ★ Saved {savedCount || ""}
          </button>
          {watchlist
            .filter((w) => items.some((r) => r.watchId === w.id && r.status !== "dismissed"))
            .map((w) => (
              <button key={w.id} className="chip" data-on={filter === w.id} onClick={() => setFilter(w.id)}>
                {w.name}
              </button>
            ))}
          {items.some((r) => !r.watchId && r.status !== "dismissed") && (
            <button className="chip" data-on={filter === "suggested"} onClick={() => setFilter("suggested")}>
              Suggested
            </button>
          )}
        </div>
      )}

      {groups.map(({ g, items: list }) => (
        <section key={g} className="space-y-3">
          <h2 className="font-display text-3xl">{GROUP_LABELS[g]}</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {list.map((r) => (
              <RadarCard
                key={r.id}
                item={r}
                watch={r.watchId ? watchById.get(r.watchId) : undefined}
                onStatus={(s) => setStatus(r, s)}
              />
            ))}
          </div>
        </section>
      ))}

      {!groups.length && scan.status !== "working" && (
        <p className="card p-6 text-center text-muted">
          {items.length
            ? "Nothing here with this filter."
            : watchlist.length
              ? "Tap “Scan now” to see what's coming up."
              : "Add a few stores or pieces to watch, then tap “Scan now”. Even with an empty watchlist, your stylist will suggest things based on your taste."}
        </p>
      )}
    </div>
  );
}

function Watchlist({
  watchlist,
  profile,
  onChange,
}: {
  watchlist: WatchEntry[];
  profile: Profile | null;
  onChange: () => void;
}) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<WatchEntry["kind"]>("store");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const watched = new Set(watchlist.map((w) => w.name.toLowerCase()));
  const suggestions = (profile?.favoriteStores ?? "")
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter((s) => s && !watched.has(s.toLowerCase()))
    .slice(0, 8);

  async function add(entry: { name: string; kind: WatchEntry["kind"]; notes?: string }) {
    setError("");
    try {
      await api("/api/watchlist", { method: "POST", json: entry });
      onChange();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  return (
    <section className="card space-y-4 p-5">
      <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">Watching</h2>
      {watchlist.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {watchlist.map((w) => (
            <span key={w.id} className="inline-flex items-center gap-1.5 rounded-full border border-line py-1 pl-3 pr-1.5 text-sm">
              <span className="text-[10px] uppercase tracking-wider text-muted">{w.kind === "store" ? "Store" : "Item"}</span>
              {w.name}
              {w.notes && <span className="text-xs text-muted">({w.notes})</span>}
              <button
                className="grid size-6 place-items-center rounded-full text-muted hover:bg-line"
                aria-label={`Stop watching ${w.name}`}
                onClick={async () => {
                  await api(`/api/watchlist/${w.id}`, { method: "DELETE" });
                  onChange();
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <form
        className="grid gap-2 sm:grid-cols-[auto_1fr_1fr_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          if (await add({ name, kind, notes })) {
            setName("");
            setNotes("");
          }
        }}
      >
        <div className="flex gap-1">
          {(["store", "item"] as const).map((k) => (
            <button type="button" key={k} className="chip" data-on={kind === k} onClick={() => setKind(k)}>
              {k === "store" ? "Store / brand" : "Item"}
            </button>
          ))}
        </div>
        <input
          className="input"
          placeholder={kind === "store" ? "e.g. Kith, Aimé Leon Dore, COS" : "e.g. Salomon XT-6, New Balance 990v6"}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input"
          placeholder="Notes (optional): colors, size, collabs only…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button className="btn" disabled={!name.trim()}>
          Watch
        </button>
      </form>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">From your profile:</span>
          {suggestions.map((s) => (
            <button key={s} className="chip" onClick={() => add({ name: s, kind: "store" })}>
              + {s}
            </button>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-accent">{error}</p>}
    </section>
  );
}
