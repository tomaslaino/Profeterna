'use strict';

// Register över alla nätverkskällor. Varje källa har eget hämtintervall
// (maxAgeHours) och en gräns för när datan räknas som gammal
// (staleAfterHours). Metadatan (leverantör, vad den ger, verifieringsdatum)
// visas i källtabellen – samma uppgifter som README:ns källtabell.

const { COMPETITIONS, NATIONAL_LEAGUE, EUROPE, INTERNATIONAL, UTLANDET, LANDSLAG_HISTORIK, LANDSLAG_MOTEN, SEASON, HISTORY, fdSeasonCode } = require('../config/competitions');
const espn = require('./fetchers/espn');
const fdcouk = require('./fetchers/fdcouk');
const understat = require('./fetchers/understat');
const fpl = require('./fetchers/fpl');
const viaplay = require('./fetchers/viaplay');
const youtube = require('./fetchers/youtube');
const elo = require('./fetchers/elo');
const fs = require('fs');
const path = require('path');
const { readCache, CACHE_DIR } = require('./store');
const { svenskt } = require('../config/landslag');
const { getJson } = require('./fetchers/http');
const kupongCfg = require('../config/kupong');

const VERIFIED = '2026-10-17';
const ODDS_WINDOW_DAYS = 7;
const EUROPE_ODDS_RETRY_DAYS = 7;

const SOURCES = [];

for (const c of COMPETITIONS) {
  SOURCES.push({
    id: `espn_fixtures_${c.id}`,
    provider: 'ESPN',
    short: 'ESPN',
    label: `Spelprogram och resultat – ${c.name}`,
    comps: [c.id],
    kinds: ['fixtures'],
    // Under en halvtimme, så att varje schemalagd körning (var 30:e min)
    // hämtar färska resultat.
    maxAgeHours: 0.4,
    staleAfterHours: 6,
    verified: VERIFIED,
    fetch: () => espn.fetchFixtures(c.espn, SEASON),
    summarize: (d) => {
      const played = d.matches.filter((m) => m.completed);
      return {
        n: d.matches.length,
        detail: d.matches.length ? `${played.length} spelade av ${d.matches.length}` : 'inga matcher publicerade än',
        latestData: played.length ? played[played.length - 1].kickoff.slice(0, 10) : null,
      };
    },
  });
}

// Europacuperna (ESPN): bara underlag om de engelska lagens schema – vila,
// matcher i veckan och formen. Ingen prognos görs för matcherna, och de ingår
// inte i prognosmotorns underlag. Kvalomgångarna hämtas för juli–augusti.
for (const c of EUROPE) {
  SOURCES.push({
    id: `espn_europe_${c.id}`,
    provider: 'ESPN',
    short: 'ESPN',
    label: `Spelprogram och resultat – ${c.name} (för vila och form)`,
    // Engelska lag i Europa spelar i PL och i cuperna.
    comps: ['pl', 'fac', 'lc'],
    kinds: ['europe'],
    maxAgeHours: 3,
    staleAfterHours: 24,
    verified: '2026-10-18',
    fetch: async () => {
      const [main, qual] = await Promise.all([
        espn.fetchFixtures(c.espn, SEASON),
        espn.fetchFixtures(c.qual, { ...SEASON, lastMonth: SEASON.firstMonth.replace(/-\d\d$/, '-08') }),
      ]);
      const matches = [...qual.matches, ...main.matches].sort((a, b) => a.kickoff.localeCompare(b.kickoff));
      return { matches, sourceUrl: main.sourceUrl };
    },
    summarize: (d) => {
      const played = d.matches.filter((m) => m.completed);
      return {
        n: d.matches.length,
        detail: d.matches.length ? `${played.length} spelade av ${d.matches.length}, alla lag` : 'inga matcher publicerade än',
        latestData: played.length ? played[played.length - 1].kickoff.slice(0, 10) : null,
      };
    },
  });
}

// Landskamperna (ESPN): spelprogram och resultat för Nations League, EM-kvalet
// och vänskapsmatcherna, som tävlingarna ovan. Vänskapsmatcherna gäller hela
// världen; sajten tar bara med dem där ett europeiskt landslag spelar
// (src/matches.js).
for (const c of INTERNATIONAL) {
  SOURCES.push({
    id: `espn_fixtures_${c.id}`,
    provider: 'ESPN',
    short: 'ESPN',
    label: `Spelprogram och resultat – ${c.name}${c.europa ? ' (hela världen; sajten visar de europeiska)' : ''}`,
    comps: [c.id],
    kinds: ['fixtures'],
    maxAgeHours: 0.4,
    staleAfterHours: 6,
    verified: '2026-11-13',
    fetch: () => espn.fetchFixtures(c.espn, SEASON),
    summarize: (d) => {
      const played = d.matches.filter((m) => m.completed);
      return {
        n: d.matches.length,
        detail: d.matches.length ? `${played.length} spelade av ${d.matches.length}` : 'inga matcher publicerade än',
        latestData: played.length ? played[played.length - 1].kickoff.slice(0, 10) : null,
      };
    },
  });
}

