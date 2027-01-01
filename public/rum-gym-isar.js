// Håller isär det som inte får gå in i varandra i gymmet (rum-gym.js). Ställningarna säger var händerna och fötterna ska
// vara, och ingen av dem vet hur tjock kroppen är. Därför rättas det här, sist av allt innan figuren ställs (visa):
//
//   isar(G) → {
//     borja(o1, m, t)            en ny kropp: m bålens matris, t klockan. Sedan huvud(m), huvudets matris
//     handen(i, p, r)            en hand (mitten p, radien r) i bålen flyttas ut genom den sida den är närmast. → p
//     langd(i, l)                hur lång armen är (hängande armar är kortare än böjda). → l, men mjukt
//     rakt(x, l, w)              hur lång en arm eller ett ben (l) ska vara när det är x till handen eller foten. Nästan rakt
//                                är den en aning längre: annars knycker knät och armbågen till när de rätas ut
//     armbagen(i, S, W, K, r)    armbågen K vrids runt linjen från axeln S till handleden W tills armen (radien r) går
//                                utanför bålen och huvudet. Handen är kvar där den är. → K
//                                Byter den sida från en bild till nästa går den dit i stället för att hoppa.
//     fotterna(A, X, lyft)       fotlederna A (två) hålls isär i sidled (X: åt höger, null: ligger ner), så att benen inte går
//                                genom varandra när hen vänder sig. lyft: hur högt var och en är.
//     forbi(A, C, B, s)          stegets båge förbi den andra foten, bredvid(C, B, s): steget hamnar inte på den, och
//                                undan(x, z, vr, H): inte med tån i något som står på golvet. De räknas när steget läggs,
//                                så att fotterna sällan behöver rätta något
//     platt(x, z, vr, golv)      var foten får stå platt: inte med tån eller hälen på kanten av något. → [x, z, golvets höjd]
//     under(x, z, vr, golv)      hur högt golvet är under en fot
//     kanten(x, z, H)            hur högt en fot som är i luften måste vara för att gå fri från det som står på golvet
//   }

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const mer = (x, w) => (x + Math.sqrt(x * x + w * w)) / 2; // (max(0, x), men rundad: w hur mycket)

