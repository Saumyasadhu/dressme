// today.js
// The Today screen: pick the day, place and what I'm doing, see the weather and my outfit.

let todayDate = today();

function planFor(date) {
  const p = S.plans[date] || {};
  // A trip covering this date sets the place automatically.
  const trip = S.trips.find(t => date >= t.start && date <= t.end);
  return {
    placeId: p.placeId || (trip && trip.placeId) || (S.me.followMe && S.here && date <= today(1) ? 'here' : (homePlace() || {}).id),
    dayType: dayTypeById(p.dayType || (trip ? (HOLIDAY_TYPES.find(h => h.id === trip.type) || {}).day : null) || 'office').id,
    manual: p.manual || null
  };
}

function setPlan(date, change) {
  S.plans[date] = Object.assign({}, S.plans[date], change);
  save();
}

// When there's no forecast (offline and nothing saved, or too far ahead) I can type the basics.
function manualSummary(date, m) {
  const hours = [7, 10, 13, 16, 19].map(h => ({
    h, temp: h === 13 || h === 16 ? m.max : m.min, feels: h === 13 || h === 16 ? m.max : m.min,
    pp: m.rain ? 70 : 0, rain: m.rain ? 1 : 0, snow: m.snow ? 0.5 : 0, wind: m.wind ? 35 : 10, gust: m.wind ? 55 : 15, code: 3
  }));
  return { date, hours, code: 3, words: 'Your own numbers', tempMin: m.min, tempMax: m.max, feelsMin: m.min, feelsMax: m.max,
    windMax: m.wind ? 35 : 10, gustMax: m.wind ? 55 : 15, rainMm: m.rain ? 6 : 0, rainProb: m.rain ? 80 : 0, snowCm: m.snow ? 3 : 0, manual: true };
}

async function weatherFor(date, place, manual) {
  if (manual) return manualSummary(date, manual);
  if (!place) return null;
  const f = await getForecast(place);
  return daySummary(f, date);
}

async function renderToday() {
  setTitle('Today');
  const plan = planFor(todayDate);
  const place = placeById(plan.placeId);
  // Follow me: check where I am (quietly, at most every 30 minutes) and redraw if I moved.
  if (S.me.followMe) updateHere().then(moved => { if (moved && location.hash.startsWith('#today')) renderToday(); });
  const placeOpts = (S.me.followMe && S.here ? [['here', 'Where I am: ' + S.here.name]] : []).concat(S.places.map(p => [p.id, p.name]));
  main().innerHTML = `
    <div class="chips" role="group" aria-label="Day">
      <button class="chip ${todayDate === today() ? 'on' : ''}" data-day="${today()}">Today</button>
      <button class="chip ${todayDate === today(1) ? 'on' : ''}" data-day="${today(1)}">Tomorrow</button>
      <label class="chip datechip">Pick date <input type="date" id="pickDate" value="${todayDate}" min="${today()}"></label>
    </div>
    <div class="row">
      <label class="grow">Where
        <select id="tPlace">${placeOpts.length ? options(placeOpts, plan.placeId) : '<option value="">Add a place in Settings</option>'}</select>
      </label>
    </div>
    <div class="chips" role="group" aria-label="What I'm doing">
      ${DAY_TYPES.map(d => `<button class="chip ${plan.dayType === d.id ? 'on' : ''}" data-type="${d.id}">${d.name}</button>`).join('')}
    </div>
    <div id="dayOut"><p class="muted">Checking the weather…</p></div>`;
  renderDayOutput(todayDate, place, plan);
}

async function renderDayOutput(date, place, plan) {
  const box = $('#dayOut');
  if (!S.places.length) {
    box.innerHTML = `<div class="card empty"><h3>Set your home first</h3><p>Add your city in Settings so I can fetch the weather.</p><button class="btn pri" data-go="#settings">Open settings</button></div>`;
    return;
  }
  const w = await weatherFor(date, place, plan.manual);
  if (!w) {
    box.innerHTML = `<div class="card">
      <h3>No forecast for ${esc(niceDate(date))}</h3>
      <p class="muted">You're offline with no saved forecast, or the date is more than 16 days away. Type the basics instead:</p>
      ${manualForm(date)}</div>`;
    return;
  }
  if (!S.items.filter(i => !i.todo).length) {
    box.innerHTML = weatherCard(w, place) + generalCard(generalOutfit(w, place, plan.dayType, null), false)
      + `<div class="card empty"><h3>Add your own clothes</h3><p>Then I'll pick the actual pieces from your closet.</p><button class="btn pri" data-go="#add">Add clothes</button></div>`;
    return;
  }
  const r = dressFor(w, place, plan.dayType, date, {});
  if (date === today()) recordGaps(r, date);
  box.innerHTML = weatherCard(w, place) + generalCard(generalOutfit(w, place, plan.dayType, r), true) + outfitCards(r, w, date);
}

