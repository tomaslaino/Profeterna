// Fler sätt att vara helt slut i gymmet (rum-gym-slut.js, som väljer vem, var och när). På mattan:
//
//   fyra     på alla fyra med huvudet hängande, tills armarna viker sig        bon     på knä med pannan i mattan och armarna framåt
//   ogon     på rygg med händerna för ansiktet                                 sida    har suttit och sjunkit åt sidan tills hen ramlade
//   bollen   på rygg med medicinbollen som kudde                               kryp    försöker krypa därifrån, kommer en halvmeter och ger upp
//
// Och på andra ställen (PLATSER), där hen råkade vara när det tog slut:
//
//   vagg     glider ner längs väggen och blir sittande, ibland efter en stund med pannan mot den
//   panna    står kvar så, med pannan mot väggen och armarna hängande
//   bank     sitter på bänken, glider av den och blir sittande på golvet med ryggen mot den
//   over     faller fram över bänken och hänger där som en blöt handduk
//   platt    sätter sig på plattformen med fötterna under stången
//   hink     på knä med ansiktet i hinken under det läckande röret. Det kommer ingenting
//   sack     kramar boxningssäcken för att hålla sig på benen, och sjunker längs den till knäna
//
// Den som är vid bänken, stången eller säcken har den för sig själv så länge (o1.tar, bankTom, TR.vem), och skickas någon annan
// dit reser hen sig (undan i rum-gym-station.js).
//
//   mer(G, H) → { PLATSER, kryp, sjunker, viker, vidBollen(o1), bollenKvar() }: H är ställningarna och rörelserna i
//     rum-gym-slut.js, och ställningarna här läggs till bland dem (STALL)

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const PI = Math.PI;

