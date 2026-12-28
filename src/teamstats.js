'use strict';

// Lagstatistik per division (fliken Lag på sidan Statistik): tabellen ur
// ESPN och, ur årets football-data.co.uk-fil, xG, skott, hörnor, kort och
// marknaden – stängningsoddsens förväntade poäng och vad ett spel på laget
// hade gett. Poängen och krysschansen enligt chanserna räknas ur matchens
// xG (oberoende Poisson). Motståndet och lagets styrka kommer ur prognosmotorn.
// Beskrivande; inget här styr prognoserna.
//
// football-data.co.uk släpar ofta efter tabellen med en omgång. Tabellens
// kolumner (matcher, poäng, mål) är därför ESPN:s, och allt som räknas ur
// football-data.co.uk har ett eget antal matcher (n) och visas per match
// eller som skillnad inom samma matcher – aldrig blandat med tabellen.
// Saknas ESPN:s tabell räknas den ur football-data.co.uk (utan poängavdrag).
// Sidorna visar nivå 1–4, som prognosmotorn; National League är inte med.
//
// Hemma och borta (hb, sedan 2026-11-15, önskemål från gänget: "Tottenham
// hemma har 64 % bollinnehav i snitt, xG 2,2 och har tagit poäng mot lag som
// ligger över dem"): ligamatcherna hemma och borta för sig ur ESPN:s
// spelprogram (V-O-F och målen), xG ur football-data.co.uk, bollinnehavet
// ur 365Scores (s365_stats_<division>), och poängen mot lagen som står över
// respektive under laget i tabellen just nu.
//
// Nations League (teams/unl.json, sedan 2026-11-14) har samma fält: matcherna
// och tabellen ur ESPN (alla grupperna; rank är platsen i gruppen), lagens
// siffror per match ur 365Scores (s365_stats_unl) och oddsen ur DraftKings via
// ESPN (espn_odds_land) i stället för football-data.co.uk. Styrkan och
// motståndet saknas: prognosmotorn känner bara lagen i England.

const { COMPETITIONS, INTERNATIONAL, SEASON } = require('../config/competitions');
const { svenskt } = require('../config/landslag');
const { forkortning } = require('../config/forkortningar');
const { readCache } = require('./store');
const { keyOf, espnKey } = require('./teams');
const r1 = (x) => Math.round(x * 10) / 10;
const { scoreMatrix, outcomes } = require('./model');

const DIVS = COMPETITIONS.filter((c) => c.fdcouk);

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;

// Marknadens sannolikheter ur stängningsoddsen (bookmakernas snitt) med
// marginalen bortdragen proportionellt. Saknas stängningen används öppningen.
function market(r) {
  const close = [r.AvgCH, r.AvgCD, r.AvgCA];
  const open = [r.AvgH, r.AvgD, r.AvgA];
  const odds = close.every((x) => fin(x) && x > 1) ? close : open.every((x) => fin(x) && x > 1) ? open : null;
  if (!odds) return null;
  const inv = odds.map((x) => 1 / x);
  const sum = inv[0] + inv[1] + inv[2];
  return { p: inv.map((x) => x / sum), odds };
}

function blank(name) {
  return {
    name,
    n: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, cs: 0, fts: 0, o25: 0, btts: 0,
    xg: { n: 0, f: 0, a: 0, gf: 0, ga: 0, xp: 0, xd: 0, pts: 0, d: 0 },
    sh: { n: 0, f: 0, a: 0, of: 0, oa: 0 },
    cor: { n: 0, f: 0, a: 0 },
    fouls: { n: 0, f: 0, a: 0 },
    cards: { n: 0, y: 0, r: 0 },
    mkt: { n: 0, xp: 0, pts: 0, ret: 0, fav: 0 },
    opp: { n: 0, sum: 0 },
    serie: [],
  };
}

