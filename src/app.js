const state = {
  query: '',
  filters: {
    pricing: null,
    openness: null,
    offline: null,
    selfHosted: null,
    platform: null,
    category: null,
    collaboration: null,
    difficulty: null,
    confidence: null,
    recency: null
  },
  sort: 'match',
  compare: [],
  unresolved: [],
  savedCollections: [],
  note: {},
  prefs: { openSource:false, offline:false, privacy:'self_host', category:null }
};

/* === Local storage helpers === */
const STORAGE_KEY = 'faa:v1';
const LEGACY_PRODUCT_IDS = {
  "p-animemode": "p-anime",
  "p-authy-alt": "p-ente-auth",
  "p-blender-eevee": "p-freecad",
  "p-bookstack-text": "p-dokuwiki",
  "p-davinci": "p-davinci-resolve",
  "p-fcpx": "p-final-cut-pro",
  "p-fl": "p-fl-studio",
  "p-fossify": "p-fossify-calculator",
  "p-freecad-text": "p-fritzing",
  "p-freshdesk-alt": "p-osticket",
  "p-gdrive": "p-google-drive",
  "p-gworkspace": "p-google-workspace",
  "p-iRedMail": "p-iredmail",
  "p-invoiceninja": "p-invoice-ninja",
  "p-jetbrains": "p-jetbrains-ides",
  "p-joplin-server": "p-joplin-cloud",
  "p-leeroy": "p-lemonldap",
  "p-libre-cas": "p-librecad",
  "p-lmstudio": "p-lm-studio",
  "p-logic": "p-logic-pro",
  "p-magic-wormhole": "p-wormhole",
  "p-ms-office": "p-microsoft-office",
  "p-obs": "p-obs-studio",
  "p-onlyoffice-docs": "p-abiword",
  "p-pdfarranger": "p-pdf-arranger",
  "p-premiere": "p-premiere-pro",
  "p-protonmail": "p-proton-mail",
  "p-protonpass": "p-proton-pass",
  "p-rocketchat": "p-rocket-chat",
  "p-stability": "p-stable-diffusion",
  "p-standardnotes": "p-standard-notes",
  "p-stirling": "p-stirling-pdf",
  "p-sublime": "p-sublime-text"
};
function migrateProductId(id){
  if(typeof id !== 'string') return String(id || '');
  if(productById(id)) return id;
  if(LEGACY_PRODUCT_IDS[id]) return LEGACY_PRODUCT_IDS[id];
  const lower = id.toLowerCase();
  const key = Object.keys(LEGACY_PRODUCT_IDS).find(k => k.toLowerCase() === lower);
  return key ? LEGACY_PRODUCT_IDS[key] : id;
}
function loadStorage(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return null;
    return JSON.parse(raw);
  }catch(e){ console.warn('Storage load failed', e); return null; }
}
function saveStorage(){
  try{
    const payload = {compare:state.compare, note:state.note, prefs:state.prefs, unresolved:state.unresolved, collections:state.savedCollections, ts:Date.now()};
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }catch(e){ console.warn('Storage save failed', e); }
}
function clearStorage(){
  try{
    localStorage.removeItem(STORAGE_KEY);
    state.compare = []; state.unresolved = []; state.savedCollections = []; state.note = {}; state.prefs = { openSource:false, offline:false, privacy:'self_host', category:null };
    announce('Local data cleared');
    renderAll();
  }catch(e){ console.warn('Storage clear failed', e); }
}

