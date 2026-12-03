/* Views part 1: navigation, dashboard, gate list, programme, subcontractors, personnel, deliveries. */
'use strict';

const UI = {
  gateDay: null, persTab: 'register', delTab: 'register', chaseTab: 'chase', inboxSel: null, ccSel: null,
  pf: { q: '', sub: '', state: '', upcoming: true },
  df: { q: '', sub: '', state: '', range: 'upcoming' },
  sf: { q: '', trade: '' },
  analysisRunning: false,
};

const ICON = {
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  gate: '<path d="M3 21V8l9-5 9 5v13M7 21v-8h10v8M7 17h10"/>',
  gantt: '<path d="M3 5h10M7 10h12M5 15h9M10 20h10" />',
  sub: '<path d="M3 21V7l9-4 9 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01"/>',
  people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  truck: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7M5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5"/>',
  check: '<path d="M4 4h16v16H4zM8 12l3 3 5-6"/>',
  ai: '<path d="M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9zM5 15l.6 1.4L7 17l-1.4.6L5 19l-.6-1.4L3 17l1.4-.6z"/>',
  mail: '<path d="M4 4h16v16H4zM4 6l8 7 8-7"/>',
  portal: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  chart: '<path d="M3 3v18h18M7 15l4-4 3 3 6-7"/>',
  cog: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
};
const icon = (k, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const sparkle = () => icon('ai');

const NAV = [
  { group: 'Overview' },
  { id: 'dashboard', label: 'Dashboard', icon: 'dash' },
  { id: 'gate', label: 'Gate list', icon: 'gate' },
  { group: 'Guardroom bookings' },
  { id: 'personnel', label: 'Personnel', icon: 'people', count: () => needsConfirmation(WEEK).filter(x => x.kind === 'person').length },
  { id: 'deliveries', label: 'Deliveries', icon: 'truck', count: () => needsConfirmation(WEEK).filter(x => x.kind === 'delivery').length },
  { id: 'confirmations', label: 'Confirmations', icon: 'check', count: () => S.ccInbox.filter(c => !c.processed).length, amber: true },
  { id: 'chasing', label: 'Chasing', icon: 'mail', count: () => chaseList().filter(c => !c.open).length + reminderQueue().length, amber: true },
  { group: 'Planning' },
  { id: 'subcontractors', label: 'Subcontractors', icon: 'sub' },
  { id: 'programme', label: 'Lookahead programme', icon: 'gantt' },
  { id: 'portal', label: 'Subcontractor portal', icon: 'portal' },
  { group: 'Insight' },
  { id: 'reports', label: 'Reports', icon: 'chart' },
  { id: 'settings', label: 'Settings', icon: 'cog' },
];

function renderNav(active) {
  document.getElementById('nav').innerHTML = NAV.map(n => {
    if (n.group) return `<div class="nav-group">${n.group}</div>`;
    const c = n.count ? n.count() : 0;
    return `<a class="nav-link ${active === n.id ? 'active' : ''}" href="#/${n.id}">${icon(n.icon)}<span>${n.label}</span>${c ? `<span class="nav-count ${n.amber ? 'amber' : ''}">${c}</span>` : ''}</a>`;
  }).join('');
}

function pageHead(eyebrow, title, desc, actions = '') {
  return `<div class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div><div class="btn-group">${actions}</div></div>`;
}
function subOptions(selected, blank = 'All subcontractors') {
  return `<option value="">${blank}</option>` + S.subcontractors.slice().sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
}
function opts(list, selected, blank) {
  return (blank != null ? `<option value="">${blank}</option>` : '') + list.map(v => `<option ${v === selected ? 'selected' : ''}>${esc(v)}</option>`).join('');
}
const STATE_OPTS = [['notbooked', 'Not booked'], ['unverified', 'Unverified (no proof)'], ['confirmed', 'Confirmed'], ['rejected', 'Rejected'], ['expired', 'Expired']];
const stateSelect = (key, val, blank) => `<select data-change="${key}"><option value="">${blank}</option>${STATE_OPTS.map(([k, l]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

function ccRuleBanner(compact) {
  return `<div class="notice dark cc-rule"><span class="ni">✉</span><div><b>Mandatory CC rule.</b> Subcontractors book their own operatives and vehicles with the guardroom and <b>must CC <span class="mono">${esc(S.settings.ccAddress)}</span></b> on every booking email${compact ? '' : `, or phone the logistics team on <b>${esc(S.settings.logisticsPhone)}</b> if they booked by phone`}. <b>No CC or call = treated as not booked</b> and chased automatically.</div></div>`;
}

/* A row for something arriving that is not yet confirmed. */
function ncRow(x, opt = {}) {
  const r = x.rec, s = sub(x.subId);
  const left = x.left != null ? x.left : deadlineLeft(x.date, x.time);
  const sev = left <= 24 || ['rejected', 'expired'].includes(x.state.key) ? 'red' : 'amber';
  const what = x.kind === 'person'
    ? `<b>${esc(r.name)}</b> <span class="muted">· ${esc(r.trade)}</span>`
    : `<b>${esc(r.label)}</b> <span class="muted">· ${esc(r.vehicle)} ${esc(r.reg || 'TBC')}</span>`;
  const btns = x.state.key === 'unverified'
    ? `<button class="btn btn-sm btn-primary" data-action="recordProof" data-id="${x.subId}" data-extra="${x.kind}:${x.id}">Record proof</button><button class="btn btn-sm" data-action="draftChase" data-id="${x.subId}">Chase</button>`
    : `<button class="btn btn-sm btn-primary" data-action="draftChase" data-id="${x.subId}">Chase</button><button class="btn btn-sm" data-action="recordProof" data-id="${x.subId}" data-extra="${x.kind}:${x.id}">Record proof</button>`;
  return `<div class="alert ${sev}"><div class="alert-ic">${x.kind === 'person' ? '👷' : '🚚'}</div><div style="min-width:0;flex:1"><div class="alert-title">${what}</div>
    <div class="alert-meta">${esc(s ? s.name : '')} · ${x.kind === 'person' ? 'first day' : 'arriving'} ${U.wd(x.date)} ${U.short(x.date)}${x.kind === 'delivery' ? ' ' + x.time : ''} · <b class="${sev === 'red' ? 'txt-bad' : 'txt-amber'}">${fmtLeft(left)}</b></div></div>
    ${statePill(x.state)}${opt.noButtons ? '' : `<div class="btn-group">${btns}</div>`}</div>`;
}

/* =================== DASHBOARD =================== */
function viewDashboard() {
  const t = today(), m = metrics(), r = readiness(), iss = issues();
  const nc = needsConfirmation(WEEK);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const kpi = (key, label, value, subl, cls) => `<button class="kpi ${cls}" data-action="kpi" data-kpi="${key}"><span class="kpi-go">↗</span><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${subl}</div></button>`;
  const rCls = r.score >= 85 ? 'green' : r.score >= 65 ? 'amber' : 'bad';
  const tm = U.add(t, 1);
  const tomorrow = arrivals(0, tm);
  const tBad = tomorrow.filter(x => x.state.key !== 'confirmed').length;
  const ccBySub = S.subcontractors.map(s => ({ label: s.name, value: ccCompliance(s.id) })).filter(x => x.value != null).sort((a, b) => a.value - b.value);
  const chase = m.chase.filter(c => !c.open);
  const pNot = m.pNot.length + m.missingCount;

  return `
  ${pageHead(`${U.fmtLong(t)} · arrivals to ${U.fmt(horizon(WEEK))}`, `${greet}, ${esc(S.settings.managerName.split(' ')[0])}`,
    `<b style="color:var(--${rCls})">${r.score}%</b> of the next 7 days’ arrivals have a <b>proven</b> guardroom booking. ${nc.length ? `${plural(nc.length, 'operative or vehicle', 'operatives or vehicles')} still need a CC’d email or call.` : 'Everything arriving is confirmed.'}`,
    `<button class="btn" data-action="weeklyReport">Weekly report</button><a class="btn" href="#/gate">Gate list</a><button class="btn btn-primary" data-action="draftAllChases">✉ Draft all chases${chase.length ? ` (${chase.length})` : ''}</button>`)}

  ${ccRuleBanner()}

  <div class="kpis">
    ${kpi('people', 'Operatives starting (7 days)', m.people.length + m.missingCount, `${m.people.length} named · ${m.missingCount} names outstanding`, 'blue')}
    ${kpi('pConf', 'Operatives confirmed', m.pConf.length, 'Booking proven by CC or call', 'green')}
    ${kpi('pUnv', 'Operatives unverified', m.pUnv.length, 'Said booked – no CC or call', m.pUnv.length ? 'amber' : 'green')}
    ${kpi('pNot', 'Operatives not booked', pNot, `${m.pNot.length} named · ${m.missingCount} not named`, pNot ? 'red' : 'green')}
    ${kpi('ccrate', 'CC compliance', (m.cc == null ? 100 : m.cc) + '%', 'Bookings where Reds10 was CC’d', m.cc >= 85 ? 'green' : m.cc >= 65 ? 'amber' : 'red')}
    ${kpi('dels', 'Deliveries (7 days)', m.dels.length, 'Vehicles due at the gate', 'blue')}
    ${kpi('dConf', 'Deliveries confirmed', m.dConf.length, `${pct(m.dConf.length, m.dels.length)}% of vehicles`, 'green')}
    ${kpi('dOpen', 'Deliveries not confirmed', m.dUnv.length + m.dNot.length, `${m.dNot.length} not booked · ${m.dUnv.length} no proof`, m.dUnv.length + m.dNot.length ? 'red' : 'green')}
    ${kpi('cc', 'CC emails to match', m.ccPending.length, 'In the confirmations inbox', m.ccPending.length ? 'amber' : 'green')}
    ${kpi('chase', 'Subcontractors to chase', m.chase.length, `${m.chase.filter(c => c.open).length} already chased`, chase.length ? 'red' : 'blue')}
  </div>

  <div class="grid g-main mb16">
    <div class="card">
      <div class="card-head"><h3>Needs confirmation – next 7 days</h3><span class="pill red nodot">${nc.filter(x => x.sev === 'red').length} urgent</span><span class="spacer"></span><a class="btn btn-sm" href="#/chasing">Chasing</a></div>
      <div class="alert-list">${nc.slice(0, 8).map(x => ncRow(x)).join('') || '<div class="empty">Every operative and vehicle arriving in the next 7 days has a proven guardroom booking.</div>'}
      ${nc.length > 8 ? `<div class="alert"><span class="muted small">+${nc.length - 8} more</span><span class="spacer"></span><button class="btn btn-sm" data-action="kpi" data-kpi="open">View all</button></div>` : ''}</div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Booking readiness</h3><span class="sub">Next 7 days</span></div>
      <div class="card-body">
        ${Charts.gauge(r.score, 'Proven')}
        <div class="mt16">${Charts.hbars([
          { label: 'Operatives confirmed', value: r.pPeople },
          { label: 'Deliveries confirmed', value: r.pDel },
          { label: 'CC compliance (all bookings)', value: r.cc },
        ], { max: 100, unit: '%', rag: true })}</div>
        <p class="small muted mt12">Confirmed = guardroom booking proven by a CC’d email or a logged call. Unnamed operatives count as not booked.</p>
      </div>
    </div>
  </div>

  <div class="grid g-main mb16">
    <div class="card">
      <div class="card-head"><h3>Tomorrow’s gate list</h3><span class="sub">${U.fmtLong(tm)}</span><span class="spacer"></span>${tomorrow.length ? `<span class="pill ${tBad ? 'red' : 'green'} nodot">${tBad ? `${tBad} not confirmed` : 'All confirmed'}</span>` : ''}<a class="btn btn-sm" href="#/gate?day=${tm}">Open</a></div>
      ${gateTable(tomorrow, true)}
    </div>
    <div class="card">
      <div class="card-head"><h3>CC compliance by subcontractor</h3><span class="sub">Share of bookings CC’d to Reds10</span></div>
      <div class="card-body">${ccBySub.length ? Charts.hbars(ccBySub, { max: 100, unit: '%', rag: true }) : '<div class="empty">No bookings yet.</div>'}</div>
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h3>Priority alerts</h3><span class="pill red nodot">${iss.filter(i => i.sev === 'red').length} critical</span><span class="pill amber nodot">${iss.filter(i => i.sev !== 'red').length} warning</span><span class="spacer"></span><button class="btn btn-sm" data-action="allAlerts">View all ${iss.length}</button></div>
    <div class="alert-list">${iss.slice(0, 6).map(alertRow).join('') || '<div class="empty">No alerts.</div>'}</div>
  </div>`;
}

function alertRow(a) {
  const fix = a.fix ? (a.fix.href ? `<a class="btn btn-sm" href="${a.fix.href}">${a.fix.label}</a>` : `<button class="btn btn-sm" data-action="${a.fix.action}" data-id="${a.fix.id}" ${a.fix.extra ? `data-extra="${a.fix.extra}"` : ''}>${a.fix.label}</button>`) : '';
  return `<div class="alert ${a.sev}"><div class="alert-ic">${a.sev === 'red' ? '!' : '•'}</div><div style="min-width:0;flex:1"><div class="alert-title">${a.title}</div><div class="alert-meta"><span class="tag">${a.cat}</span> ${esc(a.meta || '')}</div></div><div class="btn-group">${fix}<a class="btn btn-sm" href="${a.link}" title="Open record">↗</a></div></div>`;
}

/* =================== GATE LIST =================== */
function gateTable(list, compact) {
  if (!list.length) return '<div class="empty">Nothing booked to arrive.</div>';
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Time</th><th>${compact ? 'Arrival' : 'Operative / vehicle'}</th>${compact ? '' : '<th>Subcontractor</th>'}<th>Guardroom booking</th><th>Proof</th>${compact ? '' : '<th></th>'}</tr></thead><tbody>
  ${list.map(x => {
    const r = x.rec, ok = x.state.key === 'confirmed';
    return `<tr class="${ok ? '' : x.state.key === 'unverified' ? 'row-warn' : 'row-alert'}">
      <td class="nowrap"><b>${x.time}</b></td>
      <td>${x.kind === 'person' ? `<div class="t-main">👷 ${esc(r.name)}</div><div class="t-sub">${esc(r.trade)}${compact ? ' · ' + esc(subName(x.subId)) : ''}</div>` : `<div class="t-main">🚚 ${esc(r.vehicle)} · ${esc(r.reg || 'TBC')}</div><div class="t-sub">${esc(r.label)} · ${esc(r.supplier)}${compact ? ' · ' + esc(subName(x.subId)) : ''}</div>`}</td>
      ${compact ? '' : `<td><a href="#/subcontractors/${x.subId}">${esc(subName(x.subId))}</a></td>`}
      <td>${statePill(x.state)}</td><td>${proofBadge(r)}</td>
      ${compact ? '' : `<td class="nowrap">${ok ? '' : `<div class="btn-group"><button class="btn btn-xs btn-primary" data-action="recordProof" data-id="${x.subId}" data-extra="${x.kind}:${x.id}">Record proof</button><button class="btn btn-xs" data-action="draftChase" data-id="${x.subId}">Chase</button></div>`}</td>`}</tr>`;
  }).join('')}</tbody></table></div>`;
}

