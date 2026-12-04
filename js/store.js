// Local data store (localStorage). All user data stays on the device.
const KEY = 'valtra-app-v1';

const defaults = () => ({
  profile: { name: '', birthday: '', gender: '', address: '', lat: null, lon: null, country: 'fi',
    lang: (navigator.language || 'fi').toLowerCase().startsWith('fi') ? 'fi' : 'en' },
  company: { name: '', businessId: '', address: '', email: '', phone: '', iban: '', bic: '', vat: 25.5, dueDays: 14, nextNumber: 1001 },
  fields: [],
  machines: [],
  services: [],
  tasks: [],
  jobs: [
    { id: 'job-bale', name: 'Baling', mode: 'unit', unitLabel: 'pcs', price: 0 },
    { id: 'job-plough', name: 'Ploughing', mode: 'area', unitLabel: 'ha', price: 0 },
    { id: 'job-hour', name: 'Tractor work', mode: 'time', unitLabel: 'h', price: 0 },
  ],
  materials: [
    { id: 'mat-round', name: 'Round bale', unit: 'pcs', price: 0 },
    { id: 'mat-square', name: 'Square bale', unit: 'pcs', price: 0 },
    { id: 'mat-wrap', name: 'Bale wrap film', unit: 'roll', price: 0 },
  ],
  customers: [],
  invoices: [],
  geofences: [],
  geoLog: [],
  places: [],
  prices: [
    { id: 'pr-wheat', name: 'Wheat (feed)', unit: '€/t', history: [] },
    { id: 'pr-barley', name: 'Barley (feed)', unit: '€/t', history: [] },
    { id: 'pr-oats', name: 'Oats', unit: '€/t', history: [] },
    { id: 'pr-rape', name: 'Rapeseed', unit: '€/t', history: [] },
    { id: 'pr-milk', name: 'Milk', unit: 'c/l', history: [] },
    { id: 'pr-diesel', name: 'Diesel (light fuel oil)', unit: '€/l', history: [] },
  ],
  fuel: [],
  sprays: [],
  hours: [],
  notes: [],
  reminders: [],
  routines: {
    morning: [{ id: 'r1', text: 'Check weather & plan the day' }, { id: 'r2', text: 'Daily tractor check (oil, tyres, lights)' }, { id: 'r3', text: 'Animals fed & watered' }],
    evening: [{ id: 'r4', text: 'Log hours and materials' }, { id: 'r5', text: 'Refuel & park machines' }, { id: 'r6', text: 'Plan tomorrow' }],
  },
  routineDone: {},
  courses: {},
  notifications: [],
  partsList: [],
  market: { serverUrl: '', apiKey: '', lastFetch: 0, items: {}, error: null },
  settings: { hiddenTabs: [], mapLayer: 'map', partsUrl: 'https://www.valtra.com', dealerEmail: '', newsTopic: '' },
});

export const isFresh = !localStorage.getItem(KEY);
let data;
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  data = raw ? deepMerge(defaults(), raw) : defaults();
} catch { data = defaults(); }

function deepMerge(base, over) {
  for (const k of Object.keys(over)) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]))
      base[k] = deepMerge(base[k], over[k]);
    else base[k] = over[k];
  }
  return base;
}

const listeners = new Set();
export const store = {
  get d() { return data; },
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn('save failed', e); }
    listeners.forEach(fn => fn());
  },
  onChange(fn) { listeners.add(fn); },
  upsert(coll, obj) {
    const arr = data[coll];
    if (!obj.id) obj.id = uid();
    const i = arr.findIndex(x => x.id === obj.id);
    if (i >= 0) arr[i] = { ...arr[i], ...obj }; else arr.push(obj);
    this.save();
    return obj;
  },
  remove(coll, id) { data[coll] = data[coll].filter(x => x.id !== id); this.save(); },
  byId(coll, id) { return data[coll].find(x => x.id === id); },
  notify(text, kind = 'info') {
    data.notifications.unshift({ id: uid(), time: Date.now(), text, kind, read: false });
    data.notifications = data.notifications.slice(0, 100);
    this.save();
  },
  exportJson() { return JSON.stringify(data, null, 2); },
  importJson(txt) { data = deepMerge(defaults(), JSON.parse(txt)); this.save(); },
  reset() { data = defaults(); this.save(); },
};

/** Is a bottom tab (and its functionality) switched on in the profile? */
export const tabOn = id => !(data.settings.hiddenTabs || []).includes(id);

export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
