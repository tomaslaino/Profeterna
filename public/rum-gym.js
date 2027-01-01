// Gymmet AK Tretton: bakom porten bredvid affären på fasaden (rum-fasad.js) lyfter gänget skrot. Ett klick på porten
// och man går in (gymmet i rum.js); Tillbaka, Esc och bakåt går ut på gatan igen.
//
// Det gör man här:
//   krittavlan   Skulden. Varje fel på kupongen kostar tio armhävningar, räknat ur säsongens omgångar
//                (data/tippare.json) från och med START. Ett tryck på tavlan tar den nära, och där stryker man själv det
//                man har gjort (rum-gym-tavla-nara.js), hos alla (worker/skulden.mjs).
//   mattan       Vill man ha sällskap går den man är dit och gör tio, tyngre och tyngre (rum-gym-tungt.js), så att man kan
//                göra dem samtidigt; klockan räknar, och efteråt stryks ett streck. Ett tryck på tavlan medan det pågår
//                avbryter.
//   klockan      vilan mellan seten: 1:30 räknas ner efter ett tryck, och piper.
//   stereon      kameran går fram till den, och där väljer man kassett eller radiokanal (rum-gym-stereo-nara.js).
//   halvbråk     ibland gör två av dem upp på mattan om den sista räknades (rum-gym-brak.js).
//   slut         ibland orkar någon inte mer, och sitter eller ligger på mattan en stund (rum-gym-slut.js).
//   affischerna  kameran går fram till den man trycker på (NA), och ett tryck till, Tillbaka eller Esc går tillbaka.
//   gänget       som vid bordet i affären är du den du klickade på (rum-gym-klick.js). Hen går fram mot kameran och visar
//                upp sig (rum-gym-fram.js), eller spänner sig där hen är om det inte går (rum-gym-visar.js). Ett tryck på en
//                station sedan, och hen går dit och tränar (rum-gym-station.js). Ett klick till på dig själv och hen går
//                till mattan.
//
// Gänget tränar av sig självt och går mellan redskapen: en ligger i bänkpressen, en står på pallen bakom och passar
// (tar undan stången medan den andra lägger sig eller sätter sig upp, håller i den hela vägen och tar i om den sista
// fastnar), den tredje lyfter för sig själv eller gör något annat. Vem som gör vad härnäst, hur setet ser ut och var de
// ställer sig emellan lottas (rum-gym-pass.js), och slumpen är ny vid varje besök. Var
// och en har sitt eget liv (liv, en generator som ger en ställning i taget), så att det går att avbryta: ropas någon
// till mattan lägger hen först tillbaka stången, och de andra två fortsätter. Ibland går den tredje en runda i stället och
// spänner sig framför spegeln (rum-gym-poser.js och rum-gym-spegel.js).
//
// En ställning (varld) är i rummets egna axlar: höften, bålen, huvudet, fötterna, knäna och händerna, och benen och
// armarna räknas ut därifrån (ik). Då går vilka två ställningar som helst att blanda (blanda), och ingen hoppar när hen
// byter från en sak till en annan: huvudet vänds först, höften och bålen följer, och armarna kommer sist och i en båge
// (mix). Ett steg i taget flyttas fötterna (blanda, ga): den som står på golvet glider inte. Hur stegen läggs och foten
// rullar står i rum-gym-gang.js. Det som ligger ovanpå ställningen är kroppens egen tröghet: armarna pendlar (svang),
// huvudet hinner ikapp (folj), tyngden flyttas från ben till ben (tyngd) och foten som blev ledig flyttas ibland efter
// (trampar), och bröstet andas (andas). Och så det man gör utan att tänka på det (rum-gym-sma.js): torkar sig om munnen,
// hissar upp byxorna, säger något. Tittar man länge åt sidan vänder sig fötterna och kroppen efter (vandTill).
// Huvudena är stora och armarna korta, så armarna är ARMAR gånger längre än i affären: annars når ingen stången.
// Här syns de från alla håll, inte bara framifrån som vid bordet: pannband, glasögon, skägg, lemmar och shorts är egna
// (rum-gym-kropp.js).
//
// Duken och figurbyggaren är gängets egna (verkstad i rum-3d.js): en WebGL till hade tagit för mycket minne i telefonen.

import { lokal, trapphuset } from './rum-gym-lokal.js';
import { tungt } from './rum-gym-tungt.js';
import { kropp } from './rum-gym-kropp.js';
import { klicken } from './rum-gym-klick.js';
import { poser } from './rum-gym-poser.js';
import { smasaker } from './rum-gym-sma.js';
import { ihop } from './rum-gym-ihop.js';
import { brak } from './rum-gym-brak.js';
import { fusk } from './rum-gym-fusk.js';
import { ovningar } from './rum-gym-ovningar.js';
import { passet } from './rum-gym-pass.js';
import { hantlarna } from './rum-gym-hantlar.js';
import { sacken } from './rum-gym-sack.js';
import { isar } from './rum-gym-isar.js';
import { stationer } from './rum-gym-station.js';
import { arFram, framtill } from './rum-gym-fram.js';
import { garderoben } from './rum-gym-klader.js';
import { tyger } from './rum-gym-tyg.js';
import { somn } from './rum-gym-somn.js';
import { svepet } from './rum-gym-svep.js';
import { stereoljud } from './rum-gym-ljud.js';
import { musiken } from './rum-gym-musik.js';
import { jympan } from './rum-gym-jympa.js';
import { rekordet } from './rum-gym-rekord.js';
import { stereonara } from './rum-gym-stereo-nara.js';
import { tavlanara, MEST } from './rum-gym-tavla-nara.js';
import { utmattad } from './rum-gym-slut.js';
import { andetag, avtryckVid, bar, darr, fotLutar, gung, hoftvag, iLuften, mj, PER, rull, sattet, sliten, stegplan, svingen, vinkel } from './rum-gym-gang.js';

const DEG = Math.PI / 180;
const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const lerp = (a, b, s) => a + (b - a) * s;
const KEYS = ['DL', 'DT', 'DJ'];

// ---------- skulden ----------

// Skulden räknas från och med den här omgången (den senaste som var spelad när gymmet öppnade).
export const START = '2026-12-26';
const KVAR = 'rum-gym-kvar';

// rounds: säsongens omgångar; gjort: { omgång: { DL: tior … } } → { id: senaste omgången, DL: { kvar, gjort } … } i
// tior. gjort: det som är gjort sedan den senaste omgången (det som står struket på tavlan). tior: allt ni har gjort
// tillsammans (så tung är stången).
export function skulden(rounds, gjort = {}) {
  const l = (rounds || []).filter((r) => String(r.id || '').slice(0, 10) >= START && (r.matches || []).length && r.matches.every((m) => m.res))
    .sort((a, b) => String(b.to || b.from).localeCompare(String(a.to || a.from)));
  const ut = { id: l.length ? l[0].id : null, tior: 0 };
  for (const k of KEYS) {
    let fel = 0;
    for (const r of l) for (const m of r.matches) { const s = m.tips && m.tips[k]; if (s && !String(s).includes(m.res)) fel++; }
    const alla = Object.values(gjort).reduce((s, g) => s + (Number(g && g[k]) || 0), 0);
    ut.tior += alla; ut[k] = { kvar: Math.max(0, fel - alla), gjort: Math.max(0, Number(ut.id && gjort[ut.id] && gjort[ut.id][k]) || 0) };
  }
  return ut;
}

// Tjänsten som minns vad var och en har gjort (GET och POST /skuld, worker/skulden.mjs). Går det inte att spara (utan
// nät) ligger det kvar här och skickas nästa gång.
export function tjanst(adress) {
  const las = () => { try { return JSON.parse(localStorage.getItem(KVAR) || '[]'); } catch { return []; } };
  const skriv = (l) => { try { if (l.length) localStorage.setItem(KVAR, JSON.stringify(l)); else localStorage.removeItem(KVAR); } catch { /* utan */ } };
  const med = (gjort, l) => { const ut = JSON.parse(JSON.stringify(gjort || {})); for (const x of l) { const g = (ut[x.id] = ut[x.id] || {}); g[x.vem] = Math.max(0, (g[x.vem] || 0) + x.steg); } return ut; };
  // rev: ändras när något är gjort, så att ett svar som var på väg innan dess inte skriver över det
  let id = null; let gjort = {}; let skickar = null; let rev = 0;
  async function skicka() {
    for (let l = las(); l.length && adress; l = las()) {
      const r = await fetch(adress, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(l[0]) });
      // (bara det som tjänsten inte kan läsa, 400, kastas; annars ligger det kvar till nästa gång)
      if (!r.ok && r.status !== 400) throw new Error(String(r.status));
      if (r.ok) { gjort = (await r.json()).omg || {}; rev++; }
      skriv(las().slice(1));
    }
  }
  const tom = () => (skickar = skickar || skicka().catch(() => {}).finally(() => { skickar = null; }));
  return {
    async data() {
      const [s] = await Promise.all([
        fetch('data/tippare.json', { cache: 'no-cache' }).then((r) => r.json()),
        tom().then(() => { const r0 = rev; return adress ? fetch(adress, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && rev === r0) gjort = d.omg || {}; }) : null; }).catch(() => {}),
      ]);
      id = skulden(s.rounds).id;
      return { rounds: s.rounds, gjort: med(gjort, las()) };
    },
    // antal: så många tior på en gång
    spara(vem, steg, antal = 1) {
      if (!id) return;
      rev++; skriv([...las(), ...Array.from({ length: antal }, () => ({ id, vem, steg, n: Math.random().toString(36).slice(2) + Date.now().toString(36) }))]);
      tom();
    },
  };
}

// ---------- var allt står ----------

// I cm, med golvet i y = 0 och z mot en. lampor: x, z, höjd, och hur mycket av ljuset som syns i dammet. hink: under röret som läcker (ror: rörets z). kamera, nere: vyn
// över rummet och den vid mattan (minst: smalare fönster än så och kameran går bakåt), ljus, ljusnere: lampan på gänget där. lagstang: stången
// ni lastar tillsammans (isar: hur tätt ni står), och lyft: vyn när ni lyfter den. trappa: trappan upp till gatan (trapphuset i rum-gym-lokal.js), upp till porten: bredden x0 till x1, höjden topp, stegen, vilplanet, portens bredd och höjd, lyktan bredvid den (x, y), och var rören svänger upp före den (ror: z). ribbstol: vilken vägg (-1 vänster) och var på den (z). bank: i sina egna axlar (fötterna åt +z). vag: vägarna mellan redskapen, så att
// de går runt sakerna och inte genom varandra: ut från platsen, och vidare till nästa.
// Rummet är detsamma på alla skärmar. hog: vyerna när fönstret är högre än det är brett (telefonen), där man ser en del i
// taget. kant: så långt ut åt sidorna man ser när man drar rummet åt sidan (rum-gym-svep.js), som tangens av vinkeln: i
// datorn hela trappan och ribbstolen. Bilden av rummet måste räcka dit (VY i rum-gym-lokal.js).
// start: dit man tittar när man har kommit in, i radianer: bänken, för där är det nästan alltid någon (mitt i rummet är det tomt fyra gånger av fem).
export const MATTEN = {
  dator: {
    TAK: 610, BAK: -330, SB: 756, namn: { x: -398, y: 474, fs: 38 }, fonster: { x: 572, y: 418, s: 1 },
    bank: { x: 368, z: -14, vr: -0.42, y: 44, fram: 62, bak: -58, stolpe: 84, krok: { y: 142, z: -66 }, pall: 16, pass: -196 },
    platt: { x: -416, z: 60, w: 400, d: 230, h: 7 }, tredje: { x: -416, z: 82, vr: 0.24 },
    matta: { x: 0, z: 196, w: 170, d: 250 }, lampor: [[-384, 50, 500], [0, 50, 500, 0.45], [400, 50, 500]], lagstang: { x: 0, z: 400, halv: 205, isar: 132 }, lyft: { fov: 26.6, p: [0, 258, 1540], m: [0, 238, 0], minst: 1.8, kant: 0.572 },
    trappa: { x0: -756, x1: -646, topp: 350, antal: 19, djup: 19.4, plan: 66, port: [100, 236], lykta: [-596, 548], ror: -30 }, ribbstol: [1, -188], hylla: 0, lutade: [[570, 10], [622, 15]], spegel: { x: -358, y: 220, w: 184, h: 344, ut: 8, vr: 0, lut: 0 }, sack: { x: -190, z: -122, y0: 58, y1: 318, fi: 0.963 }, handskar: { x: -112, y: 186 },
    hink: { x: 656, z: -240, ror: -240 }, sm94: { x: 272, y: 295, w: 130 }, ventura: { x: 622, y: 268, w: 130, vrid: -0.012 }, lapp: { x: 526, y: 206 },
    tavla: { x: 0, y: 370, w: 352, h: 288 }, klocka: { x: 272, y: 466, s: 1 }, band: { x: 0, y: 118, z: -296 },
    kamera: { fov: 23, p: [0, 272, 1650], m: [0, 250, 0], minst: 1.9, kant: 0.572 }, nere: { fov: 33, p: [0, 152, 790], m: [0, 196, -100], minst: 1.8, kant: 0.7 },
    hog: {
      start: 0.18, kamera: { fov: 38, p: [0, 272, 1650], m: [0, 250, 0], minst: 0.5, kant: 0.405 }, lyft: { fov: 29.5, p: [0, 272, 1700], m: [0, 246, 0], minst: 0.56, kant: 0.4 },
      nere: { fov: 33, p: [0, 152, 950], m: [0, 196, -100], minst: 0.56, kant: 0.66 },
    },
    ljus: { p: [40, 900, 380], m: [0, 0, -30], styrka: 5.5, vinkel: 47 }, ljusnere: { p: [20, 760, 330], m: [0, 0, 90], styrka: 4.2, vinkel: 47 },
    // vägarna mellan redskapen (vagen): höger om bänken till pallen, vänster om den därifrån, från pallen till mattan (hit)
    // och bakom allt till den tredje platsen (fran), och fram därifrån; från mattan till bänken, och bredvid mattan.
    // vila: där man väntar. andan: bredvid mattan, där den som har gjort sina tio hämtar andan.
    vag: {
      runt: [[502, 112], [554, 10], [580, -92], [544, -204]], vanster: [[294, -232], [218, -130], [222, 0]], hit: [[294, -240], [80, -206], [-24, -60]], fran: [[294, -240], [90, -222], [-165, -222], [-286, -180], [-296, -78]],
      fram: [[-296, -78], [-206, -34], [-142, 14], [-70, -22], [160, 40]], framfor: [[164, 84]], bredvid: [[-296, -78], [-206, -34], [-142, 6]],
    },
    vila: [{ x: 588, z: 172, vr: -0.75 }, { x: 224, z: 226, vr: 0.3 }], andan: { x: -180, z: 206, vr: 0.4 },
    // hantlar: där man står med dem (rum-gym-hantlar.js). rep: där man hoppar hopprep, boll: medicinbollen på golvet (vr: hur man står när man tar upp den), situps: höften och åt vilket håll fötterna är
    rep: { x: -350, z: 238, vr: 0.3 }, boll: { x: -196, z: 96, vr: -0.55 }, situps: { x: 16, z: 122, vr: -1.5 }, hantlar: { x: 414, z: 284, vr: -0.26 },
  },
};

const ARMAR = 1.2; // (de når runt huvudet i bänken; annars är de kortare: al i figur)
const BENEN = 1.09; // låret och underbenet ihop, i F.legs