/* === Helpers === */
function escapeHTML(s){ if(s===undefined||s===null) return ''; return String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function $(s,r){ return Array.from((r||document).querySelectorAll(s)); }
function makeSafe(o){if(!o)return new Proxy(function(){},{get:function(_,p){if(p==="addEventListener"||p==="removeEventListener"||p==="setAttribute"||p==="removeAttribute"||p==="appendChild"||p==="removeChild"||p==="add"||p==="focus"||p==="scrollIntoView"||p==="click")return function(){};if(p==="remove"||p==="toggle"||p==="contains"||p==="querySelector"||p==="querySelectorAll")return function(){return false;};if(p==="children"||p==="style"||p==="dataset"||p==="classList")return makeSafe(o);return o?.[p];}});return o;}
function $(s,r){return makeSafe((r||document).querySelector(s));}
function $$(s,r){return Array.from((r||document).querySelectorAll(s)||[]).map(makeSafe);}
function announce(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('sr-only');
  clearTimeout(announce._timer);
  announce._timer = setTimeout(()=>{ t.classList.add('sr-only'); }, 2200);
}
function categoryById(id){ return CATEGORIES.find(c => c.id === id); }
function productById(id){ return PRODUCTS.find(p => p.id === id); }
function sourceById(id){ return SOURCES.find(s => s.id === id); }
function alternativesFor(id){
  return ALTERNATIVES.filter(a => a.from === id || a.to === id);
}
function altsFromId(id){ return ALTERNATIVES.filter(a => a.from === id); }
function altsToId(id){ return ALTERNATIVES.filter(a => a.to === id); }
function fmtPrice(p){
  if(!p || p.priceValue===undefined) return '';
  if(p.priceValue === 0) return 'Free';
  const sym = ({USD:'$',EUR:'€',GBP:'£',JPY:'¥',CAD:'C$',AUD:'A$'})[p.currency] || p.currency + ' ';
  return `` + (p.billing==='yearly'?'/yr':'');
}
function fmtDate(s){ if(!s) return ''; return s; }
function fuzzyScore(needle, hay){
  needle = (needle||'').toLowerCase().trim();
  hay = (hay||'').toLowerCase();
  if(!needle) return 1;
  if(hay.includes(needle)) return 1 - (hay.indexOf(needle)/Math.max(hay.length,1)) * 0.4;
  let ni = 0, h = 0, last = -2, gaps = 0;
  while(ni < needle.length && h < hay.length){
    if(needle[ni] === hay[h]){
      if(h - last > 1) gaps++;
      last = h;
      ni++;
    }
    h++;
  }
  if(ni < needle.length) return 0;
  return Math.max(0.1, 0.5 - gaps * 0.05);
}
function priceLabel(model){
  return ({free:'Free',freemium:'Freemium',subscription:'Subscription',trial:'Free trial','one-time':'One-time',open_source:'Open source'})[model] || model;
}
function openSourceBadge(p){
  if(p.openSource === 'yes') return '<span class="badge badge--foss">Open source</span>';
  return '<span class="badge badge--oss-neutral">Proprietary</span>';
}
function pricingBadge(p){
  return `<span class="badge badge--${p.pricingModel}">${escapeHTML(priceLabel(p.pricingModel))}</span>`;
}
function offlineBadge(p){
  if(p.offline === 'yes') return '<span class="badge badge--offline">Offline</span>';
  if(p.offline === 'partial') return '<span class="badge badge--offline">Offline partial</span>';
  if(p.offline === 'no') return '<span class="badge badge--online">Online only</span>';
  return '<span class="badge badge--oss-neutral">Offline unknown</span>';
}
function selfHostBadge(p){
  if(p.selfHosted === 'yes') return '<span class="badge badge--self">Self-host</span>';
  return '';
}
function initials(name){
  return name.split(/\s+/).map(s=>s[0]).filter(Boolean).slice(0,2).join('').toUpperCase();
}
function categoryIconSvg(id){
  const map = {
    document:'<rect x="4" y="3" width="14" height="18" rx="2"/><path d="M8 8h6M8 12h6M8 16h4"/>',
    book:'<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M18 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>',
    checklist:'<rect x="3" y="4" width="14" height="16" rx="2"/><path d="M7 9l2 2 4-4M7 14l2 2 4-4"/>',
    design:'<path d="M4 4h6l8 8-6 6-8-8z"/><circle cx="9" cy="9" r="1.5"/>',
    image:'<rect x="3" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-7 7"/>',
    video:'<rect x="3" y="5" width="14" height="12" rx="2"/><path d="m17 9 5-3v10l-5-3z"/>',
    audio:'<path d="M9 18V6l8-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
    pen:'<path d="M3 21 14 10l4 4L7 25z" transform="translate(-3 -3)"/><path d="M14 7l3 3"/>',
    cloud:'<path d="M7 18a4 4 0 0 1-.6-7.96 6 6 0 0 1 11.6 1.96A4 4 0 0 1 17 18z"/>',
    chat:'<path d="M21 12a8 8 0 0 1-11 7.4L3 21l1.5-4A8 8 0 1 1 21 12z"/>',
    graduation:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 12v5a6 6 0 0 0 12 0v-5"/>',
    terminal:'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
    globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    receipt:'<path d="M5 3v18l3-2 3 2 3-2 3 2 3-2V3z"/><path d="M9 8h6M9 14h6"/>',
    lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    spark:'<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4"/>'
  };
  return map[id] || map.document;
}

/* === Atlas Match scoring (transparent, deterministic) === */
function atlasMatchScore(product, ctx){
  const w = {
    feature: 30,
    platform: 15,
    pricing: 15,
    openSource: 10,
    offline: 5,
    privacy: 10,
    import: 5,
    migration: 5
  };
  let score = 0;
  let evidence = 0;
  const reasons = [];
  const caps = product.capabilities || [];
  const feature = Math.min(1, caps.length / 6);
  score += w.feature * feature;
  evidence += caps.length > 0 ? 1 : 0;
  if(feature > 0.7) reasons.push('strong feature coverage');
  const pl = product.platforms || {};
  const platCount = (pl.browser?1:0)+(pl.mobile?1:0)+(pl.desktop?1:0);
  const platform = platCount / 3;
  score += w.platform * platform;
  evidence += platCount > 0 ? 1 : 0;
  if(platform === 1) reasons.push('cross-platform');
  let pricing = 0;
  if(product.pricingModel === 'free' || product.pricingModel === 'open_source') pricing = 1;
  else if(product.pricingModel === 'freemium' || product.pricingModel === 'one-time') pricing = 0.7;
  else if(product.pricingModel === 'trial') pricing = 0.4;
  else if(product.pricingModel === 'subscription') pricing = 0.3;
  score += w.pricing * pricing;
  evidence += product.priceValue !== undefined ? 1 : 0;
  if(pricing >= 0.7) reasons.push('low or no subscription');
  const openSrc = product.openSource === 'yes' ? 1 : 0;
  score += w.openSource * openSrc;
  evidence += product.openSource ? 1 : 0;
  if(openSrc) reasons.push('open source');
  const offline = product.offline === 'yes' ? 1 : (product.offline === 'partial' ? 0.5 : 0);
  score += w.offline * offline;
  evidence += product.offline ? 1 : 0;
  if(product.offline === 'yes') reasons.push('offline capable');
  const priv = product.selfHosted === 'yes' ? 1 : (product.privacyStatus === 'good' ? 0.6 : 0.3);
  score += w.privacy * priv;
  evidence += product.privacyStatus ? 1 : 0;
  if(product.selfHosted === 'yes') reasons.push('self-hostable');
  const imp = ((product.importFormats||[]).length + (product.exportFormats||[]).length) / 10;
  const impFit = Math.min(1, imp);
  score += w.import * impFit;
  evidence += (product.importFormats||[]).length ? 1 : 0;
  if((product.importFormats||[]).length > 2) reasons.push('broad import support');
  let migration = 0.6;
  if(ctx && ctx.fromProductId){
    const alt = ALTERNATIVES.find(a => a.from === ctx.fromProductId && a.to === product.id);
    if(alt){
      const len = (alt.migration||'').length;
      migration = Math.max(0.2, Math.min(1, 1 - len/200));
      evidence += 1;
      if(migration > 0.7) reasons.push('low migration effort');
    }
  }
  score += w.migration * migration;
  const total = Math.round(score);
  const confidencePct = Math.round((evidence/8) * 100);
  return { score, confidencePct, reasons, parts: {feature,platform,pricing,openSrc,offline,priv,impFit,migration} };
}

/* === Renderers === */
function renderHeroStats(){
  const total = PRODUCTS.length;
  const rels = ALTERNATIVES.length;
  const cats = CATEGORIES.length;
  const foss = PRODUCTS.filter(p=>p.openSource==='yes').length;
  const html = `
    <div class="stat-cell"><div class="stat-cell__num">${total}</div><div class="stat-cell__label">verified products</div></div>
    <div class="stat-cell"><div class="stat-cell__num">${rels}</div><div class="stat-cell__label">alternative relationships</div></div>
    <div class="stat-cell"><div class="stat-cell__num">${cats}</div><div class="stat-cell__label">software categories</div></div>
    <div class="stat-cell"><div class="stat-cell__num">${foss}</div><div class="stat-cell__label">open-source options</div></div>
  `;
  $('#heroStats').innerHTML = html;
  const ts = new Date().toISOString().slice(0,10);
  const snapshot = (typeof VERIFICATION !== 'undefined' && VERIFICATION && VERIFICATION.snapshotDate) ? VERIFICATION.snapshotDate : ts;
  $('#lastDatasetUpdate').textContent = snapshot;
  $('#lastDatasetUpdate').setAttribute('datetime', snapshot);
}

function renderCategoryGrid(){
  const counts = {};
  PRODUCTS.forEach(p => { counts[p.category] = (counts[p.category]||0) + 1; });
  const html = CATEGORIES.map(c => {
    const count = counts[c.id] || 0;
    return `<button class="category-card" data-category="${c.id}" aria-label="Filter by ${escapeHTML(c.name)}">
      <div>
        <div class="category-card__icon" style="background:${c.color}1a;color:${c.color}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${categoryIconSvg(c.icon)}</svg>
        </div>
        <h3>${escapeHTML(c.name)}</h3>
        <p>${escapeHTML(c.hint)}</p>
      </div>
      <div class="category-card__meta">
        <span>${count} products</span>
        <span>Browse →</span>
      </div>
    </button>`;
  }).join('');
  $('#categoryGrid').innerHTML = html;
  $$('#categoryGrid .category-card').forEach(b => {
    b.addEventListener('click', () => {
      state.filters.category = b.dataset.category;
      $('#explorer').scrollIntoView({behavior:'smooth'});
      renderFilters();
      renderExplorer();
    });
  });
}

function renderFeaturedPaths(){
  const html = FEATURED_PATHS.map(fp => {
    const from = productById(fp.from);
    const to = productById(fp.to);
    if(!from || !to) return '';
    return `<button class="path-row" data-from="${fp.from}" data-to="${fp.to}">
      <div class="path-row__from">
        <span class="tool-card__logo tool-card__logo--start">${initials(from.name)}</span>
        <div>
          <div class="path-row__product">${escapeHTML(from.name)}</div>
          <div class="path-row__hint">${escapeHTML(categoryById(from.category)?.name||'')}</div>
        </div>
      </div>
      <span class="path-row__arrow" aria-hidden="true">→</span>
      <div class="path-row__to">
        <span class="tool-card__logo">${initials(to.name)}</span>
        <div>
          <div class="path-row__product">${escapeHTML(to.name)}</div>
          <div class="path-row__hint">${escapeHTML(categoryById(to.category)?.name||'')}</div>
        </div>
      </div>
      <div class="path-row__meta"><strong>${fp.score}</strong><span>Atlas Match</span></div>
    </button>`;
  }).join('');
  $('#featuredPaths').innerHTML = html;
  $$('#featuredPaths .path-row').forEach(b => {
    b.addEventListener('click', () => openProductModal(b.dataset.to, b.dataset.from));
  });
}

function renderBestLists(){
  const lists = [
    {title:'Best open-source', filter: p => p.openSource === 'yes', limit: 5},
    {title:'Best no-subscription', filter: p => p.pricingModel === 'free' || p.pricingModel === 'one-time' || p.pricingModel === 'open_source', limit: 5},
    {title:'Best offline', filter: p => p.offline === 'yes', limit: 5},
    {title:'Best self-hostable', filter: p => p.selfHosted === 'yes', limit: 5},
    {title:'Newest verified', filter: () => true, sort: (a,b) => (b.lastVerified||'').localeCompare(a.lastVerified||''), limit: 5},
    {title:'Highest confidence', filter: p => p.confidence === 'high', limit: 5}
  ];
  const html = lists.map(l => {
    let items = PRODUCTS.filter(l.filter);
    if(l.sort) items = items.sort(l.sort);
    items = items.slice(0, l.limit);
    return `<div class="list-card">
      <div class="list-card__title">${escapeHTML(l.title)}</div>
      <div class="list-card__hint">${items.length} products</div>
      <ul class="list-card__items">${items.map(p => `
        <li data-product="${p.id}">
          <span>${escapeHTML(p.name)}</span>
          <span>${escapeHTML(categoryById(p.category)?.name||'')}</span>
        </li>`).join('')}
      </ul>
    </div>`;
  }).join('');
  $('#bestLists').innerHTML = html;
  $$('#bestLists .list-card__items li').forEach(li => {
    li.addEventListener('click', () => openProductModal(li.dataset.product));
  });
}

function renderFilters(){
  const groups = [
    {key:'category', label:'Category', kind:'chips', items: CATEGORIES.map(c => ({id:c.id, label:c.name}))},
    {key:'pricing', label:'Pricing model', kind:'checks', items: [
      {id:'free', label:'Free'},
      {id:'freemium', label:'Freemium'},
      {id:'one-time', label:'One-time'},
      {id:'subscription', label:'Subscription'},
      {id:'trial', label:'Free trial'}
    ]},
    {key:'openness', label:'Open source', kind:'checks', items:[
      {id:'open_source', label:'Open source only'}
    ]},
    {key:'offline', label:'Offline capability', kind:'checks', items:[
      {id:'offline', label:'Fully offline'}
    ]},
    {key:'selfHosted', label:'Self-hosting', kind:'checks', items:[
      {id:'self_host', label:'Self-hostable'}
    ]},
    {key:'platform', label:'Platform', kind:'checks', items:[
      {id:'browser', label:'Browser'},
      {id:'mobile', label:'Mobile'},
      {id:'desktop', label:'Desktop'}
    ]},
    {key:'collaboration', label:'Collaboration', kind:'checks', items:[
      {id:'yes', label:'Real-time collaboration'}
    ]},
    {key:'confidence', label:'Evidence', kind:'checks', items:[
      {id:'high', label:'High confidence only'}
    ]}
  ];
  const html = groups.map(g => {
    if(g.kind === 'chips'){
      return `<div class="filter-group">
        <div class="filter-group__label">${escapeHTML(g.label)}</div>
        <div class="filter-group__opts" style="display:grid;grid-template-columns:1fr;gap:6px">
          ${g.items.map(it => `<label class="check"><input type="checkbox" data-filter="${g.key}" value="${escapeHTML(it.id)}" ${state.filters[g.key]===it.id?'checked':''}/><span>${escapeHTML(it.label)}</span></label>`).join('')}
        </div>
      </div>`;
    }
    return `<div class="filter-group">
      <div class="filter-group__label">${escapeHTML(g.label)}</div>
      <div class="filter-group__opts">
        ${g.items.map(it => `<label class="check"><input type="checkbox" data-filter="${g.key}" value="${escapeHTML(it.id)}" ${state.filters[g.key]===it.id?'checked':''}/><span>${escapeHTML(it.label)}</span></label>`).join('')}
      </div>
    </div>`;
  }).join('');
  $('#filterPanel').innerHTML = `<div class="filter-group" style="border-bottom:none">
    <div class="filter-group__label" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span>Filters</span><button class="filters__clear" id="clearAllFilters">Clear all</button></div>
  </div>` + html;
  $$('#filterPanel [data-filter]').forEach(inp => {
    inp.addEventListener('change', e => {
      const k = e.target.dataset.filter;
      const v = e.target.value;
      if(e.target.checked) state.filters[k] = v;
      else state.filters[k] = null;
      renderExplorer();
    });
  });
  $('#clearAllFilters').addEventListener('click', () => {
    Object.keys(state.filters).forEach(k => state.filters[k] = null);
    state.query='';
    $('#heroSearch').value='';
    renderFilters();
    renderExplorer();
  });
}

function renderActiveFilters(){
  const out = [];
  if(state.query) out.push({k:'query', label:`"${state.query}"`});
  Object.entries(state.filters).forEach(([k,v]) => {
    if(!v) return;
    let label = v;
    if(k === 'category') label = categoryById(v)?.name || v;
    if(k === 'confidence') label = 'High confidence';
    if(k === 'offline') label = 'Offline';
    if(k === 'selfHosted') label = 'Self-hostable';
    if(k === 'platform') label = 'Platform: ' + v;
    if(k === 'collaboration') label = 'Collaboration';
    out.push({k, label});
  });
  const html = out.map(f => `<span class="filter-pill">${escapeHTML(f.label)}<button data-remove="${escapeHTML(f.k)}" aria-label="Remove filter">×</button></span>`).join('');
  $('#activeFilters').innerHTML = html;
  $$('#activeFilters [data-remove]').forEach(b => {
    b.addEventListener('click', () => {
      const k = b.dataset.remove;
      if(k === 'query'){ state.query = ''; $('#heroSearch').value=''; }
      else { state.filters[k] = null; renderFilters(); }
      renderExplorer();
    });
  });
}

function matchesFilters(p){
  if(state.filters.category && p.category !== state.filters.category) return false;
  if(state.filters.pricing && p.pricingModel !== state.filters.pricing) return false;
  if(state.filters.openness && p.openSource !== 'yes') return false;
  if(state.filters.offline && p.offline !== 'yes') return false;
  if(state.filters.selfHosted && p.selfHosted !== 'yes') return false;
  if(state.filters.platform){
    const pl = p.platforms || {};
    if(pl[state.filters.platform] !== true) return false;
  }
  if(state.filters.collaboration && p.collaboration !== 'yes') return false;
  if(state.filters.confidence && p.confidence !== 'high') return false;
  return true;
}

function matchesQuery(p, q){
  if(!q) return true;
  const hay = [p.name, p.vendor, p.summary, p.type, ...(p.capabilities||[]), categoryById(p.category)?.name||''].join(' ').toLowerCase();
  return fuzzyScore(q, hay) >= 0.4;
}

function renderExplorer(){
  renderActiveFilters();
  let items = PRODUCTS.filter(p => matchesFilters(p) && matchesQuery(p, state.query));
  items = items.map(p => ({p, score: atlasMatchScore(p, {}).score, conf: atlasMatchScore(p, {}).confidencePct}));
  if(state.sort === 'match') items.sort((a,b)=>b.score - a.score);
  else if(state.sort === 'recent') items.sort((a,b) => (b.p.lastVerified||'').localeCompare(a.p.lastVerified||''));
  else if(state.sort === 'cost') items.sort((a,b) => (a.p.priceValue||0) - (b.p.priceValue||0));
  else if(state.sort === 'features') items.sort((a,b) => (b.p.capabilities||[]).length - (a.p.capabilities||[]).length);
  else if(state.sort === 'migration') items.sort((a,b)=> atlasMatchScore(b.p,{}).parts.migration - atlasMatchScore(a.p,{}).parts.migration);
  else if(state.sort === 'alpha') items.sort((a,b) => a.p.name.localeCompare(b.p.name));
  const html = items.map(({p, score}) => toolCardHTML(p, score)).join('');
  $('#toolGrid').innerHTML = html || `<div class="empty-state" style="grid-column:1/-1">
    <div class="empty-state__icon">∅</div>
    <h3>No matches</h3>
    <p>Try removing a filter, broadening your search, or clearing the active filter pills above.</p>
  </div>`;
  $('#resultsCount').innerHTML = `<strong>${items.length}</strong> <span>${items.length === 1 ? 'product' : 'products'} match</span>`;
  $$('#toolGrid .tool-card').forEach(card => {
    card.addEventListener('click', e => {
      if(e.target.closest('.tool-card__compare')) return;
      openProductModal(card.dataset.product);
    });
  });
  $$('#toolGrid .tool-card__compare').forEach(btn => {
    btn.addEventListener('click', () => toggleCompare(btn.dataset.product));
  });
}

function toolCardHTML(p, score){
  const inCompare = state.compare.includes(p.id);
  const cat = categoryById(p.category);
  return `<article class="tool-card" data-product="${p.id}">
    <div class="tool-card__head">
      <div class="tool-card__title">
        <span class="tool-card__logo tool-card__logo--start">${initials(p.name)}</span>
        <div>
          <div class="tool-card__name">${escapeHTML(p.name)}</div>
          <div class="tool-card__vendor">${escapeHTML(p.vendor)} · ${escapeHTML(cat?.name||'')}</div>
        </div>
      </div>
      <div style="text-align:right;font-family:var(--font-serif);font-size:1.15rem;color:var(--ink);font-weight:500" aria-label="Atlas Match">${score||'n/a'}</div>
    </div>
    <p class="tool-card__desc">${escapeHTML(p.summary)}</p>
    <div class="tool-card__badges">
      ${pricingBadge(p)}
      ${openSourceBadge(p)}
      ${offlineBadge(p)}
      ${selfHostBadge(p)}
    </div>
    <div class="tool-card__actions">
      <button class="tool-card__cta">View profile →</button>
      <button class="tool-card__compare ${inCompare?'is-in':''}" data-product="${p.id}" aria-pressed="${inCompare}">${inCompare?'In comparison':'Add to compare'}</button>
    </div>
  </article>`;
}

/* === Compare tray === */
function toggleCompare(id){
  const i = state.compare.indexOf(id);
  if(i >= 0){
    state.compare.splice(i,1);
    announce('Removed from comparison');
  } else {
    if(state.compare.length >= 4){ announce('You can compare up to four products'); return; }
    state.compare.push(id);
    announce('Added to comparison');
  }
  saveStorage();
  renderCompareTray();
  renderExplorer();
}
function renderCompareTray(){
  const tray = $('#compareTray');
  const chips = $('#compareChips');
  if(state.compare.length === 0){
    tray.classList.remove('is-open');
    tray.setAttribute('hidden','');
    return;
  }
  tray.removeAttribute('hidden');
  tray.classList.add('is-open');
  chips.innerHTML = state.compare.map(id => {
    const p = productById(id);
    if(!p) return '';
    return `<span class="compare-chip"><span>${escapeHTML(p.name)}</span><button class="compare-chip__close" data-remove="${id}" aria-label="Remove ${escapeHTML(p.name)}">×</button></span>`;
  }).join('');
  $$('#compareChips [data-remove]').forEach(b => b.addEventListener('click', () => toggleCompare(b.dataset.remove)));
}

/* === Modal === */
function openProductModal(productId, fromId){
  const p = productById(productId);
  if(!p) return;
  const cat = categoryById(p.category);
  const sources = (p.sourceIds||[]).map(sourceById).filter(Boolean);
  const alts = altsFromId(p.id).map(a => ({a, to: productById(a.to)})).filter(x => x.to).map(({a, to}) => {
    const ctx = { fromProductId: p.id };
    const m = atlasMatchScore(to, ctx);
    return {alt:a, to, match: m.score, conf: m.confidencePct, reasons: m.reasons};
  }).sort((a,b)=>b.match - a.match).slice(0,8);
  const incomingAlts = altsToId(p.id).filter(a => a.from !== p.id).map(a => ({a, from: productById(a.from)})).filter(x => x.from);
  const verificationBatch = (typeof VERIFICATION !== 'undefined' && VERIFICATION && VERIFICATION.batches) ? VERIFICATION.batches.find(b => (b.productIds || []).includes(p.id)) : null;
  const linkStatusText = p.linkStatus === 'ok' ? 'OK' : (p.linkStatus === 'blocked' ? 'blocked on at least one link' : 'unverified on at least one link');
  const html = `
    <h2 class="modal__title" id="modalTitle">${escapeHTML(p.name)}</h2>
    <div class="modal__vendor">${escapeHTML(p.vendor)} · ${escapeHTML(cat?.name||'')}</div>
    <div class="modal__badges">
      ${pricingBadge(p)}
      ${openSourceBadge(p)}
      ${offlineBadge(p)}
      ${selfHostBadge(p)}
    </div>
    <div class="modal__section">
      <p class="modal__summary">${escapeHTML(p.summary)}</p>
      ${p.website ? `<p style="margin-top:6px"><strong>Website:</strong> <a href="${escapeHTML(p.website)}" target="_blank" rel="noopener">${escapeHTML(p.website)}</a></p>` : ''}
    </div>
    <div class="modal__section">
      <h3>At a glance</h3>
      <div class="modal__grid">
        <div class="modal__field"><span class="modal__field-label">Type</span><span class="modal__field-value">${escapeHTML(p.type||'')}</span></div>
        <div class="modal__field"><span class="modal__field-label">Pricing</span><span class="modal__field-value">${escapeHTML(priceLabel(p.pricingModel))}${p.priceValue>0 ? ' · '+escapeHTML(fmtPrice(p)) : ''}</span></div>
        <div class="modal__field"><span class="modal__field-label">Open source</span><span class="modal__field-value">${p.openSource==='yes' ? 'Yes · '+escapeHTML(p.license||'') : 'Proprietary'}</span></div>
        <div class="modal__field"><span class="modal__field-label">Self-host</span><span class="modal__field-value">${p.selfHosted==='yes'?'Yes':'No'}</span></div>
        <div class="modal__field"><span class="modal__field-label">Offline</span><span class="modal__field-value">${escapeHTML(p.offline||'unknown')}</span></div>
        <div class="modal__field"><span class="modal__field-label">Account required</span><span class="modal__field-value">${escapeHTML(p.accountRequired||'unknown')}</span></div>
        <div class="modal__field"><span class="modal__field-label">Collaboration</span><span class="modal__field-value">${escapeHTML(p.collaboration||'unknown')}</span></div>
        <div class="modal__field"><span class="modal__field-label">Privacy status</span><span class="modal__field-value">${escapeHTML(p.privacyStatus||'unknown')}</span></div>
        <div class="modal__field"><span class="modal__field-label">Browser · Mobile · Desktop</span><span class="modal__field-value">${(p.platforms?.browser?'Browser ':'')}${(p.platforms?.mobile?'Mobile ':'')}${(p.platforms?.desktop?'Desktop':'')}</span></div>
        <div class="modal__field"><span class="modal__field-label">Confidence</span><span class="modal__field-value">${escapeHTML(p.confidence||'unknown')}</span></div>
      </div>
    </div>
    <div class="modal__section">
      <h3>Capabilities</h3>
      <div class="pill-row">${(p.capabilities||[]).map(c => `<span class="badge badge--free">${escapeHTML(c)}</span>`).join('') || '<span class="muted">Not publicly stated</span>'}</div>
      <h3 style="margin-top:18px">Limitations</h3>
      <div class="pill-row">${(p.limitations||[]).map(c => `<span class="badge badge--paid">${escapeHTML(c)}</span>`).join('') || '<span class="muted">Not publicly stated</span>'}</div>
    </div>
    <div class="modal__section">
      <h3>Import &amp; export</h3>
      <p class="muted" style="font-size:.88rem;margin-bottom:8px">Formats verified from official documentation.</p>
      <div class="modal__grid">
        <div><strong style="font-size:.78rem;letter-spacing:.04em;color:var(--muted)">Import</strong><div class="pill-row" style="margin-top:8px">${(p.importFormats||[]).map(c => `<span class="badge badge--oss-neutral">${escapeHTML(c)}</span>`).join('') || '<span class="muted">Not publicly stated</span>'}</div></div>
        <div><strong style="font-size:.78rem;letter-spacing:.04em;color:var(--muted)">Export</strong><div class="pill-row" style="margin-top:8px">${(p.exportFormats||[]).map(c => `<span class="badge badge--oss-neutral">${escapeHTML(c)}</span>`).join('') || '<span class="muted">Not publicly stated</span>'}</div></div>
      </div>
    </div>
    <div class="modal__section">
      <h3>Recommended alternatives</h3>
      <div class="alt-list">
        ${alts.length === 0 ? '<p class="muted">No curated alternatives yet. Atlas is intentionally curated rather than scraped.</p>' : ''}
        ${alts.map(({alt, to, match, conf, reasons}) => `
          <div class="alt-card" data-product="${to.id}">
            <div class="alt-card__head">
              <div>
                <div class="alt-card__title">${escapeHTML(to.name)}</div>
                <div class="alt-card__hint">${escapeHTML(categoryById(to.category)?.name||'')}</div>
              </div>
              <div class="alt-card__match">Atlas Match <strong>${match}</strong><span aria-label="Confidence">(${conf}% confidence)</span></div>
            </div>
            <p class="alt-card__desc">${escapeHTML(alt.overlap||'')}</p>
            <div class="alt-card__meta">
              <span><strong>Best for:</strong> ${escapeHTML(alt.bestFor||'')}</span>
              <span><strong>Tradeoff:</strong> ${escapeHTML(alt.tradeoffs||'')}</span>
              <span><strong>Migration:</strong> ${escapeHTML(alt.migration||'')}</span>
              ${alt.costDifference ? `<span><strong>Cost:</strong> ${escapeHTML(alt.costDifference)}</span>` : ''}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
              <span class="muted" style="font-size:.78rem">${reasons.slice(0,3).map(r => escapeHTML(r)).join(' · ') || 'Comparable fit'}</span>
              <button class="btn btn--text" data-open="${to.id}">Open profile</button>
            </div>
          </div>`).join('')}
      </div>
    </div>
    ${incomingAlts.length ? `<div class="modal__section">
      <h3>Incoming switches: replacing another tool with ${escapeHTML(p.name)}</h3>
      <p class="muted" style="font-size:.85rem;margin-bottom:10px">Existing curated alternatives that point to this product, with their recorded migration notes and tradeoffs.</p>
      <div class="alt-list">
        ${incomingAlts.slice(0,8).map(({a, from}) => `
          <div class="alt-card">
            <div class="alt-card__head">
              <div>
                <div class="alt-card__title">From ${escapeHTML(from.name)}</div>
                <div class="alt-card__hint">${escapeHTML(categoryById(from.category)?.name||'')}</div>
              </div>
              <button class="btn btn--text" data-open="${from.id}">Open source profile</button>
            </div>
            <p class="alt-card__desc">${escapeHTML(a.overlap||'')}</p>
            <div class="alt-card__meta">
              <span><strong>Best for:</strong> ${escapeHTML(a.bestFor||'')}</span>
              <span><strong>Tradeoff:</strong> ${escapeHTML(a.tradeoffs||'')}</span>
              <span><strong>Migration:</strong> ${escapeHTML(a.migration || 'No specific migration note recorded; verify with the official source.')}</span>
              ${a.costDifference ? `<span><strong>Cost:</strong> ${escapeHTML(a.costDifference)}</span>` : ''}
            </div>
          </div>`).join('')}
      </div>
    </div>` : ''}
    <div class="modal__section">
      <h3>Evidence &amp; sources</h3>
      <p class="muted" style="font-size:.85rem">Last verified ${escapeHTML(p.lastVerified||'unknown')} (claim check). Links checked ${escapeHTML(p.linksChecked||'unknown')} with status ${escapeHTML(linkStatusText)}. Verification batch ${escapeHTML(verificationBatch ? verificationBatch.id : 'not listed')}. Public sources only.</p>
      <ul class="source-list">
        ${sources.map(s => `<li><a href="${escapeHTML(s.url)}" target="_blank" rel="noopener">${escapeHTML(s.title)}</a><small>${escapeHTML(s.publisher)} · ${escapeHTML(s.type)}</small></li>`).join('') || '<li class="muted">No sources recorded.</li>'}
      </ul>
    </div>
    <div class="modal__section" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <button class="btn btn--outline" id="modalSave">${state.compare.includes(p.id) ? 'In comparison' : 'Add to comparison'}</button>
      <button class="btn btn--outline" id="modalNote">Add note</button>
      <button class="btn btn--outline" id="modalShare">Copy link</button>
    </div>
  `;
  $('#modalBody').innerHTML = html;
  $('#productModal').removeAttribute('hidden');
  $('#modalOverlay').removeAttribute('hidden');
  requestAnimationFrame(() => { $('#productModal').classList.add('is-open'); $('#modalOverlay').classList.add('is-open'); });
  document.body.style.overflow = 'hidden';
  document.title = `${p.name}: Free Alternative Atlas`;
  history.pushState({productId}, '', `#product/${p.id}`);
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openProductModal(b.dataset.open)));
  $('#modalSave').addEventListener('click', () => toggleCompare(p.id));
  $('#modalShare').addEventListener('click', () => {
    const url = `${location.origin}${location.pathname}#product/${p.id}`;
    navigator.clipboard.writeText(url).then(() => announce('Link copied')).catch(() => announce('Copy failed'));
  });
  $('#modalNote').addEventListener('click', () => {
    const note = prompt('Add a note for '+p.name+':', state.note[p.id]||'');
    if(note !== null){
      state.note[p.id] = note;
      saveStorage();
      renderSaved();
      announce('Note saved');
    }
  });
}

