// Utvärderingen efter omgången (config/utvardering.js): varför gänget missade en match, vilket tecken på förhand de gick
// förbi (uträknat i src/analyser/tecken.mjs), och lärdomarna till nästa analyser (src/analyser/lardomar.mjs).
// Körs av scripts/analyser/skriv.mjs när omgången är klar i data/tippar-historik.json.
//
// data/utvardering.json (till sajten):
//   { uppdaterad, omgangar: [{ id, namn, datum, skriven, model, version, tecken: { ok, n, vantat },
//     rubrik, slutsats: text | null, forlopp: { start, steg: [[minut, rätt just nu, matchen som ändrade det, +1 | −1, minuten i matchen]] },
//     traffar: [{ id, nr, text }], missar: [{ id, nr, match, gang, tips, analys, utfall, resultat, chans, dom, rubrik, forklaring,
//     tecken: [{ slag, text }], emot, vag: [[tecknet, 'h' | 'b' | 'x' (vem det talar för), hur tydligt]], skott: [[minut, 'h' | 'b', mål 1 | 0, nära 1 | 0]], kallor }] }],
//     lardomar: [lärdomarna, se lardomar.mjs],
//     matning: { omgangar: [{ id, n, ok, vantat, var, med }] } }
// data/analys-arkiv.jsonl (stannar i repot): analysen av varje match som den stod vid avspark, en rad per
// match, med tecknen på förhand, så att lärdomar kan prövas på äldre omgångar (data/analyser.json har bara två veckor).

import uc from '../../config/utvardering.js';
import newsCfg from '../../config/news.js';
import comp from '../../config/competitions.js';
import Tippoang from '../../public/tippoang.js';
import { citer, see, jsonOf, unknownNumbers } from './kontroller.mjs';
import { claudeSvar } from './claude.mjs';
import { squadOf } from './underlag.mjs';
import { iKorthet, iOrd, kortTecken, tecknen } from './tecken.mjs';
import { avgor, foreslaNya, galler, medProv, prova, stallning, undviks } from './lardomar.mjs';

const T = ['1', 'X', '2'];
const H = 3600000;
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const ESPN_LIGA = Object.fromEntries([...comp.COMPETITIONS, ...(comp.INTERNATIONAL || []), ...(comp.UTLANDET || [])].filter((c) => c.espn).map((c) => [c.id, c.espn]));
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const ordAntal = (t) => String(t || '').split(/\s+/).filter(Boolean).length;
const platt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Alla texter och nycklar i ett objekt, var för sig på egen rad (JSON.stringify skriver radbrytningar som \n, och då klistras
// n:et ihop med nästa ord).
const allText = (v) => (v == null ? '' : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${Array.isArray(v) ? '' : k}\n${allText(x)}`).join('\n') : String(v));
const med1 = (x) => x.toFixed(1).replace('.', ',');

// ---------- omgången ----------

export function utfallAv(resultat) {
  const m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(String(resultat || '').trim());
  return m ? (+m[1] > +m[2] ? 0 : +m[1] < +m[2] ? 2 : 1) : null;
}
const satt = (tecken, utfall) => String(tecken || '').includes(T[utfall]);
const chansen = (tecken, chans) => (chans ? [...String(tecken || '')].reduce((s, t) => s + (chans[T.indexOf(t)] || 0), 0) : null);

// Omgången som ska utvärderas: den senaste som är klar sedan vantaTimmar, inte äldre än hogstDagar och inte
// redan skriven. id: en viss omgång, oavsett tid.
export function attUtvardera(historik, fil, { now = Date.now(), id = null } = {}) {
  const alla = (historik && historik.omgangar) || [];
  if (id) return alla.find((o) => o.id === id && o.klar) || null;
  const o = alla.filter((x) => x.klar).sort((a, b) => a.klar.localeCompare(b.klar)).at(-1);
  if (!o || ((fil && fil.omgangar) || []).some((x) => x.id === o.id)) return null;
  const alder = now - Date.parse(o.klar);
  return alder >= uc.vantaTimmar * H && alder <= uc.hogstDagar * 24 * H ? o : null;
}

// Omgångens matcher med allt som går att räkna: gängets kupong (ur kuponghistoriken, den med flest av matcherna,
// minst hälften), var och ens tecken, analysens och Hasses, utfallet och chansen. Matcherna i kupongens ordning.
// Utan kupong har gänget missat en match när färre än hälften av dem som lämnade in hade rätt.
// arkiv: match-id → raden i arkivet.
export function rakna(omgang, kuponger, arkiv) {
  const ids = new Set(omgang.matcher.map((m) => String(m.id)));
  const traffar = (k) => (k.matcher || []).filter((m) => ids.has(String(m.id))).length;
  const kupong = [...(kuponger || [])].sort((a, b) => traffar(b) - traffar(a)).find((k) => traffar(k) >= ids.size / 2) || null;
  const plats = new Map(((kupong && kupong.matcher) || []).map((m, i) => [String(m.id), i]));
  const lista = omgang.matcher.every((m) => plats.has(String(m.id)))
    ? [...omgang.matcher].sort((a, b) => plats.get(String(a.id)) - plats.get(String(b.id))) : omgang.matcher;
  const gang = (omgang.gang || []).filter((g) => g.id !== 'HB');
  return lista.map((m, i) => {
    const id = String(m.id);
    const utfall = m.struken ? null : utfallAv(m.resultat);
    const k = kupong && kupong.matcher.find((x) => String(x.id) === id);
    const tips = Object.fromEntries(gang.map((g) => [g.id, (m.tips || {})[g.id]]).filter(([, t]) => t));
    const a = arkiv.get(id) || null;
    const chans = Array.isArray(m.modell) ? m.modell : null;
    const rattAv = Object.values(tips).filter((t) => utfall != null && satt(t, utfall)).length;
    const kupongen = k ? k.tecken : null;
    const gangMiss = utfall != null && (kupongen ? !satt(kupongen, utfall) : Object.keys(tips).length > 0 && rattAv < Object.keys(tips).length / 2);
    return {
      id, nr: i + 1, match: m.match, avspark: m.avspark, resultat: m.resultat || null, utfall, chans, kupong: kupongen, tips, rattAv,
      analys: a ? a.tecken : null, arkiv: a, motivering: m.motivering || null, gangMiss, analysMiss: utfall != null && Boolean(a) && !satt(a.tecken, utfall),
    };
  });
}

// Domen över en miss utan tecken på förhand, ur chanserna före avspark:
//   otur       kupongens tecken hade minst oturFran procents chans
//   chansning  lika många andra tecken hade minst chansning procent större chans
//   rimligt    annars
export function domen(r) {
  const p = chansen(r.kupong, r.chans);
  if (p == null) return 'rimligt';
  if (p >= uc.oturFran) return 'otur';
  const bast = [...r.chans].sort((a, b) => b - a).slice(0, r.kupong.length).reduce((a, b) => a + b, 0);
  return bast - p >= uc.chansning ? 'chansning' : 'rimligt';
}

// ---------- arkivet ----------

// Analysen som den stod vid avspark, för matcherna i omgången. En analys som skrevs efter avspark räknas inte.
// forhand: match-id → tecknen på förhand (kortTecken).
export function tillArkivet(omgang, analyser, forhand = new Map()) {
  const per = new Map((analyser || []).map((a) => [String(a.id), a]));
  return omgang.matcher.flatMap((m) => {
    const a = per.get(String(m.id));
    if (!a || !a.tip || !Array.isArray(a.tip.signs) || !a.tip.signs.length) return [];
    if (!(Date.parse(a.tip.writtenAt || a.writtenAt) < Date.parse(m.avspark))) return [];
    return [{
      omgang: omgang.id, id: String(m.id), match: m.match, avspark: m.avspark, skriven: a.writtenAt,
      tecken: a.tip.signs.map((i) => T[i]).join(''), hasse: a.hasse && Array.isArray(a.hasse.tecken) ? a.hasse.tecken.map((i) => T[i]).join('') : null,
      chans: Array.isArray(m.modell) ? m.modell : null, rubrik: a.title, ingress: a.lead || null, stycken: a.paragraphs || [], tips: a.tip.text,
      // (lärdomarna som analysen hade i underlaget, och dem den tyckte stämde in)
      ...(Array.isArray(a.tip.lardomar) ? { lardomar: a.tip.lardomar } : {}),
      ...(forhand.get(String(m.id)) ? { forhand: forhand.get(String(m.id)) } : {}),
    }];
  });
}

// ---------- matchrapporten ----------

async function hamta(url, fetchImpl) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(30000), headers: { accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url.replace(/\?.*$/, '')})`);
  return res.json();
}

