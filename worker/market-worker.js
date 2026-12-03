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

// yahoo: continuous front-month futures symbol used once to backfill 12 months of daily closes
const MARKETS = [
  { id: 'wheat', unit: '€/t', kg: 27.2155, yahoo: 'ZW=F', srcUnit: 'bushel' },
  { id: 'oat', unit: '€/t', kg: 14.5150, yahoo: 'ZO=F', srcUnit: 'bushel' },
  { id: 'corn', unit: '€/t', kg: 25.4012, yahoo: 'ZC=F', srcUnit: 'bushel' },
  { id: 'soybean', unit: '€/t', kg: 27.2155, yahoo: 'ZS=F', srcUnit: 'bushel' },
  { id: 'heating_oil', unit: '€/l', yahoo: 'HO=F', srcUnit: 'gallon' },
  { id: 'brent_crude_oil', unit: '€/bbl', yahoo: 'BZ=F', srcUnit: 'barrel' },
];
const BACKFILL_RETRY_MS = 6 * 3600e3;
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
    if (needsBackfill(data) || url.searchParams.has('backfill')) {
      try { data = await backfill(env, data, url.searchParams.has('backfill')); } catch (e) { data.backfillWarning = String(e.message || e); }
    }
    return json(data, 200, { ...cors, 'Cache-Control': 'public, max-age=600' });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(refresh(env).then(d => (needsBackfill(d) ? backfill(env, d) : d)));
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

// ---------- 12-month history backfill (Yahoo Finance daily closes + ECB daily FX) ----------
function needsBackfill(data) {
  const b = data.backfill || {};
  return MARKETS.some(m => !b[m.id]?.done && (!b[m.id]?.tried || Date.now() - b[m.id].tried > BACKFILL_RETRY_MS));
}

async function backfill(env, data, force = false) {
  data.backfill ||= {};
  const from = new Date(); from.setUTCFullYear(from.getUTCFullYear() - 1); from.setUTCDate(from.getUTCDate() - 7);
  const fxByDate = await fxSeries(from.toISOString().slice(0, 10));
  for (const def of MARKETS) {
    const st = (data.backfill[def.id] ||= {});
    if (st.done && !force) continue;
    st.tried = Date.now();
    try {
      const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(def.yahoo)}?range=1y&interval=1d`,
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ValtraApp/1.0)', Accept: 'application/json' } });
      if (!r.ok) throw new Error('Yahoo HTTP ' + r.status);
      const j = await r.json();
      const res = j?.chart?.result?.[0];
      const ts = res?.timestamp || [], close = res?.indicators?.quote?.[0]?.close || [];
      if (!ts.length) throw new Error('Yahoo: no data');
      const currency = res.meta?.currency || 'USD', off = res.meta?.gmtoffset || 0;
      const item = (data.items[def.id] ||= { unit: def.unit, history: [] });
      const byDate = new Map(item.history.map(h => [h.date, h]));   // keep daily API Ninjas points
      // Sanity check against today's API Ninjas price: fixes a cents/dollars mix-up, rejects mismatched series
      let scale = 1;
      const lastIdx = close.map((c, i) => (c != null ? i : -1)).filter(i => i >= 0).pop();
      if (item.last?.price && lastIdx != null) {
        const y = close[lastIdx] * factor(def, currency, def.srcUnit, fxOn(fxByDate, new Date().toISOString().slice(0, 10)));
        const ratio = item.last.price / y;
        if (ratio > 50 && ratio < 200) scale = 100; else if (ratio > 0.005 && ratio < 0.02) scale = 0.01;
        else if (ratio < 0.6 || ratio > 1.6) throw new Error(`Yahoo series does not match current price (ratio ${ratio.toFixed(2)})`);
      }
      let added = 0;
      for (let i = 0; i < ts.length; i++) {
        if (close[i] == null || !isFinite(close[i])) continue;
        const date = new Date((ts[i] + off) * 1000).toISOString().slice(0, 10);
        if (byDate.has(date)) continue;
        const fx = fxOn(fxByDate, date);
        if (!fx) continue;
        byDate.set(date, { date, price: round(close[i] * scale * factor(def, currency, def.srcUnit, fx)) });
        added++;
      }
      item.history = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_HISTORY);
      st.done = new Date().toISOString().slice(0, 10); st.points = added; st.error = null;
    } catch (e) { st.error = String(e.message || e); }
  }
  await env.MARKET_KV.put('markets', JSON.stringify(data));
  return data;
}

async function fxSeries(fromIso) {
  const r = await fetch(`https://api.frankfurter.app/${fromIso}..?from=USD&to=EUR`);
  if (!r.ok) throw new Error('FX series HTTP ' + r.status);
  const j = await r.json();
  const dates = Object.keys(j.rates || {}).sort();
  if (!dates.length) throw new Error('FX series empty');
  return { dates, rates: Object.fromEntries(dates.map(d => [d, j.rates[d].EUR])) };
}
function fxOn(s, date) { // latest ECB rate on or before the date
  let lo = 0, hi = s.dates.length - 1, best = null;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (s.dates[m] <= date) { best = s.dates[m]; lo = m + 1; } else hi = m - 1; }
  return best ? s.rates[best] : s.rates[s.dates[0]];
}

async function usdToEur() {
  const r = await fetch('https://api.frankfurter.app/latest?from=USD&to=EUR');
  if (!r.ok) throw new Error('FX HTTP ' + r.status);
  const j = await r.json();
  if (!j?.rates?.EUR) throw new Error('FX missing');
  return j.rates.EUR;
}

/** Multiplier from a quote (currency per source unit) to EUR per app unit. */
function factor(def, currency, srcUnit, fx) {
  const cur = String(currency || 'USD').toUpperCase();
  const toMajor = cur.endsWith('X') || cur === 'USC' ? 0.01 : 1;   // USX / USc = US cents
  const toEur = (cur.startsWith('EU') ? 1 : fx) * toMajor;
  const unit = String(srcUnit || '').toLowerCase();
  let per = 1;
  if (def.kg && unit.includes('bushel')) per = 1000 / def.kg;      // per bushel → per tonne
  else if (def.unit === '€/l' && unit.includes('gallon')) per = 1 / 3.78541;
  return toEur * per;
}

function convert(def, raw, fx) {
  const f = factor(def, raw.currency_unit, raw.unit, fx);
  const c = v => (v == null || v === '' || !isFinite(Number(v)) ? null : round(Number(v) * f));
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
