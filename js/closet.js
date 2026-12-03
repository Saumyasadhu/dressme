// closet.js
// My closet, one item's page, the add-item methods and the item form.

let closetFilter = 'all', closetSearch = '';
let draft = null;   // the item I'm currently editing in the form

function itemDefaults() {
  return { id: newId(), name: '', brand: '', line: '', cat: 'base', colour: '', colourName: '', pattern: 'plain',
    size: '', qty: 1, len: 'hip', fit: 'regular', thick: 'medium', cons: 'woven', hood: false, collar: false, twoway: false,
    fabric: '', fill: '', care: '', warmth: 2, breath: 3, comfort: 3, formal: 'casual', wind: 0, rain: 0, snow: 0,
    activity: [], link: '', notes: '', source: 'manual', group: null, worn: [], added: today() };
}

const FILTERS = [['all', 'All'], ['outer', 'Coats'], ['mid', 'Layers'], ['base', 'Tops'], ['bottom', 'Bottoms'], ['shoes', 'Shoes'], ['acc', 'Accessories']];

function renderCloset() {
  setTitle('Closet');
  const q = closetSearch.toLowerCase();
  const list = S.items.filter(i => !i.todo).filter(i => {
    const slot = slotOf(i);
    const okF = closetFilter === 'all' || slot === closetFilter || (closetFilter === 'acc' && ['scarf', 'hat', 'gloves', 'other'].includes(slot)) || (closetFilter === 'bottom' && ['bottom', 'legs', 'dress'].includes(slot));
    const okQ = !q || [i.name, i.brand, i.line, i.colourName].join(' ').toLowerCase().includes(q);
    return okF && okQ;
  });
  const groupCount = g => g ? S.items.filter(i => i.group === g).length : 1;
  const todo = S.items.filter(i => i.todo);
  main().innerHTML = `
    ${todo.length ? `<div class="card todo"><h3>To finish (${todo.length})</h3><p class="fine">Saved for later. Not used in outfits until finished.</p>
      ${todo.map(i => `<a class="pick" href="#quick/${esc(i.id)}">${thumb(i)}<span><b>${esc(i.name || 'New item')}</b><small>${esc(i.brand || i.link || '')}</small></span></a>`).join('')}</div>` : ''}
    <div class="row"><input type="search" id="cSearch" placeholder="Search: camel, Uniqlo, coat" value="${esc(closetSearch)}" class="grow">
    <button class="btn pri" data-go="#add">Add</button></div>
    <div class="chips">${FILTERS.map(([v, l]) => `<button class="chip ${closetFilter === v ? 'on' : ''}" data-filter="${v}">${l}</button>`).join('')}</div>
    <p class="fine">${S.items.length} items · <span class="dot dot-in"></span> in palette <span class="dot dot-neutral"></span> neutral <span class="dot dot-off"></span> outside <span class="dot dot-avoid"></span> away from face</p>
    ${list.length ? `<div class="grid">${list.map(i => `<a class="tile" href="#item/${esc(i.id)}">${thumb(i, 'tileimg')}
      <span class="tname">${fitDot(i)}${esc(i.name || 'Unnamed')}</span>
      <span class="tsub">${esc(i.brand || '')}${(i.qty || 1) > 1 ? ' · ×' + i.qty : ''}${groupCount(i.group) > 1 ? ' · ' + groupCount(i.group) + ' colours' : ''}</span></a>`).join('')}</div>`
      : `<div class="card empty"><h3>${S.items.length ? 'Nothing matches' : 'Start your closet'}</h3><p>${S.items.length ? 'Try another filter.' : 'Add clothes one by one, scan care labels, or import a file I rated for you in Claude.'}</p></div>`}`;
}

