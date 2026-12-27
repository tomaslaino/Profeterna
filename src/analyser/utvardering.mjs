// Utvärderingen efter omgången (config/utvardering.js): varför gänget missade en match, vad de hade kunnat göra annorlunda, och lärdomarna till nästa analyser (src/analyser/lardomar.mjs).
// Körs av scripts/analyser/skriv.mjs när omgången är klar i data/tippar-historik.json.
//
// data/utvardering.json (till sajten):
//   { uppdaterad, omgangar: [{ id, namn, datum, skriven, model, version, tecken: { ok, n, vantat },
//     fordelning: { bast, hade } | null, missar: [{ id, nr, match, gang, tips, analys, utfall, resultat, chans, dom,
//     forklaring, annorlunda, kallor }] }], lardomar: [lärdomarna, se lardomar.mjs],
//     matning: { omgangar: [{ id, n, ok, vantat, var, med }] } }
// data/analys-arkiv.jsonl (stannar i repot): analysen av varje match som den stod vid avspark, en rad per
// match, så att lärdomar kan prövas på äldre omgångar (data/analyser.json har bara två veckor).

import uc from '../../config/utvardering.js';
import newsCfg from '../../config/news.js';
import comp from '../../config/competitions.js';
import Tippoang from '../../public/tippoang.js';
import { citer, see, jsonOf, unknownNumbers } from './kontroller.mjs';
import { claudeSvar } from './claude.mjs';
import { avgor, foreslaNya, galler, medProv, prova, stallning } from './lardomar.mjs';

const T = ['1', 'X', '2'];
const H = 3600000;
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const ESPN_LIGA = Object.fromEntries([...comp.COMPETITIONS, ...(comp.INTERNATIONAL || [])].filter((c) => c.espn).map((c) => [c.id, c.espn]));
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

// Samma antal spikar, halv- och helgarderingar som på gängets kupong, lagda där chanserna säger att de gör mest nytta.
// Spelregeln läses alltså ur kupongen själv. → { bast: så många rätt det väntades ge, hade: så många det hade gett,
// tecken: match-id → tecknet där, kostar: match-id → så många väntade rätt gängets val i matchen kostade } eller null.
export function fordelningen(rader) {
  const med = rader.filter((r) => r.kupong && r.chans && r.utfall != null);
  if (med.length < 6) return null;
  const antal = [1, 2, 3].map((n) => med.filter((r) => r.kupong.length === n).length);
  // last: raden där gängets eget tecken ligger fast
  const lagg = (last = -1) => {
    const minne = new Map();
    const fran = (i, kvar) => {
      if (i === med.length) return { v: 0 };
      const nyckel = `${i}:${kvar}`;
      if (minne.has(nyckel)) return minne.get(nyckel);
      const p = [0, 1, 2].map((j) => [med[i].chans[j], j]).sort((a, b) => b[0] - a[0]);
      let bast = null;
      kvar.forEach((k, n) => {
        if (!k || (i === last && med[i].kupong.length !== n + 1)) return;
        const tecken = i === last ? med[i].kupong : p.slice(0, n + 1).map((x) => x[1]).sort().map((j) => T[j]).join('');
        const sen = fran(i + 1, kvar.map((x, j) => (j === n ? x - 1 : x)));
        const v = sen.v + chansen(tecken, med[i].chans) / 100;
        if (Number.isFinite(v) && (!bast || v > bast.v + 1e-9)) bast = { v, tecken, sen };
      });
      bast = bast || { v: -Infinity };
      minne.set(nyckel, bast);
      return bast;
    };
    return fran(0, antal);
  };
  const b = lagg();
  const tecken = new Map();
  for (let i = 0, x = b; i < med.length; i += 1, x = x.sen) tecken.set(med[i].id, x.tecken);
  return {
    bast: Math.round(b.v * 10) / 10, hade: med.filter((r) => satt(tecken.get(r.id), r.utfall)).length, tecken,
    kostar: new Map(med.map((r, i) => [r.id, Math.max(0, b.v - lagg(i).v)])),
  };
}

// Domen över en miss, ur det som var känt före avspark, så att den inte kan bli efterklok:
//   fel    garderingarna låg fel: lagda efter chanserna hade de täckt tecknet som kom, och valet kostade minst kostar rätt
//   otur   kupongens tecken hade minst oturFran procents chans
//   jamnt  annars
export function domen(r, f) {
  if (f && satt(f.tecken.get(r.id), r.utfall) && f.kostar.get(r.id) >= uc.kostar) return 'fel';
  const p = chansen(r.kupong, r.chans);
  return p != null && p >= uc.oturFran ? 'otur' : 'jamnt';
}

