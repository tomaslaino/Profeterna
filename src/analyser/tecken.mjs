// Tecknen på förhand: det som gick att veta om de två lagen före avspark, uträknat ur deras matcher den här säsongen.
// Tröttheten, tränarbytet, spelarna som är tillbaka eller borta, formen mot chanserna (turen), kanterna, inläggen och
// hörnorna, motståndarens uppställning och målen efter paus. (2026-12-27, gängets önskemål: utvärderingen ska säga vilka
// tecken som fanns, inte hur garderingarna borde ha legat.)
//
// Läses av utvärderingen (utvardering.mjs), av lärdomarnas prov (genom arkivet) och av nästa analyser (artikel.mjs), så
// att alla tre ser samma sak. Bara matcher som var slut före avspark räknas, så inget här kan vara efterklokt.
//
// Källor: ESPN (lagets matcher, elvorna, bytena och avsluten minut för minut), matchens fil på sajten (xG och spelarnas
// säsong) och Wikipedias lista över tränarna, som den såg ut före avspark.

import fs from 'node:fs';
import path from 'node:path';
import uc from '../../config/utvardering.js';
import comp from '../../config/competitions.js';
import { tabellen, vagen } from './parametrar.mjs';

const C = uc.tecken;
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const LIGA = Object.fromEntries([...comp.COMPETITIONS, ...(comp.INTERNATIONAL || [])].filter((c) => c.espn).map((c) => [c.id, c.espn]));
const DAG = 86400000;
const med1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
const platt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} och ${l.at(-1)}`);
const summa = (l, f) => l.reduce((s, x) => s + (f(x) || 0), 0);
const antal = (n, en, flera) => `${n} ${n === 1 ? en : flera}`;

// (ESPN svarar 403 en stund när frågorna kommer för tätt, och då väntar alla)
let paus = null;
let nasta = 0;
async function hamta(url, fetchImpl, forsok = 1) {
  if (paus) await paus;
  // (och frågorna till ESPN går i en jämn takt)
  if (url.startsWith(ESPN) && fetchImpl === globalThis.fetch) {
    const nar = Math.max(Date.now(), nasta);
    nasta = nar + C.taktMs;
    await new Promise((ok) => { setTimeout(ok, nar - Date.now()); });
  }
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(30000), headers: { accept: 'application/json' } });
  if (res.status === 404) return null;
  if ((res.status === 403 || res.status === 429) && forsok < 4) {
    paus = paus || new Promise((ok) => { setTimeout(ok, C.pausSek * 1000); }).then(() => { paus = null; });
    return hamta(url, fetchImpl, forsok + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url.replace(/\?.*$/, '')})`);
  return res.json();
}

// Ett par i taget, så att källan inte får allt på en gång.
async function alla(lista, f, samtidigt = C.samtidigt) {
  const ut = new Array(lista.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(samtidigt, lista.length) }, async () => {
    while (i < lista.length) { const k = i; i += 1; ut[k] = await f(lista[k], k); }
  }));
  return ut;
}

// ---------- en match i korthet ----------

const minut = (e) => Math.min(90, Math.max(0, Math.round(Number(e.clock && e.clock.value) / 60) || 0));
const KANT = { v: /^(LB|LWB|LW|AM-L|CF-L|LF)$/, h: /^(RB|RWB|RW|AM-R|CF-R|RF)$/ };

// Ett avslut ur matchrapporten: { v, h: från den kanten (skottet eller inlägget), i: på inlägg, f: efter hörna eller
// frispark, k: på kontring, n: nick, b: innanför straffområdet, m: minut, mal }.
function avslut(text, m, plats) {
  const passare = (/Assisted by ([^.]+?)(?: with | following |\.|$)/.exec(text) || [])[1];
  const p = passare && plats.get(platt(passare));
  const inlagg = /with a cross/i.test(text);
  const sida = (x, ord) => new RegExp(`(from the|on the|long range on the) ${ord}|from the ${ord} side`, 'i').test(text) || Boolean(inlagg && p && KANT[x].test(p));
  return {
    v: sida('v', 'left'), h: sida('h', 'right'), i: inlagg, f: /following a (corner|set piece)|free kick/i.test(text), k: /fast break/i.test(text), n: / header /i.test(text),
    b: !/outside the box|long range|more than \d+ yards/i.test(text), m, mal: /^Goal/i.test(text), av: inlagg && passare ? passare : null,
  };
}

