// ---------- huset utifrån, byggt i 3D ----------
//
// Fasaden (rum-fasad.js) byggd som rummet innanför: putsen, stenen, gesimserna, karmarna, porten, affärens
// snickerier, lamporna, räcket och trottoaren är saker med material och riktigt ljus (användarens önskemål 2026-12-31:
// "jag vill att just den sidan ska bli snyggare - den skiljer sig ganska mycket från de andra", förslag A, naturligt ljus).
// Bilderna räknas fram här, i förväg, med node scripts/rum/fasad.mjs (fasad.html), ett lager per ljus (LAGER), och
// läggs ihop i sidan efter klockan och vädret (public/rum-fasad-ljus.js). Då får också telefoner som inte klarar
// skuggkartor (rum-gpu.js) alla skuggor, och det kostar inget i bildrutorna.
//
// Världen är fasadens: en enhet i rum-fasad.js är en enhet här, med y uppåt. Ögat står där betraktaren står (OGA), och
// planet z = 0 (glaset i fönstren) hamnar exakt där det ligger i de andra lagren. En framsida anges med platsen den
// ska ha i bilden (lada: x0, y0, x1, y1 som i rum-fasad.js), så att det som ligger ovanpå – grannarna, gänget, ljusen –
// stämmer fast den sticker ut från väggen.
//
// Ljuset samlas i många omgångar (n): i varje kommer himlens ljus från ett eget håll och solen och lamporna från en
// egen punkt på sin yta, med skuggor, och bilden är medelvärdet. Då blir skuggorna mjuka och det blir mörkt i vrårna,
// som på riktigt, och kanterna jämna.
//
//   husbygget(G) → { baka({ W, px, jul, sno, lager, n }) } → samla(ruta) → png
//     G: måtten ur rum-fasad.js (RumFasad.hus()); W: rutan i världen, px: bildpunkter per enhet

import * as THREE from 'three';
import { RoundedBoxGeometry as RB } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pyntSaker } from '/rum-pynt.js';

const DEG = Math.PI / 180;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const kl = (x, a, b) => Math.min(b, Math.max(a, x));

