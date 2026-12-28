// Omgångens kupong inför uppgörelsen: någon väljer omgångens matcher, och var
// och en fyller i kupongen för sig – ett tecken eller en gardering per match.
// Den som har lämnat in ser de andras tips (de som också har lämnat in); den
// som inte har det ser inga. Då jämförs de på sidan (public/samtal.js) under
// telefonsamtalet, och gängets kupong sparas som vanligt (worker/kupong.mjs).
//
//   GET  /samtal → {ok, samtal, forra}   samtal = omgången som den ser ut för alla,
//                 eller null; forra = omgången före den, om dess tips visades
//                 när den ersattes (så att bygget hinner spara den i
//                 tipparhistoriken, src/tippare.js). Pågår ingen omgång
//                 och Svenska Spel har öppnat veckans Stryktips (eller
//                 ett Europatips med bara engelska matcher) startar det
//                 som omgång av sig själv (autoRound)
//   POST /samtal {gor: "starta", matcher: [id], ersatt: <id> | null, spel}
//                 ny omgång. Pågår en omgång (någon match har inte startat)
//                 krävs ersatt = dess id. Matcherna står i den ordning de
//                 valdes – numren på kupongen, som på Stryktipset. spel =
//                 {namn: "Stryktipset" | "Europatipset", nr} när matcherna hämtades från
//                 Svenska Spel (worker/stryktipset.mjs), så att sidan visar
//                 Svenska folket för just den omgången (valfritt)
//   POST /samtal {gor: "matcher", id, matcher: [id], spel}   ändra omgångens
//                 matcher – bara tills någon har lämnat in. Utan spel står
//                 omgångens kvar; spel: null tar bort det
//   POST /samtal {gor: "tips", id, vem, matcher: [id], tecken: {<matchid>: "1X"}, kommentarer: {<matchid>: "…"}}
//                 lämna in sina tips – ett tecken i varje match. matcher =
//                 omgångens matcher som sidan visade dem. → {ok, samtal}:
//                 samtal med de andras inlämnade tips. Den som har lämnat in
//                 ändrar sina tips på samma sätt tills matcherna startar – i
//                 en match som har startat står de kvar som de var. En
//                 ändring får lämna matcher tomma.
//   POST /samtal {gor: "spara", id, vem, matcher: [id], tippat}   spara en
//                 kupong som inte är färdig, utan att lämna in: tjänsten får
//                 bara veta hur många matcher som är tippade (tipsen stannar
//                 på enheten tills de lämnas in), så att de andra ser hur
//                 långt man har kommit. → {ok, samtal}
//   POST /samtal {gor: "se", id, vem} → {ok, samtal}   samtal med allas
//                 inlämnade tips, för den som har lämnat in
//   POST /samtal {gor: "efter", id, vem, match, text} → {ok, samtal}
//                 en kommentar i efterhand till en av omgångens matcher – när
//                 allas tips visas, eller när man själv har lämnat in (då ser
//                 man redan tipsen), också när matchen är spelad. En per
//                 person och match; text "" tar bort den
//   POST /samtal {gor: "bort", id} → {ok, samtal: null}   ta bort omgången
//                 för alla, med de inlämnade tipsen – tills allas tips visas
//                 (då hör den till tipparhistoriken)
//   → 400 fel i förfrågan
//   → 409 omgången har bytts ({samtal}), matcherna har ändrats sedan sidan
//          visade dem ({samtal, andrade: true}), se för den som inte har
//          lämnat in, tipsen visas redan för alla (för den som inte har
//          lämnat in), alla matcher har startat, eller en omgång pågår
//          ({finns: true, samtal})
//   → 503 inte påslaget (lagringen saknas) eller matcherna kan inte läsas
//
// Tipsen är dolda: GET ger bara vem som har lämnat in och hur många matcher
// var och en har tippat (gang[].tippat). Den som har lämnat in ser allas
// inlämnade tips (se), på vilken enhet som helst. När alla har lämnat in
// eller första matchen har startat visas tipsen för alla, och sedan kan den
// som inte har lämnat in inte göra det. Den som har lämnat in kan ändra sina
// tips tills matcherna startar. Vem man är väljer man själv, så tjänsten
// litar på gänget: den som inte har lämnat in skulle kunna säga att hen är
// någon som har det. Sidan låter därför inte en enhet byta till någon som
// redan har lämnat in, så att ingen ser tipsen av misstag (public/samtal.js).
//
// Lagringen är en nyckel per omgång och en per person (så att två som lämnar
// in samtidigt inte skriver över varandra): på Cloudflare KV-bindningen
// KUPONG, lokalt filer (server.js).
//   samtal:aktuellt                  omgången {id, skapad, matcher: [{id, match, avspark}], spel}
//   samtal:<id>:tips:<vem>           {inne, ändrad, tecken, kommentarer} (nyckel i
//                                    tips från före 2026-10-22 används inte)
//   samtal:<id>:utkast:<vem>         {sparad, tippat, matcher} – en sparad kupong som
//                                    inte är inlämnad: bara antalet tippade
//   samtal:<id>:efter:<vem>          {<matchid>: {text, skriven}} – kommentarerna i
//                                    efterhand, som tipsen bara när de visas
//   samtal:<id>                      en tidigare omgång, sparad när nästa startades
//                                    eller när den togs bort (borttagen)
//   samtal:forra                     omgången före den aktuella, om dess tips
//                                    visades när den ersattes (annars null)
//   samtal:auto                      Stryktipsomgången som senast startades av sig
//                                    själv {nr, startad, id} – eller prövades
//                                    utan att alla matcherna fanns {nr, provad}
//   samtal:auto:europatipset         samma sak för Europatipset

