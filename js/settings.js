// settings.js
// About me (palette, how I feel the cold, home, sizes), places and my data.

let editingWind = null;   // the place whose wind slider is open

function renderSettings() {
  setTitle('Settings');
  const th = S.me.theme || {};
  const cur = currentTheme();
  const s = SEASONS[S.me.season];
  const sw = list => list.map(c => `<span class="sw" style="background:${c}"></span>`).join('');
  main().innerHTML = `
    <div class="card"><h3>About me</h3>
      <label>My colour type <select id="season">${options(Object.entries(SEASONS).map(([k, v]) => [k, v.name]), S.me.season)}</select></label>
      <p class="fine">Best colours</p><div class="swatches">${sw(s.best)}</div>
      <p class="fine">Neutrals</p><div class="swatches">${sw(s.neutrals)}</div>
      <p class="fine">Keep away from my face</p><div class="swatches">${sw(s.avoid)}</div>
      <label>How I feel the cold <select id="cold">${options([['cold', 'I run cold'], ['normal', 'Normal'], ['warm', 'I run warm']], S.me.cold)}</select></label>
      <label>Home <select id="home">${S.places.length ? options(S.places.map(p => [p.id, p.name]), S.me.homeId) : '<option>Add a place below</option>'}</select></label>
      <p class="fine">Sizes (optional, for shopping)</p>
      <div class="row">${['top', 'bottom', 'shoe', 'coat'].map(k => `<label>${k[0].toUpperCase() + k.slice(1)} <input data-size="${k}" value="${esc(S.me.sizes[k] || '')}"></label>`).join('')}</div>
      <p class="fine">All of this stays on this phone.</p>
    </div>
    <div class="card"><h3>Look</h3>
      <label>Colours <select id="themeName">${options(Object.entries(THEMES).map(([k, v]) => [k, v.name + (k === 'season' ? ' (' + SEASONS[S.me.season].name + ')' : '')]), th.name || 'season')}</select></label>
      <div class="swatches" style="margin-top:8px">${[cur.pri, cur.acc, cur.band, cur.hi].map(c => `<span class="sw" style="background:${c}"></span>`).join('')}</div>
      <label>Light or dark <select id="themeMode">${options([['auto', 'Match my phone'], ['light', 'Always light'], ['dark', 'Always dark']], th.mode || 'auto')}</select></label>
      <label>Logo animation <select id="logoMotion">${options([['auto', 'Follow my phone\'s animation setting'], ['on', 'Always play'], ['off', 'Never play']], S.me.logoMotion || 'auto')}</select></label>
      <div class="row"><label>Button colour (optional) <input type="color" id="themeAccent" value="${esc(th.accent || cur.pri)}"></label>
      ${th.accent ? '<button class="btn small" id="resetAccent">Use the palette colour</button>' : ''}</div>
    </div>
    <div class="card"><h3>Places</h3>
      ${S.places.map(p => `<div class="place">
        <div class="row between"><b>${esc(p.name)}</b><span class="muted">${esc(p.country)}</span><button class="btn small" data-delplace="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button></div>
        ${editingWind === p.id
          ? `<label>Warn me about wind from <output>${p.wind}</output> km/h<input type="range" min="10" max="60" step="5" value="${p.wind}" data-wind="${esc(p.id)}"></label>
             <button class="btn small pri" data-setwind="${esc(p.id)}">Set this limit</button>`
          : `<div class="sumline"><span class="muted">Wind warning from ${p.wind} km/h</span><button class="linkbtn" data-editwind="${esc(p.id)}">Change</button></div>`}
      </div>`).join('') || '<p class="muted">No places yet. Add your home city first.</p>'}
      <button class="btn wide" id="useLoc">Use my location</button>
      <form id="placeForm" class="row"><input name="q" class="grow" placeholder="Or search a city: Graz" required><button class="btn pri">Search</button></form>
      <div id="placeResults"></div>
      <label class="check" style="margin-top:10px"><input type="checkbox" id="followMe" ${S.me.followMe ? 'checked' : ''}> Follow me: on Today, use where I am right now</label>
      <p class="fine">Sheltered places can warn earlier (lower number), breezy coastal ones later. Your location is only used on this phone to find the town and its weather.</p>
    </div>
    <div class="card"><h3>My data</h3>
      <p class="muted">Everything is stored only on this phone. Save a backup now and then, and to move to a new phone.</p>
      <div class="row wrap"><button class="btn pri" id="exportBtn">Save backup</button>
      <label class="btn file">Restore or import<input type="file" accept=".json,application/json" id="importFile" hidden></label>
      <button class="btn danger" id="wipeBtn">Delete everything</button></div>
    </div>
    <div class="card"><h3>About</h3>
      <p class="fine">Garmen works offline. Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0). Label reading by Tesseract.js. Place names from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors.</p>
    </div>`;
}