export async function husbygget(G) {
  const { FON, DORR, SKYLT, HORN, MARK, HOR, OGA_X, M, FONSTREN, STUPROR, GATSKYLT, PORT, RACKE, LYKTA, KANT, RANN, MOT, LINJE } = G;
  const E = G.AVST * M;
  await Promise.all(['600 46px Fraunces', '700 40px "Alfa Slab One"', '400 40px "Alfa Slab One"', '600 17px Fraunces'].map((f) => document.fonts.load(f).catch(() => null)));

  // ---------- från bilden till världen ----------
  // punkten (x, y) i bilden, på djupet z
  const ut = (x, y, z) => [OGA_X + ((x - OGA_X) * (E - z)) / E, -(HOR + ((y - HOR) * (E - z)) / E)];

  // ---------- brus och texturer ----------
  // brus som går ihop i kanterna (0 … 1), n × n
  function brus(n, start, okt, fro, fall = 0.5) {
    const R = rng(fro);
    const ut_ = new Float32Array(n * n);
    let amp = 1;
    let sum = 0;
    for (let o = 0, c = start; o < okt; o++, c *= 2) {
      const g = new Float32Array(c * c);
      for (let i = 0; i < g.length; i++) g[i] = R();
      for (let y = 0; y < n; y++) {
        const fy = (y / n) * c; const y0 = fy | 0; let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
        const r0 = (y0 % c) * c; const r1 = ((y0 + 1) % c) * c;
        for (let x = 0; x < n; x++) {
          const fx = (x / n) * c; const x0 = fx | 0; let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
          const a = x0 % c; const b = (x0 + 1) % c;
          ut_[y * n + x] += amp * ((g[r0 + a] * (1 - tx) + g[r0 + b] * tx) * (1 - ty) + (g[r1 + a] * (1 - tx) + g[r1 + b] * tx) * ty);
        }
      }
      sum += amp;
      amp *= fall;
    }
    for (let i = 0; i < ut_.length; i++) ut_[i] /= sum;
    return ut_;
  }
  function duk(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
  function gra(n, f) {
    return duk(n, n, (c) => { const d = c.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = kl(f(i, i % n, (i / n) | 0), 0, 1) * 255; d.data[4 * i] = v; d.data[4 * i + 1] = v; d.data[4 * i + 2] = v; d.data[4 * i + 3] = 255; } c.putImageData(d, 0, 0); });
  }
  function tex(c, { w = 1, h = w, farg = false, rep = true } = {}) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = farg ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    if (rep) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
    t.repeat.set(1 / w, 1 / h);
    return t;
  }
  const B1 = brus(512, 6, 6, 11, 0.62);
  const B2 = brus(512, 40, 4, 12, 0.7);
  const B3 = brus(512, 3, 5, 13, 0.5);
  // putsen: slevdrag och sandkorn
  const putsBump = tex(gra(512, (i) => 0.35 * B1[i] + 0.65 * B2[i]), { w: 84 });
  // stenen: porer
  const stenBump = tex(gra(512, (i) => { const p = B2[i]; return 0.75 + 0.25 * B1[i] - (p < 0.32 ? (0.32 - p) * 4 : 0); }), { w: 64 });
  // graniten: korn i tre färger
  const granitF = tex(duk(512, 512, (c) => {
    const R = rng(5); const d = c.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) { const r = R(); const k = (r < 0.18 ? 0.55 : r < 0.36 ? 1.28 : r < 0.44 ? 1.1 : 0.95) * (0.86 + 0.28 * B1[i]); d.data[4 * i] = 168 * k; d.data[4 * i + 1] = 162 * k; d.data[4 * i + 2] = 158 * k; d.data[4 * i + 3] = 255; }
    c.putImageData(d, 0, 0);
  }), { w: 190, farg: true });
  // träets ådring under lacken (lodrätt)
  const traBump = tex(gra(512, (i, x, y) => 0.5 + 0.5 * (B1[((y >> 4) * 512 + ((x * 3) % 512)) | 0] - 0.5) + 0.25 * (B2[((y >> 3) * 512 + x) | 0] - 0.5)), { w: 120, h: 240 });
  // smutsen: mörkare och ljusare fläckar över hela väggen
  const skiftF = tex(gra(512, (i) => 0.80 + 0.32 * (B3[i] - 0.5) + 0.14 * (B1[i] - 0.5) + 0.12), { w: 620 });

  // ---------- materialen ----------
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.85, envMapIntensity: 0.6 }, o));
  const C = {
    puts: mat('#d99b80', { bumpMap: putsBump, bumpScale: 0.9, roughness: 0.96, map: skiftF, vertexColors: true }),
    sten: mat('#ddd4c4', { bumpMap: stenBump, bumpScale: 0.7, roughness: 0.9, map: skiftF, vertexColors: true }),
    list: mat('#ebe3d3', { bumpMap: stenBump, bumpScale: 0.4, roughness: 0.85, map: skiftF }),
    granit: mat('#8d8985', { map: granitF, roughness: 0.42, envMapIntensity: 0.9 }),
    lack: mat('#16251f', { roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.18, bumpMap: traBump, bumpScale: 0.35, envMapIntensity: 1 }),
    lackM: mat('#0d1714', { roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.22, bumpMap: traBump, bumpScale: 0.3, envMapIntensity: 0.9 }),
    guld: mat('#d9ac55', { metalness: 1, roughness: 0.32, envMapIntensity: 1.3 }),
    ben: mat('#f4e8cf', { roughness: 0.38, clearcoat: 0.4 }),
    benS: mat('#8f7f5e', { roughness: 0.6 }),
    bage: mat('#ece4d2', { roughness: 0.45, clearcoat: 0.3, bumpMap: traBump, bumpScale: 0.25 }),
    jarn: mat('#1b1e20', { roughness: 0.5, metalness: 0.55, envMapIntensity: 1 }),
    plat: mat('#7d837f', { roughness: 0.48, metalness: 0.75, bumpMap: putsBump, bumpScale: 0.5, envMapIntensity: 1 }),
    bleck: mat('#8c9190', { roughness: 0.42, metalness: 0.7, envMapIntensity: 1 }),
    gron: mat('#2f6b49', { roughness: 0.42, metalness: 0.2, clearcoat: 0.35, envMapIntensity: 0.9 }),
    stal: mat('#c9cdd0', { metalness: 1, roughness: 0.28, envMapIntensity: 1.2 }),
    vit: mat('#f6f1e2', { roughness: 0.35, clearcoat: 0.5 }),
    svart: new THREE.MeshBasicMaterial({ color: '#030303' }),
    glasM: mat('#0a0d10', { roughness: 0.06, metalness: 0, clearcoat: 1, envMapIntensity: 1.6 }),
    lampa: new THREE.MeshBasicMaterial({ color: '#000' }),
    lykta: new THREE.MeshBasicMaterial({ color: '#000' }),
    gata: new THREE.MeshBasicMaterial({ color: '#000' }),
  };

  // ---------- byggklossarna ----------
  const scene = new THREE.Scene();
  const hus = new THREE.Group();
  scene.add(hus);
  const satt = (g, m, p = hus) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; p.add(x); return x; };
  // UV i världens enheter, efter vilket håll ytan vetter
  function plana(g) {
    const p = g.attributes.position; const n = g.attributes.normal; const u = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const [a, b, c] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
      if (c >= a && c >= b) { u[2 * i] = x; u[2 * i + 1] = y; } else if (a >= b) { u[2 * i] = z; u[2 * i + 1] = y; } else { u[2 * i] = x; u[2 * i + 1] = z; }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    return g;
  }
  function fargad(g, k = 1) { const n = g.attributes.position.count; const a = new Float32Array(3 * n).fill(k); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  const rak = (g) => (g.index ? g.toNonIndexed() : g);
  const ihop = (l) => mergeGeometries(l.map(rak));
  // en låda vars framsida (på djupet z1) syns från (x0, y0) till (x1, y1) i bilden, med rundade kanter
  function ladG(x0, y0, x1, y1, z0, z1, r = 1.2) {
    const [a, b] = ut(x0, y0, z1); const [c, d] = ut(x1, y1, z1);
    const w = c - a; const h = b - d; const dj = z1 - z0;
    const g = new RB(w, h, dj, 2, Math.min(r, w / 2.05, h / 2.05, dj / 2.05));
    return plana(g.translate((a + c) / 2, (b + d) / 2, (z0 + z1) / 2));
  }
  const lada = (x0, y0, x1, y1, z0, z1, m, r) => satt(ladG(x0, y0, x1, y1, z0, z1, r), m);
  // en list: tvärsnittet [[z, y], …] draget längs x (y i bilden, räknat på djupet zr)
  function listG(pts, x0, x1, zr = 0) {
    const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, ut(0, y, zr)[1])));
    const [a] = ut(x0, 0, zr); const [b] = ut(x1, 0, zr);
    const g = new THREE.ExtrudeGeometry(s, { depth: b - a, bevelEnabled: false });
    g.applyMatrix4(new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0)));
    g.translate(b, 0, 0);
    return plana(g);
  }
  const rorG = (pts, r, n = 24, k = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, k);
  const cylG = (x, y0, y1, z, r, n = 14) => { const [a, b] = ut(x, y0, z); const [, d] = ut(x, y1, z); return new THREE.CylinderGeometry(r, r, b - d, n).translate(a, (b + d) / 2, z); };

  // ---------- väggen ----------
  const X0 = G.VARLD.x0; const Y0 = G.VARLD.y0 - 360; // (över den översta raden fönster, vars hål annars går utanför väggen)
  const ZP = 12; // putsen framför glaset
  const ZS = 18; // bottenvåningens stenar
  function vagg() {
    // den laxrosa putsen, med hål för fönstren (hålen lite större än glaset: karmen fyller ut)
    const s = new THREE.Shape();
    const [a, b] = ut(X0, Y0, ZP); const [c, d] = ut(HORN, 236, ZP);
    s.moveTo(a, b); s.lineTo(c, b); s.lineTo(c, d); s.lineTo(a, d); s.closePath();
    for (const f of FONSTREN) {
      const [p, q] = ut(f.cx - 95 - 3, f.yb - 330 - 3, ZP); const [r, t] = ut(f.cx + 95 + 3, f.yb + 3, ZP);
      const h = new THREE.Path(); h.moveTo(p, q); h.lineTo(p, t); h.lineTo(r, t); h.lineTo(r, q); h.closePath(); s.holes.push(h);
    }
    const g = plana(new THREE.ExtrudeGeometry(s, { depth: ZP + 10, bevelEnabled: false }).translate(0, 0, -10));
    satt(fargad(g), C.puts);
    // kedjestenarna i hörnet
    const kj = [];
    const R = rng(8);
    for (let y = Y0, i = 0; y < 210; y += 64, i++) kj.push(ladG(HORN - (i % 2 ? 60 : 44), y + 1, HORN + 2, y + 62, 0, ZP + 6, 3));
    satt(ihop(kj), C.list);
    // bottenvåningen: huggna stenar i skift, med fasade fogar
    const st = [];
    const hal = (y) => (y > 384 ? [[44, 286], [414, 1130]] : y > 300 ? [[44, 286], [414, 1130]] : []);
    let rad = 0;
    for (let y = 244; y < MARK - 34; y += 46, rad++) {
      const y1 = Math.min(MARK - 32, y + 46);
      let x = X0 - (rad % 2) * 88;
      while (x < HORN) {
        const x1 = Math.min(HORN, x + 176);
        let bitar = [[x, x1]];
        for (const [h0, h1] of hal(y + 10)) bitar = bitar.flatMap(([p, q]) => (q <= h0 || p >= h1 ? [[p, q]] : [[p, h0], [h1, q]].filter(([m, n]) => n - m > 6)));
        for (const [p, q] of bitar) st.push(fargad(ladG(p + 0.9, y + 0.9, q - 0.9, y1 - 0.9, -8, ZS, 3.4), 0.93 + R() * 0.12));
        x = x1;
      }
    }
    satt(ihop(st), C.sten);
    // (fogarna: bruket bakom stenarna)
    const bak = [ladG(X0, 238, 46, MARK, -10, ZS - 8, 0.5), ladG(284, 238, 420, MARK, -10, ZS - 8, 0.5), ladG(1126, 238, HORN, MARK, -10, ZS - 8, 0.5), ladG(60, 238, 1130, 330, -10, ZS - 8, 0.5)];
    satt(fargad(ihop(bak), 0.62), C.sten);
    // sockeln i granit
    const so = [];
    for (let x = X0; x < HORN; x += 210) { const e = Math.min(HORN + 3, x + 210); for (const [p, q] of [[x, Math.min(e, 36)], [Math.max(x, 294), Math.min(e, 404)], [Math.max(x, 1140), e]]) if (q - p > 4) so.push(ladG(p + 0.5, MARK - 36, q - 0.5, MARK + 1, -6, ZS + 8, 2)); }
    satt(ihop(so), C.granit);
    // gesimsen mellan bottenvåningen och putsen
    const y = 214;
    satt(listG([[0, y + 36], [ZS, y + 36], [ZS + 3, y + 33], [ZS + 3, y + 28], [ZS + 12, y + 20], [ZS + 14, y + 14], [ZS + 26, y + 13], [ZS + 28, y + 3], [ZS + 24, y + 1], [ZP, y - 6], [0, y - 6]], X0, HORN + 12, ZS + 20), C.list);
    // tandsnittet under den
    const td = [];
    for (let x = X0; x < HORN; x += 17) td.push(ladG(x, y + 15, x + 9.5, y + 24, ZS, ZS + 15, 0.8));
    satt(ihop(td), C.list);
    // den smala listen högre upp, mellan våningarna
    for (const yy of [-262, -742]) satt(listG([[0, yy + 14], [ZP + 5, yy + 14], [ZP + 7, yy + 8], [ZP + 12, yy + 6], [ZP + 13, yy], [ZP, yy - 4], [0, yy - 4]], X0, HORN + 6, ZP + 8), C.list);
  }

  // ---------- fönstren ovanför ----------
  function fonster({ cx, yb, balkong }) {
    const w = 190; const h = 330; const x = cx - w / 2; const y = yb - h; const tv = y + h * 0.32;
    const om = [];
    // omfattningen: en profilerad ram, överstycket med list och nyckelsten, och bänken på två konsoler
    for (const [p, q, r, s] of [[x - 22, y - 14, x - 3, yb], [x + w + 3, y - 14, x + w + 22, yb], [x - 22, y - 26, x + w + 22, y - 3]]) om.push(ladG(p, q, r, s, 0, ZP + 7, 1.6));
    for (const [p, q, r, s] of [[x - 25, y - 20, x - 18, yb], [x + w + 18, y - 20, x + w + 25, yb]]) om.push(ladG(p, q, r, s, 0, ZP + 10, 2));
    om.push(listG([[0, y - 24], [ZP + 8, y - 24], [ZP + 11, y - 28], [ZP + 20, y - 33], [ZP + 22, y - 40], [ZP + 6, y - 45], [0, y - 45]], x - 32, x + w + 32, ZP + 16));
    om.push(ladG(cx - 13, y - 30, cx + 13, y - 2, 0, ZP + 13, 2));
    if (!balkong) {
      om.push(listG([[0, yb + 14], [ZP + 12, yb + 14], [ZP + 14, yb + 11], [ZP + 14, yb + 4], [0, yb + 1]], x - 24, x + w + 24, ZP + 12));
      for (const kx of [x - 12, x + w + 12]) om.push(ladG(kx - 9, yb + 12, kx + 9, yb + 34, 0, ZP + 9, 3));
    } else om.push(ladG(x - 28, yb + 1, x + w + 28, yb + 15, 0, ZP + 26, 2));
    satt(ihop(om), C.list);
    // blecket
    satt(listG([[0, yb + 3], [ZP + 17, yb + 6], [ZP + 17, yb + 3.4], [0, yb - 1.5]], x - 25, x + w + 25, ZP + 12), C.bleck);
    // bågarna: ram, mittpost, tvärpost och spröjs, med fronten i glasets plan
    const b = [];
    const bit = (p, q, r, s, z = 0) => b.push(ladG(p, q, r, s, z - 9, z, 1.3));
    bit(x - 6, y - 6, x + 7, yb + 4); bit(x + w - 7, y - 6, x + w + 6, yb + 4); bit(x - 4, y - 6, x + w + 4, y + 7); bit(x - 4, yb - 7, x + w + 4, yb + 4);
    bit(cx - 4, y, cx + 4, yb, 0.4); bit(x, tv - 4, x + w, tv + 4, 0.8);
    const sy = tv + (yb - tv) / 2;
    bit(x, sy - 2, x + w, sy + 2, -0.4);
    satt(ihop(b), C.bage);
    const [ga, gb] = ut(x, y, -6); const [gc, gd] = ut(x + w, yb, -6);
    satt(plana(new THREE.PlaneGeometry(gc - ga, gb - gd).translate((ga + gc) / 2, (gb + gd) / 2, -6)), C.glasM);
    if (balkong) {
      const rz = ZP + 22; const j = [];
      for (let px = x - 12; px <= x + w + 12; px += 16) j.push(cylG(px, yb - 92, yb + 2, rz, 1.5, 8));
      j.push(rak(ladG(x - 17, yb - 96, x + w + 17, yb - 89, rz - 3, rz + 3.4, 1.4)), rak(ladG(x - 16, yb - 32, x + w + 16, yb - 28, rz - 2, rz + 2, 1)));
      for (const px of [x - 14, x + w + 14]) j.push(rak(ladG(px - 2.5, yb - 94, px + 2.5, yb - 88, 0, rz, 1)));
      satt(ihop(j.map((g) => { const q = rak(g); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(2 * q.attributes.position.count), 2)); return q; })), C.jarn);
    }
  }

  // ---------- porten till gymmet ----------
  let portM = null;
  function porten() {
    const z = ZS + 8;
    const s = new THREE.Shape();
    const [a, b] = ut(32, 308, z); const [c, d] = ut(298, MARK + 2, z);
    const pv = (x, y) => ut(x, y, z);
    s.moveTo(a, d); s.lineTo(a, b); s.lineTo(c, b); s.lineTo(c, d);
    s.lineTo(...pv(273, MARK + 2)); s.lineTo(...pv(273, 427)); s.quadraticCurveTo(...pv(273, 337), ...pv(165, 337)); s.quadraticCurveTo(...pv(57, 337), ...pv(57, 427)); s.lineTo(...pv(57, MARK + 2)); s.closePath();
    satt(fargad(plana(new THREE.ExtrudeGeometry(s, { depth: z + 14, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, -14 - 1.6))), C.list);
    // ringen kring valvet, slutstenen och listen överst
    const ring = new THREE.Shape(); const pr = (x, y) => ut(x, y, z + 4);
    ring.moveTo(...pr(46, MARK)); ring.lineTo(...pr(46, 417)); ring.quadraticCurveTo(...pr(46, 326), ...pr(165, 326)); ring.quadraticCurveTo(...pr(284, 326), ...pr(284, 417)); ring.lineTo(...pr(284, MARK));
    ring.lineTo(...pr(274, MARK)); ring.lineTo(...pr(274, 428)); ring.quadraticCurveTo(...pr(274, 336), ...pr(165, 336)); ring.quadraticCurveTo(...pr(56, 336), ...pr(56, 428)); ring.lineTo(...pr(56, MARK)); ring.closePath();
    satt(plana(new THREE.ExtrudeGeometry(ring, { depth: 6, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.6, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, z - 2)), C.list);
    satt(ladG(151, 316, 179, 350, 0, z + 9, 2.4), C.list);
    satt(listG([[0, 322], [z + 2, 322], [z + 5, 317], [z + 12, 314], [z + 13, 307], [z, 303], [0, 303]], 26, 304, z + 8), C.list);
    for (const x of [30, 270]) satt(ladG(x, MARK - 40, x + 30, MARK + 1, 0, z + 5, 2), C.granit);
    // bladen: den gamla målningen (bilden ur rum-fasad.js) på en skiva, och ramverket kring fyllningarna i relief
    portM = mat('#ffffff', { roughness: 0.62, clearcoat: 0.18, clearcoatRoughness: 0.5, bumpMap: traBump, bumpScale: 0.5 });
    const g = new THREE.PlaneGeometry(1, 1);
    const [p, q] = ut(40, 330, 0); const [r, t] = ut(290, MARK, 0);
    g.scale(r - p, q - t, 1).translate((p + r) / 2, (q + t) / 2, 0);
    satt(g, portM).name = 'port';
    const l = [];
    for (const [x, y, w, h] of [[76, 456, 79, 160], [175, 456, 79, 160], [76, 640, 79, 180], [175, 640, 79, 180]]) {
      const k = 6;
      for (const [x0, y0, x1, y1] of [[x - k, y - k, x + w + k, y], [x - k, y + h, x + w + k, y + h + k], [x - k, y, x, y + h], [x + w, y, x + w + k, y + h]]) l.push(ladG(x0, y0, x1, y1, -2, 4.5, 2));
    }
    l.push(ladG(56, 430, 274, 440, -2, 9, 2.5));
    satt(ihop(l), mat('#4b3a2f', { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, bumpMap: traBump, bumpScale: 0.5 }));
    // trappstenen
    lada(48, MARK - 7, 282, MARK + 2, -10, z + 14, C.granit, 2);
    // plåtskylten
    const pl = duk(536, 116, (x, w, h) => {
      x.fillStyle = '#c9c1a8'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#4a4036'; x.lineWidth = 5; x.strokeRect(13, 13, w - 26, h - 26);
      x.fillStyle = '#2f2822'; x.font = '400 60px "Alfa Slab One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '4px'; x.fillText('AK TRETTON', w / 2 + 2, h / 2 + 4);
      const R = rng(4); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(116,62,26,${0.12 + 0.4 * R()})`; const e = R() < 0.7; x.beginPath(); x.ellipse(e ? (R() < 0.5 ? R() * 40 : w - R() * 40) : R() * w, e ? R() * h : (R() < 0.5 ? R() * 14 : h - R() * 14), 2 + R() * 13, 2 + R() * 7, R() * 3, 0, 7); x.fill(); }
    });
    const q0 = PORT.skylt; const mx = q0.x + q0.w / 2; const my = q0.y + q0.h / 2;
    const [cx, cy] = ut(mx, my, ZS + 6);
    const sg = satt(new RB(134, 29, 2.4, 2, 1), mat('#a59c84', { roughness: 0.5, metalness: 0.3 }));
    sg.position.set(cx, cy, ZS + 5); sg.rotation.z = 1.4 * DEG;
    const st = satt(new THREE.PlaneGeometry(132, 27.5), mat('#ffffff', { map: tex(pl, { farg: true, rep: false }), roughness: 0.5, metalness: 0.1, clearcoat: 0.2 }));
    st.position.set(cx, cy, ZS + 6.4); st.rotation.z = 1.4 * DEG; st.castShadow = false;
    for (const [dx, dy] of [[-61, 8], [61, 8], [-61, -8], [61, -8]]) { const sk = satt(new THREE.SphereGeometry(1.7, 10, 8).scale(1, 1, 0.6), C.jarn); sk.position.set(cx + dx, cy + dy, ZS + 6.6); }
  }

  // ---------- affären ----------
  let bokst = null;
  function affaren() {
    const zr = ZS + 4;
    const l = [];
    const [fx, fy, fw, fh] = [FON.x, FON.y, FON.w, FON.h];
    const [dx, dy, dw] = [DORR.x, DORR.y, DORR.w];
    // stolparna, överstycket och posten mellan fönstret och dörren
    l.push(ladG(408, 380, fx - 9, MARK, -12, zr, 1.6), ladG(408, 380, 1136, fy - 7, -12, zr, 1.6), ladG(fx + fw + 9, 380, dx - 9, MARK, -12, zr, 1.6), ladG(dx + dw + 9, 380, 1136, MARK, -12, zr, 1.6), ladG(408, fy + fh + 7, fx + fw + 10, MARK, -12, zr - 6, 1.6));
    satt(ihop(l), C.lack);
    // karmen närmast glaset, i två steg
    const k = [];
    const ram = (x, y, w, h, b, z0, z1) => { k.push(ladG(x - b, y - b, x + w + b, y + 0.5, z0, z1, 1.2), ladG(x - b, y + h - 0.5, x + w + b, y + h + b, z0, z1, 1.2), ladG(x - b, y - b, x + 0.5, y + h + b, z0, z1, 1.2), ladG(x + w - 0.5, y - b, x + w + b, y + h + b, z0, z1, 1.2)); };
    ram(fx, fy, fw, fh, 6, -14, 3); ram(fx - 5, fy - 5, fw + 10, fh + 10, 5, -14, 12);
    ram(dx, dy, dw, DORR.h - 34, 6, -14, 3); ram(dx - 5, dy - 5, dw + 10, DORR.h + 10, 5, -14, 12);
    k.push(ladG(dx - 4, dy + DORR.h - 34, dx + dw + 4, MARK - 6, -14, 3, 1.4));
    satt(ihop(k), C.lackM);
    // pilastrarna: en fylld spegel på var och en, med bas och kapitäl
    const p = [];
    for (const [x0, x1] of [[408, 421], [fx + fw + 9, dx - 9], [dx + dw + 9, 1136]]) {
      p.push(ladG(x0 - 1.5, MARK - 46, x1 + 1.5, MARK, 0, zr + 5, 2), ladG(x0 - 1, 382, x1 + 1, 396, 0, zr + 4, 2));
      if (x1 - x0 > 18) { p.push(ladG(x0 + 4, 402, x0 + 7, MARK - 54, 0, zr + 2.5, 1), ladG(x1 - 7, 402, x1 - 4, MARK - 54, 0, zr + 2.5, 1), ladG(x0 + 4, 402, x1 - 4, 405, 0, zr + 2.5, 1), ladG(x0 + 4, MARK - 57, x1 - 4, MARK - 54, 0, zr + 2.5, 1)); }
    }
    // bröstningen: tre fyllningar med lister, källarfönstret i den vänstra
    const yb0 = fy + fh + 26; const yb1 = MARK - 16;
    for (const [x0, x1] of [[432, 662], [674, 806], [818, 948]]) {
      for (const [a, b, c, d] of [[x0, yb0, x1, yb0 + 4], [x0, yb1 - 4, x1, yb1], [x0, yb0, x0 + 4, yb1], [x1 - 4, yb0, x1, yb1]]) p.push(ladG(a, b, c, d, 0, zr - 1.5, 1.6));
      if (x0 > 500) p.push(ladG(x0 + 11, yb0 + 11, x1 - 11, yb1 - 11, 0, zr - 3, 2.6));
    }
    satt(ihop(p), C.lack);
    // fönsterbänken i sten
    satt(listG([[0, fy + fh + 20], [zr + 10, fy + fh + 20], [zr + 13, fy + fh + 17], [zr + 13, fy + fh + 11], [zr + 9, fy + fh + 8], [0, fy + fh + 6]], 404, fx + fw + 13, zr + 10), C.granit);
    // källarfönstret med galler
    const kx = 500; const ky = MARK - 62;
    const [ka, kb] = ut(kx, ky, zr - 5); const [kc, kd] = ut(kx + 140, ky + 40, zr - 5);
    satt(new THREE.PlaneGeometry(kc - ka, kb - kd).translate((ka + kc) / 2, (kb + kd) / 2, zr - 5.6), C.svart).castShadow = false;
    const gl = [ladG(kx - 5, ky - 5, kx + 145, ky, 0, zr - 1, 1), ladG(kx - 5, ky + 40, kx + 145, ky + 45, 0, zr - 1, 1), ladG(kx - 5, ky - 5, kx, ky + 45, 0, zr - 1, 1), ladG(kx + 140, ky - 5, kx + 145, ky + 45, 0, zr - 1, 1)];
    for (let i = 1; i < 10; i++) gl.push(ladG(kx + i * 14 - 1.6, ky, kx + i * 14 + 1.6, ky + 40, zr - 5, zr - 2, 0.8));
    gl.push(ladG(kx, ky + 18, kx + 140, ky + 21, zr - 6, zr - 2.6, 0.8));
    satt(ihop(gl), C.jarn);
    // dörrens långa handtag i mässing, sparkplåten och tröskeln
    const [hx, hy] = ut(dx + 14, dy + 206, 14); const [, hy1] = ut(dx + 14, dy + 300, 14);
    satt(rorG([V3(hx, hy + 6, 2), V3(hx, hy + 3, 12), V3(hx, hy - 6, 14), V3(hx, (hy + hy1) / 2, 14), V3(hx, hy1 + 6, 14), V3(hx, hy1 - 3, 12), V3(hx, hy1 - 6, 2)], 2.7, 40, 12), C.guld);
    lada(dx + 4, MARK - 44, dx + dw - 4, MARK - 14, 2, 4.4, C.guld, 1);
    lada(dx - 12, MARK - 7, dx + dw + 12, MARK + 2, -12, zr + 12, C.granit, 2);

    // skylten: en låda med kornisch, guldlist och bokstäver som står ut
    const sk = SKYLT; const zs = ZS + 16;
    lada(sk.x, sk.y, sk.x + sk.w, sk.y + sk.h, 0, zs, C.lackM, 1.6);
    const sl = [];
    for (const [a, b, c, d] of [[sk.x, sk.y, sk.x + sk.w, sk.y + 6], [sk.x, sk.y + sk.h - 6, sk.x + sk.w, sk.y + sk.h], [sk.x, sk.y, sk.x + 6, sk.y + sk.h], [sk.x + sk.w - 6, sk.y, sk.x + sk.w, sk.y + sk.h]]) sl.push(ladG(a, b, c, d, 0, zs + 5, 2));
    satt(ihop(sl), C.lack);
    const gu = [];
    for (const [a, b, c, d] of [[8.5, 8.5, sk.w - 8.5, 10.5], [8.5, sk.h - 10.5, sk.w - 8.5, sk.h - 8.5], [8.5, 8.5, 10.5, sk.h - 8.5], [sk.w - 10.5, 8.5, sk.w - 8.5, sk.h - 8.5]]) gu.push(ladG(sk.x + a, sk.y + b, sk.x + c, sk.y + d, zs - 2, zs + 1.4, 0.7));
    satt(ihop(gu), C.guld);
    satt(listG([[0, sk.y + 2], [zs + 4, sk.y + 2], [zs + 7, sk.y - 2], [zs + 15, sk.y - 6], [zs + 17, sk.y - 13], [zs + 12, sk.y - 15], [0, sk.y - 19]], sk.x - 11, sk.x + sk.w + 11, zs + 10), C.lack);
    satt(listG([[zs + 14, sk.y - 5.2], [zs + 16.4, sk.y - 6.4], [zs + 16.9, sk.y - 8.4], [zs + 12, sk.y - 8]], sk.x - 11.2, sk.x + sk.w + 11.2, zs + 10), C.guld);
    // bokstäverna: skivor ur en bild av texten, tätt på varandra
    const S = 4;
    const bt = duk((sk.w - 20) * S, 64 * S, (x, w, h) => { x.scale(S, S); x.fillStyle = '#fff'; x.font = '600 46px Fraunces'; x.textAlign = 'center'; if ('letterSpacing' in x) x.letterSpacing = '13px'; x.fillText('MATCHFIXARNA', w / S / 2 + 6.5, 47); });
    const at = tex(bt, { rep: false });
    const [sa, sb] = ut(sk.x + 10, sk.y + 10, zs + 5); const [sc, sd] = ut(sk.x + sk.w - 10, sk.y + 74, zs + 5);
    bokst = new THREE.Group();
    const antal = 9;
    for (let i = 0; i < antal; i++) {
      const topp = i === antal - 1;
      const m = mat(topp ? '#f7ecd2' : '#a5834a', { alphaMap: at, alphaTest: 0.5, roughness: topp ? 0.36 : 0.4, metalness: topp ? 0 : 0.7, clearcoat: topp ? 0.5 : 0 });
      const b = satt(new THREE.PlaneGeometry(sc - sa, sb - sd).translate((sa + sc) / 2, (sb + sd) / 2, zs + 0.6 + i * 0.62), m, bokst);
      b.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: at, alphaTest: 0.5 });
    }
    hus.add(bokst);
  }

  // ---------- lamporna, stupröret och gatuskylten ----------
  const LAMPX = [SKYLT.x + SKYLT.w * 0.2 + 47, SKYLT.x + SKYLT.w * 0.8 - 47];
  const ZL = 74;
  function smatt() {
    const sk = SKYLT;
    for (const lx of LAMPX) {
      const [x, y] = ut(lx, 250, ZL);
      const [, y0] = ut(lx, sk.y - 12, ZS + 10);
      const fot = V3(x, y0 + 10, ZS);
      satt(rorG([fot, V3(x, y0 + 22, ZS + 3), V3(x, y + 32, ZS + 10), V3(x, y + 50, ZS + 26), V3(x, y + 50, ZL - 18), V3(x, y + 38, ZL - 3), V3(x, y + 18, ZL)], 2.6, 48, 12), C.jarn);
      const pl = satt(new THREE.CylinderGeometry(8, 8, 3, 20).rotateX(Math.PI / 2), C.jarn); pl.position.set(x, y0 + 10, ZS + 2);
      // skärmen i svart emalj, vit inuti
      const prof = [[3.4, 20], [5, 18], [6, 13], [12, 9], [20, 3], [25, -4], [26.5, -9]].map(([a, b]) => new THREE.Vector2(a, b));
      const ut1 = satt(new THREE.LatheGeometry([...prof].reverse(), 36), C.lackM);
      const inn = satt(new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(Math.max(0.1, q.x - 1), q.y - 1)), 36), C.vit);
      const kul = satt(new THREE.SphereGeometry(7, 18, 14), C.lampa); kul.castShadow = false;
      for (const m of [ut1, inn, kul]) { m.position.set(x, y, ZL); m.rotation.x = 16 * DEG; }
      kul.position.y -= 3;
    }
    // lyktan vid porten: fyrkantig, med tak och mässingsknopp, på en arm
    const zl = ZS + 24;
    const [cx, cy] = ut(341, 374, zl);
    const L_ = new THREE.Group(); L_.position.set(cx, cy, zl); hus.add(L_);
    const stk = (g, m) => satt(g, m, L_);
    stk(new THREE.CylinderGeometry(11, 7.6, 44, 4, 1).rotateY(Math.PI / 4), C.lykta).castShadow = false;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) stk(rorG([V3(a * 11.4, 23, b * 11.4), V3(a * 7.8, -23, b * 7.8)], 1.1, 2, 6), C.jarn);
    stk(new THREE.CylinderGeometry(3, 19, 12, 4).rotateY(Math.PI / 4).translate(0, 30, 0), C.jarn);
    stk(new THREE.CylinderGeometry(12.5, 11.5, 3.6, 4).rotateY(Math.PI / 4).translate(0, -24.5, 0), C.jarn);
    stk(new THREE.SphereGeometry(3, 14, 10).translate(0, 38, 0), C.guld);
    stk(rorG([V3(0, 38, 0), V3(0, 48, -4), V3(0, 46, -16), V3(0, 36, -26)], 2, 20, 8), C.jarn);
    stk(new RB(14, 26, 3, 2, 1).translate(0, 34, -25), C.jarn);
    // stupröret
    const rz = ZS + 11; const j = [];
    satt(cylG(STUPROR, Y0, MARK - 52, rz, 7, 20), C.plat);
    for (let y = Y0 + 100; y < MARK - 60; y += 170) j.push(cylG(STUPROR, y, y + 7, rz, 8.8, 18), cylG(STUPROR, y + 60, y + 63, rz, 7.7, 18));
    satt(ihop(j), C.plat);
    const [r0, r1] = ut(STUPROR, MARK - 54, rz); const [, r2] = ut(STUPROR, MARK - 22, rz + 16);
    satt(rorG([V3(r0, r1 + 4, rz), V3(r0, r1 - 8, rz), V3(r0 + 3, r2 + 6, rz + 6), V3(r0 + 14, r2, rz + 18)], 7, 18, 18), C.plat);
    // gatuskylten i emalj
    const gs = GATSKYLT;
    const bild = duk(gs.w * 5, gs.h * 5, (x, w, h) => { x.fillStyle = '#1f4f9a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f4f3ec'; x.lineWidth = 8; x.beginPath(); x.roundRect(20, 20, w - 40, h - 40, 8); x.stroke(); x.fillStyle = '#f6f5ef'; x.font = `600 ${gs.fs * 5}px Fraunces`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S:t Eriksgatan', w / 2, h / 2 + 4); });
    const gz = ZS + 6; const [ga, gb] = ut(gs.x, gs.y, gz); const [gc, gd] = ut(gs.x + gs.w, gs.y + gs.h, gz);
    lada(gs.x - 1, gs.y - 1, gs.x + gs.w + 1, gs.y + gs.h + 1, ZS - 2, gz - 0.3, C.lackM, 1);
    satt(new THREE.PlaneGeometry(gc - ga, gb - gd).translate((ga + gc) / 2, (gb + gd) / 2, gz), mat('#ffffff', { map: tex(bild, { farg: true, rep: false }), roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1 }));
  }

  // ---------- bron ----------
  function bron() {
    const x1 = G.VARLD.x1; const g = [];
    for (let x = 1330; x < x1; x += 24) g.push(cylG(x, RACKE + 8, MARK - 10, 6, 2.2, 8));
    const u = ihop(g); satt(u, C.gron);
    const b = [ladG(1306, RACKE - 3, x1, RACKE + 9, -1, 13, 4), ladG(1306, MARK - 20, x1, MARK - 9, 1, 11, 2), ladG(1306, (RACKE + MARK) / 2 - 3, x1, (RACKE + MARK) / 2 + 3, 2, 10, 2)];
    for (let x = 1500; x < x1; x += 360) b.push(ladG(x - 8, RACKE - 10, x + 8, MARK, -2, 15, 2), ladG(x - 11, RACKE - 15, x + 11, RACKE - 8, -5, 18, 2));
    satt(ihop(b), C.gron);
    // stenpelaren
    satt(ihop([ladG(HORN + 12, RACKE - 70, HORN + 70, MARK, -14, 26, 3), ladG(HORN + 6, RACKE - 86, HORN + 76, RACKE - 68, -18, 32, 4), ladG(HORN + 7, MARK - 40, HORN + 75, MARK + 1, -16, 31, 3)]), C.granit);
    // gatlyktan
    const l = [cylG(1720, LYKTA + 24, MARK - 58, 16, 6.5, 20), cylG(1720, MARK - 62, MARK, 16, 14, 24), cylG(1720, MARK - 72, MARK - 60, 16, 10, 24), cylG(1720, 300, 306, 16, 9, 20)];
    satt(ihop(l), C.jarn);
    const [lx, ly] = ut(1720, LYKTA + 6, 16);
    satt(new THREE.CylinderGeometry(9, 27, 34, 28).translate(lx, ly + 22, 16), C.jarn);
    satt(new THREE.CylinderGeometry(23, 14, 28, 28).translate(lx, ly - 10, 16), C.gata).castShadow = false;
    // parkeringsförbudet på sin stolpe
    satt(cylG(1388, RACKE - 172, MARK, 14, 4, 14), C.plat);
    const m = duk(256, 256, (x) => { x.fillStyle = '#c8322a'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#2a5aa8'; x.beginPath(); x.arc(128, 128, 98, 0, 7); x.fill(); x.strokeStyle = '#c8322a'; x.lineWidth = 26; x.beginPath(); x.moveTo(58, 58); x.lineTo(198, 198); x.stroke(); });
    const [mx, my] = ut(1388, RACKE - 136, 20);
    satt(new THREE.CylinderGeometry(33, 33, 2, 40).rotateX(Math.PI / 2).translate(mx, my, 19), C.plat);
    satt(new THREE.CircleGeometry(32.4, 40).translate(mx, my, 20.4), mat('#ffffff', { map: tex(m, { farg: true, rep: false }), roughness: 0.35, clearcoat: 0.5 }));
  }

  // ---------- marken ----------
  function marken() {
    const y = -MARK;
    // plattorna: 62 × 60 cm i verkligheten är 124 enheter, med egen ton, fasade kanter och slitage
    const nx = 8; const nz = 4; const PX = 124; const PZ = 0.6 * M; const S = 2.5;
    const w = Math.round(nx * PX * S); const h = Math.round(nz * PZ * S);
    const R = rng(31);
    const fa = duk(w, h, (c) => {
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const t = 150 + R() * 26; const v = R() * 6;
        c.fillStyle = `rgb(${t + v},${t + 1},${t - 5 - v})`; c.fillRect(i * PX * S, j * PZ * S, PX * S + 1, PZ * S + 1);
      }
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(20,18,16,${0.10 + 0.2 * R()})`; const r = (1.4 + R() * 2.6) * S; c.beginPath(); c.ellipse(R() * w, R() * h, r, r * (0.7 + 0.3 * R()), R() * 3, 0, 7); c.fill(); }
      const d = c.getImageData(0, 0, w, h); const a = d.data;
      for (let q = 0, yy = 0; yy < h; yy++) for (let x = 0; x < w; x++, q += 4) { const b = B1[((yy & 511) << 9) + (x & 511)]; const e = B3[(((yy >> 1) & 511) << 9) + ((x >> 1) & 511)]; const k = 0.62 + 0.42 * b + 0.34 * e + 0.1 * (R() - 0.5); a[q] *= k; a[q + 1] *= k; a[q + 2] *= k; }
      c.putImageData(d, 0, 0);
      c.strokeStyle = 'rgba(24,22,20,.85)'; c.lineWidth = 2.6 * S; c.beginPath();
      for (let i = 0; i <= nx; i++) { c.moveTo(i * PX * S, 0); c.lineTo(i * PX * S, h); }
      for (let j = 0; j <= nz; j++) { c.moveTo(0, j * PZ * S); c.lineTo(w, j * PZ * S); }
      c.stroke();
    });
    const bu = duk(w, h, (c) => {
      c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, w, h);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const t = 185 + R() * 40; c.fillStyle = `rgb(${t},${t},${t})`; c.fillRect(i * PX * S, j * PZ * S, PX * S, PZ * S); }
      for (const [b, t] of [[8, 0.18], [5, 0.35], [2.6, 0.9]]) { c.strokeStyle = `rgba(0,0,0,${t})`; c.lineWidth = b * S; c.beginPath(); for (let i = 0; i <= nx; i++) { c.moveTo(i * PX * S, 0); c.lineTo(i * PX * S, h); } for (let j = 0; j <= nz; j++) { c.moveTo(0, j * PZ * S); c.lineTo(w, j * PZ * S); } c.stroke(); }
      const d = c.getImageData(0, 0, w, h); const a = d.data;
      for (let q = 0, yy = 0; yy < h; yy++) for (let x = 0; x < w; x++, q += 4) { const k = 0.8 + 0.4 * B2[((yy & 511) << 9) + (x & 511)]; a[q] *= k; a[q + 1] *= k; a[q + 2] *= k; }
      c.putImageData(d, 0, 0);
    });
    const plan = (z0, z1, hojd, m) => { const g = new THREE.PlaneGeometry(G.VARLD.x1 - X0 + 800, z1 - z0, 1, 1).rotateX(-Math.PI / 2).translate((X0 + G.VARLD.x1) / 2, y + hojd, (z0 + z1) / 2); const p = g.attributes.position; const u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + 1200, p.getZ(i)); const x = satt(g, m); x.name = 'mark'; return x; };
    C.platta = mat('#d4d0c6', { map: tex(fa, { w: nx * PX, h: nz * PZ, farg: true }), bumpMap: tex(bu, { w: nx * PX, h: nz * PZ }), bumpScale: 3.2, roughness: 0.82 });
    C.asfalt = mat('#8b8b8d', { map: tex(duk(512, 512, (c) => { const d = c.createImageData(512, 512); const Q = rng(77); for (let i = 0; i < 512 * 512; i++) { const r = Q(); const k = (r < 0.12 ? 1.5 : r < 0.3 ? 0.72 : 1) * (0.7 + 0.6 * B1[i]); d.data[4 * i] = 104 * k; d.data[4 * i + 1] = 104 * k; d.data[4 * i + 2] = 108 * k; d.data[4 * i + 3] = 255; } c.putImageData(d, 0, 0); }), { w: 260, farg: true }), bumpMap: tex(gra(512, (i) => B2[i]), { w: 90 }), bumpScale: 3, roughness: 0.92 });
    plan(-40, KANT * M - 5, 0, C.platta);
    plan(RANN * M, (MOT + 1.6) * M, -5, C.asfalt);
    // kantstenen
    const ks = []; const gz = [];
    const rr = rng(3);
    for (let x = X0 - 300; x < G.VARLD.x1 + 300; x += 240) ks.push(plana(new RB(238.6, 24, 0.13 * M, 2, 3).translate(x + 120, y - 11.4, (KANT - 0.045) * M)));
    satt(ihop(ks), C.granit);
    // gatstenen i rännstenen, i två rader
    for (let q = 0; q < 2; q++) for (let x = X0 - 300; x < G.VARLD.x1 + 300; x += 27) gz.push(plana(new RB(25, 9, 0.052 * M, 2, 3.2).rotateY((rr() - 0.5) * 0.05).translate(x + (q ? 13 : 0) + rr() * 1.5, y - 9 + rr() * 1.4, (KANT + 0.05 + q * 0.058) * M)));
    satt(ihop(gz), C.granit);
    // brunnen
    const [bx] = ut(786, 0, 0);
    satt(new RB(92, 2, 0.1 * M, 2, 0.6).translate(bx, y - 3.4, (KANT + 0.08) * M), C.jarn);
    // mittlinjen
    C.linje = mat('#e4dfcf', { roughness: 0.8, bumpMap: C.asfalt.bumpMap, bumpScale: 2 });
    for (let X = -1800; X < 3600; X += 12 * M) satt(new THREE.PlaneGeometry(3 * M, 0.1 * M).rotateX(-Math.PI / 2).translate(X + 1.5 * M, y - 4.6, LINJE * M), C.linje);
    // kanten på den här sidan
    satt(plana(new RB(5000, 24, 0.16 * M, 2, 3).translate(1000, y - 8, (MOT + 0.08) * M)), C.granit);
  }

  // ---------- julen: girlangen av samma granris som inne, och granen ----------
  let jul = null;
  function julen() {
    const P = pyntSaker((c, o = {}) => mat(c, o));
    jul = new THREE.Group();
    hus.add(jul);
    const z = ZS + 26;
    const kr = G.girlKrokar.map(([x, y]) => V3(...ut(x, y - 2, z), z));
    const gi = P.girlang(kr, { s: 15, tjock: 9.5 });
    jul.add(gi);
    // granen: våningar av kvistar på en stam, i en zinkhink
    const { cx, y0, H, W, mark, hink, k } = G.gran;
    const zg = G.granD * M;
    const [gx, gb] = ut(cx, y0, zg);
    const s = (E - zg) / E;
    const gran = new THREE.Group(); gran.position.set(gx, gb, zg); jul.add(gran);
    const Hh = H * s; const Rr = (W / 2) * s;
    const gt = P.riset ? P.riset() : null;
    const kort = [];
    const R = rng(77);
    const lager = 20;
    for (let i = 0; i < lager; i++) {
      const f = i / (lager - 1);
      const yy = Hh * (0.04 + 0.9 * f); const r = Rr * (1.04 - 0.93 * f) + 3; const n = Math.round(34 - 22 * f);
      for (let q = 0; q < n; q++) {
        const a = (q / n) * 2 * Math.PI + i * 0.7 + R() * 0.3; const l = r * (0.85 + 0.3 * R()); const b = Math.max(15, l * 0.72);
        const g = new THREE.PlaneGeometry(b, l, 1, 3).translate(0, l / 2, 0);
        const p = g.attributes.position; for (let t = 0; t < p.count; t++) { const u = p.getY(t) / l; p.setZ(t, -u * u * l * 0.18 + Math.abs(p.getX(t)) * -0.12); }
        g.computeVertexNormals();
        g.rotateZ((R() - 0.5) * 0.3).rotateX(Math.PI / 2 - (0.26 - 0.5 * f) + (R() - 0.5) * 0.25).rotateY(a).translate(0, yy + R() * 5, 0);
        // (mörkare in mot stammen och nedåt i våningen, ljusare i spetsarna)
        const c = new Float32Array(3 * p.count); for (let t = 0; t < p.count; t++) { const d = Math.hypot(p.getX(t), p.getZ(t)) / (r + 1); const v = 0.5 + 1.1 * d * d; c[3 * t] = v; c[3 * t + 1] = v; c[3 * t + 2] = v; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        kort.push(g);
      }
    }
    const gm = satt(ihop(kort), mat('#ffffff', { map: gt, vertexColors: true, alphaTest: 0.4, roughness: 0.8, side: THREE.DoubleSide }), gran);
    gm.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: gt, alphaTest: 0.4 });
    satt(new THREE.CylinderGeometry(1.5, 4.5, Hh * 0.96, 10).translate(0, Hh * 0.48 - 6, 0), mat('#4a3122', {}), gran);
    const hh = hink * s; const hb = hh * 1.15;
    satt(new THREE.CylinderGeometry(hb / 2, hb * 0.42, hh, 32, 1).translate(0, -hh / 2 + 4, 0), C.plat, gran);
    for (const q of [0.0, 0.3, 0.72]) satt(new THREE.TorusGeometry(hb / 2 - (hb * 0.08) * q, q ? 0.9 : 1.8, 8, 40).rotateX(Math.PI / 2).translate(0, 4 - hh * q, 0), C.plat, gran);
    const rod = mat('#a3121c', { roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#e03a3a') });
    satt(new THREE.CylinderGeometry(hb * 0.466, hb * 0.45, 8, 32, 1, true).translate(0, 4 - hh * 0.5, 0), rod, gran);
    if (P.rosetten) { const ro = P.rosetten(2.6); ro.position.set(0, 4 - hh * 0.5, hb * 0.47); gran.add(ro); }
    // lamporna i granen
    const la = G.granLampor.map(([x, y]) => { const [a, b] = ut(x, y, zg + 12); return new THREE.SphereGeometry(1.5, 8, 6).translate(a, b, zg + 12); });
    const lm = new THREE.Mesh(ihop(la), new THREE.MeshBasicMaterial({ color: '#fff1cc' })); jul.add(lm);
    jul.traverse((m) => { if (m.isMesh && m.material.isMeshBasicMaterial) { m.material.userData.lyser = m.material.color.clone(); } });
  }

  vagg(); for (const f of FONSTREN) fonster(f); porten(); affaren(); smatt(); bron(); marken();

  // ---------- ljuset ----------
  const dome = new THREE.DirectionalLight('#fff', 1); const sol = new THREE.DirectionalLight('#fff', 1);
  for (const [l, n] of [[dome, 1024], [sol, 2048]]) { l.castShadow = true; l.shadow.mapSize.set(8192, 8192); l.shadow.bias = -0.0006; l.shadow.normalBias = 1.2; l.shadow.radius = 1.5; scene.add(l, l.target); }
  const spot = (vinkel, pen = 0.6) => { const s = new THREE.SpotLight('#fff', 0, 0, vinkel, pen, 2); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.8; s.shadow.camera.near = 4; scene.add(s, s.target); return s; };
  const sv = LAMPX.map(() => spot(1.05, 0.9)); const ly = spot(1.35, 1); const gl = spot(1.1, 0.8);
  const ru = spot(1.15, 0.5); const du = spot(1.0, 0.5);
  const neon = new THREE.PointLight('#ff3a26', 0, 0, 2); scene.add(neon);
  const fyll = new THREE.PointLight('#ffdcae', 0, 0, 2); scene.add(fyll);
  const ljul = [0, 1, 2, 3, 4].map(() => { const p = new THREE.PointLight('#ffcf8a', 0, 0, 2); scene.add(p); return p; });

  // ---------- snön ----------
  let snon = null;
  function sno() {
    snon = new THREE.Group();
    hus.add(snon);
    const m = mat('#eef2f8', { roughness: 0.7, bumpMap: putsBump, bumpScale: 0.7, sheen: 0.3, sheenColor: new THREE.Color('#cfe0ff') });
    const va = (x, f) => { const i = Math.floor(x / f); let t = x / f - i; t = t * t * (3 - 2 * t); const q = (k) => { const y = Math.sin(k * 127.1 + f * 3.7) * 43758.5; return y - Math.floor(y); }; return q(i) * (1 - t) + q(i + 1) * t; };
    // en drivande kant ovanpå en list: tjockleken h varierar, framkanten hänger över lite, och den smalnar i ändarna
    function drev(x0, x1, y, zr, z0, z1, h) {
      const [a] = ut(x0, y, zr); const [b, yy] = ut(x1, y, zr);
      const n = Math.max(6, Math.round((b - a) / 5)); const P = []; const I = [];
      for (let i = 0; i <= n; i++) {
        const x = a + ((b - a) * i) / n; const e = Math.min(1, Math.min(x - a, b - x) / 9);
        const s_ = Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e)));
        const hh = (typeof h === 'function' ? h(x0 + ((x1 - x0) * i) / n) : h) * (0.62 + 0.55 * va(x + y * 7, 46) + 0.16 * va(x - y, 13)) * (0.15 + 0.85 * s_); const ov = (0.8 + 2.4 * va(x + 31 + y, 24)) * s_; const dr = (0.6 + 2.6 * va(x + y * 3, 19) ** 2) * s_;
        for (const [z, q] of [[z0, -1], [z0, hh * 0.92], [lerp(z0, z1, 0.55), hh], [z1 - 1 + ov * 0.3, hh * 0.86], [z1 + ov * 0.9, hh * 0.55], [z1 + ov, hh * 0.1], [z1 + ov * 0.7, -dr], [z1 - 1.5, -dr - 0.3]]) P.push(x, yy + q, z);
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const q = i * 8 + k; I.push(q, q + 8, q + 1, q + 1, q + 8, q + 9); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      const N = g.attributes.normal; if (N.getY(2) < 0) { const J2 = []; for (let i = 0; i < I.length; i += 3) J2.push(I[i], I[i + 2], I[i + 1]); g.setIndex(J2); g.computeVertexNormals(); }
      satt(plana(g), m, snon);
    }
    drev(X0, HORN + 13, 215, ZS + 20, ZP, ZS + 26, 11);
    for (const yy of [-262, -742]) drev(X0, HORN + 6, yy, ZP + 8, 0, ZP + 12, 7);
    for (const { cx, yb, balkong } of FONSTREN) {
      drev(cx - 126, cx + 126, yb - 330 - 42, ZP + 16, 0, ZP + 20, 8);
      if (balkong) { drev(cx - 122, cx + 122, yb + 1.5, ZP + 26, 0, ZP + 25, 7); drev(cx - 112, cx + 112, yb - 95.5, ZP + 24, ZP + 19, ZP + 25, 5); } else drev(cx - 119, cx + 119, yb + 4, ZP + 12, 0, ZP + 16, 8);
    }
    drev(SKYLT.x - 11, SKYLT.x + SKYLT.w + 11, SKYLT.y - 15, ZS + 26, 0, ZS + 32, (x) => lerp(11, 3.2, kl((x - 930) / 70, 0, 1))); // (tunnare framför gatuskylten)
    drev(405, FON.x + FON.w + 12, FON.y + FON.h + 8, ZS + 14, 4, ZS + 16, 9);
    drev(27, 303, 304, ZS + 16, 0, ZS + 20, 8);
    drev(GATSKYLT.x - 1, GATSKYLT.x + GATSKYLT.w + 1, GATSKYLT.y - 0.5, ZS + 6, ZS - 2, ZS + 5.5, 4);
    drev(1306, G.VARLD.x1, RACKE - 3, 13, -1, 12, 7);
    for (let x = 1500; x < G.VARLD.x1; x += 360) drev(x - 11, x + 11, RACKE - 14.5, 18, -5, 17, 7);
    drev(HORN + 6, HORN + 76, RACKE - 86, 32, -18, 31, 13);
    // lampskärmarna, lyktan, gatlyktan och skylten på bron
    for (const lx of LAMPX) { const [x, y] = ut(lx, 250, ZL); const g = satt(new THREE.LatheGeometry([[22, 1.4], [21, 5], [14, 11.5], [8, 16], [6.4, 21], [3, 22]].map(([a, b]) => new THREE.Vector2(a, b)), 36), m, snon); g.position.set(x, y, ZL); g.rotation.x = 16 * DEG; }
    { const zl = ZS + 24; const [x, y] = ut(341, 374, zl); satt(new THREE.CylinderGeometry(4, 18.5, 12, 4, 1).rotateY(Math.PI / 4).translate(x, y + 33.5, zl), m, snon); }
    { const [x, y] = ut(1720, LYKTA + 6, 16); satt(new THREE.CylinderGeometry(9, 22, 22, 28).translate(x, y + 31, 16), m, snon); const [p, q] = ut(1388, RACKE - 171, 14); satt(new THREE.SphereGeometry(5.5, 14, 8, 0, 7, 0, 1.6).translate(p, q - 1, 14), m, snon); }
    // marken: packad snö med steg i på trottoaren, en vall vid kanten, och på gatan två hjulspår där asfalten syns
    const ZM = (MOT + 1.6) * M; const nx = 1100; const nz = 260; const bx0 = X0 - 400; const bw = G.VARLD.x1 - X0 + 800;
    const g = new THREE.PlaneGeometry(bw, ZM + 40, nx, nz).rotateX(-Math.PI / 2).translate(bx0 + bw / 2, 0, (ZM - 40) / 2);
    const p = g.attributes.position; const c = new Float32Array(3 * p.count);
    const b_ = (B, x, z, s_) => B[(((Math.floor(z * s_) % 512) + 512) % 512) * 512 + (((Math.floor(x * s_) % 512) + 512) % 512)];
    const mj = (a, b, x) => { const t = kl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const kz = KANT * M;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i); const z = p.getZ(i);
      const n1 = b_(B3, x, z, 0.35) - 0.5; const n2 = b_(B1, x, z, 0.9) - 0.5; const n3 = b_(B2, x, z, 1.2) - 0.5;
      let h; let v = 1;
      if (z < kz) {
        const gang = mj(8, 40, z) * (1 - mj(kz - 62, kz - 18, z)); // (där man går)
        h = 7 + 12 * n1 + 5 * n2 - gang * (3.6 + 3 * Math.max(0, n2)) + n3 * 2.4 * gang + 11 * mj(kz - 48, kz - 14, z) * (0.6 + 1.2 * (n1 + 0.4));
        const dorr = Math.max(mj(960, 1000, x) * (1 - mj(1105, 1150, x)), mj(45, 80, x) * (1 - mj(250, 285, x))) * (1 - mj(60, 110, z));
        h = lerp(h, 1.4 + n3 * 3.4 + n2 * 2, dorr); h = Math.max(1.3 + n3, h); v = 1 - 0.13 * gang - 0.1 * dorr + 0.25 * n2 * gang;
      } else {
        // (modden: där hjulen går är snön hoppressad, grå och blöt, med mjuka kanter; vallen vid kantstenen är vit)
        const q = z / M + n1 * 0.09 + n2 * 0.02; const sp = (m, br) => Math.exp(-(((q - m) / br) ** 2));
        const spar = Math.min(1, 0.75 * sp(1.2, 0.07) + 0.55 * sp(1.36, 0.07) + sp(1.72, 0.1) + 0.3 * sp(1.88, 0.06)) * (0.7 + 0.6 * (n2 + 0.5));
        // (och på den här sidan: kantstenen under snön, och trottoaren där det har gått folk)
        const har = mj(MOT - 0.05, MOT + 0.03, q); const vall = Math.max(1 - mj(kz + 6, kz + 34, z), 0.8 * har * (1 - mj(MOT + 0.12, MOT + 0.3, q)));
        h = 1.2 + 6 * (n1 + 0.5) + 4 * n2 + 2 * n3 - 5 * spar + 14 * vall * (0.7 + n1); h = Math.max(0.6 + 0.6 * n3, h) + 8 * har;
        v = lerp(0.76 + 0.26 * n2 + 0.2 * n1, 0.36 + 0.3 * n2 + 0.2 * n3, kl(spar * 1.1, 0, 1)); v = lerp(v, 0.95, vall);
      }
      p.setY(i, -MARK + h); v = kl(v, 0.1, 1); c[3 * i] = v * v * (0.98 + 0.02 * v); c[3 * i + 1] = v * v; c[3 * i + 2] = v * v * (1.02 - 0.02 * v);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    satt(plana(g), mat('#eef2f8', { roughness: 0.72, vertexColors: true, bumpMap: putsBump, bumpScale: 0.8 }), snon);
  }
  // riset med snö på: samma kvist, vit på ovansidan av barren
  function snoris(t) {
    const w = t.image.width; const h = t.image.height;
    const c = duk(w, h, (x) => { x.drawImage(t.image, 0, 0); x.globalCompositeOperation = 'source-atop'; const R = rng(21); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(240,245,252,${0.5 + 0.5 * R()})`; x.beginPath(); x.ellipse(R() * w, R() * h, 4 + R() * 13, 3 + R() * 7, R() * 3, 0, 7); x.fill(); } });
    const n = new THREE.CanvasTexture(c); n.colorSpace = THREE.SRGBColorSpace; n.anisotropy = 8; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.repeat.copy(t.repeat); n.flipY = t.flipY;
    return n;
  }

  // ---------- baka ----------
  const c0 = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas: c0, alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.getContext().getExtension('EXT_float_blend');
  // himlen och husen mitt emot en mulen dag, det som blanka ytor speglar
  const env = (() => {
    const s = new THREE.Scene();
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color('#93a4b8') }, b: { value: new THREE.Color('#c3cbd2') } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 a,b; float h(vec2 q){ return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5); }
        void main(){ vec3 n = normalize(p); float e = n.y; float az = atan(n.x, n.z);
          vec3 c = mix(b, a, smoothstep(.1,.8,e)) * 2.45; float tak = .42 + .05*h(vec2(floor(az*5.), 1.));
          if (e < tak) { vec3 hus = mix(vec3(.36,.27,.2), vec3(.5,.42,.32), h(vec2(floor(az*5.),2.))) * .8;
            vec2 q = vec2(az*14., e*16.); vec2 f = fract(q); if (f.x>.3&&f.x<.7&&f.y>.2&&f.y<.8) hus = b*.6; c = hus; }
          if (e < 0.) c = vec3(.2,.19,.18)*.86;
          gl_FragColor = vec4(c, 1.); }` });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m));
    const pm = new THREE.PMREMGenerator(r); const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
  })();
  const halton = (i, b) => { let f = 1; let q = 0; while (i > 0) { f /= b; q += f * (i % b); i = Math.floor(i / b); } return q; };
  portM.map = tex(G.portBild, { farg: true, rep: false }); portM.needsUpdate = true;

  // lager: him (himlen, en mulen dag), mul (den ljusa delen av de mulna molnen), sol, lam (lamporna ute), rum (rummets
  // ljus ut genom fönstret och dörren), glo (neonen och julens lampor)
  async function baka({ W, px, lager, n, jul: J1 = false, sno: S1 = false }) {
    const w = Math.round(W.w * px); const h = Math.round(W.h * px);
    if (J1 && !jul) julen();
    if (S1 && !snon) sno();
    if (jul) { jul.visible = J1; jul.traverse((m) => { if (m.isMesh && m.material.map && m.material.alphaTest) { m.userData.ris = m.userData.ris || m.material.map; if (S1 && !m.userData.sno) m.userData.sno = snoris(m.userData.ris); m.material.map = S1 ? m.userData.sno : m.userData.ris; m.material.needsUpdate = true; } }); }
    if (snon) snon.visible = S1;
    const pa = (k) => lager === k;
    scene.environment = pa('him') ? env : null;
    for (const m of Object.values(C)) m.needsUpdate = true;
    // det som lyser av sig självt
    const D = pa('him') ? 1 : 0; const T = pa('lam') ? 1 : 0;
    C.lampa.color.setRGB(9 * T + 0.6 * D, 7 * T + 0.6 * D, 4.2 * T + 0.55 * D); C.lykta.color.setRGB(3.6 * T + 0.32 * D, 2.3 * T + 0.36 * D, 0.95 * T + 0.38 * D); C.gata.color.setRGB(6 * T + 0.5 * D, 4.4 * T + 0.52 * D, 2.4 * T + 0.54 * D);
    if (jul) jul.traverse((m) => { if (m.isMesh && m.material.userData.lyser) m.material.color.copy(m.material.userData.lyser).multiplyScalar(pa('glo') ? 1 : D * 0.8); });
    const cam = new THREE.PerspectiveCamera(50, 1, 20, 6000);
    cam.position.set(OGA_X, -HOR, E); cam.lookAt(OGA_X, -HOR, 0);
    const fw = 2 * Math.max(Math.abs(OGA_X - W.x), Math.abs(W.x + W.w - OGA_X)); const fh = 2 * Math.max(Math.abs(HOR - W.y), Math.abs(W.y + W.h - HOR));
    cam.fov = (2 * Math.atan(fh / 2 / E)) / DEG; cam.aspect = fw / fh;
    r.setSize(16, 16, false);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const ack = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }';
    const qs = new THREE.Scene(); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const qm = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, k: { value: 1 / n } }, vertexShader: VS, fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k; void main(){ vec4 c = texture2D(t,u); gl_FragColor = vec4(min(c.rgb, vec3(12.)) * k, c.a * k); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false });
    const qmesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qm); qs.add(qmesh);
    r.setRenderTarget(ack); r.setClearColor(0x000000, 0); r.clear();
    const mx = W.x + W.w / 2; const my = -(W.y + W.h / 2); const halv = Math.max(W.w, W.h) / 2 + 160;
    const J = rng(9);
    const rikta = (l, d) => { l.position.set(mx + d.x * 4200, my + d.y * 4200, d.z * 4200); l.target.position.set(mx, my, 0); const s = l.shadow.camera; Object.assign(s, { left: -halv, right: halv, top: halv, bottom: -halv, near: 200, far: 9000 }); s.updateProjectionMatrix(); };
    const solrikt = V3(-0.62, 0.86, 0.72).normalize();
    const alla = [dome, sol, neon, fyll, ly, gl, ru, du, ...sv, ...ljul]; for (const l of alla) { l.intensity = 0; l.visible = false; }
    const p3 = (l, i) => { l.visible = true; l.intensity = i; };
    const G_ = r.getContext(); const vank = new Uint8Array(4);
    for (let i = 0; i < n; i++) {
      if (pa('him')) {
        const z = halton(i + 1, 2); const f = 2 * Math.PI * halton(i + 1, 3); const rr = Math.sqrt(1 - z * z); const d = V3(rr * Math.cos(f), rr * Math.sin(f), Math.max(0.05, z)); const up = d.y;
        dome.color.copy(up > 0.42 ? new THREE.Color('#93a4b8').lerp(new THREE.Color('#c3cbd2'), 1 - up) : new THREE.Color(up > 0 ? '#c9a684' : '#a39c92'));
        p3(dome, 2 * Math.PI * (up > 0.42 ? 1 : up > 0 ? 0.34 : 0.2)); rikta(dome, d.normalize());
      }
      if (pa('mul') || pa('sol')) { const sp = pa('sol') ? 0.05 : 0.55; sol.color.set('#ffffff'); p3(sol, pa('sol') ? 6.4 : 2.2); rikta(sol, solrikt.clone().add(V3((J() - 0.5) * sp, (J() - 0.5) * sp, (J() - 0.5) * sp)).normalize()); }
      if (pa('lam')) {
        sv.forEach((s, q) => { const [x, y] = ut(LAMPX[q], 250, ZL); s.position.set(x + (J() - 0.5) * 9, y - 4, ZL + (J() - 0.5) * 9); s.target.position.set(x + (q ? -46 : 46), y - 120, 14); s.color.set('#ffe0b6'); p3(s, 34000); });
        { const [x, y] = ut(341, 374, ZS + 24); ly.position.set(x + (J() - 0.5) * 7, y + (J() - 0.5) * 16, ZS + 44); ly.target.position.set(x, y - 30, 0); ly.color.set('#ffd29c'); p3(ly, 9000); }
        { const [x, y] = ut(1720, LYKTA + 16, 40); gl.position.set(x + (J() - 0.5) * 20, y, 44); gl.target.position.set(x, -MARK, 60); gl.color.set('#ffcf94'); p3(gl, 150000); }
        { const [x, y] = ut(SKYLT.x + SKYLT.w / 2, SKYLT.y + 20, 120); fyll.position.set(x + (J() - 0.5) * 360, y, 130); p3(fyll, 9000); }
      }
      if (pa('rum')) { ru.position.set(690 + (J() - 0.5) * 260, -470 - J() * 60, -120); ru.target.position.set(690, -MARK - 60, 190); ru.color.set('#ffcc94'); p3(ru, 90000); du.position.set(1050 + (J() - 0.5) * 60, -470, -130); du.target.position.set(1050, -MARK - 40, 150); du.color.set('#ffcc94'); p3(du, 42000); }
      if (pa('glo')) {
        { const [x, y] = ut(FON.x + FON.w * 0.76, FON.y + 34, 6); neon.position.set(x + (J() - 0.5) * 120, y, 16); p3(neon, 900); }
        if (J1) ljul.forEach((p, q) => { if (q < 4) { const [x, y] = ut(SKYLT.x + 8 + ((SKYLT.w - 16) * (q + 0.5)) / 4, SKYLT.y + SKYLT.h + 14, 58); p.position.set(x + (J() - 0.5) * 120, y, 62); p3(p, 1100); } else { const [x, y] = ut(G.gran.cx, G.gran.y0 - G.gran.H * 0.4, G.granD * M + 50); p.position.set(x + (J() - 0.5) * 40, y + (J() - 0.5) * 120, G.granD * M + 62); p3(p, 2600); } });
      }
      cam.setViewOffset(fw, fh, W.x - (OGA_X - fw / 2) + (halton(i + 1, 5) - 0.5) / px, W.y - (HOR - fh / 2) + (halton(i + 1, 7) - 0.5) / px, W.w, W.h); cam.updateMatrixWorld();
      r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam);
      r.setRenderTarget(ack); r.autoClear = false; r.render(qs, qc); r.autoClear = true;
      if (i % 3 === 2) { r.setRenderTarget(null); G_.readPixels(0, 0, 1, 1, G_.RGBA, G_.UNSIGNED_BYTE, vank); await new Promise((ok) => setTimeout(ok)); }
    }
    // en ruta av det samlade ljuset som png: ljuset delat med skala, i roten ur (gamma 2,2), och genomskinligheten i him
    const km = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: ack.texture }, o: { value: new THREE.Vector4() }, s: { value: 1 }, a: { value: pa('him') ? 1 : 0 } }, vertexShader: VS, blending: THREE.NoBlending,
      fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec4 o; uniform float s,a; float hh(vec2 q){ return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5); } void main(){ vec4 c = texture2D(t, o.xy + u * o.zw); vec3 k = pow(clamp(c.rgb / s, 0., 1.), vec3(1./2.2)); gl_FragColor = vec4(k + (hh(gl_FragCoord.xy) - .5) / 255., mix(1., c.a, a)); }' });
    return {
      ruta(R, skala, k = 1) {
        const rw = Math.round(R.w * px * k); const rh = Math.round(R.h * px * k);
        r.setRenderTarget(null); r.setSize(rw, rh, false); km.uniforms.s.value = skala; km.uniforms.o.value.set((R.x - W.x) / W.w, 1 - (R.y + R.h - W.y) / W.h, R.w / W.w, R.h / W.h);
        qmesh.material = km; r.render(qs, qc);
        return c0.toDataURL('image/png');
      },
      slapp() { rt.dispose(); ack.dispose(); qm.dispose(); km.dispose(); },
    };
  }
  return { baka };
}
