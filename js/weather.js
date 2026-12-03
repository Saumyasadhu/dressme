// weather.js
// Forecasts come from Open-Meteo (free, no key, CC BY 4.0). I save each place's
// 16-day hourly forecast on the phone, so the app still works offline with the last copy.

const WEATHER_FIELDS = 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,snowfall,wind_speed_10m,wind_gusts_10m,weather_code';
const FRESH_FOR = 3 * 60 * 60 * 1000;   // refetch after 3 hours

async function searchPlaces(name) {
  const url = 'https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&format=json&name=' + encodeURIComponent(name);
  const res = await fetch(url);
  if (!res.ok) throw new Error('Place search failed');
  const data = await res.json();
  return (data.results || []).map(r => ({
    name: r.name, country: r.country || '', region: r.admin1 || '',
    lat: r.latitude, lon: r.longitude
  }));
}

async function fetchForecast(place) {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + place.lat + '&longitude=' + place.lon +
    '&hourly=' + WEATHER_FIELDS + '&timezone=auto&forecast_days=16&wind_speed_unit=kmh';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Forecast failed');
  const data = await res.json();
  S.weather[place.id] = { at: Date.now(), hourly: data.hourly };
  save();
  return S.weather[place.id];
}

// Uses the saved copy if it's fresh; otherwise tries the internet and falls back to the saved copy.
async function getForecast(place, force) {
  const saved = S.weather[place.id];
  if (!force && saved && Date.now() - saved.at < FRESH_FOR) return saved;
  try { return await fetchForecast(place); }
  catch (e) { return saved || null; }
}

const WEATHER_WORDS = {
  0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Fog',
  51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
  80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers',
  95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm'
};

// Sums up one day between 07:00 and 21:00, the hours I'm likely to be out and about.
function daySummary(forecast, date) {
  if (!forecast || !forecast.hourly) return null;
  const H = forecast.hourly;
  let hours = [];
  H.time.forEach((t, i) => {
    if (t.slice(0, 10) !== date) return;
    const h = +t.slice(11, 13);
    if (h < 6 || h > 23) return;
    hours.push({
      h, temp: H.temperature_2m[i], feels: H.apparent_temperature[i],
      pp: H.precipitation_probability[i] ?? 0, rain: H.precipitation[i] ?? 0,
      snow: H.snowfall[i] ?? 0, wind: H.wind_speed_10m[i] ?? 0,
      gust: H.wind_gusts_10m[i] ?? 0, code: H.weather_code[i]
    });
  });
  if (!hours.length) return null;
  const all = hours;
  hours = hours.filter(x => x.h >= 7 && x.h <= 21);   // the day's overview uses 07:00 to 21:00
  const max = k => Math.max(...hours.map(x => x[k]));
  const min = k => Math.min(...hours.map(x => x[k]));
  const sum = k => hours.reduce((s, x) => s + x[k], 0);
  // The "main" weather is the most common code in the middle of the day.
  const mid = hours.filter(x => x.h >= 10 && x.h <= 17);
  const codes = (mid.length ? mid : hours).map(x => x.code);
  const code = codes.sort((a, b) => codes.filter(c => c === b).length - codes.filter(c => c === a).length)[0];
  return {
    date, hours, all, code, words: WEATHER_WORDS[code] || '',
    tempMin: min('temp'), tempMax: max('temp'),
    feelsMin: min('feels'), feelsMax: max('feels'),
    windMax: max('wind'), gustMax: max('gust'),
    rainMm: sum('rain'), rainProb: max('pp'), snowCm: sum('snow'),
    savedAt: forecast.at
  };
}

function round(n) { return Math.round(n); }

// ---------- My phone's location ----------
function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('No location on this device'));
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }),
      err => reject(err), { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
  });
}

// Turns coordinates into a town name using OpenStreetMap's Nominatim.
async function placeName(lat, lon) {
  try {
    const res = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=en&lat=' + lat + '&lon=' + lon);
    const a = (await res.json()).address || {};
    return { name: a.city || a.town || a.village || a.municipality || a.county || 'My location', country: a.country || '' };
  } catch (e) {
    return { name: 'My location', country: '' };
  }
}

function kmBetween(a, b) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// "Follow me": keeps S.here up to date (at most every 30 minutes).
let hereTried = 0;
async function updateHere() {
  if (Date.now() - hereTried < 30 * 60 * 1000 && S.here) return false;
  hereTried = Date.now();
  try {
    const pos = await getPosition();
    const moved = !S.here || kmBetween(S.here, pos) > 5;
    if (moved) {
      const n = await placeName(pos.lat, pos.lon);
      const home = homePlace();
      S.here = { id: 'here', name: n.name, country: n.country, lat: pos.lat, lon: pos.lon, wind: home ? home.wind : 25 };
      delete S.weather.here;
      save();
    }
    return moved;
  } catch (e) {
    return false;
  }
}

// The same day, but only the hours I'm out for this activity (e.g. Work = 07-09 and 17-19).
function forActivity(w, dayTypeId) {
  const day = dayTypeById(dayTypeId);
  const src = w.all || w.hours;
  const inWindow = x => day.hours.some(([a, b]) => x.h >= a && x.h <= b);
  let hours = src.filter(inWindow);
  if (!hours.length) hours = w.hours;
  const max = k => Math.max(...hours.map(x => x[k]));
  const min = k => Math.min(...hours.map(x => x[k]));
  const sum = k => hours.reduce((t, x) => t + x[k], 0);
  return Object.assign({}, w, {
    hours, window: day.hours, warmer: day.warmer,
    tempMin: min('temp'), tempMax: max('temp'), feelsMin: min('feels'), feelsMax: max('feels'),
    windMax: max('wind'), gustMax: max('gust'), rainMm: sum('rain'), rainProb: max('pp'), snowCm: sum('snow')
  });
}

function windowLabel(win) {
  return win.map(([a, b]) => String(a).padStart(2, '0') + ':00 to ' + String(b).padStart(2, '0') + ':00').join(' and ');
}