import { normSign } from './kupong.mjs';
import { linkDraw } from './stryktipset.mjs';

const MATCHES_MAX = 40;
const NOTE_MAX = 140; // samma gräns som kupongens anteckningar
const LABEL_MAX = 120;
const ROUND_ID = /^\d{4}-\d{2}-\d{2}-[a-z0-9]{4,10}$/;
const MATCH_ID = /^\d{1,12}$/;
// Matcher som inte spelas (samma som worker/kupong.mjs).
const OFF = /POSTPONED|CANCEL|ABANDON|SUSPEND/;
const CURRENT = 'samtal:aktuellt';
const PREVIOUS = 'samtal:forra';
const AUTO = 'samtal:auto';
// Så länge efter sista avsparken står en omgång kvar innan veckans
// Stryktips tar över – matcherna hinner spelas färdigt.
const AUTO_AFTER_MS = 3 * 3600000;
// Nästa kupong kommer tidigast måndagen efter omgången kl. 16 i Sverige: fram till
// dess ligger protokollet på pulten, också om Svenska Spel redan har öppnat nästa
// Stryktips. Bara efter en omgång som slutar så här nära måndagen, så att en omgång
// mitt i veckan inte stoppar helgens Stryktips.
const NY_KUPONG_KL = 16;
const NY_KUPONG_NARA_MS = 3 * 24 * 3600000;
// Fanns inte alla Stryktipsets matcher på sajten prövas det igen efter en
// timme (spelprogrammet byggs om under dagen).
const AUTO_RETRY_MS = 3600000;
// Europatipset (sedan 2026-11-15) kan ha matcher från ligor som sajten inte
// har, också engelska (National League, damerna). Saknas högst så här många
// blir det ändå omgång, med de andra matcherna i Europatipsets ordning.
const EURO_SAKNAS_MAX = 3;
// Europatipset blir omgång bara när alla matcher på kupongen är engelska
// (2026-12-28, användarens önskemål): ligans land hos Svenska Spel. Landskamper
// ("INT") och skotska ligan ("SCO") räknas inte dit.
const baraEngelska = (draw) => draw.matcher.length > 0 && draw.matcher.every((x) => x.land === 'ENG');
// Europatipset blir omgång bara om det är färdigspelat minst ett dygn innan
// en öppen Stryktipsomgång stänger – Stryktipset går före.
const STRYK_FORE_MS = 24 * 3600000;
// Senast startade omgång per spel (samtal:auto är Stryktipsets, som förut).
const autoKey = (namn) => (namn === 'Stryktipset' ? AUTO : `${AUTO}:${String(namn).toLowerCase()}`);
const tipsKey = (id, vem) => `samtal:${id}:tips:${vem}`;
const draftKey = (id, vem) => `samtal:${id}:utkast:${vem}`;
const afterKey = (id, vem) => `samtal:${id}:efter:${vem}`;