// En match ur lagets synvinkel. s = 'H' eller 'A'.
function add(e, r, s, strengthOf, oppKey) {
  const H = s === 'H';
  const gf = H ? r.FTHG : r.FTAG;
  const ga = H ? r.FTAG : r.FTHG;
  e.n++;
  if (gf > ga) e.w++; else if (gf === ga) e.d++; else e.l++;
  e.gf += gf;
  e.ga += ga;
  if (ga === 0) e.cs++;
  if (gf === 0) e.fts++;
  if (gf + ga > 2) e.o25++;
  if (gf > 0 && ga > 0) e.btts++;
  const own = (h, a) => (H ? r[h] : r[a]);
  const opp = (h, a) => (H ? r[a] : r[h]);
  if (fin(r.HxG) && fin(r.AxG)) {
    e.xg.n++;
    e.xg.f += own('HxG', 'AxG');
    e.xg.a += opp('HxG', 'AxG');
    e.xg.gf += gf;
    e.xg.ga += ga;
    // Vad matchens chanser brukar ge: väntade poäng och chansen till kryss.
    const [p1, px] = outcomes(scoreMatrix(Math.max(own('HxG', 'AxG'), 0.01), Math.max(opp('HxG', 'AxG'), 0.01), 0, 10)).x12;
    e.xg.xp += 3 * p1 + px;
    e.xg.xd += px;
    e.xg.pts += gf > ga ? 3 : gf === ga ? 1 : 0;
    if (gf === ga) e.xg.d++;
    // (matchen i serien för datorns kurva: datumet, lagets xG, motståndarens,
    // motståndaren och om laget spelade hemma, som serieAv gör om till vad
    // ett mittenlag brukar få i samma match)
    if (r.date) e.serie.push([r.date, r2(own('HxG', 'AxG')), r2(opp('HxG', 'AxG')), oppKey, H]);
  }
  if (fin(r.HS) && fin(r.AS) && fin(r.HST) && fin(r.AST)) {
    e.sh.n++;
    e.sh.f += own('HS', 'AS');
    e.sh.a += opp('HS', 'AS');
    e.sh.of += own('HST', 'AST');
    e.sh.oa += opp('HST', 'AST');
  }
  if (fin(r.HC) && fin(r.AC)) {
    e.cor.n++;
    e.cor.f += own('HC', 'AC');
    e.cor.a += opp('HC', 'AC');
  }
  if (fin(r.HF) && fin(r.AF)) {
    e.fouls.n++;
    e.fouls.f += own('HF', 'AF');
    e.fouls.a += opp('HF', 'AF');
  }
  if (fin(r.HY) && fin(r.HR) && fin(r.AY) && fin(r.AR)) {
    e.cards.n++;
    e.cards.y += own('HY', 'AY');
    e.cards.r += own('HR', 'AR');
  }
  const m = market(r);
  if (m) {
    const i = H ? 0 : 2;
    const j = H ? 2 : 0;
    e.mkt.n++;
    e.mkt.xp += 3 * m.p[i] + m.p[1];
    e.mkt.pts += gf > ga ? 3 : gf === ga ? 1 : 0;
    // En krona på laget att vinna, till stängningsoddset.
    if (gf > ga) e.mkt.ret += m.odds[i];
    if (m.p[i] > m.p[j]) e.mkt.fav++;
  }
  const os = strengthOf(oppKey);
  if (os != null) {
    e.opp.n++;
    e.opp.sum += os;
  }
}