function viewGate(params) {
  const t = today();
  if (params.day) UI.gateDay = params.day;
  if (!UI.gateDay || UI.gateDay < t || UI.gateDay > U.add(t, 7)) UI.gateDay = U.add(t, 1);
  const day = UI.gateDay;
  const days = Array.from({ length: 8 }, (_, i) => U.add(t, i));
  const list = arrivals(0, day);
  const people = list.filter(x => x.kind === 'person'), vehicles = list.filter(x => x.kind === 'delivery');
  const bad = list.filter(x => x.state.key !== 'confirmed');
  const cont = S.personnel.filter(p => p.firstDay < day && ['Booked', 'Approved'].includes(p.access) && (!p.expiry || p.expiry >= day) && activitiesOf(p.subId).some(a => a.start <= day && a.end >= day));
  return `${pageHead('Overview', 'Gate list', 'Everything due at the gate on a given day, cross-checked against the proof Reds10 holds. Use it to catch anyone or anything that would be turned away.', `<button class="btn" data-action="draftAllChases">✉ Chase all unconfirmed</button>`)}
  <div class="card mb16"><div class="card-head"><div class="seg">${days.map(d => {
    const n = arrivals(0, d).filter(x => x.state.key !== 'confirmed').length;
    return `<button class="${d === day ? 'active' : ''}" data-action="gateDay" data-day="${d}">${d === t ? 'Today' : U.DAYS[U.dow(d)].slice(0, 3)}${n ? ` <span class="pill red nodot" style="padding:0 5px;font-size:10px">${n}</span>` : ''}<span class="d">${U.short(d)}</span></button>`;
  }).join('')}</div></div>
  <div class="stat-row">
    <div class="stat"><div class="v">${people.length}</div><div class="l">New operatives (first day)</div></div>
    <div class="stat"><div class="v">${vehicles.length}</div><div class="l">Delivery vehicles</div></div>
    <div class="stat"><div class="v" style="color:${bad.length ? 'var(--bad)' : 'var(--green)'}">${bad.length}</div><div class="l">Without proven booking</div></div>
    <div class="stat"><div class="v">${cont.length}</div><div class="l">Continuing operatives (pass held)</div></div>
  </div></div>
  ${bad.length ? `<div class="notice red"><span class="ni">⚠</span><div><b>${plural(bad.length, 'arrival')} on ${U.fmtLong(day)} could be refused at the gate:</b> ${bad.map(x => esc(itemName(x))).join('; ')}.</div></div>` : list.length ? `<div class="notice"><span class="ni">✓</span><div>Every arrival on ${U.fmtLong(day)} has a proven guardroom booking.</div></div>` : ''}
  <div class="grid g2">
    <div class="card"><div class="card-head"><h3>Operatives – first day on site</h3><span class="sub">${people.length}</span></div>${gateTable(people)}</div>
    <div class="card"><div class="card-head"><h3>Delivery vehicles</h3><span class="sub">${vehicles.length}</span></div>${gateTable(vehicles)}</div>
  </div>
  <p class="small muted mt12">Internal cross-check only. The guardroom’s own booking list is the authority for access – this view shows what Reds10 can prove. Simulated data.</p>`;
}

