import { store, uid } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, area, select, formData, toast, num, money, fmtDate, today, confirmSheet } from '../util.js';
import { serviceStatus } from '../engine.js';
import { editMachine } from './farm.js';
import { rerender, go } from '../app.js';

const machOpts = () => store.d.machines.map(m => [m.id, `${m.type === 'tractor' ? '🚜' : '⚙️'} ${m.name}`]);

// ---------- Service ----------
function renderService(view) {
  const d = store.d;
  const tractors = d.machines.filter(m => m.type === 'tractor');
  const rows = d.services.map(s => ({ s, st: serviceStatus(s) })).sort((a, b) => (b.st.due - a.st.due) || (b.st.soon - a.st.soon));
  view.innerHTML = `<div class="page"><h1>${t('serviceReminders')}</h1>
    ${tractors.length ? `<div class="card"><h2 data-help="hours">${t('engineHours')}</h2>${tractors.map(m => `<div class="item"><div class="grow t">🚜 ${esc(m.name)}</div>
      <input type="number" min="0" data-h="${m.id}" value="${esc(m.hours ?? '')}" style="width:100px;background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:8px;color:#fff;text-align:right"> h</div>`).join('')}</div>` : ''}
    ${!d.machines.length ? `<div class="card plain empty">${t('addMachineFirst')}<div style="margin-top:10px"><button class="btn primary" id="toFarm">${t('sub_tractors')} ›</button></div></div>` : ''}
    ${rows.map(({ s, st }) => {
      const parts = [];
      if (st.hoursLeft != null) parts.push(`${num(st.hoursLeft, 0)} h ${t('left')}`);
      if (st.daysLeft != null) parts.push(`${st.daysLeft} ${t('days')} ${t('left')}`);
      const pct = s.intervalHours && st.hoursLeft != null ? Math.max(0, Math.min(100, 100 - st.hoursLeft / s.intervalHours * 100))
        : s.intervalDays && st.daysLeft != null ? Math.max(0, Math.min(100, 100 - st.daysLeft / s.intervalDays * 100)) : 0;
      return `<div class="card ${st.due || st.soon ? '' : 'plain'}"><div class="row"><div class="grow clickable" data-s="${s.id}"><h3>${esc(s.title)}</h3>
        <div class="small muted">${esc(st.machine?.name || '?')} · ${t('every')} ${[s.intervalHours && s.intervalHours + ' h', s.intervalDays && s.intervalDays + ' ' + t('days')].filter(Boolean).join(' / ')}</div></div>
        ${st.due ? `<span class="chip red">${t('overdue')}</span>` : st.soon ? `<span class="chip white">${t('dueSoon')}</span>` : ''}</div>
        <div class="bar" style="margin:10px 0 6px"><i style="width:${pct}%"></i></div>
        <div class="row spread small"><span class="muted">${parts.join(' · ')}</span><button class="btn sm" data-done="${s.id}">✓ ${t('markServiced')}</button></div></div>`;
    }).join('')}
    ${d.machines.length && !rows.length ? `<div class="card plain empty">${t('noServices')}</div>` : ''}
    <div class="small muted">${t('serviceNote')}</div>
    ${d.machines.length ? '<button class="fab" id="sAdd">+</button>' : ''}</div>`;
  $('#toFarm', view)?.addEventListener('click', () => go('farm', 'tractors'));
  view.querySelectorAll('[data-h]').forEach(inp => inp.onchange = () => { store.byId('machines', inp.dataset.h).hours = Number(inp.value); store.save(); rerender(); });
  view.querySelectorAll('[data-s]').forEach(el => el.onclick = () => editService(store.byId('services', el.dataset.s)));
  view.querySelectorAll('[data-done]').forEach(b => b.onclick = () => {
    const s = store.byId('services', b.dataset.done), m = store.byId('machines', s.machineId);
    s.history = s.history || [];
    s.history.unshift({ date: today(), hours: m?.hours ?? '' });
    s.lastDate = today(); if (m?.hours != null && m.hours !== '') s.lastHours = m.hours; s.notifiedOn = null;
    store.save(); toast(t('serviceLogged')); rerender();
  });
  $('#sAdd', view)?.addEventListener('click', () => editService());
}

