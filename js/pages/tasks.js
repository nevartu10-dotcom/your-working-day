import { store, uid, tabOn } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, area, select, formData, toast, today, fmtDay, money, num, navUrl, centroid, getPosition, confirmSheet, hoursFmt } from '../util.js';
import { makeMap, pin, drawFields, fitAll, pickPoint } from '../map.js';
import { taskLines, taskTotal, taskHours } from '../calc.js';
import { createInvoice, mailtoInvoice } from '../invoice-core.js';
import { go, rerender } from '../app.js';

let filter = 'open';

export function taskLatLng(tk) {
  if (tk.lat != null) return [tk.lat, tk.lng];
  const f = store.byId('fields', tk.fieldId);
  if (f?.polygon?.length >= 3) return centroid(f.polygon);
  return null;
}

function taskRow(tk) {
  const cu = store.byId('customers', tk.customerId), f = store.byId('fields', tk.fieldId), job = store.byId('jobs', tk.jobId);
  const total = taskTotal(tk);
  const overdue = tk.status !== 'done' && tk.date && tk.date < today();
  return `<li class="item ${tk.status === 'done' ? 'done' : ''}">
    <button class="check ${tk.status === 'done' ? 'on' : ''}" data-toggle="${tk.id}" aria-label="${t('markDone')}"></button>
    <div class="grow clickable" data-open="${tk.id}">
      <div class="t">${esc(tk.title || t('untitled'))}</div>
      <div class="s">${tk.date ? (overdue ? '<span style="color:var(--red)">' + fmtDay(tk.date) + '</span>' : fmtDay(tk.date)) : ''}${tk.time ? ' ' + tk.time : ''}
        ${f ? ' · ' + esc(f.name) : ''}${cu ? ' · ' + esc(cu.name) : ''}${job ? ' · ' + esc(job.name) : ''}${tk.timerStart ? ' · ⏱ ' + t('running') : ''}</div>
    </div>
    <div style="text-align:right">${total ? `<div class="small">${money(total)}</div>` : ''}
      ${tk.invoiceId ? `<span class="chip white">${t('invoiced')}</span>` : ''}</div>
  </li>`;
}

export function bindTaskList(root) {
  root.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => {
    const tk = store.byId('tasks', b.dataset.toggle);
    tk.status = tk.status === 'done' ? 'todo' : 'done';
    if (tk.status === 'done' && tk.timerStart) { tk.timerMs = (tk.timerMs || 0) + Date.now() - tk.timerStart; tk.timerStart = null; }
    store.save(); rerender();
  });
  root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openTaskEditor(store.byId('tasks', b.dataset.open)));
}
export const renderTaskRows = list => list.map(taskRow).join('');

function sortTasks(a, b) { return (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '').localeCompare(b.time || ''); }

function renderList(view) {
  const all = store.d.tasks.slice().sort(sortTasks);
  const sets = {
    open: all.filter(x => x.status !== 'done'),
    today: all.filter(x => x.date === today() || (x.status !== 'done' && x.date && x.date < today())),
    done: all.filter(x => x.status === 'done').reverse(),
    uninvoiced: all.filter(x => x.status === 'done' && !x.invoiceId && taskTotal(x) > 0),
    all,
  };
  const list = sets[filter];
  view.innerHTML = `<div class="page">
    <div class="row wrap" style="margin-bottom:12px">${Object.keys(sets).map(k => `<button class="subtab ${k === filter ? 'active' : ''}" style="height:32px" data-f="${k}">${t('filter_' + k)} (${sets[k].length})</button>`).join('')}</div>
    <div class="card plain"><ul class="list">${list.length ? renderTaskRows(list) : `<li class="empty">${t('noTasks')}</li>`}</ul></div>
    <button class="fab" id="addTask" aria-label="${t('newTask')}">+</button></div>`;
  view.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; renderList(view); });
  bindTaskList(view);
  $('#addTask', view).onclick = () => openTaskEditor();
}

