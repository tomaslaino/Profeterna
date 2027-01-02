'use strict';

// Sammanställer källorna per match: ESPN:s spelprogram är stommen, och
// football-data.co.uk (skott, xG, odds), Understat (xG, PL), ESPN-odds och
// FPL (trupp, PL) kopplas på via lagnamnsmappningen.
//
// Allt som visas om en match är punkt-i-tiden: lagens statistik bygger bara
// på matcher spelade FÖRE avspark, så att samma underlag kan användas av
// prognosmotorn och backtestet senare. (Undantag: tabell och trupp finns
// bara som aktuell ögonblicksbild – det märks i svaret.)

const fs = require('fs');
const path = require('path');
const { COMPETITIONS, NATIONAL_LEAGUE, EUROPE, INTERNATIONAL, UTLANDET, MOTEN_AR, competition, isIntl, isUtland } = require('../config/competitions');
const { readCache, CACHE_DIR } = require('./store');
const { SOURCES, ODDS_WINDOW_DAYS, landEuropa, utlandIds } = require('./sources');
const { svenskt } = require('../config/landslag');
const { keyOf, espnKey } = require('./teams');
const { newsSv } = require('./skadetext');
const { strengthFromOdds, median, difficulty, eloDifficulty } = require('./strength');
const { utvisade, franLaget } = require('./utvisade');

const FORM_N = 5;
// Matchbladet i rummet (sidan Lagen i rum-matchblad.js): de tio senaste matcherna.
const SENASTE_N = 10;

// ---------- inläsning (memoiserad på cachefilernas mtime) ----------

let memo = null;

function load() {
  const sig = SOURCES.map((s) => {
    try { return fs.statSync(path.join(CACHE_DIR, s.id + '.json')).mtimeMs; } catch { return 0; }
  }).join(',');
  if (!memo || memo.sig !== sig) memo = { sig, data: build() };
  return memo.data;
}

function build() {
  const matches = [];
  const espnTeams = new Map(); // nyckel → { name, espnId }
  const teamLeague = new Map(); // nyckel → ligans comp-id
  const fixturesFetchedAt = {};
  for (const c of COMPETITIONS) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    fixturesFetchedAt[c.id] = cache ? cache.fetchedAt : null;
    if (!cache || !cache.data) continue;
    for (const m of cache.data.matches) {
      matches.push({
        ...m, comp: c.id, score90: regulationScore(m), hk: espnKey(m.home.name), ak: espnKey(m.away.name),
      });
      for (const t of [m.home, m.away]) {
        espnTeams.set(espnKey(t.name), t);
        if (c.type === 'league') teamLeague.set(espnKey(t.name), c.id);
      }
    }
  }
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));

  const unmapped = new Map();
  const noteUnmapped = (source, name, comp) => {
    const k = `${source}|${name}`;
    if (!unmapped.has(k)) unmapped.set(k, { source, name, comp });
  };

  // football-data.co.uk: en rad per (hemma, borta) och division – unikt
  // inom en ligasäsong.
  const fd = {};
  for (const c of [...COMPETITIONS.filter((x) => x.fdcouk), NATIONAL_LEAGUE]) {
    const cache = readCache(`fdcouk_${c.fdcouk}`);
    const rows = cache && cache.data ? cache.data.rows : [];
    const byPair = new Map();
    for (const r of rows) {
      // Lagnycklarna räknas en gång här och återanvänds i alla uppslag.
      const hk = (r.hk = keyOf(r.HomeTeam));
      const ak = (r.ak = keyOf(r.AwayTeam));
      byPair.set(`${hk}|${ak}`, r);
      if (c.id !== 'nl') {
        if (!espnTeams.has(hk)) noteUnmapped('football-data.co.uk', r.HomeTeam, c.name);
        if (!espnTeams.has(ak)) noteUnmapped('football-data.co.uk', r.AwayTeam, c.name);
      }
    }
    fd[c.id] = {
      rows,
      byPair,
      fetchedAt: cache ? cache.fetchedAt : null,
      lastMatchDate: cache && cache.data ? cache.data.lastMatchDate : null,
    };
  }

  const referees = refereeIndex(fd);

  const fdfx = readCache('fdcouk_fixtures');
  const fdFixtures = { byPair: new Map(), fetchedAt: fdfx ? fdfx.fetchedAt : null };
  if (fdfx && fdfx.data) {
    for (const r of fdfx.data.rows) fdFixtures.byPair.set(`${keyOf(r.HomeTeam)}|${keyOf(r.AwayTeam)}`, r);
  }

  const us = readCache('understat_epl');
  const understat = { byPair: new Map(), matches: [], fetchedAt: us ? us.fetchedAt : null };
  if (us && us.data) {
    for (const m of us.data.matches) {
      const hk = keyOf(m.home);
      const ak = keyOf(m.away);
      understat.byPair.set(`${hk}|${ak}`, m);
      understat.matches.push({ ...m, hk, ak });
      if (!espnTeams.has(hk)) noteUnmapped('Understat', m.home, 'Premier League');
      if (!espnTeams.has(ak)) noteUnmapped('Understat', m.away, 'Premier League');
    }
  }
  // Understat används bara så länge den inte ligger efter football-data.co.uk.
  // Står den still (sajten var nere hela november 2026) tar football-data
  // över xG i hela Premier League, så att siffrorna inte fryser vid den
  // sista lyckade hämtningen. Tre dagars marginal: football-data brukar
  // ligga en omgång efter, och ligan ska inte byta källa fram och tillbaka.
  const lastXgDay = (days) => days.filter(Boolean).sort().pop() || null;
  const usLast = lastXgDay(understat.matches.filter((m) => m.played && m.xg && m.kickoff).map((m) => m.kickoff.slice(0, 10)));
  const fdLast = lastXgDay((fd.pl ? fd.pl.rows : []).filter((r) => r.FTHG != null && r.HxG != null).map((r) => r.date));
  // (Kandidatjakten i src/modeldata.js läser byPair som förut: de matcher Understat har är riktiga.)
  understat.efter = Boolean(usLast && fdLast && (Date.parse(fdLast) - Date.parse(usLast)) / 864e5 > 3);

  const oc = readCache('espn_odds');
  const odds = { byEvent: oc && oc.data ? oc.data.byEvent : {}, fetchedAt: oc ? oc.fetchedAt : null };

  const standings = {};
  for (const c of COMPETITIONS.filter((x) => x.type === 'league')) {
    const cache = readCache(`espn_standings_${c.id}`);
    const byTeam = new Map();
    if (cache && cache.data) for (const r of cache.data.rows) byTeam.set(espnKey(r.name), r);
    standings[c.id] = { byTeam, fetchedAt: cache ? cache.fetchedAt : null, size: byTeam.size };
  }

  const fc = readCache('fpl');
  const fpl = { byTeamKey: new Map(), fetchedAt: fc ? fc.fetchedAt : null, nextGameweek: null };
  if (fc && fc.data) {
    fpl.nextGameweek = fc.data.nextGameweek;
    for (const t of fc.data.teams) {
      const k = keyOf(t.name);
      if (!espnTeams.has(k)) noteUnmapped('FPL', t.name, 'Premier League');
      fpl.byTeamKey.set(k, fc.data.players.filter((p) => p.teamId === t.id));
    }
  }

  // Europacuperna: bara matcher med ett engelskt lag, kopplade på ESPN:s
  // lag-id (samma id i alla ESPN:s turneringar). Ingår inte i `matches` – de
  // får ingen prognos och ska inte in i prognosmotorns underlag.
  const keyById = new Map([...espnTeams].map(([k, t]) => [t.espnId, k]));
  const europe = [];
  const europeFetchedAt = {};
  for (const c of EUROPE) {
    const cache = readCache(`espn_europe_${c.id}`);
    europeFetchedAt[c.id] = cache ? cache.fetchedAt : null;
    if (!cache || !cache.data) continue;
    for (const m of cache.data.matches) {
      const hk = keyById.get(m.home.espnId) || null;
      const ak = keyById.get(m.away.espnId) || null;
      if (hk || ak) europe.push({ ...m, comp: c.id, score90: regulationScore(m), hk, ak });
    }
  }
  europe.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  // Oddsen för de spelade Europamatcherna: det utländska lagets styrka i
  // formen (opponentStrength).
  const eo = readCache('espn_odds_europa');
  const europeOdds = (eo && eo.data && eo.data.byEvent) || {};

  const L = landData();
  const U = utlandData();

  return {
    matches,
    byId: new Map([...matches, ...L.land, ...U.utland].map((m) => [m.id, m])),
    ...L,
    ...U,
    espnTeams,
    teamLeague,
    fixturesFetchedAt,
    europe,
    europeOdds,
    europeFetchedAt,
    referees,
    fd,
    fdFixtures,
    understat,
    odds,
    standings,
    fpl,
    unmapped: [...unmapped.values()],
  };
}

// ---------- de utländska ligorna ----------

