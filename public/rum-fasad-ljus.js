// ---------- fasadens hus, ur färdiga bilder ----------
//
// Huset utifrån är byggt i 3D och bakat i förväg (scripts/rum/fasad-hus.js, node scripts/rum/fasad.mjs): en bild per ljus
// (LAGER), i nio rutor av gatan (RUTOR), med och utan julpynt och snö (sort). Här läggs de ihop på grafikkortet i en enda
// ritning, vart och ett så starkt och i den färg som klockan och vädret säger, med speglingen i den våta marken, och
// samma toning som rummet inne (ACES). Resultatet är en vanlig duk som ligger still i fasaden (husBild i rum-fasad.js):
// inget 3D i sidan, inga skuggkartor (Pixel 10 klarar inga, rum-gpu.js), och inget kostar i bildrutorna.
//
//   husljus(o) → löfte om en duk, eller null när det inte går (då ritas huset som förut, huset i rum-fasad.js)
//     o: { W rutan i världen, w, h dukens bildpunkter, v vädret, L ljuset, inne 0…1, jul, G måtten,
//          avbruten() sant när något nyare har begärts }

export const PX = 1.25; // bildpunkter per enhet i bilderna
export const HELA = { x: -900, y: -1120, w: 3800, h: 2760 };
export const RUTOR = {};
for (const [k, x, w] of [['v', -900, 920], ['m', 20, 1280], ['h', 1300, 1600]]) for (const [r, y, h] of [['u', -1120, 990], ['m', -130, 1210], ['n', 1080, 560]]) RUTOR[k + r] = { x, y, w, h };
// skala: så ljust är vitt i bilden (den är ljuset / skala i roten ur, gamma 2,2); n omgångar och q kvalitet för bakningen
//   him himlen, mul molnens ljusa del, sol, lam lamporna ute, rum rummets ljus ut på gatan, glo neonen och julens lampor
export const LAGER = { him: { skala: 1.6, n: 256, q: 91 }, mul: { skala: 1.2, n: 96, q: 91 }, sol: { skala: 3.2, n: 48, q: 90 }, lam: { skala: 1.6, n: 96, q: 91 }, rum: { skala: 0.8, n: 96, q: 86 }, glo: { skala: 0.8, n: 64, q: 86 } };

const lin = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const bl = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const ggr = (a, k) => a.map((x) => x * k);
const HIMMEL = [lin('#93a4b8'), lin('#c3cbd2')]; // (himlen som bilderna är bakade i)

// Hur starkt och i vilken färg varje ljus lyser: { lager: [r, g, b] } (bara de som syns).
export function styrkor(L, inne, jul) {
  const dag = L.dag;
  const mork = 1 - dag;
  const natt = Math.max(0, 1 - dag / 0.5);
  const sky = L.sky.map(lin);
  const ton = [0, 1, 2].map((i) => 0.3 + 0.7 * (sky[0][i] + sky[2][i]) / (HIMMEL[0][i] + HIMMEL[1][i]));
  // (himlens färg, inte dess styrka: den säger dag)
  const lj = (ton[0] + ton[1] + ton[2]) / 3 || 1;
  const ut = {};
  const him = ton.map((t, i) => (t / lj) * 0.92 * dag + [0.21, 0.33, 0.7][i] * natt * (1 - 0.35 * L.m) + 0.02);
  ut.him = him;
  const I = dag * (2.2 + 4.2 * L.sol);
  const del = Math.sqrt(L.sol);
  const solfarg = bl(lin('#ffe2ba'), lin('#ffb070'), 0.5 * L.guld);
  ut.mul = bl(ggr(lin('#f3efe8'), (I * (1 - del)) / 2.2), ggr(lin('#ffc490'), 0.1), natt);
  if (del * dag > 0.01) ut.sol = ggr(solfarg, (I * del) / 6.4);
  if (L.lampor) ut.lam = [1, 1, 1];
  if (inne * mork > 0.01) ut.rum = ggr([1, 1, 1], inne * mork);
  ut.glo = ggr([1, 1, 1], (jul ? 0.16 : 0.25) * dag + mork);
  return ut;
}

