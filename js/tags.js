// tags.js
// Quick add with tags. Instead of filling in ratings, I tap what the item is
// (type, material, how thick, fit, extras) and the app works out the layer and ratings.
// "Adjust ratings" lets me override them; then tags stop changing the ratings.

const TAG_TYPES = [
  { id: 'tee',        name: 'T-shirt',      cat: 'base',     formal: 'casual' },
  { id: 'longsleeve', name: 'Long-sleeve',  cat: 'base',     formal: 'casual' },
  { id: 'thermal',    name: 'Thermal top',  cat: 'thermal',  formal: 'casual', fit: 'fitted' },
  { id: 'shirt',      name: 'Shirt/blouse', cat: 'shirt',    formal: 'smart' },
  { id: 'jumper',     name: 'Jumper',       cat: 'jumper',   formal: 'smart',  cons: 'knit' },
  { id: 'cardigan',   name: 'Cardigan',     cat: 'jumper',   formal: 'smart',  cons: 'knit' },
  { id: 'hoodie',     name: 'Hoodie',       cat: 'jumper',   formal: 'casual', hood: true },
  { id: 'fleece',     name: 'Fleece',       cat: 'fleece',   formal: 'casual', mat: 'fleece' },
  { id: 'vest',       name: 'Vest/gilet',   cat: 'vest',     formal: 'casual' },
  { id: 'jacket',     name: 'Jacket',       cat: 'jacket',   formal: 'casual', len: 'hip' },
  { id: 'blazer',     name: 'Blazer',       cat: 'jacket',   formal: 'formal', len: 'hip' },
  { id: 'coat',       name: 'Coat',         cat: 'coat',     formal: 'smart',  len: 'thigh' },
  { id: 'parka',      name: 'Parka',        cat: 'coat',     formal: 'casual', len: 'thigh', hood: true },
  { id: 'dress',      name: 'Dress',        cat: 'dress',    formal: 'smart' },
  { id: 'trousers',   name: 'Trousers',     cat: 'trousers', formal: 'smart' },
  { id: 'jeans',      name: 'Jeans',        cat: 'trousers', formal: 'casual', mat: 'denim' },
  { id: 'skirt',      name: 'Skirt',        cat: 'skirt',    formal: 'smart' },
  { id: 'leggings',   name: 'Leggings/thermals', cat: 'leggings', formal: 'casual', fit: 'fitted' },
  { id: 'boots',      name: 'Boots',        cat: 'shoes',    formal: 'smart',  activity: ['walking', 'office'] },
  { id: 'trainers',   name: 'Trainers',     cat: 'shoes',    formal: 'casual', activity: ['walking', 'running'] },
  { id: 'smartshoes', name: 'Smart shoes',  cat: 'shoes',    formal: 'formal', activity: ['office', 'evening'] },
  { id: 'hikingboots',name: 'Hiking boots', cat: 'shoes',    formal: 'casual', activity: ['hiking', 'walking'] },
  { id: 'scarf',      name: 'Scarf',        cat: 'scarf',    formal: 'smart' },
  { id: 'hat',        name: 'Hat',          cat: 'hat',      formal: 'casual' },
  { id: 'gloves',     name: 'Gloves',       cat: 'gloves',   formal: 'casual' }
];

// Material tag -> fibre id in data.js
const TAG_MATS = [
  ['cotton', 'Cotton', 'cotton'], ['merino', 'Merino', 'wool'], ['wool', 'Wool', 'wool'], ['cashmere', 'Cashmere', 'cashmere'],
  ['down', 'Down', 'down'], ['fleece', 'Fleece', 'fleece'], ['polyester', 'Polyester', 'polyester'], ['nylon', 'Nylon', 'polyamide'],
  ['linen', 'Linen', 'linen'], ['silk', 'Silk', 'silk'], ['denim', 'Denim', 'denim'], ['leather', 'Leather', 'leather'], ['viscose', 'Viscose', 'viscose']
];
const TAG_FEEL = [['thin', 'Thin'], ['medium', 'Medium'], ['thick', 'Chunky']];
const TAG_FIT = [['fitted', 'Fitted'], ['regular', 'Regular'], ['oversized', 'Oversized']];
const TAG_EXTRAS = [['hood', 'Hood'], ['collar', 'High collar'], ['lined', 'Lined'], ['padded', 'Padded'],
  ['long', 'Knee-length'], ['waterproof', 'Waterproof'], ['windproof', 'Windproof']];

