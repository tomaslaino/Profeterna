// Halvbråken i gymmet (rum-gym.js): ibland, när ett set är slut, tycker den som passade att den sista inte räknas. Då går de
// två ut på mattan och gör upp om det, medan den tredje sätter sig på bänken och väntar på någon som kan passa. Det är aldrig
// på riktigt, och det slutar alltid med att de är vänner igen.
//
//   knuffen     en knuff i bröstet, en tillbaka, och sedan tar de tag i varandra och trycker
//   stirrar     bröst mot bröst och panna mot panna, tills den ena börjar skratta
//   boxas       garden uppe: ett slag i garden, ett i luften och ett i magen
//   tjafs       ett finger i bröstet, det slås bort, och den ena vänder ryggen till
//   avstand     bara när DJ är med: handen mot pannan, och den korta når inte fram
//   sams        en femma, knytnävarna mot varandra eller en klapp på axeln
//
// Till skillnad från det övriga i gymmet är de två inte var för sig: det den ena gör känns hos den andra. Därför räknas båda
// på en gång (rakna), av ett manus som ger order (satt, arm, stot) och inga färdiga ställningar. Kroppen är fjädrar: en knuff
// är fart i bröstet, och fötterna tar själva de steg som behövs för att den inte ska falla (stegen). Huvudena är stora, så de
// skjuts isär när de tar i varandra (isar): det är det som gör att panna mot panna ligger an och inte går igenom.
//
//   brak(G) → { steg(), med(o1), brakar(o1), pagar(), par(), borja(a, b, sort) }

import { gung, mj, rull, vinkel } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
// Minerna som bara behövs här (rum-gym-tungt.js), ritade första gången: arg, och arg med munnen öppen
const MINER = { arg: ['ilska', 'blanga', 'pressad', 0.3, 0], skall: ['ilska', 'blanga', 'vral', 0.45, 0] };
const RADIE = 72; // halva avståndet mellan dem när de står och ser på varandra

// Kroppens fjädrar: hur fort (w) och hur mycket den gungar efter (z, 1: inte alls)
const FJ = {
  d: [7.5, 0.9], vr: [6, 0.95], lut: [9.5, 0.55], vrid: [10, 0.6], sida: [9, 0.6], ner: [10, 0.7], ta: [8, 1], hx: [7, 0.8], hz: [9, 0.6],
  hp: [12, 0.65], hy: [11, 0.8], hr: [9, 0.65], ax: [11, 0.6], skratt: [5, 1], andra: [6, 1],
};

