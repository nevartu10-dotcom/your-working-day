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
  sheet.innerHTML = `<div class="sheet-head"><h3>${esc(title)}</h3><span class="grow"></span><button type="button" class="icon-btn help-btn sheet-help" aria-label="?" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true" class="q"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2.9-1.2 1.7v.4"/><path d="M12 16.9v.2" stroke-width="2.6"/></svg></button><button class="icon-btn" data-close aria-label="${t('close')}">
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

/** Time-based trend line chart. points: [{date:'YYYY-MM-DD', price:Number}] (any order). */
let chartSeq = 0;
export function trendChart(points, { height = 120, decimals = 2, compact = false } = {}) {
  const pts = points.filter(p => p.date && isFinite(p.price)).map(p => ({ x: new Date(p.date + 'T12:00').getTime(), y: Number(p.price), d: p.date }))
    .sort((a, b) => a.x - b.x);
  if (!pts.length) return '';
  const W = 340, H = height, padL = compact ? 4 : 46, padR = 10, padT = 10, padB = compact ? 6 : 22;
  let min = Math.min(...pts.map(p => p.y)), max = Math.max(...pts.map(p => p.y));
  if (min === max) { min -= Math.abs(min) * 0.05 || 1; max += Math.abs(max) * 0.05 || 1; }
  const pad = (max - min) * 0.1; min -= pad; max += pad;
  const x0 = pts[0].x, x1 = pts[pts.length - 1].x, xs = x1 - x0 || 1;
  const X = x => pts.length === 1 ? (padL + W - padR) / 2 : padL + (x - x0) / xs * (W - padL - padR);
  const Y = y => padT + (1 - (y - min) / (max - min)) * (H - padT - padB);
  const line = pts.map(p => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1], id = 'tg' + (++chartSeq);
  const area = pts.length > 1 ? `<polygon points="${X(x0).toFixed(1)},${H - padB} ${line} ${X(x1).toFixed(1)},${H - padB}" fill="url(#${id})"/>` : '';
  const grid = compact ? '' : [max - pad, (max + min) / 2, min + pad].map(v =>
    `<line x1="${padL}" x2="${W - padR}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#2c2c2c" stroke-dasharray="3 4"/>
     <text x="${padL - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" fill="#8a8a8a" font-size="11">${num(v, decimals)}</text>`).join('');
  const xl = compact ? '' : `<text x="${padL}" y="${H - 5}" fill="#8a8a8a" font-size="11">${fmtDate(pts[0].d, { day: 'numeric', month: 'numeric', year: '2-digit' })}</text>
     <text x="${W - padR}" y="${H - 5}" text-anchor="end" fill="#8a8a8a" font-size="11">${fmtDate(last.d, { day: 'numeric', month: 'numeric', year: '2-digit' })}</text>`;
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" width="100%" role="img">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2001a" stop-opacity=".35"/><stop offset="1" stop-color="#e2001a" stop-opacity="0"/></linearGradient></defs>
    ${grid}${area}${pts.length > 1 ? `<polyline points="${line}" fill="none" stroke="#e2001a" stroke-width="2.2" stroke-linejoin="round"/>` : ''}
    <circle cx="${X(last.x).toFixed(1)}" cy="${Y(last.y).toFixed(1)}" r="4.5" fill="#fff" stroke="#e2001a" stroke-width="2.5"/>${xl}</svg>`;
}

export function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
