// Gången i gymmet (ga i rum-gym.js): hur stegen läggs, hur foten rullar och hur högt höften går. Bara räkning, ingen
// three.js, i cm och radianer.
//
// Stegen räknas i b: steg n sätts ner vid b = n − 0,2 och börjar vid n − 1, så båda fötterna är i golvet en femtedel av
// varje steg, som när man promenerar. Foten som bär rullar från hälen över sulan till tån utan att glida (rull), och
// höften vilar på benen (hoftvag): den är så hög som de räcker till, högst mitt över den fot som bär, sjunker när nästa häl
// tar i och knät ger efter för tyngden. Den räknas ett steg i förväg, ur stegen som de faktiskt läggs, så att
// foten i golvet alltid når ner, också i en sväng eller av pallen.

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const lerp = (a, b, s) => a + (b - a) * s;
// mjukare än mjuk: ingen knyck i kraften heller, som när en arm eller ett ben flyttas av sig själv
export const mj = (x) => { const t = kl(x); return t * t * t * (10 + t * (6 * t - 15)); };
export const vinkel = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
// Darret när det är tungt: tre takter som inte går jämnt upp, så att det inte surrar som en maskin (ungefär −1 till 1).
export const darr = (t, f = 0) => 0.5 * Math.sin(t * 37 + f) + 0.3 * Math.sin(t * 53.7 + f * 2.3) + 0.35 * Math.sin(t * 23.1 + f * 3.1);
// Kroppens små rörelser när man står still, aldrig lika två gånger.
export const gung = (x) => 0.62 * Math.sin(x) + 0.38 * Math.sin(x * 1.618 + 1.9);
// Ett andetag (0–1 över varvet u): in går fortare än ut, och sedan vilar bröstet en stund.
export const andetag = (u) => { const x = u - Math.floor(u); return x < 0.36 ? mjuk(x / 0.36) : x < 0.86 ? 1 - mjuk(1 - (1 - (x - 0.36) / 0.5) ** 1.5) : 0; };

// en mjuk kurva genom punkterna (xs stigande), utan att gå förbi dem
function kurva(xs, ys, x, m0 = 0, m1 = 0) {
  const n = xs.length - 1; if (x <= xs[0]) return ys[0]; if (x >= xs[n]) return ys[n];
  let i = 0; while (x > xs[i + 1]) i++;
  const d = (k) => (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]);
  const m = (k) => { if (k === 0) return m0; if (k === n) return m1; const a = d(k - 1); const b = d(k); return a * b > 0 ? (2 * a * b) / (a + b) : 0; };
  const h = xs[i + 1] - xs[i]; const u = (x - xs[i]) / h; const u2 = u * u; const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * h * m(i + 1);
}

// Foten lutad v (hälen upp: v > 0, tån upp: v < 0) och rullande på sulan: hur långt fram och hur mycket högre än när foten
// står platt fotleden är. (Sulan är en ellips, 19 lång åt vart håll och 3 tjock, med mitten 8 framför och 10 under leden.)
const SULA = { a: 19.2, c: 3, z: 8, y: -10 };
export function rull(v) {
  const s = Math.sin(v); const c = Math.cos(v); const R = Math.hypot(SULA.a * s, SULA.c * c);
  const z = SULA.z + (SULA.a ** 2 * s) / R; const y = SULA.y - (SULA.c ** 2 * c) / R;
  return [z - (y * s + z * c), -(y * c - z * s) - 13];
}

const HAL = 0.3; const FRAM = 0.29; const SVING = 0.8;