function closeModal(){
  $('#productModal').classList.remove('is-open');
  $('#modalOverlay').classList.remove('is-open');
  document.body.style.overflow = '';
  setTimeout(() => { $('#productModal').setAttribute('hidden',''); $('#modalOverlay').setAttribute('hidden',''); }, 250);
  document.title = 'Free Alternative Atlas: Find a better replacement. Keep what matters.';
  history.pushState({}, '', location.pathname + location.search);
}

/* === Compare view === */
function renderCompareView(){
  if(state.compare.length === 0){
    $('#compareArea').innerHTML = `<div class="empty-state">
      <div class="empty-state__icon">↔</div>
      <h3>Add up to four products to compare</h3>
      <p>Use "Add to compare" on any product card, or browse the explorer below to find candidates.</p>
    </div>`;
    return;
  }
  const items = state.compare.map(id => productById(id)).filter(Boolean);
  const rows = [
    {label:'Pricing model', get:p => priceLabel(p.pricingModel)},
    {label:'Cost', get:p => fmtPrice(p)},
    {label:'Open source', get:p => p.openSource==='yes' ? `Yes · ${p.license||''}` : 'Proprietary'},
    {label:'Self-host', get:p => p.selfHosted==='yes' ? 'Yes' : 'No'},
    {label:'Offline', get:p => p.offline || 'Unknown'},
    {label:'Browser · Mobile · Desktop', get:p => `${p.platforms?.browser?'✔':''} ${p.platforms?.mobile?'✔':''} ${p.platforms?.desktop?'✔':''}`},
    {label:'Account required', get:p => p.accountRequired || 'Unknown'},
    {label:'Collaboration', get:p => p.collaboration || 'Unknown'},
    {label:'Privacy status', get:p => p.privacyStatus || 'Unknown'},
    {label:'Import formats', get:p => (p.importFormats||[]).slice(0,5).join(', ') || 'Unknown'},
    {label:'Export formats', get:p => (p.exportFormats||[]).slice(0,5).join(', ') || 'Unknown'},
    {label:'Last verified', get:p => p.lastVerified || 'Unknown'},
    {label:'Confidence', get:p => p.confidence || 'Unknown'}
  ];
  const html = `<div class="compare-grid">
    <div class="compare-cell compare-cell__label">Comparison</div>
    ${items.map(p => `<div class="compare-cell compare-cell--head"><h3>${escapeHTML(p.name)}</h3><small>${escapeHTML(p.vendor)}</small></div>`).join('')}
    ${rows.map(r => {
      const vals = items.map(p => r.get(p));
      const distinct = new Set(vals.map(v=>String(v).toLowerCase())).size;
      return `<div class="compare-cell compare-cell__label">${escapeHTML(r.label)}</div>${vals.map(v => `<div class="compare-cell ${distinct>1?'compare-cell--diff':''}">${escapeHTML(v)}</div>`).join('')}`;
    }).join('')}
  </div>
  <div class="compare-print" id="printBlock">
    <h3 style="margin-bottom:12px">Comparison summary</h3>
    <p class="muted">Printed for export. Highlighted cells show values that differ across the compared products.</p>
    <ul style="margin-top:10px">
      ${items.map(p => `<li><strong>${escapeHTML(p.name)}</strong>: ${escapeHTML(priceLabel(p.pricingModel))} · ${escapeHTML(p.pricingModel==='free'?'Free':fmtPrice(p))} · ${p.openSource==='yes'?'Open source':'Proprietary'} · ${p.selfHosted==='yes'?'Self-host':'No self-host'}</li>`).join('')}
    </ul>
  </div>`;
  $('#compareArea').innerHTML = html;
}