// xG match för match (sedan 2026-11-18, datorns KURVAN i matchakten,
// användarens val B Oscilloskopet bland fyra skisser): [datum, lagets xG,
// motståndarens xG, vad ett mittenlag brukar skapa, vad det brukar släppa
// till] för varje match med xG, äldst först; null utan någon. De två sista
// (sedan 2026-11-19, användarens val B Mot ett mittenlag efter frågan om
// motståndets svårighet i kurvan) är modellens väntade mål för ett lag med
// divisionens snittanfall och snittförsvar mot samma motståndare, på samma
// plan: vantat(motståndare, hemma) ger dem. Utan vantat, eller när
// motståndaren saknas i modellen, har matchen bara de tre första fälten.
const iOrdning = (e) => [...e.serie].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
function serieAv(e, vantat) {
  if (!e.serie.length) return null;
  return iOrdning(e).map(([d, f, a, o, hemma]) => {
    const v = vantat && o != null ? vantat(o, hemma) : null;
    return v ? [d, f, a, r2(v[0]), r2(v[1])] : [d, f, a];
  });
}
// Motståndarna i samma matcher och ordning som serien, med tre bokstäver var
// (sedan 2026-12-28, raden under kurvan); null för en motståndare utan
// förkortning. koder: motståndarens nyckel → förkortningen.
function motAv(e, koder) {
  return e.serie.length ? iOrdning(e).map(([, , , o]) => koder.get(o) || null) : null;
}
// (lagens förkortningar ur ESPN:s spelprogram, som är det enda stället där
// divisionernas lag har dem; nyckel ger lagets nyckel i serien)
function koderAv(id, nyckel) {
  const fx = readCache(`espn_fixtures_${id}`);
  const ut = new Map();
  for (const m of (fx && fx.data && fx.data.matches) || []) {
    for (const t of [m.home, m.away]) if (t && t.name) ut.set(nyckel(t), forkortning(t.name, t.abbr));
  }
  return ut;
}