const VS = `#version 300 es
in vec2 a; uniform vec4 q; out vec2 u; void main(){ u = a; vec2 p = q.xy + a * q.zw; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
const LAGG = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D t; uniform vec3 f; uniform float s, a; out vec4 o;
void main(){ vec4 c = texture(t, u, -.4); o = vec4(pow(c.rgb, vec3(2.2)) * s * f, c.a * a); }`;
const SLUT = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; uniform vec4 W,F,D,H; uniform vec3 mark,himmel; uniform float vat,inne,ex;
float hh(vec2 q){ q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float ns(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
vec3 RRT(vec3 v){ vec3 a=v*(v+.0245786)-.000090537; vec3 b=v*(.983729*v+.4329510)+.238081; return a/b; }
vec3 aces(vec3 c){ const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c*=1./.6; c=A*c; c=RRT(c); c=B*c; return clamp(c,0.,1.); }
vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055, step(.0031308,c)); }
float i_(vec2 p, vec4 r, float w){ vec2 a=smoothstep(r.xy-w,r.xy+w,p)-smoothstep(r.xy+r.zw-w,r.xy+r.zw+w,p); return a.x*a.y; }
vec3 bild(vec2 p, float lod){ vec4 c=textureLod(t,vec2((p.x-W.x)/W.z, 1.-(p.y-W.y)/W.w),lod); float w=pow(2.,lod)*1.6+1.; float s=min(1.,i_(p,F,w)+i_(p,D,w)); return c.rgb + (1.-c.a)*himmel*.35*(1.-s) + s*vec3(1.2,.66,.3)*inne; }
void main(){
  vec2 p=vec2(W.x+u.x*W.z, W.y+u.y*W.w); vec4 c=texture(t,vec2(u.x,1.-u.y)); vec3 k=c.rgb;
  // (julgranens hink står på marken och är varken våt eller blank: H mitten, halva bredden, överkanten, nederkanten)
  float hink = p.y < H.w && abs(p.x-H.x) < H.y*mix(1.,.86,clamp((p.y-H.z)/(H.w-H.z),0.,1.)) ? 0. : 1.;
  if (p.y>mark.x+1. && vat*hink>0.) {
    float q=(p.y-mark.y)/(mark.x-mark.y); float d=5.*(1.-1./q); float h=1.6*d/(5.-d); float X=mark.z+(p.x-mark.z)/q; vec2 w=vec2(p.x, mark.x-h*207.);
    float n=ns(vec2(X*.012,d*5.)+40.); float n2=ns(vec2(X*.09,d*40.)+40.);
    if (vat>.5) k*=mix(vec3(.62,.63,.66),vec3(.42,.43,.46),smoothstep(.3,.7,n));
    float lod=(vat<.5?3.6:1.)+3.2*smoothstep(0.,1.6,d);
    float fr=.035+.6*pow(1.-1.6/sqrt(1.6*1.6+(5.-d)*(5.-d)),2.2); float pol=vat<.5?1.:mix(.7,1.15,smoothstep(.25,.75,n));
    vec3 sp=vec3(0.); float r0=hh(gl_FragCoord.xy);
    for(int i=0;i<12;i++){ float a=(float(i)+r0)/12.-.5; vec2 e=vec2((hh(gl_FragCoord.xy+float(i)*7.)-.5)*(3.+7.*d)+(n2-.5)*5.*min(1.,d*3.), a*(10.+130.*min(1.,d*1.4)));
      vec2 q2=w+e; sp+=mix(bild(vec2(q2.x,clamp(q2.y,W.y+30.,mark.x-1.)),lod), himmel*.5, smoothstep(W.y+160.,W.y,q2.y)); }
    k+=sp/12.*fr*vat*pol*1.15*(vat<.5?1.-smoothstep(.7,.9,d):1.);
  }
  // (ett svagt sken kring det som lyser)
  { vec3 g=vec3(0.); for(int i=0;i<3;i++) g+=max(textureLod(t,vec2(u.x,1.-u.y),3.+float(i)).rgb-.75,vec3(0.)); k+=g*.05*c.a; }
  // (premultiplicerat: kanterna är redan vägda med sin genomskinlighet)
  float a=c.a; k = a>.003 ? k/a : vec3(0.); k=srgb(aces(k*ex)); k+=(hh(gl_FragCoord.xy+11.)-.5)/255.; o=vec4(clamp(k,0.,1.)*a,a);
}`;

const skar = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
let lista = null;
const listan = () => lista || (lista = fetch('rum/fasad.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('fasad.json')))).catch((e) => { lista = null; throw e; }));

async function hamta(namn) {
  const r = await fetch(`rum/${namn}.webp`);
  if (!r.ok) throw new Error(namn);
  return r.blob();
}
// (packas upp en i taget, när den ska läggas på: alla på en gång blev över hundra megabyte i telefonen)
async function packaUpp(b) {
  try {
    return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  } catch (err) {
    return createImageBitmap(b);
  }
}
const andas = () => new Promise((ok) => setTimeout(ok));

export async function husljus({ W, w, h, v, L, inne, jul, G, avbruten = () => false }) {
  const sno = Boolean(v.snotackt);
  const sort = `${jul ? 'jul' : ''}${sno ? 'sno' : ''}` || 'vanlig';
  const finns = (await listan())[sort];
  if (!finns) return null;
  const kraft = styrkor(L, inne, jul);
  const jobb = Object.keys(kraft).flatMap((l) => (finns[l] || []).filter((k) => skar(RUTOR[k], W)).map((k) => ({ l, k, bild: hamta(`fasad-${l}-${k}${sort === 'vanlig' ? '' : `-${sort}`}`) })));
  // (alla ska ha kommit innan något grafikfönster öppnas)
  const bilder = await Promise.allSettled(jobb.map((j) => j.bild));
  if (bilder.some((b) => b.status === 'rejected')) throw bilder.find((b) => b.status === 'rejected').reason;

  if (avbruten()) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
  if (!g || !(g.getExtension('EXT_color_buffer_half_float') || g.getExtension('EXT_color_buffer_float')) || g.getParameter(g.MAX_TEXTURE_SIZE) < Math.max(w, h)) return null;
  const slut = () => { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  try {
    g.getExtension('EXT_color_buffer_float');
    const prog = (fs) => {
      const p = g.createProgram();
      for (const [t, k] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(t); g.shaderSource(s, k); g.compileShader(s); g.attachShader(p, s); }
      g.bindAttribLocation(p, 0, 'a');
      g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(`fasadens ljus: ${g.getProgramInfoLog(p) || g.getError()}`);
      return new Proxy({ p }, { get: (o, n) => (n === 'p' ? o.p : n in o ? o[n] : (o[n] = g.getUniformLocation(o.p, n))) });
    };
    const lagg = prog(LAGG);
    const ihop = prog(SLUT);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const param = (min) => { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); };
    const ack = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, ack);
    g.texStorage2D(g.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, g.RGBA16F, w, h);
    param(g.LINEAR_MIPMAP_LINEAR);
    const fb = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, ack, 0);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) return null;
    g.viewport(0, 0, w, h);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
    for (let i = 0; i < jobb.length; i++) {
      const { l, k } = jobb[i];
      const b = await packaUpp(bilder[i].value);
      if (g.isContextLost() || avbruten()) { b.close(); return null; }
      const R = RUTOR[k];
      const t = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, t);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b);
      param(g.LINEAR_MIPMAP_LINEAR);
      g.generateMipmap(g.TEXTURE_2D);
      b.close();
      g.useProgram(lagg.p);
      g.uniform4f(lagg.q, (R.x - W.x) / W.w, (R.y - W.y) / W.h, R.w / W.w, R.h / W.h);
      g.uniform3fv(lagg.f, kraft[l]);
      g.uniform1f(lagg.s, LAGER[l].skala);
      g.uniform1f(lagg.a, l === 'him' ? 1 : 0);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      g.deleteTexture(t);
      // (en bild i taget, så att det som rör sig hinner emellan)
      g.flush();
      await andas();
    }
    g.disable(g.BLEND);
    g.bindTexture(g.TEXTURE_2D, ack);
    g.generateMipmap(g.TEXTURE_2D);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.useProgram(ihop.p);
    const vat = (L.wet || v.blott) && !sno;
    const gr = jul && G.hink;
    g.uniform4f(ihop.q, 0, 0, 1, 1);
    g.uniform4f(ihop.W, W.x, W.y, W.w, W.h);
    g.uniform4f(ihop.F, G.FON.x, G.FON.y, G.FON.w, G.FON.h);
    g.uniform4f(ihop.D, G.DORR.x, G.DORR.y, G.DORR.w, G.DORR.h);
    g.uniform4f(ihop.H, ...(gr || [0, 0, 0, 0]));
    g.uniform3f(ihop.mark, G.MARK, G.HOR, G.OGA_X);
    g.uniform3fv(ihop.himmel, ggr(lin(L.sky[2]), 0.05 + L.dag));
    g.uniform1f(ihop.vat, vat ? 1 : sno ? 0 : 0.1);
    g.uniform1f(ihop.inne, inne * (0.06 + 0.85 * (1 - L.dag)));
    g.uniform1f(ihop.ex, 1.16);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    if (g.isContextLost()) return null;
    const ut = document.createElement('canvas');
    ut.width = w;
    ut.height = h;
    const x = ut.getContext('2d');
    if (!x) return null;
    x.drawImage(c, 0, 0);
    return ut;
  } finally {
    slut();
    c.width = 0;
    c.height = 0;
  }
}