// De utländska ligorna (UTLANDET i config/competitions.js): hela spelprogrammet,
// för formen och ligan hittills, och tabellen. Sajten visar bara matcherna som
// har stått på en kupong (stryktips_utland nedan).
for (const c of UTLANDET) {
  SOURCES.push({
    id: `espn_fixtures_${c.id}`,
    provider: 'ESPN',
    short: 'ESPN',
    label: `Spelprogram och resultat – ${c.name} (för matcherna på Stryktipset)`,
    comps: [c.id],
    kinds: ['fixtures'],
    maxAgeHours: 0.4,
    staleAfterHours: 6,
    verified: '2027-01-02',
    fetch: () => espn.fetchFixtures(c.espn, SEASON),
    summarize: (d) => {
      const played = d.matches.filter((m) => m.completed);
      return {
        n: d.matches.length,
        detail: d.matches.length ? `${played.length} spelade av ${d.matches.length}` : 'inga matcher publicerade än',
        latestData: played.length ? played[played.length - 1].kickoff.slice(0, 10) : null,
      };
    },
  });
  SOURCES.push({
    id: `espn_standings_${c.id}`,
    provider: 'ESPN',
    short: 'ESPN',
    label: `Tabell – ${c.name}`,
    comps: [c.id],
    kinds: ['table'],
    maxAgeHours: 3,
    staleAfterHours: 24,
    verified: '2027-01-02',
    fetch: () => espn.fetchStandings(c.espn),
    summarize: (d) => ({ n: d.rows.length, detail: `${d.rows.length} lag` }),
  });
}

// De utländska ligornas statistik (football-data.co.uk, samma filer som de
// engelska divisionernas): årets skott, xG och kort per match, och resultaten de
// senaste fem säsongerna för mötena. Lagens namn skiljer sig från ESPN:s och
// knyts ihop på datum och resultat (fdLagen i src/matches.js).
for (const c of UTLANDET) {
  SOURCES.push({
    id: `fdcouk_${c.fdcouk}`,
    provider: 'football-data.co.uk',
    short: 'football-data',
    label: `Resultat, skott, kort och xG – ${c.name}`,
    comps: [c.id],
    kinds: ['stats', 'xg'],
    maxAgeHours: 12,
    staleAfterHours: 24 * 14,
    verified: '2027-01-02',
    fetch: () => fdcouk.fetchDivision(c.fdcouk, SEASON.fdcouk),
    summarize: (d) => ({ n: d.rows.length, detail: `${d.rows.length} matcher, ${d.rows.filter((r) => r.HxG != null).length} med xG`, latestData: d.lastMatchDate }),
  });
  const { last } = HISTORY.fdcouk;
  const codes = [];
  for (let y = last - HISTORY.utland.seasons + 1; y <= last; y++) codes.push(fdSeasonCode(y));
  SOURCES.push({
    id: `fdcouk_moten_${c.fdcouk}`,
    provider: 'football-data.co.uk',
    short: 'football-data',
    label: `Tidigare säsonger ${seasonLabel(last - HISTORY.utland.seasons + 1)}–${seasonLabel(last)} – ${c.name} (för mötena)`,
    comps: [c.id],
    kinds: ['history'],
    maxAgeHours: 24 * 30,
    staleAfterHours: 24 * 60,
    verified: '2027-01-02',
    fetch: () => fdcouk.fetchHistory(c.fdcouk, codes, ['Date', 'HomeTeam', 'AwayTeam', 'FTHG', 'FTAG']),
    summarize: (d) => {
      const n = Object.values(d.seasons).reduce((s, rows) => s + rows.length, 0);
      return { n, detail: `${Object.keys(d.seasons).length} säsonger, ${n} matcher` };
    },
  });
}

// De utländska ligamatcherna på Stryktipset: den öppna omgången ur
// kupongtjänsten (GET …/stryktipset – Svenska Spel svarar den, inte bygget),
// matcherna knutna till ESPN:s med tjänstens egna regler (linkDraw), och
// DraftKings odds för dem, som för landskamperna. Läser sin egen förra
// hämtning: en match som har stått på en kupong står kvar på sajten, och
// oddsen från före avspark ligger kvar efter den. Mellan två omgångar är
// ingen öppen, och då hämtas bara oddsen.
SOURCES.push({
  id: 'stryktips_utland',
  provider: 'ESPN (DraftKings)',
  short: 'DraftKings',
  label: 'Utländska ligamatcher på Stryktipset, med odds 1X2 och över/under',
  comps: UTLANDET.map((c) => c.id),
  kinds: ['odds'],
  maxAgeHours: 0.4,
  staleAfterHours: 24,
  verified: '2027-01-02',
  stage: 2,
  fetch: async () => {
    const now = Date.now();
    const prev = (readCache('stryktips_utland') || {}).data || {};
    const matcher = { ...(prev.matcher || {}) };
    const program = UTLANDET.flatMap((c) => ((readCache(`espn_fixtures_${c.id}`) || {}).data || { matches: [] }).matches.map((m) => ({ ...m, comp: c.id })));
    if (!program.length) throw new Error('inget spelprogram för de utländska ligorna i cachen än');
    const { linkDraw } = await import('../worker/stryktipset.mjs');
    const svar = await getJson(kupongCfg.endpoint.replace(/kupong$/, 'stryktipset'));
    if (!svar || !svar.ok) throw new Error((svar && svar.error) || 'kupongtjänsten gav inget svar');
    if (svar.omgang) {
      const lag = program.map((m) => ({ id: m.id, comp: m.comp, home: m.home.name, away: m.away.name, kickoff: m.kickoff }));
      for (const x of linkDraw(svar.omgang, lag)) if (x.m) matcher[x.m.id] = { comp: x.m.comp, nr: svar.omgang.nr };
    }
    const events = program
      .filter((m) => matcher[m.id] && Date.parse(m.kickoff) >= now - 3 * 86400000 && Date.parse(m.kickoff) <= now + ODDS_WINDOW_DAYS * 86400000)
      .map((m) => ({ slug: UTLANDET.find((c) => c.id === m.comp).espn, id: m.id }));
    const got = await espn.fetchOdds(events, { tolerant: true });
    return { matcher, byEvent: { ...(prev.byEvent || {}), ...got.byEvent }, requested: got.requested, missing: got.missing, failed: got.failed };
  },
  summarize: (d) => ({
    n: Object.keys(d.matcher).length,
    detail: `${Object.keys(d.matcher).length} matcher på kupongerna, ${Object.keys(d.byEvent).length} med odds`,
  }),
});

