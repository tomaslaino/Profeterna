// De äkta planscherna i gymmet AK Tretton (ritas i gym-saker.js när rummet räknas fram). Bilderna är inskannade original
// som är fria att använda (planscher/, källorna står i README), och här läggs bara tiden i källaren till: papperet har
// gulnat lite, det svarta har bleknat, vecken syns och någon har satt upp dem med tejp eller häftstift.
export const PLANSCHER = {
  ventura: { fil: 'ventura-1988.jpg', snitt: [0, 0, 1, 1], filter: 'brightness(1.45) saturate(.88)', ton: '#f6efe0', svart: '#1f1c1e', r: 0.36, veck: [[0.5, 0], [0, 0.5]], fast: 'tejp' },
  sandow: { fil: 'sandow-1894.jpg', snitt: [0.012, 0.008, 0.976, 0.984], filter: 'brightness(1.28) saturate(.95)', ton: '#f3e6c4', svart: '#211b13', r: 0.7, veck: [], fast: 'stift' },
  roeber: { fil: 'roeber-1898.jpg', snitt: [0.004, 0.006, 0.992, 0.988], filter: 'saturate(.2) contrast(1.35) brightness(1.08)', ton: '#f0e0b6', svart: '#1c160f', r: 0.8, veck: [], fast: 'stift' },
};
export async function hamtaPlanscher() {
  await Promise.all(Object.values(PLANSCHER).map(async (p) => { const b = new Image(); b.src = `/skiss/rum/planscher/${p.fil}`; await b.decode(); p.bild = b; p.form = (b.width * p.snitt[2]) / (b.height * p.snitt[3]); }));
}
export function plansch(g, W, H, p, { R, flackar }) {
  const b = p.bild; const [sx, sy, sw, sh] = p.snitt;
  g.filter = p.filter; g.drawImage(b, sx * b.width, sy * b.height, sw * b.width, sh * b.height, 0, 0, W, H); g.filter = 'none';
  g.globalCompositeOperation = 'multiply'; g.fillStyle = p.ton; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen'; g.fillStyle = p.svart; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  flackar(g, W, H, 7, (a) => `rgba(120,84,30,${a})`, 0.03, 0.09, W * 0.1, W * 0.45);
  // vecken: papperet har brutits, med en ljus kant där färgen har spruckit och en skugga bredvid
  for (const [x, y] of p.veck) {
    const l = x ? H : W; for (let i = 0; i < l; i += 3) { const q = 0.1 + R() * 0.22; const d = (R() - 0.5) * 1.6; g.fillStyle = `rgba(235,226,206,${q})`; if (x) g.fillRect(x * W + d, i, 1.6, 3); else g.fillRect(i, y * H + d, 3, 1.6); }
    const s = x ? g.createLinearGradient(x * W, 0, x * W + 26, 0) : g.createLinearGradient(0, y * H, 0, y * H + 26); s.addColorStop(0, 'rgba(255,250,235,.07)'); s.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = s; if (x) g.fillRect(x * W, 0, 26, H); else g.fillRect(0, y * H, W, 26);
  }
  // kanterna är nötta: papperets vita syns
  for (let i = 0; i < 240; i++) { const t = R(); const k = Math.floor(R() * 4); const n = 1 + R() * 3.2; const m = 3 + R() * 16; g.fillStyle = `rgba(226,214,186,${0.15 + R() * 0.4})`; if (k === 0) g.fillRect(t * W, 0, m, n); else if (k === 1) g.fillRect(t * W, H - n, m, n); else if (k === 2) g.fillRect(0, t * H, n, m); else g.fillRect(W - n, t * H, n, m); }
  const S = W / 560;
  for (const [x, y, a] of [[30, 26, -0.76], [W / S - 30, 28, 0.8], [28, H / S - 28, 0.74], [W / S - 30, H / S - 30, -0.82]]) {
    g.save(); g.scale(S, S); g.translate(x, y);
    if (p.fast === 'tejp') { g.rotate(a); g.fillStyle = 'rgba(214,194,140,.62)'; g.fillRect(-42, -13, 84, 26); g.fillStyle = 'rgba(255,244,206,.22)'; g.fillRect(-42, -9, 84, 4); } else {
      const dx = Math.sign(W / S / 2 - x) * -14; const dy = Math.sign(H / S / 2 - y) * -12; g.translate(dx, dy); g.fillStyle = 'rgba(20,14,6,.45)'; g.beginPath(); g.arc(1.5, 3, 7, 0, 7); g.fill();
      const m = g.createRadialGradient(-2, -2.4, 0.5, 0, 0, 7); m.addColorStop(0, '#fff3c8'); m.addColorStop(0.45, '#c39a45'); m.addColorStop(1, '#6d4f1c'); g.fillStyle = m; g.beginPath(); g.arc(0, 0, 6.4, 0, 7); g.fill();
    }
    g.restore();
  }
}
