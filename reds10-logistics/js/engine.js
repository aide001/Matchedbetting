/* State, persistence and the rules engine.
 * Focus: every operative and every delivery must be booked in with the guardroom by the
 * subcontractor, and Reds10 must hold PROOF of that booking – the booking email with Reds10
 * CC'd (mandatory), or a logged confirmation call. Bookings without proof count as NOT booked. */
'use strict';

const STORE_KEY = 'reds10-logistics-intelligence';
let S = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === DATA_VERSION) { S = parsed; return; }
    }
  } catch (e) { /* storage unavailable – fall through to seed */ }
  S = buildSeed(U.iso(new Date()));
  saveState();
}
function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
function resetState() { S = buildSeed(U.iso(new Date())); saveState(); }

function today() { return U.add(U.iso(new Date()), S.clockOffset || 0); }
function horizon(n) { return U.add(today(), n); }
const WEEK = 7;

/* ---------- Lookups ---------- */
const sub = id => S.subcontractors.find(s => s.id === id);
const subName = id => (sub(id) || {}).name || 'Unassigned';
const act = id => S.activities.find(a => a.id === id);
const del = id => S.deliveries.find(d => d.id === id);
const per = id => S.personnel.find(p => p.id === id);
const area = id => S.areas.find(a => a.id === id);
const equip = id => S.equipment.find(e => e.id === id);
const personnelOf = id => S.personnel.filter(p => p.subId === id);
const deliveriesOf = id => S.deliveries.filter(d => d.subId === id);
const activitiesOf = id => S.activities.filter(a => a.subId === id);
const emailsOf = id => S.emails.filter(e => e.subId === id);
const rec = (kind, id) => (kind === 'person' ? per(id) : del(id));

const GSTAT = ['Not booked', 'Booked', 'Approved', 'Rejected', 'Expired'];
const INDUCTION = ['Not booked', 'Requested', 'Booked', 'Completed'];
const CSCS = ['Valid', 'Pending', 'Expired', 'N/A'];
const DSTATUS = ['Proposed', 'Awaiting confirmation', 'Confirmed', 'Arrived', 'Completed', 'Cancelled', 'Failed delivery'];
const GUARD = ['Not booked', 'Booked'];
const VEHICLES = ['Van (3.5t)', 'Rigid 7.5t', 'Rigid 18t', 'Rigid 18t (HIAB)', 'Rigid 26t', 'Rigid 26t (HIAB)', 'Tipper 26t', 'Articulated (16.5m)', 'Low loader'];
const UNLOADING = ['Manual', 'Pallet truck', 'Forklift', 'Telehandler', 'Tipped', 'Crane'];
const ACTIVE_D = ['Proposed', 'Awaiting confirmation', 'Confirmed'];

function statusClass(s) {
  const map = {
    green: ['Approved', 'Confirmed', 'Completed', 'Booked', 'Responded', 'Valid', 'Done', 'Available', 'Ready', 'Matched'],
    amber: ['Awaiting confirmation', 'Pending', 'Proposed', 'Requested', 'Sent', 'Awaiting response', 'Draft', 'Approved – not sent', 'At risk', 'Partial', 'Medium', 'Unverified'],
    red: ['Not booked', 'Rejected', 'Expired', 'Failed delivery', 'Overdue', 'Escalated', 'Action required', 'Workforce outstanding', 'High', 'Not confirmed', 'Unmatched'],
    blue: ['Arrived', 'In progress', 'Low'],
    grey: ['Cancelled', 'N/A', 'Not started', 'Complete'],
  };
  for (const k in map) if (map[k].includes(s)) return k;
  return 'grey';
}
const pill = (s, label) => `<span class="pill ${statusClass(s)}">${esc(label || s)}</span>`;

