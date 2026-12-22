# Site Ops service – setup (about 5 minutes)

One free Google Apps Script on your own Google account runs two things for the site:

- **Accounts** – emails real 6-digit codes for registration and sign-in, stores accounts and
  optional passwords (as salted hashes only), and keeps people signed in. Emails come from
  that account's Gmail with the sender name "Site Ops". Only @reds10.com addresses are accepted,
  codes expire after 10 minutes, 5 wrong tries locks a code, and an address can get at most
  5 codes an hour. Codes are created and checked on the server and never sent to the browser.
- **Site register** – people scan the gate QR code to sign in and out (no account needed).
  Each visit is a row in a Google Sheet called "Site Ops – site register (prototype)" in your
  Drive, created automatically on first use. Only signed-in staff can read the register.
  It asks only for name, company, trade, arrival by car and safety briefing – no ID documents.

## First-time setup

1. Go to https://script.google.com and click **New project**. Name it "Site Ops".
2. Delete the sample code, paste in everything from `Code.gs`, and click **Save**.
3. In the function drop-down choose **authorize**, click **Run**, and allow the permissions
   (Google warns that the app is unverified – click *Go to Site Ops (unsafe)*).
   This lets the script send email as you and create the register sheet in your Drive.
4. Click **Deploy → New deployment**, choose type **Web app**, and set:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
6. Put that URL into `REG_API` in `index.html` (`const REG_API = '...';`).
   Until it is set, the page stays in demo mode and keeps everything in the browser.

## Updating an existing deployment (e.g. version 2 → 3 for the site register)

1. Replace all the code with the new `Code.gs` and click **Save**.
2. Choose **authorize** in the function drop-down and click **Run** again – version 3 needs
   a new permission (Google Sheets). The log shows the link to the new register sheet.
3. **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
   This keeps the same URL.

Visiting the Web app URL in a browser shows `"version":4` once the update is live.

To let extra individual addresses register (e.g. a test inbox), add them to `ALLOWED_EMAILS`
in your deployed copy only, then deploy a new version.

Limits: a free Gmail account can send about 100 emails a day.

## Project stage dates (version 4)

The stage bar on Overview shows made-up example dates by default. To show real ones, fill in
`PROJECT_STAGES` in your deployed copy only, then deploy a new version. They are sent only to
people who are signed in. Never put real dates in the website or in a public repository.
