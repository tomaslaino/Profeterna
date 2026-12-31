// Poserna som bara görs framför spegeln (rum-gym-poser.js), med hela kroppen: ryggen, vaden, låret, magen och ett knä i
// golvet. När man väljer någon (rum-gym-visar.js) ligger uppvisningen ovanpå det hen redan gör, och där är de inte med.
//
//   spegelposer(G) → { NYA, benet(o1, j, H, K, A), magen(o1), steg(o1, dt) }
//     benet: låret och vaden som sväller (H, K, A: höften, knät och fotleden, i rummet)
//     magen: den som kommer fram när hen inte orkar hålla in den längre
//
// En pose är som i rum-gym-poser.js: arm(p, F, u, o1) → armarna, och hela p får ändras. Dessutom:
//   vand: så långt från spegeln hen vänder sig först, i radianer (åt någotdera hållet; u.i är då armen närmast glaset)
//   lang: så många sekunder längre än de andra; titt(s, tid) → åt armen (1), ner på bröstet (−1), benet (−2) eller på en själv (0)
//   blick(s, mot, o1) → vart hen tittar, i stället för titt; min(s, tid) → minen
//   svall(u, i), brost(u): som i rum-gym-visar.js; baksida: det är baksidan av armen som sväller
//   lar(u, j), vad(u, j), mage(u): låren, vaderna och magen, 0–1

import { rull } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };

