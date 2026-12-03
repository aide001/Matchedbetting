/* Views part 1: navigation, dashboard, programme, subcontractors, personnel, deliveries. */
'use strict';

const UI = {
  dashDay: null, persTab: 'register', delTab: 'register', commsTab: 'workflow', inboxSel: null,
  pf: { q: '', sub: '', access: '', induction: '', issues: false },
  df: { q: '', sub: '', status: '', range: 'upcoming', issues: false },
  sf: { q: '', trade: '' },
  analysisRunning: false,
};

const ICON = {
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  gantt: '<path d="M3 5h10M7 10h12M5 15h9M10 20h10" />',
  sub: '<path d="M3 21V7l9-4 9 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01"/>',
  people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  truck: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7M5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5"/>',
  site: '<path d="M2 20h20M4 20V10l6-4 6 4v10M16 20V4h4v16M8 14h4"/>',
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
  { id: 'programme', label: 'Lookahead Programme', icon: 'gantt' },
  { group: 'Site management' },
  { id: 'subcontractors', label: 'Subcontractors', icon: 'sub' },
  { id: 'personnel', label: 'Personnel & Access', icon: 'people', count: () => S.personnel.filter(personnelAtRisk).length },
  { id: 'deliveries', label: 'Deliveries', icon: 'truck', count: () => S.deliveries.filter(d => deliveryRAG(d) === 'red' && d.date <= horizon(14) && ACTIVE_D.includes(d.status)).length },
  { id: 'resources', label: 'Site Logistics', icon: 'site' },
  { group: 'Automation' },
  { id: 'assistant', label: 'AI Assistant', icon: 'ai', tag: 'AI' },
  { id: 'comms', label: 'Communications', icon: 'mail', count: () => S.inbox.filter(i => !i.read).length + reminderQueue().length, amber: true },
  { id: 'portal', label: 'Subcontractor Portal', icon: 'portal' },
  { group: 'Insight' },
  { id: 'reports', label: 'Performance Reports', icon: 'chart' },
  { id: 'settings', label: 'Settings', icon: 'cog' },
];

