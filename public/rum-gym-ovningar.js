// Övningarna i gymmet (rum-gym.js) utöver bänkpressen och marklyftet:
//
//   för sig själv, den tredje medan de andra har bänken (valj: aldrig samma som förra gången)
//     rodd       framåtlutad på plattformen, stången från raka armar till magen
//     frivand    från golvet till axlarna i ett svep, och sedan några frontböj innan stången går ner igen
//     rep        hopprep. DL hoppar tungt med ett litet mellanhopp, DT springer i det, DJ hoppar högt och löst. Ibland
//                fastnar det, och då kastas det bakåt över huvudet igen. Annars ligger det på golvet.
//   två och två, mellan två set i bänken (kanske): de som just har pressat och passat
//     boll       medicinbollen från bröst till bröst över mattan
//     situps     den ena på mattan, den andra vid fötterna räknar med huvudet
//
// En ställning räknas ur några få siffror (q), och det är siffrorna som glider: då är händerna kvar på stången hela
// tiden (dra: till ett läge, svep: genom flera utan att stanna). Repet är räknat ur vinkeln medan någon hoppar, och
// annars hänger och faller det av sig självt (repet).
//
// Ropas någon till mattan, eller ska ni lyfta er stång, slutar allt efter repetitionen och läggs undan (slut, bryt).
//
// Den som är skickad till mattan (rum-gym-station.js) gör sina situps ensam (ensam).
//
//   ovningar(G) → { valj(o1, bara), [övningen](o1), kanske(a, b), iPar(o1), par(o1), ensam(o1, bryt), pagar(), steg(d) }

import { darr, gung, rull } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const PI = Math.PI; const G9 = 981;
// Tyngden för den som hoppar och för det man kastar. Med de stora huvudena är vi ungefär tre meter höga i rummets mått, och
// det är kroppen ögat mäter med: med 981 såg det ut som på månen.
const TY = 1500;
// Från a (farten va) till b (farten vb) på tiden T, som läge efter t: farten hänger ihop i båda ändarna.
const bana = (a, va, b, vb, T, t) => { const x = kl(t / T); const y = x * x; const z = y * x; return (2 * z - 3 * y + 1) * a + (z - 2 * y + x) * T * va + (3 * y - 2 * z) * b + (z - y) * T * vb; };

