/* App controller: routing, event delegation, modals, forms and simulated workflows. */
'use strict';

/* ---------- Routing ---------- */
const TITLES = { dashboard: 'Dashboard', gate: 'Gate list', programme: 'Lookahead programme', subcontractors: 'Subcontractors', personnel: 'Personnel bookings', deliveries: 'Delivery bookings', confirmations: 'Confirmations', chasing: 'Chasing', portal: 'Subcontractor portal', reports: 'Reports', settings: 'Settings' };
let currentPath = '';

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '') || 'dashboard';
  const [path, qs] = h.split('?');
  const params = {};
  (qs || '').split('&').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); params[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
  const parts = path.split('/');
  return { page: parts[0], id: parts[1] || '', params, path };
}

function render(opts = {}) {
  const { page, id, params, path } = parseHash();
  const view = document.getElementById('view');
  const portalMode = page === 'portal' && !!id;
  document.body.classList.toggle('portal-mode', portalMode);
  let html;
  try {
    switch (page) {
      case 'programme': html = viewProgramme(); break;
      case 'subcontractors': html = viewSubcontractors(id); break;
      case 'personnel': html = viewPersonnel(params); break;
      case 'deliveries': html = viewDeliveries(params); break;
      case 'gate': html = viewGate(params); break;
      case 'confirmations': html = viewConfirmations(); break;
      case 'chasing': html = viewChasing(params); break;
      case 'portal': html = viewPortal(id, params); break;
      case 'reports': html = viewReports(); break;
      case 'settings': html = viewSettings(); break;
      default: html = viewDashboard();
    }
  } catch (err) {
    console.error(err);
    html = `<div class="notice red">Something went wrong rendering this page: ${esc(err.message)}. <button class="btn btn-sm" data-action="resetDemo">Reset demo data</button></div>`;
  }
  const samePage = currentPath === path;
  const y = window.scrollY;
  view.innerHTML = html;
  currentPath = path;
  renderNav(page);
  document.getElementById('page-title').textContent = TITLES[page] || 'Dashboard';
  document.title = (TITLES[page] || 'Dashboard') + ' · Reds10 Logistics Intelligence (concept)';
  updateChrome();
  if (opts.keepScroll || samePage) window.scrollTo(0, y); else window.scrollTo(0, 0);
  // Strip one-off query params so later re-renders don't re-apply them
  if (page !== 'portal' && Object.keys(params).length) {
    history.replaceState(null, '', '#/' + path);
    currentPath = path;
    if (params.analyse) setTimeout(runAnalysis, 150);
  }
}
function rerender() { render({ keepScroll: true }); }
function go(href) { if (location.hash === href) rerender(); else location.hash = href; }

function updateChrome() {
  const t = today();
  document.getElementById('clock').innerHTML = `<b>${U.fmtLong(t)}</b>${S.clockOffset ? `Demo clock +${S.clockOffset}d` : 'Demonstration data'}`;
  document.getElementById('alert-badge').textContent = issues().filter(i => i.sev === 'red').length;
}

/* ---------- Modal & toast ---------- */
function openModal({ title, body, foot = '', size = '' }) {
  document.getElementById('modal-root').innerHTML = `<div class="modal-bg" data-action="modalBg"><div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h3>${title}</h3><button class="icon-btn" data-action="closeModal" aria-label="Close">✕</button></div><div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div></div>`;
  const first = document.querySelector('.modal input:not([type=hidden]), .modal select, .modal textarea');
  if (first) setTimeout(() => { const md = document.querySelector('.modal'); if (md && !md.contains(document.activeElement)) first.focus(); }, 30);
}
function closeModal() { document.getElementById('modal-root').innerHTML = ''; }
function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = msg;
  document.getElementById('toast-root').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 3800);
  setTimeout(() => el.remove(), 4200);
}
function confirmModal(title, text, action, id, danger = true) {
  openModal({ title, size: 'narrow', body: `<p style="margin:0">${text}</p>`, foot: `<button class="btn" data-action="closeModal">Cancel</button><button class="btn ${danger ? 'btn-primary' : 'btn-dark'}" data-action="${action}" data-id="${id || ''}" data-confirmed="1">Confirm</button>` });
}
function commit(msg, type) { saveState(); closeModal(); rerender(); if (msg) toast(msg, type); }
function formData(form) {
  const o = {};
  new FormData(form).forEach((v, k) => { if (o[k] !== undefined) { if (!Array.isArray(o[k])) o[k] = [o[k]]; o[k].push(v); } else o[k] = v; });
  return o;
}
const field = (label, input, cls = '') => `<div class="field ${cls}"><label>${label}</label>${input}</div>`;
const inp = (name, val, type = 'text', extra = '') => `<input name="${name}" type="${type}" value="${esc(val == null ? '' : val)}" ${extra}>`;
const sel = (name, list, val, blank) => `<select name="${name}">${opts(list, val, blank)}</select>`;

/* ---------- Forms (modals) ---------- */
function subForm(id) {
  const s = sub(id) || { name: '', trade: '', contact: '', email: '', phone: '', works: '', operatives: 0, notes: '' };
  openModal({
    title: id ? 'Edit subcontractor' : 'Add subcontractor',
    body: `<form id="mf" data-submit="sub" data-id="${id}"><div class="form-grid">
      ${field('Company name', inp('name', s.name, 'text', 'required'))}${field('Trade', inp('trade', s.trade, 'text', 'required'))}
      ${field('Primary contact', inp('contact', s.contact))}${field('Email address', inp('email', s.email, 'email'))}
      ${field('Telephone', inp('phone', s.phone))}${field('Expected operatives', inp('operatives', s.operatives, 'number', 'min="0"'))}
      ${field('Scheduled works', inp('works', s.works), 'full')}${field('Notes', `<textarea name="notes">${esc(s.notes)}</textarea>`, 'full')}
    </div><p class="small muted">Anticipated start date, access status, deliveries and outstanding actions are derived automatically from linked programme activities, personnel and bookings.</p></form>`,
    foot: `<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf">${id ? 'Save changes' : 'Add subcontractor'}</button>`,
  });
}

function activityForm(id) {
  const a = act(id) || { name: '', subId: '', start: today(), end: U.add(today(), 5), area: '', progress: 0, logistics: [], materials: [] };
  openModal({
    title: id ? 'Edit programme activity' : 'Add programme activity',
    body: `<form id="mf" data-submit="activity" data-id="${id}"><div class="form-grid">
      ${field('Activity', inp('name', a.name, 'text', 'required'), 'full')}
      ${field('Subcontractor', `<select name="subId">${subOptions(a.subId, 'Unassigned')}</select>`)}${field('Area / location', inp('area', a.area))}
      ${field('Anticipated start', inp('start', a.start, 'date', 'required'))}${field('Anticipated completion', inp('end', a.end, 'date', 'required'))}
      ${field('Progress (%)', inp('progress', a.progress, 'number', 'min="0" max="100"'))}${field('Materials requiring delivery', inp('materials', (a.materials || []).join(', ')), '')}
      ${field('Associated logistical requirements (one per line)', `<textarea name="logistics">${esc((a.logistics || []).join('\n'))}</textarea>`, 'full')}
    </div>
    ${id ? `<div class="mt12">${activityRisks(a).map(r => `<span class="flag ${r.sev}">${esc(r.text)}</span>`).join('') || '<span class="pill green nodot">No logistics risks detected</span>'}</div>` : ''}</form>`,
    foot: `${id ? `<button class="btn btn-danger" data-action="deleteActivity" data-id="${id}" style="margin-right:auto">Delete</button>` : ''}${a.subId ? `<button class="btn btn-ai" data-action="draftEmail" data-id="${a.subId}" data-extra="${id}">${sparkle()} Draft email</button>` : ''}<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf">Save</button>`,
  });
}

