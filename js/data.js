// data.js
// My fixed reference tables: categories, brands and their product lines,
// fibres in several languages, colour names and the 12 colour seasons.
// Nothing in here changes while the app runs.

// ---------- Categories ----------
// slot = which part of an outfit the item fills.
// face = true if it sits near my face (stricter palette check).
const CATEGORIES = [
  { id: 'base',     name: 'T-shirt / base top',   slot: 'base',   face: true },
  { id: 'thermal',  name: 'Thermal top',          slot: 'base',   face: true },
  { id: 'shirt',    name: 'Shirt / blouse',       slot: 'base',   face: true },
  { id: 'jumper',   name: 'Jumper / cardigan',    slot: 'mid',    face: true },
  { id: 'fleece',   name: 'Fleece / mid layer',   slot: 'mid',    face: true },
  { id: 'vest',     name: 'Vest / gilet',         slot: 'mid',    face: false },
  { id: 'jacket',   name: 'Jacket',               slot: 'outer',  face: true },
  { id: 'coat',     name: 'Coat / parka',         slot: 'outer',  face: true },
  { id: 'dress',    name: 'Dress',                slot: 'dress',  face: true },
  { id: 'trousers', name: 'Trousers / jeans',     slot: 'bottom', face: false },
  { id: 'skirt',    name: 'Skirt',                slot: 'bottom', face: false },
  { id: 'leggings', name: 'Leggings / thermals',  slot: 'legs',   face: false },
  { id: 'shoes',    name: 'Shoes / boots',        slot: 'shoes',  face: false },
  { id: 'scarf',    name: 'Scarf',                slot: 'scarf',  face: true },
  { id: 'hat',      name: 'Hat',                  slot: 'hat',    face: true },
  { id: 'gloves',   name: 'Gloves',               slot: 'gloves', face: false },
  { id: 'other',    name: 'Other',                slot: 'other',  face: false }
];

const SHOE_ACTIVITIES = ['walking', 'office', 'running', 'hiking', 'evening'];

// hours = when I'm outside on that kind of day; warmer = how many °C warmer moving makes it feel.
const DAY_TYPES = [
  { id: 'office',  name: 'Work',        formal: 'smart',  walk: 'little', hours: [[7, 9], [17, 19]], warmer: 0 },
  { id: 'walk',    name: 'Long walk',   formal: 'casual', walk: 'lots',   hours: [[10, 16]], warmer: 3 },
  { id: 'evening', name: 'Evening out', formal: 'formal', walk: 'little', hours: [[17, 23]], warmer: 0 },
  { id: 'travel',  name: 'Travel day',  formal: 'casual', walk: 'some',   hours: [[7, 21]], warmer: 0 },
  { id: 'sport',   name: 'Sport',       formal: 'casual', walk: 'lots',   hours: [[10, 16]], warmer: 10 },
  { id: 'home',    name: 'At home',     formal: 'casual', walk: 'none',   hours: [[7, 21]], warmer: 0 }
];

// Days I set to "Teaching" before it was merged into Work.
function dayTypeById(id) {
  if (id === 'teach') id = 'office';
  return DAY_TYPES.find(d => d.id === id) || DAY_TYPES[0];
}

// ---------- Brands and product lines ----------
// A line pre-fills category, shape and ratings. I can always change them after.
// Ratings: warmth/breath/comfort 1-5, wind/rain/snow 0 none, 1 some, 2 proof.
const BRANDS = ['Uniqlo', 'ONLY', 'ASOS', 'H&M', 'Zara', 'Max Mara', 'COS', 'Mango',
  'Decathlon', 'Jack Wolfskin', 'The North Face', 'Vero Moda', 'Other'];

