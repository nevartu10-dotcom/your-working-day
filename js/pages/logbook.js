import { store, uid } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, area, select, formData, toast, num, fmtDate, fmtTime, today, addDays, download, hoursFmt } from '../util.js';
import { rerender } from '../app.js';

// ---------- Work hours ----------
function weekStart(d) { const x = new Date(d + 'T12:00'); const wd = (x.getDay() + 6) % 7; return addDays(d, -wd); }

function renderHours(view) {
  const d = store.d, S = d.settings;
  const H = d.hours.slice().sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')));
  const ws = weekStart(today());
  const week = H.filter(h => h.date >= ws).reduce((s, h) => s + Number(h.hours || 0), 0);
  const month = H.filter(h => h.date.slice(0, 7) === today().slice(0, 7)).reduce((s, h) => s + Number(h.hours || 0), 0);
  const running = S.clockIn;
  view.innerHTML = `<div class="page"><h1>${t('sub_hours')}</h1>
    <div class="card" style="text-align:center">${running ? `<div class="small muted">${t('clockedInAt')} ${fmtTime(running)}</div><div class="big" style="margin:8px 0">${hoursFmt(Date.now() - running)}</div>
      <button class="btn primary block" id="clock">■ ${t('clockOut')}</button>` : `<button class="btn primary block" id="clock">▶ ${t('clockIn')}</button><div class="small muted" style="margin-top:6px">${t('clockHelp')}</div>`}</div>
    <div class="grid2" data-help="hoursStats" style="margin-bottom:12px"><div class="stat"><div class="v">${num(week, 1)} h</div><div class="l">${t('thisWeek')}</div></div><div class="stat"><div class="v">${num(month, 1)} h</div><div class="l">${t('thisMonth')}</div></div></div>
    <div class="card plain"><ul class="list">${H.length ? H.slice(0, 60).map(h => `<li class="item clickable" data-h="${h.id}"><div class="grow"><div class="t">${esc(h.activity || t('work'))}</div>
      <div class="s">${fmtDate(h.date)}${h.start ? ` · ${h.start}–${h.end || ''}` : ''}</div></div><b>${num(h.hours, 2)} h</b></li>`).join('') : `<li class="empty">${t('noHours')}</li>`}</ul></div>
    <div class="row"><button class="btn grow" id="hAdd">＋ ${t('addManually')}</button><button class="btn" id="hCsv">CSV</button></div></div>`;
  $('#clock', view).onclick = () => {
    if (S.clockIn) {
      const st = new Date(S.clockIn), en = new Date();
      const hm = x => x.toTimeString().slice(0, 5);
      S.clockIn = null; store.save();
      editHours({ date: today(), start: hm(st), end: hm(en), hours: Math.round((en - st) / 36e5 * 100) / 100, activity: '' });
    } else { S.clockIn = Date.now(); store.save(); toast(t('clockedIn')); rerender(); }
  };
  view.querySelectorAll('[data-h]').forEach(el => el.onclick = () => editHours(store.byId('hours', el.dataset.h)));
  $('#hAdd', view).onclick = () => editHours();
  $('#hCsv', view).onclick = () => download(`work-hours-${today()}.csv`, toCsv(['date', 'start', 'end', 'hours', 'activity', 'notes'], H), 'text/csv');
}
function editHours(h) {
  const x = h || { date: today(), start: '', end: '', hours: '', activity: '', notes: '' };
  openSheet(x.id ? t('editEntry') : t('addHours'), `<form class="form" id="hf">
    ${field(t('activity'), 'activity', x.activity, 'text', `placeholder="${t('activityPh')}"`)}
    <div class="grid3">${field(t('date'), 'date', x.date, 'date', 'required')}${field(t('start'), 'start', x.start, 'time')}${field(t('end'), 'end', x.end, 'time')}</div>
    ${field(t('hours'), 'hours', x.hours, 'number', 'step="0.05" min="0"')}
    ${area(t('notes'), 'notes', x.notes)}
    <div class="sheet-actions">${x.id ? `<button type="button" class="btn danger" id="hDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    const f = $('#hf', s);
    const calc = () => { const a = f.start.value, b = f.end.value; if (a && b) { let m = (+b.slice(0, 2) * 60 + +b.slice(3)) - (+a.slice(0, 2) * 60 + +a.slice(3)); if (m < 0) m += 1440; f.hours.value = Math.round(m / 60 * 100) / 100; } };
    f.start.onchange = calc; f.end.onchange = calc;
    f.onsubmit = e => { e.preventDefault(); const v = formData(f); if (!v.hours) return toast(t('enterHours')); store.upsert('hours', { ...x, ...v, id: x.id || uid() }); closeSheet(); rerender(); };
    $('#hDel', s)?.addEventListener('click', () => { store.remove('hours', x.id); closeSheet(); rerender(); });
  } });
}