const text = (s, max) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
const fail = (status, error, extra = {}) => ({ status, body: { ok: false, error, ...extra } });

// Datumet för omgångens första match i svensk tid, som kupongernas id.
const swedishDate = (iso) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));

// Omgången hos Svenska Spel som matcherna hämtades från – Stryktipset eller
// Europatipset – eller null.
const SPELEN = ['Stryktipset', 'Europatipset'];
function gameOf(x) {
  if (!x || typeof x !== 'object') return null;
  const nr = Number(x.nr);
  return SPELEN.includes(x.namn) && Number.isInteger(nr) && nr > 0 && nr < 1e6 ? { namn: x.namn, nr } : null;
}

// Första avsparken – senast då visas tipsen.
const firstKick = (round) => Math.min(...round.matcher.map((m) => Date.parse(m.avspark)).filter(Number.isFinite));
const lastKick = (round) => Math.max(...round.matcher.map((m) => Date.parse(m.avspark)).filter(Number.isFinite));

const fmtKlockan = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
const klockan = (ms) => Object.fromEntries(fmtKlockan.formatToParts(ms).map((x) => [x.type, x.value]));

// Första måndagen kl. 16 i Sverige efter tiden ms (samma som mandagEfter i public/rum-block.js).
function mandagEfter(ms) {
  for (let d = 0; d < 9; d += 1) {
    const p = klockan(ms + d * 864e5);
    if (p.weekday !== 'Mon') continue;
    // (klockslaget som om det vore UTC, minus skillnaden mot svensk tid just då)
    const g = Date.UTC(+p.year, +p.month - 1, +p.day, NY_KUPONG_KL);
    const q = klockan(g);
    const t = g - (Date.UTC(+q.year, +q.month - 1, +q.day, +q.hour, +q.minute, +q.second) - g);
    if (t > ms) return t;
  }
  return NaN;
}

// När nästa kupong får komma efter omgången: måndagen efter kl. 16, eller 0 om den inte
// behöver vänta på någon måndag (omgången slutade mitt i veckan).
function nyKupongFran(round) {
  const sista = lastKick(round);
  const mandag = mandagEfter(sista);
  return mandag - sista <= NY_KUPONG_NARA_MS ? mandag : 0;
}

async function loadTips(store, round, gang) {
  const list = await Promise.all(gang.map((g) => store.get(tipsKey(round.id, g.id))));
  return Object.fromEntries(gang.map((g, i) => [g.id, list[i]]).filter(([, t]) => t && t.tecken));
}

// Sparade kuponger som inte är inlämnade. Bara de som sparades för
// omgångens matcher som de är nu – ändras matcherna gäller de inte längre.
const matchKey = (round) => round.matcher.map((m) => m.id).sort().join(',');
async function loadDrafts(store, round, gang) {
  const list = await Promise.all(gang.map((g) => store.get(draftKey(round.id, g.id))));
  const key = matchKey(round);
  return Object.fromEntries(gang.map((g, i) => [g.id, list[i]]).filter(([, d]) => d && d.matcher === key));
}

