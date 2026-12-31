// Stereon i gymmet: måtten, det som är skrivet för hand, och delarna som rör sig. Lådan, kassettstället och hantelstället
// är med i rummets stomme (stereoStomme), och allt annat som står still finns bara i bilden (scripts/rum/gym-stereo.js).
// Ljudet är i rum-gym-ljud.js, det man trycker på i rum-gym-stereo-nara.js, och banden och kanalerna i rum-gym-banden.js.
//
// ÄNDRAS ETT MÅTT, ETT BAND ELLER EN KANAL: kör node scripts/rum/gym.mjs, för namnen står i bilden av rummet.
import { BAND, KANALER } from './rum-gym-banden.js';

// Stereon i sina egna axlar: mitt på hantelställets skiva, y uppåt, z ut mot rummet (z: fronten). I cm.
export const STEREO = {
  w: 156, h: 82, d: 34, z: 17,
  skala: { x: 0, y: 70, w: 92, h: 12.5 }, kant: 7, kraft: { x: -62, y: 70, r: 7.6 }, vol: { x: 62, y: 70, r: 7.6 },
  hogtalare: { x: 54, y: 32.5, r: 21.5 }, lucka: { x: 0, y: 36, w: 52, h: 33 }, vu: { x: 0, y: 57, w: 40, h: 2.2, n: 14 },
  tangenter: { x: [-20.25, -6.75, 6.75, 20.25], y: 9.5, w: 12.4, h: 8 },
};
// Kassettstället och lappen med kanalerna, lika stora och på var sin sida om stereon (x från stereons mitt, y från golvet).
// Stället sticker ut från väggen, och sitter därför lite närmare: så är de lika långt bort när man står framför.
const RADER = 12;
export const STALL = { x: 126, y: 102, w: 53, d: 31, n: RADER, steg: 8 }; // (överkanten går fri från boxhandskarna, som hänger framför)
export const LAPP = { x: -136, y: 102, w: 58, h: 103, vrid: 0.01, topp: 4.6, marg: 5.7 };
export const KASSETT = { w: 47, h: 29.5, t: 6.2 };
export const MHZ = [87.5, 108.5];
export const fack = (i) => ((STALL.n - 1) / 2 - i) * STALL.steg;
export const lappRad = (i) => LAPP.h / 2 - LAPP.topp - (i + 0.5) * STALL.steg;
export const skalaX = (p) => STEREO.skala.x + (p - 0.5) * (STEREO.skala.w - 2 * STEREO.kant);
// Mitten av det man ser när man har gått fram, och hur långt bort kameran är
export const FRAMME = { y: 138, D: 420 };
export const naraVyn = (MATT) => ({ fov: 27, p: [MATT.band.x, FRAMME.y, MATT.BAK + FRAMME.D], m: [MATT.band.x, FRAMME.y, MATT.BAK], minst: 1.6 });

// ---------- det som är skrivet för hand ----------

