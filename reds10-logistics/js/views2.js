/* Views part 2: site logistics, AI assistant, communications, portal, reports, settings. */
'use strict';

/* =================== SITE LOGISTICS =================== */
function nextWeekDays() {
  const mon = U.add(today(), ((8 - U.dow(today())) % 7) || 7);
  return Array.from({ length: 5 }, (_, i) => U.add(mon, i));
}

function viewResources() {
  const t = today(), wd = nextWeekDays();
  const plantUse = e => S.deliveries.filter(d => d.equipmentId === e.id && ACTIVE_D.includes(d.status) && d.date >= t && d.date <= horizon(WEEK));
  return `${pageHead('Site logistics', 'Site Logistics & Resources', 'Storage, plant, people and site arrangements needed to receive materials safely.', `<button class="btn" data-action="addArea">+ Storage area</button>`)}
  <div class="notice warn"><span class="ni">⚑</span><div><b>Illustrative arrangements only.</b> The layout, areas, gates and routes below are fictional and do not represent HMS Collingwood or any real military establishment. No security information is used.</div></div>

  <div class="grid g-main mb16">
    <div class="card"><div class="card-head"><h3>Illustrative site logistics plan</h3><span class="tag sim">Fictional layout</span></div><div class="card-body">${sitePlan()}</div></div>
    <div class="card"><div class="card-head"><h3>Storage & laydown capacity</h3><span class="sub">Next 14 days</span></div><div class="card-body">
      ${S.areas.filter(a => a.capacity < 999).map(a => {
        const used = areaUsage(a), p = Math.min(100, pct(used, a.capacity));
        const cls = used > a.capacity ? 'red' : p > 80 ? 'amber' : '';
        const booked = S.deliveries.filter(d => d.storage === a.id && ACTIVE_D.includes(d.status) && d.date >= t && d.date <= horizon(14));
        return `<div class="mb16"><div class="row between"><b style="font-size:13px">${esc(a.name)}</b><span class="small ${used > a.capacity ? '' : 'muted'}" style="${used > a.capacity ? 'color:var(--bad);font-weight:700' : ''}">${used}/${a.capacity}m²</span></div><div class="bar mt8"><i class="${cls}" style="width:${p}%"></i></div><div class="tiny muted mt8">${esc(a.type)} · ${esc(a.notes)}${booked.length ? ` · Incoming: ${booked.map(d => esc(d.label)).join(', ')}` : ''}</div></div>`;
      }).join('')}
    </div></div>
  </div>

  <div class="grid g3 mb16">
    <div class="card"><div class="card-head"><h3>Forklifts & telehandlers</h3></div><div class="card-body flush">
      ${S.equipment.map(e => { const u = plantUse(e); return `<div class="alert"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(e.name)} <span class="muted tiny">${e.id}</span></div><div class="alert-meta">${esc(e.operator)}${e.notes ? ' · ' + esc(e.notes) : ''}${u.length ? `<br>Booked: ${u.map(d => `${U.short(d.date)} ${d.time} (${esc(d.label)})`).join(', ')}` : ''}</div></div><select class="inline" data-change="setEquip" data-id="${e.id}" style="border:1px solid var(--line);border-radius:6px;padding:3px;font-size:12px">${opts(['Available', 'In service', 'On hire request', 'Off hired'], e.status)}</select></div>`; }).join('')}
    </div></div>
    <div class="card"><div class="card-head"><h3>Banksman availability</h3><span class="sub">w/c ${U.short(wd[0])}</span></div><div class="card-body">
      <div class="mini-grid"><span></span>${wd.map(d => `<span class="h">${U.DAYS[U.dow(d)].slice(0, 3)}</span>`).join('')}
      ${S.banksmen.map(b => `<span class="small">${esc(b.name)}</span>${b.days.map((v, i) => `<span class="c ${v ? 'y' : 'n'}" style="cursor:pointer" data-action="toggleBanksman" data-id="${b.id}" data-i="${i}" title="Toggle">${v ? '✓' : '–'}</span>`).join('')}`).join('')}
      <span class="small strong">Lifts / large deliveries</span>${wd.map((d, i) => { const need = S.deliveries.filter(x => x.date === d && ACTIVE_D.includes(x.status) && ['Telehandler', 'Forklift', 'Crane'].includes(x.unloading)).length; const have = S.banksmen.reduce((s, b) => s + b.days[i], 0); return `<span class="c ${need > have ? 'short' : 'y'}" title="${need} lifting operations">${need}</span>`; }).join('')}
      </div><p class="tiny muted mt12">Click a cell to toggle availability. Bottom row: deliveries needing a banksman (red if short).</p>
    </div></div>
    <div class="card"><div class="card-head"><h3>Labour resources</h3><span class="sub">Available / demand</span></div><div class="card-body">
      <div class="mini-grid"><span></span>${wd.map(d => `<span class="h">${U.DAYS[U.dow(d)].slice(0, 3)}</span>`).join('')}
      ${S.labour.map(l => `<span class="small">${esc(l.role)}</span>${l.available.map((v, i) => `<span class="c ${v < l.demand[i] ? 'short' : 'y'}" title="Available ${v}, demand ${l.demand[i]}">${v}/${l.demand[i]}</span>`).join('')}`).join('')}
      </div><p class="tiny muted mt12">Red cells show days where demand exceeds available labour.</p>
    </div></div>
  </div>

  <div class="grid g3 mb16">
    <div class="card"><div class="card-head"><h3>Waste management & skip exchanges</h3><span class="sub">GreenCycle (fictional)</span></div><div class="card-body flush">
      ${S.skips.slice().sort((a, b) => a.due.localeCompare(b.due)).map(k => `<div class="alert ${!k.booked && k.due <= horizon(WEEK) ? 'red' : ''}"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(k.type)}</div><div class="alert-meta">${esc(k.service)} · ${U.fmt(k.due)} · ${esc(k.location)}</div>${k.fill ? `<div class="bar mt8" style="max-width:160px"><i class="${k.fill >= 85 ? 'red' : k.fill >= 65 ? 'amber' : ''}" style="width:${k.fill}%"></i></div>` : ''}</div>${k.booked ? pill('Booked') : `<button class="btn btn-sm btn-primary" data-action="bookSkip" data-id="${k.id}">Book</button>`}</div>`).join('')}
      <div class="card-body small muted">Segregation: plasterboard, timber, metals, cardboard, mixed. Recycling rate this month: <b style="color:var(--green)">93%</b> (simulated).</div>
    </div></div>
    <div class="card"><div class="card-head"><h3>Site housekeeping</h3><span class="sub">${S.housekeeping.filter(h => h.done).length}/${S.housekeeping.length} complete</span></div><div class="card-body">
      ${S.housekeeping.map(h => `<label class="check-item ${h.done ? 'done' : ''}"><input type="checkbox" ${h.done ? 'checked' : ''} data-change="toggleHK" data-id="${h.id}"><span>${esc(h.item)}</span></label>`).join('')}
    </div></div>
    <div class="card"><div class="card-head"><h3>Vehicle escort arrangements</h3></div><div class="card-body">
      ${S.deliveries.filter(d => d.escort && ACTIVE_D.includes(d.status)).map(d => `<div class="s-item"><div class="s-time">${d.time}</div><div class="s-main"><div class="t-main">${esc(d.label)} – ${U.fmt(d.date)}</div><div class="t-sub">${esc(d.vehicle)} · escort from contractor gate to unloading point</div></div></div>`).join('') || '<div class="small muted">No escorted deliveries scheduled.</div>'}
      <ul class="list-plain mt12 small"><li>Oversized and articulated vehicles must be escorted at all times on site (fictional rule).</li><li>Escort to be arranged ≥ 48h ahead through the logistics team.</li><li>Reversing only under banksman control.</li></ul>
    </div></div>
  </div>

  <div class="grid g3">
    <div class="card"><div class="card-head"><h3>Traffic management</h3></div><div class="card-body"><ul class="list-plain">
      <li>Delivery window 07:30–15:30, Monday to Friday; no deliveries 12:00–12:30.</li>
      <li>One-way route via contractor gate (fictional "Gate C") to compound, 10 mph site speed limit.</li>
      <li>Maximum two delivery vehicles in the compound at any time; holding point at Laydown Area A.</li>
      <li>Gate slots of 45 minutes – conflicting bookings flagged automatically.</li>
    </ul></div></div>
    <div class="card"><div class="card-head"><h3>Pedestrian & vehicle segregation</h3></div><div class="card-body"><ul class="list-plain">
      <li>Barriered pedestrian walkway from welfare to Block A entrance.</li>
      <li>Two controlled crossing points, manned during deliveries.</li>
      <li>Exclusion zones set out for all telehandler lifts.</li>
      <li>High-visibility clothing mandatory in all vehicle areas.</li>
    </ul></div></div>
    <div class="card"><div class="card-head"><h3>Emergency access requirements</h3></div><div class="card-body"><ul class="list-plain">
      <li>Emergency vehicle route (shown green on the plan) kept clear at all times – no parking or storage.</li>
      <li>Fire assembly point at the north car park (fictional).</li>
      <li>Storage areas must not obstruct fire escape routes or hydrants.</li>
      <li>First-aid and fire-marshal rota posted at welfare cabins daily.</li>
    </ul></div></div>
  </div>`;
}

