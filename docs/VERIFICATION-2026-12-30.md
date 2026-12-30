# Verification and link-check report: 30 December 2026

The Free Alternative Atlas separates claim verification from link checking. This report records the 30 December 2026 year-end verification snapshot, its batches and the link check of every owned, source and product URL.

## Snapshot metadata

| Field | Value |
| --- | --- |
| Snapshot date | 2026-12-30 |
| Baseline claim verification date | 2026-09-15 |
| Link check date | 2026-12-30 |
| Products | 204 |
| Alternatives | 417 |
| Sources | 217 |
| Curated collections | 10 |
| Sourced buying guides | 5 |

## Verification batches

| Batch | Date | lastVerified | linksChecked | Products | Alternatives | Scope |
| --- | --- | --- | --- | ---: | ---: | --- |
| 2026-12-30-source-upgrade | 2026-12-30 | 2026-12-30 | 2026-12-30 | 83 | 92 | Products whose only evidence was the shared LibreOffice source, their new official product sources, recitated non-LibreOffice alternatives and the full URL recheck. |
| 2026-09-15-baseline | 2026-09-15 | 2026-09-15 | 2026-12-30 | 121 | 325 | Records whose claims were not re-verified in the year-end pass; they keep the baseline claim date until a future batch rechecks them. |

The two batches partition all 204 products and 417 alternatives. Every record carries linksChecked 2026-12-30 and a linkStatus, while lastVerified stays 2026-09-15 for untouched records. The 30 December link check did not blanket-bump lastVerified.

## Link check results

Report source: local link check run of 624 unique URLs, 30 December 2026. Hard dead responses (404, 410, 451) fail the check; bot protection, rate limits and timeouts are recorded as blocked or unverified, never dead.

| Kind | OK | Blocked | Unverified | Dead | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Owned | 17 | 0 | 0 | 0 | 17 |
| Sources | 203 | 12 | 2 | 0 | 217 |
| Product URLs (websites and docs) | 365 | 21 | 4 | 0 | 390 |
| Total | 585 | 33 | 6 | 0 | 624 |

Per-record linkStatus is derived at record scope:
- Products: worst state across the product website and docs URLs (191 OK, 11 blocked, 2 unverified).
- Alternatives: worst state across the cited source URLs (335 OK, 66 blocked, 16 unverified).
- Shared source URLs such as the OSI licence page and owned URLs remain reported in the aggregate table above, so a blocked shared source is visible without marking every product that cites it as blocked on its own website.

## Collections and buying guides

- Collections: 10 curated starter sets (5 existing plus Remote Team Stack, Open Creative Studio, Self-Hosted Developer Stack, Private Mobile Toolkit and Home Server Essentials). Every product id resolves.
- Buying guides: 5 sourced guides covering Microsoft 365 to free office suites, Notion and Evernote to open notes, Adobe creative tools, self-hosted file sync and team chat, and 1Password to open password managers. Every guide step cites resolving source ids and links back to the product and alternative records it summarises.
- Product modal: incoming alternatives now show the source product, overlap, best-for, tradeoff, migration note and cost difference from the existing alternative records.

## Reproduce

```bash
NODE_BIN=/path/to/node python scripts/link_check.py --output link-report.json
python scripts/build.py
NODE_BIN=/path/to/node python scripts/check.py
node --check src/data.js && node --check src/app.js
```

No 2027 data is claimed. Use docs/REFRESH-CHECKLIST.md for the next real refresh.
