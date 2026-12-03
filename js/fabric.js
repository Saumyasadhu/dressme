// fabric.js
// 1. Read a fabric mix out of text (a scanned label or what I typed).
// 2. Estimate ratings from fabric + shape.
// 3. Read a quick-type line like "black Uniqlo HEATTECH turtleneck M".

function findFibre(word) {
  const w = word.toLowerCase().replace(/[^a-zà-ÿ]/g, '');
  if (w.length < 2) return null;
  return FIBRES.find(f => f.words.includes(w)) || null;
}

// Finds pairs like "80% wool", "wool 80%", "80 % Wolle" in one line of text.
function fibresInText(text) {
  const out = [];
  const re = /(\d{1,3})\s*%\s*([A-Za-zÀ-ÿ]+)|([A-Za-zÀ-ÿ]+)\s*(\d{1,3})\s*%/g;
  let m;
  while ((m = re.exec(text))) {
    const pct = +(m[1] || m[4]);
    const f = findFibre(m[2] || m[3]);
    if (f && pct > 0 && pct <= 100 && !out.find(o => o.id === f.id)) out.push({ id: f.id, pct });
  }
  return out;
}

// Splits label text into shell, lining and fill parts, then reads the fibres in each.
// Labels say things like "Shell / Obermaterial", "Lining / Futter", "Filling / Füllung".
function parseFabric(text) {
  const result = { shell: [], lining: [], fill: [], care: [] };
  if (!text) return result;
  let part = 'shell';
  for (const line of text.split(/\n|;|\|/)) {
    const l = line.toLowerCase();
    if (/(lining|futter|doublure|forro|fodera)/.test(l)) part = 'lining';
    else if (/(fill|füllung|fullung|wattierung|padding|rembourrage|relleno|imbottitura)/.test(l)) part = 'fill';
    else if (/(shell|outer|obermaterial|außen|aussen|tissu principal|exterior|esterno|main)/.test(l)) part = 'shell';
    for (const f of fibresInText(line)) {
      if (!result[part].find(o => o.id === f.id)) result[part].push(f);
    }
    const temp = l.match(/(\d{2})\s*°\s*c?/);
    if (temp && !result.care.includes('Wash ' + temp[1] + ' °C')) result.care.push('Wash ' + temp[1] + ' °C');
    if (/(do not tumble|nicht im trockner|ne pas sécher|no secar)/.test(l)) result.care.push('No tumble dryer');
    if (/(dry clean|chemisch|nettoyage à sec)/.test(l)) result.care.push('Dry clean');
    if (/(hand wash|handwäsche|lavage à la main)/.test(l)) result.care.push('Hand wash');
  }
  // If a down jacket label lists down without saying "fill", treat down as the fill.
  const down = result.shell.filter(f => f.id === 'down' || f.id === 'feather');
  if (down.length && !result.fill.length && result.shell.length > down.length) {
    result.fill = down;
    result.shell = result.shell.filter(f => !down.includes(f));
  }
  return result;
}

function fabricToText(list) {
  return list.map(f => f.pct + '% ' + f.id).join(', ');
}

