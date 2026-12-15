import { store, uid, tabOn } from '../store.js';
import { t, lang } from '../i18n.js';
import { $, esc, today, fmtDate, fmtTime, fmtDateTime, money, num, getPosition, lastKnown, openSheet, closeSheet, field, formData, toast, hoursFmt } from '../util.js';
import { getWeather, wmo, getNews, reverseGeocode, MARKETS, marketServer } from '../services.js';
import { serviceStatus } from '../engine.js';
import { renderTaskRows, bindTaskList, openTaskEditor } from './tasks.js';
import { taskTotal, taskHours } from '../calc.js';
import { go, rerender } from '../app.js';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? t('goodNight') : h < 11 ? t('goodMorning') : h < 17 ? t('goodDay') : h < 22 ? t('goodEvening') : t('goodNight');
}

function routineCard(kind) {
  const d = store.d, list = d.routines[kind], done = d.routineDone[today()]?.[kind] || [];
  return `<div class="card"><div class="card-head"><h2 data-help="routine">${kind === 'morning' ? '🌅 ' + t('morningRoutine') : '🌙 ' + t('eveningRoutine')}</h2>
      <span class="chip">${done.length}/${list.length}</span></div>
    <ul class="list">${list.map(r => `<li class="item ${done.includes(r.id) ? 'done' : ''}"><button class="check ${done.includes(r.id) ? 'on' : ''}" data-rt="${kind}:${r.id}"></button><div class="t grow">${esc(r.text)}</div></li>`).join('')}</ul></div>`;
}

