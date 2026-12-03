/* Views part 2: confirmations (CC inbox & calls), chasing, portal, reports, settings. */
'use strict';

/* =================== CONFIRMATIONS =================== */
function matchLine(m) {
  const r = rec(m.kind, m.id);
  if (!r) return `<li class="muted">Record removed</li>`;
  const st = m.kind === 'person' ? pState(r) : dState(r);
  const when = m.kind === 'person' ? `first day ${U.fmt(r.firstDay)}` : `${U.fmt(r.date)} ${r.time}`;
  return `<li class="row" style="gap:8px;align-items:center;padding:4px 0">${m.kind === 'person' ? '👷' : '🚚'} <span style="flex:1"><b>${esc(itemName({ kind: m.kind, rec: r }))}</b> <span class="muted small">· ${when}</span></span>${statePill(st)}</li>`;
}

function viewConfirmations() {
  const pending = S.ccInbox.filter(c => !c.processed).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const done = S.ccInbox.filter(c => c.processed).sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
  const all = pending.concat(done);
  const sel = all.find(c => c.id === UI.ccSel) || pending.find(c => c.matches.length) || pending[0] || done[0];
  const calls = S.calls.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return `${pageHead('Guardroom bookings', 'Confirmations', 'The two kinds of proof Reds10 accepts that a booking has been made: the guardroom booking email with us in CC, or a logged phone call.', `<button class="btn" data-action="simulateCc">✉ Simulate incoming CC email</button><button class="btn btn-primary" data-action="recordProof" data-id="" data-extra="call">☎ Log a call</button>`)}
  ${ccRuleBanner()}
  <div class="grid g-main mb16">
    <div class="card">
      <div class="card-head"><h3>CC inbox</h3><span class="sub">${esc(S.settings.ccAddress)}</span><span class="spacer"></span>${pending.length ? `<span class="pill amber nodot">${pending.length} to match</span>` : '<span class="pill green nodot">All matched</span>'}</div>
      <div class="inbox">
        <div class="inbox-list">${all.map(c => `<div class="inbox-item ${sel && c.id === sel.id ? 'active' : ''} ${c.processed ? '' : 'unread'}" data-action="openCc" data-id="${c.id}"><div class="ii-from"><span>${esc(c.fromName)}</span><span>${U.short(c.date)}</span></div><div class="ii-sub">${esc(c.subject)}</div><div class="mt8">${c.processed ? pill(c.result === 'Dismissed' ? 'Cancelled' : 'Matched', c.result || 'Matched') : c.matches.length ? pill('Medium', `Auto-matched ${c.matches.length}`) : pill('Unmatched')}</div></div>`).join('') || '<div class="empty">No CC emails yet.</div>'}</div>
        <div class="inbox-read">${sel ? ccReader(sel) : '<div class="empty">Select an email.</div>'}</div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>How proof works</h3></div>
      <div class="card-body small">
        <ol class="list-plain" style="padding-left:18px;list-style:decimal">
          <li class="mb8">The subcontractor (or their supplier) books operatives and vehicles with the guardroom through the approved process.</li>
          <li class="mb8">They <b>must CC ${esc(S.settings.ccAddress)}</b>. The CC lands here and is matched automatically against names, dates and registrations.</li>
          <li class="mb8">If they booked by phone, they <b>call ${esc(S.settings.logisticsPhone)}</b> and we log the call.</li>
          <li class="mb8">You accept the match – the operative or vehicle becomes <b>Confirmed</b>.</li>
          <li>Anything without a CC or call stays <b>Unverified / Not booked</b> and goes on the chase list.</li>
        </ol>
        <p class="muted mb8">Proof means Reds10 can see that a booking was made. Access is still decided by the guardroom.</p>
      </div>
    </div>
  </div>
  <div class="card"><div class="card-head"><h3>Call log</h3><span class="sub">Phone confirmations received</span><span class="spacer"></span><button class="btn btn-sm" data-action="recordProof" data-id="" data-extra="call">+ Log a call</button></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Subcontractor</th><th>Caller</th><th>Confirmed bookings</th><th>Reference / note</th></tr></thead><tbody>
    ${calls.map(c => `<tr><td class="nowrap">${U.fmt(c.date)}</td><td><a href="#/subcontractors/${c.subId}">${esc(subName(c.subId))}</a></td><td>${esc(c.caller || '—')}</td><td>${c.items.map(i => { const r = rec(i.kind, i.id); return r ? `<div class="small">${i.kind === 'person' ? '👷' : '🚚'} ${esc(itemName({ kind: i.kind, rec: r }))}</div>` : ''; }).join('')}</td><td class="small">${esc(c.ref || '')}${c.note ? `<div class="muted">${esc(c.note)}</div>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No calls logged.</td></tr>'}
    </tbody></table></div></div>`;
}

function ccReader(c) {
  const matches = c.matches.filter(m => rec(m.kind, m.id));
  const allOk = matches.length && matches.every(m => { const r = rec(m.kind, m.id); return (m.kind === 'person' ? pState(r) : dState(r)).key === 'confirmed'; });
  return `<div class="row between mb12" style="align-items:flex-start"><div style="min-width:0"><h3 style="font-size:16px">${esc(c.subject)}</h3><div class="small muted mt8">From ${esc(c.fromName)} &lt;${esc(c.from)}&gt; · ${U.fmtLong(c.date)} ${c.time || ''} · ${esc(subName(c.subId))}</div></div>${c.processed ? pill(c.result === 'Dismissed' ? 'Cancelled' : 'Matched', c.result || 'Matched') : ''}</div>
  <div class="email-preview">${esc(c.body)}</div>
  <div class="mt16"><div class="strong small mb8">${c.processed ? 'Linked bookings' : matches.length ? `Automatically matched to ${plural(matches.length, 'booking')}` : 'No automatic match'}</div>
    ${matches.length ? `<ul class="list-plain">${matches.map(matchLine).join('')}</ul>` : ''}
    ${!matches.length && c.hint ? `<div class="notice warn" style="margin:8px 0 0"><span class="ni">⚑</span><div>${esc(c.hint)}</div></div>` : ''}
  </div>
  ${c.processed ? '' : `<div class="btn-group mt16">${matches.length && !allOk ? `<button class="btn btn-primary" data-action="acceptCc" data-id="${c.id}">✓ Accept as proof (${matches.length})</button>` : ''}<button class="btn" data-action="matchCc" data-id="${c.id}">Match manually…</button><button class="btn" data-action="dismissCc" data-id="${c.id}">Dismiss</button></div>`}`;
}

/* =================== CHASING =================== */
function viewChasing(params) {
  if (params.tab) UI.chaseTab = params.tab;
  const tab = UI.chaseTab;
  const cl = chaseList();
  const drafts = S.emails.filter(e => ['Draft', 'Approved – not sent'].includes(e.status));
  const sent = S.emails.filter(e => ['Sent', 'Responded', 'Escalated'].includes(e.status));
  const awaiting = S.emails.filter(e => e.status === 'Sent');
  const queue = reminderQueue();
  const escd = S.emails.filter(e => e.status === 'Escalated');
  const unread = S.inbox.filter(i => !i.read).length;
  const cands = commsCandidates();
  const step = (n, label, c, tabTo, hot) => `<div class="flow-step ${hot && c ? 'hot' : ''}" data-action="chaseTab" data-tab="${tabTo}"><div class="n">${n}</div><div class="t">${label}</div><div class="c">${c}</div></div>`;
  return `${pageHead('Guardroom bookings', 'Chasing', `Automatic chasing for anything arriving in the next ${plural(S.settings.chaseDays, 'day')} without proof. Demonstration mode – <b>no emails are sent</b>.`,
    `<button class="btn" data-action="advanceClock">⏩ Advance demo clock +1 day</button><button class="btn btn-primary" data-action="draftAllChases">✉ Draft all chases</button>`)}
  <div class="card mb16"><div class="card-head"><h3>Chasing workflow</h3><span class="sub">Click a stage</span></div><div class="card-body"><div class="flow">
    ${step(1, 'Find arrivals without proof', cl.reduce((s, c) => s + c.items.length + (c.missing ? 1 : 0), 0), 'chase', true)}
    ${step(2, 'Group by subcontractor', cl.length, 'chase')}
    ${step(3, 'Draft chase email', drafts.length, 'drafts', true)}
    ${step(4, 'Review & send', drafts.filter(d => d.status === 'Draft').length, 'drafts', true)}
    ${step(5, 'Track replies', `${sent.filter(e => e.status === 'Responded').length}/${sent.length}`, 'sent')}
    ${step(6, 'CC / call clears item', S.ccInbox.filter(c => !c.processed).length, 'chase')}
    ${step(7, 'Reminders due', queue.filter(q => !q.escalate).length, 'reminders', true)}
    ${step(8, 'Escalate – phone them', escd.length + queue.filter(q => q.escalate).length, 'reminders', true)}
  </div></div></div>
  <div class="tabs">
    <button class="tab ${tab === 'chase' ? 'active' : ''}" data-action="chaseTab" data-tab="chase">Chase list <span class="cnt">${cl.length}</span></button>
    <button class="tab ${tab === 'drafts' ? 'active' : ''}" data-action="chaseTab" data-tab="drafts">Drafts & requests <span class="cnt">${drafts.length + cands.length}</span></button>
    <button class="tab ${tab === 'sent' ? 'active' : ''}" data-action="chaseTab" data-tab="sent">Sent & tracking <span class="cnt">${awaiting.length}</span></button>
    <button class="tab ${tab === 'reminders' ? 'active' : ''}" data-action="chaseTab" data-tab="reminders">Reminders & escalation <span class="cnt">${queue.length + escd.length}</span></button>
    <button class="tab ${tab === 'inbox' ? 'active' : ''}" data-action="chaseTab" data-tab="inbox">Replies <span class="cnt">${unread}</span></button>
    <button class="tab ${tab === 'history' ? 'active' : ''}" data-action="chaseTab" data-tab="history">History</button>
  </div>
  ${tab === 'chase' ? chaseTabView(cl) : tab === 'drafts' ? chaseDrafts(drafts, cands) : tab === 'sent' ? chaseSent(sent) : tab === 'reminders' ? chaseReminders(queue, escd) : tab === 'inbox' ? chaseInbox() : chaseHistory()}`;
}

function chaseTabView(cl) {
  if (!cl.length) return `<div class="card"><div class="empty">Nothing to chase – every operative and vehicle arriving in the next ${plural(S.settings.chaseDays, 'day')} has a proven booking.</div></div>`;
  return `<div class="grid g2">${cl.map(c => {
    const s = sub(c.subId);
    return `<div class="card"><div class="card-head"><h3><a href="#/subcontractors/${s.id}">${esc(s.name)}</a></h3><span class="sub">${esc(s.contact)} · ${esc(s.phone)}</span><span class="spacer"></span><span class="pill ${c.sev} nodot">${fmtLeft(c.minLeft)}</span></div>
    <div class="card-body flush">${c.items.map(x => `<div class="alert ${x.sev}" style="padding:9px 16px"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${x.kind === 'person' ? '👷' : '🚚'} ${esc(itemName(x))}</div><div class="alert-meta">${x.kind === 'person' ? 'First day' : 'Arriving'} ${U.fmt(x.date)}${x.kind === 'delivery' ? ' ' + x.time : ''}</div></div>${statePill(x.state)}</div>`).join('')}
    ${c.missing ? `<div class="alert red" style="padding:9px 16px"><div style="flex:1"><div class="alert-title" style="font-size:13px">👥 ${plural(c.missing, 'operative')} not yet named</div><div class="alert-meta">Names needed before they can be booked</div></div>${pill('Not booked', 'Names outstanding')}</div>` : ''}</div>
    <div class="card-body row between" style="border-top:1px solid var(--line)"><span class="small muted">${c.open ? `Chase ${c.open.status === 'Draft' ? 'drafted' : 'sent ' + U.fmt(c.open.sentAt)}${c.open.reminders ? ` · ${plural(c.open.reminders, 'reminder')}` : ''}` : 'Not chased yet'}</span>
      <div class="btn-group">${c.open ? `<button class="btn btn-sm" data-action="reviewEmail" data-id="${c.open.id}">View chase</button>` : `<button class="btn btn-sm btn-primary" data-action="draftChase" data-id="${s.id}">✉ Draft chase</button>`}<button class="btn btn-sm" data-action="recordProof" data-id="${s.id}">☎ Log call</button></div></div></div>`;
  }).join('')}</div>`;
}

function chaseDrafts(drafts, cands) {
  return `<div class="grid g2">
    <div class="card"><div class="card-head"><h3>Drafts awaiting review</h3></div><div class="card-body flush">
      ${drafts.map(e => `<div class="alert"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(subName(e.subId))} <span class="tag">${e.type === 'chase' ? 'Chase' : 'Booking request'}</span></div><div class="alert-meta">${esc(e.subject)}</div></div>${pill(e.status)}<div class="btn-group"><button class="btn btn-sm" data-action="reviewEmail" data-id="${e.id}">Review</button><button class="btn btn-sm btn-primary" data-action="sendEmail" data-id="${e.id}">Approve & send</button></div></div>`).join('') || '<div class="empty">No drafts. Draft chases from the chase list.</div>'}
    </div></div>
    <div class="card"><div class="card-head"><h3>Booking requests to send</h3><span class="sub">Upcoming works with no request yet</span><span class="spacer"></span>${cands.length ? `<button class="btn btn-sm" data-action="draftAll">Draft all (${cands.length})</button>` : ''}</div><div class="card-body flush">
      ${cands.map(a => { const s = sub(a.subId); return `<div class="alert"><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(s.name)} <span class="muted small">· ${esc(s.contact)}</span></div><div class="alert-meta">${esc(a.name)} · starts ${U.fmt(a.start)}</div></div><button class="btn btn-sm" data-action="draftEmail" data-id="${s.id}" data-extra="${a.id}">Draft request</button></div>`; }).join('') || '<div class="empty">Every subcontractor starting in the next 21 days has been sent a booking request.</div>'}
    </div></div>
  </div>`;
}

