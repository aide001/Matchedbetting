# Accounts & email service – setup (about 5 minutes)

Runs accounts for the site: emails real 6-digit codes for registration and sign-in, stores
accounts and optional passwords (as salted hashes only), and keeps people signed in. It runs as a free
Google Apps Script on your own Google account and sends from that account's Gmail
(the sender name shows as "Site Logistics"). Only @reds10.com addresses are accepted,
codes expire after 10 minutes, 5 wrong tries locks a code, and an address can get at
most 5 codes an hour. Codes are created and checked on the server and never sent to the browser.

1. Go to https://script.google.com and click **New project**. Name it "Logistics registration".
2. Delete the sample code, paste in everything from `Code.gs`, and click **Save**.
3. In the function drop-down choose **authorize**, click **Run**, and allow the permissions
   (Google will warn that the app is unverified – choose *Advanced → Go to Logistics registration*).
   This lets the script send email as you.
4. Click **Deploy → New deployment**, choose type **Web app**, and set:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
6. Put that URL into `REG_API` near the top of the registration code in `index.html`
   (`const REG_API = '...';`). Until it is set, the page stays in demo mode and shows the email on screen.

To update the script later: **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
This keeps the same URL.

To let extra individual addresses register (e.g. a test inbox), add them to `ALLOWED_EMAILS`
in your deployed copy only, then deploy a new version.

Limits: a free Gmail account can send about 100 emails a day.