/* === Savings calculator === */
function renderSavings(){
  const m = +$('#curMonthly').value || 0;
  const a = +$('#curAnnual').value || 0;
  const uRaw = +$('#numUsers').value;
  const u = Number.isFinite(uRaw) && uRaw > 0 ? Math.floor(uRaw) : 1;
  const alt = +$('#altCost').value || 0;
  const curRaw = $('#currency').value;
  const CURRENCIES = {
    USD: {sym: '$', label: 'US dollars'},
    EUR: {sym: '€', label: 'Euros'},
    GBP: {sym: '£', label: 'British pounds'},
    JPY: {sym: '¥', label: 'Japanese yen'},
    CAD: {sym: 'C$', label: 'Canadian dollars'},
    AUD: {sym: 'A$', label: 'Australian dollars'}
  };
  const cfg = Object.prototype.hasOwnProperty.call(CURRENCIES, curRaw) ? CURRENCIES[curRaw] : CURRENCIES.USD;
  const sym = cfg.sym;
  const monthly = a > 0 ? a/12 : m;
  const monthlySavings = (monthly - alt) * u;
  const annualSavings = monthlySavings * 12;
  const threeYearSavings = annualSavings * 3;
  const fmt = n => (n<0?'-':'') + sym + Math.abs(Math.round(n)).toLocaleString('en-US');
  const note = monthlySavings === 0 ? 'No cost difference entered. Atlas does not impute prices for specific products.' :
    monthlySavings > 0 ? 'Estimated using ' + cfg.label + '. Compare the per-user cost above with the replacement cost.' :
    'The replacement currently costs more per user than the current tool. The Atlas has not reduced your spend. It shows the tradeoffs honestly.';
  const box = $('#savingsSummary');
  box.textContent = '';
  const addItem = (num, label) => {
    const item = document.createElement('div');
    item.className = 'calc-summary__item';
    const n = document.createElement('div');
    n.className = 'calc-summary__num';
    n.textContent = num;
    const l = document.createElement('div');
    l.className = 'calc-summary__label';
    l.textContent = label;
    item.append(n, l);
    box.append(item);
  };
  addItem(fmt(monthlySavings), 'Monthly difference (per ' + u + ' user' + (u > 1 ? 's' : '') + ')');
  addItem(fmt(annualSavings), 'Annual difference');
  addItem(fmt(threeYearSavings), 'Three-year estimate');
  addItem(fmt(alt), 'Replacement cost per user per month');
  const p = document.createElement('p');
  p.className = 'calc-note';
  p.textContent = note;
  box.append(p);
}