function renderItem(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return go('#closet');
  setTitle(i.name || 'Item');
  const cat = CATEGORIES.find(c => c.id === i.cat) || {};
  const fit = paletteFit(i.colour);
  const bar = v => '▮'.repeat(v || 0) + '▯'.repeat(5 - (v || 0));
  const siblings = i.group ? S.items.filter(x => x.group === i.group && x.id !== i.id) : [];
  const link = /^https?:\/\//.test(i.link || '') ? i.link : '';
  main().innerHTML = `
    <div class="card">
      ${photoCache[i.id] ? `<div class="photo"><img id="itemPhoto" src="${photoCache[i.id]}" alt=""><p class="fine">Tap the fabric to read its colour.</p></div>` : `<div class="bigswatch" style="background:${esc(i.colour || '#ccc')}"></div>`}
      <h3>${esc(i.name || 'Unnamed')}</h3>
      <p class="muted">${esc([i.brand, i.line, cat.name, i.size && 'size ' + i.size].filter(Boolean).join(' · '))}${(i.qty || 1) > 1 ? ' · ×' + i.qty : ''}</p>
      <p class="fine">${esc(layerText(i))}</p>
      <p><span class="dot dot-${fit}"></span> ${esc(i.colourName || 'No colour')} · ${esc(FIT_LABEL[fit])}${cat.face && fit === 'avoid' ? ' (wear it away from your face, or with a scarf in your colours)' : ''}</p>
    </div>
    <div class="card"><h3>Ratings</h3>
      <div class="ratings">
        <span>Warmth</span><b>${bar(i.warmth)}</b><span>Breathability</span><b>${bar(i.breath)}</b><span>Comfort</span><b>${bar(i.comfort)}</b>
        <span>Formality</span><b>${esc(i.formal)}</b><span>Wind</span><b>${LEVEL[i.wind || 0]}</b><span>Rain</span><b>${LEVEL[i.rain || 0]}</b>
        ${i.cat === 'shoes' ? `<span>Snow</span><b>${LEVEL[i.snow || 0]}</b><span>For</span><b>${esc((i.activity || []).join(', ') || 'anything')}</b>` : ''}
      </div>
      <p class="fine">${i.source === 'claude' ? 'Rated by Claude. ' : ''}${esc([i.len, i.fit, i.thick, i.cons, i.hood && 'hood', i.collar && 'high collar', i.twoway && 'two-way zip'].filter(Boolean).join(' · '))}</p>
      ${i.fabric ? `<p class="fine">Fabric: ${esc(i.fabric)}${i.fill ? ' · Fill: ' + esc(i.fill) : ''}</p>` : ''}
      ${i.care ? `<p class="fine">Care: ${esc(i.care)}</p>` : ''}
      ${i.notes ? `<p>${esc(i.notes)}</p>` : ''}
      <p class="fine">Worn ${(i.worn || []).length} times${(i.worn || []).length ? ', last ' + esc(niceDate(i.worn[i.worn.length - 1])) : ''}</p>
    </div>
    ${siblings.length ? `<div class="card"><h3>Other colours</h3>${siblings.map(s => `<a class="pick" href="#item/${esc(s.id)}">${thumb(s)}<span><b>${esc(s.colourName || s.name)}</b></span>${fitDot(s)}</a>`).join('')}</div>` : ''}
    <div class="row wrap">
      <button class="btn pri" data-go="#quick/${esc(i.id)}">Edit tags</button>
      <button class="btn" data-go="#edit/${esc(i.id)}">All details</button>
      <button class="btn" data-dup="${esc(i.id)}">Duplicate</button>
      <button class="btn" data-variant="${esc(i.id)}">Add another colour</button>
      ${link ? `<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Open shop page</a>` : ''}
      <button class="btn danger" data-del="${esc(i.id)}">Delete</button>
    </div>`;
}

function renderAdd() {
  setTitle('Add clothes');
  main().innerHTML = `
    <div class="card"><h3>Quick add with tags</h3>
      <p class="muted">Tap what it is and what it's made of. I work out the layer and ratings.</p>
      <button class="btn pri wide" data-go="#quick/new">Quick add</button></div>
    <div class="card"><h3>Quick type</h3>
      <form id="quickForm" class="row"><input name="q" class="grow" placeholder="black Uniqlo HEATTECH turtleneck M" required><button class="btn pri">Fill</button></form></div>
    <div class="card"><h3>Scan a care label</h3>
      <p class="muted">Snap the fabric label. I read the materials (English, German and more), then you check them.</p>
      <label class="btn pri file">Take or choose photo<input type="file" accept="image/*" capture="environment" id="labelFile" hidden></label>
      <p class="fine" id="scanStatus">The first scan needs internet to download the text reader, later scans work offline.</p></div>
    <div class="card"><h3>From store links</h3>
      <form id="linkForm"><textarea name="urls" rows="3" placeholder="Paste one link, or several (one per line)" required></textarea>
      <button class="btn pri">Add</button></form>
      <p class="fine">One link opens quick add. Several links go to "To finish" in your closet, to complete later. Tip: in the Zara, H&M or Uniqlo app tap Share, then DressMe.</p></div>
    <div class="card"><h3>Other ways</h3>
      <button class="btn wide" data-go="#edit/new">Fill the form with drop-downs</button>
      <label class="btn wide file">Import a file (rated by Claude, or a backup)<input type="file" accept=".json,application/json" id="importFile" hidden></label>
      ${S.items.length ? `<label>Copy an item I already have <select id="copyFrom"><option value="">Choose…</option>${options(S.items.map(i => [i.id, i.name]), '')}</select></label>` : ''}
    </div>`;
}

