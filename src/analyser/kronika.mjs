// Hasse Backes krönika på Helgarderats sista sida: ett eget anrop utan verktyg (config/kronika.js), ur allt som
// står om omgångens lag i matchbladen (data/poddsidor.json) och notiserna (data/tidning.json). Resten av sidan
// skrivs i src/analyser/sista-sidan.mjs, som anropar skrivKronika och sparar den i data/sista-sidan.json.
//
// Vinkeln är en ny varje vecka (kronikaVinkel), som kåseriets form, och han får se de senaste krönikorna, så att
// han inte upprepar sig. Koden kontrollerar längden, att tal, namn och citat står i underlaget, att det inte är
// tipsspråk och att exemplen inte är avskrivna. En text som klarar det läser en redaktör utan personan, och han
// skriver om det som är svagt. Redaktören fäller aldrig en text.

import kc from '../../config/kronika.js';
import hc from '../../config/hasse.js';
import { jsonOf, unknownNumbers } from './kontroller.mjs';
import { claudeSvar } from './claude.mjs';
import { har, lotter, namnI, samma, sprakfel, ta } from './hasse.mjs';
import { laktaren } from './skrallar.mjs';

// Tipsspråk hör inte hemma på sidan (gardera får Hasse säga, men inte om en viss match).
const TIPS_RE = /\b(spik\w*|odds\w*|favorit(?:en|er|erna)?|helgardera\w*|halvgardera\w*)\b/i;
const ord = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ') : null);
const meningar = (t) => String(t || '').split(/(?<=[.!?…]["”]?)\s+/).filter(Boolean);
const helt = (k) => [k.rubrik, ...k.stycken].join('\n');

// Exemplen i uppdraget, som han inte får skriva av.
const EXEMPEL = [...kc.systemPrompt.matchAll(/^"(.+)"$/gm)].map((m) => m[1]);
// Namn han får ta till fast de inte står i underlaget.
const ALLMANNA = ['Premier', 'League', 'Championship', 'England', 'Sverige', 'Svenska', 'Spel', 'Stryktipset', 'Europatipset', 'VAR', 'VM', 'Excel', 'Gud', 'Hasse', 'Backe', 'Helgarderat',
  'Europa', 'Skottland', 'Italien', 'Spanien', 'Tyskland', 'Frankrike', 'Holland', 'Portugal', 'Danmark', 'Norge', 'London'];
// Det som gjorde krönikorna likadana, och källorna.
const FORBRUKAT = [
  [/\bmin (fru|hustru)\b/i, 'din fru är förbrukad'],
  [/\b(matchblad\w*|podd\w*|forum\w*|fanzine\w*|tidningens?)\b/i, 'nämn inga källor'],
  [/\bi ?(dag|kväll|morgon)\b/i, 'säg inte vilken dag det är'],
  [/\b(den som tippar|er som tippar|ni som tippar)\b/i, 'inga råd till den som tippar'],
];

// Veckans vinkel: en som inte har använts de senaste kc.vinkelVila veckorna, vald efter omgångens id, så att samma
// omgång får samma vinkel om krönikan skrivs om. tidigare: [{rubrik, vinkel, …}], den senaste först.
export function kronikaVinkel(omgang, tidigare = []) {
  const nyss = new Set(tidigare.slice(0, kc.vinkelVila).map((k) => k && k.vinkel).filter(Boolean));
  const kvar = kc.vinklar.filter((v) => !nyss.has(v.id));
  return ta(kvar.length ? kvar : kc.vinklar, 1, lotter(`${omgang}:kronika:vinkel`))[0];
}

// Uttrycken han får ta till, lottade ur frasbanken i config/hasse.js: samma omgång ger samma.
export function kronikaUttryck(omgang) {
  const sl = lotter(`${omgang}:${kc.promptVersion}:kronika`);
  return { fraser: ta(hc.fraser, kc.fraser, sl), krydda: sl() < kc.kryddaChans ? ta(hc.kryddor, 1, sl)[0] : null };
}

// Underlaget: varje match med notisen, det som sägs om vart och ett av lagen och citaten.
export function kronikaUnderlag(round, blad, tidning = null) {
  const sagt = laktaren(round, blad);
  const bladen = new Map(((blad && blad.omgang === round.id && blad.sidor) || []).map((s) => [String(s.id), s]));
  const notis = new Map(((tidning && tidning.omgang === round.id && tidning.notiser) || []).map((n) => [String(n.id), n]));
  return round.matcher.map((x) => {
    const id = String(x.id);
    const citat = new Map(((bladen.get(id) || {}).delar || []).filter((d) => d.citat && d.citat.sagt).map((d) => [d.lag, d.citat]));
    const n = notis.get(id);
    return {
      match: x.match || null,
      ...(n ? { notis: `${n.rubrik}. ${n.text}` } : {}),
      lagen: ((sagt[id] && sagt[id].lagen) || []).map((l) => ({ lag: l.lag, sagt: l.sagt, ...(citat.has(l.lag) ? { citat: citat.get(l.lag) && { sagt: citat.get(l.lag).sagt, av: citat.get(l.lag).vem || 'en i läktarens krets' } } : {}) })),
    };
  }).filter((m) => m.notis || m.lagen.length);
}
const platt = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).map(platt).join('\n') : '');

// Namnen på dem som skriver och pratar om lagen: poddarna, forumen, tidningarna och de som citeras utan att vara en
// person i nyheterna. Dem nämner han aldrig.
function kallorna(round, blad, underlag) {
  const punkterna = underlag.map((m) => [m.notis, ...m.lagen.flatMap((l) => l.sagt)].join('\n')).join('\n');
  const vem = ((blad && blad.sidor) || []).flatMap((s) => (s.delar || []).map((d) => d.citat && d.citat.vem)).filter((v) => v && !har(punkterna, v));
  const lagen = round.matcher.map((x) => x.match).join('\n');
  return [...new Set([...Object.values(laktaren(round, blad)).flatMap((x) => x.poddar), ...vem])].filter((o) => o.length > 3 && !har(lagen, o));
}

// Det som är fel i krönikan (tom lista = godkänd). u: kronikaUttryck(), kallor: kallorna(), tidigare: de senaste krönikorna.
export function kronikaFel(k, underlag, u = { fraser: [], krydda: null }, { kallor = [], tidigare = [], redan = [] } = {}) {
  if (!k || !k.rubrik || !k.stycken.length) return ['svaret saknar rubrik eller stycken'];
  const fel = [];
  const kalla = platt(underlag);
  const t = helt(k);
  const w = ord(k.stycken.join(' '));
  if (w < kc.ord[0] - 20 || w > kc.ord[1] + 20) fel.push(`krönikan är ${w} ord, den ska vara ${kc.ord[0]}–${kc.ord[1]}`);
  if (k.stycken.length < kc.stycken[0] || k.stycken.length > kc.stycken[1]) fel.push(`${k.stycken.length} stycken, det ska vara ${kc.stycken[0]}–${kc.stycken[1]}`);
  if (ord(k.rubrik) > kc.rubrikOrd + 1) fel.push(`rubriken är för lång, högst ${kc.rubrikOrd} ord`);
  const tips = t.match(TIPS_RE);
  if (tips) fel.push(`tipsspråk ("${tips[0]}")`);
  const tal = unknownNumbers([t], [kalla]);
  if (tal.length) fel.push(`talen ${tal.join(', ')} står inte i underlaget`);
  const egna = [...u.fraser, u.krydda || ''].join(' ');
  const kanda = new Set([...ALLMANNA, ...`${kalla} ${egna}`.split(/[^\p{L}]+/u)]);
  const kand = (o) => kanda.has(o) || kanda.has(o.replace(/s$/, ''));
  const okanda = [...namnI(t)].filter((o) => !kand(o) && !o.split('-').every(kand));
  if (okanda.length) fel.push(`namnen ${okanda.join(', ')} står inte i underlaget`);
  const nmn = kallor.filter((o) => har(t, o));
  if (nmn.length) fel.push(`nämn inte ${nmn.join(', ')}`);
  // (ett par ord inom citattecken är inget citat)
  for (const m of t.matchAll(/["“”«»]([^"“”«»]+)["“”«»]/g)) if (ord(m[1]) > 3 && !har(kalla, m[1]) && !har(egna, m[1])) fel.push(`citatet "${m[1]}" står inte i underlaget`);
  for (const [re, varfor] of FORBRUKAT) if (re.test(t)) fel.push(`${varfor} ("${t.match(re)[0]}")`);
  const andra = hc.kryddor.filter((x) => x !== u.krydda && har(t, x));
  if (andra.length) fel.push(`"${andra[0]}" är inte med den här veckan`);
  for (const [vad, lista] of [['exemplen', EXEMPEL], ['en tidigare krönika', tidigare.flatMap((x) => [x.rubrik, x.forsta, x.sista])], ['dina skrällar', redan]]) {
    const av = lista.filter(Boolean).map((x) => samma(t.replace(/\n+/g, ' '), x)).sort((a, b) => b.length - a.length)[0] || [];
    if (av.length > kc.exempelOrd) fel.push(`"${av.join(' ')}" är avskrivet ur ${vad}`);
  }
  return fel;
}

const kronikanAv = (content) => {
  try {
    const j = jsonOf(content);
    return { rubrik: str(j.rubrik), stycken: (Array.isArray(j.stycken) ? j.stycken : []).map(str).filter(Boolean) };
  } catch {
    return null;
  }
};

export const kronikaPrompt = (vinkel) => kc.systemPrompt
  .replace('{ordMin}', kc.ord[0]).replace('{ordMax}', kc.ord[1])
  .replace('{styckenMin}', kc.stycken[0]).replace('{styckenMax}', kc.stycken[1])
  .replace('{rubrikOrd}', kc.rubrikOrd).replace('{vinkel}', vinkel.text);

// Skriver omgångens krönika. blad: data/poddsidor.json, tidning: data/tidning.json, tidigare: de senaste krönikorna
// ([{rubrik, vinkel, forsta, sista}], den senaste först), redan: texterna han har på annat håll i omgången (skrällarna). → {ok: true, kronika: {av, rubrik, stycken, vinkel, version},
// minne: raden till nästa vecka, meta} eller {ok: false, error, meta}. Fel från Claude Code kastas.
export async function skrivKronika(round, blad, { tidning = null, tidigare = [], redan = [], vinkel = null, claude = claudeSvar } = {}) {
  const v = vinkel || kronikaVinkel(round.id, tidigare);
  const u = kronikaUttryck(round.id);
  const underlag = kronikaUnderlag(round, blad, tidning);
  const kallor = kallorna(round, blad, underlag);
  const meta = { seconds: 0, dollars: 0, forsok: 0, model: null, anmarkningar: [] };
  if (!underlag.length) return { ok: false, error: 'krönikan har inget underlag', meta };
  // Räknar tiden och kostnaden för alla anrop, också redaktörens.
  const fraga = async (opts) => {
    const r = await claude(opts);
    meta.seconds += r.seconds || 0;
    meta.dollars += r.dollars || 0;
    return r;
  };
  const uppdrag = [
    `Omgångens matcher och det som sägs om lagen (JSON):\n${JSON.stringify(underlag)}`,
    tidigare.length && `Dina senaste krönikor, så att du inte upprepar ämnet, tanken eller greppet:\n${tidigare.map((x) => `- ${x.rubrik}. Början: ${x.forsta} Slutet: ${x.sista}`).join('\n')}`,
    redan.length && `Det här har du redan sagt om omgången på annat håll, så ta något annat:\n${redan.map((x) => `- ${x.replace(/\s+/g, ' ')}`).join('\n')}`,
    `Dina uttryck: ${u.fraser.join(' · ')}.${u.krydda ? ` Din färdiga rad, ordagrant och bara om den passar: ${u.krydda}` : ''}`,
  ].filter(Boolean).join('\n\n');
  const opts = { system: kronikaPrompt(v), model: kc.model, effort: kc.effort, timeoutMs: kc.timeoutMs, tools: [] };
  let meddelande = uppdrag;
  let reserv = null;
  let fel = [];
  for (let n = 1; n <= kc.forsok; n++) {
    const r = await fraga({ ...opts, prompt: meddelande });
    if (r.refused) break;
    meta.forsok = n;
    meta.model = r.model || kc.model;
    const k = kronikanAv(r.content);
    fel = kronikaFel(k, underlag, u, { kallor, tidigare, redan });
    if (!fel.length) {
      reserv = k;
      if (n === kc.forsok) break;
      fel = await sprakfel([helt(k), `Underlaget:\n${platt(underlag)}`], { claude: fraga, system: kc.granskning });
      if (!fel.length) break;
    }
    meta.anmarkningar.push({ text: r.content, fel });
    meddelande = `${uppdrag}\n\nDin förra version:\n${r.content}\n\nRedaktören har läst den:\n- ${fel.join('\n- ')}\n\nRätta det som är fel. Är ett förslag sämre än det du kan hitta på själv, så hitta på något bättre, och låt det som redan är bra stå kvar. Svara med hela krönikan som samma JSON.`;
  }
  if (!reserv) return { ok: false, error: `krönikan gick inte igenom (${fel.slice(0, 4).join('; ') || 'inget svar'})`, meta };
  return {
    ok: true, meta,
    kronika: { av: 'Hasse Backe', ...reserv, vinkel: v.id, version: kc.promptVersion },
    minne: kronikaMinne({ ...reserv, vinkel: v.id }),
  };
}

// Det nästa veckas krönika får se av en krönika: rubriken, vinkeln och den första och den sista meningen.
export const kronikaMinne = (k) => ({ rubrik: k.rubrik, vinkel: k.vinkel || null, forsta: meningar(k.stycken[0])[0], sista: meningar(k.stycken[k.stycken.length - 1]).pop() });
