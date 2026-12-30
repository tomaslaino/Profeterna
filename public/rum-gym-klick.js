// Klicken på gänget i gymmet (rum-gym.js), som vid bordet i affären (rum-folk.js): ett klick på någon ger ett tecken
// tillbaka (rum-tecken.js), ett nytt varje gång, och du blir den du klickade på (Samtal.pult.vem, samma val som i affären;
// det går alltså bara för den som inte har lämnat in). Då dras ett kritstreck under ditt namn på tavlan, och din figur
// tittar på markören eller fingret (spegeln). Ett klick där inget går att klicka gör dig till ingen igen. Pekar man på
// någon tittar hen på en.
//
// Ett klick till på dig själv och du går till mattan och gör tio på skulden, som ett tryck på din rad på tavlan (sjalv i
// rum-gym.js): hen nickar (svara), och skakar på huvudet när du ångrar dig med ett klick till.
//
// Här är händerna oftare upptagna än vid bordet, och ingen släpper stången för att vinka:
//   fria händer       ett tecken, med armen som är närmast en; den som går från en väntar tills hen har vänt sig
//   håller i något    tittar upp och nickar, och ger tecknet när händerna är fria (sen); den som passar släpper med ena
//                     handen, så länge stången går lätt
//   betalar på mattan skakar på huvudet: inte nu
//   slut efteråt      en öppen hand: vänta lite. Ligger eller sitter hen på mattan (rum-gym-slut.js) lyfter hen den rakt
//                     upp, och tappar den
//
// Tecknet ligger ovanpå det hen gör: hens liv (liv i rum-gym.js) går vidare under det, och o1.P rörs aldrig. Tar hen i
// något medan tecknet pågår går armen dit.
//
//   klicken(G) → { klick(o1), svara(o1, ja), under(nx, ny, mer), peka(o1), spegla(o1, nx, ny), blick(o1), min(o1, namn), armar(o1), huvud(o1) }

import { TECKEN, LOS, blanda as handen, nasta } from './rum-tecken.js';

const IN = 0.44; const UT = 0.6; // armen upp och ner, i sekunder
const BYT = 0.3; const STOR = 1.24; // när handen med fingrar tar över, och hur mycket större den är
const KVAR = 3; // så länge blicken är kvar på markören när den står still
const POLE = [1, -0.7, -0.3];
const NAVE = { f: [1, 1, 1, 1], sp: [0, 0, 0, 0], tu: [-0.62, 0.5, -0.72], tb: 0.55 };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Tecknen som bara finns här, i samma form som de andra
const EGNA = {
  // Biceps: överarmen rakt ut, näven upp, och så spänner hen den två gånger.
  biceps: {
    langd: 2.4,
    lage: (T) => { const s = Math.max(0, Math.sin((T - 0.5) * 5.2)) * sm(0.45, 0.6, T) * (1 - sm(2, 2.3, T)); return { p: [0.46 - 0.07 * s, 0.47 + 0.02 * s, 0.16], y: [-0.3 - 0.3 * s, 1, 0.02], z: [1, 0.3, 0.1], pole: [1, -0.25, -0.1] }; },
    hand: () => NAVE,
    kropp: (T) => ({ roll: 0.1 * sm(0.3, 0.6, T), pitch: -0.04 }),
  },
  // Vänta lite: den öppna handen halvvägs upp, och så orkar den inte mer.
  vanta: {
    langd: 1.9,
    lage: (T) => ({ p: [0.36, 0.2 - 0.12 * sm(1.1, 1.9, T), 0.62], y: [0.05, 1, 0.12], z: [0, 0.12, -1], pole: POLE }),
    hand: () => ({ f: [0.05, 0.02, 0.02, 0.06], sp: [-0.15, -0.05, 0.06, 0.18], tu: [0.9, 0.45, -0.1], tb: 0 }),
    kropp: () => ({ pitch: 0.05 }),
  },
};
EGNA.nere = {
  langd: 1.5,
  lage: (T) => { const f = sm(1.1, 1.5, T); return { p: [0.3, 0.86 - 0.5 * f, 0.3], y: [0.05 + 0.4 * f, 1 - 0.5 * f, 0.1 + 0.3 * f], z: [0, 0.12, -1], pole: [1, -0.4, 0.2] }; },
  hand: EGNA.vanta.hand,
  kropp: () => ({}),
};
const ALLA = { ...TECKEN, ...EGNA };

