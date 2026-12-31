// Jympapasset i gymmet (rum-gym-musik.js): när det har spelats eurodance en stund ställer sig de tre på golvet och kör
// nittiotalsjympa, på fullt allvar. Tejder leder. Laino ligger ett halvt slag efter hela vägen, och Dogge går åt fel håll.
//
// Stegen är räknade i slag (PASSET): åtta i varje del, och varje del börjar och slutar med fötterna där de stod. Var i låten man är
// räknas ur musiken (rum-gym-takt.js), så foten är i golvet på slaget. Stänger man av musiken mitt i ett steg blir de stående
// i det, tittar på varandra och går därifrån.
//
// Det händer sällan (GLES), aldrig när någon har skuld att göra, och bara om alla tre orkar.
//
//   jympan(G) → { steg(), med(o1), gor(o1), pagar(), J }

import { mj, rull } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const slaget = (b, n = 1.4) => (0.5 + 0.5 * Math.cos(2 * Math.PI * b)) ** n;
const PI = Math.PI;

const GLES = [480, 900]; // sekunder mellan passen
// Var de står, hur mycket efter de är (slag), åt vilket håll de går (−1: fel), och hur stora rörelserna är
const PLATS = { dt: { x: 0, z: 92, sen: 0, hall: 1, stor: 1.06 }, dl: { x: -186, z: 0, sen: 0.5, hall: 1, stor: 0.92 }, dj: { x: 186, z: 0, sen: 0.06, hall: -1, stor: 0.86 } };
const STEG = 36; // så långt åt sidan (cm)
const PASSET = ['marsch', 'sidsteg', 'kna', 'stracka', 'gren', 'marsch', 'stracka', 'kna'];
const SLUT = 3.4; // slutställningen, slag

