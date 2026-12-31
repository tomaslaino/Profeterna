// Hur ett ansikte går från en min till nästa – samma sak i affären (rum-3d.js) och i gymmet (rum-gym.js).
//
// Varje min är en färdig bild (rum-uttryck.js, rum-gym-tungt.js). Förut tonades den ena ut medan den andra tonades in, och
// mitt i bytet syntes två munnar och fyra ögonbryn ovanpå varandra. Nu rör sig ansiktet: varje min har drag (var brynen,
// ögonlocken, blicken och munnen sitter), dragen glider från det ena till det andra, och båda bilderna dras i skuggaren så att
// deras drag ligger där ansiktets är just nu. Då är de alltid på samma ställe, och bytet mellan bilderna syns inte.
//
//   drag    [t, b, x, y] per öga (övre och undre ögonlocket mitt i ögat, blicken från mitten), munnen [mitten, halva
//           bredden, vänster och höger mungipa] och [överläppen, underläppen, vänster och höger bryns mitt], och brynen
//           [vänster inre och yttre, höger inre och yttre]: tjugo tal i bildernas mått (viewBox −80 −100 160 180)
//   ordning ögonen reagerar först, sedan brynen och sist munnen, och den ena mungipan hinner före den andra (SIDA)
//   blinkar ögonlocken går ner fort och upp långsammare, i samma bild; en blinkning följer ofta med när minen byts
//
// Allt är fjädrar som räknas exakt för den tid som gått, så att det går lika fort hur glest gänget än ritas, och en ny min
// mitt i en gammal fortsätter därifrån ansiktet är.

