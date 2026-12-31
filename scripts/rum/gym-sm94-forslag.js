// Förslag till SM-affischen i gymmet (2026-12-31): A Palmerna, B Klubbens egen, C Nittionian. g är 560 × 800.
// Riktigt: det 99:e svenska mästerskapet, Trelleborg 19–20 mars 1994. Viktklasserna är de som gällde 1993–1997.
import { lyftare } from './gym-sm94-lyftare.js';
const W = 560; const H = 800; const MX = W / 2;
const duk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const slump = (fro) => () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
const skriv = (g, s, x, y, px, f, { font = 'Anton', bredd = 0, ank = 'center', vikt = '', kant = 0, kf = '#000', sp = 0 } = {}) => { g.save(); g.font = `${vikt} ${px}px "${font}"`; g.letterSpacing = `${sp}px`; g.textAlign = ank; g.translate(x, y); if (bredd) g.scale(bredd / g.measureText(s).width, 1); if (kant) { g.lineJoin = 'round'; g.lineWidth = kant; g.strokeStyle = kf; g.strokeText(s, 0, 0); } g.fillStyle = f; g.fillText(s, 0, 0); g.restore(); };
const tejp = (g, st, f = 'rgba(224,204,150,.6)') => { for (const [x, y, a] of st) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = f; g.fillRect(-44, -13, 88, 26); g.restore(); } };
const HORN = [[28, 24, -0.78], [W - 28, 24, 0.78], [16, H - 14, 0.78], [W - 16, H - 14, -0.78]];
// vikt på mitten och på tvären, blekt och gulnad i kanterna
const aldra = (g, R, { blek = 0.1, slit = 2600 } = {}) => {
  g.fillStyle = `rgba(236,222,176,${blek})`; g.fillRect(0, 0, W, H);
  for (let i = 0; i < slit; i++) { g.fillStyle = `rgba(236,226,196,${0.08 + R() * 0.24})`; g.fillRect(R() * W, R() * H, 0.8 + R() * 1.6, 0.9); }
  for (const [x0, y0, x1, y1] of [[0, 400, W, 402], [281, 0, 280, H]]) { g.strokeStyle = 'rgba(255,250,232,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(40,26,10,.28)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0 + 2, y0 + 2); g.lineTo(x1 + 2, y1 + 2); g.stroke(); }
  const kr = g.createRadialGradient(MX, H / 2, 300, MX, H / 2, 540); kr.addColorStop(0, 'rgba(110,76,30,0)'); kr.addColorStop(1, 'rgba(110,76,30,.2)'); g.fillStyle = kr; g.fillRect(0, 0, W, H);
};
// lyftaren i tre toner med svart kontur (som i dagens affisch)
const tryck = (q, farger, kontur) => {
  const w = W * 2; const h = H * 2; const c = lyftare({ W: w, H: h, ...q }); const x = c.getContext('2d'); const b = x.getImageData(0, 0, w, h); const d = b.data; const n = w * h; const yta = new Uint8Array(n); const djup = new Uint8Array(n); const lj = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (d[i * 4 + 3] > 127) { lj[i] = d[i * 4]; yta[i] = Math.round(d[i * 4 + 1] / 255 * 16); djup[i] = d[i * 4 + 2]; }
  const kant = new Uint8Array(n); const o = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (let y = 2; y < h - 2; y++) for (let X = 2; X < w - 2; X++) { const i = y * w + X; for (const [a, e] of o) { const k = i + a * 2 + e * 2 * w; if (yta[i] !== yta[k] || Math.abs(djup[i] - djup[k]) > 3) { kant[i] = !yta[i] || !yta[k] ? 2 : 1; break; } } }
  for (let i = 0; i < n; i++) { const p = i * 4; if (!yta[i]) { d[p + 3] = 0; continue; } const f = farger(yta[i], lj[i] / 255); d[p] = f[0]; d[p + 1] = f[1]; d[p + 2] = f[2]; d[p + 3] = 255; }
  const [s, sg] = duk(w, h); const sb = sg.createImageData(w, h); for (const [niva, r] of [[1, kontur], [2, kontur * 1.9]]) { const rr = Math.ceil(r); for (let y = rr; y < h - rr; y++) for (let X = rr; X < w - rr; X++) if (kant[y * w + X] === niva) for (let v = -rr; v <= rr; v++) for (let u = -rr; u <= rr; u++) if (u * u + v * v <= r * r) { const p = ((y + v) * w + X + u) * 4; sb.data[p] = 20; sb.data[p + 1] = 14; sb.data[p + 2] = 30; sb.data[p + 3] = 255; } }
  x.putImageData(b, 0, 0); sg.putImageData(sb, 0, 0); x.drawImage(s, 0, 0); return c;
};
const F = { 1: ['#a4472c', '#e39a62', '#ffd9a6'], 2: ['#101a66', '#1f47d8', '#5f93ff'], 3: ['#3a1a0c', '#8c4a1c', '#c98238'], 4: ['#15121c', '#2d2938', '#6a6580'], 5: ['#7b7690', '#e4e2ee', '#ffffff'], 6: ['#2a1208', '#6e3812', '#b8702a'], 7: ['#4c4a63', '#b9bccf', '#ffffff'], 8: ['#7c0a1a', '#e01b2c', '#ff6b5e'], 9: ['#7c0a1a', '#e01b2c', '#ff6b5e'], 10: ['#a30f4d', '#f0307f', '#ff86b4'], 11: ['#d8cfb4', '#fff8e6', '#ffffff'], 12: ['#1a0a10', '#1a0a10', '#1a0a10'], 13: ['#8d8aa8', '#ececf4', '#ffffff'], 14: ['#a05e00', '#ffc21a', '#ffe680'] };
const P = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v.map(hex)]));

