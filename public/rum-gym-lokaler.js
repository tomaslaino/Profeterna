// Åtta andra lokaler för AK Tretton (?rum-gym-lokal=b … i), att välja bland: samma redskap, samma krittavla och samma
// gäng som i källaren (a, rum-gym-lokal.js), men andra väggar, annat ljus och andra saker runt omkring.
//
//   b Gymnastiksalen     ribbstolar, basketkorg, höga fönster och lackat golv med linjer
//   c Garaget            garageporten, verktygstavlan, arbetsbänken och däcken
//   d Skyddsrummet       valv av betong, stålporten med ratt, våningssängar
//   e Bakgården          ute i snön, ljusslinga, oljefat med eld och piskställningen
//   f Under läktaren     trappstegen ovanför, och tunneln ut mot planen
//   g Boxningsklubben    ringen i rummet bredvid, säckar, päronboll och affischer
//   h Fabriken           tegel, välvda fönster, remskivor i taket och kugghjul
//   i Omklädningsrummet  kakel, plåtskåp och matchtröjor på krok
//
//   lokalen(id, TEL) → { matt: det som skiljer sig från MATTEN i rum-gym.js, bygg(u) → { tick(t) } }
//     u: byggverktygen i rum-gym-lokal.js. Det som står still läggs i u.fast (slås ihop efteråt), resten i u.ror.
//
// Redskapen står där de står, och vägarna mellan dem ska vara fria: saker ställs mot bakväggen (z under −280) eller
// utanför x = 610.

const LOKALER = {
  b: { matt: (T) => ({ TAK: T ? 880 : 620 }), bygg: gymnastiksalen },
  c: { matt: (T) => ({ TAK: T ? 800 : 566 }), bygg: garaget },
  d: { matt: (T) => ({ TAK: T ? 860 : 610, SB: T ? 330 : 760 }), bygg: skyddsrummet },
  e: { matt: (T) => ({ TAK: T ? 770 : 540, kamera: T ? { fov: 34, p: [0, 470, 1540], m: [0, 340, -40] } : { fov: 27, p: [0, 262, 1530], m: [0, 256, 0] } }), bygg: bakgarden },
  f: { matt: (T) => ({ TAK: T ? 1200 : 960 }), bygg: laktaren },
  g: { matt: (T) => ({ TAK: T ? 800 : 580 }), bygg: boxningen },
  h: { matt: (T) => ({ TAK: T ? 900 : 650 }), bygg: fabriken },
  i: { matt: (T) => ({ TAK: T ? 800 : 600 }), bygg: omkladningen },
};
export function lokalen(id, TEL) {
  const l = LOKALER[id];
  if (!l) return null;
  return { matt: { fonster: null, namn: null, hink: null, sack: null, lutade: TEL ? [] : [[176, 20]], ...l.matt(TEL) }, bygg: (u) => l.bygg(verktyg(u)) };
}

const NAMN = 'AK TRETTON';

// ---------- det som alla lokalerna bygger med ----------

function verktyg(u) {
  const { v, V, M, R, nat, lada, pinne, plan, flackar, scen, fast, ror, enkel, TEL, MATT } = u;
  const { THREE, LATT, canvasTex } = v;
  const { TAK, BAK, SB } = MATT;
  const DEG = Math.PI / 180;
  const korn = (g, W, H, n, ljus = 0.04, mork = 0.05) => { for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? `rgba(255,250,235,${ljus})` : `rgba(20,16,8,${mork})`; g.fillRect(R() * W, R() * H, 1 + R() * 7, 1 + R() * 4); } };
  // en vägg som bild: rita(g, s, W, H, X, Y), med X(cm från mitten) och Y(cm över golvet)
  const bild = (w, h, s, rita) => canvasTex(Math.round(w * s), Math.round(h * s), (g, W, H) => rita(g, s, W, H, (x) => (x + w / 2) * s, (y) => (h - y) * s));
  const skarp = LATT ? 1.1 : 1.5;
  const bakvagg = (rita, o = {}, hojd = TAK) => plan(2 * SB, hojd, bild(2 * SB, hojd, skarp, rita), 0, hojd / 2, BAK, fast, { roughness: 0.8, ...o });
  // väggen med hål i (hal: funktioner som ritar ett Path), och bilden på den
  function halvagg(rita, hal, o = {}) {
    const s = new THREE.Shape(); s.moveTo(-SB, 0); s.lineTo(SB, 0); s.lineTo(SB, TAK); s.lineTo(-SB, TAK); s.closePath();
    for (const h of hal) { const p = new THREE.Path(); h(p); s.holes.push(p); }
    const g = new THREE.ShapeGeometry(s, 28); const q = g.attributes.position; const t = g.attributes.uv;
    for (let i = 0; i < q.count; i++) t.setXY(i, (q.getX(i) + SB) / (2 * SB), q.getY(i) / TAK);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: bild(2 * SB, TAK, skarp, rita), roughness: 0.85, envMapIntensity: 0.2, ...o }));
    m.position.z = BAK; m.receiveShadow = true; fast.add(m);
    return m;
  }
  const rektangel = (x0, y0, x1, y1) => (p) => { p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.closePath(); };
  const sidor = (rita, o = {}, hojd = TAK) => { const t = bild(1500, hojd, 0.6, rita); for (const s of [-1, 1]) plan(1500, hojd, t, s * SB, hojd / 2, BAK + 750, fast, { roughness: 0.8, ...o }).rotation.y = -s * Math.PI / 2; };
  // golvet: rita(g, k, W, H, X, Z) i cm
  const golvet = (rita, o = {}) => { const n = LATT ? 768 : 1536; const w = 2 * Math.max(SB, 520); plan(w, 1500, canvasTex(n, n, (g, W, H) => rita(g, n / 1536, W, H, (x) => ((x + w / 2) / w) * W, (z) => ((z - BAK) / 1500) * H)), 0, 0, BAK + 750, fast, { roughness: 0.7, ...o }).rotation.x = -Math.PI / 2; };
  const taket = (rita, o = {}) => { plan(2 * SB, 1500, canvasTex(512, 512, rita), 0, TAK, BAK + 750, fast, o).rotation.x = Math.PI / 2; };
  // ljuset: en lampa kastar skuggor, de andra lyser bara
  function lampa(farg, styrka, p, m = [p[0], 0, -40], vinkel = 72, mjukt = 0.8) {
    const l = new THREE.SpotLight(farg, styrka, 0, vinkel * DEG, mjukt, 0);
    l.position.set(...p); l.target.position.set(...m); l.castShadow = !enkel;
    l.shadow.mapSize.set(LATT ? 1024 : 2048, LATT ? 1024 : 2048);
    l.shadow.bias = -0.0006; l.shadow.normalBias = 0.6; l.shadow.radius = 6; l.shadow.camera.near = 40; l.shadow.camera.far = 1800;
    scen.add(l, l.target);
    return l;
  }
  const sol = (farg, styrka, p, m = [0, 0, 0]) => { const l = new THREE.DirectionalLight(farg, styrka); l.position.set(...p); l.target.position.set(...m); scen.add(l, l.target); return l; };
  const himmel = (upp, ner, styrka) => { const l = new THREE.HemisphereLight(upp, ner, enkel ? 2.2 : styrka); scen.add(l); return l; };
  const lyser = (c) => new THREE.MeshBasicMaterial({ color: c });
  // en bild som lyser av sig själv: utsikten genom ett fönster
  const utsikt = (w, h, map, x, y, z, styrka = 0.8) => { const p = plan(w, h, map, x, y, z, fast, { color: '#000000', emissive: '#ffffff', emissiveIntensity: styrka, emissiveMap: map }); p.receiveShadow = false; return p; };
  // ljus i dammig luft: en genomskinlig fyrhörning som tonar ut, från kanten a–b till kanten d–c
  let toning = null;
  function strimma(a, b, c, d, farg, styrka) {
    toning = toning || canvasTex(8, 128, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#ffffff'); q.addColorStop(0.55, '#5a5a5a'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: toning, color: farg, transparent: true, opacity: styrka, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ror.add(m);
    return m;
  }
  function lysror(x, y, z, l, farg = '#f4ffe9', langs = false) {
    const g = new THREE.Group(); g.position.set(x, y, z); if (langs) g.rotation.y = Math.PI / 2; fast.add(g);
    lada(l + 16, 9, 30, M('#d5d2c0'), 0, 8, 0, g);
    for (const q of [-8, 8]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, l, 12), lyser(farg)); t.rotation.z = Math.PI / 2; t.position.set(0, 0, q); g.add(t); }
    g.traverse((m) => { m.castShadow = false; });
  }
  // text målad på en vägg med schablon, och slitet i den
  function schablon(g, s, text, x, y, fs, farg, slit = null, a = 'center') {
    g.save(); g.textAlign = a; g.fillStyle = farg; g.font = `${fs * s}px "Alfa Slab One"`; g.letterSpacing = `${fs * 0.1 * s}px`; g.fillText(text, x, y);
    const w = g.measureText(text).width;
    if (slit) for (let i = 0; i < w * 0.7; i++) { g.fillStyle = slit; g.fillRect(x - (a === 'center' ? w / 2 : 0) + R() * w, y - fs * s * 0.85 + R() * fs * s * 0.95, 1 + R() * 8, 1 + R() * 2.5); }
    g.restore();
  }
  // tegel eller kakel: rader, varannan förskjuten en halv sten
  function stenar(g, W, H, bw, bh, fog, farg, halv = true, y0 = 0) {
    for (let y = y0, r = 0; y < H; y += bh, r++) for (let x = halv && r % 2 ? -bw / 2 : 0; x < W; x += bw) { g.fillStyle = farg(R(), x, y); g.fillRect(x + fog / 2, y + fog / 2, bw - fog, bh - fog); }
  }
  // en säck i kedja; svänger svagt
  const sackar = [];
  function sack(x, z, y0, y1, farg = '#5a2f1e', rad = 36) {
    const g = new THREE.Group(); g.position.set(x, TAK, z); ror.add(g);
    pinne(V(0, y0 - TAK, 0), V(0, y1 - TAK, 0), rad, M(farg, { roughness: 0.42, envMapIntensity: 0.6 }), g, 32);
    pinne(V(0, y0 - TAK + 60, 0), V(0, y0 - TAK + 84, 0), rad + 0.8, u.tejp, g, 32);
    for (const q of [-1, 1]) pinne(V(q * rad * 0.75, y1 - TAK, 0), V(0, y1 - TAK + 50, 0), 1.6, u.krom, g, 8);
    pinne(V(0, y1 - TAK + 50, 0), V(0, 0, 0), 2, u.krom, g, 8);
    sackar.push(g);
  }
  const svang = (t) => sackar.forEach((g, i) => g.rotation.set(0.012 * Math.sin(t * 1.35 + i * 1.7), 0, 0.01 * Math.sin(t * 1.35 + 0.8 + i)));
  return { ...u, THREE, LATT, canvasTex, TAK, BAK, SB, DEG, korn, bild, bakvagg, halvagg, rektangel, sidor, golvet, taket, lampa, sol, himmel, lyser, utsikt, strimma, lysror, schablon, stenar, sack, svang };
}

// ---------- b: gymnastiksalen ----------

