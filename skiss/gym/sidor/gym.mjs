import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { figurer } from './rum-3d.js';
const Q = new URLSearchParams(location.search);
const VAL = Q.get('v') || 'a';
const TEL = innerHeight > innerWidth;
const DEG = Math.PI / 180;
await figurer(document.getElementById('fig'), { calm: true, vader: null });
const R3 = window.__r3;
const { mat, mesh, rod, place, ik, orient, hand, ring, canvasTex, tex, CHARS, FIGS, PLATSER, OVERALLER } = R3;
await Promise.all(['700 40px Caveat', '40px Anton', '40px "Alfa Slab One"', '700 40px Fraunces', '40px Skrivmaskin', '40px VT323', '40px "Reenie Beanie"'].map((f) => document.fonts.load(f).catch(() => {})));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const duk = document.getElementById('gym');
const r = new THREE.WebGLRenderer({ canvas: duk, antialias: true });
r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight, false);
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.16;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const scen = new THREE.Scene(); scen.background = new THREE.Color('#0b0c0a');
{ const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'); const p = new THREE.PMREMGenerator(r); scen.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; }

// ---------- rummet ----------
const TAK = TEL ? 800 : 560; const BAK = -330; const SB = TEL ? 520 : 760;
let fro = 11; const R = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, envMapIntensity: 0.35, ...o });
const box = (w, h, d, m, x, y, z, p = scen, rund = 0) => { const b = mesh(rund ? new RoundedBoxGeometry(w, h, d, 3, rund) : new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
const ror = (a, b, rad, m, p = scen, n = 16) => { const c = mesh(new THREE.CylinderGeometry(rad, rad, a.distanceTo(b), n), m, p); place(c, a, b); return c; };
const plan = (w, h, map, x, y, z, p = scen, o = {}) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.9, envMapIntensity: 0.2, ...o })); q.position.set(x, y, z); q.receiveShadow = true; p.add(q); return q; };
const flackar = (g, w, h, n, f, a0, a1, r0, r1) => { for (let i = 0; i < n; i++) { const x = R() * w; const y = R() * h; const rr = r0 + R() * (r1 - r0); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, f(a0 + R() * (a1 - a0))); gr.addColorStop(1, f(0)); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } };

// Väggen: oljefärg i två toner, som i varje skolkällare: grönt nertill, smutsgult upptill, med en svart rand mellan
const RAND = 178;
function vagg(bredd, text) {
  const s = 1.6; const W = Math.round(bredd * s); const H = Math.round(TAK * s);
  return canvasTex(W, H, (g) => {
    const yR = H - RAND * s;
    g.fillStyle = '#b9ad84'; g.fillRect(0, 0, W, yR);
    g.fillStyle = '#4d6350'; g.fillRect(0, yR, W, H - yR);
    // putsens ojämnheter
    g.fillStyle = 'rgba(90,82,40,.16)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5200; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,250,220,.035)' : 'rgba(30,26,10,.045)'; g.fillRect(R() * W, R() * H, 2 + R() * 14, 1 + R() * 3); }
    flackar(g, W, yR, 26, (a) => `rgba(92,74,34,${a})`, 0.06, 0.2, 60, 260);
    flackar(g, W, H, 12, (a) => `rgba(20,24,14,${a})`, 0.08, 0.22, 90, 280);
    if (text) text(g, s, W, H);
    g.fillStyle = '#1c1f1a'; g.fillRect(0, yR - 5, W, 9);
    // fukten: ränder ner från taket med kalkkant
    for (let i = 0; i < 15; i++) { const x = R() * W; const l = 90 + R() * 420; const b = 14 + R() * 50; const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(60,46,16,.5)'); gr.addColorStop(1, 'rgba(60,46,16,0)'); g.fillStyle = gr; g.fillRect(x, 0, b, l); }
    // färgen har släppt: betong med ljus kant
    for (let i = 0; i < 16; i++) {
      const x = R() * W; const y = R() < 0.7 ? H - 20 - R() * 120 * s : R() * H; const n = 9; const rr = 10 + R() * 34; g.beginPath();
      for (let j = 0; j <= n; j++) { const a = (j / n) * 2 * Math.PI; const q = rr * (0.55 + 0.5 * R()); g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); }
      g.closePath(); g.fillStyle = '#8d897c'; g.fill(); g.strokeStyle = 'rgba(232,226,200,.55)'; g.lineWidth = 2.5; g.stroke();
    }
    const gr = g.createLinearGradient(0, H - 60, 0, H); gr.addColorStop(0, 'rgba(10,12,8,0)'); gr.addColorStop(1, 'rgba(10,12,8,.6)'); g.fillStyle = gr; g.fillRect(0, H - 60, W, 60);
  });
}
// klubbens namn, målat på väggen med schablon och slitet
const NAMN = TEL ? { x: 0, y: 470, w: 640, fs: 0 } : { x: VAL === 'c' ? 170 : 130, y: 430, fs: 70 };
const bakTex = vagg(2 * SB, (g, s, W) => {
  if (!NAMN.fs) return;
  const x = (NAMN.x + SB) * s; const y = (TAK - NAMN.y) * s;
  g.save(); g.textAlign = 'center'; g.fillStyle = 'rgba(38,52,40,.86)'; g.font = `${NAMN.fs * s}px "Alfa Slab One"`; g.letterSpacing = `${6 * s}px`; g.fillText('AK TRETTON', x, y);
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(185,173,132,.5)'; g.fillRect(x - 290 * s + R() * 580 * s, y - 80 * s + R() * 90 * s, 2 + R() * 10, 1 + R() * 3); } g.restore();
});
plan(2 * SB, TAK, bakTex, 0, TAK / 2, BAK, scen, { roughness: 0.55 });
for (const s of [-1, 1]) { const p = plan(1500, TAK, vagg(1500), s * SB, TAK / 2, BAK + 750, scen, { roughness: 0.55 }); p.rotation.y = -s * Math.PI / 2; }
// golvet: slitet betonggolv
const golvT = canvasTex(1536, 1536, (g, W, H) => { g.fillStyle = '#6d6a5e'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,250,230,.05)' : 'rgba(20,18,10,.07)'; g.fillRect(R() * W, R() * H, 1 + R() * 5, 1 + R() * 4); } flackar(g, W, H, 40, (a) => `rgba(24,22,14,${a})`, 0.08, 0.26, 40, 240); g.strokeStyle = 'rgba(20,18,12,.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { let x = R() * W; let y = R() * H; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { x += (R() - 0.5) * 90; y += R() * 40; g.lineTo(x, y); } g.stroke(); } });
const golv = plan(2 * SB, 1500, golvT, 0, 0, BAK + 750, scen, { roughness: 0.6 }); golv.rotation.x = -Math.PI / 2;
const tak = plan(2 * SB, 1500, canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#8f8a74'; g.fillRect(0, 0, W, H); flackar(g, W, H, 18, (a) => `rgba(50,40,18,${a})`, 0.1, 0.35, 30, 130); }), 0, TAK, BAK + 750, scen, { emissive: '#4a4634' }); tak.rotation.x = Math.PI / 2;
// rören i taket, ett lindat, och muffar
const rorM = M('#8a8672', { roughness: 0.5, metalness: 0.2 }); const rost = M('#6b4a30', { roughness: 0.9 }); const lind = M('#c9c2a6', { roughness: 1 });
for (const [y, z, rad, m] of [[TAK - 34, BAK + 46, 15, lind], [TAK - 24, BAK + 92, 8, rorM], [TAK - 22, BAK + 116, 6, rost]]) { ror(V(-SB, y, z), V(SB, y, z), rad, m); for (let x = -SB + 90; x < SB; x += 230) ror(V(x, y, z), V(x + 13, y, z), rad + 3, m === lind ? rorM : m); }
const stup = TEL ? -SB + 40 : SB - 50; ror(V(stup, 0, BAK + 30), V(stup, TAK, BAK + 30), 13, rorM); ror(V(stup, 240, BAK + 30), V(stup, 256, BAK + 30), 17, rorM);
// hinken under det som droppar
{ const h = new THREE.Group(); h.position.set(TEL ? -226 : 590, 0, TEL ? -210 : -150); scen.add(h); const zi = M('#8f9698', { metalness: 0.75, roughness: 0.4, side: THREE.DoubleSide }); mesh(new THREE.CylinderGeometry(30, 22, 52, 32, 1, true), zi, h).position.y = 26; mesh(new THREE.CircleGeometry(28, 32), M('#2b3a3a', { roughness: 0.05 }), h).rotation.x = -Math.PI / 2; h.children[1].position.y = 38; ring([0, 52, 0], [0, 1, 0], 30, 1.6, zi, h); }

// lysrören: två armaturer, det ena lite trött
const LX = TEL ? [0] : [-250, 270];
for (const [i, x] of LX.entries()) {
  const g = new THREE.Group(); g.position.set(x, TAK - 62, 40); scen.add(g);
  box(230, 10, 34, M('#d5d2c0'), 0, 8, 0, g);
  for (const z of [-9, 9]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 214, 14), new THREE.MeshBasicMaterial({ color: i && z > 0 ? '#c9b48a' : '#f4ffe9' })); t.rotation.z = Math.PI / 2; t.position.set(0, -1, z); g.add(t); }
  for (const q of [-80, 80]) ror(V(x + q, TAK - 50, 40), V(x + q, TAK, 40), 1.4, M('#333'));
  const L = new THREE.SpotLight('#eef6da', 5.2, 0, 72 * DEG, 0.8, 0); L.position.set(x, TAK - 66, 210); L.target.position.set(x * 0.7, 0, -40); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.6; L.shadow.radius = 7; L.shadow.camera.near = 40; L.shadow.camera.far = 1500; scen.add(L, L.target);
  if (LX.length < 2) L.intensity = 6.4; else L.intensity = 2.9;
}
scen.add(new THREE.HemisphereLight('#e6e6c2', '#77705a', 0.8));
const fram = new THREE.DirectionalLight('#ffeccb', 0.9); fram.position.set(-240, 420, 900); scen.add(fram);
const kant = new THREE.DirectionalLight('#b7d6ff', 0.8); kant.position.set(500, 480, -300); scen.add(kant);

