// icons.js
// Small line drawings: one per type of clothing, plus weather and the Garmen logo.
// Clothing icons are filled with the item's own colour and outlined in the text colour,
// so even a white tee shows up.

const ICON_PATHS = {
  base:     'M11 6l-5 4 2 4 3-2v14h10V12l3 2 2-4-5-4c-1 2-3 3-5 3s-4-1-5-3z',
  thermal:  'M12 5c1 2 3 3 4 3s3-1 4-3l6 4-1 15-3-1v6H10v-6l-3 1-1-15z',
  shirt:    'M11 5l5 4 5-4 5 4-2 5-3-1v15H11V13l-3 1-2-5zM16 9v19',
  jumper:   'M11 6l-6 5 2 9 3-1v8h12v-8l3 1 2-9-6-5c-1 2-3 3-5 3s-4-1-5-3z',
  fleece:   'M11 6l-6 5 2 9 3-1v8h12v-8l3 1 2-9-6-5c-1 2-3 3-5 3s-4-1-5-3zM16 9v18',
  vest:     'M11 5l-3 6v16h7V11zM21 5l3 6v16h-7V11z',
  jacket:   'M11 5l-6 5 1 11 3-1v7h14v-7l3 1 1-11-6-5-4 3zM16 8v19',
  coat:     'M11 4l-6 5 1 14 3-1v8h14v-8l3 1 1-14-6-5-4 3zM16 7v23',
  dress:    'M12 4h8l-1 6 6 18H7l6-18z',
  trousers: 'M10 5h12l1 23h-5l-2-15-2 15H9z',
  skirt:    'M11 6h10l5 18H6z',
  leggings: 'M11 5h10v23h-4l-1-15-1 15h-4z',
  shoes:    'M9 6h6v13l9 3v5H7V6z',
  scarf:    'M8 8c5 3 11 3 16 0v6c-5 3-11 3-16 0zM12 15v12h4V16',
  hat:      'M7 21a9 9 0 0 1 18 0zM5 21h22v4H5z',
  gloves:   'M10 27V15l-3-4 2-2 3 3V6h2v8h2V5h2v9h2V7h2v12l-3 8z',
  umbrella: 'M4 16a12 12 0 0 1 24 0zM16 16v9a2.5 2.5 0 0 0 5 0',
  sunglasses: 'M3 13h26M5 13v3a4 4 0 0 0 8 0v-3M19 13v3a4 4 0 0 0 8 0v-3M13 15h6',
  other:    'M16 7a2.5 2.5 0 1 1 2.5 2.5c-1.2 0-2.5.8-2.5 2V13L5 22a1 1 0 0 0 .6 1.8h20.8a1 1 0 0 0 .6-1.8L16 13'
};

// Draws a clothing icon. fill = item colour (or none), outline in the current text colour.
function clothIcon(cat, colour, cls = 'ico') {
  const d = ICON_PATHS[cat] || ICON_PATHS[(CATEGORIES.find(c => c.id === cat) || {}).slot] || ICON_PATHS.other;
  const lineOnly = ['scarf', 'umbrella', 'sunglasses', 'other'].includes(cat) && !colour;
  const fill = colour && /^#[0-9a-f]{6}$/i.test(colour) ? colour : 'none';
  return `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true"><path d="${d}" fill="${lineOnly ? 'none' : fill}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

// The picture for an item: its photo if I took one, otherwise its icon.
function itemPic(item) {
  return photoCache[item.id] ? `<img class="ico photo-ico" src="${photoCache[item.id]}" alt="">` : clothIcon(item.cat, item.colour);
}

// Weather icon from an Open-Meteo weather code.
function weatherIcon(code) {
  const sun = '<circle cx="16" cy="16" r="5"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M7.5 24.5l2-2M22.5 9.5l2-2"/>';
  const cloud = '<path d="M9 23h14a5 5 0 0 0 0-10 7 7 0 0 0-13-1 5 5 0 0 0-1 11z"/>';
  const rain = cloud + '<path d="M11 26l-1 3M16 26l-1 3M21 26l-1 3"/>';
  const snow = cloud + '<path d="M11 27h.01M16 28h.01M21 27h.01"/>';
  const storm = cloud + '<path d="M16 24l-2 4h4l-2 3"/>';
  const fog = '<path d="M6 12h20M4 17h24M7 22h18"/>';
  const part = '<circle cx="11" cy="11" r="4"/><path d="M11 3v2M3 11h2M5.5 5.5l1.4 1.4"/><path d="M12 25h12a4 4 0 0 0 0-8 6 6 0 0 0-11-1 4 4 0 0 0-1 9z"/>';
  const pick = code === 0 || code === 1 ? sun : code === 2 ? part : code === 45 || code === 48 ? fog
    : code >= 95 ? storm : (code >= 71 && code <= 77) || code === 85 || code === 86 ? snow : code >= 51 ? rain : cloud;
  return `<svg class="wico" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${pick}</svg>`;
}

// The Garmen logo: a G as the hook, a small hanger below, a rust accent on the G.
function logoSvg(size = 36) {
  return `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <rect width="120" height="120" rx="28" fill="#1f5c5c"/>
    <path d="M60 70L28 90c-2.5 1.6-1.4 4.5 1.5 4.5h61c2.9 0 4-2.9 1.5-4.5z" fill="#2f7272" stroke="#f2e8d5" stroke-width="5" stroke-linejoin="round"/>
    <path d="M60 58.7V70" fill="none" stroke="#f2e8d5" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(60 44) scale(0.7) translate(-60 -41)"><path d="M77 30a21 21 0 1 0 3 22H65" fill="none" stroke="#f2e8d5" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>
    <path d="M74.7 50.4H64.2" fill="none" stroke="#e07a5f" stroke-width="5.6" stroke-linecap="round"/>
  </svg>`;
}