export function mer(G, H) {
  const { V, MATT, slump, nu, dt, sp, varld, lokalt, andas, blanda, hall, star, plats, handQ, TU, OV, SO, SA, TR, TH, Bk } = G;
  const { STALL, MY, benen, bort, kam, lokal, paRygg, faller, kvar, upp, min, knana, stunden } = H;
  const { bygg } = SO; const B = MATT.bank; const UPP = V(0, 1, 0); const BOLL = 18;
  const S1 = (S) => ({ ...S, y: S.y == null ? MY : S.y });
  const motEn = (vr) => V(-Math.sin(vr), 0, Math.cos(vr)); // åt det hållet är man, i platsens axlar
  const lang = (o1) => (o1.F.a + o1.F.b) * o1.F.al * 0.98;
  // en arm som hänger rakt ner från axeln A, och ligger i golvet om det är nära (yg: golvet där)
  const slak = (o1, A, i, ut, yg = 0) => { const l = lang(o1); const y = Math.max(yg + 7, A.y - l); const over = kl((l - (A.y - y)) / l); return { p: V(A.x + ut.x * l * 0.75 * over, y, A.z + ut.z * l * 0.75 * over), y: V(ut.x * over, -(1 - over) - 0.05, ut.z * over), z: V(-ut.z, 0, ut.x).multiplyScalar(sp(i) * 0.3).add(V(0, -over, 0)).addScaledVector(ut, 0.6 * (1 - over)), pole: V(ut.x * 0.4 - ut.z * sp(i) * 0.5, 0.5, ut.z * 0.4 + ut.x * sp(i) * 0.5) }; };

  // ---------- på mattan ----------

  STALL.fyra = (o1, S, q = {}) => TU.fyra(o1, andas(o1), 0.66 - 0.6 * (q.upp || 0), { ...lokal(S, -o1.th + o1.F.torso * 0.86), y: MY });
  STALL.bon = (o1, S, q = {}) => {
    const F = o1.F; const a = andas(o1); const u = q.upp || 0; const T = F.torso - 10; const hk = Math.min(o1.th * 0.86, 40); const hy = hk + 9 + 1.3 * a; const v = Math.asin(kl((hy - F.depth * 0.86 - 8 * u) / T, -0.9, 0.9)); const zh = -o1.th * 0.49 - 4 - Math.sqrt(o1.th ** 2 - hk ** 2); const zf = -o1.th - o1.sh * 0.98;
    const b = { h: V(0, hy, zh), upp: V(0, -Math.sin(v), Math.cos(v)), fram: V(0, -Math.cos(v), -Math.sin(v)), ax: 1.6 * a, under: 0, kn: [V(0, -0.5, 1), V(0, -0.5, 1)] };
    b.fot = [0, 1].map((j) => ({ p: V(sp(j) * F.w * 0.42, 8, zf), upp: V(0, 0.02, -1), ta: V(-sp(j) * 0.2, -1, -0.35) }));
    const ax = V(0, hy + 3 - Math.sin(v) * T, zh + Math.cos(v) * T); const l = lang(o1); const x = F.head.rx + 10;
    b.arm = [0, 1].map((i) => ({ p: V(sp(i) * x, 6, ax.z + Math.sqrt(Math.max(1, l * l - (x - F.w * 0.88) ** 2 - ax.y ** 2)) * (i ? 0.97 : 0.84)), y: V(-sp(i) * 0.12, 0, 1), z: V(0, 1, 0), pole: V(sp(i), 0.35, -0.2), l: 1 }));
    const m = motEn(S.vr); b.hj = V(0, 0.05 + 0.5 * u, 1); b.an = m.multiplyScalar(0.42 + 0.7 * u).add(V(0, -1 + 0.8 * u, 0)); return bygg(o1, S1(S), b);
  };
  STALL.ogon = (o1, S, q = {}) => {
    const F = o1.F; const P = paRygg(o1, S, { b0: 1, b1: 1, isar: 0.2, armar: 'magen', titt: 0.55, ...q }); const Q = P.q.clone().multiply(P.hu); const g = o1.g; const c = g.hc.position.clone().applyQuaternion(P.hu).add(g.hg.position).applyQuaternion(P.q).add(P.h); const w = (x, y, z) => V(x, y, z).applyQuaternion(Q);
    P.a = P.a.map((a, i) => ({ ...a, l: 1, p: w(sp(i) * (17 - 3 * i), -2 - 5 * i, F.head.rz + 6 + 5 * i).add(c), q: handQ(w(-sp(i) * 0.5, 0.86, -0.1), w(0, 0.1, 1)), pole: V(0, 0.35, 0).add(V(sp(i), 0, 0.5).applyQuaternion(P.q)).normalize() })); return P;
  };
  STALL.bollen = (o1, S, q = {}) => { const k = kam(S) > 0 ? 0 : 1; return paRygg(o1, S, { b0: k ? 0 : 1, b1: k ? 1 : 0, isar: 0.22, armar: 'magen', kudde: 2 * BOLL - 5, ...q }); };
  // (på sidan ligger hen som när hen sover, men längs med rummet och med ansiktet mot en)
  STALL.sida = (o1, S, q = {}) => { const v0 = o1.vak; o1.vak = 0.95 * (q.upp || 0); const P = SO.ST.sida(o1, { s: kam({ vr: S.vr }), v: 1, k: 0, dr: 0, S: { x: S.x, z: S.z, vr: 0, y: MY } }); o1.vak = v0; return P; };

  // Sitter och sjunker åt sidan, långsamt, och så går det fort. (l: hur långt)
  const sned = (o1, S, l) => { const P = STALL.sitter(o1, S); const s = -kam(S); const q = G.E(0, 0, s * 0.42 * l); const q1 = G.E(0, S.vr, 0); const v = q1.clone().multiply(q).multiply(q1.clone().invert()); P.q.premultiply(v); P.qb.premultiply(v.clone().slerp(G.E(0, 0, 0), 0.6)); P.hu.multiply(G.E(0, 0, s * 0.3 * l)); for (const a of P.a) a.p.sub(P.h).applyQuaternion(v).add(P.h); return P; };
  function* sjunker(o1, S) {
    const tid = slump(2.6, 3.8); min(o1, 'slut'); yield* hall(o1, (s) => sned(o1, S, mjuk(s / tid) ** 1.6 + 0.02 * Math.sin(s * 2)), (s) => s > tid || o1.brytS()); if (o1.brytS()) return false;
    yield* faller(o1, () => STALL.sida(o1, S), 0.5); return true;
  }

  // På alla fyra: armarna darrar, ger efter lite, tar emot en sista gång, och viker sig.
  function* viker(o1, S) {
    min(o1, 'kamp'); const st = (s) => { const P = STALL.fyra(o1, S); const n = 5 * mjuk(s / 0.5) - 4 * mjuk((s - 0.75) / 0.4) + 0.5 * Math.sin(s * 41) * mjuk(s); const F = V(Math.sin(S.vr), 0, Math.cos(S.vr)); P.q.premultiply(G.QA(V(F.z, 0, -F.x), (n * 1.6) / o1.F.torso)); return P; };
    yield* hall(o1, st, (s) => s > 1.35 || o1.brytS()); if (o1.brytS()) return; min(o1, 'slut'); yield* faller(o1, () => STALL.mage(o1, S), 0.5);
  }

  // Kryper: sträcker fram den ena armen, drar sig efter, en gång till, och så räcker det.
  function* kryp(o1, S) {
    const F = o1.F; const n = (F.a + F.b) * F.al; const j = (S.byt ? 1 : -1) * kam(S) > 0 ? 1 : 0; const b = 1 - j; const fr = V(Math.sin(S.vr), 0, Math.cos(S.vr)); const ut = V(fr.z, 0, -fr.x).multiplyScalar(sp(b)); const g = { r: 0, h: 0, k: 0, u: 0 };
    const st = () => { const P = STALL.mage(o1, S, { upp: g.u }); P.a[j].p.addScaledVector(fr, g.r).y += g.h; P.f[b].p.addScaledVector(fr, 40 * g.k).addScaledVector(ut, 26 * g.k); P.kn[b].lerp(ut.clone().multiplyScalar(1).add(V(0, 0.1, 0)), g.k).normalize(); P.h.y += 1.5 * g.k; return P; };
    const till = function* (mal, tid, kurva = mjuk, var1 = null) { const f = { ...g }; const s0 = { x: S.x, z: S.z }; for (let u = 0; u < 1 && !(o1.brytS() && u > 0.9);) { u = Math.min(1, u + dt() / tid); const e = kurva(u); for (const k of Object.keys(mal)) g[k] = lerp(f[k], mal[k], e); if (var1) { S.x = s0.x + fr.x * var1 * e; S.z = s0.z + fr.z * var1 * e; } o1.P = st(); o1.P.a[j].p.y += (mal.r != null && !var1 ? 11 : 0) * Math.sin(PI * u) ** 2; yield; } };
    const ggr = slump() < 0.6 ? 2 : 3; min(o1, 'kamp'); yield* till({ u: 0.8 }, 0.7);
    for (let i = 0; i < ggr && !o1.brytS(); i++) { const d = [19, 14, 9][i]; min(o1, 'kamp'); yield* till({ r: 0.27 * n, k: 1 }, 0.85 + 0.2 * i); yield* till({ r: 0.27 * n + 1 }, 0.18); yield* till({ r: 0.27 * n - d, k: 0.1, u: 0.8 - 0.15 * i }, 1.25 + 0.35 * i, (u) => mjuk(u) * 0.8 + 0.2 * u, d); min(o1, 'bas'); yield* till({ u: 0.55 - 0.15 * i }, 0.5 + 0.2 * i); }
    min(o1, 'slut'); yield* till({ u: 0 }, 0.34, (u) => u * u); yield* blanda(o1, () => STALL.mage(o1, S), 0.6);
  }
  // Medicinbollen under huvudet: höften så långt därifrån att den hamnar precis där.
  const bollenKvar = () => Boolean(OV.B.m) && !OV.B.hos && Math.hypot(OV.B.p.x - MATT.boll.x, OV.B.p.z - MATT.boll.z) < 40;
  function vidBollen(o1) { const vr = PI / 2 - 0.16; const S = { x: 0, z: 0, vr }; const P = STALL.bollen(o1, S); const g = o1.g; const c = g.hc.position.clone().applyQuaternion(P.hu).add(g.hg.position).applyQuaternion(P.q).add(P.h); return { x: OV.B.p.x - c.x, z: OV.B.p.z - c.z, vr }; }

  // ---------- mot väggen ----------

  // u: 0 sittande, 1 stående med ryggen mot väggen
  STALL.vagg = (o1, S, q = {}) => {
    const F = o1.F; const a = andas(o1); const u = q.u || 0; const f = bort(F); const hog = 13 + Math.sqrt(((o1.th + o1.sh) * 0.985) ** 2 - f * f) + 2; const hy = lerp(16, hog, u);
    const p = { hoft: [hy, 0], lut: 0.05 + 0.02 * a, rygg: 0.6, ax: 1.8 * a, huvud: [0, 0, 0] }; benen(o1, p, S, [1, q.b == null ? 1 : q.b], 0.18); if (u) for (const x of p.fot) x[3] = 0;
    const T = F.torso - 10; p.armar = [0, 1].map((i) => { const A = V(sp(i) * F.w * 0.92, hy + 3 + T, 6); const r = slak(o1, A, i, V(sp(i) * 0.5, 0, 0.86)); return { hand: 'vila', ...r }; });
    const P = klar(p, S, F); P.hu.copy(motVaggen(o1, P, MATT.BAK, 0.5 * (q.upp || 0), 0.09 * Math.sin(nu() * 0.4 + o1.fas))); return P;
  };
  const klar = (p, S, F) => varld(p, { x: S.x, z: S.z, vr: S.vr, y: S.y || 0 }, F);
  // bakhuvudet mot väggen: så långt bakåt som det går
  function motVaggen(o1, P, z, fram, sid) {
    const g = o1.g; const R = o1.F.head; const hu = (a) => G.E(a, 0, sid, 'YXZ'); let a = 0.7;
    for (let x = -0.55; x < 0.7; x += 0.02) { const h = hu(x); const c = g.hc.position.clone().applyQuaternion(h).add(g.hg.position).applyQuaternion(P.q).add(P.h); const n = V(0, 0, -1).applyQuaternion(P.q.clone().multiply(h).invert()); if (c.z - Math.hypot(n.x * R.rx, n.y * R.ry, n.z * (R.rz + 3)) >= z + 1) { a = x; break; } }
    return hu(a + fram);
  }
  // Pannan mot väggen och armarna hängande. S.z är väggen.
  STALL.panna = (o1, S, q = {}) => {
    const F = o1.F; const a = andas(o1); const m = matt(o1); const r = 0.1 * Math.sin(nu() * 0.33 + o1.fas); const T = F.torso - 10; const c = Math.cos(m.psi); const s = Math.sin(m.psi); 
    const b = { h: V(0, m.hy + 0.5 * a, m.hz), upp: V(0.02, c, -s), fram: V(0, -s, -c), ax: 1.8 * a - 2, kn: [V(-0.2, 0, -1), V(0.2, 0, -1)] };
    b.fot = [0, 1].map((j) => ({ p: V(-sp(j) * F.w * 0.42, 13, m.fz + 7 * j), upp: UPP, ta: V(-sp(j) * 0.24, 0, -1) }));
    // (händerna mot väggen, en på var sida om huvudet)
    b.arm = [0, 1].map((i) => { const A = V(-sp(i) * F.w * 0.94, m.hy + 3 + c * T, m.hz - s * T); return { p: V(A.x - sp(i) * (24 + 5 * i), A.y + 20 - 8 * i, 9), y: V(sp(i) * 0.12, 1, 0), z: V(0, 0, 1), pole: V(-sp(i), -0.9, 0.5), l: 1 }; });
    b.hj = V(0.12 * r, 1, 0.1 + 0.03 * a - 0.25 * (q.upp || 0)); b.an = V(r, -0.42 + 0.03 * a, -1); return bygg(o1, { ...S, vr: 0 }, b);
  };
  // (nacken en bit ut, kroppen lutad som en planka mot väggen)
  function matt(o1) { const g = o1.g; const hg = g.hg.position.y; const psi = 0.3; const nz = o1.F.head.rz + 12; const l = (o1.th + o1.sh) * 0.97; const hy = 13 + Math.cos(psi) * l; const hz = nz + Math.sin(psi) * hg; return { psi, hy, hz, fz: hz + Math.sin(psi) * l }; }

  // ---------- vid bänken ----------

  // ryggen mot bänkens kortända, och huvudet bakåt
  STALL.bank = (o1, S, q = {}) => {
    const F = o1.F; const a = andas(o1); const p = { hoft: [15, 0], lut: -LB - 0.015 * a, rygg: 0.5, ax: 3 + 1.8 * a, huvud: [lerp(-0.42, 0.34, q.upp || 0) - 0.05 * a, 0, 0.12 + 0.05 * Math.sin(nu() * 0.4 + o1.fas)] }; benen(o1, p, S, [0, 1], 0.26);
    const T = F.torso - 10; p.armar = [0, 1].map((i) => { const A = V(sp(i) * F.w * 0.92, 18 + Math.cos(LB) * T, -Math.sin(LB) * T); return { hand: 'vila', ...slak(o1, A, i, V(sp(i) * 0.62, 0, i ? 0.8 : 0.35)) }; }); return klar(p, S, F);
  };
  const LB = 0.3; const vidBanken = (o1) => { const [x, z] = lokalt(B, 0, B.fram + (o1.F.depth * 0.97) / Math.cos(LB) + (B.y - 18) * Math.tan(LB)); return { x, z, vr: B.vr, y: 0 }; };

  // Över bänken från vänster: magen på galonen, armarna och huvudet på andra sidan
  const Z0 = 22;
  STALL.over = (o1, S, q = {}) => {
    const F = o1.F; const a = andas(o1); const v = 0.17; const c = Math.cos(v); const s = Math.sin(v); const T = F.torso - 10; const hx = -30 - 0.1 * T; const W = (x, y, z) => V(x, y, Z0 + z);
    const hy = B.y + (F.depth * 0.9) / c + (27 - hx) * Math.tan(v) - 3; const L1 = (o1.th + o1.sh) * 0.97; const b = { h: W(hx, hy + 1.1 * a, 0), upp: V(c, -s, 0), fram: V(-s, -c, 0), ax: 1.4 * a, under: 0 };
    // (benen hänger: räcker de till golvet släpar tårna i det)
    b.fot = [0, 1].map((j) => { const y = Math.max(15, hy - L1 * 0.94); const d = Math.sqrt(Math.max(1, L1 * L1 - (hy - y) ** 2)); return { p: W(hx - Math.min(d, 60 + 9 * j), y, sp(j) * F.w * 0.4), upp: V(-1, 0.45, 0), ta: V(-0.4, -1, sp(j) * 0.3) }; }); b.kn = [0, 1].map((j) => V(0.7, -0.7, sp(j) * 0.2));
    b.arm = [0, 1].map((i) => { const A = W(hx + c * T, hy + 3 - s * T, sp(i) * F.w * 0.9); return { ...slak(o1, A, i, V(i ? 0.55 : 0.2, 0, sp(i) * 0.7)), l: 1 }; });
    const m = motEn(B.vr); const u = q.upp || 0; b.hj = V(1, -0.5 + 0.9 * u + 0.03 * a, 0); b.an = m.multiplyScalar(1).add(V(0, -0.45 + 0.4 * u, 0)); return bygg(o1, { x: B.x, z: B.z, vr: B.vr, y: 0 }, b);
  };

  // ---------- vid hinken och säcken ----------

  // På knä till vänster om hinken med ansiktet i den. kr: hur mycket hen krampar just nu
  STALL.hink = (o1, S, q = {}) => {
    const F = o1.F; const a = andas(o1); const kr = q.kr || 0; const g = o1.g; const u = q.upp || 0; const v = 0.98 - 0.25 * u + 0.1 * kr; const hg = g.hg.position.y; const nx = -g.hc.position.y * 0.94 - 2 - 5 * u; const hy = o1.th * 0.95 + 8 - 3 * kr; const hx = nx - Math.sin(0.98) * hg; const T = F.torso - 10;
    const b = { h: V(hx, hy, 0), upp: V(Math.sin(v), Math.cos(v), 0), fram: V(Math.cos(v), -Math.sin(v), 0), qb: [V(0.35, 1, 0), V(1, -0.35, 0)], ax: 1.8 * a + 5 * kr, under: 47 };
    b.fot = [0, 1].map((j) => ({ p: V(hx + 6 - o1.sh * 0.98, 9, sp(j) * F.w * 0.42), upp: V(1, 0.02, 0), ta: V(-0.35, -1, 0) })); b.kn = [V(1, -0.5, 0), V(1, -0.5, 0)];
    b.arm = [0, 1].map((i) => { return { p: V(-14, 49, sp(i) * 30), y: V(0.8, -0.1, -sp(i) * 0.5), z: V(0, 0.55, sp(i) * 0.8), pole: V(-0.5, -0.3, sp(i)), l: 1 }; });
    b.hj = V(1, -0.35 + 0.7 * u - 0.12 * kr + 0.02 * a, 0); b.an = V(0, -1 + 1.1 * u, 0.5 + 0.6 * u); return bygg(o1, S1(S), b);
  };
  // Armarna om säcken och kinden mot lädret. u: 1 står, 0 på knä
  STALL.sack = (o1, S, q = {}) => {
    const F = o1.F; const a = andas(o1); const u = q.u || 0; const M = MATT.sack; const hg = o1.g.hg.position.y; const nx = 38 + F.head.rx + 6; const psi = 0.24 + 0.06 * (1 - u); const L1 = (o1.th + o1.sh) * 0.97; const T = F.torso - 10; const hx = nx + Math.sin(psi) * hg;
    const hog = 13 + Math.cos(0.16) * L1; const lag = o1.th * 0.97 + 8; const hy = lerp(lag, hog, u) + 0.5 * a; const b = { h: V(hx, hy, 0), upp: V(-Math.sin(psi), Math.cos(psi), 0), fram: V(-Math.cos(psi), -Math.sin(psi), 0), ax: 1.6 * a + 3 * u, kn: [V(-1, -0.2, 0), V(-1, -0.2, 0)] };
    // (fötterna står still medan knäna går framåt och ner, och hälarna lättar)
    const fx = hx - 8 + o1.sh * 0.97; const w = mjuk((0.55 - u) / 0.5); b.fot = [0, 1].map((j) => ({ p: V(fx + 6 * j * u, lerp(13, 9, w), -sp(j) * F.w * 0.42), upp: V(-Math.sin(1.5 * w), Math.cos(1.5 * w) + 0.02, 0), ta: V(-Math.cos(1.5 * w), -Math.sin(1.5 * w), -sp(j) * 0.2 * (1 - w)) }));
    const ay = hy + 3 + Math.cos(psi) * T; const hand = Math.max(M.y0 + 26, ay + lerp(-6, 8, u)); b.arm = [0, 1].map((i) => ({ p: V(-4 + 7 * i, hand - 11 * i, -sp(i) * 47), y: V(-0.85, 0.12, sp(i) * 0.55), z: V(-0.15, 0.1, -sp(i)), pole: V(0.4, -0.8, -sp(i)), l: 1 }));
    b.hj = V(-0.16 + 0.03 * a, 1, 0.12); b.an = V(-0.3, -0.1 + 0.3 * (q.upp || 0), 1); return bygg(o1, { x: M.x, z: M.z, vr: 0, y: 0 }, b);
  };

  // ---------- hur det går till på varje ställe ----------

  // och upp till stående igen vid T
  function* rest(o1, T, tid, via) { const fort = o1.brytS(); min(o1, 'kamp'); plats(o1, T); o1.fs = [[-o1.F.w * 0.42, 0, -0.2], [o1.F.w * 0.42, 5, 0.22]]; o1.tramp = null; o1.trampT = 0; o1.framme = null; yield* blanda(o1, () => (fort ? star(o1) : TU.knahand(o1, andas(o1), 0.9, T)), tid * (fort ? 0.8 : 1), via); min(o1, 'bas'); if (!fort) { const l = slump(1, 2.2); yield* hall(o1, () => TU.knahand(o1, andas(o1), 0.9, T), (s) => s > l || o1.brytS()); yield* blanda(o1, () => star(o1), 1.05); } }
  const lott = (a, b) => a + (b - a) * Math.random();
  // u: hur högt upp hen är, dit mal på tid
  function* glid(o1, st, q, mal, tid, kurva) { const u0 = q.u; for (let s = 0; s < 1;) { s = Math.min(1, s + dt() / tid); q.u = lerp(u0, mal, kurva(s)); o1.P = st(); yield; } }
  const fall = (u) => u ** 1.9;

  const v1 = (o1, l, fram = 0) => { const [x, z] = lokalt(l, 0, fram); return { x, z, vr: l.vr }; };
  const vaggen = () => ({ x: MATT.tavla.x + MATT.tavla.w / 2 - 22, z: MATT.BAK });
  // nod: dit går hen först (NAT i rum-gym-ihop.js). S: ställningens plats, T: där hen står före och efter. yta: golvet hen tar upp.
  // tar: stationen som är upptagen så länge. gor: allt från det att hen är framme tills hen står igen, direkt: är där redan.
  const PLATSER = {
    vagg: {
      vikt: 1.3, nod: 'sten', kan: () => true,
      plan(o1) { const W = vaggen(); const S = { x: W.x + lott(-6, 6), z: W.z + 47, vr: lott(-0.12, 0.05), y: 0 }; const T = lokal(S, bort(o1.F)); const P = { ...S, z: MATT.BAK, vr: 0 }; return { S, T, P, forst: Math.random() < 0.45 ? 'panna' : null, yta: [[S.x, S.z], [T.x, T.z]] }; },
      *gor(o1, pl, direkt) {
        const { S, T } = pl; const q = { u: 1, b: Math.random() < 0.5 ? 0 : 1 }; const st = () => STALL.vagg(o1, S, q); const till = q.b; o1.nere = true;
        if (!direkt) {
          q.b = 1; yield* blanda(o1, st, 0.85); min(o1, 'bas'); { const l = slump(1.2, 2.6); yield* hall(o1, st, (s) => s > l || o1.brytS()); }
          // (knäna ger efter lite, det tar emot, och så glider hen hela vägen)
          if (!o1.brytS()) { yield* glid(o1, st, q, 0.78, 0.6, mjuk); min(o1, 'slut'); const l = slump(0.3, 0.9); yield* hall(o1, st, (s) => s > l); yield* glid(o1, st, q, 0.5, 0.75, mjuk); yield* glid(o1, st, q, 0, 0.62, fall); { yield* hall(o1, (s) => { const P = st(); P.h.y += 1.8 * Math.exp(-s * 8) * Math.sin(PI * kl(s / 0.2)); return P; }, (s) => s > 0.4); } if (till === 0) { yield* hall(o1, (s) => { q.b = lerp(1, 0, mjuk(s / 0.9)); return st(); }, (s) => s > 0.9); } }
        } else { q.u = 0; q.b = till; o1.P = st(); }
        if (q.u === 0) { const b = q.b; yield* kvar(o1, S, 'vagg', direkt ? lott(18, 36) : slump(20, 36), { b }); yield* upp(o1, S, 'vagg', o1.brytS()); } else yield* rest(o1, T, 0.9);
      },
    },
    panna: {
      vikt: 0.8, nod: 'sten', kan: () => true,
      plan(o1) { const W = vaggen(); const m = matt(o1); const S = { x: W.x + lott(-8, 8), z: W.z, vr: 0, y: 0 }; const T = { x: S.x, z: S.z + m.fz + 4, vr: PI }; return { S, T, yta: [[S.x, S.z + m.hz], [T.x, T.z]] }; },
      *gor(o1, pl, direkt) { const { S, T } = pl; o1.lutar = true; const st = () => STALL.panna(o1, S); if (direkt) o1.P = st(); else { min(o1, 'bas'); yield* blanda(o1, st, 1.1); } min(o1, 'slut'); const l = direkt ? lott(8, 18) : pl.kort || slump(13, 24); yield* hall(o1, st, (s) => s > l || o1.brytS()); o1.lutar = false; if (!pl.kort) yield* rest(o1, T, 1.1); else { plats(o1, T); min(o1, 'bas'); yield* blanda(o1, () => star(o1), 0.95); } },
    },
    bank: {
      vikt: 1.1, nod: 'bank', tar: 'bank', kan: () => !Bk.pressar && !Bk.passar,
      plan(o1) { const S = vidBanken(o1); return { S, T: { ...v1(o1, B, B.fram + 22) }, yta: [[S.x, S.z], [lokal(S, 60).x, lokal(S, 60).z]] }; },
      *gor(o1, pl, direkt) {
        const { S } = pl; o1.nere = true;
        if (direkt) o1.P = STALL.bank(o1, S); else {
          min(o1, 'bas'); yield* blanda(o1, () => G.sitter(o1), 1.05, G.satterSig); o1.slM = 1; { const l = slump(2.6, 5); yield* hall(o1, () => G.sitter(o1), (s) => s > l || o1.brytS()); } o1.slM = 0;
          if (o1.brytS()) { yield* rest(o1, pl.T, 1.05, G.reserSig); return; }
          // (höften närmar sig kanten, och sedan finns det ingen bänk kvar)
          min(o1, 'slut'); yield* hall(o1, (s) => { const P = G.sitter(o1); const k = mjuk(s / 0.8); const f = V(Math.sin(B.vr), 0, Math.cos(B.vr)); P.h.addScaledVector(f, 13 * k); P.h.y -= 2 * k; for (const a of P.a) a.p.addScaledVector(f, 8 * k); return P; }, (s) => s > 0.8);
          yield* faller(o1, () => STALL.bank(o1, S), 0.42);
        }
        yield* kvar(o1, S, 'bank', direkt ? lott(18, 34) : slump(18, 34)); yield* upp(o1, S, 'bank', o1.brytS());
      },
    },
    over: {
      vikt: 1, nod: 'v3', tar: 'bank', kan: () => !Bk.pressar && !Bk.passar,
      plan(o1) { const [x, z] = lokalt(B, -32 - o1.F.depth - 8, Z0); const [a, c] = lokalt(B, 70, Z0); const [d, e] = lokalt(B, 0, Z0); const T = { x, z, vr: B.vr + PI / 2 }; return { S: { x: d, z: e, vr: B.vr, y: 0 }, T, yta: [[x, z], [a, c]] }; },
      *gor(o1, pl, direkt) {
        const { S, T } = pl; o1.nere = o1.lutar = true; if (direkt) o1.P = STALL.over(o1, S); else { yield* knana(o1, T, 1, 2.2); if (o1.brytS()) { o1.lutar = false; yield* rest(o1, T, 0.8); return; } min(o1, 'slut'); yield* faller(o1, () => STALL.over(o1, S), 0.5); }
        yield* kvar(o1, S, 'over', direkt ? lott(16, 30) : slump(16, 30)); o1.nere = false; yield* rest(o1, T, 1.5); o1.lutar = false;
      },
    },
    platt: {
      vikt: 1, nod: 'tredje', tar: 'platt', kan: (o1) => (!TR.vem || TR.vem === o1) && !TH.lost,
      plan(o1) { const T = v1(o1, TR, G.BORTA); const S = { ...lokal(T, -bort(o1.F)), y: MATT.platt.h }; return { S, T, rad: [['sitter'], ['bakat'], ['bakat', 'sitter'], ['sitter', 'bakat']][Math.floor(lott(0, 3.999))], yta: [[lokal(S, -60).x, lokal(S, -60).z], [S.x, S.z], [T.x, T.z]] }; },
      *gor(o1, pl, direkt) { TR.vem = o1; yield* stunden(o1, pl.S, pl.T, pl.rad, direkt); },
    },
    hink: {
      vikt: 0.8, nod: 'r4', tar: 'bank', kan: () => !Bk.pressar && !Bk.passar,
      plan(o1) { const M = MATT.hink; const S = { x: M.x, z: M.z, vr: 0, y: 0 }; const x = M.x - o1.g.hc.position.y - o1.g.hg.position.y * 0.83 - 6; return { S, T: { x: x - 4, z: M.z + 2, vr: PI / 2 }, yta: [[x, M.z], [M.x - 40, M.z]] }; },
      *gor(o1, pl, direkt) {
        const { S, T } = pl; const q = { kr: 0, upp: 0 }; o1.nere = o1.lutar = true; const st = () => STALL.hink(o1, S, q);
        if (direkt) o1.P = st(); else { yield* knana(o1, T, 0.8, 1.6); if (o1.brytS()) { o1.lutar = false; yield* rest(o1, T, 0.8); return; } min(o1, 'kamp'); yield* blanda(o1, st, 1.25); }
        // (det drar ihop sig i magen, men det kommer ingenting. Tittar upp, och ner igen)
        const ggr = 2 + Math.floor(slump(0, 1.99));
        for (let i = 0; i < ggr && !o1.brytS(); i++) {
          min(o1, 'bas'); { const l = slump(3, 6); yield* hall(o1, st, (s) => s > l || o1.brytS()); } if (o1.brytS()) break;
          min(o1, 'vral'); for (let n = 0; n < 2 + (i ? 0 : 1); n++) { const l = slump(0.5, 0.75); yield* hall(o1, (s) => { q.kr = Math.sin(PI * kl(s / l)) ** 1.5; return st(); }, (s) => s > l); } q.kr = 0; min(o1, 'slut');
          if (i < ggr - 1 && slump() < 0.7) { const l = slump(1.4, 2.4); yield* hall(o1, (s) => { q.upp = 0.8 * mjuk(s / 0.7) * (1 - mjuk((s - l) / 0.6)); min(o1, 'bas'); return st(); }, (s) => s > l + 0.6); q.upp = 0; }
        }
        yield* hall(o1, st, (s) => s > 3 || o1.brytS()); o1.nere = false; yield* rest(o1, T, 1.35); o1.lutar = false;
      },
    },
    sack: {
      vikt: 1, nod: 'h2', tar: 'sack', kan: () => SA.finns && !SA.vem && Math.hypot(SA.C.x - MATT.sack.x, SA.C.z - MATT.sack.z) < 5,
      plan(o1) { const M = MATT.sack; const P = STALL.sack(o1, {}, { u: 1 }); const x = (P.f[0].p.x + P.f[1].p.x) / 2; return { S: { x: M.x, z: M.z, vr: 0, y: 0 }, T: { x: x + 2, z: M.z, vr: -PI / 2 }, yta: [[M.x + 40, M.z], [x, M.z]] }; },
      *gor(o1, pl, direkt) {
        const { S, T } = pl; const q = { u: direkt ? 0 : 1 }; const st = () => STALL.sack(o1, S, q); o1.nere = o1.lutar = true;
        if (direkt) o1.P = st(); else {
          min(o1, 'bas'); yield* blanda(o1, st, 1.05); { const l = slump(2.4, 4.6); yield* hall(o1, st, (s) => s > l || o1.brytS()); } min(o1, 'slut');
          // (sjunker en bit i taget)
          for (const [mal, tid, k] of [[0.74, 0.9, mjuk], [0.46, 0.8, mjuk], [0, 0.62, fall]]) { if (o1.brytS()) break; yield* glid(o1, st, q, mal, tid, k); const l = slump(0.5, 1.4); yield* hall(o1, st, (s) => s > l || o1.brytS()); }
        }
        if (!q.u) yield* kvar(o1, S, 'sack', direkt ? lott(14, 28) : slump(12, 24));
        o1.nere = false; min(o1, 'kamp'); yield* glid(o1, st, q, 1, 1.5 * (1 - q.u) + 0.2, mjuk); { const l = slump(0.8, 2); yield* hall(o1, st, (s) => s > l || o1.brytS()); }
        // (rakt upp: dubbelvikt skulle hen slå huvudet i den)
        plats(o1, T); o1.fs = [[-o1.F.w * 0.42, 0, -0.2], [o1.F.w * 0.42, 5, 0.22]]; o1.tramp = null; o1.trampT = 0; o1.framme = null; min(o1, 'bas'); yield* blanda(o1, () => star(o1), 1.1); o1.lutar = false;
      },
    },
  };
  return { PLATSER, kryp, sjunker, viker, vidBollen, bollenKvar };
}
