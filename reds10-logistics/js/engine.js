/* State, persistence and the rules engine behind the "AI" analysis.
 * Everything is deterministic and runs in the browser – the AI is simulated. */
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
const WEEK = 7; // "next 7 days" window = today .. today+7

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

const ACCESS = ['Not submitted', 'Awaiting confirmation', 'Approved', 'Rejected', 'Expired'];
const INDUCTION = ['Not booked', 'Requested', 'Booked', 'Completed'];
const CSCS = ['Valid', 'Pending', 'Expired', 'N/A'];
const DSTATUS = ['Proposed', 'Awaiting confirmation', 'Confirmed', 'Arrived', 'Completed', 'Cancelled', 'Failed delivery'];
const GUARD = ['Not booked', 'Requested', 'Booked'];
const VEHICLES = ['Van (3.5t)', 'Rigid 7.5t', 'Rigid 18t', 'Rigid 18t (HIAB)', 'Rigid 26t', 'Rigid 26t (HIAB)', 'Tipper 26t', 'Articulated (16.5m)', 'Low loader'];
const UNLOADING = ['Manual', 'Pallet truck', 'Forklift', 'Telehandler', 'Tipped', 'Crane'];
const ACTIVE_D = ['Proposed', 'Awaiting confirmation', 'Confirmed'];

function statusClass(s) {
  const map = {
    green: ['Approved', 'Confirmed', 'Completed', 'Booked', 'Responded', 'Valid', 'Done', 'Available', 'On track', 'Ready', 'Sent ✓', 'Internal ✓'],
    amber: ['Awaiting confirmation', 'Pending', 'Proposed', 'Requested', 'Sent', 'Awaiting response', 'Draft', 'Approved – not sent', 'At risk', 'Partial', 'In service', 'On hire request', 'Medium'],
    red: ['Not submitted', 'Rejected', 'Expired', 'Failed delivery', 'Not booked', 'Overdue', 'Escalated', 'Action required', 'Workforce outstanding', 'High', 'Delay risk'],
    blue: ['Arrived', 'In progress', 'Low'],
    grey: ['Cancelled', 'N/A', 'Not started', 'Complete'],
  };
  for (const k in map) if (map[k].includes(s)) return k;
  return 'grey';
}
const pill = (s, label) => `<span class="pill ${statusClass(s)}">${esc(label || s)}</span>`;

/* ---------- Activities & subcontractor readiness ---------- */
function activityState(a) {
  const t = today();
  if (a.end < t) return 'Complete';
  if (a.start <= t) return 'In progress';
  return 'Not started';
}

function subReadiness(s) {
  const ppl = personnelOf(s.id);
  const approved = ppl.filter(p => p.access === 'Approved').length;
  const pending = ppl.filter(p => p.access !== 'Approved').length;
  const missing = Math.max(0, (s.operatives || 0) - ppl.length);
  let status = 'Approved';
  if (missing > 0 && ppl.length === 0) status = 'Workforce outstanding';
  else if (missing > 0) status = 'Partial';
  else if (ppl.some(p => ['Rejected', 'Expired', 'Not submitted'].includes(p.access))) status = 'Action required';
  else if (pending > 0) status = 'Awaiting confirmation';
  return { approved, pending, missing, registered: ppl.length, status };
}

function nextActivity(subId) {
  const t = today();
  return activitiesOf(subId).filter(a => a.end >= t).sort((a, b) => a.start.localeCompare(b.start))[0];
}

function activityRisks(a) {
  const t = today();
  const reasons = [];
  if (a.end < t || !a.subId) return reasons;
  const s = sub(a.subId);
  if (!s) return reasons;
  const lead = U.diff(t, a.start);
  if (lead > 21) return reasons;
  const r = subReadiness(s);
  if (r.missing > 0 && a.start >= t) reasons.push({ sev: lead <= 7 ? 'red' : 'amber', text: `${r.missing} of ${s.operatives} operatives not yet named` });
  const ppl = personnelOf(s.id).filter(p => p.firstDay <= a.end && p.firstDay >= U.add(a.start, -1) && p.access !== 'Approved');
  if (ppl.length) reasons.push({ sev: lead <= S.settings.accessLeadDays ? 'red' : 'amber', text: `${plural(ppl.length, 'operative')} without approved access` });
  const ind = personnelOf(s.id).filter(p => p.firstDay >= t && p.firstDay <= a.end && p.induction !== 'Completed' && p.induction !== 'Booked');
  if (ind.length) reasons.push({ sev: 'amber', text: `${plural(ind.length, 'induction')} not booked` });
  S.deliveries.filter(d => d.activityId === a.id && ACTIVE_D.includes(d.status)).forEach(d => {
    const f = deliveryFlags(d).filter(x => x.sev === 'red');
    if (f.length) reasons.push({ sev: 'red', text: `${d.label}: ${f[0].text}` });
  });
  (a.materials || []).forEach(mat => {
    if (!S.deliveries.some(d => d.activityId === a.id && d.status !== 'Cancelled')) reasons.push({ sev: 'amber', text: `No delivery booked for ${mat.toLowerCase()}` });
  });
  const em = S.emails.filter(e => e.subId === s.id && ['Sent', 'Escalated'].includes(e.status) && e.dueAt < t);
  if (em.length) reasons.push({ sev: 'amber', text: 'Subcontractor response overdue' });
  return reasons;
}
function activityRAG(a) {
  if (activityState(a) === 'Complete') return 'grey';
  const r = activityRisks(a);
  if (r.some(x => x.sev === 'red')) return 'red';
  if (r.length) return 'amber';
  return 'green';
}

