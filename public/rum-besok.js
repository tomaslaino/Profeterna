// Den som knackar på i tobaksaffären på högtiderna (rum-stunder.js säger när): tomten på julafton, luciatåget,
// påskkärringarna på skärtorsdagen, studenterna i juni och grannarna med tomtebloss efter tolvslaget. De kommer
// längs trottoaren, syns först i dörrens glas, knackar, tittar in genom fönstret bredvid växten och går sedan
// förbi bakom gänget. Gänget vänder sig mot dem (rum-firande.js).
//
// Figurer i samma stil som gänget, i en egen liten duk bakom väggens glas (före allt som hänger i fönstret och
// på dörren). Duken och grafiken finns bara medan någon är där: de byggs när besöket börjar och släpps när det är slut.
//
// besok(el, { pr(), takt() bilder i sekunden, pa() → det syns, ljus() → { dag 0–1 } }) → { forbered(namn) → true när
// figurerna är färdiga, kom(namn) → Promise när besöket är slut, bild(namn, s) (en stilla bild), slut(), har(namn),
// knack(namn) → sekunden då det knackar }. Världen är rummets: x = scenens x − 800, y = 400 − scenens y, duken i z = 0 och z mot rummet.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (x, a, b, c, d) => sm(a, b, x) * (1 - sm(c, d, x));
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// glaset i scenens mått: dörren och fönstret, och marken utanför
const RUTA = { x: 44, y: 120, w: 920, h: 470 };
const MARK = 400 - 572;
// (skenet ovanpå glaset är mjukt och klarar sig med färre bildpunkter per px)
const GROV = 0.8;

// ---------- figurerna ----------

// Måtten i figurens egna enheter: fötterna i 0, axlarna i AX, huvudets mitt i HU.
const AX = 158;
const HU = 226;
const RX = 44;
const RY = 52;
const OVER = 42;
const UNDER = 40;

function verkstad(r, lager) {
  const slang = [];
  const spar = (x) => { slang.push(x); return x; };
  const mat = (farg, o = {}) => spar(new THREE.MeshStandardMaterial({ color: farg, roughness: 0.55, envMapIntensity: 0.55, ...o }));
  const mesh = (g, m, f) => { spar(g); const x = new THREE.Mesh(g, m); f.add(x); return x; };
  const klot = (f, m, p, s, v) => { const x = mesh(new THREE.SphereGeometry(1, 26, 18), m, f); x.position.set(...p); x.scale.set(...s); if (v) x.rotation.set(...v); return x; };
  const svarv = (f, m, pts, n = 44) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), m, f);
  const ror = (f, m, pts, rad, n = 30, k = 9) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, rad, k), m, f);
  const duk = (w, h, rita) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    rita(c.getContext('2d'), w, h);
    const t = spar(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  // Ansiktet: en duk runt hela huvudet med dragen mitt fram, i huvudets mått. ogon 1 öppna, 0 stängda; mun le,
  // skratt, sjung.
  function ansikte(F, ogon, mun) {
    return duk(1024, 512, (c, w, h) => {
      c.fillStyle = F.hy;
      c.fillRect(0, 0, w, h);
      c.translate(w / 4, h / 2);
      c.scale(w / (2 * PI * RX), h / (PI * RY));
      const kind = (s) => {
        const g = c.createRadialGradient(s * 21, 13, 0, s * 21, 13, F.rund ? 9 : 13);
        g.addColorStop(0, F.rund ? 'rgba(226,44,40,.95)' : `rgba(228,92,80,${F.kind ?? 0.42})`);
        g.addColorStop(F.rund ? 0.86 : 0.3, F.rund ? 'rgba(226,44,40,.92)' : `rgba(228,92,80,${(F.kind ?? 0.42) * 0.7})`);
        g.addColorStop(1, 'rgba(228,92,80,0)');
        c.fillStyle = g;
        c.fillRect(s * 21 - 14, -1, 28, 28);
      };
      kind(-1); kind(1);
      if (F.fraknar) { c.fillStyle = 'rgba(120,58,24,.8)'; for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; c.beginPath(); c.arc(s * (10 + 20 * hash(i * 1.3)), 5 + 13 * hash(i * 2.7), 0.75, 0, 7); c.fill(); } }
      c.lineCap = 'round';
      for (const s of [-1, 1]) {
        c.save();
        c.translate(s * 15, -4);
        if (ogon) {
          c.beginPath(); c.moveTo(-7.6, 0.6); c.quadraticCurveTo(0, -8.4, 7.6, 0.6); c.quadraticCurveTo(0, 6.6, -7.6, 0.6); c.closePath();
          c.fillStyle = '#fffdf8'; c.fill();
          c.save(); c.clip();
          c.fillStyle = F.iris || '#3c6a86'; c.beginPath(); c.arc(0, -0.9, 3.9, 0, 7); c.fill();
          c.fillStyle = '#14100e'; c.beginPath(); c.arc(0, -0.9, 2, 0, 7); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(1.3, -2.3, 0.95, 0, 7); c.fill();
          c.restore();
          c.strokeStyle = 'rgba(58,30,20,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-7.8, 0.4); c.quadraticCurveTo(0, -8.6, 7.8, 0.4); c.stroke();
        } else {
          c.strokeStyle = 'rgba(58,30,20,.9)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-7.4, -0.4); c.quadraticCurveTo(0, mun === 'skratt' ? -6.5 : 4.4, 7.4, -0.4); c.stroke();
        }
        c.strokeStyle = F.bryn || '#5a3a22'; c.lineWidth = F.brynB || 2.6; c.beginPath(); c.moveTo(-8 * s * s, -11.5); c.quadraticCurveTo(0, -15.5, 8, -11.8); c.stroke();
        if (F.skratt) { c.strokeStyle = 'rgba(120,60,40,.5)'; c.lineWidth = 0.9; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(s * 9.6, -1 + k * 2); c.lineTo(s * 13, -3 + k * 3.4); c.stroke(); } }
        c.restore();
      }
      const y = 26;
      if (mun === 'sjung') {
        c.fillStyle = '#5a1216'; c.beginPath(); c.ellipse(0, y, 5.4, 6.6, 0, 0, 7); c.fill();
        c.fillStyle = '#d8626a'; c.beginPath(); c.ellipse(0, y + 3.8, 3.8, 2.4, 0, 0, 7); c.fill();
        c.strokeStyle = '#a8434a'; c.lineWidth = 1.7; c.beginPath(); c.ellipse(0, y, 5.6, 6.8, 0, 0, 7); c.stroke();
      } else if (mun === 'skratt') {
        c.beginPath(); c.moveTo(-11.5, y - 4); c.quadraticCurveTo(0, y - 1, 11.5, y - 4); c.quadraticCurveTo(9, y + 9.5, 0, y + 9.5); c.quadraticCurveTo(-9, y + 9.5, -11.5, y - 4);
        c.fillStyle = '#6a161a'; c.fill();
        c.save(); c.clip(); c.fillStyle = '#fffdf8'; c.fillRect(-12, y - 5, 24, 5.6); c.fillStyle = '#d8626a'; c.beginPath(); c.ellipse(0, y + 9, 6, 4, 0, 0, 7); c.fill(); c.restore();
      } else {
        c.strokeStyle = F.lapp || '#a8434a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9.5, y - 2); c.quadraticCurveTo(0, y + 5.5, 9.5, y - 2); c.stroke();
      }
    });
  }

  // En figur ur beskrivningen F: { k: storleken, hy, kappa: [färg, …], … }. Lederna: huvud, armar (med armbågen
  // uträknad) och det de bär. stall(x, vrid, s) ställer den, s: { gang, steg, arm: [vänster, höger] … }.
  function figur(F) {
    const g = new THREE.Group();
    const kropp = new THREE.Group();
    g.add(kropp);
    const tyg = mat(F.kappa, { roughness: F.tyg ?? 0.72, map: F.monster ? F.monster(duk) : null });
    if (tyg.map) tyg.color.set('#ffffff');
    const Wd = F.bred || 31;
    const K = F.lang ? [[Wd * 1.5, 0], [Wd * 1.42, 20], [Wd * 1.22, 70], [Wd * 1.04, 112], [Wd * 1.02, 138], [Wd * 0.86, 154], [Wd * 0.42, 164], [0, 166]]
      : [[Wd * 1.12, 62], [Wd * 1.16, 66], [Wd * (F.mage || 1.1), 96], [Wd * 1.05, 128], [Wd * 0.98, 146], [Wd * 0.72, 158], [Wd * 0.36, 165], [0, 166]];
    const bal = svarv(kropp, tyg, K);
    bal.scale.z = F.djup || 0.72;
    if (!F.lang) for (const s of [-1, 1]) { const b = mesh(new THREE.CapsuleGeometry(12, 52, 6, 16), mat(F.byxa || '#2a2c34', { roughness: 0.8 }), kropp); b.position.set(s * 15, 36, 0); const sko = klot(kropp, mat(F.sko || '#1d1917', { roughness: 0.35 }), [s * 15.5, 7, 7], [13, 9, 20]); void sko; if (F.stovel) { const st = mesh(new THREE.CylinderGeometry(14.5, 13.5, 34, 22), mat('#1d1917', { roughness: 0.35 }), kropp); st.position.set(s * 15, 20, 0); } }
    const hals = mesh(new THREE.CylinderGeometry(11, 13, 20, 20), mat(F.hy, { roughness: 0.5 }), kropp);
    hals.position.y = 168;
    const huvud = new THREE.Group();
    huvud.position.y = HU - RY * 0.72;
    kropp.add(huvud);
    const hc = new THREE.Group();
    hc.position.y = RY * 0.72;
    huvud.add(hc);
    const hud = mat('#ffffff', { roughness: 0.42, envMapIntensity: 0.6 });
    const H = mesh(new THREE.SphereGeometry(1, 48, 34), hud, hc);
    H.scale.set(RX, RY, RX * 0.98);
    klot(hc, mat(F.nasa || F.hy, { roughness: 0.4 }), [0, -4, RX * 0.98], F.nasR || [5, 4.6, 6]);
    for (const s of [-1, 1]) klot(hc, mat(F.hy, { roughness: 0.5 }), [s * RX * 0.97, -3, -2], [4.5, 9, 7]);
    const AN = new Map();
    const min = (ogon, mun) => {
      const k = `${ogon}${mun}`;
      if (!AN.has(k)) AN.set(k, ansikte(F, ogon, mun));
      hud.map = AN.get(k);
    };
    min(1, 'le'); min(0, 'le');
    for (const m of F.miner || ['skratt']) { min(1, m); if (F.skratt) min(0, m); }
    hud.needsUpdate = true;
    // armarna
    const arm = [-1, 1].map((s) => {
      const A = { s, S: V(s * (Wd * 0.94), AX - 12, 2) };
      const am = F.arm ? mat(F.arm, { roughness: F.tyg ?? 0.72 }) : tyg.map ? mat(F.kappa, { roughness: 0.72 }) : tyg;
      A.over = mesh(new THREE.CapsuleGeometry(F.armR || 9.5, OVER, 6, 18), am, kropp);
      A.under = mesh(new THREE.CapsuleGeometry((F.armR || 9.5) * 0.94, UNDER - 6, 6, 18), am, kropp);
      A.hand = new THREE.Group();
      kropp.add(A.hand);
      const hm = mat(F.vante || F.hy, { roughness: F.vante ? 0.85 : 0.45 });
      klot(A.hand, hm, [0, 9, 0], [8.4, 10.5, 5.6]);
      klot(A.hand, hm, [-s * 8, 7, 1], [3.6, 7, 3.6], [0, 0, s * 0.65]);
      if (!F.vante) for (let i = 0; i < 4; i++) { const f = mesh(new THREE.CapsuleGeometry(2.1, 8, 4, 10), hm, A.hand); f.position.set((i - 1.5) * 4.1, 20 - Math.abs(i - 1.4) * 1.1, 0); }
      const mk = mesh(new THREE.TorusGeometry((F.armR || 9.5) * 0.86, 2.6, 8, 24), mat(F.mudd || F.kappa, { roughness: 0.9 }), A.hand);
      mk.rotation.x = PI / 2;
      mk.position.y = -2;
      return A;
    });
    const UP = V(0, 1, 0);
    const mellan = (x, a, b) => { x.position.copy(a).add(b).multiplyScalar(0.5); x.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); };
    // handen till P (kroppens axlar), fingrarna åt y och handflatan åt z
    function strack(i, P, y = [0, 1, 0], flat = 0) {
      const A = arm[i];
      const d = P.clone().sub(A.S);
      const l = Math.min(d.length(), OVER + UNDER - 2);
      d.normalize();
      const Hd = A.S.clone().addScaledVector(d, l);
      const a = (OVER * OVER - UNDER * UNDER + l * l) / (2 * l);
      const h = Math.sqrt(Math.max(0, OVER * OVER - a * a));
      const pol = V(A.s, -0.9, -0.35);
      pol.addScaledVector(d, -pol.dot(d)).normalize();
      const E = A.S.clone().addScaledVector(d, a).addScaledVector(pol, h);
      mellan(A.over, A.S, E);
      mellan(A.under, E, Hd);
      A.hand.position.copy(Hd);
      const Y = V(...y).normalize();
      const X = V(Math.cos(flat), 0, -Math.sin(flat));
      X.addScaledVector(Y, -X.dot(Y)).normalize();
      A.hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)));
    }
    const fig = { g, kropp, huvud, hc, arm, strack, min, F, mat, mesh, klot, svarv, ror, duk };
    for (const d of F.delar || []) d(fig);
    g.scale.setScalar(F.k || 1.16);
    lager.add(g);
    return fig;
  }
  return { figur, slang, mat, mesh, klot, svarv, ror, duk };
}

