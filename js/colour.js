// colour.js
// Colour helpers: name a colour, and check it against my colour season.
// I compare colours in "Lab" space because distances there match what eyes see.

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}

function rgbToLab([r, g, b]) {
  // sRGB -> linear -> XYZ -> Lab (standard D65 formulas)
  const lin = v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
  const R = lin(r), G = lin(g), B = lin(b);
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const Y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
  const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

function colourDistance(hexA, hexB) {
  const a = rgbToLab(hexToRgb(hexA)), b = rgbToLab(hexToRgb(hexB));
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function nearestColourName(hex) {
  let best = COLOUR_NAMES[0], bestD = Infinity;
  for (const c of COLOUR_NAMES) {
    const d = colourDistance(hex, c[1]);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best[0];
}

function minDistance(hex, list) {
  return Math.min(...list.map(c => colourDistance(hex, c)));
}

// Returns 'in', 'neutral', 'avoid' or 'off' for my season.
function paletteFit(hex, seasonId) {
  const s = SEASONS[seasonId || S.me.season];
  if (!hex || !s) return 'unknown';
  if (minDistance(hex, s.avoid) < 14) return 'avoid';
  if (minDistance(hex, s.best) < 22) return 'in';
  if (minDistance(hex, s.neutrals) < 20) return 'neutral';
  return 'off';
}

const FIT_LABEL = { in: 'In my palette', neutral: 'Neutral', off: 'Outside my palette', avoid: 'Keep away from face', unknown: 'No colour set' };

// Reads the average colour of a small square around (x, y) on an image element.
function sampleColour(img, xFrac, yFrac) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const x = Math.round(xFrac * c.width), y = Math.round(yFrac * c.height);
  const r = Math.max(2, Math.round(c.width / 60));
  const d = ctx.getImageData(Math.max(0, x - r), Math.max(0, y - r), r * 2, r * 2).data;
  let R = 0, G = 0, B = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
  return rgbToHex(R / n, G / n, B / n);
}

// Shrinks a photo so it doesn't fill up the phone: max 640px, JPEG.
function shrinkPhoto(file, max = 640) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
