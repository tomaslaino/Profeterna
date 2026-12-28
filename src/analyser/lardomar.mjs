// Lärdomarna ur utvärderingen (config/utvardering.js, lardomar): vad de säger, hur de prövas och
// när de håller eller stryks. Körs av scripts/analyser/skriv.mjs efter en färdig omgång, genom
// src/analyser/utvardering.mjs, och läses av src/analyser/artikel.mjs när nästa analyser skrivs.
//
// En lärdom: { id: 'L3', nar, da, slag, mening, facit (så som den står på sajten: rubriken, rådet och hur det gick, med {N}
//   där antalet ska stå), fodd: { omgang, matcher: [id] }, lage: 'prövas' | 'håller' | 'struken',
//   prov: [{ omgang, id, match, tecken, chans, ratt }], sedd: [omgångarna den är prövad mot], struken?: { omgang, varfor } }
//
// Provet: ett anrop som inte får se resultaten säger vilka matcher lärdomen gäller och vilket tecken den
// pekar på. Koden räknar sedan rätt och fel mot chansen för tecknet före avspark, som gängets poäng: en lärdom som
// pekar på favoriterna får alltså inget för det. Matcherna hon kom ur räknas aldrig.

import uc from '../../config/utvardering.js';
import { jsonOf } from './kontroller.mjs';
import { claudeSvar } from './claude.mjs';

const L = uc.lardomar;
const TECKEN = ['1', 'X', '2'];
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const ordAntal = (t) => String(t || '').split(/\s+/).filter(Boolean).length;

export const galler = (l) => l.lage !== 'struken';

// Rätt, väntat och slumpens vanliga avvikelse över proven. chans i procent.
export function stallning(prov) {
  const n = prov.length;
  const ratt = prov.filter((p) => p.ratt).length;
  const vantat = prov.reduce((s, p) => s + p.chans / 100, 0);
  const sd = Math.sqrt(prov.reduce((s, p) => s + (p.chans / 100) * (1 - p.chans / 100), 0));
  return { n, ratt, vantat, sd, z: sd > 0 ? (ratt - vantat) / sd : 0 };
}

// Läget efter proven. omgang: den som just har prövats (för den som stryks).
export function avgor(l, omgang) {
  if (!galler(l)) return l;
  const s = stallning(l.prov);
  if (s.n >= L.minstMatcher && s.z < L.strykUnder) return { ...l, lage: 'struken', struken: { omgang, varfor: 'höll inte' } };
  // (de senaste omgångarna den har prövats mot utan att gälla någon match)
  const sista = l.sedd.slice(-L.vilarOmgangar);
  if (sista.length >= L.vilarOmgangar && !l.prov.some((p) => sista.includes(p.omgang))) return { ...l, lage: 'struken', struken: { omgang, varfor: 'gällde aldrig' } };
  // (efter omgången den kom ur; id börjar med datumet)
  const f = stallning(l.prov.filter((p) => p.omgang > l.fodd.omgang));
  const haller = s.n >= L.minstMatcher && s.z >= L.hallerVid && f.n >= L.framat && f.ratt > f.vantat;
  return { ...l, lage: haller ? 'håller' : 'prövas' };
}

// Det analysen får (src/analyser/artikel.mjs): bara de som gäller, de som håller först.
export function tillAnalysen(lardomar) {
  return (lardomar || []).filter(galler)
    .sort((a, b) => (b.lage === 'håller') - (a.lage === 'håller'))
    .slice(0, L.hogst)
    .map((l) => ({ id: l.id, när: l.nar, då: l.da, läge: l.lage, ...(l.prov.length ? { hittills: stallningen(l.prov) } : {}) }));
}
// "3 rätt av 10, väntat 2,2"
function stallningen(prov) {
  const s = stallning(prov);
  return `${s.ratt} rätt av ${s.n}, väntat ${s.vantat.toFixed(1).replace('.', ',')}`;
}

// ---------- provet ----------