const STAT = { totalShots: 'skott', shotsOnTarget: 'skott på mål', possessionPct: 'bollinnehav i procent', wonCorners: 'hörnor', foulsCommitted: 'frisparkar emot', saves: 'räddningar' };

// Referatet i matchrapporten, utan taggar. (De flesta matcher har ett, från en nyhetsbyrå.)
const MAX_REFERAT = 5000;
function referatet(r) {
  const a = r && r.article;
  const text = String((a && a.story) || '').replace(/<[^>]+>/g, ' ').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < 300) return null;
  const url = a.links && a.links.web && a.links.web.href;
  return { källa: 'ESPN', ...(/^https?:/.test(url || '') ? { url: url.replace(/^http:/, 'https:') } : {}), rubrik: a.headline || '', text: text.slice(0, MAX_REFERAT) };
}

// Alla avslut i matchen, minut för minut (på engelska, som de står): det säkraste om vad som hände. Vid platsbrist
// går målen, räddningarna och de nära lägena före.
const MAX_AVSLUT = 5000;
function avsluten(r) {
  const alla = (r.commentary || []).map((x) => ({ t: String((x.time && x.time.displayValue) || ''), text: String(x.text || '') }))
    .filter((x) => /^(Attempt|Goal|Own Goal|Penalty)|hits the (bar|(left|right) post)/i.test(x.text));
  const langd = (l) => l.reduce((s, x) => s + x.t.length + x.text.length + 2, 0);
  let kvar = alla;
  if (langd(kvar) > MAX_AVSLUT) kvar = alla.filter((x) => !/^Attempt blocked/.test(x.text));
  if (langd(kvar) > MAX_AVSLUT) kvar = kvar.filter((x) => !/outside the box/.test(x.text) || /^Goal/.test(x.text));
  return kvar.map((x) => `${x.t} ${x.text}`.trim());
}

// Det som hände i matchen, ur ESPN:s matchrapport: målen, korten, missade straffar, startelvorna, statistiken, avsluten och referatet.
// → objektet Claude får, eller null när rapporten inte finns. Kastar när matchen inte är slut där.
export function rapportAv(r, { hemma, borta }) {
  const c = r && r.header && r.header.competitions && r.header.competitions[0];
  if (!c || !(c.status && c.status.type && c.status.type.completed)) return null;
  const lag = (homeAway) => (homeAway === 'home' ? hemma : borta);
  const sidaAv = new Map((c.competitors || []).map((x) => [String(x.team && x.team.id), x.homeAway]));
  const handelser = r.keyEvents || [];
  const spelare = (e) => ((e.participants || [])[0] && e.participants[0].athlete && e.participants[0].athlete.displayName) || null;
  const lagAv = (e) => (e.team && sidaAv.has(String(e.team.id)) ? lag(sidaAv.get(String(e.team.id))) : (e.team && e.team.displayName) || null);
  const rad = (e, extra = '') => `${(e.clock && e.clock.displayValue) || ''} ${[spelare(e), lagAv(e) && `(${lagAv(e)})`].filter(Boolean).join(' ')}${extra}`.trim();
  const typ = (e) => String((e.type && e.type.text) || '');
  const pausen = (c.competitors || []).map((x) => [x.homeAway, x.linescores && x.linescores[0] && x.linescores[0].displayValue]);
  const paus = Object.fromEntries(pausen);
  // (ställningen efter varje mål, om målen går ihop med resultatet)
  const malen = handelser.filter((e) => /goal|penalty - scored/i.test(typ(e)) && !/disallowed|no goal/i.test(typ(e)));
  const st = { home: 0, away: 0 };
  const stallning = malen.map((e) => { const sida = e.team && sidaAv.get(String(e.team.id)); if (sida) st[sida] += 1; return `${st.home}–${st.away}`; });
  const slut = Object.fromEntries((c.competitors || []).map((x) => [x.homeAway, Number(x.score)]));
  const gar = slut.home === st.home && slut.away === st.away;
  const mal = malen.map((e, i) => (gar ? `${stallning[i]} ` : '') + rad(e, /own goal/i.test(typ(e)) ? ', självmål' : /penalty/i.test(typ(e)) ? ', straff' : /header/i.test(typ(e)) ? ', nick' : /free.?kick/i.test(typ(e)) ? ', frispark' : ''));
  const rott = handelser.filter((e) => /red card/i.test(typ(e))).map((e) => rad(e));
  const missad = handelser.filter((e) => /penalty - (missed|saved)/i.test(typ(e))).map((e) => rad(e));
  const kommentar = (r.commentary || []).map((x) => String(x.text || ''));
  const statistik = {};
  for (const t of (r.boxscore && r.boxscore.teams) || []) {
    const namn = lag(t.homeAway);
    if (!namn) continue;
    statistik[namn] = Object.fromEntries((t.statistics || []).filter((s) => STAT[s.name]).map((s) => [STAT[s.name], Math.round(Number(s.displayValue))]));
    const dess = kommentar.filter((x) => /^(Attempt|Goal)/.test(x) && x.includes(`(${t.team && t.team.displayName})`));
    if (dess.length) {
      statistik[namn]['avslut från nära håll'] = dess.filter((x) => /very close range|six yard box/i.test(x)).length;
      const ribba = kommentar.filter((x) => /hits the (bar|(left|right) post)/i.test(x) && x.includes(`(${t.team.displayName})`)).length;
      if (ribba) statistik[namn]['i stolpen eller ribban'] = ribba;
    }
  }
  const elvor = {};
  for (const t of r.rosters || []) {
    const namn = lag(t.homeAway);
    const start = (t.roster || []).filter((p) => p.starter && p.athlete).map((p) => `${p.athlete.displayName}${p.position && p.position.abbreviation === 'G' ? ' (målvakt)' : ''}`);
    if (namn && start.length) elvor[namn] = { uppställning: t.formation || 'okänd', startade: start, inbytta: (t.roster || []).filter((p) => !p.starter && p.subbedIn && p.athlete).map((p) => p.athlete.displayName) };
  }
  return {
    ...(paus.home != null && paus.away != null ? { 'ställningen i paus': `${paus.home}–${paus.away}` } : {}),
    mål: mal.length ? mal : 'inga', 'röda kort': rott.length ? rott : 'inga', ...(missad.length ? { 'missade straffar': missad } : {}), statistik, elvor,
    ...(avsluten(r).length ? { avsluten: avsluten(r) } : {}),
    ...(referatet(r) ? { referat: referatet(r) } : {}),
  };
}

