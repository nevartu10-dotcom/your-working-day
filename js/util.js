import { t, lang } from './i18n.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const loc = () => (lang() === 'fi' ? 'fi-FI' : 'en-GB');
export const today = () => isoDate(new Date());
export function isoDate(d) { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); }
export function fmtDate(d, opts = { day: 'numeric', month: 'numeric', year: 'numeric' }) {
  if (!d) return ''; return new Date(d.length === 10 ? d + 'T12:00' : d).toLocaleDateString(loc(), opts);
}
export function fmtDay(d) { return fmtDate(d, { weekday: 'short', day: 'numeric', month: 'numeric' }); }
export function fmtTime(d) { return new Date(d).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }); }
export function fmtDateTime(d) { return fmtDate(new Date(d).toISOString()) + ' ' + fmtTime(d); }
export function money(v) { return (Number(v) || 0).toLocaleString(loc(), { style: 'currency', currency: 'EUR' }); }
export function num(v, dec = 1) { return (Number(v) || 0).toLocaleString(loc(), { maximumFractionDigits: dec }); }
export function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 864e5); }
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return isoDate(x); }
export function hoursFmt(ms) { const h = Math.floor(ms / 36e5), m = Math.round((ms % 36e5) / 6e4); return `${h} h ${m} min`; }

// ---- Geo ----
const R = 6371000, rad = x => x * Math.PI / 180;
export function distance(a, b) { // [lat,lng] -> metres
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function bearing(a, b) {
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
export function fmtDist(m) { return m < 1000 ? `${Math.round(m)} m` : `${num(m / 1000, 1)} km`; }
export function polygonAreaHa(pts) { // spherical excess approximation
  if (!pts || pts.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
    area += rad(p2[1] - p1[1]) * (2 + Math.sin(rad(p1[0])) + Math.sin(rad(p2[0])));
  }
  return Math.abs(area * R * R / 2) / 10000;
}
export function pointInPolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i], [yj, xj] = poly[j];
    if (((yi > p[0]) !== (yj > p[0])) && (p[1] < (xj - xi) * (p[0] - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
export function centroid(pts) { const n = pts.length; return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n]; }

let lastPos = null;
export function getPosition(timeout = 10000) {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('no geolocation'));
    navigator.geolocation.getCurrentPosition(p => { lastPos = [p.coords.latitude, p.coords.longitude]; res(lastPos); },
      e => rej(e), { enableHighAccuracy: true, timeout, maximumAge: 60000 });
  });
}
export const lastKnown = () => lastPos;
export const setLastKnown = p => { lastPos = p; };
export function navUrl(lat, lng) { return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`; }

// ---- Sheet (modal) ----
let sheetClose = null;
export function openSheet(title, bodyHtml, { onMount, wide } = {}) {
  const sheet = $('#sheet'), bd = $('#sheetBackdrop');
  sheet.innerHTML = `<div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="${t('close')}">
    <svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button></div>${bodyHtml}`;
  sheet.hidden = false; bd.hidden = false; sheet.scrollTop = 0;
  sheet.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
  bd.onclick = closeSheet;
  if (onMount) onMount(sheet);
  return sheet;
}
export function closeSheet() { $('#sheet').hidden = true; $('#sheetBackdrop').hidden = true; $('#sheet').innerHTML = ''; if (sheetClose) sheetClose(); }

export function confirmSheet(text, onYes) {
  openSheet(t('confirm'), `<p>${esc(text)}</p><div class="sheet-actions"><button class="btn" data-close>${t('cancel')}</button><button class="btn primary" id="cfYes">${t('yes')}</button></div>`,
    { onMount: s => { $('#cfYes', s).onclick = () => { closeSheet(); onYes(); }; } });
}

let toastTimer;
export function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 2600);
}

// Simple form helpers
export function field(label, name, value = '', type = 'text', extra = '') {
  return `<div class="field"><label>${esc(label)}</label><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
}
export function area(label, name, value = '') {
  return `<div class="field"><label>${esc(label)}</label><textarea name="${name}">${esc(value)}</textarea></div>`;
}
export function select(label, name, options, value = '') {
  return `<div class="field"><label>${esc(label)}</label><select name="${name}">${options.map(o =>
    `<option value="${esc(o[0])}" ${String(o[0]) === String(value ?? '') ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
}
export function formData(root) {
  const o = {};
  root.querySelectorAll('[name]').forEach(el => {
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'number') o[el.name] = el.value === '' ? '' : Number(el.value);
    else o[el.name] = el.value.trim();
  });
  return o;
}

export function sparkline(values, w = 300, h = 40) {
  if (values.length < 2) return '';
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 4 - ((v - min) / span) * (h - 8)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#e2001a" stroke-width="2"/></svg>`;
}

export function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