const PAPPER = ['#ece4cb', '#e6e6dc', '#e9dfae', '#ece4cb', '#dfe3e0', '#e8dcc0', '#e9dfae', '#e6e6dc', '#e8dcc0', '#dfe3e0', '#ece4cb', '#e9dfae'];
const PENNA = ['#1b1a18', '#1c2a55', '#1b1a18', '#5b1a16', '#1b1a18', '#1c2a55', '#1b1a18', '#1c2a55', '#5b1a16', '#1b1a18', '#1c2a55', '#1b1a18'];
function skrivet(g, txt, x, y, vidd, storlek) { g.font = `700 ${storlek}px Caveat`; const w = g.measureText(txt).width; g.save(); g.translate(x, y); if (w > vidd) g.scale(vidd / w, 1); g.fillText(txt, 0, 0); g.restore(); }
// Ryggen på ett band, som den syns i stället (W × H bildpunkter)
export function ryggBild(g, W, H, i) {
  const s = W / KASSETT.w; g.fillStyle = '#1a1b1d'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, W, 0.35 * s);
  g.save(); g.translate(W / 2, H / 2); g.rotate([0.004, -0.006, 0.003, 0.007, -0.004, 0.005, -0.003, 0.006, -0.005, 0.004, -0.007, 0.003][i % 12]); const w = 43 * s; const h = 5 * s;
  g.fillStyle = PAPPER[i % 12]; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(90,60,20,.12)'; g.fillRect(-w / 2, h / 2 - 0.5 * s, w, 0.5 * s);
  g.fillStyle = PENNA[i % 12]; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; skrivet(g, BAND[i].namn, -w / 2 + 1.6 * s, 1.55 * s, w - 3.2 * s, 5.5 * s); g.restore();
}
// Bandets framsida (sida: 0 är A och 1 är B). kvar: hur mycket som är kvar på den vänstra rullen, 0–1
export function kassettBild(g, W, H, i, sida = 0, kvar = 1) {
  const s = W / KASSETT.w; g.save(); g.scale(s, s); const w = KASSETT.w; const h = KASSETT.h; const x = w / 2;
  g.fillStyle = '#232427'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 0.3; g.strokeRect(0.5, 0.5, w - 1, h - 1);
  for (const [a, b] of [[1.7, 1.7], [w - 1.7, 1.7], [1.7, h - 1.7], [w - 1.7, h - 1.7]]) { g.fillStyle = '#0d0d0f'; g.beginPath(); g.arc(a, b, 0.75, 0, 7); g.fill(); g.fillStyle = '#76787a'; g.beginPath(); g.arc(a, b, 0.5, 0, 7); g.fill(); }
  // etiketten, med linjer, sidan och namnet
  g.fillStyle = PAPPER[i % 12]; g.fillRect(3.2, 2.2, w - 6.4, 20.4); g.fillStyle = 'rgba(60,70,110,.3)'; g.fillRect(3.2, 9.2, w - 6.4, 0.22);
  g.fillStyle = '#a5231c'; g.fillRect(3.2, 10.4, w - 6.4, 1.1);
  g.fillStyle = PENNA[i % 12]; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; skrivet(g, BAND[i].namn, 9.4, 8.2, w - 14.4, 7);
  g.fillStyle = '#17181a'; g.font = '5.6px Anton'; g.fillText(sida ? 'B' : 'A', 4.8, 8.4);
  // fönstret, med rullarna: det spelade går över från den ena till den andra
  g.fillStyle = '#131416'; g.beginPath(); g.roundRect(8.6, 12.6, w - 17.2, 9, 4.5); g.fill();
  for (const [q, d] of [[-1, kvar], [1, 1 - kvar]]) { const r = Math.sqrt(3 ** 2 + d * (6.4 ** 2 - 3 ** 2)); g.save(); g.beginPath(); g.rect(x - 6.6, 13.4, 13.2, 7.4); g.clip(); g.fillStyle = '#4a2f22'; g.beginPath(); g.arc(x + q * 9.6, 17.1, r + 1.9, 0, 7); g.fill(); g.restore(); }
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 0.2; g.strokeRect(x - 6.6, 13.4, 13.2, 7.4);
  for (const q of [-1, 1]) { g.fillStyle = '#d8d5ca'; g.beginPath(); g.arc(x + q * 9.6, 17.1, 3, 0, 7); g.fill(); g.fillStyle = '#131416'; g.beginPath(); g.arc(x + q * 9.6, 17.1, 2.2, 0, 7); g.fill(); }
  // nederdelen, med hålen
  g.fillStyle = '#2c2d31'; g.beginPath(); g.moveTo(8, h); g.lineTo(10, 24); g.lineTo(w - 10, 24); g.lineTo(w - 8, h); g.fill(); g.fillStyle = '#0c0c0d'; for (const q of [-11, -5.5, 5.5, 11]) { g.beginPath(); g.arc(x + q, 27, 0.9, 0, 7); g.fill(); }
  g.restore();
}
// Kanalerna på lappen (g är i cm, från lappens övre vänstra hörn)
export function lappBild(g) {
  g.textBaseline = 'alphabetic';
  KANALER.forEach((k, i) => { const y = LAPP.topp + (i + 1) * STALL.steg - 2; g.fillStyle = '#1c2a55'; g.textAlign = 'right'; skrivet(g, k.f.toFixed(1).replace('.', ','), 19.6, y, 13, 6.4); g.textAlign = 'left'; g.fillStyle = '#1b1a18'; skrivet(g, k.namn, 23, y, LAPP.w - 26, 7.6); });
}

// ---------- stommen ----------

