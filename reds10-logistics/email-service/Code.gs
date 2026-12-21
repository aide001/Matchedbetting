/**
 * Logistics – accounts service (Google Apps Script web app).
 * Unofficial concept prototype.
 *
 * - Registration: emails a real 6-digit code to confirm the address, then creates the account.
 * - Optional password: stored only as a salted, peppered, iterated HMAC-SHA256 hash.
 * - Sign in: with email + password, or with a code emailed to the address.
 * - Sessions: a random token is returned to the browser; only its hash is stored here.
 * Codes are created and checked here and never sent back to the browser.
 *
 * Deploy: Deploy > New deployment > Web app
 *   Execute as: Me    Who has access: Anyone
 * To update later: Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy
 * (keeps the same URL).
 */
const ALLOWED_DOMAIN = 'reds10.com';
// Extra individual addresses allowed to register (e.g. a test inbox). Keep this list in your
// deployed script only – it is not shown on the website.
const ALLOWED_EMAILS = [];
const SENDER_NAME = 'Site Logistics';
const CODE_MINUTES = 10;       // a code is valid for this long
const MAX_TRIES = 5;           // wrong codes allowed per code
const RESEND_SECONDS = 30;     // gap between codes to the same address
const MAX_CODES_PER_HOUR = 5;  // per address
const SESSION_DAYS = 30;       // how long a sign-in lasts
const MAX_LOGIN_FAILS = 5;     // wrong passwords before a lock
const LOCK_MINUTES = 15;
const PW_MIN = 8;
const PW_ROUNDS = 1000;

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad_request' }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return out_(handle_(req || {})); }
  catch (err) { console.error(err); return out_({ ok: false, error: 'server' }); }
  finally { lock.releaseLock(); }
}

function doGet() { return out_({ ok: true, service: 'logistics-accounts', version: 2 }); }

/** Run this once from the editor to grant permission to send email. */
function authorize() { Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota()); }

function handle_(req) {
  const a = req.action;

  // ---- actions that use a session token ----
  if (a === 'me') {
    const s = session_(req.token);
    const u = s && getUser_(s.email);
    return u ? { ok: true, user: public_(s.email, u) } : { ok: false, error: 'session' };
  }
  if (a === 'signout') {
    if (req.token) props_().deleteProperty('sess:' + hex_(digest_(String(req.token))));
    return { ok: true };
  }
  if (a === 'setpw') {
    const s = session_(req.token);
    const u = s && getUser_(s.email);
    if (!u) return { ok: false, error: 'session' };
    const pw = String(req.password || '');
    if (pw.length < PW_MIN || pw.length > 200) return { ok: false, error: 'weak' };
    u.pw = makePw_(pw);
    putUser_(s.email, u);
    cache_().remove('fail:' + s.email);
    return { ok: true, user: public_(s.email, u) };
  }

  // ---- actions that take an email address ----
  const email = String(req.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !allowed_(email)) return { ok: false, error: 'domain' };
  const cache = cache_();

  if (a === 'login') {
    const fails = Number(cache.get('fail:' + email) || 0);
    if (fails >= MAX_LOGIN_FAILS) return { ok: false, error: 'locked' };
    const u = getUser_(email);
    if (u && !u.pw) return { ok: false, error: 'nopassword' };
    if (!u || !checkPw_(String(req.password || ''), u.pw)) {
      cache.put('fail:' + email, String(fails + 1), LOCK_MINUTES * 60);
      return { ok: false, error: fails + 1 >= MAX_LOGIN_FAILS ? 'locked' : 'badlogin' };
    }
    cache.remove('fail:' + email);
    return { ok: true, token: newSession_(email), user: public_(email, u) };
  }

  if (a === 'send') {
    const purpose = req.purpose === 'signin' ? 'signin' : 'register';
    const u = getUser_(email);
    if (purpose === 'register' && u) return { ok: false, error: 'exists' };
    if (purpose === 'signin' && !u) return { ok: false, error: 'noaccount' };
    if (cache.get('wait:' + email)) return { ok: false, error: 'wait' };
    const sent = Number(cache.get('count:' + email) || 0);
    if (sent >= MAX_CODES_PER_HOUR) return { ok: false, error: 'limit' };
    if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, error: 'quota' };

    const first = purpose === 'signin' ? u.first : name_(req.first);
    const last = purpose === 'signin' ? u.last : name_(req.last);
    if (!first || !last) return { ok: false, error: 'bad_request' };
    const code = newCode_();
    cache.put('otp:' + email, JSON.stringify({ h: hex_(digest_(code + '|' + email + '|' + pepper_())), tries: 0, exp: Date.now() + CODE_MINUTES * 60000, purpose: purpose, first: first, last: last }), CODE_MINUTES * 60);
    cache.put('wait:' + email, '1', RESEND_SECONDS);
    cache.put('count:' + email, String(sent + 1), 3600);
    MailApp.sendEmail({
      to: email,
      name: SENDER_NAME,
      subject: (purpose === 'signin' ? 'Your sign-in code: ' : 'Your verification code: ') + code,
      body: 'Hi ' + first + ',\n\nYour ' + (purpose === 'signin' ? 'sign-in' : 'verification') + ' code is: ' + code +
        '\n\nIt expires in ' + CODE_MINUTES + ' minutes. If you didn\u2019t ask for this, you can ignore this email.' +
        '\n\nSite Logistics\n(Unofficial concept prototype)'
    });
    return { ok: true };
  }

  if (a === 'verify') {
    const rec = JSON.parse(cache.get('otp:' + email) || 'null');
    if (!rec || rec.exp < Date.now()) return { ok: false, error: 'expired' };
    if (rec.tries >= MAX_TRIES) return { ok: false, error: 'tries' };
    const code = String(req.code || '').replace(/\D/g, '');
    if (code.length !== 6 || hex_(digest_(code + '|' + email + '|' + pepper_())) !== rec.h) {
      rec.tries++;
      cache.put('otp:' + email, JSON.stringify(rec), Math.max(1, Math.ceil((rec.exp - Date.now()) / 1000)));
      return { ok: false, error: rec.tries >= MAX_TRIES ? 'tries' : 'wrong', left: MAX_TRIES - rec.tries };
    }
    cache.remove('otp:' + email);
    let u = getUser_(email);
    if (rec.purpose === 'register') {
      if (u) return { ok: false, error: 'exists' };
      u = { first: rec.first, last: rec.last, created: new Date().toISOString() };
      putUser_(email, u);
    } else if (!u) {
      return { ok: false, error: 'noaccount' };
    }
    cache.remove('fail:' + email); // signing in with a code clears a password lock
    return { ok: true, token: newSession_(email), user: public_(email, u) };
  }

  return { ok: false, error: 'bad_request' };
}