function divisionTeams(div, strengthAll) {
  const cur = readCache(`fdcouk_${div.fdcouk}`);
  if (!cur || !cur.data || !Array.isArray(cur.data.rows)) {
    return { comp: div.id, unknown: true, reason: 'Ingen matchstatistik hämtad än för divisionen.' };
  }
  const strength = new Map(((strengthAll && strengthAll.list) || []).map((t) => [t.key, t.rating]));
  const strengthOf = (k) => (strength.has(k) ? strength.get(k) : null);

  const byKey = new Map();
  const get = (name) => {
    const k = keyOf(name);
    if (!byKey.has(k)) byKey.set(k, blank(name));
    return [k, byKey.get(k)];
  };
  const rows = cur.data.rows.filter((r) => fin(r.FTHG) && fin(r.FTAG));
  for (const r of rows) {
    const [hk, h] = get(r.HomeTeam);
    const [ak, a] = get(r.AwayTeam);
    add(h, r, 'H', strengthOf, ak);
    add(a, r, 'A', strengthOf, hk);
  }

  // Tabellen: ESPN för de fyra ligorna, annars ur football-data.co.uk.
  const st = div.espn ? readCache(`espn_standings_${div.id}`) : null;
  const espnRows = st && st.data ? st.data.rows : null;
  let teams;
  const unmapped = [];
  if (espnRows) {
    const seen = new Set();
    teams = espnRows.map((x) => {
      const k = espnKey(x.name);
      seen.add(k);
      return {
        key: k,
        name: x.name,
        espnId: String(x.espnId),
        table: { rank: x.rank, m: x.played, w: x.won, d: x.drawn, l: x.lost, gf: x.gf, ga: x.ga, gd: x.gd, pts: x.points, ded: x.deductions || 0, note: x.note || null },
        e: byKey.get(k) || null,
      };
    });
    for (const [k, e] of byKey) if (!seen.has(k)) unmapped.push(e.name);
  } else {
    teams = [...byKey.entries()].map(([k, e]) => ({
      key: k,
      name: e.name,
      espnId: null,
      table: { m: e.n, w: e.w, d: e.d, l: e.l, gf: e.gf, ga: e.ga, gd: e.gf - e.ga, pts: 3 * e.w + e.d, ded: 0, note: null },
      e,
    }))
      .sort((x, y) => y.table.pts - x.table.pts || y.table.gd - x.table.gd || y.table.gf - x.table.gf || x.name.localeCompare(y.name));
    teams.forEach((t, i) => { t.table.rank = i + 1; });
  }

  // Motståndets styrka hittills, mot vad ett lag i divisionen möter i snitt
  // (alla andra lag en gång): + = tuffare program än snittet. Lagets egen
  // styrka visas mot divisionens snittlag.
  const ratings = teams.map((t) => strengthOf(t.key));
  const known = ratings.filter((x) => x != null);
  const total = known.reduce((s, x) => s + x, 0);
  // Kurvans mittenlag: modellen säger hemmalagets mål = anfall · bortalagets
  // försvar · hemmafördelen och bortalagets = anfall · hemmalagets försvar.
  // Mittenlaget har divisionens snittanfall och snittförsvar (geometriska
  // medel), och vantat ger dess mål mot motståndaren k, hemma eller borta.
  const ab = new Map(((strengthAll && strengthAll.list) || []).map((t) => [t.key, t]));
  const egna = [...byKey.keys()].map((k) => ab.get(k)).filter((t) => t && t.a > 0 && t.b > 0);
  const hf = strengthAll && strengthAll.scale ? strengthAll.scale.home : null;
  const gm = (f) => Math.exp(egna.reduce((s, t) => s + Math.log(f(t)), 0) / egna.length);
  const A0 = egna.length > 1 ? gm((t) => t.a) : null;
  const B0 = egna.length > 1 ? gm((t) => t.b) : null;
  const vantat = A0 && B0 && hf > 0
    ? (k, hemma) => { const o = ab.get(k); return o && o.a > 0 && o.b > 0 ? [A0 * o.b * (hemma ? hf : 1), o.a * B0 * (hemma ? 1 : hf)] : null; }
    : null;

  // (ett lag som bara finns hos football-data.co.uk får sina tre första bokstäver)
  const koder = koderAv(div.id, (t) => espnKey(t.name));
  for (const [k, e] of byKey) if (!koder.has(k)) koder.set(k, forkortning(e.name));

  const hb = hemmaBorta(div, teams, rows);
  const out = teams.map((t, i) => {
    const e = t.e;
    const own = ratings[i];
    const expOpp = own != null && known.length > 1 ? (total - own) / (known.length - 1) : null;
    return {
      key: t.key,
      name: t.name,
      espnId: t.espnId,
      ...t.table,
      str: own != null && known.length ? r2(own - total / known.length) : null,
      fd: e ? {
        n: e.n, w: e.w, d: e.d, l: e.l, gf: e.gf, ga: e.ga,
        cs: e.cs, fts: e.fts, o25: e.o25, btts: e.btts,
        xg: e.xg.n ? { n: e.xg.n, f: r2(e.xg.f), a: r2(e.xg.a), gf: e.xg.gf, ga: e.xg.ga, xp: r2(e.xg.xp), pts: e.xg.pts, xd: r2(e.xg.xd), d: e.xg.d } : null,
        sh: e.sh.n ? e.sh : null,
        cor: e.cor.n ? e.cor : null,
        fouls: e.fouls.n ? e.fouls : null,
        cards: e.cards.n ? e.cards : null,
        mkt: e.mkt.n ? { n: e.mkt.n, xp: r2(e.mkt.xp), pts: e.mkt.pts, ret: r2(e.mkt.ret), fav: e.mkt.fav } : null,
        opp: e.opp.n && expOpp != null ? r3(e.opp.sum / e.opp.n - expOpp) : null,
        serie: serieAv(e, vantat),
        mot: motAv(e, koder),
      } : null,
      hb: hb.get(t.key) || null,
    };
  });

  return {
    comp: div.id,
    name: div.name,
    season: SEASON.label,
    unknown: false,
    hasXg: out.some((t) => t.fd && t.fd.xg),
    source: {
      table: espnRows ? { provider: 'ESPN', fetchedAt: st.fetchedAt } : { provider: 'football-data.co.uk', fetchedAt: cur.fetchedAt },
      stats: { provider: 'football-data.co.uk', fetchedAt: cur.fetchedAt, last: cur.data.lastMatchDate || null, matches: rows.length, url: cur.data.sourceUrl || null },
      strength: strengthAll && strengthAll.fitThrough ? { fitThrough: strengthAll.fitThrough } : null,
    },
    unmapped,
    teams: out,
  };
}

