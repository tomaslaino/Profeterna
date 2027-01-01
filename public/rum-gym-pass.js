// Passet i gymmet (rum-gym.js): det som gör att inget besök, ingen runda och inget set är likt det förra.
//
//   turen      Vem som har bänken härnäst, och vem som passar, lottas efter varje set (efter): samma person tar ett set till,
//              de två byter med varandra, den tredje kommer in, eller så står bänken tom en stund och alla gör sitt.
//              Den som har väntat länge kommer oftare in, så att ingen blir utan.
//   uppläggen  Hur ett set ser ut (UPP): tungt och få, lätt och många, med vila mot bröstet, långsamt ner … Var och en har
//              sina favoriter och sin dagsform, och aldrig samma upplägg två gånger i rad.
//   ärendena   Det man gör mellan seten (AR): tittar på tavlan, går fram och ser på när någon lyfter, pratar bort en stund,
//              vankar av och an, tänjer, eller ställer sig någon annanstans.
//   platserna  Var man vilar (viloplats): många ställen, och aldrig precis samma fläck.
//
// Allt slutar när det är hens tur vid bänken, någon behöver en som passar, eller någon ska till mattan (bryt).
//
//   passet(G) → { naste(l), passare(l), efter(o1, hjalp, kan), stannar(o1), tomt(), upplagg(o1, ovn), sugen(o1), arende(o1, bryt), viloplats(o1), gar(o1, n, S) }

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };

