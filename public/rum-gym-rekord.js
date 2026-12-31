// Låten som bär (rum-gym-musik.js): ibland, när musiken har spelat en stund, lastar någon på mer i bänken än hen borde.
//
// Den som ska pressa och den som passar hämtar varsin skiva vid väggen och skjuter på den utanför låset, och den tredje ställer
// sig intill och hejar i takt. Den sista repetitionen fastnar länge, men så länge musiken spelar går den upp utan hjälp.
// Stänger man av den tar kraften slut: stången sjunker, den som passar får rycka in, och sedan ser alla tre på en.
//
// Efteråt bär de tillbaka skivorna. De två skivorna är alltid någonstans: vid väggen, i händerna eller på stången.
//
//   rekordet(G) → { nar(o1), lasta(o1, i), upplagg(U), sista(o1, …), klart(o1), hejas(o1), hejar(o1), plockar(o1), plocka(o1), steg(), pagar(), RE }

import { darr, gung, mj } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const slaget = (b, n = 1.4) => (0.5 + 0.5 * Math.cos(2 * Math.PI * b)) ** n;

const KG = 15; const GLES = [330, 720]; // sekunder mellan försöken
// skivorna vid väggen (x, z), och var man står när man tar dem. sida: den ända av stången de ska till
const VAGG = [{ x: 540, z: -309, st: [552, -240], sida: 1 }, { x: 470, z: -315, st: [482, -248], sida: -1 }];
const LUT = 0.17; // så mycket de lutar

