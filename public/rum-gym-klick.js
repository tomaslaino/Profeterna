// Klicken på gänget i gymmet (rum-gym.js): du blir den du klickade på (Samtal.pult.vem, samma val som i affären; det går
// alltså bara för den som inte har lämnat in), och hen går fram mot kameran och visar upp sig (rum-gym-fram.js). Kan hen inte
// komma spänner hen sig där hen är, i nya poser varje gång (rum-gym-visar.js): det är det som står här. Då
// dras ett kritstreck under ditt namn på tavlan, och din figur tittar på markören eller fingret (spegeln). Ett klick där
// inget går att klicka gör dig till ingen igen. Pekar man på någon tittar hen på en.
//
// Ett klick till på dig själv och du går till mattan och gör tio på skulden, som ett tryck på din rad på tavlan (sjalv i
// rum-gym.js): hen nickar (svara), och skakar på huvudet när du ångrar dig med ett klick till.
//
// Händerna är ofta upptagna här, och ingen släpper stången för att visa upp sig:
//   fria händer       två eller tre poser, och hen vänder sig mot en; den som går från en väntar tills hen har vänt sig
//   håller i något    tittar upp och nickar, låter bröstmusklerna hoppa, och visar resten när händerna är fria (sen); den som
//                     passar släpper med ena handen, så länge stången går lätt
//   betalar på mattan skakar på huvudet: inte nu
//   slut efteråt      ett försök, som inte går så bra. Ligger eller sitter hen på mattan (rum-gym-slut.js) är det bara ena
//                     armen som orkar upp
//
// Uppvisningen ligger ovanpå det hen gör: hens liv (liv i rum-gym.js) går vidare under den, och o1.P rörs aldrig. Tar hen i
// något medan den pågår går armarna dit.
//
//   klicken(G) → { klick(o1), svara(o1, ja), under(nx, ny, mer), peka(o1), spegla(o1, nx, ny), blick(o1), min(o1, namn), over(o1), huvud(o1), rak(o1), vand(o1) }

import { visar } from './rum-gym-visar.js';

