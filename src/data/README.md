# InkPress Puzzle Studio Data Banks

All puzzle content lives separately under `src/data/` so themes, vocabulary, and vector shapes can be refreshed or expanded at any time without changing application code.

## Directory Layout

- `crosswords/en/*.json` — English themed crossword banks (adults 30+).
- `crosswords/fa/*.json` — Persian themed crossword banks (adults 30+).
- `dot-to-dot/kids.json` — Clean vector shapes for ages 4–5 (12–28 dots).
- `dot-to-dot/adults.json` — Detailed vector shapes for ages 30+ (70–150 dots).

## Crossword Bank Schema

```json
{
  "id": "theme-slug",
  "nameEn": "English Theme Name",
  "nameFa": "نام تم فارسی",
  "entries": [
    {
      "word": "COMPASS",
      "clue": "Magnetic instrument that points north",
      "difficulty": "easy"
    }
  ]
}
```

- English `word`: 3–11 uppercase `A–Z` letters, no spaces.
- Persian `word`: 3–9 pure Persian letters, no spaces or ZWNJ (engine automatically normalizes `آ/أ/إ → ا`, `ي/ئ → ی`, `ك → ک`, `ة → ه`).
- `clue`: clear, engaging, concise (ideally `<= 65` characters) for Large Print legibility.
- `difficulty`: `"easy" | "medium" | "hard"`.

## Dot-to-Dot Shape Schema

```json
{
  "id": "shape-id",
  "ageGroup": "kids",
  "titleEn": "Star",
  "titleFa": "ستاره",
  "categoryEn": "Space",
  "categoryFa": "فضا",
  "defaultDots": 10,
  "viewBox": [0, 0, 1000, 1000],
  "dotPaths": ["M ... L ... Z"],
  "hintPaths": ["M ..."],
  "coloringPaths": ["M ..."]
}
```

- `dotPaths`: clean SVG paths using `M, L, H, V, C, Q, Z` kept within `[80..920]` coordinates.
- `hintPaths`: light static interior details shown on the front dot-to-dot sheet.
- `coloringPaths`: crisp full interior line-art added on top of `dotPaths` for the back coloring page.
