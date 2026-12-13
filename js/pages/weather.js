import { store } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, num, fmtDate, fmtTime, fmtDay, lastKnown, getPosition } from '../util.js';
import { makeMap, pin, drawFields, homeCenter } from '../map.js';
import { getWeather, wmo, reverseGeocode } from '../services.js';

let loc = null; // [lat, lng]

function windDir(deg) { const d = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; return d[Math.round(deg / 45) % 8]; }

async function render(view, sub) {
  if (!loc) loc = store.d.settings.wxLoc || lastKnown() || (store.d.profile.lat != null ? [store.d.profile.lat, store.d.profile.lon] : null);
  view.innerHTML = `<div style="position:relative;height:34vh;min-height:200px;border-bottom:2px solid var(--red)"><div class="map" id="wmap"></div>
    <div class="map-tools"><button class="btn sm" id="wMe">◎ ${t('myLocation')}</button></div>
    <div class="map-banner small" style="padding:6px 10px;bottom:8px">${t('tapMapWeather')}</div></div>
    <div class="page" id="wbody"><div class="muted">${loc ? t('loading') : t('selectLocation')}</div></div>`;
  const map = makeMap($('#wmap', view), { center: loc || homeCenter(), zoom: loc ? 10 : 5 });
  let marker = null;
  const setLoc = ll => {
    loc = ll; store.d.settings.wxLoc = ll; store.save();
    if (map) { if (marker) marker.setLatLng(ll); else marker = pin(ll, 'red', '☁').addTo(map); }
    load(view, sub);
  };
  if (map) {
    drawFields(map);
    if (loc) marker = pin(loc, 'red', '☁').addTo(map);
    map.on('click', e => setLoc([e.latlng.lat, e.latlng.lng]));
  }
  $('#wMe', view).onclick = async () => { try { const p = await getPosition(); setLoc(p); map?.setView(p, 10); } catch { } };
  if (loc) load(view, sub);
}

async function load(view, sub) {
  const body = $('#wbody', view);
  body.innerHTML = `<div class="muted">${t('loading')}</div>`;
  try {
    const [w, place] = await Promise.all([getWeather(loc[0], loc[1]), reverseGeocode(loc[0], loc[1])]);
    if (!body.isConnected) return;
    const head = `<div class="row spread" style="margin-bottom:8px"><h1 style="margin:0">${esc(place || `${loc[0].toFixed(3)}, ${loc[1].toFixed(3)}`)}</h1>
      ${w.stale ? `<span class="chip">${t('offlineData')}</span>` : ''}</div>`;
    if (sub === 'forecast') body.innerHTML = head + forecast(w);
    else if (sub === 'spray') body.innerHTML = head + spray(w);
    else body.innerHTML = head + now(w);
  } catch { if (body.isConnected) body.innerHTML = `<div class="card plain">${t('weatherFailed')}</div>`; }
}

