// Ljuset på gänget som en färdig bild (används av rum-3d.js, från steg 1 i KVAL i rum.js).
//
// Sju lampor, speglingarna av rummet, lacken och skuggkartan räknades om för varje bildpunkt i varje
// bild, och det var det en svag dator eller telefon inte hann med. Men lamporna sitter långt bort och
// kameran står i stort sett stilla, och då beror ljuset på en yta bara på vad den är gjord av och åt
// vilket håll den lutar. Därför räknas det ut en gång för varje sorts yta och varje lutning, med
// three.js egna material och de riktiga lamporna, och läggs i en liten bild (lbBild). Gänget läser sedan
// av bilden: två uppslag per bildpunkt i stället för alltihop, och det ser ut som på steg 0.
//
// Ljuset är linjärt i ytans egen färg: ljus = färgen × A(lutning) + B(lutning). A och B är två rutor i
// bilden per sorts yta (roughness, metalness, lack och sammetsglans). Rutan är plattad så att också
// ytor som lutar en bit bort från ögat får plats (stereografiskt, RUTA_R).
//
// Skuggorna räknas ut i stället för att ritas: huvudena och bålarna är ellipsoider och bordet en skiva
// (skymmer), och varje hörn frågar hur mycket av taklampan de skymmer (mjuk kant, som av en lampa
// med bredd) och hur mycket av rummets ljus. Det kostar nästan inget, behöver ingen skuggkarta – som
// kraschar grafikkorten av typen PowerVR (rum-gpu.js) – och följer med i varje bild.
import * as THREE from 'three';

const RUTA_R = 1.55;
const MAX = 81;
const KROPPAR = 6;
const PRICKAR = 14;

const GEMENSAMT = /* glsl */`
uniform vec4 lbKropp[${KROPPAR * 3}];
uniform vec4 lbBord;
uniform vec3 lbSolV;
// x: hur mycket av taklampan som når fram, y: hur mycket av ljuset i rummet
vec2 lbSkugga( vec3 p, vec3 n ) {
  float s = 1.0, o = 1.0;
  for ( int i = 0; i < ${KROPPAR}; i ++ ) {
    vec4 a = lbKropp[ i * 3 ], b = lbKropp[ i * 3 + 1 ], c = lbKropp[ i * 3 + 2 ];
    vec3 q = vec3( dot( a, vec4( p, 1.0 ) ), dot( b, vec4( p, 1.0 ) ), dot( c, vec4( p, 1.0 ) ) );
    vec3 l = vec3( dot( a.xyz, lbSolV ), dot( b.xyz, lbSolV ), dot( c.xyz, lbSolV ) );
    vec3 m = vec3( dot( a.xyz, n ), dot( b.xyz, n ), dot( c.xyz, n ) );
    float t = - dot( q, l ) / dot( l, l );
    float d = length( q + l * t );
    s *= 1.0 - ( 1.0 - smoothstep( 0.78, 1.12, d ) ) * smoothstep( 0.0, 0.5, t * length( l ) );
    float r2 = max( dot( q, q ), 1.0 );
    o *= 1.0 - 0.8 * max( - dot( normalize( m ), q ) / sqrt( r2 ), 0.0 ) / r2;
  }
  // bordsskivan (lbBord: mitten x, höjden, mitten z och radien)
  float h = lbBord.y - p.y;
  vec2 e = p.xz + lbSolV.xz / lbSolV.y * h - lbBord.xz;
  s *= 1.0 - ( 1.0 - smoothstep( 0.95, 1.04, length( e ) / lbBord.w ) ) * smoothstep( 1.0, 5.0, h );
  o *= 1.0 - 0.55 * ( 1.0 - smoothstep( 0.75, 1.15, length( p.xz - lbBord.xz ) / lbBord.w ) ) * smoothstep( 1.0, 9.0, h ) * ( 1.0 - smoothstep( 20.0, 190.0, h ) );
  return vec2( s, o );
}`;