/* === Saved collections === */
function renderSaved(){
  const savedP = $('#savedProducts');
  const savedN = $('#savedNotes');
  const savedHtml = [];
  state.compare.forEach(id => {
    const p = productById(id);
    if(!p) return;
    savedHtml.push(`<li class="saved-item"><span class="saved-item__name">${escapeHTML(p.name)}</span><span class="saved-item__note">${escapeHTML(categoryById(p.category)?.name||'')}</span><button class="saved-item__remove" data-remove="${id}" aria-label="Remove">×</button></li>`);
  });
  (state.unresolved || []).forEach((item, idx) => {
    savedHtml.push(`<li class="saved-item"><span class="saved-item__name">${escapeHTML(item.migrated || item.original)}</span><span class="saved-item__note">Old saved ID preserved, not in current dataset: ${escapeHTML(item.original)}</span><button class="saved-item__remove" data-remove-unresolved="${idx}" aria-label="Remove unresolved ID">×</button></li>`);
  });
  if((state.savedCollections || []).length){
    savedHtml.push(`<li class="saved-item"><span class="saved-item__name">Saved collections bundle</span><span class="saved-item__note">${state.savedCollections.length} collection item(s) preserved from earlier local data</span></li>`);
  }
  savedP.innerHTML = savedHtml.join('');
  $$('#savedProducts [data-remove]').forEach(b => b.addEventListener('click', () => toggleCompare(b.dataset.remove)));
  $$('#savedProducts [data-remove-unresolved]').forEach(b => b.addEventListener('click', () => { state.unresolved.splice(Number(b.dataset.removeUnresolved), 1); saveStorage(); renderSaved(); announce('Unresolved saved ID removed'); }));
  const noteEntries = Object.entries(state.note);
  if(noteEntries.length === 0){
    savedN.innerHTML = '';
  } else {
    savedN.innerHTML = noteEntries.map(([id, note]) => {
      const p = productById(id);
      const name = p ? p.name : id;
      return `<li class="saved-item"><span class="saved-item__name">${escapeHTML(name)}</span><span class="saved-item__note">${escapeHTML(note)}</span><button class="saved-item__edit" data-edit="${id}">Edit</button><button class="saved-item__remove" data-remove="${id}" aria-label="Remove">×</button></li>`;
    }).join('');
    $$('#savedNotes [data-remove]').forEach(b => b.addEventListener('click', () => { delete state.note[b.dataset.remove]; saveStorage(); renderSaved(); announce('Note removed'); }));
    $$('#savedNotes [data-edit]').forEach(b => b.addEventListener('click', () => { const n = prompt('Edit note:', state.note[b.dataset.edit]||''); if(n!==null){ state.note[b.dataset.edit] = n; saveStorage(); renderSaved(); } }));
  }
}

