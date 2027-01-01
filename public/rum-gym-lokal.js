// Gymmet AK Tretton, lokalen (rum-gym.js har gänget och det de gör): källaren bakom porten bredvid affären, som en
// tyngdlyftningsklubb på nittiotalet.
//
// Rummet står stilla, så det är ljussatt i förväg (scripts/rum/gym.mjs, en gång per vy) med lampornas mjuka skuggor och
// ljuset som studsar mellan väggarna och golvet, och ligger som en bild i public/rum/:
//   gym-dator.webp                   rummet, sett ur kameran (VY säger hur mycket av det som är med). Detsamma på alla
//                                    skärmar: i telefonen sveper man åt sidorna (rum-gym-svep.js)
//   gym-….-nere.webp                 samma rum nere vid mattan (hämtas när någon går dit). På vägen dit och tillbaka går
//                                    den ena bilden över i den andra (nere)
//   gym-….-sm94, -ventura.webp       väggen kring affischerna, från nära håll (naraVy, nara): hämtas när man går fram
//   gym-….-ljus.webp                 hur stor del av ljuset som kommer rakt från lamporna (det gänget skymmer)
// Här läggs bilden på de ytor som gänget kan stå bakom eller kasta skugga på (stomme), i ett enda ritanrop, och
// skuggorna räknas ovanpå: ur skuggkartan, och mjukt där fötter, kroppar och skivor är nära en yta (klot). Bara det som
// rör sig är riktiga saker med riktigt ljus: gänget, stängerna, säcken, kritan på tavlan, siffrorna och droppen.
//
// ÄNDRAS NÅGOT SOM STÅR STILL (stomme här, MATTEN i rum-gym.js, sakerna och ytorna i scripts/rum/gym-saker.js):
// kör node scripts/rum/gym.mjs, annars stämmer inte bilden med det som rör sig.
//
//   lokal(v, { MATT }) → löfte om { scen, stang, tavla, klocka, stereo, ovan, klot, tick, … }
//     v: verkstaden i rum-3d.js (gängets duk och byggare)
//     MATT: var allt står (MATTEN i rum-gym.js)
//     frys, stilla: en fast tid i sekunder (?rum-t), och utan rörelser: fönstret (rum-gym-fonster.js)
//     nere(m)                    hur långt ner mot mattan kameran är (0–1): bilden och ljuset följer med; hamtaNere() före
//     nara(id, m)                hur nära affischen id kameran är (0–1); hamtaNara(id) före, och slappNara() efteråt
//     affischer                  { id: { K: vyn på nära håll, ruta: hörnen } }
//     lagstang                   stången ni lastar tillsammans: visa(kg), glid(x), boj(cm), grupp
//     tavla.stor(text, forra)    en stor siffra i stället för skulden, med den förra bortsuddad under
//     tavla.rita(data, streck, jag)   krittavlan: { DL: { kvar, gjort } … }; streck { vem, p }: strecket som dras just nu;
//                                jag: den du är
//     klocka.satt(text, svag)    siffrorna
//     stereo                     det som rör sig på stereon (rum-gym-stereo.js)
//     klot(i, x, y, z, r)        något runt som skymmer ljuset nära en yta (i: vilket)
//     sula(i, p, lut, vr)        en skosula, för den smala skuggan precis där den möter golvet
//     natt(n), exponering()      hur släckta lamporna är (0–1, RumFolk.nattGrad), och hur ljust det tredimensionella ritas då
//     tick(t)                    droppen, de som går förbi fönstret och den trötta glödlampan

import { gatan } from './rum-gym-fonster.js';

import { spegelPlan, spegeln } from './rum-gym-spegel.js';
import { stereoStomme, stereo3d, naraVyn } from './rum-gym-stereo.js';
import { hogtiden, lappar, lappfil, framfor, DROPPEN } from './rum-gym-pynt.js';

const DEG = Math.PI / 180;
export const RAND = 178; // den svarta randen på väggen, i cm

// Hur mycket bilderna visar: halva bredden och halva höjden, som tangens av vinkeln från kamerans mitt. Större än det
// som syns i ett vanligt fönster, så att de räcker när fönstret är högre eller bredare och när man ser sig om åt sidorna
// (rum-gym-svep.js, kant i MATTEN). W: bildens bredd (högst 4096, mer tar inte alla grafikkort).
// -nere: vyn vid mattan (nere i MATTEN). -spegel: rummet i spegeln, sett från andra sidan glaset (rum-gym-spegel.js). exp: ljusare än rummet (0.8), som när ögat vänjer sig i en mörk vrå.
export const VY = { dator: { tw: 0.68, th: 0.42, W: 3944 }, 'dator-nere': { tw: 0.77, th: 0.42, W: 2860 }, 'dator-sm94': { tw: 0.86, th: 0.57, W: 2860, exp: 1.75 }, 'dator-ventura': { tw: 0.86, th: 0.57, W: 2860, exp: 1.85 }, 'dator-band': { tw: 0.6, th: 0.36, W: 3200, exp: 1.5 }, 'dator-tavla': { tw: 1.25, th: 1.03, W: 2600, exp: 1.1 }, 'dator-spegel': { tw: 0.26, th: 0.2, W: 1040 } };
// Affischerna man kan gå fram till, och vyn framför dem: rakt framifrån, med hela
// affischen och lite av väggen runt om. minst: så brett att affischen ryms på bredden också i telefonen.
// (band: stereon, där vyn sedan flyttas efter det man gör: rum-gym-stereo-nara.js)
// (tavla: krittavlan, där man stryker sina streck: rum-gym-tavla-nara.js. w, h: så mycket som ska rymmas, i cm, ner: så
// långt under tavlans mitt man tittar, för hyllan med kritorna, D: så långt från väggen)
export const NARA = ['sm94', 'ventura', 'band', 'tavla'];
export const TAVLAN = { w: 392, h: 376, ner: 4, D: 320 };
export function naraVy(MATT, id) {
  if (id === 'band') return naraVyn(MATT);
  if (id === 'tavla') { const y = MATT.tavla.y - TAVLAN.ner; return { fov: (2 * Math.atan(TAVLAN.h / 2 / TAVLAN.D)) / DEG, p: [MATT.tavla.x, y, MATT.BAK + TAVLAN.D], m: [MATT.tavla.x, y, MATT.BAK], minst: TAVLAN.w / TAVLAN.h }; }
  const A = MATT[id]; const D = 320; const h = (A.w / 0.7) * 0.625; const y = A.y - A.w * 0.03;
  return { fov: (2 * Math.atan(h / D)) / DEG, p: [A.x, y, MATT.BAK + D], m: [A.x, y, MATT.BAK], minst: (A.w * 0.55) / h };
}
export function bakKamera(THREE, MATT, namn) {
  const vy = VY[namn]; const id = NARA.find((x) => namn.endsWith(`-${x}`)); const K = id ? naraVy(MATT, id) : namn.endsWith('-nere') ? MATT.nere : MATT.kamera;
  const k = new THREE.PerspectiveCamera((2 * Math.atan(vy.th)) / DEG, vy.tw / vy.th, 10, 6000);
  k.position.set(...K.p); k.lookAt(...K.m);
  if (namn.endsWith('-spegel')) { const P = spegelPlan(THREE, MATT); k.position.copy(P.oga(k.position)); k.lookAt(P.C); }
  k.updateMatrixWorld();
  return k;
}

// Bilderna hämtas en gång, redan medan man går mot porten.
const hamtade = new Map();
function hamta(namn) {
  if (!hamtade.has(namn)) {
    const l = fetch(`rum/${namn}.webp`).then((r) => { if (!r.ok) throw new Error(`${namn}: ${r.status}`); return r.blob(); });
    l.catch(() => hamtade.delete(namn));
    hamtade.set(namn, l);
  }
  return hamtade.get(namn);
}
const iForvag = (namn) => { for (const n of [namn, lappfil(hogtiden(), namn)]) if (n) hamta(n).catch(() => {}); };
// Högtidspyntet till en bild (rum-gym-pynt.js), hämtat och uppackat i samma stund som den.
const pynten = new Map();
const lapp = (namn) => { if (!pynten.has(namn)) pynten.set(namn, lappar(hogtiden(), namn, hamta)); return pynten.get(namn); };
const taLapp = (namn) => { const l = lapp(namn); pynten.delete(namn); return l; };
// Uppackad till bildpunkter, vid sidan av allt annat. Den första gången är det gjort innan man är inne.
const uppackade = new Map();
function packaUpp(namn) {
  const l = uppackade.get(namn) || hamta(namn).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  uppackade.delete(namn);
  return l;
}
if (typeof innerHeight === 'number' && !globalThis.GYM_BAKAR) for (const n of ['gym-dator', 'gym-dator-ljus', 'gym-dator-spegel']) { const l = packaUpp(n); l.catch(() => uppackade.delete(n)); uppackade.set(n, l); lapp(n); }

// ---------- former ----------