/* ---------- Deliveries ---------- */
function deliveryFlags(d) {
  const flags = [];
  if (!ACTIVE_D.includes(d.status)) return flags;
  const t = today();
  const daysTo = U.diff(t, d.date);
  if (d.date < t) flags.push({ code: 'past', sev: 'red', text: 'Delivery date has passed – update status' });
  if (/Articulated|Low loader/.test(d.vehicle)) flags.push({ code: 'oversize', sev: 'amber', text: 'Oversized vehicle – route, turning & escort check' });
  if (/Articulated|Low loader/.test(d.vehicle) && !d.escort) flags.push({ code: 'escort', sev: 'red', text: 'Escort not arranged for oversized vehicle' });
  if (d.requiredDate && U.diff(d.date, d.requiredDate) > 3) flags.push({ code: 'early', sev: 'amber', text: `Arrives ${U.diff(d.date, d.requiredDate)} days before materials are needed` });
  if (!d.unloadConfirmed || (!d.unloadBy && d.unloading !== 'Tipped')) flags.push({ code: 'unload', sev: daysTo <= WEEK ? 'red' : 'amber', text: 'Unloading arrangements require confirmation' });
  if (d.equipmentId) {
    const e = equip(d.equipmentId);
    if (e && e.status !== 'Available' && e.type !== 'Pallet truck') flags.push({ code: 'equip', sev: 'red', text: `${e.name} not available (${e.status.toLowerCase()})` });
    const clash = S.deliveries.find(o => o.id !== d.id && ACTIVE_D.includes(o.status) && o.date === d.date && o.equipmentId === d.equipmentId && d.equipmentId !== 'PT1' && Math.abs(U.mins(o.time) - U.mins(d.time)) < 90);
    if (clash) flags.push({ code: 'equipclash', sev: 'red', text: `${(e || {}).type || 'Plant'} double-booked with ${clash.id} (${clash.time})` });
  } else if (['Forklift', 'Telehandler'].includes(d.unloading)) {
    flags.push({ code: 'noequip', sev: 'red', text: `No ${d.unloading.toLowerCase()} allocated` });
  }
  const a = area(d.storage);
  if (a) {
    const used = areaUsage(a);
    if (used > a.capacity) flags.push({ code: 'storage', sev: 'amber', text: `Insufficient space in ${a.name.split(' – ')[0]} (${used}/${a.capacity}m²)` });
  } else if (d.footprint > 0) flags.push({ code: 'nostorage', sev: 'amber', text: 'No storage / laydown area allocated' });
  const conflict = S.deliveries.find(o => o.id !== d.id && ACTIVE_D.includes(o.status) && o.date === d.date && Math.abs(U.mins(o.time) - U.mins(d.time)) < 45);
  if (conflict) flags.push({ code: 'conflict', sev: 'amber', text: `Gate slot conflict with ${conflict.id} (${conflict.label}, ${conflict.time})` });
  if (d.guardroom !== 'Booked') {
    const hrs = daysTo * 24 + (U.mins(d.time) - 8 * 60) / 60;
    if (hrs < S.settings.bookingDeadlineHours && d.date >= t) flags.push({ code: 'deadline', sev: 'red', text: `Guardroom booking deadline (${S.settings.bookingDeadlineHours}h) missed` });
    else if (daysTo <= WEEK && d.date >= t) flags.push({ code: 'guard', sev: 'amber', text: 'Guardroom booking outstanding' });
  }
  if (!d.reg || d.reg === 'TBC') if (daysTo <= WEEK && d.date >= t) flags.push({ code: 'reg', sev: 'amber', text: 'Vehicle registration not provided' });
  return flags;
}
function areaUsage(a) {
  const t = today(), h = horizon(14);
  return a.base + S.deliveries.filter(d => d.storage === a.id && ['Proposed', 'Awaiting confirmation', 'Confirmed', 'Arrived'].includes(d.status) && d.date >= U.add(t, -2) && d.date <= h)
    .reduce((s, d) => s + (Number(d.footprint) || 0), 0);
}
function deliveryRAG(d) {
  if (['Completed', 'Arrived'].includes(d.status)) return d.status === 'Arrived' ? 'blue' : 'green';
  if (d.status === 'Cancelled') return 'grey';
  if (d.status === 'Failed delivery') return 'red';
  const f = deliveryFlags(d);
  if (f.some(x => x.sev === 'red')) return 'red';
  if (d.status === 'Confirmed' && !f.length) return 'green';
  return 'amber';
}