// Hela matchrapporten som ESPN har den, eller null. d: matchens fil på sajten.
export async function matchrapporten(d, { fetchImpl = globalThis.fetch } = {}) {
  const liga = d && d.match && ESPN_LIGA[d.match.comp];
  return liga ? hamta(`${ESPN}/${liga}/summary?event=${d.match.id}`, fetchImpl) : null;
}

// ---------- kvällen och skotten ----------

// Målen i matchen: [[minut, 'h' | 'b']], i ordning.
const malenI = (k) => [...k.lag.home.malmin.map((m) => [m, 'h']), ...k.lag.away.malmin.map((m) => [m, 'b'])].sort((a, b) => a[0] - b[0]);
// Avsluten minut för minut, med målen (straffar och självmål finns bara bland målen).
export function skotten(k) {
  const av = (l, s) => l.avslut.map((a) => [Math.min(90, a.m), s, a.mal ? 1 : 0, a.b ? 1 : 0]);
  const ut = [...av(k.lag.home, 'h'), ...av(k.lag.away, 'b')];
  if (ut.length < 8) return null;
  for (const [m, s] of malenI(k)) if (!ut.some((x) => x[2] && x[1] === s && Math.abs(x[0] - m) <= 1)) ut.push([m, s, 1, 1]);
  return ut.sort((a, b) => a[0] - b[0]);
}
// Kupongen minut för minut: hur många rätt det var just då, av matcherna som hade börjat. rader: rakna(), korta: match-id →
// matchen i korthet (tecken.mjs). Pausen är 15 minuter. → { start, steg } eller null när någon match saknas.
export function forloppet(rader, korta) {
  const med = rader.filter((r) => r.kupong && r.utfall != null);
  if (!med.length || med.some((r) => !korta.has(r.id))) return null;
  const start = Math.min(...med.map((r) => Date.parse(r.avspark)));
  const h = med.flatMap((r) => {
    const t0 = (Date.parse(r.avspark) - start) / 60000;
    return [{ t: t0, r, m: 0 }, ...malenI(korta.get(r.id)).map(([m, s]) => ({ t: t0 + m + (m > 45 ? 15 : 0), r, m, s }))];
  }).sort((a, b) => a.t - b.t);
  const st = new Map();
  let ratt = 0;
  const steg = [];
  for (const x of h) {
    const f = st.get(x.r.id);
    const nu = f ? [f[0] + (x.s === 'h'), f[1] + (x.s === 'b')] : [0, 0];
    const ok = (y) => satt(x.r.kupong, y[0] > y[1] ? 0 : y[0] < y[1] ? 2 : 1);
    const d = (ok(nu) ? 1 : 0) - (f && ok(f) ? 1 : 0);
    st.set(x.r.id, nu);
    ratt += d;
    if (d || !f) steg.push([Math.round(x.t), ratt, x.r.id, d, x.m]);
  }
  // (målen i rapporten ska ge samma facit som resultatet)
  return ratt === med.filter((r) => !r.gangMiss).length ? { start: new Date(start).toISOString(), steg } : null;
}
export const matchfilen = (id, { site, fetchImpl = globalThis.fetch }) => hamta(`${site}/data/match/${id}.json?t=${Date.now()}`, fetchImpl);

// Skadelistan (bara Premier League): det som var känt dagen före. Listan på sajten är den senaste, så det som har kommit
// till sedan dess tas bort.
export function skadorna(d) {
  const ut = {};
  for (const sida of ['home', 'away']) {
    const s = d.squad && d.squad[sida];
    if (!s || s.unknown || !Array.isArray(s.players)) return null;
    ut[d.match[sida]] = squadOf({ ...s, players: s.players.filter((p) => p.since && p.since < d.match.kickoff.slice(0, 10)) });
  }
  return ut;
}

// Det tidningen och poddsidorna sa om matchen. las(fil, avspark): filen i data/ som den stod i repot vid avspark, eller null.
export function skrivetFore(id, avspark, las) {
  const ut = {};
  const t = las('tidning.json', avspark);
  const n = t && (t.notiser || []).find((x) => String(x.id) === id);
  if (n) ut.tidningen = { rubrik: n.rubrik, text: n.text, källor: (n.kallor || []).map((k) => ({ källa: k.source, rubrik: k.title, url: k.url, datum: String(k.publishedAt || '').slice(0, 10) })) };
  const p = las('poddsidor.json', avspark);
  const s = p && (p.sidor || []).find((x) => String(x.id) === id);
  if (s && Date.parse(s.skriven) < Date.parse(avspark)) {
    ut.poddarna = Object.fromEntries((s.delar || []).map((d) => [d.lag, {
      punkter: (d.grupper || []).flatMap((g) => g.punkter || []).map((x) => `${x.t} (${[...(x.podd || []), ...(x.datum || []).slice(-1)].join(', ')})`), text: (d.text || []).join('\n'),
    }]));
  }
  return ut;
}