export function spegelposer(G) {
  const { THREE, V, E, ur, sp, hoften, arm, upp } = G;
  // foten j: [x, z, vinkel] och hälen upp v
  const fot = (x, z, y, v = 0) => { const [fa, uppat] = rull(v); return [x, z + fa, y, uppat, v]; };
  const vrid = (p) => E(p.lut || 0, p.vrid || 0, p.sida || 0);

  // Hur länge magen hålls in, och när den kommer fram
  const slapper = (u) => mjuk((u.s - u.tid * 0.6) / 0.32);
  const MAGE = { dl: 1.1, dt: 0.95, dj: 0.7 }; // (hur mycket det är att hålla in)
  // Upp på tå två gånger, och kvar där uppe den andra
  const paTa = (s) => (s < 0.95 ? Math.sin(Math.PI * kl(s / 0.95)) ** 1.4 * 0.8 : mjuk((s - 0.95) / 0.4));

  const NYA = {
    // ryggen mot spegeln, båda armarna upp och en blick över axeln
    rygg: {
      tid: 0.85, vand: 2.78, lang: 0.5,
      arm(p, F, u) { const s = sp(u.i); const k = u.k; p.ax += 2 + 3.5 * k; p.lut -= 0.05 + 0.07 * k; p.vrid += s * 0.24; p.sida += s * 0.03 * k; return [0, 1].map((i) => upp(p, F, i, u)); },
    },
    // en vad i taget är för lite: båda, upp på tå
    vad: {
      tid: 0.7, vand: 1.9, lang: 1.3, titt: (s, tid) => (s > 0.15 && s < tid * 0.55 ? -2 : 0), min: (s, tid) => (s > 1.1 && s < tid - 0.2 ? 'fokus' : 'bas'),
      arm(p, F, u) {
        const v = 0.62 * paTa(u.s) * mjuk((u.tid - u.s) / 0.35); const s = sp(u.i); p.fot = [0, 1].map((j) => fot(sp(j) * F.w * 0.4, j === u.i ? -7 : 3, sp(j) * 0.16, v)); p.hoft[0] += rull(v)[1] * 0.96; p.hoft[1] += 9 * v; p.lut += 0.03 - 0.05 * v; p.vrid += s * 0.22; p.hx *= 0.3;
        return [0, 1].map((i) => hoften(p, F, i));
      },
      vad: (u) => paTa(u.s) * mjuk((u.tid - u.s) / 0.35), svall: () => 0,
    },
    // benet fram, händerna om låret, och så skakar hen det löst och spänner det igen
    lar: {
      tid: 0.85, lang: 0.8, titt: (s, tid) => (s < tid * 0.6 ? -2 : 0),
      arm(p, F, u, o1) {
        const s = sp(u.i); const k = u.k; const L = o1.th + o1.sh; const fx = s * F.w * 0.78; const fz = L * 0.33; const los = Math.sin(u.s * 21) * mjuk(u.s * 4) * (1 - mjuk((u.s - 0.55) / 0.25));
        p.fot = p.fot.map((f, j) => (j === u.i ? [fx, fz, s * (0.42 + 0.1 * los), 0, 0] : [-s * F.w * 0.42, -9, -s * 0.3, 0, 0])); p.hoft[0] -= 6 + 2 * k; p.hoft[1] -= 5; p.hx = -s * 5; p.lut += 0.3 - 0.05 * k; p.vrid += s * 0.16; p.ax += 2 * k; p.kna = p.kna.map((x, j) => (j === u.i ? V(s * (0.55 + 0.12 * los), 0.1, 1) : x));
        // (låret: från höften till knät. Handen på det klappar två gånger medan det skakar)
        const H = V(p.hx + s * F.w * 0.4, p.hoft[0], p.hoft[1]); const A = V(fx, 13, fz); const K = H.clone().lerp(A, 0.5).add(V(s * 6, 0, L * 0.15)); const m = H.lerp(K, 0.66); const klapp = 9 * Math.max(0, Math.sin(u.s * 13 - 0.6)) * mjuk(u.s * 5) * (1 - mjuk((u.s - 0.62) / 0.15));
        const a = [0, 1].map((i) => hoften(p, F, i)); a[u.i] = { hand: 'vila', p: V(m.x + s * (F.leg * 0.9 + 0.5 * klapp), m.y + F.leg * 1.5 + 6 + klapp, m.z + 2 + 0.4 * klapp), y: V(-s * 0.12, -0.62, 0.8), z: V(s * 0.4, 0.85, 0.5), pole: V(s, 0.15, -0.5) }; return a;
      },
      lar: (u, j) => (j === u.i ? u.k * mjuk((u.s - 0.5) / 0.2) : 0), svall: () => 0.25,
    },
    // från sidan: håller in magen så länge det går
    mage: {
      tid: 0.9, vand: 1.35, lang: 2.1, titt: (s, tid) => (s > tid * 0.6 + 0.4 && s < tid - 0.5 ? -1 : 0),
      min: (s, tid) => (s < 0.3 ? 'bas' : s < tid * 0.36 ? 'fokus' : s < tid * 0.6 ? 'kamp' : s < tid * 0.6 + 0.9 ? 'pust' : 'bas'),
      arm(p, F, u, o1) {
        const n = slapper(u); const k = kl(u.k * 1.2) * (1 - n); const s = sp(u.i); const klapp = n * Math.max(0, Math.sin((u.s - u.tid * 0.6 - 0.75) * 8)) * mjuk((u.s - u.tid * 0.6 - 0.7) / 0.1);
        p.ax += 5 * k - 4 * n; p.lut += -0.09 * k + 0.07 * n + 0.006 * u.d * k; p.hoft[1] += -2 * k + 5 * n; p.hoft[0] -= 1.5 * n; const Q = vrid(p); const a = [];
        const m = ur(p, s * 9, F.torso * (0.42 - 0.02 * n), F.depth + 3 + 15 * n * MAGE[o1.k] + 6 * klapp); const b = ur(p, -s * F.w * 0.92, 15, -F.depth * 0.5);
        a[u.i] = { hand: 'vila', p: m.add(V(s * F.arm, -F.arm * 0.4, 0)), y: V(-s, 0.22, 0.12).applyQuaternion(Q), z: V(-s * 0.1, 0.05, 1).applyQuaternion(Q), pole: V(s, -0.55, -0.1).applyQuaternion(Q) };
        a[1 - u.i] = { hand: 'vila', p: b, y: V(s * 0.8, -0.3, -0.35).applyQuaternion(Q), z: V(-s * 0.35, 0.25, -0.9).applyQuaternion(Q), pole: V(-s, 0.05, -0.75).applyQuaternion(Q) }; return a;
      },
      mage: (u, o1) => slapper(u) * MAGE[o1.k], svall: () => 0, pump: (u) => 1.3 * (1 - slapper(u)) - 0.5 * slapper(u),
    },
    // baksidan av armen: rakt ner och lite bakåt, med axeln mot spegeln
    baksida: {
      tid: 0.7, vand: 0.85, lang: 0.3, titt: (s, tid) => (s > 0.3 && s < tid * 0.6 ? 1 : 0), baksida: true,
      arm(p, F, u) {
        const s = sp(u.i); const k = u.k; p.ax += 1 + 2 * k; p.lut += 0.07; p.sida += s * 0.07 * k; p.vrid += s * 0.2 * k; const a = [0, 1].map((i) => hoften(p, F, i));
        const d = V(s * 0.34, -1, -0.3 - 0.1 * k + 0.01 * u.d); a[u.i] = arm(p, F, u.i, d.clone(), d.clone().add(V(s * 0.04, 0, 0.12 - 0.12 * k)), V(s * 0.2, 0.2, 1)); return a;
      },
      svall: (u, i) => (i === u.i ? 1 : 0),
    },
    // handflatorna mot varandra framför bröstet, och så trycker hen
    press: {
      tid: 0.7, lang: 0.3, titt: (s, tid) => (s > 0.3 && s < tid * 0.55 ? -1 : 0),
      arm(p, F, u) { const k = u.k; p.ax += 1 + 2.5 * k; p.lut += 0.02; p.hoft[0] -= k; return [0, 1].map((i) => { const s = sp(i); return { hand: 'vila', p: ur(p, s * F.arm * 0.72 + 0.5 * u.d, F.torso * 0.5, F.depth + 22), y: V(-s * 0.05, 1, 0.3), z: V(s, 0.02, 0), pole: V(s, 0.1 + 0.1 * k, 0.05) }; }); },
      brost: (u) => { const x = u.k * (0.55 + 0.45 * Math.sin(u.s * 6.5) ** 2); return [x, x]; }, svall: () => 0.5,
    },
    // båda nävarna i taket, och så sakta ner till två böjda armar
    seger: {
      tid: 0.85, lang: 1, arm(p, F, u) {
        const e = mjuk((u.s - 0.45) / 1.15); p.ax += 6 - 2 * e + 2 * u.k * e; p.lut -= 0.07; const a = [0, 1].map((i) => upp(p, F, i, u));
        return e >= 1 ? a : [0, 1].map((i) => { const s = sp(i); const k = u.k; const b = arm(p, F, i, V(s * 0.62, 1, 0.12).lerp(V(s, 0.08 + 0.2 * k, 0.16), e), V(s * 0.2, 1, 0.1).lerp(V(s * (0.34 - 0.4 * k), 1, 0.16), e), V(0, 0.1, s)); if (e > 0.8) { const w = mjuk((e - 0.8) / 0.2); b.p.lerp(a[i].p, w); b.pole.lerp(a[i].pole, w); } return b; });
      },
      svall: (u) => mjuk((u.s - 0.5) / 1),
    },
    // underarmarna: nävarna fram och vrider dem ut och in
    under: {
      tid: 0.65, lang: 0.6, titt: (s, tid) => (s < tid * 0.6 ? -1 : 0),
      arm(p, F, u) { const k = u.k; const v = 1.25 * Math.sin(u.s * 3.6) * mjuk(u.s * 3); p.ax += 1.5 * k; p.lut += 0.05; return [0, 1].map((i) => { const s = sp(i); const f = V(s * 0.12 + 0.012 * u.d, 0.42, 1); return arm(p, F, i, V(s * 0.5, -0.62, 0.5), f, V(s * Math.cos(v - 0.4), Math.sin(v - 0.4), 0)); }); },
      svall: () => 0.55,
    },
    // ett knä i golvet, ena armen upp och den andra näven på knät
    kna: {
      tid: 1.25, lang: 0.7, titt: (s, tid) => (s > 0.35 && s < tid * 0.6 ? 1 : 0),
      arm(p, F, u, o1) {
        const s = sp(u.i); const k = u.k; const j = 1 - u.i; const q = -s; const hy = 12 + o1.sh + 1.5 * k; const kz = Math.sqrt(Math.max(0, o1.th ** 2 - (13 + o1.sh - hy) ** 2)) * 0.96; const bak = Math.sqrt(Math.max(0, o1.th ** 2 - (hy - 10) ** 2));
        // (det främre benet i vinkel, det bakre med knät i golvet och tårna i)
        p.fot = []; p.fot[j] = [q * F.w * 0.62, kz, q * 0.2, 0, 0]; p.fot[u.i] = fot(s * F.w * 0.44, -bak * 0.3 - o1.sh * 0.92, s * 0.1, 0.95);
        p.kna = []; p.kna[j] = V(q * 0.2, 0.9, 1); p.kna[u.i] = V(s * 0.12, -1, 0.9); p.hoft = [hy, 0]; p.hx = 0; p.hl = p.hv = 0; p.rygg = 0.1; p.lut = 0.02 - 0.05 * k; p.vrid = s * 0.12 * k; p.sida = q * 0.05 * k; p.ax += 1.5 + 2 * k;
        const a = []; a[u.i] = upp(p, F, u.i, u); a[j] = { p: V(q * F.w * 0.64, hy + F.leg * 1.3 + 9, kz * 0.86), y: V(-q, 0.1, 0.25), z: V(q * 0.15, 1, -0.45), pole: V(q, 0.35, -0.5) }; return a;
      },
      lar: (u, j) => (j !== u.i ? 0.7 * u.k : 0),
    },
    // lutar sig fram och granskar sig själv på nära håll, först den ena sidan och sedan den andra
    nara: {
      tid: 0.8, lang: 1.2, min: () => 'fokus',
      arm(p, F, u) { const e = mjuk(u.s / 0.5) * mjuk((u.tid - u.s) / 0.4); p.lut += 0.12 + 0.24 * e; p.hoft[1] -= 5 + 9 * e; p.hoft[0] -= 2 * e; p.ax += e; return [0, 1].map((i) => hoften(p, F, i)); },
      blick(s, mot, o1) { const m = mot(); const h = G.huvudet(o1); const x = m.x - h.x; const z = m.z - h.z; const v = 0.62 * Math.sin(kl((s - 0.35) / 2.1) * 2 * Math.PI) * (o1.pos.i ? 1 : -1); const c = Math.cos(v); const n = Math.sin(v); return V(h.x + x * c + z * n, m.y, h.z - x * n + z * c); },
      svall: () => 0,
    },
  };

  // ---------- benen och magen ----------

  const kula = new THREE.SphereGeometry(1, 22, 14); const UPP = V(0, 1, 0); const BAKAT = V(0, 0, -1);
  function kulan(o1, B, n) {
    if (!B[n]) { const x = B[n] = new THREE.Mesh(kula, B[n === 'lark' ? 'lar' : 'vad'].material); x.castShadow = x.receiveShadow = true; o1.g.fig.add(x); }
    return B[n];
  }
  const d1 = V(0, 0, 0); const ut = V(0, 0, 0);
  function benet(o1, j, H, K, A) {
    const B = o1.ben[j]; const L = o1.benS; const l = L ? L[j] : 0; const v = L ? L[2 + j] : 0; const r = o1.F.leg; if (o1.kla.lang) return; // (i långbyxor syns det inte)
    // (vaden: baktill, och högst upp på underbenet; låret: fram till, en bit ovanför knät)
    for (const [n, s, fr, till, vid, bred, hojd, langs] of [['lark', l, H, K, 0.7, 1.02, 0.42, 0.24], ['vadk', v, K, A, 0.34, 0.95, 0.42, 0.33]]) {
      if (s < 0.02 || (n === 'lark' && o1.kla.tajt)) { if (B[n]) B[n].visible = false; continue; }
      const x = kulan(o1, B, n); x.visible = true; d1.copy(till).sub(fr); const len = d1.length(); d1.divideScalar(len);
      if (n === 'vadk') ut.copy(BAKAT).applyQuaternion(o1.P.f[j].q); else ut.set(0, 0, 1).applyQuaternion(o1.P.f[j].q); ut.addScaledVector(d1, -ut.dot(d1)).normalize();
      x.position.copy(fr).addScaledVector(d1, len * vid).addScaledVector(ut, r * (0.1 + hojd * s)); x.quaternion.setFromUnitVectors(UPP, d1); x.scale.set(r * (bred), len * langs, r * (bred - 0.1 + 0.14 * s));
    }
  }
  // Magen: en bit av tröjan som buktar ut, tyngst nertill (som bröstmusklerna i rum-gym-visar.js)
  function lappen(F) {
    const NX = 30; const NY = 20; const bas = []; const fram = []; const ix = []; const rad = (h) => (h < 0.1 ? 0.86 : h < 0.45 ? lerp(0.86, 0.9, (h - 0.1) / 0.35) : lerp(0.9, 0.97, (h - 0.45) / 0.3));
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) {
      const a = (x / NX) * 2 - 1; const b = (y / NY) * 2 - 1; const th = 1.25 * a; const h = 0.31 + 0.31 * b; const g = (1 - Math.min(1, a * a + b * b)) ** 1.35 * (1 - 0.16 * b);
      const p = (d) => [Math.sin(th) * (rad(h) * F.w + d * 0.5), h * F.torso - 0.12 * Math.max(0, d), Math.cos(th) * (rad(h) * F.w + d)]; bas.push(...p(-2)); fram.push(...p(-2 + 33 * g));
    }
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const q = y * (NX + 1) + x; const n = q + NX + 1; ix.push(q, q + 1, n, q + 1, n + 1, n); }
    const geo = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const g = geo(bas); const g1 = geo(fram); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((bas.length / 3) * 2), 2)); g.morphAttributes.position = [g1.attributes.position]; g.morphAttributes.normal = [g1.attributes.normal]; return g;
  }
  function magen(o1) {
    const k = o1.mageS || 0; if (!o1.magen && k < 0.01) return;
    if (!o1.magen) { const m = o1.magen = new THREE.Mesh(lappen(o1.F), o1.g.chest.children[0].material); m.scale.z = o1.F.depth / o1.F.w; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; o1.g.chest.add(m); }
    o1.magen.visible = k > 0.01; o1.magen.morphTargetInfluences[0] = k;
  }
  // Det som sväller följer efter det hen gör, också när hen släpper mitt i
  function steg(o1, d) {
    const M = o1.benM; const S = o1.benS = o1.benS || [0, 0, 0, 0]; const e = 1 - Math.exp(-d * 10); for (let i = 0; i < 4; i++) S[i] += ((M ? M[i] : 0) - S[i]) * e;
    o1.mageS = (o1.mageS || 0) + ((o1.mageM || 0) - (o1.mageS || 0)) * (1 - Math.exp(-d * (o1.mageM ? 14 : 4)));
  }

  return { NYA, benet, magen, steg };
}