// Weighted average of one fibre property, e.g. 80% wool + 20% polyamide.
function blend(list, prop) {
  const total = list.reduce((s, f) => s + f.pct, 0);
  if (!total) return null;
  return list.reduce((s, f) => s + FIBRES.find(x => x.id === f.id)[prop] * f.pct, 0) / total;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// My warmth recipe, kept simple on purpose:
// start from thickness, scale by how warm the fibre is, add for construction and coverage.
function estimateRatings(item) {
  const shell = parseFabric(item.fabric).shell.concat(parseFabric(item.fabric).lining);
  const fill = parseFabric(item.fill).shell.concat(parseFabric(item.fill).fill);
  const fibreWarmth = blend(fill.length ? fill : shell, 'warmth') || 2.5;
  const base = { thin: 1.2, medium: 2.2, thick: 3.2 }[item.thick] || 2;
  let warmth = base * (fibreWarmth / 3);
  if (item.cons === 'down') warmth += 1.5;
  if (item.cons === 'padded') warmth += 1;
  if (item.cons === 'quilted' || item.cons === 'lined') warmth += 0.5;
  warmth += { cropped: -0.3, hip: 0, thigh: 0.3, knee: 0.6, calf: 0.8 }[item.len] || 0;
  if (item.hood) warmth += 0.3;
  if (item.collar) warmth += 0.2;
  if (item.fit === 'fitted' && ['base', 'thermal', 'leggings'].includes(item.cat)) warmth += 0.3;

  let breath = blend(shell, 'breath') || 3;
  if (item.cons === 'down' || item.cons === 'padded') breath -= 0.5;
  if (item.cons === 'knit') breath += 0.5;

  let wind = Math.round(blend(shell, 'wind') ?? 0);
  if (item.cons === 'knit') wind = 0;
  if ((item.cons === 'down' || item.cons === 'padded') && wind < 1) wind = 1;
  let rain = Math.round(blend(shell, 'rain') ?? 0);
  if (item.cons === 'knit') rain = 0;

  return {
    warmth: clamp(Math.round(warmth), 1, 5),
    breath: clamp(Math.round(breath), 1, 5),
    wind: clamp(wind, 0, 2),
    rain: clamp(rain, 0, 2)
  };
}

// Quick type: pick out brand, line, category, colour, fabric, length and size from one line.
const CAT_WORDS = {
  coat: ['coat', 'mantel', 'parka', 'trench', 'puffer coat'],
  jacket: ['jacket', 'jacke', 'puffer', 'blazer', 'anorak', 'windbreaker', 'shell'],
  jumper: ['jumper', 'sweater', 'pullover', 'cardigan', 'knit', 'turtleneck', 'hoodie', 'sweatshirt'],
  fleece: ['fleece', 'midlayer'],
  vest: ['vest', 'gilet', 'weste'],
  thermal: ['thermal', 'heattech'],
  shirt: ['shirt', 'blouse', 'bluse', 'hemd'],
  base: ['tee', 't-shirt', 'tshirt', 'top', 'longsleeve', 'tank'],
  dress: ['dress', 'kleid'],
  trousers: ['trousers', 'pants', 'jeans', 'hose', 'chinos', 'joggers'],
  skirt: ['skirt', 'rock'],
  leggings: ['leggings', 'tights', 'strumpfhose'],
  shoes: ['shoes', 'boots', 'boot', 'sneakers', 'trainers', 'loafers', 'heels', 'schuhe', 'stiefel', 'sandals'],
  scarf: ['scarf', 'schal', 'snood'],
  hat: ['hat', 'beanie', 'mütze', 'cap'],
  gloves: ['gloves', 'handschuhe', 'mittens']
};

function quickType(text) {
  const t = ' ' + text.toLowerCase() + ' ';
  const out = { name: text.trim() };
  const brand = BRANDS.find(b => b !== 'Other' && t.includes(' ' + b.toLowerCase() + ' '));
  if (brand) out.brand = brand;
  const line = LINES.slice().sort((a, b) => b.name.length - a.name.length)
    .find(l => t.includes(l.name.toLowerCase()) && (!brand || l.brand === brand));
  if (line) { out.brand = line.brand; out.line = line.name; }
  for (const [cat, words] of Object.entries(CAT_WORDS)) {
    if (words.some(w => t.includes(' ' + w + ' ') || t.includes(' ' + w + 's '))) { out.cat = cat; break; }
  }
  const colour = COLOUR_NAMES.slice().sort((a, b) => b[0].length - a[0].length)
    .find(c => t.includes(' ' + c[0] + ' '));
  if (colour) { out.colourName = colour[0]; out.colour = colour[1]; }
  const fibre = FIBRES.find(f => f.words.some(w => t.includes(' ' + w + ' ')));
  if (fibre) out.fabric = '100% ' + fibre.id;
  if (/\b(long|lang|maxi)\b/.test(t)) out.len = 'knee';
  if (/\b(cropped|short|kurz)\b/.test(t)) out.len = 'cropped';
  const size = t.match(/\b(xxs|xs|s|m|l|xl|xxl|\d{2})\b/);
  if (size) out.size = size[1].toUpperCase();
  return out;
}
