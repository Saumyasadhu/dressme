// ui.js
// Small helpers I use on every screen.

const $ = sel => document.querySelector(sel);
const main = () => $('#main');

// Escape text before putting it into HTML, so a name like "<b>" shows as text.
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function setTitle(t) { $('#title').textContent = t; document.title = t + ' · Garmen'; }

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2600);
}

function go(hash) { location.hash = hash; }

function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-CA');   // gives YYYY-MM-DD in my local time
}

function niceDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  if (iso === today()) return 'Today';
  if (iso === today(1)) return 'Tomorrow';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function options(list, selected) {
  return list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`).join('');
}

function placeById(id) { return id === 'here' ? S.here || null : S.places.find(p => p.id === id); }
function homePlace() { return placeById(S.me.homeId) || S.places[0] || null; }

// The little picture for an item: its photo, or its clothing icon in its colour.
function thumb(item, cls = 'thumb') {
  const photo = photoCache[item.id];
  if (photo) return `<img class="${cls}" src="${photo}" alt="">`;
  return `<span class="${cls} iconbox">${clothIcon(item.cat, item.colour, 'ico')}</span>`;
}

function fitDot(item) {
  const fit = paletteFit(item.colour);
  return `<span class="dot dot-${fit}" title="${esc(FIT_LABEL[fit])}"></span>`;
}

const LEVEL = ['None', 'Some', 'Proof'];

// Download a file. Works in the installed app and in the browser.
function downloadFile(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

function readFileText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsText(file);
  });
}