function emptyTags() { return { type: '', mats: [], feel: 'medium', fit: 'regular', extras: [] }; }

// Turns my tags into item fields and ratings.
function applyTags(item) {
  const t = item.tags || emptyTags();
  const type = TAG_TYPES.find(x => x.id === t.type);
  if (type) {
    item.cat = type.cat;
    item.formal = type.formal;
    if (type.activity) item.activity = type.activity.slice();
  }
  item.thick = t.feel || 'medium';
  item.fit = t.fit || (type && type.fit) || 'regular';
  const ex = t.extras || [];
  item.hood = ex.includes('hood') || !!(type && type.hood);
  item.collar = ex.includes('collar');
  item.len = ex.includes('long') ? 'knee' : (type && type.len) || 'hip';

  // Materials: split evenly unless a scanned label already gave exact percentages.
  let mats = (t.mats || []).slice();
  if (!mats.length && type && type.mat) mats = [type.mat];
  const fibres = [...new Set(mats.map(m => (TAG_MATS.find(x => x[0] === m) || [])[2]).filter(Boolean))];
  const isDown = fibres.includes('down');
  const shellFibres = fibres.filter(f => f !== 'down');
  if (item.source !== 'scan' || !item.fabric) {
    const share = shellFibres.length ? Math.round(100 / shellFibres.length) : 0;
    item.fabric = shellFibres.map(f => share + '% ' + f).join(', ') || (isDown ? '100% polyamide' : '');
    item.fill = isDown ? '90% down, 10% feather' : '';
  }
  item.cons = isDown ? 'down' : ex.includes('padded') ? 'padded' : ex.includes('lined') ? 'lined'
    : (type && type.cons) || (['jumper', 'cardigan'].includes(t.type) ? 'knit' : 'woven');

  if (!item.override) {
    Object.assign(item, estimateRatings(item));
    if (item.cat === 'shoes') {
      // Shoes: warmth from material and feel; boots are warmer.
      item.warmth = clamp((t.feel === 'thick' ? 3 : t.feel === 'thin' ? 1 : 2) + (['boots', 'hikingboots'].includes(t.type) ? 1 : 0) + (ex.includes('lined') ? 1 : 0), 1, 5);
      item.snow = ['boots', 'hikingboots'].includes(t.type) ? (ex.includes('waterproof') ? 2 : 1) : 0;
    }
    if (ex.includes('waterproof')) { item.rain = 2; item.wind = Math.max(item.wind, 1); }
    if (ex.includes('windproof')) item.wind = 2;
    if (!item.comfort) item.comfort = 3;
  }
  return item;
}

// One sentence explaining what the item is in an outfit.
function layerText(item) {
  const slot = slotOf(item);
  const role = { base: 'Base layer, worn next to the skin', mid: 'Mid layer, for warmth indoors and under a coat',
    outer: 'Outer layer, keeps out cold, wind and rain', bottom: 'Bottom', legs: 'Under-layer for your legs',
    dress: 'Dress', shoes: 'Shoes', scarf: 'Accessory: scarf', hat: 'Accessory: hat', gloves: 'Accessory: gloves' }[slot] || 'Other';
  const bits = ['warmth ' + item.warmth + '/5'];
  if (item.breath >= 4) bits.push('very breathable'); else if (item.breath <= 2) bits.push('not very breathable');
  if (item.wind === 2) bits.push('windproof'); else if (item.wind === 1) bits.push('wind-resistant');
  if (item.rain === 2) bits.push('waterproof'); else if (item.rain === 1) bits.push('water-repellent');
  if (item.cat === 'shoes' && item.snow) bits.push(item.snow === 2 ? 'snow-proof' : 'OK in light snow');
  return role + ' · ' + bits.join(' · ');
}

// Guess tags from what I already know (quick type, a scanned label, a store link name).
function guessTags(item) {
  const t = emptyTags();
  const text = (item.name + ' ' + (item.line || '')).toLowerCase();
  const byWord = TAG_TYPES.slice().sort((a, b) => b.name.length - a.name.length)
    .find(x => text.includes(x.name.toLowerCase().split('/')[0]) || text.includes(x.id));
  t.type = byWord ? byWord.id : (TAG_TYPES.find(x => x.cat === item.cat) || {}).id || '';
  if (/turtleneck|heattech|thermal/.test(text) && !['jumper', 'cardigan'].includes(t.type)) t.type = 'thermal';
  const parsed = parseFabric(item.fabric || '').shell.concat(parseFabric(item.fill || '').shell, parseFabric(item.fill || '').fill);
  for (const f of parsed) {
    const tag = (TAG_MATS.find(m => m[2] === f.id && m[0] !== 'merino') || [])[0];
    if (tag && !t.mats.includes(tag)) t.mats.push(tag);
  }
  if (/merino/.test(text)) t.mats = t.mats.filter(m => m !== 'wool').concat('merino');
  if (/down/.test(text) && !t.mats.includes('down')) t.mats.push('down');
  if (/chunky|thick/.test(text)) t.feel = 'thick';
  if (/thin|light/.test(text)) t.feel = 'thin';
  if (item.len === 'knee' || /long/.test(text)) t.extras.push('long');
  if (item.hood || /hood|kapuze/.test(text)) t.extras.push('hood');
  return t;
}