function renderDay(view) {
  const d = store.d, p = d.profile;
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const evening = nowMin >= 16 * 60 || nowMin < 4 * 60;
  const todays = d.tasks.filter(x => x.date === today() || (x.status !== 'done' && x.date && x.date < today()))
    .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const rem = d.reminders.filter(r => !r.done && r.datetime && r.datetime.slice(0, 10) <= today()).sort((a, b) => a.datetime.localeCompare(b.datetime));
  const svc = d.services.map(s => ({ s, st: serviceStatus(s) })).filter(x => x.st.due || x.st.soon);
  const doneToday = d.tasks.filter(x => x.date === today() && x.status === 'done');
  const hoursToday = d.hours.filter(h => h.date === today()).reduce((s, h) => s + Number(h.hours || 0), 0)
    + d.tasks.filter(x => x.date === today()).reduce((s, x) => s + (store.byId('jobs', x.jobId)?.mode === 'time' ? taskHours(x) : 0), 0);
  const unbilled = d.tasks.filter(x => x.status === 'done' && !x.invoiceId).reduce((s, x) => s + taskTotal(x), 0);
  const runningTimers = d.tasks.filter(x => x.timerStart);
  const activeFences = d.geofences.filter(f => f.active);

  view.innerHTML = `<div class="page">
    <div class="card">
      <div class="muted small">${esc(fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</div>
      <h1 data-help="greeting" style="margin:4px 0 0">${greeting()}${p.name ? ', ' + esc(p.name.split(' ')[0]) : ''}</h1>
      <div class="redline"></div>
      <div class="row wrap small muted" id="sunLine"></div>
      ${!p.address ? `<div class="small" style="margin-top:8px">${t('setHomeHint')} <a href="#" id="setHome">${t('openProfile')}</a></div>` : ''}
    </div>

    ${runningTimers.length ? `<div class="card"><h2 data-help="timers">⏱ ${t('runningTimers')}</h2>${runningTimers.map(x => `<div class="item clickable" data-open-task="${x.id}"><div class="grow t">${esc(x.title)}</div><div>${hoursFmt(taskHours(x) * 36e5)}</div></div>`).join('')}</div>` : ''}

    <div class="card" id="wxCard"><div class="card-head"><h2 data-help="weather">☁ ${t('weatherHere')}</h2>${tabOn('weather') ? `<a href="#/weather" class="small muted">${t('more')} ›</a>` : ''}</div><div class="muted">${t('loading')}</div></div>

    ${!evening ? routineCard('morning') : ''}

    ${tabOn('tasks') ? `<div class="card"><div class="card-head"><h2 data-help="todayTasks">✔ ${t('todaysTasks')}</h2><button class="btn sm" id="tAdd">＋ ${t('newTask')}</button></div>
      <ul class="list">${todays.length ? renderTaskRows(todays) : `<li class="empty">${t('noTasksToday')}</li>`}</ul></div>` : ''}

    ${rem.length ? `<div class="card"><div class="card-head"><h2 data-help="reminders">⏰ ${t('reminders')}</h2><a href="#/today/reminders" class="small muted">${t('all')} ›</a></div>
      <ul class="list">${rem.map(r => `<li class="item"><button class="check" data-rdone="${r.id}"></button><div class="grow"><div class="t">${esc(r.title)}</div><div class="s">${fmtDateTime(r.datetime)}</div></div></li>`).join('')}</ul></div>` : ''}

    ${svc.length && tabOn('fleet') ? `<div class="card"><div class="card-head"><h2 data-help="service">🔧 ${t('serviceAttention')}</h2><a href="#/fleet/service" class="small muted">${t('fleetTab')} ›</a></div>
      <ul class="list">${svc.map(({ s, st }) => `<li class="item"><div class="grow"><div class="t">${esc(s.title)} – ${esc(st.machine?.name || '')}</div>
      <div class="s">${st.due ? `<span style="color:var(--red)">${t('overdue')}</span>` : t('dueSoon')}${st.hoursLeft != null ? ` · ${num(st.hoursLeft, 0)} h` : ''}${st.daysLeft != null ? ` · ${st.daysLeft} ${t('days')}` : ''}</div></div></li>`).join('')}</ul></div>` : ''}

    ${activeFences.length && tabOn('geofence') ? `<div class="card plain"><div class="row spread"><div data-help="fences">📍 ${t('geofencesActive')}: <b>${activeFences.length}</b></div><a href="#/geofence" class="small muted">${t('manage')} ›</a></div></div>` : ''}

    ${tabOn('market') ? marketCard() : ''}

    <div class="card" id="newsCard"><div class="card-head"><h2 data-help="news">📰 ${t('farmNews')}</h2></div><div class="muted">${t('loading')}</div></div>

    ${evening ? routineCard('evening') : ''}

    <div class="card"><h2 data-help="summary">📊 ${t('daySummary')}</h2><div class="grid${1 + tabOn('tasks') + tabOn('invoicing') >= 2 ? 1 + tabOn('tasks') + tabOn('invoicing') : 2}" style="margin-top:10px">
      ${tabOn('tasks') ? `<div class="stat"><div class="v">${doneToday.length}/${d.tasks.filter(x => x.date === today()).length}</div><div class="l">${t('tasksDone')}</div></div>` : ''}
      <div class="stat"><div class="v">${num(hoursToday, 1)} h</div><div class="l">${t('hoursWorked')}</div></div>
      ${tabOn('invoicing') ? `<div class="stat"><div class="v">${money(unbilled)}</div><div class="l">${t('unbilled')}</div></div>` : ''}</div>
      ${unbilled > 0 && tabOn('invoicing') ? `<button class="btn sm" style="margin-top:10px" id="goInv">${t('createInvoices')} ›</button>` : ''}</div>

  </div>`;

  bindTaskList(view);
  $('#tAdd', view)?.addEventListener('click', () => openTaskEditor());
  $('#setHome', view)?.addEventListener('click', e => { e.preventDefault(); $('#btnProfile').click(); });
  $('#goInv', view)?.addEventListener('click', () => go('invoicing', 'invoices'));
  view.querySelectorAll('[data-open-task]').forEach(el => el.onclick = () => openTaskEditor(store.byId('tasks', el.dataset.openTask)));
  view.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => {
    const [kind, id] = b.dataset.rt.split(':');
    const day = (d.routineDone[today()] ||= { morning: [], evening: [] });
    day[kind] = day[kind].includes(id) ? day[kind].filter(x => x !== id) : [...day[kind], id];
    // keep only last 14 days
    Object.keys(d.routineDone).sort().slice(0, -14).forEach(k => delete d.routineDone[k]);
    store.save(); rerender();
  });
  view.querySelectorAll('[data-rdone]').forEach(b => b.onclick = () => { store.byId('reminders', b.dataset.rdone).done = true; store.save(); rerender(); });

  loadWeather(view);
  loadNews(view);
}

function marketCard() {
  const M = store.d.market;
  const rows = MARKETS.map(def => ({ def, q: M.items[def.id]?.last })).filter(x => x.q).slice(0, 4);
  if ((!M.apiKey && !marketServer()) || !rows.length) return '';
  return `<div class="card"><div class="card-head"><h2 data-help="markets">📈 ${t('marketsToday')}</h2><a href="#/market/markets" class="small muted">${t('more')} ›</a></div>
    ${rows.map(({ def, q }) => `<div class="item"><div class="grow">${esc(def.name[lang() === 'fi' ? 1 : 0].replace(/ \(.*\)/, ''))}</div>
      <b>${num(q.price, def.unit === '€/l' ? 3 : 0)} <span class="small muted">${def.unit}</span></b>
      ${q.changePct != null ? `<span class="small" style="width:58px;text-align:right;color:${q.changePct >= 0 ? '#fff' : 'var(--red)'}">${q.changePct >= 0 ? '▲' : '▼'} ${num(Math.abs(q.changePct), 1)} %</span>` : ''}</div>`).join('')}</div>`;
}

