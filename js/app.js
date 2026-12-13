import { store, isFresh, tabOn } from './store.js';
import { t, lang, setLang } from './i18n.js';
import { $, esc, openSheet, closeSheet, field, select, formData, toast, fmtDateTime, download, confirmSheet } from './util.js';
import { destroyMap } from './map.js';
import { geocode, refreshMarkets, marketServer } from './services.js';
import { startGeoWatch, checkReminders } from './engine.js';
import { initHelp } from './help.js';

import today from './pages/today.js';
import farm from './pages/farm.js';
import tasks from './pages/tasks.js';
import weather from './pages/weather.js';
import invoicing from './pages/invoicing.js';
import geofence from './pages/geofence.js';
import fleet from './pages/fleet.js';
import market from './pages/market.js';
import places from './pages/places.js';
import logbook from './pages/logbook.js';

const ICON = {
  today: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14zM7 11h5v5H7z',
  farm: 'M12 3 2 9v12h7v-6h6v6h7V9zm0 2.3 7 4.2V19h-2v-6H7v6H5V9.5z',
  tasks: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4zM3 3h12v2H3zm0 4h8v2H3z',
  weather: 'M6.8 18A4.8 4.8 0 0 1 6 8.5 6 6 0 0 1 17.6 10 4 4 0 0 1 17 18zM8 20h2v2H8zm4 0h2v2h-2zm4 0h2v2h-2z',
  invoicing: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.5L18.5 9zM8 13h8v2H8zm0 4h8v2H8z',
  geofence: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z',
  fleet: 'M22.7 19 13.6 9.9a6.4 6.4 0 0 0-1.5-6.9A6.6 6.6 0 0 0 4.7 1.7l4.3 4.3-3 3-4.4-4.3a6.6 6.6 0 0 0 1.3 7.4 6.4 6.4 0 0 0 6.9 1.5l9.1 9.1a1 1 0 0 0 1.4 0l2.3-2.3a1 1 0 0 0 0-1.4z',
  market: 'M3.5 18.5 9.5 12.5l4 4L22 6.9 20.6 5.5l-7.1 8-4-4L2 17z',
  places: 'M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z',
  logbook: 'M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM9 4h2v5l-1-.8L9 9zm9 16H6V4h1v9l3-2.3 3 2.3V4h5z',
};

export const PAGES = [today, farm, tasks, weather, invoicing, geofence, fleet, market, places, logbook];
let current = { tab: 'today', sub: null };
let cleanup = null;

const visiblePages = () => { const v = PAGES.filter(p => tabOn(p.id)); return v.length ? v : PAGES; };

function parseHash() {
  const [, tab, sub] = (location.hash || '').split('/');
  const vis = visiblePages();
  const page = vis.find(p => p.id === tab) || vis[0];
  const s = page.subs?.includes(sub) ? sub : page.subs?.[0] || null;
  return { tab: page.id, sub: s };
}
export function go(tab, sub, opts) {
  const page = PAGES.find(p => p.id === tab);
  const s = sub || page.subs?.[0] || '';
  window.__navOpts = opts || null;
  const h = `#/${tab}${s ? '/' + s : ''}`;
  if (location.hash === h) render(); else location.hash = h;
}

