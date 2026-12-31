// Småsakerna i gymmet (rum-gym.js): det man gör utan att tänka på det. Torkar sig om munnen, kliar sig på kinden, drar i
// svettbandet, hissar upp byxorna, tänjer en arm, rullar nacken, säger något till den bredvid och får en nick tillbaka.
//
// De ligger ovanpå det hen gör, som tecknen (rum-gym-klick.js): hens liv går vidare under dem, och o1.P rörs aldrig. Bara
// lediga händer används. Tar hen i något, eller blir klickad på, går armen tillbaka dit på en halv sekund.
//
// Var och en har sina vanor (VANOR), och gör aldrig samma sak som någon annan just då, eller samma sak två gånger i rad.
//
//   smasaker(G) → { steg(o1, dt), vill(o1, namn, om), armar(o1, a), kropp(o1), vrids(o1), av(o1), SAKER }
//     (musiken lägger till sina i SAKER: rum-gym-musik.js, och de som hela kroppen är med i: rum-gym-sma-mer.js)
//
// Ett läge är i bålens axlar (samma som g.torso): x åt sidan, y uppåt från höften, z framåt. s: armens sida (−1, 1).

import { mj } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const puls = (T, vid, lang) => Math.sin(Math.PI * kl((T - vid) / lang)) ** 2;

// Hur ofta var och en gör vad. DL hissar upp byxorna, DT kan inte stå still, och DJ drar sig i skägget.
const VANOR = {
  dl: { mun: 3, band: 1, balte: 3, axel: 2, strack: 1.5, kind: 1.5, hals: 2, bakom: 1, svinga: 0.5, prat: 2.5 },
  dt: { mun: 1.5, band: 3, balte: 1, axel: 1, strack: 2, kind: 1, hals: 1.5, bakom: 0.3, svinga: 3, prat: 3 },
  dj: { mun: 1, band: 1, balte: 0.7, axel: 1.5, strack: 1.5, kind: 1, hals: 2, bakom: 3, svinga: 0.7, prat: 1.5, haka: 4 },
};