/* ---------- Booking proof ---------- */
function proofOf(r) { return r && r.proof && r.proof.method ? r.proof : null; }
function pState(p) {
  if (p.access === 'Rejected') return { key: 'rejected', label: 'Rejected by guardroom', cls: 'red' };
  if (p.access === 'Expired') return { key: 'expired', label: 'Access expired', cls: 'red' };
  if (p.access === 'Not booked') return { key: 'notbooked', label: 'Not booked', cls: 'red' };
  if (!proofOf(p)) return { key: 'unverified', label: 'Unverified – no CC or call', cls: 'amber' };
  return { key: 'confirmed', label: p.access === 'Approved' ? 'Approved' : 'Booked – confirmed', cls: 'green' };
}
function dState(d) {
  if (!ACTIVE_D.includes(d.status)) return { key: 'closed', label: d.status, cls: statusClass(d.status) };
  if (d.guardroom !== 'Booked') return { key: 'notbooked', label: 'Not booked', cls: 'red' };
  if (!proofOf(d)) return { key: 'unverified', label: 'Unverified – no CC or call', cls: 'amber' };
  return { key: 'confirmed', label: 'Booked – confirmed', cls: 'green' };
}
const stateOf = x => (x.kind === 'person' ? pState(x.rec) : dState(x.rec));
function proofBadge(r) {
  const p = proofOf(r);
  if (!p) return '<span class="t-sub" style="color:var(--bad);font-weight:600">No proof held</span>';
  return `<span class="t-sub">${p.method === 'CC email' ? '✉ CC’d email' : '☎ Phone call'} · ${U.short(p.date)}</span>`;
}
function statePill(st) { return `<span class="pill ${st.cls}">${esc(st.label)}</span>`; }

/** Hours from "now" (demo clock) to an arrival date/time. */
function hoursTo(date, time) {
  const tgt = U.parse(date);
  const [h, m] = String(time || '07:30').split(':').map(Number);
  tgt.setHours(h || 0, m || 0, 0, 0);
  const now = new Date(Date.now() + (S.clockOffset || 0) * 864e5);
  return (tgt - now) / 36e5;
}
function deadlineLeft(date, time) { return hoursTo(date, time) - S.settings.bookingDeadlineHours; }
function fmtLeft(h) {
  if (h <= 0) return 'booking deadline passed';
  if (h < 24) return Math.round(h) + 'h to booking deadline';
  return Math.floor(h / 24) + 'd ' + Math.round(h % 24) + 'h to booking deadline';
}

