// Background-ish engines while the app is open: geofence watcher, reminders & service-due checks.
import { store, uid, tabOn } from './store.js';
import { t } from './i18n.js';
import { $, esc, distance, pointInPolygon, setLastKnown, fmtTime, today, daysBetween } from './util.js';

let watchId = null;
const inside = {}; // fenceId -> boolean
export const geoState = { pos: null, accuracy: null, running: false, listeners: new Set() };

export function insideFence(f, p) {
  if (f.shape === 'circle') return distance(p, f.center) <= f.radius;
  return f.polygon?.length >= 3 && pointInPolygon(p, f.polygon);
}

export function startGeoWatch() {
  const needed = tabOn('geofence') && store.d.geofences.some(f => f.active);
  if (!needed) { stopGeoWatch(); return; }
  if (watchId != null || !navigator.geolocation) return;
  geoState.running = true;
  watchId = navigator.geolocation.watchPosition(onPos, err => console.warn('geo', err.message),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
export function stopGeoWatch() {
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  watchId = null; geoState.running = false;
}

function onPos(p) {
  const pos = [p.coords.latitude, p.coords.longitude];
  geoState.pos = pos; geoState.accuracy = p.coords.accuracy; setLastKnown(pos);
  geoState.listeners.forEach(fn => fn(pos));
  for (const f of store.d.geofences) {
    if (!f.active) continue;
    const now = insideFence(f, pos);
    const before = inside[f.id];
    inside[f.id] = now;
    if (before === undefined) continue; // first fix: just record state
    if (now && !before && f.onEnter) trigger(f, 'enter');
    if (!now && before && f.onExit) trigger(f, 'exit');
  }
}

export function trigger(f, kind) {
  const msg = `${kind === 'enter' ? t('geoEntered') : t('geoExited')}: ${f.name}`;
  store.d.geoLog.unshift({ id: uid(), fenceId: f.id, name: f.name, kind, time: Date.now() });
  store.d.geoLog = store.d.geoLog.slice(0, 200);
  store.notify(msg, 'geofence');
  showAlarm(t('geofenceAlarm'), msg);
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    navigator.serviceWorker?.ready.then(r => r.showNotification('Valtra', { body: msg, icon: 'icons/valtra-icon-192.png', tag: 'geo-' + f.id, vibrate: [400, 200, 400] }))
      .catch(() => new Notification('Valtra', { body: msg }));
  }
}

let audioCtx;
function beep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < 3; i++) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      const s = audioCtx.currentTime + i * 0.45;
      g.gain.setValueAtTime(0.25, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.35);
      o.start(s); o.stop(s + 0.36);
    }
  } catch {}
}

export function showAlarm(title, text) {
  const el = $('#alarm');
  el.innerHTML = `<div class="alarm-box"><div style="font-size:44px">🚨</div><h2>${esc(title)}</h2>
    <div class="big">${esc(text)}</div><div class="muted">${fmtTime(Date.now())}</div>
    <button class="btn primary block" style="margin-top:18px" id="alarmOk">${t('dismiss')}</button></div>`;
  el.hidden = false;
  navigator.vibrate?.([500, 200, 500, 200, 500]);
  beep();
  $('#alarmOk').onclick = () => { el.hidden = true; };
}

// ---- Reminders & service due (checked every minute) ----
export function serviceStatus(s) {
  const m = store.byId('machines', s.machineId);
  let hoursLeft = null, daysLeft = null;
  if (s.intervalHours && m) hoursLeft = (Number(s.lastHours) || 0) + Number(s.intervalHours) - (Number(m.hours) || 0);
  if (s.intervalDays && s.lastDate) daysLeft = daysBetween(today(), s.lastDate) + Number(s.intervalDays);
  const due = (hoursLeft != null && hoursLeft <= 0) || (daysLeft != null && daysLeft <= 0);
  const soon = !due && ((hoursLeft != null && hoursLeft <= 25) || (daysLeft != null && daysLeft <= 14));
  return { hoursLeft, daysLeft, due, soon, machine: m };
}

export function checkReminders() {
  const d = store.d; let changed = false;
  const now = Date.now();
  for (const r of d.reminders) {
    if (!r.done && !r.notified && r.datetime && new Date(r.datetime).getTime() <= now) {
      r.notified = true; changed = true;
      store.notify(`⏰ ${r.title}`, 'reminder');
      showAlarm(t('reminder'), r.title);
    }
  }
  const key = today();
  for (const s of tabOn('fleet') ? d.services : []) {
    const st = serviceStatus(s);
    if ((st.due || st.soon) && s.notifiedOn !== key) {
      s.notifiedOn = key; changed = true;
      store.notify(`🔧 ${st.due ? t('serviceDue') : t('serviceSoon')}: ${s.title} – ${st.machine?.name || ''}`, 'service');
    }
  }
  if (changed) store.save();
}
