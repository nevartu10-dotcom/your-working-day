import { store, uid } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, formData, toast, fmtDateTime, confirmSheet, fmtDist, polygonAreaHa, num, centroid } from '../util.js';
import { makeMap, pin, drawFields, fitAll, pickPoint, drawPolygon, fenceStyle, showMe, mapBusy } from '../map.js';
import { startGeoWatch, geoState, insideFence, trigger } from '../engine.js';
import { rerender, go } from '../app.js';

const alarmText = f => [f.onEnter && t('onEnter'), f.onExit && t('onExit')].filter(Boolean).join(' + ') || t('noAlarm');

function statusCard() {
  const act = store.d.geofences.filter(f => f.active).length;
  return `<div class="card plain small"><div class="row spread"><div>${geoState.running ? '🟢 ' + t('monitoring') : '⚪ ' + t('notMonitoring')} · ${act} ${t('activeAreas')}</div>
    ${'Notification' in window && Notification.permission !== 'granted' ? `<button class="btn sm" id="gPerm">${t('allowNotif')}</button>` : ''}</div>
    <div class="muted" style="margin-top:6px">${t('geofenceNote')}</div></div>`;
}
function bindStatus(view) { $('#gPerm', view)?.addEventListener('click', async () => { await Notification.requestPermission(); rerender(); }); }

function renderMap(view) {
  view.classList.add('map-mode');
  view.innerHTML = `<div class="map-wrap"><div class="map" id="gmap"></div>
    <div class="map-tools"><button class="btn sm primary" id="gCircle">◯ ${t('addCircle')}</button><button class="btn sm" id="gPoly">✏ ${t('drawArea')}</button><button class="btn sm" id="gMe">◎</button></div>
    <div class="map-banner" id="gBanner" hidden></div></div>`;
  const map = makeMap($('#gmap', view));
  if (!map) return;
  drawFields(map);
  const banner = $('#gBanner', view), pts = [];
  for (const f of store.d.geofences) {
    const style = { ...fenceStyle, color: f.active ? '#fff' : '#666', fillColor: f.active ? '#fff' : '#666' };
    let layer;
    if (f.shape === 'circle') { layer = L.circle(f.center, { ...style, radius: f.radius }); pts.push(f.center); }
    else { layer = L.polygon(f.polygon, style); pts.push(...f.polygon); }
    layer.addTo(map).bindTooltip(`${esc(f.name)} · ${alarmText(f)}`, { direction: 'center' }).on('click', () => { if (!mapBusy()) editFence(f); });
  }
  if (pts.length) fitAll(map, pts);
  $('#gMe', view).onclick = () => showMe(map, true);
  $('#gCircle', view).onclick = () => pickPoint(map, banner, ll => editFence({ shape: 'circle', center: ll, radius: 200 }));
  $('#gPoly', view).onclick = () => drawPolygon(map, banner, poly => editFence({ shape: 'polygon', polygon: poly }), fenceStyle);
}

function editFence(f) {
  const isNew = !f.id;
  const x = { name: '', onEnter: true, onExit: false, active: true, ...f };
  const here = geoState.pos;
  openSheet(isNew ? t('newGeofence') : x.name, `<form class="form" id="gf">
    ${field(t('name'), 'name', x.name, 'text', `required placeholder="${t('geofencePh')}"`)}
    ${x.shape === 'circle' ? field(t('radiusM'), 'radius', x.radius, 'number', 'min="10" step="10" required') : `<div class="small muted">${t('areaSize')}: ${num(polygonAreaHa(x.polygon), 2)} ha</div>`}
    <div class="field"><label>${t('alarmWhen')}</label>
      <label class="inline-check" style="margin:8px 0"><input type="checkbox" name="onEnter" ${x.onEnter ? 'checked' : ''}> ${t('alarmEnter')}</label>
      <label class="inline-check"><input type="checkbox" name="onExit" ${x.onExit ? 'checked' : ''}> ${t('alarmExit')}</label></div>
    <label class="inline-check"><input type="checkbox" name="active" ${x.active ? 'checked' : ''}> ${t('active')}</label>
    ${here && !isNew ? `<div class="small muted">${insideFence(x, here) ? '📍 ' + t('youAreInside') : t('youAreOutside')}</div>` : ''}
    <div class="sheet-actions">${isNew ? '' : `<button type="button" class="btn danger" id="gDel">${t('delete')}</button><button type="button" class="btn" id="gTest">🔔 ${t('testAlarm')}</button>`}
      <button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#gf', s).onsubmit = e => {
      e.preventDefault();
      const v = formData(e.target);
      if (!v.onEnter && !v.onExit) return toast(t('pickAlarmType'));
      store.upsert('geofences', { ...x, ...v, id: x.id || uid() });
      startGeoWatch(); closeSheet(); toast(t('saved')); rerender();
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    };
    $('#gTest', s)?.addEventListener('click', () => { closeSheet(); trigger(x, x.onEnter ? 'enter' : 'exit'); });
    $('#gDel', s)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => { store.remove('geofences', x.id); startGeoWatch(); rerender(); }));
  } });
}

function renderAreas(view) {
  const G = store.d.geofences;
  view.innerHTML = `<div class="page"><h1>${t('sub_areas')}</h1>${statusCard()}
    <div class="card plain"><ul class="list">${G.length ? G.map(f => `<li class="item"><div class="grow clickable" data-g="${f.id}"><div class="t">${esc(f.name)}</div>
      <div class="s">${f.shape === 'circle' ? '◯ ' + fmtDist(f.radius) : '⬠ ' + num(polygonAreaHa(f.polygon), 2) + ' ha'} · 🔔 ${alarmText(f)}</div></div>
      <label class="inline-check"><input type="checkbox" data-act="${f.id}" ${f.active ? 'checked' : ''}></label></li>`).join('') : `<li class="empty">${t('noGeofences')}</li>`}</ul></div>
    <button class="btn primary block" id="toMap">＋ ${t('addOnMap')}</button></div>`;
  bindStatus(view);
  view.querySelectorAll('[data-g]').forEach(el => el.onclick = () => editFence(store.byId('geofences', el.dataset.g)));
  view.querySelectorAll('[data-act]').forEach(el => el.onchange = () => { store.byId('geofences', el.dataset.act).active = el.checked; store.save(); startGeoWatch(); rerender(); });
  $('#toMap', view).onclick = () => go('geofence', 'map');
}

function renderLog(view) {
  const Lg = store.d.geoLog;
  view.innerHTML = `<div class="page"><h1>${t('sub_log')}</h1>${statusCard()}
    <div class="card plain"><ul class="list">${Lg.length ? Lg.map(l => `<li class="item"><div style="font-size:20px">${l.kind === 'enter' ? '⤵' : '⤴'}</div><div class="grow">
      <div class="t">${esc(l.name)}</div><div class="s">${l.kind === 'enter' ? t('geoEntered') : t('geoExited')} · ${fmtDateTime(l.time)}</div></div></li>`).join('') : `<li class="empty">${t('noEvents')}</li>`}</ul></div>
    ${Lg.length ? `<button class="btn block" id="clr">${t('clearAll')}</button>` : ''}</div>`;
  bindStatus(view);
  $('#clr', view)?.addEventListener('click', () => { store.d.geoLog = []; store.save(); rerender(); });
}

export default {
  id: 'geofence', subs: ['map', 'areas', 'log'],
  render(view, sub) { if (sub === 'areas') return renderAreas(view); if (sub === 'log') return renderLog(view); renderMap(view); },
};
