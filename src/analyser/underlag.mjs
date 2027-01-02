// Analyserna: underlaget som Claude får och sifferkontrollen. Ren kod utan
// beroenden (scripts/analyser/skriv.mjs).
//
// Underlaget är det matchvyn visar, med sidans precision: prognosens chanser
// som odds med två decimaler (ur hela procent, som på sidan), mål med en
// decimal, decimalkomma. Det är också facit för
// sifferkontrollen – ett tal som inte står här får inte stå i texten.

const TZ = 'Europe/Stockholm';
const fKickoff = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
});

// Hela procent som summerar till 100 (största rest) – samma regel som sidan.
export function pct3(ps) {
  const raw = ps.map((p) => p * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
}
const pct = (x) => Math.round(x * 100);
// Odds som på sidan (public/app.js): 1 / chansen med två decimaler och
// decimalkomma, så 58 % blir 1,72 – rättvisa odds, utan spelbolagets marginal.
// Från 100 och uppåt i hela tal.
export const fmtOdds = (o) => (o >= 100 ? String(Math.round(o)) : o.toFixed(2).replace('.', ','));
// Odds ur hela procent (0 % ger –), och ur en sannolikhet avrundad till hela procent.
export const pctOdds = (n) => (n ? fmtOdds(100 / n) : '–');
const oddsP = (x) => pctOdds(pct(x));
const dec = (x, d = 1) => (x == null ? '–' : x.toFixed(d).replace('.', ','));
const line = (x) => String(x).replace('.', ',');

function seasonOf(iso) {
  const y = Number(iso.slice(0, 4));
  const start = Number(iso.slice(5, 7)) >= 7 ? y : y - 1;
  return `${start}/${String(start + 1).slice(2)}`;
}

function marketMissing(d) {
  if (['cup', 'intl', 'utland'].includes(d.match.type)) return d.odds.note || 'DraftKings har inga odds för matchen';
  return 'football-data.co.uk har inga odds för matchen ännu (läggs ut fre/tis)';
}

// En landskamp (match.type 'intl', prognosen kind 'marknaden', landDetail i
// src/matches.js) har marknadens prognos i stället för modellens och varken xG,
// domare eller skador. Den får ett eget underlag, så att Claude aldrig får
// något som ser ut som modellens prognos.
export const arLandskamp = (d) => Boolean(d && ((d.match && d.match.type === 'intl') || (d.prediction && d.prediction.kind === 'marknaden')));

export function payloadOf(d) {
  if (arLandskamp(d)) return landPayloadOf(d);
  const m = d.match;
  const p = d.prediction;
  const H = m.home;
  const A = m.away;
  const trio = (v) => ({ [H]: v[0], Oavgjort: v[1], [A]: v[2] });
  const w = pct3(p.p);

  const match = { tävling: m.compName, säsong: seasonOf(m.kickoff) };
  if (m.round) match.omgång = m.round;
  match.avspark = `${fKickoff.format(new Date(m.kickoff))} svensk tid`;
  match.hemmalag = H;
  match.bortalag = A;
  if (m.venue) match.arena = m.venue;
  if (m.neutral) match['neutral plan'] = 'ja';
  if (m.tierNote) match.nivåer = m.tierNote;

  const prognos = {
    regelversion: p.rulesVersion,
    'skattad på matcher t.o.m.': p.fitThrough,
    '1X2 efter 90 minuter, odds': trio(w.map(pctOdds)),
  };
  // Större chans ger lägre odds, så spannet går från r[1] till r[0] – som på sidan.
  if (p.range) prognos['osäkerhet i lagens styrka, mittersta 80 %, odds'] = trio(p.range.map((r) => `${oddsP(r[1])}–${oddsP(r[0])}`));
  prognos['förväntade mål'] = { [H]: dec(p.goals[0]), [A]: dec(p.goals[1]) };
  prognos['över 2,5 mål, odds'] = oddsP(p.over25);
  prognos['båda lagen gör mål, odds'] = oddsP(p.btts);
  // Resultaten har små chanser, så oddsen räknas utan avrundning till procent.
  prognos['troligaste resultat, odds'] = p.scores.top.map((t) => `${t.home}–${t.away} (${fmtOdds(1 / t.p)})`);
  if (p.advance) {
    if (p.advance.home == null) {
      prognos['går vidare'] = `okänt – ${p.advance.reason || ''}`.trim();
    } else {
      const a = pct3([p.advance.home, p.advance.away]);
      const adv = { odds: { [H]: pctOdds(a[0]), [A]: pctOdds(a[1]) }, regel: p.advance.rule };
      const f = p.advance.firstLeg;
      if (f) adv['första mötet'] = `${f.home} ${f.score.home}–${f.score.away} ${f.away}`;
      prognos['går vidare'] = adv;
    }
  }
  prognos.lagdata = [p.teams.home, p.teams.away].map((t) => (t.basis === 'eget'
    ? `${t.name}: ${t.matches} matcher sedan ${t.since}, ${t.seasonMatches} i år`
    : `${t.name}: nivåsnitt, ${t.matches} FA-cupmatcher för lag under National League sedan ${t.since}`));
  if (p.notes && p.notes.length) prognos.noteringar = p.notes;

  // Steg för steg, som kortet "Vad drog åt vilket håll".
  let prev = null;
  const steg = (p.steps || []).map((x) => {
    const row = { steg: x.label };
    if (x.sub) row.detalj = x.sub;
    row['1X2, odds'] = pct3(x.p).map(pctOdds).join(' · ');
    if (prev) {
      const d1 = x.p[0] - prev.p[0];
      const d2 = x.p[2] - prev.p[2];
      const [team, dv] = d1 >= d2 ? [H, d1] : [A, d2];
      const v = Math.round(dv * 100);
      // Som staplarna på sidan: procentenheter på segerchansen.
      row['drar mot'] = v >= 1 ? `${team}, segerchansen +${v} ${v === 1 ? 'procentenhet' : 'procentenheter'}` : 'ingen märkbar effekt';
    }
    prev = x;
    return row;
  });

  const b = p.baselines;
  const mk = b.market;
  const baslinjer = {
    'ordning för 1X2': `${H} · oavgjort · ${A}`,
    oddsen: 'utan spelbolagens marginal (1 / chansen); lägre odds betyder större chans',
    modellen: w.map(pctOdds).join(' · '),
  };
  if (mk && mk.p) {
    const c = pct3(mk.p);
    baslinjer['(c) marknaden'] = { '1X2, odds': c.map(pctOdds).join(' · '), källa: `${mk.source}, ${mk.kind}` };
    if (mk.over25 != null) baslinjer['(c) marknaden']['över 2,5 mål, odds'] = oddsP(mk.over25);
    // Riktningen i ord, så att ingen skillnad behöver räknas fram ur oddsen.
    baslinjer['modellen mot marknaden'] = trio(w.map((x, i) => (x > c[i] ? 'lägre odds än marknaden (större chans)'
      : x < c[i] ? 'högre odds än marknaden (mindre chans)' : 'samma odds som marknaden')));
  } else {
    baslinjer['(c) marknaden'] = `okänt – ${marketMissing(d)}`;
  }
  baslinjer['(b) säsongens mål'] = b.season.p
    ? { '1X2, odds': pct3(b.season.p).map(pctOdds).join(' · '), underlag: `Poisson på årets matcher (${b.season.matches[0]} resp. ${b.season.matches[1]})` }
    : `okänt – ${b.season.reason}`;
  baslinjer['(a) naiv'] = b.naive.p
    ? { '1X2, odds': pct3(b.naive.p).map(pctOdds).join(' · '), underlag: `${b.naive.scope}, ${b.naive.seasons[0]}–${b.naive.seasons[1]}` }
    : `okänt – ${b.naive.reason}`;

  const out = { match, prognos, 'vad drog åt vilket håll': steg, 'mot baslinjerna': baslinjer };
  out.odds = oddsOf(d.odds);
  out.lagen = teamsOf(d, H, A);
  out.form = {
    förklaring: 'senaste 5 i alla tävlingar, nyast först; V/O/F avgjort på 90 minuter',
    [H]: formOf(d.teams.home),
    [A]: formOf(d.teams.away),
  };
  if (d.meetings && d.meetings.length) {
    out['möten i år'] = d.meetings.map((x) => `${x.kickoff.slice(0, 10)} ${x.compShort}: ${x.home} ${x.score.home}–${x.score.away} ${x.away}`);
  }
  const pm = d.pastMeetings;
  if (pm) {
    out['möten tidigare säsonger'] = pm.list.length
      ? pm.list.map((x) => `${x.date} (${x.season}) ${x.compShort}: ${x.home} ${x.score.home}–${x.score.away} ${x.away}`)
      : `inga möten i ligorna sedan ${pm.first} eller i FA-cupen sedan 2021/22`;
  }
  out['skador och avstängningar'] = { [H]: squadOf(d.squad.home), [A]: squadOf(d.squad.away) };
  const src = [d.squad.home, d.squad.away].find((s) => s.source);
  if (src) out['skador och avstängningar'].källa = `${src.source.provider}${src.note ? `, ${src.note}` : ''}`;
  out.okänt = d.unknowns;
  return out;
}

// Matchen i underlaget: samma fält för klubbmatcher och landskamper.
function matchOf(m) {
  const match = { tävling: m.compName, säsong: seasonOf(m.kickoff) };
  if (m.round) match.omgång = m.round;
  match.avspark = `${fKickoff.format(new Date(m.kickoff))} svensk tid`;
  match.hemmalag = m.home;
  match.bortalag = m.away;
  if (m.venue) match.arena = m.venue;
  if (m.neutral) match['neutral plan'] = 'ja';
  return match;
}

// Landskampen, och en utländsk ligamatch på Stryktipset (type 'utland', med ligan i stället
// för landskamperna i orden): marknadens prognos (spelbolagets odds utan marginal, målen ur en
// Poissonmodell som passar oddsen), tabellen och Nations League hittills, formen och
// de tio senaste landskamperna, schemat och mötena sedan hösten 2024. Inga steg,
// inga baslinjer och ingen modell – och skador, xG och domare står som okända.
function landPayloadOf(d) {
  const m = d.match;
  const p = d.prediction;
  const H = m.home;
  const A = m.away;
  const trio = (v) => ({ [H]: v[0], Oavgjort: v[1], [A]: v[2] });
  const match = matchOf(m);
  const utland = m.type === 'utland';
  match.slag = utland ? `ligamatch i ${m.compName}, utanför England` : 'landskamp';

  let prognos;
  if (p && p.status === 'ok' && Array.isArray(p.p)) {
    const w = pct3(p.p);
    const mk = p.baselines && p.baselines.market;
    prognos = {
      vems: 'marknadens, inte sajtens modell (modellen räknar bara på lagen i England)',
      källa: `${(mk && mk.source) || 'DraftKings via ESPN'}, utan spelbolagets marginal; lägre odds betyder större chans`,
      '1X2 efter 90 minuter, odds': trio(w.map(pctOdds)),
    };
    if (p.goals) prognos['förväntade mål, ur oddsen'] = { [H]: dec(p.goals[0]), [A]: dec(p.goals[1]) };
    if (p.over25 != null) prognos['över 2,5 mål, odds'] = oddsP(p.over25);
    if (p.btts != null) prognos['båda lagen gör mål, odds'] = oddsP(p.btts);
    if (p.scores && Array.isArray(p.scores.top)) prognos['troligaste resultat, odds'] = p.scores.top.map((t) => `${t.home}–${t.away} (${fmtOdds(1 / t.p)})`);
  } else {
    prognos = `okänt – ${(p && p.reason) || marketMissing(d)}`;
  }

  const out = { match, 'marknadens prognos': prognos };
  out.odds = oddsOf(d.odds || {});
  out.lagen = teamsOf(d, H, A);
  out.form = {
    förklaring: `senaste 5 ${utland ? 'ligamatcherna' : 'landskamperna'}, nyast först; V/O/F avgjort på 90 minuter`,
    [H]: formOf(d.teams.home),
    [A]: formOf(d.teams.away),
  };
  const senaste = (t) => (t.senaste || []).slice(5).map((x) => `${x.result || '?'} ${x.date} ${x.comp} ${x.home ? 'hemma' : 'borta'}${x.opponent ? ` mot ${x.opponent}` : ''} ${x.gf}–${x.ga}${x.decided ? ` (${x.decided})` : ''}`);
  if ((d.teams.home.senaste || []).length > 5 || (d.teams.away.senaste || []).length > 5) {
    out[utland ? 'ligamatcherna före dem' : 'landskamperna före dem'] = { förklaring: utland ? 'ligamatch 6–10 bakåt, nyast först' : 'landskamp 6–10 bakåt, nyast först (VM = världsmästerskapet, VMK = VM-kvalet, VSK = vänskapsmatch)', [H]: senaste(d.teams.home), [A]: senaste(d.teams.away) };
  }
  const nasta = (t) => (t.schedule && t.schedule.next && t.schedule.next.opponent ? `${t.schedule.next.date} ${t.schedule.next.compName || t.schedule.next.comp} ${t.schedule.next.home ? 'hemma' : 'borta'} mot ${t.schedule.next.opponent}` : null);
  if (nasta(d.teams.home) || nasta(d.teams.away)) out[utland ? 'nästa ligamatch' : 'nästa landskamp'] = { [H]: nasta(d.teams.home) || 'okänt', [A]: nasta(d.teams.away) || 'okänt' };
  const pm = d.pastMeetings;
  if (pm) {
    out['tidigare möten'] = pm.list && pm.list.length
      ? pm.list.map((x) => `${x.date} ${x.compShort}: ${x.home} ${x.score.home}–${x.score.away} ${x.away}`)
      : `inga möten i landskamper sedan ${pm.first}`;
  }
  const okand = (s) => (s && !s.unknown ? squadOf(s) : `okänt – ${(s && s.reason) || 'ingen fri källa för lagens skador och avstängningar'}`);
  out['skador och avstängningar'] = { [H]: okand(d.squad && d.squad.home), [A]: okand(d.squad && d.squad.away) };
  if (utland) {
    const moten = [...(d.meetings || []).filter((x) => x.score).map((x) => ({ ...x, date: x.kickoff.slice(0, 10) })), ...((pm && pm.list) || [])];
    out['tidigare möten'] = moten.length ? moten.map((x) => `${x.date} ${x.compShort}: ${x.home} ${x.score.home}–${x.score.away} ${x.away}`)
      : pm ? `inga möten i ligan sedan ${pm.first}` : 'okänt';
  }
  const harSkott = utland && [d.teams.home, d.teams.away].every((t) => t.stats && t.stats.n);
  out.okänt = [...(d.unknowns || []), ...(harSkott ? [] : [`xG och skott: finns inte för ${utland ? 'lagen' : 'landslagen'} i de fria källorna.`]), 'Domaren: okänd.'];
  return out;
}

function oddsOf(o) {
  const rows = [];
  const x12 = (v) => v.map((x) => dec(x, 2)).join(' · ');
  const ou = (t) => `över/under ${line(t.line)} mål ${dec(t.over, 2)} / ${dec(t.under, 2)}`;
  if (o.espn) rows.push(`${o.espn.provider} via ESPN: ${x12(o.espn.x12)}${o.espn.total ? `; ${ou(o.espn.total)}` : ''}`);
  for (const [label, s] of [['öppning', o.fdOpen], ['stängning', o.fdClose]]) {
    if (!s) continue;
    if (s.avg) rows.push(`football-data.co.uk, snitt ${label}: ${x12(s.avg)}${s.total25 ? `; ${ou({ line: 2.5, ...s.total25 })}` : ''}`);
    if (s.betfair) rows.push(`football-data.co.uk, Betfair Exchange ${label}: ${x12(s.betfair)}`);
  }
  return rows.length ? rows : `okänt – ${o.note || 'inga odds hittade för matchen'}`;
}

// Tabellen "Lagen sida vid sida", grupp för grupp.
function teamsOf(d, H, A) {
  const out = {};
  for (const g of d.rows) {
    const grp = {};
    const s = g.sources && g.sources.find(Boolean);
    if (s) {
      let src = s.provider;
      if (g.through) {
        const [a, b] = g.through;
        src += a === b ? `, t.o.m. ${a || '–'}` : `, t.o.m. ${a || '–'} resp. ${b || '–'}`;
      }
      grp.källa = src;
    }
    for (const r of g.rows) grp[r.label] = { [H]: r.values[0] == null ? 'okänt' : r.values[0], [A]: r.values[1] == null ? 'okänt' : r.values[1] };
    if (g.note) grp.not = g.note;
    out[g.title] = grp;
  }
  return out;
}

function formOf(t) {
  const f = t.form || [];
  if (!f.length) return 'inga tidigare matcher';
  return f.map((x) => `${x.result || '?'} ${x.date} ${x.comp} ${x.home ? 'hemma' : 'borta'}${x.opponent ? ` mot ${x.opponent}` : ''} ${x.gf}–${x.ga}${x.decided ? ` (${x.decided})` : ''}`);
}

export function squadOf(s) {
  if (s.unknown) return `okänt – ${s.reason}`;
  if (!s.players.length) return 'inga skador eller avstängningar rapporterade';
  return s.players.map((p) => `${p.name}${p.pos ? ` (${p.pos})` : ''} ${p.status}` +
    `${p.chance != null ? `, ${p.chance} % chans att spela` : ''}${p.news ? `: ${p.news}` : ''}${p.since ? ` (${p.since})` : ''}`);
}

// ---------- sifferkontroll ----------

// Taltoken med decimalkomma eller -punkt och tusental med (hårt) mellanslag,
// t.ex. "1,7", "20 096". Gränserna hindrar tusentalsformen från att matcha
// mitt i en längre sifferföljd. Tecken (+, −) räknas inte.
const NUM_RE = /(?<![\d.,])\d{1,3}(?:[   ]\d{3})+(?:[.,]\d+)?(?!\d)|\d+(?:[.,]\d+)?/g;
// Räkneord kontrolleras också – prompten kräver siffror, och ett tal skrivet
// med bokstäver ska inte kunna slinka förbi. ("en"/"ett" är också artiklar.)
const WORDS = {
  noll: 0, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10, elva: 11, tolv: 12,
  tretton: 13, fjorton: 14, femton: 15, sexton: 16, sjutton: 17, arton: 18, nitton: 19, tjugo: 20,
};
const WORD_RE = new RegExp(`(?<![\\p{L}\\d])(${Object.keys(WORDS).join('|')})(?![\\p{L}\\d])`, 'giu');

const norm = (tok) => String(parseFloat(tok.replace(/[   ]/g, '').replace(',', '.')));

export function numbersIn(s) {
  return [...s.matchAll(NUM_RE)].map((m) => norm(m[0]));
}

// Talen i texten som inte finns i underlaget (tomt = godkänd). Kontrollen ser
// att varje tal finns i underlaget, inte att det används i rätt sammanhang.
export function foreignNumbers(text, payload) {
  const allowed = new Set(numbersIn(JSON.stringify(payload)));
  const bad = [];
  for (const m of text.matchAll(NUM_RE)) if (!allowed.has(norm(m[0]))) bad.push(m[0]);
  for (const m of text.matchAll(WORD_RE)) if (!allowed.has(String(WORDS[m[1].toLowerCase()]))) bad.push(m[1]);
  return [...new Set(bad)];
}