function editService(s) {
  const x = s || { machineId: store.d.machines[0]?.id, title: '', intervalHours: '', intervalDays: '', lastHours: '', lastDate: today(), notes: '' };
  const sugg = t('serviceSuggestions').split('|');
  openSheet(s ? t('editService') : t('newService'), `<form class="form" id="sf">
    ${select(t('machine'), 'machineId', machOpts(), x.machineId)}
    <div class="field"><label>${t('serviceItem')}</label><input name="title" list="svcList" value="${esc(x.title)}" required><datalist id="svcList">${sugg.map(v => `<option value="${esc(v)}">`).join('')}</datalist></div>
    <div class="grid2">${field(t('intervalHours'), 'intervalHours', x.intervalHours, 'number', 'min="0"')}${field(t('intervalDays'), 'intervalDays', x.intervalDays, 'number', 'min="0"')}</div>
    <div class="grid2">${field(t('lastDoneHours'), 'lastHours', x.lastHours, 'number', 'min="0"')}${field(t('lastDoneDate'), 'lastDate', x.lastDate, 'date')}</div>
    ${area(t('notes'), 'notes', x.notes)}
    ${s?.history?.length ? `<div class="small muted">${t('history')}: ${s.history.slice(0, 5).map(h => `${fmtDate(h.date)}${h.hours !== '' ? ' (' + h.hours + ' h)' : ''}`).join(', ')}</div>` : ''}
    <div class="small muted">${t('checkManual')}</div>
    <div class="sheet-actions">${s ? `<button type="button" class="btn danger" id="sDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: sh => {
    $('#sf', sh).onsubmit = e => {
      e.preventDefault(); const v = formData(e.target);
      if (!v.intervalHours && !v.intervalDays) return toast(t('needInterval'));
      store.upsert('services', { ...(s || { id: uid() }), ...v, notifiedOn: null }); closeSheet(); rerender();
    };
    $('#sDel', sh)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => { store.remove('services', s.id); rerender(); }));
  } });
}