// Nations Leagues tabell: alla grupperna (A1–D2). Utan matcher räcker var
// tredje timme. Har ett lag fler färdigspelade matcher i spelprogrammet än i
// tabellen hämtas tabellen om vid varje körning tills ESPN har räknat in dem –
// så kommer den med inom en körning efter slutsignalen. stage 2: läser
// spelprogrammet efter att det har hämtats i samma körning.
SOURCES.push({
  id: 'espn_tabell_unl',
  provider: 'ESPN',
  short: 'ESPN',
  label: 'Tabell – Nations League, alla grupper',
  comps: ['unl'],
  kinds: ['table'],
  stage: 2,
  maxAgeHours: 3,
  staleAfterHours: 24,
  verified: '2026-11-13',
  due: (d) => tabellenSlapar(d),
  fetch: () => espn.fetchGroupStandings('uefa.nations'),
  summarize: (d) => ({ n: d.groups.length, detail: `${d.groups.length} grupper, ${d.groups.reduce((t, g) => t + g.rows.length, 0)} lag` }),
});

// Landslagens tidigare matcher (VM, VM-kvalet, förra Nations League och
// vänskapsmatcherna): formen och mötena inför landskamperna. Avslutade
// turneringar – en gång i veckan räcker.
SOURCES.push({
  id: 'espn_land_historik',
  provider: 'ESPN',
  short: 'ESPN',
  label: 'Landslagens tidigare matcher (för form och möten)',
  comps: INTERNATIONAL.map((c) => c.id),
  kinds: ['history'],
  maxAgeHours: 24 * 7,
  staleAfterHours: 24 * 30,
  verified: '2026-11-13',
  fetch: async () => {
    const turneringar = [];
    for (const t of LANDSLAG_HISTORIK) {
      turneringar.push({ slug: t.slug, namn: t.namn, short: t.short, matches: await espn.fetchPlayed(t.slug, t.months) });
    }
    return { turneringar, sourceUrl: 'https://www.espn.com/soccer/schedule/_/league/uefa.nations' };
  },
  summarize: (d) => {
    const n = d.turneringar.reduce((t, x) => t + x.matches.length, 0);
    return { n, detail: d.turneringar.map((x) => `${x.namn} ${x.matches.length}`).join(', ') };
  },
});

// Äldre landskamper, november 2021 – hösten 2024 (sedan 2026-11-16): bara
// för mötena, de senaste fem åren. Spelade turneringar som inte ändras – en
// gång i månaden räcker.
SOURCES.push({
  id: 'espn_land_moten',
  provider: 'ESPN',
  short: 'ESPN',
  label: 'Landslagens äldre matcher (för mötena de senaste fem åren)',
  comps: INTERNATIONAL.map((c) => c.id),
  kinds: ['history'],
  maxAgeHours: 24 * 30,
  staleAfterHours: 24 * 90,
  verified: '2026-11-16',
  fetch: async () => {
    const turneringar = [];
    for (const t of LANDSLAG_MOTEN) {
      turneringar.push({ slug: t.slug, namn: t.namn, short: t.short, matches: await espn.fetchPlayed(t.slug, t.months) });
    }
    return { turneringar, sourceUrl: 'https://www.espn.com/soccer/schedule/_/league/uefa.nations' };
  },
  summarize: (d) => {
    const n = d.turneringar.reduce((t, x) => t + x.matches.length, 0);
    return { n, detail: d.turneringar.map((x) => `${x.namn} ${x.matches.length}`).join(', ') };
  },
});