// Ligamatcherna utanför England som har stått på Stryktipset (UTLANDET i
// config/competitions.js) ligger i en egen lista, `utland`, utanför `matches`,
// som landskamperna. Lagen har nyckeln `utl:<ESPN-id>`, så att de aldrig
// blandas ihop med en engelsk klubb. utlandD är ligornas hela säsong i samma
// form som den här inläsningen, så att lagens ligaresultat, tabell, form, skott
// och xG räknas med samma funktioner som för de engelska (teamProfile). moten är
// de tidigare säsongernas matcher mellan två av årets lag.
function utlandData() {
  const ids = utlandIds();
  const matches = [];
  const espnTeams = new Map();
  const teamLeague = new Map();
  const fixturesFetchedAt = {};
  const standings = {};
  const fd = { nl: { rows: [], fetchedAt: null } };
  const moten = {};
  for (const c of UTLANDET) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    fixturesFetchedAt[c.id] = cache ? cache.fetchedAt : null;
    for (const m of (cache && cache.data && cache.data.matches) || []) {
      matches.push({ ...m, comp: c.id, score90: regulationScore(m), hk: `utl:${m.home.espnId}`, ak: `utl:${m.away.espnId}` });
      for (const t of [m.home, m.away]) {
        espnTeams.set(`utl:${t.espnId}`, t);
        teamLeague.set(`utl:${t.espnId}`, c.id);
      }
    }
    const st = readCache(`espn_standings_${c.id}`);
    const byTeam = new Map(((st && st.data && st.data.rows) || []).map((r) => [`utl:${r.espnId}`, r]));
    standings[c.id] = { byTeam, fetchedAt: st ? st.fetchedAt : null, size: byTeam.size };
    const fc = readCache(`fdcouk_${c.fdcouk}`);
    const rows = (fc && fc.data && fc.data.rows) || [];
    const lagen = fdLagen(rows, matches.filter((m) => m.comp === c.id));
    const byPair = new Map();
    for (const r of rows) {
      r.hk = lagen.get(r.HomeTeam) || null;
      r.ak = lagen.get(r.AwayTeam) || null;
      if (r.hk && r.ak) byPair.set(`${r.hk}|${r.ak}`, r);
    }
    fd[c.id] = { rows, byPair, fetchedAt: fc ? fc.fetchedAt : null, lastMatchDate: fc && fc.data ? fc.data.lastMatchDate : null };
    const mc = readCache(`fdcouk_moten_${c.fdcouk}`);
    moten[c.id] = {
      fetchedAt: mc && mc.data ? mc.fetchedAt : null,
      games: Object.entries((mc && mc.data && mc.data.seasons) || {}).flatMap(([season, rs]) => rs.map((r) => ({
        season, date: r.date, hk: lagen.get(r.HomeTeam) || null, ak: lagen.get(r.AwayTeam) || null, hg: r.FTHG, ag: r.FTAG,
      }))).filter((g) => g.hk && g.ak),
    };
  }
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const oc = readCache('stryktips_utland');
  const utlandOdds = { byEvent: (oc && oc.data && oc.data.byEvent) || {}, fetchedAt: oc ? oc.fetchedAt : null };
  return {
    utland: matches.filter((m) => ids.has(m.id)),
    utlandOdds,
    utlandD: {
      matches, espnTeams, teamLeague, fixturesFetchedAt, standings, utlandOdds,
      europe: [], europeOdds: {}, europeFetchedAt: {},
      fd,
      moten,
      understat: { byPair: new Map(), matches: [], fetchedAt: null },
      odds: { byEvent: {}, fetchedAt: null },
    },
  };
}

// Lagen hos football-data.co.uk ("Ath Madrid", "Ein Frankfurt") → nyckeln här,
// utan namnlista: samma lag spelar samma dagar och får samma resultat. Varje
// spelad match röstar på ESPN-lagen i de matcher som slutade likadant den dagen
// (eller dagen intill), och laget med klart flest röster är det rätta.
function fdLagen(rows, matches) {
  const dag = (iso, d) => new Date(Date.parse(`${iso.slice(0, 10)}T12:00Z`) + d * 86400000).toISOString().slice(0, 10);
  const perDag = new Map();
  for (const m of matches) {
    if (!m.completed || !m.score) continue;
    for (const d of [-1, 0, 1]) {
      const k = `${dag(m.kickoff, d)}|${m.score.home}–${m.score.away}`;
      if (!perDag.has(k)) perDag.set(k, []);
      perDag.get(k).push(m);
    }
  }
  const roster = new Map();
  const rosta = (namn, nyckel) => {
    if (!roster.has(namn)) roster.set(namn, new Map());
    roster.get(namn).set(nyckel, (roster.get(namn).get(nyckel) || 0) + 1);
  };
  for (const r of rows) {
    if (!r.date || r.FTHG == null || r.FTAG == null) continue;
    for (const m of perDag.get(`${r.date}|${r.FTHG}–${r.FTAG}`) || []) { rosta(r.HomeTeam, m.hk); rosta(r.AwayTeam, m.ak); }
  }
  const ut = new Map();
  const tagna = new Set();
  const ordning = [...roster].map(([namn, v]) => ({ namn, v: [...v].sort((a, b) => b[1] - a[1]) })).sort((a, b) => b.v[0][1] - a.v[0][1]);
  for (const { namn, v } of ordning) {
    const [forst, sedan] = v;
    if (forst[1] < 3 || (sedan && sedan[1] * 2 > forst[1]) || tagna.has(forst[0])) continue;
    ut.set(namn, forst[0]);
    tagna.add(forst[0]);
  }
  return ut;
}

// ---------- landskamperna ----------

// Landskamperna (INTERNATIONAL i config/competitions.js) ligger i en egen
// lista, `land`, utanför `matches`: de ska inte in i prognosmotorns underlag,
// lagstatistiken eller domarna. Lagen heter som på Stryktipset
// (config/landslag.js, `en` = ESPN:s namn) och har nyckeln `land:<ESPN-id>`, så
// att de aldrig blandas ihop med en klubb. Vänskapsmatcherna bara med ett
// europeiskt landslag.
function landData() {
  const europa = landEuropa() || new Set();
  const keep = (m) => europa.has(m.home.espnId) || europa.has(m.away.espnId);
  const land = [];
  const landFetchedAt = {};
  for (const c of INTERNATIONAL) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    landFetchedAt[c.id] = cache ? cache.fetchedAt : null;
    if (!cache || !cache.data) continue;
    for (const m of cache.data.matches) if (!c.europa || keep(m)) land.push(landMatch(m, c.id));
  }
  land.sort((a, b) => a.kickoff.localeCompare(b.kickoff));

  // Tidigare landskamper (VM, VM-kvalet, förra Nations League,
  // vänskapsmatcherna): formen och mötena.
  const hc = readCache('espn_land_historik');
  const landHist = [];
  for (const t of (hc && hc.data && hc.data.turneringar) || []) {
    for (const m of t.matches) {
      if (keep(m)) landHist.push({ ...landMatch(m, null), turnering: { namn: t.namn, short: t.short, slug: t.slug } });
    }
  }
  landHist.sort((a, b) => a.kickoff.localeCompare(b.kickoff));

  // Äldre landskamper (november 2021 – hösten 2024): bara för mötena.
  const mc = readCache('espn_land_moten');
  const landMoten = [];
  for (const t of (mc && mc.data && mc.data.turneringar) || []) {
    for (const m of t.matches) {
      if (keep(m)) landMoten.push({ ...landMatch(m, null), turnering: { namn: t.namn, short: t.short } });
    }
  }

  // Nations Leagues tabell, grupp för grupp ("Group B4" → "B4").
  const tc = readCache('espn_tabell_unl');
  const groups = ((tc && tc.data && tc.data.groups) || []).map((g) => {
    const id = grupp(g.name);
    return {
      id, name: id ? `Grupp ${id}` : g.name,
      rows: g.rows.map((r) => ({ ...r, key: `land:${r.espnId}`, name: svenskt(r.name), en: r.name })),
    };
  });
  const byKey = new Map();
  for (const g of groups) for (const r of g.rows) byKey.set(r.key, { group: g, row: r });
  const oc = readCache('espn_odds_land');
  return {
    landElo: landElo([...land, ...landHist, ...landMoten], groups),
    land,
    landHist,
    landFetchedAt,
    landHistFetchedAt: hc ? hc.fetchedAt : null,
    landMoten,
    landMotenFetchedAt: mc ? mc.fetchedAt : null,
    landTabell: { groups, byKey, fetchedAt: tc ? tc.fetchedAt : null },
    landOdds: { byEvent: (oc && oc.data && oc.data.byEvent) || {}, fetchedAt: oc ? oc.fetchedAt : null },
  };
}

// Landslagens Elo-tal (elo_landslag, eloratings.net) per nyckel: { rating,
// rank }. Lagen hittas på ESPN:s engelska namn bland Elo-listans namn och
// andra stavningar; ESPN:s egna former står i ELO_NAMN. byLeague: Elo-talen
// i varje liga i Nations League (A–D), starkast först, och alla europeiska
// lag (all) – skalan för motståndets styrka, som divisionen för klubbarna.
const ELO_NAMN = {
  'czech republic': 'Czechia', 'republic of ireland': 'Ireland', 'cape verde islands': 'Cape Verde',
  'china pr': 'China', 'congo dr': 'DR Congo', 'korea republic': 'South Korea', 'the gambia': 'Gambia',
  turkiye: 'Turkey',
};
const eloNorm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '');
function landElo(matcher, groups) {
  const c = readCache('elo_landslag');
  if (!c || !c.data || !c.data.lag) return null;
  const byName = new Map();
  for (const t of c.data.lag) for (const n of t.namn) if (!byName.has(eloNorm(n))) byName.set(eloNorm(n), t);
  const find = (en) => byName.get(eloNorm(ELO_NAMN[String(en || '').toLowerCase()] || en)) || null;
  const byKey = new Map();
  const add = (k, en) => {
    if (byKey.has(k)) return;
    const t = find(en);
    if (t) byKey.set(k, { rating: t.rating, rank: t.rank });
  };
  for (const m of matcher) { add(m.hk, m.home.en); add(m.ak, m.away.en); }
  for (const g of groups) for (const r of g.rows) add(r.key, r.en);
  const byLeague = new Map();
  const leagueOf = new Map();
  const all = [];
  for (const g of groups) {
    const l = g.id ? g.id[0] : null;
    for (const r of g.rows) {
      const e = byKey.get(r.key);
      if (!e) continue;
      all.push(e.rating);
      if (!l) continue;
      leagueOf.set(r.key, l);
      if (!byLeague.has(l)) byLeague.set(l, []);
      byLeague.get(l).push(e.rating);
    }
  }
  // (utan Nations Leagues tabell: alla lag i årets europeiska landskamper)
  if (!all.length) {
    for (const m of matcher) {
      if (m.comp !== 'unl' && m.comp !== 'emk') continue;
      for (const k of [m.hk, m.ak]) if (byKey.has(k) && !all.includes(byKey.get(k).rating)) all.push(byKey.get(k).rating);
    }
  }
  for (const rs of [all, ...byLeague.values()]) rs.sort((a, b) => b - a);
  return { byKey, byLeague, leagueOf, all, fetchedAt: c.fetchedAt };
}

