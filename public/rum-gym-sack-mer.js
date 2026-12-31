// Resten av det man kan göra vid boxningssäcken (rum-gym-sack.js): fler slag och sparkar, det däremellan, hur hen börjar och
// slutar, och hur rundan är upplagd. Ingen runda är den andra lik: varje gång lottas ett upplägg (UPP), en uppvärmning
// (BORJAN), ett avslut (SLUT), vilken fot som är främst, takten, och vad hen har fastnat för just i dag (favoriter).
//
//   mer(I) → { runda(o1, gor, bryt), slutar(o1), TUNGA, SIKTAR, … }, och lägger sina saker i I.SAKER och I.LAGE
//
// En ny sak: en generator i NYA (den slutar i garden, med lugn), en rad i VAL för den som ska göra den, och i TUNGA om det
// kostar kraft eller SIKTAR om hen först ska vänta in säcken. Alla är lika allvarliga som i rum-gym-sack.js.

// Hur gärna var och en gör vad.
const VAL = {
  dl: { kombo: 3, kropp: 1.6, upper: 1, over: 1.6, axel: 1.5, skalle: 0.7, veva: 1.1, narkamp: 1, puttar: 0.6, raknar: 0.5, mater: 0.8, pekar: 0.8, kollar: 0.6, putsar: 0.6, bita: 0.6, skakar: 0.5, pustar: 0.4, ryggen: 0.6, cirklar: 0.6, byter: 0.5, seger: 0.4, fangar: 0.5, bakhand: 0.4, kna: 0.4 },
  dt: { kombo: 3, rullar: 1.8, finter: 1.8, luft: 1.4, cirklar: 2, snurrar: 0.9, upper: 1.2, kropp: 1, skakar: 1, veva: 0.9, byter: 1, ryggen: 0.7, kna: 0.8, bakhand: 0.7, mater: 0.6, pekar: 0.5, seger: 0.8, bita: 0.5, puttar: 0.5, kollar: 0.4, raknar: 0.3, putsar: 0.4, fangar: 0.4, skalle: 0.3, axel: 0.3 },
  dj: { kombo: 2.4, bakspark: 2, bakhand: 1.5, kna: 1.8, cirklar: 1.2, luft: 1.3, ryggen: 0.9, mater: 0.9, finter: 0.9, byter: 0.9, kollar: 0.7, over: 0.6, upper: 0.7, pekar: 0.7, putsar: 0.5, skakar: 0.4, fangar: 0.6, snurrar: 0.5, narkamp: 0.6, seger: 0.4, bita: 0.4 },
};
// Slagserierna. j, k, b, U: jabb, krok, krok mot kroppen och uppercut med den främre handen. r, K, B, u, o: rak, krok, krok mot
// kroppen, uppercut och över garden med den bakre. s: svingen. L, F, H: låg spark, frontspark, hög spark.
const SERIER = {
  dl: ['jr', 'jrk', 'jo', 'bk', 'kr', 'rkr', 'jBk', 'uk', 'bBs', 'kK', 'jrs', 'Uo'],
  dt: ['jj', 'jjr', 'jrk', 'jrj', 'jUr', 'jrjr', 'kj', 'jbk', 'jju', 'jrL', 'jjjr', 'Uk'],
  dj: ['jrL', 'jrH', 'jF', 'jkL', 'LL', 'jrF', 'krL', 'rk', 'jLH', 'jrk'],
};
// Uppläggen, och hur ofta.
const UPPLAGG = {
  dl: { fritt: 3, ronder: 1.6, smallen: 2, serien: 1.4, nara: 1.4, grunden: 0.8, runtom: 0.4 },
  dt: { fritt: 3, ronder: 1.4, luftigt: 1.6, serien: 1.4, runtom: 2, grunden: 1, smallen: 0.7, nara: 0.5 },
  dj: { fritt: 3, benen: 2, luftigt: 1.4, serien: 1.2, runtom: 1, smallen: 1, nara: 0.8, grunden: 0.8, ronder: 0.8 },
};
const BORJAN = {
  dl: { ihop: 2, bita: 1, skakar: 1, pekar: 1, mater: 1, kollar: 0.7, puttar: 0.7, genast: 1.2, rak: 0.7 },
  dt: { shuffle: 2, duckar: 1.4, luft: 1.4, skakar: 1.3, cirklar: 1, rullar: 0.8, ihop: 0.7, finter: 0.7, genast: 0.7 },
  dj: { bugar: 2.4, kata: 2, luft: 1, kollar: 0.7, mater: 0.8, pekar: 0.5, bita: 0.6, genast: 0.6, ryggen: 0.4 },
};
const SLUT = {
  dl: { nick: 2, klapp: 1.6, pekar: 1, sista: 1.3, putsar: 0.9, seger: 0.7, kram: 0.9 },
  dt: { nick: 1.4, seger: 1.4, sista: 1.4, klapp: 1, kram: 0.8, putsar: 0.6, pekar: 0.7 },
  dj: { bugar: 3, nick: 0.8, sista: 1, putsar: 0.7, klapp: 0.7, pekar: 0.6, kram: 0.5 },
};

