// Den som är helt slut i gymmet (rum-gym.js): då och då tar det stopp efter ett tungt set. Då går hen till mattan, sätter
// sig eller faller ihop, och blir kvar där en stund medan de andra två fortsätter utan hen. Eller så tar det slut någon
// annanstans: mot väggen, vid bänken, på plattformen, i hinken eller i armarna på boxningssäcken (rum-gym-slut-mer.js).
// Orken (o1.slut) är densamma som efter skulden (rum-gym-tungt.js): flåset, svetten, minen och hållningen efteråt kommer
// därifrån.
//
//   sitter   knäna uppdragna, underarmarna på dem och huvudet hängande
//   bakat    benen rakt ut, händerna i golvet bakom ryggen och näsan i vädret
//   rygg     raklång på rygg med armarna utåt
//   magen    på rygg med händerna på magen och ett knä uppdraget
//   mage     raklång på mage med kinden i mattan
//   (fyra, bon, ogon, sida, bollen och kryp står i rum-gym-slut-mer.js)
//
// En rad i RADER är ett besök på mattan, ställning för ställning. Vad det blir lottas bland allt som går just då, oftare
// det som är nära där hen är, och aldrig något av det hen gjorde de senaste gångerna. Ibland försöker hen komma upp,
// kommer en bit och faller tillbaka (forsok), eller viftar bort alltihop (vift). Kallas hen, eller någon annan, till
// mattan reser hen sig på en gång, och likadant när någon av dem skickas till en station (rum-gym-station.js).
//
//   utmattad(G) → { lust(o1), ligger(o1), vem(), paMattan(), tar(n), brostet(o1), STALL, … }
//     STALL[namn](o1, S)  ställningen i rummet. S: { x, z, vr, y } är höften och golvet. I de fyra första är fötterna åt vr
//                         och huvudet åt andra hållet, i mage tvärtom. Huvudet vilar mot golvet (vilar), hur stort det än är.
//     paMattan()          den som är slut, om det är på mattan. tar(n): har hen station n? kudden(): har hen medicinbollen?
//     o1.nere             sitter eller ligger på golvet; o1.ytor: golvet hen tar upp på mattan (rum-gym-ihop.js går runt
//                         det), o1.upptar: någon annanstans

import { mer } from './rum-gym-slut-mer.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };

// (vikt, och vem det är mest likt)
const RADER = [
  ['rygg', 1, 'dl'], ['sitter rygg', 0.9, 'dl'], ['sitter', 0.8, 'dl'], ['bakat magen', 0.9, 'dj'], ['bakat rygg', 0.8, 'dt'], ['bakat', 0.8, 'dj'], ['mage', 1, 'dt'], ['sitter magen', 0.8, 'dt'],
  ['fyra mage', 1.2, 'dj'], ['fyra bon', 1, 'dt'], ['bon', 1, 'dl'], ['rygg ogon', 1.2, 'dj'], ['sitter sida', 1.3, 'dt'], ['bollen', 1.3, 'dl'], ['mage kryp', 1.3, 'dj'],
].map(([r, vikt, vem]) => ({ rad: r.split(' '), vikt, vem }));
const LIGG = new Set(['rygg', 'magen', 'mage', 'ogon', 'sida', 'bollen']);
const NACKE = new Set(['rygg', 'magen', 'ogon', 'bollen']); // (lyfter på huvudet i stället för på sig)
const KNA = new Set(['mage', 'bon']); // (ner via knäna)
const FYRA = new Set(['mage', 'bon', 'fyra']); // (upp på alla fyra)

