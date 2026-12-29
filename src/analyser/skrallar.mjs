// Hasses tre skrällar på kupongen. Koden tar fram kandidaterna ur siffrorna (kandidater):
// matcherna där spelbolagen ger det svagare laget en rimlig chans som Svenska folket inte
// har sett. Sedan väljer Claude med Hasses röst de tre som analyserna ger bäst skäl för och
// skriver varför (valjSkrallar), utan verktyg. Gränserna och uppdraget står i
// config/skrallar.js, och varför siffrorna är de här står i README (Hasses tre skrällar).
//
// Skrivs på iMacen när kandidaternas analyser är klara (scripts/analyser/skriv.mjs), och
// Hasses texter till de matcherna skrivs efteråt, så att han tippar det han pekar ut.
//
// Underlaget är analysen och det som de som följer lagen säger (matchbladen, data/poddsidor.json). Matchbladen
// kommer ofta några timmar efter valet: då skriver han om texterna en gång, med samma lag (nyttStoff och fasta).
//
// Sparas i data/skrallar.json: {omgang, version, tid (analysernas tid den hör till), tips ({kandidatens
// id: när analysen skrevs}), blad ({skrällens id: när matchbladet den bygger på skrevs}), last (true: texterna är
// godkända för hand och ändras inte), skrallar ([{id, tecken (0 = 1, 2 = 2), favorit, lag, mot, odds, favoritOdds,
// chans, folket, varde, skal (styckena med en tom rad emellan)}], den bästa först), model, skriven}. skrallar är tom
// när han inte ser någon och null när de inte gick att välja. När omgången har börjat ändras filen inte.
//
// Kontrollerna (granskaSkrallar): inga tal, citat eller namn utanför underlaget, inga källor, ingen kollega, inget
// "i morgon", inga procent eller odds, inget resultat, inga ord på andra språk (frammande), inget ur exemplen i uppdraget,
// och högst ord[1] ord. Klarar svaret inte det får Claude skriva om det en gång. Sedan läser två personer utan personan
// texterna var för sig. Redaktören (granskning i config/skrallar.js, sprakfel i hasse.mjs) har underlaget och pekar ut
// luckor, referat och sådant som underlaget inte stöder: då skriver han om. Språkvårdaren (korrektur) ser bara texterna och
// svarar om varje mening, och den svenska som inte håller byts mot hans förslag, en mening i taget (putsa). Ingen av dem
// fäller en text.

import sc from '../../config/skrallar.js';
import ac from '../../config/analyser.js';
import hc from '../../config/hasse.js';
import { claudeSvar, Stopp } from './claude.mjs';
import { bolagsOdds, har, kallan, lotter, namnI, samma, sprakfel, ta, talI, texten, uppdrag } from './hasse.mjs';
import { linkDraw } from '../../worker/stryktipset.mjs';

// Oddsen → chansen utan spelbolagets marginal.
const chanser = (odds) => {
  const inv = odds.map((o) => 1 / o);
  const sum = inv.reduce((a, b) => a + b, 0);
  return inv.map((v) => v / sum);
};
const r3 = (x) => Math.round(x * 1000) / 1000;

// Svenska Spels siffror till omgångens matcher: {matchens id: {odds, folket}}. omgang: svaret från
// tjänsten (GET /stryktipset?nr=…), eller null.
export function folketAv(omgang, matcher) {
  if (!omgang || !Array.isArray(omgang.matcher)) return {};
  const egna = matcher.map((x) => {
    const [home, away] = String(x.match || '').split(/\s+–\s+/);
    return { id: String(x.id), home, away: away || '', kickoff: x.avspark };
  });
  return Object.fromEntries(linkDraw(omgang, egna).filter((x) => x.m).map((x) => [x.m.id, { odds: x.odds || null, folket: x.folket || null }]));
}