function gymnastiksalen(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, canvasTex, fast, ror, TEL, TAK, BAK, SB } = u;
  const tra = M('#b98a4c', { roughness: 0.45 });
  u.bakvagg((g, s, W, H, X, Y) => {
    g.fillStyle = '#dcd8c8'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 4000, 0.06, 0.03);
    flackar(g, W, H, 14, (a) => `rgba(120,110,80,${a})`, 0.03, 0.1, 60 * s, 200 * s);
    g.fillStyle = '#a9a694'; g.fillRect(0, Y(20), W, 20 * s);
    if (!TEL) u.schablon(g, s, NAMN, X(0), Y(545), 52, '#2c3a4a');
  });
  u.sidor((g, s, W, H) => {
    g.fillStyle = '#dcd8c8'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 14 * s) { g.fillStyle = `rgb(${176 + R() * 20},${130 + R() * 16},${72 + R() * 12})`; g.fillRect(x, H - 330 * s, 13 * s, 330 * s); }
  });
  // golvet: lackad furu med linjer för alla sporter på en gång
  u.golvet((g, k, W, H, X, Z) => {
    for (let x = 0; x < W; x += 11 * k) for (let y = -R() * 200 * k; y < H; y += (170 + R() * 120) * k) { const q = R(); g.fillStyle = `rgb(${188 + q * 26},${140 + q * 22},${80 + q * 16})`; g.fillRect(x, y, 10.4 * k, 400 * k); g.fillStyle = 'rgba(60,34,10,.35)'; g.fillRect(x, y, 11 * k, 1.2 * k); }
    const linje = (c, b, f) => { g.strokeStyle = c; g.lineWidth = b * k; g.beginPath(); f(); g.stroke(); };
    linje('#f4f1e6', 7, () => { g.moveTo(X(-700), Z(-230)); g.lineTo(X(700), Z(-230)); });
    linje('#1f3f78', 8, () => { g.ellipse(X(0), Z(150), 260 * k, 250 * k, 0, 0, 7); });
    linje('#1b1b1b', 7, () => { g.moveTo(X(-240), Z(-330)); g.lineTo(X(-240), Z(1100)); g.moveTo(X(600), Z(-330)); g.lineTo(X(600), Z(1100)); });
    linje('#a5322a', 6, () => { g.moveTo(X(-760), Z(330)); g.lineTo(X(760), Z(330)); });
    // solen genom fönstren
    g.fillStyle = 'rgba(255,246,214,.34)';
    for (const x of TEL ? [-190, 60] : [-560, -330, 330, 560]) for (const i of [0, 1, 2]) { g.beginPath(); const a = X(x + i * 62); const b = X(x + i * 62 - 130); g.moveTo(a, Z(-90)); g.lineTo(a + 52 * k, Z(-90)); g.lineTo(b + 60 * k, Z(230)); g.lineTo(b, Z(230)); g.fill(); }
  }, { roughness: 0.3, envMapIntensity: 0.55 });
  u.taket((g, W, H) => { g.fillStyle = '#e2ddcc'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(80,70,40,.35)'; for (let y = 0; y < H; y += 32) g.fillRect(0, y, W, 2); }, { emissive: '#5c5848' });
  // ribbstolarna längs hela väggen
  const ribb = (x0, n, h) => {
    for (let i = 0; i <= n; i++) lada(9, h, 15, tra, x0 + i * 100, h / 2, BAK + 9);
    for (let y = 26; y < h - 8; y += 29) pinne(V(x0, y, BAK + 19), V(x0 + n * 100, y, BAK + 19), 4.4, tra, fast, 10);
  };
  if (TEL) ribb(-300, 6, 345); else { ribb(-742, 5, 372); ribb(382, 3, 372); }
  // de höga fönstren
  const himlen = canvasTex(256, 192, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#cfe2ee'); q.addColorStop(1, '#fbf6e4'); g.fillStyle = q; g.fillRect(0, 0, W, H); flackar(g, W, H, 9, (a) => `rgba(255,255,255,${a})`, 0.3, 0.8, 20, 70); g.strokeStyle = 'rgba(70,64,54,.5)'; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.lineWidth = 1 + R() * 3; const x = R() * W; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 20 * (R() - 0.5), H * 0.7, x + 70 * (R() - 0.5), H * (0.2 + R() * 0.4)); g.stroke(); } });
  const vit = M('#efece0', { roughness: 0.6 });
  const fonster = (x, y, w, h) => {
    u.utsikt(w, h, himlen, x, y, BAK + 2, 1);
    for (const s of [-1, 1]) { lada(9, h + 14, 14, vit, x + s * (w / 2 + 2), y, BAK + 6); lada(w + 22, 9, 18, vit, x, y + s * (h / 2 + 2), BAK + 7); }
    for (const q of [-1, 1]) lada(5, h, 8, vit, x + (q * w) / 6, y, BAK + 5);
    lada(w, 5, 8, vit, x, y + h * 0.12, BAK + 5);
  };
  if (TEL) for (const x of [-140, 140]) fonster(x, 795, 230, 120); else for (const x of [-622, -396, 452, 676]) fonster(x, 498, 190, 168);
  // basketkorgen
  {
    const x = TEL ? 250 : -508; const y = TEL ? 660 : 486; const z = BAK + 74;
    lada(168, 108, 4, M('#f3f1ea', { roughness: 0.35 }), x, y, z);
    const sv = M('#1e1f22');
    for (const [w, h, dx, dy] of [[168, 5, 0, 52], [168, 5, 0, -52], [5, 108, 82, 0], [5, 108, -82, 0], [58, 4, 0, 10], [58, 4, 0, -34], [4, 46, 28, -12], [4, 46, -28, -12]]) lada(w, h, 1.5, sv, x + dx, y + dy, z + 2.6);
    for (const q of [-50, 50]) pinne(V(x + q, y + 20, BAK), V(x + q, y + 20, z), 3, u.stal);
    ring(x, y - 36, z + 30, 24, 2.2, M('#c8481f', { roughness: 0.4 }), fast, [Math.PI / 2, 0, 0]);
    const nt = canvasTex(256, 96, (g, W, H) => { g.strokeStyle = '#f6f3ea'; g.lineWidth = 4; for (let i = -4; i < 20; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 64, H); g.moveTo(i * 16, 0); g.lineTo(i * 16 - 64, H); g.stroke(); } });
    const n = new THREE.Mesh(new THREE.CylinderGeometry(24, 15, 42, 20, 1, true), new THREE.MeshStandardMaterial({ map: nt, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1 })); n.position.set(x, y - 58, z + 30); fast.add(n);
  }
  // klätterrepen
  const rep = [];
  for (const [x, z] of TEL ? [[-262, -250]] : [[628, -120], [690, -120]]) {
    const g = new THREE.Group(); g.position.set(x, TAK, z); ror.add(g);
    pinne(V(0, 34 - TAK, 0), V(0, 0, 0), 4.6, M('#c2a670', { roughness: 1 }), g, 10); pinne(V(0, 26 - TAK, 0), V(0, 46 - TAK, 0), 8, M('#6b4222'), g, 12); rep.push(g);
  }
  if (!TEL) {
    // plinten, och tjockmattan mot väggen
    const g = new THREE.Group(); g.position.set(668, 0, -236); g.rotation.y = -0.24; fast.add(g);
    for (let i = 0; i < 5; i++) { const w = 168 - i * 7; lada(w, 21, 62 - i * 5, tra, 0, 12 + i * 22.5, 0, g, 2); lada(26, 7, 64 - i * 5, M('#2a1c0e'), 0, 13 + i * 22.5, 0, g); }
    lada(136, 15, 42, M('#8a5a34', { roughness: 0.4 }), 0, 126, 0, g, 6);
    const m = lada(34, 214, 250, M('#2e4f86', { roughness: 0.7 }), -724, 106, -150, fast, 9); m.rotation.z = 0.1;
  }
  u.lampa('#fff3d8', TEL ? 5.4 : 4.6, [TEL ? 60 : 260, TAK + 60, 300], [0, 0, -60], 68);
  u.himmel('#f2f3ea', '#b18a58', 1.15); u.sol('#fff6e2', 1.0, [-200, 260, 900]); u.sol('#dfeeff', 1.1, [420, 640, -500]);
  for (const x of TEL ? [-150, 150] : [-560, -330, 520, 740]) u.strimma([x - 80, TEL ? 850 : 575, BAK + 14], [x + 80, TEL ? 850 : 575, BAK + 14], [x - 40, 4, 120], [x - 200, 4, 120], '#fff2cc', 0.13);
  return { tick(t) { rep.forEach((g, i) => { g.rotation.z = 0.014 * Math.sin(t * 0.9 + i * 1.3); }); } };
}

// ---------- c: garaget ----------

function garaget(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, canvasTex, fast, ror, TEL, TAK, BAK, SB } = u;
  const P = TEL ? { x0: -252, x1: 72, h: 420 } : { x0: -716, x1: -226, h: 400 };
  u.bakvagg((g, s, W, H, X, Y) => {
    g.fillStyle = '#9d9a90'; g.fillRect(0, 0, W, H);
    u.stenar(g, W, H, 50 * s, 20 * s, 1.6 * s, (q) => `rgb(${200 + q * 16},${197 + q * 16},${186 + q * 16})`);
    g.fillStyle = 'rgba(70,74,78,.62)'; g.fillRect(0, Y(110), W, 110 * s);
    u.korn(g, W, H, 5000, 0.05, 0.06); flackar(g, W, H, 22, (a) => `rgba(40,34,22,${a})`, 0.05, 0.2, 40 * s, 190 * s);
  }, { roughness: 0.9 });
  u.sidor((g, s, W, H) => { g.fillStyle = '#9d9a90'; g.fillRect(0, 0, W, H); u.stenar(g, W, H, 50 * s, 20 * s, 2 * s, (q) => `rgb(${192 + q * 16},${189 + q * 16},${178 + q * 16})`); });
  u.golvet((g, k, W, H, X, Z) => {
    g.fillStyle = '#77756d'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 9000 * k, 0.05, 0.07);
    flackar(g, W, H, 26, (a) => `rgba(12,11,9,${a})`, 0.12, 0.45, 20 * k, 130 * k);
    g.strokeStyle = 'rgba(20,18,14,.7)'; g.lineWidth = 3 * k; for (const x of [-250, 250]) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); } g.beginPath(); g.moveTo(0, Z(-120)); g.lineTo(W, Z(-120)); g.stroke();
    // däckspåren in från porten
    for (const x of [P.x0 + 90, P.x1 - 90]) for (let y = 0; y < H; y += 9 * k) { g.fillStyle = 'rgba(14,13,12,.34)'; g.fillRect(X(x) - 16 * k, y, 32 * k, 5 * k); }
  }, { roughness: 0.65 });
  u.taket((g, W, H) => { for (let x = 0; x < W; x += 16) { const q = R(); g.fillStyle = `rgb(${128 + q * 30},${94 + q * 24},${56 + q * 16})`; g.fillRect(x, 0, 15, H); } }, { emissive: '#1c140a' });
  for (let x = -SB + 40; x < SB; x += 112) lada(13, 26, 1300, M('#8a6538', { roughness: 0.85 }), x, TAK - 13, BAK + 650);
  // porten: fyra fack med rutor i det tredje
  {
    const w = P.x1 - P.x0; const cx = (P.x0 + P.x1) / 2; const pl = M('#e4e1d6', { roughness: 0.45 }); const mork = M('#33332f');
    lada(w + 34, P.h + 20, 5, mork, cx, (P.h + 20) / 2, BAK + 3);
    const n = 5; const h = P.h / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) lada(w, h / 4 - (j ? 1.5 : 5), 9 + (j % 2) * 4, pl, cx, i * h + (j + 0.5) * (h / 4) + 2, BAK + 10);
    for (const q of [-1, 1]) { lada(12, P.h + 24, 16, u.stal, cx + q * (w / 2 + 8), (P.h + 24) / 2, BAK + 12); lada(9, 9, 460, u.stal, cx + q * (w / 2 + 8), P.h + 8, BAK + 230); }
    const natt = canvasTex(128, 64, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#182338'); q.addColorStop(1, '#8a7a56'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
    const m = TEL ? 3 : 5;
    for (let i = 0; i < m; i++) { const x = P.x0 + (w * (i + 0.5)) / m; lada(w / m - 22, 48, 3, mork, x, h * 3.5, BAK + 17); u.utsikt(w / m - 32, 38, natt, x, h * 3.5, BAK + 19, 0.9); }
    // klubbens namn målat tvärs över facken
    const namn = plan(w - 10, 74, canvasTex(1024, 160, (g, W, H) => u.schablon(g, 1, NAMN, W / 2, 132, TEL ? 118 : 116, '#23201c', 'rgba(228,225,214,.8)')), cx, P.h - h * 0.5, BAK + 18, fast, { transparent: true, roughness: 0.5 }); namn.castShadow = false;
    lada(46, 8, 7, u.krom, cx, 40, BAK + 19);
  }
  // registreringsskylten
  const skylt = (x, y, w, t) => plan(w, w * 0.24, canvasTex(512, 122, (g, W, H) => { g.fillStyle = '#f2f1ea'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = '96px Anton'; g.letterSpacing = '10px'; g.fillText(t, W / 2, 98); }), x, y, BAK + 4, fast, { roughness: 0.35 });
  if (!TEL) {
    skylt(-610, 456, 116, 'AKT 013'); skylt(-470, 470, 116, 'TIP 131'); skylt(-330, 454, 116, 'XXX 1X2');
    // verktygstavlan: varje verktyg har sin skugga målad
    const T = { x: 556, y: 330, w: 336, h: 236 };
    plan(T.w, T.h, canvasTex(1008, 708, (g, W, H) => {
      g.fillStyle = '#c69a5e'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 2600, 0.06, 0.07); g.fillStyle = 'rgba(40,24,8,.6)'; for (let y = 24; y < H; y += 36) for (let x = 24; x < W; x += 36) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    }), T.x, T.y, BAK + 4);
    const jarn = M('#7d8488', { metalness: 0.8, roughness: 0.35, envMapIntensity: 1 }); const skaft = M('#a3302a', { roughness: 0.5 }); const trask = M('#d0a566', { roughness: 0.6 });
    const z = BAK + 11;
    // nycklarna i storleksordning
    for (let i = 0; i < 7; i++) { const l = 84 - i * 9; const x = T.x - 148 + i * 24; const y = T.y + 96; lada(7 - i * 0.4, l, 3.5, jarn, x, y - l / 2, z); ring(x, y - l, z, 7 - i * 0.5, 2.6, jarn); const o = ring(x, y, z, 7 - i * 0.5, 2.8, jarn); o.scale.y = 0.8; }
    // hammare, såg och skruvmejslar
    for (const [x, l] of [[T.x + 40, 84], [T.x + 78, 66]]) { lada(7, l, 6, trask, x, T.y + 96 - l / 2, z); lada(36, 15, 13, jarn, x, T.y + 98, z); }
    { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(118, 10); s.lineTo(118, 24); s.lineTo(0, 44); s.closePath(); const b = nat(new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false }), jarn, fast); b.position.set(T.x - 146, T.y - 92, z); lada(34, 44, 7, trask, T.x - 160 + 4, T.y - 70, z, fast, 3); }
    for (let i = 0; i < 6; i++) { const x = T.x + 16 + i * 25; pinne(V(x, T.y - 24, z), V(x, T.y - 50, z), 5.5, i % 2 ? skaft : M('#d6b23a'), fast, 10); pinne(V(x, T.y - 50, z), V(x, T.y - 96 + i * 4, z), 2, jarn, fast, 8); }
    ring(T.x + 128, T.y + 66, z, 30, 6, u.gummi);
    // arbetsbänken med skruvstäd, burkar och dunk
    lada(372, 11, 66, trask, 556, 98, BAK + 36); for (const x of [384, 556, 728]) lada(11, 92, 56, trask, x, 46, BAK + 36); lada(350, 6, 52, trask, 556, 26, BAK + 36);
    const bla = M('#2f5a86', { roughness: 0.4 }); lada(34, 20, 26, bla, 690, 114, BAK + 52, fast, 3); lada(12, 22, 34, bla, 690, 132, BAK + 54, fast, 2); lada(12, 22, 12, bla, 690, 132, BAK + 80, fast, 2); pinne(V(690, 126, BAK + 60), V(690, 126, BAK + 100), 3, jarn);
    for (const [x, c, h] of [[404, '#a3302a', 32], [432, '#d8d4c4', 26], [462, '#3c5a3e', 34]]) { pinne(V(x, 104, BAK + 30), V(x, 104 + h, BAK + 30), 12, M(c, { roughness: 0.4, metalness: 0.3 }), fast, 20); pinne(V(x, 104 + h, BAK + 30), V(x, 107 + h, BAK + 30), 12.6, jarn, fast, 20); }
    lada(48, 58, 22, M('#4b5a34', { roughness: 0.5 }), 440, 60, BAK + 44, fast, 4); lada(48, 58, 22, M('#a3302a', { roughness: 0.5 }), 502, 60, BAK + 44, fast, 4);
    // cykelhjulet högt upp
    ring(436, 498, BAK + 14, 40, 3.4, u.gummi); ring(436, 498, BAK + 14, 36, 1.6, u.krom); for (let i = 0; i < 9; i++) { const a = (i * Math.PI) / 9; pinne(V(436 - 36 * Math.cos(a), 498 - 36 * Math.sin(a), BAK + 14), V(436 + 36 * Math.cos(a), 498 + 36 * Math.sin(a), BAK + 14), 0.7, u.krom, fast, 5); }
    // skidorna och brädorna i taket
    for (const [x, c] of [[-560, '#a3302a'], [-540, '#a3302a'], [-300, '#d8d4c4'], [470, '#c69a5e'], [500, '#b98a4c']]) lada(12, 4, 420, M(c), x, TAK - 30, BAK + 260);
  }
  // däcken på hög, och ett mot väggen
  const dack = (x, y, z, vrid) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(...vrid); fast.add(g); const d = nat(new THREE.TorusGeometry(29, 13, 14, 40), u.gummi, g); d.scale.z = 1.05; nat(new THREE.CylinderGeometry(19, 19, 14, 28), M('#9aa0a2', { metalness: 0.8, roughness: 0.35 }), g).rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; pinne(V(9 * Math.cos(a), 9 * Math.sin(a), 6), V(9 * Math.cos(a), 9 * Math.sin(a), 9), 2, M('#2a2a2a'), g, 8); } };
  if (TEL) { for (let i = 0; i < 3; i++) dack(-232, 14 + i * 27, -296, [Math.PI / 2, 0, i]); } else { for (let i = 0; i < 5; i++) dack(674 + (i % 2) * 5, 14 + i * 27, -150, [Math.PI / 2, 0, i]); dack(724, 42, -56, [0, -0.9, 0.2]); }
  // arbetslampan över bänken: en naken glödlampa i en skärm av plåt
  const X = TEL ? 40 : 250;
  const lg = new THREE.Group(); lg.position.set(X, TAK, 40); ror.add(lg);
  const ly = TEL ? -76 : -52; pinne(V(0, ly, 0), V(0, 0, 0), 1.4, M('#1a1a1a'), lg, 8);
  nat(new THREE.CylinderGeometry(9, 42, 30, 32, 1, true), M('#2f4a3a', { roughness: 0.4, side: THREE.DoubleSide }), lg).position.y = ly - 8; lg.traverse((x) => { x.castShadow = false; }); const gl = new THREE.Mesh(new THREE.SphereGeometry(10, 18, 14), u.lyser('#fff1c4')); gl.position.y = ly - 18; lg.add(gl);
  u.lampa('#ffe2ac', TEL ? 6.4 : 5.6, [X, TAK - 40, 200], [X * 0.4, 0, -40], 70, 0.9);
  u.himmel('#d9d2bd', '#5c564a', 0.62); u.sol('#ffe9c8', 0.75, [-200, 260, 900]); u.sol('#9fc0ff', 0.9, [-600, 420, -260]);
  return { tick(t) { lg.rotation.z = 0.02 * Math.sin(t * 1.1); } };
}

