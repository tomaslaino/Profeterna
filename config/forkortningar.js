'use strict';

// Lagens förkortningar med tre bokstäver (raden under KURVAN i datorn i
// tobaksaffären, motståndarna match för match). ESPN:s förkortning gäller när
// den går att läsa ut; här står de som inte gör det (MAN och MNC för
// Manchesterlagen, CAX för Crewe) eller har fyra bokstäver, efter lagets namn
// hos ESPN. Inom en division ska alla ha olika.
const EGNA = {
  'Manchester United': 'MUN',
  'Manchester City': 'MCI',
  'Blackburn Rovers': 'BLB',
  'Lincoln City': 'LIN',
  Wrexham: 'WRE',
  'Luton Town': 'LUT',
  'Wigan Athletic': 'WIG',
  'Notts County': 'NOT',
  'Bradford City': 'BRA',
  'Burton Albion': 'BUR',
  Chesterfield: 'CHF',
  'York City': 'YOR',
  'Crewe Alexandra': 'CRE',
  Rochdale: 'ROC',
  'Tranmere Rovers': 'TRA',
  'Northampton Town': 'NOR',
};

function forkortning(namn, espn) {
  const n = String(namn || '');
  return EGNA[n] || String(espn || n.replace(/^AFC\s+/, '').replace(/[^\p{L}]/gu, '')).slice(0, 3).toUpperCase() || null;
}

module.exports = { forkortning };
