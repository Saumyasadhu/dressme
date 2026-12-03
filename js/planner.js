// planner.js
// Plan several days at once (next week, or any dates), trips, and holiday packing.

let planStart = today(), planEnd = today(6);

async function renderPlanner() {
  setTitle('Planner');
  const placeOpts = S.places.map(p => [p.id, p.name]);
  main().innerHTML = `
    <div class="chips">
      <button class="chip" data-range="7">Next 7 days</button>
      <label class="chip datechip">From <input type="date" id="pFrom" value="${planStart}"></label>
      <label class="chip datechip">To <input type="date" id="pTo" value="${planEnd}"></label>
    </div>
    <div id="planDays"><p class="muted">Planning…</p></div>
    <div class="card">
      <div class="row between"><h3>Trips and holidays</h3><button class="btn small pri" data-newtrip="1">New trip</button></div>
      ${S.trips.length ? S.trips.slice().sort((a, b) => a.start.localeCompare(b.start)).map(t => `
        <a class="pick" href="#trip/${esc(t.id)}"><span class="thumb swatch tripicon">${esc((placeById(t.placeId) || {}).name || '?').slice(0, 2)}</span>
        <span><b>${esc(t.name)}</b><small>${esc((placeById(t.placeId) || {}).name || '')} · ${esc(niceDate(t.start))} to ${esc(niceDate(t.end))}</small></span></a>`).join('')
        : '<p class="muted">Add a trip and I\'ll plan outfits per day and a packing list.</p>'}
    </div>`;
  const box = $('#planDays');
  const dates = datesFrom(planStart, planEnd).slice(0, 16);
  if (!S.places.length) { box.innerHTML = '<div class="card empty"><p>Add a place in Settings first.</p></div>'; return; }
  const uses = {};
  let html = '';
  for (const date of dates) {
    const plan = planFor(date);
    const place = placeById(plan.placeId);
    const w = await weatherFor(date, place, plan.manual);
    let summary = '<span class="muted">No forecast yet</span>';
    let gapNote = '';
    if (w && S.items.some(i => !i.todo)) {
      const r = dressFor(w, place, plan.dayType, date, uses);
      summary = r.outside.concat(r.inside).map(x => esc(x.item.name)).join(' · ') || '<span class="muted">Nothing picked</span>';
      if (r.gaps.length) gapNote = `<div class="gapline">${esc(r.gaps[0].text)}</div>`;
    } else if (w) {
      summary = generalOutfit(w, place, plan.dayType, null).map(x => esc(x.text)).join(' · ');
    }
    html += `<div class="card day">
      <div class="row between"><a href="#" data-openday="${date}"><b>${esc(niceDate(date))}</b></a>
      <span class="muted">${w ? round(w.tempMin) + '° to ' + round(w.tempMax) + '° · ' + esc(w.words) : ''}</span></div>
      <div class="row">
        <select data-pplace="${date}" aria-label="Place">${options(placeOpts, plan.placeId)}</select>
        <select data-ptype="${date}" aria-label="Day type">${options(DAY_TYPES.map(d => [d.id, d.name]), plan.dayType)}</select>
      </div>
      <div class="sum">${summary}</div>${gapNote}</div>`;
  }
  box.innerHTML = html;
}

function tripForm(t) {
  t = t || { name: '', placeId: (homePlace() || {}).id, start: today(7), end: today(10), type: 'city', laundry: false, bag: 'checked' };
  return `<form id="tripForm" class="card" data-id="${esc(t.id || '')}">
    <h3>${t.id ? 'Edit trip' : 'New trip'}</h3>
    <label>Name <input name="name" required value="${esc(t.name)}" placeholder="Vienna conference"></label>
    <label>Where <select name="placeId">${options(S.places.map(p => [p.id, p.name]), t.placeId)}</select></label>
    <p class="fine">New city? Add it under Settings › Places first.</p>
    <div class="row"><label>From <input type="date" name="start" value="${esc(t.start)}" required></label>
    <label>To <input type="date" name="end" value="${esc(t.end)}" required></label></div>
    <label>Type <select name="type">${options(HOLIDAY_TYPES.map(h => [h.id, h.name]), t.type)}</select></label>
    <div class="row"><label>Bag <select name="bag">${options([['carry', 'Carry-on only'], ['checked', 'Checked bag']], t.bag)}</select></label>
    <label class="check"><input type="checkbox" name="laundry" ${t.laundry ? 'checked' : ''}> Laundry there</label></div>
    <div class="row"><button class="btn pri">Save trip</button>${t.id ? `<button type="button" class="btn danger" data-deltrip="${esc(t.id)}">Delete</button>` : ''}</div>
  </form>`;
}

