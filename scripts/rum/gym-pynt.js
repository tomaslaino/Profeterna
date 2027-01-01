// Högtidspyntet i gymmet AK Tretton, i den bakade bilden (gym.html): samma saker som i affären (public/rum-pynt.js)
// och några som bara finns här. SKISS: typ 'a' granen i hinken, 'b' ljusen, 'c' skivgranen.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { svarv, trapphuset } from '/rum-gym-lokal.js';
import { pyntSaker } from '/rum-pynt.js';

// → { ljus: [[x, y, z, färg, styrka]] }: det som lyser i pyntet och ger ljus åt rummet
export function pynta(kit, { THREE }, { MATT }, typ) {
  const { grupp, V } = kit; const { BAK } = MATT; const ljus = [];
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
  const trad = (pts, rad, m, p = P, n = 120) => nat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, rad, 6), m, p);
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
  // lampor i spiral runt en kon, och glitter längs en kurva
  const spiral = (h0, h1, r0, r1, varv, n) => Array.from({ length: n }, (x, i) => { const u = i / (n - 1); const a = u * varv * 2 * Math.PI; const r = r0 + (r1 - r0) * u; return V(Math.cos(a) * r, h0 + (h1 - h0) * u, Math.sin(a) * r); });
  function glitter(pts, rad, c, p = P) {
    const k = new THREE.CatmullRomCurve3(pts); const L = k.getLength(); const pos = []; const n = Math.round(L * 9);
    for (let i = 0; i < n; i++) { const b = k.getPointAt(R()); const d = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); const t = b.clone().addScaledVector(d, rad * (0.7 + 0.5 * R())); const s = V(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize().multiplyScalar(0.34); pos.push(b.x - s.x, b.y - s.y, b.z - s.z, b.x + s.x, b.y + s.y, b.z + s.z, t.x, t.y, t.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); nat(g, yt(c, 0.28, { metalness: 0.55, side: THREE.DoubleSide }), p);
  }
  const T = MATT.tavla; const ramY = T.y + T.h / 2 + 11; const ramX = T.w / 2 + 11; const fo = MATT.fonster;

  if (typ === 'a') {
    // Granen står i hinken under röret som läcker, lite på sned, och får sitt vatten därifrån
    const h = 128; const { g, ut } = gran(h, 46); g.position.set(MATT.hink.x, 42, MATT.hink.z); g.rotation.z = 0.045; P.add(g);
    const fram = ut.filter((p) => p.z > -6 && p.y < h * 0.85); kulor(fram.filter((p, i) => i % 5 === 0).map((p) => p.clone().add(V(0, -4, 1))), 3.3, yt('#b3121d', 0.14, { clearcoat: 1, metalness: 0.3 }), g, true); kulor(fram.filter((p, i) => i % 5 === 2).map((p) => p.clone().add(V(0, -4, 1))), 2.9, yt('#d9b04a', 0.22, { metalness: 1 }), g, true);
    kulor(ut.filter((p, i) => i % 2 === 1).map((p) => p.clone().multiply(V(0.94, 1, 0.94)).add(V(0, 2, 0))), 1.15, lampan('#ffcf86', 9), g);
    const st = nat(stjarnform(9, 4, 2), yt('#e3b94e', 0.25, { metalness: 0.9, emissive: '#7a5210', emissiveIntensity: 0.8 }), g); st.position.y = h + 5;
    ljus.push([MATT.hink.x - 20, 110, MATT.hink.z + 46, '#ffb45e', 5200]);
    satt(S.stjarna({ R: 27, r: 11.8, d: 11, snore: 30 }), fo.x, fo.y - 2, BAK + 30, 1, { sken: 0.5 }); ljus.push([fo.x, fo.y, BAK + 60, '#ff7a3a', 4200]);
    satt(S.krans({ R: 17 }), (MATT.trappa.x0 + MATT.trappa.x1) / 2, MATT.trappa.topp + 128, BAK + 15, 1.15);
  }
  if (typ === 'b') {
    // Ljusen: girlangen över tavlan och längs räcket, och ljusstaken i fönstret
    satt(S.girlang([-1, -0.5, 0, 0.5, 1].map((q) => V(q * ramX / 1.5, 0, 0)), { s: 9, tjock: 6 }), T.x, ramY - 1, BAK + 19, 1.5);
    const H = trapphuset(MATT); const TR = MATT.trappa; const xr = H.X - 4.5; const y = (d) => (d <= TR.plan ? TR.topp : TR.topp - ((d - TR.plan) / TR.djup) * H.h) + 92; const fot = H.fot - 10; const kr = [V(xr + 4, y(8), BAK + 8), V(xr + 4, y(TR.plan), BAK + TR.plan)]; for (let i = 1; i <= 5; i++) { const d = TR.plan + ((fot - TR.plan) * i) / 5; kr.push(V(xr + 4, y(d), BAK + d)); }
    satt(S.girlang(kr.map((p) => p.clone().divideScalar(1.3)), { s: 7, tjock: 5, utan: [0, 1, 2, 3, 4, 5] }), 0, 0, 0, 1.3);
    satt(S.ljusstake(), fo.x, fo.y - 37 - 9.6, BAK + 15, 2.1); ljus.push([fo.x, fo.y, BAK + 50, '#ffb35e', 4200]);
    for (const q of [-0.7, 0, 0.7]) ljus.push([T.x + q * ramX, ramY - 8, BAK + 60, '#ffb964', 2600]); for (const i of [1, 3, 5]) ljus.push([kr[i].x + 40, kr[i].y - 10, kr[i].z, '#ffb964', 2200]);
  }
  if (typ === 'c') {
    // Skivgranen: lösa skivor på varandra på en stång, störst nederst, med glitter, lampor och en stjärna överst
    const g = new THREE.Group(); g.position.set(584, 0, BAK + 52); P.add(g); const farg = [yt('#2f5d3c', 0.5), yt('#3a6c47', 0.5)]; let yy = 0.5; let i = 0;
    for (const rad of [45, 45, 40, 40, 35, 35, 30, 30, 25, 25, 20, 20, 15, 15, 10.5]) { const t = 9.4; const q = nat(svarv(THREE, [[3, t], [rad * 0.62, t * 0.86], [rad * 0.68, t], [rad * 0.95, t], [rad, t * 0.78], [rad, t * 0.22], [rad * 0.95, 0], [3, 0]], 72), farg[i++ % 2], g); q.position.y = yy; yy += t + 0.3; }
    nat(new THREE.CylinderGeometry(2.6, 2.6, yy + 9, 18).translate(0, (yy + 9) / 2, 0), yt('#cfd2d0', 0.2, { metalness: 1 }), g);
    const st = nat(stjarnform(11, 4.9, 2.4), yt('#e3b94e', 0.25, { metalness: 0.9, emissive: '#7a5210', emissiveIntensity: 0.8 }), g); st.position.y = yy + 15;
    glitter(spiral(14, yy - 8, 48, 14, 4.2, 90), 4.8, '#e9e6da', g);
    const l = spiral(8, yy - 4, 48.5, 13.5, 6.3, 74); kulor(l, 1.35, lampan('#ffcf86', 9), g); trad(l, 0.35, yt('#15301f', 0.6), g, 400);
    ljus.push([584 - 10, 90, BAK + 130, '#ffb45e', 5200]);
    // glittret i bågar över tavlan
    const b = []; const N = 4; for (let k = 0; k < N; k++) for (let j = k ? 1 : 0; j <= 12; j++) { const t = j / 12; b.push(V(T.x - ramX + ((k + t) / N) * 2 * ramX, ramY - 2 - 4 * 17 * t * (1 - t), BAK + 18)); } glitter(b, 7.5, '#e9e6da');
    // tomteluvan på Jesse Ventura
    const A = MATT.ventura; const L = new THREE.Group(); L.position.set(A.x + LUVA[0], A.y + LUVA[1], BAK + 5); L.rotation.z = LUVA[2]; L.scale.setScalar(LUVA[3]); P.add(L);
    const k = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.5, 8, 1), V(3, 16, 1.5), V(9, 17, 2), V(14, 11, 2.5)]); const rr = new THREE.TubeGeometry(k, 40, 1, 24); const pp = rr.attributes.position; const fr = []; for (let s = 0; s <= 40; s++) fr.push(k.getPointAt(s / 40)); for (let n = 0; n < pp.count; n++) { const s = Math.floor(n / 25); const c = fr[s]; const w = 8.4 * (1 - s / 40) ** 0.8 + 0.7; pp.setXYZ(n, c.x + (pp.getX(n) - c.x) * w, c.y + (pp.getY(n) - c.y) * w, c.z + (pp.getZ(n) - c.z) * w * 0.5); } rr.computeVertexNormals(); nat(rr, yt('#a8141c', 0.9), L);
    const pals = yt('#efebe0', 1); nat(new THREE.TorusGeometry(8.2, 2.5, 12, 40).rotateX(Math.PI / 2).scale(1, 1, 0.55), pals, L); nat(new THREE.SphereGeometry(3.1, 16, 12).translate(14, 10, 2.5), pals, L);
  }
  return { ljus };
}
const LUVA = [-5, 36, -0.08, 1.3];