// Hemma och borta per lag (nyckel → { h, b } eller saknas): n matcher,
// w-d-l, gf/ga, xg { n, f, a } (summor), poss { n, snitt i procent }, ovan
// och under { n, p } (poäng mot lag över respektive under i tabellen nu).
function hemmaBorta(div, teams, fdRows) {
  const fx = readCache(`espn_fixtures_${div.id}`);
  const st = readCache(`s365_stats_${div.id}`);
  const s365 = (st && st.data && st.data.matches) || {};
  const rank = new Map(teams.map((t) => [t.key, t.table.rank]));
  const fdBy = new Map(fdRows.map((r) => [`${keyOf(r.HomeTeam)}|${keyOf(r.AwayTeam)}`, r]));
  const tom = () => ({ n: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, xg: { n: 0, f: 0, a: 0 }, poss: { n: 0, s: 0 }, ovan: { n: 0, p: 0 }, under: { n: 0, p: 0 } });
  const acc = new Map();
  for (const m of (fx && fx.data ? fx.data.matches : [])) {
    if (!m.completed || !m.score || !fin(m.score.home) || !fin(m.score.away)) continue;
    const hk = espnKey(m.home.name);
    const ak = espnKey(m.away.name);
    if (!rank.has(hk) || !rank.has(ak)) continue;
    const r = fdBy.get(`${hk}|${ak}`);
    const s = s365[m.id] && s365[m.id].t;
    for (const [k, mot, H, lag] of [[hk, ak, true, m.home], [ak, hk, false, m.away]]) {
      if (!acc.has(k)) acc.set(k, { h: tom(), b: tom() });
      const e = acc.get(k)[H ? 'h' : 'b'];
      const gf = H ? m.score.home : m.score.away;
      const ga = H ? m.score.away : m.score.home;
      const p = gf > ga ? 3 : gf === ga ? 1 : 0;
      e.n++;
      if (gf > ga) e.w++; else if (gf === ga) e.d++; else e.l++;
      e.gf += gf;
      e.ga += ga;
      if (r && fin(r.HxG) && fin(r.AxG)) { e.xg.n++; e.xg.f += H ? r.HxG : r.AxG; e.xg.a += H ? r.AxG : r.HxG; }
      const rad = s && s[String(lag.espnId)];
      if (rad && fin(rad[7])) { e.poss.n++; e.poss.s += rad[7]; }
      const b = rank.get(mot) < rank.get(k) ? e.ovan : e.under;
      b.n++;
      b.p += p;
    }
  }
  const ut = (e) => ({
    n: e.n, w: e.w, d: e.d, l: e.l, gf: e.gf, ga: e.ga,
    xg: e.xg.n ? { n: e.xg.n, f: r2(e.xg.f), a: r2(e.xg.a) } : null,
    poss: e.poss.n ? { n: e.poss.n, v: r1(e.poss.s / e.poss.n) } : null,
    ovan: e.ovan, under: e.under,
  });
  return new Map([...acc].map(([k, x]) => [k, { h: ut(x.h), b: ut(x.b) }]));
}

// Nations League: en rad per spelad match i football-data.co.uks form (mål,
// xG, skott, hörnor, frisparkar, kort och stängningsoddsen), så att lagen räknas
// precis som divisionernas. Siffror som saknas lämnas tomma (okänt).
const UNL = INTERNATIONAL.find((c) => c.id === 'unl');
const STAT_COLS = [['HxG', 'AxG'], ['HS', 'AS'], ['HST', 'AST'], ['HC', 'AC'], ['HF', 'AF'], ['HY', 'AY'], ['HR', 'AR']];

