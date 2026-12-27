// The only competitions the site shows, in the order they are listed. leagueId = comp_id in ScrapeFixtures/leagues.json.
// To add, remove or reorder a league, edit this list.
export const SHOWN_LEAGUES = [
  [301, 'Azərbaycan Premyer Liqası'],
  [26, 'Türkiyə Super Liqası'],
  [9, 'Premyer Liqa'],
  [12, 'La Liqa'],
  [11, 'Seriya A'],
  [20, 'Bundesliqa'],
  [13, 'Liqa 1'],
  [8, 'UEFA Çempionlar Liqası'],
  [19, 'UEFA Avropa Liqası'],
  [882, 'UEFA Konfrans Liqası'],
  [820, 'Çempionlar Liqası (təsnifat)'],
  [821, 'Avropa Liqası (təsnifat)'],
  [822, 'Konfrans Liqası (təsnifat)'],
];
export const SHOWN_IDS = SHOWN_LEAGUES.map(([id]) => id);
export const LEAGUE_TITLE = Object.fromEntries(SHOWN_LEAGUES);
export const leagueRank = id => { const i = SHOWN_IDS.indexOf(+id); return i < 0 ? SHOWN_IDS.length : i; };