// Landslagens Elo-tal (sedan 2026-11-16): motståndets styrka i landslagens
// form och tio senaste, som modellens styrka för klubbarna. Ändras bara när
// landslagen spelar – en gång om dagen räcker.
SOURCES.push({
  id: 'elo_landslag',
  provider: 'World Football Elo Ratings',
  short: 'Elo',
  label: 'Landslagens Elo-tal (motståndets styrka)',
  comps: INTERNATIONAL.map((c) => c.id),
  kinds: ['strength'],
  maxAgeHours: 24,
  staleAfterHours: 24 * 14,
  verified: '2026-11-16',
  fetch: () => elo.fetchElo(),
  summarize: (d) => ({ n: d.lag.length, detail: `${d.lag.length} landslag, etta ${d.lag.find((x) => x.rank === 1) ? d.lag.find((x) => x.rank === 1).namn[0] : '–'}` }),
});

for (const c of COMPETITIONS.filter((x) => x.type === 'league')) {
  SOURCES.push({
    id: `espn_standings_${c.id}`,
    provider: 'ESPN',
    short: 'ESPN',
    label: `Tabell – ${c.name}`,
    comps: [c.id],
    kinds: ['table'],
    maxAgeHours: 3,
    staleAfterHours: 24,
    verified: VERIFIED,
    fetch: () => espn.fetchStandings(c.espn),
    summarize: (d) => ({ n: d.rows.length, detail: `${d.rows.length} lag` }),
  });
}

SOURCES.push({
  id: 'espn_odds',
  provider: 'ESPN (DraftKings)',
  short: 'DraftKings',
  label: `Odds 1X2 och över/under, matcher inom ${ODDS_WINDOW_DAYS} dagar`,
  comps: COMPETITIONS.map((c) => c.id),
  kinds: ['odds'],
  maxAgeHours: 6,
  staleAfterHours: 24,
  verified: VERIFIED,
  // Läser spelprogrammet ur cachen – körs därför i andra steget.
  stage: 2,
  fetch: () => {
    const events = upcomingEvents(ODDS_WINDOW_DAYS);
    if (events === null) throw new Error('inget spelprogram i cachen än');
    return espn.fetchOdds(events);
  },
  summarize: (d) => ({
    n: Object.keys(d.byEvent).length,
    detail: `${Object.keys(d.byEvent).length} av ${d.requested} matcher har odds`,
  }),
});

// Odds för landskamperna (DraftKings via ESPN): prognosen för dem är
// marknadens (src/forecast.js). Läser sin egen förra hämtning och behåller
// oddsen för spelade matcher – de ligger kvar i sammanfattningen efter
// matchen, så den sista hämtningen nära avspark står kvar. Frågar om alla
// europeiska landskamper från tre dagar bakåt till sju dagar fram, och en
// gång om varje tidigare spelad match i Nations League och EM-kvalet som
// saknar odds (lagens siffror mot oddsen, teams/unl.json; sedan 2026-11-14).
// En sådan match utan odds hos ESPN frågas inte om (utan).
SOURCES.push({
  id: 'espn_odds_land',
  provider: 'ESPN (DraftKings)',
  short: 'DraftKings',
  label: `Odds 1X2 och över/under, landskamperna inom ${ODDS_WINDOW_DAYS} dagar`,
  comps: INTERNATIONAL.map((c) => c.id),
  kinds: ['odds'],
  maxAgeHours: 2,
  staleAfterHours: 24,
  verified: '2026-11-13',
  stage: 2,
  fetch: async () => {
    const now = Date.now();
    const europa = landEuropa();
    if (!europa) throw new Error('inget spelprogram för Nations League i cachen än');
    const prev = readCache('espn_odds_land');
    const have = (prev && prev.data && prev.data.byEvent) || {};
    const utan = new Set((prev && prev.data && prev.data.utan) || []);
    const events = [];
    for (const c of INTERNATIONAL) {
      const cache = readCache(`espn_fixtures_${c.id}`);
      for (const m of (cache && cache.data && cache.data.matches) || []) {
        const t = Date.parse(m.kickoff);
        const nara = t >= now - 3 * 86400000 && t <= now + ODDS_WINDOW_DAYS * 86400000;
        const efter = !c.europa && m.completed && !have[m.id] && !utan.has(m.id);
        if (!nara && !efter) continue;
        if (c.europa && !europa.has(m.home.espnId) && !europa.has(m.away.espnId)) continue;
        events.push({ slug: c.espn, id: m.id, efter: !nara });
      }
    }
    const got = await espn.fetchOdds(events, { tolerant: true });
    const byEvent = { ...have, ...got.byEvent };
    for (const e of events) if (e.efter && !byEvent[e.id] && !got.failed.includes(e.id)) utan.add(e.id);
    return { byEvent, utan: [...utan], requested: got.requested, missing: got.missing, failed: got.failed };
  },
  summarize: (d) => ({
    n: Object.keys(d.byEvent).length,
    detail: `${Object.keys(d.byEvent).length} landskamper med odds (senast ${d.requested - d.missing - (d.failed || []).length} av ${d.requested})`,
  }),
});