/* ---------- Personnel ---------- */
function personnelActions(p) {
  const out = [];
  const t = today();
  if (!p.idSubmitted) out.push('Submit ID via approved guardroom process');
  if (p.access === 'Awaiting confirmation') out.push('Awaiting guardroom confirmation');
  if (p.access === 'Rejected') out.push('Resolve rejection with guardroom');
  if (p.access === 'Expired') out.push('Renew site access');
  if (p.induction === 'Not booked') out.push('Book site induction');
  if (p.induction === 'Requested') out.push('Confirm induction slot');
  if (p.cscs === 'Expired') out.push('CSCS card expired – renew');
  if (p.cscs === 'Pending') out.push('CSCS evidence pending');
  if (p.access === 'Approved' && p.expiry && p.expiry >= t && U.diff(t, p.expiry) <= 14) out.push(`Access expires ${U.short(p.expiry)}`);
  return out;
}
function personnelAtRisk(p) {
  const t = today();
  return p.firstDay <= horizon(WEEK) && p.access !== 'Approved' && (p.firstDay >= U.add(t, -14));
}
function onSiteOn(day) {
  // operatives expected on site on a given day: first day reached and their subcontractor has an active activity
  return S.personnel.filter(p => p.firstDay <= day && activitiesOf(p.subId).some(a => a.start <= day && a.end >= day));
}

/* ---------- Metrics ---------- */
function metrics() {
  const t = today(), h = horizon(WEEK);
  const weekSubs = S.subcontractors.filter(s => activitiesOf(s.id).some(a => U.overlaps(a.start, a.end, t, h)));
  const weekPeople = S.personnel.filter(p => weekSubs.some(s => s.id === p.subId) && p.firstDay <= h);
  const expected = weekSubs.reduce((sum, s) => sum + Math.max(s.operatives || 0, personnelOf(s.id).filter(p => p.firstDay <= h).length), 0);
  const approved = weekPeople.filter(p => p.access === 'Approved');
  const awaiting = weekPeople.filter(p => ['Not submitted', 'Awaiting confirmation'].includes(p.access));
  const inductions = S.personnel.filter(p => p.firstDay <= horizon(14) && p.firstDay >= U.add(t, -7) && p.induction !== 'Completed');
  const weekDel = S.deliveries.filter(d => d.date >= t && d.date <= h && d.status !== 'Cancelled');
  const confirmedDel = weekDel.filter(d => ['Confirmed', 'Arrived', 'Completed'].includes(d.status));
  const outstandingDel = weekDel.filter(d => ['Proposed', 'Awaiting confirmation'].includes(d.status) || (ACTIVE_D.includes(d.status) && d.guardroom !== 'Booked'));
  const starts = S.activities.filter(a => a.start > t && a.start <= horizon(14));
  const delays = S.activities.filter(a => activityRAG(a) === 'red');
  const openActions = S.actions.filter(a => !a.done);
  const missingWorkforce = weekSubs.reduce((s, x) => s + subReadiness(x).missing, 0);
  return { weekSubs, weekPeople, expected, approved, awaiting, inductions, weekDel, confirmedDel, outstandingDel, starts, delays, openActions, missingWorkforce };
}

function readiness() {
  const m = metrics();
  const pPeople = m.expected ? (m.approved.length / m.expected) * 100 : 100;
  const pDel = m.weekDel.length ? (m.weekDel.filter(d => ['Confirmed', 'Arrived', 'Completed'].includes(d.status) && deliveryRAG(d) !== 'red').length / m.weekDel.length) * 100 : 100;
  const indPeople = S.personnel.filter(p => p.firstDay <= horizon(WEEK) && p.firstDay >= U.add(today(), -7));
  const pInd = indPeople.length ? (indPeople.filter(p => ['Completed', 'Booked'].includes(p.induction)).length / indPeople.length) * 100 : 100;
  const sent = S.emails.filter(e => e.sentAt);
  const pResp = sent.length ? (sent.filter(e => e.status === 'Responded').length / sent.length) * 100 : 100;
  const score = Math.round(pPeople * 0.4 + pDel * 0.3 + pInd * 0.15 + pResp * 0.15);
  return { score, pPeople: Math.round(pPeople), pDel: Math.round(pDel), pInd: Math.round(Math.max(0, pInd)), pResp: Math.round(pResp) };
}