// ---------- missarna ----------

const procent = (c) => (c ? { 1: c[0], X: c[1], 2: c[2] } : 'okänt');

// Underlaget till en miss. fore: { tecken (tecken.mjs), skrivet (skrivetFore), skador }.
export function missUnderlag(r, rapport, { namn, fore = {} }) {
  const a = r.arkiv;
  return {
    match: r.match,
    före_avspark: {
      'chanser i procent': procent(r.chans),
      ...(a ? { analysen: { rubrik: a.rubrik, text: [a.ingress, ...a.stycken].filter(Boolean).join('\n'), tipset: a.tips } } : {}),
      ...(r.motivering ? { 'gängets anteckningar': Object.fromEntries(Object.entries(r.motivering).map(([k, v]) => [namn[k] || k, v])) } : {}),
      vågen: fore.tecken ? iOrd(fore.tecken.vag) : 'gick inte att räkna fram',
      ...(fore.tecken ? { siffrorna: fore.tecken.lag } : {}),
      ...(fore.skador ? { 'skador och avstängningar': fore.skador } : {}),
      ...(fore.skrivet || {}),
    },
    tipsen: {
      ...(r.kupong ? { 'gängets kupong': r.kupong } : { 'gängets kupong': 'finns inte, bara deras egna tips' }),
      ...Object.fromEntries(Object.entries(r.tips).map(([k, v]) => [namn[k] || k, v])),
      ...(r.analys ? { analysen: r.analys } : {}),
    },
    resultat: r.resultat, 'tecknet som kom': T[r.utfall],
    matchen: rapport || 'ingen matchrapport',
  };
}
// Decimaltalen i underlaget avrundade till hela tal: så får de stå i texterna.
const avrundat = (v) => [...allText(v).matchAll(/\d+,\d+/g)].map((m) => Math.round(Number(m[0].replace(',', '.')))).join(' ');

// Namnen i texten som inte står i underlaget eller det Claude läste: ord med stor bokstav inne i en mening. (Ett ord som
// börjar en mening går inte att skilja från ett vanligt ord och kontrolleras inte.)
// Det i texten som inte går att skriva så: för många ord, tal och namn som inte står i kant, och ord i undvik.
function textFel(vad, text, max, kant) {
  const why = [];
  if (ordAntal(text) > max * 1.25) why.push(`för många ord i ${vad} (${ordAntal(text)}, högst ${max})`);
  const tal = unknownNumbers([text], kant);
  if (tal.length) why.push(`tal i ${vad} som varken står i underlaget eller på en läst sida (${tal.join(', ')})`);
  const okanda = okandaNamn(text, kant);
  if (okanda.length) why.push(`namn i ${vad} som varken står i underlaget eller på en läst sida (${okanda.join(', ')})`);
  const ord = undviks(text);
  if (ord) why.push(`skriv om "${ord[0]}" i ${vad} med ett vanligare ord`);
  return why;
}

// Missens texter ur Claudes svar: { rubrik, forklaring, tecken: [{ slag, text }], emot }, eller null när något saknas.
function missTexter(j) {
  const rubrik = j && str(j.rubrik);
  const forklaring = j && str(j['förklaring']);
  const emot = j && str(j.emot);
  if (!rubrik || !forklaring || !emot || !Array.isArray(j.tecken)) return null;
  const tecken = j.tecken.map((t) => ({ slag: t && str(t.slag), text: t && str(t.text) }));
  return tecken.every((t) => t.slag && t.text) ? { rubrik: rubrik.replace(/\.$/, ''), forklaring, tecken, emot } : null;
}
// Det som är fel i dem. vad: "till match 6" eller tomt.
function missFel(t, kant, vad = '') {
  const o = uc.ord;
  const why = [
    ...textFel(`rubriken${vad}`, t.rubrik, o.rubrik, kant), ...textFel(`förklaringen${vad}`, t.forklaring, o.forklaring, kant), ...textFel(`emot${vad}`, t.emot, o.emot, kant),
    ...t.tecken.flatMap((x) => textFel(`tecknet ${x.slag}${vad}`, x.text, o.tecken, kant)),
  ];
  if (t.tecken.length > uc.hogstTecken) why.push(`fler än ${uc.hogstTecken} tecken${vad}`);
  const fel = t.tecken.filter((x) => !Object.hasOwn(uc.slag, x.slag)).map((x) => x.slag);
  if (fel.length) why.push(`slag är inte ett av orden (${fel.join(', ')})`);
  if (new Set(t.tecken.map((x) => x.slag)).size < t.tecken.length) why.push(`samma slag står flera gånger${vad}`);
  return why;
}
// Utan hänvisningarna ([1]), som hör till källistan i filen.
const utanHanvisning = (t) => String(t || '').replace(/\s*\[[\d,;\s]+\]/g, '').trim();
const rena = (t) => ({ rubrik: utanHanvisning(t.rubrik), forklaring: utanHanvisning(t.forklaring), tecken: t.tecken.map((x) => ({ slag: x.slag, text: utanHanvisning(x.text) })), emot: utanHanvisning(t.emot) });
const tillClaude = (t) => ({ rubrik: t.rubrik, förklaring: t.forklaring, tecken: t.tecken, emot: t.emot });

