// Online data: weather (Open-Meteo), geocoding (Nominatim), news (Google News RSS via rss2json).
import { store } from './store.js';
import { lang } from './i18n.js';
import { MARKET_SERVER } from './config.js';

export const marketServer = () => (store.d.market.serverUrl || MARKET_SERVER || '').replace(/\/+$/, '');

const cache = new Map();
async function cachedJson(url, ttlMs) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const lsKey = 'vc:' + url;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const v = await r.json();
    cache.set(url, { t: Date.now(), v });
    try { localStorage.setItem(lsKey, JSON.stringify({ t: Date.now(), v })); } catch {}
    return v;
  } catch (e) {
    // offline fallback: last stored copy
    const old = JSON.parse(localStorage.getItem(lsKey) || 'null');
    if (old) return { ...old.v, _stale: old.t };
    throw e;
  }
}

export async function getWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}`
    + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m'
    + '&hourly=temperature_2m,precipitation,precipitation_probability,wind_speed_10m,relative_humidity_2m,weather_code'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,wind_speed_10m_max'
    + '&past_days=3&forecast_days=7&timezone=auto&wind_speed_unit=ms';
  const w = await cachedJson(url, 15 * 60e3);
  return analyse(w);
}

function analyse(w) {
  const now = Date.now();
  const H = w.hourly, times = H.time.map(s => new Date(s).getTime());
  let past72 = 0, firstRain = null, idxNow = 0;
  for (let i = 0; i < times.length; i++) {
    const tm = times[i];
    if (tm <= now) idxNow = i;
    if (tm > now - 72 * 36e5 && tm <= now) past72 += H.precipitation[i] || 0;
    if (!firstRain && tm > now && tm <= now + 72 * 36e5 && (H.precipitation[i] || 0) >= 0.2) {
      // sum this rain spell
      let sum = 0, j = i;
      while (j < times.length && (H.precipitation[j] || 0) > 0) sum += H.precipitation[j++];
      firstRain = { time: tm, mm: H.precipitation[i], spellMm: sum, prob: H.precipitation_probability?.[i] };
    }
  }
  const D = w.daily;
  const todayIdx = 3; // past_days=3 → index 3 is today
  const pastDays = [0, 1, 2].map(i => ({ date: D.time[i], mm: D.precipitation_sum[i] || 0 }));
  const days = D.time.slice(todayIdx).map((d, k) => {
    const i = k + todayIdx;
    return { date: d, code: D.weather_code[i], max: D.temperature_2m_max[i], min: D.temperature_2m_min[i], mm: D.precipitation_sum[i],
      prob: D.precipitation_probability_max[i], wind: D.wind_speed_10m_max[i], sunrise: D.sunrise[i], sunset: D.sunset[i] };
  });
  const hours = [];
  for (let i = idxNow; i < Math.min(times.length, idxNow + 48); i++) {
    const rainSoon = [0, 1, 2].some(k => (H.precipitation[i + k] || 0) > 0.1);
    const wind = H.wind_speed_10m[i], temp = H.temperature_2m[i];
    const spray = !rainSoon && wind <= 4 && wind >= 0.5 && temp >= 5 && temp <= 25 ? 'good' : (!rainSoon && wind <= 5 ? 'ok' : 'bad');
    hours.push({ time: times[i], temp, mm: H.precipitation[i], prob: H.precipitation_probability?.[i], wind, rh: H.relative_humidity_2m[i], code: H.weather_code[i], spray });
  }
  return { current: w.current, past72, firstRain, pastDays, days, hours, stale: w._stale };
}

const WMO = {
  0: ['☀️', 'clear'], 1: ['🌤️', 'mainlyClear'], 2: ['⛅', 'partlyCloudy'], 3: ['☁️', 'overcast'], 45: ['🌫️', 'fog'], 48: ['🌫️', 'fog'],
  51: ['🌦️', 'drizzle'], 53: ['🌦️', 'drizzle'], 55: ['🌦️', 'drizzle'], 56: ['🌧️', 'freezingDrizzle'], 57: ['🌧️', 'freezingDrizzle'],
  61: ['🌧️', 'rain'], 63: ['🌧️', 'rain'], 65: ['🌧️', 'heavyRain'], 66: ['🌧️', 'freezingRain'], 67: ['🌧️', 'freezingRain'],
  71: ['🌨️', 'snow'], 73: ['🌨️', 'snow'], 75: ['❄️', 'heavySnow'], 77: ['🌨️', 'snow'], 80: ['🌦️', 'showers'], 81: ['🌧️', 'showers'],
  82: ['⛈️', 'heavyRain'], 85: ['🌨️', 'snowShowers'], 86: ['❄️', 'snowShowers'], 95: ['⛈️', 'thunder'], 96: ['⛈️', 'thunder'], 99: ['⛈️', 'thunder'],
};
export const wmo = code => WMO[code] || ['🌡️', 'unknown'];

export async function geocode(q) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { 'Accept-Language': lang() } });
  const j = await r.json();
  if (!j.length) return null;
  return { lat: +j[0].lat, lon: +j[0].lon, country: j[0].address?.country_code || 'fi', label: j[0].display_name };
}
export async function reverseGeocode(lat, lon) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=12&lat=${lat}&lon=${lon}`, { headers: { 'Accept-Language': lang() } });
    const j = await r.json();
    const a = j.address || {};
    return a.village || a.town || a.city || a.municipality || a.county || j.display_name || '';
  } catch { return ''; }
}