/* ---------- Issues / priority alerts ---------- */
function issues() {
  const t = today(), out = [];
  const push = o => out.push(Object.assign({ sev: 'amber', due: t }, o));

  S.subcontractors.forEach(s => {
    const na = nextActivity(s.id);
    const r = subReadiness(s);
    if (na && na.start >= t && U.diff(t, na.start) <= 14 && r.missing > 0) {
      push({
        id: 'wf-' + s.id, sev: U.diff(t, na.start) <= WEEK ? 'red' : 'amber', cat: 'Workforce', subId: s.id, due: na.start, link: '#/subcontractors/' + s.id,
        title: `<b>${esc(s.name)}</b>: ${r.missing === s.operatives ? plural(s.operatives, 'operative') + ' scheduled' : r.missing + ' of ' + s.operatives + ' operatives scheduled'} to start ${U.rel(na.start, t)} but workforce details outstanding.`,
        meta: `${na.name} · ${s.trade}`, fix: { label: 'Request details', action: 'draftEmail', id: s.id, extra: na.id },
      });
    }
    const pending = personnelOf(s.id).filter(personnelAtRisk);
    if (pending.length) {
      const first = pending.map(p => p.firstDay).sort()[0];
      const before = first <= t ? 'who are due on site now' : 'before ' + U.rel(first, t);
      const awaitingOnly = pending.every(p => ['Not submitted', 'Awaiting confirmation'].includes(p.access));
      push({
        id: 'acc-' + s.id, sev: U.diff(t, first) <= S.settings.accessLeadDays ? 'red' : 'amber', cat: 'Site access', subId: s.id, due: first, link: '#/personnel?sub=' + s.id,
        title: `<b>${esc(s.name)}</b>: ${plural(pending.length, 'operative')} ${awaitingOnly ? 'awaiting access approval' : 'without approved access'} ${before}.`,
        meta: pending.map(p => `${p.name} (${p.access.toLowerCase()})`).join(', '), fix: { label: 'View operatives', href: '#/personnel?sub=' + s.id },
      });
    }
    const ind = personnelOf(s.id).filter(p => p.firstDay >= t && p.firstDay <= horizon(10) && ['Not booked', 'Requested'].includes(p.induction));
    if (ind.length) {
      const first = ind.map(p => p.firstDay).sort()[0];
      push({
        id: 'ind-' + s.id, sev: U.diff(t, first) <= S.settings.inductionLeadDays + 3 ? 'red' : 'amber', cat: 'Inductions', subId: s.id, due: first, link: '#/personnel?sub=' + s.id,
        title: `<b>${esc(s.name)}</b>: ${plural(ind.length, 'new operative')} require${ind.length === 1 ? 's' : ''} site inductions.`,
        meta: `First starter ${U.rel(first, t)} · ${ind.map(p => p.name).join(', ')}`, fix: { label: 'Book inductions', action: 'bookInductions', id: s.id },
      });
    }
  });

  S.deliveries.filter(d => ACTIVE_D.includes(d.status) && d.date <= horizon(14)).forEach(d => {
    const f = deliveryFlags(d);
    if (!f.length) return;
    const top = f.find(x => x.code === 'unload') || f.find(x => x.sev === 'red') || f[0];
    const sev = f.some(x => x.sev === 'red') && U.diff(t, d.date) <= WEEK ? 'red' : 'amber';
    const veh = /Articulated/.test(d.vehicle) ? 'Articulated lorry' : d.vehicle;
    push({
      id: 'del-' + d.id, sev, cat: 'Delivery', subId: d.subId, due: d.date, link: '#/deliveries?id=' + d.id,
      title: `<b>${esc(d.label)}</b>: ${esc(veh)} arriving ${U.rel(d.date, t)} ${d.time}; ${esc(top.text.charAt(0).toLowerCase() + top.text.slice(1))}.`,
      meta: `${subName(d.subId)} · ${d.supplier}${f.length > 1 ? ` · +${f.length - 1} more issue${f.length > 2 ? 's' : ''}` : ''}`, fix: { label: 'Resolve', action: 'editDelivery', id: d.id },
    });
  });

  S.skips.filter(k => !k.booked && k.due <= horizon(WEEK)).forEach(k => {
    push({
      id: 'skip-' + k.id, sev: U.diff(t, k.due) <= 3 ? 'red' : 'amber', cat: 'Waste', subId: 'S06', due: k.due, link: '#/resources',
      title: `<b>Waste contractor</b>: ${k.service === 'Exchange' ? 'skip exchange' : 'skip placement'} (${esc(k.type)}) has not been booked.`,
      meta: `Due ${U.rel(k.due, t)} · ${k.location} · ${k.fill}% full`, fix: { label: 'Book now', action: 'bookSkip', id: k.id },
    });
  });

  S.emails.filter(e => ['Sent', 'Escalated'].includes(e.status) && e.dueAt < t).forEach(e => {
    push({
      id: 'em-' + e.id, sev: e.status === 'Escalated' ? 'red' : 'amber', cat: 'Communication', subId: e.subId, due: e.dueAt, link: '#/comms?tab=reminders',
      title: `<b>${esc(subName(e.subId))}</b>: response to logistics request overdue${e.reminders ? ` (${plural(e.reminders, 'reminder')} sent)` : ''}.`,
      meta: e.subject, fix: { label: e.status === 'Escalated' ? 'Call contact' : 'Send reminder', action: e.status === 'Escalated' ? 'openSub' : 'sendReminder', id: e.status === 'Escalated' ? e.subId : e.id },
    });
  });

  S.personnel.filter(p => p.access === 'Approved' && p.expiry && p.expiry >= t && U.diff(t, p.expiry) <= 14).forEach(p => {
    push({ id: 'exp-' + p.id, sev: 'amber', cat: 'Site access', subId: p.subId, due: p.expiry, link: '#/personnel?q=' + encodeURIComponent(p.name), title: `<b>${esc(p.name)}</b> (${esc(subName(p.subId))}): site access expires ${U.rel(p.expiry, t)}.`, meta: 'Renewal must be arranged through the approved guardroom process', fix: { label: 'View', href: '#/personnel?q=' + encodeURIComponent(p.name) } });
  });

  // Trade sequencing conflicts (same area, overlapping dates)
  sequencingConflicts().forEach(c => push({ id: 'seq-' + c.a.id + c.b.id, sev: 'amber', cat: 'Programme', due: c.from, link: '#/programme', title: `<b>Programme clash</b>: ${esc(c.a.name)} overlaps ${esc(c.b.name)} in ${esc(c.areaName)}.`, meta: `${U.fmt(c.from)} – ${U.fmt(c.to)} · confirm sequencing and protection`, fix: { label: 'View programme', href: '#/programme' } }));

  const order = { red: 0, amber: 1 };
  return out.sort((a, b) => order[a.sev] - order[b.sev] || a.due.localeCompare(b.due));
}

