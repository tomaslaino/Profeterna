// Spännrörelserna när man väljer någon i gymmet (rum-gym-klick.js): hen visar upp sig för en, två eller tre poser i taget
// och nya varje gång, som om det fanns hur mycket muskler som helst att visa. Poserna framför spegeln (rum-gym-poser.js)
// är med, och så de som bara görs för publik.
//
// Allt ligger ovanpå det hen gör, som småsakerna: hens liv går vidare under det, och o1.P rörs aldrig. Hela uppvisningen
// räknas ur hur länge den har pågått, så att den också går att visa som en stillbild.
//
//   visar(G) → { rad(o1), ny(o1, h, w0), byt(h, T), laget(o1, h, T), over(o1, h, T, w), brosten(o1, k), blicken(o1, h, T), minen(o1, h, T) }
//     h: klicket (o1.klickt). h.prog: [{ namn, i, fran, upp (vägen dit), tid }], h.ner: när armarna börjar gå ner, h.en: bara den armen (den
//     andra håller i något)
//
// En pose är som i rum-gym-poser.js: arm(p, F, u) → armarna. u: { i: armen som visas upp, k: hur hårt hen tar i, d: darret,
// s: sekunder sedan hen kom upp }.
//   lang: så många sekunder längre än de andra; titt(s, tid) → åt armen (1), ner på bröstet (−1) eller på en (0)
//   svall(u, i): hur mycket muskeln i den armen sväller; brost(u) → de två bröstmusklerna, 0–1

import { darr, mj } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const puls = (T, vid, lang) => Math.sin(Math.PI * kl((T - vid) / lang)) ** 2;

export const NER = 0.85; // armarna ner, i sekunder
// Var och ens sätt: hur många poser, hur länge de hålls, hur hårt hen tar i, och minen. DL gör det grundligt, DT hinner med
// flest och är nöjd med allihop, och DJ ser sig om först.
const SATT = {
  dl: { antal: 2, tid: [1.25, 1.6], kraft: 1, min: ['bit', 'kamp'], sist: 'pust' },
  dt: { antal: 3, tid: [0.75, 1.05], kraft: 0.96, min: ['skratt', 'skratt', 'bit'], sist: 'skratt' },
  dj: { antal: 2, tid: [1, 1.35], kraft: 0.85, min: ['bas', 'bit'], sist: 'bas' },
};
// pekfingret ut och resten knutna
const PEK = { f: [0, 1, 1, 1], sp: [0, 0, 0, 0], tu: [-0.62, 0.5, -0.72], tb: 0.55 };

