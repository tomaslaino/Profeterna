// Högtidspyntet i gymmet AK Tretton, i den bakade bilden (gym.html, node scripts/rum/gym-pynt.mjs): samma saker som i
// affären (public/rum-pynt.js), i större skala, och några som bara finns här. Varje högtid ställer något i hinken under
// röret som läcker, och där får det sitt vatten. Resten sitter på tavlans ram, på trappräcket, på porten och i fönstret.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { trapphuset } from '/rum-gym-lokal.js';
import { pyntSaker } from '/rum-pynt.js';
import { STJARNA, STAKE } from '/rum-gym-pynt.js';

// → { ljus: [[x, y, z, färg, styrka]] }: det som lyser i pyntet och ger ljus åt rummet, och grupp (allt pyntet)
export function pynta(kit, { THREE }, { MATT }, namn) {
  const { grupp, V } = kit; const { BAK, TAK } = MATT; const ljus = [];
  let fro = 29; const R = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
  const S = pyntSaker((c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, ...o }));
  const P = new THREE.Group(); grupp.add(P);
  // lampor: så mycket starkare än ytorna att de lyser i det mörka rummet; sken: ljuset runt dem läggs till
  const satt = (g, x, y, z, k = 1, { lampor = 5, sken = 0.35 } = {}) => {
    g.position.set(x, y, z); g.scale.setScalar(k); P.add(g);
    g.traverse((q) => { const m = q.material; if (!m || m.userData.klar) return; m.userData.klar = true; if (m.userData.sken) { m.blending = THREE.AdditiveBlending; m.opacity *= sken; q.castShadow = false; } else if (m.isMeshBasicMaterial) { m.color.multiplyScalar(lampor); q.castShadow = false; } else if (m.emissiveMap) m.emissiveIntensity = 1.5; });
    return g;
  };
  const nat = (g, m, p = P) => { const q = new THREE.Mesh(g, m); q.castShadow = true; q.receiveShadow = true; p.add(q); return q; };
  const yt = (c, r = 0.5, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...o });
  const lampan = (c, s) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(s) });
  const kulor = (l, rad, m, p = P, kast = false) => { const q = nat(mergeGeometries(l.map((v) => new THREE.SphereGeometry(rad, 12, 9).translate(v.x, v.y, v.z))), m, p); q.castShadow = kast; return q; };
  const stjarnform = (r0, r1, dj) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? r1 : r0; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: dj, bevelEnabled: true, bevelThickness: dj * 0.8, bevelSize: r0 * 0.07, bevelSegments: 2 }).translate(0, 0, -dj / 2); };

  // En kvist av gran, ritad på ett kort
  let ris = null;
  const granris = () => {
    if (ris) return ris;
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.lineCap = 'round'; g.strokeStyle = '#3b2a1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 256); g.lineTo(62, 8); g.stroke();
    for (let y = 250; y > 10; y -= 4) { const u = 1 - y / 256; const l = 56 * (0.45 + 0.55 * Math.sin(Math.PI * (0.15 + 0.85 * (1 - u)) * 0.95)); for (const s of [-1, 1]) { const a = 0.95 + R() * 0.3; g.strokeStyle = ['#1d4a2a', '#2c6237', '#47834b'][Math.floor(R() * 3)]; g.lineWidth = 3.2; g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    ris = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.4, roughness: 0.85, side: THREE.DoubleSide }); return ris;
  };
  // Granen: grenar i varv, glesare uppåt, med risets kort längs varje gren. Foten i origo.
  function gran(h, bredd) {
    const g = new THREE.Group(); const pos = []; const uv = []; const col = [];
    const kort = (b, d, sid, l, w, c) => { const q = sid.clone().multiplyScalar(w / 2); const t = b.clone().addScaledVector(d, l); const v = [b.clone().sub(q), b.clone().add(q), t.clone().add(q), t.clone().sub(q)]; const u = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(v[k].x, v[k].y, v[k].z); uv.push(...u[k]); col.push(c, c, c); } };
    const ut = [];
    for (let y = h * 0.1, a = 0; y < h * 0.95; y += h * 0.026 + 0.6) {
      const u = y / h; const n = Math.round(9 - 5 * u);
      for (let i = 0; i < n; i++) {
        a += 2.4; const l = bredd * (1 - u) ** 0.85 * (0.78 + 0.34 * R()) + 3; const d = V(Math.cos(a), 0.12 + 0.5 * u - 0.2 * (1 - u), Math.sin(a)).normalize(); const p0 = V(0, y, 0); const tv = V(-d.z, 0, d.x).normalize(); const upp = new THREE.Vector3().crossVectors(tv, d);
        for (let s = 0.12; s < 1; s += 7 / l) { const p = p0.clone().addScaledVector(d, l * s); p.y -= 0.1 * l * s * s; const c = 0.5 + 0.75 * s * (0.8 + 0.4 * R()); for (const q of [-1, 1]) kort(p, d.clone().addScaledVector(tv, q * 0.75).addScaledVector(upp, (R() - 0.4) * 0.5).normalize(), tv.clone().addScaledVector(upp, R() - 0.5).normalize(), Math.min(15, 6 + l * 0.22), 8, c); kort(p, d, tv.clone().addScaledVector(upp, (R() - 0.5) * 1.6).normalize(), 12, 8, c); }
        ut.push(p0.clone().addScaledVector(d, l * 0.97).add(V(0, -0.1 * l, 0)));
      }
    }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; kort(V(0, h * 0.86, 0), V(0.16 * Math.cos(a), 1, 0.16 * Math.sin(a)).normalize(), V(-Math.sin(a), 0, Math.cos(a)), h * 0.13, 7, 1.1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.computeVertexNormals(); nat(q, granris(), g);
    nat(new THREE.CylinderGeometry(1, 3, h * 0.95, 10).translate(0, h * 0.475, 0), yt('#4a3524', 0.9), g);
    return { g, ut };
  }
  const T = MATT.tavla; const ramY = T.y + T.h / 2 + 11; const ramX = T.w / 2 + 11; const fo = MATT.fonster;

  const TR = MATT.trappa; const H = trapphuset(MATT); const porten = (TR.x0 + TR.x1) / 2; const hi = MATT.hink;
  // räcket: d ut från väggen → punkten på ledstången
  const fot = H.fot - 10; const racke = (d, upp = 0) => V(H.X - 0.5, (d <= TR.plan ? TR.topp : TR.topp - ((d - TR.plan) / TR.djup) * H.h) + 92 + upp, BAK + d);
  const langs = (n, d0 = TR.plan, d1 = fot, upp = 0) => Array.from({ length: n + 1 }, (x, i) => racke(d0 + ((d1 - d0) * i) / n, upp));
  const ned = (l, k) => l.map((p) => p.clone().divideScalar(k)); // (sakerna byggs i centimeter och skalas sedan upp)
  const ramen = (n, k, ut = 0) => Array.from({ length: n + 1 }, (x, i) => V(((i / n) * 2 - 1) * (ramX + ut) / k, 0, 0));
  const blanda = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
  const malad = (g, c) => { const q = new THREE.Color(c); const n = g.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  // löv och sommarblommor tätt längs en kurva
  const lov = (kurva, tjock, p = P, blommor = 0.16) => {
    const L = kurva.getLength(); const d = []; const upp = V(0, 1, 0);
    const blad = new THREE.Shape(); blad.moveTo(0, 0); blad.quadraticCurveTo(2.5, 2.2, 0, 7); blad.quadraticCurveTo(-2.5, 2.2, 0, 0);
    for (let i = 0; i < L * 2.1; i++) {
      const b = kurva.getPointAt(R()); const r = V(R() - 0.5, R() - 0.5, R() - 0.25).normalize(); b.addScaledVector(r, tjock * (0.3 + 0.5 * R()));
      const q = new THREE.Quaternion().setFromUnitVectors(upp, r); d.push(malad(new THREE.ShapeGeometry(blad, 3).rotateY(R() * 6).applyQuaternion(q).translate(b.x, b.y, b.z), ['#4f8a2c', '#6da53a', '#88bb4a', '#3f7226'][Math.floor(R() * 4)]));
      if (R() < blommor) { const f = ['#fbfaf3', '#f2c21c', '#3f78ec', '#fbfaf3'][Math.floor(R() * 4)]; const u = V(r.x * 0.6, r.y * 0.6, Math.abs(r.z) + 0.7).normalize(); const c = b.clone().addScaledVector(u, 3.4); const k = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), u); d.push(malad(new THREE.CircleGeometry(3, 9).applyQuaternion(k).translate(c.x, c.y, c.z), f)); d.push(malad(new THREE.SphereGeometry(1.1, 8, 6).translate(c.x + u.x * 0.5, c.y + u.y * 0.5, c.z + u.z * 0.5), f === '#fbfaf3' ? '#f2c21c' : '#8a5a12')); }
    }
    for (const g of d) g.deleteAttribute('uv');
    nat(blanda(d), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), p);
  };

  if (namn === 'jul' || namn === 'nyar') {
    // Granen i hinken, lite på sned
    const h = 128; const { g, ut } = gran(h, 46); g.position.set(hi.x, 42, hi.z); g.rotation.z = 0.045; P.add(g);
    const fram = ut.filter((p) => p.z > -6 && p.y < h * 0.85); kulor(fram.filter((p, i) => i % 5 === 0).map((p) => p.clone().add(V(0, -4, 1))), 3.3, yt('#b3121d', 0.14, { clearcoat: 1, metalness: 0.3 }), g, true); kulor(fram.filter((p, i) => i % 5 === 2).map((p) => p.clone().add(V(0, -4, 1))), 2.9, yt('#d9b04a', 0.22, { metalness: 1 }), g, true);
    kulor(ut.filter((p, i) => i % 2 === 1).map((p) => p.clone().multiply(V(0.94, 1, 0.94)).add(V(0, 2, 0))), 1.15, lampan('#ffcf86', 9), g);
    const st = nat(stjarnform(9, 4, 2), yt('#e3b94e', 0.25, { metalness: 0.9, emissive: '#7a5210', emissiveIntensity: 0.8 }), g); st.position.y = h + 5;
    ljus.push([hi.x - 20, 110, hi.z + 46, '#ffb45e', 5200]);
    // stjärnan och ljusstaken i fönstret, kransen på porten, och girlangen över tavlan och längs räcket
    satt(S.stjarna({ R: STJARNA.R, r: STJARNA.r, d: 11, snore: 30 }), fo.x + STJARNA.x, fo.y + STJARNA.y, BAK + STJARNA.z, 1, { sken: 0.5 }); ljus.push([fo.x + STJARNA.x, fo.y, BAK + 60, '#ff7a3a', 4200]);
    satt(S.ljusstake(), fo.x + STAKE.x, fo.y + STAKE.y, BAK + STAKE.z - 2, STAKE.k); ljus.push([fo.x + STAKE.x, fo.y, BAK + 50, '#ffb35e', 3600]);
    satt(S.krans({ R: 17 }), porten, TR.topp + 128, BAK + 15, 1.15);
    satt(S.girlang(ramen(4, 1.5), { s: 8, tjock: 6, utan: [0, 1, 2, 3] }), T.x, ramY + 3, BAK + 19, 1.5);
    const kr = [racke(8), ...langs(5)]; satt(S.girlang(ned(kr, 1.3), { s: 7, tjock: 5, utan: [0, 1, 2, 3, 4, 5] }), 4, 0, 0, 1.3);
    for (const q of [-0.7, 0, 0.7]) ljus.push([T.x + q * ramX, ramY - 8, BAK + 60, '#ffb964', 2600]); for (const i of [1, 3, 5]) ljus.push([kr[i].x + 40, kr[i].y - 10, kr[i].z, '#ffb964', 2200]);
    if (namn === 'nyar') {
      // serpentinerna i girlangens ändar, utanför det som står på tavlan, och från räcket, och ballongerna längst ner på det
      const t = []; for (const q of [-1, 1]) for (const [x, l] of [[ramX + 2, 26], [ramX - 7, 18], [ramX + 10, 14]]) t.push([V(q * x, 0, 0).divideScalar(2.7), l]); satt(S.serpentiner(t), T.x, ramY - 4, BAK + 26, 2.7);
      const s = []; langs(13).slice(1, -1).forEach((p, i) => s.push([p.clone().add(V(5, -6, 0)).divideScalar(2), [15, 21, 12, 24, 17][i % 5]])); satt(S.serpentiner(s), 0, 0, 0, 2);
      const b = racke(fot, 2); satt(S.ballonger([[-8, 46, 2, '#d4a838'], [9, 52, 4, '#c8ccd2'], [1, 36, 7, '#1c1c22']]), b.x, b.y, b.z, 1.9);
    }
  }
  if (namn === 'pask') {
    // Påskriset i hinken (kannan det annars står i syns inte), äggen i band från räcket, kransen och kycklingarna vid kritorna
    satt(S.paskris({ hojd: 38 }), hi.x, 3, hi.z, 3.1);
    satt(S.agg(langs(7).slice(1).map((p, i) => ({ ...p.clone().add(V(5, -4, 0)).divideScalar(2.6), ned: [5, 8, 4, 9, 6, 7, 5][i], k: [1.15, 1, 1.25][i % 3] }))), 0, 0, 0, 2.6);
    satt(S.krans({ typ: 'pask', R: 16 }), porten, TR.topp + 128, BAK + 13, 1.25);
    const hy = T.y - T.h / 2 - 9.6; satt(S.kycklingar([[0, 0, 1, 0.5]]), T.x - 98, hy, BAK + 13, 3.1); satt(S.kycklingar([[0, 0, 1, -0.3]]), T.x - 78, hy, BAK + 14, 2.5); satt(S.kycklingar([[0, 0, 1, -0.5]]), T.x + 98, hy, BAK + 13, 2.9);
  }
  if (namn === 'midsommar') {
    // Midsommarstången i hinken, vimplarna över tavlan, och löv och blommor längs räcket och runt porten
    satt(S.stang({ hojd: 46 }), hi.x - 2, 4, hi.z + 2, 3.4).rotation.y = -0.42;
    satt(S.vimplar(ramen(4, 1.8, 4), { s: 2.6, h: 9.5, farger: ['#1467bd', '#f7cb0a'] }), T.x, ramY + 6, BAK + 17, 1.8);
    lov(new THREE.CatmullRomCurve3([racke(8), ...langs(10)].map((p) => p.add(V(4, 0, 0)))), 9);
    const ring = Array.from({ length: 24 }, (x, i) => V(porten + 20 * Math.cos((i / 24) * 2 * Math.PI), TR.topp + 128 + 20 * Math.sin((i / 24) * 2 * Math.PI), BAK + 15)); lov(new THREE.CatmullRomCurve3(ring, true), 7, P, 0.3);
  }
  if (namn === 'kraftor') {
    // Kräftorna i hinken, upplagda i en hög på fatet, och månarna på ett snöre ovanför fönstret (fria från taklampan) och längs räcket
    const f = satt(S.kraftfat({ snaps: false }), hi.x, 49, hi.z, 2.35); const ho = f.children[1];
    for (const [k, y, a] of [[0.86, 2, 0.5], [0.7, 4.1, 1.3], [0.5, 6, 2.2]]) { const q = new THREE.Mesh(ho.geometry, ho.material); q.castShadow = q.receiveShadow = true; q.scale.set(k, 1, k); q.position.y = y; q.rotation.y = a; f.add(q); }
    satt(S.lyktor(ned([V(fo.x - 104, 500, 0), V(fo.x, 500, 0), V(fo.x + 104, 500, 0)], 1.35), [[0.14, 9.4, 1], [0.5, 9.4, 0], [0.86, 9.4, 2]], { s: 2 }), 0, 0, BAK + 24, 1.35);
    satt(S.lyktor(ned(langs(4, TR.plan, fot, -2).map((p) => p.add(V(6, 0, 0))), 1.35), [[0.13, 9, 0], [0.38, 9, 2], [0.63, 9, 1], [0.88, 9, 0]], { s: 2 }), 0, 0, 0, 1.35);
    ljus.push([fo.x, 474, BAK + 74, '#ffb04a', 5200]); for (const d of [110, 200, 290, 370]) { const p = racke(d, -30); ljus.push([p.x + 46, p.y, p.z, '#ffb04a', 2400]); }
  }
  if (namn === 'halloween') {
    // Pumpan på hinken, tre små i trappan, nätet i hörnet vid stupröret och fladdermössen ovanför namnet
    satt(S.pumpa({ R: 12 }), hi.x - 1, 43, hi.z, 2.7).rotation.y = -0.3; ljus.push([hi.x - 26, 74, hi.z + 62, '#ff8a2c', 6500]);
    for (const [i, k, v] of [[3, 1.5, 0.9], [9, 1.7, 1.1], [15, 1.9, 1]]) { const [d, y] = H.nos(i); satt(S.pumpa({ R: 9 }), TR.x1 - 24, y, BAK + d - TR.djup * 0.5, k).rotation.y = v; ljus.push([TR.x1 - 6, y + 20, BAK + d + 26, '#ff8a2c', 1500]); }
    const v = satt(S.vav({ b: 34, spindel: 30 }), MATT.SB - 64, TAK - 2, BAK + 9, 2); v.scale.x = -2; v.traverse((x) => { if (x.isMesh && x.material.isMeshBasicMaterial) x.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(3.4, 3.3, 3), roughness: 1, side: THREE.DoubleSide }); }); // (tråden lyser inte själv, men fångar ljuset)
    satt(S.fladdermoss([[-262, 604, 38, 5.2, 0.25], [-312, 604, 16, 4, -0.3], [-206, 604, 20, 4.2, 0.1]].map(([x, y, n, k, w]) => ({ x, y, z: 0, ned: n, k, vrid: w }))), 0, 0, BAK + 14, 1);
  }
  const dorr = [porten, TR.topp + 128];
  // längs räcket: gor(i, k) ger det som hänger i varje krok, byggt i origo
  const hang = (n, k, gor, upp = -4, ut = 5) => langs(n - 1, TR.plan + 16, fot - 8, upp).forEach((p, i) => { satt(gor(i), p.x + ut, p.y, p.z, k).rotation.y = 0.45; });
  const en = (bredd) => [V(-bredd, 0, 0), V(0, -0.4, 0), V(bredd, 0, 0)]; // (ett kort snöre, för en enda flagga eller vimpel)
  if (namn === 'hjartan') {
    // Långa röda rosor i hinken, hjärtan i papper över tavlan och längs räcket, och ett hjärta av rosor på porten
    const d = []; const H0 = 30;
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4; const r = 3 + 25 * Math.sqrt(i / 17); const topp = V(Math.cos(a) * r * 1.15, 124 - r * 1.1 + 8 * R(), Math.sin(a) * r * 1.15); const rot = V(topp.x * 0.3, H0, topp.z * 0.3); const mitt = rot.clone().lerp(topp, 0.55).add(V(topp.x * 0.14, 0, topp.z * 0.14));
      const kurva = new THREE.CatmullRomCurve3([rot, mitt, topp]); d.push(malad(new THREE.TubeGeometry(kurva, 12, 0.55, 5), '#3c6a2a'));
      for (const t of [0.5, 0.66, 0.8]) { const b = kurva.getPointAt(t); const v = R() * 6.3; const g = new THREE.SphereGeometry(4.4, 8, 4).scale(1, 0.12, 0.5).translate(4, 0, 0).rotateZ(0.35).rotateY(v).translate(b.x, b.y, b.z); d.push(malad(g, i % 2 ? '#3a6b2b' : '#4b7f35')); }
      // blomman: kronblad i fyra varv, slutna innerst
      const lut = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), kurva.getTangentAt(1).add(V(0, 0.2, 0.55)).normalize());
      for (const [n, rad, oppen, f] of [[1, 1.9, 0.3, '#6d0812'], [3, 2.9, 0.55, '#8d0c18'], [4, 3.9, 0.85, '#a90f1d'], [5, 4.8, 1.15, '#c01626']]) for (let k = 0; k < n; k++) d.push(malad(new THREE.SphereGeometry(rad, 9, 6, 0, (6.9 / n) % 6.283 || 6.28, oppen * 0.5, Math.PI * 0.62 - oppen * 0.1).scale(1, 1.05, 1).rotateY((k / n) * 6.283 + rad).applyQuaternion(lut).translate(topp.x, topp.y, topp.z), f));
    }
    for (const g of d) g.deleteAttribute('uv');
    const m = nat(blanda(d), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), P); m.position.set(hi.x, 0, hi.z);
    satt(S.hjartgirlang(ramen(4, 1.5, 2), { s: 3 }), T.x, ramY + 5, BAK + 17, 1.5);
    satt(S.rosenhjarta({ h: 34 }), dorr[0], dorr[1] - 2, BAK + 15, 1.15);
    hang(5, 1.9, (i) => S.bikupor([{ x: 0, y: 0, z: 0, ned: [5, 8, 6, 9, 5][i], h: [11, 9, 12, 9, 11][i], f: i % 2 ? '#f0b9c0' : '#c4141f' }]));
  }
  if (namn === 'valborg') {
    // Björkris med musöron i hinken, majblommor på tavlans ram och längs räcket, och kransen på porten
    for (const [x, z, h, v, l, f] of [[0, 0, 104, false, 0, 3], [-9, 5, 84, true, 0.2, 11], [9, 3, 88, false, -0.17, 7]]) { const g = satt(S.bjorkris({ hojd: h, vanster: v, fro: f }), hi.x + x, 32, hi.z + z); g.rotation.z = l; }
    satt(S.majkrans({ R: 16 }), dorr[0], dorr[1], BAK + 15, 1.3);
    satt(S.majblommor([-1, -0.5, 0, 0.5, 1].map((u, i) => ({ x: (u * (ramX - 4)) / 1.5, y: 2, z: 0, ned: 2, R: 6.4, sort: [0, 1, 2, 1, 0][i], vrid: u * 0.2 }))), T.x, ramY, BAK + 15, 1.5);
    hang(6, 1.8, (i) => S.majblommor([{ x: 0, y: 0, z: 0, ned: [9, 13, 10, 14, 9, 12][i], R: 6, sort: i % 5, vrid: (i % 3 - 1) * 0.1 }]));
  }
  if (namn === 'nationaldag') {
    // Flaggan i hinken, små flaggor över tavlan och längs räcket, och två i kors på porten
    const g = new THREE.Group(); g.position.set(hi.x + 10, 8, hi.z - 4); g.rotation.y = 0.3; P.add(g); const H1 = 140; const b = 68; const h = b * 0.625; const d = [];
    const duken = (u, v) => V(-(1.2 + u * b * 0.92), H1 - 2 - v * h - u * u * b * 0.16, (Math.sin(u * 6.5) * 5.6 + Math.sin(u * 3 + v * 2) * 2) * Math.min(1, u * 3));
    const us = [0, 5 / 16, 7 / 16, 1]; const vs = [0, 0.4, 0.6, 1];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const q = new THREE.PlaneGeometry(1, 1, 12, 5); const a = q.attributes.position; for (let k = 0; k < a.count; k++) { const p = duken(us[i] + (us[i + 1] - us[i]) * (a.getX(k) + 0.5), vs[j] + (vs[j + 1] - vs[j]) * (0.5 - a.getY(k))); a.setXYZ(k, p.x, p.y, p.z); } q.computeVertexNormals(); d.push(malad(q, i === 1 || j === 1 ? '#f5c400' : '#0b5aa6')); }
    nat(blanda(d), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), g); nat(new THREE.CylinderGeometry(0.9, 1.2, H1, 12), yt('#f4f0e6', 0.5), g).position.y = H1 / 2; nat(new THREE.SphereGeometry(2.4, 14, 10), yt('#d8b046', 0.3, { metalness: 0.8 }), g).position.y = H1 + 2;
    satt(S.flagglina(ramen(4, 1.9, 2), { s: 2.4 }), T.x, ramY + 7, BAK + 18, 1.9);
    satt(S.korsflaggor({ H: 44, b: 23 }), dorr[0], dorr[1] + 6, BAK + 14, 1.3);
    hang(6, 2.3, () => S.flagglina(en(8), { s: 0.4 }), -2, 9);
  }
  if (namn === 'brons') {
    // Fotbollarna i hinken, landslagströjan på porten, halsduken ovanför fönstret och medaljerna på räcket
    for (const [x, y, z, a, b] of [[-14, 50, 9, 0.4, 1], [13, 51, 10, 1.2, 0.3], [-9, 50, -14, 2, 0.8], [14, 50, -12, 0.9, 2.2], [0, 65, 1, 2.6, 1.7]]) { const g = satt(S.boll({ R: 11, flagga: false }), hi.x + x, y - 11, hi.z + z); g.rotation.y = a; }
    satt(S.matchtroja(), dorr[0], dorr[1] + 18, BAK + 14, 1.15);
    satt(S.halsduk(V(-74, 0, 0), V(74, 0, 0), { s: 9, h: 24 }), fo.x, 508, BAK + 6, 1);
    hang(6, 1.9, (i) => S.medaljer([{ x: 0, y: 0, z: 0, ned: [14, 17, 13, 18, 14, 16][i], R: 5.6, vrid: (i % 3 - 1) * 0.08 }]), -4, 8);
    P.traverse((x) => { if (x.isMesh && x.material.map && x.material.metalness > 0.3) { x.material.metalness = 0.25; x.material.color.setRGB(1.5, 1.4, 1.3); } }); // (bronset skulle annars bara spegla mörkret i rummet)
  }
  if (namn === 'tips') {
    // Tipset fyller år: ballonger i hinken, 1 X 2 över tavlan, vimplar längs räcket, och kokarden på porten
    satt(S.ballonger([[-12, 47, 1, '#c8491f'], [11, 52, 3, '#f3e8d0'], [0, 35, 8, '#22222a']]), hi.x, 46, hi.z, 1.55);
    satt(S.tipsgirlang(ramen(4, 1.6, 2), { s: 2.4 }), T.x, ramY + 5, BAK + 17, 1.6);
    satt(S.kokard(), dorr[0], dorr[1] + 2, BAK + 15, 1.2);
    hang(8, 2.3, (i) => S.vimplar(en(5), { s: 0.3, h: 10, farger: [['#c8491f', '#f3e8d0', '#33333c'][i % 3]] }), -2, 9);
  }
  if (namn === 'fars') {
    const SL = [3, 1, 5, 6, 3, 1];
    // Ett metspö i hinken, med flötet nere i den, slipsarna på räcket och papperskjortan på porten
    const spo = [V(17, 14, -6), V(23, 70, -8), V(23, 124, -7), V(11, 160, -3), V(-9, 164, 2), V(-15, 158, 3)].map((p) => p.add(V(hi.x, 0, hi.z))); const k = new THREE.CatmullRomCurve3(spo);
    for (let i = 0; i < 7; i++) { const q = []; for (let j = 0; j <= 8; j++) q.push(k.getPointAt((i + j / 8) / 7)); nat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 12, 2.3 - i * 0.26, 8), yt(i % 2 ? '#b98a45' : '#c99a52', 0.45, { clearcoat: 0.5 }), P); const n = nat(new THREE.SphereGeometry(2.8 - i * 0.3, 10, 8), yt('#8a5f2a', 0.5), P); n.position.copy(q[8]); }
    const t = spo[5]; const m = V(t.x, 68, t.z); nat(new THREE.CylinderGeometry(0.16, 0.16, t.y - 44, 4), yt('#e8e6dc', 0.5), P).position.set(t.x, (t.y + 44) / 2, t.z);
    nat(new THREE.SphereGeometry(5, 18, 9, 0, 6.3, 0, Math.PI / 2), yt('#c2181f', 0.25, { clearcoat: 1 }), P).position.copy(m); nat(new THREE.SphereGeometry(5, 18, 9, 0, 6.3, Math.PI / 2, Math.PI / 2), yt('#f2efe6', 0.25, { clearcoat: 1 }), P).position.copy(m); nat(new THREE.CylinderGeometry(0.7, 0.7, 19, 8), yt('#c2181f', 0.4), P).position.copy(m);
    satt(S.pappskjorta({ b: 38 }), dorr[0], dorr[1] + 6, BAK + 14, 1.25);
    hang(6, 1.5, (i) => S.slipsar([{ x: 0, y: 0, z: 0, ned: 2.2, l: [38, 41, 37, 42, 39, 40][i], sort: SL[i], vrid: (i % 3 - 1) * 0.3 }]), 2, 11);
  }
  return { ljus, grupp: P };
}