// ---------- The item form ----------
// New items start in quick add, with tags guessed from what I already know.
function startDraft(seed) {
  draft = Object.assign(itemDefaults(), seed || {});
  if (draft.line) applyLine(draft, draft.line, true);
  draft.tags = guessTags(draft);
  go('#quick/draft');
}

function applyLine(item, lineName, keepNamed) {
  const l = LINES.find(x => x.name === lineName);
  if (!l) return;
  Object.assign(item, { brand: l.brand, line: l.name, cat: l.cat, thick: l.thick, warmth: l.warmth, breath: l.breath, comfort: l.comfort,
    wind: l.wind || 0, rain: l.rain || 0, cons: l.cons || item.cons, len: l.len || item.len, hood: !!l.hood });
  if (l.fabric && !item.fabric) item.fabric = l.fabric;
  if (!keepNamed || !item.name) item.name = item.name || l.brand + ' ' + l.name;
}

function renderEdit(id) {
  if (id !== 'draft') {
    const found = S.items.find(x => x.id === id);
    if (id === 'new' || !found) { draft = itemDefaults(); }
    else draft = JSON.parse(JSON.stringify(found));
    history.replaceState(null, '', '#edit/draft');
  }
  if (!draft) draft = itemDefaults();
  const d = draft;
  const isNew = !S.items.find(x => x.id === d.id);
  setTitle(isNew ? 'New item' : 'Edit item');
  const lines = LINES.filter(l => !d.brand || l.brand === d.brand);
  const sel = (name, list, v) => `<select name="${name}">${options(list, v)}</select>`;
  const range = (name, label, v) => `<label>${label} <output>${v}</output><input type="range" name="${name}" min="1" max="5" step="1" value="${v}"></label>`;
  const lvl = [[0, 'None'], [1, 'Some'], [2, 'Proof']];
  main().innerHTML = `<form id="itemForm" class="stack">
    <div class="card"><h3>Basics</h3>
      <div class="photoedit">${photoCache[d.id] ? `<img src="${photoCache[d.id]}" alt="">` : `<span class="thumb swatch big" style="background:${esc(d.colour || '#ddd')}"></span>`}
      <label class="btn file">Photo<input type="file" accept="image/*" capture="environment" id="photoFile" hidden></label></div>
      <label>Name <input name="name" value="${esc(d.name)}" placeholder="Camel wool coat" required></label>
      <div class="row"><label>Brand ${sel('brand', [['', 'Choose…']].concat(BRANDS.map(b => [b, b])), d.brand)}</label>
      <label>Product line ${sel('line', [['', 'None']].concat(lines.map(l => [l.name, l.name])), d.line)}</label></div>
      <label>Category ${sel('cat', CATEGORIES.map(c => [c.id, c.name]), d.cat)}</label>
      <div class="row"><label>Colour <input type="color" name="colour" value="${esc(d.colour || '#888888')}"></label>
      <label class="grow">Colour name <input name="colourName" value="${esc(d.colourName)}" placeholder="camel"></label></div>
      <div class="row"><label>Pattern ${sel('pattern', [['plain', 'Plain'], ['striped', 'Striped'], ['checked', 'Checked'], ['print', 'Print']], d.pattern)}</label>
      <label>Size <input name="size" value="${esc(d.size)}" placeholder="M"></label>
      <label>How many <input name="qty" type="number" min="1" max="20" value="${esc(d.qty || 1)}"></label></div>
      <label>Shop link <input name="link" type="url" value="${esc(d.link)}" placeholder="https://"></label>
    </div>
    <div class="card"><h3>Shape and build</h3>
      <div class="row"><label>Length ${sel('len', [['cropped', 'Cropped'], ['hip', 'Hip'], ['thigh', 'Thigh'], ['knee', 'Knee'], ['calf', 'Calf']], d.len)}</label>
      <label>Fit ${sel('fit', [['fitted', 'Fitted'], ['regular', 'Regular'], ['oversized', 'Oversized']], d.fit)}</label></div>
      <div class="row"><label>Thickness ${sel('thick', [['thin', 'Thin'], ['medium', 'Medium'], ['thick', 'Thick']], d.thick)}</label>
      <label>Build ${sel('cons', [['woven', 'Woven'], ['knit', 'Knit'], ['quilted', 'Quilted'], ['padded', 'Padded'], ['down', 'Down-filled'], ['lined', 'Lined']], d.cons)}</label></div>
      <div class="row checks"><label><input type="checkbox" name="hood" ${d.hood ? 'checked' : ''}> Hood</label>
      <label><input type="checkbox" name="collar" ${d.collar ? 'checked' : ''}> High collar</label>
      <label><input type="checkbox" name="twoway" ${d.twoway ? 'checked' : ''}> Two-way zip</label></div>
    </div>
    <div class="card"><h3>Fabric</h3>
      <label>Outer fabric <input name="fabric" value="${esc(d.fabric)}" placeholder="80% wool, 20% polyamide"></label>
      <label>Fill (padded and down items) <input name="fill" value="${esc(d.fill)}" placeholder="90% down, 10% feather"></label>
      <label>Care <input name="care" value="${esc(d.care)}" placeholder="Wash 30 °C, no tumble dryer"></label>
      <button type="button" class="btn" id="estimate">Estimate ratings from fabric and shape</button>
    </div>
    <div class="card"><h3>Ratings</h3>
      ${range('warmth', 'Warmth', d.warmth)}${range('breath', 'Breathability', d.breath)}${range('comfort', 'Comfort', d.comfort)}
      <div class="row"><label>Formality ${sel('formal', [['casual', 'Casual'], ['smart', 'Smart casual'], ['formal', 'Formal']], d.formal)}</label>
      <label>Wind ${sel('wind', lvl, d.wind)}</label><label>Rain ${sel('rain', lvl, d.rain)}</label></div>
      <div class="shoeonly ${d.cat === 'shoes' ? '' : 'hide'}">
        <label>Snow ${sel('snow', lvl, d.snow)}</label>
        <div class="row checks">${SHOE_ACTIVITIES.map(a => `<label><input type="checkbox" name="act_${a}" ${(d.activity || []).includes(a) ? 'checked' : ''}> ${a}</label>`).join('')}</div>
      </div>
      <label>Notes <input name="notes" value="${esc(d.notes)}" placeholder="Runs small, itchy at the neck"></label>
    </div>
    <div class="row sticky"><button class="btn pri grow">Save</button><button type="button" class="btn" data-go="${isNew ? '#closet' : '#item/' + esc(d.id)}">Cancel</button></div>
  </form>`;
}