/* === Export === */
function exportJSON(){
  const data = {meta: {ts: new Date().toISOString(), snapshot: (typeof VERIFICATION !== 'undefined' && VERIFICATION) ? VERIFICATION.snapshotDate : null, compare: state.compare, unresolved: state.unresolved, collections: state.savedCollections, note: state.note, prefs: state.prefs}, products: PRODUCTS, alternatives: ALTERNATIVES, sources: SOURCES, verification: (typeof VERIFICATION !== 'undefined') ? VERIFICATION : null};
  downloadBlob(JSON.stringify(data, null, 2), 'application/json', 'free-alternative-atlas.json');
  announce('Exported JSON');
}
function exportCSV(){
  const lines = ['Product,Vendor,Category,Pricing model,Cost,Currency,Open source,License,Self-host,Offline,Confidence,Website'];
  PRODUCTS.forEach(p => {
    const row = [p.name, p.vendor, categoryById(p.category)?.name||'', p.pricingModel, p.priceValue||0, p.currency||'', p.openSource||'', p.license||'', p.selfHosted||'', p.offline||'', p.confidence||'', p.website||''].map(v => '"'+String(v).replace(/"/g,'""')+'"').join(',');
    lines.push(row);
  });
  downloadBlob(lines.join('\n'), 'text/csv', 'free-alternative-atlas.csv');
  announce('Exported CSV');
}
function downloadBlob(content, mime, name){
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url), 500);
}