// Svarvat runt y: [radie, höjd] utifrån och in, med skarpa kanter mellan delarna. uv: rakt uppifrån (texten på
// skivorna går att läsa från båda sidor).
export function svarv(THREE, profil, seg = 40) {
  const p = []; const n = []; const uv = []; const ix = []; const R = Math.max(...profil.map((q) => q[0]));
  for (let i = 0; i < profil.length - 1; i++) {
    const [r0, y0] = profil[i]; const [r1, y1] = profil[i + 1]; const l = Math.hypot(r1 - r0, y1 - y0) || 1;
    const nr = (y0 - y1) / l; const ny = (r1 - r0) / l; const b = p.length / 3;
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * 2 * Math.PI; const c = Math.cos(a); const s = Math.sin(a);
      for (const [r, y] of [[r0, y0], [r1, y1]]) { p.push(r * c, y, r * s); n.push(nr * c, ny, nr * s); uv.push(0.5 + ((y0 + y1 >= 0 ? 1 : -1) * 0.5 * r * c) / R, 0.5 - (0.5 * r * s) / R); }
      if (j < seg) { const q = b + j * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  return g;
}

// Skivorna: kilo → färg, textens färg, radie och tjocklek. Gummi med upphöjd kant, en försänkt ring och nav i stål.
// (50, 100 och 200 finns bara på stången ni lastar tillsammans)
export const SKIVOR = { 200: ['#d9cda6', '#1f1c17', 44, 10], 100: ['#8d9294', '#17181a', 44, 10], 50: ['#1c1c1f', '#f1ead6', 44, 10], 25: ['#97261f', '#f1ead6', 44, 10], 20: ['#1f4482', '#f1ead6', 44, 8.5], 15: ['#bd9423', '#1b1a17', 40, 8], 10: ['#356240', '#f1ead6', 34, 7], 5: ['#cfcab8', '#24221d', 25, 5.5] };
// Skivorna på en sida av stången ni lastar tillsammans, inifrån och ut: högst åtta stora och en liten. Blir det fler
// byts två lika mot en dubbelt så tung.
export function lastad(kg) {
  const v = Math.min(1600, Math.round(kg / 5) * 5); const liten = v % 25; const ut = Array((v - liten) / 25).fill(25);
  while (ut.length > 8) { ut.sort((x, y) => x - y); const i = ut.findIndex((x, j) => x < 200 && x === ut[j + 1]); if (i < 0) break; ut.splice(i, 2, ut[i] * 2); }
  return [...ut.sort((x, y) => y - x), ...(liten ? [liten] : [])];
}
export function skivForm(THREE, kg, seg = 44) {
  const [, , R, t] = SKIVOR[kg]; const h = t / 2;
  const halv = [[2.9, h * 0.96], [7.4, h * 0.96], [8, h * 0.5], [R * 0.6, h * 0.5], [R * 0.65, h * 0.94], [R * 0.955, h * 0.94], [R, h * 0.62]];
  // (från navet ut på ovansidan, runt kanten och in på undersidan)
  return svarv(THREE, [...halv, ...halv.map(([r, y]) => [r, -y]).reverse()], seg);
}
export function skivBild(g, kg, x0, y0, S) {
  const [c, txt] = SKIVOR[kg]; const m = S / 2;
  g.save(); g.beginPath(); g.rect(x0, y0, S, S); g.clip(); g.translate(x0 + m, y0 + m); g.scale(m, m);
  g.fillStyle = c; g.fillRect(-1, -1, 2, 2);
  const ring = (r, w, f) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(0, 0, 0.62, 0, 7); g.fill();
  ring(0.625, 0.05, 'rgba(0,0,0,.4)'); ring(0.67, 0.02, 'rgba(255,255,255,.2)'); ring(0.955, 0.016, 'rgba(255,255,255,.22)');
  // navet
  const [, , R] = SKIVOR[kg]; const n = 7.8 / R;
  g.fillStyle = '#9a9d9c'; g.beginPath(); g.arc(0, 0, n, 0, 7); g.fill(); ring(n, 0.03, 'rgba(0,0,0,.55)'); ring(n * 0.72, 0.012, 'rgba(255,255,255,.5)');
  g.fillStyle = txt; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const v of [0, Math.PI]) {
    g.save(); g.rotate(v); g.scale(0.01, 0.01);
    g.font = '25px "Alfa Slab One"'; g.fillText(kg, 0, -80.5);
    g.font = '10px "Alfa Slab One"'; g.globalAlpha = 0.85; g.fillText('AK TRETTON', 0, -38); g.restore();
  }
  // nött: ljusare repor längs kanten
  let f = 97 + kg; const q = () => { f = (f * 16807) % 2147483647; return f / 2147483647; };
  for (let i = 0; i < 90; i++) { const a = q() * 6.28; const r = i < 60 ? 0.9 + q() * 0.1 : 0.66 + q() * 0.3; g.strokeStyle = q() < 0.6 ? `rgba(235,228,208,${0.05 + q() * 0.16})` : `rgba(10,8,5,${0.1 + q() * 0.2})`; g.lineWidth = 0.004 + q() * 0.012; g.beginPath(); g.arc(0, 0, r, a, a + 0.03 + q() * 0.22); g.stroke(); }
  g.restore();
}

// Det i rummet som gänget kan stå bakom, stå på eller kasta skugga på. mat(namn): ytan (bara i bakningen; här har allt
// samma yta, bilden). Allt annat i lokalen (rören, hantelstället, affischen …) finns bara i bilden (gym-saker.js).
// Trappan upp till gatan (MATT.trappa). Fönstret visar trottoaren precis utanför bakväggen, så trappan går upp inne i huset:
// längs vänstra väggen till porten i bakväggen, som ligger i höjd med trottoaren. Det är porten på fasaden (porten i
// rum-fasad.js) sedd inifrån, och hela syns under taket.
//   profil: trappan från sidan, [ut från väggen, upp]. nos(i): kanten på steg i.
//   kant: hörnen runt det man trycker på
export function trapphuset(MATT) {
  const T = MATT.trappa; const { BAK, SB } = MATT;
  const h = T.topp / T.antal; const nos = (i) => [T.plan + i * T.djup, T.topp - i * h]; const p = [[0, 0], [0, T.topp], nos(0)];
  for (let i = 1; i < T.antal; i++) p.push([nos(i - 1)[0], nos(i)[1]], nos(i));
  const fot = nos(T.antal - 1)[0]; const X = T.x1 + 9; const vid = (d, y) => [X, y, BAK + d];
  const upp = T.topp + T.port[1] + 13;
  return { n: T.antal, h, nos, profil: [...p, [fot, 0]], X, fot, kant: [[T.x0, upp, BAK], [X, upp, BAK], vid(T.plan, T.topp + 94), vid(fot, h + 94), vid(fot + 8, 0), [T.x0, 0, BAK + fot + 8]] };
}
export function stomme(kit, { MATT }, mat) {
  const { THREE, RoundedBoxGeometry } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UPP = V(0, 1, 0);
  const { TAK, BAK, SB } = MATT;
  const grupp = new THREE.Group();
  const nat = (g, m, p = grupp, kastar = true) => { const x = new THREE.Mesh(g, mat(m)); x.castShadow = kastar; x.receiveShadow = true; x.userData.yta = m; p.add(x); return x; };
  const lada = (w, h, d, m, x, y, z, p = grupp, rund = 0.7) => { const b = nat(new RoundedBoxGeometry(w, h, d, 2, Math.min(rund, w * 0.45, h * 0.45, d * 0.45)), m, p); b.position.set(x, y, z); return b; };
  const pinne = (a, b, rad, m, p = grupp, n = 14) => { const c = nat(new THREE.CylinderGeometry(rad, rad, a.distanceTo(b), n), m, p); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(UPP, b.clone().sub(a).normalize()); return c; };
  const plan = (w, h, m, x, y, z, p = grupp, kastar = false) => { const q = nat(new THREE.PlaneGeometry(w, h), m, p, kastar); q.position.set(x, y, z); return q; };

  // väggarna, golvet och taket
  plan(2 * SB, TAK, 'vagg', 0, TAK / 2, BAK);
  const T = MATT.trappa; const H = trapphuset(MATT); const bort = BAK + 1500;
  const sida = (s, z0, z1) => { plan(z1 - z0, TAK, 'vagg', s * SB, TAK / 2, (z0 + z1) / 2).rotation.y = -s * Math.PI / 2; };
  const taket = (x0, x1, z0, z1) => { plan(x1 - x0, z1 - z0, 'tak', (x0 + x1) / 2, TAK, (z0 + z1) / 2).rotation.x = Math.PI / 2; };
  sida(-1, BAK, bort); sida(1, BAK, bort);
  plan(2 * SB, 1500, 'golv', 0, 0, BAK + 750).rotation.x = -Math.PI / 2;
  taket(-SB, SB, BAK, bort);

  // trappan, i ett stycke
  const skiva = (punkter, tjock, m) => nat(new THREE.ExtrudeGeometry(new THREE.Shape(punkter.map(([a, b]) => new THREE.Vector2(a, b))), { depth: tjock, bevelEnabled: false }), m);
  {
    // (profilen är ritad ut från väggen: vriden så att den går längs z)
    const vand = (q, x) => { q.rotation.y = -Math.PI / 2; q.position.set(x, 0, BAK); };
    vand(skiva(H.profil, T.x1 - T.x0, 'betong'), T.x1);
    // muren under stegen, ut mot rummet, följer kanterna på dem
    const [fx, fy] = H.nos(T.antal - 1); vand(skiva([[0, 0], [0, T.topp + 2], [T.plan + 2, T.topp + 2], [fx + 2, fy + 2], [fx + 2, 0]], H.X - T.x1, 'mur'), H.X);
  }

  // ribbstolen på sidoväggen, nära affischen: stolparna och ribborna
  if (MATT.ribbstol) {
    const [s, z] = MATT.ribbstol; const g = new THREE.Group(); g.position.set(s * SB, 0, z); g.rotation.y = -s * Math.PI / 2; grupp.add(g);
    for (const q of [-62, 0, 62]) lada(7, 390, 15, 'trastaende', q, 195, 17, g, 1.6);
    for (let i = 0; i < 13; i++) { const y = 34 + i * 29; pinne(V(-64, y, 26), V(64, y, 26), 3.6, 'tralangs', g, 20).scale.z = 1.35; }
  }

  // fönstrets galler (de som går förbi utanför är bakom det)
  {
    const fo = MATT.fonster; const g = new THREE.Group(); g.position.set(fo.x, fo.y, BAK); g.scale.setScalar(fo.s); grupp.add(g);
    const [FW, FH] = FONSTER;
    for (const s of [-1, 1]) { lada(FW + 22, 11, 16, 'jarn', 0, s * (FH / 2 + 4), 6, g); lada(11, FH + 18, 16, 'jarn', s * (FW / 2 + 4), 0, 6, g); }
    for (let i = 1; i < 7; i++) pinne(V(-FW / 2 + (i * FW) / 7, -FH / 2, 9), V(-FW / 2 + (i * FW) / 7, FH / 2, 9), 2.2, 'jarn', g, 10);
    pinne(V(-FW / 2, 0, 9), V(FW / 2, 0, 9), 2.2, 'jarn', g, 10); // (som gallret under skyltfönstret på fasaden)
  }

  // Bänken i rött galon, i bänkens egna axlar: fötterna åt +z, huvudet åt −z (B i rum-gym.js). Stolparna med krokar för
  // stången, och pallen där passaren står.
  {
    const b = MATT.bank;
    const g = new THREE.Group(); g.position.set(b.x, 0, b.z); g.rotation.y = b.vr; grupp.add(g);
    lada(54, 13, b.fram - b.bak, 'galon', 0, b.y - 6.5, (b.fram + b.bak) / 2, g, 5);
    lada(50, 3, b.fram - b.bak - 6, 'plywood', 0, b.y - 14, (b.fram + b.bak) / 2, g);
    lada(54.7, 13.7, 26, 'tejp', 0, b.y - 6.5, b.fram - 34, g, 5);
    for (const z of [b.fram - 22, b.bak + 26]) { lada(8, b.y - 15, 8, 'stal', 0, (b.y - 15) / 2, z, g); lada(62, 6, 8, 'stal', 0, 3, z, g); for (const s of [-1, 1]) lada(5, 7, 9.4, 'gummi', s * 31, 3.4, z, g, 1.4); }
    lada(8, 6, b.fram - b.bak - 48, 'stal', 0, 3, (b.fram + b.bak) / 2, g);
    for (const s of [-1, 1]) {
      const x = s * b.stolpe;
      lada(8, b.krok.y + 12, 8, 'stal', x, (b.krok.y + 12) / 2, b.krok.z - 9, g);
      lada(8.6, 2, 8.6, 'gummi', x, b.krok.y + 12.6, b.krok.z - 9, g);
      lada(9, 6, 74, 'stal', x, 3, b.krok.z, g);
      for (const q of [-37, 37]) lada(10, 7, 5, 'gummi', x, 3.4, b.krok.z + q, g, 1.4);
      lada(8, 4, 17, 'stal', x, b.krok.y - 5, b.krok.z + 1, g);
      lada(8, 12, 3, 'stal', x, b.krok.y + 1, b.krok.z + 8, g);
    }
    lada(2 * b.stolpe, 6, 7, 'stal', 0, 20, b.krok.z - 9, g);
    lada(120, 4, 52, 'plywood', 0, b.pall - 2, b.pass, g);
    for (const s of [-1, 1]) lada(6, b.pall - 4, 48, 'stal', s * 52, (b.pall - 4) / 2, b.pass, g);
  }
  { const q = MATT.platt; lada(q.w, q.h, q.d, 'plattform', q.x, q.h / 2, q.z); }
  // Lamporna: en emaljerad skärm över varje plats, i en sladd från taket (glödlampan finns bara i bilden)
  for (const [x, z, y] of MATT.lampor) {
    const g = new THREE.Group(); g.position.set(x, y, z); grupp.add(g);
    nat(svarv(THREE, [[43, -1], [44, 0], [41, 9], [31, 21], [14, 29], [8, 31], [7, 41], [3, 43]].reverse(), 48), 'emaljut', g);
    nat(svarv(THREE, [[42.6, -0.6], [39.6, 8.6], [29.8, 20], [13, 28], [0.1, 28.5]].reverse(), 48), 'emaljin', g);
    pinne(V(0, 42, 0), V(0, TAK - y, 0), 1.1, 'svart', g, 8);
    nat(svarv(THREE, [[0, 0], [5, 0], [8.5, 3], [10, 9]].reverse(), 40), 'emaljut', g).position.y = TAK - y - 9; // (koppen i taket)
  }
  // mattan för armhävningarna
  lada(MATT.matta.w, 4, MATT.matta.d, 'matta', MATT.matta.x, 2, MATT.matta.z - MATT.matta.d * 0.28, grupp, 1.6);
  // stereon på hantelstället, och kassettstället bredvid (rum-gym-stereo.js)
  const { hantlar } = stereoStomme({ THREE, nat, lada, svarv, V, pinne, grupp }, MATT);
  // det av högtidspyntet som hänger framför fönstret (de som går förbi ute ritas ovanpå bilden av väggen)
  if (!globalThis.GYM_BAKAR) for (const q of framfor(hogtiden(), MATT)) nat(new THREE.ShapeGeometry(new THREE.Shape(q.p.map(([x, y]) => new THREE.Vector2(x, y)))), 'krita', grupp, false).position.set(q.x, q.y, q.z);
  return { grupp, nat, lada, pinne, plan, V, hantlar };
}
export const FONSTER = [190, 74];
// Portens överljus: mitten i sidled, valvets fot, halva bredden och höjden (porten på fasaden är 210 × 504, med glaset mellan
// 14 och 90 uppifrån).
export const portensValv = (MATT) => { const T = MATT.trappa; const [w, h] = T.port; return [(T.x0 + T.x1) / 2, T.topp + (414 / 504) * h, (93 / 210) * w, (76 / 504) * h]; };

// ---------- rummets yta ----------

const KLOT = 31; const SULOR = 6;
const GATLYKTAN = [820, 1010, -820]; // lyktan ute på gatan, som lyser in genom fönstret på natten
const SKUGG_DEL = 0.4; // skuggornas bild, som del av skärmens
const VERT = `
uniform mat4 uBak; uniform mat4 uBak2; uniform mat4 uBak3;
varying vec4 vB; varying vec4 vB2; varying vec4 vB3; varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vB = uBak * w; vB2 = uBak2 * w; vB3 = uBak3 * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SKUGG_VERT = `
uniform mat4 uSkM; uniform float uSkN;
varying vec3 vW; varying vec3 vN; varying vec4 vS;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; vS = uSkM * vec4(w.xyz + vN * uSkN, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const BRUS = 'float brus(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
// Gängets skuggor på rummet, i en liten bild för sig: r hur mycket av lampan som syns, g hur fritt det är omkring.
// De är mjuka, så de behöver inte räknas i varje bildpunkt på skärmen.
const SKUGGAN = `
#include <common>
#include <packing>
uniform vec4 uKlot[${KLOT}]; uniform vec4 uSula[${SULOR}]; uniform vec2 uSulan[${SULOR}]; uniform vec3 uL; uniform vec3 uRor[LAMPOR]; // lamporna
#ifdef KARTA
uniform sampler2D uSk; uniform vec4 uSkK; // kartans storlek, nära, bort, tangens av halva vinkeln
#endif
varying vec3 vW; varying vec3 vN; varying vec4 vS;
${BRUS}
#ifdef KARTA
float langd(vec2 u) { return -perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(uSk, u)), uSkK.y, uSkK.z); }
// Hur mycket av lampan som syns (1: allt). Skuggan är skarp där fötterna står och mjukare ju längre bort det är som
// skymmer.
float synligt() {
  if (vS.w <= 0.0) return 1.0;
  vec3 q = vS.xyz / vS.w; if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float d = -perspectiveDepthToViewZ(q.z, uSkK.y, uSkK.z) - 1.2;
  float r = brus(gl_FragCoord.xy) * 6.2832; float cm = 0.5 / (uSkK.w * d);
  float b = 0.0; float n = 0.0;
  for (int i = 0; i < LETA; i++) { float f = float(i) + 0.5; float a = f * 2.39996 + r; float l = langd(q.xy + vec2(cos(a), sin(a)) * sqrt(f / float(LETA)) * 34.0 * cm); if (l < d) { b += l; n += 1.0; } }
  if (n < 0.5) return 1.0;
  b /= n; float vidd = clamp((d - b) / b * 74.0, 1.6, 34.0) * cm; float s = 0.0;
  for (int i = 0; i < PROV; i++) { float f = float(i) + 0.5; float a = f * 2.39996 + r; s += step(d, langd(q.xy + vec2(cos(a), sin(a)) * sqrt(f / float(PROV)) * vidd)); }
  return s / float(PROV);
}
#endif
void main() {
  vec3 n = normalize(vN); float nara = 1.0; float rakt = 1.0;
  vec3 tl = uL - vW; float dl = length(tl); tl /= dl; float vand = max(0.0, dot(n, tl));
  float ror[LAMPOR]; vec3 rl[LAMPOR]; for (int j = 0; j < LAMPOR; j++) { ror[j] = 1.0; rl[j] = normalize(uRor[j] - vW); }
  for (int i = 0; i < ${KLOT}; i++) {
    vec4 k = uKlot[i]; vec3 v = k.xyz - vW; float d2 = dot(v, v); float r2 = k.w * k.w;
    if (r2 < 1.0) continue;
    // skuggan av ett klot under en lampa: mjukare ju längre bort klotet är
    for (int j = 0; j < LAMPOR; j++) { float b = dot(v, rl[j]); if (b > 0.0) { float w = 5.0 + b * 0.34; ror[j] *= 1.0 - min(1.0, r2 * 1.6 / (w * w)) * (1.0 - smoothstep(-0.6, 0.7, (sqrt(max(0.0, d2 - b * b)) - k.w) / w)); } }
    if (d2 > r2 * 60.0) continue;
    float d = sqrt(d2);
    nara *= 1.0 - 0.86 * clamp(dot(n, v) / d * 0.75 + 0.25, 0.0, 1.0) * min(1.0, r2 / d2);
#ifndef KARTA
    // (utan skuggkarta: skuggan av samma klot, mjukare ju högre upp de är)
    float b = dot(v, tl); if (b > 0.0) { float h = sqrt(max(0.0, d2 - b * b)) - k.w; rakt *= smoothstep(-0.5, 0.5, h / (6.0 + b * 0.2)); }
#endif
  }
  // tätt under skorna, där sulan möter golvet: smalt och mörkt, och borta när foten har lyft. Utan det ser de ut att sväva.
  if (n.y > 0.7) for (int i = 0; i < ${SULOR}; i++) {
    vec3 v = vW - uSula[i].xyz; if (abs(v.x) + abs(v.z) > 60.0 || v.y > 6.0) continue;
    vec2 q = vec2(v.x * uSulan[i].y - v.z * uSulan[i].x, v.x * uSulan[i].x + v.z * uSulan[i].y);
    float h = max(0.0, -v.y - clamp(q.y, -19.5, 19.5) * uSula[i].w); float ut = (length(q / vec2(11.6, 19.5)) - 1.0) * 14.0;
    nara *= 1.0 - 0.62 * exp(-h * 0.22) * (1.0 - smoothstep(-3.0, 9.0 + h * 1.5, ut));
  }
#ifdef KARTA
  rakt = synligt();
#endif
  rakt = 1.0 - (1.0 - rakt) * smoothstep(0.0, 0.12, vand) * 0.45;
  // (var och en av lamporna skymmer så mycket av ljuset som den ger just där)
  float a = 0.0; float g = 1e-9;
  for (int j = 0; j < LAMPOR; j++) { vec3 q = uRor[j] - vW; float w = max(0.0, dot(n, rl[j])) / dot(q, q); a += w * ror[j]; g += w; }
  rakt *= mix(1.0, a / g, min(1.0, g * 4e5));
  gl_FragColor = vec4(rakt * rakt, pow(nara, 1.9), 0.0, 1.0);
}`;
const FRAG = `
uniform sampler2D uHel; uniform sampler2D uLjus; uniform sampler2D uHel2; uniform sampler2D uLjus2; uniform float uMix; uniform sampler2D uHel3; uniform sampler2D uLjus3; uniform float uMix3; uniform float uNara; uniform float uFri; uniform float uTackning; uniform sampler2D uSkugga; uniform vec2 uSkP; uniform vec4 uBlink; uniform vec2 uRes; uniform float uTopp;
varying vec4 vB; varying vec4 vB2; varying vec4 vB3; varying vec3 vW;
${BRUS}
// Rummet ur en av bilderna, och hur stor del av ljuset som kommer rakt från lamporna.
// (i ett mycket brett fönster räcker bilden inte till: där speglas den, i mörkret)
#ifdef PYNT
float sken = 0.0;
#endif
vec4 rummet(sampler2D hel, sampler2D ljus, vec4 b) {
  vec2 u = b.xy / b.w * 0.5 + 0.5; vec2 utanfor = max(abs(u - 0.5) - 0.5, 0.0); u.y = 1.0 - u.y; u = 1.0 - abs(1.0 - abs(u));
  vec3 l = texture2D(ljus, u).rgb;
#ifdef PYNT
  // (blått över rött: hur stor del av ljuset som kommer ur högtidspyntet)
  sken = smoothstep(0.02, 0.09, l.b - l.r) * (l.b - l.r) / max(1.0 - l.r, 0.05);
#endif
  return vec4(texture2D(hel, u, -0.6).rgb * exp(-dot(utanfor, vec2(1.0)) * 30.0), l.r);
}
// Rummet med lamporna släckta (natt): det svala som är kvar, gatlyktan genom gallerfönstret som ligger över golvet och
// bänken, ljuset genom portens överljus, lyktan bredvid den och skenet från klockans röda siffror.
uniform float uNatt; uniform vec3 uLampan[3]; uniform vec3 uGatan; uniform vec3 uRutan; uniform vec3 uSiffror; uniform vec4 uPorten; uniform vec3 uLyktan; uniform vec4 uDagen;
// Glaset i portens valv (1), och springan mellan dörrbladen: uPorten är mitten, valvets fot, halva bredden och höjden
float porten() {
  if (abs(vW.z - uRutan.z) > 12.0) return 0.0;
  float x = abs(vW.x - uPorten.x); float s = 1.0 - sqrt(max(0.0, 1.0 - x / uPorten.z)); float y = (vW.y - uPorten.y) / uPorten.w;
  return max(step(x, uPorten.z) * step(0.0, y) * step(y, 1.0 - s * s), step(x, 1.3) * step(y, -1.0));
}
vec3 natten(vec3 c, float del, float fritt) {
  // (glödlamporna lyser i bilden, och diset runt dem ligger på väggen bakom, i synlinjen)
  float sk = 1.0; vec3 v = normalize(vW - cameraPosition);
  for (int i = 0; i < 3; i++) {
    // (insidan av skärmen syns genom öppningen, och finns bara i bilden på väggen bakom)
    vec3 q = uLampan[i] - cameraPosition; vec2 o = v.xz * (q.y - 17.0) / max(v.y, 1e-4) - q.xz;
    float p = max(1.0 - smoothstep(48.0, 60.0, distance(vW, uLampan[i])), 1.0 - smoothstep(43.0, 48.0, length(o))); c = mix(c, min(c, vec3(0.3, 0.27, 0.22)) * 0.26, p);
    sk = min(sk, mix(mix(0.3, 1.0, smoothstep(38.0, 125.0, length(cross(v, q)))), 1.0, p));
  }
  c *= sk;
  vec3 n = c * mix(vec3(0.15, 0.185, 0.25), vec3(0.055, 0.07, 0.1), min(1.0, del * 1.5));
  float s = (uRutan.z - vW.z) / (uGatan.z - vW.z); vec2 p = vW.xy + (uGatan.xy - vW.xy) * s - uRutan.xy; float m = 3.0 + 9.0 * s;
  vec2 k = 1.0 - smoothstep(vec2(FONSTRET) - m, vec2(FONSTRET) + m, abs(p));
  float g = abs(fract((p.x + FONSTRET.x) / GALLER + 0.5) - 0.5) * GALLER;
  n += c * vec3(1.0, 0.7, 0.36) * 0.8 * k.x * k.y * mix(0.12, 1.0, smoothstep(1.5, 7.5, g)) * smoothstep(20.0, 110.0, vW.z - uRutan.z) * fritt;
  n += c * vec3(1.0, 0.09, 0.05) * 0.8 * exp(-distance(vW, uSiffror) / 62.0);
  n += c * vec3(1.0, 0.72, 0.4) * (0.35 * porten() + 0.6 * exp(-distance(vW, uLyktan) / 85.0));
  return n;
}
void main() {
  vec2 s = gl_FragCoord.xy / uRes;
#ifdef PYNT
  float gl = 0.0;
#define SKEN(m) gl = mix(gl, sken, m);
#else
#define SKEN(m)
#endif
  vec4 h = vec4(0.0); if (uMix < 1.0) { h = rummet(uHel, uLjus, vB); SKEN(1.0) } if (uMix > 0.0) { h = mix(h, rummet(uHel2, uLjus2, vB2), uMix); SKEN(uMix) }
  // (bilden från nära håll visar bara det som är framför kameran där: resten är kvar ur den andra)
  if (uMix3 > 0.0) { vec2 q = abs(vB3.xy / vB3.w); float m = uMix3 * step(0.0, vB3.w) * (1.0 - smoothstep(0.9, 0.995, max(q.x, q.y))); h = mix(h, rummet(uHel3, uLjus3, vB3), m); SKEN(m) }
  vec3 c = h.rgb; float del = h.a;
  vec2 sk = 0.25 * (texture2D(uSkugga, s + uSkP * vec2(0.75, 0.25)).rg + texture2D(uSkugga, s + uSkP * vec2(-0.25, 0.75)).rg + texture2D(uSkugga, s + uSkP * vec2(-0.75, -0.25)).rg + texture2D(uSkugga, s + uSkP * vec2(0.25, -0.75)).rg);
  sk = mix(sk, vec2(1.0), uFri);
  // (skuggan är svalare än ljuset, som i ett rum med glödlampor)
  c *= mix(vec3(1.0), vec3(0.2, 0.23, 0.26), (1.0 - sk.r) * min(0.94, del * 1.7));
  c *= mix(vec3(0.1), vec3(1.0), sk.g);
  c *= 1.0 - uBlink.w * exp(-distance(vW, uBlink.xyz) / 420.0);
  // (på dagen är det himlen som lyser genom portens valv; i bilden är det lyktan ute)
  if (uDagen.w > 0.0) { float i = porten() * uDagen.w; c = mix(c, uDagen.rgb * min(1.0, dot(c, vec3(0.5, 0.7, 0.4))), i); }
  if (uNatt > 0.0) c = mix(c, natten(h.rgb * mix(0.25, 1.0, sk.g), del, sk.g), uNatt);
#ifdef PYNT
  // (pyntet lyser som förut när lamporna är släckta)
  c += h.rgb * gl * mix(0.25, 1.0, sk.g) * uNatt;
#endif
  // mörkare ut mot kanterna, och upptill i telefonen så att namnet går att läsa
  float kant = length((s - vec2(0.5, 0.55)) * vec2(1.0, 1.05)) / 0.72;
  c *= mix(1.0, 0.36, smoothstep(0.5, 1.05, kant) * (1.0 - 0.45 * uNara));
  if (uTopp > 0.0) c *= mix(0.2, 1.0, smoothstep(0.35, 1.0, (uRes.y - gl_FragCoord.y) / uTopp));
  gl_FragColor = vec4(c, uTackning);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (brus(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
}`;

export function lokal(v, { MATT, frys = null, stilla = false }) {
  const { THREE, r, mergeGeometries, LATT, canvasTex } = v;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const { TAK, BAK } = MATT;
  const enkel = v.enkel();
  const karta = !enkel && r.shadowMap.enabled;
  const kast = [];
  const scen = new THREE.Scene();
  const ror = new THREE.Group();
  scen.add(ror);

  let fro = 11;
  const R = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
  const materialen = new Map();
  const M = (c, o = {}) => {
    const k = c + JSON.stringify(o);
    if (!materialen.has(k)) materialen.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, envMapIntensity: 0.6, ...o }));
    return materialen.get(k);
  };

  // ---------- rummet, som en bild ----------

  const namn = 'dator'; const vy = VY[namn];
  const pa = []; let dod = false;
  const bilden = (n, o, y = vy) => {
    const t = new THREE.Texture(); Object.assign(t, { flipY: false, generateMipmaps: !LATT, minFilter: LATT ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter, ...o });
    pa.push(Promise.all([packaUpp(n), taLapp(n)]).then(([im, pynt]) => {
      if (dod) { for (const q of [im, ...pynt.map((x) => x.bild)]) if (q.close) q.close(); return; } // (man hann gå ut)
      t.image = im; t.needsUpdate = true;
      // (när den ligger på grafikkortet behövs den inte i datorns minne också)
      t.onUpdate = () => { if (im.close) im.close(); t.onUpdate = null; };
      r.initTexture(t);
      // högtidspyntet läggs på där, och de mindre bilderna räknas om en gång, efter den sista biten
      const mm = t.generateMipmaps;
      pynt.forEach((q, i) => { const d = new THREE.Texture(q.bild); d.flipY = false; t.generateMipmaps = mm && i === pynt.length - 1; r.copyTextureToTexture(new THREE.Vector2(q.x, q.y), d, t); q.bild.close(); });
      t.generateMipmaps = mm;
    }));
    kast.push(t);
    return t;
  };
  const hel = bilden(`gym-${namn}`, { colorSpace: THREE.SRGBColorSpace }); const ljus = bilden(`gym-${namn}-ljus`, {}); const ispegeln = bilden(`gym-${namn}-spegel`, { colorSpace: THREE.SRGBColorSpace }, VY[`${namn}-spegel`]);
  const bakM = (n) => { const k = bakKamera(THREE, MATT, n); return new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); };
  const LJ = MATT.ljus; const NATTENS = { FONSTRET: `vec2(${(FONSTER[0] / 2).toFixed(1)}, ${(FONSTER[1] / 2).toFixed(1)})`, GALLER: (FONSTER[0] / 7).toFixed(3) };
  const klotet = Array.from({ length: KLOT }, () => new THREE.Vector4());
  const sulorna = Array.from({ length: SULOR }, () => new THREE.Vector4(0, -999, 0, 0)); const sulornas = Array.from({ length: SULOR }, () => new THREE.Vector2(0, 1));
  const skuggRut = new THREE.WebGLRenderTarget(4, 4, { generateMipmaps: false }); kast.push(skuggRut);
  const yta = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, toneMapped: false, defines: { ...NATTENS, ...(hogtiden() ? { PYNT: 1 } : {}) },
    uniforms: {
      uNatt: { value: 0 }, uLampan: { value: MATT.lampor.map(([x, z, y]) => V(x, y + 16, z)) }, uRutan: { value: V(MATT.fonster.x, MATT.fonster.y, BAK) }, uGatan: { value: V(...GATLYKTAN) },
      uSiffror: { value: V(MATT.klocka.x, MATT.klocka.y, BAK + 26) }, uPorten: { value: new THREE.Vector4(...portensValv(MATT)) }, uLyktan: { value: V(...MATT.trappa.lykta, BAK + 24) }, uDagen: { value: new THREE.Vector4(1, 1, 1, 0) },
      uHel: { value: hel }, uLjus: { value: ljus }, uBak: { value: bakM(namn) }, uHel2: { value: null }, uLjus2: { value: null }, uBak2: { value: bakM(`${namn}-nere`) }, uMix: { value: 0 },
      uHel3: { value: null }, uLjus3: { value: null }, uBak3: { value: new THREE.Matrix4() }, uMix3: { value: 0 }, uNara: { value: 0 }, uFri: { value: 0 }, uTackning: { value: 1 },
      uSkugga: { value: skuggRut.texture }, uSkP: { value: new THREE.Vector2(1, 1) }, uBlink: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2(1, 1) }, uTopp: { value: 0 },
    },
  });
  const skuggYta = new THREE.ShaderMaterial({
    vertexShader: SKUGG_VERT, fragmentShader: SKUGGAN, toneMapped: false,
    defines: { ...(karta ? { KARTA: 1 } : {}), LAMPOR: MATT.lampor.length, LETA: LATT ? 8 : 12, PROV: LATT ? 16 : 28 },
    uniforms: { uSk: { value: null }, uSkM: { value: new THREE.Matrix4() }, uSkN: { value: 0.8 }, uSkK: { value: new THREE.Vector4() }, uKlot: { value: klotet }, uSula: { value: sulorna }, uSulan: { value: sulornas }, uL: { value: V(...LJ.p) }, uRor: { value: MATT.lampor.map(([x, z, y]) => V(x, y + 24, z)) } },
  });
  const skuggScen = new THREE.Scene(); kast.push(skuggYta); let SP = null; let rummet = null;
  let over = null; const ovanpa = [];
  {
    const S = stomme(v, { MATT }, () => yta).grupp;
    S.updateMatrixWorld(true);
    const l = []; S.traverse((x) => { if (x.isMesh) { const g = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); l.push(g.applyMatrix4(x.matrixWorld)); x.geometry.dispose(); } });
    const rum = new THREE.Mesh(mergeGeometries(l, false), yta); for (const g of l) g.dispose();
    rum.frustumCulled = false; rum.matrixAutoUpdate = false;
    const sk = new THREE.Mesh(rum.geometry, skuggYta); sk.frustumCulled = false; sk.matrixAutoUpdate = false;
    scen.add(rum); skuggScen.add(sk); rummet = rum;
    SP = spegeln(v, { MATT, scen, rum: rum.geometry, bild: ispegeln, bakM: bakM(`${namn}-spegel`), kast, fram: BAK + 1500, SB: MATT.SB });
    // Rummet en gång till, ovanpå gänget: så tonas de som står mellan kameran och affischen bort (nara). Först rummets
    // eget djup, i ett tomt djup, så att bänken fortfarande är framför golvet (en aning längre bort, annars blir det ränder
    // där de två ritningarna inte räknar lika).
    const djupet = new THREE.Mesh(rum.geometry, new THREE.ShaderMaterial({ vertexShader: 'void main() { vec4 w = modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 8 }));
    djupet.onBeforeRender = () => { r.state.buffers.depth.setMask(true); r.clearDepth(); };
    over = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, toneMapped: false, defines: { ...NATTENS, ...(hogtiden() ? { PYNT: 1 } : {}) }, transparent: true, depthWrite: false, uniforms: { ...yta.uniforms, uTackning: { value: 0 } } });
    ovanpa.push(djupet, new THREE.Mesh(rum.geometry, over));
    ovanpa.forEach((x, i) => { x.renderOrder = 10 + i; x.visible = x.frustumCulled = x.matrixAutoUpdate = false; scen.add(x); });
  }

  // ---------- ljuset på det som rör sig ----------

  // Det som speglas i pannor, glasögon och krom: källaren själv, med lamporna, det varma fönstret och de gröna väggarna.
  if (!enkel) {
    const m = new THREE.Scene(); const G = new THREE.PlaneGeometry(1, 1); const G2 = new THREE.CircleGeometry(0.5, 28);
    const b = (c, s, w, h, x, y, z, rx = 0, ry = 0, g = G) => { const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(s), side: THREE.DoubleSide })); q.scale.set(w, h, 1); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); m.add(q); };
    // (kring figurernas huvud, i meter)
    for (const [z, ry] of [[-3.4, 0], [9, 0]]) { b('#5c7a60', 0.55, 15, 1.8, 0, -1, z, 0, ry); b('#d9cc9c', 0.85, 15, 3.6, 0, 1.7, z, 0, ry); }
    for (const s of [-1, 1]) { b('#5c7a60', 0.5, 13, 1.8, s * 7.5, -1, 2.6, 0, Math.PI / 2); b('#d9cc9c', 0.7, 13, 3.6, s * 7.5, 1.7, 2.6, 0, Math.PI / 2); }
    b('#8b8777', 0.6, 15, 13, 0, -1.9, 2.6, Math.PI / 2); b('#7a7461', 0.35, 15, 13, 0, 3.6, 2.6, Math.PI / 2);
    for (const [x, z] of [[-3.4, 1.6], [0, 1.4], [3.4, 1.6]]) b('#ffe6b8', 22, 0.95, 0.95, x, 2.9, z, Math.PI / 2, 0, G2);
    b('#ffc36e', 3, 1.6, 0.7, 5, 2.6, -3.3);
    const pm = new THREE.PMREMGenerator(r);
    if (LATT) pm._setSize = (n) => THREE.PMREMGenerator.prototype._setSize.call(pm, Math.min(n, 128));
    const rt = pm.fromScene(m, 0.02, 0.05, 40); scen.environment = rt.texture; kast.push(rt); pm.dispose();
    m.traverse((x) => { if (x.material) x.material.dispose(); }); G.dispose(); G2.dispose();
  }
  // En lampa kastar skuggor, de andra lyser bara: framifrån, och en kant av ljus uppifrån och bakifrån.
  const L1 = new THREE.SpotLight('#ffe3b0', LJ.styrka, 0, LJ.vinkel * DEG, 0.8, 0);
  L1.position.set(...LJ.p); L1.target.position.set(...LJ.m);
  L1.castShadow = karta;
  L1.shadow.mapSize.set(LATT ? 1024 : 2048, LATT ? 1024 : 2048);
  L1.shadow.bias = -0.0008; L1.shadow.normalBias = 0.9; L1.shadow.radius = 5; L1.shadow.camera.near = 60; L1.shadow.camera.far = 1500;
  skuggYta.uniforms.uSkM.value = L1.shadow.matrix;
  skuggYta.uniforms.uSkK.value.set(L1.shadow.mapSize.x, 60, 1500, Math.tan(LJ.vinkel * DEG));
  scen.add(L1, L1.target);
  const hemi = new THREE.HemisphereLight('#e6e4bd', '#6f6a55', enkel ? 1.5 : 0.14);
  const framf = new THREE.DirectionalLight('#ffdfae', 0.26); framf.position.set(-260, 300, 900);
  const kant = new THREE.DirectionalLight('#ffdca0', 2.55); kant.position.set(320, 620, -420);
  scen.add(hemi, framf, kant);
  // Skuggkartan ritas här och inte av three.js, för rummets skuggor behöver den innan själva bilden ritas. Det som kastar
  // skugga är med i lager 1 (och lamporna, annars byggs alla material om varje gång).
  const djup = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide }); kast.push(djup);
  if (karta) {
    const m = L1.shadow.mapSize; const rt = new THREE.WebGLRenderTarget(m.x, m.y, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    L1.shadow.map = rt; kast.push(rt); skuggYta.uniforms.uSk.value = rt.texture;
    for (const l of [L1, hemi, framf, kant]) l.layers.enable(1);
    L1.shadow.camera.layers.set(1);
    scen.updateMatrixWorld(true); L1.shadow.updateMatrices(L1);
  }
  scen.matrixWorldAutoUpdate = false;

  // ---------- nere vid mattan ----------

  // Den andra bilden hämtas och packas upp först när någon är på väg till mattan, och är sedan kvar.
  let nerePa = null; const NERE = `${namn}-nere`;
  function hamtaNere() {
    if (nerePa) return nerePa;
    const n = pa.length; const u = yta.uniforms;
    const h = bilden(`gym-${NERE}`, { colorSpace: THREE.SRGBColorSpace }, VY[NERE]); const l = bilden(`gym-${NERE}-ljus`, {}, VY[NERE]);
    nerePa = Promise.all(pa.splice(n)).then(() => { u.uHel2.value = h; u.uLjus2.value = l; nereKlar = true; });
    nerePa.catch(() => { nerePa = null; });
    return nerePa;
  }
  let nereKlar = false; let nereM = 0;
  const LN = MATT.ljusnere; const bl = (a, b, m) => a + (b - a) * m;
  // m: 0 uppe, 1 nere. Bilden byts mitt på vägen, och lampan på gänget flyttas till den över mattan.
  function nere(m) {
    if (m === nereM) return; nereM = m;
    const x = Math.max(0, Math.min(1, (m - 0.12) / 0.7)); yta.uniforms.uMix.value = nereKlar ? x * x * (3 - 2 * x) : 0;
    L1.position.set(...LJ.p.map((a, i) => bl(a, LN.p[i], m))); L1.target.position.set(...LJ.m.map((a, i) => bl(a, LN.m[i], m)));
    ljuset();
    skuggYta.uniforms.uL.value.copy(L1.position);
    L1.updateMatrixWorld(true); L1.target.updateMatrixWorld(true); if (karta) L1.shadow.updateMatrices(L1);
  }

  // ---------- natten ----------

  // n: hur släckta lamporna är. Nära en affisch och stereon är mörkret borta, som nära sakerna i affären. Allt som har ljus
  // på sig ritas mörkare (exponering), och kanten bakifrån är gatlyktan.
  let nattN = 0; let naraM = 0; const NAT = { hemi: new THREE.Color('#9fb2d8'), kant: new THREE.Color('#ffb566') }; const DAG = { hemi: hemi.color.clone(), kant: kant.color.clone() };
  const morkt = () => { const x = Math.max(0, 1 - naraM * 1.25); return nattN * x * x * (3 - 2 * x); };
  function ljuset() {
    const m = nereM; const n = morkt();
    L1.intensity = bl(LJ.styrka, LN.styrka, m) * (1 - 0.86 * n); hemi.intensity = enkel ? 1.5 : bl(bl(0.14, 0.175, m), 0.95, n); framf.intensity = bl(0.26, 0.384, m) * (1 - 0.3 * n); kant.intensity = bl(2.55, 2.21, m) * (1 + 0.15 * n);
    hemi.color.lerpColors(DAG.hemi, NAT.hemi, n); kant.color.lerpColors(DAG.kant, NAT.kant, n);
  }
  function natten() { const n = morkt(); if (n === yta.uniforms.uNatt.value) return; yta.uniforms.uNatt.value = n; ljuset(); SP.natt(n); krita.color.setRGB(1 - 0.62 * n, 1 - 0.58 * n, 1 - 0.5 * n); stereo.natt(n); }
  function natt(n) { nattN = n; natten(); }

  // ---------- nära affischerna ----------

  // Bilden av väggen från nära håll hämtas när man går fram, och en i taget ligger på grafikkortet.
  const affischer = Object.fromEntries(NARA.filter((id) => MATT[id]).map((id) => {
    if (id === 'band') return [id, { K: naraVy(MATT, id), ruta: [] }]; // (rum-gym-stereo-nara.js)
    const A = MATT[id]; const w = A.w / 2; const h = A.h ? A.h / 2 : A.w / 1.4;
    return [id, { K: naraVy(MATT, id), ruta: [[-w, h], [w, h], [-w, -h], [w, -h]].map(([x, y]) => V(A.x + x, A.y + y, BAK + 2)) }];
  }));
  let nu3 = null; // { id, loft, h, l, klar }
  function slappNara() { if (!nu3) return; const x = nu3; nu3 = null; const u = yta.uniforms; u.uMix3.value = 0; u.uHel3.value = u.uLjus3.value = null; for (const t of [x.h, x.l]) { t.dispose(); const i = kast.indexOf(t); if (i >= 0) kast.splice(i, 1); } }
  function hamtaNara(id) {
    if (nu3 && nu3.id === id) return nu3.loft;
    slappNara();
    const n = pa.length; const N = `${namn}-${id}`; const x = nu3 = { id, klar: false };
    x.h = bilden(`gym-${N}`, { colorSpace: THREE.SRGBColorSpace }, VY[N]); x.l = bilden(`gym-${N}-ljus`, {}, VY[N]);
    x.loft = Promise.all(pa.splice(n)).then(() => { if (nu3 !== x) { x.h.dispose(); x.l.dispose(); return; } const u = yta.uniforms; u.uHel3.value = x.h; u.uLjus3.value = x.l; u.uBak3.value = bakM(N); x.klar = true; });
    x.loft.catch(() => { if (nu3 === x) nu3 = null; });
    return x.loft;
  }
  // m: 0 där man var, 1 framme; syns: hur mycket av bilden som har hunnit tona fram sedan den kom
  function nara(m, syns = 1) {
    const x = Math.max(0, Math.min(1, (m - 0.1) / 0.6)); yta.uniforms.uMix3.value = nu3 && nu3.klar ? x * x * (3 - 2 * x) * syns : 0; yta.uniforms.uNara.value = naraM = m; natten();
    // gänget tonas bort innan kameran är framme vid någon av dem
    const b = Math.max(0, Math.min(1, (m - 0.08) / 0.32)); const f = b * b * (3 - 2 * b); over.uniforms.uTackning.value = yta.uniforms.uFri.value = f; for (const q of ovanpa) q.visible = f > 0; SP.fri(f);
  }
  const klar0 = new THREE.Color();
  // (ispegel: det som kan synas i spegeln)
  function mala(kam, ispegel = [], glesa = false) {
    scen.updateMatrixWorld();
    if (karta) {
      scen.traverse((x) => { if (x.isMesh) { if (x.castShadow) x.layers.enable(1); else x.layers.disable(1); } });
      r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false;
      const a = r.getClearAlpha(); r.getClearColor(klar0); r.setClearColor('#ffffff', 1);
      scen.overrideMaterial = djup; r.setRenderTarget(L1.shadow.map); r.render(scen, L1.shadow.camera); scen.overrideMaterial = null;
      r.setClearColor(klar0, a);
    }
    r.setRenderTarget(skuggRut); r.render(skuggScen, kam);
    SP.mala(kam, ispegel, [rummet, ...ovanpa], glesa);
    r.setRenderTarget(null); r.render(scen, kam); if (r.mjukaKanter) r.mjukaKanter();
  }

  // ---------- fönstret i trottoarens höjd: de som går förbi ----------

  const fo = MATT.fonster;
  const [FW, FH] = FONSTER;
  // (en egen duk framför den bakade rutan, bakom gallret: rum-gym-fonster.js)
  const gata = gatan({ W: FW, H: FH, px: LATT ? 2 : 3, frys, stilla });
  const gataT = new THREE.CanvasTexture(gata.duk); Object.assign(gataT, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const ruta = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.MeshBasicMaterial({ map: gataT, toneMapped: false }));
  ruta.position.set(fo.x, fo.y, BAK + 3 * fo.s); ruta.scale.setScalar(fo.s); ruta.visible = false; ror.add(ruta); igen(ruta);
  // (karmens överkant nertill: i den bakade bilden har den en rand av snön som låg där)
  const list = new THREE.Mesh(new THREE.PlaneGeometry(FW + 4, 3), new THREE.MeshBasicMaterial({ color: '#0b0906', toneMapped: false }));
  list.position.set(fo.x, fo.y - (FH / 2 - 0.6) * fo.s, BAK + 14.6 * fo.s); list.scale.setScalar(fo.s); ror.add(list);

  // ---------- stängerna ----------

  const krom = M('#d3d6d4', { metalness: 1, roughness: 0.26, envMapIntensity: 1.15 });
  // (metallens nyans per del, så att hela stången är en enda del)
  const stal = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.27, envMapIntensity: 1.15, vertexColors: true });
  const S0 = LATT ? 256 : 512; const KG = Object.keys(SKIVOR).map(Number);
  let atlas = null;
  const skivYta = () => { atlas = atlas || new THREE.MeshStandardMaterial({ roughness: 0.52, envMapIntensity: 0.7, map: canvasTex(S0 * 3, S0 * 3, (g) => { KG.forEach((kg, i) => skivBild(g, kg, (i % 3) * S0, Math.floor(i / 3) * S0, S0)); }) }); return atlas; };
  const farga = (g, c, f = null) => { const k = new THREE.Color(c); const p = g.attributes.position; const a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const m = f ? f(p.getX(i), p.getY(i), p.getZ(i)) : 1; a[i * 3] = k.r * m; a[i * 3 + 1] = k.g * m; a[i * 3 + 2] = k.b * m; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const LIGG = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
  const ihop = (l, m, p) => { const x = new THREE.Mesh(mergeGeometries(l, false), m); for (const g of l) g.dispose(); x.castShadow = x.receiveShadow = true; p.add(x); return x; };
  const skiva = (kg, x, s) => {
    const i = KG.indexOf(kg); const t = SKIVOR[kg][3]; const q = skivForm(THREE, kg, LATT ? 32 : 44);
    const uv = q.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, ((i % 3) + uv.getX(j)) / 3, 1 - (Math.floor(i / 3) + 1 - uv.getY(j)) / 3);
    return q.applyMatrix4(new THREE.Matrix4().makeRotationY(0.4 + 2 * R())).applyMatrix4(LIGG).translate(s * (x + t / 2), 0, 0);
  };
  // Stången längs x med skivorna inifrån och ut, lika på båda sidorna. L: halva längden, halv: där hylsan börjar, rad: så stora är
  // skivorna av de vanliga.
  function stang(last, L = 176, halv = 100, rad = 1) {
    const g = new THREE.Group(); ror.add(g);
    const st = []; const sk = [];
    const cyl = (x0, x1, rad, c, n = 16, h = 1, f = null) => { const q = new THREE.CylinderGeometry(rad, rad, Math.abs(x1 - x0), n, h).applyMatrix4(LIGG); q.translate((x0 + x1) / 2, 0, 0); st.push(farga(q, c, f)); };
    // (räfflingen där händerna tar är mörkare än det blanka i mitten)
    cyl(-halv, halv, 2.7, '#d3d6d4', 14, 40, (x) => { const a = Math.abs(x); return a > 16 && a < 76 && Math.abs(a - 62) > 1.6 ? 0.62 : 1; });
    for (const s of [-1, 1]) {
      cyl(s * halv, s * L, 4.6, '#c3c7c6'); cyl(s * L, s * (L + 1), 3.9, '#8d9190'); cyl(s * (halv - 1), s * (halv + 4), 7.4, '#b9bcbb', 24);
      let x = halv + 5;
      for (const kg of last) {
        sk.push(skiva(kg, x, s).scale(1, rad, rad)); x += SKIVOR[kg][3] + 0.8;
      }
      cyl(s * x, s * (x + 5.5), 7.6, '#6d7274', 20); cyl(s * (x + 1.6), s * (x + 3.9), 8.4, '#999d9e', 20);
    }
    ihop(st, stal, g); ihop(sk, skivYta(), g);
    return g;
  }
  // Stången ni lastar tillsammans (MATT.lagstang): skaftet går att böja, och hylsorna följer med som stela delar.
  // visa(kg, nya): så tung är den; nya: de yttersta skivorna ligger ute på hylsan tills de glider in (glid 1 → 0).
  const HYLSA = 125;
  function lagstangen({ halv }) {
    const g = new THREE.Group(); ror.add(g);
    const n = 48; const skaft = farga(new THREE.CylinderGeometry(2.7, 2.7, halv * 2, 14, n).applyMatrix4(LIGG), '#d3d6d4', (x) => { const a = Math.abs(Math.abs(x) - 0.1); return (a / 44) % 1 > 0.94 ? 1 : 0.68; });
    const y0 = Float32Array.from({ length: skaft.attributes.position.count }, (_, i) => skaft.attributes.position.getY(i));
    const sk = new THREE.Mesh(skaft, stal); sk.castShadow = sk.receiveShadow = true; g.add(sk);
    const sidor = [-1, 1].map((s) => {
      const q = new THREE.Group(); q.position.x = s * halv; g.add(q); const st = [];
      const cyl = (x0, x1, rad, c, m = 20) => { const y = new THREE.CylinderGeometry(rad, rad, x1 - x0, m).applyMatrix4(LIGG); y.translate(s * (x0 + x1) / 2, 0, 0); st.push(farga(y, c)); };
      cyl(-1, 4, 7.4, '#b9bcbb', 24); cyl(0, HYLSA, 4.6, '#c3c7c6'); cyl(HYLSA, HYLSA + 1, 3.9, '#8d9190'); ihop(st, stal, q);
      const las = new THREE.Group(); q.add(las); const ls = []; for (const [x0, x1, rad, c] of [[0, 5.5, 7.6, '#6d7274'], [1.6, 3.9, 8.4, '#999d9e']]) ls.push(farga(new THREE.CylinderGeometry(rad, rad, x1 - x0, 20).applyMatrix4(LIGG).translate(s * (x0 + x1) / 2, 0, 0), c)); ihop(ls, stal, las);
      return { s, q, las, fast: null, lost: null };
    });
    const T = {
      grupp: g, halv, rad: 4.6, ut: 5, last: [], nya: 0, vag: 0, bojd: 0,
      visa(kg, nya = 0) {
        const last = lastad(kg / 2); T.nya = Math.min(nya, last.length); T.last = last; T.rad = Math.max(4.6, ...last.map((x) => SKIVOR[x][2]));
        for (const d of sidor) {
          for (const k of ['fast', 'lost']) { if (d[k]) { d.q.remove(d[k]); d[k].geometry.dispose(); d[k] = null; } }
          let x = 5; const a = []; const b = []; last.forEach((v, i) => { (i < last.length - T.nya ? a : b).push(skiva(v, x, d.s)); x += SKIVOR[v][3] + 0.8; }); T.ut = x;
          if (a.length) d.fast = ihop(a, skivYta(), d.q); if (b.length) d.lost = ihop(b, skivYta(), d.q);
        }
        T.vag = Math.max(0, HYLSA - T.ut - 6); T.glid(T.nya ? 1 : 0);
      },
      glid(p) { for (const d of sidor) { if (d.lost) d.lost.position.x = d.s * T.vag * p; d.las.position.x = d.s * (T.ut + T.vag * p); } },
      // hur mycket ändarna hänger, i cm; ner(x): hur mycket stången hänger där
      ner: (x) => T.bojd * (Math.abs(x) / halv) ** 2.2,
      boj(b) {
        if (b === T.bojd) return; T.bojd = b; const p = skaft.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y0[i] - T.ner(p.getX(i))); p.needsUpdate = true;
        for (const d of sidor) { d.q.position.y = -b; d.q.rotation.z = -d.s * Math.atan((2.2 * b) / halv); }
      },
    };
    return T;
  }
  // De lösa skivorna (rum-gym-rekord.js), med hålet i mitten och axeln längs x
  const losa = (kg) => ({ rad: SKIVOR[kg][2], tjock: SKIVOR[kg][3], ny: () => ihop([skiva(kg, -SKIVOR[kg][3] / 2, 1)], skivYta(), ror) });
  // droppen under röret, som faller i hinken
  const hi = MATT.hink; const landar = (hogtiden() && DROPPEN[hogtiden()]) || 46; // (i det som står i hinken, när det är högtid)
  const droppe = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), M('#8f9c98', { roughness: 0.12, transparent: true, opacity: 0.5 })); droppe.castShadow = false;
  droppe.position.set(hi.x, 100, hi.ror); ror.add(droppe);

  // (det som sitter på väggen men inte är med i bilden av den: en gång till, ovanpå det som tonar bort gänget)
  function igen(p) {
    const m = p.material.clone(); m.transparent = true; const q = new THREE.Mesh(p.geometry, m); q.position.copy(p.position); q.scale.copy(p.scale); q.renderOrder = 12; q.visible = false;
    q.onBeforeRender = () => { m.opacity = p.visible ? p.material.opacity * over.uniforms.uTackning.value : 0; }; ror.add(q); ovanpa.push(q);
  }

  // ---------- kritan på tavlan ----------

  // Skulden. Varje fel är ett streck, och ett streck är tio armhävningar; det man har gjort bleknar och stryks. Själva
  // tavlan är med i bilden av rummet, och här ligger bara kritan. Varje krits lilla darr kommer ur sitt eget frö, så att
  // inget flyttar sig när den ritas om.
  const T = MATT.tavla;
  const tw = 1100; const th = 900;
  const TK = LATT ? 0.62 : 0.9; let tk = TK;
  const tc = document.createElement('canvas'); tc.width = Math.round(tw * tk); tc.height = Math.round(th * tk);
  const tT = new THREE.CanvasTexture(tc); tT.colorSpace = THREE.SRGBColorSpace; tT.anisotropy = 4;
  const slit = Array.from({ length: 5200 }, () => [R() * tw, R() * th, 1 + R() * 2.6, 0.8 + R() * 1.4]);
  const darr = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) - 0.5; };
  // var raderna och strecken står på tavlan
  const RAD = { DL: 330, DT: 530, DJ: 730 }; const X0 = 300;
  // Strecken får plats mellan namnet och siffran: tätare ju fler de är, och är de för många syns inte alla. Platsen räknas ur
  // alla streck, de gjorda också, så att inget flyttar sig när man stryker.
  function radernas(d) {
    const tot = d.kvar + d.gjort; const rum = 680 - 72 * String(tot * 10).length; const ryms = Math.floor(rum / 26);
    const n = Math.min(ryms, tot);
    return { n, gjort: tot <= ryms ? d.gjort : d.kvar ? Math.min(d.gjort, n - 1) : n, steg: Math.min(74, rum / Math.max(1, n)) };
  }
  const KR = '#eef0e6';
  const ren = () => { const g = tc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tc.width, tc.height); g.setTransform(tk, 0, 0, tk, 0, 0); return g; };
  // (kritan tar inte överallt)
  const slitet = (g) => { g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.5)'; for (const s of slit) g.fillRect(...s); g.globalCompositeOperation = 'source-over'; tT.needsUpdate = true; };
  // En siffra så stor att den går att läsa från golvet, och en skugga av den förra som någon har suddat med handen.
  function stor(txt, forra = '', px = 640, y = 480) {
    const g = ren(); g.fillStyle = KR; g.textAlign = 'center'; g.font = `700 ${px}px Caveat`;
    if (forra) { g.globalAlpha = 0.07; for (let i = 0; i < 5; i++) g.fillText(forra, tw / 2 - 40 + i * 22, y + 6 * darr(i + 7)); g.globalAlpha = 1; }
    if (txt) g.fillText(txt, tw / 2 - 8, y);
    slitet(g);
  }
  function rita(data, streck = null, jag = null) {
    const g = ren();
    g.fillStyle = KR; g.textAlign = 'center'; g.font = '700 98px Caveat'; g.fillText('Ett fel = tio armhävningar', tw / 2, 122); g.fillRect(90, 166, tw - 180, 5);
    g.lineCap = 'round';
    for (const [i, k] of ['DL', 'DT', 'DJ'].entries()) {
      const y = RAD[k]; const d = data && data[k];
      g.textAlign = 'left'; g.fillStyle = KR; g.font = '700 130px Caveat'; g.fillText(k, 90, y + 20);
      // (den du är: ett streck under namnet)
      if (k === jag) { g.globalAlpha = 1; g.strokeStyle = KR; g.lineWidth = 7; g.beginPath(); g.moveTo(88, y + 47); g.quadraticCurveTo(140, y + 41, 214, y + 44); g.stroke(); }
      if (!d) continue;
      const { n, gjort, steg } = radernas(d);
      const dras = streck && streck.vem === k ? streck.p : 0;
      const x0 = X0;
      for (let j = 0; j < n; j++) {
        const x = x0 + j * steg; const gjord = j < gjort;
        g.globalAlpha = gjord ? 0.32 : j === gjort ? 1 - 0.68 * dras : 1;
        g.strokeStyle = KR; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 6 * darr(i * 40 + j), y - 66 + 6 * darr(j + 91)); g.lineTo(x + 9 * darr(i * 17 + j + 5), y + 24 + 6 * darr(j + 33)); g.stroke();
      }
      g.globalAlpha = 1;
      // strecket över de gjorda, som växer medan det dras
      const l = Math.min(n, gjort + dras);
      if (l > 0) { const hel = Math.min(n, Math.max(1, Math.ceil(l))); const bx = x0 - 24; const ex = x0 + hel * steg - steg * 0.45; const q = dras && l > 0 ? (l * steg) / (hel * steg) : 1; g.strokeStyle = KR; g.lineWidth = 8; g.beginPath(); g.moveTo(bx, y + 2); g.lineTo(bx + (ex - bx) * q, y + 2 - 46 * q); g.stroke(); }
      g.textAlign = 'right'; g.font = '700 150px Caveat'; g.fillStyle = KR; g.globalAlpha = d.kvar ? 1 : 0.5; g.fillText(String(d.kvar * 10), tw - 84, y + 26); g.globalAlpha = 1;
    }
    slitet(g);
  }
  const krita = new THREE.MeshBasicMaterial({ map: tT, transparent: true, opacity: 0.93, toneMapped: false });
  {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(T.w, T.h), krita);
    p.position.set(T.x, T.y, BAK + 10); ror.add(p); igen(p);
    rita(null);
  }
  const tavla = {
    rita, stor, hel: [0, 0, tw, th],
    // hur mycket som är kvar när någon suddar (1: allt)
    kvar(x) { krita.opacity = 0.93 * x; },
    // de fyra hörnen av en ruta på tavlan, i världen
    ruta: (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => V(T.x + (x / tw - 0.5) * T.w, T.y + (0.5 - y / th) * T.h, BAK + 10)),
    // var strecken står, i tavlans egna mått (matt)
    matt: [tw, th], strecken: (k, d) => ({ ...radernas(d), x0: X0, y0: RAD[k] - 96, y1: RAD[k] + 88 }),
    // finare krita när man är framme vid den (rita om efteråt)
    skarp(ja) { const n = ja ? (LATT ? 1 : 1.5) : TK; if (n === tk) return false; tk = n; tc.width = Math.round(tw * tk); tc.height = Math.round(th * tk); tT.dispose(); return true; },
  };

  // Klockans röda siffror (lådan och skenet på väggen är med i bilden)
  const K = MATT.klocka;
  const kc = document.createElement('canvas'); kc.width = 366; kc.height = 132;
  const kT = new THREE.CanvasTexture(kc); kT.colorSpace = THREE.SRGBColorSpace;
  const klocka = {
    nu: null,
    satt(txt, slackt = false) {
      const s = `${txt}|${slackt}`;
      if (s === klocka.nu) return;
      klocka.nu = s;
      const c = kc.getContext('2d'); const W = kc.width; const H = kc.height;
      c.shadowBlur = 0; c.fillStyle = '#120303'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.font = '163px VT323'; c.fillStyle = 'rgba(255,60,40,.1)'; c.fillText('8:88', W / 2, 118);
      if (!slackt) { c.fillStyle = '#ff5038'; c.shadowColor = '#ff2a18'; c.shadowBlur = 22; c.fillText(txt, W / 2, 118); c.shadowBlur = 6; c.fillText(txt, W / 2, 118); }
      kT.needsUpdate = true;
    },
    ruta: () => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => V(K.x + x * 68 * K.s, K.y + y * 29 * K.s, BAK + 22)),
  };
  {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(122 * K.s, 44 * K.s), new THREE.MeshBasicMaterial({ map: kT, toneMapped: false }));
    p.position.set(K.x, K.y, BAK + 12 + 10.6 * K.s); ror.add(p); igen(p);
  }

  // Stereon: visaren, bandet i luckan, lysdioderna … (lådan är med i bilden). ovan: som igen, men den nya följer med den
  // gamla (syns: när den ska vara med). Genomskinlig, för annars ritas den före bilden från nära håll och hamnar under.
  // ton: lampornas ljus där, för det som inte är målat efter bilden.
  function ovan(p, syns = null, ton = null) { const m = p.material.clone(); m.transparent = true; const q = new THREE.Mesh(p.geometry, m); q.renderOrder = 12; q.visible = false; q.onBeforeRender = () => { m.color.copy(p.material.color); if (ton) m.color.multiply(ton); m.opacity = syns && !syns() ? 0 : p.material.opacity * over.uniforms.uTackning.value; }; p.add(q); ovanpa.push(q); }
  const stereo = stereo3d({ THREE, MATT, ror, ovan, LATT }); affischer.band.ruta = stereo.ruta();

  // himlen genom portens valv, i samma ljus som i fönstret
  let himlen = null; const hf = new THREE.Color();
  function dagen() { const L = gata.ljus(); if (!L || L === himlen) return; himlen = L; const u = yta.uniforms.uDagen.value; hf.set(L.sky[2]).lerp(new THREE.Color('#ffffff'), 0.35); u.set(hf.r, hf.g, hf.b, L.dag); }

  // ---------- det som rör sig av sig självt ----------

  { const [x, z, y] = MATT.lampor[2]; yta.uniforms.uBlink.value.set(x, y, z, 0); }
  function tick(t) {
    // droppen: hänger och växer vid röret, och faller i hinken
    const p = (t % 3.9) / 3.9; const topp = TAK - 66;
    const fall = Math.max(0, p - 0.72) / 0.28;
    droppe.position.y = topp + (landar - topp) * Math.min(1, fall * fall * 1.05);
    // (genomskinlig, och utdragen när den faller fort: annars en vit prick mitt på affischen)
    droppe.scale.set(1, 1 + 1.6 * Math.min(1, fall * 2), 1).multiplyScalar(fall > 0 ? 1 : 0.3 + 0.9 * p); droppe.material.opacity = 0.55 - 0.3 * Math.min(1, fall * 2);
    droppe.visible = droppe.position.y > landar + 2;
    // de som går förbi ute
    if (gata.rita(performance.now())) { gataT.needsUpdate = true; ruta.visible = true; }
    dagen();
    // den trötta glödlampan över bänken blinkar till då och då
    const b = t % 23; const sl = (b > 11 && b < 11.09) || (b > 11.2 && b < 11.26);
    yta.uniforms.uBlink.value.w = sl ? 0.4 * (1 - nattN) : 0;
  }
  const klot = (i, x, y, z, rad) => { klotet[i].set(x, y, z, rad); };
  // (p: mitt under sulan, lut: hur mycket hälen är uppe, vr: åt vilket håll tån pekar)
  const sula = (i, p, lut, vr) => { sulorna[i].set(p.x, p.y, p.z, Math.tan(lut)); sulornas[i].set(Math.sin(vr), Math.cos(vr)); };
  // topp: hur långt ner det är mörkare upptill, i bildpunkter
  const storlek = (W, H, topp = 0) => { yta.uniforms.uRes.value.set(W, H); yta.uniforms.uTopp.value = topp; const w = Math.round(W * SKUGG_DEL); const h = Math.round(H * SKUGG_DEL); skuggRut.setSize(w, h); yta.uniforms.uSkP.value.set(1 / w, 1 / h); };

  // Grafikkortets program byggs medan resten görs i ordning: x är det som just blev klart, och utan x allt.
  const bygg = (kam, x = null) => {
    if (x) return [r.compileAsync(x, kam, scen)];
    const ut = [...pa, r.compileAsync(scen, kam)];
    r.setRenderTarget(skuggRut); ut.push(r.compileAsync(skuggScen, kam)); if (karta) ut.push(r.compileAsync(new THREE.Mesh(droppe.geometry, djup), kam, scen)); r.setRenderTarget(null);
    return ut;
  };

  return { scen, bygg, ror, smida: { farga, ihop, stal }, nere, hamtaNere, nereKlar: () => nereKlar, slut: () => { dod = true; }, forNere: () => { for (const s of ['', '-ljus']) iForvag(`gym-${NERE}${s}`); },
    affischer, nara, hamtaNara, slappNara, natt, exponering: () => 1.02 * (1 - 0.66 * morkt()), naraKlar: () => Boolean(nu3 && nu3.klar), forNara: (id) => { for (const s of ['', '-ljus']) iForvag(`gym-${namn}-${id}${s}`); }, lagstang: lagstangen(MATT.lagstang), stang, losa, SKIVOR, tavla, klocka, stereo, ovan, klot, sula, storlek, skuggRut, mala, spegel: SP, tick, krom, M, kast, ljus: { L1, hemi, framf, kant } };
}