// Matchen så som den såg ut före avspark, ur arkivet (data/analys-arkiv.jsonl). Aldrig resultatet.
const foreAvspark = (a, nr) => ({
  nr, match: a.match, chanser: { 1: a.chans[0], X: a.chans[1], 2: a.chans[2] },
  ...(a.forhand ? { 'tecknen på förhand': a.forhand } : {}),
  analys: [a.ingress, ...(a.stycken || [])].filter(Boolean).join(' '), tips: a.tips,
});

// Prövar lärdomarna mot matcherna. matcher: arkivets rader med utfall (0–2) per match-id i facit.
// → { perId: { L1: [prov …] }, meta } eller null när svaret inte gick att läsa.
export async function prova(lardomar, matcher, facit, { claude = claudeSvar } = {}) {
  const alla = matcher.filter((a) => Array.isArray(a.chans) && facit.get(a.id) != null);
  if (!lardomar.length || !alla.length) return { perId: {}, meta: null };
  // (några omgångar i taget, så att varje match blir läst)
  const delar = [];
  for (let i = 0; i < alla.length; i += L.perAnrop) delar.push(alla.slice(i, i + L.perAnrop));
  const svar = await Promise.all(delar.map((med) => provaDel(lardomar, med, facit, claude)));
  if (svar.some((x) => !x)) return null;
  const meta = { searches: 0, fetches: 0, seconds: 0, dollars: 0 };
  for (const x of svar) for (const k of Object.keys(meta)) meta[k] += x.meta[k] || 0;
  return { perId: Object.fromEntries(lardomar.map((l) => [l.id, svar.flatMap((x) => x.perId[l.id])])), meta };
}

async function provaDel(lardomar, med, facit, claude) {
  const data = { lärdomar: lardomar.map((l) => ({ id: l.id, när: l.nar, då: l.da })), matcher: med.map((a, i) => foreAvspark(a, i + 1)) };
  const r = await claude({ system: L.provPrompt, prompt: JSON.stringify(data), tools: [], model: uc.model, effort: L.effort, timeoutMs: uc.timeoutMs });
  let j;
  try { j = jsonOf(r.content); } catch { return null; }
  const perId = {};
  for (const l of lardomar) {
    if (!Array.isArray(j[l.id])) return null;
    const sedda = new Set();
    perId[l.id] = [];
    for (const x of j[l.id]) {
      const a = x && med[Number(x.match) - 1];
      const t = TECKEN.indexOf(String((x && x.tecken) || '').toUpperCase());
      if (!a || t < 0 || sedda.has(a.id)) continue;
      sedda.add(a.id);
      // (matcherna den kom ur bevisar ingenting)
      if (l.fodd.matcher.includes(a.id)) continue;
      perId[l.id].push({ omgang: a.omgang, id: a.id, match: a.match, tecken: TECKEN[t], chans: a.chans[t], ratt: facit.get(a.id) === t });
    }
  }
  return { perId, meta: r };
}

// Lägger proven till lärdomen. omgangar: de som prövades, också de där den inte gällde någon match.
export function medProv(l, prov, omgangar) {
  const har = new Set(l.prov.map((p) => p.id));
  return { ...l, prov: [...l.prov, ...prov.filter((p) => !har.has(p.id))], sedd: [...new Set([...l.sedd, ...omgangar])] };
}

// ---------- nya lärdomar ----------

// Ett ord i texten som ska skrivas om (config/utvardering.js, undvik), eller null.
const orden = (lista) => new RegExp(`(?<!\\p{L})(${lista.join('|')})(?!\\p{L})`, 'iu');
const UNDVIK = orden(uc.undvik);
const STATISTIK = orden(L.undvik);
export const undviks = (text) => UNDVIK.exec(text);

const TECKENORD = /(?<!\p{L})(oavgjort|kryss\w*|hemmalag\w*|hemmaseger\w*|hemmavinst\w*|bortalag\w*|bortaseger\w*|bortavinst\w*|favorit\w*|laget|motståndar\p{L}*|vinner|vinna|vann|förlorar|förlora|förlorade)(?!\p{L})/iu;

