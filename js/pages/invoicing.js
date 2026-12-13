import { store, uid } from '../store.js';
import { t } from '../i18n.js';
import { $, esc, openSheet, closeSheet, field, area, select, formData, toast, money, num, fmtDate, confirmSheet, today } from '../util.js';
import { taskTotal, taskLines } from '../calc.js';
import { createInvoice, mailtoInvoice, invoiceText } from '../invoice-core.js';
import { openTaskEditor } from './tasks.js';
import { go, rerender } from '../app.js';

// ---------- Invoices ----------
function renderInvoices(view) {
  const d = store.d;
  const ready = d.tasks.filter(x => x.status === 'done' && !x.invoiceId && x.customerId && taskTotal(x) > 0);
  const noCust = d.tasks.filter(x => x.status === 'done' && !x.invoiceId && !x.customerId && taskTotal(x) > 0);
  const byCust = {};
  ready.forEach(x => (byCust[x.customerId] ||= []).push(x));
  const open = d.invoices.filter(i => i.status !== 'paid').reduce((s, i) => s + i.gross, 0);
  const overdue = d.invoices.filter(i => i.status !== 'paid' && i.due < today());
  const setupMissing = !d.company.name || !d.company.iban;

  view.innerHTML = `<div class="page">
    ${setupMissing ? `<div class="card"><div class="t">${t('companySetupHint')}</div><button class="btn sm primary" style="margin-top:8px" id="toCo">${t('sub_company')} ›</button></div>` : ''}
    <div class="grid3" data-help="invStats" style="margin-bottom:12px">
      <div class="stat"><div class="v">${money(ready.reduce((s, x) => s + taskTotal(x), 0))}</div><div class="l">${t('readyToInvoice')}</div></div>
      <div class="stat"><div class="v">${money(open)}</div><div class="l">${t('openInvoices')}</div></div>
      <div class="stat"><div class="v" style="${overdue.length ? 'color:var(--red)' : ''}">${overdue.length}</div><div class="l">${t('overdue')}</div></div></div>

    <div class="card"><h2 data-help="invReady">${t('readyToInvoice')}</h2>
      ${Object.keys(byCust).length ? Object.entries(byCust).map(([cid, list]) => {
        const cu = store.byId('customers', cid);
        return `<div class="divider"></div><div class="row spread"><div><div class="t">${esc(cu?.name || '?')}</div><div class="small muted">${list.length} ${t('tasksLower')} · ${money(list.reduce((s, x) => s + taskTotal(x), 0))} ${t('exVat')}</div></div>
          <button class="btn sm primary" data-inv="${cid}">✉ ${t('createInvoice')}</button></div>
          <ul class="list small">${list.map(x => `<li class="item clickable" data-task="${x.id}"><div class="grow">${esc(x.title)} · ${fmtDate(x.date)}</div><div>${money(taskTotal(x))}</div></li>`).join('')}</ul>`;
      }).join('') : `<div class="empty">${t('nothingReady')}</div>`}
      ${noCust.length ? `<div class="small" style="color:var(--red);margin-top:8px">${noCust.length} ${t('tasksWithoutCustomer')}</div>` : ''}</div>

    <h2 style="margin:16px 0 8px">${t('invoices')}</h2>
    <div class="card plain"><ul class="list">${d.invoices.length ? d.invoices.map(i => {
      const cu = store.byId('customers', i.customerId);
      const od = i.status !== 'paid' && i.due < today();
      return `<li class="item clickable" data-view="${i.id}"><div class="grow"><div class="t">#${esc(i.number)} · ${esc(cu?.name || '?')}</div>
        <div class="s">${fmtDate(i.date)} · ${t('due')} ${fmtDate(i.due)}</div></div><div style="text-align:right"><div>${money(i.gross)}</div>
        <span class="chip ${i.status === 'paid' ? 'white' : od ? 'red' : ''}">${i.status === 'paid' ? t('paid') : od ? t('overdue') : t('open')}</span></div></li>`;
    }).join('') : `<li class="empty">${t('noInvoices')}</li>`}</ul></div></div>`;

  $('#toCo', view)?.addEventListener('click', () => go('invoicing', 'company'));
  view.querySelectorAll('[data-inv]').forEach(b => b.onclick = () => {
    const cid = b.dataset.inv;
    const inv = createInvoice(cid, byCust[cid].map(x => x.id));
    rerender(); viewInvoice(inv);
  });
  view.querySelectorAll('[data-task]').forEach(li => li.onclick = () => openTaskEditor(store.byId('tasks', li.dataset.task)));
  view.querySelectorAll('[data-view]').forEach(li => li.onclick = () => viewInvoice(store.byId('invoices', li.dataset.view)));
}

