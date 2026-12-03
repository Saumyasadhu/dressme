// app.js
// Starts the app, switches screens based on the address (#today, #closet, ...),
// and passes taps and form changes to the right screen.

function route() {
  const [screen, arg] = location.hash.replace('#', '').split('/');
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + ({ trip: 'planner', item: 'closet', edit: 'closet', add: 'closet', quick: 'closet', hunt: 'shop' }[screen] || screen || 'today')));
  window.scrollTo(0, 0);
  switch (screen) {
    case 'planner': return renderPlanner();
    case 'trip': return renderTrip(arg);
    case 'closet': return renderCloset();
    case 'item': return renderItem(arg);
    case 'add': return renderAdd();
    case 'edit': return renderEdit(arg || 'new');
    case 'quick': return renderQuick(arg === 'new' ? (draft = null, 'draft') : arg || 'draft');
    case 'shop': return renderShop();
    case 'hunt': return renderHunt(arg);
    case 'settings': return renderSettings();
    default: return renderToday();
  }
}

// One listener per event type; each screen's handler returns true if it dealt with it.
document.addEventListener('click', e => {
  const goBtn = e.target.closest('[data-go]');
  if (goBtn) { e.preventDefault(); go(goBtn.dataset.go); return; }
  if (onQuickClick(e) || onTodayClick(e) || onPlannerClick(e) || onShopClick(e) || onSettingsClick(e)) return;
  const t = e.target.closest('[data-filter],[data-dup],[data-variant],[data-del],#estimate,#itemPhoto,[data-clearmanual]');
  if (!t) return;
  if (t.dataset.filter) { closetFilter = t.dataset.filter; renderCloset(); }
  if (t.dataset.dup) duplicateItem(t.dataset.dup, false);
  if (t.dataset.variant) duplicateItem(t.dataset.variant, true);
  if (t.dataset.del && confirm('Delete this item?')) {
    S.items = S.items.filter(i => i.id !== t.dataset.del);
    setPhoto(t.dataset.del, null); save(); go('#closet');
  }
  if (t.id === 'estimate') {
    readForm($('#itemForm'));
    Object.assign(draft, estimateRatings(draft));
    renderEdit('draft'); toast('Estimated. Change anything that feels wrong.');
  }
  if (t.id === 'itemPhoto') {
    // Tap on the photo: read the colour there and save it to the item.
    const r = t.getBoundingClientRect();
    const hex = sampleColour(t, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    const it = S.items.find(i => location.hash === '#item/' + i.id);
    if (it) { it.colour = hex; it.colourName = nearestColourName(hex); save(); renderItem(it.id); toast('Colour: ' + it.colourName); }
  }
  if (t.dataset.clearmanual) {
    const p = S.plans[t.dataset.clearmanual]; if (p) delete p.manual;
    save(); route();
  }
});

document.addEventListener('change', async e => {
  if (onTodayChange(e) || onPlannerChange(e) || onSettingsChange(e)) return;
  if (await onEditChangeFile(e)) return;
  if (onQuickInput(e)) return;
  if (onEditInput(e)) return;
  const el = e.target;
  if (el.id === 'labelFile' && el.files[0]) scanLabel(el.files[0]);
  if (el.id === 'importFile' && el.files[0]) importFile(el.files[0]);
  if (el.id === 'copyFrom' && el.value) duplicateItem(el.value, false);
});

document.addEventListener('input', e => {
  if (e.target.id === 'cSearch') {
    closetSearch = e.target.value;
    const pos = e.target.selectionStart;
    renderCloset();
    const s = $('#cSearch'); s.focus(); s.setSelectionRange(pos, pos);
    return;
  }
  if (e.target.type === 'range') {
    if (e.target.dataset.wind) onSettingsChange(e);
    else if (!onQuickInput(e)) onEditInput(e);
  }
});

document.addEventListener('submit', e => {
  if (onManualSubmit(e) || onTripSubmit(e) || onShopSubmit(e) || onPlaceSearch(e)) return;
  const f = e.target;
  if (f.id === 'itemForm') { e.preventDefault(); saveDraft(f); }
  if (f.id === 'quickAdd') { e.preventDefault(); draft.todo = false; finishQuick(); }
  if (f.id === 'quickForm') { e.preventDefault(); startDraft(quickType(new FormData(f).get('q'))); }
  if (f.id === 'linkForm') {
    e.preventDefault();
    const text = new FormData(f).get('urls');
    const links = text.match(/https?:\/\/\S+/g) || [];
    if (!links.length) { toast('No link found. It should start with https://'); return; }
    if (links.length === 1) startDraft(Object.assign({ link: links[0] }, nameFromLink(links[0])));
    else { toast(addLinks(text) + ' items saved to finish later'); go('#closet'); }
  }
});

// Android Share menu: the shop app sends ?url=...&title=...&text=... to my app.
function handleShare() {
  const q = new URLSearchParams(location.search);
  if (!q.has('url') && !q.has('text') && !q.has('title')) return false;
  const text = (q.get('text') || '') + ' ' + (q.get('url') || '');
  const url = (text.match(/https?:\/\/\S+/) || [''])[0];
  history.replaceState(null, '', location.pathname);
  const guess = nameFromLink(url);
  startDraft({ link: url, brand: guess.brand, name: (q.get('title') || guess.name || '').trim() });
  return true;
}

// Install button: Chrome tells me when the app can be installed, and I show my own button.
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  $('#installBtn').classList.remove('hide');
});
window.addEventListener('appinstalled', () => { $('#installBtn').classList.add('hide'); toast('DressMe is installed'); });
document.addEventListener('click', async e => {
  if (e.target.id !== 'installBtn' || !installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('#installBtn').classList.add('hide');
});

async function start() {
  await loadState();
  applyTheme();
  window.addEventListener('hashchange', route);
  if (!handleShare()) route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

start();
