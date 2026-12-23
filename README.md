# Stylist

A personal stylist website.

| Page | What it does |
|---|---|
| Outfits | A drawn outfit for any season, occasion and temperature, with accessories. Builds outfits from your own closet. Ask-a-stylist chat that can look at a photo. |
| Closet | Photograph clothes, add a hint, and Claude identifies the item, brand and fabric. Says whether the brand is confirmed, likely or a guess. Wear log and closet audit. |
| Radar | What people are wearing, what's next, upcoming drops. Follow any brand or item and check for news with live web search. |
| Lessons | A research agent adds one brand history lesson every other morning, with a quiz question, a log, and a request line. |
| Color | Warm or cool, 12-season palette, on-screen draping, and a color wheel that checks your closet. |
| Skin | Korean-clinic-style zone check, scores over time, morning and evening routine. |
| Hair | Try 13 cuts and 8 hair colors on your selfie. Each cut is scored on you, in a vacuum, and against current trends. |

## Running it
The full version is published as a Claude artifact, which provides the AI, web search and storage with no API key.
Opening `site/index.html` directly also works, but without AI, and it saves only in that browser.

## Privacy
Selfies are never saved. Closet photos and written results are saved to your own account.

## Ideas for later
- Photo-real haircut previews (needs an outside image-generation service and its API key)
- Outfit calendar and packing lists
- Local weather filled in automatically
- Price and restock alerts on a schedule