// ---------- d: skyddsrummet ----------

function skyddsrummet(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, canvasTex, fast, ror, TEL, TAK, BAK, SB } = u;
  const FOT = TEL ? 620 : 290; // där valvet börjar
  const bage = (n = 48, in1 = 0) => { const l = [[-SB + in1, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI * i) / n; l.push([(SB - in1) * Math.cos(a), FOT + (TAK - in1 - FOT) * Math.sin(a)]); } l.push([SB - in1, 0]); return l; };
  // gjuten betong: märken efter brädorna
  const betong = (g, W, H, steg, langs) => {
    g.fillStyle = '#8f8e86'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < (langs ? W : H); y += steg) { const q = R(); g.fillStyle = q < 0.5 ? `rgba(255,255,245,${0.1 * R()})` : `rgba(20,20,16,${0.16 * R()})`; if (langs) g.fillRect(y, 0, steg, H); else g.fillRect(0, y, W, steg); g.fillStyle = 'rgba(16,16,12,.34)'; if (langs) g.fillRect(y, 0, 1.6, H); else g.fillRect(0, y, W, 1.6); }
    u.korn(g, W, H, 5000, 0.05, 0.08); flackar(g, W, H, 20, (a) => `rgba(24,26,20,${a})`, 0.08, 0.3, W * 0.03, W * 0.12);
  };
  const DX = -572;
  u.bakvagg((g, s, W, H, X, Y) => {
    betong(g, W, H, 17 * s, false);
    if (TEL) { u.schablon(g, s, NAMN, X(0), Y(752), 38, 'rgba(24,26,24,.85)', 'rgba(143,142,134,.7)'); u.schablon(g, s, '13', X(-52), Y(318), 96, 'rgba(24,26,24,.8)', 'rgba(143,142,134,.75)'); return; }
    u.schablon(g, s, NAMN, X(0), Y(538), 42, 'rgba(24,26,24,.88)', 'rgba(143,142,134,.7)');
    u.schablon(g, s, '13', X(-338), Y(318), 150, 'rgba(24,26,24,.8)', 'rgba(143,142,134,.75)');
    // varselränderna runt porten
    g.save(); g.beginPath(); g.rect(X(DX - 118), Y(282), 236 * s, 282 * s); g.clip(); g.fillStyle = '#d9b02c'; g.fillRect(0, 0, W, H); g.fillStyle = '#191a18'; for (let i = -10; i < 40; i++) { g.beginPath(); const x = X(DX - 118) + i * 34 * s - 282 * s; g.moveTo(x, Y(0)); g.lineTo(x + 17 * s, Y(0)); g.lineTo(x + 299 * s, Y(282)); g.lineTo(x + 282 * s, Y(282)); g.fill(); } g.restore();
  }, { roughness: 0.95 });
  // valvet
  {
    const l = bage(); const n = l.length; const z0 = BAK; const z1 = BAK + 1450; const pos = []; const uv = []; const idx = []; let s = 0; const L = [0];
    for (let i = 1; i < n; i++) { s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); L.push(s); }
    l.forEach(([x, y], i) => { pos.push(x, y, z0, x, y, z1); uv.push(L[i] / s, 1, L[i] / s, 0); if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: canvasTex(1024, 512, (c, W, H) => betong(c, W, H, 11, true)), roughness: 0.95, envMapIntensity: 0.2, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.17 })); m.material.emissiveMap = m.material.map; m.receiveShadow = true; fast.add(m);
    // bågarna som bär
    const S = new THREE.Shape(bage(48, 0).map(([x, y]) => new THREE.Vector2(x, y)).concat(bage(48, 26).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
    for (const z of [BAK + 40, BAK + 270, BAK + 500]) nat(new THREE.ExtrudeGeometry(S, { depth: 34, bevelEnabled: false }), M('#84837b', { roughness: 0.95, emissive: '#33322d' }), fast).position.z = z;
  }
  u.golvet((g, k, W, H, X, Z) => { g.fillStyle = '#6c6b64'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 9000 * k, 0.05, 0.07); flackar(g, W, H, 34, (a) => `rgba(16,17,14,${a})`, 0.1, 0.36, 40 * k, 200 * k); g.fillStyle = 'rgba(214,176,48,.75)'; g.fillRect(0, Z(-262), W, 9 * k); g.fillStyle = 'rgba(12,14,12,.6)'; g.fillRect(X(-8), 0, 16 * k, H); }, { roughness: 0.42, envMapIntensity: 0.4 });
  const gron = M('#5d6b58', { roughness: 0.45, metalness: 0.3, envMapIntensity: 0.6 }); const mork = M('#2b2e2a', { roughness: 0.6 });
  if (!TEL) {
    // stålporten med ratten
    const g = new THREE.Group(); g.position.set(DX, 0, BAK); fast.add(g);
    lada(204, 262, 16, mork, 0, 131, 8, g, 6); lada(180, 240, 22, gron, 0, 128, 20, g, 9); lada(140, 200, 6, gron, 0, 128, 33, g, 7);
    ring(0, 140, 48, 36, 4, u.krom, g); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + 0.3; pinne(V(-36 * Math.cos(a), 140 - 36 * Math.sin(a), 48), V(36 * Math.cos(a), 140 + 36 * Math.sin(a), 48), 2.6, u.krom, g, 10); } pinne(V(0, 140, 30), V(0, 140, 52), 8, u.stal, g);
    for (const y of [36, 220]) for (const s of [-1, 1]) { lada(44, 11, 9, u.stal, s * 74, y, 38, g, 2); pinne(V(s * 52, y, 34), V(s * 52, y, 46), 7, u.krom, g, 12); }
    for (const y of [60, 196]) pinne(V(-98, y - 20, 28), V(-98, y + 20, 28), 9, u.stal, g);
    // märket för skyddsrum: trekanten i fyrkanten
    plan(64, 64, canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#e07b1e'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b3f86'; c.beginPath(); c.moveTo(W / 2, 34); c.lineTo(W - 26, H - 40); c.lineTo(26, H - 40); c.fill(); }), DX, 324, BAK + 4, fast, { roughness: 0.4 });
    plan(150, 30, canvasTex(600, 120, (c, W, H) => { c.fillStyle = '#ece8da'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b1c1a'; c.font = '86px Anton'; c.textAlign = 'center'; c.letterSpacing = '8px'; c.fillText('SKYDDSRUM', W / 2, 94); }), DX, 376, BAK + 4, fast, { roughness: 0.4 });
    // våningssängarna
    const filt = M('#77786c', { roughness: 1 }); const vit = M('#d9d5c6', { roughness: 1 });
    for (const x of [462, 600, 736]) for (const z of [BAK + 12, BAK + 74]) pinne(V(x, 0, z), V(x, 312, z), 4, u.stal, fast, 10);
    for (const x of [531, 668]) for (const y of [48, 150, 252]) { lada(136, 5, 66, u.stal, x, y, BAK + 43); lada(128, 13, 60, filt, x, y + 9, BAK + 43, fast, 5); lada(34, 12, 50, vit, x - 44, y + 20, BAK + 43, fast, 5); lada(66, 5, 62, M('#3e4a3c', { roughness: 1 }), x + 26, y + 17, BAK + 43, fast, 2); }
  } else { lada(150, 200, 20, gron, -175, 100, BAK + 12, fast, 8); ring(-175, 120, BAK + 34, 32, 4, u.krom); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + 0.3; pinne(V(-175 - 32 * Math.cos(a), 120 - 32 * Math.sin(a), BAK + 34), V(-175 + 32 * Math.cos(a), 120 + 32 * Math.sin(a), BAK + 34), 2.6, u.krom, fast, 10); } }
  // luften: den stora trumman längs taket, med flänsar
  { const x = TEL ? 236 : 432; const y = TEL ? 660 : 466; const r = TEL ? 22 : 30; const pl = M('#a4a8a6', { metalness: 0.25, roughness: 0.45, envMapIntensity: 0.6, emissive: '#2b2d2b' }); pinne(V(x, y, BAK), V(x, y, 900), r, pl, fast, 28); for (let z = BAK + 40; z < 860; z += 130) pinne(V(x, y, z), V(x, y, z + 8), r + 4, u.stal, fast, 28); for (const q of [-0.4, 0.2]) pinne(V(x - 70, y - 70, BAK + 4), V(x - 70, y + q, BAK + 4), 0.6, u.stal, fast, 5); }
  // lamporna i bur
  const bur = (x, y) => { const g = new THREE.Group(); g.position.set(x, y, BAK + 8); fast.add(g); pinne(V(0, 0, 0), V(0, 0, 10), 22, u.stal, g, 24); const k = new THREE.Mesh(new THREE.SphereGeometry(15, 20, 14), u.lyser('#fff0c0')); k.position.z = 16; g.add(k); for (const a of [0, 1.05, 2.1]) { const c = ring(0, 0, 14, 20, 1.2, u.stal, g); c.rotation.set(Math.PI / 2, 0, 0); c.rotation.y = a; } ring(0, 0, 18, 19, 1.2, u.stal, g); };
  for (const [x, y] of TEL ? [[232, 760]] : [[-330, 470], [300, 540]]) bur(x, y);
  u.lampa('#ffe6b0', TEL ? 6.2 : 5.2, [TEL ? 0 : 40, TAK - 40, 170], [TEL ? 0 : 40, 0, -60], 62, 0.95);
  u.himmel('#a8aa98', '#45443c', 0.42); u.sol('#ffe6c0', 0.6, [-160, 220, 900]); u.sol('#c2d6ff', 0.6, [500, 420, -300]);
  return {};
}

// ---------- e: bakgården ----------

function bakgarden(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, canvasTex, scen, fast, ror, TEL, TAK, BAK, SB } = u;
  scen.background = new THREE.Color('#0b1222');
  // himlen och husen bakom
  const by = plan(3400, 1500, canvasTex(1700, 750, (g, W, H) => {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0a1226'); q.addColorStop(0.7, '#25304a'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(235,240,255,${0.2 + R() * 0.7})`; g.fillRect(R() * W, R() * H * 0.6, 1 + R() * 1.6, 1 + R() * 1.6); }
    let x = -40; while (x < W) { const w = 150 + R() * 130; const h = 370 + R() * 130; g.fillStyle = '#0e131d'; g.fillRect(x, H - h, w, h); g.beginPath(); g.moveTo(x - 8, H - h); g.lineTo(x + w * 0.2, H - h - 44); g.lineTo(x + w * 0.8, H - h - 44); g.lineTo(x + w + 8, H - h); g.fill(); g.fillStyle = '#cfd8e6'; g.fillRect(x + w * 0.2, H - h - 47, w * 0.6, 5); g.fillStyle = '#0e131d'; g.fillRect(x + w * 0.3, H - h - 80, 22, 40); for (let yy = H - h + 24; yy < H; yy += 44) for (let xx = x + 16; xx < x + w - 24; xx += 34) { g.fillStyle = R() < 0.34 ? `rgba(255,${196 + R() * 40},120,${0.6 + R() * 0.4})` : '#1a2130'; g.fillRect(xx, yy, 16, 24); } x += w + 6; }
  }), 0, TEL ? 760 : 560, BAK - 1000, fast, { color: '#000000', emissive: '#ffffff', emissiveIntensity: 0.75, fog: false }); by.material.emissiveMap = by.material.map; by.receiveShadow = false;
  // gårdshuset: putsad vägg med gammal reklam, och snö på taket
  const tegel = (g, s, W, H) => { g.fillStyle = '#51433a'; g.fillRect(0, 0, W, H); u.stenar(g, W, H, 26 * s, 8.4 * s, 1.4 * s, (q) => `rgb(${122 + q * 34},${70 + q * 22},${52 + q * 16})`); flackar(g, W, H, 14, (a) => `rgba(16,12,10,${a})`, 0.1, 0.35, 40 * s, 200 * s); };
  u.bakvagg((g, s, W, H, X, Y) => {
    g.fillStyle = '#a58d62'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 5000, 0.06, 0.05); flackar(g, W, H, 26, (a) => `rgba(70,50,24,${a})`, 0.06, 0.24, 40 * s, 200 * s);
    // putsen har släppt, teglet syns
    for (const [x, y, rx, ry] of TEL ? [[-220, 300, 60, 80]] : [[-680, 170, 90, 120], [386, 480, 60, 42], [-210, 60, 70, 60]]) { g.save(); g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * 2 * Math.PI; const q = 0.75 + 0.35 * R(); g[i ? 'lineTo' : 'moveTo'](X(x + Math.cos(a) * rx * q), Y(y + Math.sin(a) * ry * q)); } g.closePath(); g.clip(); g.translate(X(x - rx * 1.2), Y(y + ry * 1.2)); tegel(g, s, rx * 2.6 * s, ry * 2.6 * s); g.restore(); }
    g.fillStyle = '#6d6a62'; g.fillRect(0, Y(46), W, 46 * s);
    if (!TEL) { g.fillStyle = 'rgba(40,56,70,.82)'; g.fillRect(X(-706), Y(496), 502 * s, 104 * s); u.schablon(g, s, NAMN, X(-455), Y(426), 52, '#efe6cc', 'rgba(90,96,90,.6)'); }
  });
  u.sidor((g, s, W, H) => { tegel(g, s, W, H); for (let y = 120 * s; y < H - 200 * s; y += 300 * s) for (let x = 90 * s; x < W; x += 260 * s) { g.fillStyle = '#d8d2c0'; g.fillRect(x - 8 * s, y - 8 * s, 126 * s, 176 * s); g.fillStyle = R() < 0.4 ? '#f2c878' : '#1b2230'; g.fillRect(x, y, 110 * s, 160 * s); } }, {}, 1200);
  const sno = M('#eef3fa', { roughness: 0.95, envMapIntensity: 0.3 });
  { const t = lada(2 * SB + 60, 20, 150, sno, 0, TAK + 24, BAK - 50, fast, 8); t.rotation.x = 0.36; lada(2 * SB + 60, 12, 12, M('#4a4c4e', { metalness: 0.5 }), 0, TAK - 2, BAK + 16); for (let i = 0; i < 26; i++) { const x = -SB + R() * 2 * SB; const l = 10 + R() * 30; const c = nat(new THREE.ConeGeometry(2.6, l, 8), M('#dcebf6', { roughness: 0.1, envMapIntensity: 1.2 }), fast); c.rotation.x = Math.PI; c.position.set(x, TAK - 8 - l / 2, BAK + 18); } }
  // marken: skottat i mitten, snö runt om
  u.golvet((g, k, W, H, X, Z) => {
    g.fillStyle = '#5d6066'; g.fillRect(0, 0, W, H); for (let y = 0, r = 0; y < H; y += 17 * k, r++) for (let x = r % 2 ? -11 * k : 0; x < W; x += 22 * k) { const q = R() * 34; g.fillStyle = `rgb(${92 + q},${94 + q},${99 + q})`; g.beginPath(); g.ellipse(x + 11 * k, y + 8 * k, 9.6 * k, 7.4 * k, 0, 0, 7); g.fill(); }
    flackar(g, W, H, 70, (a) => `rgba(236,242,252,${a})`, 0.2, 0.7, 20 * k, 90 * k);
    const kant = (x, z, r1) => { const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r1 * k); q.addColorStop(0, 'rgba(238,243,251,1)'); q.addColorStop(0.6, 'rgba(238,243,251,.95)'); q.addColorStop(1, 'rgba(238,243,251,0)'); g.fillStyle = q; g.fillRect(X(x) - r1 * k, Z(z) - r1 * k, 2 * r1 * k, 2 * r1 * k); };
    for (let i = 0; i < 46; i++) kant(-SB + (i / 45) * 2 * SB, BAK + 10 + R() * 30, 90 + R() * 50); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) kant(s * (SB - 40), BAK + i * 50, 120 + R() * 60); for (let i = 0; i < 26; i++) kant(-SB + (i / 25) * 2 * SB, 420 + R() * 60, 130);
  }, { roughness: 0.85 });
  const hog = (x, z, w, h, d) => { const m = nat(new THREE.SphereGeometry(1, 26, 12, 0, 2 * Math.PI, 0, Math.PI / 2), sno, fast); m.scale.set(w, h, d); m.position.set(x, -2, z); };
  for (const q of TEL ? [[-250, -326, 110, 60, 40], [250, -330, 120, 44, 40], [40, -334, 130, 30, 30]] : [[-690, -300, 130, 78, 60], [-470, -322, 170, 40, 36], [-220, -326, 120, 28, 30], [330, -326, 140, 30, 32], [740, -230, 120, 92, 90], [-752, -120, 70, 60, 110]]) hog(...q);
  // fönstren som lyser, med någon hemma i det ena
  const vit = M('#e6e0cf', { roughness: 0.6 });
  const ruta = (x, y, w, h, vem) => {
    u.utsikt(w, h, canvasTex(192, 256, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#ffe2a0'); q.addColorStop(1, '#e09a4a'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(150,60,40,.75)'; for (const s of [0, 1]) { g.beginPath(); g.moveTo(s ? W : 0, 0); g.lineTo(s ? W - 64 : 64, 0); g.quadraticCurveTo(s ? W - 50 : 50, H * 0.6, s ? W - 20 : 20, H); g.lineTo(s ? W : 0, H); g.fill(); } if (vem) { g.fillStyle = '#2a1a10'; g.beginPath(); g.ellipse(W / 2, 128, 25, 31, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(W / 2, 250, 56, 90, 0, 0, 7); g.fill(); } else { g.fillStyle = '#3a4a2a'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(W / 2 + (i - 6) * 6, 206 - Math.abs(6 - i) * -4, 5, 24, (i - 6) * 0.22, 0, 7); g.fill(); } g.fillStyle = '#7a3a22'; g.fillRect(W / 2 - 22, 220, 44, 36); } }), x, y, BAK + 2, 0.95);
    for (const s of [-1, 1]) { lada(9, h + 12, 10, vit, x + s * (w / 2 + 3), y, BAK + 5); lada(w + 16, 9, 10, vit, x, y + s * (h / 2 + 3), BAK + 5); } lada(4, h, 6, vit, x, y, BAK + 5); lada(w, 4, 6, vit, x, y + h * 0.16, BAK + 5); lada(w + 26, 6, 20, sno, x, y - h / 2 - 8, BAK + 10, fast, 3);
  };
  if (TEL) ruta(186, 672, 104, 124, true); else { ruta(462, 400, 104, 140, false); ruta(652, 400, 104, 140, true); }
  if (!TEL) {
    // porten till trapphuset, med lampan ovanför
    lada(112, 226, 10, vit, 700, 113, BAK + 4); lada(94, 214, 8, M('#3f5a46', { roughness: 0.5 }), 700, 108, BAK + 9); for (const y of [54, 152]) lada(66, 78, 4, M('#365040', { roughness: 0.5 }), 700, y, BAK + 14); ring(664, 104, BAK + 17, 4, 1.4, u.krom); const l = new THREE.Mesh(new THREE.SphereGeometry(13, 18, 14), u.lyser('#ffe9b0')); l.position.set(700, 256, BAK + 22); fast.add(l);
    // piskställningen med en matta på
    for (const x of [-706, -546]) pinne(V(x, 0, -252), V(x, 224, -252), 5, u.stal); for (const [y, z] of [[224, -252], [172, -252]]) pinne(V(-712, y, z), V(-540, y, z), 4.4, u.stal);
    const mt = canvasTex(256, 384, (g, W, H) => { g.fillStyle = '#7a2622'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e4cf9a'; g.lineWidth = 8; g.strokeRect(20, 20, W - 40, H - 40); g.strokeRect(38, 38, W - 76, H - 76); for (let y = 90; y < H - 50; y += 68) { g.fillStyle = y % 136 < 68 ? '#1f2c46' : '#e4cf9a'; g.beginPath(); g.moveTo(W / 2, y - 30); g.lineTo(W / 2 + 56, y); g.lineTo(W / 2, y + 30); g.lineTo(W / 2 - 56, y); g.fill(); } });
    const m = plan(104, 150, mt, -628, 152, -246, fast, { side: THREE.DoubleSide, roughness: 1 }); m.castShadow = true;
    // cykeln i snön
    const c = new THREE.Group(); c.position.set(556, 0, -296); c.rotation.set(-0.14, 0.05, 0); fast.add(c); const ram = M('#23406e', { roughness: 0.35 });
    for (const x of [-52, 52]) { ring(x, 34, 0, 33, 2.6, u.gummi, c); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 6; pinne(V(x - 32 * Math.cos(a), 34 - 32 * Math.sin(a), 0), V(x + 32 * Math.cos(a), 34 + 32 * Math.sin(a), 0), 0.6, u.krom, c, 5); } }
    for (const [a, b] of [[[-52, 34], [-6, 32]], [[-6, 32], [-20, 78]], [[-52, 34], [-20, 72]], [[-20, 72], [36, 74]], [[-6, 32], [38, 70]], [[52, 34], [34, 92]], [[-20, 72], [-23, 88]]]) pinne(V(...a, 0), V(...b, 0), 2.3, ram, c, 8); lada(24, 7, 14, M('#3a2214'), -24, 91, 0, c, 3); pinne(V(34, 92, -20), V(30, 96, 20), 2, u.krom, c, 8);
  }
  // elden i oljefatet
  const F = TEL ? [-232, -292] : [654, -150]; const eldar = [];
  {
    const fat = M('#5a3a26', { roughness: 0.8, metalness: 0.3, side: THREE.DoubleSide }); nat(new THREE.CylinderGeometry(30, 30, 86, 30, 1, true), fat, fast).position.set(F[0], 43, F[1]); for (const y of [4, 30, 57, 85]) ring(F[0], y, F[1], 30.5, 2, fat, fast, [Math.PI / 2, 0, 0]);
    const h = M('#0a0806'); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; const b = nat(new THREE.CircleGeometry(3.4, 12), new THREE.MeshBasicMaterial({ color: '#ff9a3a' }), fast); b.position.set(F[0] + 30.6 * Math.sin(a), 20, F[1] + 30.6 * Math.cos(a)); b.rotation.y = a; b.castShadow = false; } pinne(V(F[0] - 12, 60, F[1]), V(F[0] + 24, 104, F[1] - 6), 5, h); pinne(V(F[0] + 10, 60, F[1] + 4), V(F[0] - 20, 100, F[1]), 4.4, h);
    const ft = canvasTex(128, 192, (g, W, H) => { for (const [c, w, h1] of [['rgba(255,110,24,.85)', 50, 170], ['rgba(255,180,60,.9)', 34, 128], ['rgba(255,244,190,.95)', 18, 82]]) { g.fillStyle = c; g.beginPath(); g.moveTo(W / 2 - w, H); g.bezierCurveTo(W / 2 - w * 1.2, H - h1 * 0.5, W / 2 - w * 0.2, H - h1 * 0.6, W / 2, H - h1); g.bezierCurveTo(W / 2 + w * 0.3, H - h1 * 0.55, W / 2 + w * 1.2, H - h1 * 0.45, W / 2 + w, H); g.fill(); } });
    for (const [x, z, s] of [[-9, 0, 1], [10, 5, 0.8], [2, 10, 0.65]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(44 * s, 74 * s).translate(0, 37 * s, 0), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(F[0] + x, 78, F[1] + z); ror.add(m); eldar.push(m); }
  }
  const eld = new THREE.PointLight('#ff9a48', 2.6, 620, 0.6); eld.position.set(F[0], 150, F[1] + 50); scen.add(eld);
  // ljusslingorna över gården
  const kulor = [];
  const slinga = (a, b, ner, n) => { const p = (q) => V(...a).lerp(V(...b), q).add(V(0, -ner * 4 * q * (1 - q), 0)); for (let i = 0; i < n; i++) { const s = p((i + 0.5) / n); kulor.push(s.clone().add(V(0, -9, 0))); } for (let i = 0; i < 20; i++) pinne(p(i / 20), p((i + 1) / 20), 1, u.gummi, fast, 5); };
  if (TEL) { slinga([-330, 850, -200], [330, 810, -180], 70, 11); slinga([-330, 800, 60], [330, 850, 40], 60, 11); } else { slinga([-SB, 620, -260], [SB, 600, -240], 56, 19); slinga([-SB, 610, 40], [SB, 640, 0], 46, 17); }
  { const k = new THREE.SphereGeometry(6.4, 12, 10); const m = u.lyser('#ffe7a8'); for (const p of kulor) { const x = new THREE.Mesh(k, m); x.position.copy(p); fast.add(x); } }
  // snön som faller
  const N = u.LATT ? 180 : 320; const sp = new Float32Array(N * 3); const fas = Array.from({ length: N }, () => [R() * 2 * SB - SB, R() * 800, R() * 1000 + BAK, 34 + R() * 34, R() * 7]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const fl = canvasTex(32, 32, (g) => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(0.5, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); });
  const flingor = new THREE.Points(sg, new THREE.PointsMaterial({ map: fl, size: 8, transparent: true, depthWrite: false, opacity: 0.9 })); flingor.frustumCulled = false; ror.add(flingor);
  u.lampa('#ffd79a', TEL ? 4.8 : 3.7, [TEL ? 0 : -40, 720, 330], [0, TEL ? 160 : 40, TEL ? -60 : 40], TEL ? 56 : 50, 1);
  u.himmel('#7f97cc', '#6f7c98', 0.62); u.sol('#ffe0b8', 0.55, [-160, 240, 900]); u.sol('#a9c4ff', 1.2, [-500, 700, -300]);
  return {
    tick(t) {
      fas.forEach(([x, y, z, f, a], i) => { sp[i * 3] = x + 16 * Math.sin(t * 0.7 + a); sp[i * 3 + 1] = (((y - t * f) % 800) + 800) % 800; sp[i * 3 + 2] = z; }); sg.attributes.position.needsUpdate = true;
      eldar.forEach((m, i) => { m.scale.set(1 + 0.12 * Math.sin(t * 9 + i * 2), 1 + 0.2 * Math.sin(t * 7.3 + i * 1.7) + 0.1 * Math.sin(t * 17 + i), 1); m.rotation.z = 0.09 * Math.sin(t * 5 + i * 2.2); });
      eld.intensity = 2.5 + 0.35 * Math.sin(t * 11) + 0.25 * Math.sin(t * 17.3);
    },
  };
}

// ---------- f: under läktaren ----------

function laktaren(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, canvasTex, fast, ror, TEL, TAK, BAK, SB } = u;
  const B = TEL ? 90 : 112; const S = TEL ? 40 : 43; const Y0 = TEL ? 655 : 352; const T = TEL ? { x0: -252, x1: 46, h: 392 } : { x0: 392, x1: 716, h: 318 };
  const betong = (g, W, H, s) => { g.fillStyle = '#9a978c'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 6000, 0.06, 0.07); flackar(g, W, H, 26, (a) => `rgba(34,32,24,${a})`, 0.05, 0.24, 40 * s, 200 * s); for (let i = 0; i < 16; i++) { const x = R() * W; const l = (80 + R() * 300) * s; const q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(50,44,28,.4)'); q.addColorStop(1, 'rgba(50,44,28,0)'); g.fillStyle = q; g.fillRect(x, 0, (8 + R() * 30) * s, l); } };
  u.halvagg((g, s, W, H, X, Y) => {
    betong(g, W, H, s); g.strokeStyle = 'rgba(30,28,20,.45)'; g.lineWidth = 2 * s; for (let x = -720; x < 760; x += 240) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); } for (const y of [240, 480, 720]) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(W, Y(y)); g.stroke(); } for (let x = -720; x < 760; x += 120) for (let y = 60; y < TAK; y += 120) { g.fillStyle = 'rgba(30,28,20,.5)'; g.beginPath(); g.arc(X(x + 60), Y(y), 3 * s, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(28,56,98,.9)'; g.fillRect(0, Y(128), W, 40 * s); g.fillStyle = '#e8e4d4'; g.fillRect(0, Y(88), W, 8 * s);
    if (TEL) { u.schablon(g, s, 'SEKTION 13', X(172), Y(630), 21, '#20231f'); return; }
    u.schablon(g, s, 'SEKTION 13', X(536), Y(520), 50, '#20231f', 'rgba(154,151,140,.7)'); u.schablon(g, s, NAMN, X(-392), Y(334), 40, '#20231f', 'rgba(154,151,140,.7)');
  }, [u.rektangel(T.x0, 0, T.x1, T.h)]);
  u.sidor((g, s, W, H) => betong(g, W, H, s));
  u.golvet((g, k, W, H, X, Z) => { g.fillStyle = '#75736a'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 9000 * k, 0.05, 0.07); flackar(g, W, H, 34, (a) => `rgba(22,20,14,${a})`, 0.08, 0.3, 40 * k, 200 * k); g.fillStyle = 'rgba(235,245,225,.2)'; g.beginPath(); g.moveTo(X(T.x0), Z(BAK)); g.lineTo(X(T.x1), Z(BAK)); g.lineTo(X(T.x1 - 40), Z(170)); g.lineTo(X(T.x0 - 190), Z(170)); g.fill(); for (let i = 0; i < 90; i++) { g.save(); g.translate(R() * W, R() * H); g.rotate(R() * 6); g.fillStyle = ['#efe9d6', '#c94a3a', '#e6d27a'][i % 3]; g.globalAlpha = 0.55; g.fillRect(0, 0, 9 * k, 4 * k); g.restore(); } }, { roughness: 0.6 });
  // läktarens undersida: ett trappsteg i taget
  const bt = new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (g, W, H) => betong(g, W, H, 0.6)), roughness: 0.95, envMapIntensity: 0.2, emissive: '#ffffff', emissiveIntensity: 0.2 }); bt.emissiveMap = bt.map; const sida = M('#8b887d', { roughness: 0.95, emissive: '#1d1c18' });
  const n = Math.ceil((2 * SB) / B) + 1; const yT = (x) => Y0 + ((x + SB) / B) * S;
  for (let i = 0; i < n; i++) { const b = lada(B + 1, 74, 1400, bt, -SB + (i + 0.5) * B, Y0 + i * S + 37, BAK + 700); b.castShadow = false; }
  // balkarna som bär trappan, och pelarna
  const v = Math.atan2(S, B); const L = Math.hypot(2 * SB, (2 * SB * S) / B) + 60;
  for (const z of TEL ? [-190, 210] : [-230, 60, 350]) { const b = lada(L, 44, 38, sida, 0, yT(0) - 20, z); b.rotation.z = v; }
  for (const [x, z] of TEL ? [[-286, -290]] : [[752, -210], [-712, -230]]) lada(50, yT(x) - 20, 46, sida, x, (yT(x) - 20) / 2, z, fast, 4);
  // tunneln ut mot planen
  const D = 260; const mork = M('#5d5b52', { roughness: 0.9 }); const w = T.x1 - T.x0; const cx = (T.x0 + T.x1) / 2;
  for (const x of [T.x0 - 5, T.x1 + 5]) lada(10, T.h, D, mork, x, T.h / 2, BAK - D / 2); lada(w + 20, 10, D, mork, cx, T.h + 5, BAK - D / 2); lada(w, 4, D, M('#7a786e'), cx, -1, BAK - D / 2);
  u.utsikt(1000, 560, canvasTex(1500, 840, (g, W, H) => {
    const h = H * 0.52; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#10182c'); q.addColorStop(1, '#3a4a6a'); g.fillStyle = q; g.fillRect(0, 0, W, h);
    g.fillStyle = '#1d2433'; g.fillRect(0, h - 190, W, 190); for (let i = 0; i < 5200; i++) { const y = h - 184 + R() * 150; g.fillStyle = ['#e9dcc0', '#b9a58a', '#c23a34', '#3c62a8', '#f3f0e6', '#2a2a30'][Math.floor(R() * 6)]; g.beginPath(); g.arc(R() * W, y, 3.4, 0, 7); g.fill(); } g.fillStyle = '#20242c'; g.fillRect(0, h - 206, W, 18);
    g.fillStyle = '#e8e4d6'; g.fillRect(0, h - 34, W, 34); g.font = '30px Anton'; g.textAlign = 'center'; g.fillStyle = '#1b2f5c'; for (let x = 120; x < W; x += 250) g.fillText(x % 500 < 250 ? 'MATCHFIXARNA' : '1  X  2', x, h - 7);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#4f9a3e' : '#5fae4a'; const a = h + (H - h) * (i / 12) ** 1.5; g.fillRect(0, a, W, H); } g.strokeStyle = '#f6f8ee'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, h + 26); g.lineTo(W, h + 26); g.moveTo(W * 0.3, h + 26); g.lineTo(W * 0.24, h + 120); g.lineTo(W * 0.76, h + 120); g.lineTo(W * 0.7, h + 26); g.stroke();
    g.lineWidth = 8; g.strokeRect(W / 2 - 110, h - 62, 220, 90); g.lineWidth = 1; g.globalAlpha = 0.6; for (let x = -100; x < 110; x += 12) { g.beginPath(); g.moveTo(W / 2 + x, h - 60); g.lineTo(W / 2 + x, h + 26); g.stroke(); } for (let y = -50; y < 26; y += 12) { g.beginPath(); g.moveTo(W / 2 - 110, h + y); g.lineTo(W / 2 + 110, h + y); g.stroke(); } g.globalAlpha = 1;
    for (const x of [W * 0.36, W * 0.66]) { g.fillStyle = '#2a3040'; g.fillRect(x - 5, 60, 10, h - 240); const s = g.createRadialGradient(x, 66, 0, x, 66, 190); s.addColorStop(0, 'rgba(255,255,240,1)'); s.addColorStop(0.16, 'rgba(255,255,235,.75)'); s.addColorStop(1, 'rgba(255,255,235,0)'); g.fillStyle = s; g.fillRect(x - 190, -120, 380, 380); }
  }), cx, 190, BAK - D - 60, 1.15);
  u.strimma([T.x0, T.h, BAK + 6], [T.x1, T.h, BAK + 6], [T.x1 - 60, 2, 210], [T.x0 - 170, 2, 210], '#eaf6e0', 0.2); u.strimma([T.x0 + 40, T.h * 0.7, BAK + 6], [T.x1 - 20, T.h * 0.7, BAK + 6], [T.x1 - 90, 2, 120], [T.x0 - 60, 2, 120], '#eaf6e0', 0.14);
  if (!TEL) {
    // bollnätet, hörnflaggorna och en rad gamla stolar
    const vit = M('#f1eee4', { roughness: 0.5 }); const sv = M('#1d1d1f'); for (const [x, y, z] of [[-690, 24, -296], [-642, 24, -300], [-666, 24, -258], [-668, 62, -284], [-712, 60, -262]]) { const b = nat(new THREE.IcosahedronGeometry(23, 3), vit, fast); b.position.set(x, y, z); for (let i = 0; i < 7; i++) { const q = V(R() - 0.5, R() - 0.3, R()).normalize(); const f = nat(new THREE.CircleGeometry(7, 5), sv, fast); f.position.set(x, y, z).addScaledVector(q, 23.2); f.quaternion.setFromUnitVectors(V(0, 0, 1), q); f.castShadow = false; } }
    for (const [x, c] of [[-590, '#c23a34'], [-566, '#d9b02c']]) { const g = new THREE.Group(); g.position.set(x, 0, BAK + 40); g.rotation.x = -0.12; fast.add(g); pinne(V(0, 0, 0), V(0, 210, 0), 2.6, vit, g, 10); const f = nat(new THREE.PlaneGeometry(50, 38), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 1 }), g); f.position.set(26, 188, 0); }
    for (let i = 0; i < 4; i++) { const x = -500 + i * 62; const p = M('#2c5a9a', { roughness: 0.45 }); lada(50, 6, 44, p, x, 46, BAK + 40, fast, 3); lada(50, 44, 6, p, x, 72, BAK + 18, fast, 3); lada(8, 44, 30, u.stal, x, 22, BAK + 34); }
  }
  // ett lysrör under balken
  if (TEL) u.lysror(60, 700, -40, 170); else { u.lysror(-330, 442, -120, 190); u.lysror(130, 612, -120, 190); }
  u.lampa('#eef2dc', TEL ? 5.4 : 4.3, [TEL ? 40 : 60, TEL ? 800 : 560, 300], [TEL ? 0 : 40, 0, -40], 70);
  u.himmel('#c9cfc4', '#6a675c', 0.6); u.sol('#ffeccc', 0.75, [-160, 240, 900]); u.sol('#e6ffe0', 1.7, [TEL ? -260 : 620, 300, -500]);
  return {};
}