// Odds för spelade Europamatcher med ett engelskt lag: ur dem räknas det
// utländska lagets styrka i formen (strengthFromOdds i src/strength.js) –
// modellen känner bara lagen i England. Läser sin egen förra hämtning, så att
// en match bara hämtas en gång; en match utan odds frågas om i en vecka
// efter avspark, sedan inte mer.
SOURCES.push({
  id: 'espn_odds_europa',
  provider: 'ESPN (DraftKings)',
  short: 'DraftKings',
  label: 'Odds 1X2 för spelade Europamatcher (motståndets styrka i formen)',
  comps: ['pl', 'fac', 'lc'],
  kinds: ['europe'],
  maxAgeHours: 3,
  staleAfterHours: 24,
  verified: '2026-11-12',
  // Läser spelprogrammen ur cachen – körs därför i andra steget.
  stage: 2,
  fetch: async () => {
    const all = playedEurope();
    if (all === null) throw new Error('inget spelprogram i cachen än');
    const prev = readCache('espn_odds_europa');
    const old = (prev && prev.data) || {};
    const ids = new Set(all.map((e) => e.id));
    const byEvent = Object.fromEntries(Object.entries(old.byEvent || {}).filter(([id]) => ids.has(id)));
    const without = new Set(old.missing || []);
    const now = Date.now();
    const ask = all.filter((e) => !byEvent[e.id]
      && (!without.has(e.id) || now - Date.parse(e.kickoff) < EUROPE_ODDS_RETRY_DAYS * 86400000));
    let got = await espn.fetchOdds(ask, { tolerant: true });
    if (ask.length && got.failed.length === ask.length) throw new Error('ESPN svarade inte för någon av matcherna');
    // De som inte svarade frågas en gång till (2026-11-12: 3 av 37 föll bort i
    // första försöket och svarade i det andra); annars väntar de till nästa
    // hämtning.
    if (got.failed.length) {
      const again = await espn.fetchOdds(ask.filter((e) => got.failed.includes(e.id)), { tolerant: true });
      got = { byEvent: { ...got.byEvent, ...again.byEvent }, failed: again.failed };
    }
    Object.assign(byEvent, got.byEvent);
    const asked = new Set(ask.filter((e) => !got.failed.includes(e.id)).map((e) => e.id));
    const missing = all.filter((e) => !byEvent[e.id] && (without.has(e.id) || asked.has(e.id))).map((e) => e.id);
    return { byEvent, missing, requested: all.length };
  },
  summarize: (d) => ({
    n: Object.keys(d.byEvent).length,
    detail: `${Object.keys(d.byEvent).length} av ${d.requested} matcher har odds`,
  }),
});

for (const c of [...COMPETITIONS.filter((x) => x.fdcouk), NATIONAL_LEAGUE]) {
  SOURCES.push({
    id: `fdcouk_${c.fdcouk}`,
    provider: 'football-data.co.uk',
    short: 'football-data',
    label: `Resultat, skott, kort, xG och odds – ${c.name}`,
    comps: [c.id],
    kinds: c.id === 'nl' ? ['stats', 'odds', 'referee'] : ['stats', 'xg', 'odds', 'referee'],
    maxAgeHours: 12,
    staleAfterHours: 48,
    verified: VERIFIED,
    fetch: () => fdcouk.fetchDivision(c.fdcouk, SEASON.fdcouk),
    summarize: (d) => ({
      n: d.rows.length,
      detail: `${d.rows.length} matcher`,
      latestData: d.lastMatchDate,
    }),
  });
}

// Tidigare säsonger (avslutade, ändras inte) – hämtas om en gång i månaden.
// Fallerar hämtningen behålls senaste kompletta historik.
for (const c of [...COMPETITIONS.filter((x) => x.fdcouk), NATIONAL_LEAGUE]) {
  const { first, last } = HISTORY.fdcouk;
  const codes = [];
  for (let y = first[c.fdcouk]; y <= last; y++) codes.push(fdSeasonCode(y));
  SOURCES.push({
    id: `fdcouk_hist_${c.fdcouk}`,
    provider: 'football-data.co.uk',
    short: 'football-data',
    label: `Tidigare säsonger ${seasonLabel(first[c.fdcouk])}–${seasonLabel(last)} – ${c.name}`,
    comps: [c.id],
    kinds: ['history'],
    maxAgeHours: 24 * 30,
    staleAfterHours: 24 * 60,
    verified: VERIFIED,
    fetch: () => fdcouk.fetchHistory(c.fdcouk, codes),
    summarize: (d) => {
      const n = Object.values(d.seasons).reduce((s, rows) => s + rows.length, 0);
      const last = d.seasons[Object.keys(d.seasons).sort().pop()] || [];
      return {
        n,
        detail: `${Object.keys(d.seasons).length} säsonger, ${n} matcher`,
        latestData: last.map((r) => r.date).sort().pop() || null,
      };
    },
  });
}

