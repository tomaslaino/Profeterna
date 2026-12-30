// Sömnen i gymmet (rum-gym.js): mellan 22.30 och sju sover gänget där de blev av, som i affären. Var och en på sitt sätt,
// aldrig två likadant, och olika från besök till besök:
//
//   rygg       på rygg med öppen mun, ett knä i vädret och ena armen utslängd     mage      på mage med kinden i golvet
//   sida       hopkrupen på sidan med händerna under kinden                       rumpan    på knä med rumpan i vädret
//   knan       sitter med armarna om knäna och kinden på dem                      vagg      sitter mot väggen med benen rakt ut
//   nick       sitter på bänken, sjunker åt sidan och rycker till                 kant      på knä med huvudet på bänken
//   stangen    står på pallen och hänger över stången                             lyftet    somnade mitt i lyftet
//   sacken     står och kramar boxningssäcken (bara i datorn)
//
// Den som ligger på golvet vänder sig ibland. Ett klick och hen lyfter på huvudet, tittar på en och somnar om. Musiken, ett
// tryck på tavlan eller er stång väcker alla, och de somnar igen när det har varit lugnt en stund (VAKEN).
//
// Ställningarna är i platsens axlar (S: x, z och vr) och byggs av höften, åt vilket håll bålen pekar (upp) och är vänd
// (fram), och detsamma för huvudet, fötterna och händerna (bygg). Huvudena är större än bålen är tjock, så huvudet lyfts
// alltid så mycket att det ligger på det som är under det (golv i huvudet), och nacken får följa med.
//
//   somn(G) → { somnig(), sov(o1), vack(o1), steg(d), brostet(o1) }: somnig: det är natt och inget håller dem vakna, sov: hela
//   natten för en (liv i rum-gym.js), vack: ett klick → om hen sov, steg före gängets ställningar

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const PI = Math.PI;

const VAKEN = 75; // så länge är de uppe sedan något väckte dem
const TAKT = { dl: 1 / 4.6, dt: 1 / 3.6, dj: 1 / 5.4 }; // andetag i sekunden (SOVTAKT i rum-3d.js: DT snarkar)
const ZSTOR = { dl: 30, dt: 38, dj: 34 }; // och z:ana, efter hur djupt de sover

// Ställningarna: var de går att göra (PLATSER), och hur hen kommer ner i dem från stående.
const SORTER = {
  rygg: { var: 'golv', via: 'golvsitt' }, sida: { var: 'golv', via: 'golvsitt' }, mage: { var: 'golv', via: 'fyra' }, rumpan: { var: 'golv', via: 'fyra' },
  knan: { var: 'sitt' }, vagg: { var: 'vagg' }, nick: { var: 'bank' }, kant: { var: 'kant' }, stangen: { var: 'stang' }, lyftet: { var: 'tredje' }, sacken: { var: 'sack' },
};
const VANDER = { rygg: ['sida'], sida: ['rygg', 'mage'], mage: ['sida'] }; // (så vänder de sig)
// Platserna. nod: punkten i nätet (NAT i rum-gym-ihop.js) man går till först. s: åt vilket håll huvudet är. id: bara en
// i taget på samma ställe.
const PLATSER = {
  dator: {
    golv: [{ id: 'mitt', x: -30, z: 186, nod: 'matta', s: 1 }, { id: 'mitt', x: 14, z: 186, nod: 'matta', s: -1 }, { id: 'v', x: -372, z: 262, nod: 'rep', s: 1 }, { id: 'h', x: 400, z: 236, nod: 'vilaH', s: -1 }],
    sitt: [{ id: 'mitt', x: 0, z: 170, nod: 'matta', vr: -0.35 }, { id: 'v', x: -330, z: 236, nod: 'rep', vr: 0.42 }, { id: 'h', x: 392, z: 226, nod: 'vilaF', vr: -0.45 }],
    vagg: [{ id: 'vagg', x: -316, z: -298, nod: 'sten', vr: 0.12, s: -1 }, { id: 'vagg', x: 150, z: -290, nod: 'h1', vr: -0.05, s: -1 }],
    bank: [{ id: 'bank', nod: 'bank' }], kant: [{ id: 'bank', nod: 'v3', s: 1 }], stang: [{ id: 'bank', nod: 'pass' }], tredje: [{ id: 'tredje', nod: 'tredje', s: 1 }], sack: [{ id: 'sack', nod: 'h2', s: -1 }],
  },
  tel: {
    golv: [{ id: 'mitt', x: -44, z: 262, nod: 'matta', s: 1 }, { id: 'mitt', x: 44, z: 262, nod: 'matta', s: -1 }],
    sitt: [{ id: 'mitt', x: 0, z: 236, nod: 'matta', vr: -0.3 }, { id: 'tredje', x: -142, z: 56, nod: 'hejaV', vr: 0.35 }],
    vagg: [], bank: [{ id: 'bank', nod: 'bank', s: 1 }], kant: [{ id: 'bank', nod: 'v3', s: 1 }], stang: [{ id: 'bank', nod: 'pass' }], tredje: [{ id: 'tredje', nod: 'tredje', s: -1 }], sack: [],
  },
};

