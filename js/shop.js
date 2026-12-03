// shop.js
// Shopping: gaps the outfit planner found, and "hunts" where I compare options before buying.

function renderShop() {
  setTitle('Shopping');
  const gaps = Object.entries(S.gaps);
  main().innerHTML = `
    <div class="card gaps"><h3>Gaps in my closet</h3>
      ${gaps.length ? gaps.map(([k, g]) => `<div class="gap"><b>${esc(g.text)}</b><p class="fine">Noticed ${esc(niceDate(g.date))}${g.tip ? ' · Until then: ' + esc(g.tip) : ''}</p>
        <div class="row"><button class="btn small pri" data-hunt="${esc(g.need)}">Start a hunt</button><button class="btn small" data-dismiss="${esc(k)}">Dismiss</button></div></div>`).join('')
        : '<p class="muted">No gaps found yet. When the weather asks for something you don\'t own, it shows up here.</p>'}
    </div>
    <div class="card"><div class="row between"><h3>Hunts</h3><button class="btn small pri" data-hunt="">New hunt</button></div>
      ${S.hunts.length ? S.hunts.map(h => {
        const b = h.options.find(o => o.status === 'bought');
        return `<a class="pick" href="#hunt/${esc(h.id)}"><span><b>${esc(h.title)}</b><small>${b ? 'Bought: ' + esc(b.name) : h.options.length + ' options'}</small></span></a>`;
      }).join('') : '<p class="muted">A hunt is one thing you need, with your must-haves and the options you are comparing.</p>'}
    </div>`;
}

function startHunt(need) {
  const season = SEASONS[S.me.season];
  const musts = [];
  if (/wind/.test(need)) musts.push('Windproof shell');
  if (/waterproof|rain/.test(need)) musts.push('Waterproof');
  if (/snow/.test(need)) musts.push('Snow-proof with good grip');
  if (/warm|coat/.test(need)) musts.push('Warm enough for my coldest days');
  if (season) musts.push('In my colours (' + season.name + ')');
  const h = { id: newId(), title: need ? need.charAt(0).toUpperCase() + need.slice(1) : 'New hunt', need: '', budget: '', musts, options: [] };
  S.hunts.push(h);
  save();
  go('#hunt/' + h.id);
}

function renderHunt(id) {
  const h = S.hunts.find(x => x.id === id);
  if (!h) return go('#shop');
  setTitle(h.title);
  const st = { pick: 'Top pick', bought: 'Bought', no: 'Ruled out', maybe: '' };
  main().innerHTML = `
    <form id="huntForm" class="card" data-id="${esc(h.id)}">
      <label>Looking for <input name="title" value="${esc(h.title)}" required></label>
      <label>Why <input name="need" value="${esc(h.need)}" placeholder="What's wrong with what I have"></label>
      <label>Budget <input name="budget" value="${esc(h.budget)}" placeholder="up to €200"></label>
      <label>Must-haves, one per line <textarea name="musts" rows="4">${esc(h.musts.join('\n'))}</textarea></label>
      <div class="row"><button class="btn pri">Save</button><button type="button" class="btn danger" data-delhunt="${esc(h.id)}">Delete hunt</button></div>
    </form>
    <div class="card"><h3>Options</h3>
      ${h.options.length ? h.options.map((o, n) => `<div class="option ${esc(o.status)}">
        ${st[o.status] ? `<span class="badge">${st[o.status]}</span>` : ''}
        <b>${esc(o.name)}</b><div class="muted">${esc([o.price, o.shop].filter(Boolean).join(' · '))}</div>
        ${o.colour ? `<p><span class="dot dot-${paletteFit(o.colour)}"></span> ${esc(FIT_LABEL[paletteFit(o.colour)])}</p>` : ''}
        ${o.note ? `<p>${esc(o.note)}</p>` : ''}
        <div class="row wrap">
          ${/^https?:\/\//.test(o.link || '') ? `<a class="btn small" href="${esc(o.link)}" target="_blank" rel="noopener">Shop</a>` : ''}
          <button class="btn small" data-ostat="${n}" data-v="pick">Pick</button>
          <button class="btn small" data-ostat="${n}" data-v="bought">Bought</button>
          <button class="btn small" data-ostat="${n}" data-v="no">Rule out</button>
          <button class="btn small" data-odel="${n}">Remove</button>
        </div></div>`).join('') : '<p class="muted">No options yet.</p>'}
    </div>
    <form id="optForm" class="card" data-id="${esc(h.id)}"><h3>Add an option</h3>
      <label>Name <input name="name" required placeholder="Quechua NH900 parka"></label>
      <div class="row"><label>Price <input name="price" placeholder="€79.99"></label><label>Shop <input name="shop" placeholder="Decathlon"></label></div>
      <div class="row"><label>Colour <input type="color" name="colour" value="#556b2f"></label><label class="grow">Link <input name="link" type="url" placeholder="https://"></label></div>
      <label>Note <input name="note" placeholder="Rated to -20 °C, has a hood"></label>
      <button class="btn pri">Add option</button>
    </form>`;
}

function onShopClick(e) {
  const t = e.target.closest('[data-hunt],[data-dismiss],[data-ostat],[data-odel],[data-delhunt]');
  if (!t) return false;
  e.preventDefault();
  if (t.dataset.hunt !== undefined) startHunt(t.dataset.hunt);
  if (t.dataset.dismiss) { delete S.gaps[t.dataset.dismiss]; save(); renderShop(); }
  const h = S.hunts.find(x => location.hash === '#hunt/' + x.id);
  if (h && t.dataset.ostat) {
    const o = h.options[+t.dataset.ostat];
    o.status = o.status === t.dataset.v ? 'maybe' : t.dataset.v;
    save(); renderHunt(h.id);
  }
  if (h && t.dataset.odel) { h.options.splice(+t.dataset.odel, 1); save(); renderHunt(h.id); }
  if (t.dataset.delhunt && confirm('Delete this hunt?')) { S.hunts = S.hunts.filter(x => x.id !== t.dataset.delhunt); save(); go('#shop'); }
  return true;
}

function onShopSubmit(e) {
  const f = e.target;
  if (f.id !== 'huntForm' && f.id !== 'optForm') return false;
  e.preventDefault();
  const h = S.hunts.find(x => x.id === f.dataset.id);
  const fd = new FormData(f);
  if (f.id === 'huntForm') {
    Object.assign(h, { title: fd.get('title'), need: fd.get('need'), budget: fd.get('budget'),
      musts: String(fd.get('musts')).split('\n').map(s => s.trim()).filter(Boolean) });
    toast('Saved');
  } else {
    h.options.push({ name: fd.get('name'), price: fd.get('price'), shop: fd.get('shop'), colour: fd.get('colour'),
      link: fd.get('link'), note: fd.get('note'), status: 'maybe' });
  }
  save(); renderHunt(h.id);
  return true;
}