function sitePlan() {
  return `<svg class="siteplan" viewBox="0 0 640 360" role="img" aria-label="Illustrative, fictional site logistics plan">
    <rect x="0" y="0" width="640" height="360" fill="#EEF2EC"/>
    <path d="M0 300 H640" stroke="#C9CDD3" stroke-width="34"/><text x="16" y="305" font-size="11" fill="#555">Perimeter road (fictional)</text>
    <path d="M520 300 V160 H360" stroke="#D3D6DB" stroke-width="22" fill="none"/>
    <path d="M520 300 V160 H360" stroke="#12804A" stroke-width="3" stroke-dasharray="8 6" fill="none"/>
    <rect x="500" y="283" width="40" height="34" fill="#D6102D" rx="3"/><text x="520" y="304" font-size="10" fill="#fff" text-anchor="middle" font-weight="700">Gate C</text>
    <rect x="140" y="70" width="210" height="150" rx="6" fill="#343A42"/><text x="245" y="140" fill="#fff" font-size="15" font-weight="700" text-anchor="middle">Block A</text><text x="245" y="158" fill="#C9CED6" font-size="10" text-anchor="middle">Accommodation (L1–L3)</text>
    <rect x="370" y="40" width="140" height="90" rx="6" fill="#F7D9A8" stroke="#B25E09"/><text x="440" y="80" font-size="11" text-anchor="middle" font-weight="700" fill="#7A4300">Laydown A</text><text x="440" y="95" font-size="9.5" text-anchor="middle" fill="#7A4300">North compound</text>
    <rect x="370" y="180" width="110" height="70" rx="6" fill="#F7D9A8" stroke="#B25E09"/><text x="425" y="212" font-size="11" text-anchor="middle" font-weight="700" fill="#7A4300">Laydown B</text><text x="425" y="226" font-size="9.5" text-anchor="middle" fill="#7A4300">East hardstanding</text>
    <rect x="30" y="70" width="90" height="60" rx="5" fill="#C5D5F8" stroke="#2257D6"/><text x="75" y="98" font-size="10.5" text-anchor="middle" font-weight="700" fill="#1C3F94">Welfare</text><text x="75" y="112" font-size="9" text-anchor="middle" fill="#1C3F94">cabins</text>
    <rect x="30" y="150" width="90" height="50" rx="5" fill="#FDECEC" stroke="#C81E1E"/><text x="75" y="173" font-size="10" text-anchor="middle" font-weight="700" fill="#8E1414">Skip bays</text><text x="75" y="187" font-size="9" text-anchor="middle" fill="#8E1414">segregated</text>
    <rect x="560" y="40" width="60" height="40" rx="4" fill="#fff" stroke="#999"/><text x="590" y="64" font-size="9.5" text-anchor="middle">Store 1</text>
    <path d="M120 100 H140" stroke="#2257D6" stroke-width="5" stroke-dasharray="4 3"/><path d="M75 130 V150" stroke="#2257D6" stroke-width="5" stroke-dasharray="4 3"/>
    <circle cx="60" cy="40" r="14" fill="#12804A"/><text x="60" y="44" font-size="10" fill="#fff" text-anchor="middle" font-weight="700">AP</text>
    <g font-size="10" fill="#333"><rect x="160" y="236" width="12" height="4" fill="#12804A"/><text x="178" y="241">Emergency route – keep clear</text>
    <rect x="160" y="250" width="12" height="4" fill="#2257D6"/><text x="178" y="255">Pedestrian walkway</text>
    <circle cx="166" cy="266" r="5" fill="#12804A"/><text x="178" y="270">Assembly point</text></g>
    <text x="630" y="350" font-size="9" fill="#777" text-anchor="end">Illustrative only – not a real site plan</text>
  </svg>`;
}

