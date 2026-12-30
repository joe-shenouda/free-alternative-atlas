# Free Alternative Atlas

Find a better replacement. Keep what matters. A decision-support atlas for finding free, open-source, offline and lower-cost alternatives to familiar software and online services, with evidence, trade-offs and migration notes.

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
| Public sources | 217 |
| Featured high-confidence paths | 30 |
| Curated collections | 10 |
| Sourced buying guides | 5 |
| Verification snapshot | 2026-12-30 (claim dates: 83 products and 92 alternatives recent, others baseline 2026-09-15) |
| Link check, 30 Dec 2026 | 624 URLs: 585 OK, 33 blocked, 6 unverified, 0 dead |

## Features

- **Explore**: hero search, suggestion chips, 16 category cards, 30 featured paths, best-of lists, 10 curated collections and 5 sourced buying guides, plus the full filterable atlas (category, pricing, platform, open-source status, offline support, self-hosting, migration effort and evidence freshness).
- **Curated collections**: 10 starter sets covering open-source all-stars, privacy, creative work, small business, students, remote teams, open studio, self-hosted development, private mobile tools and home servers. Every product chip opens its profile.
- **Sourced buying guides**: 5 migration guides built only from existing curated alternatives, migration notes and official sources. Every step cites resolving source ids and links back to the products it summarises.
- **Atlas Match scoring**: feature overlap, platform fit, pricing fit, migration effort and evidence confidence, with sorting by best match, most recently verified, lowest cost, most feature coverage, easiest migration or alphabetically.
- **Product view**: why it matches, what it does not replace, limitations, trade-offs, migration difficulty, evidence sources and confidence, with deep links via `#product/<slug>`. Incoming switches show the existing alternatives that point to this product, including their migration notes, tradeoffs, best-for and cost difference. The evidence panel shows lastVerified (claim check), linksChecked and linkStatus separately, plus the verification batch id.
- **Side-by-side comparison** tray for up to four products, designed not to rely on colour alone.
- **Subscription savings calculator**: monthly or annual spend, user count, replacement cost and six currencies (USD, EUR, GBP, JPY, CAD, AUD), with annual and three-year estimates.
- **Saved collections and notes** in `localStorage` under key `faa:v1`; clear-storage control; dataset export as CSV or JSON; print view. Migration maps 33 legacy product ids (case-insensitive fallback), preserves notes keyed by migrated or unknown ids, keeps unrecognised old saved ids visible instead of dropping them, and round-trips an opaque saved collections bundle from older local data.
- **Methodology**: public sources only, honest labels, evidence per claim, transparent scoring, no claim of being exhaustive, no accounts and no servers.
- **Evidence maintenance**: every product cites at least one product-specific official source; product IDs follow `p-<slug>` with a localStorage alias map for older saved comparisons and notes; a monthly `Link check` workflow checks owned URLs, all 217 sources and product websites/docs. `linksChecked` and `linkStatus` are stored separately from `lastVerified`, and `VERIFICATION` records the snapshot date, link-check totals and both verification batches (83/92 recent, 121/325 baseline). The methodology section displays the batches on the page.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/index.template.html` | Page shell with `@@STYLES@@` and `@@SCRIPT@@` placeholders |
| `src/styles.css` | Stylesheet inlined by the build |
| `src/data.js` | `CATEGORIES`, `SOURCES`, `PRODUCTS`, `ALTERNATIVES`, `FEATURED_PATHS`, `COLLECTIONS`, `GUIDES` and `VERIFICATION` |
| `src/app.js` | Search, filters, scoring, compare tray, savings calculator, modal with incoming switches, curated collections, buying guides, storage migration and exports |
| `docs/VERIFICATION-2026-12-30.md` | Year-end snapshot, batch and link-check report |
| `docs/REFRESH-CHECKLIST.md` | Checklist for the next bounded verification and link-check refresh |
| `scripts/build.py` | Assembles `index.html` from `src/` |
| `scripts/check.py` | Build comparison, HTML checks and runs `scripts/check_data.js` |
| `scripts/check_data.js` | Node test for dataset counts and referential integrity |
| `scripts/link_check.py` | Owned, source and product URL checker used by the monthly link-check workflow |

## Build and test

```bash
python scripts/build.py          # writes index.html
python scripts/check.py          # build + HTML checks + node scripts/check_data.js
node --check src/app.js && node --check src/data.js
NODE_BIN=/path/to/node python scripts/link_check.py --output link-report.json   # network check; 404/410/451 fail
```

GitHub Actions runs the syntax checks and `scripts/check.py` on every push and pull request. A monthly `Link check` workflow runs `scripts/link_check.py`; hard 404/410/451 responses fail, while bot blocks, rate limits and timeouts are reported as blocked or unverified.

## Data and provenance

- `SOURCES` lists 217 public sources (official pages, pricing pages, licence and documentation files) with title, URL, type and claim ids. On 30 December 2026, 72 products that previously cited only `libreoffice-site` received their own official product source, 92 non-LibreOffice alternatives were recitated from `libreoffice-site` to the destination product source, and 3 unused sources were removed. Eighty-three products and 92 alternatives were updated in that pass and carry `lastVerified` 2026-12-30; untouched records retain 2026-09-15 until their claims are rechecked.
- `PRODUCTS` holds 204 entries with vendor, category, pricing model, price text/value, platforms, import/export formats, capabilities, limitations, privacy status, licence, lastVerified (YYYY-MM-DD), confidence and `sourceIds`.
- `ALTERNATIVES` holds 417 relationships with overlap, bestFor, tradeoffs, migration notes, cost difference and `sourceIds`; `FEATURED_PATHS` holds 30 high-confidence paths.
- Pricing and product details change; verify with the vendor before relying on them. Product names and trademarks belong to their owners.

## Verification metadata and batches (30 December 2026)

- `VERIFICATION` records `snapshotDate` 2026-12-30, `baselineDate` 2026-09-15, aggregate link-check counts and two disjoint batches that cover every product and alternative. Product and alternative records carry `linksChecked` and `linkStatus` alongside `lastVerified`; linksChecked is never treated as claim verification.
- Batch `2026-12-30-source-upgrade`: 83 products and 92 alternatives with `lastVerified` 2026-12-30. Batch `2026-09-15-baseline`: 121 products and 325 alternatives retaining `lastVerified` 2026-09-15. The batches do not overlap and together cover 204 products and 417 alternatives.
- Link check on 30 December 2026: 624 unique URLs checked, 585 OK, 33 blocked, 6 unverified and 0 dead. Per-record `linkStatus` uses product website/docs URLs for products (191 OK, 11 blocked, 2 unverified) and cited source URLs for alternatives (335 OK, 66 blocked, 16 unverified); shared and owned URLs are reported in the aggregate table in `docs/VERIFICATION-2026-12-30.md`.
- `scripts/check_data.js` fails if the batches stop partitioning records, if lastVerified is blanket-bumped, if guide steps lose their sources or if linksChecked/linkStatus metadata is missing. `docs/REFRESH-CHECKLIST.md` describes the next real refresh without inventing 2027 data.

## License

MIT for the application code (see [LICENSE](LICENSE)); the dataset compiles public product and licence information with links to its sources. Built by [Joseph Shenouda](https://www.shenouda.nl/).
