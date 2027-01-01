// Skulden i gymmet (rum-gym.js) ska kännas: den som har tippat fel gör sina tio på mattan, och det är tungt på riktigt.
//
// Så går det till (betala): motvilligt fram till mattan, en suck, och ner. De första går trögt men rent. Sedan kommer
// det var och en har svårt för (MANUS): höften sjunker, ena armen kommer upp före den andra, det fastnar halvvägs,
// rumpan åker upp i en paus, och armarna viker sig så att hen ligger på mattan mitt i alltihop. Efter den tionde
// slocknar det: raklång med kinden i mattan, upp på alla fyra, och händerna på knäna. Sedan är hen slut (o1.slut, 1 → 0
// på ett par minuter): framåtlutad, flåsar med öppen mun och svettas, vad hen än gör.
//
// Det ska synas utan färg också (skärmarna är svartvita större delen av tiden): munnen, ögonbrynen, dropparna som
// faller, fläckarna på mattan och svetten på tröjan, inte bara rodnaden.

// Vad som händer i var och en av de tio. Före: 'vek' (armarna viker sig, ner på mattan). Själva: 'trog', 'svank' (höften
// sjunker, axlarna först), 'sned' (en arm i taget), 'fast' (står still halvvägs och skakar). Efter: 'paus' (rumpan upp,
// hänger och flåsar), 'hang' (raka armar, huvudet hänger).
const MANUS = {
  DL: ['trog', 'trog', 'trog hang', 'sned', 'trog paus', 'svank', 'fast hang', 'vek svank', 'sned hang', 'fast'],
  DT: ['trog', 'trog', 'svank', 'trog hang', 'fast', 'sned paus', 'svank', 'fast hang', 'vek svank', 'fast'],
  DJ: ['trog', 'trog hang', 'trog', 'svank', 'svank hang', 'fast', 'vek svank', 'sned paus', 'svank hang', 'fast'],
};

import { minspel, T1, B1, X1, Y1, T2, B2, X2, Y2, MX, MW, MV, MH, MT, MB, BMV, BMH, BIV, BYV, BIH, BYH } from './rum-min.js';

// Allt på mattan går så här mycket fortare än det är skrivet: tio stycken ska gå att hänga med i.
const TAKT = 0.82;

