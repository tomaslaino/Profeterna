// Veckans Stryktips från Svenska Spel: de tretton matcherna i kupongens
// ordning, Svenska folket – hur stor del av raderna som har med 1, X och 2,
// som Svenska Spel räknar om medan raderna lämnas in och fryser vid
// spelstoppet – och oddsen och favoritskapet (chansen enligt oddsen). Sidan
// hämtar omgångens matcher härifrån (Välj matcher → Hämta Stryktipset) och
// visar siffrorna på gängets kupong (public/folket.js). Svenska Spels öppna gränssnitt svarar inte på anrop
// från andra sajter i webbläsaren, så tjänsten profeterna-kupong hämtar åt
// sidan (worker/kupong-proxy.mjs).
//
//   GET /stryktipset          omgången som är öppen för spel just nu
//   GET /stryktipset?nr=4976  en viss omgång – också efter spelstoppet,
//                             med Svenska folket som det stod då
//   GET /stryktipset?spel=europatipset[&nr=2625]   samma sak för Europatipset
//                             (sedan 2026-11-15 blir också det omgångens kupong,
//                             worker/samtal.mjs)
//   → 200 {ok, omgang: {spel, nr, vecka, stang, lage, folketTid, oddsTid,
//          matcher: [{nr, hemma, borta, avspark, liga, land (ligans: "ENG",
//          "SCO", "INT" …), folket, odds, fav,
//          startodds (alla [1, X, 2] | null), oddsSlag}]}}
//          omgang = null när ingen omgång är öppen (mellan spelstoppet och
//          nästa omgång)
//
// Svenska Spel tar bort oddsen och favoritskapet ur omgången efter spelstoppet
// (verifierat på omgång 4978: odds och favouriteOdds är null när den är
// färdigspelad, svenskaFolket och startOdds ligger kvar). Därför sparar tjänsten
// sista läget i KV medan omgången är öppen (sparaSista, körs av schemat i
// worker/kupong.toml), och oddsSlag säger vad som står i odds och fav:
//   nu     Svenska Spels odds just nu
//   sista  sista läget som tjänsten sparade före spelstoppet (oddsTid)
//   start  startoddsen, med favoritskapet räknat ur dem – inget är sparat
//   → 400 ogiltigt nr · 502 Svenska Spel svarar inte
//
// Svaret sparas en minut i tjänsten, så att Svenska Spel får högst ett anrop
// i minuten per omgång hur många som än tittar.
//
// Pågår ingen omgång blir den öppna Stryktipsomgången omgångens kupong av
// sig själv (worker/samtal.mjs, linkDraw här).

// Spelen hos Svenska Spel som kan bli omgångens kupong: tretton matcher, en
// rad för en krona. kort: slutet på omgångens id (2026-11-14-st4979).
export const SPEL = {
  stryktipset: { namn: 'Stryktipset', api: 'https://api.spela.svenskaspel.se/draw/1/stryktipset/draws', kort: 'st' },
  europatipset: { namn: 'Europatipset', api: 'https://api.spela.svenskaspel.se/draw/1/europatipset/draws', kort: 'et' },
};
// "europatipset", "Europatipset" eller ingenting (Stryktipset) → spelet, eller null.
export const spelAv = (s) => SPEL[String(s || 'stryktipset').toLowerCase()] || null;
const TTL_MS = 60000;
const memo = new Map(); // adress → {at, body}