/** Everything due through the gate in a window: new operatives (first day) and deliveries. */
function arrivals(days = WEEK, from) {
  const t = from || today(), h = U.add(today(), days);
  const people = S.personnel.filter(p => p.firstDay >= t && p.firstDay <= h).map(p => ({ kind: 'person', rec: p, id: p.id, subId: p.subId, date: p.firstDay, time: '07:30' }));
  const dels = S.deliveries.filter(d => ACTIVE_D.includes(d.status) && d.date >= t && d.date <= h).map(d => ({ kind: 'delivery', rec: d, id: d.id, subId: d.subId, date: d.date, time: d.time }));
  return people.concat(dels).map(x => Object.assign(x, { state: stateOf(x) })).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
function needsConfirmation(days = 14) {
  return arrivals(days).filter(x => x.state.key !== 'confirmed').map(x => {
    const left = deadlineLeft(x.date, x.time);
    return Object.assign(x, { left, sev: left <= 24 || ['rejected', 'expired'].includes(x.state.key) ? 'red' : 'amber' });
  });
}
function itemName(x) {
  const r = x.rec || rec(x.kind, x.id);
  if (!r) return '(removed)';
  return x.kind === 'person' ? `${r.name} (${r.trade})` : `${r.label} – ${r.vehicle}${r.reg && r.reg !== 'TBC' ? ' ' + r.reg : ''}`;
}

/** Record proof of a guardroom booking against one or more records. */
function applyProof(items, method, ref, note) {
  const t = today();
  let n = 0;
  items.forEach(it => {
    const r = rec(it.kind, it.id);
    if (!r) return;
    r.proof = { method, date: t, ref: ref || '', note: note || '' };
    if (it.kind === 'person') { if (['Not booked', 'Expired', 'Rejected'].includes(r.access)) r.access = 'Booked'; }
    else {
      r.guardroom = 'Booked';
      if (r.internalApproved && ['Proposed', 'Awaiting confirmation'].includes(r.status)) r.status = 'Confirmed';
      else if (r.status === 'Proposed') r.status = 'Awaiting confirmation';
    }
    n++;
  });
  // a chase is answered once every item it asked about is confirmed
  S.emails.filter(e => ['Sent', 'Escalated'].includes(e.status) && e.items && e.items.length).forEach(e => {
    if (e.items.every(i => { const r = rec(i.kind, i.id); return !r || (i.kind === 'person' ? pState(r) : dState(r)).key === 'confirmed' || (i.kind === 'delivery' && !ACTIVE_D.includes(r.status)); })) { e.status = 'Responded'; e.responseAt = t; }
  });
  return n;
}

/* ---------- Subcontractors ---------- */
function activityState(a) {
  const t = today();
  if (a.end < t) return 'Complete';
  if (a.start <= t) return 'In progress';
  return 'Not started';
}
function nextActivity(subId) {
  const t = today();
  return activitiesOf(subId).filter(a => a.end >= t).sort((a, b) => a.start.localeCompare(b.start))[0];
}
function subReadiness(s) {
  const ppl = personnelOf(s.id);
  const st = ppl.map(pState);
  const confirmed = st.filter(x => x.key === 'confirmed').length;
  const unverified = st.filter(x => x.key === 'unverified').length;
  const notbooked = st.length - confirmed - unverified;
  const missing = Math.max(0, (s.operatives || 0) - ppl.length);
  let status = 'Approved';
  if (missing > 0 && ppl.length === 0) status = 'Workforce outstanding';
  else if (notbooked) status = 'Not booked';
  else if (unverified) status = 'Unverified';
  else if (missing) status = 'Partial';
  return { approved: confirmed, confirmed, unverified, notbooked, missing, registered: ppl.length, pending: unverified + notbooked, status };
}
const statusLabel = s => ({ 'Approved': 'All confirmed', 'Workforce outstanding': 'Names outstanding', 'Not booked': 'Not booked', 'Unverified': 'Unverified', 'Partial': 'Names outstanding' }[s] || s);

/** CC compliance: share of bookings for which Reds10 was CC'd (the mandatory route). */
function ccCompliance(subId) {
  const recs = S.personnel.filter(p => (!subId || p.subId === subId) && ['Booked', 'Approved'].includes(p.access))
    .concat(S.deliveries.filter(d => (!subId || d.subId === subId) && d.guardroom === 'Booked' && d.status !== 'Cancelled'));
  if (!recs.length) return null;
  return pct(recs.filter(r => proofOf(r) && proofOf(r).method === 'CC email').length, recs.length);
}

function activityRisks(a) {
  const t = today(), out = [];
  if (a.end < t || !a.subId) return out;
  const s = sub(a.subId);
  if (!s) return out;
  const lead = U.diff(t, a.start);
  if (lead > 21) return out;
  const r = subReadiness(s);
  if (r.missing > 0 && a.start >= t) out.push({ sev: lead <= 7 ? 'red' : 'amber', text: `${r.missing} of ${s.operatives} operatives not named – cannot be booked in` });
  const ppl = personnelOf(s.id).filter(p => p.firstDay >= U.add(t, -1) && p.firstDay <= a.end && pState(p).key !== 'confirmed');
  if (ppl.length) out.push({ sev: lead <= S.settings.accessLeadDays ? 'red' : 'amber', text: `${plural(ppl.length, 'operative')} without confirmed guardroom booking` });
  S.deliveries.filter(d => d.activityId === a.id && ACTIVE_D.includes(d.status) && d.date >= t && dState(d).key !== 'confirmed')
    .forEach(d => out.push({ sev: deadlineLeft(d.date, d.time) <= 24 ? 'red' : 'amber', text: `${d.label}: ${dState(d).label.toLowerCase()}` }));
  return out;
}
function activityRAG(a) {
  if (activityState(a) === 'Complete') return 'grey';
  const r = activityRisks(a);
  if (r.some(x => x.sev === 'red')) return 'red';
  return r.length ? 'amber' : 'green';
}

/* ---------- Deliveries ---------- */
function deliveryFlags(d) {
  const flags = [];
  if (!ACTIVE_D.includes(d.status)) return flags;
  const t = today(), st = dState(d), left = deadlineLeft(d.date, d.time);
  if (d.date < t) flags.push({ code: 'past', sev: 'red', text: 'Delivery date has passed – update status' });
  if (st.key === 'notbooked') flags.push({ code: 'notbooked', sev: left <= 24 ? 'red' : 'amber', text: left <= 0 ? 'Not booked with guardroom – booking deadline passed' : 'Not booked with guardroom' });
  if (st.key === 'unverified') flags.push({ code: 'unverified', sev: left <= 24 ? 'red' : 'amber', text: 'Booking not proven – no CC’d email or call' });
  if (!d.reg || d.reg === 'TBC') flags.push({ code: 'reg', sev: U.diff(t, d.date) <= 3 ? 'red' : 'amber', text: 'Vehicle registration not provided' });
  if (/Articulated|Low loader/.test(d.vehicle) && !d.escort) flags.push({ code: 'escort', sev: 'red', text: 'Oversized vehicle – escort not arranged' });
  const clash = S.deliveries.find(o => o.id !== d.id && ACTIVE_D.includes(o.status) && o.date === d.date && Math.abs(U.mins(o.time) - U.mins(d.time)) < 45);
  if (clash) flags.push({ code: 'conflict', sev: 'amber', text: `Gate slot clash with ${clash.id} (${clash.time})` });
  return flags;
}
function deliveryRAG(d) {
  if (d.status === 'Completed') return 'green';
  if (d.status === 'Arrived') return 'blue';
  if (d.status === 'Cancelled') return 'grey';
  if (d.status === 'Failed delivery') return 'red';
  const f = deliveryFlags(d);
  if (f.some(x => x.sev === 'red')) return 'red';
  return dState(d).key === 'confirmed' && !f.length ? 'green' : 'amber';
}

/* ---------- Personnel ---------- */
function personnelActions(p) {
  const out = [], t = today(), st = pState(p);
  if (st.key === 'notbooked') out.push('Subcontractor to book with guardroom (CC Reds10)');
  if (st.key === 'unverified') out.push('Obtain CC’d booking email or confirmation call');
  if (st.key === 'rejected') out.push('Resolve rejection with guardroom');
  if (st.key === 'expired') out.push('Re-book access (CC Reds10)');
  if (p.access === 'Approved' && p.expiry && p.expiry >= t && U.diff(t, p.expiry) <= 14) out.push(`Access expires ${U.short(p.expiry)} – renewal booking needed`);
  return out;
}
function personnelAtRisk(p) {
  return p.firstDay <= horizon(WEEK) && p.firstDay >= U.add(today(), -14) && pState(p).key !== 'confirmed';
}

/* ---------- Metrics ---------- */
function metrics() {
  const arr = arrivals(WEEK);
  const people = arr.filter(x => x.kind === 'person'), dels = arr.filter(x => x.kind === 'delivery');
  const k = (list, key) => list.filter(x => key === 'notbooked' ? !['confirmed', 'unverified'].includes(x.state.key) : x.state.key === key);
  const t = today();
  const weekSubs = S.subcontractors.filter(s => activitiesOf(s.id).some(a => a.start >= t && a.start <= horizon(WEEK)));
  const missing = weekSubs.filter(s => subReadiness(s).missing > 0);
  return {
    arr, people, dels,
    pConf: k(people, 'confirmed'), pUnv: k(people, 'unverified'), pNot: k(people, 'notbooked'),
    dConf: k(dels, 'confirmed'), dUnv: k(dels, 'unverified'), dNot: k(dels, 'notbooked'),
    ccPending: S.ccInbox.filter(c => !c.processed),
    chase: chaseList(),
    missing, missingCount: missing.reduce((s, x) => s + subReadiness(x).missing, 0),
    cc: ccCompliance(),
    openActions: S.actions.filter(a => !a.done),
  };
}
function readiness() {
  const m = metrics();
  const pP = m.people.length + m.missingCount ? (m.pConf.length / (m.people.length + m.missingCount)) * 100 : 100;
  const pD = m.dels.length ? (m.dConf.length / m.dels.length) * 100 : 100;
  const score = Math.round(pP * 0.5 + pD * 0.5);
  return { score, pPeople: Math.round(pP), pDel: Math.round(pD), cc: m.cc == null ? 100 : m.cc };
}

/* ---------- Chasing ---------- */
function chaseList() {
  const items = needsConfirmation(S.settings.chaseDays);
  const by = {};
  items.forEach(x => { (by[x.subId] = by[x.subId] || []).push(x); });
  S.subcontractors.forEach(s => {
    const na = nextActivity(s.id), r = subReadiness(s);
    if (na && na.start >= today() && U.diff(today(), na.start) <= S.settings.chaseDays && r.missing > 0) by[s.id] = by[s.id] || [];
  });
  return Object.keys(by).filter(id => sub(id)).map(subId => {
    const list = by[subId], r = subReadiness(sub(subId));
    const open = S.emails.find(e => e.subId === subId && e.type === 'chase' && ['Draft', 'Approved – not sent', 'Sent', 'Escalated'].includes(e.status));
    const minLeft = list.length ? Math.min(...list.map(x => x.left)) : deadlineLeft((nextActivity(subId) || {}).start || today(), '07:30');
    return { subId, items: list, missing: r.missing, open, minLeft, sev: minLeft <= 24 ? 'red' : 'amber' };
  }).sort((a, b) => a.minLeft - b.minLeft);
}

/* ---------- Issues / priority alerts ---------- */
function issues() {
  const t = today(), out = [];
  const push = o => out.push(Object.assign({ sev: 'amber', due: t }, o));
  const when = d => (d <= t ? 'today' : U.rel(d, t));

  S.subcontractors.forEach(s => {
    const na = nextActivity(s.id), r = subReadiness(s);
    if (na && na.start >= t && U.diff(t, na.start) <= 14 && r.missing > 0) {
      push({ id: 'wf-' + s.id, sev: U.diff(t, na.start) <= WEEK ? 'red' : 'amber', cat: 'Names outstanding', subId: s.id, due: na.start, link: '#/subcontractors/' + s.id,
        title: `<b>${esc(s.name)}</b>: ${r.missing === s.operatives ? plural(s.operatives, 'operative') : r.missing + ' of ' + s.operatives + ' operatives'} due to start ${when(na.start)} – names not received, so they can’t be booked in with the guardroom.`,
        meta: na.name, fix: { label: 'Chase', action: 'draftChase', id: s.id } });
    }
    const ppl = personnelOf(s.id).filter(p => p.firstDay >= t && p.firstDay <= horizon(10));
    const nb = ppl.filter(p => ['notbooked', 'rejected', 'expired'].includes(pState(p).key));
    const uv = ppl.filter(p => pState(p).key === 'unverified');
    if (nb.length) {
      const first = nb.map(p => p.firstDay).sort()[0];
      push({ id: 'nb-' + s.id, sev: deadlineLeft(first, '07:30') <= 24 ? 'red' : 'amber', cat: 'Personnel', subId: s.id, due: first, link: '#/personnel?sub=' + s.id,
        title: `<b>${esc(s.name)}</b>: ${plural(nb.length, 'operative')} starting ${when(first)} ${nb.length === 1 ? 'is' : 'are'} not booked in with the guardroom.`,
        meta: nb.map(p => p.name).join(', '), fix: { label: 'Chase', action: 'draftChase', id: s.id } });
    }
    if (uv.length) {
      const first = uv.map(p => p.firstDay).sort()[0];
      push({ id: 'uv-' + s.id, sev: deadlineLeft(first, '07:30') <= 24 ? 'red' : 'amber', cat: 'No proof', subId: s.id, due: first, link: '#/personnel?sub=' + s.id,
        title: `<b>${esc(s.name)}</b>: ${plural(uv.length, 'operative')} reported as booked for ${when(first)}, but no CC’d email or call received.`,
        meta: uv.map(p => p.name).join(', '), fix: { label: 'Record proof', action: 'recordProof', id: s.id } });
    }
  });

  S.deliveries.filter(d => ACTIVE_D.includes(d.status) && d.date >= t && d.date <= horizon(10) && dState(d).key !== 'confirmed').forEach(d => {
    const st = dState(d), left = deadlineLeft(d.date, d.time);
    const veh = /Articulated/.test(d.vehicle) ? 'Articulated lorry' : d.vehicle;
    push({ id: 'd-' + d.id, sev: left <= 24 ? 'red' : 'amber', cat: 'Delivery', subId: d.subId, due: d.date, link: '#/deliveries?id=' + d.id,
      title: `<b>${esc(d.label)}</b>: ${esc(veh)} arriving ${when(d.date)} ${d.time} – ${st.key === 'notbooked' ? 'not booked in with the guardroom' : 'guardroom booking not proven (no CC’d email or call)'}.`,
      meta: `${subName(d.subId)} · ${d.supplier} · ${fmtLeft(left)}`, fix: st.key === 'notbooked' ? { label: 'Chase', action: 'draftChase', id: d.subId } : { label: 'Record proof', action: 'recordProof', id: d.subId, extra: 'delivery:' + d.id } });
  });

  const pend = S.ccInbox.filter(c => !c.processed);
  if (pend.length) push({ id: 'cc', sev: 'amber', cat: 'CC inbox', due: t, link: '#/confirmations', title: `<b>${plural(pend.length, 'CC’d guardroom email')}</b> waiting to be matched to bookings.`, meta: pend.map(c => c.fromName).join(' · '), fix: { label: 'Review', href: '#/confirmations' } });

  S.emails.filter(e => ['Sent', 'Escalated'].includes(e.status) && e.dueAt < t).forEach(e => {
    push({ id: 'em-' + e.id, sev: e.status === 'Escalated' ? 'red' : 'amber', cat: 'Chasing', subId: e.subId, due: e.dueAt, link: '#/chasing?tab=reminders',
      title: `<b>${esc(subName(e.subId))}</b>: no reply to ${e.type === 'chase' ? 'booking chase' : 'booking request'}${e.reminders ? ` after ${plural(e.reminders, 'reminder')}` : ''} – call ${esc((sub(e.subId) || {}).contact)}.`,
      meta: e.subject, fix: { label: 'Log call', action: 'recordProof', id: e.subId } });
  });

  S.personnel.filter(p => p.access === 'Approved' && p.expiry && p.expiry >= t && U.diff(t, p.expiry) <= 14).forEach(p => {
    push({ id: 'exp-' + p.id, sev: 'amber', cat: 'Renewal', subId: p.subId, due: p.expiry, link: '#/personnel?q=' + encodeURIComponent(p.name),
      title: `<b>${esc(p.name)}</b> (${esc(subName(p.subId))}): guardroom access expires ${U.rel(p.expiry, t)} – renewal booking needed.`, meta: 'Subcontractor to re-book and CC Reds10', fix: { label: 'Chase', action: 'draftChase', id: p.subId } });
  });
  const order = { red: 0, amber: 1 };
  return out.sort((a, b) => order[a.sev] - order[b.sev] || a.due.localeCompare(b.due));
}

/* ---------- Programme analysis (simulated AI) ---------- */
function analyseProgramme() {
  const t = today(), h21 = horizon(21);
  const upcoming = S.activities.filter(a => a.start <= h21 && a.end >= t && a.subId).sort((a, b) => a.start.localeCompare(b.start));
  const f = { commencing: [], contact: [], names: [], people: [], deliveries: [], proof: [], cc: [] };
  const proposed = [];
  const add = (text, subId, due, priority, kind, ref) => { if (!proposed.some(p => p.text === text)) proposed.push({ text, subId, due: due < t ? t : due, priority, kind, ref }); };
  upcoming.forEach(a => {
    const s = sub(a.subId), r = subReadiness(s);
    if (a.start >= t) f.commencing.push(`${s.name} – ${a.name} starts ${U.fmt(a.start)}`);
    const sent = S.emails.find(e => e.subId === s.id && e.activityId === a.id && e.sentAt);
    if (a.start >= t && !sent) { f.contact.push(`${s.name} – no booking request sent for ${a.name}`); add(`Send guardroom booking request to ${s.name} for ${a.name}`, s.id, U.add(a.start, -10), U.diff(t, a.start) <= 10 ? 'High' : 'Medium', 'email', a.id); }
    if (r.missing > 0 && a.start >= t) { f.names.push(`${s.name}: ${r.missing} of ${s.operatives} operatives not named`); add(`Get operative names from ${s.name} so they can book in (${r.missing} outstanding)`, s.id, U.add(a.start, -S.settings.accessLeadDays), 'High', 'chase', s.id); }
  });
  needsConfirmation(21).forEach(x => {
    const s = sub(x.subId), nm = itemName(x);
    if (x.state.key === 'unverified') { f.proof.push(`${nm} – ${s.name}, ${U.fmt(x.date)}: no CC or call`); add(`Obtain CC’d email or call from ${s.name} confirming ${x.kind === 'person' ? 'operative bookings' : 'vehicle bookings'}`, s.id, U.add(x.date, -2), x.sev === 'red' ? 'High' : 'Medium', 'chase', s.id); }
    else if (x.kind === 'person') { f.people.push(`${nm} – ${s.name}, first day ${U.fmt(x.date)}: ${x.state.label.toLowerCase()}`); add(`Chase ${s.name} to book ${x.state.key === 'expired' ? 'renewed access' : 'operatives'} with the guardroom (CC Reds10)`, s.id, U.add(x.date, -S.settings.accessLeadDays), 'High', 'chase', s.id); }
    else { f.deliveries.push(`${nm} – ${U.fmt(x.date)} ${x.time}: not booked`); add(`Chase ${s.name} to book ${x.rec.label.toLowerCase()} with the guardroom (CC Reds10)`, s.id, U.add(x.date, -2), x.sev === 'red' ? 'High' : 'Medium', 'chase', s.id); }
  });
  S.ccInbox.filter(c => !c.processed).forEach(c => { f.cc.push(`${c.fromName}: ${c.subject}`); add(`Match CC’d email from ${c.fromName} to bookings`, c.subId, t, 'Medium', 'cc', c.id); });
  Object.keys(f).forEach(k => { f[k] = [...new Set(f[k])]; });
  const po = { High: 0, Medium: 1, Low: 2 };
  proposed.sort((a, b) => po[a.priority] - po[b.priority] || a.due.localeCompare(b.due));
  return { ranAt: t, ranTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), activities: upcoming.length, findings: f, proposed };
}