function chaseSent(sent) {
  const t = today();
  return `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Subcontractor</th><th>Type</th><th>Subject</th><th>Sent</th><th>Due</th><th>Reminders</th><th>Status</th><th></th></tr></thead><tbody>
  ${sent.sort((a, b) => b.sentAt.localeCompare(a.sentAt)).map(e => {
    const overdue = e.status === 'Sent' && e.dueAt < t;
    const st = e.status === 'Sent' ? (overdue ? 'Overdue' : 'Awaiting response') : e.status;
    return `<tr class="${overdue || e.status === 'Escalated' ? 'row-alert' : ''}"><td><a href="#/subcontractors/${e.subId}" class="t-main">${esc(subName(e.subId))}</a></td><td><span class="tag">${e.type === 'chase' ? 'Chase' : 'Request'}</span></td><td style="max-width:300px">${esc(e.subject)}</td><td class="nowrap">${U.fmt(e.sentAt)}</td><td class="nowrap">${U.fmt(e.dueAt)}</td><td>${e.reminders}</td><td>${pill(st)}${e.responseAt ? `<div class="t-sub">${U.fmt(e.responseAt)}</div>` : ''}</td>
    <td class="nowrap"><div class="btn-group"><button class="btn btn-xs" data-action="reviewEmail" data-id="${e.id}">View</button>${['Sent', 'Escalated'].includes(e.status) ? `<button class="btn btn-xs" data-action="simulateReply" data-id="${e.id}">Simulate reply</button>` : ''}</div></td></tr>`;
  }).join('') || '<tr><td colspan="8" class="empty">Nothing sent yet.</td></tr>'}
  </tbody></table></div></div>`;
}