// källarfönstret uppe vid taket: gatan i ögonhöjd, med ben som går förbi
if (!TEL || true) {
  const w = 190; const h = 74; const x = TEL ? 150 : -20; const y = TAK - 112;
  if (!TEL || VAL) {
    const g = new THREE.Group(); g.position.set(TEL ? 182 : 568, TEL ? 640 : 456, BAK); if (TEL) g.scale.setScalar(0.72); scen.add(g);
    plan(w, h, canvasTex(760, 296, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a2436'); gr.addColorStop(1, '#4d4636'); c.fillStyle = gr; c.fillRect(0, 0, W, H); const l = c.createRadialGradient(560, 40, 0, 560, 40, 330); l.addColorStop(0, 'rgba(255,196,110,.95)'); l.addColorStop(1, 'rgba(255,196,110,0)'); c.fillStyle = l; c.fillRect(0, 0, W, H); c.fillStyle = '#c9cdd2'; c.fillRect(0, H - 34, W, 34); c.fillStyle = '#0a0b0e'; for (const [bx, k] of [[180, 1], [262, -1]]) { c.save(); c.translate(bx, 0); c.transform(1, 0, k * 0.22, 1, 0, 0); c.fillRect(-18, 0, 38, H - 48); c.restore(); c.beginPath(); c.ellipse(bx + k * 58 + 14, H - 40, 40, 14, 0, 0, 7); c.fill(); } }), 0, 0, 2, g, { emissive: '#ffffff', emissiveIntensity: 0.55 }); g.children[0].material.emissiveMap = g.children[0].material.map;
    const ram = M('#3b3a32'); for (const s of [-1, 1]) { box(w + 22, 11, 16, ram, 0, s * (h / 2 + 4), 6, g); box(11, h + 18, 16, ram, s * (w / 2 + 4), 0, 6, g); }
    for (let i = 1; i < 7; i++) ror(V(-w / 2 + (i * w) / 7, -h / 2, 9), V(-w / 2 + (i * w) / 7, h / 2, 9), 2.4, ram, g);
  }
}

// ---------- redskapen ----------
const stal = M('#50565a', { metalness: 0.7, roughness: 0.42, envMapIntensity: 0.9 }); const kromM = M('#c9ccca', { metalness: 1, roughness: 0.24, envMapIntensity: 1.1 });
const gummi = M('#17181a', { roughness: 0.95 }); const SK = { 25: ['#a3302a', 44, 10], 20: ['#274f8e', 44, 8.5], 15: ['#c39a2c', 40, 8], 10: ['#3f6b46', 34, 7], 5: ['#d8d4c4', 25, 5.5], 2.5: ['#1d1e20', 20, 5] };
const skivTex = (kg, namn) => canvasTex(256, 256, (g, W) => { const c = SK[kg][0]; g.fillStyle = c; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.stroke(); g.fillStyle = kg === 5 ? '#222' : '#f1ead6'; g.textAlign = 'center'; g.font = '46px "Alfa Slab One"'; g.fillText(kg, 128, 70); g.save(); g.translate(256, 256); g.rotate(Math.PI); g.fillText(kg, 128, 70); g.restore(); if (namn) { g.fillStyle = '#fff'; g.font = '700 60px Caveat'; g.fillText(namn, 60, 146); g.fillText(namn, 196, 146); } flackar(g, W, W, 14, (a) => `rgba(20,14,6,${a})`, 0.1, 0.35, 10, 60); });
const skivor = {};
function skiva(kg, namn) { const k = `${kg}${namn || ''}`; if (!skivor[k]) { const [c, rad, t] = SK[kg]; const kantM = M(c, { roughness: 0.6 }); const yta = M('#ffffff', { map: skivTex(kg, namn), roughness: 0.6 }); const prof = [[0, -t / 2], [rad - 2, -t / 2], [rad, -t / 2 + 2], [rad, t / 2 - 2], [rad - 2, t / 2], [0, t / 2]]; skivor[k] = { g: new THREE.CylinderGeometry(rad, rad, t, 56), m: [kantM, yta, yta], t, rad }; } const s = skivor[k]; const x = new THREE.Mesh(s.g, s.m); x.castShadow = x.receiveShadow = true; x.userData = s; return x; }
// Stången längs x: last = [kg eller [kg, namn], …] inifrån och ut, lika på båda sidor
function stang(last, L = 190, halv = 118) {
  const g = new THREE.Group(); ror(V(-halv, 0, 0), V(halv, 0, 0), 2.7, kromM, g); for (const s of [-1, 1]) { ror(V(s * halv, 0, 0), V(s * L, 0, 0), 4.6, kromM, g); ror(V(s * (halv - 1), 0, 0), V(s * (halv + 4), 0, 0), 7.5, kromM, g); let x = halv + 5; for (const l of last) { const [kg, n] = Array.isArray(l) ? l : [l]; const p = skiva(kg, n); p.rotation.z = Math.PI / 2; p.rotation.x = 0.4 + 2 * R(); p.position.x = s * (x + p.userData.t / 2); x += p.userData.t + 0.8; g.add(p); } ror(V(s * x, 0, 0), V(s * (x + 6), 0, 0), 8, stal, g); }
  return g;
}
function hantel() { const g = new THREE.Group(); ror(V(0, -15, 0), V(0, 15, 0), 3, kromM, g); for (const s of [-1, 1]) { ror(V(0, s * 13, 0), V(0, s * 21, 0), 14, gummi, g, 6); ror(V(0, s * 21, 0), V(0, s * 27, 0), 11, gummi, g, 6); } return g; }

// ribbstolen från skolans gymnastiksal
function ribbstol(x) { const tr = M('#a8783f', { roughness: 0.5 }); for (const q of [-62, 0, 62]) box(9, 390, 16, tr, x + q, 195, BAK + 16); for (let i = 0; i < 13; i++) ror(V(x - 62, 34 + i * 29, BAK + 26), V(x + 62, 34 + i * 29, BAK + 26), 5, tr); }
// ställningen med hantlar och skivor längs väggen
function hyllan(x) { for (const s of [-78, 78]) box(8, 120, 34, stal, x + s, 60, BAK + 34); for (const [i, y] of [36, 88].entries()) { box(164, 5, 34, stal, x, y, BAK + 34); for (let j = 0; j < 5; j++) { const h = hantel(); h.rotation.x = Math.PI / 2; h.position.set(x - 62 + j * 31, y + 15, BAK + 40); h.scale.setScalar(i ? 0.82 : 0.95); scen.add(h); } } }
// plattformen: plywood mellan svarta gummimattor
const tra = canvasTex(1024, 512, (g, W, H) => { g.fillStyle = '#a67a45'; g.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '70,42,14' : '214,170,110'},${0.06 + R() * 0.12})`; g.lineWidth = 1 + R() * 3; const y = R() * H; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 14 * (R() - 0.5), W * 0.7, y + 14 * (R() - 0.5), W, y + 8 * (R() - 0.5)); g.stroke(); } flackar(g, W, H, 30, (a) => `rgba(245,240,225,${a})`, 0.05, 0.22, 20, 110); flackar(g, W, H, 24, (a) => `rgba(20,12,4,${a})`, 0.1, 0.35, 12, 80); g.fillStyle = 'rgba(20,12,4,.6)'; g.fillRect(W / 2 - 1, 0, 3, H); });
function plattform(x, z, w, d) { box(w, 7, d, M('#6d4f2c'), x, 3.5, z); const p = plan(w, d, tra, x, 7.3, z, scen, { roughness: 0.65 }); p.rotation.x = -Math.PI / 2; }
const matta = (x, z, w, d) => box(w, 4, d, gummi, x, 2, z);
// bänken med rött galon lagat med silvertejp
function bank(x, z, y, L = 150, vr = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = vr; scen.add(g); const gal = M('#7e2a26', { roughness: 0.38, envMapIntensity: 0.6 }); box(L, 15, 58, gal, 0, y - 7.5, 0, g, 6); box(34, 15.8, 58.6, M('#a9adae', { roughness: 0.35, metalness: 0.4 }), L * 0.28, y - 7.5, 0, g, 6); for (const s of [-1, 1]) { box(8, y - 14, 8, stal, s * L * 0.38, (y - 14) / 2, 0, g); box(8, 7, 64, stal, s * L * 0.38, 4, 0, g); } }
// ställningen för knäböj
function stallning(x, z, h = 236, b = 104) { for (const s of [-1, 1]) { box(10, h, 10, stal, x + s * b, h / 2, z); box(14, 8, 120, stal, x + s * b, 4, z + 18); box(9, 5, 24, stal, x + s * b, 176, z + 12); for (let i = 0; i < 9; i++) ror(V(x + s * b, 60 + i * 19, z + 5.2), V(x + s * b, 60 + i * 19, z + 5.6), 2.2, gummi); } box(2 * b, 9, 9, stal, x, h - 6, z); }
// boxningssäcken i kedja
function sacken(x, z, y0, y1) { const la = M('#5a2f1e', { roughness: 0.42, envMapIntensity: 0.6 }); ror(V(x, y0, z), V(x, y1, z), 40, la, scen, 40); const te = M('#a9adae', { roughness: 0.4, metalness: 0.35 }); ror(V(x, y0 + 60, z), V(x, y0 + 86, z), 40.8, te, scen, 40); for (const s of [-1, 1]) ror(V(x + s * 30, y1, z), V(x, y1 + 60, z), 1.6, kromM); ror(V(x, y1 + 60, z), V(x, TAK, z), 2.2, kromM); }
// skivor lutade mot väggen
function lutad(x, z, kg, a = 0.28) { const p = skiva(kg); const rad = p.userData.rad; p.rotation.set(Math.PI / 2 - a, 0, 0); p.position.set(x, rad * Math.cos(a) + 1, z); scen.add(p); }

function handduk(x, y, z) { const t = canvasTex(256, 384, (g, W, H) => { g.fillStyle = '#c9c0a4'; g.fillRect(0, 0, W, H); for (const yy of [50, 74, 300, 324]) { g.fillStyle = '#7c2f2a'; g.fillRect(0, yy, W, 12); } flackar(g, W, H, 14, (a) => `rgba(110,90,40,${a})`, 0.08, 0.3, 20, 80); }); const g = new THREE.PlaneGeometry(58, 96, 14, 14); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 3.5 * Math.sin(q.getX(i) * 0.22 + q.getY(i) * 0.02) * (0.4 + (48 - q.getY(i)) / 96)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 1 })); m.position.set(x, y, z); m.castShadow = true; scen.add(m); }
function burk(x, z) { const t = canvasTex(1024, 256, (g, W, H) => { g.fillStyle = '#d8b32e'; g.fillRect(0, 0, W, H); g.fillStyle = '#15161a'; g.fillRect(0, 0, W, 34); g.fillRect(0, H - 26, W, 26); g.fillStyle = '#a3271f'; g.font = '104px Anton'; g.textAlign = 'center'; for (const q of [256, 768]) g.fillText('GAINER', q, 160); g.font = '30px Skrivmaskin'; g.fillStyle = '#15161a'; for (const q of [256, 768]) g.fillText('5 KG BANAN', q, 206); }); const b = new THREE.Mesh(new THREE.CylinderGeometry(25, 25, 62, 40), [M('#ffffff', { map: t, roughness: 0.4 }), M('#15161a'), M('#15161a')]); b.position.set(x, 31, z); b.rotation.y = 0.5; b.castShadow = b.receiveShadow = true; scen.add(b); }
function pol(x, z, w, d) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshPhysicalMaterial({ color: '#2f3128', roughness: 0.04, transparent: true, opacity: 0.55, envMapIntensity: 1.2 })); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.set(x, 0.8, z); m.receiveShadow = true; scen.add(m); }
for (const [x, z] of TEL ? [[-226, -210]] : [[590, -150]]) { pol(x + 14, z + 34, 62, 26); for (const [y, k] of [[150, 1]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(2.6 * k, 12, 10), new THREE.MeshPhysicalMaterial({ color: '#dfeef2', roughness: 0.05, envMapIntensity: 1.5 })); d.scale.y = 1.9; d.position.set(x, y, z); scen.add(d); } }
if (!TEL) { handduk((VAL === 'c' ? -640 : -672) + 22, 300, BAK + 36); burk(VAL === 'b' ? -300 : -330, VAL === 'c' ? -200 : -170); }

// ---------- det som hänger på väggen ----------
const papper = (g, W, H, bas = '#ece3c8') => { g.fillStyle = bas; g.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,90,40,.05)' : 'rgba(255,255,255,.1)'; g.fillRect(R() * W, R() * H, 1 + R() * 8, 1); } flackar(g, W, H, 7, (a) => `rgba(120,84,30,${a})`, 0.05, 0.16, 60, 240); };
const BLACK = { DL: '#2146a6', DT: '#16784b', DJ: '#6d3aa8' };
// ett kryss för hand
const kryss = (g, x, y, s, c) => { g.strokeStyle = c; g.lineWidth = s * 0.15; g.lineCap = 'round'; const j = () => (R() - 0.5) * s * 0.2; g.beginPath(); g.moveTo(x - s * 0.42 + j(), y - s * 0.42 + j()); g.quadraticCurveTo(x + j(), y + j(), x + s * 0.44 + j(), y + s * 0.44 + j()); g.moveTo(x + s * 0.42 + j(), y - s * 0.44 + j()); g.quadraticCurveTo(x + j(), y + j(), x - s * 0.44 + j(), y + s * 0.42 + j()); g.stroke(); };
const TRANAT = { DL: 11, DT: 8, DJ: 4 };
const kupongTex = () => canvasTex(900, 1290, (g, W, H) => {
  papper(g, W, H); g.fillStyle = '#23201a'; g.textAlign = 'center';
  g.font = '700 74px Fraunces'; g.fillText('Träningskupongen', W / 2, 104); g.font = '44px Skrivmaskin'; g.fillText('JANUARI', W / 2, 160);
  g.fillRect(50, 184, W - 100, 5);
  const x0 = 250; const dx = 205; const y0 = 290; const dy = 66;
  g.font = '700 46px Fraunces'; for (const [i, k] of ['DL', 'DT', 'DJ'].entries()) g.fillText(k, x0 + i * dx, 244);
  for (let i = 0; i < 13; i++) { const y = y0 + i * dy; g.fillStyle = '#23201a'; g.font = '36px Skrivmaskin'; g.textAlign = 'right'; g.fillText(i + 1, 142, y + 12); g.textAlign = 'center'; for (const [j, k] of ['DL', 'DT', 'DJ'].entries()) { const x = x0 + j * dx; g.strokeStyle = 'rgba(35,32,26,.75)'; g.lineWidth = 3; g.strokeRect(x - 56, y - 25, 112, 50); if (i < TRANAT[k]) kryss(g, x, y, 44, BLACK[k]); } if (i === 9) { g.fillStyle = 'rgba(35,32,26,.6)'; g.fillRect(90, y - dy / 2 - 1, W - 140, 2.5); } }
  g.fillStyle = '#23201a'; g.fillRect(50, 1130, W - 100, 5); g.font = '700 66px Caveat'; g.fillStyle = '#23201a'; g.save(); g.translate(W / 2, 1216); g.rotate(-0.025); g.fillText('Flest rätt spelar gratis.', 0, 0); g.restore();
});
const krit = (g, W, H) => { g.fillStyle = '#22302a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(235,240,230,.035)'; g.lineWidth = 20 + R() * 40; const y = R() * H; g.beginPath(); g.moveTo(R() * W * 0.5, y); g.quadraticCurveTo(W / 2, y + 60 * (R() - 0.5), W * (0.5 + 0.5 * R()), y); g.stroke(); } };
const kritSlit = (g, W, H) => { for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(34,48,42,.4)'; g.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2); } };
const VEM9 = ['DJ', 'DL', 'DJ', 'DT', 'DL', 'DJ', 'DL'];
const stangTex = () => canvasTex(1100, 900, (g, W, H) => {
  krit(g, W, H); g.fillStyle = '#eef0e6'; g.textAlign = 'center'; g.font = '700 92px Caveat'; g.fillText('Lördag 15.59', W / 2, 118); g.font = '700 250px Caveat'; g.fillText('140 kg', W / 2, 350);
  for (let i = 0; i < 9; i++) { const x = 190 + (i % 5) * 180 + (i > 4 ? 90 : 0); const y = i > 4 ? 700 : 520; g.strokeStyle = '#eef0e6'; g.lineWidth = 6; g.setLineDash(i < VEM9.length ? [] : [14, 14]); g.beginPath(); g.arc(x, y, 72, 0, 7); g.stroke(); g.setLineDash([]); if (i < VEM9.length) { g.beginPath(); g.arc(x, y, 60, 0, 7); g.fillStyle = 'rgba(238,240,230,.16)'; g.fill(); g.fillStyle = '#eef0e6'; g.font = '700 74px Caveat'; g.fillText(VEM9[i], x, y + 24); } } kritSlit(g, W, H);
});
const SKULD = { DL: [40, 10], DT: [60, 0], DJ: [50, 30] };
const skuldTex = () => canvasTex(1100, 900, (g, W, H) => {
  krit(g, W, H); g.fillStyle = '#eef0e6'; g.textAlign = 'center'; g.font = '700 118px Caveat'; g.font = '700 98px Caveat'; g.fillText('Ett fel = tio armhävningar', W / 2, 122); g.fillRect(90, 166, W - 180, 5);
  for (const [i, k] of ['DL', 'DT', 'DJ'].entries()) { const y = 330 + i * 200; const [n, gjort] = SKULD[k]; g.textAlign = 'left'; g.fillStyle = '#eef0e6'; g.font = '700 130px Caveat'; g.fillText(k, 100, y + 20); g.lineWidth = 8; g.lineCap = 'round'; for (let j = 0; j < n / 10; j++) { const x = 320 + j * 74 + Math.floor(j / 5) * 20; const kl = j < gjort / 10; g.strokeStyle = kl ? 'rgba(238,240,230,.32)' : '#eef0e6'; g.beginPath(); g.moveTo(x + 6 * (R() - 0.5), y - 66); g.lineTo(x + 8 * (R() - 0.5), y + 24); g.stroke(); } if (gjort) { g.strokeStyle = '#eef0e6'; g.beginPath(); g.moveTo(296, y + 2); g.lineTo(296 + (gjort / 10) * 74, y - 44); g.stroke(); } g.textAlign = 'right'; g.font = '700 150px Caveat'; g.fillText(n - gjort, W - 100, y + 26); } kritSlit(g, W, H);
});
function tavla(map, w, h, x, y, sort) {
  const g = new THREE.Group(); g.position.set(x, y, BAK + 5); scen.add(g);
  if (sort === 'krita') { box(w + 20, h + 20, 8, M('#7a5530', { roughness: 0.6 }), 0, 0, 0, g); plan(w, h, map, 0, 0, 5, g); box(w * 0.6, 5, 15, M('#7a5530'), 0, -h / 2 - 12, 8, g); box(16, 5, 5, M('#f2f0e8'), -w * 0.12, -h / 2 - 7, 11, g); } else {
    box(w + 24, h + 24, 6, M('#8d6a3e', { roughness: 0.85 }), 0, 0, 0, g); plan(w, h, map, 0, 0, 4, g); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const n = mesh(new THREE.SphereGeometry(3.4, 14, 10), M('#c9ccca', { metalness: 0.9, roughness: 0.3 }), g); n.position.set(sx * (w / 2 - 8), sy * (h / 2 - 8), 6); }
    const p = ror(V(w / 2 + 6, -h / 2 + 60, 9), V(w / 2 + 9, -h / 2 + 4, 9), 2.2, M('#2146a6'), g); p.castShadow = false; ror(V(w / 2 + 6, -h / 2 + 60, 9), V(w / 2 + 4, -h / 2 + 100, 6), 0.7, M('#e8e2d0'), g);
  }
  return g;
}
// klockan med röda siffror, till vilan mellan seten
function timer(x, y, txt = '1:30', s = 1) { const g = new THREE.Group(); g.position.set(x, y, BAK + 12); g.scale.setScalar(s); scen.add(g); box(136, 58, 20, M('#1a1a1a', { roughness: 0.5 }), 0, 0, 0, g, 5); plan(122, 44, canvasTex(488, 176, (c, W, H) => { c.fillStyle = '#140404'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.font = '218px VT323'; c.fillStyle = 'rgba(255,60,40,.1)'; c.fillText('8:88', W / 2, 158); c.fillStyle = '#ff4a34'; c.shadowColor = '#ff2a18'; c.shadowBlur = 24; c.fillText(txt, W / 2, 158); }), 0, 0, 10.6, g, { emissive: '#ffffff', emissiveIntensity: 0.9 }).material.emissiveMap = g.children[1].material.map; }
// affischen från SM
const smTex = () => canvasTex(560, 800, (g, W, H) => { papper(g, W, H, '#d9c78f'); g.fillStyle = '#9c2f22'; g.fillRect(0, 0, W, 190); g.fillStyle = '#f0e6c4'; g.textAlign = 'center'; g.font = '118px Anton'; g.fillText('SM 1994', W / 2, 140); g.fillStyle = '#1d1a14'; g.save(); g.translate(W / 2, 470); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1d1a14'; g.lineWidth = 34; g.beginPath(); g.moveTo(-60, 190); g.lineTo(-70, 110); g.lineTo(-20, 50); g.moveTo(60, 190); g.lineTo(70, 110); g.lineTo(20, 50); g.stroke(); g.lineWidth = 62; g.beginPath(); g.moveTo(0, 40); g.lineTo(0, -40); g.stroke(); g.lineWidth = 26; g.beginPath(); g.moveTo(-34, -56); g.lineTo(-84, -110); g.lineTo(-86, -180); g.moveTo(34, -56); g.lineTo(84, -110); g.lineTo(86, -180); g.stroke(); g.beginPath(); g.arc(0, -108, 32, 0, 7); g.fill(); g.lineWidth = 12; g.beginPath(); g.moveTo(-230, -186); g.lineTo(230, -186); g.stroke(); for (const s of [-1, 1]) { g.fillRect(s * 200 - 14, -262, 28, 152); g.fillRect(s * 236 - 10, -240, 20, 108); } g.restore(); g.font = '56px Anton'; g.fillText('TYNGDLYFTNING', W / 2, 728); g.font = '30px Skrivmaskin'; g.fillText('SPORTHALLEN, 12–13 MARS', W / 2, 772); });
const lapp = (rader, w = 320, h = 240) => canvasTex(w, h, (g, W, H) => { papper(g, W, H, '#f4efdd'); g.fillStyle = '#23201a'; g.textAlign = 'center'; g.font = '700 58px Caveat'; rader.forEach((s, i) => g.fillText(s, W / 2, 88 + i * 62)); });
function kassett(x, y, z, vr = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = vr; scen.add(g); const sv = M('#26282b', { roughness: 0.45, envMapIntensity: 0.7 }); box(150, 74, 36, sv, 0, 37, 0, g, 6); for (const s of [-1, 1]) { ror(V(s * 48, 40, 17), V(s * 48, 40, 20), 25, M('#0d0d0e'), g, 36); ring([s * 48, 40, 20], [0, 0, 1], 25, 1.8, kromM, g); ror(V(s * 48, 40, 20), V(s * 48, 40, 22), 8, M('#5b5f63', { metalness: 0.6 }), g, 24); } box(40, 26, 3, M('#5e6468', { roughness: 0.2, metalness: 0.4 }), 0, 30, 18.5, g, 1); box(52, 10, 2, M('#d9d4be'), 0, 60, 18.5, g); for (const s of [-1, 1]) box(4, 24, 6, sv, s * 58, 84, 0, g); box(120, 6, 8, sv, 0, 96, 0, g, 2); }

// ---------- ansiktena när det tar emot ----------
const KAMP = {};
function kampa(k, oga) {
  const nyck = k + oga; if (KAMP[nyck]) return KAMP[nyck];
  const c = CHARS[k]; const ut = {}; const kopia = (t) => { const d = document.createElement('canvas'); d.width = t.image.width; d.height = t.image.height; const g = d.getContext('2d'); g.drawImage(t.image, 0, 0); g.setTransform(d.width / 160, 0, 0, d.height / 180, d.width / 2, (100 * d.height) / 180); g.lineCap = g.lineJoin = 'round'; const n = new THREE.CanvasTexture(d); n.colorSpace = THREE.SRGBColorSpace; n.anisotropy = 4; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.offset.copy(t.offset); n.repeat.copy(t.repeat); return [n, g]; };
  const mun = (g, y, w, h) => { // sammanbitna tänder
    const form = () => { g.beginPath(); g.moveTo(-w, y - h * 0.32); g.quadraticCurveTo(0, y - h * 0.72, w, y - h * 0.32); g.quadraticCurveTo(w * 1.12, y + h * 0.1, w * 0.92, y + h * 0.5); g.quadraticCurveTo(0, y + h * 0.36, -w * 0.92, y + h * 0.5); g.quadraticCurveTo(-w * 1.12, y + h * 0.1, -w, y - h * 0.32); g.closePath(); };
    form(); g.fillStyle = '#f4eee2'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(90,60,50,.55)'; g.lineWidth = 1; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * w * 0.235, y - h); g.lineTo(i * w * 0.225, y + h); g.stroke(); } g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w * 1.2, y + h * 0.08); g.quadraticCurveTo(0, y - h * 0.14, w * 1.2, y + h * 0.08); g.stroke(); g.restore(); form(); g.strokeStyle = '#5a1f1a'; g.lineWidth = 2.6; g.stroke(); };
  { const [t, g] = kopia(tex[k]); g.clearRect(-41, -31, 82, 42);
    const bryn = k === 'dj' ? '#24160e' : k === 'dt' ? '#6b442c' : '#8a6242'; const bt = k === 'dj' ? 7 : 5; const lin = k === 'dj' ? '#24160f' : '#3a2418'; const ry = '#a86a52';
    for (const q of [-1, 1]) {
      g.strokeStyle = bryn; g.lineWidth = bt; g.beginPath(); g.moveTo(q * 9, -12.5); g.quadraticCurveTo(q * 21, -21, q * 35, -20.5); g.stroke();
      if (oga === 'knip') { g.strokeStyle = lin; g.lineWidth = 3.4; g.beginPath(); g.moveTo(q * 33, -7); g.quadraticCurveTo(q * 22, -3.4, q * 12, -1.5); g.quadraticCurveTo(q * 22, 0.5, q * 32, 4.5); g.stroke(); g.strokeStyle = ry; g.globalAlpha = 0.55; g.lineWidth = 1.5; for (const [a, d] of [[-8, -5], [-1, 0], [5, 5]]) { g.beginPath(); g.moveTo(q * 36, a); g.lineTo(q * 43, a + d * 0.8); g.stroke(); } g.globalAlpha = 1; } else {
        g.save(); g.beginPath(); g.moveTo(q * 11, -2); g.quadraticCurveTo(q * 20, -10, q * 34, -6.5); g.quadraticCurveTo(q * 24, 3.5, q * 11, -2); g.closePath(); g.fillStyle = '#f7f1ea'; g.fill(); g.clip(); g.fillStyle = k === 'dj' ? '#5a3a24' : '#6f8ea8'; g.beginPath(); g.arc(q * 21.5 + 0.6, -3.4, 5.4, 0, 7); g.fill(); g.fillStyle = '#140e0c'; g.beginPath(); g.arc(q * 21.5 + 0.6, -3.4, 2.7, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(q * 21.5 - 1.4, -5.4, 1.4, 0, 7); g.fill(); g.restore(); g.strokeStyle = lin; g.lineWidth = 3.1; g.beginPath(); g.moveTo(q * 10, -2.4); g.quadraticCurveTo(q * 20, -11, q * 35, -7); g.stroke(); }
    }
    g.strokeStyle = ry; g.globalAlpha = 0.6; g.lineWidth = 1.7; for (const x of [-2.6, 2.6]) { g.beginPath(); g.moveTo(x, -20); g.lineTo(x * 0.8, -11); g.stroke(); } g.globalAlpha = 1;
    // röda kinder
    for (const q of [-1, 1]) { const gr = g.createRadialGradient(q * 32, 17, 0, q * 32, 17, 17); gr.addColorStop(0, 'rgba(214,66,48,.42)'); gr.addColorStop(1, 'rgba(214,66,48,0)'); g.fillStyle = gr; g.fillRect(q * 32 - 17, 0, 34, 34); }
    if (k === 'dl') { g.clearRect(-30, 31.5, 62, 26); g.clearRect(10, 22, 22, 12); g.clearRect(-30, 25, 18, 10); mun(g, 43, 23, 19); } else if (k === 'dt') mun(g, 46, 27.5, 32);
    // svetten
    for (const [x, y, z] of [[-38, -34, 1.1], [30, -40, 1.3], [-14, -46, 0.9], [44, -10, 0.9]]) { g.fillStyle = 'rgba(214,236,248,.9)'; g.beginPath(); g.moveTo(x, y - 5 * z); g.quadraticCurveTo(x + 3.4 * z, y, x, y + 2.6 * z); g.quadraticCurveTo(x - 3.4 * z, y, x, y - 5 * z); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 0.7 * z, y + 0.3, 0.8 * z, 0, 7); g.fill(); }
    ut.ans = t; }
  if (k === 'dj') { const [t, g] = kopia(tex.dj_skagg); mun(g, 44, 19, 17); ut.skagg = t; }
  return (KAMP[nyck] = ut);
}

// ---------- vi tre ----------
const LANG = 1.16;
function vem(i, kl) {
  const F = { ...R3.sitt(FIGS[i], PLATSER[i]), x: 0, z: 0, turn: 0, halsduk: null };
  const D = { n: 0, ben: 'kort', glas: false, ...kl.D };
  const o = R3.build(F, D); const c = CHARS[F.key];
  const spar = new Set([o.torso]); for (const A of o.arms) for (const x of [A.up, A.lo, A.sleeve, A.cuff, A.loS]) if (x) spar.add(x);
  for (const f of o.feet) f.parent.remove(f);
  for (const x of [...o.fig.children]) if (!spar.has(x)) o.fig.remove(x);
  o.earPen.visible = false;
  scen.add(o.fig); o.fig.position.set(0, 0, 0);
  // linnet: axlarna bara
  if (kl.linne) for (const A of o.arms) { A.sleeve.visible = false; A.cuff.visible = false; const ax = mesh(new THREE.SphereGeometry(F.arm * 1.12, 24, 16), o.hud, o.fig); A.axel = ax; }
  if (kl.troja) o.chest.children[0].material = mat(kl.troja, { bumpMap: R3.knit, bumpScale: 0.6 }, 'tyg');
  if (kl.tryck) { const T = F.torso; const g = new THREE.CylinderGeometry(F.w * 1.012, F.w * 0.965, T * 0.42, 40, 1, true, -0.62, 1.24); const t = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (x, W, H) => { x.fillStyle = kl.tryck[1]; x.textAlign = 'center'; x.font = `${kl.tryck[2] || 120}px "Alfa Slab One"`; x.fillText(kl.tryck[0], W / 2, 168); }), transparent: true, roughness: 0.8 })); t.position.y = T * 0.62; t.scale.z = (F.depth / F.w) * 1.02; o.chest.add(t); }
  if (kl.balte) { const b = mesh(new THREE.CylinderGeometry(F.w * 0.93, F.w * 0.9, 24, 48, 1, true), M('#6b4222', { roughness: 0.5, side: THREE.DoubleSide }), o.chest); b.position.y = 13; b.scale.z = (F.depth / F.w) * 1.06; const sp = box(17, 19, 4, kromM, 0, 13, F.depth * 0.97 + 2, o.chest, 2); sp.castShadow = false; }
  // pannbandet av frotté och svettbanden
  if (kl.band) { const P = F.head; const b = mesh(new THREE.TorusGeometry(1, 0.075, 14, 64), mat(kl.band, { bumpMap: R3.knit, bumpScale: 1, roughness: 0.95 }), o.hc); b.rotation.x = Math.PI / 2 - 0.14; b.scale.set(P.rx * 0.99, P.rz * 1.0, 92); b.position.y = P.ry * 0.47; }
  const lang = D.ben === 'lang'; const th = F.legs * 0.5 * LANG; const sh = F.legs * 0.44 * LANG; const by = lang ? mat(D.byxa[0], { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }, 'tyg') : mat(kl.shorts || c.trou, { bumpMap: c.pants === 'jeans' ? R3.denim : R3.knit, bumpScale: 0.7 }, 'tyg');
  o.ben = [-1, 1].map((s, j) => {
    const B = { s, th, sh, lar: rod(th, F.leg * (lang ? 1.28 : 1.12), lang ? by : o.hud, o.fig), vad: rod(sh, F.leg * (lang ? 1.25 : 1.02), lang ? by : o.hud, o.fig), fot: o.feet[j] };
    if (!lang) { B.kort = mesh(new THREE.CylinderGeometry(F.leg * 1.62, F.leg * 1.42, th * 0.74, 32, 1, true), by, o.fig); by.side = THREE.DoubleSide; B.str = mesh(new THREE.CylinderGeometry(F.leg * 1.12, F.leg * 1.12, kl.strumpa || 12, 28), mat(kl.strumpaF || c.sock, { roughness: 0.9 }), o.fig); }
    o.fig.add(B.fot); return B;
  });
  o.kl = kl; o.lang = lang; return o;
}
const UPP = V(0, 1, 0);
const YA = new THREE.Quaternion();
// ställ: p { hoft: [y, z], lut, vrid, sida, huvud: [x, y, z], fot: [[x, z, vinkel], …], kna, armar: [{ p, y, z, pole, r, sak }], min }
function stall(o, p) {
  const F = o.F; const [hy, hz = 0] = p.hoft;
  o.torso.position.set(p.hx || 0, hy + 3, hz); o.torso.rotation.set(p.lut || 0, p.vrid || 0, p.sida || 0); o.hg.rotation.set(...(p.huvud || [0, 0, 0])); o.torso.updateMatrix();
  if (p.min === 'knip' || p.min === 'bit') { const kf = kampa(F.key, p.min); for (const [mm, t] of [[o.face.material, kf.ans], [o.skagg && o.skagg.material, kf.skagg]]) if (mm && t) { mm.map = t; if (mm.bumpMap) mm.bumpMap = t; if (mm.userData.bland) mm.userData.bland.map2.value = t; mm.needsUpdate = true; } } else if (p.min && tex[`${F.key}_${p.min}`]) { const b = o.face.material.userData.bland; o.face.material.map = tex[`${F.key}_${p.min}`]; if (b) b.map2.value = o.face.material.map; if (o.skagg && p.min === 'skratt' && tex.dj_skagg_skratt) { o.skagg.material.map = tex.dj_skagg_skratt; if (o.skagg.material.userData.bland) o.skagg.material.userData.bland.map2.value = tex.dj_skagg_skratt; } }
  o.ben.forEach((B, j) => {
    const f = p.fot[j]; const H = V(B.s * F.w * 0.4, -4, 0).applyEuler(new THREE.Euler((p.lut || 0) * 0.35, p.vrid || 0, 0)).add(V(p.hx || 0, hy + 4, hz)); const A = f.a || V(f[0], 13 + (f[3] || 0), f[1]);
    const K = ik(H, A, B.th, B.sh, p.kna ? p.kna[j] : V(B.s * 0.55, 0.1, 1)); place(B.lar, H, K); place(B.vad, K, A);
    if (B.kort) { const d = K.clone().sub(H).normalize(); B.kort.position.copy(H).addScaledVector(d, B.th * 0.34); B.kort.quaternion.setFromUnitVectors(UPP, d.clone().negate()); const e = A.clone().sub(K).normalize(); B.str.position.copy(A).addScaledVector(e, -(o.kl.strumpa || 12) / 2 - 1); B.str.quaternion.setFromUnitVectors(UPP, e); }
    B.fot.position.set(A.x, A.y - 5.5, A.z + 2); B.fot.rotation.set(f[4] || 0, f[2] || 0, 0, 'YXZ');
  });
  o.arms.forEach((A, i) => {
    const a = p.armar[i]; const h = hand(a.hand || 'grepp', F.arm, o.hud, o.fig, a.r || 3.2); orient(h, a.p, a.y, a.z); h.updateMatrix();
    if (a.sak) h.add(a.sak);
    const Wr = h.userData.wrist.clone().applyMatrix4(h.matrix); const S = A.S.clone().applyMatrix4(o.torso.matrix); const d = S.distanceTo(Wr); if (d > F.a + F.b) console.log(`${F.key} arm ${i} når inte: ${Math.round(d)} av ${F.a + F.b}`);
    const E = ik(S, Wr, F.a, F.b, a.pole); place(A.up, S, E); place(A.lo, E, Wr); if (A.axel) A.axel.position.copy(S);
    const du = E.clone().sub(S).normalize(); const sl = S.clone().addScaledVector(du, F.a * 0.48); const Z = V(0, 0, 1);
    if (A.sleeveKind === 'kort') { place(A.sleeve, S, sl); A.cuff.position.copy(sl); A.cuff.quaternion.setFromUnitVectors(Z, du); } else { place(A.sleeve, S, E); if (A.loS) { const dl = Wr.clone().sub(E).normalize(); const end = E.clone().addScaledVector(dl, F.b * 0.84); place(A.loS, E, end); A.cuff.position.copy(end); A.cuff.quaternion.setFromUnitVectors(Z, dl); } else { A.cuff.position.copy(E); A.cuff.quaternion.setFromUnitVectors(Z, du); } }
    if (o.kl.svett) { const b = mesh(new THREE.CylinderGeometry(F.arm * 1.12, F.arm * 1.12, 11, 24), mat(o.kl.svett, { roughness: 0.95, bumpMap: R3.knit }), o.fig); const dl = Wr.clone().sub(E).normalize(); b.position.copy(Wr).addScaledVector(dl, -10); b.quaternion.setFromUnitVectors(UPP, dl); }
  });
}
const X = V(1, 0, 0);
// i torsons axlar → figurens
const ur = (o, p, x, y, z) => V(x, y, z).applyEuler(new THREE.Euler(p.lut || 0, p.vrid || 0, p.sida || 0)).add(V(p.hx || 0, p.hoft[0] + 3, p.hoft[1] || 0));

function marklyft(o, x, z, vr, last, gemensam) {
  o.fig.position.set(x, 7, z); o.fig.rotation.y = vr; const F = o.F; const p = { hoft: [gemensam ? 80 : 68, -20], lut: 0.6, huvud: [-0.58, 0, 0.03], fot: [[-F.w * 0.52, 0, -0.32], [F.w * 0.52, 0, 0.32]], min: 'skratt', kna: [V(-0.5, 0, 1), V(0.5, 0, 1)] };
  p.min = 'knip';
  const S = ur(o, p, F.w * 0.88, F.torso - 10, 0); const by = Math.max(46, S.y - (F.a + F.b) + 9); const bz = S.z + 7;
  const g = F.w * 0.98; p.armar = [-1, 1].map((s) => ({ p: V(s * g, by, bz), y: V(1, 0, 0), z: V(0, 0.15, 1), pole: V(s, 0, -0.5) })); stall(o, p);
  if (last) { const b = stang(last); b.position.set(0, by, bz); o.fig.add(b); } return { by, bz };
}
function knaboj(o, x, z, vr, last) {
  o.fig.position.set(x, 4, z); o.fig.rotation.y = vr; const F = o.F; const p = { hoft: [54, -16], lut: 0.2, huvud: [-0.2, 0, -0.03], fot: [[-F.w * 0.78, 4, -0.5], [F.w * 0.78, 4, 0.5]], min: 'bit', kna: [V(-0.8, 0.1, 1), V(0.8, 0.1, 1)] };
  const c = ur(o, p, 0, F.torso - 1, -F.depth - 1); p.armar = [-1, 1].map((s) => ({ p: V(s * 71, c.y, c.z), y: V(-1, 0, 0), z: V(0, 0.35, -1), pole: V(s * 0.5, -1, -0.1) })); stall(o, p); const b = stang(last); b.position.copy(c); o.fig.add(b);
}
function curl(o, x, z, vr, sits) {
  o.fig.position.set(x, 0, z); o.fig.rotation.y = vr; const F = o.F; const p = { hoft: [sits + 9, 0], lut: 0.12, vrid: -0.1, huvud: [0.1, -0.34, -0.06], fot: [[-F.w * 0.62, F.legs * 0.52, -0.2], [F.w * 0.62, F.legs * 0.52, 0.2]], min: o.kl.min };
  const u = ur(o, p, -F.w * 1.02, F.torso * 0.66, 44); const n = ur(o, p, F.w * 1.22, 6, 20);
  p.armar = [{ p: u, y: V(1, 0.12, 0), z: V(-0.1, -0.35, 1), pole: V(-0.5, -1, -0.2), sak: hantel() }, { p: n, y: V(0.1, 0.05, 1), z: V(1, 0, 0), pole: V(0.6, 0, -1), sak: hantel() }]; stall(o, p);
}
function armhavning(o, x, z, vr, ned = 0) {
  o.fig.position.set(x, 4, z); o.fig.rotation.y = vr; const F = o.F; const hoj = 72 - ned; const p = { hoft: [36, -60], lut: 1.17 + ned * 0.006, huvud: [-1.12, 0, 0.05], fot: [[-14, -60 - F.legs * 0.94 * LANG + 6, 0, 0, 1.1], [14, -60 - F.legs * 0.94 * LANG + 6, 0, 0, 1.1]], min: 'knip', kna: [V(0, 1, 0.1), V(0, 1, 0.1)] };
  const S = ur(o, p, F.w * 0.88, F.torso - 10, 0); p.armar = [-1, 1].map((s) => ({ hand: 'vila', p: V(s * F.w * 1.36, 6, S.z + 6), y: V(0, 0, 1), z: V(0, 1, 0), pole: V(s, 0.2, -0.4) })); stall(o, p);
}
function star(o, x, z, vr, p1) {
  o.fig.position.set(x, 0, z); o.fig.rotation.y = vr; const F = o.F; const p = { hoft: [13 + F.legs * 0.94 * LANG - 2, 0], fot: [[-F.w * 0.42, 0, -0.2], [F.w * 0.42, 0, 0.2]], ...p1 };
  p.armar = p1.arm(p, F); stall(o, p);
}

const KL = [
  { D: {}, linne: true, troja: '#8f2430', tryck: ['13', '#f0e6cc', 170], balte: true, svett: '#f0ece0', shorts: '#23262c', strumpa: 22, strumpaF: '#ece8dc', band: null },
  { D: {}, troja: '#c9c4b2', tryck: ['AKT', '#26324f', 120], band: '#c8313a', svett: '#c8313a', shorts: '#2b3448', strumpa: 24, strumpaF: '#ece8dc' },
  { D: { ben: 'lang', prassel: true, byxa: [OVERALLER.dj[0].c[0], OVERALLER.dj[0].c[3]] }, linne: true, troja: '#e9e4d6', tryck: ['13', '#1a5cab', 160], svett: '#1a5cab', min: 'bit' },
];
const [dl, dt, dj] = [0, 1, 2].map((i) => vem(i, KL[i]));

// ---------- upplägget ----------
const T = TEL;
if (!T) { ribbstol(VAL === 'c' ? -640 : -672); hyllan(VAL === 'a' ? -110 : VAL === 'c' ? 60 : -80); timer(...(VAL === 'a' ? [262, 335] : VAL === 'b' ? [452, 330] : [92, 340])); lutad(330, BAK + 24, 20); lutad(392, BAK + 28, 10); lutad(438, BAK + 24, 15); kassett(VAL === 'a' ? -100 : VAL === 'c' ? 70 : -80, 118, BAK + 34); }
else { timer(182, 545, '1:30', 0.98); lutad(236, BAK + 24, 20); lutad(178, BAK + 26, 10); }
const affisch = (x, y, s = 1, v = 0.02) => { const q = plan(112 * s, 160 * s, smTex(), x, y, BAK + 2); q.rotation.z = v; };
if (VAL === 'a') {
  if (!T) { tavla(kupongTex(), 240, 344, -446, 322); affisch(562, 300); plattform(80, 90, 420, 250); matta(430, -70, 330, 220); bank(-206, 40, 56, 150, 0.12); stallning(430, -150); sacken(680, 60, 120, 330);
    curl(dj, -206, 44, 0.24, 56); marklyft(dl, 80, 90, -0.3, [25, 25, 20, 10]); knaboj(dt, 430, -60, -0.42, [20, 10]);
  } else { tavla(kupongTex(), 280, 401, -92, 552); plattform(20, 130, 360, 240); bank(-150, -110, 56, 130, 0.1); matta(150, -150, 240, 200); curl(dj, -150, -106, 0.2, 56); marklyft(dl, 10, 170, -0.22, [25, 20]); knaboj(dt, 158, -140, -0.3, [20]); }
} else if (VAL === 'b') {
  if (!T) { tavla(stangTex(), 360, 294, -400, 346, 'krita'); affisch(600, 300); } else tavla(stangTex(), 330, 270, -84, 580, 'krita');
  const z = T ? 40 : 60; const vr = T ? 0 : -0.16; const g = new THREE.Group(); plattform(0, z, T ? 480 : 700, 270);
  const d = T ? 128 : 168; const n = marklyft(dl, 0, z, 0, null, true); for (const [o, x] of [[dt, -d], [dj, d]]) { const F = o.F; const p = { hoft: [o === dj ? 84 : 78, -20], lut: o === dj ? 0.86 : 0.5, huvud: [o === dj ? -0.8 : -0.48, 0, x > 0 ? -0.05 : 0.05], fot: [[-F.w * 0.5, 0, -0.3], [F.w * 0.5, 0, 0.3]], min: o === dj ? 'bit' : 'bit', kna: [V(-0.5, 0, 1), V(0.5, 0, 1)] }; o.fig.position.set(x, 7, z); p.armar = [-1, 1].map((s) => ({ p: V(s * F.w * 0.95, n.by, n.bz), y: X, z: V(0, 0.15, 1), pole: V(s, 0, -0.5) })); stall(o, p); }
  const b = stang([[20, 'DJ'], [20, 'DL'], [20, 'DT'], 10], T ? 300 : 350, T ? 206 : 262); b.position.set(0, 7 + n.by, z + n.bz); scen.add(b);
  scen.add(g); if (!T) { g.position.set(60, 0, 0); g.rotation.y = vr; for (const o of [dl, dt, dj]) g.add(o.fig); g.add(b); }
} else {
  if (!T) { tavla(skuldTex(), 372, 304, -318, 340, 'krita'); affisch(580, 300); matta(-40, 130, 330, 330); bank(330, -80, 56, 150, -0.1); sacken(680, 60, 120, 330); } else { tavla(skuldTex(), 330, 270, -84, 580, 'krita'); matta(0, 150, 300, 330); }
  armhavning(dt, T ? 0 : -40, T ? 210 : 190, T ? 0 : 0.14);
  const raknar = (s) => ({ lut: 0.06, huvud: [0.2, s * 0.5, 0], min: null, arm: (p, F) => [{ hand: 'vila', p: ur(null, p, -F.w * 1.02, 12, F.depth * 0.7), y: V(0.75, -0.4, 0.3), z: V(-0.4, 0.3, 0.8), pole: V(-1, 0, -0.5) }, { p: ur(null, p, F.w * 0.42, F.torso * 0.62, F.depth + 26), y: V(-0.4, 0.3, 0.2), z: V(0.4, 0, 1), pole: V(0.8, -1, 0) }] });
  star(dl, T ? -160 : -455, T ? -40 : -10, T ? 0.35 : 0.62, raknar(0.1)); curl(dj, T ? 150 : 250, T ? -90 : -76, T ? -0.25 : -0.2, 56); if (T) bank(150, -92, 56, 120, -0.1);
}
for (const [x, y, t] of T ? [] : [[330, 210, ['Torka av', 'bänken!']]]) { const q = plan(58, 43, lapp(t), x, y + 22, BAK + 2); q.rotation.z = -0.05; }

// ---------- kameran ----------
const kam = new THREE.PerspectiveCamera(TEL ? 34 : 27, innerWidth / innerHeight, 10, 6000);
if (TEL) { kam.position.set(0, 380, 1560); kam.lookAt(0, 330, 0); } else { kam.position.set(0, 270, 1500); kam.lookAt(0, 232, 0); }
if (Q.get('nara')) { const [x, y, z, a, b, c, f] = Q.get('nara').split(',').map(Number); kam.position.set(x, y, z); kam.lookAt(a, b, c); kam.fov = f || 27; kam.updateProjectionMatrix(); }
r.render(scen, kam);
window.__klar = true; console.log('ritanrop', r.info.render.calls, 'trianglar', r.info.render.triangles);