export function rekordet(G) {
  const { THREE, V, folk, nu, sp, slump, MU, SM, Bk, St, L, B } = G; const R = L.los.rad; const TJ = L.los.tjock; const andra = (o1) => folk.filter((x) => x !== o1);
  const RE = { fas: null, vem: null, gick: null, nasta: slump(20, 60), t: 0, hejar: null, skivor: [] };
  const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  for (const w of VAGG) { const m = G.stilla ? null : L.los.ny(KG); const pl = { w, m, lage: 'vagg', hos: null, C: V(w.x, R * Math.cos(LUT), w.z), q: Q(-LUT, -Math.PI / 2, 0) }; pl.q0 = pl.q.clone(); pl.C0 = pl.C.clone(); RE.skivor.push(pl); }
  const X0 = L.los.ut + TJ / 2 + 0.6; const X1 = 180; // var skivan sitter på stången, och utanför ändan
  const pagar = () => RE.fas != null;

  // ---------- skivan i händerna ----------

  // så bär man den: framför magen, med en hand på var sida
  const BAR = (p, F) => [0, 1].map((i) => ({ hand: 'grepp', l: 1, p: G.ur(p, sp(i) * R, F.torso * 0.36, F.depth + 9), y: V(0, 1, 0), z: V(sp(i) * 0.75, 0, -0.7), pole: V(sp(i), -0.6, -0.4) }));
  const barpunkt = (o1, P) => V(0, o1.F.torso * 0.36 + 3, o1.F.depth + 9).applyQuaternion(P.q).add(P.h);
  const yaw = (vr) => { const q = Q(0, vr - Math.PI / 2, 0); return q; };
  const narmast = (q, mot) => (Math.abs(q.dot(mot)) >= Math.SQRT1_2 ? q : q.clone().multiply(Q(0, Math.PI, 0))); // (en skiva är likadan från båda hållen)
  // Står med händerna på skivan i punkten C. n: hur djupt hen böjer sig, b: hur nära händerna är (0: hängande), lut
  function tar(o1, C, n, b, lut = 0) {
    const F = o1.F; const p = G.staende(o1); p.hoft[0] -= F.legs * 0.4 * n; p.hoft[1] -= 15 * n; p.lut += 0.66 * n + lut; p.huvud[0] -= 0.34 * n + 0.5 * lut; p.kna = [V(-0.55, 0.1, 1), V(0.55, 0.1, 1)];
    const P = G.kopia(G.star(o1, G.HANG, 0, o1, p)); o1.lag = null; const c = Math.cos(o1.vr); const s = Math.sin(o1.vr); const k = typeof C === 'function' ? C(P) : C;
    P.a.forEach((a, i) => {
      const q = G.handQ(V(0, 1, 0), V(sp(i) * 0.75 * c - 0.7 * s, 0, -sp(i) * 0.75 * s - 0.7 * c)); const till = V(k.x + sp(i) * R * c, k.y, k.z - sp(i) * R * s); const ut = 10 * Math.sin(Math.PI * b);
      const led = V(0, -F.arm * 0.3, 3.2 + F.arm * 1.2); const w0 = a.led.clone().applyQuaternion(a.q).add(a.p); const w1 = led.clone().applyQuaternion(q).add(till); const grepp = b > 0.55; const w = w0.lerp(w1, b); w.x += sp(i) * ut * c; w.z -= sp(i) * ut * s;
      a.q = a.q.clone().slerp(q, b); if (grepp) { a.t = 'grepp'; a.led = led; } a.p = w.sub(a.led.clone().applyQuaternion(a.q)); a.l = lerp(a.l, 1, b); a.pole.lerp(V(sp(i) * c - 0.4 * s, -0.6, -sp(i) * s - 0.4 * c), b).normalize();
    });
    return P;
  }
  // (lastar: står böjd över en skiva, och ingen går för nära)
  const gor = function* (tid, f) { for (let u = 0; u < 1;) { u = Math.min(1, u + G.dt() / tid); f(u); yield; } };
  // Upp från väggen, och ner igen
  function* lyfter(...x) { x[0].lastar = true; try { yield* lyfter1(...x); } finally { x[0].lastar = false; } }
  function* skjuter(...x) { x[0].lastar = true; try { yield* skjuter1(...x); } finally { x[0].lastar = false; } }
  function* lyfter1(o1, pl, upp) {
    const fr = pl.C0; const q0 = pl.q0;
    if (upp) { yield* gor(0.95, (u) => { o1.P = tar(o1, fr, mj(u), mj((u - 0.15) / 0.85)); }); pl.lage = 'hand'; pl.hos = o1; }
    const q1 = narmast(yaw(o1.vr), q0);
    yield* gor(1.15, (u) => { const w = mj(upp ? u : 1 - u); o1.P = tar(o1, (P) => { const c = barpunkt(o1, P).lerp(fr, 1 - w); c.y += 5 * Math.sin(Math.PI * w); pl.C.copy(c); return c; }, 1 - w, 1); pl.q.copy(q0).slerp(q1, w); });
    if (!upp) { pl.lage = 'vagg'; pl.hos = null; pl.C.copy(fr); pl.q.copy(q0); yield* gor(0.9, (u) => { o1.P = tar(o1, fr, 1 - mj(u), 1 - mj(u * 1.25)); }); }
  }
  // stångens ända i rummet: x från mitten
  const pa = (x) => { const [a, b] = G.lokalt(B, x, St.z); return V(a, St.y, b); };
  const plats = (s) => { const [x, z] = G.lokalt(B, s * (X1 + 46), B.krok.z); return { x, z, vr: B.vr - (s * Math.PI) / 2 }; };
  // På stången, och av den igen
  function* skjuter1(o1, pl, dit) {
    const s = pl.w.sida; const q1 = narmast(Q(0, B.vr, 0), yaw(o1.vr)); const q0 = yaw(o1.vr); const ute = pa(s * X1); const inne = pa(s * X0);
    const hand = (w) => tar(o1, (P) => { const c = barpunkt(o1, P).lerp(ute, w); pl.C.copy(c); return c; }, 0, 1, 0.1 * w); const pastang = (w) => { o1.P = tar(o1, pl.C.copy(ute).lerp(inne, w).clone(), 0, 1, 0.1 + 0.2 * w); };
    if (!dit) { yield* gor(0.8, (u) => { o1.P = tar(o1, inne, 0, mj(u), 0.3 * mj(u)); }); av(pl, o1); yield* gor(0.75, (u) => pastang(1 - mj(u))); }
    yield* gor(0.85, (u) => { const w = mj(dit ? u : 1 - u); o1.P = hand(w); pl.q.copy(q0).slerp(narmast(q1, q0), w); });
    if (dit) { yield* gor(0.8, (u) => pastang(mj(u))); fast(pl); G.klang(); yield* gor(0.7, (u) => { o1.P = tar(o1, inne, 0, 1 - mj(u), 0.3 * (1 - mj(u))); }); }
  }
  function fast(pl) { pl.lage = 'pa'; pl.hos = null; }
  function av(pl, o1) { pl.lage = 'hand'; pl.hos = o1; }
  const barande = { arm: BAR, u: () => 0 };

  // ---------- turerna ----------

  // blir det ett rekordförsök när hen lägger sig i bänken nu? (RE.prov: varje gång, bara när man prövar)
  function nar(o1) {
    if (G.stilla || pagar() || !MU.hors() || MU.sedan() < 25 || nu() < RE.nasta || o1.bad || MU.ogillar(o1) || !G.lugnt() || folk.some((x) => x.slut > 0.3 || x.vill || x.bad)) return false;
    if (!RE.prov && slump() > (MU.gillar(o1) ? 0.6 : 0.28)) { RE.nasta = nu() + slump(40, 90); return false; }
    Object.assign(RE, { fas: 'lastar', vem: o1, gick: null, t: nu(), hejar: null, framme: false }); return true;
  }
  const lastat = () => RE.skivor.every((x) => x.lage === 'pa');
  // hämtar skiva i och skjuter på den. Kommer skulden emellan innan hen har tagit den blir det inget
  function* lasta(o1, i) { try { yield* lastar(o1, i); } finally { o1.upptar = null; } }
  // (upptar: där hen ska stå, vid väggen och vid stången, ställer sig ingen annan så länge)
  const tarPlats = (o1, pl) => { const S = plats(pl.w.sida); o1.upptar = [pl.w.st, [S.x, S.z]]; };
  function* lastar(o1, i) {
    const pl = RE.skivor[i]; const stopp = () => G.avbryt(o1) || !MU.hors() && pl.lage === 'vagg'; if (pl.lage !== 'vagg' || stopp()) return; const [x, z] = pl.w.st;
    // (den andra väntar tills det är fritt framför skivorna)
    if (i) yield* G.hall(o1, () => { o1.blick = G.huvudet(RE.vem); return G.star(o1); }, () => stopp() || RE.skivor[0].lage === 'pa' || (RE.skivor[0].lage === 'hand' && Math.hypot(RE.vem.x - x, RE.vem.z - z) > 170));
    o1.blick = null; if (stopp()) return; tarPlats(o1, pl); yield* G.ga(o1, [...G.vag(o1, 'r4'), [x, z]], 2.75, pl.C0); o1.var = 'runda'; if (stopp()) return;
    yield* lyfter(o1, pl, true); const S = plats(pl.w.sida); yield* G.ga(o1, [...G.vag(o1, pl.w.sida > 0 ? 'r2' : 'v2'), [S.x, S.z]], S.vr, V(...pa(pl.w.sida * X0).toArray()), barande); o1.var = 'runda';
    yield* skjuter(o1, pl, true); o1.blick = null;
  }
  // De som ska tillbaka till väggen: de två som är lediga, en i taget
  const kvar = () => RE.skivor.find((x) => x.lage === 'pa' && !x.tas);
  const plockar = (o1) => RE.fas === 'plockar' && Boolean(kvar()) && o1.slut < 0.5 && !o1.vill && !folk.some((x) => x !== o1 && x.plockar) && !Bk.pressar && !G.utslagen();
  function* plocka(o1) {
    const pl = kvar(); pl.tas = true; o1.plockar = true; tarPlats(o1, pl); G.slapp(o1); const S = plats(pl.w.sida);
    try {
      yield* G.ga(o1, [...G.vag(o1, pl.w.sida > 0 ? 'r2' : 'v2'), [S.x, S.z]], S.vr, V(...pa(pl.w.sida * X0).toArray())); o1.var = 'runda'; if (G.avbryt(o1)) return;
      yield* skjuter(o1, pl, false); const [x, z] = pl.w.st; yield* G.ga(o1, [...G.vag(o1, 'r4'), [x, z]], 2.75, pl.C0, barande); o1.var = 'runda'; yield* lyfter(o1, pl, false);
    } finally { pl.tas = false; o1.plockar = false; o1.upptar = null; }
    if (!G.avbryt(o1)) yield* G.bort(o1);
  }

  // Står o1 där den som bär ska fram? Då flyttar hen på sig (rum-gym.js), annars väntar de på varandra.
  const intill = (o1, v) => v.some((b, i) => { const a = i ? v[i - 1] : b; const [dx, dz] = [b[0] - a[0], b[1] - a[1]]; const u = kl(((o1.x - a[0]) * dx + (o1.z - a[1]) * dz) / Math.max(1, dx * dx + dz * dz)); return Math.hypot(a[0] + dx * u - o1.x, a[1] + dz * u - o1.z) < 84; });
  const iGangen = (o1) => pagar() && !o1.vill && folk.some((x) => x !== o1 && (x.plockar || (RE.fas === 'lastar' && (x === RE.vem || x === Bk.passar))) && (x.vantar || (x.star && x.vart)) && intill(o1, x.vantar || x.kvar()));

  // ---------- setet ----------

  // få, långsamma och tunga (U: rum-gym-pass.js)
  function upplagg(U) { if (RE.fas !== 'lastar' || !lastat()) { if (RE.fas === 'lastar') RE.fas = RE.skivor.some((x) => x.lage !== 'vagg') ? 'plockar' : null; return U; } RE.fas = 'lyfter'; return { ...U, antal: 3, fast: true, korta: 0, ner: U.ner * 1.12, upp: U.upp * 1.3, botten: 0.05, topp: 0.5, tr: (n) => 0.5 + 0.17 * n }; }
  const iGang = () => RE.fas === 'lyfter';
  // (hen väntar med att lägga sig tills alla är på plats, men inte hur länge som helst)
  const vantar = (s) => RE.fas === 'lastar' && lastat() && !RE.framme && s < 24;
  // Den sista: stången är nere vid bröstet. Den går upp till hälften, står nästan still, och går sedan hela vägen, så länge det låter
  function* sista(o1, { N, T, NICK, fas }) {
    Bk.fas = 'fast'; Bk.hjalp = 0; const nk = o1.nick || NICK; const lang = slump(6.2, 7.8); let u = 0; const kurva = (x) => 0.44 * mjuk(x / 0.2) + 0.1 * kl((x - 0.16) / 0.54) + 0.46 * mj((x - 0.64) / 0.36); const y0 = St.y; const z0 = St.z; o1.minNu = 'kamp'; RE.gick = null;
    const vag = (d, h) => { St.snett += ((0.024 * gung(nu() * 3.4 + fas) + 0.005) * h - St.snett) * (1 - Math.exp(-d * 8)); o1.bryg += (h - o1.bryg) * (1 - Math.exp(-d * 5)); };
    while (u < 1 && MU.hors() && !G.avbryt(o1)) {
      const d = G.dt(); u = Math.min(1, u + d / lang); const e = kurva(u); const tungt = mjuk(u / 0.2) * (1 - mjuk((u - 0.8) / 0.2)); St.y = lerp(y0, T, e) + 1.15 * darr(nu(), fas) * tungt; St.z = lerp(z0, -38, mjuk(e * 1.3)); vag(d, tungt); o1.nick = nk + 0.17 * tungt; o1.flas = Math.min(1, o1.flas + d * 0.1);
      o1.minNu = tungt > 0.8 && u > 0.42 ? 'vral' : 'kamp'; o1.P = G.ligger(o1, { stang: true, nick: o1.nick }); yield;
    }
    RE.gick = u >= 1; if (RE.gick) { o1.nick = 0; o1.minNu = 'pust'; return; }
    // Tyst: armarna viker sig, och den som passar tar emot
    if (!MU.hors()) MU.anklagar(0.9, 3.4);
    o1.minNu = 'flam'; let v1 = 0; const n1 = o1.nick; let s = 0; const botten = Math.max(N + 3, St.y - 17);
    while (St.y > botten + 0.3 && s < 1.6) { const d = G.dt(); s += d; const h = kl((s - 0.3) / 0.5); v1 += (lerp(26, 3, h) - v1) * (1 - Math.exp(-d * 5)); St.y = Math.max(botten, St.y - v1 * d + 0.5 * darr(nu(), fas) * d * 20 * (1 - h)); vag(d, 1); if (s > 0.28) Bk.hjalp = Math.min(1, Bk.hjalp + d / 0.3); Bk.ryck = Math.sin(Math.PI * kl((s - 0.3) / 0.6)) ** 2; o1.P = G.ligger(o1, { stang: true, nick: n1 }); yield; }
    const y1 = St.y; const z1 = St.z; const s1 = St.snett; for (let w = 0; w < 1;) { w = Math.min(1, w + G.dt() / 2.3); const e = mjuk(w ** 1.1); Bk.hjalp = 1; Bk.ryck = 0.5 * Math.sin(Math.PI * w); St.y = lerp(y1, T, e) + 0.7 * darr(nu(), fas) * (1 - w); St.z = lerp(z1, -38, e); St.snett = s1 * (1 - e); o1.bryg = 1 - e; o1.nick = lerp(n1, nk, e); o1.P = G.ligger(o1, { stang: true, nick: o1.nick }); yield; }
    o1.nick = 0; Bk.ryck = 0;
  }
  // stången hänger igen, och hen sitter upp
  function klart(o1) {
    if (!pagar() || RE.vem !== o1) return; const gjort = RE.fas === 'lyfter'; if (RE.fas !== 'plockar') RE.fas = RE.skivor.some((x) => x.lage !== 'vagg') ? 'plockar' : null; RE.nasta = nu() + slump(...GLES); if (!gjort) return;
    if (RE.gick) { MU.visar(o1, slump() < 0.5 ? 'horn' : 'pump', 0.4); } else if (RE.gick === false && !MU.hors()) MU.anklagar(0.2, 4.2);
  }

  // ---------- den tredje ----------

  const hejas = (o1) => (RE.fas === 'lastar' || RE.fas === 'lyfter') && RE.vem !== o1 && Bk.passar != null && Bk.passar !== o1 && !G.avbryt(o1) && (RE.fas === 'lyfter' || RE.skivor[0].lage === 'pa') && !['hem', 'klar', 'ledig'].includes(Bk.fas);
  function* hejar(o1) {
    G.slapp(o1); RE.hejar = o1; yield* G.ga(o1, [...G.vag(o1, 'hejaH'), [156, 2]], 1.42, V(B.x, 90, B.z)); o1.var = 'runda'; RE.framme = true; const f = slump(0.9, 1.1); let ut = 0; let forra = null;
    const slut = () => !hejas(o1) && !(RE.vem === Bk.pressar && Bk.fas === 'hem'); const P = () => { const d = G.dt(); const mal = Bk.fas === 'fast' ? 1 : Bk.fas === 'pressar' ? 0.55 : 0; ut += (mal - ut) * (1 - Math.exp(-d * 3)); o1.blick = V(...G.huvudet(RE.vem).toArray()); o1.minNu = RE.gick === false ? 'bas' : ut > 0.75 ? 'fokus' : 'bas'; return null; };
    // (först med armarna i sidan, och när det börjar med nävarna i takt)
    yield* G.hall(o1, () => { P(); return G.star(o1, G.HOFT); }, () => ut > 0.12 || slut());
    if (!slut()) { const st = () => { P(); return G.star(o1, G.PEPP, ut * slaget(MU.hors() ? MU.fas(o1) : nu() * 2 * f, 1.3)); }; yield* G.blanda(o1, st, 0.6); yield* G.hall(o1, st, () => slut() || RE.gick != null); }
    forra = RE.gick; yield* G.blanda(o1, () => { P(); return G.star(o1); }, 0.6); if (forra) { o1.minNu = 'skratt'; MU.visar(o1, 'pump', 0); } yield* G.hall(o1, () => { o1.blick = G.huvudet(RE.vem || o1); return G.star(o1); }, (s) => s > 3.2 || slut() && s > 1.2);
    o1.minNu = 'bas'; o1.blick = null; RE.hejar = null;
  }

  // Skivorna där de är just nu, efter att alla har rört sig
  const v1 = V(0, 0, 0);
  function stall(stang) {
    for (const pl of RE.skivor) {
      if (!pl.m) continue; const g = pl.lage === 'pa' ? stang : L.ror; if (pl.m.parent !== g) g.add(pl.m);
      if (pl.lage === 'pa') { pl.m.position.set(pl.w.sida * X0, 0, 0); pl.m.quaternion.identity(); continue; }
      // (på väg: mitt emellan händerna)
      if (pl.lage === 'hand' && pl.hos.vart) { const P = pl.hos.P; v1.copy(P.a[0].p).add(P.a[1].p).multiplyScalar(0.5); pl.C.copy(v1); pl.q.copy(yaw(pl.hos.vr)); }
      pl.m.position.copy(pl.C); pl.m.quaternion.copy(pl.q);
    }
  }
  function steg() { if (RE.fas === 'plockar' && RE.skivor.every((x) => x.lage === 'vagg')) RE.fas = null; if (RE.fas === 'lastar' && Bk.pressar !== RE.vem) RE.fas = RE.skivor.some((x) => x.lage !== 'vagg') ? 'plockar' : null; }

  return { nar, lasta, upplagg, sista, klart, hejas, hejar, plockar, plocka, iGangen, steg, stall, pagar, lyfter: iGang, vantar, RE };
}