// Hur var och en går och står. DL går som om ryggen var för bred för armarna: bredbent med tårna utåt, vaggande från fot till
// fot, långsamt och med hakan uppe. DT har alltid lite bråttom: korta studsiga steg uppe på tårna, framåtlutad och med armbågarna
// böjda. DJ släntrar: långa låga steg med höften först, axlarna hängande, armarna som pendlar efter och blicken i golvet.
//
// Gången. steg: av benets längd; takt: steg i sekunden; bredd: mellan fötterna, av kroppens; tar: fötterna utåt (radianer); sida:
// hur mycket tyngden flyttas; vagg: bålen lutad över den fot som bär; list: höften som sjunker över benet i luften; hoft och
// axlar: hur mycket de vrids mot varandra; fore: höften framför axlarna; lut: framåt; studs: hur mycket lägre när foten tar
// emot; ta och tid: hur högt hälen är när tån lämnar golvet (korta ben, stora skor: mindre), och hur tidigt den börjar
// lyfta; hog: foten högre i luften; nick och blick: huvudet i takt med stegen, och hur högt hen tittar.
// Armarna. ut och ned: överarmen och underarmen ut från kroppen; hand: handryggen framåt; arm och boj: svinget och armbågarna i det;
// bas: böjda från början; bak: armbågen bakåt; lika: höger och vänster; w och z: pendeln, hur snabb och hur trög den är.
// Stående. brett: mellan fötterna; fram: den fria foten; hang: höften åt sidan; axel: axlarna upp; rak: bålen; byter: hur ofta
// tyngden byter ben; vipp: gungar upp på tå; lugn: hur lång tid det tar att ändra ställning.
// Allt annat i gymmet, samma tre sätt. kvick: gester, klapp och huvudvridningar mot det vanliga; lyft: [upp, ner, vila emellan,
// stilla där uppe (sekunder)]; sats: hur många gånger hen tar sats före marklyftet; res: hur mycket hen lutar sig fram för att
// komma upp eller ner; sidan: hur ofta händerna är i sidan på vägen från stången; klapp: hur stora applåderna är.
// vilor: hur gärna hen står med händerna i sidan, en hand i sidan, armarna i kors, hängande, rullar axlarna, skakar loss.
// sitt: knäna isär och fötterna fram (cm), tårna utåt, bålen framåt, huvudet, händerna ut och fram på låren, armbågarna ut, om
// foten vickar, och om hen lutar sig bakåt på händerna. pust (händerna på knäna): mellan fötterna, huvudet, hur djupt, och om den
// ena armen hänger. lig (bänken): fötterna isär, fram, utåt och på tå.
// hantel: mellan fötterna, armarna ut, bålen, knäna böjda och hur mycket de fjädrar med i varje lyft.
// tio (armhävningarna): mellan händerna, mellan fötterna (cm), tiden, höften som hänger (cm) och huvudet.
const SATT = {
  dl: {
    steg: 0.66, takt: 1.58, bredd: 0.4, tar: 0.32, sida: 7, vagg: 0.075, list: 0.05, hoft: 0.06, axlar: 0.19, fore: 0, lut: -0.01, studs: 0, ta: 0.5, tid: 0.62, hog: 0, nick: 0, blick: 14, glans: 0.4,
    ut: 0.4, ned: 0.13, hand: 0.75, arm: 0.2, boj: 0.1, bas: 0.3, bak: 0, lika: [1, 1], w: 10, z: 0.6,
    brett: 0.54, fram: [0, 5], hang: 4, axel: 1, rak: -0.022, byter: [4, 10], vipp: 0, lugn: 1.06,
    kvick: 0.86, lyft: [1.1, 1.08, 1.3, 0], sats: [0, 1.6], res: 1.3, sidan: 0.9, klapp: 1.25, vilor: [1.8, 0.7, 2.2, 1.7, 0.5, 0.3],
    sitt: { isar: 30, fram: 0, tar: 0.55, lut: 0.03, huvud: -0.1, ut: 5, hand: 10, arm: 0.75, vick: 0, bak: 0 }, pust: [0.7, -0.24, 0, 0], lig: [24, 20, 0.5, 0],
    hantel: { bred: 0.66, ut: 0.36, lut: -0.02, kn: 0, fj: 0 }, tio: [1.32, 19, 1.08, 0, 0],
  },
  dt: {
    steg: 0.68, takt: 2.2, bredd: 0.2, tar: 0.04, sida: 2, vagg: 0, list: 0.05, hoft: 0.13, axlar: 0.2, fore: -1, lut: 0.085, studs: 2, ta: 0.66, tid: 0.8, hog: 2, nick: 0.02, blick: 0, glans: 0.75,
    ut: 0.15, ned: 0.02, hand: 0, arm: 0.45, boj: 0.38, bas: 0.58, bak: -0.1, lika: [1, 1], w: 14, z: 0.6,
    brett: 0.36, fram: [2, 7], hang: 5, axel: 0.5, rak: 0.02, byter: [1.5, 4.2], vipp: 0.24, lugn: 0.86,
    kvick: 1.2, lyft: [0.86, 0.82, 0.45, 0], sats: [1.2, 3.99], res: 0.7, sidan: 0.3, klapp: 0.7, vilor: [1.1, 0.9, 0.7, 2.4, 0.9, 1.3],
    sitt: { isar: 2, fram: -7, tar: 0.1, lut: 0.2, huvud: -0.16, ut: -4, hand: 7, arm: 0, vick: 1, bak: 0 }, pust: [0.4, 0, -6, 0], lig: [9, 8, 0.15, 0.3],
    hantel: { bred: 0.4, ut: 0.23, lut: 0.035, kn: 2, fj: 4.5 }, tio: [1.16, 9, 0.84, 0, -0.06],
  },
  dj: {
    steg: 0.8, takt: 1.36, bredd: 0.2, tar: 0.2, sida: 4.5, vagg: -0.02, list: 0.1, hoft: 0.15, axlar: 0.08, fore: 4.5, lut: -0.075, studs: 0, ta: 0.72, tid: 0.62, hog: -0.4, nick: 0.055, blick: -40, glans: 0.4,
    ut: 0.1, ned: 0.01, hand: 0.25, arm: 0.33, boj: 0.1, bas: 0.13, bak: 0.05, lika: [0.6, 1.1], w: 6.5, z: 0.32,
    brett: 0.44, fram: [8, 15], hang: 9, axel: -3, rak: -0.045, byter: [5, 12], vipp: 0, lugn: 1.16,
    kvick: 0.82, lyft: [1.06, 1.18, 1.15, 0.16], sats: [0, 1.3], res: 1, sidan: 0.45, klapp: 0.6, vilor: [0.5, 2, 0.9, 3.3, 0.3, 0.3],
    sitt: { isar: 11, fram: 26, tar: 0.42, lut: 0.1, huvud: 0.12, ut: -4, hand: -6, arm: 0, vick: 0, bak: 1 }, pust: [0.48, 0.26, 8, 1], lig: [15, 36, 0.35, 0],
    hantel: { bred: 0.48, ut: 0.22, lut: -0.055, kn: 0, fj: 0 }, tio: [1.22, 13, 1.1, 4, 0.14],
  },
};
// (slut eller motvillig, tung 0–1: då orkar ingen hålla stilen, och alla släpar sig fram på ungefär samma sätt)
const SLAPP = { vagg: 0.02, lut: 0.03, studs: 0, hog: -0.5, blick: -50, ut: 0.14, ned: 0.01, arm: 0.2, boj: 0.1, bas: 0.16, bak: 0, axel: -2, rak: 0.02 };
export const sliten = (T, tung) => { const k = 0.75 * mjuk(tung / 0.9); if (k < 0.01) return T; const ut = { ...T }; for (const [n, x] of Object.entries(SLAPP)) ut[n] = lerp(T[n], x, k); return ut; };
// ben: lårets och underbenets längd ihop.
export const sattet = (k, ben) => ({ ...SATT[k], Ls: SATT[k].steg * ben });

