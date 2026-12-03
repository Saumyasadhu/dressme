// outfit.js
// The brain: given a day's weather, the place and what I'm doing, pick an outfit
// from my closet. Inside layers suit a heated room (about 21 °C); the outside layers
// cover the coldest, windiest, wettest part of the day. If nothing I own is good
// enough, it says so honestly and records a gap for the shopping tab.

const FORMAL_RANK = { casual: 0, smart: 1, formal: 2 };
const COLD_SHIFT = { cold: 3, normal: 0, warm: -3 };   // runs cold = it feels 3 °C colder to me

function slotOf(item) { return (CATEGORIES.find(c => c.id === item.cat) || {}).slot || 'other'; }
function isFace(item) { return !!(CATEGORIES.find(c => c.id === item.cat) || {}).face; }
function itemsIn(slot) { return S.items.filter(i => slotOf(i) === slot && !i.away && !i.todo); }

function daysBetween(a, b) { return Math.round((new Date(a) - new Date(b)) / 86400000); }

// What the weather asks of me, worked out once per day.
// warmer = how much warmer moving makes it feel (sport, long walks).
function needsFor(w, place, warmer = 0) {
  const thr = (place && place.wind) || 25;
  const effT = w.feelsMin - COLD_SHIFT[S.me.cold || 'normal'] + warmer;
  return {
    effT,
    warmthNeed: clamp((22 - effT) / 2.5, 0, 14),   // total warmth points for all my layers outside
    wind: (w.windMax >= thr * 1.4 || w.gustMax >= thr * 2.2) ? 2 : (w.windMax >= thr || w.gustMax >= thr * 1.6) ? 1 : 0,
    rain: (w.rainMm >= 5 || (w.rainProb >= 70 && w.rainMm >= 2)) ? 2 : (w.rainProb >= 50 || w.rainMm >= 0.5) ? 1 : 0,
    snow: w.snowCm >= 2 ? 2 : w.snowCm > 0.2 ? 1 : 0,
    windThr: thr
  };
}

// General score for any item on this day: dress code, palette, rotation, comfort.
function baseScore(item, ctx) {
  let s = 0;
  const want = FORMAL_RANK[ctx.day.formal] ?? 0;
  const has = FORMAL_RANK[item.formal || 'casual'];
  const weight = ['outer', 'shoes'].includes(slotOf(item)) ? 1 : 2;
  s -= Math.abs(want - has) * weight;
  if (isFace(item)) s += { in: 2, neutral: 1, off: -1, avoid: -3, unknown: 0 }[paletteFit(item.colour)];
  // Rotation: tops, layers and bottoms I wore (or planned) in the last 2 days score lower,
  // unless I own several of them. Coats, shoes and accessories are fine to repeat daily.
  if (['base', 'mid', 'bottom', 'dress'].includes(slotOf(item))) {
    const dates = (item.worn || []).concat(ctx.uses[item.id] || []);
    const recent = dates.filter(d => { const n = daysBetween(ctx.date, d); return n > 0 && n <= 2; }).length;
    if (recent >= (item.qty || 1)) s -= 4;
  }
  if (ctx.day.walk === 'lots') s += ((item.comfort || 3) - 3);
  // Sport: breathable layers win, heavy ones lose.
  if (ctx.day.id === 'sport' && ['base', 'mid', 'outer'].includes(slotOf(item))) s += ((item.breath || 3) - 3) * 1.5;
  return s;
}

function pickBest(list, scoreFn) {
  let best = null, bestS = -Infinity;
  for (const it of list) { const s = scoreFn(it); if (s > bestS) { bestS = s; best = it; } }
  return best;
}

const GAP_TIPS = {
  wind: 'Close your warmest outer layer right up, wear a scarf over your neck and a hat. A tight knit underneath helps more than a loose one.',
  rain: 'Take an umbrella and avoid suede or canvas shoes today.',
  warmth: 'Add every warm layer you have: thermal top, jumper and your warmest coat, plus hat, scarf and gloves.',
  snowShoes: 'Wear your thickest socks and the shoes with the deepest tread.',
  rainShoes: 'Leather or synthetic shoes cope better than suede, canvas or mesh.'
};