// Dragen: var de ligger i listan
export const [T1, B1, X1, Y1, T2, B2, X2, Y2, MX, MW, MV, MH, MT, MB, BMV, BMH, BIV, BYV, BIH, BYH] = Array.from({ length: 20 }, (_, i) => i);
const N = 20;
// Vad som hör ihop: ögonlocken, blicken, brynen och munnen (dröjsmålet och hur stor del av tiden det tar, dämpningen)
const DEL = { lock: { fran: 0, del: 0.42, z: 0.96 }, blick: { fran: 0, del: 0.2, z: 1 }, bryn: { fran: 0.05, del: 0.55, z: 0.86 }, mun: { fran: 0.13, del: 0.72, z: 0.84 } };
const AV = Array.from({ length: N }, (_, i) => ([T1, B1, T2, B2].includes(i) ? 'lock' : [X1, Y1, X2, Y2].includes(i) ? 'blick' : i >= BMV ? 'bryn' : 'mun'));
// Den sida av ansiktet som hinner först: olika för var och en
const SIDA = { dl: 1, dt: -1, dj: 1 };
const FORE = [MV, BIV, BYV, BMV]; const EFTER = [MH, BIH, BYH, BMH];

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const u = kl(x); return u * u * (3 - 2 * u); };
const slumpen = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Ögonlocket vid s sekunder in i en blinkning: ner på sju hundradelar, stängt ett ögonblick och upp på det dubbla (0 = som
// ögat är, 1 = stängt). tung: den som är trött.
export function lockNer(s, tung = 1) {
  const [ner, kvar, upp] = [0.075 * tung, 0.035 * tung, 0.17 * tung];
  if (s <= 0 || s >= ner + kvar + upp) return 0;
  return s < ner ? mjuk(s / ner) : s < ner + kvar ? 1 : 1 - mjuk((s - ner - kvar) / upp) ** 0.8;
}
export const BLINKTID = 0.28;

// ---------- skuggaren ----------

// Lägger minen i materialet m: map och map2 är de två bilderna. ogon: [mitten, halva bredden, ögonvrån] per öga.
export function minMat(m, ogon) {
  const tal = () => ({ value: new Float32Array(N) });
  const U = { map2: { value: m.map }, blandF: { value: 0 }, minF: { value: new Float32Array(2) }, minPa: { value: 0 }, minL: tal(), minA: tal(), minB: tal(), minOga: { value: new Float32Array([...ogon[0], 0, ...ogon[1], 0]) } };
  m.userData.bland = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\n${GLSL}`)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec2 minUa = vMapUv, minUb = vMapUv;
        if ( minPa > 0.5 ) {
          vec4 mv = minDra( vec2( vMapUv.x * 160.0 - 80.0, 80.0 - vMapUv.y * 180.0 ) );
          minUa += vec2( mv.x / 160.0, - mv.y / 180.0 );
          minUb += vec2( mv.z / 160.0, - mv.w / 180.0 );
        }
        vec4 tA = texture2D( map, minUa );
        vec4 tB = texture2D( map2, minUb );
        float minM = mix( mix( blandF, minF.x, minI.x ), minF.y, minI.y );
        vec4 tM = mix( vec4( tA.rgb * tA.a, tA.a ), vec4( tB.rgb * tB.a, tB.a ), minM );
        diffuseColor *= vec4( tM.rgb / max( tM.a, 0.0001 ), tM.a );
      #endif`);
  };
  m.customProgramCacheKey = () => 'min1';
  return m;
}
// minL: dragen nu, minA och minB: hur långt därifrån de sitter i de två bilderna. minDra(p) → hur långt bort varje bild ska
// läsas av i punkten p (xy den första, zw den andra). Huden är genomskinlig i bilderna, så det är bara dragen som flyttas.
const GLSL = /* glsl */`
uniform sampler2D map2;
uniform float blandF;
uniform vec2 minF;
uniform float minPa;
uniform vec4 minL[5];
uniform vec4 minA[5];
uniform vec4 minB[5];
uniform vec4 minOga[2];
// (punkten är inne i ett öga eller i munnen: där bestämmer den bild som har det öppet, minF)
vec2 minI = vec2( 0.0 );
// En öppning (ett öga eller munnen): c överkanten och underkanten här, a och b hur långt därifrån de är i bilderna. Det som är
// emellan trycks ihop eller dras isär, och det som är utanför följer med en bit (r uppåt och nedåt).
vec2 minGap( float y, vec2 c, vec2 a, vec2 b, vec2 r ) {
  float v = clamp( ( y - c.x ) / max( c.y - c.x, 0.05 ), 0.0, 1.0 );
  float w = ( 1.0 - smoothstep( 0.0, r.x, c.x - y ) ) * ( 1.0 - smoothstep( 0.0, r.y, y - c.y ) );
  return vec2( mix( a.x, a.y, v ), mix( b.x, b.y, v ) ) * w;
}
vec4 minDra( vec2 p ) {
  vec4 d = vec4( 0.0 );
  // ögonen: linjen med fransarna hör till det övre locket, och blicken flyttas innanför
  for ( int i = 0; i < 2; i ++ ) {
    vec4 L = minL[ i ], A = minA[ i ], B = minB[ i ];
    float u = ( p.x - minOga[ i ].x ) / minOga[ i ].y;
    float s = 1.0 - smoothstep( 1.0, 1.3, abs( u ) );
    float k = 1.0 - min( u * u, 1.0 );
    float yc = minOga[ i ].z;
    vec2 c = vec2( yc + ( L.x - yc ) * k + 1.3, yc + ( L.y - yc ) * k );
    c.y = max( c.y, c.x + 0.05 );
    vec2 g = minGap( p.y, c, A.xy * k, B.xy * k, vec2( 15.0, 11.0 ) ) * s;
    float i1 = k * s * step( c.x, p.y ) * step( p.y, c.y );
    minI.x = max( minI.x, s * smoothstep( c.x - 1.6, c.x - 0.4, p.y ) * ( 1.0 - smoothstep( c.y, c.y + 1.0, p.y ) ) );
    d += vec4( A.z * i1, g.x + A.w * i1, B.z * i1, g.y + B.w * i1 );
  }
  // munnen
  {
    vec4 L = minL[ 2 ], A = minA[ 2 ], B = minB[ 2 ];
    vec2 L2 = minL[ 3 ].xy, A2 = minA[ 3 ].xy, B2 = minB[ 3 ].xy;
    float u = ( p.x - L.x ) / L.y;
    float s = 1.0 - smoothstep( 1.0, 1.75, abs( u ) );
    float q = clamp( u, -1.0, 1.0 );
    // (en båge genom mungiporna och mitten: vikterna för vänster, mitten och höger)
    vec3 w = vec3( 0.5 * q * ( q - 1.0 ), 1.0 - q * q, 0.5 * q * ( q + 1.0 ) );
    vec2 c = vec2( dot( w, vec3( L.z, L2.x, L.w ) ) - 1.2, dot( w, vec3( L.z, L2.y, L.w ) ) + 1.2 );
    vec2 a = vec2( dot( w, vec3( A.z, A2.x, A.w ) ), dot( w, vec3( A.z, A2.y, A.w ) ) );
    vec2 b = vec2( dot( w, vec3( B.z, B2.x, B.w ) ), dot( w, vec3( B.z, B2.y, B.w ) ) );
    vec2 r = vec2( 13.0, 26.0 );
    minI.y = ( 1.0 - smoothstep( 0.96, 1.06, abs( u ) ) ) * smoothstep( c.x - 1.0, c.x + 0.4, p.y ) * ( 1.0 - smoothstep( c.y - 0.4, c.y + 1.0, p.y ) );
    // (näsan står still)
    float n = s * smoothstep( 26.5, 32.0, p.y );
    vec2 g = minGap( p.y, c, a, b, r ) * n;
    float h = n * ( 1.0 - smoothstep( 0.0, r.x, c.x - p.y ) ) * ( 1.0 - smoothstep( 0.0, r.y, p.y - c.y ) );
    d += vec4( ( A.x + q * A.y ) * h, g.x, ( B.x + q * B.y ) * h, g.y );
  }
  // brynen
  {
    float ax = abs( p.x );
    bool h = p.x > 0.0;
    vec3 L = h ? vec3( minL[ 4 ].z, minL[ 3 ].w, minL[ 4 ].w ) : vec3( minL[ 4 ].x, minL[ 3 ].z, minL[ 4 ].y );
    vec3 A = h ? vec3( minA[ 4 ].z, minA[ 3 ].w, minA[ 4 ].w ) : vec3( minA[ 4 ].x, minA[ 3 ].z, minA[ 4 ].y );
    vec3 B = h ? vec3( minB[ 4 ].z, minB[ 3 ].w, minB[ 4 ].w ) : vec3( minB[ 4 ].x, minB[ 3 ].z, minB[ 4 ].y );
    float q = clamp( ( ax - 22.0 ) / 13.0, -1.0, 1.0 );
    vec3 w = vec3( 0.5 * q * ( q - 1.0 ), 1.0 - q * q, 0.5 * q * ( q + 1.0 ) );
    float y = p.y - dot( w, L );
    float f = smoothstep( 1.0, 7.0, ax ) * ( 1.0 - smoothstep( 37.0, 50.0, ax ) ) * ( 1.0 - smoothstep( 3.5, 15.0, abs( y ) ) );
    d.y += dot( w, A ) * f;
    d.w += dot( w, B ) * f;
  }
  return d;
}`;