function weatherCard(w, place) {
  const step = w.hours.filter((x, i) => i % 2 === 0);
  const saved = w.manual ? 'Your own numbers' : 'Forecast saved ' + new Date(w.savedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `<div class="card weather">
    <div class="wtop">
      ${weatherIcon(w.code)}<div><div class="big">${round(w.tempMin)}° to ${round(w.tempMax)}°</div>
      <div class="muted">${esc(w.words)} · feels ${round(w.feelsMin)}° to ${round(w.feelsMax)}° · ${esc(place ? place.name : '')}</div></div>
    </div>
    <div class="hours">${step.map(x => `<div><b>${pad(x.h)}</b><span>${round(x.feels)}°</span><small>${x.pp >= 40 ? x.pp + '%' : round(x.wind) + ' km/h'}</small></div>`).join('')}</div>
    <div class="fine">${esc(saved)} · Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a></div>
    ${w.manual ? `<button class="btn small" data-clearmanual="${esc(w.date)}">Use the forecast again</button>` : ''}
  </div>`;
}

// ---------- Layers ----------
// Layers are numbered from the skin outwards: base, mid, outer, then bottoms, under-layers and shoes.
const LAYER_ORDER = ['base', 'dress', 'mid', 'outer', 'bottom', 'legs', 'shoes'];
const LAYER_NAME = { base: 'Base', dress: 'Dress', mid: 'Mid', outer: 'Outer', bottom: 'Bottoms', legs: 'Under', shoes: 'Shoes' };
const ACC_SLOTS = ['scarf', 'hat', 'gloves'];

function numberLayers(slots) {
  const nums = {};
  LAYER_ORDER.filter(s => slots.includes(s)).forEach((s, i) => { nums[s] = i + 1; });
  return nums;
}

// The general outfit: types of clothing, numbered like my layers, marked against my closet.
function generalCard(rows, withCloset) {
  const mark = r => !withCloset ? '' : r.status === 'have' ? `<span class="tag tag-have">You have: ${esc(r.item.name)}</span>`
    : r.status === 'notquite' ? `<span class="tag tag-not">Not quite: ${esc(r.item.name)}</span>`
    : `<span class="tag tag-miss">Missing</span>`;
  const layers = rows.filter(r => !ACC_SLOTS.includes(r.slot)).sort((a, b) => LAYER_ORDER.indexOf(a.slot) - LAYER_ORDER.indexOf(b.slot));
  const accs = rows.filter(r => ACC_SLOTS.includes(r.slot));
  const nums = numberLayers(layers.map(r => r.slot));
  return `<div class="card general"><h3>What to wear</h3>${dressedFor(rows)}
    ${layers.map(r => `<div class="layer">${num(nums[r.slot])}${clothIcon(r.slot === 'bottom' ? 'trousers' : r.slot === 'legs' ? 'leggings' : r.slot === 'outer' ? 'coat' : r.slot === 'mid' ? 'jumper' : r.slot, '')}
      <div class="ltext"><small>${LAYER_NAME[r.slot] || ''}</small><b>${esc(r.text)}</b>${mark(r)}</div></div>`).join('')}
    ${rows.note ? `<p class="fine">${esc(rows.note)}</p>` : ''}
    ${accs.length ? `<div class="accline"><small>Accessories</small><div class="accitems">${accs.map(r => `<span>${esc(r.text)}${withCloset && r.status !== 'have' ? ' <span class="tag tag-miss">Missing</span>' : ''}</span>`).join('')}</div></div>` : ''}
  </div>`;
}

// One line saying which hours the outfit is for, and if moving warms me up.
function dressedFor(x) {
  if (!x.window) return '';
  return `<p class="fine">For ${esc(windowLabel(x.window))}: feels ${round(x.feels[0])}° to ${round(x.feels[1])}°${x.warmer ? ', and moving keeps you about ' + x.warmer + '° warmer' : ''}.</p>`;
}

function num(n) { return `<span class="num">${n || ''}</span>`; }

function layersCard(r) {
  const all = r.inside.concat(r.outside).filter(x => !ACC_SLOTS.includes(x.slot))
    .sort((a, b) => LAYER_ORDER.indexOf(a.slot) - LAYER_ORDER.indexOf(b.slot));
  const nums = numberLayers(all.map(x => x.slot));
  // Warmth bar: what each body layer adds, against what the weather asks for.
  const need = r.needs.warmthNeed;
  const parts = all.filter(x => ['base', 'dress', 'mid', 'outer', 'legs'].includes(x.slot))
    .map(x => ({ w: (x.item.warmth || 2) * (x.slot === 'legs' ? 0.3 : 1), c: x.item.colour || 'var(--band)', n: nums[x.slot] }));
  const accW = r.outside.filter(x => ACC_SLOTS.includes(x.slot)).length ? 1 : 0;
  if (accW) parts.push({ w: accW, c: 'var(--hi)', n: 'acc' });
  const have = parts.reduce((t, p) => t + p.w, 0);
  const scale = Math.max(need, have, 1);
  const bar = parts.map(p => `<span style="width:${(p.w / scale * 100).toFixed(1)}%;background:${esc(p.c)}" title="${p.n === 'acc' ? 'Accessories' : 'Layer ' + p.n}"></span>`).join('')
    + (have < need ? `<span class="short" style="width:${((need - have) / scale * 100).toFixed(1)}%"></span>` : '');
  const caption = need < 0.5 ? 'Warm day: light layers are plenty.'
    : have >= need ? 'Warm enough: your layers give ' + round(have) + ' of the ' + round(need) + ' warmth points this weather needs.'
    : 'A little short: ' + round(have) + ' of ' + round(need) + ' warmth points. Add a warmer layer if you can.';
  return `<div class="card"><h3>Your layers</h3>${dressedFor(r)}
    ${all.map(x => `<a class="layer" href="#item/${esc(x.item.id)}">${num(nums[x.slot])}${itemPic(x.item)}
      <div class="ltext"><small>${LAYER_NAME[x.slot] || ''}${x.why ? ' · ' + esc(x.why) : ''}</small><b>${esc(x.item.name || 'Unnamed')}</b></div>${fitDot(x.item)}</a>`).join('') || '<p class="muted">Nothing picked.</p>'}
    ${parts.length ? `<div class="wbar">${bar}</div><p class="fine">${esc(caption)}</p>` : ''}
  </div>`;
}

// What comes off indoors and goes back on outside, by layer number.
function offOnCard(r, w) {
  const all = r.inside.concat(r.outside).filter(x => !ACC_SLOTS.includes(x.slot));
  const nums = numberLayers(all.map(x => x.slot));
  const outer = r.outside.filter(x => x.slot === 'outer');
  const accs = r.outside.filter(x => ACC_SLOTS.includes(x.slot)).map(x => x.slot);
  const keep = r.inside.filter(x => ['base', 'dress', 'mid'].includes(x.slot)).map(x => nums[x.slot]).sort();
  const off = outer.map(x => nums[x.slot] + ' ' + (x.item.name || 'coat')).concat(accs);
  if (!off.length) return `<div class="card"><h3>Take off, put on</h3><p class="muted">Nothing to take off: same outfit inside and out.</p></div>`;
  const mid = r.inside.find(x => x.slot === 'mid');
  const morning = w.hours.filter(x => x.h <= 9), afternoon = w.hours.filter(x => x.h >= 12 && x.h <= 16);
  let later = '';
  if (morning.length && afternoon.length && Math.max(...afternoon.map(x => x.feels)) - Math.min(...morning.map(x => x.feels)) >= 6 && accs.length) {
    later = 'After 13:00 the ' + accs.filter(a => a !== 'gloves').concat(accs.includes('gloves') ? ['gloves'] : []).join(' and ') + ' can go in your bag.';
  }
  return `<div class="card"><h3>Take off, put on</h3><div class="offon">
    <div class="in"><b>Going inside</b>Off: ${esc(off.join(', '))}.<br>Keep on: ${keep.length ? 'layer ' + keep.join(' and ') : 'what you have under'}, chosen for about 21 °C.${mid && (mid.item.warmth || 2) >= 3 ? `<br>Too warm? Layer ${nums.mid} can come off too.` : ''}</div>
    <div class="out"><b>Going outside</b>On: everything, coat closed up${accs.length ? ', plus ' + esc(accs.join(', ')) : ''}.${later ? '<br>' + esc(later) : ''}</div>
  </div></div>`;
}

function accessoriesCard(r, w) {
  if (!r.outside.length && !r.needs.rain && r.tips.some(t => /pop out/.test(t))) return '';   // at home
  const n = r.needs;
  const rows = [];
  const owned = r.outside.filter(x => ACC_SLOTS.includes(x.slot));
  for (const x of owned) rows.push(`<a class="acc" href="#item/${esc(x.item.id)}">${itemPic(x.item)}<span>${esc(x.item.name)}</span></a>`);
  const wanted = { scarf: n.effT < 7 || (n.wind && n.effT < 12), hat: n.effT < 3, gloves: n.effT < 2 };
  for (const slot of ACC_SLOTS) {
    if (wanted[slot] && !owned.find(x => x.slot === slot)) rows.push(`<div class="acc">${clothIcon(slot, '')}<span class="missing">${slot[0].toUpperCase() + slot.slice(1)} missing</span></div>`);
  }
  const wet = w.hours.filter(x => x.pp >= 50 || x.rain >= 0.3);
  if (n.rain) rows.push(`<div class="acc">${clothIcon('umbrella', '')}<span>Umbrella${wet.length ? ', ' + pad(wet[0].h) + ':00 to ' + pad(wet[wet.length - 1].h + 1) + ':00' : ''}</span></div>`);
  const sunny = w.hours.filter(x => x.code <= 1 && x.h >= 10 && x.h <= 16).length >= 3;
  if (sunny) rows.push(`<div class="acc">${clothIcon('sunglasses', '')}<span>Sunglasses, bright day${n.snow || w.snowCm > 0 ? ' and snow glare' : ''}</span></div>`);
  if (!rows.length) return '';
  return `<div class="card"><h3>Accessories</h3><div class="accs">${rows.join('')}</div></div>`;
}

function outfitCards(r, w, date) {
  const gaps = r.gaps.filter(g => !ACC_SLOTS.includes(g.key)).map(g => `<div class="gap"><b>${esc(g.text)}</b>${g.tip ? `<p>${esc(g.tip)}</p>` : ''}
    <button class="btn small" data-hunt="${esc(g.need)}">Shop for ${esc(g.need)}</button></div>`).join('');
  const tips = r.tips.filter(t => !/hat and scarf can go in your bag|Unzip on trams/.test(t));
  return `
    ${layersCard(r)}
    ${offOnCard(r, w)}
    ${accessoriesCard(r, w)}
    ${gaps ? `<div class="card gaps"><h3>Make the best of it</h3>${gaps}</div>` : ''}
    ${tips.length ? `<div class="card"><h3>Tips</h3><ul class="tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    <button class="btn pri wide" data-wore="${esc(date)}" data-ids="${esc(r.inside.concat(r.outside).map(x => x.item.id).join(','))}">I wore this</button>`;
}

function manualForm(date) {
  return `<form class="manual" data-date="${esc(date)}">
    <div class="row"><label>Coldest °C <input name="min" type="number" step="1" value="0" required></label>
    <label>Warmest °C <input name="max" type="number" step="1" value="6" required></label></div>
    <div class="row checks"><label><input type="checkbox" name="rain"> Rain</label><label><input type="checkbox" name="wind"> Windy</label><label><input type="checkbox" name="snow"> Snow</label></div>
    <button class="btn pri">Dress me</button></form>`;
}

function onTodayClick(e) {
  const t = e.target.closest('[data-day],[data-type],[data-wore]');
  if (!t) return false;
  if (t.dataset.day) { todayDate = t.dataset.day; renderToday(); }
  if (t.dataset.type) { setPlan(todayDate, { dayType: t.dataset.type }); renderToday(); }
  if (t.dataset.wore) {
    for (const id of t.dataset.ids.split(',')) {
      const it = S.items.find(i => i.id === id);
      if (it) { it.worn = (it.worn || []).filter(d => d !== t.dataset.wore).concat(t.dataset.wore).slice(-60); }
    }
    save(); toast('Saved. I\'ll rotate these out for a couple of days.');
  }
  return true;
}

function onTodayChange(e) {
  if (e.target.id === 'pickDate' && e.target.value) { todayDate = e.target.value; renderToday(); return true; }
  if (e.target.id === 'tPlace') { setPlan(todayDate, { placeId: e.target.value }); renderToday(); return true; }
  return false;
}

function onManualSubmit(e) {
  const f = e.target.closest('form.manual');
  if (!f) return false;
  e.preventDefault();
  const fd = new FormData(f);
  setPlan(f.dataset.date, { manual: { min: +fd.get('min'), max: +fd.get('max'), rain: !!fd.get('rain'), wind: !!fd.get('wind'), snow: !!fd.get('snow') } });
  route();
  return true;
}