function renderMap(view, opts) {
  view.classList.add('map-mode');
  view.innerHTML = `<div class="map-wrap"><div class="map" id="tmap"></div>
    <div class="map-tools"><button class="btn sm" id="tAdd">＋ ${t('taskAtPoint')}</button></div>
    <div class="map-banner" id="tBanner" hidden></div></div>`;
  const map = makeMap($('#tmap', view));
  if (!map) return;
  drawFields(map);
  const pts = [];
  for (const tk of store.d.tasks) {
    const ll = taskLatLng(tk); if (!ll) continue;
    pts.push(ll);
    const color = tk.invoiceId ? 'white' : tk.status === 'done' ? 'grey' : 'red';
    const m = pin(ll, color, tk.status === 'done' ? '✓' : '•').addTo(map);
    m.bindPopup(`<b>${esc(tk.title)}</b><br><span class="muted">${tk.date ? fmtDay(tk.date) : ''} ${esc(store.byId('customers', tk.customerId)?.name || '')}</span><br>
      <div class="row" style="margin-top:8px"><button class="btn sm primary" data-o="${tk.id}">${t('open')}</button><a class="btn sm" target="_blank" rel="noopener" href="${navUrl(ll[0], ll[1])}">${t('navigate')}</a></div>`);
    m.on('popupopen', e => e.popup.getElement().querySelector('[data-o]').onclick = () => openTaskEditor(tk));
  }
  if (pts.length) fitAll(map, pts);
  const banner = $('#tBanner', view);
  $('#tAdd', view).onclick = () => pickPoint(map, banner, ll => openTaskEditor({ lat: ll[0], lng: ll[1] }));
  if (opts?.pickFor) {
    pickPoint(map, banner, ll => { const d = opts.pickFor; d.lat = ll[0]; d.lng = ll[1]; openTaskEditor(d, true); });
  }
}

