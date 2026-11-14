"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import RadarCard from "@/components/RadarCard";
import { api, imgSrc, money } from "@/lib/client";
import { groupOf, sortRadar } from "@/lib/radar";
import { usePoll } from "@/lib/usePoll";
import type { FeedbackValue, InspoItem, Product, Profile, RadarItem, WardrobeItem, Week, WeekRequest } from "@/lib/types";

type WeekSummary = Pick<Week, "id" | "createdAt" | "request" | "status"> & { theme?: string };

const VIBES = [
  "Clean minimal",
  "Quiet luxury",
  "Cozy layers",
  "Streetwear",
  "Preppy",
  "Off-duty model",
  "90s vintage",
  "Workwear / utility",
  "Date night",
  "Sharp office",
  "Outdoorsy / gorpcore",
  "Bold color",
];

export default function WeekPage() {
  const [weekId, setWeekId] = useState("latest");
  const { data: week, reload, setData } = usePoll<Week | null>(
    `/api/weeks/${weekId}`,
    (w) => w?.status === "working",
    3000,
  );
  const [weeks, setWeeks] = useState<WeekSummary[]>([]);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [inspo, setInspo] = useState<InspoItem[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [planning, setPlanning] = useState(false);
  const [radar, setRadar] = useState<RadarItem[]>([]);

  useEffect(() => {
    api<WeekSummary[]>("/api/weeks").then(setWeeks, () => {});
  }, [week?.status]);
  useEffect(() => {
    api<WardrobeItem[]>("/api/wardrobe").then(setWardrobe, () => {});
    api<InspoItem[]>("/api/inspo").then(setInspo, () => {});
    api<Profile>("/api/profile").then(setProfile, () => {});
    api<{ items: RadarItem[] }>("/api/radar").then((d) => setRadar(d.items), () => {});
  }, []);

  if (week === undefined || !profile) return <p className="text-muted">Loading…</p>;

  const setupSteps = [
    { done: !!profile.updatedAt, label: "Tell me about you", sub: "Sizes, budget, stores", href: "/profile" },
    { done: wardrobe.length >= 5, label: "Add your closet", sub: `${wardrobe.length} pieces so far`, href: "/closet" },
    { done: inspo.length >= 3, label: "Add inspiration", sub: `${inspo.length} looks so far`, href: "/inspo" },
  ];
  const setupDone = setupSteps.every((s) => s.done);
  const showForm = planning || !week || (week.status === "error" && weekId === "latest");

  return (
    <div className="space-y-10">
      {!setupDone && (
        <section className="space-y-3">
          <h1 className="font-display text-4xl md:text-5xl">{profile.name ? `Hi ${profile.name}.` : "Welcome."}</h1>
          <p className="max-w-xl text-muted">
            I&apos;m your stylist. Show me your closet and the looks you love, and each week I&apos;ll build outfits
            around the vibe you&apos;re after, plus scout real pieces worth buying.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {setupSteps.map((s, i) => (
              <Link key={s.href} href={s.href} className="card flex items-center gap-3 p-4 transition hover:border-ink">
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full text-sm ${
                    s.done ? "bg-good text-bg" : "border border-line"
                  }`}
                >
                  {s.done ? "✓" : i + 1}
                </span>
                <span>
                  <span className="block text-sm font-medium">{s.label}</span>
                  <span className="block text-xs text-muted">{s.sub}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <RadarStrip items={radar} />

      {showForm ? (
        <PlanForm
          lastError={week?.status === "error" ? week.error : undefined}
          canCancel={planning && !!week}
          onCancel={() => setPlanning(false)}
          onStarted={(w) => {
            setPlanning(false);
            setWeekId("latest");
            setData(w);
          }}
        />
      ) : week ? (
        <>
          <WeekHeader
            week={week}
            weeks={weeks}
            onPick={(id) => setWeekId(id)}
            onNew={() => setPlanning(true)}
          />
          {week.status === "working" && <Working week={week} />}
          {week.status === "error" && (
            <p className="card p-4 text-sm text-accent">This plan didn&apos;t finish: {week.error}</p>
          )}
          {week.status === "ready" && week.result && (
            <WeekView key={week.id} week={week} wardrobe={wardrobe} onFeedback={reload} />
          )}
        </>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ plan form

function PlanForm({
  onStarted,
  lastError,
  canCancel,
  onCancel,
}: {
  onStarted: (w: Week) => void;
  lastError?: string;
  canCancel: boolean;
  onCancel: () => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [req, setReq] = useState<Omit<WeekRequest, "vibe">>({ occasions: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const vibe = [...picked, custom.trim()].filter(Boolean).join(", ");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onStarted(await api<Week>("/api/weeks", { method: "POST", json: { ...req, vibe } }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-6 p-5 md:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">Plan your week</p>
        <h2 className="mt-1 font-display text-3xl md:text-4xl">What do you feel like wearing this week?</h2>
      </div>
      {lastError && <p className="text-sm text-accent">Last attempt didn&apos;t finish: {lastError}</p>}
      <div className="flex flex-wrap gap-2">
        {VIBES.map((v) => (
          <button
            type="button"
            key={v}
            className="chip"
            data-on={picked.includes(v)}
            onClick={() => setPicked(picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v])}
          >
            {v}
          </button>
        ))}
      </div>
      <div>
        <label className="label">Or describe it</label>
        <input
          className="input"
          placeholder="e.g. French girl in autumn, lots of knitwear and loafers"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_10rem]">
        <div>
          <label className="label">What&apos;s on this week?</label>
          <textarea
            className="input min-h-20"
            placeholder="e.g. 3 office days, a friend's birthday dinner Friday, farmers market Sunday"
            value={req.occasions}
            onChange={(e) => setReq({ ...req, occasions: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Anything else?</label>
          <textarea
            className="input min-h-20"
            placeholder="e.g. it'll be rainy, I really want a new jacket"
            value={req.notes}
            onChange={(e) => setReq({ ...req, notes: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Max per item</label>
          <input
            className="input"
            type="number"
            inputMode="numeric"
            placeholder="Profile default"
            value={req.budgetMax ?? ""}
            onChange={(e) => setReq({ ...req, budgetMax: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn" disabled={!vibe || busy}>
          {busy ? "Starting…" : "Style my week"}
        </button>
        {canCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <span className="text-xs text-muted">Takes a few minutes: your stylist searches the web for live trends and deals.</span>
      </div>
      {error && <p className="text-sm text-accent">{error}</p>}
    </form>
  );
}

// ------------------------------------------------------------------ header + progress

function WeekHeader({
  week,
  weeks,
  onPick,
  onNew,
}: {
  week: Week;
  weeks: WeekSummary[];
  onPick: (id: string) => void;
  onNew: () => void;
}) {
  const date = new Date(week.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric" });
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">Week of {date}</p>
        <div className="flex items-center gap-2">
          {weeks.length > 1 && (
            <select
              className="btn-ghost bg-transparent"
              value={week.id}
              onChange={(e) => onPick(e.target.value)}
              aria-label="Past weeks"
            >
              {weeks.map((w) => (
                <option key={w.id} value={w.id}>
                  {new Date(w.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })} ·{" "}
                  {w.theme ?? w.request.vibe}
                </option>
              ))}
            </select>
          )}
          {week.status !== "working" && (
            <button className="btn" onClick={onNew}>
              New week
            </button>
          )}
        </div>
      </div>
      <h1 className="font-display text-5xl leading-[1.05] md:text-7xl">{week.result?.theme ?? week.request.vibe}</h1>
      {week.result && <p className="max-w-2xl text-lg leading-relaxed">{week.result.summary}</p>}
      {week.result?.trendNotes.length ? (
        <div className="flex flex-wrap gap-2">
          {week.result.trendNotes.map((t) => (
            <span key={t} className="rounded-full bg-accent-soft px-3 py-1 text-xs">
              {t}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Working({ week }: { week: Week }) {
  const recent = week.progress.slice(-8);
  return (
    <section className="card space-y-4 p-5">
      <div className="flex items-center gap-3">
        <span className="size-3 animate-ping rounded-full bg-accent" />
        <p className="font-medium">Your stylist is out shopping…</p>
      </div>
      <ul className="space-y-1.5 text-sm text-muted">
        {recent.map((l, i) => (
          <li key={i} className="truncate">
            {l}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ------------------------------------------------------------------ results

function WeekView({ week, wardrobe, onFeedback }: { week: Week; wardrobe: WardrobeItem[]; onFeedback: () => void }) {
  const result = week.result!;
  const byId = new Map(wardrobe.map((w) => [w.id, w]));
  const productById = new Map(result.products.map((p) => [p.id, p]));
  const [hideNope, setHideNope] = useState(true);
  const [feedback, setFeedback] = useState(week.feedback);

  async function react(p: Product, v: FeedbackValue) {
    const value = feedback[p.id] === v ? null : v;
    setFeedback((f) => {
      const next = { ...f };
      if (value) next[p.id] = value;
      else delete next[p.id];
      return next;
    });
    await api(`/api/weeks/${week.id}`, { method: "PATCH", json: { productId: p.id, value } }).catch(() => {});
    onFeedback();
  }

  const products = result.products.filter((p) => !(hideNope && feedback[p.id] === "nope"));
  const hidden = result.products.length - products.length;

  return (
    <>
      <section className="space-y-4">
        <h2 className="font-display text-3xl">The looks</h2>
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-3">
          {result.outfits.map((o, i) => {
            const owned = o.ownedItemIds.map((id) => byId.get(id)).filter((x): x is WardrobeItem => !!x);
            const fresh = o.productIds.map((id) => productById.get(id)).filter((x): x is Product => !!x);
            return (
              <article key={i} className="card w-[85%] shrink-0 snap-center space-y-3 p-4 md:w-auto">
                <div className="grid grid-cols-3 gap-1.5">
                  {owned.map((w) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={w.id}
                      src={imgSrc(w.image)}
                      alt={w.analysis?.name ?? ""}
                      title={w.analysis?.name}
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  ))}
                  {fresh.map((p) => (
                    <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="relative" title={p.name}>
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt={p.name} className="aspect-square w-full rounded-lg object-cover" />
                      ) : (
                        <span className="grid aspect-square w-full place-items-center rounded-lg bg-accent-soft p-1 text-center text-[10px] leading-tight">
                          {p.name}
                        </span>
                      )}
                      <span className="absolute left-1 top-1 rounded-full bg-accent px-1.5 text-[9px] font-semibold uppercase text-bg">
                        new
                      </span>
                    </a>
                  ))}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted">{o.occasion}</p>
                  <h3 className="font-display text-2xl leading-tight">{o.title}</h3>
                </div>
                <p className="text-sm leading-relaxed">{o.description}</p>
                {o.stylingTip && <p className="border-l-2 border-accent pl-3 text-sm italic text-muted">{o.stylingTip}</p>}
              </article>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-3xl">Worth buying</h2>
            <p className="text-sm text-muted">Tap ♥ or ✕ so your stylist learns. It all feeds into next week.</p>
          </div>
          {hidden > 0 && (
            <button className="text-sm text-muted underline" onClick={() => setHideNope(!hideNope)}>
              {hideNope ? `Show ${hidden} hidden` : "Hide passed"}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} p={p} value={feedback[p.id]} onReact={(v) => react(p, v)} byId={byId} />
          ))}
        </div>
      </section>
    </>
  );
}

function ProductCard({
  p,
  value,
  onReact,
  byId,
}: {
  p: Product;
  value?: FeedbackValue;
  onReact: (v: FeedbackValue) => void;
  byId: Map<string, WardrobeItem>;
}) {
  const [imgOk, setImgOk] = useState(true);
  const onSale = p.originalPrice != null && p.price != null && p.originalPrice > p.price;
  const pairs = p.pairsWith.map((id) => byId.get(id)).filter((x): x is WardrobeItem => !!x);
  return (
    <article className={`card flex flex-col overflow-hidden ${value === "nope" ? "opacity-50" : ""}`}>
      <a href={p.url} target="_blank" rel="noreferrer" className="relative block aspect-[4/5] bg-line/40">
        {p.imageUrl && imgOk ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.imageUrl}
            alt={p.name}
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
            onError={() => setImgOk(false)}
          />
        ) : (
          <span className="grid h-full place-items-center p-6 text-center font-display text-2xl text-muted">{p.name}</span>
        )}
        {onSale && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-bg">
            Sale
          </span>
        )}
        {value === "bought" && (
          <span className="absolute right-3 top-3 rounded-full bg-good px-2.5 py-1 text-xs font-semibold text-bg">
            Bought
          </span>
        )}
      </a>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted">{p.brand}</p>
            <h3 className="font-medium leading-snug">{p.name}</h3>
          </div>
          <div className="text-right">
            <p className={`font-medium ${onSale ? "text-accent" : ""}`}>{money(p.price, p.currency)}</p>
            {onSale && <p className="text-xs text-muted line-through">{money(p.originalPrice, p.currency)}</p>}
          </div>
        </div>
        <p className="text-sm leading-relaxed">{p.why}</p>
        {p.trendNote && <p className="text-xs text-muted">↗ {p.trendNote}</p>}
        {pairs.length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted">Goes with</span>
            {pairs.slice(0, 5).map((w) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={w.id}
                src={imgSrc(w.image)}
                alt={w.analysis?.name ?? ""}
                title={w.analysis?.name}
                className="size-8 rounded-md object-cover"
              />
            ))}
          </div>
        )}
        <div className="mt-auto flex items-center gap-2 pt-2">
          <a href={p.url} target="_blank" rel="noreferrer" className="btn min-w-0 flex-1 py-2" title={`Shop at ${p.store}`}>
            <span className="truncate">Shop at {p.store}</span>
          </a>
          <button
            className="btn-ghost size-10 p-0"
            data-on={value === "love"}
            style={value === "love" ? { background: "var(--accent)", color: "var(--bg)", borderColor: "var(--accent)" } : undefined}
            onClick={() => onReact("love")}
            aria-label="Love it"
            title="Love it"
          >
            ♥
          </button>
          <button
            className="btn-ghost size-10 p-0"
            style={value === "nope" ? { background: "var(--ink)", color: "var(--bg)" } : undefined}
            onClick={() => onReact("nope")}
            aria-label="Not for me"
            title="Not for me"
          >
            ✕
          </button>
          <button
            className="btn-ghost h-10 px-3 text-xs"
            style={value === "bought" ? { background: "var(--good)", color: "var(--bg)", borderColor: "var(--good)" } : undefined}
            onClick={() => onReact("bought")}
            title="I bought this"
          >
            Bought
          </button>
        </div>
      </div>
    </article>
  );
}

// ------------------------------------------------------------------ radar strip

function RadarStrip({ items }: { items: RadarItem[] }) {
  const soon = sortRadar(items.filter((r) => r.status !== "dismissed" && groupOf(r) === "soon")).slice(0, 3);
  if (!soon.length) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <h2 className="font-display text-3xl">On your radar this week</h2>
        <Link href="/radar" className="text-sm text-muted underline">
          See all
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {soon.map((r) => (
          <RadarCard key={r.id} item={r} compact />
        ))}
      </div>
    </section>
  );
}