// Motståndet i ett landslags formmatch, som opponentStrength för klubbarna:
// level 0–1 är Elo-skalans väntade resultat för motståndaren mot medianlaget
// i lagets egen liga i Nations League (lag utan liga: alla europeiska lag),
// efter Elo-talen just nu (eloDifficulty i src/strength.js). rank: platsen i
// världen. null när något av lagen saknar Elo-tal.
function landOpponentStrength(D, k, oppKey) {
  const E = D.landElo;
  const o = E && E.byKey.get(oppKey);
  if (!o) return null;
  const own = (E.leagueOf.has(k) && E.byLeague.get(E.leagueOf.get(k))) || E.all;
  return {
    level: own.length > 1 ? Math.round(100 * eloDifficulty(o.rating, median(own))) / 100 : null,
    rank: o.rank,
    of: null,
    league: null,
    by: 'elo',
  };
}

function landMatch(m, comp) {
  const lag = (t) => ({ ...t, name: svenskt(t.name), en: t.name });
  return {
    ...m, comp, home: lag(m.home), away: lag(m.away), score90: regulationScore(m),
    hk: `land:${m.home.espnId}`, ak: `land:${m.away.espnId}`,
  };
}

// "Group B4" → "B4"
function grupp(name) {
  const g = /\b([A-D]\d)\b/.exec(name || '');
  return g ? g[1] : null;
}

// Domarna: alla ligamatcher nivå 1–5 med domare och kort de senaste
// REF_SEASONS avslutade säsongerna (fdcouk_stats_*) och i år (fdcouk_*).
// Index per domare och per division, i datumordning, så att en match bara
// ser matcher före sin egen dag.
const REF_SEASONS = require('../config/competitions').HISTORY.referees.seasons;
const REF_MIN = 10;
const DIV_IDS = { E0: 'pl', E1: 'ch', E2: 'l1', E3: 'l2', EC: 'nl' };

function refereeIndex(fd) {
  const { SEASON } = require('../config/competitions');
  const byName = new Map();
  const byDiv = new Map();
  const fetchedAt = [];
  const add = (r, div) => {
    if (!r.Referee || r.HY == null || r.AY == null || r.FTHG == null) return;
    const x = {
      date: r.date, div,
      y: r.HY + r.AY, r: (r.HR || 0) + (r.AR || 0),
      f: r.HF != null && r.AF != null ? r.HF + r.AF : null,
      res: r.FTHG > r.FTAG ? 0 : r.FTHG === r.FTAG ? 1 : 2,
    };
    const name = r.Referee.trim().replace(/\s+/g, ' ');
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(x);
    if (!byDiv.has(div)) byDiv.set(div, []);
    byDiv.get(div).push(x);
  };
  for (const [code, div] of Object.entries(DIV_IDS)) {
    const st = readCache(`fdcouk_stats_${code}`);
    if (st && st.data) {
      fetchedAt.push(st.fetchedAt);
      const seasons = Object.keys(st.data.seasons).filter((c) => c !== SEASON.fdcouk).sort().slice(-REF_SEASONS);
      for (const c of seasons) for (const r of st.data.seasons[c]) add(r, div);
    }
    if (fd[div]) {
      fetchedAt.push(fd[div].fetchedAt);
      for (const r of fd[div].rows) add(r, div);
    }
  }
  for (const list of [...byName.values(), ...byDiv.values()]) list.sort((a, b) => a.date.localeCompare(b.date));
  return { byName, byDiv, seasons: REF_SEASONS, fetchedAt: fetchedAt.filter(Boolean).sort()[0] || null };
}

function refSummary(list) {
  const n = list.length;
  const sum = (fn) => list.reduce((t, x) => t + fn(x), 0);
  const withF = list.filter((x) => x.f != null);
  return {
    n,
    yellow: sum((x) => x.y) / n,
    red: sum((x) => x.r) / n,
    fouls: withF.length ? withF.reduce((t, x) => t + x.f, 0) / withF.length : null,
    home: list.filter((x) => x.res === 0).length / n,
    draw: list.filter((x) => x.res === 1).length / n,
    away: list.filter((x) => x.res === 2).length / n,
  };
}

// Domaren för en ligamatch (football-data.co.uk tillsätter namnet när
// oddsen läggs ut, fre/tis) och hans eller hennes matcher före matchdagen.
function refereeInfo(D, m, c, hk, ak) {
  if (c.type !== 'league') return { unknown: true, reason: 'Domare finns bara för ligamatcherna i de fria källorna.' };
  const key = `${hk}|${ak}`;
  const row = (m.completed ? D.fd[c.id].byPair.get(key) : null) || D.fdFixtures.byPair.get(key);
  if (!row || !row.Referee) {
    return { unknown: true, reason: m.completed ? 'Domaren saknas i källan för matchen.' : 'Domaren är inte utsedd än – football-data.co.uk lägger ut namnet med oddsen (fre/tis).' };
  }
  const name = row.Referee.trim().replace(/\s+/g, ' ');
  const date = m.kickoff.slice(0, 10);
  const before = (list) => (list || []).filter((x) => x.date < date);
  const mine = before(D.referees.byName.get(name));
  const div = before(D.referees.byDiv.get(c.id));
  const divs = {};
  for (const x of mine) divs[x.div] = (divs[x.div] || 0) + 1;
  const first = mine.length ? mine[0].date : null;
  const stats = mine.length ? refSummary(mine) : { n: 0 };
  const avg = div.length ? { ...refSummary(div), division: c.name } : null;
  // Ovanligt = mer än två standardfel från divisionens snitt, och bara från
  // REF_MIN matcher (samma gräns som domartabellen på sidan Statistik).
  const flags = {};
  if (avg && stats.n >= REF_MIN) {
    const sd = Math.sqrt(mine.reduce((t, x) => t + (x.y - stats.yellow) ** 2, 0) / (stats.n - 1));
    const zy = (stats.yellow - avg.yellow) / (sd / Math.sqrt(stats.n));
    flags.yellow = zy > 2 ? 'more' : zy < -2 ? 'less' : null;
    const zh = (stats.home - avg.home) / Math.sqrt((avg.home * (1 - avg.home)) / stats.n);
    flags.home = zh > 2 ? 'more' : zh < -2 ? 'less' : null;
  }
  return {
    unknown: false,
    name,
    min: REF_MIN,
    stats,
    flags,
    divisions: Object.entries(divs).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, short: competition(id).short, n })),
    avg,
    since: first,
    seasons: REF_SEASONS,
    source: { provider: 'football-data.co.uk', fetchedAt: D.referees.fetchedAt },
  };
}

// Ställningen efter 90 minuter. Går matchen till förlängning/straffar räknas
// den fram ur målhändelserna; stämmer händelserna inte mot slutresultatet
// är den okänd (null) – den gissas inte.
function regulationScore(m) {
  if (!m.completed || !m.score) return null;
  if (m.status === 'STATUS_FULL_TIME' || m.status === 'STATUS_FINAL') return { ...m.score };
  const goals = m.goals.filter((g) => !g.shootout);
  if (goals.some((g) => minuteOf(g.clock) == null)) return null;
  const h = goals.filter((g) => g.teamId === m.home.espnId);
  const a = goals.filter((g) => g.teamId === m.away.espnId);
  if (h.length !== m.score.home || a.length !== m.score.away) return null;
  const reg = (g) => minuteOf(g.clock) <= 90;
  return { home: h.filter(reg).length, away: a.filter(reg).length };
}

// "45'+2'" → 45, "90'+7'" → 90, "105'" → 105
function minuteOf(clock) {
  const m = /^(\d+)'/.exec(clock || '');
  return m ? Number(m[1]) : null;
}

// ---------- matchlista ----------

// Hela säsongens matcher i kompakt form. Sidan filtrerar själv (kommande /
// spelade, tävling, tidsfönster) i webbläsaren, så att urvalet alltid utgår
// från besökarens klocka och inte från när sajten byggdes.
function allMatches() {
  const D = load();
  return {
    oddsFetchedAt: D.odds.fetchedAt,
    matches: [...D.matches, ...D.land, ...D.utland].sort((a, b) => a.kickoff.localeCompare(b.kickoff)).map((m) => {
      const c = competition(m.comp);
      const o = oddsOf(D, m);
      return {
        id: m.id,
        comp: m.comp,
        kickoff: m.kickoff,
        round: roundLabel(m, c),
        status: m.status,
        completed: m.completed,
        home: m.home.name,
        away: m.away.name,
        score: m.score,
        score90: m.score90,
        shootout: m.shootout,
        odds: o ? [o.home, o.draw, o.away] : null,
      };
    }),
  };
}

function matchIds() {
  const D = load();
  return [...D.matches, ...D.land, ...D.utland].map((m) => m.id);
}

// ESPN:s odds för en match (landskamperna och de utländska ligamatcherna har
// egna hämtningar, som sparar oddsen också efter matchen).
function oddsOf(D, m) {
  if (isUtland(m.comp)) return D.utlandOdds.byEvent[m.id] || null;
  return (isIntl(m.comp) ? D.landOdds.byEvent[m.id] : null) || D.odds.byEvent[m.id] || null;
}

function summary(D, m) {
  const c = competition(m.comp);
  const o = oddsOf(D, m);
  return {
    id: m.id,
    comp: m.comp,
    compName: c.name,
    compShort: c.short,
    kickoff: m.kickoff,
    round: roundLabel(m, c),
    status: m.status,
    statusText: m.statusText,
    completed: m.completed,
    home: m.home.name,
    away: m.away.name,
    score: m.score,
    score90: m.score90,
    shootout: m.shootout,
    odds: o ? { home: o.home, draw: o.draw, away: o.away } : null,
  };
}

const ROUNDS = {
  'preliminary-round': 'Förberedande omgång',
  'first-round': 'Omgång 1',
  'second-round': 'Omgång 2',
  'third-round': 'Omgång 3',
  'fourth-round': 'Omgång 4',
  'fifth-round': 'Omgång 5',
  'sixth-round': 'Kvartsfinal',
  quarterfinals: 'Kvartsfinal',
  'quarter-finals': 'Kvartsfinal',
  semifinals: 'Semifinal',
  'semi-finals': 'Semifinal',
  final: 'Final',
};