function levelsOf(areaTxt) {
  const m = String(areaTxt).replace(/–/g, '-').match(/levels?\s*(\d)(?:\s*-\s*(\d))?/i);
  if (!m) return [];
  const a = +m[1], b = m[2] ? +m[2] : a, out = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}
function sequencingConflicts() {
  const t = today(), out = [];
  const acts = S.activities.filter(a => a.end >= t && a.subId !== 'S06');
  for (let i = 0; i < acts.length; i++) for (let j = i + 1; j < acts.length; j++) {
    const a = acts[i], b = acts[j];
    if (a.subId === b.subId) continue;
    const pair = [sub(a.subId), sub(b.subId)].map(s => s && s.trade);
    const finishing = pair.includes('Flooring') && (pair.includes('Decorating') || pair.includes('Suspended ceilings') || pair.includes('Furniture installation'));
    if (!finishing) continue;
    const common = levelsOf(a.area).filter(l => levelsOf(b.area).includes(l));
    const shared = common.length > 0;
    if (!shared || !U.overlaps(a.start, a.end, b.start, b.end)) continue;
    const from = a.start > b.start ? a.start : b.start, to = a.end < b.end ? a.end : b.end;
    out.push({ a, b, from, to, areaName: common.length > 1 ? `Levels ${common[0]}–${common[common.length - 1]}` : `Level ${common[0]}` });
  }
  return out;
}