/* === Search + interactions === */
function bindEvents(){
  $('#heroSearchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#heroSearch').value.trim();
    state.query = q;
    $('#explorer').scrollIntoView({behavior:'smooth'});
    renderExplorer();
    renderActiveFilters();
  });
  $$('.suggestion-chip').forEach(s => s.addEventListener('click', () => {
    const q = s.dataset.q;
    $('#heroSearch').value = q;
    state.query = q;
    $('#explorer').scrollIntoView({behavior:'smooth'});
    renderExplorer();
    renderActiveFilters();
  }));
  $('#sortSelect').addEventListener('change', e => { state.sort = e.target.value; renderExplorer(); });
  $('#clearCompare').addEventListener('click', () => { state.compare = []; saveStorage(); renderCompareTray(); renderCompareView(); renderSaved(); });
  $('#openCompare').addEventListener('click', () => {
    renderCompareView();
    $('#compare').scrollIntoView({behavior:'smooth'});
  });
  $('#modalClose').addEventListener('click', closeModal);
  $('#modalOverlay').addEventListener('click', closeModal);
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape'){
      if(!$('#productModal').hasAttribute('hidden')) closeModal();
    }
    if(e.key === '/' && document.activeElement && document.activeElement.tagName !== 'INPUT'){
      e.preventDefault();
      $('#heroSearch').focus();
    }
  });
  ['curMonthly','curAnnual','numUsers','altCost','currency'].forEach(id => {
    $('#'+id).addEventListener('input', renderSavings);
    $('#'+id).addEventListener('change', renderSavings);
  });
  $('#exportJson').addEventListener('click', exportJSON);
  $('#exportCsv').addEventListener('click', exportCSV);
  $('#printView').addEventListener('click', () => window.print());
  $('#clearStorage').addEventListener('click', () => { if(confirm('Clear all locally saved data?')) clearStorage(); });
  $('#footerExportJson')?.addEventListener('click', e => { e.preventDefault(); exportJSON(); });
  $('#footerExportCsv')?.addEventListener('click', e => { e.preventDefault(); exportCSV(); });
  $('#navToggle').addEventListener('click', () => {
    const nav = $('#primaryNav');
    const isOpen = nav.classList.toggle('is-open');
    $('#navToggle').setAttribute('aria-expanded', isOpen);
  });
  $$('[data-scroll], nav a, .site-header a').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if(href && href.startsWith('#')){
        e.preventDefault();
        const target = document.querySelector(href);
        if(target) target.scrollIntoView({behavior:'smooth'});
        $('#primaryNav').classList.remove('is-open');
        $('#navToggle').setAttribute('aria-expanded','false');
        $$('nav a').forEach(x => x.classList.remove('is-active'));
        a.classList.add('is-active');
      }
    });
  });
  window.addEventListener('popstate', () => { handleHash(); });
}