// Domarna (matchrutan): kort och frisparkar per domare de senaste avslutade
// säsongerna – samma filer som historiken ovan men med domaren. Egen cache,
// så att prognosmotorns och efterhandstestets underlag inte ändras. Årets
// domare kommer ur säsongens fil (fdcouk_<div>) och kommande matchers ur
// fdcouk_fixtures.
for (const c of [...COMPETITIONS.filter((x) => x.fdcouk), NATIONAL_LEAGUE]) {
  const { last } = HISTORY.fdcouk;
  const first = last - HISTORY.referees.seasons + 1;
  const codes = [];
  for (let y = first; y <= last; y++) codes.push(fdSeasonCode(y));
  SOURCES.push({
    id: `fdcouk_stats_${c.fdcouk}`,
    provider: 'football-data.co.uk',
    short: 'football-data',
    label: `Domare och kort ${seasonLabel(first)}–${seasonLabel(last)} – ${c.name}`,
    comps: [c.id],
    kinds: ['referee'],
    maxAgeHours: 24 * 30,
    staleAfterHours: 24 * 60,
    verified: VERIFIED,
    fetch: () => fdcouk.fetchHistory(c.fdcouk, codes, fdcouk.KEEP_STATS),
    // En äldre hämtning kan ha fler säsonger – bara de som används räknas.
    summarize: (d) => {
      const used = codes.filter((k) => d.seasons[k]);
      const n = used.reduce((s, k) => s + d.seasons[k].length, 0);
      return { n, detail: `${used.length} säsonger, ${n} matcher` };
    },
  });
}

{
  const { first, last, months } = HISTORY.espnFaCup;
  const bySeason = {};
  for (let y = first; y <= last; y++) {
    bySeason[fdSeasonCode(y)] = months.map((m) => `${Number(m) >= 7 ? y : y + 1}${m}`);
  }
  SOURCES.push({
    id: 'espn_hist_fac',
    provider: 'ESPN',
    short: 'ESPN',
    label: `Tidigare säsonger ${seasonLabel(first)}–${seasonLabel(last)} – FA Cup`,
    comps: ['fac'],
    kinds: ['history'],
    maxAgeHours: 24 * 30,
    staleAfterHours: 24 * 60,
    verified: VERIFIED,
    fetch: () => espn.fetchHistory('eng.fa', bySeason),
    summarize: (d) => {
      const n = Object.values(d.seasons).reduce((s, ms) => s + ms.length, 0);
      const last = d.seasons[Object.keys(d.seasons).sort().pop()] || [];
      return {
        n,
        detail: `${Object.keys(d.seasons).length} säsonger, ${n} matcher från första omgången`,
        latestData: last.length ? last[last.length - 1].kickoff.slice(0, 10) : null,
      };
    },
  });
}

SOURCES.push({
  id: 'fdcouk_fixtures',
  provider: 'football-data.co.uk',
  short: 'football-data',
  label: 'Kommande ligamatcher med odds och domare',
  comps: ['pl', 'ch', 'l1', 'l2', 'nl'],
  kinds: ['odds', 'referee'],
  maxAgeHours: 6,
  staleAfterHours: 48,
  verified: VERIFIED,
  fetch: () => fdcouk.fetchFixtures(['E0', 'E1', 'E2', 'E3', 'EC']),
  summarize: (d) => ({ n: d.rows.length, detail: `${d.rows.length} matcher` }),
});

SOURCES.push({
  id: 'understat_epl',
  provider: 'Understat',
  short: 'Understat',
  label: 'xG per match – Premier League',
  comps: ['pl'],
  kinds: ['xg'],
  maxAgeHours: 12,
  staleAfterHours: 48,
  verified: VERIFIED,
  fetch: () => understat.fetchLeague('EPL', SEASON.understat),
  summarize: (d) => {
    const played = d.matches.filter((m) => m.played);
    return {
      n: played.length,
      detail: `${played.length} matcher med xG`,
      latestData: played.length ? played.map((m) => m.kickoff).sort().pop().slice(0, 10) : null,
    };
  },
});

SOURCES.push({
  id: 'fpl',
  provider: 'Fantasy Premier League',
  short: 'FPL',
  label: 'Skador, speltid och xG per spelare – Premier League',
  comps: ['pl'],
  kinds: ['squad', 'players'],
  maxAgeHours: 3,
  staleAfterHours: 24,
  verified: VERIFIED,
  fetch: () => fpl.fetchBootstrap(),
  summarize: (d) => {
    const out = d.players.filter((p) => ['i', 's', 'd'].includes(p.status)).length;
    return { n: d.players.length, detail: `${d.players.length} spelare, ${out} skadade/tveksamma/avstängda` };
  },
});

// Höjdpunkterna (src/hojdpunkter.js): Viaplays gratis sammandrag. Läser sin
// egen förra hämtning, så att klipp som fallit ur Viaplays listor men ligger
// ute ändå finns kvar. Varje körning, så att ett nytt sammandrag syns inom en
// halvtimme.
SOURCES.push({
  id: 'viaplay_hojdpunkter',
  provider: 'Viaplay',
  short: 'Viaplay',
  label: 'Höjdpunkter – gratis sammandrag med reklam',
  comps: Object.keys(viaplay.PAGES),
  kinds: ['video'],
  maxAgeHours: 0.4,
  staleAfterHours: 24,
  verified: '2026-10-20',
  fetch: () => {
    const prev = readCache('viaplay_hojdpunkter');
    return viaplay.fetchClips(prev && prev.data, `${SEASON.firstMonth}-01`);
  },
  summarize: (d) => ({ n: d.clips.length, detail: `${d.clips.length} sammandrag` }),
});