/* ---------- Programme analysis (simulated AI) ---------- */
function analyseProgramme() {
  const t = today(), h14 = horizon(14), h21 = horizon(21);
  const upcoming = S.activities.filter(a => a.start <= h21 && a.end >= t && a.subId).sort((a, b) => a.start.localeCompare(b.start));
  const commencing = upcoming.filter(a => a.start >= t && a.start <= h21);
  const findings = { commencing: [], contact: [], deliveries: [], access: [], inductions: [], confirmations: [], conflicts: [] };
  const proposed = [];
  const addAction = (text, subId, due, priority, kind, ref) => { if (!proposed.some(p => p.text === text)) proposed.push({ text, subId, due, priority, kind, ref }); };

  commencing.forEach(a => {
    const s = sub(a.subId);
    findings.commencing.push(`${s.name} – ${a.name} starts ${U.fmt(a.start)}`);
    const lastOut = S.emails.filter(e => e.subId === s.id && e.activityId === a.id && e.sentAt).sort((x, y) => y.sentAt.localeCompare(x.sentAt))[0];
    if (!lastOut) {
      findings.contact.push(`${s.name} (${s.contact}) – no logistics request issued for ${a.name}`);
      addAction(`Send logistics information request to ${s.name} for ${a.name}`, s.id, U.add(a.start, -10) < t ? t : U.add(a.start, -10), U.diff(t, a.start) <= 10 ? 'High' : 'Medium', 'email', a.id);
    } else if (lastOut.status !== 'Responded') {
      findings.contact.push(`${s.name} – request sent ${U.short(lastOut.sentAt)}, no response yet`);
      findings.confirmations.push(`${s.name}: awaiting reply to "${lastOut.subject.replace('Action required: ', '')}"`);
      addAction(`Chase ${s.name} for response (sent ${U.short(lastOut.sentAt)})`, s.id, t, 'High', 'reminder', lastOut.id);
    }
  });
  upcoming.forEach(a => {
    const s = sub(a.subId);
    const r = subReadiness(s);
    if (r.missing > 0 && a.start >= t) {
      findings.access.push(`${s.name}: ${r.missing} of ${s.operatives} operatives not yet registered`);
      addAction(`Obtain workforce details from ${s.name} (${r.missing} operatives)`, s.id, U.add(a.start, -S.settings.accessLeadDays) < t ? t : U.add(a.start, -S.settings.accessLeadDays), 'High', 'email', a.id);
    }
    const pend = personnelOf(s.id).filter(p => p.access !== 'Approved' && p.firstDay <= a.end && p.firstDay >= U.add(t, -14));
    if (pend.length) {
      findings.access.push(`${s.name}: ${pend.length} operative(s) – ${[...new Set(pend.map(p => p.access.toLowerCase()))].join(' / ')}`);
      addAction(`Confirm guardroom access status for ${pend.length} ${s.name} operative(s)`, s.id, U.add(pend.map(p => p.firstDay).sort()[0], -2) < t ? t : U.add(pend.map(p => p.firstDay).sort()[0], -2), 'High', 'access', s.id);
    }
    const ind = personnelOf(s.id).filter(p => p.firstDay >= t && p.firstDay <= h21 && !['Completed', 'Booked'].includes(p.induction));
    if (ind.length) {
      findings.inductions.push(`${s.name}: ${ind.length} induction(s) needed by ${U.fmt(ind.map(p => p.firstDay).sort()[0])}`);
      addAction(`Book site inductions for ${ind.length} ${s.name} operative(s)`, s.id, U.add(ind.map(p => p.firstDay).sort()[0], -S.settings.inductionLeadDays) < t ? t : U.add(ind.map(p => p.firstDay).sort()[0], -S.settings.inductionLeadDays), 'High', 'induction', s.id);
    }
    const dels = S.deliveries.filter(d => d.activityId === a.id && d.status !== 'Cancelled' && d.date >= U.add(t, -1));
    if (!dels.length && a.start >= t) {
      const mats = (a.materials && a.materials.length ? a.materials : (a.logistics || []).filter(l => /deliver/i.test(l)));
      if (mats.length) {
        findings.deliveries.push(`${a.name}: ${mats.join(', ')} – no booking yet`);
        addAction(`Request delivery booking from ${s.name} (${mats[0]})`, s.id, U.add(a.start, -5) < t ? t : U.add(a.start, -5), 'Medium', 'delivery', a.id);
      }
    }
    dels.filter(d => ACTIVE_D.includes(d.status)).forEach(d => {
      findings.deliveries.push(`${d.label} – ${U.fmt(d.date)} ${d.time}, ${d.vehicle} (${d.status.toLowerCase()})`);
      if (d.status !== 'Confirmed') findings.confirmations.push(`${d.label} (${d.id}) – ${d.status.toLowerCase()}, guardroom ${d.guardroom.toLowerCase()}`);
      deliveryFlags(d).forEach(f => {
        if (['oversize', 'storage', 'conflict', 'equipclash', 'early', 'equip', 'noequip'].includes(f.code)) findings.conflicts.push(`${d.label}: ${f.text}`);
        if (f.sev === 'red') addAction(`${d.label}: ${f.text}`, d.subId, d.date <= t ? t : U.add(d.date, -2) < t ? t : U.add(d.date, -2), 'High', 'deliveryfix', d.id);
      });
    });
  });
  sequencingConflicts().forEach(c => {
    findings.conflicts.push(`${c.a.name} overlaps ${c.b.name} (${c.areaName}, ${U.short(c.from)}–${U.short(c.to)})`);
    addAction(`Confirm sequencing between ${subName(c.a.subId)} and ${subName(c.b.subId)} in ${c.areaName}`, '', t, 'Medium', 'manual', '');
  });
  S.skips.filter(k => !k.booked && k.due <= h14).forEach(k => {
    findings.conflicts.push(`Skip ${k.service.toLowerCase()} (${k.type}) due ${U.fmt(k.due)} – not booked`);
    addAction(`Book ${k.type} ${k.service.toLowerCase()} with GreenCycle for ${U.fmt(k.due)}`, 'S06', U.add(k.due, -2) < t ? t : U.add(k.due, -2), 'High', 'skip', k.id);
  });
  const labourShort = S.labour.find(l => l.available.some((v, i) => v < l.demand[i]));
  if (labourShort) findings.conflicts.push(`${labourShort.role}: demand exceeds availability on ${l2days(labourShort)}`);

  Object.keys(findings).forEach(k => { findings[k] = [...new Set(findings[k])]; });
  const prioOrder = { High: 0, Medium: 1, Low: 2 };
  proposed.sort((a, b) => prioOrder[a.priority] - prioOrder[b.priority] || a.due.localeCompare(b.due));
  return { ranAt: t, ranTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), activities: upcoming.length, findings, proposed };
}
function l2days(l) {
  const mon = U.add(today(), ((8 - U.dow(today())) % 7) || 7);
  return l.available.map((v, i) => (v < l.demand[i] ? U.wd(U.add(mon, i)) : null)).filter(Boolean).join(', ');
}

