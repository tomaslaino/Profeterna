// Affischen från stenlyftet i München 1967, för gymmet AK Tretton (ritas i gym-saker.js när rummet räknas fram).
// Arnold Schwarzenegger vann och lyfte en sten på 508 tyska skålpund (254 kg) mellan benen, stående på två fotstöd.
// Affischen är vår, ingen avbild av en riktig: ett tryck i tre färger på Bayerns blå rutor, med en remsa om segraren
// klistrad över och uträkningen i kilo skriven av någon i klubben. Var i München det var är inte belagt och står
// därför inte med. g är 560 × 800; papper(g, W, H, färg) och flackar(…) är de som gym-saker.js ritar papper med.
export function stenlyftet(g, { papper, flackar, R }) {
  const W = 560; const H = 800; const MX = W / 2;
  const SV = '#1b1c1e'; const LJ = '#e4d3a2'; const SK = '#bd8d55'; const RO = '#a03524'; const BL = '#52798f';
  papper(g, W, H, '#dccb9a');

  // det blå fältet, med Bayerns rutor ton i ton
  g.save(); g.beginPath(); g.rect(22, 22, W - 44, H - 44); g.clip();
  g.fillStyle = BL; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(226,214,170,.2)';
  for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const x = i * 74 - 16; const y = j * 120 + 40; g.beginPath(); g.moveTo(x, y - 60); g.lineTo(x + 37, y); g.lineTo(x, y + 60); g.lineTo(x - 37, y); g.fill(); }
  g.restore();

  // ---------- lyftaren, rakt framifrån, med ljuset från vänster ----------

  g.save(); g.translate(MX, 143); g.scale(0.93, 0.93); g.lineJoin = g.lineCap = 'round';
  // en mjuk bana genom punkterna; s = -1 speglar, dx och dy flyttar
  const bana = (p, s = 1, dx = 0, dy = 0) => {
    const n = p.length; const q = p.map(([x, y]) => [x * s + dx, y + dy]); g.beginPath(); g.moveTo(...q[0]);
    for (let i = 0; i < n; i++) { const [a, b, c, d] = [q[(i + n - 1) % n], q[i], q[(i + 1) % n], q[(i + 2) % n]]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
    g.closePath();
  };
  const form = (p, f, s = 1) => { bana(p, s); g.fillStyle = f; g.fill(); };
  // en kroppsdel: skuggfärgen, ljuset förskjutet åt vänster, och konturen
  const del = (p, s = 1, { l = LJ, m = SK, dx = -9, dy = -4, kant = 5.5 } = {}) => { g.save(); bana(p, s); g.fillStyle = m; g.fill(); g.clip(); bana(p, s, dx, dy); g.fillStyle = l; g.fill(); g.restore(); bana(p, s); g.strokeStyle = SV; g.lineWidth = kant; g.stroke(); };
  // ett snitt: ett streck som är smalt i ändarna och tjockt på mitten (w), genom tre punkter
  const snitt = (a, b, c, w, s = 1, f = SV) => {
    const p = (t) => [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0]) * s, (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]]; const v = []; const h = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; const [x, y] = p(t); const [x2, y2] = p(t + 0.01); const l = Math.hypot(x2 - x, y2 - y) || 1; const q = (w / 2) * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.03)) ** 0.7; v.push([x - ((y2 - y) / l) * q, y + ((x2 - x) / l) * q]); h.unshift([x + ((y2 - y) / l) * q, y - ((x2 - x) / l) * q]); }
    g.beginPath(); [...v, ...h].forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.fillStyle = f; g.fill();
  };
  const par = (...a) => { snitt(...a, 1); snitt(...a, -1); };

  // fotstöden, och skorna på dem
  for (const s of [-1, 1]) { g.fillStyle = SV; g.fillRect(s * 95 - 44, 427, 88, 27); g.fillStyle = RO; g.fillRect(s * 95 - 40, 431, 80, 7); g.fillStyle = '#6f2a1e'; g.fillRect(s * 95 - 40, 438, 80, 12); }
  for (const s of [-1, 1]) {
    del([[30, 232], [58, 226], [88, 258], [113, 298], [118, 328], [109, 348], [118, 370], [114, 396], [105, 416], [80, 416], [80, 394], [71, 370], [73, 346], [60, 322], [36, 292], [10, 266], [12, 244]], s);
    snitt([62, 248], [92, 286], [95, 326], 5, s); snitt([42, 262], [70, 292], [79, 326], 4.5, s);   // lårets muskler
    snitt([78, 342], [90, 330], [106, 342], 5, s); snitt([82, 352], [92, 358], [104, 351], 3.5, s);   // knäet
    snitt([96, 362], [102, 384], [97, 408], 4.5, s); snitt([82, 366], [86, 380], [84, 398], 3, s);    // vaden
    form([[78, 408], [107, 408], [112, 418], [132, 424], [132, 431], [74, 431], [73, 420]], SV, s); g.fillStyle = LJ; g.fillRect(s * 92.5 - 10.5, 402, 21, 7);
  }
  // halsen, och bålen över den
  del([[-22, 46], [22, 46], [22.5, 64], [23, 78], [0, 92], [-23, 78], [-22.5, 64]], 1, { dx: -12, dy: 0 });
  del([[-28, 78], [0, 76], [28, 78], [62, 88], [86, 100], [86, 128], [74, 162], [58, 196], [54, 218], [58, 240], [0, 256], [-58, 240], [-54, 218], [-58, 196], [-74, 162], [-86, 128], [-86, 100], [-62, 88]], 1, { dx: -12, dy: -2 });
  form([[4, 141], [26, 149], [60, 141], [72, 128], [62, 152], [30, 158], [2, 150]], SK); form([[4, 141], [26, 149], [60, 141], [72, 128], [62, 152], [30, 158], [2, 150]], SK, -1);
  par([2, 134], [40, 158], [76, 118], 7); snitt([0, 100], [2, 122], [0, 142], 5); par([10, 97], [34, 90], [64, 97], 3.6);             // bröstet, nyckelbenen
  snitt([0, 146], [-2, 180], [0, 216], 4.4); for (const y of [164, 182, 200]) par([4, y], [14, y + 3.5], [25, y - 1], 3.8); par([29, 152], [35, 184], [29, 214], 4.4); // magen
  for (const [x, y] of [[66, 150], [61, 164], [56, 178]]) par([x, y - 7], [x - 7, y], [x - 18, y + 5], 4.6);                            // sågmuskeln
  // byxorna
  del([[-56, 212], [0, 217], [56, 212], [62, 238], [46, 262], [16, 272], [0, 275], [-16, 272], [-46, 262], [-62, 238]], 1, { l: RO, m: '#6f2a1e', dx: -10, dy: -5 });
  g.strokeStyle = LJ; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-51, 220); g.quadraticCurveTo(0, 226, 51, 220); g.stroke();

  // ---------- huvudet ----------

  g.fillStyle = LJ; g.fillRect(-23, 66, 37, 20); g.fillStyle = SK; g.fillRect(13, 66, 10, 14); par([20, 64], [16, 80], [4, 93], 4.4);
  for (const s of [-1, 1]) del([[26, 26], [32.5, 25], [32, 38], [26, 45]], s, { kant: 3.6, dx: -3, dy: 0 });
  del([[-27, 16], [0, 8], [27, 16], [28, 34], [25.5, 50], [15, 65], [6, 70], [-6, 70], [-15, 65], [-25.5, 50], [-28, 34]], 1, { dx: -9, dy: -1, kant: 4.6 });
  // håret: kammat åt sidan, tjockt fram
  form([[-30, 30], [-31, 12], [-22, -5], [-2, -12], [18, -9], [30, 4], [31, 30], [26.5, 22], [23, 13], [8, 15.5], [-9, 12], [-20, 16], [-26, 23]], SV);
  snitt([-22, 6], [-4, -6], [18, 0], 3.2, 1, SK); snitt([-16, 9], [0, 1], [21, 8], 2.4, 1, SK);
  // ögonbrynen, ögonen, näsan
  for (const s of [-1, 1]) { snitt([4.5, 29.5], [12, 23.5], [23, 27.5], 5.4, s); snitt([7, 34.5], [13, 30.5], [20, 34.5], 3.4, s); g.fillStyle = SV; g.beginPath(); g.arc(s * 13, 34.4, 2, 0, 7); g.fill(); snitt([8, 38.5], [13, 40.5], [19, 38], 1.5, s, SK); snitt([22, 41], [19, 50], [12.5, 54], 2.8, s, s > 0 ? SV : SK); }
  snitt([3.5, 31], [6, 40], [5.4, 46], 3, 1, SK); snitt([-5.5, 46], [0, 50.5], [6, 46], 3, 1);
  // sammanbitna tänder, med gluggen på mitten
  form([[-11.5, 53.6], [0, 52.6], [11.5, 53.6], [9.5, 59.8], [0, 61], [-9.5, 59.8]], SV); g.fillStyle = '#f3e8c4'; g.beginPath(); g.roundRect(-9, 54.6, 8.4, 4, 1.2); g.roundRect(0.6, 54.6, 8.4, 4, 1.2); g.fill();
  snitt([-5, 64.6], [0, 63], [5, 64.6], 1.8, 1, SK); snitt([0, 65], [0.6, 67], [0, 69], 1.6);

  // ---------- stenen, i en järnring, en bit över golvet ----------

  for (const [f, b] of [[SV, 15], ['#8f8c7b', 5.5]]) { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); g.ellipse(0, 309, 14, 19, 0, 0, 7); g.stroke(); }
  del([[-44, 328], [-14, 321], [18, 322], [45, 329], [57, 352], [61, 388], [49, 415], [4, 422], [-46, 416], [-61, 392], [-58, 354]], 1, { l: '#c3bba2', m: '#857f6e', dx: -10, dy: -7, kant: 6 });
  for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(60,56,46,.4)'; g.beginPath(); g.arc(-46 + R() * 88, 334 + R() * 76, 0.7 + R() * 1.3, 0, 7); g.fill(); }
  g.fillStyle = SV; g.textAlign = 'center'; g.font = '49px Anton'; g.fillText('508', -3, 388); g.font = '16px Anton'; g.letterSpacing = '3px'; g.fillText('PFUND', -1, 408); g.letterSpacing = '0px';

  // ---------- armarna, raka och framför allt annat, och handtaget ----------

  for (const [f, b] of [[SV, 14], ['#8f8c7b', 5]]) { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); g.moveTo(-40, 287); g.lineTo(40, 287); g.stroke(); }
  for (const s of [-1, 1]) {
    del([[62, 90], [88, 87], [108, 102], [115, 126], [108, 152], [101, 176], [89, 204], [87, 220], [66, 250], [47, 274], [30, 272], [36, 246], [48, 216], [56, 190], [66, 164], [72, 136], [64, 112]], s, { dx: -8, dy: -3 });
    snitt([73, 104], [84, 134], [97, 154], 5, s); snitt([98, 152], [94, 172], [84, 190], 5, s);        // axeln, triceps
    snitt([72, 158], [76, 180], [66, 194], 4.4, s); snitt([60, 196], [74, 203], [86, 200], 3.6, s);     // biceps, armvecket
    snitt([78, 208], [70, 232], [52, 256], 4.4, s); snitt([56, 214], [52, 234], [42, 256], 3.4, s);     // underarmen
    del([[27, 272], [46, 272], [46, 284], [40, 297], [16, 298], [12, 288], [16, 277]], s, { kant: 4.6, dx: -4 });
    for (const x of [20, 27, 34]) snitt([x, 281], [x - 0.6, 288], [x - 0.4, 296], 2.8, s);
  }
  g.restore();

  // ---------- texten ----------

  g.textAlign = 'center'; g.fillStyle = LJ; g.font = '92px Anton'; g.letterSpacing = '6px'; g.fillText('STEINHEBEN', MX + 3, 122); g.font = '46px Anton'; g.letterSpacing = '17px'; g.fillText('MÜNCHEN 1967', MX + 8, 768); g.letterSpacing = '0px';

  // ---------- tiden ----------

  // färgen har nötts och bleknat, papperet lyser igenom
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(222,205,156,${0.1 + R() * 0.34})`; const s = R() < 0.95 ? 0.9 : 2; g.fillRect(22 + R() * (W - 44), 22 + R() * (H - 44), s + R() * 1.4, s); }
  flackar(g, W, H, 10, (a) => `rgba(236,220,170,${a})`, 0.06, 0.2, 60, 230);
  flackar(g, W, H, 6, (a) => `rgba(92,62,22,${a})`, 0.06, 0.2, 40, 170);

  // remsan om segraren, klistrad över efteråt: två rader som fyller bredden, så att namnet syns tvärs över rummet
  g.save(); g.translate(MX, 642); g.rotate(-0.018);
  g.fillStyle = 'rgba(20,16,8,.4)'; g.fillRect(-254, -64, 516, 138); g.fillStyle = '#eadfb8'; g.beginPath(); g.moveTo(-258, -69); g.lineTo(257, -70); g.lineTo(259, 68); g.lineTo(-120, 70); g.lineTo(-259, 69); g.fill();
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(120,90,40,${0.05 + R() * 0.08})`; g.fillRect(-248 + R() * 486, -69, 1.5 + R() * 3, 137); }
  g.fillStyle = RO; g.font = '66px Anton'; g.letterSpacing = '1px';
  for (const [rad, y] of [['SIEGER: ARNOLD', -5], ['SCHWARZENEGGER', 60]]) { g.save(); g.scale(490 / g.measureText(rad).width, 1); g.fillText(rad, 0.5, y); g.restore(); }
  g.restore();

  // någon i klubben har räknat om det till kilo
  g.save(); g.translate(468, 452); g.rotate(-0.12); g.fillStyle = '#14130f'; g.textAlign = 'center'; g.font = '700 60px Caveat'; g.fillText('= 254', 0, 0); g.fillText('kilo!', 4, 50); g.restore();

  // vikt i fyra, gulnad i kanterna, ett hörn är avrivet, och tejpen har blivit brun
  for (const [x0, y0, x1, y1] of [[0, 402, W, 399], [279, 0, 281, H]]) { g.strokeStyle = 'rgba(240,226,184,.42)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(50,34,12,.28)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0 + 2, y0 + 2); g.lineTo(x1 + 2, y1 + 2); g.stroke(); }
  const k = g.createRadialGradient(MX, H / 2, 260, MX, H / 2, 520); k.addColorStop(0, 'rgba(110,76,30,0)'); k.addColorStop(1, 'rgba(110,76,30,.3)'); g.fillStyle = k; g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(W + 2, H - 62); g.lineTo(W - 12, H - 45); g.lineTo(W - 20, H - 27); g.lineTo(W - 42, H - 15); g.lineTo(W - 54, H + 2); g.lineTo(W + 2, H + 2); g.fill(); g.restore();
  for (const [x, y, a] of [[30, 26, -0.78], [W - 30, 28, 0.74], [28, H - 30, 0.82]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(176,132,58,.62)'; g.fillRect(-46, -14, 92, 28); g.fillStyle = 'rgba(240,214,150,.28)'; g.fillRect(-46, -9, 92, 5); g.restore(); }
}