// Kommentarerna i efterhand, per person.
async function loadAfter(store, round, gang) {
  const list = await Promise.all(gang.map((g) => store.get(afterKey(round.id, g.id))));
  return Object.fromEntries(gang.map((g, i) => [g.id, list[i]]).filter(([, o]) => o && typeof o === 'object'));
}

// Visas tipsen, och varför: alla har lämnat in eller första matchen har
// startat.
function shown(round, tips, gang, now) {
  if (gang.every((g) => tips[g.id])) return 'alla';
  if (now >= firstKick(round)) return 'avspark';
  return null;
}

// Omgången som alla får se. Tipsen bara om de visas – för alla, eller för
// den som själv har lämnat in (own) – och bara för omgångens matcher. Hur
// många matcher var och en har tippat syns alltid: ur de inlämnade tipsen,
// annars ur en sparad kupong (drafts), annars null. Kommentarerna i
// efterhand (efter) syns som tipsen.
export function publicView(round, tips, gang, now, own = false, drafts = {}, efter = {}) {
  const why = shown(round, tips, gang, now);
  const ids = new Set(round.matcher.map((m) => m.id));
  const only = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ids.has(k)));
  const tippat = (id) => (tips[id] ? Object.keys(only(tips[id].tecken)).length : drafts[id] ? drafts[id].tippat : null);
  const after = Object.entries(efter).map(([k, o]) => [k, only(o)]).filter(([, o]) => Object.keys(o).length);
  return {
    id: round.id,
    skapad: round.skapad,
    ...(round['ändrad'] ? { 'ändrad': round['ändrad'] } : {}),
    matcher: round.matcher,
    ...(round.spel ? { spel: round.spel } : {}),
    visas: Boolean(why),
    orsak: why,
    gang: gang.map((g) => ({ id: g.id, namn: g.namn, inne: tips[g.id] ? tips[g.id].inne : null, tippat: tippat(g.id) })),
    tips: why || own ? Object.fromEntries(Object.entries(tips).map(([k, t]) => [k, { inne: t.inne, tecken: only(t.tecken), kommentarer: only(t.kommentarer) }])) : null,
    efter: why || own ? Object.fromEntries(after) : null,
  };
}

// Matcherna från sidan → omgångens matcher, med lag och avspark ur sajtens
// matcher, i den ordning de valdes. Bara matcher som inte har startat.
function roundMatches(list, matches, now) {
  if (!Array.isArray(list) || !list.length) return { errors: ['inga matcher'] };
  if (list.length > MATCHES_MAX) return { errors: [`högst ${MATCHES_MAX} matcher`] };
  const byId = new Map(matches.map((m) => [String(m.id), m]));
  const errors = [];
  const out = [];
  for (const raw of list) {
    const id = String(raw == null ? '' : raw).trim();
    if (!MATCH_ID.test(id)) { errors.push('ogiltigt match-id'); continue; }
    if (out.some((m) => m.id === id)) continue;
    const m = byId.get(id);
    if (!m) { errors.push(`match ${id} finns inte bland matcherna`); continue; }
    const label = text(`${m.home} – ${m.away}`, LABEL_MAX);
    if (m.completed || OFF.test(m.status || '') || !(Date.parse(m.kickoff) > now)) { errors.push(`${label} har redan startat`); continue; }
    out.push({ id, match: label, avspark: new Date(m.kickoff).toISOString() });
  }
  return { rows: out, errors };
}

// Ny omgång i stället för round. Den gamla sparas under sitt id, så att
// tipsen går att para ihop med matcherna efteråt. Visades dess tips står den
// också kvar i GET som den förra omgången tills nästa startas, så att bygget
// hinner spara den i tipparhistoriken. En omgång som ersattes innan tipsen
// visades räknas inte. → den förra omgången som den sparades, eller
// undefined utan gammal omgång (då står den förra kvar).
async function replaceRound(store, round, tips, gang, ms, next) {
  let prev;
  if (round) {
    prev = shown(round, tips, gang, ms) ? round : null;
    await store.put(`samtal:${round.id}`, round);
    await store.put(PREVIOUS, prev);
  }
  await store.put(CURRENT, next);
  return prev;
}