function chaseReminders(queue, escalated) {
  return `<div class="row between mb12"><p class="muted" style="margin:0">Chases past their deadline. A reminder goes after ${plural(S.settings.reminderIntervalDays, 'day')}; after ${plural(S.settings.escalateAfter, 'reminder')} it is escalated – <b>pick up the phone</b>.</p>${queue.length ? `<button class="btn btn-primary" data-action="processQueue">Process queue (${queue.length})</button>` : ''}</div>
  <div class="grid g2">
    <div class="card"><div class="card-head"><h3>Reminder queue</h3></div><div class="card-body flush">
      ${queue.map(({ e, escalate, overdueDays }) => `<div class="alert ${escalate ? 'red' : 'amber'}"><div class="alert-ic">${escalate ? '!' : '↻'}</div><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(subName(e.subId))}</div><div class="alert-meta">${esc(e.subject)}<br>Overdue ${plural(overdueDays, 'day')} · ${plural(e.reminders, 'reminder')} sent</div></div>${escalate ? `<button class="btn btn-sm btn-primary" data-action="escalate" data-id="${e.id}">Escalate</button>` : `<button class="btn btn-sm" data-action="sendReminder" data-id="${e.id}">Send reminder</button>`}</div>`).join('') || '<div class="empty">No reminders due. Use “Advance demo clock” to see reminders and escalation.</div>'}
    </div></div>
    <div class="card"><div class="card-head"><h3>Escalated – call now</h3></div><div class="card-body flush">
      ${escalated.map(e => { const s = sub(e.subId) || {}; return `<div class="alert red"><div class="alert-ic">☎</div><div style="flex:1;min-width:0"><div class="alert-title" style="font-size:13px">${esc(s.name)} – ${esc(s.contact)} ${esc(s.phone)}</div><div class="alert-meta">${esc(e.subject)} · ${plural(e.reminders, 'reminder')} without reply</div></div><button class="btn btn-sm btn-primary" data-action="recordProof" data-id="${e.subId}" data-extra="call">Log call</button></div>`; }).join('') || '<div class="empty">Nothing escalated.</div>'}
    </div></div>
  </div>`;
}

