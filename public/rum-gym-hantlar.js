// Hantlarna i gymmet (rum-gym.js): ett par som ligger på golvet till höger om mattan, och det man gör med dem:
//
//   curl       båda på en gång, en i taget eller med tummarna upp
//   lyft       raka armar åt sidan, framåt, eller varannan
//   press      upp förbi huvudet: båda, varannan, eller med fart från knäna
//   utfall     ett långt steg fram med hantlarna hängande, varannat ben
//   boj        knäböj med dem hängande
//   barande    går en runda genom rummet med dem, och tillbaka
//
// Hur många, hur fort och hur tungt lottas som för de andra övningarna (UPP i rum-gym-pass.js), och vilken av dem det blir är
// aldrig densamma två gånger i rad. Alla ställningar räknas ur några få siffror (q), och det är siffrorna som glider.
//
// Hantlarna ligger i händerna (visa: där handen hamnade när figuren ställdes) eller på golvet (LIGGER). Ropas någon till
// mattan, eller är det hens tur, läggs de ner efter repetitionen.
//
//   hantlarna(G) → { lust(o1), kan(o1), tranar(o1, bara), vem(), visa(), OVN, X }
//     X.tvinga: övningen som ska göras (?rum-gym-prov)

import { darr, gung, rull } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const PI = Math.PI;

const ISAR = 62; const HOG = 11.5; const FRAM = 6; // där de ligger: åt var sida om fötterna, skaftets höjd och hur långt fram