// ---- helpers ----
function props_() { return PropertiesService.getScriptProperties(); }
function cache_() { return CacheService.getScriptCache(); }
function allowed_(email) {
  return email.endsWith('@' + ALLOWED_DOMAIN) || ALLOWED_EMAILS.map(function (x) { return String(x).trim().toLowerCase(); }).indexOf(email) !== -1;
}
function name_(v) { return String(v || '').replace(/[^\p{L}\p{M}' -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40); }
function getUser_(email) { return JSON.parse(props_().getProperty('user:' + email) || 'null'); }
function putUser_(email, u) { props_().setProperty('user:' + email, JSON.stringify(u)); }
function public_(email, u) { return { email: email, first: u.first, last: u.last, hasPassword: !!u.pw }; }

function digest_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s); }
function rand_() { return hex_(digest_(Utilities.getUuid() + Utilities.getUuid() + Date.now())); }
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function pepper_() {
  let p = props_().getProperty('PEPPER');
  if (!p) { p = rand_(); props_().setProperty('PEPPER', p); }
  return p;
}
function newCode_() {
  const d = digest_(Utilities.getUuid() + Date.now());
  const n = (((d[0] & 255) << 24) | ((d[1] & 255) << 16) | ((d[2] & 255) << 8) | (d[3] & 255)) >>> 0;
  return String(n % 1000000).padStart(6, '0');
}
function pwHash_(pw, salt, rounds) {
  const key = Utilities.newBlob(pepper_()).getBytes();
  let h = Utilities.computeHmacSha256Signature(Utilities.newBlob(salt + ':' + pw).getBytes(), key);
  for (let i = 1; i < rounds; i++) h = Utilities.computeHmacSha256Signature(h, key);
  return hex_(h);
}
function makePw_(pw) { const salt = rand_().slice(0, 32); return { s: salt, h: pwHash_(pw, salt, PW_ROUNDS), r: PW_ROUNDS }; }
function checkPw_(pw, rec) {
  if (!rec || !rec.h) return false;
  const h = pwHash_(pw, rec.s, rec.r || PW_ROUNDS);
  let diff = h.length ^ rec.h.length;
  for (let i = 0; i < h.length && i < rec.h.length; i++) diff |= h.charCodeAt(i) ^ rec.h.charCodeAt(i);
  return diff === 0;
}
function newSession_(email) {
  const token = rand_() + rand_();
  props_().setProperty('sess:' + hex_(digest_(token)), JSON.stringify({ email: email, exp: Date.now() + SESSION_DAYS * 86400000 }));
  return token;
}
function session_(token) {
  if (!token) return null;
  const key = 'sess:' + hex_(digest_(String(token)));
  const s = JSON.parse(props_().getProperty(key) || 'null');
  if (!s) return null;
  if (s.exp < Date.now()) { props_().deleteProperty(key); return null; }
  return s;
}
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