// G: det ur gymmet som behövs. nu(): tiden; slump; handQ; sp; folk; huvudet(o1)
export function smasaker(G) {
  const { THREE, V, E, handQ, sp, nu, slump, folk } = G; const PIGG = new Set(['svinga']); // (inte när hen är trött)

  // En punkt på huvudets yta (a: åt sidan i radianer, h: −1 hakan till 1 hjässan), och riktningarna där: ut, åt sidan, upp
  function pa(o1, a, h) {
    const H = o1.F.head; const g = o1.g; const c = Math.sqrt(Math.max(0.05, 1 - h * h)); const q = g.hg.quaternion;
    const p = V(H.rx * Math.sin(a) * c, H.ry * h, H.rz * Math.cos(a) * c);
    const n = V(p.x / H.rx ** 2, p.y / H.ry ** 2, p.z / H.rz ** 2).normalize();
    return { p: p.add(g.hc.position).applyQuaternion(q).add(g.hg.position), n: n.applyQuaternion(q), sida: V(Math.cos(a), 0, -Math.sin(a)).applyQuaternion(q), upp: V(0, 1, 0).applyQuaternion(q) };
  }
  // handen med mitten i punkten: y åt vilket håll fingrarna pekar, rygg: handryggen utåt (1) eller mot ansiktet (−1)
  function mot(o1, P, y, rygg = 1, ut = 0.55) { const r = o1.F.arm; y.normalize(); return { p: P.p.clone().addScaledVector(P.n, r * ut).addScaledVector(y, -r * 1.25), y, z: P.n.clone().multiplyScalar(rygg) }; }

  // langd: sekunder; armar: 1 (en) eller 2; var: när det går att göra; trott: vikten när hen är trött (annars 1)
  //   arm(o1, i, T, s, L): den i som gör det; andra(…): den andra armen, om båda är med; kropp(T, s, L): bålen och huvudet
  const SAKER = {
    // torkar sig om munnen med baksidan av handen, från ena sidan till den andra
    mun: {
      langd: [1.8, 2.2], armar: 1, via: true, ansikte: true, var: ['star', 'gar', 'sitter'], trott: 2.6,
      arm(o1, i, T, s, L) { const u = mj((T - 0.42) / (L - 1.05)); const P = pa(o1, s * (-0.3 + 1.05 * u), -0.46 - 0.05 * Math.sin(Math.PI * u)); return { ...mot(o1, P, P.sida.multiplyScalar(-s).addScaledVector(P.upp, 0.22), -1), pole: V(s, -0.5, 0.35) }; },
      kropp: (T, s, L) => { const u = mj((T - 0.4) / (L - 1)); return { huvud: [0.09 * puls(T, 0, L), s * (0.1 - 0.24 * u), -s * 0.05] }; },
    },
    // kliar sig på kinden: några snabba tag, en paus, och ett par till
    kind: {
      langd: [2, 2.5], armar: 1, via: true, ansikte: true, var: ['star', 'gar', 'sitter'],
      arm(o1, i, T, s) { const k = mjuk((T - 0.5) * 6) * (1 - 0.9 * puls(T, 1.1, 0.4)); const P = pa(o1, s * 0.86, -0.42 + 0.05 * k * Math.sin(T * 21)); return { ...mot(o1, P, P.upp.addScaledVector(P.sida, -s * 0.35), 1), pole: V(s, -0.9, 0.1) }; },
      kropp: (T, s, L) => ({ huvud: [0, -s * 0.05 * puls(T, 0, L), -s * 0.13 * puls(T, 0, L)] }),
    },
    // drar sig i skägget och tänker
    haka: {
      langd: [3, 5], armar: 1, via: true, ansikte: true, var: ['star'],
      arm(o1, i, T, s, L) { const d = 0.5 + 0.5 * Math.cos((T - 0.4) * 2.7); const P = pa(o1, s * 0.12, -0.72 + 0.17 * d * mjuk(T * 2) * mjuk((L - T) * 2)); return { ...mot(o1, P, P.upp.addScaledVector(P.sida, -s * 0.45), 1, 0.7), pole: V(s * 0.7, -1, 0.2) }; },
      kropp: (T, s, L) => { const k = mjuk(T) * mjuk(L - T); return { huvud: [0.07 * k, 0, s * 0.07 * k] }; },
    },
    // rättar till svettbandet på den andra armen
    band: {
      langd: [1.8, 2.5], armar: 2, var: ['star', 'gar', 'sitter'],
      andra(o1, i, T, s) { const F = o1.F; return { p: V(s * 13, F.torso * 0.42, F.depth + 24), y: V(-s * 0.8, 0.1, 0.55), z: V(0, 1, 0.1), pole: V(s, -0.7, 0) }; },
      arm(o1, i, T, s) {
        const F = o1.F; const w = V(-s * 13, F.torso * 0.42, F.depth + 24); const d = V(s * (F.w - 6), 0, F.depth + 18).normalize(); const y = V(-s * 0.62, -0.6, 0.35).normalize();
        const drag = 2.4 * Math.sin((T - 0.4) * 8) * mjuk((T - 0.4) * 5) * mjuk((1.6 - T) * 4);
        return { p: w.addScaledVector(d, -9 + drag).addScaledVector(y, -F.arm * 1.2).add(V(0, F.arm * 0.9, 0)), y, z: V(s * 0.3, 0.75, 0.4), pole: V(s, -0.6, -0.1) };
      },
      kropp: (T, s, L) => ({ huvud: [0.2 * puls(T, 0, L), -s * 0.12 * puls(T, 0, L), 0] }),
    },
    // hissar upp byxorna: två ryck, och axlarna med
    balte: {
      langd: [1.6, 1.9], armar: 2, var: ['star'],
      arm(o1, i, T, s) { const F = o1.F; const u = puls(T, 0.54, 0.34) + 0.75 * puls(T, 0.92, 0.32); return { p: V(s * F.w * 0.74, 7 + 5 * u, F.depth * 0.86 + 3), y: V(-s * 0.4, -0.9, 0.15), z: V(s * 0.45, 0.1, 0.9), pole: V(s, 0.1, -0.5) }; },
      kropp: (T, s, L) => { const u = puls(T, 0.54, 0.34) + 0.75 * puls(T, 0.92, 0.32); return { lut: -0.05 * puls(T, 0, L), sida: s * 0.05 * (puls(T, 0.54, 0.34) - puls(T, 0.92, 0.32)), ax: 2.6 * u, huvud: [0.12 * puls(T, 0, L * 0.9), 0, 0] }; },
    },
    // knådar axeln på andra sidan, med huvudet undan
    axel: {
      langd: [2.2, 3.2], armar: 1, var: ['star', 'gar', 'sitter'], trott: 1.8,
      arm(o1, i, T, s) { const F = o1.F; const k = mjuk((T - 0.4) * 3); return { p: V(-s * F.w * 0.42 + 1.2 * k * Math.cos(T * 8), F.torso - 23 + 2 * k * Math.sin(T * 8), F.depth + 8), y: V(-s * 0.85, 0.42, -0.35), z: V(0, 0.3, 1), pole: V(s * 0.8, -0.9, 0.5) }; },
      kropp: (T, s, L) => { const k = mjuk(T * 1.6) * mjuk((L - T) * 1.6); return { vrid: -s * 0.07 * k, ax: 1.2 * k, huvud: [0.05 * k, 0, s * (0.15 + 0.05 * Math.sin(T * 2.4)) * k] }; },
    },
    // tänjer ena armen tvärs över bröstet, med den andra som krok
    strack: {
      langd: [3, 4.4], armar: 2, via: true, var: ['star'], trott: 1.4,
      arm(o1, i, T, s) { const F = o1.F; const k = 1.5 * Math.sin(T * 1.7); return { p: V(-s * (F.w * 0.78 + k), F.torso - 27, F.depth + 13), y: V(-s, 0.02, 0.12), z: V(0, 0.25, 1), pole: V(s * 0.5, -0.5, 1) }; },
      andra(o1, i, T, s, L) { const F = o1.F; const k = 1.5 * Math.sin(T * 1.7); return { p: V(-s * 4 + s * k, F.torso - 45, F.depth + 24), y: V(-s * 0.2, 1, 0.02), z: V(0, 0, 1), pole: V(s, -0.8, 0.1) }; },
      kropp: (T, s, L) => { const k = mjuk(T) * mjuk(L - T); return { vrid: -s * 0.1 * k, huvud: [0, s * 0.16 * k, 0] }; },
    },
    // rullar nacken
    hals: {
      langd: [2.2, 3], armar: 0, var: ['star', 'sitter'],
      kropp: (T, s, L) => { const k = mjuk(T * 1.5) * mjuk((L - T) * 1.5); const v = (T / L) * 2 * Math.PI; return { ax: -1.2 * k, huvud: [0.1 * k * (1 - Math.cos(v)) * 0.8, 0, s * 0.2 * k * Math.sin(v)] }; },
    },
    // händerna bakom ryggen, och gungar en aning
    bakom: {
      langd: [3.5, 6], armar: 2, var: ['star'],
      arm(o1, i, T, s) { const F = o1.F; return { p: V(s * F.w * 0.2, 4 + 3 * i, -F.depth - 9), y: V(-s * 0.85, -0.5, -0.05), z: V(0, 0.1, -1), pole: V(s, 0, -0.45) }; },
      kropp: (T, s, L) => { const k = mjuk(T) * mjuk(L - T); return { lut: (-0.035 + 0.02 * Math.sin(T * 1.9)) * k, huvud: [0.02 * k, 0, 0] }; },
    },
    // svingar armarna, varannan fram och bak
    svinga: {
      langd: [2.4, 3.6], armar: 2, var: ['star'],
      arm(o1, i, T, s, L) {
        const F = o1.F; const k = mjuk(T * 1.4) * mjuk((L - T) * 1.4); const v = 0.1 * k + 0.72 * k * Math.sin(T * 4.6) * sp(i); const f = 0.2 + 0.3 * k * Math.max(0, Math.sin(T * 4.6) * sp(i)); const ut = 0.17 - 0.1 * k * Math.max(0, v);
        const r = (a, u) => V(s * Math.sin(u), -Math.cos(u) * Math.cos(a), Math.cos(u) * Math.sin(a)); const S = V(s * F.w * 0.88, F.torso - 10, 0); const K = S.clone().addScaledVector(r(v, ut), F.a * F.al);
        const p = K.clone().addScaledVector(r(v + f, ut * 0.1), F.b * F.al); return { l: F.al, p, y: r(v + f * 0.8, ut * -0.2), z: V(s, 0, -0.2), pole: K.sub(S.add(p).multiplyScalar(0.5)) };
      },
      kropp: (T, s, L) => { const k = mjuk(T * 1.4) * mjuk((L - T) * 1.4); return { vrid: -0.13 * k * Math.sin(T * 4.6), huvud: [0, 0.09 * k * Math.sin(T * 4.6), 0] }; },
    },
    // säger något: handen öppen framför magen, och den slår takten till orden
    prat: {
      langd: [2, 3.4], armar: 1, var: ['star', 'sitter'],
      arm(o1, i, T, s) { const F = o1.F; const b = takten(o1, T); return { p: V(s * F.w * (0.62 + 0.16 * b), F.torso * 0.36 + 7 * b, F.depth + 24 + 5 * b), y: V(-s * (0.35 - 0.5 * b), 0.3 + 0.2 * b, 1), z: V(s * 0.75, -0.55, 0.2), pole: V(s * 0.8, -1, -0.2) }; },
      kropp: (T, s, L, o1) => { const b = takten(o1, T); const k = mjuk(T * 2) * mjuk((L - T) * 2); return { lut: 0.03 * k, vrid: s * 0.03 * b * k, ax: 0.8 * b * k, huvud: [(0.08 * b - 0.03) * k, 0, s * 0.04 * k] }; },
    },
    // nickar åt det som sägs
    nick: {
      langd: [0.95, 1.3], armar: 0, var: ['star', 'sitter', 'gar'],
      kropp: (T) => ({ huvud: [0.15 * puls(T, 0.05, 0.42) + 0.1 * puls(T, 0.5, 0.38), 0, 0] }),
    },
  };
  // orden: två takter som inte går jämnt upp, 0 till 1
  const takten = (o1, T) => mjuk(0.5 + 0.34 * Math.sin(T * 6.1 + o1.fas) + 0.26 * Math.sin(T * 9.7 + o1.fas * 2));

  // Så länge tar det upp, ner och ner när det avbryts (längre väg: längre tid).
  const LANGT = (S) => S.armar === 2 || S.ansikte; const IN = (S) => (LANGT(S) ? 0.62 : 0.48); const UT = (S) => (LANGT(S) ? 0.66 : 0.54); const BORT = (S) => (LANGT(S) ? 0.6 : 0.44);
  const vilar = (o1, i) => o1.P.a[i].t === 'vila';
  // går det att börja med det nu?
  function gar(o1, namn, i) {
    const S = SAKER[namn]; if (!o1.lag || o1.lagT < 0.35 || !S.var.includes(o1.lag)) return false;
    if (S.armar === 2) return vilar(o1, 0) && vilar(o1, 1) && (o1.lag !== 'star' || o1.hander === 'fria');
    return !S.armar || vilar(o1, i);
  }
  function borja(o1, namn, till = null) {
    const S = SAKER[namn]; let i = slump() < 0.5 ? 0 : 1;
    // (händerna i sidan eller i kors: den som ligger överst; mot den hen pratar med)
    if (S.armar === 1 && o1.hander === 'kors') i = 1;
    if (till) { const d = Math.sin(Math.atan2(till.P.h.x - o1.P.h.x, till.P.h.z - o1.P.h.z) - o1.vr); i = d > 0 ? 1 : 0; }
    if (o1.sma || !gar(o1, namn, i)) return false;
    o1.sma = { namn, i, at: nu(), langd: slump(...S.langd), w: 0, ner: null, till }; o1.smaF = [namn, (o1.smaF || [])[0]];
    return true;
  }
  // nästa: det som inte görs av någon annan, och inte är något av de två senaste. Trött: torkar sig oftare, svingar inte.
  function valj(o1) {
    const V1 = VANOR[o1.k]; const tr = Math.max(o1.flas, o1.slut) > 0.35; const l = [];
    for (const [namn, v] of Object.entries(V1)) {
      if ((o1.smaF || []).includes(namn) || folk.some((x) => x !== o1 && x.sma && x.sma.namn === namn)) continue;
      if (namn === 'haka' && o1.hander !== 'kors') continue; if (tr && PIGG.has(namn)) continue;
      if (namn === 'prat' && !lyssnare(o1)) continue; if (!gar(o1, namn, o1.hander === 'kors' ? 1 : 0)) continue;
      l.push([namn, v * (tr ? SAKER[namn].trott || 0.7 : 1) * (namn === 'haka' ? 3 : 1)]);
    }
    let r = slump(0, l.reduce((s, x) => s + x[1], 0)); for (const [namn, v] of l) { r -= v; if (r <= 0) return namn; }
    return l.length ? l[0][0] : null;
  }
  // den hen kan säga något till: den hen tittar på, som inte lyfter eller själv pratar
  const lyssnare = (o1) => { const x = o1.valV; return x && x.P && x !== o1 && x.lag && !(x.sma && x.sma.namn === 'prat') && x.slut < 0.4 ? x : null; };

  // Det hen ska göra så fort händerna är lediga (om: väntar så många sekunder först, som mest fyra till)
  const vill = (o1, namn, om = 0) => { o1.smaV = { namn, fran: nu() + om }; };
  function av(o1) { if (o1.sma && o1.sma.ner == null) o1.sma.ner = nu(); }

  // En bild fram, efter att o1.P är räknad. o1.lag: vad hen gör ('star', 'gar', 'sitter', annars null), o1.hander: 'fria',
  // 'sidan' eller 'kors'.
  function steg(o1, dt) {
    const t = nu(); const m = o1.sma;
    if (m) {
      const S = SAKER[m.namn]; const T = t - m.at;
      const ledig = S.armar === 2 ? vilar(o1, 0) && vilar(o1, 1) : !S.armar || vilar(o1, m.i);
      if (m.ner == null && (!ledig || !o1.lag || !S.var.includes(o1.lag) || (o1.klickt && o1.klickt.at != null) || (S.armar === 2 && o1.lag === 'star' && o1.hander !== 'fria'))) m.ner = t;
      m.w = mj(T / IN(S)) * (1 - mj((T - m.langd + UT(S)) / UT(S))) * (m.ner == null ? 1 : 1 - mj((t - m.ner) / BORT(S)));
      if (m.namn === 'prat' && m.till && !m.svar && T > 0.7) { m.svar = true; vill(m.till, 'nick', slump(0.2, 0.9)); if (slump() < 0.5) m.till.smaT = t + slump(1.4, 2.4); }
      if (T > m.langd || (m.ner != null && t - m.ner > BORT(S))) { o1.sma = null; o1.smaT = t + slump(1.8, o1.lag === 'gar' ? 9 : 5); }
      return;
    }
    const v = o1.smaV;
    if (v && t > v.fran) { if (borja(o1, v.namn)) { o1.smaV = null; return; } if (t > v.fran + 4) o1.smaV = null; }
    if (o1.smaT == null) o1.smaT = t + slump(0.5, 5);
    if (!o1.lag || o1.klickt || t < o1.smaT) return;
    // (på väg någonstans: bara ibland)
    if (o1.lag === 'gar' && slump() < 0.6) { o1.smaT = t + slump(1.5, 4); return; }
    const namn = valj(o1); if (!namn || !borja(o1, namn, namn === 'prat' ? lyssnare(o1) : null)) o1.smaT = t + 0.5;
  }

  // Det bålen och huvudet gör till: { q (bålen), h (huvudet), ax, axz (axlarna), hoft, ta (rum-gym-sma-mer.js) } eller null
  function kropp(o1) {
    const m = o1.sma; if (!m || m.w < 0.002) return null; const S = SAKER[m.namn]; if (!S.kropp) return null;
    const k = S.kropp(nu() - m.at, sp(m.i), m.langd, o1); const h = k.huvud || [0, 0, 0]; const w = m.w;
    return { q: E((k.lut || 0) * w, (k.vrid || 0) * w, (k.sida || 0) * w), h: E(h[0] * w, h[1] * w, h[2] * w, 'YXZ'), ax: (k.ax || 0) * w, axz: (k.axz || 0) * w, hoft: k.hoft ? V(...k.hoft).multiplyScalar(w) : null, ta: (k.ta || 0) * w };
  }

  // Armarna att rita: a är ställningens, och g.torso och huvudet står redan rätt. En hand går runt kroppen, aldrig genom.
  const qm = new THREE.Quaternion(); const qi = new THREE.Quaternion();
  function armar(o1, a) {
    const m = o1.sma; if (!m || m.w < 0.002) return a; const S = SAKER[m.namn]; if (!S.armar) return a;
    const T = nu() - m.at; const g = o1.g.torso; qm.copy(g.quaternion); qi.copy(qm).invert(); const F = o1.F; const ny = [...a];
    for (const i of S.armar === 2 ? [0, 1] : [m.i]) {
      const s = sp(i); const b = a[i]; const L = S.andra && i !== m.i ? S.andra(o1, i, T, s, m.langd) : S.arm(o1, i, T, s, m.langd);
      // (den andra armen är en aning efter)
      const w = i === m.i ? m.w : mjuk(m.w ** 1.25);
      // (t: en annan hand, som djävulshornen. Den byts halvvägs, och handleden är kvar)
      const form = L.t && w > 0.5 && o1.arm[i].H[L.t] ? L.t : b.t; const led = form === b.t ? b.led : o1.arm[i].H[form].userData.wrist;
      // (handleden flyttas, inte handen: släpper hen taget mitt i hoppar den annars)
      const p0 = b.led.clone().applyQuaternion(b.q).add(b.p).sub(g.position).applyQuaternion(qi); const l = p0.distanceTo(L.p);
      // (runt kroppens mitt, i en båge utåt: rakt fram är 0, rakt ut åt sidan π/2)
      const v = lerp(Math.atan2(s * p0.x, p0.z), Math.atan2(s * L.p.x, L.p.z), w); const rad = lerp(Math.hypot(p0.x, p0.z), Math.hypot(L.p.x, L.p.z), w) + Math.min(9, l * 0.1) * 4 * w * (1 - w);
      const p = V(s * rad * Math.sin(v), lerp(p0.y, L.p.y, w), rad * Math.cos(v));
      const r = F.arm * 0.9; const f = Math.hypot(p.x / (F.w + r), p.z / (F.depth + r));
      if (f < 1 && f > 0.01 && p.y < F.torso) { const k = mjuk(w * 5) * mjuk((F.torso - p.y) / 12); p.x *= 1 + (1 / f - 1) * k; p.z *= 1 + (1 / f - 1) * k; }
      // (upp mot ansiktet vänds handen ett halvt varv: via rakt fram, annars kan den vända åt fel håll)
      const k = mjuk(w); const till = qm.clone().multiply(handQ(L.y, L.z)); const via = S.via && qm.clone().multiply(handQ(V(-s * 0.35, 0, 1), V(s * 0.7, 0.7, 0)));
      const q = via ? b.q.clone().slerp(via, k).slerp(via.clone().slerp(till, k), k) : b.q.clone().slerp(till, k);
      ny[i] = { ...b, t: form, led, l: lerp(b.l, L.l || Math.max(b.l, 0.9), w), p: p.applyQuaternion(qm).add(g.position).sub(led.clone().applyQuaternion(q)), q, pole: b.pole.clone().lerp(L.pole.normalize().applyQuaternion(qm), w).normalize() };
    }
    return ny;
  }

  // Så långt huvudet kan vridas: med handen i ansiktet tittar man nästan rakt fram, annars hamnar handen bakom axeln.
  const vrids = (o1) => (o1.sma && o1.sma.ner == null && SAKER[o1.sma.namn].ansikte ? 0.4 : 1.05);

  return { steg, vill, av, kropp, armar, vrids, SAKER, VANOR, PIGG, borja, pa, mot };
}