// Copies what's in the form into my draft object.
function readForm(form) {
  const fd = new FormData(form);
  const d = draft;
  for (const k of ['name', 'brand', 'line', 'cat', 'colour', 'colourName', 'pattern', 'size', 'link', 'len', 'fit', 'thick', 'cons', 'fabric', 'fill', 'care', 'formal', 'notes']) d[k] = fd.get(k) ?? d[k];
  for (const k of ['warmth', 'breath', 'comfort', 'wind', 'rain', 'snow', 'qty']) d[k] = +fd.get(k) || 0;
  d.qty = Math.max(1, d.qty);
  for (const k of ['hood', 'collar', 'twoway']) d[k] = !!fd.get(k);
  d.activity = SHOE_ACTIVITIES.filter(a => fd.get('act_' + a));
  if (d.colour === '#888888' && !d.colourName) d.colour = '';   // colour never chosen
  if (!d.colourName && d.colour) d.colourName = nearestColourName(d.colour);
}

function onEditInput(e) {
  const form = e.target.closest('#itemForm');
  if (!form) return false;
  const el = e.target;
  if (el.type === 'range') el.previousElementSibling.textContent = el.value;
  if (el.name === 'cat') form.querySelector('.shoeonly').classList.toggle('hide', el.value !== 'shoes');
  if (el.name === 'colour') form.colourName.value = nearestColourName(el.value);
  if (el.name === 'brand' && e.type === 'change') { readForm(form); draft.line = ''; renderEdit('draft'); }
  if (el.name === 'line' && e.type === 'change' && el.value) { readForm(form); applyLine(draft, el.value, true); renderEdit('draft'); }
  return true;
}

async function onEditChangeFile(e) {
  if (e.target.id !== 'photoFile' || !e.target.files[0]) return false;
  const quick = $('#quickAdd');
  if (quick) readQuick(quick); else readForm($('#itemForm'));
  draft._photo = await shrinkPhoto(e.target.files[0]);
  photoCache[draft.id] = draft._photo;
  if (quick) renderQuick('draft'); else renderEdit('draft');
  return true;
}