// en palm: stammen i ringar och bladen som bågar med flikar
const palm = (g, R, x, y, h, lut, f, s = 1) => {
  g.save(); g.fillStyle = g.strokeStyle = f; g.lineCap = 'round'; const tx = x + lut; const ty = y - h;
  for (let i = 0; i <= 40; i++) { const t = i / 40; const px = x + lut * t * t; const py = y - h * t; const b = (13 - 6 * t) * s + (i % 2 ? 1.6 : 0); g.fillRect(px - b / 2, py - h / 40, b, h / 40 + 1); }
  for (const [a, l] of [[-2.95, 1], [-2.5, 1.12], [-2.05, 1], [-1.6, 0.86], [-1.15, 1], [-0.68, 1.12], [-0.2, 1], [0.35, 0.78], [2.8, 0.78]]) {
    const L = 118 * l * s; const ex = tx + Math.cos(a) * L; const ey = ty + Math.sin(a) * L * 0.62 + 62 * s; const kx = tx + Math.cos(a) * L * 0.62; const ky = ty + Math.sin(a) * L * 0.92 - 12 * s;
    const pu = (t) => [(1 - t) ** 2 * tx + 2 * t * (1 - t) * kx + t * t * ex, (1 - t) ** 2 * ty + 2 * t * (1 - t) * ky + t * t * ey];
    g.lineWidth = 3.4 * s; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(kx, ky, ex, ey); g.stroke();
    for (let t = 0.1; t < 1; t += 0.035) { const [px, py] = pu(t); const [qx, qy] = pu(Math.min(1, t + 0.02)); const v = Math.atan2(qy - py, qx - px); const m = (30 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) + 5) * s; for (const z of [-1, 1]) { const w = v + z * (0.85 + R() * 0.12); g.lineWidth = 3.1 * s; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(w) * m, py + Math.sin(w) * m + 5 * s); g.stroke(); } }
  }
  g.beginPath(); g.arc(tx, ty + 3, 9 * s, 0, 7); g.fill(); g.restore();
};

