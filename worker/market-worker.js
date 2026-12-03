/**
 * Valtra App – market price Worker (Cloudflare Workers, single file, no build step)
 *
 * GET /markets  → { updated, fx, items: { wheat: { name, unit, last:{...}, history:[{date,price}] }, ... } }
 * Cron trigger  → fetches the latest settlement prices once a day and stores them, so the
 *                 trend line grows every day even if nobody opens the app.
 *
 * Bindings (see wrangler.jsonc in the repo root):
 *   API_NINJAS_KEY  – secret, your API Ninjas key
 *   MARKET_KV       – KV namespace for price history
 *   ALLOWED_ORIGIN  – optional, e.g. https://nevartu10-dotcom.github.io  (default: *)
 */

const MARKETS = [
  { id: 'wheat', unit: '€/t', kg: 27.2155 },
  { id: 'oat', unit: '€/t', kg: 14.5150 },
  { id: 'corn', unit: '€/t', kg: 25.4012 },
  { id: 'soybean', unit: '€/t', kg: 27.2155 },
  { id: 'heating_oil', unit: '€/l' },
  { id: 'brent_crude_oil', unit: '€/bbl' },
];
const STALE_MS = 3 * 3600e3;   // refresh on request if data is older than this
const MAX_HISTORY = 1500;      // ~6 years of trading days

export default {
  async fetch(req, env, ctx) {
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    if (url.pathname === '/health') return json({ ok: true, service: 'valtra-app-markets' }, 200, cors);
    if (url.pathname !== '/markets') {
      // Not an API route: let the static app handle it (only reached when no file matched)
      return env.ASSETS ? env.ASSETS.fetch(req) : json({ error: 'not found' }, 404, cors);
    }
    if (!env.API_NINJAS_KEY || !env.MARKET_KV) return json({ error: 'worker not configured (API_NINJAS_KEY / MARKET_KV missing)' }, 500, cors);

    let data = await load(env);
    if (!data.updated || Date.now() - data.updated > STALE_MS || url.searchParams.has('refresh')) {
      try { data = await refresh(env); }
      catch (e) { if (!data.updated) return json({ error: String(e.message || e) }, 502, cors); data.warning = 'refresh failed, serving saved data'; }
    }
    return json(data, 200, { ...cors, 'Cache-Control': 'public, max-age=600' });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(refresh(env));
  },
};

async function load(env) {
  return (await env.MARKET_KV.get('markets', 'json')) || { updated: 0, items: {} };
}

async function refresh(env) {
  const data = await load(env);
  const fx = await usdToEur();
  let ok = 0;
  for (const def of MARKETS) {
    const item = (data.items[def.id] ||= { unit: def.unit, history: [] });
    try {
      const r = await fetch(`https://api.api-ninjas.com/v1/commodityprice?name=${def.id}`, { headers: { 'X-Api-Key': env.API_NINJAS_KEY } });
      if (!r.ok) throw new Error(`API Ninjas HTTP ${r.status}: ${(await r.text()).slice(0, 120)}`);
      let raw = await r.json();
      if (Array.isArray(raw)) raw = raw[0];
      if (!raw || raw.price == null) throw new Error('no price in response');
      const q = convert(def, raw, fx);
      item.unit = def.unit; item.last = q; item.error = null;
      if (!item.history.length && q.prevClose != null) item.history.push({ date: prevTradingDay(q.date), price: q.prevClose });
      item.history = item.history.filter(h => h.date !== q.date);
      item.history.push({ date: q.date, price: q.price });
      item.history.sort((a, b) => a.date.localeCompare(b.date));
      item.history = item.history.slice(-MAX_HISTORY);
      ok++;
    } catch (e) { item.error = String(e.message || e); }
  }
  if (!ok) throw new Error('all markets failed: ' + Object.values(data.items).map(i => i.error).filter(Boolean)[0]);
  data.updated = Date.now(); data.fx = fx; delete data.warning;
  await env.MARKET_KV.put('markets', JSON.stringify(data));
  return data;
}

async function usdToEur() {
  const r = await fetch('https://api.frankfurter.app/latest?from=USD&to=EUR');
  if (!r.ok) throw new Error('FX HTTP ' + r.status);
  const j = await r.json();
  if (!j?.rates?.EUR) throw new Error('FX missing');
  return j.rates.EUR;
}

function convert(def, raw, fx) {
  const cur = String(raw.currency_unit || 'USD').toUpperCase();
  const toMajor = cur.endsWith('X') ? 0.01 : 1;              // USX = US cents
  const toEur = (cur.startsWith('EU') ? 1 : fx) * toMajor;
  const unit = String(raw.unit || '').toLowerCase();
  let per = 1;
  if (def.kg && unit.includes('bushel')) per = 1000 / def.kg;  // per bushel → per tonne
  else if (def.unit === '€/l' && unit.includes('gallon')) per = 1 / 3.78541;
  const c = v => (v == null || v === '' || !isFinite(Number(v)) ? null : round(Number(v) * toEur * per));
  return {
    price: c(raw.price), prevClose: c(raw.previous_close), high52: c(raw.high_52w), low52: c(raw.low_52w),
    high24: c(raw.high_24h), low24: c(raw.low_24h),
    changePct: raw.change_24h_percent != null ? Number(raw.change_24h_percent) : null,
    date: toDate(raw.updated), contract: raw.futures_contract_month || raw.futures_contract || '',
    exchange: raw.exchange || '', rawPrice: raw.price, rawUnit: `${raw.currency_unit || ''}/${raw.unit || ''}`, fx,
  };
}
const round = v => Math.round(v * 10000) / 10000;
function toDate(u) {
  const n = Number(u);
  const d = u == null ? new Date() : isFinite(n) ? new Date(n < 1e12 ? n * 1000 : n) : new Date(u);
  return (isNaN(d) ? new Date() : d).toISOString().slice(0, 10);
}
function prevTradingDay(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  do d.setUTCDate(d.getUTCDate() - 1); while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  return d.toISOString().slice(0, 10);
}

function corsHeaders(req, env) {
  const allowed = (env.ALLOWED_ORIGIN || '*').split(',').map(s => s.trim());
  const origin = req.headers.get('Origin') || '';
  const allow = allowed.includes('*') ? '*' : allowed.includes(origin) ? origin : allowed[0];
  return { 'Access-Control-Allow-Origin': allow, 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
}
function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
}