export function visar(G) {
  const { THREE, V, E, v, ur, varld, armarna, hoften, sp, nu, huvudet, MOT_EN, PO } = G; const { arm, upp } = PO;
  const I = new THREE.Quaternion(); const slump = (a, b) => a + (b - a) * Math.random();

  // ---------- poserna som bara görs för publik ----------

  const NYA = {
    // höger, vänster, höger: en i taget, och kroppen med
    vaxlar: {
      tid: 0.7, lang: 0.75, titt: (s) => (s > 0.1 ? 1 : 0), sida: (u) => (vagen(u) > 0 ? 1 : 0),
      arm(p, F, u) { const x = vagen(u); p.ax += 2 + 1.5 * u.k; p.lut -= 0.04 * u.k; p.sida -= 0.09 * x * u.k; p.vrid += 0.13 * x * u.k; p.hx -= 3.5 * x * u.k; return [0, 1].map((i) => { const s = sp(i); const k = u.k * hans(u, i); return arm(p, F, i, V(s, -0.28 + 0.58 * k + 0.012 * u.d, 0.18), V(s * (0.62 - 0.7 * k), 1, 0.2 - 0.06 * k), V(0, 0.1, s)); }); },
      svall: (u, i) => hans(u, i),
    },
    // nävarna i midjan, och bröstmusklerna hoppar var för sig, fortare och fortare
    brost: {
      tid: 0.65, lang: 0.6, titt: (s, tid) => (s < tid * 0.62 ? -1 : 0),
      arm(p, F, u) { p.ax += 2 * u.k; p.lut -= 0.05 * u.k; return [0, 1].map((i) => { const s = sp(i); return { p: ur(p, s * (F.w + 6), 14, F.depth * 0.42), y: V(s * 0.25, 0.2, 1), pole: V(s, 0.1, -0.1) }; }); },
      brost: (u) => { const x = Math.sin(u.s * 9 + u.s * u.s * 2.2); const a = mjuk(u.s * 4); return [a * mjuk(0.5 + 1.1 * x), a * mjuk(0.5 - 1.1 * x)]; }, svall: () => 0.3,
    },
    // från sidan: den ena armen i vinkel framför magen, den andra om handleden, och bröstet ut
    sida: {
      tid: 0.8,
      arm(p, F, u) {
        const s = sp(u.i); const k = u.k; p.vrid -= s * (0.42 + 0.16 * k); p.lut -= 0.05 + 0.04 * k; p.ax += 2.5 * k; p.hoft[0] -= 2 * k; const a = [];
        const ud = V(s * 0.42, -0.86, 0.1 - 0.12 * k); const fd = V(-s * (0.5 + 0.12 * k), 0.16 + 0.1 * k + 0.012 * u.d, 0.86); a[u.i] = arm(p, F, u.i, ud, fd, V(0, 1, 0.1));
        const Q = E(p.lut || 0, p.vrid || 0, p.sida || 0); const al = (F.al || 1) * 0.985; const W = V(s * F.w * 0.88, F.torso - 10 + p.ax, 0).addScaledVector(ud, F.a * al).addScaledVector(fd, F.b * al * 0.86);
        const y = V(s * 0.72, -0.12, 0.62).normalize(); W.add(V(0, F.arm * 1.55, 0)).addScaledVector(y, -F.arm * 1.3);
        a[1 - u.i] = { hand: 'vila', p: ur(p, W.x, W.y, W.z), y: y.applyQuaternion(Q), z: V(0, 1, 0.12).applyQuaternion(Q), pole: V(-s, -0.6, 0.1).applyQuaternion(Q) }; return a;
      },
      brost: (u) => { const x = u.k * (0.75 + 0.25 * Math.sin(u.s * 7)); return u.i ? [0.4 * x, x] : [x, 0.4 * x]; },
    },
    // vevar i gång den, ett och ett halvt varv, och så smäller den upp
    vev: {
      tid: 0.55, lang: 0.75, titt: (s) => (s > 0.75 ? 1 : 0),
      arm(p, F, u) {
        const s = sp(u.i); const m = mjuk((u.s - 0.7) / 0.3); const k = u.k * m; const varv = -0.5 + 9.4 * mjuk(u.s / 1.1) ** 1.1; const n = 1 - m;
        p.ax += 1.5 + 2 * k; p.sida -= s * (0.05 * k - 0.06 * n * Math.sin(varv)); p.lut += 0.05 * n * Math.cos(varv) - 0.03 * k; p.vrid += s * (0.1 * k - 0.08 * n * Math.cos(varv));
        const a = [0, 1].map((i) => hoften(p, F, i)); const ut = V(s * 0.62, Math.sin(varv) * 0.78, Math.cos(varv) * 0.78); const h = V(s, 0.08 + 0.24 * k, 0.12); const f = V(s * (0.34 - 0.2 * k) + 0.02 * u.d, 1, 0.14);
        a[u.i] = arm(p, F, u.i, ut.clone().lerp(h, m), ut.clone().add(V(0, 0.12, 0)).lerp(f, m), V(0, 0.1, s)); return a;
      },
      svall: (u, i) => (i === u.i ? mjuk((u.s - 0.78) / 0.16) * (1 + 0.35 * Math.exp(-5 * Math.max(0, u.s - 0.9)) * Math.cos(19 * Math.max(0, u.s - 0.9))) : 0),
    },
    // titta här: pekar på den med andra handen
    pekar: {
      tid: 0.85, titt: (s, tid) => (s < tid * 0.4 ? 1 : 0),
      arm(p, F, u) {
        const s = sp(u.i); p.ax += 1.5 * u.k; p.vrid -= s * 0.2; const ud = V(s * 0.66, 0.06 + 0.14 * u.k, 0.7); const a = []; a[u.i] = arm(p, F, u.i, ud, V(s * (0.36 - 0.16 * u.k), 1, 0.12), V(-s * 0.7, 0.1, 0.7));
        const Q = E(p.lut || 0, p.vrid || 0, p.sida || 0); const y = V(s * 0.86, 0.3, 0.2).normalize(); const B = V(s * F.w * 0.88, F.torso - 10 + p.ax, 0).addScaledVector(ud.normalize(), F.a * (F.al || 1) * 0.5);
        B.add(V(0, -F.arm * 0.5, F.arm * 1.5)).addScaledVector(y, -F.arm * (4.5 + 0.9 * Math.max(0, Math.sin(u.s * 9))));
        a[1 - u.i] = { hand: 'tecken', p: ur(p, B.x, B.y, B.z), y: y.applyQuaternion(Q), z: V(-s * 0.2, 0.25, 1).applyQuaternion(Q), pole: V(-s * 0.7, -1, 0.5) }; return a;
      },
      svall: (u, i) => (i === u.i ? 1 : 0),
    },
    // slut: armen halvvägs upp, den darrar, och så orkar den inte mer
    orkar: {
      tid: 0.8, lang: 0.5, titt: (s) => (s > 0.2 && s < 1.1 ? 1 : 0),
      arm(p, F, u) { const s = sp(u.i); const n = mjuk((u.s - 0.95) / 0.5); const k = u.k * (1 - n); const d = 0.045 * u.d * (1 - n); p.ax += 1.5 * k - 3 * n; p.lut += 0.05 + 0.08 * n; p.sida -= s * 0.05 * k; const a = [0, 1].map((i) => hoften(p, F, i)); a[u.i] = arm(p, F, u.i, V(s * (1 - 0.45 * n), -0.12 + 0.14 * k + d - 0.75 * n, 0.2), V(s * (0.5 - 0.3 * k) + d, 1 - 0.75 * n, 0.25 + 0.4 * n), V(0, 0.1, s)); return a; },
      svall: (u, i) => (i === u.i ? 0.45 * (1 - mjuk((u.s - 0.9) / 0.3)) : 0),
    },
    // sitter eller ligger på mattan: samma försök med ena armen, åt taket. På rygg överarmen rakt upp, och så dimper den ner
    // dit den låg, på magen eller bredvid; på mage armbågen i golvet och underarmen upp.
    nere: {
      tid: 0.9, lang: 0.5,
      arm(p, F, u) {
        const s = sp(u.i); const a = NYA.orkar.arm(p, F, u); const w = mjuk((Math.abs(u.fram) - 0.6) / 0.3); if (!w) return a;
        const n = mjuk((u.s - 1) / 0.45); const d = 0.05 * u.d * (1 - n); const [ud, fd] = u.fram > 0 ? (u.inat ? [V(s * (0.5 + 0.4 * n), -0.1 - 0.2 * n, 1 - 0.65 * n), V(s * (0.15 - 0.85 * n) + d, 0.8 - 1.3 * n, 0.25 + 0.2 * u.k + d)] : [V(s * (0.5 + 0.4 * n), -0.1, 1 - 0.7 * n), V(s * (0.15 + 0.5 * n) + d, 0.8 - 0.3 * n, 0.25 + 0.2 * u.k + d - 0.7 * n)]) : [V(s, 0.25, 0), V(s * (-0.1 + 0.3 * n) + d, 0.2 - 1.1 * n + d, -1 + 0.9 * n)];
        const b = arm(p, F, u.i, ud, fd, u.fram > 0 ? V(0, 0.1, s) : V(s, 0, 0)); const c = a[u.i]; for (const n1 of ['p', 'y', 'z', 'pole']) b[n1] = c[n1].clone().lerp(b[n1], w); a[u.i] = b; return a;
      },
      svall: (u, i) => NYA.orkar.svall(u, i),
    },
  };
  // vilken arm det är just nu: −1 (den vänstra) till 1
  function vagen(u) { return Math.max(-1, Math.min(1, 1.7 * Math.sin(u.s * 4.5 + 0.5) * sp(u.i))); }
  function hans(u, i) { return mjuk(0.5 + 0.5 * vagen(u) * sp(i)); }
  // (och de här fyra framför spegeln)
  const { vaxlar, brost, sida, vev } = NYA; PO.lana({ vaxlar, brost, sida, vev });
  // spegelns poser tittar på armen lika länge här
  const TITT = { arm: (s, tid) => (s > 0.15 && s < tid * 0.6 ? 1 : 0), puss: (s) => (s > 0.35 && s < 1.05 ? 1.2 : 0) };
  const POSE = Object.fromEntries([...Object.entries(PO.POSE), ...Object.entries(NYA)].map(([n, A]) => [n, { lang: n === 'puss' ? 0.4 : 0, ...A, titt: typeof A.titt === 'string' ? TITT[A.titt] : A.titt || null }]));
  const ALLA = Object.keys(POSE).filter((n) => n !== 'orkar' && n !== 'nere');

  // ---------- raden ----------

  // Nästa poser i hens lek, blandad om när den är slut: den första gången börjar den med båda armarna upp.
  function nasta(o1) {
    if (!o1.lek || !o1.lek.length) {
      const l = ALLA.map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (l[0] === o1.lekS) l.push(l.shift());
      if (!o1.lek) { l.splice(l.indexOf('dubbel'), 1); l.unshift('dubbel'); } o1.lek = l;
    }
    return (o1.lekS = o1.lek.shift());
  }
  // Raden för ett klick. en: bara den armen är ledig. forra: posen hen redan står i.
  function rad(o1, h, forra = null) {
    const Z = SATT[o1.k]; const slut = o1.slut > 0.42; const namn = h.en != null ? [G.nere(o1) ? 'nere' : slut ? 'orkar' : 'en'] : slut ? ['orkar'] : Array.from({ length: Z.antal }, () => nasta(o1));
    h.fram = forra ? h.fram : G.nere(o1) ? fram(o1) : 0; if (h.en != null && !forra) h.inat = Math.abs(w1.copy(o1.P.a[h.en].p).sub(o1.P.h).applyQuaternion(o1.P.q.clone().invert()).x) < o1.F.w * 0.8; h.prog = forra ? [forra] : []; let T = 0; let i = Math.random() < 0.5 ? 0 : 1; h.ner = 1e9;
    for (const n of namn) {
      i = 1 - i; const S = { namn: n, i: h.en != null ? h.en : i, fran: T, upp: POSE[n].tid * 1.1, tid: slump(...Z.tid) + POSE[n].lang, min: Z.min[Math.floor(slump(0, Z.min.length))], fas: slump(0, 9), takt: slump(5, 6.4) }; h.prog.push(S);
      // (ju längre händerna ska, desto längre tid tar det)
      const m = h.prog.length - 1; if (m) { const [a, b] = [m - 1, m].map((x) => pose(o1, h, x, T).a.map((y) => handled(y, V(0, 0, 0)))); S.upp = Math.min(1.15, Math.max(S.upp, 0.42 + 0.0052 * Math.max(...a.map((y, j) => y.distanceTo(b[j]))))); }
      T += S.upp + S.tid;
    }
    h.ner = T; h.langd = T + NER;
  }
  // den pose hen står i T in, att gå vidare från. → null mitt emellan två
  function byt(h, T) {
    const n = vilken(h, T); const S = h.prog[n]; if (T - S.fran < S.upp) return null;
    return { ...S, fran: S.fran - T, slappt: slappt(h, n, T) };
  }
  const handled = (a, ut) => ut.copy(a.led).applyQuaternion(a.q).add(a.p);
  const vilken = (h, T) => { let n = 0; while (n + 1 < h.prog.length && T >= h.prog[n + 1].fran) n++; return n; };
  const slappt = (h, n, T) => Math.max(h.prog[n].slappt || 0, mjuk((T - (n + 1 < h.prog.length ? h.prog[n + 1].fran : h.ner)) / 0.35));
  // hur mycket av det som syns, 0–1
  const styrka = (h, T) => { const S = h.prog.find((x) => x.fran >= 0) || h.prog[0]; return (h.w0 + (1 - h.w0) * mj(T / S.upp)) * (1 - mj((T - h.ner) / NER)); };

  // ---------- läget ----------

  const ax = V(0, 0, 0);
  // hur mycket bröstet är vänt uppåt: 1 på rygg och −1 på mage. (h.fram: när hen började; vänder hen på sig tas armen ner)
  const fram = (o1) => ax.set(0, 0, 1).applyQuaternion(o1.P.q).y;
  function ta(o1, h, n, T) {
    const S = h.prog[n]; const A = POSE[S.namn]; const Z = SATT[o1.k]; const s = Math.max(0, T - S.fran - S.upp * 0.8);
    const k = Z.kraft * (0.15 + 0.85 * mjuk(s / 0.3)) * (0.9 + 0.12 * Math.sin(s * S.takt) * mjuk(s - 0.3)) * (1 - 0.65 * slappt(h, n, T));
    return { S, A, u: { namn: S.namn, i: S.i, k, s, fram: h.fram || 0, inat: h.inat, d: darr(nu(), S.fas) * mjuk((s - 0.3) * 1.3) * (1 - slappt(h, n, T)) } };
  }
  // En pose i bålens axlar: { q, ax, hx, hy (kroppen), a (armarna), sv (musklerna), br (bröstmusklerna) }
  const PLATS = { x: 0, z: 0, vr: 0, y: 0 };
  function pose(o1, h, n, T) {
    const { A, u } = ta(o1, h, n, T); const F = o1.F; const p = { hoft: [0, 0], hx: 0, lut: 0, vrid: 0, sida: 0, ax: 0, huvud: [0, 0, 0], fot: [[0, 0], [0, 0]] };
    p.armar = A.arm(p, F, u); const P = varld(p, PLATS, F); const q = E(p.lut, p.vrid, p.sida); const qi = q.clone().invert(); const c = V(p.hx, p.hoft[0] + 3, p.hoft[1]);
    for (const a of P.a) { a.p.sub(c).applyQuaternion(qi); a.q.premultiply(qi); a.pole.applyQuaternion(qi); }
    return { q, ax: p.ax, hx: p.hx, hy: p.hoft[0], a: P.a, sv: [0, 1].map((i) => (A.svall ? A.svall(u, i) : 1) * (0.3 + 0.7 * u.k)), br: A.brost ? A.brost(u) : [0.3 * u.k, 0.3 * u.k] };
  }
  // (på vägen pekar armbågarna utåt, neråt och bakåt: annars kan de slå över när den ena posen har dem uppåt och den andra neråt)
  const utat = V(0, 0, 0);
  const armbagar = (P, s, q, bak = -0.55) => { const k = 5 * s * (1 - s); if (k > 0.001) P.a.forEach((a, i) => { utat.set(sp(i), -0.45, bak); if (q) utat.applyQuaternion(q); a.pole.addScaledVector(utat, k).normalize(); }); };
  const RAK = { h: V(0, 0, 0), q: I };
  function laget(o1, h, T) {
    const n = vilken(h, T); const L = pose(o1, h, n, T); if (!n) return L;
    const x = (T - h.prog[n].fran) / h.prog[n].upp; if (x >= 1) return L; const e = mj(x);
    const F0 = pose(o1, h, n - 1, T); const P = { ...RAK }; armarna({ ...RAK, a: F0.a }, { ...RAK, a: L.a }, P, mj(x / 0.93), mj((x - 0.07) / 0.93)); armbagar(P, e);
    const l = (a, b) => lerp(a, b, e); return { q: F0.q.slerp(L.q, e), ax: l(F0.ax, L.ax), hx: l(F0.hx, L.hx), hy: l(F0.hy, L.hy), a: P.a, sv: L.sv.map((x, i) => l(F0.sv[i], x)), br: L.br.map((x, i) => l(F0.br[i], x)) };
  }

  // Händerna går runt huvudet, i en båge framför ansiktet, aldrig genom det (runt i rum-gym-poser.js, men för handleden: den
  // står stilla när handen knyts)
  const w1 = V(0, 0, 0); const led = V(0, 0, 0);
  function runtom(o1, P, en, w) {
    const R = o1.F.head; const ned = G.nere(o1); // (på golvet hänger eller vilar huvudet åt något håll)
    const c = (ned ? o1.g.hc.position.clone().applyQuaternion(P.hu).add(o1.g.hg.position) : V(0, o1.F.torso + o1.F.neck + 50, 0)).applyQuaternion(P.q).add(P.h); const q = ned ? P.q.clone().multiply(P.hu) : P.q; const inv = q.clone().invert();
    for (const a of en == null ? P.a : [P.a[en]]) {
      led.copy(a.led).applyQuaternion(a.q); w1.copy(a.p).add(led).sub(c).applyQuaternion(inv); const r = (w1.x / (1.2 * (R.rx + 9))) ** 2 + (w1.y / (1.2 * (R.ry + 9))) ** 2; if (r >= 1) continue;
      const m = (R.rz + 12) * 1.25 * (1 - r) ** 0.8 * (1 - (r ** 6)); const d = w1.z - m; w1.z = lerp(w1.z, m + 0.5 * (d + Math.sqrt(d * d + 260 * (1 - r))), w * mjuk((1 - r) / 0.2)); /* (mjukt i kanten, också för en hand som är längre bak) */ a.p.copy(w1.applyQuaternion(q).add(c)).sub(led);
    }
  }

  // Handen som pekar byggs första gången den behövs
  function finger(o1, i) {
    const x = o1.arm[i]; if (!x.H.tecken) { x.H.tecken = v.fingerHand(o1.F.arm, o1.g.hud, o1.g.fig, sp(i)); x.H.tecken.traverse((k) => { if (k.isMesh) k.castShadow = k.receiveShadow = true; }); x.H.tecken.scale.setScalar(1.12); }
    v.fingrar(x.H.tecken, PEK);
  }

  // Ställningen att rita: o1.P med uppvisningen över sig. Kroppen vrids en bit mot en, och händerna går runt huvudet.
  function over(o1, h, T, w) {
    const P = o1.P; const L = laget(o1, h, T); const F = o1.F; const en = h.en;
    ax.set(0, 0, 1).applyQuaternion(P.q); const vr = Math.atan2(ax.x, ax.z); const mot = Math.atan2(MOT_EN.x - P.h.x, MOT_EN.z - P.h.z) - vr; const m = Math.atan2(Math.sin(mot), Math.cos(mot)); const vrid = 0.8 * kl(m, -0.55, 0.55) * (1 - mjuk((Math.abs(m) - 1.5) / 1.3)); // (inte med ryggen mot en: då finns det inget håll att vrida sig åt)
    const ut = { ...P, bx: [...P.bx] }; o1.svall = L.sv.map((x, i) => (en == null || en === i ? x * w : 0)); o1.brost = L.br.map((x) => x * w);
    if (en == null) {
      // (sitter hen är höften kvar där den är)
      const star = mjuk((P.h.y - Math.min(P.f[0].p.y, P.f[1].p.y)) / (o1.hoft * 0.4) - 1); const Y = E(0, vr + vrid, 0); const M = Y.clone().multiply(L.q);
      ut.q = P.q.clone().slerp(M, w * 0.94); ut.qb = P.qb.clone().slerp(M, w * 0.28); ut.bx[2] = lerp(P.bx[2], 0.4 * P.bx[2] + L.ax, w);
      ut.h = P.h.clone().add(V(L.hx * w * star, L.hy * w * star, 0).applyQuaternion(E(0, vr, 0)));
      o1.rakt = ut.q.clone().invert().multiply(P.q); // (huvudet är kvar där det var, och tittar dit det tittade)
    }
    const c = ut.h.clone(); c.y += 3; const M = { h: ut.h, q: ut.q, a: L.a.map((a, i) => (en != null && en !== i ? P.a[i] : { ...a, p: a.p.clone().applyQuaternion(ut.q).add(c), q: ut.q.clone().multiply(a.q), pole: a.pole.clone().applyQuaternion(ut.q) })) };
    armarna(P, M, ut, w, w ** 1.2); armbagar(ut, w, ut.q, h.prog[0].namn === 'nere' ? -0.12 : -0.55); /* (den som sitter på mattan stöder sig på en hand bakom ryggen) */ if (en != null) ut.a[1 - en] = P.a[1 - en];
    runtom(o1, ut, en, mjuk(w * 3)); // (lite i taget: en hand som redan är vid huvudet, som på mattan, hoppar annars)
    for (const [i, a] of ut.a.entries()) if (a.t === 'tecken') finger(o1, i);
    return ut;
  }

  // Bröstmusklerna: tröjan buktar ut på var sida om trycket (k: hur mycket). Lappen följer tröjans form (prof i rum-3d.js),
  // ligger strax under den i kanten, och buktar som mest i mitten.
  const FORM = [[0.4, 0.89], [0.45, 0.9], [0.75, 0.97], [0.86, 1], [0.96, 0.92]];
  const radie = (h) => { let i = 0; while (i < FORM.length - 2 && h > FORM[i + 1][0]) i++; const [a, b] = [FORM[i], FORM[i + 1]]; return lerp(a[1], b[1], kl((h - a[0]) / (b[0] - a[0]))); };
  function lapp(F, s) {
    const NX = 26; const NY = 20; const bas = []; const ut = []; const ix = [];
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) {
      const a = (x / NX) * 2 - 1; const b = (y / NY) * 2 - 1; const th = s * (0.68 + 0.5 * a); const h = 0.69 + 0.2 * b; const r = Math.min(1, Math.hypot(a, b));
      // (tyngst nertill, som en riktig)
      const g = (0.5 + 0.5 * Math.cos(Math.PI * r)) * (1 - 0.22 * b); const p = (d) => [Math.sin(th) * (radie(h) * F.w + d), h * F.torso, Math.cos(th) * (radie(h) * F.w + d)];
      bas.push(...p(-1.6)); ut.push(...p(-1.6 + 11 * g));
    }
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const q = y * (NX + 1) + x; const n = q + NX + 1; ix.push(...(s > 0 ? [q, q + 1, n, q + 1, n + 1, n] : [q, n, q + 1, q + 1, n, n + 1])); }
    const geo = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const g = geo(bas); const g1 = geo(ut); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((bas.length / 3) * 2), 2)); g.morphAttributes.position = [g1.attributes.position]; g.morphAttributes.normal = [g1.attributes.normal]; return g;
  }
  function brosten(o1, k) {
    const syns = k && Math.max(...k) > 0.01; if (!o1.kullar && !syns) return; const F = o1.F;
    if (!o1.kullar) o1.kullar = [-1, 1].map((s) => { const m = new THREE.Mesh(lapp(F, s), o1.g.chest.children[0].material); m.scale.z = F.depth / F.w; m.receiveShadow = true; m.frustumCulled = false; o1.g.chest.add(m); return m; });
    o1.kullar.forEach((m, i) => { m.visible = Boolean(syns && k[i] > 0.01); if (m.visible) m.morphTargetInfluences[0] = Math.min(1.15, k[i]); });
  }

  // ---------- blicken och minen ----------

  // På den arm hen visar, ner på bröstet, eller på en. DJ ser sig om först.
  function blicken(o1, h, T) {
    const n = vilken(h, T); const { S, A, u } = ta(o1, h, n, T);
    if (o1.k === 'dj' && T < 0.42 && h.en == null && !h.w0) { const x = G.folk.filter((y) => y !== o1).sort((a, b) => a.P.h.distanceTo(o1.P.h) - b.P.h.distanceTo(o1.P.h))[0]; return huvudet(x); }
    const t = T < h.ner && T - S.fran > S.upp * 0.5 && A.titt ? A.titt(u.s, S.tid) : 0; if (!t) return MOT_EN;
    const i = A.sida ? A.sida(u) : S.i; const d = t < 0 ? V(0, -0.75, 1) : V(sp(i) * Math.sin(0.8 * t), t > 1 ? -0.4 : -0.2, Math.cos(0.8 * t));
    return d.multiplyScalar(90).applyQuaternion(o1.P.q).add(huvudet(o1));
  }
  function minen(o1, h, T) {
    const n = vilken(h, T); const { S, u } = ta(o1, h, n, T);
    if (S.namn === 'orkar' || S.namn === 'nere') return u.s > 0.95 ? 'pust' : u.s > 0.1 ? 'kamp' : 'bas'; if (T > h.ner) return T < h.ner + 0.7 ? SATT[o1.k].sist : 'skratt';
    if (S.namn === 'puss') return u.s > 0.35 && u.s < 1 ? 'bit' : 'skratt'; if (S.namn === 'brost' || S.namn === 'pekar') return 'skratt';
    return T - S.fran > S.upp * 0.9 ? S.min : n ? h.prog[n - 1].min : 'bas';
  }

  return { finger, rad, fram, byt, styrka, over, brosten, blicken, minen, puls, POSE, ALLA, SATT };
}
