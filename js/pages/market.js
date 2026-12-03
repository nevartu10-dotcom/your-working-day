import { store, uid } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, formData, num, fmtDate, today, sparkline, confirmSheet } from '../util.js';
import { rerender } from '../app.js';

const SOURCES = [
  ['Euronext – commodity futures (wheat, rapeseed, corn)', 'https://live.euronext.com/'],
  ['Luke – Natural Resources Institute Finland, statistics', 'https://www.luke.fi/en/statistics'],
  ['EU Agri-food data portal – market prices', 'https://agridata.ec.europa.eu/'],
];

function render(view) {
  const P = store.d.prices;
  view.innerHTML = `<div class="page"><h1>${t('tab_market')}</h1><div class="small muted" style="margin-bottom:10px">${t('marketHelp')}</div>
    ${P.map(p => {
      const h = p.history.slice().sort((a, b) => a.date.localeCompare(b.date));
      const last = h[h.length - 1], prev = h[h.length - 2];
      const ch = last && prev ? ((last.price - prev.price) / prev.price) * 100 : null;
      return `<div class="card ${last ? '' : 'plain'} clickable" data-p="${p.id}"><div class="row"><div class="grow"><h3>${esc(p.name)}</h3>
        <div class="small muted">${last ? `${fmtDate(last.date)}${last.note ? ' · ' + esc(last.note) : ''}` : t('noPriceYet')}</div></div>
        <div style="text-align:right"><div style="font-size:20px;font-weight:700">${last ? num(last.price, 2) : '–'} <span class="small muted">${esc(p.unit)}</span></div>
        ${ch != null ? `<div class="small" style="color:${ch >= 0 ? '#fff' : 'var(--red)'}">${ch >= 0 ? '▲' : '▼'} ${num(Math.abs(ch), 1)} %</div>` : ''}</div></div>
        ${sparkline(h.slice(-20).map(x => x.price))}</div>`;
    }).join('')}
    <button class="btn block" id="addC">＋ ${t('addCommodity')}</button>
    <div class="card plain" style="margin-top:14px"><h2>${t('priceSources')}</h2>${SOURCES.map(([n, u]) => `<a class="news-item" href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a>`).join('')}</div></div>`;
  view.querySelectorAll('[data-p]').forEach(el => el.onclick = () => openCommodity(store.byId('prices', el.dataset.p)));
  $('#addC', view).onclick = () => editCommodity();
}

function openCommodity(p) {
  const h = p.history.slice().sort((a, b) => b.date.localeCompare(a.date));
  openSheet(p.name, `<form class="form" id="pe"><div class="grid2">${field(t('date'), 'date', today(), 'date', 'required')}${field(`${t('price')} (${p.unit})`, 'price', '', 'number', 'step="0.001" required')}</div>
      ${field(t('noteSource'), 'note', '', 'text', `placeholder="${t('notePh')}"`)}<button class="btn primary block">＋ ${t('addPrice')}</button></form>
    <div class="divider"></div><ul class="list">${h.map((x, i) => `<li class="item"><div class="grow">${fmtDate(x.date)}<div class="s">${esc(x.note || '')}</div></div><b>${num(x.price, 3)}</b>
      <button class="btn sm danger" data-del="${i}">✕</button></li>`).join('') || `<li class="empty">${t('noPriceYet')}</li>`}</ul>
    <div class="sheet-actions"><button class="btn" id="ce">${t('edit')}</button><button class="btn danger" id="cd">${t('delete')}</button></div>`,
  { onMount: s => {
    $('#pe', s).onsubmit = e => { e.preventDefault(); p.history.push(formData(e.target)); store.save(); rerender(); openCommodity(p); };
    s.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const x = h[+b.dataset.del]; p.history = p.history.filter(y => y !== x); store.save(); rerender(); openCommodity(p); });
    $('#ce', s).onclick = () => editCommodity(p);
    $('#cd', s).onclick = () => confirmSheet(t('deleteQ'), () => { store.remove('prices', p.id); rerender(); });
  } });
}
function editCommodity(p) {
  openSheet(p ? t('edit') : t('addCommodity'), `<form class="form" id="cf">${field(t('name'), 'name', p?.name || '', 'text', 'required')}${field(t('unitName'), 'unit', p?.unit || '€/t', 'text', 'required')}
    <button class="btn primary block">${t('save')}</button></form>`,
  { onMount: s => $('#cf', s).onsubmit = e => { e.preventDefault(); store.upsert('prices', { ...(p || { id: uid(), history: [] }), ...formData(e.target) }); closeSheet(); rerender(); } });
}

export default { id: 'market', subs: ['prices'], render };
