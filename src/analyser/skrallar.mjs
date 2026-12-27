// Hasses tre skrällar på kupongen. Koden tar fram kandidaterna ur siffrorna (kandidater):
// matcherna där spelbolagen ger det svagare laget en rimlig chans som Svenska folket inte
// har sett. Sedan väljer Claude med Hasses röst de tre som analyserna ger bäst skäl för och
// skriver varför (valjSkrallar), utan verktyg. Gränserna och uppdraget står i
// config/skrallar.js, och varför siffrorna är de här står i README (Hasses tre skrällar).
//
// Skrivs på iMacen när kandidaternas analyser är klara (scripts/analyser/skriv.mjs), och
// Hasses texter till de matcherna skrivs efteråt, så att han tippar det han pekar ut.
//
// Sparas i data/skrallar.json: {omgang, version, tid (analysernas tid den hör till), tips ({kandidatens
// id: när analysen skrevs}), skrallar ([{id, tecken (0 = 1, 2 = 2), favorit, lag, mot, odds, favoritOdds,
// chans, folket, varde, skal}], den bästa först), model, skriven}. skrallar är tom när han inte ser
// någon och null när de inte gick att välja. När omgången har börjat ändras filen inte.
//
// Kontrollerna (granskaSkrallar): inga tal, citat eller namn utanför analysen, inga källor, ingen
// kollega, inget "i morgon", inga procent eller odds, inget resultat, och högst ord[1] ord. Klarar svaret inte det
// får Claude skriva om det en gång. Sedan läser en redaktör texterna (granskning i config/skrallar.js, sprakfel i
// hasse.mjs) och pekar ut dålig svenska, luckor och referat. Den fäller aldrig en text.

import sc from '../../config/skrallar.js';
import ac from '../../config/analyser.js';
import { claudeSvar } from './claude.mjs';
import { bolagsOdds, har, kallan, namnI, sprakfel, talI, texten } from './hasse.mjs';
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
export const skrallarKlara = (nu, round, per, tid) => Boolean(nu && nu.omgang === round.id && nu.version === sc.promptVersion && nu.tid === tid
  && Object.entries(nu.tips || {}).every(([id, t]) => skrevs(per.get(id)) === t));

// Filen data/skrallar.json. val: {skrallar, model} eller null när de inte gick att välja.
export const skrallfilen = (round, tid, kand, per, val) => ({
  omgang: round.id,
  version: sc.promptVersion,
  tid,
  tips: Object.fromEntries(kand.map((k) => [k.id, skrevs(per.get(k.id))])),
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

// svar: [{nr, skal}], kand: kandidaterna, analyser: {id: analysen}. → en lista med det som är fel.
export function granskaSkrallar(svar, kand, analyser) {
  if (!Array.isArray(svar)) return ['svaret saknar skrallar'];
  const fel = [];
  if (svar.length > sc.antal) fel.push(`högst ${sc.antal} skrällar`);
  if (new Set(svar.map((s) => s && s.nr)).size !== svar.length) fel.push('samma match två gånger');
  svar.forEach((s, i) => {
    const vad = `skräll ${i + 1}`;
    const k = s && kand[Number(s.nr) - 1];
    if (!k) { fel.push(`${vad}: numret finns inte bland kandidaterna`); return; }
    const t = typeof s.skal === 'string' ? s.skal.trim() : '';
    if (!t) { fel.push(`${vad}: skälet saknas`); return; }
    const kalla = texten(kallan(analyser[k.id]));
    const ord = t.split(/\s+/).length;
    if (ord > sc.ord[1]) fel.push(`${vad}: skälet är ${ord} ord, högst ${sc.ord[0]}`);
    const tillat = talI(kalla);
    const nya = [...talI(t)].filter((x) => !tillat.has(x));
    if (nya.length) fel.push(`${vad}: talen ${nya.join(', ')} står inte i analysen`);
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
    const kanda = new Set([...namnI(kalla), ...`${kalla} ${k.lag} ${k.mot}`.split(/[^\p{L}]+/u)]);
    // (genitiv: "Norwichs")
    const okanda = [...namnI(t)].filter((o) => !kanda.has(o) && !kanda.has(o.replace(/s$/, '')));
    if (okanda.length) fel.push(`${vad}: namnen ${okanda.join(', ')} står inte i analysen`);
    for (const m of t.matchAll(/["“”«»]([^"“”«»]{4,})["“”«»]/g)) if (!har(kalla, m[1])) fel.push(`${vad}: citatet "${m[1]}" står inte i analysen`);
  });
  return fel;
}

const pct = (x) => `${Math.round(x * 100)} procent`;

// Uppdraget till Claude: kandidaterna med siffror och analys.
export function fragan(kand, analyser) {
  return `Kandidaterna:\n\n${kand.map((k, i) => {
    const hemma = k.tecken === 0;
    return `${i + 1}. ${k.lag} vinner ${hemma ? 'hemma' : 'borta'} mot ${k.mot}. Spelbolagen ger laget ${pct(k.chans)} chans${k.folket == null ? '' : `, och ${pct(k.folket)} av raderna har med det`}.\nAnalysen: ${JSON.stringify(kallan(analyser[k.id]))}`;
  }).join('\n\n')}`;
}

const lasSvar = (s) => {
  try {
    const j = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
    return Array.isArray(j.skrallar) ? j.skrallar : null;
  } catch {
    return null;
  }
};

// kand: kandidater(), analyser: {id: analysen ur data/analyser.json}, persona: prompts/hasse-backe.md.
// → {ok: true, skrallar, meta} eller {ok: false, error}. Fel från Claude Code kastas.
export async function valjSkrallar(kand, analyser, { persona, claude = claudeSvar }) {
  if (!kand.length) return { ok: true, skrallar: [], model: null, meta: { seconds: 0 } };
  const opts = { system: `${persona.trim()}\n\n${sc.uppdrag}`, model: sc.model, effort: sc.effort, timeoutMs: sc.timeoutMs, tools: [] };
  const fraga = fragan(kand, analyser);
  let meddelande = fraga;
  let reserv = null;
  let fel = [];
  for (let n = 1; n <= 3; n++) {
    const r = await claude({ ...opts, prompt: meddelande });
    if (r.refused) break;
    const svar = lasSvar(r.content);
    fel = svar ? granskaSkrallar(svar, kand, analyser) : ['svaret gick inte att läsa som JSON'];
    if (!fel.length) {
      reserv = {
        ok: true,
        model: r.model,
        meta: r,
        skrallar: svar.map((s) => ({ ...kand[s.nr - 1], skal: s.skal.trim().replace(/\s+/g, ' ').replace(/([^.?!…"”])$/, '$1.') })),
      };
      fel = n < 3 && svar.length ? await sprakfel(svar.map((s) => { const k = kand[s.nr - 1]; return `${k.lag} vinner ${k.tecken === 0 ? 'hemma' : 'borta'} mot ${k.mot}: ${s.skal}`; }), { claude, system: sc.granskning }) : [];
      if (!fel.length) return reserv;
    }
    if (n === 2 && !reserv) break;
    meddelande = `${fraga}\n\nDitt förra svar:\n${r.content}\n\nDet här stämmer inte:\n- ${fel.join('\n- ')}\n\nSkriv om hela svaret som JSON.`;
  }
  return reserv || { ok: false, error: `Skrällarna klarade inte kontrollen: ${fel.join('; ')}.` };
}