/* ---------- Email generation (simulated AI drafting) ---------- */
function portalLink(subId) {
  const base = location.href.split('#')[0];
  return `${base}#/portal/${subId}?token=DEMO-${subId}-${(S.seededOn || '').replace(/-/g, '')}`;
}
function generateEmail(subId, activityId) {
  const s = sub(subId);
  const a = act(activityId) || nextActivity(subId);
  const r = subReadiness(s);
  const dels = deliveriesOf(subId).filter(d => ACTIVE_D.includes(d.status));
  const due = U.add(today(), S.settings.responseDays);
  const first = (s.contact || '').split(' ')[0] || 'there';
  const actName = a ? a.name : s.works;
  const plannedMats = a ? ((a.materials && a.materials.length) ? a.materials : (a.logistics || []).filter(l => /deliver/i.test(l))) : [];
  const lines = [
    `Dear ${first},`,
    '',
    `Our four-week lookahead programme shows ${s.name} ${a && a.start <= today() ? 'currently working on' : 'commencing'} ${actName}${a ? ` in ${a.area}` : ''}${a ? ` from ${U.fmtLong(a.start)} (planned completion ${U.fmt(a.end)})` : ''}.`,
    '',
    `To make sure your operatives, materials and vehicles can access site without delay, please confirm the following by ${U.fmtLong(due)}:`,
    '',
    `1. Number of operatives attending (programme allowance: ${s.operatives}; currently registered with us: ${r.registered}).`,
    `2. Proposed start date${a ? ` (programme date: ${U.fmt(a.start)})` : ''}.`,
    `3. Confirmation of access arrangements – each operative must submit identification through the approved guardroom process. Please do not send identification documents by email or through the portal.${r.pending ? ` We currently show ${plural(r.pending, 'operative')} without confirmed access.` : ''}`,
    `4. Site induction requirements – how many operatives are new to site and preferred induction dates.`,
    `5. Planned material deliveries${plannedMats.length ? ` (we anticipate: ${plannedMats.join(', ').toLowerCase()})` : ''}${dels.length ? `. We hold ${plural(dels.length, 'delivery booking')}: ${dels.map(d => `${d.label} on ${U.fmt(d.date)}`).join('; ')}` : ''}.`,
    `6. Vehicle details for each delivery – vehicle type, size and registration. Articulated or oversized vehicles need an escort and must be agreed in advance.`,
    `7. Unloading requirements – equipment needed (forklift, telehandler, pallet truck) and who will unload.`,
    '',
    'You can provide all of this in a few minutes using your secure subcontractor portal:',
    portalLink(subId),
    '',
    `Deliveries must be booked at least ${S.settings.bookingDeadlineHours} hours in advance. Vehicles without a booking may be turned away at the gate.`,
    '',
    'Many thanks,',
    '',
    S.settings.managerName,
    'Logistics Manager – HMS Collingwood Accommodation Project (demo)',
    'Reds10 Logistics Intelligence · simulated message – not sent',
  ];
  return {
    subject: `Action required: ${actName} – workforce, access & delivery details`,
    body: lines.join('\n'),
    dueAt: due,
  };
}
function reminderBody(e) {
  const s = sub(e.subId);
  return `Dear ${(s.contact || '').split(' ')[0]},\n\nThis is a reminder that we have not yet received your response to our request of ${U.fmtLong(e.sentAt)} ("${e.subject}").\n\nWithout this information we cannot confirm site access or delivery slots, which may delay your start. Please respond today using your portal link:\n${portalLink(e.subId)}\n\nKind regards,\n${S.settings.managerName}\nLogistics Manager (demo – not sent)`;
}