function roundLabel(m, c) {
  // Landskamperna: gruppen (Nations League: "Grupp B4").
  if (c.type === 'intl') return grupp(m.group) ? `Grupp ${grupp(m.group)}` : null;
  if (c.type !== 'cup' || !m.round) return null;
  return ROUNDS[m.round] || m.round.replace(/-/g, ' ');
}

// ---------- matchunderlag ----------

// strength: modellens styrka för alla lag (src/strength.js) – motståndet i
// formen. Utan den saknar formen bara motståndets styrka.
function matchDetail(id, { strength = null } = {}) {
  const D = load();
  const m = D.byId.get(String(id));
  if (!m) return null;
  if (isIntl(m.comp)) return landDetail(D, m);
  if (isUtland(m.comp)) return utlandDetail(D, m);
  const c = competition(m.comp);
  const hk = m.hk;
  const ak = m.ak;
  const unknowns = [];

  const S = strengthIndex(D, strength);
  const home = teamProfile(D, hk, m.kickoff, S);
  const away = teamProfile(D, ak, m.kickoff, S);
  for (const [t, p] of [[m.home.name, home], [m.away.name, away]]) {
    if (!p.league) unknowns.push(`${t}: spelar inte i någon liga som källorna täcker – lagets styrka är okänd.`);
  }

  const odds = matchOdds(D, m, c, hk, ak);
  if (!odds.espn && !m.completed) {
    const daysAway = (new Date(m.kickoff).getTime() - Date.now()) / 86400000;
    odds.note = daysAway > ODDS_WINDOW_DAYS
      ? `Odds hämtas när det är högst ${ODDS_WINDOW_DAYS} dagar kvar till avspark.`
      : 'DraftKings (ESPN) har inga odds för matchen ännu.';
    unknowns.push(odds.note);
  } else if (m.completed && !odds.espn && !odds.fdOpen) {
    odds.note = 'inga odds från före avspark finns sparade för matchen';
  }
  if (c.type === 'cup') unknowns.push('Cupodds finns bara hos DraftKings via ESPN – ingen fri historik att jämföra med.');

  const squad = {
    home: squadInfo(D, hk, home.league),
    away: squadInfo(D, ak, away.league),
  };
  if (squad.home.unknown || squad.away.unknown) {
    unknowns.push('Skador och avstängningar: fri källa finns bara för Premier League (FPL).');
  }
  if (!m.completed) unknowns.push('Startelvor: publiceras först strax före avspark.');

  return {
    match: {
      ...summary(D, m),
      venue: m.venue,
      neutral: m.neutral,
      winner: m.winner,
      type: c.type,
      tierNote: c.type === 'cup' ? tierNote(home, away) : null,
    },
    prediction: null,
    odds,
    teams: { home, away },
    rows: sideBySide(home, away),
    squad,
    referee: refereeInfo(D, m, c, hk, ak),
    meetings: seasonMeetings(D, hk, ak, m),
    pastMeetings: pastMeetings(m),
    lastMeeting: lastMeeting(D, m, D.matches),
    unknowns,
  };
}

// Lagets säsong fram till (men inte med) avspark `before`.
function teamProfile(D, k, before, S = null) {
  const leagueId = D.teamLeague.get(k) || (inNationalLeague(D, k) ? 'nl' : null);
  const league = leagueId ? competition(leagueId) : null;
  const p = { key: k, league: league ? { id: league.id, name: league.name, tier: league.tier } : null };
  if (!league) return p;
  const eget = D.espnTeams.get(k);
  if (eget && eget.abbr) p.kod = eget.abbr;
  const beforeDate = before.slice(0, 10);

  // Resultat i ligan
  let results;
  let resultsSource;
  if (leagueId === 'nl') {
    results = D.fd.nl.rows
      .filter((r) => r.FTHG != null && r.date < beforeDate && (r.hk === k || r.ak === k))
      .map((r) => ({ date: r.date, home: r.hk === k, gf: r.hk === k ? r.FTHG : r.FTAG, ga: r.hk === k ? r.FTAG : r.FTHG }));
    resultsSource = { provider: 'football-data.co.uk', fetchedAt: D.fd.nl.fetchedAt };
  } else {
    results = D.matches
      .filter((m) => m.comp === leagueId && m.completed && m.score && m.kickoff < before
        && (m.hk === k || m.ak === k))
      .map((m) => {
        const isHome = m.hk === k;
        return { date: m.kickoff.slice(0, 10), home: isHome, gf: isHome ? m.score.home : m.score.away, ga: isHome ? m.score.away : m.score.home };
      });
    resultsSource = { provider: 'ESPN', fetchedAt: D.fixturesFetchedAt[leagueId] };
  }
  p.record = {
    all: record(results),
    home: record(results.filter((r) => r.home)),
    away: record(results.filter((r) => !r.home)),
    through: results.length ? results[results.length - 1].date : null,
    source: resultsSource,
  };
  // Målprofilen i ligan: hur ofta laget hållit nollan och inte gjort mål.
  p.goalProfile = {
    n: results.length,
    cleanSheets: results.filter((r) => r.ga === 0).length,
    blanks: results.filter((r) => r.gf === 0).length,
  };

  // Skott och xG (football-data.co.uk) – ligamatcher före avspark
  const fdLeague = D.fd[leagueId];
  if (fdLeague) {
    const rows = fdLeague.rows.filter((r) => r.FTHG != null && r.date < beforeDate
      && (r.hk === k || r.ak === k));
    const side = (r) => (r.hk === k ? ['H', 'A'] : ['A', 'H']);
    const avg = (fn) => mean(rows.map(fn).filter((x) => x != null));
    p.stats = {
      n: rows.length,
      shotsFor: avg((r) => r[side(r)[0] + 'S']),
      shotsAgainst: avg((r) => r[side(r)[1] + 'S']),
      sotFor: avg((r) => r[side(r)[0] + 'ST']),
      sotAgainst: avg((r) => r[side(r)[1] + 'ST']),
      xgFor: avg((r) => r[side(r)[0] + 'xG']),
      xgAgainst: avg((r) => r[side(r)[1] + 'xG']),
      xgN: rows.filter((r) => r.HxG != null).length,
      // Mål minus xG, summerat över matcherna med xG (plus = fler mål än
      // chanserna brukar ge).
      xgDiff: goalsMinusXg(rows.filter((r) => r.HxG != null && r.AxG != null).map((r) => {
        const [f, a] = side(r);
        return { gf: r[`FT${f}G`], ga: r[`FT${a}G`], xf: r[`${f}xG`], xa: r[`${a}xG`] };
      })),
      through: rows.length ? rows[rows.length - 1].date : null,
      source: { provider: 'football-data.co.uk', fetchedAt: fdLeague.fetchedAt },
    };
  }

  // xG från Understat (bara PL)
  if (leagueId === 'pl' && D.understat.matches.length && !D.understat.efter) {
    const ms = D.understat.matches.filter((m) => m.played && m.xg && m.kickoff < before && (m.hk === k || m.ak === k));
    p.understat = {
      n: ms.length,
      xgFor: mean(ms.map((m) => (m.hk === k ? m.xg.home : m.xg.away))),
      xgAgainst: mean(ms.map((m) => (m.hk === k ? m.xg.away : m.xg.home))),
      xgDiff: goalsMinusXg(ms.filter((m) => m.goals).map((m) => (m.hk === k
        ? { gf: m.goals.home, ga: m.goals.away, xf: m.xg.home, xa: m.xg.away }
        : { gf: m.goals.away, ga: m.goals.home, xf: m.xg.away, xa: m.xg.home }))),
      through: ms.length ? ms[ms.length - 1].kickoff.slice(0, 10) : null,
      source: { provider: 'Understat', fetchedAt: D.understat.fetchedAt },
    };
  }

  // Tabell (aktuell – ESPN ger ingen historisk tabell)
  const st = D.standings[leagueId];
  const row = st && st.byTeam.get(k);
  if (row) {
    p.table = {
      rank: row.rank, size: st.size, points: row.points, played: row.played, gd: row.gd,
      deductions: row.deductions || 0,
      source: { provider: 'ESPN', fetchedAt: st.fetchedAt },
    };
  }

  // Form: senaste matcherna i alla tävlingar före avspark (även Europa),
  // avgjorda på 90 minuter (straffavgjorda cupmatcher räknas som oavgjorda).
  // Motståndets styrka är modellens senaste skattning, inte den vid matchen
  // (som tabellen en ögonblicksbild); för lag utanför England räknas den ur
  // matchens odds.
  const cal = calendar(D, k);
  const xgSrc = xgSource(D, leagueId);
  const form = cal.filter((x) => x.completed && x.kickoff < before).map((x) => {
    const s = x.score90 || (x.status === 'STATUS_FULL_TIME' ? x.score : null);
    const gf = s ? (x.home ? s.home : s.away) : null;
    const ga = s ? (x.home ? s.away : s.home) : null;
    return {
      date: x.kickoff.slice(0, 10),
      comp: competition(x.comp).short,
      home: x.home,
      opponent: x.opponent,
      kod: x.kod || null,
      gf, ga,
      result: gf == null ? null : gf > ga ? 'V' : gf < ga ? 'F' : 'O',
      decided: x.shootout ? 'straffar' : x.status === 'STATUS_FINAL_AET' ? 'förlängning' : null,
      opp: opponentStrength(D, S, leagueId, k, x),
      xg: x.comp === leagueId && xgSrc ? xgSrc.of(x.home ? k : x.oppKey, x.home ? x.oppKey : k, x.home) : null,
      match: matchRef(x, competition(x.comp)),
      ...(x.m ? franLaget(utvisade(D, x.m), x.home) : {}),
    };
  });
  p.schedule = schedule(D, cal, before, leagueId);
  // Formen (fem) som förut, utan xG; de tio senaste med lagets och
  // motståndarnas xG i ligamatcherna (null i cuperna) och, sedan 2026-11-16,
  // motståndets styrka (xG-fliken i datorn). Med match (sedan 2026-12-28)
  // öppnar rutan i formen bladet om hur det gick (rum-matchblad.js). Motståndarens
  // förkortning (kod) och de utvisade (rott, src/utvisade.js) står också i formen.
  p.form = form.slice(-FORM_N).reverse().map(({ xg, match, rott, kod, ...x }) => x);
  p.senaste = form.slice(-SENASTE_N).reverse();
  // xG i ligan hittills, summerat, ur samma källa som matcherna ovan
  // (lagets och motståndarnas, n = matcher med xG).
  if (xgSrc) p.xg = xgSrc.season(k, before);
  return p;
}