// o: { v: verkstaden, el, duk, calm, frys: tid eller null, data(): Promise<{ rounds, gjort }>, spara(vem, steg),
//      somn(), natt(): sover gänget, och hur släckta lamporna är (0–1),
//      upp(): ut på gatan, radio: { pa(), tryck() }, vem: { jag(), valj(vem), ingen() },
//      lager(ut): något är framme (ut lägger bort det), eller inte längre (null) }
export async function gym(o) {
  const { v, el, duk } = o;
  const { THREE, r, LATT, tex, knit } = v;
  const MATT = MATTEN.dator;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Qn = () => new THREE.Quaternion();
  const UPP = V(0, 1, 0);
  const delade = v.delade();
  // (skulden, typsnitten och bilden av rummet hämtas samtidigt som gänget byggs)
  let forsta = o.data(); forsta.catch(() => {});
  const typsnitt = Promise.all(['700 40px Caveat', '40px Anton', '40px "Alfa Slab One"', '40px Skrivmaskin', '40px VT323'].map((f) => document.fonts.load(f).catch(() => {})));
  await typsnitt;
  const L = lokal(v, { MATT, frys: o.frys, stilla: o.calm && o.frys == null });
  const LJUD = stereoljud();
  const { scen, ror, kast } = L;
  const kam = new THREE.PerspectiveCamera(MATT.kamera.fov, 1, 10, 6000);
  const byggs = L.bygg(kam);

  // ---------- vi tre ----------

  const nat = (g, m, p) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };
  const KL = garderoben(!o.calm && o.frys == null); const TY = tyger(v, kast);
  const KR = kropp(v);
  function figur(i) {
    const F0 = v.sitt(v.FIGS[i], v.PLATSER[i]);
    const F = { ...F0, a: F0.a * ARMAR, b: F0.b * ARMAR, x: 0, z: 0, turn: 0, halsduk: null };
    const k = F.key; const kla = KL[k]; const c = v.CHARS[k];
    const g = v.bygg(F, { n: 0, ben: 'kort', glas: false, ...kla.D });
    // bara kroppen: inte barstolen, benen som dinglar, flaskorna och kupongerna
    const spar = new Set([g.torso]);
    for (const A of g.arms) for (const x of [A.up, A.lo, A.sleeve, A.cuff, A.loS]) if (x) spar.add(x);
    for (const f of g.feet) f.parent.remove(f);
    for (const x of [...g.fig.children]) if (!spar.has(x)) g.fig.remove(x);
    g.earPen.visible = false;
    g.fig.position.set(0, 0, 0); g.fig.rotation.set(0, 0, 0);
    const p = { F, k, vem: k.toUpperCase(), g, kla, fas: i * 2.1 + 0.7, c };
    if (kla.linne) for (const A of g.arms) { A.sleeve.visible = false; A.cuff.visible = false; }
    // (överarmen smalnar av mot armbågen, och i linne är axeln rund)
    for (const A of g.arms) { A.up.geometry.dispose(); A.up.geometry = KR.lem(F.a, F.arm * (kla.linne ? 1.24 : 1), F.arm * 0.92); A.lo.geometry.dispose(); A.lo.geometry = KR.lem(F.b, F.arm * 0.92, F.arm * 0.92, null); }
    // (tröjan målas med snitt, mönster och tryck, rum-gym-tyg.js; fållen, halsen och ärmsluten är egna bitar)
    const tyg = (f) => v.mat(f, { bumpMap: knit, bumpScale: 0.6 }, 'tyg'); const kant = tyg(kla.kant || kla.troja); const [bal, fall, hals] = g.chest.children;
    bal.material = TY.troja(kla, F, c.skin); fall.material = hals.material = kant; if (kla.snitt) g.chest.remove(hals); if (kla.snitt === 'trika') g.chest.remove(fall);
    if (!kla.linne) { const m = tyg(kla.arm || kla.troja); for (const A of g.arms) { A.sleeve.material = m; A.cuff.material = kla.snitt ? m : kant; } }
    g.tyg = [bal]; // (slås inte ihop med något annat, v.klar: då försvann mönstret)
    KR.sommen(g);
    if (kla.balte) KR.balte(F, L.M('#a5713d', { roughness: 0.55 }), L.krom, g.chest);
    if (kla.vaska) TY.magvaska(F, ...kla.vaska, L.krom, g.chest);
    KR.huvudet(g, F, kla.band && v.mat(kla.band, { bumpMap: knit, bumpScale: 1, roughness: 0.95 }));
    // benen att gå och lyfta med
    p.th = F.legs * 0.58; p.sh = F.legs * (BENEN - 0.58);
    const lang = kla.lang; const vid = lang && kla.byxa.vid; const r0 = F.leg; const BY = kla.byxa && TY.byxa(kla, F, p.th, p.sh); const losa = BY ? null : tyg(kla.shorts); const hud = kla.tights ? v.mat(kla.tights, { roughness: 0.3, clearcoat: 0.8 }, 'tyg') : g.hud;
    g.torso.children[0].material = BY ? BY.hoft() : losa; g.tyg.push(g.torso.children[0]);
    if (kla.sko) for (const f of g.feet) f.children.forEach((x, i) => { x.material = x.material.clone(); x.material.color.set(kla.sko[i === 0 ? 0 : i < 3 ? 1 : 2]); });
    const nedre = (s) => (lang ? BY.vad(s) : hud); const ovre = (s) => (lang ? BY.lar(s) : hud);
    p.ben = [-1, 1].map((s, j) => {
      const B = { s, fot: g.feet[j] };
      if (vid) { B.lar = nat(TY.vidben(p.th, r0, 0), ovre(s), g.fig); B.vad = nat(TY.vidben(p.sh, r0, 1), nedre(s), g.fig); }
      else { B.lar = nat(KR.lem(p.th, r0 * 1.28, r0 * (lang ? 1.25 : 1.02), lang ? 0 : 0.45), ovre(s), g.fig); B.vad = nat(KR.lem(p.sh, r0 * (lang ? 1.25 : 1.02), r0 * (lang ? 1.25 : 1.02), null), nedre(s), g.fig); }
      if (!lang) {
        B.kort = nat(BY ? TY.lycra(p.th, r0) : KR.byxben(p.th, r0), BY ? BY.kort(s) : losa, g.fig);
        // (kanten nertill på shortsen)
        if (kla.shortsKant) { const k = nat(new THREE.TorusGeometry(r0 * 1.45, 1.1, 8, 32), tyg(kla.shortsKant), B.kort); k.rotation.x = Math.PI / 2; k.position.y = p.th * 0.7 - 1.6; k.castShadow = false; }
        B.str = nat(TY.strumpa(kla.strumpa[0], r0), v.mat(kla.strumpa[1], { roughness: 0.9 }), g.fig);
      }
      B.randig = Boolean(BY); g.fig.add(B.fot);
      return B;
    });
    // händerna: ett grepp och en öppen hand per arm, och svettbanden
    p.arm = g.arms.map((A) => {
      const H = { grepp: v.hand('grepp', F.arm, g.hud, g.fig, 3.2), vila: v.hand('vila', F.arm, g.hud, g.fig) };
      return { A, H, svett: nat(new THREE.CylinderGeometry(F.arm * 1.12, F.arm * 1.12, 11, 20), v.mat(kla.svett, { roughness: 0.95, bumpMap: knit }), g.fig) };
    });
    g.ben = p.ben; g.armar = p.arm;
    v.klar(g, true);
    scen.add(g.fig);
    p.len = (F.a + F.b) * 0.975;
    // (armen när hen inte ligger i bänken eller på mattan, som del av den längsta: handleden i höjd med grenen, inte vid knäna)
    F.al = Math.min(1, Math.max(0.76, (F.torso - 8) / (F.a + F.b)));
    // (axeln till stången när hen lyfter från golvet: raka armar, och stången mot låren när hen står upp. alM: så långa är de då)
    p.lenM = F.torso - 1; p.alM = (p.lenM - 3.2 - F.arm * 1.2) / ((F.a + F.b) * 0.985);
    // (byxorna en aning smalare, så att de inte sticker ut genom tröjan när höften sänks på ena sidan)
    g.torso.children[0].scale.x *= 0.93; g.torso.children[0].scale.z *= 0.93;
    p.satt = sattet(k, F.legs * BENEN); p.forst = i % 2;
    p.and = i * 0.37; p.sv = [0, 1].map(() => ({ a: 0.05, va: 0, b: 0.2, vb: 0 })); p.svT = -9;
    p.tv = i % 2 ? 0.8 : -0.8; p.tvv = 0; p.tvM = p.tv; p.tvT = 2 + i; p.fs = [[-F.w * 0.42, i % 2 ? 5 : 0, -0.22], [F.w * 0.42, i % 2 ? 0 : 5, 0.24]];
    p.trog = V(0, 0, 0); p.qF = null; p.luta = 0; p.lutaM = 0; p.blinkT = 1 + i; p.vag = 0; p.gest = -1;
    p.hoft = 13 + F.legs * BENEN * 0.985;
    p.senast = [0, 1, 2][i]; p.flas = 0; p.by = 0; p.bp = 0; p.bw = 0; p.vy = 0; p.vp = 0; p.gy = 0; p.gp = 0; p.blick = null;
    p.gn = null; p.gnS = [0, 0]; p.sma = null; p.andD = 0; p.flasS = 0; p.brom = 1; p.vart = null; p.lag = null; p.lagT = 0; p.hander = 'fria'; p.sl = 0; p.slM = 0; p.sb = 0; p.sbM = 0; p.tramp = null; p.trampT = 0; p.vandT = 0; p.snedT = null; p.laddat = null;
    return p;
  }
  const folk = [];
  for (const i of [0, 1, 2]) { folk.push(v.grovt(0.6, () => figur(i))); byggs.push(...L.bygg(kam, folk[i].g.fig)); if (o.andas) await o.andas(); }
  const [DL, DT, DJ] = folk;

  // ---------- ställningarna ----------

  let t = 0;
  let dt = 0;
  // (nytt vid varje besök; samma varje gång när bilden ska stå still)
  let fro = o.calm || o.frys != null ? 7919 : 1 + Math.floor(Math.random() * 2147483645);
  let ljud = null; let brus = null; // (redan här: rummet spolas fram innan det visas, och då kan någon slå på säcken)
  const slump = (a = 0, b = 1) => { fro = (fro * 16807) % 2147483647; return a + (b - a) * (fro / 2147483647); };
  const B = MATT.bank;
  const TR = { ...MATT.tredje, vem: null };
  const lokalt = (S, x, z) => [S.x + x * Math.cos(S.vr) + z * Math.sin(S.vr), S.z - x * Math.sin(S.vr) + z * Math.cos(S.vr)];
  // golvets höjd: pallen, plattformen och mattan
  function golv(x, z) {
    const dx = x - B.x; const dz = z - B.z; const bx = dx * Math.cos(B.vr) - dz * Math.sin(B.vr); const bz = dx * Math.sin(B.vr) + dz * Math.cos(B.vr);
    if (Math.abs(bx) < 62 && Math.abs(bz - B.pass) < 28) return B.pall;
    const p = MATT.platt; if (p && Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2) return p.h;
    const m = MATT.matta; if (Math.abs(x - m.x) < m.w / 2 && z < m.z + m.d * 0.22 && z > m.z - m.d * 0.78) return 4;
    return 0;
  }
  // det man kan snubbla på
  const LADOR = [(([x, z]) => ({ x, z, vr: B.vr, b: 62, d: 28, h: B.pall }))(lokalt(B, 0, B.pass)), ...(MATT.platt ? [{ x: MATT.platt.x, z: MATT.platt.z, vr: 0, b: MATT.platt.w / 2, d: MATT.platt.d / 2, h: MATT.platt.h }] : []), { x: MATT.matta.x, z: MATT.matta.z - MATT.matta.d * 0.28, vr: 0, b: MATT.matta.w / 2, d: MATT.matta.d / 2, h: 4 }, { x: MATT.lagstang.x, z: MATT.lagstang.z, vr: 0, b: MATT.lagstang.halv, d: 3, stang: true, get h() { return L.lagstang.rad + 4; } }]; const KANTER = LADOR.filter((x) => x.stang || x.h > 8);
  // en punkt i bänkens axlar → rummets
  const rumB = (x, y, z) => { const [a, b] = lokalt(B, x, z); return [a, y, b]; };
  const E = (x, y, z, ord = 'XYZ') => Qn().setFromEuler(new THREE.Euler(x, y, z, ord));
  function handQ(y, z) {
    const Y = y.clone().normalize(); const Z = z.clone().addScaledVector(Y, -z.dot(Y)).normalize();
    return Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(Y, Z), Y, Z));
  }
  const NOLL = V(0, 0, 0);
  const GOLV_Y = 36; // stångens höjd när skivorna står i golvet
  // En ställning i platsens axlar (S: x, z, vr och golvets y) → rummets.
  //   hoft [y, z], hx, lut (framåt), vrid, sida; rygg: hur mycket höften följer bålen (1: ligger); huvud [ner, åt sidan, lutat]
  //   fot [[x, z, vinkel, lyft, tå]], kna: åt vilket håll; armar [{ p, y, z, pole, hand }] (grepp: z tas mot axeln)
  //   hv, hl: höften vriden och sänkt mot bålen (gången, tyngden på ett ben); ax: axlarna upp
  function varld(p, S, F) {
    const Y = E(0, S.vr, 0);
    const G = S.y || 0;
    const w = (a) => a.clone().applyQuaternion(Y).add(V(S.x, G, S.z));
    const d = (a) => a.clone().applyQuaternion(Y);
    const ql = E(p.lut || 0, p.vrid || 0, p.sida || 0);
    const ry = p.rygg == null ? 0.35 : p.rygg;
    const h = V(p.hx || 0, p.hoft[0], p.hoft[1]);
    return {
      h: w(h), q: Y.clone().multiply(ql), qb: Y.clone().multiply(E((p.lut || 0) * ry, (p.vrid || 0) + (p.hv || 0), (p.sida || 0) * ry + (p.hl || 0))), bx: [p.hv || 0, p.hl || 0, p.ax || 0], hu: E(...(p.huvud || [0, 0, 0]), 'YXZ'),
      f: p.fot.map((f) => ({ p: w(V(f[0], 13 + (f[3] || 0), f[1])), q: Y.clone().multiply(E(f[4] || 0, f[2] || 0, 0, 'YXZ')) })),
      kn: (p.kna || [V(-0.45, 0.1, 1), V(0.45, 0.1, 1)]).map(d),
      a: p.armar.map((a, i) => {
        let z = a.z;
        if (!z) z = V((i ? 1 : -1) * F.w * 0.88, F.torso - 10, 0).applyQuaternion(ql).add(h).sub(a.p);
        const hand = a.hand || 'grepp';
        return { p: w(a.p), q: Y.clone().multiply(handQ(a.y, z)), pole: d(a.pole).normalize(), t: hand, l: a.l || F.al, led: hand === 'grepp' ? V(0, -F.arm * 0.3, 3.2 + F.arm * 1.2) : NOLL };
      }),
    };
  }
  // en punkt i bålens axlar → platsens
  const ur = (p, x, y, z) => V(x, y, z).applyQuaternion(E(p.lut || 0, p.vrid || 0, p.sida || 0)).add(V(p.hx || 0, p.hoft[0] + 3, p.hoft[1]));

  const kopia = (P) => ({ h: P.h.clone(), q: P.q.clone(), qb: P.qb.clone(), bx: [...P.bx], hu: P.hu.clone(), f: P.f.map((f) => ({ p: f.p.clone(), q: f.q.clone() })), kn: P.kn.map((x) => x.clone()), a: P.a.map((a) => ({ p: a.p.clone(), q: a.q.clone(), pole: a.pole.clone(), t: a.t, l: a.l, led: a.led })) });
  // Från ställning A till M (u 0–1). Huvudet är framme först, sedan höften och bålen, och armarna sist, den ena strax före
  // den andra och i en båge ut från kroppen. Fötterna flyttas en i taget (j0 först), med tyngden på den andra så länge.
  function mix(A, M, u, j0 = 0, a0 = 0) {
    const P = kopia(A); const f = (a, b) => mj((u - a) / (b - a));
    const h = f(0, 0.95); const b = f(0.03, 1);
    P.h.lerp(M.h, h); P.q.slerp(M.q, b); P.qb.slerp(M.qb, h); P.hu.slerp(M.hu, f(0, 0.74));
    P.bx = P.bx.map((x, i) => lerp(x, M.bx[i], b));
    const lang = A.f.map((x, j) => x.p.distanceTo(M.f[j].p));
    P.f.forEach((x, j) => {
      const w = lang[j] < 2 ? h : mj(j === j0 ? u / 0.54 : (u - 0.42) / 0.56);
      x.p.lerp(M.f[j].p, w); x.q.slerp(M.f[j].q, w);
      if (lang[j] >= 2) {
        const s = Math.sin(Math.PI * w); x.p.y += Math.min(12, lang[j] * 0.28) * s; x.q.multiply(E(0.3 * Math.sin(Math.PI * Math.min(1, w * 1.5)) * kl(lang[j] / 24), 0, 0));
        const o1 = P.f[1 - j].p; const dx = o1.x - x.p.x; const dz = o1.z - x.p.z; const l = Math.hypot(dx, dz) || 1; const k = 3 * s * mjuk((lang[j] - 2) / 9); P.h.x += (dx / l) * k; P.h.z += (dz / l) * k;
      }
      P.kn[j].lerp(M.kn[j], h);
    });
    const s = [f(0.04, 0.93), f(0.11, 1)]; armarna(A, M, P, s[a0], s[1 - a0]);
    return P;
  }
  // Händerna från A till M när bålen är i P: de följer med bålen, utom när de håller i samma sak hela tiden. Det är
  // handleden som flyttas, så att handen inte hoppar när den griper om något.
  function armarna(A, M, P, s0, s1) {
    const qA = A.q.clone().invert(); const qM = M.q.clone().invert();
    P.a = A.a.map((a, i) => {
      const m = M.a[i]; const s = i ? s1 : s0;
      const w0 = a.led.clone().applyQuaternion(a.q).add(a.p); const w1 = m.led.clone().applyQuaternion(m.q).add(m.p);
      const q = a.q.clone().slerp(m.q, s); const pole = a.pole.clone().lerp(m.pole, s).normalize();
      // (gradvis mellan de två: den som går kan passera det handen höll i)
      const c = mjuk((w0.distanceTo(w1) - 3) / 10); let w = w0.clone().lerp(w1, s);
      if (c > 0) {
        const still = w;
        const l0 = w0.sub(A.h).applyQuaternion(qA); const l1 = w1.sub(M.h).applyQuaternion(qM); const bage = Math.min(11, l0.distanceTo(l1) * 0.16) * Math.sin(Math.PI * s);
        w = l0.lerp(l1, s); const ut = Math.hypot(w.x, w.z) || 1; w.x += (w.x / ut) * bage; w.z += (w.z / ut) * bage; w.applyQuaternion(P.q).add(P.h).lerp(still, 1 - c);
      }
      const t1 = a.t === m.t ? a.t : a.t === 'grepp' ? (s < 0.14 ? a.t : m.t) : s < 0.86 ? a.t : m.t; const led = t1 === a.t ? a.led : m.led;
      return { p: w.sub(led.clone().applyQuaternion(q)), q, pole, t: t1, l: lerp(a.l, m.l, s), led };
    });
  }

  const sp = (i) => (i ? 1 : -1);
  // En arm som hänger: th framåt från lodrätt, fi böjd i armbågen, ut från kroppen (ut, och underarmen ned).
  function hangande(p, F, i, th, fi, ut, ned) {
    if (ut == null) { ut = p.ut == null ? 0.17 : p.ut; ned = p.ned; } if (ned == null) ned = ut * 0.1;
    const S = ur(p, sp(i) * F.w * 0.88, F.torso - 10 + (p.ax || 0), 0); const Y = E(0, p.vrid || 0, 0);
    const r1 = (v, u) => V(sp(i) * Math.sin(u), -Math.cos(u) * Math.cos(v), Math.cos(u) * Math.sin(v)).applyQuaternion(Y);
    const K = S.clone().addScaledVector(r1(th, ut), F.a * F.al); const W = K.clone().addScaledVector(r1(th + fi, ned), F.b * F.al);
    return { hand: 'vila', p: W, y: r1(th + fi * 0.8, ut * -0.2), z: V(sp(i), 0, -0.2 + (p.hand || 0)).applyQuaternion(Y), pole: K.sub(S.clone().add(W).multiplyScalar(0.5)) };
  }
  const HANG = (p, F) => [0, 1].map((i) => (p.sv ? hangande(p, F, i, p.sv[i].a, p.sv[i].b) : hangande(p, F, i, 0.05, 0.2)));
  // Armen är en pendel: den svänger ut när kroppen stannar, i stället för att stanna med den.
  function svang(o1, i, a, b, w = 10, z = 0.5) {
    const s = o1.sv[i]; if (t - o1.svT > 0.4) { s.a = a; s.b = b; s.va = s.vb = 0; }
    for (let k = 0; k < 3; k++) { const h = Math.min(dt, 0.1) / 3; s.va += ((a - s.a) * w * w - 2 * z * w * s.va) * h; s.a += s.va * h; s.vb += ((b - s.b) * w * w - 2 * z * w * s.vb) * h; s.b += s.vb * h; }
    if (s.b < 0.1) { s.b = 0.1; s.vb = Math.max(0, s.vb); }
    if (i) o1.svT = t;
  }
  const HOFT = (p, F) => [0, 1].map((i) => hoften(p, F, i));
  const hoften = (p, F, i) => ({ hand: 'vila', p: ur(p, sp(i) * F.w * 1.03, 10 + 2 * i, F.depth * (0.62 - 0.12 * i)), y: V(-sp(i) * 0.75, -0.4, 0.3), z: V(sp(i) * 0.4, 0.3, 0.8), pole: V(sp(i), 0, -0.5 - 0.2 * i) });
  // den ena handen på höften (en, vald när hen ställer sig så) och den andra armen hänger
  const EN = (p, F) => { const a = HANG(p, F); const i = p.en; a[i] = hoften(p, F, i); return a; };
  // armarna i kors (de är korta och magen är bred: händerna når en bit förbi mitten, med armbågarna framför sidorna)
  const KORS = (p, F) => { p.lut -= 0.03; return [0, 1].map((i) => ({ hand: 'vila', l: Math.max(F.al, 0.9), p: ur(p, -sp(i) * F.w * 0.12, F.torso * (i ? 0.58 : 0.5), F.depth + (i ? 18 : 5)), y: V(-sp(i), i ? 0.12 : 0.3, i ? -0.25 : -0.1), z: V(0, 0.2, 1), pole: V(sp(i) * 0.9, -0.4, 0.9) })); };
  // gnuggar händerna mot varandra framför magen (krita)
  const GNUGG = (p, F, u) => { const g = Math.sin(u * 15) * Math.min(1, u * 2); p.lut += 0.05; p.huvud[0] += 0.16; return [0, 1].map((i) => ({ hand: 'vila', p: ur(p, sp(i) * 5.5, F.torso * 0.36 + sp(i) * 3.2 * g, F.depth + 21 - sp(i) * 1.5 * g), y: V(-sp(i) * 0.2, 0.5, 0.85), z: V(sp(i), 0.08, 0), pole: V(sp(i), -0.7, -0.35) })); };
  // skakar loss armarna
  const SKAK = (p, F, u) => { const s = mjuk(u * 3) * (1 - mjuk((u - 0.8) * 2.5)); p.ax += 1.2 * s * Math.sin(u * 13); return [0, 1].map((i) => hangande(p, F, i, 0.05 + 0.1 * s * Math.sin(u * 25 + i * 1.9), 0.28 + 0.13 * s * Math.sin(u * 25 + 1.2 + i * 1.9), 0.2 + 0.05 * s)); };
  // rullar axlarna och lägger huvudet åt sidan
  const AXLAR = (p, F, u) => { const s = Math.sin(Math.PI * kl(u / 3)); p.ax += 5 * s * Math.max(0, Math.sin(u * 3.9)); p.lut -= 0.05 * s * Math.cos(u * 3.9); p.huvud[2] += 0.24 * s * Math.sin(u * 2.1); return HANG(p, F); };
  // en hand på höften och en näve som peppar (u 0–1)
  const PEPP = (p, F, u) => { p.lut += 0.05 + 0.07 * u; p.hoft[0] -= 2.2 * u; p.vrid = (p.vrid || 0) + 0.1 * u; const a = HOFT(p, F); a[0] = { p: ur(p, -F.w * 0.82, F.torso * 0.62 + 16 * u, F.depth + 24 + 6 * u), y: V(1, 0.2, 0), pole: V(-0.8, -1, 0) }; return a; };
  // händerna ihop och isär (u 1 = isär)
  const APPLAD = (p, F, u) => [0, 1].map((i) => ({ hand: 'vila', p: ur(p, sp(i) * (4 + 15 * u) - 2, F.torso * 0.5 + (i ? 3 : -2) * u, F.depth + 30 - 3 * u), y: V(-sp(i) * 0.12, 0.75, 0.65), z: V(sp(i), 0.1 * sp(i), 0), pole: V(sp(i), -0.7, -0.1) }));

  // Andningen, −1 till 1: fortare när det har varit tungt. (Varvet räknas fram bild för bild: räknat ur klockan hade det
  // rusat varje gång takten ändrades, mer ju längre man har varit här.)
  const andas = (o1) => 2 * andetag(o1.and) - 1;
  // till ett ställe i andetaget (inför ett lyft): fort dit, men utan att bröstet hoppar
  const andasTill = (o1, u) => { o1.andD = (((u - o1.and) % 1) + 1) % 1; };
  // Tyngden: på det ena benet eller det andra, med ett byte då och då. tv −1 till 1.
  function tyngd(o1) {
    if (t > o1.tvT) { o1.tvM = -Math.sign(o1.tvM || 1) * slump(0.6, 1); o1.tvT = t + slump(...o1.satt.byter); o1.trampT = slump() < 0.7 ? t + slump(0.45, 0.8) : 0; }
    const h = Math.min(dt, 0.05); o1.tvv += ((o1.tvM - o1.tv) * 13 - o1.tvv * 6.6) * h; o1.tv += o1.tvv * h;
    return o1.tv;
  }
  // Fötterna när hen står: när tyngden har gått över på det ena benet flyttas den andra foten ibland efter, ett litet steg.
  function trampar(o1) {
    const F = o1.F;
    if (o1.trampT && t > o1.trampT && !o1.tramp) {
      o1.trampT = 0; const j = o1.tv > 0 ? 0 : 1; const fr = o1.fs[j]; const T = o1.satt; const till = [sp(j) * F.w * (T.brett + slump(-0.07, 0.07)), slump(-5, 1 + T.fram[1]), sp(j) * slump(T.tar * 0.6, 0.2 + T.tar)];
      const lang = Math.hypot(till[0] - fr[0], till[1] - fr[1]); if (Math.abs(o1.tv) > 0.35 && lang + 12 * Math.abs(till[2] - fr[2]) > 4) o1.tramp = { j, fr, till, u: 0, tid: 0.36 + 0.012 * lang, hog: 1.6 + 0.16 * lang };
    }
    const S = o1.tramp; if (!S) return o1.fs;
    S.u = Math.min(1, S.u + dt / S.tid); const w = mj(S.u); const h = Math.sin(Math.PI * S.u) ** 1.2;
    const ut = o1.fs.map((x, j) => (j === S.j ? [lerp(S.fr[0], S.till[0], w), lerp(S.fr[1], S.till[1], w), lerp(S.fr[2], S.till[2], w), S.hog * h, 0.24 * h * (1 - 0.8 * S.u)] : x));
    if (S.u >= 1) { o1.fs = o1.fs.map((x, j) => (j === S.j ? S.till : x)); o1.tramp = null; }
    return ut;
  }
  // Står: tyngden på ett ben, höften sänkt på den andra sidan och axlarna emot, och bålen följer halvvägs med dit man
  // tittar.
  function staende(o1) {
    const F = o1.F; const a = andas(o1); const w = gung(t * 0.61 + o1.fas * 2); const v = tyngd(o1); const f = o1.flas; const k = F.w / 50;
    const by = 0.24 * o1.by * o1.bw; const T = sliten(o1.satt, Math.max(o1.slut, o1.motv, 0.8 * f));
    // (upp på tå och ner igen ett par gånger, ibland)
    const tv = T.vipp * (1 - f) * mjuk((gung(t * 0.37 + o1.fas) - 0.3) / 0.25) * (0.5 - 0.5 * Math.cos(t * 5.4)); const [tz, ty] = rull(tv);
    const p = {
      en: o1.en || 0, hoft: [o1.hoft - 0.9 - 1.1 * f + ty, -1 - 2 * f + 0.6 * Math.max(0, T.fore) * (1 - f) + 0.7 * tz], hx: T.hang * k * v + 0.6 * w, lut: 0.025 + T.rak + 0.008 * a + 0.006 * gung(t * 0.9 + o1.fas) + f * (0.13 + 0.02 * a), vrid: by, sida: -0.0085 * T.hang * v, hv: -0.6 * by, hl: 0.0165 * T.hang * v,
      ax: T.axel + 0.8 * a * (1 + 1.6 * f), huvud: [0.02 - 0.012 * a + 0.05 * f, 0, 0.036 * v + o1.luta], fot: trampar(o1).map((x) => (tv > 0.001 ? [x[0], x[1] + tz, x[2], (x[3] || 0) + ty, (x[4] || 0) + tv] : x)), kna: [V(-0.4, 0.1, 1), V(0.4, 0.1, 1)], ut: T.ut, ned: T.ned, hand: T.hand,
    };
    for (const i of [0, 1]) svang(o1, i, 0.04 + 0.03 * gung(t * 0.7 + i * 2.6 + o1.fas) + 0.1 * f + 0.5 * T.bak, 0.1 + 0.55 * T.bas + 0.04 * gung(t * 0.53 + i * 1.7 + o1.fas) + (sp(i) * v > 0 ? 0 : 0.07));
    p.sv = o1.sv;
    return TU.trott(o1, p);
  }
  // (vad hen gör, för småsakerna: 'star', 'gar' eller 'sitter', och var händerna är. Allt annat är upptaget.)
  const HANDER = new Map([[HANG, 'fria'], [HOFT, 'sidan'], [EN, 'sidan'], [KORS, 'kors']]);
  function fria(o1, vad, arm = HANG) { const h = HANDER.get(arm); o1.armN = arm; o1.lag = h && !o1.handskar ? vad : null; if (h) o1.hander = h; }
  // Var och en av fötterna står på det som finns under just den (den ena kan stå på mattans kant), och höften följer den lägsta.
  function paGolvet(o1, P) {
    const m = o1.mark = o1.mark || { t: -9, f: [0, 0] }; const nytt = t - m.t > 0.2; const e = nytt ? 1 : 1 - Math.exp(-(t - m.t) * 18); m.t = t;
    P.f.forEach((f, j) => { m.f[j] += (IS.under(f.p.x, f.p.z, vrid(f.q), golv) - m.f[j]) * e; f.p.y += m.f[j]; });
    const h = Math.min(...m.f); P.h.y += h; for (const a of P.a) a.p.y += h;
  }
  const FRAMAT = V(0, 0, 0); const vrid = (q) => { FRAMAT.set(0, 0, 1).applyQuaternion(q); return Math.atan2(FRAMAT.x, FRAMAT.z); };
  // arm: HANG, HOFT … S: var (annars där hen är)
  function star(o1, arm = HANG, u = 0, S = o1, p = staende(o1)) {
    fria(o1, 'star', arm);
    p.armar = arm(p, o1.F, u);
    const P = varld(p, { x: S.x, z: S.z, vr: S.vr }, o1.F); paGolvet(o1, P);
    // (nyss framme: från det sista steget och in i hur hen står, annars rycker det till när tyngden läggs på ena benet)
    const g = o1.framme; return g && t - g.t < 0.7 ? mix(g.P, P, (t - g.t) / 0.7) : P;
  }
  // Händerna på knäna och ut med luften: efter det som var tungt.
  function hamtar(o1) {
    const F = o1.F; const a = andas(o1); const T = F.torso - 10; const L = F.legs * BENEN; const [bred, nick, djup, los] = o1.satt.pust; const hogre = Math.max(0, -djup); const hy = 13 + L * 0.9; const ky = 13 + L * 0.5 + hogre;
    const lut = Math.acos(kl((ky + o1.len * F.al * 0.96 - Math.max(0, djup) - hy - 3) / T, 0.36, 0.9)) - 0.025 * a;
    const p = { hoft: [hy, -15], hx: 1.5 * gung(t * 0.8 + o1.fas), lut, huvud: [-lut * 0.42 + nick - 0.05 * a, 0, 0.04 * gung(t * 0.6)], ax: 1.6 * a, fot: [[-F.w * bred, -2, -0.3], [F.w * bred, 2, 0.3]], kna: [V(-0.4, 0, 1), V(0.4, 0, 1)] };
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * F.w * (0.5 + 0.7 * (bred - 0.46)), ky + 9, 13 - 0.5 * hogre), y: V(-sp(i) * 0.25, -0.45, 0.9), z: V(sp(i) * 0.2, 1, 0.5), pole: V(sp(i), 0.1, -0.3) }));
    // (den som har för långa armar för att orka låter den ena hänga)
    if (los) p.armar[1] = hangande(p, F, 1, 0.1 + 0.05 * gung(t * 1.3), 0.22, 0.08, 0);
    return varld(p, { x: o1.x, z: o1.z, vr: o1.vr, y: golv(o1.x, o1.z) }, F);
  }
  // Böjer sig ner med raka armar till höjden y och djupet z i platsens axlar (u: hur långt upp, 0–1); höften hamnar där
  // händerna når. Benen trycker först, med ryggen i samma vinkel, och sedan går höften fram.
  const HOFTN = { dl: 0.71, dt: 0.8, dj: 0.62 };
  function boj(o1, y, z, u, g, bak = 0, y0 = GOLV_Y) {
    const F = o1.F; const T = F.torso - 10;
    const ner = Math.sqrt(Math.max(1, o1.lenM ** 2 - (g - F.w * 0.88) ** 2 - (bak * mjuk((u - 0.3) * 1.6)) ** 2));
    // (nere: höften en bit under där den är när hen står, lägre ju längre ben, och ryggen framåt så mycket som det blir över)
    const lut0 = Math.acos(kl((Math.min(y, y0) + ner - 3 - o1.hoft * HOFTN[o1.k]) / T, Math.cos(1.12), Math.cos(0.5)));
    const lut = Math.max(-0.05, Math.min(lerp(lut0, -0.03, mjuk((u - 0.22) / 0.78)), Math.acos(kl((y + ner - 3 - o1.hoft) / T, -1, 1))));
    const hy = Math.min(o1.hoft, y + ner - 3 - Math.cos(lut) * T);
    // (höften bromsar in fram mot stången, den stannar inte tvärt)
    const za = -bak; const zb = z - 3 - Math.sin(lut) * T;
    return { hoft: [hy, (za + zb - Math.hypot(za - zb, 5)) / 2], lut, huvud: [-lut * 0.78 - 0.04 * u, 0, 0], kna: [V(-0.5, 0, 1), V(0.5, 0, 1)] };
  }
  // Knäna hålls bakom stången (z under -bak): så långt fram som det går, och resten av vägen ut åt sidorna.
  function knabak(o1, p, bak) {
    const F = o1.F; const [hy, hz] = p.hoft;
    p.kna = p.fot.map((f, i) => {
      const dx = f[0] - sp(i) * F.w * 0.4; const dy = 13 - hy; const dz = f[1] - hz; const d = Math.min(o1.th + o1.sh - 0.2, Math.hypot(dx, dy, dz));
      const a = (o1.th ** 2 - o1.sh ** 2 + d * d) / (2 * d); const e = Math.sqrt(Math.max(0.01, o1.th ** 2 - a * a)); const fr = kl((-bak - lerp(hz, f[1], a / d)) / e, -0.4, 0.95);
      return V(sp(i) * Math.sqrt(1 - fr * fr), 0, fr);
    });
  }
  // så långt bakom stången som låren behöver
  const BAK = (o1) => o1.F.leg * o1.kla.tjock + 3.4;
  const BORTA = -44; // och där man står när man inte lyfter
  // Marklyft: u 0 = stången på golvet, 1 = uppe. Stången går rakt upp i z = 0. S: var, och hojd(x): stångens höjd x cm åt
  // sidan, när det inte är hen själv som bestämmer den (rum-gym-ihop.js).
  function lyftHojd(o1, u) { const F = o1.F; const topp = o1.hoft + 3 + F.torso - 10 - o1.lenM + 2; return lerp(GOLV_Y, Math.max(GOLV_Y + 20, topp), u); }
  function marklyft(o1, u, skak = 0, S = TR, hojd = null) {
    const F = o1.F; const ryck = o1.axl || 0; const y = hojd ? hojd(0) : lyftHojd(o1, u) + skak; const g = F.w * 1.04;
    const p = boj(o1, y, -4, u, g, BAK(o1), hojd ? 44 : GOLV_Y); const a = andas(o1);
    p.hx = 0.7 * gung(t * 1.1 + o1.fas); p.sida = 0.012 * skak; p.ax = 1.2 * a + 2 * mjuk((u - 0.8) * 5) + ryck; p.huvud[0] += 0.02 * a; p.huvud[2] = 0.03 * gung(t * 0.8 + o1.fas);
    // (tar sats: höften upp och ner innan stången lättar)
    const la = (o1.sats || 0) * (1 - mjuk(u * 6)); if (la) { p.hoft[0] += 7 * la; p.hoft[1] -= 2 * la; p.lut += 0.11 * la; p.huvud[0] -= 0.14 * la; }
    p.fot = [[-F.w * 0.5, -21, -0.5], [F.w * 0.5, -21, 0.5]]; knabak(o1, p, BAK(o1));
    p.armar = [0, 1].map((i) => ({ l: o1.alM, p: V(sp(i) * g, hojd ? hojd(sp(i) * g) : y + ryck, 0), y: V(1, 0, 0), pole: V(sp(i), 0, -0.5) }));
    return varld(p, { x: S.x, z: S.z, vr: S.vr, y: golv(S.x, S.z) }, F);
  }
  // Bänken: sitter på fotändan, ligger, och händerna på stången. St: stången i bänkens axlar.
  const St = { y: B.krok.y, z: B.krok.z, snett: 0 };
  const GREPP = 62; const PGREPP = 37; const AXEL = -30;
  // hur långt fram den som passar kan luta sig innan huvudet tar i den som ligger, och om hen går upp på tå när hen gör
  // det (den långa behöver inte)
  const LUTAR = { dl: [0.6, 1], dt: [0.54, 1], dj: [0.84, 0] };
  // där passaren håller stången, intill bröstet, medan den andra lägger sig eller sätter sig upp: huvudet får inte plats under den
  const UNDAN = { y: 175, z: B.pass + 38 };
  const UNDER = 1.2; // hur långt handen vänds när den håller underifrån (hälften när stången är nere, annars räcker inte armen)
  // (huvudet på bänken, en bit upp: ansiktet ska synas mellan armarna)
  const NICK = 0.46;
  const ligg = (F) => B.y + F.depth * 0.84;
  function sitter(o1) {
    const F = o1.F; const a = andas(o1); const w = gung(t * 0.5 + o1.fas); const by = 0.2 * o1.by * o1.bw; const n = mjuk(o1.sl); if (n < 0.02) fria(o1, 'sitter');
    // (var och en sitter på sitt sätt, så länge hen orkar. Foten som vickar: på tå, och hälen upp och ner)
    const Z = o1.satt.sitt; const e = (1 - n) * (1 - 0.7 * Math.max(o1.slut, 0.7 * o1.flas)); const isar = lerp(12, Z.isar, 0.35 + 0.65 * e); const ut = 0.45 * (isar - 12) + Z.ut * e; 
    // (bakåtlutad på händerna medan hen väntar, tills passaren är framme. sb: så långt har hen kommit. Händerna går runt kroppen: först ut, sedan bakåt och sist in)
    const bk = Bk.fas === 'klar' || (Bk.fas === 'pa vag' && !(Bk.passar && !Bk.passar.vart)); o1.sbM = Z.bak && bk && !o1.sma && !o1.slM && n < 0.05 && o1.flas < 0.3 && o1.slut < 0.3 && gung(t * 0.23 + o1.fas) > -0.4 ? 1 : 0; const b = mj((o1.sb - 0.15) / 0.7); const runt = mj(o1.sb / 0.4) * mj((1 - o1.sb) / 0.4);
    const vi = Z.vick * e * mjuk((gung(t * 0.43 + o1.fas) + 0.15) / 0.3); const vv = vi * (0.3 + 0.055 * Math.sin(t * 15)); const [vz, vy] = rull(vv);
    const p = { hoft: [B.y + 12, B.fram - 14], hx: 1.4 * w, lut: lerp(0.12 + Z.lut * e, -0.3, b) + 0.02 * a + lerp(o1.flas * (0.26 + 0.05 * a), 0.52 + 0.035 * a, n), vrid: by, sida: 0.025 * w, ax: a * (0.8 + 1.4 * o1.flas), huvud: [lerp(0.05 + Z.huvud * e, 0.26, b) - 0.03 * a - 0.12 * o1.flas, 0, -0.03 * w], fot: [[-F.w * 0.4 - isar, B.fram + 24 + Z.fram * (0.5 + 0.5 * e), -lerp(0.3, Z.tar, e)], [F.w * 0.4 + isar, B.fram + 24 + (Z.fram > 0 ? 0.62 : 1) * Z.fram * (0.5 + 0.5 * e) + vz, lerp(0.3, Z.tar, e), vy, vv]], kna: [V(-0.5 - 0.02 * (isar - 12), 0.6, 1), V(0.5 + 0.02 * (isar - 12), 0.6, 1)] };
    // (händerna på låren, eller n: armbågarna på knäna och händerna hängande mellan dem)
    const A = Z.arm * e;
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * lerp(lerp(lerp(F.w * 0.4 + 6 + ut, 19, b), 10, n), F.w + 11, runt), B.y + lerp(lerp(34, 9, b), 25 + 2 * i, n) + 10 * runt, B.fram + lerp(lerp(12 + Z.hand * e, -56, b), 33, n)), y: V(-sp(i) * lerp(lerp(0.3 + 0.8 * A, -0.35, b), 0.35, n), lerp(-0.35, -0.9, n) * (1 - b), lerp(lerp(1, -0.9, b), 0.55, n)), z: V(sp(i) * (0.6 * n + 0.5 * runt), lerp(1, 0.35, n), lerp(0.3 * (1 - b), 0.8, n)), pole: V(sp(i), lerp(0.3 * A, -0.6, n), lerp(-0.4 + 0.5 * A, -1.1, n)) }));
    return varld(p, { ...B, y: 0 }, F);
  }
  function ligger(o1, { stang = false, nick = NICK } = {}) {
    const F = o1.F; const a = andas(o1); const z = AXEL + F.torso - 10; const br = o1.bryg || 0; const [li, lz, lv, lt] = o1.satt.lig; const [lf, lu] = rull(lt);
    const p = { hoft: [ligg(F) - 3 + 0.8 * a + 5 * br, z], lut: -Math.PI / 2 + 0.04 - 0.05 * br, vrid: 0.5 * St.snett * (stang ? 1 : 0), rygg: 1, ax: (stang ? 0.4 : 1) * a, huvud: [nick - 0.03 * a - 0.1 * br, 0, 0.05 * br * Math.sin(t * 3.1)], fot: [0, 1].map((i) => [sp(i) * (F.w * 0.4 + li), z + lz + lf, sp(i) * lv, lu, lt]), kna: [V(-0.4 - 0.25 * br, 1, 0.5), V(0.4 + 0.25 * br, 1, 0.5)] };
    p.armar = [0, 1].map((i) => (stang
      ? { l: 1, p: V(sp(i) * GREPP, St.y + sp(i) * St.snett * GREPP, St.z), y: V(1, 0, 0), z: V(sp(i) * 0.25, -1, -0.1), pole: V(sp(i), -0.45, 0.3) }
      : { hand: 'vila', p: V(sp(i) * 19, ligg(F) + F.depth + 5, z - 26), y: V(-sp(i) * 0.95, 0.05, 0.3), z: V(0, 1, 0), pole: V(sp(i), 0.2, 0.2) }));
    return varld(p, { ...B, y: 0 }, F);
  }
  const topp = (o1) => { const F = o1.F; return ligg(F) + Math.sqrt(o1.len ** 2 - (GREPP - F.w * 0.88) ** 2 - 8 ** 2); };
  const botten = (o1) => ligg(o1.F) + o1.F.depth + 5;
  // Så håller den som passar i stången, ett sätt per set och aldrig samma två gånger i rad. Händerna släpper den aldrig.
  //   vand: handen över (0) eller under (1) stången, en per hand; om: vänder den ena och sedan den andra mitt i setet
  //   vana: gungar med, eller tittar bort en stund; hjalp: tar i jämnt, i tre ryck eller med raka armar bakåt
  const GREPPEN = [{ namn: 'over', vand: [0, 0] }, { namn: 'under', vand: [1, 1] }, { namn: 'blandat', vand: [0, 1] }, { namn: 'om', vand: [0, 0], om: true }];
  const VANOR = ['', 'gungar', 'tittar']; const HJALPEN = ['jamnt', 'rycker', 'bakat'];
  const forraH = {}; const annat = (k, xs) => { const v = xs.filter((x) => x !== forraH[k]); return (forraH[k] = v[Math.floor(slump(0, v.length - 0.001))]); };
  function valjHall() {
    const g = annat('grepp', GREPPEN); const vand = slump() < 0.5 ? [...g.vand] : [...g.vand].reverse();
    return { namn: g.namn, vand, r: [...vand], om: g.om ? 2 : 0, forst: slump() < 0.5 ? 0 : 1, vana: annat('vana', VANOR), hjalp: annat('hjalp', HJALPEN), gung: 0, varv: 0, bak: 0, bakR: 0, titt: 0 };
  }
  // En bild till: händerna som vänds (omT: när den första började), gungandet och hjälpen
  function hallVidare(o1) {
    const H = o1.hall; const lugnt = Bk.fas === 'pressar';
    if (H.om && lugnt && Bk.rep >= H.om) { H.om = 0; H.omT = t; }
    if (H.omT != null) { H.vand[H.forst] = 1; if (t - H.omT > 0.75) { H.vand[1 - H.forst] = 1; H.omT = null; } }
    H.r = H.r.map((x, i) => x + kl(H.vand[i] - x, -dt / 0.6, dt / 0.6));
    H.gung += ((H.vana === 'gungar' && lugnt ? 1 : 0) - H.gung) * (1 - Math.exp(-dt * 2.5)); H.varv += dt * 3.5;
    H.bakR += kl((H.hjalp === 'bakat' && Bk.fas === 'fast' && Bk.hjalp > 0.2 ? 1 : 0) - H.bakR, -dt / 1.1, dt / 0.8); H.bak = mjuk(H.bakR);
    if (H.vana === 'tittar') {
      if (!H.titt && lugnt && Bk.rep >= 1) { H.titt = t; H.mot = andra(o1).find((x) => x !== Bk.pressar); H.lang = slump(1.5, 2.3); }
      o1.blick = H.titt && lugnt && t - H.titt < H.lang ? (H.mot && SK.nu !== H.mot ? huvudet(H.mot) : MOT_EN) : null;
    }
    const b = FU.bort(o1); if (b) { o1.blick = b; H.bort = true; } else if (H.bort) { H.bort = false; o1.blick = null; }
  }
  // Passar: står på pallen bakom huvudet, böjer sig precis så långt som händerna behöver, och håller i stången hela
  // vägen, ner och upp: lätt när den andra orkar själv, på riktigt när det tar stopp (Bk.hjalp).
  function passar(o1) {
    const F = o1.F; const a = andas(o1); const T = F.torso - 10; const wx = 2.4 * gung(t * 0.67 + o1.fas);
    const mal = V(0, St.y, St.z); const H = o1.hall; const djupt = mjuk(kl((B.krok.y - St.y) / 45)); const vand = H.r.map((x) => mjuk(x) * (1 - 0.5 * djupt)); const ryck = Bk.ryck || 0; const gu = H.gung * (1 - 0.6 * djupt) * Math.sin(H.varv);
    // höften när hen lutar sig l framåt: ju längre fram, desto mer på tå (s)
    // (bk: stången är undantagen, och hen lutar sig bakåt så att den som lägger sig eller sätter sig upp får plats)
    const bk = mjuk(kl((St.y - B.krok.y) / (UNDAN.y - B.krok.y))); const [LM, TA] = LUTAR[o1.k];
    const ta = (l) => TA * mjuk((l - 0.2) / (LM - 0.2));
    const hoft = (l) => { const b = mjuk(l); const s = ta(l); return [o1.hoft - 2 - F.legs * 0.13 * b * (1 - s) + 9 * s, B.pass - 6 * b * (1 - s) + 13 * s - 8 * bk]; };
    // Den minsta lutningen som räcker till med armarna en aning sträckta, annars den som kommer närmast: aldrig så långt
    // fram att huvudet går in i ansiktet på den som ligger. Resten får armarna klara (visa).
    const n = (l) => { const [hy, hz] = hoft(l); return Math.hypot(B.pall + hy + 3 + Math.cos(l) * T - mal.y, hz + Math.sin(l) * T - mal.z, F.w * 0.88 - PGREPP) - (F.a + F.b) * (1.2 + 0.2 * H.bak) - (3 + F.arm * 1.2) * (1 - 0.25 * (vand[0] + vand[1])); };
    const l9 = 0.1 - 0.12 * bk; let l0 = l9; let l1 = l9; let min = n(l9);
    for (let l = l9 + 0.04; min > 0 && l <= LM + 1e-6; l += 0.04) { const d = n(l); if (d <= 0) { l0 = l - 0.04; l1 = l; min = 0; } else if (d < min) { min = d; l1 = l0 = l; } }
    for (let i = 0; i < 9 && l1 > l0; i++) { const m = (l0 + l1) / 2; if (n(m) > 0) l0 = m; else l1 = m; }
    o1.lutP = o1.lutP == null ? l1 : o1.lutP + (l1 - o1.lutP) * (1 - Math.exp(-dt * 11));
    const lut = o1.lutP; const v = 0.62 * ta(lut); const [ff, fu] = rull(v);
    const ned = kl((B.krok.y - St.y) / 60);
    const byter = Math.sin(Math.PI * H.r[1]) - Math.sin(Math.PI * H.r[0]); const [hy, hz] = hoft(lut);
    const p = { hoft: [hy + 2.5 * ryck, hz - 5 * H.bak], hx: 0.3 * wx + 7 * gu + 2 * byter, hl: 0.012 * wx + 0.05 * gu, sida: -0.006 * wx + 0.4 * St.snett - 0.045 * gu - 0.03 * byter, lut, ax: 0.7 * a + 3 * Bk.hjalp + 3.5 * ryck, huvud: [kl(0.4 - 1.15 * lut - 0.16 * ta(lut), -0.6, 0.26) + 0.02 * a + 0.12 * ned - 0.22 * bk - 0.24 * H.bak - 0.14 * ryck + 0.1 * Math.abs(byter), 0.22 * byter, 0.012 * wx + 0.06 * gu], fot: [[-F.w * 0.62, B.pass + 2 + ff, -0.3, fu, v], [F.w * 0.62, B.pass + 2 + ff, 0.3, fu, v]] };
    // (B.pall ligger i platsens y, så händerna räknas därifrån)
    // (handen vänds runt stången, bakom den: greppet släpper inte. z: från stången mot handryggen, annars rakt mot axeln)
    p.armar = [0, 1].map((i) => {
      const q = V(sp(i) * PGREPP, mal.y + sp(i) * St.snett * PGREPP - B.pall, mal.z);
      const ax = V(p.hx + sp(i) * F.w * 0.88, p.hoft[0] + 3 + Math.cos(lut) * T, p.hoft[1] + Math.sin(lut) * T).sub(q);
      // (vänds aldrig längre än att armen räcker till: ju mer underifrån, desto längre bort hamnar handleden)
      const z = (v) => ax.clone().applyAxisAngle(V(1, 0, 0), -v); const for1 = (v) => { const h = z(v); h.x = 0; return ax.distanceTo(h.setLength(3.2 + F.arm * 1.2)) > (F.a + F.b) * 1.44; };
      let v = UNDER * vand[i]; if (v && for1(v)) { let v0 = 0; for (let k = 0; k < 9; k++) { const m = (v0 + v) / 2; if (for1(m)) v = m; else v0 = m; } v = v0; }
      return { l: 1, p: q, y: V(1, 0, 0), z: z(v), pole: V(sp(i), -0.35 - 0.5 * vand[i], -0.2) };
    });
    return varld(p, { ...B, y: B.pall }, F);
  }

  // Mattan: på huk med händerna i golvet (armhävningen och resten av skulden: rum-gym-tungt.js)
  const MA = { x: MATT.matta.x, z: MATT.matta.z, vr: 0 };
  const STAR_Z = -52;
  function huk(o1, S = { ...MA, y: 4 }) {
    const F = o1.F; const p = { hoft: [13 + F.legs * 0.5, STAR_Z - 8], lut: 1.08, huvud: [-0.7, 0, 0], fot: [[-F.w * 0.42, STAR_Z, -0.2, 3, 0.35], [F.w * 0.42, STAR_Z, 0.2, 3, 0.35]] };
    p.armar = [0, 1].map((i) => ({ l: 1, hand: 'vila', p: V(sp(i) * F.w * o1.satt.tio[0], 6, 0), y: V(-sp(i) * 0.12, 0, 1), z: V(0, 1, 0), pole: V(sp(i), 0.2, -0.5) }));
    return varld(p, S, F);
  }

  // ---------- från ställningen till figuren ----------

  const TANJ = 1.33;
  const v1 = V(0, 0, 0); const q1 = Qn(); const IS = isar({ THREE }); const m1 = new THREE.Matrix4(); const hogerut = V(0, 0, 0); const inuti = V(0, 0, 0); const HANDM = V(0, 9, 0);
  const langst = (S, P, max) => { const d = v1.copy(P).sub(S); const l = d.length(); return l > max ? P.sub(d.multiplyScalar(1 - max / l)) : P; };
  // Benen i mönstrat tyg vrids inte runt sig själva när de svänger: framsidan pekar dit knät pekar, så att randen stannar på utsidan
  const bx = V(0, 0, 0); const by = V(0, 0, 0); const bz = V(0, 0, 0);
  function framat(x, fr, till, kna, fot) { by.copy(till).sub(fr).normalize(); bz.set(0, 0, 0.4).applyQuaternion(fot).add(kna); bz.addScaledVector(by, -bz.dot(by)); if (bz.lengthSq() < 0.01) return; bx.crossVectors(by, bz.normalize()); x.quaternion.setFromRotationMatrix(m1.makeBasis(bx, by, bz)); }
  function visa(o1) {
    const P = MU.over(o1, HEJ.over(o1)); const F = o1.F; const g = o1.g; // (o1.P, med uppvisningen över sig)
    TU.brostet(o1); PO.brostet(o1); PO.magen(o1); UT.brostet(o1, dt); SO.brostet(o1);
    g.torso.position.copy(P.h); g.torso.position.y += 3; g.torso.quaternion.copy(P.q);
    const sma = SM.kropp(o1); if (sma) g.torso.quaternion.multiply(sma.q);
    g.torso.children[0].rotation.set(0, 0.4 * P.bx[0], 0.55 * P.bx[1]); // (mindre än benen: annars sticker de ut genom tröjan)
    g.hg.quaternion.copy(P.hu).slerp(E(o1.bp + 0.05 * o1.flasS, o1.by, 0.07 * Math.sin(o1.by) + o1.luta, 'YXZ'), mjuk(o1.bw)).premultiply(E(o1.trog.x, o1.trog.y, o1.trog.z)); const rak = HEJ.rak(o1); if (rak) g.hg.quaternion.premultiply(rak);
    const nick = HEJ.huvud(o1); if (nick) g.hg.quaternion.multiply(nick); const boxn = SA.huvud(o1); if (boxn) g.hg.quaternion.multiply(boxn); if (sma) g.hg.quaternion.multiply(sma.h); if (Math.abs(o1.gnS[0]) + Math.abs(o1.gnS[1]) > 0.001) g.hg.quaternion.multiply(E(o1.gnS[0], 0, o1.gnS[1])); const gung1 = MU.huvud(o1); if (gung1) g.hg.quaternion.multiply(gung1); const fus = FU.huvud(o1, g.hg.quaternion); if (fus) g.hg.quaternion.multiply(fus);
    const mh = o1.ans.S.hu; if (mh[0] || mh[1]) g.hg.quaternion.multiply(E(mh[0], 0, mh[1] * o1.sida)); // (huvudet följer med minen)
    g.torso.updateMatrix(); const armarnas = o1.Pa = SM.armar(o1, P.a);
    // (benen isär, och armarna utanför bålen och huvudet: rum-gym-isar.js)
    const fotled = P.f.map((f) => f.p.clone()); hogerut.set(1, 0, 0).applyQuaternion(P.qb).setY(0); IS.borja(o1, g.torso.matrix, t); IS.fotterna(fotled, hogerut.lengthSq() > 0.2 ? hogerut.normalize() : null, P.f.map((f) => Math.max(0, f.p.y - 13 - golv(f.p.x, f.p.z))));
    g.hg.updateMatrix(); IS.huvud(m1.multiplyMatrices(g.torso.matrix, g.hg.matrix).multiply(g.hc.matrix));
    o1.ben.forEach((b, j) => {
      const H = V(b.s * F.w * 0.4, -4, 0).applyQuaternion(P.qb).add(P.h); H.y += 4;
      const A = fotled[j];
      // (räcker benet inte till sträcks det en aning, det syns inte: annars hade foten lyft från golvet)
      const lang0 = o1.th + o1.sh; if (H.distanceTo(A) > lang0 * 1.035) langst(H, A, lang0 * 1.035);
      const lang = IS.rakt(H.distanceTo(A) / lang0, 1, 0.02); const K = v.ik(H, A, o1.th * lang, o1.sh * lang, P.kn[j]);
      v.place(b.lar, H, K); v.place(b.vad, K, A); if (b.randig) { framat(b.lar, H, K, P.kn[j], P.f[j].q); framat(b.vad, K, A, P.kn[j], P.f[j].q); } PO.benet(o1, j, H, K, A);
      if (b.kort) {
        b.kort.position.copy(H); if (b.randig) b.kort.quaternion.copy(b.lar.quaternion); else b.kort.quaternion.setFromUnitVectors(UPP, K.clone().sub(H).normalize());
        const e = A.clone().sub(K).normalize(); b.str.position.copy(A).addScaledVector(e, -o1.kla.strumpa[0] / 2 - 1); b.str.quaternion.setFromUnitVectors(UPP, e);
      }
      b.fot.position.set(0, -5.5, 2).applyQuaternion(P.f[j].q).add(A); b.fot.quaternion.copy(P.f[j].q);
    });
    o1.arm.forEach((x, i) => {
      const a = armarnas[i]; const A = x.A; const hand = o1.handskar && a.t === 'vila' ? 'handske' : a.t; const H = x.H[hand];
      for (const [namn, h] of Object.entries(x.H)) h.visible = namn === hand;
      const S = A.S.clone(); S.y += P.bx[2] + (sma ? sma.ax : 0); S.applyMatrix4(g.torso.matrix);
      H.position.copy(a.p); H.quaternion.copy(a.q);
      if (hand !== 'grepp') { inuti.copy(HANDM).applyQuaternion(a.q).add(a.p); v1.copy(inuti); IS.handen(i, inuti, hand === 'handske' ? 8 : 5); H.position.add(inuti.sub(v1)); } else IS.haller(i);
      const W = H.userData.wrist.clone().applyQuaternion(a.q).add(H.position);
      // (räcker armen inte till sträcks den, upp till en tredjedel: det syns inte, men en hand bredvid stången gör det)
      const hel = F.a + F.b - 0.4; const d = S.distanceTo(W); const lang = kl(IS.rakt(d / hel, IS.langd(i, a.l || 1), 0.04), 0, Bk.passar === o1 ? 1.5 : TANJ); const [fa, fb] = [F.a * lang, F.b * lang];
      if (d > hel * lang) { const f = W.clone(); langst(S, W, hel * lang); H.position.add(W.clone().sub(f)); o1.kort = Math.max(o1.kort || 0, d - hel * lang); }
      const K = IS.armbagen(i, S, W, v.ik(S, W, fa, fb, a.pole), F.arm * 0.55);
      v.place(A.up, S, K); v.place(A.lo, K, W); A.up.scale.y = A.lo.scale.y = lang; PO.muskel(o1, i, S, K, W);
      const du = K.clone().sub(S).normalize();
      if (!o1.kla.linne) { const s = S.clone().addScaledVector(du, F.a * 0.48); if (A.sleeveKind === 'kort') { v.place(A.sleeve, S, s); A.cuff.position.copy(s); } else { v.place(A.sleeve, S, K); A.cuff.position.copy(K); } A.cuff.quaternion.setFromUnitVectors(V(0, 0, 1), du); }
      const dl = W.clone().sub(K).normalize(); x.svett.position.copy(W).addScaledVector(dl, -10); x.svett.quaternion.setFromUnitVectors(UPP, dl);
    });
    ansiktet(o1);
  }
  // Blicken: huvudet vrids mjukt mot det hen tittar på, så långt halsen räcker, och hen blinkar när blicken flyttas långt.
  // När bålen vrids eller böjs är huvudet kvar ett ögonblick och hinner sedan ikapp (trog). Ansiktet rör sig
  // till nästa min (rum-min.js), fort när det tar i och långsamt när det slappnar av (mintid).
  function folj(o1) {
    const P = o1.P; let bw = 0;
    if (o1.qF) { const d = q1.copy(o1.qF).invert().multiply(P.q); const s = d.w < 0 ? -1.1 : 1.1; o1.trog.x -= d.x * s; o1.trog.y -= d.y * s; o1.trog.z -= d.z * s; } else o1.qF = Qn();
    o1.qF.copy(P.q); o1.trog.multiplyScalar(Math.exp(-dt * 6.5)).clampLength(0, 0.32);
    for (const i of [0, 1]) o1.gnS[i] += ((o1.gn ? o1.gn[i] : 0) - o1.gnS[i]) * (1 - Math.exp(-dt * 12)); o1.gn = null;
    o1.luta += (o1.lutaM - o1.luta) * (1 - Math.exp(-dt * 3));
    const blick = MU.blick(o1) || HEJ.blick(o1);
    if (blick) {
      const d = blick.clone().sub(huvudet(o1)).applyQuaternion(q1.copy(P.q).invert());
      const h = Math.min(dt, 0.05);
      // (målet glider också, så att huvudet kommer i gång mjukt och inte med ett ryck)
      const g = 1 - Math.exp(-h * 9); if (o1.bw < 0.02) { o1.gy = o1.by; o1.gp = o1.bp; }
      const vm = SM.vrids(o1); o1.gy += (kl(Math.atan2(d.x, d.z), -vm, vm) - o1.gy) * g; o1.gp += (kl(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.6) - o1.gp) * g;
      const sn = o1.satt.kvick ** 1.5; const s9 = 90 * sn; const s1 = 18 * Math.sqrt(sn); o1.vy += ((o1.gy - o1.by) * s9 - o1.vy * s1) * h; o1.by += o1.vy * h;
      o1.vp += ((o1.gp - o1.bp) * s9 - o1.vp * s1) * h; o1.bp += o1.vp * h; bw = 1;
    }
    if (Math.abs(o1.vy) > 2.2 && t - o1.blinkT > 0.5) o1.blinkT = t;
    if (t - o1.blinkT > 0.13 && o1.blinkN == null) o1.blinkN = t + slump(1.4, 5.6);
    if (o1.blinkN != null && t > o1.blinkN) { o1.blinkT = t; o1.blinkN = null; }
    o1.bw += (bw - o1.bw) * (1 - Math.exp(-dt * 5));
    const a = o1.ans; const namn = MU.min(o1, HEJ.min(o1, TU.minen(o1))); const mal = o1.min[namn] || o1.min.bas;
    a.till(mal, TU.mintid(namn), t);
    if (o1.blinkT === t && !mal.slutna) a.blinka(t);
    a.steg(t);
  }
  function ansiktet(o1) {
    o1.ans.lagg(t, o1.g.face.material, o1.g.skagg ? o1.g.skagg.material : null, tex.dj_skagg);
  }

  // ---------- det de gör ----------

  // Var och en är en generator: varje yield är en bild, och o1.P är ställningen i den.
  // (via: det kroppen gör på vägen, som att luta sig fram för att komma upp)
  function* blanda(o1, mal, tid, via) {
    const A = kopia(o1.P); let j0 = null; const a0 = slump() < 0.5 ? 0 : 1;
    let lugn = 1; for (let u = 0; u < 1;) { u = Math.min(1, u + dt / (tid * 1.12 * lugn)); const M = mal(); lugn = o1.lag === 'star' || o1.lag === 'sitter' ? o1.satt.lugn : 1; if (j0 == null) j0 = A.f[0].p.distanceTo(M.f[0].p) >= A.f[1].p.distanceTo(M.f[1].p) ? 0 : 1; const P = mix(A, M, u, j0, a0); if (via) via(P, u, A, M, o1); o1.P = P; yield; }
  }
  // lutar bålen v till framåt, och händerna med
  function fram(P, v, hals = 0.6) {
    const h = P.h; const ax = V(1, 0, 0).applyQuaternion(P.q); const q = Qn().setFromAxisAngle(ax, v);
    P.q.premultiply(q); P.hu.premultiply(E(-v * hals, 0, 0));
    for (const a of P.a) a.p.sub(h).applyQuaternion(q).add(h);
  }
  // Sätter sig: höften bak och bålen fram, och reser sig: näsan över tårna innan höften lättar.
  const satterSig = (P, u, A, M, o1) => fram(P, 0.32 * o1.satt.res * Math.sin(Math.PI * kl(u * 1.05)) ** 1.4, 0.95);
  const reserSig = (P, u, A, M, o1) => { fram(P, 0.38 * o1.satt.res * Math.sin(Math.PI * kl(u * 1.2)) ** 1.3, 0.9); P.h.y = lerp(A.h.y, M.h.y, mj((u - 0.2) / 0.75)); };
  // Lägger sig: hakan mot bröstet tills ryggen ligger, och upp igen: huvudet först, med armarna till hjälp.
  const laggerSig = (P, u) => { const s = Math.sin(Math.PI * kl(u)) ** 1.3; P.hu.multiply(E(0.34 * s, 0, 0)); P.q.multiply(E(0, 0.07 * s, 0)); };
  const kommerUpp = (P, u) => { const s = Math.sin(Math.PI * kl(u * 1.15)); P.hu.multiply(E(0.42 * s, 0, 0)); P.q.multiply(E(0, -0.1 * s, 0)); for (const a of P.a) { a.p.y += 9 * s; } };
  function* hall(o1, st, klart) { const fran = t; while (!klart(t - fran)) { o1.P = st(t - fran); yield; } }
  const plats = (o1, S) => { o1.x = S.x; o1.z = S.z; o1.vr = S.vr; };
  // (fötterna som hen brukar ha dem)
  const fotter = (o1) => { const T = o1.satt; const x = o1.F.w * T.brett; o1.fs = [[-x, 0, -0.05 - 0.8 * T.tar], [x, slump(...T.fram), 0.1 + T.tar]]; };

  // Kommer någon annan att gå i vägen för hen? Båda vet var de är om en stund (vart, längs sina vägar). Då stannar den som inte
  // har bråttom, om det hjälper, och annars den andra: den som är kallad till mattan går först. → den hen släpper förbi.
  const rang = (o1) => (SK.nu === o1 ? -1 : folk.indexOf(o1));
  const TIDER = Array.from({ length: 13 }, (_, i) => i * 0.2);
  function moter(o1) {
    const avst = (x, y, a, b) => { let m = 1e9; for (const u of TIDER) { const p = x.vart(a ? Math.min(u, 0.35) : u); const q = y.vart(b ? Math.min(u, 0.35) : y.star ? 0 : u); m = Math.min(m, Math.hypot(p.x - q.x, p.z - q.z)); } return m; };
    return andra(o1).find((x) => {
      if (!x.vart) return false; const nar = avst(o1, x); if (nar > 96) return false;
      const jag = avst(o1, x, true) - nar; const hen = avst(o1, x, false, true) - nar; if (jag < 6) return false;
      return rang(x) < rang(o1) || hen < 6;
    }) || null;
  }

  // Går längs vägen (punkter [x, z]) och ställer sig vänd åt vr. Stegen är lagda i förväg (stegplan), och foten som är i
  // golvet rullar över sulan där den sattes ner. Huvudet vänds dit hen ska innan kroppen gör det. mot: det hen tittar på
  // när hen är nästan framme.
  // hall: armarna så här hela vägen (HOFT …, och hur länge de har varit så), annars svänger de.
  // (mal: dit hen är på väg, så att ingen annan ställer sig där, och forsta: har knappt kommit i väg)
  function* ga(o1, vag, ...x) { const egen = !o1.mal; if (egen) o1.mal = vag[vag.length - 1]; o1.forsta = true; if (!o1.direkt) {
      // (måste hen vänta först sänker hen armarna mjukt, om de var i kors eller i sidan)
      const A = kopia(o1.P); const t0 = t; const st = () => (x[2] ? star(o1, x[2].arm, x[2].u()) : star(o1));
      yield* IH.vanta(o1, vag, () => { const M = st(); return t - t0 < 0.6 ? mix(A, M, (t - t0) / 0.6) : M; }, x[2]);
    }
    const r = yield* vandra(o1, vag, ...x);
    // (stod de och väntade på varandra: ett par steg åt sidan, och sedan vidare när den andra har gått förbi)
    if (r) { o1.klev = true; o1.star = false; if (r.n) yield* vandra(o1, [r.n], Math.atan2(r.x.x - r.n[0], r.x.z - r.n[1]), null, x[2]); else yield* blanda(o1, () => (x[2] ? star(o1, x[2].arm, x[2].u()) : star(o1)), 0.8); o1.forsta = true; yield* IH.vanta(o1, r.kvar, () => (x[2] ? star(o1, x[2].arm, x[2].u()) : star(o1)), x[2]); yield* vandra(o1, r.kvar, ...x); o1.klev = false; }
    o1.forsta = o1.star = false; if (egen) o1.mal = null; }
  function* vandra(o1, vag, vr, mot = null, hall = null) {
    const F = o1.F; const [ex, ez] = vag[vag.length - 1]; const slut = { x: ex, z: ez, vr };
    const stilla = () => (hall ? star(o1, hall.arm, hall.u()) : star(o1));
    // (direkt: är där redan när man kommer in, men bara den första platsen. Sedan går hen)
    if (o1.direkt && !o1.placerad) { o1.placerad = true; plats(o1, slut); o1.P = stilla(); return; }
    vag = IH.runt(o1, vag);
    const langt = Math.hypot(ex - o1.x, ez - o1.z);
    if (vag.length < 2 && langt < 14 && Math.abs(vinkel(o1.vr, vr)) < 0.5) { plats(o1, slut); yield* blanda(o1, stilla, 0.7); return; }
    const tung = Math.max(o1.slut, o1.motv); // (slut eller motvillig: kortare steg, långsammare, och utan stil)
    const T = sliten(o1.satt, tung); const kurva = new THREE.CatmullRomCurve3([V(o1.x, 0, o1.z), ...vag.map(([x, z]) => V(x, 0, z))], false, 'centripetal');
    const D = langt < 14 && vag.length < 2 ? langt : kurva.getLength(); const kort = D < 14;
    const [x0, z0] = [o1.x, o1.z];
    const pos = (s) => (kort ? V(lerp(x0, ex, kl(s / Math.max(D, 0.1))), 0, lerp(z0, ez, kl(s / Math.max(D, 0.1)))) : kurva.getPointAt(kl(s / D)));
    const vr0 = o1.vr; const rikt = (s) => { if (kort) return vr0; const q = kurva.getTangentAt(kl(s / D)); return Math.atan2(q.x, q.z); };
    // (aldrig samma gång två gånger: lite fortare eller långsammare, och armarna svänger inte lika mycket)
    const fart1 = slump(0.92, 1.07) * (o1.rask || 1); const arm1 = T.lika.map((x) => x * slump(0.82, 1.12));
    const pl = stegplan({ D, Ls: T.Ls * (1 - 0.2 * tung) * (o1.rask > 1 ? 1.07 : 1), rikt, vr: vr0, slut: vr, forst: o1.forst }); const M = pl.M; o1.forst = 1 - o1.forst;
    const f0 = pl.forst ? 0 : 1; const vems = (n) => (n + f0) % 2; const s1 = sp(vems(1));
    // hur fötterna ska stå när hen är framme: den ena en bit fram, och tyngden på den andra
    const fri = vems(M + 1); o1.fs = [0, 1].map((j) => [sp(j) * F.w * T.brett, j === fri ? slump(...T.fram) + 1 : 0, sp(j) * (j === fri ? slump(0.1, 0.3) + T.tar : 0.05 + 0.8 * T.tar)]);
    const avtryck = (n) => {
      const j = vems(n);
      if (n >= M) { const f = o1.fs[j]; const [x, z] = IS.undan(...lokalt(slut, f[0], f[1]), vr + f[2], KANTER); return { p: V(x, 13 + IS.under(x, z, vr + f[2], golv), z), vr: vr + f[2] }; }
      const b = avtryckVid(n); const q = pos(pl.s(b)); const y = pl.vr(b); const v1 = y + sp(j) * T.tar; const [x, z] = IS.undan(...lokalt({ x: q.x, z: q.z, vr: y }, sp(j) * F.w * lerp(T.brett - 0.02, T.bredd, kl(pl.am(n) * 1.3)), 0), y, KANTER);
      return { p: V(x, 0, z), vr: v1 };
    };
    // var fötterna står nu, platt, och det som skiljer
    const fran = kopia(o1.P); const rikt0 = V(0, 0, 0);
    // (står hen på tå går hälen ner på vägen in i det första steget: v)
    const star0 = o1.P.f.map((f) => { const y = vrid(f.q); const v = Math.asin(kl(-FRAMAT.y, -0.6, 0.6)); const [fa, upp] = rull(v); const [x, z] = [f.p.x - fa * Math.sin(y), f.p.z - fa * Math.cos(y)]; const p = V(x, 13 + IS.under(x, z, y, golv), z); return { p, vr: y, v, dy: f.p.y - p.y - upp }; });
    // Alla avtryck på vägen: TR1[n + 1] är steg n, och de två första är där fötterna står nu. Steg n lyfts igen vid b = n + 1.
    const TR1 = [star0[vems(1)], star0[1 - vems(1)]];
    for (let n = 1; n <= M + 1; n++) {
      const till = avtryck(n); if (n < M) { IS.bredvid(till, TR1[n], sp(vems(n))); const [x, z, y] = IS.platt(till.p.x, till.p.z, till.vr, golv); till.p.set(x, 13 + y, z); }
      till.forbi = IS.forbi(TR1[n - 1], till, TR1[n], sp(vems(n))); TR1.push(till);
    }
    // Foten j vid b: { p: fotleden, v: lutad, vr, q: hur många steg den har burit (null: i luften) }
    const foten = (j, b) => {
      const k = b < 0 ? 0 : Math.min(M + 1, Math.floor(b) + 1); const w = k && vems(k) === j ? iLuften(b, k) : 1; const lutad = (n, b1) => fotLutar(b1, n > 0 ? n : null, n < M ? n + 1 : null, pl.am, T.ta, T.tid);
      if (w >= 1) {
        const n = (k ? vems(k) === j : vems(1) !== j) ? k : k - 1; const f = TR1[n + 1]; const v = lutad(n, b) + (n < 1 ? f.v * (1 - mjuk((b + 0.38) / 0.38)) : 0); const [fa, uppat] = rull(v);
        const p = V(f.p.x + fa * Math.sin(f.vr), f.p.y + uppat, f.p.z + fa * Math.cos(f.vr)); if (n < 1 && b < 0.1) p.y += f.dy * (1 - mjuk((b + 0.38) / 0.45));
        return { p, v, vr: f.vr, q: n < 1 ? 9 : b - n + 0.2 };
      }
      const A = TR1[k - 1]; const C = TR1[k + 1]; const v0 = lutad(k - 2, k - 1); const v1 = lutad(k, k - 0.2); const y = pl.vr(kl(b, 0, M));
      const [e, v, h] = svingen(w, v0, v1, kl(pl.am(k - 0.6)), 0.55 * Math.abs(C.p.y - A.p.y) + T.hog * kl(pl.am(k - 0.6))); const [fa] = rull(v0); const [fc] = rull(v1); const upp = C.p.y > A.p.y ? mjuk(w * 1.7) : mjuk((w - 0.35) / 0.65); const ut = sp(j) * (1.8 + C.forbi) * Math.sin(Math.PI * w);
      const p = V(lerp(A.p.x + fa * Math.sin(A.vr), C.p.x + fc * Math.sin(C.vr), e) + ut * Math.cos(y), lerp(A.p.y, C.p.y, upp) + rull(v)[1] + h, lerp(A.p.z + fa * Math.cos(A.vr), C.p.z + fc * Math.cos(C.vr), e) - ut * Math.sin(y));
      // (över kanten på pallen, plattformen och mattan, inte genom den)
      const kant = IS.kanten(p.x, p.z, LADOR); const over = 13 + rull(v)[1] * 0.6 + kant - p.y; if (over > -3) p.y += (A.p.y === C.p.y ? mjuk(kant / 4) : 1) * mjuk(Math.min(w, 1 - w) / 0.16) * (over + Math.hypot(over, 2)) / 2;
      return { p, v, vr: A.vr + vinkel(A.vr, C.vr) * mj(w), q: null };
    };
    // Kroppen vid b, utom hur hög den är: åt sidan mot den fot som bär (hx), höften sänkt på andra sidan (hl) och vriden (hv)
    // mot axlarna (vrid), och en aning framåt och bakåt: fortast när tyngden går över från fot till fot (hz).
    const pi = Math.PI;
    const kroppen = (b) => {
      const am = pl.am(b); const env = mjuk((b + 0.38) / 0.5) * (1 - mjuk((b - M + 0.15) / 0.95)); const L = env * (0.45 + 0.55 * kl(am)); const vrid = -s1 * T.axlar * am * Math.cos(pi * (b + 0.14));
      return { am, L, vrid, hx: -s1 * T.sida * L * Math.sin(pi * (b + 0.1)), hl: -s1 * T.list * L * Math.sin(pi * (b + 0.16)), hv: s1 * T.hoft * am * Math.cos(pi * (b + 0.2)) - vrid, hz: 0.014 * T.Ls * am * Math.sin(2 * pi * (b - 0.9)) + T.fore * (env * (0.5 + 0.5 * kl(am))) };
    };
    // Höftens höjd hela vägen: så högt som benen räcker till de avtryck som finns, men aldrig stelt på raka ben.
    const BEN = o1.th + o1.sh;
    const hojd = hoftvag((i) => {
      const b = i / PER - 0.38; const bk = kl(b, 0, M); const K = kroppen(b); const q = pos(pl.s(bk)); const y = pl.vr(bk); const [hx, hz] = lokalt({ x: q.x, z: q.z, vr: y }, K.hx, K.hz); let h = 1e9;
      for (const j of [0, 1]) {
        const f = foten(j, b); const s = sp(j) * F.w * 0.4; const v = y + K.vrid + K.hv; const d2 = (hx + s * Math.cos(v) - f.p.x) ** 2 + (hz - s * Math.sin(v) - f.p.z) ** 2; const r = f.q == null ? 1.01 : bar(f.q, K.am);
        h = Math.min(h, f.p.y + Math.sqrt(Math.max(1, (r * BEN) ** 2 - d2)) - s * Math.sin(K.hl)); if (f.q != null) h = Math.min(h, f.p.y + (0.985 + 0.007 * kl(K.am)) * BEN - 0.4);
      }
      return h - T.studs * K.am * (0.5 + 0.5 * Math.cos(2 * pi * (b - 0.02)));
    }, Math.ceil((M + 1.4) * PER) + 1);
    let b = -0.38; const q2 = Qn();
    // en blick på någon av de andra på vägen, ibland
    const glans = !mot && M > 4 && slump() < T.glans ? { fr: slump(1.2, 2), till: slump(2.6, 3.4), vem: andra(o1)[Math.floor(slump(0, 2))] } : null;
    let vantat = 0; let mote = null; let motT = 0; let stopp = false; o1.brom = 1;
    // (någon har ställt sig på vägen sedan hen gick: stannar och tar en annan väg. Så också när två släpper förbi varandra
    // och ingen av dem har någonstans att kliva åt sidan)
    const imur = () => (o1.klev || !o1.vart ? null : andra(o1).find((x) => !x.vart && Math.hypot(ex - x.x, ez - x.z) > (x.lastar ? 60 : 110) && Math.hypot(o1.x - x.x, o1.z - x.z) > 74 && [0.5, 0.8, 1.1, 1.4].some((u) => { const p = o1.vart(u); return Math.hypot(p.x - x.x, p.z - x.z) < 58; })) || null);
    while (b < M + 0.96) {
      // (släpper förbi: stannar när båda fötterna är i golvet, och går vidare när det är fritt)
      const b1 = b; o1.vart = kort ? null : (u) => pos(pl.s(kl(b1 + u * T.takt * fart1 * (1 - 0.27 * tung), 0, M)));
      if (t > motT) { motT = t + 0.1; mote = b < M - 0.6 && !kort ? (vantat < 6 ? moter(o1) : null) || imur() : null; o1.star = Boolean(mote); } // (star: släpper förbi just nu)
      o1.kvar = () => { const ut = []; for (let s = pl.s(kl(b1, 0, M)) + 40; s < D - 30; s += 60) { const q = pos(s); ut.push([q.x, q.z]); } ut.push([ex, ez]); return ut; };
      if (mote && stopp && !o1.klev && o1.brom < 0.05 && (!mote.vart || (vantat > 3 && mote.star && rang(o1) > rang(mote)))) { const kvar = o1.kvar(); o1.vart = null; const c = Math.cos(o1.vr); const s = Math.sin(o1.vr); o1.fs = o1.P.f.map((f, j) => { const x = f.p.x - o1.x; const z = f.p.z - o1.z; return [x * c - z * s, x * s + z * c, sp(j) * 0.14]; }); return { kvar }; } // (fötterna står där de står)
      if (mote && stopp && !o1.klev && vantat > 0.7 && o1.brom < 0.05 && mote.star && mote.brom < 0.05 && mote.kvar && (rang(o1) > rang(mote) || !IH.stegAt(mote, o1))) {
        const s = IH.stegAt(o1, mote); if (s) { const kvar = o1.kvar(); const l = ([x, z]) => Math.hypot(x - s.n[0], z - s.n[1]); let i = 0; kvar.forEach((p, j) => { if (l(p) < l(kvar[i])) i = j; }); o1.vart = null; return { n: s.n, x: mote, kvar: kvar.slice(i) }; }
      }
      if (mote) vantat += dt; o1.brom += ((mote ? 0 : 1) - o1.brom) * (1 - Math.exp(-dt * 7));
      const isar = b < 0 ? 0 : b - Math.floor(b); const fri1 = b < 0 || isar >= 0.8; if (!mote) stopp = false; else if (!fri1 || o1.brom < 0.04) stopp = true; /* (stod hen redan med båda fötterna i golvet har hen också stannat) */ const gas = o1.brom > 0.97 ? 1 : fri1 ? (mote && stopp ? o1.brom * kl(((b < 0 ? 0 : 1) - (b < 0 ? b : isar)) / 0.16) : o1.brom) : Math.max(0.6, o1.brom);
      b = Math.min(M + 0.96, b + dt * T.takt * fart1 * gas * (1 - Math.max(0.17 * o1.flas, 0.27 * tung)) * (b < 0 ? 0.95 : 1 + 0.14 * (1 - kl(pl.am(b) * 1.4))));
      o1.forsta = b < 1.2; const bk = kl(b, 0, M); const K = kroppen(b); const { am, L } = K; const s = pl.s(bk); const y = pl.vr(bk); const q = pos(s);
      o1.x = q.x; o1.z = q.z; o1.vr = y;
      const Pf = [0, 1].map((j) => { const f = foten(j, b); return { p: f.p, q: Qn().setFromEuler(new THREE.Euler(f.v, f.vr, 0, 'YXZ')) }; });
      // höften på benen; axlarna och armarna emot. När foten tar i sjunker axlarna och huvudet strax efter höften.
      const a = andas(o1); const f = o1.flas; const { vrid } = K; const fart = kl(am);
      const p = {
        hoft: [hojd((b + 0.38) * PER), K.hz], hx: K.hx,
        lut: 0.025 + (T.lut + 0.012 * Math.cos(2 * pi * (b + 0.1))) * fart + 0.05 * mjuk((b + 0.38) / 0.4) * (1 - mjuk(b / 1.4)) - 0.035 * mjuk((b - M + 1) / 0.8) * (1 - mjuk((b - M) / 0.9)) + f * 0.12, vrid, sida: s1 * T.vagg * L * Math.sin(pi * (b + 0.06)), ut: T.ut, ned: T.ned, hand: T.hand,
        hv: K.hv, hl: K.hl, ax: T.axel + 0.8 * a * (1 + 1.4 * f) - 1.3 * am * L * Math.cos(2 * pi * (b - 1.12)), huvud: [0.03 + 0.05 * f + 0.02 * am * L * Math.cos(2 * pi * (b - 1.08)), -0.7 * vrid, 0], fot: [[0, 0], [0, 0]], kna: [V(-0.16, 0.1, 1), V(0.16, 0.1, 1)],
      };
      for (const i of [0, 1]) { const c = (i === vems(1) ? 1 : -1) * Math.cos(pi * (b + 0.3)); svang(o1, i, 0.04 + (T.bak - 0.05) * fart + T.arm * arm1[i] * am * c * (0.25 + 0.75 * o1.brom), lerp(0.1 + 0.55 * T.bas, T.bas, fart) + T.boj * am * (0.5 + 0.5 * c) ** 1.3, T.w, T.z); }
      // (huvudet nickar när foten tar i, och hålls nästan rakt när bålen vaggar)
      o1.gn = [T.nick * am * L * Math.cos(2 * pi * (b - 0.06)), -0.6 * p.sida];
      p.sv = o1.sv; p.en = o1.en || 0; TU.trott(o1, p); p.armar = hall ? hall.arm(p, F, hall.u()) : HANG(p, F);
      if (hall) fria(o1, 'star', hall.arm); else if (b > 0.6 && b < M - 1.2) fria(o1, 'gar');
      const P = varld(p, { x: q.x, z: q.z, vr: y }, F); P.f = Pf;
      P.kn.forEach((x, j) => { rikt0.set(0, 0, 1).applyQuaternion(Pf[j].q).setY(0); if (rikt0.lengthSq() > 0.01) x.addScaledVector(rikt0.normalize(), 0.7).normalize(); });
      const e = mj((b + 0.38) / 1.2);
      if (e < 1) {
        const H = kopia(P);
        P.h.lerpVectors(fran.h, P.h, mj((b + 0.38) / 0.8)); q2.copy(P.q); P.q.copy(fran.q).slerp(q2, e); q2.copy(P.qb); P.qb.copy(fran.qb).slerp(q2, e); q2.copy(P.hu); P.hu.copy(fran.hu).slerp(q2, e);
        P.bx = P.bx.map((x, i) => lerp(fran.bx[i], x, e)); armarna(fran, H, P, mj((b + 0.38) / 1.05), e);
      }
      o1.P = P;
      // blicken: dit kroppen är på väg om ett steg, och på det sista dit hen ska
      const hu = huvudet(o1); const fre = y + kl(pl.vr(Math.min(M, bk + 1)) - y, -1.3, 1.3); let bl = V(hu.x + 190 * Math.sin(fre), hu.y - 24 - 26 * f + T.blick * kl(am), hu.z + 190 * Math.cos(fre));
      if (mote) bl = huvudet(mote); else if (mot && (b > M - 2.2 || (o1.stirrar && Math.abs(vinkel(y, Math.atan2(mot.x - hu.x, mot.z - hu.z))) < 1.1))) bl = mot; else if (glans && b > glans.fr && b < glans.till) { const g2 = huvudet(glans.vem); if (Math.abs(vinkel(y, Math.atan2(g2.x - hu.x, g2.z - hu.z))) < 1.25) bl = g2; }
      o1.blick = bl;
      yield;
    }
    o1.vart = null; plats(o1, slut); o1.tv = o1.tvM = -sp(fri) * 0.55; o1.tvv = 0; o1.tvT = t + slump(1.5, 5); o1.blick = null; o1.tramp = null; o1.trampT = 0; o1.framme = { P: o1.P, t };
  }

  // Vem gör vad. pressar och passar: de vid bänken; redo: passaren är på plats; hjalp: hur mycket hen håller i stången.
  const Bk = { pressar: null, passar: null, redo: false, hjalp: 0, fas: 'ledig', rep: 0, vila: 0 };
  const SK = { nu: null, ko: [], antal: 0, streck: null, data: null, avbryt: false, fri: 0 };
  let vidTavlan = () => false; // (är man framme vid krittavlan?)
  const andra = (o1) => folk.filter((x) => x !== o1);
  // setet har inte börjat, och ingen är på väg till pallen
  const utanPass = () => Boolean(Bk.pressar && !Bk.passar && ['pa vag', 'ligger'].includes(Bk.fas));
  const tidigt = () => ['pa vag', 'ligger', 'av', 'pressar'].includes(Bk.fas);
  // bänken är ledig, och alla har fått hämta andan efter förra setet
  const ledig = () => !Bk.pressar && t > Bk.vila && !OV.pagar() && !RK.pagar();
  // näst på tur: den som är lottad (rum-gym-pass.js), annars den som pressade för längst sedan
  // (den som har hejat och står kvar intill bänken tar nästa set: där är det annars inte plats för någon annan att gå förbi)
  const intill = () => folk.find((x) => med(x) && !x.vart && /^heja/.test(x.var) && Math.hypot(x.x - IH.NAT.noder.bank[0], x.z - IH.NAT.noder.bank[1]) < 100);
  // (den som ligger på mattan och är slut räknas inte, och den som är skickad någonstans är inte heller med i turordningen, och ensam går det inte att ligga i bänken: då är det ingens tur)
  const med = (x) => x !== SK.nu && x !== UT.vem() && !x.vill && !x.bad;
  const naste = () => { const l = folk.filter(med); return l.length < 2 ? undefined : intill() || PA.naste(l.sort((a, b) => a.senast - b.senast)); };
  // den som ska passa: den som är lottad, annars den av de andra som pressade senast
  // (är de andra två skickade någonstans kommer en av dem bara om den i bänken också är skickad dit)
  const passare = () => Bk.pressar && PA.passare(folk.filter((x) => x !== SK.nu && x !== Bk.pressar && x !== UT.vem() && x.slut < 0.45 && !x.vill && (!x.bad || Bk.pressar.bad)).sort((a, b) => Boolean(a.bad) - Boolean(b.bad) || b.senast - a.senast));
  const huvudet = (o1) => V(0, o1.F.torso + o1.F.neck + 50, 0).applyQuaternion(o1.P.q).add(o1.P.h);
  const MOT_EN = V(...MATT.kamera.p); // (kameran, också när den rör sig)

  // Vad den som inte lyfter tittar på: den som har det tyngst, varandra, tavlan och en själv.
  function tittaPa(o1) {
    if (!o1.valT || t > o1.valT) {
      o1.valT = t + slump(1.8, 4.4);
      const val = [];
      if (SK.nu && SK.nu !== o1 && SK.antal) val.push(SK.nu, SK.nu, SK.nu);
      if (Bk.pressar && Bk.pressar !== o1 && Bk.fas !== 'ledig') val.push(Bk.pressar, Bk.pressar);
      for (const x of andra(o1)) val.push(x);
      if (BRAK.pagar()) val.push(...BRAK.par(), ...BRAK.par(), ...BRAK.par());
      if (PO.vem() && PO.vem() !== o1) val.push(PO.vem(), PO.vem());
      if (UT.vem() && UT.vem() !== o1) val.push(UT.vem(), UT.vem());
      if (HA.vem() && HA.vem() !== o1) val.push(HA.vem());
      val.push('en');
      o1.valV = val[Math.floor(slump(0, val.length))]; o1.lutaM = slump() < 0.45 ? slump(-0.09, 0.09) : 0;
    }
    o1.blick = o1.valV === 'en' ? MOT_EN : huvudet(o1.valV);
  }

  // Tittar hen på det som händer en stund, och det är långt åt sidan, vänder hen hela kroppen dit med små steg. Halsen gör
  // resten. → hur hen ska stå, eller null. (Aldrig med ryggen mot en.)
  function vandTill(o1) {
    // (den som visar upp sig vänder sig mot en på en gång, och sedan inte förrän det är klart)
    if (HEJ.visas(o1)) { const vr = HEJ.vand(o1); return vr == null || o1.tramp ? null : kl(vr, -1.15, 1.15); }
    const v = MU.stirrar(o1) || o1.valV; const mot = v && v !== 'en' ? v : null; const P1 = mot ? mot.P.h : MOT_EN;
    const a = Math.atan2(P1.x - o1.x, P1.z - o1.z); const d = vinkel(o1.vr, a);
    if (Math.abs(d) < (mot ? 0.6 : 0.95)) { o1.snedT = null; return null; }
    if (o1.snedT == null) o1.snedT = t + slump(0.35, 0.9);
    if (t < o1.snedT || t < o1.vandT || o1.tramp) return null;
    const vr = kl(o1.vr + d - Math.sign(d) * slump(0.2, 0.4), -1.15, 1.15); if (Math.abs(vr - o1.vr) < 0.4) return null;
    o1.vandT = t + slump(2.5, 5); o1.snedT = null; return vr;
  }

  function* pressa(o1) {
    Bk.pressar = o1; Bk.passar = Bk.med = null; Bk.redo = false; Bk.rep = 0; Bk.fas = 'pa vag';
    const S = { ...B, vr: B.vr }; const F2 = o1.F;
    const [fx, fz] = lokalt(S, 0, B.fram + 22);
    o1.blick = null;
    const banken = V(B.x, B.y + 30, B.z); if (RK.nar(o1)) yield* RK.lasta(o1, 0);
    yield* ga(o1, o1.direkt ? [[fx, fz]] : [...vagen(o1, 'bank'), [fx, fz]], B.vr);
    // (en blick bakåt, så att bänken är där den ska)
    if (!o1.direkt) { o1.blick = banken; yield* hall(o1, () => star(o1), (s) => s > 0.25); o1.blick = null; }
    yield* blanda(o1, () => sitter(o1), 1.05, satterSig);
    for (;;) { // (ett set, och ibland ett till)
    // (sitter kvar tills den som passar är på plats och kan ta undan stången)
    yield* hall(o1, () => { if (Bk.redo) o1.blick = null; else tittaPa(o1); return sitter(o1); }, (s) => s > 0.7 && ((Bk.redo && !RK.vantar(s)) || kallad() || (!o1.bad && s > (RK.pagar() ? 16 : 5) && !Bk.passar && !passare())));
    if (Bk.redo && !kallad()) {
      o1.bryg = 0; o1.blick = null;
      const T = topp(o1); const N = botten(o1); const U = RK.upplagg(PA.upplagg(o1, 'bank')); const lugn = slump(0.9, 1.2);
      const haller = () => ligger(o1, { stang: true, nick: o1.nick || NICK });
      // stången till y, z medan den som ligger eller sitter gör st; ky, kz: höjden och djupet var för sig (över stolparna)
      const flytta = function* (y, z, tid, st, ky = mjuk, kz = mjuk) { const f = { ...St }; for (let u = 0; u < 1;) { u = Math.min(1, u + dt / tid); St.y = lerp(f.y, y, ky(u)); St.z = lerp(f.z, z, kz(u)); St.snett = f.snett * (1 - mjuk(u)); o1.P = st(); yield; } };
      Bk.fas = 'ligger';
      yield* flytta(UNDAN.y, UNDAN.z, 1.1, () => sitter(o1), (u) => mjuk(u * 1.7), (u) => mjuk((u - 0.38) / 0.62));
      yield* blanda(o1, () => ligger(o1), 1.3 * lugn, laggerSig);
      // och ner i händerna
      Bk.fas = 'av'; o1.minNu = 'fokus';
      yield* flytta(T, -38, 1.15, () => ligger(o1), (u) => mjuk((u - 0.5) / 0.5));
      yield* blanda(o1, () => ligger(o1, { stang: true }), 0.6);
      { const samlar = slump(0.25, U.tr(0) > 0.3 ? 1.6 : 0.8); yield* hall(o1, haller, (s) => s > samlar); }
      Bk.fas = 'pressar';
      const antal = U.antal; const fas = slump(0, 9);
      // Ner i jämn fart, en aning stilla mot bröstet, och upp: fort från början, trögast en bit upp, och trögare ju
      // tröttare hen är. Stången väger lite snett när armarna inte orkar lika mycket.
      const upp = (tr) => (u) => { const e = mjuk(u ** 0.94); const k = 0.03 + 0.075 * tr; return e + k * (Math.sin(2 * Math.PI * (e + 0.12)) - Math.sin(2 * Math.PI * 0.12)); };
      const ned = (u) => 0.35 * u * (2 - u) * u + (1 - 0.35 * u * (2 - u)) * mjuk(u);
      const press = function* (y, z, tid, kurva, tr) { const f = { y: St.y, z: St.z, s: St.snett }; for (let u = 0; u < 1;) { u = Math.min(1, u + dt / tid); const e = kurva(u); const s = Math.sin(Math.PI * u); St.y = lerp(f.y, y, e) + 0.55 * tr * tr * darr(t, fas) * s; St.z = lerp(f.z, z, e); St.snett = lerp(f.s, 0.004 * gung(t * 2 + fas), u) + 0.02 * tr * s * gung(t * 2.7 + fas); o1.bryg += (tr * s * (y > f.y ? 1 : 0.2) - o1.bryg) * (1 - Math.exp(-dt * 8)); o1.P = ligger(o1, { stang: true, nick: o1.nick || NICK }); yield; } };
      o1.bryg = 0; const fu = Bk.passar && antal > 5 && !RK.lyfter() ? FU.nar(o1, 'bank', antal, 2, antal - 3) : 0;
      for (let i = 1; i <= antal; i++) {
        // (några korta, om den som passar tittar åt ett annat håll)
        if (i === fu && !kallad() && Bk.passar) i = Math.min(antal, i + (yield* FU.bank(o1, Bk.passar, haller, function* () { yield* press(lerp(T, N, 0.3), -35, 0.42, mjuk, 0.1); yield* press(T, -38, 0.36, mjuk, 0.1); Bk.rep++; }, kallad)));
        if (RK.lyfter() && !MU.hors()) i = antal; // (tystnade det blir den här den sista)
        const sist = i === antal && U.fast; const trott = U.tr(i); const v = slump(0.95, 1.06);
        andasTill(o1, 0.02); // (andas in på väg ner och ut på väg upp)
        yield* press(N, -26, (1.25 + 0.3 * trott) * v * U.ner, ned, trott * 0.5);
        yield* hall(o1, () => ligger(o1, { stang: true, nick: o1.nick || NICK }), (s) => s > 0.07 + U.botten);
        o1.minNu = trott > 0.55 ? 'kamp' : 'fokus';
        o1.flas = Math.min(1, trott);
        if (sist && RK.lyfter()) yield* RK.sista(o1, { N, T, NICK, fas });
        else if (!sist) yield* press(T, -38, (0.82 + 0.6 * trott * trott) * v * U.upp, upp(trott), trott);
        else {
          // den sista fastnar halvvägs, armarna darrar, och passaren tar i
          Bk.fas = 'fast';
          const nk = o1.nick || NICK;
          const M = lerp(N, T, 0.5);
          yield* press(M, -41, 1.05, (u) => 1 - (1 - u) ** 2.2, 1);
          for (let s = 0; s < 1.35;) { s += dt; const h = mjuk(s / 0.5); o1.nick = nk + 0.16 * h; o1.bryg += (1 - o1.bryg) * (1 - Math.exp(-dt * 5)); St.y = M + 0.9 * darr(t, fas) * mjuk(s * 2) - 2.5 * mjuk(s / 1.2); St.snett += ((0.026 * gung(t * 3.7 + fas) + 0.006) * h - St.snett) * (1 - Math.exp(-dt * 9)); if (s > 0.55) Bk.hjalp = Math.min(1, Bk.hjalp + dt / 0.35); o1.P = ligger(o1, { stang: true, nick: o1.nick }); yield; }
          const f = { y: St.y, z: St.z }; const s0 = St.snett; const n0 = o1.nick; const d0 = 0.9;
          // (i tre ryck, med en darrande paus efter vart och ett, eller jämnt hela vägen)
          const ryck = Boolean(Bk.passar && Bk.passar.hall.hjalp === 'rycker');
          for (let u = 0; u < 1;) { u = Math.min(1, u + dt / (ryck ? 2.3 : 1.6)); const k = Math.min(2, Math.floor(u * 3)); const w = kl((u * 3 - k) / 0.7); Bk.ryck = ryck ? Math.sin(Math.PI * w) ** 2 : 0; const e = ryck ? (k + mjuk(w)) / 3 : mjuk(u ** 1.15); St.y = lerp(f.y, T, e) + d0 * darr(t, fas) * (1 - u); St.z = lerp(f.z, -38, e); St.snett = s0 * (1 - e) + 0.012 * gung(t * 3.1) * Math.sin(Math.PI * u); o1.bryg = 1 - e; o1.nick = lerp(n0, nk, e); o1.P = ligger(o1, { stang: true, nick: o1.nick }); yield; }
          o1.nick = 0;
        }
        Bk.rep = i;
        if (kallad()) break;
        // (ett par djupa andetag före den sista)
        const paus = i === antal - 1 && U.fast ? slump(0.9, 1.4) : slump(0.14, 0.24) + 0.34 * trott + (i < antal ? U.topp : 0);
        yield* hall(o1, () => { o1.bryg *= Math.exp(-dt * 6); St.snett *= Math.exp(-dt * 4); return ligger(o1, { stang: true, nick: o1.nick || NICK }); }, (s) => s > paus);
      }
      // (och så några halva, tills det inte går längre)
      for (let i = 0; i < U.korta && !kallad(); i++) { const tr = 0.6 + (0.4 * i) / U.korta; o1.minNu = 'kamp'; yield* press(lerp(N, T, 0.42), -33, 0.44 * U.ner, mjuk, tr * 0.5); yield* press(T, -38, (0.4 + 0.22 * tr) * U.upp, mjuk, tr); o1.flas = 1; }
      o1.bryg = 0;
      // Passaren tar stången, armarna faller ner på magen, och hen ligger kvar och pustar innan hen sätter sig upp.
      Bk.fas = 'hem'; o1.minNu = 'bas';
      yield* hall(o1, haller, (s) => s > 0.3);
      yield* blanda(o1, () => ligger(o1), 0.7);
      yield* flytta(UNDAN.y, UNDAN.z, 1.1, () => ligger(o1), (u) => mjuk(u * 2));
      yield* hall(o1, () => ligger(o1), (s) => s > (SK.nu ? 0.1 : 0.7));
      yield* blanda(o1, () => sitter(o1), 1.15, kommerUpp);
      // (håller passaren underifrån hinner hen med två curls bakom ryggen på den andra)
      const curla = () => !SK.nu && !ST.bankSlut() && Bk.passar && Bk.passar.hall.vand.every((x) => x);
      for (let i = 0; i < 2 && curla(); i++) { yield* flytta(UNDAN.y - 46, UNDAN.z + 6, 0.85, () => sitter(o1)); yield* flytta(UNDAN.y, UNDAN.z, 0.8 + 0.25 * i, () => sitter(o1)); }
      yield* flytta(B.krok.y, B.krok.z, 1, () => sitter(o1), (u) => mjuk((u - 0.6) / 0.4), (u) => mjuk(u / 0.62));
    }
    Bk.fas = 'klar'; o1.senast = t + 10; o1.minNu = 'bas'; RK.klart(o1); const gjort = Bk.rep > 1 && !kallad();
    PA.efter(o1, Bk.med, gjort && !o1.bad && !ST.nagon());
    tittaPa(o1); o1.minNu = 'skratt';
    // (sitter kvar och pustar: med armbågarna på knäna, eller rakt upp och ner)
    const till = () => PA.T.igen && !kallad() && !BRAK.pagar() && !flyttar(o1); const lang = till() ? slump(8, 18) : slump(1.5, 5); let nyS = slump(2.5, 6); o1.slM = !kallad() && slump() < 0.7 ? 1 : 0;
    yield* hall(o1, () => sitter(o1), (s) => { tittaPa(o1); if (s > 1.4) o1.minNu = 'bas'; if (s > nyS) { nyS = s + slump(2.5, 6); o1.slM = slump() < 0.5 ? 1 : 0; } if (s > lang - 0.7 || kallad()) o1.slM = 0; return s > (kallad() ? 0.2 : till() || lang < 6 ? lang : 2) && !(till() && Bk.passar); });
    o1.minNu = 'bas'; o1.slM = 0;
    // (ett set till: den som passar står kvar, eller så kommer den tredje och tar över)
    if (!till()) break;
    Bk.fas = 'pa vag'; Bk.redo = false; Bk.rep = 0; Bk.hjalp = 0; Bk.med = null;
    }
    PA.T.igen = false;
    plats(o1, { x: fx, z: fz, vr: B.vr });
    fotter(o1);
    yield* blanda(o1, () => star(o1), 1.05, reserSig);
    Bk.pressar = null; Bk.fas = 'ledig'; Bk.vila = SK.nu ? t : Math.max(t + slump(2, 8), PA.T.tomT);
    o1.var = 'bank'; if (!kallad() && Bk.rep > 2 && !BRAK.pagar() && !ST.nagon() && !UT.lust(o1) && UT.vem() !== Bk.med) OV.kanske(o1, Bk.med);
    // (står kvar ett ögonblick och skakar loss armarna: då hinner nästa komma, och hen vet vart hen ska)
    if (!kallad() && slump() < 0.45) { o1.valT = 0; if (slump() < 0.7) SM.vill(o1, slump() < 0.6 ? 'axel' : 'mun'); yield* hall(o1, () => { tittaPa(o1); return star(o1); }, (s) => s > 1.2 || kallad()); } else if (!kallad()) { const fr = t; yield* blanda(o1, () => star(o1, SKAK, t - fr), 0.4); yield* hall(o1, () => star(o1, SKAK, t - fr), () => t - fr > 1.25 || kallad()); }
  }
  // någon ska göra sina tio, eller så ska ni lyfta tillsammans: setet slutar efter repetitionen
  const kallad = () => IH.bryt() || SO.somnig() || ST.bankSlut() || Boolean(SK.nu && (SK.nu === Bk.pressar || SK.nu === Bk.passar));

  function* passa(o1) {
    Bk.passar = Bk.med = o1; Bk.redo = false; Bk.hjalp = 0;
    const [px, pz] = lokalt(B, 0, B.pass);
    o1.blick = null;
    const med = Bk.pressar; if (RK.pagar() && RK.RE.vem === med) yield* RK.lasta(o1, 1);
    yield* ga(o1, o1.direkt ? [[px, pz]] : [...vagen(o1, 'pass'), [px, pz]], B.vr, V(...rumB(0, B.krok.y, B.krok.z)));
    o1.var = 'pass';
    if (Bk.pressar === med) {
      o1.lutP = null; o1.hall = valjHall(); Bk.ryck = 0;
      yield* blanda(o1, () => passar(o1), 0.95);
      Bk.redo = true;
      let nick = -1;
      while (Bk.pressar === med && ['pa vag', 'ligger', 'av', 'pressar', 'fast', 'hem'].includes(Bk.fas) && !((SK.nu === o1 || o1.vill) && Bk.fas === 'pa vag')) {
        o1.minNu = Bk.fas === 'fast' && Bk.hjalp > 0.4 ? 'kamp' : Bk.fas === 'av' || Bk.fas === 'pressar' || Bk.fas === 'fast' ? 'fokus' : 'bas';
        hallVidare(o1); o1.P = passar(o1);
        // räknar med huvudet: en nick för varje repetition
        if (Bk.rep !== nick) { nick = Bk.rep; o1.nickT = t; }
        const n = (t - (o1.nickT || -9)) * o1.satt.kvick; if (n < 0.55) o1.P.hu.multiply(E(0.15 * Math.sin((Math.PI * n) / 0.55) ** 2, 0, 0));
        yield;
      }
      Bk.redo = false; Bk.hjalp = Bk.ryck = 0; o1.minNu = 'bas'; o1.blick = null;
    }
    plats(o1, { x: px, z: pz, vr: B.vr });
    if (BRAK.med(o1)) { o1.valV = Bk.pressar || 'en'; o1.valT = t + 2.5; } else if (!kallad() && Bk.rep > 2 && slump() < 0.35) { o1.valV = Bk.pressar || 'en'; o1.valT = t + 2.5; SM.vill(o1, 'nick', 0.5); } else if (!kallad() && Bk.rep > 2 && RK.RE.gick !== false) {
      o1.minNu = 'skratt'; if (Bk.pressar) o1.blick = huvudet(Bk.pressar);
      const ks = o1.satt.klapp; yield* blanda(o1, () => star(o1, APPLAD, ks), 0.5);
      const kl1 = slump(6.9, 8.1) * o1.satt.kvick; const lang = slump(1.3, 1.9);
      yield* hall(o1, (s) => star(o1, APPLAD, ks * Math.abs(Math.cos(s * kl1)) ** 0.7 * (1 - 0.35 * s / lang)), (s) => s > lang);
      o1.minNu = 'bas';
    }
    yield* blanda(o1, () => star(o1), 0.65);
    if (Bk.passar === o1) Bk.passar = null;
    o1.blick = null;
  }

  // Den tredje: marklyft på plattformen
  // (vikterna är inte desamma varje gång man kommer. Den största är alltid lika stor: stången ligger på den, GOLV_Y)
  const lastat = (l) => (o.calm || o.frys != null ? l[0] : l[Math.floor(slump(0, l.length - 0.001))]);
  const stangT = L.stang(lastat([[25, 20, 10], [25, 25, 15, 5], [20, 20], [25, 10], [20, 15, 5], [20, 20, 20, 10], [25, 15, 10]]), 176, 96, 36 / 44);
  const TH = { y: GOLV_Y, z: 0, v: 0, lost: false }; // (stången på plattformen; lost: ingen håller i den, och den faller)
  // (skickad någon annanstans, eller så är någon annan skickad hit)
  const flyttar = (o1) => Boolean(o1.vill) || ST.undan(o1) || ST.ivagen(o1);
  const brytTredje = (o1) => SK.nu === o1 || IH.bryt() || SO.somnig() || flyttar(o1) || MU.vill(o1) || RK.hejas(o1) || (naste() === o1 && ledig()) || (utanPass() && passare() === o1);
  // (den som står framför spegeln får posera klart: då får bänken vänta en stund)
  const brytRunda = (o1) => SK.nu === o1 || IH.bryt() || SO.somnig() || flyttar(o1) || (utanPass() && passare() === o1) || (naste() === o1 && ledig() && t > Bk.vila + 16);
  // Innan det tunga: var och en har sina sätt att ladda, aldrig samma två gånger i rad. sak: det som ska upp.
  const LADDAR = { dl: ['krita', 'andas', 'balte'], dt: ['skakar', 'krita', 'rullar'], dj: ['andas', 'krita', 'rullar'] };
  function* laddar(o1) {
    const v = LADDAR[o1.k].filter((x) => x !== o1.laddat); const vad = o1.laddat = v[Math.floor(slump(0, v.length - 0.001))]; const fr = t; const s = () => (t - fr) * o1.satt.kvick;
    if (vad === 'krita') { yield* blanda(o1, () => star(o1, GNUGG, s()), 0.6); yield* hall(o1, () => star(o1, GNUGG, s()), () => s() > 1.6); }
    else if (vad === 'skakar') { yield* blanda(o1, () => star(o1, SKAK, s()), 0.4); yield* hall(o1, () => star(o1, SKAK, s()), () => s() > 1.35); }
    else if (vad === 'rullar') { yield* blanda(o1, () => star(o1, AXLAR, s()), 0.4); yield* hall(o1, () => star(o1, AXLAR, s()), () => s() > 2.5); }
    else if (vad === 'balte') { SM.vill(o1, 'balte', 0.3); yield* hall(o1, () => star(o1), (x) => (x > 0.9 && !o1.sma && !o1.smaV) || x > 3); }
    else {
      // händerna i sidan, ett djupt andetag, och ut med luften
      const st = () => { const p = staende(o1); const u = Math.sin(Math.PI * kl((s() - 0.7) / 1.5)) ** 1.3; p.ax += 4.5 * u; p.lut -= 0.07 * u; p.huvud[0] -= 0.12 * u; p.hoft[0] += 0.5 * u; return star(o1, HOFT, 0, o1, p); };
      yield* blanda(o1, st, 0.7); yield* hall(o1, st, () => s() > 2.35);
    }
  }
  // Går av sig efter det tunga: några steg åt sidan med händerna i sidan, och vänder sig mot de andra.
  function* promenad(o1) {
    const S = slump() < 0.5 ? -1 : 1; const [x, z] = lokalt(TR, S * slump(44, 74), BORTA - slump(2, 16)); const nu = slump() < o1.satt.sidan ? HOFT : HANG; const fr = t;
    tittaPa(o1); const P1 = o1.valV === 'en' ? MOT_EN : o1.valV.P.h; const vr = kl(Math.atan2(P1.x - x, P1.z - z) * 0.75, -1.1, 1.1);
    yield* blanda(o1, () => star(o1, nu, t - fr), 0.7); if (!brytTredje(o1)) yield* ga(o1, [[x, z]], vr, null, { arm: nu, u: () => t - fr });
  }
  // (bara: 'platt' eller 'rep', när någon har bett om det)
  function* tredje(o1, bara = null) {
    TR.vem = o1; o1.blick = null; const ovn = OV.valj(o1, bara); o1.gor = ovn === 'rep' ? 'rep' : 'platt';
    yield* tredjeGor(o1, ovn, bara); o1.gor = null;
  }
  function* tredjeGor(o1, ovn, bara) {
    if (ovn === 'rep') { yield* OV.rep(o1); if (!brytTredje(o1)) yield* andas1(o1, bara); return; }
    const [x, z] = lokalt(TR, 0, BORTA);
    yield* ga(o1, o1.direkt || o1.var === 'tredje' ? [[x, z]] : [...vagen(o1, 'tredje'), [x, z]], TR.vr);
    o1.var = 'tredje'; o1.direkt = false;
    if (!brytTredje(o1)) {
      // (tittar på det som ska upp, och laddar)
      const sak = V(TR.x + 12 * Math.sin(TR.vr), 40, TR.z + 12 * Math.cos(TR.vr)); o1.blick = sak; o1.minNu = 'fokus';
      yield* laddar(o1);
      o1.blick = null;
      if (OV[ovn]) yield* OV[ovn](o1);
      else {
        const U = PA.upplagg(o1, 'mark'); const antal = U.antal; const fas = slump(0, 9);
        yield* blanda(o1, () => marklyft(o1, 0), 1.25);
        // (och tar sats med höften, en eller två gånger, eller inte alls)
        const satser = Math.floor(slump(...o1.satt.sats)); const satsT = slump(0.46, 0.62) / o1.satt.kvick; const greppa = function* () { yield* hall(o1, (s) => { o1.sats = s > 0.3 && s < 0.3 + satser * satsT ? Math.sin((Math.PI * (s - 0.3)) / satsT) ** 2 : 0; return marklyft(o1, 0); }, (s) => s > 0.45 + satser * satsT); o1.sats = 0; };
        yield* greppa();
        const vila1 = U.vila; const om = slump() < 0.35 && antal > 4 && !U.lag ? 2 + Math.floor(slump(0, antal - 3)) : 0; const fu = antal > 4 && !U.lag ? FU.nar(o1, 'mark', antal) : 0; let lag = 0;
        for (let i = 1; i <= antal; i++) {
          const tr = U.tr(i); o1.minNu = tr > 0.3 ? 'kamp' : 'fokus'; o1.flas = Math.max(o1.flas, tr * 0.9);
          // Långsamt från golvet, trögast vid knäna, och höften fram på slutet; ner lite fortare, och skivorna tar i golvet.
          const v = slump(0.95, 1.06); const fr0 = lag; const del = 1 - 0.55 * fr0;
          andasTill(o1, 0.3);
          for (let u = 0; u < 1;) { u = Math.min(1, u + dt / ((1.0 + 0.65 * tr * tr) * v * U.upp * del)); const k = 0.03 + 0.05 * tr; const e0 = mjuk(u ** (1.12 + 0.3 * tr)); const e = lerp(fr0, 1, e0 + k * (Math.sin(2 * Math.PI * (e0 + 0.08)) - Math.sin(2 * Math.PI * 0.08))); const d = tr > 0.5 ? tr * darr(t, fas) * Math.sin(Math.PI * u) : 0; TH.y = lyftHojd(o1, e) + 0.4 * d; o1.P = marklyft(o1, e, 0.4 * d); yield; }
          const paus = slump(0.25, 0.5) * (U.upp < 0.85 ? 0.5 : 1) + U.topp + (i === antal ? U.haller : 0);
          // (håller kvar den sista tills händerna darrar)
          yield* hall(o1, (s) => { const d = paus > 3 ? 0.5 * mjuk((s - 2) / 3) * darr(t, fas) : 0; if (paus > 3 && s > 2) o1.minNu = 'vral'; TH.y = lyftHojd(o1, 1) + d; return marklyft(o1, 1, d); }, (s) => s > paus || (s > 0.4 && brytTredje(o1)));
          // (rycker på axlarna med stången i raka armar)
          for (let n = 0; n < U.axlar && !brytTredje(o1); n++) { const tung = n / U.axlar; o1.minNu = tung > 0.5 ? 'kamp' : 'fokus'; const lang = slump(0.72, 0.84) * (1 + 0.35 * tung); for (let u = 0; u < 1;) { u = Math.min(1, u + dt / lang); o1.axl = (6.5 - 1.6 * tung) * mjuk(u / 0.38) * (1 - mjuk((u - 0.52) / 0.48)); TH.y = lyftHojd(o1, 1) + o1.axl; o1.P = marklyft(o1, 1); yield; } o1.axl = 0; o1.flas = Math.max(o1.flas, 0.7 * tung); }
          lag = U.lag && i < antal && !brytTredje(o1) ? U.lag : 0;
          for (let u = 0; u < 1;) { u = Math.min(1, u + dt / (0.95 * v * U.ner * (1 - 0.55 * lag))); const e = lerp(1, lag, mjuk(u ** 1.1)); TH.y = lyftHojd(o1, e); o1.P = marklyft(o1, e); yield; }
          o1.minNu = 'fokus';
          if (lag) { const l1 = lag; const s0 = slump(0.08, 0.25); yield* hall(o1, () => marklyft(o1, l1), (s) => s > s0); continue; }
          yield* hall(o1, () => marklyft(o1, 0), (s) => s > (0.35 + 0.5 * tr) * vila1 * (U.upp < 0.85 ? 0.35 : 1) + (i === antal ? 0.35 : 0));
          if (brytTredje(o1)) break;
          // (släpper och ställer sig upp mitt i, skakar loss, och tar om greppet)
          if ((i === om || U.slapper) && i < antal) { const fr = t; const skak = () => star(o1, SKAK, Math.max(0, t - fr - 0.7)); o1.blick = null; yield* blanda(o1, skak, 0.9); { const stund = U.slapper ? slump(2.2, 5) : slump(1.7, 2.6); yield* hall(o1, skak, () => t - fr > stund || brytTredje(o1)); } if (brytTredje(o1)) break; yield* blanda(o1, () => marklyft(o1, 0), 1.1); yield* greppa(); }
          if (i === fu) yield* FU.mark(o1, (u) => { TH.y = lyftHojd(o1, u); o1.P = marklyft(o1, u); }, () => marklyft(o1, 0), () => brytTredje(o1), duns);
        }
      }
      plats(o1, { x, z, vr: TR.vr }); o1.minNu = 'bas';
      fotter(o1);
      // händerna på knäna tills luften är tillbaka, några steg åt sidan, eller bara upp
      const sen = slump(); const vek = o1.k === 'dl' ? 0.55 : 0.36;
      if (o1.flas > 0.6 && sen < vek && !brytTredje(o1)) { yield* blanda(o1, () => hamtar(o1), 0.95); const lang = slump(1.8, 3.2); yield* hall(o1, () => hamtar(o1), (s) => s > lang || brytTredje(o1)); }
      yield* blanda(o1, () => star(o1), 1.05);
      if (sen > vek && sen < 0.88 && !brytTredje(o1)) yield* promenad(o1);
    }
    if (UT.lust(o1)) return;
    if (!bara && !SA.vem && !ST.vantad('spegel', o1) && PO.lust(o1) && !brytRunda(o1)) yield* PO.runda(o1, () => brytRunda(o1), () => brytTredje(o1)); else if (!brytTredje(o1)) yield* andas1(o1, bara);
  }
  // Hämtar andan efter övningen: kvar där hen är, eller så går hen därifrån och ställer sig någon annanstans.
  function* andas1(o1, kvar = null) {
    const S = !kvar && slump() < 0.5 && PA.viloplats(o1); if (S) { yield* PA.gar(o1, S.n, S); if (brytTredje(o1)) return; }
    yield* vilar(o1, slump(4, S ? 12 : 17), () => brytTredje(o1) || (!kvar && PA.sugen(o1) && fri(o1)));
  }

  // Vilar mellan seten: armarna i sidan, i kors eller hängande, lite åt gången och aldrig likadant två gånger, tittar på de
  // andra, och peppar när det är tungt.
  // (oftast hänger armarna, och då är händerna lediga för småsakerna)
  const VILOR = [HOFT, EN, KORS, HANG, AXLAR, SKAK]; const VTID = [[3.5, 6], [3.5, 7], [4.5, 8.5], [5, 9.5], [3, 3], [1.25, 1.25]];
  const viktat = (l) => { let r = slump(0, l.reduce((s, x) => s + x[1], 0)); for (const [n, v] of l) { r -= v; if (r <= 0) return n; } return l[l.length - 1][0]; };
  function* vilar(o1, tid, bryt = () => false) {
    const fran = t; let nu = null; let nyT = 0; let v0 = 0;
    const val = () => { const n = viktat(o1.satt.vilor.map((v, i) => [i, v]).filter(([i]) => i !== o1.gest && !(i > 3 && (o1.gest > 3 || o1.sma)) && (i < 5 || o1.flas > 0.5) && (i === 3 || !andra(o1).some((x) => x.gest === i)))); o1.gest = n; nu = VILOR[n]; if (nu === EN) o1.en = o1.tvM > 0 ? 1 : 0; v0 = t; nyT = t + slump(...VTID[n]); };
    const st = () => star(o1, nu, t - v0);
    val(); yield* blanda(o1, st, 0.85);
    while (t - fran < tid && !bryt()) {
      const tungt = (Bk.fas === 'fast' && Bk.pressar !== o1) || (SK.nu && SK.nu !== o1 && SK.antal >= 6 && SK.antal < 10);
      if (tungt && !o1.peppat && !HEJ.visas(o1)) {
        o1.peppat = true; o1.minNu = 'skratt'; o1.valV = Bk.fas === 'fast' ? Bk.pressar : SK.nu; o1.blick = huvudet(o1.valV); o1.valT = t + 3;
        yield* blanda(o1, () => star(o1, PEPP, 0), 0.4);
        const f = slump(7.6, 9) * o1.satt.kvick; yield* hall(o1, (s) => star(o1, PEPP, Math.max(0, Math.sin(s * f)) ** 0.8 * (0.75 + 0.25 * Math.sin(s * 2.3))), (s) => s > 2.1);
        o1.minNu = 'bas'; nu = HOFT; o1.gest = 0; nyT = t + 3; yield* blanda(o1, st, 0.7);
      }
      if (!tungt) o1.peppat = false;
      // (kroppen efter blicken, med händerna där de är)
      const vr = nu === AXLAR || nu === SKAK || SK.nu === o1 || o1.var === 'pass' ? null : vandTill(o1);
      if (vr != null) { const m = !HEJ.visas(o1) && o1.valV; const v1 = v0; const arm = nu; yield* ga(o1, [[o1.x, o1.z]], vr, m && m.P ? huvudet(m) : MOT_EN, { arm, u: () => t - v1 }); continue; }
      if (t > nyT && !o1.sma) { val(); yield* blanda(o1, () => { tittaPa(o1); return st(); }, 0.95); }
      tittaPa(o1); if (PO.vem() && PO.vem() !== o1) o1.minNu = o1.valV === PO.vem() && PO.vem().pos ? 'skratt' : 'bas'; o1.P = st(); yield;
    }
    if (o1.minNu === 'skratt') o1.minNu = 'bas';
    o1.gest = -1;
    yield* blanda(o1, () => star(o1), 0.45);
  }

  // Skulden: motvilligt till mattan, tio tunga, och sedan åt sidan för att hämta andan (rum-gym-tungt.js).
  const TU = tungt({
    THREE, V, E, varld, lerp, mjuk, kl, sp, MA, STAR_Z, BENEN, scen, v, tex, kast, slump, golv, golvY: (S) => golv(S.x, S.z), nu: () => t, dt: () => dt, blanda, hall, huk, star, staende, andas,
    plats: (o1) => { const [x, z] = lokalt(MA, 0, STAR_Z); plats(o1, { x, z, vr: 0 }); },
    antal: (i) => { SK.antal = i; handelse('tio', i); }, klar: (o1) => handelse('klar', o1.vem), avbryt: () => SK.avbryt, fusk: () => FU,
  });
  for (const o1 of folk) TU.ny(o1);
  // Fusket (rum-gym-fusk.js)
  const FU = fusk({ THREE, V, E, folk, nu: () => t, dt: () => dt, slump, stilla: o.calm || o.frys != null, huvudet, hall, blanda, TU });
  // Småsakerna (rum-gym-sma.js)
  const SM = smasaker({ THREE, V, E, handQ, sp, slump, folk, nu: () => t });
  // Det de gör ihop: hejar runt mattan och lyfter er stång (rum-gym-ihop.js)
  const IH = ihop({
    jympa: () => JY.pagar(), V, E, ur, folk, SK, L, MATT, slump, nu: () => t, stilla: o.calm || o.frys != null, blanda, hall, ga, vandra, rang, star, hamtar, huvudet, MOT_EN, marklyft, lyftHojd, laddar, plats, BORTA, armar: { HANG, HOFT, KORS, EN, PEPP, APPLAD },
    vilar: (...x) => vilar(...x), slapp: (o1) => { if (TR.vem === o1) TR.vem = null; }, sover: () => SO.somnig(), kamera: () => kameran(), tavlan: () => tavlan(), knapparna: () => knapparna(), duns: (x) => duns(x), fusk: () => FU, vidTavlan: () => vidTavlan(),
  });
  // Rundorna, spegeln och poserna (rum-gym-poser.js)
  const PO = poser({ THREE, V, E, ur, handQ, sp, slump, folk, nu: () => t, MATT, IH, SM, blanda, hall, ga, star, huvudet, hoften, hangande, andasTill, MOT_EN, armar: { HANG, HOFT, KORS, SKAK, AXLAR }, vilar: (...x) => vilar(...x), stilla: o.calm || o.frys != null, pagar: () => OV.pagar() || BRAK.pagar(), slapp: (o1) => { if (TR.vem === o1) TR.vem = null; } });
  for (const o1 of folk) PO.ny(o1);
  // Klicken på gänget (rum-gym-klick.js), och hur den man väljer visar upp sig (rum-gym-visar.js)
  const HEJ = klicken({
    THREE, V, E, v, kam, MOT_EN, huvudet, folk, sp, ur, varld, armarna, hoften, PO, calm: o.calm, nu: () => t,
    pamattan: (o1) => SK.nu === o1 && o1.var === 'matta', nere: (o1) => Boolean(o1.nere), haller: (o1) => OV.haller(o1), upptagen: (o1) => BRAK.upptagen(o1) || Boolean(o1.lutar), slapper: (o1) => Bk.passar === o1 && Bk.redo && Bk.fas === 'pressar',
  });
  // Övningarna utöver bänken, marklyftet (rum-gym-ovningar.js)
  const OV = ovningar({
    THREE, V, E, ur, varld, sp, slump, nu: () => t, dt: () => dt, L, MATT, TR, MA, TH, folk, SK, blanda, hall, ga, star, plats, golv, under: (x, z, vr) => IS.under(x, z, vr, golv), lokalt, andas, andasTill, staende, boj, knabak, BAK, marklyft, lyftHojd, GOLV_Y, huvudet, handQ,
    bryt: (o1) => (o1 ? brytTredje(o1) : IH.bryt()), vag: IH.vag, fritt: IH.fritt, langt: IH.langt, HEJA: IH.NAT.heja, punkt: (n) => IH.NAT.noder[n], duns: (x) => duns(x), vilaBank: (s) => { Bk.vila = t + s; }, armar: { HANG, HOFT, KORS, EN, PEPP, APPLAD },
    prova: () => prova, takt: (...x) => MU.takt(...x), upplagg: (...x) => PA.upplagg(...x), boxar: () => Boolean(SA.vem) || UT.tar('sack') || UT.kudden(), slutar: () => ST.parSlut(), vantad: (n, o1) => ST.vantad(n, o1), fusk: () => FU,
  });
  let prova = null; // (?rum-gym-prov: den övning som ska göras)
  // Halvbråken (rum-gym-brak.js)
  const BRAK = brak({
    V, E, THREE, v, folk, Bk, MATT, slump, nu: () => t, dt: () => dt, sp, varld, ur, armarna, kopia, hoften, hangande, svang, blanda, hall, star, ga, huvudet, MOT_EN, golv, under: (x, z, vr) => IS.under(x, z, vr, golv), andas, IH, SM, HEJ, TU, OV,
    stilla: o.calm || o.frys != null, slapp: (o1) => { if (TR.vem === o1) TR.vem = null; }, slutar: () => ST.brakSlut(), nagon: () => ST.nagon(),
  });
  // Boxningssäcken (rum-gym-sack.js)
  const SA = sacken({
    THREE, V, E, v, L, MATT, folk, varld, golv, lokalt, sp, slump, handQ, huvudet, stilla: o.calm || o.frys != null, nu: () => t, dt: () => dt, blanda, hall, ga, star, TU, MOT_EN, andas,
    vag: (...x) => vagen(...x), smack: (x) => smack(x), fusk: () => FU, musik: () => MU,
  });
  // Stationerna man kan skicka någon till (rum-gym-station.js)
  const ST = stationer({ THREE, V, L, MATT, folk, nu: () => t, golv, lokalt, SK, Bk, IH, OV, PO, SA, BRAK, slut: () => UT.paMattan(), slutar: () => UT.vem(), upptagen: (n) => UT.tar(n), calm: o.calm, andrad: () => knapparna() });
  // Dit hen blev skickad: två omgångar, och framför spegeln, vid säcken och i bänken en.
  function* trana(o1) {
    const n = o1.vill; o1.vill = null; o1.bad = n; o1.blick = null; if (o1.var !== { platt: 'tredje', rep: 'rep' }[n]) o1.var = 'runda'; // (den kortaste vägen i nätet)
    if (n === 'bank') yield* pressa(o1);
    else if (n === 'sack') yield* boxas(o1);
    else if (n === 'spegel') yield* PO.runda(o1, () => brytRunda(o1), () => brytTredje(o1), true);
    else if (n === 'hantlar') yield* medHantlar(o1, true);
    else if (arFram(n)) yield* FR.visar(o1, () => brytTredje(o1));
    else for (let i = 0; i < 2 && !brytTredje(o1) && !UT.lust(o1); i++) yield* (n === 'matta' ? situps(o1) : tredje(o1, n));
    // (kom skulden eller stången emellan innan hen var framme går hen dit efteråt)
    if (!o1.vill && !arFram(n) && ST.mot.get(o1) === n && (SK.nu === o1 || IH.bryt())) o1.vill = n;
    o1.bad = o1.gor = null;
  }
  function* situps(o1) {
    if (TR.vem === o1) TR.vem = null; o1.gor = 'matta'; yield* OV.ensam(o1, () => brytTredje(o1)); if (!brytTredje(o1)) yield* vilar(o1, slump(4, 7), () => brytTredje(o1)); o1.gor = null;
  }
  // Sömnen (rum-gym-somn.js)
  const SO = somn({
    THREE, V, E, MATT, folk, SK, Bk, TR, St, sp, handQ, slump, golv, lokalt, blanda, hall, ga, star, andas, marklyft, plats, TU, SA, IH, BORTA, scen, kast, satterSig, reserSig, laggerSig, kommerUpp, stilla: o.calm || o.frys != null, MOT_EN, nu: () => t, dt: () => dt,
    natt: () => Boolean(o.somn && o.somn()), skickad: () => ST.nagon(), musik: () => LJUD.hors(), vilar: (...x) => vilar(...x), slapp: (o1) => { if (TR.vem === o1) TR.vem = null; },
  });
  // Den som är helt slut (rum-gym-slut.js)
  const UT = utmattad({
    THREE, V, E, folk, SK, MATT, slump, nu: () => t, dt: () => dt, sp, varld, ur, lokalt, golv, andas, kopia, mix, armarna, hangande, blanda, hall, ga, star, huk, STAR_Z, kommerUpp, plats, IH, TU, OV, BRAK, natt: () => SO.somnig(),
    vilar: (...x) => vilar(...x), flyttar: (o1) => flyttar(o1), vantad: (o1, n) => Boolean(o1.vill) || (n ? ST.vantad(n, o1) : false), stilla: o.calm || o.frys != null, slapp: (o1) => { if (TR.vem === o1) TR.vem = null; },
    handQ, QA: (a, v1) => new THREE.Quaternion().setFromAxisAngle(a, v1), SO, SA, TR, TH, Bk, BORTA, sitter, satterSig, reserSig,
    // (den som är slut har bänken för sig själv: då är det ingens tur)
    bankTom: (ja) => { Bk.vila = PA.T.tomT = ja ? Infinity : t + slump(1, 5); },
  });
  // Turordningen, uppläggen, ärendena och platserna där man vilar (rum-gym-pass.js)
  const PA = passet({
    V, folk, nu: () => t, slump, SK, Bk, MATT, IH, blanda, hall, ga, star, staende, huvudet, ur, andas, andasTill, MOT_EN, tittaPa, stilla: o.calm || o.frys != null, armar: { HANG, HOFT, KORS, EN },
    SM: () => SM, extra: (o1) => (MU.gillar(o1) ? (slump() < 0.5 ? 1 : 2) : 0), tredje: () => TR.vem, boxar: () => Boolean(SA.vem), bollen: () => OV.PR.vad === 'boll', vilar: (...x) => vilar(...x), slapp: (o1) => { if (TR.vem === o1) TR.vem = null; },
  });
  // Fram till kameran (rum-gym-fram.js)
  const FR = framtill({
    V, ur, sp, slump, folk, nu: () => t, MATT, IH, SK, BRAK, PO, ST, HEJ, blanda, hall, ga, star, hoften, MOT_EN, armar: { HOFT, KORS }, stilla: o.calm || o.frys != null, vilar: (...x) => vilar(...x), gar: PA.gar, slapp: (o1) => { if (TR.vem === o1) TR.vem = null; },
    vy: () => ({ tg: halva(0, 0), a: W / H, v: SV.mal }), viloplats: (o1) => PA.viloplats(o1, ['vilaH', 'vilaF', 'andan', 'hejaH', 'hejaV', 'brakV', 'brakH', 'sten', 'horn', 'h2']),
  });
  // Hantlarna (rum-gym-hantlar.js)
  const HA = hantlarna({
    THREE, V, E, ur, varld, sp, slump, nu: () => t, dt: () => dt, L, MATT, folk, SK, IH, blanda, hall, ga, star, plats, golv, lokalt, andas, andasTill, boj, laddar, tittaPa, duns: (x) => duns(x), bryt: (o1) => brytTredje(o1),
    stilla: o.calm || o.frys != null, natt: () => SO.somnig(), vantad: (n, o1) => ST.vantad(n, o1), upptaget: () => Boolean(OV.pagar() || BRAK.pagar() || UT.vem()), upplagg: (...x) => PA.upplagg(...x), lott: (l) => PA.lott(l), form: (o1, n) => PA.form(o1, n),
  });
  // Musiken ur stereon (rum-gym-musik.js)
  const MU = musiken({
    THREE, V, E, v, folk, sp, slump, nu: () => t, dt: () => dt, LJ: LJUD, SM, TU, MATT, MOT_EN, HANG, kopia, handQ, staende, star, hall, blanda, ga, huvudet, stilla: o.calm || o.frys != null, vag: IH.vag,
    // (håller i stången bakom bänken medan den andra lägger sig till rätta eller pressar)
    haller: (o1) => Bk.passar === o1 && Bk.redo && ['pa vag', 'ligger', 'av', 'pressar'].includes(Bk.fas), vantarVid: (o1) => Bk.passar === o1 && Bk.redo && ['pa vag', 'ligger'].includes(Bk.fas),
    brattom: () => IH.bryt() || BRAK.pagar() || SO.somnig() || ST.nagon(), sacken: () => Boolean(SA.vem) || UT.tar('sack'), fritt: IH.fritt, avbryt: (o1) => SK.nu === o1 || IH.bryt() || SO.somnig() || flyttar(o1),
    *bort(o1) { const S = PA.viloplats(o1); if (S) yield* PA.gar(o1, S.n, S); },
  });
  // Jympapasset (rum-gym-jympa.js)
  const JY = jympan({
    THREE, V, E, folk, sp, slump, nu: () => t, dt: () => dt, MU, SM, varld, ur, handQ, andas, paGolvet, APPLAD, star, hall, blanda, ga, huvudet, MOT_EN, vag: IH.vag, slapp: (o1) => { if (TR.vem === o1) TR.vem = null; },
    bryt: () => IH.kallad() || SO.somnig() || ST.nagon() || folk.some((x) => x.klickt), lugnt: () => !IH.kallad() && !BRAK.pagar() && !SO.somnig() && !UT.vem() && !SA.vem && !ST.nagon() && !MU.vem() && !Bk.redo && !OV.pagar(),
    *bort(o1) { const S = PA.viloplats(o1); if (S) yield* PA.gar(o1, S.n, S); },
  });
  // Rekordet i bänken (rum-gym-rekord.js), och stången: ut är där låset slutar
  const BANKENS = lastat([[20, 10], [25, 5], [15, 15, 5], [20, 20], [25, 10, 5], [15, 10], [20, 15, 10], [25, 20]]); const stangB = L.stang(BANKENS, 170, 98);
  const RK = rekordet({
    THREE, V, folk, sp, slump, nu: () => t, dt: () => dt, MU, SM, Bk, St, B, L: { ror: L.ror, los: { ...L.losa(15), ut: 98 + 5 + BANKENS.reduce((s, kg) => s + L.SKIVOR[kg][3] + 0.8, 0) + 5.5 } }, stilla: o.calm || o.frys != null, ur, kopia, handQ, staende, star, HANG, HOFT, PEPP, hall, blanda, ga, huvudet, lokalt, ligger,
    vag: IH.vag, slapp: (o1) => { if (TR.vem === o1) TR.vem = null; }, avbryt: (o1) => SK.nu === o1 || IH.bryt() || SO.somnig(), utslagen: () => Boolean(UT.vem()), klang: () => duns(0.35),
    lugnt: () => !IH.bryt() && !BRAK.pagar() && !SO.somnig() && !UT.vem() && !ST.nagon() && !MU.vem(),
    *bort(o1) { const S = PA.viloplats(o1); if (S) yield* PA.gar(o1, S.n, S); },
  });
  function* medHantlar(o1, bara = false) { if (TR.vem === o1) TR.vem = null; yield* HA.tranar(o1, bara); if (!brytTredje(o1) && !UT.lust(o1)) yield* andas1(o1, bara ? 'hantlar' : null); }
  function* betala(o1) {
    // (ångrat redan innan hen har gått)
    if (SK.avbryt) { SK.nu = null; SK.antal = 0; return; }
    o1.blick = null; SK.antal = 0; o1.motvillig = true;
    const [x, z] = lokalt(MA, 0, STAR_Z);
    yield* ga(o1, [...vagen(o1, 'matta'), [x, z]], 0);
    o1.var = 'matta';
    yield* TU.betala(o1);
    o1.motvillig = false; o1.senast = t + 20;
    SK.nu = null; SK.antal = 0; SK.fri = t + 1.2;
    if ((o1.slut > 0.4 || SK.ko.length) && !IH.samling() && IH.fritt(o1, 'andan')) { const S = MATT.andan; yield* ga(o1, [[S.x, S.z]], S.vr); const fr = t; yield* TU.andan(o1, slump(8, 11), () => SK.nu === o1 || flyttar(o1) || (IH.bryt() && t - fr > 4)); }
  }

  // Vägarna: ut från där man är och vidare. runt: från bänkens fotända runt till pallen, fran: från pallen bakom allt till
  // den tredje platsen, fram: därifrån till bänken.
  function vagen(o1, till) {
    const W = MATT.vag; const bak = (l) => [...l].reverse(); const fr = o1.var || 'vila';
    if (TR.vem === o1 && till !== 'tredje') TR.vem = null;
    if ((/^(heja|lyft|brak|rep|mattan|sack|handskar|spegel|runda)/.test(fr) || /^(sack|handskar)/.test(till)) && IH.NAT.noder[till]) return IH.vag(o1, till);
    const T = {
      'bank>pass': W.runt, 'bank>tredje': bak(W.fram),
      'pass>tredje': W.fran, 'pass>bank': W.vanster, 'pass>matta': W.hit,
      'tredje>bank': W.fram, 'tredje>pass': bak(W.fran), 'tredje>matta': W.bredvid,
      'vila>pass': W.runt.slice(1), 'vila>tredje': bak(W.fram),
      'matta>bank': W.framfor, 'matta>pass': bak(W.vanster), 'matta>tredje': bak(W.bredvid),
    };
    const vag = T[`${fr}>${till}`] || [];
    // (ibland en annan väg, och aldrig precis samma)
    return vag.length && IH.NAT.noder[till] && !o.calm && o.frys == null && SK.nu !== o1 && !o1.brad && slump() < 0.5 ? IH.vag(o1, till) : IH.vingla(o1, vag);
  }

  // Till boxningssäcken i stället för stången. Kallas hen till mattan slutar hen på en gång, men är det bara hens tur i
  // bänken får den vänta tills det har blivit något av det. Sedan bredvid mattan med händerna på knäna.
  function* boxas(o1) {
    yield* SA.boxar(o1, () => SK.nu === o1 || IH.bryt() || SO.somnig() || flyttar(o1), () => brytTredje(o1));
    if (brytTredje(o1) || (OV.pagar() && tillTredje(o1))) return;
    // (vilar bredvid mattan, eller vid bänken om någon är där: inte kvar vid spiken, mitt framför tavlan)
    const [n, S] = [['andan', MATT.andan], ['vilaF', MATT.vila[1]], ['vilaH', MATT.vila[0]]].find(([k]) => IH.fritt(o1, k)) || []; if (!n) return;
    yield* ga(o1, [...vagen(o1, n), [S.x, S.z]], S.vr); o1.var = n === 'andan' ? 'hejaV' : 'vila';
    if (o1.flas > 0.35 && !brytTredje(o1)) { yield* blanda(o1, () => hamtar(o1), 0.95); const lang = slump(2.2, 3.8); yield* hall(o1, () => hamtar(o1), (s) => s > lang || brytTredje(o1)); yield* blanda(o1, () => star(o1), 1.05); }
    if (!brytTredje(o1)) yield* vilar(o1, slump(6, 11), () => brytTredje(o1));
  }
  // Behövs hen vid bänken den närmaste stunden? Annars gör hen vad hen vill.
  const fri = (o1) => !PA.stannar(o1) && (OV.pagar() || !naste() || PA.tomt() || (Bk.pressar && !(utanPass() && passare() === o1) && (naste() !== o1 || tidigt())));
  const tillTredje = (o1) => !PO.upptagen(o1) && OV.valbara(o1).length > 0 && (!TR.vem || TR.vem === o1) && fri(o1);
  // (lyss: någon står och pratar med hen just nu)
  const nytt = (o1) => !(o1.lyss > t) && (tillTredje(o1) || (fri(o1) && (PA.sugen(o1) || HA.lust(o1))));
  // Vad det blir: oftast en övning, ibland spegeln, säcken eller mattan, och ibland något helt annat.
  const situpsT = new Map();
  function* nagot(o1) {
    const l = [];
    if (tillTredje(o1)) {
      l.push(['tredje', 1]);
      if (!SA.vem && !ST.vantad('spegel', o1) && PO.lust(o1)) l.push(['spegel', 1.5]);
      if (!PO.vem() && !OV.pagar() && !ST.vantad('sack', o1) && !UT.tar('sack') && SA.lust(o1)) l.push(['sack', 1.4]);
    }
    if (!o.calm && o.frys == null && ST.kan(o1, 'matta') && !SK.nu && !SK.ko.length && !UT.paMattan() && t > (situpsT.get(o1) ?? 20)) l.push(['situps', 0.3]);
    if (fri(o1) && HA.lust(o1)) l.push(['hantlar', 1.3]);
    if (PA.sugen(o1)) l.push(['arende', 1.8]);
    const vad = l.length ? PA.lott(l) : null;
    if (vad === 'tredje') yield* tredje(o1);
    else if (vad === 'hantlar') yield* medHantlar(o1);
    else if (vad === 'spegel') yield* PO.runda(o1, () => brytRunda(o1), () => brytTredje(o1));
    else if (vad === 'sack') yield* boxas(o1);
    else if (vad === 'situps') { situpsT.set(o1, t + slump(100, 240)); yield* situps(o1); const S = !brytTredje(o1) && PA.viloplats(o1); if (S) yield* PA.gar(o1, S.n, S); }
    else if (vad === 'arende') yield* PA.arende(o1, () => brytTredje(o1));
  }
  // (står kvar intill bänken, som efter hejandet, när någon annan är på tur: då flyttar hen på sig)
  // (eller i gången för den som bär en skiva)
  const ivagen = (o1) => { const n = IH.NAT.noder.bank; return RK.iGangen(o1) || ledig() && !IH.bryt() && !o1.vill && naste() !== o1 && Math.hypot(o1.x - n[0], o1.z - n[1]) < 104; };
  function* liv(o1) {
    for (;;) {
      if (SK.nu === o1) yield* betala(o1);
      else if (IH.lyfts(o1)) yield* IH.lyfter(o1);
      else if (IH.hejas(o1)) yield* IH.hejar(o1);
      else if (JY.med(o1)) yield* JY.gor(o1);
      else if (OV.iPar(o1)) yield* OV.par(o1);
      else if (IH.vantar(o1)) yield* vilar(o1, 6, () => SK.nu === o1 || !IH.vantar(o1));
      else if (BRAK.med(o1)) { o1.brad = true; yield* BRAK.brakar(o1); o1.brad = false; }
      else if (SO.somnig()) yield* SO.sov(o1);
      else if (MU.vill(o1)) yield* MU.tillStereon(o1);
      else if (o1.vill && ST.kan(o1)) yield* trana(o1);
      else if (ST.ivagen(o1) && ST.plats(o1)) { const { n, S } = ST.plats(o1); if (TR.vem === o1) TR.vem = null; yield* ga(o1, [...IH.vag(o1, n), [S.x, S.z]], S.vr); o1.var = 'runda'; }
      else if (o1.vill) yield* vilar(o1, 4, () => SK.nu === o1 || IH.bryt() || !o1.vill || ST.kan(o1) || ST.ivagen(o1));
      else if (FR.kvar(o1) && !brytTredje(o1)) yield* FR.hem(o1, () => brytTredje(o1));
      else if (UT.lust(o1)) yield* UT.ligger(o1, () => brytTredje(o1));
      else if (RK.hejas(o1)) yield* RK.hejar(o1);
      else if (RK.plockar(o1)) yield* RK.plocka(o1);
      else if (MU.vantar(o1)) yield* vilar(o1, 6, () => SK.nu === o1 || IH.bryt() || flyttar(o1) || !MU.vantar(o1) || (utanPass() && passare() === o1));
      else if (ledig() && naste() === o1 && IH.fritt(o1, 'bank')) yield* pressa(o1);
      else if (utanPass() && passare() === o1) yield* passa(o1);
      // (den som står på tur väntar vid bänken när setet är nästan slut)
      else if (nytt(o1)) yield* nagot(o1);
      else if ((o1.var === 'bank' && naste() !== o1) || ivagen(o1)) {
        { const S = !o.calm && o.frys == null && PA.viloplats(o1); if (S) { yield* PA.gar(o1, S.n, S); continue; } }
        // (upp från bänken och ur vägen för nästa, till den plats där det är tommast)
        // (också där någon är på väg att gå förbi eller ställa sig)
        const tomt = (S) => Math.min(...andra(o1).flatMap((x) => [[x.x, x.z], ...(x.mal ? [x.mal] : []), ...(x.vart ? [1, 2, 3, 4, 5, 6].map((u) => { const p = x.vart(u); return [p.x, p.z]; }) : [])]).map(([x, z]) => Math.hypot(x - S.x, z - S.z)));
        const [A, C] = MATT.vila; const S = tomt(A) > 130 || tomt(A) > tomt(C) ? A : C; if (tomt(S) < 100) { yield* vilar(o1, 1.5, () => SK.nu === o1 || IH.bryt()); continue; } vagen(o1, 'vila'); yield* ga(o1, [[S.x, S.z]], S.vr); o1.var = 'vila';
      } else yield* vilar(o1, slump(5, 9), () => SK.nu === o1 || IH.bryt() || SO.somnig() || OV.iPar(o1) || (ledig() && naste() === o1 && IH.fritt(o1, 'bank')) || (utanPass() && passare() === o1) || nytt(o1) || ivagen(o1) || flyttar(o1) || BRAK.med(o1) || UT.lust(o1) || MU.vill(o1) || RK.hejas(o1) || RK.plockar(o1));
      o1.direkt = false;
      yield;
    }
  }

  // ---------- början: de är redan i gång ----------

  function stangarna() {
    const [x, z] = lokalt(B, 0, St.z); stangB.position.set(x, St.y, z); stangB.rotation.set(0, B.vr, St.snett, 'YXZ'); RK.stall(stangB);
    IH.stall(); SA.stall();
    if (stangT) { const [x1, z1] = lokalt(TR, 0, TH.z); stangT.position.set(x1, golv(TR.x, TR.z) + TH.y, z1); stangT.rotation.set(0, TR.vr, 0); }
  }
  // (vem som ligger i bänken när man kommer in, och hur länge de har hållit på, är olika varje gång. Varannan gång är den tom, och då är de i gång med annat)
  const lever = !o.calm && o.frys == null; const forst = lever ? folk.map((x) => [slump(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : [DL, DT, DJ]; forst.forEach((x, i) => { x.senast = -3 + i; });
  if (lever && slump() < 0.5) PA.T.tomT = Bk.vila = slump(20, 90);
  for (const o1 of folk) { plats(o1, { ...MATT.vila[0], vr: 0 }); o1.direkt = true; o1.liv = liv(o1); o1.var = 'vila'; }
  // (är bänken tom står de var för sig någonstans)
  if (PA.tomt()) for (const o1 of folk) { const S = PA.viloplats(o1); if (S) { plats(o1, S); o1.var = 'runda'; } }
  for (const o1 of folk) o1.P = star(o1);

  let handelse = () => {};
  function steg(d) {
    dt = d; t += d;
    if (!SK.nu && SK.ko.length && t > SK.fri && !IH.lyfter1()) { SK.nu = SK.ko.shift(); SK.avbryt = false; }
    IH.steg(d); BRAK.steg(); SO.steg(d); MU.steg(d); if (!o.calm && o.frys == null) JY.steg();
    // (den som passar sist: händerna ska vara där stången är nu, inte där den var i förra bilden)
    for (const o1 of Bk.passar ? [...folk.filter((x) => x !== Bk.passar), Bk.passar] : folk) {
      o1.and += d * (0.24 + Math.max(0.46 * o1.flas, 0.86 * o1.slut)); const l0 = o1.lag + o1.hander; o1.lag = null; if (o1.andD > 0) { const s = Math.min(o1.andD, d * 2.6); o1.and += s; o1.andD -= s; }
      o1.liv.next(); o1.flasS += (o1.flas - o1.flasS) * (1 - Math.exp(-d * 3)); o1.lagT = l0 === o1.lag + o1.hander ? o1.lagT + d : 0; if (o1.lag !== 'sitter') o1.sbM = 0; o1.sb += kl(o1.sbM - o1.sb, -d / 1.5, d / 1.7); o1.sl += ((o1.sb < 0.1 ? o1.slM : 0) - o1.sl) * (1 - Math.exp(-d * 3.2)); if (!o.calm) SM.steg(o1, d); PO.steg(o1, d); o1.flas = Math.max(0, o1.flas - d * 0.045);
      TU.vila(o1, d, SK.nu === o1 && o1.var === 'matta'); folj(o1);
    }
    RK.steg(); OV.steg(d); SA.steg(d); TU.droppar(d, folk);
  }
  // (utan att rita: tiden går fort tills någon ligger i bänken och lyfter, eller till den fasta bilden)
  const spola = (s) => { for (let i = 0; i < s * 30; i++) steg(1 / 30); };
  spola(o.frys != null ? o.frys : lever ? slump(8, 50) : 9);

  // ---------- kameran och duken ----------

  // Bilder i sekunden och hur stor del av bildpunkterna (på bredden). Sextio, eftersom rummet bara är en bild
  // (rum-gym-lokal.js): gymmet är mycket lättare än affären och har sin egen takt. Hinner enheten inte med ritas det
  // först glesare och sedan färre gånger (kanna).
  const ORKAR = [[60, 1], [60, 0.78], [30, 1], [30, 0.78], [30, 0.6]];
  let ork = v.enkel() ? 3 : 0;
  let W = 0; let H = 0;
  // Vyn: över rummet, mot den för lyftet (l) och ner till mattan (m).
  const still = o.calm || o.frys != null; const NA = { id: null, mal: 0, f: IH.fjader(), syns: 0, sen: null }; // (affischen man går fram till)
  const STN = stereonara({ el, MATT, D3: L.stereo, LJ: LJUD, still, bild: () => { if (!pa) return; kameran(); bild(); } }); L.affischer.band.K = STN.K;
  // Krittavlan på nära håll (rum-gym-tavla-nara.js)
  vidTavlan = () => NA.id === 'tavla' && NA.mal === 1;
  const TAV = tavlanara({
    el, MATT, L, SK, NAMN: { DL: 'Laino', DT: 'Tejder', DJ: 'Dogge' }, framme: () => vidTavlan() && NA.f.x > 0.9, rita: () => { tavlan(); if (still) bild(); }, tryckt: () => pip(520, 0.05, 0.05),
    andrat(k, n) {
      o.spara(k, Math.sign(n), Math.abs(n)); IH.nyData();
      // (inget kvar att göra: hen går inte till mattan för det)
      if (!SK.data[k].kvar) { SK.ko = SK.ko.filter((x) => x.vem !== k); if (SK.nu && SK.nu.vem === k && SK.antal < 10) SK.avbryt = true; }
    },
  });
  L.affischer.tavla.K = TAV.K;
  const VYER = [MATT.kamera, MATT.lyft, MATT.nere]; const HOGA = [MATT.hog.kamera, MATT.hog.lyft, MATT.hog.nere]; const kamK = new THREE.PerspectiveCamera(30, 1, 10, 6000);
  // Och därifrån fram till affischen A (na: 0–1): lika många procent närmare hela vägen, annars rusar den fram på slutet.
  // v: åt vilket håll man har svept (SV), i radianer.
  const mellan = (f, l, m) => { const Y = W < H ? HOGA : VYER; return lerp(lerp(f(Y[0]), f(Y[1]), l), f(Y[2]), m); };
  // Halva höjden man ser, som tangens av vinkeln (det som ska synas är lika brett hur fönstret än ser ut: är det smalare
  // vidgas bilden)
  const halva = (l, m) => Math.tan((mellan((K) => K.fov, l, m) * DEG) / 2) * Math.max(1, (mellan((K) => K.minst, l, m) * H) / W);
  function vyn(k, l, m, A = null, na = 0, v = 0) {
    const a = W / H; const b = (f) => mellan(f, l, m);
    let tg = halva(l, m); let p = [0, 1, 2].map((i) => b((K) => K.p[i])); let mot = [0, 1, 2].map((i) => b((K) => K.m[i]));
    if (v) { const d = p[2] - mot[2]; mot = [p[0] + d * Math.sin(v), mot[1], p[2] - d * Math.cos(v)]; }
    if (A && na > 0) {
      const N = A.K; const tn = N.tg ? N.tg() : Math.tan((N.fov * DEG) / 2) * Math.max(1, N.minst / a); const d0 = p[2] - MATT.BAK; const d1 = N.p[2] - MATT.BAK;
      const u = na >= 1 ? 1 : (d0 - d0 * (d1 / d0) ** na) / (d0 - d1); tg *= (tn / tg) ** na; p = p.map((x, i) => lerp(x, N.p[i], u)); mot = mot.map((x, i) => lerp(x, N.m[i], u));
    }
    k.fov = (2 * Math.atan(tg)) / DEG; k.aspect = a; k.updateProjectionMatrix();
    // (framme vid stereon flyttas bilden åt sidan i stället för kameran, så att den stämmer överallt)
    if (A && A.K.mitt && na > 0) { const [x, y] = A.K.mitt(); const q = k.projectionMatrix.elements; q[8] += (na * q[0] * x) / A.K.D; q[9] += (na * q[5] * y) / A.K.D; k.projectionMatrixInverse.copy(k.projectionMatrix).invert(); }
    k.position.set(...p); k.lookAt(...mot); k.updateMatrixWorld();
  }
  function kameran() { vyn(kam, IH.KA.l.x, IH.KA.m.x, L.affischer[NA.id], NA.f.x, SV.v); MOT_EN.copy(kam.position); L.nere(IH.KA.m.x); }
  // Rummet dras åt sidorna (rum-gym-svep.js). Så långt ut man ser är detsamma hur smalt fönstret än är.
  // (räknat utan affischen man är framme vid, så att rummet är där man lämnade det när man går därifrån)
  const falt = () => halva(IH.KA.l.x, IH.KA.m.x) * (W / H);
  const SV = svepet(el, { stilla: still, falt, fritt: () => !NA.id, vrid: () => { ST.kvar(); kameran(); if (still) bild(); }, framme: () => knapparna(), tag: (ja) => el.classList.toggle('drar', ja),
    grans: () => Math.max(0, Math.atan(mellan((K) => K.kant, IH.KA.l.x, IH.KA.m.x)) - Math.atan(falt())) });
  function storlek() {
    const tvar = W >= H; W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight;
    if (tvar !== W >= H) SV.satt(W < H ? MATT.hog.start : 0); // (vriden till stående, eller tillbaka)
    STN.storlek(W, H); TAV.storlek(W, H); kameran(); SV.inom(); kameran();
    const pr = Math.min(2, devicePixelRatio || 1, Math.sqrt((LATT ? 1.4e6 : 2.9e6) / (W * H))) * ORKAR[ork][1];
    r.setPixelRatio(pr); r.setSize(W, H, false);
    L.storlek(r.domElement.width, r.domElement.height, W < H ? 104 * pr : 0);
    knapparna();
  }
  // Lamporna är släckta på natten, som lysröret i affären: ner från elva till midnatt och upp från sex till sju.
  let nattX = null;
  function natten() { const mal = o.natt ? kl(o.natt()) : 0; nattX = nattX == null || o.calm || o.frys != null ? mal : nattX + kl(mal - nattX, -dt / 2.5, dt / 2.5); L.natt(nattX); }
  function rita() {
    natten(); r.toneMappingExposure = L.exponering();
    stangarna(); L.tick(t);
    for (const o1 of folk) visa(o1);
    HA.visa(); skugga();
    L.mala(kam, ispegeln(), ork > 1 || !vidSpegeln());
  }
  // Det som kan synas i spegeln: vi själva
  // (varannan bild räcker när ingen står nära den)
  const vidSpegeln = () => folk.some((o1) => Math.hypot(o1.x - MATT.spegel.x, o1.z - MATT.BAK) < 400);
  const ispegeln = () => folk.map((o1) => { const h = o1.P.h; return [h.x, h.y + 0.35 * o1.F.torso, h.z, 175]; });
  // Det som skymmer ljuset nära en yta (klot i rum-gym-lokal.js): fötterna, bålen, huvudet och händerna, och skivorna.
  const kl1 = V(0, 0, 0);
  function skugga() {
    let n = 0; const satt = (p, rad) => L.klot(n++, p.x, p.y, p.z, rad);
    folk.forEach((o1, i) => o1.ben.forEach((b, j) => { FRAMAT.set(0, 0, 1).applyQuaternion(b.fot.quaternion); L.sula(2 * i + j, kl1.set(0, -8, 6).applyQuaternion(b.fot.quaternion).add(b.fot.position), kl(-Math.asin(kl(FRAMAT.y, -1, 1)), -1.2, 1.2), Math.atan2(FRAMAT.x, FRAMAT.z)); }));
    for (const o1 of folk) {
      const { P, F } = o1;
      for (const f of P.f) satt(kl1.set(0, -3, 8).applyQuaternion(f.q).add(f.p), 17);
      satt(kl1.copy(P.h), F.w * 0.86); satt(kl1.set(0, F.torso * 0.62, 0).applyQuaternion(P.q).add(P.h), F.w * 0.96);
      satt(huvudet(o1), F.head.rx * 0.95);
      for (const a of o1.Pa || P.a) satt(a.p, 8);
    }
    for (const s of stangT ? [stangB, stangT] : [stangB]) for (const q of [-1, 1]) satt(kl1.set(q * 122, 0, 0).applyQuaternion(s.quaternion).add(s.position), 25);
    SA.skugga(satt);
    const S = L.lagstang; const r2 = S.grupp.visible && S.last.length ? S.rad * 0.8 : 0; for (const q of [-1, 1]) for (const d of [0.25, 0.8]) satt(kl1.set(q * (S.halv + S.ut * d), -S.bojd, 0).add(S.grupp.position), r2);
  }

  // ---------- det man trycker på ----------

  const kn = {};
  const knapp = (id, gor) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gym-knapp'; b.dataset.gym = id; b.addEventListener('click', (e) => { e.stopPropagation(); gor(); }); el.append(b); kn[id] = b; return b; };
  // (tavlan räknar åt den som gör sina tio: ett tryck på den avbryter)
  knapp('avbryt', () => { if (SK.nu) tryckRad(SK.nu.vem); }).setAttribute('aria-label', 'Avbryt');
  knapp('klocka', () => tryckKlocka()).setAttribute('aria-label', 'Vilan mellan seten');
  knapp('stang', () => { pip(520, 0.05, 0.05); IH.tryck(); knapparna(); }).setAttribute('aria-label', 'Lyft stången tillsammans');
  // (trappan upp till gatan)
  if (o.upp) knapp('trappa', () => o.upp()).setAttribute('aria-label', 'Upp på gatan');
  // (stationerna: bara när någon är vald)
  for (const n of ST.NAMN) { const b = knapp(n, () => skicka(n)); b.classList.add('station'); b.hidden = true; b.setAttribute('aria-label', ST.etikett(n)); }
  const AFFISCH = { sm94: 'Affischen från SM i tyngdlyftning i Trelleborg 1994', ventura: 'Affischen mot steroider med Jesse Ventura från 1988', band: 'Stereon', tavla: 'Krittavlan' };
  for (const id of Object.keys(L.affischer)) { const b = knapp(id, () => tillAffisch(id)); b.classList.add('fram'); b.setAttribute('aria-label', AFFISCH[id]); b.addEventListener('pointerenter', () => L.forNara(id)); }
  // (framme vid en affisch är hela fönstret en knapp: tillbaka)
  const bort = knapp('bort', () => STN.bak() || franAffisch()); bort.classList.add('bort'); bort.hidden = true; bort.setAttribute('aria-label', 'Tillbaka');

  // Affischen man är framme vid (NA.id), eller på väg till eller ifrån (f, 0–1). syns: bilden från nära håll tonar fram när
  // den har kommit.
  function tillAffisch(id) {
    if (NA.mal) return;
    if (NA.f.x && NA.id !== id) { NA.sen = id; return; } // (på väg från en annan: när kameran är hemma)
    SV.stanna(); if (NA.id !== id) NA.syns = 0; NA.id = id; NA.mal = 1; NA.sen = null; HEJ.peka(null); ST.slapp(); knapparna(); if (o.lager) o.lager(franAffisch); if (id === 'band') STN.in(); if (id === 'tavla') { TAV.in(); if (L.tavla.skarp(true)) tavlan(); }
    if (document.activeElement === kn[id] || document.activeElement === document.body) bort.focus({ preventScroll: true });
    const l = L.hamtaNara(id); l.catch(() => {}); if (still) l.catch(() => {}).then(() => { if (NA.mal && NA.id === id) naraSteg(0, true); });
  }
  // nu: utan rörelse
  function franAffisch(nu = false) {
    if (!NA.mal) return false;
    const fokus = document.activeElement === bort;
    NA.mal = 0; NA.sen = null; if (o.lager) o.lager(null); if (NA.id === 'band') STN.ut(); if (NA.id === 'tavla') TAV.ut(); knapparna(); if (fokus) kn[NA.id].focus({ preventScroll: true });
    if (nu || still) { NA.f.x = NA.f.g = NA.f.v = 0; naraSteg(0, true); }
    return true;
  }
  function naraSteg(d, rita1 = false) {
    if (!NA.id) { if (!still) STN.steg(d, 0); return; }
    const x0 = NA.f.x; const s0 = NA.syns;
    if (still) { NA.f.x = NA.f.g = NA.mal; NA.syns = 1; } else { IH.dra(NA.f, NA.mal, d, NA.mal ? 5.2 : 5.6); if (L.naraKlar()) NA.syns = Math.min(1, NA.syns + d / 0.3); }
    const vands = !still && STN.steg(d, NA.id === 'band' ? NA.f.x : 0); if (x0 === NA.f.x && s0 === NA.syns && !rita1 && !vands) return;
    kameran(); L.nara(NA.f.x, NA.syns);
    if (!NA.mal && !NA.f.x) { NA.id = null; L.slappNara(); if (L.tavla.skarp(false)) tavlan(); if (NA.sen) tillAffisch(NA.sen); }
    if (still) bild();
  }

  // Gänget: klicket går till den som syns där, också framför tavlan (en capture-lyssnare, före knapparna). Med fingret
  // räknas en bit runt om också, men då inte på en knapp.
  const jag = () => { const k = o.vem && o.vem.jag(); return (k && folk.find((x) => x.vem === k)) || null; };
  const plats1 = (e) => { const b = el.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2]; };
  const mork = (e) => e.target.closest('.gym-morker');
  let typ = 'mouse'; let rorT = 0; let stillT = 0;
  function paFolk(e) {
    if (mork(e) || !e.detail || NA.mal) return;
    const b = e.target.closest('.gym-knapp'); const o1 = HEJ.under(...plats1(e), typ === 'mouse' || b ? 0 : 9);
    // (är någon vald hör golvet runt en station också dit)
    const ring = !o1 && ringVid(e); if (ring) { e.stopPropagation(); e.preventDefault(); skicka(ring); return; }
    if (!o1) { if (!b) { const var1 = ST.slapp(); if (o.vem && jag()) { o.vem.ingen(); HEJ.spegla(null); tavlan(); } else if (!var1) return; if (o.calm) bild(); } return; }
    e.stopPropagation(); e.preventDefault();
    const redan = ST.vald() === o1; const fore = sjalvT;
    if (jag() === o1 && (redan || SK.nu === o1 || SK.ko.includes(o1)) && sjalv(o1)) { if (sjalvT !== fore) { ST.slapp(); FR.glom(o1); } return; }
    if (!SO.vack(o1) && !FR.klick(o1)) HEJ.klick(o1);
    if (!redan) sjalvT = performance.now();
    if (o.vem && jag() !== o1 && o.vem.valj(o1.vem)) tavlan();
    if (!IH.KA.mal && !IH.KA.malL) ST.valj(o1);
    if (o.calm) stillaTecken(o1);
  }
  // Den man har valt nickar och går till stationen.
  function skicka(n) {
    const o1 = ST.vald(); if (!o1) return;
    pip(520, 0.05, 0.05); ST.skicka(o1, n); ST.slapp();
    if (!o.calm) { if (!o1.sover) HEJ.svara(o1, true); return; }
    // (utan rörelse: nästa bild är när hen är där)
    for (let i = 0; i < 70 && ST.mot.has(o1); i++) { spola(1); ST.steg(1); } spola(5); bild();
  }
  // Ett klick på dig själv när du redan är vald: till mattan och tio på skulden, som ett tryck på din rad (tryckRad), och
  // ett till ångrar. Inte det andra klicket i ett dubbelklick. → false: inget kvar att göra (eller precis klar), så det
  // blir ett tecken som vanligt.
  let sjalvT = -1e9;
  function sjalv(o1) {
    const ms = performance.now(); if (ms - sjalvT < 700) return true;
    const d = SK.data && SK.data[o1.vem]; if (!d || !d.kvar || (SK.nu === o1 && SK.antal >= 10)) return false;
    sjalvT = ms; const ja = tryckRad(o1.vem); if (!o.calm) HEJ.svara(o1, ja); return true;
  }
  // (utan rörelse: tecknet som en bild en stund, som i affären)
  function stillaTecken(o1) { const h = o1.klickt; if (!h) return; h.at = t - Math.min(1.1, (h.slut - h.at) / 2); h.slut = t + 9; bild(); clearTimeout(stillT); stillT = setTimeout(() => { for (const x of folk) x.klickt = null; bild(); }, 2300); }
  function markor(e) {
    typ = e.pointerType; if (o.calm || mork(e)) return;
    const ms = performance.now(); if (e.type === 'pointermove' && ms - rorT < 60) return; rorT = ms;
    const p = plats1(e); HEJ.spegla(jag(), ...p); if (typ === 'mouse') pekaPa(NA.mal ? null : HEJ.under(...p));
  }
  const pekaPa = (o1) => { HEJ.peka(o1); el.classList.toggle('pa-folk', Boolean(o1)); };
  const borta = () => pekaPa(null);
  const LYSSNA = [['click', paFolk], ['pointerdown', markor], ['pointermove', markor], ['pointerleave', borta]];
  for (const [n, f] of LYSSNA) el.addEventListener(n, f, true);
  // knapparna ligger över det de hör till i bilden
  function lagg(b, horn) {
    const q = horn.map((p) => p.clone().project(kamK)); const x = q.map((p) => (p.x + 1) / 2 * W); const y = q.map((p) => (1 - p.y) / 2 * H);
    Object.assign(b.style, { left: `${Math.min(...x)}px`, top: `${Math.min(...y)}px`, width: `${Math.max(...x) - Math.min(...x)}px`, height: `${Math.max(...y) - Math.min(...y)}px` });
  }
  // Stationen vars golv man tryckte på (minst 44 px högt, för fingret)
  const ringarna = {};
  function ringVid(e) {
    if (!ST.vald()) return null; const b = el.getBoundingClientRect(); const x = e.clientX - b.left; const y = e.clientY - b.top;
    let nast = null; for (const n of ST.NAMN) { const q = ringarna[n]; if (!q || !ST.syns(n)) continue; const l = Math.hypot((x - q.x) / q.w, (y - q.y) / q.h); if (l <= 1 && (!nast || l < nast.l)) nast = { n, l }; }
    return nast && nast.n;
  }
  // (en knapp med samma form som det den hör till: hörnen i ordning, och bara det som är i fönstret)
  function form(b, horn) {
    const q = horn.map((p) => p.project(kamK)).map((p) => [Math.min(W, Math.max(0, ((p.x + 1) / 2) * W)), Math.min(H, Math.max(0, ((1 - p.y) / 2) * H))]);
    const x = Math.min(...q.map((p) => p[0])); const y = Math.min(...q.map((p) => p[1])); const px = (a) => `${a.toFixed(1)}px`;
    Object.assign(b.style, { left: px(x), top: px(y), width: px(Math.max(...q.map((p) => p[0])) - x), height: px(Math.max(...q.map((p) => p[1])) - y), clipPath: `polygon(${q.map((p) => `${px(p[0] - x)} ${px(p[1] - y)}`).join(', ')})` });
  }
  function knapparna() {
    if (!W || !kn.bort) return;
    el.classList.toggle('dras', !NA.mal && SV.grans() > 0); // (handen som visar att rummet går att dra)
    kn.bort.hidden = !NA.mal; for (const [k, b] of Object.entries(kn)) if (k !== 'bort') b.classList.toggle('undan', Boolean(NA.mal));
    // (där de hamnar när kameran är framme, så att de inte flyttas medan den rör sig)
    vyn(kamK, IH.KA.malL, IH.KA.mal, null, 0, SV.mal);
    { const S = L.lagstang; const P = MATT.lagstang; const x = S.halv + S.ut; kn.stang.hidden = !IH.kanLyfta(); lagg(kn.stang, [[-x, 0], [x, 0], [-x, 2 * S.rad], [x, 2 * S.rad]].map(([a, b]) => V(P.x + a, b, P.z))); }
    if (kn.trappa) form(kn.trappa, trapphuset(MATT).kant.map((p) => V(...p)));
    for (const [id, A] of Object.entries(L.affischer)) lagg(kn[id], A.ruta);
    for (const n of ST.NAMN) {
      const b = kn[n]; b.hidden = !ST.syns(n); if (b.hidden) continue; lagg(b, ST.hel(n));
      const q = ST.ring(n).map((p) => p.project(kamK)); const x = q.map((p) => ((p.x + 1) / 2) * W); const y = q.map((p) => ((1 - p.y) / 2) * H); const [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
      ringarna[n] = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2 + 6, h: Math.max(22, (y1 - y0) / 2 + 4) };
    }
    lagg(kn.klocka, L.klocka.ruta());
    // (nära går man bara medan skulden står på tavlan, inte när den räknar)
    kn.tavla.hidden = !IH.skuld() || IH.nere() || Boolean(IH.KA.malL); kn.avbryt.hidden = !IH.nere() || !SK.nu || SK.antal >= 10; lagg(kn.avbryt, L.tavla.ruta(...L.tavla.hel));
    TAV.lagg();
  }
  function tavlan() { if (IH.skuld()) L.tavla.rita(SK.data, SK.streck, (jag() || {}).vem); knapparna(); }

  function pip(hz = 880, tid = 0.09, styrka = 0.12, om = 0) {
    try {
      ljud = ljud || new (window.AudioContext || window.webkitAudioContext)();
      if (ljud.state === 'suspended') ljud.resume();
      const a = ljud.createOscillator(); const g = ljud.createGain(); const s = ljud.currentTime + om;
      a.type = 'square'; a.frequency.value = hz; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(styrka, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + tid);
      a.connect(g).connect(ljud.destination); a.start(s); a.stop(s + tid + 0.02);
    } catch { /* utan ljud */ }
  }

  // skivor mot golvet eller mot varandra: en dov duns och lite klang
  function duns(x) {
    if (!ljud || ljud.state !== 'running') return;
    const s = ljud.currentTime; const ton = (typ, f0, f1, tid, st) => { const a = ljud.createOscillator(); const g = ljud.createGain(); a.type = typ; a.frequency.setValueAtTime(f0, s); a.frequency.exponentialRampToValueAtTime(f1, s + tid); g.gain.setValueAtTime(st * x, s); g.gain.exponentialRampToValueAtTime(0.0001, s + tid); a.connect(g).connect(ljud.destination); a.start(s); a.stop(s + tid + 0.02); };
    ton('sine', 118, 44, 0.32, 0.4); ton('triangle', 1480, 1390, 0.24, 0.035); ton('triangle', 2210, 2140, 0.16, 0.022);
  }

  // handsken mot säcken: dovt, med ett kort läderklatsch (x: hur hårt)
  function smack(x) {
    if (!ljud || ljud.state !== 'running') return;
    if (!brus) { brus = ljud.createBuffer(1, ljud.sampleRate * 0.12, ljud.sampleRate); const d = brus.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    const s = ljud.currentTime; const k = Math.min(1, x); const a = ljud.createOscillator(); const g = ljud.createGain(); a.type = 'sine'; a.frequency.setValueAtTime(150 - 40 * k, s); a.frequency.exponentialRampToValueAtTime(52, s + 0.16); g.gain.setValueAtTime(0.05 + 0.3 * k, s); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.2); a.connect(g).connect(ljud.destination); a.start(s); a.stop(s + 0.22);
    const b = ljud.createBufferSource(); const f = ljud.createBiquadFilter(); const h = ljud.createGain(); b.buffer = brus; f.type = 'bandpass'; f.frequency.value = 700 + 500 * (1 - k); f.Q.value = 0.7; h.gain.value = 0.05 + 0.13 * k; b.connect(f).connect(h).connect(ljud.destination); b.start(s);
  }

  // → om hen går till mattan (annars ångrade man sig)
  function tryckRad(k) {
    const d = SK.data && SK.data[k]; if (!d || !d.kvar) return false;
    const o1 = folk.find((x) => x.vem === k);
    pip(520, 0.05, 0.05);
    if (o.calm) { klarade(k); return true; }
    const nu1 = SK.nu === o1 && SK.antal < 10; let ja = true;
    if (nu1 && !SK.avbryt) { SK.avbryt = true; ja = false; } else if (nu1 && o1.var !== 'matta') SK.avbryt = false; // (ändå, innan hen är framme)
    else if (SK.ko.includes(o1)) { SK.ko = SK.ko.filter((x) => x !== o1); ja = false; } else SK.ko.push(o1);
    vila.slut = 0;
    return ja;
  }
  function klarade(k) {
    const x = SK.data && SK.data[k]; if (x && (!x.kvar || x.gjort >= MEST)) return; // (redan struket på tavlan)
    o.spara(k, 1);
    const in1 = () => { const d = SK.data && SK.data[k]; if (d) { d.gjort++; d.kvar = Math.max(0, d.kvar - 1); SK.data.tior++; } SK.streck = null; IH.nyData(); tavlan(); if (o.calm) bild(); };
    if (o.calm) in1(); else SK.streck = { vem: k, p: 0, fran: IH.skuld() ? t : Infinity, klart: in1 };
  }
  handelse = (vad, x) => { if (vad === 'tio') { pip(x === 10 ? 1180 : 760, x === 10 ? 0.22 : 0.06, 0.07); if (x === 10) IH.tionde(); } else if (vad === 'klar') klarade(x); };

  const VILA = 90;
  const vila = { slut: 0, pep: 0 };
  function tryckKlocka() { pip(980, 0.05, 0.07); vila.slut = vila.slut ? 0 : performance.now() + VILA * 1000; vila.pep = 0; if (o.calm) stillaKlocka(); }
  // (utan rörelse finns ingen slinga: bara klockan ritas om, en gång i sekunden)
  let stillaT = 0;
  function stillaKlocka() { clearTimeout(stillaT); bild(); if (vila.slut) stillaT = setTimeout(stillaKlocka, 1000); }
  function klockan() {
    const nu = performance.now();
    // (siffran på tavlan räcker när man är nere vid mattan)
    if (SK.nu && !IH.sedd(SK.nu) && (SK.antal || SK.nu.var === 'matta')) { L.klocka.satt(String(SK.antal)); return; }
    if (vila.slut) {
      const kvar = Math.ceil((vila.slut - nu) / 1000);
      if (kvar > 0) { L.klocka.satt(`${Math.floor(kvar / 60)}:${String(kvar % 60).padStart(2, '0')}`); return; }
      if (!vila.pep) { vila.pep = 1; for (const i of [0, 1, 2]) pip(1180, 0.16, 0.16, i * 0.3); if (navigator.vibrate) navigator.vibrate([220, 120, 220]); }
      if (nu - vila.slut < 3000) { L.klocka.satt('0:00', Math.floor((nu - vila.slut) / 300) % 2 === 1); return; }
      vila.slut = 0;
    }
    L.klocka.satt('1:30');
  }

  // ---------- slingan ----------

  let raf = 0; let sist = 0; let pa = false; let vaken = null;
  const tider = [];
  function bild() { klockan(); if (o.calm) ST.steg(0); rita(); }
  // (kommer varannan bild för sent i tre kvarts sekund går det ett steg ner, ORKAR)
  function kanna(ms, mal) {
    tider.push(ms); if (tider.length < 45) return;
    const m = tider.sort((a, b) => a - b)[22]; tider.length = 0;
    if (m > mal * 1.45 && ork < ORKAR.length - 1) { ork++; storlek(); }
  }
  // Strecket som dras, kameran och tavlan
  function vidare(d) {
    const mal0 = IH.KA.mal || IH.KA.malL; IH.vidare(d); if (!mal0 && (IH.KA.mal || IH.KA.malL)) SV.till(0); // (mattan och stången är i mitten)
    SV.steg(d); naraSteg(d); if (IH.KA.mal || IH.KA.malL) ST.slapp(); ST.steg(d);
    if (SK.streck && IH.skuld() && !TAV.drar()) { SK.streck.p = kl((t - SK.streck.fran) / 0.55); if (SK.streck.p >= 1) SK.streck.klart(); else if (SK.streck.p) L.tavla.rita(SK.data, SK.streck, (jag() || {}).vem); }
  }
  function slinga(ms) {
    if (!pa) return;
    raf = requestAnimationFrame(slinga);
    const mal = 1000 / ORKAR[ork][0];
    if (ms - sist < mal - 4) return;
    const d = Math.min(0.1, (ms - sist) / 1000);
    if (sist && ms - sist < 400) kanna(ms - sist, Math.max(mal, 16.7));
    sist = ms;
    steg(d); vidare(d);
    bild();
  }
  // Skärmen slocknar inte medan man ligger på golvet och vilar mellan seten.
  async function halls() { try { if (!vaken && navigator.wakeLock && document.visibilityState === 'visible') { vaken = await navigator.wakeLock.request('screen'); vaken.addEventListener('release', () => { vaken = null; }); if (!pa) vaken.release(); } } catch { /* utan */ } }
  const synlig = () => { if (pa) halls(); };

  // Skulden kommer när den är hämtad; det de andra har gjort också (hamta igen var tjugonde sekund).
  let hamtT = 0;
  async function hamta() {
    clearTimeout(hamtT);
    const d0 = forsta || o.data(); forsta = null;
    try { const d = await d0; if (!SK.streck && !TAV.drar()) { SK.data = skulden(d.rounds, d.gjort); IH.nyData(); tavlan(); if (pa && (o.calm || o.frys != null)) bild(); } } catch { /* tavlan står kvar som den var */ }
    if (pa && o.frys == null) hamtT = setTimeout(hamta, 20000);
  }

  L.klocka.satt('1:30'); STN.rita();
  addEventListener('resize', nyStorlek);
  let nyT = 0;
  function nyStorlek() { clearTimeout(nyT); nyT = setTimeout(() => { if (!pa && !o.calm && o.frys == null) return; storlek(); bild(); }, 120); }

  const prov = /[?&]rum-gym-prov\b/.test(location.search) ? { NA, SV, tillAffisch, franAffisch, naraSteg, OV, prova: (x) => { prova = x; }, fro: (x) => { fro = x; }, TH, visa1: visa, visa, tavlan, HEJ, SM, IH, PO, SA, TU, FU, ST, skicka, brytTredje, vidare, slump, rita, stanna: () => { pa = false; }, jag, THREE, folk, ga, plats, Bk, SK, TR, St, L, kam, r, scen, spola, steg, bild, storlek, tryckRad, get t() { return t; }, golv, MATT, vila, star, hamtar, sitter, ligger, vilor: { HANG, HOFT, EN, KORS, GNUGG, SKAK, AXLAR, PEPP, APPLAD } } : null;
  if (prov) window.__gym = Object.assign(prov, { FR, MOT_EN, BRAK, UT, SO, PA, STN, TAV, LJUD, HA, MU, JY, RK, hamta });

  const har = {
    // (i telefonen ser man sig om en gång när man kommer ner, från trappan bort till bänken: då syns det att rummet fortsätter åt sidorna.
    // Först ritas allt en gång i mörkret, så att inget behöver hämtas till grafikkortet mitt i ett svep)
    start() { pa = true; LJUD.tyst(false); storlek(); const G = W < H ? SV.grans() : 0; if (G) { for (const v of [G, 0]) { SV.satt(v); kameran(); rita(); } SV.satt(still ? MATT.hog.start : -0.75 * G); if (!still) SV.till(MATT.hog.start, 2.3); kameran(); knapparna(); } bild(); if (still) return; halls(); document.addEventListener('visibilitychange', synlig); raf = requestAnimationFrame(slinga); hamtT = setTimeout(hamta, 20000); L.forNere(); },
    // (Esc: från affischen tillbaka in i rummet, och annars → false)
    bak: () => STN.bak() || franAffisch(),
    // (pilarna: -1 åt vänster, 1 åt höger)
    titta: (n) => SV.titta(n),
    ut() {
      pa = false; cancelAnimationFrame(raf); clearTimeout(hamtT); clearTimeout(nyT); clearTimeout(stillaT);
      LJUD.tyst(true); STN.lamna(); TAV.lamna(); removeEventListener('resize', nyStorlek); document.removeEventListener('visibilitychange', synlig);
      if (vaken) vaken.release().catch(() => {});
      if (ljud) ljud.close().catch(() => {});
      clearTimeout(stillT); for (const [n, f] of LYSSNA) el.removeEventListener(n, f, true); SV.ut();
      for (const b of Object.values(kn)) b.remove();
    },
    // (när den svarta skärmen täcker: allt som bara gymmet använde lämnar grafikminnet)
    kasta() {
      L.slut();
      scen.traverse((x) => {
        if (x.isLight && x.shadow && x.shadow.map) x.shadow.dispose();
        if (x.geometry) x.geometry.dispose();
        for (const m of [x.material].flat()) if (m) { for (const y of Object.values(m)) if (y && y.isTexture && !delade.has(y)) y.dispose(); m.dispose(); }
      });
      for (const x of kast) x.dispose();
      r.renderLists.dispose();
    },
  };
  // (svarar tjänsten långsamt skrivs skulden på tavlan när den kommer; går bilden av rummet inte att hämta går man ut igen)
  try { await Promise.all([Promise.race([hamta(), new Promise((k) => setTimeout(k, 900))]), ...byggs, ...L.bygg(kam)]); } catch (fel) { har.ut(); har.kasta(); throw fel; }
  return har;
}