/* ---------- Upcoming communications needed ---------- */
function commsCandidates() {
  const t = today();
  return S.activities.filter(a => a.subId && a.start >= U.add(t, -3) && a.start <= horizon(21) && a.subId !== 'S06')
    .filter(a => !S.emails.some(e => e.activityId === a.id && e.status !== 'Discarded'))
    .sort((a, b) => a.start.localeCompare(b.start));
}

function reminderQueue() {
  const t = today();
  return S.emails.filter(e => e.status === 'Sent' && e.dueAt < t)
    .map(e => ({ e, escalate: e.reminders >= S.settings.escalateAfter, overdueDays: U.diff(e.dueAt, t) }));
}

function logComm(subId, dir, channel, subject) {
  S.comms.push({ id: 'C' + Date.now() + Math.floor(Math.random() * 1000), subId, date: today(), dir, channel, subject });
}

/* ---------- Report data ---------- */
function currentWeekStats() {
  const m = metrics(), r = readiness(), t = today();
  const wkStart = U.mondayOf(t), wkEnd = U.add(wkStart, 6);
  const inWeek = d => d >= wkStart && d <= wkEnd;
  const failed = S.deliveries.filter(d => d.status === 'Failed delivery' && inWeek(d.date)).length;
  const starters = S.personnel.filter(p => p.firstDay >= U.add(t, -28) && p.firstDay <= U.add(t, 1));
  const approvedBefore = starters.length ? pct(starters.filter(p => p.access === 'Approved').length, starters.length) : 100;
  // deliveries whose booking deadline has already passed – were they booked in time?
  const recent = S.deliveries.filter(d => d.date >= U.add(t, -14) && d.date <= U.add(t, Math.ceil(S.settings.bookingDeadlineHours / 24)) && d.status !== 'Cancelled');
  const bookedAdv = recent.length ? pct(recent.filter(d => d.guardroom === 'Booked').length, recent.length) : 100;
  const accessFail = S.personnel.filter(p => ['Rejected', 'Expired'].includes(p.access) && p.firstDay <= horizon(WEEK)).length;
  const lostHours = failed * 6 + accessFail * 8 + m.awaiting.filter(p => p.firstDay <= t).length * 8;
  const responses = S.emails.filter(e => ['Sent', 'Escalated'].includes(e.status)).length;
  return {
    week: wkStart, approved: approvedBefore, booked: bookedAdv, failed, accessFail, lostHours, readiness: r.score, responses,
    cost: lostHours * S.settings.labourRate + failed * S.settings.failedDeliveryCost + accessFail * 120,
  };
}
function compliance() {
  return S.subcontractors.map(s => {
    const ppl = personnelOf(s.id);
    const pAcc = ppl.length ? pct(ppl.filter(p => p.access === 'Approved').length, ppl.length) : (s.operatives ? 0 : 100);
    const dels = deliveriesOf(s.id).filter(d => d.status !== 'Cancelled');
    const pDel = dels.length ? pct(dels.filter(d => d.guardroom === 'Booked' && d.status !== 'Failed delivery').length, dels.length) : 100;
    const em = emailsOf(s.id).filter(e => e.sentAt);
    const pResp = em.length ? pct(em.filter(e => e.status === 'Responded').length, em.length) : 100;
    const r = subReadiness(s);
    const pWf = s.operatives ? pct(Math.min(r.registered, s.operatives), s.operatives) : 100;
    return { s, pAcc, pDel, pResp, pWf, score: Math.round(pAcc * 0.35 + pDel * 0.25 + pResp * 0.2 + pWf * 0.2) };
  }).sort((a, b) => b.score - a.score);
}