// Matchen i korthet ur ESPN:s rapport, så som den sparas: { id, d: datum, liga, lag: { home, away } } med lagets id, namn,
// mål, uppställning, startelva, spelade minuter, avslut, målminuter och röda kort. null när matchen inte är slut.
export function iKorthet(r) {
  const c = r && r.header && r.header.competitions && r.header.competitions[0];
  if (!c || !(c.status && c.status.type && c.status.type.completed)) return null;
  const lag = {};
  for (const x of c.competitors || []) lag[x.homeAway] = { id: String(x.team.id), namn: x.team.displayName, mal: Number(x.score) || 0, upp: null, elva: [], bank: [], min: {}, avslut: [], malmin: [], skyttar: [], passare: [], straff: 0, rott: [], gula: [], st: null };
  if (!lag.home || !lag.away) return null;
  const av = (id) => (lag.home.id === String(id) ? lag.home : lag.away.id === String(id) ? lag.away : null);
  const plats = new Map();
  for (const t of r.rosters || []) {
    const l = lag[t.homeAway];
    if (!l) continue;
    l.upp = t.formation || null;
    for (const p of t.roster || []) {
      if (!p.athlete) continue;
      const s = { id: String(p.athlete.id), namn: p.athlete.displayName, pos: (p.position && p.position.abbreviation) || '' };
      if (p.starter) { l.elva.push(s); l.min[s.id] = 90; plats.set(platt(s.namn), s.pos); } else l.bank.push({ id: s.id, namn: s.namn });
    }
  }
  for (const e of r.keyEvents || []) {
    const typ = String((e.type && e.type.text) || '');
    const l = e.team && av(e.team.id);
    const vem = (e.participants || []).map((p) => p.athlete && String(p.athlete.id));
    if (!l) continue;
    if (/substitution/i.test(typ) && vem[0] && vem[1]) { l.min[vem[0]] = 90 - minut(e); l.min[vem[1]] = minut(e) - (90 - (l.min[vem[1]] ?? 90)); }
    else if (/red card/i.test(typ) && vem[0]) { l.rott.push({ id: vem[0], m: minut(e) }); l.min[vem[0]] = Math.min(l.min[vem[0]] ?? 0, minut(e)); }
    else if (/yellow card/i.test(typ) && vem[0]) l.gula.push(vem[0]);
    else if (/goal|penalty - scored/i.test(typ) && !/disallowed|no goal/i.test(typ)) {
      l.malmin.push(minut(e));
      // (självmål har motståndarens spelare som skytt)
      if (vem[0] && !/own goal/i.test(typ)) { l.skyttar.push(vem[0]); if (vem[1]) l.passare.push(vem[1]); }
    }
    if (/^penalty - /i.test(typ)) l.straff += 1;
  }
  // Lagets siffror i matchen: bollinnehavet, passningarna, hörnorna, räddningarna …
  for (const t of (r.boxscore && r.boxscore.teams) || []) {
    const l = lag[t.homeAway];
    if (!l) continue;
    const st = Object.fromEntries((t.statistics || []).map((x) => [x.name, Number(x.displayValue)]));
    if (st.possessionPct > 0) l.st = { boll: st.possessionPct, pass: st.totalPasses || null, skott: st.totalShots || 0, malskott: st.shotsOnTarget || 0, horn: st.wonCorners || 0, radd: st.saves || 0, foul: st.foulsCommitted || 0, inl: st.totalCrosses || null, lang: st.totalLongBalls || null };
  }
  for (const x of r.commentary || []) {
    const text = String(x.text || '');
    if (!/^(Attempt|Goal|Penalty (saved|missed))/i.test(text) || /^Goal cancelled/i.test(text)) continue;
    const vem = (/\(([^()]+)\) (?:header|left footed|right footed|converts|with )/i.exec(text) || [])[1];
    const l = [lag.home, lag.away].find((y) => platt(y.namn) === platt(vem));
    if (l && !/converts the penalty|penalty/i.test(text)) l.avslut.push(avslut(text, Math.round((x.time && x.time.value) / 60) || 0, plats));
  }
  const v = r.gameInfo && r.gameInfo.venue;
  return { id: String(r.header.id || c.id), d: c.date, liga: (r.header.league && r.header.league.slug) || null, ort: (v && v.address && v.address.city) || null, neutral: Boolean(c.neutralSite), lag };
}

// ---------- platsen och vädret ----------
//
// Open-Meteo, utan nyckel: orten slås upp en gång (orter.json i minnet) och vädret hämtas för de två timmarna från avspark.
// Går det inte att hämta blir det null, och då räknas varken resan eller vädret.