// ---------- g: boxningsklubben ----------

function boxningen(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, papper, canvasTex, fast, ror, TEL, TAK, BAK, SB } = u;
  const O = TEL ? { x0: -256, x1: 64, y0: 0, y1: 408 } : { x0: -724, x1: -222, y0: 0, y1: 402 };
  const sten = (g, s, W, H, Y) => { g.fillStyle = '#2c1a18'; g.fillRect(0, 0, W, H); u.stenar(g, W, H, 27 * s, 9 * s, 1.3 * s, (q) => `rgb(${84 + q * 20},${38 + q * 12},${36 + q * 10})`); g.fillStyle = 'rgba(18,18,20,.72)'; g.fillRect(0, Y(150), W, 150 * s); g.fillStyle = '#d8cfb4'; g.fillRect(0, Y(156), W, 6 * s); flackar(g, W, H, 22, (a) => `rgba(8,6,6,${a})`, 0.1, 0.34, 40 * s, 200 * s); };
  u.halvagg((g, s, W, H, X, Y) => { sten(g, s, W, H, Y); if (TEL) u.schablon(g, s, NAMN, X(0), Y(736), 42, '#e6dcc0', 'rgba(90,42,40,.7)'); else u.schablon(g, s, NAMN, X(-473), Y(446), 62, '#e6dcc0', 'rgba(90,42,40,.7)'); }, [u.rektangel(O.x0, O.y0, O.x1, O.y1)]);
  u.sidor((g, s, W, H, X, Y) => sten(g, s, W, H, Y));
  u.golvet((g, k, W, H) => { for (let x = 0; x < W; x += 15 * k) for (let y = -R() * 200 * k; y < H; y += (190 + R() * 130) * k) { const q = R(); g.fillStyle = `rgb(${84 + q * 26},${58 + q * 18},${38 + q * 12})`; g.fillRect(x, y, 14 * k, 420 * k); g.fillStyle = 'rgba(8,4,2,.5)'; g.fillRect(x, y, 15 * k, 1.4 * k); } flackar(g, W, H, 24, (a) => `rgba(8,5,3,${a})`, 0.1, 0.35, 40 * k, 180 * k); }, { roughness: 0.42, envMapIntensity: 0.4 });
  u.taket((g, W, H) => { g.fillStyle = '#2a2422'; g.fillRect(0, 0, W, H); });
  for (const z of [-240, 20, 280]) lada(2 * SB, 26, 20, M('#1f1c1b'), 0, TAK - 13, z);
  // karmen, och rummet bredvid med ringen
  const karm = M('#1b1715', { roughness: 0.6 }); const w = O.x1 - O.x0; const cx = (O.x0 + O.x1) / 2; for (const x of [O.x0, O.x1]) lada(18, O.y1 + 8, 40, karm, x, O.y1 / 2, BAK - 6); lada(w + 36, 20, 40, karm, cx, O.y1 + 6, BAK - 6);
  const RZ = BAK - 330; const RB = TEL ? 380 : 560; const RD = 440; const H = 78;
  plan(1500, 760, canvasTex(1024, 512, (g, W, Hh) => { sten(g, 0.68, W, Hh, (y) => (760 - y) * 0.68); }), cx, 380, BAK - 660).material.color.set('#8a8080'); lada(1500, 4, 700, M('#2c211a'), cx, -4, BAK - 345);
  {
    const g = new THREE.Group(); g.position.set(cx, 0, RZ); fast.add(g); lada(RB + 50, H, RD + 50, M('#20325a', { roughness: 0.8 }), 0, H / 2 - 1, 0, g); lada(RB + 54, 9, RD + 54, M('#16171a'), 0, H - 4, 0, g);
    const duk = plan(RB + 50, RD + 50, canvasTex(512, 512, (c, W, Hh) => { c.fillStyle = '#dcd5c0'; c.fillRect(0, 0, W, Hh); flackar(c, W, Hh, 20, (a) => `rgba(110,90,60,${a})`, 0.05, 0.25, 20, 90); c.fillStyle = '#8f2a24'; c.textAlign = 'center'; c.font = '190px "Alfa Slab One"'; c.fillText('13', W / 2, 330); c.lineWidth = 12; c.strokeStyle = '#8f2a24'; c.beginPath(); c.arc(W / 2, 262, 170, 0, 7); c.stroke(); }), 0, H + 1.2, 0, g, { roughness: 0.9 }); duk.rotation.x = -Math.PI / 2;
    for (const [i, x] of [-1, 1].entries()) for (const [j, z] of [-1, 1].entries()) { const px = (x * RB) / 2; const pz = (z * RD) / 2; pinne(V(px, 0, pz), V(px, H + 156, pz), 7, u.krom, g, 14); lada(22, 118, 22, M(i === j ? '#a3302a' : i ? '#e9e4d6' : '#274f8e', { roughness: 0.5 }), px - x * 12, H + 88, pz - z * 12, g, 6); }
    for (const [k, y] of [44, 88, 132].entries()) { const c = M(['#a3302a', '#eee8d8', '#274f8e'][k], { roughness: 0.6 }); for (const s of [-1, 1]) { pinne(V(-RB / 2, H + y, (s * RD) / 2), V(RB / 2, H + y, (s * RD) / 2), 4.4, c, g, 10); pinne(V((s * RB) / 2, H + y, -RD / 2), V((s * RB) / 2, H + y, RD / 2), 4.4, c, g, 10); } }
  }
  // plåtlampor: en över ringen och en över bänken
  const skarm = M('#23483c', { roughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.6 }); const lampor = [];
  const plat = (x, y, z, r, tak) => { const g = new THREE.Group(); g.position.set(x, tak, z); ror.add(g); pinne(V(0, y - tak + 30, 0), V(0, 0, 0), 1.4, M('#111111'), g, 6); nat(new THREE.CylinderGeometry(r * 0.2, r, r * 0.62, 36, 1, true), skarm, g).position.y = y - tak + 14; const k = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 18, 14), u.lyser('#fff2c8')); k.position.y = y - tak - 2; g.add(k); lampor.push(g); };
  plat(cx, 352, RZ + 20, 58, 760); if (TEL) plat(100, 752, 20, 46, TAK); else { plat(-60, 548, -40, 48, TAK); plat(356, 548, -40, 48, TAK); }
  u.strimma([cx - 40, 340, RZ + 60], [cx + 40, 340, RZ + 60], [cx + 250, H, RZ + 80], [cx - 250, H, RZ + 80], '#fff0c4', 0.36);
  const rl = new THREE.PointLight('#fff0c8', 5.2, 900, 0.4); rl.position.set(cx, 330, RZ + 60); u.scen.add(rl);
  // affischerna
  const gala = (a, b, dag, bas, tryck) => canvasTex(300, 430, (g, W, Hh) => { papper(g, W, Hh, bas); g.textAlign = 'center'; g.fillStyle = tryck; g.fillRect(0, 0, W, 70); g.fillStyle = bas; g.font = '44px Anton'; g.fillText('BOXNINGSGALA', W / 2, 53); g.fillStyle = '#1b1814'; for (const [s, x] of [[1, 86], [-1, 214]]) { g.save(); g.translate(x, 190); g.scale(s, 1); g.beginPath(); g.arc(0, -52, 24, 0, 7); g.fill(); g.beginPath(); g.moveTo(-34, 74); g.lineTo(-32, -10); g.quadraticCurveTo(0, -36, 30, -14); g.lineTo(26, 74); g.fill(); g.lineWidth = 17; g.lineCap = 'round'; g.strokeStyle = '#1b1814'; g.beginPath(); g.moveTo(22, -6); g.lineTo(44, 16); g.lineTo(46, -26); g.stroke(); g.fillStyle = tryck; g.beginPath(); g.arc(47, -34, 17, 0, 7); g.fill(); g.fillStyle = '#1b1814'; g.restore(); } g.font = '58px Anton'; g.fillText(a, W / 2, 324); g.font = '24px Anton'; g.fillText('MOT', W / 2, 352); g.font = '58px Anton'; g.fillText(b, W / 2, 406); g.font = '18px Skrivmaskin'; g.fillText(dag, W / 2, 425); });
  const upp = (x, y, w1, m, v) => { plan(w1, w1 * 1.43, m, x, y, BAK + 2).rotation.z = v; };
  if (TEL) upp(196, 252, 100, gala('LAINO', 'DOGGE', 'CIRKUS 13 MARS 1994', '#e3d5a8', '#9c2f22'), 0.03);
  else { upp(432, 330, 118, gala('LAINO', 'DOGGE', 'CIRKUS 13 MARS 1994', '#e3d5a8', '#9c2f22'), 0.02); upp(566, 344, 118, gala('TEJDER', 'LAINO', 'HOVET 13 MAJ 1995', '#ece4cc', '#22365e'), -0.03); upp(700, 328, 118, gala('DOGGE', 'TEJDER', 'SOLNAHALLEN 13 OKTOBER', '#d8c48a', '#1d1a16'), 0.025); }
  // säckarna, päronbollen, klockan och handskarna på sin spik
  if (TEL) u.sack(-244, -294, 150, 330, '#7a241e', 28); else { u.sack(672, -70, 118, 318, '#7a241e'); u.sack(716, -230, 128, 312, '#26272a', 32); }
  const paron = new THREE.Group();
  if (!TEL) {
    const x = 470; const y = 522; lada(92, 9, 74, M('#8a6236', { roughness: 0.5 }), x, y, BAK + 42, fast, 4); for (const s of [-1, 1]) pinne(V(x + s * 34, y - 46, BAK + 2), V(x + s * 34, y - 4, BAK + 60), 3, u.stal); paron.position.set(x, y - 6, BAK + 44); ror.add(paron); const b = nat(new THREE.SphereGeometry(17, 24, 18), M('#7a241e', { roughness: 0.3, envMapIntensity: 0.8 }), paron); b.scale.y = 1.35; b.position.y = -34; pinne(V(0, -14, 0), V(0, 0, 0), 2, u.krom, paron, 8);
    const kl = nat(new THREE.CylinderGeometry(24, 24, 9, 32), M('#c9a24a', { metalness: 0.9, roughness: 0.25, envMapIntensity: 1.1 }), fast); kl.rotation.x = Math.PI / 2; kl.position.set(330, 330, BAK + 10); pinne(V(330, 352, BAK + 18), V(330, 338, BAK + 18), 3.4, u.stal);
  }
  for (const [x, y, z] of TEL ? [[196, 150, BAK + 16]] : [[-196, 232, BAK + 16], [366, 236, BAK + 16]]) for (const s of [-1, 1]) { const h = M('#a3302a', { roughness: 0.3, envMapIntensity: 0.7 }); const b = nat(new THREE.SphereGeometry(15, 22, 16), h, fast); b.scale.set(1, 1.25, 0.85); b.position.set(x + s * 14, y - 26, z); const t = nat(new THREE.SphereGeometry(7, 14, 10), h, fast); t.position.set(x + s * 27, y - 20, z + 4); pinne(V(x + s * 13, y - 10, z), V(x + s * 9, y + 6, z), 10, M('#ece6d4'), fast, 16); pinne(V(x + s * 9, y + 6, z), V(x, y + 26, z - 8), 1, M('#ece6d4'), fast, 5); }
  u.lampa('#fff0c6', TEL ? 6.2 : 5.4, [TEL ? 60 : 100, TAK - 40, 200], [TEL ? 20 : 60, 0, -20], TEL ? 58 : 62, 1);
  u.himmel('#c8b8a0', '#4c3e34', 0.72); u.sol('#ffe6c0', 0.72, [-160, 240, 900]); u.sol('#ffd0a0', 0.7, [-560, 420, -300]);
  return { tick(t) { u.svang(t); paron.rotation.x = 0.1 * Math.sin(t * 2.1); lampor.forEach((g, i) => { g.rotation.z = 0.012 * Math.sin(t * 0.8 + i * 2); }); } };
}