// Gäller skrällarna i filen fortfarande? Annars väljs de om: efter varje av analysernas tider, och när
// en kandidats analys har skrivits om. nu: data/skrallar.json, per: match-id → analysen, tid: attSkriva().
const skrevs = (a) => (a && ((a.tip && a.tip.writtenAt) || a.writtenAt)) || null;
export const skrallarKlara = (nu, round, per, tid) => Boolean(nu && nu.omgang === round.id) && (nu.last === true || (nu.version === sc.promptVersion && nu.tid === tid
  && Object.entries(nu.tips || {}).every(([id, t]) => skrevs(per.get(id)) === t)));

// Matchbladen till matcherna, det som de som följer lagen säger: {matchens id: {skriven, lagen: [{lag, sagt: ["…"]}], poddar}}.
// blad: data/poddsidor.json. Bara omgångens egna, annars {}.
export function laktaren(round, blad) {
  if (!blad || blad.omgang !== round.id) return {};
  return Object.fromEntries((blad.sidor || []).map((s) => [String(s.id), {
    skriven: s.skriven || null,
    lagen: (s.delar || []).map((d) => ({ lag: d.lag, sagt: (d.grupper || []).flatMap((g) => (g.punkter || []).map((x) => x.t).filter(Boolean)) })).filter((d) => d.sagt.length),
    poddar: [...new Set((s.delar || []).flatMap((d) => (d.kallor || []).map((k) => k.podd).filter(Boolean)))],
  }]).filter(([, x]) => x.lagen.length));
}

// Har det kommit matchblad till någon av skrällarna sedan han skrev? Då skriver han om texterna, men lagen är desamma.
export const nyttStoff = (nu, round, sagt) => Boolean(nu && nu.omgang === round.id && !nu.last && (nu.skrallar || []).some((s) => sagt[s.id] && !(nu.blad && nu.blad[s.id])));

// Filen data/skrallar.json. val: {skrallar, model} eller null när de inte gick att välja. sagt: laktaren().
export const skrallfilen = (round, tid, kand, per, val, sagt = {}) => ({
  omgang: round.id,
  version: sc.promptVersion,
  tid,
  tips: Object.fromEntries(kand.map((k) => [k.id, skrevs(per.get(k.id))])),
  blad: Object.fromEntries(((val && val.skrallar) || []).filter((s) => sagt[s.id]).map((s) => [s.id, sagt[s.id].skriven])),
  skrallar: val && val.skrallar,
  model: val && val.model,
  skriven: new Date().toISOString(),
});

// Kandidaterna, den mest underskattade först. rader: [{id, home, away, odds, folket}] (folket i
// procent eller null). → [{id, tecken, favorit, lag, mot, odds, chans, folket (0–1 | null), varde}]
export function kandidater(rader) {
  const k = sc.krav;
  const alla = rader.filter((x) => Array.isArray(x.odds) && x.odds.length === 3 && x.odds.every((o) => o > 1)).map((x) => {
    const p = chanser(x.odds);
    const favorit = p[0] >= p[2] ? 0 : 2;
    const tecken = 2 - favorit;
    const lag = [x.home, null, x.away];
    const f = Array.isArray(x.folket) && x.folket.every(Number.isFinite) ? x.folket.map((v) => v / 100) : null;
    return { id: String(x.id), tecken, favorit, lag: lag[tecken], mot: lag[favorit], odds: x.odds[tecken], favoritOdds: x.odds[favorit], chans: r3(p[tecken]), folket: f && r3(f[tecken]), folketFavorit: f && f[favorit], varde: f ? r3(p[tecken] - f[tecken]) : null };
  });
  // (procenten avser hela kupongen: saknas de för de flesta matcherna gäller bara oddsen)
  const medFolket = alla.filter((x) => x.folket != null);
  const ut = medFolket.length * 2 > alla.length
    ? medFolket.filter((x) => x.chans >= k.chans && x.folket <= k.folket && x.folketFavorit >= k.favorit && x.varde >= k.varde).sort((a, b) => b.varde - a.varde)
    : alla.filter((x) => x.chans >= sc.utanFolket.chans[0] && x.chans <= sc.utanFolket.chans[1]).sort((a, b) => b.chans - a.chans);
  return ut.slice(0, sc.kandidater).map(({ folketFavorit, ...x }) => x);
}