// Farming news for the user's home country via Google News RSS.
const NEWS_Q = {
  fi: { q: 'maatalous OR maanviljely OR viljelijä', hl: 'fi', gl: 'FI' },
  se: { q: 'jordbruk OR lantbruk', hl: 'sv', gl: 'SE' },
  ee: { q: 'põllumajandus', hl: 'et', gl: 'EE' },
  no: { q: 'landbruk', hl: 'no', gl: 'NO' },
  de: { q: 'Landwirtschaft', hl: 'de', gl: 'DE' },
  gb: { q: 'farming agriculture', hl: 'en-GB', gl: 'GB' },
  us: { q: 'farming agriculture', hl: 'en-US', gl: 'US' },
};
export async function getNews() {
  const c = (store.d.profile.country || 'fi').toLowerCase();
  const cfg = NEWS_Q[c] || { q: 'agriculture farming', hl: 'en', gl: c.toUpperCase() };
  const q = store.d.settings.newsTopic || cfg.q;
  const rss = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${cfg.hl}&gl=${cfg.gl}&ceid=${cfg.gl}:${cfg.hl.split('-')[0]}`;
  const j = await cachedJson(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rss)}`, 60 * 60e3);
  if (j.status && j.status !== 'ok') throw new Error(j.message || 'news error');
  // Google News titles end with " - Source name"; split it off so the source can be shown next to the date.
  const split = i => {
    const title = String(i.title || ''), cut = title.lastIndexOf(' - ');
    const fromTitle = cut > 0 ? title.slice(cut + 3).trim() : '';
    const source = (typeof i.source === 'string' ? i.source : i.source?.title) || fromTitle || i.author || '';
    return { title: fromTitle && source === fromTitle ? title.slice(0, cut).trim() : title, source };
  };
  return { items: (j.items || []).slice(0, 8).map(i => ({ ...split(i), link: i.link, date: i.pubDate })), more: rss.replace('/rss/', '/') };
}

// ---------- Commodity market data (API Ninjas, free plan = last daily settlement) ----------
// Prices are US exchange futures; converted to EUR with ECB rates (Frankfurter).
export const MARKETS = [
  { id: 'wheat', name: ['Wheat (CBOT futures)', 'Vehnä (CBOT-futuuri)'], unit: '€/t', kg: 27.2155 },
  { id: 'oat', name: ['Oats (CBOT futures)', 'Kaura (CBOT-futuuri)'], unit: '€/t', kg: 14.5150 },
  { id: 'corn', name: ['Corn (CBOT futures)', 'Maissi (CBOT-futuuri)'], unit: '€/t', kg: 25.4012 },
  { id: 'soybean', name: ['Soybeans (CBOT futures)', 'Soijapapu (CBOT-futuuri)'], unit: '€/t', kg: 27.2155 },
  { id: 'heating_oil', name: ['Heating oil / diesel reference (NYMEX)', 'Lämmitysöljy / diesel-viite (NYMEX)'], unit: '€/l' },
  { id: 'brent_crude_oil', name: ['Brent crude oil', 'Brent-raakaöljy'], unit: '€/bbl' },
];

async function usdToEur() {
  const j = await cachedJson('https://api.frankfurter.app/latest?from=USD&to=EUR', 6 * 3600e3);
  const r = j?.rates?.EUR;
  if (!r) throw new Error('fx');
  return r;
}

function toDate(u) {
  if (u == null) return null;
  const n = Number(u);
  const d = isFinite(n) ? new Date(n < 1e12 ? n * 1000 : n) : new Date(u);
  return isNaN(d) ? null : d.toISOString().slice(0, 10);
}

