// Static look-up tables (no content): competition colours / names, month names and the profile tab list.
export const COMPC = {UCL:'#0b1f6b','La Liga':'#c63a1f','Premier League':'#3d195b','Serie A':'#0a5db0','Bundesliga':'#d20515'};
export const COMPN = {UCL:'UEFA Champions League'};
export const MON = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
export const PTABS = [['activity','Activity'],['matches','Watched'],['liked','Liked'],['posts','Posts'],['comments','Comments'],['followers','Followers'],['following','Following']];
export const SORTS = [['new','Newest'],['old','Oldest'],['az','A–Z']];

// longest feed post, in characters (the posts table, the API and the post box all use this)
export const MAX_POST = 1000;