function renderNav(active) {
  document.getElementById('nav').innerHTML = NAV.map(n => {
    if (n.group) return `<div class="nav-group">${n.group}</div>`;
    const c = n.count ? n.count() : 0;
    return `<a class="nav-link ${active === n.id ? 'active' : ''}" href="#/${n.id}">${icon(n.icon)}<span>${n.label}</span>${n.tag ? `<span class="nav-tag">${n.tag}</span>` : ''}${c ? `<span class="nav-count ${n.amber ? 'amber' : ''}">${c}</span>` : ''}</a>`;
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

/* =================== DASHBOARD =================== */
function viewDashboard() {
  const t = today(), m = metrics(), r = readiness(), iss = issues();
  const reds = iss.filter(i => i.sev === 'red').length;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const kpi = (key, label, value, sub, cls) => `<button class="kpi ${cls}" data-action="kpi" data-kpi="${key}"><span class="kpi-go">↗</span><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></button>`;
  const rCls = r.score >= 85 ? 'green' : r.score >= 65 ? 'amber' : 'red';

  if (!UI.dashDay || UI.dashDay < t || UI.dashDay > horizon(WEEK)) UI.dashDay = t;
  const days = Array.from({ length: WEEK + 1 }, (_, i) => U.add(t, i));

  const starts = S.activities.filter(a => a.start >= t && a.start <= horizon(14) && a.subId).sort((a, b) => a.start.localeCompare(b.start));

  return `
  ${pageHead(`${U.fmtLong(t)} · Next 7 days to ${U.fmt(horizon(WEEK))}`, `${greet}, ${esc(S.settings.managerName.split(' ')[0])}`,
    `Site readiness is <b class="${rCls === 'green' ? '' : ''}" style="color:var(--${rCls === 'green' ? 'green' : rCls === 'amber' ? 'amber' : 'bad'})">${r.score}%</b>. ${reds ? `${plural(reds, 'issue')} need action before they affect the programme.` : 'No critical issues.'}`,
    `<button class="btn" data-action="weeklyReport">Weekly report</button><button class="btn btn-ai" data-action="go" data-href="#/programme?analyse=1">${sparkle()} Analyse programme</button>`)}

  <div class="kpis">
    ${kpi('expected', 'Expected operatives (next 7 days)', m.expected, `${m.weekSubs.length} subcontractors on site`, 'blue')}
    ${kpi('approved', 'Personnel with confirmed access', m.approved.length, `${pct(m.approved.length, m.expected)}% of expected`, 'green')}
    ${kpi('awaiting', 'Awaiting access approval', m.awaiting.length + m.missingWorkforce, `${m.awaiting.length} pending · ${m.missingWorkforce} not yet named`, m.awaiting.length + m.missingWorkforce ? 'red' : 'green')}
    ${kpi('inductions', 'Outstanding site inductions', m.inductions.length, 'Starters in next 14 days', m.inductions.length ? 'amber' : 'green')}
    ${kpi('deliveries', 'Scheduled deliveries', m.weekDel.length, 'Next 7 days', 'blue')}
    ${kpi('confirmed', 'Confirmed deliveries', m.confirmedDel.length, `${pct(m.confirmedDel.length, m.weekDel.length)}% of scheduled`, 'green')}
    ${kpi('outstanding', 'Outstanding delivery bookings', m.outstandingDel.length, 'Unconfirmed or no guardroom slot', m.outstandingDel.length ? 'red' : 'green')}
    ${kpi('starts', 'Upcoming subcontractor starts', m.starts.length, 'Next 14 days', 'blue')}
    ${kpi('delays', 'Potential programme delays', m.delays.length, 'Activities at red risk', m.delays.length ? 'red' : 'green')}
    ${kpi('actions', 'Outstanding actions', m.openActions.length, `${m.openActions.filter(a => a.due <= t).length} due today or overdue`, m.openActions.filter(a => a.due <= t).length ? 'amber' : 'blue')}
  </div>

  <div class="grid g-main mb16">
    <div class="card">
      <div class="card-head"><h3>Priority alerts</h3><span class="pill red nodot">${reds} critical</span><span class="pill amber nodot">${iss.length - reds} warning</span><span class="spacer"></span><button class="btn btn-sm" data-action="allAlerts">View all ${iss.length}</button></div>
      <div class="alert-list">${iss.slice(0, 7).map(alertRow).join('') || '<div class="empty">No alerts – site is ready.</div>'}</div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Site readiness</h3><span class="sub">Next 7 days</span></div>
      <div class="card-body">
        ${Charts.gauge(r.score, 'Overall readiness')}
        <div class="mt16">${Charts.hbars([
          { label: 'Personnel access approved', value: r.pPeople },
          { label: 'Deliveries fully confirmed', value: r.pDel },
          { label: 'Inductions complete', value: r.pInd },
          { label: 'Subcontractor responses', value: r.pResp },
        ], { max: 100, unit: '%', rag: true })}</div>
        <p class="small muted mt12">Weighted: access 40%, deliveries 30%, inductions 15%, responses 15%.</p>
      </div>
    </div>
  </div>

  <div class="grid g-main mb16">
    <div class="card">
      <div class="card-head"><h3>Daily site schedule</h3><span class="spacer"></span>
        <div class="seg">${days.map(d => `<button class="${d === UI.dashDay ? 'active' : ''}" data-action="dashDay" data-day="${d}">${d === t ? 'Today' : U.DAYS[U.dow(d)].slice(0, 3)}<span class="d">${U.short(d)}</span></button>`).join('')}</div>
      </div>
      ${dailySchedule(UI.dashDay)}
    </div>
    <div class="card">
      <div class="card-head"><h3>Upcoming subcontractor starts</h3><span class="sub">Next 14 days</span></div>
      <div class="card-body flush">
        ${starts.map(a => {
          const s = sub(a.subId), rg = subReadiness(s), rag = activityRAG(a);
          return `<div class="alert" style="cursor:pointer" data-action="go" data-href="#/subcontractors/${s.id}"><div class="alert-ic" style="background:var(--grey-bg);color:var(--ink);font-size:11px;line-height:1.1;text-align:center;width:40px;height:40px">${U.DAYS[U.dow(a.start)].slice(0, 3)}<br><b style="font-size:14px">${U.parse(a.start).getDate()}</b></div><div style="min-width:0;flex:1"><div class="alert-title">${esc(s.name)}</div><div class="alert-meta">${esc(a.name)} · ${rg.registered}/${s.operatives} named</div></div>${pill(rag === 'green' ? 'Ready' : rag === 'red' ? 'Delay risk' : 'At risk')}</div>`;
        }).join('') || '<div class="empty">No starts in the next 14 days.</div>'}
      </div>
    </div>
  </div>

  <div class="grid g2">
    <div class="card"><div class="card-head"><h3>Personnel access status</h3><span class="sub">All registered operatives</span></div><div class="card-body">
      ${Charts.donut(ACCESS.map(a => ({ label: a, value: S.personnel.filter(p => p.access === a).length, color: { 'Approved': C.green, 'Awaiting confirmation': C.amber, 'Not submitted': '#F0566B', 'Rejected': C.bad, 'Expired': '#7A828C' }[a] })), S.personnel.length, 'operatives')}
    </div></div>
    <div class="card"><div class="card-head"><h3>Deliveries – next 14 days</h3><span class="sub">By status</span></div><div class="card-body">
      ${Charts.bar(DSTATUS.filter(s => !['Completed', 'Failed delivery', 'Cancelled'].includes(s)).map(st => ({ label: st.replace('Awaiting confirmation', 'Awaiting'), value: S.deliveries.filter(d => d.status === st && d.date >= t && d.date <= horizon(14)).length, color: { 'Proposed': '#F0B35A', 'Awaiting confirmation': C.amber, 'Confirmed': C.green, 'Arrived': C.blue }[st] })), { h: 190, title: 'Deliveries by status' })}
    </div></div>
  </div>`;
}

function alertRow(a) {
  const fix = a.fix ? (a.fix.href ? `<a class="btn btn-sm" href="${a.fix.href}">${a.fix.label}</a>` : `<button class="btn btn-sm" data-action="${a.fix.action}" data-id="${a.fix.id}" ${a.fix.extra ? `data-extra="${a.fix.extra}"` : ''}>${a.fix.label}</button>`) : '';
  return `<div class="alert ${a.sev}"><div class="alert-ic">${a.sev === 'red' ? '!' : '•'}</div><div style="min-width:0;flex:1"><div class="alert-title">${a.title}</div><div class="alert-meta"><span class="tag">${a.cat}</span> ${esc(a.meta || '')}</div></div><div class="btn-group">${fix}<a class="btn btn-sm" href="${a.link}" title="Open record">↗</a></div></div>`;
}

function dailySchedule(day) {
  const arrivals = S.personnel.filter(p => p.firstDay === day);
  const onsite = S.activities.filter(a => a.start <= day && a.end >= day && a.subId);
  const dels = S.deliveries.filter(d => d.date === day && d.status !== 'Cancelled').sort((a, b) => a.time.localeCompare(b.time));
  const bySub = {};
  onSiteOn(day).forEach(p => { bySub[p.subId] = (bySub[p.subId] || 0) + 1; });
  const weekend = U.isWeekend(day);
  return `<div class="sched-cols">
    <div class="sched-col"><h4>New personnel arriving <span>${arrivals.length}</span></h4>
      ${arrivals.map(p => `<div class="s-item"><div class="s-main"><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(subName(p.subId))} · ${esc(p.trade)}</div></div>${pill(p.access, p.access === 'Awaiting confirmation' ? 'Awaiting' : p.access)}</div>`).join('') || `<div class="muted small">No first-day arrivals${weekend ? ' (weekend)' : ''}.</div>`}
    </div>
    <div class="sched-col"><h4>Subcontractors on site <span>${onsite.length}</span></h4>
      ${onsite.map(a => { const s = sub(a.subId); const n = bySub[s.id] || 0; return `<div class="s-item"><div class="s-main"><div class="t-main">${esc(s.name)}</div><div class="t-sub">${esc(a.name)}</div></div><span class="pill ${n >= s.operatives ? 'green' : n ? 'amber' : 'red'} nodot">${n}/${s.operatives}</span></div>`; }).join('') || '<div class="muted small">No activities.</div>'}
    </div>
    <div class="sched-col"><h4>Deliveries <span>${dels.length}</span></h4>
      ${dels.map(d => `<div class="s-item" style="cursor:pointer" data-action="editDelivery" data-id="${d.id}"><div class="s-time">${d.time}</div><div class="s-main"><div class="t-main">${esc(d.label)}</div><div class="t-sub">${esc(d.vehicle)} · ${esc(subName(d.subId))}</div></div>${pill(d.status === 'Awaiting confirmation' ? 'Awaiting confirmation' : d.status, d.status === 'Awaiting confirmation' ? 'Awaiting' : d.status)}</div>`).join('') || '<div class="muted small">No deliveries booked.</div>'}
    </div>
  </div>`;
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
    const rag = activityRAG(a);
    const risks = activityRisks(a);
    const tip = `${a.name}\n${U.fmt(a.start)} – ${U.fmt(a.end)}\n${risks.map(r => '• ' + r.text).join('\n') || 'No logistics risks detected'}`;
    return `<div class="g-row"><div class="g-label" data-action="editActivity" data-id="${a.id}"><span class="g-name">${esc(a.name)}</span><span class="g-sub">${esc(s ? s.name : 'Unassigned')}</span></div>
      <div class="g-track">${days.map(d => `<div class="g-day ${U.isWeekend(d) ? 'we' : ''} ${d === t ? 'today' : ''}"></div>`).join('')}
      ${ti >= 0 && ti < 28 ? `<div class="g-todayline" style="left:calc(${((ti + 0.5) / 28) * 100}% - 1px)"></div>` : ''}
      ${visible ? `<div class="g-bar ${rag} ${a.start < ws ? 'cut-l' : ''} ${a.end > we ? 'cut-r' : ''}" style="left:calc(${left}% + 2px);width:calc(${width}% - 4px)" title="${esc(tip)}" data-action="editActivity" data-id="${a.id}"><div class="prog" style="width:${a.progress || 0}%"></div><span>${esc(s ? s.name : a.name)}${risks.length && rag !== 'grey' ? ` · ${risks.length} issue${risks.length > 1 ? 's' : ''}` : ''}</span></div>` : ''}
      </div></div>`;
  }).join('');

  return `
  ${pageHead('Four-week lookahead', 'Lookahead Programme', `${esc(S.programme.source)} · ${S.activities.length} activities · ${U.fmt(ws)} – ${U.fmt(we)}`,
    `<label class="btn" for="prog-upload">⤒ Upload programme</label><input id="prog-upload" type="file" accept=".csv,.xlsx,.xls,.pdf" class="hide" data-change="uploadProgramme">
     <button class="btn" data-action="sampleCsv">Sample CSV</button>
     <button class="btn" data-action="useDemoProgramme">Use demo data</button>
     <button class="btn" data-action="editActivity" data-id="">+ Activity</button>
     <button class="btn btn-ai" data-action="analyse">${sparkle()} Analyse Programme</button>`)}

  <div class="card mb16">
    <div class="card-head"><h3>Programme – Gantt view</h3>
      <div class="legend"><span><i style="background:var(--green)"></i>Logistics ready</span><span><i style="background:#E39324"></i>At risk</span><span><i style="background:var(--red)"></i>Action required / delay risk</span><span><i style="background:#6B737D"></i>Complete</span><span><i style="background:var(--red);width:3px"></i>Today</span></div>
      <span class="spacer"></span><div class="btn-group"><button class="btn btn-sm" data-action="shiftWindow" data-n="-7">← Week</button><button class="btn btn-sm" data-action="shiftWindow" data-n="0">This week</button><button class="btn btn-sm" data-action="shiftWindow" data-n="7">Week →</button></div>
    </div>
    <div class="gantt-wrap"><div class="gantt">${head}${rows}</div></div>
  </div>

  <div id="analysis-area">${S.analysis ? analysisPanel(S.analysis) : `<div class="card ai-panel mb16"><div class="card-body"><div class="ai-head"><div class="ai-orb">${sparkle()}</div><div style="flex:1"><h3 style="font-size:15px">AI programme analysis</h3><p class="muted small" style="margin:2px 0 0">Cross-references the lookahead with the subcontractor database, personnel access records, delivery register and site resources to find what needs doing before work starts.</p></div><button class="btn btn-ai" data-action="analyse">${sparkle()} Analyse Programme</button></div></div></div>`}</div>

  <div class="card">
    <div class="card-head"><h3>Activities & logistics requirements</h3></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Activity</th><th>Subcontractor</th><th>Start</th><th>Finish</th><th>Days</th><th>Logistics requirements</th><th>Readiness</th><th></th></tr></thead><tbody>
    ${acts.map(a => {
      const rag = activityRAG(a), risks = activityRisks(a);
      return `<tr><td><div class="t-main">${esc(a.name)}</div><div class="t-sub">${esc(a.area)} · ${activityState(a)}${a.progress ? ` · ${a.progress}%` : ''}</div></td>
      <td>${a.subId ? `<a href="#/subcontractors/${a.subId}">${esc(subName(a.subId))}</a>` : '<span class="muted">Unassigned</span>'}</td>
      <td class="nowrap">${U.fmt(a.start)}</td><td class="nowrap">${U.fmt(a.end)}</td><td>${U.diff(a.start, a.end) + 1}</td>
      <td>${(a.logistics || []).map(l => `<span class="tag">${esc(l)}</span>`).join('')}${risks.length ? `<div class="mt8">${risks.map(r => `<span class="flag ${r.sev}">${esc(r.text)}</span>`).join('')}</div>` : ''}</td>
      <td>${pill(rag === 'green' ? 'Ready' : rag === 'red' ? 'Delay risk' : rag === 'grey' ? 'Complete' : 'At risk')}</td>
      <td><button class="btn btn-xs" data-action="editActivity" data-id="${a.id}">Edit</button></td></tr>`;
    }).join('')}
    </tbody></table></div>
  </div>`;
}