// xG i ligan för ett lag: en källa per liga, som raden xG i Lagen sida vid
// sida (oneXg i app.js) – Understat i Premier League där den finns, annars
// football-data.co.uk. of(hk, ak, hemma) ger [lagets, motståndarnas] i en
// match, season(k, before) summan före avspark.
function xgSource(D, leagueId) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const fin = (x) => typeof x === 'number' && Number.isFinite(x);
  if (leagueId === 'pl' && D.understat.matches.length && !D.understat.efter) {
    const ok = (m) => m && m.played && m.xg && fin(m.xg.home) && fin(m.xg.away);
    return {
      of(hk, ak, home) {
        const m = hk && ak ? D.understat.byPair.get(`${hk}|${ak}`) : null;
        return ok(m) ? (home ? [r2(m.xg.home), r2(m.xg.away)] : [r2(m.xg.away), r2(m.xg.home)]) : null;
      },
      season(k, before) {
        const ms = D.understat.matches.filter((m) => ok(m) && m.kickoff < before && (m.hk === k || m.ak === k));
        const sum = (fn) => r2(ms.reduce((t, m) => t + fn(m), 0));
        return {
          n: ms.length,
          f: sum((m) => (m.hk === k ? m.xg.home : m.xg.away)),
          a: sum((m) => (m.hk === k ? m.xg.away : m.xg.home)),
          source: { provider: 'Understat', fetchedAt: D.understat.fetchedAt },
        };
      },
    };
  }
  const fd = D.fd[leagueId];
  if (!fd) return null;
  const ok = (r) => r && r.FTHG != null && fin(r.HxG) && fin(r.AxG);
  return {
    of(hk, ak, home) {
      const r = hk && ak ? fd.byPair.get(`${hk}|${ak}`) : null;
      return ok(r) ? (home ? [r2(r.HxG), r2(r.AxG)] : [r2(r.AxG), r2(r.HxG)]) : null;
    },
    season(k, before) {
      const rows = fd.rows.filter((r) => ok(r) && r.date < before.slice(0, 10) && (r.hk === k || r.ak === k));
      const sum = (fn) => r2(rows.reduce((t, r) => t + fn(r), 0));
      return {
        n: rows.length,
        f: sum((r) => (r.hk === k ? r.HxG : r.AxG)),
        a: sum((r) => (r.hk === k ? r.AxG : r.HxG)),
        source: { provider: 'football-data.co.uk', fetchedAt: fd.fetchedAt },
      };
    },
  };
}

// Lagets matcher i alla tävlingar som källorna har, i tidsordning: ligan och
// cuperna (ESPN), Europacuperna (ESPN) och – för lag i National League –
// ligaresultaten från football-data.co.uk (bara spelade, utan motståndare i
// ESPN:s namn). Cachad per inläsning.
function calendar(D, k) {
  if (!D.calendars) D.calendars = new Map();
  if (D.calendars.has(k)) return D.calendars.get(k);
  const out = [];
  const add = (m, europe) => {
    if (m.hk !== k && m.ak !== k) return;
    const home = m.hk === k;
    out.push({
      id: m.id, neutral: !!m.neutral,
      kickoff: m.kickoff, comp: m.comp, europe, home,
      opponent: home ? m.away.name : m.home.name, kod: (home ? m.away : m.home).abbr || null,
      oppKey: home ? m.ak : m.hk,
      completed: m.completed, status: m.status, score: m.score, score90: m.score90, shootout: m.shootout,
      ...(m.rott ? { m } : {}),
    });
  };
  for (const m of D.matches) add(m, false);
  for (const m of D.europe) add(m, true);
  if (!D.teamLeague.has(k) && inNationalLeague(D, k)) {
    for (const r of D.fd.nl.rows) {
      if (r.FTHG == null || (r.hk !== k && r.ak !== k)) continue;
      const home = r.hk === k;
      const score = { home: r.FTHG, away: r.FTAG };
      out.push({
        kickoff: `${r.date}T15:00Z`, comp: 'nl', europe: false, home, opponent: home ? r.AwayTeam : r.HomeTeam, oppKey: home ? r.ak : r.hk,
        completed: true, status: 'STATUS_FULL_TIME', score, score90: score, shootout: null,
      });
    }
  }
  out.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  D.calendars.set(k, out);
  return out;
}

// Det som behövs för att hämta matchens rapport i webbläsaren: ESPN:s id och
// ligakod, tävlingens namn, och avsparken, som matchen hittas på hos 365Scores.
// Avgjordes den efter 90 minuter följer slutresultatet och straffarna med
// (hemmalaget först). null för matcher som inte finns hos ESPN (National League).
function matchRef(x, c) {
  if (!x.id || !c || !c.espn) return null;
  const par = (s) => (s && s.home != null ? [s.home, s.away] : null);
  const over = x.shootout || x.status === 'STATUS_FINAL_AET';
  return {
    id: String(x.id), comp: x.comp || null, namn: c.name, espn: c.espn, kickoff: x.kickoff,
    ...(over ? { slut: par(x.score), straffar: par(x.shootout) } : {}),
  };
}

const SCHEDULE_DAYS = 14;
const INACTIVE = new Set(['STATUS_POSTPONED', 'STATUS_CANCELED', 'STATUS_ABANDONED']);
const dateDays = (a, b) => Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86400000);

// Schemat runt en match: förra matchen, nästa match och antalet matcher de
// senaste 14 dagarna före avspark. För en match längre fram räknas även
// matcher som är inlagda före den men inte spelade än – laget har spelat dem
// när det är dags. Uppskjutna och inställda räknas inte. Dagar räknas mellan
// matchdagarna (torsdag → söndag = 3). Nästa match är okänd för lag i
// National League – deras ligaprogram finns inte i källorna.
function schedule(D, cal, before, leagueId) {
  const brief = (x, days) => (x ? { date: x.kickoff.slice(0, 10), comp: competition(x.comp).short, compName: competition(x.comp).name, home: x.home, opponent: x.opponent, days, played: x.completed } : null);
  const past = cal.filter((x) => x.kickoff < before && (x.completed || !INACTIVE.has(x.status)));
  const last = past.length ? past[past.length - 1] : null;
  const next = leagueId === 'nl' ? null : cal.find((x) => x.kickoff > before && !INACTIVE.has(x.status)) || null;
  const from = Date.parse(before) - SCHEDULE_DAYS * 86400000;
  const recent = past.filter((x) => Date.parse(x.kickoff) >= from);
  const fetched = [...Object.values(D.fixturesFetchedAt), ...Object.values(D.europeFetchedAt)].filter(Boolean).sort();
  return {
    last: brief(last, last ? dateDays(last.kickoff, before) : null),
    next: brief(next, next ? dateDays(before, next.kickoff) : null),
    nextUnknown: leagueId === 'nl',
    recent: recent.length,
    recentEurope: recent.filter((x) => x.europe).length,
    windowDays: SCHEDULE_DAYS,
    source: { provider: 'ESPN, alla tävlingar inklusive Europacuperna', fetchedAt: fetched[0] || null },
  };
}

// Modellens styrka per lag och, per liga, ligans styrkor starkast först.
// National League är med (lagen där är motstånd i FA-cupen och har sin egen
// skala när de själva spelar), liksom nivån under den och det som behövs för
// att räkna ett utländskt lags styrka ur oddsen (src/strength.js).
function strengthIndex(D, strength) {
  if (!strength || !strength.list || !strength.list.length) return null;
  const rating = new Map(strength.list.map((t) => [t.key, t.rating]));
  const league = new Map(D.teamLeague);
  for (const t of strength.nl || []) {
    if (rating.has(t.key)) continue;
    rating.set(t.key, t.rating);
    league.set(t.key, 'nl');
  }
  const byLeague = new Map();
  for (const [k, r] of rating) {
    const l = league.get(k);
    if (!l) continue;
    if (!byLeague.has(l)) byLeague.set(l, []);
    byLeague.get(l).push(r);
  }
  for (const rs of byLeague.values()) rs.sort((a, b) => b - a);
  return {
    rating, byLeague, league,
    params: new Map(strength.list.filter((t) => t.a > 0 && t.b > 0).map((t) => [t.key, t])),
    under: strength.under != null ? strength.under : null,
    scale: strength.scale || null,
  };
}

// Motståndet i en formmatch: level 0–1 är motståndarens väntade resultat (vinst
// 1, oavgjort ½) mot medianlaget i den egna ligan på neutral plan (difficulty i
// src/strength.js) – 0,5 som medianlaget, och lag från andra divisioner och
// från utlandet på samma skala utan att fastna i ändarna – och platsen i sin
// egen liga efter modellens styrka (rank av of). k = det egna laget, x =
// matchen ur calendar().
//
// Styrkan kommer ur modellen för lagen i Premier League–National League. Lag
// under National League (FA-cupen) har nivåns gemensamma styrka, som i
// prognoserna (by: 'nivå'). Lag utanför England (Europacuperna) får styrkan
// ur matchens odds (by: 'odds'). null när styrkan är okänd: laget har för få
// matcher i modellen, eller Europamatchen saknar odds.
function opponentStrength(D, S, leagueId, k, x) {
  if (!S) return null;
  const oppKey = x.oppKey;
  let r = oppKey ? S.rating.get(oppKey) : null;
  let by = null;
  if (r == null && x.europe && !oppKey) {
    const o = x.id ? D.europeOdds[x.id] : null;
    r = o ? strengthFromOdds(S.scale, S.params.get(k), { home: x.home, neutral: x.neutral }, [o.home, o.draw, o.away]) : null;
    by = 'odds';
  } else if (r == null && oppKey && (x.comp === 'fac' || x.comp === 'lc') && !D.teamLeague.has(oppKey) && !inNationalLeague(D, oppKey)) {
    r = S.under;
    by = 'nivå';
  }
  if (r == null) return null;
  const own = S.byLeague.get(leagueId);
  const theirLeague = by ? null : S.league.get(oppKey);
  const theirs = theirLeague ? S.byLeague.get(theirLeague) : null;
  const ref = own && own.length > 1 ? median(own) : null;
  const level = ref == null ? null : difficulty(r - ref, S.scale);
  return {
    level: level == null ? null : Math.round(100 * level) / 100,
    rank: theirs ? theirs.indexOf(r) + 1 : null,
    of: theirs ? theirs.length : null,
    league: theirs ? competition(theirLeague).name : null,
    ...(by ? { by } : {}),
  };
}

