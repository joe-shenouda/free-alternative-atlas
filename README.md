# Free Alternative Atlas

Find a better replacement. Keep what matters. A decision-support atlas for finding free, open-source, offline and lower-cost alternatives to familiar software and online services — with evidence, trade-offs and migration notes.

**Project page:** [www.shenouda.nl/free-alternative-atlas](https://www.shenouda.nl/free-alternative-atlas/)  
**Live demo:** [www.shenouda.nl/atlas](https://www.shenouda.nl/atlas/)

[![CI](https://github.com/joe-shenouda/free-alternative-atlas/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/joe-shenouda/free-alternative-atlas/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/Live%20demo-online-2ea44f?style=flat-square)](https://www.shenouda.nl/atlas/)

![Free Alternative Atlas hero with search and dataset statistics](screenshot.png)

## Snapshot

| Metric | Value |
| --- | --- |
| Verified products | 204 |
| Software categories | 16 |
| Alternative relationships | 417 |
| Open-source options | 145 |
| Public sources | 148 |
| Featured high-confidence paths | 30 |
| Curated collections | 5 |

## Features

- **Explore**: hero search, suggestion chips, 16 category cards, 30 featured paths, best-of lists and the full filterable atlas (category, pricing, platform, open-source status, offline support, self-hosting, migration effort and evidence freshness).
- **Atlas Match scoring**: feature overlap, platform fit, pricing fit, migration effort and evidence confidence, with sorting by best match, most recently verified, lowest cost, most feature coverage, easiest migration or alphabetically.
- **Product view**: why it matches, what it does not replace, limitations, trade-offs, migration difficulty, evidence sources and confidence, with deep links via `#product/<slug>`.
- **Side-by-side comparison** tray for up to four products, designed not to rely on colour alone.
- **Subscription savings calculator**: monthly or annual spend, user count, replacement cost and six currencies (USD, EUR, GBP, JPY, CAD, AUD), with annual and three-year estimates.
- **Saved collections and notes** in `localStorage` under key `faa:v1`; clear-storage control; dataset export as CSV or JSON; print view.
- **Methodology**: public sources only, honest labels, evidence per claim, transparent scoring, no claim of being exhaustive, no accounts and no servers.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/index.template.html` | Page shell with `@@STYLES@@` and `@@SCRIPT@@` placeholders |
| `src/styles.css` | Stylesheet inlined by the build |
| `src/data.js` | `CATEGORIES`, `SOURCES`, `PRODUCTS`, `ALTERNATIVES`, `FEATURED_PATHS` and `COLLECTIONS` |
| `src/app.js` | Search, filters, scoring, compare tray, savings calculator, modal, storage and exports |
| `scripts/build.py` | Assembles `index.html` from `src/` |
| `scripts/check.py` | Build comparison, HTML checks and runs `scripts/check_data.js` |
| `scripts/check_data.js` | Node test for dataset counts and referential integrity |

## Build and test

```bash
python scripts/build.py          # writes index.html
python scripts/check.py          # build + HTML checks + node scripts/check_data.js
node --check src/app.js && node --check src/data.js
```

GitHub Actions runs the syntax checks and `scripts/check.py` on every push and pull request.

## Data and provenance

- `SOURCES` lists 148 public sources (official pages, pricing pages, licence and documentation files) with title, URL, type and claim ids.
- `PRODUCTS` holds 204 entries with vendor, category, pricing model, price text/value, platforms, import/export formats, capabilities, limitations, privacy status, licence, lastVerified (YYYY-MM-DD), confidence and `sourceIds`.
- `ALTERNATIVES` holds 417 relationships with overlap, bestFor, tradeoffs, migration notes, cost difference and `sourceIds`; `FEATURED_PATHS` holds 30 high-confidence paths.
- Pricing and product details change; verify with the vendor before relying on them. Product names and trademarks belong to their owners.

## License

MIT for the application code (see [LICENSE](LICENSE)); the dataset compiles public product and licence information with links to its sources. Built by [Joseph Shenouda](https://www.shenouda.nl/).