export function okandaNamn(text, kant) {
  const hela = ` ${platt(allText(kant))} `;
  const ut = [];
  for (const m of String(text || '').matchAll(/(?<=[\p{Ll}\d,;:)–-]\s)\p{Lu}[\p{L}’'-]+/gu)) {
    const n = platt(m[0]);
    // (genitiv: Cardiffs, och West Broms om West Bromwich)
    const stam = n.replace(/s$/, '');
    if (n.length > 2 && !hela.includes(` ${n}`) && !hela.includes(` ${stam}${stam.length > 3 ? '' : ' '}`)) ut.push(m[0]);
  }
  return [...new Set(ut)];
}

// → { ok: true, miss: { dom, rubrik, forklaring, tecken, emot, kallor }, meta } eller { ok: false, error }.
export async function skrivMiss(r, rapport, { namn = {}, fore = {}, claude = claudeSvar, now = () => new Date() } = {}) {
  const underlag = missUnderlag(r, rapport, { namn, fore });
  const rakneord = avrundat(underlag.före_avspark);
  const opts = { system: uc.missPrompt.replace('{SLAG}', Object.keys(uc.slag).map((x) => `"${x}"`).join(', ')).replace('{SPRAK}', uc.sprak), model: uc.model, effort: uc.effort, timeoutMs: uc.timeoutMs };
  const fraga = `Nu är det ${now().toISOString().slice(0, 10)}. Matchen spelades ${String(r.avspark).slice(0, 10)}.\n\nMatchen (JSON):\n${JSON.stringify(underlag)}`;
  const seen = new Map();
  if (rapport && rapport.referat && rapport.referat.url) see(seen, rapport.referat.url, rapport.referat.rubrik);
  for (const k of (fore.skrivet && fore.skrivet.tidningen && fore.skrivet.tidningen.källor) || []) see(seen, k.url, k.rubrik, k.datum);
  const read = [];
  const meta = { searches: 0, fetches: 0, seconds: 0, dollars: 0 };
  // (bara en match utan både referat och avslut får sökas upp)
  const lasa = !rapport || !(rapport.referat || rapport.avsluten);
  let svar = await claude({ ...opts, prompt: fraga, tools: lasa ? uc.tools : [], blocked: newsCfg.excludeDomains });
  let problem = null;
  for (let i = 1; i <= uc.attempts; i++) {
    for (const f of svar.found || []) see(seen, f.url, f.title, f.date);
    read.push(...(svar.read || []));
    for (const k of ['searches', 'fetches', 'seconds', 'dollars']) meta[k] += svar[k] || 0;
    if (svar.refused) return { ok: false, error: 'Claude avböjde.' };
    let j = null;
    try { j = jsonOf(svar.content); } catch { /* skrivs om */ }
    const t = missTexter(j);
    const why = t ? missFel(t, [underlag, rakneord, read.join('\n')]) : ['inte alla delarna i rätt form'];
    if (!why.length) {
      const { fix, list } = citer(Array.isArray(j['källor']) ? j['källor'].filter((x) => x && typeof x.url === 'string') : [], seen);
      return { ok: true, meta, miss: { dom: domen(r), rubrik: fix(t.rubrik), forklaring: fix(t.forklaring), tecken: t.tecken.map((x) => ({ slag: x.slag, text: fix(x.text) })), emot: fix(t.emot), kallor: list }, model: svar.model };
    }
    problem = why.join('; ');
    if (i === uc.attempts) break;
    svar = await claude({ ...opts, tools: [], prompt: `${fraga}${read.length ? `\n\nDu har redan läst och kan inte söka mer. Det här läste du:\n${read.join('\n\n').slice(0, 40000)}` : ''}\n\nDitt förra svar:\n${svar.content}\n\nDet hade fel: ${problem}. Skriv om det och svara bara med samma JSON.` });
  }
  return { ok: false, error: `${r.match}: ${problem}` };
}

// ---------- genomläsningen, träffarna och slutsatsen ----------

const klockan = (start, min) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' }).format(new Date(Date.parse(start) + min * 60000)).replace(':', '.');

// Det redaktören får: omgången i siffror, hur det svängde, var och en, träffarna med tecknen och missarnas texter.
// tidigare: [{ datum, rader, tecken: tecknen som gicks förbi, eller null när omgången inte är utvärderad så }].
// fore: match-id → { tecken }, forlopp: forloppet().
export function slutsatsUnderlag(rader, missar, tidigare = [], { fore = new Map(), forlopp = null, namn = {} } = {}) {
  const siffror = (rr) => {
    const med = rr.filter((r) => r.kupong && r.chans && r.utfall != null);
    return { rätt: med.filter((r) => !r.gangMiss).length, matcher: med.length, väntat: med1(med.reduce((s, r) => s + chansen(r.kupong, r.chans), 0) / 100) };
  };
  const per = new Map(rader.map((r) => [r.id, r]));
  const topp = forlopp && forlopp.steg.reduce((a, b) => (b[1] > a[1] ? b : a));
  const slutet = forlopp && forlopp.steg.filter((x) => x[4] > 0).slice(-4);
  // (de osäkraste träffarna, så att det alltid finns några att välja bland)
  const traffar = rader.filter((r) => r.kupong && r.chans && r.utfall != null && !r.gangMiss).sort((a, b) => chansen(a.kupong, a.chans) - chansen(b.kupong, b.chans))
    .filter((r, i) => i < uc.slutsats.minstTraffar || chansen(r.kupong, r.chans) < uc.slutsats.traffUnder);
  const alla = Object.keys(namn).filter((id) => rader.some((r) => r.tips[id]));
  return {
    omgången: {
      ...siffror(rader),
      ...(topp ? { 'som mest rätt just nu': `${topp[1]}, klockan ${klockan(forlopp.start, topp[0])}` } : {}),
      ...(slutet ? { 'de sista ändringarna': slutet.map((x) => `klockan ${klockan(forlopp.start, x[0])}: ${x[3] > 0 ? 'rätt' : 'fel'} i ${per.get(x[2]).match} (${x[1]} rätt just då)`) } : {}),
    },
    var_och_en: Object.fromEntries(alla.map((id) => [namn[id], {
      'rätt på sin egen rad': rader.filter((r) => r.utfall != null && satt(r.tips[id], r.utfall)).length,
      'hade rätt på av missarna': missar.filter(({ r }) => satt(r.tips[id], r.utfall)).map(({ r }) => r.match),
    }])),
    träffarna: traffar.map((r) => ({
      nr: r.nr, match: r.match, resultat: r.resultat, 'vi tippade': r.kupong, 'chansen i procent': chansen(r.kupong, r.chans), 'chanser före avspark': procent(r.chans),
      ...(fore.get(r.id) && fore.get(r.id).tecken ? { tecknen: iOrd(fore.get(r.id).tecken.vag).filter((x) => x.tydlighet !== 'svagt') } : {}),
    })),
    tidigare_omgångar: tidigare.map((o) => ({ datum: o.datum, ...siffror(o.rader), ...(o.tecken ? { 'tecknen vi gick förbi': o.tecken } : {}) })),
    missarna: missar.map(({ r, m }) => ({ nr: r.nr, match: r.match, resultat: r.resultat, 'vi tippade': r.kupong, ...(m.tecken.length ? {} : { dom: `${uc.domar[m.dom]}, inget tecken på förhand` }), ...tillClaude(rena(m)) })),
  };
}

// Läser igenom texterna tillsammans, skriver om träffarna och slutsatsen. missar: [{ r: raden, m: missen }].
// → { rubrik, slutsats, traffar: [{ id, nr, text }], texter: match-id → texterna, meta, fel }. Det som inte går igenom kontrollerna
// lämnas som det var: en text behåller sin första form, och slutsatsen blir null.
export async function lasIgenom(rader, missar, { tidigare = [], fore, forlopp, namn, claude = claudeSvar } = {}) {
  const data = slutsatsUnderlag(rader, missar, tidigare, { fore, forlopp, namn });
  const s = uc.slutsats;
  const kant = [data, avrundat(data)];
  const opts = { system: s.prompt.replace('{SPRAK}', uc.sprak), tools: [], model: uc.model, effort: s.effort, timeoutMs: uc.timeoutMs };
  const meta = { searches: 0, fetches: 0, seconds: 0, dollars: 0 };
  let prompt = JSON.stringify(data);
  let ut = { rubrik: null, slutsats: null, traffar: [], texter: {}, fel: null };
  for (let i = 1; i <= uc.attempts; i++) {
    const svar = await claude({ ...opts, prompt });
    for (const k of Object.keys(meta)) meta[k] += svar[k] || 0;
    if (svar.refused) return { ...ut, meta, fel: 'Claude avböjde' };
    let j = null;
    try { j = jsonOf(svar.content); } catch { /* skrivs om */ }
    const why = [];
    const en = (vad, text, max) => {
      const t = str(text);
      if (!t) { why.push(`${vad} saknas`); return null; }
      const om = textFel(vad, t, max, kant);
      why.push(...om);
      return om.length ? null : utanHanvisning(t);
    };
    const rubrik = en('rubriken', j && j.rubrik, s.ord.rubrik);
    const slutsats = en('slutsatsen', j && j.slutsats, s.ord.slutsats);
    const traffar = [];
    for (const x of ((j && Array.isArray(j['träffar']) && j['träffar']) || []).slice(0, s.traffar)) {
      const r = data.träffarna.some((y) => y.nr === Number(x && x.nr)) && rader.find((y) => y.nr === Number(x.nr));
      const text = r && en(`träffen ${r.nr}`, x.text, s.ord.traff);
      if (text) traffar.push({ id: r.id, nr: r.nr, text });
    }
    const texter = {};
    for (const { r, m } of missar) {
      const t = missTexter(j && Array.isArray(j.texter) && j.texter.find((x) => x && Number(x.nr) === r.nr));
      if (!t) { why.push(`match ${r.nr} saknas eller har inte alla delar`); continue; }
      const om = missFel(t, kant, ` till match ${r.nr}`);
      if (t.tecken.map((x) => x.slag).join() !== m.tecken.map((x) => x.slag).join()) om.push(`match ${r.nr} ska ha samma tecken i samma ordning`);
      if (!om.length) texter[r.id] = rena(t);
      why.push(...om);
    }
    // (det bästa hittills: ett andra försök får inte göra det sämre)
    ut = { rubrik: rubrik ? rubrik.replace(/\.$/, '') : ut.rubrik, slutsats: slutsats || ut.slutsats, traffar: traffar.length ? traffar : ut.traffar, texter: { ...ut.texter, ...texter }, fel: why.join('; ') || null };
    if (!why.length) break;
    prompt = `${JSON.stringify(data)}\n\nDitt förra svar:\n${svar.content}\n\nDet hade fel: ${ut.fel}. Rätta det och svara med hela samma JSON.`;
  }
  return { ...ut, meta };
}

// Letar sakfel i de färdiga texterna till en miss och rättar dem. → { text: texterna, fel: [], meta }.
// En rättelse som inte går igenom kontrollerna används inte. (En match som bara gick att läsa om på nätet granskas
// inte: sidorna finns inte kvar.)
export async function granska(r, rapport, text, { namn = {}, fore = {}, claude = claudeSvar } = {}) {
  if (!rapport || !(rapport.referat || rapport.avsluten)) return { text, fel: [], meta: null };
  const g = uc.granskning;
  const underlag = missUnderlag(r, rapport, { namn, fore });
  const kant = [underlag, avrundat(underlag.före_avspark)];
  const data = JSON.stringify({ underlag, texterna: tillClaude(text) });
  const meta = { searches: 0, fetches: 0, seconds: 0, dollars: 0 };
  const fel = [];
  let prompt = data;
  for (let i = 1; i <= uc.attempts; i++) {
    const svar = await claude({ system: g.prompt.replace('{SPRAK}', uc.sprak), prompt, tools: [], model: uc.model, effort: g.effort, timeoutMs: uc.timeoutMs });
    for (const k of Object.keys(meta)) meta[k] += svar[k] || 0;
    let j = null;
    try { j = jsonOf(svar.content); } catch { /* frågas igen */ }
    const t = missTexter(j);
    let why = ['inget svar i rätt form'];
    if (t && Array.isArray(j.fel)) {
      if (i === 1 || !fel.length) fel.push(...j.fel.map(str).filter(Boolean));
      if (!fel.length) return { text, fel, meta };
      why = missFel(t, kant);
      if (t.tecken.map((x) => x.slag).join() !== text.tecken.map((x) => x.slag).join()) why.push('tecknen ska vara samma, i samma ordning');
      if (!why.length) return { text: rena(t), fel, meta };
    }
    if (i === uc.attempts) fel.push(`rättelsen gick inte att använda: ${why.join('; ')}`);
    prompt = `${data}\n\nDitt förra svar:\n${svar.content}\n\nRättelsen gick inte att använda: ${why.join('; ')}. Rätta samma sakfel igen och svara med samma JSON.`;
  }
  return { text, fel, meta };
}

// ---------- om det hjälper ----------

// Analysernas tips i omgången mot chanserna. med: analyserna hade lärdomar i underlaget.
export function matningen(omgang, arkivrader) {
  const m = new Map(omgang.matcher.map((x) => [String(x.id), x]));
  const ut = { id: omgang.id, n: 0, ok: 0, vantat: 0, var: 0, med: 0 };
  for (const a of arkivrader) {
    const x = m.get(a.id);
    const u = x && !x.struken ? utfallAv(x.resultat) : null;
    if (u == null || !Array.isArray(x.modell)) continue;
    const p = chansen(a.tecken, x.modell) / 100;
    ut.n += 1;
    ut.ok += satt(a.tecken, u) ? 1 : 0;
    ut.vantat += p;
    ut.var += p * (1 - p);
    if (Array.isArray(a.lardomar)) ut.med += 1;
  }
  for (const k of ['vantat', 'var']) ut[k] = Math.round(ut[k] * 100) / 100;
  return ut;
}

// Före och efter att lärdomarna började gälla, och vad det går att säga om skillnaden.
// svar: 'for tidigt', 'ingen skillnad', 'battre' eller 'samre'.
export function hjalperDet(omgangar) {
  const lagg = (l) => l.reduce((s, o) => ({ n: s.n + o.n, ok: s.ok + o.ok, vantat: s.vantat + o.vantat, var: s.var + o.var }), { n: 0, ok: 0, vantat: 0, var: 0 });
  const fore = lagg(omgangar.filter((o) => !o.med));
  const efter = lagg(omgangar.filter((o) => o.med));
  let svar = 'for tidigt';
  if (efter.n >= uc.matning.minstMatcher && fore.n) {
    const d = (efter.ok - efter.vantat) / efter.n - (fore.ok - fore.vantat) / fore.n;
    const sd = Math.sqrt(efter.var / efter.n ** 2 + fore.var / fore.n ** 2);
    svar = d > uc.matning.sakerVid * sd ? 'battre' : d < -uc.matning.sakerVid * sd ? 'samre' : 'ingen skillnad';
  }
  return { fore, efter, svar };
}

// ---------- hela utvärderingen ----------

// historik: data/tippar-historik.json, kuponger: kuponghistorikens lista, analyser: data/analyser.json:s lista,
// arkiv: raderna i data/analys-arkiv.jsonl, fil: data/utvardering.json (eller null). delar: missarna som redan är
// skrivna sedan en avbruten körning (ändras på plats), sparaDelar(): sparar dem. minne: mappen för lagens matcher (tecken.mjs).
// lasFore(fil, tid): en fil i data/ som den stod i repot vid tiden, eller null.
// medLardomar: false skriver bara om texterna och låter lärdomarna stå.
// → { fil, arkiv, meta, rader } med det nya inlagt. Fel från Claude Code kastas.
export async function utvardera(omgang, { historik, kuponger, analyser, arkiv, fil, site, delar = {}, sparaDelar = () => {}, minne = null, lasFore = () => null, claude = claudeSvar, fetchImpl = globalThis.fetch, logg = () => {}, now = () => new Date(), medLardomar = true }) {
  // Läget före avspark och matchrapporten, match för match.
  const fore = new Map();
  const rapporter = new Map();
  const korta = new Map();
  for (const m of omgang.matcher.filter((x) => !x.struken)) {
    const id = String(m.id);
    try {
      const d = await matchfilen(id, { site, fetchImpl });
      if (!d) continue;
      const ra = await matchrapporten(d, { fetchImpl });
      const rapport = ra && rapportAv(ra, { hemma: d.match.home, borta: d.match.away });
      if (rapport) rapporter.set(id, rapport);
      const k = ra && iKorthet(ra);
      if (k) korta.set(id, k);
      const x = { skador: skadorna(d), skrivet: skrivetFore(id, m.avspark, lasFore) };
      fore.set(id, x);
      x.tecken = await tecknen(d, { fetchImpl, minne, medElvan: true, folk: Array.isArray(m.folket) ? m.folket : null });
    } catch (err) { logg(`utvärdering: underlaget till ${m.match}: ${err.message}`); }
  }
  const forhand = new Map([...fore].filter(([, x]) => x.tecken).map(([id, x]) => [id, kortTecken(x.tecken)]));

  const nyaRader = tillArkivet(omgang, analyser, forhand).filter((a) => !arkiv.some((x) => x.id === a.id && x.omgang === a.omgang));
  const allt = [...arkiv, ...nyaRader];
  const rader = rakna(omgang, kuponger, new Map(allt.filter((a) => a.omgang === omgang.id).map((a) => [a.id, a])));
  const namn = Object.fromEntries((omgang.gang || []).map((g) => [g.id, Tippoang.kallas(g)]));
  const meta = { searches: 0, fetches: 0, seconds: 0, dollars: 0, anrop: 0 };
  const plussa = (m) => { if (!m) return; meta.anrop += 1; for (const k of ['searches', 'fetches', 'seconds', 'dollars']) meta[k] += m[k] || 0; };
  let model = uc.model;

  const missade = rader.filter((r) => r.gangMiss);
  const fel = [];
  for (const r of missade) {
    if (delar[r.id]) continue;
    const s = await skrivMiss(r, rapporter.get(r.id), { namn, fore: fore.get(r.id), claude, now });
    plussa(s.meta);
    if (!s.ok) { fel.push(s.error); logg(`utvärdering: ${s.error}`); continue; }
    if (s.model) model = s.model;
    delar[r.id] = s.miss;
    sparaDelar();
    logg(`utvärdering: ${r.match}: ${s.miss.tecken.map((t) => t.slag).join(', ') || s.miss.dom} (${s.meta.seconds} s, ${s.meta.searches} sökningar, ${s.meta.fetches} sidor)`);
  }
  if (missade.length && !missade.some((r) => delar[r.id])) throw new Error(fel[0] || 'ingen miss gick att skriva');

  // Genomläsningen: alla texter tillsammans, och slutsatsen. (Utan gängets kupong finns ingen omgång att döma.)
  const texter = Object.fromEntries(missade.filter((r) => delar[r.id]).map((r) => [r.id, { ...delar[r.id], ...rena(delar[r.id]) }]));
  const forlopp = forloppet(rader, korta);
  let runt = { rubrik: null, slutsats: null, traffar: [] };
  if (rader.some((r) => r.kupong)) {
    const tidigare = ((historik && historik.omgangar) || []).filter((o) => o.klar && o.id < omgang.id)
      .map((o) => {
        const u = ((fil && fil.omgangar) || []).find((x) => x.id === o.id);
        return { datum: o.datum, rader: rakna(o, kuponger, new Map()), tecken: u ? u.missar.flatMap((m) => (m.tecken ? m.tecken.map((t) => t.slag) : [m.slag]).filter(Boolean).map((x) => uc.slag[x])) : null };
      })
      .filter((o) => o.rader.some((r) => r.kupong)).slice(-uc.slutsats.tidigare);
    const g = await lasIgenom(rader, missade.filter((r) => delar[r.id]).map((r) => ({ r, m: delar[r.id] })), { tidigare, fore, forlopp, namn, claude });
    plussa(g.meta);
    if (g.fel) logg(`utvärdering: genomläsningen: ${g.fel}`);
    runt = { rubrik: g.rubrik, slutsats: g.slutsats, traffar: g.traffar };
    for (const [id, t] of Object.entries(g.texter)) Object.assign(texter[id], t);
  }

  // Granskningen sist, så att inget sakfel slinker in på vägen.
  await Promise.all(missade.filter((x) => delar[x.id]).map(async (r) => {
    const g = await granska(r, rapporter.get(r.id), texter[r.id], { namn, fore: fore.get(r.id), claude });
    plussa(g.meta);
    if (g.fel.length) logg(`utvärdering: granskningen av ${r.match}: ${g.fel.join('; ')}`);
    Object.assign(texter[r.id], g.text);
  }));

  // Lärdomarna: de som finns prövas på omgången, och nya föreslås ur den och prövas på de äldre.
  const facit = new Map(((historik && historik.omgangar) || []).flatMap((o) => o.matcher.filter((m) => !m.struken).map((m) => [String(m.id), utfallAv(m.resultat)])));
  const iOmgangen = allt.filter((a) => a.omgang === omgang.id);
  // Skrivs omgången om får den nya lärdomar, om de den gav förut inte har hunnit prövas på någon senare omgång.
  const gamlaLardomar = (fil && fil.lardomar) || [];
  const omprovas = (l) => medLardomar && l.fodd.omgang === omgang.id && !l.sedd.some((x) => x > omgang.id);
  let lardomar = gamlaLardomar.filter((l) => !omprovas(l));
  const aktiva = lardomar.filter((l) => medLardomar && galler(l) && !l.sedd.includes(omgang.id));
  if (aktiva.length && iOmgangen.length) {
    const p = await prova(aktiva, iOmgangen, facit, { claude });
    if (!p) logg('utvärdering: svaret om lärdomarna gick inte att läsa, de prövas inte på omgången');
    else {
      plussa(p.meta);
      lardomar = lardomar.map((l) => (p.perId[l.id] ? avgor(medProv(l, p.perId[l.id], [omgang.id]), omgang.id) : l));
    }
  }
  const plats = !medLardomar ? 0 : Math.min(uc.lardomar.nyaPerOmgang, uc.lardomar.hogst - lardomar.filter(galler).length);
  if (plats > 0 && iOmgangen.length) {
    const lagen = [...new Set(omgang.matcher.flatMap((m) => String(m.match).split(' – ')).flatMap((x) => [x, ...x.split(' ').filter((o) => o.length > 5 && !/^(United|County|Athletic|Wanderers|Rangers|Rovers|Albion|Hotspur|Orient|Argyle|Forest|Palace|Villa)$/.test(o))]))];
    const f = await foreslaNya(rader.filter((r) => r.utfall != null && r.arkiv).map((r) => ({
      nr: r.nr, match: r.match, 'chanser i procent': procent(r.chans), 'analysens tips': r.analys, satt: r.analysMiss ? 'nej' : 'ja', resultat: r.resultat, 'tecknet som kom': T[r.utfall],
      ...(delar[r.id] ? { 'tecknet vi gick förbi': delar[r.id].tecken.length ? texter[r.id].tecken.map((t) => `${uc.slag[t.slag]}: ${t.text}`).join(' ') : `inget (${uc.domar[delar[r.id].dom].toLowerCase()})` } : {}),
      ...(rapporter.has(r.id) && rapporter.get(r.id)['röda kort'] !== 'inga' ? { 'röda kort': rapporter.get(r.id)['röda kort'] } : {}),
      ...(r.arkiv.forhand ? { 'tecknen på förhand': r.arkiv.forhand } : {}),
      'analysen före avspark': [r.arkiv.ingress, ...r.arkiv.stycken, r.arkiv.tips].filter(Boolean).join('\n'),
    })), lardomar, { antal: uc.lardomar.forslag, namn: lagen, claude });
    plussa(f.meta);
    if (!f.nya.length) logg(`utvärdering: inga nya lärdomar (${String((f.meta && f.meta.content) || '').replace(/\s+/g, ' ').slice(0, 300)})`);
    let nr = Math.max(0, ...gamlaLardomar.map((l) => Number(String(l.id).slice(1)) || 0));
    let nya = f.nya.map((l) => ({
      id: `L${nr += 1}`, nar: l.nar, da: l.da, slag: l.slag, mening: l.mening, facit: l.facit, lage: 'prövas', prov: [], sedd: [omgang.id],
      fodd: { omgang: omgang.id, matcher: l.matcher.map((n) => rader.find((r) => r.nr === n)).filter(Boolean).map((r) => r.id) },
    }));
    const omg = [...new Set(allt.map((a) => a.omgang))].filter((x) => x !== omgang.id).sort().slice(-uc.lardomar.bakatOmgangar);
    if (nya.length && omg.length) {
      const p = await prova(nya, allt.filter((a) => omg.includes(a.omgang)), facit, { claude });
      if (!p) { logg('utvärdering: provet av de nya lärdomarna gick inte att läsa, så de sparas inte'); nya = []; } else {
        plussa(p.meta);
        nya = nya.map((l) => avgor(medProv(l, p.perId[l.id] || [], omg), omgang.id));
      }
    }
    // De som klarade sig bäst får plats. De strukna sparas också, så att de inte föreslås igen.
    const klarade = nya.filter(galler).sort((a, b) => stallning(b.prov).z - stallning(a.prov).z).slice(0, plats);
    nya = nya.filter((l) => !galler(l) || klarade.includes(l));
    lardomar.push(...nya);
    const strukna = lardomar.filter((l) => !galler(l)).slice(-uc.lardomar.strukna);
    lardomar = lardomar.filter((l) => galler(l) || strukna.includes(l));
  }

  const medRad = (r) => ({
    id: r.id, nr: r.nr, match: r.match, gang: r.kupong, tips: r.tips, analys: r.analys,
    utfall: T[r.utfall], resultat: r.resultat, chans: r.kupong ? chansen(r.kupong, r.chans) : null, chansen: r.chans, ...texter[r.id],
    ...(fore.get(r.id) && fore.get(r.id).tecken ? { vag: fore.get(r.id).tecken.vag.map((x) => [x.id, x.till === 'X' ? 'x' : x.till === 'home' ? 'h' : 'b', x.z]) } : {}),
    ...(korta.has(r.id) && skotten(korta.get(r.id)) ? { skott: skotten(korta.get(r.id)) } : {}),
  });
  const kup = rader.filter((r) => r.kupong && r.utfall != null);
  const post = {
    id: omgang.id, namn: omgang.namn || null, datum: omgang.datum, skriven: now().toISOString(), model, version: uc.promptVersion,
    tecken: kup.length ? { ok: kup.filter((r) => !r.gangMiss).length, n: kup.length, vantat: Math.round(kup.reduce((s, r) => s + (chansen(r.kupong, r.chans) || 0), 0) / 10) / 10 } : null,
    ...runt, ...(forlopp ? { forlopp } : {}), missar: missade.filter((r) => delar[r.id]).map(medRad),
  };
  const gamla = (fil && fil.omgangar) || [];
  const matning = [...((fil && fil.matning && fil.matning.omgangar) || []).filter((o) => o.id !== omgang.id), matningen(omgang, iOmgangen)].sort((a, b) => a.id.localeCompare(b.id));
  return {
    fil: {
      uppdaterad: now().toISOString(), omgangar: [...gamla.filter((o) => o.id !== omgang.id), post].sort((a, b) => a.id.localeCompare(b.id)), lardomar,
      matning: { omgangar: matning, ...hjalperDet(matning) },
    },
    arkiv: allt, nyaRader: nyaRader.length, meta, saknas: fel, post, vantat: med1(post.tecken ? post.tecken.vantat : 0),
  };
}