function inNationalLeague(D, k) {
  return D.fd.nl.rows.some((r) => r.hk === k || r.ak === k);
}

function goalsMinusXg(rs) {
  if (!rs.length) return null;
  const sum = (fn) => rs.reduce((t, r) => t + fn(r), 0);
  return { n: rs.length, for: sum((r) => r.gf - r.xf), against: sum((r) => r.ga - r.xa) };
}

function record(rs) {
  const w = rs.filter((r) => r.gf > r.ga).length;
  const d = rs.filter((r) => r.gf === r.ga).length;
  const gf = rs.reduce((s, r) => s + r.gf, 0);
  const ga = rs.reduce((s, r) => s + r.ga, 0);
  return { n: rs.length, w, d, l: rs.length - w - d, gf, ga, points: 3 * w + d };
}

function mean(xs) {
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
}

// Rader för "lagen sida vid sida". Värden formateras här (en plats), null =
// okänt. Varje grupp bär sin källa och sitt datum.
// ---------- landskamperna: underlaget ----------

// Oddsen för en landskamp eller en utländsk ligamatch: bara DraftKings via ESPN.
// Saknas de står orsaken i note (och bland det okända före matchen).
function espnOdds(D, m, unknowns) {
  const odds = { espn: null, fdOpen: null, fdClose: null };
  const o = oddsOf(D, m);
  if (o) {
    odds.espn = {
      provider: o.provider, fetchedAt: o.fetchedAt,
      x12: [o.home, o.draw, o.away],
      total: o.totalLine != null ? { line: o.totalLine, over: o.over, under: o.under } : null,
    };
  } else if (!m.completed) {
    const daysAway = (Date.parse(m.kickoff) - Date.now()) / 86400000;
    odds.note = daysAway > ODDS_WINDOW_DAYS
      ? `Odds hämtas när det är högst ${ODDS_WINDOW_DAYS} dagar kvar till avspark.`
      : 'DraftKings (ESPN) har inga odds för matchen ännu.';
    unknowns.push(odds.note);
  } else {
    odds.note = 'inga odds från före avspark finns sparade för matchen';
  }
  return odds;
}

// Samma form som matchDetail, så att matchrutan och rummet visar en landskamp
// som en annan match. Det som bara finns för klubbarna (skott och xG, domaren,
// skadorna, modellens prognos) står som okänt med orsak.
function landDetail(D, m) {
  const home = landProfile(D, m.hk, m.kickoff, m.home);
  const away = landProfile(D, m.ak, m.kickoff, m.away);
  const unknowns = ['Landskamp: modellen räknar bara på lagen i England. Prognosen är marknadens – DraftKings odds via ESPN utan spelbolagets marginal.'];
  const odds = espnOdds(D, m, unknowns);
  const ingen = { unknown: true, reason: 'Ingen fri källa för landslagens skador och avstängningar.' };
  unknowns.push('Skador och avstängningar: ingen fri källa för landslagen.');
  if (!m.completed) unknowns.push('Startelvor: publiceras först strax före avspark.');
  return {
    match: {
      ...summary(D, m),
      venue: m.venue,
      neutral: m.neutral,
      winner: m.winner,
      type: 'intl',
      tierNote: null,
      group: grupp(m.group),
    },
    prediction: null,
    odds,
    teams: { home, away },
    rows: sideBySide(home, away, { land: true }),
    squad: { home: ingen, away: ingen },
    referee: { unknown: true, reason: 'Domare finns bara för ligamatcherna i de fria källorna.' },
    meetings: [],
    pastMeetings: landMeetings(D, m),
    lastMeeting: lastMeeting(D, m, D.land),
    unknowns,
  };
}

// ---------- de utländska ligorna: underlaget ----------

// En utländsk ligamatch i samma form som matchDetail. Ligan hittills, tabellen,
// formen, skotten, xG och mötena kommer ur ligans egen säsong (utlandD); skador,
// vila och domare finns bara för de engelska lagen och står som okända.
function utlandDetail(D, m) {
  const U = D.utlandD;
  const c = competition(m.comp);
  const home = teamProfile(U, m.hk, m.kickoff);
  const away = teamProfile(U, m.ak, m.kickoff);
  // (cuperna och Europaspelet hämtas inte för de här lagen, så vilan vore bara en gissning)
  delete home.schedule;
  delete away.schedule;
  const unknowns = [`${c.name}: modellen räknar bara på lagen i England. Prognosen är marknadens – DraftKings odds via ESPN utan spelbolagets marginal.`];
  const odds = espnOdds(D, m, unknowns);
  const ingen = { unknown: true, reason: 'Ingen fri källa för skador och avstängningar utanför Premier League.' };
  unknowns.push('Skador och avstängningar: fri källa finns bara för Premier League (FPL).');
  if (!m.completed) unknowns.push('Startelvor: publiceras först strax före avspark.');
  return {
    match: {
      ...summary(D, m),
      venue: m.venue,
      neutral: m.neutral,
      winner: m.winner,
      type: c.type,
      tierNote: null,
    },
    prediction: null,
    odds,
    teams: { home, away },
    rows: sideBySide(home, away),
    squad: { home: ingen, away: ingen },
    referee: { unknown: true, reason: 'Domare finns bara för de engelska ligamatcherna i de fria källorna.' },
    meetings: seasonMeetings(U, m.hk, m.ak, m),
    pastMeetings: utlandMeetings(U, m),
    lastMeeting: lastMeeting(U, m, U.matches),
    ligatabell: ligatabell(U, m.comp),
    unknowns,
  };
}

// Mötena i ligan de senaste MOTEN_AR åren före avspark (som pastMeetings för de
// engelska lagen), senaste först. null när de tidigare säsongerna inte är hämtade.
function utlandMeetings(U, m) {
  const M = U.moten[m.comp];
  if (!M || !M.fetchedAt) return null;
  const fran = motenFran(m.kickoff);
  const namn = new Map([[m.hk, m.home.name], [m.ak, m.away.name]]);
  const list = M.games.filter((g) => ((g.hk === m.hk && g.ak === m.ak) || (g.hk === m.ak && g.ak === m.hk)) && g.date >= fran && g.date < m.kickoff.slice(0, 10))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((g) => ({
      date: g.date,
      season: `20${g.season.slice(0, 2)}/${g.season.slice(2)}`,
      compShort: competition(m.comp).short,
      home: namn.get(g.hk),
      away: namn.get(g.ak),
      score: { home: g.hg, away: g.ag },
    }));
  return { list, first: fran, years: MOTEN_AR, source: { provider: `football-data.co.uk (${competition(m.comp).name})`, fetchedAt: M.fetchedAt } };
}

// Hela ligatabellen till matchbladets flik Tabellen: de utländska ligorna har
// ingen egen fil i data/teams/, som de engelska divisionerna.
function ligatabell(U, comp) {
  const st = U.standings[comp];
  if (!st || !st.size) return null;
  return {
    comp,
    name: competition(comp).name,
    teams: [...st.byTeam].map(([key, r]) => ({
      key, rank: r.rank, name: r.name, m: r.played, w: r.won, d: r.drawn, l: r.lost, gf: r.gf, ga: r.ga, gd: r.gd, pts: r.points, ded: r.deductions || 0,
    })),
    source: { provider: 'ESPN', fetchedAt: st.fetchedAt },
  };
}

// Ett landslag före avspark `before`: gruppen och tabellen i Nations League,
// Nations League hittills, formen i alla landskamper (också VM, kvalet och
// vänskapsmatcherna) och schemat. team = lagets post i matchen.
function landProfile(D, k, before, team) {
  const t = D.landTabell.byKey.get(k);
  const p = {
    key: k,
    league: { id: 'unl', name: t && t.group.id ? `Nations League, grupp ${t.group.id}` : 'Landslag', tier: null },
    land: { espnId: team.espnId, namn: team.name, en: team.en, kod: team.abbr || null, grupp: t ? t.group.id : null },
    kod: team.abbr || null,
  };
  const cal = landCalendar(D, k);
  const played = cal.filter((x) => x.completed && x.kickoff < before);
  const res = (x) => {
    const s = x.score90 || (x.status === 'STATUS_FULL_TIME' ? x.score : null);
    return s ? { date: x.kickoff.slice(0, 10), home: x.home, gf: x.home ? s.home : s.away, ga: x.home ? s.away : s.home } : null;
  };
  const results = played.filter((x) => x.comp === 'unl').map(res).filter(Boolean);
  p.record = {
    all: record(results),
    home: record(results.filter((r) => r.home)),
    away: record(results.filter((r) => !r.home)),
    through: results.length ? results[results.length - 1].date : null,
    source: { provider: 'ESPN', fetchedAt: D.landFetchedAt.unl },
  };
  p.goalProfile = {
    n: results.length,
    cleanSheets: results.filter((r) => r.ga === 0).length,
    blanks: results.filter((r) => r.gf === 0).length,
  };
  if (t) {
    p.table = {
      rank: t.row.rank, size: t.group.rows.length, points: t.row.points, played: t.row.played, gd: t.row.gd,
      deductions: t.row.deductions || 0, group: t.group.id,
      source: { provider: 'ESPN', fetchedAt: D.landTabell.fetchedAt },
    };
  }
  const form = played.map((x) => {
    const r = res(x);
    return {
      date: x.kickoff.slice(0, 10),
      comp: x.short,
      home: x.home,
      opponent: x.opponent,
      kod: x.kod || null,
      gf: r ? r.gf : null,
      ga: r ? r.ga : null,
      result: !r ? null : r.gf > r.ga ? 'V' : r.gf < r.ga ? 'F' : 'O',
      decided: x.shootout ? 'straffar' : x.status === 'STATUS_FINAL_AET' ? 'förlängning' : null,
      opp: landOpponentStrength(D, k, x.oppKey),
      match: matchRef(x, { espn: x.slug, name: x.name }),
      ...(x.m ? franLaget(utvisade(D, x.m), x.home) : {}),
    };
  });
  p.form = form.slice(-FORM_N).reverse().map(({ match, rott, kod, ...x }) => x);
  // (de tio senaste med motståndets styrka, sedan 2026-11-16: xG-fliken i datorn)
  p.senaste = form.slice(-SENASTE_N).reverse().map((x) => ({ ...x, xg: null }));
  const brief = (x, days) => (x ? { date: x.kickoff.slice(0, 10), comp: x.short, compName: x.name, home: x.home, opponent: x.opponent, days, played: x.completed } : null);
  const past = cal.filter((x) => x.kickoff < before && (x.completed || !INACTIVE.has(x.status)));
  const last = past.length ? past[past.length - 1] : null;
  const next = cal.find((x) => x.kickoff > before && !INACTIVE.has(x.status)) || null;
  const from = Date.parse(before) - SCHEDULE_DAYS * 86400000;
  p.schedule = {
    last: brief(last, last ? dateDays(last.kickoff, before) : null),
    next: brief(next, next ? dateDays(before, next.kickoff) : null),
    nextUnknown: false,
    recent: past.filter((x) => Date.parse(x.kickoff) >= from).length,
    recentEurope: 0,
    windowDays: SCHEDULE_DAYS,
    source: { provider: 'ESPN, landskamperna', fetchedAt: D.landFetchedAt.unl },
  };
  return p;
}

