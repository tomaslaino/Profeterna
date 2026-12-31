// Fler småsaker i gymmet (rum-gym-sma.js): hela kroppen är med. Tåhävningar, höfterna runt, skakar loss armarna, vrider bålen,
// rullar axlarna, sträcker på sig, klappar ihop händerna, känner efter i handflatan och torkar svetten ur pannan.
//
//   fler(SM, G) lägger till dem i SM.SAKER, och hur ofta var och en gör dem i SM.VANOR.
//
// Utöver bålen, huvudet och axlarna kan kropp() ge
//   hoft: [x, y, z]   hur långt höften flyttas i hens egna axlar: fötterna står kvar, och benen och armarna följer med
//   ta: v             hälarna lyfts (v > 0) eller tårna (v < 0), v radianer. Höften följer med upp
//   axz               axlarna framåt (och ax uppåt)

import { mj } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const TVA = 2 * Math.PI;
const upp = (x) => 0.5 - 0.5 * Math.cos(x); // 0, 1, 0, 1 …
const ram = (T, L, tid) => mjuk(T / tid) * mjuk((L - T) / tid);

// DT kan inte stå still, DL torkar av händerna och gör höfterna mjuka, och DJ känner efter om det blev valkar.
const VANOR = {
  dl: { torka: 2.5, hofter: 2.2, ta: 0.7, losa: 0.7, handleder: 1, gnuggar: 2, panna: 2.4, handflata: 1.4, axlar: 2, stracker: 1, vrider: 0.8, hal: 1.5 },
  dt: { torka: 1, hofter: 1, ta: 2, losa: 3, handleder: 1.5, gnuggar: 2, panna: 1, handflata: 0.6, axlar: 1, stracker: 1.5, vrider: 2.2, hal: 2 },
  dj: { torka: 1.5, hofter: 0.7, ta: 0.8, losa: 0.6, handleder: 2, gnuggar: 1, panna: 1.2, handflata: 2.6, axlar: 1.6, stracker: 2, vrider: 1, hal: 1.5 },
};