async function renderTrip(id) {
  const t = S.trips.find(x => x.id === id);
  if (!t) return go('#planner');
  setTitle(t.name);
  const place = placeById(t.placeId);
  main().innerHTML = `<p class="muted">Packing for ${esc(place ? place.name : '')}, ${esc(niceDate(t.start))} to ${esc(niceDate(t.end))}…</p>`;
  const f = place ? await getForecast(place) : null;
  const days = datesFrom(t.start, t.end).map(date => ({ date, weather: daySummary(f, date) }));
  const p = packingList(t, place, days);
  const known = days.filter(d => d.weather);
  const range = known.length ? round(Math.min(...known.map(d => d.weather.tempMin))) + '° to ' + round(Math.max(...known.map(d => d.weather.tempMax))) + '°' : 'not known yet';
  t.checked = t.checked || {};
  const row = (key, label, sub, pic) => `<label class="packrow"><input type="checkbox" data-pack="${esc(key)}" ${t.checked[key] ? 'checked' : ''}>${pic || ''}<span>${label}${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`;
  main().innerHTML = `
    <div class="card"><div class="row between"><h3>${esc(t.name)}</h3><button class="btn small" data-edittrip="${esc(t.id)}">Edit</button></div>
    <p class="muted">${esc(place ? place.name : '')} · ${p.totalDays} days · forecast ${esc(range)}${p.plannedDays < p.totalDays ? ` · ${p.totalDays - p.plannedDays} days beyond the forecast, check again closer to the trip` : ''}</p></div>
    ${p.gaps.length ? `<div class="card gaps"><h3>Missing for this trip</h3>${p.gaps.map(g => `<div class="gap"><b>${esc(g.text)}</b><button class="btn small" data-hunt="${esc(g.need)}">Shop for ${esc(g.need)}</button></div>`).join('')}</div>` : ''}
    ${p.sections.filter(s => s.rows.length).map(s => `<div class="card"><h3>${esc(s.name)}</h3>
      ${s.rows.map(x => row(x.item.id, `<b>${esc(x.item.name)}</b>`, x.days > 1 ? 'Wear on ' + x.days + ' days' : '', thumb(x.item, 'thumb sm'))).join('')}</div>`).join('')}
    <div class="card general"><h3>What to bring (general)</h3><p class="fine">The types of clothing this trip's weather calls for.</p>
      ${generalForTrip(days, place, t).map(x => `<div class="grow-row"><b>${esc(x)}</b></div>`).join('') || '<p class="muted">No forecast for these dates yet.</p>'}</div>
    <div class="card"><h3>Basics</h3>${p.basics.map(b => row('b:' + b, esc(b), '')).join('')}</div>
    <div class="card"><h3>Day by day</h3>${days.map(d => `<a class="pick" href="#" data-openday="${d.date}"><span><b>${esc(niceDate(d.date))}</b><small>${d.weather ? round(d.weather.tempMin) + '° to ' + round(d.weather.tempMax) + '°, ' + esc(d.weather.words) : 'No forecast yet'}</small></span></a>`).join('')}</div>`;
}

function onPlannerClick(e) {
  const t = e.target.closest('[data-range],[data-openday],[data-newtrip],[data-edittrip],[data-deltrip]');
  if (!t) return false;
  e.preventDefault();
  if (t.dataset.range) { planStart = today(); planEnd = today(6); renderPlanner(); }
  if (t.dataset.openday) { todayDate = t.dataset.openday; go('#today'); }
  if (t.dataset.newtrip) { setTitle('New trip'); main().innerHTML = tripForm(); }
  if (t.dataset.edittrip) { main().innerHTML = tripForm(S.trips.find(x => x.id === t.dataset.edittrip)); }
  if (t.dataset.deltrip && confirm('Delete this trip?')) { S.trips = S.trips.filter(x => x.id !== t.dataset.deltrip); save(); go('#planner'); }
  return true;
}

function onPlannerChange(e) {
  const el = e.target;
  if (el.id === 'pFrom' || el.id === 'pTo') {
    planStart = $('#pFrom').value || today(); planEnd = $('#pTo').value || planStart;
    if (planEnd < planStart) planEnd = planStart;
    renderPlanner(); return true;
  }
  if (el.dataset.pplace) { setPlan(el.dataset.pplace, { placeId: el.value }); renderPlanner(); return true; }
  if (el.dataset.ptype) { setPlan(el.dataset.ptype, { dayType: el.value }); renderPlanner(); return true; }
  if (el.dataset.pack) {
    const trip = S.trips.find(x => location.hash === '#trip/' + x.id);
    if (trip) { trip.checked[el.dataset.pack] = el.checked; save(); }
    return true;
  }
  return false;
}

function onTripSubmit(e) {
  if (e.target.id !== 'tripForm') return false;
  e.preventDefault();
  const fd = new FormData(e.target);
  const id = e.target.dataset.id || newId();
  const data = { id, name: fd.get('name'), placeId: fd.get('placeId'), start: fd.get('start'), end: fd.get('end'),
    type: fd.get('type'), bag: fd.get('bag'), laundry: !!fd.get('laundry') };
  if (data.end < data.start) { toast('The end date is before the start date.'); return true; }
  const old = S.trips.find(x => x.id === id);
  if (old) Object.assign(old, data); else S.trips.push(Object.assign(data, { checked: {} }));
  save();
  go('#trip/' + id);
  return true;
}

// Every type of clothing the trip's days call for, without repeats.
function generalForTrip(days, place, trip) {
  const type = HOLIDAY_TYPES.find(h => h.id === trip.type) || HOLIDAY_TYPES[0];
  const seen = [];
  for (const d of days) {
    if (!d.weather) continue;
    for (const r of generalOutfit(d.weather, place, type.day, null)) if (!seen.includes(r.text)) seen.push(r.text);
  }
  return seen;
}