// Veckans Stryktips – eller Europatipset – blir omgångens kupong av sig själv,
// i spelets ordning, när ingen omgång pågår: den förra har spelats färdigt
// (sista avsparken för AUTO_AFTER_MS sedan) eller tagits bort, och Svenska
// Spel har öppnat en ny omgång (Stryktipset senast måndag kl. 07). Efter en
// omgång nära helgen ligger protokollet kvar till måndagen kl. 16
// (nyKupongFran) – bara ett spel som stänger före dess tar över tidigare.
// Är båda spelen öppna blir det som stänger först omgång, men Europatipset
// bara om alla matcher är engelska (baraEngelska) och det hinner spelas
// färdigt i god tid före Stryktipset (STRYK_FORE_MS). Matcherna går att ändra
// som vanligt tills någon har lämnat in. Varje omgång hos Svenska Spel startas bara en gång (autoKey), så en som
// tas bort eller ersätts kommer inte tillbaka. Finns inte Stryktipsets alla
// matcher på sajten (andra ligor) eller har någon startat blir det ingen
// omgång – då väljer någon matcherna, med Stryktipset ifyllt. Europatipset
// får sakna högst EURO_SAKNAS_MAX. Omgångens id slutar på spelet och Svenska
// Spels nummer (-st4979, -et2625), så två som frågar samtidigt startar samma
// omgång.
// auto: {draws() → de öppna omgångarna (oppnaOmgangar i
//        worker/stryktipset.mjs) – eller draw() → en –, loadMatches()}
//        → {round, prev}: den nya omgången och den förra (som replaceRound),
//        eller null.
async function autoRound(round, { store, gang, auto, t }) {
  const ms = t.getTime();
  if (round && ms < lastKick(round) + AUTO_AFTER_MS) return null;
  const fran = round ? nyKupongFran(round) : 0;
  const lista = auto.draws ? await auto.draws() : [await auto.draw()];
  const oppna = lista
    .filter((d) => d && Number.isInteger(d.nr) && Date.parse(d.stang) > ms && SPELEN.includes(d.spel || 'Stryktipset'))
    .map((d) => ({ ...d, spel: d.spel || 'Stryktipset' }))
    .sort((a, b) => Date.parse(a.stang) - Date.parse(b.stang));
  const stryk = oppna.find((d) => d.spel === 'Stryktipset');
  let matches = null;
  for (const draw of oppna) {
    if (ms < fran && !(Date.parse(draw.stang) < fran)) continue;
    if (round && round.spel && (round.spel.namn || 'Stryktipset') === draw.spel && round.spel.nr === draw.nr) continue;
    const euro = draw.spel !== 'Stryktipset';
    if (euro && !baraEngelska(draw)) continue;
    if (euro && stryk) {
      const sist = Math.max(...draw.matcher.map((x) => Date.parse(x.avspark)).filter(Number.isFinite));
      if (!(sist + AUTO_AFTER_MS + STRYK_FORE_MS <= Date.parse(stryk.stang))) continue;
    }
    const key = autoKey(draw.spel);
    const mark = await store.get(key);
    if (mark && mark.nr === draw.nr && (mark.startad || ms - Date.parse(mark.provad) < AUTO_RETRY_MS)) continue;
    if (!matches) matches = await auto.loadMatches();
    const alla = linkDraw(draw, matches).filter((x) => !x.struken);
    const want = euro ? alla.filter((x) => x.m) : alla;
    const ok = want.length && want.every((x) => x.m) && alla.length - want.length <= (euro ? EURO_SAKNAS_MAX : 0);
    const v = ok ? roundMatches(want.map((x) => x.m.id), matches, ms) : null;
    if (!v || v.errors.length || v.rows.length !== want.length) {
      await store.put(key, { nr: draw.nr, provad: t.toISOString() });
      continue;
    }
    const next = {
      id: `${swedishDate(v.rows.map((m) => m.avspark).sort()[0])}-${euro ? 'et' : 'st'}${draw.nr}`,
      skapad: t.toISOString(),
      matcher: v.rows,
      spel: { namn: draw.spel, nr: draw.nr },
    };
    const prev = await replaceRound(store, round, round ? await loadTips(store, round, gang) : {}, gang, ms, next);
    await store.put(key, { nr: draw.nr, startad: next.skapad, id: next.id });
    return { round: next, prev };
  }
  return null;
}