const KVAR = 3; // så länge blicken är kvar på markören när den står still
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// G: det ur gymmet som behövs. pamattan(o1): betalar sin skuld just nu; slapper(o1): passar, och stången går lätt;
// haller(o1): båda händerna är upptagna fast de är öppna (medicinbollen, situps); nere(o1): sitter eller ligger på golvet.
export function klicken(G) {
  const { THREE, V, E, kam, MOT_EN, nu, huvudet, pamattan, slapper, haller, folk } = G; const VI = visar(G);
  const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const varv = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // hur långt kroppen är vänd från en (−π till π, + när man är till vänster om hen)
  const ifran = (o1) => varv(Math.atan2(MOT_EN.x - o1.P.h.x, MOT_EN.z - o1.P.h.z) - o1.vr);

  // ---------- vad hen gör ----------

  // (med boxhandskar på, mitt i ett halvbråk eller liggande på rygg är det inte läge: då nickar hen)
  const ax = V(0, 0, 0); const upprat = (o1) => ax.set(0, 1, 0).applyQuaternion(o1.P.q).y > 0.6;
  const vilar = (o1) => !o1.handskar && !o1.sover && !G.nere(o1) && !haller(o1) && !G.upptagen(o1) && upprat(o1) && o1.P.a.every((a) => a.t === 'vila');
  const lost = (o1, i) => !o1.handskar && slapper(o1) && !G.upptagen(o1);
  // (på golvet: ena armen, den andra stannar där den ligger eller stöder)
  const nere = (o1, i) => G.nere(o1) && !o1.sover && !o1.handskar && !G.upptagen(o1) && !pamattan(o1) && o1.P.a[i].t === 'vila';
  const narmast = (o1) => (ifran(o1) > 0 ? 1 : 0);
  const fri = (o1, h) => (h.en == null ? vilar(o1) : lost(o1, h.en) || nere(o1, h.en) || vilar(o1));
  function klick(o1) {
    const t = nu(); const h = o1.klickt; const nyss = h && h.gor === 'spann' && h.at != null && t < h.slut && h.grep == null ? h : null;
    // (ett klick medan armarna är på väg upp räknas inte)
    if (h && (h.at == null || t - h.at < 0.3) && t - h.fran < 4) return;
    const gor = pamattan(o1) ? 'nej' : vilar(o1) || slapper(o1) || nere(o1, narmast(o1)) ? 'spann' : 'nick';
    // (tar hen i något just nu, eller är på väg ner med armarna för det: de går klart först)
    if (h && h.gor === 'spann' && t < h.slut && (h.grep != null || gor !== 'spann')) { if (gor !== 'spann') { svara(o1, gor === 'nick'); if (gor === 'nick') o1.sen = t + 30; } return; }
    if (gor !== 'spann') { o1.sen = gor === 'nick' ? t + 30 : 0; o1.friT = null; o1.klickt = { gor, fran: t, at: t, slut: t + 1.5 }; return; }
    // (är armarna på väg ner går de klart, och så kommer det en gång till)
    if (nyss && t - nyss.at > nyss.ner + 0.05) { o1.sen = t + 30; o1.friT = t - 0.4; return; }
    // (armen närmast en, om den andra håller i stången)
    const en = vilar(o1) ? null : narmast(o1); const T = nyss ? t - nyss.at : 0; const forra = nyss ? (nyss.en === en ? VI.byt(nyss, T) : null) : null; if (nyss && !forra) return;
    const h1 = { gor, en, fram: nyss ? nyss.fram : 0, inat: nyss ? nyss.inat : false, fran: t, at: null, w0: forra ? VI.styrka(nyss, T) : 0 }; VI.rad(o1, h1, forra); h1.slut = t + 4 + h1.langd; o1.sen = 0; o1.friT = null;
    // (at: null tills hen har vänt sig hitåt, starta)
    o1.klickt = h1; starta(o1);
  }
  // Ja (nickar) eller nej (skakar på huvudet), utan att spänna sig: det som pågår tas ner. Svaren ligger på varandra, så att
  // huvudet inte hoppar när det kommer ett till.
  function svara(o1, ja) {
    const t = nu(); const h = o1.klickt; o1.sen = 0;
    o1.svar = [...svaren(o1), { gor: ja ? 'nick' : 'nej', at: t }];
    if (h && h.at == null) o1.klickt = null; else if (h && h.gor === 'spann') slapp(h, t);
  }
  const slapp = (h, t) => { if (h.grep == null) h.grep = t; h.slut = Math.min(h.slut, t + 0.6); };
  const svaren = (o1) => (o1.svar || []).filter((x) => nu() - x.at < 1.5);
  function starta(o1) {
    const h = o1.klickt; if (!h || h.at != null) return;
    if (!h.w0 && Math.abs(ifran(o1)) > 1.3 && nu() - h.fran < 3 && !G.calm && !G.nere(o1)) return; // (den som ligger vänder sig inte)
    h.at = nu(); h.slut = h.at + h.langd;
  }
  const styrka = (h, t) => VI.styrka(h, t - h.at) * (h.grep == null ? 1 : 1 - sm(0, 0.58, t - h.grep));
  // det som pågår, eller null
  function pagar(o1) {
    // (det hen är skyldig, när händerna har varit fria ett ögonblick)
    if (!o1.klickt && o1.sen > nu()) { if (!vilar(o1) || pamattan(o1)) o1.friT = null; else if (o1.friT == null) o1.friT = nu(); else if (nu() - o1.friT > 0.4) klick(o1); }
    const h = o1.klickt; if (!h) return null;
    starta(o1); if (h.at != null && nu() >= h.slut) { o1.klickt = null; return null; }
    return h;
  }
  const visarUpp = (o1) => { const h = pagar(o1); return h && h.gor === 'spann' && h.at != null ? h : null; };
  // Åt vilket håll hen ska vända sig med hela kroppen medan hen visar upp sig (annars null), och om hen gör det nu
  const vand = (o1) => { const h = o1.klickt; if (!h || h.gor !== 'spann' || h.en != null || h.grep != null) return null; const d = ifran(o1); return Math.abs(d) > 0.5 && !(h.at != null && nu() - h.at > h.ner - 0.8) ? o1.vr + d : null; };
  const visas = (o1) => Boolean(o1.klickt && o1.klickt.gor === 'spann');

  // ---------- kroppen, huvudet och minen ----------

  // Ställningen att rita: o1.P, med uppvisningen över sig
  function over(o1) {
    const h = visarUpp(o1); const t = nu(); o1.svall = o1.brost = o1.rakt = null; if (o1.brS && Math.max(...o1.brS) > 0.01) o1.brost = [...o1.brS]; // (bröstet: framför spegeln)
    // (den som håller i något: bröstmusklerna hoppar, och armarna spänns där de är)
    if (!h) { const n = o1.klickt; if (n && n.gor === 'nick') { const T = t - n.at; const p = (a) => VI.puls(T, a, 0.3); o1.brost = [p(0.3) + p(0.86), p(0.58) + p(1.14)]; o1.svall = [0, 1].map(() => 0.8 * sm(0.1, 0.35, T) * (1 - sm(1.1, 1.45, T))); } }
    // (tar hen i något går armarna dit, på en halv sekund)
    else { if (!fri(o1, h) || (h.prog[0].namn === 'nere' && Math.abs(VI.fram(o1) - h.fram) > 0.3)) slapp(h, t); const w = styrka(h, t); if (w > 0.004) { const P = VI.over(o1, h, t - h.at, w); VI.brosten(o1, o1.brost); return P; } }
    VI.brosten(o1, o1.brost); return o1.P;
  }
  // Det huvudet gör till: två nickar eller nej. Och så mycket som det rätas upp när kroppen vrids under det.
  function huvud(o1) {
    const h = pagar(o1); let q = h && h.gor !== 'spann' ? huvudet1(h) : null;
    if (o1.svar) for (const x of svaren(o1)) { const n = huvudet1(x); q = q ? q.multiply(n) : n; }
    return q;
  }
  const rak = (o1) => o1.rakt;
  function huvudet1(h) {
    const T = nu() - h.at; const k = sm(0.1, 0.3, T) * (1 - sm(1.15, 1.5, T));
    if (h.gor === 'nej') return E(-0.1 * k, 0.3 * k * Math.sin(T * 9), 0, 'YXZ');
    return E(k * (0.2 * Math.max(0, Math.sin((T - 0.2) * 7.2)) - 0.08), 0, 0);
  }
  // och minen: den som visar upp sig, eller glad om hen inte håller på att lyfta eller är slut
  function min(o1, namn) {
    const h = pagar(o1); if (!h || h.gor === 'nej') return namn; if (h.gor === 'spann' && h.at != null && h.grep == null) return VI.minen(o1, h, nu() - h.at);
    return namn === 'bas' && o1.slut < 0.3 ? 'skratt' : namn;
  }

  // ---------- blicken ----------

  let pekad = null; const sg = { o1: null, p: V(0, 0, 0), at: -9 };
  const qi = new THREE.Quaternion();
  // räcker halsen dit? (inte för den som ligger eller har ansiktet i mattan)
  const ser = (o1, p) => { const d = p.clone().sub(huvudet(o1)).normalize().applyQuaternion(qi.copy(o1.P.q).invert()); return d.z > 0.12 && Math.abs(Math.atan2(d.x, d.z)) < 1.35 && !pamattan(o1) && !G.nere(o1); };
  function blick(o1) {
    if (o1.sover) return null; // (rum-gym-somn.js)
    const h = visarUpp(o1); if (h && h.grep == null) { const p = VI.blicken(o1, h, nu() - h.at); if (ser(o1, p)) return p; }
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

  return { klick, svara, under, peka: (o1) => { pekad = o1; }, spegla, blick, min, over, huvud, rak, vand, visas, pagar, VI };
}
