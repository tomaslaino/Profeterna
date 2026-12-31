// Musiken i gymmet (rum-gym.js): vad som händer med gänget när stereon är på.
//
// 1. Takten sätter sig i kroppen. En börjar, och de andra hakar på när de har händerna fria: huvudet, knäna och foten följer
//    slagen i låten som spelas just nu (rum-gym-takt.js). Hur man rör sig beror på musiken (STIL). Det ligger ovanpå det de
//    ändå gör, som småsakerna: hens liv går vidare under det, och o1.P rörs aldrig. Tar hen i något släpper det på en halv
//    sekund. Ibland tar någon i: djävulshorn, luftgitarr, knytnäven i luften. En i taget.
// 2. Alla har inte samma smak (SMAK). Den som gillar det som spelas börjar först, rör sig mer och orkar en eller två till.
//    Den som inte står ut suckar, håller för öronen och går till slut fram till stereon och sträcker sig mot knappen, tills de
//    andra stirrar. Musiken byts aldrig på riktigt: det är din stereo.
//
//   musiken(G) → { steg(d), over(o1, P), huvud(o1), takt(per, fart), kvar(per), gillar(o1), ogillar(o1), hors(),
//                  vill(o1), tillStereon(o1), stirrar(o1), blick(o1), min(o1, namn) }

import { takten } from './rum-gym-takt.js';
import { mj, rull } from './rum-gym-gang.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const TVA = 2 * Math.PI;
// 1 på slaget och 0 mitt emellan. n: hur kort det är
const slaget = (b, n = 1.4) => (0.5 + 0.5 * Math.cos(TVA * b)) ** n;

// Vad kanalerna och banden är för musik, och hur fort den brukar gå: [lägst, högst, vanligast] slag i minuten
const SLAG = { rock: ['rock', 84, 156, 120], grunge: ['grunge', 78, 150, 112], hardrock: ['hardrock', 84, 156, 120], hiphop: ['hiphop', 76, 112, 93], eurodance: ['euro', 120, 152, 136], techno: ['dans', 118, 152, 134], rave: ['dans', 124, 172, 144], house: ['dans', 112, 134, 123], breakdance: ['hiphop', 96, 134, 114], disco: ['disko', 102, 136, 119], attiotal: ['euro', 98, 152, 122] };
const BANDEN = { pumpkins: 'grunge', localh: 'grunge', candlebox: 'grunge', mudhoney: 'grunge', soundtrack: 'grunge', 311: 'hiphop', tomtom: 'disco' };
const SOM = { acdc: 'hardrock' }; // (kanalen är samma sak som en annan)

// Hur man rör sig till det. nick: huvudet ner på slaget (radianer), ner: höften (cm), sida: från sida till sida (cm), lut:
// bålen, tar: tårna slår takten, hal: upp på tå mellan slagen, per: så många slag tar det (två: varannat).
const STIL = {
  rock: { nick: 0.115, ner: 1.1, sida: 0.6, lut: 0.02, tar: 0.24, hal: 0, per: 1 },
  grunge: { nick: 0.14, ner: 1.3, sida: 1.8, lut: 0.045, tar: 0.14, hal: 0, per: 1 },
  hardrock: { nick: 0.17, ner: 1.5, sida: 0, lut: 0.05, tar: 0.26, hal: 0, per: 1 },
  hiphop: { nick: 0.15, ner: 2.8, sida: 2.4, lut: -0.025, tar: 0, hal: 0, per: 1 },
  euro: { nick: 0.06, ner: 2.1, sida: 3.2, lut: 0, tar: 0, hal: 0.2, per: 1 },
  disko: { nick: 0.07, ner: 1.9, sida: 3.6, lut: 0, tar: 0, hal: 0.1, per: 1 },
  dans: { nick: 0.085, ner: 1.7, sida: 1.2, lut: 0.02, tar: 0, hal: 0.26, per: 1 },
};
// Det man tar i med när man är riktigt inne i det (GESTER)
const UTBROTT = { rock: ['luftgitarr', 'lufttrumma'], grunge: ['luftgitarr', 'lufttrumma'], hardrock: ['horn', 'horn', 'luftgitarr'], hiphop: ['vagga'], euro: ['pump', 'vagga'], disko: ['vagga', 'pump'], dans: ['pump'] };