// Hur långt benet får vara (av hela längden) när foten har burit i q steg: nästan rakt när hälen tar i, sedan ger knät efter
// för tyngden och rätas ut igen. a: stegets längd av det fulla.
// (en aning över ett: hoftvag går en bit under)
export const bar = (q, a) => 1.004 - 0.036 * a * Math.sin(Math.PI * kl(q / 0.46)) ** 2;
// Höftens väg under ett tak (tak(i): höjden som benen räcker till, PER värden per steg, n stycken): aldrig över det, aldrig
// brantare än BRANT cm per steg, och utan knyckar: det lägsta omkring, och sedan medelvärdet av det. Den räknas lite i
// taget, ungefär ett steg framåt, så att det inte hackar när någon börjar gå.
export const PER = 24; const BRANT = 34; const SER = 17; const LAGST = 2; const MJUKT = 4;
const VIKT = Array.from({ length: 2 * MJUKT + 1 }, (_, i) => (1 + Math.cos((Math.PI * (i - MJUKT)) / (MJUKT + 1))) / (2 * MJUKT + 2));
export function hoftvag(tak, n) {
  const minns = (f) => { const l = []; return (i) => { const k = kl(i, 0, n - 1); return l[k] === undefined ? (l[k] = f(k)) : l[k]; }; };
  const T = minns(tak);
  const brant = minns((i) => { let y = 1e9; for (let k = -SER; k <= SER; k++) y = Math.min(y, T(i + k) + (Math.abs(k) * BRANT) / PER); return y; });
  const lagst = minns((i) => { let y = 1e9; for (let k = -LAGST; k <= LAGST; k++) y = Math.min(y, brant(i + k)); return y; });
  const ut = minns((i) => VIKT.reduce((s, v, q) => s + v * lagst(i + q - MJUKT), 0));
  // (mellan värdena: en mjuk kurva, inte raka streck)
  return (x) => { const u = kl(x, 0, n - 1); const i = Math.min(n - 2, Math.floor(u)); const w = u - i; const [a, b, c, e] = [ut(i - 1), ut(i), ut(i + 1), ut(i + 2)]; return b + 0.5 * w * (c - a + w * (2 * a - 5 * b + 4 * c - e + w * (3 * (b - c) + e - a))); };
}