const LINES = [
  { brand: 'Uniqlo', name: 'HEATTECH',              cat: 'thermal', thick: 'thin',   warmth: 2, breath: 3, comfort: 4 },
  { brand: 'Uniqlo', name: 'HEATTECH Extra Warm',   cat: 'thermal', thick: 'thin',   warmth: 3, breath: 3, comfort: 4 },
  { brand: 'Uniqlo', name: 'HEATTECH Ultra Warm',   cat: 'thermal', thick: 'medium', warmth: 4, breath: 2, comfort: 4 },
  { brand: 'Uniqlo', name: 'HEATTECH leggings',     cat: 'leggings',thick: 'thin',   warmth: 2, breath: 3, comfort: 4 },
  { brand: 'Uniqlo', name: 'AIRism',                cat: 'base',    thick: 'thin',   warmth: 1, breath: 5, comfort: 5 },
  { brand: 'Uniqlo', name: 'Extra Fine Merino',     cat: 'jumper',  thick: 'thin',   warmth: 3, breath: 4, comfort: 4, fabric: '100% wool' },
  { brand: 'Uniqlo', name: 'Cashmere jumper',       cat: 'jumper',  thick: 'medium', warmth: 4, breath: 4, comfort: 5, fabric: '100% cashmere' },
  { brand: 'Uniqlo', name: 'Souffle Yarn',          cat: 'jumper',  thick: 'medium', warmth: 3, breath: 3, comfort: 4 },
  { brand: 'Uniqlo', name: 'Fleece',                cat: 'fleece',  thick: 'medium', warmth: 3, breath: 3, comfort: 4, fabric: '100% polyester' },
  { brand: 'Uniqlo', name: 'Ultra Light Down vest', cat: 'vest',    thick: 'thin',   warmth: 2, breath: 2, comfort: 4, wind: 1, rain: 1, cons: 'down' },
  { brand: 'Uniqlo', name: 'Ultra Light Down jacket', cat: 'jacket',thick: 'thin',   warmth: 3, breath: 2, comfort: 4, wind: 1, rain: 1, cons: 'down' },
  { brand: 'Uniqlo', name: 'PUFFTECH jacket',       cat: 'jacket',  thick: 'medium', warmth: 3, breath: 2, comfort: 4, wind: 1, rain: 1, cons: 'padded' },
  { brand: 'Uniqlo', name: 'Seamless Down Long Coat', cat: 'coat',  thick: 'thick',  warmth: 5, breath: 2, comfort: 4, wind: 2, rain: 1, cons: 'down', len: 'knee', hood: true },
  { brand: 'Uniqlo', name: 'BLOCKTECH parka',       cat: 'jacket',  thick: 'thin',   warmth: 1, breath: 2, comfort: 4, wind: 2, rain: 2, hood: true },
  { brand: 'Max Mara', name: 'Wool coat',           cat: 'coat',    thick: 'thick',  warmth: 4, breath: 3, comfort: 4, wind: 1, rain: 0, fabric: '100% wool', len: 'knee' },
  { brand: 'Decathlon', name: 'Quechua NH900 parka',cat: 'coat',    thick: 'thick',  warmth: 5, breath: 2, comfort: 4, wind: 2, rain: 2, cons: 'down', len: 'thigh', hood: true }
];

// ---------- Fibres ----------
// Words I might see on a care label, in English, German, French, Spanish, Italian.
// warmth/breath 1-5 per fibre on its own; wind/rain = how well a tight weave of it blocks.
const FIBRES = [
  { id: 'down',      warmth: 5, breath: 3, wind: 0, rain: 0, words: ['down', 'daunen', 'daune', 'duvet', 'piumino', 'piuma', 'plumon', 'plumón'] },
  { id: 'feather',   warmth: 3, breath: 3, wind: 0, rain: 0, words: ['feather', 'feathers', 'federn', 'feder', 'plumes', 'plume', 'piume', 'plumas'] },
  { id: 'cashmere',  warmth: 5, breath: 4, wind: 0, rain: 0, words: ['cashmere', 'kaschmir', 'cachemire', 'cachemira', 'cashmir'] },
  { id: 'wool',      warmth: 4, breath: 4, wind: 1, rain: 1, words: ['wool', 'wolle', 'schurwolle', 'laine', 'lana', 'merino', 'mérinos', 'merinowolle', 'lambswool'] },
  { id: 'alpaca',    warmth: 5, breath: 4, wind: 0, rain: 0, words: ['alpaca', 'alpaka', 'alpage'] },
  { id: 'mohair',    warmth: 4, breath: 4, wind: 0, rain: 0, words: ['mohair', 'mohär'] },
  { id: 'polyester', warmth: 2, breath: 2, wind: 1, rain: 1, words: ['polyester', 'poliéster', 'poliestere', 'pes'] },
  { id: 'polyamide', warmth: 2, breath: 2, wind: 2, rain: 1, words: ['polyamide', 'polyamid', 'poliamida', 'poliammide', 'nylon', 'pa'] },
  { id: 'acrylic',   warmth: 3, breath: 2, wind: 0, rain: 0, words: ['acrylic', 'polyacryl', 'acrylique', 'acrílico', 'acrilico', 'acryl'] },
  { id: 'cotton',    warmth: 2, breath: 4, wind: 0, rain: 0, words: ['cotton', 'baumwolle', 'coton', 'algodón', 'algodon', 'cotone'] },
  { id: 'linen',     warmth: 1, breath: 5, wind: 0, rain: 0, words: ['linen', 'leinen', 'lin', 'lino'] },
  { id: 'silk',      warmth: 2, breath: 4, wind: 0, rain: 0, words: ['silk', 'seide', 'soie', 'seda', 'seta'] },
  { id: 'viscose',   warmth: 1, breath: 4, wind: 0, rain: 0, words: ['viscose', 'viskose', 'viscosa', 'rayon'] },
  { id: 'modal',     warmth: 1, breath: 4, wind: 0, rain: 0, words: ['modal'] },
  { id: 'lyocell',   warmth: 1, breath: 5, wind: 0, rain: 0, words: ['lyocell', 'tencel'] },
  { id: 'elastane',  warmth: 1, breath: 2, wind: 0, rain: 0, words: ['elastane', 'elasthan', 'élasthanne', 'elastan', 'elastano', 'spandex', 'lycra'] },
  { id: 'polypropylene', warmth: 2, breath: 3, wind: 0, rain: 0, words: ['polypropylene', 'polypropylen', 'polipropileno'] },
  { id: 'leather',   warmth: 3, breath: 2, wind: 2, rain: 1, words: ['leather', 'leder', 'cuir', 'piel', 'pelle'] },
  { id: 'fleece',    warmth: 4, breath: 3, wind: 0, rain: 0, words: ['fleece'] },
  { id: 'denim',     warmth: 2, breath: 3, wind: 1, rain: 0, words: ['denim'] }
];