function handleHash(){
  const h = location.hash.replace(/^#/, '');
  if(h.startsWith('product/')){
    const id = migrateProductId(h.split('/')[1]);
    if(productById(id)) openProductModal(id);
  }
  if(h.startsWith('compare/')){
    const ids = h.replace('compare/','').split(',').filter(Boolean).map(migrateProductId);
    state.compare = ids.filter(productById).slice(0,4);
    saveStorage();
    renderCompareTray();
    renderCompareView();
  }
  if(h.startsWith('search/')){
    const q = decodeURIComponent(h.replace('search/',''));
    state.query = q;
    $('#heroSearch').value = q;
    renderExplorer();
  }
}

function renderCuratedCollections(){
  const box = $('#curatedCollections');
  if(!box) return;
  box.innerHTML = COLLECTIONS.map(c => {
    const products = c.productIds.map(productById).filter(Boolean);
    return `<article class="curated-card" data-collection="${escapeHTML(c.id)}"><div class="curated-card__count">${products.length} products</div><h3>${escapeHTML(c.name)}</h3><p>${escapeHTML(c.description)}</p><div class="curated-card__products">${products.map(p => `<button type="button" class="curated-chip" data-open="${escapeHTML(p.id)}">${escapeHTML(p.name)}</button>`).join('')}</div></article>`;
  }).join('');
  $$('#curatedCollections [data-open]').forEach(b => b.addEventListener('click', () => openProductModal(b.dataset.open)));
}

function renderBuyingGuides(){
  const box = $('#buyingGuides');
  if(!box) return;
  box.innerHTML = GUIDES.map((g, idx) => {
    const steps = g.steps.map(s => {
      const links = [];
      s.alternativeIds.forEach(id => {
        const a = ALTERNATIVES.find(x => x.id === id);
        const to = a && productById(a.to);
        if(to) links.push(`<button type="button" class="guide-link" data-open="${escapeHTML(to.id)}">Open ${escapeHTML(to.name)}</button>`);
      });
      s.productIds.slice(0,4).forEach(id => {
        const p = productById(id);
        if(p) links.push(`<button type="button" class="guide-link" data-open="${escapeHTML(p.id)}">${escapeHTML(p.name)} profile</button>`);
      });
      return `<div class="guide-step"><h4>${escapeHTML(s.title)}</h4><p>${escapeHTML(s.text)}</p><div class="guide-step__links">${links.join('')}</div></div>`;
    }).join('');
    const sources = g.sourceIds.map(sourceById).filter(Boolean).map(s => `<a href="${escapeHTML(s.url)}" target="_blank" rel="noopener">${escapeHTML(s.title)}</a>`).join('');
    return `<details class="guide-card"${idx === 0 ? ' open' : ''}><summary><div><span class="guide-card__title">${escapeHTML(g.title)}</span><span class="guide-card__audience">${escapeHTML(g.audience)}</span><p class="guide-card__summary">${escapeHTML(g.summary)}</p></div><span class="guide-card__toggle">Steps &amp; sources</span></summary><div class="guide-body"><div class="guide-steps">${steps}</div><div class="guide-sources"><strong>Sources:</strong> ${sources}</div></div></details>`;
  }).join('');
  $$('#buyingGuides [data-open]').forEach(b => b.addEventListener('click', () => openProductModal(b.dataset.open)));
}

function renderVerificationSummary(){
  const box = $('#verificationSummary');
  if(!box || typeof VERIFICATION === 'undefined') return;
  const lc = VERIFICATION.linkCheck || {};
  const byKind = lc.byKind || {};
  const header = `<div class="verification-batch"><h4>Snapshot ${escapeHTML(VERIFICATION.snapshotDate || '')}</h4><p>Link check on ${escapeHTML(lc.checked || '')}: ${lc.totalUrls || 0} URLs checked, ${lc.ok || 0} OK, ${lc.blocked || 0} blocked, ${lc.unverified || 0} unverified, ${lc.dead || 0} dead. linksChecked and linkStatus are stored separately from lastVerified.</p><div class="verification-meta"><span>Owned: ${byKind.owned?.ok || 0} OK</span><span>Sources: ${byKind.sources?.ok || 0} OK, ${byKind.sources?.blocked || 0} blocked, ${byKind.sources?.unverified || 0} unverified</span><span>Product URLs: ${byKind.productUrls?.ok || 0} OK, ${byKind.productUrls?.blocked || 0} blocked, ${byKind.productUrls?.unverified || 0} unverified</span></div></div>`;
  const batches = (VERIFICATION.batches || []).map(b => `<div class="verification-batch"><h4>${escapeHTML(b.label)} (${escapeHTML(b.date)})</h4><p>${escapeHTML(b.scope)}</p><p>${escapeHTML(b.notes || '')}</p><div class="verification-meta"><span>Batch ${escapeHTML(b.id)}</span><span>${(b.productIds || []).length} products</span><span>${(b.alternativeIds || []).length} alternatives</span><span>lastVerified ${escapeHTML(b.lastVerified)}</span><span>linksChecked ${escapeHTML(b.linksChecked)}</span></div></div>`).join('');
  box.innerHTML = header + batches;
}

function renderAll(){
  renderHeroStats();
  renderCategoryGrid();
  renderFeaturedPaths();
  renderBestLists();
  renderCuratedCollections();
  renderBuyingGuides();
  renderVerificationSummary();
  renderFilters();
  renderExplorer();
  renderCompareTray();
  renderCompareView();
  renderSaved();
  renderSavings();
}

function init(){
  const stored = loadStorage();
  if(stored){
    const migratedCompare = [];
    const unresolved = [];
    (stored.compare || []).forEach(raw => {
      const id = migrateProductId(raw);
      if(productById(id)){ if(!migratedCompare.includes(id)) migratedCompare.push(id); }
      else if(!unresolved.some(x => x.original === raw)) unresolved.push({original: raw, migrated: id});
    });
    (stored.unresolved || []).forEach(item => { if(item && item.original && !unresolved.some(x => x.original === item.original)) unresolved.push(item); });
    state.compare = migratedCompare;
    state.unresolved = unresolved;
    state.note = {};
    Object.entries(stored.note || {}).forEach(([raw, text]) => { state.note[migrateProductId(raw)] = text; });
    state.prefs = stored.prefs || state.prefs;
    state.savedCollections = Array.isArray(stored.collections) ? stored.collections : (Array.isArray(stored.savedCollections) ? stored.savedCollections : []);
    const oldCompare = stored.compare || [];
    const oldNoteKeys = Object.entries(stored.note || {}).map(([raw]) => migrateProductId(raw));
    const changed = JSON.stringify(oldCompare) !== JSON.stringify(state.compare) ||
      JSON.stringify(oldNoteKeys) !== JSON.stringify(Object.keys(state.note)) ||
      JSON.stringify(stored.unresolved || []) !== JSON.stringify(state.unresolved);
    if(changed) saveStorage();
  }
  bindEvents();
  renderAll();
  handleHash();
}

if(document.readyState === "loading"){ document.addEventListener('DOMContentLoaded', init); } else { init(); }