const orter = new Map();
async function platsen(ort, { fetchImpl, minne }) {
  if (!ort) return null;
  ort = ort.split(',')[0].trim();
  const fil = minne && path.join(minne, 'orter.json');
  if (!orter.size && fil && fs.existsSync(fil)) { try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(fil, 'utf8')))) orter.set(k, v); } catch { /* slås upp igen */ } }
  if (orter.has(ort)) return orter.get(ort);
  try {
    const j = await hamta(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(ort)}&count=5&countryCode=GB`, fetchImpl);
    // (den största orten med namnet)
    const t = ((j && j.results) || []).sort((a, b) => (b.population || 0) - (a.population || 0))[0];
    orter.set(ort, t ? [Math.round(t.latitude * 1000) / 1000, Math.round(t.longitude * 1000) / 1000] : null);
    if (fil) { fs.mkdirSync(minne, { recursive: true }); fs.writeFileSync(fil, JSON.stringify(Object.fromEntries(orter))); }
  } catch { return null; }
  return orter.get(ort);
}
async function vadret(plats, d, fetchImpl) {
  if (!plats) return null;
  try {
    const dag = d.slice(0, 10);
    const j = await hamta(`https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${plats[0]}&longitude=${plats[1]}&start_date=${dag}&end_date=${dag}&hourly=temperature_2m,precipitation,wind_gusts_10m`, fetchImpl);
    const h = Number(d.slice(11, 13));
    const tim = (k) => j.hourly[k].slice(h, h + 2).filter((x) => x != null);
    if (!tim('wind_gusts_10m').length) return null;
    return { by: Math.round(Math.max(...tim('wind_gusts_10m'))), regn: Math.round(tim('precipitation').reduce((a, b) => a + b, 0) * 10) / 10, temp: Math.round(tim('temperature_2m')[0]) };
  } catch { return null; }
}

// ---------- lagens matcher ----------

const sasongen = (iso) => { const y = Number(iso.slice(0, 4)); return Number(iso.slice(5, 7)) >= 7 ? y : y - 1; };

// Lagets spelade matcher före avspark den här säsongen, äldst först: [{ id, liga }].
async function schemat(lagId, avspark, fetchImpl) {
  const s = await hamta(`${ESPN}/all/teams/${lagId}/schedule?season=${sasongen(avspark)}`, fetchImpl);
  return ((s && s.events) || []).filter((e) => {
    const c = e.competitions && e.competitions[0];
    // (slut minst två timmar innan den här började)
    return c && c.status && c.status.type && c.status.type.completed && Date.parse(e.date) < Date.parse(avspark) - 3 * 3600000 && !/friendly/i.test((e.league && e.league.slug) || '');
  }).map((e) => ({ id: String(e.id), liga: (e.league && e.league.slug) || null, d: e.date })).sort((a, b) => a.d.localeCompare(b.d));
}

// Matchen i korthet, ur minnet på disk när den har lästs förut (en spelad match ändras inte).
async function matchen(m, { fetchImpl, minne }) {
  const fil = minne && path.join(minne, `${m.id}.json`);
  if (fil && fs.existsSync(fil)) { try { const k = JSON.parse(fs.readFileSync(fil, 'utf8')); if (k.v === C.version) return k; } catch { /* läses om */ } }
  const k = iKorthet(await hamta(`${ESPN}/${m.liga || 'all'}/summary?event=${m.id}`, fetchImpl));
  if (!k) return null;
  k.v = C.version;
  k.plats = await platsen(k.ort, { fetchImpl, minne });
  k.vader = await vadret(k.plats, k.d, fetchImpl);
  if (fil) { fs.mkdirSync(minne, { recursive: true }); fs.writeFileSync(fil, JSON.stringify(k)); }
  return k;
}

// Ligans tabell som den stod före avspark, ur ESPN:s resultat månad för månad. → tabellen (parametrar.mjs), eller null.
const manader = new Map();
async function ligan(liga, avspark, fetchImpl) {
  const ut = [];
  const slut = avspark.slice(0, 7).replace('-', '');
  for (let ar = sasongen(avspark), man = 8, m = `${ar}08`; m <= slut; man += 1, ar += man > 12 ? 1 : 0, man = man > 12 ? 1 : man, m = `${ar}${String(man).padStart(2, '0')}`) {
    const k = `${liga}:${m}`;
    if (!manader.has(k)) manader.set(k, hamta(`${ESPN}/${liga}/scoreboard?dates=${m}&limit=1000`, fetchImpl));
    try { ut.push(...(((await manader.get(k)) || {}).events || [])); } catch { manader.delete(k); return null; }
  }
  return tabellen(ut.flatMap((e) => {
    const c = e.competitions && e.competitions[0];
    if (!c || !(c.status && c.status.type && c.status.type.completed) || Date.parse(e.date) >= Date.parse(avspark) - 3 * 3600000) return [];
    const x = (s) => c.competitors.find((y) => y.homeAway === s);
    return [{ h: String(x('home').team.id), b: String(x('away').team.id), hm: Number(x('home').score), bm: Number(x('away').score) }];
  }));
}

// ---------- tränarna ----------

const WIKI = 'List_of_current_Premier_League_and_English_Football_League_managers';
const MAN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

// Wikipedias lista som den stod före avspark. → Map(lagets namn → { namn, sedan: 'ÅÅÅÅ-MM-DD', tillfallig }), tom när den inte går att läsa.
export function tranarnaUr(text) {
  const ut = new Map();
  for (const rad of String(text || '').split(/\n\|-[^\n]*/)) {
    const klubb = (/\[\[[^\]|]*F\.?C\.?[^\]|]*\|([^\]]+)\]\]/.exec(rad) || /\[\[([^\]|]*F\.C\.)\]\]/.exec(rad) || [])[1];
    const d = [...rad.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').matchAll(/\{\{dts\|(?:format=\w+\|)?(\d{1,2}) (\w+) (\d{4})\}\}/g)].at(-1);
    if (!klubb || !d) continue;
    const manad = MAN.indexOf(d[2].toLowerCase()) + 1;
    if (!manad) continue;
    const s = /\{\{sortname\|([^|}]+)\|([^|}]+)/.exec(rad);
    const lank = /scope="?row"?\s*\|\s*'*\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/.exec(rad);
    ut.set(platt(klubb), {
      namn: /Vacant/i.test(rad) ? null : s ? `${s[1]} ${s[2]}`.trim() : lank ? lank[1] : null,
      sedan: `${d[3]}-${String(manad).padStart(2, '0')}-${d[1].padStart(2, '0')}`, tillfallig: /caretaker|interim|\{\{dagger|†|Vacant/i.test(rad.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '')),
    });
  }
  return ut;
}
const lasta = new Map();
async function tranarna(avspark, fetchImpl) {
  const fore = new Date(Date.parse(avspark) - 3600000).toISOString().replace(/\.\d+/, '');
  if (!lasta.has(fore)) {
    lasta.set(fore, hamta(`https://en.wikipedia.org/w/api.php?action=query&prop=revisions&titles=${WIKI}&rvprop=timestamp|content&rvlimit=1&rvstart=${fore}&rvdir=older&rvslots=main&format=json&formatversion=2`, fetchImpl)
      .then((j) => tranarnaUr(j.query.pages[0].revisions[0].slots.main.content)).catch(() => new Map()));
  }
  return lasta.get(fore);
}
const tranaren = (karta, namn) => karta.get(platt(namn)) || [...karta].find(([k]) => k.startsWith(platt(namn)) || platt(namn).startsWith(k))?.[1] || null;