// ---------- arkivet ----------

// Analysen som den stod vid avspark, för matcherna i omgången. En analys som skrevs efter avspark räknas inte.
export function tillArkivet(omgang, analyser) {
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
  const mal = handelser.filter((e) => /goal|penalty - scored/i.test(typ(e)) && !/disallowed|no goal/i.test(typ(e))).map((e) => rad(e, /own goal/i.test(typ(e)) ? ', självmål' : /penalty/i.test(typ(e)) ? ', straff' : /header/i.test(typ(e)) ? ', nick' : /free.?kick/i.test(typ(e)) ? ', frispark' : ''));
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

export async function matchrapporten(rad, { site, fetchImpl = globalThis.fetch }) {
  const d = await hamta(`${site}/data/match/${rad.id}.json?t=${Date.now()}`, fetchImpl);
  const liga = d && d.match && ESPN_LIGA[d.match.comp];
  if (!liga) return null;
  const r = await hamta(`${ESPN}/${liga}/summary?event=${rad.id}`, fetchImpl);
  return rapportAv(r, { hemma: d.match.home, borta: d.match.away });
}

// ---------- missarna ----------

const procent = (c) => (c ? { 1: c[0], X: c[1], 2: c[2] } : 'okänt');

// Underlaget till en miss. f: fordelningen, rader: hela omgången (var garderingarna låg i stället).
export function missUnderlag(r, rapport, { namn, f, rader, dom }) {
  const a = r.arkiv;
  // Behövdes en gardering till får den tas från en annan match, där den gjorde minst nytta efter chanserna. Saknas den i flera
  // av missarna får de var sin, så att samma gardering inte räddar två matcher.
  const mindre = (x) => f && f.tecken.has(x.id) && x.kupong.length < f.tecken.get(x.id).length;
  const fran = !mindre(r) ? null : rader.filter((x) => f.tecken.has(x.id) && x.kupong.length > f.tecken.get(x.id).length)
    .sort((x, y) => (y.kupong.length - f.tecken.get(y.id).length) - (x.kupong.length - f.tecken.get(x.id).length) || chansen(f.tecken.get(y.id), y.chans) - chansen(f.tecken.get(x.id), x.chans))[rader.filter((x) => x.gangMiss && mindre(x)).indexOf(r)] || null;
  return {
    match: r.match,
    före_avspark: {
      'chanser i procent': procent(r.chans),
      ...(a ? { analysen: { rubrik: a.rubrik, text: [a.ingress, ...a.stycken].filter(Boolean).join('\n'), tipset: a.tips } } : {}),
      ...(r.motivering ? { 'gängets anteckningar': Object.fromEntries(Object.entries(r.motivering).map(([k, v]) => [namn[k] || k, v])) } : {}),
    },
    tecknen: {
      ...(r.kupong ? { 'gängets kupong': r.kupong, 'chansen för kupongens tecken': chansen(r.kupong, r.chans) } : { 'gängets kupong': 'finns inte, bara deras egna tips' }),
      ...Object.fromEntries(Object.entries(r.tips).map(([k, v]) => [namn[k] || k, v])),
      ...(r.analys ? { analysen: r.analys } : {}),
      ...(f && f.tecken.has(r.id) ? { 'med lika många garderingar, lagda efter chanserna': f.tecken.get(r.id), 'chansen för det': chansen(f.tecken.get(r.id), r.chans) } : {}),
      ...(fran ? { 'garderingen hade kunnat tas från': { match: fran.match, kupongen: fran.kupong, 'där hade räckt': f.tecken.get(fran.id), 'chansen för det': chansen(f.tecken.get(fran.id), fran.chans), 'hade vi då missat den matchen': satt(f.tecken.get(fran.id), fran.utfall) ? 'nej' : 'ja' } } : {}),
    },
    resultat: r.resultat, 'tecknet som kom': T[r.utfall],
    domen: uc.domar[dom],
    matchen: rapport || 'ingen matchrapport',
  };
}

// Namnen i texten som inte står i underlaget eller det Claude läste: ord med stor bokstav inne i en mening. (Ett ord som
// börjar en mening går inte att skilja från ett vanligt ord och kontrolleras inte.)
export function okandaNamn(text, kant) {
  const hela = ` ${platt(allText(kant))} `;
  const ut = [];
  for (const m of String(text || '').matchAll(/(?<=[\p{Ll}\d,;:)–-]\s)\p{Lu}[\p{L}’'-]+/gu)) {
    const n = platt(m[0]);
    // (genitiv: Cardiffs)
    if (n.length > 2 && !hela.includes(` ${n}`) && !hela.includes(` ${n.replace(/s$/, '')} `)) ut.push(m[0]);
  }
  return [...new Set(ut)];
}

// → { ok: true, miss: { dom, forklaring, annorlunda, kallor }, meta } eller { ok: false, error }.
export async function skrivMiss(r, rapport, { namn = {}, f = null, rader = [], claude = claudeSvar, now = () => new Date() } = {}) {
  const dom = domen(r, f);
  const underlag = missUnderlag(r, rapport, { namn, f, rader, dom });
  const opts = { system: uc.missPrompt, model: uc.model, effort: uc.effort, timeoutMs: uc.timeoutMs };
  const fraga = `Nu är det ${now().toISOString().slice(0, 10)}. Matchen spelades ${String(r.avspark).slice(0, 10)}.\n\nMatchen (JSON):\n${JSON.stringify(underlag)}`;
  const seen = new Map();
  if (rapport && rapport.referat && rapport.referat.url) see(seen, rapport.referat.url, rapport.referat.rubrik);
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
    const forklaring = j && str(j['förklaring']);
    const annorlunda = j && str(j.annorlunda);
    const why = [];
    if (!forklaring || !annorlunda) why.push('inte båda delarna i rätt form');
    else {
      const kant = [underlag, read.join('\n')];
      for (const [vad, text] of [['förklaringen', forklaring], ['annorlunda', annorlunda]]) {
        const max = vad === 'förklaringen' ? uc.ord.forklaring : uc.ord.annorlunda;
        if (ordAntal(text) > max * 1.35) why.push(`för många ord i ${vad} (${ordAntal(text)}, högst ${max})`);
      }
      const tal = unknownNumbers([forklaring, annorlunda], kant);
      if (tal.length) why.push(`tal som varken står i underlaget eller på en läst sida (${tal.join(', ')})`);
      const okanda = okandaNamn(`${forklaring} ${annorlunda}`, kant);
      if (okanda.length) why.push(`namn som varken står i underlaget eller på en läst sida (${okanda.join(', ')})`);
    }
    if (!why.length) {
      const { fix, list } = citer(Array.isArray(j['källor']) ? j['källor'].filter((x) => x && typeof x.url === 'string') : [], seen);
      return { ok: true, meta, miss: { dom, forklaring: fix(forklaring), annorlunda: fix(annorlunda), kallor: list }, model: svar.model };
    }
    problem = why.join('; ');
    if (i === uc.attempts) break;
    svar = await claude({ ...opts, tools: [], prompt: `${fraga}${read.length ? `\n\nDu har redan läst och kan inte söka mer. Det här läste du:\n${read.join('\n\n').slice(0, 40000)}` : ''}\n\nDitt förra svar:\n${svar.content}\n\nDet hade fel: ${problem}. Skriv om det och svara bara med samma JSON.` });
  }
  return { ok: false, error: `${r.match}: ${problem}` };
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
// skrivna sedan en avbruten körning (ändras på plats), sparaDelar(): sparar dem.
// → { fil, arkiv, meta, rader } med det nya inlagt. Fel från Claude Code kastas.
export async function utvardera(omgang, { historik, kuponger, analyser, arkiv, fil, site, delar = {}, sparaDelar = () => {}, claude = claudeSvar, fetchImpl = globalThis.fetch, logg = () => {}, now = () => new Date() }) {
  const nyaRader = tillArkivet(omgang, analyser).filter((a) => !arkiv.some((x) => x.id === a.id && x.omgang === a.omgang));
  const allt = [...arkiv, ...nyaRader];
  const rader = rakna(omgang, kuponger, new Map(allt.filter((a) => a.omgang === omgang.id).map((a) => [a.id, a])));
  const namn = Object.fromEntries((omgang.gang || []).map((g) => [g.id, Tippoang.kallas(g)]));
  const meta = { searches: 0, fetches: 0, seconds: 0, dollars: 0, anrop: 0 };
  const plussa = (m) => { if (!m) return; meta.anrop += 1; for (const k of ['searches', 'fetches', 'seconds', 'dollars']) meta[k] += m[k] || 0; };
  let model = uc.model;

  const rapporter = new Map();
  for (const r of rader.filter((x) => x.utfall != null)) {
    try {
      const rapport = await matchrapporten(r, { site, fetchImpl });
      if (rapport) rapporter.set(r.id, rapport);
    } catch (err) { logg(`utvärdering: matchrapporten för ${r.match}: ${err.message}`); }
  }
  const missade = rader.filter((r) => r.gangMiss);
  const fordelning = fordelningen(rader);
  const fel = [];
  for (const r of missade) {
    if (delar[r.id]) continue;
    const s = await skrivMiss(r, rapporter.get(r.id), { namn, f: fordelning, rader, claude, now });
    plussa(s.meta);
    if (!s.ok) { fel.push(s.error); logg(`utvärdering: ${s.error}`); continue; }
    if (s.model) model = s.model;
    delar[r.id] = s.miss;
    sparaDelar();
    logg(`utvärdering: ${r.match}: ${s.miss.dom} (${s.meta.seconds} s, ${s.meta.searches} sökningar, ${s.meta.fetches} sidor)`);
  }
  if (missade.length && !missade.some((r) => delar[r.id])) throw new Error(fel[0] || 'ingen miss gick att skriva');

  // Lärdomarna: de som finns prövas på omgången, och nya föreslås ur den och prövas på de äldre.
  const facit = new Map(((historik && historik.omgangar) || []).flatMap((o) => o.matcher.filter((m) => !m.struken).map((m) => [String(m.id), utfallAv(m.resultat)])));
  const iOmgangen = allt.filter((a) => a.omgang === omgang.id);
  let lardomar = [...((fil && fil.lardomar) || [])];
  const aktiva = lardomar.filter((l) => galler(l) && !l.sedd.includes(omgang.id));
  if (aktiva.length && iOmgangen.length) {
    const p = await prova(aktiva, iOmgangen, facit, { claude });
    if (!p) logg('utvärdering: svaret om lärdomarna gick inte att läsa, de prövas inte på omgången');
    else {
      plussa(p.meta);
      lardomar = lardomar.map((l) => (p.perId[l.id] ? avgor(medProv(l, p.perId[l.id], [omgang.id]), omgang.id) : l));
    }
  }
  const plats = Math.min(uc.lardomar.nyaPerOmgang, uc.lardomar.hogst - lardomar.filter(galler).length);
  if (plats > 0 && iOmgangen.length) {
    const lagen = [...new Set(omgang.matcher.flatMap((m) => String(m.match).split(' – ')).flatMap((x) => [x, ...x.split(' ').filter((o) => o.length > 5 && !/^(United|County|Athletic|Wanderers|Rangers|Rovers|Albion|Hotspur|Orient|Argyle|Forest|Palace|Villa)$/.test(o))]))];
    const f = await foreslaNya(rader.filter((r) => r.utfall != null && r.arkiv).map((r) => ({
      nr: r.nr, match: r.match, 'chanser i procent': procent(r.chans), 'analysens tips': r.analys, satt: r.analysMiss ? 'nej' : 'ja', resultat: r.resultat, 'tecknet som kom': T[r.utfall],
      ...(rapporter.has(r.id) ? { statistik: rapporter.get(r.id).statistik, 'röda kort': rapporter.get(r.id)['röda kort'] } : {}),
      ...(delar[r.id] ? { förklaring: delar[r.id].forklaring, dom: uc.domar[delar[r.id].dom] } : {}),
      'analysen före avspark': [r.arkiv.ingress, ...r.arkiv.stycken, r.arkiv.tips].filter(Boolean).join('\n'),
    })), lardomar, { antal: uc.lardomar.forslag, namn: lagen, claude });
    plussa(f.meta);
    if (!f.nya.length) logg(`utvärdering: inga nya lärdomar (${String((f.meta && f.meta.content) || '').replace(/\s+/g, ' ').slice(0, 300)})`);
    let nr = Math.max(0, ...lardomar.map((l) => Number(String(l.id).slice(1)) || 0));
    let nya = f.nya.map((l) => ({
      id: `L${nr += 1}`, nar: l.nar, da: l.da, lage: 'prövas', prov: [], sedd: [omgang.id],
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
    utfall: T[r.utfall], resultat: r.resultat, chans: r.kupong ? chansen(r.kupong, r.chans) : null, chansen: r.chans, ...delar[r.id],
  });
  const kup = rader.filter((r) => r.kupong && r.utfall != null);
  const post = {
    id: omgang.id, namn: omgang.namn || null, datum: omgang.datum, skriven: now().toISOString(), model, version: uc.promptVersion,
    tecken: kup.length ? { ok: kup.filter((r) => !r.gangMiss).length, n: kup.length, vantat: Math.round(kup.reduce((s, r) => s + (chansen(r.kupong, r.chans) || 0), 0) / 10) / 10 } : null,
    fordelning: fordelning && { bast: fordelning.bast, hade: fordelning.hade }, missar: missade.filter((r) => delar[r.id]).map(medRad),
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