function viewInvoice(inv) {
  const c = store.d.company, cu = store.byId('customers', inv.customerId) || {};
  openSheet(`${t('invoice')} #${inv.number}`, `<div class="card plain" style="background:#fff;color:#000">
      <div class="row spread" style="align-items:flex-start"><div><b>${esc(c.name || '—')}</b><div class="small">${esc(c.address || '')}</div><div class="small">${esc(c.businessId || '')}</div></div>
        <div style="text-align:right"><b style="color:var(--red);font-size:18px">${t('invoice').toUpperCase()}</b><div class="small">#${esc(inv.number)}</div></div></div>
      <div class="divider" style="background:#ddd"></div>
      <div class="grid2 small"><div><b>${t('billTo')}</b><br>${esc(cu.name || '')}<br>${esc(cu.address || '').replace(/\n/g, '<br>')}${cu.businessId ? '<br>' + esc(cu.businessId) : ''}</div>
        <div style="text-align:right">${t('invoiceDate')}: ${fmtDate(inv.date)}<br>${t('dueDate')}: <b>${fmtDate(inv.due)}</b><br>${t('reference')}: ${esc(inv.reference)}</div></div>
      <table class="inv" style="margin-top:12px;color:#000"><tr><th>${t('description')}</th><th class="r">${t('qty')}</th><th class="r">${t('unitPrice')}</th><th class="r">${t('total')}</th></tr>
        ${inv.lines.map(l => `<tr><td>${esc(l.desc)}</td><td class="r">${num(l.qty, 2)} ${esc(l.unit)}</td><td class="r">${money(l.price)}</td><td class="r">${money(l.total)}</td></tr>`).join('')}
        <tr><td colspan="3">${t('net')}</td><td class="r">${money(inv.net)}</td></tr>
        <tr><td colspan="3">${t('vat')} ${num(inv.rate, 1)} %</td><td class="r">${money(inv.vat)}</td></tr>
        <tr><th colspan="3">${t('total')}</th><th class="r">${money(inv.gross)}</th></tr></table>
      <div class="small" style="margin-top:10px">IBAN ${esc(c.iban || '—')}${c.bic ? ' · BIC ' + esc(c.bic) : ''}</div></div>
    ${cu.email ? '' : `<div class="small" style="color:var(--red)">${t('customerNoEmail')}</div>`}
    <div class="sheet-actions">
      <a class="btn primary" href="${mailtoInvoice(inv)}">✉ ${t('sendEmail')}</a>
      <button class="btn" id="ivCopy">${t('copyText')}</button>
      <button class="btn" id="ivPrint">🖨 ${t('printPdf')}</button>
      <button class="btn" id="ivPaid">${inv.status === 'paid' ? t('markUnpaid') : t('markPaid')}</button>
      <button class="btn danger" id="ivDel">${t('delete')}</button></div>`,
  { onMount: s => {
    $('#ivPrint', s).onclick = () => window.print();
    $('#ivCopy', s).onclick = async () => { try { await navigator.clipboard.writeText(invoiceText(inv)); toast(t('copied')); } catch { toast(t('copyFailed')); } };
    $('#ivPaid', s).onclick = () => { inv.status = inv.status === 'paid' ? 'open' : 'paid'; store.save(); closeSheet(); rerender(); };
    $('#ivDel', s).onclick = () => confirmSheet(t('deleteInvoiceQ'), () => {
      store.d.tasks.forEach(x => { if (x.invoiceId === inv.id) x.invoiceId = null; });
      store.remove('invoices', inv.id); rerender();
    });
  } });
}