async function saveDraft(form) {
  readForm(form);
  const d = draft;
  d.todo = false;
  d.override = true;   // ratings from the full form count as my own
  if (d._photo) { await setPhoto(d.id, d._photo); delete d._photo; }
  const idx = S.items.findIndex(x => x.id === d.id);
  if (idx >= 0) S.items[idx] = d; else S.items.push(d);
  save();
  draft = null;
  toast('Saved');
  go('#item/' + d.id);
}

function duplicateItem(id, asVariant) {
  const src = S.items.find(x => x.id === id);
  if (!src) return;
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = newId(); copy.worn = []; copy.added = today();
  if (asVariant) {
    src.group = src.group || src.id;
    copy.group = src.group;
    copy.colour = ''; copy.colourName = '';
    copy.name = src.name.replace(new RegExp('^' + (src.colourName || '###') + '\\s*', 'i'), '');
  } else copy.name = src.name + ' (copy)';
  draft = copy;
  save();
  go('#edit/draft');
}

// ---------- Label scanning with Tesseract.js (runs on the phone) ----------
let ocrWorker = null;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function scanLabel(file) {
  const status = $('#scanStatus');
  try {
    status.textContent = 'Loading the text reader…';
    if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js');
    if (!ocrWorker) ocrWorker = await Tesseract.createWorker(['eng', 'deu']);
    status.textContent = 'Reading the label…';
    const { data } = await ocrWorker.recognize(file);
    const parsed = parseFabric(data.text);
    status.textContent = 'Done. Check the fabric below.';
    const seed = {
      fabric: fabricToText(parsed.shell.concat(parsed.lining)),
      fill: fabricToText(parsed.fill),
      care: parsed.care.join(', '),
      notes: parsed.shell.length ? '' : 'Label text: ' + data.text.replace(/\s+/g, ' ').slice(0, 160),
      source: 'scan'
    };
    if (parsed.fill.length) seed.cons = 'down';
    startDraft(seed);
  } catch (err) {
    console.warn(err);
    status.textContent = 'Could not read the label. Are you online for the first scan? You can type the fabric in the form instead.';
  }
}

// ---------- Import and export ----------
async function importFile(file) {
  let data;
  try { data = JSON.parse(await readFileText(file)); } catch (e) { toast('That file isn\'t a DressMe file.'); return; }
  if (data.backup && data.state) {
    if (!confirm('Replace everything on this phone with this backup?')) return;
    S = Object.assign(freshState(), data.state);
    for (const [id, url] of Object.entries(data.photos || {})) await setPhoto(id, url);
    save(); toast('Backup restored'); go('#closet'); return;
  }
  const items = Array.isArray(data) ? data : data.items;
  if (!Array.isArray(items)) { toast('No items found in that file.'); return; }
  let n = 0;
  for (const raw of items) {
    const it = Object.assign(itemDefaults(), raw, { id: newId(), worn: [] });
    if (!CATEGORIES.find(c => c.id === it.cat)) it.cat = 'other';
    if (!raw.source) it.source = 'claude';
    if (raw.warmth != null) it.override = true;   // keep the ratings from the file
    if (!it.colourName && it.colour) it.colourName = nearestColourName(it.colour);
    S.items.push(it); n++;
  }
  save(); toast(n + ' items imported'); go('#closet');
}

async function exportBackup() {
  const photos = await dbAllPhotos();
  downloadFile('dressme-backup-' + today() + '.json', JSON.stringify({ dressme: 1, backup: true, state: S, photos }));
}

function nameFromLink(url) {
  // Guess brand and name from a product address, e.g. zara.com/at/en/wool-blend-coat-p01234.html
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase().replace(/^www\d*\./, '');
    const brand = BRANDS.find(b => b !== 'Other' && host.split('.').some(part => part === b.toLowerCase().replace(/[^a-z]/g, ''))) || '';
    const parts = decodeURIComponent(u.pathname).split('/').filter(Boolean)
      .map(p => p.replace(/\.(html?|aspx)$/, '').replace(/^productpage\./, ''))
      .filter(p => /[a-z]{3,}/i.test(p) && !/^(p|product|products|productpage|de|en|at|de_at|en_at|eu|women|damen|men|herren|shop|prd|item)$/i.test(p));
    const words = (parts.pop() || '').split(/[-_.\s]+/).filter(w => w && !/\d/.test(w));
    return { brand, name: words.join(' ').replace(/^\w/, c => c.toUpperCase()) };
  } catch (e) { return { brand: '', name: '' }; }
}