function landTeams() {
  const fx = readCache('espn_fixtures_unl');
  const tab = readCache('espn_tabell_unl');
  if (!fx || !fx.data || !tab || !tab.data || !tab.data.groups.length) {
    return { comp: UNL.id, unknown: true, reason: 'Ingen matchdata hämtad än för Nations League.' };
  }
  const st = readCache('s365_stats_unl');
  const stats = (st && st.data && st.data.matches) || {};
  const od = readCache('espn_odds_land');
  const odds = (od && od.data && od.data.byEvent) || {};

  const byId = new Map();
  const get = (t) => {
    if (!byId.has(t.espnId)) byId.set(t.espnId, blank(svenskt(t.name)));
    return byId.get(t.espnId);
  };
  const none = () => null;
  const koder = koderAv(UNL.id, (t) => t.espnId);
  const played = fx.data.matches.filter((m) => m.completed && (m.score90 || m.score));
  let withStats = 0;
  let withOdds = 0;
  let last = null;
  for (const m of played) {
    const sc = m.score90 || m.score;
    const r = { FTHG: sc.home, FTAG: sc.away, date: m.kickoff ? String(m.kickoff).slice(0, 10) : null };
    const x = stats[m.id] && stats[m.id].t;
    const h = x && x[m.home.espnId];
    const a = x && x[m.away.espnId];
    if (h && a) {
      withStats++;
      STAT_COLS.forEach(([hk, ak], i) => { r[hk] = h[i]; r[ak] = a[i]; });
    }
    const o = odds[m.id];
    if (o && o.home && o.draw && o.away) {
      withOdds++;
      Object.assign(r, { AvgCH: o.home, AvgCD: o.draw, AvgCA: o.away });
    }
    if (!last || m.kickoff > last) last = m.kickoff;
    add(get(m.home), r, 'H', none, m.away.espnId);
    add(get(m.away), r, 'A', none, m.home.espnId);
  }

  // Grupperna i ordning (A1–D2), lagen i tabellens ordning.
  const teams = [];
  for (const g of tab.data.groups) {
    const grupp = (g.id || String(g.name || '').replace(/^Group\s+/i, '')) || null;
    for (const x of g.rows) {
      const e = byId.get(String(x.espnId)) || null;
      teams.push({
        key: espnKey(x.name),
        name: svenskt(x.name),
        en: x.name,
        espnId: String(x.espnId),
        grupp,
        liga: grupp ? grupp[0] : null,
        rank: x.rank, m: x.played, w: x.won, d: x.drawn, l: x.lost, gf: x.gf, ga: x.ga, gd: x.gd, pts: x.points, ded: x.deductions || 0, note: x.note || null,
        str: null,
        fd: e ? {
          n: e.n, w: e.w, d: e.d, l: e.l, gf: e.gf, ga: e.ga,
          cs: e.cs, fts: e.fts, o25: e.o25, btts: e.btts,
          xg: e.xg.n ? { n: e.xg.n, f: r2(e.xg.f), a: r2(e.xg.a), gf: e.xg.gf, ga: e.xg.ga, xp: r2(e.xg.xp), pts: e.xg.pts, xd: r2(e.xg.xd), d: e.xg.d } : null,
          sh: e.sh.n ? e.sh : null,
          cor: e.cor.n ? e.cor : null,
          fouls: e.fouls.n ? e.fouls : null,
          cards: e.cards.n ? e.cards : null,
          mkt: e.mkt.n ? { n: e.mkt.n, xp: r2(e.mkt.xp), pts: e.mkt.pts, ret: r2(e.mkt.ret), fav: e.mkt.fav } : null,
          opp: null,
          serie: serieAv(e),
          mot: motAv(e, koder),
        } : null,
      });
    }
  }
  const named = new Set(teams.map((t) => t.espnId));

  return {
    comp: UNL.id,
    name: UNL.name,
    season: SEASON.label,
    unknown: false,
    hasXg: teams.some((t) => t.fd && t.fd.xg),
    source: {
      table: { provider: 'ESPN', fetchedAt: tab.fetchedAt },
      stats: { provider: '365Scores', fetchedAt: st ? st.fetchedAt : null, last: last ? last.slice(0, 10) : null, matches: withStats, url: 'https://www.365scores.com/football' },
      odds: { provider: 'DraftKings via ESPN', fetchedAt: od ? od.fetchedAt : null, matches: withOdds },
      strength: null,
    },
    unmapped: [...byId.entries()].filter(([id]) => !named.has(String(id))).map(([, e]) => e.name),
    teams,
  };
}

// Filerna bygget skriver: teams/<division>.json för nivå 1–4 och
// teams/unl.json för Nations League.
function teamFiles(strength) {
  return [
    ...DIVS.map((d) => ({ path: `teams/${d.id}.json`, data: divisionTeams(d, strength) })),
    { path: `teams/${UNL.id}.json`, data: landTeams() },
  ];
}

module.exports = { teamFiles, divisionTeams, landTeams, market };