const num = (s) => {
  const n = Number(String(s == null ? '' : s).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const iso = (s) => (s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null);
// {one, x, two} → [1, X, 2], eller null om något saknas
const tre = (o) => {
  const v = o ? [num(o.one), num(o.x), num(o.two)] : null;
  return v && v.every((x) => x != null) ? v : null;
};
// Favoritskapet ur oddsen: chansen utan spelbolagets marginal, i procent.
const favUr = (odds) => {
  const inv = odds.map((o) => 1 / o);
  const sum = inv.reduce((a, b) => a + b, 0);
  return inv.map((v) => Math.round((1000 * v) / sum) / 10);
};

// Svenska Spels omgång → det sidan behöver.
export function trimDraw(d, namn = 'Stryktipset') {
  if (!d || !Array.isArray(d.drawEvents)) return null;
  const week = /(\d{4})-(\d{1,2})\b/.exec(d.drawComment || '') || /\bv\.?\s*(\d{1,2})\b/i.exec(d.regCloseDescription || '');
  return {
    spel: namn,
    nr: d.drawNumber,
    vecka: week ? Number(week[week.length - 1]) : null,
    stang: iso(d.regCloseTime),
    lage: d.drawState || null,
    folketTid: iso(d.drawEvents.map((e) => e.svenskaFolket && e.svenskaFolket.date).filter(Boolean).sort().pop()),
    matcher: d.drawEvents
      .slice()
      .sort((a, b) => a.eventNumber - b.eventNumber)
      .map((e) => {
        const m = e.match || {};
        const team = (type) => ((m.participants || []).find((p) => p.type === type) || {}).name || null;
        const [home, away] = String(e.eventDescription || '').split(' - ');
        return {
          nr: e.eventNumber,
          hemma: team('home') || home || null,
          borta: team('away') || away || null,
          avspark: iso(m.matchStart),
          liga: (m.league && m.league.name) || null,
          land: (m.league && m.league.country && m.league.country.isoCode) || null,
          ...(e.cancelled ? { struken: true } : {}),
          folket: tre(e.svenskaFolket),
          odds: tre(e.odds),
          fav: tre(e.favouriteOdds),
          startodds: tre(e.startOdds),
        };
      }),
  };
}

// ---------- Svenska Spels lag → sajtens matcher ----------

// Samma regler som på sidan (public/folket.js): Svenska Spels korta namn
// ("QPR", "Wolves", "West Brom", "Bristol C") är början av sajtens, sedan
// smeknamnen översatts.
const ALIAS = [
  [/\bman\.?\s+(?:utd|u|united)\b/g, 'manchester united'],
  [/\bman\.?\s+city\b/g, 'manchester city'],
  [/\bsheff\.?\b/g, 'sheffield'],
  [/\butd\b/g, 'united'],
  [/\bwed\b/g, 'wednesday'],
  [/\bwolves\b/g, 'wolverhampton'],
  [/\bspurs\b/g, 'tottenham'],
  [/\bq\.?p\.?r\b/g, 'queens park rangers'],
  [/\bmk\s+dons\b/g, 'milton keynes dons'],
  [/\bnott'?m\.?\s+forest\b/g, 'nottingham forest'],
  [/\bboro\b/g, 'middlesbrough'],
  // Landslagen (sedan 2026-11-13): sajten skriver som Svenska Spel
  // (config/landslag.js), men samma land kan stå på flera sätt – och på
  // engelska. Gemener utan accenter, som namnet ser ut när reglerna körs.
  [/\bbosni(?:en|a)\b(?:[\s-]*(?:&|och|o\.|and|-|\/)?[\s-]*her[cz]egovina\b)?/g, 'bosnien hercegovina'],
  [/\b(?:n(?:ord|orra)?\.?[\s-]*irland|northern\s+ireland|n\.\s*ireland)\b/g, 'nordirland'],
  [/\brep(?:ubliken)?\.?\s*irland\b|\birlandska\s+rep[a-z]*\.?|\beire\b|\b(?:rep(?:ublic)?\.?\s+of\s+)?ireland\b/g, 'irland'],
  [/\btjeckiska\s+rep[a-z]*\.?|\bczech(?:ia|\s+republic)?\b/g, 'tjeckien'],
  [/\bvitryssland\b/g, 'belarus'],
  [/\b(?:n(?:ord|orra)?\.?[\s-]*)?makedonien\b|\b(?:north\s+)?macedonia\b/g, 'nordmakedonien'],
  [/\bturkiye\b|\bturkey\b/g, 'turkiet'],
  [/\bholland\b|\bnetherlands\b/g, 'nederlanderna'],
  [/\bfaroerna\b|\bfaroe\s+islands\b/g, 'faroarna'],
  [/\bsweden\b/g, 'sverige'],
  [/\bnorway\b/g, 'norge'],
  [/\bdenmark\b/g, 'danmark'],
  [/\bromania\b/g, 'rumanien'],
  [/\bpoland\b/g, 'polen'],
  [/\bukraine\b/g, 'ukraina'],
  [/\baustria\b/g, 'osterrike'],
  [/\bgeorgia\b/g, 'georgien'],
  [/\bhungary\b/g, 'ungern'],
];
const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const key = (s) => ALIAS.reduce((t, [re, to]) => t.replace(re, to), fold(s))
  .replace(/^(?:afc|fc)\s+/, '').replace(/[^a-z0-9]/g, '');
const same = (a, b) => {
  const x = key(a);
  const y = key(b);
  return x.length >= 3 && y.length >= 3 && (x.startsWith(y) || y.startsWith(x));
};

// Omgångens matcher (trimDraw) → sajtens [{id, home, away, kickoff}], i
// kupongens ordning: samma lag i samma ordning, närmast avsparken (inom ett
// och ett halvt dygn). m = null där matchen inte finns på sajten.
export function linkDraw(omgang, matches) {
  return omgang.matcher.map((x) => {
    const t = Date.parse(x.avspark);
    let best = null;
    for (const m of matches) {
      const d = Math.abs(Date.parse(m.kickoff) - t);
      if (!(d <= 36 * 3600000) || !same(x.hemma, m.home) || !same(x.borta, m.away)) continue;
      if (!best || d < best.d) best = { m, d };
    }
    return { ...x, m: best ? best.m : null };
  });
}

// ---------- oddsen efter spelstoppet ----------

const sistaKey = (nr, spel = SPEL.stryktipset) => `${spel.namn.toLowerCase()}:sista:${nr}`;

// Omgången med odds och favoritskap i varje match där det går (se ovan).
// sista: det som sparades i KV, eller null.
export function medOdds(omgang, sista = null) {
  if (!omgang) return omgang;
  const spar = new Map(((sista && sista.matcher) || []).map((x) => [x.nr, x]));
  const matcher = omgang.matcher.map((x) => {
    if (x.odds) return { ...x, fav: x.fav || favUr(x.odds), oddsSlag: 'nu' };
    const s = spar.get(x.nr);
    if (s && s.odds) return { ...x, odds: s.odds, fav: s.fav || favUr(s.odds), oddsSlag: 'sista' };
    if (x.startodds) return { ...x, odds: x.startodds, fav: favUr(x.startodds), oddsSlag: 'start' };
    return x;
  });
  return { ...omgang, matcher, ...(sista && sista.tid ? { oddsTid: sista.tid } : {}) };
}

// Sparar oddsen för den öppna omgången i KV, så att de finns kvar efter
// spelstoppet: var tionde minut de sista två timmarna (då schemat körs), annars
// en gång i timmen, så att KV inte får onödigt många skrivningar. Både
// Stryktipset och Europatipset (opts.spel: bara det ena).
// → det som sparades [{tid, nr, matcher}] (tomt om inget behövde sparas).
export async function sparaSista(store, opts = {}) {
  const now = opts.now || Date.now;
  const spelen = opts.spel ? [opts.spel] : Object.keys(SPEL);
  const sparat = [];
  for (const namn of spelen) {
    const sp = spelAv(namn);
    const om = (await getStryktipset(undefined, { ...opts, spel: namn })).body.omgang;
    const rader = om ? om.matcher.filter((x) => x.oddsSlag === 'nu') : [];
    if (!rader.length) continue;
    const t = now();
    const sparad = await store.get(sistaKey(om.nr, sp));
    const alder = sparad && sparad.tid ? t - Date.parse(sparad.tid) : Infinity;
    if (alder < (Date.parse(om.stang) - t <= 2 * 3600000 ? 9 * 60000 : 3600000)) continue;
    const ny = { tid: new Date(t).toISOString(), nr: om.nr, matcher: rader.map(({ nr, odds, fav }) => ({ nr, odds, fav })) };
    await store.put(sistaKey(om.nr, sp), ny);
    sparat.push(ny);
  }
  return sparat;
}

// De omgångar som är öppna för spel just nu, ett per spel (Stryktipset och
// Europatipset) – det som kan bli omgångens kupong (worker/samtal.mjs).
// Svarar inte Svenska Spel för det ena spelet kommer det andra ändå.
export async function oppnaOmgangar(opts = {}) {
  const svar = await Promise.all(Object.keys(SPEL).map((spel) => getStryktipset(undefined, { ...opts, spel })));
  return svar.map((r) => (r.status === 200 && r.body.omgang) || null).filter(Boolean);
}

// fetchImpl och now går att byta i provet. store: KV med sista läget för oddsen.
// spel: "stryktipset" (om inget anges) eller "europatipset".
export async function getStryktipset(nr, { fetchImpl = fetch, now = () => Date.now(), store = null, spel = null } = {}) {
  const sp = spelAv(spel);
  if (!sp) return { status: 400, body: { ok: false, error: 'Okänt spel.' } };
  if (nr != null && !/^\d{1,6}$/.test(String(nr))) return { status: 400, body: { ok: false, error: 'Ogiltigt nummer på omgången.' } };
  const url = nr != null ? `${sp.api}/${nr}` : sp.api;
  const hit = memo.get(url);
  if (hit && now() - hit.at < TTL_MS) return { status: 200, body: hit.body };
  let raw;
  try {
    const res = await fetchImpl(url, { headers: { Accept: 'application/json' }, cf: { cacheTtl: 60, cacheEverything: true } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    raw = await res.json();
  } catch (err) {
    console.error('[stryktipset]', err);
    // Hellre en minut gammalt än inget.
    if (hit) return { status: 200, body: hit.body };
    return { status: 502, body: { ok: false, error: 'Svenska Spel svarar inte just nu.' } };
  }
  // Den öppna omgången: den som stänger först, om flera är öppna.
  const draw = nr != null ? raw.draw
    : (raw.draws || []).slice().sort((a, b) => String(a.regCloseTime).localeCompare(String(b.regCloseTime)))[0];
  const om = trimDraw(draw, sp.namn);
  let sista = null;
  // (bara när oddsen saknas: en KV-läsning i minuten, efter spelstoppet)
  if (store && om && om.matcher.some((x) => !x.odds)) {
    try {
      sista = await store.get(sistaKey(om.nr, sp));
    } catch (err) {
      console.error('[stryktipset]', err);
    }
  }
  const body = { ok: true, omgang: medOdds(om, sista) };
  memo.set(url, { at: now(), body });
  return { status: 200, body };
}