// Det som sticker ut från väggen, så att bilden följer med rätt när kameran går fram: lådan, stället och hantlarna.
export function stereoStomme({ THREE, nat, lada, svarv, V, pinne, grupp }, MATT) {
  const G = (x, y, z, p = grupp) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const { BAK } = MATT; const B = MATT.band; const S = STEREO;
  const hantlar = [];
  // Hantelstället: stolparna, hyllorna och hantlarnas huvuden (siffrorna och skaften finns bara i bilden)
  {
    const g = G(MATT.hylla, 0, BAK + 34);
    for (const s of [-1, 1]) { lada(7, 116, 7, 'stal', s * 80, 58, 13, g, 1.4); lada(7, 116, 7, 'stal', s * 80, 58, -13, g, 1.4); lada(9, 4, 40, 'stal', s * 80, 2, 0, g); lada(6, 5, 26, 'stal', s * 80, 113, 0, g); }
    for (const [i, y] of [33, 84].entries()) {
      for (const z of [-11, 13]) lada(158, 5, 4, 'stal', 0, y, z, g, 1); const b = lada(158, 1.6, 30, 'stal', 0, y - 1.5, 1, g, 0.5); b.rotation.x = 0.12;
      for (let j = 0; j < 5; j++) {
        const h = G(-62 + j * 31, y + 15.5, 5, g); h.scale.setScalar(i ? 0.8 : 0.97); h.rotation.x = Math.PI / 2; hantlar.push([h, i ? 5 + j : 12 + j * 2]);
        for (const q of [-1, 1]) { const x = nat(svarv(THREE, [[0, 7], [11.6, 7], [14, 4.8], [14, -4.8], [11.6, -7], [3, -7]], 6), 'gummi', h); x.position.y = q * 20; x.rotation.y = Math.PI / 6; }
      }
    }
    lada(170, 3, 42, 'plywood', 0, 116.4, 0, g, 0.6);
  }
  // Lådan och handtaget
  {
    const g = G(B.x, B.y, B.z); lada(S.w, S.h, S.d, 'plast', 0, S.h / 2 + 1.5, 0, g, 4.5);
    for (const s of [-1, 1]) lada(5, 12, 6, 'plast', s * 63, S.h + 4, -3, g, 1.6); lada(131, 5.6, 7, 'plast', 0, S.h + 9, -3, g, 2.6);
  }
  // Kassettstället
  {
    const t = 2.6; const { w, d, n, steg } = STALL; const h = n * steg + 0.6; const s = G(B.x + STALL.x, STALL.y, BAK);
    lada(w + 2 * t, t, d, 'ramv', 0, h / 2 + t / 2, d / 2, s, 0.5); lada(w + 2 * t, t, d, 'ramv', 0, -h / 2 - t / 2, d / 2, s, 0.5); for (const q of [-1, 1]) lada(t, h, d - 0.4, 'rams', q * (w + t) / 2, 0, d / 2 - 0.2, s, 0.5);
    lada(w, h, 1, 'svart', 0, 0, 0.8, s); for (let i = 1; i < n; i++) lada(w, 1, d - 1.6, 'plywood', 0, fack(i) + steg / 2, d / 2 - 0.6, s, 0.3);
    for (let i = 0; i < n; i++) lada(KASSETT.w, KASSETT.t, KASSETT.h, 'plast', bandX(i), fack(i) - steg / 2 + 0.5 + KASSETT.t / 2, d - 0.8 - KASSETT.h / 2, s, 0.5);
  }
  return { hantlar };
}
// (ingen har ställt in dem precis rakt)
export const bandX = (i) => [0.8, -1.4, 1.9, -0.6, 1.2, -1.9, 0.2, -1, 1.5, -0.4, 1.7, -1.6][i % 12];

// ---------- det som rör sig ----------

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const mj = (x) => { const t = kl(x); return t * t * (3 - 2 * t); }; const bl = (a, b, m) => a + (b - a) * m;
const OPPEN = 0.44; // så långt luckan fälls ut, i radianer
const NER = 0.82; // härifrån sitter bandet i luckan (p, 0 i stället och 1 på plats)