// store: {get(key) → objekt | null, put(key, objekt)}
// loadMatches() → sajtens matcher [{id, home, away, kickoff, completed, status}].
// gang: [{id: "DL", namn: "Daniel Laino"}, …] (config/kupong.js).
// auto: veckans Stryktips som omgång (autoRound) – utan den startar ingen
// omgång av sig själv.
export async function getRound({ store, gang, auto = null, now = () => new Date() }) {
  if (!store) return fail(503, 'Att tippa var för sig är inte påslaget.');
  const t = now();
  const ms = t.getTime();
  let [round, prev] = await Promise.all([store.get(CURRENT), store.get(PREVIOUS)]);
  if (auto) {
    // Svarar inte Svenska Spel eller sajten visas omgången som den är.
    let got = null;
    try { got = await autoRound(round, { store, gang, auto, t }); } catch (err) { console.error('[samtal] Stryktipset', err); }
    if (got) {
      round = got.round;
      if (got.prev !== undefined) prev = got.prev;
    }
  }
  // Kommentarerna i efterhand hämtas bara när tipsen visas – före det syns
  // de inte.
  const view = async (r, sparade = false) => {
    if (!r) return null;
    const tips = await loadTips(store, r, gang);
    const [drafts, efter] = await Promise.all([sparade ? loadDrafts(store, r, gang) : {},
      shown(r, tips, gang, ms) ? loadAfter(store, r, gang) : {}]);
    return publicView(r, tips, gang, ms, false, drafts, efter);
  };
  const [samtal, forra] = await Promise.all([view(round, true), view(prev)]);
  // Den förra omgången bara om dess tips visas (de visades redan när den
  // ersattes, så det gör de fortfarande).
  return { status: 200, body: { ok: true, samtal, forra: forra && forra.visas ? forra : null } };
}

