// Den äkta planschen i gymmet AK Tretton (ritas i gym-saker.js när rummet räknas fram): amerikanska läkemedelsmyndigheten
// FDA:s affisch mot steroider från 1988, med fribrottaren Jesse Ventura. Bilden (gym-ventura-1988.jpg) är ett inskannat
// original som är fritt att använda, källan står i README. Här läggs bara tiden i källaren till: papperet har gulnat lite,
// det svarta har bleknat, vecken från när den låg vikt i kuvertet syns, kanterna är nötta och hörnen sitter med tejp.
export const VENTURA = { fil: '/skiss/rum/gym-ventura-1988.jpg', form: 1287 / 1800 };
export function ventura(g, W, H, bild, { R, flackar }) {
  g.filter = 'brightness(1.55) saturate(.88)'; g.drawImage(bild, 0, 0, W, H); g.filter = 'none';
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f6efe0'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen'; g.fillStyle = '#1f1c1e'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  flackar(g, W, H, 7, (a) => `rgba(120,84,30,${a})`, 0.03, 0.09, W * 0.1, W * 0.45);
  // vecken: färgen har spruckit i ett ljust streck, och papperet fångar ljuset bredvid
  const ljus = (s) => { s.addColorStop(0, 'rgba(255,250,235,.07)'); s.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = s; };
  for (let i = 0; i < H; i += 3) { g.fillStyle = `rgba(235,226,206,${0.1 + R() * 0.22})`; g.fillRect(W / 2 + (R() - 0.5) * 1.6, i, 1.6, 3); }
  for (let i = 0; i < W; i += 3) { g.fillStyle = `rgba(235,226,206,${0.1 + R() * 0.22})`; g.fillRect(i, H / 2 + (R() - 0.5) * 1.6, 3, 1.6); }
  ljus(g.createLinearGradient(W / 2, 0, W / 2 + 26, 0)); g.fillRect(W / 2, 0, 26, H);
  ljus(g.createLinearGradient(0, H / 2, 0, H / 2 + 26)); g.fillRect(0, H / 2, W, 26);
  // kanterna: papperets vita syns
  for (let i = 0; i < 240; i++) { const t = R(); const k = Math.floor(R() * 4); const n = 1 + R() * 3.2; const m = 3 + R() * 16; g.fillStyle = `rgba(226,214,186,${0.15 + R() * 0.4})`; g.fillRect(...[[t * W, 0, m, n], [t * W, H - n, m, n], [0, t * H, n, m], [W - n, t * H, n, m]][k]); }
  // tejpen
  const S = W / 560; g.save(); g.scale(S, S);
  for (const [x, y, a] of [[30, 26, -0.76], [530, 28, 0.8], [28, H / S - 28, 0.74], [530, H / S - 30, -0.82]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(214,194,140,.62)'; g.fillRect(-42, -13, 84, 26); g.fillStyle = 'rgba(255,244,206,.22)'; g.fillRect(-42, -9, 84, 4); g.restore(); }
  g.restore();
}
