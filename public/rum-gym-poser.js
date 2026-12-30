// Rundorna och poserna i gymmet (rum-gym.js). Den som inte ligger i bänken eller passar går ibland en sväng, och helst
// till spegeln (rum-gym-spegel.js): drar in luft, spänner sig, granskar resultatet och pyser ut. Annars blir det en
// affisch eller fönstret, eller en pose mitt på golvet för de andra. Bara en i taget, och den som behövs någon annanstans
// slutar (bryt).
//
//   poser(G) → { lust(o1), runda(o1, bryt, behovs), vem(), steg(o1, dt), brostet(o1), muskel(o1, i, S, K, W), ny(o1) }
//     upptagen(o1): någon annan står framför spegeln, eller är på väg dit
//     runda: hela besöket, en generator som allt annat de gör (→ false om det inte finns någonstans att gå)
//     muskel: överarmen som sväller (S, K, W: axeln, armbågen och handleden, i rummet)
//
// En pose är armarna som en funktion (p, F, u), som HANG och HOFT: u = { i: armen som visas upp, k: hur hårt hen tar i,
// d: darret }. Riktningarna är i bålens axlar: x åt sidan, y uppåt, z framåt.

import { darr } from './rum-gym-gang.js';
import { spegelPlan } from './rum-gym-spegel.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };

// Dit man går för att titta på något: nod i nätet (rum-gym-ihop.js), hur man står, och vad man tittar på.
const TITTAR = {
  dator: { sten: { nod: 'sten', pa: [-306, 312, -330] }, gatan: { nod: 'r3', pa: [560, 452, -330] } },
  tel: { gatan: { nod: 'vilaH', pa: [170, 660, -330] } },
};
// Var och ens sätt: poserna (en rad är ett besök), hur länge varje pose hålls, hur hårt, och minen.
// DL gör det grundligt, DT byter hela tiden och är nöjd från början, DJ kollar först att ingen ser.
const SATT = {
  dl: { rader: [['dubbel', 'krabba'], ['vingar', 'dubbel'], ['bagen', 'krabba'], ['kanner', 'dubbel'], ['dubbel', 'bagen']], tid: [1.9, 2.8], kraft: 1, min: ['bit', 'kamp'] },
  dt: { rader: [['en', 'en', 'dubbel'], ['dubbel', 'puss'], ['bagen', 'en', 'krabba'], ['en', 'puss', 'vingar']], tid: [1.1, 1.7], kraft: 0.95, min: ['skratt', 'bas'] },
  dj: { rader: [['en'], ['vingar', 'en'], ['kanner'], ['dubbel']], tid: [1.5, 2.3], kraft: 0.8, min: ['bas', 'bit'] },
};

