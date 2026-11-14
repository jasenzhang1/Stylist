import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { loadImage } from "./db";
import type { DB, InspoAnalysis, ItemAnalysis, Profile, RadarType, WeekRequest, WeekResult } from "./types";

// All Claude calls live here.
//   - analyzeWardrobeItem / analyzeInspo: one image in, structured tags out
//   - writeStyleDna: a short written summary of the client's taste
//   - scanRadar: an agentic run with web search for upcoming drops on the watchlist
//   - planWeek: an agentic run with web search that scouts real products and
//     builds this week's outfits, finishing with a `publish_week` tool call

const client = new Anthropic();
const MODEL = process.env.STYLIST_MODEL ?? "claude-opus-5-5";

// Retry on another model server-side if a request is ever declined.
const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
  fallbacks: "default" as const,
};

function checkStop(msg: { stop_reason: string | null }) {
  if (msg.stop_reason === "refusal") throw new Error("Claude declined this request.");
}

async function imageBlock(name: string): Promise<Anthropic.Beta.BetaImageBlockParam> {
  const { data, mediaType } = await loadImage(name);
  return {
    type: "image",
    source: {
      type: "base64",
      media_type: mediaType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
      data: data.toString("base64"),
    },
  };
}

// ---------------------------------------------------------------- tagging

const ItemSchema = z.object({
  name: z.string().describe('Short, specific name, e.g. "Cream cable-knit crewneck sweater"'),
  category: z.enum(["top", "bottom", "dress", "outerwear", "shoes", "bag", "accessory", "other"]),
  subcategory: z.string().describe('e.g. "sweater", "wide-leg jeans", "loafers"'),
  colors: z.array(z.string()),
  pattern: z.string(),
  material: z.string().describe("Best guess"),
  fit: z.string().describe('e.g. "oversized", "slim", "relaxed"'),
  formality: z.enum(["casual", "smart casual", "business", "formal", "athletic"]),
  seasons: z.array(z.enum(["spring", "summer", "fall", "winter"])),
  styleTags: z.array(z.string()).describe('Aesthetic tags, e.g. "minimalist", "preppy", "streetwear"'),
  notes: z.string().describe("Anything a stylist should know: condition, brand if visible, standout details"),
});

const InspoSchema = z.object({
  vibe: z.string().describe("One or two sentences naming the overall look"),
  styleTags: z.array(z.string()),
  keyPieces: z.array(z.string()).describe("The individual garments and accessories that make the look"),
  colors: z.array(z.string()),
  silhouettes: z.array(z.string()),
  notes: z.string().describe("Styling details worth copying: proportions, layering, tucks, rolls"),
});

export async function analyzeWardrobeItem(image: string): Promise<ItemAnalysis> {
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: betaZodOutputFormat(ItemSchema) },
    ...FALLBACK,
    messages: [
      {
        role: "user",
        content: [
          await imageBlock(image),
          {
            type: "text",
            text: "This is one item from my wardrobe. Catalog it the way a personal stylist would.",
          },
        ],
      },
    ],
  });
  checkStop(res);
  if (!res.parsed_output) throw new Error("Couldn't read that photo. Try a clearer shot of a single item.");
  return res.parsed_output;
}

export async function analyzeInspo(image: string): Promise<InspoAnalysis> {
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: betaZodOutputFormat(InspoSchema) },
    ...FALLBACK,
    messages: [
      {
        role: "user",
        content: [
          await imageBlock(image),
          {
            type: "text",
            text: "This is a look I'm inspired by. Break down the style the way a personal stylist would.",
          },
        ],
      },
    ],
  });
  checkStop(res);
  if (!res.parsed_output) throw new Error("Couldn't read that photo.");
  return res.parsed_output;
}

// ---------------------------------------------------------------- context

