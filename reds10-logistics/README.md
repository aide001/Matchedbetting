# Reds10 Logistics Intelligence – concept prototype

**Unofficial concept prototype**, built as an interview demonstration. It is not affiliated with or endorsed by Reds10 or the Ministry of Defence. All data is fictional and every security workflow is simulated. The system is designed to support, not replace, authorised MOD access approval procedures.

The app is a self-contained static web application: HTML, CSS and plain JavaScript, with no build step and no backend. Demonstration changes are saved in the browser's local storage.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
cd reds10-logistics
python3 -m http.server 8080   # then open http://localhost:8080
```

## Deploy to a public URL

Upload the `reds10-logistics/` folder to any static host, such as GitHub Pages, Netlify (drag and drop), Vercel, Cloudflare Pages or Azure Static Web Apps. No configuration is needed.

## What's included

| Area | Highlights |
|---|---|
| Dashboard | 10 clickable KPIs that open the underlying records, priority alerts with one-click fixes, a site readiness score and a daily schedule for the next 7 days |
| Lookahead Programme | Interactive 4-week Gantt chart, CSV/Excel upload (PDF extraction is simulated), a sample CSV and **Analyse Programme** (simulated AI findings plus a proposed action list) |
| Subcontractors | Searchable register; add, edit and remove; detail page linking activities, personnel, deliveries, communications and actions |
| Personnel & Access | Access register with inline status changes, a next-7-days view, a daily arrival schedule and red highlighting of starters without approved access. **No ID documents are stored.** |
| Deliveries | Booking register, week board and issue detection (oversized vehicles, early arrival, unloading, plant clashes, storage capacity, gate-slot conflicts, guardroom booking deadlines). Internal approval is kept separate from the guardroom booking. |
| Site Logistics | Illustrative (fictional) site plan, laydown capacity, plant, banksmen, labour, skips, housekeeping, traffic, segregation and emergency access |
| AI Assistant | Simulated chat assistant, communication candidates and proactive insights |
| Communications | 8-step workflow: identify, retrieve contacts, draft, review, send (simulated), track, remind, escalate. Also an inbox, history and configurable deadlines. The **demo clock** shows reminders and escalations happening. |
| Subcontractor Portal | Separate portal reached through a link in the email. Subcontractors can confirm works, submit workforce, access, induction, delivery and unloading details, and a submission updates the dashboard. |
| Reports | 9 charts, a compliance table, a printable weekly report, an HTML download and a CSV export |
| Settings | Reminder and deadline rules, the demo clock and **Reset demonstration data** |

Dates are generated relative to the day the data is seeded, so the lookahead is always current. Use **Reset demonstration data** to re-seed.

## Suggested demo script

1. **Dashboard:** review the priority alerts (Apteriors access, flooring workforce, articulated furniture delivery, electrical inductions, skip exchange) and click a KPI.
2. **Lookahead Programme:** click **Analyse Programme**, then add the proposed actions and draft the emails.
3. **Communications:** review an AI-drafted email, then approve and send it (simulated). Advance the demo clock to show reminders and escalation.
4. **Portal:** open Solent Floorcraft's link, add the operatives and a delivery, then submit. Go back to the dashboard to see the changes.
5. **Reports:** print the weekly logistics report.