async function loadWeather(view) {
  const card = $('#wxCard', view), p = store.d.profile;
  let pos = lastKnown();
  if (!pos) { try { pos = await getPosition(6000); } catch { pos = p.lat != null ? [p.lat, p.lon] : null; } }
  if (!pos) { card.innerHTML = `<h2 data-help="weather">☁ ${t('weatherHere')}</h2><div class="muted small" style="margin-top:8px">${t('noLocationWeather')}</div>`; return; }
  try {
    const w = await getWeather(pos[0], pos[1]);
    if (!card.isConnected) return;
    const c = w.current, [ic, key] = wmo(c.weather_code), td = w.days[0];
    const place = await reverseGeocode(pos[0], pos[1]);
    if (!card.isConnected) return;
    card.innerHTML = `<div class="card-head"><h2 data-help="weather">☁ ${esc(place || t('weatherHere'))}</h2>${tabOn('weather') ? `<a href="#/weather" class="small muted">${t('more')} ›</a>` : ''}</div>
      <div class="row"><div style="font-size:44px">${ic}</div><div class="grow"><div class="big">${Math.round(c.temperature_2m)}°</div>
      <div class="small muted">${t('wx_' + key)} · ${t('feels')} ${Math.round(c.apparent_temperature)}° · ${num(c.wind_speed_10m, 1)} m/s</div></div>
      <div class="small" style="text-align:right">↑ ${Math.round(td.max)}°<br>↓ ${Math.round(td.min)}°</div></div>
      <div class="grid2" style="margin-top:10px">
        <div class="stat"><div class="v">${num(w.past72, 1)} mm</div><div class="l">${t('rainLast3')}</div></div>
        <div class="stat"><div class="v" style="font-size:14px">${w.firstRain ? `${fmtDate(new Date(w.firstRain.time).toISOString(), { weekday: 'short' })} ${fmtTime(w.firstRain.time)}` : t('noRain3d')}</div><div class="l">${t('nextRain')}</div></div></div>
      ${w.stale ? `<div class="small muted" style="margin-top:6px">${t('offlineData')}</div>` : ''}`;
    const sun = $('#sunLine', view);
    if (sun && td.sunrise) sun.innerHTML = `🌅 ${fmtTime(td.sunrise)} · 🌇 ${fmtTime(td.sunset)}`;
  } catch { card.innerHTML = `<h2 data-help="weather">☁ ${t('weatherHere')}</h2><div class="muted small" style="margin-top:8px">${t('weatherFailed')}</div>`; }
}

async function loadNews(view) {
  const card = $('#newsCard', view);
  try {
    const n = await getNews();
    if (!card.isConnected) return;
    card.innerHTML = `<div class="card-head"><h2 data-help="news">📰 ${t('farmNews')}</h2><a class="small muted" href="${esc(n.more)}" target="_blank" rel="noopener">${t('more')} ›</a></div>
      ${n.items.length ? n.items.map(i => `<a class="news-item" href="${esc(i.link)}" target="_blank" rel="noopener"><div>${esc(i.title)}</div><div class="s">${[i.date ? fmtDate(i.date.replace(' ', 'T')) : '', esc(i.source || '')].filter(Boolean).join(' · ')}</div></a>`).join('') : `<div class="muted">${t('noNews')}</div>`}`;
  } catch {
    if (!card.isConnected) return;
    card.innerHTML = `<h2 data-help="news">📰 ${t('farmNews')}</h2><div class="muted small" style="margin-top:8px">${t('newsFailed')}</div>`;
  }
}