export function fler(SM, G) {
  const { V, sp } = G; const { pa, mot } = SM;
  // armen hänger från axeln: a framåt, b utåt, och f böjd i armbågen
  const hanger = (F, s, a, b, f) => {
    const r = (x, y) => V(s * Math.sin(y), -Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x)); const S = V(s * F.w * 0.88, F.torso - 10, 0); const K = S.clone().addScaledVector(r(a, b), F.a * F.al);
    const p = K.clone().addScaledVector(r(a + f, b * 0.4), F.b * F.al); return { l: F.al, p, y: r(a + f, b * 0.2), z: V(s, 0, -0.2), pole: K.sub(S.add(p).multiplyScalar(0.5)) };
  };
  Object.assign(SM.SAKER, {
    // torkar av händerna på shortsen, två tag
    torka: {
      langd: [2, 2.5], armar: 2, var: ['star'], trott: 1.5,
      arm(o1, i, T, s, L) { const F = o1.F; const u = upp(TVA * kl((T - 0.5) / (L - 1.1)) * 2); return { p: V(s * F.w * 0.6, 8 - 11 * u, F.depth + 3), y: V(-s * 0.14, -1, 0.2), z: V(s * 0.25, 0.15, 1), pole: V(s, 0, -0.6) }; },
      kropp: (T, s, L) => { const u = upp(TVA * kl((T - 0.5) / (L - 1.1)) * 2); const k = ram(T, L, 0.6); return { lut: (0.05 + 0.06 * u) * k, ax: -1.5 * u * k, huvud: [0.12 * k, 0, 0] }; },
    },
    // händerna i sidan, och höfterna runt: två varv åt ena hållet
    hofter: {
      langd: [4, 5.4], armar: 2, var: ['star'],
      arm(o1, i, T, s) { const F = o1.F; return { p: V(s * F.w * 1.03, 10 + i, F.depth * 0.58), y: V(-s * 0.75, -0.4, 0.3), z: V(s * 0.4, 0.3, 0.8), pole: V(s, 0, -0.5) }; },
      kropp: (T, s, L) => { const k = ram(T - 0.3, L - 0.6, 0.8); const v = s * TVA * 2.3 * kl((T - 0.3) / (L - 0.6)); const x = 6.5 * k * Math.sin(v); const z = 5 * k * Math.cos(v); return { hoft: [x, -1.6 * k, z], sida: x / 62, lut: -z / 62, huvud: [0.5 * (z / 62), 0, -0.5 * (x / 62)] }; },
    },
    // på tå, några gånger
    ta: {
      langd: [3, 4.6], armar: 0, var: ['star'],
      kropp: (T, s, L) => { const n = Math.round(L / 1.15); const u = upp(TVA * n * kl((T - 0.2) / (L - 0.4))); return { ta: 0.52 * mjuk(u), lut: 0.02 * u, ax: 0.8 * u }; },
    },
    // skakar loss: armarna slappa, och knäna fjädrar
    losa: {
      langd: [2.2, 3.4], armar: 2, var: ['star'],
      arm(o1, i, T, s, L) { const k = ram(T, L, 0.5); const x = T * 17 + i * 1.7; return hanger(o1.F, s, 0.1 + 0.07 * k * Math.sin(x), 0.2 + 0.075 * k * Math.sin(x * 1.13 + 1), 0.2 + 0.16 * k * Math.sin(x - 0.9)); },
      kropp: (T, s, L) => { const k = ram(T, L, 0.6); const v = T * 11.5; return { hoft: [1.6 * k * Math.sin(v / 2), -2.6 * k * upp(v), 0], sida: 0.025 * k * Math.sin(v / 2), ax: -0.8 * k + 0.9 * k * Math.sin(v - 0.7), huvud: [0.02 * k * Math.sin(v - 1), 0, -0.05 * k * Math.sin(v / 2 - 0.6)] }; },
    },
    // rullar handlederna framför magen
    handleder: {
      langd: [2.4, 3.6], armar: 2, var: ['star', 'sitter'],
      arm(o1, i, T, s) { const F = o1.F; const v = T * 6.2; return { p: V(s * F.w * 0.36, F.torso * 0.4 + 1.2 * Math.sin(v), F.depth + 20), y: V(-s * (0.45 + 0.42 * Math.cos(v)), 0.25 + 0.42 * Math.sin(v), 0.8), z: V(s * 0.45, 0.85, 0.1), pole: V(s, -0.7, -0.1) }; },
      kropp: (T, s, L) => { const k = ram(T, L, 0.6); return { huvud: [0.13 * k, 0, 0] }; },
    },
    // klappar ihop händerna två gånger och gnuggar dem: nu kör vi
    gnuggar: {
      langd: [2.2, 2.9], armar: 2, var: ['star', 'sitter'],
      arm(o1, i, T, s, L) {
        const F = o1.F; const k = mjuk((T - 1.25) * 5) * mjuk((L - 0.5 - T) * 5); const g = T < 0.42 || T > 1.18 ? 0 : upp((TVA * (T - 0.42)) / 0.38); const d = s * 3.4 * k * Math.sin(T * 14);
        return { p: V(s * (F.arm * 0.62 + 11 * g), F.torso * 0.42 + 0.6 * d, F.depth + 21 + d), y: V(-s * 0.12, 0.5, 0.85), z: V(s, 0.12, 0.1), pole: V(s, -0.55, -0.15) };
      },
      kropp: (T, s, L) => { const k = ram(T, L, 0.6); return { lut: 0.045 * k, ax: 1.4 * k, huvud: [0.05 * k + 0.05 * k * Math.sin(T * 7), 0, 0] }; },
    },
    // torkar svetten ur pannan med handleden
    panna: {
      langd: [1.9, 2.3], armar: 1, via: true, ansikte: true, var: ['star', 'gar', 'sitter'], trott: 3,
      arm(o1, i, T, s, L) { const u = mj((T - 0.45) / (L - 1.1)); const P = pa(o1, s * (-0.22 + 0.98 * u), 0.3 + 0.05 * Math.sin(Math.PI * u)); return { ...mot(o1, P, P.sida.multiplyScalar(-s).addScaledVector(P.upp, 0.3), -1), pole: V(s, -0.2, 0.4) }; },
      kropp: (T, s, L) => { const u = mj((T - 0.45) / (L - 1.1)); const k = ram(T, L, 0.55); return { ax: 1.5 * k, huvud: [0.1 * k, s * (0.09 - 0.22 * u) * k, -s * 0.06 * k] }; },
    },
    // tittar i handflatan, och sedan på andra sidan
    handflata: {
      langd: [2.8, 4], armar: 1, via: true, var: ['star', 'sitter'], trott: 1.3,
      arm(o1, i, T, s, L) { const F = o1.F; const v = Math.PI * 0.85 * mj((T - L * 0.5) / 0.55) * mjuk((L - T) * 3); const y = V(-s * 0.5, 0.8, 0.3).normalize(); return { p: V(s * F.w * 0.42, F.torso * 0.52, F.depth + 23), y, z: V(0, -0.35, 1).applyAxisAngle(y, s * v), pole: V(s, -0.8, -0.1) }; },
      kropp: (T, s, L) => { const k = ram(T, L, 0.7); return { lut: 0.02 * k, huvud: [0.2 * k, s * 0.16 * k, s * 0.06 * k * Math.sin(T * 1.6)] }; },
    },
    // rullar axlarna bakåt
    axlar: {
      langd: [2.6, 3.8], armar: 0, var: ['star', 'gar', 'sitter'], trott: 1.4,
      kropp: (T, s, L) => { const k = ram(T, L, 0.5); const v = TVA * Math.round(L / 1.25) * kl(T / L); return { ax: 4.6 * k * upp(v), axz: 3.4 * k * Math.sin(v), lut: -0.02 * k, huvud: [0.05 * k * upp(v), 0, 0] }; },
    },
    // sträcker på sig: armarna upp, på tå, och lutar åt båda sidorna
    stracker: {
      langd: [3.2, 4.4], armar: 2, var: ['star'],
      arm(o1, i, T, s, L) { const F = o1.F; const k = mjuk((T - 0.3) / 0.9) * mjuk((L - 0.2 - T) / 0.8); return { l: 1.05 + 0.17 * k, p: V(s * (F.head.rx + 13 - 3 * k), F.torso - 2 + 36 * k, 6 - 4 * k), y: V(s * 0.12, 1, -0.06), z: V(s * 0.35, 0, -1), pole: V(s, -0.5, -0.1) }; },
      kropp: (T, s, L) => { const k = mjuk((T - 0.4) / 1) * mjuk((L - 0.3 - T) / 0.8); const x = Math.sin(TVA * kl((T - 0.9) / (L - 1.8))) * k; return { ta: 0.3 * k * (1 - Math.abs(x)), lut: -0.07 * k, sida: s * 0.1 * x, hoft: [s * 2.5 * x, 0, 1.5 * k], ax: 3 * k, huvud: [-0.12 * k, 0, -s * 0.05 * x] }; },
    },
    // vrider bålen åt båda hållen, med armbågarna ut
    vrider: {
      langd: [3, 4.4], armar: 2, var: ['star'],
      arm(o1, i, T, s) { const F = o1.F; return { p: V(s * F.w * 0.26, F.torso * 0.6 + 3 * i, F.depth + 13 + 6 * i), y: V(-s, 0.08, 0.1), z: V(0, 0.2, 1), pole: V(s, 0.15, -0.1) }; },
      kropp: (T, s, L) => { const k = ram(T - 0.3, L - 0.6, 0.6); const v = 0.36 * k * Math.sin(TVA * Math.round(L / 1.5) * kl((T - 0.3) / (L - 0.6))); return { vrid: s * v, hoft: [s * 3 * v, -1.2 * k, 0], huvud: [0, -s * 0.35 * v, 0] }; },
    },
    // gungar från hälarna till tårna
    hal: {
      langd: [3, 5], armar: 0, var: ['star'],
      kropp: (T, s, L) => { const k = ram(T, L, 0.7); const v = 0.26 * k * Math.sin(TVA * Math.round(L / 1.6) * kl(T / L)); return { ta: v > 0 ? v : 0.5 * v, hoft: [0, 0, 11 * v], lut: -0.12 * v, huvud: [-0.1 * v, 0, 0] }; },
    },
  });
  for (const k of Object.keys(VANOR)) Object.assign(SM.VANOR[k], VANOR[k]);
  // (det som kräver ork gör man inte när man är trött)
  for (const n of ['ta', 'losa', 'stracker', 'vrider', 'hal']) SM.PIGG.add(n);
}