/* =================== PROGRAMME =================== */
function viewProgramme() {
  const ws = S.programme.windowStart;
  const days = Array.from({ length: 28 }, (_, i) => U.add(ws, i));
  const we = days[27], t = today();
  const acts = S.activities.slice().sort((a, b) => a.start.localeCompare(b.start));
  const ti = U.diff(ws, t);
  const head = `<div class="g-row g-head"><div class="g-label" style="cursor:default"><span class="g-name">Activity</span><span class="g-sub">Subcontractor</span></div>
    <div><div class="g-track">${[0, 1, 2, 3].map(w => `<div class="g-week">Week ${w + 1} · w/c ${U.short(days[w * 7])}</div>`).join('')}</div>
    <div class="g-track">${days.map(d => `<div class="g-headcell ${d === t ? 'today' : ''}">${U.DAYS[U.dow(d)][0]}<b>${U.parse(d).getDate()}</b></div>`).join('')}</div></div></div>`;
  const rows = acts.map(a => {
    const s = sub(a.subId);
    const st = a.start < ws ? ws : a.start, en = a.end > we ? we : a.end;
    const visible = a.end >= ws && a.start <= we;
    const left = (U.diff(ws, st) / 28) * 100, width = ((U.diff(st, en) + 1) / 28) * 100;
    const rag = activityRAG(a), risks = activityRisks(a);
    const tip = `${a.name}\n${U.fmt(a.start)} – ${U.fmt(a.end)}\n${risks.map(r => '• ' + r.text).join('\n') || 'All bookings confirmed'}`;
    return `<div class="g-row"><div class="g-label" data-action="editActivity" data-id="${a.id}"><span class="g-name">${esc(a.name)}</span><span class="g-sub">${esc(s ? s.name : 'Unassigned')}</span></div>
      <div class="g-track">${days.map(d => `<div class="g-day ${U.isWeekend(d) ? 'we' : ''} ${d === t ? 'today' : ''}"></div>`).join('')}
      ${ti >= 0 && ti < 28 ? `<div class="g-todayline" style="left:calc(${((ti + 0.5) / 28) * 100}% - 1px)"></div>` : ''}
      ${visible ? `<div class="g-bar ${rag} ${a.start < ws ? 'cut-l' : ''} ${a.end > we ? 'cut-r' : ''}" style="left:calc(${left}% + 2px);width:calc(${width}% - 4px)" title="${esc(tip)}" data-action="editActivity" data-id="${a.id}"><div class="prog" style="width:${a.progress || 0}%"></div><span>${esc(s ? s.name : a.name)}${risks.length && rag !== 'grey' ? ` · ${risks.length} issue${risks.length > 1 ? 's' : ''}` : ''}</span></div>` : ''}
      </div></div>`;
  }).join('');

  return `
  ${pageHead('Planning', 'Lookahead programme', `${esc(S.programme.source)} · ${S.activities.length} activities · ${U.fmt(ws)} – ${U.fmt(we)}. The programme tells us who is coming, so we know whose bookings to check.`,
    `<label class="btn" for="prog-upload">⤒ Upload programme</label><input id="prog-upload" type="file" accept=".csv,.xlsx,.xls,.pdf" class="hide" data-change="uploadProgramme">
     <button class="btn" data-action="sampleCsv">Sample CSV</button>
     <button class="btn" data-action="useDemoProgramme">Use demo data</button>
     <button class="btn" data-action="editActivity" data-id="">+ Activity</button>
     <button class="btn btn-ai" data-action="analyse">${sparkle()} Check bookings</button>`)}

  <div class="card mb16">
    <div class="card-head"><h3>Programme – Gantt view</h3>
      <div class="legend"><span><i style="background:var(--green)"></i>All bookings confirmed</span><span><i style="background:#E39324"></i>Bookings outstanding</span><span><i style="background:var(--red)"></i>Arrival at risk</span><span><i style="background:#6B737D"></i>Complete</span></div>
      <span class="spacer"></span><div class="btn-group"><button class="btn btn-sm" data-action="shiftWindow" data-n="-7">← Week</button><button class="btn btn-sm" data-action="shiftWindow" data-n="0">This week</button><button class="btn btn-sm" data-action="shiftWindow" data-n="7">Week →</button></div>
    </div>
    <div class="gantt-wrap"><div class="gantt">${head}${rows}</div></div>
  </div>

  <div id="analysis-area">${S.analysis ? analysisPanel(S.analysis) : `<div class="card ai-panel mb16"><div class="card-body"><div class="ai-head"><div class="ai-orb">${sparkle()}</div><div style="flex:1"><h3 style="font-size:15px">Booking check</h3><p class="muted small" style="margin:2px 0 0">Reads the next 21 days of the lookahead and works out who must be booked in with the guardroom, what proof we hold, and who to chase.</p></div><button class="btn btn-ai" data-action="analyse">${sparkle()} Check bookings</button></div></div></div>`}</div>

  <div class="card">
    <div class="card-head"><h3>Activities & booking status</h3></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Activity</th><th>Subcontractor</th><th>Start</th><th>Finish</th><th>Operatives</th><th>Booking issues</th><th>Status</th><th></th></tr></thead><tbody>
    ${acts.map(a => {
      const rag = activityRAG(a), risks = activityRisks(a), s = sub(a.subId), r = s ? subReadiness(s) : null;
      return `<tr><td><div class="t-main">${esc(a.name)}</div><div class="t-sub">${esc(a.area)} · ${activityState(a)}</div></td>
      <td>${a.subId ? `<a href="#/subcontractors/${a.subId}">${esc(subName(a.subId))}</a>` : '<span class="muted">Unassigned</span>'}</td>
      <td class="nowrap">${U.fmt(a.start)}</td><td class="nowrap">${U.fmt(a.end)}</td>
      <td class="nowrap">${r ? `<b>${r.confirmed}</b><span class="muted">/${s.operatives} confirmed</span>` : '—'}</td>
      <td>${risks.map(x => `<span class="flag ${x.sev}">${esc(x.text)}</span>`).join('') || (rag === 'grey' ? '' : '<span class="pill green nodot">None</span>')}</td>
      <td>${pill(rag === 'green' ? 'Ready' : rag === 'red' ? 'Action required' : rag === 'grey' ? 'Complete' : 'At risk')}</td>
      <td><button class="btn btn-xs" data-action="editActivity" data-id="${a.id}">Edit</button></td></tr>`;
    }).join('')}
    </tbody></table></div>
  </div>`;
}