// ---------- The quick add screen ----------
function renderQuick(id) {
  if (id && id !== 'draft') {
    const found = S.items.find(x => x.id === id);
    draft = found ? JSON.parse(JSON.stringify(found)) : Object.assign(itemDefaults(), { tags: emptyTags() });
    history.replaceState(null, '', '#quick/draft');
  }
  if (!draft) draft = Object.assign(itemDefaults(), { tags: emptyTags() });
  const d = draft;
  if (!d.tags) {
    d.tags = guessTags(d);
    // An item saved before tags existed keeps its ratings: treat them as my own.
    if (S.items.find(x => x.id === d.id)) d.override = true;
  }
  applyTags(d);
  setTitle(d.todo ? 'Finish item' : 'Quick add');
  const chips = (group, list, multi) => `<div class="chips wrapchips" role="group">${list.map(([v, l]) => {
    const on = multi ? (d.tags[group] || []).includes(v) : d.tags[group] === v;
    return `<button type="button" class="chip ${on ? 'on' : ''}" data-tag="${group}" data-v="${v}" data-multi="${multi ? 1 : ''}">${esc(l)}</button>`;
  }).join('')}</div>`;
  const lvl = [[0, 'None'], [1, 'Some'], [2, 'Proof']];
  const range = (name, label, v) => `<label>${label} <output>${v}</output><input type="range" name="${name}" min="1" max="5" step="1" value="${v}" data-ov="1"></label>`;
  main().innerHTML = `<form id="quickAdd" class="stack">
    <div class="card">
      <div class="photoedit">${photoCache[d.id] ? `<img id="quickPhoto" src="${photoCache[d.id]}" alt="">` : `<span class="thumb swatch big" style="background:${esc(d.colour || '#ddd')}"></span>`}
        <div><label class="btn file">Photo<input type="file" accept="image/*" capture="environment" id="photoFile" hidden></label>
        ${photoCache[d.id] ? '<p class="fine">Tap the photo to read the colour.</p>' : ''}</div></div>
      <label>Name <input name="name" value="${esc(d.name)}" placeholder="Olive wool coat" required></label>
      <div class="row"><label>Colour <input type="color" name="colour" value="${esc(d.colour || '#888888')}"></label>
      <label class="grow">Colour name <input name="colourName" value="${esc(d.colourName)}" placeholder="olive"></label></div>
    </div>
    <div class="card"><h3>What is it?</h3>${chips('type', TAG_TYPES.map(x => [x.id, x.name]), false)}</div>
    <div class="card"><h3>Material</h3>${chips('mats', TAG_MATS.map(x => [x[0], x[1]]), true)}
      <h3>Thickness</h3>${chips('feel', TAG_FEEL, false)}
      <h3>Fit</h3>${chips('fit', TAG_FIT, false)}
      <h3>Extras</h3>${chips('extras', TAG_EXTRAS, true)}</div>
    <div class="card explain"><b>${esc(d.tags.type ? layerText(d) : 'Pick what it is, and I\'ll tell you which layer it makes.')}</b>
      ${d.override ? '<p class="fine">Using your own ratings. <button type="button" class="linkbtn" id="resetOverride">Go back to the tag ratings</button></p>' : ''}
      <details ${d.override ? 'open' : ''}><summary>Adjust ratings</summary>
        ${range('warmth', 'Warmth', d.warmth)}${range('breath', 'Breathability', d.breath)}${range('comfort', 'Comfort', d.comfort)}
        <div class="row"><label>Wind <select name="wind" data-ov="1">${options(lvl, d.wind)}</select></label><label>Rain <select name="rain" data-ov="1">${options(lvl, d.rain)}</select></label>
        ${d.cat === 'shoes' ? `<label>Snow <select name="snow" data-ov="1">${options(lvl, d.snow)}</select></label>` : ''}</div>
        <label>Formality <select name="formal" data-ov="1">${options([['casual', 'Casual'], ['smart', 'Smart casual'], ['formal', 'Formal']], d.formal)}</select></label>
      </details></div>
    <div class="card"><div class="row"><label>Brand <select name="brand">${options([['', 'Choose…']].concat(BRANDS.map(b => [b, b])), d.brand)}</select></label>
      <label>Size <input name="size" value="${esc(d.size)}" placeholder="M"></label><label>How many <input name="qty" type="number" min="1" max="20" value="${esc(d.qty || 1)}"></label></div>
      <label>Shop link <input name="link" type="url" value="${esc(d.link)}" placeholder="https://"></label></div>
    <div class="row sticky wrap"><button class="btn pri grow">Save</button>
      <button type="button" class="btn" id="saveLater">Save for later</button>
      <button type="button" class="btn" id="moreDetails">More details</button></div>
  </form>`;
}

