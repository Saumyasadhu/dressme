// packing.js
// Holiday packing: plan an outfit for each day, then pack the union of those
// outfits, reusing pieces so the bag stays small. Laundry and bag size set the limits.

const HOLIDAY_TYPES = [
  { id: 'city',       name: 'City',        day: 'walk',    extras: ['Day bag', 'Umbrella if rain'] },
  { id: 'beach',      name: 'Beach',       day: 'walk',    extras: ['Swimwear', 'Sandals', 'Sun hat', 'Sunglasses'] },
  { id: 'ski',        name: 'Ski',         day: 'sport',   extras: ['Ski jacket and trousers', 'Thermal base layers', 'Ski socks', 'Goggles'] },
  { id: 'hiking',     name: 'Hiking',      day: 'walk',    extras: ['Hiking socks', 'Rain shell', 'Water bottle'] },
  { id: 'family',     name: 'Family visit',day: 'home',    extras: ['Something smart for a family dinner'] },
  { id: 'conference', name: 'Conference',  day: 'office',  extras: ['Smart outfit for the talk', 'Comfortable shoes for standing'] }
];

function datesFrom(start, end) {
  const out = [];
  const d = new Date(start + 'T12:00:00');
  const last = new Date(end + 'T12:00:00');
  while (d <= last && out.length < 31) { out.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 1); }
  return out;
}

// days = [{ date, weather (summary or null) }]
function packingList(trip, place, days) {
  const type = HOLIDAY_TYPES.find(t => t.id === trip.type) || HOLIDAY_TYPES[0];
  const n = days.length;
  const maxRepeat = trip.laundry ? 2 : 3;   // how many days I'm happy to wear the same top
  const carry = trip.bag === 'carry';
  const uses = {};
  const plans = [];
  for (const d of days) {
    if (d.weather) plans.push({ date: d.date, outfit: dressFor(d.weather, place, type.day, d.date, uses) });
  }
  // Count how often each item would be worn; allow repeats so I pack less.
  const picked = {};
  const gaps = {};
  for (const p of plans) {
    for (const x of p.outfit.inside.concat(p.outfit.outside)) {
      picked[x.item.id] = picked[x.item.id] || { item: x.item, slot: x.slot, days: 0 };
      picked[x.item.id].days++;
    }
    for (const g of p.outfit.gaps) gaps[g.key] = g;
  }
  const list = Object.values(picked);
  // Repeats: tops can be reused, so a 7-day trip doesn't need 7 tops.
  const capTops = Math.max(2, Math.ceil(n / maxRepeat)) - (carry ? 1 : 0);
  const tops = list.filter(x => x.slot === 'base');
  if (tops.length < capTops) {
    // Add more of my best tops if I'm short.
    const extra = itemsIn('base').filter(i => !picked[i.id]).sort((a, b) => paletteRank(b) - paletteRank(a));
    for (const i of extra.slice(0, capTops - tops.length)) list.push({ item: i, slot: 'base', days: 0 });
  }
  // I wear the bulkiest coat and the most-used shoes on the way, so they don't take bag space.
  const coat = list.filter(x => x.slot === 'outer').sort((a, b) => (b.item.warmth || 0) - (a.item.warmth || 0))[0];
  const shoe = list.filter(x => x.slot === 'shoes').sort((a, b) => b.days - a.days)[0];
  const wearing = [coat, shoe].filter(Boolean);
  const rest = list.filter(x => !wearing.includes(x));
  const small = ['shoes', 'scarf', 'hat', 'gloves'];
  const sections = [
    { name: 'Wear on the way', rows: wearing },
    { name: 'Pack: clothes', rows: rest.filter(x => !small.includes(x.slot)) },
    { name: 'Pack: shoes and accessories', rows: rest.filter(x => small.includes(x.slot)) }
  ];
  const basics = [n + ' x underwear', n + ' x socks', 'Sleepwear', 'Toiletries', 'Chargers'].concat(type.extras);
  return { sections, basics, gaps: Object.values(gaps), plannedDays: plans.length, totalDays: n };
}

function paletteRank(item) {
  return { in: 3, neutral: 2, off: 1, avoid: 0, unknown: 1 }[paletteFit(item.colour)];
}
