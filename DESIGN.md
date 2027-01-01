# Unheard India: design system

A mixed layout: a bold brand hero, a ticker, a bento grid of regions, a filterable story rail, a language band and a contribute panel. Built from scratch. Reference sites gave colour and mood only.

## Palette (tokens in `styles.css` `:root`)
| Token | Value | Role |
| --- | --- | --- |
| `--cream` | `#FFF3DE` | page ground |
| `--paper` | `#FFFBF2` | cards and sheets |
| `--ink` | `#1E1535` | text, outlines, hard shadows |
| `--indigo` | `#3A2FD6` | language band, primary hover |
| `--sindoor` | `#C81E55` | primary action, vermilion |
| `--saffron` / `--marigold` | `#FF8A1F` / `#FFC21A` | tiles, sun, accents |
| `--teal` | `#00A99D` | tiles, Kannur card |
| `--magenta` | `#A8207A` | Kutch card, tile |
| `--mehndi` | `#3E7A2C` | Leh card, tile |

## Type
- Display: Bricolage Grotesque 800, tight tracking.
- Body: Inter.
- Scripts: Noto Sans Devanagari, used for the ticker, the brand line and the script cloud.

## Shape language
- Circles: logo mark, hero photo, sun disc, step numbers, card glyphs, script cloud, round controls.
- Pills: buttons, chips, filter tags, reader tags.
- Arches: the top tile.
- Hard offset shadows (`0 5px 0` in ink or a deeper tone): buttons and cards. These replace soft blur shadows.

## Sections
1. Header: sticky, with a circle logo, four links and one action.
2. Hero: headline and two actions, with a circular photo, a sun disc and orbiting place labels.
3. Ticker: region names in Devanagari and regional scripts. It pauses on hover and focus.
4. Regions: six tiles in a bento grid. Each opens a field note.
5. Field notes: theme chips and a horizontal rail. Cards with photos or script glyphs.
6. Languages: a script cloud on indigo.
7. Contribute: three steps and a form. The form prepares a note locally and sends nothing.

## Rules held
- No invented metrics, testimonials, or logo walls.
- No eyebrow labels above headings. No decorative status dots. No arrow characters in labels (inline SVG instead).
- No `transition: all`. Transitions are limited to colour, transform and box-shadow.
- `overflow-x: clip` on `html` and `body`. `:focus-visible` on every control.
- Reduced motion turns off the ticker and the hover transforms.