// Returns true straight away if this was the place form; the search itself runs in the background.
function onPlaceSearch(e) {
  if (e.target.id !== 'placeForm') return false;
  e.preventDefault();
  runPlaceSearch(new FormData(e.target).get('q'));
  return true;
}

async function runPlaceSearch(q) {
  const box = $('#placeResults');
  box.innerHTML = '<p class="muted">Searching…</p>';
  try {
    const found = await searchPlaces(q);
    box.innerHTML = found.length ? found.map((p, n) => `<button class="pick plain" data-addplace="${n}"><span><b>${esc(p.name)}</b><small>${esc([p.region, p.country].filter(Boolean).join(', '))}</small></span></button>`).join('')
      : '<p class="muted">No places found.</p>';
    box._found = found;
  } catch (err) {
    box.innerHTML = '<p class="muted">You need internet to search for a place.</p>';
  }
}

function onSettingsClick(e) {
  const t = e.target.closest('[data-addplace],[data-delplace],#exportBtn,#wipeBtn,[data-editwind],[data-setwind],#useLoc,#resetAccent');
  if (!t) return false;
  if (t.dataset.editwind) { editingWind = t.dataset.editwind; renderSettings(); }
  if (t.dataset.setwind) { editingWind = null; save(); renderSettings(); toast('Wind limit set'); }
  if (t.id === 'resetAccent') { S.me.theme = Object.assign({}, S.me.theme, { accent: '' }); save(); applyTheme(); renderSettings(); }
  if (t.id === 'useLoc') addHerePlace(t);
  if (t.dataset.addplace) {
    const p = $('#placeResults')._found[+t.dataset.addplace];
    addPlace(p);
  }
  if (t.dataset.delplace && confirm('Remove this place?')) {
    S.places = S.places.filter(p => p.id !== t.dataset.delplace);
    if (S.me.homeId === t.dataset.delplace) S.me.homeId = (S.places[0] || {}).id || null;
    save(); renderSettings();
  }
  if (t.id === 'exportBtn') exportBackup();
  if (t.id === 'wipeBtn' && confirm('Delete all clothes, places and plans from this phone? This cannot be undone.')) {
    indexedDB.deleteDatabase(DB_NAME);
    location.hash = '#today';
    location.reload();
  }
  return true;
}

function onSettingsChange(e) {
  const el = e.target;
  if (el.id === 'season') { S.me.season = el.value; save(); applyTheme(); renderSettings(); return true; }
  if (el.id === 'themeName' || el.id === 'themeMode' || el.id === 'themeAccent') {
    const key = { themeName: 'name', themeMode: 'mode', themeAccent: 'accent' }[el.id];
    S.me.theme = Object.assign({}, S.me.theme, { [key]: el.value });
    save(); applyTheme(); renderSettings(); return true;
  }
  if (el.id === 'logoMotion') { S.me.logoMotion = el.value; save(); if (el.value !== 'off') dropT(); return true; }
  if (el.id === 'followMe') { S.me.followMe = el.checked; save(); if (el.checked) { hereTried = 0; updateHere(); } return true; }
  if (el.id === 'cold') { S.me.cold = el.value; save(); return true; }
  if (el.id === 'home') { S.me.homeId = el.value; save(); return true; }
  if (el.dataset.size) { S.me.sizes[el.dataset.size] = el.value; save(); return true; }
  if (el.dataset.wind) {
    const p = placeById(el.dataset.wind);
    p.wind = +el.value; el.previousElementSibling.textContent = el.value; save(); return true;
  }
  return false;
}

function addPlace(p) {
  const place = { id: newId(), name: p.name, country: p.country, lat: p.lat, lon: p.lon, wind: 25 };
  S.places.push(place);
  if (!S.me.homeId) S.me.homeId = place.id;
  save(); toast(p.name + ' added'); renderSettings();
  getForecast(place, true);
}

// "Use my location": asks the phone where I am, finds the town name, adds it as a place.
async function addHerePlace(btn) {
  btn.textContent = 'Finding you…';
  try {
    const pos = await getPosition();
    const n = await placeName(pos.lat, pos.lon);
    const near = S.places.find(p => kmBetween(p, pos) < 5);
    if (near) { toast('You are in ' + near.name + ', already saved'); renderSettings(); return; }
    addPlace({ name: n.name, country: n.country, lat: pos.lat, lon: pos.lon });
  } catch (e) {
    toast(e && e.code === 1 ? 'Location is blocked. Allow it for Garmen in your phone settings.' : 'Could not find your location. Try the search instead.');
    btn.textContent = 'Use my location';
  }
}