// ---------- Jobs & prices ----------
function renderPrices(view) {
  const d = store.d;
  const unitOf = j => (j.mode === 'area' ? 'ha' : j.mode === 'time' ? 'h' : j.unitLabel || t('pcs'));
  view.innerHTML = `<div class="page"><h1>${t('sub_prices')}</h1><div class="small muted" style="margin-bottom:10px">${t('pricesHelp')}</div>
    <div class="card"><div class="card-head"><h2 data-help="jobs">${t('jobsToInvoice')}</h2><button class="btn sm primary" id="jAdd">＋ ${t('add')}</button></div>
      <ul class="list">${d.jobs.length ? d.jobs.map(j => `<li class="item clickable" data-j="${j.id}"><div class="grow"><div class="t">${esc(j.name)}</div><div class="s">${t('mode_' + j.mode)}</div></div>
        <div><b>${money(j.price)}</b> / ${esc(unitOf(j))}</div></li>`).join('') : `<li class="empty">${t('noJobs')}</li>`}</ul></div>
    <div class="card"><div class="card-head"><h2 data-help="materials">${t('materials')}</h2><button class="btn sm primary" id="mAdd">＋ ${t('add')}</button></div>
      <ul class="list">${d.materials.length ? d.materials.map(m => `<li class="item clickable" data-m="${m.id}"><div class="grow"><div class="t">${esc(m.name)}</div></div>
        <div><b>${money(m.price)}</b> / ${esc(m.unit)}</div></li>`).join('') : `<li class="empty">${t('noMaterials')}</li>`}</ul></div>
    <div class="small muted">${t('pricesExVat')}</div></div>`;
  view.querySelectorAll('[data-j]').forEach(li => li.onclick = () => editJob(store.byId('jobs', li.dataset.j)));
  view.querySelectorAll('[data-m]').forEach(li => li.onclick = () => editMaterial(store.byId('materials', li.dataset.m)));
  $('#jAdd', view).onclick = () => editJob();
  $('#mAdd', view).onclick = () => editMaterial();
}

