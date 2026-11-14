# Stylist

A personal stylist app, built for one person (you).

1. **Teach it your taste.** Upload photos of your clothes (one item per photo) and photos of looks you love. Fill in a short profile: sizes, budget, stores, colors, things you never wear. Claude catalogs each piece and writes your *Style DNA*.
2. **Tell it this week's vibe.** Pick or describe the style you feel like wearing ("cozy layers", "90s vintage", "sharp office") and what's on your calendar.
3. **Get your week.** Your stylist searches the web for current trends and deals, then gives you:
   - **Looks**: outfits built mostly from your own closet, plus new pieces where they help.
   - **Worth buying**: real products in your budget and sizes, with a reason for each, sale prices, and which of your clothes they go with.
4. **Radar.** Watch stores, brands or specific pieces (e.g. *Kith*, *Salomon XT-6 in size 10*). Hit *Scan now* and your stylist checks release calendars, brand pages and fashion news for upcoming drops, restocks, collabs and sales, plus a few it thinks you'd want to know about. Items are sorted into *This week / Coming up / Date TBA / Just happened* with countdowns; save them, dismiss them, or add them to your calendar. Anything happening this week also shows on the home page.
5. **React.** ♥, ✕ or "Bought" on each pick. Next week's picks take these into account.

Works in a desktop browser and on your phone. On your phone, use *Add to Home Screen* to install it like an app.

## Run it

You need Node.js 20+ and a Claude API key.

```bash
npm install
cp .env.example .env.local   # then paste your ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

To use it from your phone on the same Wi-Fi, run `npm run build && npm start -- -H 0.0.0.0`, then open `http://<your-computer's-IP>:3000`.

## How it works

- **Next.js** app (`src/app`), with route handlers under `src/app/api`.
- **Storage**: one JSON file plus an uploads folder in `./data` (gitignored). Back up that folder to keep your closet.
- **Claude** (`src/lib/ai.ts`):
  - Photo tagging uses structured outputs to turn one photo into category, colors, fit, formality and style tags.
  - Style DNA is a short written summary of your taste, refreshed automatically when your photos or profile change.
  - Radar scans use the same research loop: one or two searches per watchlist entry, results published via a `publish_radar` tool, then merged with what's already on your radar (same source page = update, not duplicate).
  - Weekly planning is an agent run with web search and web fetch. It researches trends and live products, then calls a `publish_week` tool with outfits and products. Products must come from pages it actually found. Product photos are pulled from the store page's preview image.
- Long jobs run in the background; the UI polls for progress.

Planning a week takes a few minutes and costs roughly what a few dozen web searches plus one long Claude response cost.

## Where this could go next

- A scheduled weekly plan and daily radar scan, with push notifications for drops happening tomorrow
- Outfit planning from your closet alone (no shopping)
- Price-drop alerts on pieces you ♥
- Pasting a link to a social post as inspiration