// ---------- A Palmerna: dagens stil, men i Trelleborg ----------
export function A(g) {
  const R = slump(1994); g.fillStyle = '#efe9d6'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(16, 16, W - 32, H - 32); g.clip();
  g.fillStyle = '#0fb5ae'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(MX + 4, 330, 226, 0, 7); g.fill(); g.save(); g.clip();
  g.fillStyle = '#ff7a1c'; for (let j = 0, y = 300; y < 560; y += 7.5, j++) for (let x = 40 + (j % 2) * 7.5; x < 530; x += 15) { const r = Math.max(0, Math.min(1, (y - 320) / 190)) * 9.3; if (r > 0.3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } g.restore();
  // havet, färjan och vågorna
  g.fillStyle = '#2a1a6b'; g.fillRect(0, 486, W, 200); g.fillStyle = '#0fd0c4'; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const l = 14 + R() * 44; g.fillRect(R() * W, 500 + j * 17 + R() * 6, l, 3); }
  g.save(); g.translate(334, 486); g.fillStyle = '#140e1e'; g.beginPath(); g.moveTo(-6, -28); g.lineTo(172, -28); g.lineTo(160, 4); g.lineTo(10, 4); g.closePath(); g.fill(); g.fillStyle = '#fff8e6'; g.beginPath(); g.moveTo(2, -24); g.lineTo(166, -24); g.lineTo(162, -12); g.lineTo(7, -12); g.closePath(); g.fill(); g.fillRect(24, -58, 112, 30); g.fillRect(36, -72, 74, 14); g.fillStyle = '#140e1e'; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) g.fillRect(30 + i * 11.4, -53 + j * 11, 6.5, 5); g.fillStyle = '#f0307f'; g.fillRect(84, -94, 20, 24); g.fillStyle = '#140e1e'; g.fillRect(84, -94, 20, 6); g.restore();
  palm(g, R, 84, 660, 372, -10, '#140e1e', 1.12); palm(g, R, 528, 660, 330, 6, '#140e1e', 0.9);
  const c = tryck({ kam: [-1.75, 0.62, 3.05], mal: [0.03, 1.27, 0], f: 2.72, luta: -0.05, l1: [-0.35, 0.8, 0.75], l2: [0.9, 0.2, -0.3] }, (m, l) => (P[m] || P[1])[l < 0.3 ? 0 : l < 0.74 ? 1 : 2], 2.1); g.drawImage(c, 0, -6, W, H);
  g.fillStyle = '#f0307f'; g.fillRect(0, 566, W, 250); g.fillStyle = '#140e1e'; g.fillRect(0, 560, W, 7);
  skriv(g, 'TRELLEBORG', MX + 5, 690, 124, '#140e1e', { bredd: 476, kant: 13, kf: '#140e1e' }); skriv(g, 'TRELLEBORG', MX, 684, 124, '#ffd21f', { bredd: 476, kant: 6, kf: '#140e1e' });
  g.fillStyle = '#140e1e'; g.fillRect(0, 706, W, 100); skriv(g, 'SM I TYNGDLYFTNING', MX, 746, 34, '#ffffff', { bredd: 476 }); skriv(g, '19–20 MARS 1994', MX, 777, 24, '#0fd0c4', { sp: 3 });
  g.restore(); aldra(g, R); tejp(g, HORN);
}

