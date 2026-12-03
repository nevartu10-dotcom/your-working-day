import { store } from './store.js';
import { t } from './i18n.js';

export function taskHours(task) {
  let ms = Number(task.timerMs) || 0;
  if (task.timerStart) ms += Date.now() - task.timerStart;
  return Number(task.hours) || ms / 36e5;
}

export function taskQty(task, job) {
  if (!job) return 0;
  if (job.mode === 'area') {
    if (task.areaHa !== '' && task.areaHa != null) return Number(task.areaHa) || 0;
    return store.byId('fields', task.fieldId)?.areaHa || 0;
  }
  if (job.mode === 'time') return Math.round(taskHours(task) * 100) / 100;
  return Number(task.qty) || 0;
}

export function taskLines(task) {
  const lines = [];
  const job = store.byId('jobs', task.jobId);
  if (job) {
    const qty = taskQty(task, job);
    const unit = job.mode === 'area' ? 'ha' : job.mode === 'time' ? 'h' : (job.unitLabel || t('pcs'));
    lines.push({ desc: job.name, qty, unit, price: Number(job.price) || 0, total: qty * (Number(job.price) || 0) });
  }
  for (const m of task.materials || []) {
    const mat = store.byId('materials', m.materialId);
    if (!mat || !Number(m.count)) continue;
    lines.push({ desc: mat.name, qty: Number(m.count), unit: mat.unit, price: Number(mat.price) || 0, total: Number(m.count) * (Number(mat.price) || 0) });
  }
  return lines;
}
export const taskTotal = task => taskLines(task).reduce((s, l) => s + l.total, 0);
export function vatSplit(net) { const v = Number(store.d.company.vat) || 0; const vat = net * v / 100; return { net, vat, gross: net + vat, rate: v }; }
