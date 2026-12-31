// Allt i gymmet AK Tretton som bara finns i bilden av rummet: rören, glödlamporna, ribbstolens fästen, hantelstället, stereon
// (gym-stereo.js), affischen, tavlans ram … (det gänget kan stå bakom eller på ligger i stomme, public/rum-gym-lokal.js).
// YTOR: namnet på ytan → vilken (gym-ytor.js), färg, sträv, metall.
import { svarv, skivForm, skivBild, SKIVOR, FONSTER, RAND, trapphuset } from '/rum-gym-lokal.js';
import { spegelPlan } from '/rum-gym-spegel.js';
import { sm94 } from './gym-sm94.js';
import { stenlyftet } from './gym-stenlyftet.js';
import { stereon } from './gym-stereo.js';

export const YTOR = {
  vagg: { yta: 'vagg' }, golv: { yta: 'golv', env: 0.55 }, tak: { yta: 'tak' }, plattform: { yta: 'plattform' }, matta: { yta: 'matta' },
  jarn: { yta: 'metall', farg: '#2f2f29', r: 0.6, m: 0.3, skav: 0.06 }, stal: { yta: 'metall', farg: '#4a5358', r: 0.4, m: 0.35, skav: 0.05 },
  krom: { yta: 'metall', farg: '#cfd2d0', r: 0.2, m: 1, skav: -0.1 }, zink: { yta: 'metall', farg: '#9aa1a2', r: 0.42, m: 0.85, skav: 0, dubbel: true },
  rorm: { yta: 'metall', farg: '#8f8a74', r: 0.45, m: 0.1, skav: 0.05 }, rost: { yta: 'metall', farg: '#6b4128', r: 0.85, m: 0.1, skav: 0.16 }, emaljut: { yta: 'metall', farg: '#26372e', r: 0.3, m: 0, skav: 0.03 }, emaljin: { yta: 'slat', farg: '#e8e2cf', r: 0.4, dubbel: true },
  lind: { yta: 'lind', farg: '#c6bd9f' }, galon: { yta: 'galon', farg: '#7d211d' }, tejp: { yta: 'tejp', farg: '#a4a8aa' },
  gummi: { yta: 'slat', farg: '#1b1c1e', r: 0.8 }, plast: { yta: 'slat', farg: '#232528', r: 0.38 }, plastljus: { yta: 'slat', farg: '#5d6266', r: 0.35, m: 0.4 }, tangent: { yta: 'slat', farg: '#b7b4a8', r: 0.45 }, svart: { yta: 'slat', farg: '#0b0b0c', r: 0.5 },
  plywood: { yta: 'traliggande', farg: '#a77f49' }, trastaende: { yta: 'trastaende', farg: '#b98a4e' }, traliggande: { yta: 'traliggande', farg: '#c0925a' }, tralangs: { yta: 'tralangs', farg: '#c0925a' }, ramv: { yta: 'traliggande', farg: '#7c5630' }, rams: { yta: 'trastaende', farg: '#7c5630' },
  krita: { yta: 'slat', farg: '#f0eee4', r: 0.95 }, svamp: { yta: 'slat', farg: '#4a4038', r: 1 }, bakelit: { yta: 'slat', farg: '#3a332a', r: 0.3 }, vatten: { yta: 'slat', farg: '#1c2626', r: 0.04 },
  port: { yta: 'trastaende', farg: '#2c221b' }, puts: { yta: 'slat', farg: '#b9ad90', r: 0.9 }, granit: { yta: 'slat', farg: '#77736b', r: 0.8 }, massing: { yta: 'metall', farg: '#a8905a', r: 0.35, m: 0.8, skav: 0 },
  kalk: { yta: 'slat', farg: '#a59c7e', r: 0.95 }, betong: { yta: 'slat', farg: '#8e897a', r: 0.85 }, mur: { yta: 'vagg' }, ek: { yta: 'trastaende', farg: '#5a4430' },
};

const DAMM = 0.09; // hur mycket ljus som syns i dammet under en lampa