function now(w) {
  const c = w.current, [ic, key] = wmo(c.weather_code), td = w.days[0];
  const maxPast = Math.max(1, ...w.pastDays.map(p => p.mm));
  return `<div class="card" data-help="wxNow"><div class="row"><div style="font-size:54px">${ic}</div><div class="grow"><div class="big">${Math.round(c.temperature_2m)}°C</div>
      <div class="muted small">${t('wx_' + key)} · ${t('feels')} ${Math.round(c.apparent_temperature)}°</div></div>
      <div class="small" style="text-align:right">↑ ${Math.round(td.max)}°<br>↓ ${Math.round(td.min)}°</div></div>
    <div class="grid3" style="margin-top:12px">
      <div class="stat"><div class="v">${num(c.wind_speed_10m, 1)}</div><div class="l">m/s ${windDir(c.wind_direction_10m)}</div></div>
      <div class="stat"><div class="v">${num(c.wind_gusts_10m, 1)}</div><div class="l">${t('gusts')} m/s</div></div>
      <div class="stat"><div class="v">${Math.round(c.relative_humidity_2m)} %</div><div class="l">${t('humidity')}</div></div></div>
    <div class="small muted" style="margin-top:8px">🌅 ${fmtTime(td.sunrise)} · 🌇 ${fmtTime(td.sunset)}</div></div>

  <div class="card"><h2 data-help="wxRain">🌧 ${t('rainLast3')}</h2><div class="big" style="margin:10px 0 6px">${num(w.past72, 1)} mm</div>
    ${w.pastDays.map(p => `<div class="row small" style="margin:6px 0"><span style="width:70px">${fmtDay(p.date)}</span><div class="bar grow"><i style="width:${p.mm / maxPast * 100}%"></i></div><span style="width:60px;text-align:right">${num(p.mm, 1)} mm</span></div>`).join('')}</div>

  <div class="card"><h2 data-help="wxNext">☔ ${t('nextRain')}</h2>
    ${w.firstRain ? `<div class="big" style="margin:10px 0 6px;font-size:24px">${fmtDate(new Date(w.firstRain.time).toISOString(), { weekday: 'long', day: 'numeric', month: 'numeric' })} ${fmtTime(w.firstRain.time)}</div>
      <div class="small muted">${t('firstHour')} ${num(w.firstRain.mm, 1)} mm · ${t('spellTotal')} ${num(w.firstRain.spellMm, 1)} mm${w.firstRain.prob != null ? ` · ${t('probability')} ${w.firstRain.prob} %` : ''}</div>`
      : `<div style="margin-top:10px;font-size:18px">✅ ${t('noRain3d')}</div>`}</div>`;
}

function forecast(w) {
  return `<div class="card"><h2 data-help="wx7">${t('sevenDays')}</h2><ul class="list" style="margin-top:6px">${w.days.map(d => {
    const [ic, key] = wmo(d.code);
    return `<li class="item"><div style="width:64px">${fmtDay(d.date)}</div><div style="font-size:24px">${ic}</div><div class="grow small muted">${t('wx_' + key)}<br>💨 ${num(d.wind, 0)} m/s</div>
      <div style="text-align:right"><b>${Math.round(d.max)}°</b> / ${Math.round(d.min)}°<div class="small muted">${num(d.mm, 1)} mm${d.prob != null ? ' · ' + d.prob + ' %' : ''}</div></div></li>`;
  }).join('')}</ul></div>
  <div class="card"><h2 data-help="wx24">${t('next24h')}</h2><div style="overflow-x:auto"><div class="row" style="gap:6px;margin-top:10px;width:max-content">${w.hours.slice(0, 24).map(h => `
    <div class="stat" style="text-align:center;min-width:58px"><div class="small muted">${fmtTime(h.time)}</div><div style="font-size:20px">${wmo(h.code)[0]}</div>
    <div><b>${Math.round(h.temp)}°</b></div><div class="small muted">${num(h.mm, 1)} mm</div><div class="small muted">${num(h.wind, 0)} m/s</div></div>`).join('')}</div></div></div>`;
}

function spray(w) {
  const label = { good: t('sprayGood'), ok: t('sprayOk'), bad: t('sprayBad') };
  const col = { good: '#fff', ok: '#8a8a8a', bad: 'var(--red)' };
  const good = w.hours.filter(h => h.spray === 'good');
  return `<div class="card"><h2 data-help="wxSpray">🧪 ${t('sprayWindow')}</h2><div class="small muted" style="margin:8px 0">${t('sprayHelp')}</div>
    <div><b>${good.length ? `${t('nextGood')}: ${fmtDay(new Date(good[0].time).toISOString())} ${fmtTime(good[0].time)}` : t('noGoodWindow')}</b></div></div>
    <div class="card plain"><ul class="list">${w.hours.map(h => `<li class="item"><div style="width:90px" class="small">${fmtDay(new Date(h.time).toISOString())}<br><b>${fmtTime(h.time)}</b></div>
      <div class="grow small muted">${Math.round(h.temp)}° · 💨 ${num(h.wind, 1)} m/s · 💧 ${Math.round(h.rh)} % · ${num(h.mm, 1)} mm</div>
      <span class="chip" style="border-color:${col[h.spray]};color:${col[h.spray]}">${label[h.spray]}</span></li>`).join('')}</ul></div>
    <div class="small muted">${t('sprayDisclaimer')}</div>`;
}

export default { id: 'weather', subs: ['now', 'forecast', 'spray'], render };
