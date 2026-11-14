import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { emptyProfile, type DB } from "./types";

// A tiny JSON-file database. This is a single-user app, so one file plus an
// uploads folder is all we need. Writes are serialized through a promise chain.

export const DATA_DIR = process.env.STYLIST_DATA_DIR
  ? path.resolve(/*turbopackIgnore: true*/ process.env.STYLIST_DATA_DIR)
  : path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "db.json");

type State = { db: DB | null; chain: Promise<unknown> };
const g = globalThis as unknown as { __stylistDb?: State };
const state: State = (g.__stylistDb ??= { db: null, chain: Promise.resolve() });

async function load(): Promise<DB> {
  if (state.db) return state.db;
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  try {
    const raw = JSON.parse(await fs.readFile(DB_FILE, "utf8")) as Partial<DB>;
    state.db = {
      profile: { ...emptyProfile, ...raw.profile, sizes: { ...emptyProfile.sizes, ...raw.profile?.sizes } },
      wardrobe: raw.wardrobe ?? [],
      inspo: raw.inspo ?? [],
      weeks: raw.weeks ?? [],
      watchlist: raw.watchlist ?? [],
      radar: raw.radar ?? [],
      radarScan: raw.radarScan ?? { status: "idle", progress: [] },
    };
    // Background jobs don't survive a server restart; mark them as interrupted.
    for (const it of [...state.db.wardrobe, ...state.db.inspo]) {
      if (it.status === "analyzing") Object.assign(it, { status: "error", error: "Interrupted — tap retry." });
    }
    for (const w of state.db.weeks) {
      if (w.status === "working") Object.assign(w, { status: "error", error: "Interrupted — try again." });
    }
    if (state.db.radarScan.status === "working")
      Object.assign(state.db.radarScan, { status: "error", error: "Interrupted — scan again." });
  } catch {
    state.db = {
      profile: { ...emptyProfile },
      wardrobe: [],
      inspo: [],
      weeks: [],
      watchlist: [],
      radar: [],
      radarScan: { status: "idle", progress: [] },
    };
  }
  return state.db;
}

export async function read(): Promise<DB> {
  await state.chain;
  return structuredClone(await load());
}

/** Apply a mutation and persist it. Returns whatever the mutator returns. */
export function update<T>(fn: (db: DB) => T): Promise<T> {
  const run = state.chain.then(async () => {
    const db = await load();
    const out = fn(db);
    const tmp = DB_FILE + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(db, null, 2));
    await fs.rename(tmp, DB_FILE);
    return out;
  });
  state.chain = run.catch(() => undefined);
  return run;
}

export const newId = () => randomUUID().slice(0, 8);

/** Save a data: URL image to the uploads folder; returns the filename. */
export async function saveImage(dataUrl: string): Promise<string> {
  const m = /^data:image\/(jpeg|png|webp|gif);base64,(.+)$/.exec(dataUrl);
  if (!m) throw new Error("Expected a JPEG, PNG, WebP or GIF image");
  const ext = m[1] === "jpeg" ? "jpg" : m[1];
  const name = `${randomUUID()}.${ext}`;
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, name), Buffer.from(m[2], "base64"));
  return name;
}

export async function loadImage(name: string): Promise<{ data: Buffer; mediaType: string }> {
  if (!/^[\w-]+\.(jpg|png|webp|gif)$/.test(name)) throw new Error("bad image name");
  const data = await fs.readFile(path.join(UPLOADS_DIR, name));
  const ext = name.split(".").pop()!;
  const mediaType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  return { data, mediaType };
}

export async function deleteImage(name: string) {
  if (!/^[\w-]+\.(jpg|png|webp|gif)$/.test(name)) return;
  await fs.rm(path.join(UPLOADS_DIR, name), { force: true });
}
