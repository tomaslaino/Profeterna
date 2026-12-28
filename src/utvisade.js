'use strict';

// De utvisade i en spelad match, för formen i matchbladet: bara där laget fick spela med en man mindre. En ledare och
// en avbytare på bänken kan också få rött kort, och en utbytt spelare efter bytet – de räknas inte.
//
// Korten kommer med spelprogrammet (rott, src/fetchers/espn.js) och om spelaren var på planen ur matchrapporten, där den
// är hämtad (src/fetchers/espnminutes.js): ligorna, cuperna, Nations League och de Europamatcher med ett engelskt lag
// där någon blev utvisad. I övriga landskamper finns ingen rapport, och där räknas varje kort som en spelare fick.
//
// (Prövat 2026-12-28: av 297 kort i 268 matcher var 11 ledares, och i alla 170 fall där en startspelare fick kortet
// var speltiden precis fram till kortets minut.)
//
// utvisade(D, m) → [{ hemma: true, m: '40', n: 'Tarkowski' }] i matchens ordning; m är minuten som den skrivs ('90+8').

const { COMPETITIONS, INTERNATIONAL, EUROPE } = require('../config/competitions');
const { readCache } = require('./store');
const { shortName } = require('./startelvor');

const KALLOR = [
  ...COMPETITIONS.map((c) => (c.type === 'league' ? `espn_minutes_${c.id}` : `espn_elvor_${c.id}`)),
  ...INTERNATIONAL.map((c) => `espn_minutes_${c.id}`),
  ...EUROPE.map((c) => `espn_elvor_${c.id}`),
];

function rapporter(D) {
  if (!D.rapporter) {
    D.rapporter = new Map();
    for (const id of KALLOR) {
      const c = readCache(id);
      for (const [match, r] of Object.entries((c && c.data && c.data.matches) || {})) D.rapporter.set(match, r);
    }
  }
  return D.rapporter;
}

// Var spelaren på planen när kortet kom? rapporten: minuterna per spelare (t) och startelvan och bänken (e).
function paPlanen(r, kort, full) {
  const min = r && r.t && r.t[kort.teamId];
  if (!min) return true;
  const spelade = min[kort.id];
  const e = r.e && r.e[kort.teamId];
  if (spelade == null) return false;
  // en startspelare som hade blivit utbytt har kortare speltid än fram till kortet
  const nar = Number.parseInt(kort.clock, 10);
  return !(e && e.s.includes(kort.id) && Number.isFinite(nar) && spelade < Math.max(1, Math.min(full, nar)));
}

function utvisade(D, m) {
  if (!m.completed || !m.rott) return [];
  const full = /AET|PEN|EXTRA/.test(m.status || '') ? 120 : 90;
  const r = rapporter(D).get(String(m.id));
  return m.rott.filter((k) => k.id && k.name && k.clock && paPlanen(r, k, full))
    .map((k) => ({ hemma: k.teamId === String(m.home.espnId), m: k.clock.replace(/'/g, ''), n: shortName(k.name) }));
}

// Korten sedda från ett av lagen: v = 1 när laget själv blev en man kort, 0 när motståndaren blev det.
const franLaget = (rott, hemma) => (rott && rott.length ? { rott: rott.map((k) => ({ v: k.hemma === hemma ? 1 : 0, m: k.m, n: k.n })) } : {});

module.exports = { utvisade, franLaget };
