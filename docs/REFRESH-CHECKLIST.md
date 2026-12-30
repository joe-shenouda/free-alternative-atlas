# Free Alternative Atlas refresh checklist

Use this checklist for the next real refresh. Do not blanket-bump lastVerified and do not invent future product features or prices.

## 1. Link check

1. Run `NODE_BIN=/path/to/node python scripts/link_check.py --output link-report.json`. The script fails on hard dead responses (404, 410, 451); blocked, rate-limited and timed-out URLs are recorded as blocked or unverified.
2. Record the new totals and checked date. Never commit the raw link-report.json if the repository ignores temporary artifacts; store aggregate counts in `VERIFICATION` and mention any changed dead links in a dated verification note.
3. Update each record's `linksChecked` to the new check date and recompute `linkStatus` from its scope (product website and docs for products, cited source URLs for alternatives). Leave `lastVerified` unchanged unless claims were actually re-verified.

## 2. Claim verification batch

1. Pick a bounded batch of products or alternatives whose claims you can verify against public sources today.
2. For each record in the batch, check pricing, licence, offline support and import/export claims against the linked official pages. Add or fix product-specific sources where needed.
3. Set `lastVerified` only on records in the verified batch and add a new batch object to `VERIFICATION.batches` with the date, scope, lastVerified, linksChecked and the complete productIds and alternativeIds lists. Existing batches keep their original scope and ids.
4. Ensure the batches still partition all products and alternatives with no overlaps and no missing ids.

## 3. Collections, guides and editorial

1. Add or revise collections only with resolving product ids; every product needs its own product-specific source.
2. Add buying guides only from existing alternative and product records, keeping every step sourced with resolving sourceIds, productIds and alternativeIds.
3. Re-run `python scripts/build.py`, `node --check src/data.js`, `node --check src/app.js` and `NODE_BIN=/path/to/node python scripts/check.py`.
4. Test the product modal for incoming alternatives and migration notes, the new collection and guide sections, and localStorage migration from an older saved payload containing legacy ids, notes and an opaque collections bundle.

## 4. Publish

1. Update `README.md`, the project page, inventory metadata only where fields changed, and `screenshot.png`.
2. Deploy atomically with a server backup, verify remote SHA-256 and check the live page at desktop and mobile widths through the Cloudflare edge.
3. Write a dated verification note under `docs/` with the new snapshot date, link-check totals and batch contents. Do not relabel December 2026 data as 2027 data.