// ---------- tecknen för ett lag ----------

const utfall = (g, e) => (g > e ? 'V' : g < e ? 'F' : 'O');
// "3 vinster, 1 oavgjord och 2 förluster"
function rad(ms) {
  const n = (u) => ms.filter((m) => utfall(m.vi.mal, m.de.mal) === u).length;
  return `${antal(n('V'), 'vinst', 'vinster')}, ${antal(n('O'), 'oavgjord', 'oavgjorda')} och ${antal(n('F'), 'förlust', 'förluster')}`;
}
const poang = (ms) => (ms.length ? summa(ms, (m) => ({ V: 3, O: 1, F: 0 })[utfall(m.vi.mal, m.de.mal)]) / ms.length : null);
const backar = (upp) => (/^\d/.test(upp || '') ? Number(upp[0]) : null);
const trea = (upp) => { const b = backar(upp); return b == null ? null : b === 3 || b === 5; };

// Per match med avslut i rapporten, bredvid det vanliga (config, snitt).
function sattet(ms, sida, forsvar) {
  const med = ms.filter((m) => m[sida].avslut.length + m[sida === 'vi' ? 'de' : 'vi'].avslut.length >= 8).slice(-C.senaste);
  if (med.length < 4) return null;
  const per = (f) => summa(med, (m) => m[sida].avslut.filter(f).length) / med.length;
  const jamfor = (x, vanligt) => `${med1(x)} (vanligt ${med1(vanligt)})`;
  const S = C.snitt;
  const v = per((a) => a.v);
  const h = per((a) => a.h);
  // (motståndarens vänster är lagets egen högerkant)
  const ut = {
    matcher: med.length, avslut: jamfor(per(() => true), S.avslut), 'på inlägg': jamfor(per((a) => a.i), S.inlagg), 'efter hörna eller frispark': jamfor(per((a) => a.f), S.fast),
    'på nick': jamfor(per((a) => a.n), S.nick), ...(per((a) => a.k) >= 1 ? { 'på kontring': jamfor(per((a) => a.k), S.kontring) } : {}),
    [forsvar ? 'längs den egna högerkanten' : 'från vänsterkanten']: jamfor(v, S.kant), [forsvar ? 'längs den egna vänsterkanten' : 'från högerkanten']: jamfor(h, S.kant),
  };
  if (!forsvar) {
    const av = {};
    for (const m of med) for (const a of m.vi.avslut) if (a.av) av[a.av] = (av[a.av] || 0) + 1;
    const topp = Object.entries(av).sort((a, b) => b[1] - a[1]).slice(0, 2).filter(([, n]) => n >= 3);
    if (topp.length) ut['inläggen kommer från'] = topp.map(([n, x]) => `${n} (${x})`).join(', ');
  }
  return ut;
}

