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
export const timeAgo = at => {
  const min = Math.max(0, Math.floor((Date.now() - new Date(at).getTime()) / 60000));
  if (min < 1) return 'indicə';
  if (min >= 43200) return new Date(at).toLocaleDateString('az-AZ', { day: 'numeric', month: 'short', year: 'numeric' });
  return tAgo(min) + ' əvvəl';
};
export const shortDate = at => new Date(at).toLocaleDateString('az-AZ', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