export function ovningar(G) {
  const { THREE, V, E, ur, varld, sp, slump, nu, dt, L, MATT, TR, MA, TH, folk, SK, blanda, hall, ga, star, plats, golv, under, lokalt, andas, staende, boj, knabak, BAK, marklyft, lyftHojd, GOLV_Y, huvudet, bryt } = G;
  const T0 = (F) => F.torso - 10;

  // q till mal på tid sekunder; st(q): ställningen
  function* dra(o1, q, mal, tid, st, kurva = mjuk) { const f = { ...q }; for (let u = 0; u < 1;) { u = Math.min(1, u + dt() / tid); const e = kurva(u); for (const k of Object.keys(mal)) q[k] = lerp(f[k], mal[k], e); o1.P = st(q); yield; } }
  // q genom lägena [[tid, mal], …] i ett enda svep: farten bryts inte vid dem. vid(t): varje bild
  function* svep(o1, q, lagen, st, vid) {
    const l = [[0, { ...q }]]; for (const [t, m] of lagen) l.push([t, { ...l[l.length - 1][1], ...m }]);
    const n = l.length - 1; const slut = l[n][0];
    const lut = (k, i) => { if (i === 0 || i === n) return 0; const a = (l[i][1][k] - l[i - 1][1][k]) / (l[i][0] - l[i - 1][0]); const b = (l[i + 1][1][k] - l[i][1][k]) / (l[i + 1][0] - l[i][0]); return a * b > 0 ? (2 * a * b) / (a + b) : 0; };
    for (let t = 0; t < slut;) {
      t = Math.min(slut, t + dt()); let i = 0; while (i < n - 1 && t > l[i + 1][0]) i++;
      const h = l[i + 1][0] - l[i][0]; const u = (t - l[i][0]) / h; const u2 = u * u; const u3 = u2 * u;
      for (const k of Object.keys(q)) q[k] = (2 * u3 - 3 * u2 + 1) * l[i][1][k] + (u3 - 2 * u2 + u) * h * lut(k, i) + (3 * u2 - 2 * u3) * l[i + 1][1][k] + (u3 - u2) * h * lut(k, i + 1);
      if (vid) vid(t); o1.P = st(q); yield;
    }
  }

  // ---------- stången på plattformen ----------

  // q: höften (hy, hz), ryggen (lut), nacken (nk), axlarna (ax), stången (by, bz), hur mycket armarna har slagit runt under
  // den (v: 0 hänger i den, 1 ligger den på axlarna), knäna bakom stången (kb), på tå (ta) och armbågarna bakåt (ro)
  const FRAMFOR = (323 * PI) / 180;
  const POLER = [[0, [1, 0, -0.5]], [0.35, [1, 0.2, -0.6]], [0.68, [0.75, -1, -0.15]], [1, [0.4, -0.55, 1]]];
  const pol = (v, i) => { let k = 0; while (k < POLER.length - 2 && v > POLER[k + 1][0]) k++; const [a, A] = POLER[k]; const [b, C] = POLER[k + 1]; const u = mjuk((v - a) / (b - a)); return V(sp(i) * lerp(A[0], C[0], u), lerp(A[1], C[1], u), lerp(A[2], C[2], u)); };
  function skiv(o1, q) {
    const F = o1.F; const a = andas(o1); const g = F.w * 1.04; const [ff, fu] = rull(q.ta);
    const p = { hoft: [q.hy, q.hz], hx: 0.6 * gung(nu() * 1.1 + o1.fas), lut: q.lut, ax: q.ax + a, huvud: [q.nk + 0.02 * a, 0, 0.025 * gung(nu() * 0.8 + o1.fas)], fot: [[-F.w * 0.5, -21 + ff, -0.5, fu, q.ta], [F.w * 0.5, -21 + ff, 0.5, fu, q.ta]] };
    knabak(o1, p, BAK(o1)); p.kna.forEach((k, i) => k.lerp(V(sp(i) * 0.6, 0, 1).normalize(), 1 - q.kb).normalize());
    TH.y = q.by; TH.z = q.bz;
    p.armar = [0, 1].map((i) => {
      const P = V(sp(i) * g, q.by, q.bz); const x = { l: lerp(o1.alM, F.al, mjuk(q.v * 2)), p: P, y: V(1, 0, 0), pole: pol(q.v, i).lerp(V(sp(i) * 0.55, 0.35, -1), q.ro) };
      if (q.v > 0 || q.ro > 0) { const ax = ur(p, sp(i) * F.w * 0.88, T0(F), 0).sub(P); const fi = lerp(Math.atan2(ax.y, ax.z), FRAMFOR, q.v); const m = lerp(ax.x / Math.hypot(ax.y, ax.z), sp(i) * 0.12, mjuk(q.v * 2)); x.z = V(m, Math.sin(fi), Math.cos(fi) - 0.35 * q.ro); }
      return x;
    });
    return varld(p, { x: TR.x, z: TR.z, vr: TR.vr, y: golv(TR.x, TR.z) }, F);
  }
  // samma läge som i marklyftet (u 0–1), som siffror
  function fran(o1, u) { const y = lyftHojd(o1, u); const p = boj(o1, y, -4, u, o1.F.w * 1.04, BAK(o1)); return { hy: p.hoft[0], hz: p.hoft[1], lut: p.lut, nk: p.huvud[0], ax: 2 * mjuk((u - 0.8) * 5), by: y, bz: 0, v: 0, kb: 1, ta: 0, ro: 0 }; }
  const ned = (o1) => Math.sqrt(o1.lenM ** 2 - (o1.F.w * 0.16) ** 2); // axlarna till stången, rakt ner
  function* greppa(o1) { yield* blanda(o1, () => marklyft(o1, 0), 1.25); const s0 = slump(0.4, 0.75); yield* hall(o1, () => marklyft(o1, 0), (s) => s > s0); }
  function* tillGolvet(o1, u0, tid) { for (let u = 0; u < 1;) { u = Math.min(1, u + dt() / tid); o1.P = skiv(o1, fran(o1, u0 * (1 - mjuk(u ** 1.1)))); yield; } TH.z = 0; G.duns(0.7); }

  // Rodd: höften bak och ryggen så låg som stången tillåter (skivorna ska gå fria från golvet).
  function lutad(o1) {
    if (o1.lutad) return o1.lutad;
    const F = o1.F; const T = T0(F); const ben = (o1.th + o1.sh) * 0.982; let lut = 0.98; let hy = 0; let hz = 0;
    for (let i = 0; i < 24; i++) { hz = -T * Math.sin(lut) - 1; hy = 13 + Math.sqrt(Math.max(1, ben ** 2 - (hz + 21) ** 2)) - 3; const c = (GOLV_Y + 9 + ned(o1) - 3 - hy) / T; lut = lerp(lut, Math.acos(kl(c, Math.cos(1), 0.95)), 0.5); }
    const s = Math.sin(lut); const c = Math.cos(lut); const d = F.depth * 0.9 + 5;
    const H = { hy, hz, lut, nk: -lut * 0.62, ax: 0, by: hy + 3 + T * c - ned(o1), bz: hz + T * s, v: 0, kb: 1, ta: 0, ro: 0 };
    const l1 = lut - 0.08; const M = { ...H, hy: hy + 1, lut: l1, nk: -l1 * 0.62 - 0.05, ax: 3.5, by: hy + 4 + T * 0.36 * Math.cos(l1) - d * Math.sin(l1), bz: hz + T * 0.36 * Math.sin(l1) + d * Math.cos(l1), ro: 1 };
    return (o1.lutad = [H, M]);
  }
  // från det ena läget till det andra med stången hängande i raka armar
  function* rakt(o1, q, till, tid) {
    const T = T0(o1.F); const hang = (x) => [x.hy + 3 + T * Math.cos(x.lut) - ned(o1), x.hz + T * Math.sin(x.lut)]; const f = { ...q }; const a = hang(f); const b = hang(till);
    yield* dra(o1, q, till, tid, (x) => { const w = kl((x.lut - f.lut) / (till.lut - f.lut)); const h = hang(x); x.by = h[0] + lerp(f.by - a[0], till.by - b[0], w); x.bz = h[1] + lerp(f.bz - a[1], till.bz - b[1], w); return skiv(o1, x); });
  }
  function* rodd(o1) {
    const [H, M] = lutad(o1); const U = { ...fran(o1, 1) }; const X = G.upplagg(o1, 'rodd'); const antal = X.antal; const fas = slump(0, 9); const st = (q) => skiv(o1, q); const fu = G.fusk().nar(o1, 'rodd', antal);
    yield* greppa(o1); const q = fran(o1, 0); o1.minNu = 'fokus';
    yield* dra(o1, q, H, 1.05, st); yield* hall(o1, () => st(q), (s) => s > 0.35);
    for (let i = 1; i <= antal; i++) {
      const tr = X.tr(i); const v = slump(0.94, 1.07); G.andasTill(o1, 0.3); o1.minNu = tr > 0.45 ? 'kamp' : 'fokus'; o1.flas = Math.max(o1.flas, tr * 0.8);
      // (ryggen hjälper till mer ju tröttare hen är, och den sista når knappt ända fram)
      const fusk = 0.13 * tr * tr; const nar = i === antal && tr > 0.85 ? 0.88 : 1; const m = Object.fromEntries(Object.keys(M).map((k) => [k, lerp(H[k], M[k], nar)]));
      m.lut -= fusk; m.nk += fusk * 0.6; { const T = T0(o1.F); m.by += T * 0.36 * (Math.cos(m.lut) - Math.cos(m.lut + fusk)); }
      yield* dra(o1, q, m, (0.52 + 0.34 * tr * tr) * v * X.upp, st, (u) => mjuk(u ** (0.9 + 0.35 * tr)));
      const darrar = tr > 0.6 ? 0.35 : 0; const topp = q.by; yield* hall(o1, () => { q.by = topp + darrar * darr(nu(), fas); return st(q); }, (s) => s > 0.1 + 0.12 * tr + X.topp); q.by = topp;
      yield* dra(o1, q, H, 0.85 * v * X.ner, st, (u) => mjuk(u ** 1.12));
      if (bryt(o1)) break;
      yield* hall(o1, () => st(q), (s) => s > 0.08 + 0.3 * tr);
      if (i === fu) yield* G.fusk().rodd(o1, () => st(q), () => st(q), () => rakt(o1, q, U, 0.95), (brattom) => rakt(o1, q, H, brattom ? 0.5 : 0.95), () => bryt(o1));
    }
    const f = { ...q }; const m = fran(o1, 0); o1.minNu = 'fokus'; Object.assign(q, f); yield* dra(o1, q, m, 0.7, st, (u) => mjuk(u ** 1.15)); TH.z = 0; G.duns(0.7);
    yield* hall(o1, () => marklyft(o1, 0), (s) => s > 0.3);
  }

  // Frivändningen: sakta från golvet, fort från knäna, upp på tå och axlarna med, under stången medan den svävar, och upp.
  function vandning(o1) {
    if (o1.vandn) return o1.vandn;
    const F = o1.F; const T = T0(F); const hS = o1.hoft; const topp = fran(o1, 1); const hzT = topp.hz; const n = ned(o1);
    // (stången på axlarna, strax under hakan)
    const pa = (q) => { const d = F.depth * 0.86 + 5; q.by = q.hy + 3 + Math.cos(q.lut) * (T - 1) - Math.sin(q.lut) * d; q.bz = q.hz + Math.sin(q.lut) * (T - 1) + Math.cos(q.lut) * d; return q; };
    const uppe = pa({ ...topp, hy: hS - 1, lut: -0.03, nk: -0.1, ax: 1.5, v: 1, kb: 0 });
    const nere = 13 + o1.sh * 1.12;
    const bojd = (d) => pa({ ...uppe, hy: lerp(uppe.hy, nere, d), hz: lerp(hzT, -21 - o1.th * 0.62, mjuk(d * 1.1)), lut: lerp(-0.03, 0.26, d), nk: lerp(-0.1, -0.3, d) });
    const strackt = { ...topp, hy: hS + 5, hz: hzT + 3, lut: -0.1, nk: -0.02, ax: 7, by: hS + 8 + Math.cos(0.1) * T + 7 - n + 3, bz: 4, v: 0.03, kb: 0.6, ta: 0.5 };
    const under = { ...strackt, hy: hS * 0.94, hz: hzT - 1, lut: 0.03, nk: -0.06, ax: 5, by: hS * 0.94 + 3 + T * 0.74, bz: hzT + F.depth + 10, v: 0.42, kb: 0, ta: 0.12 };
    return (o1.vandn = { uppe, bojd, strackt, under });
  }
  function* frivand(o1) {
    const { uppe, bojd, strackt, under } = vandning(o1); const st = (q) => skiv(o1, q); const X = G.upplagg(o1, 'frivand'); const antal = X.antal; const fas = slump(0, 9); const fu = G.fusk().nar(o1, 'frivand', antal, 1);
    yield* greppa(o1); const q = fran(o1, 0); G.andasTill(o1, 0.3); o1.minNu = 'kamp'; o1.flas = Math.max(o1.flas, 0.45);
    for (let u = 0; u < 1;) { u = Math.min(1, u + dt() / 0.86); Object.assign(q, fran(o1, 0.62 * u ** 1.75)); o1.P = st(q); yield; }
    yield* svep(o1, q, [[0.17, strackt], [0.36, under], [0.52, bojd(0.3)], [0.68, bojd(0.38)], [1.3, uppe]], st, (t) => { if (t > 0.5) o1.minNu = 'bit'; });
    yield* hall(o1, () => st(q), (s) => s > 0.7);
    for (let i = 1; i <= antal && !bryt(o1); i++) {
      const tr = X.tr(i); const v = slump(0.95, 1.06); const f = { d: 0 }; const s1 = (x) => { const m = bojd(kl(x.d)); m.by += 0.3 * tr * tr * darr(nu(), fas) * Math.sin(PI * kl(x.d)); Object.assign(q, m); return st(q); };
      G.andasTill(o1, 0.3); o1.minNu = 'fokus'; yield* dra(o1, f, { d: 1 }, (1.05 + 0.15 * tr) * v * X.ner, s1, (u) => mjuk(u ** 1.08)); if (X.botten) yield* hall(o1, () => s1(f), (s) => s > X.botten || bryt(o1));
      o1.minNu = tr > 0.6 ? 'vral' : 'kamp'; o1.flas = Math.max(o1.flas, 0.4 + 0.6 * tr);
      // (trögast en bit upp)
      yield* dra(o1, f, { d: 0 }, (0.9 + 0.75 * tr * tr) * v * X.upp, s1, (u) => { const e = mjuk(u ** 0.95); return e + (0.03 + 0.05 * tr) * (Math.sin(2 * PI * (e + 0.1)) - Math.sin(0.2 * PI)); });
      Object.assign(q, uppe); o1.minNu = 'fokus'; const paus = slump(0.35, 0.6) + 0.4 * tr; yield* hall(o1, () => st(q), (s) => s > paus);
      if (i === fu) { yield* G.fusk().frivand(o1, (u) => { o1.P = s1({ d: u }); }, () => st(q), () => bryt(o1)); Object.assign(q, uppe); }
    }
    // Ner: ett litet dopp, stången av axlarna och fångad i raka armar mot låren.
    o1.minNu = 'fokus'; const hang = fran(o1, 0.93);
    yield* svep(o1, q, [[0.24, { ...bojd(0.12), v: 0.94 }], [0.5, { ...under, ta: 0, by: under.by - 6, v: 0.4, hy: under.hy - 2 }], [0.78, hang], [0.98, fran(o1, 0.86)]], st);
    if (o1.k !== 'dj' && slump() < 0.6) {
      // (släpper den sista biten, och den studsar)
      for (let u = 0; u < 1;) { u = Math.min(1, u + dt() / 0.42); o1.P = st(fran(o1, lerp(0.86, 0.36, u ** 1.3))); yield; }
      TH.v = -150; TH.lost = true; const P = o1.P; const ut = (i) => V(sp(i) * Math.cos(TR.vr), 0, -sp(i) * Math.sin(TR.vr)); P.a.forEach((x, i) => { x.p.add(x.led.clone().applyQuaternion(x.q)); x.led = V(0, 0, 0); x.t = 'vila'; x.q = G.handQ(V(0, -1, 0).addScaledVector(ut(i), 0.3), ut(i)); }); o1.minNu = 'flam';
      yield* hall(o1, () => P, (s) => s > 0.12);
    } else { yield* tillGolvet(o1, 0.86, 0.95); yield* hall(o1, () => marklyft(o1, 0), (s) => s > 0.3); }
  }
  // Stången när ingen håller i den: faller, studsar två gånger och ligger still.
  function faller(d) {
    if (!TH.lost) return;
    TH.v -= G9 * d; TH.y += TH.v * d; if (TH.y < GOLV_Y) { TH.y = GOLV_Y; G.duns(kl(-TH.v / 260, 0.1, 1)); TH.v = TH.v < -45 ? -0.27 * TH.v : 0; if (!TH.v) TH.lost = false; }
    TH.z *= Math.exp(-d * 6);
  }

  // ---------- hopprepet ----------

  const RP = MATT.rep; const N = 44; const SEG = 6; const LANG = 372;
  const HT = [[-15, 2.4, 24], [15, 2.4, 24]]; // handtagen på golvet, i platsens axlar
  const R = { p: [], f: [], n: [], hos: null, w: 0, th: 0, sparr: 0, lang: LANG, vaken: 3, ht: [], v: [0, 0] };
  const rum = (S, x, y, z) => { const [a, b] = lokalt(S, x, z); return V(a, y + golv(a, b), b); };
  const repG = new THREE.BufferGeometry(); const repP = new Float32Array((N + 1) * SEG * 3); const repN = new Float32Array((N + 1) * SEG * 3);
  {
    const ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < SEG; j++) { const a = i * SEG + j; const b = i * SEG + ((j + 1) % SEG); ix.push(a, b, a + SEG, b, b + SEG, a + SEG); }
    repG.setIndex(ix); repG.setAttribute('position', new THREE.BufferAttribute(repP, 3).setUsage(THREE.DynamicDrawUsage)); repG.setAttribute('normal', new THREE.BufferAttribute(repN, 3).setUsage(THREE.DynamicDrawUsage));
  }
  const repM = new THREE.Mesh(repG, L.M('#d9cfb6', { roughness: 0.85, transparent: true })); repM.frustumCulled = false; repM.castShadow = repM.receiveShadow = true; L.ror.add(repM);
  const tra = L.M('#a8672f', { roughness: 0.45 }); const handtag = [0, 1].map(() => { const x = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 17, 12), tra); x.castShadow = x.receiveShadow = true; L.ror.add(x); return x; });
  const LIGGER = (i) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(sp(i) * Math.cos(RP.vr), 0, -sp(i) * Math.sin(RP.vr)));
  // (upprullat på golvet från början)
  for (let i = 0; i <= N; i++) { const s = i / N; const v = PI * (0.5 + 7.4 * s); const r = 11 + 4 * Math.sin(s * 9); R.p.push(rum(RP, r * Math.cos(v), 1.2 + 2 * Math.sin(PI * s), 39 + r * Math.sin(v))); R.f.push(R.p[i].clone()); R.n.push(V(0, 0, 0)); }
  for (const i of [0, 1]) R.ht.push({ p: rum(RP, ...HT[i]), q: LIGGER(i) });
  const TIPP = 9; const tipp = (i, ut) => ut.set(0, TIPP, 0).applyQuaternion(R.ht[i].q).add(R.ht[i].p);
  const tv = V(0, 0, 0); const tn = V(0, 0, 0); const tb = V(0, 0, 0); const ta = [V(0, 0, 0), V(0, 0, 0)];

  // Repet som en båge mellan handtagen, vid vinkeln th: 0 under fötterna, π/2 bakom, π över huvudet och 3π/2 framför.
  // m: måtten i den här bilden (matt). Över händerna reser sig bågen fortare än en cirkel (hog): huvudena är stora, och
  // annars ser det ut som om repet går in genom öronen när det är bakom dem.
  const hog = (c) => (c < 0 ? c * (1.5 - 0.5 * c * c) : c);
  function matt(h) { const y0 = golv(h.x, h.z); const hy = (ta[0].y + ta[1].y) / 2; const upp = huvudet(h).y + h.F.head.ry + 18 - hy; const ner = hy - y0 + 3; /* (en aning för långt: det slår i golvet) */ return { y0, upp, ner, djup: (upp + ner) * 0.37, sx: Math.sin(h.vr), sz: Math.cos(h.vr) }; }
  function bage(m, th, u, ut) {
    const b = Math.sin(PI * u) ** 0.36; const v = th - 0.3 * (b - 1); const c = Math.cos(v); const s = Math.sin(v);
    const e = 1 - 2 * u; const k = Math.sign(e) * Math.abs(e) ** 0.62; // (rakare sidor än en halvcirkel)
    const x = 0.5 - 0.5 * k * (1 + 0.55 * b * (0.5 - 0.5 * c));
    ut.lerpVectors(ta[0], ta[1], x); ut.y += -hog(c) * b * (c > 0 ? m.ner : m.upp); const z = -s * b * m.djup; ut.x += z * m.sx; ut.z += z * m.sz; if (ut.y < m.y0 + 1.4) ut.y = m.y0 + 1.4;
    return ut;
  }
  // Fart: när repet går runt syns det som det gör på riktigt, som ett drag i luften efter sig (S.th: hur stor vinkel det
  // hinner på en fyrtiondels sekund), och själva repet blir tunnare att se.
  const SN = 6; const SM1 = N / 2; const SV = { th: 0, forra: null, m: null };
  {
    const g = new THREE.BufferGeometry(); const ix = []; const M = SM1 + 1; for (let j = 0; j < SN; j++) for (let i = 0; i < SM1; i++) { const a = j * M + i; ix.push(a, a + 1, a + M, a + 1, a + M + 1, a + M); }
    g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * (SN + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const f = new Float32Array(M * (SN + 1) * 4); for (let j = 0; j <= SN; j++) for (let i = 0; i < M; i++) f.set([1, 1, 1, (j / SN) ** 1.6 * Math.min(1, Math.sin((PI * i) / SM1) * 2.4)], (j * M + i) * 4);
    g.setAttribute('color', new THREE.BufferAttribute(f, 4));
    SV.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#cfc3a4', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 })); SV.m.frustumCulled = false; SV.m.visible = false; L.ror.add(SV.m);
  }
  function draget(h, m, d) {
    const v = SV.forra == null || !d ? 0 : R.th - SV.forra; SV.forra = R.th; const mal = kl(Math.abs(v) > 1.5 ? 0 : v / Math.max(d, 1e-3) / 40, -0.5, 0.5); SV.th += (mal - SV.th) * (1 - Math.exp(-d * 14));
    const f = mjuk((Math.abs(SV.th) - 0.05) / 0.2) * R.w; repM.material.opacity = 1 - 0.35 * f; SV.m.visible = f > 0.01; if (!SV.m.visible) return; SV.m.material.opacity = 0.3 * f;
    const p = SV.m.geometry.attributes.position; for (let j = 0; j <= SN; j++) for (let i = 0; i <= SM1; i++) { bage(m, R.th - SV.th * (1 - j / SN), i / SM1, tn); p.setXYZ(j * (SM1 + 1) + i, tn.x, tn.y, tn.z); } p.needsUpdate = true;
  }
  // Benen är i vägen för repet (R.sparr: 1 framför smalbenen, −1 bakom hälarna): där tar det stopp, och faller ner.
  function sparra(h, p, f) {
    const cs = Math.cos(h.vr); const sn = Math.sin(h.vr); const dx = p.x - h.x; const dz = p.z - h.z; const a = Math.abs(dx * cs - dz * sn); const y = p.y - golv(h.x, h.z); if (a > h.F.w * 0.66 || y > h.F.legs * 0.8) return;
    const b = dx * sn + dz * cs; const mot = R.sparr > 0 ? (y < 9 ? 29 : 11) - b : b + 17; if (mot <= 0 || mot > 60) return;
    const u = R.sparr * Math.min(mot, 9); p.x += u * sn; p.z += u * cs; f.x = lerp(f.x, p.x, 0.6); f.z = lerp(f.z, p.z, 0.6);
  }
  // Bågen med lika långt mellan punkterna (JB). Ligger de ojämnt rycks repet ihop när det släpps, och slungas i väg.
  const JB = Array.from({ length: N + 1 }, () => V(0, 0, 0)); const RA = Array.from({ length: N + 1 }, () => V(0, 0, 0)); const RL = new Float32Array(N + 1);
  function jamn(m) {
    for (let i = 0; i <= N; i++) { bage(m, R.th, i / N, RA[i]); RL[i] = i ? RL[i - 1] + RA[i].distanceTo(RA[i - 1]) : 0; }
    const hel = RL[N]; let k = 0; for (let i = 0; i <= N; i++) { const x = (hel * i) / N; while (k < N - 1 && RL[k + 1] < x) k++; JB[i].lerpVectors(RA[k], RA[k + 1], kl((x - RL[k]) / Math.max(1e-4, RL[k + 1] - RL[k]))); } return hel;
  }
  const DEL = 3; const fore = Array.from({ length: N + 1 }, () => V(0, 0, 0)); // (så många steg räknas det i per bild, och var det var i förra bilden)
  function repet(d) {
    for (let i = 0; i <= N; i++) fore[i].copy(R.p[i]);
    // handtagen: i händerna, eller fallande
    const h = R.hos;
    for (const i of [0, 1]) {
      const H = R.ht[i];
      if (h) { const a = h.P.a[i]; H.q.copy(a.q); H.p.set(0, 3.5, 0).applyQuaternion(a.q).add(a.p); R.v[i] = 0; } else if (R.vaken > 0) { const y = golv(H.p.x, H.p.z) + 2; if (H.p.y > y) { R.v[i] -= TY * d; H.p.y = Math.max(y, H.p.y + R.v[i] * d); } H.q.slerp(LIGGER(i), 1 - Math.exp(-d * 9)); }
      tipp(i, ta[i]);
    }
    if (h) R.vaken = 3; else if (R.vaken > 0) R.vaken -= d; else return;
    if (R.w < 1) {
      const n = DEL; const s = Math.min(d, 0.05) / n; R.lang += (LANG - R.lang) * (1 - Math.exp(-d * 1.5)); const l = R.lang / N;
      for (let k = 0; k < n; k++) {
        for (let i = 1; i < N; i++) { const p = R.p[i]; const f = R.f[i]; tv.subVectors(p, f).multiplyScalar(0.992); f.copy(p); p.add(tv); p.y -= TY * s * s; if (h && R.sparr) sparra(h, p, f); const y = golv(p.x, p.z) + 1.3; if (p.y < y) { p.y = y; f.x = lerp(f.x, p.x, 0.5); f.z = lerp(f.z, p.z, 0.5); f.y = y; } }
        R.p[0].copy(ta[0]); R.p[N].copy(ta[1]);
        for (let m = 0; m < 14; m++) for (let j = 0; j < N; j++) { const i = m % 2 ? N - 1 - j : j; const a = R.p[i]; const b = R.p[i + 1]; tv.subVectors(b, a); const q = tv.length(); if (q <= l) continue; tv.multiplyScalar((q - l) / q); if (i === 0) b.sub(tv); else if (i === N - 1) a.add(tv); else { tv.multiplyScalar(0.5); a.add(tv); b.sub(tv); } }
        // (det är lite styvt: inga skarpa veck)
        for (let i = 1; i < N; i++) { tv.addVectors(R.p[i - 1], R.p[i + 1]).multiplyScalar(0.5).sub(R.p[i]).multiplyScalar(0.16); R.p[i].add(tv); R.f[i].add(tv); }
      }
    }
    if (R.w > 0 && h) { const m = matt(h); R.lang = Math.max(LANG, jamn(m) * 1.01); // (farten följer med när det släpps: den är per steg, inte per bild. Annars flög det i väg tre gånger så fort)
      for (let i = 0; i <= N; i++) { const p = R.p[i]; tv.subVectors(p, R.f[i]); p.lerp(JB[i], R.w); tn.subVectors(p, fore[i]).multiplyScalar(1 / DEL); R.f[i].copy(p).sub(tv.lerp(tn, R.w)); }
       draget(h, m, d); } else if (SV.m.visible) { SV.m.visible = false; SV.th = 0; SV.forra = null; repM.material.opacity = 1; }
    for (let i = 0; i <= N; i++) {
      const p = R.p[i]; tv.subVectors(R.p[Math.min(N, i + 1)], R.p[Math.max(0, i - 1)]).normalize(); tn.set(0.31, 0.12, 0.94); if (Math.abs(tv.dot(tn)) > 0.93) tn.set(0.2, 0.97, 0.1); tn.addScaledVector(tv, -tn.dot(tv)).normalize(); tb.crossVectors(tv, tn);
      for (let j = 0; j < SEG; j++) { const v = (2 * PI * j) / SEG; const c = Math.cos(v); const s = Math.sin(v); const o = (i * SEG + j) * 3; for (const [m, k] of [['x', 0], ['y', 1], ['z', 2]]) { const x = tn[m] * c + tb[m] * s; repN[o + k] = x; repP[o + k] = p[m] + 1.15 * x; } }
    }
    repG.attributes.position.needsUpdate = repG.attributes.normal.needsUpdate = true;
    for (const i of [0, 1]) { handtag[i].position.copy(R.ht[i].p); handtag[i].quaternion.copy(R.ht[i].q); }
  }

  // Hur var och en hoppar. fart: varv i sekunden; hopp: [när på varvet, hur högt]; vaxlar: en fot i taget; miss: hur ofta det fastnar
  const HOPP = { dl: { fart: 1.28, hopp: [[0, 14], [0.5, 3.5]], miss: 0.75, hand: 5, bred: 0.38 }, dt: { fart: 2.3, hopp: [[0, 7.5]], vaxlar: true, miss: 0.3, hand: 3, bred: 0.24 }, dj: { fart: 1.7, hopp: [[0, 11]], miss: 0.5, hand: 6, bred: 0.3 } };
  // Höjden vid c (varv): i luften en kastparabel (TY). I golvet tar benen emot farten och ger tillbaka den: fort ner,
  // djupast i mitten och fort upp. D: hur mjuka benen är. (sista: varvet där det tar slut. Då, och på det första, står hen
  // kvar i golvet.)
  function hojden(S, fart, c, sista) {
    const H = []; for (let n = Math.floor(c) - 1; n < c + 2; n++) for (const [m, h] of S.hopp) { const x = n + m < 0.9 || n + m > sista - 0.1 ? 0 : h; H.push({ m: n + m, h: x, b: fart * Math.sqrt((2 * x) / TY), v: Math.sqrt(2 * TY * x) }); }
    let i = 0; while (i < H.length - 2 && c > H[i + 1].m) i++; const a = H[i]; const b = H[i + 1];
    if (a.h && c < a.m + a.b) return a.h * (1 - ((c - a.m) / a.b) ** 2); if (b.h && c > b.m - b.b) return b.h * (1 - ((c - b.m) / b.b) ** 2);
    const t0 = a.m + a.b; const T = b.m - b.b - t0; const x = kl((c - t0) / T); const x3 = x ** 3; const x4 = x3 * x; const x5 = x4 * x;
    const y = (T / fart) * (-a.v * (x - 6 * x3 + 8 * x4 - 3 * x5) + b.v * (7 * x4 - 4 * x3 - 3 * x5)); return y / (1 - Math.min(0, y) / S.D);
  }
  // Repets vinkel vid c (varv): tungt nedåt och trögt uppåt, så att det går fortast under fötterna och långsammast över huvudet,
  // mer ju långsammare det snurrar. varv: tvärtom, varvet när repet är vid vinkeln th.
  const RAD = 125; const sned = (f) => { const e = kl(TY / (RAD * (2 * PI * f) ** 2), 0, 0.35); return Math.sqrt((1 + e) / (1 - e)); };
  const vinkel = (c, f) => { const n = Math.round(c); const x = PI * (c - n); return 2 * PI * n + 2 * Math.atan2(sned(f) * Math.sin(x), Math.cos(x)); };
  const varv = (th, f) => Math.atan(Math.tan(th / 2) / sned(f)) / PI;
  // Axlarna, armarna och huvudet sitter löst: de blir kvar när kroppen far upp, lättar i luften och trycks ner när den landar.
  // En fjäder, där a är kroppens acceleration (o1.lyfts) i den här bilden.
  function dallrar(o1) {
    const x = o1.dall = o1.dall || { e: 0, v: 0 }; const a = o1.lyfts || 0; o1.lyfts = 0; const n = 4; const h = Math.min(dt(), 0.06) / n;
    for (let i = 0; i < n; i++) { x.v += (-a - 500 * x.e - 17 * x.v) * h; x.e += x.v * h; } return x.e;
  }
  // q: höjden (y), vinkeln (th), hur utåt händerna är (ut), hur högt var och en av fötterna är (f0, f1), huvudet ner (ner).
  // fi: var händerna är i sin cirkel, r: hur mycket större den är än vanligt
  const TA = 0.42; // (så högt på tå är man när man lättar och landar)
  function hoppar(o1, q) {
    const F = o1.F; const a = andas(o1); const S = HOPP[o1.k]; const djup = Math.max(0, -q.y); const luft = Math.max(0, q.y); const e = dallrar(o1); const bojd = (djup * djup) / (djup + 5); // (ryggen kommer efter benen: annars knyckte huvudet fram när fötterna tog i)
    // (hälarna går ner nästan till golvet när hen landar, och tårna pekar i luften)
    const tar = (TA + 0.1 * mjuk(luft / 9) - 0.27 * (1 - Math.exp(-djup / 4.5))) * q.ut;
    const p = { hoft: [o1.hoft + 0.3 * q.ut + rull(TA * q.ut)[1] - djup + luft, -1 - 0.6 * bojd * q.ut], hx: 0.8 * gung(nu() * 1.3 + o1.fas), lut: 0.03 + 0.019 * bojd + 0.12 * q.ner, ax: a + 0.75 * e, huvud: [0.02 - 0.016 * e - 0.008 * bojd + 0.3 * q.ner, 0, 0.03 * gung(nu() * 0.8 + o1.fas)], kna: [V(-0.28, 0.1, 1), V(0.28, 0.1, 1)] };
    p.fot = [0, 1].map((j) => { const lyft = j ? q.f1 : q.f0; const v = tar + 0.035 * lyft; const [ff, fu] = rull(v); return [sp(j) * F.w * lerp(0.4, S.bred, q.ut), ff - 0.55 * lyft + (j ? 1.5 : -1.5), sp(j) * 0.14, fu + luft + lyft, v]; });
    // (händerna går före repet och drar det med sig)
    const fi = q.fi ?? q.th + 0.6; const r = S.hand * q.ut * (1 + (q.r || 0)); const c = Math.cos(fi); const s = Math.sin(fi);
    p.armar = [0, 1].map((i) => ({
      p: ur(p, sp(i) * (F.w * 0.88 + lerp(9, 17, q.ut)), T0(F) * lerp(0.2, 0.36, q.ut) - r * c + 0.9 * e, lerp(6, 15, q.ut) - r * s),
      y: V(sp(i) * lerp(0.35, 0.95, q.ut), lerp(-0.9, -0.12, q.ut) - 0.2 * q.ut * c, 0.3 - 0.24 * q.ut * s), z: V(-sp(i) * 0.25, 0.6, -0.75), pole: V(sp(i) * 0.55, -0.35, -1),
    }));
    return varld(p, { x: o1.x, z: o1.z, vr: o1.vr, y: golv(o1.x, o1.z) }, F);
  }
  // ner efter handtagen
  function repner(o1) {
    const F = o1.F; const p = boj(o1, 7, 24, 0.05, 17); p.fot = [[-F.w * 0.46, -13, -0.3], [F.w * 0.46, -13, 0.3]];
    p.armar = [0, 1].map((i) => ({ l: o1.alM, p: V(sp(i) * 17, 4, 24), y: V(sp(i), 0, 0.12), z: V(0, 1, -0.45), pole: V(sp(i), 0.1, -0.5) }));
    return varld(p, { x: o1.x, z: o1.z, vr: o1.vr, y: golv(o1.x, o1.z) }, F);
  }
  // (repet slår ut en bit framför och bakom: där går ingen annan)
  const SLAR = [lokalt(RP, 0, 52), lokalt(RP, 0, -40)];
  function* rep(o1) { o1.upptar = SLAR; try { yield* hopprepet(o1); } finally { o1.upptar = null; } }
  function* hopprepet(o1) {
    const X = G.upplagg(o1, 'rep'); const S = { ...HOPP[o1.k], fart: HOPP[o1.k].fart * X.fart }; if (S.hopp.length === 1 && X.namn !== 'jamnt') S.vaxlar = X.fotbyte; if (S.vaxlar) S.hopp = [[0, Math.min(7.5, S.hopp[0][1])]]; S.D = o1.F.legs * 0.5;
    yield* ga(o1, o1.direkt || o1.var === 'rep' ? [[RP.x, RP.z]] : [...G.vag(o1, 'rep'), [RP.x, RP.z]], RP.vr); o1.var = 'rep';
    if (o1.direkt) { plats(o1, RP); o1.direkt = false; }
    if (bryt(o1)) return;
    o1.blick = rum(o1, 0, 0, 34); yield* hall(o1, () => star(o1), (s) => s > 0.35); o1.blick = null;
    yield* blanda(o1, () => repner(o1), 1.15); R.hos = o1; R.w = 0; R.sparr = 1;
    const q = { y: 0, th: 0, ut: 0, f0: 0, f1: 0, ner: 0 }; const st = (x) => hoppar(o1, x); yield* blanda(o1, () => st(q), 1.1);
    const omg = X.omg; o1.fs = [[-o1.F.w * 0.4, -1.5, -0.14], [o1.F.w * 0.4, 1.5, 0.14]];
    const fu = G.fusk().nar(o1, 'rep', omg, 1, omg);
    for (let n = 1; n <= omg && !bryt(o1); n++) {
      if (n === fu) { if (q.ner || q.y) yield* dra(o1, q, { ner: 0, y: 0 }, 0.3, st); yield* G.fusk().rep(o1, S.fart, (y, th, k) => { Object.assign(q, { y, th, ut: 0.55 * k, ner: 0 }); o1.P = st(q); }, () => st(q), () => bryt(o1)); q.th = 0; if (bryt(o1)) break; }
      // Bakåt över huvudet, så att det hamnar bakom hälarna: händerna slänger i väg det, det saktar in på vägen upp och
      // faller ner på andra sidan (som en pendel). Sedan ligger det på golvet.
      o1.minNu = 'fokus'; yield* dra(o1, q, { ut: 1, ner: 0 }, 0.5, st);
      const fi0 = q.th + 0.6 - 2 * PI * Math.round((q.th + 0.6) / (2 * PI)); let s0 = 0; q.th = R.th = -0.35; R.sparr = 0; // (händerna börjar där de är)
      for (let w = 0; q.th > -2 * PI + 0.42;) {
        const d = dt(); s0 += d; w = Math.min(w + 27 * d, Math.sqrt(26 + ((2 * TY) / RAD) * (1 + Math.cos(q.th)))); q.th = Math.max(-2 * PI + 0.42, q.th - w * d); R.th = q.th; R.w = Math.min(1, R.w + d / 0.16);
        const u = -(q.th + 0.35) / (2 * PI); q.fi = lerp(fi0, q.th - 0.7, mjuk(s0 / 0.24)); q.r = 2.6 * Math.sin(PI * kl(u * 1.15)) ** 0.8; q.y = -4.5 * Math.sin(2 * PI * kl(u * 1.6)) * (u < 0.625 ? 1 : 0); o1.P = st(q); yield;
      }
      q.th += 2 * PI; R.w = 0; R.sparr = -1; { const f = q.fi + 2 * PI; const till = q.th + 0.6; let s1 = 0; q.y = 0; yield* hall(o1, (s) => { s1 = mjuk(s / 0.26); q.fi = lerp(f, till, s1); q.r = 0; return st(q); }, (s) => s > 0.3); } q.fi = undefined;
      // och så hoppar hen: varvet räknas i c, och c = 1, 2 … är när repet går under fötterna
      const antal = Math.round(S.fart * slump(...X.tid)); const miss = n < omg && slump() < S.miss; let c = varv(q.th, S.fart); let f = 0.5; let fart = 0; R.sparr = 0;
      const slutar = () => (bryt(o1) && c > 1.2 ? Math.ceil(c + 0.9) : antal) /* (aldrig mitt i ett hopp) */; let sista = antal;
      while (c < sista - 0.045) {
        sista = Math.min(sista, slutar()); fart += (G.takt(c, S.fart * (1 + 0.03 * gung(nu() * 0.7 + o1.fas))) - fart) * (1 - Math.exp(-dt() * 7)); f = Math.max(fart, S.fart * 0.75); c = Math.min(sista - 0.045, c + fart * dt()); R.w = Math.min(1, R.w + dt() / 0.14);
        q.y = hojden(S, f, c, sista); { const h = 0.008 * f; o1.lyfts = (hojden(S, f, c + h, sista) - 2 * q.y + hojden(S, f, c - h, sista)) / 0.008 ** 2; }
        // (den foten som inte bär: upp bakåt, och ner igen när det är dess tur)
        if (S.vaxlar) for (const j of [0, 1]) { const e = Math.abs(((((c - 0.5 - j) % 2) + 3) % 2) - 1); q[`f${j}`] = 13 * mjuk((e - 0.3) / 0.7) * mjuk((c - 0.6) * 1.5) * mjuk((sista - 0.4 - c) * 2); }
        q.th = R.th = vinkel(c, f); o1.flas = Math.min(0.85, o1.flas + dt() * 0.06); o1.minNu = o1.flas > 0.62 ? 'bas' : 'fokus';
        o1.P = st(q); yield;
      }
      // stopp: det fastnade i fötterna, eller så är omgången slut
      R.w = 0; R.sparr = 1; for (const k of [0, 1]) q[`f${k}`] = Math.min(q[`f${k}`], 0); const fast = miss && !bryt(o1); o1.minNu = fast ? 'tungt' : 'bas'; if (fast) o1.blick = null;
      yield* dra(o1, q, { y: fast ? -7 : -3, ner: fast ? 1 : 0.2, ut: 0.6 }, fast ? 0.27 : 0.32, st, (u) => mjuk(u ** 0.85)); yield* dra(o1, q, { y: 0, ut: 0 }, 0.45, st);
      const vila = fast ? slump(0.8, 1.3) : n < omg ? slump(1.4, 2.4) : 0.3; const t0 = nu(); if (fast && slump() < 0.6) o1.minNu = 'skratt';
      yield* hall(o1, () => { q.ner += ((nu() - t0 < 0.7 && fast ? 1 : 0.1) - q.ner) * (1 - Math.exp(-dt() * 5)); return st(q); }, (s) => s > vila || (bryt(o1) && s > 0.2));
    }
    o1.minNu = 'bas'; yield* blanda(o1, () => repner(o1), 1.1); R.hos = null; R.w = 0; R.sparr = 0; R.vaken = 3; yield* blanda(o1, () => star(o1), 1.05);
  }

  // ---------- två och två ----------

  // vad: 'boll' eller 'situps', vem: de två, inne: de som har kommit i gång, klara: de som är färdiga
  const PR = { vad: null, vem: [], inne: new Set(), klara: new Set(), forra: null, sedan: 1 };
  const slut = () => bryt(null) || G.slutar();
  // Efter ett set: ibland gör de som hade bänken något tillsammans, och den tredje fortsätter med sitt.
  function kanske(a, b) {
    if (PR.vad || ensam.vem || !a || !b || a.gor || b.gor || a.arende || b.arende || slut()) return; PR.sedan++; if (slump() > (PR.sedan > 1 ? 0.6 : 0.2)) return;
    const fria = (PR.forra === 'boll' ? ['situps', 'boll'] : PR.forra || slump() < 0.5 ? ['boll', 'situps'] : ['situps', 'boll']).filter((x) => ledigt(x, folk.find((y) => y !== a && y !== b)));
    if (!fria.length) return; PR.sedan = 0; PR.vad = fria[0]; PR.forra = PR.vad; PR.vem = [a, b]; PR.inne.clear(); PR.klara.clear(); B.kast = 0; B.redo.clear(); B.klart = false; SU.fas = 'gar'; SU.rep = 0; SU.dar = false; PR.delat = false;
  }
  // (den tredje får inte stå där de ska vara eller på vägen dit, och bollen kastas inte framför säcken när någon boxas)
  function ledigt(vad, o3) { if (vad === 'boll' ? G.boxar() : o3.ytor) return false; /* (ytor: den tredje ligger utslagen på mattan) */ const p = o3.mal || [o3.x, o3.z]; const S = MATT.situps; return (vad === 'boll' ? [G.punkt('hejaV'), G.punkt('hejaH')] : [[S.x, S.z], lokalt(S, 0, 44), lokalt(S, 0, 44 + RAKNAR)]).every(([x, z]) => Math.hypot(x - p[0], z - p[1]) > 104); }
  const iPar = (o1) => Boolean(PR.vad && PR.vem.includes(o1) && !PR.klara.has(o1));
  function* par(o1) { if (slut()) { PR.klara.add(o1); return; } PR.inne.add(o1); o1.brad = true; yield* (PR.vad === 'boll' ? boll : situps)(o1); o1.brad = false; o1.mal = null; o1.blick = null; o1.minNu = 'bas'; PR.klara.add(o1); }
  const med = (o1) => PR.vem.find((x) => x !== o1);

  // Medicinbollen. B.hos: den som håller i den; luft: { fran, fart, t, tid, till }
  const RB = 18; const B = { p: V(0, 0, 0), q: new THREE.Quaternion(), hos: null, luft: null, snurr: V(1, 0, 0), redo: new Set(), kast: 0, fusk: 0, rulla: null, m: null };
  if (MATT.boll) {
    // (åtta klyftor läder, sydda, med en rund lapp i var ända)
    const y = [new THREE.SphereGeometry(RB, 48, 24)]; const farg = [];
    { const p = y[0].attributes.position; for (let i = 0; i < p.count; i++) { const v = Math.abs(((Math.atan2(p.getZ(i), p.getX(i)) / (PI / 4) + 16) % 1) - 0.5) * 2; const h = Math.abs(p.getY(i)) / RB; const som = h > 0.9 ? 1 : 1 - 0.55 * mjuk((v - 0.74) / 0.26); p.setXYZ(i, ...[p.getX(i), p.getY(i), p.getZ(i)].map((x) => x * (1 + 0.035 * (som - 1)))); const c = new THREE.Color(h > 0.9 ? '#1d130d' : '#38261b').multiplyScalar(som); farg.push(c.r, c.g, c.b); } y[0].setAttribute('color', new THREE.Float32BufferAttribute(farg, 3)); y[0].computeVertexNormals(); }
    B.m = new THREE.Mesh(y[0], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.7 }));
    B.m.castShadow = B.m.receiveShadow = true; L.ror.add(B.m); B.p.set(MATT.boll.x, golv(MATT.boll.x, MATT.boll.z) + RB, MATT.boll.z); B.m.position.copy(B.p); B.m.rotation.set(0.5, 0.4, 0.3); B.q.copy(B.m.quaternion);
  }
  const VID = (o1) => ({ ...G.HEJA[o1.sidan === 'V' ? 'hejaV' : 'hejaH'], vr: o1.sidan === 'V' ? 1.42 : -1.38 });
  // händerna om bollen, med mitten i c (platsens axlar)
  const om = (c, i, ut = 0) => V(c.x + sp(i) * (RB + 1.5 + ut), c.y - 9, c.z - 4);
  // q: armarna (ut: 0 mot bröstet, 1 sträckta), benen (kn), ryggen (lu), vridningen (vr), händerna isär (op), på tå (ta),
  // bollen lägre (ned), och hur mycket den drar ner axlarna och huvudet (tu). m: hur mycket händerna följer bollens egen
  // väg (o1.bv, i rummet) i stället för kroppen: när den kastas och fångas är det bollen som bestämmer.
  function kastar(o1, q) {
    const F = o1.F; const a = andas(o1); const T = T0(F); const [ff, fu] = rull(q.ta);
    const p = { hoft: [o1.hoft - 2.5 - 6 * q.kn, -3 + 9 * q.lu * 4], hx: 0.7 * gung(nu() + o1.fas), lut: 0.05 + q.lu + 0.01 * a, vrid: q.vr, hv: -0.5 * q.vr, ax: a + 2.5 * q.ut - 5 * (q.tu || 0), huvud: [0.03 - q.lu * 0.7 + 0.13 * (q.tu || 0), -0.8 * q.vr, 0], fot: [[-F.w * 0.44, 13, -0.12], [F.w * 0.44, -13 + ff, 0.4, fu, q.ta]], kna: [V(-0.3, 0.1, 1), V(0.35, 0.1, 1)] };
    const c = ur(p, 0, T * lerp(0.5, 0.74, q.ut), F.depth + RB + 1 + q.ut * ((F.a + F.b) * F.al * 0.98 - F.depth - 12));
    // (höjs händerna pekar de uppåt)
    c.y -= q.ned || 0; const f = V(0, 0.55 - 0.35 * q.ut + 0.024 * Math.max(0, -(q.ned || 0)), 0.75).applyAxisAngle(V(0, 1, 0), q.vr);
    if (q.m > 0 && o1.bv) {
      // (bollens mitt är mitt emellan handflatorna, famn)
      const S = VID(o1); const dx = o1.bv.x - S.x; const dz = o1.bv.z - S.z; const cs = Math.cos(S.vr); const sn = Math.sin(S.vr); const h = V(-0.1, f.y, f.z).normalize().multiplyScalar(9.8);
      c.lerp(tb.set(dx * cs - dz * sn, o1.bv.y - golv(S.x, S.z) + 9 - h.y, dx * sn + dz * cs + 4 - h.z), Math.min(1, q.m));
    }
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: om(c, i, 6 * q.op), y: V(-sp(i) * 0.1, f.y, f.z).normalize(), z: V(sp(i), 0.05 * sp(i), 0), pole: V(sp(i), -0.75, -0.25) }));
    const S = VID(o1); o1.hallT = nu();
    return varld(p, { x: S.x, z: S.z, vr: S.vr, y: golv(S.x, S.z) }, F);
  }
  // den i famnen, medan hen går
  const BAR = (p, F) => { p.lut -= 0.02; const c = ur(p, 0, T0(F) * 0.4, F.depth + RB); return [0, 1].map((i) => ({ hand: 'vila', p: om(c, i), y: V(-sp(i) * 0.1, 0.5, 0.8), z: V(sp(i), 0.05 * sp(i), 0), pole: V(sp(i), -0.75, -0.25) })); };
  const MOTB = V(0, 0, 0);
  // där hen står när hen tar upp den: bollen rakt framför
  const HAM = () => { const S = MATT.boll; return { x: S.x - 24 * Math.sin(S.vr), z: S.z - 24 * Math.cos(S.vr), vr: S.vr }; };
  function bollner(o1) {
    const F = o1.F; const p = boj(o1, RB + 6, 20, 0.04, 20); p.fot = [[-F.w * 0.5, -15, -0.4], [F.w * 0.5, -15, 0.4]];
    p.armar = [0, 1].map((i) => ({ hand: 'vila', l: o1.alM, p: V(sp(i) * (RB + 1.5), RB + 6, 16), y: V(-sp(i) * 0.1, -0.6, 0.75), z: V(sp(i), 0.05 * sp(i), 0), pole: V(sp(i), 0, -0.5) }));
    const P = varld(p, { x: o1.x, z: o1.z, vr: o1.vr, y: golv(MATT.boll.x, MATT.boll.z) }, F);
    // (bollen ligger på plattformens kant: den ena foten står på den och den andra bredvid)
    P.f.forEach((f, i) => { f.p.y = 13 + under(f.p.x, f.p.z, o1.vr + sp(i) * 0.4); }); return P;
  }
  const handen = V(0, 0, 0);
  // bollens mitt när hen har händerna om den
  function famn(P, ut) { ut.set(0, 0, 0); for (const a of P.a) { ut.add(handen.set(0, 9.8, 0).applyQuaternion(a.q).add(a.p)); } return ut.multiplyScalar(0.5); }
  const VANTAR = { ut: 0.42, kn: 0.5, lu: 0.02, vr: 0, op: 1, ta: 0, ned: 0, tu: 0, m: 0 }; const FANG = { ut: 0.78, kn: 0.5, lu: 0.07, vr: 0, op: 0, ta: 0, ned: -9, tu: 0, m: 0 };
  // SLAG: hur den kastas: rakt från bröstet, med en vridning, eller högt i en båge
  const SLAG = [{ namn: 'rakt', tid: 0.43, vr: 0 }, { namn: 'vrid', tid: 0.47, vr: 0.62 }, { namn: 'hogt', tid: 0.64, vr: 0 }];
  // Kastet: ner i knäna med bollen mot magen, och sedan skjuter benen, ryggen och armarna den framåt och uppåt i ett enda
  // drag. När den lämnar händerna har den precis den fart den behöver för att falla ner i den andras händer.
  function* kasta(o1, q) {
    const st = (x) => kastar(o1, x); const till = med(o1); const S = SLAG[Math.floor(slump(0, 2.99))]; const v = S.vr * (slump() < 0.5 ? -1 : 1) * slump(0.8, 1.1); const tid = S.tid * slump(0.97, 1.05);
    o1.minNu = 'fokus'; yield* dra(o1, q, { ut: 0, kn: 2.3, lu: 0.05, vr: v, op: 0, ta: 0, ned: 9, tu: 0.25, m: 0 }, slut() ? 0.3 : slump(0.36, 0.5), st);
    o1.minNu = 'kamp'; const f = { ...q }; const SL = { ut: 0.84, kn: 0, lu: 0.1, vr: v * 0.1, op: 0, ta: 0.32, ned: 0, tu: 0 };
    const a = famn(o1.P, V(0, 0, 0)); const b = famn(kastar(o1, { ...SL, m: 0 }), V(0, 0, 0)); const c = famn(kastar(till, FANG), V(0, 0, 0));
    const v0 = c.clone().sub(b).multiplyScalar(1 / tid).add(V(0, 0.5 * TY * tid, 0)); const T = kl((2 * a.distanceTo(b)) / v0.length(), 0.11, 0.24); o1.bv = a.clone(); let t = 0;
    const pa = (x) => { for (const k of ['x', 'y', 'z']) o1.bv[k] = bana(a[k], 0, b[k], v0[k], T, x); };
    for (;;) {
      t += dt(); if (t >= T) break; const u = t / T; pa(t);
      for (const k of Object.keys(SL)) q[k] = lerp(f[k], SL[k], k === 'kn' ? 1 - (1 - u) ** 1.7 : u ** 1.4); q.m = 1; o1.P = st(q); yield;
    }
    // (det som är kvar av bilden är bollen redan i luften)
    const kvar = t - T; B.hos = null; B.luft = { fran: b, fart: v0, t: kvar - dt(), tid, till }; B.snurr.set(Math.cos(o1.vr), 0, -Math.sin(o1.vr)); B.kast++;
    // händerna fortsätter efter den, öppnar sig och kommer tillbaka
    Object.assign(q, SL); const EFTER = { ut: 1, kn: 0, lu: 0.17, vr: v * -0.3, op: 0.8, ta: 0.46, ned: -27, tu: 0 }; const e0 = { ...SL };
    for (let t1 = kvar; t1 < 0.2; t1 += dt()) {
      const w = 1 - Math.exp(-t1 / 0.026); for (const k of ['x', 'y', 'z']) o1.bv[k] = b[k] + v0[k] * 0.026 * w;
      const u = 1 - (1 - t1 / 0.2) ** 2; for (const k of Object.keys(EFTER)) q[k] = lerp(e0[k], EFTER[k], u); q.m = 1 - mjuk((t1 - 0.03) / 0.17); o1.P = st(q); yield;
    }
    q.m = 0; o1.minNu = 'bas'; yield* dra(o1, q, VANTAR, 0.46, st);
  }
  // Fångar den: händerna möter bollen och följer med den in mot magen. Den är tung: den drar med sig armarna neråt, knäna viker
  // sig och kroppen gungar bakåt. Först sedan orkar hen lyfta upp den igen.
  function* fangar(o1, q) {
    const st = (x) => kastar(o1, x); const l = B.luft; const f = { ...q }; const t0 = l.t; const T0a = Math.max(0.05, l.tid - t0);
    while (B.luft) { const u = kl((l.t - t0) / T0a); const e = mjuk(u); for (const k of Object.keys(FANG)) q[k] = lerp(f[k] || 0, FANG[k], e); q.op = lerp(f.op, 1, mjuk(u * 2)) * (1 - mjuk((l.t - l.tid + 0.07) / 0.07)); q.m = 0; o1.P = st(q); yield; }
    const c = l.mot; const v1 = l.fart1; const s0 = { ...q }; o1.minNu = 'kamp';
    // (in till magen: så långt som armarna räcker, och lägre ju fortare den faller)
    const h = famn(kastar(o1, { ...FANG, ut: 0.02, kn: 1.4, lu: -0.03, ned: 0, m: 0 }), V(0, 0, 0)); const fram = Math.hypot(v1.x, v1.z); const T = kl((2.1 * Math.hypot(h.x - c.x, h.z - c.z)) / fram, 0.13, 0.26);
    const lagst = golv(o1.x, o1.z) + 13 + o1.F.legs * 0.86 + RB * 0.7; h.y = Math.max(lagst, Math.min(h.y - 5, c.y + v1.y * T * 0.46)); const NERE = { ut: 0.02, kn: 2.5, lu: -0.1, vr: 0, op: 0, ta: 0, ned: 0, tu: 1 }; o1.bv = c.clone(); const TB = T + 0.09;
    for (let t = l.over + dt(); t < TB; t += dt()) {
      for (const k of ['x', 'y', 'z']) o1.bv[k] = bana(c[k], v1[k], h[k], 0, T, t); const u = t / TB; const e = u * u * (3 - 2 * u); for (const k of Object.keys(NERE)) q[k] = lerp(s0[k] || 0, NERE[k], k === 'ut' ? 1 - (1 - u) ** 2 : e); q.m = 1; o1.P = st(q); yield;
    }
    // upp igen
    o1.minNu = 'fokus'; const n0 = { ...q }; const UPP = { ut: 0.05, kn: 0.3, lu: 0, vr: 0, op: 0, ta: 0, ned: 0, tu: 0.1 }; const TU1 = slut() ? 0.3 : slump(0.42, 0.6);
    for (let t = dt(); t < TU1; t += dt()) { const e = mjuk(t / TU1); for (const k of Object.keys(UPP)) q[k] = lerp(n0[k], UPP[k], e); q.m = 1 - e; o1.P = st(q); yield; }
    Object.assign(q, UPP, { m: 0 }); if (!slut()) { const s1 = slump(0, 0.2); yield* hall(o1, () => st(q), (s) => s > s1); } o1.flas = Math.min(0.7, o1.flas + 0.05);
  }
  // Fusket: rullar den till den andra i stället, med ögonen på den som inte är med. skjuter: ner med den och i väg.
  function* skjuter(o1, q) {
    const o2 = med(o1); const st = () => kastar(o1, q); o1.blick = null; o1.minNu = 'smyg'; yield* blanda(o1, () => bollner(o1), 0.95); yield* hall(o1, () => bollner(o1), (s) => s > 0.12);
    const p0 = famn(o1.P, V(0, 0, 0)); const p1 = famn(bollner(o2), V(0, 0, 0)); B.hos = null; B.luft = { rull: true, fran: p0, mal: p1, y: p0.y, t: 0, tid: 1.9, till: o2 }; B.snurr.set(Math.cos(o1.vr), 0, -Math.sin(o1.vr)); B.kast++;
    yield* hall(o1, () => { o1.blick = B.p; return bollner(o1); }, (s) => s > 0.25); Object.assign(q, VANTAR); yield* blanda(o1, st, 0.85);
  }
  function* plockar(o1, q) {
    const l = B.luft; const st = () => kastar(o1, q); yield* hall(o1, () => { o1.blick = B.p; return st(); }, () => l.t > l.tid - 1.05); yield* blanda(o1, () => bollner(o1), 0.9);
    while (B.luft === l) { o1.P = bollner(o1); yield; }
    yield* hall(o1, () => bollner(o1), (s) => s > 0.12); o1.blick = null; Object.assign(q, { ut: 0.06, kn: 0.25, lu: 0, vr: 0, op: 0, ta: 0 }); yield* blanda(o1, st, 0.9);
  }
  function* rullar(o1, q) {
    const FU = G.fusk(); const o2 = med(o1); const st = () => kastar(o1, q); const o3 = folk.find((x) => x !== o1 && x !== o2); B.fusk = 0; if (!FU.borjar(o1, 'boll', o2)) return;
    const sag = yield* FU.spanar(o1, st, { vilka: [o3], lang: 0.95 }); if ((sag && FU.X.tvinga !== 'boll') || slut() || !iPar(o2) || !B.redo.has(o2)) { FU.avstar(o1); return; }
    B.rulla = o2; yield* skjuter(o1, q);
    // (väntar på att den ska komma tillbaka, och håller utkik så länge)
    const fr = nu(); while (!(B.luft && B.luft.till === o1) && iPar(o2) && nu() - fr < 12) { FU.vaktar(o1); o1.P = st(); yield; }
    if (B.luft && B.luft.till === o1) yield* (B.luft.rull ? plockar(o1, q) : folja(o1, fangar(o1, q)));
    B.rulla = null; if (B.hos === o1) { if (FU.X.kom) yield* FU.oskyldig(o1, st); else yield* FU.undan(o1, st); } FU.slutar(o1);
  }
  function* boll(o1) {
    const o2 = med(o1); if (!o1.sidan || o1.sidan === o2.sidan || !PR.delat) { const [a, b] = PR.vem; const rak = G.langt(a, 'hejaV') + G.langt(b, 'hejaH') < G.langt(a, 'hejaH') + G.langt(b, 'hejaV'); a.sidan = rak ? 'V' : 'H'; b.sidan = rak ? 'H' : 'V'; PR.delat = true; }
    const S = VID(o1); const namn = o1.sidan === 'V' ? 'hejaV' : 'hejaH'; const q = { ...VANTAR }; const st = (x) => kastar(o1, x); const V1 = o1.sidan === 'V';
    if (V1) {
      const H = HAM(); yield* ga(o1, [...G.vag(o1, 'hejaV'), [H.x, H.z]], H.vr, B.p); o1.var = 'hejaV'; if (slut()) return;
      yield* blanda(o1, () => bollner(o1), 1.1); B.hos = o1; o1.minNu = 'kamp'; yield* blanda(o1, () => star(o1, BAR), 1.05); o1.minNu = 'bas';
      if (!slut()) yield* ga(o1, [[S.x, S.z]], S.vr, huvudet(o2), { arm: BAR, u: () => 0 });
    } else { yield* ga(o1, [...G.vag(o1, namn), [S.x, S.z]], S.vr, huvudet(o2)); o1.var = namn; }
    if (!slut()) {
      Object.assign(q, V1 ? { ut: 0.06, kn: 0.25, op: 0 } : {}); yield* blanda(o1, () => st(q), 0.6); B.redo.add(o1); const antal = 8 + 2 * Math.floor(slump(0, 2.99)); if (V1) { B.fusk = G.fusk().nar(o1, 'boll', antal, 2, 5); B.rulla = null; }
      let fran = nu(); let dar = false; // (dar: den andra är på plats, och har kanske hämtat bollen först)
      for (;;) {
        o1.blick = B.luft ? B.p : B.hos === o1 || !B.hos ? huvudet(o2) : B.p;
        if (B.hos === o1) {
          if (V1 && (slut() || (B.kast && B.kast >= antal))) break;
          if (!B.redo.has(o2) || !iPar(o2)) { if (slut() || !iPar(o2)) break; o1.P = st(q); yield; continue; }
          if (B.rulla === o1 && !slut() && !G.fusk().X.kom) { B.rulla = null; yield* skjuter(o1, q); o1.minNu = 'bas'; fran = nu(); continue; }
          if (B.fusk && B.kast >= B.fusk && !slut()) { yield* rullar(o1, q); fran = nu(); continue; }
          yield* folja(o1, kasta(o1, q)); fran = nu(); if (!V1 && slut()) break;
        } else if (B.luft && B.luft.till === o1) { yield* (B.luft.rull ? plockar(o1, q) : folja(o1, fangar(o1, q))); fran = nu(); } else {
          // (väntar med händerna framme; är det slut och bollen är hos V går H)
          if (!V1 && (slut() || PR.klara.has(o2) || B.klart) && !B.luft && B.hos !== o1) break; if (!dar && B.redo.has(o2)) { dar = true; fran = nu(); } if (nu() - fran > (dar ? 14 : 45)) break;
          q.kn += (0.5 + 0.2 * Math.sin(nu() * 2.1 + o1.fas) - q.kn) * (1 - Math.exp(-dt() * 6)); o1.P = st(q); yield;
        }
      }
    }
    plats(o1, { x: o1.x, z: o1.z, vr: o1.vr }); B.redo.delete(o1);
    o1.fs = [[-o1.F.w * 0.44, 10, -0.12], [o1.F.w * 0.44, -10, 0.4]];
    if (V1 && B.hos === o1) {
      B.klart = true; yield* blanda(o1, () => star(o1, BAR), 0.5); const H = HAM(); yield* ga(o1, [[H.x, H.z]], H.vr, null, { arm: BAR, u: () => 0 });
      yield* blanda(o1, () => bollner(o1), 1.05); B.hos = null; B.p.y = golv(B.p.x, B.p.z) + RB;
    }
    B.klart = false; o1.minNu = 'bas'; yield* blanda(o1, () => star(o1), 0.9);
  }
  // (blicken på bollen hela tiden)
  function* folja(o1, g) { for (let n = g.next(); !n.done; n = g.next()) { o1.blick = B.luft || (B.hos && B.hos !== o1) ? B.p : huvudet(med(o1)); yield; } }
  function bollen(d) {
    if (!B.m) return;
    if (B.hos) famn(B.hos.P, B.p); else if (B.luft) {
      const l = B.luft; l.t += d; l.over = Math.max(0, l.t - l.tid); l.t = Math.min(l.tid, l.t);
      if (l.rull) {
        // (längs golvet, upp på mattan och ner igen, och långsammare mot slutet)
        const x = B.p.x; const z = B.p.z; const e = 1 - (1 - l.t / l.tid) ** 1.5; B.p.lerpVectors(l.fran, l.mal, e); const g = Math.max(...[-12, 0, 12].map((k) => golv(B.p.x + k * B.snurr.z * -1, B.p.z + k * B.snurr.x))); l.y += (RB + g - l.y) * (1 - Math.exp(-d * 16)); B.p.y = l.t > l.tid - 0.12 ? lerp(l.mal.y, l.y, (l.tid - l.t) / 0.12) : l.y;
        B.q.premultiply(tq.setFromAxisAngle(B.snurr, Math.hypot(B.p.x - x, B.p.z - z) / RB)); if (l.t >= l.tid) { B.hos = l.till; B.luft = null; } B.m.position.copy(B.p); B.m.quaternion.copy(B.q); return;
      }
      B.p.copy(l.fran).addScaledVector(l.fart, l.t); B.p.y -= 0.5 * TY * l.t * l.t; B.q.premultiply(tq.setFromAxisAngle(B.snurr, -d * 3.2)); if (l.t >= l.tid) { l.mot = B.p.clone(); l.fart1 = l.fart.clone().add(V(0, -TY * l.tid, 0)); B.p.addScaledVector(l.fart1, l.over); B.hos = l.till; B.luft = null; }
    } else B.p.y = Math.max(B.p.y, golv(B.p.x, B.p.z) + RB);
    B.m.position.copy(B.p); B.m.quaternion.copy(B.q);
  }
  const tq = new THREE.Quaternion();

  // Situps: den ena på mattan, från sidan sett, och den andra vid fötterna.
  const SU = { fas: 'gar', rep: 0, dar: false }; const MS = MATT.situps;
  const RAKNAR = 150; const fots = (F) => F.legs * 0.6;
  // u: 0 på rygg med huvudet i luften, 1 uppe vid knäna. b: händerna i mattan bakom (på väg ner och upp)
  function situp(o1, q) {
    const F = o1.F; const a = andas(o1); const f = fots(F); const lut = lerp(-1.42, -0.14, q.u) + 0.015 * a - 0.12 * q.b;
    const p = { hoft: [lerp(F.depth * 0.84 - 2, 15, mjuk(q.u)) + 0.6 * a, 0], lut, rygg: lerp(1, 0.55, q.u), ax: a + 2 * q.u, vrid: q.v || 0, huvud: [lerp(0.62, 0.16, q.u) + q.n, 0, 0.02 * gung(nu() * 1.4)], fot: [[-F.w * 0.3, f, -0.12], [F.w * 0.3, f, 0.12]], kna: [V(-0.25, 1, 0.15), V(0.25, 1, 0.15)] };
    const kors = [0, 1].map((i) => ({ hand: 'vila', l: Math.max(F.al, 0.9), p: ur(p, -sp(i) * F.w * 0.12, T0(F) * (i ? 0.68 : 0.58), F.depth + (i ? 18 : 5)), y: V(-sp(i), i ? 0.12 : 0.3, i ? -0.25 : -0.1), z: V(0, 0.2, 1), pole: V(sp(i) * 0.9, -0.4, 0.9) }));
    if (q.b > 0) kors.forEach((k, i) => { const e = q.b; k.p.lerp(V(sp(i) * F.w * 1.05, 5, -26), e); k.y.lerp(V(sp(i) * 0.5, -0.1, -1), e); k.z.lerp(V(0, 1, 0), e); k.pole.lerp(V(sp(i), 0.2, -0.6), e); const ute = Math.sin(PI * e); k.p.x += sp(i) * 15 * ute; k.p.z += 5 * ute; });
    for (const k of kors) { k.z.applyAxisAngle(V(1, 0, 0), lut * (1 - q.b)); k.y.applyAxisAngle(V(1, 0, 0), lut * (1 - q.b)); k.pole.applyAxisAngle(V(1, 0, 0), lut * (1 - q.b)); }
    p.armar = kors; o1.hallT = nu(); return varld(p, { ...MS, y: 4 }, F);
  }
  const vidF = (o1, d = 0) => { const [x, z] = lokalt(MS, 0, fots(o1.F) + d); return { x, z }; };
  // på huk med rumpan på väg ner i mattan
  function sattner(o1) {
    const F = o1.F; const f = fots(F); const p = { hoft: [44, f * 0.34], lut: 0.3, huvud: [-0.1, 0, 0], fot: [[-F.w * 0.3, f, -0.12], [F.w * 0.3, f, 0.12]], kna: [V(-0.4, 0.5, 1), V(0.4, 0.5, 1)] };
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * F.w * 1.1, 26, -8), y: V(sp(i) * 0.3, -0.8, -0.5), z: V(sp(i) * 0.6, 0.5, -0.4), pole: V(sp(i), 0.1, -0.6) }));
    return varld(p, { ...MS, y: 4 }, F);
  }
  // (så långt når hen när hen ligger: de andra går runt)
  const LIGGER_PA = [lokalt(MS, 0, -62), lokalt(MS, 0, -122)];
  function* pamattan(o1, slut) {
    o1.upptar = LIGGER_PA; try { yield* gorSitups(o1, slut); } finally { o1.upptar = null; }
  }
  function* gorSitups(o1, slut) {
    const X = G.upplagg(o1, 'situps'); const q = { u: 1, n: 0, b: 1, v: 0 }; const st = (x) => situp(o1, x); o1.minNu = 'tungt'; yield* blanda(o1, () => sattner(o1), 0.95); yield* blanda(o1, () => st(q), 0.6);
    if (!slut()) {
      yield* dra(o1, q, { b: 0 }, 0.55, st); SU.fas = 'gor'; SU.rep = 0; const antal = X.antal; const sida = slump() < 0.5 ? -1 : 1; const fas = slump(0, 9); const fu = G.fusk().nar(o1, 'situps', antal, 3, antal - 3);
      yield* dra(o1, q, { u: 0 }, 1.1, st);
      for (let i = 1; i <= antal && !slut(); i++) {
        // (ligger kvar, och räknar ändå)
        if (i === fu && iPar(med(o1))) i += yield* G.fusk().situps(o1, med(o1), q, () => st(q), () => { SU.rep++; }, slut);
        const tr = X.tr(i); const v = slump(0.95, 1.06); const sist = i === antal && tr > 0.85; const vr = X.vrid ? 0.42 * sida * (i % 2 ? 1 : -1) : 0; o1.flas = Math.max(o1.flas, 0.9 * tr); o1.minNu = tr > 0.75 ? 'vral' : tr > 0.4 ? 'kamp' : 'fokus'; G.andasTill(o1, 0.4);
        // (huvudet först, och den sista stannar halvvägs)
        yield* dra(o1, q, { n: 0.16 }, 0.1, st);
        if (sist) { yield* dra(o1, q, { u: 0.52 }, 0.8, st, (u) => 1 - (1 - u) ** 2); const u0 = q.u; yield* hall(o1, (s) => { q.u = u0 - 0.05 * mjuk(s) + 0.008 * darr(nu(), fas); return st(q); }, (s) => s > 0.8); }
        yield* dra(o1, q, { u: 1, n: -0.04, v: vr }, (0.62 + 0.5 * tr * tr) * v * X.upp * (sist ? 0.9 : 1), st, (u) => mjuk(u ** (0.9 + 0.3 * tr))); SU.rep = i;
        yield* hall(o1, () => st(q), (s) => s > 0.08 + 0.2 * tr); if (i === antal || slut()) { if (q.v) yield* dra(o1, q, { v: 0 }, 0.4, st); break; }
        o1.minNu = 'fokus'; yield* dra(o1, q, { u: 0, n: 0, v: 0 }, (0.86 + 0.1 * tr) * v * X.ner, st); yield* hall(o1, () => st(q), (s) => s > 0.04 + 0.4 * tr * tr);
      }
      o1.minNu = 'bas'; if (!slut()) { yield* dra(o1, q, { u: 0, n: -0.05 }, 0.9, st); const lang = slump(1.4, 2.4); yield* hall(o1, () => st(q), (s) => s > lang || slut()); o1.minNu = 'kamp'; }
      if (q.u < 0.9) yield* dra(o1, q, { u: 1, b: 0.4, n: 0.05 }, 0.8, st); yield* dra(o1, q, { b: 1, u: 1, n: 0 }, 0.35, st);
    }
    SU.fas = 'klar'; o1.minNu = 'kamp'; yield* blanda(o1, () => sattner(o1), 0.6); o1.minNu = 'bas'; plats(o1, { ...vidF(o1), vr: MS.vr }); o1.fs = [[-o1.F.w * 0.3, 0, -0.12], [o1.F.w * 0.3, 0, 0.12]]; yield* blanda(o1, () => star(o1), 0.95);
  }
  // Räknar: en nick för varje, och hejar på mot slutet.
  function* raknar(o1) {
    const { HOFT, KORS, PEPP, APPLAD, EN } = G.armar; const o2 = med(o1); let arm = [HOFT, KORS, EN][Math.floor(slump(0, 2.99))]; o1.en = o1.tvM > 0 ? 1 : 0; let rep = 0; let nickT = -9; const f = slump(7, 8.6) * o1.satt.kvick; const t0 = nu();
    const st = () => { o1.blick = G.fusk().bort(o1) || huvudet(o2); if (SU.rep !== rep) { rep = SU.rep; nickT = nu(); } const P = star(o1, arm, arm === PEPP ? (0.5 + 0.5 * Math.sin((nu() - t0) * f)) ** 1.6 : arm === APPLAD ? o1.satt.klapp * Math.abs(Math.cos((nu() - t0) * f)) ** 0.7 : 0); const n = nu() - nickT; if (n < 0.5) P.hu.multiply(E(0.18 * Math.sin((PI * n) / 0.5) ** 2, 0, 0)); return P; };
    yield* blanda(o1, st, 0.7); const klar = () => SU.fas === 'klar' || slut() || !iPar(o2);
    yield* hall(o1, st, () => klar() || SU.rep >= 5);
    if (!klar()) { arm = PEPP; o1.minNu = 'skratt'; yield* blanda(o1, st, 0.45); const lang = slump(2.2, 3.4); yield* hall(o1, st, (s) => klar() || s > lang); arm = HOFT; o1.minNu = 'bas'; if (!klar()) yield* blanda(o1, st, 0.6); yield* hall(o1, st, klar); }
    o1.minNu = 'bas'; yield* blanda(o1, () => star(o1), 0.6);
  }
  function* situps(o1) {
    const [a, b] = PR.vem; const o2 = med(o1); if (!PR.forst || !PR.vem.includes(PR.forst)) PR.forst = b; const ligger = PR.forst === o1; void a;
    // (den som just har pressat får stå)
    // (så långt ifrån att huvudena går fria när den andra sätter sig upp och reser sig, och dit bakom mattan)
    const S = ligger ? { ...vidF(o1, -2), vr: MS.vr } : { ...vidF(o2, RAKNAR), vr: MS.vr + PI };
    o1.mal = [S.x, S.z]; yield* ga(o1, [...G.vag(o1, ligger ? 'matta' : 'hejaV'), ...(ligger ? [] : [G.punkt('hejaV')]), [S.x, S.z]], S.vr, huvudet(o2)); o1.var = 'mattan'; if (slut()) return;
    if (ligger) { yield* hall(o1, () => { o1.blick = huvudet(o2); return star(o1); }, (s) => (s > 0.4 && SU.dar) || slut() || !iPar(o2) || s > 9); if (!slut()) yield* pamattan(o1, slut); PR.forst = null; } else { SU.dar = true; yield* raknar(o1); SU.dar = false; }
  }

  function* ensam(o1, bryt1) {
    const S = { ...vidF(o1, -2), vr: MS.vr }; ensam.vem = o1; o1.mal = [S.x, S.z];
    yield* ga(o1, o1.var === 'mattan' ? [[S.x, S.z]] : [...G.vag(o1, 'matta'), [S.x, S.z]], S.vr); o1.var = 'mattan'; if (!bryt1()) yield* pamattan(o1, bryt1);
    ensam.vem = null; o1.mal = null;
  }

  // ---------- den tredje väljer ----------

  // var: noden där den görs (tomt: där de andra redskapen är). lust: hur gärna var och en gör den.
  const LISTA = { mark: [1.4, 1, 0.9], rodd: [1.1, 0.9, 1], frivand: [1.2, 1, 0.8], rep: [0.7, 1.3, 1.2] };
  let forra = null;
  // (mellan repet och plattformen går man förbi hejaV: då får ingen stå där. Och inte repet två gånger i rad medan de andra
  // håller på: då vilar hen hellre)
  const kan = (o1, n) => {
    const var1 = n === 'rep' ? 'rep' : 'tredje'; if (!G.fritt(o1, var1) || G.vantad(n === 'rep' ? 'rep' : 'platt', o1) || (n === 'rep' && (R.hos || (PR.vad && o1.ovn === 'rep')))) return false;
    return o1.var === var1 || !(o1.var === 'rep' || (var1 === 'rep' && /^(tredje|sack|handskar)$/.test(o1.var))) || (!PR.vad && G.fritt(o1, 'hejaV'));
  };
  const valbara = (o1) => Object.keys(LISTA).filter((n) => kan(o1, n));
  // (bara: det ställe hen är skickad till)
  function valj(o1, bara = null) {
    const i = folk.indexOf(o1); const alla = bara ? Object.keys(LISTA).filter((n) => (n === 'rep') === (bara === 'rep')) : valbara(o1); const l = alla.filter((n) => n !== forra && n !== o1.ovn); const v = l.length ? l : alla; let r = slump(0, v.reduce((s, n) => s + LISTA[n][i], 0)); let vad = v[v.length - 1] || Object.keys(LISTA)[0];
    for (const n of v) { r -= LISTA[n][i]; if (r <= 0) { vad = n; break; } }
    if (!bara && G.prova && G.prova()) vad = G.prova();
    forra = o1.ovn = vad; return vad;
  }

  // efter att alla har fått sin ställning, varje bild
  function steg(d) {
    if (PR.vad) { if (slut()) for (const x of PR.vem) if (!PR.inne.has(x)) PR.klara.add(x); if (PR.vem.every((x) => PR.klara.has(x))) { PR.vad = null; PR.delat = false; SU.dar = false; G.vilaBank(slut() ? 0 : slump(1.5, 4)); } }
    faller(d); repet(d); bollen(d);
  }
  // (händerna är upptagna, för klicken)
  const haller = (o1) => B.hos === o1 || nu() - (o1.hallT || -9) < 0.06;
  return { valj, valbara, haller, rodd, frivand, rep, kanske, iPar, par, ensam, pagar: () => Boolean(PR.vad), steg, PR, B, R, SU, HOPP, skiv, fran, vandning, lutad };
}
