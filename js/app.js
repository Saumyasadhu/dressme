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
window.addEventListener('appinstalled', () => { $('#installBtn').classList.add('hide'); toast('Garmen is installed'); });
document.addEventListener('click', async e => {
  if (e.target.id !== 'installBtn' || !installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('#installBtn').classList.add('hide');
});

// The wordmark first reads GARMENT. Once per app start, the T tips off and drops
// into the empty space at the end of INTENT. Skipped if the phone asks for less motion.
let dropping = false;
async function dropT() {
  const pref = S.me.logoMotion || 'auto';   // auto = follow the phone, on = always, off = never
  if (pref === 'off' || dropping) return;
  if (pref === 'auto' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  dropping = true;
  const root = document.documentElement;
  root.classList.add('tdrop');
  try {
    await Promise.race([document.fonts.load('23px Marcellus'), new Promise(r => setTimeout(r, 1500))]);
    await document.fonts.load('11px Jost').catch(() => {});
  } catch (e) { /* fonts not ready: still drop */ }
  const header = document.querySelector('header'), t1 = header.querySelector('.t1'), slot = header.querySelector('.slot');
  const h = header.getBoundingClientRect(), a = t1.getBoundingClientRect(), z = slot.getBoundingClientRect();
  const from = getComputedStyle(t1), to = getComputedStyle(slot);
  const fly = document.createElement('span');
  fly.className = 'flyer';
  fly.textContent = 'T';
  fly.style.font = from.font;
  fly.style.letterSpacing = from.letterSpacing;
  fly.style.lineHeight = 'normal';                 // so its box matches the letter's box exactly
  fly.style.left = (a.left - h.left) + 'px';
  fly.style.top = (a.top - h.top) + 'px';
  header.appendChild(fly);
  const f = fly.getBoundingClientRect();           // nudge onto the real letter, pixel for pixel
  fly.style.left = (a.left - h.left + (a.left - f.left)) + 'px';
  fly.style.top = (a.top - h.top + (a.top - f.top) + (a.height - f.height) / 2) + 'px';
  root.classList.remove('tdrop');                  // the T now lives only on the flying copy
  slot.style.visibility = 'hidden';
  t1.style.visibility = 'hidden';
  const dx = z.left - a.left, dy = z.top - a.top;
  const k = parseFloat(to.fontSize) / parseFloat(from.fontSize);   // the T shrinks to the tagline size
  const anim = fly.animate([
    { transform: 'translate(0,0) rotate(0) scale(1)' },
    { transform: 'translate(2px,1px) rotate(24deg) scale(1)', offset: 0.25 },
    { transform: `translate(${dx * 0.7}px,${dy * 0.75}px) rotate(-10deg) scale(${(1 + k) / 2})`, offset: 0.65 },
    { transform: `translate(${dx}px,${dy + 1}px) rotate(4deg) scale(${k})`, offset: 0.85 },
    { transform: `translate(${dx}px,${dy}px) rotate(0) scale(${k})` }
  ], { duration: 1100, delay: 700, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'forwards' });
  const land = () => { slot.style.visibility = ''; t1.style.visibility = ''; fly.remove(); dropping = false; };
  anim.onfinish = land;
  anim.oncancel = land;
}

async function start() {
  await loadState();
  applyTheme();
  window.addEventListener('hashchange', route);
  if (!handleShare()) route();
  // Wait until the app is really on screen (after the splash), then drop the T.
  requestAnimationFrame(() => setTimeout(dropT, 300));
  // Coming back to the app after a while counts as opening it again.
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) setTimeout(dropT, 300);
  });
  // Tapping the wordmark plays it again.
  document.querySelector('.brand').addEventListener('click', () => setTimeout(dropT, 50));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

start();
