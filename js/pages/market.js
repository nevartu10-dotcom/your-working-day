import { store, uid } from '../store.js';
import { t, lang } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, formData, num, money, fmtDate, fmtDateTime, today, trendChart, confirmSheet, toast } from '../util.js';
import { MARKETS, refreshMarkets, marketServer } from '../services.js';
import { rerender } from '../app.js';

const SOURCES = [
  ['Euronext – milling wheat & rapeseed futures (MATIF)', 'https://live.euronext.com/en/products/commodities/milling-wheat-derivatives'],
  ['Luke – Natural Resources Institute Finland, statistics', 'https://www.luke.fi/en/statistics'],
  ['EU Agri-food data portal – market prices', 'https://agridata.ec.europa.eu/'],
];
const RANGES = { '1m': 31, '3m': 92, '1y': 366, all: 1e6 };
const L_ = x => x[lang() === 'fi' ? 1 : 0];
const sorted = h => h.slice().sort((a, b) => a.date.localeCompare(b.date));
const inRange = (h, r) => { const from = new Date(); from.setDate(from.getDate() - RANGES[r]); const f = from.toISOString().slice(0, 10); return h.filter(x => x.date >= f); };
const dayLabel = d => (d === today() ? t('todayLabel') : fmtDate(d));
const chg = pct => pct == null || !isFinite(pct) ? '' : Math.abs(pct) < 0.05 ? '<span class="small muted">± 0 %</span>' :
  `<span class="small" style="color:${pct >= 0 ? '#fff' : 'var(--red)'}">${pct >= 0 ? '▲' : '▼'} ${num(Math.abs(pct), 1)} %</span>`;

const chg12 = (h, now) => { const r = inRange(h, '1y'); return r.length > 1 && r[0].price ? `<span>${t('vs12mAgo')} ${chg((now - r[0].price) / r[0].price * 100)}</span>` : ''; };

// ---------- Live markets ----------
function renderMarkets(view) {
  const M = store.d.market;
  if (!M.apiKey && !marketServer()) {
    view.innerHTML = `<div class="page"><h1>${t('sub_markets')}</h1>
      <div class="card"><h3>${t('connectMarket')}</h3><div class="small muted" style="margin:8px 0 12px;line-height:1.5">${t('marketServerHelp')}</div>
      <button class="btn primary block" id="setKey">${t('apiKeySettings')}</button></div>
      ${sourcesCard()}</div>`;
    $('#setKey', view).onclick = keySheet;
    return;
  }
  const decimals = id => (MARKETS.find(m => m.id === id)?.unit === '€/l' ? 3 : 2);
  view.innerHTML = `<div class="page"><div class="row spread"><h1 style="margin:0">${t('sub_markets')}</h1>
      <button class="btn sm" id="refresh">↻ ${t('refresh')}</button></div>
    <div class="small muted" data-help="updated" style="margin:6px 0 12px">${M.lastFetch ? `${t('updated')} ${fmtDateTime(M.lastFetch)}` : t('loading')}</div>
    ${M.error === 'badkey' ? `<div class="card"><b>${t('badKey')}</b><div style="margin-top:8px"><button class="btn sm primary" id="fixKey">${t('enterApiKey')}</button></div></div>` : ''}
    ${M.error === 'failed' ? `<div class="card plain small">${t('marketFailed')}</div>` : ''}
    ${MARKETS.map(def => {
      const it = M.items[def.id]; const q = it?.last;
      if (!q) return `<div class="card plain"><h3>${esc(L_(def.name))}</h3><div class="small muted">${it?.error ? t('noDataNow') : t('loading')}</div></div>`;
      const h = sorted(it.history);
      const pct = q.changePct ?? (q.prevClose ? (q.price - q.prevClose) / q.prevClose * 100 : null);
      return `<div class="card clickable" data-m="${def.id}">
        <div class="row spread"><h3 style="margin:0">${esc(L_(def.name))}</h3><span class="chip ${q.date === today() ? 'red' : ''}">${dayLabel(q.date)}</span></div>
        <div class="row" style="align-items:baseline;margin:6px 0 2px"><span style="font-size:28px;font-weight:800">${num(q.price, decimals(def.id))}</span>
          <span class="muted">${def.unit}</span><span class="grow"></span>${chg(pct)}</div>
        <div class="row spread small muted" style="margin-top:4px"><span>${t('last12m')}</span>${chg12(h, q.price)}</div>
        ${trendChart(inRange(h, '1y'), { height: 100, decimals: decimals(def.id), compact: true })}
        <div class="small muted">${q.low52 != null ? `52 ${t('wk')}: ${num(q.low52, decimals(def.id))}–${num(q.high52, decimals(def.id))} ${def.unit} · ` : ''}${h.length} ${t('dataPoints')}</div></div>`;
    }).join('')}
    <div class="small muted" style="margin:4px 0 12px;line-height:1.5">${t('marketDisclaimer')}</div>
    <button class="btn block" id="keyBtn">${t('apiKeySettings')}</button>
    ${sourcesCard()}<div class="small muted" style="text-align:center;margin-top:10px">${t('dataBy')} <a href="https://api-ninjas.com" target="_blank" rel="noopener">API Ninjas</a> · ${t('fxBy')}${marketServer() ? ' · Cloudflare' : ''}</div></div>`;
  const doRefresh = async force => {
    try { await refreshMarkets(force); }
    catch (e) { if (e.message === 'nokey') return; if (e.message !== 'badkey') toast(t('marketFailed')); }
    if (view.isConnected && location.hash.includes('markets')) rerender();
  };
  $('#refresh', view).onclick = () => { toast(t('loading')); doRefresh(true); };
  $('#keyBtn', view).onclick = keySheet;
  $('#fixKey', view)?.addEventListener('click', keySheet);
  view.querySelectorAll('[data-m]').forEach(el => el.onclick = () => marketDetail(el.dataset.m));
  if (!M.lastFetch || Date.now() - M.lastFetch > 3 * 3600e3) doRefresh(false);
}