/* =================== AI ASSISTANT =================== */
function viewAssistant() {
  const cands = commsCandidates();
  const iss = issues().slice(0, 6);
  if (!S.chat.length) S.chat.push({ who: 'bot', html: `Hello ${esc(S.settings.managerName.split(' ')[0])} – I'm your logistics assistant. I've cross-checked the four-week lookahead against ${S.subcontractors.length} subcontractors, ${S.personnel.length} operatives and ${S.deliveries.length} delivery bookings.\n\nRight now I can see <b>${issues().filter(i => i.sev === 'red').length} critical issues</b> and <b>${cands.length} upcoming activities</b> where the subcontractor hasn't been contacted yet. Ask me anything, or try one of the suggestions below.` });
  return `${pageHead('Automation', 'AI Logistics Assistant', 'Analyses the lookahead programme with the subcontractor database and drafts communications for your approval.', `<button class="btn btn-ai" data-action="runWorkflow">${sparkle()} Run automated workflow</button>`)}
  <div class="notice dark"><span class="ni">✦</span><div><b>Simulated AI.</b> Responses are generated in your browser by a rules engine over the demonstration data, to show how an AI assistant would work. No data leaves the browser and no emails are sent.</div></div>
  <div class="grid g-main">
    <div class="card chat">
      <div class="card-head"><div class="ai-orb">${sparkle()}</div><div><h3>Logistics assistant</h3><div class="sub">Connected to programme, subcontractors, personnel & deliveries</div></div><span class="spacer"></span><button class="btn btn-sm" data-action="clearChat">Clear</button></div>
      <div class="chat-log" id="chat-log">${S.chat.map(chatMsg).join('')}</div>
      <div class="chips">${['Who starts next week?', 'Which operatives lack access?', 'Delivery issues this week', 'Draft email to the flooring contractor', 'What could delay the programme?', "Give me today's briefing"].map(c => `<button class="chip" data-action="ask" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <form class="chat-input" data-submit="chat"><input name="q" placeholder="Ask about subcontractors, access, deliveries, risks…" autocomplete="off" aria-label="Message"><button class="btn btn-primary">Send</button></form>
    </div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h3>Communications needed</h3><span class="sub">Not yet contacted · next 21 days</span></div><div class="card-body flush">
        ${cands.map(a => `<div class="alert"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(subName(a.subId))}</div><div class="alert-meta">${esc(a.name)} · starts ${U.fmt(a.start)}</div></div><button class="btn btn-sm btn-ai" data-action="draftEmail" data-id="${a.subId}" data-extra="${a.id}">${sparkle()} Draft</button></div>`).join('') || '<div class="empty">All upcoming subcontractors have been contacted.</div>'}
      </div></div>
      <div class="card"><div class="card-head"><h3>Proactive insights</h3></div><div class="card-body flush">${iss.map(alertRow).join('')}</div></div>
    </div>
  </div>`;
}
function chatMsg(m) {
  if (m.typing) return `<div class="msg bot typing"><span></span><span></span><span></span></div>`;
  return m.who === 'user' ? `<div class="msg user">${esc(m.text)}</div>` : `<div class="msg bot"><div class="who">Assistant</div>${m.html}</div>`;
}

function assistantReply(qRaw) {
  const q = qRaw.toLowerCase(), t = today();
  const li = arr => `<ul>${arr.map(x => `<li>${x}</li>`).join('')}</ul>`;
  const findSub = () => S.subcontractors.find(s => q.includes(s.name.toLowerCase().split(' ')[0].toLowerCase()) || q.includes(s.trade.toLowerCase().split(' ')[0]))
    || (q.includes('floor') || q.includes('carpet') ? sub('S02') : q.includes('electric') ? sub('S03') : q.includes('furniture') ? sub('S05') : q.includes('mechanical') ? sub('S04') : q.includes('waste') || q.includes('skip') ? sub('S06') : q.includes('landscap') ? sub('S09') : q.includes('ceiling') ? sub('S11') : q.includes('decorat') ? sub('S07') : null);

  if (/draft|email|write|contact|message/.test(q)) {
    const s = findSub();
    if (!s) return `Which subcontractor should I write to? For example: <i>"Draft email to the flooring contractor"</i>.`;
    const a = nextActivity(s.id);
    return `I've identified <b>${esc(s.name)}</b> (${esc(s.contact)}, ${esc(s.email)})${a ? ` for <b>${esc(a.name)}</b> starting ${U.fmtLong(a.start)}` : ''}. The email will request operative numbers, start date, access arrangements, inductions, deliveries, vehicle details and unloading requirements, with a link to their portal.\n<button class="btn btn-sm btn-ai" data-action="draftEmail" data-id="${s.id}" ${a ? `data-extra="${a.id}"` : ''}>${sparkle()} Review draft email</button>`;
  }
  if (/brief|today|summary|overview|status/.test(q)) {
    const m = metrics(), r = readiness();
    const dels = S.deliveries.filter(d => d.date === t && d.status !== 'Cancelled');
    const arr = S.personnel.filter(p => p.firstDay === t);
    return `<b>Briefing for ${U.fmtLong(t)}</b> – readiness <b>${r.score}%</b>.` + li([
      `${dels.length} deliveries today${dels.length ? ': ' + dels.map(d => `${d.time} ${esc(d.label)} (${d.status.toLowerCase()})`).join(', ') : ''}`,
      `${arr.length} new operatives arriving today`,
      `${m.expected} operatives expected over the next 7 days; ${m.approved.length} with approved access`,
      `${m.outstandingDel.length} delivery bookings still outstanding`,
      `${m.openActions.length} open actions, ${m.delays.length} activities at risk of delay`,
    ]) + `\nTop priority: ${issues()[0] ? issues()[0].title : 'none'}`;
  }
  if (/start|commenc|next week|begin|mobilis/.test(q)) {
    const acts = S.activities.filter(a => a.start > t && a.start <= horizon(14) && a.subId).sort((a, b) => a.start.localeCompare(b.start));
    return `${plural(acts.length, 'activity', 'activities')} start in the next 14 days:` + li(acts.map(a => { const s = sub(a.subId), rr = subReadiness(s); return `<b>${U.fmt(a.start)}</b> – ${esc(s.name)}: ${esc(a.name)} (${rr.registered}/${s.operatives} operatives named, ${rr.approved} approved)`; }));
  }
  if (/access|approv|guardroom|clearance|pass/.test(q)) {
    const list = S.personnel.filter(p => p.access !== 'Approved' && p.firstDay <= horizon(14)).sort((a, b) => a.firstDay.localeCompare(b.firstDay));
    const missing = S.subcontractors.filter(s => subReadiness(s).missing > 0 && nextActivity(s.id) && nextActivity(s.id).start <= horizon(14));
    return `${plural(list.length, 'operative')} due in the next 14 days don't have approved access:` + li(list.map(p => `${esc(p.name)} – ${esc(subName(p.subId))}, starts ${U.fmt(p.firstDay)} – <b>${esc(p.access)}</b>`)) +
      (missing.length ? `\nAlso, these subcontractors haven't named all their operatives yet:` + li(missing.map(s => `${esc(s.name)} – ${subReadiness(s).missing} outstanding`)) : '') + `\n<a class="btn btn-sm" href="#/personnel">Open access register</a>`;
  }
  if (/induct/.test(q)) {
    const list = S.personnel.filter(p => p.firstDay >= t && p.firstDay <= horizon(14) && !['Completed', 'Booked'].includes(p.induction));
    return `${plural(list.length, 'induction')} need booking:` + li(list.map(p => `${esc(p.name)} (${esc(subName(p.subId))}) – first day ${U.fmt(p.firstDay)}`));
  }
  if (/deliver|lorry|vehicle|truck|unload|forklift/.test(q)) {
    const list = S.deliveries.filter(d => ACTIVE_D.includes(d.status) && d.date <= horizon(WEEK) && deliveryFlags(d).length);
    return `${plural(list.length, 'delivery', 'deliveries')} in the next 7 days ${list.length === 1 ? 'has' : 'have'} issues:` + li(list.map(d => `<b>${esc(d.label)}</b> ${U.fmt(d.date)} ${d.time} – ${deliveryFlags(d).map(f => esc(f.text)).join('; ')}`)) + `\n<a class="btn btn-sm" href="#/deliveries">Open delivery register</a>`;
  }
  if (/delay|risk|problem|issue|conflict|clash/.test(q)) {
    const red = S.activities.filter(a => activityRAG(a) === 'red');
    return `${plural(red.length, 'activity', 'activities')} could be delayed by logistics issues:` + li(red.map(a => `<b>${esc(a.name)}</b> (${esc(subName(a.subId))}, ${U.fmt(a.start)}): ${activityRisks(a).map(r => esc(r.text)).join('; ')}`)) +
      (sequencingConflicts().length ? `\nProgramme clashes:` + li(sequencingConflicts().map(c => `${esc(c.a.name)} overlaps ${esc(c.b.name)}`)) : '');
  }
  if (/skip|waste/.test(q)) {
    return 'Skip schedule:' + li(S.skips.map(k => `${esc(k.type)} – ${k.service.toLowerCase()} ${U.fmt(k.due)} – ${k.booked ? 'booked' : '<b style="color:var(--bad)">not booked</b>'}`));
  }
  const s = findSub();
  if (s) {
    const r = subReadiness(s), a = nextActivity(s.id);
    return `<b>${esc(s.name)}</b> – ${esc(s.trade)}` + li([
      a ? `Next activity: ${esc(a.name)}, ${U.fmt(a.start)} – ${U.fmt(a.end)}` : 'No upcoming activities',
      `Operatives: ${r.registered}/${s.operatives} named, ${r.approved} approved`,
      `Deliveries: ${deliveriesOf(s.id).filter(d => ACTIVE_D.includes(d.status)).length} upcoming`,
      `Contact: ${esc(s.contact)} · ${esc(s.phone)}`,
    ]) + `<a class="btn btn-sm" href="#/subcontractors/${s.id}">Open record</a>`;
  }
  return `I can help with subcontractor starts, site access, inductions, deliveries, programme risks, skips and drafting emails. Try <i>"Which operatives lack access?"</i> or <i>"Draft email to Apteriors"</i>.`;
}