// Uppläggen (tiderna gånger var och ens eget tempo: lyft i SATT, rum-gym-gang.js). vikt: hur gärna DL, DT och DJ gör så. antal: hur många. ner och upp: hur lång tid det tar mot det vanliga.
// botten och topp: hur länge stången är stilla där (sekunder till). fast: hur ofta den sista fastnar. trott: från och till.
//   korta: halva repetitioner på slutet; lag: så långt ner går stången (0 är golvet); axlar: rycker på axlarna däruppe;
//   haller: håller kvar den sista så länge; slapper: släpper stången mellan varje
const UPP = {
  bank: {
    tungt: { vikt: [2, 0.7, 0.7], antal: [3, 4], ner: [1.2, 1.5], upp: [1.15, 1.35], topp: [0.5, 1.2], fast: 0.8, trott: [0.4, 1] },
    vanligt: { vikt: [1, 1, 1.2], antal: [5, 8], ner: [0.9, 1.12], upp: [0.92, 1.1], fast: 0.35, trott: [0.1, 0.95] },
    latt: { vikt: [0.4, 1.8, 0.7], antal: [9, 13], ner: [0.6, 0.74], upp: [0.72, 0.86], fast: 0.06, trott: [0, 0.75] },
    stilla: { vikt: [1.1, 0.4, 1.3], antal: [4, 6], ner: [1, 1.2], upp: [0.95, 1.15], botten: [0.8, 1.4], fast: 0.3, trott: [0.2, 0.95] },
    langsamt: { vikt: [0.7, 0.5, 1.4], antal: [4, 5], ner: [2, 2.6], upp: [1, 1.2], topp: [0.2, 0.5], fast: 0.4, trott: [0.25, 1] },
    korta: { vikt: [0.5, 1.4, 0.5], antal: [5, 7], ner: [0.75, 0.9], upp: [0.8, 0.95], korta: [4, 7], fast: 0, trott: [0.1, 0.85] },
  },
  mark: {
    tungt: { vikt: [2, 0.5, 0.8], antal: [2, 3], ner: [1, 1.2], upp: [1.35, 1.6], topp: [0.5, 1], slapper: true, trott: [0.55, 1] },
    vanligt: { vikt: [1, 1, 1], antal: [5, 7], ner: [0.92, 1.1], upp: [0.92, 1.1], trott: [0.1, 1] },
    latt: { vikt: [0.4, 1.7, 0.6], antal: [8, 12], ner: [0.68, 0.8], upp: [0.68, 0.8], trott: [0, 0.8] },
    raka: { vikt: [0.7, 0.9, 1.4], antal: [6, 9], ner: [1.05, 1.3], upp: [0.85, 1], lag: [0.3, 0.4], trott: [0.05, 0.75] },
    axlar: { vikt: [1, 1.1, 0.4], antal: [1, 1], ner: [1, 1], upp: [1, 1.1], axlar: [8, 13], trott: [0.3, 0.6] },
    haller: { vikt: [1.2, 0.5, 0.9], antal: [3, 4], ner: [1, 1.15], upp: [1, 1.2], haller: [4.5, 8], trott: [0.3, 1] },
  },
  rodd: {
    vanligt: { vikt: [1, 1, 1], antal: [7, 9], ner: [0.92, 1.1], upp: [0.92, 1.1], trott: [0.1, 1] },
    tungt: { vikt: [1.6, 0.5, 0.8], antal: [4, 5], ner: [1.05, 1.3], upp: [1.15, 1.35], trott: [0.4, 1] },
    stilla: { vikt: [0.6, 0.6, 1.5], antal: [5, 7], ner: [1.2, 1.6], upp: [0.95, 1.1], topp: [0.6, 1.1], trott: [0.2, 0.9] },
    snabbt: { vikt: [0.4, 1.7, 0.5], antal: [10, 14], ner: [0.62, 0.74], upp: [0.72, 0.84], trott: [0, 0.8] },
  },
  frivand: {
    ett: { vikt: [1.2, 0.7, 0.9], antal: [1, 1], ner: [1, 1.15], upp: [1.05, 1.25], trott: [0.6, 0.9] },
    vanligt: { vikt: [1, 1, 1], antal: [3, 4], ner: [0.94, 1.08], upp: [0.94, 1.08], trott: [0.2, 1] },
    manga: { vikt: [0.5, 1.4, 0.4], antal: [6, 8], ner: [0.72, 0.84], upp: [0.74, 0.86], trott: [0.1, 0.95] },
    djupt: { vikt: [0.8, 0.4, 1.4], antal: [2, 4], ner: [1.2, 1.5], upp: [1, 1.15], botten: [0.7, 1.3], trott: [0.3, 1] },
  },
  // hantlarna (rum-gym-hantlar.js). satt: på vilket sätt
  curl: {
    bada: { vikt: [1.3, 0.8, 1], antal: [6, 9], ner: [0.95, 1.2], upp: [0.92, 1.1], topp: [0, 0.3], trott: [0.1, 1] },
    varannan: { vikt: [0.8, 1.4, 0.9], antal: [8, 12], ner: [0.9, 1.05], upp: [0.85, 1], satt: 'varannan', trott: [0.1, 0.9] },
    tummen: { vikt: [1, 1, 1], antal: [6, 8], ner: [1, 1.2], upp: [0.9, 1.05], satt: 'tummen', trott: [0.1, 0.9] },
    langsamt: { vikt: [0.5, 0.3, 1.4], antal: [4, 5], ner: [2, 2.6], upp: [1.2, 1.4], topp: [0.4, 0.8], trott: [0.2, 1] },
  },
  lyft: {
    sida: { vikt: [1, 1, 1.2], antal: [7, 10], ner: [0.95, 1.1], upp: [0.92, 1.08], topp: [0, 0.2], trott: [0.1, 1] },
    fram: { vikt: [0.9, 1, 0.8], antal: [6, 10], ner: [0.9, 1.05], upp: [0.9, 1.05], satt: 'fram', trott: [0.1, 0.9] },
    haller: { vikt: [0.6, 0.5, 1.2], antal: [4, 6], ner: [1.2, 1.5], upp: [1, 1.15], topp: [0.9, 1.7], trott: [0.3, 1] },
  },
  press: {
    bada: { vikt: [1.2, 0.8, 1], antal: [5, 8], ner: [0.95, 1.15], upp: [0.92, 1.1], topp: [0, 0.3], trott: [0.15, 1] },
    varannan: { vikt: [0.7, 1.4, 1], antal: [8, 12], ner: [0.9, 1.05], upp: [0.88, 1], satt: 'varannan', trott: [0.1, 0.9] },
    knan: { vikt: [1.1, 0.9, 0.5], antal: [4, 6], ner: [1, 1.2], upp: [0.95, 1.05], topp: [0.2, 0.5], satt: 'knan', trott: [0.4, 1] },
  },
  utfall: {
    vanligt: { vikt: [1, 1, 1], antal: [6, 10], ner: [0.95, 1.1], upp: [0.95, 1.1], trott: [0.1, 1] },
    djupt: { vikt: [0.6, 0.4, 1.3], antal: [4, 6], ner: [1.2, 1.45], upp: [1.05, 1.2], botten: [0.5, 1.1], trott: [0.3, 1] },
  },
  hantelboj: {
    vanligt: { vikt: [1, 1, 1], antal: [6, 9], ner: [0.95, 1.1], upp: [0.95, 1.1], trott: [0.1, 1] },
    snabbt: { vikt: [0.4, 1.5, 0.5], antal: [10, 13], ner: [0.7, 0.8], upp: [0.75, 0.86], trott: [0, 0.8] },
    stilla: { vikt: [1, 0.4, 1.3], antal: [4, 6], ner: [1.2, 1.5], upp: [1, 1.15], botten: [0.8, 1.6], trott: [0.3, 1] },
  },
  // (fart: mot den vanliga. tid: hur länge varje omgång håller på. omg: hur många. fotbyte: springer i det)
  rep: {
    jamnt: { vikt: [1, 1, 1], omg: [2, 3], tid: [5.5, 9], fart: [0.95, 1.05] },
    ruscher: { vikt: [0.6, 1.5, 0.8], omg: [3, 4], tid: [2.6, 4.4], fart: [1.12, 1.24], fotbyte: 0.8 },
    langt: { vikt: [0.5, 1.1, 1.2], omg: [1, 1], tid: [11, 17], fart: [0.86, 0.96], fotbyte: 0.3 },
  },
  situps: {
    vanligt: { vikt: [1, 1, 1], antal: [6, 9], ner: [0.94, 1.08], upp: [0.94, 1.08], trott: [0.1, 1] },
    vridna: { vikt: [0.5, 1.4, 1], antal: [6, 10], ner: [0.95, 1.1], upp: [0.95, 1.1], vrid: true, trott: [0.1, 0.9] },
    snabbt: { vikt: [0.3, 1.5, 0.5], antal: [10, 14], ner: [0.7, 0.8], upp: [0.72, 0.84], trott: [0, 0.85] },
    langsamt: { vikt: [1.3, 0.3, 1.1], antal: [4, 6], ner: [1.7, 2.2], upp: [1.1, 1.3], trott: [0.3, 1] },
  },
};