// Delen (samla): hörnet ligger i sin dels egna axlar, och delens plats i världen står på en rad i lbLage.
const DELEN = /* glsl */`
#ifdef LB_SAMLAD
  uniform highp sampler2D lbLage;
  attribute float lbDel;
  attribute vec4 lbRuta;
  attribute vec4 lbFarg;
  varying vec4 vLbRuta;
  varying vec4 vLbFarg;
#endif`;

const VERTEX = /* glsl */`
varying vec3 vViewPosition;
varying vec3 lbD;
varying vec2 lbO;
#ifdef LB_FIN
varying vec3 lbP;
varying vec3 lbW;
#endif
uniform mat3 lbVrid;
// (platta ytor räknar ut lutningen per bildpunkt, och då har three ingen vNormal)
#ifdef FLAT_SHADED
vec3 vNormal;
#endif
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <normal_pars_vertex>
${DELEN}
${GEMENSAMT}
void main() {
  #ifdef LB_SAMLAD
    int lbi = int( lbDel + 0.5 );
    vec4 r0 = texelFetch( lbLage, ivec2( 0, lbi ), 0 );
    vec4 r1 = texelFetch( lbLage, ivec2( 1, lbi ), 0 );
    vec4 r2 = texelFetch( lbLage, ivec2( 2, lbi ), 0 );
    vec4 lbp = vec4( position, 1.0 );
    vec4 lbw = vec4( dot( r0, lbp ), dot( r1, lbp ), dot( r2, lbp ), 1.0 );
    // (delarna är klot och rör dragna olika långt åt olika håll: lutningen med de andra två axlarnas kryss)
    vec3 k0 = cross( r1.xyz, r2.xyz ), k1 = cross( r2.xyz, r0.xyz ), k2 = cross( r0.xyz, r1.xyz );
    vec3 lbwn = normalize( vec3( dot( k0, normal ), dot( k1, normal ), dot( k2, normal ) ) * sign( dot( r0.xyz, k0 ) ) + 1e-9 );
    vNormal = ( viewMatrix * vec4( lbwn, 0.0 ) ).xyz;
    vec4 mvPosition = viewMatrix * lbw;
    gl_Position = projectionMatrix * mvPosition;
    vLbRuta = lbRuta;
    vLbFarg = lbFarg;
  #else
  #include <uv_vertex>
  #include <color_vertex>
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <normal_vertex>
  #ifdef FLAT_SHADED
    vNormal = normalize( transformedNormal );
  #endif
  #include <begin_vertex>
  #include <project_vertex>
  vec4 lbw = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    lbw = instanceMatrix * lbw;
  #endif
  lbw = modelMatrix * lbw;
  vec3 lbwn = normalize( ( vec4( vNormal, 0.0 ) * viewMatrix ).xyz );
  #endif
  vViewPosition = - mvPosition.xyz;
  // Blänket: rutan är ritad för ett öga mitt framför gänget. Den som sitter vid sidan om ses lite
  // snett, så där letas blänket upp efter vart ytan speglar (halvvägs mellan speglingen och ögat).
  vec3 lbn = normalize( vNormal );
  vec3 lbr = reflect( - normalize( vViewPosition ), lbn );
  lbD = normalize( lbVrid * lbr + vec3( 0.0, 0.0, 1.0001 ) ) - lbVrid * lbn;
  #ifdef LB_FIN
    lbP = lbw.xyz;
    lbW = lbwn;
    lbO = vec2( 1.0 );
  #else
    lbO = lbSkugga( lbw.xyz, lbwn );
  #endif
}`;