function editJob(j) {
  const x = j || { name: '', mode: 'unit', unitLabel: t('pcs'), price: '' };
  let mode = x.mode;
  const body = () => `<form class="form" id="jf">${field(t('jobName'), 'name', x.name, 'text', `required placeholder="${t('jobNamePh')}"`)}
    <div class="field"><label>${t('invoicingBy')}</label><div class="seg">${['unit', 'area', 'time'].map(m => `<button type="button" data-mode="${m}" class="${m === mode ? 'on' : ''}">${t('mode_' + m)}</button>`).join('')}</div></div>
    ${mode === 'unit' ? field(t('unitName'), 'unitLabel', x.unitLabel, 'text', `placeholder="${t('pcs')}"`) : ''}
    ${field(`${t('price')} (€ / ${mode === 'area' ? 'ha' : mode === 'time' ? 'h' : (x.unitLabel || t('pcs'))}, ${t('exVat')})`, 'price', x.price, 'number', 'step="0.01" min="0" required')}
    <div class="sheet-actions">${j ? `<button type="button" class="btn danger" id="jDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`;
  const mount = s => {
    s.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { Object.assign(x, formData($('#jf', s))); mode = b.dataset.mode; $('#jf', s).outerHTML = body(); mount(s); });
    $('#jf', s).onsubmit = e => { e.preventDefault(); store.upsert('jobs', { ...(j || { id: uid() }), ...formData(e.target), mode }); closeSheet(); rerender(); };
    $('#jDel', s)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => { store.remove('jobs', j.id); rerender(); }));
  };
  openSheet(j ? t('editJob') : t('newJob'), body(), { onMount: mount });
}
function editMaterial(m) {
  const x = m || { name: '', unit: t('pcs'), price: '' };
  openSheet(m ? t('editMaterial') : t('newMaterial'), `<form class="form" id="mf">${field(t('materialName'), 'name', x.name, 'text', `required placeholder="${t('materialPh')}"`)}
    <div class="grid2">${field(t('unitName'), 'unit', x.unit)}${field(`${t('price')} (€, ${t('exVat')})`, 'price', x.price, 'number', 'step="0.01" min="0" required')}</div>
    <div class="sheet-actions">${m ? `<button type="button" class="btn danger" id="mDel">${t('delete')}</button>` : ''}<button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#mf', s).onsubmit = e => { e.preventDefault(); store.upsert('materials', { ...(m || { id: uid() }), ...formData(e.target) }); closeSheet(); rerender(); };
    $('#mDel', s)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => { store.remove('materials', m.id); rerender(); }));
  } });
}

// ---------- Customers ----------
function renderCustomers(view) {
  const C = store.d.customers.slice().sort((a, b) => a.name.localeCompare(b.name));
  view.innerHTML = `<div class="page"><h1>${t('sub_customers')}</h1>
    <div class="card plain"><ul class="list">${C.length ? C.map(c => {
      const openSum = store.d.invoices.filter(i => i.customerId === c.id && i.status !== 'paid').reduce((s, i) => s + i.gross, 0);
      return `<li class="item clickable" data-c="${c.id}"><div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc([c.contact, c.phone, c.email].filter(Boolean).join(' · '))}</div></div>
        ${openSum ? `<span class="chip">${money(openSum)}</span>` : ''}</li>`;
    }).join('') : `<li class="empty">${t('noCustomers')}</li>`}</ul></div><button class="fab" id="cAdd">+</button></div>`;
  view.querySelectorAll('[data-c]').forEach(li => li.onclick = () => editCustomer(store.byId('customers', li.dataset.c)));
  $('#cAdd', view).onclick = () => editCustomer();
}
export function editCustomer(c) {
  const x = c || {};
  openSheet(c ? c.name : t('newCustomer'), `<form class="form" id="cf">
    ${field(t('customerName'), 'name', x.name, 'text', 'required')}
    ${field(t('contactPerson'), 'contact', x.contact)}
    <div class="grid2">${field(t('phone'), 'phone', x.phone, 'tel')}${field(t('email'), 'email', x.email, 'email')}</div>
    ${area(t('address'), 'address', x.address)}
    <div class="divider"></div><h2>${t('invoicingDetails')}</h2>
    <div class="grid2">${field(t('businessId'), 'businessId', x.businessId, 'text', 'placeholder="1234567-8"')}${field(t('paymentTerm'), 'terms', x.terms, 'number', 'min="0"')}</div>
    <div class="grid2">${field(t('eInvoiceAddress'), 'einvoice', x.einvoice)}${field(t('eInvoiceOperator'), 'operator', x.operator)}</div>
    ${area(t('notes'), 'notes', x.notes)}
    <div class="sheet-actions">${c ? `<button type="button" class="btn danger" id="cDel">${t('delete')}</button>` : ''}
      ${x.phone ? `<a class="btn" href="tel:${esc(x.phone)}">📞</a>` : ''}${x.email ? `<a class="btn" href="mailto:${esc(x.email)}">✉</a>` : ''}
      <button class="btn primary">${t('save')}</button></div></form>`,
  { onMount: s => {
    $('#cf', s).onsubmit = e => { e.preventDefault(); store.upsert('customers', { ...(c || { id: uid() }), ...formData(e.target) }); closeSheet(); toast(t('saved')); rerender(); };
    $('#cDel', s)?.addEventListener('click', () => confirmSheet(t('deleteQ'), () => { store.remove('customers', c.id); rerender(); }));
  } });
}

// ---------- Company details ----------
function renderCompany(view) {
  const c = store.d.company;
  view.innerHTML = `<div class="page"><h1>${t('sub_company')}</h1><div class="small muted" style="margin-bottom:10px">${t('companyHelp')}</div>
    <form class="form card plain" id="cof">
      ${field(t('companyName'), 'name', c.name)}
      <div class="grid2">${field(t('businessId'), 'businessId', c.businessId, 'text', 'placeholder="1234567-8"')}${field(t('phone'), 'phone', c.phone, 'tel')}</div>
      ${field(t('email'), 'email', c.email, 'email')}
      ${area(t('address'), 'address', c.address)}
      <div class="grid2">${field('IBAN', 'iban', c.iban, 'text', 'placeholder="FI00 0000 0000 0000 00"')}${field('BIC', 'bic', c.bic)}</div>
      <div class="grid3">${field(t('vatPct'), 'vat', c.vat, 'number', 'step="0.1" min="0"')}${field(t('paymentTerm'), 'dueDays', c.dueDays, 'number', 'min="0"')}${field(t('nextInvoiceNo'), 'nextNumber', c.nextNumber, 'number', 'min="1"')}</div>
      <button class="btn primary block">${t('save')}</button></form></div>`;
  $('#cof', view).onsubmit = e => { e.preventDefault(); Object.assign(c, formData(e.target)); store.save(); toast(t('saved')); };
}

export default {
  id: 'invoicing', subs: ['invoices', 'prices', 'customers', 'company'],
  render(view, sub) {
    if (sub === 'prices') return renderPrices(view);
    if (sub === 'customers') return renderCustomers(view);
    if (sub === 'company') return renderCompany(view);
    return renderInvoices(view);
  },
};
