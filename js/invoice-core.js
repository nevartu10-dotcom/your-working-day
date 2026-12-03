import { store, uid } from './store.js';
import { t } from './i18n.js';
import { taskLines, vatSplit } from './calc.js';
import { today, addDays, fmtDate, money, num } from './util.js';

export function createInvoice(customerId, taskIds) {
  const c = store.d.company;
  const tasks = taskIds.map(id => store.byId('tasks', id)).filter(Boolean);
  const lines = [];
  for (const task of tasks) for (const l of taskLines(task)) lines.push({ ...l, desc: `${l.desc} – ${task.title} (${fmtDate(task.date)})` });
  const net = lines.reduce((s, l) => s + l.total, 0);
  const inv = {
    id: uid(), number: String(c.nextNumber || 1001), customerId, taskIds, date: today(), due: addDays(today(), Number(store.byId('customers', customerId)?.terms) || Number(c.dueDays) || 14),
    lines, ...vatSplit(net), status: 'open', reference: refNumber(String(c.nextNumber || 1001)),
  };
  c.nextNumber = (Number(c.nextNumber) || 1001) + 1;
  store.d.invoices.unshift(inv);
  tasks.forEach(tk => (tk.invoiceId = inv.id));
  store.save();
  return inv;
}

// Finnish national reference number (viitenumero) with 7-3-1 check digit
export function refNumber(base) {
  const digits = String(base).replace(/\D/g, '') || '1';
  const w = [7, 3, 1]; let sum = 0;
  [...digits].reverse().forEach((d, i) => (sum += Number(d) * w[i % 3]));
  return digits + ((10 - (sum % 10)) % 10);
}

export function invoiceText(inv) {
  const c = store.d.company, cu = store.byId('customers', inv.customerId) || {};
  const L = [];
  L.push(`${t('invoice')} ${inv.number}`);
  L.push(`${t('invoiceDate')}: ${fmtDate(inv.date)}   ${t('dueDate')}: ${fmtDate(inv.due)}`);
  L.push('');
  L.push(`${t('billTo')}: ${cu.name || ''}`);
  if (cu.address) L.push(cu.address);
  if (cu.businessId) L.push(`${t('businessId')}: ${cu.businessId}`);
  L.push('');
  for (const l of inv.lines) L.push(`${l.desc}: ${num(l.qty, 2)} ${l.unit} × ${money(l.price)} = ${money(l.total)}`);
  L.push('');
  L.push(`${t('net')}: ${money(inv.net)}`);
  L.push(`${t('vat')} ${num(inv.rate, 1)} %: ${money(inv.vat)}`);
  L.push(`${t('total')}: ${money(inv.gross)}`);
  L.push('');
  L.push(`${t('payTo')}: ${c.name || ''}`);
  if (c.iban) L.push(`IBAN: ${c.iban}${c.bic ? '  BIC: ' + c.bic : ''}`);
  L.push(`${t('reference')}: ${inv.reference}`);
  if (c.businessId) L.push(`${t('businessId')}: ${c.businessId}`);
  if (c.address) L.push(c.address);
  if (c.phone || c.email) L.push([c.phone, c.email].filter(Boolean).join('  '));
  return L.join('\n');
}

export function mailtoInvoice(inv) {
  const cu = store.byId('customers', inv.customerId) || {};
  const subj = `${t('invoice')} ${inv.number} – ${store.d.company.name || 'Valtra App'}`;
  return `mailto:${encodeURIComponent(cu.email || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(invoiceText(inv))}`;
}