// G: det ur gymmet som behövs (rum-gym.js: tungt({ … })).
export function tungt(G) {
  const { THREE, V, E, varld, lerp, mjuk, kl, sp, MA, STAR_Z, BENEN, scen, v, tex, kast, slump, golv, golvY } = G;
  const LUGN = Math.PI / 2;

  // ---------- ansiktena ----------

  // I affären är ansiktena glada (rum/ansikte-*.svg). Här nere är de proffs: vardagsminen är samlad, och den som är nöjd
  // skrattar inte utan gillar det hen ser: ett bryn upp och ena mungipan en aning (skratt i MINER).
  //
  // Ritade på en kopia av ansiktet, i samma mått som det (mitten i 0, 0, ögonen i ±21, −3 och munnen kring 44), men i
  // halva storleken: de är med en kort stund och ska inte ta telefonens minne.
  const BRYN = { dj: '#24160e', dt: '#6b442c', dl: '#8a6242' };
  const VECK = '#a86a52';
  function yta(t) {
    const d = document.createElement('canvas'); d.width = 512; d.height = 576;
    const g = d.getContext('2d'); g.drawImage(t.image, 0, 0, 512, 576); g.setTransform(512 / 160, 0, 0, 576 / 180, 256, 320); g.lineCap = g.lineJoin = 'round';
    const n = new THREE.CanvasTexture(d); n.colorSpace = THREE.SRGBColorSpace; n.anisotropy = 4; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.offset.copy(t.offset); n.repeat.copy(t.repeat);
    kast.push(n);
    return [n, g];
  }
  // munnen som var där: huden hos DL, skäggstubben och skägget (kopierade nerifrån) hos de andra
  function sudda(g, k, t) {
    if (k === 'dl') { g.clearRect(-60, 6, 120, 64); g.strokeStyle = VECK; g.globalAlpha = 0.55; g.lineWidth = 1.5; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 5.5, 26.5, 3, 0.35, Math.PI - 0.35); g.stroke(); } g.globalAlpha = 1; return; }
    const [y0, h, till] = k === 'dt' ? [62, 11, [27, 37.5, 48, 56]] : [55, 16, [32, 43]];
    const sx = t.image.width / 160; const sy = t.image.height / 180; const b = k === 'dt' ? 33 : 25;
    g.save(); g.beginPath(); if (k === 'dt') g.roundRect(-b, 30, b * 2, 31, 9); else g.ellipse(0, 45, b, 11.5, 0, 0, 7); g.clip(); g.clearRect(-60, 20, 120, 50);
    for (const y of till) for (const q of [-1, 1]) { g.save(); if (q < 0) g.scale(-1, 1); g.drawImage(t.image, 80 * sx, (y0 + 100) * sy, 26 * sx, h * sy, -0.4, y, 34, h + 0.6); g.restore(); }
    g.restore();
  }
  // (samlad: raka och låga, DL med det ena en aning högre. gillar: det ena uppe, inte samma hos alla)
  const LYFT = { samlad: { dl: [0, -2.2], dt: [0, 0], dj: [0.8, 0.8] }, gillar: { dl: [0, -6], dt: [-5.5, 0], dj: [0.6, -5] } };
  function brynen(g, k, sort) {
    g.strokeStyle = BRYN[k]; g.lineWidth = k === 'dj' ? 7 : 5;
    for (const q of [-1, 1]) {
      g.beginPath(); const l = LYFT[sort] && LYFT[sort][k][q < 0 ? 0 : 1];
      if (LYFT[sort]) { const b = l < -4 ? 2 : 0; g.moveTo(q * 8.5, -14.6 + l * 0.7); g.quadraticCurveTo(q * 21, -20.6 + l - b, q * 35.5, -19 + l * 0.9); g.stroke(); continue; }
      if (sort === 'fast') { g.moveTo(q * 9, -14.5); g.quadraticCurveTo(q * 21, -21.5, q * 35, -18.5); } else if (sort === 'oro') { g.moveTo(q * 8, -23.5); g.quadraticCurveTo(q * 20, -19.5, q * 35, -11.5); } else { g.moveTo(q * 8, -11); g.quadraticCurveTo(q * 20, -20, q * 35, -21); }
      g.stroke();
    }
    if (sort === 'fast' || LYFT[sort]) return;
    g.strokeStyle = VECK; g.lineWidth = 1.7; g.globalAlpha = 0.65;
    if (sort === 'oro') for (const [y, b] of [[-32, 15], [-38, 11]]) { g.beginPath(); g.moveTo(-b, y + 2); g.quadraticCurveTo(0, y - 2.4, b, y + 2); g.stroke(); } else for (const x of [-3, 3]) { g.beginPath(); g.moveTo(x, -22); g.lineTo(x * 0.7, -11); g.stroke(); }
    g.globalAlpha = 1;
  }
  function ogonen(g, k, sort) {
    const lin = k === 'dj' ? '#24160f' : '#3a2418';
    for (const q of [-1, 1]) {
      g.strokeStyle = lin; g.lineWidth = 3.4;
      if (sort === 'knip') {
        g.beginPath(); g.moveTo(q * 34, -8.5); g.quadraticCurveTo(q * 22, -4, q * 11, -1.5); g.quadraticCurveTo(q * 22, 1, q * 33, 5.5); g.stroke();
        g.strokeStyle = VECK; g.globalAlpha = 0.6; g.lineWidth = 1.6; for (const [a, d] of [[-10, -5], [-2, 0], [6, 5]]) { g.beginPath(); g.moveTo(q * 37, a); g.lineTo(q * 45, a + d * 0.8); g.stroke(); } g.globalAlpha = 1;
      } else if (sort === 'blanga') {
        // blänger: locket snett ner mot näsan, och hela irisen syns under det
        g.save(); g.beginPath(); g.moveTo(q * 9, -2.5); g.lineTo(q * 34, -11); g.quadraticCurveTo(q * 37, -2, q * 30, 3.5); g.quadraticCurveTo(q * 19, 7, q * 9, -2.5); g.closePath(); g.fillStyle = '#f7f1ea'; g.fill(); g.clip();
        for (const [c, x, y, r] of [[k === 'dj' ? '#5a3a24' : '#6f8ea8', 0, -1.6, 5.6], ['#140e0c', 0, -1.6, 2.9], ['#ffffff', -1.7, -3.4, 1.2]]) { g.fillStyle = c; g.beginPath(); g.arc(q * 20.5 + x, y, r, 0, 7); g.fill(); }
        g.restore(); g.lineWidth = 3.6; g.beginPath(); g.moveTo(q * 7.5, -2); g.lineTo(q * 35.5, -11.5); g.stroke();
      } else if (sort === 'slut') {
        g.beginPath(); g.moveTo(q * 10, -3); g.quadraticCurveTo(q * 22, 4.5, q * 34, -1); g.stroke();
      } else if (sort === 'skarp') {
        // stadig blick under ett rakt lock, och det undre en aning spänt
        g.save(); g.beginPath(); g.moveTo(q * 10, -1.6); g.quadraticCurveTo(q * 21, -11.6, q * 34, -4.8); g.quadraticCurveTo(q * 24, 5, q * 10, -1.6); g.closePath(); g.fillStyle = '#f7f1ea'; g.fill(); g.clip();
        for (const [c, x, y, r] of [[k === 'dj' ? '#5a3a24' : '#6f8ea8', 0, -2.6, 5.5], ['#140e0c', 0, -2.6, 2.8], ['#ffffff', -1.8, -4.5, 1.2]]) { g.fillStyle = c; g.beginPath(); g.arc(q * 21.5 + x, y, r, 0, 7); g.fill(); }
        g.restore(); g.lineWidth = 3.6; g.beginPath(); g.moveTo(q * 9, -1.2); g.quadraticCurveTo(q * 21, -12, q * 35.5, -5); g.stroke();
        g.strokeStyle = VECK; g.globalAlpha = 0.45; g.lineWidth = 1.4; g.beginPath(); g.moveTo(q * 14, 5); g.quadraticCurveTo(q * 23, 7.6, q * 31, 3.6); g.stroke(); g.globalAlpha = 1;
      } else if (sort === 'oppna') {
        // öppna, med blicken på det hen gör
        g.save(); g.beginPath(); g.moveTo(q * 10, -1.5); g.quadraticCurveTo(q * 22, -13, q * 34, -3); g.quadraticCurveTo(q * 23, 6.5, q * 10, -1.5); g.closePath(); g.fillStyle = '#f7f1ea'; g.fill(); g.clip();
        for (const [c, x, y, r] of [[k === 'dj' ? '#5a3a24' : '#6f8ea8', 0, -2.6, 5.6], ['#140e0c', 0, -2.6, 2.8], ['#ffffff', -1.8, -4.6, 1.3]]) { g.fillStyle = c; g.beginPath(); g.arc(q * 21.5 + x, y, r, 0, 7); g.fill(); }
        g.restore(); g.lineWidth = 3.4; g.beginPath(); g.moveTo(q * 9, -1); g.quadraticCurveTo(q * 22, -13.4, q * 35.5, -3); g.stroke();
      } else {
        // halvslutna: locket hänger över halva ögat, och blicken ligger lågt
        g.save(); g.beginPath(); g.moveTo(q * 10, -2); g.quadraticCurveTo(q * 22, -6.5, q * 34, -2.5); g.quadraticCurveTo(q * 23, 6.5, q * 10, -2); g.closePath(); g.fillStyle = '#f7f1ea'; g.fill(); g.clip();
        for (const [c, x, y, r] of [[k === 'dj' ? '#5a3a24' : '#6f8ea8', 0, 0.6, 5.2], ['#140e0c', 0, 0.6, 2.6], ['#ffffff', -1.6, -1, 1.2]]) { g.fillStyle = c; g.beginPath(); g.arc(q * 21.5 + x, y, r, 0, 7); g.fill(); }
        g.restore(); g.lineWidth = 3.6; g.beginPath(); g.moveTo(q * 9, -1.8); g.quadraticCurveTo(q * 22, -7, q * 35, -2.4); g.stroke();
      }
      // påsarna under ögonen
      if (sort !== 'knip' && sort !== 'oppna' && sort !== 'skarp') { g.strokeStyle = VECK; g.globalAlpha = 0.6; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q * 13, 7.5); g.quadraticCurveTo(q * 22, 11, q * 31, 7); g.stroke(); g.globalAlpha = 1; }
    }
  }
  function munnen(g, sort, x) {
    const [y, w] = [x.y, x.w];
    const tander = (h) => { g.strokeStyle = 'rgba(90,60,50,.5)'; g.lineWidth = 1; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * w * 0.24, y - h); g.lineTo(i * w * 0.225, y + h); g.stroke(); } };
    const kant = () => { g.strokeStyle = '#5a1f1a'; g.lineWidth = 2.6; g.stroke(); };
    if (sort === 'rak') {
      // stängd, en aning bestämd
      g.strokeStyle = '#6a2a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(-w * 0.5, y + 0.8); g.quadraticCurveTo(0, y - 1.6, w * 0.5, y + 1.2); g.stroke();
      g.strokeStyle = VECK; g.globalAlpha = 0.6; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w * 0.26, y + 7.5); g.quadraticCurveTo(0, y + 9, w * 0.26, y + 7.5); g.stroke(); g.globalAlpha = 1;
    } else if (sort === 'stram' || sort === 'gillar') {
      // stram: stängd, rak och bred, med käken spänd. gillar: likadan, men ena mungipan har dragit sig uppåt
      const u = sort === 'gillar' ? 3.4 : 0; const b = w * 0.68;
      g.strokeStyle = '#6a2a22'; g.lineWidth = 3.3; g.beginPath(); g.moveTo(-b, y + 0.6); g.bezierCurveTo(-b * 0.4, y - 0.5 + u * 0.35, b * 0.5, y - 0.5 + u * 0.35, b, y + 0.6 - u); g.stroke();
      g.strokeStyle = VECK; g.globalAlpha = 0.7; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-b - 3, y - 2); g.quadraticCurveTo(-b - 4.6, y + 0.8, -b - 3, y + 3.6); g.moveTo(b + 3, y - 2.4 - u * 1.3); g.quadraticCurveTo(b + 4.8 + u * 0.3, y + 0.6 - u, b + 3, y + 3.4 - u * 0.6); g.stroke();
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(-w * 0.3, y + 8.2); g.quadraticCurveTo(0, y + 9.4, w * 0.3, y + 8.2); g.stroke(); g.globalAlpha = 1;
    } else if (sort === 'pressad') {
      // hopbiten, med mungiporna neråt
      g.strokeStyle = '#6a2a22'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(-w * 0.8, y + 4.5); g.bezierCurveTo(-w * 0.4, y - 4, w * 0.3, y - 3.5, w * 0.8, y + 5); g.stroke();
      g.strokeStyle = VECK; g.globalAlpha = 0.7; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-w * 0.42, y + 10); g.quadraticCurveTo(0, y + 6.5, w * 0.42, y + 10); g.stroke(); g.globalAlpha = 1;
    } else if (sort === 'bit') {
      const h = x.h * 0.62;
      const form = () => { g.beginPath(); g.moveTo(-w, y - h * 0.3); g.quadraticCurveTo(0, y - h * 0.95, w, y - h * 0.3); g.quadraticCurveTo(w * 1.16, y + h * 0.35, w * 0.95, y + h * 0.75); g.quadraticCurveTo(0, y + h * 0.4, -w * 0.95, y + h * 0.75); g.quadraticCurveTo(-w * 1.16, y + h * 0.35, -w, y - h * 0.3); g.closePath(); };
      form(); g.fillStyle = '#f4eee2'; g.fill(); g.save(); g.clip(); tander(h * 1.3); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-w * 1.2, y + h * 0.3); g.quadraticCurveTo(0, y - h * 0.22, w * 1.2, y + h * 0.3); g.stroke(); g.restore(); form(); kant();
    } else {
      // öppen: 'vral' vidöppen med båda tandraderna, 'flam' hänger öppen med tungan, 'pust' en liten rund
      const [a, h] = sort === 'vral' ? [w * 1.02, x.h * 0.98] : sort === 'flam' ? [w * 0.72, x.h * 0.86] : [w * 0.4, x.h * 0.42];
      const form = () => { g.beginPath(); if (sort === 'pust') g.ellipse(0, y, a, h, 0, 0, 7); else { g.moveTo(-a, y - h * 0.5); g.quadraticCurveTo(0, y - h * 1.02, a, y - h * 0.5); g.bezierCurveTo(a * 1.12, y + h * 0.3, a * 0.75, y + h, 0, y + h); g.bezierCurveTo(-a * 0.75, y + h, -a * 1.12, y + h * 0.3, -a, y - h * 0.5); g.closePath(); } };
      form(); g.fillStyle = '#3d0f0d'; g.fill(); g.save(); g.clip();
      if (sort !== 'pust') {
        g.fillStyle = '#f4eee2'; g.beginPath(); g.moveTo(-a * 1.2, y - h * 1.2); g.lineTo(a * 1.2, y - h * 1.2); g.lineTo(a * 1.1, y - h * 0.28); g.quadraticCurveTo(0, y - h * 0.62, -a * 1.1, y - h * 0.28); g.closePath(); g.fill();
        if (sort === 'vral') { g.beginPath(); g.moveTo(-a, y + h * 1.1); g.lineTo(a, y + h * 1.1); g.lineTo(a * 0.8, y + h * 0.58); g.quadraticCurveTo(0, y + h * 0.84, -a * 0.8, y + h * 0.58); g.closePath(); g.fill(); }
        g.fillStyle = '#b04a44'; g.beginPath(); g.ellipse(0, y + h * (sort === 'vral' ? 0.42 : 0.62), a * 0.56, h * (sort === 'vral' ? 0.24 : 0.46), 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(80,20,18,.6)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, y + h * 0.3); g.lineTo(0, y + h * 0.66); g.stroke();
      }
      g.restore(); form(); kant();
    }
    // vecken från näsan ner mot mungiporna
    if (x.veck && !['pressad', 'rak', 'stram', 'gillar'].includes(sort)) { g.strokeStyle = VECK; g.globalAlpha = 0.6; g.lineWidth = 1.7; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 12, 25); g.quadraticCurveTo(q * (w + 7), 28, q * (w + 6), y + 2); g.stroke(); } g.globalAlpha = 1; }
  }
  const droppe = (g, x, y, z) => { g.fillStyle = 'rgba(216,238,250,.94)'; g.beginPath(); g.moveTo(x, y - 5.6 * z); g.quadraticCurveTo(x + 3.9 * z, y + 0.4 * z, x, y + 3 * z); g.quadraticCurveTo(x - 3.9 * z, y + 0.4 * z, x, y - 5.6 * z); g.fill(); g.strokeStyle = 'rgba(70,96,120,.55)'; g.lineWidth = 0.7; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 0.9 * z, y + 0.2, 0.9 * z, 0, 7); g.fill(); };
  // rodnaden över hela ansiktet, och svetten: rännilar och droppar (mer för varje steg)
  const SVETT = [[-38, -36, 1.2], [31, -42, 1.4], [-12, -48, 1], [45, -14, 1.1], [-47, -8, 1.3], [12, -37, 1.2], [-27, -47, 1.1], [48, 14, 1.2], [-49, 20, 1.1]];
  function hetta(g, rod, svett, under) {
    if (rod) {
      g.save(); g.globalCompositeOperation = under ? 'destination-over' : 'source-over';
      const h = g.createRadialGradient(0, -4, 12, 0, -4, 66); h.addColorStop(0, `rgba(206,52,36,${0.24 * rod})`); h.addColorStop(0.7, `rgba(206,52,36,${0.18 * rod})`); h.addColorStop(1, 'rgba(206,52,36,0)'); g.fillStyle = h; g.fillRect(-70, -72, 140, 140);
      for (const q of [-1, 1]) { const c = g.createRadialGradient(q * 34, 17, 0, q * 34, 17, 19); c.addColorStop(0, `rgba(208,50,36,${0.46 * rod})`); c.addColorStop(1, 'rgba(208,50,36,0)'); g.fillStyle = c; g.fillRect(q * 34 - 19, -2, 38, 38); }
      g.restore();
    }
    SVETT.slice(0, svett).forEach(([x, y, z], i) => {
      if (svett > 4 && i % 2 === 0) { g.strokeStyle = 'rgba(226,242,250,.6)'; g.lineWidth = 1.8 * z; g.beginPath(); g.moveTo(x - 0.5, y - 17 * z); g.quadraticCurveTo(x + 1.5, y - 9 * z, x, y - 3 * z); g.stroke(); }
      droppe(g, x, y, z);
    });
  }
  // [bryn, ögon, mun, rodnad, svett]
  const MINER = {
    bas: ['samlad', 'skarp', 'stram', 0, 0],
    // (det som är ett skratt i affären)
    skratt: ['gillar', 'skarp', 'gillar', 0, 0],
    fokus: ['fast', 'oppna', 'rak', 0, 0],
    fokusblund: ['fast', 'slut', 'rak', 0, 0],
    tungt: ['oro', 'halv', 'pressad', 0, 0],
    bit: ['ilska', 'knip', 'bit', 0.45, 3],
    kamp: ['ilska', 'knip', 'bit', 0.8, 6],
    vral: ['ilska', 'knip', 'vral', 1, 9],
    flam: ['oro', 'halv', 'flam', 0.8, 7],
    pust: ['oro', 'halv', 'pust', 0.8, 7],
    slut: ['oro', 'slut', 'flam', 0.85, 9],
  };
  // Var dragen sitter i minen (rum-min.js), efter ritningarna ovanför: ögonlocken och blicken, munnen och brynen
  const OGA = { skarp: [-7.55, 0.9], oppna: [-7.7, 2.1], halv: [-4.55, 2.1, 0, 3.2], blanga: [-6.9, 3.5, 1, 1], knip: [-4.5, 0.2], slut: [1.2, 2.3, 0, 3] };
  const BRYNEN = { fast: [-14.5, -19, -18.5], oro: [-23.5, -18.5, -11.5], ilska: [-11, -18, -21] };
  // (vila: hur huvudet hålls, nicken och lutningen. Bara i de miner man har när man inte lyfter, och inte i 'aj': då är
  // huvudet redan intill boxningssäcken)
  const VILA = { skratt: [-0.03, 0.035], tungt: [0.045, 0.02], smyg: [0.02, 0.03], visslar: [-0.03, 0.03] };
  function dragen(k, namn, [b, o, m]) {
    const d = new Float32Array(20); const [t0, b0, x, y] = OGA[o]; const X = MUN[k]; const { w, h } = X;
    d[T1] = d[T2] = t0; d[B1] = d[B2] = b0; d[X1] = x || 0; d[X2] = -(x || 0); d[Y1] = d[Y2] = y || 0;
    const o1 = m === 'vral' ? [w * 1.02, h * 0.98] : [w * 0.72, h * 0.86]; const hb = h * 0.62;
    const mu = { rak: [w * 0.5, 0.8, 1.2, -0.3, -0.3], stram: [w * 0.68, 0.6, 0.6, -0.2, -0.2], gillar: [w * 0.68, 0.6, -2.8, 0.25, 0.25], pressad: [w * 0.8, 4.5, 5, -1.6, -1.6], bit: [w, 0.2 * hb, 0.2 * hb, -0.62 * hb, 0.57 * hb], pust: [w * 0.4, 0, 0, -0.42 * h, 0.42 * h] }[m] || [o1[0], -o1[1] * 0.5, -o1[1] * 0.5, -0.76 * o1[1], o1[1]];
    [d[MX], d[MW], d[MV], d[MH], d[MT], d[MB]] = [0, mu[0], ...mu.slice(1).map((q) => X.y + q)];
    const br = (q) => { if (BRYNEN[b]) return BRYNEN[b]; const l = LYFT[b][k][q]; return [-14.6 + 0.7 * l, -18.7 + 0.9 * l - (l < -4 ? 1 : 0), -19 + 0.9 * l]; };
    [d[BIV], d[BMV], d[BYV]] = br(0); [d[BIH], d[BMH], d[BYH]] = br(1);
    return { drag: d, vila: VILA[namn] || [0, 0], slutna: o === 'slut' || o === 'knip' };
  }
  // Hur fort minen kommer: ansträngningen genast, och lugnet efteråt i sin egen takt (sekunder)
  const TID = { bas: 0.95, skratt: 0.75, fokus: 0.6, tungt: 0.95, bit: 0.26, kamp: 0.24, vral: 0.18, flam: 0.38, pust: 0.34, slut: 0.7, fokusblund: 1, snark: 0.7, snarkut: 0.6, smyg: 0.5, visslar: 0.5, allvar: 0.5, aj: 0.16, arg: 0.4, skall: 0.22 };
  const mintid = (namn) => TID[namn] || 0.5;
  const MUN = { dl: { y: 45, w: 21, h: 16, veck: true }, dt: { y: 46, w: 24, h: 17, veck: false }, dj: { y: 46, w: 17, h: 13, veck: false } };
  function minan(k, namn, [b, o, m, rod, svett]) {
    const [t, g] = yta(tex[k]);
    g.clearRect(-50, -34, 100, 46);
    if (k !== 'dj') sudda(g, k, tex[k]);
    hetta(g, rod, 0, true);
    let sk = null;
    if (k === 'dj') { if (tex.dj_skagg) { const [s, q] = yta(tex.dj_skagg); sudda(q, k, tex.dj_skagg); munnen(q, m, MUN.dj); sk = s; } } else munnen(g, m, MUN[k]);
    brynen(g, k, b); ogonen(g, k, o); hetta(g, 0, svett);
    return { bas: t, skagg: sk, ...dragen(k, namn, [b, o, m]) };
  }
  // en till, första gången den behövs (rum-gym-sack.js)
  const mina = (o1, namn, spec) => { if (!o1.min[namn]) o1.min[namn] = minan(o1.k, namn, spec); };
  function miner(k) {
    const ut = {};
    for (const [namn, spec] of Object.entries(MINER)) ut[namn] = minan(k, namn, spec);
    return ut;
  }

  // ---------- svetten ----------

  // Dropparna faller från pannan, näsan och hakan, och blir blöta fläckar där de landar. Fläckarna torkar.
  const N = 40; const FL = 46;
  const dropp = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -1], [0.5, -0.87], [0.86, -0.5], [1, 0], [0.88, 0.45], [0.6, 0.95], [0.28, 1.6], [0, 2.3]].map(([x, y]) => new THREE.Vector2(x, y)), 12), new THREE.MeshStandardMaterial({ color: '#c3d6e0', roughness: 0.08, emissive: '#3f5462', emissiveIntensity: 0.5, transparent: true, opacity: 0.78 }), N);
  const flack = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0b0d0e', roughness: 0.12, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), FL);
  for (const m of [dropp, flack]) { m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scen.add(m); }
  flack.receiveShadow = true; kast.push(dropp, flack);
  const D = Array.from({ length: N }, () => ({ pa: false, p: V(0, 0, 0), f: V(0, 0, 0), r: 1 }));
  const F1 = Array.from({ length: FL }, () => ({ s: 0, p: V(0, 0, 0), r: 1 }));
  let nd = 0; let nf = 0; const M4 = new THREE.Matrix4(); const Q0 = new THREE.Quaternion(); const S3 = V(1, 1, 1); const pp = V(0, 0, 0);
  function dropp1(o1, kraft = 0) {
    const d = D[nd = (nd + 1) % N]; const P = o1.F.head; const a = slump(-1, 1); const hog = slump(-0.9, 0.55);
    // (en punkt på huvudet: pannan, tinningen eller hakan, strax utanför huden)
    pp.set(Math.sin(a * 1.1) * P.rx * 1.02 * Math.sqrt(1 - hog * hog * 0.8), hog * P.ry, Math.cos(a * 1.1) * P.rz * 1.06 * Math.sqrt(1 - hog * hog * 0.8));
    o1.g.hc.updateWorldMatrix(true, false); d.p.copy(pp).applyMatrix4(o1.g.hc.matrixWorld);
    d.f.set(slump(-1, 1) * (14 + 150 * kraft) + a * 60 * kraft, slump(0, 1) * 130 * kraft, 10 + 60 * kraft * slump(0, 1)); d.r = slump(1.1, 1.9); d.pa = true;
  }
  // En bild fram. (Bara när någon är svettig: annars är det ingenting som ritas.)
  let levde = false;
  function droppar(dt, folk) {
    for (const o1 of folk) {
      if (o1.svettas > 0.02) { o1.nastaD = (o1.nastaD || 0) - dt * o1.svettas; while (o1.nastaD < 0) { o1.nastaD += slump(0.1, 0.3); dropp1(o1); } }
      o1.svett += ((o1.vat || 0) - o1.svett) * (1 - Math.exp(-dt * 0.5));
      if (o1.flackar) { o1.flackar.visible = o1.svett > 0.02; o1.flackar.material.opacity = kl(o1.svett); }
    }
    if (!levde && !D.some((d) => d.pa)) return;
    let lever = false;
    D.forEach((d, i) => {
      if (d.pa) {
        lever = true; d.f.y -= 620 * dt; d.p.addScaledVector(d.f, dt); const y = golv(d.p.x, d.p.z);
        if (d.p.y < y + 1) { d.pa = false; const f = F1[nf = (nf + 1) % FL]; f.p.set(d.p.x, y + 0.35 + (nf % 9) * 0.02, d.p.z); f.s = 1; f.r = d.r * slump(2.4, 4.4); }
      }
      const l = d.pa ? 1 + Math.min(1.1, Math.abs(d.f.y) / 420) : 0; M4.compose(d.p, Q0, S3.set(d.r * (l ? 1 : 0), d.r * l, d.r * (l ? 1 : 0))); dropp.setMatrixAt(i, M4);
    });
    F1.forEach((f, i) => { if (f.s > 0) { lever = true; f.s -= dt / 45; } const r = f.s > 0 ? f.r * Math.min(1, f.s * 3) * Math.min(1, (1 - f.s) * 400 + 0.3) : 0; M4.compose(f.p, Q0, S3.set(r, 1, r)); flack.setMatrixAt(i, M4); });
    dropp.instanceMatrix.needsUpdate = flack.instanceMatrix.needsUpdate = true;
    dropp.visible = flack.visible = lever; levde = lever;
  }

  // Svetten på tröjan: en krage som rinner ner i en spets på bröstet, och under armarna.
  function flackar(o1) {
    const F = o1.F; const T = F.torso;
    const rita = (g, W, H) => {
      // (mjuk kant: många tunna lager)
      const vat = (f) => { g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = 'rgba(12,10,16,.052)'; for (let i = 13; i >= 0; i--) { f(); g.lineWidth = i * 3.4; g.fill(); if (i) g.stroke(); } };
      const spets = (x, b, h) => { g.beginPath(); g.moveTo(x - b, -30); g.bezierCurveTo(x - b * 0.9, h * 0.35, x - b * 0.42, h * 0.5, x - b * 0.12, h * 0.9); g.quadraticCurveTo(x, h * 1.02, x + b * 0.16, h * 0.86); g.bezierCurveTo(x + b * 0.5, h * 0.52, x + b * 0.86, h * 0.4, x + b, -30); g.closePath(); };
      vat(() => spets(W * 0.5, W * 0.13, H * 0.74)); vat(() => spets(W, W * 0.15, H * 0.8)); vat(() => spets(0, W * 0.15, H * 0.8));
      for (const x of [0.25, 0.75]) vat(() => { g.beginPath(); g.ellipse(W * x, H * 0.12, W * 0.075, H * 0.34, 0, 0, 7); });
      // (tonas ut uppåt: duken slutar en bit under kragen)
      const ton = g.createLinearGradient(0, 0, 0, H * 0.34); ton.addColorStop(0, '#000'); ton.addColorStop(0.35, 'rgba(0,0,0,.62)'); ton.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = ton; g.fillRect(0, 0, W, H * 0.34); g.globalCompositeOperation = 'source-over';
    };
    const map = v.canvasTex(512, 256, rita); kast.push(map);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(F.w * 1.004, F.w * 0.958, T * 0.7, 44, 1, true, -Math.PI, Math.PI * 2), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.55, depthWrite: false, opacity: 0 }));
    m.position.y = T * 0.55; m.scale.z = (F.depth / F.w) * 1.015; m.renderOrder = -1; m.visible = false; o1.g.chest.add(m);
    return m;
  }

  // ---------- ställningarna ----------

  // Armhävningen. u: 0 uppe, 1 nere (över 1: på mattan). s: höften under (+) eller över (−) den raka linjen, i cm. v: ena
  // axeln före den andra. n: huvudets lutning framåt, r: på sned. ut: armarna glider utåt på golvet. sk: hur de skakar.
  function armh(o1, q, sk = 0) {
    const F = o1.F; const t = G.nu(); const Lb = F.legs * BENEN * 0.985; const Tb = F.torso - 10; const gx = F.w * o1.satt.tio[0]; const fx = o1.satt.tio[1];
    const upp = 8 + Math.sqrt(o1.len ** 2 - (gx - F.w * 0.88) ** 2) - 3; const ner = F.depth + 13;
    const za = -(Lb + Tb) * Math.cos(Math.asin(kl(((upp + ner) / 2 - 19) / (Lb + Tb), -0.9, 0.9))) + 3;
    const dar = sk * (Math.sin(t * 41) + 0.6 * Math.sin(t * 57 + 1));
    const s = Math.max(-Math.min(Lb, Tb) * 0.8, Math.min(Math.min(Lb, Tb) * 0.8, q.s + o1.satt.tio[3]));
    const d = Math.sqrt(Lb * Lb - s * s) + Math.sqrt(Tb * Tb - s * s);
    let y = lerp(upp, ner, q.u) + dar * 0.8; const ya = 19 - 7 * mjuk((q.u - 1) * 4);
    let z = za + Math.sqrt(Math.max(1, d * d - (y - ya) ** 2));
    // (skjuter hen rumpan bakåt räcker armarna inte så högt: axlarna sjunker)
    const nar = Math.sqrt(Math.max(1, o1.len ** 2 - (gx - F.w * 0.88) ** 2 - z * z)) + 5; if (y > nar) { y = nar; z = za + Math.sqrt(Math.max(1, d * d - (y - ya) ** 2)); }
    // höften: där benen och ryggen möts
    const bas = Math.atan2(y - ya, z - za); const vb = Math.asin(kl(s / Lb, -0.95, 0.95)); const a = bas - vb;
    const hy = Math.max(F.depth * 0.72, ya + Lb * Math.sin(a)); const hz = za + Lb * Math.cos(a);
    const lut = LUGN - Math.atan2(y - hy, z - hz);
    const ta = 1.1 + 0.45 * mjuk((q.u - 1) * 4);
    const p = { hoft: [hy, hz], hx: dar * 0.5 + (q.x || 0), lut, vrid: q.v, rygg: 1, huvud: [-lut + q.n + o1.satt.tio[4] * mjuk(2 - 2 * Math.abs(q.r)) * mjuk((1.15 - q.u) * 6), 0, q.r + 0.012 * dar], fot: [[-fx, za, 0, ya - 13, ta], [fx, za, 0, ya - 13, ta]], kna: [V(-0.1, -1, 0.2), V(0.1, -1, 0.2)] };
    const ut = q.ut || 0;
    p.armar = [0, 1].map((i) => ({ l: 1, hand: 'vila', p: V(sp(i) * (gx + 17 * ut), 6, 13 * ut), y: V(-sp(i) * (0.12 + 0.3 * ut), 0, 1), z: V(0, 1, 0), pole: V(sp(i), 0.2 + 0.5 * mjuk((q.u - 0.8) * 3), -0.5) }));
    return varld(p, { ...MA, y: 4 }, F);
  }
  // Fusket: knäna i mattan och fötterna i vädret, armarna böjs knappt, och huvudet gör resten. u: 0 uppe, 1 nere
  function knan(o1, u) {
    const F = o1.F; const Tb = F.torso - 10; const gx = F.w * o1.satt.tio[0]; const L = o1.th + Tb; const upp = 8 + Math.sqrt(o1.len ** 2 - (gx - F.w * 0.88) ** 2) - 3; const ner = F.depth + 13; const yk = 7;
    const zk = 3 - Math.sqrt(Math.max(1, L * L - ((upp + ner) / 2 - yk) ** 2)); const y = lerp(upp, ner, 0.3 * u); const z = zk + Math.sqrt(Math.max(1, L * L - (y - yk) ** 2)); const k = o1.th / L; const hy = lerp(yk, y, k); const hz = lerp(zk, z, k); const lut = LUGN - Math.atan2(y - hy, z - hz); const v = 1.3 - 0.14 * u;
    const p = { hoft: [hy, hz], lut, rygg: 1, huvud: [-lut + 0.06 + 0.5 * u, 0, 0], fot: [-F.w * 0.62, F.w * 0.62].map((x) => [x, zk - o1.sh * Math.cos(v), 0, yk + o1.sh * Math.sin(v) - 13, LUGN + v + 0.2]), kna: [V(-0.1, -1, 0.1), V(0.1, -1, 0.1)] };
    p.armar = [0, 1].map((i) => ({ l: 1, hand: 'vila', p: V(sp(i) * gx, 6, 0), y: V(-sp(i) * 0.12, 0, 1), z: V(0, 1, 0), pole: V(sp(i), 0.2 + 0.5 * mjuk((u - 0.8) * 3), -0.5) }));
    return varld(p, { ...MA, y: 4 }, F);
  }
  // På alla fyra: knäna i mattan, huvudet hänger. a: andningen −1–1
  function fyra(o1, a, n = 0.62, S = { ...MA, y: 4 }) {
    const F = o1.F; const zh = -F.torso * 0.86; const hy = o1.th + 5 + 1.2 * a; const Tb = F.torso - 10;
    const y = Math.min(Math.sqrt(o1.len ** 2 - (F.w * 0.3) ** 2) - 4, hy + Tb * 0.62) - 3 + 2.2 * a; const lut = Math.acos(kl((y - hy) / Tb, -0.9, 0.95));
    const p = { hoft: [hy, zh], lut, rygg: 0.6, huvud: [-lut + n - 0.05 * a, 0, 0], fot: [[-F.w * 0.4, zh - o1.sh * 0.98, 0, -4, 1.5], [F.w * 0.4, zh - o1.sh * 0.98, 0, -4, 1.5]], kna: [V(0, -0.6, 1), V(0, -0.6, 1)] };
    const z = zh + Tb * Math.sin(lut);
    p.armar = [0, 1].map((i) => ({ l: 1, hand: 'vila', p: V(sp(i) * F.w * 1.18, 6, z + 4), y: V(-sp(i) * 0.12, 0, 1), z: V(0, 1, 0), pole: V(sp(i), 0.2, -0.5) }));
    return varld(p, S, F);
  }
  // Står dubbelvikt med händerna på knäna och flåsar. d: hur djupt (1 = längst ner)
  function knahand(o1, a, d = 1, S = { ...MA, z: MA.z + STAR_Z }) {
    const F = o1.F; const lut = 0.92 * d + 0.045 * a; const hy = o1.hoft - F.legs * 0.15 * d + 0.8 * a; const hz = -15 * d;
    const p = { hoft: [hy, hz], lut, rygg: 0.5, huvud: [-lut * 0.62 + 0.16 - 0.09 * a, 0, 0], fot: [[-F.w * 0.52, 0, -0.28], [F.w * 0.52, 0, 0.28]], kna: [V(-0.3, 0, 1), V(0.3, 0, 1)] };
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * F.w * 0.6, 13 + o1.sh * 0.97 + 8, 17), y: V(-sp(i) * 0.25, -0.75, 0.55), z: V(sp(i) * 0.25, 0.55, 0.8), pole: V(sp(i), 0.15, -0.35) }));
    return varld(p, { x: S.x, z: S.z, vr: S.vr, y: golvY(S) }, F);
  }

  // Tröttheten (o1.slut) i det hen gör sedan: framåt med ryggen, huvudet hänger, knäna ger efter, och bröstet går.
  // p: en ställning innan den blir rummets (varld). m: hur mycket.
  function trott(o1, p, m = Math.max(o1.slut, o1.motv || 0)) {
    if (m < 0.01) return p;
    const a = G.andas(o1);
    p.hoft[0] -= o1.F.legs * 0.035 * m - 0.7 * a * o1.slut; p.lut = (p.lut || 0) + 0.2 * m + 0.035 * a * o1.slut;
    if (p.huvud) p.huvud = [p.huvud[0] + 0.2 * m - 0.1 * a * o1.slut, p.huvud[1], p.huvud[2]];
    return p;
  }

  // ---------- betala ----------

  const vill = () => !G.avbryt();
  const skvatt = (o1, n, kraft = 1) => { for (let i = 0; i < n; i++) dropp1(o1, kraft); };
  function* betala(o1) {
    const { blanda, hall } = G; const F = o1.F;
    const an = () => G.andas(o1);
    // (munnen går med andningen: öppen in, rund ut)
    const flasa = () => { o1.minNu = an() > -0.1 ? 'flam' : 'pust'; };
    const q = { u: 0, s: 0, v: 0, n: 0.12, r: 0, ut: 0 };
    let sk = 0;
    // till en annan ställning på mattan, på tid; kurva: hur, skak: hur armarna darrar på vägen
    function* till(mal, tid, { kurva = mjuk, skak = 0, min } = {}) {
      const f = { ...q }; const s0 = sk; tid *= TAKT * o1.satt.tio[2];
      for (let u = 0; u < 1;) {
        u = Math.min(1, u + G.dt() / tid); const e = kurva(u); for (const k of Object.keys(mal)) q[k] = lerp(f[k], mal[k], e);
        sk = lerp(s0, skak, Math.min(1, u * 3)); if (min) o1.minNu = min; else if (min === null) flasa();
        o1.P = armh(o1, q, sk); yield;
      }
    }
    function* flas(tid, mer = 1) { const s0 = { ...q }; tid *= TAKT; yield* hall(o1, () => { flasa(); const a = an(); return armh(o1, { ...s0, u: s0.u + 0.03 * a * mer, s: s0.s - 2 * a * mer, n: s0.n - 0.07 * a * mer }, sk * 0.5); }, (s) => s > tid); }
    const orka = (u) => u ** 1.7 * (1 - u) + mjuk(u) * u; // trögt i början

    // Fram till kanten: tittar ner på mattan, suckar, och skakar på huvudet.
    o1.minNu = 'tungt';
    yield* hall(o1, (s) => { const p = G.staende(o1); const b = mjuk(s / 0.5) * mjuk((2.1 - s) / 0.4); const suck = Math.sin(Math.PI * kl((s - 0.35) / 1.1)); p.hoft[0] += 1.6 * suck; p.lut += 0.05 * b - 0.09 * suck; p.huvud = [p.huvud[0] + 0.2 * b - 0.16 * suck, 0.2 * Math.sin((s - 1) * 9) * mjuk((s - 1) * 4) * mjuk((2.1 - s) / 0.4), p.huvud[2]]; return G.star(o1, undefined, 0, o1, p); }, (s) => s > 2.1 || !vill());
    if (!vill()) { o1.minNu = 'bas'; return false; }
    yield* blanda(o1, () => G.huk(o1), 0.95);
    yield* blanda(o1, () => armh(o1, q), 1.1);
    yield* hall(o1, () => armh(o1, q), (s) => s > 0.35);

    // (samma svårigheter, men inte i samma ordning som förra gången: tre till sex, och sju till nio)
    const manus = [...MANUS[o1.vem]]; for (const [a, b] of [[2, 5], [6, 8]]) for (let i = b; i > a; i--) { const j = Math.min(i, a + Math.floor(slump(0, i - a + 1))); [manus[i], manus[j]] = [manus[j], manus[i]]; }
    let klart = 0; const FU = G.fusk(); const fu = FU.nar(o1, 'armar', 10, 3, 7);
    for (let i = 1; i <= 10 && vill(); i++) {
      if (i === fu) { i += yield* FU.armar(o1, () => armh(o1, q, sk * 0.5), (u) => knan(o1, u), (n) => { klart = i + n - 1; G.antal(klart); }, () => !vill()); if (!vill()) break; }
      const tr = i / 10; const vad = manus[i - 1].split(' ');
      o1.flas = tr; o1.slut = Math.max(o1.slut, 0.12 + 0.78 * tr); o1.svettas = 0.25 + 2.6 * tr * tr; o1.vat = tr;
      const min = i < 3 ? 'tungt' : i < 6 ? 'bit' : 'kamp'; const dr = 0.1 + 1.15 * tr * tr; const hjass = 0.1 + 0.2 * tr;
      if (vad.includes('vek')) {
        // Armarna viker sig: ner på mattan med hela kroppen, kinden i gummit, och så upp igen, axlarna först.
        yield* till({ u: 0.14, n: 0.3 }, 0.35, { skak: 1.7, min: 'vral' });
        yield* till({ u: 1.3, s: 2, n: 0.2, r: o1.sida * 0.5, ut: 0.4 }, 0.34, { kurva: (u) => u * u, skak: 0.4 }); skvatt(o1, 7);
        yield* till({ u: 1.24, r: o1.sida * 1.02, n: 0.08 }, 0.22, { min: 'slut' }); yield* till({ u: 1.3 }, 0.18);
        sk = 0; yield* flas(1.5 + 0.5 * tr, 0.8);
        yield* till({ r: 0, n: 0.1, ut: 0, u: 1.12 }, 0.6, { min: 'kamp', skak: 0.4 });
      } else {
        // ner
        yield* till({ u: 1, s: 3 + 7 * tr, n: hjass + 0.1, v: 0 }, 0.85 + 0.35 * tr, { min, skak: dr * 0.4 });
        yield* till({ u: 1.02 }, 0.1 + 0.14 * tr, { skak: dr * 0.6 });
      }
      // och upp
      if (vad.includes('fast') && vill()) {
        // Halvvägs är det stopp: står och skakar, sjunker, tar i allt som finns, och kommer upp.
        const tio = i === 10; const M = tio ? 0.5 : 0.56;
        yield* till({ u: M, s: 6 }, 0.75, { kurva: (u) => 1 - (1 - u) ** 2, min: 'kamp', skak: dr });
        yield* till({ u: M + 0.07, s: 12, n: hjass + 0.22, v: 0.07 * o1.sida }, tio ? 1.15 : 0.8, { skak: 1.5 }); skvatt(o1, 3, 0.5);
        if (tio) { yield* till({ u: M - 0.08, s: 7, v: -0.08 * o1.sida }, 0.5, { min: 'vral', skak: 1.9 }); yield* till({ u: M + 0.12, s: 15 }, 0.75, { skak: 2.1, kurva: (u) => u * u }); skvatt(o1, 4, 0.7); }
        yield* till({ u: 0.02, s: 3, v: 0, n: hjass - 0.12 }, tio ? 1.5 : 1.05, { kurva: orka, min: 'vral', skak: 1.6 });
      } else if (vad.includes('svank')) {
        // axlarna kommer upp, höften blir kvar, och åker upp efteråt
        yield* till({ u: 0.34, s: 26, n: hjass - 0.16 }, 0.75 + 0.3 * tr, { min: i > 7 ? 'vral' : i < 4 ? 'bit' : 'kamp', skak: dr });
        yield* till({ u: 0.26, s: 29 }, 0.25, { skak: dr * 1.1 });
        yield* till({ u: 0.02, s: -11, n: hjass + 0.12 }, 0.55 + 0.15 * tr, { skak: dr });
        yield* till({ s: 2 }, 0.3, { skak: dr * 0.5 });
      } else if (vad.includes('sned')) {
        // den starka armen först, och den andra efter
        yield* till({ u: 0.46, v: 0.24 * o1.sida, s: 9, r: 0.12 * o1.sida }, 0.7 + 0.2 * tr, { min: 'kamp', skak: dr });
        yield* till({ u: 0.4, v: 0.26 * o1.sida }, 0.3, { skak: dr * 1.25, min: i > 6 ? 'vral' : 'kamp' });
        yield* till({ u: 0.02, v: 0, s: 3, r: 0 }, 0.6 + 0.2 * tr, { skak: dr });
      } else yield* till({ u: 0, s: 2, n: hjass }, 0.75 + 0.65 * tr, { kurva: orka, min, skak: dr });
      G.antal(i); klart = i;
      if (i === 10) break;
      if (vad.includes('paus')) {
        // rumpan upp i vädret, huvudet mellan armarna, och luft
        yield* till({ s: -F.legs * 0.6, u: 0.05, n: 0.5, v: 0 }, 0.7, { min: null }); sk = 0.25; yield* flas(1.5, 0.9); yield* till({ s: 2, u: 0, n: hjass }, 0.6, { min: 'tungt' });
      } else if (vad.includes('hang')) { yield* till({ n: 0.46, s: 7 }, 0.35, { min: null, skak: dr * 0.5 }); yield* flas(0.7, 0.7); yield* till({ n: hjass, s: 2 }, 0.25); } else yield* flas(0.22 + 0.25 * tr, 0.6);
    }

    if (klart === 10) {
      // Uppe, ett ögonblick, och så slocknar det: raklång med armarna utåt och kinden i mattan.
      yield* till({ u: 0, n: 0 }, 0.3, { min: 'vral', skak: 2 });
      G.klar(o1);
      yield* till({ u: 0.2, s: 8, n: 0.3 }, 0.3, { min: 'slut', skak: 1.8 });
      yield* till({ u: 1.32, s: 2, r: o1.sida * 0.55, n: 0.2, ut: 0.6 }, 0.36, { kurva: (u) => u * u }); skvatt(o1, 9);
      yield* till({ u: 1.24, r: o1.sida * 1.06, n: 0.06, ut: 0.95 }, 0.24); yield* till({ u: 1.32, ut: 1 }, 0.2);
      sk = 0; o1.slut = 1; o1.svettas = 1.6; o1.vat = 1;
      { const s0 = { ...q }; yield* hall(o1, (s) => { const a = an(); o1.minNu = s < 1.5 ? 'slut' : a > -0.1 ? 'flam' : 'pust'; return armh(o1, { ...s0, u: s0.u - 0.045 * (a + 1), s: s0.s + 1.5 * a, n: s0.n - 0.03 * a }, 0); }, (s) => s > 3.6); }
      yield* till({ r: 0, n: 0.2, ut: 0.3, u: 1.15 }, 0.8, { min: 'kamp', skak: 0.5 });
    }
    // Upp: på alla fyra, händerna på knäna, och till sist rak i ryggen, nästan.
    if (klart > 3) {
      const l = klart === 10 ? 1 : 0.45;
      yield* blanda(o1, () => { flasa(); return fyra(o1, an()); }, 1.1);
      yield* hall(o1, () => { flasa(); return fyra(o1, an()); }, (s) => s > 1.7 * l);
      o1.minNu = 'kamp'; yield* blanda(o1, () => G.huk(o1), 0.95);
      yield* blanda(o1, () => knahand(o1, an()), 0.95);
      yield* hall(o1, () => { flasa(); return knahand(o1, an()); }, (s) => s > 3.4 * l);
    } else yield* blanda(o1, () => G.huk(o1), 0.9);
    G.plats(o1);
    o1.minNu = 'bas';
    yield* blanda(o1, () => G.star(o1), 1.1);
    return klart === 10;
  }
  // Hämtar andan vid sidan av mattan: dubbelvikt, rätar på sig, och ner igen.
  function* andan(o1, tid, bryt) {
    const { blanda } = G; const fran = G.nu(); const an = () => G.andas(o1);
    yield* blanda(o1, () => knahand(o1, an(), 0.92, o1), 0.9);
    const f1 = G.nu(); while (G.nu() - fran < tid && !bryt()) { o1.minNu = 'bas'; o1.P = knahand(o1, an(), 0.92 + 0.05 * Math.sin((G.nu() - f1) * 0.9), o1); yield; }
    yield* blanda(o1, () => G.star(o1), 1.2);
  }

  // Det som går av sig självt: orken kommer tillbaka och svetten torkar, långsamt.
  function vila(o1, dt, pagar) {
    if (!pagar) { o1.slut *= Math.exp(-dt / 48); if (o1.slut < 0.03) o1.slut = 0; o1.svettas = o1.slut > 0.3 ? (o1.slut - 0.3) * 1.5 : 0; o1.vat = kl(o1.slut * 1.6); }
    o1.motv += ((o1.motvillig ? 1 : 0) - o1.motv) * (1 - Math.exp(-dt * 2.4));
  }
  // Minen när hen inte gör något särskilt: flåsar så länge hen är slut, och ser tung ut på väg till mattan.
  function minen(o1) {
    const m = o1.minNu || 'bas'; if (m !== 'bas' && !(m === 'skratt' && o1.slut > 0.35)) return m;
    if (o1.slut > 0.3 || (m === 'bas' && o1.flas > 0.62)) return G.andas(o1) > -0.1 ? 'flam' : 'pust';
    return o1.motvillig || o1.slut > 0.14 ? 'tungt' : m;
  }
  // Bröstkorgen: vidgas med varje andetag.
  function brostet(o1) { const m = 0.24 + 0.76 * Math.max(o1.slut, o1.flas * 0.5); const a = G.andas(o1); o1.g.chest.scale.set(1 + 0.022 * m * a, 1 + 0.012 * m * a, 1 + 0.085 * m * (a + 0.4)); }

  function ny(o1) { o1.min = miner(o1.k); o1.ans = minspel(o1.k); o1.ans.satt(o1.min.bas, 0); for (const m of [o1.g.face, o1.g.skagg]) if (m) m.material.userData.bland.minOga.value.set([-22, 12, -2, 0, 22, 12, -2, 0]); Object.assign(o1, { slut: 0, svett: 0, svettas: 0, vat: 0, motv: 0, motvillig: false, sida: o1.vem === 'DT' ? -1 : 1 }); o1.flackar = flackar(o1); }
  return { ny, mina, mintid, fyra, knahand, betala, andan, vila, minen, trott, brostet, droppar, knan, armh };
}