// ---------- Spray records ----------
function renderSpray(view) {
  const S = store.d.sprays.slice().sort((a, b) => b.date.localeCompare(a.date));
  view.innerHTML = `<div class="page"><h1>${t('sub_spray')}</h1><div class="small muted" style="margin-bottom:10px">${t('sprayLogHelp')}</div>
    <div class="card plain"><ul class="list">${S.length ? S.map(s => `<li class="item clickable" data-s="${s.id}"><div class="grow"><div class="t">${esc(s.product)}</div>
      <div class="s">${fmtDate(s.date)} · ${esc(store.byId('fields', s.fieldId)?.name || '–')} · ${esc(s.dose || '')} · ${num(s.area, 2)} ha</div></div></li>`).join('') : `<li class="empty">${t('noSprays')}</li>`}</ul></div>
    <div class="row"><button class="btn primary grow" id="sAdd">＋ ${t('addRecord')}</button><button class="btn" id="sCsv">CSV</button></div></div>`;
  view.querySelectorAll('[data-s]').forEach(el => el.onclick = () => editSpray(store.byId('sprays', el.dataset.s)));
  $('#sAdd', view).onclick = () => editSpray();
  $('#sCsv', view).onclick = () => download(`spray-records-${today()}.csv`, toCsv(['date', 'time', 'field', 'crop', 'product', 'dose', 'area', 'target', 'wind', 'operator', 'notes'],
    S.map(s => ({ ...s, field: store.byId('fields', s.fieldId)?.name || '' }))), 'text/csv');
}
function editSpray(s) {
  const d = store.d;
  const x = s || { date: today(), time: '', fieldId: '', crop: '', product: '', dose: '', area: '', target: '', wind: '', operator: d.profile.name, notes: '' };
  openSheet(s ? t('editEntry') : t('addRecord'), `<form class="form" id="sf">
    <div class="grid2">${field(t('date'), 'date', x.date, 'date', 'required')}${field(t('time'), 'time', x.time, 'time')}</div>
    ${select(t('field'), 'fieldId', [['', '–'], ...d.fields.map(f => [f.id, f.name])], x.fieldId)}
    <div class="grid2">${field(t('crop'), 'crop', x.crop)}${field(t('areaHa'), 'area', x.area, 'number', 'step="0.01" min="0"')}</div>
    ${field(t('product'), 'product', x.product, 'text', 'required')}
    <div class="grid2">${field(t('dose'), 'dose', x.dose, 'text', 'placeholder="l/ha"')}${field(t('target'), 'target', x.target)}</div>
    <div class="grid2">${field(t('windMs'), 'wind', x.wind)}${field(t('operator'), 'operator', x.operator)}</div>
    ${area(t('notes'), 'notes', x.notes)}
    <div class="sheet-actions">${s ? `<button type="button" class="btn danger" id="sDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: sh => {
    const f = $('#sf', sh);
    f.fieldId.onchange = () => { const fl = store.byId('fields', f.fieldId.value); if (fl) { if (!f.area.value) f.area.value = fl.areaHa || ''; if (!f.crop.value) f.crop.value = fl.crop || ''; } };
    f.onsubmit = e => { e.preventDefault(); store.upsert('sprays', { ...x, ...formData(f), id: x.id || uid() }); closeSheet(); rerender(); };
    $('#sDel', sh)?.addEventListener('click', () => { store.remove('sprays', x.id); closeSheet(); rerender(); });
  } });
}

// ---------- Notes ----------
function renderNotes(view) {
  const N = store.d.notes.slice().sort((a, b) => b.time - a.time);
  view.innerHTML = `<div class="page"><h1>${t('sub_notes')}</h1>
    <form class="card plain" id="nf"><textarea name="text" placeholder="${t('notePlaceholder')}" style="width:100%;min-height:80px;background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:10px;color:#fff"></textarea>
      <button class="btn primary block" style="margin-top:8px">${t('save')}</button></form>
    ${N.map(n => `<div class="card plain"><div class="row spread"><span class="small muted">${fmtDate(new Date(n.time).toISOString())} ${fmtTime(n.time)}</span><button class="btn sm danger" data-del="${n.id}">✕</button></div>
      <div style="white-space:pre-wrap;margin-top:6px">${esc(n.text)}</div></div>`).join('')}</div>`;
  $('#nf', view).onsubmit = e => { e.preventDefault(); const v = e.target.text.value.trim(); if (!v) return; store.d.notes.push({ id: uid(), time: Date.now(), text: v }); store.save(); rerender(); };
  view.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { store.remove('notes', b.dataset.del); rerender(); });
}

function toCsv(cols, rows) {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [cols.join(';'), ...rows.map(r => cols.map(c => q(r[c])).join(';'))].join('\n');
}

export default {
  id: 'logbook', subs: ['hours', 'spray', 'notes'],
  render(view, sub) { if (sub === 'spray') return renderSpray(view); if (sub === 'notes') return renderNotes(view); renderHours(view); },
};