export function saker(kit, { THREE, RoundedBoxGeometry, duk, karta, lys }, { MATT }) {
  const { nat, lada, pinne, plan, V, grupp } = kit;
  const { TAK, BAK, SB } = MATT;
  let fro = 11; const R = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
  const G = (x, y, z, p = grupp) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const sv = (profil, seg, m, p, x, y, z, rx = 0, rz = 0) => { const q = nat(svarv(THREE, profil, seg), m, p); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); return q; };
  const flackar = (g, w, h, n, f, a0, a1, r0, r1) => { for (let i = 0; i < n; i++) { const x = R() * w; const y = R() * h; const rr = r0 + R() * (r1 - r0); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, f(a0 + R() * (a1 - a0))); gr.addColorStop(1, f(0)); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } };
  const papper = (g, W, H, bas) => {
    g.fillStyle = bas; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,90,40,.05)' : 'rgba(255,255,255,.09)'; g.fillRect(R() * W, R() * H, 1 + R() * 9, 1); }
    flackar(g, W, H, 9, (a) => `rgba(120,84,30,${a})`, 0.05, 0.18, W * 0.1, W * 0.5);
  };
  // ett papper på väggen, med hörn som har rest sig
  const lapp = (w, h, x, y, m, vrid, res = 5) => {
    const g = new THREE.PlaneGeometry(w, h, 24, 24); const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const a = Math.abs(q.getX(i)) / w * 2; const b = q.getY(i) / h * 2; const hx = Math.max(0, a - 0.72) / 0.28; const hy = Math.max(0, Math.abs(b) - 0.78) / 0.22; q.setZ(i, res * hx * hy * (b < 0 ? 1 : 0.35) + 0.25 * Math.sin(q.getY(i) * 0.09)); }
    g.computeVertexNormals(); const k = nat(g, m); k.position.set(x, y, BAK + 1.2); k.rotation.z = vrid; return k;
  };

  // ---------- taket ----------

  // Rören går längs sidoväggarna, lika på båda sidor, så att lamporna hänger fritt i mitten.
  // flans: där ett rör går in i en vägg eller i taket (d: åt vilket håll röret kommer ut)
  const flans = (p, d, rad, m) => { pinne(p, p.clone().addScaledVector(d, 2.4), rad + 5, m, grupp, 36); pinne(p, p.clone().addScaledVector(d, 6), rad + 1.8, m, grupp, 32); };
  // krok: en böj från a till b, runt hörnet h
  const krok = (a, h, b, rad, m) => { nat(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, h, b), 20, rad, 32), m); for (const e of [a, b]) pinne(e, e.clone().addScaledVector(e.clone().sub(h).normalize(), 5), rad + 1.6, m, grupp, 32); };
  const hi = MATT.hink; const hs = Math.sign(hi.x); const KR = 13;
  for (const q of [-1, 1]) for (const [y, ut, rad, m] of [[TAK - 26, 24, 14, 'lind'], [TAK - 58, 13, 6, 'rost']]) {
    // (på trappans sida slutar rören där taket öppnar sig: de svänger upp genom det)
    const x = q * (SB - ut); const lack = m === 'rost' && q === hs; const upp = q < 0; const kr = m === 'lind' ? 24 : KR; const zu = upp ? MATT.trappa.hal + 30 : 0; const z0 = lack ? hi.ror + KR : upp ? zu + kr : BAK; const ytan = m === 'lind' ? 'zink' : m;
    pinne(V(x, y, z0), V(x, y, BAK + 1490), rad, m, grupp, 32); if (upp) { krok(V(x, y, zu + kr), V(x, y, zu), V(x, y + kr, zu), rad, m); pinne(V(x, y + kr, zu), V(x, TAK, zu), rad, m, grupp, 32); flans(V(x, TAK, zu), V(0, -1, 0), rad, ytan); } else if (!lack) flans(V(x, y, BAK), V(0, 0, 1), rad, ytan);
    for (let z = BAK + 110; z < BAK + 1430; z += 210) if (z > z0 + 12) { pinne(V(x, y, z), V(x, y, z + 4), rad + 1.2, 'jarn', grupp, 30); lada(ut, 3, 4, 'jarn', q * (SB - ut / 2), y, z + 2); }
  }
  // Det rostiga röret på hinkens sida läcker: det svänger ut från väggen, förbi en ventil, och upp i taket ovanför hinken
  {
    const y = TAK - 58; const z = hi.ror; const x0 = hs * (SB - 13); const d = 'rost';
    krok(V(x0, y, z + KR), V(x0, y, z), V(x0 - hs * KR, y, z), 6, d); krok(V(hi.x + hs * KR, y, z), V(hi.x, y, z), V(hi.x, y + KR, z), 6, d);
    pinne(V(x0 - hs * KR, y, z), V(hi.x + hs * KR, y, z), 6, d, grupp, 32); pinne(V(hi.x, y + KR, z), V(hi.x, TAK, z), 6, d, grupp, 32); flans(V(hi.x, TAK, z), V(0, -1, 0), 6, d);
    const v = G((hi.x + x0) / 2, y, z); pinne(V(0, 0, 0), V(0, -2, 15), 2.4, d, v); const r = nat(new THREE.TorusGeometry(9, 1.5, 10, 30), d, v); r.position.set(0, -2, 16);
    for (const a of [0, 1, 2]) pinne(V(9 * Math.cos(a * 2.1), -2 + 9 * Math.sin(a * 2.1), 16), V(0, -2, 16), 1.1, d, v, 8);
  }
  // stupröret i hörnet, från golvet upp i taket
  const stup = SB - 50; const vz = BAK + 30;
  pinne(V(stup, 0, vz), V(stup, TAK, vz), 13, 'rorm', grupp, 36); flans(V(stup, TAK, vz), V(0, -1, 0), 13, 'rorm');
  for (const y of [26, 250]) { pinne(V(stup, y, vz), V(stup, y + 15, vz), 16.4, 'rorm', grupp, 36); pinne(V(stup, y + 15, vz), V(stup, y + 17, vz), 14.6, 'rorm', grupp, 36); }
  for (const y of [150, 380]) { lada(34, 4, 3, 'jarn', stup, y, BAK + 14); pinne(V(stup, y - 2, vz), V(stup, y + 2, vz), 14, 'jarn', grupp, 36); }

  // Glödlamporna (skärmarna är med i stomme), och ljuset som syns i dammet under dem: en strut som tonar ut mot golvet
  const ror = [];
  const strut = duk(256, 256, (g) => {
    const im = g.createImageData(256, 256); const r0 = 40; const r1 = 230;
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const v = j / 255; const k = Math.max(0, 1 - Math.abs((i / 255) * 2 - 1) / ((r0 + (r1 - r0) * v) / r1)); const p = (j * 256 + i) * 4; const a = 255 * (k * k * (3 - 2 * k)) * (1 - v) ** 1.3; im.data[p] = im.data[p + 1] = im.data[p + 2] = a; im.data[p + 3] = 255; }
    g.putImageData(im, 0, 0);
  });
  for (const [x, z, y, damm = 1] of MATT.lampor) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), lys('#ffe3b4', 9)); b.scale.y = 1.15; b.position.set(x, y + 15, z); grupp.add(b);
    ror.push({ x, y: y + 26, z, l: 10, f: [1, 0.86, 0.62], s: 1.05 });
    if (damm) { const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(strut), color: new THREE.Color('#ffe2ac').multiplyScalar(DAMM * damm), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(460, y), m); q.position.set(x, y / 2, z - 30); grupp.add(q); }
  }
  // eldosan i taket och röret ner till klockan
  { const K = MATT.klocka; const kx = K.x; const z = BAK + 3; pinne(V(kx, K.y + 30 * K.s, z), V(kx, TAK, z), 1.7, 'rorm', grupp, 12); for (let y = K.y + 60; y < TAK - 50; y += 60) lada(9, 3, 2.6, 'zink', kx, y, z); lada(20, 20, 9, 'bakelit', kx, TAK - 70, BAK + 5, grupp, 2); }

  // ---------- fönstret ----------
  // (rutan täcks av public/rum-gym-fonster.js, med dem som går förbi)

  {
    const fo = MATT.fonster; const [FW, FH] = FONSTER; const g = G(fo.x, fo.y, BAK); g.scale.setScalar(fo.s);
    const m = karta(duk(1140, 444, (c, W, H) => {
      c.scale(3, 3); W = 380; H = 148;
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#131b2b'); gr.addColorStop(0.7, '#3a3a3c'); gr.addColorStop(1, '#5a4d38'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      // husen mitt emot, med ljus i några fönster
      for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(16,20,30,${0.5 + R() * 0.4})`; const x = i * 44 - 8 + R() * 8; c.fillRect(x, 0, 38, 98); if (R() < 0.5) { const l = c.createRadialGradient(x + 18, 40, 0, x + 18, 40, 26); l.addColorStop(0, 'rgba(255,206,130,.75)'); l.addColorStop(1, 'rgba(255,206,130,0)'); c.fillStyle = l; c.fillRect(x - 10, 10, 60, 60); } }
      const l = c.createRadialGradient(284, 6, 0, 284, 6, 190); l.addColorStop(0, 'rgba(255,214,140,1)'); l.addColorStop(0.18, 'rgba(255,188,98,.75)'); l.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = l; c.fillRect(0, 0, W, H);
      // snön på trottoaren, och imman på rutan
      const s = c.createLinearGradient(0, H - 30, 0, H); s.addColorStop(0, '#b99f77'); s.addColorStop(1, '#e8dcc4'); c.fillStyle = s; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - 20); for (let x = 0; x <= W; x += 10) c.lineTo(x, H - 21 - 5 * Math.sin(x * 0.03) - 2 * R()); c.lineTo(W, H); c.fill();
      flackar(c, W, H, 22, (a) => `rgba(214,206,186,${a})`, 0.03, 0.13, 14, 60);
      for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(20,20,22,${0.12 + R() * 0.2})`; c.lineWidth = 0.6 + R(); const x = R() * W; const y = R() * 70; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R() * 3, y + 20 + R() * 60); c.stroke(); }
    }), { lyser: 0.95 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), m); p.position.z = 1.5; g.add(p);
    lada(FW + 34, 4, 26, 'rorm', 0, -FH / 2 - 12, 10, g);
  }

  // ---------- tavlan, klockan och papperen ----------

  {
    const T = MATT.tavla; const g = G(T.x, T.y, BAK);
    const yta = karta(duk(1760, 1440, (c, W, H) => {
      c.fillStyle = '#1d2b25'; c.fillRect(0, 0, W, H); flackar(c, W, H, 30, (a) => `rgba(190,206,190,${a})`, 0.015, 0.05, 120, 420);
      // suddad många gånger, i svep
      c.lineCap = 'round';
      for (let i = 0; i < 150; i++) { const y = R() * H; const x = R() * W; const l = 200 + R() * 700; c.lineWidth = 50 + R() * 70; c.strokeStyle = `rgba(214,224,210,${0.008 + R() * 0.018})`; c.beginPath(); c.moveTo(x - l / 2, y + 40 * R()); c.quadraticCurveTo(x, y - 60 + 90 * R(), x + l / 2, y + 50 * R()); c.stroke(); }
      for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(230,236,224,${R() * 0.07})`; c.fillRect(R() * W, R() * H, 1 + R() * 20, 1); }
      const k = c.createLinearGradient(0, H * 0.86, 0, H); k.addColorStop(0, 'rgba(226,230,220,0)'); k.addColorStop(1, 'rgba(226,230,220,.13)'); c.fillStyle = k; c.fillRect(0, H * 0.86, W, H);
    }), { r: 0.82 });
    const p = nat(new THREE.PlaneGeometry(T.w, T.h), 'svart', g); p.material = yta; p.position.z = 9;
    for (const s of [-1, 1]) { lada(T.w + 22, 11, 13, 'ramv', 0, s * (T.h / 2 + 5), 6.5, g, 1.6); lada(11, T.h, 12, 'rams', s * (T.w / 2 + 5.2), 0, 6.5, g, 1.6); }
    lada(T.w * 0.62, 2.6, 16, 'ramv', 0, -T.h / 2 - 11, 13, g, 0.8); lada(T.w * 0.62, 5, 2, 'ramv', 0, -T.h / 2 - 9.4, 21, g, 0.6);
    for (const [x, l, a] of [[-0.14, 13, 0.1], [-0.08, 8, -0.25], [0.02, 5, 0.6]]) { const k = pinne(V(-l / 2, 0, 0), V(l / 2, 0, 0), 1.3, 'krita', g, 12); k.position.set(T.w * x, -T.h / 2 - 8.3, 14); k.rotation.y = a; }
    lada(24, 6, 10, 'svamp', T.w * 0.2, -T.h / 2 - 6.6, 13, g, 1.5); lada(24, 2, 10, 'ramv', T.w * 0.2, -T.h / 2 - 3, 13, g, 0.8);
  }
  { const K = MATT.klocka; const g = G(K.x, K.y, BAK + 12); g.scale.setScalar(K.s); lada(138, 60, 20, 'svart', 0, 0, 0, g, 5); lada(126, 48, 2, 'gummi', 0, 0, 9.6, g, 0.5); for (const s of [-1, 1]) for (const q of [-1, 1]) { const b = pinne(V(s * 63.5, q * 25, 9.8), V(s * 63.5, q * 25, 10.8), 1.5, 'zink', g, 12); b.castShadow = false; } }
  {
    { const A = MATT.affisch; lapp(A.w, A.w / 0.7, A.x, A.y, 'krita', 0.02, 7).material = karta(duk(1120, 1600, (g) => { g.scale(2, 2); papper(g, 560, 800, '#d9c78f'); sm94(g); }), { r: 0.6 }); }
    lapp(58, 43, MATT.lapp.x, MATT.lapp.y, 'krita', -0.05, 4).material = karta(duk(640, 480, (g, W, H) => { papper(g, W, H, '#f4efdd'); g.fillStyle = '#23201a'; g.textAlign = 'center'; g.font = '700 116px Caveat'; g.fillText('Torka av', W / 2, 216); g.fillText('bänken!', W / 2, 340); g.fillStyle = 'rgba(214,196,120,.6)'; g.fillRect(W / 2 - 70, 0, 140, 46); }), { r: 0.85 });
  }

  // ---------- redskapen längs väggarna ----------

  const skivkartor = new Map();
  const skivMat = (kg) => { if (!skivkartor.has(kg)) skivkartor.set(kg, karta(duk(1024, 1024, (g) => skivBild(g, kg, 0, 0, 1024)), { r: 0.55, damm: 1 })); return skivkartor.get(kg); };
  const lutad = (x, kg, z = BAK + 24, a = 0.28, vrid = 0.2) => { const [, , rad] = SKIVOR[kg]; const h = G(x, rad * Math.cos(a) + 1, z); h.rotation.x = Math.PI / 2 - a; const q = nat(skivForm(THREE, kg, 96), 'gummi', h); q.material = skivMat(kg); q.rotation.y = vrid; };
  for (const [i, [x, kg]] of MATT.lutade.entries()) lutad(x, kg, BAK + 24, 0.28, [0.25, -0.5, 0.35][i % 3]);
  const hex = (h, kg) => {
    pinne(V(0, -15, 0), V(0, 15, 0), 3, 'krom', h, 20);
    const n = nat(new THREE.PlaneGeometry(15, 11), 'svart', h, false); n.material = karta(duk(240, 176, (c, W, H) => { c.fillStyle = '#d9d5c6'; c.textAlign = 'center'; c.font = '150px "Alfa Slab One"'; c.fillText(kg, W / 2, 142); }), { r: 0.7, klar: true }); n.position.y = 27.15; n.rotation.x = -Math.PI / 2; n.receiveShadow = true;
  };
  {
    // ribbstolen från skolans gymnastiksal (stolparna och ribborna är med i stomme): fästena i väggen
    const [rv, rz] = MATT.ribbstol; const rs = G(rv * SB, 0, rz); rs.rotation.y = -rv * Math.PI / 2;
    for (const y of [70, 320]) for (const q of [-62, 62]) lada(11, 4, 12, 'jarn', q, y, 6, rs);
    // handduken: hänger över ribban
    {
      const m = karta(duk(512, 1536, (g, W, H) => { g.fillStyle = '#cfc6ab'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 4) { g.fillStyle = `rgba(90,76,40,${0.05 + R() * 0.06})`; g.fillRect(0, y, W, 1.6); } for (let x = 0; x < W; x += 5) { g.fillStyle = `rgba(255,250,230,${R() * 0.09})`; g.fillRect(x, 0, 2, H); } for (const yy of [60, 100, H - 130, H - 90]) { g.fillStyle = '#7a2b26'; g.fillRect(0, yy, W, 22); } flackar(g, W, H, 18, (a) => `rgba(110,90,40,${a})`, 0.06, 0.24, 40, 170); }), { r: 1, dubbel: true });
      const y0 = 34 + 9 * 29 + 4.4; const g = new THREE.PlaneGeometry(56, 150, 44, 90); const q = g.attributes.position; const z0 = 26;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i); const s = 75 - q.getY(i); const fram = 96; const v = (x * 0.24) + 0.6 * Math.sin(s * 0.03); let y; let z; if (s < fram) { const d = fram - s; y = y0 - d; z = z0 + 8.4 + (2.6 * Math.sin(v * 1.3) + 1.2 * Math.sin(v * 2.7 + 1)) * Math.min(1, d / 40); } else { const d = s - fram; const b = Math.min(1, d / 9); y = y0 + 1.2 * Math.sin(b * Math.PI) - Math.max(0, d - 9); z = z0 + 8.4 - 15 * b; } q.setXYZ(i, 24 + x * (1 - 0.05 * Math.sin(Math.max(0, y0 - y) * 0.03)), y, z); }
      g.computeVertexNormals(); nat(g, 'krita', rs).material = m;
    }
    // hantlarna på hantelstället (det och huvudena är med i stomme, stereoStomme)
    for (const [h, kg] of kit.hantlar) hex(h, kg);
  }

  // ---------- hinken under röret som droppar ----------

  {
    const h = G(MATT.hink.x, 0, MATT.hink.z);
    nat(new THREE.CylinderGeometry(30, 22, 52, 64, 1, true), 'zink', h).position.y = 26; for (const y of [17, 36]) { const q = nat(new THREE.TorusGeometry(22 + (y / 52) * 8 + 0.2, 0.9, 8, 64), 'zink', h); q.rotation.x = Math.PI / 2; q.position.y = y; }
    const k = nat(new THREE.TorusGeometry(30.2, 1.6, 10, 72), 'zink', h); k.rotation.x = Math.PI / 2; k.position.y = 52;
    const b = nat(new THREE.TorusGeometry(31, 0.8, 8, 60, Math.PI), 'zink', h); b.position.y = 47; b.rotation.set(1.2, 0.3, Math.PI);
    const va = nat(new THREE.CircleGeometry(28, 48), 'vatten', h, false); va.rotation.x = -Math.PI / 2; va.position.y = 40;
  }

  // Trappan upp till gatan (stegen, muren och trapphuset är med i stomme): järn i kanten på varje steg, räcket, och
  // porten från insidan. gata: ljuset i trapphuset (p varifrån, m vart, s hur starkt, v hur brett; gym.html).
  const T = MATT.trappa; const H = trapphuset(MATT); let gata;
  {
    // ett rör med rundade ändar
    const stang = (a, b, r) => { pinne(a, b, r, 'jarn', grupp, 18); for (const q of [a, b]) { const k = nat(new THREE.SphereGeometry(r, 16, 12), 'jarn'); k.position.copy(q); } };
    const xm = (T.x0 + T.x1) / 2; const w = T.x1 - T.x0;
    for (let i = 0; i < H.n; i++) { const [d, y] = H.nos(i); lada(w - 3, 1.6, 4, 'stal', xm, y - 0.1, BAK + d - 1.6, grupp, 0.6); }
    // räcket står på muren: vågrätt på vilplanet och sedan längs stegen, med en böj längst ner
    const xr = H.X - 4.5; const fot = H.fot - 10; const y = (d) => (d <= T.plan ? T.topp : T.topp - ((d - T.plan) / T.djup) * H.h) + 2; const P = (d, o) => V(xr, y(d) + o, BAK + d);
    for (const [o, r] of [[90, 2.3], [46, 1.4]]) { stang(P(7, o), P(T.plan, o), r); stang(P(T.plan, o), P(fot, o), r); }
    stang(P(fot, 90), P(fot, 0), 2.3); for (const d of [7, T.plan]) pinne(P(d, 0), P(d, 90), 2, 'jarn', grupp, 14); for (let i = 1; i < 7; i++) { const d = T.plan + ((fot - T.plan) * i) / 7; pinne(P(d, 0), P(d, 90), 1.5, 'jarn', grupp, 12); }
    if (T.mitt) { const xl = T.x0 - 4.5; const Q = (d, o) => V(xl, y(d) + o, BAK + d); for (const [o, r] of [[90, 2.3], [46, 1.4]]) { stang(Q(7, o), Q(T.plan, o), r); stang(Q(T.plan, o), Q(fot, o), r); } stang(Q(fot, 90), Q(fot, 0), 2.3); for (const d of [7, T.plan]) pinne(Q(d, 0), Q(d, 90), 2, 'jarn', grupp, 14); for (let i = 1; i < 7; i++) { const d = T.plan + ((fot - T.plan) * i) / 7; pinne(Q(d, 0), Q(d, 90), 1.5, 'jarn', grupp, 12); } }
    if (T.lag) {
      // SKISS: porten ur gatubilden (porten i rum-fasad.js: 210 × 504), sedd inifrån, alltså spegelvänd
      const k = T.dw / 210; const G0 = T.topp; const hk = T.dh / 504; const X = (px) => xm + (105 - px) * k; const Y = (py) => G0 + (504 - py) * hk; const z = BAK;
      const valv = (s, g, dx = 0) => { const w = 105 * k + g; const t = Y(0) + g; const b = G0 + dx; const m = Y(90); s.moveTo(xm - w, b); s.lineTo(xm - w, m); s.quadraticCurveTo(xm - w, t, xm, t); s.quadraticCurveTo(xm + w, t, xm + w, m); s.lineTo(xm + w, b); s.lineTo(xm - w, b); return s; };
      const ut = (form, dj, m, z0) => { const q = nat(new THREE.ExtrudeGeometry(form, { depth: dj, bevelEnabled: false, curveSegments: 40 }), m); q.position.z = z0; return q; };
      // omfattningen i sten, som ute
      { const s = valv(new THREE.Shape(), 13); s.holes.push(valv(new THREE.Path(), 0, 0.01)); ut(s, 15, 'puts', z); }
      ut(valv(new THREE.Shape(), 0.5), 3, 'port', z + 1);
      // bladen: ramen står ut, fyllningarna är nedsänkta
      const bit = (x0, y0, x1, y1, d, m = 'port', r = 0.8) => lada(Math.abs(X(x1) - X(x0)), Math.abs(Y(y1) - Y(y0)), d, m, (X(x0) + X(x1)) / 2, (Y(y0) + Y(y1)) / 2, z + 4 + d / 2, grupp, r);
      for (const o of [0, 105]) { bit(o + 1, 99, o + (o ? 10 : 16), 502, 5); bit(o + (o ? 89 : 95), 99, o + 104, 502, 5); for (const [p, q] of [[99, 116], [276, 300], [480, 502]]) bit(o + (o ? 9 : 15), p, o + (o ? 90 : 96), q, 4.7); for (const [p, q] of [[124, 268], [308, 472]]) bit(o + (o ? 18 : 24), p, o + (o ? 81 : 87), q, 2.2, 'port', 1); }
      bit(0, 90, 210, 99, 8, 'port', 1);
      // springan mellan bladen och vid tröskeln, titthålet: lyktan ute lyser in
      const lj = (x, yy, w, h, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lys('#ffc873', s)); m.position.set(x, yy, z + 9.4); grupp.add(m); };
      lj(xm, (Y(300) + Y(498)) / 2, 0.9, Y(300) - Y(498), 0.9); lj(xm, G0 + 1.4, T.dw * 0.8, 1, 0.8); { const m = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), lys('#e0a850', 1.2)); m.position.set(X(154), Y(178), z + 9.6); grupp.add(m); }
      // handtaget och långskylten
      lada(6, 25, 1.4, 'massing', X(120), Y(287), z + 9.6, grupp, 0.6); pinne(V(X(120), Y(280), z + 9), V(X(120), Y(280), z + 15), 1.4, 'massing', grupp, 14); pinne(V(X(120), Y(280), z + 15), V(X(146), Y(280), z + 15), 1.4, 'massing', grupp, 14);
      // överljuset
      { const s = new THREE.Shape(); const w = 93 * k; const t = Y(14); const b = Y(90); s.moveTo(xm - w, b); s.quadraticCurveTo(xm - w, t, xm, t); s.quadraticCurveTo(xm + w, t, xm + w, b); s.lineTo(xm - w, b);
        const g = new THREE.ShapeGeometry(s, 40); const p = g.attributes.position; const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - xm + w) / (2 * w), (p.getY(i) - b) / (t - b));
        const m = new THREE.Mesh(g, karta(duk(512, 256, (c, W, HH) => { c.fillStyle = '#6b4c24'; c.fillRect(0, 0, W, HH); const q = c.createRadialGradient(W * 0.2, HH * 0.35, 0, W * 0.2, HH * 0.35, W * 0.85); q.addColorStop(0, '#ffe6b0'); q.addColorStop(0.35, '#e6b465'); q.addColorStop(1, 'rgba(120,84,40,0)'); c.fillStyle = q; c.fillRect(0, 0, W, HH); const l = c.createLinearGradient(0, HH * 0.6, 0, HH); l.addColorStop(0, 'rgba(30,20,8,0)'); l.addColorStop(1, 'rgba(30,20,8,.45)'); c.fillStyle = l; c.fillRect(0, 0, W, HH); }), { lyser: 1.25 })); m.position.z = z + 4.6; grupp.add(m); }
      lada(3, Y(14) - Y(92), 5, 'port', xm, (Y(14) + Y(92)) / 2, z + 6, grupp, 0.6);
      // lyktan, samma som ute
      if (MATT.lykta) { const L = MATT.lykta; const g = G(L.x, L.y, z + 24); g.scale.setScalar(1.15); lada(3, 3, 22, 'jarn', 0, 21, -12, g, 0.6); lada(9, 16, 2, 'jarn', 0, 18, -22.5, g, 0.6); pinne(V(0, 21, 0), V(0, 15, 0), 1.2, 'jarn', g, 10);
        const tak = nat(new THREE.CylinderGeometry(6, 13, 6, 4), 'jarn', g); tak.position.y = 13; tak.rotation.y = Math.PI / 4; tak.castShadow = false; const bo = nat(new THREE.CylinderGeometry(7.6, 7.6, 2.6, 4), 'jarn', g); bo.position.y = -15; bo.rotation.y = Math.PI / 4; bo.castShadow = false;
        const q = new THREE.Mesh(new THREE.CylinderGeometry(10, 7, 24, 4), lys('#ffcf7a', 2.6)); q.position.y = -2; q.rotation.y = Math.PI / 4; g.add(q); for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) pinne(V(sx * 7.2, 10, sz * 7.2), V(sx * 5.1, -14, sz * 5.1), 0.7, 'jarn', g, 8); }
      gata = { p: [xm + 6, G0 + T.dh - 24, BAK + 46], m: [xm, 60, BAK + 330], s: 2.1e5, v: 1.0, lykta: MATT.lykta && [MATT.lykta.x, MATT.lykta.y - 2, BAK + 44] };
    } else {
    // Porten: två dörrblad i brunt trä med frostade rutor, som ljuset från gatan lyser igenom, och det välvda fönstret över
    const G0 = T.topp; const DW = 96; const DH = 210; const z = BAK;
    const ruta = (bw, bh, x, yy, valv) => {
      const g = valv ? new THREE.ShapeGeometry(new THREE.Shape().moveTo(-bw / 2, 0).lineTo(bw / 2, 0).lineTo(bw / 2, bh * 0.45).quadraticCurveTo(bw / 2, bh, 0, bh).quadraticCurveTo(-bw / 2, bh, -bw / 2, bh * 0.45).lineTo(-bw / 2, 0), 20) : new THREE.PlaneGeometry(bw, bh);
      const m = new THREE.Mesh(g, valv ? lys('#e3b26c', 0.9) : karta(duk(192, 512, (c, W, HH) => { const l = c.createLinearGradient(0, 0, 0, HH); l.addColorStop(0, '#cf9e5c'); l.addColorStop(0.45, '#ecc384'); l.addColorStop(1, '#a98a5e'); c.fillStyle = l; c.fillRect(0, 0, W, HH); const q = c.createRadialGradient(W * 0.6, HH * 0.3, 0, W * 0.6, HH * 0.3, W * 0.9); q.addColorStop(0, 'rgba(255,240,205,.65)'); q.addColorStop(1, 'rgba(255,240,205,0)'); c.fillStyle = q; c.fillRect(0, 0, W, HH); for (let x = 0; x < W; x += 3) { c.fillStyle = `rgba(70,44,16,${0.03 + 0.05 * Math.abs(Math.sin(x * 12.9))})`; c.fillRect(x, 0, 1.5, HH); } }), { lyser: 1.1 })); m.position.set(x, yy, z + 9.4); grupp.add(m);
    };
    lada(DW + 13, 5, 14, 'betong', xm, G0 + 2, z + 6, grupp, 1); for (const s of [-1, 1]) lada(7, DH + 4, 11, 'ek', xm + s * (DW / 2 + 3.5), G0 + DH / 2, z + 5.5, grupp, 1.2); lada(DW + 14, 9, 12, 'ek', xm, G0 + DH + 4, z + 6, grupp, 1.2);
    for (const s of [-1, 1]) {
      const cx = xm + (s * DW) / 4; const bw = DW / 2 - 1.2; const kar = 7.5; const mb = bw - 2 * kar;
      lada(bw, DH - 6, 3, 'ek', cx, G0 + DH / 2 + 2, z + 6, grupp, 0.6); for (const q of [-1, 1]) lada(kar, DH - 6, 3, 'ek', cx + q * (bw / 2 - kar / 2), G0 + DH / 2 + 2, z + 9, grupp, 0.8);
      for (const [y0, hh] of [[9, 12], [82, 10], [DH - 6, 9]]) lada(mb + 1, hh, 3, 'ek', cx, G0 + y0, z + 9, grupp, 0.8); lada(mb - 5, 52, 2.4, 'ek', cx, G0 + 46, z + 8, grupp, 1.2);
      ruta(mb, DH - 98, cx, G0 + 87 + (DH - 98) / 2, false); lada(mb, 2.6, 3, 'ek', cx, G0 + 146, z + 10, grupp, 0.6);
    }
    // (handtaget och låset, och sparkplåten nertill)
    pinne(V(xm + 5, G0 + 98, z + 10), V(xm + 5, G0 + 98, z + 16), 1.3, 'krom', grupp, 14); pinne(V(xm + 5, G0 + 98, z + 15), V(xm + 17, G0 + 98, z + 15), 1.2, 'krom', grupp, 14); lada(5, 17, 1.2, 'krom', xm + 5, G0 + 94, z + 10.8, grupp, 0.5);
    ruta(DW - 6, 58, xm, G0 + DH + 9, true); lada(3, 58, 4, 'ek', xm, G0 + DH + 37, z + 9, grupp, 0.6);
    gata = { p: [xm + 8, 745, -125], m: [xm, 120, -110], s: 1e6, v: 0.85 };
    }
  }
  // stenlyftet i München 1967: sist, så att slumpen i allt annat är som förut
  { const A = MATT.sten; const m = karta(duk(1120, 1600, (g) => { g.scale(2, 2); stenlyftet(g, { papper, flackar, R }); }), { r: 0.75 }); m.alphaTest = 0.5; lapp(A.w, A.w / 0.7, A.x, A.y, 'krita', A.vrid, 6).material = m; }

  // stereon, kassettstället och lappen med kanalerna
  stereon(kit, { THREE, RoundedBoxGeometry, G, duk, karta, papper, flackar, lapp, R }, { MATT });

  // spegelns ram (glaset med spegelbilden ligger i rum-gym-spegel.js; det mörka här bakom syns bara i skuggorna)
  {
    const P = spegelPlan(THREE, MATT); const g = G(P.C.x, P.C.y, P.C.z); g.quaternion.copy(P.q); const B = 8;
    lada(P.w + 4, P.h + 4, 3, 'svart', 0, 0, -2.2, g, 0.5);
    for (const s of [-1, 1]) { lada(P.w + 2 * B, B, 7, 'ramv', 0, s * (P.h + B) / 2, 0, g, 1.8); lada(B, P.h, 6.4, 'rams', s * (P.w + B) / 2, 0, 0, g, 1.8); }
  }

  return { ror, gata, RAND };
}

// Rummets främre del, bakom kameran: den syns bara i spegeln. En vägg till, och klädskåpen med bänken framför (längs
// vänstra väggen).
export function framsidan(kit, { THREE }, { MATT }) {
  const { nat, lada, pinne, plan, V, grupp } = kit; const { TAK, BAK, SB } = MATT; const fram = BAK + 1500;
  plan(2 * SB, TAK, 'vagg', 0, TAK / 2, fram).rotation.y = Math.PI;
  const g = new THREE.Group(); grupp.add(g); g.position.set(-SB, 0, 330); g.rotation.y = Math.PI / 2; g.scale.x = -1;
  const n = 17; const B = 41; const H = 192; const D = 44;
  lada(n * B, 12, D - 6, 'svart', (n * B) / 2, 6, D / 2, g);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * B; const s = nat(new THREE.BoxGeometry(B, H, D - 3), 'stal', g); s.position.set(x, 12 + H / 2, (D - 3) / 2);
    // (en dörr står på glänt)
    const d = new THREE.Group(); d.position.set(x - B / 2 + 1.4, 12 + H / 2, D - 2); g.add(d); if (i === 4) d.rotation.y = -0.5;
    lada(B - 2.8, H - 5, 2.4, i % 5 === 3 ? 'jarn' : 'stal', (B - 2.8) / 2, 0, 0, d, 0.8);
    for (let j = 0; j < 5; j++) { lada(19, 1.5, 1, 'svart', (B - 2.8) / 2, H / 2 - 16 - j * 4.2, 1.1, d, 0.2); lada(19, 1.5, 1, 'svart', (B - 2.8) / 2, -H / 2 + 16 + j * 4.2, 1.1, d, 0.2); }
    lada(2.6, 11, 3, 'krom', B - 7.5, 4, 2.2, d, 0.8); lada(9, 5, 0.8, 'emaljin', (B - 2.8) / 2, H / 2 - 44, 1.5, d, 0.3);
  }
  lada(n * B - 90, 4, 32, 'traliggande', (n * B) / 2, 45, D + 74, g, 1.4); for (const x of [70, (n * B) / 2, n * B - 70]) for (const q of [-11, 11]) pinne(V(x, 0, D + 74 + q), V(x, 44, D + 74 + q), 2.2, 'jarn', g, 12);
}