function personForm(id, subId) {
  const p = per(id) || { name: '', subId: subId || '', trade: '', firstDay: today(), access: 'Not booked', cscs: 'Valid', expiry: '', notes: '', proof: null };
  const pr = proofOf(p);
  openModal({
    title: id ? 'Edit operative' : 'Add operative',
    body: `<form id="mf" data-submit="person" data-id="${id}">
    <div class="notice" style="margin-bottom:14px"><span class="ni">🛡</span><div>Do not record identification numbers or upload documents. Record only the guardroom booking status and the proof Reds10 holds.</div></div>
    <div class="form-grid">
      ${field('Operative name', inp('name', p.name, 'text', 'required'))}${field('Subcontractor', `<select name="subId" required>${subOptions(p.subId, 'Select…')}</select>`)}
      ${field('Trade / role', inp('trade', p.trade))}${field('First day on site', inp('firstDay', p.firstDay, 'date', 'required'))}
      ${field('Guardroom booking (as reported)', sel('access', GSTAT, p.access))}${field('Pass expiry (where known)', inp('expiry', p.expiry, 'date'))}
      ${field('Proof held', `<div>${id ? statePill(pState(p)) + ' ' + proofBadge(p) : '<span class="muted small">Record proof after saving</span>'}${pr && pr.ref ? `<div class="t-sub">${esc(pr.ref)}</div>` : ''}</div>`, 'full')}
      ${field('Notes', `<textarea name="notes" style="min-height:60px">${esc(p.notes)}</textarea>`, 'full')}
    </div></form>`,
    foot: `${id ? `<button class="btn btn-danger" data-action="deletePerson" data-id="${id}" style="margin-right:auto">Remove</button>${pr ? `<button class="btn" data-action="clearProof" data-id="person:${id}">Clear proof</button>` : `<button class="btn" data-action="recordProof" data-id="${p.subId}" data-extra="person:${id}">Record proof</button>`}` : ''}<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf">Save</button>`,
  });
}

function deliveryForm(id, subId) {
  const d = del(id) || { subId: subId || '', label: '', supplier: '', date: U.add(today(), 3), time: '09:00', materials: '', vehicle: 'Rigid 7.5t', reg: '', guardroom: 'Not booked', escort: false, unloading: 'Manual', status: 'Awaiting confirmation', internalApproved: true, notes: '', activityId: '', proof: null };
  const flags = id ? deliveryFlags(d) : [];
  const pr = proofOf(d);
  openModal({
    title: id ? `Delivery ${id}` : 'New delivery', size: 'wide',
    body: `<form id="mf" data-submit="delivery" data-id="${id}">
    ${flags.length ? `<div class="notice red"><span class="ni">⚠</span><div><b>Issues:</b><ul class="list-plain" style="margin-top:4px">${flags.map(f => `<li>${esc(f.text)}</li>`).join('')}</ul></div></div>` : ''}
    <div class="form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      ${field('Subcontractor', `<select name="subId" required>${subOptions(d.subId, 'Select…')}</select>`)}${field('Supplier', inp('supplier', d.supplier, 'text', 'required'))}${field('Short description', inp('label', d.label, 'text', 'placeholder="e.g. Carpet tile delivery"'))}
      ${field('Materials', inp('materials', d.materials), 'full')}
      ${field('Arrival date', inp('date', d.date, 'date', 'required'))}${field('Time slot', inp('time', d.time, 'time', 'required'))}${field('Linked activity', `<select name="activityId"><option value="">None</option>${S.activities.map(a => `<option value="${a.id}" ${a.id === d.activityId ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`)}
      ${field('Vehicle type / size', sel('vehicle', VEHICLES, d.vehicle))}${field('Vehicle registration', inp('reg', d.reg, 'text', 'placeholder="TBC"'))}${field('Unloading', sel('unloading', UNLOADING, d.unloading))}
      ${field('Guardroom booking (as reported)', sel('guardroom', GUARD, d.guardroom))}${field('Delivery status', sel('status', DSTATUS, d.status))}
      ${field('Proof held', `<div>${id ? statePill(dState(d)) + ' ' + proofBadge(d) : '<span class="muted small">Record proof after saving</span>'}${pr && pr.ref ? `<div class="t-sub">${esc(pr.ref)}</div>` : ''}</div>`)}
      <div class="field full row" style="gap:18px"><label class="chk-line"><input type="checkbox" name="escort" ${d.escort ? 'checked' : ''}> Escort required</label><label class="chk-line"><input type="checkbox" name="internalApproved" ${d.internalApproved ? 'checked' : ''}> Slot accepted by Reds10 logistics</label></div>
      ${field('Notes', `<textarea name="notes" style="min-height:60px">${esc(d.notes)}</textarea>`, 'full')}
    </div><p class="tiny muted">A delivery is only confirmed when the guardroom booking is proven by a CC’d email or a logged call.</p></form>`,
    foot: `${id ? `<button class="btn btn-danger" data-action="deleteDelivery" data-id="${id}" style="margin-right:auto">Delete</button><button class="btn" data-action="rescheduleDelivery" data-id="${id}">Reschedule</button>${pr ? `<button class="btn" data-action="clearProof" data-id="delivery:${id}">Clear proof</button>` : `<button class="btn" data-action="recordProof" data-id="${d.subId}" data-extra="delivery:${id}">Record proof</button>`}` : ''}<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf">Save</button>`,
  });
}

/* Record proof of guardroom bookings (CC'd email or call) against one or more arrivals. */
function proofModal(subId, extra, ccId) {
  const call = extra === 'call';
  const pre = extra && extra.includes(':') ? extra : '';
  const cc = ccId ? S.ccInbox.find(c => c.id === ccId) : null;
  if (cc) subId = cc.subId;
  const t = today();
  const subs = subId ? [sub(subId)].filter(Boolean) : S.subcontractors.filter(s => personnelOf(s.id).some(p => p.firstDay >= t && pState(p).key !== 'confirmed') || deliveriesOf(s.id).some(d => d.date >= t && ACTIVE_D.includes(d.status) && dState(d).key !== 'confirmed'));
  const list = s => {
    const ppl = personnelOf(s.id).filter(p => p.firstDay >= U.add(t, -3) && pState(p).key !== 'confirmed').map(p => ({ kind: 'person', id: p.id, rec: p, date: p.firstDay, time: '' }));
    const dl = deliveriesOf(s.id).filter(d => d.date >= t && ACTIVE_D.includes(d.status) && dState(d).key !== 'confirmed').map(d => ({ kind: 'delivery', id: d.id, rec: d, date: d.date, time: d.time }));
    return ppl.concat(dl).sort((a, b) => a.date.localeCompare(b.date));
  };
  const groups = subs.map(s => ({ s, items: list(s) })).filter(g => g.items.length || subId);
  const checked = x => (pre ? pre === x.kind + ':' + x.id : !!subId && !cc);
  openModal({
    title: cc ? 'Match CC’d email to bookings' : call ? '☎ Log a confirmation call' : 'Record proof of guardroom booking', size: 'wide',
    body: `<form id="mf2" data-submit="proof" data-cc="${ccId || ''}">
      ${cc ? `<div class="email-preview mb12" style="max-height:160px;overflow:auto">${esc(cc.subject + '\n\n' + cc.body)}</div>` : ''}
      <div class="form-grid">
        ${field('Proof type', cc ? '<input value="CC’d booking email" disabled><input type="hidden" name="method" value="CC email">' : `<select name="method"><option ${call ? 'selected' : ''}>Phone call</option><option ${call ? '' : 'selected'}>CC email</option></select>`)}
        ${field(cc ? 'Sender' : 'Caller / sender', inp('caller', cc ? cc.fromName : subId ? (sub(subId) || {}).contact : '', 'text', cc ? 'disabled' : 'placeholder="Name"'))}
        ${field('Guardroom reference (if quoted)', inp('ref', '', 'text', 'placeholder="Optional"'))}
        ${field('Note', inp('note', '', 'text', 'placeholder="e.g. confirmed booked for 07:30"'))}
      </div>
      <p class="strong small mt16 mb8">Which bookings does this confirm?</p>
      ${groups.map(g => `<fieldset class="mb12"><legend>${esc(g.s.name)}</legend>${g.items.map(x => `<label class="chk-line" style="padding:4px 0"><input type="checkbox" name="items" value="${x.kind}:${x.id}" ${checked(x) ? 'checked' : ''}> ${x.kind === 'person' ? '👷' : '🚚'} ${esc(itemName(x))} <span class="muted small">· ${U.fmt(x.date)} ${x.time}</span> ${statePill(x.kind === 'person' ? pState(x.rec) : dState(x.rec))}</label>`).join('') || '<div class="small muted">Nothing outstanding for this subcontractor.</div>'}</fieldset>`).join('') || '<div class="empty">Nothing outstanding.</div>'}
      <p class="tiny muted">Recording proof marks each item as booked and confirmed. It does not grant access – the guardroom decides that.</p>
    </form>`,
    foot: `<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf2">Record proof</button>`,
  });
}

