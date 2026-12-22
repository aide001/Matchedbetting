/**
 * Site Ops – accounts + site register service (Google Apps Script web app).
 * Unofficial concept prototype.
 *
 * - Site register: people scan the QR code at the gate to sign in and out. Visits are kept in a
 *   Google Sheet in your Drive ("Site Ops – site register"), created automatically on first use.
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
// Project stages, sent only to people who are signed in. Keep real dates in your deployed script only –
// never in the website or a public repository. Leave empty and the site shows its made-up example dates.
// One line per stage: [name, start, end, what happens, what to expect at the gate]
// Dates are 'YYYY-MM-DD', or 'YYYY-MM' when only the month is known.
const PROJECT_STAGES = [];
const SENDER_NAME = 'Site Ops';
const CODE_MINUTES = 10;       // a code is valid for this long
const MAX_TRIES = 5;           // wrong codes allowed per code
const RESEND_SECONDS = 30;     // gap between codes to the same address
const MAX_CODES_PER_HOUR = 5;  // per address
const SESSION_DAYS = 30;       // how long a sign-in lasts
const MAX_LOGIN_FAILS = 5;     // wrong passwords before a lock
const LOCK_MINUTES = 15;
const PW_MIN = 8;
const PW_ROUNDS = 1000;
const SHEET_TITLE = 'Site Ops – site register (prototype)';
const ATT_COLS = ['Visit id', 'First name', 'Surname', 'Company', 'Trade', 'Arrived by car', 'Safety briefing', 'Signed in', 'Signed out', 'Device', 'Signed out by'];
const MAX_CHECKINS_PER_HOUR = 10;   // per phone
const STALE_HOURS = 16;             // an open visit older than this is treated as "not signed out"
const MAX_REGISTER_ROWS = 3000;     // most recent visits returned to staff

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad_request' }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return out_(handle_(req || {})); }
  catch (err) { console.error(err); return out_({ ok: false, error: 'server' }); }
  finally { lock.releaseLock(); }
}

function doGet() { return out_({ ok: true, service: 'logistics-accounts', version: 4 }); }

/** Run this once from the editor to grant permission to send email and keep the site register sheet. */
function authorize() {
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Site register sheet: ' + sheet_().getParent().getUrl());
}