function analysisPanel(an) {
  const f = an.findings;
  const block = (title, arr, empty) => `<div class="finding"><h4>${title}<span class="n">${arr.length}</span></h4>${arr.length ? `<ul>${arr.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}${arr.length > 8 ? `<li class="muted">+${arr.length - 8} more</li>` : ''}</ul>` : `<div class="small muted">${empty}</div>`}</div>`;
  return `<div class="card ai-panel mb16">
    <div class="card-head"><div class="ai-orb">${sparkle()}</div><div><h3>AI programme analysis</h3><div class="sub">Analysed ${an.activities} activities over the next 21 days · ${U.fmt(an.ranAt)} ${an.ranTime} · <span class="tag sim">Simulated AI</span></div></div><span class="spacer"></span><button class="btn btn-sm" data-action="analyse">↻ Re-run</button></div>
    <div class="card-body">
      <div class="finding-grid">
        ${block('Subcontractors commencing', f.commencing, 'None in window')}
        ${block('Subcontractors to contact', f.contact, 'All contacted')}
        ${block('Upcoming material deliveries', f.deliveries, 'None identified')}
        ${block('Personnel access requirements', f.access, 'All access in place')}
        ${block('Induction requirements', f.inductions, 'None outstanding')}
        ${block('Outstanding confirmations', f.confirmations, 'Nothing outstanding')}
        ${block('Potential logistical conflicts', f.conflicts, 'No conflicts found')}
      </div>
      <div class="mt24 row between"><h3 style="font-size:15px">Proposed action list <span class="muted small">(${an.proposed.length} generated)</span></h3>
        <div class="btn-group"><button class="btn btn-sm" data-action="selAll">Select all</button><button class="btn btn-sm btn-dark" data-action="addProposed">Add selected to action list</button><button class="btn btn-sm btn-ai" data-action="draftProposed">${sparkle()} Draft emails for selected</button></div></div>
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
  return `${pageHead('Supply chain', 'Subcontractor Database', `${S.subcontractors.length} subcontractors linked to programme activities, personnel and delivery bookings.`, `<button class="btn btn-primary" data-action="editSub" data-id="">+ Add subcontractor</button>`)}
  <div class="card">
    <div class="toolbar"><input type="search" placeholder="Search company, trade, contact…" value="${esc(f.q)}" data-input="sf.q"><select data-change="sf.trade">${opts(trades, f.trade, 'All trades')}</select><span class="spacer"></span><span class="small muted">${list.length} shown</span></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Company</th><th>Primary contact</th><th>Scheduled works</th><th>Start</th><th>Operatives</th><th>Access status</th><th>Deliveries</th><th>Actions</th><th></th></tr></thead><tbody>
    ${list.map(s => {
      const r = subReadiness(s), na = nextActivity(s.id);
      const ud = deliveriesOf(s.id).filter(d => ACTIVE_D.includes(d.status)).length;
      const oa = S.actions.filter(a => a.subId === s.id && !a.done).length;
      return `<tr class="clickable" data-action="go" data-href="#/subcontractors/${s.id}">
        <td><div class="t-main">${esc(s.name)}</div><div class="t-sub">${esc(s.trade)}</div></td>
        <td><div>${esc(s.contact)}</div><div class="t-sub">${esc(s.email)}<br>${esc(s.phone)}</div></td>
        <td style="max-width:240px">${na ? esc(na.name) : esc(s.works)}</td>
        <td class="nowrap">${na ? U.fmt(na.start) : '—'}</td>
        <td><b>${r.registered}</b><span class="muted">/${s.operatives}</span><div class="t-sub">${r.approved} approved</div></td>
        <td>${pill(r.status)}</td>
        <td>${ud ? `<b>${ud}</b> upcoming` : '<span class="muted">—</span>'}</td>
        <td>${oa ? `<span class="pill amber nodot">${oa} open</span>` : '<span class="muted">—</span>'}</td>
        <td class="nowrap"><button class="btn btn-xs" data-action="editSub" data-id="${s.id}">Edit</button></td></tr>`;
    }).join('') || '<tr><td colspan="9" class="empty">No subcontractors match.</td></tr>'}
    </tbody></table></div>
  </div>`;
}

function viewSubDetail(id) {
  const s = sub(id);
  if (!s) return `<div class="empty">Subcontractor not found. <a href="#/subcontractors">Back</a></div>`;
  const r = subReadiness(s), acts = activitiesOf(id), ppl = personnelOf(id), dels = deliveriesOf(id).sort((a, b) => a.date.localeCompare(b.date));
  const hist = S.comms.filter(c => c.subId === id).sort((a, b) => b.date.localeCompare(a.date));
  const acts2 = S.actions.filter(a => a.subId === id).sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
  const derived = issues().filter(i => i.subId === id);
  return `${pageHead(`<a href="#/subcontractors">Subcontractors</a> / ${esc(s.trade)}`, esc(s.name), esc(s.works),
    `<button class="btn" data-action="editSub" data-id="${id}">Edit</button><button class="btn btn-danger" data-action="deleteSub" data-id="${id}">Remove</button><a class="btn" href="#/portal/${id}">Open portal as subcontractor</a><button class="btn btn-ai" data-action="draftEmail" data-id="${id}">${sparkle()} Generate email</button>`)}
  <div class="card mb16"><div class="stat-row">
    <div class="stat"><div class="v">${r.registered}<span class="muted" style="font-size:15px">/${s.operatives}</span></div><div class="l">Operatives named / expected</div></div>
    <div class="stat"><div class="v" style="color:var(--green)">${r.approved}</div><div class="l">Access approved</div></div>
    <div class="stat"><div class="v">${dels.filter(d => ACTIVE_D.includes(d.status)).length}</div><div class="l">Upcoming deliveries</div></div>
    <div class="stat"><div class="v" style="color:${derived.length ? 'var(--bad)' : 'var(--green)'}">${derived.length + acts2.filter(a => !a.done).length}</div><div class="l">Outstanding actions & alerts</div></div>
  </div></div>
  <div class="grid g-main">
    <div class="grid">
      <div class="card"><div class="card-head"><h3>Programme activities</h3><span class="spacer"></span><a class="btn btn-sm" href="#/programme">Gantt</a></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Activity</th><th>Dates</th><th>Readiness</th></tr></thead><tbody>
        ${acts.map(a => `<tr class="clickable" data-action="editActivity" data-id="${a.id}"><td><div class="t-main">${esc(a.name)}</div><div class="t-sub">${esc(a.area)}</div></td><td class="nowrap">${U.fmt(a.start)} – ${U.fmt(a.end)}</td><td>${(() => { const g = activityRAG(a); return pill(g === 'green' ? 'Ready' : g === 'red' ? 'Delay risk' : g === 'grey' ? 'Complete' : 'At risk'); })()}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">No linked activities.</td></tr>'}
      </tbody></table></div></div>
      <div class="card"><div class="card-head"><h3>Personnel</h3>${pill(r.status)}<span class="spacer"></span><button class="btn btn-sm" data-action="editPerson" data-id="" data-sub="${id}">+ Operative</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Name</th><th>First day</th><th>Access</th><th>Induction</th><th>CSCS</th></tr></thead><tbody>
        ${ppl.map(p => `<tr class="clickable ${personnelAtRisk(p) ? 'row-alert' : ''}" data-action="editPerson" data-id="${p.id}"><td><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(p.trade)}</div></td><td class="nowrap">${U.fmt(p.firstDay)}</td><td>${pill(p.access)}</td><td>${pill(p.induction === 'Booked' ? 'Booked' : p.induction, p.induction)}</td><td>${pill(p.cscs)}</td></tr>`).join('') || `<tr><td colspan="5" class="empty">${s.operatives ? `<b style="color:var(--bad)">Workforce details outstanding</b> – ${s.operatives} operatives expected.` : 'No operatives.'}</td></tr>`}
      </tbody></table></div></div>
      <div class="card"><div class="card-head"><h3>Delivery bookings</h3><span class="spacer"></span><button class="btn btn-sm" data-action="editDelivery" data-id="" data-sub="${id}">+ Delivery</button></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Delivery</th><th>Date</th><th>Vehicle</th><th>Status</th></tr></thead><tbody>
        ${dels.map(d => `<tr class="clickable" data-action="editDelivery" data-id="${d.id}"><td><div class="t-main">${esc(d.label)}</div><div class="t-sub">${esc(d.supplier)}</div></td><td class="nowrap">${U.fmt(d.date)} ${d.time}</td><td>${esc(d.vehicle)}</td><td>${pill(d.status)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No deliveries.</td></tr>'}
      </tbody></table></div></div>
    </div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h3>Contact</h3></div><div class="card-body"><dl class="dl">
        <dt>Primary contact</dt><dd>${esc(s.contact)}</dd><dt>Email</dt><dd>${esc(s.email)}</dd><dt>Telephone</dt><dd>${esc(s.phone)}</dd><dt>Trade</dt><dd>${esc(s.trade)}</dd><dt>Anticipated start</dt><dd>${nextActivity(id) ? U.fmtLong(nextActivity(id).start) : '—'}</dd>${s.notes ? `<dt>Notes</dt><dd>${esc(s.notes)}</dd>` : ''}
      </dl></div></div>
      <div class="card"><div class="card-head"><h3>Outstanding actions</h3><span class="spacer"></span><button class="btn btn-sm" data-action="addAction" data-sub="${id}">+ Action</button></div><div class="card-body flush">
        ${derived.map(i => `<div class="alert ${i.sev}"><div class="alert-ic">${i.sev === 'red' ? '!' : '•'}</div><div><div class="alert-title" style="font-size:13px">${i.title}</div><div class="alert-meta">Auto-detected · ${i.cat}</div></div></div>`).join('')}
        ${acts2.map(a => actionRow(a)).join('')}
        ${!derived.length && !acts2.length ? '<div class="empty">Nothing outstanding.</div>' : ''}
      </div></div>
      <div class="card"><div class="card-head"><h3>Communication history</h3><span class="spacer"></span><button class="btn btn-sm" data-action="logCall" data-sub="${id}">+ Log note</button></div><div class="card-body"><ul class="timeline">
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
  if (params.q) { UI.pf.q = params.q; UI.persTab = 'register'; }
  const risk = S.personnel.filter(personnelAtRisk);
  const tab = UI.persTab;
  return `${pageHead('Site security', 'Personnel & Site Access', 'Track identification submission, guardroom access and induction status for every operative.', `<button class="btn btn-primary" data-action="editPerson" data-id="">+ Add operative</button>`)}
  <div class="notice"><span class="ni">🛈</span><div><b>No identification documents are collected or stored.</b> Operatives submit identification only through the approved guardroom process. This system records <i>submission and approval status</i> as reported by authorised staff, and supports – it does not replace – formal MOD access approval. All statuses shown are simulated.</div></div>
  ${risk.length ? `<div class="notice red"><span class="ni">⚠</span><div><b>${plural(risk.length, 'operative')} due on site in the next 7 days without confirmed access:</b> ${risk.map(p => `${esc(p.name)} (${esc(subName(p.subId))}, ${U.fmt(p.firstDay)})`).join(', ')}.</div></div>` : ''}
  <div class="tabs">
    <button class="tab ${tab === 'register' ? 'active' : ''}" data-action="persTab" data-tab="register">Access register <span class="cnt">${S.personnel.length}</span></button>
    <button class="tab ${tab === 'week' ? 'active' : ''}" data-action="persTab" data-tab="week">Next 7 days</button>
    <button class="tab ${tab === 'arrivals' ? 'active' : ''}" data-action="persTab" data-tab="arrivals">Daily arrival schedule</button>
  </div>
  ${tab === 'register' ? personnelRegister() : tab === 'week' ? personnelWeek() : personnelArrivals()}`;
}

function personnelRegister() {
  const f = UI.pf, q = f.q.toLowerCase();
  const list = S.personnel.filter(p => (!q || [p.name, p.trade, subName(p.subId)].join(' ').toLowerCase().includes(q)) && (!f.sub || p.subId === f.sub) && (!f.access || p.access === f.access) && (!f.induction || p.induction === f.induction) && (!f.issues || personnelActions(p).length))
    .sort((a, b) => (personnelAtRisk(b) - personnelAtRisk(a)) || a.firstDay.localeCompare(b.firstDay));
  return `<div class="card">
    <div class="toolbar"><input type="search" placeholder="Search name, trade, company…" value="${esc(f.q)}" data-input="pf.q">
      <select data-change="pf.sub">${subOptions(f.sub)}</select>
      <select data-change="pf.access">${opts(ACCESS, f.access, 'All access statuses')}</select>
      <select data-change="pf.induction">${opts(INDUCTION, f.induction, 'All inductions')}</select>
      <label class="chk"><input type="checkbox" ${f.issues ? 'checked' : ''} data-change="pf.issues"> Outstanding actions only</label>
      <span class="spacer"></span><button class="btn btn-sm" data-action="clearPf">Clear</button><span class="small muted">${list.length} shown</span></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Operative</th><th>Subcontractor</th><th>First day</th><th>ID submitted<br><span style="text-transform:none;font-weight:500">(guardroom process)</span></th><th>Guardroom access</th><th>Induction</th><th>CSCS</th><th>Access expiry</th><th>Outstanding actions</th><th></th></tr></thead><tbody>
    ${list.map(p => {
      const acts = personnelActions(p), risk = personnelAtRisk(p);
      return `<tr class="${risk ? 'row-alert' : acts.length ? 'row-warn' : ''}"><td><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(p.trade)}</div></td>
      <td><a href="#/subcontractors/${p.subId}">${esc(subName(p.subId))}</a></td>
      <td class="nowrap">${U.fmt(p.firstDay)}${risk ? '<div class="t-sub" style="color:var(--bad);font-weight:600">Starting soon</div>' : ''}</td>
      <td>${p.idSubmitted ? pill('Confirmed', 'Submitted') : pill('Not submitted', 'Not submitted')}</td>
      <td><select class="inline" data-change="setAccess" data-id="${p.id}">${opts(ACCESS, p.access)}</select><div class="mt8">${pill(p.access)}</div></td>
      <td><select class="inline" data-change="setInduction" data-id="${p.id}">${opts(INDUCTION, p.induction)}</select></td>
      <td>${pill(p.cscs)}</td>
      <td class="nowrap">${p.expiry ? U.fmt(p.expiry) : '<span class="muted">—</span>'}</td>
      <td style="min-width:180px">${acts.map(a => `<div class="small">• ${esc(a)}</div>`).join('') || '<span class="pill green nodot">None</span>'}</td>
      <td class="nowrap"><button class="btn btn-xs" data-action="editPerson" data-id="${p.id}">Edit</button></td></tr>`;
    }).join('') || '<tr><td colspan="10" class="empty">No operatives match.</td></tr>'}
    </tbody></table></div></div>`;
}

function personnelWeek() {
  const t = today();
  const days = Array.from({ length: WEEK + 1 }, (_, i) => U.add(t, i));
  const allIds = new Set();
  days.forEach(d => onSiteOn(d).forEach(p => allIds.add(p.id)));
  const ppl = S.personnel.filter(p => allIds.has(p.id)).sort((a, b) => subName(a.subId).localeCompare(subName(b.subId)) || a.name.localeCompare(b.name));
  return `<div class="card"><div class="card-head"><h3>Operatives expected on site – next 7 days</h3><span class="sub">${ppl.length} operatives · red cells = expected on site without approved access</span></div>
  <div class="table-wrap"><table class="tbl"><thead><tr><th>Operative</th><th>Access</th>${days.map(d => `<th class="right" style="text-align:center">${U.DAYS[U.dow(d)].slice(0, 3)}<br>${U.short(d)}</th>`).join('')}</tr></thead><tbody>
  ${ppl.map(p => `<tr class="${personnelAtRisk(p) ? 'row-alert' : ''}"><td><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(subName(p.subId))}</div></td><td>${pill(p.access)}</td>
    ${days.map(d => { const on = onSiteOn(d).some(x => x.id === p.id); const first = p.firstDay === d; const ok = p.access === 'Approved'; return `<td style="text-align:center">${on ? `<span class="pill ${ok ? 'green' : 'red'} nodot" title="${first ? 'First day on site' : 'On site'}">${first ? '★' : '●'}</span>` : '<span class="muted">·</span>'}</td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="${days.length + 2}" class="empty">No operatives expected.</td></tr>`}
  </tbody></table></div><div class="card-body small muted">★ first day on site · ● continuing on site (subcontractor has an active programme activity)</div></div>`;
}

function personnelArrivals() {
  const t = today();
  const days = Array.from({ length: 14 }, (_, i) => U.add(t, i)).filter(d => S.personnel.some(p => p.firstDay === d) || !U.isWeekend(d));
  return `<div class="grid g3">${days.map(d => {
    const arr = S.personnel.filter(p => p.firstDay === d);
    const bad = arr.filter(p => p.access !== 'Approved').length;
    return `<div class="card"><div class="card-head"><h3>${d === t ? 'Today' : U.wd(d)}</h3><span class="sub">${U.short(d)}</span><span class="spacer"></span>${arr.length ? `<span class="pill ${bad ? 'red' : 'green'} nodot">${arr.length} arriving${bad ? ` · ${bad} not approved` : ''}</span>` : '<span class="pill grey nodot">None</span>'}</div>
    <div class="card-body" style="padding-top:6px;padding-bottom:6px">${arr.map(p => `<div class="s-item"><div class="s-main"><div class="t-main">${esc(p.name)}</div><div class="t-sub">${esc(subName(p.subId))} · ${esc(p.trade)} · Induction: ${esc(p.induction.toLowerCase())}</div></div>${pill(p.access, p.access === 'Awaiting confirmation' ? 'Awaiting' : p.access)}</div>`).join('') || '<div class="small muted" style="padding:8px 0">No new arrivals.</div>'}</div></div>`;
  }).join('')}</div>`;
}

/* =================== DELIVERIES =================== */
function viewDeliveries(params) {
  if (params.id) { UI.df.q = params.id; UI.df.range = 'all'; UI.delTab = 'register'; }
  const tab = UI.delTab;
  const allFlags = S.deliveries.filter(d => ACTIVE_D.includes(d.status)).flatMap(d => deliveryFlags(d).map(f => ({ d, f })));
  return `${pageHead('Logistics', 'Delivery Management', 'Booking register with automatic detection of vehicle, unloading, storage and gate-slot issues.', `<button class="btn btn-primary" data-action="editDelivery" data-id="">+ New delivery booking</button>`)}
  <div class="notice warn"><span class="ni">🛡</span><div><b>Internal approval is separate from formal MOD access approval.</b> "Internal approval" means Reds10 logistics has accepted the slot and resources. "Guardroom booking" records the status of the formal booking made through the authorised site process (simulated here) – a delivery is only <b>Confirmed</b> when both are in place.</div></div>
  <div class="tabs">
    <button class="tab ${tab === 'register' ? 'active' : ''}" data-action="delTab" data-tab="register">Booking register <span class="cnt">${S.deliveries.length}</span></button>
    <button class="tab ${tab === 'board' ? 'active' : ''}" data-action="delTab" data-tab="board">Week board</button>
    <button class="tab ${tab === 'issues' ? 'active' : ''}" data-action="delTab" data-tab="issues">Issues <span class="cnt">${allFlags.length}</span></button>
  </div>
  ${tab === 'register' ? deliveryRegister() : tab === 'board' ? deliveryBoard() : deliveryIssues(allFlags)}`;
}

function deliveryRegister() {
  const f = UI.df, q = f.q.toLowerCase(), t = today();
  const list = S.deliveries.filter(d => (!q || [d.id, d.label, d.supplier, d.materials, d.reg, subName(d.subId)].join(' ').toLowerCase().includes(q))
    && (!f.sub || d.subId === f.sub) && (!f.status || d.status === f.status)
    && (f.range === 'all' || (f.range === 'upcoming' ? d.date >= t : d.date < t))
    && (!f.issues || deliveryFlags(d).length)).sort((a, b) => (f.range === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) || a.time.localeCompare(b.time));
  return `<div class="card">
  <div class="toolbar"><input type="search" placeholder="Search ref, supplier, materials, reg…" value="${esc(f.q)}" data-input="df.q">
    <select data-change="df.sub">${subOptions(f.sub)}</select><select data-change="df.status">${opts(DSTATUS, f.status, 'All statuses')}</select>
    <select data-change="df.range"><option value="upcoming" ${f.range === 'upcoming' ? 'selected' : ''}>Upcoming</option><option value="past" ${f.range === 'past' ? 'selected' : ''}>Past</option><option value="all" ${f.range === 'all' ? 'selected' : ''}>All dates</option></select>
    <label class="chk"><input type="checkbox" ${f.issues ? 'checked' : ''} data-change="df.issues"> With issues only</label>
    <span class="spacer"></span><button class="btn btn-sm" data-action="clearDf">Clear</button><span class="small muted">${list.length} shown</span></div>
  <div class="table-wrap"><table class="tbl"><thead><tr><th>Ref / date</th><th>Delivery</th><th>Vehicle</th><th>Guardroom<br>booking</th><th>Unloading</th><th>Storage</th><th>Internal<br>approval</th><th>Status</th><th>Issues</th><th></th></tr></thead><tbody>
  ${list.map(d => {
    const fl = deliveryFlags(d), rag = deliveryRAG(d), a = area(d.storage), e = equip(d.equipmentId);
    return `<tr class="${rag === 'red' && ACTIVE_D.includes(d.status) ? 'row-alert' : fl.length ? 'row-warn' : ''}">
      <td class="nowrap"><div class="t-main">${d.id}</div><div class="t-sub">${U.fmt(d.date)} · <b>${d.time}</b></div></td>
      <td style="min-width:200px"><div class="t-main">${esc(d.label)}</div><div class="t-sub">${esc(subName(d.subId))} · ${esc(d.supplier)}</div><div class="t-sub">${esc(d.materials)}</div></td>
      <td class="nowrap"><div>${esc(d.vehicle)}</div><div class="t-sub">${esc(d.reg || 'TBC')}${d.escort ? ' · <b>Escort</b>' : ''}</div></td>
      <td>${pill(d.guardroom)}</td>
      <td style="min-width:150px"><div>${esc(d.unloading)}${e ? ` · ${esc(e.id)}` : ''}</div><div class="t-sub">${esc(d.unloadBy || 'Not assigned')}</div>${d.unloadConfirmed ? '' : '<div class="t-sub" style="color:var(--bad);font-weight:600">Not confirmed</div>'}</td>
      <td style="min-width:120px"><div class="small">${a ? esc(a.name.split(' – ')[0]) : '—'}</div>${d.footprint ? `<div class="t-sub">${d.footprint}m²</div>` : ''}</td>
      <td>${d.internalApproved ? pill('Approved', 'Approved') : pill('Pending')}</td>
      <td>${pill(d.status)}</td>
      <td style="min-width:200px">${fl.map(x => `<span class="flag ${x.sev}" title="${esc(x.text)}">${esc(x.text)}</span>`).join('') || (ACTIVE_D.includes(d.status) ? '<span class="pill green nodot">No issues</span>' : '')}</td>
      <td class="nowrap"><div class="btn-group" style="flex-direction:column">
        <button class="btn btn-xs" data-action="editDelivery" data-id="${d.id}">Edit</button>
        ${ACTIVE_D.includes(d.status) && !d.internalApproved ? `<button class="btn btn-xs" data-action="approveDelivery" data-id="${d.id}">Approve internally</button>` : ''}
        ${ACTIVE_D.includes(d.status) && d.guardroom !== 'Booked' ? `<button class="btn btn-xs" data-action="guardroomBooked" data-id="${d.id}">Record guardroom booking</button>` : ''}
        ${!['Completed', 'Cancelled'].includes(d.status) ? `<button class="btn btn-xs" data-action="rescheduleDelivery" data-id="${d.id}">Reschedule</button>` : ''}
        <select class="inline" data-change="setDStatus" data-id="${d.id}" aria-label="Set status">${opts(DSTATUS, d.status)}</select>
      </div></td></tr>`;
  }).join('') || '<tr><td colspan="10" class="empty">No deliveries match.</td></tr>'}
  </tbody></table></div></div>`;
}

function deliveryBoard() {
  const t = today();
  const days = Array.from({ length: 8 }, (_, i) => U.add(t, i));
  return `<div class="card"><div class="card-body"><div class="board">${days.map(d => {
    const dl = S.deliveries.filter(x => x.date === d).sort((a, b) => a.time.localeCompare(b.time));
    return `<div class="board-col ${d === t ? 'today' : ''}"><h4><span>${d === t ? 'Today' : U.DAYS[U.dow(d)].slice(0, 3)} ${U.short(d)}</span><span class="muted">${dl.length}</span></h4>
    ${dl.map(x => { const fl = deliveryFlags(x); return `<div class="dcard ${deliveryRAG(x)}" data-action="editDelivery" data-id="${x.id}"><div class="row between"><span class="tm">${x.time}</span><span class="tiny muted">${x.id}</span></div><div class="strong">${esc(x.label)}</div><div class="muted">${esc(x.vehicle)}</div><div class="mt8">${pill(x.status, x.status === 'Awaiting confirmation' ? 'Awaiting' : x.status)}</div>${fl.length ? `<div class="tiny mt8" style="color:var(--bad);font-weight:600">⚠ ${plural(fl.length, 'issue')}</div>` : ''}</div>`; }).join('') || '<div class="tiny muted" style="padding:4px">No deliveries</div>'}</div>`;
  }).join('')}</div></div></div>`;
}

function deliveryIssues(all) {
  const groups = {};
  const names = { oversize: 'Oversized vehicles', escort: 'Escort requirements', early: 'Arriving before materials are required', unload: 'Missing unloading resources', equip: 'Plant unavailable', equipclash: 'Plant double-booked', noequip: 'No plant allocated', storage: 'Insufficient storage space', nostorage: 'No storage allocated', conflict: 'Conflicting delivery times', guard: 'Outstanding guardroom bookings', deadline: 'Booking deadline missed', reg: 'Vehicle registration missing', past: 'Status not updated' };
  all.forEach(({ d, f }) => { (groups[f.code] = groups[f.code] || []).push({ d, f }); });
  const keys = Object.keys(groups).sort((a, b) => (groups[b].some(x => x.f.sev === 'red') - groups[a].some(x => x.f.sev === 'red')) || groups[b].length - groups[a].length);
  return `<div class="grid g2">${keys.map(k => `<div class="card"><div class="card-head"><h3>${names[k] || k}</h3><span class="pill ${groups[k].some(x => x.f.sev === 'red') ? 'red' : 'amber'} nodot">${groups[k].length}</span></div><div class="card-body flush">
    ${groups[k].map(({ d, f }) => `<div class="alert ${f.sev}"><div class="alert-ic">${f.sev === 'red' ? '!' : '•'}</div><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(d.label)} – ${U.fmt(d.date)} ${d.time}</div><div class="alert-meta">${esc(f.text)} · ${esc(subName(d.subId))}</div></div><button class="btn btn-sm" data-action="editDelivery" data-id="${d.id}">Resolve</button></div>`).join('')}
  </div></div>`).join('') || '<div class="card"><div class="empty">No delivery issues detected.</div></div>'}</div>`;
}