function emailModal(id) {
  const e = S.emails.find(x => x.id === id);
  if (!e) return;
  if (!e.body) e.body = generateEmail(e.subId, e.activityId).body;
  const s = sub(e.subId);
  const editable = ['Draft', 'Approved – not sent'].includes(e.status);
  openModal({
    title: editable ? `${sparkle()} Review drafted email` : 'Email', size: 'wide',
    body: `<form id="mf" data-submit="email" data-id="${id}">
      ${editable ? '<div class="notice dark"><span class="ni">✦</span><div>Drafted automatically from the bookings and proof Reds10 holds. Review and edit before approving. <b>Demonstration mode: nothing is actually sent.</b></div></div>' : ''}
      <div class="form-grid">${field('To', `<input value="${esc(s.contact)} &lt;${esc(s.email)}&gt;" disabled>`)}${field('Status', `<div>${pill(e.status === 'Sent' && e.dueAt < today() ? 'Overdue' : e.status)} ${e.sentAt ? `<span class="small muted">Sent ${U.fmt(e.sentAt)} · due ${U.fmt(e.dueAt)}</span>` : ''}</div>`)}
      ${field('Subject', inp('subject', e.subject, 'text', editable ? '' : 'disabled'), 'full')}
      ${field('Message', editable ? `<textarea name="body" style="min-height:360px;font-size:13px;line-height:1.5">${esc(e.body)}</textarea>` : `<div class="email-preview">${esc(e.body)}</div>`, 'full')}</div>
    </form>`,
    foot: editable
      ? `<button class="btn btn-danger" form="mf" name="op" value="discard" style="margin-right:auto">Discard</button><button class="btn" form="mf" name="op" value="save">Save draft</button><button class="btn" form="mf" name="op" value="approve">Approve</button><button class="btn btn-primary" form="mf" name="op" value="send">Approve & send (simulated)</button>`
      : `${['Sent', 'Escalated'].includes(e.status) ? `<button class="btn" data-action="simulateReply" data-id="${id}">Simulate reply</button><button class="btn" data-action="sendReminder" data-id="${id}">Send reminder</button>` : ''}<button class="btn btn-primary" data-action="closeModal">Close</button>`,
  });
}