function marketDetail(id, range = '1y') {
  const def = MARKETS.find(m => m.id === id), it = store.d.market.items[id], q = it.last;
  const dec = def.unit === '€/l' ? 3 : 2;
  const h = sorted(it.history), hr = inRange(h, range);
  const first = hr[0], pct = first && first !== hr[hr.length - 1] ? (q.price - first.price) / first.price * 100 : null;
  const row = (l, v) => v == null ? '' : `<tr><td>${l}</td><td class="r">${v}</td></tr>`;
  openSheet(L_(def.name), `
    <div class="row" style="align-items:baseline"><span style="font-size:34px;font-weight:800">${num(q.price, dec)}</span><span class="muted">${def.unit}</span>
      <span class="grow"></span><span class="chip ${q.date === today() ? 'red' : ''}">${dayLabel(q.date)}</span></div>
    <div class="small muted" style="margin-bottom:10px">${t('lastSettlement')} ${fmtDate(q.date)}${q.contract ? ` · ${t('contract')} ${esc(q.contract)}` : ''}</div>
    <div class="row" style="gap:6px;margin-bottom:8px">${Object.keys(RANGES).map(r => `<button class="subtab ${r === range ? 'active' : ''}" style="height:30px" data-r="${r}">${t('range_' + r)}</button>`).join('')}
      <span class="grow"></span>${chg(pct)}</div>
    ${hr.length ? trendChart(hr, { height: 190, decimals: dec }) : `<div class="empty">${t('noDataRange')}</div>`}
    ${h.length < 30 ? `<div class="small muted" style="margin:6px 0">${t('trendBuilds')}</div>` : ''}
    <table class="inv" style="margin-top:12px">
      ${row(t('previousClose'), q.prevClose != null ? `${num(q.prevClose, dec)} ${def.unit}` : null)}
      ${row(t('change24h'), q.changePct != null ? `${num(q.changePct, 2)} %` : null)}
      ${row(t('dayRange'), q.low24 != null ? `${num(q.low24, dec)} – ${num(q.high24, dec)}` : null)}
      ${row(t('range52w'), q.low52 != null ? `${num(q.low52, dec)} – ${num(q.high52, dec)}` : null)}
      ${row(t('originalQuote'), `${esc(q.rawPrice)} ${esc(q.rawUnit)}${q.exchange ? ' · ' + esc(q.exchange) : ''}`)}
      ${row('USD → EUR', num(q.fx, 4))}
    </table>`,
  { onMount: s => s.querySelectorAll('[data-r]').forEach(b => b.onclick = () => marketDetail(id, b.dataset.r)) });
}

