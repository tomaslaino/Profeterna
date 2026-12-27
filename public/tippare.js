'use strict';

// ---------- omgångens tippare ----------
//
// Olympen, överst: vem i gänget som tippar bäst och sämst i omgången som
// spelas, annars förra omgångens kröning och utmärkelser. Förstasidan: de som
// regerar, som två polaroider bredvid omgången (kronan.js). Säsongen hittills
// står i Olympens ställning (kampen.js). Tipsen är var och ens egna inför
// samtalet (worker/samtal.mjs, GET …/samtal) och syns här först när de visas
// för alla.
// Omgångens poäng räknas i webbläsaren med samma rättning som kupongen
// (gradeRow i kupong.js: ställningen efter 90 minuter, liveställningen och
// spoilerskyddet).
//
// Poängen (tippoang.js, samma som bygget): så stor del av svenska folket som
// resultatet slog ut om tipset satt, minus vad tecknen kostade. Kostnaden är
// vad tecknen är värda i snitt med modellens egna sannolikheter, så det väntade
// är 0 vad man än tippar och summan visar hur mycket bättre (plus) eller sämre
// (minus) än modellen man tippade. Modellens eget tips (det troligaste utfallet)
// räknas likadant och står med som jämförelse. Svenska folket kommer från
// Svenska Spel (folket.js, tpFolket).
//
// Säsongen är de avslutade omgångarna som bygget har frusit in
// (src/tippare.js → data/tippare.json), med poängen per person redan räknad –
// här bara för vilka som regerar, utan omgångar som spoilerskyddet döljer.
//
// Läses efter kupong.js och tippoang.js och använder deras hjälpare (KP,
// gradeRow, matchById, teamsOf, scoreText, dateRange, loadCoupons,
// whenMatches, Tippoang) och Folket (folket.js).

const TP = {
  round: null, // omgången som GET …/samtal visar den, eller null
  at: 0, // när den hämtades
  busy: null,
  open: false, // Poäng per match utfälld
  season: null, // data/tippare.json
  folk: null, // matchens id → Svenska folket, ur säsongen (tpFolket)
  html: null,
  pol: null, // polaroiderna på förstasidan
};
const TP_EVERY_MS = 5 * 60000;

// ---------- data ----------

