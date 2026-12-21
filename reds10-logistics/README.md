# Reds10 Logistics Intelligence – concept prototype

**Unofficial concept prototype**, built as an interview demonstration. It is not affiliated with or endorsed by Reds10 or the Ministry of Defence. All data is fictional and every security workflow is simulated. The system is designed to support, not replace, authorised MOD access approval procedures.

The app is a self-contained static web application: HTML, CSS and plain JavaScript, with no build step and no backend. Demonstration changes are saved in the browser's local storage.

## Simple version (start here)

`simple.html` is a single page with only what matters: **Booked in** and **Not booked in – chase**, for the next 7 days or the next 4 weeks. Each row has **Chase** (drafts a chase email to the subcontractor) and **✓ Booked** (record whether they confirmed by CC'd email or phone call). Open it straight in a browser.

`simple.html` is now **Site Ops** (Overview, Workforce, Deliveries & access, Delivery log and Automation) and is what's published at the public link. The **Automation** tab reads a simulated logistics mailbox of fictional emails, matches guardroom confirmations and CC'd bookings to the list, spots duplicates and missing details, suggests new bookings and drafts chase emails. Nothing is sent or changed until someone approves it in the Review queue, and every action is recorded in the Activity log. A later Microsoft Outlook connection would use Microsoft Graph (Mail.Read and Mail.Send on the shared logistics mailbox only) – it isn't connected in the prototype.

The fuller version (`index.html`) is kept below for reference.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
cd reds10-logistics
python3 -m http.server 8080   # then open http://localhost:8080
```

## Deploy to a public URL

Upload the `reds10-logistics/` folder to any static host, such as GitHub Pages, Netlify (drag and drop), Vercel, Cloudflare Pages or Azure Static Web Apps. No configuration is needed.

## What it does

The prototype focuses on one problem: making sure **every operative and every delivery vehicle is booked in with the guardroom before it arrives**, and that Reds10 can **prove** it.

- Subcontractors book their own people and vehicles with the guardroom through the approved process.
- **It is mandatory for them to CC Reds10** (`guardroom-cc@reds10-logistics.example` in the demo) on every booking email. If they book by phone, they call the logistics team instead.
- A booking only counts as **Confirmed** once Reds10 holds that proof: a CC'd booking email or a logged call. A booking someone says has been made, but with no CC or call, is shown as **Unverified** and is chased like a booking that has not been made.

| Area | Highlights |
|---|---|
| Dashboard | KPIs for operatives and vehicles that are confirmed, unverified or not booked; CC compliance; a "needs confirmation" list with countdowns to the booking deadline and one-click Chase or Record proof; tomorrow's gate list; CC compliance by subcontractor |
| Gate list | Pick any of the next 8 days to see every new operative and vehicle due at the gate, with its booking state and the proof held |
| Personnel / Deliveries | Booking registers showing the reported guardroom status, the proof held (CC'd email or call, with date and reference), deadline countdowns and a **Record proof** button. **No ID documents are stored.** |
| Confirmations | The CC inbox. CC'd booking emails are matched automatically to operatives and vehicles, and you can accept a match, match one manually or dismiss it. Also includes the call log, **Log a call**, and **Simulate incoming CC email** |
| Chasing | A chase list grouped by subcontractor, auto-drafted chase emails that separate NOT BOOKED from NO PROOF and restate the CC rule, simulated sending, reply tracking, reminders, and escalation to a phone call. The demo clock moves time forward. |
| Subcontractors | A booking contact for each subcontractor, operatives and vehicles with their proof, CC compliance, and the proof received |
| Lookahead programme | 4-week Gantt chart, CSV/Excel upload (PDF extraction is simulated) and **Check bookings**, which works out who needs booking in, what proof is missing and who to chase |
| Subcontractor portal | Subcontractors send operative names, deliveries and registrations, tick what they have booked and CC'd, and must accept the mandatory CC declaration. A ticked CC appears in the Reds10 CC inbox, ready to accept. |
| Reports | CC compliance trend, bookings proven before arrival, operatives and vehicles refused at the gate, lost hours and cost, per-subcontractor compliance and a weekly report |
| Settings | CC address, logistics phone, chase window, booking deadlines, reminder rules, demo clock and **Reset demonstration data** |

Dates are generated relative to the day the data is seeded, so the demo always looks current. Use **Reset demonstration data** to re-seed.

## Suggested demo script

1. **Dashboard:** point out the mandatory CC rule and the split between Confirmed, Unverified and Not booked. The Apteriors drylining operatives say they are booked, but nobody CC'd us.
2. **Confirmations:** accept Haven's CC'd email, which confirms two operatives. Then match the Northgate carpet delivery by hand, because its email quotes a registration we did not have.
3. **Chasing:** click **Draft all chases**, review one and send it (simulated), then use **Simulate reply**. The subcontractor's CC'd booking lands in the CC inbox, ready to accept.
4. Advance the demo clock to show reminders, then escalation to a phone call. Log the call as proof.
5. **Portal:** open Solent Floorcraft's link, add an operative ticked as booked and CC'd, then submit. The CC appears in the inbox.
6. **Gate list / Reports:** show tomorrow's gate list and the CC compliance trend.