// Smaken: musiken var och en älskar, och den hen inte står ut med.
export const SMAK = {
  dl: { gillar: ['hardrock', 'grunge'], ogillar: ['techno', 'rave'] },
  dt: { gillar: ['eurodance', 'house'], ogillar: ['grunge'] },
  dj: { gillar: ['hiphop', 'breakdance', 'rock'], ogillar: ['eurodance'] },
};
const EGEN = { dl: { stor: 1, sen: 0.06 }, dt: { stor: 1.12, sen: -0.01 }, dj: { stor: 0.86, sen: 0.03 } };

export function musiken(G) {
  const { THREE, V, E, folk, nu, slump, sp, LJ, SM, v, stilla } = G;
  const T = takten(); const S = { vad: null, slag: null, fran: 0, nasta: 0, gestT: 0, gest: null };
  const M = new Map(folk.map((x) => [x, { w: 0, w1: 0, mal: 0, med: false, bytT: 0, amp: 0.8, ampM: 0.8, ampT: 0, fot: 0, foten: 1, stil: STIL.rock, vad: 'rock', vilar: 0 }]));
  // vad som spelas: kanalens id, eller vilken sorts musik bandet är
  const spelas = () => { if (stilla || !LJ.hors()) return null; const k = LJ.nu(); return k || `band:${LJ.S.i}`; };
  const sort = (id) => { const s = id.startsWith('band:') ? BANDEN[id.slice(5)] || 'rock' : SOM[id] || id; return SLAG[s] ? s : 'rock'; };
  const hors = () => S.vad != null;
  const sedan = () => (S.vad == null ? 0 : nu() - S.fran); // så länge har det här spelats
  const gillar = (o1) => hors() && SMAK[o1.k].gillar.includes(S.slag); const ogillar = (o1) => hors() && SMAK[o1.k].ogillar.includes(S.slag);
  const fas = (o1) => T.b - EGEN[o1.k].sen;

  // ---------- takten i kroppen ----------

  // hör hen musiken så att den får komma in i kroppen just nu? → hur mycket (0–1)
  function plats(o1) {
    if (o1.klickt || (SU.vem && SU.vem !== o1 && SU.stirrar) || o1.slut > 0.55) return 0;
    if (o1.lag === 'star') return 1; if (o1.lag === 'sitter') return 0.85; if (o1.lag === 'gar') return 0.5;
    return G.haller(o1) ? 0.7 : 0; // (står och passar: bara huvudet)
  }
  function steg(d) {
    const id = spelas(); const t = nu();
    if (id !== S.vad) {
      // (ny musik: alla stannar upp, lyssnar och hittar in igen, en i taget)
      S.vad = id; S.slag = id && sort(id); S.fran = t; S.forst = null; S.gestT = t + slump(14, 26); if (id) SU.nasta = Math.max(SU.nasta, t + slump(18, 34));
      for (const m of M.values()) { m.med = false; m.bytT = Infinity; }
      if (id) {
        const l = folk.filter((x) => !ogillar(x)).sort((a, b) => (gillar(b) ? 1 : 0) - (gillar(a) ? 1 : 0) || slump() - 0.5); let vid = t + slump(2.6, 4.5);
        for (const x of l) { M.get(x).bytT = vid; vid += slump(3, 9); }
      }
    }
    if (!stilla) T.mata(d, id ? LJ.slag() : null, id ? SLAG[S.slag].slice(1) : [84, 156, 118], id ? LJ.sen() : 0);
    for (const o1 of folk) {
      const m = M.get(o1); const p = id ? plats(o1) : 0;
      if (t > m.bytT) { // (med en stund, och så en paus)
        if (m.med) { m.med = false; m.bytT = t + slump(5, gillar(o1) ? 9 : 18); } else if (p > 0.4) { m.med = true; m.bytT = t + slump(gillar(o1) ? 26 : 14, gillar(o1) ? 60 : 32); if (m.w < 0.03) { m.vad = SLAG[S.slag][0]; m.stil = STIL[m.vad]; } }
      }
      if (m.med && m.vad !== (S.slag && SLAG[S.slag][0])) { if (m.w < 0.03 && S.slag) { m.vad = SLAG[S.slag][0]; m.stil = STIL[m.vad]; } else m.mal = 0; } else m.mal = m.med ? p : 0;
      if (t > m.ampT) { m.ampT = t + slump(4, 9); m.ampM = slump(0.62, 1.05) * (gillar(o1) ? 1.25 : 1); }
      m.amp += (m.ampM - m.amp) * (1 - Math.exp(-d / 1.4));
      // (in på ett par sekunder, och ut fort när händerna eller fötterna behövs till annat)
      const tid = m.mal > m.w1 ? 0.75 : m.mal < 0.01 && !o1.lag ? 0.14 : 0.32; m.w1 += (m.mal - m.w1) * (1 - Math.exp(-d / tid)); m.tr = (m.tr || 0) + ((G.vantarVid(o1) ? 1 : 0) - (m.tr || 0)) * (1 - Math.exp(-d * 3.5)); m.w += (m.w1 - m.w) * (1 - Math.exp(-d / (tid * 0.5)));
      // foten slår bara takten när hen står still på båda
      const j = o1.tv > 0 ? 0 : 1; const still = o1.lag === 'star' && !o1.tramp || o1.lag === 'sitter'; if (m.fot < 0.02) m.foten = j; m.fot += ((still && m.foten === j ? 1 : 0) - m.fot) * (1 - Math.exp(-d / 0.16));
    }
    // en som tar i, när hen är inne i det och ingen annan gör det
    if (id && t > S.gestT && !stilla) {
      const l = folk.filter((x) => M.get(x).w > 0.6 && x.lag === 'star' && !x.sma && !x.smaV && x.hander !== 'kors' && !ogillar(x) && T.sakert > 0.05); const x = l.sort((a, b) => (gillar(b) ? 1 : 0) - (gillar(a) ? 1 : 0) + slump(-0.8, 0.8))[0];
      const val = UTBROTT[SLAG[S.slag][0]].filter((n) => n !== S.gest || UTBROTT[SLAG[S.slag][0]].length < 2); const namn = val[Math.floor(slump(0, val.length - 0.001))];
      if (x && borjar(x, namn)) { S.gest = namn; S.gestT = t + slump(16, 34); M.get(x).ampM = 1.45; M.get(x).ampT = t + 6; } else S.gestT = t + 1.5;
    }
    steget(d);
  }
  const borjar = (o1, namn) => { if (namn === 'horn') hornen(o1); return SM.borja(o1, namn); };

  // Ställningen med takten i sig: höften ner på slaget, och bålen, foten och armarna med. (P rörs inte.)
  // Den som passar och väntar vid stången trummar på den: en hand i taget vrider sig runt den, på vartannat slag, och släpper aldrig
  function trummar(o1, P, m) {
    const k = (m.tr || 0) * m.w; if (k < 0.01) return P;
    return { ...P, a: P.a.map((a, i) => ({ ...a, q: a.q.clone().multiply(E(-0.62 * k * slaget((fas(o1) + i) / 2, 3), 0, 0)) })) };
  }
  function over(o1, P) {
    const m = M.get(o1); if (m.w < 0.004) return P; if (G.haller(o1)) return trummar(o1, P, m);
    const { stil } = m; const w = m.w * m.amp * EGEN[o1.k].stor; const b = fas(o1) / stil.per; const star = o1.lag === 'star' || o1.lag === 'sitter'; const kr = o1.lag === 'star' ? 1 : o1.lag === 'sitter' ? 0.35 : 0; m.kr = lerp(m.kr || 0, kr, 0.12); const k = w * m.kr;
    if (k < 0.004) return P;
    const Q = { ...P, h: P.h.clone(), q: P.q.clone(), bx: [...P.bx], f: P.f.map((f) => ({ p: f.p.clone(), q: f.q.clone() })), a: P.a.map((a) => ({ ...a, p: a.p.clone(), q: a.q.clone() })) };
    const vr = o1.vr; const s = slaget(b); const hal = stil.hal * k * (1 - slaget(b, 0.9)); const [, uppat] = rull(hal);
    const dy = -stil.ner * k * s + uppat * 0.86; const dx = stil.sida * k * Math.sin(Math.PI * b); const D = V(dx * Math.cos(vr), dy, -dx * Math.sin(vr));
    if (o1.lag === 'sitter') D.set(0, 0, 0);
    // bålen lutar runt höften, med det som händerna gör i luften
    const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0).applyQuaternion(P.q), k * (stil.lut + 0.022 * (s - 0.4))).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1).applyQuaternion(P.q), -0.0045 * dx));
    Q.q.premultiply(q); for (const a of Q.a) { a.p.sub(P.h).applyQuaternion(q).add(P.h).add(D); a.q.premultiply(q); } Q.h.add(D);
    Q.bx[2] += 0.9 * k * (s - 0.4);
    // fötterna: hälarna upp mellan slagen, eller tårna som slår takten
    if (hal > 0.002 && o1.lag === 'star') for (const [j, f] of Q.f.entries()) { const e = j === m.foten ? m.fot : 1; luta(f, hal * (o1.tramp && o1.tramp.j === j ? 0 : 1) * lerp(0.75, 1, e)); }
    if (stil.tar && star && m.fot > 0.02) luta(Q.f[m.foten], -stil.tar * (o1.lag === 'sitter' ? w : k) * m.fot * (1 - slaget(b, 0.7)));
    return Q;
  }
  // foten upp på tå (v > 0) eller på hälen (v < 0), där den står
  const FR = V(0, 0, 0);
  function luta(f, v1) { const [fa, up] = rull(v1); FR.set(0, 0, 1).applyQuaternion(f.q).setY(0).normalize(); f.p.addScaledVector(FR, fa); f.p.y += up; f.q.multiply(E(v1, 0, 0)); }
  // Huvudet nickar på slaget, och en aning snett. Den som tar i slänger med hela huvudet.
  function huvud(o1) {
    const m = M.get(o1); if (m.w < 0.004) return null; const { stil } = m; const b = fas(o1) / stil.per; const slang = o1.sma && o1.sma.namn === 'horn' ? o1.sma.w : 0; const w = m.w * EGEN[o1.k].stor * lerp(m.amp, 1, slang * 0.5);
    const n = stil.nick * w * (slaget(b + 0.03) - 0.36) + 0.3 * slang * m.w * (slaget(b + 0.03, 1.1) - 0.3);
    return E(n, 0, w * 0.007 * stil.sida * Math.sin(Math.PI * b) + 0.016 * w * Math.sin(Math.PI * b * 0.5), 'YXZ');
  }
  // Farten åt det som går runt (hopprepet, slagen mot säcken), så att det följer musiken: per slag i musiken går det k varv, där
  // k är det av 1/2, 1 och 2 som ligger närmast. c: varven nu, fart: varv i sekunden hen gör annars. → farten just nu
  function takt(c, fart, var1 = 0.28) {
    if (!hors() || T.sakert < 0.06 || sedan() < 3) return fart; const f = T.spm / 60; let bast = null;
    for (const k of [0.5, 1, 2]) { const u = Math.abs(Math.log2((f * k) / fart)); if (u < var1 && (!bast || u < bast[0])) bast = [u, k]; }
    if (!bast) return fart; const k = bast[1]; let e = T.b * k - c; e -= Math.round(e); return f * k * (1 + kl(e * 1.6, -0.12, 0.12));
  }
  // Så många sekunder är det till nästa slag, minst min
  function kvar(min = 0) { if (!hors() || T.sakert < 0.06) return null; const f = T.spm / 60; return (Math.ceil(T.b + min * f - 1e-6) - T.b) / f; }

  // ---------- det man tar i med ----------

  // Handen med djävulshornen byggs första gången någon behöver den
  function hornen(o1) { o1.arm.forEach((x, i) => { if (x.H.horn) return; const h = v.fingerHand(o1.F.arm * 0.92, o1.g.hud, o1.g.fig, sp(i)); v.fingrar(h, { f: [0, 1, 1, 0], sp: [-0.12, 0, 0, 0.14], tu: [-0.62, 0.5, -0.72], tb: 0.55 }); x.H.horn = h; }); }
  const upp = (o1, n = 1.2) => slaget(fas(o1), n);
  const RING = (L, a, b) => mjuk(a / b) * mjuk((L - a) / b);
  Object.assign(SM.SAKER, {
    // djävulshornen i luften bredvid huvudet, upp på varje slag
    horn: {
      langd: [3.4, 5.6], armar: 1, via: true, var: ['star', 'sitter'],
      arm(o1, i, x, s) { const F = o1.F; const u = upp(o1); return { t: 'horn', p: V(s * (F.head.rx + 12), F.torso + 6 + 9 * u, F.depth * 0.5 + 12), y: V(s * 0.16, 1, 0.1), z: V(s * 0.1, 0.1, -1), pole: V(s, -0.8, -0.1) }; },
      kropp: (x, s, L, o1) => { const k = RING(L, x, 0.6); return { lut: 0.07 * k * upp(o1), sida: -s * 0.04 * k, ax: 1.5 * k }; },
    },
    // luftgitarren: den ena handen på halsen, den andra slår över strängarna
    luftgitarr: {
      langd: [3.6, 6.4], armar: 2, var: ['star'],
      arm(o1, i, x, s) { const F = o1.F; const u = Math.cos(TVA * fas(o1)); return { p: V(s * F.w * 0.34, F.torso * 0.3 + 6.5 * u, F.depth + 13), y: V(-s * 0.8, -0.45, 0.25), z: V(s * 0.2, 0.2, 1), pole: V(s, 0.1, -0.35) }; },
      andra(o1, i, x, s) { const F = o1.F; const g = Math.sin(Math.PI * 0.5 * fas(o1)); return { t: 'grepp', p: V(s * (F.w + 18 + 5 * g), F.torso * 0.66 + 2 * g, F.depth + 16), y: V(-s * 0.9, -0.3, 0), z: V(s * 0.25, -0.75, -0.6), pole: V(s, -0.8, -0.2) }; },
      kropp: (x, s, L, o1) => { const k = RING(L, x, 0.7); return { lut: (-0.06 + 0.05 * upp(o1)) * k, vrid: -s * 0.12 * k, sida: s * 0.05 * k, huvud: [0.06 * k, s * 0.14 * k, 0] }; },
    },
    // trummar i luften: händerna varannan, och båda på den sista
    lufttrumma: {
      langd: [2.8, 4.6], armar: 2, var: ['star'],
      arm(o1, i, x, s) { const F = o1.F; const b = 2 * fas(o1) + (i ? 1 : 0); const u = 1 - (0.5 + 0.5 * Math.cos(Math.PI * b)) ** 1.6; return { t: 'grepp', p: V(s * F.w * (0.5 + 0.08 * u), F.torso * 0.32 + 22 * u, F.depth + 27 - 3 * u), y: V(-s * 0.5, 0.28 + 0.5 * u, 0.8), z: V(s * 0.5, 0.5 + 0.2 * u, -0.6), pole: V(s, -0.7, -0.3) }; },
      kropp: (x, s, L, o1) => { const k = RING(L, x, 0.5); return { lut: 0.06 * k, vrid: 0.04 * k * Math.sin(Math.PI * fas(o1)), ax: 1.2 * k * upp(o1), huvud: [0.08 * k, 0, 0] }; },
    },
    // handen framför sig, med handflatan ner, som vaggar i takten
    vagga: {
      langd: [3.6, 6.2], armar: 1, var: ['star'],
      arm(o1, i, x, s) { const F = o1.F; const u = upp(o1, 1); return { p: V(s * F.w * (0.72 + 0.1 * Math.sin(Math.PI * fas(o1))), F.torso * 0.7 - 9 * u, F.depth + 30), y: V(-s * 0.35, 0.3 - 0.35 * u, 1), z: V(s * 0.1, 1, 0), pole: V(s, -0.6, -0.1) }; },
      kropp: (x, s, L, o1) => { const k = RING(L, x, 0.7); return { lut: -0.03 * k, sida: s * 0.05 * k * Math.sin(Math.PI * fas(o1)), ax: 1.2 * k }; },
    },
    // knytnäven i luften på varje slag
    pump: {
      langd: [3.2, 5.4], armar: 1, var: ['star', 'sitter'],
      arm(o1, i, x, s) { const F = o1.F; const u = upp(o1, 1.1); return { t: 'grepp', p: V(s * (F.head.rx + 13), F.torso - 10 + 27 * u, F.depth * 0.5 + 10), y: V(-s, 0.1, 0.1), z: V(s * 0.12, -1, 0.05), pole: V(s, -0.7, 0.1) }; },
      kropp: (x, s, L, o1) => { const k = RING(L, x, 0.5); return { sida: -s * 0.04 * k * upp(o1), ax: 2 * k * upp(o1), huvud: [-0.05 * k, 0, 0] }; },
    },
    // suckar: axlarna upp och ner, och huvudet efter
    suckar: {
      langd: [2.3, 2.9], armar: 0, var: ['star', 'sitter', 'gar'],
      kropp: (x, s, L) => { const u = mjuk(x / 0.9) * (1 - mjuk((x - 0.95) / 0.7)); const n = mjuk((x - 1) / 0.7) * mjuk((L - x) / 0.8); return { lut: -0.05 * u + 0.07 * n, ax: 6 * u - 2.4 * n, huvud: [-0.15 * u + 0.2 * n, 0, s * 0.1 * n] }; },
    },
    // skakar på huvudet
    skakar: {
      langd: [1.6, 2.2], armar: 0, var: ['star', 'sitter', 'gar'],
      kropp: (x, s, L) => { const k = RING(L, x, 0.45); return { huvud: [0.07 * k, 0.2 * k * Math.sin(x * 7.2) * s, 0] }; },
    },
    // håller för öronen
    oron: {
      langd: [2.6, 4.2], armar: 2, via: true, ansikte: true, var: ['star'],
      arm(o1, i, x, s) { const P = SM.pa(o1, s * 1.42, -0.02); return { ...SM.mot(o1, P, P.upp.multiplyScalar(0.9).addScaledVector(P.sida, -s * 0.2), 1, 0.7), pole: V(s, -0.35, 0.35) }; },
      kropp: (x, s, L) => { const k = RING(L, x, 0.7); return { lut: 0.05 * k, ax: 2.5 * k, huvud: [0.13 * k, 0.05 * k * Math.sin(x * 3), 0] }; },
    },
    // handflatorna upp: det var inte jag
    oskyldig: {
      langd: [1.7, 2.3], armar: 2, var: ['star'],
      arm(o1, i, x, s) { const F = o1.F; return { p: V(s * (F.w + 17), F.torso * 0.56, F.depth + 16), y: V(s * 0.7, 0.35, 0.65), z: V(s * 0.25, -1, 0.1), pole: V(s, -0.9, -0.3) }; },
      kropp: (x, s, L) => { const k = RING(L, x, 0.5); return { ax: 6 * k, huvud: [0, 0, s * 0.12 * k] }; },
    },
  });

  // ---------- den som inte står ut ----------

  // vem: på väg till stereon eller där; stirrar: de andra har sett det; nasta: tidigast då
  const SU = { vem: null, stirrar: false, nasta: 0, lidT: 0, t0: 0, framme: false }; // Stereons strömknapp och volymratten: var man står när man sträcker sig efter dem, med vilken hand, och vägen dit i nätet
  const KNAPPAR = [{ p: V(-62, 188, -277), star: { x: -116, z: -234, vr: 1.86 }, hand: 0, n: 'handskar', sack: true }, { p: V(62, 188, -277), star: { x: 118, z: -234, vr: -1.86 }, hand: 1, n: 'h1' }];
  // (säcken hänger intill knappen: boxar någon går hen till ratten)
  const vilken = (o1) => KNAPPAR.filter((k) => !(k.sack && G.sacken()) && G.fritt(o1, k.n));
  const andra = (o1) => folk.filter((x) => x !== o1); const fria = (x) => x.lag === 'star' || x.lag === 'sitter';
  // kan man gå fram till stereon nu? Säcken hänger bredvid, och minst en av de andra ska kunna se det
  const gar = (o1) => ogillar(o1) && !G.brattom() && vilken(o1).length > 0 && andra(o1).some(fria) && o1.slut < 0.4;
  const vill = (o1) => SU.vem === null && hors() && nu() > SU.nasta && ogillar(o1) && gar(o1);
  // den som lider: suckar, skakar på huvudet och håller för öronen, mellan varven
  function steget() {
    const t = nu(); if (!hors()) return;
    if (t > SU.lidT) {
      SU.lidT = t + slump(9, 19); const x = folk.find((y) => ogillar(y) && y.lag && !y.sma && !y.smaV && y !== SU.vem);
      if (x && sedan() > 4) { const l = ['suckar', 'skakar', ...(x.lag === 'star' && x.hander === 'fria' ? ['oron', 'oron'] : [])].filter((n) => n !== SU.forra); const n = l[Math.floor(slump(0, l.length - 0.001))]; if (SM.borja(x, n)) SU.forra = n; else SU.lidT = t + 1.5; }
    }
  }
  // (de andra börjar inte på något nytt så länge: de undrar vart hen är på väg. Men dröjer det går de vidare, för någon av dem
  // kan stå i vägen, och då väntar de annars på varandra)
  const vantar = (o1) => Boolean(SU.vem) && SU.vem !== o1 && (SU.framme || nu() - SU.t0 < 11);
  // de andra ser vad som är på väg att hända: → den de stirrar på
  const stirrar = (o1) => (SU.vem && SU.stirrar && SU.vem !== o1 ? SU.vem : null);
  // handen mot knappen, u 0–1: nära, men aldrig ända fram
  const RIKT = V(0, 0, 0);
  function stracker(o1, u, i, N) {
    const p = G.staende(o1); const w = mjuk(u); p.lut += 0.1 * w; p.vrid = (p.vrid || 0) - sp(i) * 0.12 * w; p.huvud[0] += 0.05 * w; const P = G.star(o1, G.HANG, 0, o1, p); const a = P.a[i]; const d = RIKT.set(Math.sin(o1.vr), 0, Math.cos(o1.vr));
    const mal = N.clone().addScaledVector(d, -(9 + 26 * (1 - u))); mal.y -= 16 * (1 - u); mal.y += 1.1 * Math.sin(nu() * 3.1) * w; const q = G.handQ(d.clone().add(V(0, 0.25, 0)), V(0, 1, 0)); const s1 = G.kopia(P); const x = s1.a[i];
    const b = mj(u * 1.5); x.p = a.p.clone().lerp(mal.addScaledVector(d, -8), b); x.p.addScaledVector(V(Math.cos(o1.vr) * sp(i), 0, -Math.sin(o1.vr) * sp(i)), 9 * Math.sin(Math.PI * b)); x.q = a.q.clone().slerp(q, b); x.pole = a.pole.clone().lerp(V(Math.cos(o1.vr) * sp(i), -0.9, -Math.sin(o1.vr) * sp(i)), b).normalize(); x.l = lerp(a.l, 1, b); o1.lag = u > 0.02 ? null : o1.lag; return s1;
  }
  function* tillStereon(o1) {
    SU.vem = o1; SU.stirrar = SU.framme = false; SU.t0 = nu(); const vad = S.vad; const slutar = () => G.avbryt(o1); const kvar = () => S.vad === vad; const l = vilken(o1); const { p: N, star: X, hand: i, n } = l[Math.floor(slump(0, l.length - 0.001))];
    try {
      SM.borja(o1, 'suckar'); yield* G.hall(o1, () => G.star(o1), (s) => s > 1.2 || slutar());
      if (slutar() || !kvar()) return;
      yield* G.ga(o1, [...G.vag(o1, n), [X.x, X.z]], X.vr, N); o1.var = 'runda'; o1.blick = N; SU.framme = true; if (slutar() || !kvar()) return;
      // (tvekar tills någon tittar åt det hållet)
      yield* G.hall(o1, () => G.star(o1), (s) => (s > 0.8 && andra(o1).some(fria)) || s > 9 || slutar() || !kvar());
      let u = 0; let sag = null; let still = 0; const lang = slump(1.5, 2.2);
      // fram med handen, långsamt. De andra har sett det när den är halvvägs
      while (!slutar()) {
        u = Math.min(0.94, u + G.dt() / (u > 0.55 ? 3.4 : 1.9)); if (u > 0.42 && !SU.stirrar && kvar()) { SU.stirrar = true; for (const x of andra(o1)) { SM.av(x); x.valT = 0; } }
        if (!kvar()) break; if (SU.stirrar && u > 0.72 && sag == null) sag = nu();
        o1.P = stracker(o1, mj(u), i, N); if (sag != null) { still += G.dt(); u = Math.min(u, 0.8); if (still > 0.5) { const x = andra(o1).filter(fria)[0] || andra(o1)[0]; o1.blick = G.huvudet(x); } if (still > lang + 0.5) break; } else o1.blick = N; yield;
      }
      const tyst = !kvar(); const u0 = u;
      for (let w = 0; w < 1;) { w = Math.min(1, w + G.dt() / (slutar() ? 0.5 : 1)); o1.P = stracker(o1, mj(u0) * (1 - mj(w)), i, N); yield; }
      if (slutar()) return;
      // Stängde du av just då ser det ut som om det var hen
      if (tyst) { SU.stirrar = true; const x = andra(o1).filter(fria)[0] || andra(o1)[0]; o1.blick = G.huvudet(x); yield* G.hall(o1, () => G.star(o1), (s) => s > 0.4); SM.borja(o1, 'oskyldig'); yield* G.hall(o1, () => G.star(o1), (s) => s > 2.2 || slutar()); return; }
      // Låtsas som ingenting: kliar sig, eller knådar axeln
      o1.blick = null; const namn = ['kind', 'axel', 'hals', 'skakar'][Math.floor(slump(0, 3.999))]; yield* G.hall(o1, () => G.star(o1), (s) => s > 0.4); SM.borja(o1, namn); yield* G.hall(o1, () => G.star(o1), (s) => s > 1.3 || slutar());
    } finally {
      SU.vem = SU.vem === o1 ? null : SU.vem; SU.stirrar = SU.framme = false; SU.nasta = nu() + slump(95, 230); o1.blick = null;
      // (en av de andra skakar på huvudet åt det)
      const x = andra(o1).find((y) => fria(y) && !y.sma); if (x && kvar()) SM.vill(x, 'skakar', slump(0.5, 1.2));
    }
    // och därifrån
    if (!slutar()) yield* G.bort(o1);
  }
  // minen: den som lider ser ut att göra det, och de som stirrar gör det
  for (const x of folk) if (!stilla) { G.TU.mina(x, 'stirrar', ['fast', 'halv', 'pressad', 0, 0]); G.TU.mina(x, 'plagad', ['oro', 'halv', 'pressad', 0, 0]); }
  // Alla ser på en, från och med om (sekunder) och så länge: det var du som stängde av
  const AN = { fran: 0, till: -1 }; const anklagar = (om, lang) => { AN.fran = nu() + om; AN.till = nu() + om + lang; }; const anklagad = (o1) => nu() > AN.fran && nu() < AN.till && fria(o1) && !o1.klickt;
  const visar = (o1, namn, om) => { if (namn === 'horn') hornen(o1); SM.vill(o1, namn, om); };
  const blick = (o1) => { if (anklagad(o1)) return G.MOT_EN; const x = !o1.klickt && fria(o1) && stirrar(o1); return x ? G.huvudet(x) : null; };
  function min(o1, namn) { if (anklagad(o1) && (namn === 'bas' || namn === 'skratt')) return 'stirrar'; if (stirrar(o1) && fria(o1)) return 'stirrar'; if (ogillar(o1) && (namn === 'bas' || !namn) && sedan() > 3 && (o1 === SU.vem || (o1.sma && ['oron', 'suckar', 'skakar'].includes(o1.sma.namn)))) return 'plagad'; return namn; }

  return { steg, over, huvud, takt, kvar, gillar, ogillar, hors, sedan, vantar, vill, visar, anklagar, tillStereon, stirrar, min, blick, S, T, SU, M, vem: () => SU.vem, fas, hornen };
}
