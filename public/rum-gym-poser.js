// Rundorna och poserna i gymmet (rum-gym.js). Den som inte ligger i bänken eller passar går ibland en sväng, och helst
// till spegeln (rum-gym-spegel.js): drar in luft, spänner sig, granskar resultatet och pyser ut. Annars blir det en
// affisch eller fönstret, eller en pose mitt på golvet för de andra. Bara en i taget, och den som behövs någon annanstans
// slutar (bryt).
//
//   poser(G) → { lust(o1), runda(o1, bryt, behovs, bara), vem(), steg(o1, dt), brostet(o1), muskel(o1, i, S, K, W), ny(o1) }
//     upptagen(o1): någon annan står framför spegeln, eller är på väg dit
//     runda: hela besöket, en generator som allt annat de gör (bara: direkt till spegeln)
//     muskel: överarmen som sväller (S, K, W: axeln, armbågen och handleden, i rummet); benet och magen: rum-gym-spegelposer.js
//     POSE: de som också går att göra ovanpå något annat (rum-gym-visar.js, som lägger till sina egna till spegeln: lana)
//     besok(o1, mot, bryt, golv, rad): det hen gör framför spegeln; rad: poserna, annars nästa ur hens lek (nasta)
//
// En pose är armarna som en funktion (p, F, u), som HANG och HOFT: u = { i: armen som visas upp, k: hur hårt hen tar i,
// d: darret }. Riktningarna är i bålens axlar: x åt sidan, y uppåt, z framåt.

import { darr, vinkel } from './rum-gym-gang.js';
import { spegelPlan } from './rum-gym-spegel.js';
import { spegelposer } from './rum-gym-spegelposer.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };

// Dit man går för att titta på något: nod i nätet (rum-gym-ihop.js), hur man står, och vad man tittar på.
const TITTAR = {
  sten: { nod: 'sten', pa: [272, 305, -330] }, gatan: { nod: 'r3', pa: [572, 452, -330] },
};
// Var och ens sätt: poserna hen har för sig, hur många det blir per besök, hur länge var och en hålls, hur hårt, och minen.
// Alla görs en gång innan någon kommer igen. DL gör det grundligt, DT byter hela tiden och är nöjd från början, DJ kollar
// först att ingen ser.
const SATT = {
  dl: { lek: 'dubbel krabba vingar bagen kanner rygg vad lar mage baksida press seger under sida brost vaxlar kna', antal: [2, 3.6], tid: [1.9, 2.8], kraft: 1, min: ['bit', 'kamp'] },
  dt: { lek: 'dubbel en puss bagen krabba vingar vev vaxlar brost rygg lar mage seger press sida kna nara', antal: [2.4, 4.4], tid: [1.1, 1.7], kraft: 0.95, min: ['skratt', 'bas'] },
  dj: { lek: 'dubbel en vingar kanner rygg vad mage baksida press under sida lar nara', antal: [1.3, 2.9], tid: [1.5, 2.3], kraft: 0.8, min: ['bas', 'bit'] },
};

