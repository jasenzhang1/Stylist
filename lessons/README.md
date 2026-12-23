# Brand lesson log

One JSON file per lesson, named `<YYYY-MM-DD>-<brand-slug>.json`, same content as the page's `lessons` collection.

```json
{"brand":"", "date":"YYYY-MM-DD", "founded":"year or 'about year'", "place":"city", "founder":"name(s)",
 "hook":"one surprising, true sentence",
 "story":["three short paragraphs, about 180 words in total"],
 "timeline":[{"year":"1980","what":"short"}],
 "signatures":[{"name":"piece","cat":"Tops|Knitwear|Outerwear|Bottoms|Dresses|Shoes|Accessories","hex":"#rrggbb","why":"one sentence"}],
 "takeaway":"why it matters, one or two sentences", "wear":"how to wear it now", "price":"sourced range or empty",
 "similar":["brand"],
 "quiz":{"q":"","options":["","",""],"answer":0,"why":""},
 "caveat":"where sources disagree, or empty",
 "sources":[{"title":"publication","url":"https://"}]}
```