export async function postRound(body, { store, gang, loadMatches, now = () => new Date(), newId = randomId }) {
  if (!store) return fail(503, 'Att tippa var för sig är inte påslaget.');
  const b = body && typeof body === 'object' ? body : {};
  const t = now();
  const ms = t.getTime();
  const round = await store.get(CURRENT);
  const [tips, drafts, efter] = round
    ? await Promise.all([loadTips(store, round, gang), loadDrafts(store, round, gang), loadAfter(store, round, gang)]) : [{}, {}, {}];
  const view = () => publicView(round, tips, gang, ms, false, drafts, efter);
  const ok = (extra = {}) => ({ status: 200, body: { ok: true, ...extra } });

  if (b.gor === 'starta') {
    // En omgång där någon match inte har startat ersätts bara medvetet.
    if (round && ms < lastKick(round) && b.ersatt !== round.id) {
      return fail(409, 'Det finns redan en omgång som pågår.', { finns: true, samtal: view() });
    }
    let matches;
    try { matches = await loadMatches(); } catch { return fail(503, 'Kan inte läsa matcherna från sajten just nu.'); }
    const v = roundMatches(b.matcher, matches, ms);
    if (v.errors.length) return fail(400, `Omgången har fel: ${v.errors.join(', ')}.`);
    const spel = gameOf(b.spel);
    const next = {
      id: `${swedishDate(v.rows.map((m) => m.avspark).sort()[0])}-${newId()}`,
      skapad: t.toISOString(),
      matcher: v.rows,
      ...(spel ? { spel } : {}),
    };
    await replaceRound(store, round, tips, gang, ms, next);
    return ok({ samtal: publicView(next, {}, gang, ms) });
  }

  // Resten gäller omgången som pågår – och bara den som sidan visade.
  if (!round) return fail(409, 'Det finns ingen kupong för omgången. Skapa den först.', { samtal: null });
  if (String(b.id || '') !== round.id || !ROUND_ID.test(round.id)) {
    return fail(409, 'Omgången har bytts sedan du öppnade sidan.', { samtal: view() });
  }
  // Som när omgången ersätts innan tipsen visats: den sparas under sitt id
  // men räknas inte, och den förra omgången står kvar.
  if (b.gor === 'bort') {
    if (shown(round, tips, gang, ms)) return fail(409, 'Allas tips visas redan, så kupongen går inte att ta bort.', { samtal: view() });
    await store.put(`samtal:${round.id}`, { ...round, borttagen: t.toISOString() });
    await store.put(CURRENT, null);
    return ok({ samtal: null });
  }

  const vem = gang.find((g) => g.id === b.vem);

  // Allas inlämnade tips, för den som själv har lämnat in.
  if (b.gor === 'se') {
    if (!vem || !tips[vem.id]) {
      return fail(409, 'Du ser de andras tips när du själv har lämnat in.', { samtal: view() });
    }
    return ok({ samtal: publicView(round, tips, gang, ms, true, drafts, efter) });
  }

  // En kommentar i efterhand: för alla när tipsen visas, före det för den
  // som har lämnat in. Vem man är väljer man själv, som när man tippar.
  if (b.gor === 'efter') {
    if (!vem) return fail(400, 'Okänd person.');
    const inne = Boolean(tips[vem.id]);
    if (!inne && !shown(round, tips, gang, ms)) return fail(409, 'Du kan kommentera när allas tips visas.', { samtal: view() });
    const m = round.matcher.find((x) => x.id === String(b.match == null ? '' : b.match));
    if (!m) return fail(400, 'Matchen finns inte på kupongen.');
    const mine = { ...(efter[vem.id] || {}) };
    const n = text(b.text, NOTE_MAX);
    if (!n) delete mine[m.id];
    else if (!mine[m.id] || mine[m.id].text !== n) mine[m.id] = { text: n, skriven: t.toISOString() };
    await store.put(afterKey(round.id, vem.id), mine);
    return ok({ samtal: publicView(round, tips, gang, ms, inne, drafts, { ...efter, [vem.id]: mine }) });
  }

  if (b.gor === 'matcher') {
    // Den som har lämnat in har sett de andras tips – matcherna står fast.
    if (Object.keys(tips).length) return fail(409, 'Någon har redan lämnat in, så matcherna går inte att ändra.', { samtal: view() });
    if (shown(round, tips, gang, ms)) return fail(409, 'Första matchen har startat, så matcherna går inte att ändra.', { samtal: view() });
    let matches;
    try { matches = await loadMatches(); } catch { return fail(503, 'Kan inte läsa matcherna från sajten just nu.'); }
    const v = roundMatches(b.matcher, matches, ms);
    if (v.errors.length) return fail(400, `Omgången har fel: ${v.errors.join(', ')}.`);
    const { spel: was, ...rest } = round;
    const spel = b.spel === undefined ? gameOf(was) : gameOf(b.spel);
    const next = { ...rest, 'ändrad': t.toISOString(), matcher: v.rows, ...(spel ? { spel } : {}) };
    await store.put(CURRENT, next);
    return ok({ samtal: publicView(next, tips, gang, ms, false, drafts, efter) });
  }

  // Matcherna har ändrats sedan sidan visade dem: sidan visar de nya.
  const changed = () => {
    if (!Array.isArray(b.matcher)) return false;
    const seen = new Set(b.matcher.map(String));
    return seen.size !== round.matcher.length || round.matcher.some((m) => !seen.has(m.id));
  };

  // En kupong som inte är färdig sparas utan att lämnas in. Tjänsten får
  // bara antalet tippade matcher – tipsen stannar på enheten – så ingen kan
  // se något mer än hur långt man har kommit.
  if (b.gor === 'spara') {
    if (!vem) return fail(400, 'Okänd person.');
    if (tips[vem.id]) return fail(409, 'Du har redan lämnat in.', { samtal: view() });
    if (shown(round, tips, gang, ms)) return fail(409, 'Allas tips visas redan, så det går inte att spara nu.', { samtal: view() });
    if (changed()) return fail(409, 'Matcherna har ändrats sedan du öppnade kupongen – tippa de nya och spara igen.', { samtal: view(), andrade: true });
    const n = Math.floor(Number(b.tippat));
    const mine = { sparad: t.toISOString(), tippat: Number.isFinite(n) ? Math.max(0, Math.min(round.matcher.length, n)) : 0, matcher: matchKey(round) };
    await store.put(draftKey(round.id, vem.id), mine);
    return ok({ samtal: publicView(round, tips, gang, ms, false, { ...drafts, [vem.id]: mine }, efter) });
  }

  if (b.gor === 'tips') {
    if (!vem) return fail(400, 'Okänd person.');
    // Den som har lämnat in ändrar sina tips. Den som inte har det kan inte
    // lämna in när allas tips redan visas.
    const old = tips[vem.id];
    if (!old && shown(round, tips, gang, ms)) return fail(409, 'Allas tips visas redan, så det går inte att lämna in nu.', { samtal: view() });
    if (old && ms >= lastKick(round)) return fail(409, 'Alla matcher har startat, så tipsen går inte att ändra.', { samtal: view() });
    if (changed()) return fail(409, 'Matcherna har ändrats sedan du öppnade kupongen – tippa de nya och lämna in igen.', { samtal: view(), andrade: true });
    const raw = b.tecken && typeof b.tecken === 'object' ? b.tecken : {};
    const notes = b.kommentarer && typeof b.kommentarer === 'object' ? b.kommentarer : {};
    const tecken = {};
    const kommentarer = {};
    const missing = [];
    for (const m of round.matcher) {
      // En match som har startat står kvar som den var.
      if (old && !(Date.parse(m.avspark) > ms)) {
        if (old.tecken[m.id]) tecken[m.id] = old.tecken[m.id];
        if (old.kommentarer && old.kommentarer[m.id]) kommentarer[m.id] = old.kommentarer[m.id];
        continue;
      }
      const s = normSign(raw[m.id]);
      if (!s) { missing.push(m.match); continue; }
      tecken[m.id] = s;
      const n = text(notes[m.id], NOTE_MAX);
      if (n) kommentarer[m.id] = n;
    }
    // Första gången krävs alla matcher; en ändring får lämna några tomma
    // (de andra ser att kupongen inte är färdig).
    if (missing.length && !old) return fail(400, `Tippa alla matcher – det saknas tecken i ${missing.join(', ')}.`);
    const mine = old
      ? { inne: old.inne, 'ändrad': t.toISOString(), tecken, kommentarer }
      : { inne: t.toISOString(), tecken, kommentarer };
    await store.put(tipsKey(round.id, vem.id), mine);
    return ok({ samtal: publicView(round, { ...tips, [vem.id]: mine }, gang, ms, true, drafts, efter) });
  }

  return fail(400, 'Okänd åtgärd.');
}

function randomId(n = 6) {
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
}

// Cloudflare KV som lagring (JSON).
export function kvStore(kv) {
  return {
    get: (key) => kv.get(key, 'json'),
    put: (key, value) => kv.put(key, JSON.stringify(value)),
  };
}