// Där man kan ställa sig och vila: noder i nätet (NAT i rum-gym-ihop.js), och hur gärna. De mitt i vägen väger lite.
const PLATSER = { vilaH: 1, vilaF: 1.2, andan: 1.2, hejaH: 0.7, hejaV: 0.35, brakV: 0.5, brakH: 0.6, lyft0: 0.7, lyft2: 0.7, sten: 0.6, horn: 0.4, h2: 0.5, m0: 0.3, t1: 0.35 };
// Vilka platser man ser bänken och plattformen bra från, och var man vankar.
const SER = { bank: ['vilaF', 'hejaH', 'brakH', 'vilaH'], platt: ['andan', 'hejaV', 'brakV', 'rep'] };
const VANKAR = [['hejaH', 'vilaF'], ['andan', 'hejaV'], ['vilaF', 'lyft2'], ['andan', 'lyft0'], ['m0', 'h2'], ['vilaF', 'vilaH'], ['brakV', 'brakH']];

export function passet(G) {
  const { V, folk, nu, slump, SK, Bk, MATT, IH, blanda, hall, ga, star, staende, huvudet, ur, andas, MOT_EN } = G;
  const { HANG, HOFT, KORS, EN } = G.armar; const N = IH.NAT.noder; const sp = (i) => (i ? 1 : -1);
  const langt = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lott = (l) => { let r = slump(0, l.reduce((s, x) => s + x[1], 0)); for (const [n, v] of l) { r -= v; if (r <= 0 && v > 0) return n; } return (l.filter((x) => x[1] > 0).pop() || l[0])[0]; };
  const ur1 = (l) => l[Math.floor(slump(0, l.length - 0.001))];

  // ---------- turen vid bänken ----------

  // press och pass: de som är lottade. rad: hur många set den senaste har kört i följd. tomT: bänken är tom till dess.
  const T = { press: null, pass: null, rad: 0, sist: null, tomT: -99, tomF: -99, igen: false };
  const tomt = () => !Bk.pressar && nu() < Math.min(T.tomT, Bk.vila);
  // hur länge sedan det var hens tur, 0–2,5
  const vantat = (x) => kl((nu() - x.senast) / 80, 0, 2.5);
  // Setet är slut: vem tar nästa? hjalp: den som passade. kan: får samma person ta ett till?
  function efter(o1, hjalp, kan = true) {
    const c = folk.find((x) => x !== o1 && x !== hjalp); const ledigt = !c.gor && !c.arende && !c.ytor && c.gest >= 0; T.rad = T.sist === o1 ? T.rad + 1 : 1; T.sist = o1;
    const vad = lott([
      ['igen', kan && hjalp && T.rad < 3 && o1.slut < 0.3 ? 0.6 : 0],
      ['byter', hjalp ? 0.7 : 0],
      ['ny', 0.2 + 0.6 * vantat(c)],
      ['tomt', nu() - T.tomF > 25 ? 2.6 : 0],
    ]);
    T.igen = vad === 'igen'; T.press = vad === 'igen' ? o1 : vad === 'byter' ? hjalp : vad === 'ny' ? c : null; T.pass = null;
    if (vad === 'igen') T.pass = !ledigt || slump() < 0.75 ? hjalp : c;
    else if (vad === 'byter') T.pass = !ledigt || slump() < 0.6 ? o1 : c;
    else if (vad === 'ny') T.pass = slump() < 0.5 ? o1 : hjalp || o1;
    else { T.tomF = nu(); T.tomT = nu() + slump(40, 130); const l = folk.map((x) => [x, 0.15 + vantat(x)]); T.press = lott(l); T.pass = ur1(folk.filter((x) => x !== T.press)); }
    return vad;
  }
  // l: de som kan (rum-gym.js), den som har väntat längst först
  const naste = (l) => (l.includes(T.press) ? T.press : l[0]);
  const passare = (l) => (l.includes(T.pass) && !T.pass.bad ? T.pass : l[0]);
  // Den som passar och ska göra det en gång till står kvar på pallen medan den andra vilar på bänken.
  const stannar = (o1) => Boolean(T.igen && Bk.pressar && Bk.pressar === T.press && T.pass === o1 && Bk.fas === 'klar');

  // ---------- uppläggen ----------

  // Dagsformen: vad var och en har lust med just i dag
  const dag = new Map(folk.map((x) => [x, {}]));
  const form = (o1, n) => { const d = dag.get(o1); return (d[n] = d[n] || 0.35 + 1.5 * slump() ** 1.4); };
  const forra = new Map();
  const mellan = (a, hel) => (a ? (hel ? Math.floor(slump(a[0], a[1] + 0.999)) : slump(a[0], a[1])) : 0);
  // → { namn, antal, ner, upp, botten, topp, fast, tr(i), … } för ett set
  function upplagg(o1, ovn) {
    const i = folk.indexOf(o1); const nyckel = o1.k + ovn; const l = Object.keys(UPP[ovn]).filter((n) => n !== forra.get(nyckel));
    const namn = o1.uppV && UPP[ovn][o1.uppV] ? o1.uppV : lott(l.map((n) => [n, UPP[ovn][n].vikt[i] * form(o1, ovn + n)])); forra.set(nyckel, namn);
    const u = UPP[ovn][namn]; const antal = mellan(u.antal, true) + (u.antal ? G.extra(o1) : 0); const [t0, t1] = u.trott || [0, 1]; const L1 = o1.satt.lyft;
    return {
      namn, antal, ner: mellan(u.ner) * L1[1], upp: mellan(u.upp) * L1[0], vila: L1[2], botten: mellan(u.botten), topp: mellan(u.topp) + L1[3], fast: slump() < (u.fast || 0), tr: (n) => lerp(t0, t1, n / Math.max(1, antal)),
      korta: mellan(u.korta, true), lag: mellan(u.lag), axlar: mellan(u.axlar, true), haller: mellan(u.haller), slapper: Boolean(u.slapper), vrid: Boolean(u.vrid), satt: u.satt,
      omg: mellan(u.omg, true), tid: u.tid || [6, 9], fart: mellan(u.fart) || 1, fotbyte: slump() < (u.fotbyte || 0),
    };
  }

  // ---------- var man ställer sig ----------

  const B = MATT.bank; const PL = MATT.platt; const SC = MATT.sack; const TP = MATT.trappa;
  // fritt golv: inte i bänken, på plattformen, under säcken, i trappan eller i väggen
  function golvet(x, z) {
    const dx = x - B.x; const dz = z - B.z; const bx = dx * Math.cos(B.vr) - dz * Math.sin(B.vr); const bz = dx * Math.sin(B.vr) + dz * Math.cos(B.vr);
    if (Math.abs(bx) < 170 && bz > -250 && bz < 60) return false; if (Math.abs(bx) < 95 && bz > 0 && bz < 130) return false;
    if (Math.abs(x - PL.x) < PL.w / 2 + 34 && Math.abs(z - PL.z) < PL.d / 2 + 34) return false;
    if (SC && Math.hypot(x - SC.x, z - SC.z) < (G.boxar() ? 225 : 105)) return false; /* (den som boxas går runt säcken) */ if (TP && x < TP.x1 + 70) return false;
    return Math.abs(x) < MATT.SB - 85 && z > MATT.BAK + 70 && z < 370;
  }
  const andra = (o1) => folk.filter((x) => x !== o1);
  const fri = (o1, x, z, l = 116) => andra(o1).every((y) => langt([y.x, y.z], [x, z]) > l && !(y.mal && langt(y.mal, [x, z]) < l) && !(y.bokad && langt(y.bokad, [x, z]) < l) && !(y.ytor || []).some((q) => langt(q, [x, z]) < l) && !(y.upptar || []).some((q) => langt(q, [x, z]) < l));
  // en fläck vid noden n, aldrig exakt samma. → { x, z } eller null
  function flack(o1, n, ut = 42) {
    for (let i = 0; i < 5; i++) { const x = N[n][0] + slump(-ut, ut); const z = N[n][1] + slump(-ut, ut); if (golvet(x, z) && fri(o1, x, z)) return { x, z }; }
    return null;
  }
  // Det finns alltid något att titta åt: den som lyfter, någon av de andra eller en själv. Aldrig med ryggen mot en.
  function mot(o1, S) { const l = [['en', 0.7], ...andra(o1).map((x) => [x, Bk.pressar === x || x.gor ? 1.4 : 0.7])]; const m = lott(l); const p = m === 'en' ? [MOT_EN.x, MOT_EN.z] : [m.x, m.z]; return { vem: m, vr: kl(Math.atan2(p[0] - S.x, p[1] - S.z) + slump(-0.25, 0.25), -1.15, 1.15) }; }
  // → { n, x, z, vr, vem } eller null. l: bara de här noderna
  function viloplats(o1, l = Object.keys(PLATSER)) {
    const kvar = l.filter((n) => N[n] && n !== o1.vilF && !IH.passeras(o1, n) && !(SK.nu && IH.NAT.pa.includes(n)));
    while (kvar.length) { const n = lott(kvar.map((k) => [k, PLATSER[k] || 0.5])); kvar.splice(kvar.indexOf(n), 1); const S = flack(o1, n); if (S && langt([S.x, S.z], [o1.x, o1.z]) > 70) return { n, ...S, ...mot(o1, S) }; }
    return null;
  }
  function* gar(o1, n, S, pa = null) {
    o1.vilF = n; o1.blick = null; G.slapp(o1); const arm = slump() < 0.2 ? HOFT : null; const fr = nu();
    if (arm) yield* blanda(o1, () => star(o1, arm), 0.55);
    yield* ga(o1, [...IH.vag(o1, n), [S.x, S.z]], S.vr, pa, arm ? { arm, u: () => nu() - fr } : null); o1.var = 'runda';
    if (S.vem) { o1.valV = S.vem; o1.valT = nu() + slump(1.5, 5); }
  }

  // ---------- ärendena ----------

  // Fram till tavlan: läser sin rad, och skakar på huvudet eller nickar
  function* tavlan(o1, bryt) {
    const S = flack(o1, 'h2', 34); if (!S) return; const P = MATT.tavla; const rad = V(P.x + slump(-60, 60), P.y + slump(-40, 30), MATT.BAK); const vr = Math.atan2(rad.x - S.x, rad.z - S.z);
    yield* gar(o1, 'h2', { ...S, vr: vr + (S.x > P.x ? -1 : 1) * slump(0.1, 0.5) }, rad); if (bryt()) return;
    const arm = ur1([HOFT, KORS, HANG, EN]); const tid = slump(2.4, 5); if (arm === EN) o1.en = o1.tvM > 0 ? 1 : 0;
    yield* blanda(o1, () => star(o1, arm), 0.7); yield* hall(o1, (s) => { o1.blick = V(rad.x + 40 * mjuk(s / 1.6) * Math.sin(s * 0.9), rad.y, rad.z); return star(o1, arm); }, (s) => s > tid || bryt()); if (bryt()) return;
    const kvar = SK.data && SK.data[o1.vem] && SK.data[o1.vem].kvar;
    if (kvar) { const h = huvudet(o1); const v0 = Math.atan2(rad.x - h.x, rad.z - h.z); const l = langt([rad.x, rad.z], [h.x, h.z]); yield* hall(o1, (s) => { const v = v0 + 0.3 * Math.sin(s * 6) * mjuk(s * 3) * (1 - mjuk((s - 1) * 3)); o1.blick = V(h.x + l * Math.sin(v), rad.y - 30 * mjuk(s), h.z + l * Math.cos(v)); return star(o1, arm); }, (s) => s > 1.5); } else { G.SM().vill(o1, 'nick', 0); yield* hall(o1, () => star(o1, arm), (s) => s > 1); }
    o1.blick = null;
  }
  // Går närmare och ser på när någon lyfter
  const lyfter = (o1) => [['bank', Bk.pressar && Bk.pressar !== o1 && ['ligger', 'av', 'pressar', 'pa vag'].includes(Bk.fas) ? Bk.pressar : null], ['platt', G.tredje() && G.tredje() !== o1 && G.tredje().gor === 'platt' ? G.tredje() : null]].filter((x) => x[1]);
  function* ser(o1, bryt) {
    const [vad, x] = ur1(lyfter(o1)) || []; if (!x) return; const S = viloplats(o1, SER[vad]); if (!S) return; S.vem = x; S.vr = kl(Math.atan2(x.x - S.x, x.z - S.z) + slump(-0.2, 0.2), -1.5, 1.5);
    yield* gar(o1, S.n, S, huvudet(x)); if (bryt()) return; const tid = slump(6, 15); o1.valV = x; o1.valT = nu() + tid; yield* G.vilar(o1, tid, bryt);
  }
  // Fram till den som står och vilar, och de pratar en stund: en i taget, och den andra nickar
  const ledigast = (o1) => andra(o1).filter((x) => x.gest >= 0 && !x.vart && !x.ytor && Bk.pressar !== x && Bk.passar !== x && x.var !== 'pass' && !x.arende && !x.vill && !x.bad && golvet(x.x, x.z));
  function* snack(o1, bryt) {
    const x = ur1(ledigast(o1)); if (!x) return; let S = null; let n = null;
    // (bredvid, inte framför: då syns båda)
    const l1 = Object.keys(N).filter((k) => !['pass', 'bank', 'r3', 'r4', 'sack', 'handskar'].includes(k)); const sida = slump() < 0.5 ? -1 : 1;
    for (let i = 0; i < 12 && !S; i++) {
      const v = slump(-0.25, 0.6); const l = slump(116, 134); const p = { x: x.x + (i % 2 ? -sida : sida) * l * Math.cos(v), z: x.z - l * Math.sin(v) }; const till = (k) => langt(N[k], [p.x, p.z]);
      const k = l1.reduce((a, b) => (till(b) < till(a) ? b : a)); if (till(k) < 80 && langt(N[k], [x.x, x.z]) > 84 && golvet(p.x, p.z) && fri(o1, p.x, p.z, 110)) { S = p; n = k; }
    }
    if (!S) return; S.vr = kl(Math.atan2(x.x - S.x, x.z - S.z), -1.3, 1.3); S.vem = x;
    yield* gar(o1, n, S, huvudet(x)); const tid = slump(7, 16); const fr = nu(); let nasta = nu() + 0.5; let tur = slump() < 0.7 ? o1 : x; const kvar = () => x.gest >= 0 && !x.vart && langt([x.x, x.z], [o1.x, o1.z]) < 190;
    o1.valV = x; o1.valT = nu() + tid; const SM = G.SM();
    if (kvar()) yield* G.vilar(o1, tid, () => {
      if (kvar() && nu() - fr < tid) { x.valV = o1; x.valT = nu() + 0.6; x.lyss = nu() + 0.3; }
      if (nu() > nasta && kvar()) { SM.vill(tur, 'prat', 0); const an = tur === o1 ? x : o1; if (slump() < 0.6) SM.vill(an, 'nick', slump(0.8, 1.8)); nasta = nu() + slump(1.9, 3.6); if (slump() < 0.6) tur = an; }
      return bryt() || !kvar();
    });
  }
  // Av och an några vändor, med händerna i sidan eller hängande
  function* vankar(o1, bryt) {
    const [a, b] = ur1(VANKAR.filter((p) => p.every((n) => N[n] && IH.fritt(o1, n)))) || []; if (!a) return;
    const forst = langt(N[a], [o1.x, o1.z]) < langt(N[b], [o1.x, o1.z]) ? [b, a] : [a, b]; const arm = slump() < 0.55 ? HOFT : null; const fr = nu(); const gang = 2 + Math.floor(slump(0, 2.6));
    G.slapp(o1); o1.blick = null; if (arm) yield* blanda(o1, () => star(o1, arm), 0.6);
    for (let i = 0; i < gang && !bryt(); i++) {
      const n = forst[i % 2]; const S = flack(o1, n, 30); if (!S || !IH.fritt(o1, n)) break; const m = mot(o1, S);
      yield* ga(o1, i ? [[S.x, S.z]] : [...IH.vag(o1, n), [S.x, S.z]], m.vr, null, arm ? { arm, u: () => nu() - fr } : null); o1.var = 'runda'; o1.valV = m.vem; o1.valT = nu() + 3; const s0 = slump(0.3, 1.6);
      yield* hall(o1, () => { G.tittaPa(o1); return arm ? star(o1, arm) : star(o1); }, (s) => s > s0 || bryt());
    }
    if (arm) yield* blanda(o1, () => star(o1), 0.6);
  }

  // Tänjer. Varje sätt: hur bålen är (kropp) och armarna, k: hur långt in i det (0–1), s: vilken sida, T: hur länge
  const over = (p, F, i, k) => { const l = (F.a + F.b) * F.al; return { hand: 'vila', p: ur(p, sp(i) * F.w * lerp(1.05, 0.1, k), F.torso + lerp(4, 0.42 * l + 24, k), 4), y: V(-sp(i) * 0.75, 0.65, 0.1), z: V(sp(i) * 0.4, 0.6, -0.6), pole: V(sp(i), 0.5, 0.1) }; };
  // armarna rakt ner från axlarna, hur mycket hen än lutar sig
  const LODA = (p, F) => { const l = (F.a + F.b) * F.al * 0.98; return [0, 1].map((i) => ({ hand: 'vila', p: ur(p, sp(i) * F.w * 0.94, F.torso - 6 - l * Math.cos(p.lut), l * Math.sin(p.lut)), y: V(0, -1, 0.05), z: V(-sp(i) * 0.3, 0, 1), pole: V(sp(i) * 0.5, 0, -1) })); };
  const TANJ = {
    // åt sidan, med den ena armen över huvudet
    sida: { tid: [2.8, 4.2], in: 1, bada: true, st: (o1, k, s) => { const p = staende(o1); const i = s > 0 ? 0 : 1; const d = -sp(i); p.sida -= d * 0.27 * k; p.hx += -d * 7 * k; p.huvud[2] -= d * 0.1 * k; return star(o1, (q, F) => { const a = HOFT(q, F); a[i] = over(q, F, i, 0.25 + 0.75 * k); return a; }, 0, o1, p); } },
    // en arm tvärs över bröstet, med den andra handen om armbågen
    axel: { tid: [2.6, 4], in: 0.7, bada: true, st: (o1, k, s, T) => { const p = staende(o1); const i = s > 0 ? 0 : 1; const e = -sp(i); p.vrid += e * 0.16 * k; const drag = 1.5 * k * Math.sin(T * 1.7); return star(o1, (q, F) => { const a = []; a[i] = { hand: 'vila', p: ur(q, e * (F.w * 0.42 + drag), F.torso * 0.7, F.depth + 20), y: V(e, 0.12, 0.1), z: V(0, 0.35, 1), pole: V(sp(i) * 0.6, -0.5, 0.9) }; a[1 - i] = { hand: 'vila', p: ur(q, sp(i) * 2 + e * drag, F.torso * 0.6, F.depth + 33), y: V(sp(i) * 0.6, 0.75, -0.1), z: V(0, 0.1, 1), pole: V(e, -0.8, 0.4) }; return a; }, 0, o1, p); } },
    // vrider överkroppen åt vart håll, med händerna framför bröstet
    vrid: { tid: [4, 6.5], in: 0.8, st: (o1, k, s, T) => { const p = staende(o1); const v = 0.62 * k * Math.sin(T * 2.1) * s; p.vrid += v; p.hv -= 0.6 * v; p.huvud[1] += 0.25 * v; return star(o1, (q, F) => [0, 1].map((i) => ({ hand: 'vila', p: ur(q, sp(i) * 9, F.torso * 0.66, F.depth + 19), y: V(-sp(i) * 0.96, 0.1, 0.2), z: V(0, 0.4, 0.9), pole: V(sp(i), -0.1, 0.3) })), 0, o1, p); } },
    // viker sig fram med raka ben och låter armarna och huvudet hänga, och gungar lite
    tar: { tid: [4, 6.5], in: 1.5, ut: 1.3, st: (o1, k, s, T) => { const p = staende(o1); const g = k * (1 + 0.05 * Math.sin(T * 2.4)); p.lut += 1.22 * g; p.vrid *= 1 - k; p.hoft[1] -= 19 * k; p.hoft[0] -= 3 * k; p.huvud[0] += 0.22 * k; return star(o1, LODA, 0, o1, p); } },
  };
  function* tanjer(o1, bryt) {
    // (där hen är, om det är en bra plats, annars en bit bort)
    if (o1.var === 'pass' || !golvet(o1.x, o1.z) || slump() < 0.6) { const S = viloplats(o1); if (S) yield* gar(o1, S.n, S); if (bryt() || !golvet(o1.x, o1.z)) return; }
    const l = Object.keys(TANJ).filter((n) => n !== o1.tanjF).map((n) => [slump(), n]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, slump() < 0.55 ? 2 : 1);
    for (const n of l) {
      const S = TANJ[n]; o1.tanjF = n; const s0 = slump() < 0.5 ? -1 : 1;
      for (const s of S.bada ? [s0, -s0] : [s0]) {
        if (bryt()) return; const fr = nu(); const tid = slump(...S.tid); let k = 0; const st = () => S.st(o1, k, s, nu() - fr); o1.blick = null; G.andasTill(o1, 0.3);
        yield* blanda(o1, st, 0.85); yield* hall(o1, (x) => { k = mjuk(x / S.in); return st(); }, (x) => x > tid || (bryt() && x > 0.3));
      }
      yield* blanda(o1, () => star(o1), S.ut || 0.9);
    }
  }
  function* annanstans(o1, bryt) { const S = viloplats(o1); if (!S) return; yield* gar(o1, S.n, S); if (!bryt()) yield* G.vilar(o1, slump(4, 13), bryt); }

  // vikt: hur ofta (DL, DT, DJ); kan: går det nu?
  const AR = {
    tavlan: { vikt: [0.5, 0.4, 0.6], gor: tavlan, kan: (o1) => IH.fritt(o1, 'h2') && !G.boxar() },
    ser: { vikt: [1, 0.7, 1], gor: ser, kan: (o1) => lyfter(o1).length > 0 },
    snack: { vikt: [2, 3.2, 1.4], gor: snack, kan: (o1) => ledigast(o1).length > 0 },
    vankar: { vikt: [0.5, 1, 0.3], gor: vankar, kan: () => true },
    tanjer: { vikt: [0.7, 0.9, 1.3], gor: tanjer, kan: () => true },
    annanstans: { vikt: [0.6, 0.6, 0.6], gor: annanstans, kan: () => true },
  };
  for (const o1 of folk) o1.arT = slump(4, 40);
  const mojliga = (o1) => Object.keys(AR).filter((n) => n !== o1.arF && !andra(o1).some((x) => x.arende === n) && AR[n].kan(o1));
  // Har hen lust att göra något annat än att träna just nu?
  // (inte medan medicinbollen flyger över golvet)
  const sugen = (o1) => !G.stilla && nu() > o1.arT && o1.slut < 0.5 && !G.bollen() && !SK.nu && !SK.ko.length && mojliga(o1).length > 0;
  function* arende(o1, bryt) {
    const l = mojliga(o1); if (!l.length) return; const i = folk.indexOf(o1); const n = l.includes(o1.arV) ? o1.arV : lott(l.map((k) => [k, AR[k].vikt[i] * form(o1, k)]));
    o1.arende = o1.arF = n; o1.gest = -1;
    try { yield* AR[n].gor(o1, bryt); } finally { o1.arende = null; o1.blick = null; o1.minNu = 'bas'; o1.arT = nu() + (slump() < 0.3 ? 0 : slump(5, 32)); }
  }

  return { T, naste, passare, efter, stannar, tomt, upplagg, form, lott, sugen, arende, viloplats, gar, golvet, UPP, AR, TANJ };
}