// Det som är fel i en ny lärdom. namn: lagen (och delar av deras namn) som inte får stå där.
export function lardomsProblem(l, namn) {
  const why = [];
  if (!str(l.när) || !str(l.då) || !str(l.mening) || !str(l.facit)) return ['när, då, mening eller facit saknas'];
  for (const k of ['när', 'då']) if (ordAntal(l[k]) > L.ord * 1.3) why.push(`${k} har för många ord (${ordAntal(l[k])})`);
  if (ordAntal(l.mening) > L.ordMening * 1.3) why.push(`mening har för många ord (${ordAntal(l.mening)})`);
  if (!L.facit.includes(str(l.facit))) why.push('facit är inte en av meningarna');
  if (!Object.hasOwn(uc.slag, l.slag || '')) why.push(`slag är inte ett av orden (${l.slag})`);
  const text = `${l.när} ${l.då} ${l.mening}`;
  const lag = namn.find((n) => new RegExp(`(?<![\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(text));
  if (lag) why.push(`ett lag vid namn (${lag})`);
  const ord = undviks(l.mening) || STATISTIK.exec(l.mening);
  if (ord) why.push(`skriv om "${ord[0]}" i mening med vanliga ord`);
  for (const k of ['då', 'mening']) if (!TECKENORD.test(l[k])) why.push(`${k} säger inte vilket tecken det gäller`);
  return why;
}

// Föreslår nya. underlag: omgångens matcher (utvardering.mjs), lardomar: alla som finns.
// → { nya: [{ nar, da, slag, mening, facit, matcher: [nr] }], meta }.
export async function foreslaNya(underlag, lardomar, { antal, namn, claude = claudeSvar }) {
  const kort = (l) => {
    const s = stallning(l.prov);
    return { när: l.nar, då: l.da, ...(l.struken ? { varför: l.struken.varfor } : {}), ...(s.n ? { prövad: stallningen(l.prov) } : {}) };
  };
  const data = { matcherna: underlag, gäller: lardomar.filter(galler).map(kort), strukna: lardomar.filter((l) => !galler(l)).slice(-L.strukna).map(kort) };
  const som = (l) => ({
    nar: str(l.när), da: str(l.då), slag: l.slag, mening: str(l.mening), facit: str(l.facit),
    matcher: (Array.isArray(l.matcher) ? l.matcher : []).map(Number).filter(Number.isInteger),
  });
  const system = L.nyaPrompt.replace('{ANTAL}', String(antal)).replace('{SLAG}', Object.keys(uc.slag).map((x) => `"${x}"`).join(', ')).replace('{FACIT}', () => L.facit.map((x) => `- ${x}`).join('\n'));
  let prompt = JSON.stringify(data);
  let sist = null;
  for (let i = 1; i <= uc.attempts; i++) {
    const r = await claude({ system, prompt, tools: [], model: uc.model, effort: L.effort, timeoutMs: uc.timeoutMs });
    sist = r;
    let j = null;
    try { j = jsonOf(r.content); } catch { /* prövas igen */ }
    const lista = j && Array.isArray(j.nya) ? j.nya.slice(0, antal) : null;
    const why = lista ? lista.flatMap((l, k) => lardomsProblem(l, namn).map((x) => `lärdom ${k + 1}: ${x}`)) : ['inget svar i rätt form'];
    if (!why.length) return { nya: lista.map(som), meta: r };
    // Sista försöket: de som går igenom får vara med.
    if (i === uc.attempts && lista) {
      const ok = lista.filter((l) => !lardomsProblem(l, namn).length);
      return { nya: ok.map(som), meta: r };
    }
    prompt = `${JSON.stringify(data)}\n\nDitt förra svar:\n${r.content}\n\nDet hade fel: ${why.join('; ')}. Skriv om det och svara bara med samma JSON.`;
  }
  return { nya: [], meta: sist };
}
