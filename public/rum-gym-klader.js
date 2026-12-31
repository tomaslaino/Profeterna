// Kläderna i gymmet (rum-gym.js): var och en har fyra uppsättningar, och vilken det blir lottas när man kommer, aldrig
// samma som förra gången (GARDEROB i webbläsaren). Stilla (calm, frys) har alla den första. ?rum-klader=0–3 för bilder.
//
// De ska gå att skilja åt utan färg: linne eller t-tröja, ljust eller mörkt, ränder, shorts eller långa byxor.
//
//   garderoben(OV, lever) → { dl, dt, dj }       OV: overallerna i rum-3d.js
//   monstra(THREE, m, kla, T, B)                 ränderna på tröjan (T: hur hög den är, B: halva bredden)
//
//   D: till bygget i rum-3d.js; byxa: långa byxor i glansigt tyg, eller mjuka (mjuka)
//   kant: halsen, fållen och ärmsluten; rand: [sort, färg]: tvar (tvärs över), langs (uppifrån och ner), ok (över
//   axlarna), sida (längs sidorna)

const LANG = (a, b, mjuka = false) => ({ D: { ben: 'lang', byxa: [a, b], ...(mjuka ? {} : { prassel: true }) }, mjuka });

const KLADER = (OV) => ({
  dl: [
    { D: {}, linne: true, troja: '#8f2430', tryck: ['13', '#f0e6cc', 170], balte: true, svett: '#f0ece0', shorts: '#23262c', strumpa: 22 },
    { D: {}, troja: '#a9a8a1', kant: '#2a2c31', tryck: ['TRETTON', '#26282d', 92], svett: '#23262c', shorts: '#7d1f2a', strumpa: 34 },
    { ...LANG('#8f908c', '#6d6e6b', true), linne: true, troja: '#1d1f24', kant: '#e8e2d2', rand: ['sida', '#e8e2d2'], tryck: ['13', '#f0e6cc', 170], svett: '#ece6d8' },
    { D: {}, troja: '#e6dfcd', kant: '#7d1f2a', rand: ['ok', '#8f2430'], balte: true, svett: '#8f2430', shorts: '#1f2126', strumpa: 22 },
  ],
  dt: [
    { D: {}, troja: '#c9c4b2', tryck: ['AKT', '#26324f', 120], band: '#c8313a', svett: '#c8313a', shorts: '#2b3448', strumpa: 24 },
    { D: {}, linne: true, troja: '#222c46', kant: '#e9e4d6', tryck: ['13', '#ece6d6', 160], svett: '#ece6d6', shorts: '#b9b4a4', strumpa: 38 },
    { ...LANG('#a3a29c', '#7f7e79', true), troja: '#1e2024', kant: '#1e2024', tryck: ['AKT', '#ece6d6', 120], band: '#ece6d6', svett: '#ece6d6' },
    { D: {}, linne: true, troja: '#e6e0cf', kant: '#26324f', rand: ['tvar', '#26324f'], band: '#c8313a', svett: '#26324f', shorts: '#23262c', strumpa: 24 },
  ],
  dj: [
    { ...LANG(OV.dj[0].c[0], OV.dj[0].c[3]), linne: true, troja: '#e9e4d6', tryck: ['13', '#1a5cab', 160], svett: '#1a5cab' },
    { D: {}, troja: '#e9e6dc', kant: '#1a4f96', rand: ['langs', '#1a5cab'], svett: '#e9e6dc', shorts: '#17386b', strumpa: 46 },
    { D: {}, linne: true, troja: '#1b2740', kant: '#e9e4d6', tryck: ['13', '#ece6d6', 170], balte: true, svett: '#e9e4d6', shorts: '#8b8c89', strumpa: 34 },
    { ...LANG('#1d2026', '#121418'), troja: '#96999a', kant: '#1a4f96', tryck: ['TRETTON', '#173f7d', 84], svett: '#1a5cab' },
  ],
});

const GARDEROB = 'gym-klader';
export function garderoben(OV, lever) {
  const K = KLADER(OV); const q = new URLSearchParams(location.search).get('rum-klader');
  let forra = {}; if (lever) try { forra = JSON.parse(localStorage.getItem(GARDEROB) || '{}') || {}; } catch { /* första gången */ }
  const nu = {};
  for (const k of Object.keys(K)) {
    const n = K[k].length; let i = Math.floor(Math.random() * n); if (i === forra[k]) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
    nu[k] = q != null ? Math.abs(Number(q) || 0) % n : lever ? i : 0;
  }
  if (lever && q == null) try { localStorage.setItem(GARDEROB, JSON.stringify(nu)); } catch { /* då kan det bli samma igen */ }
  return Object.fromEntries(Object.keys(K).map((k) => [k, K[k][nu[k]]]));
}

// Ränderna räknas ur var på tröjan man är, med mjuk kant på håll som på nära.
const RAND = {
  tvar: 'abs( fract( vTroja.y * 6.0 ) - 0.5 ) - 0.25',
  langs: 'abs( fract( vTroja.x * 2.5 + 0.5 ) - 0.5 ) - 0.25',
  ok: 'vTroja.y - 0.66',
  sida: 'abs( atan( vTroja.x, vTroja.z ) / 1.5708 - sign( vTroja.x ) ) * -1.0 + 0.17',
};
export function monstra(THREE, m, kla, T, B) {
  if (!kla.rand) return m;
  const [sort, farg] = kla.rand; const fore = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    fore.call(m, sh, r); Object.assign(sh.uniforms, { uRand: { value: new THREE.Color(farg) }, uMatt: { value: new THREE.Vector3(B, T, B) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uMatt; varying vec3 vTroja;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTroja = position / uMatt;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRand; varying vec3 vTroja;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ float rd = ${RAND[sort]}; float rw = max( fwidth( rd ), 0.004 ); diffuseColor.rgb = mix( diffuseColor.rgb, uRand, smoothstep( -rw, rw, rd ) ); }`);
  };
  m.customProgramCacheKey = () => `gymrand-${sort}`;
  return m;
}