function profileText(p: Profile): string {
  const line = (k: string, v: string | undefined) => (v && v.trim() ? `- ${k}: ${v.trim()}\n` : "");
  return (
    line("Name", p.name) +
    line("Shops", p.shopsFor === "both" ? "menswear and womenswear" : p.shopsFor) +
    line(
      "Sizes",
      Object.entries(p.sizes)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k} ${v}`)
        .join(", "),
    ) +
    line("Fit notes", p.fitNotes) +
    line("Budget per item", `$${p.budget.min}–$${p.budget.max}`) +
    line("Price tiers", p.priceTiers.join(", ")) +
    line("Favorite stores", p.favoriteStores) +
    line("Stores to avoid", p.avoidStores) +
    line("Colors they love", p.colorsLove) +
    line("Colors to avoid", p.colorsAvoid) +
    line("Location / climate", p.location) +
    line("Lifestyle", p.lifestyle) +
    line("Own words for their style", p.styleWords) +
    line("Never wears", p.noGos)
  );
}

function wardrobeText(db: DB): string {
  const items = db.wardrobe.filter((w) => w.analysis);
  if (!items.length) return "(No wardrobe items uploaded yet.)";
  return items
    .map((w) => {
      const a = w.analysis!;
      return `[${w.id}] ${a.name} — ${a.category}/${a.subcategory}; colors: ${a.colors.join(", ")}; ${a.pattern}; ${a.material}; fit: ${a.fit}; ${a.formality}; seasons: ${a.seasons.join(", ")}; tags: ${a.styleTags.join(", ")}${a.notes ? `; notes: ${a.notes}` : ""}`;
    })
    .join("\n");
}

function inspoText(db: DB): string {
  const items = db.inspo.filter((i) => i.analysis);
  if (!items.length) return "(No inspiration photos uploaded yet.)";
  return items
    .map((i, n) => {
      const a = i.analysis!;
      return `Look ${n + 1}: ${a.vibe} Pieces: ${a.keyPieces.join(", ")}. Colors: ${a.colors.join(", ")}. Tags: ${a.styleTags.join(", ")}.`;
    })
    .join("\n");
}

function feedbackText(db: DB): string {
  const lines: string[] = [];
  for (const week of db.weeks) {
    for (const [pid, v] of Object.entries(week.feedback)) {
      const p = week.result?.products.find((x) => x.id === pid);
      if (p) lines.push(`- ${v.toUpperCase()}: ${p.brand} ${p.name} (${p.category}, ${p.price ? "$" + p.price : "price n/a"})`);
    }
  }
  return lines.length ? lines.slice(-60).join("\n") : "(No reactions yet.)";
}

// ---------------------------------------------------------------- style DNA

export async function writeStyleDna(db: DB): Promise<string> {
  const inspoImages = await Promise.all(
    db.inspo.filter((i) => i.status === "ready").slice(-6).map((i) => imageBlock(i.image)),
  );
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: "medium" },
    ...FALLBACK,
    system:
      "You are an experienced personal stylist. Write in second person, warm and specific, no fluff. Plain text, no markdown headings.",
    messages: [
      {
        role: "user",
        content: [
          ...inspoImages,
          {
            type: "text",
            text: `Here is everything I know about this client.

Profile:
${profileText(db.profile)}
Inspiration looks they saved (images above, newest last):
${inspoText(db)}

Their wardrobe:
${wardrobeText(db)}

Their reactions to past recommendations:
${feedbackText(db)}

Write their "Style DNA" in about 120–180 words: the core aesthetic, signature colors and silhouettes, what their closet already does well, and the 3–5 biggest gaps between their closet and the look they want. End with one line starting "Shop for:" listing the gaps as short phrases.`,
          },
        ],
      },
    ],
  });
  checkStop(res);
  return res.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

// ---------------------------------------------------------------- weekly plan

const ProductInput = z.object({
  ref: z.string().describe('Your short id for this product, e.g. "p1"'),
  name: z.string(),
  brand: z.string(),
  store: z.string(),
  url: z.string().describe("The product page URL exactly as found. Never invent or guess a URL."),
  price: z.number().nullable().describe("Current price in the listed currency, null if unknown"),
  originalPrice: z.number().nullable().describe("Pre-sale price if it is on sale, else null"),
  currency: z.string().describe('e.g. "USD"'),
  category: z.string(),
  imageUrl: z.string().nullable().describe("Direct product image URL if you saw one, else null"),
  why: z.string().describe("One or two sentences: why this suits the client and this week's vibe"),
  pairsWith: z.array(z.string()).describe("Wardrobe item ids (the bracketed ids) this works with"),
  trendNote: z.string().describe("Which current trend or signal this connects to, or empty string"),
});

const PublishInput = z.object({
  theme: z.string().describe("A short, evocative name for this week's look"),
  summary: z.string().describe("2–3 sentences from you, the stylist, introducing the week"),
  trendNotes: z.array(z.string()).describe("3–5 current trend signals you found that shaped the picks"),
  products: z.array(ProductInput).describe("6–12 real products to consider buying"),
  outfits: z
    .array(
      z.object({
        title: z.string(),
        occasion: z.string(),
        description: z.string(),
        ownedItemIds: z.array(z.string()).describe("Wardrobe item ids used in this outfit"),
        productRefs: z.array(z.string()).describe("refs of new products used in this outfit (can be empty)"),
        stylingTip: z.string(),
      }),
    )
    .describe("4–6 outfits for the week"),
});

const publishTool: Anthropic.Beta.BetaTool = {
  name: "publish_week",
  description:
    "Publish the client's style plan for this week. Call this exactly once, at the end, after your research is done.",
  input_schema: z.toJSONSchema(PublishInput) as Anthropic.Beta.BetaTool.InputSchema,
};

const PLANNER_SYSTEM = `You are a personal stylist and shopper for one client. Each week the client tells you the style they feel like wearing, and you build their week around it.

Your job this run:
1. Research current trends that fit the requested vibe (fashion press, street style coverage, what's being talked about on social media right now), and current deals and new arrivals at stores in the client's price range and preferred stores. Respect their stores-to-avoid list and their no-gos.
2. Find real, currently available products that fill gaps in their wardrobe for this vibe. Favor pieces that work with many things they already own. Mix in sale items where they're good picks.
3. Build outfits for the week: lean on what they already own, and add new pieces where they make the look.
4. Call publish_week with the result.

Rules for products:
- Only include products you actually found on a store page or listing during this run, with the URL as you found it. Never invent URLs, prices or products.
- Keep prices inside the client's budget unless a piece is clearly worth a stretch, and say so in "why".
- Match the client's sizes and the departments they shop.
- Use their reactions to past picks: more like what they loved and bought, less like what they rejected.
- Wardrobe ids in pairsWith and ownedItemIds must be the bracketed ids from the wardrobe list.

Be efficient with searches: aim for roughly 8–15 searches, fetch product pages when you need to confirm price or availability.`;

export interface PlanCallbacks {
  progress: (line: string) => void;
}

export async function planWeek(db: DB, req: WeekRequest, cb: PlanCallbacks): Promise<WeekResult> {
  const p = db.profile;
  const inspoImages = await Promise.all(
    db.inspo.filter((i) => i.status === "ready").slice(-6).map((i) => imageBlock(i.image)),
  );
  const today = new Date().toISOString().slice(0, 10);

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: [
        ...inspoImages,
        {
          type: "text",
          text: `Today is ${today}.

## Client profile
${profileText(p)}
## Style DNA
${p.styleDna || "(not written yet)"}

## Inspiration looks (images above)
${inspoText(db)}

## Wardrobe
${wardrobeText(db)}

## Reactions to past picks
${feedbackText(db)}

## This week
- Vibe they want: ${req.vibe}
- What's on this week: ${req.occasions || "(nothing specific)"}
- Notes: ${req.notes || "(none)"}
${req.budgetMax ? `- Max per item this week: $${req.budgetMax}\n` : ""}
Plan my week.`,
        },
      ],
    },
  ];

  const data = await runResearchAgent({
    system: PLANNER_SYSTEM,
    messages,
    publish: { tool: publishTool, schema: PublishInput },
    searches: 20,
    progress: cb.progress,
  });
  return toResult(data, db);
}

/**
 * Agent loop shared by weekly planning and the radar: Claude researches with
 * web search / web fetch, then hands back its result by calling `publish.tool`,
 * whose input is validated against `publish.schema`.
 */
async function runResearchAgent<T>(opts: {
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  publish: { tool: Anthropic.Beta.BetaTool; schema: z.ZodType<T> };
  searches: number;
  progress: (line: string) => void;
}): Promise<T> {
  const { messages, publish } = opts;
  const tools: Anthropic.Beta.BetaToolUnion[] = [
    { type: "web_search_20260209", name: "web_search", max_uses: opts.searches },
    { type: "web_fetch_20260209", name: "web_fetch", max_uses: 15 },
    publish.tool,
  ];

  let nudged = false;
  for (let turn = 0; turn < 12; turn++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      thinking: { type: "adaptive" },
      output_config: { effort: "high" },
      ...FALLBACK,
      system: opts.system,
      tools,
      messages,
    });
    stream.on("contentBlock", (block) => {
      if (block.type === "server_tool_use") {
        const input = block.input as { query?: string; url?: string };
        if (block.name === "web_search" && input.query) opts.progress(`Searching: ${input.query}`);
        if (block.name === "web_fetch" && input.url) opts.progress(`Reading: ${input.url}`);
      }
    });
    const msg = await stream.finalMessage();
    checkStop(msg);
    messages.push({ role: "assistant", content: msg.content });

    if (msg.stop_reason === "pause_turn") continue;
    if (msg.stop_reason === "max_tokens") throw new Error("Claude ran out of room. Try again.");

    const call = msg.content.find(
      (b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use" && b.name === publish.tool.name,
    );
    if (!call) {
      if (nudged) throw new Error("Claude finished without publishing a result. Try again.");
      nudged = true;
      messages.push({ role: "user", content: `Please call ${publish.tool.name} now with your result.` });
      continue;
    }

    const parsed = publish.schema.safeParse(call.input);
    if (!parsed.success) {
      opts.progress("Tidying up the results…");
      messages.push({
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: call.id,
            is_error: true,
            content: `Invalid input: ${parsed.error.message}. Call ${publish.tool.name} again with corrected input.`,
          },
        ],
      });
      continue;
    }
    return parsed.data;
  }
  throw new Error("Claude took too many steps. Try again.");
}

function toResult(input: z.infer<typeof PublishInput>, db: DB): WeekResult {
  const owned = new Set(db.wardrobe.map((w) => w.id));
  const refToId = new Map<string, string>();
  const products = input.products
    .filter((p) => /^https?:\/\//.test(p.url))
    .map((p, i) => {
      const id = `p${i + 1}-${Math.random().toString(36).slice(2, 7)}`;
      refToId.set(p.ref, id);
      return {
        id,
        name: p.name,
        brand: p.brand,
        store: p.store,
        url: p.url,
        price: p.price,
        originalPrice: p.originalPrice,
        currency: p.currency || "USD",
        category: p.category,
        imageUrl: p.imageUrl && /^https?:\/\//.test(p.imageUrl) ? p.imageUrl : null,
        why: p.why,
        pairsWith: p.pairsWith.filter((x) => owned.has(x)),
        trendNote: p.trendNote,
      };
    });
  return {
    theme: input.theme,
    summary: input.summary,
    trendNotes: input.trendNotes,
    products,
    outfits: input.outfits.map((o) => ({
      title: o.title,
      occasion: o.occasion,
      description: o.description,
      stylingTip: o.stylingTip,
      ownedItemIds: o.ownedItemIds.filter((x) => owned.has(x)),
      productIds: o.productRefs.map((r) => refToId.get(r)).filter((x): x is string => !!x),
    })),
  };
}

// ---------------------------------------------------------------- radar

const RADAR_TYPES = ["drop", "restock", "collab", "sale", "release", "event"] as const satisfies readonly RadarType[];

const RadarInput = z.object({
  items: z
    .array(
      z.object({
        title: z.string().describe('Specific, e.g. "Salomon XT-6 in Vanilla Ice restock"'),
        brand: z.string(),
        type: z.enum(RADAR_TYPES),
        date: z.string().nullable().describe("YYYY-MM-DD if a specific date is known, else null"),
        time: z.string().describe('Release time with timezone if known, e.g. "10am ET", else ""'),
        dateText: z.string().describe('The timing as reported, e.g. "Nov 21", "late November", "Black Friday weekend"'),
        url: z.string().describe("Source page URL exactly as found: the store's drop page, a release calendar or a news article"),
        summary: z.string().describe("1–2 sentences: what is happening, where and how to get it"),
        why: z.string().describe("1 sentence: why this client in particular should care"),
        price: z.string().describe('Retail price or discount if known, e.g. "$190", "30% off sitewide", else ""'),
        watchId: z.string().nullable().describe("The watchlist id this relates to, or null if it's your own suggestion"),
        imageUrl: z.string().nullable(),
      }),
    )
    .describe("Upcoming and very recent items, most time-sensitive first"),
});

export type RadarFinding = z.infer<typeof RadarInput>["items"][number];

const radarTool: Anthropic.Beta.BetaTool = {
  name: "publish_radar",
  description: "Publish what you found for the client's radar. Call this exactly once, at the end of your research.",
  input_schema: z.toJSONSchema(RadarInput) as Anthropic.Beta.BetaTool.InputSchema,
};

const RADAR_SYSTEM = `You are a personal stylist keeping one client ahead of time-sensitive fashion news: product drops, restocks, collaborations, new releases, sales and sample sales, and launch events.

Your job this run:
1. For every entry on the client's watchlist, search for anything upcoming or that happened in the last few days: release calendars, the brand's own news or launch pages, raffle and drop announcements, restock alerts, sale announcements, credible fashion and sneaker news.
2. Add a few items of your own (watchId null) that clearly fit their Style DNA, budget and the stores they like, if you find good ones. Keep these to about a third of the list at most.
3. Call publish_radar with the results.

Rules:
- Only report things you found evidence for during this run, with the URL you found it at. Never invent dates, prices or releases.
- Prefer exact dates. If only a rough window is known, set date to null and describe it in dateText.
- Skip anything that ended more than 3 days ago. Skip rumors unless they come from a credible source, and say so in the summary.
- If something on "Already on the radar" has changed (new date, price, sold out), report it again with the same URL and the new facts.
- Be specific about how to get it: online at a set time, raffle, in store only, app exclusive.
- Respect stores to avoid and things they never wear.

Be efficient: roughly 2 searches per watchlist entry, plus a few for your own suggestions.`;

export async function scanRadar(db: DB, progress: (line: string) => void): Promise<RadarFinding[]> {
  const today = new Date().toISOString().slice(0, 10);
  const watch = db.watchlist.length
    ? db.watchlist
        .map((w) => `[${w.id}] ${w.kind === "store" ? "Store/brand" : "Item"}: ${w.name}${w.notes ? ` (${w.notes})` : ""}`)
        .join("\n")
    : "(empty: suggest things based on their taste and favorite stores)";
  const known = db.radar
    .filter((r) => r.status !== "dismissed" && (!r.date || r.date >= today))
    .map((r) => `- ${r.title} (${r.date ?? r.dateText}) ${r.url}`)
    .join("\n");
  const dismissed = db.radar
    .filter((r) => r.status === "dismissed")
    .slice(-30)
    .map((r) => `- ${r.title}`)
    .join("\n");

  const findings = await runResearchAgent({
    system: RADAR_SYSTEM,
    messages: [
      {
        role: "user",
        content: `Today is ${today}.

## Client profile
${profileText(db.profile)}
## Style DNA
${db.profile.styleDna || "(not written yet)"}

## Watchlist
${watch}

## Already on the radar
${known || "(nothing yet)"}

## Not interested (they dismissed these)
${dismissed || "(none)"}

What should be on my radar?`,
      },
    ],
    publish: { tool: radarTool, schema: RadarInput },
    searches: Math.min(30, 6 + db.watchlist.length * 2),
    progress,
  });

  const ids = new Set(db.watchlist.map((w) => w.id));
  return findings.items
    .filter((i) => /^https?:\/\//.test(i.url))
    .map((i) => ({
      ...i,
      date: i.date && /^\d{4}-\d{2}-\d{2}$/.test(i.date) ? i.date : null,
      watchId: i.watchId && ids.has(i.watchId) ? i.watchId : null,
      imageUrl: i.imageUrl && /^https?:\/\//.test(i.imageUrl) ? i.imageUrl : null,
    }));
}