async function tpLoad(force = false) {
  const info = KP.data && KP.data.samtal;
  if (!info || !info.endpoint) return;
  if (TP.busy) return TP.busy;
  if (!force && TP.at && Date.now() - TP.at < TP_EVERY_MS) return;
  TP.busy = fetch(info.endpoint, { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((d) => { if (d && d.ok) TP.round = d.samtal || null; })
    // En död tjänst ger bara ingen ruta – sidan fortsätter som vanligt.
    .catch(() => {})
    .finally(() => { TP.at = Date.now(); TP.busy = null; });
  return TP.busy;
}

async function tpLoadSeason() {
  TP.season = await getJSON('data/tippare.json').catch(() => null);
}

// ---------- poängen ----------

// Modellens tips: det troligaste utfallet före avspark.
function tpModelSigns(round) {
  const out = {};
  for (const x of round.matcher) {
    const m = matchById(x.id);
    const pr = m && (m.j && m.j.p ? m.j.p : m.f ? m.f.p : null);
    if (pr) out[x.id] = Tippoang.modelSign(pr);
  }
  return out;
}

// Svenska folket för en match, [1, X, 2] i procent, eller null: ur säsongens omgångar
// (data/tippare.json, som de stod vid spelstoppet), annars ur omgången som spelas
// (Folket, som rummet hämtar, fill i rum.js). Tills de har kommit räknar poängen med modellen.
function tpFolket(id) {
  const k = String(id);
  if (TP.season && TP.folkAv !== TP.season) {
    TP.folkAv = TP.season;
    TP.folk = new Map((TP.season.rounds || []).flatMap((r) => (r.matches || []).filter((m) => m.folk).map((m) => [String(m.id), m.folk])));
  }
  const sparat = TP.folk && TP.folk.get(k);
  if (sparat) return sparat;
  const spel = TP.round && TP.round.spel;
  const i = spel && spel.nr && window.Folket ? Folket.info(spel) : null;
  return (i && i.rader[k] && i.rader[k].folket) || null;
}

// Tecknen per match → rättade rader med poäng (null = inget tips i matchen).
function tpRows(round, signs, now) {
  return round.matcher.map((x) => {
    const sign = Tippoang.sign(signs && signs[x.id]);
    if (!sign) return null;
    const r = gradeRow({ id: x.id, sign, label: x.match }, now);
    const done = r.state === 'final' && r.hit != null;
    const { prob, pts, varians } = Tippoang.rattat(sign, { res: done ? r.res : null, model: r.pr, folk: tpFolket(x.id) });
    return { ...r, prob, pts, varians };
  });
}

const tpTally = Tippoang.tally;

// Hasse Backes kupong i omgången (data/tippare.json, src/tippare.js), eller null.
// Han läggs till i poängen här och aldrig i TP.round, som rummet och kupongen
// också läser: i inlämningen och jämförelsen finns han inte.
function tpHasse(round) {
  const t = TP.season && TP.season.hasse;
  if (!t) return null;
  const out = {};
  for (const x of round.matcher) if (t[x.id]) out[x.id] = t[x.id];
  return Object.keys(out).length ? out : null;
}

function tpScore(round, now) {
  // Omgångens läge, oberoende av tecknen.
  const status = round.matcher.map((x) => ({ ...gradeRow({ id: x.id, sign: '1X2', label: x.match }, now), folk: tpFolket(x.id) }));
  const counted = status.filter((r) => r.state !== 'off' && r.state !== 'missing');
  const s = {
    status,
    n: counted.length,
    played: counted.filter((r) => r.state === 'final' && r.res != null).length,
    live: counted.filter((r) => r.state === 'live').length,
    hidden: counted.filter((r) => r.state === 'hidden').length,
  };
  s.done = s.n > 0 && s.played === s.n;
  const tips = round.tips || {};
  // Var och ens tecken per match: {person: {matchens id: tecken}}.
  s.tecken = {};
  s.people = (round.gang || []).map((g) => {
    const signs = tips[g.id] && tips[g.id].tecken;
    if (!signs) return { id: g.id, name: g.namn || g.id, none: true };
    s.tecken[g.id] = signs;
    const rows = tpRows(round, signs, now);
    return { id: g.id, name: g.namn || g.id, rows, ...tpTally(rows) };
  });
  // Hasse Backe bara när hela gänget har tippat (Tippoang.hasseMed).
  const hasse = Tippoang.hasseMed((round.gang || []).map((g) => g.id), (id) => Boolean(s.tecken[id])) && tpHasse(round);
  if (hasse) {
    s.tecken[Tippoang.HASSE.id] = hasse;
    const rows = tpRows(round, hasse, now);
    s.people.push({ id: Tippoang.HASSE.id, name: Tippoang.HASSE.namn, rows, ...tpTally(rows) });
  }
  const rows = tpRows(round, tpModelSigns(round), now);
  s.model = { id: 'modellen', name: 'Modellen', model: true, rows, ...tpTally(rows) };
  // Bäst och sämst bara när det finns någon skillnad (delat vid lika).
  s.ranked = Tippoang.rank(s.people.filter((p) => !p.none), s.played > 0);
  return s;
}

// ---------- rutan ----------

const tpPts = (x) => {
  const v = Tippoang.runda(x);
  return v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0';
};

// Omgångens namn (som AI:n gav den, src/tippare.js och samtal.js). I
// tabellerna står Kupong 1 som radrubrik med namnet bredvid (vad det syftar
// på när man pekar) och datumen under.
const tpLiveName = () => (window.Samtal && Samtal.name ? Samtal.name() : null);

// ---------- säsongens tippare ----------

// En omgång döljs om någon av dess matcher döljs av spoilerskyddet.
function tpRoundHidden(r) {
  if (!window.Spoiler || !Spoiler.on()) return false;
  return (r.matches || []).some((m) => Spoiler.hidden({ id: m.id, kickoff: m.kickoff, status: m.off ? 'POSTPONED' : '' }));
}