// G: det ur gymmet som behövs (rum-gym.js: brak({ … })).
export function brak(G) {
  const { V, E, THREE, folk, Bk, MATT, TEL, slump, nu, sp, varld, ur, armarna, kopia, hoften, hangande, svang, blanda, hall, star, ga, huvudet, golv, andas, IH, SM, HEJ, TU, OV } = G;
  const C = { x: MATT.matta.x, z: TEL ? 214 : 150 };
  const NAMN = ['brakV', 'brakH'];

  // fas: null, 'samlas' (på väg), 'pagar'. par: [den som börjar, den andra]. ax: hur linjen mellan dem är vriden.
  const BR = { fas: null, par: [], sort: null, forra: null, forraSlut: null, nasta: slump(20, 70), framme: new Set(), klara: new Set(), manus: null, tid: -1, ax: 0, axv: 0, axm: 0, skjut: 0, bandet: null };
  const annan = (o1) => BR.par[BR.par[0] === o1 ? 1 : 0]; const tredje = () => folk.find((x) => !BR.par.includes(x));
  const med = (o1) => Boolean(BR.fas && BR.par.includes(o1) && !BR.klara.has(o1));
  const avbryt = () => IH.bryt() || G.slutar();

  // ---------- kroppen ----------

  const plats = (s, d, ax) => ({ x: C.x + Math.cos(ax) * s * (RADIE - d), z: C.z - Math.sin(ax) * s * (RADIE - d) });
  // (en aning vända mot den som tittar, som på en scen: annars ser man bara nacken på den ena)
  const mot = (s, ax) => ax - (s * Math.PI) / 2 + s * 0.17;
  // k: var fjädrarna är, v: farten, m: dit de ska. s: −1 till vänster och 1 till höger. stans: hur långt fram var fot står.
  function rigg(o1, s) {
    const k = {}; const v = {}; const m = {}; for (const n of Object.keys(FJ)) k[n] = v[n] = m[n] = 0;
    const fot = o1.P.f.map((f) => { const y = 13 + golv(f.p.x, f.p.z); return { p: V(f.p.x, y, f.p.z), vr: o1.vr, steg: null }; });
    return { o1, s, k, v, m, fot, stans: [2, -4], bredd: 0.46, G: golv(o1.x, o1.z), se: 'hen', by: o1.by, bp: o1.bp, bv: [0, 0], arm: [0, 1].map(() => ({ gor: 'hang', t0: nu(), tid: 0, P0: null })), P: kopia(o1.P), nyA: kopia(o1.P).a, puls: 0, ut: 0, oro: slump(0, 9) };
  }
  const satt = (R, m) => Object.assign(R.m, m);
  // Den ena armen eller båda till något annat, på tid (den andra strax efter). x: det sättet behöver.
  function arm(R, gor, tid = 0.35, i = null, x = null) {
    const P0 = kopia(R.P);
    for (const j of i == null ? [0, 1] : [i]) R.arm[j] = { gor, x, t0: nu() + (i == null ? 0.05 * j * tid : 0), tid, P0 };
  }
  const min = (R, namn) => { R.o1.minNu = namn; };
  // En stöt framifrån, k cm bakåt: bröstet först, sedan höften, och fötterna får hinna ikapp.
  function stot(R, k, hogt = 1) { R.m.d -= k; R.v.d -= k * 5.6; R.v.lut -= 0.13 * k * hogt; R.v.hz += k * 1.2 * hogt; R.v.ax += 1.2 * k * hogt; R.v.hp += 0.14 * k * hogt; R.o1.flas = Math.max(R.o1.flas, 0.4); }

  function fjadrar(R, d) {
    for (let n = Math.max(1, Math.ceil(d / 0.0167)), h = d / n; n > 0; n--) for (const [x, [w, z]] of Object.entries(FJ)) { R.v[x] += ((R.m[x] - R.k[x]) * w * w - 2 * z * w * R.v[x]) * h; R.k[x] += R.v[x] * h; }
  }
  // Fötterna: den som är för långt från där den borde vara tar ett steg dit, en i taget. Är det bråttom väntar den andra inte
  // tills den första är nere.
  function stegen(R, d) {
    const { o1, s } = R; const F = o1.F; const vr = mot(s, BR.axm) + R.m.vr; const q = plats(s, R.m.d - BR.skjut, BR.axm);
    const hem = R.fot.map((f, j) => { const x = sp(j) * F.w * R.bredd; const z = R.stans[j]; return { x: q.x + x * Math.cos(vr) + z * Math.sin(vr), z: q.z - x * Math.sin(vr) + z * Math.cos(vr), vr: vr + sp(j) * (0.2 + 0.12 * R.bredd) }; });
    const fel = R.fot.map((f, j) => Math.hypot(f.p.x - hem[j].x, f.p.z - hem[j].z) + 22 * Math.abs(vinkel(f.vr, hem[j].vr)));
    const iLuft = R.fot.findIndex((f) => f.steg);
    if (iLuft < 0 || (R.fot[iLuft].steg.u > 0.62 && fel[1 - iLuft] > 16)) {
      // (den som är längst bort; är det lika den som är bakom åt det hållet)
      const l = [0, 1].filter((j) => !R.fot[j].steg && fel[j] > 5.5).sort((a, b) => fel[b] + (R.v.d < 0 ? -0.4 : 0.4) * R.stans[b] - fel[a] - (R.v.d < 0 ? -0.4 : 0.4) * R.stans[a]);
      if (l.length) { const f = R.fot[l[0]]; const lang = fel[l[0]]; f.steg = { x: f.p.x, y: f.p.y, z: f.p.z, vr: f.vr, mal: { ...hem[l[0]] }, u: 0, tid: Math.max(0.2, 0.34 - 0.0035 * lang), hog: 2.2 + Math.min(9, 0.2 * lang) }; }
    }
    return R.fot.map((f, j) => {
      let lyft = 0; let v = 0.5 * mjuk(R.k.ta);
      if (f.steg) {
        const S = f.steg; S.u = Math.min(1, S.u + d / S.tid); const w = mj(S.u); const h = S.mal; const e = (1 - Math.exp(-d * 11)) * (1 - S.u); h.x += (hem[j].x - h.x) * e; h.z += (hem[j].z - h.z) * e; h.vr += vinkel(h.vr, hem[j].vr) * e;
        f.p.set(lerp(S.x, h.x, w), lerp(S.y, 13 + golv(h.x, h.z), w), lerp(S.z, h.z, w)); f.vr = S.vr + vinkel(S.vr, h.vr) * w;
        const b = Math.sin(Math.PI * S.u) ** 1.2; lyft = S.hog * b; v += 0.26 * b * (1 - 0.8 * S.u); if (S.u >= 1) f.steg = null;
      }
      const [ff, fu] = rull(v);
      return { p: V(f.p.x + ff * Math.sin(f.vr), f.p.y + fu + lyft, f.p.z + ff * Math.cos(f.vr)), q: E(v, f.vr, 0, 'YXZ') };
    });
  }
  // höften aldrig högre än att båda benen räcker ner (mjukt, så att den inte knycker till vid gränsen)
  function hoften1(R, p, S, f) {
    const { o1 } = R; const L = (o1.th + o1.sh) * 0.992; const c = Math.cos(S.vr); const s = Math.sin(S.vr); let y = p.hoft[0];
    f.forEach((x, j) => { const a = (p.hx || 0) + sp(j) * o1.F.w * 0.4; const dx = S.x + a * c + p.hoft[1] * s - x.p.x; const dz = S.z - a * s + p.hoft[1] * c - x.p.z; const nar = x.p.y - S.y + Math.sqrt(Math.max(400, L * L - dx * dx - dz * dz)); const e = nar - y; y = (y + nar - Math.hypot(e, 3)) / 2; });
    return y;
  }
  // Ställningen utan armarna: p i platsens axlar, och S (platsen).
  function kroppen(R, d) {
    const { o1, s, k } = R; const F = o1.F; const a = andas(o1); const t = nu(); fjadrar(R, d);
    const q = plats(s, k.d - BR.skjut, BR.ax); const vr = mot(s, BR.ax) + k.vr; R.G += (golv(q.x, q.z) - R.G) * (1 - Math.exp(-d * 12)); const S = { x: q.x, z: q.z, vr, y: R.G };
    const f = stegen(R, d); const ha = k.skratt * Math.abs(Math.sin(t * 11.5 + R.oro)); const w = gung(t * 0.9 + R.oro);
    const p = {
      hoft: [o1.hoft - 1.4 - k.ner + 7 * mjuk(k.ta) - 0.8 * ha, k.hz - 15 * k.lut], hx: k.hx + 0.8 * w, lut: 0.02 + k.lut + 0.012 * a + 0.05 * o1.flas - 0.035 * ha, vrid: k.vrid, sida: k.sida - 0.004 * w, hv: -0.5 * k.vrid, hl: -0.4 * k.sida,
      ax: k.ax + 0.8 * a * (1 + o1.flas) + 3.4 * ha, huvud: [0, 0, 0], fot: [[0, 0], [0, 0]], kna: [V(-0.42, 0.1, 1), V(0.42, 0.1, 1)], armar: [],
    };
    TU.trott(o1, p); p.hoft[0] = hoften1(R, p, S, f);
    for (const i of [0, 1]) svang(o1, i, 0.05 + 0.02 * w, 0.22 + 0.03 * a);
    p.sv = o1.sv; R.p = p; R.S = S; R.f = f; R.ha = ha;
  }
  function hel(R) { R.P = varld(R.p, R.S, R.o1.F); R.P.f = R.f; }
  // Huvudet: mot den andra (eller dit hen ser), och det fjädrarna gör till.
  const blickQ = new THREE.Quaternion();
  function halsen(R, d) {
    R.ut += ((R.se === 'hen' ? 1 : 0) - R.ut) * (1 - Math.exp(-d * 5));
    const { o1, k, P } = R; const F = o1.F; const q = V(0, F.torso + F.neck + 50, 0).applyQuaternion(P.q).add(P.h); const B = RI.get(annan(o1)); const x = R.se;
    const m = x === 'hen' ? V(0, B.o1.F.torso + B.o1.F.neck + 50, 0).applyQuaternion(B.P.q).add(B.P.h) : x === 'oss' ? G.MOT_EN.clone() : x === 'ner' ? V(0, 0, 60).applyQuaternion(P.q).add(P.h) : x;
    m.sub(q).applyQuaternion(blickQ.copy(P.q).invert()); const w = 15; const mal = [kl(Math.atan2(m.x, m.z), -1.1, 1.1), kl(-Math.atan2(m.y, Math.hypot(m.x, m.z)), -0.5, 0.55)];
    for (let n = Math.max(1, Math.ceil(d / 0.0167)), h = d / n; n > 0; n--) { R.bv[0] += ((mal[0] - R.by) * w * w - 1.9 * w * R.bv[0]) * h; R.by += R.bv[0] * h; R.bv[1] += ((mal[1] - R.bp) * w * w - 1.9 * w * R.bv[1]) * h; R.bp += R.bv[1] * h; }
    P.hu.copy(E(R.bp + k.hp - 0.1 * R.ha, R.by + k.hy + 0.2 * R.s * R.ut, k.hr + 0.05 * k.skratt * Math.sin(nu() * 3 + R.oro), 'YXZ'));
  }
  // Skjuter isär dem där huvudena, eller ett huvud och ett bröst, tar i varandra.
  const klotet = (R) => {
    const { P, o1 } = R; const F = o1.F; const g = o1.g; const q = P.q.clone().multiply(P.hu);
    return [{ c: g.hc.position.clone().applyQuaternion(P.hu).add(g.hg.position).applyQuaternion(P.q).add(P.h), a: V(F.head.rx, F.head.ry, F.head.rz), q }, { c: V(0, F.torso * 0.5, 0).applyQuaternion(P.q).add(P.h), a: V(F.w * 0.98, F.torso * 0.56, F.depth), q: P.q }];
  };
  const stod = (K, n) => { const l = n.clone().applyQuaternion(blickQ.copy(K.q).invert()); return Math.hypot(l.x * K.a.x, l.y * K.a.y, l.z * K.a.z); };
  // (BR.skjut: hur långt bakåt var och en är knuffad av det. Det går fort in och långsamt tillbaka, men aldrig i ett ryck)
  function isar(A, B, d) {
    const a = klotet(A); const b = klotet(B); let over = -99;
    for (const [x, y] of [[a[0], b[0]], [a[0], b[1]], [a[1], b[0]]]) {
      const v = y.c.clone().sub(x.c); const l = v.length(); v.divideScalar(l || 1);
      // (så långt isär längs golvet att de går fria, fast de inte är lika långa)
      over = Math.max(over, (stod(x, v) + stod(y, v) - l + 0.6) / Math.max(0.5, Math.hypot(v.x, v.z)));
    }
    const m = Math.max(0, BR.skjut + over / 2); const nytt = BR.skjut + (m - BR.skjut) * (1 - Math.exp(-d * (m > BR.skjut ? 34 : 6))); const k = nytt - BR.skjut; if (Math.abs(k) < 0.01) return; BR.skjut = nytt;
    for (const R of [A, B]) { const hu = R.P.hu; R.S.x += Math.cos(BR.ax) * R.s * k; R.S.z -= Math.sin(BR.ax) * R.s * k; R.p.hoft[0] = hoften1(R, R.p, R.S, R.f); hel(R); R.P.hu.copy(hu); }
  }

  // ---------- armarna ----------

  // En punkt i rummet, eller en riktning, i platsens axlar
  const hit = (R, w) => { const x = w.x - R.S.x; const z = w.z - R.S.z; const c = Math.cos(R.S.vr); const s = Math.sin(R.S.vr); return V(x * c - z * s, w.y - R.S.y, x * s + z * c); };
  const pa = (R, x, y, z) => hit(R, V(x, y, z).applyQuaternion(R.P.q).add(R.P.h));
  const axeln = (R, i) => ur(R.p, sp(i) * R.o1.F.w * 0.88, R.o1.F.torso - 10, 0);
  const takt = (R, u) => 0.5 + 0.34 * Math.sin(u * 7.1 + R.oro) + 0.26 * Math.sin(u * 11.3 + R.oro * 2);
  // En öppen hand med flatan mot punkten T: fingrarna åt y, handryggen åt z
  const flata = (R, T, y, z, ut = 0.7) => { const q = R.o1.F.arm; y.normalize(); return { hand: 'vila', p: T.clone().addScaledVector(y, -q * 1.35).addScaledVector(z.clone().normalize(), q * ut), y, z }; };
  // En näve som slår mot punkten T, med underarmen bakom
  const nave = (R, i, T, ute = 9) => { const n = T.clone().sub(axeln(R, i)).normalize(); return { hand: 'grepp', p: T.clone().addScaledVector(n, -ute), y: V(1, 0.15 * sp(i), 0), z: n.multiplyScalar(-1), pole: V(sp(i), -0.75, -0.2) }; };
  // Mitten mellan dem, så högt som båda når (h: över eller under den lägre axeln)
  const mitten = (R, h) => { const B = RI.get(annan(R.o1)); const y = Math.min(...[R, B].map((x) => x.P.h.y + x.o1.F.torso - 10)) + h; const c = R.P.h.clone().add(B.P.h).multiplyScalar(0.5); return hit(R, V(c.x, y, c.z + 6)); };

  // Sätten: (R, i, u, x) → armen i platsens axlar. u: sekunder in i det. B: den andra.
  const SATT = {
    hang: (R, i) => hangande(R.p, R.o1.F, i, R.o1.sv[i].a, R.o1.sv[i].b),
    sidan: (R, i) => hoften(R.p, R.o1.F, i),
    kors: (R, i) => { const F = R.o1.F; const s = sp(i); return { hand: 'vila', p: ur(R.p, -s * F.w * (i ? 0.34 : 0.4), F.torso * (i ? 0.6 : 0.5), F.depth + (i ? 18 : 7)), y: V(-s, i ? 0.12 : 0.3, i ? -0.25 : -0.1), z: V(0, 0.2, 1), pole: V(s * 0.9, -0.8, 0.35) }; },
    // nävarna längs sidorna och armarna en bit ut: gör sig stor
    stor: (R, i) => { const F = R.o1.F; const s = sp(i); return { hand: 'grepp', p: ur(R.p, s * (F.w + 21), 6 + 1.5 * Math.sin(nu() * 5 + i), 7), y: V(0.2 * s, 0.1, 1), pole: V(s, 0.25, -0.6) }; },
    // vad då? händerna ut och upp, i takt med orden
    ut: (R, i, u) => { const F = R.o1.F; const s = sp(i); const b = takt(R, u); return { hand: 'vila', p: ur(R.p, s * (F.w * 0.98 + 9 * b), F.torso * 0.45 + 9 * b, F.depth + 24 + 4 * b), y: V(s * (0.35 + 0.3 * b), 0.2, 1), z: V(s * 0.45, -0.85, 0.15), pole: V(s * 0.6, -1, -0.3) }; },
    // kom då: fingrarna vinkar, båda händerna
    locka: (R, i, u) => lockar(R.p, R.o1.F, i, u),
    // laddar: flatorna framför bröstet
    sats: (R, i) => { const F = R.o1.F; const s = sp(i); return { hand: 'vila', p: ur(R.p, s * F.w * 0.62, F.torso * 0.52, F.depth + 13), y: V(-s * 0.1, 1, 0.15), z: V(0, 0.1, -1), pole: V(s, -0.6, -0.35) }; },
    // båda flatorna i bröstet på den andra
    tryck: (R, i) => { const B = RI.get(annan(R.o1)); const F = B.o1.F; const s = sp(i); const y = kl((R.P.h.y + R.o1.F.torso - 16 - B.P.h.y) / F.torso, 0.4, 0.88) * F.torso; return { ...flata(R, pa2(R, B, -s * F.w * 0.4, y, F.depth * 0.93), V(s * 0.12, 1, 0.1), V(0, 0, -1)), pole: V(s, -0.55, -0.1) }; },
    // tar tag i axlarna på den andra, så högt hen når; är det för långt dit håller hen i armen i stället
    tag: (R, i) => {
      const B = RI.get(annan(R.o1)); const F = B.o1.F; const s = sp(i); const y = Math.min(F.torso - 13, R.P.h.y + R.o1.F.torso + 16 - B.P.h.y); const T = pa2(R, B, -s * (F.w + 1), y, F.depth * 0.25); const ax = axeln(R, i); const l = T.distanceTo(ax) / R.o1.lenM;
      const w = mjuk((l - 0.98) / 0.16); if (w > 0) { const U = pa2(R, B, -s * F.w * 0.88, F.torso - 10, 0); const H = hit(R, B.nyA[1 - i].p); const q = kl(1 - (R.o1.lenM * 0.84) / Math.max(1, U.distanceTo(ax)), 0.2, 0.8); T.lerp(U.lerp(H, q).add(V(s * 6, -7, 0)), w); }
      return { ...flata(R, T, V(-s * 0.15, 0.2, 1), V(s, lerp(0.35, -0.5, w), 0)), pole: V(s, -0.5, -0.1) };
    },
    // slängs upp och ut när hen blir knuffad
    flax: (R, i, u) => { const F = R.o1.F; const s = sp(i); return { hand: 'vila', p: ur(R.p, s * (F.w + 18), F.torso * 0.74 - 14 * mjuk(u - 0.2), F.depth + 26), y: V(s * 0.55, 0.65, 0.6), z: V(s * 0.45, 0.2, -0.8), pole: V(s, -0.5, -0.2) }; },
    // garden
    gard: (R, i, u) => { const F = R.o1.F; const s = sp(i); const g = Math.sin(nu() * 7.3 + R.oro + i * 1.9); return { hand: 'grepp', p: ur(R.p, s * F.w * 0.4, F.torso * 0.8 + 2.2 * g, F.depth + (i === (R.s < 0 ? 0 : 1) ? 31 : 38) + 1.5 * g), y: V(-s * 0.3, 1, 0.25), z: V(s * 0.4, -0.75, -0.55), pole: V(s * 0.8, -1, 0) }; },
    // ett slag: x.mal 'gard' (nävarna på den andra), 'mage' eller 'luft' (över axeln, där huvudet nyss var)
    slag: (R, i, u, x) => {
      const B = RI.get(annan(R.o1)); const F = B.o1.F; const s = sp(i);
      if (x.mal === 'mage') return nave(R, i, pa2(R, B, -s * 6, Math.min(F.torso * 0.42, R.P.h.y + R.o1.F.torso * 0.66 - B.P.h.y), F.depth));
      if (x.mal === 'gard') return nave(R, i, hit(R, B.nyA[0].p.clone().add(B.nyA[1].p).multiplyScalar(0.5)), 13);
      return nave(R, i, pa2(R, B, x.sida * (F.w * 0.86), F.torso + 20, F.depth + 6), 4);
    },
    // garden högt och tätt, där slaget tar (framför ansiktet, om den andra är mycket längre)
    skydd: (R, i) => { const F = R.o1.F; const s = sp(i); const h = hogre(annan(R.o1), R.o1); return { hand: 'grepp', p: ur(R.p, s * 9.5, F.torso * 0.8 + 2 * i + 30 * h, F.depth + 36 + 15 * h), y: V(-s * 0.12, 1, 0.1), z: V(s * 0.5, -0.75, -0.45), pole: V(s * 0.8, -1, 0.1) }; },
    mage: (R, i) => { const F = R.o1.F; const s = sp(i); return { hand: 'vila', p: ur(R.p, s * F.w * 0.52, F.torso * (0.3 + 0.07 * i), F.depth + 7), y: V(-s, 0.05, 0.12), z: V(0, 0.1, 1), pole: V(s, -0.35, 0) }; },
    // pekfingret i bröstet på den andra; x.puls: när det trycks till
    peka: (R, i) => {
      const B = RI.get(annan(R.o1)); const F = B.o1.F; const s = sp(i); const q = R.o1.F.arm; const y = kl((R.P.h.y + R.o1.F.torso - 20 - B.P.h.y) / F.torso, 0.42, 0.74) * F.torso; pekhand(R.o1, i);
      const T = pa2(R, B, -s * 5, y, F.depth); const n = T.clone().sub(axeln(R, i)).normalize(); return { hand: 'tecken', p: T.addScaledVector(n, -q * 4.3 - 17 * (1 - R.puls)), y: n, z: V(s * 0.45, 0.9, 0), pole: V(s * 0.8, -0.9, -0.1) };
    },
    // slår bort den andras hand: en sväng in och neråt
    bort: (R, i, u) => { const F = R.o1.F; const s = sp(i); const w = mj(u / 0.26); return { hand: 'vila', p: ur(R.p, s * lerp(F.w * 1.05, 2, w), F.torso * lerp(0.78, 0.4, w), F.depth + 30 - 6 * w), y: V(-s * lerp(0.1, 0.9, w), lerp(0.7, -0.35, w), 0.6), z: V(s * lerp(0.9, 0.2, w), 0.35, -0.2), pole: V(s, -0.7, 0) }; },
    // äsch: handen upp och ner åt sidan
    asch: (R, i, u) => { const F = R.o1.F; const s = sp(i); const w = mj((u - 0.12) / 0.34); return { hand: 'vila', p: ur(R.p, s * (F.w * 0.8 + 14 * w), F.torso * lerp(0.86, 0.36, w), F.depth + 30 - 6 * w), y: V(s * 0.2, lerp(0.95, -0.35, w), lerp(0.3, 0.9, w)), z: V(0, lerp(0.1, 0.95, w), lerp(-1, 0.3, w)), pole: V(s, -0.6, -0.2) }; },
    // flatan mot pannan på den andra, med armen nästan rak
    panna: (R, i) => { const B = RI.get(annan(R.o1)); const K = klotet(B)[0]; const c = hit(R, K.c); const v = axeln(R, i).sub(c); v.y = Math.max(v.y, 26); v.normalize(); const w = v.clone().applyAxisAngle(V(0, 1, 0), R.S.vr); return { ...flata(R, c.addScaledVector(v, stod(K, w)), V(0, 1, 0).addScaledVector(v, -v.y), v, 0.66), pole: V(sp(i), -0.7, 0) }; },
    // vevar med nävarna i luften
    veva: (R, i, u) => { const F = R.o1.F; const s = sp(i); const v = -(u * 10.5 + i * Math.PI); return { hand: 'grepp', p: ur(R.p, s * F.w * (0.78 - 0.12 * Math.cos(v)), F.torso - 18 + 27 * Math.sin(v), F.depth + 27 + 23 * Math.cos(v)), y: V(1, 0.1 * s, 0), pole: V(s, -0.4, -0.2) }; },
    // fnyser åt det hela: knogarna mot bröstet, borstar av sig
    borstar: (R, i, u) => { const F = R.o1.F; const s = sp(i); const g = Math.sin(u * 13); return { hand: 'vila', p: ur(R.p, -s * F.w * 0.18 + s * 5 * g, F.torso * 0.64 - 3 * g, F.depth + 8), y: V(-s * 0.9, 0.3, 0.05), z: V(0, 0.15, 1), pole: V(s, -0.8, 0.3) }; },
    // femman och knytnävarna: x.nar (0–1) är hur nära händerna är varandra
    femma: (R, i) => { const T = mitten(R, 30); return { ...flata(R, T.add(V(0, 5 * (1 - R.nar), -24 * (1 - R.nar))), V(sp(i) * 0.1, 1, 0.1 - 0.3 * (1 - R.nar)), V(0, 0, -1), 0.62), pole: V(sp(i), -0.6, -0.2) }; },
    nave: (R, i) => { const T = mitten(R, -16); return { ...nave(R, i, T.add(V(0, 0, -17 * (1 - R.nar))), 12.5), y: V(0.25 * sp(i), 1, 0) }; },
    // klappar den andra på axeln (så högt hen når)
    klapp: (R, i, u) => { const B = RI.get(annan(R.o1)); const F = B.o1.F; const s = sp(i); const y = Math.min(F.torso - 3, R.P.h.y + R.o1.F.torso + 22 - B.P.h.y); const k = Math.abs(Math.sin(u * 7.5)) * 11 * mjuk((1.5 - u) * 3); return { ...flata(R, pa2(R, B, -s * F.w * 0.86, y, 4).add(V(s * 0.45 * k, 0.9 * k, 0)), V(-s * 0.1, 0.05, 1), V(s * 0.5, 0.9, 0)), pole: V(s, -0.5, -0.1) }; },
    // klappar den korta på huvudet
    hjassa: (R, i, u, x) => { const B = RI.get(annan(R.o1)); const K = klotet(B)[0]; const c = hit(R, K.c); const v = axeln(R, i).sub(c).setY(0).normalize().multiplyScalar(0.74).add(V(0, 0.68, 0)); const w = v.clone().applyAxisAngle(V(0, 1, 0), R.S.vr); const k = Math.abs(Math.sin(u * 7)) * 11 * mjuk((1.4 - u) * 3); return { ...flata(R, c.addScaledVector(v, stod(K, w) + k + 26 * x.upp).add(V(sp(i) * 30 * x.upp, 0, 0)), V(0, 0.74, 0.68), v, 0.66), pole: V(sp(i), -0.5, 0) }; },
  };
  // hur mycket längre a är än b (0–1)
  const hogre = (a, b) => kl((a.hoft + a.F.torso - b.hoft - b.F.torso) / 65);
  const pa2 = (R, B, x, y, z) => hit(R, V(x, y, z).applyQuaternion(B.P.q).add(B.P.h));
  function lockar(p, F, i, u) { const s = sp(i); const b = 0.5 - 0.5 * Math.cos(u * 8.4 + i * 0.5); return { hand: 'vila', p: ur(p, s * F.w * 0.86, F.torso * 0.46 + 4 * b, F.depth + 27 - 5 * b), y: V(s * 0.12, 0.15 + 1.25 * b, 1 - 0.75 * b), z: V(s * 0.3, -1 + 0.65 * b, 0.25 + 0.75 * b), pole: V(s * 0.7, -1, -0.3) }; }
  // De som sträcker sig efter den andra: med armen så lång den är
  const TAR = new Set(['tryck', 'tag', 'slag', 'peka', 'panna', 'femma', 'nave', 'klapp', 'hjassa']);
  // Handen med fingrar (tecken, som i rum-gym-klick.js): pekfingret rakt och resten knutet.
  const PEK = { f: [0, 1, 1, 1], sp: [0, 0, 0, 0], tu: [-0.62, 0.5, -0.72], tb: 0.55 };
  function pekhand(o1, i) {
    const H = o1.arm[i].H; if (!H.tecken) { H.tecken = G.v.fingerHand(o1.F.arm, o1.g.hud, o1.g.fig, sp(i)); H.tecken.traverse((k) => { if (k.isMesh) k.castShadow = k.receiveShadow = true; }); }
    H.tecken.scale.setScalar(1.12); G.v.fingrar(H.tecken, PEK);
  }
  function armarna1(R) {
    const { o1, P } = R; const hu = P.hu;
    R.p.armar = R.arm.map((a, i) => ({ ...(TAR.has(a.gor) ? { l: o1.alM } : {}), ...SATT[a.gor](R, i, Math.max(0, nu() - a.t0), a.x) })); const M = varld(R.p, R.S, o1.F); M.f = R.f; M.hu = hu;
    const ut = M.a.map((m, i) => { const a = R.arm[i]; const u = a.tid ? (nu() - a.t0) / a.tid : 1; if (u >= 1 || !a.P0) return m; const e = mj(u); const X = { h: M.h, q: M.q }; armarna(a.P0, M, X, e, e); return X.a[i]; });
    R.P = M; R.nyA = ut;
  }

  // ---------- båda på en gång ----------

  const RI = new Map();
  function rakna() {
    if (BR.tid === nu()) return; const d = Math.min(0.1, G.dt()); BR.tid = nu();
    if (BR.manus && avbryt() && !BR.slutar) { BR.slutar = true; BR.manus = lugna(); }
    if (BR.manus && BR.manus.next().done) { BR.manus = null; BR.fas = 'klart'; }
    BR.axv += ((BR.axm - BR.ax) * 9 - 5.4 * BR.axv) * d; BR.ax += BR.axv * d;
    const [A, B] = BR.par.map((o1) => RI.get(o1));
    for (const R of [A, B]) { kroppen(R, d); hel(R); } for (const R of [A, B]) halsen(R, d);
    isar(A, B, d);
    // (den som blir hållen i pannan stannar där armen tar slut)
    for (const R of [A, B]) armarna1(R);
    for (const R of [A, B]) { R.P.a = R.nyA; const o1 = R.o1; o1.x = R.S.x; o1.z = R.S.z; o1.vr = R.S.vr; o1.mal = [o1.x, o1.z]; }
  }

  // ---------- manusen ----------

  function* vanta(s, f) { const fr = nu(); while (nu() - fr < s) { if (f) f(nu() - fr); yield; } }
  // den som pratar: munnen öppen och stängd, i takt med orden
  const pratar = (R) => () => { min(R, takt(R, nu()) > 0.52 ? 'skall' : 'arg'); };
  function* knuff(A, B, k) {
    arm(A, 'sats', 0.24); satt(A, { lut: -0.05, ner: 3, hp: 0.05 }); min(A, 'arg'); yield* vanta(0.27);
    arm(A, 'tryck', 0.13); satt(A, { lut: 0.34, ner: 5, d: A.m.d + 14 }); A.v.lut += 2; A.v.d += 60; yield* vanta(0.12);
    stot(B, k); arm(B, 'flax', 0.2); min(B, 'skall'); yield* vanta(0.13);
    arm(A, 'ut', 0.42); satt(A, { lut: -0.04, ner: 0, d: A.m.d - 14 });
  }
  function* knuffen(A, B) {
    const gor = pratar(A); arm(A, 'ut', 0.4); arm(B, 'sidan', 0.5); satt(B, { lut: -0.05, hp: -0.08 }); min(B, 'arg'); yield* vanta(1.3, gor);
    yield* knuff(A, B, 38); satt(B, { lut: 0 }); yield* vanta(0.5, gor);
    // (ser ner på bröstet där det tog, borstar av sig, och kommer tillbaka)
    B.se = 'ner'; min(B, 'arg'); arm(B, 'borstar', 0.35, 1); arm(B, 'hang', 0.4, 0); yield* vanta(0.95); B.se = 'hen'; min(A, 'arg');
    satt(B, { d: B.m.d + 38, lut: 0.08 }); arm(B, 'hang', 0.3); arm(A, 'stor', 0.4); yield* vanta(0.45);
    yield* knuff(B, A, 42); yield* vanta(0.45, pratar(B));
    satt(A, { d: A.m.d + 45, lut: 0.1 }); arm(A, 'hang', 0.3); yield* vanta(0.35);
    // Och så tar de tag i varandra och trycker, runt mattan.
    arm(A, 'tag', 0.3); arm(B, 'tag', 0.34); const R1 = BR.ax; const h = slump() < 0.5 ? 1 : -1;
    for (const R of [A, B]) { satt(R, { lut: 0.26, ner: 9, hp: -0.12 }); R.stans = [16, -20]; R.bredd = 0.56; min(R, 'arg'); }
    A.m.hr = 0.16; B.m.hr = 0.16; const d0 = [A.m.d, B.m.d];
    yield* vanta(slump(2.6, 3.4), (s) => { const x = 13 * Math.sin(s * 2.7) + 4 * Math.sin(s * 6.1); A.m.d = d0[0] + 7 + x; B.m.d = d0[1] + 7 - x; BR.axm = R1 + h * 0.42 * Math.sin(kl(s / 3, 0, 1.2) * 2.6); min(x > 6 ? A : B, 'bit'); min(x > 6 ? B : A, 'arg'); for (const R of [A, B]) { R.m.lut = 0.26 + 0.03 * Math.sin(s * 9 + R.s); R.o1.flas = Math.max(R.o1.flas, kl(s / 4)); } });
    for (const R of [A, B]) { satt(R, { lut: 0.02, ner: 0, hp: 0, hr: 0, d: 0 }); R.stans = [2, -4]; R.bredd = 0.46; } BR.axm = R1; arm(A, 'hang', 0.5); arm(B, 'hang', 0.55);
    yield* vanta(0.45); yield* skrattar(A, B);
  }
  function* stirrar(A, B) {
    min(A, 'arg'); min(B, 'arg'); arm(A, 'stor', 0.5); satt(A, { d: 8, lut: -0.13, hp: -0.06 }); yield* vanta(0.7);
    arm(B, 'stor', 0.5); satt(B, { d: 8, lut: -0.13, hp: -0.06 }); yield* vanta(0.75);
    // Fram tills det tar i: den korta på tå, och den långa böjer sig ner.
    const lang = hogre(A.o1, B.o1) > 0 ? A : B; const kort = lang === A ? B : A; const olika = hogre(lang.o1, kort.o1);
    satt(lang, { d: 16, lut: 0.1 + 0.2 * olika, ner: 3 + 7 * olika, hp: 0.05 }); satt(kort, { d: 16, lut: 0.1, ta: 0.35 + 0.65 * olika, hp: -0.1 * olika });
    for (const R of [A, B]) R.stans = [10, -12];
    const L = slump(2.8, 4); yield* vanta(L, (s) => { const x = 6 * Math.sin(s * 3.1) + 3 * Math.sin(s * 7.3); A.m.d = 18 + x; B.m.d = 18 - x; A.m.hr = 0.05 * Math.sin(s * 2.3); B.m.hr = -0.05 * Math.sin(s * 2.3 + 0.6); if (s > L * 0.55) B.m.ax = 2 + 2 * Math.sin(s * 24); });
    // (den ena försöker hålla sig, men det går inte)
    min(B, 'skratt'); B.m.ax = 0; satt(B, { skratt: 1, lut: -0.1, hp: 0.05, d: 0, ta: 0, ner: 0, hr: 0 }); arm(B, 'mage', 0.45); yield* vanta(0.65);
    satt(A, { lut: 0, ta: 0, ner: 0, d: 0, hr: 0, hp: 0 }); arm(A, 'sidan', 0.5); for (const R of [A, B]) R.stans = [2, -4]; yield* vanta(0.35);
    yield* skrattar(A, B, B);
  }
  function* boxas(A, B) {
    const fr = nu(); const gard = (R) => { arm(R, 'gard', 0.4); R.stans = [R.s < 0 ? 12 : -14, R.s < 0 ? -14 : 12]; R.bredd = 0.5; satt(R, { lut: 0.1, ner: 6, d: 2, hp: 0.08, vrid: -0.12 * R.s }); min(R, 'arg'); };
    // (dansar på stället: gungar i knäna och åt sidorna, var och en i sin takt)
    const dansar = () => { const s = nu() - fr; for (const R of [A, B]) { R.m.ner = 6 + 3.2 * Math.sin(s * 8.2 + R.oro); R.m.hx = 6 * Math.sin(s * 3.3 + R.oro * 1.7); R.m.sida = -0.05 * Math.sin(s * 3.3 + R.oro * 1.7); R.m.d = 2 + 5 * Math.sin(s * 1.9 + (R === A ? 0 : 2.5)); } BR.axm = 0.3 * Math.sin(s * 0.8) * mjuk(s); };
    gard(A); yield* vanta(0.35); gard(B); yield* vanta(1.1, dansar);
    const fram = (R) => (R.s < 0 ? 0 : 1);
    // slår med handen i: ut, och tillbaka i garden
    const slar = function* (R, i, x, nar) { const h = hogre(R.o1, annan(R.o1)); arm(R, 'slag', 0.13, i, x); R.m.vrid = sp(i) * -0.3; R.m.lut = 0.2 + 0.16 * h; R.m.ner += 9 * h; yield* vanta(0.12); if (nar) nar(); yield* vanta(0.06); arm(R, 'gard', 0.26, i); R.m.vrid = -0.12 * R.s; R.m.lut = 0.1; };
    // två i garden
    arm(B, 'skydd', 0.2); yield* vanta(0.18, dansar); for (const i of [fram(A), 1 - fram(A)]) { yield* slar(A, i, { mal: 'gard' }, () => { B.v.lut -= 0.9; B.v.ax += 14; B.v.d -= 20; }); yield* vanta(0.1, dansar); }
    arm(B, 'gard', 0.3); yield* vanta(slump(0.6, 1), dansar);
    // ett i luften: hen duckar undan
    { const v = slump() < 0.5 ? -1 : 1; satt(A, { sida: 0.34 * v, hx: -16 * v, ner: 19, hr: 0.12 * v }); yield* vanta(0.07); yield* slar(B, 1 - fram(B), { mal: 'luft', sida: v }); yield* vanta(0.16); satt(A, { hr: 0 }); }
    yield* vanta(slump(0.5, 0.8), dansar);
    // och ett i magen
    A.m.d = 14; yield* vanta(0.14); yield* slar(A, 1 - fram(A), { mal: 'mage' }, () => { stot(B, 13, -1.6); B.v.ner += 60; });
    arm(B, 'mage', 0.2); min(B, 'skall'); satt(B, { lut: 0.52, ner: 12, hp: 0.2, sida: 0, hx: 0, vrid: 0 }); B.stans = [4, -6]; A.m.d = 0; yield* vanta(0.75, () => { A.m.ner = 6 + 3 * Math.sin(nu() * 8.2); });
    // (var det så hårt? händerna ner, fram för att se efter)
    arm(A, 'ut', 0.45); satt(A, { ner: 3, lut: 0.17, d: 4, vrid: 0, hx: 0, sida: 0, hp: 0.05 }); A.stans = [2, -4]; min(A, 'bas'); yield* vanta(0.85);
    // Nej då: upp igen med ett skratt.
    B.m.skratt = 1; min(B, 'skratt'); satt(B, { lut: 0, ner: 0, hp: -0.05, d: 0 }); BR.axm = 0; A.bredd = B.bredd = 0.46; yield* vanta(0.55); satt(A, { lut: 0, ner: 0, d: 0, hp: 0 });
    yield* skrattar(A, B, B);
  }
  function* tjafs(A, B) {
    arm(B, 'kors', 0.55); min(B, 'arg'); satt(B, { lut: -0.05, hp: -0.06 }); const i = A.s < 0 ? 0 : 1; arm(A, 'peka', 0.42, i); arm(A, 'sidan', 0.45, 1 - i); satt(A, { lut: 0.13, d: 6 }); min(A, 'arg'); A.puls = 0; yield* vanta(0.55, pratar(A));
    // tre gånger i bröstet, och hen ger efter lite för varje
    for (let n = 0; n < 3; n++) { yield* vanta(0.11, (s) => { A.puls = mjuk(s / 0.09); }); A.puls = 1; B.v.lut -= 0.9; B.v.hz -= 22; A.v.lut += 0.4; yield* vanta(0.3, (s) => { A.puls = 1 - mjuk((s - 0.04) / 0.2); pratar(A)(); }); }
    // slår bort handen
    const j = B.s < 0 ? 1 : 0; arm(B, 'bort', 0.12, j); arm(B, 'hang', 0.35, 1 - j); B.m.vrid = sp(j) * -0.25; min(B, 'skall'); yield* vanta(0.2); arm(A, 'flax', 0.2, i); A.v.vrid += sp(i) * 2.6; yield* vanta(0.22);
    // och så pratar båda på en gång
    arm(A, 'ut', 0.35); arm(B, 'ut', 0.35); satt(B, { vrid: 0, lut: 0.1, d: 4 }); const L = slump(1.5, 2.1); yield* vanta(L, () => { pratar(A)(); pratar(B)(); A.m.hy = 0.12 * Math.sin(nu() * 8); B.m.hp = 0.05 * Math.sin(nu() * 7); });
    A.m.hy = B.m.hp = 0;
    // Äsch: vänder ryggen till, åt en så att man ser det.
    arm(B, 'asch', 0.2, j); min(B, 'arg'); yield* vanta(0.5); B.se = 'oss'; satt(B, { vr: B.s * 1.75, d: 0, lut: 0 }); arm(B, 'kors', 0.6); arm(A, 'sidan', 0.5); min(A, 'arg'); satt(A, { lut: 0, d: 0 }); yield* vanta(1.5);
    // (kom igen nu: slår ut med händerna, och hen sneglar över axeln och vänder sig om)
    min(A, 'bas'); satt(A, { d: 6, lut: 0.1, hp: 0.05 }); arm(A, 'ut', 0.45); yield* vanta(0.7); B.se = 'hen'; min(B, 'tungt'); yield* vanta(0.7);
    satt(B, { vr: 0 }); arm(B, 'hang', 0.6); yield* vanta(0.7); satt(A, { d: 0, lut: 0 }); min(B, 'skratt'); min(A, 'skratt'); B.m.skratt = A.m.skratt = 0.5;
    yield* vanta(0.3); yield* sams(A, B, ['femma', 'nave', 'klapp']);
  }
  // DJ sträcker ut armen, och den korta kommer inte närmare hur fort nävarna än går.
  function* avstand(A, B) {
    const L = A.o1.vem === 'DJ' ? A : B; const K = L === A ? B : A; const i = L.s < 0 ? 0 : 1;
    min(K, 'arg'); arm(K, 'gard', 0.4); satt(K, { d: -26, ner: 5, lut: 0.08 }); arm(L, 'sidan', 0.5); satt(L, { lut: -0.03 }); yield* vanta(0.95);
    min(K, 'skall'); satt(K, { lut: 0.2, d: -12 }); arm(L, 'panna', 0.3, i); L.m.d = -8; yield* vanta(0.26); K.v.lut -= 1.2; K.v.hp += 2.5;
    // håll: hur långt armen räcker, och den korta trycker mot handen
    arm(K, 'veva', 0.3); K.stans = [14, -18]; satt(K, { lut: 0.27, hp: 0.16, ner: 7 }); BR.bandet = { L, K, i }; const T = slump(3, 4.2);
    yield* vanta(T, (s) => {
      band(); min(K, s % 1.1 < 0.6 ? 'bit' : 'skall'); K.stans = Math.sin(s * 7.5) > 0 ? [16, -18] : [-14, 14]; K.m.hx = 4 * Math.sin(s * 10.5); K.o1.flas = Math.max(K.o1.flas, kl(s / T));
      // (ser sig omkring så länge, mot en, och ner igen)
      L.se = s > 0.9 && s < T - 0.7 ? 'oss' : 'hen'; L.m.hr = s > 1.5 ? 0.12 : 0; min(L, s > 1.6 ? 'skratt' : 'bas');
    });
    // Och så tar han bort handen.
    BR.bandet = null; L.se = 'hen'; L.m.hr = 0; arm(L, 'sidan', 0.4, i); satt(L, { d: -10 }); K.v.lut += 1.6; K.v.d += 95; satt(K, { d: K.m.d + 17, hx: 0 }); arm(K, 'flax', 0.25); min(K, 'skall'); yield* vanta(0.45);
    satt(K, { lut: 0.02, hp: 0, ner: 0 }); K.stans = [2, -4]; arm(K, 'hang', 0.5); min(K, 'tungt'); yield* vanta(0.5); satt(K, { d: 0 }); satt(L, { d: 0, lut: 0.04 }); min(K, 'skratt'); yield* vanta(0.3);
    const h = { upp: 0 }; arm(L, 'hjassa', 0.45, i, h); yield* vanta(1.4); yield* vanta(0.26, (s) => { h.upp = mjuk(s / 0.25); }); arm(L, 'hang', 0.5); yield* skrattar(A, B, K);
  }
  // Den korta där handen är: så långt fram att armen är nästan rak
  function band() {
    const b = BR.bandet; if (!b) return; const { L, K, i } = b; const F = L.o1.F; const s = V(sp(i) * F.w * 0.88, F.torso - 10, 0).applyQuaternion(L.P.q).add(L.P.h); const H = klotet(K)[0]; const v = s.clone().sub(H.c).normalize();
    const l = H.c.addScaledVector(v, stod(H, v)).distanceTo(s); K.m.d = kl(K.m.d + (l - (F.a + F.b) * 1.02 - F.arm) * 0.12, -60, 10);
  }
  // Skrattar åt det, den ena mer (mest), och blir sams.
  function* skrattar(A, B, mest = slump() < 0.5 ? A : B) {
    const den = mest === A ? B : A; min(mest, 'skratt'); mest.m.skratt = 1; if (mest.arm[0].gor !== 'mage') arm(mest, 'mage', 0.5); satt(mest, { lut: 0.2, hp: 0.05 }); yield* vanta(0.4);
    min(den, 'skratt'); den.m.skratt = 0.7; if (den.arm[0].gor !== 'sidan') arm(den, 'sidan', 0.5); yield* vanta(slump(0.8, 1.3)); mest.m.lut = 0; mest.m.skratt = 0.3; den.m.skratt = 0.2; arm(mest, 'hang', 0.5); yield* vanta(0.3);
    yield* sams(A, B, ['femma', 'nave', 'klapp']);
  }
  function* sams(A, B, l) {
    const sort = l.filter((x) => x !== BR.forraSlut)[Math.floor(slump(0, l.length - 1.001))] || l[0]; BR.forraSlut = sort; for (const R of [A, B]) { R.nar = 0; R.m.d = 6; }
    if (sort === 'klapp') { const i = A.s < 0 ? 1 : 0; satt(A, { d: 16, vrid: sp(i) * -0.34, lut: 0.1 }); arm(A, 'klapp', 0.45, i); arm(A, 'hang', 0.45, 1 - i); yield* vanta(0.45); B.m.hr = -0.1; for (let n = 0; n < 3; n++) { B.v.ax -= 16; B.v.sida += 0.3; yield* vanta(0.4); } } else {
      // (höger hand mot höger hand: ut, stanna till, och ihop)
      arm(A, sort, 0.45, 0); arm(A, 'hang', 0.45, 1); yield* vanta(0.12); arm(B, sort, 0.45, 0); arm(B, 'hang', 0.45, 1); for (const R of [A, B]) satt(R, { lut: 0.07, vrid: 0.16 }); yield* vanta(0.5);
      yield* vanta(0.12, (s) => { A.nar = B.nar = mjuk(s / 0.11) ** 1.5; }); A.nar = B.nar = 1; for (const R of [A, B]) { R.v.ax += 9; R.v.lut -= 0.35; } yield* vanta(sort === 'femma' ? 0.16 : 0.3);
    }
    for (const R of [A, B]) { satt(R, { lut: 0, vrid: 0, hr: 0, d: 0, skratt: 0 }); arm(R, 'hang', 0.55); } yield* vanta(0.55);
  }
  // Någon ska till mattan eller stången: de släpper varandra direkt.
  function* lugna() { BR.bandet = null; for (const o1 of BR.par) { const R = RI.get(o1); satt(R, Object.fromEntries(Object.keys(FJ).map((n) => [n, n === 'd' ? Math.min(0, R.m.d) : 0]))); R.se = 'hen'; R.stans = [2, -4]; R.bredd = 0.46; arm(R, 'hang', 0.4); min(R, 'bas'); } BR.axm = BR.ax; yield* vanta(0.4); }

  const MANUS = { knuffen, stirrar, boxas, tjafs, avstand };
  function valj() {
    const dj = BR.par.some((x) => x.vem === 'DJ'); const l = ['knuffen', 'stirrar', 'boxas', 'tjafs', ...(dj ? ['avstand', 'avstand'] : [])].filter((x) => x !== BR.forra); return l[Math.floor(slump(0, l.length - 0.001))];
  }

  // ---------- i gång och tillbaka ----------

  function borja(a, b, sort = null) {
    BR.par = [a, b]; BR.sort = sort || valj(); BR.forra = BR.sort; BR.fas = 'samlas'; BR.framme.clear(); BR.klara.clear(); BR.manus = null; BR.slutar = false; BR.ax = BR.axm = slump(-0.07, 0.07); BR.axv = BR.skjut = 0; RI.clear();
    // (den som har närmast till höger tar den sidan, så att de inte går om varandra. I telefonen är det trängre: den som passade
    // går längs väggen till höger, och den som pressade rakt fram från bänken. Den tredje tar bänken efter dem)
    const l = (o1, i) => IH.langt(o1, NAMN[i], [IH.NAT.noder[NAMN[1 - i]]]); const rak = !TEL && l(a, 0) + l(b, 1) <= l(a, 1) + l(b, 0) ? 1 : -1; BR.s = new Map([[a, -rak], [b, rak]]); a.bokad = rak > 0 ? IH.NAT.noder.brakV : IH.NAT.noder.brakH; b.bokad = rak > 0 ? IH.NAT.noder.brakH : IH.NAT.noder.brakV; tredje().bokad = IH.NAT.noder.bank;
    for (const x of BR.par) for (const [n, m] of Object.entries(MINER)) TU.mina(x, n, m);
    // Det är den som passade som börjar: skakar på huvudet, och den andra slår ut med handen.
    HEJ.svara(a, false); SM.vill(b, 'prat', 0.6);
  }
  // (står den tredje för nära mattan, eller är på väg dit, får det vara. I telefonen också om hen är vid spegeln, för de ska gå förbi där)
  const rum = () => { const x = folk.find((y) => y !== Bk.passar && y !== Bk.pressar); return [...NAMN, ...(TEL ? ['f'] : [])].every((n) => [[x.x, x.z], ...(x.mal ? [x.mal] : [])].every(([p, q]) => Math.hypot(p - IH.NAT.noder[n][0], q - IH.NAT.noder[n][1]) > 98)); };
  function steg() {
    const f = Bk.fas;
    if (f === 'klar' && BR.fasen !== 'klar' && !G.stilla && !BR.fas && !OV.pagar() && nu() > BR.nasta && Bk.rep > 2 && Bk.passar && Bk.pressar && !avbryt() && folk.every((x) => x.slut < 0.3) && rum() && !G.nagon() && slump() < 0.8) borja(Bk.passar, Bk.pressar);
    BR.fasen = f;
    if (BR.fas === 'samlas' && avbryt()) { BR.slutar = true; BR.fas = null; BR.nasta = nu() + slump(50, 110); for (const x of folk) x.bokad = null; }
  }
  const LOCKA = (p, F, u) => [0, 1].map((i) => lockar(p, F, i, u));
  // Den ena av dem, från det hen har gjort klart sitt vid bänken tills de är sams.
  function* brakar(o1) {
    const s = BR.s.get(o1); const S = { ...plats(s, 0, BR.ax), vr: mot(s, BR.ax) }; const B = annan(o1); const slut = () => BR.slutar || !BR.fas;
    G.slapp(o1); o1.blick = null; o1.mal = [S.x, S.z]; o1.bokad = null;
    if (!slut()) {
      yield* ga(o1, [...(o1.direkt ? [] : IH.vag(o1, NAMN[s < 0 ? 0 : 1])), [S.x, S.z]], S.vr, huvudet(B)); o1.var = NAMN[s < 0 ? 0 : 1]; o1.direkt = false; BR.framme.add(o1);
      // (den som är först vinkar: kom då)
      const kvar = () => BR.framme.size < 2 && !slut();
      if (kvar()) { const fr = nu(); o1.minNu = 'arg'; const st = () => { o1.blick = huvudet(B); return star(o1, LOCKA, nu() - fr); }; yield* blanda(o1, st, 0.5); yield* hall(o1, st, (x) => !kvar() || x > 14); if (kvar()) BR.slutar = true; }
    }
    if (!slut() || BR.fas === 'pagar') {
      o1.blick = null; RI.set(o1, rigg(o1, s)); while (RI.size < 2 && !slut()) { o1.P = star(o1); yield; }
      if (RI.size === 2) {
        if (BR.fas === 'samlas') { BR.fas = 'pagar'; tredje().bokad = null; BR.manus = MANUS[BR.sort](...BR.par.map((x) => RI.get(x))); }
        yield* blanda(o1, () => { rakna(); return RI.get(o1).P; }, 0.4);
        while (BR.fas === 'pagar') { rakna(); o1.P = RI.get(o1).P; yield; }
        const R = RI.get(o1); o1.tv = o1.tvM = 0.4; o1.tvv = 0; o1.tramp = null; o1.trampT = 0; o1.framme = null;
        o1.fs = R.fot.map((f) => { const x = f.p.x - o1.x; const z = f.p.z - o1.z; const c = Math.cos(o1.vr); const n = Math.sin(o1.vr); return [x * c - z * n, x * n + z * c, vinkel(o1.vr, f.vr)]; });
      }
    }
    o1.minNu = avbryt() ? 'bas' : 'skratt'; yield* blanda(o1, () => star(o1), 0.6);
    o1.minNu = 'bas'; o1.mal = null; o1.blick = null; BR.klara.add(o1);
    if (BR.klara.size === 2 && BR.fas) { BR.fas = null; BR.manus = null; BR.nasta = nu() + slump(80, 190); }
  }

  return { BR, RI, steg, med, brakar, borja, MANUS, upptagen: (o1) => med(o1) && BR.fas !== 'samlas', pagar: () => Boolean(BR.fas), par: () => BR.par };
}
