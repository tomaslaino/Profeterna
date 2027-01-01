// Det gänget gör på högtidens klockslag (rum-stunder.js säger när, rum-3d.js kör det: stund): nedräkningen och
// tolvslaget på nyårsnatten, äggpickningen på påskafton, små grodorna på midsommarafton, snapsvisan på
// kräftskivan, Kalle klockan tre på julafton – och hur de tar emot den som knackar på dörren (rum-besok.js).
// Koden hämtas bara när något ska hända.
//
// Rörelserna är ett påhitt (AKTER i rum-3d.js) för alla tre, med rollerna a, b och c (roller): en börjar, en svarar
// och en kommer efter, så att de aldrig gör samma sak på samma gång. Händerna går ner med det de håller i och upp
// igen med fingrar, som i danserna (d.egen → armen i figurens axlar: { at, y, z, pole, h: fingrarna, upp 0–1 }, eller
// sak: 1 när det som är i handen följer med).
//
// firande(h) → { AKTER, saker(o, A, H, x) } (h: hjälpredorna i rum-3d.js). saker ställer äggen i händerna.

import * as THREE from 'three';
import { blanda } from './rum-tecken.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

const TUMME_IN = [-0.62, 0.5, -0.72];
const HAND = {
  oppen: { f: [0.06, 0.02, 0.02, 0.06], sp: [-0.13, -0.04, 0.05, 0.16], tu: [0.85, 0.5, -0.1], tb: 0 },
  rak: { f: [0.02, 0.02, 0.02, 0.02], sp: [-0.02, 0, 0, 0.02], tu: [0.3, 0.9, -0.1], tb: 0 },
  nave: { f: [1, 1, 1, 1], sp: [0, 0, 0, 0], tu: [-0.2, 0.62, -0.75], tb: 0.55 },
  pek: { f: [0, 1, 1, 1], sp: [0, 0, 0, 0], tu: TUMME_IN, tb: 0.55 },
  // om ägget: fingrarna bakom det och tummen runt
  agg: { f: [0.34, 0.3, 0.32, 0.38], sp: [-0.1, -0.02, 0.05, 0.12], tu: [0.62, 0.5, -0.75], tb: 0.5 },
};
// så många fingrar som n (0–5), pekfingret först och tummen sist
const RAKNA = (n) => (n >= 5 ? HAND.oppen : n <= 0 ? HAND.nave : {
  f: [0, 1, 2, 3].map((i) => (i < n ? 0.02 : 1)), sp: [-0.12, 0, 0.1, 0.16].map((x, i) => (i < n ? x : 0)), tu: TUMME_IN, tb: 0.55,
});

// Nedräkningen: tio sekunder, jublet, skålen och raketerna i fönstret.
export const NYAR = { tolv: 10, jubel: 14, skal: 14.6, ut: 23, len: 35 };
// Äggpickningen (sekunder in): de lyfter äggen, siktar, knackar, och den ena går sönder.
const AGG = { upp: 0.3, sikta: 2.6, mot: 3.5, smack: 4.35, slut: 9.6, len: 11.6 };
// Små grodorna: slaget, och delarna i slag: hoppet, öronen, svansen, öronen, svansen, kou ack ack.
const GRO = { slag: 0.52, a: 0, oron: 16, kou: 32, slut: 47 };
GRO.len = 1 + GRO.slut * GRO.slag + 1.4;

