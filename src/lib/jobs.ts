import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { analyzeInspo, analyzeWardrobeItem, planWeek, scanRadar, writeStyleDna } from "./ai";
import { newId, read, update } from "./db";
import { findProductImage } from "./og";
import type { WeekRequest } from "./types";

// Long-running work runs in the background inside the server process; the UI
// polls the database for status. Good enough for a single-user app.

function errMsg(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError)
    return "Your Claude API key is missing or invalid. Add ANTHROPIC_API_KEY to .env.local and restart.";
  if (e instanceof Anthropic.RateLimitError) return "Claude is rate-limited right now. Try again in a minute.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach Claude. Check your internet connection.";
  if (e instanceof Anthropic.APIError) return `Claude API error (${e.status}). Try again.`;
  return e instanceof Error ? e.message : String(e);
}

export function startWardrobeAnalysis(id: string, image: string) {
  void (async () => {
    try {
      const analysis = await analyzeWardrobeItem(image);
      await update((db) => {
        const item = db.wardrobe.find((w) => w.id === id);
        if (item) Object.assign(item, { status: "ready", analysis, error: undefined });
      });
    } catch (e) {
      console.error("wardrobe analysis failed", e);
      await update((db) => {
        const item = db.wardrobe.find((w) => w.id === id);
        if (item) Object.assign(item, { status: "error", error: errMsg(e) });
      });
    }
  })();
}

export function startInspoAnalysis(id: string, image: string) {
  void (async () => {
    try {
      const analysis = await analyzeInspo(image);
      await update((db) => {
        const item = db.inspo.find((w) => w.id === id);
        if (item) Object.assign(item, { status: "ready", analysis, error: undefined });
      });
    } catch (e) {
      console.error("inspo analysis failed", e);
      await update((db) => {
        const item = db.inspo.find((w) => w.id === id);
        if (item) Object.assign(item, { status: "error", error: errMsg(e) });
      });
    }
  })();
}

export async function refreshStyleDna() {
  const db = await read();
  const dna = await writeStyleDna(db);
  await update((d) => {
    d.profile.styleDna = dna;
    d.profile.styleDnaAt = new Date().toISOString();
  });
  return dna;
}

function dnaIsStale(db: Awaited<ReturnType<typeof read>>) {
  const at = db.profile.styleDnaAt;
  if (!at) return true;
  const latest = [db.profile.updatedAt, ...db.wardrobe.map((w) => w.createdAt), ...db.inspo.map((i) => i.createdAt)]
    .filter(Boolean)
    .sort()
    .pop();
  return !!latest && latest > at;
}

export function startWeek(weekId: string, req: WeekRequest) {
  const log = (line: string) =>
    update((db) => {
      db.weeks.find((w) => w.id === weekId)?.progress.push(line);
    });

  void (async () => {
    try {
      let db = await read();
      if (dnaIsStale(db) && (db.inspo.length || db.wardrobe.length)) {
        await log("Updating your Style DNA…");
        await refreshStyleDna();
        db = await read();
      }
      await log("Scouting trends and deals…");
      const result = await planWeek(db, req, { progress: (l) => void log(l) });

      await log("Grabbing product photos…");
      await Promise.all(
        result.products.map(async (p) => {
          if (!p.imageUrl) p.imageUrl = await findProductImage(p.url);
        }),
      );
      await update((d) => {
        const w = d.weeks.find((x) => x.id === weekId);
        if (w) Object.assign(w, { status: "ready", result });
      });
    } catch (e) {
      console.error("week planning failed", e);
      await update((d) => {
        const w = d.weeks.find((x) => x.id === weekId);
        if (w) Object.assign(w, { status: "error", error: errMsg(e) });
      });
    }
  })();
}

// ---------------------------------------------------------------- radar

const radarKey = (r: { url: string; title: string; brand: string }) =>
  r.url.replace(/[?#].*$/, "").replace(/\/$/, "").toLowerCase() + "|" + `${r.brand} ${r.title}`.toLowerCase().replace(/\W+/g, " ").trim();
const urlKey = (u: string) => u.replace(/[?#].*$/, "").replace(/\/$/, "").toLowerCase();

export function startRadarScan() {
  const log = (line: string) => update((db) => void db.radarScan.progress.push(line));

  void (async () => {
    try {
      let db = await read();
      if (dnaIsStale(db) && (db.inspo.length || db.wardrobe.length)) {
        await log("Updating your Style DNA…");
        await refreshStyleDna();
        db = await read();
      }
      await log("Checking release calendars and news…");
      const findings = await scanRadar(db, (l) => void log(l));

      await log("Grabbing photos…");
      await Promise.all(
        findings.map(async (f) => {
          if (!f.imageUrl) f.imageUrl = await findProductImage(f.url);
        }),
      );

      const now = new Date().toISOString();
      await update((d) => {
        for (const f of findings) {
          // Same source page (or same brand + title) = an update to an existing item.
          const existing =
            d.radar.find((r) => urlKey(r.url) === urlKey(f.url) && radarKey(r) === radarKey(f)) ??
            d.radar.find((r) => urlKey(r.url) === urlKey(f.url) && r.brand.toLowerCase() === f.brand.toLowerCase());
          if (existing) {
            Object.assign(existing, { ...f, imageUrl: f.imageUrl ?? existing.imageUrl, updatedAt: now });
          } else {
            d.radar.push({ ...f, id: newId(), foundAt: now, updatedAt: now, status: "new" });
          }
        }
        // Keep the file small: forget dismissed or long-past items after 60 days.
        const cutoff = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
        d.radar = d.radar.filter((r) => r.status === "saved" || (r.date ?? r.updatedAt.slice(0, 10)) >= cutoff);
        Object.assign(d.radarScan, { status: "idle", error: undefined, lastScanAt: now });
      });
    } catch (e) {
      console.error("radar scan failed", e);
      await update((d) => Object.assign(d.radarScan, { status: "error", error: errMsg(e) }));
    }
  })();
}
