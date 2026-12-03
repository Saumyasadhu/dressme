// store.js
// Everything I save lives in IndexedDB on this phone. Nothing is uploaded.
// Two boxes: 'kv' holds my whole app state as one object, 'photos' holds item photos by item id.

const DB_NAME = 'dressme';
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('kv');
        req.result.createObjectStore('photos');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function dbGet(box, key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(box).objectStore(box).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbSet(box, key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(box, 'readwrite');
    if (value === undefined) tx.objectStore(box).delete(key);
    else tx.objectStore(box).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbAllPhotos() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const out = {};
    const req = db.transaction('photos').objectStore('photos').openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (c) { out[c.key] = c.value; c.continue(); } else resolve(out);
    };
    req.onerror = () => reject(req.error);
  });
}

// ---------- My app state ----------
function freshState() {
  return {
    v: 1,
    me: { season: 'deep-autumn', cold: 'normal', homeId: null, sizes: { top: '', bottom: '', shoe: '', coat: '' } },
    places: [],        // { id, name, country, lat, lon, wind }
    items: [],         // my clothes, see itemDefaults() in closet.js
    plans: {},         // 'YYYY-MM-DD' -> { placeId, dayType }
    trips: [],         // { id, name, placeId, start, end, type, laundry, bag, checked: {} }
    hunts: [],         // shopping hunts
    gaps: {},          // key -> { text, need, date }
    weather: {}        // placeId -> { at, hourly }
  };
}

let S = freshState();
const photoCache = {};   // item id -> data URL, so the closet draws fast

async function loadState() {
  try {
    const saved = await dbGet('kv', 'state');
    if (saved) S = Object.assign(freshState(), saved);
    Object.assign(photoCache, await dbAllPhotos());
  } catch (e) {
    console.warn('Could not open storage', e);
  }
}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => dbSet('kv', 'state', S).catch(e => console.warn('save failed', e)), 300);
}

async function setPhoto(id, dataUrl) {
  if (dataUrl) photoCache[id] = dataUrl; else delete photoCache[id];
  await dbSet('photos', id, dataUrl || undefined);
}

function newId() {
  return Math.random().toString(36).slice(2, 9);
}
