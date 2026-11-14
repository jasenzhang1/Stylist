import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { analyzeInspo, analyzeWardrobeItem, planWeek, writeStyleDna } from "./ai";
import { read, update } from "./db";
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
