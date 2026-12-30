// Fusket i gymmet (rum-gym.js). Då och då tar någon en genväg och hoppas att ingen annan ser: en blick på var och en av de
// andra, fusket, och en blick till. Ser någon det blir det tvärstopp, en blick i taket och ett par ordentliga repetitioner,
// och den som såg det skakar på huvudet. Bara en i taget, och aldrig samma sak två gånger i rad för samma person.
//
//   bänkpress     passaren tittar bort: tre korta, långt från bröstet, och de räknas
//   marklyft      skivorna lättar knappt från golvet
//   rodd          reser sig och vilar med stången mot låren
//   frontböj      nickar med knäna
//   hopprep       guppar på tå med repet hängande, och snurrar på händerna
//   curl, sidolyft (telefonen)   små snabba halva
//   situps        ligger kvar när den som räknar tittar åt ett annat håll, och räknar vidare
//   medicinboll   rullar den till den andra (rullar i rum-gym-ovningar.js)
//   säcken        lutar sig mot den och vilar (klinch i rum-gym-sack.js)
//   armhävningar  knäna i mattan när de som hejar tittar på varandra, och mest huvudet som går upp och ner
//   er stång      håller i den, men tar inte i (lyfter i rum-gym-ihop.js)
//
//   fusk(G) → { nar(o1, vad, antal), [övningen](o1, …), lage(o1, vad), huvud(o1), bort(o1), steg() }
//     nar: vid vilken repetition det blir fusk i det här setet (0: inte alls)
//     bort: det hen tittar på i stället för den hen borde hålla ögonen på, eller null
//
// Blicken avgör: ser(x, o1) räknar ut vad x har framför näsan, så den som råkar vända sig om ser det på riktigt.

import { vinkel } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const PI = Math.PI;