// Ett landslags matcher, i tidsordning: årets landskamper och de tidigare.
function landCalendar(D, k) {
  if (!D.landCalendars) D.landCalendars = new Map();
  if (D.landCalendars.has(k)) return D.landCalendars.get(k);
  const out = [];
  const add = (m, short, name, slug) => {
    if (m.hk !== k && m.ak !== k) return;
    const home = m.hk === k;
    out.push({
      id: m.id, neutral: !!m.neutral, kickoff: m.kickoff, comp: m.comp, short, name, slug, home,
      opponent: home ? m.away.name : m.home.name, kod: (home ? m.away : m.home).abbr || null, oppKey: home ? m.ak : m.hk,
      completed: m.completed, status: m.status, score: m.score, score90: m.score90, shootout: m.shootout,
      ...(m.rott ? { m } : {}),
    });
  };
  const seen = new Set();
  for (const m of D.land) {
    const c = competition(m.comp);
    seen.add(m.id);
    add(m, c.short, c.name, c.espn);
  }
  for (const m of D.landHist) if (!seen.has(m.id)) add(m, m.turnering.short, m.turnering.namn, m.turnering.slug);
  out.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  D.landCalendars.set(k, out);
  return out;
}

// Mötena mellan två landslag de senaste MOTEN_AR åren före avspark (i år, i
// de tidigare landskamperna från hösten 2024 och i de äldre från november
// 2021, espn_land_moten), senaste först, mål efter 90 minuter.
function landMeetings(D, m) {
  const fran = motenFran(m.kickoff);
  const seen = new Set();
  const par = (x) => (x.hk === m.hk && x.ak === m.ak) || (x.hk === m.ak && x.ak === m.hk);
  const list = [
    ...landCalendar(D, m.hk).filter((x) => x.oppKey === m.ak).map((x) => ({ id: x.id, kickoff: x.kickoff, short: x.short, home: x.home, completed: x.completed, s: x.score90 || x.score })),
    ...(D.landMoten || []).filter(par).map((x) => ({ id: x.id, kickoff: x.kickoff, short: x.turnering.short, home: x.hk === m.hk, completed: x.completed, s: x.score90 || x.score })),
  ]
    .filter((x) => x.completed && x.s && x.kickoff < m.kickoff && x.kickoff.slice(0, 10) >= fran && x.id !== m.id && !seen.has(x.id) && seen.add(x.id))
    .sort((a, b) => b.kickoff.localeCompare(a.kickoff))
    .map((x) => ({
      date: x.kickoff.slice(0, 10),
      season: x.kickoff.slice(0, 4),
      compShort: x.short,
      home: x.home ? m.home.name : m.away.name,
      away: x.home ? m.away.name : m.home.name,
      score: { home: x.s.home, away: x.s.away },
    }));
  const fetchedAt = [D.landHistFetchedAt, D.landMotenFetchedAt].filter(Boolean).sort()[0] || null;
  return { list, first: fran, years: MOTEN_AR, source: { provider: 'ESPN (landskamper från november 2021)', fetchedAt } };
}

// Första dagen i mötenas fönster: MOTEN_AR år före avspark.
function motenFran(kickoff) {
  const d = new Date(kickoff);
  d.setUTCFullYear(d.getUTCFullYear() - MOTEN_AR);
  return d.toISOString().slice(0, 10);
}

function sideBySide(h, a, { land = false } = {}) {
  const groups = [];
  const both = (fn) => [fn(h), fn(a)];
  const src = (p, key) => (p[key] ? p[key].source : null);

  groups.push({
    title: 'Liga',
    rows: [{ label: 'Spelar i', values: both((p) => (p.league ? `${p.league.name}${p.league.tier ? ` (nivå ${p.league.tier})` : ''}` : null)) }],
  });

  if (h.table || a.table) {
    groups.push({
      title: 'Tabell just nu',
      sources: [src(h, 'table'), src(a, 'table')],
      rows: [
        { label: 'Placering', values: both((p) => (p.table ? `${p.table.rank} av ${p.table.size}` : null)) },
        { label: 'Poäng', values: both((p) => (p.table ? `${p.table.points} på ${p.table.played}` : null)) },
        { label: 'Målskillnad', values: both((p) => (p.table ? signed(p.table.gd) : null)) },
        ...(h.table && h.table.deductions) || (a.table && a.table.deductions)
          ? [{ label: 'Poängavdrag', values: both((p) => (p.table ? String(p.table.deductions) : null)) }] : [],
      ],
    });
  }

  if (h.schedule || a.schedule) {
    const sc = (p) => p.schedule;
    const tag = (x) => (x ? `${x.days} (${x.comp})` : null);
    groups.push({
      title: 'Schemat',
      sources: [h.schedule && h.schedule.source, a.schedule && a.schedule.source],
      note: 'Dagar räknas mellan matchdagarna. Inom parentes: tävlingen för förra respektive nästa match.',
      rows: [
        { label: 'Dagar sedan förra matchen', values: both((p) => (sc(p) ? tag(sc(p).last) : null)) },
        { label: `Matcher senaste ${(h.schedule || a.schedule).windowDays} dagarna`, values: both((p) => (sc(p) ? `${sc(p).recent}${sc(p).recentEurope ? ` (${sc(p).recentEurope} i Europa)` : ''}` : null)) },
        { label: 'Dagar till nästa match', values: both((p) => (sc(p) && sc(p).next ? tag(sc(p).next) : sc(p) && !sc(p).nextUnknown ? 'ingen inlagd' : null)) },
      ],
    });
  }

  groups.push({
    title: land ? 'Nations League hittills' : 'Ligan hittills',
    sources: [src(h, 'record'), src(a, 'record')],
    through: [h.record && h.record.through, a.record && a.record.through],
    rows: [
      { label: 'Matcher', values: both((p) => (p.record ? String(p.record.all.n) : null)) },
      { label: 'V–O–F', values: both((p) => (p.record ? vof(p.record.all) : null)) },
      { label: 'Mål', values: both((p) => (p.record ? `${p.record.all.gf}–${p.record.all.ga}` : null)) },
      { label: 'Hemma V–O–F', values: both((p) => (p.record ? vof(p.record.home) : null)) },
      { label: 'Borta V–O–F', values: both((p) => (p.record ? vof(p.record.away) : null)) },
      { label: 'Mål per match', values: both((p) => (p.record && p.record.all.n ? `${dec(p.record.all.gf / p.record.all.n, 1)}–${dec(p.record.all.ga / p.record.all.n, 1)}` : null)) },
    ],
  });

  const gp = (p, key) => (p.goalProfile && p.goalProfile.n ? `${p.goalProfile[key]} av ${p.goalProfile.n}` : null);
  groups.push({
    title: land ? 'Målprofil i Nations League' : 'Målprofil i ligan',
    sources: [src(h, 'record'), src(a, 'record')],
    through: [h.record && h.record.through, a.record && a.record.through],
    rows: [
      { label: 'Hållit nollan', values: both((p) => gp(p, 'cleanSheets')) },
      { label: 'Inte gjort mål', values: both((p) => gp(p, 'blanks')) },
    ],
  });

  // Landslagen har inga skott eller xG i de fria källorna.
  if (land) return groups;

  // Mål mot xG: Understat för PL (etablerad leverantör), annars
  // football-data.co.uk.
  const xgd = (p) => (p.understat && p.understat.xgDiff) || (p.stats && p.stats.xgDiff) || null;
  groups.push({
    title: 'Skott och xG per match',
    sources: [src(h, 'stats'), src(a, 'stats')],
    through: [h.stats && h.stats.through, a.stats && a.stats.through],
    note: 'Gjorda–insläppta. xG från football-data.co.uk: leverantören är odokumenterad, finns bara 2026/27. '
      + 'Mål mot xG: mål minus xG i år, summerat – plus betyder fler mål än chanserna brukar ge, och sådant brukar jämna ut sig. '
      + (h.understat || a.understat
        ? 'Premier League räknas mot Understat, övriga mot football-data.co.uk.'
        : 'Alla räknas mot football-data.co.uk.'),
    rows: [
      { label: 'Skott', values: both((p) => pair(p.stats, 'shotsFor', 'shotsAgainst', 1)) },
      { label: 'Skott på mål', values: both((p) => pair(p.stats, 'sotFor', 'sotAgainst', 1)) },
      { label: 'xG (football-data)', values: both((p) => (p.stats && p.stats.xgN ? pair(p.stats, 'xgFor', 'xgAgainst', 2) : null)) },
      ...(h.understat || a.understat
        ? [{ label: 'xG (Understat)', values: both((p) => pair(p.understat, 'xgFor', 'xgAgainst', 2)) }] : []),
      { label: 'Gjorda mål mot xG', values: both((p) => (xgd(p) ? signedDec(xgd(p).for, 1) : null)) },
      { label: 'Insläppta mål mot xG', values: both((p) => (xgd(p) ? signedDec(xgd(p).against, 1) : null)) },
    ],
  });

  return groups;
}