/* =================== COMMUNICATIONS =================== */
function viewComms(params) {
  if (params.tab) UI.commsTab = params.tab;
  const tab = UI.commsTab, t = today();
  const cands = commsCandidates();
  const drafts = S.emails.filter(e => ['Draft', 'Approved – not sent'].includes(e.status));
  const sent = S.emails.filter(e => ['Sent', 'Responded', 'Escalated'].includes(e.status));
  const awaiting = S.emails.filter(e => e.status === 'Sent');
  const responded = S.emails.filter(e => e.status === 'Responded');
  const queue = reminderQueue();
  const esc_ = S.emails.filter(e => e.status === 'Escalated');
  const unread = S.inbox.filter(i => !i.read).length;
  const step = (n, label, c, tabTo, hot) => `<div class="flow-step ${hot && c ? 'hot' : ''}" data-action="commsTab" data-tab="${tabTo}"><div class="n">${n}</div><div class="t">${label}</div><div class="c">${c}</div></div>`;
  return `${pageHead('Automation', 'Automated Communications', `Demonstration mode – <b>no emails are sent</b>. Response deadline ${plural(S.settings.responseDays, 'day')}, reminders every ${plural(S.settings.reminderIntervalDays, 'day')}, escalate after ${plural(S.settings.escalateAfter, 'reminder')}.`,
    `<button class="btn" data-action="advanceClock">⏩ Advance demo clock +1 day</button><button class="btn btn-ai" data-action="runWorkflow">${sparkle()} Run workflow</button>`)}
  <div class="card mb16"><div class="card-head"><h3>Communication workflow</h3><span class="sub">Click a stage to view</span></div><div class="card-body"><div class="flow">
    ${step(1, 'Identify upcoming activities', cands.length, 'workflow', true)}
    ${step(2, 'Retrieve contact details', cands.length, 'workflow')}
    ${step(3, 'Generate personalised email', drafts.length, 'workflow', true)}
    ${step(4, 'Review & approve', drafts.filter(d => d.status === 'Draft').length, 'workflow', true)}
    ${step(5, 'Send with portal link', sent.length, 'sent')}
    ${step(6, 'Track responses', `${responded.length}/${sent.length}`, 'sent')}
    ${step(7, 'Reminders due', queue.filter(q => !q.escalate).length, 'reminders', true)}
    ${step(8, 'Escalated to manager', esc_.length + queue.filter(q => q.escalate).length, 'reminders', true)}
  </div></div></div>
  <div class="tabs">
    <button class="tab ${tab === 'workflow' ? 'active' : ''}" data-action="commsTab" data-tab="workflow">Review queue <span class="cnt">${cands.length + drafts.length}</span></button>
    <button class="tab ${tab === 'sent' ? 'active' : ''}" data-action="commsTab" data-tab="sent">Sent & tracking <span class="cnt">${awaiting.length}</span></button>
    <button class="tab ${tab === 'inbox' ? 'active' : ''}" data-action="commsTab" data-tab="inbox">Inbox <span class="cnt">${unread}</span></button>
    <button class="tab ${tab === 'reminders' ? 'active' : ''}" data-action="commsTab" data-tab="reminders">Reminder queue <span class="cnt">${queue.length + esc_.length}</span></button>
    <button class="tab ${tab === 'history' ? 'active' : ''}" data-action="commsTab" data-tab="history">Communication history</button>
    <button class="tab ${tab === 'config' ? 'active' : ''}" data-action="commsTab" data-tab="config">Reminder settings</button>
  </div>
  ${tab === 'workflow' ? commsWorkflow(cands, drafts) : tab === 'sent' ? commsSent(sent) : tab === 'inbox' ? commsInbox() : tab === 'reminders' ? commsReminders(queue, esc_) : tab === 'history' ? commsHistory() : commsConfig()}`;
}

function commsWorkflow(cands, drafts) {
  return `<div class="grid g2">
    <div class="card"><div class="card-head"><h3>Step 1–2 · Activities needing contact</h3><span class="spacer"></span>${cands.length ? `<button class="btn btn-sm btn-ai" data-action="draftAll">${sparkle()} Generate all (${cands.length})</button>` : ''}</div><div class="card-body flush">
      ${cands.map(a => { const s = sub(a.subId); return `<div class="alert"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(s.name)} <span class="muted small">· ${esc(s.contact)}</span></div><div class="alert-meta">${esc(a.name)} · starts ${U.fmt(a.start)} · ${esc(s.email)}</div></div><button class="btn btn-sm" data-action="draftEmail" data-id="${s.id}" data-extra="${a.id}">Generate</button></div>`; }).join('') || '<div class="empty">No outstanding activities – everyone in the 21-day window has been contacted.</div>'}
    </div></div>
    <div class="card"><div class="card-head"><h3>Step 3–4 · Drafts awaiting review</h3></div><div class="card-body flush">
      ${drafts.map(e => `<div class="alert"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(subName(e.subId))}</div><div class="alert-meta">${esc(e.subject)}</div></div>${pill(e.status)}<div class="btn-group"><button class="btn btn-sm" data-action="reviewEmail" data-id="${e.id}">Review</button><button class="btn btn-sm btn-primary" data-action="sendEmail" data-id="${e.id}">Approve & send</button></div></div>`).join('') || '<div class="empty">No drafts. Generate emails from the list on the left.</div>'}
    </div></div>
  </div>`;
}

function commsSent(sent) {
  const t = today();
  return `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Subcontractor</th><th>Subject</th><th>Sent</th><th>Response due</th><th>Reminders</th><th>Status</th><th></th></tr></thead><tbody>
  ${sent.sort((a, b) => b.sentAt.localeCompare(a.sentAt)).map(e => {
    const overdue = e.status === 'Sent' && e.dueAt < t;
    const st = e.status === 'Sent' ? (overdue ? 'Overdue' : 'Awaiting response') : e.status;
    return `<tr class="${overdue || e.status === 'Escalated' ? 'row-alert' : ''}"><td><a href="#/subcontractors/${e.subId}" class="t-main">${esc(subName(e.subId))}</a></td><td style="max-width:320px">${esc(e.subject)}</td><td class="nowrap">${U.fmt(e.sentAt)}</td><td class="nowrap">${U.fmt(e.dueAt)}</td><td>${e.reminders}</td><td>${pill(st)}${e.responseAt ? `<div class="t-sub">${U.fmt(e.responseAt)}</div>` : ''}</td>
    <td class="nowrap"><div class="btn-group"><button class="btn btn-xs" data-action="reviewEmail" data-id="${e.id}">View</button>${['Sent', 'Escalated'].includes(e.status) ? `<button class="btn btn-xs" data-action="simulateReply" data-id="${e.id}">Simulate reply</button><a class="btn btn-xs" href="#/portal/${e.subId}">Open portal link</a>` : ''}</div></td></tr>`;
  }).join('') || '<tr><td colspan="7" class="empty">Nothing sent yet.</td></tr>'}
  </tbody></table></div></div>`;
}