// G: det ur gymmet som behövs. pamattan(o1): betalar sin skuld just nu; slapper(o1): passar, och stången går lätt;
// haller(o1): båda händerna är upptagna fast de är öppna (medicinbollen, situps).
export function klicken(G) {
  const { THREE, V, E, v, kam, MOT_EN, nu, handQ, huvudet, pamattan, slapper, haller, folk, sp } = G;
  const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const varv = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const NOLL = V(0, 0, 0);
  // hur långt kroppen är vänd från en (−π till π, + när man är till vänster om hen)
  const ifran = (o1) => varv(Math.atan2(MOT_EN.x - o1.P.h.x, MOT_EN.z - o1.P.h.z) - o1.vr);

  // ---------- vad hen gör ----------

  // Det första tecknet är biceps, och sedan vart femte; kyssen behöver munnen, och handen når inte dit här.
  let antal = 0;
  function vilket() {
    antal++;
    if (antal % 5 === 1) return 'biceps';
    let n = nasta(); while (n === 'kyss') n = nasta();
    return n;
  }
  // (med boxhandskar på går det inte att visa några fingrar, och mitt i ett halvbråk är händerna upptagna: då nickar hen)
  const vilar = (o1) => !o1.handskar && !haller(o1) && !G.upptagen(o1) && o1.P.a.every((a) => a.t === 'vila');
  const fri = (o1, i) => !o1.handskar && !G.upptagen(o1) && ((o1.P.a[i].t === 'vila' && !haller(o1)) || slapper(o1));
  function klick(o1) {
    const t = nu(); const h = o1.klickt; const nyss = h && h.at != null && t < h.slut ? h : null;
    // (ett klick medan armen är på väg upp räknas inte: annars byter hen tecken direkt)
    if (h && (h.at == null || t - h.at < 0.3) && t - h.fran < 4) return;
    const gor = pamattan(o1) ? 'nej' : fri(o1, 0) || fri(o1, 1) ? 'tecken' : 'nick';
    o1.sen = gor === 'nick' ? t + 30 : 0; o1.friT = null;
    if (gor !== 'tecken') { o1.klickt = { gor, fran: t, at: t, slut: t + 1.5 }; return; }
    const namn = G.nere(o1) ? 'nere' : o1.slut > 0.42 ? 'vanta' : vilket();
    const d = ifran(o1); const p = o1.P.h.clone().project(kam);
    const nara = Math.abs(d) > 0.3 ? (d > 0 ? 1 : 0) : p.x > 0 ? 1 : 0; // (armen närmast en, annars den yttre)
    const i = nyss && nyss.gor === 'tecken' ? nyss.i : fri(o1, nara) ? nara : 1 - nara;
    const w0 = nyss && nyss.gor === 'tecken' ? styrka(nyss, t) : 0;
    // (at: null tills hen har vänt sig hitåt, starta)
    o1.klickt = { gor, namn, i, fran: t, at: null, slut: t + 4, w0, forra: w0 > 0 ? { namn: nyss.namn, T: t - nyss.at } : null };
    starta(o1);
  }
  // Ja (nickar) eller nej (skakar på huvudet), utan något tecken: ett som pågår tas ner. Svaren ligger på varandra, så att
  // huvudet inte hoppar när det kommer ett till.
  function svara(o1, ja) {
    const t = nu(); const h = o1.klickt; o1.sen = 0;
    o1.svar = [...svaren(o1), { gor: ja ? 'nick' : 'nej', at: t }];
    if (h && h.at == null) o1.klickt = null; else if (h && h.gor === 'tecken') { if (h.grep == null) h.grep = t; h.slut = Math.min(h.slut, t + 0.45); }
  }
  const svaren = (o1) => (o1.svar || []).filter((x) => nu() - x.at < 1.5);
  function starta(o1) {
    const h = o1.klickt; if (!h || h.at != null) return;
    if (!h.forra && Math.abs(ifran(o1)) > 1.3 && nu() - h.fran < 3 && !G.calm && !G.nere(o1)) return; // (den som ligger vänder sig inte)
    h.at = nu(); h.slut = h.at + ALLA[h.namn].langd + UT;
  }
  const styrka = (h, t) => { const T = t - h.at; const L = ALLA[h.namn].langd; return (h.w0 + (1 - h.w0) * sm(0, IN, T)) * (1 - sm(L, L + UT, T)) * (h.gomd || 1); };
  // det som pågår, eller null
  function pagar(o1) {
    // (det tecken hen är skyldig, när händerna har varit fria ett ögonblick)
    if (!o1.klickt && o1.sen > nu()) { if (!vilar(o1) || pamattan(o1)) o1.friT = null; else if (o1.friT == null) o1.friT = nu(); else if (nu() - o1.friT > 0.4) klick(o1); }
    const h = o1.klickt; if (!h) return null;
    starta(o1); if (h.at != null && nu() >= h.slut) { o1.klickt = null; return null; }
    return h;
  }

  // ---------- armarna, huvudet och minen ----------

  // Armarna att rita: a (o1.P.a med småsakerna, rum-gym-sma.js), med tecknet över den ena. M: bålens plats (axlarna).
  function armar(o1, M, a = o1.P.a) {
    const h = pagar(o1);
    if (!h || h.gor !== 'tecken' || h.at == null) return a;
    const t = nu();
    // (tar hen i något går armen dit, på en halv sekund)
    if (!fri(o1, h.i) && h.grep == null) h.grep = t;
    if (h.grep != null) h.gomd = 1 - sm(0, 0.42, t - h.grep) || 1e-6;
    const w = styrka(h, t); if (w < 0.005) return a;
    const { F } = o1; const i = h.i; const s = sp(i); const T = t - h.at;
    const vr = o1.vr + kl(ifran(o1), -0.8, 0.8); const ut = V(s * Math.cos(vr), 0, -s * Math.sin(vr)); const fram = V(Math.sin(vr), 0, Math.cos(vr));
    const S = o1.arm[i].A.S.clone(); S.y += o1.P.bx[2]; S.applyMatrix4(M); const n = F.a + F.b;
    const vek = (x) => ut.clone().multiplyScalar(x[0]).add(V(0, x[1], 0)).addScaledVector(fram, x[2]);
    const lage = (namn, T1) => {
      const L = ALLA[namn].lage(T1); const y = vek(L.y).normalize(); const z = vek(L.z); z.addScaledVector(y, -z.dot(y)).normalize(); const d = vek(L.p); if (d.length() > 0.95) d.setLength(0.95);
      if (L.vrid) z.applyAxisAngle(y, L.vrid * s); if (L.vink) y.applyAxisAngle(z, L.vink * s);
      return { p: S.clone().addScaledVector(d, n), q: handQ(y, z), pole: vek(L.pole).normalize(), form: ALLA[namn].hand(T1) };
    };
    let L = lage(h.namn, T);
    if (h.forra) { const k = sm(0, IN, T); if (k < 1) { const f = lage(h.forra.namn, T + h.forra.T); L = { p: f.p.lerp(L.p, k), q: f.q.slerp(L.q, k), pole: f.pole.lerp(L.pole, k).normalize(), form: handen(f.form, L.form, k) }; } }
    const b = a[i]; const w0 = b.led.clone().applyQuaternion(b.q).add(b.p);
    // (i en båge ut från kroppen, och handen vrids sist)
    const p = w0.clone().lerp(L.p, w).addScaledVector(fram.multiplyScalar(0.8).addScaledVector(ut, 0.5), Math.min(15, 0.16 * w0.distanceTo(L.p)) * 4 * w * (1 - w));
    const q = b.q.clone().slerp(L.q, w * w);
    // huvudet är stort: handen går utanför det
    const H = F.head; const m = V(0, F.arm * 1.3 * STOR, 0).applyQuaternion(q).add(p); const c = huvudet(o1); const r = F.arm * 1.5;
    const d = m.clone().sub(c); const f = Math.hypot(d.x / (H.rx + r), d.y / (H.ry + r), d.z / (H.rz + r)); if (f < 1) p.addScaledVector(d, (1 / Math.max(f, 0.3) - 1) * sm(0.1, 0.7, w));
    const ny = [...a]; const pole = b.pole.clone().lerp(L.pole, w).normalize();
    const l = b.l + (1 - b.l) * w;
    if (w <= BYT) ny[i] = { ...b, l, p: p.sub(b.led.clone().applyQuaternion(q)), q, pole };
    else {
      const x = o1.arm[i];
      if (!x.H.tecken) { x.H.tecken = v.fingerHand(F.arm, o1.g.hud, o1.g.fig, s); x.H.tecken.traverse((k) => { if (k.isMesh) k.castShadow = k.receiveShadow = true; }); }
      x.H.tecken.scale.setScalar(1 + (STOR - 1) * sm(BYT, 0.8, w)); v.fingrar(x.H.tecken, handen(LOS, L.form, sm(BYT, 0.85, w)));
      ny[i] = { p, q, pole, l, t: 'tecken', led: NOLL };
    }
    return ny;
  }
  // Det huvudet gör till: på sned mot handen, två nickar eller nej.
  function huvud(o1) {
    const h = pagar(o1); let q = h && h.at != null ? huvudet1(o1, h) : null;
    if (o1.svar) for (const x of svaren(o1)) { const n = huvudet1(o1, x); q = q ? q.multiply(n) : n; }
    return q;
  }
  function huvudet1(o1, h) {
    const T = nu() - h.at;
    if (h.gor === 'tecken') { const K = ALLA[h.namn].kropp(T); const w = styrka(h, nu()); return E((K.pitch || 0) * w, 0, -sp(h.i) * (K.roll || 0) * w); }
    const k = sm(0.1, 0.3, T) * (1 - sm(1.15, 1.5, T));
    if (h.gor === 'nej') return E(-0.1 * k, 0.3 * k * Math.sin(T * 9), 0, 'YXZ');
    return E(k * (0.2 * Math.max(0, Math.sin((T - 0.2) * 7.2)) - 0.08), 0, 0);
  }
  // och minen: glad, om hen inte håller på att lyfta eller är slut
  function min(o1, namn) { const h = pagar(o1); return h && h.gor !== 'nej' && namn === 'bas' && o1.slut < 0.3 ? 'skratt' : namn; }

  // ---------- blicken ----------

  let pekad = null; const sg = { o1: null, p: V(0, 0, 0), at: -9 };
  const qi = new THREE.Quaternion();
  // räcker halsen dit? (inte för den som ligger eller har ansiktet i mattan)
  const ser = (o1, p) => { const d = p.clone().sub(huvudet(o1)).normalize().applyQuaternion(qi.copy(o1.P.q).invert()); return d.z > 0.12 && Math.abs(Math.atan2(d.x, d.z)) < 1.35 && !pamattan(o1) && !G.nere(o1); };
  function blick(o1) {
    if (o1.sover) return null; // (rum-gym-somn.js)
    if ((pagar(o1) || pekad === o1 || (o1.svar && svaren(o1).length)) && ser(o1, MOT_EN)) return MOT_EN;
    if (sg.o1 === o1 && nu() - sg.at < KVAR && vilar(o1) && ser(o1, sg.p)) return sg.p;
    return o1.blick;
  }
  const ray = new THREE.Raycaster(); const plan = new THREE.Plane(V(0, 0, 1), 0); const xy = new THREE.Vector2();
  function spegla(o1, nx, ny) {
    if (!o1) { sg.o1 = null; return; }
    ray.setFromCamera(xy.set(nx, ny), kam); plan.constant = -(o1.P.h.z + 420);
    if (ray.ray.intersectPlane(plan, sg.p)) { sg.o1 = o1; sg.at = nu(); }
  }

  // ---------- vem är under? ----------

  // Mot klot längs kroppen, inte mot formerna: det räcker, och kostar inget när markören rör sig. mer: så många cm runt om
  // (fingret). Närmast en vinner, och träffas bara kanten den som är närmast fingret.
  const pt = V(0, 0, 0); const pb = V(0, 0, 0);
  function under(nx, ny, mer = 0) {
    ray.setFromCamera(xy.set(nx, ny), kam); let traff = null; let nast = null;
    for (const o1 of folk) {
      const { P, F } = o1;
      const prova = (p, rad) => {
        const d = Math.sqrt(ray.ray.distanceSqToPoint(p)); const l = p.distanceTo(kam.position);
        if (d < rad) { if (!traff || l < traff.l) traff = { o1, l }; } else if (d < rad + mer && (!nast || d - rad < nast.d)) nast = { o1, d: d - rad };
      };
      const langs = (a, b, n, rad) => { for (let i = 0; i <= n; i++) prova(pt.copy(a).lerp(b, i / n), rad); };
      prova(huvudet(o1), (F.head.rx + F.head.ry) * 0.5);
      langs(P.h, pb.set(0, F.torso - 10, 0).applyQuaternion(P.q).add(P.h), 4, F.w * 0.92);
      for (const f of P.f) langs(P.h, f.p, 6, F.leg * 1.5);
      for (const a of o1.Pa || P.a) langs(pb.set(0, F.torso * 0.7, 0).applyQuaternion(P.q).add(P.h), a.p, 5, F.arm * 1.4);
    }
    return (traff || nast || { o1: null }).o1;
  }

  return { klick, svara, under, peka: (o1) => { pekad = o1; }, spegla, blick, min, armar, huvud, pagar };
}
