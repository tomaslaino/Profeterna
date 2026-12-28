// Gymmet AK Tretton, lokalen (rum-gym.js har gänget och det de gör): källaren bakom porten bredvid affären, som en
// tyngdlyftningsklubb på nittiotalet. Oljefärg i grönt och smutsgult med en svart rand, fukt, rör i taket, lysrör,
// ett fönster i trottoarens höjd, en bänk i rött galon lagad med silvertejp, plattformen, mattan, krittavlan med
// skulden, klockan med röda siffror och bandspelaren.
//
// Ingenting här laddar three.js: allt kommer från gängets byggare (verkstad i rum-3d.js), som också har duken.
//
//   lokal(v, { TEL, MATT }) → { scen, stang, tavla, klocka, bandspelare, hantel, tick, … }
//     TEL: telefonen på höjden (smalare och högre rum, hantlar i stället för plattformen)
//     MATT: var allt står (MATTEN i rum-gym.js)
//     skal: en annan lokal runt samma redskap (rum-gym-lokaler.js), i stället för källaren
//     tavla.rita(data, streck)   krittavlan: { DL: { kvar, gjort } … }; streck { vem, p }: strecket som dras just nu
//     klocka.satt(text, svag)    siffrorna
//     bandspelare.pa(true)       lampan
//     tick(t)                    droppen, benen i fönstret och det trötta lysröret

