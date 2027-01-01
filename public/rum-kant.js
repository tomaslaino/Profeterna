// Mjuka kanter där grafikkortet inte får jämna ut dem själv (PowerVR i Pixel 10, kantutjamning i rum.js). Där hade gänget
// trappsteg längs håret, armarna och bordskanten, som kröp när det rörde sig. Här görs det efteråt: den färdiga bilden i
// duken kopieras till en textur och ritas tillbaka en gång, och bara längs kanterna hämtas färgen en bit från mitten av
// bildpunkten, så långt som kanten lutar just där. Allt annat blir exakt som det var. Ingen ny scen, inga nya
// grafikprogram till gänget, och inga prover per bildpunkt som drivrutinen måste klara.
//
//   kantmjuk(THREE, r) → () => …   ropas när allt är ritat i duken (r: renderaren). Duken får ha genomskinlig botten.
//
// Sättet är det som brukar heta FXAA: kanten hittas på skillnaden i ljushet mot grannarna, och man går längs den åt båda
// hållen för att se var på trappsteget man står.

const VERT = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = `
precision highp float;
uniform sampler2D uBild; uniform vec2 uPx;
// (genomskinligheten räknas med: en mörk jacka mot den tomma duken är också en kant)
float ljus(vec4 c) { return dot(c.rgb, vec3(0.299, 0.587, 0.114)) + 0.6 * c.a; }
float L(vec2 p) { return ljus(textureLod(uBild, p, 0.0)); }
const float STEG[8] = float[8](1.0, 1.5, 2.0, 2.0, 2.0, 2.0, 4.0, 8.0);
void main() {
  vec2 p = gl_FragCoord.xy * uPx;
  vec4 c = textureLod(uBild, p, 0.0);
  float m = ljus(c);
  float n = L(p + vec2(0.0, uPx.y)); float s = L(p - vec2(0.0, uPx.y));
  float o = L(p + vec2(uPx.x, 0.0)); float v = L(p - vec2(uPx.x, 0.0));
  float hog = max(m, max(max(n, s), max(o, v))); float lag = min(m, min(min(n, s), min(o, v)));
  float spann = hog - lag;
  // (målade mönster och hår är kanter de också, men svagare: de ska vara kvar)
  if (spann < max(0.05, 0.11 * hog)) { gl_FragColor = c; return; }
  float no = L(p + uPx); float sv = L(p - uPx);
  float nv = L(p + vec2(-uPx.x, uPx.y)); float so = L(p + vec2(uPx.x, -uPx.y));
  // enstaka prickar, mindre än en bildpunkt
  float prick = smoothstep(0.0, 1.0, clamp(abs((2.0 * (n + s + o + v) + no + nv + so + sv) / 12.0 - m) / spann, 0.0, 1.0));
  prick = prick * prick * 0.6;
  float vag = abs(nv + sv - 2.0 * v) + 2.0 * abs(n + s - 2.0 * m) + abs(no + so - 2.0 * o);
  float lod = abs(nv + no - 2.0 * n) + 2.0 * abs(v + o - 2.0 * m) + abs(sv + so - 2.0 * s);
  bool liggande = vag >= lod;
  float a = liggande ? s : v; float b = liggande ? n : o;
  float ga = a - m; float gb = b - m; bool mot = abs(ga) >= abs(gb);
  float steg = (liggande ? uPx.y : uPx.x) * (mot ? -1.0 : 1.0);
  float mitt = 0.5 * ((mot ? a : b) + m); float grad = 0.25 * max(abs(ga), abs(gb));
  // (längs kanten, mitt emellan de två raderna)
  vec2 k = p; if (liggande) k.y += 0.5 * steg; else k.x += 0.5 * steg;
  vec2 d = liggande ? vec2(uPx.x, 0.0) : vec2(0.0, uPx.y);
  vec2 p1 = k; vec2 p2 = k; float e1 = 0.0; float e2 = 0.0; bool k1 = false; bool k2 = false;
  for (int i = 0; i < 8; i++) {
    if (!k1) { p1 -= d * STEG[i]; e1 = L(p1) - mitt; k1 = abs(e1) >= grad; }
    if (!k2) { p2 += d * STEG[i]; e2 = L(p2) - mitt; k2 = abs(e2) >= grad; }
    if (k1 && k2) break;
  }
  float l1 = liggande ? p.x - p1.x : p.y - p1.y; float l2 = liggande ? p2.x - p.x : p2.y - p.y;
  float e = l1 < l2 ? e1 : e2;
  float bort = (e < 0.0) != (m - mitt < 0.0) ? 0.5 - min(l1, l2) / (l1 + l2) : 0.0;
  bort = max(bort, prick);
  if (liggande) p.y += bort * steg; else p.x += bort * steg;
  gl_FragColor = textureLod(uBild, p, 0.0);
}`;

export function kantmjuk(THREE, r) {
  const u = { uBild: { value: null }, uPx: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const yta = new THREE.Mesh(geo, mat); yta.frustumCulled = false; const scen = new THREE.Scene(); scen.add(yta); scen.matrixWorldAutoUpdate = false;
  const kam = new THREE.Camera(); const noll = new THREE.Vector2(); let bild = null;
  return () => {
    const { width: w, height: h } = r.domElement; if (w < 2 || h < 2 || r.getRenderTarget()) return;
    if (!bild || bild.image.width !== w || bild.image.height !== h) {
      if (bild) bild.dispose();
      bild = new THREE.FramebufferTexture(w, h); bild.minFilter = bild.magFilter = THREE.LinearFilter; u.uBild.value = bild; u.uPx.value.set(1 / w, 1 / h);
    }
    r.copyFramebufferToTexture(noll, bild);
    r.render(scen, kam);
  };
}