export function isar({ THREE }) {
  const V = () => new THREE.Vector3();
  const bM = new THREE.Matrix4(); const bI = new THREE.Matrix4(); const hM = new THREE.Matrix4(); const hI = new THREE.Matrix4(); let F = null;
  const l = V(); const n = V(); const d = V(); const u = V(); const q = V(); const c = V(); const sum = V(); const rak = V();
  function huvud(m) { hM.copy(m); hI.copy(m).invert(); }
  // hur djupt p är i bålen (med r utanpå), och åt vilket håll det är ut (n, i rummets axlar)
  function iBal(p, r) {
    l.copy(p).applyMatrix4(bI); const h = F.torso; if (l.y < -8 - r || l.y > h + r) return 0;
    const a = F.w * 0.98 + r; const b = F.depth * 0.98 + r; const e = Math.hypot(l.x / a, l.z / b); if (e >= 1) return 0;
    // (axlarna är rundade: upptill är det inget att gå in i. e nära noll är mitt i, och då är det framåt som är ut)
    n.set(l.x / (a * a), 0, l.z / (b * b)); const g = n.length(); if (g < 1e-5) n.set(0, 0, 1); else n.multiplyScalar(1 / g);
    const ut = e < 1e-3 ? b : (1 - e) / (g / e); n.transformDirection(bM);
    return Math.min(ut, 40) * mjuk((l.y + 8 + r) / 10) * mjuk((h - 3 + r - l.y) / 9);
  }
  function iHuvud(p, r) {
    l.copy(p).applyMatrix4(hI); const H = F.head; const a = H.rx + r; const b = H.ry + r; const k = H.rz + r; const e = Math.hypot(l.x / a, l.y / b, l.z / k); if (e >= 1) return 0;
    n.set(l.x / (a * a), l.y / (b * b), l.z / (k * k)); const g = n.length(); if (g < 1e-5) return 0; n.multiplyScalar(1 / g).transformDirection(hM);
    return Math.min((1 - e) / (g / Math.max(e, 0.05)), 40);
  }
  // Det som rättas får inte hoppa när en hand plötsligt är på väg in, eller när armbågen lika gärna kan gå åt andra hållet.
  // Därför följer rättningen efter som en fjäder (kritiskt dämpad, w hur styv), en för varje hand, armbåge och fot.
  let D = 0; let X1 = null; // (tiden sedan förra bilden, och hur mycket den här kroppen är rättad)
  const ny = () => ({ x: V(), v: V() });
  function borja(o1, m, t) {
    F = o1.F; bM.copy(m); bI.copy(m).invert(); X1 = o1.isar = o1.isar || { t: -9, hand: [ny(), ny()], arm: [0, 1].map(() => ({ x: 0, v: 0, dit: V(), fore: false })), lang: [{ x: 1, v: 0 }, { x: 1, v: 0 }], fot: [ny(), ny()] };
    D = t - X1.t; X1.t = t; if (D < 0 || D > 0.25) D = -1; // (länge sedan: direkt dit)
  }
  function fjader(f, mal, w) { // (f.x mot mal, båda vektorer)
    if (D < 0) { f.x.copy(mal); f.v.set(0, 0, 0); return f.x; } if (!D) return f.x;
    const e = Math.exp(-w * D); q.subVectors(f.x, mal); u.copy(f.v).addScaledVector(q, w).multiplyScalar(D); f.v.addScaledVector(u, -w).multiplyScalar(e); f.x.copy(mal).addScaledVector(q.add(u), e); return f.x;
  }
  function handen(i, p, r) {
    const p0 = c.copy(p); for (let k = 0; k < 2; k++) { const x = iBal(p, r); if (x < 0.02) break; p.addScaledVector(n, x); }
    return p.copy(p0).add(fjader(X1.hand[i], sum.subVectors(p, p0), 24));
  }
  function haller(i) { X1.hand[i].x.set(0, 0, 0); X1.hand[i].v.set(0, 0, 0); } // (om en stång: där är handen redan rätt)
  const fjader1 = (f, mal, w) => { if (D < 0) { f.x = mal; f.v = 0; } else if (D) { const e = Math.exp(-w * D); const x = f.x - mal; const y = (f.v + w * x) * D; f.v = (f.v - w * y) * e; f.x = mal + (x + y) * e; } return f.x; };
  const langd = (i, l) => fjader1(X1.lang[i], l, 13);
  const rakt = (x, l, w) => x + mer(l - x, w);
  function armbagen(i, S, W, K, r) {
    d.subVectors(W, S); const L = d.length(); if (L < 1) return K; d.multiplyScalar(1 / L);
    c.copy(S).addScaledVector(d, u.subVectors(K, S).dot(d)); rak.subVectors(K, c); const R = rak.length(); const a = X1.arm[i]; if (R < 1.5) return K; // (rak arm)
    // (byter armbågen sida från en bild till nästa är den kvar där den var, och går dit den ska på en liten stund)
    if (D > 0 && a.fore) { u.copy(a.dit).transformDirection(bM); u.addScaledVector(d, -u.dot(d)); if (u.length() > 0.3) { const x = Math.atan2(q.crossVectors(u, rak).dot(d), u.dot(rak)); if (Math.abs(x) > 0.25 * Math.max(1, D * 60)) { a.x -= x; if (a.x > Math.PI) a.x -= 2 * Math.PI; else if (a.x < -Math.PI) a.x += 2 * Math.PI; } } }
    if (D) { a.dit.copy(rak).transformDirection(bI); a.fore = true; }
    for (let k = 0; k < 6; k++) {
      sum.set(0, 0, 0); let mest = 0;
      // (underarmen från armbågen nästan fram till handen, och överarmen närmast armbågen: resten sitter i axeln)
      for (let j = 0; j < 7; j++) {
        const t = j < 5 ? 1 - j * 0.2 : j === 5 ? 0.8 : 0.6; if (j < 5) q.lerpVectors(W, K, t); else q.lerpVectors(S, K, t);
        const x = iBal(q, r); if (x > 0) { sum.addScaledVector(n, x * t); mest = Math.max(mest, x); }
        const y = iHuvud(q, r); if (y > 0) { sum.addScaledVector(n, y * t); mest = Math.max(mest, y); }
      }
      if (mest < 0.05) break; const s = sum.length(); if (s < 1e-4) break;
      u.subVectors(K, c).addScaledVector(sum, (0.9 * mest) / s); u.addScaledVector(d, -u.dot(d)); const g = u.length(); if (g < 1e-3) break; K.copy(c).addScaledVector(u, R / g);
    }
    // (hur långt den vreds, åt det håll som är närmast det den redan är vriden)
    u.subVectors(K, c); let mal = Math.atan2(q.crossVectors(rak, u).dot(d), rak.dot(u)); if (mal - a.x > Math.PI) mal -= 2 * Math.PI; else if (a.x - mal > Math.PI) mal += 2 * Math.PI;
    return K.copy(c).add(rak.applyAxisAngle(d, fjader1(a, mal, 18)));
  }
  const BREDD = 23; // skornas bredd (de är 39 långa)
  // Bara den fot som är i luften flyttas. Den som står i golvet står kvar där den sattes ner, också om det var lite bredvid.
  function fotterna(A, X, lyft) {
    d.subVectors(A[1], A[0]); const x = X ? d.x * X.x + d.z * X.z : 99; const f = X ? Math.abs(d.x * X.z - d.z * X.x) : 99;
    // (är den ena långt framför den andra får de gå i samma spår)
    const m = 1 - mjuk((f - 12) / 26); const ut = m > 0 ? m * mer(BREDD * m - x, 3) : 0; const luft = [0, 1].map((j) => (X ? mjuk(lyft[j] / 5) : 1)); const o = X1.fot.map((y) => (X ? y.x.x * X.x + y.x.z * X.z : 0));
    for (const j of [0, 1]) {
      const y = X1.fot[j]; if (D >= 0 && luft[j] < 0.01) { y.v.set(0, 0, 0); continue; }
      const s = j ? 1 : -1; const kvar = Math.max(0, ut + s * o[1 - j]) * (luft[j] / (luft[0] + luft[1] + 0.02)); if (X) sum.copy(X).multiplyScalar(s * kvar); else sum.set(0, 0, 0);
      const fran = c.copy(y.x); fjader(y, sum, 22); if (D >= 0) y.x.lerpVectors(fran, y.x, luft[j]);
    }
    for (const j of [0, 1]) A[j].add(X1.fot[j].x);
  }
  // lador: [{ x, z, vr, b, d, h }] mitten, vridningen, halva bredden och djupet, och höjden. Skon når 25 framför fotleden:
  // full höjd tills hela skon är utanför, och sedan ner.
  function kanten(x, z, lador) {
    let h = 0; for (const o of lador) { const dx = x - o.x; const dz = z - o.z; const cs = Math.cos(o.vr); const sn = Math.sin(o.vr); const a = Math.abs(dx * cs - dz * sn) - o.b; const b = Math.abs(dx * sn + dz * cs) - o.d; const ut = Math.hypot(Math.max(0, a), Math.max(0, b)); h = Math.max(h, o.h * (1 - mjuk((ut - 17) / 15))); }
    return h;
  }
  // Var en fot får sättas ner (x, z, vriden vr): bredvid lådan, inte med tån i den. → [x, z]
  function undan(x, z, vr, lador) {
    for (const o of lador) {
      // (stången på golvet: skon hamnar på ena sidan eller den andra, aldrig på den)
      if (o.stang) { if (Math.abs(x - o.x) > o.b + 14) continue; const c = Math.cos(vr); const s = 12 * Math.abs(Math.sin(vr)) + 1; const b = z - o.z; const fore = -o.d - (c > 0 ? 26 : 14) * Math.abs(c) - s; const efter = o.d + (c > 0 ? 14 : 26) * Math.abs(c) + s; if (b > fore && b < efter) z = o.z + (b - fore < efter - b ? fore : efter); continue; }
      const dx = x - o.x; const dz = z - o.z; const cs = Math.cos(o.vr); const sn = Math.sin(o.vr); const a = dx * cs - dz * sn; const b = dx * sn + dz * cs; const ex = Math.max(0, Math.abs(a) - o.b) * Math.sign(a); const ez = Math.max(0, Math.abs(b) - o.d) * Math.sign(b); const ut = Math.hypot(ex, ez); if (ut < 1) continue; // (står på den)
      const nx = (ex * cs + ez * sn) / ut; const nz = (-ex * sn + ez * cs) / ut; const fram = -(nx * Math.sin(vr) + nz * Math.cos(vr)); const sida = Math.abs(nx * Math.cos(vr) - nz * Math.sin(vr));
      const mot = Math.hypot(fram * (fram > 0 ? 26 : 14), sida * 12) + 1 - ut; if (mot > 0) { x += nx * mot; z += nz * mot; }
    }
    return [x, z];
  }
  // Steget flyttas en aning framåt eller bakåt om foten annars hade stått på en kant. Går det inte står den på det högsta.
  const SULAN = [-11, 0, 13, 27];
  // Hur högt golvet är under en fot: det högsta under hela sulan.
  const under = (x, z, vr, golv) => { const s = Math.sin(vr); const c = Math.cos(vr); return Math.max(...SULAN.map((u) => golv(x + s * u, z + c * u))); };
  function platt(x, z, vr, golv) {
    const s = Math.sin(vr); const c = Math.cos(vr); let y = 0;
    for (const d of [0, 4, -4, 8, -8, 12, -12, 16, -16]) { const h = SULAN.map((u) => golv(x + s * (u + d), z + c * (u + d))); const mest = Math.max(...h); if (!d) y = mest; if (mest === Math.min(...h)) return [x + s * d, z + c * d, mest]; }
    return [x, z, y];
  }
  // Steget C ({ p, vr }) hamnar bredvid foten som står i B, inte på den (s: ±1, åt vilket håll foten hör hemma)
  function bredvid(C, B, s) {
    const dx = C.p.x - B.p.x; const dz = C.p.z - B.p.z; const cs = Math.cos(C.vr); const sn = Math.sin(C.vr); const vrid = Math.abs(Math.sin(C.vr - B.vr));
    const ut = (BREDD + 1 + 8 * vrid) * (1 - mjuk((Math.abs(dx * sn + dz * cs) - 20) / 22)) - s * (dx * cs - dz * sn); if (ut > 0) { C.p.x += s * ut * cs; C.p.z -= s * ut * sn; } return C;
  }
  // Steget från A till C ({ p, vr }) förbi foten som står i B: hur långt ut åt sidan (s: ±1) det måste gå i mitten
  function forbi(A, C, B, s) {
    let mest = 0; const vand = Math.atan2(Math.sin(C.vr - A.vr), Math.cos(C.vr - A.vr));
    for (let w = 0.15; w < 0.9; w += 0.1) {
      const e = mjuk(w); const y = A.vr + vand * e; const dx = A.p.x + (C.p.x - A.p.x) * e - B.p.x; const dz = A.p.z + (C.p.z - A.p.z) * e - B.p.z;
      const f = Math.abs(dx * Math.sin(y) + dz * Math.cos(y)); mest = Math.max(mest, ((BREDD + 1) * (1 - mjuk((f - 14) / 26)) - s * (dx * Math.cos(y) - dz * Math.sin(y))) / Math.sin(Math.PI * w) ** 0.8);
    }
    return Math.min(mest, 28);
  }
  return { undan, platt, under, bredvid, forbi, borja, huvud, handen, haller, langd, rakt, armbagen, fotterna, kanten };
}
