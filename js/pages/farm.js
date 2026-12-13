import { store, uid, tabOn } from '../store.js';
import { t, lang } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, area, select, formData, toast, num, navUrl, getPosition, confirmSheet, polygonAreaHa, centroid,
  distance, bearing, fmtDist, fmtDate, fmtDateTime, today, lastKnown, setLastKnown } from '../util.js';
import { makeMap, pin, drawFields, fitAll, pickPoint, drawPolygon, showMe } from '../map.js';
import { COURSES } from '../training-data.js';
import { go, rerender } from '../app.js';

const L_ = x => x[lang() === 'fi' ? 1 : 0];
const mIcon = m => (m.type === 'tractor' ? '🚜' : '⚙️');

// ---------- Map ----------
function renderMap(view, opts) {
  view.classList.add('map-mode');
  view.innerHTML = `<div class="map-wrap"><div class="map" id="fmap"></div>
    <div class="map-tools">
      <button class="btn sm" id="fDraw">✏ ${t('drawField')}</button>
      <button class="btn sm" id="fImpl">⚙ ${t('setImplementLoc')}</button>
      ${tabOn('geofence') ? `<button class="btn sm" id="fFence">📍 ${t('tab_geofence')}</button>` : ''}
      <button class="btn sm" id="fMe">◎</button>
    </div><div class="map-banner" id="fBanner" hidden></div></div>`;
  const map = makeMap($('#fmap', view));
  if (!map) return;
  const banner = $('#fBanner', view);
  drawFields(map, f => editField(f));
  const pts = store.d.fields.flatMap(f => f.polygon || []);
  for (const m of store.d.machines) {
    if (m.lat == null) continue;
    pts.push([m.lat, m.lng]);
    const mk = pin([m.lat, m.lng], m.type === 'tractor' ? 'red' : 'black', mIcon(m)).addTo(map);
    mk.bindPopup(`<b>${esc(m.name)}</b><br><span class="muted small">${t('locationSet')} ${m.locTime ? fmtDateTime(m.locTime) : ''}</span>
      <div class="row" style="margin-top:8px"><a class="btn sm primary" target="_blank" rel="noopener" href="${navUrl(m.lat, m.lng)}">${t('navigate')}</a><button class="btn sm" data-e="${m.id}">${t('edit')}</button></div>`);
    mk.on('popupopen', e => e.popup.getElement().querySelector('[data-e]').onclick = () => editMachine(m));
  }
  for (const pl of store.d.places) {
    pts.push([pl.lat, pl.lng]);
    pin([pl.lat, pl.lng], 'grey', '★', `<b>${esc(pl.name)}</b>`).addTo(map);
  }
  if (pts.length && !opts) fitAll(map, pts);

  const startDraw = (fieldObj) => drawPolygon(map, banner, poly => {
    const f = fieldObj || { id: uid(), name: `${t('field')} ${store.d.fields.length + 1}` };
    f.polygon = poly; f.areaHa = Math.round(polygonAreaHa(poly) * 100) / 100;
    store.upsert('fields', f); toast(`${t('saved')} – ${num(f.areaHa, 2)} ha`); rerender();
    setTimeout(() => editField(store.byId('fields', f.id)), 50);
  });
  $('#fDraw', view).onclick = () => startDraw();
  $('#fFence', view)?.addEventListener('click', () => go('geofence', 'map'));
  $('#fMe', view).onclick = () => showMe(map, true);
  $('#fImpl', view).onclick = () => {
    const impl = store.d.machines;
    if (!impl.length) return toast(t('addMachineFirst'));
    openSheet(t('setImplementLoc'), `<ul class="list">${impl.map(m => `<li class="item clickable" data-m="${m.id}"><div style="font-size:22px">${mIcon(m)}</div><div class="grow"><div class="t">${esc(m.name)}</div>
      <div class="s">${m.lat != null ? t('locationSet') : t('noLocation')}</div></div><span>›</span></li>`).join('')}</ul>`,
    { onMount: s => s.querySelectorAll('[data-m]').forEach(li => li.onclick = () => { closeSheet(); setMachineLoc(map, banner, store.byId('machines', li.dataset.m)); }) });
  };
  if (opts?.drawField) startDraw(store.byId('fields', opts.drawField));
  if (opts?.locFor) setMachineLoc(map, banner, store.byId('machines', opts.locFor));
  if (opts?.focus) map.setView(opts.focus, 16);
}