function commsInbox() {
  const items = S.inbox.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const sel = items.find(i => i.id === UI.inboxSel) || items[0];
  if (sel && !sel.read) { sel.read = true; saveState(); setTimeout(() => renderNav('comms'), 0); }
  return `<div class="card"><div class="inbox">
    <div class="inbox-list">${items.map(i => `<div class="inbox-item ${sel && i.id === sel.id ? 'active' : ''} ${i.read ? '' : 'unread'}" data-action="openInbox" data-id="${i.id}"><div class="ii-from"><span>${esc(subName(i.subId))}</span><span>${U.short(i.date)}</span></div><div class="ii-sub">${esc(i.subject)}</div><div class="mt8">${pill(i.type === 'Portal submission' ? 'Confirmed' : 'Low', i.type)}</div></div>`).join('') || '<div class="empty">Inbox empty.</div>'}</div>
    <div class="inbox-read">${sel ? `<div class="row between mb12"><div><h3 style="font-size:16px">${esc(sel.subject)}</h3><div class="small muted mt8">From ${esc(subName(sel.subId))} · ${U.fmtLong(sel.date)} · ${esc(sel.type)}</div></div><div class="btn-group"><a class="btn btn-sm" href="#/subcontractors/${sel.subId}">Open subcontractor</a><button class="btn btn-sm" data-action="draftEmail" data-id="${sel.subId}">Reply with AI draft</button></div></div><div class="email-preview">${esc(sel.body)}</div>` : ''}</div>
  </div></div>`;
}

function commsReminders(queue, escalated) {
  return `<div class="row between mb12"><p class="muted" style="margin:0">Requests past their response deadline. Reminders are generated automatically; after ${plural(S.settings.escalateAfter, 'reminder')} the request is escalated to the logistics manager.</p>${queue.length ? `<button class="btn btn-primary" data-action="processQueue">Process queue (${queue.length})</button>` : ''}</div>
  <div class="grid g2">
    <div class="card"><div class="card-head"><h3>Automated reminder queue</h3></div><div class="card-body flush">
      ${queue.map(({ e, escalate, overdueDays }) => `<div class="alert ${escalate ? 'red' : 'amber'}"><div class="alert-ic">${escalate ? '!' : '↻'}</div><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(subName(e.subId))}</div><div class="alert-meta">${esc(e.subject)}<br>Overdue ${plural(overdueDays, 'day')} · ${plural(e.reminders, 'reminder')} sent</div></div>${escalate ? `<button class="btn btn-sm btn-primary" data-action="escalate" data-id="${e.id}">Escalate</button>` : `<button class="btn btn-sm" data-action="sendReminder" data-id="${e.id}">Send reminder</button>`}</div>`).join('') || '<div class="empty">No reminders due. Use “Advance demo clock” to see the reminder workflow.</div>'}
    </div></div>
    <div class="card"><div class="card-head"><h3>Escalated to logistics manager</h3></div><div class="card-body flush">
      ${escalated.map(e => `<div class="alert red"><div class="alert-ic">!</div><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(subName(e.subId))}</div><div class="alert-meta">${esc(e.subject)} · ${plural(e.reminders, 'reminder')} without response · call ${esc((sub(e.subId) || {}).contact)} on ${esc((sub(e.subId) || {}).phone)}</div></div><button class="btn btn-sm" data-action="simulateReply" data-id="${e.id}">Mark resolved</button></div>`).join('') || '<div class="empty">Nothing escalated.</div>'}
    </div></div>
  </div>`;
}