// Stegen längs en väg som är D lång. rikt(s): vägens riktning; vr: hur man står, slut: hur man ska stå. Är det långt att
// vända tas först små steg på stället (och likadant på slutet), aldrig hela varvet på en fot.
//   s(b), vr(b): var på vägen kroppen är och hur den är vänd; am(b): stegets längd av det fulla; M: antal steg
//   forst: foten som börjar (den på den sida dit man vänder)
export function stegplan({ D, Ls, rikt, vr, slut, forst = 0 }) {
  const A0 = vinkel(vr, rikt(Math.min(D, Ls * 0.5))); const A1 = vinkel(rikt(Math.max(0, D - Ls * 0.3)), slut);
  const nS = Math.abs(A0) > 0.75 ? Math.ceil((Math.abs(A0) - 0.45) / 0.95) : 0;
  const nE = Math.abs(A1) > 0.6 ? Math.ceil((Math.abs(A1) - 0.3) / 0.9) : 0;
  let w; let sum = 0;
  for (let n = D < 14 ? 0 : 1; ; n++) {
    const g = Array(n).fill(1); if (n) { g[0] *= nS ? 0.9 : 0.78; g[n - 1] *= 0.76; }
    w = [...Array(nS).fill(0.3), ...g, ...Array(nE).fill(0.1)]; if (!w.length) w = [0.2];
    sum = w.reduce((a, b) => a + b, 0); if (sum * Ls * 1.04 >= D || n > 60) break;
  }
  const M = w.length; const l = w.map((x) => (x * D) / sum); const ix = [...Array(M + 1).keys()];
  const S = [0]; for (const x of l) S.push(S[S.length - 1] + x);
  const Y = [vr];
  for (let n = 1; n <= M; n++) {
    const y = Y[n - 1];
    const d = n <= nS ? (n === 1 ? A0 : vinkel(y, rikt(S[n]))) / (nS - n + 1.35)
      : n > M - nE ? vinkel(y, slut) / (M - n + 1)
        : n === M ? vinkel(y, slut) : vinkel(y, rikt(Math.min(D, S[n] + Ls * 0.25))) + (nE && n === M - nE ? 0.25 * A1 : 0);
    Y.push(y + d);
  }
  const am = w.map((x, i) => kl(l[i] / Ls, x * 0.6, 1.05));
  const mitt = [-0.25, ...am.map((_, i) => i + 0.5), M + 0.5]; const hel = [0, ...am, 0];
  const f = A0 > 0.25 ? 1 : A0 < -0.25 ? 0 : nE ? ((M - nE + 1) % 2 ? (A1 > 0 ? 1 : 0) : (A1 > 0 ? 0 : 1)) : forst;
  return { M, forst: f, s: (b) => kurva(ix, S, kl(b, 0, M)), vr: (b) => kurva(ix, Y, kl(b, 0, M)), am: (b) => { if (b <= mitt[0] || b >= M + 0.5) return 0; let i = 0; while (b > mitt[i + 1]) i++; return lerp(hel[i], hel[i + 1], mjuk((b - mitt[i]) / (mitt[i + 1] - mitt[i]))); } };
}

// Var avtrycket efter steg n hamnar: där kroppen är vid b = n + FRAM, mitt i den tid foten bär.
export const avtryckVid = (n) => n + FRAM;

// Foten i golvet: hur den lutar vid b. n: steget som satte ner den (null: där den stod från början), upp: när den lyfts
// (null: den står kvar), am(b): stegens längd, ta: hur högt hälen går, tid: så lång del av ett steg tar det.
export function fotLutar(b, n, upp, am, ta, tid = 0.62) {
  let v = 0;
  if (n != null) v -= HAL * am(n - 0.3) * (1 - mjuk((b - (n - 0.2)) / 0.18));
  if (upp != null) v += ta * am(upp + 0.35) * kl((b - (upp - tid)) / tid) ** 1.9;
  return v;
}
// Foten i luften, w 0–1 genom svingen: [hur långt den har kommit, hur den lutar, hur högt över golvet sulan är]. v0 och v1:
// lutningen när den lämnar golvet och när den tar i igen. hinder: så mycket högre.
export const iLuften = (b, k) => (b - (k - 1)) / SVING;
export function svingen(w, v0, v1, a, hinder = 0) {
  const e = kurva([0, 1], [0, 1], w, 0.55 * a, 0.12);
  const v = kurva([0, 0.14, 0.52, 0.84, 1], [v0, v0 * 1.08, 0.02, v1 * 1.05, v1], w, 0.6 * v0, 0);
  return [e, v, (2.2 + 2.4 * a + hinder) * Math.sin(Math.PI * kl(w)) ** 1.3];
}