function pair(o, a, b, d) {
  if (!o || o[a] == null || o[b] == null) return null;
  return `${dec(o[a], d)}–${dec(o[b], d)}`;
}

function vof(r) {
  return r.n ? `${r.w}–${r.d}–${r.l}` : '0 matcher';
}

function dec(x, d) {
  return x.toLocaleString('sv-SE', { minimumFractionDigits: d, maximumFractionDigits: d });
}

// +1,4 / −0,3 / ±0,0 (minustecken, inte bindestreck)
function signedDec(x, d) {
  const r = Number(x.toFixed(d));
  if (r === 0) return `±${dec(0, d)}`;
  return r > 0 ? `+${dec(r, d)}` : `−${dec(-r, d)}`;
}

function signed(x) {
  return x > 0 ? `+${x}` : String(x);
}

function tierNote(h, a) {
  const th = h.league && h.league.tier;
  const ta = a.league && a.league.tier;
  if (!th || !ta || th === ta) return null;
  return 'Lagen spelar i olika divisioner – deras ligastatistik är inte direkt jämförbar.';
}

// Odds för matchen. DraftKings (ESPN) för alla tävlingar; för ligamatcher
// även football-data.co.uk: öppningsodds (insamlade fre/tis) och – när
// matchen spelats – stängningsodds.
function matchOdds(D, m, c, hk, ak) {
  const out = { espn: null, fdOpen: null, fdClose: null };
  const o = D.odds.byEvent[m.id];
  if (o) {
    out.espn = {
      provider: o.provider, fetchedAt: o.fetchedAt,
      x12: [o.home, o.draw, o.away],
      total: o.totalLine != null ? { line: o.totalLine, over: o.over, under: o.under } : null,
    };
  }
  if (c.type === 'league') {
    // Spelad match: resultatfilen (öppning + stängning). Den uppdateras bara
    // ett par gånger i veckan – tills dess finns öppningsoddsen kvar i
    // fixtures.csv.
    const result = m.completed ? D.fd[c.id].byPair.get(`${hk}|${ak}`) : null;
    const fixture = D.fdFixtures.byPair.get(`${hk}|${ak}`);
    if (result) {
      out.fdOpen = fdOdds(result, '', D.fd[c.id].fetchedAt);
      out.fdClose = fdOdds(result, 'C', D.fd[c.id].fetchedAt);
    } else if (fixture) {
      out.fdOpen = fdOdds(fixture, '', D.fdFixtures.fetchedAt);
    }
  }
  return out;
}

function fdOdds(r, c, fetchedAt) {
  const tri = (p) => (r[`${p}${c}H`] != null ? [r[`${p}${c}H`], r[`${p}${c}D`], r[`${p}${c}A`]] : null);
  const res = {
    provider: 'football-data.co.uk',
    fetchedAt,
    avg: tri('Avg'),
    max: tri('Max'),
    betfair: tri('BFE'),
    total25: r[`Avg${c}>2.5`] != null ? { over: r[`Avg${c}>2.5`], under: r[`Avg${c}<2.5`] } : null,
  };
  return res.avg || res.betfair ? res : null;
}

function squadInfo(D, k, league) {
  if (!league || league.id !== 'pl') {
    return { unknown: true, reason: 'Ingen fri källa för skador och avstängningar utanför Premier League.' };
  }
  const players = D.fpl.byTeamKey.get(k);
  if (!players) return { unknown: true, reason: 'FPL-data saknas för laget.' };
  const STATUS = { i: 'skadad', s: 'avstängd', d: 'tveksam', n: 'ej uttagbar' };
  const out = players
    .filter((p) => STATUS[p.status])
    .sort((x, y) => (y.minutes || 0) - (x.minutes || 0))
    .map((p) => ({
      name: p.name,
      pos: p.pos,
      status: STATUS[p.status],
      chance: p.chanceNext,
      news: newsSv(p.news),
      since: p.newsAdded ? p.newsAdded.slice(0, 10) : null,
      minutes: p.minutes,
    }));
  return {
    unknown: false,
    players: out,
    source: { provider: 'Fantasy Premier League', fetchedAt: D.fpl.fetchedAt },
    note: D.fpl.nextGameweek ? `Status inför ${D.fpl.nextGameweek.name.replace('Gameweek', 'omgång')}.` : null,
  };
}

// Tidigare möten mellan lagen denna säsong (alla tävlingar).
function seasonMeetings(D, hk, ak, current) {
  return D.matches
    .filter((m) => m.id !== current.id && m.completed && m.kickoff < current.kickoff
      && ((m.hk === hk && m.ak === ak)
        || (m.hk === ak && m.ak === hk)))
    .map((m) => summary(D, m));
}

// Förra mötet (sedan 2026-11-15, önskemål från gänget: "var det en chansrik
// affär, vem hade mest bollinnehav, blev det många kort"): det senaste mötet
// mellan lagen i någon tävling högst FORRA_DAGAR före avspark, med lagens
// siffror ur 365Scores (s365_stats_<tävling>: xG, skott, skott på mål, stora
// chanser, bollinnehav och kort) och, för ligorna, ur football-data.co.uk när
// 365Scores saknar matchen (då utan bollinnehavet och chanserna). Lagens
// siffror står under matchens hemma- och bortalag; null = okänt. null när
// lagen inte har mötts det senaste halvåret.
const FORRA_DAGAR = 183;
const S365_COLS = { xg: 0, sh: 1, sot: 2, yc: 5, rc: 6, poss: 7, bc: 8 };
const FD_COLS = { xg: ['HxG', 'AxG'], sh: ['HS', 'AS'], sot: ['HST', 'AST'], yc: ['HY', 'AY'], rc: ['HR', 'AR'] };

function lastMeeting(D, m, pool) {
  const fran = Date.parse(m.kickoff) - FORRA_DAGAR * 86400000;
  const x = (pool || []).filter((y) => y.id !== m.id && y.completed && y.score && y.kickoff < m.kickoff
    && Date.parse(y.kickoff) >= fran
    && ((y.hk === m.hk && y.ak === m.ak) || (y.hk === m.ak && y.ak === m.hk))).pop();
  if (!x) return null;
  const s = x.score90 || x.score;
  return {
    id: x.id,
    comp: x.comp,
    compShort: competition(x.comp).short,
    kickoff: x.kickoff,
    home: x.home.name,
    away: x.away.name,
    neutral: !!x.neutral,
    venue: x.venue || null,
    ort: x.venueCity || null,
    score: { home: s.home, away: s.away },
    stats: meetingStats(D, x),
  };
}

// { home: {xg, sh, sot, bc, poss, yc, rc}, away: …, source } eller null
function meetingStats(D, x) {
  if (!D.s365) D.s365 = {};
  if (!(x.comp in D.s365)) {
    const c = readCache(`s365_stats_${x.comp}`);
    D.s365[x.comp] = c && c.data ? c.data.matches : null;
  }
  const e = D.s365[x.comp] && D.s365[x.comp][x.id];
  const tal = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  if (e && e.t) {
    const sida = (t) => {
      const r = e.t[String(t.espnId)];
      return r ? Object.fromEntries(Object.entries(S365_COLS).map(([k, i]) => [k, tal(r[i])])) : null;
    };
    const home = sida(x.home);
    const away = sida(x.away);
    if (home && away) return { home, away, source: '365Scores' };
  }
  const fd = D.fd[x.comp];
  const r = fd && fd.byPair.get(`${x.hk}|${x.ak}`);
  if (r && r.date && Math.abs(Date.parse(r.date) - Date.parse(x.kickoff)) < 3 * 86400000) {
    const sida = (j) => ({ ...Object.fromEntries(Object.entries(FD_COLS).map(([k, c]) => [k, tal(r[c[j]])])), bc: null, poss: null });
    return { home: sida(0), away: sida(1), source: 'football-data.co.uk' };
  }
  return null;
}

// Inbördes möten från tidigare säsonger (football-data.co.uk:s ligor och
// ESPN:s FA-cuphistorik, mål efter 90 minuter) de senaste MOTEN_AR åren före
// avspark, senaste först (till 2026-11-16 de sex senaste, hur gamla de än
// var). Indexeras en gång per inläst historik.
let pastIndex = null;

function pastMeetings(m) {
  const { history } = require('./modeldata'); // sent: modeldata kräver den här modulen
  const H = history();
  if (!pastIndex || pastIndex.H !== H) {
    const byPair = new Map();
    for (const g of H.games) {
      const k = [g.h, g.a].sort().join('|');
      if (!byPair.has(k)) byPair.set(k, []);
      byPair.get(k).push(g);
    }
    pastIndex = { H, byPair };
  }
  const names = new Map([[m.hk, m.home.name], [m.ak, m.away.name]]);
  const fran = motenFran(m.kickoff);
  const list = (pastIndex.byPair.get([m.hk, m.ak].sort().join('|')) || []).filter((g) => g.date >= fran && g.date < m.kickoff.slice(0, 10)).reverse().map((g) => ({
    date: g.date,
    season: `20${g.season.slice(0, 2)}/${g.season.slice(2)}`,
    compShort: competition(g.comp).short,
    home: names.get(g.h),
    away: names.get(g.a),
    score: { home: g.hg, away: g.ag },
  }));
  const fetchedAt = [H.fetchedAt.pl, H.fetchedAt.fac].filter(Boolean).sort()[0] || null;
  return { list, first: fran, years: MOTEN_AR, source: { provider: 'football-data.co.uk och ESPN (FA-cupen från 2021/22)', fetchedAt } };
}

function unmappedNames() {
  return load().unmapped;
}

module.exports = { allMatches, matchIds, matchDetail, unmappedNames, regulationScore, load, landCalendar };
