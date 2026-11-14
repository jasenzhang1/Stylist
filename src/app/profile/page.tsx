"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { Fit, Profile } from "@/lib/types";

const TIERS = ["budget", "mid-range", "premium", "luxury", "secondhand"];

export default function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);
  const [saved, setSaved] = useState("");
  const [dnaBusy, setDnaBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Profile>("/api/profile").then(setP, (e) => setError(e.message));
  }, []);

  if (!p) return <p className="text-muted">{error || "Loading…"}</p>;

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setP({ ...p, [k]: v });
    setSaved("");
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      setP(await api<Profile>("/api/profile", { method: "PUT", json: p }));
      setSaved("Saved");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function refreshDna() {
    setDnaBusy(true);
    setError("");
    try {
      const { styleDna } = await api<{ styleDna: string }>("/api/style-dna", { method: "POST" });
      setP((cur) => (cur ? { ...cur, styleDna, styleDnaAt: new Date().toISOString() } : cur));
    } catch (err) {
      setError((err as Error).message);
    }
    setDnaBusy(false);
  }

  const text = (k: keyof Profile, label: string, placeholder = "", area = false) => (
    <div>
      <label className="label">{label}</label>
      {area ? (
        <textarea
          className="input min-h-20"
          placeholder={placeholder}
          value={p[k] as string}
          onChange={(e) => set(k, e.target.value as never)}
        />
      ) : (
        <input
          className="input"
          placeholder={placeholder}
          value={p[k] as string}
          onChange={(e) => set(k, e.target.value as never)}
        />
      )}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <form onSubmit={save} className="space-y-8">
        <div>
          <h1 className="font-display text-4xl md:text-5xl">About you</h1>
          <p className="mt-1 text-muted">The basics photos can&apos;t tell your stylist. Change these any time.</p>
        </div>

        <Section title="You">
          {text("name", "Name", "What should I call you?")}
          <div>
            <label className="label">I shop</label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["womenswear", "Womenswear"],
                  ["menswear", "Menswear"],
                  ["both", "Both"],
                ] as [Fit, string][]
              ).map(([v, l]) => (
                <button type="button" key={v} className="chip" data-on={p.shopsFor === v} onClick={() => set("shopsFor", v)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          {text("location", "Where you live", "City, for weather and seasons")}
        </Section>

        <Section title="Sizes & fit">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["top", "bottom", "dress", "shoe"] as const).map((k) => (
              <div key={k}>
                <label className="label capitalize">{k}</label>
                <input
                  className="input"
                  placeholder={{ top: "M", bottom: "30 / 8", dress: "6", shoe: "9 US" }[k]}
                  value={p.sizes[k]}
                  onChange={(e) => set("sizes", { ...p.sizes, [k]: e.target.value })}
                />
              </div>
            ))}
          </div>
          {text("fitNotes", "Fit notes", "e.g. tall, long torso, prefer relaxed fits, hate tight waistbands", true)}
        </Section>

        <Section title="Budget & stores">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Min per item ($)</label>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min={0}
                value={p.budget.min}
                onChange={(e) => set("budget", { ...p.budget, min: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label">Max per item ($)</label>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min={0}
                value={p.budget.max}
                onChange={(e) => set("budget", { ...p.budget, max: Number(e.target.value) })}
              />
            </div>
          </div>
          <div>
            <label className="label">Where to look</label>
            <div className="flex flex-wrap gap-2">
              {TIERS.map((t) => (
                <button
                  type="button"
                  key={t}
                  className="chip capitalize"
                  data-on={p.priceTiers.includes(t)}
                  onClick={() =>
                    set("priceTiers", p.priceTiers.includes(t) ? p.priceTiers.filter((x) => x !== t) : [...p.priceTiers, t])
                  }
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          {text("favoriteStores", "Favorite stores & brands", "e.g. COS, Uniqlo, Aritzia, Everlane, Depop")}
          {text("avoidStores", "Stores to skip", "Anywhere you won't shop")}
        </Section>

        <Section title="Taste">
          {text("styleWords", "Your style in your own words", "e.g. clean and simple during the week, a bit more fun on weekends", true)}
          {text("colorsLove", "Colors you love", "e.g. navy, cream, olive, chocolate brown")}
          {text("colorsAvoid", "Colors to avoid", "e.g. neon, orange")}
          {text("noGos", "Never wear", "e.g. skinny jeans, crop tops, logos")}
          {text("lifestyle", "What your weeks look like", "e.g. office 3 days, gym, dinners out, lots of walking", true)}
        </Section>

        <div className="sticky bottom-20 flex items-center gap-3 md:bottom-4">
          <button className="btn shadow-lg" type="submit">
            Save profile
          </button>
          {saved && <span className="text-sm text-good">{saved}</span>}
          {error && <span className="text-sm text-accent">{error}</span>}
        </div>
      </form>

      <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
        <div className="card space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Your Style DNA</h2>
          </div>
          {p.styleDna ? (
            <p className="whitespace-pre-line text-sm leading-relaxed">{p.styleDna}</p>
          ) : (
            <p className="text-sm text-muted">
              Once you&apos;ve added some inspiration and closet photos, your stylist writes up your taste here. It
              updates by itself each time you plan a week.
            </p>
          )}
          <button className="btn-ghost" onClick={refreshDna} disabled={dnaBusy}>
            {dnaBusy ? "Thinking…" : p.styleDna ? "Rewrite it" : "Write it now"}
          </button>
        </div>
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b border-line pb-2 text-xs font-semibold uppercase tracking-[0.15em] text-muted">{title}</h2>
      {children}
    </section>
  );
}