// Siffrorna till kandidater() för omgången: Svenska Spels odds och folket, annars oddsen i matchens
// fil på sajten. filer: {matchens id: data/match/<id>.json}.
export function raderna(round, omgang, filer) {
  const spel = folketAv(omgang, round.matcher);
  return round.matcher.map((x) => {
    const id = String(x.id);
    const s = spel[id] || {};
    const m = filer[id] && filer[id].match;
    const [home, away] = m ? [m.home, m.away] : String(x.match || '').split(/\s+–\s+/);
    return { id, home, away, odds: s.odds || bolagsOdds(filer[id]), folket: s.folket || null };
  });
}

// Uttrycken han får ta till, lottade ur frasbanken i config/hasse.js: samma omgång ger samma. De färdiga raderna är
// svenska och andra än de han har i matchernas egna texter. → {fraser, rader}
export function uttrycken(kand, analyser, seed) {
  const sl = lotter(`${seed}:${sc.promptVersion}:skrallar`);
  const upptagna = new Set([...hc.danska, ...kand.map((k) => uppdrag(k.id, analyser[k.id]).krydda)]);
  return { fraser: ta(hc.fraser, sc.fraser, sl), rader: ta(hc.kryddor.filter((x) => !upptagna.has(x)), sc.rader, sl) };
}

// Allt han har läst om matchen, som text.
const underlaget = (k, analyser, sagt) => [texten(kallan(analyser[k.id])), ...((sagt[k.id] && sagt[k.id].lagen) || []).flatMap((x) => [x.lag, ...x.sagt])].join('\n');

// Styckena i personan om Bielsa-spanskan: den hör till matchernas egna texter.
const PERSONA_BORT = /Bielsa|Back to basis/i;

// Exemplen i uppdraget, som han inte får skriva av.
const EXEMPEL = [...sc.uppdrag.matchAll(/^"(.+)"$/gm)].map((m) => m[1]);