// ---------- Task editor ----------
export function openTaskEditor(task, isDraft = false) {
  const isNew = !task?.id || !store.byId('tasks', task.id);
  const draft = structuredClone(task && !isNew && !isDraft ? store.byId('tasks', task.id) : { id: uid(), title: '', date: today(), time: '', status: 'todo', materials: [], ...(task || {}) });
  draft.materials = draft.materials || [];
  const d = store.d;

  const qtyBlock = () => {
    const job = store.byId('jobs', draft.jobId);
    if (!job) return '';
    if (job.mode === 'area') {
      const fa = store.byId('fields', draft.fieldId)?.areaHa;
      return field(`${t('areaHa')}${fa ? ` (${t('fieldArea')} ${num(fa, 2)} ha)` : ''}`, 'areaHa', draft.areaHa ?? '', 'number', `step="0.01" min="0" placeholder="${fa ? num(fa, 2) : ''}"`);
    }
    if (job.mode === 'time') {
      const running = !!draft.timerStart;
      return `<div class="grid2">${field(t('hoursManual'), 'hours', draft.hours ?? '', 'number', 'step="0.25" min="0"')}
        <div class="field"><label>${t('timer')}</label><button type="button" class="btn block ${running ? 'primary' : ''}" id="tmBtn">${running ? '■ ' + t('stop') : '▶ ' + t('start')}</button></div></div>
        <div class="small muted">${t('timerTotal')}: ${hoursFmt(taskHours({ ...draft, hours: 0 }) * 36e5)}</div>`;
    }
    return field(`${t('quantity')} (${job.unitLabel || t('pcs')})`, 'qty', draft.qty ?? '', 'number', 'step="1" min="0"');
  };
  const matRows = () => draft.materials.map((m, i) => `<div class="row" style="margin-bottom:6px">
      <select class="grow" data-mat="${i}" style="background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:10px;color:#fff">
        ${d.materials.map(x => `<option value="${x.id}" ${x.id === m.materialId ? 'selected' : ''}>${esc(x.name)} (${esc(x.unit)})</option>`).join('')}</select>
      <input type="number" min="0" step="1" data-cnt="${i}" value="${esc(m.count ?? '')}" placeholder="${t('count')}" style="width:90px;background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:10px;color:#fff">
      <button type="button" class="btn sm danger" data-rm="${i}">✕</button></div>`).join('');

  const body = () => {
    const lines = taskLines(draft), total = lines.reduce((s, l) => s + l.total, 0);
    const ll = taskLatLng(draft);
    const inv = draft.invoiceId && store.byId('invoices', draft.invoiceId);
    return `<form class="form" id="tf">
      ${field(t('taskTitle'), 'title', draft.title, 'text', `required placeholder="${t('taskTitlePh')}"`)}
      <div class="grid2">${field(t('date'), 'date', draft.date, 'date')}${field(t('time'), 'time', draft.time, 'time')}</div>
      <label class="inline-check"><input type="checkbox" name="doneFlag" ${draft.status === 'done' ? 'checked' : ''}> ${t('markDone')}</label>
      ${select(t('field'), 'fieldId', [['', '–'], ...d.fields.map(f => [f.id, `${f.name}${f.areaHa ? ` (${num(f.areaHa, 2)} ha)` : ''}`])], draft.fieldId)}
      <div class="field"><label>${t('location')}</label><div class="row wrap">
        <span class="small muted grow">${ll ? `📍 ${ll[0].toFixed(5)}, ${ll[1].toFixed(5)}` : t('noLocation')}</span>
        <button type="button" class="btn sm" id="tfPick">${t('pickOnMap')}</button><button type="button" class="btn sm" id="tfHere">${t('useMyLocation')}</button>
        ${ll ? `<a class="btn sm" target="_blank" rel="noopener" href="${navUrl(ll[0], ll[1])}">${t('navigate')}</a>` : ''}</div></div>
      ${tabOn('invoicing') ? `      <div class="divider"></div><h2>${t('invoicingSection')}</h2>
      ${select(t('customer'), 'customerId', [['', '–'], ...d.customers.map(c => [c.id, c.name])], draft.customerId)}
      ${d.customers.length ? '' : `<div class="small muted">${t('noCustomersHint')}</div>`}
      ${select(t('jobToInvoice'), 'jobId', [['', '–'], ...d.jobs.map(j => [j.id, `${j.name} – ${money(j.price)}/${j.mode === 'area' ? 'ha' : j.mode === 'time' ? 'h' : (j.unitLabel || t('pcs'))}`])], draft.jobId)}
      <div id="qtyBlock">${qtyBlock()}</div>
` : ''}
      <div class="field"><label>${t('materialsProduced')}</label><div id="mats">${matRows()}</div>
        <button type="button" class="btn sm" id="addMat" ${d.materials.length ? '' : 'disabled'}>＋ ${t('addMaterial')}</button></div>
      ${area(t('notes'), 'notes', draft.notes)}
      ${lines.length ? `<table class="inv">${lines.map(l => `<tr><td>${esc(l.desc)}</td><td class="r">${num(l.qty, 2)} ${esc(l.unit)}</td><td class="r">${money(l.total)}</td></tr>`).join('')}
        <tr><th colspan="2">${t('totalExVat')}</th><th class="r">${money(total)}</th></tr></table>` : ''}
      ${inv ? `<div class="chip white">${t('invoiced')} #${esc(inv.number)}</div>` : ''}
      <div class="sheet-actions">
        ${isNew ? '' : `<button type="button" class="btn danger" id="tfDel">${t('delete')}</button>`}
        ${tabOn('invoicing') ? `<button type="button" class="btn" id="tfInvoice">✉ ${inv ? t('resendInvoice') : t('sendInvoice')}</button>` : ''}
        <button class="btn primary">${t('save')}</button></div>
    </form>`;
  };

  const readForm = s => {
    const v = formData($('#tf', s));
    Object.assign(draft, { title: v.title, date: v.date, time: v.time, fieldId: v.fieldId, notes: v.notes,
      ...('customerId' in v ? { customerId: v.customerId, jobId: v.jobId } : {}),
      status: v.doneFlag ? 'done' : 'todo' });
    if ('qty' in v) draft.qty = v.qty;
    if ('areaHa' in v) draft.areaHa = v.areaHa;
    if ('hours' in v) draft.hours = v.hours;
    s.querySelectorAll('[data-mat]').forEach(el => (draft.materials[el.dataset.mat].materialId = el.value));
    s.querySelectorAll('[data-cnt]').forEach(el => (draft.materials[el.dataset.cnt].count = el.value === '' ? '' : Number(el.value)));
  };
  const persist = () => {
    if (!draft.title) draft.title = store.byId('jobs', draft.jobId)?.name || t('untitled');
    if (draft.status === 'done' && draft.timerStart) { draft.timerMs = (draft.timerMs || 0) + Date.now() - draft.timerStart; draft.timerStart = null; }
    store.upsert('tasks', structuredClone(draft));
  };

  const mount = s => {
    const refresh = () => { readForm(s); s.querySelector('form').outerHTML = body(); mount(s); };
    const f = $('#tf', s);
    const jobSel = f.querySelector('[name=jobId]'); if (jobSel) jobSel.onchange = refresh;
    f.querySelector('[name=fieldId]').onchange = refresh;
    s.querySelectorAll('[data-cnt],[data-mat],[name=qty],[name=areaHa],[name=hours]').forEach(el => el.onchange = refresh);
    $('#addMat', s).onclick = () => { readForm(s); draft.materials.push({ materialId: d.materials[0].id, count: '' }); refresh(); };
    s.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { readForm(s); draft.materials.splice(+b.dataset.rm, 1); s.querySelector('form').outerHTML = body(); mount(s); });
    const tm = $('#tmBtn', s);
    if (tm) tm.onclick = () => {
      readForm(s);
      if (draft.timerStart) { draft.timerMs = (draft.timerMs || 0) + Date.now() - draft.timerStart; draft.timerStart = null; }
      else draft.timerStart = Date.now();
      persist(); toast(draft.timerStart ? t('timerStarted') : t('timerStopped')); refresh();
    };
    $('#tfPick', s).onclick = () => { readForm(s); closeSheet(); go('tasks', 'map', { pickFor: draft }); };
    $('#tfHere', s).onclick = async () => {
      readForm(s);
      try { const p = await getPosition(); draft.lat = p[0]; draft.lng = p[1]; refresh(); } catch { toast(t('noGps')); }
    };
    const del = $('#tfDel', s);
    if (del) del.onclick = () => confirmSheet(t('deleteTaskQ'), () => { store.remove('tasks', draft.id); rerender(); });
    $('#tfInvoice', s) && ($('#tfInvoice', s).onclick = () => {
      readForm(s);
      if (!draft.customerId) return toast(t('pickCustomerFirst'));
      if (!taskLines(draft).length) return toast(t('nothingToInvoice'));
      const cu = store.byId('customers', draft.customerId);
      if (!cu?.email) toast(t('customerNoEmail'));
      draft.status = 'done'; persist();
      let inv = draft.invoiceId && store.byId('invoices', draft.invoiceId);
      if (!inv) inv = createInvoice(draft.customerId, [draft.id]);
      location.href = mailtoInvoice(inv);
      closeSheet(); rerender();
    });
    f.onsubmit = e => { e.preventDefault(); readForm(s); persist(); closeSheet(); toast(t('saved')); rerender(); };
  };
  openSheet(isNew ? t('newTask') : t('editTask'), body(), { onMount: mount });
}

export default {
  id: 'tasks', subs: ['list', 'map'],
  render(view, sub, opts) { if (sub === 'map') renderMap(view, opts); else renderList(view); },
};