function handle_(req) {
  const a = req.action;

  // ---- actions that use a session token ----
  if (a === 'me') {
    const s = session_(req.token);
    const u = s && getUser_(s.email);
    return u ? { ok: true, user: public_(s.email, u) } : { ok: false, error: 'session' };
  }
  if (a === 'stages') {
    const s = session_(req.token);
    if (!s || !getUser_(s.email)) return { ok: false, error: 'session' };
    return { ok: true, stages: PROJECT_STAGES.map(function (x) { return { n: x[0], s: x[1], e: x[2], w: x[3] || '', g: x[4] || '' }; }) };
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

  // ---- site register: QR sign in / out (no account needed; a random id kept on the phone) ----
  if (a === 'checkin' || a === 'checkout' || a === 'visit') {
    const dev = String(req.deviceId || '');
    if (!/^[A-Za-z0-9-]{16,64}$/.test(dev)) return { ok: false, error: 'bad_request' };
    const sh = sheet_(), rows = rows_(sh);
    if (a === 'checkout') {
      const i = findRow_(rows, function (r) { return r[0] === String(req.id || '') && r[9] === dev; });
      if (i < 0) return { ok: false, error: 'novisit' };
      if (!rows[i][8] && !rows[i][10]) { rows[i][8] = nowIso_(); rows[i][10] = 'Self (QR)'; writeOut_(sh, i, rows[i]); }
      return { ok: true, visit: visit_(rows[i]) };
    }
    const open = findRow_(rows, function (r) { return r[9] === dev && isOpen_(r); });
    if (a === 'visit') return { ok: true, visit: open < 0 ? null : visit_(rows[open]) };
    if (open >= 0) {
      if (!stale_(rows[open])) return { ok: true, visit: visit_(rows[open]), already: true };
      rows[open][10] = 'Not signed out'; writeOut_(sh, open, rows[open]);
    }
    const p = person_(req.person);
    if (!p) return { ok: false, error: 'bad_request' };
    const cache = cache_(), n = Number(cache.get('ci:' + dev) || 0);
    if (n >= MAX_CHECKINS_PER_HOUR) return { ok: false, error: 'limit' };
    cache.put('ci:' + dev, String(n + 1), 3600);
    const row = newVisit_(p, dev);
    sh.appendRow(row);
    return { ok: true, visit: visit_(row) };
  }
  if (a === 'register' || a === 'staffcheckout' || a === 'staffcheckin') {
    const s = session_(req.token);
    const u = s && getUser_(s.email);
    if (!u) return { ok: false, error: 'session' };
    const sh = sheet_(), rows = rows_(sh);
    if (a === 'staffcheckout') {
      const i = findRow_(rows, function (r) { return r[0] === String(req.id || ''); });
      if (i < 0) return { ok: false, error: 'novisit' };
      if (isOpen_(rows[i])) { rows[i][8] = nowIso_(); rows[i][10] = clean_(u.first + ' ' + u.last, 60); writeOut_(sh, i, rows[i]); }
      return { ok: true, visit: visit_(rows[i]) };
    }
    if (a === 'staffcheckin') {
      const p = person_(req.person);
      if (!p) return { ok: false, error: 'bad_request' };
      const row = newVisit_(p, 'staff-' + rand_().slice(0, 12));
      sh.appendRow(row);
      return { ok: true, visit: visit_(row) };
    }
    const from = String(req.from || ''), to = String(req.to || '9999');
    const list = [];
    for (let i = rows.length - 1; i >= 0 && list.length < MAX_REGISTER_ROWS; i--) {
      const r = rows[i];
      if ((r[7] >= from && r[7] < to) || isOpen_(r)) list.push(visit_(r));
    }
    return { ok: true, visits: list, now: nowIso_(), sheet: sh.getParent().getUrl() };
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
        '\n\nSite Ops\n(Unofficial concept prototype)'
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

// ---- site register sheet ----
function sheet_() {
  const p = props_();
  let ss = null;
  const id = p.getProperty('SHEET_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; } }
  if (!ss) { ss = SpreadsheetApp.create(SHEET_TITLE); p.setProperty('SHEET_ID', ss.getId()); }
  let sh = ss.getSheetByName('Attendance');
  if (!sh) {
    sh = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0 ? ss.getSheets()[0].setName('Attendance') : ss.insertSheet('Attendance');
  }
  if (sh.getLastRow() === 0) {
    sh.getRange('A:K').setNumberFormat('@'); // keep everything as plain text
    sh.getRange(1, 1, 1, ATT_COLS.length).setValues([ATT_COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function rows_(sh) {
  const n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, ATT_COLS.length).getValues().map(function (r) { return r.map(function (v) { return v instanceof Date ? v.toISOString() : String(v); }); });
}
function findRow_(rows, fn) { for (let i = rows.length - 1; i >= 0; i--) if (fn(rows[i])) return i; return -1; }
function isOpen_(r) { return !r[8] && !r[10]; }
function stale_(r) { return Date.now() - new Date(r[7]).getTime() > STALE_HOURS * 3600000; }
function writeOut_(sh, i, r) { sh.getRange(i + 2, 9, 1, 3).setValues([[r[8], r[9], r[10]]]); }
function nowIso_() { return new Date().toISOString(); }
// Free text from the public form: no leading = + - @ (so the sheet never treats it as a formula).
function clean_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().replace(/^[=+\-@\s]+/, '').slice(0, max); }
function person_(x) {
  x = x || {};
  const p = { first: name_(x.first), last: name_(x.last), company: clean_(x.company, 60), trade: clean_(x.trade, 40), car: x.car === true, briefing: x.briefing === true };
  return p.first && p.last && p.company && p.trade ? p : null;
}
function newVisit_(p, dev) {
  return ['V' + Date.now().toString(36) + rand_().slice(0, 6), p.first, p.last, p.company, p.trade, p.car ? 'Yes' : 'No', p.briefing ? 'Yes' : 'No', nowIso_(), '', dev, ''];
}
function visit_(r) {
  return { id: r[0], first: r[1], last: r[2], company: r[3], trade: r[4], car: r[5] === 'Yes', briefing: r[6] === 'Yes', inAt: r[7], outAt: r[8] || '', outBy: r[10] || '', staff: String(r[9]).indexOf('staff-') === 0 };
}
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