function recordsModal(title, headers, rows, foot = '') {
  openModal({ title, size: 'wide', body: rows.length ? `<div class="table-wrap"><table class="tbl"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : '<div class="empty">No records.</div>', foot: foot + '<button class="btn" data-action="closeModal">Close</button>' });
}
function kpiModal(key) {
  const m = metrics();
  const xRow = x => `<tr class="clickable" data-action="${x.kind === 'person' ? 'editPerson' : 'editDelivery'}" data-id="${x.id}"><td class="nowrap">${U.fmt(x.date)} ${x.time}</td><td>${x.kind === 'person' ? '👷' : '🚚'} <b>${esc(itemName(x))}</b></td><td>${esc(subName(x.subId))}</td><td>${statePill(x.state)}</td><td>${proofBadge(x.rec)}</td></tr>`;
  const xH = ['Arrival', 'Operative / vehicle', 'Subcontractor', 'Booking', 'Proof'];
  const miss = m.missing.map(s => `<tr class="row-alert clickable" data-action="go" data-href="#/subcontractors/${s.id}"><td>${nextActivity(s.id) ? U.fmt(nextActivity(s.id).start) : ''}</td><td><b>${subReadiness(s).missing} operatives not yet named</b></td><td>${esc(s.name)}</td><td>${pill('Not booked', 'Names outstanding')}</td><td></td></tr>`);
  const chaseFoot = `<button class="btn btn-primary" data-action="draftAllChases">✉ Draft chases</button>`;
  switch (key) {
    case 'people': return recordsModal(`Operatives starting – next 7 days (${m.people.length + m.missingCount})`, xH, m.people.map(xRow).concat(miss));
    case 'pConf': return recordsModal(`Operatives with proven booking (${m.pConf.length})`, xH, m.pConf.map(xRow));
    case 'pUnv': return recordsModal(`Operatives said to be booked – no CC or call (${m.pUnv.length})`, xH, m.pUnv.map(xRow), chaseFoot);
    case 'pNot': return recordsModal(`Operatives not booked (${m.pNot.length} named + ${m.missingCount} not named)`, xH, m.pNot.map(xRow).concat(miss), chaseFoot);
    case 'dels': return recordsModal(`Delivery vehicles – next 7 days (${m.dels.length})`, xH, m.dels.map(xRow));
    case 'dConf': return recordsModal(`Deliveries with proven booking (${m.dConf.length})`, xH, m.dConf.map(xRow));
    case 'dOpen': return recordsModal(`Deliveries not confirmed (${m.dUnv.length + m.dNot.length})`, xH, m.dNot.concat(m.dUnv).map(xRow), chaseFoot);
    case 'open': { const nc = needsConfirmation(WEEK); return recordsModal(`Needs confirmation – next 7 days (${nc.length})`, xH, nc.map(xRow), chaseFoot); }
    case 'cc': closeModal(); return go('#/confirmations');
    case 'chase': closeModal(); UI.chaseTab = 'chase'; return go('#/chasing');
    case 'ccrate': return recordsModal('CC compliance by subcontractor', ['Subcontractor', 'CC’d bookings', 'Bookings by call', 'Bookings with no proof', 'CC compliance'], S.subcontractors.map(s => {
      const recs = personnelOf(s.id).filter(p => ['Booked', 'Approved'].includes(p.access)).concat(deliveriesOf(s.id).filter(d => d.guardroom === 'Booked' && d.status !== 'Cancelled'));
      if (!recs.length) return '';
      const c = recs.filter(r => proofOf(r) && proofOf(r).method === 'CC email').length, k = recs.filter(r => proofOf(r) && proofOf(r).method === 'Phone call').length;
      const v = ccCompliance(s.id);
      return `<tr class="clickable" data-action="go" data-href="#/subcontractors/${s.id}"><td class="t-main">${esc(s.name)}</td><td>${c}</td><td>${k}</td><td>${recs.length - c - k}</td><td><span class="pill ${v >= 85 ? 'green' : v >= 65 ? 'amber' : 'red'} nodot">${v}%</span></td></tr>`;
    }).filter(Boolean));
  }
}

/* ---------- Programme upload ---------- */
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim()));
}
function parseDateAny(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date && !isNaN(v)) return U.iso(v);
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  let m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
  if (m) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; return U.iso(new Date(y, +m[2] - 1, +m[1])); }
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Math.round((+s - 25569) * 864e5)); return U.iso(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); }
  const d = new Date(s);
  return isNaN(d) ? '' : U.iso(d);
}
function importRows(rows, source) {
  if (rows.length < 2) throw new Error('No data rows found');
  const hdr = rows[0].map(h => String(h).toLowerCase());
  const col = re => hdr.findIndex(h => re.test(h));
  const ci = { name: col(/activity|task|description|name/), sub: col(/sub|contractor|company/), trade: col(/trade/), start: col(/start/), end: col(/finish|end|complet/), area: col(/area|location|zone/), log: col(/logistic|requirement|note/) };
  if (ci.name < 0 || ci.start < 0 || ci.end < 0) throw new Error('Columns needed: Activity, Start, Finish (plus optional Subcontractor, Trade, Area, Logistics Requirements)');
  const acts = [], created = [];
  rows.slice(1).forEach((r, i) => {
    const name = String(r[ci.name] || '').trim(); const start = parseDateAny(r[ci.start]); const end = parseDateAny(r[ci.end]);
    if (!name || !start || !end) return;
    const subTxt = ci.sub >= 0 ? String(r[ci.sub] || '').trim() : '';
    const tradeTxt = ci.trade >= 0 ? String(r[ci.trade] || '').trim() : '';
    let s = subTxt && S.subcontractors.find(x => x.name.toLowerCase() === subTxt.toLowerCase() || x.name.toLowerCase().includes(subTxt.toLowerCase()) || subTxt.toLowerCase().includes(x.name.toLowerCase().split(' ')[0]));
    if (!s && tradeTxt) s = S.subcontractors.find(x => x.trade.toLowerCase().includes(tradeTxt.toLowerCase()) || tradeTxt.toLowerCase().includes(x.trade.toLowerCase().split(' ')[0]));
    if (!s && subTxt) {
      s = { id: nextId('S', S.subcontractors, 2), name: subTxt, trade: tradeTxt || 'TBC', contact: 'TBC', email: '', phone: '', works: name, operatives: 0, notes: 'Created from programme import – contact details required.', manualActions: [] };
      S.subcontractors.push(s); created.push(s.name);
    }
    const logs = ci.log >= 0 ? String(r[ci.log] || '').split(/[;|]/).map(x => x.trim()).filter(Boolean) : [];
    acts.push({ id: 'A' + String(i + 1).padStart(2, '0'), name, subId: s ? s.id : '', start, end: end < start ? start : end, area: ci.area >= 0 ? String(r[ci.area] || '') : '', progress: 0, logistics: logs, materials: [] });
  });
  if (!acts.length) throw new Error('No valid activities (check date formats – dd/mm/yyyy or yyyy-mm-dd)');
  S.activities = acts;
  S.programme = { source: source, windowStart: U.mondayOf(today()), loadedOn: today() };
  S.analysis = null;
  saveState(); rerender();
  toast(`Imported ${acts.length} activities from ${esc(source)}${created.length ? ` · ${created.length} new subcontractor record(s) created` : ''}. Run <b>Analyse Programme</b> next.`);
}
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load spreadsheet reader (offline?)')); document.head.appendChild(s); }); }
async function handleUpload(file) {
  const name = file.name, ext = name.split('.').pop().toLowerCase();
  try {
    if (ext === 'csv') importRows(parseCSV(await file.text()), name);
    else if (ext === 'xlsx' || ext === 'xls') {
      if (!window.XLSX) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
      importRows(rows, name);
    } else if (ext === 'pdf') {
      openModal({ title: 'PDF programme received', size: 'narrow', body: `<p style="margin-top:0"><b>${esc(name)}</b> (${Math.round(file.size / 1024)} KB)</p><div class="notice warn"><span class="ni">⚑</span><div>Extracting activities from PDF programmes (e.g. Asta / P6 / MS Project exports) is <b>simulated</b> in this demonstration. The preloaded demonstration activities will be used.</div></div><p class="small muted">For a real import, export the programme to CSV or Excel with Activity, Start and Finish columns.</p>`, foot: `<button class="btn btn-primary" data-action="pdfAccept" data-id="${esc(name)}">Continue with demonstration activities</button>` });
    } else throw new Error('Unsupported file type – use CSV, Excel or PDF');
  } catch (err) { toast('Import failed: ' + esc(err.message), 'err'); }
}
function sampleCsv() {
  const f = d => { const p = U.parse(d); return String(p.getDate()).padStart(2, '0') + '/' + String(p.getMonth() + 1).padStart(2, '0') + '/' + p.getFullYear(); };
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [['Activity', 'Subcontractor', 'Trade', 'Start', 'Finish', 'Area', 'Logistics Requirements'].join(',')]
    .concat(buildSeed(today()).activities.map(a => { const s = S.subcontractors.find(x => x.id === a.subId) || {}; return [q(a.name), q(s.name || ''), q(s.trade || ''), f(a.start), f(a.end), q(a.area), q(a.logistics.join('; '))].join(','); }));
  download('sample-lookahead-programme.csv', lines.join('\n'), 'text/csv');
}
function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- Simulated AI analysis ---------- */
function runAnalysis() {
  if (UI.analysisRunning) return;
  UI.analysisRunning = true;
  const steps = ['Reading four-week lookahead programme', 'Matching activities to subcontractors', 'Checking every operative’s guardroom booking', 'Checking every delivery vehicle’s booking', 'Looking for CC’d emails and logged calls', 'Generating chase list and actions'];
  openModal({ title: `${sparkle()} Checking bookings`, size: 'narrow', body: `<p class="small muted" style="margin-top:0">Cross-referencing ${S.activities.length} activities with ${S.subcontractors.length} subcontractors, ${S.personnel.length} operatives and ${S.deliveries.length} deliveries… <span class="tag sim">Simulated</span></p><ul class="steps">${steps.map((s, i) => `<li data-step="${i}"><span class="st"></span>${s}</li>`).join('')}</ul>` });
  let i = 0;
  const tick = () => {
    const lis = document.querySelectorAll('.steps li');
    if (!lis.length) { UI.analysisRunning = false; return; }
    if (i > 0) { lis[i - 1].className = 'done'; lis[i - 1].querySelector('.st').textContent = '✓'; }
    if (i < steps.length) { lis[i].className = 'run'; i++; setTimeout(tick, 420 + Math.random() * 260); return; }
    S.analysis = analyseProgramme();
    saveState(); UI.analysisRunning = false; closeModal();
    if (parseHash().page !== 'programme') location.hash = '#/programme';
    setTimeout(() => { rerender(); const el = document.getElementById('analysis-area'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
    toast(`Booking check complete – ${S.analysis.proposed.length} actions proposed.`);
  };
  tick();
}

function createDraft(subId, activityId) {
  const existing = S.emails.find(e => e.subId === subId && e.type !== 'chase' && (e.activityId || '') === (activityId || '') && ['Draft', 'Approved – not sent'].includes(e.status));
  if (existing) return existing;
  const a = activityId ? act(activityId) : nextActivity(subId);
  const g = generateEmail(subId, a ? a.id : '');
  const e = { id: nextId('EM-', S.emails), type: 'request', subId, activityId: a ? a.id : '', subject: g.subject, body: g.body, status: 'Draft', created: today(), sentAt: '', dueAt: '', reminders: 0, responseAt: '' };
  S.emails.push(e);
  return e;
}
function createChase(subId) {
  const existing = S.emails.find(e => e.subId === subId && e.type === 'chase' && ['Draft', 'Approved – not sent', 'Sent', 'Escalated'].includes(e.status));
  if (existing) return existing;
  const g = generateChase(subId);
  const e = { id: nextId('EM-', S.emails), type: 'chase', subId, activityId: '', subject: g.subject, body: g.body, items: g.items, status: 'Draft', created: today(), sentAt: '', dueAt: '', reminders: 0, responseAt: '' };
  S.emails.push(e);
  return e;
}
function sendEmail(e) {
  e.status = 'Sent'; e.sentAt = today(); e.dueAt = e.type === 'chase' ? U.add(today(), 1) : U.add(today(), S.settings.responseDays); e.reminders = 0;
  (e.items || []).forEach(i => { const r = rec(i.kind, i.id); if (r) r.chases = (r.chases || 0) + 1; });
  logComm(e.subId, 'out', 'Email', e.subject + ' (simulated send)');
}
function sendReminder(e) {
  e.reminders = (e.reminders || 0) + 1; e.lastReminder = today(); e.dueAt = U.add(today(), S.settings.reminderIntervalDays);
  logComm(e.subId, 'out', 'Email', `Reminder ${e.reminders}: ${e.subject} (simulated)`);
}
function escalate(e) {
  e.status = 'Escalated';
  const s = sub(e.subId);
  S.actions.push({ id: nextId('AC-', S.actions), text: `Phone ${s.contact} (${s.name}) – guardroom bookings unconfirmed after ${plural(e.reminders, 'reminder')}`, subId: e.subId, due: today(), priority: 'High', done: false, source: 'Escalation' });
  logComm(e.subId, 'note', 'System', `Escalated after ${e.reminders} reminders – phone call required`);
}
/* A simulated reply: the subcontractor forwards their guardroom booking with Reds10 in CC. */
function simulateReply(e) {
  const s = sub(e.subId), t = today();
  const items = (e.items && e.items.length ? e.items : needsConfirmation(21).filter(x => x.subId === e.subId).map(x => ({ kind: x.kind, id: x.id })))
    .filter(i => { const r = rec(i.kind, i.id); return r && (i.kind === 'person' ? pState(r) : dState(r)).key !== 'confirmed'; });
  if (items.length) pushCc(e.subId, items, `${s.contact} – ${s.name}`, (s.email || 'bookings@example'));
  e.status = 'Responded'; e.responseAt = t;
  S.inbox.push({ id: nextId('IN-', S.inbox), subId: e.subId, date: t, type: 'Reply', read: false, subject: 'RE: ' + e.subject, body: `Hi ${S.settings.managerName.split(' ')[0]},\n\nSorry for the delay. ${items.length ? `I've now booked ${plural(items.length, 'item')} with the guardroom and copied you in – you should have the CC.` : 'All our people and deliveries are booked.'}\n\nRegards,\n${s.contact}\n${s.name}\n\n(simulated reply)` });
  logComm(e.subId, 'in', 'Email', 'Reply received: ' + e.subject);
  S.actions.filter(x => x.source === 'Escalation' && x.subId === e.subId && !x.done).forEach(x => { x.done = true; });
  return items.length;
}
function pushCc(subId, items, fromName, from) {
  const names = items.map(i => itemName({ kind: i.kind, rec: rec(i.kind, i.id) }));
  const first = items.map(i => { const r = rec(i.kind, i.id); return i.kind === 'person' ? r.firstDay : r.date; }).sort()[0];
  const people = items.filter(i => i.kind === 'person').length, vans = items.length - people;
  const c = { id: nextId('CC-', S.ccInbox), subId, from, fromName, date: today(), time: new Date().toTimeString().slice(0, 5),
    subject: `Guardroom booking – ${subName(subId)} – ${[people ? plural(people, 'operative') : '', vans ? plural(vans, 'vehicle') : ''].filter(Boolean).join(', ')} from ${U.fmt(first)}`,
    body: `To: Guardroom bookings (fictional)\nCc: ${S.settings.ccAddress}\n\nPlease book the following for the HMS Collingwood accommodation project:\n\n${names.map(n => '• ' + n).join('\n')}\n\nIdentification (where needed) has been submitted through the approved process.\n\nRegards,\n${fromName}\n\n(simulated CC copy)`,
    matches: items, processed: false };
  S.ccInbox.push(c);
  return c;
}
function advanceClock() {
  S.clockOffset = (S.clockOffset || 0) + 1;
  let auto = 0;
  if (S.settings.autoReminders) reminderQueue().filter(q => !q.escalate).forEach(q => { sendReminder(q.e); auto++; });
  saveState(); rerender();
  const q = reminderQueue();
  toast(`Demo clock advanced to ${U.fmtLong(today())}.${auto ? ` ${plural(auto, 'reminder')} sent automatically.` : ''}${q.length ? ` ${plural(q.length, 'request')} in reminder queue.` : ''}`, 'warn');
}

/* ---------- Portal submission ---------- */
function submitPortal(form, id) {
  const s = sub(id), t = today(), d = formData(form);
  const lines = [];
  const ref = 'SUB-' + id + '-' + Date.now().toString(36).toUpperCase().slice(-5);
  const ccItems = [];

  activitiesOf(id).forEach(a => {
    if (d['act_' + a.id] === 'change' && d['actdate_' + a.id] && d['actdate_' + a.id] !== a.start) {
      const shift = U.diff(a.start, d['actdate_' + a.id]);
      a.start = U.add(a.start, shift); a.end = U.add(a.end, shift);
      lines.push(`${a.name} start moved to ${U.fmt(a.start)} – flagged on the lookahead`);
      S.actions.push({ id: nextId('AC-', S.actions), text: `Review ${s.name} proposed date change: ${a.name} → ${U.fmt(a.start)}`, subId: id, due: t, priority: 'Medium', done: false, source: 'Portal' });
    }
  });
  const ops = parseInt(d.operatives, 10);
  if (!isNaN(ops) && ops !== s.operatives) { lines.push(`Expected operatives updated ${s.operatives} → ${ops}`); s.operatives = ops; }

  // Existing operatives / deliveries – checkboxes only appear in FormData when ticked
  let upd = 0;
  personnelOf(id).forEach(p => {
    if (d['exb_' + p.id] && p.access === 'Not booked') { p.access = 'Booked'; upd++; }
    if (d['exc_' + p.id]) ccItems.push({ kind: 'person', id: p.id });
  });
  deliveriesOf(id).forEach(x => {
    const reg = (d['exr_' + x.id] || '').trim().toUpperCase();
    if (reg && reg !== x.reg) { x.reg = reg; lines.push(`${x.label}: registration ${reg} added`); }
    if (d['exdb_' + x.id] && x.guardroom !== 'Booked') { x.guardroom = 'Booked'; upd++; }
    if (d['exdc_' + x.id]) ccItems.push({ kind: 'delivery', id: x.id });
  });
  if (upd) lines.push(`${plural(upd, 'booking')} reported as made – shown as Unverified until the CC or call arrives`);

  let added = 0;
  [...form.querySelectorAll('#worker-rows tr')].forEach(tr => {
    const g = n => tr.querySelector(`[name="${n}"]`);
    const name = g('w_name').value.trim();
    if (!name) return;
    const booked = g('w_booked').checked;
    const p = { id: nextId('P', S.personnel), name, subId: id, trade: g('w_trade').value.trim() || s.trade, firstDay: g('w_first').value || t, access: booked ? 'Booked' : 'Not booked', induction: 'Not booked', cscs: 'Valid', expiry: '', idSubmitted: booked, notes: 'Added via subcontractor portal', proof: null, chases: 0 };
    S.personnel.push(p);
    if (booked && g('w_cc').checked) ccItems.push({ kind: 'person', id: p.id });
    added++;
  });
  if (added) lines.push(`${plural(added, 'operative')} added to the booking register`);

  let dAdded = 0;
  [...form.querySelectorAll('#del-rows tr')].forEach(tr => {
    const g = n => tr.querySelector(`[name="${n}"]`);
    if (!g('d_supplier').value.trim()) return;
    const vehicle = g('d_vehicle').value, booked = g('d_booked').checked;
    const a = activitiesOf(id).filter(x => x.end >= t).sort((x, y) => x.start.localeCompare(y.start))[0];
    const x = { id: nextId('DEL-', S.deliveries), subId: id, label: (g('d_materials').value.trim() || 'Materials').split(/[,(]/)[0].trim() + ' delivery', supplier: g('d_supplier').value.trim(), date: g('d_date').value || t, time: g('d_time').value || '09:00', materials: g('d_materials').value.trim(), vehicle, reg: g('d_reg').value.trim().toUpperCase() || 'TBC', guardroom: booked ? 'Booked' : 'Not booked', escort: /Articulated|Low loader/.test(vehicle), unloading: 'Manual', equipmentId: '', unloadBy: '', unloadConfirmed: true, storage: '', footprint: 0, requiredDate: a ? a.start : '', status: 'Awaiting confirmation', internalApproved: true, notes: 'Added via subcontractor portal', activityId: a ? a.id : '', bookedOn: t, proof: null, chases: 0 };
    S.deliveries.push(x);
    if (booked && g('d_cc').checked) ccItems.push({ kind: 'delivery', id: x.id });
    dAdded++;
  });
  if (dAdded) lines.push(`${plural(dAdded, 'delivery', 'deliveries')} added to the booking register`);
  if (ccItems.length) {
    const c = pushCc(id, ccItems, `${d.by || s.contact} – ${s.name}`, s.email || 'bookings@example');
    lines.push(`CC’d booking email for ${plural(ccItems.length, 'item')} arrived in the Reds10 CC inbox (${c.id}) – ready to accept as proof`);
  }
  lines.push('Mandatory CC rule acknowledged');
  if (d.notes) lines.push('Notes passed to the logistics manager');

  S.emails.filter(e => e.subId === id && e.type !== 'chase' && ['Sent', 'Escalated'].includes(e.status)).forEach(e => { e.status = 'Responded'; e.responseAt = t; });
  S.inbox.push({ id: nextId('IN-', S.inbox), subId: id, date: t, type: 'Portal submission', read: false, subject: `Portal submission from ${s.name} (${ref})`, body: `Submitted by ${d.by || s.contact} (${d.role || ''}) via the subcontractor portal.\n\n• ${lines.join('\n• ')}${d.notes ? `\n\nNotes:\n${d.notes}` : ''}` });
  logComm(id, 'in', 'Portal', `Portal submission ${ref}: ${lines.length} update(s)`);
  S._lastPortal = { ref, lines };
  saveState();
  location.hash = `#/portal/${id}?done=${ref}`;
}

/* ---------- Weekly report ---------- */
function printReport() {
  document.getElementById('print-root').innerHTML = weeklyReportHTML();
  document.body.classList.add('printing');
  setTimeout(() => { window.print(); document.body.classList.remove('printing'); }, 100);
}
function downloadReport() {
  const css = `body{font-family:Inter,Arial,sans-serif;padding:24px;color:#111}.report{max-width:900px;margin:0 auto}.report h1{font-size:22px;margin:4px 0}.report h2{font-size:15px;margin:18px 0 8px;border-bottom:2px solid #D6102D;padding-bottom:4px}.report table{width:100%;border-collapse:collapse;font-size:12px}.report th,.report td{border:1px solid #ccc;padding:5px 7px;text-align:left;vertical-align:top}.report th{background:#f1f1f1}.rk{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.rk div{border:1px solid #ccc;border-radius:6px;padding:8px;font-size:12px}.rk b{display:block;font-size:20px}`;
  download(`weekly-logistics-report-${today()}.html`, `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Weekly Guardroom Booking Report (concept prototype)</title><style>${css}</style></head><body>${weeklyReportHTML()}</body></html>`, 'text/html');
  toast('Weekly report downloaded.');
}
function exportCsv() {
  const all = S.weeks.concat([currentWeekStats()]);
  const lines = ['Week commencing,Booking readiness %,Operatives confirmed before start %,Deliveries proven %,CC compliance %,Failed deliveries,Operatives refused,Lost labour hours,Estimated avoidable cost GBP']
    .concat(all.map(w => [w.week, w.readiness, w.approved, w.booked, w.cc || 0, w.failed, w.accessFail, w.lostHours, Math.round(w.cost)].join(',')));
  download(`guardroom-booking-performance-${today()}.csv`, lines.join('\n'), 'text/csv');
}

/* ---------- Click actions ---------- */
const A = {
  go: el => { closeModal(); go(el.dataset.href); },
  toggleNav: () => document.body.classList.toggle('nav-open'),
  closeNav: () => document.body.classList.remove('nav-open'),
  closeModal, modalBg: (el, e) => { if (e.target === el) closeModal(); },
  resetDemo: el => {
    if (!el.dataset.confirmed) return confirmModal('Reset demonstration data?', 'All changes you have made (records, emails, submissions) will be discarded and the demo will be re-seeded relative to today.', 'resetDemo', '');
    resetState(); UI.gateDay = null; UI.inboxSel = null; UI.ccSel = null; closeModal(); go('#/dashboard'); toast('Demonstration data reset.');
  },
  kpi: el => kpiModal(el.dataset.kpi),
  allAlerts: () => { const iss = issues(); openModal({ title: `All alerts (${iss.length})`, size: 'wide', body: `<div class="alert-list" style="margin:-18px -20px">${iss.map(alertRow).join('')}</div>` }); },
  gateDay: el => { UI.gateDay = el.dataset.day; rerender(); },
  weeklyReport: () => openModal({ title: 'Weekly guardroom booking report', size: 'wide', body: weeklyReportHTML(), foot: `<button class="btn" data-action="downloadReport">Download</button><button class="btn" data-action="printNow">Print</button><button class="btn btn-primary" data-action="closeModal">Close</button>` }),
  printNow: printReport, downloadReport, exportCsv,
  analyse: runAnalysis,
  selAll: () => document.querySelectorAll('#proposed input').forEach(c => { c.checked = true; }),
  addProposed: () => {
    const picked = [...document.querySelectorAll('#proposed input:checked')].map(c => S.analysis.proposed[+c.dataset.i]).filter(p => !S.actions.some(a => a.text === p.text));
    if (!picked.length) return toast('Select at least one action not already in the action list.', 'warn');
    picked.forEach(p => S.actions.push({ id: nextId('AC-', S.actions), text: p.text, subId: p.subId, due: p.due, priority: p.priority, done: false, source: 'AI analysis' }));
    commit(`${plural(picked.length, 'action')} added to the outstanding action list.`);
  },
  draftProposed: () => {
    const picked = [...document.querySelectorAll('#proposed input:checked')].map(c => S.analysis.proposed[+c.dataset.i]).filter(p => p.subId && ['email', 'chase'].includes(p.kind));
    const subs = [...new Map(picked.map(p => [p.subId + p.kind, p])).values()];
    if (!subs.length) return toast('No selected actions need a subcontractor email.', 'warn');
    subs.forEach(p => (p.kind === 'chase' ? createChase(p.subId) : createDraft(p.subId, p.ref)));
    saveState(); UI.chaseTab = 'drafts'; go('#/chasing');
    toast(`${plural(subs.length, 'email')} drafted – review and approve below.`);
  },
  shiftWindow: el => { const n = +el.dataset.n; S.programme.windowStart = n === 0 ? U.mondayOf(today()) : U.add(S.programme.windowStart, n); saveState(); rerender(); },
  sampleCsv,
  useDemoProgramme: el => {
    if (!el.dataset.confirmed) return confirmModal('Use demonstration programme?', 'This replaces the current lookahead activities with the preloaded demonstration programme.', 'useDemoProgramme', '', false);
    const seed = buildSeed(S.seededOn);
    S.activities = seed.activities; S.programme = seed.programme; S.analysis = null;
    seed.subcontractors.forEach(s => { if (!sub(s.id)) S.subcontractors.push(s); });
    commit('Demonstration programme loaded.');
  },
  pdfAccept: el => { const seed = buildSeed(S.seededOn); S.activities = seed.activities; S.programme = { source: el.dataset.id + ' (PDF – simulated extraction)', windowStart: seed.programme.windowStart, loadedOn: today() }; S.analysis = null; commit('Programme loaded (simulated PDF extraction).'); },
  editActivity: el => activityForm(el.dataset.id),
  deleteActivity: el => {
    if (!el.dataset.confirmed) return confirmModal('Delete activity?', esc((act(el.dataset.id) || {}).name), 'deleteActivity', el.dataset.id);
    S.activities = S.activities.filter(a => a.id !== el.dataset.id); commit('Activity deleted.');
  },
  editSub: el => subForm(el.dataset.id),
  openSub: el => go('#/subcontractors/' + el.dataset.id),
  deleteSub: el => {
    const s = sub(el.dataset.id);
    if (!el.dataset.confirmed) return confirmModal('Remove subcontractor?', `Remove <b>${esc(s.name)}</b>? Their ${plural(personnelOf(s.id).length, 'operative')} and ${plural(deliveriesOf(s.id).length, 'delivery', 'deliveries')} will also be removed and linked programme activities set to unassigned.`, 'deleteSub', s.id);
    S.subcontractors = S.subcontractors.filter(x => x.id !== s.id);
    S.personnel = S.personnel.filter(p => p.subId !== s.id);
    S.deliveries = S.deliveries.filter(d => d.subId !== s.id);
    S.emails = S.emails.filter(e => e.subId !== s.id);
    S.activities.forEach(a => { if (a.subId === s.id) a.subId = ''; });
    saveState(); closeModal(); go('#/subcontractors'); toast(`${esc(s.name)} removed.`);
  },
  editPerson: el => personForm(el.dataset.id, el.dataset.sub),
  deletePerson: el => {
    if (!el.dataset.confirmed) return confirmModal('Remove operative?', esc((per(el.dataset.id) || {}).name) + ' will be removed from the access register.', 'deletePerson', el.dataset.id);
    S.personnel = S.personnel.filter(p => p.id !== el.dataset.id); commit('Operative removed.');
  },
  persTab: el => { UI.persTab = el.dataset.tab; rerender(); },
  clearPf: () => { UI.pf = { q: '', sub: '', state: '', upcoming: true }; rerender(); },
  editDelivery: el => deliveryForm(el.dataset.id, el.dataset.sub),
  deleteDelivery: el => {
    if (!el.dataset.confirmed) return confirmModal('Delete delivery booking?', el.dataset.id + ' will be removed from the register.', 'deleteDelivery', el.dataset.id);
    S.deliveries = S.deliveries.filter(d => d.id !== el.dataset.id); commit('Delivery deleted.');
  },
  rescheduleDelivery: el => {
    const d = del(el.dataset.id);
    openModal({ title: `Reschedule ${d.id} – ${esc(d.label)}`, size: 'narrow', body: `<form id="mf2" data-submit="reschedule" data-id="${d.id}"><div class="form-grid">${field('New date', inp('date', d.date, 'date', 'required'))}${field('New time', inp('time', d.time, 'time', 'required'))}${field('Reason', inp('reason', '', 'text', 'placeholder="e.g. supplier delay"'), 'full')}</div><p class="small muted">The guardroom booking will need to be re-made and the subcontractor notified.</p></form>`, foot: `<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf2">Reschedule</button>` });
  },
  delTab: el => { UI.delTab = el.dataset.tab; rerender(); },
  clearDf: () => { UI.df = { q: '', sub: '', state: '', range: 'upcoming' }; rerender(); },
  toggleAction: el => { const a = S.actions.find(x => x.id === el.dataset.id); a.done = !a.done; saveState(); const modalOpen = !!document.querySelector('.modal'); if (modalOpen) { updateChrome(); } else rerender(); toast(a.done ? 'Action completed.' : 'Action reopened.'); },
  addAction: el => openModal({ title: 'Add action', size: 'narrow', body: `<form id="mf2" data-submit="action"><div class="form-grid">${field('Action', inp('text', '', 'text', 'required'), 'full')}${field('Subcontractor', `<select name="subId">${subOptions(el.dataset.sub, 'None')}</select>`, 'full')}${field('Due', inp('due', today(), 'date', 'required'))}${field('Priority', sel('priority', ['High', 'Medium', 'Low'], 'Medium'))}</div></form>`, foot: `<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf2">Add</button>` }),
  logCall: el => openModal({ title: 'Log communication', size: 'narrow', body: `<form id="mf2" data-submit="note" data-id="${el.dataset.sub}"><div class="form-grid">${field('Channel', sel('channel', ['Phone', 'Email', 'Meeting', 'Site visit'], 'Phone'))}${field('Direction', sel('dir', ['out', 'in'], 'out'))}${field('Summary', `<textarea name="subject" required></textarea>`, 'full')}</div></form>`, foot: `<button class="btn" data-action="closeModal">Cancel</button><button class="btn btn-primary" form="mf2">Save</button>` }),
  draftEmail: el => { const e = createDraft(el.dataset.id, el.dataset.extra || ''); saveState(); emailModal(e.id); },
  draftAll: () => { const c = commsCandidates(); c.forEach(a => createDraft(a.subId, a.id)); commit(`${plural(c.length, 'booking request')} drafted for review.`); },
  draftChase: el => { const e = createChase(el.dataset.id); saveState(); emailModal(e.id); },
  draftAllChases: () => {
    const cl = chaseList().filter(c => !c.open);
    if (!cl.length) return toast('Nothing new to chase – existing chases are already drafted or sent.', 'warn');
    cl.forEach(c => createChase(c.subId));
    saveState(); closeModal(); UI.chaseTab = 'drafts'; go('#/chasing');
    toast(`${plural(cl.length, 'chase email')} drafted – review and approve. Nothing is sent until you do.`);
  },
  recordProof: el => proofModal(el.dataset.id, el.dataset.extra || ''),
  clearProof: el => {
    const [kind, id] = el.dataset.id.split(':'); const r = rec(kind, id);
    r.proof = null; commit(`Proof cleared – ${esc(kind === 'person' ? r.name : r.label)} is now unverified.`, 'warn');
  },
  openCc: el => { UI.ccSel = el.dataset.id; rerender(); },
  acceptCc: el => {
    const c = S.ccInbox.find(x => x.id === el.dataset.id);
    const n = applyProof(c.matches, 'CC email', 'CC from ' + c.from + ' · ' + U.fmt(c.date));
    c.processed = true; c.result = `Accepted – ${plural(n, 'booking')}`;
    logComm(c.subId, 'in', 'CC email', `CC’d guardroom booking accepted as proof (${plural(n, 'item')})`);
    commit(`✓ ${plural(n, 'booking')} confirmed from CC’d email.`);
  },
  matchCc: el => proofModal('', '', el.dataset.id),
  dismissCc: el => {
    const c = S.ccInbox.find(x => x.id === el.dataset.id);
    if (!el.dataset.confirmed) return confirmModal('Dismiss CC email?', 'It will be kept for the record but not used as proof for any booking.', 'dismissCc', c.id, false);
    c.processed = true; c.result = 'Dismissed'; commit('CC email dismissed.');
  },
  simulateCc: () => {
    const x = needsConfirmation(21).find(i => !S.ccInbox.some(c => !c.processed && c.matches.some(m => m.id === i.id)));
    if (!x) return toast('Nothing outstanding to simulate a CC for.', 'warn');
    const same = needsConfirmation(21).filter(i => i.subId === x.subId && i.kind === x.kind && i.date === x.date).map(i => ({ kind: i.kind, id: i.id }));
    const s = sub(x.subId);
    const c = pushCc(x.subId, same, x.kind === 'delivery' ? `${x.rec.supplier} – transport` : `${s.contact} – ${s.name}`, x.kind === 'delivery' ? 'transport@' + x.rec.supplier.toLowerCase().replace(/[^a-z]/g, '') + '.example' : s.email);
    UI.ccSel = c.id; saveState(); go('#/confirmations');
    toast(`New CC’d booking email from ${esc(s.name)} – auto-matched to ${plural(same.length, 'booking')}.`);
  },
  reviewEmail: el => emailModal(el.dataset.id),
  sendEmail: el => { const e = S.emails.find(x => x.id === el.dataset.id); sendEmail(e); commit(`Email to ${esc(subName(e.subId))} marked as sent (simulated – not actually sent). Response due ${U.fmt(e.dueAt)}.`); },
  simulateReply: el => { const e = S.emails.find(x => x.id === el.dataset.id); const n = simulateReply(e); commit(`Reply from ${esc(subName(e.subId))} received (simulated).${n ? ` Their CC’d booking for ${plural(n, 'item')} is in the <a href="#/confirmations">CC inbox</a>.` : ''}`); },
  sendReminder: el => { const e = S.emails.find(x => x.id === el.dataset.id); sendReminder(e); commit(`Reminder ${e.reminders} sent to ${esc(subName(e.subId))} (simulated).`); },
  escalate: el => { const e = S.emails.find(x => x.id === el.dataset.id); escalate(e); commit(`Escalated – phone ${esc(sub(e.subId).contact)} on ${esc(sub(e.subId).phone)} and log the call.`, 'warn'); },
  processQueue: () => { const q = reminderQueue(); let r = 0, x = 0; q.forEach(i => { if (i.escalate) { escalate(i.e); x++; } else { sendReminder(i.e); r++; } }); commit(`${plural(r, 'reminder')} sent, ${plural(x, 'request')} escalated (simulated).`); },
  chaseTab: el => { UI.chaseTab = el.dataset.tab; if (parseHash().page !== 'chasing') go('#/chasing'); else rerender(); },
  openInbox: el => { UI.inboxSel = el.dataset.id; rerender(); },
  advanceClock, resetClock: () => { S.clockOffset = 0; saveState(); rerender(); toast('Demo clock reset to today.'); },
  addRow: el => { const tpl = document.getElementById('tpl-' + el.dataset.kind); document.getElementById(el.dataset.target).insertAdjacentHTML('beforeend', tpl.innerHTML); },
  removeRow: el => el.closest('tr').remove(),
};

/* ---------- Change / input handlers ---------- */
const CH = {
  setAccess: el => {
    const p = per(el.dataset.id); p.access = el.value;
    if (el.value === 'Not booked') p.proof = null;
    if (el.value === 'Approved' && !p.expiry) p.expiry = U.add(today(), 180);
    saveState(); rerender();
    const st = pState(p);
    toast(`${esc(p.name)}: ${el.value.toLowerCase()}.${st.key === 'unverified' ? ' <b>Still unverified</b> – record the CC or call as proof.' : ''}`, st.key === 'unverified' ? 'warn' : '');
  },
  setGuard: el => {
    const d = del(el.dataset.id); d.guardroom = el.value;
    if (el.value === 'Not booked') d.proof = null;
    saveState(); rerender();
    toast(`${d.id}: guardroom ${el.value.toLowerCase()}.${dState(d).key === 'unverified' ? ' <b>Still unverified</b> – record the CC or call as proof.' : ''}`, dState(d).key === 'unverified' ? 'warn' : '');
  },
  setDStatus: el => { const d = del(el.dataset.id); d.status = el.value; if (el.value === 'Failed delivery') logComm(d.subId, 'note', 'System', `${d.label} (${d.id}) recorded as failed delivery`); saveState(); rerender(); toast(`${d.id} → ${el.value}.`, el.value === 'Failed delivery' ? 'err' : ''); },
  uploadProgramme: el => { if (el.files[0]) handleUpload(el.files[0]); el.value = ''; },
};
function setFilter(key, val) { const [o, k] = key.split('.'); UI[o][k] = val; }

/* ---------- Submit handlers ---------- */
const F = {
  sub: (form, d) => {
    const id = form.dataset.id;
    const vals = { name: d.name.trim(), trade: d.trade.trim(), contact: d.contact, email: d.email, phone: d.phone, works: d.works, operatives: parseInt(d.operatives, 10) || 0, notes: d.notes };
    if (id) Object.assign(sub(id), vals); else { const n = Object.assign({ id: nextId('S', S.subcontractors, 2), manualActions: [] }, vals); S.subcontractors.push(n); saveState(); closeModal(); go('#/subcontractors/' + n.id); return toast('Subcontractor added.'); }
    commit('Subcontractor saved.');
  },
  activity: (form, d) => {
    const id = form.dataset.id;
    const vals = { name: d.name, subId: d.subId, start: d.start, end: d.end < d.start ? d.start : d.end, area: d.area, progress: Math.max(0, Math.min(100, parseInt(d.progress, 10) || 0)), logistics: d.logistics.split('\n').map(x => x.trim()).filter(Boolean), materials: d.materials.split(',').map(x => x.trim()).filter(Boolean) };
    if (id) Object.assign(act(id), vals); else S.activities.push(Object.assign({ id: nextId('A', S.activities, 2) }, vals));
    commit('Programme activity saved – risks recalculated.');
  },
  person: (form, d) => {
    const id = form.dataset.id;
    const vals = { name: d.name, subId: d.subId, trade: d.trade, firstDay: d.firstDay, access: d.access, expiry: d.expiry, notes: d.notes };
    if (id) { Object.assign(per(id), vals); if (vals.access === 'Not booked') per(id).proof = null; } else S.personnel.push(Object.assign({ id: nextId('P', S.personnel), induction: 'Not booked', cscs: 'Valid', proof: null, chases: 0 }, vals));
    commit('Operative saved.');
  },
  delivery: (form, d) => {
    const id = form.dataset.id;
    const vals = { subId: d.subId, supplier: d.supplier, label: d.label || (d.materials || 'Materials').split(/[,(]/)[0] + ' delivery', materials: d.materials, date: d.date, time: d.time, vehicle: d.vehicle, reg: (d.reg || 'TBC').toUpperCase(), activityId: d.activityId, unloading: d.unloading, status: d.status, guardroom: d.guardroom, escort: !!d.escort, internalApproved: !!d.internalApproved, notes: d.notes };
    const cur = id ? del(id) : null;
    if (vals.guardroom === 'Not booked' && cur) cur.proof = null;
    const proven = cur && proofOf(cur) && vals.guardroom === 'Booked';
    if (vals.status === 'Confirmed' && !proven) { vals.status = 'Awaiting confirmation'; toast('Status held at "Awaiting confirmation" – a delivery is only confirmed once the guardroom booking is proven.', 'warn'); }
    if (id) Object.assign(cur, vals); else { const n = Object.assign({ id: nextId('DEL-', S.deliveries), bookedOn: today(), proof: null, chases: 0, unloadConfirmed: true, footprint: 0, storage: '', equipmentId: '' }, vals); S.deliveries.push(n); }
    const flags = deliveryFlags(id ? del(id) : S.deliveries[S.deliveries.length - 1]);
    commit(`Delivery saved.${flags.length ? ` ${plural(flags.length, 'issue')} detected.` : ' No issues detected.'}`, flags.length ? 'warn' : '');
  },
  reschedule: (form, d) => {
    const x = del(form.dataset.id);
    const old = `${U.fmt(x.date)} ${x.time}`;
    x.date = d.date; x.time = d.time; x.guardroom = 'Not booked'; x.proof = null; if (['Confirmed', 'Failed delivery'].includes(x.status)) x.status = 'Awaiting confirmation';
    x.notes = (x.notes ? x.notes + '\n' : '') + `Rescheduled from ${old}${d.reason ? ' – ' + d.reason : ''}.`;
    logComm(x.subId, 'out', 'Email', `${x.label} rescheduled to ${U.fmt(x.date)} ${x.time} – subcontractor notified (simulated)`);
    commit(`${x.id} rescheduled to ${U.fmt(x.date)} ${x.time}. The guardroom booking must be re-made – with Reds10 CC’d.`, 'warn');
  },
  action: (form, d) => { S.actions.push({ id: nextId('AC-', S.actions), text: d.text, subId: d.subId, due: d.due, priority: d.priority, done: false, source: 'Manual' }); commit('Action added.'); },
  note: (form, d) => { logComm(form.dataset.id, d.dir, d.channel, d.subject); commit('Communication logged.'); },
  proof: (form, d) => {
    const items = (d.items === undefined ? [] : Array.isArray(d.items) ? d.items : [d.items]).map(v => { const [kind, id] = v.split(':'); return { kind, id }; });
    if (!items.length) return toast('Tick at least one operative or vehicle this confirms.', 'warn');
    const ccId = form.dataset.cc, method = d.method || 'CC email';
    const cc = ccId ? S.ccInbox.find(c => c.id === ccId) : null;
    const subId = rec(items[0].kind, items[0].id).subId;
    const ref = d.ref || (cc ? 'CC from ' + cc.from + ' · ' + U.fmt(cc.date) : method === 'Phone call' ? 'Call – ' + (d.caller || 'subcontractor') : 'CC email');
    const n = applyProof(items, method, ref, d.note);
    if (cc) { cc.matches = items; cc.processed = true; cc.result = `Matched – ${plural(n, 'booking')}`; }
    if (method === 'Phone call') S.calls.push({ id: nextId('CL-', S.calls), subId, date: today(), caller: d.caller || '', items, ref: d.ref || '', note: d.note || '' });
    logComm(subId, 'in', method === 'Phone call' ? 'Phone' : 'CC email', `Guardroom booking confirmed by ${method.toLowerCase()} (${plural(n, 'item')})`);
    commit(`✓ ${plural(n, 'booking')} confirmed by ${method.toLowerCase()}.`);
  },
  email: (form, d, submitter) => {
    const e = S.emails.find(x => x.id === form.dataset.id);
    const op = submitter ? submitter.value : 'save';
    if (op === 'discard') { S.emails = S.emails.filter(x => x !== e); return commit('Draft discarded.'); }
    e.subject = d.subject; e.body = d.body;
    if (op === 'approve') { e.status = 'Approved – not sent'; return commit('Email approved – ready to send.'); }
    if (op === 'send') { sendEmail(e); return commit(`Email to ${esc(subName(e.subId))} sent (simulated – <b>no email actually sent</b>). Response due ${U.fmt(e.dueAt)}.`); }
    commit('Draft saved.');
  },
  settings: (form, d) => {
    const st = S.settings;
    ['responseDays', 'reminderIntervalDays', 'escalateAfter', 'bookingDeadlineHours', 'accessLeadDays', 'chaseDays', 'labourRate', 'failedDeliveryCost'].forEach(k => { if (d[k] !== undefined && d[k] !== '') st[k] = Math.max(0, parseInt(d[k], 10)); });
    ['managerName', 'ccAddress', 'logisticsPhone'].forEach(k => { if (d[k]) st[k] = d[k].trim(); });
    st.autoReminders = !!d.autoReminders;
    commit('Settings saved – deadlines and alerts recalculated.');
  },
  portal: form => submitPortal(form, form.dataset.id),
};

/* ---------- Global search ---------- */
function globalSearch(q) {
  const box = document.getElementById('search-results');
  q = q.trim().toLowerCase();
  if (q.length < 2) { box.classList.remove('open'); box.innerHTML = ''; return; }
  const res = [];
  S.subcontractors.forEach(s => { if ([s.name, s.trade, s.contact].join(' ').toLowerCase().includes(q)) res.push({ type: 'Subcontractor', title: s.name, sub: s.trade, href: '#/subcontractors/' + s.id }); });
  S.personnel.forEach(p => { if ([p.name, p.trade].join(' ').toLowerCase().includes(q)) res.push({ type: 'Operative', title: p.name, sub: `${subName(p.subId)} · ${pState(p).label}`, href: '#/personnel?q=' + encodeURIComponent(p.name) }); });
  S.deliveries.forEach(d => { if ([d.id, d.label, d.supplier, d.materials, d.reg].join(' ').toLowerCase().includes(q)) res.push({ type: 'Delivery', title: `${d.id} · ${d.label}`, sub: `${U.fmt(d.date)} ${d.time} · ${dState(d).label}`, href: '#/deliveries?id=' + d.id }); });
  S.activities.forEach(a => { if (a.name.toLowerCase().includes(q)) res.push({ type: 'Activity', title: a.name, sub: `${subName(a.subId)} · ${U.fmt(a.start)}`, href: '#/programme' }); });
  box.innerHTML = res.slice(0, 12).map(r => `<a class="sr-item" href="${r.href}"><span class="sr-type">${r.type}</span><span><div class="strong">${esc(r.title)}</div><div class="small muted">${esc(r.sub)}</div></span></a>`).join('') || '<div class="sr-item muted">No matches</div>';
  box.classList.add('open');
}

/* ---------- Wiring ---------- */
document.addEventListener('click', e => {
  const sr = document.getElementById('search-results');
  if (!e.target.closest('.search')) sr.classList.remove('open');
  if (e.target.closest('.sr-item')) { sr.classList.remove('open'); document.getElementById('global-search').value = ''; }
  if (e.target.closest('.nav-link')) document.body.classList.remove('nav-open');
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = A[el.dataset.action];
  if (!fn) return;
  if (el.dataset.action === 'modalBg') { if (e.target === el) closeModal(); return; }
  if (el.tagName === 'A' && el.getAttribute('href')) { if (el.dataset.action === 'closeModal') closeModal(); return; }
  if (el.type === 'checkbox' && el.dataset.action === 'toggleAction') { fn(el, e); return; }
  if (el.tagName !== 'INPUT') e.preventDefault();
  e.stopPropagation();
  fn(el, e);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const key = el.dataset.change;
  if (key.includes('.')) { setFilter(key, el.type === 'checkbox' ? el.checked : el.value); rerender(); return; }
  if (CH[key]) CH[key](el, e);
});
let inputTimer;
document.addEventListener('input', e => {
  if (e.target.id === 'global-search') return globalSearch(e.target.value);
  const el = e.target.closest('[data-input]');
  if (!el) return;
  clearTimeout(inputTimer);
  inputTimer = setTimeout(() => {
    const key = el.dataset.input, pos = el.selectionStart;
    setFilter(key, el.value);
    rerender();
    const n = document.querySelector(`[data-input="${key}"]`);
    if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) { /* ignore */ } }
  }, 180);
});
document.addEventListener('submit', e => {
  const form = e.target.closest('[data-submit]');
  if (!form) return;
  e.preventDefault();
  const h = F[form.dataset.submit];
  if (h) h(form, formData(form), e.submitter);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); document.body.classList.remove('nav-open'); } });
window.addEventListener('hashchange', () => { closeModal(); render(); });
window.addEventListener('afterprint', () => document.body.classList.remove('printing'));

loadState();
render();