function analysisPanel(an) {
  const f = an.findings;
  const block = (title, arr, empty) => `<div class="finding"><h4>${title}<span class="n">${arr.length}</span></h4>${arr.length ? `<ul>${arr.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}${arr.length > 8 ? `<li class="muted">+${arr.length - 8} more</li>` : ''}</ul>` : `<div class="small muted">${empty}</div>`}</div>`;
  return `<div class="card ai-panel mb16">
    <div class="card-head"><div class="ai-orb">${sparkle()}</div><div><h3>Booking check</h3><div class="sub">${an.activities} activities over the next 21 days · ${U.fmt(an.ranAt)} ${an.ranTime} · <span class="tag sim">Simulated AI</span></div></div><span class="spacer"></span><button class="btn btn-sm" data-action="analyse">↻ Re-run</button></div>
    <div class="card-body">
      <div class="finding-grid">
        ${block('Subcontractors starting', f.commencing, 'None in window')}
        ${block('No booking request sent', f.contact, 'All contacted')}
        ${block('Operative names outstanding', f.names, 'All named')}
        ${block('Operatives not booked', f.people, 'None')}
        ${block('Vehicles not booked', f.deliveries, 'None')}
        ${block('Booked but no proof (no CC / call)', f.proof, 'All proven')}
        ${block('CC emails to match', f.cc, 'Inbox clear')}
      </div>
      <div class="mt24 row between"><h3 style="font-size:15px">Proposed actions <span class="muted small">(${an.proposed.length})</span></h3>
        <div class="btn-group"><button class="btn btn-sm" data-action="selAll">Select all</button><button class="btn btn-sm btn-dark" data-action="addProposed">Add to action list</button><button class="btn btn-sm btn-ai" data-action="draftProposed">${sparkle()} Draft emails for selected</button></div></div>
      <div id="proposed">${an.proposed.map((p, i) => {
        const exists = S.actions.some(a => a.text === p.text);
        return `<label class="proposed-action"><input type="checkbox" data-i="${i}" ${exists ? '' : 'checked'}><div style="flex:1"><div class="strong">${esc(p.text)}</div><div class="small muted">${p.subId ? esc(subName(p.subId)) + ' · ' : ''}Due ${U.fmt(p.due)} ${exists ? '· <b style="color:var(--green)">already in action list</b>' : ''}</div></div>${pill(p.priority)}</label>`;
      }).join('') || '<div class="empty">No actions required.</div>'}</div>
    </div>
  </div>`;
}

