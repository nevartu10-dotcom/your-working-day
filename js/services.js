// Online data: weather (Open-Meteo), geocoding (Nominatim), news (Google News RSS via rss2json).
import { store } from './store.js';
import { lang } from './i18n.js';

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
  return { items: (j.items || []).slice(0, 8).map(i => ({ title: i.title, link: i.link, date: i.pubDate, source: i.author || '' })), more: rss.replace('/rss/', '/') };
}