// ---------- h: fabriken ----------

function fabriken(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, canvasTex, fast, ror, TEL, TAK, BAK, SB } = u;
  // fönstren: mitten, bredden, nederkanten och toppen
  const F = TEL ? [[-96, 296, 60, 432]] : [[-482, 350, 96, 556], [566, 326, 96, 548]];
  const valv = ([x, w, y0, y1]) => (p) => { const r = w / 2; p.moveTo(x - r, y0); p.lineTo(x - r, y1 - r); p.absarc(x, y1 - r, r, Math.PI, 0, true); p.lineTo(x + r, y0); p.closePath(); };
  const tegel = (g, s, W, H) => { g.fillStyle = '#6a5a4c'; g.fillRect(0, 0, W, H); u.stenar(g, W, H, 25 * s, 8 * s, 1.3 * s, (q) => `rgb(${136 + q * 46},${74 + q * 28},${54 + q * 20})`); flackar(g, W, H, 26, (a) => `rgba(20,12,8,${a})`, 0.08, 0.32, 40 * s, 220 * s); flackar(g, W, H, 9, (a) => `rgba(236,226,206,${a})`, 0.08, 0.24, 30 * s, 130 * s); };
  u.halvagg((g, s, W, H, X, Y) => {
    tegel(g, s, W, H);
    // stenarna runt valven
    for (const [x, w, y0, y1] of F) { const r = w / 2; for (let i = 0; i < 27; i++) { const a = (i + 0.5) * (Math.PI / 27); g.save(); g.translate(X(x + (r + 15) * Math.cos(a)), Y(y1 - r + (r + 15) * Math.sin(a))); g.rotate(Math.PI / 2 - a); const q = R() * 30; g.fillStyle = `rgb(${150 + q},${92 + q * 0.6},${66 + q * 0.4})`; g.fillRect(-8.6 * s, -15 * s, 17 * s, 30 * s); g.strokeStyle = 'rgba(60,46,36,.8)'; g.lineWidth = 1.2 * s; g.strokeRect(-8.6 * s, -15 * s, 17 * s, 30 * s); g.restore(); } }
    u.schablon(g, s, NAMN, X(TEL ? 0 : 10), Y(TEL ? 748 : 552), TEL ? 46 : 54, 'rgba(238,230,210,.92)', 'rgba(130,76,56,.75)');
  }, F.map(valv));
  u.sidor((g, s, W, H) => tegel(g, s, W, H));
  u.golvet((g, k, W, H, X, Z) => {
    g.fillStyle = '#5c5850'; g.fillRect(0, 0, W, H); u.korn(g, W, H, 7000 * k, 0.05, 0.07); flackar(g, W, H, 30, (a) => `rgba(12,10,8,${a})`, 0.1, 0.36, 40 * k, 190 * k);
    // durkplåten och rälsen
    g.fillStyle = 'rgba(120,124,126,.55)'; g.fillRect(X(-240), 0, 480 * k, H); g.fillStyle = 'rgba(20,20,20,.45)'; for (let y = 0, r = 0; y < H; y += 15 * k, r++) for (let x = X(-240) + (r % 2) * 12 * k; x < X(240) - 8 * k; x += 24 * k) { g.save(); g.translate(x + 6 * k, y); g.rotate(r % 2 ? 0.8 : -0.8); g.fillRect(-6 * k, -1.6 * k, 12 * k, 3.2 * k); g.restore(); } for (const x of [-240, 240]) { g.fillStyle = '#1b1a18'; g.fillRect(X(x) - 7 * k, 0, 14 * k, H); g.fillStyle = '#b9bcbc'; g.fillRect(X(x) - 2.5 * k, 0, 5 * k, H); }
    g.fillStyle = 'rgba(255,224,170,.3)'; for (const [x, w] of F) for (let i = 0; i < 4; i++) { const a = x - w / 2 + (i * w) / 4 + 4; g.beginPath(); g.moveTo(X(a - 40), Z(-120)); g.lineTo(X(a - 40 + w / 4 - 10), Z(-120)); g.lineTo(X(a - 150 + w / 4), Z(270)); g.lineTo(X(a - 160), Z(270)); g.fill(); }
  }, { roughness: 0.5, envMapIntensity: 0.4 });
  u.taket((g, W, H) => { g.fillStyle = '#3b3731'; g.fillRect(0, 0, W, H); g.fillStyle = '#26231f'; for (let x = 0; x < W; x += 12) g.fillRect(x, 0, 3, H); });
  // utsikten: kvällsljus, skorstenar och sågtandade tak
  const ute = canvasTex(1024, 768, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#93a9c0'); q.addColorStop(0.5, '#f3d9a4'); q.addColorStop(1, '#f7b86a'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(92,78,78,.8)'; for (let x = -30; x < W; x += 110) { g.beginPath(); g.moveTo(x, H); g.lineTo(x, H - 190); g.lineTo(x + 40, H - 262); g.lineTo(x + 110, H - 190); g.lineTo(x + 110, H); g.fill(); } g.fillStyle = 'rgba(66,54,56,.9)'; for (const [x, h, w] of [[190, 560, 44], [610, 620, 50], [860, 470, 36]]) { g.beginPath(); g.moveTo(x - w * 0.62, H); g.lineTo(x - w * 0.4, H - h); g.lineTo(x + w * 0.4, H - h); g.lineTo(x + w * 0.62, H); g.fill(); g.fillRect(x - w * 0.5, H - h - 12, w, 14); } flackar(g, W, H * 0.5, 14, (a) => `rgba(255,250,240,${a})`, 0.1, 0.45, 40, 150); });
  const jarn = M('#2c2f30', { roughness: 0.55, metalness: 0.4 });
  for (const f of F) {
    const [x, w, y0, y1] = f; const r = w / 2; u.utsikt(w + 60, y1 - y0 + 60, ute, x, (y0 + y1) / 2, BAK - 40, 0.95);
    for (let i = 1; i < 6; i++) { const dx = -r + (i * w) / 6; const top = y1 - r + Math.sqrt(Math.max(0, r * r - dx * dx)); lada(i === 3 ? 8 : 4.5, top - y0, 6, jarn, x + dx, (top + y0) / 2, BAK - 12); } for (let y = y0 + 58; y < y1 - 20; y += 58) { const b = y < y1 - r ? r : Math.sqrt(Math.max(0, r * r - (y - y1 + r) ** 2)); lada(2 * b, 4.5, 6, jarn, x, y, BAK - 12); } const b = nat(new THREE.TorusGeometry(r, 5, 8, 40, Math.PI), jarn, fast); b.position.set(x, y1 - r, BAK - 8); for (const s of [-1, 1]) lada(9, y1 - r - y0, 12, jarn, x + s * r, (y1 - r + y0) / 2, BAK - 8); lada(w + 34, 13, 44, M('#8c8474', { roughness: 0.9 }), x, y0 - 5, BAK + 8);
    u.strimma([x - r + 10, y1 - 70, BAK + 8], [x + r - 10, y1 - 70, BAK + 8], [x + r - 150, 3, 270], [x - r - 170, 3, 270], '#ffdca0', 0.24); u.strimma([x - r + 10, y1 - 190, BAK + 8], [x + r * 0.2, y1 - 190, BAK + 8], [x - 120, 3, 150], [x - r - 120, 3, 150], '#ffdca0', 0.16);
  }
  // fackverket under taket
  for (const z of TEL ? [-60] : [-70, 260]) { const y0 = TAK - (TEL ? 60 : 44); lada(2 * SB, 9, 22, jarn, 0, y0, z); lada(2 * SB, 9, 22, jarn, 0, TAK - 4, z); for (let x = -SB; x < SB; x += 74) { pinne(V(x, y0, z), V(x + 37, TAK - 6, z), 3.6, jarn, fast, 6); pinne(V(x + 37, TAK - 6, z), V(x + 74, y0, z), 3.6, jarn, fast, 6); } }
  // axeln med remskivorna: snurrar än
  const ax = TEL ? 800 : 598; const az = -226; pinne(V(-SB, ax, az), V(SB, ax, az), 5.6, u.krom, fast, 14); const hjul = [];
  for (const [x, r] of TEL ? [[-190, 46], [120, 34]] : [[-640, 36], [-250, 50], [300, 40], [700, 48]]) {
    const g = new THREE.Group(); g.position.set(x, ax, az); ror.add(g); const k = nat(new THREE.CylinderGeometry(r, r, 20, 36, 1, true), M('#6b4a34', { roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }), g); k.rotation.z = Math.PI / 2; const s1 = ring(10, 0, 0, r - 2, 3, jarn, g); s1.rotation.y = Math.PI / 2; const s2 = ring(-10, 0, 0, r - 2, 3, jarn, g); s2.rotation.y = Math.PI / 2; for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; pinne(V(0, -r * Math.cos(a), -r * Math.sin(a)), V(0, r * Math.cos(a), r * Math.sin(a)), 3, jarn, g, 8); } hjul.push([g, 60 / r]);
    for (const s of [-1, 1]) lada(15, 200, 2.5, M('#4a2f1c', { roughness: 0.7 }), x, ax + 100, az + s * r);
  }
  // kugghjulen mot väggen
  const kugg = (x, y, z, r, n, lut, c) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) for (const [q, k] of [[0, 0.88], [0.28, 0.88], [0.36, 1], [0.66, 1], [0.74, 0.88]]) { const a = ((i + q) * 2 * Math.PI) / n; s[i || q ? 'lineTo' : 'moveTo'](r * k * Math.cos(a), r * k * Math.sin(a)); } for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; const p = new THREE.Path(); p.absarc(r * 0.5 * Math.cos(a), r * 0.5 * Math.sin(a), r * 0.2, 0, 2 * Math.PI, true); s.holes.push(p); } const p = new THREE.Path(); p.absarc(0, 0, r * 0.13, 0, 2 * Math.PI, true); s.holes.push(p); const m = nat(new THREE.ExtrudeGeometry(s, { depth: 14, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 1 }), M(c, { metalness: 0.6, roughness: 0.5, envMapIntensity: 0.8 }), fast); m.rotation.x = -lut; m.position.set(x, y, z); };
  if (TEL) kugg(-232, 56, BAK + 32, 56, 15, 0.2, '#5c4a3c'); else { kugg(-690, 84, BAK + 46, 84, 18, 0.22, '#5c4a3c'); kugg(-212, 52, BAK + 40, 52, 14, 0.3, '#70757a'); kugg(706, 76, BAK + 44, 76, 17, 0.22, '#4a4e50'); }
  // traversen med kroken
  const kr = new THREE.Group(); const kx = TEL ? 244 : 652; kr.position.set(kx, TAK, -96); ror.add(kr); const ky = (TEL ? 700 : 356) - TAK; lada(34, 44, 26, M('#d9a92c', { roughness: 0.5 }), 0, ky + 40, 0, kr, 4); for (const s of [-1, 1]) for (let y = ky + 64; y < 0; y += 13) { const l = ring(s * 9, y, 0, 5, 1.5, u.stal, kr); l.scale.y = 1.5; l.rotation.y = (Math.round(y / 13) % 2) * 1.4; } const kk = nat(new THREE.TorusGeometry(17, 4.6, 10, 28, Math.PI * 1.45), u.krom, kr); kk.position.y = ky - 8; kk.rotation.z = -Math.PI * 0.95; pinne(V(0, ky + 6, 0), V(0, ky + 22, 0), 5, u.krom, kr, 10);
  u.lampa('#ffe6ba', TEL ? 5.4 : 4.4, [TEL ? 80 : 240, TAK + 60, 330], [0, 0, -50], 66);
  u.himmel('#e6d6bc', '#5a4c40', 0.62); u.sol('#ffe9c8', 0.7, [-160, 240, 900]); u.sol('#ffcf8c', 2.0, [TEL ? -160 : 300, 520, -560]);
  return { tick(t) { for (const [g, f] of hjul) g.rotation.x = t * f; kr.rotation.z = 0.012 * Math.sin(t * 0.8); } };
}