// ---------- Fuel ----------
function renderFuel(view) {
  const d = store.d, year = today().slice(0, 4);
  const F = d.fuel.slice().sort((a, b) => b.date.localeCompare(a.date));
  const yr = F.filter(f => f.date.startsWith(year));
  const liters = yr.reduce((s, f) => s + Number(f.liters || 0), 0), cost = yr.reduce((s, f) => s + Number(f.liters || 0) * Number(f.price || 0), 0);
  const perMachine = d.machines.map(m => {
    const e = d.fuel.filter(f => f.machineId === m.id && f.hours !== '' && f.hours != null).sort((a, b) => a.hours - b.hours);
    if (e.length < 2) return null;
    const used = e.slice(1).reduce((s, f) => s + Number(f.liters || 0), 0), h = e[e.length - 1].hours - e[0].hours;
    return h > 0 ? { m, lph: used / h } : null;
  }).filter(Boolean);
  view.innerHTML = `<div class="page"><h1>${t('sub_fuel')}</h1>
    <div class="grid3" data-help="fuelStats" style="margin-bottom:12px"><div class="stat"><div class="v">${num(liters, 0)} l</div><div class="l">${year}</div></div>
      <div class="stat"><div class="v">${money(cost)}</div><div class="l">${t('cost')} ${year}</div></div>
      <div class="stat"><div class="v">${yr.length}</div><div class="l">${t('fillUps')}</div></div></div>
    ${perMachine.length ? `<div class="card"><h2 data-help="lph">${t('avgConsumption')}</h2>${perMachine.map(x => `<div class="item"><div class="grow">${esc(x.m.name)}</div><b>${num(x.lph, 1)} l/h</b></div>`).join('')}</div>` : ''}
    <div class="card plain"><ul class="list">${F.length ? F.map(f => `<li class="item clickable" data-f="${f.id}"><div class="grow"><div class="t">${esc(store.byId('machines', f.machineId)?.name || '–')}</div>
      <div class="s">${fmtDate(f.date)}${f.hours ? ' · ' + f.hours + ' h' : ''}</div></div><div style="text-align:right">${num(f.liters, 1)} l<div class="small muted">${f.price ? money(f.liters * f.price) : ''}</div></div></li>`).join('')
      : `<li class="empty">${t('noFuel')}</li>`}</ul></div><button class="fab" id="fAdd">+</button></div>`;
  view.querySelectorAll('[data-f]').forEach(el => el.onclick = () => editFuel(store.byId('fuel', el.dataset.f)));
  $('#fAdd', view).onclick = () => editFuel();
}
function editFuel(f) {
  const last = store.d.fuel[store.d.fuel.length - 1];
  const x = f || { machineId: store.d.machines.find(m => m.type === 'tractor')?.id || '', date: today(), liters: '', price: last?.price || '', hours: '' };
  openSheet(f ? t('editFuel') : t('addFuel'), `<form class="form" id="ff">
    ${select(t('machine'), 'machineId', [['', '–'], ...machOpts()], x.machineId)}
    <div class="grid2">${field(t('date'), 'date', x.date, 'date', 'required')}${field(t('liters'), 'liters', x.liters, 'number', 'step="0.1" min="0" required')}</div>
    <div class="grid2">${field(t('pricePerL'), 'price', x.price, 'number', 'step="0.001" min="0"')}${field(t('engineHours'), 'hours', x.hours, 'number', 'min="0"')}</div>
    <div class="sheet-actions">${f ? `<button type="button" class="btn danger" id="fDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#ff', s).onsubmit = e => {
      e.preventDefault(); const v = formData(e.target);
      store.upsert('fuel', { ...(f || { id: uid() }), ...v });
      const m = store.byId('machines', v.machineId);
      if (m && v.hours !== '' && Number(v.hours) > (Number(m.hours) || 0)) { m.hours = v.hours; store.save(); }
      closeSheet(); rerender();
    };
    $('#fDel', s)?.addEventListener('click', () => { store.remove('fuel', f.id); closeSheet(); rerender(); });
  } });
}

