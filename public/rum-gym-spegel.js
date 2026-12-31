// Spegeln i gymmet (rum-gym.js), med en riktig spegelbild.
//
// Rummet som syns i den är en bild räknad i förväg, som resten av gymmet (gym-dator-spegel.webp,
// scripts/rum/gym.mjs): sett ur kameran på andra sidan glaset, med den del av rummet som annars är bakom en. Den läggs på
// rummets ytor, så att den stämmer också när kameran rör sig. Gänget och stängerna ritas en gång till ur samma kamera, i
// en liten bild (rut), och bara när någon av dem syns i glaset. Den lilla bilden har samma toner som skärmen
// (isXRRenderTarget: three.js använder då samma program som till skärmen, i stället för att bygga ett till av varje).
//
//   spegelPlan(THREE, MATT) → { C, R, U, N, w, h, oga(p), kamera(k, p) }: var glaset sitter (MATT.spegel) och kameran bakom det
//   spegeln(v, { MATT, scen, rum, bild, kast }) → { mala(kam, klot, dolj, glesa), fri(f), skiva, k }
//     rum: rummets yta (geometrin i rum-gym-lokal.js); bild: bilden av rummet i spegeln
//     natt(n): hur släckta lamporna är (0–1)
//     mala: innan rummet ritas. klot: [x, y, z, radie], det som kan synas; dolj: det som inte ska med; glesa: varannan bild

const DEG = Math.PI / 180;

export function spegelPlan(THREE, MATT) {
  const S = MATT.spegel; const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((S.lut || 0) * DEG, (S.vr || 0) * DEG, 0, 'YXZ'));
  const C = V(S.x, S.y, MATT.BAK + S.ut); const R = V(1, 0, 0).applyQuaternion(q); const U = V(0, 1, 0).applyQuaternion(q); const N = V(0, 0, 1).applyQuaternion(q);
  const oga = (p) => p.clone().addScaledVector(N, -2 * p.clone().sub(C).dot(N));
  return {
    C, R, U, N, q, w: S.w, h: S.h, oga,
    // Kameran bakom glaset, med glasets fyra kanter som bildens. (Från andra sidan: glasets vänstra kant är bildens högra.)
    kamera(k, p, langt = 2600) {
      const e = oga(p); const d = C.clone().sub(e); const D = d.dot(N); const x = -d.dot(R); const y = d.dot(U);
      k.position.copy(e); k.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R.clone().negate(), U, N.clone().negate())); k.updateMatrixWorld();
      k.projectionMatrix.makePerspective(x - S.w / 2, x + S.w / 2, y + S.h / 2, y - S.h / 2, D, D + langt); k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
      return k;
    },
  };
}