export function lokal(v, { TEL, MATT, skal = null }) {
  const { THREE, RoundedBoxGeometry, mergeGeometries, LATT, canvasTex, knit } = v;
  const DEG = Math.PI / 180;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UPP = V(0, 1, 0);
  const { TAK, BAK, SB } = MATT;
  const scen = new THREE.Scene();
  scen.background = new THREE.Color('#0b0c0a');
  scen.environment = v.miljo();
  // Det som står still slås ihop efter byggandet (slaIhop), det andra ligger i ror.
  const fast = new THREE.Group();
  const ror = new THREE.Group();
  scen.add(fast, ror);

  let fro = 11;
  const R = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
  const materialen = new Map();
  const M = (c, o = {}) => {
    const k = c + JSON.stringify(o);
    if (!materialen.has(k)) materialen.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, envMapIntensity: 0.35, ...o }));
    return materialen.get(k);
  };
  const nat = (g, m, p = fast) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };
  const lada = (w, h, d, m, x, y, z, p = fast, rund = 0) => { const b = nat(rund ? new RoundedBoxGeometry(w, h, d, 3, rund) : new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
  function pinne(a, b, rad, m, p = fast, n = 14) {
    const c = nat(new THREE.CylinderGeometry(rad, rad, a.distanceTo(b), n), m, p);
    c.position.copy(a).add(b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(UPP, b.clone().sub(a).normalize());
    return c;
  }
  function ring(x, y, z, rad, tjock, m, p = fast, vrid = null) {
    const c = nat(new THREE.TorusGeometry(rad, tjock, 8, 36), m, p);
    c.position.set(x, y, z);
    if (vrid) c.rotation.set(...vrid);
    return c;
  }
  const plan = (w, h, map, x, y, z, p = fast, o = {}) => {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.9, envMapIntensity: 0.2, ...o }));
    q.position.set(x, y, z);
    q.receiveShadow = true;
    p.add(q);
    return q;
  };
  const flackar = (g, w, h, n, f, a0, a1, r0, r1) => {
    for (let i = 0; i < n; i++) {
      const x = R() * w; const y = R() * h; const rr = r0 + R() * (r1 - r0);
      const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, f(a0 + R() * (a1 - a0))); gr.addColorStop(1, f(0));
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  };

  // ---------- väggarna, golvet och taket ----------

  const enkel = v.enkel();
  const fo = MATT.fonster;
  const rorljus = [];
  let L2 = null;
  let benen = null;
  if (!skal) {
    // Väggen: grönt nertill, smutsgult upptill och en svart rand emellan. s: bildpunkter per cm.
    const RAND = 178;
    function vagg(bredd, s, text) {
      const k = s / 1.6;
      return canvasTex(Math.round(bredd * s), Math.round(TAK * s), (g, W, H) => {
        const yR = H - RAND * s;
        g.fillStyle = '#b9ad84'; g.fillRect(0, 0, W, yR);
        g.fillStyle = '#4d6350'; g.fillRect(0, yR, W, H - yR);
        g.fillStyle = 'rgba(90,82,40,.16)'; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 5200 * k; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,250,220,.035)' : 'rgba(30,26,10,.045)'; g.fillRect(R() * W, R() * H, 2 + R() * 14 * k, 1 + R() * 3 * k); }
        flackar(g, W, yR, 26, (a) => `rgba(92,74,34,${a})`, 0.06, 0.2, 60 * k, 260 * k);
        flackar(g, W, H, 12, (a) => `rgba(20,24,14,${a})`, 0.08, 0.22, 90 * k, 280 * k);
        if (text) text(g, s, W, H);
        g.fillStyle = '#1c1f1a'; g.fillRect(0, yR - 5 * k, W, 9 * k);
        // fukten: ränder ner från taket
        for (let i = 0; i < 15; i++) {
          const x = R() * W; const l = (90 + R() * 420) * k; const b = (14 + R() * 50) * k;
          const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(60,46,16,.5)'); gr.addColorStop(1, 'rgba(60,46,16,0)');
          g.fillStyle = gr; g.fillRect(x, 0, b, l);
        }
        // färgen har släppt: betong med en ljus kant
        for (let i = 0; i < 16; i++) {
          const x = R() * W; const y = R() < 0.7 ? H - 20 * k - R() * 120 * s : R() * H; const rr = (10 + R() * 34) * k;
          g.beginPath();
          for (let j = 0; j <= 9; j++) { const a = (j / 9) * 2 * Math.PI; const q = rr * (0.55 + 0.5 * R()); g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); }
          g.closePath(); g.fillStyle = '#8d897c'; g.fill(); g.strokeStyle = 'rgba(232,226,200,.55)'; g.lineWidth = 2.5 * k; g.stroke();
        }
        const gr = g.createLinearGradient(0, H - 60 * k, 0, H); gr.addColorStop(0, 'rgba(10,12,8,0)'); gr.addColorStop(1, 'rgba(10,12,8,.6)');
        g.fillStyle = gr; g.fillRect(0, H - 60 * k, W, 60 * k);
      });
    }
    // klubbens namn på väggen, målat med schablon och slitet (på datorn; i telefonen hänger tavlan där)
    const N = MATT.namn;
    plan(2 * SB, TAK, vagg(2 * SB, LATT ? 1.15 : 1.6, N && ((g, s) => {
      const x = (N.x + SB) * s; const y = (TAK - N.y) * s;
      g.save(); g.textAlign = 'center'; g.fillStyle = 'rgba(38,52,40,.86)'; g.font = `${N.fs * s}px "Alfa Slab One"`; g.letterSpacing = `${6 * s}px`;
      g.fillText('AK TRETTON', x, y);
      for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(185,173,132,.5)'; g.fillRect(x - 290 * s + R() * 580 * s, y - 80 * s + R() * 90 * s, 2 + R() * 10, 1 + R() * 3); }
      g.restore();
    })), 0, TAK / 2, BAK, fast, { roughness: 0.55 });
    const sida = vagg(1500, 0.6);
    for (const s of [-1, 1]) plan(1500, TAK, sida, s * SB, TAK / 2, BAK + 750, fast, { roughness: 0.55 }).rotation.y = -s * Math.PI / 2;
    plan(2 * SB, 1500, canvasTex(LATT ? 768 : 1536, LATT ? 768 : 1536, (g, W, H) => {
      const k = W / 1536;
      g.fillStyle = '#6d6a5e'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 9000 * k; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,250,230,.05)' : 'rgba(20,18,10,.07)'; g.fillRect(R() * W, R() * H, 1 + R() * 5 * k, 1 + R() * 4 * k); }
      flackar(g, W, H, 40, (a) => `rgba(24,22,14,${a})`, 0.08, 0.26, 40 * k, 240 * k);
      g.strokeStyle = 'rgba(20,18,12,.5)'; g.lineWidth = 2 * k;
      for (let i = 0; i < 6; i++) { let x = R() * W; let y = R() * H; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { x += (R() - 0.5) * 90 * k; y += R() * 40 * k; g.lineTo(x, y); } g.stroke(); }
    }), 0, 0, BAK + 750, fast, { roughness: 0.6 }).rotation.x = -Math.PI / 2;
    plan(2 * SB, 1500, canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#8f8a74'; g.fillRect(0, 0, W, H); flackar(g, W, H, 18, (a) => `rgba(50,40,18,${a})`, 0.1, 0.35, 15, 65); }), 0, TAK, BAK + 750, fast, { emissive: '#4a4634' }).rotation.x = Math.PI / 2;

    // rören i taket (ett lindat), och stupröret
    const rorM = M('#8a8672', { roughness: 0.5, metalness: 0.2 }); const rost = M('#6b4a30', { roughness: 0.9 }); const lind = M('#c9c2a6', { roughness: 1 });
    for (const [y, z, rad, m] of [[TAK - 34, BAK + 46, 15, lind], [TAK - 24, BAK + 92, 8, rorM], [TAK - 22, BAK + 116, 6, rost]]) {
      pinne(V(-SB, y, z), V(SB, y, z), rad, m);
      for (let x = -SB + 90; x < SB; x += 230) pinne(V(x, y, z), V(x + 13, y, z), rad + 3, m === lind ? rorM : m);
    }
    const stup = TEL ? -SB + 40 : SB - 50;
    pinne(V(stup, 0, BAK + 30), V(stup, TAK, BAK + 30), 13, rorM);
    pinne(V(stup, 240, BAK + 30), V(stup, 256, BAK + 30), 17, rorM);

    // ---------- ljuset ----------

    const LX = TEL ? [0] : [-250, 270];
    for (const [i, x] of LX.entries()) {
      lada(230, 10, 34, M('#d5d2c0'), x, TAK - 54, 40);
      for (const z of [-9, 9]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 214, 12), new THREE.MeshBasicMaterial({ color: i && z > 0 ? '#c9b48a' : '#f4ffe9' }));
        t.rotation.z = Math.PI / 2; t.position.set(x, TAK - 63, 40 + z); ror.add(t);
        if (z > 0 && i === LX.length - 1) rorljus.push(t);
      }
      for (const q of [-80, 80]) pinne(V(x + q, TAK - 50, 40), V(x + q, TAK, 40), 1.4, M('#333333'));
    }
    // En lampa kastar skuggor (var bild räknas gängets skuggor om en gång, inte två), den andra lyser bara.
    const L1 = new THREE.SpotLight('#e9efc6', TEL ? 6.0 : 4.6, 0, 72 * DEG, 0.8, 0);
    L1.position.set(TEL ? 0 : 60, TAK - 66, 230);
    L1.target.position.set(TEL ? 0 : 60, 0, -40);
    L1.castShadow = !enkel;
    L1.shadow.mapSize.set(LATT ? 1024 : 2048, LATT ? 1024 : 2048);
    L1.shadow.bias = -0.0006; L1.shadow.normalBias = 0.6; L1.shadow.radius = 6; L1.shadow.camera.near = 40; L1.shadow.camera.far = 1500;
    scen.add(L1, L1.target);
    L2 = TEL ? null : new THREE.DirectionalLight('#eef6da', 0.75);
    if (L2) { L2.position.set(420, 520, 260); L2.target.position.set(200, 0, -40); scen.add(L2, L2.target); }
    const hemi = new THREE.HemisphereLight('#dcdcae', '#6f6850', enkel ? 2.2 : 0.62);
    const framf = new THREE.DirectionalLight('#ffe9c2', 0.8); framf.position.set(-160, 240, 900);
    const kant = new THREE.DirectionalLight('#b7d6ff', 0.8); kant.position.set(500, 480, -300);
    scen.add(hemi, framf, kant);

    // ---------- fönstret i trottoarens höjd ----------

    const FW = 190; const FH = 74;
    {
      const g = new THREE.Group(); g.position.set(fo.x, fo.y, BAK); g.scale.setScalar(fo.s); fast.add(g);
      const ute = plan(FW, FH, canvasTex(380, 148, (c, W, H) => {
        const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a2436'); gr.addColorStop(1, '#4d4636'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        const l = c.createRadialGradient(280, 20, 0, 280, 20, 165); l.addColorStop(0, 'rgba(255,196,110,.95)'); l.addColorStop(1, 'rgba(255,196,110,0)'); c.fillStyle = l; c.fillRect(0, 0, W, H);
        c.fillStyle = '#c9cdd2'; c.fillRect(0, H - 17, W, 17);
      }), 0, 0, 2, g, { emissive: '#ffffff', emissiveIntensity: 0.55 });
      ute.material.emissiveMap = ute.material.map;
      // benen som går förbi: samma bild som skjuts åt sidan i rutan
      const bt = canvasTex(380, 148, (c, W, H) => {
        c.fillStyle = '#0a0b0e';
        for (const [bx, k] of [[150, 1], [206, -1]]) {
          c.save(); c.translate(bx, 0); c.transform(1, 0, k * 0.2, 1, 0, 0); c.fillRect(-9, 0, 19, H - 24); c.restore();
          c.beginPath(); c.ellipse(bx + k * 26 + 7, H - 20, 20, 7, 0, 0, 7); c.fill();
        }
      });
      benen = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.MeshBasicMaterial({ map: bt, transparent: true }));
      benen.position.set(fo.x, fo.y, BAK + 3 * fo.s); benen.scale.setScalar(fo.s); benen.visible = false; ror.add(benen);
      const ram = M('#3b3a32');
      for (const s of [-1, 1]) { lada(FW + 22, 11, 16, ram, 0, s * (FH / 2 + 4), 6, g); lada(11, FH + 18, 16, ram, s * (FW / 2 + 4), 0, 6, g); }
      for (let i = 1; i < 7; i++) pinne(V(-FW / 2 + (i * FW) / 7, -FH / 2, 9), V(-FW / 2 + (i * FW) / 7, FH / 2, 9), 2.4, ram, g, 8);
    }
  }

  // ---------- redskapen ----------

  const stal = M('#50565a', { metalness: 0.7, roughness: 0.42, envMapIntensity: 0.9 });
  const krom = M('#c9ccca', { metalness: 1, roughness: 0.24, envMapIntensity: 1.1 });
  const gummi = M('#17181a', { roughness: 0.95 });
  const tejp = M('#a9adae', { roughness: 0.35, metalness: 0.4 });
  // skivorna: kilo → färg, radie och tjocklek
  const SK = { 25: ['#a3302a', 44, 10], 20: ['#274f8e', 44, 8.5], 15: ['#c39a2c', 40, 8], 10: ['#3f6b46', 34, 7], 5: ['#d8d4c4', 25, 5.5] };
  const skivor = {};
  function skiva(kg) {
    if (!skivor[kg]) {
      const [c, rad, t] = SK[kg];
      const yta = new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.35, map: canvasTex(256, 256, (g, W) => {
        g.fillStyle = c; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.stroke();
        g.fillStyle = kg === 5 ? '#222' : '#f1ead6'; g.textAlign = 'center'; g.font = '46px "Alfa Slab One"'; g.fillText(kg, 128, 70);
        g.save(); g.translate(256, 256); g.rotate(Math.PI); g.fillText(kg, 128, 70); g.restore();
        flackar(g, W, W, 14, (a) => `rgba(20,14,6,${a})`, 0.1, 0.35, 10, 60);
      }) });
      const kantM = M(c, { roughness: 0.6 });
      skivor[kg] = { g: new THREE.CylinderGeometry(rad, rad, t, 48), m: [kantM, yta, yta], t, rad };
    }
    const s = skivor[kg];
    const x = new THREE.Mesh(s.g, s.m); x.castShadow = x.receiveShadow = true; x.userData = { t: s.t, rad: s.rad };
    return x;
  }
  // Stången längs x med skivorna inifrån och ut, lika på båda sidorna. L: halva längden, halv: där hylsan börjar.
  function stang(last, L = 176, halv = 100) {
    const g = new THREE.Group(); ror.add(g);
    pinne(V(-halv, 0, 0), V(halv, 0, 0), 2.7, krom, g);
    for (const s of [-1, 1]) {
      pinne(V(s * halv, 0, 0), V(s * L, 0, 0), 4.6, krom, g);
      pinne(V(s * (halv - 1), 0, 0), V(s * (halv + 4), 0, 0), 7.5, krom, g);
      let x = halv + 5;
      for (const kg of last) { const p = skiva(kg); p.rotation.set(0.4 + 2 * R(), 0, Math.PI / 2); p.position.x = s * (x + p.userData.t / 2); x += p.userData.t + 0.8; g.add(p); }
      pinne(V(s * x, 0, 0), V(s * (x + 6), 0, 0), 8, stal, g);
    }
    return g;
  }
  function hantel(p = null) {
    const g = new THREE.Group(); if (p) p.add(g);
    pinne(V(0, -15, 0), V(0, 15, 0), 3, krom, g, 10);
    for (const s of [-1, 1]) { pinne(V(0, s * 13, 0), V(0, s * 21, 0), 14, gummi, g, 6); pinne(V(0, s * 21, 0), V(0, s * 27, 0), 11, gummi, g, 6); }
    return g;
  }
  // skivor lutade mot väggen
  function lutad(x, kg, z = BAK + 24, a = 0.28) { const p = skiva(kg); const rad = p.userData.rad; p.rotation.set(Math.PI / 2 - a, 0, 0); p.position.set(x, rad * Math.cos(a) + 1, z); fast.add(p); }

  // Bänken i rött galon, lagad med silvertejp, i bänkens egna axlar: fötterna åt +z, huvudet åt −z (B i rum-gym.js).
  // Stolparna med krokar för stången, och pallen där passaren står.
  {
    const b = MATT.bank;
    const g = new THREE.Group(); g.position.set(b.x, 0, b.z); g.rotation.y = b.vr; fast.add(g);
    const gal = M('#7e2a26', { roughness: 0.38, envMapIntensity: 0.6 });
    lada(54, 14, b.fram - b.bak, gal, 0, b.y - 7, (b.fram + b.bak) / 2, g, 6);
    lada(54.8, 14.8, 30, tejp, 0, b.y - 7, b.fram - 34, g, 6);
    for (const z of [b.fram - 22, b.bak + 26]) { lada(8, b.y - 14, 8, stal, 0, (b.y - 14) / 2, z, g); lada(62, 6, 8, stal, 0, 3, z, g); }
    lada(8, 6, b.fram - b.bak - 48, stal, 0, 3, (b.fram + b.bak) / 2, g);
    for (const s of [-1, 1]) {
      const x = s * b.stolpe;
      lada(8, b.krok.y + 12, 8, stal, x, (b.krok.y + 12) / 2, b.krok.z - 9, g);
      lada(9, 6, 74, stal, x, 3, b.krok.z, g);
      lada(8, 4, 17, stal, x, b.krok.y - 5, b.krok.z + 1, g);
      lada(8, 12, 3, stal, x, b.krok.y + 1, b.krok.z + 8, g);
    }
    lada(2 * b.stolpe, 6, 7, stal, 0, 20, b.krok.z - 9, g);
    // passarens pall
    lada(120, 4, 52, M('#8a6a3c', { roughness: 0.7 }), 0, b.pall - 2, b.pass, g);
    for (const s of [-1, 1]) lada(6, b.pall - 4, 48, stal, s * 52, (b.pall - 4) / 2, b.pass, g);
  }
  // plattformen: plywood på gummi
  if (MATT.platt) {
    const q = MATT.platt;
    lada(q.w, q.h, q.d, M('#6d4f2c'), q.x, q.h / 2, q.z);
    plan(q.w, q.d, canvasTex(LATT ? 512 : 1024, LATT ? 256 : 512, (g, W, H) => {
      const k = W / 1024;
      g.fillStyle = '#a67a45'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '70,42,14' : '214,170,110'},${0.06 + R() * 0.12})`; g.lineWidth = (1 + R() * 3) * k; const y = R() * H; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 14 * (R() - 0.5), W * 0.7, y + 14 * (R() - 0.5), W, y + 8 * (R() - 0.5)); g.stroke(); }
      flackar(g, W, H, 30, (a) => `rgba(245,240,225,${a})`, 0.05, 0.22, 20 * k, 110 * k); flackar(g, W, H, 24, (a) => `rgba(20,12,4,${a})`, 0.1, 0.35, 12 * k, 80 * k);
      g.fillStyle = 'rgba(20,12,4,.6)'; g.fillRect(W / 2 - 1, 0, 3 * k, H);
    }), q.x, q.h + 0.3, q.z, fast, { roughness: 0.65 }).rotation.x = -Math.PI / 2;
  }
  // mattan för armhävningarna
  lada(MATT.matta.w, 4, MATT.matta.d, gummi, MATT.matta.x, 2, MATT.matta.z - MATT.matta.d * 0.28);

  // Längs väggarna. På datorn ribbstolen från skolans gymnastiksal, hantelstället, boxningssäcken, handduken och
  // burken; i telefonen skivor mot väggen.
  function burk(x, z) {
    const t = canvasTex(1024, 256, (g, W, H) => { g.fillStyle = '#d8b32e'; g.fillRect(0, 0, W, H); g.fillStyle = '#15161a'; g.fillRect(0, 0, W, 34); g.fillRect(0, H - 26, W, 26); g.fillStyle = '#a3271f'; g.font = '104px Anton'; g.textAlign = 'center'; for (const q of [256, 768]) g.fillText('GAINER', q, 160); g.font = '30px Skrivmaskin'; g.fillStyle = '#15161a'; for (const q of [256, 768]) g.fillText('5 KG BANAN', q, 206); });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(25, 25, 62, 36), [new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, envMapIntensity: 0.35 }), M('#15161a'), M('#15161a')]);
    b.position.set(x, 31, z); b.rotation.y = 0.5; b.castShadow = b.receiveShadow = true; fast.add(b);
  }
  if (!TEL) {
    const hx = MATT.hylla;
    for (const s of [-78, 78]) lada(8, 120, 34, stal, hx + s, 60, BAK + 34);
    for (const [i, y] of [36, 88].entries()) {
      lada(164, 5, 34, stal, hx, y, BAK + 34);
      for (let j = 0; j < 5; j++) { const h = hantel(fast); h.rotation.x = Math.PI / 2; h.position.set(hx - 62 + j * 31, y + 15, BAK + 40); h.scale.setScalar(i ? 0.82 : 0.95); }
    }
  }
  if (!TEL && !skal) {
    const tr = M('#a8783f', { roughness: 0.5 }); const rx = MATT.ribbstol;
    for (const q of [-62, 0, 62]) lada(9, 390, 16, tr, rx + q, 195, BAK + 16);
    for (let i = 0; i < 13; i++) pinne(V(rx - 62, 34 + i * 29, BAK + 26), V(rx + 62, 34 + i * 29, BAK + 26), 5, tr);
    // handduken på ribbstolen
    const ht = canvasTex(128, 192, (g, W, H) => { g.fillStyle = '#c9c0a4'; g.fillRect(0, 0, W, H); for (const yy of [25, 37, 150, 162]) { g.fillStyle = '#7c2f2a'; g.fillRect(0, yy, W, 6); } flackar(g, W, H, 14, (a) => `rgba(110,90,40,${a})`, 0.08, 0.3, 10, 40); });
    const hg = new THREE.PlaneGeometry(58, 96, 14, 14); const q = hg.attributes.position;
    for (let i = 0; i < q.count; i++) q.setZ(i, 3.5 * Math.sin(q.getX(i) * 0.22 + q.getY(i) * 0.02) * (0.4 + (48 - q.getY(i)) / 96));
    hg.computeVertexNormals();
    nat(hg, new THREE.MeshStandardMaterial({ map: ht, side: THREE.DoubleSide, roughness: 1 })).position.set(rx + 22, 300, BAK + 36);
    burk(rx + 130, BAK + 60);
  }
  for (const [x, kg] of MATT.lutade) lutad(x, kg);
  let sack = null;
  if (MATT.sack) {
    const s = MATT.sack;
    sack = new THREE.Group(); sack.position.set(s.x, TAK, s.z); ror.add(sack);
    const y0 = s.y0 - TAK; const y1 = s.y1 - TAK;
    pinne(V(0, y0, 0), V(0, y1, 0), 40, M('#5a2f1e', { roughness: 0.42, envMapIntensity: 0.6 }), sack, 36);
    pinne(V(0, y0 + 60, 0), V(0, y0 + 86, 0), 40.8, tejp, sack, 36);
    for (const q of [-1, 1]) pinne(V(q * 30, y1, 0), V(0, y1 + 60, 0), 1.6, krom, sack, 8);
    pinne(V(0, y1 + 60, 0), V(0, 0, 0), 2.2, krom, sack, 8);
  }

  // hinken under röret som droppar, och pölen
  const hi = MATT.hink;
  if (hi) {
    const zi = M('#8f9698', { metalness: 0.75, roughness: 0.4, side: THREE.DoubleSide });
    nat(new THREE.CylinderGeometry(30, 22, 52, 28, 1, true), zi).position.set(hi.x, 26, hi.z);
    const va = nat(new THREE.CircleGeometry(28, 28), M('#2b3a3a', { roughness: 0.05 })); va.rotation.x = -Math.PI / 2; va.position.set(hi.x, 38, hi.z);
    ring(hi.x, 52, hi.z, 30, 1.6, zi, fast, [Math.PI / 2, 0, 0]);
    const pol = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshStandardMaterial({ color: '#2f3128', roughness: 0.04, transparent: true, opacity: 0.55, envMapIntensity: 1.2 }));
    pol.rotation.x = -Math.PI / 2; pol.scale.set(62, 26, 1); pol.position.set(hi.x + 14, 0.8, hi.z + 34); ror.add(pol);
  }
  const droppe = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), new THREE.MeshStandardMaterial({ color: '#dfeef2', roughness: 0.05, envMapIntensity: 1.5 }));
  if (hi) { droppe.position.set(hi.x, 100, hi.z); ror.add(droppe); }

  // ---------- det som hänger på väggen ----------

  const papper = (g, W, H, bas = '#ece3c8') => {
    g.fillStyle = bas; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,90,40,.05)' : 'rgba(255,255,255,.1)'; g.fillRect(R() * W, R() * H, 1 + R() * 8, 1); }
    flackar(g, W, H, 7, (a) => `rgba(120,84,30,${a})`, 0.05, 0.16, W * 0.1, W * 0.45);
  };
  if (!TEL && !skal) {
    // affischen från SM
    const a = plan(112, 160, canvasTex(420, 600, (g, W, H) => {
      g.scale(0.75, 0.75); W = 560; H = 800;
      papper(g, W, H, '#d9c78f'); g.fillStyle = '#9c2f22'; g.fillRect(0, 0, W, 190); g.fillStyle = '#f0e6c4'; g.textAlign = 'center'; g.font = '118px Anton'; g.fillText('SM 1994', W / 2, 140);
      g.save(); g.translate(W / 2, 470); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#1d1a14';
      const linje = (b, ...p) => { g.lineWidth = b; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
      for (const s of [-1, 1]) { linje(34, [s * 60, 190], [s * 70, 110], [s * 20, 50]); linje(26, [s * 34, -56], [s * 84, -110], [s * 86, -180]); g.fillRect(s * 200 - 14, -262, 28, 152); g.fillRect(s * 236 - 10, -240, 20, 108); }
      linje(62, [0, 40], [0, -40]); linje(12, [-230, -186], [230, -186]); g.beginPath(); g.arc(0, -108, 32, 0, 7); g.fill(); g.restore();
      g.fillStyle = '#1d1a14'; g.font = '56px Anton'; g.fillText('TYNGDLYFTNING', W / 2, 728); g.font = '30px Skrivmaskin'; g.fillText('SPORTHALLEN, 12–13 MARS', W / 2, 772);
    }), MATT.affisch.x, MATT.affisch.y, BAK + 2); a.rotation.z = 0.02;
    const l = plan(58, 43, canvasTex(320, 240, (g, W, H) => { papper(g, W, H, '#f4efdd'); g.fillStyle = '#23201a'; g.textAlign = 'center'; g.font = '700 58px Caveat'; g.fillText('Torka av', W / 2, 108); g.fillText('bänken!', W / 2, 170); }), MATT.lapp.x, MATT.lapp.y, BAK + 2); l.rotation.z = -0.05;
  }

  // Krittavlan med skulden. Varje fel är ett streck, och ett streck är tio armhävningar; det man har gjort bleknar
  // och stryks. Varje krits lilla darr kommer ur sitt eget frö, så att inget flyttar sig när tavlan ritas om.
  const T = MATT.tavla;
  const tw = 1100; const th = 900;
  const tk = LATT ? 0.62 : 0.8;
  const tc = document.createElement('canvas'); tc.width = Math.round(tw * tk); tc.height = Math.round(th * tk);
  const tT = new THREE.CanvasTexture(tc); tT.colorSpace = THREE.SRGBColorSpace; tT.anisotropy = 4;
  const bott = document.createElement('canvas'); bott.width = tc.width; bott.height = tc.height;
  {
    const g = bott.getContext('2d'); g.scale(tk, tk);
    g.fillStyle = '#22302a'; g.fillRect(0, 0, tw, th);
    for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(235,240,230,.035)'; g.lineWidth = 20 + R() * 40; const y = R() * th; g.beginPath(); g.moveTo(R() * tw * 0.5, y); g.quadraticCurveTo(tw / 2, y + 60 * (R() - 0.5), tw * (0.5 + 0.5 * R()), y); g.stroke(); }
  }
  const slit = Array.from({ length: 2600 }, () => [R() * tw, R() * th, 1 + R() * 3, 1 + R() * 2]);
  const darr = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) - 0.5; };
  // var raderna och strecken står på tavlan (0–1 från vänster och uppifrån), för knapparna i rum-gym.js
  const RAD = { DL: 330, DT: 530, DJ: 730 };
  // Strecken får plats mellan namnet och siffran: tätare ju fler de är, och är de för många syns bara några av de gjorda.
  function radernas(d) {
    const rum = 680 - 72 * String(d.kvar * 10).length; const ryms = Math.floor(rum / 26);
    const gjort = Math.max(Math.min(d.gjort, 4), d.gjort - Math.max(0, d.kvar + d.gjort - ryms));
    const n = Math.max(1, Math.min(ryms, d.kvar + gjort));
    return { n: d.kvar + gjort ? n : 0, gjort: Math.min(gjort, n), steg: Math.min(74, rum / n) };
  }
  function rita(data, streck = null) {
    const g = tc.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bott, 0, 0); g.setTransform(tk, 0, 0, tk, 0, 0);
    const KR = '#eef0e6';
    g.fillStyle = KR; g.textAlign = 'center'; g.font = '700 98px Caveat'; g.fillText('Ett fel = tio armhävningar', tw / 2, 122); g.fillRect(90, 166, tw - 180, 5);
    g.lineCap = 'round';
    for (const [i, k] of ['DL', 'DT', 'DJ'].entries()) {
      const y = RAD[k]; const d = data && data[k];
      g.textAlign = 'left'; g.fillStyle = KR; g.font = '700 130px Caveat'; g.fillText(k, 90, y + 20);
      if (!d) continue;
      const { n, gjort, steg } = radernas(d);
      const dras = streck && streck.vem === k ? streck.p : 0;
      const x0 = 300;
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
    g.fillStyle = 'rgba(34,48,42,.4)';
    for (const s of slit) g.fillRect(...s);
    tT.needsUpdate = true;
  }
  {
    const g = new THREE.Group(); g.position.set(T.x, T.y, BAK + 5); fast.add(g);
    const tr = M('#7a5530', { roughness: 0.6 });
    lada(T.w + 20, T.h + 20, 8, tr, 0, 0, 0, g); lada(T.w * 0.6, 5, 15, tr, 0, -T.h / 2 - 12, 8, g); lada(16, 5, 5, M('#f2f0e8'), -T.w * 0.12, -T.h / 2 - 7, 11, g);
    plan(T.w, T.h, tT, T.x, T.y, BAK + 10, ror);
    rita(null);
  }
  const tavla = {
    rita,
    // de fyra hörnen av en ruta på tavlan, i världen
    ruta: (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => V(T.x + (x / tw - 0.5) * T.w, T.y + (0.5 - y / th) * T.h, BAK + 10)),
    rad: (k) => [60, RAD[k] - 96, tw - 50, RAD[k] + 88],
    gjorda: (k, d) => { const { gjort, steg } = radernas(d); return [270, RAD[k] - 96, 300 + (gjort - 0.5) * steg, RAD[k] + 88]; },
  };

  // Klockan med röda siffror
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
      c.shadowBlur = 0; c.fillStyle = '#140404'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.font = '163px VT323'; c.fillStyle = 'rgba(255,60,40,.1)'; c.fillText('8:88', W / 2, 118);
      if (!slackt) { c.fillStyle = '#ff4a34'; c.shadowColor = '#ff2a18'; c.shadowBlur = 18; c.fillText(txt, W / 2, 118); }
      kT.needsUpdate = true;
    },
    ruta: () => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => V(K.x + x * 68 * K.s, K.y + y * 29 * K.s, BAK + 22)),
  };
  {
    const g = new THREE.Group(); g.position.set(K.x, K.y, BAK + 12); g.scale.setScalar(K.s); ror.add(g);
    lada(136, 58, 20, M('#1a1a1a', { roughness: 0.5 }), 0, 0, 0, g, 5);
    const p = plan(122, 44, kT, 0, 0, 10.6, g, { emissive: '#ffffff', emissiveIntensity: 0.9 }); p.material.emissiveMap = kT;
  }

  // Bandspelaren
  const Bs = MATT.band;
  const lampa = new THREE.MeshBasicMaterial({ color: '#3a0d08' });
  const konor = [];
  {
    const g = new THREE.Group(); g.position.set(Bs.x, Bs.y, Bs.z); g.rotation.y = Bs.vr || 0; ror.add(g);
    const sv = M('#26282b', { roughness: 0.45, envMapIntensity: 0.7 });
    lada(150, 74, 36, sv, 0, 37, 0, g, 6);
    for (const s of [-1, 1]) {
      pinne(V(s * 48, 40, 17), V(s * 48, 40, 20), 25, M('#0d0d0e'), g, 30); ring(s * 48, 40, 20, 25, 1.8, krom, g);
      konor.push(pinne(V(s * 48, 40, 20), V(s * 48, 40, 22), 9, M('#5b5f63', { metalness: 0.6 }), g, 20));
      lada(4, 24, 6, sv, s * 58, 84, 0, g);
    }
    lada(40, 26, 3, M('#5e6468', { roughness: 0.2, metalness: 0.4 }), 0, 30, 18.5, g, 1); lada(52, 10, 2, M('#d9d4be'), 0, 60, 18.5, g); lada(120, 6, 8, sv, 0, 96, 0, g, 2);
    const l = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), lampa); l.position.set(0, 50, 19.5); g.add(l);
    if (Bs.hylla) { lada(170, 5, 44, M('#7a5530', { roughness: 0.6 }), Bs.x, Bs.y - 2.5, Bs.z); for (const s of [-1, 1]) lada(5, 24, 30, stal, Bs.x + s * 60, Bs.y - 16, Bs.z - 6); }
  }
  const bandspelare = {
    spelar: false,
    pa(x) { bandspelare.spelar = Boolean(x); lampa.color.set(x ? '#ff3b22' : '#3a0d08'); },
    ruta: () => [[-75, 100], [75, 100], [-75, 0], [75, 0]].map(([x, y]) => V(Bs.x + x, Bs.y + y, Bs.z + 18)),
  };

  // ---------- det som står still blir några få delar ----------

  // Varje del är ett eget ritanrop, två gånger med skuggorna. Delar med samma material slås ihop.
  function slaIhop() {
    fast.updateMatrixWorld(true);
    const grupper = new Map(); const bort = [];
    fast.traverse((x) => {
      if (!x.isMesh || Array.isArray(x.material)) return;
      const k = [x.material.uuid, x.castShadow, x.receiveShadow, Boolean(x.geometry.index)].join('|');
      if (!grupper.has(k)) grupper.set(k, []);
      grupper.get(k).push(x);
    });
    for (const l of grupper.values()) {
      if (l.length < 2) continue;
      const g = mergeGeometries(l.map((x) => x.geometry.clone().applyMatrix4(x.matrixWorld)), false);
      if (!g) continue;
      const h = new THREE.Mesh(g, l[0].material); h.castShadow = l[0].castShadow; h.receiveShadow = l[0].receiveShadow;
      scen.add(h);
      bort.push(...l);
    }
    for (const x of bort) { x.parent.remove(x); x.geometry.dispose(); }
  }
  const rum = skal ? skal.bygg({ v, V, M, R, nat, lada, pinne, ring, plan, flackar, papper, skiva, hantel, stal, krom, gummi, tejp, scen, fast, ror, enkel, TEL, MATT }) : null;
  slaIhop();

  // ---------- det som rör sig av sig självt ----------

  function tick(t) {
    if (bandspelare.spelar) for (const k of konor) k.scale.setScalar(1 + 0.05 * Math.max(0, Math.sin(t * 13.2)));
    if (rum) { if (rum.tick) rum.tick(t); return; }
    // droppen: hänger och växer vid röret, och faller i hinken
    const p = (t % 3.9) / 3.9; const topp = TAK - 30;
    const fall = Math.max(0, p - 0.72) / 0.28;
    droppe.position.y = topp + (46 - topp) * Math.min(1, fall * fall * 1.05);
    droppe.scale.set(1, 1 + 0.9 * Math.min(1, fall * 4), 1).multiplyScalar(fall > 0 ? 1 : 0.3 + 0.9 * p);
    droppe.visible = droppe.position.y > 48;
    // någon går förbi ute, ungefär var fjortonde sekund, åt vartannat håll
    const n = Math.floor(t / 14); const g = (t % 14) / 3.4; const at = n % 2 ? 1 : -1;
    benen.visible = g < 1;
    if (benen.visible) { benen.material.map.offset.x = at * (0.95 - 1.9 * g); benen.position.y = fo.y + 1.2 * Math.abs(Math.sin(g * 11)); }
    // det trötta lysröret blinkar till då och då
    const b = t % 23; const sl = (b > 11 && b < 11.09) || (b > 11.2 && b < 11.26);
    for (const l of rorljus) l.material.color.set(sl ? '#6a5f45' : TEL ? '#f4ffe9' : '#c9b48a');
    if (L2) L2.intensity = sl ? 0.35 : 0.75;
    if (sack) sack.rotation.set(0.012 * Math.sin(t * 1.35), 0, 0.009 * Math.sin(t * 1.35 + 0.8));
  }

  return { scen, ror, stang, hantel, skiva, tavla, klocka, bandspelare, tick, krom, M, knit };
}