const FRAGMENT = /* glsl */`
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
uniform sampler2D lbBild;
uniform sampler2D lbBildTv;
uniform float lbTv;
uniform mat3 lbVrid;
#ifdef LB_SAMLAD
uniform vec2 lbSida;
uniform vec3 lbSolF;
#else
uniform vec3 lbA;
uniform vec3 lbB;
uniform vec3 lbSol;
#endif
uniform vec3 lbRikt;
varying vec3 vViewPosition;
varying vec3 lbD;
varying vec2 lbO;
#include <common>
#include <uv_pars_fragment>
#include <color_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <emissivemap_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#ifdef USE_METALNESSMAP
uniform sampler2D metalnessMap;
uniform vec3 lbA2;
uniform vec3 lbB2;
#endif
#include <normalmap_pars_fragment>
#ifdef LB_FIN
varying vec3 lbP;
varying vec3 lbW;
uniform vec4 lbPrick[ ${PRICKAR} ];
${GEMENSAMT}
#endif
#ifdef LB_SAMLAD
varying vec4 vLbRuta;
varying vec4 vLbFarg;
#endif
vec3 lbLas( vec3 ruta, vec3 n ) {
  vec2 q = n.xy / max( 1.0 + n.z, 0.55 );
  vec2 uv = ruta.xy + ruta.z * clamp( q * ${(1 / RUTA_R).toFixed(5)}, - 1.0, 1.0 );
  vec3 c = texture2D( lbBild, uv ).rgb;
  if ( lbTv > 0.0 ) c += lbTv * texture2D( lbBildTv, uv ).rgb;
  return c;
}
void main() {
  #ifdef LB_SAMLAD
    vec4 diffuseColor = vec4( vLbFarg.rgb * vLbFarg.rgb, 1.0 );
    vec3 lbA = vec3( vLbRuta.xy, lbSida.x );
    vec3 lbB = vec3( vLbRuta.zw, lbSida.y );
    vec3 lbSol = lbSolF * vLbFarg.a;
  #else
    vec4 diffuseColor = vec4( diffuse, opacity );
  #endif
  vec3 totalEmissiveRadiance = emissive;
  #include <map_fragment>
  #include <color_fragment>
  #include <alphamap_fragment>
  #include <alphatest_fragment>
  #include <normal_fragment_begin>
  #include <normal_fragment_maps>
  #include <emissivemap_fragment>
  vec3 n = lbVrid * normal;
  vec2 o = lbO;
  #ifdef LB_FIN
    o = lbSkugga( lbP, normalize( lbW ) );
    // det som står på bordet: en mjuk mörk fläck under var sak (x, z, radien, hur mörk)
    if ( lbW.y > 0.9 ) for ( int i = 0; i < ${PRICKAR}; i ++ ) {
      vec4 k = lbPrick[ i ];
      vec2 e = ( lbP.xz - k.xy ) / max( k.z * 2.0, 0.001 );
      o *= 1.0 - k.w * exp( - dot( e, e ) );
    }
  #endif
  // (skivan ses nästan från sidan: där ger speglingens håll fel blänk, och neonen låg röd över halva bordet)
  #ifdef LB_FIN
    vec3 lbn = n;
  #else
    vec3 lbn = normalize( n + lbD );
  #endif
  vec3 a = lbLas( lbA, n );
  vec3 bl = lbLas( lbB, lbn );
  float kd = 1.0;
  // folien: metall där kartan säger det, papper annars
  #ifdef USE_METALNESSMAP
    float mt = texture2D( metalnessMap, vMetalnessMapUv ).b;
    a = mix( a, lbLas( lbA2, lbn ), mt );
    bl = mix( bl, lbLas( lbB2, lbn ), mt );
    kd = 1.0 - mt;
  #endif
  vec3 ljus = max( a - ( 1.0 - o.x ) * max( dot( n, lbRikt ), 0.0 ) * kd * lbSol, 0.0 );
  vec3 outgoingLight = ( diffuseColor.rgb * ljus + bl * ( 0.45 + 0.55 * o.x ) ) * o.y + totalEmissiveRadiance;
  #include <opaque_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <premultiplied_alpha_fragment>
}`;

