import { store } from './store.js';
import { t } from './i18n.js';
import { esc, lastKnown, setLastKnown } from './util.js';

const FINLAND = [62.5, 25.5];
let active = null; // current Leaflet map (one at a time)
let busy = false; // true while picking a point / drawing
export const mapBusy = () => busy;

export function destroyMap() { busy = false; if (active) { active.remove(); active = null; } }

export function homeCenter() {
  const p = store.d.profile;
  if (lastKnown()) return lastKnown();
  if (p.lat != null) return [p.lat, p.lon];
  return FINLAND;
}

/** Create a dark Leaflet map in el. Returns map or null when Leaflet is not available (offline first run). */
export function makeMap(el, { center, zoom } = {}) {
  destroyMap();
  if (!window.L) {
    el.innerHTML = `<div class="map-fallback">${t('mapOffline')}</div>`;
    return null;
  }
  const hasHome = store.d.profile.lat != null || lastKnown();
  const map = L.map(el, { zoomControl: false, attributionControl: true })
    .setView(center || homeCenter(), zoom || (hasHome ? 14 : 5));
  L.control.zoom({ position: 'bottomleft' }).addTo(map);
  const base = {
    [t('layerMap')]: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }),
    [t('layerSat')]: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© Esri' }),
  };
  const chosen = store.d.settings.mapLayer === 'sat' ? t('layerSat') : t('layerMap');
  base[chosen].addTo(map);
  L.control.layers(base, null, { position: 'bottomright' }).addTo(map);
  map.on('baselayerchange', e => { store.d.settings.mapLayer = e.name === t('layerSat') ? 'sat' : 'map'; store.save(); });
  active = map;
  showMe(map);
  return map;
}

let meMarker = null;
export function showMe(map, pan = false) {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(p => {
    if (active !== map) return;
    const ll = [p.coords.latitude, p.coords.longitude];
    setLastKnown(ll);
    if (meMarker && map.hasLayer(meMarker)) meMarker.setLatLng(ll);
    else meMarker = L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), interactive: false }).addTo(map);
    if (pan) map.setView(ll, Math.max(map.getZoom(), 15));
  }, () => {}, { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 });
}

export function pin(latlng, color = 'red', emoji = '', popup = '') {
  const m = L.marker(latlng, { icon: L.divIcon({ className: '', html: `<div class="pin ${color}"><span>${emoji}</span></div>`, iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] }) });
  if (popup) m.bindPopup(popup);
  return m;
}

export const fieldStyle = { color: '#e2001a', weight: 2, fillColor: '#e2001a', fillOpacity: 0.15 };
export const fenceStyle = { color: '#ffffff', weight: 2, dashArray: '6 6', fillColor: '#ffffff', fillOpacity: 0.08 };

/** Draw fields on map. */
export function drawFields(map, onClick) {
  for (const f of store.d.fields) {
    if (!f.polygon || f.polygon.length < 3) continue;
    const poly = L.polygon(f.polygon, fieldStyle).addTo(map);
    poly.bindTooltip(esc(f.name), { permanent: false, direction: 'center' });
    if (onClick) poly.on('click', () => { if (!busy) onClick(f); });
  }
}

export function fitAll(map, latlngs) {
  if (!map || !latlngs.length) return;
  if (latlngs.length === 1) map.setView(latlngs[0], 15);
  else map.fitBounds(L.latLngBounds(latlngs), { padding: [40, 40], maxZoom: 16 });
}

/** One tap on map → callback(latlng). Returns cancel fn. */
export function pickPoint(map, banner, cb) {
  banner.hidden = false;
  banner.innerHTML = `<div class="row spread"><span>${t('tapMap')}</span><button class="btn sm" id="pkCancel">${t('cancel')}</button></div>`;
  const handler = e => { cleanup(); cb([e.latlng.lat, e.latlng.lng]); };
  const cleanup = () => { busy = false; map.off('click', handler); banner.hidden = true; map.getContainer().style.cursor = ''; };
  busy = true;
  map.on('click', handler);
  map.getContainer().style.cursor = 'crosshair';
  banner.querySelector('#pkCancel').onclick = cleanup;
  return cleanup;
}

/** Tap points to draw a polygon. cb(points) on Done. */
export function drawPolygon(map, banner, cb, style = fieldStyle) {
  const pts = [];
  const line = L.polygon([], style).addTo(map);
  const dots = L.layerGroup().addTo(map);
  banner.hidden = false;
  const render = () => {
    banner.innerHTML = `<div class="small muted">${t('drawHelp')}</div>
      <div class="row" style="margin-top:8px"><span class="chip">${pts.length} ${t('points')}</span><span class="grow"></span>
      <button class="btn sm" id="dUndo" ${pts.length ? '' : 'disabled'}>${t('undo')}</button>
      <button class="btn sm" id="dCancel">${t('cancel')}</button>
      <button class="btn sm primary" id="dDone" ${pts.length >= 3 ? '' : 'disabled'}>${t('done')}</button></div>`;
    banner.querySelector('#dUndo').onclick = () => { pts.pop(); redraw(); };
    banner.querySelector('#dCancel').onclick = () => { cleanup(); };
    banner.querySelector('#dDone').onclick = () => { const p = pts.slice(); cleanup(); cb(p); };
  };
  const redraw = () => {
    line.setLatLngs(pts); dots.clearLayers();
    pts.forEach(p => L.circleMarker(p, { radius: 5, color: '#fff', fillColor: '#e2001a', fillOpacity: 1, weight: 2 }).addTo(dots));
    render();
  };
  const onClick = e => { pts.push([e.latlng.lat, e.latlng.lng]); redraw(); };
  const cleanup = () => { busy = false; map.off('click', onClick); map.removeLayer(line); map.removeLayer(dots); banner.hidden = true; };
  busy = true;
  map.on('click', onClick);
  render();
  return cleanup;
}