export function utmattad(G) {
  const { THREE, V, E, handQ, folk, SK, MATT, slump, nu, dt, sp, varld, ur, lokalt, golv, andas, kopia, mix, armarna, hangande, blanda, hall, ga, star, huk, plats, IH, TU, OV, BRAK } = G;
  const M0 = { x: MATT.matta.x, z: 150 }; const MY = 4; // mitten, och mattans höjd

  // ---------- huvudet mot golvet ----------

  const qa = new THREE.Quaternion(); const NER = V(0, 0, 0);
  // (den som kryper glider över mattans kant: då är den en backe och inget steg)
  const kant = (x, z) => { let s = 0; for (let i = -7; i < 8; i += 2) s += golv(x + 1.8 * i, z) / 8; return s; };
  // hur högt över golvet huvudets lägsta punkt är
  function under(o1, P, hu, g0 = golv) {
    const g = o1.g; const R = o1.F.head; const q = qa.copy(P.q).multiply(hu); const c = g.hc.position.clone().applyQuaternion(hu).add(g.hg.position).applyQuaternion(P.q).add(P.h);
    NER.set(0, -1, 0).applyQuaternion(q.clone().invert()); return c.y + 3 - Math.hypot(NER.x * (R.rx + 3), NER.y * R.ry, NER.z * (R.rz + 5)) - g0(c.x, c.z);
  }
  // vinkeln där huvudet precis vilar mot golvet. hu(a): huvudet, högre upp ju större a är
  function vilar(o1, P, hu, kudde = 0, g0 = golv) { let a = -0.3; let b = 1.25; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (under(o1, P, hu(m), g0) > kudde) b = m; else a = m; } return b; }

  // ---------- ställningarna ----------

  const bort = (F) => F.legs * 0.6; // fötterna från höften när knäna är uppdragna
  const hojd = (S) => (S.y == null ? MY : S.y); const mark = (S, x, z) => (S.byt ? kant : golv)(...lokalt(S, x, z)) - hojd(S); // (mattan är smalare än hen är lång)
  const kam = (S) => -Math.sign(Math.sin(S.vr)) || 1; // den sida som är vänd mot en
  const klar = (p, S, F) => varld(p, { x: S.x, z: S.z, vr: S.vr, y: hojd(S) }, F);
  // benen: rakt ut (0) eller med knät uppdraget (1), och hur långt isär
  function benen(o1, p, S, [b0, b1], isar) {
    const F = o1.F; const rakt = (o1.th + o1.sh) * 0.985; p.kna = [];
    p.fot = [b0, b1].map((b, i) => { const x = sp(i) * F.w * lerp(0.4 + isar, 0.4, b); const z = lerp(Math.sqrt(Math.max(1, rakt ** 2 - (x - sp(i) * F.w * 0.4) ** 2)), bort(F), b); p.kna.push(V(sp(i) * lerp(0.35, 0.22, b), 1, 0.12)); return [x, z, sp(i) * lerp(0.75, 0.16, b), lerp(-3, 0, b) + mark(S, x, z), lerp(-1.18, 0, b)]; });
  }
  const STALL = {
    sitter(o1, S, q = {}) {
      const F = o1.F; const a = andas(o1); const f = bort(F); const upp = q.upp || 0;
      const p = { hoft: [15, 0], lut: lerp(0.44, 0.24, upp) + 0.035 * a, rygg: 0.5, ax: 1.6 * a, huvud: [lerp(0.5, -0.1, upp) - 0.07 * a, 0, 0.05 * Math.sin(nu() * 0.5 + o1.fas)], kna: [V(-0.3, 1, 0.15), V(0.3, 1, 0.15)] };
      p.fot = [0, 1].map((i) => [sp(i) * F.w * 0.42, f + (i ? 7 : 0), sp(i) * 0.2, mark(S, sp(i) * F.w * 0.42, f)]);
      const ky = 15 + 0.46 * F.legs; const kz = 0.37 * F.legs;
      p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * (10 + 2 * i), ky + 4 - 5 * i, kz + F.b * F.al * 0.95), y: V(-sp(i) * 0.4, -0.9, 0.5), z: V(sp(i) * 0.5, 0.45, 0.8), pole: V(sp(i), -0.35, -0.7) }));
      return klar(p, S, F);
    },
    bakat(o1, S, q = {}) {
      const F = o1.F; const a = andas(o1); const l = -0.52 - 0.02 * a; const T = F.torso - 10;
      const p = { hoft: [15, 0], lut: l, rygg: 0.6, ax: 5 + 1.6 * a, huvud: [lerp(-0.5, 0.12, q.upp || 0) - 0.04 * a, 0, 0.16 * kam(S) + 0.05 * Math.sin(nu() * 0.4 + o1.fas)] };
      benen(o1, p, S, [q.b0 || 0, q.b1 || 0], 0.16);
      p.armar = [0, 1].map((i) => { const x = sp(i) * F.w * 1.2; const z = Math.sin(l) * T - 0.4 * (F.a + F.b); return { l: 1, hand: 'vila', p: V(x, 6 + mark(S, x, z), z), y: V(sp(i) * 0.55, -0.05, -0.85), z: V(0, 1, 0), pole: V(sp(i) * 0.5, 0.1, -1) }; });
      return klar(p, S, F);
    },
    rygg(o1, S, q = {}) { return paRygg(o1, S, { b0: 0, b1: 0, isar: 0.42, armar: 'ut', ...q }); },
    magen(o1, S, q = {}) { const k = kam(S) > 0 ? 0 : 1; return paRygg(o1, S, { b0: k ? 0 : 1, b1: k ? 1 : 0, isar: 0.2, armar: 'magen', ...q }); },
    // (upp: huvudet från golvet)
    mage(o1, S, q = {}) {
      const F = o1.F; const T = F.torso - 10; const k = kam(S); const rakt = (o1.th + o1.sh) * 0.98; const n = (F.a + F.b) * F.al;
      const p = { hoft: [F.depth * 0.8, 0], lut: Math.PI / 2 - 0.02, rygg: 1, huvud: [0, 0, 0], ax: 0, kna: [V(-0.3, -1, 0), V(0.3, -1, 0)] };
      p.fot = [0, 1].map((i) => { const x = sp(i) * F.w * 0.58; return [x, -rakt, -sp(i) * 0.5, -2 + mark(S, x, -rakt), 2.72]; });
      // den ena armen ligger efter kroppen med handflatan upp (på den sida som syns), den andra uppe vid huvudet (byt: tvärtom)
      p.armar = [0, 1].map((i) => {
        const s = sp(i);
        if (s === (S.byt ? -k : k)) { const x = s * (F.w * 0.88 + 19); const z = T - n * 0.94; return { hand: 'vila', p: V(x, 6 + mark(S, x, z), z), y: V(s * 0.15, -0.05, -1), z: V(0, -1, 0), pole: V(s, 0.25, 0) }; }
        const x = s * (F.w * 0.88 + n * 0.6); const z = T + n * 0.7; return { hand: 'vila', p: V(x, 6 + mark(S, x, z), z), y: V(-s * 0.1, 0, 1), z: V(0, 1, 0), pole: V(s, 0.1, -0.4) };
      });
      const P = klar(p, S, F); const hu = (a) => E(0, k * 1.38, -k * a, 'YXZ'); P.hu.copy(hu(vilar(o1, P, hu, 0, S.byt ? kant : golv) + 0.3 * (q.upp || 0))); return P;
    },
  };
  // upp: hur långt upp hen är på väg (1: halvvägs till sittande), titt: hur mycket ansiktet är vänt mot en
  function paRygg(o1, S, q) {
    const F = o1.F; const T = F.torso - 10; const u = q.upp || 0; const a = andas(o1); const n = (F.a + F.b) * F.al; const k = kam(S);
    const lut = lerp(-1.5, -0.98, u); const p = { hoft: [F.depth * 0.84 - 2, 0], lut, rygg: lerp(1, 0.7, u), huvud: [0, 0, 0], ax: 2 * u }; benen(o1, p, S, [q.b0, q.b1], q.isar);
    const ut = (i, v, h) => { const s = sp(i); const x = s * (F.w * 0.88 + n * Math.sin(v)); const z = -T + n * Math.cos(v); return { hand: 'vila', p: V(x, 5 + mark(S, x, z) + h, z), y: V(s * Math.sin(v), -0.05, Math.cos(v)), z: V(0, -1, 0), pole: V(s * 0.2, 0.1, 1) }; };
    p.armar = [0, 1].map((i) => {
      const s = sp(i); const m = { hand: 'vila', p: V(s * 15, F.depth * 1.84 + 2 + 3.2 * a * (0.4 + o1.slut), -F.torso * (i ? 0.44 : 0.36)), y: V(-s * 0.9, 0.05, 0.35), z: V(0, 1, 0), pole: V(s, 0.15, 0.2) };
      if (q.armar === 'magen') return u ? { ...m, p: m.p.lerp(ur(p, s * 15, F.torso * 0.36, F.depth + 6), mjuk(u * 3)) } : m;
      const A = ut(i, s === k ? 1.12 : 1.75, 0); if (u) { const w = mjuk(u * 2); A.p.lerp(V(s * F.w * 1.15, 6, -T * 0.62), w); A.z.lerp(V(0, 1, 0), w); if (A.z.lengthSq() < 0.05) A.z.set(s, 0, 0); A.y.lerp(V(s * 0.5, 0, -0.85), w); } return A;
    });
    const P = klar(p, S, F); const v = k * 0.62 * (1 - 0.7 * u) * (q.titt == null ? 1 : q.titt); const hu = (x) => E(x, v, 0, 'YXZ'); const a0 = vilar(o1, P, hu, q.kudde); P.hu.copy(hu(u ? lerp(a0, 0.62, mjuk(u * 2)) : a0 + 0.34 * (q.nick || 0))); if (q.vift) vift(o1, P, S, q.vift); return P;
  }

  // Viftar med en slapp hand: fortsätt ni. (lyft: hur högt, t: sekunder in)
  function vift(o1, P, S, { lyft, t }) {
    const F = o1.F; const i = kam(S) > 0 ? 1 : 0; const s = sp(i); const l = (F.a + F.b) * F.al * 0.82; const w = Math.sin(t * 6.2) * mjuk((t - 0.5) * 3); const A = V(s * F.w * 0.88, F.torso - 10, 0).applyQuaternion(P.q).add(P.h);
    const fot = V(Math.sin(S.vr), 0, Math.cos(S.vr)); const ut = V(fot.z * s, 0, -fot.x * s); const a = P.a[i]; a.p.lerp(A.add(V(0, l, 0)).addScaledVector(fot, 10 + 13 * w).addScaledVector(ut, 8), lyft); a.pole.lerp(ut.clone().addScaledVector(fot, 0.6), lyft).normalize();
    a.q.slerp(handQ(V(0, 1, 0).addScaledVector(fot, 0.55 * w), ut.multiplyScalar(-0.6).addScaledVector(fot, -1)), lyft);
  }

  // På väg ner och upp. Höften där den hamnar är S; fötterna står still.
  // på huk, med händerna på väg ner i golvet bakom
  function sattner(o1, S) {
    const F = o1.F; const f = bort(F); const p = { hoft: [44, f * 0.34], lut: 0.32, huvud: [0, 0, 0], fot: [0, 1].map((i) => [sp(i) * F.w * 0.42, f + (i ? 7 : 0), sp(i) * 0.2, mark(S, 0, f)]), kna: [V(-0.4, 0.5, 1), V(0.4, 0.5, 1)] };
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * F.w * 1.12, 26, -8), y: V(sp(i) * 0.3, -0.8, -0.5), z: V(sp(i) * 0.6, 0.5, -0.4), pole: V(sp(i), 0.1, -0.6) })); return klar(p, S, F);
  }
  // på knä, med armarna hängande (l: hur mycket hen lutar)
  function paKna(o1, S, l = 0) {
    const F = o1.F; const a = andas(o1); const z = -o1.th; const fz = z - o1.sh * 0.97; const p = { hoft: [o1.th + 6, z + 4], lut: 0.1 + l + 0.03 * a, rygg: 0.5, ax: 1.4 * a - 2, huvud: [0.34 - 0.06 * a, 0, 0.04 * Math.sin(nu() * 2)], fot: [0, 1].map((i) => [sp(i) * F.w * 0.42, fz, 0, -4 + mark(S, 0, fz), 1.5]), kna: [V(0, -0.6, 1), V(0, -0.6, 1)] };
    p.armar = [0, 1].map((i) => hangande(p, F, i, 0.03 + 0.04 * a, 0.16)); return klar(p, S, F);
  }
  // Faller: fortare och fortare, och en liten studs när hen är nere. (Utan att bromsa in, som blanda gör.)
  function* faller(o1, mal, tid) {
    const A = kopia(o1.P); const P1 = (u) => { const M = mal(); const e = u ** 2.1; const P = kopia(M); P.h.lerpVectors(A.h, M.h, e); P.q.copy(A.q).slerp(M.q, e); P.qb.copy(A.qb).slerp(M.qb, e); P.hu.copy(A.hu).slerp(M.hu, u ** 3); P.bx = P.bx.map((x, i) => lerp(A.bx[i], x, e)); P.f.forEach((f, j) => { f.p.lerpVectors(A.f[j].p, M.f[j].p, e); f.q.copy(A.f[j].q).slerp(M.f[j].q, e); P.kn[j].copy(A.kn[j]).lerp(M.kn[j], e); }); armarna(A, M, P, e, e); return P; };
    for (let u = 0; u < 1;) { u = Math.min(1, u + dt() / tid); o1.P = P1(u); yield; }
    yield* hall(o1, (s) => { const P = mal(); const k = Math.exp(-s * 7) * Math.sin(Math.PI * Math.min(1, s / 0.2)); P.h.y += 2.4 * k; for (const a of P.a) a.p.y += 3 * k; return P; }, (s) => s > 0.4);
  }

  // ---------- vem och var ----------

  const { stilla } = G; const lott = (a = 0, b = 1) => a + (b - a) * Math.random(); // (olika vid varje besök, som säcken)
  let vem = null; let sist = null; let plan = null; let tvungen = null; let nasta = lott(5, 70); const minne = new Map(folk.map((x) => [x, []]));
  // (ibland ligger någon redan där när man kommer in)
  if (!stilla && lott() < 0.3) tvungen = folk[Math.floor(lott(0, 2.999))];

  const lokal = (S, z, vr = S.vr) => { const [x, z1] = lokalt(S, 0, z); return { x, z: z1, vr, y: S.y }; };
  const pahuk = (o1, S) => lokal(S, -o1.th + (o1.F.torso - 10) * 0.9); // (på huk, med händerna i golvet där bröstet hamnar)
  // Så långt når hen från höften, längs med sig själv: [bakåt, framåt]
  function langd(o1, S, namn) {
    const g = o1.g; const P = STALL[namn](o1, S); const hc = g.hc.position.clone().applyQuaternion(P.hu).add(g.hg.position).applyQuaternion(P.q).add(P.h); const l = (p) => (p.x - S.x) * Math.sin(S.vr) + (p.z - S.z) * Math.cos(S.vr);
    const d = [l(hc) - 62, l(hc) + 62, ...P.f.flatMap((f) => [l(f.p) - 18, l(f.p) + 18]), ...(namn === 'bon' ? P.a.map((a) => l(a.p) + 22) : [])]; return [Math.min(...d), Math.max(...d)];
  }
  function planera(o1, rad) {
    const ner = rad.some((x) => LIGG.has(x) || FYRA.has(x)); const s = lott() < 0.5 ? -1 : 1; const sista = rad[rad.length - 1]; const pa = (S, l, d) => [-1, -0.5, 0, 0.5, 1].map((k) => [S.x + Math.sin(S.vr) * (l + k * d), S.z + Math.cos(S.vr) * (l + k * d)]);
    if (rad[0] === 'bollen') { const S = M1.vidBollen(o1); const [a, b] = langd(o1, S, 'bollen'); const m = (a + b) / 2; const h = (b - a) / 2; return { o1, id: rad.join(' '), rad, S, mitt: S, ytor: pa(S, m, h - 45), hela: pa(S, m, h - 25) }; }
    const sida = sista === 'sida'; const vr = s * (sida ? 0.62 : ner ? 1.36 : rad[0] === 'bakat' ? 1.05 : 0.62); const S = { ...M0, vr, byt: rad.includes('kryp') };
    if (!ner) return { o1, id: rad.join(' '), rad, S, mitt: M0, ytor: [[S.x, S.z]], hela: [[S.x, S.z]] };
    // (golvet hen tar upp, och hela: ända ut i hjässan och fötterna, så att ingen står precis intill när hen lägger sig)
    const L = { ...S, vr: sida ? s * (Math.PI / 2) : vr }; const [a, b] = sida ? [-o1.g.hg.position.y - 105, 62] : langd(o1, S, sista === 'kryp' ? 'mage' : sista); const m = (a + b) / 2 + (sista === 'kryp' ? 18 : 0); const h = (b - a) / 2;
    S.x -= Math.sin(L.vr) * m; S.z -= Math.cos(L.vr) * m; const M = { ...M0, vr: L.vr }; return { o1, id: rad.join(' '), rad, S, mitt: M0, ytor: pa(M, 0, Math.min(110, h - 45)), hela: pa(M, 0, h - 25) };
  }
  const planeraVid = (o1, plats) => { const pl = M1.PLATSER[plats].plan(o1); const n = pl.yta.length; return { o1, id: plats, plats, ...pl, mitt: { x: pl.yta.reduce((a, p) => a + p[0] / n, 0), z: pl.yta.reduce((a, p) => a + p[1] / n, 0) }, hela: pl.yta }; };
  // Går det just nu? Ingen är skickad dit, och det som behövs är ledigt.
  const gar = (o1, plats) => !G.vantad(o1, plats ? M1.PLATSER[plats].tar : 'matta') && (!plats || M1.PLATSER[plats].kan(o1));
  // Vad det blir, av det som går just nu
  function lotta(o1) {
    const m = minne.get(o1); const l = []; const nara = (n) => { const p = IH.NAT.noder[n]; return Math.hypot(p[0] - o1.x, p[1] - o1.z) < 190 ? 2.2 : 1; };
    if (gar(o1)) for (const r of RADER) { const id = r.rad.join(' '); if (m.includes(id) || (r.rad[0] === 'bollen' && !M1.bollenKvar())) continue; l.push([() => planera(o1, r.rad), r.vikt * (r.vem === o1.k ? 1.7 : 1) * 0.62]); }
    for (const [n, X] of Object.entries(M1.PLATSER)) if (!m.includes(n) && gar(o1, n)) l.push([() => planeraVid(o1, n), X.vikt * nara(X.nod)]);
    let s = lott(0, l.reduce((a, x) => a + x[1], 0)); for (const [f, v] of l) { s -= v; if (s <= 0) return f(); } return l.length ? l[0][0]() : null;
  }
  // ingen annan står där, eller går där när hen har hunnit fram
  const TIDER = [2, 3, 4, 5, 6, 7, 8, 9];
  const fritt = (o1, ytor) => folk.every((x) => x === o1 || [...(x.mal ? [x.mal] : []), ...(x.bokad ? [x.bokad] : []), ...(x.upptar || []), ...(x.vart ? TIDER.map((u) => { const p = x.vart(u); return [p.x, p.z]; }) : [[x.x, x.z]])].every(([a, b]) => ytor.every(([c, d]) => Math.hypot(a - c, b - d) > 100)));
  function lust(o1) {
    if (stilla || vem || IH.bryt() || OV.pagar() || OV.ensam.vem || BRAK.pagar() || o1.vill) return false;
    if (tvungen ? tvungen !== o1 : nu() < nasta || sist === o1 || o1.flas < 0.3) return false;
    // (går det inte där blir det snart något annat)
    if (!plan || plan.o1 !== o1 || (nu() > plan.till && !plan.fast)) { plan = lotta(o1); if (plan) plan.till = nu() + lott(0.5, 1.5); }
    if (!plan || !gar(o1, plan.plats) || !fritt(o1, plan.hela)) return false; plan.till = Math.max(plan.till, nu() + 1); return true;
  }

  // ---------- hela besöket ----------

  const min = (o1, namn) => { o1.minNu = namn; };
  // Dubbelvikt med händerna på knäna innan det bär av
  function* knana(o1, T, a = 1.3, b = 2.6) { const l = slump(a, b); min(o1, 'bas'); yield* blanda(o1, () => TU.knahand(o1, andas(o1), 1, T), 0.9); yield* hall(o1, () => TU.knahand(o1, andas(o1), 1, T), (s) => s > l || o1.brytS()); }
  // Där fötterna står innan hen går ner
  const innan = (o1, S, forst) => (KNA.has(forst) ? lokal(S, -o1.th - o1.sh * 0.86) : forst === 'fyra' ? lokal(pahuk(o1, S), G.STAR_Z) : lokal(S, bort(o1.F)));
  // Står dubbelvikt eller på huk och sätter sig. direkt ner på rygg: höften i golvet och resten efter, i ett svep.
  function* ner(o1, S, forst) {
    if (KNA.has(forst)) {
      // ner på knä, svajar, och faller framåt som en fura, eller viker ihop sig
      min(o1, 'bas'); yield* blanda(o1, () => paKna(o1, S), 0.95); const fr = nu(); const lang = slump(1.1, 1.9); yield* hall(o1, () => paKna(o1, S, 0.07 * Math.sin((nu() - fr) * 2.4)), (s) => s > lang || o1.brytS());
      if (o1.brytS()) return; min(o1, 'slut'); if (forst === 'mage') yield* faller(o1, () => STALL.mage(o1, S), 0.62); else yield* blanda(o1, () => STALL.bon(o1, S), 1.5); return;
    }
    if (forst === 'fyra') { const H = pahuk(o1, S); yield* blanda(o1, () => huk(o1, H), 1.05); min(o1, 'kamp'); yield* blanda(o1, () => STALL.fyra(o1, S), 0.95); return; }
    yield* blanda(o1, () => sattner(o1, S), 0.9); min(o1, 'kamp');
    // (händerna tar emot bakom ryggen)
    yield* faller(o1, () => STALL.bakat(o1, S, { upp: 1, b0: 1, b1: 1 }), 0.3);
    if (LIGG.has(forst)) { min(o1, 'slut'); yield* faller(o1, () => STALL[forst](o1, S), 0.6); } else { min(o1, 'bas'); yield* blanda(o1, () => STALL[forst](o1, S), 0.9); }
  }
  // Från det ena till det andra: från sittande till liggande ger hen upp och låter sig falla. → hur hen ligger sedan
  function* over(o1, S, fran, till) {
    if (till === 'kryp') { yield* M1.kryp(o1, S); return 'mage'; }
    if (till === 'sida') return (yield* M1.sjunker(o1, S)) ? 'sida' : fran;
    if (fran === 'fyra' && till === 'mage') yield* M1.viker(o1, S);
    else if (LIGG.has(till) && !LIGG.has(fran)) {
      if (fran === 'bakat') { const q = { upp: 0 }; yield* hall(o1, (s) => { q.upp = mjuk(s / 0.4) * 0.6; return STALL.bakat(o1, S, q); }, (s) => s > 0.5); } else yield* blanda(o1, () => STALL.sitter(o1, S, { upp: 0.8 }), 0.6);
      min(o1, 'slut'); yield* faller(o1, () => STALL[till](o1, S), 0.62);
    } else yield* blanda(o1, () => STALL[till](o1, S), 1.3);
    return till;
  }
  // Det som händer medan hen är nere: mest ingenting. Någon gång lyfts huvudet för att se efter hur det går för de andra,
  // och någon gång viftar hen bort dem. fast: det som är detsamma hela tiden i ställningen
  function* kvar(o1, S, namn, tid, fast = {}) {
    const fr = nu(); let nastaT = slump(4, 8); let titt = null; const q = { ...fast }; let v = 0; let blund = slump(2.5, 5); const lyfter = (m) => { if (NACKE.has(namn)) q.nick = m; else q.upp = 0.75 * m; };
    let vi = (namn === 'rygg' || namn === 'magen' || namn === 'bollen') && !o1.viftat && slump() < 0.4 ? slump(4, Math.max(5, tid - 6)) : null; if (vi) o1.viftat = true;
    while (nu() - fr < tid && !o1.brytS()) {
      const s = nu() - fr; if (!titt && s > nastaT && s < tid - 3.5) titt = { fr: nu(), lang: slump(1.3, 2.2) };
      let m = 0; if (titt) { const x = nu() - titt.fr; m = mjuk(x / 0.7) * (1 - mjuk((x - titt.lang) / 0.4)); if (x > titt.lang + 0.5) { titt = null; nastaT = s + slump(6, 12); blund = s + slump(1.5, 3.5); } } v = m;
      // (upp i lugn takt, och så orkar hen inte hålla den där)
      if (vi != null && s > vi) { const x = s - vi; q.vift = { t: x, lyft: mjuk(x / 0.8) * (1 - kl((x - 2.3) / 0.38) ** 2) }; if (x > 2.7) { vi = null; q.vift = null; } }
      lyfter(v); min(o1, titt || s < blund ? 'bas' : 'slut'); o1.P = STALL[namn](o1, S, q); yield;
    }
    // (huvudet och handen ner igen innan något annat)
    const v0 = v; const l0 = q.vift ? q.vift.lyft : 0; if (v0 > 0.01 || l0) yield* hall(o1, (s) => { const m = 1 - mjuk(s / 0.35); lyfter(v0 * m); if (l0) q.vift = { t: q.vift.t, lyft: l0 * m }; return STALL[namn](o1, S, q); }, (s) => s > 0.35);
  }
  // Upp ur ryggläge: kommer halvvägs, darrar, och faller tillbaka
  function* forsok(o1, S, namn) {
    const q = { upp: 0 }; min(o1, 'kamp'); yield* hall(o1, (s) => { q.upp = 0.72 * Math.sin((Math.PI / 2) * kl(s / 1.1)) + 0.012 * Math.sin(s * 43) * mjuk((s - 0.5) * 2); return STALL[namn](o1, S, q); }, (s) => s > 1.75);
    const u0 = q.upp; min(o1, 'slut'); yield* hall(o1, (s) => { q.upp = u0 * (1 - kl(s / 0.36) ** 2); return STALL[namn](o1, S, q); }, (s) => s > 0.36); yield* hall(o1, (s) => { q.nick = 0.35 * Math.exp(-s * 6) * Math.sin(Math.PI * Math.min(1, s / 0.22)); return STALL[namn](o1, S, q); }, (s) => s > 0.45);
  }
  // Upp på benen. fort: någon annan behöver mattan
  function* upp(o1, S, namn, fort) {
    const F = o1.F; const k = fort ? 0.72 : 1; const an = () => andas(o1); min(o1, 'kamp');
    if (FYRA.has(namn)) {
      const zh = -o1.th + F.torso * 0.86; const S1 = { ...lokal(S, zh), y: hojd(S) }; yield* blanda(o1, () => TU.fyra(o1, an(), 0.62, S1), (namn === 'mage' ? 1.35 : 0.9) * k); min(o1, 'bas'); if (!fort) { const l = slump(1.2, 2.2); yield* hall(o1, () => TU.fyra(o1, an(), 0.62, S1), (s) => s > l || o1.brytS()); }
      const S2 = pahuk(o1, S); min(o1, 'kamp'); yield* blanda(o1, () => huk(o1, S2), 0.95 * k); const T = lokal(S2, G.STAR_Z); plats(o1, T);
    } else {
      if (namn === 'ogon') { yield* blanda(o1, () => STALL.magen(o1, S), 0.9 * k); namn = 'magen'; }
      if (LIGG.has(namn)) yield* blanda(o1, () => STALL.sitter(o1, S, { upp: 0.5 }), 1.25 * k, G.kommerUpp); else if (namn === 'bakat') yield* blanda(o1, () => STALL.sitter(o1, S, { upp: 0.5 }), 0.9 * k);
      if (!fort && LIGG.has(namn)) { min(o1, 'bas'); yield* blanda(o1, () => STALL.sitter(o1, S), 0.7); const l = slump(1.8, 3.6); yield* hall(o1, () => STALL.sitter(o1, S), (s) => s > l || o1.brytS()); min(o1, 'kamp'); }
      yield* blanda(o1, () => sattner(o1, S), 0.75 * k); plats(o1, lokal(S, bort(F)));
    }
    const T = { x: o1.x, z: o1.z, vr: o1.vr }; o1.nere = false; o1.fs = [[-F.w * 0.42, 0, -0.2], [F.w * 0.42, FYRA.has(namn) ? 4 : 7, 0.2]]; o1.tramp = null; o1.trampT = 0; min(o1, 'bas');
    if (!fort) { yield* blanda(o1, () => TU.knahand(o1, an(), 0.9, T), 0.9); const l = slump(1, 2); yield* hall(o1, () => TU.knahand(o1, an(), 0.9, T), (s) => s > l || o1.brytS()); }
    yield* blanda(o1, () => star(o1), fort ? 0.8 : 1.1);
  }
  // Hela stunden: ner, ställning för ställning, och upp igen. direkt: är redan där
  function* stunden(o1, S, T, rad, direkt) {
    const bryt = o1.brytS; let namn = rad[0]; o1.viftat = false;
    if (direkt) { namn = rad[rad.length - 1]; if (namn === 'kryp') namn = 'mage'; o1.nere = true; o1.P = STALL[namn](o1, S); yield* kvar(o1, S, namn, lott(20, 40)); } else {
      // (händerna på knäna först, och så bär det av)
      yield* knana(o1, T); if (bryt()) { plats(o1, T); yield* blanda(o1, () => star(o1), 0.8); return; }
      o1.nere = true; yield* ner(o1, S, namn);
      for (let i = 0; i < rad.length && !bryt(); i++) { if (i) namn = yield* over(o1, S, namn, rad[i]); yield* kvar(o1, S, namn, i < rad.length - 1 ? (namn === 'fyra' ? slump(3.5, 6.5) : slump(6, 11)) : slump(24, 40)); }
    }
    if (!bryt() && (namn === 'rygg' || namn === 'magen' || namn === 'bollen') && slump() < 0.6) { yield* forsok(o1, S, namn); yield* kvar(o1, S, namn, slump(5, 9)); }
    // (hen kan ha blivit avbruten på väg ner, på knä: då är det därifrån hen reser sig)
    yield* upp(o1, S, namn, bryt());
  }
  const M1 = mer(G, { STALL, MY, benen, bort, kam, lokal, vilar, paRygg, faller, sattner, kvar, upp, min, knana, stunden });
  // (händerna går aldrig ner i golvet på väg mellan två ställningar)
  function* ligger(o1, behovs) { const allt = besok(o1, behovs); while (!allt.next().done) { if (o1.nere) for (const a of o1.P.a) a.p.y = Math.max(a.p.y, golv(a.p.x, a.p.z) + 5); yield; } }
  // behovs: någon väntar på hen när hen är uppe igen
  function* besok(o1, behovs) {
    if (!plan || plan.o1 !== o1) plan = lotta(o1); if (!plan) return; const pl = plan; const { rad, S, plats: dit } = pl; plan = null; vem = sist = o1; tvungen = null; const bryt = o1.brytS = () => SK.nu === o1 || IH.bryt() || G.natt() || G.flyttar(o1);
    o1.slutId = pl.id; { const m = minne.get(o1); m.push(pl.id); if (m.length > 5) m.shift(); }
    const X = dit && M1.PLATSER[dit]; const bank = X && X.tar === 'bank'; const T = dit ? pl.T : innan(o1, S, rad[0]); const direkt = o1.direkt;
    try {
      // (det hen har är hens tills hen är uppe igen: bänken, stången på golvet eller säcken)
      G.slapp(o1); o1.blick = null; o1.gest = -1; o1.slut = Math.max(o1.slut, 0.8); if (dit) { o1.upptar = pl.yta; o1.gor = X.tar || null; if (bank) G.bankTom(true); if (X.tar === 'platt') G.TR.vem = o1; } else { o1.ytor = pl.ytor; o1.kudde = rad[0] === 'bollen'; }
      if (!direkt) { const nara = Math.hypot(o1.x - T.x, o1.z - T.z) < 60; yield* ga(o1, [...(nara ? [] : IH.vag(o1, dit ? X.nod : 'matta')), [T.x, T.z]], dit ? T.vr : S.vr); }
      o1.var = dit ? 'runda' : 'mattan'; if (dit && X.tar === 'platt') G.TR.vem = o1;
      if (!bryt()) {
        o1.slut = direkt ? 0.92 : 1; o1.flas = Math.max(o1.flas, 0.8); o1.x = pl.mitt.x; o1.z = pl.mitt.z; o1.direkt = false;
        if (dit) yield* X.gor(o1, pl, direkt); else yield* stunden(o1, S, T, rad, direkt);
      } else { plats(o1, T); yield* blanda(o1, () => star(o1), 0.8); }
    } finally {
      o1.nere = o1.lutar = o1.kudde = false; o1.ytor = o1.upptar = null; if (dit) o1.gor = null; if (bank) G.bankTom(false); if (dit && G.TR.vem === o1) G.TR.vem = null;
      vem = o1.slutId = null; o1.minNu = 'bas'; nasta = nu() + lott(70, 170);
    }
    const hem = !behovs() && !bryt() && ['andan', 'vilaF', 'vilaH'].find((n) => IH.fritt(o1, n)); if (hem) { yield* ga(o1, [...IH.vag(o1, hem), IH.NAT.noder[hem]], hem === 'andan' ? 0.4 : -0.3, null); o1.var = 'runda'; if (!behovs()) yield* G.vilar(o1, slump(4, 8), behovs); }
  }

  // Bröstet och magen går upp och ner så att det syns tvärs över rummet
  function brostet(o1, d) { o1.nereW = (o1.nereW || 0) + ((o1.nere ? 1 : 0) - (o1.nereW || 0)) * (1 - Math.exp(-d * 4)); if (o1.nereW > 0.01) o1.g.chest.scale.z *= 1 + 0.085 * o1.nereW * (0.25 + 0.75 * o1.slut) * (andas(o1) + 0.3); }

  // (tvinga: en rad ur RADER eller en plats)
  return {
    lust, ligger, vem: () => vem, paMattan: () => (vem && vem.ytor ? vem : null), tar: (n) => Boolean(vem && vem.gor === n), kudden: () => Boolean(vem && vem.kudde), nar: () => nasta, brostet, STALL, RADER, PLATSER: M1.PLATSER, sattner, paKna, faller, under, lokal, M0, planera, planeraVid,
    tvinga(o1, vad = null) { tvungen = o1; plan = vad == null ? null : M1.PLATSER[vad] ? planeraVid(o1, vad) : planera(o1, [].concat(vad).flatMap((x) => x.split(' '))); if (plan) { plan.fast = true; plan.till = 0; } }, vanta(s) { nasta = nu() + s; tvungen = null; },
  };
}