function setMachineLoc(map, banner, m) {
  if (m.lat != null) map.setView([m.lat, m.lng], 16);
  pickPoint(map, banner, ll => { m.lat = ll[0]; m.lng = ll[1]; m.locTime = Date.now(); store.save(); toast(`${t('locationSaved')}: ${m.name}`); rerender(); });
}

// ---------- Fields ----------
function renderFields(view) {
  const F = store.d.fields;
  const total = F.reduce((s, f) => s + (Number(f.areaHa) || 0), 0);
  view.innerHTML = `<div class="page"><div class="row spread"><h1>${t('sub_fields')}</h1><span class="chip">${F.length} · ${num(total, 1)} ha</span></div>
    <div class="card plain"><ul class="list">${F.length ? F.map(f => `<li class="item clickable" data-f="${f.id}"><div class="grow"><div class="t">${esc(f.name)}</div>
      <div class="s">${esc(f.crop || '–')}${f.code ? ' · ' + esc(f.code) : ''}${f.polygon?.length ? '' : ' · ' + t('notDrawn')}</div></div><div>${num(f.areaHa, 2)} ha</div></li>`).join('')
      : `<li class="empty">${t('noFields')}</li>`}</ul></div>
    <button class="fab" id="fAdd">+</button></div>`;
  view.querySelectorAll('[data-f]').forEach(li => li.onclick = () => editField(store.byId('fields', li.dataset.f)));
  $('#fAdd', view).onclick = () => editField();
}

