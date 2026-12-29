// Vågen: tecknen inför en match, vart och ett med laget det talar för och hur tydligt det är.
// (2026-12-28, Tomas: utvärderingen "faller lite platt och det blir lite enkelt", och den ska "självklart innehålla fler
// parametrar än de exempel som gavs när den skapades".)
//
// Samma regler för alla matcher, träffar som missar: koden räknar ut dem ur det som var känt före avspark, så inget är
// valt i efterhand. Varje tecken: { id, till: 'home' | 'away' | 'X' (vem det talar för), z: hur tydligt, text: det som är
// uträknat }. z är i standardavvikelser där det går (hur långt från det vanliga, med hänsyn till hur få matcherna är) och
// annars en fast vikt för en händelse. Under C.syns är det inget tecken, från C.tydligt är det tydligt.
//
// Läses av tecken.mjs. Orden som står på sajten finns i config/utvardering.js (slag).

import uc from '../../config/utvardering.js';

const C = uc.tecken;
const N = C.vanligt;
const DAG = 86400000;
const med1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
const hel = (x) => String(Math.round(x));
const pct = (x) => `${Math.round(x * 100)} procent`;
const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} och ${l.at(-1)}`);
const summa = (l, f) => l.reduce((s, x) => s + (f(x) || 0), 0);
const snitt = (l, f) => (l.length ? summa(l, f) / l.length : 0);
export const poangI = (m) => (m.vi.mal > m.de.mal ? 3 : m.vi.mal === m.de.mal ? 1 : 0);
const ppg = (ms) => snitt(ms, poangI);
const dagen = (iso) => Date.parse(iso.slice(0, 10)) / DAG;
const tre = (upp) => (/^\d/.test(upp || '') ? /^[35]/.test(upp) : null);
const BACK = /^(G|CD|CB|LB|RB|LWB|RWB|CD-L|CD-R|LCB|RCB|SW)$/;
const antal = (n, en, flera) => `${n} ${n === 1 ? en : flera}`;
const facit = (ms) => {
  const n = (p) => ms.filter((m) => poangI(m) === p).length;
  return `${antal(n(3), 'vinst', 'vinster')}, ${n(1)} kryss och ${antal(n(0), 'förlust', 'förluster')}`;
};

// Fågelvägen i kilometer.
export function avstand(a, b) {
  if (!a || !b) return null;
  const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// Tabellen ur ligans spelade matcher: lagets id → { plats, poang, n, ppg, malskillnad }.
export function tabellen(matcher) {
  const t = new Map();
  const lagg = (id, g, e) => { const x = t.get(id) || { id, n: 0, poang: 0, gjort: 0, slappt: 0 }; x.n += 1; x.poang += g > e ? 3 : g === e ? 1 : 0; x.gjort += g; x.slappt += e; t.set(id, x); };
  for (const m of matcher) { lagg(m.h, m.hm, m.bm); lagg(m.b, m.bm, m.hm); }
  [...t.values()].sort((a, b) => b.poang - a.poang || (b.gjort - b.slappt) - (a.gjort - a.slappt) || b.gjort - a.gjort).forEach((x, i) => { x.plats = i + 1; x.ppg = x.poang / x.n; });
  return t;
}

// Skillnaden i poäng per match mellan matcherna där ja(m) stämmer och de andra, i standardavvikelser. justerat: så mycket
// skiljer det sig i vanliga fall. null när det är för få i någon av högarna.
function delat(ms, ja, { minst = 4, justerat = 0 } = {}) {
  const a = ms.filter((m) => ja(m) === true);
  const b = ms.filter((m) => ja(m) === false);
  if (a.length < minst || b.length < minst) return null;
  // (få matcher dämpas: tre av tre säger mindre än det ser ut som)
  const fa = Math.min(a.length, b.length);
  return { a, b, z: ((ppg(a) - ppg(b) - justerat) / (N.poang.sd * Math.sqrt(1 / a.length + 1 / b.length))) * Math.sqrt(fa / (fa + 2)) };
}
const jamfort = (d, namn, hur, annars) => `${namn} har tagit ${med1(ppg(d.a))} poäng per match ${hur} (${facit(d.a)}) och ${med1(ppg(d.b))} ${annars} (${d.b.length} matcher).`;

// lag: { home, away }, vart och ett { namn, id, ms: matcherna äldst först med vi, de, hemma, d, liga, plats, vader, stats, xg: de senaste
// ligamatcherna med chanserna, spelare, tranare, elva: startelvan i matchen (eller null) }.
// ctx: { avspark, liga, tabell, plats, vader, domare, moten, nasta: { home, away }, p: modellens chans, marknad, folk }.
export function vagen(lag, ctx) {
  const ut = [];
  const andra = { home: 'away', away: 'home' };
  // z > 0: talar för sida, z < 0: talar för motståndaren.
  const lagg = (id, sida, z, text) => {
    if (z == null || !Number.isFinite(z) || Math.abs(z) < C.syns) return;
    ut.push({ id, om: sida, till: z > 0 ? sida : andra[sida], z: Math.round(Math.min(Math.abs(z), 4) * 10) / 10, text });
  };

  for (const sida of ['home', 'away']) {
    const T = lag[sida];
    const M = lag[andra[sida]];
    const { ms, namn } = T;
    if (ms.length < 6) continue;
    const nu = dagen(ctx.avspark);
    const sist = ms.at(-1);
    const vila = nu - dagen(sist.d);
    const vilat = new Map(ms.map((m, i) => [m, i ? dagen(m.d) - dagen(ms[i - 1].d) : 99]));
    const inom = (n) => ms.filter((m) => nu - dagen(m.d) <= n);
    const start = new Map();
    for (const m of ms) for (const s of m.vi.elva) { const x = start.get(s.id) || { ...s, n: 0 }; x.n += 1; start.set(s.id, x); }
    const elva = T.elva && T.elva.length === 11 ? T.elva : null;
    // (målen räknas ur matcherna före avspark; ur sajtens fil kommer bara hur det har gått med och utan spelaren)
    const sp = new Map();
    const spelare = (id, namnet) => { if (!sp.has(id)) sp.set(id, { id, name: namnet, g: 0, a: 0 }); return sp.get(id); };
    for (const m of ms) { for (const s of [...m.vi.elva, ...m.vi.bank]) spelare(s.id, s.namn); for (const id of m.vi.skyttar) spelare(id, '').g += 1; for (const id of m.vi.passare) spelare(id, '').a += 1; }
    for (const p of T.spelare || []) if (p.mu && sp.has(String(p.id))) sp.get(String(p.id)).mu = p.mu;
    const malen = summa(ms, (m) => m.vi.mal);

    // ---------- benen och tiden ----------
    const kort = vila <= C.kortVila;
    const v = delat(ms, (m) => (vilat.get(m) === 99 ? null : (vilat.get(m) <= C.kortVila) === kort), { minst: 3 });
    if (v) lagg('trotthet', sida, v.z, `${jamfort(v, namn, kort ? `med högst ${C.kortVila} dagars vila` : `efter minst ${C.kortVila + 1} dagars vila`, kort ? 'annars' : 'efter kortare')} Nu har laget vilat ${vila} dagar.`);
    const mvila = M.ms.length ? nu - dagen(M.ms.at(-1).d) : vila;
    if (vila <= 4 && mvila - vila >= 2) lagg('trotthet', sida, -0.6 * (mvila - vila), `${namn} hade vilat ${vila} dagar och ${M.namn} ${mvila}.`);
    const min = {};
    for (const m of inom(21)) for (const [id, x] of Object.entries(m.vi.min)) min[id] = (min[id] || 0) + x;
    const kravda = Object.entries(min).filter(([id, x]) => start.has(id) && (!elva || elva.some((s) => s.id === id)) && inom(21).length >= 5 && x >= 90 * inom(21).length * 0.95).map(([id]) => start.get(id).namn);
    if (kravda.length >= 4) lagg('slitna', sida, -(kravda.length - 2) / 2, `${namn} hade spelat ${inom(21).length} matcher på tre veckor, och ${kravda.length} spelare hade gått nästan varje minut (${lista(kravda)}).`);

    // ---------- resan, planen och vädret ----------
    if (sida === 'away' && ctx.plats) {
      const hem = (ms.findLast((m) => m.hemma && m.plats) || {}).plats;
      const km = avstand(hem, ctx.plats);
      const lang = (m) => (m.hemma || !m.plats ? null : avstand(hem, m.plats) >= C.langResa);
      if (km != null && km >= C.langResa) {
        const d = delat(ms, lang, { minst: 3 });
        if (d) lagg('resan', sida, d.z, `${jamfort(d, namn, `på bortaplan minst ${C.langResa} kilometer hemifrån`, 'på närmare bortaplaner')} Hit var det ${hel(km / 10) * 10} kilometer.`);
      }
      if (km != null && km <= C.granne) ut.push({ id: 'grannar', om: 'X', till: 'X', z: 1, text: `Grannmöte: det är ${km < 5 ? 'mindre än fem' : hel(km)} kilometer mellan planerna.` });
    }
    const p = delat(ms, (m) => m.hemma === (sida === 'home'), { justerat: sida === 'home' ? N.hemma : -N.hemma });
    if (p) lagg('planen', sida, p.z, `${jamfort(p, namn, sida === 'home' ? 'hemma' : 'borta', sida === 'home' ? 'borta' : 'hemma')} Skillnaden brukar vara ${med1(N.hemma)} till hemmalagets fördel.`);
    if (ctx.vader) {
      for (const [ja, vad, annars, sag] of [
        [(w) => w.by >= C.blast, 'i hård vind', 'i lugnare väder', `Det blåste ${ctx.vader.by} kilometer i timmen i byarna.`],
        [(w) => w.regn >= C.regn, 'i regn', 'när det var torrt', `Det regnade under matchen.`],
      ]) {
        if (!ja(ctx.vader)) continue;
        const d = delat(ms, (m) => (m.vader ? ja(m.vader) : null), { minst: 3 });
        if (d) lagg('vadret', sida, d.z, `${jamfort(d, namn, vad, annars)} ${sag}`);
      }
    }

    // ---------- tränaren och elvan ----------
    if (T.tranare) {
      const sedan = Math.round(nu - dagen(T.tranare.sedan));
      if (sedan >= 0 && sedan <= C.nyTranare) {
        const med = ms.filter((m) => m.d.slice(0, 10) >= T.tranare.sedan);
        const fore = ms.filter((m) => !med.includes(m)).slice(-8);
        const vem = T.tranare.namn ? `${T.tranare.namn}${T.tranare.tillfallig ? ' (tillfällig)' : ''} tog över ${namn} ${sedan} dagar före matchen` : `${namn} hade ingen ordinarie tränare sedan ${sedan} dagar`;
        // (första matcherna: laget är ett annat än det siffrorna beskriver, och före bytet gick det för det mesta dåligt)
        const z = med.length >= 2 && fore.length >= 3 ? Math.sign(ppg(med) - ppg(fore) || 1) * Math.max(1, Math.abs(ppg(med) - ppg(fore)) / (N.poang.sd * Math.sqrt(1 / med.length + 1 / fore.length))) : 1.2;
        lagg('tranare', sida, z, `${vem}. ${med.length ? `Sedan dess ${facit(med)}, och ${facit(fore)} i de ${fore.length} matcherna före.` : `Det var den första matchen efter bytet, och de ${fore.length} senaste hade gett ${facit(fore)}.`}`);
      }
    }
    const bortaSist = (id) => { let n = 0; for (const m of [...ms].reverse()) { if (m.vi.min[id]) break; n += 1; } return n; };
    // Så mycket betyder spelaren: starterna, målen och målpassningarna, och hur det har gått för laget med och utan honom.
    const vikt = (id) => {
      const s = start.get(id);
      const x = sp.get(id) || {};
      const mu = x.mu && x.mu.m && x.mu.u && x.mu.m[0] >= 8 && x.mu.u[0] >= 6 ? ((x.mu.m[1] * 3 + x.mu.m[2]) / x.mu.m[0] - (x.mu.u[1] * 3 + x.mu.u[2]) / x.mu.u[0]) : 0;
      return 0.35 * (s.n / ms.length) + 2.2 * (((x.g || 0) + 0.7 * (x.a || 0)) / Math.max(malen, 12)) + (s.pos === 'G' ? 0.35 : 0) + Math.max(-0.2, Math.min(0.5, 0.45 * mu));
    };
    const om = (id) => {
      const s = start.get(id);
      const x = sp.get(id) || {};
      const d = [`startat ${s.n} av ${ms.length}`, ...(x.g >= 3 ? [`${x.g} mål`] : []), ...(x.a >= 3 ? [`${x.a} målpassningar`] : [])];
      return `${s.namn}${s.pos === 'G' ? ', målvakt' : ''} (${d.join(', ')})`;
    };
    const ordinarie = [...start.values()].filter((s) => s.n >= Math.max(4, ms.length * C.ordinarie)).map((s) => s.id);
    const ute = ordinarie.filter((id) => (elva ? !elva.some((s) => s.id === id) : bortaSist(id) >= 1)).sort((a, b) => vikt(b) - vikt(a));
    const tungt = (summa(ute, vikt) - N.ute.snitt) / N.ute.sd;
    if (tungt < 0 && ute.length <= 2) lagg('borta', sida, -tungt, `${namn} hade ${ute.length ? `alla ordinarie med från start utom ${lista(ute.map((id) => start.get(id).namn))}` : 'alla ordinarie med från start'}.`);
    else if (tungt > 0) lagg('borta', sida, -tungt, `${namn} ${elva ? 'startade utan' : 'saknade senast'} ${lista(ute.slice(0, 4).map(om))}${ute.length > 4 ? ` och ${ute.length - 4} till` : ''}.`);
    // (tillbaka: borta minst tre matcher, och i elvan nu eller i den senaste)
    const saknad = (id) => { const l = [...ms].reverse(); let i = elva ? 0 : l.findIndex((m) => !m.vi.min[id]); if (i < 0 || (!elva && i > 1)) return 0; let n = 0; while (i + n < l.length && !l[i + n].vi.min[id]) n += 1; return i + n < l.length ? n : 0; };
    const ater = [...start.values()].filter((s) => s.n >= 4 && (!elva || elva.some((x) => x.id === s.id)) && saknad(s.id) >= 3).map((s) => s.id).sort((a, b) => vikt(b) - vikt(a));
    if (ater.length) lagg('tillbaka', sida, summa(ater, vikt) * 2.2, `${lista(ater.slice(0, 3).map((id) => `${om(id)} var tillbaka i ${namn} efter ${saknad(id)} matcher`))}.`);
    if (elva) {
      const nya = elva.filter((s) => !sist.vi.elva.some((x) => x.id === s.id));
      const debut = nya.filter((s) => !start.has(s.id));
      if (nya.length >= 4) lagg('elvan', sida, -(nya.length - N.byten.snitt) / N.byten.sd - 0.4 * debut.length, `${namn} bytte ${nya.length} spelare i startelvan${debut.length ? `, och ${lista(debut.map((s) => s.namn))} startade för första gången den här säsongen` : ''}.`);
      // (samma elva i match efter match)
      else if (nya.length === 0) lagg('elvan', sida, 0.9, `${namn} startade med samma elva som i förra matchen.`);
      const linje = (e) => e.filter((s) => BACK.test(s.pos)).map((s) => s.id).sort().join();
      const ihop = ms.filter((m) => linje(m.vi.elva) === linje(elva)).length;
      const olika = new Set(ms.slice(-6).map((m) => linje(m.vi.elva))).size;
      if (ihop === 0 && olika >= 4) lagg('backlinjen', sida, -(olika - 2) / 2, `Backlinjen i ${namn} hade aldrig startat ihop, och laget hade haft ${olika} olika i de sex senaste matcherna.`);
      else if (ihop >= 5) lagg('backlinjen', sida, ihop / 5, `Backlinjen i ${namn} hade startat ihop i ${ihop} matcher.`);
    }
    const topp = [...sp.values()].filter((x) => x.g >= 4).sort((a, b) => b.g - a.g)[0];
    if (topp && (!elva || elva.some((s) => s.id === String(topp.id)))) {
      const gjort = ms.filter((m) => m.vi.min[String(topp.id)]);
      const sista = (f) => { let n = 0; for (const m of [...gjort].reverse()) { if (!f(m)) break; n += 1; } return n; };
      const ja = sista((m) => m.vi.skyttar.includes(String(topp.id)));
      const nej = sista((m) => !m.vi.skyttar.includes(String(topp.id)));
      if (ja >= 2) lagg('malskytten', sida, ja / 2, `${topp.name} i ${namn} hade gjort mål i ${ja} matcher i rad.`);
      else if (nej >= 6) lagg('malskytten', sida, -nej / 6, `${topp.name}, som hade gjort flest mål i ${namn}, hade inte gjort något på ${nej} matcher.`);
    }
    const mv = ms.filter((m) => m.vi.st).slice(-8);
    const skott = summa(mv, (m) => m.vi.st.radd + m.de.mal);
    if (mv.length >= 6 && skott >= 15) {
      const r = summa(mv, (m) => m.vi.st.radd) / skott;
      lagg('malvakten', sida, (r - N.raddning) / Math.sqrt((N.raddning * (1 - N.raddning)) / skott), `Målvakten i ${namn} hade räddat ${pct(r)} av skotten på mål i de ${mv.length} senaste matcherna. Det vanliga är ${pct(N.raddning)}.`);
    }

    // ---------- formen, turen och motståndet hittills ----------
    const sex = ms.slice(-6);
    if (ms.length >= 12) { const d = delat(ms, (m) => sex.includes(m)); if (d) lagg('form', sida, d.z, `${namn} hade tagit ${med1(ppg(sex))} poäng per match i de sex senaste (${facit(sex)}) och ${med1(ppg(d.b))} före det.`); }
    const svit = (f) => { let n = 0; for (const m of [...ms].reverse()) { if (!f(m)) break; n += 1; } return n; };
    const obesegrad = svit((m) => poangI(m) > 0);
    const vinstlos = svit((m) => poangI(m) < 3);
    const mallos = svit((m) => m.vi.mal === 0);
    if (mallos >= 2) lagg('sviten', sida, -mallos / 1.6, `${namn} hade inte gjort mål på ${mallos} matcher.`);
    else if (obesegrad >= 6) lagg('sviten', sida, obesegrad / 5, `${namn} hade inte förlorat på ${obesegrad} matcher.`);
    else if (vinstlos >= 6) lagg('sviten', sida, -vinstlos / 5, `${namn} hade inte vunnit på ${vinstlos} matcher.`);
    const xg = (T.xg || []).filter((m) => m.xg && m.date < ctx.avspark.slice(0, 10));
    const S = T.stats;
    if (S && S.xgDiff && S.xgDiff.n >= 8) {
      const tur = S.xgDiff.for - S.xgDiff.against;
      lagg('tur', sida, -tur / Math.sqrt(S.xgDiff.n * (S.xgFor + S.xgAgainst)), `${namn} hade gjort ${hel(Math.abs(S.xgDiff.for))} mål ${S.xgDiff.for >= 0 ? 'fler' : 'färre'} och släppt in ${hel(Math.abs(S.xgDiff.against))} ${S.xgDiff.against >= 0 ? 'fler' : 'färre'} än chanserna var värda under säsongen.`);
      if (xg.length >= 5) {
        const s6 = snitt(xg.slice(0, 6), (m) => m.xg[0] - m.xg[1]);
        const hela = S.xgFor - S.xgAgainst;
        lagg('spelet', sida, (s6 - hela) / (N.xg / Math.sqrt(Math.min(6, xg.length))), `${namn} hade skapat chanser värda ${med1(Math.abs(s6))} mål ${s6 >= 0 ? 'mer' : 'mindre'} än motståndarna per match i de ${Math.min(6, xg.length)} senaste, mot ${med1(Math.abs(hela))} ${hela >= 0 ? 'mer' : 'mindre'} under hela säsongen.`);
      }
    }
    const lm = ctx.tabell && ctx.tabell.size >= 18 ? ms.filter((m) => m.liga === ctx.liga && ctx.tabell.has(m.de.id)) : [];
    const nivaer = ctx.tabell ? [...ctx.tabell.values()].map((x) => x.ppg) : [];
    if (lm.length >= 10) {
      const mitt = snitt(nivaer, (x) => x);
      const sd = Math.sqrt(snitt(nivaer, (x) => (x - mitt) ** 2));
      const fem = lm.slice(-5);
      const mot = snitt(fem, (m) => ctx.tabell.get(m.de.id).ppg);
      const z = (mot - mitt) / (sd / Math.sqrt(5));
      if (Math.abs(z) >= 1) lagg('spelschemat', sida, z, `De fem senaste ligamotståndarna till ${namn} hade tagit ${med1(mot)} poäng per match, mot ${med1(mitt)} för ett vanligt lag i serien. Laget tog ${summa(fem, poangI)} poäng på de matcherna.`);
      const halva = ctx.tabell.size / 2;
      const ovre = ctx.tabell.get(M.id) && ctx.tabell.get(M.id).plats <= halva;
      if (ctx.tabell.get(M.id)) {
        const d = delat(lm, (m) => (ctx.tabell.get(m.de.id).plats <= halva) === ovre, { justerat: ovre ? -N.halvor : N.halvor });
        if (d) lagg('nivan', sida, d.z, jamfort(d, namn, ovre ? 'mot lag på övre halvan' : 'mot lag på nedre halvan', ovre ? 'mot dem på nedre' : 'mot dem på övre'));
      }
    }

    // ---------- så spelar lagen mot varandra ----------
    const mupp = M.upp || M.ms.at(-1)?.vi.upp;
    if (tre(mupp) != null) {
      const d = delat(ms, (m) => (tre(m.de.upp) == null ? null : tre(m.de.upp) === tre(mupp)));
      if (d) lagg('uppstallning', sida, d.z, jamfort(d, namn, tre(mupp) ? 'mot lag med tre mittbackar' : 'mot lag med fyrbackslinje', tre(mupp) ? 'mot lag med fyrbackslinje' : 'mot lag med tre mittbackar'));
    }
    const boll = (x) => { const l = x.ms.filter((m) => m.vi.st); return l.length >= 8 ? snitt(l, (m) => m.vi.st.boll) : null; };
    if (boll(T) != null && boll(M) != null) {
      const vantad = (boll(T) + 100 - boll(M)) / 2;
      if (vantad >= 53 || vantad <= 47) {
        const mycket = vantad >= 53;
        const d = delat(ms, (m) => (!m.vi.st ? null : m.vi.st.boll >= 53 ? mycket : m.vi.st.boll <= 47 ? !mycket : null));
        if (d) lagg('bollen', sida, d.z, `${jamfort(d, namn, mycket ? 'när laget har haft mest boll' : 'när motståndaren har haft mest boll', mycket ? 'när motståndaren har haft den' : 'när laget har haft den självt')} ${mycket ? `Mot ${M.namn} var det väntat att laget skulle ha bollen.` : `${M.namn} brukar ha bollen mer.`}`);
      }
    }
    const med = (x) => x.ms.filter((m) => m.vi.avslut.length + m.de.avslut.length >= 8).slice(-C.senaste);
    const [tm, mm] = [med(T), med(M)];
    if (tm.length >= 6 && mm.length >= 6) {
      const gor = (f) => snitt(tm, (m) => m.vi.avslut.filter(f).length);
      const slapper = (f) => snitt(mm, (m) => m.de.avslut.filter(f).length);
      // Båda ska peka åt samma håll: laget gör mycket av det som motståndaren släpper till, eller lite av det den stoppar.
      const mot = (id, k, f, vad, f2 = f, plats = '') => {
        const [a, b] = [(gor(f) - N[k].snitt) / N[k].gor, (slapper(f2) - N[k].snitt) / N[k].slapper];
        if (a * b <= 0 || Math.min(Math.abs(a), Math.abs(b)) < 0.35) return null;
        return { id, z: (a + b) / 2, text: `${namn} hade ${med1(gor(f))} avslut per match ${vad} och ${M.namn} släppte till ${med1(slapper(f2))}${plats} (vanligt ${med1(N[k].snitt)}).` };
      };
      const par = [
        mot('inlagg', 'inlagg', (a) => a.i, 'på inlägg'), mot('fasta', 'fast', (a) => a.f, 'efter hörnor och frisparkar'), mot('luften', 'nick', (a) => a.n, 'på nick'), mot('kontring', 'kontring', (a) => a.k, 'på kontring'),
        mot('kanten', 'kant', (a) => a.v, 'från sin vänsterkant', (a) => a.v, ' längs sin högerkant'), mot('kanten', 'kant', (a) => a.h, 'från sin högerkant', (a) => a.h, ' längs sin vänsterkant'),
      ].filter(Boolean);
      const kanter = par.filter((x) => x.id === 'kanten').sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
      for (const x of [...par.filter((y) => y.id !== 'kanten'), ...kanter.slice(0, 1)]) lagg(x.id, sida, x.z, x.text);
      const avs = tm.flatMap((m) => m.vi.avslut);
      const nara = avs.filter((a) => a.b).length / Math.max(1, avs.length);
      lagg('lagena', sida, (nara - N.nara.snitt) / N.nara.sd, `${pct(nara)} av avsluten i ${namn} hade kommit inifrån straffområdet, mot ${pct(N.nara.snitt)} för ett vanligt lag.`);
    }

    // ---------- när målen kommer ----------
    const forst = (m) => { const [a, b] = [Math.min(...m.vi.malmin, 999), Math.min(...m.de.malmin, 999)]; return a === b ? null : a < b; };
    const under = ms.filter((m) => forst(m) === false);
    const over = ms.filter((m) => forst(m) === true);
    if (under.length + over.length >= 10) {
      const z1 = (over.length / (over.length + under.length) - 0.5) / (0.5 / Math.sqrt(over.length + under.length));
      const z2 = under.length >= 5 ? (ppg(under) - N.underlage) / (0.95 / Math.sqrt(under.length)) : 0;
      if (Math.abs(z1) >= Math.abs(z2)) lagg('forst', sida, z1, `${namn} hade gjort matchens första mål i ${over.length} av ${over.length + under.length} matcher.`);
      else lagg('forst', sida, z2, `${namn} hade släppt in första målet i ${under.length} matcher och fått ${facit(under)} av dem, ${med1(ppg(under))} poäng per match mot ${med1(N.underlage)} för ett vanligt lag.`);
    }
    const mal = (f) => [summa(ms, (m) => m.vi.malmin.filter(f).length), summa(ms, (m) => m.de.malmin.filter(f).length)];
    const [g75, s75] = mal((x) => x > 75);
    if (g75 + s75 >= 6) lagg('slutet', sida, (g75 - s75) / Math.sqrt(g75 + s75), `${namn} hade gjort ${g75} och släppt in ${s75} mål den sista kvarten.`);
    const [g2, s2] = mal((x) => x > 45);
    const [g1, s1] = mal((x) => x <= 45);
    if (g1 + s1 + g2 + s2 >= 20) { const z = ((g2 - s2) - (g1 - s1)) / Math.sqrt(g1 + s1 + g2 + s2); if (Math.abs(z) >= 1) lagg('halvlekarna', sida, z * 0.6, `${namn} hade ${g1}–${s1} i mål i första halvlek och ${g2}–${s2} i andra.`); }
    const inne = ms.map((m) => m.vi.skyttar.filter((id) => !m.vi.elva.some((s) => s.id === id)).length);
    if (ms.length >= 10) lagg('bank', sida, (snitt(inne, (x) => x) - N.bank.snitt) / N.bank.sd, `Inhopparna i ${namn} hade gjort ${summa(inne, (x) => x)} mål på ${ms.length} matcher. Ett vanligt lag får ${hel(N.bank.snitt * ms.length)}.`);

    // ---------- korten och straffarna ----------
    const kort2 = snitt(ms, (m) => m.vi.gula.length + 2 * m.vi.rott.length);
    const roda = summa(ms, (m) => m.vi.rott.length);
    lagg('korten', sida, -Math.max((kort2 - N.kort.snitt) / N.kort.sd, (roda - 0.075 * ms.length) / Math.sqrt(0.075 * ms.length + 0.5)) || null, `${namn} hade fått ${summa(ms, (m) => m.vi.gula.length)} gula och ${roda} röda kort på ${ms.length} matcher.`);
    const [sf, sm] = [summa(ms, (m) => m.vi.straff), summa(ms, (m) => m.de.straff)];
    if (sf + sm >= 5) lagg('straffarna', sida, (sf - sm) / Math.sqrt(sf + sm), `${namn} hade fått ${sf} straffar och motståndarna ${sm}.`);

    // ---------- det som står på spel ----------
    const nara = (id) => {
      const t = ctx.tabell && ctx.tabell.get(id);
      if (!t || !ctx.streck || t.n < 15) return null;
      const rader = [...ctx.tabell.values()].sort((x, y) => x.plats - y.plats);
      return ctx.streck.map((s) => { const inne = t.plats <= s.plats; const o = rader[inne ? s.plats : s.plats - 1]; return { t, s, inne, d: o ? Math.abs(t.poang - o.poang) : 99 }; }).filter((x) => x.d <= 3).sort((x, y) => x.d - y.d)[0] || null;
    };
    const jag = nara(T.id);
    if (jag && !nara(M.id)) lagg('laget', sida, 1, `${namn} låg ${jag.t.plats}:a och ${jag.d ? `${antal(jag.d, 'poäng', 'poäng')} ${jag.inne ? 'före' : 'från'}` : jag.inne ? 'precis före' : 'lika många poäng som laget på'} ${jag.s.namn}. ${M.namn} hade inget streck inom tre poäng.`);
    const n = ctx.nasta && ctx.nasta[sida];
    const nm = ctx.nasta && ctx.nasta[andra[sida]];
    if (n && n.days <= 3 && nm && nm.days - n.days >= 2) lagg('nasta', sida, -0.9, `${namn} skulle spela igen redan efter ${n.days} dagar, mot ${n.opponent}.`);
  }

  // ---------- matchen ----------
  const alla = ['home', 'away'].map((s) => lag[s].ms);
  if (alla.every((l) => l.length >= 10)) {
    const k = (l) => l.filter((m) => poangI(m) === 1).length;
    const n = alla[0].length + alla[1].length;
    const z = ((k(alla[0]) + k(alla[1])) / n - N.kryss) / Math.sqrt((N.kryss * (1 - N.kryss)) / n);
    if (z >= C.syns) ut.push({ id: 'kryssen', om: 'X', till: 'X', z: Math.round(z * 10) / 10, text: `${lag.home.namn} hade spelat oavgjort i ${k(alla[0])} av ${alla[0].length} matcher och ${lag.away.namn} i ${k(alla[1])} av ${alla[1].length}.` });
  }
  if (ctx.moten && ctx.moten.length >= 4) {
    const p = snitt(ctx.moten, (m) => (m.vi > m.de ? 3 : m.vi === m.de ? 1 : 0));
    const q = snitt(ctx.moten, (m) => (m.vi < m.de ? 3 : m.vi === m.de ? 1 : 0));
    lagg('motena', 'home', (p - q) / (2 * N.poang.sd / Math.sqrt(ctx.moten.length)), `${lag.home.namn} hade vunnit ${ctx.moten.filter((m) => m.vi > m.de).length} och ${lag.away.namn} ${ctx.moten.filter((m) => m.vi < m.de).length} av de ${ctx.moten.length} mötena de senaste fem åren.`);
  }
  const D = ctx.domare;
  if (D && !D.unknown && D.stats && D.avg && D.stats.n >= 40) {
    lagg('domaren', 'home', (D.stats.home - D.avg.home) / Math.sqrt((D.avg.home * (1 - D.avg.home)) / D.stats.n), `Hemmalaget hade vunnit ${pct(D.stats.home)} av matcherna som ${D.name} hade dömt (${D.stats.n} stycken), mot ${pct(D.avg.home)} i vanliga fall.`);
  }
  if (ctx.p && ctx.marknad) {
    const d = ctx.marknad[0] - ctx.p[0] - (ctx.marknad[2] - ctx.p[2]);
    lagg('oddsen', 'home', d / 0.07, `Oddsen gav ${lag.home.namn} ${pct(ctx.marknad[0])} och ${lag.away.namn} ${pct(ctx.marknad[2])}, prognosen ${pct(ctx.p[0])} och ${pct(ctx.p[2])}.`);
  }
  if (ctx.p && ctx.folk) {
    for (const [sida, i] of [['home', 0], ['away', 2]]) {
      const d = ctx.folk[i] / 100 - ctx.p[i];
      if (d >= 0.1) lagg('folket', sida, -d / 0.09, `Svenska folket trodde mer på ${lag[sida].namn} än prognosen: ${hel(ctx.folk[i])} procent mot ${hel(ctx.p[i] * 100)}.`);
    }
  }
  // Samma sak åt samma håll två gånger räknas en gång, den tydligaste.
  const basta = new Map();
  for (const x of ut.sort((a, b) => b.z - a.z)) { const k = `${x.id}:${x.om}`; if (!basta.has(k)) basta.set(k, x); }
  return [...basta.values()];
}
