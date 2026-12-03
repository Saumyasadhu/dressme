// theme.js
// The app's colours. I can pick a ready palette, or "my season", which uses the
// colours of my colour type. Light, dark or follow-the-phone is a separate choice.
// Each palette has: pri (buttons, header), acc (highlights), band (tints), hi (small accents).

const THEMES = {
  season:  { name: 'My colour season' },
  classic: { name: 'Espresso',  pri: '#2b1d16', acc: '#1f5c5c', band: '#c19a6b', hi: '#b0461e' },
  forest:  { name: 'Forest',    pri: '#2f5d3a', acc: '#c9962b', band: '#7a8f4a', hi: '#b0461e' },
  ocean:   { name: 'Ocean',     pri: '#1d4e5f', acc: '#e07a5f', band: '#5a8fa3', hi: '#f2b134' },
  berry:   { name: 'Berry',     pri: '#6b1f4a', acc: '#d9822b', band: '#9c4f7a', hi: '#2e8b57' },
  sunny:   { name: 'Sunny',     pri: '#c0392b', acc: '#1f6f8b', band: '#f2b134', hi: '#2e8b57' }
};

// One palette per colour season, picked from that season's best colours.
const SEASON_THEMES = {
  'deep-autumn':   { pri: '#1f5c5c', acc: '#b0461e', band: '#556b2f', hi: '#c9962b' },
  'warm-autumn':   { pri: '#6b4226', acc: '#cc5500', band: '#8f8a5a', hi: '#c9962b' },
  'soft-autumn':   { pri: '#5e6b4f', acc: '#c0603f', band: '#a67b4f', hi: '#b38b6d' },
  'deep-winter':   { pri: '#1b2a4a', acc: '#c8102e', band: '#5b2c83', hi: '#1f4d2b' },
  'cool-winter':   { pri: '#1b2a4a', acc: '#d6187e', band: '#2f5fae', hi: '#5b2c83' },
  'bright-winter': { pri: '#111111', acc: '#d6187e', band: '#2f5fae', hi: '#2e8b57' },
  'light-spring':  { pri: '#c0603f', acc: '#2e8b57', band: '#a9c8ea', hi: '#f2d13a' },
  'warm-spring':   { pri: '#c0603f', acc: '#1f5c5c', band: '#f08a24', hi: '#2e8b57' },
  'bright-spring': { pri: '#d03a2a', acc: '#2f5fae', band: '#f08a24', hi: '#2e8b57' },
  'light-summer':  { pri: '#5a7fa8', acc: '#c76b98', band: '#a9c8ea', hi: '#c8a2d8' },
  'cool-summer':   { pri: '#1b2a4a', acc: '#722f37', band: '#2f5fae', hi: '#c8a2d8' },
  'soft-summer':   { pri: '#1d4e5f', acc: '#722f37', band: '#7a8f86', hi: '#9c6b5e' }
};

function currentTheme() {
  const t = S.me.theme || {};
  const base = t.name && t.name !== 'season' && THEMES[t.name] ? THEMES[t.name] : (SEASON_THEMES[S.me.season] || SEASON_THEMES['deep-autumn']);
  return Object.assign({}, base, t.accent ? { pri: t.accent } : {});
}

// Puts the palette into CSS variables; app.css builds all other colours from these.
function applyTheme() {
  const th = currentTheme();
  const root = document.documentElement;
  root.style.setProperty('--pri', th.pri);
  root.style.setProperty('--acc', th.acc);
  root.style.setProperty('--band', th.band);
  root.style.setProperty('--hi', th.hi);
  const mode = (S.me.theme || {}).mode || 'auto';
  if (mode === 'auto') root.removeAttribute('data-mode'); else root.setAttribute('data-mode', mode);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = th.pri;
}
