// Small pure helpers (ported from app.js)
export const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const hue = s => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) * 37 % 360;
export const avatarBg = (s, sat = 55, l = 42) => `hsl(${hue(s)} ${sat}% ${l}%)`;
export const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
// Azerbaijani ordinal suffix (vowel harmony depends on how the last number word ends): 1-ci, 3-cü, 6-cı, 9-cu ...
const ORD_D = { 1: 'ci', 2: 'ci', 3: 'cü', 4: 'cü', 5: 'ci', 6: 'cı', 7: 'ci', 8: 'ci', 9: 'cu' }, ORD_T = { 1: 'cu', 2: 'ci', 3: 'cu', 4: 'cı', 5: 'ci', 6: 'cı', 7: 'ci', 8: 'ci', 9: 'cı' };
export const ord = n => n + '-' + (n % 100 === 0 ? 'cü' : n % 10 ? ORD_D[n % 10] : ORD_T[Math.floor(n / 10) % 10]);
export const tAgo = n => n < 1 ? 'indicə' : n < 60 ? n + ' dəq' : n < 1440 ? Math.floor(n / 60) + ' saat' : Math.floor(n / 1440) + ' gün';
export const daysAgo = d => d + ' gün əvvəl';
export const profileHref = u => '/profile/' + u;
export const uniq = (matches, k) => [...new Set(matches.map(m => m[k]))].sort();
// ISO timestamp from the database -> "5 dəq əvvəl", "3 saat əvvəl", "2 gün əvvəl", or a date after a month
// Azerbaijani month / weekday names written out here: the "az-AZ" locale data is missing on many servers and browsers,
// where toLocaleDateString prints "M12" instead of "Dek" / "dekabr".
export const MONTHS_SHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
export const MONTHS_LONG = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
export const WEEKDAYS_SHORT = ['Baz', 'B.e.', 'Ç.a.', 'Çər', 'C.a.', 'Cümə', 'Şən'];       // index = getUTCDay(), Sunday first
// "19 Dek", "19 Dek 2026" or "19 Dek 26"; `utc` reads the date in UTC (default: the browser's own zone)
export const dateText = (at, { year = false, short = false, utc = false } = {}) => {
  const d = new Date(at), day = utc ? d.getUTCDate() : d.getDate(), m = utc ? d.getUTCMonth() : d.getMonth(), y = utc ? d.getUTCFullYear() : d.getFullYear();
  return `${day} ${MONTHS_SHORT[m]}${year ? ' ' + (short ? String(y).slice(2) : y) : ''}`;
};
export const timeAgo = at => {
  const min = Math.max(0, Math.floor((Date.now() - new Date(at).getTime()) / 60000));
  if (min < 1) return 'indicə';
  if (min >= 43200) return dateText(at, { year: true });
  return tAgo(min) + ' əvvəl';
};
export const shortDate = at => dateText(at, { year: true, short: true, utc: true });

// A prediction week as text: "14 – 20 Dek", or "30 Noy – 6 Dek" when it crosses a month, with the year when asked.
// `a` = Monday 00:00 (week zone), `b` = the next Monday (exclusive), so the last day shown is the day before it.
export const weekRange = (a, b, { year = false, offsetHours = 4 } = {}) => {
  const sh = offsetHours * 3600000, from = new Date(a + sh), to = new Date(b - 86400000 + sh);
  const crosses = from.getUTCMonth() !== to.getUTCMonth() || from.getUTCFullYear() !== to.getUTCFullYear();
  const last = dateText(to.getTime(), { utc: true, year });
  return `${crosses ? dateText(from.getTime(), { utc: true, year: year && from.getUTCFullYear() !== to.getUTCFullYear() }) : from.getUTCDate()} – ${last}`;
};
