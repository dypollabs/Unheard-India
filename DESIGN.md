# Unheard India — design system

Material: an editorial print folio about everyday India. The references offered colour and texture cues only; the composition, content and motifs are original.

## Palette (tokens in `styles.css`)
| Token | Value | Source of the idea |
| --- | --- | --- |
| `--paper` | `#F4EDE0` | unbleached khadi |
| `--paper-deep` | `#E9DEC9` | folded cotton in shade |
| `--ink` | `#201B16` | tamarind ink |
| `--indigo` | `#1B2A4A` | natural indigo vat |
| `--sindoor` | `#B43E2C` | vermilion pigment |
| `--haldi` | `#C98A2C` | turmeric |
| `--neem` | `#3D5A45` | muted leaf |

No literal colour or font-family appears outside `:root`.

## Type
- Display: Fraunces, with Noto Serif Devanagari fallback for Hindi lines.
- Body: IBM Plex Sans, chosen for its multilingual lineage.
- Hindi: Noto Serif Devanagari.

## Motifs
- A single handloom border (`buti` diamond pattern) separates the hero from the index. It is drawn in inline SVG using the palette tokens, not a decorative tricolor.
- A faint woven grid in the page background, two hairlines at 4px intervals with 2.8% ink opacity.
- Framed photographs with a paper mat and a 8px indigo wash offset, like a contact sheet pasted into a folio.
- Story pages open as a printed reading sheet with a drop cap, one column and a wide margin.

## Rules held
- No invented metrics, testimonials, logo walls or case-study counts.
- No tracked-capital eyebrows, decorative status dots, or middle-dot meta strings.
- No `transition: all`; only `color`, `background-color`, `border-color` transitions.
- `overflow-x: clip` on `html` and `body`; `:focus-visible` on every interactive element.
- All motion has a `prefers-reduced-motion` fallback; all content is present with scripting off.