function chaseInbox() {
  const items = S.inbox.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const sel = items.find(i => i.id === UI.inboxSel) || items[0];
  if (sel && !sel.read) { sel.read = true; saveState(); setTimeout(() => renderNav('chasing'), 0); }
  return `<div class="card"><div class="inbox">
    <div class="inbox-list">${items.map(i => `<div class="inbox-item ${sel && i.id === sel.id ? 'active' : ''} ${i.read ? '' : 'unread'}" data-action="openInbox" data-id="${i.id}"><div class="ii-from"><span>${esc(subName(i.subId))}</span><span>${U.short(i.date)}</span></div><div class="ii-sub">${esc(i.subject)}</div><div class="mt8">${pill(i.type === 'Portal submission' ? 'Confirmed' : 'Low', i.type)}</div></div>`).join('') || '<div class="empty">No replies.</div>'}</div>
    <div class="inbox-read">${sel ? `<div class="row between mb12"><div><h3 style="font-size:16px">${esc(sel.subject)}</h3><div class="small muted mt8">From ${esc(subName(sel.subId))} · ${U.fmtLong(sel.date)} · ${esc(sel.type)}</div></div><div class="btn-group"><a class="btn btn-sm" href="#/subcontractors/${sel.subId}">Open subcontractor</a></div></div><div class="email-preview">${esc(sel.body)}</div><p class="small muted mt12">A reply saying “booked” is <b>not</b> proof on its own – we need the CC’d guardroom booking email or a call.</p>` : ''}</div>
  </div></div>`;
}

