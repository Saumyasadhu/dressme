// today.js
// The Today screen: pick the day, place and what I'm doing, see the weather and my outfit.

let todayDate = today();

function planFor(date) {
  const p = S.plans[date] || {};
  // A trip covering this date sets the place automatically.
  const trip = S.trips.find(t => date >= t.start && date <= t.end);
  return {
    placeId: p.placeId || (trip && trip.placeId) || (S.me.followMe && S.here && date <= today(1) ? 'here' : (homePlace() || {}).id),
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
  box.innerHTML = weatherCard(w, place) + generalCard(generalOutfit(w, place, plan.dayType, r), true) + outfitCards(r, date);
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

// The general outfit: types of clothing, marked against my closet when I have one.
function generalCard(rows, withCloset) {
  const mark = r => !withCloset ? '' : r.status === 'have' ? `<span class="tag tag-have">You have: ${esc(r.item.name)}</span>`
    : r.status === 'notquite' ? `<span class="tag tag-not">Not quite: ${esc(r.item.name)}</span>`
    : `<span class="tag tag-miss">Missing</span>`;
  const where = { outer: 'Outside', shoes: 'Outside', scarf: 'Outside', hat: 'Outside', gloves: 'Outside' };
  return `<div class="card general"><h3>What to wear</h3>
    ${rows.map(r => `<div class="grow-row"><small>${where[r.slot] || 'Inside'}</small><b>${esc(r.text)}</b>${mark(r)}</div>`).join('')}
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
    <div class="card"><h3>From your closet: outside</h3>${outfitList(r.outside)}</div>
    <div class="card"><h3>From your closet: inside</h3>${outfitList(r.inside)}</div>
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