/* ---------- Emails ---------- */
function portalLink(subId) {
  const base = location.href.split('#')[0];
  return `${base}#/portal/${subId}?token=DEMO-${subId}-${(S.seededOn || '').replace(/-/g, '')}`;
}
function ccRuleText() {
  return `MANDATORY: copy (CC) ${S.settings.ccAddress} on every guardroom booking email – operatives and vehicles. If you book by phone or in person, call the Reds10 logistics team on ${S.settings.logisticsPhone} to confirm. Bookings we have no CC or call for are treated as NOT booked, and operatives or vehicles may be refused at the gate.`;
}
function generateEmail(subId, activityId) {
  const s = sub(subId), a = act(activityId) || nextActivity(subId), r = subReadiness(s);
  const due = U.add(today(), S.settings.responseDays);
  const first = (s.contact || '').split(' ')[0] || 'there';
  const actName = a ? a.name : s.works;
  const lines = [
    `Dear ${first},`, '',
    `Our four-week lookahead shows ${s.name} ${a && a.start <= today() ? 'working on' : 'starting'} ${actName}${a ? ` from ${U.fmtLong(a.start)}` : ''}.`, '',
    'Every operative and every delivery vehicle must be booked in with the guardroom before arrival. Please:', '',
    `1. Send us the names of all operatives attending (programme allowance ${s.operatives}; we hold ${r.registered}).`,
    `2. Book each operative with the guardroom through the approved process at least ${S.settings.accessLeadDays} working days before their first day.`,
    `3. Book every delivery vehicle (date, time, vehicle type and registration) at least ${S.settings.bookingDeadlineHours} hours before arrival.`,
    '', ccRuleText(), '',
    `Please send the names and delivery details by ${U.fmtLong(due)} through your portal:`, portalLink(subId), '',
    'Do not send identification documents to Reds10 – these go to the guardroom only.', '',
    'Many thanks,', '', S.settings.managerName, 'Logistics Manager – HMS Collingwood Accommodation Project (demo)', 'Simulated message – not sent',
  ];
  return { subject: `Guardroom booking required: ${actName}`, body: lines.join('\n'), dueAt: due };
}
function generateChase(subId) {
  const s = sub(subId);
  const c = chaseList().find(x => x.subId === subId) || { items: needsConfirmation(21).filter(x => x.subId === subId), missing: subReadiness(s).missing };
  const due = U.add(today(), 1);
  const first = (s.contact || '').split(' ')[0] || 'there';
  const nb = c.items.filter(x => x.state.key !== 'unverified'), uv = c.items.filter(x => x.state.key === 'unverified');
  const line = x => `• ${itemName(x)} – ${x.kind === 'person' ? 'first day' : 'arriving'} ${U.fmt(x.date)}${x.kind === 'delivery' ? ' ' + x.time : ''}`;
  const lines = [`Dear ${first},`, '', `We do not yet hold confirmed guardroom bookings for the following ${s.name} arrivals:`, ''];
  if (nb.length) lines.push('NOT BOOKED – please book with the guardroom now:', ...nb.map(line), '');
  if (uv.length) lines.push('YOU HAVE TOLD US THESE ARE BOOKED, BUT WE HAVE NO PROOF – please forward the guardroom booking email with us in CC, or call us to confirm:', ...uv.map(line), '');
  if (c.missing) lines.push(`OPERATIVE NAMES OUTSTANDING: ${c.missing} operative(s) on the programme have not been named, so they cannot be booked in.`, '');
  if (!nb.length && !uv.length && !c.missing) lines.push('Please confirm that all upcoming operatives and vehicles are booked in.', '');
  lines.push(ccRuleText(), '', `Please action by ${U.fmtLong(due)}. Without confirmation these operatives or vehicles may be refused at the gate, which could delay your works.`, '', `Portal: ${portalLink(subId)}`, '', 'Thanks,', S.settings.managerName, `Logistics Manager · ${S.settings.logisticsPhone}`, 'Simulated message – not sent');
  const n = c.items.length + (c.missing ? 1 : 0);
  return { subject: `Guardroom booking confirmation needed – ${s.name}${n ? ' – ' + plural(n, 'item') : ''}`, body: lines.join('\n'), dueAt: due, items: c.items.map(x => ({ kind: x.kind, id: x.id })) };
}