// ---------- Colour names ----------
// Used to name a colour I tap on a photo, and to read colour words in quick type.
const COLOUR_NAMES = [
  ['black', '#111111'], ['charcoal', '#3a3a3a'], ['grey', '#8a8a8a'], ['light grey', '#cfcfcf'],
  ['white', '#ffffff'], ['ivory', '#f4eedb'], ['cream', '#efe4c8'], ['beige', '#d8c3a0'],
  ['camel', '#c19a6b'], ['tan', '#a67b4f'], ['brown', '#6b4226'], ['chocolate', '#4a2c1d'],
  ['espresso', '#3b2418'], ['rust', '#b0461e'], ['burnt orange', '#cc5500'], ['orange', '#f08a24'],
  ['terracotta', '#c0603f'], ['tomato red', '#d03a2a'], ['red', '#c8102e'], ['burgundy', '#6b1f2a'],
  ['wine', '#722f37'], ['pink', '#f2a6c0'], ['fuchsia', '#d6187e'], ['mustard', '#c9962b'],
  ['yellow', '#f2d13a'], ['olive', '#556b2f'], ['khaki', '#8f8a5a'], ['forest green', '#1f4d2b'],
  ['green', '#2e8b57'], ['teal', '#1f5c5c'], ['petrol', '#1d4e5f'], ['navy', '#1b2a4a'],
  ['blue', '#2f5fae'], ['light blue', '#a9c8ea'], ['icy blue', '#d6ebf5'], ['purple', '#5b2c83'],
  ['aubergine', '#4b2238'], ['lilac', '#c8a2d8'], ['mint', '#bfe8d2']
];

