# Stylist

## Git rules (set by the owner)
- Always work on `main`. No feature branches, no pull requests.
- Always commit and push everything when a piece of work is done. Don't ask first.

## What this is
A personal stylist website: outfits, closet catalog, trend radar, color, skin and hair.
Plain HTML/CSS/JS in `site/`, with no build step. It is published as a Claude artifact, which
supplies the AI (`sample`), storage (`db`), photo uploads (`assets`) and viewer id (`user`).
Opened from disk it still works, but saves to localStorage and has no AI.

- `js/data.js` looks, accessories, color seasons, haircuts, starter trends (dated, sourced)
- `js/figure.js` drawn outfit and garment icons
- `js/hair.js` drawn head and haircut overlays
- `js/core.js` storage, AI calls, shared helpers
- `js/app.js` the six pages

## Rules for the code
- Selfies are never stored. Only the written results are. Closet photos are stored.
- Never put personal details in a web-search prompt; only brand, item and trend names.
- Everything from Claude, the web or storage goes through `esc()` before it reaches HTML.
- Keep ids and storage keys stable: saved closets must keep loading.
- Say what is measured, what is Claude's opinion and what is a source's claim.

## Brand lessons
A scheduled task ("Stylist: brand lesson") runs every other morning, Los Angeles time. It writes one
document to the artifact's shared `lessons` collection and a copy to `lessons/<id>.json` in this repo.
Requests from the page sit in the shared `lessonqueue` collection. Shape: see `lessons/README.md`.