// ---------- B Klubbens egen: svart och rött på gult papper, som klubben tryckte den ----------
const foto = (w, h, q, R) => {
  const [c, g] = duk(w, h); g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, w, h);
  g.filter = `blur(${w / 130}px)`; const tak = g.createLinearGradient(0, 0, 0, h); tak.addColorStop(0, '#1c1c1c'); tak.addColorStop(0.6, '#5a5a5a'); tak.addColorStop(1, '#2c2c2c'); g.fillStyle = tak; g.fillRect(0, 0, w, h);
  // ribbstolarna längs väggen, lamporna och publiken
  for (let i = 0; i < 5; i++) { const x = w * (0.02 + i * 0.205); g.fillStyle = '#8b8b8b'; for (let j = 0; j < 13; j++) g.fillRect(x, h * (0.2 + j * 0.043), w * 0.17, h * 0.011); g.fillStyle = '#a2a2a2'; g.fillRect(x, h * 0.17, w * 0.012, h * 0.62); g.fillRect(x + w * 0.16, h * 0.17, w * 0.012, h * 0.62); }
  g.fillStyle = '#ffffff'; for (const x of [0.16, 0.5, 0.86]) g.fillRect(w * (x - 0.09), h * 0.055, w * 0.18, h * 0.026);
  for (let rad = 0; rad < 3; rad++) for (let i = 0; i < 15; i++) { const x = w * ((i + (rad % 2) * 0.5) / 14 + (R() - 0.5) * 0.02); const y = h * (0.7 + rad * 0.075 + (R() - 0.5) * 0.015); const s = w * (0.02 + rad * 0.004); const k = 40 + R() * 90; g.fillStyle = `rgb(${k},${k},${k})`; g.beginPath(); g.ellipse(x, y + s * 2.6, s * 1.9, s * 2, 0, 0, 7); g.fill(); const u = 120 + R() * 70; g.fillStyle = `rgb(${u},${u},${u})`; g.beginPath(); g.ellipse(x, y, s * 0.86, s * 1.1, 0, 0, 7); g.fill(); g.fillStyle = '#1e1e1e'; g.beginPath(); g.ellipse(x, y - s * 0.5, s * 0.9, s * 0.7, 0, 0, 7); g.fill(); }
  g.filter = 'none';
  const l = lyftare({ W: w, H: h, ...q }); const x = l.getContext('2d'); const b = x.getImageData(0, 0, w, h); const d = b.data; const AL = { 1: 0.98, 2: 0.55, 3: 0.4, 4: 0.2, 5: 1, 6: 0.17, 7: 1, 8: 0.62, 9: 0.62, 10: 1, 11: 1, 12: 0.05, 13: 1.1, 14: 0.75 };
  for (let i = 0; i < w * h; i++) { const p = i * 4; if (d[p + 3] < 128) { d[p + 3] = 0; continue; } const v = Math.min(255, (d[p] / 255 * 1.06 + 0.07) * (AL[Math.round(d[p + 1] / 255 * 16)] || 0.9) * 262); d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255; }
  x.putImageData(b, 0, 0); g.filter = `blur(${w / 1100}px)`; g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, 0, w, h); g.drawImage(l, 0, 0); g.filter = 'none'; return c;
};
// rastret: prickar i 45 grader, stora där det är mörkt
const raster = (g, c, x0, y0, w, h, d, f) => {
  const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = c.width / w; g.fillStyle = f; g.beginPath();
  for (let j = 0, y = d / 4; y < h; y += d / 2, j++) for (let x = d / 4 + (j % 2) * d / 2; x < w; x += d) { let v = 0; let n = 0; for (const [a, b] of [[0, 0], [-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.25]]) { const X = Math.round((x + a * d) * s); const Y = Math.round((y + b * d) * s); if (X >= 0 && Y >= 0 && X < c.width && Y < c.height) { v += px[(Y * c.width + X) * 4]; n++; } } const m = 1 - v / n / 255; const r = Math.sqrt(Math.max(0, m * 1.06 - 0.03)) * d * 0.54; if (r > 0.25) { g.moveTo(x0 + x + r, y0 + y); g.arc(x0 + x, y0 + y, r, 0, 7); } }
  g.fill();
};
export function B(g) {
  const R = slump(99); const SV = '#1b1712'; const RO = '#c4231c'; const HV = 'Helvetica Neue';
  g.fillStyle = '#f2cf45'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,240,170,.18)' : 'rgba(120,80,10,.07)'; g.fillRect(R() * W, R() * H, 1 + R() * 5, 0.7); }
  skriv(g, '99:e SVENSKA MÄSTERSKAPET I', MX, 58, 26, SV, { font: HV, vikt: 'bold', bredd: 484 });
  skriv(g, 'TYNGDLYFTNING', MX, 142, 88, RO, { bredd: 484 });
  // fotot
  const fx = 38; const fy = 160; const fw = 484; const fh = 322; g.fillStyle = '#f7dc6c'; g.fillRect(fx, fy, fw, fh);
  const c = foto(1452, 966, { kam: [-0.95, 1.0, 3.2], mal: [-0.02, 1.71, 0], f: 5.1, luta: -0.03, l1: [-0.8, 0.42, 0.5], l2: [0.9, 0.5, 0.25] }, R); g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip(); raster(g, c, fx, fy, fw, fh, 3.1, SV); g.restore();
  // orten och dagarna
  skriv(g, 'TRELLEBORG', fx, 548, 58, SV, { ank: 'left', bredd: 262 }); g.fillStyle = RO; g.fillRect(314, 496, 208, 54); skriv(g, '19–20 MARS 1994', 418, 534, 30, '#f7dc6c', { bredd: 188 });
  // programmet
  g.fillStyle = SV; g.fillRect(fx, 562, fw, 2.4); g.fillRect(MX - 0.8, 572, 1.6, 96);
  const prog = (x, dag, rader) => { skriv(g, dag, x, 588, 17, SV, { font: HV, vikt: 'bold', ank: 'left' }); rader.forEach(([t, s], i) => { skriv(g, t, x, 610 + i * 19, 15, SV, { font: HV, vikt: '500', ank: 'left' }); skriv(g, s, x + 52, 610 + i * 19, 15, SV, { font: HV, vikt: '500', ank: 'left' }); }); };
  prog(fx, 'LÖRDAG', [['10.00', 'Damer, alla klasser'], ['12.00', '54, 59 och 64 kg'], ['14.00', '70 och 76 kg']]);
  prog(MX + 16, 'SÖNDAG', [['10.00', '83 och 91 kg'], ['12.00', '99 och 108 kg'], ['14.00', '+108 kg']]);
  g.fillStyle = SV; g.fillRect(fx, 676, fw, 2.4);
  skriv(g, 'Entré 40 kr. Barn gratis. Kaffe och korv.', MX, 700, 19, SV, { font: HV, vikt: 'bold', bredd: 484 });
  // annonserna längst ner
  const an = (x, w, rita) => { g.save(); g.translate(x, 714); g.strokeStyle = SV; g.lineWidth = 1.5; g.strokeRect(0, 0, w, 56); rita(w); g.restore(); };
  an(38, 156, (w) => { skriv(g, 'Hanssons Järn', w / 2, 27, 21, SV, { font: 'Alfa Slab One', bredd: 138 }); skriv(g, 'Vi har det tunga', w / 2, 45, 12, SV, { font: HV, vikt: '500' }); });
  an(202, 156, (w) => { palm(g, slump(7), 24, 50, 32, 2, SV, 0.2); skriv(g, 'Palmens', 96, 28, 25, SV, { font: 'Mr Dafoe' }); skriv(g, 'KONDITORI', 96, 45, 12, SV, { font: HV, vikt: 'bold', sp: 1.6 }); });
  an(366, 156, (w) => { g.fillStyle = SV; g.fillRect(0, 0, w, 56); skriv(g, 'SÖDERSLÄTTS', w / 2, 25, 19, '#f2cf45', { bredd: 134 }); skriv(g, 'BILSKOLA', w / 2, 46, 19, '#f2cf45', { bredd: 134 }); });
  // någon på AK Tretton har ringat in sin klass med kulspetspenna
  g.save(); g.strokeStyle = 'rgba(28,42,140,.9)'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = -2.4 + i / 60 * 7.1; const s = 1 + i * 0.0016; g[i ? 'lineTo' : 'moveTo'](MX + 119 + Math.cos(a) * 57 * s, 624 + Math.sin(a) * 12.5 * s + Math.cos(a) * -1.5); } g.stroke(); g.restore();
  g.save(); g.translate(470, 657); g.rotate(-0.09); skriv(g, 'Vi har en med!', 0, 0, 25, 'rgba(28,42,140,.92)', { font: 'Caveat', vikt: '700' }); g.restore();
  aldra(g, R, { blek: 0.05, slit: 900 });
  for (const [x, y] of [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]]) { g.fillStyle = 'rgba(60,34,8,.35)'; g.beginPath(); g.arc(x + 1.5, y + 2.5, 7.5, 0, 7); g.fill(); const m = g.createRadialGradient(x - 2, y - 2.5, 0.5, x, y, 7.5); m.addColorStop(0, '#fff6d0'); m.addColorStop(0.5, '#c9a24a'); m.addColorStop(1, '#7a5a1e'); g.fillStyle = m; g.beginPath(); g.arc(x, y, 6.8, 0, 7); g.fill(); }
}