function dressFor(fullDay, place, dayTypeId, date, uses) {
  const day = dayTypeById(dayTypeId);
  const w = forActivity(fullDay, day.id);           // only the hours I'm out for this activity
  const n = needsFor(w, place, day.warmer);
  const ctx = { day, date, uses: uses || {} };
  const out = { inside: [], outside: [], tips: [], gaps: [], needs: n, window: w.window, warmer: day.warmer, feels: [w.feelsMin, w.feelsMax] };
  const add = (where, slot, item, why) => {
    if (!item) return;
    out[where].push({ slot, item, why });
    ctx.uses[item.id] = (ctx.uses[item.id] || []).concat(date);
  };
  const gap = (key, need, text, tip) => out.gaps.push({ key, need, text, tip });

  // ---- Inside layers ----
  let usedDress = false;
  if (day.id === 'evening' && itemsIn('dress').length && n.effT > -8) {
    const d = pickBest(itemsIn('dress'), i => baseScore(i, ctx));
    if (d && baseScore(d, ctx) > -4) { add('inside', 'dress', d, 'Dress for the evening'); usedDress = true; }
  }
  if (!usedDress) {
    const ideal = n.effT < 5 ? 2.5 : 1.5;
    const top = pickBest(itemsIn('base'), i => baseScore(i, ctx) - Math.abs((i.warmth || 2) - ideal) + ((i.breath || 3) >= 3 ? 0.5 : 0));
    add('inside', 'base', top, n.effT < 5 ? 'Warm base layer' : 'Light base layer');
    if (!top) gap('base', 'tops', 'No tops in your closet yet', '');
  }
  let mid = null;
  if (n.effT < 14) {
    const ideal = n.effT < 0 ? 3 : n.effT < 8 ? 2.5 : 2;
    mid = pickBest(itemsIn('mid').filter(i => i.cat !== 'vest'),
      i => baseScore(i, ctx) - Math.abs((i.warmth || 2) - ideal) + ((i.breath || 3) >= 3 ? 1 : 0));
    add('inside', 'mid', mid, 'Comfortable indoors at about 21 °C');
  }
  let bottom = null;
  if (!usedDress) {
    bottom = pickBest(itemsIn('bottom'), i => baseScore(i, ctx) - (i.cat === 'skirt' && n.effT < 8 ? 2 : 0) + (n.effT < 5 ? ((i.warmth || 2) - 2) : 0));
    add('inside', 'bottom', bottom, '');
  }
  const bare = usedDress || (bottom && bottom.cat === 'skirt');
  if (n.effT < -2 || (bare && n.effT < 12)) {
    const legs = pickBest(itemsIn('legs'), i => baseScore(i, ctx) + (i.warmth || 2));
    if (legs) add('inside', 'legs', legs, n.effT < -2 ? 'Thermals under your trousers' : 'Tights under the skirt or dress');
    else if (n.effT < -5) gap('legs', 'thermal leggings', 'Very cold and no thermal leggings', 'Wear your thickest trousers and long socks.');
  }

  // At home: indoor clothes only.
  if (day.id === 'home') {
    out.tips.push('If you pop out: your coat, shoes' + (n.effT < 7 ? ' and a scarf' : '') + (n.rain ? ', plus an umbrella' : '') + '.');
    return out;
  }

  // ---- Outside layers ----
  const accessoryWarmth = (n.effT < 3 ? 0.7 : 0) + (n.effT < 7 ? 0.5 : 0);
  const layers = out.inside.reduce((s, x) => s + (x.item.warmth || 2) * (x.slot === 'legs' ? 0.3 : x.slot === 'bottom' ? 0 : 1), 0);
  const outerNeed = n.warmthNeed - layers - accessoryWarmth;
  if (n.effT < 18 || n.rain || n.wind) {
    const outers = itemsIn('outer');
    const meets = i => (i.wind || 0) >= (n.effT < 15 ? n.wind : 0) && (i.rain || 0) >= n.rain;
    const fitScore = i => {
      const w = i.warmth || 2;
      const short = Math.max(0, outerNeed - w), over = Math.max(0, w - outerNeed);
      return baseScore(i, ctx) - short * 2.5 - over * 0.8;
    };
    let coat = pickBest(outers.filter(meets), fitScore);
    if (!coat && outers.length) {
      coat = pickBest(outers, fitScore);
      if (n.rain && (coat.rain || 0) < n.rain) gap('rain-' + n.rain, n.rain === 2 ? 'waterproof outer layer' : 'water-repellent outer layer', 'Nothing you own keeps this much rain out', GAP_TIPS.rain);
      if (n.wind && n.effT < 15 && (coat.wind || 0) < n.wind) gap('wind-' + n.wind, n.wind === 2 ? 'windproof outer layer' : 'wind-resistant outer layer', 'Nothing you own is effective against this wind', GAP_TIPS.wind);
    }
    if (coat) {
      add('outside', 'outer', coat, outerNeed > 0.5 ? 'Warmth for the coldest hours' : 'Light cover');
      const layered = out.inside.some(x => x.slot === 'base') && (n.effT >= 14 || out.inside.some(x => x.slot === 'mid'));
      if (layered && outerNeed - (coat.warmth || 2) > 1.2) gap('warmth', 'warmer coat', 'Even your warmest coat is not enough for ' + round(n.effT) + ' °C', GAP_TIPS.warmth);
    } else if (outerNeed > 0.5 || n.rain || n.wind) {
      gap('outer', 'coat or jacket', 'No coats or jackets in your closet yet', '');
    }
  }

  // Shoes: must cope with snow and rain; match the activity.
  const act = { walk: ['walking', 'hiking'], travel: ['walking'], sport: ['running'], evening: ['evening', 'office'], office: ['office', 'walking'], teach: ['office', 'walking'], home: ['walking'] }[day.id] || ['walking'];
  const shoes = itemsIn('shoes');
  const shoeOk = i => (i.snow || 0) >= n.snow && (i.rain || 0) >= Math.min(n.rain, 1);
  const shoeScore = i => baseScore(i, ctx) + ((i.activity || []).some(a => act.includes(a)) ? 2 : 0) + (n.effT < 0 ? ((i.warmth || 2) - 2) : 0);
  let shoe = pickBest(shoes.filter(shoeOk), shoeScore);
  if (!shoe && shoes.length) {
    shoe = pickBest(shoes, shoeScore);
    if (n.snow && (shoe.snow || 0) < n.snow) gap('snow-shoes', 'snow-proof boots', 'No shoes that handle this snow', GAP_TIPS.snowShoes);
    else if (n.rain && (shoe.rain || 0) < 1) gap('rain-shoes', 'waterproof shoes', 'No shoes that keep rain out', GAP_TIPS.rainShoes);
  }
  add('outside', 'shoes', shoe, n.snow ? 'Grip and dry feet in snow' : n.rain ? 'Keeps rain out' : '');

  // Accessories: the cheapest warmth, and they come off in seconds indoors.
  const accs = [
    ['scarf', n.effT < 7 || (n.wind && n.effT < 12), 'Closes the neck, big warmth for little bulk'],
    ['hat', n.effT < 3, 'Off as soon as you are inside'],
    ['gloves', n.effT < 2, '']
  ];
  for (const [slot, wanted, why] of accs) {
    if (!wanted) continue;
    const a = pickBest(itemsIn(slot), i => baseScore(i, ctx) + (i.warmth || 2) * 0.5);
    if (a) add('outside', slot, a, why);
    else if (n.effT < 0) gap(slot, slot, 'It is below zero and you have no ' + (slot === 'gloves' ? 'gloves' : slot), '');
  }

  // ---- Tips from the hourly forecast ----
  const morning = w.hours.filter(x => x.h <= 9), afternoon = w.hours.filter(x => x.h >= 12 && x.h <= 16);
  if (morning.length && afternoon.length) {
    const mMin = Math.min(...morning.map(x => x.feels)), aMax = Math.max(...afternoon.map(x => x.feels));
    if (aMax - mMin >= 6) out.tips.push('Cold morning (' + round(mMin) + ' °C), milder afternoon (' + round(aMax) + ' °C): hat and scarf can go in your bag after 13:00.');
  }
  const wet = w.hours.filter(x => x.pp >= 50 || x.rain >= 0.3);
  if (wet.length) out.tips.push('Rain likely ' + pad(wet[0].h) + ':00 to ' + pad(wet[wet.length - 1].h + 1) + ':00.');
  if (n.wind) out.tips.push('Windy: up to ' + round(w.windMax) + ' km/h, gusts ' + round(w.gustMax) + ' km/h.');
  if (n.snow) out.tips.push('Snow expected (' + w.snowCm.toFixed(1) + ' cm): grippy soles.');
  if (out.outside.some(x => x.slot === 'outer') && n.effT < 10) out.tips.push('Unzip on trams and in shops. Your inside layers are chosen for a heated room.');
  return out;
}

