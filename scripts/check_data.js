#!/usr/bin/env node
/* Validate the Free Alternative Atlas dataset: counts, ids and referential integrity. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const file = path.join(__dirname, '..', 'src', 'data.js');
const src = fs.readFileSync(file, 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src + "\n;this.__data = {CATEGORIES, SOURCES, PRODUCTS, ALTERNATIVES, FEATURED_PATHS, COLLECTIONS};", ctx, {timeout: 10000});
const {CATEGORIES, SOURCES, PRODUCTS, ALTERNATIVES, FEATURED_PATHS, COLLECTIONS} = ctx.__data;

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
check(COLLECTIONS.length === 5, 'curated collections total 5 (got ' + COLLECTIONS.length + ')');
check(PRODUCTS.filter((p) => p.openSource === 'yes').length === 145, 'open-source products total 145');
check(unique(CATEGORIES.map((c) => c.id)), 'category ids are unique');
check(unique(SOURCES.map((s) => s.id)), 'source ids are unique');
check(unique(PRODUCTS.map((p) => p.id)), 'product ids are unique');
check(unique(PRODUCTS.map((p) => p.slug)), 'product slugs are unique');
check(unique(ALTERNATIVES.map((a) => a.id)), 'alternative ids are unique');

const pids = new Set(PRODUCTS.map((p) => p.id));
const cids = new Set(CATEGORIES.map((c) => c.id));
const sids = new Set(SOURCES.map((s) => s.id));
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

console.log('products=' + PRODUCTS.length + ' alternatives=' + ALTERNATIVES.length + ' sources=' + SOURCES.length);
console.log('ERRORS: ' + errors.length);
process.exit(errors.length ? 1 : 0);