// Reads the plain inputs of the quick add form into my draft.
function readQuick(form) {
  const fd = new FormData(form);
  for (const k of ['name', 'colour', 'colourName', 'brand', 'size', 'link']) if (fd.has(k)) draft[k] = fd.get(k);
  draft.qty = Math.max(1, +fd.get('qty') || 1);
  if (draft.override) {
    for (const k of ['warmth', 'breath', 'comfort', 'wind', 'rain', 'snow']) if (fd.has(k)) draft[k] = +fd.get(k);
    if (fd.has('formal')) draft.formal = fd.get('formal');
  }
  if (draft.colour === '#888888' && !draft.colourName) draft.colour = '';   // colour never chosen
  if (!draft.colourName && draft.colour) draft.colourName = nearestColourName(draft.colour);
}

function onQuickClick(e) {
  const form = $('#quickAdd');
  if (!form) return false;
  const t = e.target.closest('[data-tag],#saveLater,#moreDetails,#resetOverride,#quickPhoto');
  if (!t) return false;
  readQuick(form);
  if (t.dataset.tag) {
    const g = t.dataset.tag, v = t.dataset.v;
    if (t.dataset.multi) {
      const list = draft.tags[g] || [];
      draft.tags[g] = list.includes(v) ? list.filter(x => x !== v) : list.concat(v);
    } else draft.tags[g] = draft.tags[g] === v && g === 'type' ? '' : v;
    const y = window.scrollY;
    renderQuick('draft');
    window.scrollTo(0, y);
  }
  if (t.id === 'resetOverride') { draft.override = false; renderQuick('draft'); }
  if (t.id === 'quickPhoto') {
    const r = t.getBoundingClientRect();
    draft.colour = sampleColour(t, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    draft.colourName = nearestColourName(draft.colour);
    renderQuick('draft'); toast('Colour: ' + draft.colourName);
  }
  if (t.id === 'saveLater') { draft.todo = true; finishQuick(); }
  if (t.id === 'moreDetails') { applyTags(draft); go('#edit/draft'); }
  return true;
}

function onQuickInput(e) {
  const form = e.target.closest('#quickAdd');
  if (!form) return false;
  const el = e.target;
  if (el.dataset.ov && !draft.override) { draft.override = true; }
  if (el.type === 'range') el.previousElementSibling.textContent = el.value;
  if (el.name === 'colour') form.colourName.value = nearestColourName(el.value);
  return true;
}

async function finishQuick() {
  readQuick($('#quickAdd'));
  applyTags(draft);
  if (!draft.todo && !draft.tags.type) { toast('Pick what it is first, or use Save for later.'); draft.todo = false; return; }
  if (draft._photo) { await setPhoto(draft.id, draft._photo); delete draft._photo; }
  const done = draft;
  const idx = S.items.findIndex(x => x.id === done.id);
  if (idx >= 0) S.items[idx] = done; else S.items.push(done);
  save();
  draft = null;
  toast(done.todo ? 'Saved to finish later' : 'Saved');
  go(done.todo ? '#closet' : '#item/' + done.id);
}

// Several links at once: each becomes an unfinished item in the closet's to-do list.
function addLinks(text) {
  const links = (text.match(/https?:\/\/\S+/g) || []);
  for (const url of links) {
    const g = nameFromLink(url);
    S.items.push(Object.assign(itemDefaults(), { name: g.name || 'New item', brand: g.brand, link: url, todo: true, cat: 'other', tags: emptyTags() }));
  }
  save();
  return links.length;
}