function commsHistory() {
  const list = S.comms.slice().sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Subcontractor</th><th>Direction</th><th>Channel</th><th>Summary</th></tr></thead><tbody>
  ${list.map(c => `<tr><td class="nowrap">${U.fmt(c.date)}</td><td><a href="#/subcontractors/${c.subId}">${esc(subName(c.subId))}</a></td><td>${c.dir === 'out' ? pill('Low', 'Outbound') : c.dir === 'in' ? pill('Confirmed', 'Inbound') : pill('Pending', 'Note')}</td><td>${esc(c.channel)}</td><td>${esc(c.subject)}</td></tr>`).join('')}
  </tbody></table></div></div>`;
}

function commsConfig() {
  const st = S.settings;
  return `<div class="card" style="max-width:720px"><div class="card-head"><h3>Reminder & deadline configuration</h3></div><form class="card-body" data-submit="settings"><div class="form-grid">
    <div class="field"><label>Response deadline (days after sending)</label><input type="number" min="1" max="14" name="responseDays" value="${st.responseDays}"></div>
    <div class="field"><label>Reminder interval (days)</label><input type="number" min="1" max="7" name="reminderIntervalDays" value="${st.reminderIntervalDays}"></div>
    <div class="field"><label>Escalate after (reminders)</label><input type="number" min="1" max="5" name="escalateAfter" value="${st.escalateAfter}"></div>
    <div class="field"><label>Delivery booking deadline (hours)</label><input type="number" min="12" max="168" name="bookingDeadlineHours" value="${st.bookingDeadlineHours}"></div>
    <div class="field"><label>Access approval lead time (days)</label><input type="number" min="1" max="21" name="accessLeadDays" value="${st.accessLeadDays}"><div class="hint">Operatives without approval this close to their start are flagged red.</div></div>
    <div class="field"><label>Induction lead time (days)</label><input type="number" min="0" max="14" name="inductionLeadDays" value="${st.inductionLeadDays}"></div>
    <label class="chk-line full"><input type="checkbox" name="autoReminders" ${st.autoReminders ? 'checked' : ''}> Send reminders automatically when the demo clock advances (escalations always need a manager)</label>
  </div><div class="mt16"><button class="btn btn-primary">Save settings</button></div></form></div>`;
}

/* =================== SUBCONTRACTOR PORTAL =================== */
function viewPortal(id, params) {
  if (!id) {
    return `${pageHead('Self-service', 'Subcontractor Portal', 'Each subcontractor receives a unique link in their logistics request email. Choose a subcontractor to simulate opening their link.')}
    <div class="notice"><span class="ni">🔗</span><div>In a live system the link would carry a secure, expiring token. Here it is simulated – submissions update the main logistics dashboard immediately.</div></div>
    <div class="grid g3">${S.subcontractors.map(s => { const a = nextActivity(s.id); const r = subReadiness(s); return `<a class="card" href="#/portal/${s.id}" style="color:inherit;text-decoration:none"><div class="card-body"><div class="row between"><b>${esc(s.name)}</b>${pill(r.status)}</div><div class="small muted mt8">${esc(s.trade)}${a ? ` · ${esc(a.name)} from ${U.fmt(a.start)}` : ''}</div><div class="small mt8" style="color:var(--red);font-weight:600">Open portal as ${esc(s.contact)} →</div></div></a>`; }).join('')}</div>`;
  }
  const s = sub(id);
  if (!s) return '<div class="empty">Invalid portal link.</div>';
  if (params.done) return portalReceipt(s, params.done);
  const t = today();
  const acts = activitiesOf(id).filter(a => a.end >= t);
  const ppl = personnelOf(id);
  const w = (p = {}) => `<tr><td><input name="w_name" value="${esc(p.name || '')}" placeholder="Full name"></td><td><input name="w_trade" value="${esc(p.trade || '')}" placeholder="Role / trade"></td><td><input type="date" name="w_first" value="${p.firstDay || (acts[0] ? acts[0].start : t)}"></td><td><select name="w_cscs">${opts(CSCS, p.cscs || 'Valid')}</select></td><td style="text-align:center"><input type="checkbox" name="w_id" value="1"></td><td style="text-align:center"><input type="checkbox" name="w_ind" value="1" checked></td><td><button type="button" class="btn btn-xs" data-action="removeRow">✕</button></td></tr>`;
  const dl = () => `<tr><td><input type="date" name="d_date" value="${acts[0] ? acts[0].start : t}"></td><td><input type="time" name="d_time" value="09:00"></td><td><input name="d_supplier" placeholder="Supplier"></td><td><input name="d_materials" placeholder="Materials"></td><td><select name="d_vehicle">${opts(VEHICLES, 'Rigid 7.5t')}</select></td><td><input name="d_reg" placeholder="Reg / TBC"></td><td><select name="d_unload">${opts(UNLOADING, 'Manual')}</select></td><td><button type="button" class="btn btn-xs" data-action="removeRow">✕</button></td></tr>`;
  return `<div class="portal-top"><div class="brand-mark">R</div><div><div style="font-weight:800">Reds10 Subcontractor Portal</div><div class="small" style="color:#B9C0C9">HMS Collingwood Accommodation Project · concept prototype · simulated</div></div><span class="spacer"></span><a class="btn btn-ghost-dark btn-sm" href="#/portal">Switch subcontractor</a><a class="btn btn-ghost-dark btn-sm" href="#/dashboard">← Back to logistics system</a></div>
  <div class="portal-hero"><div class="eyebrow">Secure link · ${esc(params.token || 'DEMO-' + id)}</div><h1 style="font-size:22px">Welcome, ${esc(s.contact)} – ${esc(s.name)}</h1><p class="muted" style="margin:6px 0 0">${esc(S.settings.managerName)} (Logistics Manager) has asked you to confirm workforce, access and delivery details for your upcoming works. This takes about five minutes.</p></div>
  <form data-submit="portal" data-id="${id}">
    <div class="card p-section"><div class="card-head"><span class="num">1</span><h3>Confirm upcoming works</h3></div><div class="card-body">
      ${acts.map(a => `<fieldset class="mb12"><legend>${esc(a.name)}</legend><div class="small muted mb8">${esc(a.area)} · programme ${U.fmt(a.start)} – ${U.fmt(a.end)}</div>
        <div class="row"><label class="chk-line"><input type="radio" name="act_${a.id}" value="confirm" checked> Confirm programme dates</label><label class="chk-line"><input type="radio" name="act_${a.id}" value="change"> Propose a different start</label><input type="date" name="actdate_${a.id}" value="${a.start}" style="border:1px solid #D5D9DF;border-radius:6px;padding:5px"></div></fieldset>`).join('') || '<div class="muted">No upcoming works on the programme.</div>'}
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">2</span><h3>Anticipated workforce</h3></div><div class="card-body">
      <div class="field" style="max-width:260px"><label>Total operatives attending</label><input type="number" min="0" name="operatives" value="${s.operatives}"></div>
      ${ppl.length ? `<p class="small muted mt12">Already registered: ${ppl.map(p => `${esc(p.name)} (${esc(p.access.toLowerCase())})`).join(', ')}.</p>` : ''}
      <p class="small strong mt12">Add operatives not yet registered</p>
      <div class="table-wrap"><table class="rows-table"><thead><tr><th>Name</th><th>Role</th><th>First day</th><th>CSCS</th><th>ID submitted to guardroom</th><th>Needs induction</th><th></th></tr></thead><tbody id="worker-rows">${ppl.length ? w() : w() + w()}</tbody></table></div>
      <button type="button" class="btn btn-sm mt8" data-action="addRow" data-target="worker-rows" data-kind="w">+ Add operative</button>
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">3</span><h3>Personnel access arrangements</h3></div><div class="card-body">
      <div class="notice warn" style="margin-bottom:12px"><span class="ni">🛡</span><div><b>Do not upload identification documents here.</b> Each operative must submit identification through the <b>approved guardroom submission process</b> as instructed by the Reds10 site team. This portal only records whether submission has been made. Allow at least ${plural(S.settings.accessLeadDays, 'working day')} for approval before the operative's first day.</div></div>
      <label class="chk-line"><input type="checkbox" name="accessConfirm" value="1"> I confirm that all operatives listed have submitted, or will submit, identification through the approved guardroom process before attending site.</label>
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">4</span><h3>Site induction request</h3></div><div class="card-body"><div class="form-grid">
      <div class="field"><label>Operatives requiring induction</label><input type="number" min="0" name="indCount" value="0"></div>
      <div class="field"><label>Preferred induction date</label><input type="date" name="indDate" value="${acts[0] ? U.add(acts[0].start, -1) : t}"></div>
    </div></div></div>

    <div class="card p-section"><div class="card-head"><span class="num">5</span><h3>Delivery booking requests & vehicle information</h3></div><div class="card-body">
      <div class="table-wrap"><table class="rows-table"><thead><tr><th>Date</th><th>Time</th><th>Supplier</th><th>Materials</th><th>Vehicle</th><th>Registration</th><th>Unloading</th><th></th></tr></thead><tbody id="del-rows">${dl()}</tbody></table></div>
      <button type="button" class="btn btn-sm mt8" data-action="addRow" data-target="del-rows" data-kind="d">+ Add delivery</button>
      <p class="tiny muted mt8">Leave supplier blank to skip. Bookings must be made ≥ ${S.settings.bookingDeadlineHours}h in advance. Articulated vehicles require an escort.</p>
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">6</span><h3>Unloading equipment & personnel</h3></div><div class="card-body">
      <label class="chk-line mb8"><input type="checkbox" name="unloadOwn" value="1"> We will provide trained personnel to unload our deliveries</label>
      <label class="chk-line"><input type="checkbox" name="unloadReq" value="1"> We request Reds10 plant (forklift / telehandler) and a banksman</label>
      <div class="field mt12"><label>Name of person responsible for unloading</label><input name="unloadBy" placeholder="e.g. site supervisor"></div>
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">7</span><h3>Additional logistical information</h3></div><div class="card-body"><div class="form-grid">
      <div class="field full"><label>Notes (storage, hoist, permits, parking, etc.)</label><textarea name="notes" placeholder="Anything the logistics team should know"></textarea></div>
      <div class="field"><label>Submitted by</label><input name="by" value="${esc(s.contact)}" required></div>
      <div class="field"><label>Role</label><input name="role" value="Contracts / site manager"></div>
    </div></div></div>
    <div class="row between"><span class="small muted">Simulated submission – updates the demo dashboard only.</span><button class="btn btn-primary" style="padding:11px 22px">Submit to Reds10 logistics</button></div>
  </form>
  <template id="tpl-w">${w()}</template><template id="tpl-d">${dl()}</template>`;
}

function portalReceipt(s, ref) {
  const sum = (S._lastPortal && S._lastPortal.ref === ref) ? S._lastPortal : null;
  return `<div class="portal-top"><div class="brand-mark">R</div><div><div style="font-weight:800">Reds10 Subcontractor Portal</div><div class="small" style="color:#B9C0C9">Concept prototype · simulated</div></div><span class="spacer"></span><a class="btn btn-ghost-dark btn-sm" href="#/dashboard">← Back to logistics system</a></div>
  <div class="card"><div class="receipt"><div class="tick">✓</div><h1 style="font-size:22px">Thank you – submission received</h1><p class="muted">Reference <b>${esc(ref)}</b> · ${esc(s.name)} · ${U.fmtLong(today())}</p>
  ${sum ? `<div style="max-width:520px;margin:18px auto;text-align:left"><b>What happened next (simulated):</b><ul class="list-plain mt8">${sum.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}
  <div class="notice" style="max-width:560px;margin:16px auto;text-align:left"><span class="ni">🛡</span><div>Reminder: identification must be submitted through the approved guardroom process. Site access is only granted once formally approved – this confirmation is not an access approval.</div></div>
  <div class="btn-group mt16"><a class="btn btn-primary" href="#/dashboard">View updated logistics dashboard</a><a class="btn" href="#/subcontractors/${s.id}">View subcontractor record</a><a class="btn" href="#/portal/${s.id}">Submit another update</a></div></div></div>`;
}

/* =================== REPORTS =================== */
function viewReports() {
  const cur = currentWeekStats();
  const all = S.weeks.concat([cur]);
  const labels = all.map((w, i) => i === all.length - 1 ? 'This wk (live)' : 'w/c ' + U.short(w.week));
  const prev = S.weeks[S.weeks.length - 1];
  const delta = (a, b, good = 'up', unit = '') => { const d = a - b; if (!d) return '<span class="delta muted">no change</span>'; const up = d > 0; const ok = (up && good === 'up') || (!up && good === 'down'); return `<span class="delta ${ok ? 'up' : 'down'}">${up ? '▲' : '▼'} ${Math.abs(d)}${unit} vs last week</span>`; };
  const comp = compliance();
  const totalSaved = S.weeks.slice(0, 3).reduce((s, w) => s + w.cost, 0) / 3 * 8 - all.reduce((s, w) => s + w.cost, 0);
  const respBySub = S.subcontractors.map(s => ({ label: s.name, value: S.emails.filter(e => e.subId === s.id && ['Sent', 'Escalated'].includes(e.status)).length })).filter(x => x.value);
  return `${pageHead('Insight', 'Performance Reporting', 'Eight weeks of history (fictional) plus live figures for the current week, which improve as outstanding actions are closed.', `<button class="btn" data-action="exportCsv">Export CSV</button><button class="btn" data-action="downloadReport">⤓ Download report</button><button class="btn btn-primary" data-action="weeklyReport">🖶 Print weekly report</button>`)}
  <div class="grid g4 mb16">
    <div class="card"><div class="card-body"><div class="small muted strong">Personnel approved before start</div><div class="big-metric">${cur.approved}%</div>${delta(cur.approved, prev.approved, 'up', ' pts')}</div></div>
    <div class="card"><div class="card-body"><div class="small muted strong">Deliveries booked in advance</div><div class="big-metric">${cur.booked}%</div>${delta(cur.booked, prev.booked, 'up', ' pts')}</div></div>
    <div class="card"><div class="card-body"><div class="small muted strong">Lost labour hours (this week)</div><div class="big-metric">${cur.lostHours}</div>${delta(cur.lostHours, prev.lostHours, 'down', 'h')}</div></div>
    <div class="card"><div class="card-body"><div class="small muted strong">Est. avoidable cost saved (8 wks)</div><div class="big-metric" style="color:var(--green)">${money(Math.max(0, totalSaved))}</div><span class="delta muted">vs pre-system baseline (simulated)</span></div></div>
  </div>
  <div class="grid g2 mb16">
    <div class="card"><div class="card-head"><h3>Weekly site readiness</h3></div><div class="card-body">${Charts.line(labels, [{ name: 'Readiness', color: C.red, values: all.map(w => w.readiness), area: true }], { max: 100, unit: '%', marker: 3.5, markerLabel: 'System go-live' })}</div></div>
    <div class="card"><div class="card-head"><h3>Approval & booking performance</h3><div class="legend"><span><i style="background:${C.green}"></i>Personnel approved before start</span><span><i style="background:${C.blue}"></i>Deliveries booked in advance</span></div></div><div class="card-body">${Charts.line(labels, [{ name: 'Personnel approved', color: C.green, values: all.map(w => w.approved) }, { name: 'Deliveries booked', color: C.blue, values: all.map(w => w.booked), dash: true }], { max: 100, min: 40, unit: '%' })}</div></div>
    <div class="card"><div class="card-head"><h3>Failed deliveries</h3></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: labels[i].replace('w/c ', ''), value: w.failed, color: i === all.length - 1 ? C.red : C.char })), { h: 180 })}</div></div>
    <div class="card"><div class="card-head"><h3>Personnel access failures</h3></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: labels[i].replace('w/c ', ''), value: w.accessFail, color: i === all.length - 1 ? C.red : C.char })), { h: 180 })}</div></div>
    <div class="card"><div class="card-head"><h3>Lost labour hours</h3></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: labels[i].replace('w/c ', ''), value: w.lostHours, color: i === all.length - 1 ? C.red : C.amber })), { h: 180, unit: 'h' })}</div></div>
    <div class="card"><div class="card-head"><h3>Estimated avoidable logistical costs</h3><span class="sub">Lost labour × £${S.settings.labourRate}/h + failed deliveries × £${S.settings.failedDeliveryCost}</span></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: labels[i].replace('w/c ', ''), value: w.cost, display: '£' + (w.cost / 1000).toFixed(1) + 'k', color: i === all.length - 1 ? C.red : '#8A2433' })), { h: 180, money: true })}</div></div>
    <div class="card"><div class="card-head"><h3>Outstanding subcontractor responses</h3><span class="sub">${cur.responses} open now</span></div><div class="card-body">${Charts.line(labels, [{ name: 'Outstanding', color: C.amber, values: all.map(w => w.responses), area: true }], { max: 12 })}${respBySub.length ? `<div class="mt12">${Charts.hbars(respBySub, { max: Math.max(...respBySub.map(x => x.value)) })}</div>` : ''}</div></div>
    <div class="card"><div class="card-head"><h3>Subcontractor compliance rates</h3><span class="sub">Access 35% · bookings 25% · responses 20% · workforce 20%</span></div><div class="card-body">${Charts.hbars(comp.map(c => ({ label: c.s.name, value: c.score })), { max: 100, unit: '%', rag: true })}</div></div>
  </div>
  <div class="card"><div class="card-head"><h3>Compliance breakdown</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Subcontractor</th><th>Access approved</th><th>Deliveries booked</th><th>Responses</th><th>Workforce named</th><th>Score</th></tr></thead><tbody>
    ${comp.map(c => `<tr><td><a href="#/subcontractors/${c.s.id}">${esc(c.s.name)}</a></td><td>${c.pAcc}%</td><td>${c.pDel}%</td><td>${c.pResp}%</td><td>${c.pWf}%</td><td>${pill(c.score >= 85 ? 'Approved' : c.score >= 65 ? 'Pending' : 'Rejected', c.score + '%')}</td></tr>`).join('')}
  </tbody></table></div></div>`;
}

function weeklyReportHTML() {
  const t = today(), m = metrics(), r = readiness(), cur = currentWeekStats(), iss = issues();
  const dels = S.deliveries.filter(d => d.date >= t && d.date <= horizon(WEEK) && d.status !== 'Cancelled').sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const starts = S.activities.filter(a => a.start >= t && a.start <= horizon(14)).sort((a, b) => a.start.localeCompare(b.start));
  const ppl = S.personnel.filter(personnelAtRisk);
  return `<div class="report">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #D6102D;padding-bottom:10px">
      <div><div style="color:#D6102D;font-weight:800;font-size:12px;letter-spacing:.08em">REDS10 LOGISTICS INTELLIGENCE · CONCEPT PROTOTYPE</div><h1>Weekly Logistics Report</h1><div>HMS Collingwood Accommodation Project (fictional) · Week commencing ${U.fmtLong(U.mondayOf(t))}</div></div>
      <div style="text-align:right;font-size:12px">Prepared ${U.fmtLong(t)}<br>for Site & Project Managers<br>by ${esc(S.settings.managerName)}</div>
    </div>
    <p style="font-size:11px;color:#8E1414;background:#FDECEC;padding:6px 8px;border-radius:4px">SIMULATED DATA – unofficial demonstration. Supports, and does not replace, authorised MOD access approval procedures.</p>
    <h2>Summary</h2>
    <div class="rk"><div>Site readiness<b>${r.score}%</b></div><div>Operatives expected (7 days)<b>${m.expected}</b></div><div>Access confirmed<b>${m.approved.length}</b></div><div>Awaiting approval / not named<b>${m.awaiting.length + m.missingWorkforce}</b></div>
    <div>Deliveries (7 days)<b>${m.weekDel.length}</b></div><div>Confirmed deliveries<b>${m.confirmedDel.length}</b></div><div>Outstanding bookings<b>${m.outstandingDel.length}</b></div><div>Activities at delay risk<b>${m.delays.length}</b></div></div>
    <h2>Performance</h2>
    <table><tr><th>Personnel approved before start</th><th>Deliveries booked in advance</th><th>Failed deliveries</th><th>Access failures</th><th>Lost labour hours</th><th>Est. avoidable cost</th></tr>
    <tr><td>${cur.approved}%</td><td>${cur.booked}%</td><td>${cur.failed}</td><td>${cur.accessFail}</td><td>${cur.lostHours}</td><td>${money(cur.cost)}</td></tr></table>
    <h2>Priority actions (${iss.length})</h2>
    <table><tr><th>Priority</th><th>Category</th><th>Issue</th><th>Due</th></tr>${iss.slice(0, 15).map(i => `<tr><td>${i.sev === 'red' ? 'HIGH' : 'Medium'}</td><td>${i.cat}</td><td>${i.title.replace(/<[^>]+>/g, '')}</td><td>${U.fmt(i.due)}</td></tr>`).join('')}</table>
    <h2>Subcontractor starts – next 14 days</h2>
    <table><tr><th>Start</th><th>Subcontractor</th><th>Activity</th><th>Operatives named</th><th>Readiness</th></tr>${starts.map(a => { const s = sub(a.subId), rr = s ? subReadiness(s) : { registered: 0 }; return `<tr><td>${U.fmt(a.start)}</td><td>${esc(subName(a.subId))}</td><td>${esc(a.name)}</td><td>${rr.registered}/${s ? s.operatives : 0}</td><td>${{ green: 'Ready', amber: 'At risk', red: 'Delay risk', grey: 'Complete' }[activityRAG(a)]}</td></tr>`; }).join('')}</table>
    <h2>Deliveries – next 7 days</h2>
    <table><tr><th>Date</th><th>Time</th><th>Delivery</th><th>Vehicle</th><th>Guardroom</th><th>Status</th><th>Issues</th></tr>${dels.map(d => `<tr><td>${U.fmt(d.date)}</td><td>${d.time}</td><td>${esc(d.label)} – ${esc(subName(d.subId))}</td><td>${esc(d.vehicle)}</td><td>${d.guardroom}</td><td>${d.status}</td><td>${deliveryFlags(d).map(f => esc(f.text)).join('; ')}</td></tr>`).join('')}</table>
    <h2>Operatives without confirmed access (next 7 days)</h2>
    <table><tr><th>Name</th><th>Subcontractor</th><th>First day</th><th>Access</th><th>Induction</th></tr>${ppl.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(subName(p.subId))}</td><td>${U.fmt(p.firstDay)}</td><td>${p.access}</td><td>${p.induction}</td></tr>`).join('') || '<tr><td colspan="5">None</td></tr>'}</table>
    <p style="font-size:10.5px;color:#666;margin-top:18px">Generated by Reds10 Logistics Intelligence (unofficial concept prototype). All names, companies, dates and figures are fictional.</p>
  </div>`;
}

/* =================== SETTINGS =================== */
function viewSettings() {
  const st = S.settings;
  return `${pageHead('System', 'Settings', 'Configure deadlines, reminder rules and the demonstration environment.')}
  <div class="grid g2">
    <div class="card"><div class="card-head"><h3>Rules & deadlines</h3></div><form class="card-body" data-submit="settings"><div class="form-grid">
      <div class="field"><label>Logistics manager name</label><input name="managerName" value="${esc(st.managerName)}"></div>
      <div class="field"><label>Response deadline (days)</label><input type="number" min="1" max="14" name="responseDays" value="${st.responseDays}"></div>
      <div class="field"><label>Reminder interval (days)</label><input type="number" min="1" max="7" name="reminderIntervalDays" value="${st.reminderIntervalDays}"></div>
      <div class="field"><label>Escalate after (reminders)</label><input type="number" min="1" max="5" name="escalateAfter" value="${st.escalateAfter}"></div>
      <div class="field"><label>Delivery booking deadline (hours)</label><input type="number" min="12" max="168" name="bookingDeadlineHours" value="${st.bookingDeadlineHours}"></div>
      <div class="field"><label>Access approval lead time (days)</label><input type="number" min="1" max="21" name="accessLeadDays" value="${st.accessLeadDays}"></div>
      <div class="field"><label>Induction lead time (days)</label><input type="number" min="0" max="14" name="inductionLeadDays" value="${st.inductionLeadDays}"></div>
      <div class="field"><label>Labour rate for lost hours (£/h)</label><input type="number" min="0" name="labourRate" value="${st.labourRate}"></div>
      <div class="field"><label>Cost per failed delivery (£)</label><input type="number" min="0" name="failedDeliveryCost" value="${st.failedDeliveryCost}"></div>
      <label class="chk-line full"><input type="checkbox" name="autoReminders" ${st.autoReminders ? 'checked' : ''}> Send reminders automatically when the demo clock advances</label>
    </div><div class="mt16"><button class="btn btn-primary">Save settings</button></div></form></div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h3>Demonstration environment</h3></div><div class="card-body">
        <dl class="dl"><dt>Data seeded</dt><dd>${U.fmtLong(S.seededOn)}</dd><dt>Demo clock</dt><dd>${U.fmtLong(today())} ${S.clockOffset ? `(+${plural(S.clockOffset, 'day')})` : '(real date)'}</dd><dt>Storage</dt><dd>Browser local storage – changes persist on this device only</dd><dt>Emails</dt><dd>Simulated – never sent</dd></dl>
        <div class="btn-group mt16"><button class="btn" data-action="advanceClock">⏩ Advance clock +1 day</button><button class="btn" data-action="resetClock">Reset clock</button><button class="btn btn-primary" data-action="resetDemo">↺ Reset demonstration data</button></div>
        ${U.diff(S.seededOn, U.iso(new Date())) > 6 ? `<div class="notice warn mt16"><span class="ni">⚠</span><div>Demo data was seeded ${U.diff(S.seededOn, U.iso(new Date()))} days ago – reset it so the lookahead starts from today.</div></div>` : ''}
      </div></div>
      <div class="card"><div class="card-head"><h3>About this prototype</h3></div><div class="card-body small">
        <p style="margin-top:0"><b>Reds10 Logistics Intelligence</b> is an <b>unofficial concept prototype</b> created as an interview demonstration of how technology, AI and automation could improve construction site logistics. It is not affiliated with or endorsed by Reds10 or the Ministry of Defence.</p>
        <ul class="list-plain"><li>All people, contact details, vehicles, dates, figures and site arrangements are fictional. Company names are illustrative only – any resemblance to real organisations' data is unintended.</li><li>No real MOD information, identification documents or confidential programme data are used.</li><li>Security workflows are simulated and are designed to <b>support, not replace</b>, authorised MOD access approval procedures.</li><li>AI analysis and drafting are simulated by a deterministic rules engine running in the browser.</li></ul>
        <p class="muted" style="margin-bottom:0"><i>Core principle: the right people, materials and equipment in the right place, at the right time – safely, securely and without unnecessary cost.</i></p>
      </div></div>
    </div>
  </div>`;
}