// Höjdpunkterna på YouTube (src/hojdpunkter.js): klubbarnas och sändarnas
// kanaler (config/youtube.js), som spelas på sajten. Läser sin egen förra
// hämtning, eftersom kanalernas flöden bara har de 15 senaste klippen.
SOURCES.push({
  id: 'youtube_hojdpunkter',
  provider: 'YouTube',
  short: 'YouTube',
  label: 'Höjdpunkter – klubbarnas och sändarnas egna klipp',
  comps: COMPETITIONS.map((c) => c.id),
  kinds: ['video'],
  maxAgeHours: 0.4,
  staleAfterHours: 24,
  verified: '2026-10-20',
  fetch: () => {
    const prev = readCache('youtube_hojdpunkter');
    return youtube.fetchVideos(prev && prev.data, `${SEASON.firstMonth}-01`);
  },
  summarize: (d) => {
    const n = d.videos.filter(youtube.playable).length;
    return {
      n,
      detail: `${n} klipp ur ${d.channels - d.failed.length} kanaler` +
        (d.failed.length ? ` (${d.failed.length} svarade inte)` : ''),
    };
  },
});

// Lagsköldarna (Tabeller och matchbladet): bilderna sparas som filer i
// data/cache/skoldar/ (<id>.png och <id>-m.png för mörk botten) och kopieras
// till sajten av bygget; datan är indexet lagnamn → [ESPN-id, mörk finns].
// Lagen tas ur spelprogrammen, så att cupmotståndet också kommer med. En gång
// i veckan räcker: sköldar byts sällan.
SOURCES.push({
  id: 'espn_skoldar',
  provider: 'ESPN',
  short: 'ESPN',
  label: 'Lagsköldar och landslagens flaggor',
  comps: [...COMPETITIONS, ...INTERNATIONAL, ...UTLANDET].map((c) => c.id),
  kinds: ['crests'],
  maxAgeHours: 24 * 7,
  staleAfterHours: 24 * 30,
  verified: '2026-10-21',
  // (efter stryktips_utland, som säger vilka utländska lag som står på kupongen)
  stage: 3,
  fetch: async () => {
    const byId = skoldarLag();
    if (!byId.size) throw new Error('inget spelprogram i cachen än');
    return hamtaSkoldar(byId);
  },
  // Nya lag (landslagen när landskamperna kom in) hämtas direkt, inte först
  // när veckan har gått.
  due: (d) => {
    const kanda = new Set([...Object.keys(d.teams || {}), ...(d.missing || [])]);
    return [...skoldarLag().values()].some((t) => !kanda.has(t.name));
  },
  summarize: (d) => {
    const n = Object.keys(d.teams).length;
    return { n, detail: `${n} lag` + (d.missing.length ? `, ingen sköld för ${d.missing.join(', ')}` : '') };
  },
});

// Lagen som ska ha en sköld: alla i spelprogrammen, ESPN-id → {espnId, name}.
// Landslagen får flaggan, under det svenska namnet som sajten visar
// (config/landslag.js); vänskapsmatcherna bara med ett europeiskt lag.
function skoldarLag() {
  const byId = new Map();
  for (const c of COMPETITIONS) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    for (const m of (cache && cache.data && cache.data.matches) || []) {
      for (const t of [m.home, m.away]) if (t && t.espnId) byId.set(t.espnId, { espnId: t.espnId, name: t.name });
    }
  }
  const europa = landEuropa() || new Set();
  for (const c of INTERNATIONAL) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    for (const m of (cache && cache.data && cache.data.matches) || []) {
      if (c.europa && !europa.has(m.home.espnId) && !europa.has(m.away.espnId)) continue;
      for (const t of [m.home, m.away]) {
        if (t && t.espnId) byId.set(t.espnId, { espnId: t.espnId, name: svenskt(t.name), land: t.land || (t.abbr ? t.abbr.toLowerCase() : null) });
      }
    }
  }
  // (de utländska lagen: bara de som har stått på en kupong)
  const utland = utlandIds();
  for (const c of UTLANDET) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    for (const m of (cache && cache.data && cache.data.matches) || []) {
      if (!utland.has(m.id)) continue;
      for (const t of [m.home, m.away]) if (t && t.espnId) byId.set(t.espnId, { espnId: t.espnId, name: t.name });
    }
  }
  // (bara när spelprogrammen finns: utan dem hämtas inga sköldar alls, som förut)
  if (byId.size) for (const t of helgarderatsLag()) if (!byId.has(t.espnId)) byId.set(t.espnId, t);
  return byId;
}

// Lagen i Helgarderats nummer som inte står i spelprogrammen (2026-11-16, användarens önskemål: "Gör sköldar för de
// spanska klubbarna också", Eibar, Cádiz, Granada och Las Palmas i Europatipset): ett handskrivet matchblad har
// lagens ESPN-id i lagId, i samma ordning som lag, och skölden står under lagets namn på bladet.
// → [{espnId, name}]
function helgarderatsLag() {
  let ps = null;
  try {
    ps = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'poddsidor.json'), 'utf8'));
  } catch {
    return [];
  }
  return ((ps && ps.sidor) || []).flatMap((s) => (Array.isArray(s.lagId) && Array.isArray(s.lag)
    ? s.lagId.map((id, i) => (id && s.lag[i] ? { espnId: String(id), name: String(s.lag[i]) } : null)).filter(Boolean) : []));
}