export function poser(G) {
  const { THREE, V, E, ur, handQ, sp, slump, folk, nu, MATT, TEL, IH, SM, blanda, hall, ga, star, huvudet, hoften, hangande, MOT_EN } = G; const { HANG, HOFT, KORS } = G.armar;
  const P0 = spegelPlan(THREE, MATT); const TI = TITTAR[TEL ? 'tel' : 'dator'];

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
  // går lite bredare än hen är (b: hur mycket kvar av det)
  const BRED = (p, F, b) => { p.ax += 2.6 * b; p.lut -= 0.05 * b; return [0, 1].map((i) => hangande(p, F, i, lerp(p.sv[i].a, p.sv[i].a * 0.6, b), p.sv[i].b + 0.22 * b, 0.17 + 0.3 * b)); };
  // luften ur
  const TOM = (p, F, u) => { p.ax -= 3.6 * u; p.lut += 0.07 * u; p.hoft[0] -= 0.8 * u; return HANG(p, F); };

  // ---------- musklerna ----------

  const kula = new THREE.SphereGeometry(1, 22, 14); const UPP = V(0, 1, 0);
  function ny(o1) {
    Object.assign(o1, { spant: 0, spantM: 0, pump: 0, pumpM: 0, pos: null, posF: null });
    for (const x of o1.arm) { x.kula = new THREE.Mesh(kula, o1.g.hud); x.kula.visible = false; x.kula.castShadow = x.kula.receiveShadow = true; o1.g.fig.add(x.kula); }
  }
  function steg(o1, d) {
    o1.spant += (o1.spantM - o1.spant) * (1 - Math.exp(-d * (o1.spantM > o1.spant ? 9 : 5))); o1.pump += (o1.pumpM - o1.pump) * (1 - Math.exp(-d * 5));
  }
  const brostet = (o1) => { const k = o1.pump + (o1.brost ? 0.55 * Math.max(...o1.brost) : 0); if (Math.abs(k) > 0.005) { const s = o1.g.chest.scale; s.x *= 1 + 0.035 * k; s.z *= 1 + 0.13 * k; } };
  function muskel(o1, i, S, K, W) {
    const x = o1.arm[i]; const k = Math.max(o1.spant, o1.svall ? o1.svall[i] : 0); x.kula.visible = k > 0.02; if (!x.kula.visible) return;
    const F = o1.F; const r = F.arm; const du = K.clone().sub(S); const a = du.length(); du.divideScalar(a); const fu = W.clone().sub(K).normalize(); const h = k * mjuk((1 - du.dot(fu)) * 0.75);
    fu.addScaledVector(du, -fu.dot(du)).normalize(); const kort = !o1.kla.linne; // (i t-tröja nedanför ärmen)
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
  function runt(o1, P) {
    const R = o1.F.head; const c = V(0, o1.F.torso + o1.F.neck + 50, 0).applyQuaternion(P.q).add(P.h); const inv = P.q.clone().invert();
    for (const a of P.a) {
      // (i en båge framför ansiktet: ju närmare mitten, desto längre fram)
      const x = a.p.clone().sub(c).applyQuaternion(inv); const r = (x.x / (1.2 * (R.rx + 9))) ** 2 + (x.y / (1.2 * (R.ry + 9))) ** 2; if (r >= 1) continue;
      const m = (R.rz + 9) * 1.25 * (1 - r) ** 0.8 * (1 - (r ** 6)); const d = x.z - m; x.z = m + 0.5 * (d + Math.sqrt(d * d + 260 * (1 - r))); a.p.copy(x.applyQuaternion(P.q).add(c));
    }
    return P;
  }
  // mot: det hen har framför sig. → true om hen blev påkommen (DJ)
  function* spann(o1, namn, mot, bryt) {
    const A = POSE[namn]; const Z = SATT[o1.k]; const u = o1.pos = { namn, i: slump() < 0.5 ? 0 : 1, k: 0.15, d: 0, s: 0 }; if (o1.posI === u.i && slump() < 0.8) u.i = 1 - u.i; o1.posI = u.i;
    // (står still med fötterna)
    const st = () => { o1.tvT = Math.max(o1.tvT, nu() + 1.2); o1.trampT = 0; return runt(o1, star(o1, A.arm, u)); };
    // (mot armen, men bara så långt att kinden inte tar i näven)
    const armen = (vrid, ner) => V(sp(u.i) * Math.sin(vrid), -ner, Math.cos(vrid)).multiplyScalar(90).applyQuaternion(o1.P.q).add(huvudet(o1));
    const blick = (s) => { o1.blick = !A.titt ? mot() : A.titt === 'puss' ? (s > 0.5 && s < 1.25 ? armen(0.95, 0.4) : mot()) : s > 0.35 && s < 0.35 + 0.55 * tid ? armen(0.8, 0.2) : mot(); };
    let tid = slump(...Z.tid); if (A.titt) tid += 0.5;
    o1.spantM = 0.4; o1.pumpM = 1; G.andasTill(o1, 0.34); blick(0);
    yield* blanda(o1, st, 0.12 + A.tid * (o1.k === 'dt' ? 0.85 : 1), (P) => runt(o1, P));
    // tar i, och klämmer åt ett par gånger till
    const fas = slump(0, 9); const takt = slump(5, 6.4); const min = Z.min[Math.floor(slump(0, Z.min.length - 0.01))]; let kom = false;
    yield* hall(o1, (s) => {
      u.s = s; const slut = 1 - mjuk((s - tid + 0.3) / 0.3); u.k = Z.kraft * (0.15 + 0.85 * mjuk(s / 0.3)) * (0.9 + 0.12 * Math.sin(s * takt) * mjuk(s - 0.3)) * (0.35 + 0.65 * slut);
      u.d = darr(nu(), fas) * mjuk((s - 0.4) * 1.3) * slut; o1.spantM = 0.3 + 0.7 * u.k; o1.flas = Math.max(o1.flas, 0.3 * mjuk(s / tid));
      o1.minNu = A.titt === 'puss' ? (s > 0.5 && s < 1.2 ? 'bit' : 'skratt') : s > 0.25 && s < tid - 0.2 ? min : 'bas'; blick(s);
      if (o1.k === 'dj' && s > 0.7 && s < tid - 0.3 && !kom && sedd(o1)) kom = true;
      return st();
    }, (s) => s > tid || kom || bryt());
    o1.minNu = 'bas'; return kom;
  }
  // Pyser ut: bröstet sjunker, axlarna ner, och en blick till på det hela
  function* pys(o1, mot) {
    o1.spantM = 0; o1.pumpM = -0.7; o1.minNu = 'pust'; o1.blick = mot(); o1.pos = null;
    let u = 1; yield* blanda(o1, () => star(o1, TOM, u), 0.75, (P) => runt(o1, P));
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
    o1.spantM = 0; o1.pumpM = 0; o1.pos = null; o1.minNu = 'bas'; const h = huvudet(o1); const s = slump() < 0.5 ? -1 : 1; o1.blick = V(h.x + s * 150, h.y + 120, h.z + 160 * Math.cos(o1.vr));
    yield* blanda(o1, () => star(o1), 0.52, (P) => runt(o1, P)); SM.vill(o1, slump() < 0.6 ? 'kind' : 'mun', 0); yield* hall(o1, () => star(o1), (x) => x > 2.6); o1.blick = mot(); yield* hall(o1, () => star(o1), (x) => x > 0.7);
  }
  function* besok(o1, mot, bryt) {
    const Z = SATT[o1.k]; const rader = Z.rader.filter((x) => x !== o1.posF); const rad = o1.posF = rader[Math.floor(slump(0, rader.length - 0.001))];
    // först en titt, och DJ en över axeln också
    o1.blick = mot(); const arm = slump() < 0.5 ? HOFT : HANG; yield* blanda(o1, () => star(o1, arm), 0.6); const forst = slump(0.5, 1); yield* hall(o1, () => star(o1, arm), (s) => s > forst || bryt());
    if (o1.k === 'dj' && !bryt()) for (const x of folk.filter((y) => y !== o1)) { o1.blick = huvudet(x); yield* hall(o1, () => star(o1, arm), (s) => s > 0.8 || bryt()); }
    let kom = false;
    for (const namn of rad) { if (bryt() || kom) break; kom = yield* spann(o1, namn, mot, bryt); }
    if (kom && !bryt()) { yield* pakommen(o1, mot); return; }
    yield* pys(o1, mot); if (!bryt()) yield* domen(o1, mot, slump() < { dl: 0.65, dt: 0.9, dj: 0.4 }[o1.k]);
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
  function* golvet(o1, bryt, nod) { yield* dit(o1, nod, nod === 'andan' ? 0.25 : -0.12, MOT_EN); o1.var = 'runda'; if (!bryt()) yield* besok(o1, () => MOT_EN, bryt); }
  // tittar på något, och jämför sig med Arnold
  function* titta(o1, bryt, namn) {
    const T = TI[namn]; const pa = V(...T.pa); yield* dit(o1, T.nod, rikt(T.nod, T.pa), pa); o1.var = 'runda'; if (bryt()) return;
    const arm = slump() < 0.55 ? HOFT : KORS; o1.blick = pa; yield* blanda(o1, () => star(o1, arm), 0.8); const lang = slump(2.4, 4.2); yield* hall(o1, () => star(o1, arm), (s) => s > lang || bryt());
    if (namn === 'sten' && !bryt()) { const kom = yield* spann(o1, slump() < 0.5 ? 'krabba' : 'en', () => pa, bryt); if (kom) yield* pakommen(o1, () => pa); else { yield* pys(o1, () => pa); if (!bryt()) yield* domen(o1, () => pa, false); } }
  }
  const lust = (o1) => !vem && !G.pagar() && nu() > nasta && o1.slut < 0.35 && IH.fritt(o1, 'spegel');
  // (bryt: måste sluta nu; behovs: någon väntar på hen när det är klart)
  function* runda(o1, bryt, behovs = bryt) {
    const t0 = lott(); const golv = ['andan', 'vilaF'].filter((n) => IH.fritt(o1, n)); const saker = Object.keys(TI).filter((n) => IH.fritt(o1, TI[n].nod) && n !== o1.tittF);
    vem = o1; G.slapp(o1); o1.blick = null; o1.gest = -1;
    if (t0 < 0.2 && saker.length) { const n = o1.tittF = saker[Math.floor(slump(0, saker.length - 0.001))]; yield* titta(o1, bryt, n); if (!bryt() && slump() < 0.6 && IH.fritt(o1, 'spegel')) yield* spegel(o1, bryt); } else if (t0 < 0.34 && golv.length) yield* golvet(o1, bryt, golv[0]);
    else yield* spegel(o1, bryt);
    o1.blick = null; o1.minNu = 'bas'; o1.spantM = o1.pumpM = 0; o1.pos = null; nasta = nu() + lott(22, 48);
    // och undan, så att spegeln är ledig
    const hem = o1.var === 'spegel' && ['andan', 'vilaF', 'vilaH'].find((n) => IH.fritt(o1, n)); if (hem && !behovs()) { yield* dit(o1, hem, hem === 'andan' ? 0.4 : -0.3, MOT_EN); o1.var = 'runda'; }
    vem = null; vidS = false; o1.blick = null; o1.brett = null;
    if (!behovs()) yield* G.vilar(o1, slump(4, 8), behovs);
  }

  return {
    // (någon posar framför spegeln: då ställer sig ingen annan i vägen)
    upptagen: (o1) => vidS && vem !== o1,
    lust, lott, runda, spann, vem: () => vem, steg, brostet, muskel, ny, POSE, arm, upp, // (de sista tre: till rum-gym-visar.js)
  };
}