const RUM_VERT = `
uniform mat4 uBak; varying vec4 vB;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vB = uBak * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const RUM_FRAG = `
uniform sampler2D uHel; uniform float uNatt; varying vec4 vB;
void main() {
  vec2 u = vB.xy / vB.w * 0.5 + 0.5; vec2 utanfor = max(abs(u - 0.5) - 0.5, 0.0); u.y = 1.0 - u.y; u = 1.0 - abs(1.0 - abs(u));
  gl_FragColor = vec4(texture2D(uHel, u).rgb * exp(-dot(utanfor, vec2(1.0)) * 12.0) * mix(vec3(1.0), vec3(0.07, 0.088, 0.12), uNatt), 1.0);
  #include <colorspace_fragment>
}`;
const GLAS_VERT = 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }';
// Glaset: spegelbilden en aning grön och mattare, silvret som har släppt längs kanterna, och en spricka i ett hörn där
// bilden hoppar till.
const GLAS_FRAG = `
uniform sampler2D uBild; uniform sampler2D uSmuts; uniform vec2 uRes; uniform float uTackning; uniform float uNatt; varying vec2 u;
void main() {
  vec4 s = texture2D(uSmuts, u);
  float bit = step(0.0, dot(u - vec2(0.80, 0.0), vec2(0.72, -0.62))) * 1.0;
  vec2 q = vec2(1.0 - u.x, u.y) + bit * vec2(0.022, -0.007);
  vec3 c = texture2D(uBild, clamp(q, 0.0, 1.0)).rgb * vec3(0.90, 0.95, 0.91) + vec3(0.010, 0.014, 0.011);
  c = mix(c, s.rgb * mix(vec3(1.0), vec3(0.09, 0.11, 0.15), uNatt), s.a);
  vec2 p = gl_FragCoord.xy / uRes; c *= mix(1.0, 0.6, smoothstep(0.5, 1.05, length((p - vec2(0.5, 0.55)) * vec2(1.0, 1.05)) / 0.72));
  gl_FragColor = vec4(c, uTackning);
}`;

// Det som sitter på glaset: silvret som har släppt, fingrar, damm och sprickan (färg och hur mycket det täcker).
function smutsen(g, W, H) {
  let f = 5417; const R = () => { f = (f * 16807) % 2147483647; return f / 2147483647; };
  g.clearRect(0, 0, W, H);
  const flack = (x, y, r, c, a) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(0.6, `rgba(${c},${a * 0.8})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  // (tätare mot hörnen och nertill)
  for (let i = 0; i < 520; i++) {
    const kant = Math.floor(R() * 4); const t = R(); const inn = (R() ** 3) * W * 0.085; const [x, y] = kant === 0 ? [inn, t * H] : kant === 1 ? [W - inn, t * H] : kant === 2 ? [t * W, H - inn * 1.5] : [t * W, inn * 0.8];
    flack(x, y, 1.5 + R() * W * 0.016, R() < 0.7 ? '34,30,22' : '92,84,62', 0.28 + R() * 0.5);
  }
  for (let i = 0; i < 26; i++) flack(R() * W, R() * H, 1 + R() * 2.4, '38,34,26', 0.5);
  // handen som någon har stött sig med, och ett svep av en trasa
  for (const [x, y, w, h, v, a] of [[0.2, 0.52, 0.016, 0.03, 0.3, 0.05], [0.245, 0.49, 0.015, 0.036, 0.12, 0.05], [0.29, 0.487, 0.015, 0.037, -0.04, 0.05], [0.33, 0.5, 0.014, 0.031, -0.2, 0.045], [0.265, 0.57, 0.07, 0.036, 0, 0.045]]) { g.save(); g.translate(x * W, y * H); g.rotate(v); g.fillStyle = `rgba(214,214,196,${a})`; g.beginPath(); g.ellipse(0, 0, w * W, h * H, 0, 0, 7); g.fill(); g.restore(); }
  g.lineCap = 'round'; for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(220,222,206,${0.008 + R() * 0.012})`; g.lineWidth = W * (0.03 + R() * 0.05); const y = H * R(); g.beginPath(); g.moveTo(W * R() * 0.5, y); g.quadraticCurveTo(W * 0.6, y - H * 0.06, W * (0.6 + 0.4 * R()), y + H * 0.03 * R()); g.stroke(); }
  // sprickan över nedre högra hörnet, med en gren
  const linje = (p, w) => { for (const [dx, c] of [[0, 'rgba(18,20,16,.85)'], [w * 0.9, 'rgba(232,238,220,.55)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * W + dx, (1 - y) * H)); g.stroke(); } };
  linje([[0.8, 0], [0.853, 0.06], [0.9, 0.118], [0.952, 0.175], [1, 0.232]], W * 0.0035); linje([[0.9, 0.118], [0.91, 0.17], [0.895, 0.215]], W * 0.0022); linje([[0.853, 0.06], [0.92, 0.05], [1, 0.062]], W * 0.0022);
}

export function spegeln(v, { MATT, scen, rum, bild, bakM, kast, fram, SB }) {
  const { THREE, r, LATT } = v; const P = spegelPlan(THREE, MATT); const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rut = new THREE.WebGLRenderTarget(8, 8, { samples: LATT ? 2 : 4, generateMipmaps: false, colorSpace: THREE.SRGBColorSpace }); rut.isXRRenderTarget = true; rut.texture.internalFormat = 'RGBA8'; kast.push(rut); // (samma format i bilden som i det som ritas, annars går den inte att kopiera dit)
  const k = new THREE.PerspectiveCamera(); k.matrixAutoUpdate = true;
  // rummet som det ser ut därinne
  const m = new THREE.ShaderMaterial({ vertexShader: RUM_VERT, fragmentShader: RUM_FRAG, toneMapped: false, uniforms: { uHel: { value: bild }, uBak: { value: bakM }, uNatt: { value: 0 } } });
  const inne = new THREE.Group(); inne.visible = false; scen.add(inne);
  const r1 = new THREE.Mesh(rum, m); const r2 = new THREE.Mesh(new THREE.PlaneGeometry(2 * SB, MATT.TAK), m); r2.position.set(0, MATT.TAK / 2, fram); r2.rotation.y = Math.PI; for (const x of [r1, r2]) { x.frustumCulled = false; inne.add(x); } inne.updateMatrixWorld(true);
  // glaset
  const sm = v.canvasTex(LATT ? 256 : 400, LATT ? 490 : 768, smutsen); sm.colorSpace = THREE.NoColorSpace; kast.push(sm);
  const glas = new THREE.ShaderMaterial({ vertexShader: GLAS_VERT, fragmentShader: GLAS_FRAG, toneMapped: false, uniforms: { uBild: { value: rut.texture }, uSmuts: { value: sm }, uRes: { value: new THREE.Vector2(1, 1) }, uTackning: { value: 1 }, uNatt: m.uniforms.uNatt } });
  const skiva = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.h), glas); skiva.position.copy(P.C); skiva.quaternion.copy(P.q); scen.add(skiva); skiva.updateMatrixWorld(true);
  // (glaset en gång till, ovanpå gänget, när de tonas bort framför affischerna: nara i rum-gym-lokal.js)
  const over = new THREE.Mesh(skiva.geometry, new THREE.ShaderMaterial({ vertexShader: GLAS_VERT, fragmentShader: GLAS_FRAG, toneMapped: false, transparent: true, depthWrite: false, uniforms: { ...glas.uniforms, uTackning: { value: 0 } } })); over.position.copy(P.C); over.quaternion.copy(P.q); over.renderOrder = 12; over.visible = false; scen.add(over);
  const fri = (f) => { over.material.uniforms.uTackning.value = f; over.visible = f > 0; };

  const fr = new THREE.Frustum(); const m4 = new THREE.Matrix4(); const kula = new THREE.Sphere(); const sist = V(1e9, 0, 0); let folkSist = true; let nr = 0;
  const glaset = new THREE.Sphere(P.C, Math.hypot(P.w, P.h) / 2);
  const natt = (n) => { m.uniforms.uNatt.value = n; sist.set(1e9, 0, 0); };
  // glesa: varannan bild räcker (en svag enhet)
  function mala(kam, klot, dolj, glesa = false) {
    // (telefonen ser bara en del av rummet i taget)
    if (!fr.setFromProjectionMatrix(m4.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)).intersectsSphere(glaset)) { sist.set(1e9, 0, 0); return false; }
    const H = r.domElement.height; glas.uniforms.uRes.value.set(r.domElement.width, H);
    const px = H / (2 * Math.tan((kam.fov * DEG) / 2) * kam.position.distanceTo(P.C)); const w = Math.max(8, Math.min(LATT ? 420 : 760, Math.round(P.w * px))); const h = Math.round((w * P.h) / P.w);
    const ny = rut.width !== w || rut.height !== h; if (ny) rut.setSize(w, h);
    P.kamera(k, kam.position); fr.setFromProjectionMatrix(m4.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse.copy(k.matrixWorld).invert()));
    const syns = klot.some(([x, y, z, rad]) => { kula.center.set(x, y, z); kula.radius = rad; return fr.intersectsSphere(kula); });
    // (är det tomt i glaset, och var det i förra bilden också, är spegelbilden densamma)
    const lika = !ny && sist.distanceToSquared(kam.position) < 0.01; if (lika && ((!syns && !folkSist) || (glesa && nr++ % 2))) return false;
    sist.copy(kam.position); folkSist = syns;
    dolj = [...dolj, over]; const fore = dolj.map((x) => x.visible); for (const x of dolj) x.visible = false; skiva.visible = false; inne.visible = true;
    r.setRenderTarget(rut); r.render(scen, k); r.setRenderTarget(null);
    inne.visible = false; skiva.visible = true; dolj.forEach((x, i) => { x.visible = fore[i]; });
    return true;
  }
  return { natt, P, k, skiva, rut, mala, fri };
}