function pad(h) { return String(h).padStart(2, '0'); }

// Remembers gaps so the shopping tab can list them.
function recordGaps(result, date) {
  for (const g of result.gaps) S.gaps[g.key] = { need: g.need, text: g.text, tip: g.tip, date };
  save();
}

// ---------- General outfit (no closet needed) ----------
// The ideal outfit described as types of clothing, for the hours and activity of the day,
// then checked against my closet: 'have', 'notquite' (I own something but it falls short) or 'missing'.
function generalOutfit(fullDay, place, dayTypeId, closet) {
  const day = dayTypeById(dayTypeId);
  const w = forActivity(fullDay, day.id);
  const n = needsFor(w, place, day.warmer);
  const T = n.effT;
  const rows = [];
  const add = (slot, text) => rows.push({ slot, text });
  const coat = () => T < -5 ? 'Knee-length down coat' : T < 2 ? 'Warm down or padded coat' : T < 8 ? 'Wool coat or padded jacket' : T < 14 ? 'Light jacket' : 'Light rain jacket';
  const proof = () => {
    const x = [];
    if (n.wind === 2 && T < 15) x.push('windproof'); else if (n.wind === 1 && T < 15) x.push('wind-resistant');
    if (n.rain === 2) x.push('waterproof'); else if (n.rain === 1) x.push('water-repellent');
    if (n.rain || n.snow) x.push('with a hood');
    return x.length ? ', ' + x.join(', ') : '';
  };
  const needsOuter = T < 18 || n.rain || n.wind;

  if (day.id === 'sport') {
    add('base', T < 15 ? 'Breathable long-sleeve sports top' : 'Breathable sports tee');
    if (T < 0) add('mid', 'Thin sports fleece or second top');
    add('bottom', T < 12 ? 'Running tights' : 'Shorts or light running trousers');
    if (T < 10 || n.rain || n.wind) add('outer', 'Light wind and rain shell' + (n.rain === 2 ? ', waterproof' : ''));
    add('shoes', n.snow ? 'Running shoes with grippy soles' : 'Running or sports shoes');
    if (T < 5) add('hat', 'Thin sports hat or headband');
    if (T < 5) add('gloves', 'Thin gloves');
    if (T < 0) add('scarf', 'Neck gaiter');
  } else if (day.id === 'home') {
    add('base', T < 0 ? 'Warm long-sleeve top' : 'Comfortable top');
    if (T < 10) add('mid', 'Something cosy: cardigan or soft jumper');
    add('bottom', 'Comfortable trousers or joggers');
  } else if (day.id === 'office') {
    add('base', T < 0 ? 'Thin thermal under a shirt or blouse' : T < 18 ? 'Shirt or blouse' : 'Light shirt or smart top');
    if (T < 14) add('mid', T < 5 ? 'Fine-knit wool jumper or cardigan' : 'Fine-knit cardigan or light jumper');
    add('bottom', T < 5 ? 'Warm smart trousers, or a skirt with thick tights' : 'Smart trousers or a skirt');
    if (T < -2) add('legs', 'Thermal leggings under your trousers');
    if (needsOuter) add('outer', (T < 8 && T >= -2 ? 'Smart wool coat' : coat()) + proof());
    add('shoes', n.snow ? 'Smart waterproof boots with grip' : n.rain ? 'Smart waterproof boots or shoes' : T < 5 ? 'Smart ankle boots' : 'Smart, comfortable shoes');
  } else if (day.id === 'evening') {
    add('base', T < 0 ? 'Thin thermal under a nice top' : 'Nice top or blouse');
    if (T < 10) add('mid', 'Elegant knit or a blazer');
    add('bottom', T < 8 ? 'Dress with warm opaque tights, or smart trousers' : 'Dress, skirt or smart trousers');
    if (needsOuter) add('outer', (T >= -2 && T < 10 ? 'Smart wool coat' : coat()) + proof());
    add('shoes', n.snow || n.rain ? 'Smart boots that cope with wet' : T < 5 ? 'Smart boots' : 'Smart shoes');
  } else if (day.id === 'walk') {
    add('base', T < 0 ? 'Thermal long-sleeve (merino or HEATTECH-type)' : T < 15 ? 'Breathable long-sleeve top' : 'Breathable tee');
    if (T < 14) add('mid', 'A layer you can open: zip fleece or cardigan');
    add('bottom', T < 5 ? 'Warm trousers or jeans' : 'Comfortable trousers or jeans');
    if (T < -2) add('legs', 'Thermal leggings under your trousers');
    if (needsOuter) add('outer', coat() + proof());
    add('shoes', n.snow ? 'Waterproof walking boots with good grip' : n.rain ? 'Waterproof walking shoes' : 'Comfortable walking shoes');
  } else {   // travel
    add('base', T < 0 ? 'Thermal long-sleeve' : 'Comfortable top');
    if (T < 16) add('mid', 'Cardigan or zip layer, easy to take off on trains and planes');
    add('bottom', 'Comfortable trousers with some stretch');
    if (T < -2) add('legs', 'Thermal leggings under your trousers');
    if (needsOuter) add('outer', (T < 8 ? coat() + ', wear it rather than pack it' : 'Packable jacket') + proof());
    add('shoes', n.snow || n.rain ? 'Comfortable waterproof boots' : 'Comfortable shoes that slip on and off');
  }
  if (day.id !== 'sport' && day.id !== 'home') {
    if (T < 7 || (n.wind && T < 12)) add('scarf', 'Scarf');
    if (T < 3) add('hat', 'Warm hat');
    if (T < 2) add('gloves', 'Gloves');
  }

  // Compare with what the closet picked and the gaps it found.
  const picked = closet ? closet.inside.concat(closet.outside) : [];
  const gapSlots = closet ? closet.gaps.map(g => /rain-[12]|wind-|warmth|outer/.test(g.key) ? 'outer' : /shoes/.test(g.key) ? 'shoes' : g.key) : [];
  for (const r of rows) {
    const hit = picked.find(x => x.slot === r.slot || (r.slot === 'bottom' && x.slot === 'dress'));
    r.item = hit ? hit.item : null;
    r.status = !hit ? 'missing' : gapSlots.includes(r.slot) ? 'notquite' : 'have';
  }
  rows.window = w.window;
  rows.warmer = day.warmer;
  rows.feels = [w.feelsMin, w.feelsMax];
  if (day.id === 'home') rows.note = 'If you pop out: your coat, shoes' + (n.effT < 7 ? ' and a scarf' : '') + '.';
  return rows;
}