// ms: lagets matcher före avspark i korthet, äldst först, med vi och de. d: matchens fil på sajten (eller null).
// nu: matchen själv i korthet (bara i utvärderingen).
function forLaget(ms, { avspark, senaste, stats, spelare, tranare, nu }) {
  if (!ms.length) return null;
  const ut = {};
  const dagar = (m) => Math.round((Date.parse(avspark.slice(0, 10)) - Date.parse(m.d.slice(0, 10))) / DAG);
  const inom = (n) => ms.filter((m) => dagar(m) <= n);
  const sist = ms.at(-1);

  // tränaren
  if (tranare) {
    const med = ms.filter((m) => m.d.slice(0, 10) >= tranare.sedan);
    const sedan = Math.round((Date.parse(avspark.slice(0, 10)) - Date.parse(tranare.sedan)) / DAG);
    if (sedan <= C.nyTranare) {
      ut.tränaren = `${tranare.namn ? `${tranare.namn}${tranare.tillfallig ? ', tillfällig' : ''}, sedan` : 'ingen ordinarie tränare sedan'} ${tranare.sedan} (${antal(sedan, 'dag', 'dagar')} före matchen). ${med.length ? `Sedan dess ${rad(med)}, före det ${rad(ms.filter((m) => !med.includes(m)).slice(-med.length - 5))} på de närmaste matcherna.` : 'Det här är den första matchen efter bytet.'}`;
    }
  }

  // tröttheten
  const vilat = ms.map((m, i) => (i ? Math.round((Date.parse(m.d.slice(0, 10)) - Date.parse(ms[i - 1].d.slice(0, 10))) / DAG) : 99));
  const kort = ms.filter((_, i) => vilat[i] <= C.kortVila);
  const langre = ms.filter((_, i) => vilat[i] > C.kortVila);
  ut.matchandet = {
    'dagar sedan förra matchen': dagar(sist), 'matcher de senaste 14 dagarna': inom(14).length, 'matcher de senaste 28 dagarna': inom(28).length,
    ...(kort.length >= 3 ? { [`med högst ${C.kortVila} dagars vila den här säsongen`]: rad(kort), 'med längre vila': rad(langre) } : {}),
  };
  const sliten = {};
  for (const m of inom(21)) for (const s of [...m.vi.elva, ...m.vi.bank]) if (m.vi.min[s.id]) { sliten[s.id] = sliten[s.id] || { namn: s.namn, min: 0 }; sliten[s.id].min += m.vi.min[s.id]; }
  const fullt = Object.values(sliten).filter((s) => s.min >= 90 * inom(21).length * 0.95);
  if (inom(21).length >= 4) ut.matchandet['har spelat nästan varje minut de senaste tre veckorna'] = fullt.length ? lista(fullt.map((s) => s.namn)) : 'ingen';
  const bytt = ms.slice(-4).slice(1).map((m, i) => { const f = ms.slice(-4)[i].vi.elva.map((s) => s.id); return m.vi.elva.filter((s) => !f.includes(s.id)).length; });
  if (bytt.length === 3 && ms.slice(-4).every((m) => m.vi.elva.length === 11)) ut.matchandet['bytta spelare i startelvan, de tre senaste matcherna'] = bytt.join(', ');

  // formen och turen
  const xg = (senaste || []).filter((m) => m.date < avspark.slice(0, 10));
  ut.formen = {
    'senaste fem': ms.slice(-5).reverse().map((m) => {
      const x = xg.find((y) => y.date === m.d.slice(0, 10));
      return `${m.d.slice(5, 10)} ${m.hemma ? 'hemma' : 'borta'} mot ${m.de.namn} ${m.vi.mal}–${m.de.mal}${x && x.xg ? `, chanserna värda ${med1(x.xg[0])}–${med1(x.xg[1])} mål` : ''}`;
    }),
    'säsongen hemma': rad(ms.filter((m) => m.hemma)), 'säsongen borta': rad(ms.filter((m) => !m.hemma)),
  };
  const mx = xg.filter((m) => m.xg).slice(0, 6);
  if (mx.length >= 4) {
    ut.turen = { [`senaste ${mx.length} ligamatcherna`]: `gjort ${summa(mx, (m) => m.gf)} mål på chanser värda ${med1(summa(mx, (m) => m.xg[0]))}, släppt in ${summa(mx, (m) => m.ga)} på chanser värda ${med1(summa(mx, (m) => m.xg[1]))}` };
  }
  if (stats && stats.xgDiff && stats.xgDiff.n >= 6) {
    const s = stats.xgDiff;
    ut.turen = { ...(ut.turen || {}), 'hela säsongen': `${med1(Math.abs(s.for))} ${s.for >= 0 ? 'fler' : 'färre'} gjorda mål och ${med1(Math.abs(s.against))} ${s.against >= 0 ? 'fler' : 'färre'} insläppta än chanserna var värda` };
  }

  // målen och ledningarna
  const gjort = ms.flatMap((m) => m.vi.malmin);
  const slappt = ms.flatMap((m) => m.de.malmin);
  const efter = (l, n) => l.filter((x) => x > n).length;
  const ledde = ms.filter((m) => { const h = [...m.vi.malmin.map((x) => [x, 1]), ...m.de.malmin.map((x) => [x, -1])].sort((a, b) => a[0] - b[0]); let s = 0; return h.some(([, x]) => (s += x) > 0); });
  ut.målen = {
    'gjorda i första och andra halvlek': `${gjort.length - efter(gjort, 45)} och ${efter(gjort, 45)}`, 'insläppta i första och andra halvlek': `${slappt.length - efter(slappt, 45)} och ${efter(slappt, 45)}`,
    'gjorda och insläppta de sista 15 minuterna': `${efter(gjort, 75)} och ${efter(slappt, 75)}`,
    'gick upp i ledning': `${ledde.length} av ${ms.length} matcher, vann ${ledde.filter((m) => m.vi.mal > m.de.mal).length} av dem`,
    'höll nollan': `${ms.filter((m) => !m.de.mal).length} av ${ms.length}`, 'gjorde inget mål': `${ms.filter((m) => !m.vi.mal).length} av ${ms.length}`,
  };

  // uppställningen, och hur det har gått mot motståndarens
  const upp = ms.slice(-10).map((m) => m.vi.upp).filter(Boolean);
  const vanligast = [...new Set(upp)].sort((a, b) => upp.filter((x) => x === b).length - upp.filter((x) => x === a).length)[0];
  ut.uppställningen = { vanligast: `${vanligast} i ${upp.filter((x) => x === vanligast).length} av de ${upp.length} senaste`, 'förra matchen': sist.vi.upp || 'okänd' };
  for (const [namn, tre] of [['mot lag med tre mittbackar', true], ['mot lag med fyrbackslinje', false]]) {
    const mot = ms.filter((m) => trea(m.de.upp) === tre);
    if (mot.length >= 3) ut.uppställningen[namn] = `${rad(mot)} (${med1(poang(mot))} poäng per match)`;
  }

  // anfallet och försvaret
  const a = sattet(ms, 'vi', false);
  const f = sattet(ms, 'de', true);
  if (a) ut['chanserna laget skapar, per match'] = a;
  if (f) ut['chanserna laget släpper till, per match'] = f;

  // spelarna: ordinarie som har varit borta, är tillbaka eller är avstängd
  const starter = new Map();
  for (const m of ms) for (const s of m.vi.elva) starter.set(s.id, { namn: s.namn, pos: s.pos, n: (starter.get(s.id)?.n || 0) + 1 });
  const saker = new Map((spelare || []).map((p) => [String(p.id), p]));
  const vem = (id) => {
    const s = starter.get(id);
    const p = saker.get(id);
    const vad = [`startat ${s.n} av ${ms.length}`];
    if (p && p.g >= 3) vad.push(`${p.g} mål`);
    if (p && p.a >= 3) vad.push(`${p.a} målpassningar`);
    const mu = p && p.mu;
    if (mu && mu.u[0] >= 8 && mu.m[0] >= 8) {
      const skillnad = (x) => (x[1] * 3 + x[2] - x[6]) / x[0];
      if (Math.abs(skillnad(mu.m) - skillnad(mu.u)) >= 0.4) vad.push(`laget har tagit ${med1((mu.m[1] * 3 + mu.m[2]) / mu.m[0])} poäng per match med honom och ${med1((mu.u[1] * 3 + mu.u[2]) / mu.u[0])} utan`);
    }
    return `${s.namn} (${s.pos}${s.pos ? ', ' : ''}${vad.join(', ')})`;
  };
  const ordinarie = [...starter].filter(([, s]) => s.n >= Math.max(3, ms.length * C.ordinarie)).map(([id]) => id);
  const spelade = (m, id) => Boolean(m.vi.min[id]);
  const bortaSist = (id) => { let n = 0; for (const m of [...ms].reverse()) { if (spelade(m, id)) break; n += 1; } return n; };
  const borta = ordinarie.filter((id) => bortaSist(id) >= 1);
  const spelarna = {};
  if (borta.length) spelarna['ordinarie som inte spelade i de senaste matcherna'] = borta.map((id) => `${vem(id)}, borta ${antal(bortaSist(id), 'match', 'matcher')}`);
  // (tillbaka: spelade i den senaste eller näst senaste efter minst tre missade)
  const atervant = ordinarie.filter((id) => { const i = ms.length - 1 - bortaSist(id); let n = 0; let j = i; while (j >= 0 && spelade(ms[j], id)) { n += 1; j -= 1; } let m = 0; while (j >= 0 && !spelade(ms[j], id)) { m += 1; j -= 1; } return bortaSist(id) === 0 && n <= 2 && m >= 3 && j >= 0; });
  if (atervant.length) spelarna['nyss tillbaka efter minst tre matchers frånvaro'] = atervant.map(vem);
  const av = sist.vi.rott.map((x) => x.id).filter((id) => starter.has(id));
  if (av.length) spelarna['fick rött kort i förra matchen'] = av.map(vem);
  // Startelvan i matchen själv: känd en dryg timme före avspark.
  if (nu && nu.vi.elva.length === 11) {
    const elva = nu.vi.elva.map((s) => s.id);
    const bank = nu.vi.bank.map((s) => s.id);
    const f1 = sist.vi.elva.map((s) => s.id);
    const nya = elva.filter((id) => !f1.includes(id));
    const start = {
      uppställning: nu.vi.upp || 'okänd', 'bytta spelare mot förra matchen': nya.length,
      ...(nya.length ? { 'in i elvan': nya.map((id) => { const b = bortaSist(id); return starter.has(id) ? `${vem(id)}${b >= 2 ? `, tillbaka efter ${b} matcher` : ''}` : `${nu.vi.elva.find((s) => s.id === id).namn} (första starten den här säsongen)`; }) } : {}),
    };
    const ute = ordinarie.filter((id) => !elva.includes(id));
    if (ute.length) start['ordinarie som inte startade'] = ute.map((id) => `${vem(id)}, ${bank.includes(id) ? 'på bänken' : 'inte i truppen'}`);
    spelarna['startelvan i matchen, känd en timme före avspark'] = start;
  }
  if (Object.keys(spelarna).length) ut.spelarna = spelarna;
  return ut;
}