export function mer(I) {
  const { V, M, C, nu, dt, slump, sp, kl, lerp, mjuk, R, LG, SLAG, LAGE, SAKER, folk, MOT_EN, huvudet, smack, under, bild, sla, sparka, garde, byt, lugn, noll, sida, ytan, mot, stot, traffen, fram, bak, inom, beundrar, oberord, aj, bugar, tackar, snurra, vantar } = I;
  const PI = Math.PI;
  const lott = (o, inte = []) => { const l = Object.entries(o).filter(([n]) => !inte.includes(n)); let r = slump(0, l.reduce((s, x) => s + x[1], 0)); for (const [n, w] of l) { r -= w; if (r <= 0) return n; } return l[0][0]; };
  const enAv = (l) => l[Math.min(l.length - 1, Math.floor(slump(0, l.length)))];
  const nick = function* nick(o1, n = 1, hur = 0.2) { const X = o1.bx; for (let i = 0; i < n; i++) { X.add.nick = hur; yield* under(o1, 0.2); X.add.nick = 0; yield* under(o1, 0.22); } };

  // ---------- armarna ----------
  // I bålens axlar som i LAGE; rum: i rummets.

  Object.assign(LAGE, {
    // båda i vädret
    seger: (o1, i, s, T) => { const u = Math.max(0, Math.sin(T * 7.4)); return { p: V(s * (o1.F.w + 34 - 4 * u), o1.F.torso + 58 + 12 * u, 8), y: V(s * 0.12, 1, 0.1), z: V(s * 0.5, 0, -0.9), pole: V(s, -0.4, 0.1) }; },
    // veven: armen runt, runt vid sidan, fortare och fortare
    veva: (o1, i, s, T) => { const w = 2 * PI * (0.9 * T + 0.55 * T * T) + 0.6; const y = Math.cos(w); const z = Math.sin(w); return { p: V(s * (o1.F.w + 36), o1.F.torso - 14 + 56 * y, 4 + 50 * z), y: V(s * 0.25, y, z), z: V(s, 0, 0), pole: V(s, -0.3, -0.4) }; },
    // hängande, och skakar loss dem
    los: (o1, i, s, T) => { const u = Math.sin(T * 21 + i * 1.7); return { p: V(s * (o1.F.w + 15 + 2.5 * u), o1.F.torso * 0.2 + 1.5 * Math.sin(T * 17 + i), 9 + 3 * Math.sin(T * 19)), y: V(s * (0.12 + 0.16 * u), -1, 0.2), z: V(s, 0.1, 0.2), pole: V(s, 0.1, -0.7) }; },
    // drar åt handsken med tänderna: den främre upp till munnen
    bita: (o1, i, s, T) => { const { F } = o1; const u = Math.max(0, Math.sin(T * 9)); return i === fram(o1.bx) ? { p: V(s * (15 + 3 * u), F.torso + F.neck + 22, F.depth + 42), y: V(-s, 0.1, 0.3), z: V(0, 0.4, 1), pole: V(s, -0.6, 0.2) } : { p: V(s * 24, F.torso - 30, F.depth + 26), y: V(-s * 0.4, 0.5, 0.75), z: V(s * 0.5, 0.5, 0.7), pole: V(s * 0.6, -1, -0.1) }; },
    // håller upp handsken och vrider på den
    kolla: (o1, i, s, T) => { const { F } = o1; const w = 0.9 * Math.sin(T * 2.6); return i === fram(o1.bx) ? { p: V(s * 8, F.torso - 16, F.depth + 48), y: V(-s * 0.25, 1, 0.25), z: V(Math.sin(w) * s, 0, Math.cos(w)), pole: V(s, -0.9, 0) } : { p: V(s * (F.w + 9), F.torso * 0.24, F.depth * 0.8), y: V(-s * 0.4, -0.7, 0.5), z: V(s * 0.6, 0.2, 0.7), pole: V(s, 0.1, -0.6) }; },
    // pekar på säcken: dig glömmer jag inte
    pekar: (o1, i, s, T) => { const { F } = o1; const u = Math.sin(T * 8); return i === fram(o1.bx) ? { p: V(s * 17, F.torso - 10 + 2.5 * u, F.depth + 54 + 3 * u), y: V(-s * 0.1, 0.12 + 0.12 * u, 1), z: V(s * 0.2, 1, -0.1), pole: V(s * 0.8, -0.8, 0) } : { p: V(s * (F.w + 13), F.torso * 0.24, F.depth * 0.75), y: V(-s * 0.5, -0.75, 0.45), z: V(s * 0.6, 0.2, 0.7), pole: V(s, 0.1, -0.6) }; },
    // räknar som en domare: den bakre armen upp och ner i takt
    raknar: (o1, i, s, T) => { const { F } = o1; const u = mjuk(0.5 + 0.9 * Math.cos((2 * PI * T) / 0.72)); return i === bak(o1.bx) ? { p: V(s * lerp(20, F.w + 26, u), lerp(F.torso * 0.5, F.torso + 34, u), lerp(F.depth + 50, 26, u)), y: V(-s * 0.1, lerp(-0.35, 1, u), lerp(1, 0.25, u)), z: V(s * 0.3, lerp(1, -0.2, u), lerp(0.35, 1, u)), pole: V(s, -0.5, -0.2) } : { p: V(s * (F.w * 0.7), F.torso * 0.32, F.depth + 18), y: V(-s * 0.5, -0.5, 0.7), z: V(s * 0.6, 0.4, 0.6), pole: V(s, -0.2, -0.6) }; },
    // händerna på knäna (i rummets axlar)
    knan(o1, i, s) { const { P, F } = o1; const X = o1.bx; const H = V(s * F.w * 0.4, 0, 0).applyQuaternion(P.qb).add(P.h); const K = I.v.ik(H, P.f[i].p.clone(), o1.th, o1.sh, P.kn[i].clone().normalize()); return { rum: true, p: K.add(sida(X.S.vr, s * 3, 27, 1)), y: sida(X.S.vr, -s * 0.12, -1, 0.3), z: sida(X.S.vr, s * 0.3, 0.3, 1), pole: sida(X.S.vr, s, 0.2, -0.5) }; },
    // torkar av säcken, där det tog
    putsar(o1, i, s, T) { const X = o1.bx; if (i !== fram(X)) return LAGE.stolt(o1, i, s); const w = T * 8.5; const q = ytan(X.S, o1.P.h.y + o1.F.torso * 0.86 + 8 * Math.sin(w), s * 0.22 + 0.2 * Math.cos(w)); return { rum: true, p: q.p.clone().addScaledVector(q.n, 12.5).add(V(0, -17, 0)), y: V(-s * 0.2, 1, 0).addScaledVector(q.n, -0.25), z: q.n.clone(), pole: sida(X.S.vr, s, -0.9, 0) }; },
    // klappar den på axeln
    klapp(o1, i, s, T) { const X = o1.bx; if (i !== fram(X)) return LAGE.haller(o1, i, s); const q = ytan(X.S, o1.P.h.y + o1.F.torso * 1.05, s * 0.7); return { rum: true, p: q.p.clone().addScaledVector(q.n, 12.5 + 17 * Math.abs(Math.sin(T * 6.2))).add(V(0, -14, 0)), y: V(0, 1, 0).addScaledVector(q.n, -0.5), z: q.n.clone(), pole: sida(X.S.vr, s, -0.8, 0) }; },
    // armen rak ut åt sidan, för handryggsslaget
    ut: (o1, i, s) => ({ p: V(s * (o1.F.w + 60), o1.F.torso - 12, 10), y: V(s, 0.05, 0.12), z: V(0, 0.1, -1), pole: V(s * 0.2, -1, -0.3) }),
  });

  // ---------- det de gör ----------

  // Ett varv (del av ett: fr till till) runt på den främre foten. gor(u) varje bild.
  function* snurr(o1, hall, tid, fr = 0, till = 1, gor = null) {
    const X = o1.bx; X.studsM = 0; if (!X.snurr) { while (X.steg || X.flykt) { bild(o1); yield; } X.snurr = {}; } X.wV = 22;
    yield* under(o1, tid, (u) => { X.vand = hall * 2 * PI * lerp(fr, till, mjuk(u)); if (gor) gor(u); });
    if (till < 1) return;
    yield* under(o1, 0.13); X.S.vr -= 2 * PI * hall; for (const x of X.fot) { while (x.vr - X.S.vr > PI) x.vr -= 2 * PI; while (x.vr - X.S.vr < -PI) x.vr += 2 * PI; } X.vand = 0; X.snurr = null; X.wV = null; X.studsM = 1;
  }
  // Hur långt in i säcken huvudet är (cm). Det är bredare än axlarna, så det är det som tar i först.
  const inne = (o1) => { const h = huvudet(o1); const m = I.axeln(h.y); return R + o1.F.head.rz - Math.hypot(h.x - m.x, h.z - m.z); };
  // Rör sig till ett avstånd (från säckens mitt), och väntar tills hen är där.
  function* intill(o1, D, max = 0.7) { const X = o1.bx; X.Dn = D; let s = 0; while (Math.abs(Math.hypot(X.S.x - M.x, X.S.z - M.z) - D) > 9 && s < max) { s += dt(); bild(o1); yield; } }
  // Båda handskarna i säcken, så att den hänger still. (slapp: släpper igen)
  function* tag(o1, D = 104, hur = 1) { const X = o1.bx; X.studsM = 0; X.med = false; X.Dn = D; yield* under(o1, 0.2); byt(o1, null, 'haller', 0.34); yield* under(o1, 0.36, (u) => { X.haller = hur * mjuk(u * 1.4 - 0.4); }); X.haller = hur; }
  function* slapp(o1, tid = 0.35) { const X = o1.bx; X.haller = 0; byt(o1, null, 'gard', 0.36); X.Dn = null; X.wS = null; yield* under(o1, tid); X.med = true; X.studsM = 1; }

  // Ett knä, medan hen håller i säcken
  function* ettKna(o1, j, hart = 1) {
    const X = o1.bx; const s = sp(j); while (X.steg || X.flykt) { bild(o1); yield; } const K = X.spark = { j, typ: 'kna', u: 0, y: 0, djup: 0, nar: 9 };
    X.w = 13; X.add = { hz: -8, hx: -s * 9, lut: 0.1, ner: 1 }; o1.minNu = 'bit'; yield* under(o1, 0.17, (u) => { K.u = u; });
    X.w = 20; X.add = { hz: o1.k === 'dt' ? 15 : 24, hx: -s * 8, lut: -0.2, ner: o1.k === 'dt' ? -2 : -5, hl: s * 0.16, hv: -s * 0.2, nick: 0.12 }; o1.minNu = 'vral'; yield* under(o1, 0.14, (u) => { K.u = 1 + u ** 1.5; });
    if (K.nar < 1.5) { stot(K.m, K.n.clone().multiplyScalar(-1).add(V(0, 0.25, 0)).normalize(), 46 * hart); traffen(K.m, K.n, 6); smack(0.42 * hart); } o1.flas = Math.min(1, o1.flas + 0.05);
    yield* under(o1, 0.05); X.w = 11; X.add = { hz: 2, ner: 2 }; o1.minNu = 'bit'; yield* under(o1, 0.15, (u) => { K.u = 2 - mjuk(u); }); const p0 = I.platsen(o1, j); Object.assign(X.fot[j], { ...p0, y: 0 }); yield* under(o1, 0.18, (u) => { K.u = 1 - u; const q = I.platsen(o1, j); Object.assign(X.fot[j], { x: q.x, z: q.z, vr: q.vr }); }); X.spark = null; X.add = {};
  }

  // Ett slag eller en spark ur SERIER
  function* tecken(o1, c, q = {}) {
    const X = o1.bx; const f = fram(X); const b = bak(X);
    switch (c) {
      case 'j': return yield* sla(o1, f, 'jab', q); case 'r': return yield* sla(o1, b, 'rak', q);
      case 'k': return yield* sla(o1, f, 'krok', q); case 'K': return yield* sla(o1, b, 'krok', q);
      case 'b': return yield* sla(o1, f, 'krok', { ...q, ner: 11 }); case 'B': return yield* sla(o1, b, 'krok', { ...q, ner: 11 });
      case 'U': return yield* sla(o1, f, 'upper', q); case 'u': return yield* sla(o1, b, 'upper', q);
      case 'o': return yield* sla(o1, b, 'over', q); case 's': return yield* sla(o1, b, 'sving', q);
      default: yield* sparka(o1, { L: 'lag', F: 'front', H: 'hog' }[c]); return true;
    }
  }
  function* serie(o1, s, q = {}) { let tog = true; for (const c of s) { if (o1.bx.traff) return false; tog = yield* tecken(o1, c, q); if (!tog) return false; } return tog; }

  const NYA = {
    *kombo(o1) { const tog = yield* serie(o1, enAv(SERIER[o1.k]), { fort: slump(0.78, 1) }); if (tog && !o1.bx.traff) { const u = slump(); if (u < 0.16) yield* beundrar(o1); else if (u < 0.3) yield* nick(o1); } },
    // mot kroppen, och ibland upp mot huvudet med samma hand
    *kropp(o1) { const i = slump() < 0.6 ? fram(o1.bx) : bak(o1.bx); const n = slump() < 0.4 ? 2 : 1; for (let k = 0; k < n && !o1.bx.traff; k++) yield* sla(o1, k ? 1 - i : i, 'krok', { ner: 11 }); if (!o1.bx.traff && slump() < 0.5) yield* sla(o1, i, 'krok'); },
    *upper(o1) { const X = o1.bx; const i = slump() < 0.6 ? bak(X) : fram(X); const tog = yield* sla(o1, i, 'upper'); if (tog && !X.traff && slump() < 0.4) yield* sla(o1, 1 - i, 'upper'); else if (tog && !X.traff && slump() < 0.25) yield* beundrar(o1); },
    *over(o1) { const tog = yield* sla(o1, bak(o1.bx), 'over'); if (tog && !o1.bx.traff && slump() < 0.25) yield* aj(o1, bak(o1.bx)); },
    // ett varv, och handryggen i säcken på vägen
    *bakhand(o1) {
      const X = o1.bx; const i = bak(X); const hall = sp(i); X.w = 12; X.add = { vrid: -hall * 0.3, ner: 5 }; o1.minNu = 'bit'; yield* under(o1, 0.2); X.Dn = 150; X.add = { ner: 4, lut: -0.02 }; byt(o1, i, 'ut', 0.34);
      const A = X.arm[i]; let tog = null; yield* snurr(o1, hall, 0.62, 0, 1, (u) => { const v = Math.abs(X.vand) / (2 * PI); if (v > 0.65 && !A.typ && tog == null) { A.typ = 'bakhand'; A.y = o1.P.h.y + o1.F.torso * SLAG.bakhand.hojd; A.wb = A.wt = 0; A.hem = false; o1.minNu = 'vral'; } if (A.typ && tog == null) { const w = kl((v - 0.65) / 0.19); A.wt = w ** 1.3; const q = ytan(X.S, A.y, 0); A.z = sida(X.S.vr, -hall * 0.4, 0.1, -1); if (w >= 1) { tog = A.nar < 1.06; if (tog) { const x = q.p.x - X.S.x; const z = q.p.z - X.S.z; const l = Math.hypot(x, z); stot(A.m, V((0.8 * hall * z + x) / l, 0, (-0.8 * hall * x + z) / l).normalize(), 96); traffen(A.m, A.r, 7); smack(0.85); } A.hem = true; A.fr = null; } } else if (A.typ) A.wt = Math.max(0, A.wt - dt() * 5); });
      byt(o1, i, 'gard', 0.34); A.typ = null; A.wt = 0; A.z = null; yield* under(o1, 0.24); X.Dn = null; o1.flas = Math.min(1, o1.flas + 0.1); lugn(o1); X.vin = { t: nu(), a: tog ? 0.35 : 0.8 }; yield* under(o1, 0.35); if (!X.traff && slump() < 0.4) yield* (tog ? beundrar(o1) : oberord(o1));
    },
    // vänder ryggen till, sulan rakt bakåt, och runt
    *bakspark(o1) {
      const X = o1.bx; const j = bak(X); const hall = sp(j); const L0 = o1.th + o1.sh; X.w = 9; X.add = { ner: 5, vrid: -hall * 0.2 }; o1.minNu = 'bit'; yield* intill(o1, Math.max(o1.k === 'dt' ? 104 : 108, L0 * 0.98 + R + 13)); yield* under(o1, 0.16);
      X.add = { ner: 3 }; let K = null; const upp = (u) => { if (u < 0.45) return; if (!K) K = X.spark = { j, typ: 'bak', u: 0, y: o1.hoft * slump(1, 1.12), djup: 0, nar: 9 }; K.u = kl((u - 0.45) / 0.55); };
      byt(o1, null, 'skydd', 0.3); yield* snurr(o1, hall, 0.42, 0, 0.5, upp);
      X.w = 17; X.add = { lut: 0.62, hz: -8, ner: -4, nick: -0.3, hx: -hall * 7 }; o1.minNu = 'vral'; byt(o1, null, 'balans', 0.26); yield* under(o1, 0.17, (u) => { K.u = 1 + u ** 1.6; }); const tog = K.nar < 1.04; if (tog) { stot(K.m, K.n.clone().multiplyScalar(-1), 128 * slump(0.88, 1.1)); traffen(K.m, K.n, 9); smack(1); }
      o1.flas = Math.min(1, o1.flas + 0.14); yield* under(o1, 0.09, (u) => { K.djup = tog ? 7 * u : 0; }); X.w = 9; X.add = { lut: 0.1, ner: 2 }; yield* under(o1, 0.17, (u) => { K.u = 2 - mjuk(u); K.djup *= 0.8; });
      const p0 = I.platsen(o1, j); Object.assign(X.fot[j], { ...p0, y: 0 }); yield* snurr(o1, hall, 0.44, 0.5, 1, (u) => { K.u = Math.max(0, 1 - u / 0.6); if (K.u <= 0) X.spark = null; }); X.spark = null; X.Dn = null; X.vin = { t: nu(), a: tog ? 0.6 : 1.1 }; X.add = { ner: 4 }; o1.minNu = 'aj'; yield* under(o1, 0.4); byt(o1, null, 'gard', 0.4); lugn(o1); yield* under(o1, 0.3);
      if (!X.traff) { if (tog && slump() < 0.5) yield* beundrar(o1); else if (slump() < 0.5) yield* oberord(o1); }
    },
    // tar säcken om nacken och kör upp knäna
    *kna(o1) { const X = o1.bx; const n = 1 + Math.floor(slump(1, 3.6)); yield* tag(o1, o1.k === 'dt' ? 90 : 98, 0.6); let T = 0; while (X.efter > 0.02 && T < 0.5) { T += dt(); bild(o1); yield; } let j = bak(o1.bx); for (let k = 0; k < n; k++) { yield* ettKna(o1, j, 0.8 + 0.2 * k); if (slump() < 0.7) j = 1 - j; } yield* slapp(o1); lugn(o1); if (o1.flas > 0.4 && slump() < 0.4) { o1.minNu = 'pust'; yield* under(o1, 0.8); o1.minNu = 'allvar'; } },
    // nära: knän, krokar mot kroppen och en uppercut, utan att backa
    *narkamp(o1) { const X = o1.bx; X.studsM = 0; X.wS = 7; yield* intill(o1, 132); for (const c of enAv(['bBu', 'Bbk', 'bbU', 'uUK', 'BKb'])) { if (X.traff) break; X.Dn = 132; yield* tecken(o1, c, { fort: 0.85, kraft: 0.8, kvar: true }); } X.Dn = null; X.wS = null; X.studsM = 1; lugn(o1); },
    // med axeln före, som en dörr som har gått i baklås
    *axel(o1) {
      const X = o1.bx; const f = fram(X); const s = sp(f); X.studsM = 0; X.vand = -s * 0.75; X.Dn = X.D + 16; X.w = 9; X.add = { ner: 12, lut: 0.12 }; o1.minNu = 'bit'; byt(o1, null, 'skydd', 0.3); yield* under(o1, 0.6); X.med = false; X.wS = 6.6; X.kvick = 0.5; X.Dn = 56; X.w = 14; X.add = { ner: 7, lut: 0.2, hz: 3, sida: s * 0.12, vrid: -s * 0.35, nick: 0.1 }; o1.minNu = 'vral'; let T = 0;
      while (T < 0.8 && Math.hypot(X.S.x - C.x, X.S.z - C.z) > R + o1.F.w * 0.92 && inne(o1) < 1) { T += dt(); bild(o1); yield; }
      const q = ytan(X.S, o1.P.h.y + o1.F.torso * 0.75, 0); stot(q.p, q.n.clone().multiplyScalar(-1), 150); traffen(q.p, q.n, 8); smack(1); o1.flas = Math.min(1, o1.flas + 0.1); X.Dn = Math.hypot(X.S.x - M.x, X.S.z - M.z) - 8; yield* under(o1, 0.16); X.med = true; X.wS = X.kvick = null; X.vand = 0; X.Dn = X.D - 20; X.w = 9; X.add = { lut: -0.08, ner: 5 }; yield* under(o1, 0.34); byt(o1, null, 'gard', 0.4); lugn(o1); X.Dn = null; X.studsM = 1; if (slump() < 0.6) yield* beundrar(o1); else yield* under(o1, 0.3);
    },
    // skallen. En gång räcker.
    *skalle(o1) {
      const X = o1.bx; const nara = R + o1.F.head.rz; X.studsM = 0; X.med = false; byt(o1, null, 'stolt', 0.4); yield* intill(o1, nara + 34); X.w = 9; X.add = { lut: -0.22, nick: -0.25, ner: 3 }; o1.minNu = 'bit'; yield* under(o1, 0.36); X.w = 19; X.wS = 8; X.Dn = nara + 6; X.add = { lut: 0.34, hz: 6, nick: 0.3, ner: 5 }; let T = 0; const H = () => huvudet(o1);
      while (T < 0.4) { T += dt(); bild(o1); yield; const h = H(); if (Math.hypot(h.x - C.x, h.z - C.z) < nara + 1) break; }
      const h = H(); const q = ytan(h, h.y + 8, 0); stot(q.p, q.n.clone().multiplyScalar(-1), 92); traffen(q.p, q.n, 7); smack(0.8); X.wS = null; for (const j of [0, 1]) X.vS[j] *= 0.15; X.Dn = X.D - 24; X.w = 7; X.add = { lut: -0.14, ner: 6 }; X.vin = { t: nu(), a: 1.25 }; o1.minNu = 'aj'; byt(o1, null, 'balans', 0.24); yield* under(o1, 0.5); X.med = true; X.add = { ner: 5, sned: 0.22 }; yield* under(o1, 0.35); X.add = { ner: 4, sned: -0.18 }; yield* under(o1, 0.35); byt(o1, null, 'gard', 0.5); lugn(o1); X.Dn = null; X.studsM = 1; yield* under(o1, 0.3); if (!X.traff) yield* oberord(o1);
    },
    // knuffar bort den med båda händerna
    *puttar(o1) {
      const X = o1.bx; X.studsM = 0; X.wS = 7; yield* intill(o1, 146); X.w = 11; X.add = { hz: -7, lut: -0.08, ner: 5 }; o1.minNu = 'bit'; for (const A of X.arm) { A.typ = 'putt'; A.y = o1.P.h.y + o1.F.torso * 0.86; A.wb = A.wt = A.djup = 0; A.hem = false; } byt(o1, null, 'gard', 0.1); yield* under(o1, 0.22, (u) => { for (const A of X.arm) A.wb = mjuk(u); }); X.w = 22; X.add = { hz: 13, lut: 0.2, ner: 2 }; yield* under(o1, 0.13, (u) => { for (const A of X.arm) A.wt = u ** 1.5; });
      const q = ytan(X.S, X.arm[0].y, 0); if (X.arm.some((A) => A.nar < 1.06)) { stot(q.p, q.n.clone().multiplyScalar(-1), 96); smack(0.35); } yield* under(o1, 0.1); X.w = 10; X.add = {}; for (const A of X.arm) A.hem = true; yield* under(o1, 0.36, (u) => { for (const A of X.arm) { A.wt = 1 - mjuk(u); A.wb = 0; } }); for (const A of X.arm) A.typ = null; X.Dn = X.wS = null; X.studsM = 1; lugn(o1);
    },
    // vevar med den ena, och slår med den andra
    *veva(o1) { const X = o1.bx; const i = bak(X); X.studsM = 0; o1.minNu = 'bit'; X.w = 8; X.add = { ner: 5, vrid: sp(i) * 0.16 }; byt(o1, i, 'veva', 0.3); const lang = slump(1.25, 1.7); yield* under(o1, lang, (u, s) => { X.add.hx = 3 * Math.sin(s * 13); }); const tog = !X.traff && (slump() < 0.62 ? yield* sla(o1, 1 - i, 'jab', { kraft: 1.5 }) : yield* sla(o1, i, 'over', { kraft: 1.15 })); if (X.arm[i].nu === 'veva') byt(o1, i, 'gard', 0.34); X.studsM = 1; lugn(o1); if (tog && !X.traff && slump() < 0.5) yield* beundrar(o1); else yield* under(o1, 0.3); },
    // mäter upp: den främre handsken ut mot lädret, långsamt, och ett halvt steg bak eller fram
    *mater(o1) { const X = o1.bx; const f = fram(X); const A = X.arm[f]; X.studsM = 0; const n = slump() < 0.4 ? 2 : 1; for (let k = 0; k < n && !X.traff; k++) { A.typ = 'jab'; A.y = o1.P.h.y + o1.F.torso * 0.92; A.wb = A.djup = 0; A.hem = false; X.w = 6; X.add = { hz: 5, lut: 0.04, nick: 0.06 }; yield* under(o1, 0.55, (u) => { A.wt = mjuk(u); }); yield* under(o1, slump(0.25, 0.6)); A.hem = true; yield* under(o1, 0.4, (u) => { A.wt = 1 - mjuk(u); }); A.typ = null; X.add = {}; X.D = X.st.D + slump(-7, 9); yield* under(o1, 0.2); } if (slump() < 0.6) yield* nick(o1, 1, 0.16); X.studsM = 1; lugn(o1); },
    // låtsas slå. Säcken går inte på det.
    *finter(o1) { const X = o1.bx; const n = 1 + Math.floor(slump(0, 2.99)); for (let k = 0; k < n && !X.traff; k++) { const i = slump() < 0.6 ? fram(X) : bak(X); const s = sp(i); const A = X.arm[i]; if (A.nu !== 'gard') byt(o1, i, 'gard', 0.12); A.typ = 'jab'; A.y = o1.P.h.y + o1.F.torso * 0.9; A.wb = A.djup = 0; A.hem = false; X.w = 20; X.add = { vrid: -s * 0.24, hz: 6, ner: 4, lut: 0.05 }; yield* under(o1, 0.09, (u) => { A.wt = 0.38 * mjuk(u); }); A.hem = true; X.add = {}; yield* under(o1, 0.14, (u) => { A.wt = 0.38 * (1 - mjuk(u)); }); A.typ = null; A.wt = 0; yield* under(o1, slump(0.06, 0.4)); } lugn(o1); if (!X.traff && slump() < 0.6) yield* sla(o1, slump() < 0.6 ? bak(X) : fram(X), slump() < 0.6 ? 'rak' : 'krok'); },
    // skuggboxas en bit ifrån
    *luft(o1) { const X = o1.bx; const D = X.D; X.Dn = D + 22; yield* under(o1, 0.3); for (const c of `${enAv(['jr', 'jrk', 'jjr', 'kK', 'jrkr'])}`) { if (X.traff) break; yield* tecken(o1, c, { luft: 40, fort: 0.85 }); } if (!X.traff && slump() < 0.5) { X.w = 13; const at = slump() < 0.5 ? 1 : -1; X.add = { ner: 13, sida: -0.2 * at, hx: 12 * at }; yield* under(o1, 0.24); X.add = {}; yield* under(o1, 0.2); } if (!X.traff && slump() < 0.5) yield* nick(o1); X.Dn = null; lugn(o1); },
    // under och upp på andra sidan med en krok, och tillbaka
    *rullar(o1) { const X = o1.bx; X.studsM = 0; let s = slump() < 0.5 ? 1 : -1; const n = 2 + Math.floor(slump(0, 1.99)); for (let k = 0; k < n && !X.traff; k++) { X.w = 13; X.add = { ner: 8, sida: -s * 0.18, hx: s * 8 }; yield* under(o1, 0.13); X.add = { ner: 18, lut: 0.2 }; yield* under(o1, 0.15); X.add = { ner: 6, sida: s * 0.16, hx: -s * 10 }; yield* under(o1, 0.15); if (!X.traff) yield* sla(o1, s > 0 ? 0 : 1, 'krok', { fort: 0.82, kraft: 0.8 }); s = -s; } X.studsM = 1; lugn(o1); },
    // runt säcken med garden uppe, ibland med en jabb på vägen
    *cirklar(o1) { const X = o1.bx; const mitt = M.fi + 0.12; const at = X.fi > mitt ? -1 : 1; const till = inom(X.fi + at * slump(0.3, 0.62)); const fr = X.fi; const tid = 0.7 + 2.2 * Math.abs(till - fr); let slog = slump() < 0.5; yield* under(o1, tid * 0.55, (u) => { X.fi = lerp(fr, till, 0.5 * mjuk(u) + 0.05 * u); }); const mi = X.fi; if (slog && !X.traff) yield* sla(o1, fram(X), 'jab', { fort: 0.9 }); yield* under(o1, tid * 0.55, (u) => { X.fi = lerp(mi, till, mjuk(u)); }); },
    // andra foten fram. Det kändes inte bättre, men det såg proffsigt ut
    *byter(o1) { const X = o1.bx; while (X.steg || X.flykt) { bild(o1); yield; } X.v = -X.v; X.w = 9; X.add = { ner: 5 }; X.blick = 'ner'; yield* under(o1, 0.55); X.blick = null; X.add = {}; yield* under(o1, 0.25); if (!X.traff) yield* serie(o1, enAv(['j', 'jr', 'jj']), { fort: 1.12 }); lugn(o1); },
    // vänder ryggen till som om det var över, och så inte
    *ryggen(o1) { const X = o1.bx; const hall = sp(bak(X)); X.studsM = 0; byt(o1, null, 'stolt', 0.5); X.wV = 5; X.w = 7; X.add = { ner: -2, lut: -X.st.lut - 0.04 }; X.Dn = X.D + 6; yield* under(o1, 0.75, (u) => { X.vand = hall * 2.35 * mjuk(u); }); X.blick = MOT_EN; const lang = slump(0.6, 1.2); let T = 0; while (T < lang && !X.traff) { T += dt(); bild(o1); yield; } X.blick = null; if (X.traff) return; o1.minNu = 'bit'; X.wV = 13; byt(o1, null, 'gard', 0.26); X.w = 14; X.Dn = null; X.add = { ner: 6 }; X.vand = 0; yield* under(o1, 0.4); X.wV = null; X.studsM = 1; if (!X.traff) yield* tecken(o1, o1.k === 'dj' ? enAv(['F', 'r', 'o']) : enAv(['s', 'o', 'r', 'k']), { fort: 0.8 }); lugn(o1); },
    // snurrar den, och ser på
    *snurrar(o1) { const X = o1.bx; const i = slump() < 0.5 ? 0 : 1; const s = sp(i); const tog = yield* sla(o1, i, 'krok', { kraft: 0.5, fort: 0.85 }); if (!tog || X.traff) return; snurra(-s * slump(3, 4.2)); X.studsM = 0; byt(o1, null, 'stolt', 0.45); X.w = 5; yield* under(o1, slump(1.4, 2.1), (u, t) => { X.add = { sned: 0.24 * Math.sin(2.1 * t) * s, ner: -1, lut: -0.02 }; if (X.traff) X.add = {}; }); byt(o1, null, 'gard', 0.35); lugn(o1); X.studsM = 1; yield* under(o1, 0.2); },
    // stannar den med båda händerna, och ser den i ögonen
    *fangar(o1) { const X = o1.bx; yield* tag(o1); X.w = 7; X.add = { lut: 0.08, nick: 0.12 }; yield* under(o1, slump(0.5, 0.9)); if (slump() < 0.5) yield* nick(o1); yield* slapp(o1); lugn(o1); },
    // armarna i vädret, vänd mot publiken
    *seger(o1) { const X = o1.bx; lugn(o1); X.studsM = 0.6; X.w = 7; X.add = { ner: -3, lut: -0.1 - X.st.lut, vrid: 0.3 * X.v }; byt(o1, null, 'seger', 0.36); X.blick = MOT_EN; const lang = slump(1.4, 2); let T = 0; while (T < lang && !X.traff) { T += dt(); bild(o1); yield; } X.blick = null; if (X.traff) return; byt(o1, null, 'gard', 0.45); lugn(o1); X.studsM = 1; yield* under(o1, 0.35); },
    // räknar ut den
    *raknar(o1) { const X = o1.bx; X.studsM = 0; X.Dn = X.D - 14; X.w = 7; byt(o1, bak(X), 'raknar', 0.34); byt(o1, fram(X), 'raknar', 0.4); const n = 3 + Math.floor(slump(0, 2.99)); yield* under(o1, n * 0.72, (u, s) => { X.add = { lut: 0.24, ner: 6, nick: 0.1 + 0.09 * Math.cos((2 * PI * s) / 0.72 + PI) }; }); X.Dn = null; if (X.traff) return; if (slump() < 0.6) yield* NYA.seger(o1); else { byt(o1, null, 'gard', 0.4); lugn(o1); yield* under(o1, 0.3); } X.studsM = 1; },
    *pekar(o1) { const X = o1.bx; X.studsM = 0; byt(o1, null, 'pekar', 0.34); X.w = 8; X.add = { lut: 0.03, nick: 0.06 }; yield* under(o1, slump(0.9, 1.4)); byt(o1, null, 'gard', 0.36); lugn(o1); X.studsM = 1; yield* under(o1, 0.25); },
    *bita(o1) { const X = o1.bx; X.studsM = 0; byt(o1, null, 'bita', 0.4); X.w = 9; yield* under(o1, slump(1.1, 1.6), (u, s) => { X.add = { nick: 0.05, sned: (sp(fram(X)) * -0.16 * Math.max(0, Math.sin(s * 9))) }; }); byt(o1, null, 'gard', 0.34); lugn(o1); X.studsM = 1; yield* under(o1, 0.2); },
    *kollar(o1) { const X = o1.bx; X.studsM = 0; byt(o1, null, 'kolla', 0.45); X.w = 7; X.add = { nick: 0.1, ner: -2, lut: -0.03 }; const f = fram(X); yield* under(o1, slump(1.3, 1.9), () => { const a = o1.P.a[f]; if (a) X.blick = a.p.clone().add(V(0, 20, 0)); }); if (slump() < 0.6) yield* nick(o1, 1, 0.14); X.blick = null; byt(o1, null, 'gard', 0.36); lugn(o1); X.studsM = 1; yield* under(o1, 0.25); },
    *skakar(o1) { const X = o1.bx; X.studsM = 0.7; byt(o1, null, 'los', 0.4); X.w = 7; yield* under(o1, slump(1.3, 2.1), (u, s) => { X.add = { ner: -2, lut: -X.st.lut, vrid: -0.6 * X.st.vrid * X.v, sned: 0.2 * Math.sin(3.1 * s), nick: 0.12 * Math.cos(3.1 * s), ax: 3 * Math.max(0, Math.sin(4.3 * s)) }; }); byt(o1, null, 'gard', 0.36); lugn(o1); X.studsM = 1; yield* under(o1, 0.2); },
    // händerna på knäna
    *pustar(o1) { const X = o1.bx; X.studsM = 0; X.Dn = X.D + 26; X.w = 5; X.add = { lut: 0.62, hz: -13, ner: 8, vrid: -X.st.vrid * X.v * 0.8, nick: -0.1 }; o1.minNu = 'pust'; byt(o1, null, 'knan', 0.6); yield* under(o1, 0.6); const lang = slump(1.4, 2.6); let T = 0; while (T < lang && !X.traff) { T += dt(); X.add.ner = 8 + 1.5 * Math.sin(T * 4.4); o1.flas *= Math.exp(-dt() * 0.22); bild(o1); yield; } X.Dn = null; X.add = {}; byt(o1, null, 'gard', 0.55); yield* under(o1, 0.55); lugn(o1); X.studsM = 1; },
    // torkar av den, där det tog
    *putsar(o1) { const X = o1.bx; X.studsM = 0; X.med = false; X.Dn = 112; yield* under(o1, 0.3); byt(o1, null, 'putsar', 0.4); X.w = 7; X.add = { lut: 0.1, ner: 3 }; yield* under(o1, 0.4, (u) => { X.haller = 0.8 * mjuk(u); }); const f = fram(X); yield* under(o1, slump(1, 1.6), () => { const a = o1.P.a[f]; if (a) X.blick = a.p.clone().add(V(0, 18, 0)); }); if (slump() < 0.5) { X.add = { lut: -0.08, sned: 0.16 }; yield* under(o1, 0.5); } X.blick = null; yield* slapp(o1); lugn(o1); },
  };
  Object.assign(SAKER, NYA);

  const TUNGA = new Set(['smatter', 'sving', 'hog', 'bakspark', 'bakhand', 'kna', 'axel', 'narkamp', 'kombo', 'rullar']);
  const SIKTAR = new Set(['jabbar', 'ettva', 'krok', 'sving', 'front', 'kombo', 'kropp', 'upper', 'over', 'bakspark', 'bakhand', 'narkamp', 'puttar', 'axel', 'skalle', 'mater', 'snurrar']);

  // ---------- rundan ----------

  const tv = {}; // (?rum-gym-prov: { b1, u1, s1 } tvingar fram börjandet, upplägget och slutet)
  const senast = {}; // (det var och en gjorde förra gången, så att det blir något annat nu)
  const VILA = { pustar: 2, skakar: 1.4, bita: 1, nasa: 0.8, kollar: 0.7, fangar: 0.7, pekar: 0.4, putsar: 0.5 };
  const SPARKAR = { dl: { lag: 2, front: 2, kna: 1.6, hog: 0.7 }, dt: { lag: 2, front: 1.6, kna: 1.6, hog: 1 }, dj: { lag: 1.4, front: 1.6, hog: 2, bakspark: 2, kna: 1.4 } };
  const UPP = {
    // det som faller hen in
    *fritt(o1, gor, slut) { while (!slut()) yield* gor(); },
    // tre ronder, kortare och tröttare för varje, och vila emellan
    *ronder(o1, gor, slut) { const X = o1.bx; for (let r = 0; r < 3 && !slut(); r++) { const till = nu() + slump(8, 11) - 1.6 * r; X.tempo = 0.45 + 0.35 * r; while (nu() < till && !slut()) yield* gor(lott(X.slag, X.forra)); if (slut()) return; yield* gor(lott(VILA), 0.6); if (r && slump() < 0.6 && !slut()) yield* gor('pustar', 0.5); } },
    // allt i ett enda slag, och först mycket förberedelser. Ibland blev det ett litet
    *smallen(o1, gor, slut) {
      const X = o1.bx; const l = ['mater', 'skakar', 'bita', 'pekar', 'kollar', 'luft', 'cirklar', 'finter', 'ihop', 'mater']; const n = 2 + Math.floor(slump(0, 2.6)); let forra = null; for (let k = 0; k < n && !slut(); k++) { const v = enAv(l.filter((x) => x !== forra)); forra = v; yield* gor(v, 0.7); }
      for (let k = 0; k < 2 && !slut(); k++) { X.w = 6; X.add = { ner: 4 }; X.Dn = X.D + 14; yield* under(o1, slump(0.6, 1.1)); X.Dn = null; X.add = {}; if (slump() < 0.24) { yield* sla(o1, fram(X), 'jab', { kraft: 0.5 }); if (!X.traff) yield* NYA.seger(o1); return; } yield* gor(lott(o1.k === 'dj' ? { hog: 2, bakspark: 3, bakhand: 1.5, sving: 0.8 } : o1.k === 'dt' ? { sving: 2, over: 1, bakhand: 1.4, front: 1 } : { sving: 4, over: 1.4, axel: 1.4, skalle: 0.7 }), 0.8); if (slump() < 0.45 || slut()) return; yield* gor(enAv(['kollar', 'raknar', 'putsar', 'pustar', 'mater']), 0.8); }
    },
    // samma serie om och om igen, först långsamt och sedan för fort
    *serien(o1, gor, slut) { const X = o1.bx; const s = enAv(SERIER[o1.k].filter((x) => x.length > 1)); const n = 5 + Math.floor(slump(0, 2.99)); yield* gor(enAv(['mater', 'kollar', 'luft']), 0.4); for (let k = 0; k < n && !slut(); k++) { const u = k / (n - 1); if (X.traff) yield* gor('fangar', 0.2); yield* vantar(o1); yield* serie(o1, s, { fort: lerp(1.3, 0.76, u), kraft: lerp(0.7, 1.1, u) }); yield* garde(o1, lerp(0.6, 0.15, u)); if (k === 2 && slump() < 0.5) yield* gor(enAv(['fangar', 'kollar', 'nasa']), 0.4); } if (!slut()) yield* gor(slump() < 0.5 ? 'pustar' : 'sving', 0.6); },
    // knän, krokar mot kroppen och axeln
    *nara(o1, gor, slut) { const X = o1.bx; X.tempo = 0.6; const o = { narkamp: 2.4, kna: 1.8, kropp: 1.6, upper: 1.6, axel: 1, puttar: 1, skalle: 0.4, fangar: 0.8, pustar: 0.6 }; let f1 = null; while (!slut()) { f1 = lott(o, [f1]); yield* gor(f1); } },
    // rör inte säcken förrän på slutet
    *luftigt(o1, gor, slut) { const X = o1.bx; const till = nu() + slump(10, 16); const o = { luft: 3, duckar: 1.4, finter: 0.01, shuffle: 1.2, cirklar: 1.6, skakar: 0.7, byter: 0.7, kom: 0.7, kata: o1.k === 'dj' ? 1.6 : 0.01 }; let f1 = null; while (nu() < till && !slut()) { f1 = lott(o, [f1, 'finter']); yield* gor(f1, 0.6); } if (slut()) return; yield* sla(o1, fram(X), 'jab'); if (!X.traff) yield* (slump() < 0.5 ? beundrar(o1) : nick(o1, 2)); while (!slut()) yield* gor(); },
    // bara benen
    *benen(o1, gor, slut) { let f1 = null; while (!slut()) { f1 = lott(SPARKAR[o1.k], slump() < 0.7 ? [f1] : []); yield* gor(f1); if (slump() < 0.24 && !slut()) yield* gor(enAv(['kata', 'skakar', 'cirklar', 'pustar', 'mater']), 0.5); } },
    // runt, runt: ett slag och vidare
    *runtom(o1, gor, slut) { const X = o1.bx; X.tempo = 0.5; while (!slut()) { yield* gor('cirklar', 0.3); if (!slut()) yield* gor(lott({ jabbar: 2, ettva: 2, kombo: 1.6, finter: 1.4, lag: 1.2, duckar: 1, krok: 1, ryggen: 0.5 }, X.forra), 0.4); } },
    // ett slag av varje, som i boken, och en titt på handen emellan
    *grunden(o1, gor, slut) { const X = o1.bx; for (const c of ['j', 'r', slump() < 0.5 ? 'k' : 'K', slump() < 0.5 ? 'u' : 'b', o1.k === 'dj' ? 'F' : 'L']) { if (slut()) return; if (slump() < 0.5) yield* gor(enAv(['kollar', 'mater']), 0.3); yield* tecken(o1, c, { luft: c === 'F' || c === 'L' ? 0 : 34, fort: 1.7 }); if (!X.traff) yield* nick(o1, 1, 0.14); if (X.traff) yield* gor('nasa', 0.2); yield* vantar(o1); yield* tecken(o1, c, { fort: 1.1 }); yield* garde(o1, slump(0.3, 0.7)); } while (!slut()) yield* gor('kombo'); },
  };
  // I dag är det några saker hen gärna gör, och resten blir det inte så mycket av.
  function favoriter(o1) { const X = o1.bx; const alla = { ...X.st.val }; for (const [n, w] of Object.entries(VAL[o1.k])) alla[n] = (alla[n] || 0) + w; const ut = {}; for (const [n, w] of Object.entries(alla)) ut[n] = w * (slump() < 0.3 ? slump(1.8, 3) : slump() < 0.45 ? 0.12 : 1); return ut; }

  // Hela rundan: uppvärmningen och upplägget. gor(namn, paus): en sak, och garden upp en stund (rum-gym-sack.js).
  function* runda(o1, gor, bryt) {
    const X = o1.bx; const F0 = senast[o1.k] || {}; X.val = favoriter(o1); X.slag = Object.fromEntries(Object.entries(X.val).filter(([n]) => SIKTAR.has(n) || TUNGA.has(n))); delete X.slag.mater; X.forra = [];
    X.v = slump() < 0.28 ? -1 : 1; X.huk = slump(-2, 4); X.D = X.st.D + slump(-5, 7); X.tempo = slump(0.75, 1.3); X.fi = inom(M.fi + slump(-0.2, 0.5));
    const b1 = tv.b1 || lott(BORJAN[o1.k], [F0.b1]); const u1 = tv.u1 || lott(UPPLAGG[o1.k], [F0.u1]); senast[o1.k] = { ...F0, b1, u1 };
    if (b1 === 'bugar') yield* bugar(o1); else if (b1 === 'rak') yield* sla(o1, fram(X), 'jab'); else if (b1 !== 'genast') yield* SAKER[b1](o1);
    if (b1 !== 'genast') { yield* garde(o1, slump(0.2, 0.7)); if (slump() < 0.35 && !bryt()) { const b2 = lott(BORJAN[o1.k], [b1, 'bugar', 'genast', 'rak']); yield* SAKER[b2](o1); } }
    const till = nu() + slump(22, 42); yield* UPP[u1](o1, gor, () => bryt() || nu() > till);
  }

  // Hur det slutar. Säcken ska hänga still när hen går, så den hålls först (tackar).
  const SISTA = {
    *nick() {},
    *bugar(o1) { yield* bugar(o1); },
    *pekar(o1) { yield* NYA.pekar(o1); },
    *seger(o1) { yield* NYA.seger(o1); },
    *putsar(o1) { yield* NYA.putsar(o1); },
    *klapp(o1) { const X = o1.bx; X.studsM = 0; X.med = false; X.Dn = 112; yield* under(o1, 0.3); byt(o1, null, 'klapp', 0.36); yield* under(o1, 0.36, (u) => { X.haller = 0.8 * mjuk(u); }); let k0 = -1; yield* under(o1, 1.25, () => { const k = Math.floor(((nu() - X.arm[fram(X)].T) * 6.2) / PI); if (k > k0) { if (k0 >= 0) smack(0.07); k0 = k; } }); yield* slapp(o1); lugn(o1); },
    // pannan mot lädret en stund: tack för i dag
    *kram(o1) { const X = o1.bx; yield* tag(o1); const s = slump() < 0.5 ? 1 : -1; X.w = 4.5; X.Dn = 108; X.add = { lut: 0.05, hx: 4 * s, sned: 0.12 * s, nick: 0.14, ner: 3 }; X.blick = 'ner'; o1.minNu = 'pust'; yield* under(o1, slump(1.2, 1.9)); X.blick = null; X.add = {}; X.w = 7; yield* slapp(o1, 0.45); lugn(o1); },
    // går. Nej, en till.
    *sista(o1) { yield* NYA.ryggen(o1); const X = o1.bx; if (!X.traff && slump() < 0.6) yield* nick(o1); X.traff = 0; noll(X); yield* tackar(o1, true); },
  };
  function* slutar(o1) {
    const X = o1.bx; const F0 = senast[o1.k] || {}; const s = tv.s1 || lott(SLUT[o1.k], [F0.s1]); senast[o1.k] = { ...F0, s1: s }; yield* tackar(o1, s !== 'nick'); X.med = s === 'sista'; yield* SISTA[s](o1); X.traff = 0; noll(X); X.med = false;
  }

  return { tv, runda, slutar, TUNGA, SIKTAR, NYA, UPP, SISTA, VAL, SERIER, UPPLAGG, BORJAN, SLUT, serie, tecken, lott };
}