// ---------- Reminders ----------
function renderReminders(view) {
  const list = store.d.reminders.slice().sort((a, b) => (a.done - b.done) || (a.datetime || '').localeCompare(b.datetime || ''));
  view.innerHTML = `<div class="page"><h1>${t('reminders')}</h1><div class="small muted" style="margin-bottom:10px">${t('remindersHelp')}</div>
    <div class="card plain"><ul class="list">${list.length ? list.map(r => `<li class="item ${r.done ? 'done' : ''}"><button class="check ${r.done ? 'on' : ''}" data-rd="${r.id}"></button>
      <div class="grow clickable" data-re="${r.id}"><div class="t">${esc(r.title)}</div><div class="s">${r.datetime ? fmtDateTime(r.datetime) : ''}${r.repeat && r.repeat !== 'none' ? ' · ↻ ' + t('rep_' + r.repeat) : ''}</div></div></li>`).join('')
      : `<li class="empty">${t('noReminders')}</li>`}</ul></div>
    <button class="fab" id="rAdd">+</button></div>`;
  view.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => {
    const r = store.byId('reminders', b.dataset.rd);
    if (!r.done && r.repeat && r.repeat !== 'none') { // roll forward
      const dt = new Date(r.datetime); if (r.repeat === 'daily') dt.setDate(dt.getDate() + 1); if (r.repeat === 'weekly') dt.setDate(dt.getDate() + 7); if (r.repeat === 'monthly') dt.setMonth(dt.getMonth() + 1);
      dt.setMinutes(dt.getMinutes() - dt.getTimezoneOffset()); r.datetime = dt.toISOString().slice(0, 16); r.notified = false;
    } else r.done = !r.done;
    store.save(); rerender();
  });
  view.querySelectorAll('[data-re]').forEach(b => b.onclick = () => editReminder(store.byId('reminders', b.dataset.re)));
  $('#rAdd', view).onclick = () => editReminder();
}
function editReminder(r) {
  const x = r || { title: '', datetime: today() + 'T08:00', repeat: 'none' };
  openSheet(r ? t('editReminder') : t('newReminder'), `<form class="form" id="rf">
    ${field(t('title'), 'title', x.title, 'text', 'required')}
    ${field(t('dateTime'), 'datetime', x.datetime, 'datetime-local', 'required')}
    <div class="field"><label>${t('repeat')}</label><select name="repeat">${['none', 'daily', 'weekly', 'monthly'].map(k => `<option value="${k}" ${x.repeat === k ? 'selected' : ''}>${t('rep_' + k)}</option>`).join('')}</select></div>
    <div class="sheet-actions">${r ? `<button type="button" class="btn danger" id="rDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#rf', s).onsubmit = e => { e.preventDefault(); const v = formData(e.target); store.upsert('reminders', { ...(r || { id: uid() }), ...v, done: false, notified: false }); closeSheet(); rerender(); };
    $('#rDel', s)?.addEventListener('click', () => { store.remove('reminders', r.id); closeSheet(); rerender(); });
  } });
}

// ---------- Routines ----------
function renderRoutines(view) {
  const R = store.d.routines;
  const block = kind => `<div class="card"><div class="card-head"><h2>${kind === 'morning' ? '🌅 ' + t('morningRoutine') : '🌙 ' + t('eveningRoutine')}</h2></div>
    <ul class="list">${R[kind].map((r, i, a) => `<li class="item"><div class="grow">${esc(r.text)}</div>
      <button class="btn sm" data-mv="${kind}:${i}:-1" aria-label="${t('moveUp')}" ${i ? '' : 'disabled'}>▲</button>
      <button class="btn sm" data-mv="${kind}:${i}:1" aria-label="${t('moveDown')}" ${i < a.length - 1 ? '' : 'disabled'}>▼</button>
      <button class="btn sm danger" data-del="${kind}:${r.id}">✕</button></li>`).join('')}</ul>
    <form class="row" data-add="${kind}" style="margin-top:8px"><input class="grow" name="txt" placeholder="${t('addStep')}" style="background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:10px;color:#fff"><button class="btn sm primary">＋</button></form></div>`;
  view.innerHTML = `<div class="page"><h1>${t('sub_routines')}</h1><div class="small muted" style="margin-bottom:10px">${t('routinesHelp')}</div>${block('morning')}${block('evening')}</div>`;
  view.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const [k, id] = b.dataset.del.split(':'); R[k] = R[k].filter(x => x.id !== id); store.save(); rerender(); });
  view.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => {
    const [k, i, dir] = b.dataset.mv.split(':'); const a = R[k], from = +i, to = from + Number(dir);
    if (to < 0 || to >= a.length) return;
    [a[from], a[to]] = [a[to], a[from]]; store.save();
    const y = view.scrollTop; rerender(); document.querySelector('#view').scrollTop = y;
  });
  view.querySelectorAll('[data-add]').forEach(f => f.onsubmit = e => { e.preventDefault(); const v = f.txt.value.trim(); if (!v) return; R[f.dataset.add].push({ id: uid(), text: v }); store.save(); rerender(); });
}

export default {
  id: 'today', subs: ['day', 'reminders', 'routines'],
  render(view, sub) {
    if (sub === 'reminders') renderReminders(view);
    else if (sub === 'routines') renderRoutines(view);
    else renderDay(view);
  },
};