export function hantlarna(G) {
  const { THREE, V, E, ur, varld, sp, slump, nu, dt, L, MATT, folk, SK, IH, blanda, hall, ga, star, plats, golv, lokalt, andas, boj, bryt } = G;
  const S = MATT.hantlar; const X = { vem: null, tvinga: null, forra: null };
  const LIGGER = [0, 1].map((i) => { const [x, z] = lokalt(S, sp(i) * ISAR, FRAM); return V(x, golv(x, z) + HOG, z); });

  // ---------- hantlarna ----------

  // Sexkantiga huvuden av gummi som de i stället på väggen, och skaftet längs y (som handen håller).
  const par = [0, 1].map((i) => {
    const g = new THREE.Group(); L.ror.add(g); const { farga, ihop, stal } = L.smida;
    ihop([farga(new THREE.CylinderGeometry(2.7, 2.7, 30, 14), '#c9cccb', (x, y) => (Math.abs(y) < 9 ? 0.6 : 1)), ...[-1, 1].map((s) => farga(new THREE.CylinderGeometry(4.4, 4.4, 2.4, 18).translate(0, s * 11.4, 0), '#b9bcbb'))], stal, g);
    const hv = []; for (const s of [-1, 1]) for (const [r0, r1, h, y, c] of [[11, 13, 2.6, 13.9, '#26272a'], [13, 13, 10, 20.2, '#1c1d1f'], [13, 10.4, 3.2, 26.8, '#2b2c30']]) hv.push(farga(new THREE.CylinderGeometry(s > 0 ? r1 : r0, s > 0 ? r0 : r1, h, 6).toNonIndexed().translate(0, s * y, 0), c));
    for (const q of hv) q.computeVertexNormals();
    ihop(hv, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.8 }), g);
    return { g, i, hos: null };
  });
  const LAG = E(PI / 2, S.vr, 0, 'YXZ');
  // Sist, när händerna är där de ska.
  function visa() {
    for (const h of par) {
      if (!h.hos) { h.g.position.copy(LIGGER[h.i]); h.g.quaternion.copy(LAG); continue; }
      const H = h.hos.arm[h.i].H.grepp; h.g.position.copy(H.position); h.g.quaternion.copy(H.quaternion);
    }
  }

  // ---------- armarna ----------

  // En arm med en hantel: th framåt i axeln, fi böjd i armbågen, ut åt sidan (ut2: underarmen). v: handen vriden, 0 med tummen
  // framåt, 1 med handflatan upp, -1 med den ner. Armen hänger rakt ner hur mycket kroppen än lutar.
  function arm(p, F, i, { th = 0.03, fi = 0.1, ut = 0.22, ut2 = 0.05, v = 0, l = F.al }) {
    const Y = E(0, p.vrid || 0, 0); const r1 = (a, u) => V(sp(i) * Math.sin(u), -Math.cos(u) * Math.cos(a), Math.cos(u) * Math.sin(a)).applyQuaternion(Y);
    const A = ur(p, sp(i) * F.w * 0.88, F.torso - 10 + (p.ax || 0), 0); const e2 = r1(th + fi, ut2); const K = A.clone().addScaledVector(r1(th, ut), F.a * l); const W = K.clone().addScaledVector(e2, F.b * l);
    const y = r1(th + fi + PI / 2, 0).multiplyScalar(Math.cos((v * PI) / 2)).addScaledVector(V(sp(i), 0, 0).applyQuaternion(Y), Math.sin((v * PI) / 2));
    return { l, p: W.clone().addScaledVector(e2, 3.2 + F.arm * 1.2), y, z: e2.negate(), pole: K.sub(A.add(W).multiplyScalar(0.5)) };
  }
  const NER = (o1) => ({ ut: o1.satt.hantel.ut, ut2: 0.06 });
  const HANGER = (p, F, o1) => [0, 1].map((i) => arm(p, F, i, NER(o1)));
  // (när hen går: de tunga hantlarna svänger knappt, och drar ner axlarna)
  const BAR = (p, F) => { p.ax -= 2.2; p.lut += 0.02; return [0, 1].map((i) => arm(p, F, i, { ut: Math.max(0.24, 0.8 * p.ut || 0), ut2: 0.06, th: p.sv ? 0.3 * p.sv[i].a : 0.03, fi: 0.07 })); };
  const har = (o1) => { o1.hallT = nu(); };

  // Står, och armarna är det som rör sig. lu: bakåt eller framåt i ryggen, kn: ner i knäna, nk: huvudet
  // upp: hur långt upp hantlarna är (den som fjädrar med i knäna gör det på vägen)
  function star1(o1, armar, { lu = 0, kn = 0, nk = 0, ax = 0, upp = 0 } = {}) {
    har(o1); const F = o1.F; const a = andas(o1); const Z = o1.satt.hantel; const bred = Z.bred; kn += Z.kn + Z.fj * Math.sin(PI * kl(upp)) ** 2; lu += Z.lut;
    const p = { hoft: [o1.hoft - 1.4 - kn, -1.5 - 0.5 * kn - 12 * lu], hx: 0.7 * gung(nu() * 0.9 + o1.fas), lut: 0.02 + 0.01 * a + lu + 0.006 * kn, ax: a + ax, huvud: [0.02 + nk - 0.7 * lu, 0, 0.02 * gung(nu() * 0.7 + o1.fas)], fot: [[-F.w * bred, -2, -0.22], [F.w * bred, 2, 0.24]], kna: [V(-0.4, 0.1, 1), V(0.4, 0.1, 1)] };
    p.armar = armar(p, F, o1); return varld(p, { x: o1.x, z: o1.z, vr: o1.vr, y: golv(o1.x, o1.z) }, F);
  }
  const vantar = (o1) => star1(o1, HANGER);
  // på huk, med en hand om varje
  function nere(o1) {
    const F = o1.F; const p = boj(o1, HOG, FRAM, 0.04, ISAR); p.fot = [[-F.w * 0.5, -8, -0.3], [F.w * 0.5, -8, 0.3]];
    p.armar = [0, 1].map((i) => ({ l: o1.alM, p: V(sp(i) * ISAR, HOG, FRAM), y: V(0, 0, 1), z: V(-sp(i) * 0.25, 1, -0.05), pole: V(sp(i), 0.1, -0.5) }));
    return varld(p, { x: S.x, z: S.z, vr: S.vr, y: golv(S.x, S.z) }, F);
  }

  // ---------- rörelserna ----------

  function* dra(o1, q, mal, tid, st, kurva = mjuk) { const f = { ...q }; for (let u = 0; u < 1;) { u = Math.min(1, u + dt() / tid); const e = kurva(u); for (const k of Object.keys(mal)) q[k] = lerp(f[k], mal[k], e); o1.P = st(q); yield; } }
  const trog = (tr) => (u) => mjuk(u ** (0.92 + 0.35 * tr)); // (trögare i början ju tröttare hen är)
  const taMin = (o1, tr) => { o1.minNu = tr > 0.85 ? 'vral' : tr > 0.45 ? 'kamp' : 'fokus'; o1.flas = Math.max(o1.flas, 0.85 * tr); };
  // Ett set: en repetition i taget (gor(i, tr, v)), och en kort vila emellan.
  function* setet(o1, U, st, gor) {
    for (let i = 1; i <= U.antal; i++) {
      const tr = U.tr(i); taMin(o1, tr); G.andasTill(o1, 0.3); yield* gor(i, tr, slump(0.94, 1.07));
      if (i === U.antal || bryt(o1)) break; const paus = (0.08 + 0.35 * tr * tr) * U.vila; yield* hall(o1, st, (s) => s > paus);
    }
  }
  // (varannan: den ena är på väg ner när den andra börjar)
  function* varannan(o1, q, k, U, st, i, tr, v, upp, ner) {
    const a = k[i % 2]; yield* dra(o1, q, { [a]: 1, lu: -0.05 * tr }, upp * v * U.upp, st, trog(tr)); yield* hall(o1, () => st(q), (s) => s > 0.08 + U.topp); yield* dra(o1, q, { [a]: 0, lu: 0 }, ner * v * U.ner, st);
  }

  const fas = new Map(folk.map((o1) => [o1, slump(0, 9)]));
  const skakar = (o1, tr) => (tr > 0.6 ? 0.012 * (tr - 0.4) * darr(nu(), fas.get(o1)) : 0);

  const OVN = {
    // c0, c1: hur långt upp var och en är
    * curl(o1) {
      const U = G.upplagg(o1, 'curl'); const satt = U.satt; const Z = o1.satt.hantel; let tr0 = 0; const q = { c0: 0, c1: 0, lu: 0 };
      const st = () => star1(o1, (p, F) => [q.c0, q.c1].map((c, i) => arm(p, F, i, { th: 0.03 + 0.24 * mjuk(c), fi: lerp(0.12, 2.05, c) + skakar(o1, tr0) * mjuk(c * 2), ut: lerp(Z.ut, Z.ut - 0.08, c), ut2: lerp(0.06, 0, c), v: satt === 'tummen' ? 0 : mjuk(c * 1.7) })), { lu: q.lu, nk: 0.05, upp: Math.max(q.c0, q.c1) });
      yield* blanda(o1, st, 0.35);
      yield* setet(o1, U, st, function* (i, tr, v) {
        tr0 = tr; if (satt === 'varannan') { yield* varannan(o1, q, ['c0', 'c1'], U, st, i, tr, v, 0.72 + 0.4 * tr * tr, 0.78); return; }
        // (ryggen hjälper till mer ju tröttare hen är)
        yield* dra(o1, q, { c0: 1, c1: 1, lu: -0.03 - 0.12 * tr * tr }, (0.78 + 0.5 * tr * tr) * v * U.upp, st, trog(tr)); yield* hall(o1, st, (s) => s > 0.1 + U.topp); yield* dra(o1, q, { c0: 0, c1: 0, lu: 0 }, 1.05 * v * U.ner, st);
      });
    },
    // e0, e1: hur högt var och en är. fram: framåt i stället för åt sidan
    * lyft(o1) {
      const U = G.upplagg(o1, 'lyft'); const fram = U.satt === 'fram'; const Z = o1.satt.hantel; let tr0 = 0; const q = { e0: 0, e1: 0, lu: 0 };
      const st = () => star1(o1, (p, F) => [q.e0, q.e1].map((e, i) => { const h = 1.46 * e + skakar(o1, tr0) * e; return fram ? arm(p, F, i, { th: 0.03 + h, fi: lerp(0.1, 0.12, e), ut: lerp(Z.ut, 0.05, mjuk(e * 1.5)), ut2: 0.04, v: -mjuk(e * 1.6) }) : arm(p, F, i, { th: 0.05, fi: lerp(0.1, 0.32, e), ut: lerp(Z.ut, 0.24, e) + h * 0.86, ut2: 0.06 + h * 0.96 }); }), { lu: q.lu, upp: Math.max(q.e0, q.e1), ax: 2.5 * Math.max(q.e0, q.e1), nk: 0.02 });
      yield* blanda(o1, st, 0.35);
      yield* setet(o1, U, st, function* (i, tr, v) {
        tr0 = tr; if (fram) { yield* varannan(o1, q, ['e0', 'e1'], U, st, i, tr, v, 0.75 + 0.35 * tr * tr, 0.9); return; }
        const nar = 1 - 0.24 * tr * tr; // (når inte lika högt på slutet)
        yield* dra(o1, q, { e0: nar, e1: nar, lu: -0.03 - 0.05 * tr }, (0.8 + 0.45 * tr * tr) * v * U.upp, st, trog(tr)); yield* hall(o1, st, (s) => s > 0.12 + U.topp); yield* dra(o1, q, { e0: 0, e1: 0, lu: 0 }, 1.1 * v * U.ner, st);
      });
    },
    // u0, u1: hur högt var och en är, från axlarna och upp bredvid huvudet. kn: ner i knäna, för fart
    * press(o1) {
      const U = G.upplagg(o1, 'press'); let tr0 = 0; const q = { u0: 0, u1: 0, lu: 0, kn: 0 }; const F1 = o1.F; const x0 = F1.w * 0.88 + 27; const x1 = Math.max(F1.head.rx + 15, x0 - 6); const hel = F1.a + F1.b; const topp = Math.sqrt(hel * hel - (x1 - F1.w * 0.88) ** 2) + 3.2 + F1.arm * 1.2;
      const st = () => star1(o1, (p, F) => [q.u0, q.u1].map((u, i) => {
        const A = ur(p, sp(i) * F.w * 0.88, F.torso - 10 + (p.ax || 0), 0); const x = lerp(x0, x1, mjuk(u)) + 3 * Math.sin(PI * kl(u));
        return { l: lerp(F.al, 1, mjuk(u)), p: V(A.x + sp(i) * (x - F.w * 0.88), A.y + lerp(15, topp, u) + 60 * skakar(o1, tr0) * u, A.z + lerp(9, 2, u)), y: V(-sp(i) * 0.35 * (1 - u), 0, 1), z: V(-sp(i) * 0.12, -1, 0), pole: V(sp(i), -0.95, 0.3) };
      }), { lu: q.lu, kn: q.kn, upp: Math.max(q.u0, q.u1), ax: 3 * Math.max(q.u0, q.u1), nk: -0.05 });
      // (upp till axlarna med lite fart från knäna)
      yield* dra(o1, { k: 0 }, { k: 1 }, 0.3, (x) => star1(o1, HANGER, { kn: 7 * x.k, lu: 0.05 * x.k })); yield* blanda(o1, st, 0.8); yield* hall(o1, st, (s) => s > 0.4);
      yield* setet(o1, U, st, function* (i, tr, v) {
        tr0 = tr; if (U.satt === 'varannan') { yield* varannan(o1, q, ['u0', 'u1'], U, st, i, tr, v, 0.72 + 0.4 * tr * tr, 0.7); return; }
        const fart = U.satt === 'knan'; if (fart) yield* dra(o1, q, { kn: 11 }, 0.3 * v, st);
        yield* dra(o1, q, { u0: 1, u1: 1, kn: 0, lu: -0.05 * tr }, (fart ? 0.5 : 0.85 + 0.6 * tr * tr) * v * U.upp, st, fart ? (u) => 1 - (1 - u ** 1.4) ** 2.2 : trog(tr)); yield* hall(o1, st, (s) => s > 0.12 + U.topp); yield* dra(o1, q, { u0: 0, u1: 0, lu: 0 }, 0.95 * v * U.ner, st);
      });
    },
    // f: foten framåt, h: hur mycket den är lyft, d: ner. s: vilken fot
    * utfall(o1) {
      const U = G.upplagg(o1, 'utfall'); U.ner = Math.max(0.92, U.ner); U.upp = Math.max(0.92, U.upp); /* (stegen tål inte att gå fortare) */ const F1 = o1.F; const lang = F1.legs * (o1.k === 'dj' ? 0.82 : 0.98); const djup = o1.hoft - (13 + o1.sh * 1.18); const q = { f: 0, h: 0, d: 0 }; let s = slump() < 0.5 ? 0 : 1; let tr0 = 0; let ner = 1;
      const st = () => {
        har(o1); const F = o1.F; const a = andas(o1); const ta = 0.95 * mjuk(q.d * 1.15) * mjuk(q.f); const [ff, fu] = rull(ta); const w = q.f * (0.5 + 0.03 * q.d);
        const p = { hoft: [o1.hoft - 1.4 - 0.05 * lang * q.f - djup * ner * q.d, lang * w - 1.5], hx: sp(s) * -4 * q.h + 0.9 * tr0 * Math.sin(nu() * 7.3) * q.d, lut: 0.04 + 0.01 * a + 0.06 * q.d, ax: a - 1, huvud: [0.05 - 0.05 * q.d, 0, 0.02 * gung(nu() * 0.8 + o1.fas)], kna: [V(-0.12, 0.05, 1), V(0.12, 0.05, 1)] };
        p.fot = [0, 1].map((j) => (j === s ? [sp(j) * F.w * 0.42, lang * q.f, sp(j) * 0.08, 11 * q.h, -0.22 * q.h] : [sp(j) * F.w * 0.42, ff, sp(j) * 0.12, fu, ta]));
        p.kna[1 - s] = V(sp(1 - s) * 0.12, lerp(0.05, -0.75, q.d * q.f), 1); p.armar = HANGER(p, F, o1);
        return varld(p, { x: o1.x, z: o1.z, vr: o1.vr, y: golv(o1.x, o1.z) }, F);
      };
      yield* blanda(o1, st, 0.6);
      yield* setet(o1, U, st, function* (i, tr, v) {
        tr0 = tr; ner = 1 - 0.18 * tr * tr; const f = (0.95 + 0.25 * tr) * v;
        // fram med foten, ner med det bakre knät strax över golvet, upp och tillbaka i ett tryck
        yield* dra(o1, q, { f: 0.55, h: 1 }, 0.3 * f * U.ner, st, (u) => u * u * (1.6 - 0.6 * u)); yield* dra(o1, q, { f: 1, h: 0, d: 0.22 }, 0.27 * f * U.ner, st, (u) => 1 - (1 - u) ** 1.7); yield* dra(o1, q, { d: 1 }, 0.55 * f * U.ner, st);
        yield* hall(o1, st, (x) => x > 0.06 + U.botten); yield* dra(o1, q, { d: 0.2 }, (0.42 + 0.3 * tr * tr) * f * U.upp, st, trog(tr)); yield* dra(o1, q, { f: 0.5, h: 1, d: 0 }, 0.26 * f * U.upp, st, (u) => u * u * (1.6 - 0.6 * u)); yield* dra(o1, q, { f: 0, h: 0 }, 0.3 * f * U.upp, st, (u) => 1 - (1 - u) ** 1.7);
        s = 1 - s;
      });
    },
    // d: ner, 0–1
    * boj(o1) {
      const U = G.upplagg(o1, 'hantelboj'); const q = { d: 0 }; const bred = Math.max(0.5, o1.satt.hantel.bred); const n = 13 + o1.sh * 1.16; let tr0 = 0;
      const st = () => {
        har(o1); const F = o1.F; const a = andas(o1); const d = q.d; const hz = lerp(-1.5, -14 - o1.th * 0.6, mjuk(d * 1.05));
        const p = { hoft: [lerp(o1.hoft - 1.4, n, d) + 25 * skakar(o1, tr0) * d, hz], hx: 0.7 * gung(nu() + o1.fas), lut: 0.03 + 0.01 * a + 0.46 * mjuk(d), ax: a - 1, huvud: [0.02 - 0.42 * mjuk(d), 0, 0], fot: [[-F.w * bred, -2, -0.42], [F.w * bred, 0, 0.42]], kna: [V(-0.62, 0.05, 1), V(0.62, 0.05, 1)] };
        p.armar = [0, 1].map((i) => arm(p, F, i, { ut2: 0.06, ut: o1.satt.hantel.ut + 0.1 * d })); return varld(p, { x: o1.x, z: o1.z, vr: o1.vr, y: golv(o1.x, o1.z) }, F);
      };
      yield* blanda(o1, st, 0.6);
      yield* setet(o1, U, st, function* (i, tr, v) { tr0 = tr; yield* dra(o1, q, { d: 1 }, 1.05 * v * U.ner, st); yield* hall(o1, st, (s) => s > 0.06 + U.botten); yield* dra(o1, q, { d: 0 }, (0.8 + 0.65 * tr * tr) * v * U.upp, st, trog(tr)); });
    },
    // en runda genom rummet, och tillbaka
    * barande(o1) {
      const u = { arm: BAR, u: () => { har(o1); return 0; } }; const N = IH.NAT.noder; const varv = slump() < 0.35 ? 2 : 1; o1.bokad = [S.x, S.z];
      try {
        for (let i = 0; i < varv && !bryt(o1); i++) {
          const l = MAL.filter((n) => N[n] && IH.fritt(o1, n) && !IH.passeras(o1, n)); if (!l.length) break; const n = l[Math.floor(slump(0, l.length - 0.001))];
          const x = N[n][0] + slump(-14, 14); const z = N[n][1] + slump(-14, 14); o1.minNu = 'fokus';
          yield* ga(o1, [...IH.vag(o1, n), [x, z]], kl(Math.atan2(S.x - x, S.z - z) * 0.6, -1.1, 1.1), null, u); o1.var = 'runda'; o1.flas = Math.max(o1.flas, 0.45);
          const s0 = slump(0.3, 1.1); yield* hall(o1, () => { har(o1); return star(o1, BAR); }, (s) => s > s0 || bryt(o1)); o1.minNu = 'kamp';
          yield* ga(o1, [...IH.vag(o1, 'hantlar'), [S.x, S.z]], S.vr, null, u); o1.flas = Math.max(o1.flas, 0.65);
        }
      } finally { o1.bokad = null; }
      plats(o1, S); yield* blanda(o1, () => vantar(o1), 0.5);
    },
  };
  const MAL = ['fa', 'fb', 'andan', 'lyft0', 'brakV', 'hejaH'];
  const GILLAR = { curl: [1.5, 1.1, 0.8], lyft: [0.8, 1.2, 1.1], press: [1.4, 0.8, 1], utfall: [0.6, 1, 1.3], boj: [1, 0.9, 1], barande: [1.2, 1, 0.8] };

  // ---------- vem, och när ----------

  const andra = (o1) => folk.filter((x) => x !== o1);
  // (armarna tar plats: ingen annan får stå intill)
  const rymd = (o1, l = 142) => andra(o1).every((x) => [[x.x, x.z], ...(x.mal ? [x.mal] : []), ...(x.bokad ? [x.bokad] : [])].every(([a, b]) => Math.hypot(a - S.x, b - S.z) > l));
  const kan = (o1) => !X.vem && IH.fritt(o1, 'hantlar') && !G.vantad('hantlar', o1) && !G.natt();
  const lust = (o1) => !G.stilla && nu() > (o1.hantT ?? 0) && kan(o1) && rymd(o1);
  const TAR = [[-84, 6], [84, 6], [0, 58]].map(([x, z]) => lokalt(S, x, z));
  function valj(o1) {
    if (X.tvinga) return X.tvinga; const i = folk.indexOf(o1);
    const l = Object.keys(OVN).filter((n) => n !== X.forra && n !== o1.hantF && (n !== 'barande' || (!SK.nu && !SK.ko.length && !G.upptaget() && MAL.some((m) => IH.fritt(o1, m)))));
    return G.lott(l.map((n) => [n, GILLAR[n][i] * G.form(o1, n)]));
  }
  // bara: hen är skickad hit
  function* tranar(o1, bara = false) {
    X.vem = o1; o1.gor = 'hantlar'; o1.blick = null; o1.hantT = nu() + slump(60, 150);
    try {
      yield* ga(o1, o1.direkt || (o1.var === 'hantlar' && Math.hypot(o1.x - S.x, o1.z - S.z) < 60) ? [[S.x, S.z]] : [...IH.vag(o1, 'hantlar'), [S.x, S.z]], S.vr, V(S.x, 20, S.z + 30)); o1.var = 'hantlar'; o1.direkt = false; if (bryt(o1)) return;
      o1.upptar = TAR; if (slump() < 0.6) yield* G.laddar(o1); if (bryt(o1)) return;
      const antal = bara || slump() < 0.45 ? 2 : 1; o1.minNu = 'fokus';
      yield* blanda(o1, () => nere(o1), 1.15); for (const h of par) h.hos = o1; yield* hall(o1, () => { har(o1); return nere(o1); }, (s) => s > 0.15); yield* blanda(o1, () => vantar(o1), 1.05);
      for (let i = 0; i < antal && !bryt(o1); i++) {
        if (i) { o1.minNu = 'bas'; const s0 = slump(1.6, 3.6); yield* hall(o1, () => { G.tittaPa(o1); return vantar(o1); }, (s) => s > s0 || bryt(o1)); o1.blick = null; if (bryt(o1)) break; }
        const n = valj(o1); X.forra = o1.hantF = n; o1.upptar = n === 'barande' ? null : TAR; yield* OVN[n](o1); o1.upptar = TAR; yield* blanda(o1, () => vantar(o1), 0.6);
      }
      o1.minNu = 'bas'; yield* blanda(o1, () => nere(o1), 1.1); for (const h of par) h.hos = null; G.duns(0.35); o1.fs = [[-o1.F.w * 0.46, -4, -0.26], [o1.F.w * 0.46, -2, 0.28]]; yield* blanda(o1, () => star(o1), 1.05);
    } finally { X.vem = null; o1.upptar = null; o1.gor = null; o1.minNu = 'bas'; for (const h of par) h.hos = null; }
  }

  return { lust, kan, tranar, vem: () => X.vem, visa, OVN, X, par };
}