// ---------- i: omklädningsrummet ----------

const PIXLAR = { A: '01110 10001 10001 11111 10001 10001 10001', K: '10001 10010 10100 11000 10100 10010 10001', T: '11111 00100 00100 00100 00100 00100 00100', R: '11110 10001 10001 11110 10100 10010 10001', E: '11111 10000 10000 11110 10000 10000 11111', O: '01110 10001 10001 10001 10001 10001 01110', N: '10001 11001 10101 10101 10011 10001 10001', ' ': '000 000 000 000 000 000 000' };

function omkladningen(u) {
  const { THREE, V, M, R, lada, pinne, ring, nat, plan, flackar, canvasTex, fast, ror, TEL, TAK, BAK, SB } = u;
  const kakel = (g, s, W, H) => { g.fillStyle = '#a9aba4'; g.fillRect(0, 0, W, H); u.stenar(g, W, H, 15 * s, 15 * s, 1.5 * s, (q) => (q < 0.02 ? '#c4c0b0' : `rgb(${224 + q * 14},${226 + q * 13},${218 + q * 14})`), false, H % (15 * s) - 15 * s); };
  u.bakvagg((g, s, W, H, X, Y) => {
    kakel(g, s, W, H);
    // klubbens namn lagt i små mörka och vita plattor
    const r = [...NAMN].map((b) => PIXLAR[b].split(' ')); const bred = r.reduce((a, b) => a + b[0].length + 1, -1); const c = (TEL ? 400 : 370) / bred; const y0 = TEL ? 790 : 588; const h = 9 * c;
    g.fillStyle = '#1b2c4c'; g.fillRect(0, Y(y0), W, h * s); const nx = Math.ceil((2 * SB) / c / 2); const x0 = -(bred * c) / 2; const tand = new Set(); let k = 0; for (const b of r) { b.forEach((rad, y) => [...rad].forEach((q, x) => { if (q === '1') tand.add(`${k + x},${y + 1}`); })); k += b[0].length + 1; }
    for (let i = -nx; i < nx + bred; i++) for (let j = 0; j < 9; j++) { const q = R() * 14; g.fillStyle = tand.has(`${i},${j}`) ? '#f4f2e8' : `rgb(${28 + q},${46 + q},${80 + q})`; g.fillRect(X(x0 + i * c) + 0.5 * s, Y(y0) + j * c * s + 0.5 * s, (c - 1) * s, (c - 1) * s); }
    g.fillStyle = '#1b2c4c'; g.fillRect(0, Y(15), W, 15 * s); flackar(g, W, H, 14, (a) => `rgba(110,96,56,${a})`, 0.03, 0.12, 40 * s, 180 * s);
  }, { roughness: 0.22, envMapIntensity: 0.45 });
  u.sidor((g, s, W, H) => kakel(g, s, W, H), { roughness: 0.25 });
  u.golvet((g, k, W, H, X, Z) => { g.fillStyle = '#6f716c'; g.fillRect(0, 0, W, H); for (let y = 0, r = 0; y < H; y += 22 * k, r++) for (let x = 0, c = 0; x < W; x += 22 * k, c++) { const q = R() * 14; const m = (r + c) % 2; g.fillStyle = m ? `rgb(${70 + q},${76 + q},${82 + q})` : `rgb(${176 + q},${178 + q},${172 + q})`; g.fillRect(x + 0.7 * k, y + 0.7 * k, 20.6 * k, 20.6 * k); } flackar(g, W, H, 16, (a) => `rgba(30,28,20,${a})`, 0.06, 0.2, 40 * k, 180 * k); g.fillStyle = '#2a2c2c'; g.beginPath(); g.arc(X(-150), Z(100), 15 * k, 0, 7); g.fill(); g.strokeStyle = '#b9bcba'; g.lineWidth = 3 * k; for (const q of [-7, 0, 7]) { g.beginPath(); g.moveTo(X(-150 - 11), Z(100 + q)); g.lineTo(X(-150 + 11), Z(100 + q)); g.stroke(); } }, { roughness: 0.22, envMapIntensity: 0.6 });
  u.taket((g, W, H) => { g.fillStyle = '#d5d5cc'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(60,60,54,.5)'; g.lineWidth = 2; for (let i = 0; i <= W; i += 32) { g.strokeRect(i, 0, 32, H); g.strokeRect(0, i, W, 32); } }, { emissive: '#4c4c46' });
  // plåtskåpen; nummer 13 står öppet
  const pl = M('#5f7d94', { roughness: 0.4, metalness: 0.35, envMapIntensity: 0.6 }); const mork = M('#1c2226'); const kant = M('#4a6478', { roughness: 0.45, metalness: 0.35 });
  const nr = (n) => canvasTex(96, 56, (g, W, H) => { g.fillStyle = '#efece0'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1b1b'; g.font = '44px Anton'; g.textAlign = 'center'; g.fillText(n, W / 2, 44); });
  const skap = (x, n, oppet = false) => {
    const w = 63; const h = 206; const d = 46; const y = 14; const z = BAK + d / 2;
    lada(w, 14, d - 8, mork, x, 7, z); if (oppet) { for (const s of [-1, 1]) lada(2.5, h, d, kant, x + (s * w) / 2, y + h / 2, z); lada(w, 3, d, kant, x, y + h, z); lada(w, h, 2, mork, x, y + h / 2, BAK + 3); lada(w, 3, d, kant, x, y + h - 42, z); } else lada(w - 1, h, d, kant, x, y + h / 2, z);
    const g = new THREE.Group(); g.position.set(x - w / 2 + 2, y, BAK + d); if (oppet) g.rotation.y = -1.9; fast.add(g);
    lada(w - 4, h - 5, 3, pl, w / 2 - 2, h / 2, 1.6, g); for (const y1 of [26, 34, 42, 168, 176, 184]) lada(w - 26, 3, 1.4, mork, w / 2 - 2, y1, 3.6, g); lada(5, 16, 4, u.krom, w - 14, h * 0.52, 4.6, g); plan(20, 12, nr(n), w / 2 - 2, h * 0.76, 3.7, g);
    if (oppet) { const t = M('#8f2430', { roughness: 1 }); lada(34, 92, 12, t, x, y + h - 98, z, fast, 6); lada(12, 104, 5, M('#efe9da', { roughness: 1 }), x + 9, y + h - 104, z + 12, fast, 2); lada(44, 20, 26, M('#2a2a2c', { roughness: 0.9 }), x, y + 12, z + 2, fast, 7); }
  };
  if (TEL) [-226, -161, -96, -31, 34, 226].forEach((x, i) => skap(x, [9, 10, 11, 12, 13, 14][i], i === 1)); else for (let i = 0; i < 8; i++) skap(-700 + i * 65, i + 7, i === 6);
  // ovanpå skåpen: väskan, bollarna och en buckla
  const vit = M('#f4f1e8', { roughness: 0.45 });
  const boll = (x, y, z) => { nat(new THREE.IcosahedronGeometry(21, 3), vit, fast).position.set(x, y, z); for (let i = 0; i < 9; i++) { const q = V(Math.sin(i * 2.4), Math.cos(i * 1.7) * 0.8, 0.4 + 0.6 * Math.abs(Math.cos(i))).normalize(); const f = nat(new THREE.CircleGeometry(6.4, 5), M('#1b1b1d'), fast); f.position.set(x, y, z).addScaledVector(q, 21.2); f.quaternion.setFromUnitVectors(V(0, 0, 1), q); f.castShadow = false; } };
  if (!TEL) { boll(-690, 244, BAK + 26); boll(-644, 244, BAK + 28); lada(104, 42, 40, M('#23406e', { roughness: 0.7 }), -520, 244, BAK + 26, fast, 12); lada(106, 7, 41, vit, -520, 246, BAK + 26, fast, 3); const g = M('#c9a24a', { metalness: 1, roughness: 0.22, envMapIntensity: 1.2 }); pinne(V(-360, 222, BAK + 26), V(-360, 230, BAK + 26), 13, mork, fast, 20); pinne(V(-360, 230, BAK + 26), V(-360, 246, BAK + 26), 3.4, g, fast, 12); nat(new THREE.CylinderGeometry(17, 8, 28, 26, 1, true), new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 1, roughness: 0.22, envMapIntensity: 1.2, side: THREE.DoubleSide }), fast).position.set(-360, 260, BAK + 26); for (const s of [-1, 1]) ring(-360 + s * 19, 262, BAK + 26, 8, 1.8, g); }
  // matchtröjorna på krok
  const troja = (x, y, n, a, b, monster) => {
    const t = canvasTex(320, 340, (g, W, H) => {
      const form = () => { g.beginPath(); g.moveTo(116, 12); g.quadraticCurveTo(160, 40, 204, 12); g.lineTo(246, 26); g.lineTo(312, 112); g.lineTo(264, 146); g.lineTo(240, 118); g.lineTo(244, 330); g.lineTo(76, 330); g.lineTo(80, 118); g.lineTo(56, 146); g.lineTo(8, 112); g.lineTo(74, 26); g.closePath(); }; form(); g.save(); g.clip(); g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; if (monster === 'rand') for (let i = 0; i < W; i += 56) g.fillRect(i, 0, 28, H); if (monster === 'tvar') for (let i = 0; i < H; i += 64) g.fillRect(0, i + 34, W, 32); if (monster === 'halv') g.fillRect(W / 2, 0, W, H); if (monster === 'band') { g.beginPath(); g.moveTo(60, 40); g.lineTo(130, 10); g.lineTo(270, 280); g.lineTo(200, 330); g.fill(); }
      const q = g.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.07)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); g.font = '150px "Alfa Slab One"'; g.textAlign = 'center'; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#1b1b1b'; g.fillStyle = '#ffffff'; g.strokeText(n, W / 2, 244); g.fillText(n, W / 2, 244); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; form(); g.stroke();
    });
    const m = plan(96, 102, t, x, y - 58, BAK + 20, fast, { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }); m.castShadow = true; m.rotation.y = 0.12 * (R() - 0.5); pinne(V(x, y, BAK + 3), V(x, y, BAK + 22), 2.4, u.krom, fast, 10); nat(new THREE.SphereGeometry(4, 12, 10), u.krom, fast).position.set(x, y + 1, BAK + 23);
  };
  const tra = M('#b98a4c', { roughness: 0.4 });
  if (TEL) { lada(330, 15, 5, tra, -92, 420, BAK + 3); troja(-196, 420, '13', '#8f2430', '#e9e4d6', 'rand'); troja(-92, 420, '10', '#1a5cab', '#e9e4d6', 'halv'); troja(12, 420, '7', '#e9e4d6', '#1d1d1f', 'band'); } else {
    lada(368, 15, 5, tra, 562, 372, BAK + 3); troja(430, 372, '7', '#e9e4d6', '#1d1d1f', 'band'); troja(536, 372, '13', '#8f2430', '#e9e4d6', 'rand'); troja(642, 372, '10', '#1a5cab', '#e9e4d6', 'halv'); troja(738, 372, '1', '#d9b02c', '#1d1d1f', 'tvar');
    // bänken under, med skor och en flaska
    for (const z of [BAK + 28, BAK + 48, BAK + 68]) lada(360, 6, 15, tra, 566, 56, z, fast, 2); for (const x of [416, 566, 716]) { lada(8, 53, 52, u.stal, x, 27, BAK + 48); }
    for (const [x, v] of [[470, 0.3], [500, -0.1], [628, 0.1], [662, 0.5]]) { const g = new THREE.Group(); g.position.set(x, 0, BAK + 92); g.rotation.y = v; fast.add(g); const s = M('#17181a', { roughness: 0.3, envMapIntensity: 0.6 }); lada(19, 11, 48, s, 0, 9, 0, g, 5); lada(18, 14, 22, s, 0, 17, -12, g, 5); for (const q of [-4, 3, 10]) lada(20, 1.6, 3, vit, 0, 15, q, g); }
    pinne(V(600, 59, BAK + 50), V(600, 84, BAK + 50), 8, M('#e6e2d4', { roughness: 0.3 }), fast, 18); pinne(V(600, 84, BAK + 50), V(600, 92, BAK + 50), 5, M('#a3302a'), fast, 14);
  }
  // moppen och hinken
  if (!TEL) { const x = 690; const z = -196; nat(new THREE.CylinderGeometry(30, 25, 46, 26, 1, true), new THREE.MeshStandardMaterial({ color: '#d9b02c', roughness: 0.4, side: THREE.DoubleSide }), fast).position.set(x, 24, z); pinne(V(x, 30, z), V(x + 34, 236, z - 30), 3, tra); nat(new THREE.SphereGeometry(16, 14, 10), M('#d6d2c4', { roughness: 1 }), fast).position.set(x, 40, z); }
  for (const [x, z] of TEL ? [[0, -20]] : [[-330, -60], [230, -60], [-330, 300], [230, 300]]) u.lysror(x, TAK - 16, z, 230, '#fbfff6');
  u.lampa('#f6fbf2', TEL ? 5.6 : 4.4, [TEL ? 30 : 80, TAK - 20, 260], [TEL ? 0 : 60, 0, -40], 72);
  u.himmel('#f2f6f2', '#9a9c96', 0.95); u.sol('#fff4e2', 0.8, [-160, 240, 900]); u.sol('#d6e8ff', 0.9, [500, 480, -300]);
  return {};
}