/** Convert an API Ninjas quote to EUR in the app's unit. */
function convert(def, raw, fx) {
  const cur = String(raw.currency_unit || 'USD').toUpperCase();
  const toMajor = cur.endsWith('X') ? 0.01 : 1; // USX = US cents
  const toEur = (cur.startsWith('EU') ? 1 : fx) * toMajor;
  const unit = String(raw.unit || '').toLowerCase();
  let per = 1; // factor from "per source unit" to "per app unit"
  if (def.kg && unit.includes('bushel')) per = 1000 / def.kg;
  else if (def.unit === '€/l' && unit.includes('gallon')) per = 1 / 3.78541;
  const c = v => (v == null || v === '' ? null : Number(v) * toEur * per);
  return { price: c(raw.price), prevClose: c(raw.previous_close), high52: c(raw.high_52w), low52: c(raw.low_52w),
    high24: c(raw.high_24h), low24: c(raw.low_24h), changePct: raw.change_24h_percent != null ? Number(raw.change_24h_percent) : null,
    date: toDate(raw.updated) || new Date().toISOString().slice(0, 10), contract: raw.futures_contract_month || raw.futures_contract || '',
    exchange: raw.exchange || '', rawPrice: raw.price, rawUnit: `${raw.currency_unit || ''}/${raw.unit || ''}`, fx };
}

/** Fetch all markets, record one point per settlement date into store.d.market. */
export async function refreshMarkets(force = false) {
  const M = store.d.market;
  if (!marketServer() && !M.apiKey) throw new Error('nokey');
  if (!force && M.lastFetch && Date.now() - M.lastFetch < 3 * 3600e3) return M;
  if (marketServer()) return refreshFromServer(M, force);
  const fx = await usdToEur();
  const errors = [];
  for (const def of MARKETS) {
    try {
      const r = await fetch(`https://api.api-ninjas.com/v1/commodityprice?name=${def.id}`, { headers: { 'X-Api-Key': M.apiKey } });
      if (r.status === 400 || r.status === 401 || r.status === 403) {
        const txt = await r.text();
        if (/key/i.test(txt)) throw Object.assign(new Error('badkey'), { fatal: true });
        throw new Error(txt.slice(0, 120) || 'HTTP ' + r.status);
      }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      let raw = await r.json();
      if (Array.isArray(raw)) raw = raw[0];
      if (!raw || raw.price == null) throw new Error('no data');
      const q = convert(def, raw, fx);
      const item = (M.items[def.id] ||= { history: [] });
      item.last = q; item.error = null;
      item.history = item.history.filter(h => h.date !== q.date);
      item.history.push({ date: q.date, price: q.price });
      // add previous close as a point the first time, so the trend line has a start
      if (item.history.length === 1 && q.prevClose != null) {
        const d = new Date(q.date + 'T12:00'); d.setDate(d.getDate() - (d.getDay() === 1 ? 3 : 1));
        item.history.unshift({ date: d.toISOString().slice(0, 10), price: q.prevClose });
      }
      item.history = item.history.slice(-1000);
    } catch (e) {
      if (e.fatal) { M.error = 'badkey'; store.save(); throw e; }
      (M.items[def.id] ||= { history: [] }).error = e.message;
      errors.push(def.id);
    }
  }
  M.error = errors.length === MARKETS.length ? 'failed' : null;
  M.lastFetch = Date.now();
  store.save();
  return M;
}

/** Preferred: read prices + shared daily history from the Cloudflare Worker. */
async function refreshFromServer(M, force) {
  let j;
  try {
    const r = await fetch(`${marketServer()}/markets${force ? '?refresh=1' : ''}`);
    j = await r.json();
    if (!r.ok) throw new Error(j?.error || 'HTTP ' + r.status);
  } catch (e) { M.error = 'failed'; store.save(); throw e; }
  for (const def of MARKETS) {
    const src = j.items?.[def.id];
    const item = (M.items[def.id] ||= { history: [] });
    if (!src?.last) { item.error = src?.error || 'no data'; continue; }
    item.last = src.last; item.error = null;
    const byDate = new Map(item.history.map(h => [h.date, h]));
    for (const h of src.history || []) byDate.set(h.date, h);   // server wins
    item.history = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-1500);
  }
  M.error = null; M.lastFetch = Date.now(); M.serverUpdated = j.updated || null;
  store.save();
  return M;
}