// Tecknen för matchen, eller null när lagens matcher inte går att läsa. d: matchens fil på sajten. medElvan: ta med
// startelvan i matchen själv (utvärderingen). minne: mappen där spelade matcher sparas. folk: svenska folkets andelar i procent.
// → { lag: { lagets namn: siffrorna }, vag: vågen (parametrar.mjs), vagFore: vågen utan startelvan, så som den såg ut dagen före }.
export async function tecknen(d, { fetchImpl = globalThis.fetch, minne = null, medElvan = false, folk = null } = {}) {
  const m = d.match;
  const liga = LIGA[m.comp];
  if (!liga || m.type === 'intl') return null;
  const s = await hamta(`${ESPN}/${liga}/summary?event=${m.id}`, fetchImpl);
  const c = s && s.header && s.header.competitions && s.header.competitions[0];
  if (!c) return null;
  const id = Object.fromEntries((c.competitors || []).map((x) => [x.homeAway, String(x.team.id)]));
  const avspark = m.kickoff;
  const nu = medElvan ? iKorthet(s) : null;
  const wiki = await tranarna(avspark, fetchImpl);
  const tabell = await ligan(liga, avspark, fetchImpl).catch(() => null);
  const v = s.gameInfo && s.gameInfo.venue;
  const plats = await platsen((v && v.address && v.address.city) || null, { fetchImpl, minne });
  const ut = {};
  const lag = {};
  for (const sida of ['home', 'away']) {
    const l = await schemat(id[sida], avspark, fetchImpl);
    const ms = (await alla(l, (x) => matchen(x, { fetchImpl, minne }))).filter(Boolean).map((k) => {
      const hemma = k.lag.home.id === id[sida];
      return { ...k, hemma, vi: hemma ? k.lag.home : k.lag.away, de: hemma ? k.lag.away : k.lag.home };
    });
    const t = (d.teams && d.teams[sida]) || {};
    const spelare = d.squads && d.squads[sida] && d.squads[sida].players;
    const tranare = tranaren(wiki, m[sida]);
    ut[m[sida]] = forLaget(ms, { avspark, senaste: t.senaste, stats: t.stats, spelare, tranare, nu: nu && { vi: nu.lag[sida] } });
    lag[sida] = { namn: m[sida], id: id[sida], ms, stats: t.stats, xg: t.senaste, spelare, tranare, upp: nu && nu.lag[sida].upp, elva: nu && nu.lag[sida].elva };
  }
  if (!ut[m.home] || !ut[m.away]) return null;
  const nasta = Object.fromEntries(['home', 'away'].map((x) => [x, d.teams && d.teams[x] && d.teams[x].schedule && d.teams[x].schedule.next]));
  const mk = d.prediction && d.prediction.baselines && d.prediction.baselines.market;
  const ctx = {
    avspark, liga, tabell, streck: C.streck[m.comp] || null, plats, vader: await vadret(plats, avspark, fetchImpl), domare: d.referee, nasta,
    moten: ((d.pastMeetings && d.pastMeetings.list) || []).filter((x) => x.date < avspark.slice(0, 10)).map((x) => (x.home === m.home ? { vi: x.score.home, de: x.score.away } : { vi: x.score.away, de: x.score.home })),
    p: (d.prediction && d.prediction.p) || null, marknad: (mk && mk.p) || null, folk,
  };
  const utan = { home: { ...lag.home, elva: null, upp: null }, away: { ...lag.away, elva: null, upp: null } };
  return { lag: ut, vag: vagen(lag, ctx), vagFore: medElvan ? vagen(utan, ctx) : null };
}

// Vågen i ord, för Claude: det tydligaste först.
export const iOrd = (vag) => (vag || []).map((x) => ({ tecken: uc.slag[x.id] || x.id, 'talar för': x.till === 'X' ? 'oavgjort' : x.till === 'home' ? 'hemmalaget' : 'bortalaget', tydlighet: x.z >= 2.2 ? 'mycket tydligt' : x.z >= C.tydligt ? 'tydligt' : 'svagt', underlag: x.text }));

// Tecknen så som analysen, arkivet och lärdomarna får dem: utan matcherna var för sig och utan startelvan, som inte är
// känd när analysen skrivs.
export function kortTecken(t) {
  if (!t) return null;
  const lag = Object.fromEntries(Object.entries(t.lag).map(([namn, x]) => {
    const { formen, spelarna, ...resten } = x;
    const { 'senaste fem': _fem, ...form } = formen || {};
    const { 'startelvan i matchen, känd en timme före avspark': _elvan, ...sp } = spelarna || {};
    return [namn, { ...resten, formen: form, ...(Object.keys(sp).length ? { spelarna: sp } : {}) }];
  }));
  return { ...lag, 'alla tecken, det tydligaste först': iOrd(t.vagFore || t.vag) };
}
