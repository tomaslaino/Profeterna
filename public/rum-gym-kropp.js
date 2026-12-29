// Kropparna i gymmet (rum-gym.js). Figurerna är byggda för affären (build i rum-3d.js), där de sitter vid disken och syns
// framifrån. Här går de runt, böjer sig och ligger ner, och då syns det som aldrig syns där: bakhuvudet, sidan av
// skägget, lederna och in i byxbenen. Det här görs i ordning på varje figur innan den ritas första gången.
//
//   kropp(v)               v: verkstaden i rum-3d.js
//     huvudet(g, F, band)  håret tätt och utan gnister, skägget mjukt avslutat vid käken, glasögonen och pannbandet
//                          (band: materialet, eller inget) formade efter huvudet
//     lem(len, r0, r1, fran)  arm eller ben som smalnar av från r0 till r1 mot den ände som ligger åt +y (place), så att
//                          leden inte syns som en skarv. fran: var den börjar (0: i leden, 0.5: halvvägs; null: i leden
//                          men utan egen kula, för den som sitter i den andras: två kulor i varandra flimrar)
//     byxben(th, r)        shortsens ben från höften (0) och neråt (+y), slutet nertill så att man inte ser in i det
//     sommen(g)            tar bort skarven mitt på tröjan
//     balte(F, m, krom)    lyftbältet med spänne

