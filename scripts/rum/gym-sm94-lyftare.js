// Lyftaren på affischen från SM i tyngdlyftning 1994 (gym-sm94.js): en man modellerad i formler och fotograferad med en
// kamera underifrån, med hockeyfrilla, mustasch, pannband och stången på raka armar. Räknas i grafikkortet när rummet
// räknas fram. lyftare({ W, H, kam, mal, f, luta, stil, ljus }) → duk med genomskinlig bakgrund.
// stil 'foto': färg. stil 'plan': rött = ljuset 0–1, grönt = ytans nummer × 16, blått = avståndet (för tryckta varianter).
const FS = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uR, uO; uniform vec3 uKam, uMal, uL1, uL2, uF1, uF2, uFy; uniform float uF, uLuta; uniform int uStil; out vec4 ut;
float el(vec3 p, vec3 c, vec3 r) { p -= c; float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-5); }
float rk(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2; vec3 pa = p - a; float y = dot(pa, ba), z = y - l2; vec3 q = pa * l2 - ba * y; float x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }
float sm(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float sx(float a, float b, float k) { return -sm(-a, -b, k); }
float cyl(vec3 p, float x0, float x1, float r, float e) { vec2 d = vec2(length(p.yz) - r + e, abs(p.x - (x0 + x1) * .5) - (x1 - x0) * .5 + e); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
vec2 mi(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
const vec3 STG = vec3(0., 2.02, .0);
vec2 huvud(vec3 p) {
  // nacken bakåt, hakan lite åt sidan
  p -= vec3(0., 1.56, 0.); float c = cos(-.2), s = sin(-.2); p.yz = mat2(c, s, -s, c) * p.yz; c = cos(.16); s = sin(.16); p.xz = mat2(c, s, -s, c) * p.xz; p += vec3(0., 1.56, 0.);
  vec3 q = vec3(abs(p.x), p.yz);
  float sk = el(p, vec3(0., 1.728, .012), vec3(.08, .094, .1)); 
  float h = sm(sk, el(p, vec3(0., 1.648, .05), vec3(.063, .062, .062)), .05);
  h = sm(h, el(q, vec3(.03, 1.612, .078), vec3(.03, .024, .028)), .03);
  h = sm(h, rk(q, vec3(.008, 1.727, .104), vec3(.052, 1.728, .086), .015, .011), .018);
  h = sm(h, el(q, vec3(.05, 1.676, .078), vec3(.026, .02, .026)), .025);
  h = sx(h, -length(q - vec3(.033, 1.704, .127)) + .021, .02);
  h = sm(h, el(q, vec3(.033, 1.702, .092), vec3(.019, .012, .016)), .008);
  h = sm(h, rk(p, vec3(0., 1.718, .108), vec3(0., 1.678, .137), .01, .0165), .013);
  h = sm(h, el(q, vec3(.0165, 1.674, .121), vec3(.0115, .0095, .013)), .008);
  h = sm(h, el(q, vec3(.084, 1.69, .004), vec3(.012, .031, .02)), .01);
  float mun = el(p, vec3(0., 1.6295, .118), vec3(.034, .0155, .036));
  h = sm(h, rk(q, vec3(.0, 1.6085, .1155), vec3(.024, 1.613, .104), .009, .006), .012);
  h = sx(h, -mun, .008);
  vec2 r = vec2(h, 1.);
  r = mi(r, vec2(max(el(p, vec3(0., 1.6385, .093), vec3(.029, .0085, .022)), -abs(p.x) - 1.), 11.));
  r = mi(r, vec2(el(p, vec3(0., 1.6185, .089), vec3(.026, .0065, .022)), 11.));
  r = mi(r, vec2(el(p, vec3(0., 1.6285, .076), vec3(.031, .02, .03)), 12.));
  // hopknipna ögon och ögonbryn
  r = mi(r, vec2(rk(q, vec3(.021, 1.7005, .1085), vec3(.046, 1.6985, .099), .0022, .0018), 12.));
  float st = .0016 * sin(p.x * 420. + sin(p.y * 90.) * 2.);
  r = mi(r, vec2(rk(q, vec3(.013, 1.7305, .1195), vec3(.056, 1.7365, .0945), .0062, .0038) + st * .6, 6.));
  // mustaschen
  float mu = sm(rk(q, vec3(.004, 1.6585, .1335), vec3(.034, 1.6475, .1175), .0118, .0095), rk(q, vec3(.034, 1.6475, .1175), vec3(.047, 1.618, .1), .009, .005), .012);
  r = mi(r, vec2(mu + st, 6.));
  // frillan: kort fram och på sidorna, lång bak
  float har = max(sk - .0155, mix(1.782, 1.69, smoothstep(.07, -.005, p.z)) - p.y);
  har = sm(har, el(p, vec3(0., 1.8, .05), vec3(.066, .034, .054)), .03);
  har = sm(har, max(el(p, vec3(0., 1.62, -.058), vec3(.098, .155, .058)), p.z + .012), .03);
  har += .0032 * sin(p.x * 210. + sin(p.y * 38.) * 1.6) * smoothstep(1.86, 1.7, p.y) + .0022 * sin(atan(p.x, p.z) * 46.);
  r = mi(r, vec2(har * .8, 6.));
  r = mi(r, vec2(max(sk - .0205, abs(p.y - 1.768 + p.z * .1) - .0165) - .003, 10.));
  return r;
}
vec2 karta(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz);
  // bålen
  float b = el(q, vec3(0., 1.31, -.005), vec3(.205, .185, .135));
  b = sm(b, el(q, vec3(.15, 1.27, -.035), vec3(.078, .175, .08)), .05);
  b = sm(b, el(q, vec3(0., 1.1, .012), vec3(.165, .17, .128)), .07);
  b = sm(b, el(q, vec3(0., .95, -.005), vec3(.17, .12, .125)), .06);
  b = sm(b, el(q, vec3(.092, 1.365, .082), vec3(.105, .075, .05)), .022);
  b += .006 * exp(-q.x * q.x * 3500.) * smoothstep(1.24, 1.32, q.y) * smoothstep(.02, .08, p.z);
  b = sm(b, rk(q, vec3(.045, 1.535, -.02), vec3(.18, 1.485, -.02), .052, .062), .05);
  // armarna
  vec3 AX = vec3(.212, 1.468, -.006), AB = vec3(.325, 1.735, .004), HL = vec3(.383, 1.968, -.002);
  float a = sm(el(q, AX + vec3(.012, .02, .004), vec3(.084, .1, .088)), rk(q, AX, AB, .06, .043), .012);
  a = sm(a, rk(q, mix(AX, AB, .42) + vec3(-.02, .012, .02), mix(AX, AB, .78) + vec3(-.012, .005, .012), .045, .031), .009);
  a = sm(a, rk(q, mix(AX, AB, .3) + vec3(.032, -.014, -.018), mix(AX, AB, .72) + vec3(.026, -.012, -.014), .047, .031), .009);
  a = sm(a, rk(q, AB, HL, .042, .0295), .02);
  a = sm(a, rk(q, mix(AB, HL, .16) + vec3(.018, 0., .012), mix(AB, HL, .52) + vec3(.008, 0., .006), .035, .022), .016);
  a = sm(a, rk(q, mix(AB, HL, .1) + vec3(-.016, 0., .012), mix(AB, HL, .45) + vec3(-.01, 0., .004), .031, .022), .016);
  vec3 h = q - vec3(.386, 2.02, 0.);
  float ha = sm(el(h, vec3(0., -.018, -.014), vec3(.052, .04, .03)), rk(h, vec3(-.004, -.052, -.003), vec3(0., -.02, -.004), .031, .036), .02);
  for (int i = 0; i < 4; i++) { float x = -.037 + float(i) * .0245; ha = sm(ha, rk(h, vec3(x, .021, .006), vec3(x, -.006, .0305), .0135, .0125), .007); }
  ha = sm(ha, rk(h, vec3(-.045, -.022, .012), vec3(-.012, -.03, .034), .0135, .0115), .008);
  // benen
  vec3 HO = vec3(.112, .9, 0.), KN = vec3(.235, .5, .06), VR = vec3(.222, .1, -.03);
  float l = rk(q, HO, KN, .118, .062);
  l = sm(l, rk(q, vec3(.19, .8, .035), vec3(.262, .6, .062), .074, .046), .014);
  l = sm(l, rk(q, vec3(.128, .78, .062), vec3(.2, .62, .092), .068, .042), .014);
  l = sm(l, el(q, vec3(.192, .565, .1), vec3(.038, .055, .028)), .016);
  l = sm(l, el(q, vec3(.236, .502, .102), vec3(.034, .04, .024)), .025);
  float v = rk(q, KN, VR, .055, .036);
  v = sm(v, rk(q, vec3(.262, .4, .005), vec3(.25, .27, -.012), .05, .032), .02); v = sm(v, rk(q, vec3(.205, .39, .0), vec3(.212, .25, -.014), .045, .03), .02);
  l = sm(l, v, .025);
  b = sm(b, l, .035);
  b = sm(b, rk(q, vec3(0., 1.49, -.015), vec3(0., 1.62, .012), .068, .06), .035);
  float ab = sm(b, a, .03);
  // linnet är ett eget plagg utanpå kroppen: urringat fram, smala axelband, till mitt på låren
  float ur = max(1.3 + .16 * smoothstep(.03, .1, q.x) * step(0., 1.) + smoothstep(.02, -.06, p.z) * .12, 0.);
  float arm = .118 + .1 * smoothstep(1.42, 1.24, q.y);
  float mask = max(max(q.y - mix(ur, 1.6, smoothstep(.074, .086, q.x)), q.x - arm - step(q.y, 1.0) * 1.), .665 - q.y);
  float linne = max(b - .0055, mask);
  vec2 r = vec2(ab, 1.);
  r = mi(r, vec2(linne, 2.));
  r = mi(r, vec2(max(b - .019, abs(p.y - 1.055 - p.z * .06) - .05) - .003, 3.));
  r = mi(r, vec2(max(length((p - vec3(0., 1.063, .158)) / vec3(1., 1., .5)) - .034, abs(p.z - .163) - .012), 7.));
  r = mi(r, vec2(max(l - .0095, abs(q.y - .505) - .098) - .003, 4.));
  r = mi(r, vec2(max(v - .007, abs(q.y - .15) - .07) - .002, 13.));
  r = mi(r, vec2(max(a - .0065, abs(dot(q - HL, normalize(HL - AB)) + .06) - .038) - .002, 13.));
  r = mi(r, vec2(ha, 1.5));
  float sko = sm(rk(q, vec3(.216, .055, -.075), vec3(.285, .042, .13), .05, .042), rk(q, vec3(.222, .1, -.035), vec3(.25, .07, .05), .05, .04), .03);
  r = mi(r, vec2(max(sko, -q.y), 5.));
  r = mi(r, huvud(p));
  // stången, låsen och skivorna: två stora, en mellan och en liten
  vec3 s = p - STG; s.y += .012 * s.x * s.x; vec3 t = vec3(abs(s.x), s.yz);
  float bo = cyl(t, -.1, .64, .0145, .001); bo = min(bo, cyl(t, .6, .625, .034, .003)); bo = min(bo, cyl(t, .6, 1.02, .025, .002)); bo = min(bo, cyl(t, .802, .835, .046, .004));
  r = mi(r, vec2(bo, 7.));
  float s1 = cyl(t, .628, .684, .225, .007); s1 = sx(s1, -cyl(t, .5, .636, .172, .004), .006); s1 = min(s1, cyl(t, .632, .684, .062, .005));
  r = mi(r, vec2(s1, 8.));
  float s2 = cyl(t, .687, .738, .225, .007); s2 = sx(s2, -cyl(t, .73, .9, .172, .004), .006); s2 = min(s2, cyl(t, .69, .738, .062, .005));
  r = mi(r, vec2(s2, 9.));
  r = mi(r, vec2(cyl(t, .741, .773, .165, .005), 14.)); r = mi(r, vec2(cyl(t, .775, .8, .11, .004), 13.5));
  return r;
}
vec3 nrm(vec3 p) { vec2 e = vec2(.0007, -.0007); return normalize(e.xyy * karta(p + e.xyy).x + e.yyx * karta(p + e.yyx).x + e.yxy * karta(p + e.yxy).x + e.xxx * karta(p + e.xxx).x); }
float skugga(vec3 p, vec3 d) { float t = .012, r = 1.; for (int i = 0; i < 48; i++) { float h = karta(p + d * t).x; r = min(r, 14. * h / t); t += clamp(h, .008, .09); if (r < .01 || t > 2.2) break; } return clamp(r, 0., 1.); }
float ao(vec3 p, vec3 n) { float s = 0., w = 1.; for (int i = 1; i < 6; i++) { float h = .018 * float(i); s += (h - karta(p + n * h).x) * w; w *= .72; } return clamp(1. - 6.5 * s, 0., 1.); }
vec3 farg(float m, vec3 p) {
  float x = p.x, y = p.y;
  if (m < 1.2) return vec3(.66, .36, .23); if (m < 1.8) return vec3(.82, .68, .58);
  if (m < 2.5) { float d = y + x * .75; vec3 c = vec3(.035, .075, .42); if (d > 1.2) c = vec3(.93, .93, .9); if (d > 1.225) c = vec3(.86, .03, .19); if (d > 1.29) c = vec3(.97, .72, .02); if (d > 1.325) c = vec3(.035, .075, .42); if (y < .69) c = vec3(.97, .72, .02); return c; }
  if (m < 3.5) return vec3(.23, .11, .05); if (m < 4.5) return vec3(.06, .06, .08); if (m < 5.5) return y < .03 ? vec3(.1) : vec3(.85, .85, .87);
  if (m < 6.5) return vec3(.16, .085, .035); if (m < 7.5) return vec3(.62, .64, .68); if (m < 8.5) return vec3(.78, .03, .03); if (m < 9.5) return vec3(.78, .03, .03);
  if (m < 10.5) return abs(fract((y - 1.75) * 30.) - .5) < .2 ? vec3(.86, .03, .12) : vec3(.93); if (m < 11.5) return vec3(.9, .86, .76); if (m < 12.5) return vec3(.05, .015, .015);
  if (m < 13.2) return vec3(.92); if (m < 13.7) return vec3(.05, .35, .12); return vec3(.95, .68, .03);
}
void main() {
  vec4 S = vec4(0.);
  vec3 w = normalize(uMal - uKam), u = normalize(cross(w, vec3(sin(uLuta), cos(uLuta), 0.))), v = cross(u, w);
  int A = uStil == 1 ? 1 : 3;
  for (int j = 0; j < A; j++) for (int i = 0; i < A; i++) {
    vec2 f = (gl_FragCoord.xy + uO + (vec2(i, j) + .5) / float(A) - .5) * 2. / uR.y - vec2(uR.x / uR.y, 1.); vec3 d = normalize(f.x * u + f.y * v + uF * w);
    float t = length(uKam - uMal) - 1.7; t = max(t, .2); float m = -1.; float slut = t + 3.6;
    for (int k = 0; k < 150; k++) { vec2 h = karta(uKam + d * t); if (h.x < .0006) { m = h.y; break; } t += h.x * .82; if (t > slut) break; }
    if (m < 0.) continue;
    vec3 p = uKam + d * t, n = nrm(p); vec3 c = farg(m, p); float o = ao(p, n);
    float hud = m < 1.8 ? 1. : 0.; float blank = m > 6.8 && m < 7.5 ? 1. : m > 7.9 ? .35 : hud * .4 + (m > 1.9 && m < 2.6 ? .3 : .08);
    float l1 = dot(n, uL1), l2 = dot(n, uL2); float s1 = skugga(p + n * .002, uL1), s2 = skugga(p + n * .002, uL2);
    float dif = mix(max(l1, 0.), max(l1 * .85 + .15, 0.), hud) * s1; float d2 = max(l2, 0.) * s2;
    vec3 h1 = normalize(uL1 - d), h2 = normalize(uL2 - d); float fr = pow(1. - max(dot(n, -d), 0.), 4.);
    float sp1 = pow(max(dot(n, h1), 0.), mix(22., 90., blank)) * s1, sp2 = pow(max(dot(n, h2), 0.), 26.) * s2;
    if (uStil == 1) { float lj = clamp((dif * .95 + d2 * .55 + (.5 + .5 * n.y) * .16) * (.45 + .55 * o) + sp1 * blank * .5, 0., 1.); S += vec4(lj, floor(m + .01) / 16., clamp((t - 2.) / 6., 0., 1.), 1.); continue; }
    vec3 lj = uF1 * dif + uF2 * d2 + uFy * (.55 + .45 * n.y) * o; vec3 k = c * lj; k += hud * c * vec3(.5, .12, .06) * uF1 * max(0., .35 - abs(l1)) * .5 * s1;
    k += (uF1 * sp1 * .55 + uF2 * sp2 * .8) * blank + uF2 * fr * .55 * blank * (.4 + .6 * o);
    if (m > 6.8 && m < 7.5) k += vec3(.35) * smoothstep(.2, .9, n.y) + uF2 * .3 * smoothstep(.3, -.6, n.y);
    k = k * (2.51 * k + .03) / (k * (2.43 * k + .59) + .14); S += vec4(pow(clamp(k, 0., 1.), vec3(1. / 2.2)), 1.);
  }
  ut = S / float(A * A);
}`;
let gl = null; let pr = null;
export function lyftare({ W, H, kam, mal, f, luta = 0, stil = 'foto', l1 = [-0.55, 0.75, 0.6], l2 = [0.8, 0.35, -0.6], f1 = [1.25, 1.15, 1], f2 = [1.1, 1.3, 1.8], fy = [0.13, 0.14, 0.19] }) {
  if (!gl) {
    const c = document.createElement('canvas'); gl = c.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: false }); pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 0., 1.); }'], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  }
  gl.canvas.width = W; gl.canvas.height = H; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
  const U = (n) => gl.getUniformLocation(pr, n); const e = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
  gl.uniform2f(U('uR'), W, H); gl.uniform2f(U('uO'), 0, 0); gl.uniform3f(U('uKam'), ...kam); gl.uniform3f(U('uMal'), ...mal); gl.uniform1f(U('uF'), f); gl.uniform1f(U('uLuta'), luta); gl.uniform1i(U('uStil'), stil === 'plan' ? 1 : 0);
  gl.uniform3f(U('uL1'), ...e(l1)); gl.uniform3f(U('uL2'), ...e(l2)); gl.uniform3f(U('uF1'), ...f1); gl.uniform3f(U('uF2'), ...f2); gl.uniform3f(U('uFy'), ...fy);
  // i remsor, så att datorn inte stannar upp
  const px = new Uint8Array(4); for (let y = 0; y < H; y += 64) { gl.scissor(0, y, W, 64); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d', { willReadFrequently: true }).drawImage(gl.canvas, 0, 0); return c;
}