function commsCandidates() {
  const t = today();
  return S.activities.filter(a => a.subId && a.start >= U.add(t, -3) && a.start <= horizon(21) && a.subId !== 'S06')
    .filter(a => !S.emails.some(e => e.activityId === a.id))
    .sort((a, b) => a.start.localeCompare(b.start));
}
function reminderQueue() {
  const t = today();
  return S.emails.filter(e => e.status === 'Sent' && e.dueAt < t).map(e => ({ e, escalate: e.reminders >= S.settings.escalateAfter, overdueDays: U.diff(e.dueAt, t) }));
}
function logComm(subId, dir, channel, subject) {
  S.comms.push({ id: 'C' + Date.now() + Math.floor(Math.random() * 1000), subId, date: today(), dir, channel, subject });
}

/* ---------- Report data ---------- */
function currentWeekStats() {
  const t = today();
  const wkStart = U.mondayOf(t), wkEnd = U.add(wkStart, 6);
  const inWeek = d => d >= wkStart && d <= wkEnd;
  const ppl = S.personnel.filter(p => p.firstDay >= U.add(t, -28) && p.firstDay <= U.add(t, 1));
  const approved = ppl.length ? pct(ppl.filter(p => pState(p).key === 'confirmed').length, ppl.length) : 100;
  const dl = S.deliveries.filter(d => d.date >= U.add(t, -14) && d.date <= U.add(t, 2) && d.status !== 'Cancelled');
  const booked = dl.length ? pct(dl.filter(d => d.guardroom === 'Booked' && proofOf(d)).length, dl.length) : 100;
  const failed = S.deliveries.filter(d => d.status === 'Failed delivery' && inWeek(d.date)).length;
  const accessFail = S.personnel.filter(p => ['Rejected', 'Expired'].includes(p.access) && p.firstDay <= horizon(WEEK) && p.firstDay >= U.add(t, -7)).length;
  const lostHours = failed * 6 + accessFail * 8;
  return {
    week: wkStart, approved, booked, failed, accessFail, lostHours, readiness: readiness().score, cc: ccCompliance() || 0,
    responses: S.emails.filter(e => ['Sent', 'Escalated'].includes(e.status)).length,
    cost: lostHours * S.settings.labourRate + failed * S.settings.failedDeliveryCost + accessFail * 120,
  };
}
function compliance() {
  return S.subcontractors.map(s => {
    const ppl = personnelOf(s.id).filter(p => p.firstDay >= U.add(today(), -60));
    const dl = deliveriesOf(s.id).filter(d => d.status !== 'Cancelled');
    const pAcc = ppl.length ? pct(ppl.filter(p => pState(p).key === 'confirmed').length, ppl.length) : (s.operatives ? 0 : 100);
    const pDel = dl.length ? pct(dl.filter(d => d.guardroom === 'Booked' && proofOf(d) && d.status !== 'Failed delivery').length, dl.length) : 100;
    const cc = ccCompliance(s.id);
    const r = subReadiness(s);
    const pWf = s.operatives ? pct(Math.min(r.registered, s.operatives), s.operatives) : 100;
    const pCc = cc == null ? 100 : cc;
    return { s, pAcc, pDel, pCc, pWf, score: Math.round(pAcc * 0.35 + pDel * 0.25 + pCc * 0.25 + pWf * 0.15) };
  }).sort((a, b) => b.score - a.score);
}