/* =================== SUBCONTRACTORS =================== */
function viewSubcontractors(id) {
  if (id) return viewSubDetail(id);
  const f = UI.sf, q = f.q.toLowerCase();
  const trades = [...new Set(S.subcontractors.map(s => s.trade))].sort();
  const list = S.subcontractors.filter(s => (!q || [s.name, s.trade, s.contact, s.email, s.works].join(' ').toLowerCase().includes(q)) && (!f.trade || s.trade === f.trade));
  return `${pageHead('Planning', 'Subcontractors', 'Who is responsible for booking each operative and vehicle, and how reliably they CC us.', `<button class="btn btn-primary" data-action="editSub" data-id="">+ Add subcontractor</button>`)}
  <div class="card">
    <div class="toolbar"><input type="search" placeholder="Search company, trade, contact…" value="${esc(f.q)}" data-input="sf.q"><select data-change="sf.trade">${opts(trades, f.trade, 'All trades')}</select><span class="spacer"></span><span class="small muted">${list.length} shown</span></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Company</th><th>Booking contact</th><th>Next works</th><th>Operatives</th><th>Booking status</th><th>Deliveries</th><th>CC compliance</th><th></th></tr></thead><tbody>
    ${list.map(s => {
      const r = subReadiness(s), na = nextActivity(s.id), cc = ccCompliance(s.id);
      const dl = deliveriesOf(s.id).filter(d => ACTIVE_D.includes(d.status) && d.date >= today());
      const dOk = dl.filter(d => dState(d).key === 'confirmed').length;
      return `<tr class="clickable" data-action="go" data-href="#/subcontractors/${s.id}">
        <td><div class="t-main">${esc(s.name)}</div><div class="t-sub">${esc(s.trade)}</div></td>
        <td><div>${esc(s.contact)}</div><div class="t-sub">${esc(s.email)}<br>${esc(s.phone)}</div></td>
        <td style="max-width:220px">${na ? `${esc(na.name)}<div class="t-sub">from ${U.fmt(na.start)}</div>` : esc(s.works)}</td>
        <td class="nowrap"><b>${r.confirmed}</b><span class="muted">/${s.operatives} confirmed</span>${r.unverified ? `<div class="t-sub txt-amber">${r.unverified} unverified</div>` : ''}${r.notbooked ? `<div class="t-sub txt-bad">${r.notbooked} not booked</div>` : ''}${r.missing ? `<div class="t-sub txt-bad">${r.missing} not named</div>` : ''}</td>
        <td>${pill(r.status, statusLabel(r.status))}</td>
        <td>${dl.length ? `<b>${dOk}</b><span class="muted">/${dl.length} confirmed</span>` : '<span class="muted">—</span>'}</td>
        <td>${cc == null ? '<span class="muted">—</span>' : `<span class="pill ${cc >= 85 ? 'green' : cc >= 65 ? 'amber' : 'red'} nodot">${cc}%</span>`}</td>
        <td class="nowrap"><button class="btn btn-xs" data-action="editSub" data-id="${s.id}">Edit</button></td></tr>`;
    }).join('') || '<tr><td colspan="8" class="empty">No subcontractors match.</td></tr>'}
    </tbody></table></div>
  </div>`;
}