// ---------- C Nittionian: siffrorna är skivstången ----------
export function C(g) {
  const R = slump(9); const SV = '#17140f'; const RO = '#d3281e'; const PA = '#efe6cd'; g.fillStyle = PA; g.fillRect(0, 0, W, H);
  const r = 112; const cy = 236; const CX = [MX - 124, MX + 124];
  for (const cx of CX) { g.strokeStyle = SV; g.lineWidth = 50; g.lineCap = 'butt'; g.beginPath(); g.moveTo(cx + r - 25, cy); g.bezierCurveTo(cx + r - 25, cy + 130, cx + 40, cy + 226, cx - 64, cy + 256); g.stroke(); }
  g.fillStyle = SV; g.fillRect(0, cy - 7, W, 14);
  for (const cx of CX) {
    g.fillStyle = PA; g.beginPath(); g.arc(cx, cy, r + 7, 0, 7); g.fill(); g.fillStyle = RO; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.strokeStyle = PA; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r - 15, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.stroke();
    for (const [s, v] of [['25', -Math.PI / 2], ['25', Math.PI / 2]]) { g.save(); g.translate(cx, cy); g.rotate(v + Math.PI / 2); skriv(g, s, 0, -58, 34, PA); g.restore(); }
    g.fillStyle = PA; g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); g.fillStyle = SV; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
  }
  skriv(g, 'SM I TYNGDLYFTNING', MX, 596, 62, SV, { bredd: 472 }); skriv(g, 'FÖR NITTIONIONDE GÅNGEN', MX, 640, 30, SV, { bredd: 472 });
  g.fillStyle = SV; g.fillRect(MX - 236, 658, 472, 6); skriv(g, 'TRELLEBORG', MX - 236, 716, 40, RO, { ank: 'left', bredd: 226 }); skriv(g, '19–20 MARS 1994', MX + 236, 716, 40, RO, { ank: 'right', bredd: 226 });
  aldra(g, R, { blek: 0.06 }); tejp(g, HORN);
}
