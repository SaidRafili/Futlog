// Static look-up tables (no content): competition colours / names, month names and the profile tab list.
export const COMPC = {UCL:'#0b1f6b','La Liga':'#c63a1f','Premier League':'#3d195b','Serie A':'#0a5db0','Bundesliga':'#d20515'};
export const COMPN = {UCL:'UEFA Çempionlar Liqası'};
export const MON = ['YAN','FEV','MAR','APR','MAY','İYN','İYL','AVQ','SEN','OKT','NOY','DEK'];
export const PTABS = [['activity','Fəaliyyət'],['matches','Baxılanlar'],['liked','Bəyənilənlər'],['posts','Paylaşımlar'],['comments','Şərhlər'],['followers','İzləyicilər'],['following','İzlənilənlər']];
export const SORTS = [['new','Ən yeni'],['old','Ən köhnə'],['az','A–Z']];

// longest feed post, in characters (the posts table, the API and the post box all use this)
export const MAX_POST = 1000;