function viewSubDetail(id) {
  const s = sub(id);
  if (!s) return `<div class="empty">Subcontractor not found. <a href="#/subcontractors">Back</a></div>`;
  const t = today();
  const r = subReadiness(s), acts = activitiesOf(id), ppl = personnelOf(id).sort((a, b) => b.firstDay.localeCompare(a.firstDay)), dels = deliveriesOf(id).sort((a, b) => a.date.localeCompare(b.date));
  const hist = S.comms.filter(c => c.subId === id).sort((a, b) => b.date.localeCompare(a.date));
  const acts2 = S.actions.filter(a => a.subId === id).sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
  const derived = issues().filter(i => i.subId === id);
  const cc = ccCompliance(id);
  const calls = S.calls.filter(c => c.subId === id), ccs = S.ccInbox.filter(c => c.subId === id);
  return `${pageHead(`<a href="#/subcontractors">Subcontractors</a> / ${esc(s.trade)}`, esc(s.name), esc(s.works),
    `<button class="btn" data-action="editSub" data-id="${id}">Edit</button><button class="btn btn-danger" data-action="deleteSub" data-id="${id}">Remove</button><a class="btn" href="#/portal/${id}">Open portal as subcontractor</a><button class="btn" data-action="recordProof" data-id="${id}">☎ Log call / proof</button><button class="btn btn-primary" data-action="draftChase" data-id="${id}">✉ Chase bookings</button>`)}
  <div class="card mb16"><div class="stat-row">
    <div class="stat"><div class="v">${r.registered}<span class="muted" style="font-size:15px">/${s.operatives}</span></div><div class="l">Operatives named</div></div>
    <div class="stat"><div class="v" style="color:var(--green)">${r.confirmed}</div><div class="l">Bookings confirmed</div></div>
    <div class="stat"><div class="v" style="color:${r.unverified + r.notbooked ? 'var(--bad)' : 'inherit'}">${r.unverified + r.notbooked}</div><div class="l">Not confirmed</div></div>
    <div class="stat"><div class="v">${cc == null ? '—' : cc + '%'}</div><div class="l">CC compliance</div></div>
  </div></div>
  <div class="grid g-main">
    <div class="grid">
      <div class="card"><div class="card-head"><h3>Operatives</h3>${pill(r.status, statusLabel(r.status))}<span class="spacer"></span><button class="btn btn-sm" data-action="editPerson" data-id="" data-sub="${id}">+ Operative</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Name</th><th>First day</th><th>Guardroom booking</th><th>Proof</th></tr></thead><tbody>
        ${ppl.map(p => { const st = pState(p); return `<tr class="clickable ${personnelAtRisk(p) ? 'row-alert' : ''}" data-action="editPerson" data-id="${p.id}"><td><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(p.trade)}</div></td><td class="nowrap">${U.fmt(p.firstDay)}</td><td>${statePill(st)}</td><td>${proofBadge(p)}</td></tr>`; }).join('')}
        ${r.missing ? `<tr class="row-alert"><td colspan="4"><b class="txt-bad">${r.missing} operative${r.missing > 1 ? 's' : ''} not yet named</b> – cannot be booked in until the subcontractor sends names.</td></tr>` : ''}
        ${!ppl.length && !r.missing ? '<tr><td colspan="4" class="empty">No operatives.</td></tr>' : ''}
      </tbody></table></div></div>
      <div class="card"><div class="card-head"><h3>Deliveries</h3><span class="spacer"></span><button class="btn btn-sm" data-action="editDelivery" data-id="" data-sub="${id}">+ Delivery</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Delivery</th><th>Arrival</th><th>Vehicle</th><th>Guardroom booking</th><th>Proof</th></tr></thead><tbody>
        ${dels.map(d => `<tr class="clickable" data-action="editDelivery" data-id="${d.id}"><td><div class="t-main">${esc(d.label)}</div><div class="t-sub">${d.id} · ${esc(d.supplier)}</div></td><td class="nowrap">${U.fmt(d.date)} ${d.time}</td><td>${esc(d.vehicle)}<div class="t-sub">${esc(d.reg || 'TBC')}</div></td><td>${statePill(dState(d))}</td><td>${ACTIVE_D.includes(d.status) ? proofBadge(d) : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No deliveries.</td></tr>'}
      </tbody></table></div></div>
      <div class="card"><div class="card-head"><h3>Programme activities</h3><span class="spacer"></span><a class="btn btn-sm" href="#/programme">Gantt</a></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Activity</th><th>Dates</th><th>Status</th></tr></thead><tbody>
        ${acts.map(a => { const g = activityRAG(a); return `<tr class="clickable" data-action="editActivity" data-id="${a.id}"><td><div class="t-main">${esc(a.name)}</div><div class="t-sub">${esc(a.area)}</div></td><td class="nowrap">${U.fmt(a.start)} – ${U.fmt(a.end)}</td><td>${pill(g === 'green' ? 'Ready' : g === 'red' ? 'Action required' : g === 'grey' ? 'Complete' : 'At risk')}</td></tr>`; }).join('') || '<tr><td colspan="3" class="empty">No linked activities.</td></tr>'}
      </tbody></table></div></div>
    </div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h3>Booking contact</h3></div><div class="card-body"><dl class="dl">
        <dt>Contact</dt><dd>${esc(s.contact)}</dd><dt>Email</dt><dd>${esc(s.email)}</dd><dt>Telephone</dt><dd>${esc(s.phone)}</dd><dt>Next start</dt><dd>${nextActivity(id) ? U.fmtLong(nextActivity(id).start) : '—'}</dd>${s.notes ? `<dt>Notes</dt><dd>${esc(s.notes)}</dd>` : ''}
      </dl></div></div>
      <div class="card"><div class="card-head"><h3>Outstanding</h3><span class="spacer"></span><button class="btn btn-sm" data-action="addAction" data-sub="${id}">+ Action</button></div><div class="card-body flush">
        ${derived.map(i => `<div class="alert ${i.sev}"><div class="alert-ic">${i.sev === 'red' ? '!' : '•'}</div><div><div class="alert-title" style="font-size:13px">${i.title}</div><div class="alert-meta">Auto-detected · ${i.cat}</div></div></div>`).join('')}
        ${acts2.map(a => actionRow(a)).join('')}
        ${!derived.length && !acts2.length ? '<div class="empty">Nothing outstanding.</div>' : ''}
      </div></div>
      <div class="card"><div class="card-head"><h3>Proof received</h3></div><div class="card-body"><ul class="timeline">
        ${ccs.map(c => `<li><div class="tl-ic in">✉</div><div><div>${esc(c.subject)}</div><div class="small muted">${U.fmt(c.date)} · CC’d email · ${c.processed ? esc(c.result || 'Processed') : '<b class="txt-amber">to match</b>'}</div></div></li>`).join('')}
        ${calls.map(c => `<li><div class="tl-ic in">☎</div><div><div>${esc(c.note || 'Confirmation call')}</div><div class="small muted">${U.fmt(c.date)} · call from ${esc(c.caller)} · ${plural(c.items.length, 'item')}</div></div></li>`).join('')}
        ${!ccs.length && !calls.length ? '<li class="muted">No CC emails or calls logged yet.</li>' : ''}
      </ul></div></div>
      <div class="card"><div class="card-head"><h3>Communication history</h3><span class="spacer"></span><button class="btn btn-sm" data-action="logCall" data-sub="${id}">+ Note</button></div><div class="card-body"><ul class="timeline">
        ${hist.map(c => `<li><div class="tl-ic ${c.dir === 'out' ? 'out' : c.dir === 'in' ? 'in' : 'sys'}">${c.dir === 'out' ? '↗' : c.dir === 'in' ? '↙' : '•'}</div><div><div>${esc(c.subject)}</div><div class="small muted">${U.fmt(c.date)} · ${c.channel} · ${c.dir === 'out' ? 'Outbound' : c.dir === 'in' ? 'Inbound' : 'Note'}</div></div></li>`).join('') || '<li class="muted">No communications yet.</li>'}
      </ul></div></div>
    </div>
  </div>`;
}

function actionRow(a) {
  const t = today();
  return `<div class="alert" style="align-items:center"><input type="checkbox" ${a.done ? 'checked' : ''} data-action="toggleAction" data-id="${a.id}" style="accent-color:var(--green);width:16px;height:16px"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px;${a.done ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(a.text)}</div><div class="alert-meta">${a.subId ? esc(subName(a.subId)) + ' · ' : ''}Due ${U.fmt(a.due)}${!a.done && a.due < t ? ' · <b style="color:var(--bad)">overdue</b>' : ''} · ${esc(a.source || 'Manual')}</div></div>${pill(a.priority)}</div>`;
}

/* =================== PERSONNEL =================== */
function viewPersonnel(params) {
  if (params.sub) { UI.pf.sub = params.sub; UI.persTab = 'register'; }
  if (params.q) { UI.pf.q = params.q; UI.pf.upcoming = false; UI.persTab = 'register'; }
  const nc = needsConfirmation(WEEK).filter(x => x.kind === 'person');
  const tab = UI.persTab;
  return `${pageHead('Guardroom bookings', 'Personnel', 'Every operative must be booked in with the guardroom by their employer before their first day. We record the booking status and the proof we hold.', `<button class="btn" data-action="recordProof" data-id="">☎ Record proof</button><button class="btn btn-primary" data-action="editPerson" data-id="">+ Add operative</button>`)}
  <div class="notice"><span class="ni">🛡</span><div><b>No identification documents are collected or stored here.</b> Operatives submit identification only through the approved guardroom process. This system tracks whether a booking has been made and what proof Reds10 holds; it supports – it does not replace – formal MOD access approval. Simulated data.</div></div>
  ${nc.length ? `<div class="notice red"><span class="ni">⚠</span><div><b>${plural(nc.length, 'operative')} starting in the next 7 days without a proven booking:</b> ${nc.map(x => `${esc(x.rec.name)} (${esc(subName(x.subId))}, ${U.fmt(x.date)} – ${x.state.label.toLowerCase()})`).join(', ')}.</div></div>` : ''}
  <div class="tabs">
    <button class="tab ${tab === 'register' ? 'active' : ''}" data-action="persTab" data-tab="register">Booking register <span class="cnt">${S.personnel.length}</span></button>
    <button class="tab ${tab === 'days' ? 'active' : ''}" data-action="persTab" data-tab="days">Starts by day</button>
  </div>
  ${tab === 'register' ? personnelRegister() : personnelDays()}`;
}

function personnelRegister() {
  const f = UI.pf, q = f.q.toLowerCase(), t = today();
  const list = S.personnel.filter(p => (!q || [p.name, p.trade, subName(p.subId)].join(' ').toLowerCase().includes(q)) && (!f.sub || p.subId === f.sub) && (!f.state || pState(p).key === f.state) && (!f.upcoming || p.firstDay >= U.add(t, -7)))
    .sort((a, b) => (personnelAtRisk(b) - personnelAtRisk(a)) || a.firstDay.localeCompare(b.firstDay));
  return `<div class="card">
    <div class="toolbar"><input type="search" placeholder="Search name, trade, company…" value="${esc(f.q)}" data-input="pf.q">
      <select data-change="pf.sub">${subOptions(f.sub)}</select>
      ${stateSelect('pf.state', f.state, 'All booking states')}
      <label class="chk"><input type="checkbox" ${f.upcoming ? 'checked' : ''} data-change="pf.upcoming"> Upcoming starts only</label>
      <span class="spacer"></span><button class="btn btn-sm" data-action="clearPf">Clear</button><span class="small muted">${list.length} shown</span></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Operative</th><th>Subcontractor</th><th>First day</th><th>Guardroom booking<br><span style="text-transform:none;font-weight:500">(as reported)</span></th><th>Proof held by Reds10</th><th>Status</th><th>Pass expiry</th><th>Next step</th><th></th></tr></thead><tbody>
    ${list.map(p => {
      const st = pState(p), acts = personnelActions(p), risk = personnelAtRisk(p);
      const left = p.firstDay >= t ? deadlineLeft(p.firstDay, '07:30') : null;
      return `<tr class="${risk ? 'row-alert' : st.key !== 'confirmed' ? 'row-warn' : ''}"><td><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(p.trade)}</div></td>
      <td><a href="#/subcontractors/${p.subId}">${esc(subName(p.subId))}</a></td>
      <td class="nowrap">${U.fmt(p.firstDay)}${st.key !== 'confirmed' && left != null ? `<div class="t-sub ${left <= 24 ? 'txt-bad' : 'txt-amber'}" style="font-weight:600">${fmtLeft(left)}</div>` : ''}</td>
      <td><select class="inline" data-change="setAccess" data-id="${p.id}" aria-label="Guardroom booking">${opts(GSTAT, p.access)}</select></td>
      <td>${proofBadge(p)}${proofOf(p) && proofOf(p).ref ? `<div class="t-sub">${esc(proofOf(p).ref)}</div>` : ''}</td>
      <td>${statePill(st)}</td>
      <td class="nowrap">${p.expiry ? U.fmt(p.expiry) : '<span class="muted">—</span>'}</td>
      <td style="min-width:170px">${acts.map(a => `<div class="small">• ${esc(a)}</div>`).join('') || '<span class="pill green nodot">None</span>'}</td>
      <td class="nowrap"><div class="btn-group" style="flex-direction:column">${st.key !== 'confirmed' ? `<button class="btn btn-xs btn-primary" data-action="recordProof" data-id="${p.subId}" data-extra="person:${p.id}">Record proof</button>` : ''}<button class="btn btn-xs" data-action="editPerson" data-id="${p.id}">Edit</button></div></td></tr>`;
    }).join('') || '<tr><td colspan="9" class="empty">No operatives match.</td></tr>'}
    </tbody></table></div></div>`;
}

function personnelDays() {
  const t = today();
  const days = Array.from({ length: 14 }, (_, i) => U.add(t, i)).filter(d => S.personnel.some(p => p.firstDay === d) || !U.isWeekend(d));
  return `<div class="grid g3">${days.map(d => {
    const arr = S.personnel.filter(p => p.firstDay === d);
    const bad = arr.filter(p => pState(p).key !== 'confirmed').length;
    return `<div class="card"><div class="card-head"><h3>${d === t ? 'Today' : U.wd(d)}</h3><span class="sub">${U.short(d)}</span><span class="spacer"></span>${arr.length ? `<span class="pill ${bad ? 'red' : 'green'} nodot">${arr.length} starting${bad ? ` · ${bad} not confirmed` : ''}</span>` : '<span class="pill grey nodot">None</span>'}</div>
    <div class="card-body" style="padding-top:6px;padding-bottom:6px">${arr.map(p => `<div class="s-item"><div class="s-main"><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(subName(p.subId))} · ${esc(p.trade)}</div></div>${statePill(pState(p))}</div>`).join('') || '<div class="small muted" style="padding:8px 0">No new starters.</div>'}</div></div>`;
  }).join('')}</div>`;
}

/* =================== DELIVERIES =================== */
function viewDeliveries(params) {
  if (params.id) { UI.df.q = params.id; UI.df.range = 'all'; UI.delTab = 'register'; }
  const tab = UI.delTab;
  const nc = needsConfirmation(WEEK).filter(x => x.kind === 'delivery');
  return `${pageHead('Guardroom bookings', 'Deliveries', 'Every delivery vehicle must be booked with the guardroom by the subcontractor or supplier – date, time, vehicle and registration – and Reds10 must be CC’d.', `<button class="btn" data-action="recordProof" data-id="">☎ Record proof</button><button class="btn btn-primary" data-action="editDelivery" data-id="">+ New delivery</button>`)}
  ${nc.length ? `<div class="notice red"><span class="ni">⚠</span><div><b>${plural(nc.length, 'vehicle')} due in the next 7 days without a proven booking</b> – they may be turned away at the gate: ${nc.map(x => `${esc(x.rec.label)} (${U.fmt(x.date)} ${x.time})`).join(', ')}.</div></div>` : ''}
  <div class="tabs">
    <button class="tab ${tab === 'register' ? 'active' : ''}" data-action="delTab" data-tab="register">Booking register <span class="cnt">${S.deliveries.length}</span></button>
    <button class="tab ${tab === 'board' ? 'active' : ''}" data-action="delTab" data-tab="board">Week board</button>
  </div>
  ${tab === 'register' ? deliveryRegister() : deliveryBoard()}`;
}

function deliveryRegister() {
  const f = UI.df, q = f.q.toLowerCase(), t = today();
  const list = S.deliveries.filter(d => (!q || [d.id, d.label, d.supplier, d.materials, d.reg, subName(d.subId)].join(' ').toLowerCase().includes(q))
    && (!f.sub || d.subId === f.sub) && (!f.state || dState(d).key === f.state)
    && (f.range === 'all' || (f.range === 'upcoming' ? d.date >= t : d.date < t)))
    .sort((a, b) => (f.range === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) || a.time.localeCompare(b.time));
  return `<div class="card">
  <div class="toolbar"><input type="search" placeholder="Search ref, supplier, materials, reg…" value="${esc(f.q)}" data-input="df.q">
    <select data-change="df.sub">${subOptions(f.sub)}</select>${stateSelect('df.state', f.state, 'All booking states')}
    <select data-change="df.range"><option value="upcoming" ${f.range === 'upcoming' ? 'selected' : ''}>Upcoming</option><option value="past" ${f.range === 'past' ? 'selected' : ''}>Past</option><option value="all" ${f.range === 'all' ? 'selected' : ''}>All dates</option></select>
    <span class="spacer"></span><button class="btn btn-sm" data-action="clearDf">Clear</button><span class="small muted">${list.length} shown</span></div>
  <div class="table-wrap"><table class="tbl"><thead><tr><th>Ref / arrival</th><th>Delivery</th><th>Vehicle</th><th>Guardroom booking</th><th>Proof held by Reds10</th><th>Delivery status</th><th>Issues</th><th></th></tr></thead><tbody>
  ${list.map(d => {
    const fl = deliveryFlags(d), rag = deliveryRAG(d), st = dState(d), active = ACTIVE_D.includes(d.status);
    const left = active && d.date >= t ? deadlineLeft(d.date, d.time) : null;
    return `<tr class="${rag === 'red' && active ? 'row-alert' : fl.length ? 'row-warn' : ''}">
      <td class="nowrap"><div class="t-main">${d.id}</div><div class="t-sub">${U.fmt(d.date)} · <b>${d.time}</b></div>${st.key !== 'confirmed' && left != null ? `<div class="t-sub ${left <= 24 ? 'txt-bad' : 'txt-amber'}" style="font-weight:600">${fmtLeft(left)}</div>` : ''}</td>
      <td style="min-width:190px"><div class="t-main">${esc(d.label)}</div><div class="t-sub">${esc(subName(d.subId))} · ${esc(d.supplier)}</div></td>
      <td class="nowrap"><div>${esc(d.vehicle)}</div><div class="t-sub">${esc(d.reg || 'TBC')}${d.escort ? ' · <b>Escort</b>' : ''}</div></td>
      <td>${active ? `<select class="inline" data-change="setGuard" data-id="${d.id}" aria-label="Guardroom booking">${opts(GUARD, d.guardroom)}</select><div class="mt8">${statePill(st)}</div>` : statePill(st)}</td>
      <td>${active ? proofBadge(d) + (proofOf(d) && proofOf(d).ref ? `<div class="t-sub">${esc(proofOf(d).ref)}</div>` : '') : ''}</td>
      <td><select class="inline" data-change="setDStatus" data-id="${d.id}" aria-label="Delivery status">${opts(DSTATUS, d.status)}</select></td>
      <td style="min-width:180px">${fl.map(x => `<span class="flag ${x.sev}">${esc(x.text)}</span>`).join('') || (active ? '<span class="pill green nodot">None</span>' : '')}</td>
      <td class="nowrap"><div class="btn-group" style="flex-direction:column">
        ${active && st.key !== 'confirmed' ? `<button class="btn btn-xs btn-primary" data-action="recordProof" data-id="${d.subId}" data-extra="delivery:${d.id}">Record proof</button><button class="btn btn-xs" data-action="draftChase" data-id="${d.subId}">Chase</button>` : ''}
        <button class="btn btn-xs" data-action="editDelivery" data-id="${d.id}">Edit</button>
        ${!['Completed', 'Cancelled'].includes(d.status) ? `<button class="btn btn-xs" data-action="rescheduleDelivery" data-id="${d.id}">Reschedule</button>` : ''}
      </div></td></tr>`;
  }).join('') || '<tr><td colspan="8" class="empty">No deliveries match.</td></tr>'}
  </tbody></table></div></div>`;
}

function deliveryBoard() {
  const t = today();
  const days = Array.from({ length: 8 }, (_, i) => U.add(t, i));
  return `<div class="card"><div class="card-body"><div class="board">${days.map(d => {
    const dl = S.deliveries.filter(x => x.date === d && x.status !== 'Cancelled').sort((a, b) => a.time.localeCompare(b.time));
    return `<div class="board-col ${d === t ? 'today' : ''}"><h4><span>${d === t ? 'Today' : U.DAYS[U.dow(d)].slice(0, 3)} ${U.short(d)}</span><span class="muted">${dl.length}</span></h4>
    ${dl.map(x => { const st = dState(x); return `<div class="dcard ${st.key === 'confirmed' || st.key === 'closed' ? (st.cls === 'green' ? 'green' : 'blue') : st.cls}" data-action="editDelivery" data-id="${x.id}"><div class="row between"><span class="tm">${x.time}</span><span class="tiny muted">${x.id}</span></div><div class="strong">${esc(x.label)}</div><div class="muted">${esc(x.vehicle)} · ${esc(x.reg || 'TBC')}</div><div class="mt8">${statePill(st)}</div></div>`; }).join('') || '<div class="tiny muted" style="padding:4px">No deliveries</div>'}</div>`;
  }).join('')}</div></div></div>`;
}
