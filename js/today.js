// today.js
// The Today screen: pick the day, place and what I'm doing, see the weather and my outfit.

let todayDate = today();

function planFor(date) {
  const p = S.plans[date] || {};
  // A trip covering this date sets the place automatically.
  const trip = S.trips.find(t => date >= t.start && date <= t.end);
  return {
    placeId: p.placeId || (trip && trip.placeId) || (homePlace() || {}).id,
    dayType: p.dayType || (trip ? (HOLIDAY_TYPES.find(h => h.id === trip.type) || {}).day : null) || 'office',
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
  const placeOpts = S.places.map(p => [p.id, p.name]);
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
  if (!S.items.length) {
    box.innerHTML = weatherCard(w, place) + `<div class="card empty"><h3>Your closet is empty</h3><p>Add a few clothes and I'll dress you for this weather.</p><button class="btn pri" data-go="#add">Add clothes</button></div>`;
    return;
  }
  const r = dressFor(w, place, plan.dayType, date, {});
  if (date === today()) recordGaps(r, date);
  box.innerHTML = weatherCard(w, place) + outfitCards(r, date);
}

function weatherCard(w, place) {
  const step = w.hours.filter((x, i) => i % 2 === 0);
  const saved = w.manual ? 'Your own numbers' : 'Forecast saved ' + new Date(w.savedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `<div class="card weather">
    <div class="wtop">
      <div><div class="big">${round(w.tempMin)}° to ${round(w.tempMax)}°</div>
      <div class="muted">${esc(w.words)} · feels ${round(w.feelsMin)}° to ${round(w.feelsMax)}° · ${esc(place ? place.name : '')}</div></div>
    </div>
    <div class="hours">${step.map(x => `<div><b>${pad(x.h)}</b><span>${round(x.feels)}°</span><small>${x.pp >= 40 ? x.pp + '%' : round(x.wind) + ' km/h'}</small></div>`).join('')}</div>
    <div class="fine">${esc(saved)} · Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a></div>
    ${w.manual ? `<button class="btn small" data-clearmanual="${esc(w.date)}">Use the forecast again</button>` : ''}
  </div>`;
}

function outfitList(list) {
  if (!list.length) return '<p class="muted">Nothing needed.</p>';
  return list.map(x => `<a class="pick" href="#item/${esc(x.item.id)}">${thumb(x.item)}<span><b>${esc(x.item.name || 'Unnamed')}</b><small>${esc(x.why || (CATEGORIES.find(c => c.id === x.item.cat) || {}).name)}</small></span>${fitDot(x.item)}</a>`).join('');
}

function outfitCards(r, date) {
  const gaps = r.gaps.map(g => `<div class="gap"><b>${esc(g.text)}</b>${g.tip ? `<p>${esc(g.tip)}</p>` : ''}
    <button class="btn small" data-hunt="${esc(g.need)}">Shop for ${esc(g.need)}</button></div>`).join('');
  return `
    ${gaps ? `<div class="card gaps"><h3>Make the best of it</h3>${gaps}</div>` : ''}
    <div class="card"><h3>Outside</h3>${outfitList(r.outside)}</div>
    <div class="card"><h3>Inside</h3>${outfitList(r.inside)}</div>
    ${r.tips.length ? `<div class="card"><h3>Tips</h3><ul class="tips">${r.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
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