export function somn(G) {
  const { THREE, V, E, MATT, TEL, folk, SK, TR, sp, handQ, slump, golv, lokalt, blanda, hall, ga, star, andas, marklyft, plocka, plats, TU, SA, IH, stilla, MOT_EN } = G;
  const B = MATT.bank; const nu = G.nu; const PL = PLATSER[TEL ? 'tel' : 'dator'];
  const Q = () => new THREE.Quaternion(); const NOLL = V(0, 0, 0); const UPP = V(0, 1, 0);

  // ---------- ställningarna ----------

  // Ett läge i rummet ur två riktningar: y och z (z rätas upp mot y)
  const bas = (y, z) => handQ(y, z);
  // S: platsen, F: figuren. b: { h: höften, upp, fram, fot: [{ p, upp, ta }], kn: knäna åt, arm: [{ p, y, z, pole, l, t }],
  // hj: hjässan åt, an: ansiktet åt, under: höjden på det huvudet vilar på (null: på nacken) }, allt i platsens axlar.
  function bygg(o1, S, b) {
    const Y = E(0, S.vr || 0, 0); const G0 = S.y || 0; const F = o1.F;
    const w = (a) => a.clone().applyQuaternion(Y).add(V(S.x, G0, S.z)); const d = (a) => a.clone().applyQuaternion(Y);
    const h = w(b.h); const q = bas(d(b.upp), d(b.fram));
    const P = {
      h, q, qb: b.qb ? bas(d(b.qb[0]), d(b.qb[1])) : q.clone(), bx: [0, 0, b.ax || 0], hu: Q(),
      f: b.fot.map((f) => ({ p: w(f.p), q: bas(d(f.upp), d(f.ta)) })), kn: b.kn.map(d),
      a: b.arm.map((a) => ({ p: w(a.p), q: bas(d(a.y), d(a.z)), pole: d(a.pole).normalize(), t: a.t || 'vila', l: a.l || F.al, led: NOLL })),
    };
    P.hu = huvudet(o1, P, d(b.hj), d(b.an), b.under == null ? null : G0 + b.under);
    return P;
  }
  // Huvudet: hjässan åt hj och ansiktet åt an (i rummet), lyft tills det ligger på underlaget. → hur det sitter på bålen
  const X = V(0, 0, 0); const HJ = V(0, 0, 0); const AN = V(0, 0, 0);
  function huvudet(o1, P, hj, an, under) {
    const { g, F } = o1; const H = F.head; const m = g.hc.position.y; const ny = V(0, g.hg.position.y, 0).applyQuaternion(P.q).y + P.h.y + 3;
    HJ.copy(hj).normalize();
    for (let i = 0; i < 90; i++) {
      AN.copy(an).addScaledVector(HJ, -an.dot(HJ)).normalize(); X.crossVectors(HJ, AN);
      if (under == null || ny + m * HJ.y - Math.hypot(H.rx * X.y, H.ry * HJ.y, H.rz * AN.y) >= under) break;
      HJ.y += 0.025; HJ.normalize();
    }
    const q = bas(HJ, AN);
    // (vak: lyfter på huvudet och tittar på en)
    const vak = mjuk(o1.vak || 0);
    if (vak) { const c = V(0, g.hg.position.y, 0).applyQuaternion(P.q).add(P.h); X.copy(HJ).setY(HJ.y + 0.55).addScaledVector(UPP, 0.35 * (1 - Math.abs(HJ.y))).normalize(); q.slerp(bas(X.clone(), AN.copy(MOT_EN).sub(c).normalize()), 0.9 * vak); }
    return P.q.clone().invert().multiply(q);
  }
  // Ett ben: k: höften böjd framåt, v: knät böjt, ut: åt sidan (i kroppens axlar). y: så högt ligger foten, om den ligger.
  function ben(o1, b, j, k, v, ut = 0, y = null, slapp = 0.7) {
    const F = o1.F; const q = bas(b.upp, b.fram); const d = (x, y1, z) => V(x, y1, z).applyQuaternion(q);
    const r = (a) => d(sp(j) * Math.sin(ut) * Math.cos(a), -Math.cos(a) * Math.cos(ut), Math.sin(a)); // (0: rakt ner längs kroppen)
    const H = d(sp(j) * F.w * 0.4, -4, 0).add(b.h); H.y += 4; const vad = r(k - v); const lar = r(k);
    const K = H.clone().addScaledVector(lar, o1.th); const A = K.clone().addScaledVector(vad, o1.sh * 0.985); if (y != null) A.y = y;
    const ta = r(k - v + PI / 2); const upp = vad.clone().multiplyScalar(-Math.cos(slapp)).addScaledVector(ta, Math.sin(slapp)); ta.multiplyScalar(Math.cos(slapp)).addScaledVector(vad, Math.sin(slapp));
    const pol = K.sub(H.clone().add(A).multiplyScalar(0.5)); if (pol.length() < 1) pol.copy(b.fram);
    return { f: { p: A, upp, ta }, kn: pol.normalize() };
  }
  const benen = (o1, b, l) => { const r = l.map((x, j) => ben(o1, b, j, ...x)); b.fot = r.map((x) => x.f); b.kn = r.map((x) => x.kn); return b; };

  // På golvet, med huvudet åt s (1: åt höger). fi: hur långt hen har rullat mot en, 0 på rygg, en kvarts varv på sidan, ett
  // halvt på mage. x: längs kroppen från höften mot huvudet, z: mot en.
  function grund(o1, s, fi) {
    const F = o1.F; const a = andas(o1); const h = Math.hypot(F.w * 0.86 * Math.sin(fi), F.depth * 0.84 * Math.cos(fi)) + 0.7 * a;
    return { b: { h: V(0, h, 0), upp: V(s, 0.02, 0), fram: V(0, Math.cos(fi), Math.sin(fi)), ax: 0.8 * a, under: 0 }, F, a, h, T: F.torso, W: (x, y, z) => V(s * x, y, z) };
  }
  const langs = (o1) => (o1.th + o1.sh) * 0.62; // (så långt fram står fötterna när hen sitter på golvet)
  const KNA = 10; // och så långt framför höften knäna när hen står på dem
  const knafot = (o1, s, z) => [0, 1].map((j) => ({ p: V(s * (KNA - o1.sh * 0.98), 8, z(j) * o1.F.w * 0.42), upp: V(s, 0.02, 0), ta: V(-s * 0.35, -1, 0) }));
  // bredvid bänken: höften (hy, hx), knäna (kx) och ryggen (v), räknat från bänkens mitt
  function kantmatt(o1) { const hg = o1.g.hg.position.y; const hy = 27; const v = Math.acos(kl((B.y + 52 - hy - 3) / hg, 0.2, 0.95)); const hx = 40 + Math.sin(v) * hg; return { hy, hx, v, z0: 20, kx: Math.max(39, hx - o1.th * 0.95) }; }
  // mot säcken: nacken (nx), hur mycket hen lutar (psi) och fötterna (fx), räknat från säckens mitt
  function sackmatt(o1) { const M = MATT.sack; const hg = o1.g.hg.position.y; const nx = 36 + o1.F.head.rx + 7; const psi = 0.26; return { nx, psi, fx: nx + Math.sin(psi) * (hg + o1.hoft - 13), S: { x: M.x, z: M.z, y: 0, vr: 0 } }; }
  // vilken arm och vilket ben som är närmast en på rygg (och underst på sidan)
  const nara = (s) => (s > 0 ? 1 : 0); const par = (s, n, f) => (s > 0 ? [f, n] : [n, f]);
  const ST = {
    rygg(o1, q) {
      const s = q.s; const { b, F, a, h, T, W } = grund(o1, s, 0.2); const dr = q.dr || 0;
      const l = [[[-0.02, 0.05, 0.1, 12, 0.35], [0.95 + 0.03 * a, 1.95, 0.05, 13, 0]], [[0.02, 0.05, 0.22, 11, 0.45], [0.02, 0.06, 0.26, 11, 0.45]], [[1.02, 1.98, 0.06, 13, 0], [-0.02, 0.06, 0.16, 12, 0.4]]][q.v % 3];
      benen(o1, b, par(s, l[0], l[1]));
      // (den bortre handen på magen, som går upp och ner; den närmaste utslängd med handflatan upp)
      const mage = { p: W(T * 0.42, h + F.depth + 5 + 1.6 * a, -3 + 9 * dr), y: V(-s * 0.35, -0.12, 0.93), z: V(0, 1, 0.15), pole: V(-s * 0.4, 0.5, -1) };
      const ut = q.v % 2 ? { p: W(T + 34, 8, F.w + 30), y: V(s * 0.8, -0.05, 0.6), z: V(0, -1, 0), pole: V(-s * 0.4, 0.2, 1) } : { p: W(T * 0.52, 8, F.w + 58), y: V(-s * 0.3, -0.05, 0.95), z: V(0, -1, 0.1), pole: V(s, 0.1, 0.2) };
      b.arm = par(s, ut, mage); b.hj = V(s, 0.1, -0.1); b.an = V(0.1 * s * (q.k || 0), 0.8 + 0.03 * a, 0.72);
      return bygg(o1, q.S, b);
    },
    sida(o1, q) {
      const s = q.s; const { b, F, a, T, W } = grund(o1, s, 1.42); const dr = q.dr || 0; const hop = o1.k === 'dj' ? 0.25 : 0;
      benen(o1, b, par(s, [1.0 + hop, 1.6 + hop, 0, 10, 0.5], [1.22 + hop + 0.1 * dr, 1.72 + hop + 0.25 * dr, 0.12, 21, 0.5]));
      const nz = F.head.rz; const hx = o1.g.hg.position.y + 46;
      const under = { p: W(hx - 26, 6.5, nz * 0.62), y: V(s, 0.02, -0.12), z: V(0, -1, 0.1), pole: V(-s * 0.35, 0.1, 1) };
      const over = q.v % 2 ? { p: W(hx - 30, 15, nz * 0.7), y: V(s, 0, -0.16), z: V(0, 0.9, 0.5), pole: V(-s * 0.5, 0.5, 0.9) } : { p: W(T * 0.36, 9, F.depth + 44), y: V(s * 0.45, -0.12, 0.9), z: V(0, 1, 0.1), pole: V(-s * 0.7, 0.6, 0.4) };
      b.arm = par(s, under, over); b.hj = V(s, 0, 0.02); b.an = V(0.02 * s, 0.1, 1); b.under = 9; void a;
      return bygg(o1, q.S, b);
    },
    mage(o1, q) {
      const s = q.s; const { b, F, T, W } = grund(o1, s, 2.98); const dr = q.dr || 0; const L1 = o1.th + o1.sh;
      // (det närmaste benet uppdraget åt sidan, som en groda; på mage är det den andra sidan av kroppen som är närmast en)
      const rak = { f: { p: W(-L1 * 0.97, 10, -F.w * 0.5), upp: V(s, 0.12, 0), ta: V(-s * 0.2, -1, -0.2) }, kn: V(0, -0.2, -1) };
      const upp = { f: { p: W(-L1 * 0.5 - 6 * dr, 10, F.w * 0.72), upp: V(s * 0.72, 0.1, 0.5), ta: V(-s * 0.35, -0.25, 0.9) }, kn: V(s * 0.3, 0.05, 1) };
      const l = par(s, rak, upp); b.fot = l.map((x) => x.f); b.kn = l.map((x) => x.kn);
      const langs = { p: W(0, 8, -F.w - 14), y: V(-s, 0, -0.1), z: V(0, -1, 0), pole: V(0, 0.4, -1) };
      const vid = q.v % 2 ? { p: W(T + 58, 7, F.w + 34), y: V(s, 0, -0.35), z: V(0, 1, 0), pole: V(-s * 0.7, 0.2, 1) } : { p: W(-2, 8, F.w + 22), y: V(-s, 0, 0.12), z: V(0, -1, 0), pole: V(0, 0.4, 1) };
      b.arm = par(s, langs, vid); b.hj = V(s, 0, 0.12); b.an = V(-0.12 * s, 0.12, 1);
      return bygg(o1, q.S, b);
    },
    // På knä, bröstet i golvet och armarna bakåt längs sidorna, som ett litet barn
    rumpan(o1, q) {
      const s = q.s; const F = o1.F; const a = andas(o1); const hy = o1.th * 0.96 + 7 + 1.2 * a; const v = Math.asin(kl((hy - F.depth * 0.8) / (F.torso - 10), -0.9, 0.9)); const W = (x, y, z) => V(s * x, y, z);
      const b = { h: W(0, hy, 0), upp: V(s * Math.cos(v), -Math.sin(v), 0), fram: V(-s * Math.sin(v), -Math.cos(v), 0), ax: 0.8 * a, under: 0 };
      b.fot = knafot(o1, s, (j) => -s * sp(j)); b.kn = [V(s, -0.5, 0), V(s, -0.5, 0)];
      b.arm = [0, 1].map((i) => { const z = (s > 0 ? -1 : 1) * sp(i); return { p: W(6, 7, z * (F.w + 12)), y: V(-s, 0, z * 0.12), z: V(0, -1, 0), pole: V(0, 0.35, z) }; });
      b.hj = V(s, 0, 0.06); b.an = V(-0.06 * s, 0.05, 1);
      return bygg(o1, q.S, b);
    },
    // Sitter på golvet med armarna om knäna och kinden på dem
    knan(o1, q) {
      const F = o1.F; const a = andas(o1); const s = q.s; const lut = 0.62 + 0.03 * a; const L1 = o1.th + o1.sh; const fz = L1 * 0.62;
      const b = { h: V(0, 16, 0), upp: V(0, Math.cos(lut), Math.sin(lut)), fram: V(0, -Math.sin(lut), Math.cos(lut)), qb: [V(0, 1, 0.1), V(0, -0.1, 1)], ax: a };
      b.fot = [0, 1].map((j) => ({ p: V(sp(j) * F.w * 0.34, 13, fz), upp: UPP, ta: V(sp(j) * 0.2, 0, 1) })); b.kn = [0, 1].map((j) => V(sp(j) * 0.12, 1, 0.35));
      const kn = V(0, 13, fz).multiplyScalar(0.5).add(V(0, Math.sqrt(Math.max(1, (L1 / 2) ** 2 - (fz / 2) ** 2)), 0));
      b.arm = [0, 1].map((i) => ({ p: V(-sp(i) * 2, kn.y - 13 - 7 * i, kn.z + 21 + 5 * i), y: V(-sp(i), -0.12, 0.1), z: V(0, 0.15, 1), pole: V(sp(i), -0.3, 0.1) }));
      b.hj = V(s, 0.4, 0.3); b.an = V(-0.12 * s, -0.12, 1); b.under = kn.y + 6 + 0.8 * a;
      return bygg(o1, q.S, b);
    },
    // Mot väggen, med benen rakt ut och huvudet på axeln
    vagg(o1, q) {
      const F = o1.F; const a = andas(o1); const s = q.s; const L1 = (o1.th + o1.sh) * 0.97; const lut = 0.13 + 0.012 * a;
      const b = { h: V(0, 16, 0), upp: V(0.07 * s, Math.cos(lut), Math.sin(lut)), fram: V(0, -Math.sin(lut), Math.cos(lut)), ax: 1.1 * a };
      b.fot = [0, 1].map((j) => ({ p: V(sp(j) * (F.w * 0.36 + 7), 11, L1), upp: V(0, 0.18, -1), ta: V(sp(j) * 0.55, 1, 0.3) })); b.kn = [0, 1].map((j) => V(sp(j) * 0.3, 1, 0));
      b.arm = [0, 1].map((i) => (i === nara(s) ? { p: V(sp(i) * 12, 31, 26), y: V(-sp(i) * 0.7, -0.15, 0.7), z: V(0, 1, 0.25), pole: V(sp(i), 0.2, -0.3) } : { p: V(sp(i) * (F.w + 15), 8, 22), y: V(sp(i) * 0.25, -0.05, 1), z: V(0, -1, 0.1), pole: V(sp(i), 0.3, -0.5) }));
      b.hj = V(0.5 * s, 0.86, 0.3 + 0.02 * a); b.an = V(-0.05 * s, -0.3 - 0.02 * a, 1);
      return bygg(o1, q.S, b);
    },
    // Sitter på bänken med armarna i kors och sjunker åt sidan (l: hur långt)
    nick(o1, q) {
      const F = o1.F; const a = andas(o1); const s = q.s; const l = q.l == null ? 0.5 : q.l; const v = s * (0.03 + 0.3 * l); const lut = 0.13 + 0.13 * l + 0.015 * a;
      const b = { h: V(0, B.y + 12, B.fram - 14), upp: V(Math.sin(v), Math.cos(v) * Math.cos(lut), Math.sin(lut)), fram: V(0, -Math.sin(lut), Math.cos(lut)), qb: [V(0.35 * v, 1, 0.06), V(0, -0.06, 1)], ax: 1.1 * a };
      b.fot = [0, 1].map((j) => ({ p: V(sp(j) * (F.w * 0.4 + 12), 13, B.fram + 24), upp: UPP, ta: V(sp(j) * 0.3, 0, 1) })); b.kn = [0, 1].map((j) => V(sp(j) * 0.5, 0.6, 1));
      const kq = bas(b.upp, b.fram); const T = (x, y, z) => V(x, y, z).applyQuaternion(kq);
      b.arm = [0, 1].map((i) => ({ p: T(-sp(i) * F.w * (i ? 0.34 : 0.4), F.torso * (i ? 0.52 : 0.42), F.depth + (i ? 18 : 7)).add(b.h), y: T(-sp(i), i ? 0.12 : 0.3, i ? -0.25 : -0.1), z: T(0, 0.2, 1), pole: T(sp(i) * 0.9, -0.8, 0.35) }));
      b.hj = V(Math.sin(v * 1.9), 1 - 0.2 * l, 0.2 + 0.24 * l); b.an = V(0, -0.24 - 0.3 * l, 1);
      return bygg(o1, { ...B, y: 0 }, b);
    },
    // På knä intill bänken med huvudet på armarna
    kant(o1, q) {
      const F = o1.F; const a = andas(o1); const s = -q.s; const { hy, hx, kx, v, z0 } = kantmatt(o1); const W = (x, y, z) => V(s * x, y, z0 + z);
      const b = { h: W(hx, hy + 0.6 * a, 0), upp: V(-s * Math.sin(v), Math.cos(v), 0), fram: V(-s * Math.cos(v), -Math.sin(v), 0), ax: a };
      const z = (j) => sp(j) * (s > 0 ? 1 : -1);
      b.fot = [0, 1].map((j) => ({ p: W(kx + o1.sh * 0.97, 9, z(j) * F.w * 0.36), upp: V(-s, 0.05, 0), ta: V(s * 0.3, -1, 0) })); b.kn = [V(-s, 0.1, 0), V(-s, 0.1, 0)];
      b.arm = [0, 1].map((i) => ({ p: W(i ? 6 : -8, B.y + 8 + 6 * i, -z(i) * 13), y: V(-s * 0.25, 0, -z(i)), z: V(0, 1, 0), pole: V(-s * 0.3, -0.1, z(i)) }));
      const c = Math.cos(B.vr); const sn = Math.sin(B.vr); b.hj = V(-s, 0.05, 0.05); b.an = V(-0.75 * sn, 0.02, 0.95 * c); b.under = B.y + 15 + 0.7 * a;
      return bygg(o1, { ...B, y: 0 }, b);
    },
    // Står på pallen och hänger över stången, med kinden på den
    stangen(o1, q) {
      const F = o1.F; const a = andas(o1); const s = q.s; const S = G.St; const hg = o1.g.hg.position.y; const nz = S.z - 30; const ny = S.y + 34; const hz = B.pass + 30; const y0 = B.pall;
      // (höften där både stången och fötterna räcker: benen böjs, eller ryggen fälls)
      const dz = nz - hz; const lut = Math.asin(kl(dz / hg, 0.3, 0.98)); const hy = Math.min(o1.hoft - 3, ny - y0 - 3 - Math.cos(lut) * hg);
      const b = { h: V(0, hy + 0.7 * a, hz), upp: V(0, Math.cos(lut), Math.sin(lut)), fram: V(0, -Math.sin(lut), Math.cos(lut)), qb: [V(0, 1, 0.3), V(0, -0.3, 1)], ax: a };
      b.fot = [0, 1].map((j) => ({ p: V(sp(j) * F.w * 0.5, 13, B.pass + 4 - 8 * (j ? 1 : 0)), upp: UPP, ta: V(sp(j) * 0.3, 0, 1) })); b.kn = [0, 1].map((j) => V(sp(j) * 0.35, 0, 1));
      b.arm = [0, 1].map((i) => ({ p: V(sp(i) * (F.w * 0.9 + 4 + 1.2 * a), S.y - y0 - F.b * 0.62, S.z + 15), y: V(-sp(i) * 0.05, -1, 0.12), z: V(sp(i) * 0.2, 0.1, 1), pole: V(sp(i) * 0.5, 0.75, 0.8), l: 0.94 }));
      b.hj = V(s, 0.42, 0.24); b.an = V(-0.15 * s, -0.12, 1); b.under = S.y - y0 + 3 + 0.6 * a;
      return bygg(o1, { ...B, y: y0 }, b);
    },
    // Somnade mitt i lyftet, med händerna kvar på stången (hantlarna i telefonen)
    lyftet(o1, q) {
      const a = andas(o1); const s = q.s; const P = plocka && !MATT.platt ? plocka(o1) : marklyft(o1, 0); P.h.y -= 5 - 0.7 * a; P.bx[2] = 1.2 * a; const Y = E(0, TR.vr, 0);
      const n = TEL ? [0.6, 0.72, 0.42, -0.3] : [0.52, 0.52, 0.62, -0.5]; // (i telefonen ser man det mer uppifrån)
      P.hu = huvudet(o1, P, V(n[0] * s, n[1] + 0.02 * a, n[2]).applyQuaternion(Y), V(-0.1 * s, n[3], 0.85).applyQuaternion(Y), null); return P;
    },
    // Står och lutar hela sig mot säcken, med kinden mot lädret och armarna hängande
    sacken(o1, q) {
      const F = o1.F; const a = andas(o1); const s = q.s; const { nx, psi, fx, S } = sackmatt(o1); const hg = o1.g.hg.position.y; const W = (x, y, z) => V(-s * x, y, z); const z = (j) => sp(j) * -s;
      const b = { h: W(nx + Math.sin(psi) * hg, Math.cos(psi) * (o1.hoft - 13) + 12 + 0.6 * a, 0), upp: V(s * Math.sin(psi), Math.cos(psi), 0), fram: V(s * Math.cos(psi), -Math.sin(psi), 0), ax: 1.2 * a };
      b.fot = [0, 1].map((j) => ({ p: W(fx + 9 * j, 13, z(j) * F.w * 0.42), upp: UPP, ta: V(s, 0, z(j) * 0.3) })); b.kn = [V(s, 0, 0), V(s, 0, 0)];
      const ax = W(nx, 0, 0).setY(b.h.y + 3 + Math.cos(psi) * (F.torso - 10)); const l = (F.a + F.b) * 0.97;
      b.arm = [0, 1].map((i) => ({ p: V(ax.x + s * (5 + 3 * i + 0.8 * a), ax.y - l, z(i) * (F.w * 0.92 + 3)), y: V(s * 0.12, -1, 0), z: V(-s * 0.2, 0, z(i)), pole: V(-s, -0.2, 0), l: 1 }));
      b.hj = V(s * 0.16, 1, 0.1); b.an = V(0.36 * s, -0.12 - 0.02 * a, 1);
      return bygg(o1, S, b);
    },
    // På vägen ner och upp: sitter på golvet med händerna bakom sig, och står på alla fyra
    golvsitt(o1, q) {
      const F = o1.F; const s = q.s; const z = (i) => s * sp(i); const l = 0.3; const b = { h: V(0, 16, 0), upp: V(s * Math.sin(l), Math.cos(l), 0), fram: V(-s * Math.cos(l), Math.sin(l), 0), ax: andas(o1) };
      b.fot = [0, 1].map((j) => ({ p: V(-s * (langs(o1) + 5 * j), 13, z(j) * F.w * 0.36), upp: UPP, ta: V(-s, 0, z(j) * 0.25) })); b.kn = [0, 1].map((j) => V(-s * 0.35, 1, z(j) * 0.2));
      b.arm = [0, 1].map((i) => ({ p: V(s * (F.torso * 0.36 + 6 * i), 8, z(i) * (F.w + 9)), y: V(s * 0.75, -0.1, z(i) * 0.6), z: V(0, 1, 0), pole: V(s * 0.7, 0.3, z(i) * 0.6), l: 0.9 }));
      b.hj = V(s * 0.1, 1, 0); b.an = V(-s * 0.7, -0.25, 0.7); return bygg(o1, q.S, b);
    },
    fyra(o1, q) {
      const F = o1.F; const s = q.s; const z = (i) => -s * sp(i); const hy = o1.th * 0.97 + 8; const v = Math.asin(kl(((F.a + F.b) * 0.94 + 7 - hy) / (F.torso - 10), -0.3, 0.7)); const ax = (F.torso - 10) * Math.cos(v);
      const b = { h: V(0, hy, 0), upp: V(s * Math.cos(v), Math.sin(v), 0), fram: V(s * Math.sin(v), -Math.cos(v), 0), ax: andas(o1) };
      b.fot = knafot(o1, s, z); b.kn = [V(s, -0.5, 0), V(s, -0.5, 0)];
      b.arm = [0, 1].map((i) => ({ p: V(s * (ax + 4 * i), 6.5, z(i) * F.w * 0.95), y: V(s, 0, 0), z: V(0, 1, 0), pole: V(-s * 0.5, 0.1, z(i)), l: 1 }));
      b.hj = V(s, 0.5, 0); b.an = V(s * 0.45, -1, 0.35); return bygg(o1, q.S, b);
    },
  };

  // Där hen står innan hen lägger sig, och när hen har kommit upp
  function stod(o1, q) {
    const { S, s } = q; const L1 = langs(o1); const P = (S1, x, z, vr) => { const [a, c] = lokalt(S1, x, z); return { x: a, z: c, vr }; };
    switch (SORTER[q.sort].var) {
      case 'golv': return SORTER[q.sort].via === 'fyra' ? { x: S.x + s * (KNA - o1.sh * 0.98), z: S.z, vr: (s * PI) / 2 } : { x: S.x - s * L1, z: S.z, vr: (-s * PI) / 2 };
      case 'sitt': case 'vagg': return P(S, 0, L1, S.vr);
      case 'bank': return P(B, 0, B.fram + 22, B.vr);
      case 'kant': { const { kx, z0 } = kantmatt(o1); return P(B, -s * (kx + o1.sh * 0.97), z0, B.vr + (s * PI) / 2); }
      case 'stang': return P(B, 0, B.pass, B.vr);
      case 'tredje': return P(TR, 0, MATT.platt ? G.BORTA : -15, TR.vr);
      default: { const { fx } = sackmatt(o1); return { x: MATT.sack.x - s * fx, z: MATT.sack.z, vr: (s * PI) / 2 }; }
    }
  }
  const stall = (o1, namn, q) => ST[namn](o1, q);

  // ---------- vem sover var ----------

  const VAL = new Map(); const SIST = new Map(); let somn = false; let till = -1;
  const lott = (n) => Math.floor((stilla ? slump() : Math.random()) * n * 0.99999); const en = (l) => l[lott(l.length)];
  // Klot längs kroppen (huvudet först), för att se om två är i varandra eller skymmer varandras ansikten
  const hc = (o1, P, ut) => ut.set(0, o1.g.hc.position.y, 0).applyQuaternion(P.hu).add(X.set(0, o1.g.hg.position.y, 0)).applyQuaternion(P.q).add(P.h);
  function klot(o1, P) {
    const F = o1.F; const i = (y) => V(0, y, 0).applyQuaternion(P.q).add(P.h); const n = V(0, 0, 0); hc(o1, P, n);
    return [[n, F.head.rx * 1.02], [i(F.torso * 0.75), F.w * 0.8], [i(F.torso * 0.25), F.w * 0.8], ...P.f.map((f) => [f.p, 14]), ...P.kn.map((k, j) => [P.f[j].p.clone().add(P.h).multiplyScalar(0.5).addScaledVector(k, 14), 16]), ...P.a.map((x) => [x.p, 10])];
  }
  function trangt(A, C) {
    let s = 0; for (const [p, r] of A) for (const [q, l] of C) s += Math.max(0, r + l - p.distanceTo(q));
    // (ansiktet bakom ska synas förbi den som är framför)
    for (const [bak, fram] of [[A, C], [C, A]]) { const [n, r] = bak[0]; for (const [q, l] of fram) { if (q.z < n.z + 10) continue; const k = (n.z - MOT_EN.z) / (q.z - MOT_EN.z); const x = MOT_EN.x + (q.x - MOT_EN.x) * k; const y = MOT_EN.y + (q.y - MOT_EN.y) * k; s += 0.7 * Math.max(0, r * 0.8 + l * k - Math.hypot(x - n.x, y - n.y)); } }
    return s;
  }
  // Ett nytt ställe och ett nytt sätt för var och en av vilka: aldrig två likadant, inte samma som sist, och högst två raklånga.
  function fordela(vilka = folk) {
    const kvar = folk.filter((x) => !vilka.includes(x) && VAL.has(x)).map((x) => ({ q: VAL.get(x), K: klot(x, ST[VAL.get(x).sort](x, VAL.get(x))) })); let bast = null;
    for (let n = 0; n < 60 && !(bast && bast.s < 4); n++) {
      const ut = [...kvar]; let s = 0;
      for (const o1 of vilka) {
        const l = Object.keys(SORTER).filter((x) => PL[SORTER[x].var].length && !ut.some((y) => y.q.sort === x) && x !== SIST.get(o1) && !(SORTER[x].var === 'golv' && ut.filter((y) => SORTER[y.q.sort].var === 'golv').length > 1)); const sort = en(l);
        const p = en(PL[SORTER[sort].var]); const q = { sort, id: p.id, nod: p.nod, s: p.s || (lott(2) ? 1 : -1), v: lott(6), k: 2 * (lott(100) / 100) - 1, dr: 0, l: 0.75, nt: 0, S: p.x == null ? null : { x: p.x, z: p.z, vr: SORTER[sort].var === 'golv' ? 0 : p.vr, y: SORTER[sort].var === 'vagg' ? 0 : golv(p.x, p.z) } };
        if (ut.some((y) => y.q.id === q.id)) { s = 1e9; break; }
        const v0 = o1.vak; o1.vak = 0; const K = klot(o1, ST[sort](o1, q)); o1.vak = v0; for (const y of ut) s += trangt(K, y.K); if (sort === 'lyftet' && o1.k === 'dt') s += 2; ut.push({ o1, q, K });
      }
      if (s < 1e9 && (!bast || s < bast.s)) bast = { s, ut };
    }
    for (const { o1, q } of bast ? bast.ut : []) if (o1) { VAL.set(o1, q); SIST.set(o1, q.sort); }
  }
  // Det i vägen för den som går (IH.staende): fötterna, höften och huvudet
  function ligger(o1, q) { const P = o1.P; const n = hc(o1, P, V(0, 0, 0)); o1.x = P.h.x; o1.z = P.h.z; o1.mal = [(P.f[0].p.x + P.f[1].p.x) / 2, (P.f[0].p.z + P.f[1].p.z) / 2]; o1.bokad = [n.x, n.z]; if (q.id === 'mitt') o1.ytor = kroppen(o1); }

  // De går och lägger sig en i taget, den först som har fritt dit hen ska.
  const nere = new Set(); const redo = new Set(); let gar = null; let nast = 0; let fastT = null; let forsok = 0; // (forsok: är det trångt får det bli allt närmare)
  const upptaget = (q) => (q.id === 'bank' && Boolean(G.Bk.pressar || G.Bk.passar)) || (q.id === 'sack' && Boolean(SA.vem));
  function fritt(o1) {
    const q = VAL.get(o1); if (upptaget(q) || (SORTER[q.sort].var === 'tredje' && TR.vem && TR.vem !== o1)) return false;
    const P = ST[q.sort](o1, q); const S = stod(o1, q); const n = hc(o1, P, V(0, 0, 0)); const l = [[S.x, S.z], ...kroppen({ P, mal: [(P.f[0].p.x + P.f[1].p.x) / 2, (P.f[0].p.z + P.f[1].p.z) / 2], bokad: [n.x, n.z] })];
    if (!folk.every((x) => x === o1 || nere.has(x) || [[x.x, x.z], ...(x.mal ? [x.mal] : [])].every(([u, w]) => l.every(([a, c]) => Math.hypot(u - a, w - c) > 108 - 8 * Math.min(4, forsok))))) return false;
    // (och vägen dit går inte genom någon som redan ligger)
    let a = [o1.x, o1.z]; for (const b1 of [...IH.vag(o1, q.nod), [S.x, S.z]]) { for (const x of nere) if (kroppen(x).some((k) => bort(k, a, b1) < Math.min(66 - 9 * Math.min(4, forsok), Math.hypot(k[0] - o1.x, k[1] - o1.z) - 5))) return false; a = b1; }
    return true;
  }
  const bort = ([px, pz], [ax, az], [bx, bz]) => { const x = bx - ax; const z = bz - az; const u = kl(((px - ax) * x + (pz - az) * z) / (x * x + z * z || 1)); return Math.hypot(ax + x * u - px, az + z * u - pz); };
  const kroppen = (x) => { const m = (a, b1) => [(a[0] + b1[0]) / 2, (a[1] + b1[1]) / 2]; const h = [x.P.h.x, x.P.h.z]; return [h, ...[x.mal, x.bokad].filter(Boolean).flatMap((p) => [p, m(h, p)])]; };
  function tur(o1) {
    if (!somn) return false;
    if (gar && nere.has(gar)) { gar = null; nast = nu() + slump(0.4, 2.4); }
    if (!gar && nu() > nast) {
      // (mitt på golvet sist: där är hen i vägen för de andra)
      const uppe = folk.filter((x) => !nere.has(x)); gar = uppe.find((x) => redo.has(x) && (VAL.get(x).id !== 'mitt' || uppe.length === 1 || forsok > 2) && fritt(x)) || null;
      if (gar) { fastT = null; forsok = 0; } else if (uppe.every((x) => redo.has(x))) { if (fastT == null) fastT = nu(); else if (nu() - fastT > 3.5) { fastT = null; forsok++; fordela(folk.filter((x) => !nere.has(x))); } }
    }
    return gar === o1;
  }

  // ---------- somnar, sover och vaknar ----------

  const blund = (o1, q) => (q.sort === 'rygg' ? (andas(o1) > -0.15 ? 'snark' : 'snarkut') : 'fokusblund');
  const minerna = (o1, q) => { if (q.sort === 'rygg') { TU.mina(o1, 'snark', ['fast', 'slut', 'flam', 0, 0]); TU.mina(o1, 'snarkut', ['fast', 'slut', 'pust', 0, 0]); } };
  const ovaken = (o1, mal, d, fart) => { o1.vak += kl(mal - o1.vak, -d * fart, d * fart); };
  // En bild av den som sover: drömmer lite, vänder på handen eller benet, och tittar upp om någon klickar.
  function dromma(o1, q) {
    const d = G.dt(); const t = nu();
    const uppe = t < (o1.vackt || -1); ovaken(o1, uppe ? 1 : 0, d, uppe ? 2.6 : 0.9);
    if (!stilla) {
      if (q.drT == null) q.drT = t + slump(4, 14); if (t > q.drT + 1.7) q.drT = t + slump(11, 26);
      const s = kl((t - q.drT) / 1.7); const e = Math.sin(PI * s) ** 0.8; q.dr = q.sort === 'rygg' ? e * Math.sin((t - q.drT) * 10) * 0.8 : e;
      if (q.sort === 'nick') nickar(q, d, t);
    }
    o1.minNu = o1.vak > 0.4 || (q.ryck || 0) > 0.4 ? 'tungt' : blund(o1, q); o1.blick = null;
    return ST[q.sort](o1, q);
  }
  // På bänken: sjunker åt sidan, längre och längre, tills hen rycker till och sätter sig upp igen.
  function nickar(q, d) {
    if (!q.nt) { q.nt = 1e-3; q.lang = slump(6, 10); q.l0 = q.l; q.djup = slump(0.8, 1.1); }
    q.nt += d; const u = q.nt / q.lang; q.ryck = Math.max(0, (q.ryck || 0) - d * 1.3);
    if (u < 1) q.l = lerp(q.l0, q.djup, mjuk(u) ** 1.35) + 0.03 * Math.sin(q.nt * 1.7) * kl(u * 4) * kl((1 - u) * 4);
    else { const w = kl((q.nt - q.lang) / 0.5); if (q.l1 == null) { q.l1 = q.l; q.ryck = 1; } q.l = lerp(q.l1, 0.04, mjuk(w ** 0.8)); if (q.nt - q.lang > 1.1) { q.nt = 0; q.l1 = null; } }
  }
  const trott = (o1) => { o1.minNu = 'tungt'; o1.blick = null; };
  const lang1 = (o1) => kl(o1.hoft / 95, 0.92, 1.25); // (den långa har längre väg ner och upp)
  function* ner(o1, q) {
    const via = SORTER[q.sort].via; const T = lang1(o1); o1.vak = 1; o1.sover = true; trott(o1); q.l = 0.05;
    if (via) { yield* blanda(o1, () => ST[via](o1, q), 1.6 * T, G.satterSig); yield* hall(o1, () => ST[via](o1, q), (s) => s > 0.25); yield* blanda(o1, () => ST[q.sort](o1, q), (via === 'fyra' ? 1.5 : 1.8) * T, via === 'fyra' ? null : G.laggerSig); }
    else yield* blanda(o1, () => ST[q.sort](o1, q), (q.sort === 'nick' ? 1.15 : 1.7) * T, q.sort === 'stangen' || q.sort === 'sacken' ? null : G.satterSig);
    // (ögonen faller ihop, hen rycker till, och så sover hen)
    const fr = nu(); yield* hall(o1, () => { const s = nu() - fr; ovaken(o1, s < 1.1 ? 0.25 : s < 1.5 ? 0.7 : 0, G.dt(), s > 1.1 && s < 1.5 ? 2.4 : 0.75); o1.minNu = o1.vak > 0.42 ? 'tungt' : 'fokusblund'; return ST[q.sort](o1, q); }, (s) => s > 2.3);
  }
  function* upp(o1, q) {
    const via = SORTER[q.sort].via; const T = lang1(o1); trott(o1); o1.vackt = -1; const l0 = q.l; const fr = nu();
    yield* hall(o1, () => { ovaken(o1, 1, G.dt(), 1.7); q.dr *= 0.9; q.l = lerp(l0, 0.05, mjuk((nu() - fr) / 0.6)); return ST[q.sort](o1, q); }, (s) => s > 0.75);
    if (via) yield* blanda(o1, () => ST[via](o1, q), (q.sort === 'sida' ? 1.65 : 1.3) * T, via === 'fyra' ? null : G.kommerUpp);
    const S = stod(o1, q); plats(o1, S); o1.fs = [[-o1.F.w * 0.42, 0, -0.2], [o1.F.w * 0.42, 4, 0.26]]; o1.framme = null; o1.mal = o1.bokad = o1.ytor = null;
    yield* blanda(o1, () => star(o1), 1.45 * T, q.sort === 'stangen' || q.sort === 'sacken' || q.sort === 'lyftet' ? null : G.reserSig);
    o1.sover = false; o1.vak = 0; o1.minNu = 'bas';
  }
  // Hela natten för en: väntar på sin tur, går dit, gäspar, lägger sig och sover tills något väcker dem.
  function* sov(o1) {
    let q = VAL.get(o1); if (!q) { fordela(); q = VAL.get(o1); }
    if (!o1.direkt) {
      redo.add(o1);
      if (!tur(o1)) { yield* G.vilar(o1, 9, () => !somn || tur(o1)); if (!somn) redo.delete(o1); if (!somn || !tur(o1)) return; }
      q = VAL.get(o1); if (SORTER[q.sort].var !== 'tredje') G.slapp(o1); else TR.vem = o1;
      const S = stod(o1, q); trott(o1); yield* ga(o1, [...IH.vag(o1, q.nod), [S.x, S.z]], S.vr); o1.var = efter(q);
      if (somn) { TU.mina(o1, 'snark', ['fast', 'slut', 'flam', 0, 0]); o1.minNu = 'snark'; yield* hall(o1, (s) => { const P = star(o1); P.hu.multiply(E(-0.2 * Math.sin(PI * kl(s / 1.5)) ** 2, 0, 0)); return P; }, (s) => s > 1.5); trott(o1); }
      if (!somn) { slutar(o1); return; }
    }
    minerna(o1, q); if (q.sort === 'lyftet') { TR.vem = o1; if (!MATT.platt) G.hantelHem(o1.F); }
    if (o1.direkt) { o1.vak = 0; o1.sover = true; o1.direkt = false; o1.P = dromma(o1, q); } else yield* ner(o1, q);
    nere.add(o1); redo.delete(o1); ligger(o1, q); let vand = nu() + slump(35, 90);
    while (somn) {
      o1.P = dromma(o1, q); yield;
      // (vänder på sig)
      if (VANDER[q.sort] && nu() > vand && !stilla && o1.vak < 0.05) { const l = VANDER[q.sort]; const ny = { ...q, sort: l[Math.floor(slump(0, l.length - 0.001))], dr: 0, drT: null, v: Math.floor(slump(0, 5.99)) }; minerna(o1, ny); if (!folk.some((x) => x !== o1 && VAL.get(x).sort === ny.sort)) { q = ny; VAL.set(o1, q); o1.minNu = 'fokusblund'; yield* blanda(o1, () => ST[q.sort](o1, q), 2.8); ligger(o1, q); } vand = nu() + slump(35, 90); }
    }
    // (musiken eller morgonen väcker dem en efter en, tavlan och stången på en gång)
    if (!IH.bryt() && !SK.nu) { const v = slump(0, 1.6); yield* hall(o1, () => dromma(o1, q), (s) => s > v || SK.nu); }
    nere.delete(o1); yield* upp(o1, q); slutar(o1); o1.var = efter(q);
  }
  const efter = (q) => (q.sort === 'nick' ? 'bank' : q.sort === 'stangen' ? 'pass' : q.sort === 'lyftet' ? 'tredje' : 'runda');
  function slutar(o1) { redo.delete(o1); if (gar === o1) gar = null; G.slapp(o1); o1.minNu = 'bas'; }
  // Ett klick på den som sover: tittar upp och somnar om. → om hen sov
  function vack(o1) { if (!o1.sover) return false; if (nere.has(o1)) o1.vackt = nu() + 2.4; return true; }

  function steg(d) {
    if (SK.nu || SK.ko.length || IH.bryt() || G.musik()) till = nu() + VAKEN;
    const s = G.natt() && nu() > till; if (s && !somn) { gar = null; fordela(); } somn = s;
    if (somn) for (const o1 of nere) o1.and += d * (TAKT[o1.k] - 0.24);
    rita();
  }

  // ---------- det som syns ----------

  // Bröstet höjs och sänks mer än när hen är vaken.
  function brostet(o1) { if (!o1.sover) return; const a = andas(o1); o1.g.chest.scale.set(1 + 0.02 * a, 1 + 0.012 * a, 1 + 0.075 * (a + 0.4)); }
  // z:ana (som i affären, zRita i rum-3d.js): ett per utandning, uppåt och utåt, och de bleknar.
  let tex = null; const Z = new Map();
  function zna(o1) {
    if (!tex) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); Object.assign(g, { font: 'bold 51px Georgia, serif', textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: 7, strokeStyle: '#1d2233', fillStyle: '#eef2ff' }); g.strokeText('z', 32, 28); g.fillText('z', 32, 28);
      tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; G.kast.push(tex);
    }
    const l = [0, 1, 2].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.renderOrder = 5; G.scen.add(m); G.kast.push(m.material); return m; }); Z.set(o1, l); return l;
  }
  const n1 = V(0, 0, 0);
  function rita() {
    for (const o1 of folk) {
      const pa = nere.has(o1) && somn; let l = Z.get(o1); if (!l && !pa) continue; if (!l) l = zna(o1);
      o1.zs = (o1.zs || 0) + kl((pa && o1.vak < 0.2 && !((VAL.get(o1).ryck || 0) > 0) ? 1 : 0) - (o1.zs || 0), -G.dt() * 2, G.dt() * 0.8); if (stilla && pa) o1.zs = 1;
      hc(o1, o1.P, n1); const H = o1.F.head; const ut = VAL.get(o1).s;
      l.forEach((m, i) => {
        const u = stilla ? (i + 0.7) / 3.3 : (((o1.and + i) / 3) % 1 + 1) % 1; m.visible = o1.zs > 0.01; if (!m.visible) return;
        m.position.set(n1.x + ut * (H.rx * 0.5 + 8 + 26 * u) + 4 * Math.sin(u * 6 + i), n1.y + H.rx * 0.8 + 6 + 74 * u, n1.z + 26); m.scale.setScalar(ZSTOR[o1.k] * (0.6 + 0.7 * u)); m.material.rotation = -ut * (0.15 + 0.2 * u);
        m.material.opacity = 0.9 * o1.zs * mjuk(u / 0.12) * (1 - mjuk((u - 0.6) / 0.4));
      });
    }
  }
  return { ST, stall, stod, PL, VAL, nere, klot, trangt, fordela, somnig: () => somn, sov, vack, steg, brostet, set till(x) { till = x; } };
}
