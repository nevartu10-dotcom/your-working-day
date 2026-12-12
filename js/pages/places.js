import { store, uid } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, area, select, formData, toast, navUrl, getPosition, confirmSheet, distance, fmtDist, lastKnown } from '../util.js';
import { makeMap, pin, drawFields, fitAll, pickPoint, showMe } from '../map.js';
import { rerender, go } from '../app.js';

const CATS = { home: '🏠', field: '🌱', dryer: '🌾', storage: '🏚', fuel: '⛽', dealer: '🔧', buyer: '🤝', water: '💧', gate: '🚧', other: '📍' };

function renderMap(view, opts) {
  view.classList.add('map-mode');
  view.innerHTML = `<div class="map-wrap"><div class="map" id="pmap"></div>
    <div class="map-tools"><button class="btn sm primary" id="pAdd">＋ ${t('addPlace')}</button><button class="btn sm" id="pMe">◎</button></div>
    <div class="map-banner" id="pBanner" hidden></div></div>`;
  const map = makeMap($('#pmap', view));
  if (!map) return;
  drawFields(map);
  const P = store.d.places;
  for (const p of P) {
    const m = pin([p.lat, p.lng], 'red', CATS[p.category] || '📍').addTo(map);
    m.bindPopup(`<b>${esc(p.name)}</b><br><span class="muted small">${t('cat_' + p.category)}</span>
      <div class="row" style="margin-top:8px"><a class="btn sm primary" target="_blank" rel="noopener" href="${navUrl(p.lat, p.lng)}">${t('navigate')}</a><button class="btn sm" data-e="${p.id}">${t('edit')}</button></div>`);
    m.on('popupopen', e => e.popup.getElement().querySelector('[data-e]').onclick = () => editPlace(p));
  }
  if (opts?.focus) map.setView(opts.focus, 16); else if (P.length) fitAll(map, P.map(p => [p.lat, p.lng]));
  $('#pMe', view).onclick = () => showMe(map, true);
  $('#pAdd', view).onclick = () => pickPoint(map, $('#pBanner', view), ll => editPlace({ lat: ll[0], lng: ll[1] }));
}

function renderList(view) {
  const me = lastKnown();
  const P = store.d.places.slice().sort((a, b) => me ? distance(me, [a.lat, a.lng]) - distance(me, [b.lat, b.lng]) : a.name.localeCompare(b.name));
  view.innerHTML = `<div class="page"><h1>${t('tab_places')}</h1>
    <div class="card plain"><ul class="list">${P.length ? P.map(p => `<li class="item"><div style="font-size:22px">${CATS[p.category] || '📍'}</div>
      <div class="grow clickable" data-p="${p.id}"><div class="t">${esc(p.name)}</div><div class="s">${t('cat_' + p.category)}${me ? ' · ' + fmtDist(distance(me, [p.lat, p.lng])) : ''}${p.phone ? ' · ' + esc(p.phone) : ''}</div></div>
      <a class="btn sm" target="_blank" rel="noopener" href="${navUrl(p.lat, p.lng)}">🧭</a></li>`).join('') : `<li class="empty">${t('noPlaces')}</li>`}</ul></div>
    <div class="grid2"><button class="btn block" id="hereAdd">📍 ${t('saveCurrent')}</button><button class="btn block" id="mapAdd">🗺 ${t('addOnMap')}</button></div></div>`;
  view.querySelectorAll('[data-p]').forEach(el => el.onclick = () => editPlace(store.byId('places', el.dataset.p)));
  $('#mapAdd', view).onclick = () => go('places', 'map');
  $('#hereAdd', view).onclick = async () => { try { const p = await getPosition(); editPlace({ lat: p[0], lng: p[1] }); } catch { toast(t('noGps')); } };
}

function editPlace(p) {
  const isNew = !p.id;
  const x = { name: '', category: 'other', phone: '', notes: '', ...p };
  openSheet(isNew ? t('addPlace') : x.name, `<form class="form" id="plf">
    ${field(t('name'), 'name', x.name, 'text', 'required')}
    ${select(t('category'), 'category', Object.keys(CATS).map(k => [k, `${CATS[k]} ${t('cat_' + k)}`]), x.category)}
    ${field(t('phone'), 'phone', x.phone, 'tel')}
    ${area(t('notes'), 'notes', x.notes)}
    <div class="small muted">📍 ${x.lat.toFixed(5)}, ${x.lng.toFixed(5)}</div>
    <div class="sheet-actions">${isNew ? '' : `<button type="button" class="btn danger" id="plDel">${t('delete')}</button><a class="btn" target="_blank" rel="noopener" href="${navUrl(x.lat, x.lng)}">${t('navigate')}</a>`}
      ${x.phone ? `<a class="btn" href="tel:${esc(x.phone)}">📞</a>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#plf', s).onsubmit = e => { e.preventDefault(); store.upsert('places', { ...x, ...formData(e.target), id: x.id || uid() }); closeSheet(); toast(t('saved')); rerender(); };
    $('#plDel', s)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => { store.remove('places', x.id); rerender(); }));
  } });
}

export default { id: 'places', subs: ['map', 'list'], render(view, sub, opts) { if (sub === 'list') renderList(view); else renderMap(view, opts); } };
