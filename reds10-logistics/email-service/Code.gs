/**
 * Logistics – registration email service (Google Apps Script web app).
 * Unofficial concept prototype. Sends a real 6-digit verification code by email
 * and checks it. Codes are created and checked here on the server, stored only
 * as a hash for 10 minutes, and never sent back to the browser.
 *
 * Deploy: Deploy > New deployment > Web app
 *   Execute as: Me    Who has access: Anyone
 * Then copy the Web app URL (ends in /exec) into REG_API in index.html.
 */
const ALLOWED_DOMAIN = 'reds10.com';
// Extra individual addresses allowed to register (e.g. a test inbox). Keep this list in your
// deployed script only – it is not shown on the website.
const ALLOWED_EMAILS = [];
const SENDER_NAME = 'Site Logistics';
const CODE_MINUTES = 10;
const MAX_TRIES = 5;          // wrong codes allowed per code
const RESEND_SECONDS = 30;    // gap between codes to the same address
const MAX_CODES_PER_HOUR = 5; // per address

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad_request' }); }
  const email = String(req.email || '').trim().toLowerCase();
  const listed = ALLOWED_EMAILS.map(a => String(a).trim().toLowerCase()).indexOf(email) !== -1;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !(email.endsWith('@' + ALLOWED_DOMAIN) || listed)) return out_({ ok: false, error: 'domain' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const key = 'otp:' + email;

    if (req.action === 'send') {
      if (cache.get('wait:' + email)) return out_({ ok: false, error: 'wait' });
      const sent = Number(cache.get('count:' + email) || 0);
      if (sent >= MAX_CODES_PER_HOUR) return out_({ ok: false, error: 'limit' });
      if (MailApp.getRemainingDailyQuota() < 1) return out_({ ok: false, error: 'quota' });

      const code = newCode_();
      cache.put(key, JSON.stringify({ h: hash_(code, email), tries: 0, exp: Date.now() + CODE_MINUTES * 60000 }), CODE_MINUTES * 60);
      cache.put('wait:' + email, '1', RESEND_SECONDS);
      cache.put('count:' + email, String(sent + 1), 3600);

      const first = String(req.first || '').replace(/[^\p{L}\p{M}' -]/gu, '').slice(0, 40) || 'there';
      MailApp.sendEmail({
        to: email,
        name: SENDER_NAME,
        subject: 'Your verification code: ' + code,
        body: 'Hi ' + first + ',\n\nYour verification code is: ' + code + '\n\nIt expires in ' + CODE_MINUTES +
          ' minutes. If you didn\u2019t ask for this, you can ignore this email.\n\nSite Logistics\n(Unofficial concept prototype)'
      });
      return out_({ ok: true });
    }

    if (req.action === 'verify') {
      const rec = JSON.parse(cache.get(key) || 'null');
      if (!rec || rec.exp < Date.now()) return out_({ ok: false, error: 'expired' });
      if (rec.tries >= MAX_TRIES) return out_({ ok: false, error: 'tries' });
      const code = String(req.code || '').replace(/\D/g, '');
      if (code.length === 6 && hash_(code, email) === rec.h) { cache.remove(key); return out_({ ok: true }); }
      rec.tries++;
      cache.put(key, JSON.stringify(rec), Math.max(1, Math.ceil((rec.exp - Date.now()) / 1000)));
      return out_({ ok: false, error: rec.tries >= MAX_TRIES ? 'tries' : 'wrong', left: MAX_TRIES - rec.tries });
    }

    return out_({ ok: false, error: 'bad_request' });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return out_({ ok: true, service: 'logistics-registration' }); }

/** Run this once from the editor to grant permission to send email. */
function authorize() { Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota()); }

function newCode_() {
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now());
  const n = (((d[0] & 255) << 24) | ((d[1] & 255) << 16) | ((d[2] & 255) << 8) | (d[3] & 255)) >>> 0;
  return String(n % 1000000).padStart(6, '0');
}
function hash_(code, email) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, code + '|' + email + '|' + ScriptApp.getScriptId()));
}
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
