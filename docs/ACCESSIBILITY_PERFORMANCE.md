# Accessibility & Performance

## Accessibility
- All text/background token pairings in both light paper (`#FAF7F1`) and dark slate (`#151311`) themes were verified numerically via `contrast-check.py` (4.5:1+ normal text, most >6:1).
- Native `<dialog>` modal on the India map handles focus trap, `Esc` dismissal, and backdrop scroll containment.
- Keyboard-navigable controls, skip link, semantic landmarks, single `<h1>` per route, instant `:focus-visible` outlines, 44px minimum touch targets, `prefers-reduced-motion` opt-in animations.
- Tabular accessible equivalents for both the India map and `/insights` charts.

## Performance
- All 8 editorial WebP plates compressed to 1.5 MB total (hero plate 236 KB, eager loading with `fetchPriority="high"`).
- Simplified 36-State/UT India GeoJSON is 69 KB.
- Server Components by default; client JavaScript limited strictly to interactive islands.
- Lighthouse scores are intentionally NOT claimed until measured against a live deployed build.