// ovan(mesh): samma sak en gång till, ovanpå det som tonar bort gänget när kameran är framme (rum-gym-lokal.js)
//   → { band, steg(d, x), satt(id), byt(id), bytt(f), ruta() }
//     steg(d, x)     x: { pa, radio, p, vol, bas, tot, gar, spol, rull, sida, kanal, nere: tangenten som hålls nere } och nara (0–1)
//     satt(i)        bandet i luckan, direkt (-1: inget); byt(i): det flyger dit, och det som satt där flyger hem
//     bytt(f)        f(i, inne) när ett band har åkt in i luckan (inne) eller är på väg ut
export function stereo3d({ THREE, MATT, ror, ovan, LATT }) {
  const B = MATT.band; const { BAK } = MATT; const S = STEREO; const Z = S.z;
  const g = new THREE.Group(); g.position.set(B.x, B.y, B.z); ror.add(g);
  const M = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, ...o });
  const duk = (w, h, px, rita) => { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const k = c.getContext('2d'); k.scale(px, px); rita(k, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const PX = LATT ? 14 : 18;
  const plan = (w, h, m, x, y, z, p = g) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); p.add(q); return q; };
  const klara = []; const klar = (q) => { ovan(q); klara.push(q); return q; };

  // Skalan lyser, och visaren går över den
  const sken = klar(plan(S.skala.w, S.skala.h, M({ map: duk(S.skala.w, S.skala.h, 4, (c, w, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#a8803a'); l.addColorStop(0.55, '#c79b4a'); l.addColorStop(1, '#8a6630'); c.fillStyle = l; c.fillRect(0, 0, w, h); }), blending: THREE.AdditiveBlending }), S.skala.x, S.skala.y, Z + 1.5));
  const visare = klar(plan(0.9, S.skala.h - 0.6, M({ color: '#b3210f' }), 0, S.skala.y, Z + 1.7));
  // Lampan i strömbrytaren, och strecket på volymen
  const lampa = klar(plan(11, 11, M({ map: duk(11, 11, 14, (c) => { const r = c.createRadialGradient(5.5, 5.5, 0, 5.5, 5.5, 5.5); r.addColorStop(0, 'rgba(255,150,40,.42)'); r.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = r; c.fillRect(0, 0, 11, 11); c.strokeStyle = '#ffd27a'; c.lineWidth = 0.7; c.lineCap = 'round'; c.beginPath(); c.arc(5.5, 5.7, 2.2, -Math.PI / 2 + 0.6, 1.5 * Math.PI - 0.6); c.moveTo(5.5, 2.8); c.lineTo(5.5, 5.5); c.stroke(); }) }), S.kraft.x, S.kraft.y, Z + 2.95));
  const ratt = new THREE.Group(); ratt.position.set(S.vol.x, S.vol.y, Z + 5.95); g.add(ratt); const streck = klar(plan(0.9, 3, M({ color: '#e8e1cb' }), 0, 4, 0, ratt));
  // Lysdioderna, från mitten och ut: de släckta, och så många som lyser
  const dioder = (farg) => { const p = []; const ix = []; const n = S.vu.n / 2; const st = S.vu.w / S.vu.n; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = s * (i + 0.5) * st; const b = p.length / 3; p.push(x - st * 0.36, -0.7, 0, x + st * 0.36, -0.7, 0, x + st * 0.36, 0.7, 0, x - st * 0.36, 0.7, 0); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setIndex(ix); const q = new THREE.Mesh(G, M({ color: farg })); q.position.set(S.vu.x, S.vu.y, Z + 1); g.add(q); return klar(q); };
  dioder('#3a1a12'); const lyser = dioder('#ffb04a'); lyser.position.z += 0.1; lyser.geometry.setDrawRange(0, 0);
  // Tangenterna som är nere
  const nere = S.tangenter.x.map((x) => { const q = klar(plan(S.tangenter.w - 0.4, S.tangenter.h - 0.2, M({ color: '#0c0b09', opacity: 0.5 }), x, S.tangenter.y, Z + 4.5)); q.visible = false; return q; });
  // Mitten av högtalarna, som rör sig med basen
  const kon = duk(16, 16, 8, (c) => { const r = c.createRadialGradient(8, 5.5, 0.5, 8, 8, 7.8); r.addColorStop(0, '#8b8a80'); r.addColorStop(0.55, '#66665f'); r.addColorStop(0.93, '#3f3e3a'); r.addColorStop(1, 'rgba(40,39,36,0)'); c.fillStyle = r; c.beginPath(); c.arc(8, 8, 8, 0, 7); c.fill(); });
  const koner = [-1, 1].map((s) => { const q = klar(plan(15.6, 15.6, M({ map: kon }), s * S.hogtalare.x, S.hogtalare.y, Z + 2.2)); q.visible = false; return q; });
  // Ringen på lappen, runt kanalen som hörs
  const lapp = new THREE.Group(); lapp.position.set(B.x + LAPP.x, LAPP.y, BAK + 2.7); lapp.rotation.z = LAPP.vrid; ror.add(lapp);
  const ring = klar(plan(LAPP.w - 5, STALL.steg + 2.4, M({ map: duk(LAPP.w - 5, STALL.steg + 2.4, PX, (c, w, h) => { c.strokeStyle = '#a5231c'; c.lineWidth = 0.62; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = -2.5 + (i / 90) * 6.75; const r = 1 - 0.045 * (i / 90) + 0.02 * Math.sin(a * 2.3); const x = w / 2 + Math.cos(a) * (w / 2 - 1.2) * r; const y = h / 2 + Math.sin(a) * (h / 2 - 1.1) * (r + 0.05 * Math.cos(a)); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }) }), 0, 0, 0, lapp)); ring.visible = false;

  // Luckan: en ram med glas, som fälls ut nertill
  const L = S.lucka; const lucka = new THREE.Group(); lucka.position.set(L.x, L.y - L.h / 2, Z + 1.3); g.add(lucka);
  const glas = klar(plan(L.w, L.h, M({ map: duk(L.w, L.h, PX, (c, w, h) => {
    c.fillStyle = 'rgba(12,14,16,.2)'; c.fillRect(0, 0, w, h); const l = c.createLinearGradient(0, 0, w, h); for (const [a, f] of [[0.2, 0], [0.24, 0.1], [0.4, 0.07], [0.44, 0], [0.5, 0], [0.53, 0.06], [0.58, 0]]) l.addColorStop(a, `rgba(255,250,235,${f})`); c.fillStyle = l; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1c1c1d'; c.lineWidth = 2.6; c.strokeRect(1.3, 1.3, w - 2.6, h - 2.6); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 0.22; c.strokeRect(0.3, 0.3, w - 0.6, h - 0.6); c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeRect(2.6, 2.6, w - 5.2, h - 5.2);
  }) }), 0, L.h / 2, 0.9, lucka));

  // ---------- banden ----------

  // Ett band med framsidan, ryggen och de mörka sidorna i en enda bild. Två räcker: det i luckan och det som byter plats med det.
  const { w: kw, h: kh, t: kt } = KASSETT; const AH = kh + kt + 2;
  const ryggY = (i) => STALL.y + fack(i) - STALL.steg / 2 + 0.5 + kt / 2;
  function ettband() {
    const c = document.createElement('canvas'); c.width = Math.round(kw * PX); c.height = Math.round(AH * PX); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const G = new THREE.BoxGeometry(kw, kh, kt); const uv = G.attributes.uv; const a = new Float32Array(72).fill(1); const ruta = (sida, y0, y1, ljus) => { for (let j = 0; j < 4; j++) { const k = sida * 4 + j; uv.setY(k, 1 - (y0 + (1 - uv.getY(k)) * (y1 - y0)) / AH); a.fill(ljus, k * 3, k * 3 + 3); } };
    // (sidorna i lådan: +x, -x, +y, -y, +z, -z; ryggen är +y)
    for (const [s, l] of [[0, 0.8], [1, 0.8], [3, 0.5], [5, 0.7]]) ruta(s, AH - 1.6, AH - 0.4, l); ruta(4, 0, kh, 1); ruta(2, kh, kh + kt, 1); G.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const m = new THREE.Mesh(G, M({ map: t, vertexColors: true, depthWrite: true })); m.rotation.order = 'YXZ'; ror.add(m); klar(m);
    const nav = duk(5, 5, PX, (k) => { k.translate(2.5, 2.5); k.fillStyle = '#d8d5ca'; for (let i = 0; i < 6; i++) { k.rotate(Math.PI / 3); k.fillRect(-0.36, 1.25, 0.72, 1.1); } }); const hjul = [-1, 1].map((s) => klar(plan(5, 5, M({ map: nav }), s * 9.6, kh / 2 - 17.1, kt / 2 + 0.06, m)));
    // det tomma facket där det satt
    const tomt = klar(plan(STALL.w, STALL.steg - 1, M({ map: duk(STALL.w, STALL.steg - 1, 6, (k, w, h) => { k.fillStyle = '#14100a'; k.fillRect(0, 0, w, h); const l = k.createLinearGradient(0, h * 0.35, 0, h); l.addColorStop(0, '#1d150c'); l.addColorStop(1, '#6d5029'); k.fillStyle = l; k.beginPath(); k.moveTo(4.5, h * 0.35); k.lineTo(w - 4.5, h * 0.35); k.lineTo(w, h); k.lineTo(0, h); k.fill(); }), depthWrite: true }), 0, 0, 0, ror));
    const x = { m, hjul, tomt, i: -1, p: 0, mal: 0, ritad: '', t, c };
    x.satt = (i) => { x.i = i; m.visible = tomt.visible = i >= 0; if (i >= 0) { tomt.position.set(B.x + STALL.x, STALL.y + fack(i), BAK + STALL.d - 0.6); x.rita(0, 1); } };
    x.rita = (sida, kvar) => { const s = `${x.i}|${sida}|${Math.round(kvar * 40)}`; if (s === x.ritad) return; x.ritad = s; const k = c.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#26272a'; k.fillRect(0, 0, c.width, c.height); kassettBild(k, c.width, kh * PX, x.i, sida, kvar); k.save(); k.setTransform(1, 0, 0, 1, 0, Math.round(kh * PX)); ryggBild(k, c.width, kt * PX, x.i); k.restore(); t.needsUpdate = true; };
    x.satt(-1); return x;
  }
  const tva = [ettband(), ettband()]; let dorr = 0; let beskt = () => {};
  const V = (x, y, z) => new THREE.Vector3(x, y, z); const hem = V(); const ut = V(); const fram = V(); const inne = V(); const hav = V(B.x, B.y + L.y - L.h / 2, B.z + Z + 1.3);
  // Var bandet är: ut ur facket, i en båge upp framför luckan medan det vänder sig, och ner i den
  function plats(x) {
    const { m, p, i } = x; hem.set(B.x + STALL.x + bandX(i), ryggY(i), BAK + STALL.d - 0.8 - kh / 2); ut.copy(hem).setZ(hem.z + kh + 6); fram.set(hav.x, hav.y + L.h / 2 + 9, hav.z + 26);
    const a = dorr * OPPEN; const iLuckan = (o) => { const y = L.h / 2 + o; const z = -kt / 2 + 0.5; inne.set(hav.x, hav.y + y * Math.cos(a) - z * Math.sin(a), hav.z + y * Math.sin(a) + z * Math.cos(a)); };
    if (p < 0.2) { m.position.lerpVectors(hem, ut, mj(p / 0.2)); m.rotation.set(Math.PI / 2, 0, 0); } else if (p < 0.66) { const q = mj((p - 0.2) / 0.46); m.position.lerpVectors(ut, fram, q); m.position.z += 26 * Math.sin(q * Math.PI); m.position.y += 8 * Math.sin(q * Math.PI); m.rotation.set(bl(Math.PI / 2, OPPEN * 0.8, mj((p - 0.24) / 0.36)), 0, 0.06 * Math.sin(q * Math.PI)); } else { const q = mj((p - 0.66) / (NER - 0.66)); iLuckan(0); m.position.lerpVectors(fram, inne, q); m.rotation.set(bl(OPPEN * 0.8, a, q), 0, 0); }
  }
  function flytta(d) {
    // (luckan är öppen när något ska igenom den)
    const vill = tva.some((x) => x.i >= 0 && ((x.mal && x.p > 0.3 && x.p < NER) || (!x.mal && x.p > 0.6))); dorr = kl(dorr + (vill ? d / 0.22 : -d / 0.2));
    for (const x of tva) {
      if (x.i < 0) continue; const andra = tva.find((y) => y !== x);
      if (x.mal) { const vanta = andra.i >= 0 && !andra.mal && andra.p > 0.5; const grans = vanta || dorr < 1 ? (x.p < NER ? 0.62 : 1) : NER; if (x.p < NER) x.p = Math.min(Math.max(grans, x.p), x.p + d / 1.15, NER); else if (dorr <= 0 && x.p < 1) { x.p = 1; beskt(x.i, true); } } else if (x.p >= NER) { if (dorr >= 1) x.p = NER - 0.001; } else { x.p = Math.max(0, x.p - d / 1.05); if (!x.p) { x.satt(-1); continue; } }
      plats(x);
    }
    lucka.rotation.x = dorr * OPPEN;
  }
  const iLucka = () => tva.find((x) => x.i >= 0 && x.mal) || null;
  function satt(i) { for (const x of tva) x.satt(-1); if (i >= 0) { const x = tva[0]; x.satt(i); x.mal = x.p = 1; plats(x); } dorr = 0; lucka.rotation.x = 0; }
  // i: bandet som ska in (-1: bara ut med det som sitter där)
  function byt(i, direkt = false) {
    if (direkt) { satt(i); beskt(i, i >= 0); return; }
    const nu = iLucka(); if (nu && nu.i === i) return; if (nu) { nu.mal = 0; if (nu.p >= NER) beskt(nu.i, false); }
    if (i < 0) return; let x = tva.find((y) => y.i === i); if (!x) { x = tva.find((y) => y.i < 0) || tva.filter((y) => y !== nu)[0]; x.satt(i); x.p = 0; } x.mal = 1;
  }
  let tot = 0; let snurr = 0; let mork = 1; // (mork: 1 med lamporna tända, och mörkare på natten. Det som lyser i stereon gör det ändå)
  const natt = (n) => { mork = 1 - 0.88 * n; };
  function steg(d, x) {
    flytta(d); const ljus = bl(0.72, 1, kl(x.nara || 0)) * mork; streck.material.color.set('#e8e1cb').multiplyScalar(mork); ring.material.color.setScalar(mork); for (const q of [...tva.flatMap((y) => [y.m, y.tomt, ...y.hjul]), glas, ...koner]) q.material.color.setRGB(0.8 * ljus, 0.68 * ljus, 0.46 * ljus); // (lampornas varma ljus)
    sken.visible = x.pa; sken.material.opacity = x.radio ? 0.62 : 0.26; lampa.visible = x.pa; visare.position.x = skalaX(x.p); visare.material.color.set(x.pa && x.radio ? '#d42a12' : '#7c1b0f').multiplyScalar(x.pa ? 1 : mork);
    ratt.rotation.z = (135 - 270 * x.vol) * Math.PI / 180;
    tot += (x.tot - tot) * (x.tot > tot ? 0.6 : 1 - Math.exp(-d * 7)); lyser.geometry.setDrawRange(0, 12 * Math.round(tot * (S.vu.n / 2)));
    nere.forEach((q, i) => { q.visible = (i === 1 && x.gar) || (i === 0 && x.spol < 0) || (i === 2 && x.spol > 0) || x.nere === i; });
    for (const q of koner) { q.visible = x.tot > 0.02; q.scale.setScalar(1 + 0.1 * x.bas); }
    const i = KANALER.findIndex((k) => k.id === x.kanal); ring.visible = i >= 0; if (i >= 0) ring.position.set(0.4, lappRad(i) - 0.2, 0);
    const b = iLucka(); if (b && b.p >= NER) { b.rita(x.sida, x.rull); snurr += d * (x.gar ? 1.6 : x.spol * 19); b.hjul.forEach((h) => { h.rotation.z = -snurr; }); }
  }
  // hörnen av det man trycker på för att gå fram
  const ruta = () => [[LAPP.x - LAPP.w / 2, STALL.y - LAPP.h / 2], [STALL.x + STALL.w / 2 + 3, B.y + S.h + 14]].flatMap(([x, y], i, l) => [V(B.x + x, y, BAK + 20), V(B.x + x, l[1 - i][1], BAK + 20)]);
  return { steg, natt, satt, byt, bytt: (f) => { beskt = f; }, flyger: () => tva.some((x) => x.i >= 0 && (x.mal ? x.p < 1 : true)), ruta, iLucka: () => { const x = iLucka(); return x ? x.i : -1; }, delar: { tva, lucka, visare, klara } };
}