function keySheet() {
  const M = store.d.market;
  openSheet(t('apiKeySettings'), `<form class="form" id="kf">
    <div class="small muted" style="line-height:1.5">${t('marketServerHelp')}</div>
    ${field(t('marketServerUrl'), 'serverUrl', M.serverUrl || marketServer(), 'url', 'placeholder="https://valtra-app-markets.….workers.dev" autocomplete="off"')}
    <div class="divider"></div>
    <div class="small muted" style="line-height:1.5">${t('marketKeyHelp')}</div>
    ${field(t('ownApiKey'), 'key', M.apiKey, 'text', 'autocomplete="off" spellcheck="false"')}
    <a class="small" href="https://api-ninjas.com" target="_blank" rel="noopener">${t('getFreeKey')} ↗</a>
    <div class="sheet-actions"><button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#kf', s).onsubmit = e => {
      e.preventDefault();
      const v = formData(e.target);
      M.serverUrl = v.serverUrl; M.apiKey = v.key; M.error = null; M.lastFetch = 0; store.save(); closeSheet();
      rerender();
    };
  } });
}

const sourcesCard = () => `<div class="card plain" style="margin-top:14px"><h2>${t('priceSources')}</h2>${SOURCES.map(([n, u]) => `<a class="news-item" href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a>`).join('')}</div>`;

// ---------- My prices (user-entered, e.g. buyer offers) ----------
function renderMine(view) {
  const P = store.d.prices;
  view.innerHTML = `<div class="page"><h1>${t('sub_myprices')}</h1><div class="small muted" style="margin-bottom:10px">${t('marketHelp')}</div>
    ${P.map(p => {
      const h = sorted(p.history);
      const last = h[h.length - 1], prev = h[h.length - 2];
      const pct = last && prev ? ((last.price - prev.price) / prev.price) * 100 : null;
      return `<div class="card ${last ? '' : 'plain'} clickable" data-p="${p.id}">
        <div class="row spread"><h3 style="margin:0">${esc(p.name)}</h3>${last ? `<span class="chip ${last.date === today() ? 'red' : ''}">${dayLabel(last.date)}</span>` : ''}</div>
        ${last ? `<div class="row" style="align-items:baseline;margin:6px 0 2px"><span style="font-size:26px;font-weight:800">${num(last.price, 2)}</span><span class="muted">${esc(p.unit)}</span>
          <span class="grow"></span>${chg(pct)}</div>${trendChart(h.slice(-60), { height: 80, compact: true })}
          ${last.note ? `<div class="small muted">${esc(last.note)}</div>` : ''}` : `<div class="small muted" style="margin-top:4px">${t('noPriceYet')}</div>`}</div>`;
    }).join('')}
    <button class="btn block" id="addC">＋ ${t('addCommodity')}</button>${sourcesCard()}</div>`;
  view.querySelectorAll('[data-p]').forEach(el => el.onclick = () => openCommodity(store.byId('prices', el.dataset.p)));
  $('#addC', view).onclick = () => editCommodity();
}

function openCommodity(p, range = 'all') {
  const h = sorted(p.history), hr = inRange(h, range), desc = h.slice().reverse();
  const last = h[h.length - 1];
  openSheet(p.name, `
    ${last ? `<div class="row" style="align-items:baseline"><span style="font-size:30px;font-weight:800">${num(last.price, 2)}</span><span class="muted">${esc(p.unit)}</span>
      <span class="grow"></span><span class="chip ${last.date === today() ? 'red' : ''}">${dayLabel(last.date)}</span></div>
      <div class="row" style="gap:6px;margin:8px 0">${Object.keys(RANGES).map(r => `<button class="subtab ${r === range ? 'active' : ''}" style="height:30px" data-r="${r}">${t('range_' + r)}</button>`).join('')}</div>
      ${hr.length ? trendChart(hr, { height: 170 }) : `<div class="empty">${t('noDataRange')}</div>`}<div class="divider"></div>` : ''}
    <form class="form" id="pe"><div class="grid2">${field(t('date'), 'date', today(), 'date', 'required')}${field(`${t('price')} (${p.unit})`, 'price', '', 'number', 'step="0.001" required')}</div>
      ${field(t('noteSource'), 'note', '', 'text', `placeholder="${t('notePh')}"`)}<button class="btn primary block">＋ ${t('addPrice')}</button></form>
    <div class="divider"></div><ul class="list">${desc.map((x, i) => `<li class="item"><div class="grow">${fmtDate(x.date)}<div class="s">${esc(x.note || '')}</div></div><b>${num(x.price, 3)}</b>
      <button class="btn sm danger" data-del="${i}">✕</button></li>`).join('') || `<li class="empty">${t('noPriceYet')}</li>`}</ul>
    <div class="sheet-actions"><button class="btn" id="ce">${t('edit')}</button><button class="btn danger" id="cd">${t('delete')}</button></div>`,
  { onMount: s => {
    s.querySelectorAll('[data-r]').forEach(b => b.onclick = () => openCommodity(p, b.dataset.r));
    $('#pe', s).onsubmit = e => { e.preventDefault(); p.history.push(formData(e.target)); store.save(); rerender(); openCommodity(p, range); };
    s.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const x = desc[+b.dataset.del]; p.history = p.history.filter(y => y !== x); store.save(); rerender(); openCommodity(p, range); });
    $('#ce', s).onclick = () => editCommodity(p);
    $('#cd', s).onclick = () => confirmSheet(t('deleteQ'), () => { store.remove('prices', p.id); rerender(); });
  } });
}
function editCommodity(p) {
  openSheet(p ? t('edit') : t('addCommodity'), `<form class="form" id="cf">${field(t('name'), 'name', p?.name || '', 'text', 'required')}${field(t('unitName'), 'unit', p?.unit || '€/t', 'text', 'required')}
    <button class="btn primary block">${t('save')}</button></form>`,
  { onMount: s => $('#cf', s).onsubmit = e => { e.preventDefault(); store.upsert('prices', { ...(p || { id: uid(), history: [] }), ...formData(e.target) }); closeSheet(); rerender(); } });
}

export default {
  id: 'market', subs: ['markets', 'myprices'],
  render(view, sub) { if (sub === 'myprices') renderMine(view); else renderMarkets(view); },
};