// lampor: rummets lampor (HemisphereLight och DirectionalLight, i världen), sol: taklampan (den
// skuggorna räknas från), tv: lampan som fladdrar hela tiden, mitt: punkten kameran ser gänget kring, stor: rutornas sida i bilden.
export function ljusbild(r, { lampor, sol, tv, mitt, stor = 96 }) {
  const liten = 32;
  const rad = Math.ceil(Math.sqrt(MAX));
  const W = rad * stor;
  const smaRad = Math.floor(W / liten);
  const H = rad * stor + Math.ceil(MAX / smaRad) * liten;
  // Två bilder att byta mellan (neonen glappar: tänd och släckt ligger kvar i var sin) och en med bara tv:ns
  // ljus, som gångas med hur starkt den lyser just nu: ljuset från var lampa läggs ihop, och rutans fladder
  // ändrar det i varje bild.
  const duk = () => new THREE.WebGLRenderTarget(W, H, { type: r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const dukar = [{ rt: duk(), nu: '', n: 0 }, { rt: null, nu: '', n: 0 }];
  const tvDuk = { rt: null, nu: '' };

  // scenen bilden ritas ur: lampornas kopior och två eller tre rutor per sorts yta
  const scen = new THREE.Scene();
  const kam = new THREE.OrthographicCamera(0, W, H, 0, 0, 10);
  const kopior = lampor.map((l) => {
    const k = l.isHemisphereLight ? new THREE.HemisphereLight() : new THREE.DirectionalLight();
    scen.add(k);
    if (k.target) scen.add(k.target);
    return k;
  });
  const N = 24;
  const geo = new THREE.PlaneGeometry(1, 1, N, N);
  {
    const p = geo.attributes.position;
    const n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 2 * RUTA_R;
      const y = p.getY(i) * 2 * RUTA_R;
      const q = x * x + y * y;
      n.setXYZ(i, (2 * x) / (1 + q), (2 * y) / (1 + q), (1 - q) / (1 + q));
    }
    geo.deleteAttribute('uv');
  }

  const U = {
    lbBild: { value: dukar[0].rt.texture },
    lbBildTv: { value: dukar[0].rt.texture },
    lbTv: { value: 0 },
    lbVrid: { value: new THREE.Matrix3() },
    lbRikt: { value: new THREE.Vector3() },
    lbSolV: { value: new THREE.Vector3(0, 1, 0) },
    lbKropp: { value: Array.from({ length: KROPPAR * 3 }, (_, i) => new THREE.Vector4(0, 0, 0, i % 3 ? 0 : 1e4)) },
    lbBord: { value: new THREE.Vector4(0, -1e5, 0, 1) },
    lbPrick: { value: Array.from({ length: PRICKAR }, () => new THREE.Vector4(1e5, 0, 1, 0)) },
  };
  const sorter = new Map();
  const solFarg = new THREE.Color();
  const nyckel = (m) => [m.roughness, m.metalness, m.clearcoat || 0, m.clearcoat ? m.clearcoatRoughness : 0, m.envMapIntensity,
    m.sheen || 0, m.sheen ? m.sheenRoughness : 0, m.sheen ? m.sheenColor.getHex() : 0].map((x) => Math.round(x * 100) / 100).join(' ');
  function sort(m0, o = {}) {
    const m = Object.assign({ roughness: m0.roughness, metalness: m0.metalness, envMapIntensity: m0.envMapIntensity, clearcoat: m0.clearcoat || 0, clearcoatRoughness: m0.clearcoatRoughness || 0,
      sheen: m0.sheen || 0, sheenRoughness: m0.sheenRoughness ?? 1, sheenColor: m0.sheenColor }, o);
    const k = nyckel(m);
    if (sorter.has(k)) return sorter.get(k);
    if (sorter.size >= MAX) {
      // (fullt: den som liknar mest)
      const tal = k.split(' ').map(Number);
      const olika = (n) => n.split(' ').reduce((a, x, i) => a + (i < 7 ? Math.abs(x - tal[i]) : 0), 0);
      return sorter.get([...sorter.keys()].reduce((a, b) => (olika(b) < olika(a) ? b : a)));
    }
    const i = sorter.size;
    const yta = (color, o) => new THREE.MeshPhysicalMaterial(Object.assign({
      color, roughness: m.roughness, metalness: m.metalness, envMapIntensity: m.envMapIntensity, clearcoat: m.clearcoat, clearcoatRoughness: m.clearcoatRoughness,
      sheen: m.sheen, sheenRoughness: m.sheenRoughness, ...(m.sheen ? { sheenColor: m.sheenColor.clone() } : {}), depthTest: false, depthWrite: false,
    }, o));
    const ruta = (x, y, s, mat, ordning) => {
      const q = new THREE.Mesh(geo, mat);
      q.position.set(x + s / 2, y + s / 2, -5);
      q.scale.set(s, s, s);
      q.renderOrder = ordning;
      q.frustumCulled = false;
      kam.add(q);
    };
    const bx = (i % rad) * stor;
    const by = Math.floor(i / rad) * stor;
    const ax = (i % smaRad) * liten;
    const ay = rad * stor + Math.floor(i / smaRad) * liten;
    // B: en svart yta, bara blänket. A: en vit yta minus den svarta, alltså det som gångas med färgen.
    ruta(bx, by, stor, yta('#000000', { blending: THREE.NoBlending }), 0);
    ruta(ax, ay, liten, yta('#ffffff', { blending: THREE.NoBlending }), 0);
    ruta(ax, ay, liten, yta('#000000', { blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }), 1);
    const s = {
      // mitten av rutan och halva sidan, i bildens mått (en halv bildpunkt innanför kanten)
      A: new THREE.Vector3((ax + liten / 2) / W, (ay + liten / 2) / H, (liten - 1) / 2),
      B: new THREE.Vector3((bx + stor / 2) / W, (by + stor / 2) / H, (stor - 1) / 2),
      kd: (1 - m.metalness) * (1 - 0.06 * (m.clearcoat || 0)) * (m.sheen ? 1 - 0.157 * Math.max(m.sheenColor.r, m.sheenColor.g, m.sheenColor.b) * m.sheen : 1),
      sol: { value: new THREE.Color() },
    };
    sorter.set(k, s);
    return s;
  }
  scen.add(kam);

  const FRAG = FRAGMENT.replaceAll('ruta.z * clamp', `ruta.z * vec2( ${(1 / W).toFixed(8)}, ${(1 / H).toFixed(8)} ) * clamp`);
  const U2 = { lbLage: { value: null }, lbSida: { value: new THREE.Vector2((liten - 1) / 2, (stor - 1) / 2) }, lbSolF: { value: new THREE.Color() } };
  const sorten = new WeakMap();
  const klara = new WeakSet();
  // Materialet m läser ljuset ur bilden i stället för att räkna ut det. fin: skuggorna räknas per
  // bildpunkt (bordet, som har för få hörn).
  function pa(m, fin = false) {
    if (!m || klara.has(m) || !m.isMeshStandardMaterial) return m;
    klara.add(m);
    // (en folie: papperet i s, metallen i s2, kartan säger var)
    const folie = m.metalnessMap;
    const s = sort(m, folie ? { metalness: 0, roughness: 0.8 } : {});
    const s2 = folie ? sort(m, { metalness: 1, roughness: 0.3 }) : s;
    sorten.set(m, { s, fin, egen: Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') });
    const forr = m.onBeforeCompile;
    const namn = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, rr) => {
      sh.vertexShader = VERTEX;
      sh.fragmentShader = FRAG;
      Object.assign(sh.uniforms, U, { lbA: { value: s.A }, lbB: { value: s.B }, lbA2: { value: s2.A }, lbB2: { value: s2.B }, lbSol: s.sol });
      forr.call(m, sh, rr);
    };
    m.customProgramCacheKey = () => `ljusbild ${W} ${namn}`;
    // (det som bara styrde three.js eget ljus: utan det blir det ett par grafikprogram i stället för fyrtio)
    m.roughnessMap = null;
    if (m.isMeshPhysicalMaterial) { m.clearcoat = 0; m.sheen = 0; }
    if (fin) m.defines = Object.assign({}, m.defines, { LB_FIN: '' });
    m.needsUpdate = true;
    return m;
  }

  // Bilden ritas om när ljuset har ändrats (dygnet, neonen), när kameran vänds (från gatan) eller när en
  // ny sorts yta har kommit till – annars inte.
  const riktning = new THREE.Vector3();
  const kv = new THREE.Quaternion();
  const TV = 5;
  let varv = 0;
  function mala(till, miljo, styrka) {
    lampor.forEach((l, i) => {
      const k = kopior[i];
      k.intensity = styrka(l);
      k.color.copy(l.color);
      if (l.isHemisphereLight) { k.groundColor.copy(l.groundColor); k.position.copy(l.position); return; }
      k.position.setFromMatrixPosition(l.matrixWorld);
      k.target.position.setFromMatrixPosition(l.target.matrixWorld);
    });
    scen.environment = miljo;
    const [fr, auto] = [r.getRenderTarget(), r.autoClear];
    r.autoClear = true;
    r.setRenderTarget(till);
    r.render(scen, kam);
    r.setRenderTarget(fr);
    r.autoClear = auto;
  }
  function uppdatera(kamera, miljo) {
    // ögat bilden ritas för: från kameran mot gängets mitt
    kam.position.setFromMatrixPosition(kamera.matrixWorld);
    riktning.copy(mitt).sub(kam.position);
    kam.up.set(0, 1, 0);
    kam.lookAt(mitt);
    kam.updateMatrixWorld(true);
    // (från kamerans axlar till bildens)
    kv.setFromRotationMatrix(kamera.matrixWorld);
    U.lbVrid.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(kam.quaternion.clone().invert().multiply(kv)));
    U.lbSolV.value.setFromMatrixPosition(sol.matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(sol.target.matrixWorld)).normalize();
    U.lbRikt.value.copy(U.lbSolV.value).transformDirection(kam.matrixWorldInverse);
    // (åt vilket håll ögat ser räknas i steg om sex grader: musen flyttar det bara lite)
    riktning.normalize();
    const hall = `${sorter.size}|${riktning.toArray().map((x) => x.toFixed(1)).join(' ')}`;
    U.lbTv.value = tv && tv.visible ? tv.intensity / TV : 0;
    if (U.lbTv.value > 0) {
      const nu = `${hall}|${tv.color.getHexString()}`;
      if (tvDuk.nu !== nu) {
        tvDuk.rt = tvDuk.rt || duk();
        tvDuk.nu = nu;
        // (samma grafikprogram: rummets speglingar är kvar men utan styrka)
        for (const q of kam.children) { q.userData.env = q.material.envMapIntensity; q.material.envMapIntensity = 0; }
        mala(tvDuk.rt, miljo, (l) => (l === tv ? TV : 0));
        for (const q of kam.children) q.material.envMapIntensity = q.userData.env;
        U.lbBildTv.value = tvDuk.rt.texture;
      }
    }
    const nu = `${hall}|${miljo ? miljo.uuid : ''}|${lampor.map((l) => (l === tv ? '' : l.visible ? `${Math.round(l.intensity * 24)}${l.color.getHexString()}` : '-')).join('|')}`;
    let d = dukar.find((x) => x.nu === nu);
    if (!d) {
      d = dukar[0].nu && dukar[0].n >= dukar[1].n ? dukar[1] : dukar[0];
      d.rt = d.rt || duk();
      d.nu = nu;
      mala(d.rt, miljo, (l) => (l === tv || !l.visible ? 0 : l.intensity));
    }
    if (d.n === varv && varv) return;
    d.n = ++varv;
    U.lbBild.value = d.rt.texture;
    solFarg.copy(sol.color).multiplyScalar(sol.visible ? sol.intensity / Math.PI : 0);
    U2.lbSolF.value.copy(solFarg);
    for (const s of sorter.values()) s.sol.value.copy(solFarg).multiplyScalar(s.kd);
  }

  // Det som skymmer: kroppar som [matrixWorld, mitten, radierna] (högst sex) och bordet.
  const M = new THREE.Matrix4();
  const S = new THREE.Matrix4();
  function skymmer(kroppar) {
    kroppar.forEach(([varld, mi, ra], i) => {
      if (i >= KROPPAR) return;
      S.makeScale(ra.x, ra.y, ra.z).setPosition(mi);
      M.multiplyMatrices(varld, S).invert();
      const e = M.elements;
      for (let k = 0; k < 3; k++) U.lbKropp.value[i * 3 + k].set(e[k], e[4 + k], e[8 + k], e[12 + k]);
    });
  }

  // ---------- alla delar i ett svep (samla) ----------

  // Gänget är ett par hundra delar, och varje del var ett ritanrop med sitt eget material: i en svag
  // telefon var det anropen, i koden och i webbläsarens grafikprocess, som tog tiden. Alla delar utan
  // bild och genomskinlighet ligger nu i en enda geometri – färgen och rutorna i ljusbilden i hörnen –
  // och ritas med ett anrop. Var varje del står skrivs i en liten bild (lbLage), en rad per del, innan
  // gänget ritas (flytta). Delarna är kvar i figurerna, så att allt som flyttar dem fungerar som förut,
  // men i ett lager som kameran inte ser (LAGER). En del som byter form, material eller färg medan
  // rummet är igång tas ur geometrin och ritas för sig igen.
  const LAGER = 30;
  const KARTOR = ['map', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'lightMap'];
  let samling = null;
  const samlas = (x) => {
    const m = x.material;
    const g = x.geometry;
    if (!x.isMesh || x.isInstancedMesh || x.isSkinnedMesh || !m || Array.isArray(m) || !sorten.has(m)) return false;
    const { fin, egen } = sorten.get(m);
    return !fin && !egen && !m.transparent && !m.alphaTest && !m.flatShading && !m.polygonOffset && m.depthWrite && m.depthTest && m.side !== THREE.BackSide && m.opacity === 1
      && !(m.emissive.getHex() && m.emissiveIntensity) && !x.renderOrder && !KARTOR.some((k) => m[k]) && g.attributes.position && g.attributes.normal && !g.attributes.position.isInterleavedBufferAttribute && g.attributes.normal.array instanceof Float32Array && !Object.keys(g.morphAttributes).length && g.drawRange.count === Infinity;
  };
  function slapp() {
    if (!samling) return;
    for (const d of samling.delar) if (!d.ute) d.x.layers.set(0);
    for (const q of samling.natet) { q.removeFromParent(); q.geometry.dispose(); }
    samling.lage.dispose();
    samling = null;
  }
  function samla(rot) {
    slapp();
    const delar = [];
    rot.updateMatrixWorld(true);
    rot.traverse((x) => { if (samlas(x)) delar.push({ x, g: x.geometry, m: x.material, v: x.geometry.attributes.position.version, c: x.material.color.getHex(), ute: false }); });
    if (!delar.length) return;
    const data = new Float32Array(delar.length * 12);
    const lage = new THREE.DataTexture(data, 3, delar.length, THREE.RGBAFormat, THREE.FloatType);
    lage.needsUpdate = true;
    U2.lbLage.value = lage;
    const natet = [];
    const f = new THREE.Color();
    for (const sida of [THREE.FrontSide, THREE.DoubleSide]) {
      const L = delar.map((d, i) => [d, i]).filter(([d]) => d.m.side === sida);
      if (!L.length) continue;
      let hn = 0;
      let tn = 0;
      for (const [{ g }] of L) { hn += g.attributes.position.count; tn += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(hn * 3);
      const Nn = new Int16Array(hn * 4);
      const C = new Uint16Array(hn * 4);
      const R = new Uint16Array(hn * 4);
      const Dn = new Uint16Array(hn);
      const I = new Uint32Array(tn);
      let h = 0;
      let t = 0;
      for (const [{ x, g, m }, nr] of L) {
        const { s } = sorten.get(m);
        const [p, n, c] = [g.attributes.position, g.attributes.normal, m.vertexColors ? g.attributes.color : null];
        const ruta = [s.A.x, s.A.y, s.B.x, s.B.y].map((v) => Math.round(v * 65535));
        const kd = Math.round(s.kd * 65535);
        P.set(p.array.length === p.count * 3 ? p.array : p.array.subarray(0, p.count * 3), h * 3);
        const na = n.array;
        for (let i = 0, a = 0, b = h * 4; i < p.count; i++, a += 3, b += 4) {
          Nn[b] = na[a] * 32767; Nn[b + 1] = na[a + 1] * 32767; Nn[b + 2] = na[a + 2] * 32767;
        }
        // (färgen som roten ur, så att de mörka räcker till)
        f.copy(m.color);
        const rot2 = (v) => Math.sqrt(Math.min(1, v)) * 65535;
        const [fr, fg, fb] = [rot2(f.r), rot2(f.g), rot2(f.b)];
        for (let i = 0, b = h * 4; i < p.count; i++, b += 4) {
          if (c) { C[b] = rot2(f.r * c.getX(i)); C[b + 1] = rot2(f.g * c.getY(i)); C[b + 2] = rot2(f.b * c.getZ(i)); } else { C[b] = fr; C[b + 1] = fg; C[b + 2] = fb; }
          C[b + 3] = kd;
          R[b] = ruta[0]; R[b + 1] = ruta[1]; R[b + 2] = ruta[2]; R[b + 3] = ruta[3];
        }
        Dn.fill(nr, h, h + p.count);
        const N3 = g.index ? g.index.count : p.count;
        // (en spegelvänd del har hörnen åt andra hållet)
        const vand = x.matrixWorld.determinant() < 0;
        const ia = g.index ? g.index.array : null;
        if (!vand) for (let i = 0; i < N3; i++) I[t + i] = h + (ia ? ia[i] : i);
        else {
          for (let i = 0; i < N3; i++) {
            const k = i - (i % 3) + (2 - (i % 3));
            I[t + i] = h + (ia ? ia[k] : k);
          }
        }
        h += p.count;
        t += N3;
      }
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.BufferAttribute(P, 3));
      G.setAttribute('normal', new THREE.BufferAttribute(Nn, 4, true));
      G.setAttribute('lbFarg', new THREE.BufferAttribute(C, 4, true));
      G.setAttribute('lbRuta', new THREE.BufferAttribute(R, 4, true));
      G.setAttribute('lbDel', new THREE.BufferAttribute(Dn, 1));
      G.setIndex(new THREE.BufferAttribute(I, 1));
      // (three räknar annars ut ett klot kring alla hörn, för ordningen de ritas i)
      G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      const M2 = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAG, side: sida, defines: { LB_SAMLAD: '' }, uniforms: { ...U, ...U2, emissive: { value: new THREE.Color(0) } } });
      const q = new THREE.Mesh(G, M2);
      q.frustumCulled = false;
      q.matrixAutoUpdate = false;
      q.raycast = () => {};
      rot.add(q);
      natet.push(q);
    }
    for (const d of delar) d.x.layers.set(LAGER);
    samling = { delar, natet, lage, data };
  }
  // var delarna står nu (efter updateMatrixWorld)
  function flytta() {
    if (!samling) return;
    const { delar, data, lage } = samling;
    for (let i = 0; i < delar.length; i++) {
      const d = delar[i];
      const x = d.x;
      if (!d.ute && (x.geometry !== d.g || x.material !== d.m || d.g.attributes.position.version !== d.v || d.m.color.getHex() !== d.c)) { d.ute = true; x.layers.set(0); }
      let syns = !d.ute;
      for (let p = x; syns && p; p = p.parent) syns = p.visible;
      const o = i * 12;
      if (!syns) { data.fill(0, o, o + 12); continue; }
      const e = x.matrixWorld.elements;
      for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) data[o + k * 4 + j] = e[j * 4 + k];
    }
    lage.needsUpdate = true;
  }

  // Grafikprogrammen som ritar ljusbilden, byggda i bakgrunden (som program i rum-3d.js).
  // (med bilden som mål: three gör andra program till en duk som inte visas, utan ljuskurvan för skärmen)
  async function program(miljo) {
    scen.environment = miljo;
    const fr = r.getRenderTarget();
    r.setRenderTarget(dukar[0].rt);
    let v = null;
    try { v = r.compileAsync(scen, kam); } catch (err) { /* när bilden ritas */ }
    r.setRenderTarget(fr);
    try { await v; } catch (err) { /* när bilden ritas */ }
  }

  return { program, pa, samla, slapp, flytta, uppdatera, skymmer, bord: U.lbBord.value, prickar: U.lbPrick.value };
}