export function poser(G) {
  const { THREE, V, E, ur, handQ, sp, slump, folk, nu, MATT, IH, SM, blanda, hall, ga, star, huvudet, hoften, hangande, MOT_EN } = G; const { HANG, HOFT, KORS, SKAK, AXLAR } = G.armar;
  const P0 = spegelPlan(THREE, MATT); const TI = TITTAR;

  // ---------- armarna ----------

  // En arm med överarmen åt ud och underarmen åt fd, och en knuten näve med tummen åt y
  function arm(p, F, i, ud, fd, y) {
    const al = (F.al || 1) * 0.985; const s = sp(i); ud.normalize(); fd.normalize(); const Q = E(p.lut || 0, p.vrid || 0, p.sida || 0);
    const S = V(s * F.w * 0.88, F.torso - 10 + (p.ax || 0), 0); const K = S.clone().addScaledVector(ud, F.a * al); const W = K.clone().addScaledVector(fd, F.b * al);
    const z = fd.clone().negate(); const c = W.clone().sub(V(0, -F.arm * 0.3, 3.2 + F.arm * 1.2).applyQuaternion(handQ(y, z)));
    const pole = K.sub(S.add(W).multiplyScalar(0.5)).add(V(0, -0.5, 0));
    return { p: ur(p, c.x, c.y, c.z), y: y.applyQuaternion(Q), z: z.applyQuaternion(Q), pole: pole.applyQuaternion(Q) };
  }
  // armen upp och böjd: ju hårdare, desto högre armbåge och mer böjd arm
  const upp = (p, F, i, u) => { const s = sp(i); const k = u.k; return arm(p, F, i, V(s, 0.08 + 0.2 * k + 0.012 * u.d, 0.16 - 0.04 * k), V(s * (0.34 - (u.namn === 'en' ? 0.16 : 0.4) * k) + 0.02 * u.d, 1, 0.2 - 0.06 * k), V(0, 0.1, s)); };
  const fot = (p, j, dx, dz) => { p.fot = p.fot.map((f, n) => (n === j ? [f[0] + dx, f[1] + dz, ...f.slice(2)] : f)); };
  const POSE = {
    // båda armarna upp
    dubbel: { tid: 0.75, arm(p, F, u) { p.ax += 2 + 3 * u.k; p.lut -= 0.07 * u.k; return [0, 1].map((i) => upp(p, F, i, u)); } },
    // ena armen upp, den andra i sidan
    en: { tid: 0.6, titt: 'arm', arm(p, F, u) { const s = sp(u.i); p.ax += 1.5 + 2 * u.k; p.lut -= 0.03 * u.k; p.sida -= s * 0.05 * u.k; p.vrid += s * 0.1 * u.k; const a = [0, 1].map((i) => hoften(p, F, i)); a[u.i] = upp(p, F, u.i, u); return a; } },
    // och en puss på den
    puss: { tid: 0.65, titt: 'puss', arm(p, F, u) { const s = sp(u.i); p.ax += 2; p.sida -= s * 0.04; p.lut += 0.05 * u.k; const a = [0, 1].map((i) => hoften(p, F, i)); a[u.i] = arm(p, F, u.i, V(s * 0.8, 0.26 + 0.1 * u.k, 0.52), V(s * (0.5 - 0.08 * u.k), 1, 0.1), V(-s * 0.7, 0.1, 0.7)); return a; } },
    // känner efter med den andra handen
    kanner: {
      tid: 0.85, titt: 'arm', arm(p, F, u) {
        const s = sp(u.i); p.ax += 1.5 * u.k; p.vrid -= s * 0.2; const ud = V(s * 0.6, 0.06 + 0.12 * u.k, 0.78); const a = [];
        a[u.i] = arm(p, F, u.i, ud, V(s * (0.36 - 0.14 * u.k), 1, 0.12), V(-s * 0.7, 0.1, 0.7));
        const Q = E(p.lut || 0, p.vrid || 0, p.sida || 0); const B = V(s * F.w * 0.88, F.torso - 10 + p.ax, 0).addScaledVector(ud.normalize(), F.a * (F.al || 1) * 0.6); const y = V(s * 0.8, 0.12, 0.42).normalize(); const tryck = 1.6 * Math.max(0, Math.sin(u.s * 6.4)) * u.k;
        B.add(V(0, F.arm * (1.95 + 0.5 * u.k) - tryck, F.arm * 0.4)).addScaledVector(y, -F.arm * 1.7);
        a[1 - u.i] = { hand: 'vila', p: ur(p, B.x, B.y, B.z), y: y.applyQuaternion(Q), z: V(-s * 0.1, 1, -0.05).applyQuaternion(Q), pole: V(-s * 0.7, -1, 0.5) }; return a;
      },
    },
    // nävarna ihop framför magen, axlarna upp mot öronen
    krabba: { tid: 0.7, arm(p, F, u) { const k = u.k; p.lut += 0.09 + 0.13 * k; p.ax += 3 + 4.5 * k; p.hoft[0] -= 2.5 * k; return [0, 1].map((i) => { const s = sp(i); return { p: ur(p, s * (24 - 10 * k + 0.5 * u.d), F.torso * (0.4 - 0.05 * k) + 0.4 * u.d, F.depth + 24 + 3 * k), y: V(-s * 0.25, 1, 0.3), pole: V(s, 0.42, 0.12) }; }); } },
    // nävarna i midjan och ryggen bred
    vingar: { tid: 0.75, arm(p, F, u) { const k = u.k; p.ax += 3.5 * k; p.lut -= 0.03 * k; return [0, 1].map((i) => { const s = sp(i); return { p: ur(p, s * (F.w + 6), 15 + 0.3 * u.d, F.depth * 0.42), y: V(s * 0.25, 0.2, 1), pole: V(s, 0.08 + 0.1 * k, 0.1 + 0.55 * k) }; }); } },
    // den ena armen rakt ut och den andra böjd
    bagen: { tid: 0.9, arm(p, F, u) { const s = sp(u.i); const k = u.k; p.ax += 2 + k; p.sida += s * 0.09 * k; p.vrid += s * 0.12 * k; p.hoft[0] -= 3 * k; p.hx += s * 5 * k; fot(p, 1 - u.i, -s * 9, 3); const a = []; a[u.i] = upp(p, F, u.i, u); const d = V(-s, 0.34 + 0.06 * k + 0.01 * u.d, 0.12); a[1 - u.i] = arm(p, F, 1 - u.i, d.clone(), d.clone().add(V(0, 0.06, 0.04)), V(0, 0.1, -s)); return a; } },
  };
  const SP = spegelposer({ ...G, arm, upp }); const ALLA = { ...POSE, ...SP.NYA };
  // går lite bredare än hen är (b: hur mycket kvar av det)
  const BRED = (p, F, b) => { p.ax += 2.6 * b; p.lut -= 0.05 * b; return [0, 1].map((i) => hangande(p, F, i, lerp(p.sv[i].a, p.sv[i].a * 0.6, b), p.sv[i].b + 0.22 * b, 0.17 + 0.3 * b)); };
  // luften ur
  const TOM = (p, F, u) => { p.ax -= 3.6 * u; p.lut += 0.07 * u; p.hoft[0] -= 0.8 * u; return HANG(p, F); };

  // ---------- musklerna ----------

  const kula = new THREE.SphereGeometry(1, 22, 14); const UPP = V(0, 1, 0);
  function ny(o1) {
    Object.assign(o1, { spant: 0, spantM: 0, pump: 0, pumpM: 0, pos: null, lekP: null, lekF: null, svM: null, brM: null, svS: [0, 0], brS: [0, 0], bakM: 0, bakS: 0 });
    for (const x of o1.arm) { x.kula = new THREE.Mesh(kula, o1.g.hud); x.kula.visible = false; x.kula.castShadow = x.kula.receiveShadow = true; o1.g.fig.add(x.kula); }
  }
  function steg(o1, d) {
    o1.spant += (o1.spantM - o1.spant) * (1 - Math.exp(-d * (o1.spantM > o1.spant ? 9 : 5))); o1.pump += (o1.pumpM - o1.pump) * (1 - Math.exp(-d * 5));
    for (const i of [0, 1]) { o1.svS[i] += ((o1.svM ? o1.svM[i] : 0) - o1.svS[i]) * (1 - Math.exp(-d * 11)); o1.brS[i] += ((o1.brM ? o1.brM[i] : 0) - o1.brS[i]) * (1 - Math.exp(-d * 20)); }
    o1.bakS += (o1.bakM - o1.bakS) * (1 - Math.exp(-d * 8)); SP.steg(o1, d);
  }
  const brostet = (o1) => { const k = o1.pump + (o1.brost ? 0.55 * Math.max(...o1.brost) : 0); if (Math.abs(k) > 0.005) { const s = o1.g.chest.scale; s.x *= 1 + 0.035 * k; s.z *= 1 + 0.13 * k; } };
  function muskel(o1, i, S, K, W) {
    const x = o1.arm[i]; const k = Math.max(o1.spant, o1.svS[i], o1.svall ? o1.svall[i] : 0); x.kula.visible = k > 0.02; if (!x.kula.visible) return;
    const F = o1.F; const r = F.arm; const du = K.clone().sub(S); const a = du.length(); du.divideScalar(a); const fu = W.clone().sub(K).normalize(); let h = k * mjuk((1 - du.dot(fu)) * 0.75);
    fu.addScaledVector(du, -fu.dot(du)).normalize(); if (o1.bakS > 0.01) { h = lerp(h, k, o1.bakS); const b = V(0, 0, -1).applyQuaternion(o1.P.q); fu.lerp(b.addScaledVector(du, -b.dot(du)).normalize(), o1.bakS).normalize(); }
    const kort = !o1.kla.linne; // (i t-tröja nedanför ärmen)
    x.kula.position.copy(S).addScaledVector(du, a * (kort ? 0.69 : 0.57)).addScaledVector(fu, r * (0.1 + 0.62 * h)); x.kula.quaternion.setFromUnitVectors(UPP, du);
    x.kula.scale.set(r * (0.82 + 0.26 * h), a * (kort ? 0.24 : 0.31) * (1 - 0.1 * h), r * (0.82 + 0.26 * h));
  }

  // ---------- en pose ----------

  let vem = null; let vidS = false;
  // (gymmet slumpar annars likadant vid varje besök: ibland står någon redan vid spegeln när man kommer in)
  const lott = (a = 0, b = 1) => (G.stilla ? slump(a, b) : a + (b - a) * Math.random()); let nasta = lott(-10, 26);
  const jag = (o1) => P0.oga(huvudet(o1)); // (en själv i spegeln)
  const sedd = (o1) => folk.some((x) => x !== o1 && x.valV === o1 && x.blick);
  // Händerna går runt huvudet, inte genom det (på väg upp från magen gick en näve igenom hakan)
  function runt(o1, P, w = 1) {
    const R = o1.F.head; const c = V(0, o1.F.torso + o1.F.neck + 50, 0).applyQuaternion(P.q).add(P.h); const inv = P.q.clone().invert();
    for (const a of P.a) {
      // (handleden: den står stilla när handen knyts. I en båge framför ansiktet: ju närmare mitten, desto längre fram)
      const led = a.led.clone().applyQuaternion(a.q); const x = a.p.clone().add(led).sub(c).applyQuaternion(inv); const r = (x.x / (1.2 * (R.rx + 9))) ** 2 + (x.y / (1.2 * (R.ry + 9))) ** 2; if (r >= 1) continue;
      const m = (R.rz + 9) * 1.25 * (1 - r) ** 0.8 * (1 - (r ** 6)); const d = x.z - m; x.z = lerp(x.z, m + 0.5 * (d + Math.sqrt(d * d + 260 * (1 - r))), w); a.p.copy(x.applyQuaternion(P.q).add(c)).sub(led);
    }
    return P;
  }
  // På väg till eller från en pose pekar armbågarna utåt och bakåt en stund: annars kan de slå över när den ena posen har dem
  // uppåt och den andra neråt (armbagar i rum-gym-visar.js)
  function pavag(o1, P, u) {
    const k = 5 * u * (1 - u); if (k > 0.001) P.a.forEach((a, i) => a.pole.addScaledVector(V(sp(i), -0.45, -0.55).applyQuaternion(P.q), k).normalize()); return runt(o1, P, 1 - mjuk((u - 0.7) / 0.3)); // (dit hen ska går de redan runt)
  }
  // Vad hen tittar på: armen (1; 1.3 med läpparna mot den), bröstet (−1), benet (−2) eller en själv (0)
  const tittar = (A, s, tid) => (typeof A.titt === 'function' ? A.titt(s, tid) : A.titt === 'puss' ? (s > 0.5 && s < 1.25 ? 1.3 : 0) : A.titt === 'arm' && s > 0.35 && s < 0.35 + 0.55 * tid ? 1 : 0);
  // mot: det hen har framför sig. val: vilken arm det blir (annars slumpen). → true om hen blev påkommen (DJ)
  function* spann(o1, namn, mot, bryt, val = null) {
    const A = ALLA[namn]; const Z = SATT[o1.k]; const u = o1.pos = { namn, i: slump() < 0.5 ? 0 : 1, k: 0.15, d: 0, s: 0 }; if (o1.posI === u.i && slump() < 0.8) u.i = 1 - u.i; if (val != null) u.i = val; o1.posI = u.i;
    // (står still med fötterna)
    const st = () => { o1.tvT = Math.max(o1.tvT, nu() + 1.2); o1.trampT = 0; return runt(o1, star(o1, (p, F, u1) => A.arm(p, F, u1, o1), u)); };
    // (mot armen, men bara så långt att kinden inte tar i näven)
    const armen = (i, vrid, ner) => V(sp(i) * Math.sin(vrid), -ner, Math.cos(vrid)).multiplyScalar(90).applyQuaternion(o1.P.q).add(huvudet(o1));
    const blick = (s) => {
      if (A.blick) { o1.blick = A.blick(s, mot, o1); return; } const v = tittar(A, s, tid); const i = A.sida ? A.sida(u) : u.i;
      o1.blick = !v ? mot() : v > 1 ? armen(i, 0.95, 0.4) : v > 0 ? armen(i, 0.8, A.baksida ? 0.7 : 0.2) : v > -2 ? armen(i, 0, 0.75) : o1.P.h.clone().lerp(o1.P.f[u.i].p, 0.6);
    };
    let tid = slump(...Z.tid) + (A.lang || 0); if (typeof A.titt === 'string') tid += 0.5; u.tid = tid;
    // (de som inte har egna muskler spänner båda armarna)
    const muskler = () => { const x = 0.3 + 0.7 * u.k; o1.spantM = A.svall ? 0 : x; o1.svM = A.svall ? [0, 1].map((i) => A.svall(u, i) * x) : null; o1.brM = A.brost ? A.brost(u) : null; o1.bakM = A.baksida ? 1 : 0; o1.benM = A.lar || A.vad ? [0, 1, 2, 3].map((n) => { const f = n < 2 ? A.lar : A.vad; return f ? f(u, n % 2) : 0; }) : null; o1.mageM = A.mage ? A.mage(u, o1) : 0; if (A.pump) o1.pumpM = A.pump(u); };
    o1.pumpM = 1; muskler(); G.andasTill(o1, 0.34); blick(0);
    yield* blanda(o1, st, 0.12 + A.tid * (o1.k === 'dt' ? 0.85 : 1), (P, u1) => pavag(o1, P, u1));
    // tar i, och klämmer åt ett par gånger till
    const fas = slump(0, 9); const takt = slump(5, 6.4); const min = Z.min[Math.floor(slump(0, Z.min.length - 0.01))]; let kom = false;
    yield* hall(o1, (s) => {
      u.s = s; const slut = 1 - mjuk((s - tid + 0.3) / 0.3); u.k = Z.kraft * (0.15 + 0.85 * mjuk(s / 0.3)) * (0.9 + 0.12 * Math.sin(s * takt) * mjuk(s - 0.3)) * (0.35 + 0.65 * slut);
      u.d = darr(nu(), fas) * mjuk((s - 0.4) * 1.3) * slut; muskler(); o1.flas = Math.max(o1.flas, 0.3 * mjuk(s / tid));
      o1.minNu = A.min ? A.min(s, tid) : A.titt === 'puss' ? (s > 0.5 && s < 1.2 ? 'bit' : 'skratt') : s > 0.25 && s < tid - 0.2 ? min : 'bas'; blick(s);
      if (o1.k === 'dj' && !o1.modig && s > 0.7 && s < tid - 0.3 && !kom && sedd(o1)) kom = true;
      return st();
    }, (s) => s > tid || kom || bryt());
    o1.minNu = 'bas'; slappna(o1); return kom;
  }
  const slappna = (o1) => { o1.svM = o1.brM = o1.benM = null; o1.mageM = o1.bakM = 0; };
  // Vänder hela kroppen till vr, med små steg och armarna nere
  function* vander(o1, vr, mot) {
    if (Math.abs(vinkel(o1.vr, vr)) < 0.05) return; o1.spantM = 0; o1.pumpM = 0.3; o1.pos = null;
    yield* blanda(o1, () => star(o1), 0.5, (P, u1) => pavag(o1, P, u1)); yield* ga(o1, [[o1.x, o1.z]], vr, mot());
  }
  // En pose, och först vändningen om den inte görs rakt framifrån (v0: så som hen står mot spegeln). Armen som visas upp är
  // den närmast glaset. → true om hen blev påkommen
  function* en(o1, namn, mot, bryt, v0 = o1.vr, i = slump() < 0.5 ? 0 : 1) {
    const A = ALLA[namn]; const at = A.vand ? v0 + (i ? -1 : 1) * A.vand : v0;
    yield* vander(o1, at, mot); if (bryt()) return false; return yield* spann(o1, namn, mot, bryt, A.vand ? i : null);
  }
  // Pyser ut: bröstet sjunker, axlarna ner, och en blick till på det hela
  function* pys(o1, mot) {
    slappna(o1); o1.spantM = 0; o1.pumpM = -0.7; o1.minNu = 'pust'; o1.blick = mot(); o1.pos = null;
    let u = 1; yield* blanda(o1, () => star(o1, TOM, u), 0.75, (P, u1) => pavag(o1, P, u1));
    yield* hall(o1, (s) => { u = 1 - 0.6 * mjuk(s / 0.8); if (s > 0.35) o1.minNu = 'bas'; return star(o1, TOM, u); }, (s) => s > 0.8);
    o1.pumpM = 0; const f = u; yield* hall(o1, (s) => { u = f * (1 - mjuk(s / 0.4)); return star(o1, TOM, u); }, (s) => s > 0.4);
  }
  // → hur nöjd hen är: nickar, eller skakar på huvudet
  function* domen(o1, mot, nojd) {
    if (nojd) { o1.minNu = 'skratt'; SM.vill(o1, 'nick', 0); yield* hall(o1, () => { o1.blick = mot(); return star(o1); }, (s) => s > 1.7); } else {
      const m = mot(); const h = huvudet(o1); const d = m.clone().sub(h); const l = Math.min(260, d.length()); const at = Math.atan2(d.x, d.z);
      yield* hall(o1, (s) => { const v = at + 0.36 * Math.sin(s * 6.4) * mjuk(s * 3) * (1 - mjuk((s - 1.1) * 3)); o1.blick = V(h.x + l * Math.sin(v), h.y - 12, h.z + l * Math.cos(v)); return star(o1); }, (s) => s > 1.7);
    }
    o1.minNu = 'bas';
  }
  // Påkommen: armarna ner fort, blicken i taket, och händerna får något annat att göra
  function* pakommen(o1, mot) {
    slappna(o1); o1.spantM = 0; o1.pumpM = 0; o1.pos = null; o1.minNu = 'bas'; const h = huvudet(o1); const s = slump() < 0.5 ? -1 : 1; o1.blick = V(h.x + s * 150, h.y + 120, h.z + 160 * Math.cos(o1.vr));
    yield* blanda(o1, () => star(o1), 0.52, (P, u1) => pavag(o1, P, u1)); SM.vill(o1, slump() < 0.6 ? 'kind' : 'mun', 0); yield* hall(o1, () => star(o1), (x) => x > 2.6); o1.blick = mot(); yield* hall(o1, () => star(o1), (x) => x > 0.7);
  }
  // Nästa poser ur hens lek, som blandas om när den är slut. Högst en som hen måste vända sig för, och mitt på golvet ingen.
  function nasta1(o1, n, golv) {
    const Z = SATT[o1.k]; const ut = []; const hoppar = (x) => ALLA[x].vand && (golv || ut.some((y) => ALLA[y].vand)); let varv = 0;
    while (ut.length < n && varv < 2) {
      if (!o1.lekP || !o1.lekP.length) { varv++; o1.lekP = Z.lek.split(' ').filter((x) => ALLA[x]).map((x) => [slump(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); }
      const i = o1.lekP.findIndex((x) => !hoppar(x) && x !== o1.lekF && !ut.includes(x)); if (i < 0) { o1.lekP = null; continue; } ut.push(...o1.lekP.splice(i, 1)); o1.lekF = ut[ut.length - 1];
    }
    // (magen sist: efter den är luften redan slut)
    return ut.sort((a, b) => (a === 'mage') - (b === 'mage'));
  }
  function* besok(o1, mot, bryt, golv = false, rad = nasta1(o1, Math.floor(slump(...SATT[o1.k].antal)), golv)) {
    const v0 = o1.vr;
    // först en titt, och DJ en över axeln också
    o1.blick = mot(); const arm = slump() < 0.5 ? HOFT : HANG; yield* blanda(o1, () => star(o1, arm), 0.6); const forst = slump(0.5, 1); yield* hall(o1, () => star(o1, arm), (s) => s > forst || bryt());
    if (o1.k === 'dj' && !bryt()) for (const x of folk.filter((y) => y !== o1)) { o1.blick = huvudet(x); yield* hall(o1, () => star(o1, arm), (s) => s > 0.8 || bryt()); }
    // skakar loss armarna eller rullar axlarna, som inför något stort
    if (!bryt() && slump() < 0.5) { const [a, l] = slump() < 0.6 ? [SKAK, 1.25] : [AXLAR, 3]; let u = 0; o1.blick = mot(); yield* blanda(o1, () => star(o1, a, 0), 0.7, (P, u1) => pavag(o1, P, u1)); yield* hall(o1, (s) => star(o1, a, u = s), (s) => s > l || bryt()); }
    let kom = false;
    for (const namn of rad) { if (bryt() || kom) break; kom = yield* en(o1, namn, mot, bryt, v0); }
    if (kom && !bryt()) { yield* pakommen(o1, mot); return; }
    if (!bryt()) yield* vander(o1, v0, mot); if (rad[rad.length - 1] !== 'mage' || bryt()) yield* pys(o1, mot); else o1.pumpM = o1.spantM = 0; o1.pos = null; if (!bryt()) yield* domen(o1, mot, slump() < { dl: 0.65, dt: 0.9, dj: 0.4 }[o1.k]);
    o1.brett = nu();
  }

  // ---------- rundan ----------

  const N = IH.NAT.noder;
  // (den som just har posat går brett en stund, och glömmer sedan bort det)
  const gang = (o1) => { if (o1.brett != null && nu() - o1.brett < 3) { const f = o1.brett; return { arm: BRED, u: () => 1 - mjuk((nu() - f - 2.2) / 3) }; } return null; };
  // (den som är här redan när man kommer in ställs på plats den första gången, men går sedan härifrån som vanligt)
  function* dit(o1, nod, vr, mot) { yield* ga(o1, [...IH.vag(o1, nod), nod === 'spegel' ? [N.spegel[0] + slump(-4, 4), N.spegel[1] + slump(-5, 5)] : N[nod]], vr, mot, gang(o1)); o1.direkt = false; }
  const rikt = (nod, [x, , z]) => Math.atan2(x - N[nod][0], z - N[nod][1]);
  function* spegel(o1, bryt) {
    vidS = true; yield* dit(o1, 'spegel', Math.atan2(P0.C.x - N.spegel[0], P0.C.z - N.spegel[1]) + slump(-0.05, 0.05), P0.C.clone()); o1.var = 'spegel'; if (bryt()) return;
    yield* besok(o1, () => jag(o1), bryt);
  }
  // mitt på golvet, vänd mot en
  function* golvet(o1, bryt, nod) { yield* dit(o1, nod, nod === 'andan' ? 0.25 : -0.12, MOT_EN); o1.var = 'runda'; if (!bryt()) yield* besok(o1, () => MOT_EN, bryt, true); }
  // tittar på något, och jämför sig med Arnold
  function* titta(o1, bryt, namn) {
    const T = TI[namn]; const pa = V(...T.pa); yield* dit(o1, T.nod, rikt(T.nod, T.pa), pa); o1.var = 'runda'; if (bryt()) return;
    const arm = slump() < 0.55 ? HOFT : KORS; o1.blick = pa; yield* blanda(o1, () => star(o1, arm), 0.8); const lang = slump(2.4, 4.2); yield* hall(o1, () => star(o1, arm), (s) => s > lang || bryt());
    if (namn === 'sten' && !bryt()) { const kom = yield* spann(o1, slump() < 0.5 ? 'krabba' : 'en', () => pa, bryt); if (kom) yield* pakommen(o1, () => pa); else { yield* pys(o1, () => pa); if (!bryt()) yield* domen(o1, () => pa, false); } }
  }
  const lust = (o1) => !vem && !G.pagar() && nu() > nasta && o1.slut < 0.35 && IH.fritt(o1, 'spegel');
  // (bryt: måste sluta nu; behovs: någon väntar på hen när det är klart)
  function* runda(o1, bryt, behovs = bryt, bara = false) {
    const t0 = lott(); const golv = ['andan', 'vilaF'].filter((n) => IH.fritt(o1, n)); const saker = Object.keys(TI).filter((n) => IH.fritt(o1, TI[n].nod) && n !== o1.tittF);
    vem = o1; G.slapp(o1); o1.blick = null; o1.gest = -1;
    if (bara) yield* spegel(o1, bryt); else if (t0 < 0.2 && saker.length) { const n = o1.tittF = saker[Math.floor(slump(0, saker.length - 0.001))]; yield* titta(o1, bryt, n); if (!bryt() && slump() < 0.6 && IH.fritt(o1, 'spegel')) yield* spegel(o1, bryt); } else if (t0 < 0.34 && golv.length) yield* golvet(o1, bryt, golv[0]);
    else yield* spegel(o1, bryt);
    o1.blick = null; o1.minNu = 'bas'; o1.spantM = o1.pumpM = 0; slappna(o1); o1.pos = null; nasta = nu() + lott(22, 48);
    // och undan, så att spegeln är ledig
    const hem = o1.var === 'spegel' && ['andan', 'vilaF', 'vilaH'].find((n) => IH.fritt(o1, n)); if (hem && !behovs()) { yield* dit(o1, hem, hem === 'andan' ? 0.4 : -0.3, MOT_EN); o1.var = 'runda'; }
    vem = null; vidS = false; o1.blick = null; o1.brett = null;
    if (!behovs()) yield* G.vilar(o1, slump(4, 8), behovs);
  }

  return {
    // (någon posar framför spegeln: då ställer sig ingen annan i vägen)
    upptagen: (o1) => vidS && vem !== o1,
    en, pys, domen, pakommen, vander, slappna, BRED, SATT, // (till rum-gym-fram.js)
    lust, lott, runda, besok, nasta: nasta1, vem: () => vem, steg, brostet, muskel, benet: SP.benet, magen: SP.magen, ny, POSE, ALLA, lana: (x) => Object.assign(ALLA, x), arm, upp, // (de sista tre: till rum-gym-visar.js)
  };
}