export function kropp(v) {
  const { THREE, mergeGeometries } = v;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const nat = (g, m, p) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };

  // ---------- huvudets yta ----------

  // Hur långt ut huvudet når åt varje håll, med hår och mössa: ett rutnät runt huvudets mitt (a: varvet runt från
  // ansiktet, th: från hjässan).
  const NA = 64; const NT = 36;
  function ytan(delar) {
    const R = new Float32Array(NA * (NT + 1)); const p = V(0, 0, 0);
    const med = (x) => {
      const q = x.geometry.attributes.position; x.updateMatrix();
      for (let i = 0; i < q.count; i++) {
        p.fromBufferAttribute(q, i).applyMatrix4(x.matrix); const r = p.length(); if (r < 1) continue;
        const a = ((Math.atan2(p.x, p.z) / (2 * Math.PI)) + 1) % 1; const k = (Math.round(a * NA) % NA) + NA * Math.round((Math.acos(p.y / r) / Math.PI) * NT);
        if (r > R[k]) R[k] = r;
      }
    };
    const fyll = () => { for (let varv = 0; varv < 4; varv++) for (let t = 0; t <= NT; t++) for (let a = 0; a < NA; a++) if (!R[a + NA * t]) { let s = 0; let n = 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = t + y; if (w < 0 || w > NT) continue; const q = R[((a + x + NA) % NA) + NA * w]; if (q) { s += q; n++; } } if (n) R[a + NA * t] = s / n; } };
    for (const x of delar) med(x);
    fyll();
    const radie = (a, th) => {
      const x = (((a / (2 * Math.PI)) % 1) + 1) % 1 * NA; const y = Math.min(NT - 1e-4, Math.max(0, (th / Math.PI) * NT)); const i = Math.floor(x); const j = Math.floor(y); const f = x - i; const h = y - j;
      const q = (m, n) => R[(m % NA) + NA * n]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h;
    };
    const rikt = (a, th) => V(Math.sin(th) * Math.sin(a), Math.cos(th), Math.sin(th) * Math.cos(a));
    // (ut: hur långt utanpå ytan; slät: medel av det som ligger intill, så att fårorna i håret inte följer med)
    const punkt = (a, th, ut = 0, slat = 0.07) => { let r = 0; for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) r += radie(a + x * slat, th + y * slat); return rikt(a, th).multiplyScalar(r / 5 + ut); };
    // (det yttersta häromkring: för det som ska ligga utanpå allt)
    const ytterst = (a, th) => { let r = 0; for (const x of [-0.1, -0.05, 0, 0.05, 0.1]) for (const y of [-0.09, 0, 0.09]) r = Math.max(r, radie(a + x, th + y)); return r; };
    return { punkt, ytterst, med: (x) => { med(x); fyll(); } };
  }

  // ---------- pannbandet ----------

  // Frotté som sitter åt: över pannan, över öronen och lite lägre bak, utanpå håret.
  function pannband(Y, P, m, hc) {
    const N = 72; const H = 5.6; const RAD = [[-1, 0.1], [-0.94, 1.5], [-0.6, 2.4], [0, 2.7], [0.6, 2.4], [0.94, 1.5], [1, 0.1]];
    const pos = []; const uv = []; const ix = []; const M = RAD.length;
    const rader = RAD.map(([h]) => Array.from({ length: N }, (_, i) => {
      const a = (i / N) * 2 * Math.PI; let th = 1.1;
      // (där ytan skär bandets plan, som lutar bakåt)
      for (let k = 0; k < 9; k++) { const p = Y.punkt(a, th); const y = P.ry * 0.4 + (p.z - P.rz) * 0.13 + h * H; th += (p.y - y) / Math.max(30, p.length()); }
      return [a, th, Y.ytterst(a, th) - 0.6];
    }));
    // (resåren spänner över gropar: varje rad jämnas ut runt huvudet, men aldrig innanför det)
    for (const r of rader) { const f = r.map((x) => x[2]); const s = f.map((_, i) => { let q = 0; for (let k = -4; k <= 4; k++) q += f[(i + k + N) % N]; return Math.max(q / 9, f[i] - 0.4); }); r.forEach((x, i) => { x[2] = (s[(i + N - 1) % N] + 2 * s[i] + s[(i + 1) % N]) / 4; }); }
    rader.forEach((r, j) => r.forEach(([a, th, l]) => { const q = l + RAD[j][1]; pos.push(Math.sin(th) * Math.sin(a) * q, Math.cos(th) * q, Math.sin(th) * Math.cos(a) * q); uv.push((a / (2 * Math.PI)) * 14, RAD[j][0] * 0.5); }));
    for (let j = 0; j < M - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i; const b = j * N + ((i + 1) % N); ix.push(a, b, a + N, b, b + N, a + N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    return nat(g, m, hc);
  }

  // ---------- glasögonen ----------

  // Uppskjutna i håret eller på mössan: glasen ligger mot ytan och skalmarna följer den ner mot öronen.
  function glasogon(Y, P, gl, hc) {
    const m = gl.children[0].material; m.roughness = 0.55; const p0 = gl.position; const th = Math.atan2(p0.z, p0.y) - 0.07;
    const w = P.rx * 0.62; const h = P.ry * 0.2; const da = Math.atan2(w * 0.58, Y.punkt(0, th).z);
    const g = new THREE.Group(); hc.add(g);
    const X = V(0, 0, 0); const up = V(0, 0, 0); const mat4 = new THREE.Matrix4();
    // (ytans lutning ur punkter en bit bort åt varje håll: där glaset tar i)
    const pa = (x, a, t, ut) => {
      const e = 0.17; const c = Y.punkt(a, t, 0, 0.1); X.copy(Y.punkt(a + e, t, 0, 0.1)).sub(Y.punkt(a - e, t, 0, 0.1)); up.copy(Y.punkt(a, t - e, 0, 0.1)).sub(Y.punkt(a, t + e, 0, 0.1));
      // (glasens överkant ligger vågrätt)
      const n = V(0, 0, 0).crossVectors(X, up).normalize(); X.set(n.z, 0, -n.x).normalize(); up.crossVectors(n, X); x.quaternion.setFromRotationMatrix(mat4.makeBasis(X, up, n)); x.position.copy(c).addScaledVector(n, ut); return x;
    };
    const gangor = [];
    for (const s of [-1, 1]) {
      const l = pa(nat(new v.RoundedBoxGeometry(w, h, 3, 3, 1.45), m, g), s * da, th, 2.3); l.updateMatrix();
      gangor.push(V(s * w * 0.47, h * 0.18, 0).applyMatrix4(l.matrix));
      // skalmen, från glasets hörn till örat
      const a0 = Math.atan2(gangor.at(-1).x, gangor.at(-1).z); const t0 = Math.acos(gangor.at(-1).y / gangor.at(-1).length());
      const pt = [gangor.at(-1)]; for (let i = 1; i <= 7; i++) { const u = i / 7; pt.push(Y.punkt(a0 + (s * 1.62 - a0) * u, t0 + (1.36 - t0) * u ** 1.7, 0.9, 0.12)); }
      nat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 20, 0.95, 6), m, g);
    }
    // bryggan
    const [A, B] = [-1, 1].map((s) => { const l = g.children[s < 0 ? 0 : 2]; return V(-s * w * 0.46, h * 0.16, 0.2).applyMatrix4(l.matrix); });
    const mitt = A.clone().add(B).multiplyScalar(0.5); mitt.z += 0.8; mitt.y += 0.4;
    nat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, mitt, B]), 8, 1.25, 6), m, g);
    gl.parent.remove(gl);
    return g;
  }

  // ---------- håret och skägget ----------

  // Huden går en bit in under håret, annars lyser den igenom i de djupaste fårorna i nacken.
  function under(hud, har) {
    const p = har.geometry.attributes.position; const uv = har.geometry.attributes.uv; const kant = new Float32Array(NA).fill(9);
    for (let i = 0; i < p.count; i++) if (uv.getY(i) < 1e-4) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const a = Math.round((((Math.atan2(x, z) / (2 * Math.PI)) + 1) % 1) * NA) % NA; kant[a] = Math.min(kant[a], Math.acos(y / Math.hypot(x, y, z))); }
    const q = hud.geometry.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; const a = Math.round((((Math.atan2(x, z) / (2 * Math.PI)) + 1) % 1) * NA); const l = Math.hypot(x, y, z);
      const k = Math.min(kant[(a + NA - 1) % NA], kant[a % NA], kant[(a + 1) % NA]); const f = Math.min(1, Math.max(0, (k - 0.045 - Math.acos(y / l)) / 0.06)); if (f) q.setXYZ(i, x * (1 - 0.05 * f), y * (1 - 0.05 * f), z * (1 - 0.05 * f));
    }
    q.needsUpdate = true;
  }
  // Fårorna är mindre än en bildpunkt härifrån, och lacken i dem speglade lysrören som gnister. Bilden av fårorna får
  // mindre upplagor att läsa ur på håll, lacken är mattare, och där ytan ändå vänder sig från punkt till punkt är den
  // sträv (sprid).
  const SPRID = `
    { vec3 hx = dFdx( normal ), hy = dFdy( normal ); roughnessFactor = min( 1.0, sqrt( roughnessFactor * roughnessFactor + min( 0.5, 0.6 * ( dot( hx, hx ) + dot( hy, hy ) ) ) ) ); }`;
  function harets(m) {
    const t = m.normalMap; if (t) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; }
    Object.assign(m, { roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.42, envMapIntensity: 0.55, bumpScale: 1 });
    const fore = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { fore(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>', `${SPRID}\n#include <clearcoat_normal_fragment_begin>`); };
    m.customProgramCacheKey = () => 'gymhar';
  }
  // Ansiktets bild och skägget ligger på framsidan av huvudet och slutade i ett rakt lodrätt streck vid örat. Här följer
  // kanten käken från örat ner mot halsen, i korta strån.
  function kaken(m, P, mjukt) {
    const fore = m.onBeforeCompile; const nyckel = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      fore(sh, r); sh.uniforms.uHuv = { value: V(P.rx, P.ry, P.rz) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uHuv; varying vec3 vHuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHuv = position / uHuv;');
      const i = sh.fragmentShader.indexOf('#include <alphamap_fragment>'); if (i < 0) return;
      sh.fragmentShader = `varying vec3 vHuv;\nfloat strn( float x ) { return fract( sin( x * 91.7 ) * 4375.85 ); }\n${sh.fragmentShader.slice(0, i)}
        { float ny = -vHuv.y; float rad = ny * 46.0 + vHuv.z * 9.0; float s = mix( strn( floor( rad ) ), strn( floor( rad * 2.3 ) + 7.0 ), 0.45 );
          float kant = mix( 0.02, 0.4, smoothstep( 0.12, 1.0, ny ) ) + ( s - 0.5 ) * 0.12 * smoothstep( 0.0, 0.2, ny );
          diffuseColor.a *= smoothstep( 0.0, ${mjukt.toFixed(3)}, vHuv.z - kant ); }
        ${sh.fragmentShader.slice(i)}`;
    };
    m.customProgramCacheKey = () => `${nyckel}kaken${mjukt}`;
  }

  function huvudet(g, F, band) {
    const { hc } = g; const P = F.head; const hud = hc.children[0]; const har = hc.children.find((x) => x.isMesh && x.material.normalMap && x.material.normalMapType === THREE.ObjectSpaceNormalMap);
    const gl = hc.children.find((x) => x.isGroup && x !== g.earPen && x.children.length === 5 && x.children.every((y) => y.isMesh));
    if (har) { under(hud, har); harets(har.material); }
    if (F.key !== 'dl') kaken(g.face.material, P, 0.11);
    if (g.skagg) kaken(g.skagg.material, P, 0.03);
    if (!band && !gl) return;
    // (allt som är tätt mot huvudet: huden, håret och mössan, men inte tofsen, näsan, öronen och pennan)
    const tofs = hc.userData.tofs; const Y = ytan(hc.children.filter((x) => x.isMesh && x !== tofs && x !== g.face && x !== g.skagg && x.geometry.type !== 'SphereGeometry' || x === hud));
    if (band) Y.med(pannband(Y, P, band, hc));
    if (gl) glasogon(Y, P, gl, hc);
  }

  // ---------- armarna och benen ----------

  const varv = (p, seg = 28) => { const g = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(Math.max(0, a), b)), seg); return g; };
  function lem(len, r0, r1, fran = 0) {
    const p = []; const y0 = -len / 2; const y1 = len / 2; const N = 7;
    if (fran) p.push([0, y0 + len * fran], [r1 + (r0 - r1) * 0.4, y0 + len * fran + 0.01]);
    else { if (fran == null) p.push([r0, y0]); else for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; p.push([r0 * Math.sin(a), y0 - r0 * Math.cos(a)]); } if (r0 !== r1) for (const [u, k] of [[0.12, 0.96], [0.28, 0.72], [0.46, 0.34], [0.64, 0.08], [0.78, 0]]) p.push([r1 + (r0 - r1) * k, y0 + len * u]); }
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; p.push([r1 * Math.cos(a), y1 + r1 * Math.sin(a)]); }
    return varv(p);
  }
  function byxben(th, r) {
    const p = []; const R = r * 1.58; const N = 6;
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; p.push([R * Math.sin(a), -R * Math.cos(a)]); }
    const ner = th * 0.7; p.push([r * 1.55, ner * 0.5], [r * 1.47, ner - 1.2], [r * 1.44, ner - 0.3], [r * 1.36, ner], [r * 1.24, ner - 0.4], [r * 0.95, ner - 2.6]);
    return varv(p, 32);
  }
  function sommen(g) {
    const q = g.chest.children[0].geometry; const n = q.attributes.normal; const M = 10; const sist = n.count - M; const a = V(0, 0, 0); const b = V(0, 0, 0);
    if (n.count % M) return;
    for (let j = 0; j < M; j++) { a.fromBufferAttribute(n, j).add(b.fromBufferAttribute(n, sist + j)).normalize(); n.setXYZ(j, a.x, a.y, a.z); n.setXYZ(sist + j, a.x, a.y, a.z); }
    n.needsUpdate = true;
  }

  // ---------- bältet ----------

  function balte(F, m, krom, p) {
    const r = F.w * 0.9 + 2.5; const [y0, y1] = [9, 25]; const z = (F.depth / F.w) * 1.03;
    const b = nat(varv([[r - 4, y0], [r - 0.9, y0 + 0.1], [r - 0.2, y0 + 0.9], [r, y0 + 2], [r, y1 - 2], [r - 0.2, y1 - 0.9], [r - 0.9, y1 - 0.1], [r - 4, y1]], 56), m, p); b.scale.z = z;
    // spännet: en ram med två tenar
    const f = new THREE.Shape(); const ruta = (s, w, h, q) => { s.moveTo(-w + q, -h); s.lineTo(w - q, -h); s.quadraticCurveTo(w, -h, w, -h + q); s.lineTo(w, h - q); s.quadraticCurveTo(w, h, w - q, h); s.lineTo(-w + q, h); s.quadraticCurveTo(-w, h, -w, h - q); s.lineTo(-w, -h + q); s.quadraticCurveTo(-w, -h, -w + q, -h); return s; };
    ruta(f, 9.5, 9.6, 2); f.holes.push(ruta(new THREE.Path(), 6.6, 6.7, 1)); const g = [new THREE.ExtrudeGeometry(f, { depth: 1.6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2, curveSegments: 4 })];
    for (const s of [-1, 1]) g.push(new THREE.CylinderGeometry(0.75, 0.75, 16, 8).toNonIndexed().rotateZ(Math.PI / 2).translate(0, s * 3, 1.7));
    const s = nat(mergeGeometries(g.map((x) => (x.index ? x.toNonIndexed() : x)), false), krom, p); s.position.set(0, (y0 + y1) / 2, r * z - 0.6); s.castShadow = false;
  }

  return { huvudet, lem, byxben, sommen, balte };
}