function chaseHistory() {
  const list = S.comms.slice().sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Subcontractor</th><th>Direction</th><th>Channel</th><th>Summary</th></tr></thead><tbody>
  ${list.map(c => `<tr><td class="nowrap">${U.fmt(c.date)}</td><td><a href="#/subcontractors/${c.subId}">${esc(subName(c.subId))}</a></td><td>${c.dir === 'out' ? pill('Low', 'Outbound') : c.dir === 'in' ? pill('Confirmed', 'Inbound') : pill('Pending', 'Note')}</td><td>${esc(c.channel)}</td><td>${esc(c.subject)}</td></tr>`).join('')}
  </tbody></table></div></div>`;
}

/* =================== SUBCONTRACTOR PORTAL =================== */
function viewPortal(id, params) {
  if (!id) {
    return `${pageHead('Planning', 'Subcontractor portal', 'Each subcontractor gets a unique link in their booking request. They send operative names and delivery details, and confirm what they have booked with the guardroom. Choose one to open their link.')}
    <div class="notice"><span class="ni">🔗</span><div>In a live system the link would carry a secure, expiring token. Here it is simulated – submissions update the dashboard immediately.</div></div>
    <div class="grid g3">${S.subcontractors.map(s => { const a = nextActivity(s.id); const r = subReadiness(s); return `<a class="card" href="#/portal/${s.id}" style="color:inherit;text-decoration:none"><div class="card-body"><div class="row between"><b>${esc(s.name)}</b>${pill(r.status, statusLabel(r.status))}</div><div class="small muted mt8">${esc(s.trade)}${a ? ` · ${esc(a.name)} from ${U.fmt(a.start)}` : ''}</div><div class="small mt8" style="color:var(--red);font-weight:600">Open portal as ${esc(s.contact)} →</div></div></a>`; }).join('')}</div>`;
  }
  const s = sub(id);
  if (!s) return '<div class="empty">Invalid portal link.</div>';
  if (params.done) return portalReceipt(s, params.done);
  const t = today();
  const acts = activitiesOf(id).filter(a => a.end >= t);
  const ppl = personnelOf(id).filter(p => p.firstDay >= U.add(t, -7));
  const dls = deliveriesOf(id).filter(d => ACTIVE_D.includes(d.status) && d.date >= t);
  const r = subReadiness(s);
  const w = (p = {}) => `<tr><td><input name="w_name" value="${esc(p.name || '')}" placeholder="Full name"></td><td><input name="w_trade" value="${esc(p.trade || '')}" placeholder="Role / trade"></td><td><input type="date" name="w_first" value="${p.firstDay || (acts[0] ? acts[0].start : t)}"></td><td style="text-align:center"><input type="checkbox" name="w_booked" value="1"></td><td style="text-align:center"><input type="checkbox" name="w_cc" value="1"></td><td><button type="button" class="btn btn-xs" data-action="removeRow">✕</button></td></tr>`;
  const dl = () => `<tr><td><input type="date" name="d_date" value="${acts[0] ? acts[0].start : t}"></td><td><input type="time" name="d_time" value="09:00"></td><td><input name="d_supplier" placeholder="Supplier"></td><td><input name="d_materials" placeholder="Materials"></td><td><select name="d_vehicle">${opts(VEHICLES, 'Rigid 7.5t')}</select></td><td><input name="d_reg" placeholder="Registration"></td><td style="text-align:center"><input type="checkbox" name="d_booked" value="1"></td><td style="text-align:center"><input type="checkbox" name="d_cc" value="1"></td><td><button type="button" class="btn btn-xs" data-action="removeRow">✕</button></td></tr>`;
  return `<div class="portal-top"><div class="brand-mark">R</div><div><div style="font-weight:800">Reds10 Subcontractor Portal</div><div class="small" style="color:#B9C0C9">HMS Collingwood Accommodation Project · concept prototype · simulated</div></div><span class="spacer"></span><a class="btn btn-ghost-dark btn-sm" href="#/portal">Switch subcontractor</a><a class="btn btn-ghost-dark btn-sm" href="#/dashboard">← Back to logistics system</a></div>
  <div class="portal-hero"><div class="eyebrow">Secure link · ${esc(params.token || 'DEMO-' + id)}</div><h1 style="font-size:22px">Welcome, ${esc(s.contact)} – ${esc(s.name)}</h1><p class="muted" style="margin:6px 0 0">${esc(S.settings.managerName)} (Logistics Manager) needs to know who and what is coming to site, and that each one is <b>booked in with the guardroom</b>. This takes about five minutes.</p></div>
  <div class="notice dark cc-rule"><span class="ni">✉</span><div><b>Mandatory:</b> CC <b class="mono">${esc(S.settings.ccAddress)}</b> on every guardroom booking email you send – for operatives and vehicles. Booked by phone? Call ${esc(S.settings.logisticsPhone)}. Without a CC or call we treat the booking as <b>not made</b>, and the operative or vehicle may be turned away.</div></div>
  <form data-submit="portal" data-id="${id}">
    <div class="card p-section"><div class="card-head"><span class="num">1</span><h3>Confirm upcoming works</h3></div><div class="card-body">
      ${acts.map(a => `<fieldset class="mb12"><legend>${esc(a.name)}</legend><div class="small muted mb8">${esc(a.area)} · programme ${U.fmt(a.start)} – ${U.fmt(a.end)}</div>
        <div class="row"><label class="chk-line"><input type="radio" name="act_${a.id}" value="confirm" checked> Confirm programme dates</label><label class="chk-line"><input type="radio" name="act_${a.id}" value="change"> Propose a different start</label><input type="date" name="actdate_${a.id}" value="${a.start}" style="border:1px solid #D5D9DF;border-radius:6px;padding:5px"></div></fieldset>`).join('') || '<div class="muted">No upcoming works on the programme.</div>'}
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">2</span><h3>Operatives already registered</h3></div><div class="card-body">
      ${ppl.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Operative</th><th>First day</th><th>Our record</th><th>Booked with guardroom?</th><th>Reds10 CC’d?</th></tr></thead><tbody>
      ${ppl.map(p => { const st = pState(p), ok = st.key === 'confirmed'; return `<tr><td><b>${esc(p.name)}</b><div class="t-sub">${esc(p.trade)}</div></td><td class="nowrap">${U.fmt(p.firstDay)}</td><td>${statePill(st)}</td><td>${ok ? '✓' : `<input type="checkbox" name="exb_${p.id}" value="1" ${p.access === 'Booked' ? 'checked' : ''}>`}</td><td>${ok ? '✓' : `<input type="checkbox" name="exc_${p.id}" value="1">`}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="muted">No operatives registered yet.</div>'}
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">3</span><h3>Add operatives</h3>${r.missing ? `<span class="pill red nodot">${r.missing} names still needed</span>` : ''}</div><div class="card-body">
      <div class="field" style="max-width:260px"><label>Total operatives attending</label><input type="number" min="0" name="operatives" value="${s.operatives}"></div>
      <div class="table-wrap mt12"><table class="rows-table"><thead><tr><th>Name</th><th>Role</th><th>First day</th><th>Booked with guardroom</th><th>Reds10 CC’d</th><th></th></tr></thead><tbody id="worker-rows">${r.missing > 1 ? w() + w() : w()}</tbody></table></div>
      <button type="button" class="btn btn-sm mt8" data-action="addRow" data-target="worker-rows" data-kind="w">+ Add operative</button>
      <div class="notice warn mt12" style="margin-bottom:0"><span class="ni">🛡</span><div><b>Do not upload or send identification documents here.</b> Identification goes to the guardroom only, through the approved process. Book at least ${plural(S.settings.accessLeadDays, 'working day')} before the operative’s first day.</div></div>
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">4</span><h3>Deliveries</h3></div><div class="card-body">
      ${dls.length ? `<p class="small strong mb8">Deliveries already on our register</p><div class="table-wrap mb12"><table class="tbl"><thead><tr><th>Delivery</th><th>Arrival</th><th>Registration</th><th>Our record</th><th>Booked?</th><th>CC’d?</th></tr></thead><tbody>
      ${dls.map(d => { const st = dState(d), ok = st.key === 'confirmed'; return `<tr><td><b>${esc(d.label)}</b><div class="t-sub">${d.id} · ${esc(d.vehicle)}</div></td><td class="nowrap">${U.fmt(d.date)} ${d.time}</td><td><input name="exr_${d.id}" value="${esc(d.reg && d.reg !== 'TBC' ? d.reg : '')}" placeholder="TBC" style="width:110px"></td><td>${statePill(st)}</td><td>${ok ? '✓' : `<input type="checkbox" name="exdb_${d.id}" value="1" ${d.guardroom === 'Booked' ? 'checked' : ''}>`}</td><td>${ok ? '✓' : `<input type="checkbox" name="exdc_${d.id}" value="1">`}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
      <p class="small strong mb8">New deliveries</p>
      <div class="table-wrap"><table class="rows-table"><thead><tr><th>Date</th><th>Time</th><th>Supplier</th><th>Materials</th><th>Vehicle</th><th>Registration</th><th>Booked</th><th>CC’d</th><th></th></tr></thead><tbody id="del-rows">${dl()}</tbody></table></div>
      <button type="button" class="btn btn-sm mt8" data-action="addRow" data-target="del-rows" data-kind="d">+ Add delivery</button>
      <p class="tiny muted mt8">Leave supplier blank to skip. Vehicles must be booked with the guardroom at least ${S.settings.bookingDeadlineHours}h before arrival, with the registration.</p>
    </div></div>

    <div class="card p-section"><div class="card-head"><span class="num">5</span><h3>Declaration</h3></div><div class="card-body">
      <label class="chk-line mb8"><input type="checkbox" name="ccDeclare" value="1" required> I understand that Reds10 must be <b>CC’d on every guardroom booking email</b> (or phoned on ${esc(S.settings.logisticsPhone)} for bookings made by phone), and that bookings without this will be treated as not made.</label>
      <div class="form-grid mt12">
        <div class="field full"><label>Notes for the logistics team</label><textarea name="notes" placeholder="e.g. driver changes, revised times"></textarea></div>
        <div class="field"><label>Submitted by</label><input name="by" value="${esc(s.contact)}" required></div>
        <div class="field"><label>Role</label><input name="role" value="Contracts / site manager"></div>
      </div>
    </div></div>
    <div class="row between"><span class="small muted">Simulated submission – updates the demo dashboard only.</span><button class="btn btn-primary" style="padding:11px 22px">Submit to Reds10 logistics</button></div>
  </form>
  <template id="tpl-w">${w()}</template><template id="tpl-d">${dl()}</template>`;
}

function portalReceipt(s, ref) {
  const sum = (S._lastPortal && S._lastPortal.ref === ref) ? S._lastPortal : null;
  return `<div class="portal-top"><div class="brand-mark">R</div><div><div style="font-weight:800">Reds10 Subcontractor Portal</div><div class="small" style="color:#B9C0C9">Concept prototype · simulated</div></div><span class="spacer"></span><a class="btn btn-ghost-dark btn-sm" href="#/dashboard">← Back to logistics system</a></div>
  <div class="card"><div class="receipt"><div class="tick">✓</div><h1 style="font-size:22px">Thank you – submission received</h1><p class="muted">Reference <b>${esc(ref)}</b> · ${esc(s.name)} · ${U.fmtLong(today())}</p>
  ${sum ? `<div style="max-width:560px;margin:18px auto;text-align:left"><b>What happened next (simulated):</b><ul class="list-plain mt8">${sum.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}
  <div class="notice warn" style="max-width:580px;margin:16px auto;text-align:left"><span class="ni">✉</span><div>Ticking “booked” here is not proof. Bookings count once Reds10 receives the guardroom booking email with us in CC (${esc(S.settings.ccAddress)}) or a call on ${esc(S.settings.logisticsPhone)}.</div></div>
  <div class="btn-group mt16"><a class="btn btn-primary" href="#/confirmations">View confirmations inbox</a><a class="btn" href="#/dashboard">Dashboard</a><a class="btn" href="#/portal/${s.id}">Submit another update</a></div></div></div>`;
}

/* =================== REPORTS =================== */
function viewReports() {
  const cur = currentWeekStats();
  const all = S.weeks.concat([cur]);
  const labels = all.map((w, i) => i === all.length - 1 ? 'This wk (live)' : 'w/c ' + U.short(w.week));
  const prev = S.weeks[S.weeks.length - 1];
  const delta = (a, b, good = 'up', unit = '') => { const d = a - b; if (!d) return '<span class="delta muted">no change</span>'; const up = d > 0; const ok = (up && good === 'up') || (!up && good === 'down'); return `<span class="delta ${ok ? 'up' : 'down'}">${up ? '▲' : '▼'} ${Math.abs(d)}${unit} vs last week</span>`; };
  const comp = compliance();
  const short = labels.map(l => l.replace('w/c ', ''));
  return `${pageHead('Insight', 'Reports', 'Eight weeks of fictional history plus live figures for this week. The live week improves as you record proof.', `<button class="btn" data-action="exportCsv">Export CSV</button><button class="btn" data-action="downloadReport">⤓ Download report</button><button class="btn btn-primary" data-action="weeklyReport">Weekly report</button>`)}
  <div class="grid g4 mb16">
    <div class="card"><div class="card-body"><div class="small muted strong">Operatives confirmed before start</div><div class="big-metric">${cur.approved}%</div>${delta(cur.approved, prev.approved, 'up', ' pts')}</div></div>
    <div class="card"><div class="card-body"><div class="small muted strong">Deliveries with proven booking</div><div class="big-metric">${cur.booked}%</div>${delta(cur.booked, prev.booked, 'up', ' pts')}</div></div>
    <div class="card"><div class="card-body"><div class="small muted strong">CC compliance</div><div class="big-metric">${cur.cc}%</div>${delta(cur.cc, prev.cc, 'up', ' pts')}</div></div>
    <div class="card"><div class="card-body"><div class="small muted strong">Refused at gate (this week)</div><div class="big-metric">${cur.failed + cur.accessFail}</div>${delta(cur.failed + cur.accessFail, prev.failed + prev.accessFail, 'down')}</div></div>
  </div>
  <div class="grid g2 mb16">
    <div class="card"><div class="card-head"><h3>CC compliance trend</h3><span class="sub">Bookings where Reds10 was CC’d</span></div><div class="card-body">${Charts.line(labels, [{ name: 'CC compliance', color: C.red, values: all.map(w => w.cc || 0), area: true }], { max: 100, unit: '%', marker: 3.5, markerLabel: 'Mandatory CC introduced' })}</div></div>
    <div class="card"><div class="card-head"><h3>Bookings proven before arrival</h3><div class="legend"><span><i style="background:${C.green}"></i>Operatives</span><span><i style="background:${C.blue}"></i>Deliveries</span></div></div><div class="card-body">${Charts.line(labels, [{ name: 'Operatives', color: C.green, values: all.map(w => w.approved) }, { name: 'Deliveries', color: C.blue, values: all.map(w => w.booked), dash: true }], { max: 100, min: 40, unit: '%' })}</div></div>
    <div class="card"><div class="card-head"><h3>Vehicles turned away / failed</h3></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: short[i], value: w.failed, color: i === all.length - 1 ? C.red : C.char })), { h: 180 })}</div></div>
    <div class="card"><div class="card-head"><h3>Operatives refused at gate</h3></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: short[i], value: w.accessFail, color: i === all.length - 1 ? C.red : C.char })), { h: 180 })}</div></div>
    <div class="card"><div class="card-head"><h3>Lost labour hours</h3></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: short[i], value: w.lostHours, color: i === all.length - 1 ? C.red : C.amber })), { h: 180, unit: 'h' })}</div></div>
    <div class="card"><div class="card-head"><h3>Estimated avoidable cost</h3><span class="sub">Lost hours × £${S.settings.labourRate} + failed deliveries × £${S.settings.failedDeliveryCost}</span></div><div class="card-body">${Charts.bar(all.map((w, i) => ({ label: short[i], value: w.cost, display: '£' + (w.cost / 1000).toFixed(1) + 'k', color: i === all.length - 1 ? C.red : '#8A2433' })), { h: 180, money: true })}</div></div>
  </div>
  <div class="grid g2 mb16">
    <div class="card"><div class="card-head"><h3>Subcontractor booking compliance</h3><span class="sub">Operatives 35% · deliveries 25% · CC 25% · names 15%</span></div><div class="card-body">${Charts.hbars(comp.map(c => ({ label: c.s.name, value: c.score })), { max: 100, unit: '%', rag: true })}</div></div>
    <div class="card"><div class="card-head"><h3>Compliance breakdown</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Subcontractor</th><th>Operatives confirmed</th><th>Deliveries proven</th><th>CC’d</th><th>Names sent</th><th>Score</th></tr></thead><tbody>
      ${comp.map(c => `<tr><td><a href="#/subcontractors/${c.s.id}">${esc(c.s.name)}</a></td><td>${c.pAcc}%</td><td>${c.pDel}%</td><td>${c.pCc}%</td><td>${c.pWf}%</td><td>${pill(c.score >= 85 ? 'Approved' : c.score >= 65 ? 'Pending' : 'Rejected', c.score + '%')}</td></tr>`).join('')}
    </tbody></table></div></div>
  </div>`;
}

function weeklyReportHTML() {
  const t = today(), m = metrics(), r = readiness(), cur = currentWeekStats(), iss = issues();
  const nc = needsConfirmation(WEEK);
  const comp = compliance();
  return `<div class="report">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #D6102D;padding-bottom:10px;gap:12px;flex-wrap:wrap">
      <div><div style="color:#D6102D;font-weight:800;font-size:12px;letter-spacing:.08em">REDS10 LOGISTICS INTELLIGENCE · CONCEPT PROTOTYPE</div><h1>Weekly Guardroom Booking Report</h1><div>HMS Collingwood Accommodation Project (fictional) · Week commencing ${U.fmtLong(U.mondayOf(t))}</div></div>
      <div style="font-size:12px">Prepared ${U.fmtLong(t)}<br>by ${esc(S.settings.managerName)}</div>
    </div>
    <p style="font-size:11px;color:#8E1414;background:#FDECEC;padding:6px 8px;border-radius:4px">SIMULATED DATA – unofficial demonstration. Supports, and does not replace, authorised MOD access approval procedures.</p>
    <h2>Summary – next 7 days</h2>
    <div class="rk"><div>Arrivals with proven booking<b>${r.score}%</b></div><div>Operatives starting<b>${m.people.length + m.missingCount}</b></div><div>Operatives confirmed<b>${m.pConf.length}</b></div><div>Not booked / unverified / not named<b>${m.pNot.length} / ${m.pUnv.length} / ${m.missingCount}</b></div>
    <div>Delivery vehicles<b>${m.dels.length}</b></div><div>Vehicles confirmed<b>${m.dConf.length}</b></div><div>CC compliance<b>${m.cc == null ? '—' : m.cc + '%'}</b></div><div>Subcontractors being chased<b>${m.chase.length}</b></div></div>
    <h2>Not confirmed – could be refused at the gate (${nc.length})</h2>
    <table><tr><th>Arrival</th><th>Type</th><th>Operative / vehicle</th><th>Subcontractor</th><th>Status</th></tr>${nc.map(x => `<tr><td>${U.fmt(x.date)} ${x.time}</td><td>${x.kind === 'person' ? 'Operative' : 'Vehicle'}</td><td>${esc(itemName(x))}</td><td>${esc(subName(x.subId))}</td><td>${esc(x.state.label)}</td></tr>`).join('') || '<tr><td colspan="5">None – all proven</td></tr>'}</table>
    <h2>Performance</h2>
    <table><tr><th>Operatives confirmed before start</th><th>Deliveries proven</th><th>CC compliance</th><th>Vehicles failed</th><th>Operatives refused</th><th>Lost hours</th><th>Est. avoidable cost</th></tr>
    <tr><td>${cur.approved}%</td><td>${cur.booked}%</td><td>${cur.cc}%</td><td>${cur.failed}</td><td>${cur.accessFail}</td><td>${cur.lostHours}</td><td>${money(cur.cost)}</td></tr></table>
    <h2>Subcontractor compliance</h2>
    <table><tr><th>Subcontractor</th><th>Operatives</th><th>Deliveries</th><th>CC’d</th><th>Names</th><th>Score</th></tr>${comp.map(c => `<tr><td>${esc(c.s.name)}</td><td>${c.pAcc}%</td><td>${c.pDel}%</td><td>${c.pCc}%</td><td>${c.pWf}%</td><td>${c.score}%</td></tr>`).join('')}</table>
    <h2>Priority actions (${iss.length})</h2>
    <table><tr><th>Priority</th><th>Category</th><th>Issue</th><th>Due</th></tr>${iss.slice(0, 15).map(i => `<tr><td>${i.sev === 'red' ? 'HIGH' : 'Medium'}</td><td>${i.cat}</td><td>${i.title.replace(/<[^>]+>/g, '')}</td><td>${U.fmt(i.due)}</td></tr>`).join('')}</table>
    <p style="font-size:10.5px;color:#666;margin-top:18px">Generated by Reds10 Logistics Intelligence (unofficial concept prototype). All names, companies, dates and figures are fictional.</p>
  </div>`;
}

/* =================== SETTINGS =================== */
function viewSettings() {
  const st = S.settings;
  return `${pageHead('System', 'Settings', 'Booking rules, chasing and the demonstration environment.')}
  <div class="grid g2">
    <div class="card"><div class="card-head"><h3>Booking & chasing rules</h3></div><form class="card-body" data-submit="settings"><div class="form-grid">
      <div class="field full"><label>Mandatory CC address</label><input type="email" name="ccAddress" value="${esc(st.ccAddress)}"><div class="hint">Subcontractors must CC this address on every guardroom booking email.</div></div>
      <div class="field"><label>Logistics phone (for phone bookings)</label><input name="logisticsPhone" value="${esc(st.logisticsPhone)}"></div>
      <div class="field"><label>Logistics manager name</label><input name="managerName" value="${esc(st.managerName)}"></div>
      <div class="field"><label>Chase window (days ahead)</label><input type="number" min="1" max="21" name="chaseDays" value="${st.chaseDays}"><div class="hint">Unproven arrivals inside this window go on the chase list.</div></div>
      <div class="field"><label>Vehicle booking deadline (hours before)</label><input type="number" min="12" max="168" name="bookingDeadlineHours" value="${st.bookingDeadlineHours}"></div>
      <div class="field"><label>Operative booking lead time (days)</label><input type="number" min="1" max="21" name="accessLeadDays" value="${st.accessLeadDays}"></div>
      <div class="field"><label>Response deadline (days)</label><input type="number" min="1" max="14" name="responseDays" value="${st.responseDays}"></div>
      <div class="field"><label>Reminder interval (days)</label><input type="number" min="1" max="7" name="reminderIntervalDays" value="${st.reminderIntervalDays}"></div>
      <div class="field"><label>Escalate after (reminders)</label><input type="number" min="1" max="5" name="escalateAfter" value="${st.escalateAfter}"></div>
      <div class="field"><label>Labour rate for lost hours (£/h)</label><input type="number" min="0" name="labourRate" value="${st.labourRate}"></div>
      <div class="field"><label>Cost per failed delivery (£)</label><input type="number" min="0" name="failedDeliveryCost" value="${st.failedDeliveryCost}"></div>
      <label class="chk-line full"><input type="checkbox" name="autoReminders" ${st.autoReminders ? 'checked' : ''}> Send reminders automatically when the demo clock advances</label>
    </div><div class="mt16"><button class="btn btn-primary">Save settings</button></div></form></div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h3>Demonstration environment</h3></div><div class="card-body">
        <dl class="dl"><dt>Data seeded</dt><dd>${U.fmtLong(S.seededOn)}</dd><dt>Demo clock</dt><dd>${U.fmtLong(today())} ${S.clockOffset ? `(+${plural(S.clockOffset, 'day')})` : '(real date)'}</dd><dt>Storage</dt><dd>Browser local storage – changes persist on this device only</dd><dt>Emails</dt><dd>Simulated – never sent. The CC inbox is simulated.</dd></dl>
        <div class="btn-group mt16"><button class="btn" data-action="advanceClock">⏩ Advance clock +1 day</button><button class="btn" data-action="resetClock">Reset clock</button><button class="btn btn-primary" data-action="resetDemo">↺ Reset demonstration data</button></div>
        ${U.diff(S.seededOn, U.iso(new Date())) > 6 ? `<div class="notice warn mt16"><span class="ni">⚠</span><div>Demo data was seeded ${U.diff(S.seededOn, U.iso(new Date()))} days ago – reset it so the dates start from today.</div></div>` : ''}
      </div></div>
      <div class="card"><div class="card-head"><h3>About this prototype</h3></div><div class="card-body small">
        <p style="margin-top:0"><b>Reds10 Logistics Intelligence</b> is an <b>unofficial concept prototype</b> created as an interview demonstration. It is not affiliated with or endorsed by Reds10 or the Ministry of Defence.</p>
        <ul class="list-plain"><li>Focus: making sure every operative and delivery is booked in with the guardroom, and that Reds10 holds proof – a CC’d booking email or a logged call.</li><li>All people, companies, vehicles, dates and figures are fictional.</li><li>No real MOD information or identification documents are used or stored.</li><li>Workflows are simulated and <b>support, not replace</b>, authorised MOD access approval procedures.</li><li>“AI” matching and drafting are a deterministic rules engine running in the browser.</li></ul>
      </div></div>
    </div>
  </div>`;
}
