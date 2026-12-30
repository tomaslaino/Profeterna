// Allt i gymmet AK Tretton som bara finns i bilden av rummet: rören, glödlamporna, ribbstolen, hantelstället, bandspelarens
// låda, affischen, tavlans ram … (det gänget kan stå bakom eller på ligger i stomme, public/rum-gym-lokal.js).
// YTOR: namnet på ytan → vilken (gym-ytor.js), färg, sträv, metall.
import { svarv, skivForm, skivBild, SKIVOR, FONSTER, RAND, trapphuset } from '/rum-gym-lokal.js';
import { spegelPlan } from '/rum-gym-spegel.js';
import { sm94 } from './gym-sm94.js';
import { stenlyftet } from './gym-stenlyftet.js';

export const YTOR = {
  vagg: { yta: 'vagg' }, golv: { yta: 'golv', env: 0.55 }, tak: { yta: 'tak' }, plattform: { yta: 'plattform' }, matta: { yta: 'matta' },
  jarn: { yta: 'metall', farg: '#2f2f29', r: 0.6, m: 0.3, skav: 0.06 }, stal: { yta: 'metall', farg: '#4a5358', r: 0.4, m: 0.35, skav: 0.05 },
  krom: { yta: 'metall', farg: '#cfd2d0', r: 0.2, m: 1, skav: -0.1 }, zink: { yta: 'metall', farg: '#9aa1a2', r: 0.42, m: 0.85, skav: 0, dubbel: true },
  rorm: { yta: 'metall', farg: '#8f8a74', r: 0.45, m: 0.1, skav: 0.05 }, rost: { yta: 'metall', farg: '#6b4128', r: 0.85, m: 0.1, skav: 0.16 }, emaljut: { yta: 'metall', farg: '#26372e', r: 0.3, m: 0, skav: 0.03 }, emaljin: { yta: 'slat', farg: '#e8e2cf', r: 0.4, dubbel: true },
  lind: { yta: 'lind', farg: '#c6bd9f' }, galon: { yta: 'galon', farg: '#7d211d' }, tejp: { yta: 'tejp', farg: '#a4a8aa' },
  gummi: { yta: 'slat', farg: '#1b1c1e', r: 0.8 }, plast: { yta: 'slat', farg: '#232528', r: 0.38 }, plastljus: { yta: 'slat', farg: '#5d6266', r: 0.35, m: 0.4 }, svart: { yta: 'slat', farg: '#0b0b0c', r: 0.5 },
  plywood: { yta: 'traliggande', farg: '#a77f49' }, trastaende: { yta: 'trastaende', farg: '#b98a4e' }, traliggande: { yta: 'traliggande', farg: '#c0925a' }, tralangs: { yta: 'tralangs', farg: '#c0925a' }, ramv: { yta: 'traliggande', farg: '#7c5630' }, rams: { yta: 'trastaende', farg: '#7c5630' },
  krita: { yta: 'slat', farg: '#f0eee4', r: 0.95 }, svamp: { yta: 'slat', farg: '#4a4038', r: 1 }, bakelit: { yta: 'slat', farg: '#3a332a', r: 0.3 }, vatten: { yta: 'slat', farg: '#1c2626', r: 0.04 },
  kalk: { yta: 'slat', farg: '#a59c7e', r: 0.95 }, betong: { yta: 'slat', farg: '#8e897a', r: 0.85 }, mur: { yta: 'vagg' }, ek: { yta: 'trastaende', farg: '#5a4430' },
};

const DAMM = 0.09; // hur mycket ljus som syns i dammet under en lampa