function editField(f) {
  const x = f || { name: '', crop: '', areaHa: '', code: '', notes: '' };
  openSheet(f ? t('editField') : t('newField'), `<form class="form" id="ff">
    ${field(t('name'), 'name', x.name, 'text', 'required')}
    <div class="grid2">${field(t('crop'), 'crop', x.crop)}${field(t('fieldCode'), 'code', x.code, 'text', `placeholder="${t('fieldCodePh')}"`)}</div>
    ${field(t('areaHa'), 'areaHa', x.areaHa, 'number', 'step="0.01" min="0"')}
    ${x.polygon?.length ? `<div class="small muted">${t('drawnArea')}: ${num(polygonAreaHa(x.polygon), 2)} ha</div>` : ''}
    ${area(t('notes'), 'notes', x.notes)}
    <div class="sheet-actions">
      ${f ? `<button type="button" class="btn danger" id="ffDel">${t('delete')}</button>` : ''}
      <button type="button" class="btn" id="ffDraw">✏ ${x.polygon?.length ? t('redraw') : t('drawOnMap')}</button>
      ${x.polygon?.length ? `<button type="button" class="btn" id="ffNav">${t('navigate')}</button>` : ''}
      <button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    const save = () => { const v = formData($('#ff', s)); return store.upsert('fields', { ...(f || { id: uid() }), ...v }); };
    $('#ff', s).onsubmit = e => { e.preventDefault(); save(); closeSheet(); rerender(); };
    $('#ffDraw', s).onclick = () => { if (!$('#ff', s).reportValidity()) return; const saved = save(); closeSheet(); go('farm', 'map', { drawField: saved.id }); };
    $('#ffNav', s)?.addEventListener('click', () => { const c = centroid(x.polygon); window.open(navUrl(c[0], c[1]), '_blank'); });
    $('#ffDel', s)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => { store.remove('fields', f.id); rerender(); }));
  } });
}

// ---------- Machines ----------
function renderMachines(view, type) {
  const M = store.d.machines.filter(m => m.type === type);
  view.innerHTML = `<div class="page"><h1>${type === 'tractor' ? t('sub_tractors') : t('sub_implements')}</h1>
    ${M.length ? M.map(m => `<div class="card clickable" data-m="${m.id}"><div class="row"><div style="font-size:30px">${mIcon(m)}</div><div class="grow">
      <h3>${esc(m.name)}</h3><div class="small muted">${esc([m.make, m.model, m.year].filter(Boolean).join(' '))}${m.reg ? ' · ' + esc(m.reg) : ''}</div>
      <div class="small muted">${type === 'tractor' ? `${num(m.hours, 0)} h` : (m.width ? `${num(m.width, 1)} m` : '')}${m.lat != null ? ' · 📍 ' + t('locationSet') : ''}</div></div><span>›</span></div></div>`).join('')
      : `<div class="card plain empty">${type === 'tractor' ? t('noTractors') : t('noImplements')}</div>`}
    <button class="fab" id="mAdd">+</button></div>`;
  view.querySelectorAll('[data-m]').forEach(c => c.onclick = () => editMachine(store.byId('machines', c.dataset.m)));
  $('#mAdd', view).onclick = () => editMachine({ type });
}

export function editMachine(m) {
  const isNew = !m.id;
  const x = { name: '', make: type0(m.type), model: '', year: '', reg: '', serial: '', hours: '', width: '', notes: '', ...m };
  function type0(tp) { return tp === 'tractor' ? 'Valtra' : ''; }
  const tr = x.type === 'tractor';
  openSheet(isNew ? (tr ? t('newTractor') : t('newImplement')) : x.name, `<form class="form" id="mf">
    ${field(t('name'), 'name', x.name, 'text', `required placeholder="${tr ? 'Valtra T235' : t('implementPh')}"`)}
    <div class="grid2">${field(t('make'), 'make', x.make)}${field(t('model'), 'model', x.model)}</div>
    <div class="grid2">${field(t('year'), 'year', x.year, 'number')}${field(tr ? t('regNumber') : t('serial'), tr ? 'reg' : 'serial', tr ? x.reg : x.serial)}</div>
    ${tr ? `<div class="grid2">${field(t('engineHours'), 'hours', x.hours, 'number', 'step="1" min="0"')}${field(t('serial'), 'serial', x.serial)}</div>`
      : field(t('workingWidth'), 'width', x.width, 'number', 'step="0.1" min="0"')}
    ${area(t('notes'), 'notes', x.notes)}
    <div class="field"><label>${t('location')}</label><div class="row wrap"><span class="small muted grow">${x.lat != null ? `📍 ${x.lat.toFixed(5)}, ${x.lng.toFixed(5)}${x.locTime ? ' · ' + fmtDateTime(x.locTime) : ''}` : t('noLocation')}</span>
      <button type="button" class="btn sm" id="mfPick">${t('pickOnMap')}</button><button type="button" class="btn sm" id="mfHere">${t('useMyLocation')}</button>
      ${x.lat != null ? `<a class="btn sm" target="_blank" rel="noopener" href="${navUrl(x.lat, x.lng)}">${t('navigate')}</a>` : ''}</div></div>
    ${isNew || !tabOn('fleet') ? '' : `<div class="row wrap"><button type="button" class="btn sm" id="mfSvc">🔧 ${t('serviceReminders')}</button><button type="button" class="btn sm" id="mfParts">🛒 ${t('spareParts')}</button></div>`}
    <div class="sheet-actions">${isNew ? '' : `<button type="button" class="btn danger" id="mfDel">${t('delete')}</button>`}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    const save = () => { const v = formData($('#mf', s)); return store.upsert('machines', { ...x, ...v, id: x.id || uid() }); };
    $('#mf', s).onsubmit = e => { e.preventDefault(); save(); closeSheet(); toast(t('saved')); rerender(); };
    $('#mfPick', s).onclick = () => { if (!$('#mf', s).reportValidity()) return; const sv = save(); closeSheet(); go('farm', 'map', { locFor: sv.id }); };
    $('#mfHere', s).onclick = async () => {
      if (!$('#mf', s).reportValidity()) return;
      try { const p = await getPosition(); const sv = save(); sv.lat = p[0]; sv.lng = p[1]; sv.locTime = Date.now(); store.upsert('machines', sv); closeSheet(); toast(t('locationSaved')); rerender(); }
      catch { toast(t('noGps')); }
    };
    $('#mfSvc', s)?.addEventListener('click', () => { closeSheet(); go('fleet', 'service'); });
    $('#mfParts', s)?.addEventListener('click', () => { closeSheet(); go('fleet', 'parts', { machineId: x.id }); });
    $('#mfDel', s)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => {
      store.remove('machines', x.id); store.d.services = store.d.services.filter(sv => sv.machineId !== x.id); store.save(); rerender();
    }));
  } });
}