// ---------- Parts ----------
function renderParts(view, opts) {
  const d = store.d, S = d.settings;
  d.partsList = d.partsList || [];
  const P = d.partsList;
  view.innerHTML = `<div class="page"><h1>${t('spareParts')}</h1>
    <div class="card"><h2>🛒 ${t('webshop')}</h2><div class="small muted" style="margin:8px 0">${t('webshopHelp')}</div>
      <a class="btn primary block" data-help="shop" href="${esc(S.partsUrl)}" target="_blank" rel="noopener">${t('openWebshop')} ↗</a>
      <div class="small muted" style="margin-top:8px">${esc(S.partsUrl)} · <a href="#" id="editShop">${t('change')}</a></div></div>
    <div class="card"><div class="card-head"><h2 data-help="partsList">📋 ${t('partsList')}</h2><button class="btn sm" id="pAdd">＋ ${t('add')}</button></div>
      <ul class="list">${P.length ? P.map(p => `<li class="item"><div class="grow clickable" data-p="${p.id}"><div class="t">${esc(p.desc || p.number)}</div>
        <div class="s">${p.number ? '#' + esc(p.number) + ' · ' : ''}${esc(store.byId('machines', p.machineId)?.name || '')}</div></div><div>× ${esc(p.qty || 1)}</div></li>`).join('') : `<li class="empty">${t('noParts')}</li>`}</ul>
      ${P.length ? `<div class="row" style="margin-top:10px"><a class="btn primary grow" style="justify-content:center" id="mailDealer">✉ ${t('sendToDealer')}</a><button class="btn" id="pClear">${t('clearAll')}</button></div>` : ''}
      <div class="small muted" style="margin-top:8px">${t('dealerEmail')}: ${esc(S.dealerEmail || '–')} · <a href="#" id="editDealer">${t('change')}</a></div></div>
    <div class="card plain"><h2 data-help="fleetInfo">${t('fleetInfo')}</h2>${d.machines.length ? d.machines.map(m => `<div class="item clickable" data-m="${m.id}"><div>${m.type === 'tractor' ? '🚜' : '⚙️'}</div><div class="grow">
      <div class="t">${esc(m.name)}</div><div class="s">${esc([m.make, m.model, m.year].filter(Boolean).join(' '))}${m.serial ? ' · S/N ' + esc(m.serial) : ''}</div></div><span>›</span></div>`).join('') : `<div class="empty">${t('addMachineFirst')}</div>`}</div></div>`;
  const editSetting = (key, label, type) => openSheet(label, `<form class="form" id="es">${field(label, 'v', S[key], type)}<button class="btn primary block">${t('save')}</button></form>`,
    { onMount: s => $('#es', s).onsubmit = e => { e.preventDefault(); S[key] = formData(e.target).v; store.save(); closeSheet(); rerender(); } });
  $('#editShop', view).onclick = e => { e.preventDefault(); editSetting('partsUrl', t('webshopUrl'), 'url'); };
  $('#editDealer', view).onclick = e => { e.preventDefault(); editSetting('dealerEmail', t('dealerEmail'), 'email'); };
  view.querySelectorAll('[data-m]').forEach(el => el.onclick = () => editMachine(store.byId('machines', el.dataset.m)));
  view.querySelectorAll('[data-p]').forEach(el => el.onclick = () => editPart(P.find(p => p.id === el.dataset.p)));
  $('#pAdd', view).onclick = () => editPart(null, opts?.machineId);
  $('#pClear', view)?.addEventListener('click', () => { d.partsList = []; store.save(); rerender(); });
  const mail = $('#mailDealer', view);
  if (mail) {
    const lines = P.map(p => { const m = store.byId('machines', p.machineId); return `- ${p.qty || 1} × ${p.number ? p.number + ' ' : ''}${p.desc || ''}${m ? ` (${m.name}${m.model ? ' ' + m.model : ''}${m.serial ? ', S/N ' + m.serial : ''})` : ''}`; });
    const body = `${t('partsMailIntro')}\n\n${lines.join('\n')}\n\n${d.profile.name || ''}\n${d.company.name || ''}\n${d.company.phone || ''}`;
    mail.href = `mailto:${encodeURIComponent(S.dealerEmail || '')}?subject=${encodeURIComponent(t('partsMailSubject'))}&body=${encodeURIComponent(body)}`;
  }
  if (opts?.machineId) editPart(null, opts.machineId);
}
function editPart(p, machineId) {
  const x = p || { machineId: machineId || '', number: '', desc: '', qty: 1 };
  openSheet(p ? t('editPart') : t('addPart'), `<form class="form" id="pf">
    ${select(t('machine'), 'machineId', [['', '–'], ...machOpts()], x.machineId)}
    <div class="grid2">${field(t('partNumber'), 'number', x.number)}${field(t('qty'), 'qty', x.qty, 'number', 'min="1"')}</div>
    ${field(t('description'), 'desc', x.desc, 'text', `placeholder="${t('partPh')}"`)}
    <div class="sheet-actions">${p ? `<button type="button" class="btn danger" id="pDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#pf', s).onsubmit = e => {
      e.preventDefault(); const v = formData(e.target);
      if (!v.number && !v.desc) return toast(t('partNeedInfo'));
      const L = store.d.partsList; const i = L.findIndex(y => y.id === x.id);
      if (i >= 0) L[i] = { ...x, ...v }; else L.push({ ...x, ...v, id: uid() });
      store.save(); closeSheet(); rerender();
    };
    $('#pDel', s)?.addEventListener('click', () => { store.d.partsList = store.d.partsList.filter(y => y.id !== p.id); store.save(); closeSheet(); rerender(); });
  } });
}

export default {
  id: 'fleet', subs: ['service', 'fuel', 'parts'],
  render(view, sub, opts) { if (sub === 'fuel') return renderFuel(view); if (sub === 'parts') return renderParts(view, opts); renderService(view); },
};