export function saker(kit, { THREE, RoundedBoxGeometry, duk, karta, lys }, { TEL, MATT }) {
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
    const x = q * (SB - ut); const lack = m === 'rost' && q === hs; const upp = !TEL && q < 0; const kr = m === 'lind' ? 24 : KR; const zu = upp ? MATT.trappa.hal + 30 : 0; const z0 = lack ? hi.ror + KR : upp ? zu + kr : BAK; const ytan = m === 'lind' ? 'zink' : m;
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
  const stup = TEL ? -SB + 40 : SB - 50; const vz = BAK + 30;
  pinne(V(stup, 0, vz), V(stup, TAK, vz), 13, 'rorm', grupp, 36); flans(V(stup, TAK, vz), V(0, -1, 0), 13, 'rorm');
  for (const y of [26, 250]) { pinne(V(stup, y, vz), V(stup, y + 15, vz), 16.4, 'rorm', grupp, 36); pinne(V(stup, y + 15, vz), V(stup, y + 17, vz), 14.6, 'rorm', grupp, 36); }
  for (const y of [150, 380]) { lada(34, 4, 3, 'jarn', stup, y, BAK + 14); pinne(V(stup, y - 2, vz), V(stup, y + 2, vz), 14, 'jarn', grupp, 36); }

  // Glödlamporna (skärmarna är med i stomme), och ljuset som syns i dammet under dem: en strut som tonar ut mot golvet
  const ror = [];
  const strut = duk(256, 256, (g) => {
    const im = g.createImageData(256, 256); const r0 = 40; const r1 = TEL ? 180 : 230;
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const v = j / 255; const k = Math.max(0, 1 - Math.abs((i / 255) * 2 - 1) / ((r0 + (r1 - r0) * v) / r1)); const p = (j * 256 + i) * 4; const a = 255 * (k * k * (3 - 2 * k)) * (1 - v) ** 1.3; im.data[p] = im.data[p + 1] = im.data[p + 2] = a; im.data[p + 3] = 255; }
    g.putImageData(im, 0, 0);
  });
  for (const [x, z, y, damm = 1] of MATT.lampor) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), lys('#ffe3b4', 9)); b.scale.y = 1.15; b.position.set(x, y + 15, z); grupp.add(b);
    ror.push({ x, y: y + 26, z, l: 10, f: [1, 0.86, 0.62], s: 1.05 });
    if (damm) { const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(strut), color: new THREE.Color('#ffe2ac').multiplyScalar(DAMM * damm), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(TEL ? 360 : 460, y), m); q.position.set(x, y / 2, z - 30); grupp.add(q); }
  }
  // eldosan i taket och röret ner till klockan
  if (!TEL) { const K = MATT.klocka; const kx = K.x; const z = BAK + 3; pinne(V(kx, K.y + 30 * K.s, z), V(kx, TAK, z), 1.7, 'rorm', grupp, 12); for (let y = K.y + 60; y < TAK - 50; y += 60) lada(9, 3, 2.6, 'zink', kx, y, z); lada(20, 20, 9, 'bakelit', kx, TAK - 70, BAK + 5, grupp, 2); }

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
  if (!TEL) {
    { const A = MATT.affisch; lapp(A.w, A.w / 0.7, A.x, A.y, 'krita', 0.02, 7).material = karta(duk(1120, 1600, (g) => { g.scale(2, 2); papper(g, 560, 800, '#d9c78f'); sm94(g); }), { r: 0.6 }); }
    lapp(58, 43, MATT.lapp.x, MATT.lapp.y, 'krita', -0.05, 4).material = karta(duk(640, 480, (g, W, H) => { papper(g, W, H, '#f4efdd'); g.fillStyle = '#23201a'; g.textAlign = 'center'; g.font = '700 116px Caveat'; g.fillText('Torka av', W / 2, 216); g.fillText('bänken!', W / 2, 340); g.fillStyle = 'rgba(214,196,120,.6)'; g.fillRect(W / 2 - 70, 0, 140, 46); }), { r: 0.85 });
  }

  // ---------- redskapen längs väggarna ----------

  const skivkartor = new Map();
  const skivMat = (kg) => { if (!skivkartor.has(kg)) skivkartor.set(kg, karta(duk(1024, 1024, (g) => skivBild(g, kg, 0, 0, 1024)), { r: 0.55, damm: 1 })); return skivkartor.get(kg); };
  const lutad = (x, kg, z = BAK + 24, a = 0.28, vrid = 0.2) => { const [, , rad] = SKIVOR[kg]; const h = G(x, rad * Math.cos(a) + 1, z); h.rotation.x = Math.PI / 2 - a; const q = nat(skivForm(THREE, kg, 96), 'gummi', h); q.material = skivMat(kg); q.rotation.y = vrid; };
  for (const [i, [x, kg]] of MATT.lutade.entries()) lutad(x, kg, BAK + 24, 0.28, [0.25, -0.5, 0.35][i % 3]);
  const hex = (g, x, y, z, s, kg) => {
    const h = G(x, y, z, g); h.scale.setScalar(s); h.rotation.x = Math.PI / 2;
    pinne(V(0, -15, 0), V(0, 15, 0), 3, 'krom', h, 20);
    for (const q of [-1, 1]) { const b = nat(svarv(THREE, [[0, 7], [11.6, 7], [14, 4.8], [14, -4.8], [11.6, -7], [3, -7]], 6), 'gummi', h); b.position.y = q * 20; b.rotation.y = Math.PI / 6; }
    const n = nat(new THREE.PlaneGeometry(15, 11), 'svart', h, false); n.material = karta(duk(240, 176, (c, W, H) => { c.fillStyle = '#d9d5c6'; c.textAlign = 'center'; c.font = '150px "Alfa Slab One"'; c.fillText(kg, W / 2, 142); }), { r: 0.7, klar: true }); n.position.y = 27.15; n.rotation.x = -Math.PI / 2; n.receiveShadow = true;
  };
  if (!TEL) {
    // ribbstolen från skolans gymnastiksal
    const [rv, rz] = MATT.ribbstol; const rs = G(rv * SB, 0, rz); rs.rotation.y = -rv * Math.PI / 2;
    for (const q of [-62, 0, 62]) lada(7, 390, 15, 'trastaende', q, 195, 17, rs, 1.6);
    for (let i = 0; i < 13; i++) { const y = 34 + i * 29; const b = pinne(V(-64, y, 26), V(64, y, 26), 3.6, 'tralangs', rs, 20); b.scale.z = 1.35; }
    for (const y of [70, 320]) for (const q of [-62, 62]) lada(11, 4, 12, 'jarn', q, y, 6, rs);
    // handduken: hänger över ribban
    {
      const m = karta(duk(512, 1536, (g, W, H) => { g.fillStyle = '#cfc6ab'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 4) { g.fillStyle = `rgba(90,76,40,${0.05 + R() * 0.06})`; g.fillRect(0, y, W, 1.6); } for (let x = 0; x < W; x += 5) { g.fillStyle = `rgba(255,250,230,${R() * 0.09})`; g.fillRect(x, 0, 2, H); } for (const yy of [60, 100, H - 130, H - 90]) { g.fillStyle = '#7a2b26'; g.fillRect(0, yy, W, 22); } flackar(g, W, H, 18, (a) => `rgba(110,90,40,${a})`, 0.06, 0.24, 40, 170); }), { r: 1, dubbel: true });
      const y0 = 34 + 9 * 29 + 4.4; const g = new THREE.PlaneGeometry(56, 150, 44, 90); const q = g.attributes.position; const z0 = 26;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i); const s = 75 - q.getY(i); const fram = 96; const v = (x * 0.24) + 0.6 * Math.sin(s * 0.03); let y; let z; if (s < fram) { const d = fram - s; y = y0 - d; z = z0 + 8.4 + (2.6 * Math.sin(v * 1.3) + 1.2 * Math.sin(v * 2.7 + 1)) * Math.min(1, d / 40); } else { const d = s - fram; const b = Math.min(1, d / 9); y = y0 + 1.2 * Math.sin(b * Math.PI) - Math.max(0, d - 9); z = z0 + 8.4 - 15 * b; } q.setXYZ(i, 24 + x * (1 - 0.05 * Math.sin(Math.max(0, y0 - y) * 0.03)), y, z); }
      g.computeVertexNormals(); nat(g, 'krita', rs).material = m;
    }
    // hantelstället
    const hx = MATT.hylla; const g = G(hx, 0, BAK + 34);
    for (const s of [-1, 1]) { lada(7, 116, 7, 'stal', s * 80, 58, 13, g, 1.4); lada(7, 116, 7, 'stal', s * 80, 58, -13, g, 1.4); lada(9, 4, 40, 'stal', s * 80, 2, 0, g); lada(6, 5, 26, 'stal', s * 80, 113, 0, g); }
    for (const [i, y] of [33, 84].entries()) {
      for (const z of [-11, 13]) lada(158, 5, 4, 'stal', 0, y, z, g, 1); const b = lada(158, 1.6, 30, 'stal', 0, y - 1.5, 1, g, 0.5); b.rotation.x = 0.12;
      for (let j = 0; j < 5; j++) hex(g, -62 + j * 31, y + 15.5, 5, i ? 0.8 : 0.97, i ? 5 + j : 12 + j * 2);
    }
    lada(170, 3, 42, 'plywood', 0, 116.4, 0, g, 0.6);
    // burken
    if (MATT.burk) {
    const bu = G(MATT.burk[0], 0, MATT.burk[1]); bu.rotation.y = 0.5;
    nat(new THREE.CylinderGeometry(25, 25, 54, 64, 1, true), 'gummi', bu).material = karta(duk(2048, 512, (c, W, H) => { c.scale(2, 2); W = 1024; H = 256; c.fillStyle = '#d2ab28'; c.fillRect(0, 0, W, H); c.fillStyle = '#15161a'; c.fillRect(0, 0, W, 34); c.fillRect(0, H - 26, W, 26); c.fillStyle = '#9c241c'; c.font = '104px Anton'; c.textAlign = 'center'; for (const q of [256, 768]) c.fillText('GAINER', q, 160); c.font = '30px Skrivmaskin'; c.fillStyle = '#15161a'; for (const q of [256, 768]) c.fillText('5 KG BANAN', q, 206); flackar(c, W, H, 22, (a) => `rgba(60,44,14,${a})`, 0.05, 0.25, 20, 90); }), { r: 0.42 });
    bu.children[0].position.y = 28; sv([[0, 6], [23, 6], [26.4, 4.4], [26.4, -4], [25, -5]], 64, 'plast', bu, 0, 57, 0); sv([[25.4, 2], [25.4, -2], [0, -2]], 64, 'plast', bu, 0, 2, 0);
    }
  }

  // ---------- hinken under röret som droppar ----------

  {
    const h = G(MATT.hink.x, 0, MATT.hink.z);
    nat(new THREE.CylinderGeometry(30, 22, 52, 64, 1, true), 'zink', h).position.y = 26; for (const y of [17, 36]) { const q = nat(new THREE.TorusGeometry(22 + (y / 52) * 8 + 0.2, 0.9, 8, 64), 'zink', h); q.rotation.x = Math.PI / 2; q.position.y = y; }
    const k = nat(new THREE.TorusGeometry(30.2, 1.6, 10, 72), 'zink', h); k.rotation.x = Math.PI / 2; k.position.y = 52;
    const b = nat(new THREE.TorusGeometry(31, 0.8, 8, 60, Math.PI), 'zink', h); b.position.y = 47; b.rotation.set(1.2, 0.3, Math.PI);
    const va = nat(new THREE.CircleGeometry(28, 48), 'vatten', h, false); va.rotation.x = -Math.PI / 2; va.position.y = 40;
  }

  // ---------- bandspelaren ----------

  {
    const B = MATT.band; const g = G(B.x, B.y, B.z); g.rotation.y = B.vr || 0;
    lada(150, 74, 34, 'plast', 0, 37, 0, g, 5); lada(146, 13, 2.4, 'plastljus', 0, 64, 16.8, g, 1); lada(48, 44, 2, 'plastljus', 0, 30, 17, g, 1);
    for (const s of [-1, 1]) {
      const h = G(s * 48, 40, 17, g); h.rotation.x = Math.PI / 2;
      nat(svarv(THREE, [[19.5, 1.5], [21.6, 3.2], [24.4, 3.2], [25.6, 1.6], [25.6, -1]], 72), 'krom', h);
      nat(svarv(THREE, [[9.5, 1.6], [17.4, 3], [19.6, 1.6]], 72), 'svart', h); nat(new THREE.CircleGeometry(19.6, 60), 'svart', h, false).rotation.x = -Math.PI / 2;
      for (const r of [12, 14, 16]) { const q = nat(new THREE.TorusGeometry(r, 0.35, 6, 60), 'gummi', h); q.rotation.x = Math.PI / 2; q.position.y = 1.6 + (r - 9.5) * 0.18; }
      const d = G(s * 48 + s * 17, 13.5, 17, g); d.rotation.x = Math.PI / 2; nat(svarv(THREE, [[0, 1], [4.4, 1], [6, 1.8], [7, 0.4]], 36), 'svart', d);
      for (const [x, y] of [[-22, 12], [22, 12], [-22, 67], [22, 67]]) { const q = G(s * 48 + x * 0.98, y, 17, g); q.rotation.x = Math.PI / 2; nat(svarv(THREE, [[0, 0.8], [1.1, 0.7], [1.4, 0]], 12), 'zink', q); }
      lada(5, 20, 6, 'plast', s * 58, 82, -3, g, 1.6);
    }
    lada(122, 7, 9, 'plast', 0, 94, -3, g, 3); for (const s of [-1, 1]) pinne(V(s * 58, 88, -6.6), V(s * 58, 88, 0.6), 3, 'krom', g, 20);
    // kassettluckan, med ett band i
    lada(39, 25, 1.6, 'svart', 0, 34, 18, g, 1);
    const k = nat(new THREE.PlaneGeometry(35, 21), 'svart', g, false); k.position.set(0, 34, 18.95);
    k.material = karta(duk(700, 420, (c, W, H) => { c.fillStyle = '#1b1c1f'; c.fillRect(0, 0, W, H); c.fillStyle = '#c9c1a6'; c.beginPath(); c.roundRect(50, 50, W - 100, H - 120, 16); c.fill(); c.fillStyle = '#8f2a22'; c.fillRect(50, 190, W - 100, 44); c.fillStyle = '#26221b'; c.font = '700 92px Caveat'; c.textAlign = 'center'; c.fillText('Bänkblandning', W / 2, 142); c.fillStyle = '#101012'; c.beginPath(); c.roundRect(170, 214, W - 340, 104, 30); c.fill(); for (const x of [250, W - 250]) { c.fillStyle = '#e4dfd0'; c.beginPath(); c.arc(x, 266, 36, 0, 7); c.fill(); c.fillStyle = '#101012'; c.beginPath(); c.arc(x, 266, 20, 0, 7); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = '#e4dfd0'; c.save(); c.translate(x, 266); c.rotate(i * 1.047); c.fillRect(-4, -20, 8, 9); c.restore(); } } const gl = c.createLinearGradient(0, 0, W, H); gl.addColorStop(0.2, 'rgba(255,255,255,0)'); gl.addColorStop(0.32, 'rgba(255,255,255,.16)'); gl.addColorStop(0.42, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H); }), { r: 0.15 });
    for (let i = 0; i < 6; i++) lada(6.6, 5, 5, i === 0 ? 'svamp' : 'krom', -19 + i * 7.6, 14.5, 18.4, g, 0.8);
    // skalan och rattarna
    const s = nat(new THREE.PlaneGeometry(70, 8.4), 'svart', g, false); s.position.set(-9, 64, 18.1);
    s.material = karta(duk(1400, 168, (c, W, H) => { c.fillStyle = '#e2dcc2'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a2822'; c.font = '46px Anton'; c.textAlign = 'center'; c.fillText('FM', 70, 66); c.fillText('AM', 70, 146); for (let i = 0; i < 7; i++) { c.fillText([88, 92, 96, 100, 104, 106, 108][i], 220 + i * 180, 62); c.fillText([53, 60, 70, 90, 110, 140, 160][i], 220 + i * 180, 146); } for (let i = 0; i < 80; i++) c.fillRect(200 + i * 14.4, 74, 3, i % 5 ? 12 : 22); c.fillStyle = '#c22c1c'; c.fillRect(676, 0, 8, H); }), { r: 0.3 });
    for (const x of [38, 52]) { const q = G(x, 64, 18, g); q.rotation.x = Math.PI / 2; nat(svarv(THREE, [[0, 4.4], [4, 4.4], [4.8, 3.6], [5, 0]], 40), 'krom', q); }
    for (let i = 0; i < 3; i++) lada(3, 6, 2, 'krom', -64 + i * 5.4, 64, 18.4, g, 0.5);
    // (antennen är nedfälld, så att den inte korsar tavlan)
    pinne(V(70, 76, -12), V(-22, 79, -12), 0.8, 'krom', g, 10); pinne(V(70, 76, -12), V(20, 77.6, -12), 1.2, 'krom', g, 10); pinne(V(70, 72, -12), V(70, 78, -12), 2, 'krom', g, 14);
    if (B.hylla) { lada(172, 4.4, 44, 'plywood', B.x, B.y - 2.5, B.z); for (const q of [-1, 1]) { lada(4, 30, 4, 'stal', B.x + q * 62, B.y - 19, BAK + 3); const a = pinne(V(B.x + q * 62, B.y - 32, BAK + 4), V(B.x + q * 62, B.y - 6, B.z + 12), 1.6, 'stal'); a.castShadow = true; } }
  }

  // Strömbrytaren och uttaget på väggen, och sladden till bandspelaren
  {
    const B = MATT.band; const ux = TEL ? B.x - 60 : B.x + 118; const uy = TEL ? 214 : 52;
    lada(13, 13, 4, 'krita', ux, uy, BAK + 2, grupp, 1.6); const h = sv([[0, 0.6], [4, 0.6], [4.6, 1.4], [5, 0.4]], 32, 'krita', grupp, ux, uy, BAK + 4, Math.PI / 2);
    h.castShadow = false; const v = lada(6, 6, 6, 'plast', ux, uy, BAK + 7, grupp, 2);
    v.castShadow = true;
    const kurva = new THREE.CatmullRomCurve3(TEL ? [V(B.x - 70, B.y + 12, B.z - 14), V(B.x - 84, B.y - 20, BAK + 5), V(B.x - 80, B.y - 90, BAK + 3), V(ux - 4, uy + 10, BAK + 4), V(ux, uy, BAK + 9)] : [V(B.x + 70, B.y + 10, B.z - 14), V(B.x + 92, B.y - 8, BAK + 8), V(B.x + 100, B.y - 80, BAK + 4), V(B.x + 108, 24, BAK + 5), V(ux + 6, 34, BAK + 8), V(ux, uy, BAK + 9)]);
    nat(new THREE.TubeGeometry(kurva, 90, 0.8, 8), 'svart');
  }
  // Trappan upp till gatan (stegen, muren och trapphuset är med i stomme): järn i kanten på varje steg, räcket, och i datorn
  // porten från insidan. gata: ljuset i trapphuset (p varifrån, m vart, s hur starkt, v hur brett; gym.html).
  const T = MATT.trappa; const H = trapphuset(TEL, MATT); let gata;
  {
    // ett rör med rundade ändar
    const stang = (a, b, r) => { pinne(a, b, r, 'jarn', grupp, 18); for (const q of [a, b]) { const k = nat(new THREE.SphereGeometry(r, 16, 12), 'jarn'); k.position.copy(q); } };
    if (TEL) {
      const zm = BAK + T.bred / 2; const zr = BAK + T.bred - 5; const P = (i, o) => { const [x, y] = H.nos(i); return V(x + T.djup / 2, y + o, zr); }; const n = H.n - 1;
      for (let i = 0; i < H.n; i++) { const [x, y] = H.nos(i); lada(4, 1.6, T.bred - 3, 'stal', x + 1.6, y - 0.1, zm, grupp, 0.6); }
      stang(P(0, 0), P(0, 96), 2.6); stang(P(0, 92), P(n, 92), 2.2); stang(P(0, 47), P(n, 47), 1.4); for (let i = 2; i < H.n; i += 2) pinne(P(i, 0), P(i, 92), 1.5, 'jarn', grupp, 12);
      lada(6, 7, T.bred + 8, 'jarn', SB - 1, T.ut + 3, zm); lada(6, T.ut, 7, 'jarn', SB - 1, T.ut / 2, BAK + T.bred + 4);
      gata = { p: [SB + 190, 640, zm + 4], m: [T.x + 60, 30, zm + 10], s: 1.5e6, v: 0.62 };
    } else {
      const xm = (T.x0 + T.x1) / 2; const w = T.x1 - T.x0;
      for (let i = 0; i < H.n; i++) { const [d, y] = H.nos(i); lada(w - 3, 1.6, 4, 'stal', xm, y - 0.1, BAK + d - 1.6, grupp, 0.6); }
      // räcket står på muren: vågrätt på vilplanet och sedan längs stegen, med en böj längst ner
      const xr = H.X - 4.5; const fot = H.fot - 10; const y = (d) => (d <= T.plan ? T.topp : T.topp - ((d - T.plan) / T.djup) * H.h) + 2; const P = (d, o) => V(xr, y(d) + o, BAK + d);
      for (const [o, r] of [[90, 2.3], [46, 1.4]]) { stang(P(7, o), P(T.plan, o), r); stang(P(T.plan, o), P(fot, o), r); }
      stang(P(fot, 90), P(fot, 0), 2.3); for (const d of [7, T.plan]) pinne(P(d, 0), P(d, 90), 2, 'jarn', grupp, 14); for (let i = 1; i < 7; i++) { const d = T.plan + ((fot - T.plan) * i) / 7; pinne(P(d, 0), P(d, 90), 1.5, 'jarn', grupp, 12); }
      // Porten: två dörrblad i brunt trä med frostade rutor, som ljuset från gatan lyser igenom, och det välvda fönstret över
      const G0 = T.topp; const DW = 108; const DH = 210; const z = BAK;
      const ruta = (bw, bh, x, yy, valv) => {
        const g = valv ? new THREE.ShapeGeometry(new THREE.Shape().moveTo(-bw / 2, 0).lineTo(bw / 2, 0).lineTo(bw / 2, bh * 0.45).quadraticCurveTo(bw / 2, bh, 0, bh).quadraticCurveTo(-bw / 2, bh, -bw / 2, bh * 0.45).lineTo(-bw / 2, 0), 20) : new THREE.PlaneGeometry(bw, bh);
        const m = new THREE.Mesh(g, valv ? lys('#e3b26c', 0.9) : karta(duk(192, 512, (c, W, HH) => { const l = c.createLinearGradient(0, 0, 0, HH); l.addColorStop(0, '#cf9e5c'); l.addColorStop(0.45, '#ecc384'); l.addColorStop(1, '#a98a5e'); c.fillStyle = l; c.fillRect(0, 0, W, HH); const q = c.createRadialGradient(W * 0.6, HH * 0.3, 0, W * 0.6, HH * 0.3, W * 0.9); q.addColorStop(0, 'rgba(255,240,205,.65)'); q.addColorStop(1, 'rgba(255,240,205,0)'); c.fillStyle = q; c.fillRect(0, 0, W, HH); for (let x = 0; x < W; x += 3) { c.fillStyle = `rgba(70,44,16,${0.03 + 0.05 * Math.abs(Math.sin(x * 12.9))})`; c.fillRect(x, 0, 1.5, HH); } }), { lyser: 1.1 })); m.position.set(x, yy, z + 9.4); grupp.add(m);
      };
      lada(DW + 18, 5, 14, 'betong', xm, G0 + 2, z + 6, grupp, 1); for (const s of [-1, 1]) lada(8, DH + 4, 11, 'ek', xm + s * (DW / 2 + 4), G0 + DH / 2, z + 5.5, grupp, 1.2); lada(DW + 18, 9, 12, 'ek', xm, G0 + DH + 4, z + 6, grupp, 1.2);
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

  // spegelns ram (glaset med spegelbilden ligger i rum-gym-spegel.js; det mörka här bakom syns bara i skuggorna)
  {
    const P = spegelPlan(THREE, MATT); const g = G(P.C.x, P.C.y, P.C.z); g.quaternion.copy(P.q); const B = 8;
    lada(P.w + 4, P.h + 4, 3, 'svart', 0, 0, -2.2, g, 0.5);
    for (const s of [-1, 1]) { lada(P.w + 2 * B, B, 7, 'ramv', 0, s * (P.h + B) / 2, 0, g, 1.8); lada(B, P.h, 6.4, 'rams', s * (P.w + B) / 2, 0, 0, g, 1.8); }
  }

  return { ror, gata, RAND };
}

// Rummets främre del, bakom kameran: den syns bara i spegeln. En vägg till, och klädskåpen med bänken framför (i datorn
// längs vänstra väggen, i telefonen mitt emot spegeln).
export function framsidan(kit, { THREE }, { TEL, MATT }) {
  const { nat, lada, pinne, plan, V, grupp } = kit; const { TAK, BAK, SB } = MATT; const fram = BAK + 1500;
  plan(2 * SB, TAK, 'vagg', 0, TAK / 2, fram).rotation.y = Math.PI;
  const g = new THREE.Group(); grupp.add(g); if (TEL) { g.position.set(-470, 0, fram); g.rotation.y = Math.PI; g.scale.x = -1; } else { g.position.set(-SB, 0, 330); g.rotation.y = Math.PI / 2; g.scale.x = -1; }
  const n = TEL ? 11 : 17; const B = 41; const H = 192; const D = 44;
  lada(n * B, 12, D - 6, 'svart', (n * B) / 2, 6, D / 2, g);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * B; const s = nat(new THREE.BoxGeometry(B, H, D - 3), 'stal', g); s.position.set(x, 12 + H / 2, (D - 3) / 2);
    // (en dörr står på glänt)
    const d = new THREE.Group(); d.position.set(x - B / 2 + 1.4, 12 + H / 2, D - 2); g.add(d); if (i === (TEL ? 7 : 4)) d.rotation.y = -0.5;
    lada(B - 2.8, H - 5, 2.4, i % 5 === 3 ? 'jarn' : 'stal', (B - 2.8) / 2, 0, 0, d, 0.8);
    for (let j = 0; j < 5; j++) { lada(19, 1.5, 1, 'svart', (B - 2.8) / 2, H / 2 - 16 - j * 4.2, 1.1, d, 0.2); lada(19, 1.5, 1, 'svart', (B - 2.8) / 2, -H / 2 + 16 + j * 4.2, 1.1, d, 0.2); }
    lada(2.6, 11, 3, 'krom', B - 7.5, 4, 2.2, d, 0.8); lada(9, 5, 0.8, 'emaljin', (B - 2.8) / 2, H / 2 - 44, 1.5, d, 0.3);
  }
  lada(n * B - 90, 4, 32, 'traliggande', (n * B) / 2, 45, D + 74, g, 1.4); for (const x of [70, (n * B) / 2, n * B - 70]) for (const q of [-11, 11]) pinne(V(x, 0, D + 74 + q), V(x, 44, D + 74 + q), 2.2, 'jarn', g, 12);
}
