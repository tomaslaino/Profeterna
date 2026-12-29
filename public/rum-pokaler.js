// Pokalhyllan i hörnet på högra väggen (2026-12-29, "bygg Q så länge"): en låg sammetstavla i guldram med tavellampa
// över och en mahognyhylla nederst. En vunnen omgång är en slipad guldstjärna på sammeten, samlade per person, och fem
// stjärnor blir en pokal på hyllan. Pokalen växer för var femte vinst till, och siffran är vinsterna den står för;
// stjärnorna är resten (0–4). Namnen är förgyllda på hyllans kant, och den som saknar pokal har tomt.
//
// Allt som hör till tavlan står här, så att den går att byta mot en annan: rum.js frågar bara efter html, RUTA (lagrets
// ruta), LJUS (fläcken på väggen, SPOT) och HAL (hålet i dunklet). Det är en stilla SVG utan filter och utan text (bokstäverna är banor: Chrome
// lägger ut text i SVG på nytt i varje bildruta medan rummet vrids, och ritade då om hela tavlan).
//
//   html(vinnare, { at, sc })  innehållet i knappen; vinnare är id:n (DL, DT, DJ, HB), en per vunnen omgång

window.RumPokaler = (() => {
  // rutan i scenens mått [x, y, bredd, höjd]: från hyllans vänstra hörn till skuggan till höger, och från lampan till
  // skuggan under hyllan
  const RUTA = [1142, 318, 124, 112];
  // tavellampans ljus på väggen, som de andra i SPOT (rum.js)
  const LJUS = [1204, 372, 100, 96, 1, true];
  // hålet i rummets dunkel (ljusKlockan i rum.js): jämnt över hela tavlan, med en mjuk kant
  const HAL = [1204, 372, 108, 88, 0.92];
  const VEM = ['DL', 'DT', 'DJ', 'HB'];
  const VAR = 5; // vinsterna som blir en pokal
  // Pokalens bredd (utan öronen) och höjd vid 5, 10, 15 och från 20: större än så når den stjärnorna och grannen
  const POKAL = [[9.4, 18.5], [10.4, 21], [11.3, 23.5], [12, 25.5]];

  // ---------- måtten ----------
  //
  // x är läget på väggen i bilden, y höjden mätt i rummets hörn (at i rum.js) och d hur långt ut från väggen något står.
  const [VPX, HORN] = [760, 380];
  const TAVLA = { x0: 1158, x1: 1256, y0: 351, y1: 404, list: 4 };
  const HYLLA = { x0: 1161, x1: 1258, y: 403.5, h: 7.2, d: 11 };
  const ut = (x, d) => VPX + (x - VPX) * (HORN - d) / HORN; // väggens x → bildens, d ut från väggen
  const inat = (s, d) => VPX + (s - VPX) * HORN / (HORN - d); // och tillbaka
  // fyra lika breda spalter mellan bildens s0 och s1 → mitten i var och en, på djupet d
  const spalter = (s0, s1, d) => VEM.map((_, i) => inat(VPX + (s0 - VPX) * ((s1 - VPX) / (s0 - VPX)) ** ((i + 0.5) / VEM.length), d));
  const STJARNOR = spalter(1162.5, 1251, 0);
  // Hyllan sticker ut, så spalterna på dess kant ligger lite till vänster om stjärnornas: pokalerna och namnen står
  // däremellan, så att var och ens stjärnor, pokal och namn hör ihop
  const kant = spalter(ut(HYLLA.x0, HYLLA.d) + 0.5, ut(HYLLA.x1, HYLLA.d) - 0.5, HYLLA.d).map((x) => ut(x, HYLLA.d));
  const mellan = (i, k) => kant[i] + (STJARNOR[i] - kant[i]) * k;
  const POKALER = VEM.map((_, i) => inat(mellan(i, 0.72), HYLLA.d / 2));
  const NAMN = VEM.map((_, i) => inat(mellan(i, 0.216), HYLLA.d));

  // ---------- formerna ----------

  const r2 = (x) => Math.round(x * 100) / 100;
  const stopp = (l) => l.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
  const vagrat = (id, l) => `<linearGradient id="rum-pk-${id}" x1="0" y1="0" x2="1" y2="0">${stopp(l)}</linearGradient>`;
  const lodrat = (id, l, mer = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="rum-pk-${id}" ${mer}>${stopp(l)}</linearGradient>`;

  // En femuddig stjärna slipad i fasetter: varje yta är så ljus som den vetter mot tavellampan
  const STJARNA = (() => {
    const R = 4.75;
    const [mork, mitt, ljus] = [[92, 58, 16], [214, 163, 72], [255, 246, 206]];
    const guld = (t) => {
      const [a, b, k] = t < 0.5 ? [mork, mitt, t * 2] : [mitt, ljus, t * 2 - 1];
      return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
    };
    const p = Array.from({ length: 10 }, (_, j) => {
      const v = -Math.PI / 2 + (j * Math.PI) / 5;
      const r = j % 2 ? R * 0.43 : R;
      return [r * Math.cos(v), r * Math.sin(v)];
    });
    const form = `M${p.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z`;
    const ytor = p.map(([x, y], j) => {
      const [x2, y2] = p[(j + 1) % 10];
      const [nx, ny] = [y2 - y, x - x2];
      const c = guld(0.55 + 0.43 * ((nx * -0.45 + ny * -0.85) / Math.hypot(nx, ny)));
      return `<path d="M0 0L${r2(x)} ${r2(y)}L${r2(x2)} ${r2(y2)}Z" fill="${c}" stroke="${c}" stroke-width=".06"/>`;
    }).join('');
    return `<g id="rum-pk-stjarna"><path d="${form}" transform="translate(.55 1.1)" opacity=".25"/><path d="${form}" transform="translate(.28 .55)" opacity=".5"/>` +
      `${ytor}<path d="${form}" fill="none" stroke="#6a4614" stroke-width=".16" stroke-linejoin="round"/></g>`;
  })();
  // Var stjärnorna sitter när de är 1–4: två i bredd, och nästa rad under. Var och ens stjärnor nuddar varandra, och
  // till grannens är det en lucka: två rader om fyra bredvid varandra läses annars som en enda.
  const PLATS = [[], [[0, 0]], [[-4.35, 0], [4.35, 0]], [[-4.35, 0], [4.35, 0], [0, 8.1]], [[-4.35, 0], [4.35, 0], [-4.35, 8.45], [4.35, 8.45]]];

  // Pokalen med foten i 0,0: koppen på en träsockel, med siffran i mitten
  function pokal(b, h, tal) {
    const H = h * 0.84;
    const x = (k) => r2((b / 2) * k);
    const y = (k) => r2(-H * k);
    const guld = 'fill="url(#rum-pk-guld)"';
    const ora = (s) => {
      const d = `M${x(0.94 * s)} ${y(0.93)}C${x(1.75 * s)} ${y(1.02)} ${x(1.72 * s)} ${y(0.6)} ${x(0.62 * s)} ${y(0.56)}`;
      return `<path d="${d}" fill="none" stroke="url(#rum-pk-guld)" stroke-width="${r2(b * 0.085)}" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${s < 0 ? 0.35 : 0.1}" stroke-width="${r2(b * 0.025)}"/>`;
    };
    return `<ellipse cy=".4" rx="${r2(b * 0.6)}" ry="1.1" opacity=".45"/>` +
      `<rect x="${r2(-b / 2)}" y="${r2(-h * 0.14)}" width="${b}" height="${r2(h * 0.14)}" fill="url(#rum-pk-sockel)"/>` +
      `<rect x="${r2(-b * 0.54)}" y="${r2(-h * 0.16)}" width="${r2(b * 1.08)}" height="${r2(h * 0.035)}" fill="url(#rum-pk-sockelkant)"/>` +
      `<g transform="translate(0 ${r2(-h * 0.16)})">${ora(-1)}${ora(1)}` +
      `<path d="M${x(-0.62)} 0L${x(0.62)} 0L${x(0.56)} ${y(0.045)}Q${x(0.2)} ${y(0.09)} ${x(0.13)} ${y(0.2)}L${x(-0.13)} ${y(0.2)}Q${x(-0.2)} ${y(0.09)} ${x(-0.56)} ${y(0.045)}Z" ${guld}/>` +
      `<rect x="${x(-0.13)}" y="${y(0.36)}" width="${x(0.26)}" height="${r2(H * 0.17)}" ${guld}/><ellipse cy="${y(0.265)}" rx="${x(0.27)}" ry="${r2(H * 0.034)}" ${guld}/>` +
      `<path d="M${x(-1)} ${y(0.985)}C${x(-0.97)} ${y(0.62)} ${x(-0.7)} ${y(0.42)} ${x(-0.16)} ${y(0.345)}L${x(0.16)} ${y(0.345)}C${x(0.7)} ${y(0.42)} ${x(0.97)} ${y(0.62)} ${x(1)} ${y(0.985)}Z" ${guld}/>` +
      `<path d="M${x(-0.86)} ${y(0.62)}Q0 ${y(0.585)} ${x(0.86)} ${y(0.62)}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="${r2(H * 0.012)}"/>` +
      `<rect x="${x(-1.06)}" y="${y(1)}" width="${x(2.12)}" height="${r2(H * 0.045)}" rx="${r2(H * 0.02)}" ${guld}/>` +
      siffror(tal, b * 0.44, y(0.665)) + '</g>';
  }
  // siffran i koppen: mörk, med ljus i nederkanten, som graverad
  function siffror(tal, st, y) {
    const l = [...String(tal)].map((s) => SIFFRA[s]);
    const k = st / 200;
    let x = -l.reduce((a, [b]) => a + b, 0) / 2;
    const d = l.map(([b, bana]) => { const g = `<path d="${bana}" transform="translate(${x} 0)"/>`; x += b; return g; }).join('');
    const lager = (farg, dx, dy) => `<g transform="translate(${dx} ${r2(y + dy)}) scale(${k.toFixed(5)})" fill="${farg}">${d}</g>`;
    return lager('#fff3c8" opacity=".55', 0.12, 0.18) + lager('#3a2406', 0, 0);
  }
  // pokalens skugga på sammeten bakom den
  const SKUGGA = 'M-3.4 0H3.4L2.6 -2Q.9 -2.4 .8 -5.4Q4.4 -6.6 5 -16.5H-5Q-4.4 -6.6 -.8 -5.4Q-.9 -2.4 -2.6 -2Z';

  const LAMPA = '<path d="M0 6C0 1 0 -2 0 -4.5" stroke="#8d6a30" stroke-width="1.5" fill="none"/><rect x="-17" y="-7.4" width="34" height="5.4" rx="2.2" fill="url(#rum-pk-list)"/>' +
    '<rect x="-15.6" y="-2.6" width="31.2" height="1" rx=".5" fill="#6b5a3c"/><rect class="rum-pk-ljus" x="-15.6" y="-2.6" width="31.2" height="1" rx=".5" fill="#fff6da"/>' +
    '<rect x="-17.6" y="-7" width="2" height="4.6" rx=".8" fill="#c79a4b"/><rect x="15.6" y="-7" width="2" height="4.6" rx=".8" fill="#8a642a"/>';

  // Namnen (kallas) och siffrorna ur Fraunces (700 och 800, opsz 9), 200 enheter hög em: namnen med spärrning och
  // mitten i 0, siffrorna med sin bredd
  const NAMNET = {
    DL: 'M-326 -128l-4 1q-3 1-4 3-1 1-1 4l0 100q0 4 2 6 2 2 6 2l12 0q5 0 9-2 4-1 8-5 3-4 7-12l6-13q1-4 4-5 2-1 5 0 3 1 4 3 1 2 0 5l-10 36q-1 4-3 6-2 3-6 3-2 0-5-1-2-1-5-2-3-1-7-1l-73 0q-4 0-6-2-2-1-2-4 0-4 5-6l5-1q2-1 4-3 1-1 1-4l0-100q0-3-1-4-2-2-4-3l-5-1q-5-2-5-6 0-3 2-4 2-2 6-2l53 0q3 0 5 2 2 1 2 4 0 4-5 6zM-206 -58l59 0 0 12-59 0zM-192 -6q0 3-2 4-1 2-5 2l-32 0q-4 0-5-2-2-1-2-4 0-2 1-3 1-1 3-3l3-1q3-2 4-4 2-3 4-10l29-90q2-5 1-7 0-2-4-4-3-1-4-3-1-1-1-3 0-3 2-4 2-2 5-2l57 0q4 0 6 2 2 1 2 4 0 2-2 4-1 1-3 2-3 1-3 3-1 2 0 5l31 95q2 6 4 9 1 2 4 4 4 1 5 2 1 2 1 4 0 3-2 4-2 2-6 2l-48 0q-4 0-6-2-1-1-1-4 0-2 1-3 1-2 3-3l5-1q2-1 2-3 0-2-1-6l-33-103 4-3-31 99q-2 5-2 8 0 3 2 5 2 1 5 3l4 2q3 1 4 2 1 1 1 3zM3 -20q0 3 1 4 1 2 4 3l4 1q5 2 5 6 0 3-2 4-1 2-5 2l-53 0q-4 0-6-2-2-1-2-4 0-4 5-6l5-1q2-1 4-3 1-1 1-4l0-100q0-3-1-4-2-2-4-3l-5-1q-5-2-5-6 0-3 2-4 2-2 6-2l53 0q4 0 5 2 2 1 2 4 0 4-5 6l-4 1q-3 1-4 3-1 1-1 4zM110 -6q0 3-2 4-2 2-6 2l-32 0q-4 0-5-2-2-1-2-4 0-4 5-6l3-1q5-2 7-5 1-2 1-7l0-81q0-3 0-6-1-2-4-5l-8-10q-2-3-3-5 0-1 0-3 0-2 1-4 2-1 5-1l28 0q4 0 6 1 2 1 5 5l71 96-6 15 0-92q0-5-1-7-2-3-7-5l-3-1q-5-2-5-6 0-3 2-4 2-2 5-2l32 0q4 0 6 2 2 1 2 4 0 4-5 6l-4 1q-4 2-6 5-2 2-2 7l0 82q0 4 1 7 1 2 2 5l6 8q3 3 3 4 1 2 1 3 0 3-2 4-2 2-5 2l-33 0q-6 0-6-5 0-1 0-3-1-2-4-6l-70-95 12-7 0 91q0 5 2 7 1 2 6 5l3 1q6 2 6 6zM318 -144q17 0 30 6 14 5 23 15 10 10 15 24 5 13 5 30 0 15-5 29-5 13-14 23-10 10-23 15-14 6-30 6-17 0-31-6-13-5-23-15-10-10-15-23-5-14-5-31 0-15 5-29 5-13 15-23 9-10 23-15 13-6 30-6zM351 -47q0-13-2-25-2-13-6-24-4-10-10-18-5-8-11-13-6-4-12-4-8 0-13 4-6 4-9 13-3 8-3 21 0 13 3 25 2 13 6 24 4 10 9 18 6 9 12 13 6 5 12 5 8 0 13-5 6-4 9-13 2-8 2-21z', // LAINO
    DT: 'M-421 -140l69 0q4 0 7-1 3-1 5-2 2 0 5 0 4 0 6 2 2 2 3 6l7 33q0 3-1 6-1 2-4 2-3 1-5 0-2-1-3-4-6-12-10-18-4-6-8-9-3-2-8-2l-9 0 0 107q0 3 1 4 2 2 4 3l5 1q5 2 5 6 0 6-8 6l-53 0q-4 0-5-2-2-1-2-4 0-4 5-6l4-1q3-1 4-3 1-1 1-4l0-107-8 0q-5 0-9 2-4 3-8 9-4 6-9 18-2 3-4 4-2 1-5 0-3 0-4-2-1-3 0-6l6-33q1-4 4-6 2-2 6-2 2 0 4 0 3 1 5 2 3 1 7 1zM-252 -77l29 0q6 0 9-2 2-3 4-9 1-3 2-5 2-1 4-1 5 0 6 5l8 30q0 4 0 6-1 1-4 2-2 1-4 0-2 0-4-2-3-5-5-7-3-3-6-4-3-1-8-1l-31 0zM-291 -134q0-3 2-4 2-2 6-2l75 0q4 0 7-1 3-1 5-2 2-1 6-1 3 0 5 2 2 2 4 7l8 28q1 3 0 5-1 3-4 3-3 1-5 0-3-1-4-4-4-8-8-12-3-5-7-8-3-3-8-4-4-1-9-1l-20 0 0 105q0 5 3 8 3 3 9 3l11 0q7 0 13-3 5-2 10-8 5-7 10-19 2-3 4-4 2-1 5 0 3 0 4 3 1 2 0 5l-8 33q-2 4-4 6-2 3-6 3-3 0-5-1-2-1-5-2-3-1-7-1l-79 0q-4 0-6-2-2-1-2-4 0-4 5-6l5-1q2-1 3-3 2-1 2-4l0-100q0-3-2-4-1-2-3-3l-5-1q-5-2-5-6zM-55 -26q0 13-12 21-13 8-35 8-20 0-32-7-11-8-11-21 0-9 5-15 5-5 13-5 7 0 12 5 4 5 4 14l0 8q0 5 3 8 2 3 8 3 6 0 9-3 3-3 3-9 0-5-2-9-2-4-5-9-3-5-5-12-3-7-3-16l0-55q0-3-1-4-1-2-4-3l-6-1q-3 0-4-2-1-1-1-4 0-3 1-4 2-2 6-2l55 0q4 0 6 2 2 1 2 4 0 4-5 6l-5 1q-2 1-4 3-1 1-1 4l0 53q0 7 2 13 1 5 3 9 1 5 3 9 1 4 1 10zM-17 -6q0-4 5-6l5-1q2-1 4-3 1-1 1-4l0-100q0-3-1-4-2-2-4-3l-5-1q-5-2-5-6 0-3 2-4 2-2 6-2l58 0q18 0 33 5 15 6 26 16 11 10 17 24 6 13 6 30 0 19-9 33-9 15-25 24-17 8-39 8l-67 0q-4 0-6-2-2-1-2-4zM53 -12q11 0 20-6 8-6 13-18 5-11 5-30 0-14-3-26-4-11-10-19-6-8-14-13-9-4-20-4l-7 0 0 106q0 5 3 7 2 3 8 3zM199 -77l29 0q7 0 9-2 3-3 4-9 1-3 3-5 1-1 4-1 4 0 6 5l7 30q1 4 0 6-1 1-3 2-3 1-5 0-2 0-3-2-3-5-6-7-2-3-5-4-3-1-8-1l-32 0zM161 -134q0-3 2-4 1-2 5-2l76 0q4 0 7-1 2-1 5-2 2-1 5-1 4 0 6 2 2 2 3 7l8 28q1 3 0 5-1 3-3 3-3 1-6 0-2-1-4-4-4-8-7-12-4-5-7-8-4-3-8-4-4-1-9-1l-20 0 0 105q0 5 3 8 3 3 9 3l11 0q7 0 12-3 6-2 11-8 4-7 10-19 1-3 3-4 3-1 5 0 3 0 5 3 1 2 0 5l-9 33q-1 4-3 6-2 3-6 3-3 0-5-1-3-1-5-2-3-1-7-1l-80 0q-4 0-5-2-2-1-2-4 0-4 5-6l4-1q3-1 4-3 1-1 1-4l0-100q0-3-1-4-1-2-4-3l-4-1q-5-2-5-6zM444 -91q0 9-4 17-5 7-13 13-8 5-19 7-4 1-8 2-4 1-8 2-4 0-9 0-6 0-12-1-5 0-9-2-5-2-8-4l0-11q3 2 6 4 3 1 7 2 4 0 9 0 13 0 21-7 7-7 7-22 0-11-4-19-5-9-13-14-7-5-18-5l-6 0 0 109q0 3 1 4 1 2 3 3l5 1q3 1 4 3 1 1 1 3 0 6-8 6l-52 0q-4 0-6-2-1-1-1-4 0-4 4-6l5-1q3-1 4-3 1-1 1-4l0-100q0-3-1-4-1-2-4-3l-5-1q-4-2-4-6 0-3 1-4 2-2 6-2l54 0q23 0 40 6 16 6 24 17 9 11 9 26zM381 -55l37-4 24 40q2 3 4 4 2 2 4 3 3 1 4 3 1 1 1 3 0 3-1 4-2 2-6 2l-46 0q-7 0-7-6 0-1 0-2 1-1 3-2l2-1q2-1 2-3 0-1-1-3z', // TEJDER
    DJ: 'M-432 -6q0-4 5-6l5-1q2-1 4-3 1-1 1-4l0-100q0-3-1-4-2-2-4-3l-5-1q-5-2-5-6 0-3 2-4 2-2 6-2l57 0q19 0 34 5 15 6 26 16 11 10 17 24 6 13 6 30 0 19-9 33-9 15-25 24-17 8-39 8l-67 0q-4 0-6-2-2-1-2-4zM-362 -12q11 0 20-6 8-6 13-18 5-11 5-30 0-14-3-26-4-11-10-19-6-8-15-13-8-4-19-4l-7 0 0 106q0 5 2 7 3 3 9 3zM-170 -144q17 0 31 6 13 5 23 15 10 10 15 24 5 13 5 30 0 15-5 29-5 13-15 23-9 10-23 15-13 6-30 6-17 0-30-6-14-5-23-15-10-10-15-23-5-14-5-31 0-15 5-29 5-13 14-23 10-10 23-15 14-6 30-6zM-136 -47q0-13-2-25-3-13-7-24-4-10-9-18-5-8-11-13-6-4-13-4-7 0-13 4-5 4-8 13-3 8-3 21 0 13 2 25 2 13 6 24 5 10 10 18 5 9 11 13 6 5 12 5 8 0 14-5 5-4 8-13 3-8 3-21zM76 -3q0 3-1 5-2 2-5 2-3 0-6-2-2-1-4-4-2-2-4-4-2-1-4-1-2 0-5 1-3 2-7 4-4 2-10 4-6 2-14 2-17 0-30-5-13-6-22-15-9-10-13-24-5-13-5-30 0-16 5-29 6-14 16-24 9-10 22-15 13-6 29-6 10 0 17 2 6 2 10 4 4 1 6 1 3 0 5-1 1-2 3-3 2-2 4-2 2 0 4 1 1 2 2 5l11 35q1 3-1 5-1 2-4 3-3 0-5-1-3-1-4-4-5-12-12-19-7-7-14-10-8-2-17-2-11 0-20 6-9 7-13 19-5 12-5 28 0 21 5 35 6 14 15 21 10 7 22 7 4 0 7-1 2-1 4-2 2-2 3-4 1-2 1-5l0-23q0-2-1-3-1-1-5-2l-5-1q-3-1-4-3-2-1-2-3 0-3 2-4 2-2 6-2l49 0q4 0 5 2 2 1 2 4 0 2-1 3-1 1-4 2l-3 1q-2 1-3 3-2 1-2 3zM260 -3q0 3-2 5-2 2-5 2-3 0-5-2-3-1-5-4-2-2-4-4-1-1-3-1-3 0-6 1-3 2-7 4-4 2-10 4-6 2-14 2-16 0-29-5-13-6-22-15-9-10-14-24-4-13-4-30 0-16 5-29 5-14 15-24 10-10 23-15 13-6 28-6 11 0 17 2 7 2 10 4 4 1 7 1 3 0 4-1 2-2 3-3 2-2 5-2 2 0 3 1 2 2 3 5l10 35q1 3 0 5-2 2-5 3-2 0-5-1-2-1-4-4-5-12-12-19-6-7-14-10-8-2-16-2-12 0-20 6-9 7-14 19-5 12-5 28 0 21 6 35 5 14 15 21 9 7 22 7 3 0 6-1 3-1 5-2 1-2 2-4 1-2 1-5l0-23q0-2-1-3-1-1-4-2l-5-1q-3-1-5-3-1-1-1-3 0-3 1-4 2-2 6-2l49 0q4 0 6 2 2 1 2 4 0 2-2 3-1 1-3 2l-3 1q-3 1-4 3-1 1-1 3zM354 -77l29 0q7 0 9-2 3-3 4-9 1-3 3-5 1-1 4-1 4 0 5 5l8 30q1 4 0 6-1 1-3 2-3 1-5 0-2 0-3-2-3-5-6-7-2-3-5-4-3-1-8-1l-32 0zM316 -134q0-3 2-4 1-2 5-2l76 0q4 0 6-1 3-1 6-2 2-1 5-1 4 0 6 2 2 2 3 7l8 28q1 3 0 5-1 3-3 3-3 1-6 0-2-1-4-4-4-8-7-12-4-5-7-8-4-3-8-4-4-1-9-1l-20 0 0 105q0 5 3 8 3 3 9 3l11 0q7 0 12-3 6-2 10-8 5-7 11-19 1-3 3-4 2-1 5 0 3 0 5 3 1 2 0 5l-9 33q-1 4-3 6-2 3-6 3-3 0-6-1-2-1-5-2-2-1-6-1l-80 0q-4 0-5-2-2-1-2-4 0-4 4-6l5-1q3-1 4-3 1-1 1-4l0-100q0-3-1-4-1-2-4-3l-5-1q-4-2-4-6z', // DOGGE
    HB: 'M-284 -34q0 15-13 25-13 9-40 9l-75 0q-3 0-5-2-2-1-2-4 0-4 5-6l4-1q3-1 4-3 1-1 1-4l0-100q0-3-1-4-1-2-4-3l-4-1q-5-2-5-6 0-3 2-4 2-2 5-2l59 0q19 0 33 5 13 5 20 14 8 10 8 22 0 10-6 18-6 8-17 12-12 5-28 5l5-4q16 0 28 4 12 5 19 12 7 8 7 18zM-350 -60l-27 0 0-9 23 0q8 0 14-3 5-3 8-10 3-6 3-15 0-10-4-17-3-7-10-11-7-4-17-4l-6 0 0 107q0 5 3 8 4 3 10 3l8 0q7 0 12-3 5-3 8-8 2-5 2-13 0-11-7-18-7-7-20-7zM-217 -58l59 0 0 12-59 0zM-203 -6q0 3-2 4-1 2-5 2l-32 0q-4 0-5-2-2-1-2-4 0-2 1-3 1-1 3-3l3-1q3-2 5-4 1-3 3-10l29-90q2-5 1-7 0-2-4-4-3-1-4-3-1-1-1-3 0-3 2-4 2-2 5-2l57 0q4 0 6 2 2 1 2 4 0 2-2 4-1 1-3 2-3 1-3 3-1 2 0 5l31 95q2 6 4 9 2 2 5 4 3 1 4 2 1 2 1 4 0 3-2 4-2 2-5 2l-49 0q-4 0-6-2-1-1-1-4 0-2 1-3 1-2 3-3l5-1q3-1 2-3 0-2-1-6l-33-103 4-3-31 99q-2 5-2 8 0 3 2 5 2 1 5 3l5 2q2 1 3 2 1 1 1 3zM65 -38q0 7-4 14-4 8-12 14-7 6-18 10-11 4-24 4-22 0-38-9-16-10-25-26-9-17-9-38 0-16 5-30 6-13 15-24 9-10 22-15 12-6 27-6 10 0 16 2 6 2 9 4 4 1 6 1 3 0 4-1 2-2 4-3 1-2 4-2 2 0 4 1 1 2 2 5l10 35q1 3 0 5-2 2-4 3-3 0-6-1-2-1-3-4-6-12-12-19-6-7-13-9-7-3-15-3-8 0-15 3-7 4-11 11-5 7-7 17-3 10-3 22 0 20 6 33 5 14 15 20 10 7 23 7 12 0 21-6 9-5 15-16 2-3 3-4 2-1 4 0 2 0 3 1 1 1 1 4zM150 -56l56-54q5-4 6-8 2-3 1-5-2-3-5-4l-4-1q-2-1-3-3-2-1-2-3 0-3 2-4 2-2 6-2l41 0q4 0 6 2 2 1 2 4 0 2-1 3-2 2-6 3-1 1-3 2-2 0-4 2-2 2-7 6-4 3-10 10l-70 64zM172 -72l30-25 47 77q2 4 5 5 2 2 4 2 3 2 4 3 1 2 1 4 0 3-2 4-1 2-5 2l-53 0q-3 0-5-2-2-1-2-4 0-2 1-4 1-1 3-2l4-1q2 0 2-2 0-2-2-6zM162 -20q0 3 1 4 1 2 3 3l4 1q3 1 4 3 1 1 1 3 0 3-2 4-2 2-5 2l-52 0q-4 0-5-2-2-1-2-4 0-4 5-6l4-1q3-1 4-3 1-1 1-4l0-100q0-3-1-4-1-2-4-3l-4-1q-5-2-5-6 0-3 2-4 1-2 5-2l53 0q4 0 6 2 2 1 2 4 0 4-5 6l-5 1q-2 1-4 3-1 1-1 4zM342 -77l29 0q6 0 9-2 2-3 4-9 1-3 2-5 2-1 4-1 5 0 6 5l8 30q0 4-1 6 0 1-3 2-2 1-4 0-2 0-4-2-3-5-5-7-3-3-6-4-3-1-8-1l-31 0zM303 -134q0-3 2-4 2-2 5-2l76 0q4 0 7-1 3-1 5-2 2-1 5-1 4 0 6 2 2 2 4 7l8 28q1 3 0 5-1 3-4 3-3 1-5 0-3-1-4-4-4-8-8-12-3-5-7-8-4-3-8-4-4-1-9-1l-20 0 0 105q0 5 3 8 3 3 9 3l11 0q7 0 13-3 5-2 10-8 5-7 10-19 2-3 4-4 2-1 5 0 3 0 4 3 1 2 0 5l-9 33q-1 4-3 6-2 3-6 3-3 0-5-1-2-1-5-2-3-1-7-1l-80 0q-3 0-5-2-2-1-2-4 0-4 5-6l5-1q2-1 3-3 2-1 2-4l0-100q0-3-2-4-1-2-3-3l-5-1q-5-2-5-6z', // BACKE
  };
  const SIFFRA = {
    0: [143, 'M72 -144q21 0 35 9 15 8 22 25 8 17 8 40 0 23-8 39-8 17-23 26-15 9-35 9-20 0-35-9-14-8-22-25-8-17-8-40 0-23 9-39 8-17 23-26 14-9 34-9zM94 -65q0-25-3-40-2-14-7-21-5-7-13-7-7 0-12 6-4 6-7 19-2 13-2 33 0 25 2 40 3 14 8 21 5 7 12 7 7 0 12-6 5-6 7-19 3-13 3-33z'],
    1: [100, 'M17 -118l7 0q4 0 5 2 2 2 2 6l0 86q0 4-2 6-1 2-4 3l-11 2q-6 1-6 7 0 3 2 4 2 2 6 2l71 0q4 0 5-2 2-1 2-4 0-6-5-7l-10-2q-3-1-4-3-1-2-1-6l0-112q0-7-8-7-2 0-4 0-2 1-5 2-8 4-14 7-6 2-15 2l-10 0q-4 0-7 2-2 2-2 5 0 3 2 5 2 2 6 2z'],
    2: [131, 'M26 -32l-7-5 20-11q12-7 19-14 8-8 12-17 3-10 3-23 0-11-1-19-2-7-5-10-3-3-7-3-6 0-9 5-2 4-2 13l0 13q0 9-5 14-6 5-15 5-9 0-14-6-5-5-5-15 0-10 6-19 5-9 18-14 12-6 30-6 19 0 31 5 12 6 17 15 6 9 6 21 0 10-6 19-5 9-18 18-12 8-31 17zM7 -17q0-11 8-18 9-7 26-7 8 0 15 1 7 1 13 3 7 1 14 2 7 1 14 1 7 0 11-2 4-3 7-9 2-2 4-3 1-1 3-1 3 0 4 3 1 2 1 6-1 16-6 26-4 10-12 14-7 5-17 5-8 0-14-2-6-3-11-8-4-5-8-14-2-5-3-6-2-2-4-2-3 0-5 3-1 2-2 7-1 8-3 13-3 5-7 7-5 2-11 2-8 0-12-6-5-5-5-15z'],
    3: [121, 'M57 -73l-3-3q2-1 4-1 2 0 4 0 3-1 6-1 14 0 25 5 11 4 17 12 5 8 5 20 0 14-6 24-7 10-20 15-13 6-30 6-17 0-29-4-11-5-17-12-5-7-5-17 0-9 6-14 5-6 14-6 9 0 14 5 5 5 5 13l0 10q0 6 3 11 3 4 9 4 5 0 8-3 4-3 6-10 2-6 2-16 0-16-5-22-5-7-15-7l-7 0q-4 0-5-2-2-2-2-5 0-2 1-4 1-2 4-5l44-40 2 11-54 0q-4 0-6 2-2 1-3 5l-2 8q-1 3-3 4-2 2-5 2-3 0-6-2-2-2-1-5l3-36q1-4 4-7 2-2 7-2l80 0q6 0 8 1 3 2 3 5 0 2-2 5-1 2-6 7z'],
    4: [136, 'M66 -63q0-2 0-4 1-2 3-4l25-23q3-2 4-3 2 0 4 0 2 0 3 1 1 1 1 4l0 70q0 3 2 5 1 1 3 2l8 2q3 1 4 3 2 1 2 4 0 3-2 4-2 2-6 2l-63 0q-8 0-8-6 0-5 6-7l9-2q2-1 3-2 2-2 2-5zM42 -84q5-5 8-8 2-4 2-8 0-4-1-6-1-3-3-6-1-3-2-7-2-3-2-7 0-6 3-11 3-5 9-7 6-3 15-3 10 0 17 5 6 6 6 15 0 4-1 8-2 5-6 10-4 6-12 13l-58 54-2-6 105 0q3 0 6 2 2 1 2 4 0 7-8 7l-109 0q-4 0-6-2-2-2-2-6 0-2 1-4 2-2 5-5z'],
    5: [124, 'M9 -28q0-9 5-15 6-6 15-6 9 0 14 5 5 5 5 13l0 13q0 5 3 9 3 3 9 3 7 0 11-7 5-8 5-24 0-18-6-26-7-8-17-8-3 0-7 1-3 1-6 3-3 2-6 5-3 2-5 3-2 1-5 1-3 0-5-2-2-1-2-5l0-67q0-5 3-8 2-2 8-2 2 0 5 0 3 1 7 2 5 2 11 3 6 1 13 2 6 0 13 0 12 0 18-1 6-2 10-5 3-3 6-3 2-1 3 0 1 0 2 2 1 1 1 5-2 13-8 21-6 8-16 12-10 4-24 4-8 0-17-1-9-2-16-4-8-2-14-4l9-11 0 52-5-2q6-5 11-8 6-4 13-5 7-2 15-2 16 0 27 5 11 6 18 15 6 10 6 23 0 14-7 25-7 10-20 15-14 6-31 6-16 0-27-4-11-5-17-12-5-7-5-16z'],
    6: [132, 'M75 -144q15 0 26 5 10 4 16 11 5 7 5 15 0 9-6 15-5 5-15 5-9 0-14-5-6-5-6-14l0-9q0-6-2-9-3-3-8-3-5 0-9 4-4 4-7 12-3 8-5 21-1 13-1 33 0 22 2 34 3 12 7 17 4 5 10 5 8 0 13-8 4-8 4-24 0-15-5-23-6-8-15-8-5 0-9 2-5 2-8 6-3 5-4 10l-7-4q1-7 7-14 6-7 16-11 9-4 21-4 14 0 24 5 10 4 15 13 6 10 6 23 0 14-7 25-7 11-20 17-13 6-31 6-20 0-33-9-14-8-21-24-8-15-8-36 0-25 9-43 8-17 23-26 16-10 37-10z'],
    7: [112, 'M83 -108l7 3-57 0q-4 0-6 2-1 1-2 4l-3 11q-1 3-3 5-2 1-5 1-4 0-5-2-2-2-2-5l3-42q0-4 2-7 3-2 7-2l85 0q5 0 8 2 3 3 3 7 0 2-2 5-1 2-5 7l-21 26q-7 9-12 15-5 6-7 10-2 4-3 7-1 3-1 6 0 5 3 9 2 4 5 7 3 4 5 9 3 4 3 11 0 9-7 16-7 7-20 7-12 0-20-7-8-7-8-21 0-7 3-14 3-8 9-17 7-9 19-23z'],
    8: [135, 'M63 4q-19 0-31-5-12-4-17-12-6-8-6-18 0-8 5-15 5-6 16-10 10-5 27-6l0 3q-4 4-5 11-2 7-2 14 0 13 5 21 4 8 13 8 8 0 12-6 4-5 4-15 0-7-3-12-2-6-9-11-6-4-18-7-24-7-34-17-10-11-10-25 0-12 6-22 7-11 21-17 14-7 35-7 17 0 29 5 13 5 19 14 7 9 7 20 0 9-5 16-5 8-16 13-11 5-30 6l-2-3q3-3 6-8 3-5 5-11 2-6 2-13 0-9-3-16-2-6-6-10-5-3-11-3-6 0-9 3-4 2-6 7-2 5-2 11 0 9 3 16 4 7 11 12 8 5 21 9 21 6 32 16 10 10 10 23 0 12-7 21-8 9-22 14-14 6-35 6z'],
    9: [132, 'M57 4q-15 0-25-5-11-4-16-11-6-7-6-15 0-9 6-15 6-5 15-5 9 0 15 5 5 5 5 14l0 9q0 6 3 9 2 3 8 3 6 0 11-7 5-7 8-22 3-15 3-41 0-22-3-34-2-12-7-17-4-5-9-5-9 0-13 8-5 7-5 24 0 14 6 22 5 7 14 7 5 0 10-2 4-2 7-5 3-4 4-9l7 2q-1 8-7 14-6 7-15 11-10 5-22 5-14 0-24-5-10-5-15-14-6-9-6-22 0-14 7-24 7-11 20-17 13-6 31-6 20 0 34 9 13 8 21 24 7 15 7 36 0 25-8 43-9 17-24 26-16 10-37 10z'],
  };

  const DEFS = '<defs>' +
    vagrat('guld', [[0, '#6f4f1b'], [0.1, '#c79a45'], [0.24, '#fff0bd'], [0.36, '#dcb35c'], [0.55, '#a5772c'], [0.74, '#67471a'], [0.88, '#b28438'], [1, '#3a260c']]) +
    vagrat('sockel', [[0, '#1d110a'], [0.2, '#5d3a22'], [0.32, '#6e472b'], [0.6, '#3c2415'], [1, '#140b06']]) +
    vagrat('sockelkant', [[0, '#3a2415'], [0.22, '#a67a50'], [0.34, '#b98c60'], [0.6, '#5b3a22'], [1, '#22140b']]) +
    lodrat('list', [[0, '#8a642a'], [0.3, '#f6dc98'], [0.6, '#b98a3e'], [1, '#5b3e15']]) +
    vagrat('listsida', [[0, '#7d5a25'], [0.3, '#ecca80'], [0.6, '#a87b34'], [1, '#553913']]) +
    lodrat('sammet', [[0, '#a9495a'], [0.22, '#7a2b3b'], [0.6, '#4c1724'], [1, '#2b0c14']]) +
    `<radialGradient id="rum-pk-sken" cx=".5" cy="0" r=".95">${stopp([[0, '#ffedc0', 0.5], [0.45, '#ffe2a4', 0.16], [1, '#ffe2a4', 0]])}</radialGradient>` +
    lodrat('tra', [[0, '#9a5633'], [0.45, '#6e361c'], [1, '#45200f']]) +
    vagrat('gavel', [[0, '#3f1c0d'], [1, '#1f0c05']]) +
    lodrat('bladguld', [[0, '#fff4c4'], [0.45, '#ecc468'], [0.55, '#c8963c'], [1, '#f3d489']], 'gradientUnits="userSpaceOnUse" x1="0" y1="-186" x2="0" y2="17"') +
    STJARNA + Object.entries(NAMNET).map(([id, d]) => `<path id="rum-pk-${id}" d="${d}"/>`).join('') + '</defs>';

  // ---------- tavlan ----------

  function html(vinnare, { at, sc }) {
    const punkt = ([x, y, d = 0]) => `${r2(ut(x, d))},${r2(at(x, y))}`;
    const yta = (l, fyll) => `<polygon points="${l.map(punkt).join(' ')}" fill="${fyll}"/>`;
    // en ruta på väggen eller på djupet d
    const ruta = (x0, x1, y0, y1, fyll, d = 0) => yta([[x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d]], fyll);
    // en sak i x på höjden y: platt mot väggen lutar den som väggen gör där, annars står den rakt
    const sak = (x, y, d, inne, platt = 0.96) => `<g transform="translate(${r2(ut(x, d))} ${r2(at(x, y))})` +
      `${platt ? ` skewY(${r2(Math.atan((y - 400) / (HORN - d)) * 57.3)})` : ''} scale(${r2(sc(x) * (platt || 1))} ${r2(sc(x))})">${inne}</g>`;
    const svart = (a) => `#000" opacity="${a}`;

    // guldramen med sammeten i, och skuggan på väggen
    const { x0, x1, y0, y1, list } = TAVLA;
    const [a0, a1, c0, c1] = [x0 + list * 0.85 * sc(x0), x1 - list * 0.85 * sc(x1), y0 + list, y1 - list];
    const ram = ruta(x0 + 2, x1 + 7, y0 + 5, y1 + 4, svart(0.26)) + ruta(x0 + 1, x1 + 4.5, y0 + 2, y1 + 2, svart(0.38)) + ruta(x1, x1 + 2.6, y0 + 0.8, y1 - 0.4, '#3c280e') +
      yta([[x0, y0], [x1, y0], [a1, c0], [a0, c0]], 'url(#rum-pk-list)') + yta([[x0, y1], [x1, y1], [a1, c1], [a0, c1]], 'url(#rum-pk-list)') +
      yta([[x0, y0], [a0, c0], [a0, c1], [x0, y1]], 'url(#rum-pk-listsida)') + yta([[x1, y0], [a1, c0], [a1, c1], [x1, y1]], 'url(#rum-pk-listsida)') +
      ruta(a0, a1, c0, c1, 'url(#rum-pk-sammet)" stroke="#2c1c07" stroke-width=".7') + ruta(a0, a1, c0, c0 + 2, svart(0.35)) +
      ruta(a0, a1, c0, c1, 'url(#rum-pk-sken)" class="rum-pk-ljus');

    // var och ens stjärnor och pokal
    let stjarnor = '';
    let pokaler = '';
    VEM.forEach((id, i) => {
      const n = vinnare.filter((v) => v === id).length;
      const p = Math.floor(n / VAR);
      if (n % VAR) stjarnor += sak(STJARNOR[i], c0 + 2.6, 0.3, PLATS[n % VAR].map(([x, y]) => `<use href="#rum-pk-stjarna" x="${x}" y="${r2(y + 5.2)}"/>`).join(''));
      if (!p) return;
      const x = POKALER[i];
      const [b, h] = POKAL[Math.min(p, POKAL.length) - 1];
      const k = r2((sc(x) * h) / 17.5);
      pokaler += `<g transform="translate(${r2(ut(x, HYLLA.d / 2) + 4)} ${r2(at(x, HYLLA.y))}) scale(${k})"><path d="${SKUGGA}" opacity=".16"/><path d="${SKUGGA}" opacity=".16" transform="translate(-.6 0) scale(.94)"/></g>` +
        sak(x, HYLLA.y + 0.4, HYLLA.d / 2, pokal(b, h, p * VAR), 0);
    });

    // hyllan: skuggan under, undersidan, ovansidan, gaveln närmast oss och framkanten med mässingslisten och namnen
    const { x0: h0, x1: h1, y: ho, h, d } = HYLLA;
    const hu = ho + h;
    const bokstaver = (id) => `<g transform="translate(0 1.26) scale(.01775)"><use href="#rum-pk-${id}" x="-8" y="-11" fill="#1c0a04" opacity=".85"/>` +
      `<use href="#rum-pk-${id}" x="13" y="18" fill="#1c0a04" opacity=".6"/><use href="#rum-pk-${id}" fill="url(#rum-pk-bladguld)"/></g>`;
    const hylla = ruta(h0 + 3, h1 - 2, hu, hu + 9, svart(0.22)) + ruta(h0 + 2, h1 - 1, hu, hu + 4.5, svart(0.4)) +
      yta([[h0, hu, d], [h1, hu, d], [h1, hu], [h0, hu]], '#1a0a04') + yta([[h0, ho, d], [h1, ho, d], [h1, ho], [h0, ho]], '#a9623c') +
      yta([[h1, ho, d], [h1, ho], [h1, hu], [h1, hu, d]], 'url(#rum-pk-gavel)') + ruta(h0, h1, ho, hu, 'url(#rum-pk-tra)', d) +
      ruta(h0, h1, ho, ho + 0.7, '#e0a27a" opacity=".6', d) + ruta(h0, h1, hu - 0.9, hu, '#d9b05e', d) +
      VEM.map((id, i) => sak(NAMN[i], ho + h / 2, d, bokstaver(id))).join('');

    const lampa = sak(1203, y0 - 5, 0, LAMPA, 0.95);
    // (ytan man klickar på, och som kameran siktar på i närbilden: tavlan med lampan och hyllan)
    return DEFS + ram + stjarnor + pokaler + hylla + lampa + ruta(1146, 1259, y0 - 14, 412, `${svart(0)}" class="rum-pk-yta`);
  }

  return { html, RUTA, LJUS, HAL };
})();
