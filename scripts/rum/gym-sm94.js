import { lyftare } from './gym-sm94-lyftare.js';
export function sm94(g, val, { W = 560, H = 800 } = {}) {
  let fro = 1994; const R = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
  const MX = W / 2; const duk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const poly = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };
  const text = (s, x, y, bredd, px, f, { font = 'Anton', kant = 0, kf = '#000' } = {}) => { g.save(); g.font = `${px}px "${font}"`; g.textAlign = 'center'; const k = bredd ? bredd / g.measureText(s).width : 1; g.translate(x, y); g.scale(k, 1); if (kant) { g.lineJoin = 'round'; g.lineWidth = kant; g.strokeStyle = kf; g.strokeText(s, 0, 0); } g.fillStyle = f; g.fillText(s, 0, 0); g.restore(); };
  // rasterprickar i en rät vinkel: storleken följer t(x, y) 0–1
  const prickar = (f, d, x0, y0, x1, y1, t) => { g.fillStyle = f; for (let j = 0, y = y0; y < y1; y += d / 2, j++) for (let x = x0 + (j % 2) * d / 2; x < x1; x += d) { const r = Math.max(0, Math.min(1, t(x, y))) * d * 0.62; if (r > 0.3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } };
  // trycket: varje yta i tre toner, med svart kontur runt om (ur stil 'plan')
  const tryck = (q, farger, kontur) => {
    const w = W * 2; const h = H * 2; const c = lyftare({ W: w, H: h, stil: 'plan', ...q }); const x = c.getContext('2d'); const b = x.getImageData(0, 0, w, h); const d = b.data; const n = w * h; const yta = new Uint8Array(n); const djup = new Uint8Array(n); const lj = new Uint8Array(n);
    for (let i = 0; i < n; i++) { if (d[i * 4 + 3] > 127) { lj[i] = d[i * 4]; yta[i] = Math.round(d[i * 4 + 1] / 255 * 16); djup[i] = d[i * 4 + 2]; } }
    const kant = new Uint8Array(n); const o = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (let y = 2; y < h - 2; y++) for (let X = 2; X < w - 2; X++) { const i = y * w + X; for (const [a, e] of o) { const k = i + a * 2 + e * 2 * w; if (yta[i] !== yta[k] || Math.abs(djup[i] - djup[k]) > 3) { kant[i] = !yta[i] || !yta[k] ? 2 : 1; break; } } }
    for (let i = 0; i < n; i++) { const p = i * 4; if (!yta[i]) { d[p + 3] = 0; continue; } const f = farger(yta[i], lj[i] / 255); d[p] = f[0]; d[p + 1] = f[1]; d[p + 2] = f[2]; d[p + 3] = 255; }
    const [s, sg] = duk(w, h); const sb = sg.createImageData(w, h); for (const [niva, r] of [[1, kontur], [2, kontur * 1.9]]) { const rr = Math.ceil(r); for (let y = rr; y < h - rr; y++) for (let X = rr; X < w - rr; X++) if (kant[y * w + X] === niva) for (let v = -rr; v <= rr; v++) for (let u = -rr; u <= rr; u++) if (u * u + v * v <= r * r) { const p = ((y + v) * w + X + u) * 4; sb.data[p] = 20; sb.data[p + 1] = 14; sb.data[p + 2] = 30; sb.data[p + 3] = 255; } }
    x.putImageData(b, 0, 0); sg.putImageData(sb, 0, 0); x.drawImage(s, 0, 0); return c;
  };
  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));

  if (val === 'a') {
    // vinklarnas och mönstrens år: lila, rosa, turkost och gult, och ett tryck med svart kontur
    g.fillStyle = '#efe9d6'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(16, 16, W - 32, H - 32); g.clip();
    g.fillStyle = '#2a1a6b'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,110,230,.55)'; g.lineWidth = 1.6; for (let i = -10; i < 34; i++) { g.beginPath(); g.moveTo(i * 28, 0); g.lineTo(i * 28 - 120, H); g.stroke(); g.beginPath(); g.moveTo(0, i * 28); g.lineTo(W, i * 28 + 80); g.stroke(); }
    poly('#0fb5ae', [0, 0], [300, 0], [0, 330]); poly('#f0307f', [W, 210], [W, 640], [210, 640]);
    g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(MX + 6, 338, 218, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(MX + 6, 338, 218, 0, 7); g.clip(); prickar('#ff7a1c', 15, 40, 330, 520, 570, (x, y) => (y - 340) / 210); g.restore();
    const orm = (x, y, l, a, f, b = 9) => { g.save(); g.translate(x, y); g.rotate(a); for (const [ff, bb] of [['#140e1e', b + 7], [f, b]]) { g.strokeStyle = ff; g.lineWidth = bb; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= l; i++) g[i ? 'lineTo' : 'moveTo'](i * 17, i % 2 ? 15 : -15); g.stroke(); } g.restore(); };
    orm(44, 520, 5, -0.5, '#0fd0c4'); orm(434, 74, 5, 0.25, '#ffd21f'); orm(452, 512, 4, -0.9, '#ffffff', 7);
    for (const [x, y, s, a, f] of [[70, 420, 26, 0.3, '#ffd21f'], [500, 300, 22, 1.1, '#0fd0c4'], [52, 250, 17, 2.2, '#f0307f'], [512, 160, 18, 0.6, '#f0307f']]) { g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round'; g.strokeStyle = '#140e1e'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -s); g.lineTo(s, s * 0.8); g.lineTo(-s, s * 0.8); g.closePath(); g.stroke(); g.fillStyle = f; g.fill(); g.restore(); }
    const F = { 1: ['#a4472c', '#e39a62', '#ffd9a6'], 2: ['#101a66', '#1f47d8', '#5f93ff'], 3: ['#3a1a0c', '#8c4a1c', '#c98238'], 4: ['#15121c', '#2d2938', '#6a6580'], 5: ['#7b7690', '#e4e2ee', '#ffffff'], 6: ['#2a1208', '#6e3812', '#b8702a'], 7: ['#4c4a63', '#b9bccf', '#ffffff'], 8: ['#7c0a1a', '#e01b2c', '#ff6b5e'], 9: ['#7c0a1a', '#e01b2c', '#ff6b5e'], 10: ['#a30f4d', '#f0307f', '#ff86b4'], 11: ['#d8cfb4', '#fff8e6', '#ffffff'], 12: ['#1a0a10', '#1a0a10', '#1a0a10'], 13: ['#8d8aa8', '#ececf4', '#ffffff'], 14: ['#a05e00', '#ffc21a', '#ffe680'] };
    const P = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v.map(hex)]));
    const c = tryck({ kam: [-1.75, 0.62, 3.05], mal: [0.03, 1.27, 0], f: 2.72, luta: -0.05, l1: [-0.35, 0.8, 0.75], l2: [0.9, 0.2, -0.3] }, (m, l) => (P[m] || P[1])[l < 0.3 ? 0 : l < 0.74 ? 1 : 2], 2.1);
    g.drawImage(c, 0, -6, W, H);
    // namnet på ett penseldrag över benen
    poly('#0fb5ae', [0, 700], [W, 650], [W, H], [0, H]); g.save(); g.translate(MX, 606); g.rotate(-0.09); g.transform(1, 0, -0.16, 1, 0, 0);
    poly('#140e1e', [-330, 40], [330, 40], [330, 126], [-330, 126]); poly('#f0307f', [-330, -62], [330, -78], [330, 60], [-330, 62]);
    text('SM 1994', 6, 60, 452, 158, '#140e1e', { kant: 14, kf: '#140e1e' }); text('SM 1994', 0, 52, 452, 158, '#ffd21f', { kant: 7, kf: '#140e1e' });
    text('TYNGDLYFTNING', -2, 116, 470, 50, '#ffffff'); g.restore();
    text('SPORTHALLEN 12–13 MARS', MX, 774, 452, 34, '#140e1e');
    g.restore();
  }
  if (val === 'b') {
    // ett foto i grovt raster, tryckt i svart och varselorange
    const OR = '#ff5a1f'; g.fillStyle = OR; g.fillRect(0, 0, W, H);
    text('SM', MX, 336, 520, 378, '#141214');
    const w = W * 2; const h = H * 2; const c = lyftare({ W: w, H: h, kam: [-0.62, 0.98, 2.3], mal: [0.02, 1.53, 0], f: 2.55, luta: -0.07, l1: [-0.62, 0.42, 0.75], l2: [0.95, 0.3, -0.35], f1: [1.25, 1.25, 1.25], f2: [1.5, 1.5, 1.5], fy: [0.04, 0.04, 0.04] });
    const b = c.getContext('2d').getImageData(0, 0, w, h); const d = b.data; const gra = new Float32Array(w * h); for (let i = 0; i < w * h; i++) gra[i] = (d[i * 4] * 0.35 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.15) / 255;
    const D = 7.6; const ca = Math.cos(0.785); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; const u = (x * ca + y * ca) / D; const v = (y * ca - x * ca) / D; const r = (Math.cos(u * 6.2832) + Math.cos(v * 6.2832)) * 0.25 + 0.5; const t = Math.min(1, Math.max(0, (gra[i] - 0.1) * 1.25)); const s = Math.min(1, Math.max(0, (t - (0.06 + r * 0.88)) * 5 + 0.5)); d[i * 4] = 20 + s * 223; d[i * 4 + 1] = 18 + s * 220; d[i * 4 + 2] = 20 + s * 201; }
    c.getContext('2d').putImageData(b, 0, 0); { const [k, q] = duk(w, h); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#f3eedd'; q.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) g.drawImage(k, Math.cos(i * 0.2618) * 5, 14 + Math.sin(i * 0.2618) * 5, W, H); } g.drawImage(c, 0, 14, W, H);
    g.fillStyle = '#f3eedd'; g.fillRect(0, 640, W, 160); g.fillStyle = '#141214'; g.fillRect(0, 634, W, 7);
    text('TYNGDLYFTNING', MX, 716, 512, 74, '#141214'); g.save(); g.textAlign = 'left'; g.font = '34px Anton'; g.fillStyle = OR; g.fillText('12–13 MARS 1994', 24, 762); g.textAlign = 'right'; g.fillStyle = '#141214'; g.fillText('SPORTHALLEN', W - 24, 762); g.restore();
  }
  if (val === 'c') {
    // luftpensel: rymden, laserrutnätet och bokstäver i krom
    const gr = g.createLinearGradient(0, 0, 0, H); for (const [t, f] of [[0, '#05031a'], [0.3, '#1c0b52'], [0.55, '#7a1a8c'], [0.66, '#ff4fa0'], [0.69, '#ffd0a0'], [0.695, '#0a0424'], [1, '#02010c']]) gr.addColorStop(t, f); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; const s = R() ** 4 * 2.6 + 0.5; g.beginPath(); g.arc(R() * W, R() * 380, s, 0, 7); g.fill(); }
    const Y = 555; g.lineWidth = 1.6; for (let i = -24; i <= 24; i++) { g.strokeStyle = 'rgba(60,230,255,.75)'; g.beginPath(); g.moveTo(MX + i * 16, Y); g.lineTo(MX + i * 130, H); g.stroke(); } for (let i = 0; i < 13; i++) { const y = Y + 250 * (i / 12) ** 2.2; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // blixten bakom skivstången
    const blixt = (x0, y0, x1, y1, b) => { const p = [[x0, y0]]; for (let i = 1; i < 13; i++) p.push([x0 + (x1 - x0) * i / 13 + (R() - 0.5) * 44, y0 + (y1 - y0) * i / 13 + (R() - 0.5) * 24]); p.push([x1, y1]); for (const [f, l, bl] of [['rgba(90,150,255,.9)', b * 4, 16], ['#e8f4ff', b, 5]]) { g.save(); g.shadowColor = '#5aa0ff'; g.shadowBlur = bl * 2; g.strokeStyle = f; g.lineWidth = l; g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); g.restore(); } };
    blixt(20, 10, 130, 330, 2.6); blixt(545, 6, 430, 360, 2.4); blixt(90, 200, 10, 420, 1.6); blixt(470, 210, 556, 440, 1.6);
    const gl = g.createRadialGradient(MX, 300, 20, MX, 300, 270); gl.addColorStop(0, 'rgba(255,190,240,.85)'); gl.addColorStop(0.4, 'rgba(210,70,220,.42)'); gl.addColorStop(1, 'rgba(120,30,200,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    const c = lyftare({ W: W * 2, H: H * 2, kam: [1.15, 0.3, 3.5], mal: [0, 1.24, 0], f: 2.68, luta: 0.04, l1: [-0.45, 0.7, 0.7], l2: [0.8, 0.25, -0.55], f1: [1.5, 1.3, 1.35], f2: [0.5, 2.2, 3.4], fy: [0.26, 0.12, 0.32] }); g.drawImage(c, 0, -18, W, H);
    // kromet: himmel, horisont och mark i bokstäverna
    const krom = (s, y, bredd, px) => { const [k, q] = duk(W * 2, 460); q.scale(2, 2); q.font = `${px}px Anton`; q.textAlign = 'center'; q.translate(MX, 185); q.transform(bredd / q.measureText(s).width, 0, -0.12, 1, 0, 0); const h = px * 0.86; const kr = q.createLinearGradient(0, -h, 0, 0); for (const [t, f] of [[0, '#f4fbff'], [0.2, '#8fd0ff'], [0.46, '#2a4fc0'], [0.52, '#0b0f3c'], [0.55, '#ff9a5a'], [0.7, '#ffe9c0'], [0.86, '#ffffff'], [1, '#c06ad0']]) kr.addColorStop(t, f); q.lineJoin = 'round'; q.lineWidth = 20; q.strokeStyle = '#0a0424'; q.strokeText(s, 3, 4); q.lineWidth = 10; q.strokeStyle = '#e9f3ff'; q.strokeText(s, 0, 0); q.lineWidth = 4; q.strokeStyle = '#1b1560'; q.strokeText(s, 0, 0); q.fillStyle = kr; q.fillText(s, 0, 0); g.drawImage(k, 0, y - 185, W, 230); };
    krom('SM 1994', 706, 486, 176);
    g.save(); g.translate(MX + 4, 742); g.rotate(-0.07); g.font = '78px "Mr Dafoe"'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 13; g.strokeStyle = '#12052e'; g.strokeText('Tyngdlyftning', 0, 0); g.shadowColor = '#ff2fa0'; g.shadowBlur = 24; g.fillStyle = '#ff62b8'; g.fillText('Tyngdlyftning', 0, 0); g.shadowBlur = 0; g.fillStyle = '#ffd6ee'; g.globalAlpha = 0.35; g.fillText('Tyngdlyftning', -1, -2); g.restore();
    text('SPORTHALLEN 12–13 MARS', MX, 786, 360, 23, '#bfe9ff');
    for (const [x, y, s] of [[88, 566, 40], [474, 596, 30], [128, 122, 34], [420, 92, 26]]) { g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; for (const a of [0, 1.5708]) { g.save(); g.rotate(a); const q = g.createLinearGradient(-s, 0, s, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, s, 2.2, 0, 0, 7); g.fill(); g.restore(); } const q = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.5); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(180,220,255,0)'); g.fillStyle = q; g.fillRect(-s, -s, s * 2, s * 2); g.restore(); }
  }
  // tiden: blekt av lysrören, vikt på mitten och på tvären, och uppsatt med tejp
  g.fillStyle = 'rgba(236,222,176,.1)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(236,226,196,${0.08 + R() * 0.24})`; g.fillRect(R() * W, R() * H, 0.8 + R() * 1.6, 0.9); }
  for (const [x0, y0, x1, y1] of [[0, 400, W, 402], [281, 0, 280, H]]) { g.strokeStyle = 'rgba(255,250,232,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(40,26,10,.3)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0 + 2, y0 + 2); g.lineTo(x1 + 2, y1 + 2); g.stroke(); }
  const kr = g.createRadialGradient(MX, H / 2, 300, MX, H / 2, 540); kr.addColorStop(0, 'rgba(110,76,30,0)'); kr.addColorStop(1, 'rgba(110,76,30,.2)'); g.fillStyle = kr; g.fillRect(0, 0, W, H);
  for (const [x, y, a] of [[28, 24, -0.78], [W - 28, 24, 0.78], [16, H - 14, 0.78], [W - 16, H - 14, -0.78]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(224,204,150,.6)'; g.fillRect(-44, -13, 88, 26); g.restore(); }
}
