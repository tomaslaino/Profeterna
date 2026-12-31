// Affischen från SM i tyngdlyftning 1994, för gymmet AK Tretton (ritas i gym-saker.js när rummet räknas fram): lyftaren
// framför solen, havet, färjan och palmerna i Trelleborg, i samma starka färger som en sportaffisch från de åren. Orten och
// dagarna är de riktiga (källan står i README). Lyftaren (gym-sm94-lyftare.js) är ingen särskild person. Han trycks i tre
// toner per färg med svart kontur, så att han syns mot solen också i svartvitt. g är 560 × 800 och har redan fått sitt
// papper av gym-saker.js.
import { lyftare } from './gym-sm94-lyftare.js';
const W = 560; const H = 800; const MX = W / 2;
const duk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const slump = (fro = 1994) => () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
const skriv = (g, s, x, y, px, f, { bredd = 0, kant = 0, kf = '#000', sp = 0 } = {}) => { g.save(); g.font = `${px}px "Anton"`; g.letterSpacing = `${sp}px`; g.textAlign = 'center'; g.translate(x, y); if (bredd) g.scale(bredd / g.measureText(s).width, 1); if (kant) { g.lineJoin = 'round'; g.lineWidth = kant; g.strokeStyle = kf; g.strokeText(s, 0, 0); } g.fillStyle = f; g.fillText(s, 0, 0); g.restore(); };
// tiden: blekt av ljuset, vikt på mitten och på tvären, gulnad i kanterna och uppsatt med tejp
const aldra = (g, R) => {
  g.fillStyle = 'rgba(236,222,176,.1)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(236,226,196,${0.08 + R() * 0.24})`; g.fillRect(R() * W, R() * H, 0.8 + R() * 1.6, 0.9); }
  for (const [x0, y0, x1, y1] of [[0, 400, W, 402], [281, 0, 280, H]]) { g.strokeStyle = 'rgba(255,250,232,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(40,26,10,.28)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0 + 2, y0 + 2); g.lineTo(x1 + 2, y1 + 2); g.stroke(); }
  const kr = g.createRadialGradient(MX, H / 2, 300, MX, H / 2, 540); kr.addColorStop(0, 'rgba(110,76,30,0)'); kr.addColorStop(1, 'rgba(110,76,30,.2)'); g.fillStyle = kr; g.fillRect(0, 0, W, H);
  for (const [x, y, a] of [[28, 24, -0.78], [W - 28, 24, 0.78], [16, H - 14, 0.78], [W - 16, H - 14, -0.78]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(224,204,150,.6)'; g.fillRect(-44, -13, 88, 26); g.restore(); }
};
// lyftaren i tre toner med svart kontur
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

export function sm94(g) {
  const R = slump(); g.fillStyle = '#efe9d6'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(16, 16, W - 32, H - 32); g.clip();
  // himlen och solen, som går över i orange raster
  g.fillStyle = '#0fb5ae'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(MX + 4, 330, 226, 0, 7); g.fill(); g.save(); g.clip();
  g.fillStyle = '#ff7a1c'; for (let j = 0, y = 300; y < 560; y += 7.5, j++) for (let x = 40 + (j % 2) * 7.5; x < 530; x += 15) { const r = Math.max(0, Math.min(1, (y - 320) / 190)) * 9.3; if (r > 0.3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } g.restore();
  // havet, färjan och vågorna
  g.fillStyle = '#2a1a6b'; g.fillRect(0, 486, W, 200); g.fillStyle = '#0fd0c4'; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const l = 14 + R() * 44; g.fillRect(R() * W, 500 + j * 17 + R() * 6, l, 3); }
  g.save(); g.translate(334, 486); g.fillStyle = '#140e1e'; g.beginPath(); g.moveTo(-6, -28); g.lineTo(172, -28); g.lineTo(160, 4); g.lineTo(10, 4); g.closePath(); g.fill(); g.fillStyle = '#fff8e6'; g.beginPath(); g.moveTo(2, -24); g.lineTo(166, -24); g.lineTo(162, -12); g.lineTo(7, -12); g.closePath(); g.fill(); g.fillRect(24, -58, 112, 30); g.fillRect(36, -72, 74, 14); g.fillStyle = '#140e1e'; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) g.fillRect(30 + i * 11.4, -53 + j * 11, 6.5, 5); g.fillStyle = '#f0307f'; g.fillRect(84, -94, 20, 24); g.fillStyle = '#140e1e'; g.fillRect(84, -94, 20, 6); g.restore();
  // palmerna, och lyftaren framför dem
  palm(g, R, 84, 660, 372, -10, '#140e1e', 1.12); palm(g, R, 528, 660, 330, 6, '#140e1e', 0.9);
  const c = tryck({ kam: [-1.75, 0.62, 3.05], mal: [0.03, 1.27, 0], f: 2.72, luta: -0.05, l1: [-0.35, 0.8, 0.75], l2: [0.9, 0.2, -0.3] }, (m, l) => (P[m] || P[1])[l < 0.3 ? 0 : l < 0.74 ? 1 : 2], 2.1); g.drawImage(c, 0, -6, W, H);
  // orten och dagarna
  g.fillStyle = '#f0307f'; g.fillRect(0, 566, W, 250); g.fillStyle = '#140e1e'; g.fillRect(0, 560, W, 7);
  skriv(g, 'TRELLEBORG', MX + 5, 690, 124, '#140e1e', { bredd: 476, kant: 13, kf: '#140e1e' }); skriv(g, 'TRELLEBORG', MX, 684, 124, '#ffd21f', { bredd: 476, kant: 6, kf: '#140e1e' });
  g.fillStyle = '#140e1e'; g.fillRect(0, 706, W, 100); skriv(g, 'SM I TYNGDLYFTNING', MX, 746, 34, '#ffffff', { bredd: 476 }); skriv(g, '19–20 MARS 1994', MX, 777, 24, '#0fd0c4', { sp: 3 });
  g.restore(); aldra(g, R);
}