// ---------- Colour seasons ----------
// best = colours that suit the season; neutrals = safe basics; avoid = keep away from the face.
const SEASONS = {
  'deep-autumn':  { name: 'Deep Autumn',
    best: ['#4a2c1d', '#3b2418', '#556b2f', '#1f4d2b', '#1f5c5c', '#1d4e5f', '#b0461e', '#cc5500', '#d03a2a', '#6b1f2a', '#722f37', '#c9962b', '#c19a6b', '#4b2238', '#8f8a5a', '#c0603f'],
    neutrals: ['#3b2418', '#3a3a3a', '#c19a6b', '#efe4c8', '#f4eedb', '#111111', '#1b2a4a'],
    avoid: ['#ffffff', '#d6ebf5', '#f2a6c0', '#d6187e', '#cfcfcf', '#c8a2d8', '#bfe8d2'] },
  'warm-autumn':  { name: 'Warm Autumn',
    best: ['#b0461e', '#cc5500', '#c9962b', '#556b2f', '#8f8a5a', '#c19a6b', '#a67b4f', '#c0603f', '#1f5c5c', '#6b4226'],
    neutrals: ['#6b4226', '#c19a6b', '#efe4c8', '#8f8a5a'],
    avoid: ['#111111', '#ffffff', '#d6ebf5', '#d6187e', '#f2a6c0', '#1b2a4a'] },
  'soft-autumn':  { name: 'Soft Autumn',
    best: ['#8f8a5a', '#a67b4f', '#c19a6b', '#c0603f', '#556b2f', '#7a8f86', '#b38b6d', '#9c6b5e'],
    neutrals: ['#a67b4f', '#d8c3a0', '#efe4c8', '#8a8a8a'],
    avoid: ['#111111', '#ffffff', '#d6187e', '#c8102e', '#2f5fae'] },
  'deep-winter':  { name: 'Deep Winter',
    best: ['#111111', '#1b2a4a', '#6b1f2a', '#c8102e', '#1f4d2b', '#5b2c83', '#1d4e5f', '#ffffff', '#d6187e'],
    neutrals: ['#111111', '#3a3a3a', '#1b2a4a', '#ffffff'],
    avoid: ['#c19a6b', '#c9962b', '#cc5500', '#d8c3a0', '#a67b4f'] },
  'cool-winter':  { name: 'Cool Winter',
    best: ['#111111', '#ffffff', '#1b2a4a', '#2f5fae', '#d6187e', '#5b2c83', '#c8102e', '#d6ebf5'],
    neutrals: ['#111111', '#8a8a8a', '#1b2a4a', '#ffffff'],
    avoid: ['#c19a6b', '#c9962b', '#cc5500', '#b0461e', '#a67b4f'] },
  'bright-winter':{ name: 'Bright Winter',
    best: ['#111111', '#ffffff', '#c8102e', '#d6187e', '#2f5fae', '#2e8b57', '#5b2c83', '#f2d13a'],
    neutrals: ['#111111', '#ffffff', '#1b2a4a', '#3a3a3a'],
    avoid: ['#c19a6b', '#8f8a5a', '#d8c3a0', '#a67b4f'] },
  'light-spring': { name: 'Light Spring',
    best: ['#f2d13a', '#f08a24', '#bfe8d2', '#a9c8ea', '#f2a6c0', '#efe4c8', '#c0603f'],
    neutrals: ['#efe4c8', '#d8c3a0', '#cfcfcf'],
    avoid: ['#111111', '#3b2418', '#6b1f2a', '#1b2a4a'] },
  'warm-spring':  { name: 'Warm Spring',
    best: ['#f08a24', '#f2d13a', '#c0603f', '#2e8b57', '#c19a6b', '#d03a2a', '#1f5c5c'],
    neutrals: ['#c19a6b', '#efe4c8', '#a67b4f'],
    avoid: ['#111111', '#1b2a4a', '#d6187e', '#5b2c83'] },
  'bright-spring':{ name: 'Bright Spring',
    best: ['#d03a2a', '#f08a24', '#f2d13a', '#2e8b57', '#2f5fae', '#d6187e', '#1f5c5c'],
    neutrals: ['#1b2a4a', '#efe4c8', '#c19a6b'],
    avoid: ['#8f8a5a', '#a67b4f', '#3b2418'] },
  'light-summer': { name: 'Light Summer',
    best: ['#a9c8ea', '#c8a2d8', '#f2a6c0', '#bfe8d2', '#d6ebf5', '#cfcfcf'],
    neutrals: ['#cfcfcf', '#8a8a8a', '#ffffff'],
    avoid: ['#111111', '#cc5500', '#b0461e', '#3b2418'] },
  'cool-summer':  { name: 'Cool Summer',
    best: ['#1b2a4a', '#2f5fae', '#a9c8ea', '#c8a2d8', '#722f37', '#f2a6c0', '#8a8a8a'],
    neutrals: ['#8a8a8a', '#1b2a4a', '#cfcfcf'],
    avoid: ['#cc5500', '#c9962b', '#b0461e', '#c19a6b'] },
  'soft-summer':  { name: 'Soft Summer',
    best: ['#7a8f86', '#8a8a8a', '#a9c8ea', '#c8a2d8', '#722f37', '#9c6b5e', '#1d4e5f'],
    neutrals: ['#8a8a8a', '#cfcfcf', '#1b2a4a'],
    avoid: ['#111111', '#ffffff', '#f08a24', '#d03a2a'] }
};
