'use strict';

// ---------- Olympen ----------
//
// Fliken Olympen (#olympen, först Kampen – filerna heter kampen): gängets
// inbördes kamp om tipsen, säsongen igenom.
// Samma tips och poäng som Omgångens tippare överst (tippare.js, tippoang.js):
// så stor del av svenska folket som resultatet slog ut, minus vad tecknen
// kostade – plus är bättre än modellen, minus sämre.
//
// Omgångarna är de avslutade ur data/tippare.json (src/tippare.js, med
// matcherna och allas tecken) och – medan den pågår – omgången ur
// GET …/samtal, preliminärt och rättad som kupongen (ställningen efter 90
// minuter, aktuell ställning, Dölj resultat). En avslutad omgång med en match
// som Dölj resultat döljer räknas bort, som på förstasidan.
//
// Sidan: omgångens tippare eller förra omgångens kröning (tippare.js,
// #tippare), ställningen som en prispall, betyget (betyg.js), kurvan omgång för
// omgång, inbördes möten (vem som fick mest poäng i omgångarna som båda
// tippade), spelkassan (10 kr per match på sitt tips till modellens odds),
// höjdpunkterna, var och ens sätt att tippa och omgångarna – med gängets
// kupong ur varje omgång – och sist Grupparbetena: de färdigspelade
// kupongerna (historik.js, #olympen/kuponger/<id>).
//
// Läses efter tippare.js och använder dess data och hjälpare (TP, tpLoad,
// tpLoadSeason, tpScore, tpRoundHidden, tpPts, tpTone, tpAwards, tpLiveName,
// tpRoundHead), kupong.js (KP, teamsOf, dateRange, kpNum, whenMatches,
// loadCoupons), kronan.js (KRONAN_KROPPAR), betyg.js (Betyg) och historik.js
// (Historik) när de finns.

const KAMP_BILD = { DL: 'profeterna/laino.jpg', DT: 'profeterna/teijder.jpg', DJ: 'profeterna/johansson.jpg', HB: 'profeterna/hasse.jpg' };
// En färg per tippare i kurvan och vid porträtten, i gängets ordning – samma
// som på kupongen (.sm-p0–2 i samtal.css): blått, grönt och lila. Hasse Backe,
// som kommer efter gänget, blir guld som hans tips i baren. Den mörkare tonen
// är för papperet (betyg.js).
const KAMP_FARG = ['#b3cffb', '#97e0bd', '#d6bcf7', '#f0d699', '#f2b8a0'];
const KAMP_DJUP = ['#4d8ff0', '#3db37c', '#a069e6', '#c9973f', '#c8643a'];

// ---------- omgångarna ----------

// Gänget i tjänstens ordning, den som bara finns i en gammal omgång och sist Hasse
// Backe, som också är med innan han har tippat.
function kampGang(rounds) {
  const list = (((KP.data && KP.data.samtal && KP.data.samtal.gang) || [])).map((g) => ({ id: g.id, name: g.namn || g.id, bild: g.bild }));
  for (const r of rounds) {
    for (const p of r.people || []) if (!list.some((g) => g.id === p.id)) list.push({ id: p.id, name: p.name || p.id });
  }
  // Utan tjänsten och utan omgångar: gänget från kröningens bilder (kronan.js).
  if (!list.length && typeof KRONAN_KROPPAR !== 'undefined') {
    for (const [id, k] of Object.entries(KRONAN_KROPPAR)) list.push({ id, name: k.namn || id });
  }
  if (!list.some((g) => g.id === Tippoang.HASSE.id)) list.push({ id: Tippoang.HASSE.id, name: Tippoang.HASSE.namn });
  return list.map(({ bild, ...g }, i) => ({ ...g, color: KAMP_FARG[i % KAMP_FARG.length], deep: KAMP_DJUP[i % KAMP_DJUP.length], img: bild || KAMP_BILD[g.id] || null }));
}

// Omgången som pågår, i samma form som de avslutade – eller null.
function kampLive(frozen, now) {
  const round = TP.round;
  if (!round || !round.visas || !round.tips || !Array.isArray(round.matcher) || !round.matcher.length || !state.all) return null;
  if (frozen.some((r) => r.id === round.id)) return null;
  const s = tpScore(round, now);
  if (!s.played || !s.ranked.length) return null;
  const kicks = s.status.map((r) => r.kick).filter(Boolean);
  const matches = round.matcher.map((x, i) => {
    const st = s.status[i];
    if (st.state === 'off' || st.state === 'missing') return null;
    const model = st.m && (st.m.j && st.m.j.p ? st.m.j.p : st.m.f ? st.m.f.p : null);
    const tips = {};
    for (const p of s.people) {
      const t = s.tecken[p.id];
      const sign = Tippoang.sign(t && t[x.id]);
      if (sign) tips[p.id] = sign;
    }
    const res = st.state === 'final' && st.res != null ? Tippoang.SIGNS[st.res] : null;
    const folk = tpFolket(x.id);
    return { id: x.id, match: teamsOf(st), ...(res ? { res } : {}), ...(model ? { model } : {}), ...(folk ? { folk } : {}), tips };
  }).filter(Boolean);
  // Leder och Sist blir orakel och Ikaros först när omgången är klar.
  const people = s.people.map(({ rows, award, ...p }) => (s.done && award ? { ...p, award } : p));
  return {
    id: round.id,
    ...(tpLiveName() ? { name: tpLiveName() } : {}),
    from: new Date(Math.min(...kicks)).toISOString(),
    to: new Date(Math.max(...kicks)).toISOString(),
    live: true,
    done: s.done,
    n: s.played,
    total: s.n,
    hidden: s.hidden,
    people,
    model: { n: s.model.n, ok: s.model.ok, pts: s.model.pts },
    matches,
  };
}

// Omgångarna i tidsordning, den som pågår sist. Var och en har people
// [{id, name, none?, n, ok, pts, award?}], model {n, ok, pts} och matches
// [{id, match, res?, model?, folk?, tips}] – res bara när matchen är avgjord.
function kampRounds(now = Date.now()) {
  const all = (TP.season && TP.season.rounds) || [];
  const hidden = all.filter(tpRoundHidden);
  const list = all.filter((r) => !hidden.includes(r))
    .map((r) => ({ ...r, done: true, matches: (r.matches || []).filter((m) => !m.off) }))
    .sort((a, b) => String(a.from).localeCompare(String(b.from)));
  const live = kampLive(all, now);
  if (live) list.push(live);
  return { list, hidden, live };
}