export function jympan(G) {
  const { V, folk, nu, sp, slump, MU, SM } = G;
  const J = { fas: null, klara: new Set(), framme: new Set(), b0: 0, t: 0, vid: 60, nasta: slump(0, 60), fran: null, stopp: null };
  const ledare = folk.find((x) => x.k === 'dt') || folk[0];

  // ---------- stegen ----------

  // En del vid slaget f (0–8), h: håll, stor. → { x (höften åt sidan), upp, fot: [[x, z, lyft, tå]], arm: [från, till, hur långt], lut, vrid }
  const kliv = (f, fr, lang = 0.86) => mj((f - fr) / lang); const luft = (f, fr, lang = 0.86) => Math.sin(PI * kl((f - fr) / lang));
  const DEL = {
    // marsch på stället: varannan fot, och armarna emot
    marsch(f, h) {
      const k = Math.floor(f); const j = (k + (h > 0 ? 0 : 1)) % 2; const u = Math.sin(PI * (f - k)); const c = Math.cos(PI * f) * (h > 0 ? 1 : -1);
      return { x: (j ? -1 : 1) * 2.4 * u, upp: 0, fot: [0, 1].map((i) => (i === j ? [0, 9 * u, 22 * u, 0.42 * u] : [0, 0, 0, 0])), arm: ['bojd', 'bojd', 0], sv: c, vrid: 0.05 * c, lut: 0.02 };
    },
    // åt sidan, ihop, tillbaka, ihop, och åt andra hållet. Ett klapp på varje ihop
    sidsteg(f, h) {
      const c = f % 4; const r = f < 4 ? h : -h; const forst = r > 0 ? 1 : 0; const a = kliv(c, 0.06) - kliv(c, 3.06); const b = kliv(c, 1.06) - kliv(c, 2.06); const l = [luft(c, 0.06) + luft(c, 3.06), luft(c, 1.06) + luft(c, 2.06)]; const klapp = slaget(c / 2, 2.6);
      const fot = []; fot[forst] = [r * STEG * a, 0, 5 * l[0], 0.2 * l[0]]; fot[1 - forst] = [r * STEG * b, 0, 5 * l[1], 0.2 * l[1]];
      return { x: r * STEG * (mj((c - 0.15) / 1.7) - mj((c - 2.15) / 1.7)), upp: 0, fot, arm: ['isar', 'klapp', klapp], lut: 0.05, vrid: 0, sida: -r * 0.03 * Math.sin(PI * c) };
    },
    // knäna upp, varannat, och händerna dras ner mot dem
    kna(f, h) {
      // (u går mjukt genom noll på slaget: annars rycker armarna till där de vänder)
      const k = Math.floor(f); const j = (k + (h > 0 ? 1 : 0)) % 2; const s1 = Math.sin(PI * (f - k)); const u = s1 * s1;
      return { x: (j ? -1 : 1) * 3.4 * s1, upp: 0.6 * u, fot: [0, 1].map((i) => (i === j ? [0, 15 * u, 34 * u, 0.3 * u] : [0, 0, 0, 0])), arm: ['uppe', 'nere', u], lut: 0.05 * u - 0.02, vrid: (j ? 1 : -1) * 0.07 * s1 };
    },
    // åt sidan med armen upp åt samma håll
    stracka(f, h) {
      const s = DEL.sidsteg(f, h); const c = f % 4; const r = f < 4 ? h : -h; const u = mj((c - 0.2) / 1.2) * (1 - mj((c - 2.2) / 1.2));
      return { ...s, arm: ['hoft', r > 0 ? 'hoger' : 'vanster', u], lut: 0.01, sida: -r * 0.09 * u, vrid: r * 0.06 * u };
    },
    // grenhopp: isär och ihop, och armarna upp och ner
    gren(f) {
      const e = 0.5 - 0.5 * Math.cos(PI * f); const u = Math.abs(Math.sin(PI * f)); const h = 6.5 * u;
      return { x: 0, upp: h, fot: [0, 1].map((i) => [sp(i) * 21 * e, 0, h, 0.3 * u]), arm: ['ute', 'uppe', e], lut: 0.02, vrid: 0, hopp: true };
    },
    // slutet: händerna i sidan och den ena foten ut
    slut(f, h) { const u = mj(f / 0.8); return { x: -h * 5 * u, upp: 0, fot: [0, 1].map((i) => (i === (h > 0 ? 1 : 0) ? [h * 26 * u, 9 * u, 4 * Math.sin(PI * kl(f / 0.8)), -0.3 * u] : [0, 0, 0, 0])), arm: ['hoft', 'hoft', 0], lut: -0.05 * u, vrid: h * 0.16 * u }; },
  };
  // Armarna, i bålens axlar: handleden, handens axlar och armbågens håll. sv: hur långt armen svänger
  function armen(o1, vad, i, sv) {
    const F = o1.F; const s = sp(i); const R = F.head.rx; const T = F.torso; const D = F.depth;
    switch (vad) {
      case 'bojd': { const c = sv * s; return { W: V(s * (F.w + 5), T * 0.42 + 8 * Math.max(0, c), D * 0.3 + 12 + 14 * c), y: V(0, 1, -0.3), z: V(0, -0.35, -1), pole: V(s * 0.5, -0.5, -1), hand: 'grepp' }; }
      case 'isar': return { W: V(s * (F.w * 0.6), T * 0.5, D + 14), y: V(-s * 0.1, 0.7, 0.7), z: V(s, 0.05, 0), pole: V(s, -0.7, -0.2), hand: 'vila' };
      case 'klapp': return { W: V(s * 5, T * 0.52, D + 21), y: V(-s * 0.1, 0.75, 0.65), z: V(s, 0.05, 0), pole: V(s, -0.7, -0.1), hand: 'vila' };
      case 'uppe': return { W: V(s * (R + 15), T + 42, 6), y: V(-s, 0, 0.1), z: V(0.05 * s, -1, 0), pole: V(s, -0.3, -0.2), hand: 'grepp' };
      case 'nere': return { W: V(s * F.w * 0.66, T * 0.24, D + 8), y: V(-s, 0.1, 0), z: V(0, 0.55, -0.8), pole: V(s, 0, -0.6), hand: 'grepp' };
      case 'ute': return { W: V(s * (F.w + 18), T * 0.3, 8), y: V(0, 0.1, 1), z: V(-s * 0.6, 0.8, 0), pole: V(s, 0.1, -0.5), hand: 'grepp' };
      default: { const upp = vad === (i ? 'hoger' : 'vanster'); return upp ? { W: V(s * (R + 24), T + 50, 10), y: V(-s, 0.2, 0), z: V(-0.25 * s, -1, -0.1), pole: V(s, -0.5, -0.1), hand: 'grepp' } : { W: V(s * (F.w + 3), 9, 7), y: V(-s * 0.75, -0.35, 0.55), z: V(s * 0.55, 0.3, 0.8), pole: V(s, 0.05, -0.75), hand: 'vila' }; }
    }
  }
  const mellan = (a, b, w) => ({ W: a.W.lerp(b.W, w), y: a.y.lerp(b.y, w), z: a.z.lerp(b.z, w), pole: a.pole.lerp(b.pole, w), hand: w > 0.5 ? b.hand : a.hand });
  // Hela ställningen vid slaget b (räknat från att passet började)
  function st(o1, b) {
    const F = o1.F; const P0 = PLATS[o1.k]; const sista = PASSET.length * 8; b = Math.max(0, b); const n = Math.min(PASSET.length, Math.floor(b / 8)); const f = b - n * 8; const del = (m) => (m >= PASSET.length ? 'slut' : PASSET[m]);
    // (mellan två delar går bålen och armarna över på ett halvt slag)
    const w = n > 0 ? mjuk(f / 0.6) : 1; const D = DEL[del(n)](Math.min(f, n >= PASSET.length ? 99 : 7.9999), P0.hall); const E0 = n > 0 && w < 1 ? DEL[del(n - 1)](7.9999, P0.hall) : null;
    if (E0) for (const k of ['lut', 'vrid', 'sida', 'x', 'upp']) D[k] = lerp(E0[k] || 0, D[k] || 0, w);
    const q = P0.stor; const s1 = slaget(b, 1.6); const a = G.andas(o1);
    const p = { hoft: [o1.hoft - 1.6 - (D.hopp ? 5 : 2.6) * s1 * q + D.upp * q, -1], hx: D.x * q, lut: D.lut + 0.012 * s1 + 0.1 * o1.flas * 0.5, vrid: D.vrid * q, sida: (D.sida || 0) * q, ax: 0.7 * a + 1.2 * s1, huvud: [0.035 * s1 - D.lut * 0.5, -0.5 * D.vrid, 0],
      fot: D.fot.map((x, i) => { const v = x[3] * q; const [fa, u] = rull(v); return [sp(i) * F.w * 0.42 + x[0] * q, x[1] * q + fa, sp(i) * 0.14, Math.max(0, x[2] * q) + (v > 0 ? u * 0.4 : u), v]; }), kna: [V(-0.35, 0.1, 1), V(0.35, 0.1, 1)] };
    p.armar = [0, 1].map((i) => {
      const x = (d) => { const m = mellan(armen(o1, d.arm[0], i, d.sv || 0), armen(o1, d.arm[1], i, d.sv || 0), d.arm[2]); return m; }; const m = E0 ? mellan(x(E0), x(D), w) : x(D);
      const led = m.hand === 'grepp' ? V(0, -F.arm * 0.3, 3.2 + F.arm * 1.2) : V(0, 0, 0); const h = m.W.sub(led.applyQuaternion(G.handQ(m.y, m.z)));
      return { hand: m.hand, l: 1, p: G.ur(p, h.x, h.y, h.z), y: m.y, z: m.z, pole: m.pole };
    });
    // (y och z är i bålens axlar, och bålen står nästan rakt)
    const P = G.varld(p, { x: P0.x, z: P0.z, vr: 0 }, F); G.paGolvet(o1, P); void sista; return P;
  }

  // ---------- passet ----------

  const avbryt = () => G.bryt(); // (skulden, stången eller sömnen)
  const redo = (x) => x.slut < 0.3 && x.flas < 0.75 && !x.vill && !x.bad && !x.klickt;
  function steg() {
    const t = nu(); if (J.fas === 'slut' && J.klara.size >= folk.length) { J.fas = null; J.klara.clear(); J.framme.clear(); J.nasta = t + slump(...GLES); }
    if (J.fas) { if (J.fas === 'samlas' && (t - J.t > 26 || avbryt() || MU.S.slag !== 'eurodance')) stang(); return; }
    if (MU.S.slag !== 'eurodance') { J.fran = null; return; }
    if (J.fran !== MU.S.fran) { J.fran = MU.S.fran; J.vid = slump(42, 95); J.tar = slump() < 0.7; }
    if (!J.tar || MU.sedan() < J.vid || t < J.nasta || !G.lugnt() || !folk.every(redo)) return;
    J.fas = 'samlas'; J.t = t; J.klara.clear(); J.framme.clear(); J.stopp = null;
  }
  function stang() { J.fas = 'slut'; J.stopp = J.stopp || 'avbrutet'; for (const x of folk) if (!J.framme.has(x)) J.klara.add(x); }
  const med = (o1) => Boolean(J.fas) && J.fas !== 'slut' && !J.klara.has(o1);

  function* gor(o1) {
    const P0 = PLATS[o1.k]; const S = { x: P0.x, z: P0.z }; const leder = o1 === ledare; const mitt = V(PLATS.dt.x, 90, PLATS.dt.z);
    const slutar = () => J.fas === 'slut' || J.fas == null || avbryt();
    try {
      G.slapp(o1); SM.av(o1); o1.brad = true; yield* G.ga(o1, [...G.vag(o1, leder ? 'm0' : o1.k === 'dl' ? 'k0' : 'v3'), [S.x, S.z]], 0); o1.brad = false; o1.var = 'runda'; J.framme.add(o1);
      o1.fs = [[-o1.F.w * 0.42, 0, -0.14], [o1.F.w * 0.42, 0, 0.14]];
      // väntar in de andra. Ledaren klappar igång det
      yield* G.hall(o1, () => { o1.blick = leder ? null : G.huvudet(ledare); return G.star(o1); }, () => J.framme.size === folk.length || slutar());
      if (slutar()) return;
      if (J.fas === 'samlas') { J.fas = 'pagar'; const b = MU.T.b; J.b0 = Math.ceil((b + 4) / 4) * 4; }
      o1.minNu = 'fokus'; const fas = () => MU.T.b - J.b0 - P0.sen;
      if (leder) { const kla = (x) => G.star(o1, G.APPLAD, 1 - slaget(MU.T.b, 1.8) * mjuk((x - 0.1) / 0.6)); yield* G.blanda(o1, () => kla(0), 0.4); yield* G.hall(o1, kla, () => fas() > -0.75 || slutar()); } else yield* G.hall(o1, () => { o1.blick = G.huvudet(ledare); return G.star(o1); }, () => fas() > -0.75 || slutar());
      if (slutar()) return;
      yield* G.blanda(o1, () => st(o1, Math.max(0, fas())), 0.42);
      const slut = PASSET.length * 8 + SLUT; let titt = 0; let ser = 0;
      while (!slutar() && MU.hors() && fas() < slut) {
        const b = fas(); o1.P = st(o1, b); o1.flas = Math.min(0.6, o1.flas + G.dt() * 0.03);
        // (de andra sneglar på ledaren, och Dogge undrar varför alla går åt fel håll)
        if (!leder && nu() > titt) { ser = 1 - ser; titt = nu() + (ser ? slump(0.9, 1.8) : slump(1.4, 3.4)); } o1.blick = leder || !ser ? null : mitt; o1.minNu = o1.k === 'dj' && ser ? 'bas' : 'fokus'; yield;
      }
      if (!slutar() && !MU.hors()) {
        // Tyst mitt i ett steg: står kvar i det, vinglar, och sedan ser de på varandra
        J.stopp = 'tyst'; const b = Math.min(slut, fas()); const t0 = nu(); const lang = 0.9 + 0.35 * folk.indexOf(o1); o1.minNu = 'bas';
        yield* G.hall(o1, () => { const P = st(o1, b); const v = Math.sin((nu() - t0) * 7) * 0.8 * mjuk((nu() - t0) * 2); P.h.x += v; for (const a of P.a) a.p.x += v; return P; }, (s) => s > lang || slutar());
        yield* G.blanda(o1, () => G.star(o1), 0.7); const l = folk.filter((x) => x !== o1); const x = l[Math.floor(slump(0, 1.999))]; o1.valV = x; o1.valT = nu() + 2;
        yield* G.hall(o1, () => { o1.blick = nu() - t0 < lang + 2 ? G.huvudet(x) : G.MOT_EN; return G.star(o1); }, (s) => s > 2.6 || slutar()); if (leder) SM.borja(o1, 'oskyldig'); yield* G.hall(o1, () => G.star(o1), (s) => s > 1.2 || slutar());
        return;
      }
      if (!slutar()) {
        // klart: ner med armarna, en blick på varandra och en nick
        o1.minNu = 'bas'; yield* G.blanda(o1, () => G.star(o1), 0.75); const x = leder ? folk.filter((y) => y !== o1)[Math.floor(slump(0, 1.999))] : ledare; o1.minNu = 'skratt'; o1.blick = G.huvudet(x); SM.vill(o1, 'nick', slump(0.2, 0.8));
        yield* G.hall(o1, () => { o1.blick = G.huvudet(x); return G.star(o1); }, (s) => s > 1.8 + 0.7 * folk.indexOf(o1) || slutar());
      }
    } finally {
      if (o1.P && o1.lag == null && J.framme.has(o1)) o1.fs = o1.fs || null;
      o1.brad = false; o1.blick = null; o1.minNu = 'bas'; J.klara.add(o1); if (J.fas && J.fas !== 'slut') J.fas = 'slut';
    }
    if (!avbryt()) yield* G.bort(o1);
  }

  return { steg, med, gor, pagar: () => Boolean(J.fas) && J.fas !== 'slut', J, st, PASSET, PLATS };
}