// ---------- minspelet ----------

// Ett ansikte: k vem ('dl', 'dt', 'dj'). till(F, tid, t) när en ny min ska in: F är { bas, skagg, drag, vila } – bilderna,
// dragen och hur huvudet hålls (nicken och lutningen, eller inget) – och tid hur lång tid det tar. steg(t) en bild fram.
export function minspel(k) {
  const L = new Float64Array(N); const V = new Float64Array(N); const mal = new Float64Array(N);
  const L1 = new Float32Array(N); // (det som syns: med blinkningen över)
  const S = {
    a: null, b: null, nasta: null, f: 1, ftid: 0.2, ffran: 0, at: -1e9, tid: 0.3, t: null, F: null,
    vantar: new Float64Array(N).fill(-1), takt: new Float64Array(N).fill(20), damp: new Float64Array(N).fill(0.9),
    blinkAt: -1e9, blinkTung: 1, blund: 0, blundM: 0,
    // (huvudet: nicken och lutningen, och farten)
    hu: [0, 0], hv: [0, 0],
  };
  const satt = (F, t) => { for (let i = 0; i < N; i++) { L[i] = mal[i] = F.drag[i]; V[i] = 0; S.vantar[i] = -1; } Object.assign(S, { a: null, b: F, nasta: null, f: 1, F, at: t, hv: [0, 0], hu: [...(F.vila || [0, 0])], blund: S.blundM }); };
  // Till minen F på tid sekunder, från det ansiktet är nu
  function till(F, tid, t) {
    if (F === S.F) return;
    if (!S.F) { satt(F, t); return; }
    const fro = slumpen(t * 7.31 + k.charCodeAt(1)); const lang = tid * (0.88 + 0.3 * fro);
    // (är det en ny bild av samma min – den blev just klar – byts den bara)
    const fore = SIDA[k] > 0 ? EFTER : FORE;
    let ogat = 0; let blicken = 0;
    for (const i of [T1, B1, T2, B2]) ogat = Math.max(ogat, Math.abs(F.drag[i] - mal[i]));
    for (const i of [X1, Y1]) blicken = Math.max(blicken, Math.abs(F.drag[i] - mal[i]));
    for (let i = 0; i < N; i++) {
      const D = DEL[AV[i]];
      // (den ena sidan av ansiktet strax före den andra)
      const sen = fore.includes(i) ? 0 : FORE.includes(i) || EFTER.includes(i) ? 0.045 + 0.05 * fro : 0.02;
      S.vantar[i] = t + (D.fran + sen) * lang; mal[i] = F.drag[i];
      S.takt[i] = 4.6 / Math.max(0.07, D.del * lang); S.damp[i] = D.z;
    }
    // Byts minen blinkar man ofta, och nästan alltid när blicken flyttas: då flyttas den bakom locket
    const oppna = F.drag[B1] - F.drag[T1] > 2.4 && L[B1] - L[T1] > 2.4;
    if (oppna && tid >= 0.3 && t - S.blinkAt > 0.9 && (blicken > 1.2 || (ogat > 1 && fro < 0.75))) {
      S.blinkAt = t + 0.02 + 0.08 * slumpen(fro * 91); S.blinkTung = 1;
      for (const i of [X1, Y1, X2, Y2]) { S.vantar[i] = S.blinkAt + 0.05; S.takt[i] = 60; }
    }
    S.F = F; S.at = t; S.tid = lang;
    // Bilderna: är ett byte redan i gång får det bli klart, fort, innan nästa börjar – eller vända, om det är tillbaka
    if (S.f < 1 && S.a === F) { S.a = S.b; S.b = F; S.f = 1 - S.f; S.nasta = null; S.snabbt = false; S.ffran = 0; S.ftid = Math.max(0.08, 0.72 * lang); } else if (S.f < 1 && S.b !== F) { S.nasta = F; S.snabbt = true; } else borja(F, lang);
  }
  function borja(F, lang) {
    if (F === S.b) { S.nasta = null; return; }
    S.a = S.b; S.b = F; S.nasta = null; S.f = 0; S.snabbt = false; S.ftid = Math.max(0.08, 0.72 * lang); S.ffran = 0.1 * lang;
  }
  const blinka = (t, tung = 1) => { if (t - S.blinkAt > BLINKTID * S.blinkTung) { S.blinkAt = t; S.blinkTung = tung; } };
  function steg(t) {
    if (!S.F) return;
    if (S.t == null || t < S.t || t - S.t > 1.5) { if (S.t != null) satt(S.F, t); S.t = t; return; }
    const dt = t - S.t; S.t = t; if (dt <= 0) return;
    // en fjäder, räknad exakt för dt (dämpad: w takten, z dämpningen)
    for (let i = 0; i < N; i++) {
      const m = t < S.vantar[i] ? null : mal[i]; if (m == null) { L[i] += V[i] * dt; V[i] *= Math.exp(-dt * 9); continue; }
      const w = S.takt[i]; const z = Math.min(0.999, S.damp[i]); const wd = w * Math.sqrt(1 - z * z); const x = L[i] - m; const e = Math.exp(-z * w * dt); const c = Math.cos(wd * dt); const s = Math.sin(wd * dt); const B = (V[i] + z * w * x) / wd;
      L[i] = m + e * (x * c + B * s); V[i] = e * ((B * wd - z * w * x) * c - (x * wd + z * w * B) * s);
    }
    if (S.f < 1) {
      if (S.ffran > 0) S.ffran -= S.snabbt ? dt * 4 : dt;
      else S.f = Math.min(1, S.f + dt / (S.snabbt ? Math.min(0.09, S.ftid) : S.ftid));
      if (S.f >= 1) { S.a = null; if (S.nasta) borja(S.nasta, S.tid); }
    }
    // (ögonen stängda en stund: zen och korstecknet)
    S.blund += (S.blundM - S.blund) * (1 - Math.exp(-dt * (S.blundM > S.blund ? 14 : 7)));
    // huvudet följer med, långsammast av allt
    const v = S.F.vila || [0, 0];
    for (let i = 0; i < 2; i++) { const w = 4.2 / Math.max(0.5, S.tid); S.hv[i] += ((v[i] - S.hu[i]) * w * w - 1.7 * w * S.hv[i]) * Math.min(dt, 0.05); S.hu[i] += S.hv[i] * Math.min(dt, 0.05); }
  }
  // Lägger ansiktet som det är vid t i materialen (ansiktet, och DJ:s skägg)
  function lagg(t, face, skagg, reserv) {
    const { a, b } = S; if (!b) return;
    const ner = Math.max(S.blund, lockNer(t - S.blinkAt, S.blinkTung));
    for (let i = 0; i < N; i++) L1[i] = L[i];
    if (ner > 0.001) for (const [T, B] of [[T1, B1], [T2, B2]]) { const o = L1[B] - L1[T]; if (o > 1.5) { L1[B] -= 0.12 * o * ner; L1[T] += (L1[B] - 1.2 - L1[T]) * ner; } }
    const f = a ? mjuk(S.f) : 1; const A = (a || b).drag; const B = b.drag;
    let pa = 0;
    for (const m of skagg ? [face, skagg] : [face]) {
      const U = m.userData.bland;
      for (let i = 0; i < N; i++) { U.minL.value[i] = L1[i]; const x = A[i] - L1[i]; const y = B[i] - L1[i]; U.minA.value[i] = x; U.minB.value[i] = y; if (Math.abs(y) > 0.03 || (a && Math.abs(x) > 0.03)) pa = 1; }
      // (öppnas ögat eller munnen kommer det som är inuti fram genast, och stängs den är det kvar till slutet)
      for (const [j, over, under, minst] of [[0, T1, B1, 2.4], [1, MT, MB, 4]]) { const oa = A[under] - A[over] > minst; const ob = B[under] - B[over] > minst; U.minF.value[j] = oa === ob ? f : ob ? mjuk(f * 3.4) : mjuk((f - 0.7) / 0.3); }
      U.minPa.value = pa; U.blandF.value = f;
    }
    face.map = (a || b).bas; face.userData.bland.map2.value = b.bas;
    if (skagg) { const s = b.skagg || reserv; skagg.map = (a ? a.skagg : b.skagg) || reserv; skagg.userData.bland.map2.value = s; }
  }
  return { S, L, till, steg, lagg, blinka, satt, syns: (F) => S.a === F || S.b === F || S.nasta === F || S.F === F };
}