// ---------- Find my implement ----------
let heading = null;
function renderFind(view) {
  const M = store.d.machines.filter(m => m.lat != null);
  let sel = M.find(m => m.type === 'implement') || M[0];
  view.innerHTML = `<div class="page"><h1>${t('sub_find')}</h1>
    ${!M.length ? `<div class="card plain empty">${t('noLocatedMachines')}<div style="margin-top:12px"><button class="btn primary" id="toMap">${t('setImplementLoc')}</button></div></div>` : `
    <div class="field"><label>${t('machine')}</label><select id="fsel">${M.map(m => `<option value="${m.id}" ${m === sel ? 'selected' : ''}>${mIcon(m)} ${esc(m.name)}</option>`).join('')}</select></div>
    <div class="card" style="text-align:center;margin-top:12px"><div class="compass" data-help="compass"><span class="n">N</span><div class="arrow" id="arrow"></div></div>
      <div class="big" id="dist">–</div><div class="small muted" id="dinfo">${t('waitingGps')}</div></div>
    <div class="grid2"><a class="btn primary block" id="navBtn" target="_blank" rel="noopener">🧭 ${t('navigateMaps')}</a><button class="btn block" id="showMap">🗺 ${t('showOnMap')}</button></div>
    ${typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission ? `<button class="btn block" style="margin-top:10px" id="cmp">🧭 ${t('enableCompass')}</button>` : ''}
    <div class="small muted" style="margin-top:10px">${t('findHelp')}</div>`}</div>`;
  if (!M.length) { $('#toMap', view).onclick = () => go('farm', 'map'); return; }
  const upd = () => {
    $('#navBtn', view).href = navUrl(sel.lat, sel.lng);
    const me = lastKnown();
    if (!me) return;
    const dst = distance(me, [sel.lat, sel.lng]), br = bearing(me, [sel.lat, sel.lng]);
    $('#dist', view).textContent = fmtDist(dst);
    $('#dinfo', view).textContent = `${t('bearing')} ${Math.round(br)}° ${heading != null ? '' : '· ' + t('northUp')}`;
    $('#arrow', view).style.transform = `rotate(${br - (heading || 0)}deg)`;
  };
  $('#fsel', view).onchange = e => { sel = store.byId('machines', e.target.value); upd(); };
  $('#showMap', view).onclick = () => go('farm', 'map', { focus: [sel.lat, sel.lng] });
  upd();
  const wid = navigator.geolocation?.watchPosition(p => { setLastKnown([p.coords.latitude, p.coords.longitude]); upd(); }, () => {}, { enableHighAccuracy: true });
  const onOri = e => {
    const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (h != null) { heading = h; upd(); }
  };
  $('#cmp', view)?.addEventListener('click', async () => { try { await DeviceOrientationEvent.requestPermission(); } catch {} });
  window.addEventListener('deviceorientationabsolute', onOri);
  window.addEventListener('deviceorientation', onOri);
  return () => { if (wid != null) navigator.geolocation.clearWatch(wid); window.removeEventListener('deviceorientationabsolute', onOri); window.removeEventListener('deviceorientation', onOri); };
}

// ---------- Training ----------
function renderTraining(view) {
  const prog = store.d.courses;
  const certs = COURSES.filter(c => prog[c.id]?.certifiedAt);
  view.innerHTML = `<div class="page"><h1>${t('sub_training')}</h1>
    <div class="small muted" style="margin-bottom:10px">${t('trainingHelp')}</div>
    ${COURSES.map(c => {
      const p = prog[c.id] || {}; const done = (p.lessons || []).length;
      return `<div class="card clickable" data-c="${c.id}"><div class="row"><div style="font-size:30px">${c.icon}</div><div class="grow">
        <h3>${esc(L_(c.title))}</h3><div class="small muted">${c.lessons.length} ${t('lessons')} · ~${c.minutes} min</div>
        <div class="bar ${p.certifiedAt ? 'ok' : ''}" style="margin-top:8px"><i style="width:${p.certifiedAt ? 100 : Math.round(done / (c.lessons.length + 1) * 100)}%"></i></div></div>
        ${p.certifiedAt ? '<span class="chip white">🏅</span>' : ''}</div></div>`;
    }).join('')}
    <h2 data-help="certs" style="margin:18px 0 8px">${t('myCertificates')}</h2>
    <div class="card plain">${certs.length ? `<ul class="list">${certs.map(c => `<li class="item clickable" data-cert="${c.id}"><div>🏅</div><div class="grow"><div class="t">${esc(L_(c.title))}</div><div class="s">${fmtDate(prog[c.id].certifiedAt)}</div></div><span>›</span></li>`).join('')}</ul>` : `<div class="empty">${t('noCertificates')}</div>`}</div>
  </div>`;
  view.querySelectorAll('[data-c]').forEach(el => el.onclick = () => openCourse(COURSES.find(c => c.id === el.dataset.c)));
  view.querySelectorAll('[data-cert]').forEach(el => el.onclick = () => showCert(COURSES.find(c => c.id === el.dataset.cert)));
}