function renderTabs() {
  const bar = $('#tabbar');
  bar.innerHTML = visiblePages().map(p => `<button class="tab ${p.id === current.tab ? 'active' : ''}" data-tab="${p.id}">
    <svg viewBox="0 0 24 24"><path d="${ICON[p.id]}"/></svg><span>${t('tab_' + p.id)}</span></button>`).join('');
  bar.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
  bar.querySelector('.active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });

  const page = PAGES.find(p => p.id === current.tab);
  const sub = $('#subnav');
  if (page.subs?.length > 1) {
    sub.hidden = false; document.body.classList.add('has-sub');
    sub.innerHTML = page.subs.map(s => `<button class="subtab ${s === current.sub ? 'active' : ''}" data-sub="${s}">${t('sub_' + s)}</button>`).join('');
    sub.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => go(current.tab, b.dataset.sub));
    sub.querySelector('.active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  } else { sub.hidden = true; document.body.classList.remove('has-sub'); }
}

export function render() {
  current = parseHash();
  const want = `#/${current.tab}${current.sub ? '/' + current.sub : ''}`;
  if (location.hash && !location.hash.startsWith(want)) history.replaceState(null, '', want);
  if (typeof cleanup === 'function') { try { cleanup(); } catch {} }
  cleanup = null;
  if (!$('#sheet').hidden) closeSheet();
  destroyMap();
  renderTabs();
  const view = $('#view');
  view.className = 'view';
  view.innerHTML = '';
  view.scrollTop = 0;
  const page = PAGES.find(p => p.id === current.tab);
  const opts = window.__navOpts; window.__navOpts = null;
  try { cleanup = page.render(view, current.sub, opts) || null; }
  catch (e) { console.error(e); view.innerHTML = `<div class="page"><div class="card">${esc(e.message)}</div></div>`; }
  updateBadge();
  document.documentElement.lang = lang();
}
export const rerender = () => render();

function updateBadge() {
  const n = store.d.notifications.filter(x => !x.read).length;
  const b = $('#notifBadge'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
}

// ---------- Notifications ----------
function openNotifications() {
  const list = store.d.notifications;
  const html = `
    ${'Notification' in window && Notification.permission !== 'granted' ? `<div class="card plain small">${t('notifPermHelp')}<div style="margin-top:8px"><button class="btn sm primary" id="nPerm">${t('allowNotif')}</button></div></div>` : ''}
    <ul class="list">${list.length ? list.map(n => `<li class="item"><div class="grow"><div class="t" style="font-weight:${n.read ? 400 : 700}">${esc(n.text)}</div>
      <div class="s">${fmtDateTime(n.time)}</div></div>${n.read ? '' : '<span class="chip red">•</span>'}</li>`).join('') : `<li class="empty">${t('noNotifications')}</li>`}</ul>
    <div class="sheet-actions"><button class="btn" id="nClear">${t('clearAll')}</button><button class="btn primary" data-close>${t('close')}</button></div>`;
  openSheet(t('notifications'), html, { onMount: s => {
    $('#nClear', s).onclick = () => { store.d.notifications = []; store.save(); closeSheet(); updateBadge(); };
    const p = $('#nPerm', s); if (p) p.onclick = async () => { await Notification.requestPermission(); closeSheet(); openNotifications(); };
  } });
  list.forEach(n => (n.read = true)); store.save(); updateBadge();
}

// ---------- Profile ----------
function openProfile() {
  const p = store.d.profile;
  const html = `<form class="form" id="pf">
    ${field(t('name'), 'name', p.name)}
    ${field(t('birthday'), 'birthday', p.birthday, 'date')}
    ${select(t('gender'), 'gender', [['', '–'], ['female', t('female')], ['male', t('male')], ['other', t('other')], ['none', t('preferNot')]], p.gender)}
    ${field(t('homeAddress'), 'address', p.address, 'text', `placeholder="${t('addressPh')}"`)}
    <div class="small muted" id="geoInfo">${p.lat != null ? `📍 ${p.lat.toFixed(4)}, ${p.lon.toFixed(4)} (${(p.country || '').toUpperCase()})` : t('addressHelp')}</div>
    ${select(t('language'), 'lang', [['fi', 'Suomi'], ['en', 'English']], p.lang)}
    <div class="divider"></div>
    <h2>${t('shownTabs')}</h2>
    <div class="small muted">${t('shownTabsHelp')}</div>
    <div class="grid2" id="pfTabs">${PAGES.map(pg => `<label class="inline-check"><input type="checkbox" data-tab-on="${pg.id}" ${tabOn(pg.id) ? 'checked' : ''}> ${t('tab_' + pg.id)}</label>`).join('')}</div>
    <div class="divider"></div>
    <h2>${t('dataBackup')}</h2>
    <div class="small muted">${t('dataHelp')}</div>
    <div class="row wrap"><button type="button" class="btn sm" id="pfExport">${t('export')}</button>
      <label class="btn sm">${t('import')}<input type="file" accept="application/json" id="pfImport" hidden></label>
      <button type="button" class="btn sm danger" id="pfReset">${t('resetAll')}</button></div>
    <div class="sheet-actions"><button type="button" class="btn" data-close>${t('cancel')}</button><button class="btn primary">${t('save')}</button></div>
  </form>`;
  openSheet(t('profile'), html, { onMount: s => {
    const form = $('#pf', s);
    form.onsubmit = async e => {
      e.preventDefault();
      const hidden = [...s.querySelectorAll('[data-tab-on]')].filter(c => !c.checked).map(c => c.dataset.tabOn);
      if (hidden.length === PAGES.length) return toast(t('keepOneTab'));
      store.d.settings.hiddenTabs = hidden;
      const v = formData(form);
      const addrChanged = v.address !== p.address;
      Object.assign(p, { name: v.name, birthday: v.birthday, gender: v.gender, address: v.address });
      if (addrChanged && v.address) {
        try { const g = await geocode(v.address); if (g) { p.lat = g.lat; p.lon = g.lon; p.country = g.country; } else toast(t('addressNotFound')); }
        catch { toast(t('offlineAddress')); }
      }
      if (!v.address) { p.lat = null; p.lon = null; }
      store.save();
      if (v.lang !== p.lang) { setLang(v.lang); translateSeeds(); }
      startGeoWatch();
      closeSheet(); toast(t('saved')); render();
    };
    $('#pfExport', s).onclick = () => download(`valtra-app-backup-${new Date().toISOString().slice(0, 10)}.json`, store.exportJson());
    $('#pfImport', s).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { store.importJson(await f.text()); closeSheet(); toast(t('imported')); render(); } catch { toast(t('importFailed')); }
    };
    $('#pfReset', s).onclick = () => confirmSheet(t('resetConfirm'), () => { store.reset(); render(); });
  } });
}

// ---------- Default (seed) names follow the selected language until the user renames them ----------
const SEED_PAIRS = [['Baling', 'Paalaus'], ['Ploughing', 'Kyntö'], ['Tractor work', 'Traktorityö'], ['Round bale', 'Pyöröpaali'], ['Square bale', 'Kanttipaali'],
  ['Bale wrap film', 'Paalimuovi'], ['Wheat (feed)', 'Vehnä (rehu)'], ['Barley (feed)', 'Ohra (rehu)'], ['Oats', 'Kaura'], ['Rapeseed', 'Rypsi/rapsi'],
  ['Milk', 'Maito'], ['Diesel (light fuel oil)', 'Polttoöljy (kevyt)'], ['Check weather & plan the day', 'Tarkista sää ja suunnittele päivä'],
  ['Daily tractor check (oil, tyres, lights)', 'Traktorin päivätarkastus (öljy, renkaat, valot)'], ['Animals fed & watered', 'Eläimet ruokittu ja juotettu'],
  ['Log hours and materials', 'Kirjaa tunnit ja materiaalit'], ['Refuel & park machines', 'Tankkaa ja pysäköi koneet'], ['Plan tomorrow', 'Suunnittele huominen'],
  ['pcs', 'kpl'], ['roll', 'rulla']];
function translateSeeds() {
  const to = lang() === 'fi' ? 1 : 0, from = 1 - to;
  const tr = Object.fromEntries(SEED_PAIRS.map(p => [p[from], p[to]]));
  const d = store.d;
  [...d.jobs, ...d.materials, ...d.prices].forEach(x => { if (tr[x.name]) x.name = tr[x.name]; if (tr[x.unit]) x.unit = tr[x.unit]; if (tr[x.unitLabel]) x.unitLabel = tr[x.unitLabel]; });
  [...d.routines.morning, ...d.routines.evening].forEach(r => { if (tr[r.text]) r.text = tr[r.text]; });
  store.save();
}

// ---------- Boot ----------
function boot() {
  if (isFresh) translateSeeds();
  initHelp();
  $('#btnNotif').onclick = openNotifications;
  $('#btnProfile').onclick = openProfile;
  window.addEventListener('hashchange', render);
  store.onChange(updateBadge);
  render();
  startGeoWatch();
  checkReminders();
  setInterval(checkReminders, 30000);
  if (tabOn('market') && (store.d.market.apiKey || marketServer())) refreshMarkets(false).then(() => { if (/market|today/.test(location.hash || '#/today')) render(); }).catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (isFresh) setTimeout(() => { toast(t('welcome')); openProfile(); }, 400);
}
export { openProfile };
boot();
