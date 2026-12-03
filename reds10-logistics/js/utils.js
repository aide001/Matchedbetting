/* Reds10 Logistics Intelligence — concept prototype. Shared helpers. */
'use strict';

const U = {
  iso(d) {
    const z = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  },
  parse(s) {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  },
  add(s, n) { const d = U.parse(s); d.setDate(d.getDate() + n); return U.iso(d); },
  /** Days from a to b (b - a). */
  diff(a, b) { return Math.round((U.parse(b) - U.parse(a)) / 864e5); },
  dow(s) { return U.parse(s).getDay(); },
  isWeekend(s) { const d = U.dow(s); return d === 0 || d === 6; },
  mondayOf(s) { return U.add(s, -((U.dow(s) + 6) % 7)); },
  DAYS: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  MONTHS: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  wd(s) { return U.DAYS[U.dow(s)]; },
  fmt(s) {
    if (!s) return '—';
    const d = U.parse(s);
    return U.DAYS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + U.MONTHS[d.getMonth()];
  },
  fmtLong(s) {
    if (!s) return '—';
    const d = U.parse(s);
    return U.DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + U.MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  },
  short(s) { if (!s) return '—'; const d = U.parse(s); return d.getDate() + ' ' + U.MONTHS[d.getMonth()]; },
  /** "today", "tomorrow", "Monday", or a date, relative to ref. */
  rel(s, ref) {
    const n = U.diff(ref, s);
    if (n === 0) return 'today';
    if (n === 1) return 'tomorrow';
    if (n === -1) return 'yesterday';
    if (n > 1 && n < 7) return U.wd(s);
    if (n >= 7 && n < 14) return 'next ' + U.wd(s);
    return U.fmt(s);
  },
  mins(t) { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); },
  between(s, a, b) { return s >= a && s <= b; },
  overlaps(a1, a2, b1, b2) { return a1 <= b2 && b1 <= a2; },
};

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function nextId(prefix, arr, width = 3) {
  let max = 0;
  arr.forEach(x => { const n = parseInt(String(x.id).replace(/\D/g, ''), 10); if (n > max) max = n; });
  return prefix + String(max + 1).padStart(width, '0');
}

function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
function pct(a, b) { return b ? Math.round((a / b) * 100) : 100; }
function money(n) { return '£' + Math.round(n).toLocaleString('en-GB'); }