function openCourse(c, step = 0) {
  const p = (store.d.courses[c.id] ||= { lessons: [] });
  if (step < c.lessons.length) {
    const [title, text] = c.lessons[step];
    if (!p.lessons.includes(step)) { p.lessons.push(step); store.save(); }
    openSheet(L_(c.title), `<div class="small muted">${t('lesson')} ${step + 1}/${c.lessons.length}</div><h3 style="margin-top:6px">${esc(L_(title))}</h3>
      <div class="redline"></div><p style="line-height:1.55">${esc(L_(text))}</p>
      <div class="sheet-actions">${step ? `<button class="btn" id="prev">‹ ${t('previous')}</button>` : ''}<button class="btn primary" id="next">${step + 1 < c.lessons.length ? t('next') + ' ›' : t('startQuiz') + ' ›'}</button></div>`,
    { onMount: s => { $('#next', s).onclick = () => openCourse(c, step + 1); $('#prev', s)?.addEventListener('click', () => openCourse(c, step - 1)); } });
    return;
  }
  // quiz
  openSheet(`${t('quiz')} – ${L_(c.title)}`, `<form class="form" id="qz">${c.quiz.map(([q, opts], i) => `<div class="card plain"><div class="t" style="margin-bottom:8px">${i + 1}. ${esc(L_(q))}</div>
    ${opts.map((o, k) => `<label class="inline-check" style="margin:6px 0"><input type="radio" name="q${i}" value="${k}" required> ${esc(L_(o))}</label>`).join('')}</div>`).join('')}
    <div class="sheet-actions"><button class="btn primary">${t('submit')}</button></div></form>`,
  { onMount: s => $('#qz', s).onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const score = c.quiz.filter(([, , ans], i) => Number(fd.get('q' + i)) === ans).length;
    if (score === c.quiz.length) {
      p.certifiedAt = today(); p.certId = 'VA-' + c.id.toUpperCase().slice(0, 4) + '-' + Date.now().toString(36).toUpperCase();
      store.save(); store.notify(`🏅 ${t('certEarned')}: ${L_(c.title)}`, 'training'); rerender(); showCert(c);
    } else {
      openSheet(t('quiz'), `<p>${t('score')}: <b>${score}/${c.quiz.length}</b></p><p class="muted">${t('quizRetry')}</p>
        <div class="sheet-actions"><button class="btn" id="rv">${t('reviewLessons')}</button><button class="btn primary" id="rt">${t('tryAgain')}</button></div>`,
      { onMount: s2 => { $('#rv', s2).onclick = () => openCourse(c, 0); $('#rt', s2).onclick = () => openCourse(c, c.lessons.length); } });
    }
  } });
}

function showCert(c) {
  const p = store.d.courses[c.id];
  openSheet(t('certificate'), `<div class="cert"><div style="font-size:40px">🏅</div><h2>${t('certificate')}</h2>
    <div style="margin:14px 0 4px">${t('certifies')}</div><div style="font-size:22px;font-weight:800">${esc(store.d.profile.name || '—')}</div>
    <div style="margin:10px 0 4px">${t('hasCompleted')}</div><div style="font-size:18px;font-weight:700">${esc(L_(c.title))}</div>
    <div style="margin-top:14px;font-size:12px">${fmtDate(p.certifiedAt)} · ID ${esc(p.certId || '')}</div>
    <div style="margin-top:6px;font-size:11px;color:#666">Valtra – Your Working Day</div></div>
    <div class="sheet-actions"><button class="btn" data-close>${t('close')}</button><button class="btn primary" id="pr">🖨 ${t('print')}</button></div>`,
  { onMount: s => $('#pr', s).onclick = () => window.print() });
}

export default {
  id: 'farm', subs: ['map', 'fields', 'tractors', 'implements', 'find', 'training'],
  render(view, sub, opts) {
    if (sub === 'fields') return renderFields(view);
    if (sub === 'tractors') return renderMachines(view, 'tractor');
    if (sub === 'implements') return renderMachines(view, 'implement');
    if (sub === 'find') return renderFind(view);
    if (sub === 'training') return renderTraining(view);
    return renderMap(view, opts);
  },
};