// ---------- håret, mössorna och det de bär ----------

// håret som en kalott med lockar eller slingor ner över öronen (langd 0–1)
const har = (farg, langd = 0, o = {}) => (f) => {
  const m = f.mat(farg, { roughness: 0.5 });
  const k = f.mesh(new THREE.SphereGeometry(1, 40, 24, 0, 2 * PI, 0, 1.5), m, f.hc);
  k.scale.set(RX * 1.07, RY * 1.06, RX * 1.08);
  k.rotation.x = -0.42;
  k.position.y = 2;
  if (langd) {
    for (let i = 0; i < 17; i++) {
      const a = PI * (0.03 + 0.94 * (i / 16)) + PI;
      const x = Math.cos(a) * RX * 1.02; const z = Math.sin(a) * RX * 0.98;
      const l = RY * (0.7 + langd * 1.25) * (1 - 0.1 * hash(i));
      f.ror(f.hc, m, [[x * 0.96, 16, z * 0.96 + 2], [x * 1.07, -10, z * 1.06], [x * (1.04 + 0.1 * langd), 14 - l * 0.8, z * 1.04], [x * 0.95, 10 - l, z * 0.96]], 6.6, 16, 8);
    }
  }
  if (o.flator) for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) f.klot(f.hc, m, [s * (RX * 0.98 + i * 0.5), -16 - i * 9, 10 - i * 0.4], [6.4 - i * 0.3, 6, 6]);
    f.klot(f.hc, f.mat(o.flator, { roughness: 0.7 }), [s * (RX + 3.6), -80, 7.6], [6, 3.4, 6]);
  }
  if (o.lugg) for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; f.ror(f.hc, m, [[u * 30, RY * 0.9, RX * 0.45], [u * 58, RY * 0.66, RX * 0.86], [u * 66 + 4, RY * 0.4, RX * 0.94 - Math.abs(u) * 16]], 5.4, 12, 7); }
};
const tomteluva = (f) => {
  const rod = f.mat('#c4202a', { roughness: 0.85 });
  const vit = f.mat('#fbf8f0', { roughness: 1 });
  const k = f.mesh(new THREE.SphereGeometry(1, 40, 20, 0, 2 * PI, 0, 1.4), rod, f.hc);
  k.scale.set(RX * 1.1, RY * 1.02, RX * 1.12);
  k.position.y = 9;
  k.rotation.x = -0.16;
  const s = [[0, RY * 0.9, -4], [-6, RY * 1.28, -10], [-26, RY * 1.42, -14], [-48, RY * 1.12, -12], [-58, RY * 0.66, -8]];
  const p = new THREE.CatmullRomCurve3(s.map((q) => V(...q)));
  for (let i = 0; i < 20; i++) { const u = i / 19; const q = p.getPoint(u); const r = 25 * (1 - u) ** 0.8 + 6; f.klot(f.hc, rod, q.toArray(), [r, r, r]); }
  f.klot(f.hc, vit, [-60, RY * 0.5, -7], [12, 12, 12]);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 2 * PI; f.klot(f.hc, vit, [Math.cos(a) * RX * 1.07, 22 + 9 * Math.cos(a + PI / 2) * -1 + 3 * hash(i), Math.sin(a) * RX * 1.08], [8.5, 8.5 + 2 * hash(i * 3), 8]); }
};
const skagg = (f) => {
  const vit = f.mat('#f7f3ea', { roughness: 1 });
  // det stora skägget i lockar, mustaschen och ögonbrynen
  for (let rad = 0; rad < 6; rad++) {
    const n = 9 - rad;
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0;
      // (munnen syns mellan mustaschen och skägget)
      if (rad < 2 && Math.abs(u) < 0.1) continue;
      const a = u * (2.5 - rad * 0.22);
      const r = RX * (0.98 - rad * 0.03);
      f.klot(f.hc, vit, [Math.sin(a) * r, -18 - rad * 11 + 16 * Math.abs(u) * (1 - rad * 0.1) + 2 * hash(i + rad * 9), Math.cos(a) * r * 0.98 + rad * 0.8], [10.5, 11.5, 8.5], [0, a, 0.4 * (hash(i * 3 + rad) - 0.5)]);
    }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.klot(f.hc, vit, [s * (5 + i * 6.4), -15 - i * i * 0.9, RX * 1.0 - i * 2.6], [6.6 - i * 0.7, 5.4 - i * 0.7, 5.4], [0, 0, -s * 0.35]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.klot(f.hc, vit, [s * (9 + i * 5.6), 13 + [0.6, 2.2, 0][i], RX * 0.93 - i * 2.4], [4.8, 2.8, 3.2], [0, 0, s * [0.25, 0, -0.45][i]]);
};
// en kappa i päls nertill, runt halsen och mitt fram, med bälte
const tomtekappa = (f) => {
  const vit = f.mat('#fbf8f0', { roughness: 1 });
  const svart = f.mat('#1b1715', { roughness: 0.35 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * PI; f.klot(f.kropp, vit, [Math.cos(a) * 27, 156 + 2 * Math.sin(a * 3), Math.sin(a) * 21 + 1], [9, 9, 9]); }
  for (let i = 0; i < 9; i++) f.klot(f.kropp, vit, [0, 148 - i * 10, 29 + 7.5 * Math.min(1, i / 5)], [8, 7.5, 6]);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 2 * PI; f.klot(f.kropp, vit, [Math.cos(a) * 41, 65 + 1.6 * Math.sin(i * 2.3), Math.sin(a) * 34.5], [8, 8, 8]); }
  const b = f.mesh(new THREE.TorusGeometry(41, 6, 10, 50), svart, f.kropp);
  b.rotation.x = PI / 2; b.scale.set(1.04, 0.9, 1.1); b.position.y = 88;
  const sp = f.mesh(new THREE.TorusGeometry(8.5, 2.4, 8, 4), f.mat('#d6a63c', { metalness: 0.8, roughness: 0.3 }), f.kropp);
  sp.rotation.z = PI / 4; sp.position.set(0, 88, 43);
};
const sack = (f) => {
  const m = f.mat('#8a6a3e', { roughness: 0.95 });
  const s = f.svarv(f.kropp, m, [[0, -52], [26, -50], [40, -30], [42, -4], [32, 22], [17, 38], [13, 44], [19, 54], [15, 56], [0, 50]]);
  s.position.set(-46, 128, -24); s.rotation.z = 0.24;
  f.ror(f.kropp, f.mat('#4c3418'), [[-62, 170, -24], [-52, 172, -10], [-40, 168, -14], [-46, 166, -34], [-62, 170, -24]], 2.4, 30, 6);
};
// paketet i famnen (höger hand håller det)
const paket = (farg, snore) => (f) => {
  const g = new THREE.Group();
  const B = f.mesh(new THREE.BoxGeometry(38, 30, 28), f.mat(farg, { roughness: 0.4 }), g);
  void B;
  const s = f.mat(snore, { roughness: 0.3, metalness: 0.3 });
  f.mesh(new THREE.BoxGeometry(39, 31, 5), s, g);
  f.mesh(new THREE.BoxGeometry(5, 31, 29), s, g);
  for (const k of [-1, 1]) { const o = f.mesh(new THREE.TorusGeometry(7, 2, 8, 20), s, g); o.position.set(k * 7, 20, 0); o.rotation.z = k * 0.5; o.scale.y = 0.75; }
  f.kropp.add(g);
  f.paket = g;
};
// huckle: sjalen om huvudet med knut under hakan
const huckle = (bas, prick) => (f) => {
  const t = f.duk(256, 256, (c, w, h) => {
    c.fillStyle = bas; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = prick; c.beginPath(); c.arc((i + (j % 2) * 0.5) * 32 + 8, j * 32 + 14, 6.4, 0, 7); c.fill(); c.fillStyle = '#e8b23a'; c.beginPath(); c.arc((i + (j % 2) * 0.5) * 32 + 24, j * 32 + 28, 2.4, 0, 7); c.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  const m = f.mat('#ffffff', { map: t, roughness: 0.85, side: THREE.DoubleSide });
  const k = f.mesh(new THREE.SphereGeometry(1, 44, 26, 0.98 * PI, 1.9 * PI - 0.86 * PI, 0, 2.5), m, f.hc);
  k.scale.set(RX * 1.12, RY * 1.1, RX * 1.14);
  k.position.set(0, 1, -2);
  const topp = f.mesh(new THREE.SphereGeometry(1, 44, 16, 0, 2 * PI, 0, 0.94), m, f.hc);
  topp.scale.copy(k.scale); topp.position.copy(k.position); topp.rotation.x = 0.1;
  const e = f.mat(bas, { roughness: 0.85 });
  f.klot(f.hc, e, [0, -RY * 1.03, RX * 0.46], [7, 6, 6]);
  for (const s of [-1, 1]) {
    f.ror(f.hc, e, [[s * RX * 1.02, 8, RX * 0.34], [s * RX * 0.9, -24, RX * 0.56], [s * 20, -RY * 0.92, RX * 0.56], [0, -RY * 1.03, RX * 0.5]], 4.4, 22, 8);
    f.klot(f.hc, e, [s * 9, -RY * 1.2, RX * 0.5], [5, 12, 3], [0, 0, s * 0.5]);
  }
};
const forklade = (farg, kant) => (f) => {
  const m = f.mat(farg, { roughness: 0.9, side: THREE.DoubleSide });
  const g = new THREE.CylinderGeometry(33, 47, 92, 30, 1, true, -0.85, 1.7);
  const x = f.mesh(g, m, f.kropp);
  x.position.y = 62; x.scale.z = 0.76;
  const b = f.mesh(new THREE.TorusGeometry(33.5, 3, 8, 50), f.mat(kant, { roughness: 0.9 }), f.kropp);
  b.rotation.x = PI / 2; b.scale.y = 0.75; b.position.y = 108;
};
// sjalen runt axlarna med fransar
const sjal = (farg, farg2) => (f) => {
  const m = f.mat(farg, { roughness: 0.95, side: THREE.DoubleSide });
  const s = f.svarv(f.kropp, m, [[41, 118], [40, 124], [36, 144], [25, 160], [14, 167]]);
  s.scale.z = 0.82;
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * PI; f.klot(f.kropp, f.mat(farg2, { roughness: 1 }), [Math.cos(a) * 41, 113, Math.sin(a) * 33.6], [1.9, 7, 1.9]); }
};
const kaffepanna = (f) => {
  const g = new THREE.Group();
  const k = f.mat('#c4703a', { metalness: 0.85, roughness: 0.28, envMapIntensity: 1.1 });
  f.svarv(g, k, [[0, -16], [17, -16], [18, -13], [13, 6], [10, 12], [10.5, 14], [0, 17]]);
  f.klot(g, f.mat('#1c1714'), [0, 19.5, 0], [3, 3, 3]);
  f.ror(g, k, [[13, -8, 0], [22, -2, 0], [25, 9, 0]], 3.2, 14, 8);
  f.ror(g, f.mat('#1c1714'), [[-11, 9, 0], [-16, 24, 0], [0, 32, 0], [13, 22, 0], [10, 11, 0]], 1.7, 26, 7);
  f.kropp.add(g);
  f.panna = g;
};
const kvast = (f) => {
  const g = new THREE.Group();
  const s = f.mesh(new THREE.CylinderGeometry(2.4, 2.4, 150, 10), f.mat('#8a5c30', { roughness: 0.8 }), g);
  void s;
  const ris = f.mat('#b98a45', { roughness: 1 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4; const r = 3 + 11 * Math.sqrt(i / 26); f.ror(g, ris, [[Math.cos(a) * 2, 66, Math.sin(a) * 2], [Math.cos(a) * r * 0.6, 84, Math.sin(a) * r * 0.6], [Math.cos(a) * r, 112 - 6 * hash(i), Math.sin(a) * r]], 1.5, 8, 5); }
  const b = f.mesh(new THREE.TorusGeometry(5, 2, 7, 20), f.mat('#c4202a'), g);
  b.rotation.x = PI / 2; b.position.y = 78;
  f.kropp.add(g);
  f.kvast = g;
};
// påskbrevet: ett kort med en kyckling, som hålls upp mot glaset
const brev = (f) => {
  const t = f.duk(256, 192, (c, w, h) => {
    c.fillStyle = '#fffbe9'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#4f9a3c'; c.lineWidth = 9; c.setLineDash([16, 10]); c.strokeRect(12, 12, w - 24, h - 24); c.setLineDash([]);
    c.fillStyle = '#f7cb2e'; c.beginPath(); c.arc(128, 112, 40, 0, 7); c.fill(); c.beginPath(); c.arc(128, 66, 27, 0, 7); c.fill();
    c.fillStyle = '#ef7d22'; c.beginPath(); c.moveTo(150, 62); c.lineTo(172, 70); c.lineTo(150, 78); c.fill();
    c.fillStyle = '#1a1512'; c.beginPath(); c.arc(138, 60, 4.4, 0, 7); c.fill();
    c.strokeStyle = '#ef7d22'; c.lineWidth = 6; for (const x of [114, 142]) { c.beginPath(); c.moveTo(x, 150); c.lineTo(x, 168); c.stroke(); }
    c.strokeStyle = '#e0a91e'; c.lineWidth = 7; c.beginPath(); c.arc(112, 112, 20, 0.4, 2.6); c.stroke();
    c.strokeStyle = '#d5322b'; c.lineWidth = 5; c.lineCap = 'round';
    for (const [x, y] of [[48, 60], [210, 128], [52, 140]]) for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); c.stroke(); }
  });
  const x = f.mesh(new THREE.PlaneGeometry(58, 43.5), f.mat('#ffffff', { map: t, roughness: 0.9, side: THREE.DoubleSide }), f.kropp);
  f.brev = x;
};
// en låga med sken (S: sprites, rum), och ljuskronan
const laga = (f, far, p, k = 1) => {
  const s = new THREE.Sprite(f.laga);
  s.scale.set(7 * k, 15 * k, 1);
  s.position.set(p[0], p[1] + 6.5 * k, p[2]);
  const g = new THREE.Sprite(f.sken);
  g.scale.set(58 * k, 58 * k, 1);
  g.position.set(p[0], p[1] + 7 * k, p[2] + 1);
  far.add(g, s);
  (f.lagor = f.lagor || []).push([s, g, k]);
};
const krona = (f) => {
  const gron = f.mat('#2f6a30', { roughness: 0.8 });
  const y = RY * 0.62;
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * PI; f.klot(f.hc, i % 4 === 0 ? f.mat('#c31f26', { roughness: 0.3 }) : gron, [Math.cos(a) * RX * 0.92, y + 3 * Math.sin(i * 2.1), Math.sin(a) * RX * 0.92 - 2], i % 4 === 0 ? [3, 3, 3] : [6.5, 3.4, 4], [0.5 * hash(i), a, 0.6 * (hash(i * 2) - 0.5)]); }
  const vax = f.mat('#fbf6e6', { roughness: 0.6, emissive: '#ffb860', emissiveIntensity: 0.25 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * PI + PI / 2;
    const p = [Math.cos(a) * RX * 0.84, y + 17, Math.sin(a) * RX * 0.84 - 2];
    const c = f.mesh(new THREE.CylinderGeometry(3, 3, 28, 12), vax, f.hc);
    c.position.set(...p);
    laga(f, f.hc, [p[0], p[1] + 14, p[2]], 1.05);
  }
};
const glitter = (f) => {
  const m = f.mat('#e8ebee', { metalness: 0.9, roughness: 0.25, envMapIntensity: 1.6 });
  for (let i = 0; i < 44; i++) { const a = (i / 44) * 2 * PI; f.klot(f.hc, m, [Math.cos(a) * RX * 1.02, RY * 0.5 + 2 * hash(i), Math.sin(a) * RX * 1.02 - 2], [3.4, 2.2 + 3 * hash(i * 2), 2.4], [hash(i) * 2, a, hash(i * 3)]); }
  const b = f.mesh(new THREE.TorusGeometry(32, 3.4, 8, 40), m, f.kropp);
  b.rotation.x = PI / 2; b.scale.y = 0.74; b.position.y = 112;
};
const band = (farg) => (f) => {
  const m = f.mat(farg, { roughness: 0.6 });
  const b = f.mesh(new THREE.TorusGeometry(32.5, 4.4, 8, 40), m, f.kropp);
  b.rotation.x = PI / 2; b.scale.y = 0.74; b.position.y = 112;
  for (const s of [-1, 1]) f.ror(f.kropp, m, [[s * 2, 112, 26], [s * 6, 86, 31], [s * 8, 48, 38]], 3, 14, 6);
};
const handljus = (f) => {
  const g = new THREE.Group();
  const c = f.mesh(new THREE.CylinderGeometry(3.2, 3.2, 34, 12), f.mat('#fbf6e6', { roughness: 0.6, emissive: '#ffb860', emissiveIntensity: 0.25 }), g);
  c.position.y = 12;
  const p = f.mesh(new THREE.CylinderGeometry(9, 5, 2.4, 18), f.mat('#d6a63c', { metalness: 0.8, roughness: 0.3 }), g);
  p.position.y = -1;
  laga(f, g, [0, 29, 0], 1.15);
  f.kropp.add(g);
  f.ljus = g;
};
const strut = (f) => {
  const t = f.duk(256, 256, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2b13c'; for (const [x, y, r] of [[40, 190, 17], [110, 150, 15], [176, 200, 17], [230, 140, 14], [70, 90, 12], [150, 70, 11]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI - PI / 2; const q = i % 2 ? r * 0.42 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1);
  const k = f.mesh(new THREE.ConeGeometry(RX * 0.86, 104, 36, 1, true), f.mat('#ffffff', { map: t, roughness: 0.7, side: THREE.DoubleSide }), f.hc);
  k.position.y = RY * 0.62 + 50; k.rotation.x = -0.06;
  const g = f.mat('#e2b13c', { metalness: 0.7, roughness: 0.3 });
  const r = f.mesh(new THREE.TorusGeometry(RX * 0.86, 2.4, 8, 40), g, f.hc);
  r.rotation.x = PI / 2; r.position.y = RY * 0.62 - 1;
  f.klot(f.hc, g, [0, RY * 0.62 + 104, -3], [5, 5, 5]);
};
const stjarna = (f) => {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI + PI / 2; const r = i % 2 ? 8.5 : 20; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const m = f.mesh(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 2 }), f.mat('#e8b93f', { metalness: 0.75, roughness: 0.26, envMapIntensity: 1.3 }), g);
  m.position.set(0, 62, -1.5);
  const p = f.mesh(new THREE.CylinderGeometry(1.9, 1.9, 88, 10), f.mat('#f4efe2'), g);
  p.position.y = 6;
  f.kropp.add(g);
  f.ljus = g;
};
const studentmossa = (f) => {
  const vit = f.mat('#fdfdfa', { roughness: 0.75 });
  const svart = f.mat('#14151a', { roughness: 0.3 });
  const g = new THREE.Group();
  f.hc.add(g);
  const b = f.mesh(new THREE.CylinderGeometry(RX * 1.0, RX * 0.99, 13, 44, 1, true), f.mat('#16171c', { roughness: 0.9, side: THREE.DoubleSide }), g);
  b.position.y = 0;
  const k = f.svarv(g, vit, [[RX * 1.0, 6], [RX * 1.14, 13], [RX * 1.17, 18], [RX * 1.06, 23], [RX * 0.6, 26], [0, 26.5]]);
  k.scale.set(1, 1, 1.02);
  const sk = f.mesh(new THREE.SphereGeometry(1, 30, 12, 0.14 * PI, 0.72 * PI, 1.25, 0.42), svart, g);
  sk.scale.set(RX * 1.17, 26, RX * 1.5); sk.position.set(0, -14, 0);
  const guld = f.mat('#e3b23c', { metalness: 0.85, roughness: 0.28 });
  const kn = f.klot(g, guld, [0, 1.6, RX * 1.01], [3.6, 3.6, 2]);
  void kn;
  f.klot(g, f.mat('#1f5fae'), [0, 5.6, RX * 1.01], [3.4, 2.6, 1.8]);
  const sn = f.mesh(new THREE.TorusGeometry(RX * 1.015, 1.3, 6, 50), guld, g);
  sn.rotation.x = PI / 2; sn.position.y = -4;
  g.position.y = RY * 0.52;
  g.rotation.x = -0.14;
};
// blommorna runt halsen i blågula band
const blommor = (f) => {
  const F = ['#e8413c', '#f6f2e4', '#f2b81f', '#ef7da4', '#f6f2e4', '#8a5fc0'];
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * PI; const m = f.mat(F[i % 6], { roughness: 0.8 }); const p = [Math.cos(a) * 29, 150 - 17 * Math.max(0, Math.sin(a)), Math.sin(a) * 25 + 3]; for (let j = 0; j < 5; j++) { const b = (j / 5) * 2 * PI; f.klot(f.kropp, m, [p[0] + Math.cos(b) * 3.8, p[1] + Math.sin(b) * 3.8, p[2] + 1], [3.6, 3.6, 2.6]); } f.klot(f.kropp, f.mat('#c98a1e'), [p[0], p[1], p[2] + 3.4], [2, 2, 1.4]); }
  for (const s of [-1, 1]) { f.ror(f.kropp, f.mat('#1f5fae'), [[s * 9, 136, 29], [s * 12, 112, 32], [s * 10, 90, 33]], 2.6, 14, 6); f.ror(f.kropp, f.mat('#f2c81f'), [[s * 14, 138, 28], [s * 18, 116, 31], [s * 17, 98, 32]], 2.6, 14, 6); }
};
const flagga = (f) => {
  const g = new THREE.Group();
  const p = f.mesh(new THREE.CylinderGeometry(1.2, 1.2, 62, 8), f.mat('#f4efe2'), g);
  p.position.y = 24;
  const t = f.duk(160, 100, (c, w, h) => { c.fillStyle = '#1f5fae'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6ca1e'; c.fillRect(50, 0, 20, h); c.fillRect(0, 40, w, 20); });
  const geo = new THREE.PlaneGeometry(40, 25, 14, 4);
  const x = f.mesh(geo, f.mat('#ffffff', { map: t, roughness: 0.8, side: THREE.DoubleSide }), g);
  x.position.set(21, 42, 0);
  f.fladder = { geo, bas: geo.attributes.position.array.slice() };
  f.kropp.add(g);
  f.ljus = g;
};
const mossa = (farg, farg2) => (f) => {
  const m = f.mat(farg, { roughness: 0.95 });
  const k = f.mesh(new THREE.SphereGeometry(1, 40, 20, 0, 2 * PI, 0, 1.34), m, f.hc);
  k.scale.set(RX * 1.1, RY * 1.12, RX * 1.12); k.position.y = 4; k.rotation.x = -0.14;
  const b = f.mesh(new THREE.TorusGeometry(RX * 1.06, 7, 10, 44), f.mat(farg2, { roughness: 1 }), f.hc);
  b.rotation.x = PI / 2 - 0.14; b.position.set(0, 18, 1); b.scale.z = 1.3;
  f.klot(f.hc, f.mat(farg2, { roughness: 1 }), [0, RY * 1.2, -8], [11, 11, 11]);
};
const halsduk = (farg, farg2) => (f) => {
  const m = f.mat(farg, { roughness: 1 });
  const b = f.mesh(new THREE.TorusGeometry(21, 9, 12, 40), m, f.kropp);
  b.rotation.x = PI / 2; b.scale.set(1, 0.9, 1.2); b.position.y = 163;
  for (let i = 0; i < 6; i++) f.klot(f.kropp, i % 2 ? f.mat(farg2, { roughness: 1 }) : m, [11 + i * 0.6, 150 - i * 9, 25 + Math.min(4, i * 2)], [8.5, 6, 4]);
};
const tomtebloss = (f) => {
  const g = new THREE.Group();
  const p = f.mesh(new THREE.CylinderGeometry(0.9, 0.9, 52, 8), f.mat('#8d8f92', { metalness: 0.6 }), g);
  p.position.y = 24;
  const s = new THREE.Sprite(f.sken);
  s.scale.set(110, 110, 1); s.position.y = 50;
  g.add(s);
  const kn = new THREE.Sprite(f.karna);
  kn.scale.set(26, 26, 1); kn.position.set(0, 50, 2);
  g.add(kn);
  const geo = new THREE.BufferGeometry();
  const n = 90;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const pt = new THREE.Points(geo, f.gnista);
  pt.frustumCulled = false; pt.position.y = 50;
  g.add(pt);
  f.kropp.add(g);
  f.ljus = g;
  f.bloss = { geo, n, s, pt };
};

// ---------- besöken ----------

// Var och en: figurerna (F) och vad de gör (gor(l, f, i, M) → { x, vrid: 0 mot rummet och 1 åt höger, z, … }), och len.
// M: { smal, v } – i telefonen på höjden och i ett smalt fönster syns inte dörren. Då kommer de från kanten (v: det
// som syns längst till vänster), stannar i luckan mellan de två till vänster (LUCKA) eller vid kanten, och går vidare.
const LUCKA = 530;
const UTE = 1030;
const kant = (M, n = 0) => M.v - 80 - 40 * n;
const vidKant = (M) => Math.max(372, M.v + 40);
const gangen = (P, l) => {
  // vägen [[tid, x], …] med mjuka stopp: x, farten (−1…1) och hur långt man har gått
  let i = 0;
  while (i < P.length - 2 && l >= P[i + 1][0]) i++;
  const [t0, x0] = P[i];
  const [t1, x1] = P[i + 1] || P[i];
  const u = Math.max(0, Math.min(1, (l - t0) / Math.max(0.01, t1 - t0)));
  const e = P[i][2] === 'jamn' ? u : sm(0, 1, u);
  const x = x0 + (x1 - x0) * e;
  const fart = x1 === x0 ? 0 : Math.sign(x1 - x0) * (P[i][2] === 'jamn' ? 1 : Math.min(1, 6 * u * (1 - u) * 0.9));
  return { x, fart };
};
const HY = ['#f1c9a8', '#e9b994', '#f6d6ba', '#c98f68', '#8d5a3c'];
const BESOK = {
  tomten: {
    len: 19,
    F: [{ k: 1.2, hy: '#f0bb98', nasa: '#e08a72', nasR: [7.4, 6.6, 7.4], kind: 0.75, kappa: '#b81f28', tyg: 0.9, bred: 36, mage: 1.22, djup: 0.84, armR: 12, vante: '#2d2320', mudd: '#fbf8f0', bryn: '#f7f3ea', iris: '#4a7aa0', skratt: true, byxa: '#8f1a22', stovel: true, miner: ['skratt'], delar: [skagg, tomteluva, tomtekappa, sack, paket('#2f6a3a', '#e8c04a')] }],
    gor(l, f, i, M) {
      const g = gangen(M.smal ? [[0, kant(M)], [2.5, LUCKA], [13.4, LUCKA + 6], [18.4, UTE]] : [[0, -30], [2.5, 106], [8.4, 106], [10.2, 296], [13.4, 296], [19, 860]], l);
      const knack = bump(l, 2.7, 3.1, 4.2, 4.7);
      const se = bump(l, 10, 10.7, 12.8, 13.5);
      const vinka = bump(l, 5, 5.7, 7.6, 8.3);
      const ho = bump(l, 5.2, 5.6, 7.7, 8.1);
      return { ...g, luta: 0.1 * se, fram: 26 * se + 8 * knack, knack, vinka, mun: ho > 0.5 || (l > 11.2 && l < 13) ? 'skratt' : 'le', skaka: ho, hog: M.smal ? 1 : 0, sned: 0.08 * se + 0.05 * ho, gunga: 9 };
    },
  },
  lucia: {
    len: 32,
    F: [
      { k: 1.27, hy: HY[0], kappa: '#fbfaf5', lang: true, kind: 0.5, miner: ['sjung'], iris: '#4a6f8a', delar: [har('#d8b26a', 1), krona, band('#c31f26')] },
      { k: 1.19, hy: HY[2], kappa: '#fbfaf5', lang: true, kind: 0.5, miner: ['sjung'], iris: '#5a7a4a', bryn: '#7a4a22', delar: [har('#8a5226', 0.9), glitter, handljus] },
      { k: 1.22, hy: HY[4], kappa: '#fbfaf5', lang: true, kind: 0.28, miner: ['sjung'], iris: '#3a2416', bryn: '#1c120c', delar: [har('#1f1510', 0.6), glitter, handljus] },
      { k: 1.17, hy: HY[1], kappa: '#fbfaf5', lang: true, miner: ['sjung'], iris: '#5b4630', bryn: '#4a2c16', delar: [har('#5a3820'), strut, stjarna] },
      { k: 0.9, hy: HY[0], kappa: '#8a4a20', lang: true, miner: ['sjung'], kind: 0.6, vante: '#8a4a20', iris: '#4a6f8a', delar: [har('#c99a52'), (f) => { const gl = f.mat('#fffaf0', { roughness: 0.5 }); for (const y of [134, 108, 82]) f.klot(f.kropp, gl, [0, y, 25 + (134 - y) * 0.16], [5, 5, 3]); const b = f.mesh(new THREE.TorusGeometry(46, 1.9, 6, 60), gl, f.kropp); b.rotation.x = PI / 2; b.scale.y = 0.72; b.position.y = 8; }, handljus] },
      { k: 0.88, hy: HY[2], kappa: '#b81f28', lang: true, miner: ['sjung'], kind: 0.6, iris: '#5a7a4a', vante: '#fbf8f0', mudd: '#fbf8f0', delar: [har('#e0bd78', 0.3), tomteluva, handljus] },
    ],
    gor(l, f, i, M) {
      // ett långsamt tåg: alla i samma takt, en halv steglängd isär
      const fart = 50;
      const x = (M.smal ? M.v - 120 : -40) - i * 116 + 14 * (i > 3) * (i - 3) + fart * l;
      const ton = (l + 0.13 * i) % 3;
      return { x, fart: 0.5, skrid: true, vrid: 0.62 - 0.34 * (M.smal ? bump(x, 430, 500, 600, 700) : bump(x, 200, 270, 330, 420)), ljus: true, mun: ton < 2.2 && (ton % 0.75) > 0.14 ? 'sjung' : 'le', gunga: 3.4, langsam: true };
    },
  },
  pask: {
    len: 18.6,
    F: [
      { k: 0.86, hy: HY[2], rund: true, fraknar: true, kappa: '#3f7a48', arm: '#e9e2d0', lang: true, miner: ['skratt'], iris: '#4a7a9a', bryn: '#2a1a12', delar: [har('#d8a24a', 0, { flator: '#d5322b', lugg: true }), huckle('#c4262e', '#fff6e2'), sjal('#e3b13a', '#c98a1e'), forklade('#f6f1e2', '#c4262e'), kaffepanna, brev] },
      { k: 0.78, hy: HY[1], rund: true, fraknar: true, kappa: '#7a3f86', arm: '#d9e4ea', lang: true, miner: ['skratt'], iris: '#4b3826', bryn: '#2a1a12', delar: [har('#5a331a', 0, { flator: '#2f74b8', lugg: true }), huckle('#2f66b0', '#f7e28a'), sjal('#cf4d3a', '#8e241c'), forklade('#fbf3d6', '#2f66b0'), kvast] },
    ],
    gor(l, f, i, M) {
      // (kransen på dörren hänger mitt för ansiktet på ett barn: de knackar där och går sedan till fönstret, den ena
      // bredvid växten och den andra i luckan mellan två av gänget)
      if (i === 0) {
        const g = gangen(M.smal ? [[0, kant(M)], [2.2, LUCKA + 4], [13.4, LUCKA + 4], [17.6, UTE]] : [[0, -20], [2.2, 136], [4.6, 136], [6.2, 302], [13.4, 302], [18.4, 870]], l);
        const upp = bump(l, 6.9, 7.6, 12, 12.7);
        return { ...g, knack: bump(l, 2.4, 2.8, 3.9, 4.3), brev: upp, panna: true, fram: 24 * bump(l, 6, 6.6, 12.6, 13.4), luta: 0.06 * upp, mun: l > 8 && l < 13 ? 'skratt' : 'le', sned: -0.1 * upp, gunga: l > 13.4 ? 10 : 6, hopp: bump(l, 12.3, 12.5, 13.1, 13.4) };
      }
      const g = gangen(M.smal ? [[0.7, kant(M, 1)], [3, vidKant(M)], [13.8, vidKant(M)], [18.5, UTE]] : [[0.7, -60], [3, 66], [4.9, 66], [8.2, 506], [13, 506], [16.6, 880]], l);
      const vi = bump(l, 8.8, 9.4, 11.6, 12.3);
      return { ...g, kvast: true, vinka: vi, fram: 20 * bump(l, 8, 8.6, 12.2, 13), luta: 0.04 * vi, mun: l > 8.4 ? 'skratt' : 'le', sned: 0.12 * bump(l, 8.4, 9, 11.8, 12.6), gunga: l > 13 ? 11 : 6, hopp: bump(l, 9.8, 10, 11.2, 11.6) };
    },
  },
  studenter: {
    len: 17,
    F: [
      { k: 1.1, hy: HY[0], kappa: '#fbfaf5', lang: true, kind: 0.5, miner: ['skratt'], iris: '#4a7a9a', delar: [har('#d9b56c', 1), studentmossa, blommor, flagga] },
      { k: 1.18, hy: HY[3], kappa: '#1f2a44', arm: '#1f2a44', mudd: '#fdfdfa', byxa: '#1f2a44', kind: 0.2, miner: ['skratt'], iris: '#2c1c12', bryn: '#1c120c', delar: [har('#1f1510'), studentmossa, blommor, (f) => { f.klot(f.kropp, f.mat('#fdfdfa'), [0, 134, 17], [11, 26, 10]); f.klot(f.kropp, f.mat('#c31f26'), [0, 128, 26], [3.6, 20, 2.4]); }] },
      { k: 1.08, hy: HY[1], kappa: '#fbfaf5', lang: true, kind: 0.45, miner: ['skratt'], iris: '#5a7a4a', bryn: '#6a3417', delar: [har('#a04a1e', 0.8), studentmossa, blommor, flagga] },
    ],
    gor(l, f, i, M) {
      const P = M.smal ? [[[0, kant(M)], [2.2, LUCKA + 6], [11, LUCKA + 6], [15, UTE]], [[0.8, kant(M, 1)], [3.4, vidKant(M)], [7.4, vidKant(M)], [9.2, 690], [11.4, 690], [14.4, UTE]], [[1.5, kant(M, 2)], [7.2, kant(M)], [9.4, vidKant(M)], [11.9, vidKant(M)], [16.8, UTE]]][i] : [[[0, -20], [2.2, 140], [6.6, 140], [8.2, 318], [11, 318], [14.8, 870]], [[0.8, -60], [3.4, 84], [7.4, 84], [9, 226], [11.4, 226], [15.8, 880]], [[1.5, -90], [6.8, -60], [9.4, 116], [11.9, 116], [16.8, 880]]][i];
      const g = gangen(P, l);
      const jub = [bump(l, 4, 4.6, 6, 6.6), bump(l, 4.7, 5.3, 6.8, 7.4), bump(l, 9.4, 9.9, 11.3, 11.9)][i];
      return { ...g, knack: i === 0 ? bump(l, 2.4, 2.7, 3.5, 3.8) : 0, jubel: jub, vifta: i !== 1, mun: 'skratt', fram: 20 * jub, gunga: 11, hopp: jub * 0.9, sned: 0.08 * Math.sin(l * 3 + i) * jub };
    },
  },
  grannarna: {
    len: 19.8,
    F: [
      { k: 1.28, hy: HY[2], kappa: '#8c2f3a', vante: '#f0e9da', mudd: '#f0e9da', byxa: '#2a2c34', kind: 0.7, miner: ['skratt'], iris: '#4a7a9a', delar: [har('#c9a35c', 0.7), mossa('#f0e9da', '#8c2f3a'), halsduk('#f0e9da', '#8c2f3a'), tomtebloss] },
      { k: 1.32, hy: HY[1], kappa: '#2c3f58', vante: '#1d2027', byxa: '#1d2027', kind: 0.6, miner: ['skratt'], iris: '#4b3826', bryn: '#3a2416', delar: [har('#4a2c16'), mossa('#2c5a4a', '#e9e2d0'), halsduk('#c98a2e', '#2c5a4a'), tomtebloss] },
    ],
    gor(l, f, i, M) {
      // (den ena i dörren och den andra i fönstret, med tomteblosset på den sida där det syns)
      const P = M.smal ? [[[0.5, kant(M, 1)], [2.6, LUCKA + 8], [12.2, LUCKA + 8], [18.4, UTE]], [[0, kant(M)], [3.4, 694], [12.8, 694], [17, UTE]]][i] : [[[0.5, -50], [2.6, 112], [12.2, 112], [19.6, 890]], [[0, -40], [3.8, 342], [12.8, 342], [18, 890]]][i];
      const g = gangen(P, l);
      const v = bump(l, 4.6 + 0.8 * i, 5.4 + 0.8 * i, 10.8 + 0.7 * i, 11.6 + 0.7 * i);
      return { ...g, knack: i === 0 ? bump(l, 2.6, 3, 3.9, 4.2) : 0, bloss: true, hog: M.smal ? 1 : 0, blossHand: i || M.smal ? 0 : 1, blossVift: v, mun: v > 0.4 ? 'skratt' : 'le', fram: 10 * v, gunga: 7, sned: 0.07 * (i ? 1 : -1) * v };
    },
  },
};

export function besok(el, { pr, takt = () => 30, pa = () => true, ljus }) {
  let nu = null;

  function bygg(namn) {
    const B = BESOK[namn];
    const canvas = document.createElement('canvas');
    canvas.className = 'rum-besok';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:absolute; left:${RUTA.x}px; top:${RUTA.y}px; width:${RUTA.w}px; height:${RUTA.h}px; pointer-events:none`;
    const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    r.setPixelRatio(pr ? pr() : 1);
    r.setSize(RUTA.w, RUTA.h, false);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const scen = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    const env = pm.fromScene(new RoomEnvironment(), 0.03);
    scen.environment = env.texture;
    pm.dispose();
    const cam = new THREE.PerspectiveCamera((2 * Math.atan(500 / 1400) * 180) / PI, 1.6, 600, 2600);
    cam.position.set(0, 100 - 100, 1400);
    cam.setViewOffset(1600, 1000, RUTA.x, RUTA.y + 100, RUTA.w, RUTA.h);
    // ljuset: himlen på dagen, och på kvällen affärens varma ljus inifrån, neonen och gatlyktan bakifrån
    const L = ljus ? ljus() : { dag: 0 };
    const d = Math.max(0, Math.min(1, L.dag));
    scen.environmentIntensity = 0.5 + 0.7 * d;
    scen.add(new THREE.HemisphereLight(new THREE.Color('#8fa4d8').lerp(new THREE.Color('#ffffff'), d), '#5a3c28', 0.35 + 1.15 * d));
    const inne = new THREE.DirectionalLight('#ffd9a4', 1.55 - 0.5 * d);
    inne.position.set(300, 260, 700);
    const neon = new THREE.DirectionalLight('#ff4a3c', 0.95 * (1 - d));
    neon.position.set(500, 420, 260);
    const lykta = new THREE.DirectionalLight('#ffc680', 1.3 * (1 - d) + 0.7 * d);
    lykta.position.set(-500, 420, -420);
    scen.add(inne, neon, lykta);
    const W = verkstad(r, scen);
    // lågorna, skenet och gnistorna
    const lagaT = W.duk(48, 96, (c, w, h) => {
      const form = (k) => { c.beginPath(); c.moveTo(w / 2, h * (1 - 0.94 * k)); c.bezierCurveTo(w * (0.5 + 0.42 * k), h * 0.55, w * (0.5 + 0.4 * k), h * 0.95, w / 2, h * 0.96); c.bezierCurveTo(w * (0.5 - 0.4 * k), h * 0.95, w * (0.5 - 0.42 * k), h * 0.55, w / 2, h * (1 - 0.94 * k)); c.fill(); };
      c.fillStyle = 'rgba(255,154,42,.9)'; form(1); c.fillStyle = '#ffd76a'; form(0.76); c.fillStyle = '#fff7dc'; form(0.5);
    });
    const skenT = W.duk(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${(0.85 * (1 - i / 8) ** 2.6).toFixed(3)})`); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const M = {
      laga: new THREE.SpriteMaterial({ map: lagaT, transparent: true, depthWrite: false, toneMapped: false }),
      sken: new THREE.SpriteMaterial({ map: skenT, color: namn === 'grannarna' ? '#ffe9c0' : '#ffae55', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: namn === 'grannarna' ? 1 : 0.55 }),
      karna: new THREE.SpriteMaterial({ map: skenT, color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false }),
      gnista: new THREE.PointsMaterial({ map: skenT, size: 62, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    };
    W.slang.push(...Object.values(M));
    const figs = B.F.map((F) => {
      const lager = new THREE.Group();
      scen.add(lager);
      const f = W.figur({ ...F, delar: [(x) => Object.assign(x, M), ...(F.delar || [])] });
      return f;
    });
    const ute = el.querySelector('#rum-ute');
    // (framför raketerna på nyårsnatten)
    (el.querySelector('.rum-raketer') || ute).after(canvas);
    // Skenet från lågorna och blossen ovanpå glaset (glod): det starka ljuset går igenom det mörka dörrglaset.
    const lyser = figs.some((f) => f.lagor || f.bloss);
    const sken = lyser ? document.createElement('canvas') : null;
    if (sken) {
      sken.width = Math.round(RUTA.w * GROV);
      sken.height = Math.round(RUTA.h * GROV);
      sken.setAttribute('aria-hidden', 'true');
      sken.style.cssText = canvas.style.cssText;
      const fore = ute.parentElement.querySelector('.rum-inr');
      if (fore) fore.before(sken); else canvas.after(sken);
    }
    // (hur mycket som syns till vänster, i scenens mått)
    const b = canvas.getBoundingClientRect();
    const v = b.width ? RUTA.x - (b.left / b.width) * RUTA.w : 0;
    const syn = { smal: v > 110, v };
    return { namn, B, canvas, sken, M: syn, r, scen, cam, figs, env, W, dag: d };
  }

  // Dörrens glas är mörkare än fönstrets, och över fönstret ligger neonens röda dis: var och en får sitt ljus.
  function rita(S) {
    const bryt = 238 - RUTA.x;
    const r = S.r;
    r.setScissorTest(true);
    for (const [x, w, ljus] of [[0, bryt, 3 - 1.3 * S.dag], [bryt, RUTA.w - bryt, 1.4 - 0.1 * S.dag]]) {
      r.setScissor(x, 0, w, RUTA.h);
      r.toneMappingExposure = ljus;
      r.render(S.scen, S.cam);
    }
  }
  const P0 = V(0, 0, 0);
  const V1 = V(0, 0, 0);
  function glod(S, l) {
    if (!S.sken) return;
    const g = S.sken.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, S.sken.width, S.sken.height);
    g.setTransform(GROV, 0, 0, GROV, 0, 0);
    g.save();
    // (bara genom glasen: dörrens och fönstrets)
    g.beginPath();
    g.rect(50 - RUTA.x, 136 - RUTA.y, 172, 450);
    g.rect(272 - RUTA.x, 132 - RUTA.y, 676, 426);
    g.clip();
    g.globalCompositeOperation = 'lighter';
    const pa = (o, v) => { const p = (v ? P0.copy(v) : P0.set(0, 0, 0)).applyMatrix4(o.matrixWorld).project(S.cam); return [((p.x + 1) / 2) * RUTA.w, ((1 - p.y) / 2) * RUTA.h]; };
    const ring = (x, y, R, farg, a) => {
      const q = g.createRadialGradient(x, y, 0, x, y, R);
      for (let i = 0; i <= 5; i++) q.addColorStop(i / 5, `rgba(${farg},${(a * (1 - i / 5) ** 2.2).toFixed(3)})`);
      g.fillStyle = q;
      g.fillRect(x - R, y - R, 2 * R, 2 * R);
    };
    S.figs.forEach((f, i) => {
      const k = f.g.scale.x;
      for (const [j, [s, , q]] of (f.lagor || []).entries()) {
        const [x, y] = pa(s);
        const u = 0.85 + 0.15 * Math.sin(l * (7 + j) + j * 2.1);
        ring(x, y, 46 * k * q, '255,176,90', 0.55 * u);
        ring(x, y + 1, 11 * k * q, '255,232,176', 1);
      }
      if (f.bloss) {
        const { geo, n, pt } = f.bloss;
        const [x, y] = pa(pt);
        const u = 0.8 + 0.2 * Math.abs(Math.sin(l * 31 + i));
        ring(x, y, 104 * k, '255,216,156', 0.8 * u);
        ring(x, y, 30 * k, '255,250,236', 1);
        ring(x, y, 14 * k, '255,255,255', 1);
        const p = geo.attributes.position;
        const c = geo.attributes.color;
        g.lineCap = 'round';
        for (let j = 0; j < n; j++) {
          const a = Math.min(1, c.getX(j));
          if (a < 0.05) continue;
          V1.fromBufferAttribute(p, j);
          const [x1, y1] = pa(pt, V1);
          const [x0, y0] = pa(pt, V1.multiplyScalar(0.8));
          g.strokeStyle = `rgba(255,${Math.round(246 - 60 * (1 - a))},${Math.round(214 - 120 * (1 - a))},${(0.95 * a).toFixed(2)})`;
          g.lineWidth = 2;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        }
      }
    });
    g.restore();
  }
  // ställer figurerna l sekunder in i besöket
  function stall(S, l) {
    S.figs.forEach((f, i) => {
      const g = S.B.gor(l, f, i, S.M);
      const gar = Math.min(1, Math.abs(g.fart) * 1.4);
      const fas = g.langsam ? l * 3.1 + i * PI * 0.5 : (g.x / 21) + i;
      // (den som går är vänd åt det håll hen går, och vänder sig mot rummet när hen stannar)
      // (gänget sitter snett till höger om dörren)
      const vrid = g.vrid != null ? g.vrid : 0.86 * gar * Math.sign(g.fart || 1) + (1 - gar) * (0.46 - 0.0005 * g.x);
      if (g.skaka) f.kropp.position.y = 1.6 * g.skaka * Math.sin(l * 21); else f.kropp.position.y = 0;
      const hopp = (g.hopp || 0) * 11 * Math.abs(Math.sin(l * 7.4 + i * 1.3));
      f.g.position.set(g.x - 800, MARK + Math.abs(Math.sin(fas)) * (g.gunga || 6) * 0.55 * gar + hopp, (g.fram || 0) - 40 - i * (g.langsam ? 6 : 24));
      f.g.rotation.y = vrid * 1.25;
      f.kropp.rotation.set(g.luta || 0, 0, 0.035 * Math.sin(fas) * gar + 0.018 * Math.sin(l * 1.1 + i));
      f.huvud.rotation.set(0.02 * Math.sin(l * 1.7 + i) + (g.luta || 0) * 0.6, -vrid * 0.35 + (g.knack ? 0.12 * g.knack : 0), (g.sned || 0) - 0.03 * Math.sin(fas) * gar);
      // armarna: pendlar när hen går, eller det hen gör
      const pendel = 20 * Math.sin(fas) * gar;
      const ned = (s) => V(s * 37, AX - 82, 8 + s * pendel);
      const P = [ned(-1), ned(1)];
      const Y = [[-0.1, -1, 0.15], [0.1, -1, 0.15]];
      const X = [0, 0];
      const satt = (k, p, y, a, flat = 0) => { if (a <= 0) return; P[k].lerp(p, a); Y[k] = Y[k].map((v, j) => v + (y[j] - v) * a); X[k] += (flat - X[k]) * a; };
      // knackningen: tre slag mot glaset
      const sl = g.knack ? 9 * Math.max(0, Math.sin(l * 15)) * g.knack : 0;
      if (f.paket) { satt(0, V(-8, AX - 46, 34), [0.9, 0.3, 0.3], 1); f.paket.position.set(-14, AX - 34, 44); f.paket.rotation.set(0.1, 0.2, 0.06); }
      if (f.ljus && g.ljus) {
        const p = V(6, AX - 34, 42);
        satt(1, p.clone().add(V(8, 0, 0)), [-0.5, 0.85, 0.2], 1); satt(0, p.clone().add(V(-9, -4, 0)), [0.5, 0.85, 0.2], 1);
        f.ljus.position.copy(p).add(V(-1, 8, 8));
      } else if (g.ljus) { satt(0, V(-6, AX - 36, 34), [0.5, 0.85, 0.2], 1); satt(1, V(6, AX - 36, 35), [-0.5, 0.85, 0.2], 1); }
      if (f.panna) { satt(1, V(33, AX - 60, 26), [0.1, -1, 0.1], 1); }
      if (f.kvast) { satt(1, V(36, AX - 44, 22), [0.1, 0.9, 0.3], 1); f.kvast.position.set(39, AX - 34, 30); f.kvast.rotation.set(0.05, 0, -0.1 + 0.03 * Math.sin(fas) * gar); }
      if (g.knack) satt(0, V(-14, AX + 12, 50 + sl), [0.15, 1, 0.25], Math.min(1, g.knack * 1.2), 0.3);
      if (f.brev) {
        const a = g.brev || 0;
        satt(0, V(-30, AX - 30, 50), [0.1, 1, 0.1], a);
        f.brev.visible = a > 0.05;
        f.brev.position.set(-27, AX - 34 + 26 * a, 60); f.brev.rotation.z = 0.06 * Math.sin(l * 4);
        f.brev.scale.setScalar(Math.max(0.01, sm(0, 0.6, a)));
      }
      if (g.vinka) satt(f.paket ? 1 : 0, V((f.paket ? 1 : -1) * (60 + 8 * Math.sin(l * 9)), AX + 48 + 16 * (g.hog || 0), 22), [(f.paket ? 1 : -1) * (0.1 + 0.35 * Math.sin(l * 9)), 1, 0], g.vinka);
      if (g.jubel) {
        satt(0, V(-57, AX + 58 + 6 * Math.sin(l * 8), 14), [-0.25, 1, 0], g.jubel);
        satt(1, V(57, AX + 58 + 6 * Math.sin(l * 8 + 1), 14), [0.25, 1, 0], g.vifta ? Math.max(0.75, g.jubel) : g.jubel);
      }
      if (g.vifta) satt(1, V(54, AX + 30, 26), [0.2, 1, 0.1], 0.75 * (1 - (g.jubel || 0)));
      if (g.bloss) {
        const v = g.blossVift || 0;
        const k = g.blossHand;
        const s = k ? 1 : -1;
        satt(k, V(s * (40 + 8 * Math.sin(l * 4.2) * v), AX - 10 + (20 + 34 * (g.hog || 0)) * v, 44), [s * (0.1 + 0.22 * Math.sin(l * 4.2) * v), 1, 0.1], 1);
      }
      f.strack(0, P[0], Y[0], X[0]);
      f.strack(1, P[1], Y[1], X[1]);
      if (f.panna) { f.panna.position.copy(f.arm[1].hand.position).add(V(0, -42, 2)); f.panna.rotation.z = 0.1 * Math.sin(fas) * gar; }
      if (f.ljus && !g.ljus) { const k = g.blossHand ?? 1; f.ljus.position.copy(f.arm[k].hand.position).add(V(...Y[k]).normalize().multiplyScalar(8)); f.ljus.quaternion.copy(f.arm[k].hand.quaternion); }
      // blinkningen och munnen
      const b = (l + i * 1.7) % 3.4;
      const oppen = g.mun === 'sjung' || g.mun === 'skratt';
      f.min(g.skaka > 0.5 || (b <= 0.13 && !oppen) ? 0 : 1, g.mun || 'le');
      for (const [j, [s, sk, k]] of (f.lagor || []).entries()) {
        const u = 0.5 + 0.5 * Math.sin(l * (8 + j) + j * 2.1) * Math.sin(l * 5.3 + j);
        s.scale.set((6.6 + u) * k, (13.5 + 3.4 * u) * k, 1);
        sk.scale.setScalar((52 + 9 * u) * k);
      }
      if (f.fladder) {
        const { geo, bas } = f.fladder;
        const p = geo.attributes.position;
        for (let j = 0; j < p.count; j++) { const u = (bas[j * 3] + 20) / 40; p.setZ(j, 5.4 * u * Math.sin(u * 5 - l * 11)); p.setY(j, bas[j * 3 + 1] + 1.6 * u * Math.sin(u * 4 - l * 9)); }
        p.needsUpdate = true;
        geo.computeVertexNormals();
      }
      if (f.bloss) {
        const { geo, n, s } = f.bloss;
        const [p, c] = [geo.attributes.position, geo.attributes.color];
        for (let j = 0; j < n; j++) {
          const liv = 0.3 + 0.3 * hash(j + 0.3);
          const q = l / liv + hash(i * 50 + j); const nr = Math.floor(q); const u = q - nr;
          const a = hash(nr * 3.1 + j) * 2 * PI; const e = hash(nr * 1.7 + j * 2.3) * 2 - 1;
          const R = (12 + 34 * hash(nr + j * 5.1)) * (1 - (1 - u) ** 2);
          p.setXYZ(j, Math.cos(a) * Math.sqrt(1 - e * e) * R, e * R - 16 * u * u, Math.sin(a) * Math.sqrt(1 - e * e) * R * 0.6);
          const k = 1.5 * (1 - u) ** 1.1;
          c.setXYZ(j, k, k * (0.92 - 0.3 * u), k * (0.72 - 0.5 * u));
        }
        p.needsUpdate = true; c.needsUpdate = true;
        s.scale.setScalar(130 + 34 * Math.abs(Math.sin(l * 31 + i)));
      }
    });
  }
  function slapp(S) {
    S.canvas.remove();
    if (S.sken) S.sken.remove();
    for (const x of S.W.slang) x.dispose();
    S.env.dispose();
    S.scen.clear();
    S.r.dispose();
    S.r.forceContextLoss();
  }
  async function ordna(namn) {
    const S = bygg(namn);
    S.canvas.style.visibility = 'hidden';
    if (S.sken) S.sken.style.visibility = 'hidden';
    stall(S, 0);
    try { await S.r.compileAsync(S.scen, S.cam); } catch (err) { /* när det ritas */ }
    return S;
  }

  async function forbered(namn) {
    if (nu || !BESOK[namn]) return false;
    nu = { vantar: true };
    try { nu = await ordna(namn); } catch (err) { nu = null; throw err; }
    return true;
  }

  // Besöket från början till slut. (Duken töms och släpps när det är klart.)
  async function kom(namn) {
    if ((!nu || nu.namn !== namn) && !(await forbered(namn))) return false;
    const S = nu;
    S.canvas.style.visibility = '';
    if (S.sken) S.sken.style.visibility = '';
    let t0 = null;
    let forra = 0;
    let sist = 0;
    await new Promise((klar) => {
      const bild = (ms) => {
        if (nu !== S) return klar();
        // (tiden står still medan sidan är dold)
        if (t0 == null) t0 = ms;
        if (forra && ms - forra > 400) t0 += ms - forra - 33;
        forra = ms;
        const l = (ms - t0) / 1000;
        if (l >= S.B.len) return klar();
        // (i gängets takt, och inte när ingen ser det)
        if (ms - sist > 1000 / takt() - 4 && pa()) {
          sist = ms;
          stall(S, l);
          rita(S);
          glod(S, l);
        }
        requestAnimationFrame(bild);
      };
      requestAnimationFrame(bild);
    });
    if (nu === S) nu = null;
    slapp(S);
    return true;
  }
  // en stilla bild, för ?rum-t
  async function bild(namn, s) {
    if (!BESOK[namn]) return;
    if (!nu || nu.namn !== namn) nu = await ordna(namn);
    nu.canvas.style.visibility = '';
    if (nu.sken) nu.sken.style.visibility = '';
    stall(nu, s);
    rita(nu);
    glod(nu, s);
  }
  function slut() { const S = nu; nu = null; if (S && S.r && S.canvas.isConnected) slapp(S); }

  // hur långt in i besöket de knackar på, så att gänget vänder sig då
  // smal: besöket står i fönstret bakom gänget och inte i dörren
  return { smal: () => Boolean(nu && nu.M && nu.M.smal), forbered, kom, bild, slut, har: (n) => Boolean(BESOK[n]), knack: (n) => (n === 'lucia' ? (nu && nu.M && nu.M.smal ? 2.4 : 1.2) : 2.7) };
}
