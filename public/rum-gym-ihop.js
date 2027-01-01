// Det gänget gör ihop i gymmet (rum-gym.js), och det kameran och tavlan gör då:
//
//   nere på mattan   När någon ska göra sina tio lägger de två andra undan det de har, går fram till varsin sida om mattan
//                    och hejar (hejar), var och en på sitt sätt och aldrig likadant samtidigt. När hen är framme åker
//                    kameran ner till mattan (vyn nere i MATTEN), och tavlan räknar med en siffra som går att läsa från
//                    golvet. Efter den tionde står det 10 en stund, skulden kommer tillbaka, strecket stryks, och
//                    kameran åker upp. Är det flera på tur stannar den nere tills alla är klara.
//   er stång         Varje tia lägger tio kilo på en gemensam stång (lagstang i rum-gym-lokal.js), en sida var. De yttersta
//                    skivorna glider in när kameran är uppe igen. När ingen är skyldig något går alla tre dit och lyfter
//                    den (lyfter), en gång per omgång och enhet av sig självt, och sedan när man trycker på den.
//
// Den som är på väg någonstans för det här går längs nätet (NAT), den kortaste vägen mellan redskapen.
//
//   ihop(G) → { steg(d), vidare(d), nyData(), … }: steg före gängets ställningar, vidare efter (kameran, tavlan, skivorna)

import { darr } from './rum-gym-gang.js';
import { lastad } from './rum-gym-lokal.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const NARA = 104; // så nära går man inte den som står
const RULL = 240; // så långt rullar stången undan för kameran
const LYFT = 'rum-gym-lyft'; // den senaste omgången som är lyft på den här enheten

// Platserna där man hejar (V till vänster om mattan, H till höger), och vägarna mellan allt: punkter och kanter.
const NAT = {
  pa: ['matta', 'fa', 'fb', 'lyft1', 'brakV', 'brakH'], heja: { hejaV: { x: -140, z: 22, vr: 0.62 }, hejaH: { x: 146, z: 22, vr: -0.62 } },
  noder: {
    bank: [334, 63], r1: [502, 112], r2: [554, 10], r3: [580, -92], r4: [544, -204], pass: [448, -193], v1: [294, -232], v2: [218, -130], v3: [222, -10],
    h1: [80, -206], h2: [-60, -96], n1: [-165, -222], t0: [-286, -180], sack: [-338, -224], handskar: [-106, -250], tredje: [-416, 38], t1: [-296, -78], k0: [-206, -34], m0: [0, -56], hejaV: [-140, 22], hejaH: [146, 22],
    vilaH: [588, 172], vilaF: [224, 226], andan: [-180, 206], rep: [-350, 238], brakV: [-72, 150], brakH: [72, 150], matta: [0, 144], fa: [28, 288], fb: [-28, 288], lyft0: [-132, 356], lyft1: [0, 356], lyft2: [132, 356],
    spegel: [-430, -95], horn: [-515, -190], sten: [142, -208], hantlar: [414, 284],
  },
  kanter: 'bank-r1 r1-r2 r2-r3 r3-r4 r4-pass pass-v1 v1-v2 v2-v3 v3-bank v3-hejaH bank-hejaH bank-vilaF vilaF-hejaH vilaH-r1 vilaH-vilaF v1-h1 h1-h2 h2-m0 m0-v3 m0-hejaH m0-hejaV m0-matta h1-n1 n1-t0 t0-t1 tredje-t1 t1-k0 k0-hejaV k0-m0 h1-handskar h2-handskar handskar-n1 handskar-sack sack-n1 sack-t0 sack-t1 hejaV-matta hejaH-matta hejaV-andan andan-lyft0 hejaV-lyft0 vilaF-lyft2 vilaF-fa fa-lyft1 fa-fb fb-lyft1 fb-andan fa-lyft2 fb-lyft0 fa-matta fb-matta vilaF-matta hejaH-lyft2 r1-lyft2 lyft0-lyft1 lyft1-lyft2 andan-matta rep-andan rep-lyft0 tredje-spegel t0-spegel t1-spegel spegel-horn sten-h1 sten-v1 sten-v2 brakV-hejaV brakV-andan brakV-fb brakH-hejaH brakH-vilaF brakH-bank brakH-fa hantlar-vilaF hantlar-vilaH hantlar-r1 hantlar-lyft2',
};

// Två nävar framför bröstet som pumpar (u 0–1), och armarna i vädret (u 1: som högst)
const tva = (ur, V) => (p, F, u) => { p.lut += 0.1 + 0.08 * u; p.hoft[0] -= 3.4 * u; return [0, 1].map((i) => { const s = i ? 1 : -1; return { p: ur(p, s * F.w * (0.72 - 0.06 * u), F.torso * 0.72 - 17 * u, F.depth + 21 + 4 * u), y: V(-s * 0.8, 0.25, 0.4), z: V(0, 0.75, 0.65), pole: V(s * 0.9, -0.9, -0.2) }; }); };
const vadret = (ur, V, ut, z) => (p, F, u) => { p.lut -= 0.07; p.ax += 5 + 3 * u; const l = (F.a + F.b) * (0.8 + 0.15 * u); return [0, 1].map((i) => { const s = i ? 1 : -1; const d = V(s * (ut - 0.14 * u), 1, z).normalize(); return { p: ur(p, s * F.w * 0.88 + d.x * l, F.torso - 6 + d.y * l, d.z * l), y: V(-s, 0.35, 0.15), z: V(0, -1, 0.2), pole: V(s, -0.35, -0.3) }; }); };