export function fusk(G) {
  const { THREE, V, E, folk, nu, dt, slump, stilla, huvudet, hall, blanda, TU } = G;
  // (gymmet slumpar annars likadant vid varje besök)
  const lott = (a = 0, b = 1) => (stilla ? slump(a, b) : a + (b - a) * Math.random());
  const X = { vem: null, vad: null, med: null, lat: null, nasta: lott(-30, 12), tvinga: null, ses: 0, kom: null, antal: 0, sedda: 0 };
  const andra = (o1) => folk.filter((x) => x !== o1);

  // ---------- vem ser vad ----------

  const q1 = new THREE.Quaternion(); const f1 = V(0, 0, 0);
  // Har x personen o1 framför näsan?
  function ser(x, o1) {
    q1.copy(x.P.hu).slerp(E(x.bp, x.by, 0, 'YXZ'), mjuk(x.bw)).premultiply(x.P.q); f1.set(0, 0, 1).applyQuaternion(q1);
    const d = huvudet(o1).sub(huvudet(x)); return f1.angleTo(d) < 0.4;
  }
  // Någon tittar på något annat en stund: den som passar, räknar eller hejar.
  const bortT = new Map(); const borta = (x) => bortT.has(x) && nu() <= bortT.get(x).till;
  const vittne = (o1) => andra(o1).find((x) => x !== X.med && !borta(x) && ser(x, o1)) || null;
  const titta = (x, pa, lang) => { bortT.set(x, { pa, till: nu() + lang }); };
  const bort = (o1) => { const b = bortT.get(o1); if (!b) return null; if (nu() > b.till) { bortT.delete(o1); return null; } return b.pa(); };

  // ---------- huvudet: skakar på det, eller nickar åt sig själv ----------

  const gest = new Map();
  const gor = (o1, typ, om = 0) => gest.set(o1, { typ, at: nu() + om });
  // Q: huvudet mot bålen. Den som smyger med blicken framåtböjd håller huvudet upprätt, annars syns bara mössan.
  const q2 = new THREE.Quaternion(); const u1 = V(0, 0, 0); const u2 = V(0, 0, 0);
  function ratt(o1, Q) {
    const w = o1.fuskR = (o1.fuskR || 0) + ((X.vem === o1 || X.lat === o1 ? 1 : 0) - (o1.fuskR || 0)) * (1 - Math.exp(-dt() * 6)); if (w < 0.01) return 0;
    const st = mjuk(u1.set(0, 1, 0).applyQuaternion(o1.P.q).y * 2.2); if (!st) return 0; q2.copy(o1.P.q).multiply(Q); f1.set(0, 0, 1).applyQuaternion(q2); u1.set(0, 1, 0).applyQuaternion(q2); u2.set(0, 1, 0).addScaledVector(f1, -f1.y); const l = u2.length(); if (l < 0.2) return 0;
    const v = Math.atan2(u1.cross(u2).dot(f1), u1.set(0, 1, 0).applyQuaternion(q2).dot(u2)); return kl(v, -1, 1) * w * st * mjuk((l - 0.2) * 3);
  }
  function huvud(o1, Q) {
    const v = ratt(o1, Q); const g = gest.get(o1); const T = g ? nu() - g.at : -1; const r = Math.abs(v) > 0.001 ? E(0, 0, v) : null; if (T < 0) return r; const L = g.typ === 'nej' ? 1.5 : 0.6; if (T > L) { gest.delete(o1); return r; }
    const e = g.typ === 'nej' ? E(0.05 * Math.sin((PI * T) / L), 0.3 * Math.sin(T * 8.4) * mjuk(T * 4) * mjuk((L - T) * 2.5), 0) : E(0.16 * Math.sin((PI * T) / L) ** 2, 0, 0); return r ? r.multiply(e) : e;
  }
  // Ur ögonvrån: mot x, men aldrig mer än en bit åt sidan, så att ansiktet syns
  const snegla = (o1) => (x) => { const h = huvudet(o1); const d = huvudet(x).sub(h); const v = vinkel(o1.vr, Math.atan2(d.x, d.z)); const w = o1.vr + kl(v, -1, 1); return V(h.x + 220 * Math.sin(w), h.y + (d.y * 220) / Math.max(120, Math.hypot(d.x, d.z)), h.z + 220 * Math.cos(w)); };

  // ---------- när ----------

  // Minerna: bryn av oro och vidöppna ögon, och den som visslar och inte har gjort någonting
  function miner(o1) { TU.mina(o1, 'smyg', ['oro', 'oppna', 'rak', 0, 0]); TU.mina(o1, 'visslar', ['fast', 'oppna', 'pust', 0, 0]); }
  function nar(o1, vad, antal, fran = 2, till = antal - 1) {
    // (blev någon avbruten mitt i)
    if (X.vem && nu() - X.start > 60) avstar(X.vem);
    if (X.tvinga ? X.tvinga !== vad : X.vem || nu() < X.nasta || o1.fuskF === vad || o1.slut > 0.6 || lott() > 0.8) return 0;
    if (till < fran) return 0; miner(o1); return Math.round(lott(fran, till));
  }
  // med: den som är med på det
  function borjar(o1, vad, med = null) { if (X.vem) return false; Object.assign(X, { vem: o1, vad, med, start: nu(), kom: null, blickT: 0, ses: 0, vaknar: lott() < 0.4 ? nu() + lott(1.8, 3.4) : 0 }); miner(o1); if (med) miner(med); return true; }
  function slutar(o1) { o1.fuskF = X.vad; X.antal++; Object.assign(X, { vem: null, vad: null, med: null, tvinga: null, nasta: nu() + lott(22, 60) }); o1.blick = null; }
  function avstar(o1) { Object.assign(X, { vem: null, vad: null, med: null, nasta: nu() + lott(6, 16) }); o1.blick = null; o1.minNu = 'fokus'; }

  // En blick på var och en av de andra (vilka), medan kroppen gör st. pa(x): dit hen tittar. → den som tittar tillbaka, eller null.
  function* spanar(o1, st, { lang = 0.62, vilka = null, pa = snegla(o1) } = {}) {
    const l = vilka || andra(o1); if (l.length > 1 && slump() < 0.5) l.reverse(); o1.minNu = 'smyg'; let sag = null;
    for (const x of l) {
      const tid = lang * slump(0.85, 1.25); let sedd = 0;
      yield* hall(o1, () => { o1.blick = pa(x); if (ser(x, o1) && !borta(x)) sedd += dt(); return st(); }, (s) => s > tid); if (sedd > 0.3) sag = x;
    }
    return sag;
  }
  // Under tiden: ögonen på de andra, en i taget. → true när någon har sett det
  function vaktar(o1) {
    const t = nu(); const l = andra(o1).filter((x) => x !== X.med); if (t > X.blickT) { X.blickT = t + slump(0.55, 1); X.pa = l[l.length > 1 && X.pa === l[0] ? 1 : 0]; }
    o1.blick = snegla(o1)(X.pa); return Boolean(marks(o1));
  }
  // Ser någon det nu? Det räcker inte att svepa förbi med blicken. (Ibland är det någon som anar något och vänder sig om.)
  function marks(o1) {
    const t = nu(); if (X.vaknar && t > X.vaknar) { X.vaknar = 0; const x = andra(o1).find((y) => y !== X.med && y.lag && !borta(y) && !y.vart); if (x) { x.valV = o1; x.valT = t + 3.2; } }
    const v = vittne(o1); X.ses = v ? X.ses + dt() : 0; if (X.ses > 0.28 && !X.kom) { X.kom = v; X.sedda++; }
    return X.kom;
  }
  // Huvudet tillbaka dit det hör hemma, mjukt, innan blicken släpps
  function* hemat(o1, st, tid = 0.34) { yield* hall(o1, () => { const P = st(); o1.blick = V(0, 0, 220).applyQuaternion(q2.copy(P.q).multiply(P.hu)).add(huvudet({ F: o1.F, P })); return P; }, (s) => s > tid); o1.blick = null; }
  // Påkommen: en blick på den som såg det, en i taket, och så som om ingenting hade hänt.
  function* oskyldig(o1, st, pa = snegla(o1)) {
    const x = X.kom; o1.minNu = 'smyg'; gor(x, 'nej', 0.35); if (x.lag) { x.valV = o1; x.valT = nu() + 2.6; }
    yield* hall(o1, () => { o1.blick = pa(x); return st(); }, (s) => s > 0.6);
    const h = huvudet(o1); const s1 = slump() < 0.5 ? -1 : 1; const fr = V(s1 * 90, 0, 150).applyAxisAngle(V(0, 1, 0), o1.vr); const tak = V(h.x + fr.x, h.y + 120, h.z + fr.z); o1.minNu = 'visslar';
    yield* hall(o1, () => { o1.blick = tak; return st(); }, (s) => s > 1.05); yield* hemat(o1, st); o1.minNu = 'fokus';
  }
  // Kom undan med det: en blick till, och en liten nick
  function* undan(o1, st, pa = snegla(o1)) {
    const l = andra(o1).filter((x) => x !== X.med); const x = l[Math.floor(slump(0, l.length - 0.01))]; yield* hall(o1, () => { o1.blick = pa(x); return st(); }, (s) => s > 0.5);
    o1.minNu = 'bas'; yield* hemat(o1, st, 0.3); gor(o1, 'nick'); yield* hall(o1, st, (s) => s > 0.5); o1.minNu = 'fokus';
  }
  // Hela gången: spana, fuska (gor1 slutar när vaktar har sagt ifrån) och låtsas som ingenting. st: ställningen däremellan,
  // hem: tillbaka till den. → true om det blev något av det
  function* runda(o1, vad, st, gor1, { hem = null, vilka = null, pa = snegla(o1), med = null } = {}) {
    if (!borjar(o1, vad, med)) return false;
    // (tittar någon får det vara, den här gången)
    const sag = yield* spanar(o1, st, { vilka, pa }); if (sag && X.tvinga !== vad) { yield* hemat(o1, st); avstar(o1); return false; }
    yield* gor1(); if (hem) yield* hem();
    if (X.kom) yield* oskyldig(o1, st, pa); else yield* undan(o1, st, pa);
    slutar(o1); return true;
  }

  // ---------- övningarna ----------

  // en siffra från a till b
  function* dra(tid, a, b, gor1) { for (let u = 0; u < 1;) { u = Math.min(1, u + dt() / tid); gor1(lerp(a, b, mjuk(u))); yield; } }
  // n korta: upp till topp och ner igen, och en nick för varje. satt(u): ställningen
  function* korta(o1, n, topp, upp, ner, satt, bryt, vid = null) {
    for (let i = 0; i < n && !vaktar(o1) && !bryt(); i++) {
      const m = topp * slump(0.85, 1.1); const v = slump(0.92, 1.1);
      yield* dra(upp * v, 0, m, (u) => { vaktar(o1); satt(u); }); yield* dra(ner * v, m, 0, (u) => { vaktar(o1); satt(u); }); if (vid) vid(i); gor(o1, 'nick'); const paus = slump(0.12, 0.3); yield* dra(paus, 0, 0, satt);
    }
  }

  // Åt sidan för den som ligger på rygg, mot x (rakt upp mot den som passar går inte: bänken är i vägen)
  const atSidan = (o1) => (x) => { const d = huvudet(x).sub(o1.P.h).applyQuaternion(q1.copy(o1.P.q).invert()); return V((d.x < 0 ? -1 : 1) * 150, -70, 110).applyQuaternion(o1.P.q).add(huvudet(o1)); };

  return {
    X, ser, vittne, titta, bort, huvud, snegla, gor, nar, borjar, slutar, avstar, spanar, vaktar, marks, oskyldig, undan, runda, lott, miner, dra,
    // Marklyftet: skivorna lättar knappt. satt(u): stången och kroppen, som i lyftet
    mark: (o1, satt, st, bryt, duns) => runda(o1, 'mark', st, () => korta(o1, 3 + Math.round(slump(0, 1)), 0.17, 0.42, 0.34, satt, bryt, () => duns(0.2))),
    // Frontböjen, curlen och sidolyftet: små och snabba
    halva: (o1, vad, topp, satt, st, bryt) => runda(o1, vad, st, () => korta(o1, vad === 'frivand' ? 3 : 5, topp, vad === 'frivand' ? 0.3 : 0.21, vad === 'frivand' ? 0.28 : 0.21, satt, bryt)),
    // Rodden: upp med ryggen och stången mot låren. nere, uppe: ställningarna, upp(), ner(bråttom): vägen mellan dem
    rodd: (o1, nere, uppe, upp, ner, bryt) => runda(o1, 'rodd', nere, function* () {
      o1.blick = null; yield* upp(); o1.minNu = 'pust'; const lang = slump(3, 4.2); const fr = nu();
      while (nu() - fr < lang && !vaktar(o1) && !bryt()) { if (nu() - fr > 1.1) o1.minNu = 'smyg'; o1.P = uppe(); yield; }
    }, { hem: () => ner(Boolean(X.kom)) }),
    // Hopprepet: knäna och hälarna går, händerna snurrar, och repet hänger. satt(y, th, k): höjden, varvet och hur mycket
    rep: (o1, takt, satt, st, bryt) => runda(o1, 'rep', st, function* () {
      const lang = slump(3.8, 5.2); const fr = nu(); let v = 0; let k = 0; const steg = (kM, tid) => { k += kl(kM - k, -dt() / tid, dt() / tid); v += dt() * takt; const e = mjuk(k); satt(-5.5 * e * (0.5 - 0.5 * Math.cos(2 * PI * v)), 2 * PI * v, e); };
      while (nu() - fr < lang && !vaktar(o1) && !bryt()) { steg(1, 0.45); yield; }
      while (k > 0) { vaktar(o1); steg(0, X.kom ? 0.22 : 0.4); yield; }
    }),
    // Bänken: passaren har fått syn på något annat. kort: en kort repetition. → hur många som räknades
    * bank(o1, pass, st, kort, bryt) {
      if (X.vem) return 0; let n = 0; const x = andra(o1).find((y) => y !== pass); titta(pass, () => huvudet(x), lott(4.4, 6.4));
      yield* runda(o1, 'bank', st, function* () { o1.blick = null; while (n < 3 && !bryt() && !marks(o1)) { const g = kort(); for (let i = g.next(); !i.done; i = g.next()) { marks(o1); yield; } n++; } }, { vilka: [x], pa: atSidan(o1), hem: () => { bortT.delete(pass); return hall(o1, st, (s) => s > 0.25); } });
      bortT.delete(pass); return n;
    },
    // Situps: ligger kvar och räknar själv. rak: den som räknar, q: läget, rakna(): en till
    * situps(o1, rak, q, st, rakna, bryt) {
      if (!borjar(o1, 'situps')) return 0; let n = 0; const x = andra(o1).find((y) => y !== rak); titta(rak, () => huvudet(x), lott(4.6, 6.6)); const n0 = q.n;
      const satt = (tid, till) => dra(tid, q.n, till, (e) => { q.n = e; o1.P = st(); });
      yield* hall(o1, st, (s) => s > 0.3); o1.minNu = 'smyg'; o1.blick = huvudet(rak); yield* satt(0.4, n0 + 0.2); yield* hall(o1, st, (s) => s > 0.5); o1.blick = null; yield* satt(0.45, n0 - 0.08); o1.minNu = 'pust';
      const fr = nu(); const lang = slump(2.9, 3.9); while (nu() - fr < lang && !marks(o1) && !bryt()) { if (n < 2 && nu() - fr > 0.9 + 1.1 * n) { n++; rakna(); } o1.P = st(); yield; }
      o1.minNu = 'smyg'; o1.blick = huvudet(rak); yield* satt(X.kom ? 0.18 : 0.4, n0 + 0.2); yield* hall(o1, st, (s) => s > (X.kom ? 0.45 : 0.3)); if (X.kom) { gor(X.kom, 'nej', 0.1); o1.minNu = 'visslar'; o1.blick = V(0, 200, 60).applyAxisAngle(V(0, 1, 0), o1.vr).add(huvudet(o1)); yield* hall(o1, st, (s) => s > 0.8); }
      o1.blick = null; yield* satt(0.2, n0); bortT.delete(rak); slutar(o1); return n;
    },
    // Armhävningarna: de som hejar har fått något att prata om. st: på raka armar, knan(u): med knäna i mattan, raknad(n): n
    // gjorda. → hur många det blev
    * armar(o1, st, knan, raknad, bryt) {
      if (!borjar(o1, 'armar')) return 0; const [a, b] = andra(o1); const lang = lott(4.6, 7); titta(a, () => huvudet(b), lang); titta(b, () => huvudet(a), lang + lott(-0.5, 0.8)); let n = 0;
      yield* spanar(o1, st, { lang: 0.45 }); o1.blick = null; yield* blanda(o1, () => knan(0), 0.55);
      while (n < 2 && !bryt() && !marks(o1)) { yield* dra(0.8, 0, 1, (u) => { marks(o1); o1.P = knan(u); }); yield* dra(0.8, 1, 0, (u) => { marks(o1); o1.P = knan(u); }); n++; raknad(n); yield* hall(o1, () => { vaktar(o1); return knan(0); }, (s) => s > 0.4); o1.blick = null; }
      o1.blick = null; o1.minNu = 'smyg'; yield* blanda(o1, st, X.kom ? 0.38 : 0.6); if (X.kom) yield* oskyldig(o1, st); bortT.delete(a); bortT.delete(b); slutar(o1); return n;
    },
  };
}