// Skälets stycken som en text, med en tom rad emellan.
const skalet = (s) => (Array.isArray(s) ? s : [s]).filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().replace(/\s+/g, ' ').replace(/([^.?!…"”])$/, '$1.')).join('\n\n');

// svar: [{nr, skal}], kand: kandidaterna, analyser: {id: analysen}, sagt: laktaren(), u: uttrycken(), fasta: valen är
// gjorda, så alla ska vara med i ordning. → en lista med det som är fel.
export function granskaSkrallar(svar, kand, analyser, { sagt = {}, u = { fraser: [], rader: [] }, fasta = false } = {}) {
  if (!Array.isArray(svar)) return ['svaret saknar skrallar'];
  const fel = [];
  if (fasta && (svar.length !== kand.length || svar.some((s, i) => !s || Number(s.nr) !== i + 1))) return [`alla ${kand.length} matcherna ska vara med, i den ordning de står`];
  for (const rad of u.rader) if (svar.filter((s) => s && har(skalet(s.skal), rad)).length > 1) fel.push(`"${rad}" får bara vara med i en av texterna`);
  if (svar.length > sc.antal) fel.push(`högst ${sc.antal} skrällar`);
  if (new Set(svar.map((s) => s && s.nr)).size !== svar.length) fel.push('samma match två gånger');
  svar.forEach((s, i) => {
    const vad = `skräll ${i + 1}`;
    const k = s && kand[Number(s.nr) - 1];
    if (!k) { fel.push(`${vad}: numret finns inte bland kandidaterna`); return; }
    const t = skalet(s.skal);
    if (!t) { fel.push(`${vad}: skälet saknas`); return; }
    const kalla = underlaget(k, analyser, sagt);
    const egna = [...hc.fraser, ...u.rader].join(' ');
    const ord = t.split(/\s+/).length;
    if (ord > sc.ord[1]) fel.push(`${vad}: skälet är ${ord} ord, högst ${sc.ord[0]}`);
    if (t.split('\n\n').length > 2) fel.push(`${vad}: högst två stycken`);
    const tillat = talI(kalla);
    const nya = [...talI(t)].filter((x) => !tillat.has(x));
    if (nya.length) fel.push(`${vad}: talen ${nya.join(', ')} står inte i underlaget`);
    if (/%|\bprocent\w*|\bodds\w*/i.test(t)) fel.push(`${vad}: inga odds och inga procent`);
    // (resultatet säger han när han tippar matchen, och där kan det bli ett annat)
    const sist = t.split(/(?<=[.!?…])\s+/).pop();
    if (/\d\s?[–-]\s?\d/.test(sist) || /\buddamål|\bvinner med \S+ mål/i.test(t)) fel.push(`${vad}: säg inte hur matchen slutar`);
    if (/\benligt\b/i.test(t)) fel.push(`${vad}: nämn inga källor, inget "enligt"`);
    if (/\bkolleg/i.test(t)) fel.push(`${vad}: nämn inte kollegan`);
    if (/\bi ?(morgon|dag|kväll)\b/i.test(t)) fel.push(`${vad}: säg inte vilken dag matchen spelas`);
    if (/\[\d/.test(t)) fel.push(`${vad}: hänvisningar i hakparentes`);
    const lanat = ac.rost.egnaNamn.filter((o) => har(t, o));
    if (lanat.length) fel.push(`${vad}: ${lanat.join(', ')} hör till kollegans historier`);
    const kanda = new Set([...namnI(kalla), ...`${kalla} ${k.lag} ${k.mot} ${egna}`.split(/[^\p{L}]+/u)]);
    // (genitiv: "Norwichs", och bindestreck: "Gibbs-White")
    const kand1 = (o) => kanda.has(o) || kanda.has(o.replace(/s$/, ''));
    const okanda = [...namnI(t)].filter((o) => !kand1(o) && !o.split('-').every(kand1));
    if (okanda.length) fel.push(`${vad}: namnen ${okanda.join(', ')} står inte i underlaget`);
    const poddar = ((sagt[k.id] && sagt[k.id].poddar) || []).filter((o) => o !== k.lag && o !== k.mot && har(t, o));
    if (poddar.length) fel.push(`${vad}: nämn inte ${poddar.join(', ')}`);
    const frammande = t.match(sc.frammande);
    if (frammande) fel.push(`${vad}: "${frammande[0]}" är inte svenska`);
    const av = EXEMPEL.map((x) => samma(t.replace(/\n+/g, ' '), x)).sort((a, b) => b.length - a.length)[0] || [];
    if (av.length > sc.exempelOrd) fel.push(`${vad}: "${av.join(' ')}" är avskrivet ur exemplen`);
    for (const m of t.matchAll(/["“”«»]([^"“”«»]{4,})["“”«»]/g)) if (!har(kalla, m[1])) fel.push(`${vad}: citatet "${m[1]}" står inte i underlaget`);
  });
  return fel;
}

// Låter det som han? Det får bara Claude att skriva om, som redaktörens rader, och fäller aldrig en text.
export function rosten(skrallar, u, analyser = null, sagt = {}) {
  const fel = skrallar.filter((s) => !/\bjag\b/i.test(s.skal)).map((s) => `${s.lag}: säg vad du själv tycker, med ordet jag`);
  // (skämtet i exemplet kom tillbaka i nya varianter i varje prov)
  for (const s of skrallar) if (/\bjag skulle (inte|aldrig)\b/i.test(s.skal)) fel.push(`${s.lag}: vändningen "Jag skulle inte …" är förbrukad, hitta på något annat`);
  // (underlaget är delvis illa översatt, så orden ska vara hans egna)
  if (analyser) for (const s of skrallar) {
    const lanat = samma(s.skal.replace(/\n+/g, ' '), underlaget(s, analyser, sagt).replace(/\n+/g, ' '));
    if (lanat.length > sc.underlagOrd) fel.push(`${s.lag}: "${lanat.join(' ')}" står ordagrant i underlaget, säg det med egna ord`);
  }
  const egna = [...hc.fraser, ...u.rader];
  const med = skrallar.map((s) => egna.filter((o) => har(s.skal, o)));
  const minst = Math.min(2, skrallar.length);
  const antal = med.filter((x) => x.length).length;
  if (antal < minst) fel.push(`bara ${antal} av texterna har med ett av dina egna uttryck eller en färdig rad: ta med ett i minst ${minst}, där det passar`);
  for (const o of egna) if (med.filter((x) => x.includes(o)).length > 1) fel.push(`"${o}" står i flera av texterna: ta med det i en`);
  return fel;
}

// ---------- svenskan ----------

// Meningarna i en text, i ordning och utan styckena.
const meningarna = (t) => t.split(/\n+|(?<=[.!?…]["”»]?)\s+(?=[\p{Lu}"“”«])/u).filter(Boolean);

// Språkvårdaren läser texterna mening för mening, utan underlaget. → [{i: textens nummer, mening, varfor, forslag}],
// det som inte är bra svenska. Går den inte att få är listan tom: språket stoppar aldrig en text.
export async function korrektur(skrallar, { claude = claudeSvar } = {}) {
  const rader = skrallar.flatMap((s, i) => meningarna(s.skal).map((mening) => ({ i, mening })));
  const redan = rader.flatMap(({ mening }, n) => sc.svengelska.filter(([re]) => re.test(mening)).map(([re, hellre]) => `Mening ${n + 1} är underkänd: "${mening.match(re)[0]}" säger man inte, men till exempel "${hellre}".`));
  let nr = 0;
  const texter = skrallar.map((s) => `${s.lag} vinner ${s.tecken === 0 ? 'hemma' : 'borta'} mot ${s.mot}:\n${meningarna(s.skal).map((m) => `${++nr}. ${m}`).join('\n')}`);
  try {
    const r = await claude({ system: `${sc.korrektur}\n\nHans egna uttryck: ${[...hc.fraser, ...hc.kryddor.filter((x) => !hc.danska.includes(x))].join(' · ')}`, prompt: [...texter, ...(redan.length ? [redan.join('\n')] : [])].join('\n\n'), model: hc.model, effort: hc.sprak.effort, timeoutMs: hc.sprak.timeoutMs, tools: [] });
    const { meningar } = JSON.parse(r.content.slice(r.content.indexOf('{'), r.content.lastIndexOf('}') + 1));
    return meningar.filter((x) => x && x.ok === false && rader[x.nr - 1]).map((x) => ({ ...rader[x.nr - 1], varfor: x.varfor || 'så säger man inte', forslag: typeof x.forslag === 'string' ? x.forslag.trim() : '' }));
  } catch (e) {
    if (e instanceof Stopp) throw e;
    return [];
  }
}

// Byter de underkända meningarna mot språkvårdarens förslag, en i taget och bara om texten sedan klarar kontrollerna
// (duger). De nya meningarna läses en gång till. → skrällarna
async function putsa(skrallar, anm, { duger, claude }) {
  let ut = skrallar;
  const byt = (lista) => lista.filter(({ i, mening, forslag }) => {
    if (!forslag || forslag === mening || !ut[i].skal.includes(mening)) return false;
    const nya = ut.map((s, j) => (j === i ? { ...s, skal: s.skal.replace(mening, () => forslag) } : s));
    if (!duger(nya)) return false;
    ut = nya;
    return true;
  });
  const nya = new Set(byt(anm).flatMap((x) => meningarna(x.forslag)));
  if (nya.size) byt((await korrektur(ut, { claude })).filter((x) => nya.has(x.mening)));
  return ut;
}

const pct = (x) => `${Math.round(x * 100)} procent`;

// Uppdraget till Claude: matcherna med siffror, analys och det som de som följer lagen säger, och hans uttryck.
export function fragan(kand, analyser, sagt = {}, u = null) {
  const rader = kand.map((k, i) => {
    const hemma = k.tecken === 0;
    const l = sagt[k.id];
    return `${i + 1}. ${k.lag} vinner ${hemma ? 'hemma' : 'borta'} mot ${k.mot}. Spelbolagen ger laget ${pct(k.chans)} chans${k.folket == null ? '' : `, och ${pct(k.folket)} av raderna har med det`}.\nAnalysen: ${JSON.stringify(kallan(analyser[k.id]))}${l ? `\nDe som följer lagen säger: ${JSON.stringify(l.lagen)}` : ''}`;
  });
  if (u) rader.push(`Dina uttryck: ${u.fraser.join(' · ')}.\nDina färdiga rader, ordagrant och var och en i högst en av texterna: ${u.rader.join(' · ')}`);
  return `Matcherna:\n\n${rader.join('\n\n')}`;
}

const lasSvar = (s) => {
  try {
    const j = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
    return Array.isArray(j.skrallar) ? j.skrallar : null;
  } catch {
    return null;
  }
};

// kand: kandidater(), eller skrällarna i filen när valen är gjorda (fasta: bara texterna skrivs om), analyser: {id:
// analysen ur data/analyser.json}, persona: prompts/hasse-backe.md, sagt: laktaren(), seed: omgångens id.
// → {ok: true, skrallar, meta} eller {ok: false, error}. Fel från Claude Code kastas.
export async function valjSkrallar(kand, analyser, { persona, sagt = {}, seed = '', fasta = false, claude = claudeSvar }) {
  if (!kand.length) return { ok: true, skrallar: [], model: null, meta: { seconds: 0 } };
  const u = uttrycken(kand, analyser, seed);
  const opts = { system: `${persona.split(/\n\s*\n/).filter((x) => !PERSONA_BORT.test(x)).join('\n\n').trim()}\n\n${fasta ? sc.fasta : sc.val}\n\n${sc.uppdrag}`, model: sc.model, effort: sc.effort, timeoutMs: sc.timeoutMs, tools: [] };
  // Den senaste texten som har klarat kontrollerna, med språkvårdarens anmärkningar rättade.
  const duger = (skrallar) => !granskaSkrallar(skrallar.map((s) => ({ nr: kand.findIndex((k) => k.id === s.id) + 1, skal: s.skal.split('\n\n') })), kand, analyser, { sagt, u, fasta }).length;
  const klar = async ({ anm, ...svar }) => ({ ...svar, skrallar: await putsa(svar.skrallar, anm, { duger, claude }) });
  const fraga = fragan(kand, analyser, sagt, u);
  let meddelande = fraga;
  let reserv = null;
  let fel = [];
  for (let n = 1; n <= 3; n++) {
    const r = await claude({ ...opts, prompt: meddelande });
    if (r.refused) break;
    const svar = lasSvar(r.content);
    fel = svar ? granskaSkrallar(svar, kand, analyser, { sagt, u, fasta }) : ['svaret gick inte att läsa som JSON'];
    if (!fel.length) {
      const skrallar = svar.map((s) => ({ ...kand[s.nr - 1], skal: skalet(s.skal) }));
      const [anm, red] = await Promise.all([
        skrallar.length ? korrektur(skrallar, { claude }) : [],
        n < 3 && skrallar.length ? sprakfel([
          ...skrallar.map((k) => `${k.lag} vinner ${k.tecken === 0 ? 'hemma' : 'borta'} mot ${k.mot}:\n${k.skal}`),
          `Underlaget:\n${skrallar.map((k) => underlaget(k, analyser, sagt)).join('\n\n')}`,
        ], { claude, system: sc.granskning }) : [],
      ]);
      reserv = { ok: true, model: r.model, meta: r, skrallar, anm };
      // (svenskan rättas mening för mening i putsa, så bara den är inget skäl att skriva om allt)
      fel = n < 3 && skrallar.length ? [...rosten(skrallar, u, analyser, sagt), ...red] : [];
      if (!fel.length) return klar(reserv);
      fel.push(...anm.map((x) => `"${x.mening}" är inte bra svenska: ${x.varfor}${x.forslag ? ` (till exempel "${x.forslag}")` : ''}`));
    }
    if (n === 2 && !reserv) break;
    meddelande = `${fraga}\n\nDitt förra svar:\n${r.content}\n\nDet här stämmer inte:\n- ${fel.join('\n- ')}\n\nSkriv om hela svaret som JSON.`;
  }
  return reserv ? klar(reserv) : { ok: false, error: `Skrällarna klarade inte kontrollen: ${fel.join('; ')}.` };
}