export function ihop(G) {
  const { V, ur, folk, SK, L, MATT, slump, nu, blanda, hall, ga, rang, star, hamtar, huvudet, MOT_EN, marklyft, lyftHojd } = G;
  const { HANG, HOFT, KORS, EN, PEPP, APPLAD } = G.armar; const TVA = tva(ur, V); const JUBEL = vadret(ur, V, 0.6, 0.3); const JUBEL_TATT = vadret(ur, V, 0.24, 0.5);
  const N = NAT; const S0 = L.lagstang; const LS = MATT.lagstang;
  const { stilla } = G;

  // ---------- vägarna ----------

  const granne = {}; for (const k of N.kanter.split(' ')) { const [a, b] = k.split('-'); const l = Math.hypot(N.noder[a][0] - N.noder[b][0], N.noder[a][1] - N.noder[b][1]); (granne[a] = granne[a] || []).push([b, l]); (granne[b] = granne[b] || []).push([a, l]); }
  // En plats som läggs medan man är här (rum-gym-fram.js): p är var, l de som den går att nå från
  function nod(n, p, l) {
    for (const k of Object.keys(granne)) granne[k] = granne[k].filter(([g]) => g !== n); N.noder[n] = p; granne[n] = [];
    for (const k of l) { const d = Math.hypot(N.noder[k][0] - p[0], N.noder[k][1] - p[1]); granne[n].push([k, d]); granne[k].push([n, d]); }
  }
  const bort = ([px, pz], [ax, az], [bx, bz]) => { const x = bx - ax; const z = bz - az; const u = kl(((px - ax) * x + (pz - az) * z) / (x * x + z * z || 1)); return Math.hypot(ax + x * u - px, az + z * u - pz); };
  const trangt = (h, a, b) => h.reduce((s, p) => s + (p[2] ?? 1) * kl((NARA - bort(p, a, b)) / 40), 0);
  // → { p: punkterna på vägen (utan målet), l: hur långt det är }. hinder: där det står någon, och där går man bara om det
  // inte finns någon annan väg. moten: där de andra går. upptagen: någon är på mattan, och då går man inte över den. (Över pallen bakom bänken går bara den som ska passa.)
  // (lust: hur mycket längre en sträcka känns, så att det inte alltid blir samma väg.)
  function vagen(x, z, till, hinder = [], upptagen = false, moten = [], lust = () => 1) {
    const nara = ([a, b]) => Math.hypot(a - x, b - z); let fran = null; for (const n of Object.keys(N.noder)) if (!fran || nara(N.noder[n]) < nara(N.noder[fran])) fran = n;
    const d = { [fran]: nara(N.noder[fran]) }; const via = {}; const klara = new Set();
    for (;;) {
      let n = null; for (const k of Object.keys(d)) if (!klara.has(k) && (!n || d[k] < d[n])) n = k;
      if (!n || n === till) break; klara.add(n);
      for (const [g, l] of granne[n] || []) { if ((upptagen && till !== 'matta' && N.pa.includes(g)) || (g === 'pass' && till !== g)) continue; const c = d[n] + l * lust() + 600 * trangt(hinder, N.noder[n], N.noder[g]) + 110 * trangt(moten, N.noder[n], N.noder[g]); if (d[g] == null || c < d[g]) { d[g] = c; via[g] = n; } }
    }
    const p = []; for (let n = via[till]; n; n = via[n]) p.unshift(N.noder[n]);
    // (inte tillbaka till den närmaste punkten om den ligger åt fel håll)
    if (p.length) { const [a, b] = p[0]; const [c, e] = p[1] || N.noder[till]; if (nara(p[0]) < 40 || (a - x) * (c - a) + (b - z) * (e - b) < 0) p.shift(); }
    if (d[till] == null) { const v = vagen(x, z, till, hinder, false, moten, lust); return { p: v.p, l: v.l + 5000 }; } // (bara över mattan)
    return { p, l: d[till] };
  }
  // där de andra står, eller strax ska stå (bokad: dit hen ska, fast hen inte har börjat gå). Den som väntar på att få gå
  // har inte ställt sig där än, så den platsen väger lite: annars går man hellre rakt igenom någon som står åt andra hållet.
  // (ytor: golvet den som sitter eller ligger tar upp, rum-gym-slut.js. upptar: den som gör situps eller hoppar hopprep)
  const staende = (o1) => folk.filter((x) => x !== o1).flatMap((x) => [...(x.ytor || []), ...(x.upptar || []), ...(x.mal ? [x.vantar ? [...x.mal, 0.3] : x.mal] : []), ...(x.bokad ? [x.bokad] : []), ...(!x.vart || x.forsta ? [[x.x, x.z]] : [])]);
  const paMattan = () => Boolean(den() || SK.nu);
  // och där de som är på väg kommer att gå den närmaste tiden: hellre en annan väg än att mötas
  const gaende = (o1) => folk.filter((x) => x !== o1 && x.vart).flatMap((x) => [0.6, 1.2, 1.8, 2.4, 3, 3.6].map((u) => { const p = x.vart(u); return [p.x, p.z]; }));
  const slut = (o1) => folk.some((x) => x !== o1 && x.ytor); // (någon ligger på mattan)
  // (den som inte har bråttom (brad: de andra väntar) tar ibland en omväg, och går aldrig precis där hen gick förra gången)
  const brattom = (o1) => stilla || o1.brad || SK.nu === o1 || paMattan() || samling();
  const omvag = () => 1 + 0.9 * slump() ** 2;
  const vingla = (o1, vag) => (brattom(o1) ? vag : vag.map(([x, z]) => { const r = Math.min(...['pass', 'handskar', 'sack', 'spegel'].map((n) => Math.hypot(x - N.noder[n][0], z - N.noder[n][1]))) < 130 ? 5 : 15; return [x + slump(-r, r), z + slump(-r, r)]; }));
  const vagTill = (o1, till) => vingla(o1, vagen(o1.x, o1.z, till, staende(o1), paMattan() || slut(o1), gaende(o1), brattom(o1) ? undefined : omvag).p);
  const langt = (o1, till, hinder = []) => vagen(o1.x, o1.z, till, hinder).l;
  const fritt = (o1, namn) => staende(o1).every(([x, z]) => Math.hypot(x - N.noder[namn][0], z - N.noder[namn][1]) > NARA - 4) && !folk.some((x) => x !== o1 && x.vart && Math.hypot(x.x - N.noder[namn][0], x.z - N.noder[namn][1]) < NARA - 4);
  // Går någon förbi där den närmaste tiden? Då ställer man sig inte där än.
  const passeras = (o1, namn) => folk.some((x) => x !== o1 && x.vart && [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8].some((u) => { const p = x.vart(u); return Math.hypot(p.x - N.noder[namn][0], p.z - N.noder[namn][1]) < NARA - 14; }));
  // De vanliga vägarna (vag i MATTEN) räknar inte med någon som hejar eller står vid stången: då får hen gå runt.
  const ivagen = (o1) => staende(o1).filter((p) => Math.hypot(p[0] - o1.x, p[1] - o1.z) > 60);
  // (den man redan står intill räknas bara om vägen går ännu närmare: annars väntar de på varandra)
  const krock = (o1, h, v) => { let s = 0; for (const p of h) { const l = Math.hypot(p[0] - o1.x, p[1] - o1.z) - 8; let a = [o1.x, o1.z]; for (const b of v) { if (bort(p, a, b) < l) s += trangt([p], a, b); a = b; } } return s; };
  function runt(o1, vag) {
    const h = ivagen(o1); const l = (v) => { let a = [o1.x, o1.z]; let s = 600 * krock(o1, h, v); for (const b of v) { s += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } return s; };
    if (krock(o1, h, vag) < 0.12) return vag;
    const [ex, ez] = vag[vag.length - 1]; let till = null; for (const n of Object.keys(N.noder)) if (!till || Math.hypot(N.noder[n][0] - ex, N.noder[n][1] - ez) < Math.hypot(N.noder[till][0] - ex, N.noder[till][1] - ez)) till = n;
    if (Math.hypot(N.noder[till][0] - ex, N.noder[till][1] - ez) > 75) return vag;
    const ny = [...vagen(o1.x, o1.z, till, h, (paMattan() && SK.nu !== o1) || slut(o1)).p, [ex, ez]]; return l(ny) < l(vag) - 30 ? ny : vag;
  }

  // (över stången, till och från platsen framför kameran, går det bara att gå en i taget: då ser de varandra på långt håll)
  const smalt = (x) => x.z > LS.z || String(x.bad).startsWith('fram-');
  // Innan hen går: står någon i vägen, är någon på väg förbi just där, eller är någon annan på väg från stången, väntar hen en stund.
  // Vill två dit den andra står väntar de på varandra: då kliver den ena åt sidan (stegAt) och släpper fram den andra.
  const mitti = (o1, x, v) => krock(o1, [[x.x, x.z]], v) >= 0.75;
  function stegAt(o1, x) {
    const v = [[x.x, x.z], ...(x.vantar || x.kvar())]; const fran = [o1.x, o1.z]; const langt = (n) => Math.hypot(n[0] - o1.x, n[1] - o1.z);
    const rum = (n) => v.every((p, i) => !i || bort(n, v[i - 1], p) > 92) && krock(o1, staende(o1), [n]) < 0.3 && staende(o1).every((p) => Math.hypot(p[0] - n[0], p[1] - n[1]) > 92);
    let nast = null; for (const k of Object.keys(N.noder)) if (!nast || langt(N.noder[k]) < langt(N.noder[nast])) nast = k;
    const n = [nast, ...granne[nast].map(([k]) => k)].filter((k) => k !== 'pass' && !(paMattan() && N.pa.includes(k))).map((k) => N.noder[k]).filter((p) => langt(p) > 40 && langt(p) < 260 && rum(p)).sort((p, q) => langt(p) - langt(q))[0];
    return n ? { n, fran } : null;
  }
  // Den som ska till mattan står just där den som är på väg därifrån ska ställa sig: då går hen fram till kanten så länge,
  // men helst inte till en plats som den andra måste gå över.
  const intill = (a, b, l) => Math.hypot(a[0] - b[0], a[1] - b[1]) < l;
  function kanten(o1) {
    const m = N.noder.matta; const x = folk.find((y) => y !== o1 && y.mal && !y.vart && intill([y.x, y.z], m, 100) && intill(y.mal, [o1.x, o1.z], NARA - 4)); if (!x) return null;
    const v = staende(o1); let till = null; for (const n of Object.keys(N.noder)) if (!till || intill(N.noder[n], x.mal, Math.hypot(N.noder[till][0] - x.mal[0], N.noder[till][1] - x.mal[1]))) till = n;
    const ut = [[x.x, x.z], ...vagen(x.x, x.z, till, staende(x).filter((p) => p[0] !== o1.x || p[1] !== o1.z), true).p, x.mal]; const over = (p) => ut.some((b, i) => i && bort(p, ut[i - 1], b) < NARA - 4);
    const fri = Object.keys(N.noder).filter((k) => k !== 'pass' && !N.pa.includes(k) && !intill(N.noder[k], m, 100) && v.every((p) => !intill(p, N.noder[k], NARA - 4))).map((k) => { const w = vagen(o1.x, o1.z, k, v, true); return { v: [...w.p, N.noder[k]], l: w.l + Math.hypot(N.noder[k][0] - m[0], N.noder[k][1] - m[1]) + (over(N.noder[k]) ? 2000 : 0) }; }).filter((w) => krock(o1, ivagen(o1).filter((p) => p !== x.mal), w.v) < 0.75); // (där den andra ska stå är det tomt än)
    return fri.sort((a, b) => a.l - b.l)[0] || null;
  }
  function* vanta(o1, vag, st, hall) {
    try { yield* vantar1(o1, vag, st, hall); } finally { o1.vantar = null; }
  }
  function* vantar1(o1, vag, st, hall) {
    let klev = false; const matta = N.noder.matta; if (SK.nu && SK.nu !== o1 && Math.hypot(o1.x - matta[0], o1.z - matta[1]) < 100) return; // (ur vägen direkt för den som ska till mattan)
    const trangsel = () => SK.nu === o1 && folk.some((x) => x !== o1 && [[x.x, x.z], ...(x.mal ? [x.mal] : [])].some(([a, b]) => Math.hypot(a - matta[0], b - matta[1]) < 100)); const max = SK.nu !== o1 || trangsel() ? 8 : 3; let fran = nu(); let sist = -9; let fri = null; // (fri: sedan när det är tomt vid mattan)
    // (står det fortfarande någon just där väntar hen lite till, hellre än att gå rakt igenom)
    let tat = false; while (nu() - fran < max || (tat && nu() - fran < 30 && SK.nu !== o1 && !o1.brad)) {
      if (nu() - sist > 0.3) { sist = nu(); const v = runt(o1, vag); const andra = /^lyft/.test(o1.var) && folk.some((x) => x !== o1 && x.vart && Math.hypot(x.x - o1.x, x.z - o1.z) < 460); if (fri == null && !trangsel()) fri = nu();
        const mote = nu() - (SK.nu === o1 ? (fri ?? nu()) + 0.6 : fran) < 3 && folk.some((x) => x !== o1 && x.vart && Math.hypot(x.x - o1.x, x.z - o1.z) < (smalt(x) || smalt(o1) ? 620 : 250)) && krock(o1, gaende(o1), v) > 0.8; if (!andra && !mote && !trangsel() && krock(o1, ivagen(o1), v) < 0.75) return;
        tat = krock(o1, ivagen(o1), v) >= 0.75; o1.vantar = v; const x = !klev && nu() - fran > 0.9 && folk.find((y) => y !== o1 && y.vantar && mitti(o1, y, v) && mitti(y, o1, y.vantar));
        const s = x && (rang(o1) > rang(x) || !stegAt(x, o1)) ? stegAt(o1, x) : null;
        const k = !klev && !s && trangsel() ? kanten(o1) : null;
        if (k) { klev = true; o1.vantar = null; yield* G.vandra(o1, k.v, Math.atan2(matta[0] - k.v[k.v.length - 1][0], matta[1] - k.v[k.v.length - 1][1]), null, hall); o1.forsta = true; o1.star = false; const sl = vag[vag.length - 1]; vag.splice(0, vag.length, ...vagTill(o1, 'matta'), sl); fran = nu(); sist = nu() + 0.3; }
        if (s) { klev = true; o1.vantar = null; yield* G.vandra(o1, [s.n], Math.atan2(x.x - s.n[0], x.z - s.n[1]), null, hall); o1.forsta = true; o1.star = false; vag.unshift(s.fran); fran = nu(); sist = nu() + 0.3; }
      }
      o1.P = st(); yield;
    }
  }

  // ---------- de som hejar ----------

  // Den som är på väg till mattan, eller ligger där och inte är klar; annars den som står på tur.
  const den = () => (SK.nu && !SK.avbryt && SK.antal < 10 ? SK.nu : SK.ko[0] || null);
  const hejas = (o1) => { const m = den(); return Boolean(m && m !== o1); };
  const vantar = (o1) => (den() === o1 && SK.nu !== o1) || (LY.vill && !LY.fas);
  // de är på väg till stången, eller strax
  const samling = () => Boolean(LY.fas || LY.vill);
  // Vem som står var: så att de går så lite som möjligt, och den som redan står där blir kvar, om inte den andra då måste
  // gå rakt över hen.
  let plan = null;
  function platsen(o1) {
    const m = den();
    if (m && (!plan || plan.vem !== m)) {
      const [a, b] = folk.filter((x) => x !== m); const l = (x, n, u) => vagen(x.x, x.z, n, intill([x.x, x.z], N.noder[u], 60) ? [] : [N.noder[u]], true).l; // (den som står på den andras plats går därifrån först)
      const rak = l(a, 'hejaV', 'hejaH') + l(b, 'hejaH', 'hejaV') <= l(b, 'hejaV', 'hejaH') + l(a, 'hejaH', 'hejaV');
      plan = { vem: m, m: new Map([[a, rak ? 'hejaV' : 'hejaH'], [b, rak ? 'hejaH' : 'hejaV']]) };
    }
    return plan && plan.m.get(o1);
  }

  // Måste den andra gå över den här platsen för att komma till sin? Då går den andra först.
  function over(o1, namn) {
    const x = folk.find((y) => y !== o1 && y !== den()); const n = x && plan && plan.m.get(x); const q = N.noder[n]; if (!n || n === namn || intill([x.x, x.z], q, 40) || intill([o1.x, o1.z], N.noder[namn], 40)) return false;
    let a = [x.x, x.z]; return [...vagen(x.x, x.z, n, [], true).p, q].some((b) => { const r = bort(N.noder[namn], a, b) < 70; a = b; return r; });
  }

  const VILA = [HOFT, KORS, HANG, EN];
  // Det man gör när man hejar: st(s) är ställningen s sekunder in. fart: hur fort nävarna går, och aldrig lika fort som den andra.
  function sak(o1, vad) {
    const tatt = Boolean(LY.fas);
    const f = slump(6.6, 8.8) * o1.satt.kvick; const fr = nu(); const s = () => nu() - fr; const arm = VILA[Math.floor(slump(0, 3.99))]; if (arm === EN) o1.en = o1.tvM > 0 ? 1 : 0;
    return {
      pepp: { tid: slump(1.5, 2.6), st: () => star(o1, PEPP, (0.5 + 0.5 * Math.sin(s() * f)) ** 1.6 * (0.75 + 0.25 * Math.sin(s() * 2.3))) },
      tva: { tid: slump(1.2, 2.1), st: () => star(o1, TVA, 0.5 - 0.5 * Math.cos(s() * f * 0.86)) },
      applad: { tid: slump(1.4, 2.4), st: () => star(o1, APPLAD, o1.satt.klapp * (Math.sqrt(Math.cos(s() * f * 0.93) ** 2 + 0.03) - 0.17)) },
      jubel: { tid: slump(1.3, 2), st: () => star(o1, tatt ? JUBEL_TATT : JUBEL, 0.5 + 0.5 * Math.sin(s() * f)) },
      knan: { tid: slump(2.2, 3.8), st: () => hamtar(o1) },
      vila: { tid: slump(1.6, 3), st: () => star(o1, arm, s()), lugn: true },
    }[vad];
  }
  const annan = (o1) => folk.filter((x) => x !== o1).map((x) => x.heja);
  function valj(o1, pa) {
    const l = pa ? (SK.antal > 6 ? ['pepp', 'tva', 'applad', 'pepp', 'tva', 'knan'] : ['pepp', 'tva', 'applad', 'knan', 'vila', 'vila']) : ['vila', 'vila', 'applad'];
    if (pa && o1.slut > 0.4) l.push('knan', 'knan', 'vila'); // (har just gjort sina egna)
    const trangt1 = folk.some((x) => x !== o1 && Math.hypot(x.x - o1.x, x.z - o1.z) < 135);
    const v = l.filter((x) => x !== o1.heja && (x === 'vila' || !annan(o1).includes(x)) && !(x === 'knan' && (trangt1 || SK.antal > 8))); return v.length ? v[Math.floor(slump(0, v.length - 0.001))] : 'vila';
  }
  // En sak till, tills den är slut eller bryt() (en nick för varje repetition)
  function* gor(o1, vad, bryt, tid = 0) {
    o1.heja = vad; const S = sak(o1, vad); o1.minNu = S.lugn ? 'bas' : 'skratt';
    yield* blanda(o1, S.st, S.lugn ? 0.8 : vad === 'jubel' ? 1.1 : 0.6);
    let rep = SK.antal; let nickT = -9;
    yield* hall(o1, () => { if (SK.antal !== rep) { rep = SK.antal; nickT = nu(); } const P = S.st(); const n = nu() - nickT; if (n < 0.5) P.hu.multiply(G.E(0.16 * Math.sin((Math.PI * n) / 0.5) ** 2, 0, 0)); return P; }, (x) => x > (tid || S.tid) || bryt());
  }
  function* firar(o1) {
    const forst = annan(o1).includes('jubel') ? 'applad' : 'jubel';
    yield* gor(o1, forst, () => false); yield* gor(o1, forst === 'jubel' ? 'applad' : 'jubel', () => false, slump(1, 1.7));
  }
  function* hejar(o1) {
    plan = null; const namn = platsen(o1); if (!namn) return; // (räknas om när någon ger sig av: är det trångt byter de sida)
    const S = N.heja[namn]; const m = den(); G.slapp(o1); o1.blick = null; o1.heja = null;
    if (!o1.direkt && over(o1, namn)) { yield* hall(o1, () => { o1.blick = huvudet(m); return star(o1); }, (s) => s > 10 || !hejas(o1) || platsen(o1) !== namn || !over(o1, namn)); if (!hejas(o1) || platsen(o1) !== namn) return; }
    o1.mal = [S.x, S.z];
    const ledig = () => fritt(o1, namn) && !passeras(o1, namn);
    if (!o1.direkt && !ledig()) { yield* hall(o1, () => { o1.blick = huvudet(m); return star(o1); }, (s) => ledig() || !hejas(o1) || s > 8); if (!hejas(o1) || platsen(o1) !== namn) { o1.mal = null; return; } }
    o1.blick = null;
    yield* ga(o1, o1.direkt ? [[S.x, S.z]] : [...vagTill(o1, namn), [S.x, S.z]], S.vr, V(MATT.matta.x, 70, MATT.matta.z));
    o1.var = namn; o1.direkt = false;
    const kvar = () => hejas(o1) && platsen(o1) === namn;
    while (kvar()) {
      // (blicken på den som sliter, och ibland på varandra)
      const d = den(); const pa = SK.nu === d && d.var === 'matta'; o1.blick = pa || slump() < 0.7 ? huvudet(d) : huvudet(folk.find((x) => x !== o1 && x !== d));
      const fast = pa ? d : null; const f = gor(o1, valj(o1, pa), () => !kvar() || (pa ? SK.nu !== d || SK.antal >= 10 : SK.nu === d && d.var === 'matta'));
      for (let n = f.next(); !n.done; n = f.next()) { if (fast) o1.blick = G.fusk().bort(o1) || huvudet(fast); yield; }
    }
    if (SK.nu === m && SK.antal >= 10) { o1.blick = huvudet(m); yield* firar(o1); }
    o1.minNu = 'bas'; o1.heja = null; o1.blick = null; o1.mal = null;
    yield* blanda(o1, () => star(o1), 0.6);
  }

  // ---------- stången ni lastar tillsammans ----------

  // LY.fas: null, 'samlas', 'greppar', 'upp', 'haller', 'ner', 'klar'. y: stångens höjd på mitten, s: hur länge fasen har varat.
  const LY = { fas: null, vill: false, tidigast: 0, s: 0, y: 0, kg: 0, ord: new Map(folk.map((x, i) => [x, i])), framme: new Set(), greppat: new Set(), klara: new Set(), kvar: new Set(), dar: 0 };
  const GL = { p: 0 };
  const kg = () => (SK.data ? 10 * SK.data.tior : 0);
  const allaKlara = () => Boolean(SK.data && SK.data.id && SK.data.tior && folk.every((x) => SK.data[x.vem] && !SK.data[x.vem].kvar));
  let lastat = null;
  // Skulden är ny: så tung är stången nu. Det som har tillkommit glider in när man ser det.
  function nyData() {
    const k = kg(); if (!SK.data) return;
    if (LY.fas) { LY.igen = true; return; } // (skivorna byts när den ligger på golvet igen)
    S0.grupp.visible = true;
    if (k !== lastat) {
      const fore = S0.last; const last = lastad(k / 2); let lika = 0; while (lika < last.length && last[lika] === fore[lika]) lika++;
      const nya = !stilla && lastat != null && k > lastat ? last.length - lika : 0;
      S0.visa(k, nya); GL.p = nya ? 1 : 0; lastat = k; LY.y = S0.rad; S0.boj(0);
    }
    if (!allaKlara()) LY.vill = false;
    else if (!stilla && !LY.vill && !G.sover()) { let l = null; try { l = localStorage.getItem(LYFT); } catch { /* utan */ } if (l !== SK.data.id) { LY.vill = true; LY.tidigast = nu() + 1.4; } }
  }
  const ledigt = () => (!SK.nu || (SK.antal >= 10 && folk.indexOf(SK.nu) !== SKYMMER)) && !SK.ko.length && !SK.streck && !GL.p && KA.m.x < 0.03 && !G.vidTavlan() && nu() > LY.tidigast;
  const lyfts = (o1) => Boolean(LY.fas && !LY.klara.has(o1));
  const plats = (o1) => ({ x: LS.x + (LY.ord.get(o1) - 1) * LS.isar, z: LS.z, vr: 0 });
  // Så håller hen i den: händerna där stången är just där, och kroppen så långt upp som den hinner.
  function lyft(o1) {
    const S = plats(o1); const d = S.x - LS.x; const y = LY.y - S0.ner(d); const topp = lyftHojd(o1, 1);
    return marklyft(o1, kl((y - S0.rad) / (topp - S0.rad)), LY.dar * darr(nu() * 1.07 + folk.indexOf(o1), 3), S, (x) => LY.y - S0.ner(d + x));
  }
  const toppen = () => Math.min(...folk.map((o1) => lyftHojd(o1, 1) + S0.ner(plats(o1).x - LS.x)));
  const tungt = () => kl(LY.kg / 500);
  // (så att de går så lite som möjligt, och den som ligger på mattan tar mitten; DJ står aldrig där, för då skymmer han tavlan)
  const SKYMMER = folk.findIndex((x) => x.vem === 'DJ');
  function platserna() {
    let bast = null;
    for (const o of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      if ((SK.nu && o[folk.indexOf(SK.nu)] !== 1) || o[SKYMMER] === 1) continue;
      const l = folk.reduce((s, x, i) => s + vagen(x.x, x.z, `lyft${o[i]}`, SK.nu && SK.nu !== x ? [[SK.nu.x, SK.nu.z]] : [], Boolean(SK.nu)).l, 0); if (!bast || l < bast.l) bast = { l, o };
    }
    folk.forEach((x, i) => { LY.ord.set(x, bast.o[i]); const S = plats(x); x.mal = [S.x, S.z + G.BORTA]; });
  }
  function starta() {
    platserna();
    LY.vill = false; LY.kg = kg(); for (const s of [LY.framme, LY.greppat, LY.klara]) s.clear(); fas('samlas');
    // (ibland är det en som håller i den men inte tar i)
    const FU = G.fusk(); LY.lat = FU.X.tvinga === 'lyft' || FU.lott() < 0.45 ? folk[Math.floor(FU.lott(0, 2.99))] : null; LY.titt = 0; if (LY.lat) FU.miner(LY.lat);
    try { localStorage.setItem(LYFT, SK.data.id); } catch { /* utan */ }
  }
  function fas(f) { LY.fas = f; LY.s = 0; }
  // Stången rör sig först och kropparna sedan (steg i rum-gym.js), så att allas händer följer samma stång.
  function leda(d) {
    if (!LY.fas) { if (LY.vill && ledigt()) starta(); return; }
    LY.s += d; const T = tungt(); const R = S0.rad; const B = 3 + 6 * T; const s = LY.s;
    if (LY.fas === 'samlas') { if (LY.framme.size === 3 && !folk.some((x) => x.laddas)) fas('greppar'); }
    else if (LY.fas === 'greppar') { if (LY.greppat.size < 3) LY.s = 0; else if (s > 0.55) { for (const o1 of folk) o1.sats = 0; fas('upp'); } else for (const [i, o1] of folk.entries()) o1.sats = Math.sin(Math.PI * kl((s - 0.04 * i) / 0.46)) ** 2; }
    else if (LY.fas === 'upp') {
      // först böjer den sig, sedan lättar skivorna, och är den tung tar det stopp en bit upp
      const b = 0.32 + 0.3 * T; const u = kl((s - b) / (1.15 + 1.7 * T)); const stopp = 0.1 * T * (Math.sin(2 * Math.PI * (u + 0.02)) - Math.sin(0.04 * Math.PI));
      S0.boj(B * mjuk(s / b)); LY.dar = (0.3 + 0.9 * T) * mjuk(s / b); LY.y = lerp(R + S0.bojd, toppen(), mjuk(u) + stopp) + 0.22 * LY.dar * darr(nu(), 1) * mjuk(u * 4);
      for (const o1 of folk) o1.flas = Math.max(o1.flas, 0.9 * u * (0.4 + 0.6 * T)); if (u >= 1) fas('haller');
    } else if (LY.fas === 'haller') { S0.boj(B + 1.6 * Math.exp(-s * 2.6) * Math.sin(s * 11)); LY.y = toppen() + 0.22 * LY.dar * darr(nu(), 1); if (s > 1.7) fas('ner'); }
    else if (LY.fas === 'ner') {
      const u = kl(s / 1.05); LY.y = lerp(toppen(), R + S0.bojd, mjuk(u ** 1.15)); LY.dar *= Math.exp(-d * 3);
      if (u >= 1) { fas('klar'); G.duns(1); }
    } else if (LY.fas === 'klar') { S0.boj(S0.bojd * Math.exp(-d * 16)); if (S0.bojd < 0.02) S0.boj(0); LY.y = R + S0.bojd; LY.dar = 0; if (LY.klara.size === 3) { LY.fas = null; S0.boj(0); LY.y = R; if (LY.igen) { LY.igen = false; nyData(); } } }
  }
  // Den som inte tar i: tittar på de andra och upp i taket medan de sliter, och tar i allt vad hen kan när någon tittar dit.
  function latsas(o1, vid, i) {
    const FU = G.fusk(); if (LY.fas !== 'upp' && LY.fas !== 'haller') { o1.blick = null; FU.X.lat = null; return; }
    FU.X.lat = o1; const l = [0, 1, 2].filter((n) => n !== i).map(vid); const t = LY.fas === 'upp' ? LY.s : 99;
    if (t < 0.35 || FU.vittne(o1)) { o1.minNu = 'kamp'; o1.blick = null; return; }
    if (nu() > LY.titt) { LY.titt = nu() + slump(0.5, 0.95); LY.pa = l[l[0] === LY.pa ? 1 : 0]; }
    o1.minNu = LY.fas === 'haller' ? 'visslar' : 'smyg'; o1.blick = FU.snegla(o1)(LY.pa);
  }
  function* lyfter(o1) {
    const S = plats(o1); const i = LY.ord.get(o1); const z = S.z + G.BORTA; const vid = (n) => folk.find((x) => LY.ord.get(x) === n); G.slapp(o1); o1.blick = null; o1.heja = null; o1.mal = [S.x, z];
    const sak1 = V(S.x, 40, S.z + 8);
    yield* ga(o1, [...vagTill(o1, `lyft${i}`), [S.x, z]], 0, sak1);
    o1.var = `lyft${i}`; o1.laddas = true; LY.framme.add(o1);
    // (alla laddar på sitt sätt, och sedan ser de på varandra och böjer sig ner, den ena strax efter den andra)
    o1.blick = sak1; yield* G.laddar(o1); o1.laddas = false; yield* blanda(o1, () => star(o1), 0.4);
    yield* hall(o1, () => { o1.blick = huvudet(vid(i === 1 ? (nu() % 3 < 1.5 ? 0 : 2) : 1)); return star(o1); }, () => LY.fas !== 'samlas');
    const vanta = [0.3, 0, 0.55][i] + slump(0, 0.15); o1.blick = i === 1 ? null : o1.blick; yield* hall(o1, () => star(o1), (s) => s > vanta);
    o1.blick = null; yield* blanda(o1, () => lyft(o1), 1.2); LY.greppat.add(o1);
    while (LY.fas !== 'klar' && LY.fas) { o1.minNu = LY.fas === 'greppar' ? 'tungt' : LY.fas === 'upp' ? (LY.s < 0.5 ? 'bit' : 'kamp') : LY.fas === 'haller' && tungt() > 0.35 && (i + Math.floor(LY.s * 1.3)) % 3 === 0 ? 'vral' : 'kamp'; if (LY.lat === o1) latsas(o1, vid, i); o1.P = lyft(o1); yield; }
    o1.blick = null;
    yield* hall(o1, () => lyft(o1), (s) => s > 0.25 + 0.12 * i);
    o1.minNu = 'skratt'; G.plats(o1, { x: S.x, z, vr: 0 }); o1.fs = [[-o1.F.w * 0.42, 0, -0.22], [o1.F.w * 0.42, 3, 0.26]];
    o1.blick = MOT_EN; yield* blanda(o1, () => star(o1), 0.9); yield* firar(o1);
    o1.heja = null; o1.blick = huvudet(vid(i === 1 ? 0 : 1)); yield* blanda(o1, () => star(o1), 0.6); o1.minNu = 'bas'; o1.mal = null; LY.klara.add(o1);
    // (den i mitten går först, och sedan de andra, en i taget)
    yield* hall(o1, () => star(o1), () => !LY.fas);
    const fore = [[1], [], [0, 1]][i].map(vid); LY.kvar.add(o1); const fr = nu(); yield* G.vilar(o1, 16, () => Boolean(den()) || fore.every((x) => Math.hypot(x.x - o1.x, x.z - o1.z) > 330 || (nu() - fr > 2.5 && !x.vart)));
    LY.kvar.delete(o1);
  }

  // ---------- kameran ----------

  // m: hur långt ner mot mattan, l: hur långt mot vyn för lyftet. En fjäder utan sväng, och målet glider också: kameran
  // kommer i gång mjukt, och vänder mjukt om man ångrar sig på halva vägen.
  const fjader = () => ({ x: 0, v: 0, g: 0 });
  function dra(f, mal, d, w) {
    if (f.x === mal && !f.v) return;
    for (let k = Math.max(1, Math.ceil(d / 0.017)), h = d / k; k > 0; k--) { f.g += (mal - f.g) * (1 - Math.exp(-h * 6)); f.v += ((f.g - f.x) * w * w - 2 * w * f.v) * h; f.x += f.v * h; }
    if (Math.abs(f.x - mal) < 0.0006 && Math.abs(f.v) < 0.002) { f.x = f.g = mal; f.v = 0; }
  }
  const KA = { m: fjader(), l: fjader(), mal: 0, malL: 0, kvar: 0, vem: null };
  function nere() {
    const m = SK.nu; if (stilla || SK.avbryt || G.vidTavlan() || (!m && !SK.ko.length)) return 0; // (står man vid tavlan görs tiorna utan en)
    if (m && m.var === 'matta' && SK.antal < 10) return L.nereKlar() ? 1 : 0;
    if (m && SK.antal >= 10) return SK.ko.length || nu() < KA.kvar ? KA.mal : 0;
    return KA.mal; // (nästa är på väg till mattan: kvar där nere)
  }

  // ---------- tavlan ----------

  // lage: 'skuld', 'tal' (armhävningarna) eller 'kilo'. a: hur mycket krita som är kvar medan någon suddar.
  const TV = { lage: 'skuld', txt: '', a: 1, tio: 0 };
  const PX = { kilo: [330, 330], tal: [500, 345] }; // (siffran ovanför huvudet på den som står på raka armar)
  function vill() {
    if (['greppar', 'upp', 'haller', 'ner', 'klar'].includes(LY.fas)) return ['kilo', `${LY.kg} kg`];
    if (nu() < TV.tio) return ['tal', '10'];
    return KA.mal && SK.nu && SK.nu.var === 'matta' && SK.antal < 10 ? ['tal', SK.antal ? String(SK.antal) : ''] : ['skuld', ''];
  }
  function skriv(forra = '') { if (TV.lage === 'skuld') G.tavlan(); else { L.tavla.stor(TV.txt, forra, ...(PX[TV.lage] || [])); G.knapparna(); } }
  function tavlan(d) {
    const [lage, txt] = vill();
    if (lage !== TV.lage) { TV.a = Math.max(0, TV.a - d / 0.28); if (!TV.a) { TV.lage = lage; TV.txt = txt; skriv(); if (lage === 'skuld' && SK.streck) SK.streck.fran = nu() + 0.4; } } else {
      if (TV.a < 1) TV.a = Math.min(1, TV.a + d / 0.22); if (txt !== TV.txt) { const f = TV.txt; TV.txt = txt; skriv(f); }
    }
    L.tavla.kvar(mjuk(TV.a));
  }

  // ---------- varje bild ----------

  function steg(d) { if (!stilla) { if (SK.nu || SK.ko.length) L.hamtaNere().catch(() => {}); leda(d); } }
  function vidare(d) {
    if (stilla) return;
    const mal = nere(); const malL = LY.fas || LY.kvar.size ? 1 : 0;
    if (mal !== KA.mal || malL !== KA.malL) { KA.mal = mal; KA.malL = malL; if (mal) KA.vem = SK.nu; G.knapparna(); }
    if (KA.mal && SK.nu && SK.nu.var === 'matta') KA.vem = SK.nu; else if (!SK.nu) KA.vem = null;
    const fore = [KA.m.x, KA.l.x]; dra(KA.m, mal, d, mal ? 3.4 : 3.1); dra(KA.l, malL, d, 2.6);
    if (fore[0] !== KA.m.x || fore[1] !== KA.l.x) G.kamera();
    if (GL.p && KA.m.x < 0.22 && !G.vidTavlan()) { GL.p = Math.max(0, GL.p - d / 0.8); S0.glid(GL.p > 0.5 ? 1 - 2 * (1 - GL.p) ** 2 : 2 * GL.p ** 2); if (!GL.p) G.duns(0.4); }
    tavlan(d);
  }
  // den tionde är gjord: 10 står kvar en stund, och kameran likaså
  function tionde() { if (KA.mal) { TV.tio = nu() + 1.6; KA.kvar = nu() + 3.9; } }

  S0.grupp.position.set(LS.x, S0.rad, LS.z); S0.visa(0); S0.grupp.visible = false; LY.y = S0.rad;

  return {
    LY, KA, TV, GL, NAT: N, nod, fjader, dra, steg, vidare, nyData, tionde, hejas, hejar, lyfts, lyfter, vantar, allaKlara,
    vag: vagTill, vingla, runt, passeras, fritt, vanta, stegAt, langt,
    // något de ska göra ihop pågår: alla lägger undan det de har
    // (kallad: skulden eller stången, som går före jympapasset)
    bryt: () => Boolean(den() || samling() || G.jympa()), kallad: () => Boolean(den() || samling()), samling, lyfter1: () => Boolean(LY.fas),
    skuld: () => TV.lage === 'skuld', nere: () => KA.mal === 1, sedd: (o1) => KA.vem === o1,
    kanLyfta: () => !stilla && allaKlara() && !LY.fas && !LY.vill,
    // (ett tryck på stången)
    tryck() { if (allaKlara() && !LY.fas && !stilla) { LY.vill = true; LY.tidigast = nu(); } },
    // (den rullar undan när kameran åker ner, så att den inte ligger framför den som gör sina tio)
    stall() { const z = RULL * KA.m.x; S0.grupp.position.y = LY.y; S0.grupp.position.z = LS.z + z; S0.grupp.rotation.x = z / S0.rad; },
  };
}