export function firande(h) {
  const { sm, bump, hash, FI, huvudPa, roller, motPunkt, motMitten, skalArm, fri, upp, handRest, lerpPose, dansPose, dansHand, iFig, shoulder, figs, TV, BORD, SILL, mat, mesh, nytt } = h;
  const AK = h.AKTER;
  const DORR = V(-664, 40, -40);
  const RUTAN = V(-560, 45, 100);
  // (när dörren inte syns står de i fönstret bakom gänget, smal i rum-besok.js)
  const LUCKAN = V(-262, 80, -50);
  const VIDKANT = V(-480, 60, 20);
  const lage = { smal: false };
  const FONSTER = V(-190, 210, -400);

  // en ställning i dansernas form ({ p, y, z, h … }), färdig i figurens axlar
  const st = (o, A, L, lyft = 1) => { const e = dansPose(o, A, L, null); return { at: e.p, y: e.y, z: e.z, pole: e.pole, h: L.h || HAND.oppen, upp: lyft, sak: L.sak }; };
  const mellan = (a, b, k) => {
    if (k <= 0) return a;
    if (k >= 1) return b;
    const e = lerpPose({ p: a.at, y: a.y, z: a.z, pole: a.pole }, { p: b.at, y: b.y, z: b.z, pole: b.pole }, k);
    return { at: e.p, y: e.y, z: e.z, pole: e.pole, h: blanda(a.h, b.h, k), upp: a.upp + (b.upp - a.upp) * k, sak: a.sak && b.sak };
  };
  const POLE = [1, -0.7, -0.3];
  const rol = (x, o) => { const R = roller(x); const i = FI(o); return i === R.a ? 0 : i === R.b ? 1 : 2; };
  // ett påhitt med egna händer (egen) – dansernas väg ner till bordet och upp igen
  const medHander = (egen, rest) => {
    const d = { egen };
    return { dans: d, hand: (o, A, t, l, x) => dansHand(o, A, t, l, x, d), ...rest };
  };
  // blicken från den ena punkten till den andra
  const blick = (P, Q, k) => (k <= 0 ? P : k >= 1 ? Q : P.clone().lerp(Q, k));

  // ---------- nyårsnatten ----------

  // Den som räknar (a) visar siffran med fingrarna på båda händerna. Den andra slår takten med ölen. Den tredje
  // tittar på tv:n och kommer med på fem. Vid noll far armarna upp, en efter en.
  const nyarArm = (o, A, l, x) => {
    const r = rol(x, o);
    const sen = [0, 0.14, 0.3][r];
    const j = l - NYAR.tolv - sen;
    const kvar = 1 - sm(NYAR.jubel - 0.5 + sen, NYAR.jubel + 0.5 + sen, l);
    const jubel = (flaska) => {
      const sk = 0.035 * Math.sin(l * 13 + r * 2 + A.s) * bump(j, 0.3, 0.6, 2.4, 3.4);
      return st(o, A, { p: [0.5 + sk, 0.72 + 0.04 * Math.sin(l * 9 + r), 0.16], y: [0.3, 1, 0], z: [0.1, 0.1, -1], h: r === 1 && !flaska ? HAND.nave : HAND.oppen, pole: [1, -0.5, -0.3], sak: flaska });
    };
    const ju = sm(0, 0.32, j);
    // (studsen i varje sekund, mer ju närmare det är)
    const u = l % 1;
    const stot = Math.exp(-u * 5) * sm(0, 0.06, u) * (0.5 + 0.05 * l);
    if (r === 0) {
      const n = Math.max(0, 10 - Math.floor(l + 0.02));
      // (den hand som har fler fingrar först: fem och resten)
      const mitt = A.s > 0 ? Math.min(5, n) : Math.max(0, n - 5);
      const in0 = sm(0, 0.7, l);
      // (handen som har räknat klart går ner till bordet och kommer upp igen i jublet)
      const ner = A.s > 0 ? 1 : 1 - sm(5.1, 5.8, l) * (1 - sm(9.4, 10, l));
      const visa = st(o, A, { p: [0.34, 0.46 + 0.05 * stot, 0.5], y: [0.06, 1, 0.08], z: [0.12, 0, -1], h: RAKNA(mitt), pole: [1, -0.8, -0.2] });
      const e = mellan(visa, jubel(false), ju);
      e.upp = in0 * Math.max(ner, ju) * kvar;
      return e;
    }
    const flaska = A === skalArm(o) && A.thing;
    const borjar = r === 1 ? 1.2 : 4.6;
    const k = sm(borjar, borjar + 0.9, l) * kvar;
    if (flaska) {
      const sla = st(o, A, { p: [0.3, 0.3 + 0.13 * stot, 0.5], y: [0.1, 1, 0.1], z: [0.8, 0, -0.5], pole: [1, -0.7, -0.3], sak: 1 });
      const e = mellan(sla, jubel(true), ju);
      e.upp = k;
      return e;
    }
    // den fria handen: knuten i takten hos den ena, och bara i jublet hos den andra
    const vila = r === 1 ? k : sm(NYAR.tolv + sen - 0.35, NYAR.tolv + sen, l) * kvar;
    const slag = st(o, A, { p: [0.36, 0.16 + 0.14 * stot, 0.5], y: [-0.1, 1, 0.25], z: [0.7, 0, -0.6], h: HAND.nave, pole: POLE });
    const e = mellan(slag, jubel(false), ju);
    e.upp = vila;
    return e;
  };
  const nyarBas = medHander((o, A, l, x) => (l < NYAR.jubel + 1.2 ? nyarArm(o, A, l, x) : null), {});
  const skalNu = (r, l) => l - NYAR.skal - [0.5, 0, 0.25][r];
  const nyar = {
    ...nyarBas,
    len: NYAR.len, in: 0.6, ut: 1.4,
    hand: (o, A, t, l, x) => {
      if (l < NYAR.jubel + 1.2) return nyarBas.hand(o, A, t, l, x);
      const d = skalNu(rol(x, o), l);
      const k = bump(d, 0, 0.9, 6.2, 7.3);
      const e = k > 0 ? AK.skal.hand(o, A, t, d) : null;
      return e ? lerpPose(handRest(o, A, t), e, k) : null;
    },
    kropp: (o, t, l, x) => {
      const R = roller(x);
      const r = rol(x, o);
      if (l < NYAR.tolv) {
        const u = l % 1;
        const stot = Math.exp(-u * 5) * sm(0, 0.06, u) * sm(0.3, 1.5, l) * (0.4 + 0.06 * l) * [1, 0.9, 0.6][r];
        // (b och c tittar på tv:n först, och sedan på den som räknar)
        const se = r === 0 ? blick(TV, huvudPa(R.b), sm(1.2, 1.7, l)) : blick(TV, huvudPa(R.a), sm(r === 1 ? 2.2 : 4.4, r === 1 ? 2.7 : 4.9, l));
        return { lean: 0.05 - 0.05 * stot, lift: 3.2 * stot, pitch: 0.09 * stot, se, seW: 0.9 };
      }
      const j = l - NYAR.tolv - [0, 0.14, 0.3][r];
      if (l < NYAR.skal) {
        const k = bump(j, 0, 0.35, 3, 4.1);
        return { lean: -0.13 * k, pitch: -0.3 * k, lift: (5 + 2.4 * Math.abs(Math.sin(j * 6.2 + r))) * k, roll: 0.07 * Math.sin(j * 3.1 + r * 2) * k, breath: 0.05 * k, knee: [0.3 * Math.sin(j * 9 + r) * k, -0.3 * Math.sin(j * 9 + r) * k], se: huvudPa((FI(o) + 1) % 3), seW: 0.5 * (1 - k) };
      }
      const d = skalNu(r, l);
      const s = d > 0 && d < 7.5 ? AK.skal.kropp(o, t, d, x) : { lean: 0, pitch: 0 };
      // och sedan raketerna: en i taget vänder de sig mot fönstret, och den sista stannar längst
      const f = [NYAR.ut, NYAR.ut + 2.1, NYAR.ut + 3.6][r];
      const k = bump(l, f, f + 1.1, [30.5, 32, 33.4][r], [31.9, 33.4, 34.9][r]);
      if (k > 0) {
        const m = motPunkt(o, FONSTER, k);
        const oj = bump(l, f + 1.6, f + 1.8, f + 2.3, f + 2.9);
        return { ...m, pitch: (m.pitch || 0) - 0.07 * k - 0.05 * oj, lift: 2 * oj };
      }
      return d > -0.5 && d < 2.6 ? { ...s, se: huvudPa((FI(o) + 1 + (r % 2)) % 3), seW: 0.6 * bump(d, -0.5, 0, 1.8, 2.6) } : s;
    },
    min: (o, l, x) => {
      const r = rol(x, o);
      if (l < NYAR.tolv) {
        const med = l > [0.2, 2, 5][r];
        return med && l % 1 > 0.06 && l % 1 < 0.52 ? { lage: 'sjunger', in: 0.1 } : { lage: 'glad', in: 0.16 };
      }
      if (l < NYAR.tolv + 4 + 0.3 * r) return { lage: 'jublar', in: 0.14 };
      return { lage: l > NYAR.ut ? 'nojd' : 'glad', in: 0.9 };
    },
  };

  // ---------- äggpickningen ----------

  // a och b pickar: den som sitter bakom bordet och en av de andra (bara de når varandra). Den tredje tittar på.
  const par = (x) => {
    const bak = figs.findIndex((o) => Math.abs(o.F.plats.x - BORD.x) < 40);
    const R = roller(x);
    const annan = R.a === bak ? R.b : R.a;
    // (vem som vinner)
    const vinner = hash(x.t0 * 0.91 + 0.4) < 0.5 ? bak : annan;
    return { bak, annan, tredje: 3 - bak - annan, vinner };
  };
  // armen åt den andres håll
  const aggArm = (o, mot) => {
    const P = iFig(o, huvudPa(mot));
    return o.arms.reduce((a, b) => (Math.sign(P.x) * b.s > Math.sign(P.x) * a.s ? b : a));
  };
  const motesplats = (p) => {
    const a = figs[p.bak];
    const b = figs[p.annan];
    return V(0.5 * (a.F.x + b.F.x) + 0.1 * (BORD.x - b.F.x), SILL + BORD.y + 74, 0.5 * (a.F.z + b.F.z) + 34);
  };
  const aggEgen = (o, A, l, x) => {
    const p = par(x);
    const i = FI(o);
    if (i === p.tredje) return null;
    const mot = i === p.bak ? p.annan : p.bak;
    const egen = A === aggArm(o, mot);
    const vann = i === p.vinner;
    const s = A.s;
    if (!egen) {
      // (förloraren tar sig för pannan, vinnaren knyter den andra handen)
      const k = vann ? bump(l, AGG.smack + 0.35, AGG.smack + 0.7, 7.6, 8.6) : 0;
      if (k <= 0) return null;
      return st(o, A, { p: [0.4, 0.42 + 0.05 * Math.sin(l * 11), 0.4], y: [0, 1, 0.1], z: [0.6, 0, -0.7], h: HAND.nave, pole: POLE }, k);
    }
    // 1: framför sig, ägget synas; 2: mot den andres ägg, med sats och knack; 3: vinnaren höjer det, förloraren stirrar
    const fram = st(o, A, { p: [0.1, -0.04 + 0.015 * Math.sin(l * 2.2), 0.7], y: [-0.25, 0.95, 0.2], z: [0.55, 0.05, 0.75], h: HAND.agg, pole: [1, -0.8, -0.2] });
    const M = iFig(o, motesplats(p));
    const S = shoulder(o, A);
    const d = M.clone().sub(S).normalize();
    const sida = V(d.z, 0, -d.x);
    // satsen bakåt, smällen och studsen
    const sats = 9 * bump(l, AGG.mot + 0.25, AGG.smack - 0.14, AGG.smack - 0.12, AGG.smack) + 7 * bump(l, AGG.smack, AGG.smack + 0.1, AGG.smack + 0.2, AGG.smack + 0.7);
    // (handleden så långt från mötet att äggens spetsar når varandra)
    const at = M.clone().addScaledVector(d, -(o.F.arm * 2.75 + 4 + sats));
    const ut = at.clone().sub(S);
    const n = (o.F.a + o.F.b) * 0.97;
    if (ut.length() > n) at.copy(S).addScaledVector(ut.normalize(), n);
    const pick = { at, y: d.clone().add(V(0, 0.12, 0)), z: sida.multiplyScalar(s).add(V(0, 0.35, 0)), pole: V(s, -0.6, -0.3), h: HAND.agg, upp: 1 };
    const efter = vann
      ? st(o, A, { p: [0.42, 0.66 + 0.03 * Math.sin(l * 9) * bump(l, 5, 5.3, 6.6, 7.2), 0.22], y: [0.12, 1, 0.05], z: [0.25, 0, -1], h: HAND.agg, pole: [1, -0.5, -0.3] })
      : st(o, A, { p: [0.12, 0, 0.68], y: [-0.2, 0.9, 0.4], z: [0.5, -0.1, 0.8], h: HAND.agg, pole: [1, -0.8, -0.2] });
    const e = mellan(mellan(fram, pick, sm(AGG.sikta, AGG.mot + 0.2, l)), efter, sm(AGG.smack + 0.45, AGG.smack + 1.1, l));
    e.upp = sm(AGG.upp + (i === p.bak ? 0.45 : 0), AGG.upp + 1.5 + (i === p.bak ? 0.45 : 0), l) * (1 - sm(AGG.slut, AGG.slut + 1.3, l + (vann ? 0 : 0.5)));
    e.agg = e.upp > 0.36;
    return e;
  };
  const aggpick = medHander(aggEgen, {
    len: AGG.len, in: 0.3, ut: 0.9,
    kropp: (o, t, l, x) => {
      const p = par(x);
      const i = FI(o);
      const M = motesplats(p);
      if (i === p.tredje) {
        const k = bump(l, 1.1, 1.6, 9, 10.2);
        // (följer äggen, och sedan den som vann)
        return { se: blick(M, huvudPa(p.vinner), sm(5.3, 5.8, l)), seW: 0.9 * k, lean: 0.06 * bump(l, 2.6, 3.3, 4.4, 5), pitch: 0.07 * (bump(l, 6.4, 6.6, 6.8, 7.1) + bump(l, 7.1, 7.3, 7.5, 7.8)) };
      }
      const vann = i === p.vinner;
      const mot = i === p.bak ? p.annan : p.bak;
      const ner = bump(l, 0.8, 1.3, AGG.slut, AGG.slut + 1.1);
      if (l < AGG.smack + 0.3) {
        const sikt = sm(AGG.sikta, AGG.mot, l);
        // (först ägget, så den andra, så äggen när de möts)
        // (inte rakt ner på det: huvudena är stora, och då gick det in i grannens)
        const a = M.clone().lerp(o.fig.localToWorld(V(0, 120, 120)), 0.5).add(V(0, 60, 0));
        const se = l < 2.1 ? blick(a, huvudPa(mot), sm(1.5, 1.95, l)) : blick(huvudPa(mot), M.clone().add(V(0, 55, 0)), sm(AGG.sikta, AGG.sikta + 0.45, l));
        return { se, seW: 0.9 * ner, lean: (i === p.bak ? -0.03 : 0.02) * sikt + 0.03 * bump(l, AGG.smack - 0.1, AGG.smack, AGG.smack + 0.08, AGG.smack + 0.3), breath: 0.02 * sikt };
      }
      const e = l - AGG.smack;
      if (vann) {
        const k = bump(e, 0.35, 0.75, 3.1, 4.2);
        return { lean: -0.1 * k, pitch: -0.14 * k, lift: (3 + 1.8 * Math.abs(Math.sin(e * 5.6))) * k, roll: 0.05 * Math.sin(e * 4) * k, se: blick(M, huvudPa(mot), sm(0.5, 0.9, e)), seW: 0.75 * ner };
      }
      const k = bump(e, 0.5, 1, 4, 5);
      const hand = V(0, 110, 130);
      return { lean: 0.02 * k, pitch: 0.08 * k, yaw: 0.16 * Math.sin((e - 1.4) * 5) * bump(e, 1.3, 1.6, 2.8, 3.3), lift: -2.4 * k, breath: -0.03 * bump(e, 2.6, 3, 3.3, 3.9), se: blick(M, o.fig.localToWorld(hand), sm(0.5, 0.9, e)), seW: 0.5 * ner * (1 - sm(3.2, 3.8, e)) };
    },
    min: (o, l, x) => {
      const p = par(x);
      const i = FI(o);
      if (l < AGG.smack + 0.25) return { lage: i === p.tredje ? 'nojd' : l > AGG.sikta ? 'fundersam' : 'glad', in: 0.5 };
      if (i === p.vinner) return { lage: l < AGG.smack + 3.6 ? 'jublar' : 'nojd', in: 0.18 };
      if (i === p.tredje) return { lage: l > 5.2 && l < 7.8 ? 'jublar' : 'glad', in: 0.3 };
      return { lage: l < AGG.smack + 3.2 ? 'deppig' : 'nojd', in: 0.3 };
    },
  });

  // äggen: ett målat ägg i handen (fingerHand), och ett märke i skalet på det som förlorade
  const MAL = [['#d5322b', '#fff6e2'], ['#2f74b8', '#f7d547'], ['#3f9a4a', '#fff6e2']];
  const AGGSKAL = [];
  function agget(i) {
    if (AGGSKAL[i]) return AGGSKAL[i].clone();
    const P = [];
    for (let j = 0; j <= 30; j++) { const a = (j / 30) * PI; const y = -Math.cos(a); P.push(new THREE.Vector2(Math.max(0.001, Math.sin(a) * 8 * (1 - 0.16 * y)), y * 10.6)); }
    const g = new THREE.LatheGeometry(P, 26);
    const p = g.attributes.position;
    const f = new Float32Array(p.count * 3);
    const [a, b] = MAL[i].map((c) => new THREE.Color(c));
    for (let j = 0; j < p.count; j++) {
      const y = p.getY(j);
      const v = Math.atan2(p.getZ(j), p.getX(j));
      const c = Math.abs(y) < 1.7 || Math.abs(Math.abs(y) - 5) < 0.8 || (Math.abs(Math.abs(y) - 3.3) < 1 && Math.cos(v * 6) > 0.1) ? b : a;
      f[j * 3] = c.r; f[j * 3 + 1] = c.g; f[j * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(f, 3));
    const grupp = new THREE.Group();
    mesh(g, mat('#ffffff', { vertexColors: true, roughness: 0.3, clearcoat: 0.6 }), grupp);
    // sprickan: det vita skalet intryckt i spetsen, med mörka streck utåt
    const spr = new THREE.Group();
    const topp = mesh(new THREE.SphereGeometry(4.6, 12, 6, 0, 2 * PI, 0, 1.05), mat('#fdf8ec', { roughness: 0.7, flatShading: true }), spr);
    topp.position.y = 6.2;
    topp.scale.y = 0.72;
    const streck = mat('#3a2418', { roughness: 0.9 });
    for (let j = 0; j < 7; j++) {
      const v = (j / 7) * 2 * PI + 0.3;
      const pts = [];
      for (let k = 0; k <= 4; k++) {
        const y = 8.4 - k * (1 + 0.5 * hash(j * 1.3));
        const u = y / 10.6;
        const r = Math.sqrt(Math.max(0, 1 - u * u)) * 8 * (1 - 0.16 * u) + 0.12;
        const w = v + 0.16 * (k % 2 ? 1 : -1);
        pts.push(V(Math.cos(w) * r, y, Math.sin(w) * r));
      }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 12, 0.3, 4), streck, spr).castShadow = false;
    }
    grupp.add(spr);
    AGGSKAL[i] = grupp;
    return grupp.clone();
  }
  // (x: påhittet vid t, H: handen med fingrar som är framme)
  function saker(o, A, H, x, t) {
    const L = x && x.namn === 'aggpick' && A.dansM ? A.dansM.L : null;
    if (!L || !L.agg) { if (A.agg) A.agg.visible = false; return; }
    if (!A.agg) {
      A.agg = agget(FI(o));
      const q = H.userData.q;
      A.agg.position.set(0, q * 2.75, -q * 0.62 - 7);
      H.add(A.agg);
      nytt(A.agg);
    }
    A.agg.visible = true;
    const p = par(x);
    A.agg.children[1].visible = FI(o) !== p.vinner && x.l >= AGG.smack;
    void t;
  }

  // ---------- små grodorna ----------

  const grod = (o, A, l, x) => {
    const r = rol(x, o);
    // (c kommer med först vid öronen)
    const b = (l - 1) / GRO.slag - [0, 0.18, 0.32][r];
    const start = r === 2 ? 11 : -1.4;
    const w = sm(start, start + 1.6, b) * (1 - sm(GRO.slut - 1.5, GRO.slut + 0.6, b));
    if (w <= 0) return null;
    const s = A.s;
    const g = Math.abs(Math.sin(PI * b));
    // händerna i sidorna, studsande
    const kna = st(o, A, { bal: [1.05, -0.12 + 0.03 * g, 0.42], y: [-0.72, -0.5, 0.42], z: [0.62, -0.1, 0.78], h: HAND.nave, pole: [1, 0.1, -0.45] });
    // öronen: händerna vid tinningarna, fingrarna ut, och de viftar
    const vift = Math.sin(PI * b * 2);
    const ora = st(o, A, { hu: [1.04, 0.2, 0.02], y: [0.5 + 0.34 * vift, 0.9, 0.05], z: [0.1, 0, -1], h: HAND.oppen, pole: [1, -0.5, 0] });
    // svansen: händerna bakom ryggen, som en viftande svans
    const svans = st(o, A, { bal: [0.5 + 0.16 * vift * s, 0.1, -1.25], y: [-0.55, -0.2, -0.75], z: [0.6, 0.7, -0.3], h: HAND.rak, pole: [1, 0.15, -0.6] });
    // kou ack ack: klapp i vart slag
    const k2 = Math.abs(Math.cos(PI * b)) ** 0.7;
    const klapp = st(o, A, { m: 1, p: [0.07 + 0.3 * (1 - k2), 0.2, 0.62], y: [-0.12, 0.95, 0.35], z: [1, 0, 0.1], h: HAND.rak, pole: [1, -0.6, -0.2] });
    let e = kna;
    if (b > GRO.oron - 1 && b < GRO.kou) {
      const f = (b - GRO.oron) / 8;
      const d = ((b - GRO.oron) % 8 + 8) % 8;
      e = f < 0 ? mellan(kna, ora, sm(-1, 0, b - GRO.oron)) : d < 3.4 ? ora : d < 4.4 ? mellan(ora, svans, sm(3.4, 4.4, d)) : d < 7.3 ? svans : mellan(svans, b > GRO.kou - 1.5 ? klapp : ora, sm(7.3, 8, d));
    } else if (b >= GRO.kou) {
      // (åtta slag klapp, åtta i sidorna, och sist klapp)
      const c = b - GRO.kou;
      e = c < 7.4 ? klapp : mellan(klapp, kna, bump(c, 7.4, 8, 10, 10.8));
    }
    return { ...e, upp: w };
  };
  const grodor = medHander(grod, {
    sang: true,
    len: GRO.len, in: 0.5, ut: 1.1,
    kropp: (o, t, l, x) => {
      const r = rol(x, o);
      const R = roller(x);
      const b = (l - 1) / GRO.slag - [0, 0.18, 0.32][r];
      const med = r === 2 ? sm(11, 12.5, b) : sm(-1.4, 0, b);
      const w = med * (1 - sm(GRO.slut - 1, GRO.slut + 0.5, b));
      const g = Math.abs(Math.sin(PI * b));
      const u = { lift: 5.5 * g * w, pitch: 0.06 * Math.cos(2 * PI * b) * w, knee: [0.34 * Math.sin(PI * b) * w, 0.34 * Math.sin(PI * b + 0.5) * w] };
      if (b < GRO.oron - 0.5) Object.assign(u, { side: 0.07 * Math.sin(PI * b / 2) * w, roll: 0.09 * Math.sin(PI * b / 2) * w, lean: 0.07 * w });
      else if (b < GRO.kou) {
        const d = (b - GRO.oron) % 8;
        const sv = bump(d, 3.4, 4.4, 7.3, 8);
        // (framåtlutad med rumpan vickande när det är svansen)
        Object.assign(u, { lean: 0.17 * sv * w, twist: 0.24 * Math.sin(PI * b) * sv * w, side: 0.08 * Math.sin(PI * b) * sv * w, roll: 0.12 * Math.sin(PI * b) * (1 - sv) * w });
      } else Object.assign(u, { lean: 0.05 * w, roll: 0.06 * Math.sin(PI * b) * w });
      // (den som inte har börjat tittar på den som sjunger, och skakar på huvudet åt det först)
      const nej = r === 2 ? bump(b, 4, 4.8, 7.4, 8.2) : 0;
      if (nej > 0) u.yaw = 0.2 * Math.sin((b - 4) * 2.6) * nej;
      u.se = huvudPa(r === 0 ? (Math.floor(b / 8) % 2 ? R.b : R.c) : R.a);
      u.seW = r === 2 && med < 1 ? 0.9 : 0.4;
      return u;
    },
    skratt: (o, t, l, x) => {
      const r = rol(x, o);
      const b = (l - 1) / GRO.slag;
      if (b < (r === 2 ? 12 : r === 1 ? 3.6 : 0) || b > GRO.slut - 1) return 0;
      // (en ton i varje slag, och ett andetag i slutet av raden)
      return b % 1 < 0.6 && b % 8 < 7 ? 1 : 0;
    },
  });

  // ---------- kalle klockan tre ----------

  // En säger till och pekar på tv:n, de andra vänder sig, och de blir sittande och tittar. (Som titta, men längre.)
  const tretiden = {
    len: 17, in: 0.7, ut: 1.6,
    hand: (o, A, t, l, x) => {
      const r = rol(x, o);
      if (A !== fri(o) || r !== 0) return null;
      return lerpPose(handRest(o, A, t), h.pekaPa(o, A, TV, 0.86), bump(l, 0.3, 0.9, 3.2, 4.1));
    },
    kropp: (o, t, l, x) => {
      const R = roller(x);
      const r = rol(x, o);
      const sen = [0, 1, 1.9][r];
      const P = l < sen ? huvudPa(r === 0 ? R.b : R.a) : blick(huvudPa(r === 0 ? R.b : R.a), TV, sm(sen, sen + 0.5, l));
      // (var sitt litet skratt åt det som händer på rutan)
      const ha = [7.4, 8.1, 11.2][r];
      const sk = bump(l, ha, ha + 0.3, ha + 1.3, ha + 1.9);
      return { se: P, seW: bump(l, 0, 0.5, 14.6 + 0.6 * r, 16.4), lean: -0.04 * sm(3, 5, l), lift: 1.6 * Math.abs(Math.sin(l * 9)) * sk, pitch: -0.05 * sk, roll: 0.05 * bump(l, 4, 5, 13, 14.5) * (r - 1) };
    },
    min: (o, l, x) => {
      const ha = [7.4, 8.1, 11.2][rol(x, o)];
      return { lage: l > ha && l < ha + 1.6 ? 'jublar' : 'nojd', in: 0.35 };
    },
  };

  // ---------- den som knackar på ----------

  // De vänder sig mot dörren, en i taget, och en vinkar (med fingrar). Den som skålar höjer det hen har i handen.
  // Så länge besöket står där: x.len ges av besöket (stund i rum-3d.js).
  const dorr = (satt) => medHander((o, A, l, x) => {
    const r = rol(x, o);
    if (satt === 'skal' || A !== fri(o)) return null;
    const t0 = [2.6, 99, satt === 'vinka' ? 5.4 : 99][r];
    const k = bump(l, t0, t0 + 0.8, t0 + 2.9, t0 + 3.8);
    if (k <= 0) return null;
    return st(o, A, { p: [0.5, 0.58, 0.3], y: [0.1 + 0.34 * Math.sin((l - t0) * 9), 1, 0.05], z: [0.08, 0, -1], h: HAND.oppen, pole: POLE, vink: 0 }, k);
  }, {
    len: 14, in: 0.4, ut: 1.1,
    kropp: (o, t, l, x) => {
      const r = rol(x, o);
      const sen = [0.5, 1.3, 2.3][r];
      const bort = [11, 9.4, 12.2][r];
      // (b tittar till på de andra emellan)
      const em = r === 1 ? bump(l, 4.8, 5.3, 6.6, 7.1) : 0;
      const k = bump(l, sen, sen + 0.55, bort, bort + 0.9) * (1 - em);
      // (den som knackade går vidare till fönstret)
      const m = motPunkt(o, lage.smal ? LUCKAN : blick(DORR, RUTAN, sm(5, 7.5, l)), k);
      const nick = r === 1 ? 0.1 * (bump(l, 2.8, 3, 3.15, 3.5) + bump(l, 3.5, 3.7, 3.85, 4.2)) : 0;
      const ut = { ...m, pitch: (m.pitch || 0) + nick, lean: 0.03 * k, lift: 1.4 * bump(l, sen, sen + 0.3, sen + 0.6, sen + 1.2) };
      if (em > 0) { ut.se = huvudPa(roller(x).a); ut.seW = em * 0.8; }
      return ut;
    },
    min: (o, l, x) => {
      const sen = [0.5, 1.3, 2.3][rol(x, o)];
      return { lage: l < sen ? 'nojd' : 'glad', in: 0.4 };
    },
  });
  const dorrVinka = dorr('vinka');
  const dorrSkal = {
    ...dorr('skal'),
    hand: (o, A, t, l, x) => {
      const r = rol(x, o);
      const k = bump(l, 2.4 + 0.5 * r, 3.2 + 0.5 * r, 5.4 + 0.4 * r, 6.5 + 0.4 * r);
      return A === skalArm(o) && k > 0 ? lerpPose(handRest(o, A, t), upp(o, A, 0.2, 0.34, 0.5), k) : null;
    },
  };
  delete dorrSkal.dans;
  // Luciatåget: de tittar på det och gungar sakta, och sjunger med en efter en.
  const LU = 1.5;
  const luciasang = {
    sang: true,
    len: 27, in: 0.5, ut: 1.4,
    kropp: (o, t, l, x) => {
      const r = rol(x, o);
      const sen = [0.5, 1.5, 2.6][r];
      const bort = [24, 24.8, 23.2][r];
      const k = bump(l, sen, sen + 0.7, bort, bort + 1);
      const g = sm(5 + 2 * r, 8 + 2 * r, l) * (1 - sm(22, 24, l));
      const v = Math.sin((l / LU) * PI + 0.25 * r);
      const m = motPunkt(o, lage.smal ? blick(VIDKANT, LUCKAN, sm(1.5, 5, l)) : blick(DORR, RUTAN, sm(5, 9, l)), k);
      return { ...m, side: 0.045 * v * g, roll: (m.roll || 0) + 0.05 * v * g, breath: 0.02 * Math.sin(l * 2.1) * g };
    },
    skratt: (o, t, l, x) => {
      const fran = [6, 9, 12.2][rol(x, o)];
      return l > fran && l < 22.4 && l % 3 < 2.3 && l % 0.75 > 0.12 ? 1 : 0;
    },
  };

  return {
    AKTER: { nyar, aggpick, grodor, tretiden, dorrVinka, dorrSkal, luciasang },
    saker,
    lage,
    // stunden i programmet (rum-stunder.js) → påhittet, och hur lång tid före det de får på sig
    STUND: {
      nedrakning: ['nyar', 6], tolvslaget: ['nyar', null, NYAR.tolv - 0.3], skal: ['skal'], aggpick: ['aggpick'], grodor: ['grodor'], snapsvisa: ['allsangFor'], tretiden: ['tretiden'],
      tomten: ['dorrVinka'], pask: ['dorrVinka'], studenter: ['dorrVinka'], grannarna: ['dorrSkal'], lucia: ['luciasang'],
    },
  };
}