async function hamtaSkoldar(byId) {
  const dir = path.join(CACHE_DIR, 'skoldar');
  fs.mkdirSync(dir, { recursive: true });
  const teams = {};
  const missing = [];
  for (const t of await espn.fetchCrests([...byId.values()])) {
    if (!t.light) { missing.push(t.name); continue; }
    fs.writeFileSync(path.join(dir, `${t.espnId}.png`), t.light);
    if (t.dark) fs.writeFileSync(path.join(dir, `${t.espnId}-m.png`), t.dark);
    teams[t.name] = [t.espnId, t.dark ? 1 : 0];
  }
  return { teams, missing: missing.sort(), sourceUrl: 'https://www.espn.com/soccer/teams/_/league/eng.1' };
}

// 2000 → "2000/01"
function seasonLabel(y) {
  return `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
}

// Kommande matcher (alla tävlingar) inom `days` dagar ur spelprogramscachen.
// null = inget spelprogram cachat än.
function upcomingEvents(days) {
  const now = Date.now();
  const until = now + days * 86400000;
  let any = false;
  const out = [];
  for (const c of COMPETITIONS) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    if (!cache || !cache.data) continue;
    any = true;
    for (const m of cache.data.matches) {
      const t = new Date(m.kickoff).getTime();
      if (!m.completed && t >= now - 3 * 3600000 && t <= until) out.push({ slug: c.espn, id: m.id });
    }
  }
  return any ? out : null;
}

// Spelade Europamatcher med minst ett engelskt ligalag, ur cachen (ESPN:s
// lag-id är samma i alla turneringar). Ligakoden för huvudturneringen svarar
// också för kvalmatcherna (verifierat 2026-11-12). null = inget spelprogram
// cachat än.
function playedEurope() {
  const english = new Set();
  let any = false;
  for (const c of COMPETITIONS.filter((x) => x.type === 'league')) {
    const cache = readCache(`espn_fixtures_${c.id}`);
    if (!cache || !cache.data) continue;
    any = true;
    for (const m of cache.data.matches) for (const t of [m.home, m.away]) if (t && t.espnId) english.add(t.espnId);
  }
  if (!any) return null;
  const out = [];
  for (const c of EUROPE) {
    const cache = readCache(`espn_europe_${c.id}`);
    for (const m of (cache && cache.data && cache.data.matches) || []) {
      if (m.completed && (english.has(m.home.espnId) || english.has(m.away.espnId))) out.push({ slug: c.espn, id: m.id, kickoff: m.kickoff });
    }
  }
  return out;
}

// De utländska ligamatcherna som sajten visar: de som har stått på en
// Stryktipskupong (stryktips_utland) och de på gängets sparade kuponger, så att
// en gammal kupong går att läsa också när källcachen har börjat om.
function utlandIds() {
  const c = readCache('stryktips_utland');
  const ids = new Set(Object.keys((c && c.data && c.data.matcher) || {}));
  try {
    for (const k of require('./coupons').readCoupons().coupons) for (const m of k.matches) ids.add(m.id);
  } catch (err) {
    console.error('[sources] kupongernas matcher:', err.message || err);
  }
  return ids;
}

// De europeiska landslagen: ESPN-id för alla lag i Nations League, ur
// cachen. null = inget spelprogram cachat än.
function landEuropa() {
  const cache = readCache('espn_fixtures_unl');
  if (!cache || !cache.data) return null;
  const ids = new Set();
  for (const m of cache.data.matches) for (const t of [m.home, m.away]) if (t && t.espnId) ids.add(t.espnId);
  return ids.size ? ids : null;
}

// Släpar Nations Leagues tabell efter spelprogrammet? Sant om något lag har
// fler färdigspelade gruppmatcher (med resultat) i spelprogrammet än i tabellen.
function tabellenSlapar(tabell) {
  const cache = readCache('espn_fixtures_unl');
  if (!cache || !cache.data || !tabell || !tabell.groups) return false;
  const spelade = new Map();
  for (const m of cache.data.matches) {
    // Bara gruppspelet: playoff och slutspel räknas inte i grupptabellen.
    if (!m.completed || !m.score || !m.group) continue;
    for (const t of [m.home, m.away]) if (t && t.espnId) spelade.set(t.espnId, (spelade.get(t.espnId) || 0) + 1);
  }
  return tabell.groups.some((g) => g.rows.some((r) => (spelade.get(r.espnId) || 0) > (r.played || 0)));
}

// Trupper och spelarstatistik per liga (src/playersources.js).
SOURCES.push(...require('./playersources').PLAYER_SOURCES);

module.exports = { SOURCES, VERIFIED, ODDS_WINDOW_DAYS, landEuropa, utlandIds };
