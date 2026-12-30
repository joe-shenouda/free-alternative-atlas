#!/usr/bin/env node
/* Validate the Free Alternative Atlas dataset: counts, ids, referential integrity, guides and verification metadata. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const file = path.join(__dirname, '..', 'src', 'data.js');
const src = fs.readFileSync(file, 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src + "\n;this.__data = {CATEGORIES, SOURCES, PRODUCTS, ALTERNATIVES, FEATURED_PATHS, COLLECTIONS, GUIDES, VERIFICATION};", ctx, {timeout: 10000});
const {CATEGORIES, SOURCES, PRODUCTS, ALTERNATIVES, FEATURED_PATHS, COLLECTIONS, GUIDES, VERIFICATION} = ctx.__data;

const errors = [];
function check(cond, msg) {
  console.log((cond ? 'PASS ' : 'FAIL ') + msg);
  if (!cond) errors.push(msg);
}
const unique = (arr) => new Set(arr).size === arr.length;

check(CATEGORIES.length === 16, 'categories total 16 (got ' + CATEGORIES.length + ')');
check(SOURCES.length === 217, 'public sources total 217 (got ' + SOURCES.length + ')');
check(PRODUCTS.length === 204, 'products total 204 (got ' + PRODUCTS.length + ')');
check(ALTERNATIVES.length === 417, 'alternative relationships total 417 (got ' + ALTERNATIVES.length + ')');
check(FEATURED_PATHS.length === 30, 'featured paths total 30 (got ' + FEATURED_PATHS.length + ')');
check(COLLECTIONS.length === 10, 'curated collections total 10 (got ' + COLLECTIONS.length + ')');
check(GUIDES.length === 5, 'sourced buying guides total 5 (got ' + GUIDES.length + ')');
check(PRODUCTS.filter((p) => p.openSource === 'yes').length === 145, 'open-source products total 145');
check(unique(CATEGORIES.map((c) => c.id)), 'category ids are unique');
check(unique(SOURCES.map((s) => s.id)), 'source ids are unique');
check(unique(PRODUCTS.map((p) => p.id)), 'product ids are unique');
check(unique(PRODUCTS.map((p) => p.slug)), 'product slugs are unique');
check(unique(ALTERNATIVES.map((a) => a.id)), 'alternative ids are unique');
check(unique(COLLECTIONS.map((c) => c.id)), 'collection ids are unique');
check(unique(GUIDES.map((g) => g.id)), 'guide ids are unique');

const pids = new Set(PRODUCTS.map((p) => p.id));
const cids = new Set(CATEGORIES.map((c) => c.id));
const sids = new Set(SOURCES.map((s) => s.id));
const aids = new Set(ALTERNATIVES.map((a) => a.id));
check(PRODUCTS.every((p) => pids.has(p.id) && p.name && p.summary && p.website && p.website.startsWith('https://')), 'every product has a name, summary and HTTPS website');
check(PRODUCTS.every((p) => cids.has(p.category)), 'every product category resolves');
check(PRODUCTS.every((p) => Array.isArray(p.sourceIds) && p.sourceIds.length > 0), 'every product cites at least one source');
check(PRODUCTS.every((p) => p.sourceIds.every((id) => sids.has(id))), 'every product source id resolves');
check(PRODUCTS.every((p) => p.id === 'p-' + p.slug), 'product ids follow p-<slug>');
check(PRODUCTS.every((p) => p.id === 'p-libreoffice' || p.sourceIds.some((id) => id !== 'libreoffice-site' && id !== 'osi-osd')), 'every product has a product-specific source');
check(ALTERNATIVES.every((a) => !a.sourceIds.includes('libreoffice-site') || a.from === 'p-libreoffice' || a.to === 'p-libreoffice'), 'libreoffice-site is only cited for LibreOffice alternatives');
check(ALTERNATIVES.every((a) => pids.has(a.from) && pids.has(a.to)), 'every alternative links two known products');
check(ALTERNATIVES.every((a) => Array.isArray(a.sourceIds) && a.sourceIds.length > 0 && a.sourceIds.every((id) => sids.has(id))), 'every alternative cites resolving sources');
check(FEATURED_PATHS.every((f) => pids.has(f.from) && pids.has(f.to)), 'every featured path links two known products');
check(COLLECTIONS.every((c) => Array.isArray(c.productIds) && c.productIds.length > 0 && c.productIds.every((id) => pids.has(id))), 'every collection product id resolves');
check(SOURCES.every((s) => s.id && s.title && s.url && s.url.startsWith('https://')), 'every source has a title and HTTPS URL');

// Verification metadata: link checks stay separate from claim verification dates.
const lc = VERIFICATION.linkCheck || {};
check(VERIFICATION.snapshotDate === '2026-12-30' && lc.checked === '2026-12-30', 'verification snapshot and link check are dated 2026-12-30');
check(lc.totalUrls === 624 && lc.ok === 585 && lc.blocked === 33 && lc.unverified === 6 && lc.dead === 0, 'link check totals are 624: 585 ok, 33 blocked, 6 unverified, 0 dead');
check((lc.byKind?.owned?.ok + lc.byKind?.sources?.ok + lc.byKind?.productUrls?.ok) === lc.ok && (lc.byKind?.owned?.blocked + lc.byKind?.sources?.blocked + lc.byKind?.productUrls?.blocked) === lc.blocked, 'link check by-kind totals add up');
check(PRODUCTS.every((p) => p.linksChecked === '2026-12-30' && ['ok', 'blocked', 'unverified'].includes(p.linkStatus)), 'every product carries linksChecked 2026-12-30 and a valid linkStatus');
check(ALTERNATIVES.every((a) => a.linksChecked === '2026-12-30' && ['ok', 'blocked', 'unverified'].includes(a.linkStatus)), 'every alternative carries linksChecked 2026-12-30 and a valid linkStatus');
check(PRODUCTS.filter((p) => p.lastVerified === '2026-12-30').length === 83 && PRODUCTS.filter((p) => p.lastVerified === '2026-09-15').length === 121, 'product lastVerified dates are 83 recent and 121 baseline');
check(ALTERNATIVES.filter((a) => a.lastVerified === '2026-12-30').length === 92 && ALTERNATIVES.filter((a) => a.lastVerified === '2026-09-15').length === 325, 'alternative lastVerified dates are 92 recent and 325 baseline');
check(PRODUCTS.some((p) => p.lastVerified === '2026-09-15') && ALTERNATIVES.some((a) => a.lastVerified === '2026-09-15'), 'lastVerified was not blanket-bumped');
const batches = VERIFICATION.batches || [];
check(batches.length === 2 && unique(batches.map((b) => b.id)), 'two verification batches with unique ids');
let batchOk = true;
const seenP = new Set();
const seenA = new Set();
for (const b of batches) {
  if (!b.id || !b.date || !b.label || !b.scope || !Array.isArray(b.productIds) || !Array.isArray(b.alternativeIds)) batchOk = false;
  for (const id of b.productIds || []) {
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p || seenP.has(id) || p.lastVerified !== b.lastVerified || p.linksChecked !== b.linksChecked) batchOk = false;
    seenP.add(id);
  }
  for (const id of b.alternativeIds || []) {
    const a = ALTERNATIVES.find((x) => x.id === id);
    if (!a || seenA.has(id) || a.lastVerified !== b.lastVerified || a.linksChecked !== b.linksChecked) batchOk = false;
    seenA.add(id);
  }
}
check(batchOk && seenP.size === PRODUCTS.length && seenA.size === ALTERNATIVES.length, 'verification batches partition every product and alternative without changing the wrong dates');

// Buying guides: every step is grounded in resolving products/alternatives/sources.
let guidesOk = true;
for (const g of GUIDES) {
  const steps = Array.isArray(g.steps) ? g.steps : [];
  if (!g.id || !g.title || !g.audience || !g.summary || steps.length < 2) guidesOk = false;
  if (!Array.isArray(g.sourceIds) || g.sourceIds.length === 0 || !g.sourceIds.every((id) => sids.has(id))) guidesOk = false;
  if (!Array.isArray(g.productIds) || !g.productIds.every((id) => pids.has(id))) guidesOk = false;
  if (!Array.isArray(g.alternativeIds) || !g.alternativeIds.every((id) => aids.has(id))) guidesOk = false;
  const stepSources = new Set();
  for (const s of steps) {
    if (!s.title || !s.text) guidesOk = false;
    if (!Array.isArray(s.sourceIds) || s.sourceIds.length === 0 || !s.sourceIds.every((id) => sids.has(id))) guidesOk = false;
    if (!Array.isArray(s.productIds) || !s.productIds.every((id) => pids.has(id))) guidesOk = false;
    if (!Array.isArray(s.alternativeIds) || !s.alternativeIds.every((id) => aids.has(id))) guidesOk = false;
    if ((s.productIds || []).length + (s.alternativeIds || []).length === 0) guidesOk = false;
    for (const id of s.sourceIds || []) stepSources.add(id);
  }
  for (const id of stepSources) if (!g.sourceIds.includes(id)) guidesOk = false;
}
check(guidesOk, 'all five buying guides have sourced, resolving steps and products/alternatives');

console.log('products=' + PRODUCTS.length + ' alternatives=' + ALTERNATIVES.length + ' sources=' + SOURCES.length + ' collections=' + COLLECTIONS.length + ' guides=' + GUIDES.length);
console.log('ERRORS: ' + errors.length);
process.exit(errors.length ? 1 : 0);
