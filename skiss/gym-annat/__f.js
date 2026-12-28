// Fyra skisser i det riktiga gymmet: a Bastun, b Bortförklaringen, c Det som tynger, d Resekassan
export default async function skiss(f, o = {}) {
  const G = window.__gym; const { THREE, V, E, L, scen, folk, kam, varld, ur, sp, SK } = G; const X = L.x; const M = L.M;
  const TEL = innerHeight > innerWidth; const [DL, DT, DJ] = folk;
  await document.fonts.load('700 40px Caveat'); await document.fonts.load('40px "Alfa Slab One"'); await document.fonts.load('60px VT323');
  const kamera = (fov, p, m) => { kam.fov = fov; kam.position.set(...p); kam.lookAt(...m); kam.updateProjectionMatrix(); kam.updateMatrixWorld(); };
  const KR = '#eef0e6';
  function tavla(rita) {
    const g = X.tc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(X.bott, 0, 0); g.setTransform(X.tk, 0, 0, X.tk, 0, 0); g.fillStyle = g.strokeStyle = KR; g.lineCap = 'round';
    rita(g, X.tw, X.th); g.globalAlpha = 1; g.fillStyle = 'rgba(34,48,42,.4)'; for (const s of X.slit) g.fillRect(...s); X.tT.needsUpdate = true;
  }
  const kr = (g, txt, x, y, px, al = 'left', a = 1) => { g.globalAlpha = a; g.textAlign = al; g.font = `700 ${px}px Caveat`; g.fillText(txt, x, y); g.globalAlpha = 1; };
  const sta = (o1, S, arm = G.HANG, u = 0) => { Object.assign(o1, S); o1.flas = 0; o1.nick = 0; o1.P = G.star(o1, arm, u); };
  const text = (w, h, fn, k = 4) => { const t = X.canvasTex(w * k, h * k, (g) => { g.scale(k, k); fn(g, w, h); }); t.anisotropy = 8; return t; };
  const gruppen = new THREE.Group(); scen.add(gruppen);
  document.querySelectorAll('.gym-knapp').forEach((b) => b.remove());

  if (f === 'a') {
    // ---------- Bastun ----------
    for (const c of scen.children) if (!c.isLight && c !== gruppen && !folk.some((x) => x.g.fig === c) && !(c.isObject3D && c.type === 'Object3D')) c.visible = false;
    const B = TEL ? 330 : 620; const HO = TEL ? 760 : 560;
    const trae = (w, h, s, ton = 0) => text(w, h, (g) => {
      const n = Math.round(h / 23); let fr = 7 + ton; const R = () => { fr = (fr * 16807) % 2147483647; return fr / 2147483647; };
      for (let i = 0; i < n; i++) {
        const y = (i * h) / n; const l = 52 + R() * 9; g.fillStyle = `hsl(${29 + R() * 5},${44 + R() * 8}%,${l}%)`; g.fillRect(0, y, w, h / n);
        for (let j = 0; j < 9; j++) { g.strokeStyle = `rgba(96,52,18,${0.05 + R() * 0.13})`; g.lineWidth = 0.4 + R(); const yy = y + R() * (h / n); g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 4 * (R() - 0.5), w * 0.6, yy + 5 * (R() - 0.5), w, yy); g.stroke(); }
        for (let j = 0; j < w / 230; j++) if (R() < 0.5) { const x = R() * w; g.fillStyle = 'rgba(92,46,16,.55)'; g.beginPath(); g.ellipse(x, y + h / n / 2, 4, 2.8, 0, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(50,24,6,.62)'; g.fillRect(0, y, w, 1.5);
      }
    }, s);
    const vm = { roughness: 0.75, envMapIntensity: 0.25 };
    X.plan(2 * B, HO, trae(2 * B, HO, 1.6), 0, HO / 2, -215, gruppen, vm);
    for (const s of [-1, 1]) X.plan(900, HO, trae(900, HO, 1.2, 40), s * B, HO / 2, 235, gruppen, vm).rotation.y = -s * Math.PI / 2;
    X.plan(2 * B, 900, trae(2 * B, 900, 1, 90), 0, HO, 235, gruppen, vm).rotation.x = Math.PI / 2;
    X.plan(2 * B, 900, trae(2 * B, 900, 1, 130), 0, 0, 235, gruppen, { ...vm, color: '#a98a70' }).rotation.x = -Math.PI / 2;
    const lav = M('#c99a63', { roughness: 0.7 }); const lav2 = M('#b98650', { roughness: 0.7 }); const mork = M('#5b3a1e', { roughness: 0.8 });
    const bank = (y, z0, z1, bred, xc = 0) => { const n = 5; const d = (z1 - z0) / n; for (let i = 0; i < n; i++) X.lada(bred, 7, d - 4, i % 2 ? lav : lav2, xc, y - 3.5, z0 + d * (i + 0.5), gruppen, 2); X.lada(bred, 16, 5, lav2, xc, y - 14, z1 - 4, gruppen); for (let x = xc - bred / 2 + 16; x <= xc + bred / 2 - 10; x += (bred - 30) / 4) X.lada(9, y - 10, 9, mork, x, (y - 10) / 2, z1 - 14, gruppen); };
    const kx = TEL ? 0 : -110; const bw = TEL ? 640 : 960;
    bank(136, -210, -92, bw, kx); bank(66, -90, 8, bw, kx);
    // aggregatet
    if (!TEL) {
      const jarn = M('#2c2d2f', { roughness: 0.55, metalness: 0.35 }); const ax = 490; const az = -110;
      X.lada(130, 120, 100, jarn, ax, 78, az, gruppen, 5); for (let i = 0; i < 6; i++) X.lada(104, 4, 3, M('#111'), ax, 44 + i * 11, az + 51, gruppen);
      let fr = 5; const R = () => { fr = (fr * 16807) % 2147483647; return fr / 2147483647; };
      for (let i = 0; i < 46; i++) { const s = X.nat(new THREE.IcosahedronGeometry(11 + R() * 9, 0), M(['#6d6a66', '#7f7a72', '#565452'][i % 3], { roughness: 1, flatShading: true }), gruppen); s.position.set(ax - 52 + R() * 104, 140 + R() * 22 * (1 - i / 90), az - 38 + R() * 76); s.rotation.set(R() * 6, R() * 6, 0); }
      for (const y of [60, 116, 172]) for (const [w, d, x, z] of [[176, 7, ax, az + 78], [7, 160, ax - 88, az]]) X.lada(w, 11, d, lav, x, y, z, gruppen, 2);
      for (const x of [ax - 88, ax + 84]) X.lada(10, 184, 10, lav2, x, 92, az + 76, gruppen, 2);
      const gl = new THREE.PointLight('#ff7a30', 60000, 420, 2); gl.position.set(ax - 10, 190, az + 40); gruppen.add(gl);
    }
    // stävan och skopan
    { const x = TEL ? 176 : 262; const z = 96; const st = X.nat(new THREE.CylinderGeometry(31, 26, 44, 28), lav, gruppen); st.position.set(x, 22, z); X.ring(x, 34, z, 30.5, 1.6, M('#8b8f90', { metalness: 0.7, roughness: 0.3 }), gruppen, [Math.PI / 2, 0, 0]); X.ring(x, 11, z, 28, 1.6, M('#8b8f90', { metalness: 0.7, roughness: 0.3 }), gruppen, [Math.PI / 2, 0, 0]); X.pinne(V(x - 4, 34, z), V(x + 40, 82, z + 8), 2.6, lav2, gruppen); }
    // hyllan med telefonerna: varje telefon räknar själv
    const hy = TEL ? 610 : 462; const hx = TEL ? 0 : -110; const zv = -200; const HS = TEL ? 1.05 : 1;
    X.lada(330 * HS, 8, 34, mork, hx, hy - 50 * HS, zv + 6, gruppen, 2); X.lada(330 * HS, 13, 4, mork, hx, hy - 40 * HS, zv + 22, gruppen, 1);
    const tid = o.tid || ['4:12', '4:12', '9:58'];
    for (const [i, n] of ['DL', 'DT', 'DJ'].entries()) {
      const g = new THREE.Group(); g.position.set(hx + (i - 1) * 106 * HS, hy, zv + 6); g.rotation.x = -0.09; g.scale.setScalar(HS); gruppen.add(g);
      const h = X.nat(new X.RoundedBoxGeometry(54, 100, 6, 4, 6), M('#121315', { roughness: 0.35 }), g); h.castShadow = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(47, 91), new THREE.MeshBasicMaterial({ map: text(47, 91, (c, w, hh) => { c.fillStyle = '#0c0f0d'; c.fillRect(0, 0, w, hh); c.textAlign = 'center'; c.fillStyle = '#f3efe2'; c.font = '700 24px Caveat'; c.fillText(n, w / 2, 26); c.font = '27px VT323'; c.fillStyle = '#ffe9b0'; c.fillText(tid[i], w / 2, 59); c.fillStyle = 'rgba(255,233,176,.25)'; c.fillRect(8, 72, w - 16, 4); c.fillStyle = '#ffe9b0'; const [a, b] = tid[i].split(':'); c.fillRect(8, 72, (w - 16) * (1 - (a * 60 + +b) / 600), 4); }, 8) })); m.position.z = 3.4; g.add(m);
    }
    // termometern
    if (!TEL) { const t = X.nat(new THREE.CylinderGeometry(30, 30, 5, 40), lav2, gruppen); t.rotation.x = Math.PI / 2; t.position.set(345, 392, -211); X.plan(50, 50, text(50, 50, (g) => { g.fillStyle = '#f4efdd'; g.beginPath(); g.arc(25, 25, 25, 0, 7); g.fill(); g.strokeStyle = '#2a1c10'; g.lineWidth = 1.2; for (let i = 0; i <= 10; i++) { const a = (140 + i * 26) * Math.PI / 180; g.beginPath(); g.moveTo(25 + 18 * Math.cos(a), 25 + 18 * Math.sin(a)); g.lineTo(25 + 22 * Math.cos(a), 25 + 22 * Math.sin(a)); g.stroke(); } g.lineWidth = 2.2; const a = (140 + 8.5 * 26) * Math.PI / 180; g.beginPath(); g.moveTo(25, 25); g.lineTo(25 + 17 * Math.cos(a), 25 + 17 * Math.sin(a)); g.stroke(); g.fillStyle = '#2a1c10'; g.font = '700 9px Georgia'; g.textAlign = 'center'; g.fillText('85°', 25, 42); }), 345, 392, -207, gruppen, { transparent: true }); }
    // handduken runt var och en
    const frotte = new THREE.MeshStandardMaterial({ color: '#f1ede2', roughness: 1, bumpMap: L.knit, bumpScale: 1.4, envMapIntensity: 0.3 });
    for (const o1 of folk) {
      const g = o1.g; const F = o1.F; const T = F.torso;
      g.chest.children.forEach((c, n) => { if (n === 0) c.material = g.hud; else if (c.isMesh) c.visible = false; });
      const rand = text(300, 60, (q, w, h) => { q.fillStyle = '#f3efe4'; q.fillRect(0, 0, w, h); q.fillStyle = o1 === DL ? '#8f2430' : o1 === DT ? '#26324f' : '#1a5cab'; for (const [y, hh] of [[7, 3.4], [12.5, 1.4], [46, 1.4], [50, 3.4]]) q.fillRect(0, y, w, hh); q.fillStyle = 'rgba(60,50,30,.16)'; q.fillRect(w * 0.5 + 22, 0, 1.6, h); });
      const hd = X.nat(new THREE.CylinderGeometry(F.w * 1.05, F.w * 1.04, T * 0.66, 48, 1, true), new THREE.MeshStandardMaterial({ map: rand, roughness: 1, bumpMap: L.knit, bumpScale: 1.2, envMapIntensity: 0.3, side: THREE.DoubleSide }), g.chest); hd.position.y = T * 0.36; hd.scale.z = (F.depth / F.w) * 1.05; hd.rotation.y = Math.PI;
      g.torso.children[0].material = frotte;
      for (const b of o1.ben) { if (b.kort) { b.kort.material = frotte; b.str.visible = false; } else { b.lar.traverse((c) => { if (c.isMesh) c.material = frotte; }); b.vad.traverse((c) => { if (c.isMesh) c.material = g.hud; }); } b.fot.traverse((c) => { if (c.isMesh) c.material = g.hud; }); }
      if (o1 === DT) for (const A of g.arms) { A.sleeve.visible = false; A.cuff.visible = false; if (!A.axel) { A.axel = X.nat(new THREE.SphereGeometry(o1.F.arm * 1.12, 20, 14), g.hud, g.fig); } }
    }
    DT.kla.linne = true;
    const sitt = (o1, x, y, z, vr, d = {}) => {
      const F = o1.F; const p = { hoft: [y + 14, 0], lut: d.lut ?? 0.06, sida: d.sida || 0, huvud: d.huvud || [0.04, 0, 0], fot: [[-F.w * 0.4 - 10, F.legs * 0.6, -0.25, y - 70 + 1], [F.w * 0.4 + 10, F.legs * 0.6, 0.25, y - 70 + 1]], kna: [V(-0.4, 0.8, 1), V(0.4, 0.8, 1)] };
      p.fot.forEach((q) => { q[3] = (d.fotY ?? 66); });
      p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * (F.w * 0.4 + 9), y + 38, 30), y: V(-sp(i) * 0.3, -0.35, 1), z: V(0, 1, 0.3), pole: V(sp(i), 0, -0.4) }));
      if (d.armar) d.armar(p, F, y);
      Object.assign(o1, { x, z, vr, flas: 0 }); o1.P = varld(p, { x, z, vr, y: 0 }, F); o1.bw = 0; o1.blick = null;
    };
    // DL blundar, DT lutar sig bakåt, DJ har just rört sin telefon
    const pl = TEL ? [[-128, 0.2], [0, 0], [128, -0.2]] : [[-400, 0.22], [-110, 0], [170, -0.2]];
    sitt(DL, pl[0][0], 136, -100, pl[0][1], { lut: 0.02, huvud: [-0.1, 0, 0.06] });
    sitt(DT, pl[1][0], TEL ? 66 : 136, TEL ? 0 : -100, pl[1][1], { fotY: TEL ? 4 : 70, lut: 0.03, huvud: [-0.02, 0, 0] });
    sitt(DJ, pl[2][0], 136, -106, pl[2][1], { lut: 0.04, huvud: [-0.12, 0.1, -0.05] });
    G.minen(DL, 'bas'); G.minen(DT, 'skratt'); G.minen(DJ, 'bas');
    // (blundar)
    for (const k of [DL]) if (k.min.bas.blund) k.ans.nu = { bas: k.min.bas.blund, blund: null, skagg: k.min.bas.skagg };
    // ångan
    const dim = X.canvasTex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,248,236,.5)'); r.addColorStop(0.5, 'rgba(255,248,236,.2)'); r.addColorStop(1, 'rgba(255,248,236,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
    for (const [x, y, z, s, a] of TEL ? [[120, 60, 120, 420, 0.5], [-170, 330, 60, 380, 0.3], [170, 520, -20, 360, 0.3], [0, 40, 180, 500, 0.4]] : [[470, 300, -40, 360, 0.75], [380, 430, 0, 420, 0.6], [180, 480, 40, 420, 0.32], [-420, 60, 120, 520, 0.45], [60, 40, 160, 620, 0.4], [-560, 360, 40, 420, 0.32]]) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: dim, transparent: true, opacity: a, depthWrite: false })); q.scale.setScalar(s); q.position.set(x, y, z); gruppen.add(q); }
    X.L1.color.set('#ffca86'); X.L1.intensity = TEL ? 4.6 : 3.7; X.L1.position.set(TEL ? 90 : 120, HO - 30, 330); X.hemi.color.set('#ffd9a6'); X.hemi.groundColor.set('#7a4c26'); X.hemi.intensity = 0.62; X.framf.color.set('#ffdcae'); X.framf.intensity = 0.7; X.kant.color.set('#ffb468'); if (X.L2) X.L2.color.set('#ffcf90');
    scen.background = new THREE.Color('#1a0f07');
    if (TEL) kamera(34, [0, 430, 1240], [0, 352, -60]); else kamera(23, [0, 285, 1480], [0, 262, 0]);
  }

  if (f === 'b') {
    // ---------- Bortförklaringen ----------
    tavla((g, w) => {
      kr(g, 'Laga förfall?', w / 2, 122, 112, 'center'); g.fillRect(90, 166, w - 180, 5);
      const rad = [['Lincoln–West Bromwich 0–0', 'Jag trodde att Lincoln var en bil.', 1], ['Hull–Liverpool 1–1', 'Vem tippar kryss på Liverpool?', 0], ['Stoke–Wrexham 1–2', 'Det blåste säkert i Stoke.', 0]];
      rad.forEach(([m, b, ok], i) => { const y = 262 + i * 226; kr(g, m, 90, y, 62, 'left', 0.62); kr(g, b, 90, y + 88, 82, 'left', ok ? 0.45 : 1); if (ok) { g.lineWidth = 8; g.globalAlpha = 0.95; g.beginPath(); g.moveTo(80, y + 76); g.lineTo(w - 110, y + 44); g.stroke(); g.globalAlpha = 1; } });
    });
    // vid tavlan, och två domare med varsin skylt
    sta(DT, { x: -262, z: -96, vr: 0.42 }, (p, F) => { const a = G.HANG(p, F); a[1] = { hand: 'vila', p: ur(p, F.w + 34, F.torso * 0.62, F.depth + 30), y: V(0.8, 0.3, 0.5), z: V(0, 1, -0.2), pole: V(0.5, -1, 0) }; a[0] = { hand: 'vila', p: ur(p, -F.w - 26, F.torso * 0.5, F.depth + 32), y: V(-0.7, 0.25, 0.7), z: V(0, 1, -0.2), pole: V(-0.5, -1, 0) }; return a; });
    G.minen(DT, 'skratt'); G.blickMot(DT, 420, 250, 520);
    const domare = (o1, S, ord, inv) => {
      const W = 150; const H = 84;
      sta(o1, S, (p, F) => [0, 1].map((n) => ({ hand: 'grepp', p: ur(p, sp(n) * (W / 2 - 4), F.torso * 0.4, F.depth + 26), y: V(0, 1, 0), z: V(0, 0, 1), pole: V(sp(n), -0.6, -0.3) })));
      const m = o1.P.a[0].p.clone().add(o1.P.a[1].p).multiplyScalar(0.5); const s = new THREE.Group(); s.position.copy(m); s.position.y += 8; s.rotation.y = S.vr; gruppen.add(s);
      X.lada(W, H, 4, M(inv ? '#1b1c1e' : '#f3efe2', { roughness: 0.7 }), 0, 0, 0, s, 2);
      const t = X.plan(W - 6, H - 6, text(W - 6, H - 6, (g, w, hh) => { g.fillStyle = inv ? '#1b1c1e' : '#f3efe2'; g.fillRect(0, 0, w, hh); g.fillStyle = inv ? '#f3efe2' : '#1b1c1e'; g.textAlign = 'center'; g.font = '52px "Alfa Slab One"'; g.fillText(ord, w / 2, hh / 2 + 19); }, 5), 0, 0, 2.6, s); t.castShadow = false;
    };
    domare(DL, { x: 276, z: 150, vr: -0.2 }, 'JA', 0); domare(DJ, { x: 494, z: 130, vr: -0.26 }, 'NEJ', 1);
    G.minen(DL, 'skratt'); G.minen(DJ, 'bas'); G.blickMot(DL, -260, 270, 560); G.blickMot(DJ, -160, 280, 560);
    if (G.stangB) G.stangB.visible = true;
    kamera(26, [36, 275, 1500], [36, 232, 0]);
  }

  if (f === 'c') {
    // ---------- Det som tynger ----------
    if (G.stangT) G.stangT.visible = false;
    const jarn = M('#1d1f21', { roughness: 0.5, metalness: 0.35, envMapIntensity: 0.8 });
    const vikt = (S, y0, rader, ljus) => {
      const g = new THREE.Group(); g.position.set(S.x, y0, S.z); g.rotation.y = S.vr; gruppen.add(g);
      const s = new THREE.Shape(); const a = 96; const b = 74; const h = 92; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(b, h); s.lineTo(-b, h); s.closePath();
      const k = X.nat(new THREE.ExtrudeGeometry(s, { depth: 46, bevelEnabled: true, bevelSize: 5, bevelThickness: 5, bevelSegments: 4 }), jarn, g); k.position.set(0, 5, -23);
      const R = X.ring(0, h + 22, 0, 24, 5.5, jarn, g);
      R.scale.set(1.25, 1, 1);
      const t = new THREE.Mesh(new THREE.PlaneGeometry(156, 84), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, map: text(156, 84, (c, w) => { c.fillStyle = KR; c.textAlign = 'center'; const px = rader.length > 1 ? 34 : 42; if (ljus) c.globalAlpha = 0.5; c.font = `700 ${px}px Caveat`; rader.forEach((r, i) => c.fillText(r, w / 2, rader.length > 1 ? 36 + i * 32 : 54)); if (ljus) { c.globalAlpha = 1; c.strokeStyle = KR; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(12, 50); c.lineTo(w - 12, 34); c.stroke(); } }, 6) })); t.position.set(0, 50, 28.6); g.add(t);
      return h + 22 + 24;
    };
    const lyft = (o1, S, y, u) => { const F = o1.F; const p = G.boj(o1, y, 4, u, 15); p.fot = [[-F.w * 0.62, -16, -0.35], [F.w * 0.62, -16, 0.35]]; p.armar = [0, 1].map((i) => ({ p: V(sp(i) * 15, y, 4), y: V(1, 0, 0), pole: V(sp(i), 0, -0.5) })); Object.assign(o1, S); o1.P = varld(p, { ...S, y: S.y || 0 }, F); o1.bw = 0; };
    // DL har gjort sitt, DT tar i, DJ skjuter upp det
    const S1 = { x: -350, z: 120, vr: 0.14 }; const S2 = { x: 246, z: 200, vr: -0.08 }; const S3 = { x: 506, z: 130, vr: -0.2 };
    const fram = (S, d) => ({ ...S, x: S.x + Math.sin(S.vr) * d, z: S.z + Math.cos(S.vr) * d });
    const y7 = 0;
    vikt(fram(S1, 92), y7, ['Byta däck'], 1); sta(DL, S1, G.HOFT); G.minen(DL, 'skratt'); G.blickMot(DL, 60, 260, 900);
    vikt(fram(S2, 34), 0, ['Ringa', 'tandläkaren']); { const F = DT.F; const y = 138; const p = G.boj(DT, y, 34, 0.1, 15); p.fot = [[-F.w * 0.72, -10, -0.4], [F.w * 0.72, -10, 0.4]]; p.armar = [0, 1].map((n) => ({ p: V(sp(n) * 16, y, 34), y: V(1, 0, 0), pole: V(sp(n), 0.1, -0.4) })); Object.assign(DT, S2); DT.P = varld(p, { ...S2, y: 0 }, F); DT.bw = 0; }
    G.minen(DT, 'kamp'); DT.P.hu.copy(E(-0.25, 0, 0));
    vikt(fram(S3, 84), 0, ['Skriva', 'testamente']); sta(DJ, S3, G.HOFT); G.minen(DJ, 'bas'); G.blickMot(DJ, 470, 60, 420);
    kamera(26, [50, 270, 1500], [50, 226, 0]);
  }

  if (f === 'd') {
    // ---------- Resekassan ----------
    tavla((g, w) => {
      kr(g, 'Ett fel = tjugo kronor', w / 2, 122, 104, 'center'); g.fillRect(90, 166, w - 180, 5);
      [['DL', '740'], ['DT', '720'], ['DJ', '600']].forEach(([n, s], i) => { const y = 316 + i * 142; kr(g, n, 90, y, 118); kr(g, s, w - 84, y, 128, 'right'); });
      g.fillRect(90, 664, w - 180, 5); kr(g, 'Kassan', 90, 802, 118); kr(g, '2 060', w - 84, 806, 146, 'right');
    });
    // affischen: dit vi ska
    X.plan(176, 244, text(176, 244, (g, w, h) => {
      g.fillStyle = '#e9e0c6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3282c'; g.fillRect(0, 0, w, 54); g.fillStyle = '#f4efdd'; g.textAlign = 'center'; g.font = '35px "Alfa Slab One"'; g.fillText('LONDON', w / 2, 40);
      g.save(); g.translate(26, 84); g.fillStyle = '#b3282c'; g.beginPath(); g.roundRect(0, 0, 124, 92, 9); g.fill(); g.fillStyle = '#23282c'; for (const y of [12, 50]) for (let i = 0; i < 4; i++) g.fillRect(9 + i * 28, y, 22, 20); g.fillStyle = '#f4efdd'; g.fillRect(0, 38, 124, 5); g.fillStyle = '#1a1a1a'; for (const x of [28, 96]) { g.beginPath(); g.arc(x, 93, 13, 0, 7); g.fill(); g.fillStyle = '#cfcabb'; g.beginPath(); g.arc(x, 93, 5, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; } g.restore();
      g.fillStyle = '#1b1c1e'; g.font = '23px "Alfa Slab One"'; g.fillText('10 000 kr', w / 2, 222);
    }, 5), -448, 262, X.BAK + 9, gruppen);
    // burken med pengarna, på pallen
    const bx = 0; const bz = 230; X.lada(150, 12, 110, M('#a87c4a'), bx, 56, bz, gruppen, 3); for (const s of [-1, 1]) for (const q of [-1, 1]) X.lada(10, 50, 10, M('#7a5530'), bx + s * 62, 25, bz + q * 42, gruppen);
    let fr = 9; const R = () => { fr = (fr * 16807) % 2147483647; return fr / 2147483647; };
    const r0 = 52; const h0 = 128; const y0 = 63;
    for (let i = 0; i < 150; i++) { const a = R() * 6.28; const q = Math.sqrt(R()) * (r0 - 12); const y = y0 + 5 + R() * 44; const c = X.nat(new THREE.CylinderGeometry(8.5, 8.5, 2.2, 20), M(i % 3 ? '#d8b45a' : '#c9ccd0', { metalness: 0.7, roughness: 0.32, envMapIntensity: 1 }), gruppen); c.position.set(bx + Math.cos(a) * q, y, bz + Math.sin(a) * q); c.rotation.set(R() * 6, R() * 6, R() * 6); c.castShadow = false; }
    for (let i = 0; i < 22; i++) { const a = R() * 6.28; const q = Math.sqrt(R()) * (r0 - 22); const s = X.lada(40, 20, 0.8, M(['#8f6a9c', '#7a8f6a', '#b98a5a'][i % 3], { roughness: 0.9 }), bx + Math.cos(a) * q, y0 + 48 + R() * 34, bz + Math.sin(a) * q, gruppen); s.rotation.set(R() * 3, R() * 6, R() * 2 - 1); s.castShadow = false; }
    const glas = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, h0, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#dff0ea', transparent: true, opacity: 0.3, roughness: 0.05, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false })); glas.position.set(bx, y0 + h0 / 2, bz); gruppen.add(glas);
    X.ring(bx, y0 + h0, bz, r0, 3.2, new THREE.MeshStandardMaterial({ color: '#e9f4ef', transparent: true, opacity: 0.6, roughness: 0.1 }), gruppen, [Math.PI / 2, 0, 0]);
    const et = new THREE.Mesh(new THREE.CylinderGeometry(r0 + 0.8, r0 + 0.8, 44, 40, 1, true, -0.72, 1.44), new THREE.MeshStandardMaterial({ roughness: 0.9, map: text(75, 44, (g, w, h) => { g.fillStyle = '#efe9d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d2a4a'; g.textAlign = 'center'; g.font = '700 27px Caveat'; g.fillText('Resan', w / 2, 31); }, 8) })); et.position.set(bx, y0 + 74, bz); gruppen.add(et);
    // DT lägger i, de andra ser på
    const S = { x: -204, z: 186, vr: 1.0 };
    sta(DT, S, (p, F) => { const a = G.HOFT(p, F); a[0] = { p: ur(p, 2, F.torso * 0.76, F.depth + 66), y: V(1, 0.1, 0.2), z: V(0, -0.4, 1), pole: V(-0.8, -1, 0) }; return a; });
    { const h = DT.P.a[0].p; const s = X.lada(46, 24, 0.9, M('#8f6a9c', { roughness: 0.9 }), h.x + 12, h.y - 6, h.z + 6, gruppen); s.rotation.set(0.2, 0.3, -0.9); }
    sta(DL, { x: 196, z: 150, vr: -0.6 }, G.APPLAD, 0.5); sta(DJ, { x: 404, z: 90, vr: -0.62 }, G.HOFT);
    G.minen(DT, 'bas'); G.minen(DL, 'skratt'); G.minen(DJ, 'skratt'); G.blickMot(DT, 0, 180, 230); G.blickMot(DL, -40, 190, 230); G.blickMot(DJ, 0, 180, 260);
    kamera(24, [-30, 280, 1500], [-30, 244, 0]);
  }
  G.bild(); await new Promise((r) => requestAnimationFrame(r)); G.bild();
  return f;
}
