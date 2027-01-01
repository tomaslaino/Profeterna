// Raketerna i tobaksaffärens fönster på nyårsnatten (rum-stunder.js säger hur mycket som smäller, raketer). En egen
// duk bakom väggens glas, ovanpå utsikten: raketen stiger, spricker i en krysantemum, en ring eller en pil som
// regnar ner, och blinkar ut. Allt är räkning ur klockan: samma tid ger samma himmel, och inget sparas mellan bilderna.
// Duken är grov (rad bildpunkter per px) och förstorad: genom det immiga glaset ska det vara mjukt.
//
// raketer(el, { niva() → 0–1, sken(farg, styrka), rad }) → { rita(t), stang() }; rita anropas i gängets takt.

const RUTA = { x: 44, y: 110, w: 920, h: 480 };
const PER = 0.34;
const TAK = 4.2;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const PALETT = [['#ffc23a', '#fff0b0'], ['#ff3d2e', '#ffb080'], ['#2dff8e', '#d8ffe8'], ['#4f9dff', '#dcebff'], ['#ff4fc8', '#ffd0f0'], ['#ffe9b0', '#ffb020'], ['#a86bff', '#ffd0ff']];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');

export function raketer(el, { niva, sken, rad: RAD = 0.9 }) {
  const c = document.createElement('canvas');
  c.className = 'rum-raketer';
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = `position:absolute; left:${RUTA.x}px; top:${RUTA.y}px; width:${RUTA.w}px; height:${RUTA.h}px; pointer-events:none`;
  c.width = Math.round(RUTA.w * RAD);
  c.height = Math.round(RUTA.h * RAD);
  const g = c.getContext('2d');
  el.querySelector('#rum-ute').after(c);

  // raketen i lucka n: när, var, hur stor och vilken sort – eller null
  function raket(n, N) {
    if (hash(n * 1.73 + 0.2) > N * 0.92) return null;
    const P = PALETT[Math.floor(hash(n * 2.31) * PALETT.length)];
    // (i dörrens glas, och oftast i fönstret: till vänster och i mitten, där man ser mest)
    const r = hash(n * 3.7 + 0.5);
    const x = r < 0.16 ? 60 + 90 * hash(n * 5.1) : 230 + 430 * hash(n * 5.1);
    return { t0: n * PER + PER * hash(n * 7.9), x, y: 66 + 130 * hash(n * 4.3) ** 1.2, R: 74 + 76 * hash(n * 6.1), sort: ['kry', 'kry', 'ring', 'pil', 'kry', 'dubbel'][Math.floor(hash(n * 8.7) * 6)], P: P.map(rgb), upp: 0.75 + 0.4 * hash(n * 9.1), dx: 30 * (hash(n * 2.9) - 0.5), n };
  }
  const streck = (x0, y0, x1, y1, b, farg, a) => {
    g.strokeStyle = `rgba(${farg},${(a * 0.34).toFixed(3)})`;
    g.lineWidth = b * 4;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = `rgba(${farg},${a.toFixed(3)})`;
    g.lineWidth = b;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  function en(k, t) {
    const u0 = t - k.t0;
    if (u0 < 0) return 0;
    if (u0 < k.upp) {
      // på väg upp
      const e = (v) => 1 - (1 - v) ** 1.8;
      const at = (v) => [k.x - k.dx * (1 - e(v)), k.y + (RUTA.h * 0.72 - k.y) * (1 - e(v))];
      const [x1, y1] = at(u0 / k.upp);
      const [x0, y0] = at(Math.max(0, u0 / k.upp - 0.1));
      streck(x0, y0, x1, y1, 1.5, '255,214,150', 0.75);
      return 0;
    }
    const u = u0 - k.upp;
    const pil = k.sort === 'pil';
    const LIV = pil ? 2.9 : 2;
    if (u > LIV) return 0;
    // smällen: ett sken som dör ut
    const bl = Math.exp(-u * 5.5);
    const gl = g.createRadialGradient(k.x, k.y, 0, k.x, k.y, k.R * 1.7);
    const s = 0.75 * bl + 0.26 * (1 - u / LIV);
    gl.addColorStop(0, `rgba(${k.P[0]},${s.toFixed(3)})`);
    gl.addColorStop(0.4, `rgba(${k.P[0]},${(s * 0.32).toFixed(3)})`);
    gl.addColorStop(1, `rgba(${k.P[0]},0)`);
    g.fillStyle = gl;
    g.fillRect(k.x - k.R * 1.7, k.y - k.R * 1.7, k.R * 3.4, k.R * 3.4);
    const N = k.sort === 'ring' ? 34 : pil ? 46 : 62;
    const fall = pil ? 30 : 15;
    for (let i = 0; i < N; i++) {
      const h1 = hash(k.n * 13.7 + i * 1.9);
      const a = (i / N) * 2 * Math.PI + (k.sort === 'ring' ? 0 : 1.7 * h1);
      // (jämnt fördelat på ett klot som ses från sidan)
      const z = k.sort === 'ring' ? 0 : 2 * hash(k.n * 3.3 + i * 4.1) - 1;
      const rr = Math.sqrt(1 - z * z) * k.R * (k.sort === 'dubbel' && i % 3 === 0 ? 0.5 : 1) * (0.9 + 0.2 * h1);
      const ky = k.sort === 'ring' ? 0.42 : 1;
      const at = (v) => { const e = 1 - Math.exp(-(pil ? 2.2 : 3.4) * v); return [k.x + Math.cos(a) * rr * e, k.y + Math.sin(a) * rr * e * ky + fall * v * v]; };
      const liv = LIV * (0.72 + 0.28 * hash(i * 5.3 + k.n));
      if (u > liv) continue;
      const w = 1 - u / liv;
      const gnist = u > liv * 0.55 ? (hash(Math.floor(t * 24) * 1.3 + i * 7.7) < 0.5 ? 1 : 0.18) : 1;
      const [x1, y1] = at(u);
      const [x0, y0] = at(Math.max(0, u - (pil ? 0.3 : 0.17)));
      streck(x0, y0, x1, y1, pil ? 1.7 : 2.3, k.sort === 'dubbel' && i % 3 === 0 ? k.P[1] : u < 0.12 ? '255,250,235' : k.P[i % 5 === 0 ? 1 : 0], Math.min(1, w * 1.25) * gnist);
    }
    return bl;
  }
  let tomt = true;
  function rita(t) {
    const N = niva();
    if (N <= 0) {
      if (!tomt) { g.clearRect(0, 0, c.width, c.height); tomt = true; if (sken) sken(null, 0); }
      return false;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(RAD, 0, 0, RAD, 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    const n1 = Math.floor(t / PER);
    let bast = 0;
    let farg = null;
    for (let n = n1 - Math.ceil(TAK / PER); n <= n1; n++) {
      const k = raket(n, N);
      if (!k) continue;
      const b = en(k, t) * (k.R / 110);
      if (b > bast) { bast = b; farg = k.P[0]; }
    }
    tomt = false;
    // (det starkaste skenet just nu faller på gänget)
    if (sken) sken(farg, bast);
    return true;
  }
  return { rita, stang: () => c.remove() };
}
