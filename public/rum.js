'use strict';

// ---------- rummet ----------
//
// Förstasidan: tobaksaffären vid spelpulten, ritad i lager
// på olika djup (CSS 3D) som vrids lite när musen rör sig. Gänget – DL, DT
// och DJ – sitter som leksaksfigurer (three.js, rum-3d.js) vid ett barbord,
// dricker öl, röker och pratar. Föremålen leder inte ut ur rummet – det gör
// bara Vanlig sida i hörnet –, utan visar sig nära, som i ett rum hos Felix
// Rieseberg:
//   tv:n zoomas in (T): text-tv med en sida per match och kupongens matcher
//   live på 377 (rum-tv.js)
//   videon på disken zoomas in (V): repriserna på VHS, på tv:n och i lådan
//   bredvid, som spelas i rutan (rum-video.js)
//   datorn på disken i hörnet kommer nära (R): terminalen med kupongen, omgången,
//   lagen och spelarna (rum-register.js, datorn i three.js i rum-dator.js)
//   uret, skårtavlan (Tipsligan), oraklet, pokalhyllan, korktavlan,
//   löpsedlarna på skivan i fönstret (IFK 1982, Nacional 1988, VM 94 och Chelsea 1998,
//   rum-affischer.js; veckans löpsedel hänger hos Hasse Backe, rum-hasse.js) och dörren (med vilka vi
//   är under): kameran går fram till dem (närbilderna, sak)
//   kupongen tas i handen (K) – fylls i eller ändras –, annars går kameran
//   fram till den på pulten.
//   högen bredvid: de inlämnade kupongerna med baksidan upp; din egen tas i
//   handen därifrån när du har lämnat in, de andras när du ser deras tips.
//   Helgarderat till höger om högen (L): veckans tidning, med namnet och rubriken
//   ovanför kupongerna; den tas upp och läses (tidningen, rum-tidning.js).
//   kaffet och notan längst till vänster på pulten → Hasse Backe, som sitter
//   i baren utanför bilden (H): man vänder sig dit (rum-hasse.js).
// Det finns ingen meny: pekar man på ett föremål lyser det, och snabbvalet på
// text-tv:n med samma ämne tänds.
//
// Rummet är hela sajten (den vanliga sidan togs bort 2026-11-28). I telefonen
// fyller scenen höjden, och man ser sig omkring med fingret (pan) –
// scenen följer med och kameran vrids som med musen. På höjden är kupongen
// smal och hög (.rum.smal), som en riktig stryktipskupong, så att den går
// att fylla i; på bredden i telefonen står orden bredvid kupongen i handen
// (.rum.lag). Rörelserna stängs av med prefers-reduced-motion.
// För bilder: ?rum-t=<sekunder> fryser
// klockan, ?rum-mx=&rum-my= kamerans läge (−1…1), ?rum-vantar=DL,DT låter
// dem sitta med kupongen som om de inte hade lämnat in, ?rum-plats=0|1|2 var
// gänget sitter vid bordet (de byter var tredje dag). ?rum-register
// datorn (=isak … med den sökningen). ?rum-stopp=<timmar> som
// om det var så långt kvar till spelstoppet, ?rum-tittar som om matcherna
// pågick och ?rum-mal=dl:1,dt:-1,dj:0 som om det blev mål (rätt, fel, ingen
// skillnad), ?rum-akt=dl:skamt@6 ett påhitt, ?rum-radio radion på utan ljud (=4: sedan fyra
// sekunder), ?rum-lapp=dl:kinden:kolla@2 hur skylten
// hålls och vad man gör med den (två sekunder in), ?rum-ga=dl:5 att DL går iväg
// (fem sekunder in), ?rum-video videon nära och
// ?rum-sak=ur|skar|ram|kort|pokal|kork|vm94|ifk|nacional|chelsea|kupong|radio en närbild,
// ?rum-fasad affären utifrån (rum-fasad.js; också ?rum-sak=dorr; ?rum-fasad=sedel löpsedelsstället nära;
// ?rum-fasad-vem=inlines vilka som går förbi),
// ?rum-gym gymmet bakom porten på fasaden (rum-gym.js; med ?rum-t=40 en fast bild fyrtio sekunder in),
// ?rum-radio-lage=fm:104.3 hur kassettradion står inställd (utan ljud).
//
// Läses efter kupong.js, samtal.js, tippare.js och kronan.js och använder
// deras hjälpare (state, KP, TP, gradeRow, couponNumber, currentCoupon,
// Kronan.holders, Kronan.scene, Historik.coupons …) och tv:n i rum-tv.js
// (RumTv, läses före den här), kortregistret i rum-register.js (RumRegister, också före) och sammanställningen efter omgången i rum-block.js (RumBlock, också före). rum-3d.js (gänget), rum-saker.js (med affischerna i rum-affischer.js) och rum-inredning.js (lysröret,
// neonskylten, uret, orakelramen, paketen …) hämtas
// först när rummet visas, med three.js från jsdelivr (importmap i
// index.html); utan WebGL står rummet kvar utan dem.

window.Rum = (() => {
  const W = 1600;
  const H = 1000;
  const PERSP = 1400;
  const PIVOT = -330;
  // Högra väggen: vågräta linjer går mot flyktpunkten VP; at(x, yb) är
  // höjden yb (mätt i hörnet x = 1140) längre in mot betraktaren.
  const VP = [760, 400];
  const at = (x, yb) => VP[1] + (yb - VP[1]) * (x - VP[0]) / (1140 - VP[0]);
  const sc = (x) => (x - VP[0]) / (1140 - VP[0]);
  const r1 = (x) => Math.round(x * 10) / 10;
  const GANG = { DL: '#4d8ff0', DT: '#3db37c', DJ: '#a069e6', HB: '#d9ac4e' };
  // Skyltfönstrets och dörrens glas: där har väggen hål (masken rum-hal) och
  // utsikten bakom (rum-ute.js) syns.
  const WIN = { x: 272, y: 132, w: 676, h: 426 };
  const DORR = { x: 50, y: 136, w: 172, h: 560 };
  const box = (p) => `x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"`;


  const R = { built: false, on: false, el: null, q: new URLSearchParams(location.search), t0: performance.now(), frozen: null,
    mx: 0.5, my: -0.25, tx: 0.5, ty: -0.25, raf: 0, fig: null, zoom: null, last: 0, px: 0.5, py: 0.5, pek: 'mouse', dold: new Set() };
  const still = () => R.frozen != null;
  // (RumBak.snabbt: bakåt med svepet i telefonen, då läggs det översta bort utan rörelse, rum-bak.js)
  // (frågan ställs en gång: calm frågas flera gånger i varje bild, och varje matchMedia är en ny fråga)
  const RORELSE_AV = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => still() || Boolean(window.RumBak && RumBak.snabbt) || RORELSE_AV.matches;
  // det som läggs fram är ett lager för bakåt
  const lager = (namn, ut) => { if (window.RumBak) RumBak.fram(namn, ut); };
  const lagerUt = (namn) => { if (window.RumBak) RumBak.bort(namn); };
  const now = () => (still() ? R.frozen : (performance.now() - R.t0) / 1000);
  // kupongen i handen, tv:n, videon, en närbild (sak) eller datorn nära
  const nara = () => Boolean(R.kup || R.zoom || R.vnara || R.sak || (R.reg && R.reg.on()));
  // punkten (fx, fy) i fönstret – mitten om inget annat sägs – i scenens mått
  const mid = (fx = 0.5, fy = 0.5) => [(innerWidth * fx - R.ox) / R.k, (innerHeight * fy - R.oy) / R.k];
  // i telefonen (som i rum-3d.js och de andra): rummet sparar på minnet
  const LATT = matchMedia('(max-width: 700px), (max-height: 500px)').matches;

  function rng(a) {
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---------- scenen ----------

  function plane(z, inner, extra = 1, cls = '') {
    const k = (PERSP - z) / PERSP * extra;
    return `<div class="rum-pl${cls ? ` ${cls}` : ''}" style="transform: translateZ(${z}px) scale(${k.toFixed(4)})">${inner}</div>`;
  }
  // Varje sak i ett plan är ett eget lager (.rum-pl > * i rum.css), och
  // Safari ritar ett lager i full storlek gånger skärmens pixeltäthet: en
  // SVG får därför bara rutan (x, y, b, h) som det den ritar behöver, med
  // samma koordinater som scenen.
  const svg = (inner, cls = '', [x, y, b, h] = [0, 0, W, H], z = 1) => `<svg class="rum-layer${cls ? ` ${cls}` : ''}" viewBox="${x} ${y} ${b} ${h}" ` +
    `style="${zoom(x, y, z)}width:${b}px; height:${h}px" aria-hidden="true">${inner}</svg>`;
  // I telefonen ritas en SVG utan text, som inte behöver vara skarpare nära,
  // med z av bildpunkterna (CSS zoom och sedan förstorad igen, som ljuset i
  // rum.css): 2/3 är så många som syns där, där scenen visas förminskad.
  const zoom = (x, y, z) => (LATT && z !== 1 ? `zoom:${z}; transform:scale(${(1 / z).toFixed(4)}); transform-origin:0 0; left:${r1(x / z)}px; top:${r1(y / z)}px; ` : `left:${x}px; top:${y}px; `);

  const DEFS = `<defs>
    <linearGradient id="rum-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0f19"/><stop offset=".55" stop-color="#121826"/><stop offset="1" stop-color="#1c1d24"/></linearGradient>
    <linearGradient id="rum-furu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e1804" stop-opacity=".62"/><stop offset=".22" stop-color="#2e1804" stop-opacity=".12"/>
      <stop offset=".5" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <radialGradient id="rum-furu-lampa" cx=".5" cy="0" r=".7"><stop offset="0" stop-color="#ffe6c0" stop-opacity=".1"/><stop offset="1" stop-color="#ffe6c0" stop-opacity="0"/></radialGradient>
    <linearGradient id="rum-rwall" gradientUnits="userSpaceOnUse" x1="1140" y1="0" x2="1600" y2="0"><stop offset="0" stop-color="#0a0704" stop-opacity=".06"/><stop offset="1" stop-color="#0a0704" stop-opacity=".44"/></linearGradient>
    <linearGradient id="rum-ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d3426"/><stop offset="1" stop-color="#6b5d45"/></linearGradient>
    <linearGradient id="rum-pult" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e4a30"/><stop offset=".5" stop-color="#5a3b26"/><stop offset="1" stop-color="#3b2619"/></linearGradient>
    <linearGradient id="rum-alu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9a96"/><stop offset=".5" stop-color="#5e5e5b"/><stop offset="1" stop-color="#2e2e2c"/></linearGradient>
    <linearGradient id="rum-counter" gradientUnits="userSpaceOnUse" x1="1060" y1="0" x2="1600" y2="0"><stop offset="0" stop-color="#472b19"/><stop offset="1" stop-color="#2a180e"/></linearGradient>
    <linearGradient id="rum-knan" gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="0" y2="660"><stop offset="0" stop-color="#080401" stop-opacity=".82"/><stop offset="1" stop-color="#080401" stop-opacity=".4"/></linearGradient>
    <linearGradient id="rum-countertop" gradientUnits="userSpaceOnUse" x1="1060" y1="0" x2="1600" y2="0"><stop offset="0" stop-color="#613a23"/><stop offset="1" stop-color="#3a2113"/></linearGradient>
    <linearGradient id="rum-sill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a7262"/><stop offset="1" stop-color="#958b78"/></linearGradient>
    <radialGradient id="rum-sodium" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb35c" stop-opacity=".9"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
    <radialGradient id="rum-tube" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2b4" stop-opacity=".45"/><stop offset="1" stop-color="#ffe2b4" stop-opacity="0"/></radialGradient>
    <linearGradient id="rum-streak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb35c" stop-opacity=".5"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></linearGradient>
    <linearGradient id="rum-streakred" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3b30" stop-opacity=".55"/><stop offset="1" stop-color="#ff3b30" stop-opacity="0"/></linearGradient>
    <linearGradient id="rum-cupg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
    <radialGradient id="rum-spot" fx=".5" fy=".32"><stop offset="0" stop-color="#72613f"/><stop offset=".45" stop-color="#665737"/><stop offset=".78" stop-color="#332b1b"/><stop offset="1" stop-color="#000"/></radialGradient>
    <radialGradient id="rum-tavelspot" fx=".5" fy=".15"><stop offset="0" stop-color="#72613f"/><stop offset=".45" stop-color="#665737"/><stop offset=".78" stop-color="#332b1b"/><stop offset="1" stop-color="#000"/></radialGradient>
    <linearGradient id="rum-guld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e3a8"/><stop offset=".55" stop-color="#d4a650"/><stop offset="1" stop-color="#9c7230"/></linearGradient>
    <clipPath id="rum-hogerklipp"><polygon points="1140,90 1250,0 1600,0 1600,1000 1140,730"/></clipPath>
    <clipPath id="rum-win"><rect ${box(WIN)}/></clipPath>
    <clipPath id="rum-doorglass"><rect ${box(DORR)}/></clipPath>
    <mask id="rum-hal" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><rect ${box(WIN)} fill="#000"/><rect ${box(DORR)} fill="#000"/></mask>
    <filter id="rum-b1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.3"/></filter>
    <filter id="rum-b4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="rum-b10" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
    <filter id="rum-b24" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="24"/></filter>
    <filter id="rum-b40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
    <filter id="rum-grainwood" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.003 0.07" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .06  0 0 0 0 .03  1.5 0 0 0 -.5"/></filter>
    <filter id="rum-ved" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.22 0.0045" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .22  0 0 0 0 .11  0 0 0 0 .03  2.2 0 0 0 -.95"/></filter>
    <filter id="rum-flack" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".011 .016" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .13  0 0 0 0 .03  0 0 0 -2.2 1.25"/></filter>
    <filter id="rum-prick" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="1" seed="2"/><feColorMatrix values="0 0 0 0 .18  0 0 0 0 .12  0 0 0 0 .05  0 0 0 -9 6.4"/></filter>
    <filter id="rum-grime" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02 .006" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .52  0 0 0 0 .45  0 0 0 -2 1.1"/></filter>
  </defs>`;

  // Mjukt ljus på uret, orakelramen, Tipsligan och pokalhyllan ([cx, cy, rx, ry, styrka] i scenens mått): på uret från
  // en spot man inte ser, på de andra från tavellamporna över dem (TAVEL i rum-inredning.js, och rum-pokaler.js). Ljuset är målat i
  // väggens bild, som ritas en gång och följer väggen när kameran rör sig, och ramarna, paketen och disken får
  // samma ljus i 3D (SPOTAR i rum-inredning.js). Färgskiftningen (color-dodge) gör väggen ljusare i sin egen färg,
  // som ljus gör, i stället för att lägga en ljus hinna över den. Under tavellamporna (tavel) är fläcken ljusast
  // strax under kåpan och tonar ut nedåt (#rum-tavelspot); förut låg den mitt på tavlan och lika mycket ovanför
  // den, som från taket (2026-11-17).
  const SPOT = {
    ur: [1050, 200, 100, 118, 0.7],
    ram: [1050, 410, 150, 128, 1, true],
    liga: [1500, 410, 108, 136, 0.9, true],
    pokal: RumPokaler.LJUS,
  };
  function spotYta([cx, cy, rx, ry, a, tavel], klipp = '') {
    return `<ellipse ${klipp}cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#rum-${tavel ? 'tavelspot' : 'spot'})" opacity="${a.toFixed(2)}" style="mix-blend-mode:color-dodge"/>`;
  }

  // Furupanelen på bakväggen: lackade bräder med kvistar och ådring, mörka av
  // röken upptill och lite ljusare under takfläkten. Där en tavla har hängt (runt
  // ramen) har furan inte mörknat lika mycket.
  function furu() {
    const R0 = rng(11);
    const tones = ['#b47c43', '#a9713a', '#bb874c', '#a46c36', '#b78046', '#ad763e'];
    let s = '';
    for (let x = 0; x < 1140; x += 34) {
      s += `<rect x="${x}" y="90" width="34" height="640" fill="${tones[(R0() * tones.length) | 0]}"/>` +
        `<rect x="${x}" y="90" width="1.8" height="640" fill="#26150a" opacity=".75"/><rect x="${x + 1.8}" y="90" width="1.2" height="640" fill="#f0c48a" opacity=".3"/>`;
    }
    s += '<rect x="0" y="90" width="1140" height="640" filter="url(#rum-ved)" opacity=".55"/>';
    for (let i = 0; i < 46; i++) {
      const x = r1(R0() * 1140), y = r1(100 + R0() * 620), rx = 2.4 + R0() * 3.6, ry = rx * (0.55 + R0() * 0.3);
      s += `<ellipse cx="${x}" cy="${y}" rx="${r1(rx * 2.6)}" ry="${r1(ry * 3.4)}" fill="#6a3c16" opacity=".28" filter="url(#rum-b1)"/>` +
        `<ellipse cx="${x}" cy="${y}" rx="${r1(rx)}" ry="${r1(ry)}" fill="#5a3010" opacity=".9"/><ellipse cx="${r1(x - rx * 0.2)}" cy="${y}" rx="${r1(rx * 0.45)}" ry="${r1(ry * 0.45)}" fill="#2a1405"/>`;
    }
    return `${s}<rect x="980" y="282" width="150" height="212" fill="#e2ad6e" opacity=".22"/>
  <rect x="0" y="90" width="1140" height="640" fill="#1c1006" opacity=".3"/>
  <rect x="0" y="90" width="1140" height="640" fill="url(#rum-furu)"/>
  <ellipse cx="575" cy="90" rx="620" ry="420" fill="url(#rum-furu-lampa)"/>
  <rect x="0" y="90" width="1140" height="640" filter="url(#rum-flack)" opacity=".3"/>
  <rect x="0" y="90" width="1140" height="640" filter="url(#rum-prick)" opacity=".35"/>
  <rect x="0" y="90" width="1140" height="7" fill="#000" opacity=".35"/>`;
  }

  // Högra väggen (2026-11-16) tapetserades på 90-talet, medan furun på bakväggen fick vara kvar: en
  // engelsk pubtapet i flaskgrönt med ett spaljémönster i ton (2026-11-19, i stället för konfettin, som
  // hade för många färger), en mörkgrön bård med guldkanter och guldromber och under den en bröstpanel
  // i samma lackade furu som bakväggen, med en list överst. Panelen syns mellan bardisken (yb 490) och
  // listen; bården går precis under Tipsligan och bakom korktavlans nederkant (VAGG). Allt ritas i
  // väggens plan – z in från hörnet mot betraktaren och yb mätt som i hörnet – och förs ut i bilden med
  // vp, så att bräderna, spaljén och romberna står tätare in mot hörnet. Röken har mörkt tapeten
  // upptill, och ljuset klingar av ut mot betraktaren (rum-rwall), som på den nikotingula väggen som var
  // där förut. Ritas mellan x0 och x1 i bilden: i bg, i taket (tak) där väggen fortsätter upp och i
  // videons hörn (vaggSvg i rum-video.js, som får den härifrån).
  const TAPET = { bard: 423, list: 451, panel: 458, farg: { bas: '#2e4a3a', spalje: '#3f604b', ros: '#4d7059', bard: '#1d3127', guld: '#b8964e' } };
  function hogerVagg(x0 = 1140, x1 = W) {
    const vp = (z, yb) => { const q = 1000 / (1000 - z); return [VP[0] + 380 * q, VP[1] + (yb - VP[1]) * q]; };
    const zx = (x) => 1000 * (1 - 380 / (x - VP[0]));
    const [z0, z1] = [Math.max(0, zx(x0) - 40), Math.min(900, zx(x1) + 40)];
    const pts = (l) => l.map(([z, yb]) => vp(z, yb)).map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');
    const d = (l) => `M${pts(l).replace(/ /g, 'L')}Z`;
    const quad = (za, zb, ya, yb, fill, extra = '') => `<polygon points="${pts([[za, ya], [zb, ya], [zb, yb], [za, yb]])}" fill="${fill}"${extra}/>`;
    const { bard: B, list: L, panel: P } = TAPET;
    const F = TAPET.farg;
    // en smal fyrhörning längs sträckan a–b i väggens plan, b bred, och en romb kring (u, v)
    const streck = ([a0, a1], [b0, b1], b) => {
      const n = Math.hypot(b0 - a0, b1 - a1) || 1;
      const [nx, ny] = [((a1 - b1) / n) * b / 2, ((b0 - a0) / n) * b / 2];
      return d([[a0 - nx, a1 - ny], [b0 - nx, b1 - ny], [b0 + nx, b1 + ny], [a0 + nx, a1 + ny]]);
    };
    const romb = (u, v, bz, by) => d([[u, v - by], [u + bz, v], [u, v + by], [u - bz, v]]);
    // (mönstren börjar på jämna steg från hörnet, så att de möts där bilden, taket och videohörnet möts)
    const forst = (steg) => Math.floor(z0 / steg) * steg - steg;
    // tapeten: spaljén är två diagonaler i varje fält, 30 brett och 40 högt, med en romb där de korsar
    // fältens hörn och en mindre i mitten, i en bana per ton
    let s = quad(z0, z1, 0, B, F.bas);
    let spalje = '';
    let rosor = '';
    for (let z = forst(30); z < z1; z += 30) {
      for (let y = 0; y < B; y += 40) {
        spalje += streck([z, y], [z + 30, y + 40], 1.3) + streck([z + 30, y], [z, y + 40], 1.3);
        rosor += romb(z, y, 3.2, 4.2) + romb(z + 15, y + 20, 2.2, 3);
      }
    }
    s += `<path d="${spalje}" fill="${F.spalje}"/><path d="${rosor}" fill="${F.ros}"/>`;
    // bården: mörkgrön med två guldlinjer och en rad guldromber
    let ruter = '';
    for (let z = forst(24); z < z1; z += 24) ruter += romb(z + 12, (B + L) / 2, 3.4, 4.6);
    s += quad(z0, z1, B, L, F.bard) + quad(z0, z1, B + 3, B + 4.4, F.guld) + quad(z0, z1, L - 4.4, L - 3, F.guld) +
      `<path d="${ruter}" fill="${F.guld}"/>`;
    // bröstpanelen: furubräder som på bakväggen (34 breda), med fogar, ådring och några kvistar
    const toner = ['#b47c43', '#a9713a', '#bb874c', '#a46c36', '#b78046', '#ad763e'];
    const R1 = rng(23);
    for (let z = 0; z < z1; z += 34) {
      const ton = toner[(R1() * toner.length) | 0];
      const kvist = R1() < 0.4 ? [z + 6 + R1() * 22, 462 + R1() * 24] : null;
      if (z + 34 < z0) continue;
      s += quad(z, z + 34, P, 730, ton) + quad(z, z + 1.8, P, 730, '#26150a', ' opacity=".75"') + quad(z + 1.8, z + 3, P, 730, '#f0c48a', ' opacity=".3"');
      if (kvist) {
        const [u, v] = kvist;
        s += `<path d="${d([0, 1, 2, 3, 4, 5, 6, 7].map((k) => [u + 2.6 * Math.cos(k * 0.785), v + 1.8 * Math.sin(k * 0.785)]))}" fill="#5a3010" opacity=".85"/>`;
      }
    }
    const panel = `<polygon points="${pts([[z0, P], [z1, P], [z1, 730], [z0, 730]])}"`;
    s += `${panel} filter="url(#rum-ved)" opacity=".55"/>${panel} fill="#1c1006" opacity=".3"/>`;
    // listen: samma furu, lite utanför panelen, ljus överkant och skugga under
    s += quad(z0, z1, L, P, '#a46c36') + quad(z0, z1, L, L + 1.4, '#e0b27a', ' opacity=".7"') + quad(z0, z1, P - 1.2, P, '#26150a', ' opacity=".5"') +
      quad(z0, z1, P, P + 4, '#000', ' opacity=".32"') + quad(z0, z1, P + 4, P + 9, '#000', ' opacity=".12"');
    // röken upptill och ljuset som klingar av mot betraktaren
    for (let i = 0; i < 6; i++) s += quad(z0, z1, 90 + i * 22, 112 + i * 22, '#2e1804', ` opacity="${(0.3 - i * 0.05).toFixed(2)}"`);
    const yta = `<polygon points="${pts([[z0, 0], [z1, 0], [z1, 730], [z0, 730]])}"`;
    return `${s}${yta} fill="url(#rum-rwall)"/>${yta} filter="url(#rum-flack)" opacity=".45"/>`;
  }

  // Bardisken längs högra väggen, som i en pub: en skiva i mörk lackad
  // mahogny med en tjock rundad kant, som sticker ut en dryg decimeter över
  // fronten så att man har plats för benen. Under kanten bär konsoler upp
  // skivan, och på fronten sitter krokar i mässing. Inne vid bakväggen syns
  // väggen i skuggan under skivan. Fronten har fyllningar i ramar. Den går från bakväggen
  // ut mot pulten, mot flyktpunkten, så allt på den är större ju längre ut
  // det är, och ramarna och krokarna står lika långt isär längs disken –
  // tätare inne vid hörnet. Ritas mellan x = a och z: i bilden (bg) och till
  // höger om den i videons hörn (vaggSvg i rum-video.js), så att disken är
  // likadan hela vägen.
  function disk(a = 1060, z = W) {
    // kanten och fronten, bildpunkter till höger om flyktpunkten vid
    // bakväggen (väggen 380); fronten möter bakväggen i x = 1115
    const [E, F] = [300, 355];
    const XF = VP[0] + F;
    // en punkt X till höger och yb högt (mätt vid bakväggen) på djupet Z
    // (bakväggen 1000), och höjden yb i kantens och frontens plan
    const p3 = (X, yb, Z) => [VP[0] + X * 1000 / Z, VP[1] + (yb - VP[1]) * 1000 / Z];
    const ky = (x, yb) => VP[1] + (yb - VP[1]) * (x - VP[0]) / E;
    const fy = (x, yb) => VP[1] + (yb - VP[1]) * (x - VP[0]) / F;
    const sy = (x, X) => VP[1] + 90 * (x - VP[0]) / X;
    const pts = (list) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');
    const poly = (list, fill, extra = '') => `<polygon points="${pts(list)}" fill="${fill}"${extra}/>`;
    // ett band mellan höjderna y0 och y1 i kantens (y = ky) eller frontens plan
    const band = (y, y0, y1, fill, x0, x1) => poly([[x0, y(x0, y0)], [x1, y(x1, y0)], [x1, y(x1, y1)], [x0, y(x0, y1)]], fill);
    const fa = Math.max(a, XF);
    // djupet för ram i (bakväggen 0), med ramarna en halv meter isär
    const ram = (i) => 1000 - 128.57 * i;
    const xf = (Z) => VP[0] + F * 1000 / Z;

    // fronten, och bakväggen i skuggan under skivan
    let s = poly([[fa, fy(fa, 501)], [z, fy(z, 501)], [z, 1020], [fa, 1020]], 'url(#rum-counter)');
    if (a < XF) s += poly([[a, 490], [XF, 490], [XF, 1020], [a, 1020]], 'url(#rum-knan)') +
      `<line x1="${XF}" y1="501" x2="${XF}" y2="1020" stroke="#120804" stroke-opacity=".6" stroke-width="1.2"/>`;
    // fyllningarna mellan ramarna, lite inskjutna – mörka i skuggan överst
    // och med en ljus kant där ramen till vänster vänder sig mot en
    for (let i = 0; xf(ram(i)) < z; i++) {
      const [x0, x1] = [xf(ram(i) - 7), xf(ram(i + 1) + 7)];
      if (x1 < a) continue;
      s += band(fy, 524, 712, 'rgba(0,0,0,.2)', x0, x1) + band(fy, 524, 529, 'rgba(0,0,0,.28)', x0, x1) +
        band(fy, 524, 712, 'rgba(232,184,128,.1)', x0, x0 + 2.4 * (x0 - VP[0]) / F);
    }
    // skuggan under skivan
    s += band(fy, 501, 548, 'rgba(0,0,0,.5)', fa, z) + band(fy, 548, 585, 'rgba(0,0,0,.26)', fa, z) + band(fy, 585, 630, 'rgba(0,0,0,.1)', fa, z);
    // krokarna, en mitt i varje fält
    for (let i = 0; xf(ram(i)) < z; i++) {
      const Z = ram(i + 0.5);
      if (xf(Z) < a - 20) continue;
      const q = 1000 / Z;
      const [b0, b1, b2] = [p3(F, 533, Z), p3(F - 9, 537, Z), p3(F - 8.5, 529.5, Z)];
      s += poly([p3(F, 529, Z + 2.5), p3(F, 529, Z - 2.5), p3(F, 538, Z - 2.5), p3(F, 538, Z + 2.5)], '#4a3618') +
        `<path d="M${pts([b0])} Q${pts([b1])} ${pts([b2])}" fill="none" stroke="#9a7838" stroke-width="${r1(1.3 * q)}" stroke-linecap="round"/>`;
    }
    // konsolerna i järn under skivan, vid varannan ram
    for (let i = 1; xf(ram(i)) < z + 200; i += 2) {
      const Z = ram(i);
      if (xf(Z) < a - 60) continue;
      const [t, c, b] = [p3(E + 8, 501, Z), p3(F - 4, 506, Z), p3(F, 546, Z)];
      s += `<path d="M${pts([t])} Q${pts([c])} ${pts([b])}" fill="none" stroke="#140c07" stroke-width="${r1(2.2 * 1000 / Z)}" stroke-linecap="round"/>` +
        `<path d="M${pts([t])} Q${pts([c])} ${pts([b])}" fill="none" stroke="#8a6a4a" stroke-opacity=".3" stroke-width="${r1(0.6 * 1000 / Z)}" transform="translate(-0.8 -0.4)"/>`;
    }
    // överst skivan, med en blank strimma från lysröret och fogarna mellan
    // plankorna, och kanten: ljus överst där den rundar av, mörk under
    const start = (X) => (a < VP[0] + X ? [VP[0] + X, 490] : [a, sy(a, X)]);
    const strimma = (X0, X1, fill) => poly([start(X0), [z, sy(z, X0)], [z, sy(z, X1)], start(X1)], fill);
    s += poly([...(a < 1140 ? [[a, 490], [1140, 490]] : [[a, sy(a, 380)]]), [z, sy(z, 380)], [z, ky(z, 490)], [a, ky(a, 490)]], 'url(#rum-countertop)') +
      strimma(309, 330, 'rgba(255,226,180,.05)') + strimma(313, 322, 'rgba(255,226,180,.07)') +
      [327, 346, 364].map((X) => `<polyline points="${pts([start(X), [z, sy(z, X)]])}" fill="none" stroke="#1c0c04" stroke-opacity=".22" stroke-width="1"/>`).join('') +
      strimma(300, 303.5, 'rgba(255,214,160,.22)');
    return s + band(ky, 490, 491.8, '#a87650', a, z) + band(ky, 491.8, 496.5, '#653a21', a, z) + band(ky, 496.5, 501, '#341b0d', a, z) +
      band(ky, 501, 502.6, 'rgba(0,0,0,.55)', a, z);
  }

  // Bakgrunden: taket, väggarna (furupanelen och den tapetserade högra
  // väggen, hogerVagg), dörren, skyltfönstret och disken. Lysröret, skyltarna och
  // paketen är i 3D (rum-inredning.js).
  // Undertaket är i 3D (innertak i rum-inredning.js), ovanpå taket här och i bg(). Här under står samma
  // bärverk platt, ifall 3D-delen inte kommer: plattor på 60 × 60 cm (120 enheter) med fläkten mitt i en, z
  // djupet ut från bakväggen, där taket är y 90 (310 över ögat), och högra väggen vid X 1140.
  const TAK_X = Array.from({ length: 13 }, (_, i) => -397 + 120 * i);
  const TAK_Z = [80, 200, 320, 440, 560];
  function takLinjer(y0, y1) {
    const ty = (z) => 400 - 310000 / (1000 - z);
    const tx = (x, z) => 760 + ((x - 760) * 1000) / (1000 - z);
    const zAv = (y) => 1000 - 310000 / (400 - y);
    const [za, zb] = [zAv(y1), zAv(y0)];
    let s = '';
    for (const x of TAK_X) s += `<line x1="${r1(tx(x, za))}" y1="${r1(ty(za))}" x2="${r1(tx(x, zb))}" y2="${r1(ty(zb))}"/>`;
    for (const z of TAK_Z) if (z > za && z < zb) s += `<line x1="${r1(tx(-600, z))}" y1="${r1(ty(z))}" x2="${r1(tx(1140, z))}" y2="${r1(ty(z))}"/>`;
    return s;
  }
  // Taket närmare betraktaren, i telefonen på höjden där scenen står långt ner i fönstret (pan): i
  // bakväggens plan, så att det sitter ihop med bg() när kameran vrids. Plattorna går mot flyktpunkten
  // och blir större ju närmare man kommer, takfläktens sken klingar av, och högerväggen fortsätter upp,
  // över en list där hyllorna slutar.
  function tak() {
    const [X0, X1, Y0] = [-200, 1800, -340];
    const hornX = 1250 + (-Y0 * 110) / 90;
    return svg(`<defs>
    <linearGradient id="rum-tak-yta" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${Y0}"><stop offset="0" stop-color="#6b5d45"/><stop offset=".34" stop-color="#4e4332"/><stop offset=".62" stop-color="#3a3125"/><stop offset="1" stop-color="#221c14"/></linearGradient>
    <radialGradient id="rum-tak-sken" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(575 -30) scale(420 170)"><stop offset="0" stop-color="#b48c5c" stop-opacity=".34"/><stop offset="1" stop-color="#b48c5c" stop-opacity="0"/></radialGradient>
    <linearGradient id="rum-tak-vagg" gradientUnits="userSpaceOnUse" x1="0" y1="${Y0}" x2="0" y2="0"><stop offset="0" stop-color="#0a0704" stop-opacity=".62"/><stop offset="1" stop-color="#0a0704" stop-opacity="0"/></linearGradient>
    <radialGradient id="rum-tak-flack"><stop offset="0" stop-color="#140c04" stop-opacity=".34"/><stop offset=".7" stop-color="#140c04" stop-opacity=".14"/><stop offset="1" stop-color="#140c04" stop-opacity="0"/></radialGradient>
    <clipPath id="rum-tak-hoger"><polygon points="1250,4 ${r1(hornX)},${Y0} ${X1},${Y0} ${X1},4"/></clipPath>
  </defs>
  <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${4 - Y0}" fill="url(#rum-tak-yta)"/>
  <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${4 - Y0}" fill="url(#rum-tak-sken)"/>
  <ellipse cx="318" cy="-96" rx="118" ry="30" fill="url(#rum-tak-flack)"/><ellipse cx="846" cy="-188" rx="150" ry="44" fill="url(#rum-tak-flack)"/>
  <g stroke="#efe4c8" stroke-opacity=".3" stroke-width="2.6">${takLinjer(Y0, 0)}</g>
  <g clip-path="url(#rum-tak-hoger)">${hogerVagg(1250, X1)}</g>
  <polygon points="1250,4 ${r1(hornX)},${Y0} ${X1},${Y0} ${X1},4" fill="url(#rum-tak-vagg)"/>
  <polygon points="1250,4 1265,-12 ${X1},-12 ${X1},4" fill="#160e08" fill-opacity=".8"/>
  <line x1="1265" y1="-12" x2="${X1}" y2="-12" stroke="#b09a74" stroke-opacity=".22" stroke-width="1.4"/>`, 'rum-tak', [X0, Y0, X1 - X0, 4 - Y0], 0.25);
  }

  // Karmens profil: ljuset fångas i ytterkanten, och mot glaset (och mittposten) ligger en fals i skugga,
  // så att karmen syns som en karm också nära (vid radion), där den annars var en slät mörk platta.
  const KARM = `<g fill="none"><path d="M262.6 568 V122.6 H957.4 V568" stroke="#d8d0bc" stroke-opacity=".2" stroke-width="1.2"/>
    <path d="M264.4 568 V124.4 H955.6 V568" stroke="#000" stroke-opacity=".18" stroke-width="1"/>
    <g stroke="#000" stroke-opacity=".5" stroke-width="1.6"><rect x="${WIN.x - 0.8}" y="${WIN.y - 0.8}" width="${WIN.w + 1.6}" height="${WIN.h + 1.6}"/><path d="M603.2 132 V558 M616.8 132 V558"/></g>
    <g stroke="#cfc8b6" stroke-opacity=".12" stroke-width="1"><path d="M610 132.5 V558"/></g></g>`;

  function bg() {
    return svg(`${DEFS}
  <polygon points="0,0 1250,0 1140,90 0,90" fill="url(#rum-ceil)"/>
  <rect x="0" y="0" width="1250" height="90" filter="url(#rum-prick)" opacity=".5"/>
  <ellipse cx="650" cy="44" rx="470" ry="52" fill="#3a2a0e" opacity=".42" filter="url(#rum-b24)"/>
  <path d="M1010 8 q22 -6 40 6 q18 14 -2 26 q-20 10 -40 -2 q-16 -14 2 -30 z" fill="#5a4418" opacity=".28" filter="url(#rum-b4)"/>
  <path d="M1010 8 q22 -6 40 6 q18 14 -2 26 q-20 10 -40 -2 q-16 -14 2 -30 z" fill="none" stroke="#2a1e08" stroke-opacity=".35" stroke-width="1.6"/>
  <g stroke="#efe4c8" stroke-opacity=".3" stroke-width="1.6">${takLinjer(0, 90)}</g>
  <ellipse cx="575" cy="58" rx="330" ry="62" fill="url(#rum-tube)" filter="url(#rum-b24)" class="rum-tubeglow"/>

  <g mask="url(#rum-hal)">
  ${furu()}
  <path d="M640 92 q30 26 18 60 q-6 22 10 40" fill="none" stroke="#3b2a12" stroke-opacity=".28" stroke-width="7" filter="url(#rum-b4)"/>
  ${spotYta(SPOT.ur)}
  ${spotYta(SPOT.ram)}
  </g>
  <ellipse cx="760" cy="104" rx="58" ry="16" fill="none" stroke="#4a3412" stroke-opacity=".3" stroke-width="3" filter="url(#rum-b1)"/>
  <ellipse cx="768" cy="106" rx="40" ry="10" fill="#4a3412" opacity=".12" filter="url(#rum-b4)"/>
  <path d="M700 90 L700 104 Q700 112 690 114 L360 120 Q352 121 352 130" fill="none" stroke="#2c2a26" stroke-width="2.2" opacity=".85"/>
  <g fill="#cbbf9e" opacity=".5"><rect x="512" y="114" width="5" height="3" rx="1"/><rect x="420" y="117" width="5" height="3" rx="1"/></g>
  <path d="M0 470 q30 -10 60 4 l-4 18 q-30 -8 -56 2 z" fill="#2a1e0c" opacity=".14" filter="url(#rum-b4)"/>

  <g clip-path="url(#rum-hogerklipp)">${hogerVagg()}</g>
  <line x1="1140" y1="90" x2="1140" y2="730" stroke="#000" stroke-opacity=".35" stroke-width="3"/>
  <polygon points="1140,90 1600,0 1600,1000 1140,730" fill="#000" opacity=".2"/>
  ${spotYta(SPOT.liga, 'clip-path="url(#rum-hogerklipp)" ')}
  ${spotYta(SPOT.pokal, 'clip-path="url(#rum-hogerklipp)" ')}

  <rect x="36" y="122" width="200" height="610" fill="#3b3b3d" mask="url(#rum-hal)"/>
  <g clip-path="url(#rum-doorglass)"><rect x="50" y="136" width="172" height="560" filter="url(#rum-grime)" opacity=".5"/></g>
  <rect x="50" y="136" width="172" height="560" fill="#fff" opacity=".03"/>
  <rect x="44" y="420" width="184" height="16" rx="3" fill="url(#rum-alu)"/>
  <path d="M36 122 h200 v610 h-200 z M50 136 v560 h172 v-560 z" fill="#1e1e20" fill-rule="evenodd" opacity=".001"/>

  <rect x="262" y="122" width="696" height="446" fill="#3a3a3c" mask="url(#rum-hal)"/>
  <g clip-path="url(#rum-win)">
    <rect x="272" y="132" width="676" height="426" fill="#fff" opacity=".03"/>
    <rect x="420" y="150" width="420" height="5" rx="2" fill="#fff" opacity=".12" filter="url(#rum-b1)"/>
    <rect x="272" y="132" width="676" height="426" filter="url(#rum-grime)" opacity=".45"/>
    <rect x="272" y="520" width="676" height="38" fill="#2a2418" opacity=".35" filter="url(#rum-b4)"/>
  </g>
  <rect x="604" y="132" width="12" height="426" fill="#3a3a3c"/>
  <rect x="262" y="558" width="696" height="12" fill="#2c2c2e"/>
  ${KARM}
  <path d="M940 122 l18 0 l0 30 l-9 -6 l-4 10 l-5 -12 z" fill="#8e8064" opacity=".5"/>

  ${disk()}
  <g stroke="#d9a878" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round">
    <line x1="1092" y1="500.5" x2="1130" y2="512"/><line x1="1236" y1="543.5" x2="1250" y2="547.5"/><line x1="1318" y1="568" x2="1372" y2="584"/><line x1="1490" y1="620" x2="1512" y2="627"/>
  </g>
  <g fill="none" stroke="#e8c89a" stroke-opacity=".1" stroke-width="1.2"><ellipse cx="1112" cy="496" rx="8" ry="2.2"/><ellipse cx="1318" cy="557" rx="12" ry="3.4"/><ellipse cx="1339" cy="562" rx="11" ry="3.2"/></g>`, '', undefined, 2 / 3) +
      // Namnet i bladguld på glaset, spegelvänt inifrån som neonskylten, i
      // en egen SVG: Chrome lägger ut text i SVG på nytt i varje bildruta
      // medan rummet vrids, och då ritades hela väggen om varje gång.
      svg(`<defs><path id="rum-dorrbage" d="M66 252 Q136 232 206 252"/></defs>
  <a class="rum-sak" role="button" tabindex="0" data-sak="dorr" aria-label="Namnet på dörren" id="rum-dorrnamn">
    <rect x="60" y="226" width="152" height="72" fill="#000" opacity=".001"/>
    <g transform="translate(272 0) scale(-1 1)" font-family="Fraunces" text-anchor="middle">
      <text font-style="italic" font-weight="700" font-size="21" fill="#1a1208" opacity=".55" transform="translate(1.5 2)"><textPath href="#rum-dorrbage" startOffset="50%">Matchfixarna</textPath></text>
      <text font-style="italic" font-weight="700" font-size="21" fill="url(#rum-guld)" stroke="#3a2808" stroke-width=".8" paint-order="stroke"><textPath href="#rum-dorrbage" startOffset="50%">Matchfixarna</textPath></text>
      <line x1="92" y1="262" x2="180" y2="262" stroke="url(#rum-guld)" stroke-width="1.2"/>
      <text x="136" y="277" font-weight="700" font-size="10.5" letter-spacing="2.4" fill="url(#rum-guld)" stroke="#3a2808" stroke-width=".4" paint-order="stroke">TOBAK &amp; SPEL</text>
      <text x="136" y="292" font-style="italic" font-size="9.5" fill="#d8b46a" opacity=".9">Öppet till spelstoppet</text>
    </g>
  </a>`, '', [44, 210, 184, 100]) +
      // Neonens sken genom fönstret för sig: det blinkar med neonen
      // (neonOn), och i väggens SVG ritades hela väggen om varje gång. Det
      // står längre till vänster än disken, som ritas efter det i väggen.
      svg('<ellipse cx="440" cy="236" rx="320" ry="200" fill="#ff4a30" opacity=".08" filter="url(#rum-b40)" class="rum-neonglow"/>', 'rum-sken', [0, 0, 900, 560], 0.25);
  }

  // Neonskylten är i 3D (rum-inredning.js) och glappar ibland (neonOn); här
  // är skenet runt den.
  function neon() {
    return svg('<ellipse cx="440" cy="168" rx="160" ry="58" fill="#ff3a2a" opacity=".28" filter="url(#rum-b24)" class="rum-neonhalo"/>', 'rum-sken', [100, 40, 680, 260], 0.25);
  }

  // ---------- de sju sakerna ----------

  // Föremålen är knappar (utan adress): de leder inte ut ur rummet. Enter
  // och mellanslag klickar på dem (wire).
  const KNAPP = 'role="button" tabindex="0"';

  // 5. Omgångens orakel: oraklet ur Olympen (Kronan.scene, fotona på
  // sockeln) under stationsuret, i en förgylld ram med mässingsskylten under
  // (båda i 3D, rum-inredning.js). Ett skimmer drar då och då över glaset.
  function frameHtml() {
    return `<a class="rum-ram rum-sak" ${KNAPP} data-nav="olympen" data-sak="ram" aria-label="Omgångens orakel">` +
      '<span class="rum-ram-list"><span class="kr-scene kr-orakel" id="rum-ram-bild"></span><span class="rum-ram-glans"></span></span></a>';
  }

  // Visitkortet: fäst med ett mässingsstift på väggen mellan stationsuret och
  // orakelramen, lite snett. Namnet, våra autografer – det vi kallas
  // (Tippoang.kallas: efternamnet, Dogge för Johansson) i var och ens handstil
  // och bläck, som på kupongen (samtal.css), med hela namnet tryckt under – och
  // devisen från Om oss. Ett klick går fram till det (närbilderna, sak). Kortet
  // ritas i sina egna mått (440 × 285) och förminskas till scenens (rum.css).
  const VISIT = [['Daniel Laino', 'M3 9 C30 14 70 13 116 4'], ['Daniel Tejder', 'M2 6 C28 15 64 3 92 10 S112 12 118 6'], ['Daniel Johansson', 'M4 11 C40 4 82 15 118 7']];
  function kortHtml() {
    const gang = VISIT.map(([n, d], i) => `<span class="vk-k${i}"><i>${Tippoang.kallas(n)}</i>` +
      `<svg viewBox="0 0 120 18" aria-hidden="true"><path d="${d}"/></svg><small>${n}</small></span>`).join('');
    return `<a class="rum-sak rum-kort" ${KNAPP} data-sak="kort" aria-label="Visitkortet" id="rum-kort"><span class="vk">` +
      '<span class="vk-namn"><img src="logo.svg" alt="" width="28" height="28" draggable="false"><b>Matchfixarna</b></span>' +
      `<span class="vk-gang">${gang}</span>` +
      '<span class="vk-devis"><b>Vi tippar engelsk fotboll tillsammans.</b><i>O det handlar om pengarna.<br>Det har alltid handlat om pengarna.</i></span>' +
      '<i class="vk-stift" aria-hidden="true"></i></span></a>';
  }

  // Högra väggen i perspektiv: ett element med väggens mått (z = djupet in
  // från hörnet, y = höjden i hörnet) vrids in mot väggen. P = 1000 px.
  const wz = (x) => 1000 * (1 - (1140 - VP[0]) / (x - VP[0]));
  function onWall(x0, x1, yb0, yb1, cls, inner, attrs) {
    const z0 = wz(x0);
    return `<a class="${cls} rum-sak" ${attrs} style="top:${yb0}px; height:${yb1 - yb0}px; width:${r1(wz(x1) - z0)}px; transform: rotateY(-90deg) translateX(${r1(z0)}px)">${inner}</a>`;
  }

  // Högra väggen (2026-11-15, B av tre skisser): i hörnet pokalhyllan (POKAL) mellan tv:n och
  // datorn på disken (rum-register.js, rum-dator.js), i mitten korktavlan och längst ut
  // Tipsligan, störst och lättast att läsa, över lådan och videon på disken. Tavlorna har
  // samma mitt på höjden, korktavlan går fri från tv:ns underkant och Tipsligan från lådan.
  // Måtten är [x0, x1, y0, y1] som i onWall (x där väggen är z = 1000 · (1 − 380 / (x − 760))
  // djupt: korktavlan z 270–400, Tipsligan 420–530, lika bred som förut); ramarna i 3D
  // (rum-inredning.js) och kopiorna i videohörnet (tavlor i rum-video.js) får dem härifrån.
  const VAGG = {
    skar: [1415.2, 1568.5, 355, 423],
    kork: [1280.5, 1393.3, 338, 440],
  };

  // 3. Korktavlan med gängets gamla kuponger, rättade med röd penna.
  // 6. Skårtavlan med Tipsligan – säsongens ställning i gänget – i vita
  //    plastbokstäver.
  function rightWall() {
    const [skar, kork] = [VAGG.skar, VAGG.kork];
    return '<div class="rum-hv">' +
      onWall(...skar, 'rum-skar', '<span class="rum-skar-in" id="rum-skar"></span>', `${KNAPP} data-nav="olympen" data-sak="skar" aria-label="Tipsligan"`) +
      onWall(...kork, 'rum-kork', '<span class="rum-kork-in" id="rum-kork"></span>', `${KNAPP} data-nav="olympen" data-sak="kork" aria-label="Korktavlan"`) +
      '</div>';
  }

  // 4. Pokalhyllan: sammetstavlan i hörnet, z 50–215, mitt mellan tv:ns underkant och datorn (rum-pokaler.js,
  //    läses före den här). Den ritas på väggen: en platt tavla i 3D trycks ihop där, och pokalerna är runda.
  //    Allt ligger i knappen, så att det lyser som de andra föremålen när man pekar på det.
  function pokalHtml(vinnare) {
    return `<a ${KNAPP} data-nav="olympen" data-sak="pokal" class="rum-sak rum-pokal" aria-label="Pokalhyllan">${RumPokaler.html(vinnare, { at, sc })}</a>`;
  }

  // ---------- lagren ----------

  function table() {
    // Träet är färdiga bilder (scripts/rum/pult.mjs): samma pult som framför Hasse Backe (rum-pult.js), med
    // hörnet och geringssnittet längst till vänster. Gradienten under syns tills de är hämtade. Ringarna efter
    // glas är desamma som i hans bild och ritas när rum-pult.js är hämtad (ringar nedan). Brännmärkena skiftar
    // med dagen, mest vid askkoppen.
    let h = (Math.floor(Date.now() / 86400000) * 13 + 5) % 2147483647 || 1;
    const R0 = () => { h = (h * 16807) % 2147483647; return (h - 1) / 2147483646; };
    let spar = '';
    for (let i = 0; i < 6; i++) {
      const vid = i < 4;
      const x = r1(vid ? 1360 + R0() * 170 : 380 + R0() * 1000);
      const y = r1(vid ? 690 + R0() * 110 : 700 + R0() * 260);
      spar += `<ellipse cx="${x}" cy="${y}" rx="14" ry="4.6" fill="#0c0602" opacity=".32"/><ellipse cx="${x}" cy="${y}" rx="8" ry="2.8" fill="#0c0602" opacity=".82"/>`;
    }
    return svg(`<rect x="-10" y="650" width="1620" height="360" fill="url(#rum-pult)"/>
  <image href="rum/pult.webp" x="-10" y="650" width="1620" height="350" preserveAspectRatio="none"/><g class="rum-sol"></g>
  <rect x="-10" y="647" width="1620" height="6" fill="url(#rum-alu)"/>
  <g stroke="#e8e0cc" stroke-opacity=".35" stroke-width="1.2"><line x1="210" y1="649" x2="268" y2="649"/><line x1="720" y1="650" x2="742" y2="650"/><line x1="1302" y1="649" x2="1380" y2="649"/></g>
  <ellipse cx="800" cy="840" rx="580" ry="160" fill="#ffd9a6" opacity=".10" filter="url(#rum-b40)"/>
  <ellipse cx="460" cy="700" rx="320" ry="50" fill="#ff4a30" opacity=".10" filter="url(#rum-b40)"/>
  <g class="rum-ringar"></g>${spar}
  <image class="pult-kant" href="rum/pult-kant.webp" x="-10" y="940" width="1620" height="70" preserveAspectRatio="none"/>`, '', [0, 510, W, H - 510], 2 / 3);
  }
  // Lampan över pulten: en skomakarlampa i grön emalj med kåpa i mässing, som hänger ned i vänstra
  // hörnet över notan och kaffet (2026-11-16, användarens önskemål: en lampa som hänger ned, men inte över
  // något som betyder något). Där finns bara taket och dörrens överkant; Stängt-skylten hänger under.
  // Den ligger i pultens plan (−60), så att den står framför rummet när kameran vrids och tonar bort med
  // pulten vid närbilderna. Den ritas en gång: inget i den rör sig. Vi ser den underifrån, så öppningen
  // är en ljus ellips med glödlampan i, och ett mjukt sken ligger runt den och faller ned under kanten.
  // Ljuset den ger på pulten är en ljuskägla bland de andra (KAGLOR), dess spegelbild ligger i pultens
  // lack (spegelBild) och på natten går mörkret runt den (rum-folk.css). Mått i planets enheter
  // (LAMPA: mitten, öppningens mitt och radier); i scenen står den 1,05 gånger från mitten.
  const LAMPA = { x: 150, y: 112, rx: 80, ry: 15 };
  function lampa() {
    const { x, y, rx, ry } = LAMPA;
    // halsen, där skärmen möter kåpan i mässing
    const n = y - 62;
    // skärmens profil, från halsen ut till kanten, som svänger ut nertill
    const sida = `M${x - 15} ${n} C${x - 18} ${n + 24} ${x - 54} ${y - 16} ${x - rx} ${y} A${rx} ${ry} 0 0 1 ${x + rx} ${y} C${x + 54} ${y - 16} ${x + 18} ${n + 24} ${x + 15} ${n} Z`;
    return svg(`<defs>
    <radialGradient id="rum-lp-sken" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x} ${y - 10}) scale(128 86)"><stop offset="0" stop-color="#ffe2aa" stop-opacity=".5"/><stop offset=".35" stop-color="#ffd896" stop-opacity=".2"/><stop offset="1" stop-color="#ffd896" stop-opacity="0"/></radialGradient>
    <radialGradient id="rum-lp-ned" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" fx="0" fy="-0.9" gradientTransform="translate(${x} ${y}) scale(132 150)"><stop offset="0" stop-color="#ffe0a8" stop-opacity=".36"/><stop offset=".5" stop-color="#ffe0a8" stop-opacity=".1"/><stop offset="1" stop-color="#ffe0a8" stop-opacity="0"/></radialGradient>
    <linearGradient id="rum-lp-emalj" gradientUnits="userSpaceOnUse" x1="${x - rx}" y1="0" x2="${x + rx}" y2="0"><stop offset="0" stop-color="#0d2219"/><stop offset=".3" stop-color="#1a3e2d"/><stop offset=".6" stop-color="#2a5a42"/><stop offset=".8" stop-color="#3c7658"/><stop offset=".93" stop-color="#21493a"/><stop offset="1" stop-color="#112a1f"/></linearGradient>
    <linearGradient id="rum-lp-topp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
    <radialGradient id="rum-lp-inne" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x} ${y - 5}) scale(${rx} ${ry + 5})"><stop offset="0" stop-color="#fffef8"/><stop offset=".24" stop-color="#fff5d8"/><stop offset=".52" stop-color="#ffe6b0"/><stop offset=".8" stop-color="#e2bb7c"/><stop offset="1" stop-color="#9c7643"/></radialGradient>
    <radialGradient id="rum-lp-glod" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffef6" stop-opacity=".95"/><stop offset=".3" stop-color="#fff6dc" stop-opacity=".55"/><stop offset="1" stop-color="#ffe8b8" stop-opacity="0"/></radialGradient>
    <linearGradient id="rum-lp-massing" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a3210"/><stop offset=".35" stop-color="#b48a3c"/><stop offset=".55" stop-color="#f0d38c"/><stop offset=".75" stop-color="#9a7128"/><stop offset="1" stop-color="#3a2708"/></linearGradient>
    <clipPath id="rum-lp-under"><rect x="${x - 140}" y="${y}" width="280" height="160"/></clipPath>
  </defs>
  <ellipse cx="${x}" cy="${y - 10}" rx="128" ry="86" fill="url(#rum-lp-sken)"/>
  <ellipse cx="${x}" cy="${y}" rx="132" ry="150" fill="url(#rum-lp-ned)" clip-path="url(#rum-lp-under)"/>
  <path d="M${x} -40 V${n - 22}" stroke="#1a120b" stroke-width="3.2"/><path d="M${x - 0.7} -40 V${n - 22}" stroke="#7a6650" stroke-opacity=".45" stroke-width=".9" stroke-dasharray="2.2 1.6"/>
  <rect x="${x - 5}" y="${n - 26}" width="10" height="14" rx="2" fill="url(#rum-lp-massing)"/>
  <path d="M${x - 15} ${n + 2} L${x - 12} ${n - 10} Q${x} ${n - 18} ${x + 12} ${n - 10} L${x + 15} ${n + 2} Z" fill="url(#rum-lp-massing)"/>
  <path d="${sida}" fill="url(#rum-lp-emalj)"/>
  <path d="${sida}" fill="url(#rum-lp-topp)"/>
  <path d="M${x + 17} ${n + 6} C${x + 24} ${n + 28} ${x + 48} ${y - 20} ${x + 66} ${y - 8}" fill="none" stroke="#e6f2e8" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>
  <path d="M${x - 15} ${n} H${x + 15}" stroke="#2a1c08" stroke-opacity=".6" stroke-width="1.4"/>
  <ellipse cx="${x}" cy="${y}" rx="${rx - 1.5}" ry="${ry - 1.5}" fill="url(#rum-lp-inne)"/>
  <ellipse cx="${x}" cy="${y + 1}" rx="15" ry="9" fill="#fffef8"/>
  <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#efe6cc" stroke-width="2.2"/>
  <path d="M${x - rx} ${y} A${rx} ${ry} 0 0 0 ${x + rx} ${y}" fill="none" stroke="#5d4a2a" stroke-opacity=".35" stroke-width="1.2"/>
  <ellipse cx="${x}" cy="${y + 2}" rx="58" ry="22" fill="url(#rum-lp-glod)"/>`, 'rum-lampa', [x - 140, -40, 280, 300], 2 / 3) +
      // (sladden upp till taket syns bara i telefonen på höjden, där taket syns: .rum-tak i rum.css)
      svg(`<path d="M${x} -520 V-38" stroke="#1a120b" stroke-width="3.2"/>`, 'rum-lampsladd', [x - 3, -520, 6, 484]);
  }

  // Bordslampan bredvid Helgarderat: en bankirlampa med skärm i grönt glas och fot i mässing längst till höger
  // på pulten, som sticker in i bilden från kanten (2026-11-17, användarens önskemål: "Det är helt mörkt på den
  // här sidan … Kanske en bordslampa där till höger om densamma som sticker ut?"). Tidningen låg utanför
  // ljuskäglorna, i rummets hela dunkel; nu läses den i lampans ljus. Det enda som får plats är en smal remsa:
  // tidningen till vänster, kanten till höger och videon på disken ovanför (den slutar vid y 585 här, och med
  // kameran vriden så långt det går, musen uppe till höger, når den lite längre ned), så skärmen hänger strax ovanför
  // tidningens överkant och en dryg tredjedel av lampan är utanför bilden.
  // Den ligger i pultens plan som lampan över pulten (samma tonande och oskärpa vid närbilderna), ritas en gång
  // och har sitt ljus bland käglorna (KAGLOR), i lacken (spegelBild) och på natten (rum-folk.css).
  // Mått i scenens enheter (BORD: skärmens mitt i x, ovankant och nedre kant, foten), omräknade till planet.
  // (x 1588 till 2026-11-19, då tidningen blev större och lampan flyttades lite åt höger för att ge den plats)
  const BORD = { x: 1598, topp: 601, kant: 655, fot: 770 };
  function bordslampa() {
    const { x, topp, kant, fot } = BORD;
    const a = 90;
    // skärmen: en halv cylinder sedd snett ovanifrån, med ändarna rundade och framkanten som buktar mot oss
    const skarm = `M${x - a} ${kant - 6} C${x - a - 4} ${topp + 24} ${x - a + 12} ${topp + 3} ${x - a + 36} ${topp + 1} L${x + a - 36} ${topp + 1} C${x + a - 12} ${topp + 3} ${x + a + 4} ${topp + 24} ${x + a} ${kant - 6} Q${x} ${kant + 6} ${x - a} ${kant - 6} Z`;
    // (axeln där ovansidan böjer över i framsidan, som fångar takets ljus)
    const axel = `M${x - a + 14} ${topp + 17} C${x - 30} ${topp + 13} ${x + 30} ${topp + 13} ${x + a - 14} ${topp + 17}`;
    const rand = `M${x - a} ${kant - 6} Q${x} ${kant + 5} ${x + a} ${kant - 6}`;
    const k = (1 / 1.05).toFixed(5);
    return svg(`<defs>
    <radialGradient id="rum-bl-pol" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x - 60} ${fot - 22}) scale(215 96)"><stop offset="0" stop-color="#ffe4ac" stop-opacity=".26"/><stop offset=".5" stop-color="#ffdca0" stop-opacity=".12"/><stop offset="1" stop-color="#ffdca0" stop-opacity="0"/></radialGradient>
    <radialGradient id="rum-bl-sken" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x} ${kant - 4}) scale(130 46)"><stop offset="0" stop-color="#ffeec8" stop-opacity=".22"/><stop offset=".45" stop-color="#ffe2b0" stop-opacity=".07"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
    <radialGradient id="rum-bl-lyser" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x - 6} ${kant - 4}) scale(${a - 6} 30)"><stop offset="0" stop-color="#7cf0b2" stop-opacity=".42"/><stop offset=".55" stop-color="#3fbf7f" stop-opacity=".14"/><stop offset="1" stop-color="#3fbf7f" stop-opacity="0"/></radialGradient>
    <radialGradient id="rum-bl-ned" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" fx="0" fy="-0.8" gradientTransform="translate(${x - 8} ${kant}) scale(${a + 34} 66)"><stop offset="0" stop-color="#fff2d2" stop-opacity=".55"/><stop offset=".4" stop-color="#ffe4b0" stop-opacity=".18"/><stop offset="1" stop-color="#ffe4b0" stop-opacity="0"/></radialGradient>
    <linearGradient id="rum-bl-glas" gradientUnits="userSpaceOnUse" x1="0" y1="${topp}" x2="0" y2="${kant + 5}"><stop offset="0" stop-color="#4a9c70"/><stop offset=".2" stop-color="#247a50"/><stop offset=".34" stop-color="#14573a"/><stop offset=".62" stop-color="#0d442a"/><stop offset=".88" stop-color="#17603f"/><stop offset="1" stop-color="#2f8558"/></linearGradient>
    <linearGradient id="rum-bl-sida" gradientUnits="userSpaceOnUse" x1="${x - a}" y1="0" x2="${x + a}" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".22" stop-color="#000" stop-opacity=".05"/><stop offset=".5" stop-color="#9dffcf" stop-opacity=".1"/><stop offset=".78" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
    <linearGradient id="rum-bl-massing" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a3210"/><stop offset=".35" stop-color="#b48a3c"/><stop offset=".55" stop-color="#f0d38c"/><stop offset=".75" stop-color="#9a7128"/><stop offset="1" stop-color="#3a2708"/></linearGradient>
    <linearGradient id="rum-bl-fot" gradientUnits="userSpaceOnUse" x1="${x - 54}" y1="0" x2="${x + 54}" y2="0"><stop offset="0" stop-color="#3a2708"/><stop offset=".3" stop-color="#9a7128"/><stop offset=".5" stop-color="#e6c47a"/><stop offset=".7" stop-color="#8d6624"/><stop offset="1" stop-color="#2e1f06"/></linearGradient>
    <radialGradient id="rum-bl-topp" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x - 14} ${fot - 3}) scale(54 15)"><stop offset="0" stop-color="#f6dc9a"/><stop offset=".5" stop-color="#c49a48"/><stop offset="1" stop-color="#7a5418"/></radialGradient>
    <radialGradient id="rum-bl-skugga" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x + 6} ${fot + 9}) scale(70 15)"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>
  <g transform="translate(800 500) scale(${k}) translate(-800 -500)">
  <ellipse cx="${x - 60}" cy="${fot - 22}" rx="215" ry="96" fill="url(#rum-bl-pol)"/>
  <ellipse cx="${x + 6}" cy="${fot + 9}" rx="70" ry="15" fill="url(#rum-bl-skugga)"/>
  <path d="M${x - 54} ${fot} V${fot + 8} A54 15 0 0 0 ${x + 54} ${fot + 8} V${fot} Z" fill="url(#rum-bl-fot)"/>
  <ellipse cx="${x}" cy="${fot}" rx="54" ry="15" fill="url(#rum-bl-topp)"/>
  <ellipse cx="${x}" cy="${fot}" rx="54" ry="15" fill="none" stroke="#fbe7b0" stroke-opacity=".45" stroke-width="1.2"/>
  <path d="M${x - 22} ${fot - 5} V${fot - 1} A22 6 0 0 0 ${x + 22} ${fot - 1} V${fot - 5} Z" fill="url(#rum-bl-fot)"/>
  <ellipse cx="${x}" cy="${fot - 5}" rx="22" ry="6" fill="url(#rum-bl-topp)"/>
  <rect x="${x - 4.2}" y="${kant}" width="8.4" height="${fot - kant - 6}" fill="url(#rum-bl-massing)"/>
  <ellipse cx="${x}" cy="${r1((kant + fot) / 2 + 6)}" rx="8" ry="5" fill="url(#rum-bl-massing)"/>
  <path d="M${x - 40} ${kant + 2} V${kant + 36}" stroke="#c9a253" stroke-width="1.5" stroke-dasharray="1.6 1.3"/>
  <ellipse cx="${x - 40}" cy="${kant + 39}" rx="2.4" ry="3.6" fill="url(#rum-bl-massing)"/>
  <ellipse cx="${x}" cy="${kant - 4}" rx="130" ry="46" fill="url(#rum-bl-sken)"/>
  <ellipse cx="${x - 8}" cy="${kant}" rx="${a + 34}" ry="66" fill="url(#rum-bl-ned)"/>
  <path d="${skarm}" fill="url(#rum-bl-glas)"/>
  <path d="${skarm}" fill="url(#rum-bl-lyser)"/>
  <path d="${skarm}" fill="url(#rum-bl-sida)"/>
  <path d="M${x - a + 30} ${topp + 6} C${x - 20} ${topp + 3} ${x + 20} ${topp + 3} ${x + a - 30} ${topp + 6}" fill="none" stroke="#eafff2" stroke-opacity=".34" stroke-width="3" stroke-linecap="round"/>
  <path d="${axel}" fill="none" stroke="#06261a" stroke-opacity=".35" stroke-width="1.6"/>
  <path d="M${x - a + 14} ${topp + 16} C${x - a + 8} ${topp + 24} ${x - a + 8} ${kant - 18} ${x - a + 12} ${kant - 9}" fill="none" stroke="#c9ffe0" stroke-opacity=".18" stroke-width="2" stroke-linecap="round"/>
  <path d="${rand}" fill="none" stroke="#fff6dc" stroke-opacity=".3" stroke-width="6" stroke-linecap="round"/>
  <path d="${rand}" fill="none" stroke="#f8f1da" stroke-width="2.6"/>
  <rect x="${x - 9}" y="${kant - 1}" width="18" height="6" rx="1.5" fill="url(#rum-bl-massing)"/>
  </g>`, 'rum-bordslampa', [1286, 557, 391, 267], 2 / 3);
  }

  // Ringarna efter glas på pulten: samma som i Hasse Backes bild (rum-pult.js), genom rummets kamera.
  function ringar(el) {
    import('./rum-pult.js').then(({ ringar: lista, iRum, L }) => {
      const d = (x, z, r) => {
        let s = '';
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * 2 * Math.PI;
          const [px, py] = iRum(x + r * Math.cos(a), L.Y, z + r * Math.sin(a));
          s += `${i ? 'L' : 'M'}${r1(px)} ${r1(py)}`;
        }
        return `${s}Z`;
      };
      let ut = '';
      for (const [x, z, r, a] of lista()) {
        const [cx, cy] = iRum(x, L.Y, z);
        if (cx < -60 || cx > 1660 || cy < 640 || cy > 1000) continue;
        ut += `<path d="${d(x, z, r)}" fill="none" stroke="#160a03" stroke-opacity="${a.toFixed(2)}" stroke-width="2.6"/>` +
          `<path d="${d(x, z, r - 5.5)}" fill="none" stroke="#160a03" stroke-opacity="${(a / 2).toFixed(2)}"/>`;
      }
      for (const g of el.querySelectorAll('.rum-ringar')) g.innerHTML = ut;
    }).catch(() => { /* utan moduler: pulten utan ringar */ });
  }

  // Fönsterbänken: skivan ovanifrån (en trapets, bredare framtill) och kanten framför. Prickarna i stenen
  // klipps efter skivan: bruset fyller annars filtrets hela rektangel, och trianglarna utanför de sneda
  // ändarna låg som en halvgenomskinlig ruta på väggen (syns nära radion, under bladet vid den).
  // Bänken ligger i bakväggens plan (-600, 1,035 gånger), så att den, radion och tomflaskorna (OGA_Z i
  // rum-3d.js) följer väggen och fönstret när rummet vrids; i gängets plan (-330) gled de upp till 15 px mot
  // fönstret. Den är ritad i scenens mått och görs lika mycket mindre som planet förstorar, så att den står
  // där den stod, och ligger över det andra i planet (.rum-bank i rum.css), som när den låg framför det.
  function bank() {
    const S = 568;
    const yta = `262,${S - 14} 958,${S - 14} 984,${S + 10} 236,${S + 10}`;
    return svg(`<clipPath id="rum-sill-yta"><polygon points="${yta}"/></clipPath>
  <g transform="translate(800 500) scale(${(1 / 1.035).toFixed(5)}) translate(-800 -500)">
  <polygon points="${yta}" fill="url(#rum-sill)"/>
  <polygon points="${yta}" filter="url(#rum-prick)" opacity=".6" clip-path="url(#rum-sill-yta)"/>
  <rect x="236" y="${S + 10}" width="748" height="12" fill="#4a453c"/>
  <g stroke="#cfc6b0" stroke-opacity=".45" stroke-width="1.6"><line x1="300" y1="${S + 10}" x2="342" y2="${S + 10}"/><line x1="610" y1="${S + 10}" x2="628" y2="${S + 10}"/><line x1="880" y1="${S + 10}" x2="930" y2="${S + 10}"/></g>
  <rect x="236" y="${S + 22}" width="748" height="6" fill="#000" opacity=".3" filter="url(#rum-b4)"/></g>`, 'rum-bank', [220, 540, 780, 75]);
  }

  // Skenet från neonen över fönsterbänken och gängets duk (rum-3d.js), i planet -330.
  function sill() {
    const S = 568;
    return (
      // det svaga skenet från neonen för sig, med en fjärdedel av bildpunkterna i telefonen
      // (inte i telefonen och inte från steg 1, .rum-svag i rum.css)
      (LATT ? '' : svg(`<ellipse cx="560" cy="${S - 150}" rx="360" ry="150" fill="#ff3a2a" opacity=".05" filter="url(#rum-b40)" class="rum-svag"/>`, 'rum-sken', [40, 120, 1040, 600], 0.25)) +
      '<canvas id="rum-3d" class="rum-3d" width="1440" height="560"></canvas>'
    );
  }

  // Tv:n i hörnet (rum-tv.js). Är den redan byggd utan rummet (tvUtan) flyttas den in här (build).
  const tv = () => (R.tvLada ? '<i id="rum-tvplats"></i>' : window.RumTv ? RumTv.html() : '');
  // Videon på disken, och väggen, disken och pulten till höger om bilden (rum-video.js,
  // som ritar disken där med disk).
  const vid = (part) => (window.RumVideo ? RumVideo.html(part, { disk, vagg: hogerVagg }) : '');

  // Pingklockan på pulten bredvid kupongen: till uppgörelsen ringer
  // man in gänget. Kupan i mässing speglar lysröret och lite av neonskylten.
  const bell = () => `<svg width="104" height="88" viewBox="0 0 104 88" aria-hidden="true"><defs>
    <radialGradient id="rum-kl-kupa" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#fff7dc"/><stop offset=".16" stop-color="#f3d488"/><stop offset=".45" stop-color="#c8963a"/><stop offset=".78" stop-color="#7a5216"/><stop offset="1" stop-color="#3c2706"/></radialGradient>
    <linearGradient id="rum-kl-fot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#140d0a"/><stop offset=".3" stop-color="#5a3e2f"/><stop offset=".55" stop-color="#2c1e17"/><stop offset="1" stop-color="#0e0907"/></linearGradient>
    <linearGradient id="rum-kl-krom" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d5a55"/><stop offset=".3" stop-color="#f4f1ea"/><stop offset=".55" stop-color="#9a958b"/><stop offset="1" stop-color="#3b3935"/></linearGradient>
    <filter id="rum-kl-b3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>
  <ellipse cx="54" cy="76" rx="48" ry="9" fill="#000" opacity=".6" filter="url(#rum-kl-b3)"/>
  <path d="M8 64 L8 72 A44 10 0 0 0 96 72 L96 64 Z" fill="url(#rum-kl-fot)"/>
  <ellipse cx="52" cy="64" rx="44" ry="10" fill="#4a3226" stroke="#7d5a44" stroke-width=".8"/>
  <g class="kupa"><path d="M15 63 C15 35 30 23 52 23 C74 23 89 35 89 63 A37 7.5 0 0 1 15 63 Z" fill="url(#rum-kl-kupa)"/>
    <path d="M15 63 A37 7.5 0 0 0 89 63" fill="none" stroke="#2c1c05" stroke-width="1.2" opacity=".6"/>
    <g fill="none" stroke-linecap="round"><path d="M24 54 C22 40 30 31 42 27" stroke="#fffbe8" stroke-width="3.2" opacity=".75"/>
    <path d="M30 58 C30 50 32 45 35 41" stroke="#fffbe8" stroke-width="1.6" opacity=".4"/>
    <path d="M68 30 C76 35 81 43 82 52" stroke="#ff5a3c" stroke-width="2.2" opacity=".4"/></g></g>
  <g class="kn"><rect x="49.5" y="12" width="5" height="12" fill="url(#rum-kl-krom)"/>
    <ellipse cx="52" cy="13" rx="10" ry="4" fill="#2a2724"/><ellipse cx="52" cy="11.5" rx="10" ry="4" fill="url(#rum-kl-krom)"/>
    <ellipse cx="49" cy="10.6" rx="4" ry="1.2" fill="#fff" opacity=".7"/></g>
  <g class="pl" fill="none" stroke="#f0d699" stroke-width="1.6" stroke-linecap="round"><path d="M28 10 q-6 -4 -8 -10"/><path d="M76 10 q6 -4 8 -10"/><path d="M18 20 q-8 -2 -12 -6"/><path d="M86 20 q8 -2 12 -6"/></g></svg>`;

  // Pingklockan plingar när gängets kupong tas i handen.
  function pling() {
    const b = document.querySelector('#rum-tag.rum-klocka');
    if (!b || calm()) return;
    b.classList.remove('pling');
    void b.offsetWidth;
    b.classList.add('pling');
  }

  function paper() {
    return '<span id="rum-hogen"></span>' +
      `<a id="rum-kupong" class="rum-flat rum-kup rum-sak" ${KNAPP} data-nav="kupong" aria-label="Kupong"></a>` +
      `<a class="rum-tag rum-klocka" ${KNAPP} data-nav="kupong" id="rum-tag" aria-label="Till uppgörelsen" hidden>${bell()}</a>`;
  }

  // Hasse Backe sitter i baren utanför bilden till vänster: längst ut på
  // pulten står hans kaffe på ett fat, på notan som han har skrivit på Notts
  // County (som han lämnade efter sju veckor 2009, när lönen inte kom). Ett
  // klick, eller H, och man vänder sig dit (tillHasse, rum-hasse.js).
  function hasseHtml() {
    const kopp = `<svg class="kopp" width="150" height="124" viewBox="0 0 150 124" aria-hidden="true"><defs>
    <radialGradient id="rum-hk-skugga" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="rum-hk-fat" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#fbf8f1"/><stop offset=".55" stop-color="#e6dfd1"/><stop offset="1" stop-color="#b4ab9a"/></radialGradient>
    <linearGradient id="rum-hk-kopp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a99f8d"/><stop offset=".22" stop-color="#ece7dc"/><stop offset=".4" stop-color="#fffdf8"/><stop offset=".72" stop-color="#ddd6c6"/><stop offset="1" stop-color="#8f8676"/></linearGradient>
    <radialGradient id="rum-hk-kaffe" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#7a4520"/><stop offset=".5" stop-color="#3f200b"/><stop offset="1" stop-color="#1d0d03"/></radialGradient>
    <linearGradient id="rum-hk-sked" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#77756f"/><stop offset=".45" stop-color="#f2f0ea"/><stop offset="1" stop-color="#8a8780"/></linearGradient></defs>
  <ellipse cx="79" cy="100" rx="72" ry="25" fill="url(#rum-hk-skugga)"/>
  <path d="M11 94 A64 21 0 0 0 139 94 L139 97.5 A64 21 0 0 1 11 97.5 Z" fill="#a1988a"/>
  <ellipse cx="75" cy="94" rx="64" ry="21" fill="url(#rum-hk-fat)"/>
  <ellipse cx="75" cy="94" rx="60" ry="19" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>
  <ellipse cx="75" cy="93" rx="38" ry="12" fill="#000" fill-opacity=".05" stroke="#c4bba8" stroke-width="1.2"/>
  <ellipse cx="81" cy="92" rx="29" ry="8.5" fill="#000" opacity=".2"/>
  <g class="sked"><path d="M106 98.5 L134 88" stroke="url(#rum-hk-sked)" stroke-width="2.8" stroke-linecap="round"/>
    <ellipse cx="101" cy="100.5" rx="6.5" ry="3.2" transform="rotate(-20 101 100.5)" fill="url(#rum-hk-sked)"/>
    <path d="M108 97.4 L131 88.8" stroke="#fff" stroke-opacity=".7" stroke-width=".8" stroke-linecap="round"/></g>
  <g class="kopp-in">
    <path d="M44 59 C30 55 24 64 27.5 71 C31 78 40 79.5 47 77" fill="none" stroke="#857c6c" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M44 58.4 C30.6 54.8 25 63.6 28.4 70.4 C31.6 77 40 78.4 46.6 76.2" fill="none" stroke="#f3efe6" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M42 52 C42 76 54 90 75 90.5 C96 90 108 76 108 52 Z" fill="url(#rum-hk-kopp)"/>
    <path d="M42.6 60 A32.4 10.3 0 0 0 107.4 60" fill="none" stroke="#2f58a8" stroke-width="2.2"/>
    <path d="M43.4 64 A31.6 10 0 0 0 106.6 64" fill="none" stroke="#2f58a8" stroke-width=".9"/>
    <path d="M50 66 C50.6 75 55 82 62 86" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
    <path d="M45 64 C46 73 50 80 55 84" fill="none" stroke="#ff5a3c" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="75" cy="52" rx="33" ry="10.5" fill="#f8f5ee" stroke="#cfc8b8" stroke-width="1"/>
    <ellipse cx="75" cy="53.4" rx="29.5" ry="8.4" fill="url(#rum-hk-kaffe)"/>
    <ellipse cx="66" cy="52" rx="11" ry="2.4" fill="#c58b55" opacity=".35"/>
    <ellipse cx="86" cy="51.6" rx="5" ry="1.3" fill="#fff" opacity=".35"/></g></svg>`;
    return `<a class="rum-sak" id="rum-hasse" ${KNAPP} aria-label="Hasse Backe i baren">` +
      '<span class="nota"><span class="hd"><b>Nota</b><i>Nr 0007</i></span><span class="vem">Hasse B.</span>' +
      '<span class="r"><span>Kaffe</span><span>32:–</span></span><span class="r"><span>Påtår ×4</span><span>–</span></span>' +
      '<span class="r"><span>Kanelbulle</span><span>28:–</span></span><span class="r sa"><span>S:a</span><span>60:–</span></span>' +
      '<span class="skrivs">Skrivs på</span><span class="nc">Notts County</span></span>' +
      `${kopp}<span class="anga" aria-hidden="true"><i></i><i></i></span></a>`;
  }

  // Helgarderat ligger hel till höger om högen med de inlämnade kupongerna: ett klick, eller L, och
  // man tar upp den och läser (tidningen). Framsidan skrivs i fill (tidningPult).
  const tidningHtml = () => `<a class="rum-sak" id="rum-helgarderat" ${KNAPP} aria-label="Helgarderat"></a>`;

  // Ett klick på kaffet eller H: man vänder sig mot honom (rum-hasse.js).
  function tillHasse(a = R.el.querySelector('#rum-hasse')) {
    if (!a) return;
    if (window.RumHasse) RumHasse.oppna();
  }

  // Röken som har lagt sig under taket, och dammet som syns i ljuset.
  function haze() {
    return `<div class="rum-rok"><canvas width="${ROK.b * ROK.k}" height="${ROK.h * ROK.k}"></canvas></div>` +
      '<canvas class="rum-damm" id="rum-damm" width="800" height="500"></canvas>';
  }
  // Röken står still: den målas en gång, i en fjärdedels upplösning, och inget i
  // den rör sig (det som glider ritas om i varje bildruta). Ett tunt dis, tätast
  // under taket, ett tunt skikt där och lite ljus från lysröret (samma dis
  // ligger på väggen bakom Hasse Backe, rok i rum-hasse.js). Lagret ligger i
  // gängets plan (−330), framför fönstret, tv:n och
  // väggen men bakom pulten, i planets mått x −400…2000 och y −60…300
  // (.rum-rok i rum.css), och tonar ut mot kanterna: uppåt vid taket och nedåt
  // en bit ned på väggen, så att det täcker så lite av bilden som möjligt.
  const ROK = { x: -400, y: -60, b: 2400, h: 360, k: 0.25 };
  function rok(c) {
    const g = c && c.getContext('2d');
    if (!g) return;
    const { x: x0, y: y0, b, h, k } = ROK;
    g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    let fro = 7;
    const slump = () => (fro = (fro * 1664525 + 1013904223) >>> 0) / 4294967296;
    // ett mjukt moln: en utsträckt radiell gradient
    const moln = (x, y, rx, ry, a, f = '198, 202, 208', vrid = 0) => {
      g.save();
      g.translate(x, y);
      g.rotate(vrid);
      g.scale(rx, ry);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(${f}, ${a})`);
      gr.addColorStop(0.5, `rgba(${f}, ${a * 0.45})`);
      gr.addColorStop(1, `rgba(${f}, 0)`);
      g.fillStyle = gr;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    };
    // ett skikt: många flata moln längs en svag våg
    const skikt = (y, x1, x2, a, tj) => {
      const fas = slump() * 6;
      for (let x = x1; x < x2; x += 26 + slump() * 30) {
        const yy = y + Math.sin(x / 170 + fas) * 10 + (slump() - 0.5) * 8;
        moln(x, yy, 70 + slump() * 110, tj * (0.6 + slump() * 0.8), a * (0.5 + slump() * 0.7), undefined, (slump() - 0.5) * 0.08);
      }
    };
    // disets gradient (kanterna tonas nedan)
    const dis = g.createLinearGradient(0, 0, 0, 300);
    dis.addColorStop(0, 'rgba(190, 196, 206, 0.11)');
    dis.addColorStop(0.6, 'rgba(190, 196, 206, 0.055)');
    dis.addColorStop(1, 'rgba(190, 196, 206, 0)');
    g.fillStyle = dis;
    g.fillRect(x0, y0, b, h);
    for (const [x, y, rx, ry, a] of [[570, 50, 420, 70, 1], [980, 70, 380, 60, 0.8], [260, 90, 300, 55, 0.7], [1350, 50, 360, 70, 0.8], [760, 120, 340, 40, 0.6], [-60, 60, 300, 70, 0.6], [1650, 90, 260, 60, 0.5]]) {
      moln(x + (slump() - 0.5) * 40, y, rx, ry, 0.14 * a);
    }
    skikt(70, -300, 1900, 0.06, 18);
    // lysröret (x 345–935) lyser upp röken
    moln(640, 70, 400, 70, 0.08, '245, 242, 228');
    moln(640, 110, 330, 110, 0.04, '245, 242, 228');
    // kanterna
    g.globalCompositeOperation = 'destination-in';
    const sida = g.createLinearGradient(x0, 0, x0 + b, 0);
    sida.addColorStop(0, 'rgba(0, 0, 0, 0)');
    sida.addColorStop(0.1, '#000');
    sida.addColorStop(0.9, '#000');
    sida.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = sida;
    g.fillRect(x0, y0, b, h);
    const hojd = g.createLinearGradient(0, y0, 0, y0 + h);
    hojd.addColorStop(0, 'rgba(0, 0, 0, 0)');
    hojd.addColorStop(80 / h, '#000');
    hojd.addColorStop(1 - 50 / h, '#000');
    hojd.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = hojd;
    g.fillRect(x0, y0, b, h);
  }

  // ---------- filtren ----------
  //
  // Bruset (furun, fläckarna, smutsen på glaset, träet i pulten) och
  // oskärpan (skuggorna och skenet) räknas annars om i full upplösning,
  // förstorade som planen de står i, och ligger kvar i minnet – över en
  // gigabyte, så att sidan kraschade i telefonen. De ritas i stället en gång
  // var till en bild på samma ställe (filtrets ruta och samma brus), och står
  // dolda tills bilden är klar. Oskärpan behöver få bildpunkter. Utsikten
  // (rum-ute.js) ritas om hela tiden och har egna filter. SVG:n som ritar en
  // bild hämtas från en blob som släpps efteråt: en data-URL låg kvar i
  // Safaris cache med filtrens mellanbilder, ungefär 350 MB för hela rummet.
  // Bruset räknas ut här i stället (brusTal, brusBild): samma brus som filtret, utan att
  // gå via en bild av SVG:n – Safari höll ändå kvar fyra–fem kopior av varje
  // bild, ungefär 350 MB för furun, väggen och pulten. Det blir också färre
  // bildpunkter där bruset är mjukt (som ådringen på höjden).
  // → när allt är bakat
  // (videolådans furu: filtret räknades om i processorn varje gång hörnet
  // ritades om, också när kameran gick fram i telefonen; i datorn ska den
  // vara skarp nära)
  const BAKA = { 'rum-b1': 2, 'rum-b4': 2, 'rum-b10': 0.6, 'rum-b24': 0.5, 'rum-b40': 0.35, 'rum-grainwood': 2, 'rum-ved': 2, 'rum-flack': 2, 'rum-prick': 2, 'rum-grime': 2, ...(LATT ? { 'vhs-ved': 2, 'vhs-ved-s': 2 } : {}) };

  // ---------- bakverket ----------
  //
  // Bruset, oskärpan och PNG-packningen (2026-11-18, användarens önskemål: "Gör
  // animationen på huvudsidan så att den laddas fortare o bättre. Även på sämre
  // mobiler."). De gick förut på huvudtråden, en bild i taget: 78 bilder med 40
  // miljoner bildpunkter, ungefär 1,6 sekunder i en snabb dator och 5–6 i en svag
  // telefon, och rummet visades då efter sin längsta väntan (4 s) medan resten
  // bakades vidare och gänget fick vänta. Nu bakas de i egna trådar (bakarna
  // nedan), flera på en gång, och huvudtråden gör bara det som kräver sidan:
  // filtrens tal, formerna och bilderna i rummet. Allt som räknas står i den här
  // funktionen, som inte läser något utanför sig själv, så att trådarna kör samma
  // kod (bakverk som text) och ger samma bilder, byte för byte. Utan trådar bakas
  // det på huvudtråden som förut (BAK).
  function bakverk() {
    // feTurbulence som i SVG-specifikationen (samma slumptal, gitter och
    // oktaver som i webbläsaren): fn(kanal, x, y) → 0…1.
    function turbulens(seed, [fx, fy], oktaver, fraktal) {
      const BS = 256;
      const N = BS + BS + 2;
      let s = Math.trunc(seed);
      if (s <= 0) s = -(s % 2147483646) + 1;
      if (s > 2147483646) s = 2147483646;
      const rnd = () => {
        s = 16807 * (s % 127773) - 2836 * Math.floor(s / 127773);
        if (s <= 0) s += 2147483647;
        return s;
      };
      const lat = new Int32Array(N);
      const g = new Float64Array(4 * N * 2);
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < BS; i++) {
          lat[i] = i;
          const o = (k * N + i) * 2;
          do {
            g[o] = ((rnd() % (BS + BS)) - BS) / BS;
            g[o + 1] = ((rnd() % (BS + BS)) - BS) / BS;
          } while (!g[o] && !g[o + 1]);
          const l = Math.hypot(g[o], g[o + 1]);
          g[o] /= l;
          g[o + 1] /= l;
        }
      }
      for (let i = BS - 1; i > 0; i--) {
        const k = lat[i];
        const j = rnd() % BS;
        lat[i] = lat[j];
        lat[j] = k;
      }
      for (let i = 0; i < BS + 2; i++) {
        lat[BS + i] = lat[i];
        for (let k = 0; k < 4; k++) g.copyWithin((k * N + BS + i) * 2, (k * N + i) * 2, (k * N + i) * 2 + 2);
      }
      const kurva = (t) => t * t * (3 - 2 * t);
      function noise(k, vx, vy) {
        const tx = vx + 4096;
        const ty = vy + 4096;
        const bx = Math.trunc(tx);
        const by = Math.trunc(ty);
        const rx = tx - bx;
        const ry = ty - by;
        const i = lat[bx & 255];
        const j = lat[(bx + 1) & 255];
        const b0 = by & 255;
        const b1 = (by + 1) & 255;
        const q = (n, x, y) => { const o = (k * N + n) * 2; return x * g[o] + y * g[o + 1]; };
        const sx = kurva(rx);
        const u0 = q(lat[i + b0], rx, ry);
        const a = u0 + sx * (q(lat[j + b0], rx - 1, ry) - u0);
        const u1 = q(lat[i + b1], rx, ry - 1);
        const b = u1 + sx * (q(lat[j + b1], rx - 1, ry - 1) - u1);
        return a + kurva(ry) * (b - a);
      }
      return (k, x, y) => {
        let sum = 0;
        let vx = x * fx;
        let vy = y * fy;
        for (let o = 0, r = 1; o < oktaver; o++, r *= 2, vx *= 2, vy *= 2) {
          const n = noise(k, vx, vy);
          sum += (fraktal ? n : Math.abs(n)) / r;
        }
        return Math.min(1, Math.max(0, fraktal ? sum * 0.5 + 0.5 : sum));
      };
    }

    // En PNG av bildpunkterna (RGBA, w × h) utan duk. raw är bildens rader som
    // de står i filen: en byte (0, inget filter) före varje rad (filrader), så
    // att bildpunkterna skrivs dit direkt i stället för att kopieras dit (förut
    // två kopior av en bild på upp till 40 MB samtidigt).
    const CRC = new Uint32Array(256).map((_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c;
    });
    const filrader = (w, h) => new Uint8Array((w * 4 + 1) * h);
    async function png(w, h, raw) {
      const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
      const bit = (typ, data) => {
        const b = new Uint8Array(12 + data.length);
        const v = new DataView(b.buffer);
        v.setUint32(0, data.length);
        for (let i = 0; i < 4; i++) b[4 + i] = typ.charCodeAt(i);
        b.set(data, 8);
        let c = ~0;
        for (let i = 4; i < 8 + data.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
        v.setUint32(8 + data.length, ~c >>> 0);
        return b;
      };
      const hd = new Uint8Array(13);
      new DataView(hd.buffer).setUint32(0, w);
      new DataView(hd.buffer).setUint32(4, h);
      hd.set([8, 6], 8);
      return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), bit('IHDR', hd), bit('IDAT', z), bit('IEND', new Uint8Array(0))], { type: 'image/png' });
    }

    // Gaussisk oskärpa längs en led (n punkter per rad, steg st mellan dem):
    // tre lådfilter (d enligt specifikationen) eller, för små σ, en riktig kärna.
    function sudda(a, n, rader, sigma, st) {
      if (!(sigma > 0)) return a;
      const ut = new Float32Array(a.length);
      const rad = st === 1 ? (r) => r * n : (r) => r;
      const steg = st === 1 ? 1 : st;
      const buf = new Float32Array(n);
      const tmp = new Float32Array(n);
      // en låda av storleken d, med centrum förskjutet off (−1, 0 eller +1 halv)
      const lada = (src, dst, dd, off) => {
        const lo = Math.floor((dd - 1) / 2) + (off < 0 ? 1 : 0);
        const v = dd - 1 - lo;
        let sum = 0;
        for (let i = -lo; i <= v; i++) if (i >= 0 && i < n) sum += src[i];
        for (let i = 0; i < n; i++) {
          dst[i] = sum / dd;
          const ut0 = i - lo;
          const in1 = i + v + 1;
          if (ut0 >= 0 && ut0 < n) sum -= src[ut0];
          if (in1 >= 0 && in1 < n) sum += src[in1];
        }
      };
      let kern = null;
      let dd = 0;
      if (sigma < 2) {
        const r = Math.ceil(sigma * 3);
        kern = new Float32Array(r * 2 + 1);
        let t = 0;
        for (let i = -r; i <= r; i++) t += kern[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
        for (let i = 0; i < kern.length; i++) kern[i] /= t;
      } else dd = Math.floor((sigma * 3 * Math.sqrt(2 * Math.PI)) / 4 + 0.5);
      for (let r = 0; r < rader; r++) {
        const b0 = rad(r);
        for (let i = 0; i < n; i++) buf[i] = a[b0 + i * steg];
        if (kern) {
          const R2 = (kern.length - 1) / 2;
          for (let i = 0; i < n; i++) {
            let s = 0;
            for (let j = -R2; j <= R2; j++) if (i + j >= 0 && i + j < n) s += buf[i + j] * kern[j + R2];
            tmp[i] = s;
          }
          buf.set(tmp);
        } else if (dd % 2) {
          lada(buf, tmp, dd, 0); lada(tmp, buf, dd, 0); lada(buf, tmp, dd, 0); buf.set(tmp);
        } else {
          lada(buf, tmp, dd, -1); lada(tmp, buf, dd, 1); lada(buf, tmp, dd + 1, 0); buf.set(tmp);
        }
        for (let i = 0; i < n; i++) ut[b0 + i * steg] = buf[i];
      }
      return ut;
    }

    // Bruset ur talen brusTal räknar ur filtret → en PNG. Som i filtret: bruset
    // som 8 bitar, färgen fast och alfa ur bruset.
    function brusBild({ seed, fq, okt, fraktal, x, y, w, h, cw, ch, rgb: [r, gr, b], v, ka }) {
      const fn = turbulens(seed, fq, okt, fraktal);
      const raw = filrader(cw, ch);
      for (let j = 0, o = 1; j < ch; j++, o++) {
        const yy = y + ((j + 0.5) * h) / ch;
        for (let i = 0; i < cw; i++, o += 4) {
          const xx = x + ((i + 0.5) * w) / cw;
          let a = v[19];
          for (const k of ka) a += v[15 + k] * (Math.round(fn(k, xx, yy) * 255) / 255);
          raw[o] = r;
          raw[o + 1] = gr;
          raw[o + 2] = b;
          raw[o + 3] = Math.round(255 * Math.min(1, Math.max(0, a)));
        }
      }
      return png(cw, ch, raw);
    }

    // Oskärpan: formens alfa (a, cw × ch, ritad av oskarpa) suddas på bredden
    // och höjden (sx, sy i bildpunkter) och får formens färg → en PNG.
    function oskarpaBild({ a, cw, ch, sx, sy, rgb: [r, gr, b] }) {
      a = sudda(a, cw, ch, sx, 1);
      a = sudda(a, ch, cw, sy, cw);
      const raw = filrader(cw, ch);
      for (let j = 0, i = 0, o = 1; j < ch; j++, o++) {
        for (let q = 0; q < cw; q++, i++, o += 4) {
          raw[o] = r;
          raw[o + 1] = gr;
          raw[o + 2] = b;
          raw[o + 3] = Math.round(Math.min(255, a[i]));
        }
      }
      return png(cw, ch, raw);
    }

    return { brusBild, oskarpaBild };
  }
  const BAK = bakverk();

  // Bakarna: 1–3 trådar (workers) som kör bakverket, så många som processorn har
  // kärnor över, högst två i telefonen och i Safari (minnet: varje bild tar upp
  // till 40 MB medan den bakas). De startas när rummet bakas och stängs när allt
  // är bakat. Svarar en bakare inte, eller går det inte att starta dem, bakas
  // bilden på huvudtråden som förut.
  let bagare = null;
  // (huvudtråden bakar en bild i taget, som förut)
  let egen = Promise.resolve();
  const sjalv = (namn, o) => (egen = egen.catch(() => {}).then(() => BAK[namn](o)));
  function startaBagare() {
    try {
      if (!window.Worker || !window.Blob || !window.URL || R.q.has('rum-baka-sjalv')) return false;
      const kod = `'use strict';\nconst B = (${bakverk})();\nonmessage = async (e) => { let blob = null; try { blob = await B[e.data.namn](e.data.o); } catch (err) { blob = null; } postMessage({ id: e.data.id, blob }); };\n`;
      const url = URL.createObjectURL(new Blob([kod], { type: 'text/javascript' }));
      const n = Math.max(1, Math.min(LATT || WEBKIT ? 2 : 3, (navigator.hardwareConcurrency || 2) - 1));
      const P = { url, ko: [], lediga: [], alla: [], ute: new Map(), id: 0 };
      // ett jobb till huvudtråden (bakaren svarade inte, eller med fel)
      const hem = (j) => sjalv(j.namn, j.o).then(j.klar, j.fel);
      const slapp = (w) => {
        P.alla = P.alla.filter((x) => x !== w);
        P.lediga = P.lediga.filter((x) => x !== w);
        w.terminate();
        for (const [id, j] of P.ute) if (j.w === w) { P.ute.delete(id); clearTimeout(j.tid); hem(j); }
        if (!P.alla.length) P.ko.splice(0).forEach(hem);
      };
      P.nasta = () => {
        while (P.ko.length && P.lediga.length) {
          const w = P.lediga.shift();
          const j = P.ko.shift();
          const id = ++P.id;
          j.w = w;
          P.ute.set(id, j);
          // (en stor bild tar någon sekund i en svag telefon; svarar den inte på en halv minut har den hängt sig)
          j.tid = setTimeout(() => slapp(w), 30000);
          w.postMessage({ id, namn: j.namn, o: j.o });
        }
      };
      for (let i = 0; i < n; i++) {
        const w = new Worker(url);
        w.onmessage = (e) => {
          const j = P.ute.get(e.data.id);
          if (!j) return;
          P.ute.delete(e.data.id);
          clearTimeout(j.tid);
          P.lediga.push(w);
          if (e.data.blob) j.klar(e.data.blob);
          else hem(j);
          P.nasta();
        };
        w.onerror = (e) => { e.preventDefault(); slapp(w); };
        P.alla.push(w);
        P.lediga.push(w);
      }
      return P;
    } catch {
      return false;
    }
  }
  // namn i bakverket (brusBild, oskarpaBild) med talen o → löfte om en PNG
  function bakad(namn, o) {
    if (bagare === null) bagare = startaBagare();
    if (!bagare || !bagare.alla.length) return sjalv(namn, o);
    return new Promise((klar, fel) => {
      bagare.ko.push({ namn, o, klar, fel });
      bagare.nasta();
    });
  }
  // när allt är bakat
  function stangBagare() {
    if (!bagare) return;
    for (const w of bagare.alla) w.terminate();
    URL.revokeObjectURL(bagare.url);
    bagare = null;
  }

  // Ett brusfilter (feTurbulence och sedan feColorMatrix med fast färg och
  // alfa ur bruset) i rutan (x, y, w, h) → talen bakverket räknar bilden ur
  // (brusBild), eller null för andra filter. Bildpunkterna räcker för brusets
  // finaste oktav, högst 2 per px.
  function brusTal(f, x, y, w, h) {
    const [t, m, ...rest] = f.children;
    if (rest.length || !t || !m || t.localName !== 'feTurbulence' || m.localName !== 'feColorMatrix' || !window.CompressionStream) return null;
    if ((m.getAttribute('type') || 'matrix') !== 'matrix' || t.getAttribute('stitchTiles') === 'stitch') return null;
    const v = (m.getAttribute('values') || '').trim().split(/[\s,]+/).map(Number);
    if (v.length !== 20 || [0, 1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13].some((i) => v[i])) return null;
    const bf = (t.getAttribute('baseFrequency') || '0').trim().split(/[\s,]+/).map(Number);
    const fq = [bf[0], bf.length > 1 ? bf[1] : bf[0]];
    const okt = parseInt(t.getAttribute('numOctaves') || '1', 10);
    const [sx, sy] = fq.map((q) => Math.min(2, Math.max(0.25, q * 2 ** (okt - 1) * 5)));
    const cw = Math.max(1, Math.round(w * sx));
    const ch = Math.max(1, Math.round(h * sy));
    // färgen räknas i linearRGB om inget annat sägs, och visas i sRGB
    const lin = f.getAttribute('color-interpolation-filters') !== 'sRGB';
    const srgb = (c) => Math.round(255 * Math.min(1, Math.max(0, !lin ? c : c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
    return { seed: Number(t.getAttribute('seed') || 0), fq, okt, fraktal: t.getAttribute('type') === 'fractalNoise', x, y, w, h, cw, ch, rgb: [v[4], v[9], v[14]].map(srgb), v, ka: [0, 1, 2, 3].filter((k) => v[15 + k]) };
  }

  // Oskärpan (ett feGaussianBlur) av en form i en enda färg: formen ritas
  // på en duk och suddas med tre lådfilter som i specifikationen, i rutan
  // (x, y, w, h) med s bildpunkter per px → en PNG (oskarpaBild), eller null.
  async function oskarpa(f, e, x, y, w, h, s) {
    const [g, ...rest] = f.children;
    if (rest.length || !g || g.localName !== 'feGaussianBlur' || (g.getAttribute('in') || 'SourceGraphic') !== 'SourceGraphic' || !window.CompressionStream) return null;
    const cs = getComputedStyle(e);
    const farg = (p) => (p && p !== 'none' && /^rgba?\(/.test(p) ? p : null);
    const fill = farg(cs.fill);
    const stroke = farg(cs.stroke) && parseFloat(cs.strokeWidth) > 0 ? cs.stroke : null;
    if ((cs.fill !== 'none' && !fill) || (cs.stroke !== 'none' && !farg(cs.stroke)) || (fill && stroke) || !(fill || stroke)) return null;
    const num = (a) => parseFloat(e.getAttribute(a)) || 0;
    const p = new Path2D();
    switch (e.localName) {
      case 'ellipse': p.ellipse(num('cx'), num('cy'), num('rx'), num('ry'), 0, 0, 2 * Math.PI); break;
      case 'circle': p.arc(num('cx'), num('cy'), num('r'), 0, 2 * Math.PI); break;
      case 'rect': if (p.roundRect && num('rx')) p.roundRect(num('x'), num('y'), num('width'), num('height'), num('rx')); else p.rect(num('x'), num('y'), num('width'), num('height')); break;
      case 'path': p.addPath(new Path2D(e.getAttribute('d'))); break;
      case 'line': p.moveTo(num('x1'), num('y1')); p.lineTo(num('x2'), num('y2')); break;
      case 'polygon': case 'polyline': {
        const v = (e.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
        for (let i = 0; i + 1 < v.length; i += 2) (i ? p.lineTo : p.moveTo).call(p, v[i], v[i + 1]);
        if (e.localName === 'polygon') p.closePath();
        break;
      }
      default: return null;
    }
    const cw = Math.max(1, Math.round(w * s));
    const ch = Math.max(1, Math.round(h * s));
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const k = c.getContext('2d', { willReadFrequently: true });
    k.setTransform(cw / w, 0, 0, ch / h, (-x * cw) / w, (-y * ch) / h);
    k.fillStyle = k.strokeStyle = '#fff';
    if (fill) {
      k.globalAlpha = parseFloat(cs.fillOpacity);
      k.fill(p, cs.fillRule === 'evenodd' ? 'evenodd' : 'nonzero');
    } else {
      k.globalAlpha = parseFloat(cs.strokeOpacity);
      k.lineWidth = parseFloat(cs.strokeWidth);
      k.lineCap = cs.strokeLinecap;
      k.lineJoin = cs.strokeLinejoin;
      k.stroke(p);
    }
    const d = k.getImageData(0, 0, cw, ch).data;
    c.width = c.height = 0;
    const a = new Float32Array(cw * ch);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    const sd = (g.getAttribute('stdDeviation') || '0').trim().split(/[\s,]+/).map(Number);
    return bakad('oskarpaBild', { a, cw, ch, sx: sd[0] * (cw / w), sy: (sd.length > 1 ? sd[1] : sd[0]) * (ch / h), rgb: (fill || stroke).match(/[\d.]+/g).map(Number) });
  }

  // De bakade bilderna sparas i webbläsaren mellan besöken (Cache Storage), en per filter, ruta
  // och form. Att räkna ut bruset och packa bilderna tog över en sekund på huvudtråden i en
  // telefon vid varje besök, innan rummet syntes, och det blev samma bilder som förra gången.
  // Nyckeln är allt bilden räknas ur, så en fläck som har flyttat sig eller ett ändrat filter
  // bakas om, och det som inte längre används tas bort. Utan lagring (privat läge, äldre
  // webbläsare) bakas allt varje gång som förut.
  const BAKAT = 'rum-bakat-1';
  // (cyrb53: 53 bitar räcker för att skilja ett hundratal bilder åt)
  const kondens = (s) => {
    let a = 0xdeadbeef;
    let b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  };

  function baka() {
    const ns = 'http://www.w3.org/2000/svg';
    const idOf = (e) => (/^url\(#([\w-]+)\)$/.exec(e.getAttribute('filter')) || [])[1];
    const els = [...R.el.querySelectorAll('svg [filter]')].filter((e) => BAKA[idOf(e)]);
    if (!els.length) return Promise.resolve();
    for (const e of els) e.setAttribute('visibility', 'hidden');
    // elementens rutor mäts i en osynlig SVG utanför rummet (det är dolt än)
    const mat = document.createElementNS(ns, 'svg');
    mat.setAttribute('style', 'position: absolute; left: -9999px; top: 0; width: 10px; height: 10px; visibility: hidden');
    document.body.append(mat);
    const xs = new XMLSerializer();
    // bilderna byts in på en gång, så att varje lager ritas om en gång
    const byt = [];
    return (async () => {
      // (svarar lagringen inte inom ett par sekunder bakas bilderna som förut)
      const inom = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms, null))]);
      let lada = null;
      try {
        lada = window.caches && !R.q.has('rum-baka') ? await inom(caches.open(BAKAT), 1500) : null;
      } catch {
        lada = null;
      }
      const defs = kondens(DEFS);
      const sparade = new Set();
      // Först rutan och nyckeln för var och en, och det som redan är bakat hämtas på en gång.
      const jobb = els.map((e) => {
        const id = idOf(e);
        const f = R.el.querySelector(`filter#${id}`);
        const k = e.cloneNode(true);
        for (const a of ['filter', 'transform', 'visibility', 'opacity', 'class', 'clip-path', 'style']) k.removeAttribute(a);
        mat.append(k);
        const b = k.getBBox();
        k.remove();
        if (!f || !b.width || !b.height) return { e };
        // filtrets ruta i andelar av elementets (objectBoundingBox)
        const del = (a, d) => { const v = f.getAttribute(a); return v == null ? d : parseFloat(v) / (v.endsWith('%') ? 100 : 1); };
        const x = b.x + del('x', -0.1) * b.width;
        const y = b.y + del('y', -0.1) * b.height;
        const w = del('width', 1.2) * b.width;
        const h = del('height', 1.2) * b.height;
        const j = { e, id, f, k, x, y, w, h, tal: brusTal(f, x, y, w, h) };
        if (lada) {
          // Bruset räknas bara ur filtret och rutan (brusTal), så nyckeln är bara de: förut var formen
          // och alla gradienter (DEFS) med, och varje ändring av en gradient bakade om allt bruset hos
          // alla, 1,3 av de 1,6 sekunderna. Oskärpan räknas också ur formen och dess färg (oskarpa), och
          // det som bakas som förut (via en bild av SVG:n) ur allt.
          const del2 = j.tal ? [id, BAKA[id], x, y, w, h, xs.serializeToString(f)] : [id, BAKA[id], x, y, w, h, xs.serializeToString(f), xs.serializeToString(k), defs];
          if (!j.tal && (!f.firstElementChild || f.firstElementChild.localName !== 'feTurbulence')) {
            const cs = getComputedStyle(e);
            del2.push(cs.fill, cs.stroke, cs.strokeWidth, cs.fillOpacity, cs.strokeOpacity, cs.strokeLinecap, cs.strokeLinejoin, cs.fillRule);
          }
          j.adr = new URL(`rum-bakat/${kondens(del2.join('|'))}.png`, location.href).href;
          sparade.add(j.adr);
          j.sparad = inom(lada.match(j.adr).then((r) => (r ? r.blob() : null)).catch(() => null), 2500);
        }
        return j;
      });
      mat.remove();
      // Allt som inte ligger sparat börjar bakas på en gång, i bakarnas trådar (bakad); bilderna
      // tas sedan i tur och ordning.
      for (const j of jobb) {
        if (!j.f) continue;
        j.bild = (async () => {
          const sparad = j.sparad ? await j.sparad : null;
          if (sparad && sparad.size) return { blob: sparad, ny: false };
          return { blob: j.tal ? await bakad('brusBild', j.tal) : await oskarpa(j.f, j.e, j.x, j.y, j.w, j.h, BAKA[j.id]), ny: true };
        })();
        j.bild.catch(() => {});
      }
      for (const { e, id, f, k, x, y, w, h, adr, bild } of jobb) {
        let src = '';
        const img = new Image();
        try {
          if (!f) throw new Error('ingen ruta');
          const klar = await bild;
          let blob = klar.blob;
          const ny = klar.ny;
          if (!blob) {
            const cw = Math.max(1, Math.round(w * BAKA[id]));
            const ch = Math.max(1, Math.round(h * BAKA[id]));
            k.setAttribute('filter', `url(#${id})`);
            src = URL.createObjectURL(new Blob([`<svg xmlns="${ns}" width="${cw}" height="${ch}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none">${DEFS}${xs.serializeToString(k)}</svg>`], { type: 'image/svg+xml' }));
            img.src = src;
            await img.decode();
            const c = document.createElement('canvas');
            c.width = cw;
            c.height = ch;
            c.getContext('2d').drawImage(img, 0, 0, cw, ch);
            img.src = '';
            URL.revokeObjectURL(src);
            src = '';
            blob = await new Promise((r) => c.toBlob(r, 'image/png'));
            c.width = c.height = 0;
          }
          if (!blob) throw new Error('ingen bild');
          if (ny && lada) lada.put(adr, new Response(blob, { headers: { 'content-type': 'image/png' } })).catch(() => {});
          const im = document.createElementNS(ns, 'image');
          for (const [a, v] of [['href', URL.createObjectURL(blob)], ['x', x], ['y', y], ['width', w], ['height', h], ['preserveAspectRatio', 'none']]) im.setAttribute(a, v);
          for (const a of ['opacity', 'class', 'transform', 'clip-path', 'style']) if (e.hasAttribute(a)) im.setAttribute(a, e.getAttribute(a));
          byt.push([e, im]);
        } catch {
          // går det inte står filtret kvar som förut
          e.removeAttribute('visibility');
          if (src) {
            img.src = '';
            URL.revokeObjectURL(src);
          }
        }
      }
      stangBagare();
      for (const [e, im] of byt) e.replaceWith(im);
      // (det som låg sparat men inte användes nu)
      if (lada) lada.keys().then((ks) => Promise.all(ks.filter((q) => !sparade.has(q.url)).map((q) => lada.delete(q)))).catch(() => {});
    })();
  }

  // Det mjuka ljuset i Chrome. Där ritas ett lager lika skarpt som det syns (CSS
  // zoom hjälper inte, som i Safari) och om igen när kameran går nära: vinjetten
  // och ljuset tog 18 MB var i en Pixel 10, skenet från neonen och fönsterbänken
  // 25 MB och tv:ns sken 7 MB hemma och 24 MB nära, av ungefär 200 MB. Så få
  // bildpunkter räcker till något så mjukt, så de ritas en gång till dukar, som
  // inte kostar något av ritminnet och inte ritas om.
  async function ljusDukar() {
    if (!R.el.classList.contains('chromium')) return;
    const duk = (w, h) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w);
      c.height = Math.ceil(h);
      return c;
    };
    // en enda bakad bild i en SVG (baka); opaciteten på duken, så att den kan
    // följa neonen (.av) utan att något ritas om
    for (const s of R.el.querySelectorAll('svg.rum-sken')) {
      const im = s.firstElementChild;
      if (!im || im.tagName !== 'image' || s.childElementCount !== 1) continue;
      const href = im.getAttribute('href');
      const b = new Image();
      b.src = href;
      await b.decode();
      const vb = s.viewBox.baseVal;
      const k = b.naturalWidth / im.width.baseVal.value;
      const c = duk(vb.width * k, vb.height * k);
      c.getContext('2d').drawImage(b, (im.x.baseVal.value - vb.x) * k, (im.y.baseVal.value - vb.y) * k, b.naturalWidth, b.naturalHeight);
      c.className = `rum-layer ${im.getAttribute('class') || ''}`;
      c.setAttribute('style', s.getAttribute('style'));
      if (!im.getAttribute('class')) c.style.opacity = im.getAttribute('opacity');
      s.replaceWith(c);
      URL.revokeObjectURL(href);
    }
    // gradienter i CSS: en bild av samma bakgrund, i en fjärdedels storlek
    for (const el of R.el.querySelectorAll('.rum-warm, .rum-vign, .tv-sken')) {
      const cs = getComputedStyle(el);
      const w = parseFloat(cs.width);
      const h = parseFloat(cs.height);
      const c = duk(Math.min(w, 400), Math.min(h, 250));
      const b = new Image();
      b.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;height:${h}px;background-image:${cs.backgroundImage}"></div></foreignObject></svg>`)}`;
      await b.decode();
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
      el.style.background = 'none';
      el.append(c);
    }
    dagDuk();
  }

  // Dagsljuset genom fönstret på en duk, som ljuset ovan. Färgen följer himlen
  // (paintUte), så duken ritas om när den ändras; samma gradient som i rum-ute.css.
  function dagDuk() {
    const d = document.getElementById('rum-dagsljus');
    if (!d || !R.el.classList.contains('chromium')) return;
    const farg = getComputedStyle(d).getPropertyValue('--dag-farg').trim() || '#c4daec';
    const sol = R.solNu || { s: 0 };
    const nyckel = `${farg}|${sol.s}|${sol.vpx}`;
    if (R.dagFarg === nyckel) return;
    R.dagFarg = nyckel;
    let c = d.firstElementChild;
    if (!c) {
      c = document.createElement('canvas');
      c.width = 400;
      c.height = 250;
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
      d.style.background = 'none';
      d.append(c);
    }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const [sx, sy] = [c.width / W, c.height / H];
    g.setTransform(760 * sx, 0, 0, 520 * sy, 610 * sx, 360 * sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, farg);
    gr.addColorStop(0.72, 'rgba(196, 218, 236, 0)');
    g.fillStyle = gr;
    g.fillRect(-4, -4, 8, 8);
    // solens strimmor genom röken, från fönstret mot pulten
    if (sol.s > 0.02) {
      g.setTransform(sx, 0, 0, sy, 0, 0);
      if ('filter' in g) g.filter = 'blur(4px)';
      const X = (a, y) => sol.vpx + (a - sol.vpx) * (y - 380) / 272;
      g.fillStyle = `rgba(255, 214, 150, ${r1(0.5 * sol.s)})`;
      for (const [a, b] of [[250, 430], [500, 590], [650, 900]]) {
        g.beginPath();
        g.moveTo(a, 130);
        g.lineTo(b, 130);
        g.lineTo(X(b, 780), 780);
        g.lineTo(X(a, 780), 780);
        g.closePath();
        g.fill();
      }
      if ('filter' in g) g.filter = 'none';
    }
  }

  // ---------- ljuset efter klockan ----------
  //
  // Rummet var lika upplyst överallt. Nu faller eftermiddagssolen in genom skyltfönstret över pulten, och
  // på kvällen lever rummet av sina egna lampor: neonen färgar fönstret rött och tv:n väggen blå. Allt är
  // färdiga bilder i lager som redan finns (pultens SVG, .rum-warm, .rum-vign och tv:ns sken), så att
  // inget nytt ritas i varje bildruta: de byts när ljuset har ändrats märkbart, högst var 15:e minut
  // (paintUte). Fönstret vetter åt väster, så solen kommer in från lunch till solnedgången, och när den
  // står högt når den inte fram till pulten.
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // (jamn: nästan lika starkt över halva ytan och sedan en mjuk kant, som en lampas ljus över ett bord;
  // annars tonar det ut från mitten)
  const rad = (g, x, y, rx, ry, rgb, a, jamn) => {
    if (a < 0.005) return;
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb}, ${a})`);
    if (jamn) gr.addColorStop(0.45, `rgba(${rgb}, ${Math.round(92 * a) / 100})`);
    gr.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  // Ritar ovanpå lagrets grund (bakad i ljusDukar; i Safari finns bara CSS-bakgrunden under).
  function ljusPa(el, y0, hojd, x0, bredd, rita) {
    if (!el) return;
    let c = el.querySelector('canvas');
    if (!c) {
      c = document.createElement('canvas');
      c.width = 400;
      c.height = 250;
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
      el.append(c);
    }
    const g = c.getContext('2d');
    if (!c.grund) {
      c.grund = document.createElement('canvas');
      c.grund.width = c.width;
      c.grund.height = c.height;
      c.grund.getContext('2d').drawImage(c, 0, 0);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(c.grund, 0, 0);
    g.setTransform(c.width / bredd, 0, 0, c.height / hojd, -x0 * c.width / bredd, -y0 * c.height / hojd);
    rita(g);
  }
  // Ljuset kommer någonstans ifrån: takfläktens kupor lyser på gängets bord och på pulten med kupongen
  // ([cx, cy, rx, ry, styrka] i scenens mått), tavellamporna på löpsedlarna, ramen och Tipsligan och
  // en spot på uret, och runt dem sjunker rummet in i dunkel, mest ute i kanterna, så att blicken går dit ljuset
  // är (förut var rummet lika upplyst överallt). Dunklet är en del av .rum-vign och värmen i käglorna av
  // .rum-warm (ljusKlockan): inga nya lager, och inget ritas i bildrutorna.
  // Lampan över pulten (lampa, i pultens plan, som står 1,05 gånger från mitten): där den hänger i scenen,
  // och dess kägla över notan och kaffet.
  const LAMPA_I = [r1(800 + (LAMPA.x - 800) * 1.05), r1(500 + (LAMPA.y - 500) * 1.05)];
  // Käglorna över bordet och pulten (KUPONG_LJUS) har ljuset jämnt över det de lyser på och en mjuk kant
  // (jamn i rad), som en lampa över ett bord. Förut tonade de ut från mitten: DL och DJ, som sitter vid
  // bordets kanter, hade en tredjedel av dunklet över sig och DT i mitten en femtedel, och kupongen släppte
  // igenom 0,3 av det, så att papperet blev grått och de nedre raderna mörka. Nu är kupongen det ljusaste i
  // bilden (2026-11-17).
  const KUPONG_LJUS = [775, 875, 640, 280, 0.94, true];
  // Lampans kägla ligger jämnt över hans händer, kaffet och notan, som kupongens: det är hörnet där rummet och
  // hans bild möts, och hos honom är notan och koppen det ljusaste på disken. Förut låg käglan till vänster om
  // notan och tonade ut från mitten, så att notan, koppen och händerna hade 0,4 av dunklet och kvällens mörker
  // över sig, rakt under lampan: notan 20 % och koppen 40 % mörkare än hos honom (2026-11-17).
  const LAMPA_LJUS = [205, 820, 360, 250, 0.94, true];
  // Bordslampans kägla (BORD, bordslampa) ligger över tidningen och pulten under skärmen, jämn som de andra:
  // tidningen låg förut helt i dunklet (2026-11-17).
  const BORD_LJUS = [BORD.x - 75, 752, 250, 175, 0.9, true];
  const KAGLOR = [
    [575, 450, 440, 300, 0.92, true],
    KUPONG_LJUS,
    LAMPA_LJUS,
    BORD_LJUS,
  ];
  // dunklet i mitten, halvvägs ut och i kanterna (täckning)
  const DUNKEL = [0.1, 0.2, 0.42];

  // De två bilderna i lacken blir adresser (toDataURL). Ritade på grafikkortet måste de läsas tillbaka därifrån,
  // och mitt i starten stod sidan still 30 ms i väntan på det: de ritas av processorn i stället.
  const LASES = { willReadFrequently: true };
  // Solens fläck på pulten, i en fjärdedels upplösning (kanterna är mjuka): y 650–1338 i scenens mått.
  function solBild(vpx, slut, guld) {
    const c = document.createElement('canvas');
    c.width = 405;
    c.height = 172;
    const g = c.getContext('2d', LASES);
    g.scale(0.25, 0.25);
    g.translate(10, -650);
    const y0 = 652;
    const X = (a, y) => vpx + (a - vpx) * (y - 380) / (y0 - 380);
    const form = (a, b, ya, yb, k = 1) => {
      g.beginPath();
      g.moveTo(X(a, ya), ya);
      g.lineTo(X(b, ya), ya);
      g.lineTo(X(a + (b - a) * (1 - (1 - k) / 2), yb), yb);
      g.lineTo(X(a + (b - a) * ((1 - k) / 2), yb), yb);
      g.closePath();
      g.fill();
    };
    g.fillStyle = guld > 0.4 ? '#ffd392' : '#ffe6b0';
    form(240, 585, y0, slut);
    form(612, 935, y0, slut);
    // spröjsen är luckan mellan rutorna; gängets skuggor
    g.globalCompositeOperation = 'destination-out';
    if ('filter' in g) g.filter = 'blur(4px)';
    g.fillStyle = 'rgba(0, 0, 0, 0.55)';
    for (const [x, r] of [[380, 70], [560, 76], [730, 72]]) form(x - r, x + r, 690, 860, 0.9);
    return c.toDataURL();
  }
  // Pultens lack speglar det som lyser bakom den, mjukt och utdraget mot betraktaren: takfläkten dag som
  // kväll, neonen mer på kvällen och stadens ljus genom fönstret på natten. I samma mått och upplösning som
  // solens fläck, och blandas in i pultens bild på samma sätt (.rum-sol): inget nytt lager. Tv:ns sken är inte
  // med, eftersom det släcks med tv:n och spegelbilden ritas bara när ljuset ändras.
  function spegelBild(kvall) {
    const c = document.createElement('canvas');
    c.width = 405;
    c.height = 172;
    const g = c.getContext('2d', LASES);
    g.scale(0.25, 0.25);
    g.translate(10, -650);
    // (bara på pulten, som börjar vid bakkanten)
    g.beginPath();
    g.rect(-10, 652, 1620, 700);
    g.clip();
    // (takfläktens kupor, KAGLOR[0] ovanför)
    rad(g, 575, 690, 170, 170, '255, 228, 180', r1(0.16 + 0.08 * kvall));
    // (lampan över pulten: en varm strimma under den, där den speglas; bordslampan i lacken under foten,
    // i pultens mått)
    rad(g, LAMPA_I[0] + 10, 700, 70, 190, '255, 222, 168', r1(0.2 + 0.1 * kvall));
    rad(g, r1(800 + (BORD.x - 800) / 1.05), 800, 46, 105, '255, 222, 168', r1(0.16 + 0.08 * kvall));
    // neonen i strimmor, som i lackat trä
    const n = 0.15 + 0.45 * kvall;
    rad(g, 400, 670, 110, 200, '255, 60, 45', r1(n));
    for (const x of [348, 380, 414, 448]) rad(g, x, 690, 13, 240, '255, 90, 70', r1(n));
    if (kvall > 0.02) rad(g, 560, 664, 380, 50, '255, 190, 120', r1(0.2 * kvall));
    return c.toDataURL();
  }

  function ljusKlockan() {
    const v = R.vader;
    if (!v || !window.RumUte || !R.el || !R.ljusKlar) return;
    const L = RumUte.light(v);
    const h = v.timme + v.minut / 60;
    const d = 180 + (h - (v.manad >= 4 && v.manad <= 10 ? 13.2 : 12.2)) * 15 - 270;
    const s = Math.round(L.sol * sm(0.5, 4, v.sol) * (1 - sm(28, 44, v.sol)) * (1 - sm(70, 88, Math.abs(d))) * 20) / 20;
    const vpx = Math.round(Math.max(-500, Math.min(2100, 800 + 470 * Math.tan(d * Math.PI / 180))) / 40) * 40;
    const slut = Math.round((1338 - 686 * sm(18, 44, v.sol)) / 20) * 20;
    const kvall = Math.round((1 - sm(0.12, 0.45, L.dag)) * 20) / 20;
    const guld = Math.round(L.guld * 2) / 2;
    // Takfläktens värme i käglorna (KAGLOR) lyser upp med blandningsläget (screen). Utan det, i telefonen och
    // från steg 1 (.enkel), blev den en ljus hinna över gänget: där är käglorna bara hålen i dunklet.
    const skarm = !LATT && !R.el.classList.contains('enkel');
    // (det som lyser i högtidspyntet, rum-pynt.js, och taklampornas glas, rum-inredning.js)
    const pyntL = R.inr && R.inr.pyntLjus ? R.inr.pyntLjus() : [];
    const lampL = R.inr && R.inr.lampLjus ? R.inr.lampLjus() : [];
    // (taklamporna är släckta på natten, rum-folk.js)
    const ng = window.RumFolk && RumFolk.nattGrad ? Math.round(RumFolk.nattGrad() * 20) / 20 : 0;
    const nyckel = [s, s ? vpx : 0, s ? slut : 0, kvall, s ? guld : 0, R.smal, skarm, pyntL.join(';'), lampL.length, ng].join('|');
    if (nyckel === R.ljusNyckel) return;
    R.ljusNyckel = nyckel;
    R.solNu = { s, vpx };
    dagDuk();
    // (pokalhyllans tavellampa är ritad i väggen, rum-pokaler.js: den slocknar med de andra)
    const hylla = document.getElementById('rum-hyllor');
    if (hylla) hylla.style.setProperty('--tand', String(1 - ng));
    // på pulten: i pultens egen bild, så att träet syns i ljuset och inget nytt lager behövs
    const url = s > 0.02 ? solBild(vpx, slut, guld) : '';
    const bild = (href, blend, a) => `<image href="${href}" x="-10" y="650" width="1620" height="688" preserveAspectRatio="none" opacity="${a}" style="mix-blend-mode:${blend}"/>`;
    // (och det som lyser speglas i lacken, spegelBild)
    const spegel = bild(spegelBild(kvall), 'screen', 1);
    // (samma som sist: pultens bild målas inte om. I starten räknas ljuset om när inredningen och pyntet kommer)
    const lack = (url ? bild(url, 'overlay', r1(s)) + bild(url, 'soft-light', r1(s)) : '') + spegel;
    for (const g of R.el.querySelectorAll('.rum-sol')) {
      if (g._lack === lack) continue;
      g._lack = lack;
      g.innerHTML = lack;
    }
    const [y0v, hv] = R.smal ? [-300, 1800] : [0, H];
    // rummet lite mörkare runt solen, och på kvällen överallt: lamporna syns bättre då
    ljusPa(R.el.querySelector('.rum-vign'), y0v, hv, 0, W, (g) => {
      // dunklet runt ljuskäglorna (KAGLOR), och på kvällen mörkret: det går runt käglorna och
      // lamporna, neonen, tv:n och spotarna, som lyser igenom
      const m = document.createElement('canvas');
      m.width = 200;
      m.height = 125;
      const q = m.getContext('2d');
      q.setTransform(200 / W, 0, 0, 125 / hv, 0, -y0v * 125 / hv);
      const kant = q.createRadialGradient(800, 560, 0, 800, 560, 1000);
      for (const [i, a] of DUNKEL.entries()) kant.addColorStop(i / (DUNKEL.length - 1), `rgba(20, 11, 5, ${a})`);
      q.fillStyle = kant;
      q.fillRect(-100, y0v - 100, W + 200, hv + 200);
      if (kvall > 0.02) {
        // (natten på riktigt: rummet lever av sina lampor, och kupongen i käglan är det ljusaste)
        q.fillStyle = `rgba(14, 8, 10, ${r1(0.5 * kvall)})`;
        q.fillRect(-100, y0v - 100, W + 200, hv + 200);
      }
      // (mörkare mellan det som fläkten och spotarna lyser på, 2026-11-16)
      q.fillStyle = 'rgba(14, 8, 6, 0.16)';
      q.fillRect(-100, y0v - 100, W + 200, hv + 200);
      q.globalCompositeOperation = 'destination-out';
      for (const [x, y, rx, ry, a, jamn] of KAGLOR) rad(q, x, y, rx, ry, '0, 0, 0', a, jamn);
      rad(q, 400, 130, 300, 120, '0, 0, 0', 0.9);
      // (taklamporna lyser upp taket och väggen överst, och lampan över pulten lyser: förut låg dunklet
      // också över dem, så att lysröret, som hängde där fläkten hänger, såg grått ut)
      for (const [x, y, , sort] of lampL) if (sort === 'flakt') rad(q, x, y, 330, 145, '0, 0, 0', 0.7);
      // (löpsedlarna i tavellampans ljus, och pokalhyllan)
      rad(q, 855, 360, 140, 210, '0, 0, 0', 0.95);
      const [hx, hy, hrx, hry, ha] = RumPokaler.HAL;
      rad(q, hx, hy, hrx, hry, '0, 0, 0', ha, true);
      rad(q, LAMPA_I[0], LAMPA_I[1], 170, 125, '0, 0, 0', 0.9);
      rad(q, BORD.x, BORD.kant - 4, 130, 48, '0, 0, 0', 0.85);
      // (tavellampans ljus faller på disken under Tipsligan, med pallarna)
      rad(q, 1320, 560, 290, 120, '0, 0, 0', 0.45);
      // (och runt neonens spegelbild i pulten, spegelBild)
      rad(q, 400, 690, 140, 110, '0, 0, 0', 0.7);
      rad(q, 1232, 180, 230, 150, '0, 0, 0', 0.9);
      // (under tavellamporna högre upp i fläcken, där den är ljusast: som förut, när den låg mitt på tavlan)
      for (const [x, y, rx, ry, a, tavel] of Object.values(SPOT)) rad(q, x, tavel ? y - 0.3 * ry : y, rx, ry, '0, 0, 0', 0.6 + 0.3 * a);
      for (const [x, y, rx, ry] of pyntL) rad(q, x, y, rx, ry, '0, 0, 0', 0.8);
      if (s > 0.02) {
        const gr = g.createLinearGradient(0, 0, 0, H);
        const a = (x) => `rgba(25, 12, 4, ${r1(x * s)})`;
        gr.addColorStop(0, a(0.34));
        gr.addColorStop(0.4, a(0.1));
        gr.addColorStop(0.62, a(0.06));
        gr.addColorStop(1, a(0.3));
        g.fillStyle = gr;
        g.fillRect(0, y0v, W, hv);
      }
      g.drawImage(m, 0, y0v, W, hv);
    });
    // lampornas färger (i telefonen läggs ljuset ovanpå utan blandningsläge: svagare)
    const f = kvall * (LATT ? 0.55 : 1);
    // Utan blandningsläge (inte skarm: i telefonen och i datorn från steg 1) blir färgen en hinna som lyfter det
    // mörka i det den ligger över, inte ljus. Över gänget och disken därför bara svagt (fh), och över kupongen
    // ingen alls: den får sitt ljus av hålet i dunklet (KUPONG_LJUS). Förut var hinnan lika stark i datorn från
    // steg 1 som med blandningsläget, så att kupongens svarta text blev brungrå och ansiktena röda och
    // platta (2026-11-17). Runt neonen och tv:n, där skenet är ljuset självt, är den kvar.
    const fh = skarm ? f : 0.4 * f;
    ljusPa(R.el.querySelector('.rum-warm'), R.smal ? -300 : 0, R.smal ? 1800 : H, 0, W, (g) => {
      // Takfläktens sken, dag som kväll, men mer på kvällen när det är mörkare runt om, och inte på natten
      // när lamporna är släckta: på taket och väggen kring fläkten och på gängets bord (skarm ovan). Skenet
      // kring kuporna är i fläktens egen duk (rum-inredning.js), som följer med kameran.
      const ml = (0.45 + 0.55 * kvall) * (1 - ng);
      for (const [x, y, , sort] of lampL) {
        if (sort !== 'flakt') continue;
        rad(g, x, y - 40, 420, 120, '255, 205, 150', r1(0.12 * ml));
        rad(g, x, y + 40, 320, 200, '255, 214, 160', r1(0.1 * ml));
      }
      if (skarm) {
        // (0,2 till 2026-11-17: med den jämna käglan över bordet, KAGLOR, blev gänget för ljust)
        rad(g, 575, 470, 400, 250, '255, 210, 150', r1(0.12 * ml));
        rad(g, 575, 520, 260, 100, '255, 224, 175', r1(0.16 * ml));
        rad(g, 805, 870, 560, 230, '255, 218, 165', r1(0.12 * (1 - ng)));
        // (bordslampans ljus över tidningen: den är tänd också på natten, som lampan över pulten)
        rad(g, BORD_LJUS[0], BORD_LJUS[1], 230, 150, '255, 216, 160', r1(0.08 + 0.06 * kvall));
      }
      rad(g, 400, 130, 416, 300, '255, 50, 40', r1(0.42 * f));
      rad(g, 448, 460, 352, 260, '255, 60, 50', r1(0.2 * fh));
      rad(g, 1376, 560, 384, 160, '255, 190, 110', r1(0.3 * fh));
      if (skarm) rad(g, 784, 800, 544, 220, '255, 220, 160', r1(0.2 * f));
      for (const [x, y, rx, ry, c] of pyntL) rad(g, x, y, rx * 1.3, ry * 1.3, c, r1(0.1 + 0.22 * f));
      if (!skarm) {
        // (också lagrets grund, CSS-bakgrunden, låg som en hinna över kupongen)
        const [x, y, rx, ry] = KUPONG_LJUS;
        g.globalCompositeOperation = 'destination-out';
        rad(g, x, y, rx * 0.85, ry * 0.85, '0, 0, 0', 0.9, true);
        g.globalCompositeOperation = 'source-over';
      }
    });
    // tv:ns sken är ett eget lager som släcks med tv:n: starkare på kvällen
    ljusPa(R.el.querySelector('#rum-tvsken'), -60, 480, 1000, 620, (g) => {
      rad(g, 1310, 180, 310, 240, '70, 120, 255', r1(0.55 * f));
    });
    for (const [sel, dag, kv] of [['canvas.rum-neonglow', 0.08, 0.24], ['canvas.rum-neonhalo', 0.28, 0.34]]) {
      const n = R.el.querySelector(sel);
      if (n) n.style.setProperty('--sken', r1(dag + (kv - dag) * kvall));
    }
    ljusIhop();
  }

  // I telefonen i Chrome slås ljusets tre lager över hela skärmen (värmen, dagsljuset och vinjetten) ihop
  // till en bild. Det är samma ljus, men grafikkortet behöver bara lägga ett lager i stället för tre i
  // varje bildruta. (Källorna ligger kvar, dolda: de skrivs över när ljuset ändras.) I datorn från steg 1
  // också, där ljuset redan är utan blandningslägen som i telefonen (.enkel): i ett fönster på 2880 × 1800
  // bildpunkter är varje sådant lager 5 miljoner bildpunkter att blanda in i varje bildruta.
  function ljusIhop() {
    if (!(LATT || R.el.classList.contains('enkel')) || !R.ljusKlar || !R.el.classList.contains('chromium')) return;
    const v = R.el.querySelector('.rum-vign');
    const a = R.el.querySelector('.rum-warm');
    const d = document.getElementById('rum-dagsljus');
    const kv = v && v.querySelector('canvas');
    const ka = a && a.querySelector('canvas');
    const kd = d && d.querySelector('canvas');
    if (!kv || !ka) return;
    let c = v.querySelector('canvas.ihop');
    if (!c) {
      c = document.createElement('canvas');
      c.className = 'ihop';
      c.width = kv.width;
      c.height = kv.height;
      c.style.cssText = kv.style.cssText;
      kv.style.display = 'none';
      v.append(c);
      // (värmens toning nära tv:n och med kupongen i handen syns inte, och den gick inte på grafikkortet
      // när lagret var dolt: Chrome räknade då om alla rummets lager i varje bildruta medan kameran gled)
      a.style.visibility = 'hidden';
      a.style.transition = 'none';
      if (d) d.style.visibility = 'hidden';
    }
    const [y0, h] = R.smal ? [-300, 1800] : [0, H];
    const g = c.getContext('2d');
    const y = (u) => ((u - y0) / h) * c.height;
    g.clearRect(0, 0, c.width, c.height);
    // (värmen täcker lika mycket som vinjetten: −300…1500 i telefonen på höjden, .rum.smal .rum-warm i rum.css;
    // till 2026-11-16 ritades den i 0…1500, och ljuset hamnade 250 bildpunkter för lågt)
    g.drawImage(ka, 0, 0, c.width, c.height);
    const styrka = d ? (parseFloat(d.style.getPropertyValue('--dagsljus')) || 0) * 0.2 : 0;
    if (kd && styrka > 0.004) {
      g.globalAlpha = styrka;
      g.drawImage(kd, 0, y(0), c.width, y(H) - y(0));
      g.globalAlpha = 1;
    }
    g.drawImage(kv, 0, 0, c.width, c.height);
  }

  // Tangenterna står inte i foten utan när man pekar på saken (title), och
  // bara med tangentbord och mus.
  const TANGENT = [['#rum-kupong', 'Kupongen', 'K'], ['#rum-tv', 'Tv:n', 'T'], ['#rum-reg', 'Datorn', 'R'], ['.vhs-hit', 'Videon', 'V'], ['#rum-hasse', 'Hasse Backe', 'H'], ['#rum-helgarderat', 'Helgarderat', 'L']];
  function tangenter() {
    if (!matchMedia('(hover: hover)').matches) return;
    for (const [sel, namn, k] of TANGENT) {
      const e = R.el.querySelector(sel);
      if (e) {
        e.title = `${namn} · ${k}`;
        e.setAttribute('aria-keyshortcuts', k);
      }
    }
  }

  function build() {
    const el = document.createElement('section');
    el.id = 'rum-section';
    // Chromium (navigator.userAgentData) ritar lagren på ett eget sätt när
    // kameran går fram (.chromium i rum.css); Safari behöver det inte
    el.className = navigator.userAgentData ? 'rum chromium' : 'rum';
    el.hidden = true;
    el.setAttribute('aria-label', 'Tobaksaffären');
    // Världen är tre lager efter djupet, i den ordning planen ligger: bakväggen,
    // videohörnet och resten. Hemma ser det ut som en enda värld (de vrids
    // lika, varldar), men när man går till videon lyfts hörnet (#rum-lyft)
    // över resten och det mörka draperiet (#rum-vmork) och kommer fram mot en
    // (zoomVideo) – utan att något i det flyttas i sidan: en spelare som
    // flyttas laddas om.
    el.innerHTML = `<div class="rum-stage" id="rum-stage"><div class="rum-kamera" id="rum-kamera"><div class="rum-world" id="rum-world">
${plane(-600, `<div class="rum-ute" id="rum-ute"></div>${tak()}${bg()}${vid('vagg')}${rightWall()}${window.RumRegister ? RumRegister.html() : ''}${svg('<g id="rum-hyllor"></g>', '', RumPokaler.RUTA)}${neon()}${frameHtml()}${kortHtml()}${bank()}`, 1.035)}
</div><div class="rum-lyft" id="rum-lyft"><div class="rum-world">
${plane(-598, vid('horn'), 1.035, 'rum-pl3d rum-pl-vhs')}
</div></div><div class="rum-world">
${plane(-470, `${tv()}`, 1.02, 'rum-pl3d')}
${plane(-330, `${sill()}${haze()}`)}
${plane(-60, `${table()}<svg class="rum-pult-mer" viewBox="-10 1000 1620 340" aria-hidden="true"><image href="rum/pult-mer.webp" x="-10" y="1000" width="1620" height="340" preserveAspectRatio="none"/><g class="rum-sol"></g></svg>${vid('pult')}${lampa()}${bordslampa()}`, 1.05)}
${plane(0, tidningHtml() + paper() + hasseHtml())}
</div><i class="rum-vmork" id="rum-vmork"></i></div>
<div class="rum-layer rum-mork" id="rum-mork"></div><i class="rum-mork-ut"></i>
<div class="rum-layer rum-warm"></div><div class="rum-layer rum-dagsljus" id="rum-dagsljus"></div><div class="rum-layer rum-vign"></div><div class="rum-layer rum-grain"></div>
</div>
${window.RumRegister ? RumRegister.nara() : ''}
<div class="rum-hdr"><a class="rum-brand" href="#">Matchfixarna</a></div>
<div class="rum-ft"><a class="rum-tamed" ${KNAPP} hidden>Ta med tv:n</a><a class="rum-bildknapp" ${KNAPP} aria-pressed="false" hidden>Visa dig på tv:n</a><a class="rum-tillbaka" ${KNAPP} hidden>Tillbaka</a></div>`;
    document.querySelector('main').prepend(el);
    // tv:n som byggdes utan rummet (tvUtan) flyttar in, med det den visar
    if (R.tvLada) {
      el.querySelector('#rum-tvplats').replaceWith(...R.tvLada.childNodes);
      R.tvLada.remove();
      R.tvLada = null;
      R.tv.rot(el);
    }
    R.el = el;
    R.varldar = [...el.querySelectorAll('.rum-world')];
    R.built = true;
    takDuk(el.querySelector('.rum-tak'));
    ringar(el);
    wire();
    if (!R.tv) R.tv = window.RumTv ? RumTv.mount(el, tvOpts()) : null;
    // Gänget i bild på tv:n medan vi pratar i telefon (rum-bild.js): tv:ns AV-ingång, och Visa dig på tv:n och
    // Ta med tv:n i foten
    if (window.RumBild && R.tv) RumBild.mount(el, { tv: R.tv });
    tangenter();
    // Foten: Tillbaka så fort något ligger framme.
    if (window.RumBak && RumBak.vid) {
      const tb = el.querySelector('.rum-tillbaka');
      tb.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        RumBak.ned();
      });
      RumBak.vid((n) => {
        tb.hidden = !n;
      });
    }
    R.video = window.RumVideo ? RumVideo.mount(el, { calm, sedan, short, kort: (n) => BOARD[n] || short(n), aim: (f) => { R.vf = f; aimVideo(calm() ? null : 'glid'); }, latt: () => { if (R.vnara) lattVideo(R.vniva); } }) : null;
    R.reg = window.RumRegister ? RumRegister.mount(el, { calm, kort: (n) => BOARD[n] || short(n), close: () => register(false), tur: (fn) => tur(fn, 3) }) : null;
    if (LATT) for (const e of el.querySelectorAll('.reg-bak')) tonaDuk(e);
    rok(el.querySelector('.rum-rok canvas'));
    paintUte();
    R.bakat = baka().then(ljusDukar).catch((err) => console.warn('Rummet: ljuset kunde inte bakas', err)).then(() => {
      R.ljusKlar = true;
      ljusKlockan();
    });
    // gatan syns genom fönstret och dörren, och gänget och röken står i
    // dukens vänstra del (utsikten och duken är större än det de visar)
    const ute = syn(el.querySelector('#rum-ute'), DORR.x, WIN.y, WIN.x + WIN.w - DORR.x, DORR.y + DORR.h - WIN.y);
    R.uteSyn = ute;
    R.gang = syn(el.querySelector('#rum-3d').parentElement, 160, 120, 860, 560);
    syn(el.querySelector('#rum-3d').parentElement, 0, 0, 1, 1).id = 'rum-radio';
    R.cTop = parseFloat(getComputedStyle(el.querySelector('#rum-3d')).top) || 120;
    for (const x of [ute, R.gang, el.querySelector('#rum-damm')]) sikt(x);
  }

  // Taket ovanför scenen i telefonen på höjden (.rum.smal i rum.css) som en duk en bildpunkt bred, med
  // samma övergång uppifrån och ner. Som bakgrund ritades det i rutor över 2000 px bredd, och de längst ut
  // hann inte ritas när man drog snabbt åt sidan: det syntes som svarta hål i taket. En duk ritas aldrig om.
  function takDuk(e) {
    if (!e) return;
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 64;
    const g = c.getContext('2d');
    const t = g.createLinearGradient(0, 0, 0, 64);
    t.addColorStop(0, '#17120c');
    t.addColorStop(1, '#3a2f21');
    g.fillStyle = t;
    g.fillRect(0, 0, 1, 64);
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
    e.style.background = 'none';
    e.append(c);
  }

  // Toningen bakom datorn som en liten duk i telefonen,
  // med samma övergång från mitten mot kanterna. Som CSS-bakgrund tar den 10 MB av
  // ritminnet (och med svagt minne saknades en del av den, så att rummet var mörkt
  // upptill och ljust nedtill): en duk ligger utanför ritminnet och ritas aldrig om.
  function tonaDuk(e) {
    const c = document.createElement('canvas');
    c.className = e.className;
    c.width = c.height = 48;
    c.style.cssText = 'width:100%; height:100%; background:none';
    const g = c.getContext('2d');
    g.setTransform(48, 0, 0, 48, 0, 0);
    const t = g.createRadialGradient(0.5, 0.48, 0, 0.5, 0.48, 0.75);
    t.addColorStop(0, 'rgba(10, 8, 6, 0.55)');
    t.addColorStop(1, 'rgba(10, 8, 6, 0.88)');
    g.fillStyle = t;
    g.fillRect(0, 0, 1, 1);
    e.replaceWith(c);
  }

  // Gängets kuponger på pulten är tre lager på 10 MB var. I telefonen tas de bort
  // medan kameran står vid datorn, där de bara skymtar i hörnet under toningen:
  // annars räcker inte ritminnet till det man tittar på, och bitar av det
  // försvinner och kommer tillbaka.
  // (Tillbaka först när kameran har kommit hem, där de ligger utanför bilden i telefonen: annars ska
  // de ritas medan kameran är på väg, och då saknas bitar av annat i stället.)
  function hogenBort(borta) {
    if (!LATT) return;
    clearTimeout(R.hogenT);
    R.hogenT = setTimeout(() => {
      const h = document.getElementById('rum-hogen');
      if (h) h.style.visibility = borta ? 'hidden' : '';
    }, calm() ? 0 : borta ? 450 : 800);
  }

  // en osynlig ruta som sikt följer i stället för något större (först, så
  // att den inte blir ett eget lager)
  function syn(i, x, y, b, h) {
    const e = document.createElement('i');
    e.className = 'rum-syn';
    Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${b}px`, height: `${h}px` });
    i.prepend(e);
    return e;
  }

  // Det som inte syns – utanför fönstret, eller när kameran står nära något
  // annat – ritas inte: gänget, sakerna och dammet ritas bara när deras duk
  // syns (de står kvar som de var), och gatan utanför står still när
  // fönstret och dörren inte syns (.vila i rum-ute.css).
  function sikt(x) {
    if (!x || !window.IntersectionObserver) return;
    if (!R.sikt) {
      R.sikt = new IntersectionObserver((list) => {
        for (const e of list) {
          if (e.isIntersecting) R.dold.delete(e.target);
          else R.dold.add(e.target);
          if (e.target.parentElement.id === 'rum-ute') e.target.parentElement.classList.toggle('vila', !e.isIntersecting && !still());
        }
      });
    }
    R.sikt.observe(x);
  }
  // (utan rörelser ritas bara en bild då och då, och den ska ha allt)
  const syns = (x) => calm() || !R.dold.has(x);

  // ---------- datan ----------

  // Kortare lagnamn på papperet (Papper.kort, samma i förstasidans ruta).
  const short = (name) => Papper.kort(name);
  // På text-tv:n när lagen inte ryms: högst elva tecken.
  const BOARD = { 'Nottingham Forest': 'Nottingham', 'Middlesbrough': 'Middlesbro', 'Crystal Palace': 'Palace', 'Huddersfield Town': 'Huddersfld',
    'Peterborough United': "P'borough", 'Leyton Orient': 'Orient', 'Milton Keynes Dons': 'MK Dons', 'AFC Wimbledon': 'Wimbledon',
    'Bristol City': 'Bristol C', 'Bristol Rovers': 'Bristol R', 'Accrington Stanley': 'Accrington' };

  const fWd = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', weekday: 'short' });
  const fHm = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' });
  const wd = (d) => fWd.format(d).replace('.', '').slice(0, 3);
  const hm = (d) => fHm.format(d).replace(':', '.');

  // Omgången som gänget tippar (GET …/samtal: samtal.js, som rummet läser om
  // varje minut, annars TP.round), annars omgångens kupong (kupong.js):
  // matcherna efter avspark.
  // ---------- tv:n utan rummet ----------
  //
  // Tv:n som följer med (rum-bild.js) visar tv:ns egen ruta, text-tv:n och AV. Laddas
  // förstasidan på en annan del (#kupong …) medan tv:n följer med finns inget rum, och då
  // byggs bara tv:n, i en dold låda: rutan flyttas till den lilla tv:n, och byggs rummet
  // sedan flyttar tv:n in där (build). Raderna är desamma som i rummet (round, roundRows),
  // ritade om varje minut medan tv:n följer med och rummet inte syns (tvKoll).
  // kort: högst elva tecken
  const tvOpts = () => ({
    calm, sedan, short, kort: (n) => BOARD[n] || short(n), wd, hm, matches: () => (state.all && state.all.matches) || [],
    avVal: (on) => { if (window.RumBild) RumBild.avVal(on); },
    pa: () => { if (window.RumBild && RumBild.knapp) RumBild.knapp(); },
    // tv:n följer med eller är tillbaka: gänget slutar titta dit, eller tittar igen (gangLage)
    med: () => { if (R.fig && R.fig.lage && R.lage) R.fig.lage(gangLage(), now()); },
  });
  function tvFyll() {
    if (!R.tv) return;
    const rd = round();
    R.tv.fill(rd ? roundRows(rd, Date.now()) : [], { spel: rd && rd.spel ? rd.ids : null, next: Boolean(rd && rd.next), tips: tvTips(rd, Date.now()) });
  }
  // Era tecken på tv:ns 377 (RumTv, tipsPage): var och ens och gängets kupong (det som står på pulten),
  // när omgången har börjat och du ser de andras tips. → { vem: [{ id, tecken }], gang: { matchens id:
  // tecken } eller null }, eller null.
  function tvTips(rd, t) {
    const sam = window.Samtal && Samtal.pult;
    const st = sam ? sam.state() : null;
    if (!rd || rd.next || !st || !st.gang || st.s.id !== rd.id) return null;
    const s = st.s;
    if (!(Math.min(...s.matcher.map((x) => Date.parse(x.avspark))) <= t)) return null;
    const vem = s.gang.filter((g) => st.se.includes(g.id) && s.tips && s.tips[g.id] && s.tips[g.id].tecken)
      .map((g) => ({ id: g.id, tecken: s.tips[g.id].tecken }));
    if (!vem.length) return null;
    const g = sam.gang ? sam.gang() : null;
    return { vem, gang: g && g.val ? g.val : null };
  }
  function tvKoll() {
    if (R.tvKoll) return;
    R.tvKoll = setInterval(() => {
      if (!R.on && R.tv && !document.hidden && window.RumBild && RumBild.foljer()) tvFyll();
    }, 60000);
  }
  function tvUtan() {
    if (R.tv || !window.RumTv) return R.tv || null;
    const box = document.createElement('div');
    box.hidden = true;
    box.innerHTML = RumTv.html();
    document.body.append(box);
    R.tvLada = box;
    R.tv = RumTv.mount(box, tvOpts());
    tvKoll();
    // (samma data som rummet läser, load)
    Promise.all([typeof whenMatches === 'function' ? whenMatches() : null, typeof loadCoupons === 'function' ? loadCoupons() : null])
      .then(() => Promise.all([typeof tpLoad === 'function' ? tpLoad() : null, window.Samtal && Samtal.load ? Samtal.load() : null]))
      .catch(() => {})
      .then(tvFyll);
    return R.tv;
  }

  function round() {
    const p = window.Samtal && Samtal.pult ? Samtal.pult.state() : null;
    const r = p ? p.s : typeof TP !== 'undefined' ? TP.round : null;
    if (r && r.matcher && r.matcher.length) {
      return { id: r.id, ids: r.matcher.map((x) => String(x.id)), gang: r.gang || [], name: r.namn || (window.Samtal && Samtal.name ? Samtal.name() : null), spel: Boolean(r.spel) };
    }
    const c = typeof currentCoupon === 'function' ? currentCoupon() : null;
    if (c) return { ids: c.matches.map((x) => String(x.id)), gang: [], name: c.name || null, coupon: c, spel: Boolean(c.spel) };
    // mellan omgångarna: de närmaste matcherna i Premier League och Championship
    const t = Date.now();
    const next = ((state.all && state.all.matches) || []).filter((m) => (m.comp === 'pl' || m.comp === 'ch') && !m.completed && Date.parse(m.kickoff) > t)
      .sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)).slice(0, 13);
    return next.length ? { ids: next.map((m) => String(m.id)), gang: [], name: null, next: true } : null;
  }

  function roundRows(rd, t = Date.now()) {
    const signs = {};
    const c = rd.coupon || (typeof currentCoupon === 'function' ? currentCoupon() : null);
    if (c) for (const x of c.matches) signs[String(x.id)] = x.sign;
    const rows = rd.ids.map((id) => {
      const g = gradeRow({ id, sign: signs[id] || '', label: '' }, t);
      return { id, m: g.m, g, sign: signs[id] || '' };
    }).filter((x) => x.m);
    // En omgång ur Stryktipset står i Stryktipsets ordning (1–13 som hos Svenska Spel, se README
    // under Kupongen); en omgång som valts för hand efter avsparken.
    return rd.spel ? rows : rows.sort((a, b) => Date.parse(a.m.kickoff) - Date.parse(b.m.kickoff) || a.m.home.localeCompare(b.m.home));
  }

  // Kryssets två streck med blyerts i en ruta (40 × 19): lite sneda och
  // böjda, men samma för samma match och tecken – på pulten och i handen.
  const seed = (s) => [...String(s)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);
  function strokes(key) {
    const R0 = rng(seed(key));
    const j = (n) => (R0() - 0.5) * 2 * n;
    return [[7, 3, 33, 16], [32, 3, 8, 16.5]].map(([x1, y1, x2, y2]) => {
      const a = [x1 + j(1.6), y1 + j(1)];
      const b = [x2 + j(1.6), y2 + j(1)];
      const c = [(a[0] + b[0]) / 2 + j(1.8), (a[1] + b[1]) / 2 + j(1.4)];
      return { a, b, d: `M${r1(a[0])} ${r1(a[1])}Q${r1(c[0])} ${r1(c[1])} ${r1(b[0])} ${r1(b[1])}` };
    });
  }
  const crossSvg = (key, kula = false, hasse = false) => `<svg class="kryss${kula ? ' kula' : ''}${hasse ? ' hasse' : ''}" viewBox="0 0 40 19" preserveAspectRatio="none" aria-hidden="true">${(hasse ? slarv(key) : strokes(key)).map((s) => `<path d="${s.d}" pathLength="1"/>`).join('')}</svg>`;
  // Hasse Backes kryss (rum-hasse-kupong.js): samma penna men större och med mer fart, ut över
  // rutans kanter och med en svans på det andra draget. Slarvigt, men det går inte att ta miste på.
  function slarv(key) {
    const R0 = rng(seed(`hasse${key}`));
    const j = (n) => (R0() - 0.5) * 2 * n;
    return [[3, -3.5, 37, 21.5], [36.5, -4, 1, 24]].map(([x1, y1, x2, y2]) => {
      const a = [x1 + j(2.4), y1 + j(1.4)];
      const b = [x2 + j(2.4), y2 + j(1.4)];
      const c = [(a[0] + b[0]) / 2 + j(3.4), (a[1] + b[1]) / 2 + j(2.4)];
      return { a, b, c, d: `M${r1(a[0])} ${r1(a[1])}Q${r1(c[0])} ${r1(c[1])} ${r1(b[0])} ${r1(b[1])}` };
    });
  }
  // Vilka kryss som är hans, för den här omgången (på enheten). Tar man bort ett och kryssar själv är det ditt.
  const HASSES = 'profeterna.hasse.kryss';
  function hassesKryss(id) {
    try {
      const j = JSON.parse(localStorage.getItem(HASSES));
      return j && j.id === id ? j.k || {} : {};
    } catch (e) { return {}; }
  }
  function hasseSkrev(id, key, ja) {
    const k = hassesKryss(id);
    if (ja) k[key] = 1;
    else delete k[key];
    try { localStorage.setItem(HASSES, JSON.stringify({ id, k })); } catch (e) { /* då är det ett vanligt kryss nästa gång */ }
  }
  // Det han har ändrat i din inlämnade kupong och inte lämnat in än, för att den inte följer regeln
  // (rum-hasse-kupong.js): {matchens id: tecken}. Det står på kupongen när du tar den i handen, med
  // Lämna in ändringen tänd. Gäller bara så länge det inlämnade är som när han skrev (bas; alla: ändå).
  const HASSES_ANDRING = 'profeterna.hasse.andring';
  const tSig = (t) => Object.keys(t).filter((k) => t[k]).sort().map((k) => `${k}:${t[k]}`).join(',');
  function hassesAndring(p, alla = false) {
    if (!p || p.fyll || !p.andra) return {};
    try {
      const j = JSON.parse(localStorage.getItem(HASSES_ANDRING));
      return j && j.id === p.s.id && j.vem === p.vem && (alla || j.bas === tSig(p.tecken)) ? j.t || {} : {};
    } catch (e) { return {}; }
  }
  function hasseAndrade(p, t) {
    try {
      if (p && t && Object.keys(t).length) localStorage.setItem(HASSES_ANDRING, JSON.stringify({ id: p.s.id, vem: p.vem, bas: tSig(p.tecken), t }));
      else localStorage.removeItem(HASSES_ANDRING);
    } catch (e) { /* då står det bara hos honom */ }
  }

  // Pennan: spetsen i (x, y) på kupongen, vriden a grader och lyft l (0 =
  // mot papperet, 1 = i luften). Skuggan faller nedåt på papperet hur pennan
  // än är vriden.
  function penAt({ x, y, a, l = 0 }) {
    const v = (-a * Math.PI) / 180;
    const dx = 1.5 + 5 * l;
    const dy = 4 + 9 * l;
    return {
      transform: `translate(${r1(x)}px, ${r1(y)}px) rotate(${r1(a)}deg) scale(${(1 + 0.06 * l).toFixed(3)})`,
      filter: `drop-shadow(${r1(dx * Math.cos(v) - dy * Math.sin(v))}px ${r1(dx * Math.sin(v) + dy * Math.cos(v))}px ${r1(2 + 3 * l)}px rgba(0, 0, 0, ${(0.38 - 0.12 * l).toFixed(2)}))`,
    };
  }
  // kupongens mått (rum.css), bred och smal (.rum.smal, i telefonen på höjden),
  // och pennan på pulten och i handen på dem (fit)
  const KUP = { bred: [660, 470], smal: [420, 620] };
  // så högt är bladet (en match i taget, visaVy) minst på den breda kupongen
  const BLAD_HOJD = 620;
  // kupongens mitt i x på pulten, och var man står i telefonen på höjden (fit)
  const HEM_SMAL = 625;
  const kupX = () => (R.smal ? 640 : 760);
  // På höjden är pulten låg (pan), så kupongen ligger mindre och närmare pultens kant, och i handen
  // och högen räknas allt från den mitten och storleken (rum.css).
  const kupY = () => (R.smal ? 819 : 853);
  const kupLigg = () => (R.smal ? 0.8 : 1);
  // hur stor del av det scenen inte fyller på höjden som hamnar över den (taket), och var i scenen
  // pingklockan under kupongen slutar, som måste rymmas i fönstret (pan)
  const TAK_SMAL = 0.6;
  // och på en bred skärm, där scenen skärs uppe och nere: hur stor del av det som skärs bort som tas
  // uppifrån (taket), resten tas från pulten (fit)
  const TAK_BRED = 0.25;
  const FOT_SMAL = 1090;
  const PENNOR = { bred: [{ x: 276.4, y: 340.6, a: -11 }, { x: 362, y: 440, a: -6 }], smal: [{ x: 268, y: 610, a: -5 }, { x: 268, y: 612, a: -2 }] };
  const PEN_PULT = { ...PENNOR.bred[0] };
  const PEN_VILA = { ...PENNOR.bred[1] };
  const PEN_SKRIV = -38;
  const penStyle = (p) => { const s = penAt(p); return `transform: ${s.transform}; filter: ${s.filter}`; };

  // Slitaget på kupongen. Varje kupong har haft sitt eget liv: vikt på mitten,
  // på tvären, i fyra eller med ett snett veck, en kaffekopp ställd på den
  // (ibland två gånger), några stänk, ett tumavtryck av blyerts, ett hörn som
  // vikts in, mer eller mindre gulnad och ibland mörkare från ena sidan. Allt
  // slumpas ur omgången och vems kupong det är (kupNyckel), så att samma kupong
  // ser likadan ut på pulten, i handen, i högen och hos Hasse – utkastet och den
  // inlämnade är samma papper – men ingen är den andra lik (förut hade alla
  // samma kaffering och samma veck). Det tryckta – bandet, synkmarkeringarna,
  // tryckeriets rad – är likadant på alla. Bara gradienter, inga bilder eller
  // filter, så att rummet inte får mer att rita. Allt slumpas i samma ordning
  // på båda sidor; bak (högen, gängets kupong med baksidan upp) visar bara det
  // som syns igenom, spegelvänt (rum.css): vecken, hörnet och kaffet.
  const kupNyckel = (omg, vem) => `${omg || ''}|${vem || '?'}`;
  const KAFFE = '112, 66, 22';
  const LJUS = '255, 250, 238';
  const VECK = '90, 58, 22';
  function slitage(key, bak = false) {
    const r = rng(seed(`slitage:${key}`));
    const sp = (a, b) => a + r() * (b - a);
    const o = (x) => x.toFixed(3);
    const pc = (x) => `${r1(x)}%`;
    const at = (x, y, dx = 0, dy = 0) => `calc(${pc(x)} + ${r1(dx)}px) calc(${pc(y)} + ${r1(dy)}px)`;
    // gulnat, och ibland mörkare från en sida (solen, en låda)
    const gul = sp(0, 0.16);
    const kant = [sp(38, 62), sp(34, 54), sp(0, 0.18)];
    const sida = r() < 0.4 ? [['right', 'left', 'bottom', 'top'][Math.floor(r() * 4)], sp(0.08, 0.2)] : null;
    // vecken: ingen, på mitten, på tvären, i fyra eller ett snett; åt vilket
    // håll vecket gick (vilken sida skuggan hamnar på) och hur hårt det drogs
    const typ = r();
    const veck = [];
    if (typ >= 0.15 && typ < 0.7) veck.push([90 + sp(-2.5, 2.5), sp(45, 55)]);
    if (typ >= 0.5 && typ < 0.88) veck.push([180 + sp(-2, 2), sp(43, 57)]);
    if (typ >= 0.88) veck.push([sp(76, 114), sp(22, 78)]);
    const vk = veck.map(([deg, x]) => (r() < 0.5 ? [deg, x] : [deg + 180, 100 - x]).concat(sp(0.1, 0.2)));
    // kaffet: koppen ställd en gång, ibland två
    const kopp = r() < 0.55 ? { x: sp(12, 88), y: sp(22, 88), rad: sp(36, 54), oval: sp(0.95, 1.04), s: sp(0.18, 0.32), igen: r() < 0.35 ? [sp(0, 2 * Math.PI), sp(9, 24), sp(0.4, 0.7)] : null } : null;
    // stänk i en eller två klungor
    const stank = [];
    for (let n = r() < 0.5 ? 1 + Math.floor(r() * 2) : 0; n > 0; n--) {
      const [x, y] = [sp(6, 94), sp(16, 95)];
      for (let m = 2 + Math.floor(r() * 5); m > 0; m--) stank.push([x, y, (r() + r() - 1) * 20, (r() + r() - 1) * 20, sp(1, 3.2), sp(0.1, 0.3)]);
    }
    // tumavtryck av blyerts, och ett hörn som vikts in och slätats ut igen
    const tumme = r() < 0.35 ? [sp(8, 92), sp(50, 95), sp(10, 15), sp(13, 20), sp(0.05, 0.1)] : null;
    const horn = r() < 0.3 ? { c: Math.floor(r() * 4), a: sp(28, 70), b: sp(0.75, 1.3), s: sp(0.1, 0.18), ljus: sp(0.06, 0.16) } : null;

    const lag = [];
    if (horn) {
      const [dir, pos] = [['to bottom right', 'left top'], ['to bottom left', 'right top'], ['to top right', 'left bottom'], ['to top left', 'right bottom']][horn.c];
      lag.push(`linear-gradient(${dir}, rgba(${LJUS}, ${o(horn.ljus)}) 0 calc(50% - 1px), rgba(${VECK}, ${o(horn.s)}) 50%, rgba(${LJUS}, ${o(horn.s * 2)}) calc(50% + 1px), rgba(${LJUS}, 0) calc(50% + 2.5px))` +
        ` ${pos} / ${r1(horn.a)}px ${r1(horn.a * horn.b)}px no-repeat`);
    }
    for (const [deg, x, s] of vk) {
      lag.push(`linear-gradient(${r1(deg)}deg, rgba(${VECK}, 0) calc(${pc(x)} - 7px), rgba(${VECK}, ${o(s * 0.3)}) calc(${pc(x)} - 1px), rgba(${VECK}, ${o(s)}) ${pc(x)},` +
        ` rgba(${LJUS}, ${o(s * 2.2)}) calc(${pc(x)} + 1px), rgba(${LJUS}, 0) calc(${pc(x)} + 3px))`);
    }
    if (kopp) {
      const ring = (dx, dy, s) => `radial-gradient(${r1(kopp.rad)}px ${r1(kopp.rad * kopp.oval)}px at ${at(kopp.x, kopp.y, dx, dy)}, rgba(${KAFFE}, ${o(s * 0.12)}) 0 78%,` +
        ` rgba(${KAFFE}, ${o(s * 0.5)}) 88%, rgba(${KAFFE}, ${o(s)}) 95%, rgba(${KAFFE}, 0) 100%)`;
      const s = kopp.s * (bak ? 0.45 : 1);
      lag.push(ring(0, 0, s));
      if (kopp.igen) lag.push(ring(Math.cos(kopp.igen[0]) * kopp.igen[1], Math.sin(kopp.igen[0]) * kopp.igen[1], s * kopp.igen[2]));
    }
    if (!bak) {
      for (const [x, y, dx, dy, rad, s] of stank) lag.push(`radial-gradient(${r1(rad)}px at ${at(x, y, dx, dy)}, rgba(${KAFFE}, ${o(s)}) 0 55%, rgba(${KAFFE}, 0) 100%)`);
      if (tumme) lag.push(`radial-gradient(${r1(tumme[2])}px ${r1(tumme[3])}px at ${at(tumme[0], tumme[1])}, rgba(70, 68, 66, ${o(tumme[4])}), rgba(70, 68, 66, 0))`);
    }
    if (sida) lag.push(`linear-gradient(to ${sida[0]}, rgba(196, 150, 86, ${o(sida[1])}), rgba(196, 150, 86, 0) 45%)`);
    lag.push(`radial-gradient(130% 120% at ${pc(kant[0])} ${pc(kant[1])}, rgba(122, 86, 40, 0) 55%, rgba(122, 86, 40, ${o(kant[2])}))`,
      `linear-gradient(rgba(196, 160, 106, ${o(gul)}), rgba(196, 160, 106, ${o(gul)}))`);
    return `<span class="slit${bak ? ' bak' : ''}" aria-hidden="true" style="background: ${lag.join(', ')}"></span>`;
  }

  // Kupongen på pulten och i handen: samma kupong som papperet under Kupong
  // (samtal.js), i kupongens mått. Bandet, under det stämpeln (vem omgången
  // väntar på) och spelstoppet, namnet för hand och 1 X 2 överst, en rad per match
  // med synkmarkeringen i kanten och fälten och streckkoden i foten. v säger
  // vems kupong det är (view): utan v gängets kryss om kupongen finns.
  //   fyll  ditt utkast: dina kryss och motiveringar, ditt namn
  //   din   din inlämnade kupong, med stämpeln Inlämnad
  //   las   någon annans inlämnade kupong, med hens namn
  //   gang  gängets kupong i uppgörelsen: gängets kryss med kulspetspenna och
  //         i rutorna porträtten för dem som har med tecknet, som på papperet,
  //         och allas namn överst
  // Motiveringen står för hand med blyerts efter tiden, kommentaren i
  // efterhand i bläck efter den (som pennan på papperet). Utfallet ringas in
  // när matchen är slut: grönt när kupongen hade det, annars rött.
  // hand: kupongen i handen, där rutorna, namnen för dem du kan vara och
  // pennorna är knappar och fält – på din kupong och gängets så länge de går
  // att ändra.
  // Slutresultatet på raden när matchen är spelad: grön märkpenna bakom
  // ställningen när kupongen har det tecknet, annars röd (.lv i rum.css). Medan
  // matchen pågår står inget på kupongen – minuten och ställningen hör till tv:n.
  // Inget när resultaten är dolda (spoilerskyddet: läget är då hidden), och ingen
  // färg när ställningen inte är den som rättas (förlängning, res saknas).
  function slutRad(g, sign) {
    if (!g) return '';
    if (g.state === 'off') return `<span class="min">${esc(g.off || '')}</span>`;
    if (g.state !== 'final' || !g.score) return '';
    const cls = g.res == null || !sign ? '' : sign.includes(SIGNS[g.res]) ? ' ok' : ' no';
    return `<span class="min">${esc(g.extra || 'Slut')}</span><b class="res${cls}">${g.score.home}–${g.score.away}</b>`;
  }
  // Utfallet som ringas in: bara när matchen är slut.
  const utfall = (g) => (g && g.state === 'final' && g.res != null ? g.res : null);
  // Ringen runt utfallet: grön eller röd.
  const ringKlass = (sign, res) => (sign.includes(SIGNS[res]) ? ' ok' : ' no');

  function couponHtml(rd, rows, v = null, hand = false) {
    // omgången är spelad: bara Hasse Backes protokoll ligger på pulten (rum-block.js), tills nästa
    // kupong kommer måndagen efter kl. 16 (autoRound i worker/samtal.mjs)
    if (v && v.slag === 'gang' && !hand && R.summa) return RumBlock.html(R.summa, { tat: Boolean(R.smal) });
    // matcherna är igång: gängets kupong är renskriven
    if (v && v.ren) return renHtml(rd, rows, v, hand);
    const nr = rd && !rd.next && typeof couponNumber === 'function' && rd.ids.length ? couponNumber(rd.ids) : null;
    const first = rows.length ? Math.min(...rows.map((x) => Date.parse(x.m.kickoff))) : null;
    const order = rd ? rd.ids.map((id) => rows.find((x) => x.id === id)).filter(Boolean) : rows;
    const slag = v ? v.slag : null;
    const signs = Object.fromEntries(order.map((x) => [x.id, (v ? v.tecken[x.id] : x.sign) || '']));
    // gängets kryss med kulspetspenna, var och ens med blyerts (på gängets kupong är krysset ett
    // förslag i blyerts tills matchen är klubbad, .row.gang.kan i rum.css)
    const kula = !v || slag === 'gang';
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const ink = v && v.vem ? Math.max(0, gang.findIndex((g) => g.id === v.vem)) : 0;
    const now = Date.now();
    const p = v ? pult(rd) : null;
    // spelstoppet har passerat och du har inte lämnat in: kupongen är stängd – stämpeln
    // Spelstopp över rutorna, rutorna bleka och ingen penna
    const stangd = Boolean(slag === 'fyll' && p && !p.open && !p.inne);
    const hans = v && (slag === 'fyll' || slag === 'din') && rd && rd.id ? hassesKryss(rd.id) : {};
    // uppgörelsen: de omtvistade matcherna, och vilka av dem som är klubbade
    // (samma som på papperet under Kupong)
    const strid = new Set(slag === 'gang' && v.g ? v.g.strid : []);
    const klar = new Set(slag === 'gang' && v.g ? v.g.klar : []);
    // gängets kupong i handen medan den går att fylla i: hur överens vi är i varje match (strecken i
    // kanten och ordet på raden, v.g.grad), och matcherna en i taget (bladet, visaVy) med remsan under
    const blad = Boolean(hand && slag === 'gang' && v.g && v.g.open);
    const grader = (blad && v.g.grad) || {};
    const list = order.map((x, i) => {
      const sign = signs[x.id];
      const comp = x.m.comp ? compOf(x.m.comp) : null;
      const started = !(Date.parse(x.m.kickoff) > now);
      // i handen står matcher som har startat kvar som de var, som på papperet;
      // gängets tecken går att fylla i till en stund efter avspark (fillable)
      const edit = hand && (slag === 'gang' ? fillable(x.m, now) : !started && (slag === 'fyll' || slag === 'din'));
      const locked = hand && started && (slag === 'fyll' || slag === 'din');
      // gängets tecken går att fylla i: krysset är ett förslag i blyerts tills matchen är klubbad (.kan i rum.css)
      const kan = slag === 'gang' && Boolean(v.g) && fillable(x.m, now);
      const res = utfall(x.g);
      const ring = res == null ? '' : ringKlass(sign, res);
      const label = `${x.m.home} – ${x.m.away}`;
      const lv = slutRad(x.g, sign);
      // gängets kupong i handen: Svenska Spels siffror under rutorna (rader, Folket)
      const tal = hand && slag === 'gang' && v.spel;
      const talRad = tal ? v.spel.rader[x.id] : null;
      const box = (s, j) => {
        const on = sign.includes(s);
        const inner = `<i>${s}</i>${slag === 'gang' ? seats(v, x.id, j) : ''}${on ? crossSvg(`${x.id}${s}`, kula, Boolean(hans[`${x.id}${s}`])) : ''}` +
          (res === j ? Papper.ring(`${x.id}${s}`, `rum-ring${ring}`, 25) : '') +
          (tal ? `<span class="tal" data-j="${j}">${talRad ? esc(Folket.tal(talRad, j, Folket.vald(v.spel))) : ''}</span>` : '');
        return edit
          ? `<button type="button" class="box${on ? ' x' : ''}" data-s="${s}" aria-pressed="${on}" aria-label="${esc(`${label}: ${s}`)}">${inner}</button>`
          : `<span class="box${on ? ' x' : ''}">${inner}</span>`;
      };
      // i handen är lagen en knapp: matchbladet läggs på kupongen (lagen, rum-matchblad.js)
      const tm = hand ? 'button' : 'span';
      const st = strid.has(x.id);
      // (i handen kan vilken match som helst vara klubbad, bladet)
      const kl = klar.has(x.id) && (st || blad);
      const gr = edit ? grader[x.id] : null;
      return `<div class="row${sign ? '' : ' tom'}${slag === 'gang' ? ' gang' : ''}${stangd && !lv ? ' stangd' : ''}${locked ? ' locked' : ''}${st ? ' strid' : ''}${kan ? ' kan' : ''}${kl || (kan && klar.has(x.id)) ? ' klubbad' : ''}${lv ? ' startad' : ''}${tal && Object.keys(v.spel.rader).length ? ' talrad' : ''}" data-id="${esc(x.id)}"${gr ? ` data-grad="${gr.n}" style="--gn: ${gr.n}"` : ''}>` +
        `<span class="pp-nr"${blad ? ` data-av="${order.length}"` : ''}>${i + 1}${st ? nrRing(x.id, kl) : kl ? bockSvg(x.id) : ''}</span>` +
        // på den smala kupongen (telefonen) de kortare namnen (short, .kort i rum.css)
        `<span class="m"><${tm} class="pp-tm"${hand ? ` type="button" data-lagen aria-label="${esc(`${label}: lagen`)}"` : ''}>` +
        `<span class="lang">${esc(x.m.home)}<span class="vs"> – </span>${esc(x.m.away)}</span>` +
        `<span class="kort">${esc(short(x.m.home))}<span class="vs"> – </span>${esc(short(x.m.away))}</span></${tm}>` +
        `<span class="pp-small">${esc(fWeekdayTime.format(new Date(x.m.kickoff)))}${comp ? ` · ${esc(comp.short)}` : ''}${locked ? ' · har startat' : ''}</span>` +
        (gr ? `<span class="grad"><b>${esc(gr.ord)}</b><em></em><i>${esc(gr.text)}</i></span>` : '') +
        notes(v, x.id, label, { sign, started, hand, ink }) + `<span class="lv">${lv}</span></span>` +
        (gr ? tipsHtml(v, x.id) : '') + SIGNS.map(box).join('') + '</div>' +
        // gängets kupong i handen: vad var och en har skrivit, under raden
        (hand && slag === 'gang' ? `<div class="kom" data-id="${esc(x.id)}">${komHtml(v, x.id)}</div>` : '');
    }).join('');
    // remsan under bladet: numren, strecken och bocken på de klubbade – ett tryck tar fram matchen
    const remsa = blad ? `<div class="remsa" role="group" aria-label="Matcherna">${order.map((x, i) => {
      const gar = fillable(x.m, now);
      const gr = gar ? grader[x.id] : null;
      return `<button type="button" data-fram="${esc(x.id)}"${klar.has(x.id) ? ' class="klar"' : ''}${gr ? ` style="--gn: ${gr.n}"` : ''} aria-label="${esc(`Match ${i + 1}: ${x.m.home} – ${x.m.away}`)}"${gar ? '' : ' disabled'}>` +
        `<b>${i + 1}</b>${klar.has(x.id) ? bockSvg(`r${x.id}`) : ''}${gr ? '<i></i>' : ''}</button>`;
    }).join('')}</div>` : '';
    const top = p ? Samtal.pult.top(hand && slag === 'fyll' && p.fyll, slag === 'las' ? v.vem : null) : null;
    const id = rd && !rd.next ? rd.id || (rd.coupon && rd.coupon.id) : null;
    // slitaget: samma papper för samma omgång och person – ditt utkast och din
    // inlämnade är ett, gängets kupong ett annat, och den nya på pulten när du
    // har lämnat in ännu ett
    const nyckel = kupNyckel(rd ? rd.id || (rd.coupon && rd.coupon.id) || rd.ids.join(',') : '', !v ? 'ny' : slag === 'gang' ? 'gang' : v.vem);
    const band = `<span class="band"><small>MATCHFIXARNA · TIPSKUPONG</small><b>${nr ? `Kupong ${nr}` : 'Kupong'}</b></span>`;
    const flikar = hand && slag === 'gang' && v.spel;
    const hd = `<span class="hd${flikar && Object.keys(v.spel.rader).length ? ' medflik' : ''}"><span>Nr</span><span class="m">${top && top.vem && hand && slag === 'fyll' ? '<span class="sm-q">Vem är du?</span>' : '<span class="hd-match">Match</span>'}` +
      (flikar ? `<span class="flikar" role="group" aria-label="Siffrorna under rutorna">${Folket.flikar(v.spel)}</span>` : '') +
      `${top ? `<span class="sm-namnen${slag === 'gang' ? ' alla' : top.vem && hand && slag === 'fyll' ? ' val' : ''}">${top.namn}</span>` : ''}</span><span>1</span><span>X</span><span>2</span></span>`;
    return band +
      `<span class="topp">${top ? top.stamp : ''}<span class="pp-stop"><span>Spelstopp</span><b>${first ? esc(fWeekdayTime.format(new Date(first))) : '–'}</b></span></span>` +
      hd + list + remsa +
      `<span class="fot">${v ? Samtal.pult.fields(signs, slag === 'gang') : ''}${id ? Papper.code(id) : ''}</span>` +
      slitage(nyckel) +
      (stangd && first ? `<span class="stopp">Spelstopp<small>${esc(fWeekdayTime.format(new Date(first)))}</small></span>` : '') +
      (slag === 'din' || slag === 'las' ? '<span class="stampel">Inlämnad</span>' : '') +
      // gängets kupong på pulten ligger med baksidan upp tills den vänds
      (slag === 'gang' && !hand && p && !vand(p) ? vandHtml(band + hd + list, top, slitage(nyckel, true)) : '') +
      (stangd ? '' : `<span class="pencil${slag === 'gang' || (!v && order.some((x) => x.sign)) ? ' kula' : ''}" style="${penStyle(PEN_PULT)}"><i></i></span>`);
  }

  // Gängets kupong när matcherna är igång (v.ren, view): renskriven. Uppgörelsen är över, så strecken,
  // orden, ringarna, prickarna, siffrorna och pennan är borta, och kvar står vad vi har tippat: våra rutor
  // ifyllda och de andra tomma, matcherna i samma ordning som förut och på lika höga rader, och namnen som
  // underskrifter i foten. Medan matcherna pågår står bara avsparken på raden; slutresultatet kommer på
  // samma plats (slutRad), och utfallet ringas in. Har någon skrivit om matchen står hens porträtt på
  // raden, och ett tryck på raden visar orden på en lapp ovanpå (sagtPa), så att inget flyttar sig.
  // På pulten ligger den med framsidan upp. (Klassen ren på delarna, sist i rum.css.)
  // Utfallet inringat, med ett ljust streck under pennans, så att ringen syns på en ifylld ruta också utan färg.
  const renRing = (id, sign, res) => Papper.ring(`${id}${SIGNS[res]}`, `rum-ring${ringKlass(sign, res)}`, 25).replace(/<path d="[^"]*"\/>/, (p) => p.replace('<path', '<path class="under"') + p);
  const LANGT = 37; // så många tecken ryms på raden, sedan lagens korta namn
  function renHtml(rd, rows, v, hand) {
    const nr = typeof couponNumber === 'function' ? couponNumber(rd.ids) : null;
    const order = rd.ids.map((id) => rows.find((x) => x.id === id)).filter(Boolean);
    // (spelas omgången över flera dagar står dagen vid tiden)
    const dag = (x) => fWeekdayTime.format(new Date(x.m.kickoff)).split(' ')[0];
    const dagar = new Set(order.map((x) => new Date(x.m.kickoff).toDateString())).size > 1;
    const list = order.map((x, i) => {
      const sign = v.tecken[x.id] || '';
      const res = utfall(x.g);
      const lv = slutRad(x.g, sign);
      const label = `${x.m.home} – ${x.m.away}`;
      const tm = hand ? 'button' : 'span';
      return `<div class="row ren${lv ? ' startad' : ''}${label.length > LANGT ? ' langt' : ''}" data-id="${esc(x.id)}"><span class="pp-nr">${i + 1}</span>` +
        `<span class="m"><${tm} class="pp-tm"${hand ? ` type="button" data-lagen aria-label="${esc(`${label}: lagen`)}"` : ''}>` +
        `<span class="lang">${esc(x.m.home)}<span class="vs"> – </span>${esc(x.m.away)}</span>` +
        `<span class="kort">${esc(short(x.m.home))}<span class="vs"> – </span>${esc(short(x.m.away))}</span></${tm}>` +
        `<span class="sagda">${sagdaHtml(v, x.id, label, hand)}</span></span>` +
        `<span class="tid"><span class="pp-small">${dagar ? `<i>${esc(dag(x))}</i>` : ''}${esc(fTime.format(new Date(x.m.kickoff)))}</span><span class="lv">${lv}</span></span>` +
        SIGNS.map((s, j) => `<span class="box${sign.includes(s) ? ' x' : ''}"><i>${s}</i>${res === j ? renRing(x.id, sign, res) : ''}</span>`).join('') + '</div>';
    }).join('');
    const top = Samtal.pult.top();
    return `<span class="band"><small>MATCHFIXARNA · TIPSKUPONG</small><b>${nr ? `Kupong ${nr}` : 'Kupong'}</b></span>` +
      `<span class="hd ren"><span>Nr</span><span></span><span></span>${SIGNS.map((s) => `<span>${s}</span>`).join('')}</span>${list}` +
      `<span class="fot ren"><span class="sm-namnen alla">${top ? top.namn : ''}</span>${rd.id ? Papper.code(rd.id) : ''}</span>` +
      slitage(kupNyckel(rd.id || rd.ids.join(','), 'gang')) +
      // (pennan är undanlagd: den syns inte, men kupongen i handen räknar med den)
      `<span class="pencil kula ren" style="${penStyle(PEN_PULT)}"><i></i></span>`;
  }
  // Porträtten för dem som har skrivit om matchen, på den renskrivna kupongens rad.
  function sagdaHtml(v, id, label, hand) {
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const vilka = gang.map((g, i) => [g, i, said(v, id, g.id)]).filter(([, , o]) => o.mot || o.eft);
    if (!vilka.length) return '';
    const bilder = vilka.map(([g, i]) => `<b class="sm-k${i}">${g.bild ? `<img src="${esc(g.bild)}" alt="" decoding="async" draggable="false">` : ''}</b>`).join('');
    const namn = vilka.map(([g]) => Tippoang.kallas(g)).join(' och ');
    return hand ? `<button type="button" data-sagt aria-label="${esc(`${namn} om ${label}`)}">${bilder}</button>` : bilder;
  }

  // Pennan i ett fält: samma penna som på papperet under Kupong.
  const PEN = '<svg class="sm-pen" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.6 2.9l2.5 2.5-7.6 7.6-3.2.7.7-3.2z"/><path d="M9 4.5l2.5 2.5"/></svg>';
  const field = (kind, id, text, label, cls = '') => `<label class="pen pen-${kind}${cls}">${PEN}` +
    `<input type="text" class="pen-in" data-${kind === 'mot' ? 'not' : 'efter'}="${esc(id)}" maxlength="${NOTE_MAX}" autocomplete="off" enterkeyhint="done" placeholder=" "` +
    ` aria-label="${esc(`${kind === 'mot' ? 'Motivering för' : 'Kommentar till'} ${label}`)}" value="${esc(text)}"></label>`;

  // Det som står för hand efter tiden: motiveringen och kommentaren i
  // efterhand – i handen som fält där du kan skriva. Pennan för motiveringen
  // kommer när matchen är tippad, men platsen står där ändå, så att ingenting
  // flyttar sig. Kommentaren i efterhand skrivs när matchen har startat (före
  // det bara om du redan har skrivit något), som på papperet. Utanför handen
  // står det som text, likadant på alla kuponger i rummet – också på gängets
  // kupong på pulten, så att det man skrev i handen står kvar när den läggs
  // tillbaka.
  function notes(v, id, label, { sign, started, hand, ink }) {
    if (!v) return '';
    const mot = (v.not && v.not[id]) || '';
    const eft = (v.efter && v.efter[id]) || '';
    const k = ` sm-k${ink}`;
    let html = '';
    if (hand && !started && (v.slag === 'fyll' || v.slag === 'din')) html += field('mot', id, mot, label, sign || mot ? '' : ' gom');
    else if (mot) html += `<span class="mot" title="${esc(mot)}">${esc(mot)}</span>`;
    // gängets kupong på pulten: i en omtvistad match förklarar en, i sitt bläck
    // (skal); platsen står där också när ingen har skrivit något, så att den kan
    // fyllas. I handen står allas kommentarer under raden (komHtml).
    const strid = !hand && v.slag === 'gang' && !started && v.g && v.g.strid.includes(id);
    if (strid) html += `<span class="skal">${skal(v.g, id, v.tecken)}</span>`;
    if (hand && v.skriv && (v.slag === 'din' || v.slag === 'gang') && (started || eft)) html += field('eft', id, eft, label, k);
    else if (eft) html += `<span class="eft${k}" title="${esc(eft)}">${esc(eft)}</span>`;
    return html ? `<span class="not">${html}</span>` : '';
  }

  // Vad någon har skrivit om matchen: motiveringen och kommentaren i
  // efterhand (seats, och ordPa i telefonen).
  const said = (v, id, vem) => ({ mot: (v.notes && v.notes[id] && v.notes[id][vem]) || '', eft: (v.after && v.after[id] && v.after[id][vem]) || '' });

  // Gängets kupong i handen: var och ens motivering från sin egen kupong och
  // kommentar i efterhand, med porträtt och i sitt bläck, under matchen. Raden
  // blir högre bara där någon har skrivit. Din egen kommentar i efterhand står i
  // fältet på raden (notes), där du skriver den.
  function komHtml(v, id) {
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    return gang.map((g, i) => {
      const { mot, eft } = said(v, id, g.id);
      const namn = String(g.namn || g.id);
      const bild = g.bild ? `<img src="${esc(g.bild)}" alt="${esc(namn)}" width="14" height="14" decoding="async" draggable="false">` : '';
      return [mot, v.skriv && g.id === v.vem ? '' : eft].filter(Boolean)
        .map((t) => `<p class="sm-k${i}" title="${esc(namn)}">${bild}<span>${esc(t)}</span></p>`).join('');
    }).join('');
  }

  // Uppgörelsen: de tre kupongerna lagda på varandra. Var och ens tips står
  // kvar i rutan som en prick i ens bläck i underkanten, på sin plats (samma
  // ordning som namnen överst), så att gängets kryss står ensamt i rutan: i
  // blyerts tills matchen är klubbad, sedan i bläck (.row.gang.kan i rum.css). När man pekar på en prick motiveringen och
  // kommentaren i efterhand – i telefonen med ett långt tryck på rutan (ordPa).
  function seats(v, id, j) {
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const who = (v.who && v.who[id] && v.who[id][j]) || [];
    return '<span class="sits">' + gang.map((g, i) => {
      if (!who.includes(g.id)) return '<b></b>';
      const { mot, eft } = said(v, id, g.id);
      return `<b class="sm-k${i}" data-namn="${esc(Tippoang.kallas(g))}" title="${esc(`${g.id}${mot ? `: ${mot}` : ''}${eft ? `\nEfteråt: ${eft}` : ''}`)}"></b>`;
    }).join('') + '</span>';
  }
  // Bladet (en match i taget): var och ens rad över gängets – namnet i sin handstil och tre små rutor
  // med kryssen i sitt bläck, under siffrorna 1 X 2. Alla i gänget står alltid med, på samma plats.
  function tipsHtml(v, id) {
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const who = (v.who && v.who[id]) || [];
    return '<span class="tips" aria-hidden="true"><span></span>' + SIGNS.map((s) => `<b>${s}</b>`).join('') + gang.map((g, i) =>
      `<span class="vem sm-k${i}">${esc(Tippoang.kallas(g))}</span>` + SIGNS.map((s, j) => {
        const pa = (who[j] || []).includes(g.id);
        return `<span class="ru sm-k${i}${pa ? ' pa' : ''}">${pa ? `<svg viewBox="0 0 40 19" preserveAspectRatio="none">${strokes(`${id}${g.id}${s}`).map((p) => `<path d="${p.d}"/>`).join('')}</svg>` : ''}</span>`;
      }).join('')).join('') + '</span>';
  }
  // Den som förklarar en omtvistad match, i sitt bläck – raden blir inte
  // högre, så det är en: den som avviker, annars den vars tips gängets tecken
  // (val) lämnar mest utanför just nu, annars den första som har skrivit
  // något. Hela motiveringen när man pekar. g: Samtal.pult.gang().
  function skal(g, id, val) {
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const said = (x) => (g.notes && g.notes[id] && g.notes[id][x]) || '';
    const tips = (x) => SIGNS.filter((s, j) => ((g.who[id] && g.who[id][j]) || []).includes(x));
    const sign = (val && val[id]) || '';
    const ute = (x) => { const t = tips(x); return t.length ? t.filter((s) => !sign.includes(s)).length / t.length : 0; };
    const vem = (g.avvik[id] || []).find(said) || gang.map((x) => x.id).filter(said).sort((a, b) => ute(b) - ute(a))[0];
    if (!vem) return '';
    const i = gang.findIndex((x) => x.id === vem);
    return `<span class="sk sm-k${i}" title="${esc(`${vem}: ${said(vem)}`)}">${esc(said(vem))}</span>`;
  }
  // Uppgörelsen: numren på de omtvistade matcherna (v.g.strid) är inringade
  // med kulspetspennan, och en match som har klubbats – gängets tecken
  // ändrat, eller guldordet Klubba på bladet – har en bock vid numret (v.g.klar).
  // Klubbat sparas på enheten för omgången, samma som på papperet
  // (Samtal.pult.klubba).
  function bockSvg(key) {
    const R0 = rng(seed(`bock${key}`));
    const j = (n) => r1((R0() - 0.5) * 2 * n);
    return `<svg class="rum-bock" viewBox="0 0 16 16" aria-hidden="true"><path pathLength="1" d="M${2.4 + j(0.5)} ${8.6 + j(0.6)}Q${4.6 + j(0.5)} ${10.6 + j(0.5)} 6.3 ${13 + j(0.4)}Q${9.4 + j(0.6)} ${6.4 + j(0.6)} ${14 + j(0.4)} ${2.4 + j(0.5)}"/></svg>`;
  }
  // Gängets kupong på pulten ligger med baksidan upp, så att allas tips inte
  // syns direkt: bandet, raderna och kryssen lyser svagt igenom, spegelvända
  // (utan title, så att inget syns när man pekar), och stämpeln står mitt på.
  // Ett klick vänder den (vandKupong), och den ligger vänd på enheten tills
  // någon mer har lämnat in – eller kupongen tas i handen (openCoupon).
  const VAND = 'profeterna.rum.vand';
  const vandNyckel = (p) => `${p.s.id}|${p.se.slice().sort().join(',')}`;
  function vand(p) {
    if (R.vand === vandNyckel(p)) return true;
    try { return localStorage.getItem(VAND) === vandNyckel(p); } catch (e) { return false; }
  }
  function sparaVand(p) {
    R.vand = vandNyckel(p);
    try { localStorage.setItem(VAND, R.vand); } catch (e) { /* då ligger den vänd tills sidan laddas om */ }
  }
  const vandHtml = (fram, top, slit) => '<span class="rum-vand" aria-hidden="true">' +
    `<span class="genom">${fram.replace(/ title="[^"]*"/g, '')}</span>${slit}` +
    `${top && top.stamp ? `<span class="st">${top.stamp.replace(/ title="[^"]*"/g, '')}</span>` : ''}</span>`;

  const nrRing = (id, klar) =>Papper.ring(`s${id}`, 'rum-strid', 22).replace('<path ', '<path pathLength="1" ') + (klar ? bockSvg(id) : '');

  // Vad kupongen visar (couponHtml) ur Samtal.pult: slag och vems.
  function view(p, slag, vem = null) {
    if (!p) return null;
    if (slag === 'fyll') return { slag, vem: p.vem, tecken: p.tecken, not: p.kommentarer, efter: {} };
    if (slag === 'gang') {
      const g = Samtal.pult.gang();
      // (spel: Stryktipset eller Europatipset – Svenska folket, oddsen och favoritskapet, när de har kommit, Folket i folket.js)
      const spel = window.Folket && p.s.spel && p.s.spel.nr ? Folket.info(p.s.spel) || { rader: {} } : null;
      // (ren: matcherna är igång och kupongen är färdig – renskriven, renHtml – om ingen har valt Ändra, R.ifyll)
      const ren = Boolean(g && g.spelas && R.ifyll !== p.s.id);
      return g && { slag, ren, vem: p.vem, tecken: ren && g.sparad ? g.sparad : g.val, who: g.who, notes: g.notes, after: g.efter, efter: p.efter, skriv: Boolean(p.skriv), g, spel };
    }
    const t = Samtal.pult.tips(vem);
    return t && { slag, vem, tecken: t.tecken, not: t.kommentarer, efter: t.efter, skriv: slag === 'din' && p.skriv === vem };
  }

  // ---------- högen ----------
  //
  // De som har lämnat in har lagt sin kupong med baksidan upp till höger
  // om kupongen på pulten (till vänster låg den under Hasses nota), i den
  // ordning de lämnade in (den senaste överst):
  // porträttet under ett gem, namnet i personens bläck (samma som på
  // papperet under Kupong) och stämpeln – men inga tecken. Din egen tas i
  // handen därifrån (p.hand), och de andras när du ser deras tips – annars
  // lyfts de lite och faller tillbaka (nudge). Kupongerna har
  // samma mått som kupongen på pulten, förminskade, så att den som tas i
  // handen landar exakt i högen.

  const T = (dx, dy, z, rx, rz, s, ry = 0) => `translate(${r1(dx)}px, ${r1(dy)}px) perspective(1300px) translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s.toFixed(4)})`;
  const glow = (a, drop) => `0 0 0 3px rgba(240, 214, 153, ${a}), 0 0 80px rgba(240, 214, 153, ${(0.45 * a).toFixed(2)}), ${drop}`;
  // mitten (x, y) och vridningen för den första, andra och tredje i högen
  // (askkoppen och dosan står bakom den och Helgarderat till höger om den,
  // i rum-saker.js: HOGEN där). Högen ligger så långt fram, och kupongerna
  // så tätt att namnen nätt och jämnt syns, sedan tidningen låg bakom den
  // (till 2026-11-11); på höjden är kupongerna högre (420 × 620), och där
  // ligger den ännu lite längre fram (smal). 8 åt vänster sedan tidningen blev större (2026-11-19).
  const HOG = { s: 0.3, at: [[1196, 874, 5], [1188, 910, -4], [1200, 946, 2]], smal: 18, skugga: '0 22px 30px rgba(0, 0, 0, 0.55)' };
  const INK = ['#2146a6', '#16784b', '#6d3aa8', '#8a6a0c', '#a0306a'];
  function slot(i) {
    const [x, y, a] = HOG.at[i % HOG.at.length];
    const n = Math.floor(i / HOG.at.length);
    return { dx: x + 14 * n - kupX(), dy: y + 10 * n + (R.smal ? HOG.smal : 0) - kupY(), a };
  }
  const restAt = (sl) => T(sl.dx, sl.dy, 0, 44, sl.a, HOG.s);

  function photoOf(id) {
    const g = ((KP.data && KP.data.samtal && KP.data.samtal.gang) || []).find((x) => x.id === id);
    return g && g.bild ? g.bild : null;
  }

  // Baksidan: bandet och markeringarna lyser svagt igenom, spegelvända, och
  // slitaget från framsidan (omg: omgångens id, som kupongens nyckel).
  function backHtml(id, ix, omg) {
    const src = photoOf(id);
    return `<span class="genom"></span>${slitage(kupNyckel(omg, id), true)}` +
      (src ? `<span class="foto"><img src="${esc(src)}" alt="" draggable="false"></span>` +
        '<svg class="gem" viewBox="0 0 30 92" aria-hidden="true"><path d="M8 84V14a8 8 0 0 1 16 0v62a5 5 0 0 1-10 0V24"/></svg>' : '') +
      `<b class="namn" style="color: ${INK[ix] || INK[0]}">${esc(id)}</b><span class="stampel">Inlämnad</span>` +
      '<span class="regler"><small>Spelregler</small></span>';
  }

  // p = Samtal.pult.state() (färskast efter en inlämning), annars omgången.
  // Den som är i handen just nu står inte i högen.
  function pile(rd, p) {
    const el = document.getElementById('rum-hogen');
    if (!el) return;
    const gang = (p ? p.s.gang : rd && rd.gang) || [];
    const inne = gang.filter((g) => g.inne).sort((a, b) => String(a.inne).localeCompare(String(b.inne)));
    const html = inne.map((g, i) => {
      // din tas alltid i handen, de andras när du ser deras tips
      const du = Boolean(p && p.vem === g.id);
      const ta = du || Boolean(p && p.se.includes(g.id));
      const label = du ? `Din kupong (${g.id}), inlämnad${p.andra ? ' – ändra' : ''}` : ta ? `${g.id}:s kupong, inlämnad` : `${g.id}:s kupong, inlämnad – syns när du har lämnat in`;
      return `<a class="rum-flat rum-bak rum-sak" ${KNAPP} data-nav="kupong" data-vem="${esc(g.id)}" data-i="${i}"${ta ? ' data-ta' : ''}` +
        ` style="transform: ${restAt(slot(i))}" aria-label="${esc(label)}"${ta ? '' : ` title="${esc(label)}"`}>${backHtml(g.id, gang.findIndex((x) => x.id === g.id), (p && p.s.id) || (rd && rd.id))}</a>`;
    }).join('');
    if (el.dataset.html !== html) {
      el.innerHTML = html;
      el.dataset.html = html;
    }
    for (const a of el.children) a.style.visibility = R.kup && R.kup.vem === a.dataset.vem ? 'hidden' : '';
  }

  // Skårtavlan: Tipsligan, säsongens ställning i gänget – samma poäng som
  // ställningen i Olympen (kampRounds i kampen.js, med omgången som pågår),
  // lika placering vid lika poäng och antal rätt. Namnen som överallt
  // (Tippoang.kallas: efternamnet, Dogge för Johansson). Före första omgången
  // står bara namnen där, och den som inte har
  // tippat än (Hasse Backe före sin första omgång) står sist utan poäng.
  // En plastbokstav per tecken, var och en lite sned i sitt spår (samma frö
  // varje gång, så att inget flyttar sig när tavlan fylls om). Lådan har
  // fyra O – sedan får det bli nollor.
  const tavelnamn = (p) => Tippoang.kallas(p);
  function liga() {
    const rounds = typeof kampRounds === 'function' ? kampRounds().list : [];
    const people = typeof Tippoang !== 'undefined' ? Tippoang.season(rounds).people : [];
    if (people.length) {
      let rank = 0;
      let prev = null;
      const rader = people.map((p, i) => {
        const key = Tippoang.key(p);
        if (key !== prev) { rank = i + 1; prev = key; }
        return { name: tavelnamn(p), rank, pts: tpPts(p.pts) };
      });
      const utan = typeof kampGang === 'function' ? kampGang(rounds).filter((g) => !people.some((p) => p.id === g.id)) : [];
      return [...rader, ...utan.map((g) => ({ name: tavelnamn(g), rank: people.length + 1 }))];
    }
    return (typeof kampGang === 'function' ? kampGang(rounds) : []).map((g) => ({ name: tavelnamn(g) }));
  }
  function skarHtml(rows) {
    const R0 = rng(31);
    let o = 4;
    const ch = (c) => {
      if (c === ' ') return '<b class="sp"></b>';
      if (c === 'O' && o-- <= 0) c = '0';
      return `<b style="transform: translateY(${r1((R0() - 0.5) * 0.4)}px) rotate(${r1((R0() - 0.5) * 3)}deg)">${esc(c)}</b>`;
    };
    const word = (t) => [...String(t).toUpperCase()].map(ch).join('');
    return `<span class="h${rows.length > 3 ? ' tat' : ''}">${word('Tipsligan')}</span>` +
      rows.slice(0, 4).map((x) => (x.rank
        ? `<span class="rad"><span>${word(`${x.rank}.`)}</span><span>${word(x.name)}</span><span>${x.pts ? word(x.pts) : ''}</span></span>`
        : `<span class="rad bara"><span>${word(x.name)}</span></span>`)).join('');
  }

  // Kupongerna hänger i buntar på fyra nålar: de fyra senaste överst, och bakom var och en den som är fyra omgångar
  // äldre, och så vidare (högst två syns, som kanter). sida: hur många gånger man har bläddrat bakåt (korkVand).
  // [vänster %, topp %, lutningen]: två och två, utan att en kupong skymmer en annans namn eller rätt
  const KORK = { pos: [[3, 4, -3], [51, 5.5, 2.5], [4, 50, 2], [51, 51.5, -2.5]], nal: ['#d42a1e', '#3d7bd9', '#e6c43a', '#3db37c'], ms: 480, steg: 55 };
  // hur kupongen på nål i lutar d led in i bunten
  const korkLut = (i, d) => KORK.pos[i][2] + (d ? (d % 2 ? 5 : -4) * (i % 2 ? -1 : 1) : 0);
  function corkHtml(list, sida = 0) {
    const pin = (c) => `<i class="nal" style="background:${c}"></i>`;
    if (!list.length) {
      return `<span class="rest" style="left:22%; top:18%">${pin('#d42a1e')}</span><span class="rest r2" style="left:58%; top:52%">${pin('#e6c43a')}</span>` +
        `<span class="lapp" style="left:12%; top:46%; transform: rotate(-4deg)">${pin('#3d7bd9')}<span class="kv">Dartkväll<br>tor 19.00</span></span>`;
    }
    const kup = (n, i, d) => {
      const [x, y] = KORK.pos[i];
      const { namn, rader, ratt } = korkFacit(list[n]);
      const ticks = rader.slice(0, 13).map((hit) => `<i class="${hit ? 'ok' : 'no'}"></i>`).join('');
      // (en kupong vars omgång finns tar fram omgångens protokoll i närbilden: korkProtokoll)
      const omg = d ? ' aria-hidden="true"' : list[n].r ? ` data-omg="${esc(list[n].r.id)}"` : '';
      // (kaffet sitter på kupongen, vilken nål den än hänger på: räknat från säsongens första)
      const kaffe = (list.length - 1 - n) % 5 === 3;
      return `<span class="kup${d ? ` und u${d}` : ''}${kaffe ? ' kaffe' : ''}" data-nal="${i}"${omg} style="left:${x}%; top:${y}%; --rot:${korkLut(i, d)}deg">` +
        `<span class="kt">${esc(namn)}</span><span class="tk">${ticks}</span><span class="rr">${esc(ratt)}</span></span>`;
    };
    // nålen sitter i tavlan, inte i kupongen: den är kvar när kupongen tas ner, och en utan kupong är bakom de andras
    const nal = (i) => `<i class="nal${sida * 4 + i < list.length ? ' fast' : ''}" style="left:${KORK.pos[i][0] + 23}%; top:calc(${KORK.pos[i][1]}% - 1px); background:${KORK.nal[i]}"></i>`;
    return KORK.pos.map((p, i) => nal(i)).join('') + KORK.pos.map((p, i) => {
      let ut = '';
      for (let d = 2, n = sida * 4 + i; d >= 0; d -= 1) if (n + d * 4 < list.length) ut += kup(n + d * 4, i, d);
      return ut;
    }).join('');
  }
  // Tavlan som den hänger nu, om det har ändrats (fill, korkVand). → kupongerna på den
  function korkRita() {
    const e = document.getElementById('rum-kork');
    const lista = korkTavla();
    R.korkSida = Math.max(0, Math.min(R.korkSida || 0, Math.ceil(lista.length / 4) - 1));
    const html = corkHtml(lista, R.korkSida);
    if (e && e.skrivet !== html) {
      e.skrivet = html;
      e.innerHTML = html;
    }
    korkFot(lista);
    return lista;
  }
  // Pilarna under tavlan nära, som under protokollet: bara åt det håll där det hänger fler.
  function korkFot(lista) {
    const [bak, fram] = R.sak === 'kork' ? document.querySelectorAll('#rum-sakfot [data-kork]') : [];
    if (!fram) return;
    bak.disabled = (R.korkSida + 1) * 4 >= lista.length;
    fram.disabled = !R.korkSida;
  }
  // Bläddrar i buntarna: steg −1 är de fyra omgångarna före, 1 de fyra efter (till: en viss sida). Bakåt svänger de
  // översta undan kring nålen och faller, och de bakom rätar upp sig; framåt kommer de nyare upp samma väg. Ett
  // tryck till medan de rör sig går vidare direkt.
  function korkVand(steg, till = null, nu = false) {
    const e = document.getElementById('rum-kork');
    if (!e) return;
    if (R.korkSlut) R.korkSlut();
    const fran = R.korkSida || 0;
    const TOPP = '.kup:not(.und, .far)';
    const forr = [...e.querySelectorAll(TOPP)];
    const nalar = [...e.querySelectorAll('.nal.fast')];
    R.korkSida = till == null ? fran - steg : till;
    korkRita();
    const bak = R.korkSida > fran;
    if (R.korkSida === fran || nu || calm()) return;
    // de som faller eller kommer upp hänger så länge i ett eget lager längst fram (ramen i 3D ligger över tavlan),
    // med sina nålar
    const a = e.parentElement;
    const lager = document.createElement('div');
    lager.className = 'rum-hv kork-fram';
    lager.setAttribute('aria-hidden', 'true');
    lager.innerHTML = '<span class="rum-kork"><span class="rum-kork-in"></span></span>';
    lager.firstChild.style.cssText = a.style.cssText;
    const fram = lager.firstChild.firstChild;
    const kopia = (k) => {
      const c = k.cloneNode(true);
      c.classList.remove('nere');
      delete c.dataset.omg;
      return c;
    };
    const over = bak ? forr : [...e.querySelectorAll(TOPP)];
    const i = (k) => Number(k.dataset.nal);
    const falla = over.map(kopia);
    fram.append(...falla, ...(bak ? nalar : [...e.querySelectorAll('.nal.fast')]).map((n) => n.cloneNode()));
    a.closest('.rum-pl').append(lager);
    const rot = (r, x = 0, y = 0) => `translate(${x}%, ${y}%) rotate(${r1(r)}deg)`;
    // framåt: de som hängde överst ligger kvar under de nyare tills de hänger där, och lutar sig bakom dem
    const under = bak ? [] : forr.map(kopia);
    for (const c of under) {
      c.classList.add('far');
      e.insertBefore(c, e.querySelector(`${TOPP}[data-nal="${i(c)}"]`));
    }
    if (!bak) for (const k of over) k.style.visibility = 'hidden';
    R.korkSlut = () => {
      R.korkSlut = null;
      lager.remove();
      for (const c of under) c.remove();
      for (const k of over) k.style.visibility = '';
    };
    const slut = R.korkSlut;
    const gar = falla.map((k) => {
      const ut = i(k) % 2 ? -1 : 1;
      const r = korkLut(i(k), 0);
      const tid = { duration: KORK.ms, delay: (bak ? i(k) : 3 - i(k)) * KORK.steg, fill: 'both', direction: bak ? 'normal' : 'reverse' };
      // (under sin nål tills den har lossnat, sedan framför nålarna den faller förbi; för sig, så att rörelsen går på
      // grafikkortet)
      k.animate([{ zIndex: 2 }, { offset: 0.4, zIndex: 2 }, { offset: 0.4, zIndex: 4 }, { zIndex: 4 }], tid);
      return k.animate([
        { offset: 0, opacity: 1, transform: rot(r), easing: 'cubic-bezier(0.4, 0, 0.7, 0.6)' },
        { offset: 0.4, opacity: 1, transform: rot(r + ut * 15, 0, 3), easing: 'cubic-bezier(0.4, 0.2, 0.9, 0.8)' },
        { offset: 0.75, opacity: 1, transform: rot(r + ut * 24, ut * -5, 46), easing: 'linear' },
        { offset: 1, opacity: 0, transform: rot(r + ut * 30, ut * -8, 95) },
      ], tid);
    });
    for (const c of under) {
      gar.push(c.animate([{ transform: rot(korkLut(i(c), 0)) }, { transform: rot(korkLut(i(c), 1)) }],
        { duration: 320, delay: 160 + (3 - i(c)) * KORK.steg, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'both' }));
    }
    // bakåt: de som hängde bakom rätar upp sig, ett led fram
    if (bak) {
      for (const k of e.querySelectorAll('.kup')) {
        const d = k.matches('.u2') ? 2 : k.matches('.u1') ? 1 : 0;
        if (d < 2) k.animate([{ transform: rot(korkLut(i(k), d + 1)) }, { transform: rot(korkLut(i(k), d)) }], { duration: 320, delay: 120 + i(k) * KORK.steg, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'backwards' });
      }
    }
    Promise.all(gar.map((x) => x.finished)).then(() => { if (R.korkSlut === slut) slut(); }, () => {});
  }
  // Det som hänger på korktavlan: säsongens färdigspelade omgångar (korkLista), också de som gänget inte sparade
  // någon gemensam kupong för, och kupongerna utan omgång, den senaste först. → [{ r: omgången eller null, c: kupongen eller null }]
  function korkTavla() {
    const lista = korkLista();
    const med = new Set(lista.map((x) => x.c));
    for (const c of R.old || []) if (c.n && !med.has(c) && !(window.Historik && Historik.hidden(c))) lista.push({ r: null, c });
    const dag = ({ r, c }) => String((r && r.from) || c.date || '');
    return lista.sort((a, b) => dag(b).localeCompare(dag(a)));
  }
  // Rättningen på kupongen: gängets gemensamma, och i en omgång utan en sådan den som vann omgången, med namnet
  // före siffran. → { namn, rader: [satt den?], ratt: '9 rätt' eller 'Dogge 11' }
  function korkFacit({ r, c }) {
    const namn = (c && c.name) || (r && r.name) || 'Kupong';
    if (c) return { namn, rader: (c.rows || []).map((x) => Boolean(x.hit)), ratt: `${c.ok} rätt` };
    const med = (r.people || []).filter((p) => !p.none);
    const b = med.find((p) => p.award === 'best') || med[0];
    if (!b) return { namn, rader: [], ratt: '' };
    return { namn, rader: r.matches.map((m) => Boolean(m.res && !m.off && String((m.tips && m.tips[b.id]) || '').includes(m.res))), ratt: `${tavelnamn(b)} ${b.ok}` };
  }
  // Omgången som en kupong på korktavlan gjordes ur (data/tippare.json): den med flest av kupongens matcher,
  // minst hälften av dem (som roundOf i src/history.js). Dolda resultat ger ingen. → omgången, eller null.
  function korkOmgang(c) {
    const ids = new Set((c.rows || []).map((r) => String(r.id || '')).filter(Boolean));
    let bast = null;
    let mest = 0;
    for (const r of (TP.season && TP.season.rounds) || []) {
      const n = (r.matches || []).filter((m) => ids.has(String(m.id))).length;
      if (n > mest) {
        mest = n;
        bast = r;
      }
    }
    if (!bast || mest * 2 < ids.size) return null;
    return typeof tpRoundHidden === 'function' && tpRoundHidden(bast) ? null : bast;
  }
  // Protokollen som går att bläddra mellan från korktavlan: säsongens omgångar (data/tippare.json), den senaste
  // först, var och en med gängets kupong om den finns – också de äldre än de fyra på tavlan. Dolda
  // resultat ger ingen. → [{ r: omgången, c: kupongen eller null }]
  function korkLista() {
    const par = new Map();
    for (const c of (R.old || []).filter((x) => x.n && !(window.Historik && Historik.hidden(x)))) {
      const r = korkOmgang(c);
      if (r && !par.has(r)) par.set(r, c);
    }
    return ((TP.season && TP.season.rounds) || [])
      .filter((r) => !(typeof tpRoundHidden === 'function' && tpRoundHidden(r)))
      .map((r) => ({ r, c: par.get(r) || null }));
  }
  // Protokollet för en omgång i listan: samma som på pulten om det är den omgången, annars räknat ur den frysta
  // omgången (RumBlock.fryst). Numret räknar gängets kuponger, så en omgång utan har inget. → sammanställningen, eller null.
  function korkSumma({ r, c }) {
    if (R.summa && R.summa.id === r.id) return R.summa;
    const ids = (c ? (c.rows || []).map((x) => x.id) : r.matches.map((m) => m.id)).filter(Boolean);
    return RumBlock.fryst({
      round: r, kupong: c, namn: (c && c.name) || r.name, nr: c && typeof couponNumber === 'function' ? couponNumber(ids) : null,
      info: (KP.data && KP.data.samtal && KP.data.samtal.gang) || [], kort: short,
      analyser: analyserData ? analyserData.per : null,
    });
  }
  // Kupongen som hänger på korktavlan för en omgång i listan, eller null.
  const korkLapp = (x) => (x && x.r ? R.el.querySelector(`.rum-hv > .rum-kork .kup[data-omg="${CSS.escape(x.r.id)}"]`) : null);
  // Protokollet för kupongen på korktavlan, och ←/→ till omgången före och efter (bladdra). Hasses spalt
  // kommer ur analyserna, som hämtas först. → om det togs fram.
  function korkProtokoll(lapp) {
    const lista = window.RumBlock && RumBlock.fryst ? korkLista() : [];
    const i = lista.findIndex((x) => x.r.id === lapp.dataset.omg);
    if (i < 0) return false;
    const fram = () => {
      if (R.sak !== 'kork' || R.protokoll || !lapp.isConnected) return;
      const sum = korkSumma(lista[i]);
      if (sum) protokollet(true, false, { sum, lapp, kork: { lista, i } });
    };
    Promise.all([analyserData || typeof loadAnalyser !== 'function' ? null : loadAnalyser(), RumUtvardering.hamta()]).then(fram, fram);
    return true;
  }

  // Allt som hämtas: omgången, säsongens omgångar och kupongerna.
  async function load() {
    // (gick matcherna inte att hämta försöker varje omgång igen, R.poll)
    if (!state.all && state.matchesForsokt) {
      state.matchesForsokt = false;
      await loadMatches();
    }
    await Promise.all([whenMatches(), loadCoupons()]);
    await Promise.all([
      typeof tpLoad === 'function' ? tpLoad() : null,
      // omgången som kupongen på pulten och högen visar (samtal.js)
      window.Samtal && Samtal.load ? Samtal.load() : null,
      typeof tpLoadSeason === 'function' && !TP.season ? tpLoadSeason() : null,
      window.Historik ? Historik.coupons().then((l) => { R.old = l; }) : null,
    ]);
    fill();
  }

  function fill() {
    if (!R.el) return;
    const t = Date.now();
    const rd = round();
    const rows = rd ? roundRows(rd, t) : [];
    R.rows = rows;
    // (mot det som skrevs sist: innerHTML ger tillbaka <path …></path> där
    // kupongen skrev <path …/>, så den skrevs annars om vid varje fill)
    const set = (id, html) => {
      const e = document.getElementById(id);
      if (e && e.skrivet !== html) {
        e.skrivet = html;
        e.innerHTML = html;
      }
    };
    // tv:n: Stryktipsets ordning (spel) om omgången är Stryktipset, och next
    // mellan omgångarna, när raderna bara är de närmaste matcherna
    if (R.tv) R.tv.fill(rows, { spel: rd && rd.spel ? rd.ids : null, next: Boolean(rd && rd.next), tips: tvTips(rd, t) });
    if (R.reg) R.reg.fill(rows.map((x) => x.m), (state.all && state.all.matches) || []);
    // videon: förra omgången och nästa ur rd och kupongerna som har spelats
    if (R.video) R.video.fill((state.all && state.all.matches) || [], { rd, old: [...(R.old || []), ...(typeof allCoupons === 'function' ? allCoupons() : [])] });
    const p = pult(rd);
    summera(rd, p, t);
    // har du lämnat in ligger din kupong i högen, och på pulten en ny – eller
    // gängets kupong, när du ser de andras tips (uppgörelsen)
    set('rum-kupong', couponHtml(rd, rows, p && p.gang ? view(p, 'gang') : p && !p.inne ? view(p, 'fyll') : null));
    tidningPult();
    // (Helgarderats nummer, högst var femte minut: omslaget står i det)
    hamtaTidning();
    levande();
    // Svenska folket: på gängets kupong, och i poängen, så när någon match har spelats räknas protokollet
    // och Tipsligans tavla om när de har kommit
    const spel = (p && p.gang && p.s.spel) || (TP.round && TP.round.visas && TP.round.spel);
    if (spel && window.Folket) {
      Folket.hamta(spel).then((ny) => {
        if (!ny || !R.on) return;
        if (rows.some((x) => x.g && x.g.res != null)) fill();
        else levande();
      });
    }
    const pa = document.getElementById('rum-kupong');
    if (pa) {
      pa.setAttribute('aria-label', R.summa ? 'Protokollet' : 'Kupong');
      if (pa.title) pa.title = `${R.summa ? 'Protokollet' : 'Kupongen'} · K`;
    }
    pile(rd, p);
    // gänget vid barbordet: den som inte har lämnat in sitter med kupongen
    R.vem = vemInne(rd, rows, t, p);
    if (R.fig && R.fig.inne) R.fig.inne(R.vem, now());
    gangTv(rd, rows, t, p);
    // bredvid kupongen står bara pingklockan, till uppgörelsen – inga ord som
    // säger vad man ska göra: kupongen och protokollet tas med ett klick på dem
    const tag = document.getElementById('rum-tag');
    if (tag) tag.hidden = !(p && p.klocka && !R.summa);
    set('rum-skar', skarHtml(liga()));
    const seen = ((TP.season && TP.season.rounds) || []).filter((r) => typeof tpRoundHidden !== 'function' || !tpRoundHidden(r));
    // dagen efter: hur det gick i den senaste kupongen (rum-folk.js)
    if (window.RumFolk) RumFolk.fyll(R.old, seen);
    korkRita();
    const vinnare = seen.slice().sort((a, b) => String(a.from).localeCompare(String(b.from)))
      .flatMap((r) => (r.people || []).filter((p) => p.award === 'best').map((p) => p.id));
    const hy = document.getElementById('rum-hyllor');
    const hs = pokalHtml(vinnare);
    if (hy && R.hy !== hs) { hy.innerHTML = hs; R.hy = hs; }
    // oraklet som regerar, med hela efternamnet på skylten; scenen ritas om
    // bara när oraklet byts, så att strålarna inte börjar om
    const { best } = Kronan.holders(seen);
    const scene = Kronan.scene('orakel', best, 'ram');
    const bild = document.getElementById('rum-ram-bild');
    if (bild && R.ram !== scene) { bild.innerHTML = scene; R.ram = scene; }
    // namnet står på mässingsskylten (rum-inredning.js)
    R.ramNamn = Kronan.names(best);
    if (R.inr) R.inr.namn(R.ramNamn);
  }

  // Vem som har lämnat in, för figurerna (rum-3d.js): bara en omgång som inte
  // har börjat väntar på någon, och din egen inlämning på pulten räknas
  // direkt. ?rum-vantar=DL,DT låter dem vänta ändå (och ?rum-tittar inte).
  function vemInne(rd, rows, t, p) {
    const open = !R.q.has('rum-tittar') && rd && !rd.next && rows.length && Math.min(...rows.map((x) => Date.parse(x.m.kickoff))) > t;
    const vem = {};
    for (const g of (rd && rd.gang) || []) vem[g.id.toLowerCase()] = !open || Boolean(g.inne) || Boolean(p && p.inne && p.vem === g.id);
    for (const id of (R.q.get('rum-vantar') || '').split(',')) if (id.trim()) vem[id.trim().toLowerCase()] = false;
    return vem;
  }

  // Gänget och matcherna (rum-3d.js): tv:n när någon match pågår (också med
  // dolda resultat), nag när omgången väntar på någon – från ett dygn före
  // spelstoppet och 1 den sista timmen – och ett mål när ställningen ändras
  // medan rummet står öppet: för var och en om det gick åt rätt håll (malHall),
  // efter ens eget tips när det syns (annars gängets kupong). Dolda resultat ger inga mål.
  // Följer tv:n med (rum-bild.js) står bara armen kvar på väggen: då tittar gänget inte dit, och inget blått ljus
  // faller på dem (borta, rum-3d.js).
  function gangLage() {
    const borta = Boolean(R.tv && R.tv.med());
    return { ...R.lage, tv: R.lage.tv && !borta, borta };
  }
  function gangTv(rd, rows, t, p) {
    const q = R.q;
    const soon = (x) => t - x.g.kick < 2.5 * 3600000;
    const tv = q.has('rum-tittar') || q.has('rum-nerv') || rows.some((x) => x.g.state === 'live' || ((x.g.state === 'started' || (x.g.state === 'hidden' && !x.g.over)) && soon(x)));
    const first = rows.length ? Math.min(...rows.map((x) => Date.parse(x.m.kickoff))) : 0;
    const h = q.has('rum-stopp') ? parseFloat(q.get('rum-stopp')) : (first - t) / 3600000;
    const nag = !rd || rd.next || !(h > 0) || h > 24 ? 0 : h <= 1 ? 1 : 0.25 + (0.6 * (24 - h)) / 23;
    // nästa avspark (timmar), för korstecknet (rum-3d.js); ?rum-stopp också här
    const kvar = rows.map((x) => Date.parse(x.m.kickoff)).filter((k) => k > t);
    const avspark = q.has('rum-stopp') ? h : kvar.length ? (Math.min(...kvar) - t) / 3600000 : null;
    R.lage = { tv, nag, avspark };
    // och då lyser text-tv:n fullt på 377 också på håll (rum-tv.js)
    if (R.tv) R.tv.tittar(tv);
    // uret visar dagarna och de sista tolv timmarna till spelstoppet
    // (rum-inredning.js); ?rum-stopp räknas från urets tid
    R.stopp = rd && !rd.next && first ? (q.has('rum-stopp') ? (window.Vader ? Vader.nu().t : t) + h * 3600000 : first) : null;
    if (R.inr) R.inr.stopp(R.stopp);
    if (R.fig && R.fig.lage) R.fig.lage(gangLage(), now());
    // målen: ställningen mot förra gången (första gången inga)
    const s = p && p.s;
    const res = (sc) => SIGNS[signIdx(sc)];
    const gang = rd && rd.gang && rd.gang.length ? rd.gang : ['DL', 'DT', 'DJ'].map((id) => ({ id }));
    const was = R.ss || {};
    const nya = [];
    R.ss = {};
    // (ens eget tips när det syns, annars gängets kupong)
    const tecken = (g, x) => (s && s.tips && s.tips[g.id] ? s.tips[g.id].tecken[x.id] : p && p.inne && p.vem === g.id ? p.tecken[x.id] : null) || x.sign || '';
    for (const x of rows) {
      const w = was[x.id];
      // (ett sent mål kan komma i samma avläsning som slutsignalen)
      if (!x.g.score || (x.g.state !== 'live' && !(x.g.state === 'final' && w))) continue;
      const sc = x.g.score;
      if (x.g.state === 'live') R.ss[x.id] = sc;
      // (res saknas i förlängningen, som inte räknas)
      if (!w || x.g.res == null || (w.home === sc.home && w.away === sc.away)) continue;
      const dh = sc.home - w.home;
      const da = sc.away - w.away;
      // (ett mål som har dömts bort är inget att fira)
      if (dh < 0 || da < 0) continue;
      const vem = {};
      let slog = 0;
      for (const g of gang) {
        const sign = tecken(g, x);
        vem[g.id] = malHall(sign, w, sc);
        if (sign && sign.includes(res(sc)) && !sign.includes(res(w))) slog += 1;
      }
      const kort = (n) => BOARD[n] || short(n);
      const lag = dh && da ? `${kort(x.m.home)}-${kort(x.m.away)}` : kort(dh ? x.m.home : x.m.away);
      nya.push({ vem, slog, lag, res: `${sc.home}-${sc.away}`, firar: Object.values(vem).filter((k) => k > 0).length });
    }
    if (nya.length && R.fig && R.fig.mal) firaMal(nya);
    // humöret: hur det går för kupongen
    R.spel = spelLage(rd, rows, p);
    if (R.fig && R.fig.spel) R.fig.spel(R.spel, now());
    // nerverna: hur spänd var och en är av matcherna som pågår, och slutsignalen i en match man satt
    // spänd i (rum-3d.js, nerver och slut)
    const nv = nerverLage(rows, gang, tecken, R.spel.lage);
    R.nerv = nv.vem;
    if (R.fig && R.fig.nerver) R.fig.nerver(R.nerv, now());
    if (Object.keys(nv.slut).length && R.fig && R.fig.slut) R.fig.slut(nv.slut, now());
  }

  // Åt vilket håll ett mål gick för den som har tippat sign: 1 åt rätt håll – tecknet blev rätt, kom
  // närmare eller sitter säkrare (2–0 för den som har en etta) –, −1 när det blev fel och 0 annars, också
  // för den som har helgarderat. malKvar: hur många mål som vänder tecknet, minus när det är fel nu.
  function malKvar(sign, d) {
    if (!sign || sign.length >= 3) return 0;
    const ratt = (x) => sign.includes(x > 0 ? '1' : x < 0 ? '2' : 'X');
    const nu = ratt(d);
    let k = 1;
    while (k < 30 && ratt(d + k) === nu && ratt(d - k) === nu) k += 1;
    return nu ? k : -k;
  }
  function malHall(sign, fore, efter) {
    const a = malKvar(sign, fore.home - fore.away);
    const b = malKvar(sign, efter.home - efter.away);
    return b > a ? 1 : a > 0 && b < 0 ? -1 : 0;
  }
  // Målen sedan förra ställningen, ett i taget: de som någon firar först, och högst tre (när man kommer
  // tillbaka till rummet kan det ha blivit fler). Firar någon står målet på tv:n (mal i rum-tv.js), så att
  // man ser vad det gäller. Sången kommer bara när ett tecken blev rätt, och efter det sista målet.
  // { vem: { DL: 1, DT: 0, DJ: -1 }, slog: hur många tecken som blev rätt, firar: hur många som firar, lag, res }
  const MAL_PAUS = 8600;
  function firaMal(nya) {
    R.malKo = [...(R.malKo || []), ...nya].sort((a, b) => Number(b.firar > 0) - Number(a.firar > 0) || b.slog - a.slog).slice(0, 3);
    if (!R.malTid) nastaMal();
  }
  function nastaMal() {
    R.malTid = 0;
    const m = R.on && R.fig ? (R.malKo || []).shift() : null;
    if (!m) {
      R.malKo = [];
      return;
    }
    const tv = Boolean(m.firar && R.tv && R.tv.mal(m.lag, m.res));
    R.fig.mal(m.vem, now(), {}, { tv, sang: m.slog > 0 && !R.malKo.length });
    R.malTid = setTimeout(nastaMal, m.firar ? MAL_PAUS : MAL_PAUS / 2);
  }

  // Nerverna under matcherna (rum-3d.js, nerver): hur spänd var och en är, 0–1, av matcherna som
  // pågår – efter sitt eget tips, som målen. En match spänner när ett mål skulle vända tipset: mest
  // när tipset håller med uddamålet (eller krysset i en jämn match) och det lider mot slutet, nästan
  // lika mycket när ett mål skulle rädda det, lite med två mål emellan och inte alls med fler eller
  // med helgardering. Tidigt i matchen lite, i halvtidsvilan nästan inget. Flera matcher lägger sig på
  // den mest spända, de andra en fjärdedel var, och kupongen väger in: på gränsen (nästa fel tar
  // vinsten) mer, död mindre. Dolda resultat ger inga nerver (state hidden, ingen ställning).
  // slag: om det mest är att hålla undan (haller) eller att jaga ett mål (jagar). slut: när en match
  // som någon satt spänd i (minst 0,3) har blåsts av – 1 när tipset höll, −1 när det inte gjorde det;
  // inte första gången (när rummet öppnas).
  // ?rum-nerv=dl:0.9,dt:0.4:jagar,dj:0.7 för bilder (och då står tv:n på).
  const NERV_MIN = /^(\d+)'(?:\+(\d+))?/;
  function matchNerv(sign, sc, clock) {
    if (!sign || sign.length >= 3 || !sc) return null;
    const res = (d) => (d > 0 ? '1' : d < 0 ? '2' : 'X');
    const d = sc.home - sc.away;
    const hit = sign.includes(res(d));
    // hur många mål som vänder tipset, åt något håll
    let mal = 0;
    for (let k = 1; k <= 2 && !mal; k++) if (sign.includes(res(d + k)) !== hit || sign.includes(res(d - k)) !== hit) mal = k;
    if (!mal) return null;
    const c = String(clock || '');
    const m = NERV_MIN.exec(c);
    const sent = sm(52, 90, m ? Number(m[1]) + Number(m[2] || 0) : 45);
    let v = mal === 1 ? (hit ? 0.15 + 0.85 * sent : 0.12 + 0.68 * sent) : (hit ? 0.12 * (1 - 0.7 * sent) : 0.1 * (1 - sent));
    if (/^HT\b/i.test(c)) v *= 0.3;
    return { v, haller: hit };
  }
  function nerverLage(rows, gang, tecken, lage) {
    const q = R.q;
    if (q.has('rum-nerv')) {
      const vem = {};
      for (const x of (q.get('rum-nerv') || '').split(',')) {
        const r = /^(\w+):([\d.]+)(?::(haller|jagar))?$/.exec(x.trim());
        if (r) vem[r[1].toLowerCase()] = { v: Math.min(1, Number(r[2])), slag: r[3] || 'haller' };
      }
      return { vem, slut: {} };
    }
    const vikt = lage === 'nerv' ? 1.2 : lage === 'deppig' ? 0.55 : lage === 'glad' ? 0.9 : 1;
    const vem = {};
    const nu = {};
    for (const g of gang) {
      const v = [];
      let haller = 0;
      let jagar = 0;
      for (const x of rows) {
        if (x.g.state !== 'live' || !x.g.score) continue;
        const n = matchNerv(tecken(g, x), x.g.score, x.g.clock);
        if (!n || n.v < 0.01) continue;
        v.push(n.v);
        (nu[x.id] || (nu[x.id] = {}))[g.id] = n.v;
        if (n.haller) haller = Math.max(haller, n.v);
        else jagar = Math.max(jagar, n.v);
      }
      if (!v.length) continue;
      v.sort((a, b) => b - a);
      const x = Math.min(1, (v[0] + 0.25 * v.slice(1).reduce((a, b) => a + b, 0)) * vikt);
      vem[g.id.toLowerCase()] = { v: Math.round(x * 100) / 100, slag: haller >= jagar ? 'haller' : 'jagar' };
    }
    // slutsignalen: en match som var spänd förra gången och nu är slut (och syns)
    const slut = {};
    for (const [id, fore] of Object.entries(R.nervM || {})) {
      const x = rows.find((y) => String(y.id) === id);
      if (!x || x.g.state !== 'final' || x.g.res == null) continue;
      for (const g of gang) {
        const sign = tecken(g, x);
        if (!(fore[g.id] >= 0.3) || !sign) continue;
        const k = g.id.toLowerCase();
        slut[k] = (slut[k] || 0) + (sign.includes(SIGNS[x.g.res]) ? 1 : -1);
      }
    }
    for (const k of Object.keys(slut)) if (!slut[k]) delete slut[k];
    R.nervM = nu;
    return { vem, slut };
  }

  // Hur det går för gängets kupong, för gängets humör (rum-3d.js, spel): bara
  // när resultaten syns och någon match på kupongen är avgjord (också en som
  // pågår, efter ställningen just nu). Kupongen tål tol fel – Stryktipset ger
  // pengar från tio rätt av tretton, alltså tre fel; en kortare kupong en
  // fjärdedel. Fler fel och den är död (deppig); lika många med matcher kvar
  // och nästa fel tar vinsten (nerv); när allt är spelat utan fler fel är det
  // vinst (glad). Däremellan efter hur den går mot modellen, med samma z som
  // betyget i historiken (src/history.js): glad från 0,5, nerv från −0,5.
  // rank: vem som leder omgången (1) och ligger sist (−1) på sina egna tips,
  // när allas tips syns och minst tre matcher är avgjorda. ansikte: hur glada
  // de ser ut när allt är spelat (rum-uttryck.js).
  // ?rum-humor=glad|nerv|deppig och ?rum-rank=dl:1,dj:-1 för bilder.
  function spelLage(rd, rows, p) {
    const q = R.q;
    if (q.has('rum-humor') || q.has('rum-rank')) {
      const rank = {};
      for (const x of (q.get('rum-rank') || '').split(',')) {
        const r = /^(\w+):(-?1)$/.exec(x.trim());
        if (r) rank[r[1].toLowerCase()] = Number(r[2]);
      }
      return { lage: q.get('rum-humor') || null, rank };
    }
    const out = { lage: null, rank: {} };
    if (!rd || rd.next) return out;
    const med = rows.filter((x) => x.sign && x.g.state !== 'off');
    const klar = med.filter((x) => x.g.res != null);
    if (klar.length) {
      const n = rows.filter((x) => x.sign).length;
      const tol = n >= 13 ? n - 10 : Math.floor(n / 4);
      const fel = klar.filter((x) => !x.g.hit).length;
      const kvar = med.length - klar.length;
      // modellens chans för tecknet, annars schablonen (45 % för ett tecken, 75 % för två)
      const pp = (x) => (x.g.p != null ? Math.min(1, x.g.p) : x.sign.length >= 3 ? 1 : x.sign.length === 2 ? 0.75 : 0.45);
      const vant = klar.reduce((a, x) => a + pp(x), 0);
      const z = (klar.length - fel - vant) / Math.sqrt(Math.max(0.5, klar.reduce((a, x) => a + pp(x) * (1 - pp(x)), 0)));
      out.lage = fel > tol ? 'deppig' : !kvar ? 'glad' : fel === tol ? 'nerv' : z >= 0.5 ? 'glad' : z <= -0.5 ? 'nerv' : null;
      // när allt är spelat: ansiktena som när kupongen kommer in i historiken
      // (betyget ur z, rum-folk.js ansikte), också innan den har gjort det
      const betyg = z >= 1.25 ? 5 : z >= 0.5 ? 4 : z >= -0.5 ? 3 : z >= -1.25 ? 2 : 1;
      if (!kvar && window.RumFolk) out.ansikte = RumFolk.ansikte(betyg, med.length, fel);
    }
    const s = p && p.s;
    const gang = rd.gang || [];
    const avg = rows.filter((x) => x.g.res != null);
    if (s && s.tips && gang.length > 1 && avg.length >= 3 && gang.every((g) => s.tips[g.id])) {
      const r = gang.map((g) => ({ k: g.id.toLowerCase(), n: avg.filter((x) => (s.tips[g.id].tecken[x.id] || '').includes(SIGNS[x.g.res])).length }));
      const hi = Math.max(...r.map((x) => x.n));
      const lo = Math.min(...r.map((x) => x.n));
      if (hi > lo) {
        const forst = r.filter((x) => x.n === hi);
        const sist = r.filter((x) => x.n === lo);
        if (forst.length === 1) out.rank[forst[0].k] = 1;
        if (sist.length === 1) out.rank[sist[0].k] = -1;
      }
    }
    return out;
  }

  // ?rum-mal=dl:1,dt:-1,dj:0: ett mål för bilder – vid tiden 0 med ?rum-t,
  // annars genast och sedan var femtonde sekund. En bokstav efter väljer
  // sättet (dl:1b: a som förut, b båda armarna upp eller händerna på huvudet,
  // c handen i bordet; rum-3d.js, malV).
  function provMal() {
    const v = R.q.get('rum-mal');
    if (!v || !R.fig || !R.fig.mal) return;
    const m = {};
    const satt = {};
    for (const x of v.split(',')) {
      const r = /^(\w+):(-?1|0)([abc])?$/.exec(x.trim());
      if (r) m[r[1]] = Number(r[2]);
      if (r && r[3]) satt[r[1]] = 'abc'.indexOf(r[3]);
    }
    const go = () => R.fig.mal(m, still() ? 0 : now(), satt);
    go();
    if (!still()) setInterval(() => { if (R.on) go(); }, 15000);
  }

  // ?rum-slut=dl:1,dj:-1: slutsignalen i en match man satt spänd i, för bilder (rum-3d.js, slut) – 1
  // när tipset höll, −1 när det inte gjorde det; vid tiden 0 med ?rum-t, annars genast och sedan var
  // femtonde sekund.
  function provSlut() {
    const v = R.q.get('rum-slut');
    if (!v || !R.fig || !R.fig.slut) return;
    const m = {};
    for (const x of v.split(',')) {
      const r = /^(\w+):(-?1)$/.exec(x.trim());
      if (r) m[r[1]] = Number(r[2]);
    }
    const go = () => R.fig.slut(m, still() ? 0 : now());
    go();
    if (!still()) setInterval(() => { if (R.on) go(); }, 15000);
  }

  // ?rum-akt=dl:kors,dj:dunk: ett påhitt för bilder (rum-3d.js, AKTER) – mitt
  // i det med ?rum-t (dl:skamt@6: sex sekunder in), annars om och om igen från
  // nu. Gängets påhitt (skamt, gral, titta, allsångerna, zen-stunderna) ges alla tre.
  function provAkt() {
    const v = R.q.get('rum-akt');
    if (!v || !R.fig || !R.fig.prova) return;
    for (const x of v.split(',')) {
      const [k, y] = x.split(':').map((z) => z.trim());
      const [namn, at] = (y || '').split('@');
      if (k && namn) R.fig.prova(k, namn, now() - (at ? Number(at) || 0 : still() ? 2.6 : 0));
    }
  }

  // ?rum-radio: radion på fönsterbänken är på (=4: sedan fyra sekunder, med ?rum-t; rum-3d.js).
  function provRadio() {
    if (R.q.has('rum-radio-lage') && window.RumRadio) RumRadio.prova(R.q.get('rum-radio-lage'));
    if (['radio', 'radiolapp'].includes(R.q.get('rum-sak'))) sak(R.q.get('rum-sak'), null);
    if (!R.q.has('rum-radio') || !R.fig || !R.fig.radio) return;
    R.fig.radio(true, now() - (Number(R.q.get('rum-radio')) || 0));
  }

  // ?rum-orsak=inne:dt: det som händer i rummet, för bilder (rum-3d.js, handelse) – inne:dt att DT lämnar in
  // (inne:dt:alla: och alla tre är inne, så att de skålar), vader:regn, vader:sno eller vader:aska att det börjar,
  // och radio:sport, radio:p4g, radio:talksport eller radio:p1 att stationen pratar. Vid tiden 0 med ?rum-t,
  // annars genast och sedan var tjugonde sekund (radion pratar hela tiden, med ?rum-t sedan sex sekunder).
  function provOrsak() {
    const v = R.q.get('rum-orsak');
    if (!v || !R.fig || !R.fig.orsak) return;
    const [namn, vem, alla] = v.split(':').map((y) => y.trim());
    if (namn === 'radio') { R.fig.radioPrat(vem, now() - (still() ? 6 : 0)); return; }
    const go = () => R.fig.orsak(namn, vem, still() ? 0 : now(), alla === 'alla');
    go();
    if (!still()) setInterval(() => { if (R.on) go(); }, 20000);
  }

  // Högtidens klockslag (rum-stunder.js): gänget gör stunden (rum-firande.js) och någon knackar på dörren.
  // ?rum-stund=grodor@6 och ?rum-besok=tomten@5: så många sekunder in med ?rum-t, annars om och om igen från nu.
  function stunder() {
    if (!window.RumStunder || !R.fig || !R.fig.stund || R.stunder) return;
    R.stunder = true;
    const fel = (err) => console.warn('Rummet: stunden kunde inte börja', err);
    const stund = (namn, inne, sen = 0) => R.fig.stund(namn, now, inne, { sen }).then((innan) => { if (inne == null) tvStund(namn, innan); }).catch(fel);
    const besok = (namn, inne) => besoka(namn, inne).catch(fel);
    const prov = [['stund', stund], ['besok', besok]].map(([k, f]) => [R.q.get(`rum-${k}`), f]).filter((x) => x[0]);
    if (prov.length) {
      for (const [v, f] of prov) {
        const [namn, inne] = v.split('@');
        if (still()) { R.stundKlar = f(namn, Number(inne) || 0).then(() => frame()); continue; }
        const go = () => { if (R.on) f(namn, null); };
        go();
        setInterval(go, 50000);
      }
      return;
    }
    if (calm()) return;
    RumStunder.mount({ nu: () => Vader.nu(), pa: () => Boolean(R.on && !document.hidden), stund: (n, sen) => stund(n, null, sen), besok: (n) => besok(n, null) });
  }
  // Det tv:n visar till stunden: nedräkningen på nyårsafton (innan: så långt det är kvar tills gänget börjar räkna
  // från tio) och årtalet, och ljuset klockan tre på julafton.
  function tvStund(namn, innan) {
    if (innan == null || !R.tv || !R.tv.hogtid || !['nedrakning', 'tolvslaget', 'tretiden'].includes(namn)) return;
    const om = (s, fn) => { if (s > -0.5) setTimeout(() => { if (R.on) fn(); }, Math.max(0, s * 1000)); };
    if (namn === 'tretiden') return om(Math.max(0, innan), () => R.tv.hogtid('ljus', null, 17000));
    const v = Vader.nu();
    for (let i = 0; i < 10 && namn === 'nedrakning'; i++) om(innan + i, () => R.tv.hogtid('rakna', 10 - i, 1500));
    om(Math.max(0, innan + 10), () => R.tv.hogtid('rakna', v.manad > 6 ? v.ar + 1 : v.ar, 15000));
  }
  // Någon knackar på (rum-besok.js): figurerna görs i ordning utom synhåll, gänget lägger undan kupongerna, och den
  // som kommer är vid dörren när de vänder sig om. Inte när grafiken redan har fullt upp (steg 3).
  async function besoka(namn, inne = null) {
    const bild = inne != null;
    if (!bild && (R.kval >= 3 || R.vilar || !syns(R.uteSyn))) return;
    R.besok = R.besok || import('./rum-besok.js').then((m) => m.besok(R.el, {
      pr: () => [1.3, 1, 0.8, 0.7][R.kval] * (LATT ? 0.85 : 1),
      takt: () => KVAL[R.kval].takt,
      pa: () => Boolean(R.on && !R.vilar && syns(R.uteSyn)),
      ljus: () => window.RumUte.light(R.vader || Vader.nu()),
    }));
    const B = await R.besok;
    if (!B.har(namn)) return;
    if (bild) {
      await B.bild(namn, inne);
      const knack = B.knack(namn);
      await R.fig.stund(namn, now, inne - knack, { smal: B.smal() });
      return;
    }
    if (!(await B.forbered(namn))) return;
    const knack = B.knack(namn);
    const innan = await R.fig.stund(namn, now, null, { minst: knack, smal: B.smal() });
    if (innan == null) return B.slut();
    await new Promise((r) => setTimeout(r, Math.max(0, innan - knack) * 1000));
    await B.kom(namn);
  }
  // Raketerna i fönstret på nyårsnatten (rum-raketer.js): duken finns bara då. Skenet faller på gänget bakifrån.
  function raketer(v) {
    const pa = Boolean(window.RumStunder && v && RumStunder.raketer(v) > 0) && (!calm() || still());
    if (pa && !R.raketer) {
      R.raketer = true;
      let sist = -1e9;
      let niva = 0;
      import('./rum-raketer.js').then((m) => {
        if (!R.raketer) return;
        R.raketer = m.raketer(R.el, {
          niva: () => {
            if (performance.now() - sist > 1000) { sist = performance.now(); niva = RumStunder.raketer(Vader.nu()); }
            return niva;
          },
          sken: (farg, s) => { if (R.fig && R.fig.small) R.fig.small(farg, s); },
          rad: LATT || R.kval >= 2 ? 0.6 : 0.9,
        });
        if (still()) frame();
      }).catch((err) => { R.raketer = null; console.warn('Rummet: inga raketer', err); });
    } else if (!pa && R.raketer && R.raketer.stang) {
      R.raketer.stang();
      R.raketer = null;
    }
  }

  // ?rum-lapp=dl:kinden:kolla@2: hur skylten hålls, för bilder (rum-3d.js, LAPP_HALL i rum-tecken.js).
  function provLapp() {
    const v = R.q.get('rum-lapp');
    if (!v || !R.fig || !R.fig.lappProva) return;
    for (const x of v.split(',')) {
      const [k, hall, g] = x.split(':').map((z) => z.trim());
      const [gor, at] = (g || '').split('@');
      if (k && hall) R.fig.lappProva(k, hall, gor, now() - (at ? Number(at) || 0 : 0));
    }
  }

  // ?rum-ga=dl: DL går iväg och kommer tillbaka (rum-3d.js, gaNu) – nu och
  // sedan var fyrtionde sekund, eller med ?rum-t så långt in (dl:5: fem sekunder).
  function provGa() {
    const v = R.q.get('rum-ga');
    if (!v || !R.fig || !R.fig.ga) return;
    const [k, l] = v.split(':').map((y) => y.trim());
    const go = () => R.fig.ga(k, now(), Number(l) || 0);
    go();
    if (!still()) setInterval(() => { if (R.on) go(); }, 40000);
  }

  // ---------- rörelsen ----------

  // Vridningen sätts som transform direkt på #rum-world, inte som
  // CSS-variabler: variabler ärvs av varje element i rummet, så Chrome
  // räknade om stilen för hela rummet och målade om allt i varje bildruta
  // medan musen rörde sig – och hann inte rita det, så att väggen, bänken
  // och pulten blinkade svart.
  const camT = (mx, my) => `translateZ(-330px) rotateX(${(-my * 2.6).toFixed(3)}deg) rotateY(${(mx * 4.5).toFixed(3)}deg) translateZ(330px)`;
  // Världens tre lager (build) vrids alltid lika: samma stil på alla tre, i
  // samma ögonblick, så att övergångarna går i takt – utom videohörnet medan
  // det är lyft ur rummet (R.lyftRak, rakHorn): då står det rakt mot en och
  // vrids för sig.
  const varldar = () => (R.lyftRak ? (R.varldar || []).filter((w, i) => i !== 1) : R.varldar || []);
  const stil = (s) => { for (const w of varldar()) Object.assign(w.style, s); };
  function setCam(mx, my) {
    const ws = varldar();
    if (!ws.length) return;
    // (direkt: glider världen efter musen slutar den, se folj och vrid)
    if (R.folj) {
      // (efter folj: hela vridningen i transform igen)
      if (R.folj.ax) stil({ transition: '', translate: '', rotate: '' });
      for (const w of ws) w.classList.remove('vrider');
      R.folj = null;
    }
    R.camVis = [mx, my];
    const t = camT(mx, my);
    // (samma som förra gången: inget att räkna om)
    if (t !== R.cam) stil({ transform: (R.cam = t) });
  }

  // Kameran efter musen i Chrome, när den är hemma: att sätta vridningen i
  // varje bild fick Chrome att räkna om alla rummets lager (~380) varje gång.
  // I stället får världen ett nytt mål högst var 100:e ms (FOLJ) och glider
  // dit själv med övergångar – medan en övergång pågår flyttar Chrome bara
  // lagren. Vridningen upp och ner står då i rotate och den åt sidorna i
  // transform (samma vridning som camT), så att de får var sin övergång med
  // var sin kurva (linear(), foljKurva): samma följning som bild för bild
  // (en bit av vägen mot musen, tidskonstanten TAU), med musens nya läge
  // inlagt jämnt över de följande 100 ms och med farten världen redan hade,
  // så att farten inte hoppar, inte heller när musen svänger. Förut gled
  // världen i jämn fart på 180 ms mot varje mål: farten ändrades i ryck tio
  // gånger i sekunden, och världen kom igång först en tiondels sekund efter
  // musen.
  // (En animering med nyckelbilder hade gett samma rörelse, men Chrome
  // räknar om lagren varje gång en sådan läggs om, en övergång bara ibland.)
  // Gänget och sakerna i 3D ritas med den vridning som syns (synlig).
  const FOLJ = 100;
  // 6 % av vägen per 1/30 sekund, som i kamera
  const TAU = 1000 / 30 / -Math.log(0.94);
  // en axel s ms in: världen följer ett mål som går från T0 (där målet låg
  // med den fart den hade) till T1 på FOLJ ms och sedan står still
  function bana(x, s) {
    const B = (x.T1 - x.T0) / FOLJ;
    const ramp = (u) => x.T0 + B * (u - TAU) + (x.x0 - x.T0 + B * TAU) * Math.exp(-u / TAU);
    if (s <= FOLJ) return ramp(Math.max(0, s));
    return x.T1 + (ramp(FOLJ) - x.T1) * Math.exp(-(s - FOLJ) / TAU);
  }
  // övergången för en axel: tills den är en tiotusendel från målet, med
  // punkterna i kurvan tätt medan målet flyttas och glesare ju närmare målet
  // (linjärt emellan: högst en tiondels bildpunkt fel)
  // (utan linear(), i Chromium före 113: jämn fart på 180 ms som förut)
  const LINEAR = window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)');
  function foljKurva(x) {
    if (!LINEAR) return '180ms linear';
    const d = x.T1 - x.x0;
    const ms = FOLJ + TAU * Math.log(Math.max(1, Math.abs(bana(x, FOLJ) - x.T1) / 1e-4));
    if (Math.abs(d) < 1e-6) return `${ms.toFixed(0)}ms`;
    const pts = [];
    for (let s = 0; s < ms; s += s < FOLJ ? 20 : Math.max(16, Math.min(250, TAU * 0.04 / Math.sqrt(Math.max(1e-6, Math.abs(bana(x, s) - x.T1)))))) {
      pts.push(`${((bana(x, s) - x.x0) / d).toFixed(5)} ${(s / ms * 100).toFixed(3)}%`);
    }
    pts.push('1 100%');
    return `${ms.toFixed(0)}ms linear(${pts.join(', ')})`;
  }
  const vridX = (my) => `x ${(-my * 2.6).toFixed(3)}deg`;
  const vridY = (mx) => `rotateY(${(mx * 4.5).toFixed(3)}deg) translateZ(330px)`;
  function folj(tx, ty) {
    const w = varldar()[0];
    if (!w) return;
    const nu = performance.now();
    const f = R.folj;
    if (f && f.ax && (nu - f.t < FOLJ || (f.ax[0].T1 === tx && f.ax[1].T1 === ty))) return;
    // från det som syns, med farten (per ms) världen har – eller hade, om
    // den följde musen bild för bild (efter en närbild)
    const a = synlig(nu);
    let v = [0, 0];
    if (f && f.ax) {
      const p = synlig(nu - 1);
      v = [a[0] - p[0], a[1] - p[1]];
    } else {
      if (Math.abs(a[0] - R.mx) + Math.abs(a[1] - R.my) < 0.02) v = [(R.tx - a[0]) / TAU, (R.ty - a[1]) / TAU];
      if (camT(tx, ty) === camT(...a) && !v[0] && !v[1]) return;
      // samma vridning, delad på rotate och transform (utan övergång)
      stil({ transition: 'none', translate: '0 0 -330px', rotate: vridX(a[1]), transform: vridY(a[0]) });
      R.cam = null;
      void getComputedStyle(w).transform;
    }
    const ax = [tx, ty].map((T1, i) => ({ x0: a[i], T0: a[i] + TAU * v[i], T1 }));
    R.folj = { t: nu, ax };
    stil({ transition: `rotate ${foljKurva(ax[1])}, transform ${foljKurva(ax[0])}`, rotate: vridX(ty), transform: vridY(tx) });
  }
  function synlig(nu = performance.now()) {
    const f = R.folj;
    if (!f) return R.camVis || [R.mx, R.my];
    if (f.ax) return f.ax.map((x) => bana(x, nu - f.t));
    const p = f.e(Math.min(1, (nu - f.t) / f.ms));
    return [f.a[0] + (f.b[0] - f.a[0]) * p, f.a[1] + (f.b[1] - f.a[1]) * p];
  }

  // Kameran går fram till tv:n, videon eller datorn,
  // eller tillbaka: i Chrome vrids världen dit på samma tid och med samma
  // kurva som kameran glider (.vrider i rum.css, som .glid) i stället för en
  // bit i varje bildruta. Varje ny vinkel räknade om alla rummets lager, och
  // medan kameran gled hann Chrome då bara rita det som vreds – tv:n, tavlan
  // och gänget – i varannan eller var tredje bildruta. I Safari kostar
  // vridningen lite (och kameran börjar där när en bildruta har gått fort,
  // sedan), så där vrids den som förut.
  const kurva = (x1, y1, x2, y2) => {
    const b = (p, q, s) => 3 * p * s * (1 - s) ** 2 + 3 * q * s * s * (1 - s) + s ** 3;
    return (x) => {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2;
        if (b(x1, x2, m) < x) lo = m;
        else hi = m;
      }
      return b(y1, y2, (lo + hi) / 2);
    };
  };
  const GLID = { ms: 600, e: kurva(0.3, 0, 0.2, 1) };
  const vrids = () => !calm() && R.el.classList.contains('chromium');
  function vrid(mx, my, fran = synlig()) {
    const w = varldar()[0];
    if (!w || !vrids()) return setCam(R.mx, R.my);
    const nu = performance.now();
    // Från en närbild, där rummet står precis rakt, börjar vridningen en
    // tusendel snett (syns inte). Rakt räknar Chrome ut lagrens skärpa exakt
    // – nära tv:n är väggarna tre gånger så skarpa som hemma – och när
    // kameran började gå tillbaka behöll den den skärpan, krympt så att
    // lagren rymdes, och ritade allt som kom i bild i den och sedan allt en
    // gång till i hemmets skärpa när kameran stannade. Lutar rummet det minsta
    // i perspektivet tar den hemmets skärpa direkt.
    if (!fran[0] && !fran[1]) fran = [0.001, 0.001];
    // (från det som syns: stilen räknas om först, så att övergången börjar där)
    setCam(...fran);
    void w.offsetWidth;
    R.mx = mx;
    R.my = my;
    const f = (R.folj = { t: nu, a: fran, b: [mx, my], ...GLID });
    for (const v of varldar()) v.classList.add('vrider');
    stil({ transform: (R.cam = camT(mx, my)) });
    // (är videohörnet på väg hem, landar det i den nya vinkeln)
    rakMal();
    R.camVis = [mx, my];
    setTimeout(() => {
      if (R.folj !== f) return;
      for (const v of varldar()) v.classList.remove('vrider');
      R.folj = null;
    }, GLID.ms + 50);
  }
  // Tillbaka hem: världen vrids mot musen medan kameran glider, i stället för
  // en bit i varje bildruta när musen rör sig. hemVrid är dit (i Chrome), så
  // att datorn kan mäta var den ska landa.
  const hemVrid = () => (vrids() && R.pek === 'mouse' && R.mus ? R.mus : null);
  function vridHem(fran) {
    const m = hemVrid();
    if (!m) return;
    [R.tx, R.ty] = m;
    vrid(R.tx, R.ty, fran);
  }

  // Neonen glappar ibland: tider ur klockan, så att stillbilderna blir samma.
  function neonOn(t) {
    const p = t % 23;
    if (p > 6.2 && p < 7.1) return Math.sin(p * 61) > -0.2;
    if (p > 15.0 && p < 15.35) return Math.sin(p * 97) > 0.3;
    return true;
  }

  function dust(t) {
    const c = document.getElementById('rum-damm');
    if (!c) return;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const R0 = rng(9);
    for (let i = 0; i < 46; i++) {
      const x0 = R0() * 800;
      const y0 = R0() * 500;
      const sp = 3 + R0() * 6;
      const x = (x0 + Math.sin(t * 0.13 + i) * 14 + t * sp * 0.6) % 800;
      const y = (y0 + Math.sin(t * 0.21 + i * 2.1) * 10 + t * sp * 0.25) % 500;
      const light = Math.max(0, 1 - Math.hypot(x - 330, (y - 30) * 1.5) / 420);
      g.globalAlpha = (0.15 + R0() * 0.35) * light;
      g.fillStyle = '#fff5e0';
      g.beginPath();
      g.arc(x, y, 0.6 + R0() * 1.1, 0, 7);
      g.fill();
    }
  }

  // Kameran efter musen (eller efter var i rummet man står med fingret),
  // dt millisekunder sedan förra gången. Den följer i varje bildruta
  // (loop), så att vridningen flyter också på skärmar med 60 eller 120
  // bilder i sekunden – att vrida världen ritar inte om något – medan gänget
  // och sakerna i 3D ritas 30 gånger i sekunden (frame). När datorn inte
  // hinner med följer den gänget i stället (KVAL).
  function kamera(dt) {
    // med fingret vrids kameran efter var i rummet man står (pan)
    if (R.pek !== 'mouse' && !nara()) {
      if (R.k * W - innerWidth > 1) R.tx = Math.max(-1, Math.min(1, (R.px - (R.pxHem === undefined ? 0.5 : R.pxHem)) * 2));
      R.ty = R.k * H - innerHeight > 1 ? Math.max(-1, Math.min(1, (R.py - (R.pyHem ?? 0.5)) * 2)) : -0.25;
    }
    // (världen glider själv dit vrid satte den)
    if (R.folj && R.folj.e) {
      R.borta = performance.now();
      R.bildVis = false;
      return;
    }
    // (medan videohörnet är lyft ur rummet står rummet still, rakHorn)
    if (!still() && !R.lyftRak) {
      // lika fort som när den gick 6 % av vägen (12 med kupongen i handen) 30 gånger i sekunden
      const f = 1 - (1 - (R.kup ? 0.12 : 0.06)) ** (dt / (1000 / 30));
      R.mx += (R.tx - R.mx) * f;
      R.my += (R.ty - R.my) * f;
    }
    // (inte förrän kameran har glidit hem från en närbild: medan världen
    // glider behåller Chrome lagrens upplösning, och den ska bli hemmets)
    const hemma = R.el.classList.contains('chromium') && !calm() && !nara() && !R.lyftRak && !R.el.classList.contains('sak-nara');
    if (!hemma) R.borta = performance.now();
    R.bildVis = !(hemma && performance.now() - (R.borta || 0) > 1000);
    if (R.bildVis) setCam(R.mx, R.my);
    else folj(R.tx, R.ty);
  }

  // ms: bildrutans tid (loop). Gänget ställs efter den och inte efter klockan när det råkar bli dess tur, så att
  // stegen mellan bilderna är lika långa också när huvudtråden har mycket att göra. bara: bara gänget (ror i KVAL).
  function frame(dt = 1000 / 30, ms = null, bara = false) {
    const t = ms === null || still() ? now() : Math.max(R.tGang || 0, (ms - R.t0) / 1000);
    R.tGang = t;
    if (!bara) kamera(dt);
    // (nära videon i telefonen syns inget av det här, lattVideo; rummet ur skärpan står still, urFokus;
    // och bakom draperiet när videon är framme, R.vbak i zoomVideo)
    if (R.vlatt || R.stilla || R.vbak === 'still') return;
    const on = neonOn(t);
    if (on !== R.neon) {
      R.neon = on;
      // på neonen och dess sken, inte på hela rummet: en klass på .rum
      // räknade om stilen för alla element i rummet varje gång den glappade
      for (const e of R.el.querySelectorAll('.rum-neon, .rum-neonhalo, .rum-neonglow')) e.classList.toggle('av', !on);
    }
    const gang = () => {
      const [vx, vy] = synlig();
      if (R.fig && syns(R.gang)) R.fig.draw(t, vx, vy, on);
    };
    const saker = () => {
      const [vx, vy] = synlig();
      if (R.saker) R.saker.draw(t, vx, vy, R.rows, R.old, syns(R.sakDuk));
      if (R.inr) R.inr.draw();
    };
    const ute = () => {
      const damm = document.getElementById('rum-damm');
      if ((!calm() || still()) && syns(damm) && !damm.hidden) dust(t);
      // (ställningarna på gatan; var figurerna är räknas i varje bildruta, gatan i loop)
      if (!calm()) uteTakt();
      if (R.raketer && R.raketer.rita && syns(R.uteSyn)) R.raketer.rita(t);
    };
    // I Safari väntar bildrutan på att grafiken ska hinna rita klart det som
    // har ritats i 3D, så i en telefon blev var tredje bildruta för lång – det
    // man såg som hack när man drog med fingret eller kameran glider. Där
    // ritas gänget, sakerna och gatan i stället var och en för sig, en i varje
    // bildruta, direkt efter att bildrutan är klar (efterBild): då hinner de
    // ritas färdigt till nästa, och ingen bildruta får allt på en gång. (I
    // telefonen också i Chrome: fingret får inte vänta på att allt ritas.)
    // Sakerna och gatan turas om, så att de ritas i halva takten och var tredje
    // bildruta är tom: Chrome räknar om stilen i varje bildruta där något ritas.
    // I telefonen är gatan en enda duk (gatduk i rum-ute.js) vars ställningar ritas tillsammans med
    // gänget: varje duk som ändras är en bildruta som grafikkortet måste rita hela rummet i, så det som
    // kan komma i samma bildruta gör det. Sakerna rör sig minst och ritas varannan gång. (Var figurerna
    // på gatan är läggs ut i varje bildruta medan något far förbi, gatan i loop.)
    if (bara) {
      if (!(WEBKIT || LATT)) gang();
      else if (R.ko.length < 2) R.ko.push(gang);
    } else if ((WEBKIT || LATT) && !calm()) {
      while (R.ko.length) R.ko.shift()();
      R.turUte = !R.turUte;
      if (LATT) {
        R.ko.push(() => { gang(); ute(); });
        if (R.turUte) R.ko.push(saker);
      } else R.ko.push(gang, R.turUte ? ute : saker);
    } else {
      gang();
      saker();
      ute();
    }
  }

  // Nästa del av det som ska ritas (frame) som egen uppgift: ett meddelande
  // som postas i bildrutan kommer efter att bildrutan har gått iväg.
  R.ko = [];
  const efterBild = new MessageChannel();
  efterBild.port1.onmessage = () => {
    if (R.on && R.ko.length) R.ko.shift()();
  };

  // Gängets takt när det rör sig så att det syns (ror i KVAL), annars 0. ROR: punkter på skärmen per sekund. Också en
  // långsam nick går i steg i den vanliga takten: 25 punkter i sekunden, gränsen till 2027-01-01, är tre av telefonens
  // bildpunkter per bild på steg 1. Och takten står kvar ROR_KVAR efter den sista rörelsen: förut växlade den fram och
  // tillbaka ett par gånger i sekunden, och det är växlingen man ser. (Inte medan man är framme vid något, och inte när
  // enheten nyss inte hann med: först 30 i stället för 60, rorTak, och sedan inte alls, rorVila.)
  const ROR = 5;
  const ROR_KVAR = 700;
  function rorTakt(K, ms) {
    const ror = ms < (R.rorTak || 0) ? Math.min(K.ror || 0, 30) : K.ror || 0;
    if (ror <= K.takt || calm() || nara() || R.vbak || R.vlatt || R.stilla || ms < (R.rorVila || 0)) return 0;
    if (!R.fig || !R.fig.fart || !syns(R.gang)) return 0;
    if (R.fig.fart() * (R.k || 1) > ROR) R.rorSist = ms;
    return ms - (R.rorSist || -1e9) < ROR_KVAR ? ror : 0;
  }
  // Hinner enheten inte med den takten? Räknat på gängets egna bilder i två sekunder (d: sedan den förra). Då vilar den
  // en minut, och sedan dubbelt så länge var gång: 30 jämna bilder i sekunden är mjukare än 40 ojämna.
  function rorKoll(ms, d, ror) {
    if (R.kvalLas || document.hidden || d > 400 || !R.framme || ms < ((R.kanna || {}).fran || 0)) { R.rorN = R.rorSum = 0; return; }
    R.rorN = (R.rorN || 0) + 1;
    R.rorSum = (R.rorSum || 0) + d;
    if (R.rorSum < 2000) return;
    const andel = (R.rorN * 1000) / ror / R.rorSum;
    R.rorN = R.rorSum = 0;
    if (andel >= 0.8) return;
    R.rorPaus = Math.min(16 * 6e4, (R.rorPaus || 3e4) * 2);
    if (ror > 30) R.rorTak = ms + R.rorPaus;
    else R.rorVila = ms + R.rorPaus;
    // (och rummet räknas om från början i den nya takten, innan det får gå ner ett steg)
    if (R.kanna) Object.assign(R.kanna, { fran: ms + 1500, n: 0, sum: 0, hack: 0, vant: 0, daliga: 0 });
  }

  function loop() {
    cancelAnimationFrame(R.raf);
    clearTimeout(R.vila);
    let prev = 0;
    let dt = 0;
    R.kannaSist = 0;
    const tick = (ms) => {
      if (!R.on) return;
      // man har vänt sig mot Hasse (rum-hasse.js): rummet står still och syns inte
      if (R.vilar) {
        prev = 0;
        R.kannaSist = 0;
        R.vila = setTimeout(() => { R.raf = requestAnimationFrame(tick); }, 250);
        return;
      }
      const raw = prev ? ms - prev : 0;
      dt += prev ? raw : 1000 / 60;
      prev = ms;
      // gänget och sakerna 30 gånger i sekunden (eller glesare, KVAL);
      // kameran i varje bildruta, utom när Chrome inte hinner med (i Safari
      // alltid: där kostar vridningen lite, och i gängets takt ryckte
      // rummet efter fingret och när kameran gled på plats efter en närbild)
      // (glesare när videon är på väg hem, R.vbak i zoomVideo)
      const K = R.vbak === 'gles' ? { ...KVAL[R.kval], takt: Math.min(KVAL[R.kval].takt, VBAK_TAKT) } : KVAL[R.kval];
      // (rör sig gänget ritas det oftare, ror: går takten jämnt upp i den bara gänget, annars allt)
      const ror = rorTakt(K, ms);
      const extra = ror % K.takt === 0 ? ror : 0;
      const takt = extra ? K.takt : ror || K.takt;
      const bild = ms - R.last > 1000 / takt - 4;
      const gangFore = R.gangSist;
      if (bild) {
        R.last = R.gangSist = ms;
        frame(Math.min(100, dt), ms);
        dt = 0;
      } else {
        if (K.vrid || WEBKIT) {
          kamera(Math.min(100, dt));
          dt = 0;
        }
        if (extra && ms - R.gangSist > 1000 / extra - 4) {
          R.gangSist = ms;
          frame(0, ms, true);
        }
      }
      // (den tätare takten räknas för sig, mellan två av gängets bilder när båda är i den)
      if (R.gangSist !== gangFore) {
        if (ror && R.rorFore === ror) rorKoll(ms, ms - gangFore, ror);
        else R.rorN = R.rorSum = 0;
        R.rorFore = ror;
      }
      gatan(ms);
      // (i Chrome räknas gängets bilder: huvudtråden väcks bara till dem, och till
      // gatan medan något far förbi – men inte när de med flit är glesare)
      if (R.vbak === 'gles') R.kannaSist = 0;
      else if (!TOMMA) {
        if (raw) kanna(ms, raw);
      } else if (bild) {
        if (R.kannaSist) kanna(ms, ms - R.kannaSist, takt);
        R.kannaSist = ms;
      }
      if (R.ko.length) efterBild.port2.postMessage(0);
      // Mellan gängets bilder har huvudtråden inget att göra i Chrome i datorn
      // (utom gatan medan något far förbi, gatan): grafikkortet flyttar allt
      // annat, och kameran glider själv (folj). Varje
      // väckning kostar ändå en omräkning av stilen för allt som är animerat,
      // så den väcks först bildrutan före nästa bild (8 ms före: rätt ruta
      // i 60 Hz och högst en ruta för mycket i 120 Hz).
      const kvar = (extra ? R.gangSist + 1000 / extra : R.last + 1000 / takt) - 4 - performance.now();
      // (det sista i kön ritas direkt efter den här bildrutan, efterBild)
      if (TOMMA && kvar > 12 && R.ko.length <= 1 && !(K.vrid && R.bildVis) && !R.gatGlid) {
        R.vila = setTimeout(() => { R.raf = requestAnimationFrame(tick); }, kvar - 8);
      } else R.raf = requestAnimationFrame(tick);
    };
    R.raf = requestAnimationFrame(tick);
  }

  // ---------- kvaliteten ----------

  // Rummet känner av om datorn eller telefonen hinner med (kanna): kommer
  // det färre än 45 bilder i sekunden (i Chrome i datorn färre än 80 % av
  // gängets takt), eller hackar det, går det ner ett steg – gänget och sakerna i 3D ritas glesare och med färre bildpunkter,
  // skuggorna räknas om mer sällan och dammet i ljuset försvinner (gatan utanför
  // glider lika jämnt på alla steg, glid i rum-ute.js). Steget sparas, så att nästa besök börjar där
  // (i tre dagar). I telefonen börjar rummet på steg 1. ?rum-kval=0|1|2
  // väljer steget och låser det; en fast bild (?rum-t) har annars allt.
  // takt: bilder i sekunden för 3D-delarna och ställningarna på gatan, pr: bildpunkterna i
  // 3D (gånger de vanliga), skugga: skuggorna räknas om var så många bilder,
  // ror: gängets takt när någon rör sig så att det syns (rorTakt) – 30 bilder i sekunden är två av skärmens bildrutor
  // per bild, och en arm i fart går då i synliga steg, mest i telefonen, där steg 1 är det vanliga –, detalj: gänget byggs av så många trianglar (gånger de vanliga), vrid:
  // kameran vrids efter musen i varje bildruta (annars i takten – Chrome
  // räknar om alla rummets lager varje gång världen vrids), enkel: gänget och
  // sakerna utan skuggkarta, miljö och de svaga lamporna (enkeltLjus i rum-3d.js), bild: gängets ljus och
  // skuggor läses ur en färdig bild i stället för att räknas om (rum-ljusbild.js), och gänget är då aldrig
  // glesare än minst bildpunkter per punkt
  const KVAL = [
    { takt: 30, ror: 60, pr: 1, skugga: 1, detalj: 1, damm: true, vrid: true, bild: true, minst: 1 },
    { takt: 20, ror: 60, pr: 0.75, skugga: 2, detalj: 0.6, damm: true, vrid: false, bild: true, minst: 1 },
    { takt: 15, ror: 30, pr: 0.55, skugga: 4, detalj: 0.45, damm: false, vrid: false, bild: true, minst: 0.9 },
    { takt: 15, pr: 0.5, skugga: 0, detalj: 0.35, damm: false, vrid: false, enkel: true, bild: true, minst: 0.8 },
  ];
  // (i telefonen räknas skuggorna om var tredje bild, och dammet, en stor duk
  // som ritas om, får vara: det syns knappt så litet)
  if (LATT) {
    KVAL[1].skugga = 3;
    KVAL[1].damm = false;
  }
  // (3: 2026-11-15 gjorde gatans oskärpa bildrutan så dyr i datorn att rummet kunde gå ner ett steg i onödan,
  // och steget sparades i tre dagar; med en ny nyckel börjar alla om. 4: likadant 2026-11-18–19 med dem som går och
  // kör förbi framför affären, som ritades om från grunden i varje bildruta, ritaFramMjuk i rum-ute.js. 5: hacket
  // medan delarna startade räknades med till 2026-12-28, R.framme. 6: steg 0 blev tre gånger lättare 2026-12-30)
  const KVAL_NYCKEL = 'rum-kval6';
  // Där rummet börjar, efter vad enheten säger om sig själv: kommer rummet upp på
  // ett för högt steg byggs gänget om för varje steg ner, och det är det som hackar
  // mest. (Safari säger ingenting, där får kanna känna efter.)
  function startSteg() {
    let k = LATT ? 1 : 0;
    const minne = navigator.deviceMemory || 8;
    const karnor = navigator.hardwareConcurrency || 8;
    if (minne <= 4 || karnor <= 4) k = Math.max(k, LATT ? 2 : 1);
    if (minne <= 2 || karnor <= 2) k = KVAL.length - 1;
    const namn = gpuNamn();
    if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(namn)) k = KVAL.length - 1;
    else if (/Mali-(T\d|4\d\d|G[1-5]\d\b)|Adreno \(TM\) ([1-5]\d\d|6[0-2]\d)\b|PowerVR (SGX|Rogue G)|VideoCore|Intel.*(HD Graphics|GMA)/i.test(namn)) k = Math.max(k, 2);
    else if (/Mali-G[67]\d|Adreno \(TM\) 6[3-9]\d|Intel.*UHD/i.test(namn)) k = Math.max(k, 1);
    return k;
  }
  // Grafikkortets namn (tomt om det inte går att få veta). Att fråga kräver ett eget grafikfönster, och
  // sidan står stilla tills det har öppnats, innan något av rummet finns. Därför sparas namnet till nästa
  // besök, per version av webbläsaren, och gänget säger efteråt om det fortfarande stämmer (gpuKoll).
  const GPU_NYCKEL = 'rum-gpu';
  function gpuNamn() {
    if (R.gpuNamn != null) return R.gpuNamn;
    R.gpuNamn = '';
    try {
      const s = JSON.parse(localStorage.getItem(GPU_NYCKEL) || 'null');
      if (s && s.ua === navigator.userAgent && s.namn) return (R.gpuNamn = String(s.namn));
    } catch (err) { /* då frågas det */ }
    try {
      const g = document.createElement('canvas').getContext('webgl');
      const d = g && g.getExtension('WEBGL_debug_renderer_info');
      if (d) R.gpuNamn = String(g.getParameter(d.UNMASKED_RENDERER_WEBGL));
      const av = g && g.getExtension('WEBGL_lose_context');
      if (av) av.loseContext();
    } catch (err) { /* utan WebGL gör det inget */ }
    gpuSpara(R.gpuNamn);
    return R.gpuNamn;
  }
  function gpuSpara(namn) {
    try { if (namn) localStorage.setItem(GPU_NYCKEL, JSON.stringify({ ua: navigator.userAgent, namn })); } catch (err) { /* då frågas det nästa gång också */ }
  }
  // Namnet gänget ritas med. Är det ett annat än det sparade (en annan skärm, eller mjukvarugrafik när
  // grafikkortet har kraschat) sparas det nya, och rummet går ner till det stegets nivå om det behövs.
  function gpuKoll(namn) {
    if (!namn || namn === R.gpuNamn) return;
    R.gpuNamn = namn;
    gpuSpara(namn);
    if (!R.kvalLas) R.kval = Math.max(R.kval, startSteg());
  }
  // Kantutjämning i gänget och sakerna. Den kan inte stängas av sedan, och den kostar efter dukens yta,
  // så förut var den bara på på steg 0 (och steg 1 i telefonen). Men det är på de lägre stegen den
  // behövs: där är duken en bildpunkt per punkt eller glesare, två–tre av skärmens bildpunkter i en
  // telefon, och utan utjämning kryper trappstegen längs ansikten och armar när gänget rör sig, vilket
  // ser ut som flimmer. Där är duken också liten (en fjärdedel av ytan på steg 0 med täthet 2), så att
  // den kostar lite. Alltså: på steg 0, och annars där duken har högst 1,15 bildpunkter per punkt –
  // alla steg i telefonen, alla steg på en skärm med täthet 1, och från steg 2 med täthet 2. Inte med
  // mjukvarugrafik, där processorn räknar varje prov, och inte på PowerVR, vars drivrutin redan
  // kraschar av skuggkartan (rum-gpu.js). Mätt: se README, Jämnare kanter och jämnare takt.
  // (gang: gänget. Med ljuset ur en färdig bild räknas var bildpunkt på ett ögonblick, och då får kanterna
  // plats också på en skärm med täthet 2: högst 1,5 bildpunkter per punkt)
  const kantutjamning = (gang) => {
    if (R.kval === 0) return true;
    if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render|PowerVR/i.test(gpuNamn())) return false;
    // (dukens täthet som i figurer i rum-3d.js)
    const K = KVAL[R.kval];
    const bild = gang && K.bild;
    const tathet = LATT ? (bild ? 1.7 : 1.5) : Math.min(window.devicePixelRatio || 1, 2);
    return Math.max(0.75, tathet * K.pr) <= (bild ? 1.5 : 1.15);
  };
  R.kval = 0;
  if (R.q.has('rum-kval')) {
    R.kval = Math.max(0, Math.min(KVAL.length - 1, Math.round(Number(R.q.get('rum-kval'))) || 0));
    R.kvalLas = true;
  } else if (R.q.has('rum-t')) R.kvalLas = true;
  else {
    R.kval = startSteg();
    try {
      const s = JSON.parse(localStorage.getItem(KVAL_NYCKEL) || 'null');
      if (s && Date.now() - s.t < 3 * 864e5) R.kval = Math.max(R.kval, Math.min(KVAL.length - 1, s.k | 0));
    } catch (err) { /* utan lagring börjar rummet som vanligt */ }
  }

  // Hänger sig grafikkortet (det hände i en Pixel 10 i Chrome, tolv sekunder
  // efter att sidan öppnats) startar webbläsaren om sin grafikprocess, och allt
  // som låg på grafikkortet är borta: three.js kommer igen utan ansikten och
  // kläder, inredningen och gatans dukar blir tomma, och går det inte att
  // återställa visar Chrome en vit ruta med ett ledset ansikte. Det enda som ger
  // tillbaka allt är att ladda om sidan – först med det lägsta steget och, om
  // det hänger sig igen inom tio minuter, utan 3D-delarna, så att sidan inte
  // hänger grafikkortet om och om igen. Kupongen i handen får vara färdig först.
  const KRASCH = 'rum-krasch';
  const kraschar = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KRASCH) || 'null');
      return s && Date.now() - s.t < 6e5 ? s.n : 0;
    } catch (err) { return 0; }
  };
  if (!R.kvalLas && kraschar()) R.kval = KVAL.length - 1;
  R.ej3d = kraschar() >= 2;
  window.addEventListener('webglcontextlost', (e) => {
    if (R.grafikBorta || !R.el || !R.el.contains(e.target) || still()) return;
    R.grafikBorta = true;
    R.el.classList.add('grafik-borta');
    try {
      localStorage.setItem(KRASCH, JSON.stringify({ n: kraschar() + 1, t: Date.now() }));
    } catch (err) {
      // utan lagring går det inte att veta när det ska sluta: ingen omladdning
      return;
    }
    const igen = setInterval(() => {
      if (document.hidden || R.kup || !R.on) return;
      clearInterval(igen);
      location.reload();
    }, 300);
  }, true);

  // steget till 3D-delarna och dammet (också när de har startat, three)
  function kval(k) {
    R.kval = k;
    const K = KVAL[k];
    for (const x of [R.fig, R.saker]) if (x && x.kval) x.kval(K);
    // (som i telefonen: ljuset utan blandningslägen och i ett lager, inget korn, rum.css)
    if (R.el && k >= 1 && !R.el.classList.contains('enkel')) {
      R.el.classList.add('enkel');
      // (lysrörets värme i käglorna försvinner utan blandningsläget, ljusKlockan, som lägger ihop ljuset)
      ljusKlockan();
      ljusIhop();
    }
    // (och gatan i en enda duk, rum-ute.js)
    const gatan = R.el && document.getElementById('rum-ute');
    if (gatan && k >= 1 && !gatan._samla) {
      gatan._samla = true;
      if (!LATT && R.vader) paintUte(R.vader);
    }
    const damm = document.getElementById('rum-damm');
    if (damm && damm.hidden === K.damm) {
      damm.hidden = !K.damm;
      if (!K.damm) damm.getContext('2d').clearRect(0, 0, damm.width, damm.height);
    }
  }

  // Bilderna räknas i två sekunder åt gången medan rummet står för sig
  // självt – inte medan kameran är framme vid något eller på väg tillbaka,
  // inte medan 3D-delarna startar och inte när fliken är dold – och två
  // dåliga perioder i rad tar ett steg ner.
  // (takten är den gänget ritas i just nu, ror. Hinner datorn inte med medan gänget ritas oftare är det den extra
  // takten som får vila först, en minut och sedan dubbelt så länge var gång, innan något ser sämre ut)
  function kanna(ms, dt, takt = KVAL[R.kval].takt) {
    if (R.kvalLas || R.kval >= KVAL.length - 1) return;
    const K = R.kanna || (R.kanna = { fran: ms + 5000, n: 0, sum: 0, hack: 0, daliga: 0 });
    if (document.hidden || dt > 2000 || nara() || !R.fig || !R.framme || (LATT && (R.turGar || TUR.length))) {
      K.fran = Math.max(K.fran, ms + 1500);
      K.n = K.sum = K.hack = K.vant = 0;
      return;
    }
    if (ms < K.fran) return;
    K.n++;
    K.sum += dt;
    // (i Chrome är dt tiden mellan gängets bilder, loop)
    K.vant = (K.vant || 0) + (dt * takt) / 1000;
    if (dt > (TOMMA ? Math.max(50, 1500 / KVAL[R.kval].takt) : 50)) K.hack++;
    if (K.sum < 2000) return;
    // (stadiga 30 bilder i sekunden är en telefon i strömsparläge – det blir
    // inte bättre av att gänget ritas glesare)
    const bps = (K.n / K.sum) * 1000;
    const andel = TOMMA ? K.n / K.vant : bps / 60;
    const dalig = (TOMMA ? andel < (LATT ? 0.7 : 0.8) : bps < 45 && Math.abs(bps - 30) > 3) || K.hack > K.n * 0.1;
    K.daliga = dalig ? K.daliga + 1 : 0;
    K.n = K.sum = K.hack = K.vant = 0;
    // (den tätare takten vilar först, rorKoll)
    if (dalig && R.rorFore) {
      R.rorPaus = Math.min(16 * 6e4, (R.rorPaus || 3e4) * 2);
      if (R.rorFore > 30) R.rorTak = ms + R.rorPaus;
      else R.rorVila = ms + R.rorPaus;
      K.daliga = 0;
      return;
    }
    if (K.daliga < 2) return;
    // ett steg ner, och en stund innan det räknas igen. Går det långt under
    // halva takten är ett steg i taget bara fler ombyggnader: direkt till botten.
    K.daliga = 0;
    K.fran = ms + 3000;
    kval(andel < 0.45 ? KVAL.length - 1 : R.kval + 1);
    try {
      localStorage.setItem(KVAL_NYCKEL, JSON.stringify({ k: R.kval, t: Date.now() }));
    } catch (err) { /* nästa besök börjar som vanligt */ }
  }

  // Gatan utanför: benen, armarna, hjulen, löven, vingarna och flaggan ritas
  // i dukar i samma takt som gänget (takt i rum-ute.js). Rör sig något annat
  // inne i en SVG där står det på paus och flyttas fram här: grafikkortet kan
  // inte flytta det, och Chrome räknade om alla rummets lager i varje
  // bildruta. Står gatan still (.vila) flyttas ingenting.
  function uteTakt() {
    const ute = document.getElementById('rum-ute');
    if (!ute || ute.classList.contains('vila')) return;
    const ms = document.timeline.currentTime;
    if (!R.uteAnim) {
      R.uteAnim = ute.getAnimations({ subtree: true }).filter((a) => {
        const e = a.effect && a.effect.target;
        return e instanceof SVGElement && !(e instanceof SVGSVGElement);
      });
      for (const a of R.uteAnim) {
        a.pause();
        a.bas = a.currentTime - ms;
      }
    }
    for (const a of R.uteAnim) a.currentTime = ms + a.bas;
    if (window.RumUte && RumUte.takt) RumUte.takt(ute, null, R.kval >= 2);
  }

  // Gatan i en duk (rum-ute.js): medan något far förbi läggs den ut i varje
  // bildruta, högst 60 gånger i sekunden (ms: bildrutans tid), så att bilarna
  // och de som går förbi glider jämnt; ställningarna ritas i gängets takt
  // (uteTakt). I datorn, utan gatans duk, bilarna framför affären (framDuk i
  // rum-ute.js). Annars, och när gatan inte syns, ingenting här.
  function gatan(ms) {
    R.gatGlid = false;
    if (R.vlatt || calm() || !window.RumUte || !RumUte.glid) return;
    const ute = document.getElementById('rum-ute');
    if (!ute || !(ute._gat || ute._framC) || ute.classList.contains('vila') || !syns(ute)) return;
    R.gatGlid = Boolean(ute._fort);
    if (ms - (R.gatSist || 0) < 1000 / 60 - 4) return;
    R.gatSist = ms;
    R.gatGlid = RumUte.glid(ute, ms);
  }

  // CSS-animationerna (regnet, röken, hörnet) står still på samma tid som klockan.
  function freezeCss(t) {
    for (const a of R.el.getAnimations({ subtree: true })) {
      a.pause();
      a.currentTime = t * 1000;
    }
    // (gatans dukar på samma tid)
    if (window.RumUte && RumUte.takt) RumUte.takt(document.getElementById('rum-ute'), t * 1000);
  }

  // ---------- utsikten ----------

  // Stockholms klocka och väder (vader.js) i utsikten bakom glaset
  // (rum-ute.js), i dagsljuset som faller in och i gängets kläder (rum-3d.js).
  function paintUte(v) {
    if (!window.Vader || !window.RumUte || !R.el) return;
    v = v || Vader.nu();
    R.vader = v;
    RumUte.paint(document.getElementById('rum-ute'), v, [WIN, DORR]);
    // (nya fotgängare: uteTakt hämtar deras rörelser igen)
    R.uteAnim = null;
    const L = RumUte.light(v);
    const d = document.getElementById('rum-dagsljus');
    d.style.setProperty('--dagsljus', r1(L.dag * 0.9));
    d.style.setProperty('--dag-farg', L.sky[2]);
    if (R.dagFarg) dagDuk();
    ljusKlockan();
    ljusIhop();
    R.el.classList.toggle('aska', v.slag === 'aska');
    raketer(v);
    // lysröret släckt på natten (rum-folk.js)
    if (window.RumFolk) RumFolk.ute(v);
    if (R.fig && R.fig.ute) {
      R.fig.ute(v);
      if (calm() && !still()) frame();
    }
  }
  async function ute() {
    if (window.Vader) paintUte(await Vader.hamta());
  }

  // ---------- figurerna ----------

  // I telefonen startar 3D-delarna (gänget, inredningen, sakerna och
  // kortlådan) en i taget i ordning, och först när rummet syns: var och en
  // tar ett par hundra MB medan den startar (shaders, texturer, ljuset), och
  // alla på en gång medan rummet ritades var för mycket för en iPhone. På
  // datorn startar gänget, inredningen och sakerna på en gång som förut, men
  // datorn på disken (ordning 3, SIST) först när de står där: den monteras
  // med rummet och började annars före gänget – femton grafikprogram och
  // 25 MB texturer som grafikkortet tog itu med medan rummet ännu var mörkt
  // och väntade på gänget (tand).
  // tur(fn, ordning) → fn():s löfte
  const TUR = [];
  const SIST = 3;
  const SENA = [];
  const efterGanget = new Promise((r) => { R.gangKlart = r; });
  function tur(fn, ordning = 0) {
    if (R.ej3d) return Promise.reject(new Error('grafikkortet har hängt sig'));
    if (!LATT && ordning >= SIST) {
      // (en stund efter att gänget har ritats, så att de första bilderna av det går före)
      const p = efterGanget.then(() => new Promise((r) => setTimeout(r, 300))).then(() => {
        if (R.ej3d) throw new Error('grafikkortet har hängt sig');
        return fn();
      });
      SENA.push(p.catch(() => {}));
      return p;
    }
    if (!LATT) return fn();
    return new Promise((res, rej) => {
      TUR.push({ fn, ordning, res, rej });
      TUR.sort((a, b) => a.ordning - b.ordning);
      nasta();
    });
  }
  // Stunden mellan dem (WEBKIT står längre ner): i Safari 800 ms, i Chrome två bildrutor, så att
  // rummet och startarna i lysröret hinner ritas (högst 150 ms, om bildrutorna står still i en
  // flik i bakgrunden).
  const turPaus = () => new Promise((r) => {
    if (WEBKIT) return setTimeout(r, 800);
    setTimeout(r, 150);
    requestAnimationFrame(() => requestAnimationFrame(r));
  });
  // → när alla har startat (för en fast bild)
  const TOM = [];
  const turTom = () => (LATT ? (R.turGar || TUR.length ? new Promise((r) => TOM.push(r)) : Promise.resolve()) : Promise.all(SENA));
  async function nasta() {
    if (R.turGar || !R.turStart) return;
    if (!TUR.length) {
      TOM.splice(0).forEach((r) => r());
      return;
    }
    R.turGar = true;
    const t = TUR.shift();
    try {
      t.res(await t.fn());
    } catch (err) {
      t.rej(err);
    }
    // en stund emellan, så att det som startade hinner städa efter sig
    // (Safari släpper buffertar som inte används efter ungefär en sekund; i Chrome
    // räcker ett par bildrutor: där stod rummet förut färdigt över en sekund senare
    // med 800 ms, och med 400 tändes lysröret innan inredningen och sakerna fanns)
    await turPaus();
    R.turGar = false;
    nasta();
  }

  // Gängets kod och bilder börjar hämtas när rummet visas, också i telefonen
  // där gänget ritas först när det är dess tur: på långsamt nät är det hämtandet
  // som tar tid, och det kostar inget minne att ha filerna klara.
  function forhamta() {
    if (R.forhamtat || R.ej3d) return;
    R.forhamtat = true;
    // (listan står i index.html, RUM_FORHAMTA; det som redan hämtas därifrån hoppas över)
    for (const href of window.RUM_FORHAMTA || []) {
      if ([...document.head.querySelectorAll('link[rel="modulepreload"]')].some((x) => x.getAttribute('href') === href)) continue;
      const l = document.createElement('link');
      l.rel = 'modulepreload';
      l.href = href;
      document.head.append(l);
    }
    // (bilderna i rum-3d.js; de hamnar i webbläsarens cache och avkodas inte här)
    for (const f of ['ansikte-dl.svg', 'ansikte-dt.svg', 'ansikte-dj.svg', 'skagg-dj.svg', 'skold-nacional.png', 'skold-ifk.png']) {
      fetch(`rum/${f}`).then((r) => r.blob()).catch(() => {});
    }
  }

  // Sköldarna och kropparna (skoldar.js, kronan.js) hämtas när de syns. När 3D-
  // delarna står där hämtas de som finns i rummet, så att de är klara när man
  // går dit, och med bra nät också de i de dolda flikarna, som då öppnas lika
  // fort som om allt hade hämtats från början.
  function slappBilder() {
    const c = navigator.connection;
    const bra = !c || (!c.saveData && (!c.effectiveType || c.effectiveType === '4g'));
    for (const i of (bra ? document : R.el).querySelectorAll('img[loading="lazy"]')) i.loading = 'eager';
  }

  async function three() {
    if (R.fig || R.loading) return;
    R.loading = true;
    // askkoppen, snusdosan, fläkten och löpsedlarna (rum-saker.js, rum-affischer.js)
    const andra = [];
    andra.push(tur(() => import('./rum-saker.js').then((m) => m.saker(R.el, { calm: calm(), short, namn: tavelnamn, kant: kantutjamning(), pr: KVAL[R.kval].pr, enkel: Boolean(KVAL[R.kval].enkel) })).then((x) => { R.saker = x; if (x.numret) x.numret(hgNumret); R.sakDuk = R.el.querySelector('canvas.rum-saker'); sikt(R.sakDuk); kval(R.kval); frame(); }), 2)
      .catch((err) => console.warn('Rummet: sakerna kunde inte ritas', err)));
    // lysröret, neonen, skyltarna, skivan, uret, ramarna och paketen (rum-inredning.js)
    andra.push(tur(() => import('./rum-inredning.js').then((m) => m.inredning(R.el, { calm: calm(), still, vagg: VAGG, ljus: () => ljusKlockan(), natt: window.RumFolk && RumFolk.nattGrad ? RumFolk.nattGrad() : 0 })).then((x) => { R.inr = x; ljusKlockan(); tangenter(); if (R.ramNamn != null) x.namn(R.ramNamn); x.stopp(R.stopp); if (window.RumFolk && RumFolk.nattGrad) x.natt(RumFolk.nattGrad()); if (R.ratt) x.ratt(R.ratt); if (R.sak) sak(R.sak, null); frame(); }), 1)
      .catch((err) => console.warn('Rummet: inredningen kunde inte ritas', err)));
    try {
      await tur(async () => {
        const mod = await import('./rum-3d.js');
        // (ansiktena efter hur det går och gick för kupongen redan från början: spel, senast)
        const vader = R.vader;
        R.fig = await mod.figurer(document.getElementById('rum-3d'), { calm: calm(), vader, detalj: KVAL[R.kval].detalj, pr: KVAL[R.kval].pr, minst: KVAL[R.kval].minst, kant: kantutjamning(true), enkel: Boolean(KVAL[R.kval].enkel), bild: Boolean(KVAL[R.kval].bild), spel: R.spel, senast: window.RumFolk ? RumFolk.senast() : null, rita: () => frame(), nu: now });
        // (kom det nya vädret medan gänget byggdes: paintUte såg inget gäng att klä om)
        if (R.vader !== vader && R.fig.ute) R.fig.ute(R.vader);
        lappa();
        gpuKoll(R.fig.gpu());
        kval(R.kval);
        if (R.vem) R.fig.inne(R.vem, now());
        if (R.lage) R.fig.lage(gangLage(), now());
        if (R.spel) R.fig.spel(R.spel, now());
        if (R.nerv) R.fig.nerver(R.nerv, now());
        // de andra i gänget, natten och dagen efter (rum-folk.js)
        if (window.RumFolk) RumFolk.mount(R.el, { fig: () => R.fig, inr: () => R.inr, now, nara, fokus, teckna, lappKlick, visa, ta: taKupong, radio: () => sak('radio') });
        if (window.RumRadio) RumRadio.mount({ el: R.el, fig: () => R.fig, now, inr: () => R.inr, sak: (n) => sak(n) });
        radioRuta();
        provMal();
        provSlut();
        provAkt();
        provOrsak();
        stunder();
        if (R.stundKlar) await R.stundKlar;
        provLapp();
        provGa();
        provRadio();
        frame();
      });
    } catch (err) {
      // utan WebGL eller utan nätet står rummet kvar utan gänget
      console.warn('Rummet: figurerna kunde inte ritas', err);
    }
    // nu datorn (tur): gänget står där, eller kommer inte, och de andra två är klara
    const synligt = Promise.all(andra);
    synligt.then(R.gangKlart);
    turTom().then(() => setTimeout(slappBilder, still() ? 0 : 1000));
    // Lysröret (tand) väntar också på inredningen och sakerna: i telefonen kom de efter gänget,
    // en i taget, och lysröret, skyltarna, neonen och löpsedlarna dök upp en efter en efter att
    // ljuset hade tänts, med ett hack för var och en. Inte i Safari, där delarna har en längre
    // paus emellan (turPaus) och rummet skulle stå mörkt två sekunder längre.
    if (!WEBKIT) await synligt;
  }

  // Det du har framme i rummet, för din figur (rum-folk.js): kupongen i
  // handen, tv:n, videon, datorn eller närbilden.
  function fokus() {
    if (R.kup || R.protokoll) return 'kupong';
    if (R.zoom) return 'tv';
    if (R.vnara) return 'video';
    if (R.reg && R.reg.on()) return 'register';
    if (R.tidning) return 'helgarderat';
    return R.sak || null;
  }

  // ---------- klicken ----------

  // snabbvalet på text-tv:n som föremålet leder till
  function hot(nav) {
    for (const a of R.el.querySelectorAll('[data-to]')) a.classList.toggle('hot', nav === a.dataset.to);
  }

  // Elementets mått i fönstret. WebKit utan GetBoundingClientRectZoomed
  // (Safari i iPhone) delar måtten för det som står i något med CSS zoom med
  // zoomen – tv:n ritas i zoom 1,5 eller 3 – så att kameran siktade på fel
  // ställe och tv:n hamnade utanför bilden. Där förstoras de tillbaka med
  // zoomen på vägen upp.
  let zoomDelar = null;
  function rekt(el) {
    const r = el.getBoundingClientRect();
    if (zoomDelar == null) {
      const a = document.createElement('div');
      a.style.cssText = 'position:fixed; left:0; top:0; zoom:2; visibility:hidden';
      a.innerHTML = '<div style="width:10px; height:10px"></div>';
      document.body.append(a);
      zoomDelar = a.firstChild.getBoundingClientRect().width < 15;
      a.remove();
    }
    if (!zoomDelar) return r;
    let z = 1;
    for (let p = el; p; p = p.parentElement) z *= parseFloat(getComputedStyle(p).zoom) || 1;
    return z === 1 ? r : new DOMRect(r.x * z, r.y * z, r.width * z, r.height * z);
  }

  // Föremålets (eller måttens) mitt i scenens koordinater.
  function centerOf(a) {
    const r = a.getBoundingClientRect ? a.getBoundingClientRect() : a;
    const st = R.el.querySelector('.rum-stage').getBoundingClientRect();
    return [((r.left + r.width / 2 - st.left) / st.width) * W, ((r.top + r.height / 2 - st.top) / st.height) * H];
  }

  // Kameran går fram: punkten p hamnar på to med förstoringen z. Det sätts
  // som transform direkt, inte som CSS-variabler: de ärvs av allt i rummet,
  // och Chrome målade då om allt som har en variabel i stilen – tv:ns och
  // anslagstavlans sidor, videons ritningar och väggarna – varje gång
  // kameran började gå fram eller tillbaka. Det ritades om medan kameran
  // gick, minnet tog slut och rutor fattades (flimmer). I Chromium har
  // transformen ett perspektiv som inte syns (.chromium i rum.css).
  // Med cls 'zoom' (tv:n) går kameran i stället vägen zoomVag.
  const kamT = (dx, dy, z) => `translate(${dx}px, ${dy}px) scale(${z})${R.el.classList.contains('chromium') ? ' perspective(100000px)' : ''}`;
  function aim(p, z, to, cls) {
    const w = document.getElementById('rum-kamera');
    const dx = r1(to[0] - 800 - z * (p[0] - 800));
    const dy = r1(to[1] - 500 - z * (p[1] - 500));
    // (dit kameran går, för närbilden av radion: radioNara)
    R.kamMal = { dx, dy, z };
    const borta = Boolean(dx || dy || z !== 1);
    const satt = () => {
      // (där kameran är just nu, också mitt i en glidning)
      const vag = R.kamVag;
      const fran = cls === 'zoom' || (cls && vag) ? kamLage(w) : null;
      R.kamVag = null;
      if (vag) vag.cancel();
      // (genast, och på vägen till eller från tv:n: en glidning som pågår slutar också – en övergång glider
      // vidare när det nya värdet är dess slut, och då mättes uret mitt i vägen tillbaka och kameran
      // stannade halvvägs, sak)
      if (!cls || cls === 'zoom') for (const a of w.getAnimations()) if (a.transitionProperty === 'transform') a.cancel();
      w.classList.remove('glid');
      if (cls === 'zoom') {
        w.style.transform = kamT(dx, dy, z);
        const a = (R.kamVag = w.animate(zoomVag(fran, { dx, dy, z }), { duration: GLID.ms, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }));
        a.finished.then(() => { if (R.kamVag === a) R.kamVag = null; }, () => {});
      } else {
        // en annan närbild medan kameran går vägen till eller från tv:n: övergången börjar där kameran är
        if (vag && cls) {
          w.style.transform = kamT(fran.dx, fran.dy, fran.z);
          void getComputedStyle(w).transform;
        }
        if (cls) w.classList.add(cls);
        w.style.transform = kamT(dx, dy, z);
      }
      R.aimT = performance.now();
      kvar(borta);
    };
    // (WebKit ritar hela rummet när kameran lämnar hemmet, kvar – och när den
    // går hem om det har släppts medan den stod nära videon, lattVideo)
    if (cls && WEBKIT && !calm()) kvar(true);
    R.aimT = Infinity;
    sedan('kamera', satt, Boolean(cls));
  }
  // Kamerans förflyttning och förstoring där den är just nu (också mitt i en glidning).
  function kamLage(w) {
    const m = getComputedStyle(w).transform;
    const n = /matrix(3d)?\(([^)]+)\)/.exec(m);
    if (!n) return { dx: 0, dy: 0, z: 1 };
    const v = n[2].split(',').map(Number);
    return n[1] ? { dx: v[12], dy: v[13], z: v[0] } : { dx: v[4], dy: v[5], z: v[0] };
  }
  // Vägen till och från tv:n. Med en vanlig övergång ändras förstoringen lika
  // mycket i varje steg: 1 → 2 är då lika långt som 4 → 5, fast bilden blir
  // dubbelt så stor i det första och bara en fjärdedel större i det sista. Så
  // var två tredjedelar av förstoringen fram till tv:n gjord på den första
  // tredjedelen av tiden – gänget for förbi i förgrunden – och resten kröp fram.
  // Här ändras förstoringen lika många procent i varje steg, och kameran går
  // rakt mot den punkt i bilden som står still (där rummet hemma och nära
  // sammanfaller), som när man går fram till något. Tjugofyra nyckelbilder med
  // samma tid och kurva som förut, så att det går på grafikkortet.
  function zoomVag(a, b) {
    const N = 24;
    const lz = Math.log(b.z / a.z);
    const rak = Math.abs(a.z - b.z) < 1e-3;
    const k = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      const z = i === N ? b.z : a.z * Math.exp(lz * s);
      // hur långt förflyttningen har kommit: den punkt som står still gör det hela vägen
      const u = rak ? s : (a.z - z) / (a.z - b.z);
      k.push({ offset: s, transform: kamT(r1(a.dx + (b.dx - a.dx) * u), r1(a.dy + (b.dy - a.dy) * u), +z.toFixed(5)) });
    }
    return k;
  }

  // En rörelse som börjar samtidigt som något nytt ska ritas: i WebKit när
  // det är ritat (glid), annars direkt. När kameran gick fram eller
  // tillbaka, tv:n vreds, rummet svängde runt videon eller något nytt syntes
  // tog den första bildrutan i Safari 100–250 ms på en snabb dator (längre i
  // en telefon) medan övergångarnas klocka gick, så att det som rörde sig
  // hoppade en tredjedel av vägen eller mer. Nu ritas det nya först, och
  // rörelsen börjar från början efter minst två bildrutor, när en bildruta
  // har gått fort igen (högst 20). Den senaste med samma nyckel gäller (en
  // rörelse som inte glider tar bort den som väntar).
  const SEDAN = {};
  function sedan(nyckel, fn, glid = true) {
    const n = (SEDAN[nyckel] = (SEDAN[nyckel] || 0) + 1);
    if (!glid || !WEBKIT || calm()) return fn();
    let k = 0;
    let fore = 0;
    const vanta = (ms) => {
      if (SEDAN[nyckel] !== n) return;
      if (++k >= 3 && (ms - fore < 40 || k > 20)) return fn();
      fore = ms;
      requestAnimationFrame(vanta);
    };
    requestAnimationFrame(vanta);
  }

  // WebKit (Safari, och alla webbläsare i iPhone) släpper det den har ritat
  // av rummet utanför bilden medan kameran står nära något, och när kameran
  // gick tillbaka ritades allt om på en gång: kameran stod still en stund och
  // hoppade sedan nästan hela vägen hem (glidningens klocka gick under tiden).
  // Så länge något pågår på kameran behåller WebKit allt, så medan kameran är
  // borta (borta) har den en osynlig rörelse som aldrig tar slut – en
  // hundradels bildpunkt fram och tillbaka – som tas bort när den är hemma
  // igen. Chrome behöver det inte.
  const WEBKIT = !navigator.userAgentData && /AppleWebKit/.test(navigator.userAgent);
  // Chrome: huvudtråden väcks bara till gängets bilder (loop)
  const TOMMA = Boolean(navigator.userAgentData);
  function kvar(borta) {
    // (mellan lådan och rutan är allt annat redan borta, lattVideo)
    if (!WEBKIT || calm() || (borta && R.utanKvar)) return;
    const w = document.getElementById('rum-kamera');
    const n = (R.kvarN = (R.kvarN || 0) + 1);
    if (borta) {
      if (!R.kvar) R.kvar = w.animate([{ translate: '0px 0px' }, { translate: '0.01px 0px' }], { duration: 1000, iterations: Infinity, direction: 'alternate' });
      return;
    }
    if (!R.kvar) return;
    // när kameran är hemma (och inte har gått iväg igen: datorn ställer den
    // hemma en stund för att mäta innan den glider)
    const hemma = () => {
      if (R.kvarN !== n || !R.kvar) return;
      R.kvar.cancel();
      R.kvar = null;
    };
    const g = R.kamVag || w.getAnimations().find((a) => a.transitionProperty === 'transform');
    if (g) g.finished.then(hemma, () => {});
    else queueMicrotask(hemma);
  }

  // Ett föremål: tv:n, videon och datorn kommer fram,
  // kupongen tas i handen om den går att fylla i (annars går kameran fram
  // till den), din i högen om den går att ändra eller visa, och resten är
  // närbilder (sak).
  // Inget leder ut ur rummet, utom Hasses kaffe när animationen med honom
  // finns (tillHasse).
  function go(a, e) {
    e.preventDefault();
    // ett nytt klick medan tidningen väntar på notiserna gäller i stället (vantaPaTidning)
    R.tidningVantar = false;
    if (a.id === 'rum-hasse') tillHasse(a);
    else if (a.id === 'rum-dorrnamn') fasad(true);
    else if (a.id === 'rum-helgarderat') oppnaTidning();
    else if (a.dataset.sak) sak(a.dataset.sak);
    else if (a.dataset.nav === 'tv') zoomTv(!R.zoom);
    else if (a.dataset.nav === 'video') zoomVideo(!R.vnara);
    else if (a.id === 'rum-reg') register(true);
    else if (a.id === 'rum-kupong') {
      if (a.querySelector('.rum-vand')) vandKupong(a);
      else if (!openCoupon()) sak('kupong');
    } else if (a.classList.contains('rum-bak') && !(a.dataset.ta != null && openCoupon(a))) nudge(a);
  }

  // ---------- sammanställningen ----------
  //
  // När omgången är spelad och syns (rum-block.js): blocket i kupongens ställe, gängets lappar i 3D
  // och datorns siffra på videons ruta. Dolda resultat ger inget (tpScore).
  function summera(rd, p, t) {
    const g = p && p.gang && rd && !rd.next ? Samtal.pult.gang() : null;
    R.summa = g && window.RumBlock ? RumBlock.rakna({
      round: p.s, val: g.val, namn: rd.name || ((R.old || []).find((c) => (c.rows || []).some((r) => rd.ids.includes(String(r.id)))) || {}).name, nr: typeof couponNumber === 'function' ? couponNumber(rd.ids) : null,
      info: (KP.data && KP.data.samtal && KP.data.samtal.gang) || [], kort: short, now: t,
      analyser: analyserData ? analyserData.per : null,
    }) : null;
    // det Hasse sa står i analyserna, som hämtas först när protokollet behöver dem
    if (R.summa && R.summa.backe && !analyserData && !R.summaHamtar) {
      R.summaHamtar = true;
      loadAnalyser().then(() => { if (R.on) fill(); });
    }
    // (baksidan: utvärderingen, som kommer ett par timmar efter omgången)
    if (R.summa) RumUtvardering.hamta(R.summa.id);
    if (R.video && R.video.datorn) R.video.datorn(R.summa ? R.summa.dator.ok : null);
    lappa();
  }
  // Lapparna finns från den första ställningen – medan matcherna pågår med rätt just nu – till måndagen
  // efter omgången kl. 16 (RumBlock.lappar). Den man har lagt ner ligger på bordet, på den här enheten för
  // den omgången. Gängets kupong har en egen skylt som står mitt på bordet (gang, rum-3d.js).
  const LAGDA_LAPPAR = 'profeterna.rum.lappar';
  function lagdaLappar(id) {
    if (!R.lagda || R.lagda.id !== id) {
      let bort = [];
      try {
        const j = JSON.parse(localStorage.getItem(LAGDA_LAPPAR));
        if (j && j.id === id && Array.isArray(j.bort)) bort = j.bort;
      } catch (e) { /* då är de uppe igen nästa gång */ }
      R.lagda = { id, bort };
    }
    return R.lagda.bort;
  }
  function lappa() {
    if (!R.fig || !R.fig.lappar) return;
    const sam = window.Samtal && Samtal.pult;
    const st = sam && sam.state();
    // (den förra omgångens står kvar också när nästa ligger på pulten, men inte sedan den har börjat)
    const t = Date.now();
    const borjat = st && Math.min(...st.s.matcher.map((x) => Date.parse(x.avspark))) <= t;
    const g = st && st.gang && sam.gang ? sam.gang() : null;
    const o = window.RumBlock && RumBlock.lappar && sam && sam.forra ? RumBlock.lappar(borjat ? [st.s] : [st && st.s, sam.forra()], t, g ? { id: st.s.id, val: g.val } : null) : null;
    R.lappar = o;
    const vem = o ? Object.fromEntries(Object.entries(o.vem).map(([k, v]) => [k, { ...v, ner: lagdaLappar(o.id).includes(k) }])) : null;
    // gängets gemensamma kupong står på skylten i fönstret (ratt i rum-inredning.js)
    const rond = o && o.gang ? [st && st.s, sam.forra()].find((s) => s && s.id === o.id) : null;
    R.ratt = rond ? { tal: o.gang.tal, nr: typeof couponNumber === 'function' ? couponNumber(rond.matcher.map((x) => x.id)) : null } : null;
    if (R.inr) R.inr.ratt(R.ratt);
    const nyckel = (R.lappNyckel = JSON.stringify(vem));
    const klar = () => { if (R.lappNyckel === nyckel && R.fig) R.fig.lappar(vem, calm() ? now() - 10 : now()); };
    // (Caveat måste vara inläst innan siffrorna ritas på lapparna)
    if (vem && document.fonts && document.fonts.load) document.fonts.load('700 200px Caveat').then(klar, klar);
    else klar();
  }
  // Ett klick på någon i gänget som har en lapp: hen lägger ner den på bordet eller tar upp den igen.
  // → om klicket gick åt till det.
  function lappKlick(k) {
    const o = R.lappar;
    if (!o || !o.vem[k] || !R.fig || !R.fig.lappVand) return false;
    if (Date.now() >= o.slut) {
      lappa();
      return false;
    }
    const bort = lagdaLappar(o.id);
    const ner = !bort.includes(k);
    // (den som sover rör den inte: den ligger som den låg när hen vaknar)
    if (!R.fig.lappVand(k, ner, calm() ? now() - 10 : now())) return false;
    if (ner) bort.push(k);
    else bort.splice(bort.indexOf(k), 1);
    try { localStorage.setItem(LAGDA_LAPPAR, JSON.stringify({ id: o.id, bort })); } catch (e) { /* då är den uppe igen nästa gång */ }
    // (i ett rum som står still syns det när gänget ritas om)
    if (calm()) frame();
    return true;
  }

  // Protokollet på pulten: det lyfts och läggs fram stort över rummet, som står still så länge, och går
  // tillbaka samma väg. Esc, Lägg tillbaka eller ett klick utanför lägger tillbaka det. I smala fönster
  // är det den smala versionen, och ryms det inte på höjden går det att rulla, i stället för att bli oläsligt.
  // Från korktavlan (fran: { sum, lapp, kork }, korkProtokoll) tas kupongen från nålen och blir omgångens protokoll,
  // ←/→, pilarna bredvid Häng tillbaka eller ett svep i sidled bläddrar till omgången före och efter (bladdra), och
  // Häng tillbaka sätter tillbaka den. Under bladet kan man ropa till Hasse om poängen (protHasse), och ett klick
  // på en rad lägger fram matchbladet efter matchen (protMatch). Vänd bladet visar baksidan, utvärderingen
  // (vandBladet), där ett klick på en miss lägger fram matchens eget blad (visaMiss), och bladet läggs alltid tillbaka med
  // protokollet uppåt.
  function protokollet(pa = true, nu = false, fran = null) {
    const p = R.protokoll;
    if (!pa) {
      if (!p || p.ut) return;
      // Hasse tystnar och matchbladet går: bladet står där det står utan dem innan det läggs tillbaka
      if (p.hk) protHasse(false, true);
      p.ut = true;
      urFokus(false, nu);
      if (p.blad) p.blad.ut(true);
      lagerUt('protokollet-miss');
      lagerUt('protokollet');
      if (p.vand) p.vand.cancel();
      p.vand = null;
      const klar = () => {
        p.mork.remove();
        p.el.remove();
        R.el.classList.remove('protokoll-uppe');
        if (p.lapp) p.lapp.classList.remove('nere');
        R.protokoll = null;
        R.vilar = false;
      };
      const ned = () => {
        p.el.classList.remove('framme');
        const bilder = !nu && !calm() && !p.lyft && lyftBilder(p);
        if (p.lyft && !nu && !calm()) {
          // på väg upp: det vänder där det är
          p.lyft.reverse();
          p.tona.reverse();
        } else if (bilder) {
          p.el.style.overflowY = 'hidden';
          p.lyft = p.b.animate(bilder, { duration: 640, direction: 'reverse', fill: 'both' });
          p.tona = p.mork.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 640, easing: 'ease', direction: 'reverse', fill: 'both' });
        } else {
          klar();
          return;
        }
        p.lyft.finished.then(klar, klar);
      };
      if (p.bak && !nu && !calm()) vandning(p, false, ned);
      else ned();
      return;
    }
    const sum = fran ? fran.sum : R.summa;
    if (p || !sum) return;
    const mork = document.createElement('div');
    mork.className = 'rum-protokoll-mork';
    const el = document.createElement('div');
    // (från korktavlan har raden plats för Vänd bladet så snart någon av omgångarna har en baksida)
    const bak = fran && fran.kork ? fran.kork.lista.some((x) => RumUtvardering.av(x.r.id)) : RumUtvardering.av(sum.id);
    el.className = `rum-protokoll${bak ? ' har-bak' : ''}`;
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Protokoll');
    // från korktavlan står Häng tillbaka mellan pilarna till omgången före och efter (bladdra), och med en miss framme
    // är pilarna till missen före och efter (visaMiss)
    const kork = fran && fran.kork ? fran.kork : null;
    const tillbaka = `<button type="button" class="rt-tillbaka">${fran ? 'Häng tillbaka' : 'Lägg tillbaka'}</button>`;
    el.innerHTML = RumBlock.html(sum, { tat: innerWidth < 555, matcher: true }) +
      `<div class="rp-rad"><button type="button" class="hs-ropa" data-rp="hasse" aria-expanded="false">${PROT_ROP}</button>` +
      (kork || bak ? `<span class="rp-blad${kork ? '' : ' pult'}"><button type="button" class="rt-pil" data-pil="-1">←</button>${tillbaka}` +
        '<button type="button" class="rt-pil" data-pil="1">→</button></span>' : tillbaka) +
      (bak ? '<button type="button" class="hs-ropa rp-vand">Vänd bladet</button>' : '') + '</div>';
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'mouseover', 'wheel', 'touchstart', 'touchmove']) el.addEventListener(n, (e) => e.stopPropagation());
    R.el.append(mork, el);
    const rad = el.querySelector('.rp-rad');
    // Hasse, pratbubblan och spetsen: över bladet och under raden (rum-hasse-svar.js)
    const q = R.protokoll = { el, mork, b: el.querySelector('.rum-block'), lapp: fran ? fran.lapp : null, sum, rad, hs: RumHasseSvar.mount(el, { fore: rad, calm }), hk: false, dx: 0, kork, bak: false, miss: null, hojd: 0 };
    vandKnapp(q);
    protPilar(q);
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      // (ett svep med musen slutar med ett klick, som inte ska lägga tillbaka bladet)
      if (q.svept && e.timeStamp - q.svept < 500) return;
      const pil = e.target.closest('.rt-pil');
      if (pil) {
        if (!pil.disabled) stega(Number(pil.dataset.pil));
      } else if (e.target.closest('[data-rp="hasse"]')) protHasse(!q.hk);
      else if (e.target.closest('.rp-vand')) vandBladet();
      // ett klick på svaret: resten direkt
      else if (q.hs.i(e)) q.hs.hoppa();
      else if (e.target.closest('.rt-tillbaka')) {
        if (q.miss == null) protokollet(false);
        else visaMiss(null);
      // en miss på baksidan: matchens eget blad
      } else if (e.target.closest('.rum-block [data-miss]')) visaMiss(Number(e.target.closest('[data-miss]').dataset.miss));
      // en rad: matchbladet efter matchen
      else if (e.target.closest('.rum-block [data-rad]')) protMatch(Number(e.target.closest('[data-rad]').dataset.rad));
      else if (e.target.closest('.rum-block, .rp-rad')) return;
      // utanför: först tystnar Hasse, sedan går en miss tillbaka till översikten, och sist läggs bladet tillbaka
      else if (q.hk) protHasse(false);
      else if (q.miss != null) visaMiss(null);
      else protokollet(false);
    });
    // med musen: raden man pekar på tonas hela vägen över, så att det syns att den går att ta fram
    const pek = (rad) => {
      if (rad === q.pek) return;
      for (const c of q.b.querySelectorAll('.pek')) c.classList.remove('pek');
      q.pek = rad;
      if (rad != null) for (const c of q.b.querySelectorAll(`[data-rad="${rad}"]`)) c.classList.add('pek');
    };
    el.addEventListener('pointerover', (e) => {
      const c = e.pointerType === 'mouse' && !q.lyft && !q.vand ? e.target.closest('.rum-block [data-rad]') : null;
      pek(c ? c.dataset.rad : null);
    });
    el.addEventListener('pointerleave', () => pek(null));
    q.pekUt = () => pek(null);
    if (kork || bak) {
      // ett svep i sidled över bladet bläddrar, som pilarna (fingret åt vänster: omgången eller missen efter)
      let ned = null;
      el.addEventListener('pointerdown', (e) => { ned = e.isPrimary && !e.target.closest('.rp-rad') && !q.hs.i(e) ? [e.pointerId, e.clientX, e.clientY] : null; });
      el.addEventListener('pointercancel', () => { ned = null; });
      el.addEventListener('pointerup', (e) => {
        if (!ned || e.pointerId !== ned[0]) return;
        const [dx, dy] = [e.clientX - ned[1], e.clientY - ned[2]];
        ned = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        q.svept = e.timeStamp;
        stega(dx < 0 ? 1 : -1);
      });
    }
    passaProtokoll();
    R.vilar = true;
    urFokus(true);
    lager('protokollet', (ut) => protokollet(false, ut));
    const bilder = !calm() && lyftBilder(q);
    // det som tas fram är borta där det låg: bladet på pulten, eller kupongen på nålen
    if (q.lapp) q.lapp.classList.add('nere');
    else R.el.classList.add('protokoll-uppe');
    el.focus({ preventScroll: true });
    if (!bilder) {
      el.classList.add('framme');
      return;
    }
    // (medan det är på väg ska fönstret inte kunna rullas av att det ligger långt ner)
    el.style.overflowY = 'hidden';
    q.lyft = q.b.animate(bilder, { duration: 760, fill: 'both' });
    q.tona = mork.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease', fill: 'both' });
    q.lyft.finished.then(() => {
      if (q.ut) return;
      // framme: inget eget lager, så att texten står skarp och inget ritas om
      q.lyft.cancel();
      q.lyft = null;
      q.tona.cancel();
      el.style.overflowY = '';
      el.classList.add('framme');
    }, () => {});
  }
  // En rad i protokollet: matchbladet efter matchen (RumMatchblad.fram med efter) läggs fram över bladet, med
  // omgångens matcher i protokollets ordning, så att numret i bandet är radens. Krysset, Esc eller ett klick
  // utanför lägger bort det, och protokollet ligger kvar som det låg. En match ur ett gammalt protokoll som inte
  // längre finns i spelprogrammet får lagen och resultatet ur protokollet.
  function protMatch(i) {
    const p = R.protokoll;
    const sum = p && p.sum;
    if (!sum || p.ut || p.blad || p.lyft || p.vand || !window.RumMatchblad || !sum.rader[i]) return;
    const matcher = sum.rader.map((r) => {
      const m = state.all ? state.all.matches.find((x) => String(x.id) === String(r.id)) : null;
      if (m) return m;
      const s = /^(\d+)–(\d+)$/.exec(r.mal || '');
      return { id: String(r.id), home: r.hemma || r.h, away: r.borta || r.b, kickoff: null, comp: null, completed: true, status: 'STATUS_FULL_TIME', score: s ? { home: +s[1], away: +s[2] } : null };
    });
    if (p.hk) protHasse(false);
    if (p.pekUt) p.pekUt();
    p.blad = RumMatchblad.fram({
      inom: R.el, matcher, id: String(sum.rader[i].id), kupong: sum.nr ? `Kupong ${sum.nr}` : 'Kupong', tillbaka: 'protokollet',
      smal: () => Boolean(R.smal), calm, efter: sum,
      nar: (id) => {
        p.blad = null;
        if (p.ut) return;
        // (raden för matchen man lade bort, som kan vara en annan efter ett svep)
        const k = p.b.querySelector(`.rb-mk[data-rad="${sum.rader.findIndex((r) => String(r.id) === id)}"]`);
        (k || p.el).focus({ preventScroll: true });
      },
    });
  }

  // Så stort som ryms, men inte så litet att det inte går att läsa.
  function passaProtokoll() {
    const p = R.protokoll;
    if (!p) return;
    p.b.style.zoom = 1;
    const k = Math.min((p.el.clientWidth - 24) / p.b.offsetWidth, 1.5, Math.max((innerHeight - 74) / (p.bak ? p.hojd : p.b.offsetHeight), 0.8));
    // (baksidan är samma papper: lika stor, och med överkanten där framsidans är)
    if (p.bak) {
      RumUtvardering.passa(p.b, p.hojd, k);
      p.b.style.marginTop = `${r1(Math.max(0, (p.el.clientHeight - 12 - p.rad.offsetHeight - p.hojd * k) / 2) / k)}px`;
    }
    p.bredd = p.b.offsetWidth * Number(k.toFixed(3));
    p.b.style.zoom = k.toFixed(3);
    protHassePlats();
  }

  // ---------- bladet byts ----------
  //
  // Ett annat blad i samma ställe: omgången (bladdra), sidan eller missen (visaMiss). bak: baksidan, om omgången har en
  // (rum-utvardering.js). miss: platsen bland missarna, eller null för översikten. Framsidan läggs alltid dit först,
  // eftersom baksidan får dess höjd.
  function bytBlad(p, sum, bak, miss = null) {
    if (p.pekUt) p.pekUt();
    const tat = innerWidth < 555;
    const lagg = (html) => {
      const ny = document.createElement('div');
      ny.innerHTML = html;
      const blad = ny.firstElementChild;
      p.b.replaceWith(blad);
      p.b = blad;
    };
    lagg(RumBlock.html(sum, { tat, matcher: true }));
    p.sum = sum;
    p.bak = Boolean(bak && RumUtvardering.av(sum.id));
    if (p.bak) {
      p.hojd = p.b.offsetHeight;
      lagg(miss == null ? RumUtvardering.html(sum, { tat }) : RumUtvardering.match(sum, miss, { tat }));
    }
    p.miss = p.bak ? miss : null;
    if (p.miss == null) lagerUt('protokollet-miss');
    else lager('protokollet-miss', () => visaMiss(null));
    vandKnapp(p);
    protPilar(p);
    passaProtokoll();
    p.el.scrollTop = 0;
  }
  function vandKnapp(p) {
    const k = p.rad.querySelector('.rp-vand');
    if (k) k.disabled = !RumUtvardering.av(p.sum.id);
    p.el.setAttribute('aria-label', p.bak ? 'Utvärdering' : 'Protokoll');
  }
  // Bladet rör sig bort (ut), byts och rör sig in (inn), var och en [bildrutor, tid]. klar: när det ligger still. p.vand
  // är rörelsen så länge; läggs bladet tillbaka under tiden stannar det här.
  function bytMed(p, ut, byt, inn, klar) {
    const a = p.vand = p.b.animate(...ut);
    a.finished.then(() => {
      if (p.vand !== a) return;
      byt();
      const b = p.vand = p.b.animate(...inn);
      b.finished.then(() => {
        if (p.vand !== b) return;
        p.vand = null;
        klar();
      }, () => {});
    }, () => {});
  }
  // Bladet vänds runt sin mitt och ligger kvar i sitt ställe. bak: vilken sida som ska upp.
  function vandning(p, bak, klar) {
    const s = bak ? -1 : 1;
    const v = (grad) => `perspective(${r1(5200 / (Number(p.b.style.zoom) || 1))}px) rotateY(${grad}deg)`;
    bytMed(p,
      [[{ transform: v(0) }, { transform: v(90 * s) }], { duration: 170, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)', fill: 'forwards' }],
      () => bytBlad(p, p.sum, bak),
      [[{ transform: v(-90 * s) }, { transform: v(0) }], { duration: 230, easing: 'cubic-bezier(0.1, 0.5, 0.3, 1)' }],
      klar);
  }
  // Vänd bladet: protokollet på framsidan, utvärderingen på baksidan. efter: när det ligger still.
  function vandBladet(efter = null) {
    const p = R.protokoll;
    if (!p || p.ut || p.lyft || p.vand || !RumUtvardering.av(p.sum.id)) return;
    if (p.hk) protHasse(false);
    const klar = () => {
      if (efter) efter();
      nastaBlad(p);
    };
    if (calm()) {
      bytBlad(p, p.sum, !p.bak);
      klar();
    } else vandning(p, !p.bak, klar);
  }
  // Ett tryck på pilarna medan bladet rörde sig.
  function nastaBlad(p) {
    const n = p.nasta;
    p.nasta = 0;
    if (n) stega(n);
  }
  // Ett steg åt sidan: missen före eller efter när en miss ligger framme, annars omgången (från korktavlan).
  function stega(steg) {
    const p = R.protokoll;
    if (!p || p.ut) return;
    if (p.miss == null) bladdra(steg);
    else if (p.vand) p.nasta = steg;
    else visaMiss(p.miss + steg);
  }
  // En miss på baksidan: matchens eget blad (RumUtvardering.match) glider in där översikten låg, och pilarna, ←/→ eller
  // ett svep går till missen före och efter. i: platsen bland missarna, eller null tillbaka till översikten, som ligger där
  // den låg.
  function visaMiss(i) {
    const p = R.protokoll;
    if (!p || p.ut || p.lyft || !p.bak || i === p.miss) return;
    // (på väg till en miss till: tillbaka går alltid)
    if (p.vand) {
      if (i != null) return;
      p.vand.cancel();
      p.vand = null;
    }
    if (i != null && (i < 0 || i >= RumUtvardering.antal(p.sum.id))) return;
    if (p.hk) protHasse(false);
    const fran = p.miss;
    if (fran == null) p.rullad = p.el.scrollTop;
    const byt = () => {
      bytBlad(p, p.sum, true, i);
      if (i == null) p.el.scrollTop = p.rullad || 0;
      const k = i == null ? p.b.querySelector(`[data-miss="${fran}"]`) : null;
      (k || p.el).focus({ preventScroll: true });
    };
    glid(p, i == null || (fran != null && i < fran) ? -1 : 1, byt);
  }
  // Bladet glider ut åt sidan och nästa in från andra hållet (steg 1: från höger).
  function glid(p, steg, byt) {
    if (calm()) {
      byt();
      return;
    }
    const sida = (s) => `translateX(${r1((s * 70) / (Number(p.b.style.zoom) || 1))}px) rotate(${s * 1.5}deg)`;
    bytMed(p,
      [[{ transform: 'none', opacity: 1 }, { transform: sida(-steg), opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }],
      byt,
      [[{ transform: sida(steg), opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 210, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' }],
      () => nastaBlad(p));
  }

  // ---------- Hasse om poängen ----------
  //
  // Under protokollet ropar man till Hasse om raden Poäng (Hasse, hur räknas poängen?, eller H), och han
  // lutar sig in från baren nere till vänster och svarar (rum-hasse-svar.js): vad
  // rätt och poäng är, ett exempel ur omgången (RumBlock.exempel, sägs tyst) och vad han själv gör med det.
  // Svaret står till vänster om bladet, som då glider åt höger så långt som behövs, eller över bladet när
  // det inte ryms bredvid (i telefonen och i smala fönster), med raden under svaret. Tack, Hasse, Esc eller
  // ett klick utanför tystar honom, och han tystnar när bladet läggs tillbaka.
  const PROT_ROP = 'Hasse, hur räknas poängen?';
  const PROT_TACK = 'Tack, Hasse';
  function protSvaret() {
    const H = window.HasseRepliker;
    const rep = H && H.protokoll;
    if (!rep) return [];
    const ex = R.protokoll && R.protokoll.sum ? RumBlock.exempel(R.protokoll.sum) : null;
    const forst = H.ropSvar[Math.floor(Math.random() * H.ropSvar.length)];
    return [[forst], ...rep.forklaring, ...(ex ? [[ex]] : []), ...rep.rad];
  }
  // on: ropar till honom, annars tackar man. nu: utan rörelse (bladet läggs tillbaka).
  function protHasse(on, nu = false) {
    const p = R.protokoll;
    if (!p || p.ut || on === p.hk) return;
    // (poängen står på framsidan)
    if (on && p.bak) {
      vandBladet(() => protHasse(true));
      return;
    }
    p.hk = on;
    const ropa = p.rad.querySelector('[data-rp="hasse"]');
    ropa.textContent = on ? PROT_TACK : PROT_ROP;
    ropa.setAttribute('aria-expanded', String(on));
    if (!on) {
      lagerUt('protokollet-hasse');
      p.hs.ut(nu);
      protRad(p, false);
      protFlytt(p, 0, !nu);
      return;
    }
    lager('protokollet-hasse', () => protHasse(false));
    p.hs.svara(protSvaret());
    p.hs.fram();
    protHassePlats(true);
  }
  // Bladet och raden under det står mitt i fönstret och glider dx åt höger (paddingen till vänster
  // om dem; bladets egen transform hör till lyftet).
  function protFlytt(p, dx, anim) {
    if (Math.abs(dx - p.dx) < 0.5) return;
    const fran = `${r1(12 + 2 * p.dx)}px`;
    const till = `${r1(12 + 2 * dx)}px`;
    p.dx = dx;
    p.el.style.paddingLeft = dx ? till : '';
    if (anim && !calm()) p.el.animate([{ paddingLeft: fran }, { paddingLeft: till }], { duration: 460, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
  }
  // Raden under bladet, eller (fast) under svaret när det står över bladet.
  function protRad(p, fast) {
    p.rad.classList.toggle('fast', fast);
    if (!fast) p.rad.style.cssText = '';
  }
  // Svarets plats: bredvid bladet med överkanten vid
  // bladets, eller mitt över det. Bubblan täcker aldrig hans ansikte: står den ovanför honom slutar den
  // ovanför hans hår, och ryms svaret inte rullar det.
  function protHassePlats(anim = false) {
    const p = R.protokoll;
    if (!p || !p.hk) return;
    const hs = p.hs;
    const min = 24;
    const bw = p.bredd || p.b.getBoundingClientRect().width;
    // bredvid bladet när bubblan får minst sin vanliga bredd där, och bredare när det finns plats (så att
    // svaret ryms ovanför hans huvud); annars över bladet
    const ledigt = innerWidth - 12 - bw - 28 - 16;
    const over = ledigt < 400;
    hs.bubbla.style.width = over ? '' : `${r1(Math.min(520, ledigt))}px`;
    const w = hs.bubbla.offsetWidth;
    // där bladet börjar när svaret står bredvid
    const vanster = 16 + w + 28;
    protRad(p, over);
    let F = hs.figur(over);
    // raden under bubblan ska få plats på en rad till höger om spetsen; i ett smalt fönster blir han
    // så mycket mindre som behövs
    if (over) {
      const barn = [...p.rad.children].filter((e) => e.offsetWidth);
      const bredd = barn.reduce((sum, e) => sum + e.offsetWidth, 0) + 16 * (barn.length - 1);
      const plats = innerWidth - 16 - bredd - 10 - 28 - 4;
      if (F.hoger > plats) F = hs.figur(over, F.H * Math.max(0.7, plats / F.hoger));
    }
    const mitt = (p.el.clientWidth - bw) / 2;
    const dx = over ? 0 : Math.max(0, vanster - mitt);
    protFlytt(p, dx, anim);
    const x = over ? (innerWidth - w) / 2 : mitt + dx - 28 - w;
    const golv = over ? F.topp - 56 : x < F.hoger + 12 ? F.topp - 14 : innerHeight - 24;
    hs.bubbla.style.maxHeight = `${r1(Math.max(160, golv - min))}px`;
    const H = hs.bubbla.offsetHeight;
    const my = F.mun[1];
    const top = p.lyft ? min : p.b.getBoundingClientRect().top;
    const y = Math.max(min, over ? Math.min(golv - H, Math.max((min + golv - H) / 2, my - 170 - H)) : Math.min(top, golv - H));
    const { f2, under } = hs.placera(F, x, y, over, x + w + 40);
    if (over) {
      p.rad.style.top = `${r1(y + H + 8)}px`;
      if (under) {
        p.rad.style.paddingLeft = `${r1(f2[0] + 10)}px`;
        p.rad.style.columnGap = '16px';
      }
    }
  }
  // Vägen mellan pulten och fönstret: bladet ligger i pultens lutning och lossnar uppåt. → bildrutorna,
  // eller null om blocket inte ligger på pulten (kupongen i handen, omgången har bytts).
  function lyftBilder(p) {
    if (p.kork) return nalBilder(p);
    const kalla = R.el.querySelector('#rum-kupong > .rum-block');
    const a = kalla && kalla.getBoundingClientRect();
    if (!a || !a.width) return null;
    const b = p.b.getBoundingClientRect();
    const k = (a.width * 0.9) / b.width;
    const vrid = R.smal ? -1.2 : -4;
    // (lutningen gör att bladets mitt inte är rutans mitt: den ligger högre, och vridningen drar den åt sidan)
    const dx = a.left + a.width * (0.5 + vrid * 0.0085) - b.left - b.width / 2;
    const dy = a.top + a.height * 0.45 - b.top - b.height / 2;
    // (bladets zoom förstorar också längderna i dess transform)
    const z = Number(p.b.style.zoom) || 1;
    const t = (x, y, rx, rz, s) => `translate(${r1(x / z)}px, ${r1(y / z)}px) perspective(${r1(1340 / z)}px) rotateX(${rx}deg) rotate(${rz}deg) scale(${s.toFixed(3)})`;
    return [
      { offset: 0, transform: t(dx, dy, 41, vrid, k), easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
      { offset: 0.24, transform: t(dx * 0.96, dy - 42, 35, vrid - 1, k * 1.04), easing: 'cubic-bezier(0.25, 0.55, 0.3, 1)' },
      { offset: 1, transform: t(0, 0, 0, 0, 1) },
    ];
  }
  // Vägen mellan korktavlan och fönstret: kupongen lossnar från nålen, svänger lite och kommer fram som
  // protokollet. En omgång vars kupong inte hänger på tavlan (bläddrad dit, eller tavlan har ritats om) tonar
  // bara bort. → bildrutorna.
  function nalBilder(p) {
    const a = p.lapp && p.lapp.isConnected && p.lapp.getBoundingClientRect();
    if (!a || !a.width) return [{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }];
    const b = p.b.getBoundingClientRect();
    const k = (a.width * 0.9) / b.width;
    const vrid = parseFloat(p.lapp.style.getPropertyValue('--rot')) || 0;
    const dx = a.left + a.width / 2 - b.left - b.width / 2;
    const dy = a.top + a.height / 2 - b.top - b.height / 2;
    // (bladets zoom förstorar också längderna i dess transform)
    const z = Number(p.b.style.zoom) || 1;
    const t = (x, y, rz, s) => `translate(${r1(x / z)}px, ${r1(y / z)}px) rotate(${r1(rz)}deg) scale(${s.toFixed(3)})`;
    return [
      { offset: 0, opacity: 0, transform: t(dx, dy, vrid, k), easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
      { offset: 0.22, opacity: 1, transform: t(dx, dy + a.height * 0.15, vrid * -0.6, k * 1.08), easing: 'cubic-bezier(0.25, 0.55, 0.3, 1)' },
      { offset: 1, opacity: 1, transform: t(0, 0, 0, 1) },
    ];
  }
  // Pilarna under protokollet: bara åt det håll där det finns en omgång (från korktavlan) eller en miss, och ordet mellan
  // dem är vägen tillbaka.
  function protPilar(p) {
    const miss = p.miss != null;
    for (const b of p.rad.querySelectorAll('.rt-pil')) {
      const steg = Number(b.dataset.pil);
      b.disabled = miss ? p.miss + steg < 0 || p.miss + steg >= RumUtvardering.antal(p.sum.id) : !p.kork || !p.kork.lista[p.kork.i - steg];
      b.setAttribute('aria-label', `${miss ? 'Missen' : 'Omgången'} ${steg < 0 ? 'före' : 'efter'}`);
    }
    p.rad.querySelector('.rt-tillbaka').textContent = miss ? 'Till översikten' : p.lapp || p.kork ? 'Häng tillbaka' : 'Lägg tillbaka';
  }
  // Bläddrar i protokollen från korktavlan: steg −1 är omgången före, 1 omgången efter. Bladet glider ut åt sidan
  // och nästa in från andra hållet, och den kupong som hänger på tavlan för omgången är borta från nålen i stället.
  function bladdra(steg) {
    const p = R.protokoll;
    const k = p && p.kork;
    if (!k || p.ut || p.lyft) return;
    // (ett tryck medan bladet glider väntar tills det har kommit fram)
    if (p.vand) {
      p.nasta = steg;
      return;
    }
    const x = k.lista[k.i - steg];
    const sum = x && korkSumma(x);
    if (!sum) return;
    k.i -= steg;
    // (Hasses svar har ett exempel ur omgången: han tystnar först)
    if (p.hk) protHasse(false);
    // (ligger baksidan upp gör den det för nästa omgång också, om den har en)
    const byt = () => {
      bytBlad(p, sum, p.bak);
      if (p.lapp) p.lapp.classList.remove('nere');
      // (tavlan bakom bläddrar med, så att Häng tillbaka sätter kupongen på sin nål)
      const plats = korkTavla().findIndex((y) => y.r && y.r.id === x.r.id);
      if (plats >= 0) korkVand(0, Math.floor(plats / 4), true);
      p.lapp = korkLapp(x);
      if (p.lapp) p.lapp.classList.add('nere');
      protPilar(p);
      // (en pil som inte går längre tappar fokus: tangenterna ska ändå gälla bladet)
      if (!p.el.contains(document.activeElement)) p.el.focus({ preventScroll: true });
    };
    glid(p, steg, byt);
  }

  // ---------- tidningen ----------
  //
  // Helgarderat (rum-tidning.js) ligger på pulten till höger om högen med de inlämnade kupongerna: ett klick, eller L,
  // och den lyfts och läggs fram över rummet, som står still så länge. Det är samma tidning som på sajten
  // (helgarderat.html), för det finns bara en (2026-11-11): omslaget, Stryktipskupongen och ett matchblad per match, ur numret som
  // nattjobbet skriver inför omgången (data/poddsidor.json). Numret ligger kvar tills nästa kommer, också efter
  // omgången. Esc, Lägg tillbaka, bakåt eller ett klick utanför lägger tillbaka den. (Förut hade tidningen på pulten
  // egna avdelningar, Tipset, notiserna och Veckans analys, och ett eget nummer efter omgången, och var en annan än
  // sajtens.)
  let hgNumret = null;
  let hgAt = 0;
  let hgReq = null;
  // Numret, högst var femte minut. Ett nummer som inte gick att hämta byter inte ut det som ligger. → upplagan eller null
  function hamtaTidning() {
    if (!window.RumTidning || !RumTidning.hamta) return Promise.resolve(null);
    if (hgReq && Date.now() - hgAt < 5 * 60000) return hgReq;
    hgAt = Date.now();
    hgReq = RumTidning.hamta().catch(() => null).then((u) => {
      if (u) hgNumret = u;
      if (R.on) tidningPult();
      // (löpsedeln är samma nummer, rum-affischer.js)
      if (R.saker && R.saker.numret) R.saker.numret(hgNumret);
      return hgNumret;
    });
    return hgReq;
  }
  // Numret när man pekar på tidningen eller sätter fingret på den, så att det finns när den öppnas.
  function forberedTidning() {
    if (R.tidning) return;
    hamtaTidning();
  }
  // Omslaget på pulten, när det har ändrats (i fill, och när numret har kommit), 1,75 gånger omslaget (--z i
  // rum-tidning.css).
  function tidningPult() {
    const a = R.el && R.el.querySelector('#rum-helgarderat');
    if (!a || !window.RumTidning || !RumTidning.forsta) return;
    const html = `<span class="hf-pult">${RumTidning.forsta(hgNumret)}</span>`;
    if (a.skrivet === html) return;
    a.skrivet = html;
    a.innerHTML = html;
  }
  // Ett klick på tidningen, eller L: numret hämtas först (högst ett par sekunder), och sedan lyfts den från pulten och
  // läggs fram.
  function oppnaTidning() {
    const a = R.el && R.el.querySelector('#rum-helgarderat');
    if (!window.RumTidning || !RumTidning.tidning || !a || R.tidning) return;
    const fram = () => lyft(a, false).then(() => {
      if (!(R.on && !R.tidning && tidningen(true))) lyft(a, true);
    });
    vantaPaTidning(fram);
  }
  // Numret, högst två och en halv sekund; sedan gor(), om inget annat har hänt.
  function vantaPaTidning(gor) {
    const gans = new Promise((ok) => setTimeout(ok, 2500));
    R.tidningVantar = true;
    Promise.race([hamtaTidning(), gans]).catch(() => {}).then(() => {
      if (!R.tidningVantar) return;
      R.tidningVantar = false;
      if (R.on && !R.tidning) gor();
    });
  }

  // ---------- fasaden ----------
  //
  // Ett klick på namnet på dörren och man står ute på trottoaren och ser affären utifrån (rum-fasad.js): huset vid
  // S:t Eriksbron i samma ljus och väder som utsikten, och genom skyltfönstret gänget bakifrån, ritat av samma
  // 3D-scen (utifran). Fasaden tonar fram medan man tar ett steg bakåt från dörren, och ett klick var som helst,
  // Esc eller Tillbaka går in genom dörren igen. Rummet står still bakom så länge (R.vilar, som hos Hasse Backe)
  // och syns inte; gängets duk står då i skyltfönstret (glas) och ritas därifrån.
  //   glid: med rörelse in och ut (annars genast)
  function fasad(pa = true, glid = !calm()) {
    if (!pa) {
      const f = R.fasad;
      if (!f) return false;
      if (vidSedeln(f)) lagerUt('fasad-sedel');
      R.fasad = null;
      clearTimeout(R.fasadT);
      lagerUt('fasaden');
      R.vilar = false;
      R.el.classList.remove('fasad-tackt');
      if (glid && !(window.RumBak && RumBak.snabbt)) {
        f.el.classList.remove('in');
        f.el.classList.add('ut');
        // (gänget står kvar i fönstret medan fasaden ännu täcker rummet, rf-ut i rum-fasad.css)
        R.glasT = setTimeout(() => glas(f, false), 150);
        setTimeout(() => f.ut(), 520);
      } else {
        glas(f, false);
        f.ut();
      }
      return false;
    }
    if (R.fasad || !window.RumFasad || !R.on) return Boolean(R.fasad);
    if (R.glas) glas(R.glas.f, false);
    if (R.sak) sak(null, null);
    if (R.zoom) zoomTv(false);
    if (R.vnara) zoomVideo(false);
    const f = RumFasad.bygg(R.el, {
      // (i gängets egen duk, när den står i skyltfönstret: glas)
      gang: (ut) => R.fig && R.fig.utifran ? R.fig.utifran(ut, now(), neonOn(now())) : false,
      // (lika ofta som gänget ritas inne, KVAL)
      takt: () => (KVAL[R.kval] || KVAL[0]).takt,
      neon: () => neonOn(now()),
      natt: () => (window.RumFolk && RumFolk.nattGrad ? RumFolk.nattGrad() : 0),
      // högtidspyntet i fönstret och på dörren, utifrån (rum-inredning.js)
      pynt: (namn, x) => (R.inr && R.inr.pyntUtifran ? R.inr.pyntUtifran(namn, x) : null),
      // (och vilken högtid det är: julgranen och girlangen ute till jul)
      hogtid: () => (R.inr && R.inr.pyntNamn ? R.inr.pyntNamn() : null),
      // (och om allt har hunnit hängas upp: annars kunde dörren bli utan när man gick ut medan det hängdes upp)
      pyntKlart: () => Boolean(R.inr && R.inr.pyntKlart && R.inr.pyntKlart()),
      // veckans löpsedel i stället på trottoaren (rum-affischer.js; samma som hänger hos Hasse Backe)
      sedel: () => (R.saker && R.saker.sedel ? R.saker.sedel() : null),
      calm: () => RORELSE_AV.matches,
      // (en fast bild, ?rum-t: allt står på samma tid)
      still: still() ? R.frozen : null,
    });
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'mouseover', 'wheel', 'touchstart', 'touchmove']) f.el.addEventListener(n, (e) => e.stopPropagation());
    // (ett klick på löpsedelsstället går fram till det, och därifrån går ett klick var som helst tillbaka ut)
    f.el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (vidSedeln(f)) fasadSedel(false);
      else if (f.nara && e.target instanceof Element && e.target.closest('.rf-stall-knapp')) fasadSedel(true);
      else if (e.target instanceof Element && e.target.closest('.rf-port-knapp')) gymmet(true);
      else fasad(false);
    });
    // (framme: inget eget lager för toningen längre)
    if (glid) {
      f.el.classList.add('in');
      f.el.addEventListener('animationend', (e) => { if (e.target === f.el && e.animationName === 'rf-in') f.el.classList.remove('in'); });
    }
    R.fasad = f;
    lager('fasaden', (nu) => fasad(false, !nu));
    // Rummet står still när fasaden täcker det, och ritas inte heller (fasad-tackt i rum-fasad.css): förut
    // låg alla rummets lager kvar under fasaden, en och en halv gång fler bildpunkter än fasaden själv i en
    // telefon, och med dem ute tog sidan för mycket minne. Gängets duk står då i skyltfönstret (glas).
    // (utan rörelse genast, så att en fast bild har gänget i fönstret)
    clearTimeout(R.fasadT);
    const tackt = () => {
      if (R.fasad !== f) return;
      R.vilar = true;
      R.el.classList.add('fasad-tackt');
      glas(f, true);
    };
    if (glid) R.fasadT = setTimeout(tackt, 420);
    else tackt();
    return true;
  }
  // Gymmet AK Tretton (rum-gym.js), bakom porten till vänster om affären: ett klick på porten på fasaden och man går in
  // medan det mörknar; trappan i gymmet, Tillbaka, Esc och bakåt går ut på gatan igen. Gymmet ritas i gängets duk, som så länge flyttas
  // dit (verkstad i rum-3d.js), och fasaden släpper sina dukar (vila), så att telefonen aldrig har båda i minnet.
  function gymmet(pa = true, glid = !calm()) {
    if (!pa) {
      const G = R.gym;
      if (!G) return false;
      R.gym = null;
      lagerUt('affischen');
      lagerUt('gymmet');
      const hem = () => {
        if (G.g) {
          G.g.ut();
          G.g.kasta();
        }
        if (G.hem) {
          const { c, foralder, fore, stil } = G.hem;
          c.style.cssText = stil;
          foralder.insertBefore(c, fore && fore.parentNode === foralder ? fore : null);
          R.fig.verkstad().lana(false);
        }
        const f = R.fasad;
        if (f) {
          f.vila(false);
          f.el.classList.remove('till-porten');
          glas(f, true);
        }
        if (G.radio && R.on && window.RumRadio && RumRadio.lage().band === 'av') RumRadio.kraft();
        G.morker.classList.remove('pa');
        G.el.style.background = 'none';
        if (glid) setTimeout(() => G.el.remove(), 420);
        else G.el.remove();
      };
      if (!glid) hem();
      else {
        G.morker.classList.add('pa');
        setTimeout(hem, 390);
      }
      return false;
    }
    const f = R.fasad;
    if (R.gym || !f || !f.vila || !R.fig || !R.fig.verkstad) return Boolean(R.gym);
    const el = document.createElement('div');
    el.className = 'rum-gym';
    el.style.background = 'none';
    el.innerHTML = '<div class="gym-morker"></div>';
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'mouseover', 'wheel', 'touchstart', 'touchmove', 'click']) el.addEventListener(n, (e) => e.stopPropagation());
    R.el.append(el);
    const G = R.gym = { el, morker: el.firstChild };
    // (radion i affären är tyst så länge: gymmet har sin egen stereo)
    G.radio = Boolean(window.RumRadio && RumRadio.lage().band !== 'av');
    if (G.radio) RumRadio.av();
    lager('gymmet', (nu) => gymmet(false, !nu));
    const p = f.port();
    f.el.style.setProperty('--port-x', `${Math.round(p.x)}px`);
    f.el.style.setProperty('--port-y', `${Math.round(p.y)}px`);
    // Modulerna hämtas och gymmet byggs medan man går mot porten. Duken visar fasaden så länge: gymmet rör den först när
    // det startar.
    const bygg = async () => {
      const m = await import('./rum-gym.js');
      if (R.gym !== G) return null;
      const s = typeof KP !== 'undefined' && KP.data && KP.data.samtal;
      return m.gym({ v: R.fig.verkstad(), el, duk: document.getElementById('rum-3d'), calm: calm(), frys: still() ? R.frozen : null,
        ...m.tjanst(R.q.get('rum-gym-skuld') || (s && s.rummet ? String(s.rummet).replace(/^ws/, 'http').replace(/\/rum$/, '/skuld') : null)),
        upp: () => gymmet(false),
        somn: () => Boolean(window.RumFolk && RumFolk.somn && RumFolk.somn()),
        natt: () => (window.RumFolk && RumFolk.nattGrad ? RumFolk.nattGrad() : 0),
        // (den du är: samma val som i affären, och det följer med mellan rummen)
        vem: { jag: duNu, valj: (k) => Boolean(window.RumFolk && RumFolk.valj && RumFolk.valj(k.toLowerCase()) != null), ingen: glomDu },
        lager: (ut) => (ut ? lager('affischen', ut) : lagerUt('affischen')) });
    };
    let bygge = null;
    const inne = async () => {
      if (R.gym !== G) {
        // (man hann gå ut medan det byggdes)
        const g = await bygge.catch(() => null);
        if (g) {
          g.ut();
          g.kasta();
        }
        return;
      }
      glas(f, false);
      f.vila(true);
      el.style.background = '';
      const c = document.getElementById('rum-3d');
      G.hem = { c, foralder: c.parentNode, fore: c.nextSibling, stil: c.style.cssText };
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;transform:none;filter:none;opacity:1;visibility:visible;z-index:0';
      el.prepend(c);
      R.fig.verkstad().lana(true);
      const g = await bygge;
      if (R.gym !== G) {
        if (g) {
          g.ut();
          g.kasta();
        }
        return;
      }
      G.g = g;
      g.start();
      G.morker.classList.remove('pa');
      if (still()) document.body.dataset.gymKlar = '1';
    };
    const prova = () => inne().catch((err) => {
      console.warn('Gymmet: kunde inte ritas', err);
      if (R.gym === G) gymmet(false);
    });
    if (!glid) {
      G.morker.classList.add('pa');
      bygge = bygg();
      prova();
    } else {
      f.el.classList.add('till-porten');
      void G.morker.offsetWidth;
      G.morker.classList.add('pa');
      // (när förstoringen har kommit i gång: den går på grafikkortet och stannar inte av bygget)
      bygge = new Promise((k) => setTimeout(k, 50)).then(bygg);
      bygge.catch(() => {});
      setTimeout(prova, 430);
    }
    return true;
  }
  // Löpsedelsstället på trottoaren: kameran går fram till det (nara i rum-fasad.js), som till affischerna inne, och
  // ett klick var som helst, Esc eller Tillbaka går tillbaka till hela fasaden (inte in i affären).
  // (vidSedeln: också med en äldre rum-fasad.js i cachen, utan nara)
  const vidSedeln = (f) => Boolean(f && f.nara && f.nara());
  function fasadSedel(pa, glid = !calm()) {
    const f = R.fasad;
    if (!f || !f.nara) return false;
    if (!pa) {
      if (!f.nara()) return false;
      lagerUt('fasad-sedel');
      return f.nara(false, glid);
    }
    if (f.nara() || !f.nara(true, glid)) return f.nara();
    lager('fasad-sedel', (nu) => fasadSedel(false, !nu));
    return true;
  }
  // Gängets duk (rum-3d.js) lånas ut till fasadens skyltfönster medan rummet inte syns, och ritar gänget
  // utifrån där (utifran, lana): förut ritades glaset i duken inne i rummet och kopierades till en duk i
  // fasaden efter varje bild (drawImage från WebGL), 15–30 gånger i sekunden. Det arbetet på grafikkortet
  // fanns bara ute, och ute kraschade sidan i telefonen; nu gör fasaden samma sak som rummet, där duken
  // visar det som ritas i den. Tillbaka (pa false) står den där den stod, med sin stil, och gänget ritas
  // inifrån genast, innan rummet syns.
  function glas(f, pa) {
    clearTimeout(R.glasT);
    const c = document.getElementById('rum-3d');
    if (pa) {
      if (R.glas || !c || !R.fig || !R.fig.lana || !f.glas) return;
      R.glas = { f, c, hem: c.parentNode, fore: c.nextSibling, stil: c.style.cssText };
      R.fig.lana(true);
      f.glas(c);
      return;
    }
    const g = R.glas;
    if (!g) return;
    R.glas = null;
    g.f.glas(null);
    g.c.style.cssText = g.stil;
    g.hem.insertBefore(g.c, g.fore && g.fore.parentNode === g.hem ? g.fore : null);
    R.fig.lana(false);
    if (R.on && !R.vilar) {
      const t = now();
      const [vx, vy] = synlig();
      R.fig.draw(t, vx, vy, neonOn(t));
    }
  }

  // Tidningen lyfts från pulten mot en och syns inte där medan den är framme; bort: den läggs tillbaka. (UPPE: samma
  // funktioner i samma ordning som --vila i rum-tidning.css, så att den glider dit)
  const UPPE = 'perspective(1100px) translate3d(-434px, -60px, 260px) rotateX(4deg) rotateZ(0deg) scale(1.3)';
  function lyft(a, bort) {
    for (const x of a.getAnimations()) x.cancel();
    if (bort) a.classList.remove('uppe');
    if (calm()) {
      if (!bort) a.classList.add('uppe');
      return Promise.resolve();
    }
    const vila = getComputedStyle(a).getPropertyValue('--vila').trim();
    const k = [{ transform: vila, opacity: 1 }, { transform: UPPE, opacity: 0 }];
    // (över kupongen, notan och högen medan den är i luften)
    a.classList.add('lyfts');
    const an = bort ? a.animate(k.reverse(), { duration: 340, easing: 'cubic-bezier(0.25, 0.7, 0.35, 1)' })
      : a.animate(k, { duration: 260, easing: 'cubic-bezier(0.45, 0, 0.75, 0.55)', fill: 'forwards' });
    // (i en telefon som inte hinner rita blir det inte längre än så här)
    const klar = Promise.race([an.finished.catch(() => {}), new Promise((ok) => setTimeout(ok, 330))])
      .then(() => { if (!a.getAnimations().some((x) => x !== an && x.playState === 'running')) a.classList.remove('lyfts'); });
    if (bort) return klar;
    return klar.then(() => {
      a.classList.add('uppe');
      an.cancel();
    });
  }

  // Tidningen framme över rummet, från pulten: samma ark som på sajten.
  function tidningen(pa = true) {
    const a = R.el && R.el.querySelector('#rum-helgarderat');
    if (!pa) {
      if (!R.tidning) return false;
      if (a) lyft(a, true);
      R.tidning.remove();
      R.tidning = null;
      R.vilar = false;
      lagerUt('tidningen');
      return false;
    }
    if (R.tidning) return true;
    if (!window.RumTidning || !RumTidning.tidning) return false;
    const el = document.createElement('div');
    el.className = 'rum-tidningen';
    el.tabIndex = -1;
    // Lägg tillbaka står kvar i fönstrets nederkant medan man läser (.tn-fot i rum-tidning.css). Förut stod orden
    // bara under sista arket, i telefonen 46 skärmar ner, och där fyller arken hela bredden, så att det inte fanns
    // något bredvid att trycka på heller ("Jag fattar inte hur jag ska komma tillbaka", 2026-11-28).
    el.innerHTML = `<div class="hg" role="document" aria-label="Helgarderat">${RumTidning.tidning(hgNumret)}</div>` +
      '<div class="tn-fot"><button type="button" class="tn-tillbaka">Lägg tillbaka</button></div>';
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'mouseover', 'wheel', 'touchstart', 'touchmove']) el.addEventListener(n, (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      // En länk inne i tidningen (kupongens rader, omslaget och namnet i sidhuvudet): dit, utan att adressen ändras.
      // Källorna öppnas i en ny flik.
      const l = e.target.closest('a');
      if (l) {
        const h = l.getAttribute('href') || '';
        const s = h.startsWith('#hg-') ? el.querySelector(h) : null;
        if (h.startsWith('#')) e.preventDefault();
        if (s) {
          const y = s.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
          el.scrollTo({ top: y - 8, behavior: calm() ? 'auto' : 'smooth' });
        }
        return;
      }
      if (!e.target.closest('.hg-omslaget, .hg-kupong, .hg-ark') || e.target.closest('.tn-tillbaka')) tidningen(false);
    });
    if (a) a.classList.add('uppe');
    R.el.append(el);
    R.tidning = el;
    R.vilar = true;
    lager('tidningen', () => tidningen(false));
    passaTidning();
    // pilarna, mellanslag och Page Down bläddrar i tidningen
    el.focus({ preventScroll: true });
    return true;
  }
  // Omslaget så stort som ryms med början av nästa ark under sig, så att det syns att tidningen fortsätter
  // (RumTidning.passa, samma som på sajten). Raden med Lägg tillbaka ligger över nederkanten och räknas bort.
  function passaTidning() {
    const t = R.tidning;
    if (!t) return;
    const fot = t.querySelector('.tn-fot');
    RumTidning.passa(t.querySelector('.hg'), t.clientWidth - (R.smal ? 20 : 24), t.clientHeight - (fot ? fot.offsetHeight : 0));
  }

  // Gängets kupong med baksidan upp vänds på pulten: den lyfts och vänds
  // runt sin långa mitt, och framsidan ritas när den står på kant. Pennan
  // följer inte med i vändningen.
  function vandKupong(desk) {
    const p = pult();
    if (!p || R.vander) return;
    sparaVand(p);
    if (calm()) {
      fill();
      return;
    }
    const m = getComputedStyle(desk).transform;
    const at = (z, y) => ({ transform: `${m} translateZ(${z}px) rotateY(${y}deg)` });
    const pen = desk.querySelector('.pencil');
    if (pen) pen.style.visibility = 'hidden';
    R.vander = true;
    const upp = desk.animate([at(0, 0), at(40, 90)], { duration: 240, easing: 'cubic-bezier(0.45, 0, 0.9, 0.6)', fill: 'forwards' });
    upp.finished.then(() => {
      fill();
      const ned = desk.animate([at(40, -90), at(0, 0)], { duration: 380, easing: 'cubic-bezier(0.15, 0.5, 0.35, 1)' });
      upp.cancel();
      return ned.finished;
    }).catch(() => {}).finally(() => {
      R.vander = false;
      const p2 = desk.querySelector('.pencil');
      if (p2) p2.style.visibility = '';
    });
  }

  // En kupong i högen som du inte får vända på än (du ser inte hens tips):
  // den lyfts lite i kanten mot kupongen och faller tillbaka.
  function nudge(a) {
    if (calm() || a.getAnimations().length) return;
    const base = a.style.transform;
    a.animate([
      { transform: base, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
      { transform: `${base} translateZ(18px) rotateY(8deg) rotateX(-5deg)`, offset: 0.4, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
      { transform: base, offset: 0.78, easing: 'ease-out' },
      { transform: `${base} translateZ(3px)`, offset: 0.88, easing: 'ease-in' },
      { transform: base },
    ], { duration: 560 });
  }

  // T: tv:n nära, vriden mot en, så att text-tv:n går att läsa och knapparna
  // att trycka på. Kameran siktar på rutan där den hamnar när tv:n har vridits.
  function zoomTv(on) {
    // (var den inte nära ska inget röra sig: tv:n svängde annars runt när
    // kupongen togs i handen, och kameran väntade in vridningen)
    if (!on && R.zoom === false) return;
    // Följer tv:n med (den lilla i hörnet, rum-bild.js) står bara armen kvar: T och ett klick där bär
    // tillbaka den, och då går kameran fram till den (RumBild.hem, som kommer tillbaka hit)
    if (on && R.tv && R.tv.med() && window.RumBild && RumBild.hem) {
      RumBild.hem();
      return;
    }
    // Var fronten hamnar när tv:n har vridits fram mäts en gång, med kameran
    // hemma och rummet rakt (matTv), innan något börjar röra sig. Förut mättes
    // den vid varje tryck – tv:n vreds fram och tillbaka och rummet lades ut
    // två gånger extra – och med kameran där den var: stod den inte hemma
    // (trycket kom innan den var tillbaka från tv:n eller datorn) hamnade tv:n
    // för liten eller snett i bilden, och från videon utanför bilden.
    if (on && R.tv && !R.tvMatt) R.tvMatt = matTv();
    if (on && R.vnara) zoomVideo(false);
    if (on && R.reg && R.reg.on()) register(false);
    R.zoom = on;
    if (on) lager('tv', () => zoomTv(false));
    else lagerUt('tv');
    R.el.classList.toggle('tv-nara', on);
    // kameran ställer sig rakt framför, så att tv:n står rak (som med kupongen i handen)
    if (on) {
      R.tx = 0;
      R.ty = 0;
      if (calm()) R.mx = R.my = 0;
    }
    if (R.tv) R.tv.zoom(on);
    if (on) vrid(0, 0);
    else vridHem();
    if (on && R.tvMatt) aimTv(calm() ? null : 'zoom');
    else aim([800, 500], 1, [800, 500], calm() ? null : 'zoom');
  }
  // Fram till tv:n var man än är i rummet (den lilla tv:n som följer med, rum-bild.js): det som ligger
  // framme läggs bort först, översta först som med Tillbaka, och sedan går kameran fram till tv:n.
  // → var fronten hamnar i fönstret när kameran har gått fram (tvMal), eller null.
  function tillTv() {
    if (!R.on) return null;
    if (!R.zoom) {
      for (let i = 0; i < 6 && window.RumBak && RumBak.lager.length; i++) {
        const n = RumBak.lager.length;
        RumBak.ned();
        if (RumBak.lager.length >= n) break;
      }
      zoomTv(true);
    }
    return tvMal();
  }
  // Frontens ruta i fönstret där kameran är på väg (R.kamMal, satt av aim), med tv:n vriden fram: scenens
  // mått gånger kamerans förstoring, som i aim. Den lilla tv:n flyger dit när den bärs tillbaka.
  function tvMal() {
    const m = R.tvMatt;
    const k = R.kamMal;
    if (!m || !k || !R.zoom) return null;
    const x = R.ox + R.k * (800 + k.dx + k.z * (m.c[0] - 800));
    const y = R.oy + R.k * (500 + k.dy + k.z * (m.c[1] - 500));
    const b = m.b * k.z * R.k;
    const h = m.h * k.z * R.k;
    return { left: x - b / 2, top: y - h / 2, width: b, height: h };
  }
  // Frontens mitt och mått i scenen när tv:n är vriden fram: mätta med rummet
  // rakt – och står planen vridna mot videon (och borta, lattVideo), raka och
  // framme medan det mäts – och räknat utan kamerans förflyttning och förstoring.
  function matTv() {
    const pl = R.vnara ? [...R.el.querySelectorAll('.rum-world > .rum-pl')].filter((p) => p.dataset.bas) : [];
    const fore = pl.map((p) => [p.style.transform, p.style.transition, p.classList.contains('bort')]);
    for (const p of pl) {
      p.style.transition = 'none';
      p.style.transform = p.dataset.bas;
      p.classList.remove('bort');
    }
    setCam(0, 0);
    const r = R.tv.matt(rekt);
    const k = kamLage(document.getElementById('rum-kamera'));
    const [x, y] = centerOf(r);
    setCam(R.mx, R.my);
    if (pl.length) {
      pl.forEach((p, i) => {
        p.style.transform = fore[i][0];
        p.classList.toggle('bort', fore[i][2]);
      });
      void getComputedStyle(pl[0]).opacity;
      pl.forEach((p, i) => { p.style.transition = fore[i][1]; });
    }
    if (!r.width) return null;
    return { c: [800 + (x - 800 - k.dx) / k.z, 500 + (y - 500 - k.dy) / k.z], b: r.width / R.k / k.z, h: r.height / R.k / k.z };
  }
  // Så nära som ryms i fönstret. I telefonen går kameran fram till bilden och
  // inte till hela lådan: med hela tv:n i bild blev en rad text-tv sju
  // bildpunkter hög på höjden, och det gick knappt att läsa. Där fyller de
  // fyrtio tecknen bredden, så att panelen med knappsatsen hamnar utanför (ett
  // svep i sidled bläddrar, som pilarna: swipe). På bredden ryms hela lådan:
  // glaset börjar överst och panelen slutar nederst. Måtten i TV_BILD är
  // frontens egna (292 × 196, rum-tv.css): textens bredd, glasets höjd, höjden
  // från glasets överkant till panelens nederkant, bildens mitt räknad från
  // frontens och panelens högerkant likaså. Närmare än nara bildpunkter per
  // mått går kameran inte – så skarp ritas tv:n nära i telefonen (.skarp i
  // rum-tv.css).
  const TV_BILD = { b: 292, h: 196, text: 176, glas: 144, ner: 155, dx: -27, dy: -3, panel: 134, nara: 2.6 };
  const TV_DATOR = 4;
  function aimTv(cls) {
    const { c, b } = R.tvMatt;
    if (!matchMedia('(max-width: 700px), (max-height: 500px)').matches) {
      // På datorn fyller fronten höjden under namnet (som bara står där i
      // smalare fönster, rum.css), högst TV_DATOR bildpunkter per mått:
      // förut stannade kameran tidigare, och på en bärbar blev en rad
      // text-tv tolv till fjorton bildpunkter hög. Skarpare än så ritas den
      // inte nära (.skarp i rum-tv.css).
      const [bred, hog] = [innerWidth, innerHeight];
      const topp = matchMedia('(min-aspect-ratio: 8/5)').matches ? 28 : 72;
      let px = Math.min(TV_DATOR, (bred - 48) / TV_BILD.b, (hog - topp - 36) / TV_BILD.h);
      let y = topp + (hog - topp - 36) / 2;
      // Tillbaka står nere till höger: når hyllan under tv:n dit (152 mått åt
      // sidan och 106 ner från frontens mitt) slutar den ovanför eller före
      if (bred / 2 + 152 * px > bred - 140 && y + 106 * px > hog - 60) {
        const fore = (bred / 2 - 140) / 152;
        const ovan = (hog - topp - 60) / 204;
        if (ovan >= fore) {
          px = Math.min(px, ovan);
          y = Math.min(y, hog - 60 - 106 * px);
        } else px = fore;
      }
      aim(c, px / ((b / TV_BILD.b) * R.k), mid(0.5, y / hog), cls);
      return;
    }
    const T = TV_BILD;
    const [bred, hog] = [innerWidth, innerHeight];
    // under namnet, som inte står där i breda fönster (rum.css)
    const topp = matchMedia('(min-aspect-ratio: 8/5)').matches ? 6 : 56;
    let hela = Math.min(T.nara, (bred - 16) / T.b, (hog - topp - 6) / T.ner);
    // Tillbaka står nere till höger utom på höjden (.smal): når panelen in
    // under det på bredden slutar den ovanför
    if (!R.smal && bred / 2 + T.panel * hela > bred - 100) hela = Math.min(hela, Math.max((bred / 2 - 100) / T.panel, (hog - topp - 50) / T.ner));
    const bild = Math.min(T.nara, (bred - 8) / T.text, (hog - topp - 6) / T.glas);
    // hela lådan när texten ändå blir läsbar eller nästan lika stor
    const allt = hela >= 2 || hela >= bild * 0.87;
    const s = allt ? hela : bild;
    // scenens mått per mått i lådan
    const m = b / T.b;
    const y = Math.max(hog * 0.46, topp + (T.glas / 2) * s);
    aim([c[0] + (allt ? 0 : T.dx * m), c[1] + T.dy * m], s / (m * R.k), [mid(0.5)[0], (y - R.oy) / R.k], cls);
  }

  // V: videon nära. Rummet står kvar som det står och mörknar, medan tv:n och
  // lådan bredvid lyfts ur det (#rum-lyft, ovanpå resten av rummet och
  // draperiet #rum-vmork) och kommer fram mot en, så att de står rakt framför
  // och så stora som ryms över raden med tangenterna. Förut gick hela rummet
  // fram till dem och svängde runt dem, och gänget for förbi i förgrunden.
  function zoomVideo(on) {
    if (!R.video || (!on && !R.vnara)) return;
    if (on && R.zoom) zoomTv(false);
    if (on && R.reg && R.reg.on()) register(false);
    // Hörnet vrids först, medan stilen bara är ändrad där: rakHorn läser av
    // den direkt. Klassen vid-nara räknar om stilen för hela rummet, och satt
    // före gjordes det inne i klicket och en gång till i nästa bildruta –
    // kameran stod still en stund innan den gick, fram och hem (en tiondels
    // sekund i en svag telefon). Nu sätts den sist och räknas om en gång, i
    // bildrutan.
    rakHorn(on);
    if (!on) lattVideo(0);
    R.vnara = on;
    // Rummet bakom draperiet står still medan videon är framme: gänget,
    // sakerna i 3D, dammet och gatan ritas inte (frame), som bakom kupongen i
    // handen (urFokus) och i telefonen (lattVideo). På vägen hem kommer det
    // igång medan draperiet fortfarande är mörkt (så att ingen hoppar i bild),
    // men glesare (VBAK_TAKT) tills hörnet har landat (lyftHornet). Med rummet
    // stilla (rakHorn) ritar grafikkortet då nästan bara det som rör sig:
    // hörnet och draperiet. Se Rummet bakom står still i README.
    // (en fast bild, ?rum-t, ritas som vanligt)
    R.vbak = still() ? null : on ? 'still' : 'gles';
    clearTimeout(R.vbakT);
    if (!on) R.vbakT = setTimeout(() => { if (!R.vnara) R.vbak = null; }, GLID.ms + 900);
    if (on) lager('video', () => zoomVideo(false));
    else lagerUt('video');
    // hörnet ritas skarpt bara när rutan fyller bilden (tat i rum-video.js),
    // och i halva storleken igen när det har kommit hem
    clearTimeout(R.vskarp);
    if (on) R.video.skarp(false);
    else R.vskarp = setTimeout(() => { if (!R.vnara) R.video.skarp(false); }, 900);
    R.vf = R.video.zoom(on);
    if (on) aimVideo(calm() ? null : 'glid');
    else {
      aim([800, 500], 1, [800, 500], calm() ? null : 'glid');
      lyftHornet([800, 500], 1, [800, 500], calm() ? null : 'glid');
    }
    // (ovanpå rummet tills det har kommit hem igen)
    if (on) R.el.classList.add('vid-lyft');
    R.el.classList.toggle('vid-nara', on);
  }
  // Rummet står still medan tv:n och lådan är lyfta ur det: det vrids inte
  // rakt och följer inte musen (kamera), och bara världen med hörnet
  // (R.varldar[1], i #rum-lyft) vrids rakt mot en – och tillbaka till
  // rummets vinkel, där det landar (rakKlar). Vreds hela rummet rakt och
  // tillbaka mot musen (vrid, vridHem) och gick en fjärdedel närmare, som
  // förut, ritade Chrome om allt i rummet i varje bildruta på vägen fram och
  // tillbaka, och det hackade (se aimVideo).
  function rakHorn(on) {
    const lw = (R.varldar || [])[1];
    if (!lw) return;
    if (on && !R.lyftRak) {
      // (rummet stannar där det syns: en vridning efter musen slutar)
      const s = synlig();
      setCam(...s);
      [R.mx, R.my] = s;
      [R.tx, R.ty] = s;
      R.lyftRak = true;
      void getComputedStyle(lw).transform;
    }
    if (!R.lyftRak) return;
    const glid = !calm();
    if (!on && glid) {
      // Tillbaka börjar det där det syns – och står det rakt, en tusendel
      // snett, som i vrid: rakt behåller Chrome närbildens skärpa på vägen hem.
      const fran = lw.getAnimations().some((a) => a.playState === 'running') ? getComputedStyle(lw).transform : camT(0.001, 0.001);
      lw.classList.remove('rak');
      lw.style.transform = fran;
      void getComputedStyle(lw).transform;
    }
    const t = on ? camT(0, 0) : R.cam || camT(R.mx, R.my);
    sedan('rak', () => {
      lw.classList.toggle('rak', glid);
      lw.style.transform = t;
    }, glid);
  }
  // (vrids rummet medan hörnet är på väg hem – en annan närbild – landar det i den nya vinkeln)
  function rakMal() {
    const lw = (R.varldar || [])[1];
    if (R.lyftRak && !R.vnara && lw && R.cam) lw.style.transform = R.cam;
  }
  // Hemma: hörnet vrids med rummet igen, när det har vridits klart.
  function rakKlar() {
    const lw = (R.varldar || [])[1];
    if (!lw || !R.lyftRak || R.vnara) return;
    const pa = lw.getAnimations().filter((a) => a.playState === 'running');
    if (pa.length) {
      Promise.all(pa.map((a) => a.finished.catch(() => {}))).then(rakKlar);
      return;
    }
    R.lyftRak = false;
    lw.classList.remove('rak');
    const w = R.varldar[0];
    for (const k of ['transition', 'translate', 'rotate', 'transform']) lw.style[k] = w.style[k];
    lw.classList.toggle('vrider', w.classList.contains('vrider'));
  }
  // Videohörnet en bit framför rummet (#rum-lyft, inne i kameran): punkten p
  // hamnar på to med förstoringen z, samma väg som kameran går till tv:n
  // (zoomVag), på samma tid som kameran och tv:n och lådan svänger (.vhs-kam).
  // När det är hemma igen ligger det i rummet igen, under det som står
  // framför (vid-lyft). (Hette först lyft, som tidningens funktion ovan: den
  // senare tog över namnet, och tidningen gick inte att öppna, 2026-11-16.)
  function lyftHornet(p, z, to, cls) {
    const w = document.getElementById('rum-lyft');
    if (!w) return;
    const dx = r1(to[0] - 800 - z * (p[0] - 800));
    const dy = r1(to[1] - 500 - z * (p[1] - 500));
    const hem = !dx && !dy && z === 1;
    const satt = () => {
      // (där hörnet är just nu: det läses bara av mitt på vägen – det räknar
      // om stilen i klicket, och i en svag telefon stod det still en stund
      // innan det gick hem)
      const fran = !cls ? null : R.lyftVag ? kamLage(w) : R.lyftNu || { dx: 0, dy: 0, z: 1 };
      if (R.lyftVag) R.lyftVag.cancel();
      R.lyftVag = null;
      R.lyftNu = { dx, dy, z };
      w.style.transform = kamT(dx, dy, z);
      const landat = () => {
        if (!hem || R.vnara) return;
        R.el.classList.remove('vid-lyft');
        // (rummet bakom ritas som vanligt igen, R.vbak i zoomVideo)
        clearTimeout(R.vbakT);
        R.vbak = null;
        rakKlar();
      };
      if (!cls) return landat();
      const a = (R.lyftVag = w.animate(zoomVag(fran, { dx, dy, z }), { duration: GLID.ms, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }));
      a.finished.then(() => {
        if (R.lyftVag !== a) return;
        R.lyftVag = null;
        landat();
      }, () => {});
    };
    sedan('lyft', satt, Boolean(cls));
  }
  function aimVideo(cls) {
    // hörnet i planet -598 (1,035 gånger), och det som syns av scenen;
    // förstoringen högst f.z (rum-video.js), annars sex. Ska bilden fylla
    // fönstret (f.fyll) räknas hela fönstret, med en smal kant så att bildens
    // gräns syns runt om, och annars allt utom raden med tangenterna längst ner
    const f = R.vf;
    const [x0, x1] = [f.x0, f.x1].map((x) => 800 + (x - 800) * 1.035);
    const [y0, y1] = [f.y0, f.y1].map((y) => 500 + (y - 500) * 1.035);
    const [vx0, vx1] = [-R.ox / R.k, (innerWidth - R.ox) / R.k];
    const [vy0, vy1] = f.fyll ? [-R.oy / R.k, (innerHeight - R.oy) / R.k] : [(8 - R.oy) / R.k, (innerHeight - 52 - R.oy) / R.k];
    const m = f.fyll ? 0.96 : 0.98;
    const z = Math.min(f.z || 6, ((vx1 - vx0) * m) / (x1 - x0), ((vy1 - vy0) * m) / (y1 - y0));
    const p = [(x0 + x1) / 2, (y0 + y1) / 2];
    const to = [(vx0 + vx1) / 2, (vy0 + vy1) / 2];
    // Rummet står kvar där det står och mörknar bara, och hörnet går hela
    // vägen. (Till 2026-11-16 gick rummet en fjärdedel närmare och halvvägs
    // mot hörnet, som mot datorn, och vreds rakt: då ritade Chrome om hela
    // rummet i varje bildruta på vägen fram och tillbaka, ungefär dubbelt så
    // mycket som när kameran förut gick in i hörnet och rummet låg utanför
    // bilden, och bildrutor föll bort där hörnet krymper fortast.)
    aim([800, 500], 1, [800, 500], cls);
    lyftHornet(p, z, to, cls);
    // Draperiet: över scenen, ljusast mitt i fönstret. Det ritas i en
    // åttondel av storleken och förstoras (VMORK): Safari ritar ett lager i
    // sin egen storlek gånger pixeltätheten, och i scenens mått hade det
    // tagit 50–60 MB i en iPhone.
    const vm = document.getElementById('rum-vmork');
    if (vm) {
      const k = (v) => `${r1(v / VMORK)}px`;
      Object.assign(vm.style, {
        left: '0px', top: '0px', width: k(W), height: k(H),
        background: `radial-gradient(ellipse ${k((vx1 - vx0) * 0.75)} ${k((vy1 - vy0) * 0.75)} at ${k((vx0 + vx1) / 2)} ${k(vy0 + (vy1 - vy0) * 0.48)}, rgba(10, 8, 6, 0.55), rgba(10, 8, 6, 0.88))`,
      });
    }
    lattVideo(f.fyll ? 2 : 1);
  }
  // hur många gånger draperiet förstoras (.rum-vmork i rum.css), och hur många bilder
  // i sekunden gänget och sakerna ritas på vägen hem från videon (R.vbak)
  const VMORK = 8;
  const VBAK_TAKT = 10;

  // Nära videon med WebKit (i iPhone slut på minne annars): över 1 GB frigör
  // WebKit minne var trettionde sekund och ritar då om allt som syns, med
  // toppar på ungefär en halv GB, och iPhone dödar sidan runt 1,4–1,5 GB. Så
  // när kameran har stannat tonar det som syns mörkt bakom draperiet bort
  // (tona, bort), allt utom väggen och hörnet, och 3D-delarna, gatan och
  // neonen står still (frame).
  // Finns en spelare släpps också det WebKit håller ritat bakom kameran (kvar,
  // utanKvar; hörnet håller sitt eget, haller i rum-video.js) – kameran börjar
  // då gå hem lite senare, när det är ritat (sedan i aim). När rutan fyller
  // fönstret (2) tonar också väggen bort, medan kameran går dit, och kommer
  // tillbaka när den har gått tillbaka.
  function lattVideo(niva) {
    if (!LATT && !WEBKIT) return;
    clearTimeout(R.lattT);
    clearTimeout(R.tonaT);
    clearTimeout(R.ljusT);
    const pl = [...R.el.querySelectorAll('.rum-world > .rum-pl')];
    const vagg = pl[0];
    R.vniva = niva;
    if (!niva) {
      for (const p of pl) p.classList.remove('bort', 'tona');
      R.vlatt = 0;
      R.utanKvar = false;
      return;
    }
    if (niva === 2) {
      vagg.classList.add('tona');
      R.tonaT = setTimeout(() => vagg.classList.add('bort'), 450);
    }
    const framme = () => {
      if (performance.now() - R.aimT < 700) {
        R.lattT = setTimeout(framme, 200);
        return;
      }
      R.vlatt = niva;
      const allt = niva === 2 || R.video.spelare();
      const ut = pl.filter((p) => p !== vagg && !p.querySelector('#rum-vhs') && !p.classList.contains('bort'));
      for (const p of ut) p.classList.add('tona');
      R.ljusT = setTimeout(() => { if (R.vlatt) for (const p of ut) p.classList.add('bort'); }, 450);
      if (allt) {
        R.utanKvar = true;
        if (R.kvar) {
          R.kvar.cancel();
          R.kvar = null;
        }
        R.kvarN = (R.kvarN || 0) + 1;
      } else {
        R.utanKvar = false;
        kvar(true);
      }
      if (niva === 1 && vagg.classList.contains('tona')) {
        vagg.classList.remove('bort');
        void vagg.offsetWidth;
        vagg.classList.remove('tona');
      }
    };
    R.lattT = setTimeout(framme, 700);
  }

  // R: kameran svänger fram till datorn på disken och ställer sig framför
  // skärmen (rum-register.js, datorn i rum-dator.js), och rummet går lite mot
  // disken under tiden. Tillbaka svänger den till datorns plats med rummet
  // där det står när det har gått tillbaka – den mäts med kameran där en
  // kort stund, innan den glider dit (med världen vriden dit den vrids, vridHem).
  function register(on) {
    if (!R.reg || !R.reg.ready() || on === R.reg.on()) return;
    if (on) lager('registret', () => register(false));
    else lagerUt('registret');
    if (on) {
      if (R.zoom) zoomTv(false);
      if (R.vnara) zoomVideo(false);
      const r = R.reg.at();
      R.reg.open(true, r);
      hogenBort(true);
      vrid(R.tx, R.ty);
      const p = centerOf(r);
      const c = mid();
      aim(p, 1.25, [p[0] + (c[0] - p[0]) * 0.5, p[1] + (c[1] - p[1]) * 0.5], calm() ? null : 'glid');
      return;
    }
    hogenBort(false);
    const w = document.getElementById('rum-kamera');
    const cam = w.style.cssText;
    const fran = synlig();
    const hem = hemVrid();
    aim([800, 500], 1, [800, 500]);
    if (hem) setCam(...hem);
    const r = R.reg.at();
    w.style.cssText = cam;
    void w.offsetWidth;
    if (hem) vridHem(fran);
    aim([800, 500], 1, [800, 500], calm() ? null : 'glid');
    R.reg.open(false, r);
  }

  // ---------- närbilderna ----------
  //
  // Uret, skårtavlan, oraklet, visitkortet, pokalhyllan, korktavlan, löpsedlarna på
  // skivan (IFK 1982, Nacional 1988, VM 94 och Chelsea 1998) och dörren (data-sak) – och kupongen på pulten när den inte går
  // att ta i handen: kameran ställer sig rakt framför och går fram tills
  // saken fyller det mesta av fönstret, och det som är ritat i 3D
  // (rum-inredning.js) ritas om skarpare. Ingen av
  // dem leder ut ur rummet: Esc eller ett klick går tillbaka.
  //   el saken, mal det kameran siktar på (annars saken), h hur mycket av
  //   höjden den får, duk duken i 3D (eller flera), ram(rutan, topp, höjd, med)
  //   zoomen och var sakens mitt står (det som står bredvid den, med: rutan kring det
  //   som ska med i bilden, mätt som saken), pult saken ligger på
  //   pulten (inget tonar bort), tv tv:n står framför den (och tonar bort),
  //   under foten står så här mycket av sakens höjd längre ner (remsan på skivan),
  //   radio radions reglage, bak tillbaka går hit om man kom härifrån
  const SAKER = {
    ur: { el: '.rum-ur', h: 0.78, duk: 'ur' },
    // (skårtavlan är låg: lite mer än halva höjden, ungefär lika nära som de andra)
    skar: { el: '.rum-skar', h: 0.58, duk: 'hogra' },
    ram: { el: '.rum-ram', h: 0.94, duk: 'ram' },
    pokal: { el: '.rum-pokal', mal: '.rum-pk-yta', h: 0.78, duk: 'hogra', tv: true },
    // (pilarna ryms under tavlan utan att den blir mindre: inget fot, sak)
    kork: { el: '.rum-kork', h: 0.86, duk: 'hogra', pilar: () => korkTavla().length > 4 },
    vm94: { el: '#rum-vm94', h: 0.94, duk: 'skiva' },
    // (kortet fyller inte hela höjden: det är litet, och uret och ramen kommer med i kanten)
    kort: { el: '#rum-kort', mal: '#rum-kort .vk', h: 0.72, duk: 'ram' },
    kupong: { el: '#rum-kupong', h: 0.94, pult: true },
    ifk: { el: '#rum-ifk', h: 0.86, duk: 'skiva' },
    chelsea: { el: '#rum-chelsea', h: 0.86, duk: 'skiva' },
    // (en hel tidningssida: hög, så att rubriken och fotot blir stora)
    nacional: { el: '#rum-nacional', h: 0.94, duk: 'skiva' },
    // kassettradion (rum-radio.js): gänget står kvar, skalan och reglagen kommer när kameran är framme, och
    // bladet med stationerna på väggen bredvid den kommer med i bilden
    radio: { el: '#rum-radio', h: 0.98, duk: ['skiva', 'radiolapp'], radio: true, med: '.rum-radiolapp', ram: (r, top, h, m) => (window.RumRadio ? RumRadio.ram(r, top, h, m) : null) },
    // bladet (radiolapp i rum-inredning.js): som radion, men bara bladet när raderna blir för små att läsa
    // bredvid radion (i telefonen), och tillbaka till radion om man kom därifrån
    radiolapp: { el: '#rum-radio', h: 0.98, duk: ['skiva', 'radiolapp'], radio: true, bak: 'radio', med: '.rum-radiolapp', ram: (r, top, h, m) => (window.RumRadio ? RumRadio.ram(r, top, h, m, true) : null) },
  };
  // Tv:n hänger snett ovanför pokalhyllan, och dess underkant skulle skära in
  // överst i närbilden: medan kameran står vid hyllan tonar tv:n bort, del för del – opacitet på lådan själv skulle platta
  // till den i 3D medan den tonar.
  function tvBort(bort, glid) {
    if (!bort && !R.tvBort) return;
    const delar = R.el.querySelectorAll('#rum-tvsken, .tv-fot > *, .rum-tv3 > *');
    for (const a of R.tvBort || []) a.cancel();
    R.tvBort = null;
    const ms = glid && !calm() ? (bort ? 250 : 500) : 0;
    const anims = [...delar].map((d) => d.animate(bort ? [{ opacity: 0 }] : [{ opacity: 0, offset: 0 }], { duration: ms, fill: bort ? 'forwards' : 'none' }));
    if (bort) R.tvBort = anims;
  }

  // ---------- skärpedjupet ----------
  //
  // Det man håller i (kupongen i handen, protokollet) ligger nära, och rummet bakom glider ur skärpan, mer ju
  // längre bort det är: [plan i .rum-world, oskärpan i scenens px]. Ett filter på ett plan plattar till det
  // som står i 3D i det, så tv:n får oskärpan del för del (som i tvBort) och videohörnet på sin ritning, som har
  // ett eget perspektiv (.vhs-in). När rummet bakom har glidit ur skärpan står det still (R.stilla: gänget,
  // sakerna, dammet och gatan), så att oskärpan inte räknas om i varje bildruta. Inte på steg 2 och 3 (KVAL):
  // där är varje pass på grafikkortet för mycket.
  const FOKUS = { plan: [[0, 6], [3, 4], [4, 2]], tv: 5, vhs: 6, in: 800, ut: 500 };
  function urFokus(ur, nu = false) {
    if (Boolean(ur) === Boolean(R.urFokus) || !R.el) return;
    clearTimeout(R.stillaT);
    const ms = nu || calm() ? 0 : ur ? FOKUS.in : FOKUS.ut;
    if (!ur) {
      stillaBakom(false);
      for (const a of R.urFokus) {
        if (!ms) a.cancel();
        else {
          // tillbaka därifrån den är, fortare (filtret tas sedan bort helt: också utan oskärpa
          // plattar det till och är ett eget pass på grafikkortet)
          a.playbackRate = -FOKUS.in / FOKUS.ut;
          a.play();
          a.finished.then(() => a.cancel(), () => {});
        }
      }
      R.urFokus = null;
      return;
    }
    if (R.kval >= 2) return;
    // oskärpan i det lokala måttet: tv:n och videohörnet ritas större och förminskas
    const S = R.el.querySelector('#rum-stage').getBoundingClientRect().width / W || 1;
    const lokal = (e, r) => {
      const k = e.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth / S : 1;
      return r / (k > 0.01 ? k : 1);
    };
    const plan = R.el.querySelectorAll('.rum-world > .rum-pl');
    const mal = [
      ...FOKUS.plan.filter(([i]) => plan[i]).map(([i, r]) => [plan[i], r]),
      ...[...R.el.querySelectorAll('.tv-fot > *, .rum-tv3 > *')].filter((e) => e.offsetWidth).map((e) => [e, lokal(e, FOKUS.tv)]),
      ...[...R.el.querySelectorAll('.rum-pl-vhs .vhs-in')].map((e) => [e, lokal(e, FOKUS.vhs)]),
    ];
    R.urFokus = mal.map(([e, r]) => e.animate([{ filter: 'blur(0px)' }, { filter: `blur(${r1(r)}px)` }], { duration: ms, easing: 'ease', fill: 'forwards' }));
    R.stillaT = setTimeout(() => stillaBakom(true), ms + 100);
  }
  // Rummet bakom står still (frame ritar inte gänget och sakerna, och gatan vilar som när den inte syns, sikt).
  function stillaBakom(pa) {
    if (Boolean(pa) === Boolean(R.stilla)) return;
    R.stilla = pa;
    const ute = document.getElementById('rum-ute');
    if (ute) ute.classList.toggle('vila', pa || (R.dold.has(R.uteSyn) && !still()));
  }
  function sakFot() {
    let f = document.getElementById('rum-sakfot');
    if (!f) {
      f = document.createElement('div');
      f.className = 'rum-sakfot';
      f.id = 'rum-sakfot';
      R.el.append(f);
    }
    return f;
  }
  // namn = null: tillbaka (cls = null: genast)
  function sak(namn, cls = calm() ? null : 'glid') {
    const was = R.sak;
    if (!namn && !was) return;
    const fot = sakFot();
    fot.classList.remove('on');
    clearTimeout(R.skarp);
    // (hemma hänger de fyra senaste: från en äldre sida kommer de upp igen på vägen dit)
    if (was === 'kork' && namn !== 'kork' && R.korkSida) korkVand(0, 0, !cls);
    // den förra saken ritas som vanligt igen, när kameran har gått därifrån (oskarp)
    const duk = was && SAKER[was] && SAKER[was].duk;
    if (duk && was !== namn) oskarp(duk, cls);
    // (radion och bladet bredvid den)
    const radio = (n) => Boolean(n && SAKER[n] && SAKER[n].radio);
    if (radio(was)) {
      radioNara(false);
      // (det fina försvinner när kameran är tillbaka)
      clearTimeout(R.rDetalj);
      if (!radio(namn)) R.rDetalj = setTimeout(() => { if (!radio(R.sak) && R.fig) R.fig.radioDetalj(false); }, cls ? 700 : 0);
    }
    R.el.classList.toggle('radio-nara', radio(namn));
    R.sak = namn || null;
    if (!namn) {
      lagerUt('sak');
      hemUtanSken(cls);
      tvBort(false, cls);
      vridHem();
      aim([800, 500], 1, [800, 500], cls);
      return;
    }
    const S = SAKER[namn];
    if (S && S.radio && !radioRuta()) return;
    if (S && S.radio) R.fig.radioDetalj(true);
    const a = S && R.el.querySelector(S.el);
    const mal = S && S.mal ? R.el.querySelector(S.mal) : a;
    // (uret finns först när inredningen är ritad, och då frågar three() igen)
    if (!a || !mal) return;
    const bak = S.bak && was === S.bak ? S.bak : null;
    lager('sak', () => sak(bak));
    if (R.zoom) zoomTv(false);
    if (R.vnara) zoomVideo(false);
    // saken mätt med kameran i vila och rummet rakt – och sedan går kameran dit från där den syns:
    // var den på väg tillbaka från en närbild (ett nytt klick på saken medan den krymper) eller vreds
    // rummet efter musen, stod den annars först vid målet för den glidningen och hoppade
    const w = document.getElementById('rum-kamera');
    const cam = w.style.cssText;
    const kamNu = w.getAnimations().some((x) => x.transitionProperty === 'transform' || x === R.kamVag) ? getComputedStyle(w).transform : null;
    const vridNu = synlig();
    aim([800, 500], 1, [800, 500]);
    setCam(0, 0);
    const r = mal.getBoundingClientRect();
    const p = centerOf(r);
    const med = S.med && R.el.querySelector(S.med);
    const m = med ? med.getBoundingClientRect() : null;
    setCam(...vridNu);
    w.style.cssText = cam;
    if (cls && kamNu && kamNu !== 'none') w.style.transform = kamNu;
    void w.offsetWidth;
    // Rummet vrids rakt medan kameran går fram (.sak-nara i rum.css) och står
    // sedan still: så länge det rör sig ritar webbläsaren det suddigt.
    clearTimeout(R.hemT);
    if (R.hemAv) R.hemAv();
    R.el.classList.remove('sak-hem');
    R.el.classList.add('sak-nara');
    R.tx = R.ty = R.mx = R.my = 0;
    setCam(0, 0);
    // gänget och pulten går kameran förbi (de tonar bort) – inte när saken
    // ligger på pulten
    for (const pl of R.el.querySelectorAll('.rum-world > .rum-pl:not(.rum-pl3d)')) {
      const z = /translateZ\((-?[\d.]+)px\)/.exec(pl.style.transform);
      // (radion står i gängets duk, i fönsterbänkens plan: det planet står kvar)
      pl.classList.toggle('forbi', !S.pult && Boolean(z) && Number(z[1]) > (S.radio ? -300 : -560));
    }
    tvBort(Boolean(S.tv), cls);
    // så stor som ryms mellan namnet och foten, med det som står under
    const pilar = Boolean(S.pilar && S.pilar());
    const html = pilar
      ? '<span class="rp-blad"><button type="button" class="rt-pil" data-kork="-1" aria-label="Äldre kuponger">←</button><button type="button" class="rt-pil" data-kork="1" aria-label="Nyare kuponger">→</button></span>' : '';
    const top = 64;
    const h = innerHeight - top - 64;
    const ram = (S.ram && S.ram(r, top, h, m)) || { zoom: Math.min((innerWidth * 0.9) / r.width, (h * S.h) / r.height), x: innerWidth / 2, y: top + h / 2 };
    const { zoom } = ram;
    fot.innerHTML = html;
    fot.style.top = `${r1(ram.y + r.height * zoom * (0.5 + (S.under || 0)) + 14)}px`;
    if (html) fot.classList.add('on');
    if (pilar) korkRita();
    aim(p, zoom, [(ram.x - R.ox) / R.k, (ram.y - R.oy) / R.k], cls);
    // duken i 3D ritas skarpare när kameran är framme
    if (S.duk) efterGlid('skarp', () => { if (R.sak === namn && R.inr) R.inr.skarp(S.duk, zoom * R.k * 1.035 * (devicePixelRatio || 1)); }, cls);
    if (S.radio) R.rSkarp = setTimeout(() => { if (R.sak === namn) radioNara(true); }, cls ? 640 : 0);
  }

  // fn() när kameran har glidit klart dit aim satte den, och genast utan glidning. Efter en fast tid
  // kom den för tidigt i Safari, där glidningen börjar först när en bildruta har gått fort (sedan):
  // då ritades saken skarp medan kameran ännu gled. Den första frågan kommer efter det som anropar
  // (som kan sätta kameran efteråt, sak). Det som väntar i samma fack (R[fack]) ersätts.
  function efterGlid(fack, fn, glid, extra = 20) {
    clearTimeout(R[fack]);
    if (!glid) return fn();
    const vanta = () => {
      const kvar = R.aimT === Infinity ? 50 : R.aimT + GLID.ms + extra - performance.now();
      if (kvar > 0) R[fack] = setTimeout(vanta, kvar);
      else fn();
    };
    R[fack] = setTimeout(vanta, 0);
  }
  // Den förra sakens duk i 3D ritas som vanligt igen först när kameran har gått tillbaka: i början av
  // vägen är saken nästan lika stor som nära, och i den vanliga skärpan blev den suddig på en gång
  // (uret, ramen, skivan). En duk som det man då står vid också har står kvar (kortet och ramen,
  // radion och bladet).
  function oskarp(duk, glid) {
    for (const d of [].concat(duk)) {
      efterGlid(`oskarp-${d}`, () => {
        const nu = R.sak && SAKER[R.sak] && SAKER[R.sak].duk;
        if (R.inr && ![].concat(nu || []).includes(d)) R.inr.skarp(d, 0);
      }, glid, 120);
    }
  }
  // På vägen tillbaka från en närbild lyser inget av det man pekar på (.sak-hem i rum.css): saken
  // under musen tändes annars medan den krympte, och ljuset (ett filter) räknades om på den stora
  // saken i varje bildruta. Det lyser igen när kameran är hemma och musen eller tangenterna används.
  function hemUtanSken(glid) {
    R.el.classList.remove('sak-nara');
    if (!glid || !matchMedia('(hover: hover)').matches) return;
    R.el.classList.add('sak-hem');
    efterGlid('hemT', () => {
      const av = () => {
        removeEventListener('pointermove', av, true);
        removeEventListener('keydown', av, true);
        R.hemAv = null;
        if (!R.sak) R.el.classList.remove('sak-hem');
      };
      R.hemAv = av;
      addEventListener('pointermove', av, true);
      addEventListener('keydown', av, true);
    }, glid, 60);
  }

  // Kassettradion står i gängets duk, som är ritad för hela rummet. Rutan runt den (#rum-radio) är det
  // kameran siktar på. Framme ritas bara det som syns av duken, i närbildens skärpa (narbild i rum-3d.js):
  // gänget står kvar och rör sig, och visaren och reglagen blir skarpa. Går kameran tillbaka ritas hela
  // duken igen först.
  function radioRuta() {
    const e = R.el.querySelector('#rum-radio');
    if (!e || !R.fig || !R.fig.radioRuta) return null;
    const q = R.fig.radioRuta();
    const c = R.el.querySelector('#rum-3d');
    Object.assign(e.style, { left: `${r1(c.offsetLeft + q.x)}px`, top: `${r1(R.cTop + q.y)}px`, width: `${r1(q.w)}px`, height: `${r1(q.h)}px` });
    return e;
  }
  function radioNara(pa) {
    clearTimeout(R.rSkarp);
    if (!R.fig || !R.fig.narbild) return;
    if (!pa) {
      if (window.RumRadio) RumRadio.nara(false);
      R.fig.narbild(null);
      return;
    }
    const c = R.el.querySelector('#rum-3d');
    R.fig.narbild(null);
    // Det som syns av duken när kameran har kommit fram, räknat ur dit den går (aim) och inte mätt: medan
    // kameran och rummet fortfarande rörde sig (i Safari börjar kameran några bildrutor sent, och en
    // långsam dator hinner inte fram på 640 ms) mättes en annan del än den som syns sedan, och radion
    // skars av i kanten. Nära radion står rummet rakt (sak), så duken ligger som i scenen: scenen ligger i
    // fönstret förskjuten R.ox, R.oy och R.k gånger så stor (pan), och kameran förstorar z gånger kring
    // scenens mitt och flyttar dx, dy.
    const { dx, dy, z } = R.kamMal;
    const W = c.offsetWidth;
    const H = c.offsetHeight;
    const k = R.k * z;
    const ix = (x) => 800 + ((x - R.ox) / R.k - 800 - dx) / z - c.offsetLeft;
    const iy = (y) => 500 + ((y - R.oy) / R.k - 500 - dy) / z - R.cTop;
    const x0 = Math.max(0, ix(-8));
    const y0 = Math.max(0, iy(-8));
    const x1 = Math.min(W, ix(innerWidth + 8));
    const y1 = Math.min(H, iy(innerHeight + 8));
    R.fig.narbild({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, pr: k * Math.min(devicePixelRatio || 1, 2), bred: W * k * Math.min(devicePixelRatio || 1, 2) });
    if (window.RumRadio) RumRadio.nara(true);
  }

  // ---------- kupongen i handen ----------
  //
  // Allt man gör med kupongen på papperet under Kupong görs här, med
  // kupongen i handen (Samtal.pult i samtal.js – samma utkast, inlämning och
  // tjänst). Den lyfter från pulten, vänds upp mot en och förstoras till
  // mitten, rummet mörknar bakom och pennan följer med. Rutorna är knappar,
  // och pennan drar krysset; efter tiden skriver pennan motiveringen för
  // hand. Under kupongen står Lägg tillbaka och det man gör med den (handRow).
  // Esc, K, Lägg tillbaka eller ett klick utanför lägger tillbaka den samma
  // väg baklänges.
  //   fyll  den som inte har lämnat in fyller i kupongen på pulten: Spara och
  //         Lämna in. Inlämnad vänds den och läggs i högen (se ovan), och på
  //         pulten ligger en ny.
  //   din   din kupong ur högen: lyfts, vänds på vägen upp och står i handen
  //         med dina kryss och stämpeln. Tills matcherna startar går den att
  //         ändra (Ångra, Lämna in ändringen); startade matcher står fast och
  //         får pennan för kommentaren i efterhand.
  //   las   någon annans kupong ur högen, när du ser hens tips: hens kryss,
  //         motiveringar och kommentarer.
  //   gang  uppgörelsen, när du ser de andras tips: kupongen på pulten är
  //         gängets, med allas tips som prickar i rutorna och gängets kryss med
  //         kulspetspenna (blyerts där matchen är omtvistad), och guldordet sparar
  //         den. I handen går man igenom matcherna en i taget (bladet, visaVy):
  //         matchen ni pratar om, hur överens vi är i den, och gänget som håller
  //         upp sina tips i den (skyltar); på hela kupongen är den överstruken.

  // Läget för kupongen på pulten, om det är omgången som rummet visar.
  function pult(rd) {
    const p = window.Samtal && Samtal.pult ? Samtal.pult.state() : null;
    return p && (!rd || rd.id === p.s.id) ? p : null;
  }

  // Var kupongen hamnar i handen: mitt i fönstret, så stor som får plats
  // mellan namnet och orden under den. → förskjutningen från pulten och
  // förstoringen i scenens mått, och rutan i fönstret.
  // På bredden i telefonen (lag) står orden bredvid kupongen i stället.
  function held() {
    const k = R.k || 1;
    const [w, h0] = R.smal ? KUP.smal : KUP.bred;
    // (gängets kupong i handen kan vara högre än den på pulten, mattHand)
    const h = (R.kup && R.kup.hojd) || h0;
    const sida = R.lag ? 190 : 0;
    let top = R.lag ? 14 : R.smal ? 58 : 84;
    const foot = R.lag ? 14 : R.smal ? 96 : 78;
    // (tidningens och datorns kanter sticker in från sidorna: B är det som är kvar mellan dem, sidor)
    const kika = sidKant() + sidLuft();
    const B = innerWidth - 2 * kika;
    const bredd = Math.min(R.lag ? innerWidth - sida - 48 : innerWidth * (R.smal ? 0.94 : 0.8), B - sida);
    const zoom = () => Math.min(2.2, (innerHeight - top - foot) / (h * k), bredd / (w * k));
    // Skyltarna (skyltar) står ovanför kupongen där det finns höjd över – i telefonen på höjden alltid, och
    // då så höga som det blir över när kupongen är så bred som den kan bli, minst SKYLT.min (då är kupongen
    // lite mindre) – och annars till höger om den: i kanten när den är bred nog, annars står kupongen och
    // skyltarna bredvid varandra mitt i fönstret. På bredden i telefonen står de bland orden bredvid kupongen.
    const medSkylt = Boolean(R.kup && R.kup.skyltar);
    const fritt = innerHeight - foot - h * k * Math.min(2.2, bredd / (w * k)) - SKYLT.luft - 6;
    let over = 0;
    let bredvid = 0;
    if (medSkylt && !R.lag) {
      if (R.smal) over = Math.max(Math.min(SKYLT.min, innerHeight * 0.15), Math.min(SKYLT.max, fritt));
      else if (fritt >= SKYLT.hog) over = Math.min(SKYLT.bred / SKYLT.form, fritt);
      else bredvid = Math.max(SKYLT.sida, Math.min(SKYLT.bred, innerWidth * 0.2));
    }
    if (over) top = Math.max(top, over + SKYLT.luft + 6);
    let z = zoom();
    let cx = (innerWidth - sida) / 2;
    let skyltX = 0;
    if (bredvid) {
      z = Math.min(z, (B - bredvid - 3 * SKYLT.luft - 12) / (w * k));
      const kant = (B - w * z * k) / 2;
      // (i kanten: mitt i den; annars börjar de två tillsammans lika långt från fönstrets kanter)
      if (kant < bredvid + 2 * SKYLT.luft) cx = kika + (B - bredvid - 2 * SKYLT.luft) / 2;
      skyltX = kant < bredvid + 2 * SKYLT.luft ? cx + (w / 2) * z * k + 2 * SKYLT.luft : cx + (w / 2) * z * k + (kant - bredvid) / 2;
    }
    const cy = top + (innerHeight - top - foot) / 2;
    const box = { left: cx - (w / 2) * z * k, top: cy - (h / 2) * z * k, width: w * z * k, height: h * z * k };
    let skylt = null;
    if (over) {
      const b = Math.min(box.width, over * SKYLT.form);
      skylt = { left: cx - b / 2, top: Math.max(6, box.top - SKYLT.luft - b / SKYLT.form), width: b };
    } else if (bredvid) skylt = { left: skyltX, top: box.top + 6, width: bredvid };
    else if (R.lag && medSkylt) skylt = { left: box.left + box.width + 28, top: box.top + box.height / 2 - 81 / SKYLT.form, width: 162 };
    if (skylt) skylt.height = skylt.width / SKYLT.form;
    return { dx: (cx - (R.ox || 0)) / k - kupX(), dy: (cy - (R.oy || 0)) / k - kupY(), z, box, skylt };
  }

  // Vägen från pulten till handen: kupongen lossnar och lyfter, vänds upp
  // mot betraktaren, svänger en aning förbi och stannar.
  function handFrames(h) {
    return [
      { offset: 0, transform: T(0, 0, 0, 44, -2, kupLigg()), boxShadow: glow(1, '0 26px 34px rgba(0, 0, 0, 0.55)'), easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
      { offset: 0.24, transform: T(-10, -80, 70, 38, -5.5, 1.03 * kupLigg()), boxShadow: glow(0.4, '0 70px 60px rgba(0, 0, 0, 0.45)'), easing: 'cubic-bezier(0.25, 0.55, 0.3, 1)' },
      { offset: 0.84, transform: T(h.dx, h.dy + 4, 0, -4, 1, h.z * 1.006), boxShadow: glow(0, '0 40px 90px rgba(0, 0, 0, 0.6)'), easing: 'ease-in-out' },
      { offset: 1, transform: T(h.dx, h.dy, 0, 0, 0, h.z), boxShadow: glow(0, '0 34px 80px rgba(0, 0, 0, 0.6)') },
    ];
  }

  // Kupongen i handen utan rörelser.
  function inHand(el, h) {
    const { transform, boxShadow } = handFrames(h)[3];
    Object.assign(el.style, { transform, boxShadow });
  }

  // Mellan högen och handen: kupongen lyfts, vänds över långsidan (mot
  // mitten, högen ligger till höger) och förstoras till mitten. → två delar, upp till kanten och därifrån till
  // handen; innehållet byts när den står på kant (turn).
  function flipFrames(sl, h) {
    const f = 0.4;
    const mid = (ry) => T(sl.dx + (h.dx - sl.dx) * f, sl.dy + (h.dy - sl.dy) * f - 70, 60, 22, sl.a / 2, HOG.s + (h.z - HOG.s) * f, ry);
    const lyft = glow(0, '0 60px 60px rgba(0, 0, 0, 0.4)');
    return [
      [{ transform: restAt(sl), boxShadow: glow(0, HOG.skugga), easing: 'cubic-bezier(0.4, 0, 0.7, 1)' }, { transform: mid(-90), boxShadow: lyft }],
      [
        { offset: 0, transform: mid(90), boxShadow: lyft, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' },
        { offset: 0.8, transform: T(h.dx, h.dy + 4, 0, -4, 1, h.z * 1.006), boxShadow: glow(0, '0 40px 90px rgba(0, 0, 0, 0.6)'), easing: 'ease-in-out' },
        { offset: 1, transform: T(h.dx, h.dy, 0, 0, 0, h.z), boxShadow: glow(0, '0 34px 80px rgba(0, 0, 0, 0.6)') },
      ],
    ];
  }

  // Kupongen vänds: framsidan med tipsen eller baksidan med namnet.
  function turn(k, front) {
    k.el.classList.toggle('rum-kup', front);
    k.el.classList.toggle('rum-bak', !front);
    k.el.innerHTML = front ? k.fram : k.bak;
    k.pen = k.el.querySelector('.pencil');
  }

  // Orden under kupongen, i fönstrets mått.
  function placeRow(h) {
    stallSkyltar(R.kup, h);
    stallSidor(R.kup, h);
    const s = R.kup.rad.style;
    if (R.lag) {
      s.left = `${r1(h.box.left + h.box.width + 28)}px`;
      s.width = '162px';
      s.top = `${r1(h.box.top)}px`;
      s.height = `${r1(h.box.height)}px`;
      return;
    }
    // (i telefonen är kupongen smalare på bladet, sidor: orden har samma plats som under hela kupongen. Medan man
    // läser till sin egen kupong står de under tidningen eller datorn, som är smalare än den)
    const { left, width } = (R.kup.tippa && R.kup.sidor && R.kup.sidor.vid && R.kup.sidor.ruta) || h.box;
    const kant = R.smal ? Math.min(left, innerWidth * 0.03) : left;
    s.left = `${r1(kant)}px`;
    s.width = `${r1(width + 2 * (left - kant))}px`;
    s.top = `${r1(h.box.top + h.box.height + 20)}px`;
    s.height = '';
    // på höjden i telefonen står meddelandet ovanför kupongen (rum.css)
    s.setProperty('--upp', `${r1(h.box.height + 30)}px`);
  }

  // Kupongen tas i handen: från pulten (from = null) eller ur högen (from =
  // kupongen där). På pulten ligger ditt utkast att fylla i, eller gängets
  // kupong när du ser de andras tips; annars tas din ur högen, var du än
  // klickar. Ur högen tas din kupong och de vars tips du ser. → om den togs.
  // ---------- det som rör sig av sig självt medan kupongen ligger i handen ----------

  // Gängets kupong är så hög som siffrorna och kommentarerna kräver, med samma
  // mitt (kupY) som kupongen på pulten, och pennan vilar i foten där den då är.
  function mattHand(k) {
    if (k.slag !== 'gang') return;
    const [h0, vila] = R.smal ? [KUP.smal[1], PENNOR.smal[1]] : [KUP.bred[1], PENNOR.bred[1]];
    k.el.classList.add('hog');
    // (hela kupongens höjd mäts utan bladet)
    k.el.classList.remove('tat', 'en');
    k.el.style.height = '';
    k.hojd = Math.max(h0, k.el.offsetHeight);
    // så mycket text att allt blir för litet: varje kommentar på en rad, hela när man pekar
    if (held().z < 0.7) {
      k.el.classList.add('tat');
      k.hojd = Math.max(h0, k.el.offsetHeight);
    }
    // bladet (visaVy): på höjden i telefonen kupongens mått på pulten, så att det blir så brett som det
    // går; annars lika högt som hela kupongen, så att papperet inte byter storlek när man byter vy
    if (k.en) {
      k.el.classList.add('en');
      k.hojd = R.smal ? h0 : Math.max(k.hojd, BLAD_HOJD);
      k.el.style.height = `${k.hojd}px`;
      // (är hela kupongen högre får rutorna det som blir över)
      k.el.style.setProperty('--luft', `${R.smal ? 0 : Math.min(70, k.hojd - BLAD_HOJD)}px`);
    }
    k.el.style.top = `${kupY() - k.hojd / 2}px`;
    // (pennan som vilar följer med foten när kupongen blir högre)
    const vilar = !k.opening && k.pen && k.at && k.at.x === PEN_VILA.x && k.at.y === PEN_VILA.y;
    PEN_VILA.y = vila.y + k.hojd - h0;
    if (vilar) {
      k.at = PEN_VILA;
      Object.assign(k.pen.style, penAt(PEN_VILA));
    }
  }

  // Kupongen i handen står kvar mitt i fönstret och så stor som får plats.
  function flyttaHand(k) {
    if (k.closing || k.opening) return;
    mattHand(k);
    const h = held();
    placeRow(h);
    if (k.anim && !k.slot) k.anim.effect.setKeyframes(handFrames(h));
    else {
      inHand(k.el, h);
      if (k.anim) k.anim.effect.setKeyframes(flipFrames(k.slot, h)[1]);
    }
  }

  // Slutresultaten och ringarna, de andras kommentarer och Svenska Spels
  // siffror byts rad för rad medan kupongen ligger i handen. Kupongen skrivs inte
  // om – kryssen, pennan och det du skriver står kvar – så man behöver inte lägga
  // tillbaka den för att se hur det gick.
  function levande() {
    const k = R.kup;
    if (!k || k.closing || !k.rd) return;
    const rows = roundRows(k.rd);
    const p = k.slag === 'gang' ? pult() : null;
    const v = p ? view(p, 'gang') : null;
    const harTal = Boolean(v && v.spel && Object.keys(v.spel.rader).length);
    const f = harTal ? Folket.vald(v.spel) : 0;
    let hojd = false;
    for (const row of k.el.children) {
      const lv = row.classList.contains('row') && row.querySelector('.lv');
      if (!lv) continue;
      const id = row.dataset.id;
      const x = rows.find((r) => r.id === id);
      if (!x) continue;
      const boxes = [...row.querySelectorAll('.box')];
      const sign = SIGNS.filter((s, j) => boxes[j] && boxes[j].classList.contains('x')).join('');
      const html = slutRad(x.g, sign);
      const res = utfall(x.g);
      const sig = `${html}|${res}|${sign}`;
      if (row.dataset.lv !== sig) {
        lv.innerHTML = html;
        row.classList.toggle('startad', Boolean(html));
        for (const b of boxes) {
          const g = b.querySelector(':scope > .rum-ring');
          if (g) g.remove();
        }
        if (res != null) boxes[res].querySelector('i').insertAdjacentHTML('afterend', row.classList.contains('ren') ? renRing(id, sign, res) : Papper.ring(`${id}${SIGNS[res]}`, `rum-ring${ringKlass(sign, res)}`, 25));
        row.dataset.lv = sig;
      }
      if (!v) continue;
      // den renskrivna: porträtten för dem som har skrivit
      if (k.ren) {
        const sagda = row.querySelector('.sagda');
        const text = sagdaHtml(v, id, `${x.m.home} – ${x.m.away}`, true);
        if (sagda.skrivet === undefined) sagda.skrivet = text;
        if (sagda.skrivet !== text) {
          sagda.skrivet = text;
          sagda.innerHTML = text;
        }
        continue;
      }
      const kom = row.nextElementSibling;
      if (kom && kom.classList.contains('kom')) {
        const text = komHtml(v, id);
        if (kom.skrivet === undefined) kom.skrivet = text;
        if (kom.skrivet !== text) {
          kom.skrivet = text;
          kom.innerHTML = text;
          hojd = true;
        }
      }
      if (v.spel) {
        const rad = v.spel.rader[id];
        for (const t of row.querySelectorAll('.tal')) {
          const text = rad ? Folket.tal(rad, Number(t.dataset.j), f) : '';
          if (t.textContent !== text) t.textContent = text;
        }
        if (row.classList.contains('talrad') !== harTal) {
          row.classList.toggle('talrad', harTal);
          hojd = true;
        }
      }
    }
    if (v && v.spel && !k.ren) {
      const hd = k.el.querySelector(':scope > .hd');
      const fl = hd && hd.querySelector('.flikar');
      if (hd) hd.classList.toggle('medflik', harTal);
      if (fl) {
        const text = Folket.flikar(v.spel);
        if (fl.skrivet !== text) {
          fl.skrivet = text;
          fl.innerHTML = text;
        }
      }
    }
    if (hojd) flyttaHand(k);
  }

  function openCoupon(from = null) {
    if (R.kup) return true;
    // (omgången är spelad: på pulten ligger bara protokollet)
    if (!from && R.summa) {
      protokollet();
      return true;
    }
    // (är ingen vald är kupongen på pulten den enheten minns: hen ska inte behöva klicka på sig själv först)
    if (!from && window.RumFolk && RumFolk.minns && RumFolk.minns()) fill();
    const p = pult();
    if (!p || !R.el) return false;
    let slag = null;
    if (from) slag = from.dataset.vem === p.vem && p.inne ? 'din' : p.se.includes(from.dataset.vem) ? 'las' : null;
    else if (p.fyll) slag = 'fyll';
    else if (p.gang) slag = 'gang';
    else if (p.inne) {
      from = document.querySelector(`#rum-hogen [data-vem="${CSS.escape(p.vem)}"]`);
      slag = 'din';
    }
    const v = slag && view(p, slag, from ? from.dataset.vem : null);
    if (!v || (slag !== 'fyll' && slag !== 'gang' && !from)) return false;
    // din inlämnade: med det Hasse har ändrat och inte lämnat in än
    const inlamnat = { ...v.tecken };
    if (slag === 'din' && p.andra) v.tecken = { ...v.tecken, ...hassesAndring(p) };
    // (gängets kupong läggs tillbaka med framsidan upp)
    if (slag === 'gang') {
      pling();
      sparaVand(p);
    }
    zoomTv(false);
    zoomVideo(false);
    const desk = document.getElementById('rum-kupong');
    const rd = { id: p.s.id, ids: p.s.matcher.map((x) => String(x.id)), gang: p.s.gang, name: (window.Samtal && Samtal.name()) || null, spel: Boolean(p.s.spel) };
    const nr = typeof couponNumber === 'function' ? couponNumber(rd.ids) : null;
    const rows = roundRows(rd);
    const fram = couponHtml(rd, rows, v, true);
    const vems = slag === 'las' ? `${v.vem}:s kupong` : slag === 'gang' ? 'Gängets kupong' : nr ? `Kupong ${nr}` : 'Kupong';
    desk.parentElement.insertAdjacentHTML('beforeend', '<div class="rum-dimma" id="rum-dimma"></div>' +
      `<div class="rum-flat ${from ? 'rum-bak' : 'rum-kup'} rum-handen${v.ren ? ' ren' : ''}" id="rum-handen" role="dialog" aria-modal="true" aria-label="${esc(vems)}" tabindex="-1">` +
      `${from ? from.innerHTML : fram}</div>`);
    R.el.insertAdjacentHTML('beforeend', `<div class="rum-hand" id="rum-hand">${handRow(p, v)}</div>`);
    const el = document.getElementById('rum-handen');
    const k = R.kup = { el, dim: document.getElementById('rum-dimma'), rad: document.getElementById('rum-hand'), pen: el.querySelector('.pencil'), at: PEN_PULT, desk, rd,
      slag, ren: Boolean(v.ren), andra: slag === 'din' && p.andra, orig: inlamnat, tecken: { ...v.tecken }, origNot: { ...(v.not || {}) }, not: { ...(v.not || {}) },
      efter: { ...(v.efter || {}) }, fram,
      // matcherna i kupongens ordning, till matchbladet (lagen)
      matcher: rd.ids.map((id) => rows.find((x) => x.id === id)).filter(Boolean).map((x) => x.m), kupong: nr ? `Kupong ${nr}` : 'Kupong' };
    lager('kupong', () => closeCoupon());
    // gängets kupong medan den går att fylla i: matchen ni pratar om, och gänget med sina tips i den
    // (första gången på enheten under omgången läggs kupongerna på gängets kupong, uppgorelse)
    // (är den renskriven finns inget att göra upp om)
    const forsta = slag === 'gang' && !v.ren && !from && !calm() && forstaGangen(rd.id);
    if (slag === 'gang' && v.g.open && !v.ren) {
      skyltar(k);
      // en match i taget (bladet, visaVy) så länge någon match återstår att klubba och kupongen inte är
      // sparad som den står – första gången kommer bladet när kupongerna har lagts på hela kupongen
      k.blada = !v.g.same && Boolean(el.querySelector('.row:not(.klubbad) button.box'));
      if (k.blada && !forsta) {
        k.en = true;
        el.classList.add('en');
      }
    }
    // din egen kupong: Helgarderat och datorn hjälper till, med rutorna i (sidor)
    if (slag === 'fyll' && el.querySelector('button.box')) {
      k.tippa = true;
      sidor(k);
    }
    mattHand(k);
    k.msg = k.rad.querySelector('.msg');
    // gängets kupong: guldordet och, när den är sparad, Spela hos Svenska Spel
    // bredvid (gangState ritar om dem tillsammans)
    k.go = k.rad.querySelector(slag === 'gang' ? '[data-gang]' : '.guld');
    if (slag === 'gang') k.gw = k.rad.querySelector('.hoger');
    if (k.en) gangState();
    if (k.andra) dirty();
    if (from) {
      // ur högen: vems och var den låg, och baksidan att vända tillbaka till
      Object.assign(k, { vem: from.dataset.vem, slot: slot(Number(from.dataset.i)), bak: from.innerHTML });
      from.style.visibility = 'hidden';
      el.style.transform = restAt(k.slot);
    } else desk.style.visibility = 'hidden';
    R.el.classList.add('i-handen');
    urFokus(true);
    // kameran ställer sig rakt framför, så att kupongen står rakt i handen
    R.tx = 0;
    R.ty = 0;
    const h = held();
    placeRow(h);
    if (calm()) {
      setCam(0, 0);
      if (from) turn(k, true);
      inHand(el, h);
      Object.assign(k.pen.style, penAt(PEN_VILA));
      k.at = PEN_VILA;
      sidorFram(k);
    } else if (from) {
      // lyfts ur högen och vänds på vägen upp; pennan ligger redan bredvid
      const [a, b] = flipFrames(k.slot, h);
      k.opening = true;
      k.fade = k.dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease', fill: 'both' });
      k.show = k.rad.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 860, easing: 'ease-out', fill: 'both' });
      const up = el.animate(a, { duration: 380, fill: 'both' });
      up.finished.then(() => {
        if (R.kup !== k) return null;
        turn(k, true);
        Object.assign(k.pen.style, penAt(PEN_VILA));
        k.at = PEN_VILA;
        k.pen.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 420, fill: 'backwards' });
        k.anim = el.animate(b, { duration: 640, fill: 'both' });
        up.cancel();
        return k.anim.finished;
      }).then(() => {
        k.opening = false;
        if (k.later) closeCoupon();
      }, () => {});
    } else {
      k.anim = el.animate(handFrames(h), { duration: 950, fill: 'both' });
      k.fade = k.dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease', fill: 'both' });
      k.show = k.rad.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 780, easing: 'ease-out', fill: 'both' });
      if (k.skyltar) k.skyltar.show = k.skyltar.el.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 700, easing: 'ease-out', fill: 'both' });
      // (tidningens och datorns kanter kommer in när kupongen är framme)
      if (k.sidor) k.sidor.t = setTimeout(() => sidorFram(k), 900);
      // pennan följer med upp och rullar sedan undan till sidan
      penGo([{ ...PEN_PULT, l: 0.15, t: 420, e: 'ease-in' }, { ...PEN_VILA, l: 0.5, t: 380, e: 'cubic-bezier(0.3, 0, 0.3, 1)' }, { ...PEN_VILA, t: 160, e: 'ease-in' }]);
      if (slag === 'gang' && !v.ren) uppgorelse(k, forsta);
    }
    el.focus({ preventScroll: true });
    el.addEventListener('click', (e) => {
      if (k.closing) return;
      // (kupongens kant medan man läser: den tas fram igen)
      if (lasa(k, 0)) return;
      // matchbladet sköter sig självt (rum-matchblad.js), och lagen i en rad lägger det på kupongen
      // (klickets väg, inte var målet sitter nu: Visa ändå ritar om sidan under klicket)
      if (e.composedPath().some((n) => n instanceof Element && n.matches('.rum-blad'))) return;
      // (din egen kupong: matchen du rör vid är den tidningen och datorn slår upp)
      const egen = k.tippa && duNu() && e.target.closest('.row');
      if (egen) sidVald(k, egen.dataset.id);
      const t = e.target.closest('button[data-lagen]');
      if (t) {
        lagen(t.closest('.row').dataset.id);
        return;
      }
      // Folket, Odds och Favoritskap på gängets kupong
      const fl = e.target.closest('[data-spelflik]');
      if (fl) {
        Folket.valjFlik(Number(fl.dataset.spelflik));
        levande();
        return;
      }
      // efter ett långt tryck på en ruta kryssas den inte, och ett tryck på
      // lappen tar bort den (wireHold)
      if (k.holl || e.target.closest('.rum-ord')) {
        // (på lappen kan du skriva själv, sagtPa: då står den kvar)
        if (!k.holl && !e.target.closest('label')) ordUt(k);
        k.holl = false;
        return;
      }
      // den renskrivna kupongen: raden visar vad någon har skrivit om matchen
      if (k.ren) {
        const rad = e.target.closest('.row');
        if (rad) sagtPa(k, rad);
        return;
      }
      const b = e.target.closest('button.box, button[data-vem]');
      // (har du inte sagt vem du är går kupongen bara att titta på: vemForst)
      if (b && b.dataset.vem) {
        choose(b);
        return;
      }
      // remsan under bladet: numret tar fram matchen, hos alla
      const fr = e.target.closest('button[data-fram]');
      if (!duNu()) {
        if (b || fr || (e.target.closest('.row') && !e.target.closest('a'))) vemForst(k);
        return;
      }
      if (fr) {
        taFram(k, k.el.querySelector(`.row[data-id="${CSS.escape(fr.dataset.fram)}"]`));
        return;
      }
      // gängets kupong: ett klick på en match – numret, tiden eller lagen bredvid – tar fram den hos alla
      // (taFram), och går den att fylla i kommer den på bladet, en match i taget (visaVy)
      const rad = !b && k.slag === 'gang' && !e.target.closest('input, label') && e.target.closest('.row');
      if (rad && k.skyltar && !k.en && rad.querySelector('button.box') && !e.target.closest('.not')) {
        taFram(k, rad);
        visaVy(k, true);
        return;
      }
      if (rad && k.skyltar && !rad.classList.contains('vald')) {
        taFram(k, rad);
        writeOn(e.target);
        return;
      }
      // tiden och det som står efter den: man skriver på raden (writeOn) – på bladet finns inget att skriva
      if (!b) {
        if (!k.en) writeOn(e.target);
      } else if (k.slag === 'gang') tickGang(b);
      else tick(b);
    });
    wireNotes(k);
    if (slag === 'gang') wireHold(k, v);
    k.rad.addEventListener('click', (e) => {
      // Spela hos Svenska Spel: länken öppnas, och kupongen lämnas över disken
      if (e.target.closest('a[data-spela]')) {
        if (!k.closing) lamnaOver(k);
        return;
      }
      const b = e.target.closest('button');
      if (!b || b.disabled || k.closing) return;
      // det man gör med kupongen syns på kupongen: matchbladet tas bort först
      // (utom Nästa medan man läser: då byter bladet match, sidNasta)
      if (b.dataset.tillbaka == null && b.dataset.nasta == null) lagenUt(true);
      // (medan man läser lägger Lägg tillbaka undan tidningen eller datorn, och nästa gång kupongen)
      if (b.dataset.tillbaka != null) lasa(k, 0) || closeCoupon();
      else if (b.dataset.nasta != null) sidNasta(k);
      else if (b.dataset.lamna != null) handIn();
      else if (b.dataset.spara != null) save();
      else if (b.dataset.angra != null) undo();
      else if (b.dataset.gang != null) saveGang();
      else if (b.dataset.hela != null) visaVy(k, false);
      else if (b.dataset.klubba != null) klubbaBlad(k);
      else if (b.dataset.andragang != null) bytKupong(k, true);
      else if (b.dataset.borjaom != null) startOver();
      else if (b.dataset.bort != null) removeRound();
    });
    return true;
  }

  // Orden under kupongen, som raden längst ner på papperet: till vänster
  // Lägg tillbaka och det mer sällsynta i finstil (Ändra matcherna, Ta bort,
  // Börja om), till höger det du gör med kupongen, guldordet längst ut.
  //   fyll  Spara (Sparad när utkastet är sparat som det står) och Lämna in
  //   din   Ångra och Lämna in ändringen, släckta tills något är ändrat
  //   gang  Spara gängets kupong (Spara ändringen, Sparad) medan någon match
  //         går att fylla i (till en stund efter avspark, fillable); på bladet
  //         (en match i taget, visaVy) Hela kupongen och guldordet Klubba;
  //         på den renskrivna bara Ändra, så länge någon match går att fylla i
  const CHECK = '<svg class="ok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  function handRow(p, v) {
    const fin = [];
    let go = '';
    let las = '';
    if (v.slag === 'fyll') {
      if (p.bort) fin.push('<button type="button" class="fin" data-bort>Ta bort</button>');
      go = sparaHtml(p) + '<button type="button" class="guld" data-lamna>Lämna in</button>';
      // (medan man läser i tidningen eller datorn: sidNasta)
      las = '<span class="hoger las"><button type="button" class="guld" data-nasta>Nästa</button></span>';
    } else if (v.slag === 'din' && p.andra) {
      go = '<button type="button" class="bla" data-angra disabled>Ångra</button><button type="button" class="guld" data-lamna disabled>Lämna in ändringen</button>';
    } else if (v.ren) {
      // renskriven: Ändra så länge någon match går att fylla i
      if (v.g.open) fin.push('<button type="button" class="fin" data-andragang>Ändra</button>');
    } else if (v.slag === 'gang' && v.g.open) {
      // (på bladet, en match i taget: Hela kupongen, och guldordet klubbar matchen – gangState)
      fin.push('<button type="button" class="bla" data-hela hidden>Hela kupongen</button>');
      fin.push(`<button type="button" class="fin" data-borjaom title="Det som fler än hälften har med"${v.g.reset ? '' : ' hidden'}>Börja om</button>`);
      go = gangHtml(v.g);
    }
    return `<span class="vanster"><button type="button" class="bla" data-tillbaka>Lägg tillbaka</button>${fin.join('')}</span>` +
      `<p class="msg" role="status"></p><span class="hoger">${go}</span>${las}`;
  }
  const sparaHtml = (p) => `<button type="button" class="bla${p.sparad ? ' sparad' : ''}" data-spara${p.sparad || p.tom ? ' disabled' : ''}>${p.sparad ? `${CHECK}Sparad` : 'Spara'}</button>`;
  // Gängets kupong: guldordet (Spara gängets kupong, Spara ändringen), och när
  // den är sparad som den står Sparad – med Spela hos Svenska Spel som guldord
  // bredvid när omgången är Stryktipset och går att spela (g.spela, spela.js).
  const gangHtml = (g) => (g.same && g.spela
    ? `<button type="button" class="bla sparad" data-gang disabled>${CHECK}Sparad</button>` +
      `<a class="guld" data-spela href="${esc(g.spela)}" target="_blank" rel="noopener">Spela hos Svenska Spel</a>`
    : `<button type="button" class="guld${g.same ? ' sparad' : ''}" data-gang${g.same ? ' disabled' : ''}>${g.same ? `${CHECK}Sparad` : esc(g.label)}</button>`);

  // ---------- lagen: matchbladet ovanpå kupongen i handen (rum-matchblad.js) ----------
  //
  // Ett klick på lagen i en rad lägger matchbladet på kupongen, på samma papper
  // och i samma mått, så att det står där kupongen står. Det glider upp över
  // kupongen och lägger sig lite snett; flikarna är bladets sidor, och krysset,
  // Esc eller ett klick utanför tar bort det igen. Samma blad som Matchbladet hos
  // Hasse Backe.
  function lagen(id) {
    const k = R.kup;
    if (!k || k.closing || !window.RumMatchblad) return;
    if (k.lapp) return;
    k.lapp = RumMatchblad.oppna({ host: k.el, matcher: k.matcher, id, kupong: k.kupong, tillbaka: 'kupongen', ut: (nu) => lagenUt(nu), calm, tips: bladTips(k),
      // (tidningen och datorn slår upp matchen man har svept till)
      bytt: (ny) => { if (R.kup === k && !k.closing) sidSnart(k, ny); } });
    sidBlad(k, id);
  }
  // Efter ett svep till en annan match får tidningen och datorn vänta tills inget annat händer, så att nästa svep
  // inte fastnar i dem. Drar man fram dem dessförinnan slår de upp den på en gång (sidNu).
  function sidSnart(k, id) {
    if (k.snart) k.snart.av();
    const s = k.snart = { id, tid: false, av: () => {} };
    // (en sak i taget: texten skrivs, tidningen byts och datorn slår upp)
    const steg = [
      () => { if (hgNumret && window.RumTidning && RumTidning.uppslag) RumTidning.uppslag(hgNumret, id); },
      () => { s.tid = true; sidBlad(k, id, true); },
      () => sidNu(k),
    ];
    const nasta = () => {
      if (k.snart !== s) return;
      steg.shift()();
      if (k.snart === s && steg.length) s.av = RumSvep.ledig(nasta);
    };
    const t = setTimeout(() => { s.av = RumSvep.ledig(nasta); }, 60);
    s.av = () => clearTimeout(t);
  }
  function sidNu(k) {
    const s = k && k.snart;
    if (!s) return;
    s.av();
    k.snart = null;
    if (R.kup !== k || k.closing) return;
    if (s.tid) sidDator(k, s.id);
    else sidBlad(k, s.id);
  }
  // Tidningen och datorn bredvid matchbladet visar bladets match (sidorna, längre ner).
  function sidBlad(k, id, delat = false) {
    if (k.tippa) sidVald(k, id, delat);
    else if (k.en) sidMatch(k, id, delat);
  }
  // Tecknen i matchbladet (tips i RumMatchblad.oppna): rutorna 1, X och 2 under flikarna är kupongens egna.
  // k: kupongen i handen, och då läses och kryssas rutorna i matchens rad, så att allt som följer med ett kryss
  // där (pennan, foten, tidningen och datorn, gänget) gör det också här. Det går att kryssa när raden går att
  // fylla i, annars visar rutorna bara vad som står på den. Utan k (från tv:n och hos Hasse Backe) är det
  // kupongen på pulten: din egen tills du har lämnat in, och gängets under uppgörelsen.
  function bladTips(k = null) {
    const p0 = pult();
    let andrad = false;
    const slag = (p) => (p.fyll ? 'fyll' : p.gang ? 'gang' : 'inne');
    const rad = (id) => k.el.querySelector(`.row[data-id="${CSS.escape(String(id))}"]`);
    const las = (id) => {
      if (k) {
        const r = rad(id);
        const rutor = r ? [...r.querySelectorAll('.box')] : [];
        return rutor.length ? { tecken: SIGNS.filter((s, j) => rutor[j] && rutor[j].classList.contains('x')).join(''),
          kan: Boolean(r.querySelector('button.box:not([disabled])')), klar: k.slag === 'gang' && r.classList.contains('klubbad') } : null;
      }
      const p = pult();
      const m = p && p.s.matcher.some((x) => String(x.id) === String(id)) && state.all ? state.all.matches.find((x) => String(x.id) === String(id)) : null;
      if (!m) return null;
      if (slag(p) === 'gang') {
        const g = Samtal.pult.gang();
        return { tecken: ((g.spelas && g.sparad) || g.val)[id] || '', kan: !g.spelas && fillable(m, Date.now()), klar: g.klar.includes(String(id)) };
      }
      return { tecken: p.tecken[id] || '', kan: p.fyll && Date.parse(m.kickoff) > Date.now() && Boolean(duNu() || Samtal.pult.minns()), klar: false };
    };
    const tippa = (id, s) => {
      if (k) {
        if (R.kup !== k || k.closing) return false;
        if (!duNu()) {
          lagenUt();
          vemForst(k);
          return false;
        }
        const b = rad(id) && rad(id).querySelector(`button.box[data-s="${s}"]:not([disabled])`);
        if (!b) return false;
        if (k.slag === 'gang') tickGang(b);
        else tick(b);
        return true;
      }
      // (är ingen vald är du den enheten minns, som när kupongen tas i handen; ett kryss som redan stod där är kvar)
      const ny = !duNu() && window.RumFolk && RumFolk.minns && RumFolk.minns();
      const nu = las(id);
      const p = pult();
      if (!nu || !nu.kan) return Boolean(nu);
      const satt = SIGNS.filter((x) => (x === s ? ny || !nu.tecken.includes(x) : nu.tecken.includes(x))).join('');
      if (slag(p) === 'gang') {
        Samtal.pult.besluta(String(id), satt);
        gangPult();
      } else {
        hasseSkrev(p.s.id, `${id}${s}`, false);
        Samtal.pult.tippa(String(id), satt);
        andrad = true;
      }
      return true;
    };
    return { spel: (p0 && p0.s.spel && p0.s.spel.nr && p0.s.spel) || null, las, tippa, kryss: (id, s, klar) => crossSvg(`${id}${s}`, klar),
      // (kupongen på pulten ritas om när bladet är borta)
      klar: () => { if (andrad) setTimeout(() => { if (R.on) fill(); }, calm() ? 0 : 260); } };
  }
  function lagenUt(now = false) {
    const k = R.kup;
    const b = k && k.lapp;
    if (!b) return;
    // en tidigare match ovanpå bladet läggs bort först
    if (!now && b.bak && b.bak()) return;
    sidNu(k);
    k.lapp = null;
    const id = b.id;
    b.ut(now);
    // (gängets kupong: tidningen och datorn går tillbaka till matchen ni pratar om)
    if (k.en && !k.closing) {
      const g = Samtal.pult.gang();
      if (g) sidMatch(k, g.vald);
    }
    const t = k.el.querySelector(`.row[data-id="${CSS.escape(id)}"] button[data-lagen]`);
    if (t && !now) t.focus({ preventScroll: true });
    else if (!now) k.el.focus({ preventScroll: true });
  }

  function closeCoupon(now = false) {
    const k = R.kup;
    if (!k || k.closing) return;
    lagenUt(true);
    // på väg upp ur högen: läggs tillbaka när den är framme
    if (k.opening && !now) {
      k.later = true;
      return;
    }
    sidorUt(k, now);
    lagerUt('kupong');
    // en kommentar i efterhand som du skriver sparas när fältet lämnas
    const f = k.el.querySelector('input.pen-in:focus');
    if (f) f.blur();
    k.closing = true;
    clearTimeout(k.idle);
    clearTimeout(k.klubbar);
    if (k.skyltar) {
      clearTimeout(k.skyltar.t);
      if (k.skyltar.show && !now && !calm()) k.skyltar.show.reverse();
      else k.skyltar.el.style.visibility = 'hidden';
    }
    R.el.classList.remove('i-handen');
    urFokus(false, now);
    const done = () => {
      if (R.kup !== k) return;
      R.kup = null;
      R.ifyll = null;
      Object.assign(PEN_VILA, PENNOR[R.smal ? 'smal' : 'bred'][1]);
      // kupongen på pulten (och högen) ritas med det som fylldes i innan den syns igen
      if (R.on) fill();
      k.desk.style.visibility = '';
      k.el.remove();
      k.dim.remove();
      k.rad.remove();
      if (k.skyltar) k.skyltar.el.remove();
      sidorBort(k);
      if (calm()) setCam(R.mx, R.my);
    };
    // Inlämnad (k.vem): till högen, och på pulten ligger en ny. Din plats i
    // högen finns när tjänsten har svarat; den står tom tills kupongen landar.
    if (k.vem && R.on) {
      fill();
      k.desk.style.visibility = '';
      const a = document.querySelector(`#rum-hogen [data-vem="${CSS.escape(k.vem)}"]`);
      if (a) k.slot = slot(Number(a.dataset.i));
    }
    if (now || calm() || !k.anim || (k.vem && !k.slot)) {
      done();
      return;
    }
    if (k.vem) {
      toPile(k, done);
      return;
    }
    if (k.pen) penGo([{ ...PEN_VILA, l: 0.4, t: 240, e: 'ease-out' }, { ...PEN_PULT, l: 0.15, t: 380, e: 'cubic-bezier(0.4, 0, 0.6, 1)' }, { ...PEN_PULT, t: 200, e: 'ease-in' }]);
    k.anim.reverse();
    k.anim.updatePlaybackRate(-1.15);
    k.fade.reverse();
    k.show.reverse();
    k.anim.finished.then(done, done);
  }

  // Tillbaka till högen: samma väg som upp ur den, baklänges – kupongen
  // vänds på vägen ner och landar på sin plats.
  function toPile(k, done) {
    const [a, b] = flipFrames(k.slot, held());
    if (k.pen) k.pen.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    const down = k.el.animate(b, { duration: 560, fill: 'both' });
    down.reverse();
    k.anim.cancel();
    k.fade.reverse();
    k.show.reverse();
    down.finished.then(() => {
      if (R.kup !== k) return null;
      turn(k, false);
      const land = k.el.animate(a, { duration: 420, fill: 'both' });
      land.reverse();
      down.cancel();
      return land.finished;
    }).then(done, done);
  }

  // Pennan går genom punkterna – t = millisekunder dit, e = takten – från
  // där den är just nu.
  function penGo(path, k = R.kup) {
    for (const a of k.pen.getAnimations()) {
      a.commitStyles();
      a.cancel();
    }
    const total = path.reduce((s, p) => s + p.t, 0);
    let acc = 0;
    const frames = [{ offset: 0, transform: k.pen.style.transform, filter: k.pen.style.filter, easing: path[0].e || 'ease-in-out' }];
    path.forEach((p, i) => {
      acc += p.t;
      frames.push({ offset: acc / total, ...penAt(p), easing: (path[i + 1] && path[i + 1].e) || 'linear' });
    });
    k.at = path[path.length - 1];
    return k.pen.animate(frames, { duration: total, fill: 'forwards' });
  }

  // Rutans läge på kupongen, i kupongens egna mått.
  function spot(el, kup = R.kup.el) {
    let x = 0;
    let y = 0;
    for (let e = el; e && e !== kup; e = e.offsetParent) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    return { x, y };
  }

  // Pennan drar krysset i rutan: ner, ett streck, upp och över, ett streck
  // till, och lyfter. Står den still en stund lägger den sig vid sidan igen.
  function drawCross(box, key, kula = false) {
    const k = R.kup;
    box.insertAdjacentHTML('beforeend', crossSvg(key, kula));
    if (calm()) return;
    const svg = box.lastElementChild;
    const o = spot(box);
    const [s1, s2] = strokes(key);
    // (på bladet är rutan stor: strecken följer dess mått)
    const [sx, sy] = k.en ? [box.offsetWidth / 40, box.offsetHeight / 19] : [1, 1];
    const at = (pt, l, t, e, ut = 0) => ({ x: o.x + pt[0] * sx + ut * 12, y: o.y + pt[1] * sy + ut * 10, a: PEN_SKRIV, l, t, e });
    const travel = Math.round(Math.min(340, Math.max(150, Math.hypot(o.x - k.at.x, o.y - k.at.y) * 0.9)));
    penGo([
      at(s1.a, 0.7, travel, 'cubic-bezier(0.4, 0, 0.2, 1)'), at(s1.a, 0, 50, 'ease-in'), at(s1.b, 0, 120, 'cubic-bezier(0.3, 0, 0.6, 1)'),
      at(s1.b, 0.45, 50, 'ease-out'), at(s2.a, 0.45, 90, 'ease-in-out'), at(s2.a, 0, 45, 'ease-in'), at(s2.b, 0, 120, 'cubic-bezier(0.3, 0, 0.6, 1)'),
      at(s2.b, 0.8, 220, 'ease-out', 1),
    ]);
    const [p1, p2] = svg.querySelectorAll('path');
    const line = (p, delay) => p.animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], { duration: 120, delay, easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'backwards' });
    line(p1, travel + 50);
    line(p2, travel + 50 + 120 + 50 + 90 + 45);
    clearTimeout(k.idle);
    k.idle = setTimeout(() => {
      if (R.kup === k && !k.closing) penGo([{ ...PEN_VILA, l: 0.4, t: 480, e: 'cubic-bezier(0.4, 0, 0.3, 1)' }, { ...PEN_VILA, t: 160, e: 'ease-in' }]);
    }, 1800);
  }

  // Namnet skrivs för hand: pennan (k = kupongen i handen eller på pulten) går
  // dit och längs namnet upp och ner, medan namnet kommer fram från vänster.
  // → hur länge det tar i millisekunder, och pennan står kvar vid slutet.
  function skrivNamn(el, k) {
    const o = spot(el, k.el);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const y = o.y + h * 0.72;
    const at = (x, dy, l, t, e) => ({ x: o.x + x, y: y + dy, a: PEN_SKRIV, l, t, e });
    const travel = Math.round(Math.min(380, Math.max(180, Math.hypot(o.x - k.at.x, y - k.at.y) * 0.9)));
    // en båge per ungefär en bokstav
    const n = Math.max(4, el.textContent.length);
    const step = Math.round(Math.max(55, 620 / n));
    const bagar = Array.from({ length: n }, (_, i) => at(((i + 1) / n) * w, i % 2 ? h * 0.1 : -h * 0.42, 0, step, 'ease-in-out'));
    const mal = step * n;
    penGo([at(0, 0, 0.7, travel, 'cubic-bezier(0.4, 0, 0.2, 1)'), at(0, 0, 0, 50, 'ease-in'), ...bagar, at(w + 12, 8, 0.8, 200, 'ease-out')], k);
    el.animate([{ clipPath: 'inset(-14px 100% -14px -14px)' }, { clipPath: 'inset(-14px -14px -14px -14px)' }], { duration: mal, delay: travel + 50, easing: 'linear', fill: 'backwards' });
    return travel + 50 + mal + 200;
  }

  // Någon i gänget klickades fram (rum-folk.js): kupongen på pulten ritas om och
  // namnet skrivs på den, och pennan lägger sig där den låg. → hur länge
  // namnet skrivs i millisekunder (0 när det inte syns skrivas)
  function skrivPult() {
    if (!R.on) return 0;
    fill();
    const desk = document.getElementById('rum-kupong');
    const el = desk && desk.querySelector('.sm-namn.du');
    const pen = desk && desk.querySelector('.pencil');
    if (!el || !pen || calm() || !pult() || !pult().fyll) return 0;
    const k = { pen, el: desk, at: PEN_PULT };
    const t = skrivNamn(el, k);
    clearTimeout(R.pultPen);
    R.pultPen = setTimeout(() => {
      if (!pen.isConnected) return;
      penGo([{ ...PEN_PULT, l: 0.4, t: 420, e: 'cubic-bezier(0.4, 0, 0.3, 1)' }, { ...PEN_PULT, t: 140, e: 'ease-in' }], k).finished.then((a) => {
        Object.assign(pen.style, penAt(PEN_PULT));
        a.cancel();
      }, () => {});
    }, t + 260);
    return t;
  }

  // Ett klick på dig själv i gänget (rum-folk.js): kupongen tas i handen att
  // fylla i eller ändra – om rummet står som när du klickade (inget nära,
  // inte hos Hasse). → om den togs.
  function taKupong() {
    const p = pult();
    if (!R.on || nara() || R.vilar || !p || !p.hand) return false;
    return openCoupon();
  }
  // Gängets kupong i handen, som ett klick på kupongen på pulten (systembild.js: en skärmbild av systemet som
  // delats till appen har just kryssat den). → om den togs.
  function taGang() {
    const p = pult();
    if (!R.on || nara() || R.vilar || R.kup || R.summa || !p || !p.gang) return false;
    return openCoupon();
  }

  // ---------- den du är ----------
  //
  // När rummet öppnas är ingen i gänget vald (Samtal.pult.du() i samtal.js): du kan gå omkring och titta, men inte
  // fylla i kupongen, och Hasse vet inte vem du är. Klickar du på någon vid bordet (rum-folk.js), väljer namnet
  // på kupongen eller säger det till Hasse är du hen, tills du klickar där inget går att klicka (glomDu) eller
  // sidan laddas om. Tar du kupongen på pulten i handen är du den enheten minns (RumFolk.minns).
  const duNu = () => (window.Samtal && Samtal.pult && Samtal.pult.du ? Samtal.pult.du() : null);
  // Gick det att klicka där klicket hamnade? Det som går att klicka visar en hand (cursor: pointer) eller är en
  // knapp, en länk eller ett fält, och namnet, foten och Hasse Backe sköter sina klick själva. (Bara när inget
  // annat är framme: då har klicket redan lagt tillbaka eller gått från det.)
  function tomt(e) {
    const t = e.target;
    if (e.defaultPrevented || nara() || R.vilar || R.protokoll || !(t instanceof Element)) return false;
    if (t.closest('a, button, input, select, textarea, label, summary, [role="button"], [data-vem], .rum-hdr, .rum-ft, .rum-blad, .rum-hasse-vy, .rum-hasse-knapp')) return false;
    return getComputedStyle(t).cursor !== 'pointer';
  }
  // Ett klick där inget går att klicka (wire): du är ingen igen, som när rummet öppnades. Namnet suddas ut från
  // kupongen på pulten, och din figur slutar följa markören (RumFolk.ingen). Enheten minns ändå vem du var, så ett
  // klick på dig själv vid bordet gör dig till hen igen.
  function glomDu() {
    if (!duNu() || !window.RumFolk || !RumFolk.ingen) return;
    const desk = document.getElementById('rum-kupong');
    const namn = desk && desk.querySelector('.sm-namn.du');
    if (!RumFolk.ingen()) return;
    const rita = () => { if (R.on && !duNu()) fill(); };
    if (!namn || calm()) rita();
    else namn.animate([{ opacity: 1 }, { opacity: 0, filter: 'blur(1.5px)' }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished.then(rita, () => {});
  }
  // Ett kryss, en motivering eller gängets tecken innan du har sagt vem du är: namnen på kupongen lyser (Vem är
  // du?), eller – där de inte går att välja – raden säger var du väljer dig.
  function vemForst(k) {
    k.el.classList.add('need-vem');
    k.msg.textContent = k.el.querySelector('button[data-vem]') ? 'Vem är du?' : 'Vem är du? Klicka på dig själv vid bordet.';
  }

  // Ett kryss eller en ring som tas bort suddas ut.
  function eraseCross(box) {
    for (const svg of box.querySelectorAll('.kryss:not(.ut)')) {
      svg.classList.add('ut');
      if (calm()) svg.remove();
      else svg.animate([{ opacity: 1 }, { opacity: 0, filter: 'blur(1.5px)' }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished.then(() => svg.remove(), () => {});
    }
  }

  // En ruta för ett tecken: kryssas i eller ur, och utkastet sparas – en
  // ändring av dina inlämnade tips först när den lämnas in, som på papperet.
  function tick(b) {
    const k = R.kup;
    const row = b.closest('.row');
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('x', on);
    if (on) drawCross(b, `${row.dataset.id}${b.dataset.s}`);
    else eraseCross(b);
    // (kryssar du om det är det ditt, inte Hasse Backes)
    if (k.slag !== 'gang' && pult()) hasseSkrev(pult().s.id, `${row.dataset.id}${b.dataset.s}`, false);
    const sign = SIGNS.filter((s) => row.querySelector(`[data-s="${s}"]`).getAttribute('aria-pressed') === 'true').join('');
    row.classList.toggle('tom', !sign);
    penShown(row);
    if (k.andra) {
      if (sign) k.tecken[row.dataset.id] = sign;
      else delete k.tecken[row.dataset.id];
      dirty();
    } else {
      Samtal.pult.tippa(row.dataset.id, sign);
      refreshSpara();
    }
    // fälten i foten räknas om, som på papperet
    const f = k.el.querySelector('.fot .pp-fields');
    if (f) f.outerHTML = Samtal.pult.fields(k.andra ? k.tecken : Samtal.pult.state().tecken);
    if (!k.el.querySelector('.row.tom')) k.el.classList.remove('need');
    k.msg.textContent = '';
    // (rutorna i tidningen och datorn är samma rutor)
    if (k.tippa) sidTips(k, on ? b.dataset.s : null);
  }

  // Uppgörelsen: en ruta kryssas i eller ur för gängets tecken, med
  // kulspetspennan, och tecknen sparas och delas med de andra som på papperet
  // (Samtal.pult.besluta).
  function tickGang(b) {
    const k = R.kup;
    if (k.busy) return;
    const row = b.closest('.row');
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('x', on);
    if (on) drawCross(b, `${row.dataset.id}${b.dataset.s}`, true);
    else eraseCross(b);
    const sign = SIGNS.filter((s) => row.querySelector(`[data-s="${s}"]`).getAttribute('aria-pressed') === 'true').join('');
    row.classList.toggle('tom', !sign);
    Samtal.pult.besluta(row.dataset.id, sign);
    k.next = null;
    gangState();
    levande();
    // matchen man kryssar i är den ni pratar om, hos alla
    markera(k);
    // en omtvistad match är klubbad när gängets tecken ändras – den som nu
    // blir utan förklarar – och sedan går det vidare till nästa (vidare). På bladet
    // klubbar guldordet (klubbaBlad), och ingenting byts av sig självt, och inte heller medan man läser i
    // matchbladet ovanpå (k.lapp).
    const strid = !k.en && !k.lapp && row.classList.contains('strid');
    if (strid) {
      const g = Samtal.pult.gang();
      const sk = row.querySelector('.skal');
      if (g && sk) sk.innerHTML = skal(g, row.dataset.id, g.val);
      klubba(row);
    }
    clearTimeout(k.idle);
    k.idle = setTimeout(() => (strid ? vidare(k, row) : vanta(k)), 1800);
  }

  // ---------- uppgörelsen med pennan ----------
  //
  // Första gången gängets kupong tas i handen på enheten under omgången läggs
  // de tre kupongerna ur högen på den, en i taget, genomskinliga, och var och
  // ens prickar stannar kvar i rutorna; sedan dras gängets kryss med
  // kulspetspennan, och pennan ringar in numren på de omtvistade matcherna.
  // Därefter står allt där direkt, och bladet kommer fram (en match i taget, visaVy).
  // På hela kupongen väntar pennan vid matchen ni pratar om (markera) när den är
  // omtvistad och inte klubbad, och efter ett beslut vid nästa.
  const LAGDA = 'profeterna.rum.lagda';
  // var kupongerna kommer ifrån (högen ligger till höger om kupongen) och hur de är vridna
  const FAN = [[170, 80, 6], [205, 34, -5], [140, 120, 2]];
  function forstaGangen(id) {
    try {
      const forst = localStorage.getItem(LAGDA) !== id;
      if (forst) localStorage.setItem(LAGDA, id);
      return forst;
    } catch (e) { return false; }
  }
  function uppgorelse(k, forst) {
    if (!forst) {
      k.idle = setTimeout(() => vanta(k), 1000);
      return;
    }
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    let t = 650;
    gang.forEach((g, i) => {
      const marks = [...k.el.querySelectorAll(`.sits b.sm-k${i}`)];
      if (!marks.length) return;
      const [dx, dy, a] = FAN[i % FAN.length];
      const fly = { duration: 820, delay: t, easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)' };
      const sheet = document.createElement('span');
      sheet.className = `rum-genom sm-k${i}`;
      k.el.appendChild(sheet);
      sheet.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(${a}deg)`, opacity: 0 },
        { offset: 0.2, opacity: 0.72 },
        { offset: 0.72, transform: 'none', opacity: 0.6 },
        { transform: 'none', opacity: 0 },
      ], { ...fly, fill: 'both' }).finished.then(() => sheet.remove(), () => sheet.remove());
      for (const m of marks) {
        m.animate([
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 },
          { offset: 0.2, opacity: 1 },
          { offset: 0.72, transform: 'none' },
          { transform: 'none' },
        ], { ...fly, fill: 'backwards' });
      }
      t += 230;
    });
    // gängets kryss, ett i taget, när kupongerna ligger där
    t += 700;
    [...k.el.querySelectorAll('.box .kryss.kula')].forEach((svg, n) => {
      [...svg.querySelectorAll('path')].forEach((path, j) => path.animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }],
        { duration: 110, delay: t + n * 32 + j * 60, easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'backwards' }));
    });
    t += k.el.querySelectorAll('.box .kryss.kula').length * 32 + 200;
    // pennan ringar in numren på de omtvistade matcherna (ringarna syns först
    // när pennan drar dem) och väntar sedan vid den första
    const path = [];
    let at = 0;
    for (const ring of k.el.querySelectorAll('.row.strid .rum-strid')) {
      const nr = ring.parentElement;
      const o = spot(nr);
      const cx = o.x + nr.offsetWidth / 2;
      const cy = o.y + nr.offsetHeight / 2;
      const rx = (nr.offsetWidth + 14) * 0.37;
      const ry = (nr.offsetHeight + 10) * 0.34;
      const p = (v, l, dt, e) => ({ x: cx + rx * Math.cos(v), y: cy + ry * Math.sin(v), a: PEN_SKRIV, l, t: dt, e });
      const a0 = -0.6;
      const travel = path.length ? 260 : 380;
      path.push(p(a0, 0.6, travel, 'cubic-bezier(0.4, 0, 0.2, 1)'), p(a0, 0, 40, 'ease-in'));
      at += travel + 40;
      const draw = ring.querySelector('path');
      if (draw) draw.animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], { duration: 7 * 48, delay: t + at, easing: 'linear', fill: 'backwards' });
      // förklaringen kommer fram med ringen
      const sk = nr.parentElement.querySelector('.skal');
      if (sk) sk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: t + at + 120, easing: 'ease-out', fill: 'backwards' });
      for (let s = 1; s <= 7; s++) path.push(p(a0 + (s / 7) * Math.PI * 2.15, 0, 48, 'linear'));
      path.push(p(a0 + Math.PI * 2.15, 0.45, 70, 'ease-out'));
      at += 7 * 48 + 70;
    }
    k.idle = setTimeout(() => {
      if (R.kup !== k || k.closing) return;
      if (path.length && !k.en) penGo(path);
      // (sedan en match i taget, om någon återstår: bladet)
      k.idle = setTimeout(() => (k.blada ? visaVy(k, true) : vanta(k)), at + (k.blada ? 900 : 120));
    }, t);
  }

  // Där pennan väntar vid en match: till höger om rutorna, med spetsen mot raden.
  function vidRad(row) {
    const b = row.lastElementChild;
    const o = spot(b);
    return { x: o.x + b.offsetWidth + 8, y: o.y + b.offsetHeight * 0.55, a: -6 };
  }

  // Pennan väntar vid matchen ni pratar om (markera) när den är omtvistad och inte klubbad, och lägger sig
  // annars vid sidan. Utan skyltarna: vid den första omtvistade som inte är klubbad.
  function vanta(k) {
    if (R.kup !== k || k.closing || calm()) return;
    const a = document.activeElement;
    if (a && k.el.contains(a) && a.matches('input.pen-in')) return;
    // (på bladet ligger den vid sidan)
    const row = k.en ? null : k.el.querySelector(k.skyltar ? '.row.vald.strid:not(.klubbad)' : '.row.strid:not(.klubbad)');
    const to = row ? vidRad(row) : PEN_VILA;
    if (!row && k.at && k.at.x === PEN_VILA.x && k.at.y === PEN_VILA.y) return;
    penGo([{ ...to, l: 0.45, t: 460, e: 'cubic-bezier(0.4, 0, 0.3, 1)' }, { ...to, l: row ? 0.18 : 0, t: 160, e: 'ease-in' }]);
  }
  // När en omtvistad match har klubbats går det vidare till nästa som inte är klubbad (efter den, annars
  // den första): den tas fram hos alla, om ingen har hunnit ta fram en annan, och pennan väntar där.
  function vidare(k, efter) {
    if (R.kup !== k || k.closing) return;
    const all = [...k.el.querySelectorAll('.row')];
    const open = all.filter((r) => r.matches('.strid:not(.klubbad)'));
    const i = all.indexOf(efter);
    const row = open.find((r) => all.indexOf(r) > i) || open[0] || null;
    if (row && k.skyltar && efter.classList.contains('vald')) {
      Samtal.pult.valj(row.dataset.id);
      markera(k);
    }
    vanta(k);
  }
  // En match tas fram: den ni pratar om, hos alla (Samtal.pult.valj), och pennan går dit om den är omtvistad.
  function taFram(k, row) {
    Samtal.pult.valj(row.dataset.id);
    markera(k);
    clearTimeout(k.idle);
    k.idle = setTimeout(() => vanta(k), 220);
  }

  // Bocken vid numret på en klubbad match, och på remsan under bladet.
  function bocka(k, row) {
    row.classList.add('klubbad');
    const nr = row.querySelector('.pp-nr');
    nr.insertAdjacentHTML('beforeend', bockSvg(row.dataset.id));
    if (!calm()) nr.lastElementChild.querySelector('path').animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], { duration: 220, easing: 'cubic-bezier(0.3, 0, 0.5, 1)', fill: 'backwards' });
    bladLage(k);
  }
  // En match klubbas: bocken vid numret, sparad på enheten och delad med de andra
  // (Samtal.pult.klubba).
  function klubba(row) {
    const k = R.kup;
    if (!k || row.classList.contains('klubbad')) return;
    Samtal.pult.klubba(row.dataset.id);
    bocka(k, row);
  }

  // ---------- bladet: en match i taget ----------
  //
  // Med gängets kupong i handen, medan den går att fylla i, går man igenom matcherna en i taget: bladet
  // (.rum-handen.en i rum.css) är samma kupong med bara matchen ni pratar om (.row.vald, samma hos alla) –
  // numret, lagen, hur överens vi är som en stämpel med en rad om vad som skiljer (grad i samtal.js), de
  // tre rutorna stora med vilka som har tecknet under, och remsan med alla nummer. Guldordet Klubba
  // bockar av matchen och tar fram nästa som inte är klubbad, hos alla; när ingen återstår kommer hela
  // kupongen, där guldordet sparar den. Hela kupongen visar alla rader som förut, och ett tryck på en
  // match där tar fram den på bladet.

  // Guldordet på bladet: Klubba med tecknen som klubbas (Klubba X2) – släckt tills matchen har ett
  // tecken – eller Nästa när den redan är klubbad. (Medan klubban faller står ordet kvar, k.klubbar.)
  function klubbaHtml(k) {
    const row = k.el.querySelector('.row.vald');
    const klar = Boolean(row && row.classList.contains('klubbad')) && !k.klubbar;
    const gar = Boolean(row && row.querySelector('button.box')) && (klar || !row.classList.contains('tom'));
    const tecken = row ? [...row.querySelectorAll('.box.x')].map((b) => b.dataset.s || '').join('') : '';
    return `<button type="button" class="guld" data-klubba${gar ? '' : ' disabled'}>${klar ? 'Nästa' : `Klubba${tecken ? ` ${tecken}` : ''}`}</button>`;
  }
  // Remsan och guldordet följer matchen ni pratar om och det som är klubbat.
  function bladLage(k) {
    const remsa = k.el.querySelector(':scope > .remsa');
    if (!remsa) return;
    for (const b of remsa.children) {
      const row = k.el.querySelector(`.row[data-id="${CSS.escape(b.dataset.fram)}"]`);
      const nu = Boolean(row && row.classList.contains('vald'));
      const klar = Boolean(row && row.classList.contains('klubbad'));
      b.classList.toggle('nu', nu);
      if (nu) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
      if (b.classList.contains('klar') === klar) continue;
      b.classList.toggle('klar', klar);
      const bock = b.querySelector('.rum-bock');
      if (klar && !bock) {
        b.firstElementChild.insertAdjacentHTML('afterend', bockSvg(`r${b.dataset.fram}`));
        if (!calm()) b.querySelector('.rum-bock path').animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], { duration: 220, easing: 'cubic-bezier(0.3, 0, 0.5, 1)', fill: 'backwards' });
      } else if (!klar && bock) bock.remove();
    }
    if (k.en && k.gw && !k.busy) k.gw.innerHTML = klubbaHtml(k);
  }
  // Vyn byts: bladet med en match i taget (en) eller hela kupongen. Papperet, skyltarna och orden glider
  // till sin nya plats och storlek.
  function visaVy(k, en) {
    if (!k.skyltar || k.closing || Boolean(k.en) === en) return;
    // (bladet behöver en match: den ni pratar om, annars den första som går att fylla i)
    if (en && !k.el.querySelector('.row.vald')) {
      const forst = k.el.querySelector('.row:not(.klubbad) button.box') || k.el.querySelector('.row button.box');
      if (!forst) return;
      Samtal.pult.valj(forst.closest('.row').dataset.id);
      markera(k);
    }
    const mjukt = !calm() && !(k.anim && k.anim.playState === 'running');
    const fore = mjukt ? { m: getComputedStyle(k.el).transform, s: k.skyltar.el.getBoundingClientRect() } : null;
    lasa(k, 0);
    k.en = en;
    k.el.classList.toggle('en', en);
    gangState(k.msg.textContent);
    flyttaHand(k);
    bladLage(k);
    // pennan lägger sig vid sidan, där foten nu är
    clearTimeout(k.idle);
    for (const a of k.pen.getAnimations()) a.cancel();
    Object.assign(k.pen.style, penAt(PEN_VILA));
    k.at = PEN_VILA;
    if (!en) k.idle = setTimeout(() => vanta(k), 700);
    if (!fore) return;
    const takt = { duration: 420, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' };
    k.el.animate([{ transform: fore.m }, { transform: handFrames(held())[3].transform }], takt);
    const nu = k.skyltar.el.getBoundingClientRect();
    if (nu.width) {
      k.skyltar.el.animate([{ transformOrigin: '0 0', transform: `translate(${r1(fore.s.left - nu.left)}px, ${r1(fore.s.top - nu.top)}px) scale(${(fore.s.width / nu.width).toFixed(4)})` },
        { transformOrigin: '0 0', transform: 'none' }], takt);
    }
    k.rad.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 160, easing: 'ease-out', fill: 'backwards' });
    k.pen.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 160, easing: 'ease-out', fill: 'backwards' });
  }
  // Guldordet på bladet: matchen klubbas – bocken, och blyertsen blir bläck – och nästa som inte är
  // klubbad tas fram hos alla (efter den, annars den första); när ingen återstår kommer hela kupongen.
  function klubbaBlad(k) {
    if (k.busy || k.klubbar) return;
    // (har du inte sagt vem du är går kupongen bara att titta på)
    if (!duNu()) {
      vemForst(k);
      return;
    }
    const row = k.el.querySelector('.row.vald');
    if (!row) return;
    const ny = !row.classList.contains('klubbad') && Boolean(row.querySelector('button.box'));
    if (ny) {
      k.klubbar = true;
      klubba(row);
    }
    const nasta = () => {
      k.klubbar = null;
      // (har någon hunnit ta fram en annan match står den kvar)
      if (R.kup !== k || k.closing) return;
      if (!k.en || !row.classList.contains('vald')) {
        bladLage(k);
        return;
      }
      const all = [...k.el.querySelectorAll('.row')];
      const kvar = all.filter((r) => !r.classList.contains('klubbad') && r.querySelector('button.box'));
      const i = all.indexOf(row);
      const till = kvar.find((r) => all.indexOf(r) > i) || kvar[0] || null;
      if (!till) {
        visaVy(k, false);
        return;
      }
      Samtal.pult.valj(till.dataset.id);
      markera(k);
    };
    if (!ny || calm()) nasta();
    else k.klubbar = setTimeout(nasta, 620);
  }

  // ---------- skyltarna: vem vill vad i matchen ni pratar om ----------
  //
  // Med gängets kupong i handen, medan den går att fylla i, är matchen ni pratar om överstruken med
  // märkpenna (.row.vald) – samma match hos alla (Samtal.pult.gang().vald: den någon tog fram eller
  // kryssade i senast, annars den första som inte är klubbad) – och gänget håller upp sina tips
  // i den: en stillbild av dem ur 3D-duken, tagen när kupongen tas upp (rummet bakom står ändå still så
  // länge, stillaBakom, så det kostar inget medan man kryssar), med en lapp framför var och en i hens
  // handstil och bläck. Utan gänget i 3D står porträtten där i stället. Ovanför kupongen på höjden, till
  // höger om den där fönstret är brett (held).
  //   form: bredd genom höjd, min–max: höjden ovanför kupongen i telefonen, hog: så mycket höjd över
  //   krävs för att de ska stå ovanför annars, sida–bred: bredden bredvid kupongen, luft: mellan dem och kupongen
  //   UT: hur mycket av duken som är med, räknat från platserna vid bordet (delar av dukens bredd och höjd)
  const SKYLT = { form: 1.66, min: 116, max: 178, hog: 150, bred: 330, sida: 200, luft: 14, upp: 64, ut: { v: 0.088, h: 0.075, o: 0.47, u: 0.135 }, vrid: [-6, 3, 7] };
  function skyltar(k) {
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const el = document.createElement('div');
    el.className = 'rum-skyltar';
    el.id = 'rum-skyltar';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Gängets tips i matchen ni pratar om');
    el.innerHTML = '<canvas aria-hidden="true"></canvas>' + gang.map((g, i) => {
      const src = photoOf(g.id);
      return `<span class="lapp sm-k${i}" data-vem="${esc(g.id)}" hidden>${src ? `<img src="${esc(src)}" alt="" draggable="false">` : ''}<b></b></span>`;
    }).join('');
    R.el.append(el);
    k.skyltar = { el, text: {} };
    if (!k.sidor) sidor(k);
    // (bilden tas när kupongen har lämnat pulten: då har kameran hunnit ställa sig rakt framför)
    if (calm()) skyltBild(k);
    else k.skyltar.t = setTimeout(() => skyltBild(k), 420);
    markera(k, true);
  }
  // Skyltarna i fönstrets mått (held): lapparnas storlek följer bredden.
  function stallSkyltar(k, h) {
    const s = k && k.skyltar;
    if (!s || !h.skylt) return;
    Object.assign(s.el.style, { left: `${r1(h.skylt.left)}px`, top: `${r1(h.skylt.top)}px`, width: `${r1(h.skylt.width)}px`, height: `${r1(h.skylt.height)}px`, fontSize: `${r1(Math.max(7, h.skylt.width / 29))}px` });
  }
  // Stillbilden: gänget ritas en gång och biten runt bordet kopieras ur duken (i samma uppgift, innan
  // grafikkortet släpper bilden), med kanterna tonade. Lapparna ställs framför var och ens plats.
  function skyltBild(k) {
    const s = k.skyltar;
    if (R.kup !== k || k.closing || !s) return;
    const lappar = [...s.el.querySelectorAll('.lapp')];
    const duk = s.el.querySelector('canvas');
    const d = document.getElementById('rum-3d');
    let pl = null;
    if (R.fig && R.fig.platser && d && d.width && !R.el.classList.contains('grafik-borta')) {
      try {
        const t = now();
        R.fig.draw(t, ...synlig(), neonOn(t));
        const p = R.fig.platser(SKYLT.upp);
        const xs = Object.values(p).map((v) => v[0]);
        const ys = Object.values(p).map((v) => v[1]);
        const U = SKYLT.ut;
        const x0 = Math.min(...xs) - U.v;
        const y0 = Math.min(...ys) - U.o;
        const b = Math.max(...xs) + U.h - x0;
        const ho = Math.max(...ys) + U.u - y0;
        const pr = Math.min(window.devicePixelRatio || 1, 2);
        duk.width = Math.round(SKYLT.bred * pr);
        duk.height = Math.round((SKYLT.bred / SKYLT.form) * pr);
        const g = duk.getContext('2d');
        // (biten har skyltarnas form: det som inte ryms på höjden skärs i underkanten, vid bordet)
        const hojd = (b * d.width) / SKYLT.form / d.height;
        g.drawImage(d, x0 * d.width, y0 * d.height, b * d.width, hojd * d.height, 0, 0, duk.width, duk.height);
        // syns någon av dem? (annars är duken tom: grafiken borta eller gänget utlånat till skyltfönstret)
        const syns = Object.values(p).some(([x, y]) => g.getImageData(Math.round(((x - x0) / b) * duk.width), Math.round(((y - y0) / hojd) * duk.height), 1, 1).data[3] > 0);
        if (syns) {
          // kanterna tonar bort: bordets ben och det som står bredvid gänget skärs inte tvärt
          g.globalCompositeOperation = 'destination-in';
          const ton = (x1, y1, x2, y2, stopp) => {
            const gr = g.createLinearGradient(x1, y1, x2, y2);
            for (const [o, a] of stopp) gr.addColorStop(o, `rgba(0, 0, 0, ${a})`);
            g.fillStyle = gr;
            g.fillRect(0, 0, duk.width, duk.height);
          };
          ton(0, 0, duk.width, 0, [[0, 0], [0.09, 1], [0.91, 1], [1, 0]]);
          ton(0, 0, 0, duk.height, [[0, 1], [0.8, 1], [1, 0]]);
          g.globalCompositeOperation = 'source-over';
          pl = Object.fromEntries(Object.entries(p).map(([key, [x, y]]) => [key, [(x - x0) / b, (y - y0) / hojd]]));
        }
      } catch (e) { pl = null; }
    }
    s.el.classList.toggle('utan', !pl);
    // (utan bilden står de i namnens ordning, jämnt fördelade)
    const ordning = pl ? lappar.slice().sort((a, b) => pl[a.dataset.vem.toLowerCase()][0] - pl[b.dataset.vem.toLowerCase()][0]) : lappar;
    ordning.forEach((l, i) => {
      const [x, y] = pl ? pl[l.dataset.vem.toLowerCase()] : [(i + 0.5) / lappar.length, 0.6];
      l.style.left = `${r1(x * 100)}%`;
      l.style.top = `${r1(y * 100)}%`;
      l.style.setProperty('--vrid', `${pl ? SKYLT.vrid[i % SKYLT.vrid.length] : 0}deg`);
      l.dataset.i = i;
    });
  }
  // Matchen ni pratar om: raden stryks över, och lapparna visar var och ens tips i den. Den som byter
  // tips på lappen sänker den och håller upp den igen, en i taget från vänster. tyst: utan rörelser.
  function markera(k, tyst = false) {
    const s = k.skyltar;
    if (!s) return;
    const g = Samtal.pult.gang();
    const id = g ? g.vald : null;
    for (const row of k.el.querySelectorAll('.row')) row.classList.toggle('vald', row.dataset.id === id);
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const who = (g && id && g.who[id]) || [];
    const nr = id ? k.rd.ids.indexOf(id) + 1 : 0;
    let n = 0;
    for (const l of s.el.querySelectorAll('.lapp')) {
      const vem = l.dataset.vem;
      const tips = SIGNS.filter((t, j) => (who[j] || []).includes(vem));
      const text = tips.join(' ');
      if (s.text[vem] === text && s.nr === nr) continue;
      const forr = s.text[vem];
      s.text[vem] = text;
      const b = l.querySelector('b');
      const namn = (gang.find((x) => x.id === vem) || {}).namn || vem;
      const satt = () => {
        b.textContent = text;
        l.hidden = !text;
        l.classList.toggle('tva', tips.length === 2);
        l.classList.toggle('tre', tips.length === 3);
        l.setAttribute('aria-label', text ? `${namn}: ${tips.join(', ')}` : '');
      };
      if (tyst || calm() || !forr || !text) {
        satt();
        if (!tyst && !calm() && text) l.animate([{ opacity: 0, translate: '0 0.5em' }, { opacity: 1, translate: '0 0' }], { duration: 200, delay: 70 * n, easing: 'ease-out', fill: 'backwards' });
      } else {
        const ner = l.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 0.55em', opacity: 0 }], { duration: 130 + 15 * n, delay: 85 * (Number(l.dataset.i) || n), easing: 'ease-in', fill: 'forwards' });
        ner.finished.then(() => {
          satt();
          ner.cancel();
          l.animate([{ translate: '0 0.55em', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 190, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1.2)' });
        }, satt);
      }
      n += 1;
    }
    s.nr = nr;
    bladLage(k);
    // (ligger matchbladet ovanpå är det dess match man läser om)
    sidMatch(k, k.lapp ? k.lapp.id : id);
  }

  // ---------- sidorna: läsa om matchen ni pratar om ----------
  //
  // På bladet (en match i taget) ligger Helgarderats uppslag om matchen till vänster om kupongen och datorn med
  // matchakten till höger, men bara en sak i taget är framme: av de andra syns kanten längst ut i fönstret, mörk, så
  // att det finns ett enda ställe att titta på (2026-12-27, "Det blir alldeles för mycket information på skärmen att
  // ha allting sida vid sida"). Ett tryck på kanten, ett svep åt sidan eller ←/→ drar fram den, och kupongen glider åt
  // andra hållet. Skyltarna och orden under kupongen står kvar, så att det går att klubba medan man läser. Lägg
  // tillbaka, Esc, bakåt och ett klick utanför går först till kupongen.
  // Båda följer matchen ni pratar om, också när någon annan tar fram nästa (markera). Vad man har framme är ens eget.
  // Datorn är den på disken: terminalen lånas ut (lana i rum-register.js) så länge kupongen är i handen.
  //
  // Din egen kupong (tippa, 2026-12-27: "hjälp via datorn eller Helgarderat") har samma två, men där är rutorna 1, X och 2 med i
  // dem: på en tipskupong längst ner på tidningens sida och som tre knappar i datorn. Kryssen är kupongens egna (tick),
  // så det spelar ingen roll var man sätter dem. Matchen är den man senast rörde vid på kupongen, och från början den
  // första utan tecken (sidVald); den är överstruken med gult som på gängets kupong. Nästa går till raden under.
  //
  // Med matchbladet ovanpå kupongen (k.lapp, 2026-12-29: "går att swipea åt sidorna här också") är det likadant: svepet
  // i sidled drar fram tidningen och datorn om bladets match, och bladet ligger kvar på kupongen så att man kommer
  // tillbaka till det. Svepet upp och ner är bladets eget (rum-matchblad.js), och fingret håller bara i ett av dem (fri).
  //   kant: så mycket som syns av dem längst ut, luft: mellan dem och kupongen, vid: -1 tidningen, 0 kupongen, 1 datorn
  const SIDA = { bred: { kant: 56, luft: 14 }, smal: { kant: 20, luft: 10 }, hel: { kant: 14, luft: 6 } };
  // (alla rader i telefonen: kanterna är smalare, så att kupongen blir så bred som möjligt)
  const sidMatt = () => (R.smal && R.kup && R.kup.tippa ? SIDA.hel : R.smal || R.lag ? SIDA.smal : SIDA.bred);
  // (syns de: på bladet, och på din egen kupong)
  const sidPa = (k) => Boolean(k.en || k.tippa);
  // (på datorn har hela kupongen samma plats som bladet, så att inget flyttar sig emellan; i telefonen får den hela bredden)
  const harSidor = () => Boolean(R.kup && R.kup.sidor && (sidPa(R.kup) || !(R.smal || R.lag)));
  const sidKant = () => (harSidor() ? sidMatt().kant : 0);
  const sidLuft = () => (harSidor() ? sidMatt().luft : 0);

  function sidor(k) {
    const ny = (namn, etikett, inre) => {
      const el = document.createElement('section');
      el.className = `rum-sida ${namn} utom`;
      el.setAttribute('aria-label', etikett);
      el.innerHTML = `${inre}<button type="button" class="rs-fram" aria-label="${etikett}"></button>`;
      // (en länk i tidningen: källorna i en ny flik som annars, namnet leder ingenstans här)
      el.addEventListener('click', (e) => {
        const a = e.target.closest('a');
        if (a && (a.getAttribute('href') || '').startsWith('#')) e.preventDefault();
        if (e.target.closest('.rs-fram')) lasa(k, namn === 'tid' ? -1 : 1);
        const t = e.target.closest('[data-tips]');
        if (t) sidTippa(k, t.dataset.tips);
      });
      R.el.append(el);
      return el;
    };
    k.sidor = { vid: 0, id: null, inne: false,
      tid: ny('tid', 'Helgarderat', '<div class="rs-in"><div class="hg"></div></div>'),
      dat: ny('dat', 'Datorn', '<div class="rs-in"><div class="rum-regn lan"></div></div>') };
    k.sidor.tid.hidden = k.sidor.dat.hidden = true;
    k.sidor.hjul = sidHjul(k);
    if (k.tippa) {
      // (i datorn läggs de i terminalen när den är lånad, sidMatch)
      k.sidor.tips = ['tid', 'dat'].map((namn) => {
        const t = document.createElement('div');
        t.className = 'rs-tips';
        t.setAttribute('role', 'group');
        t.setAttribute('aria-label', 'Ditt tips');
        t.innerHTML = SIGNS.map((x) => `<button type="button" data-tips="${x}" aria-pressed="false"><span><i>${x}</i></span><b></b></button>`).join('');
        k.sidor[namn].classList.add('tippar');
        return t;
      });
      k.sidor.tid.firstElementChild.after(k.sidor.tips[0]);
      k.sidor.dat.querySelector('.rum-regn').classList.add('tippar');
      const forst = k.el.querySelector('.row.tom button.box') || k.el.querySelector('button.box');
      sidVald(k, forst.closest('.row').dataset.id);
    }
    // (numret kan komma efter kupongen)
    hamtaTidning().then(() => {
      if (R.kup !== k || k.closing || !k.sidor) return;
      const { id } = k.sidor;
      k.sidor.id = null;
      if (k.tippa) sidVald(k, id);
      else markera(k, true);
    });
  }
  // ---- din egen kupong: rutorna i tidningen och i datorn ----
  const sidRad = (k) => k.sidor && k.sidor.id && k.el.querySelector(`.row[data-id="${CSS.escape(k.sidor.id)}"]`);
  // Matchen tidningen och datorn visar. En match som har startat går inte att tippa och tas inte fram, utom när
  // matchbladet visar den: då är rutorna borta.
  function sidVald(k, id, delat = false) {
    const rad = k.sidor && k.el.querySelector(`.row[data-id="${CSS.escape(String(id))}"]`);
    const kan = Boolean(rad && rad.querySelector('button.box'));
    if (!rad || !(kan || k.lapp)) return;
    for (const t of k.sidor.tips) t.hidden = !kan;
    k.sidor.tid.classList.toggle('tippar', kan);
    k.sidor.dat.querySelector('.rum-regn').classList.toggle('tippar', kan);
    for (const r of k.el.querySelectorAll('.row')) r.classList.toggle('nu', r === rad);
    sidMatch(k, rad.dataset.id, delat);
    const m = k.matcher.find((x) => String(x.id) === rad.dataset.id);
    // (i datorn tavlans korta namn, som i raderna ovanför)
    [short, (n) => BOARD[n] || short(n)].forEach((kort, i) => {
      const namn = m ? [kort(m.home), 'Oavgjort', kort(m.away)] : ['', 'Oavgjort', ''];
      [...k.sidor.tips[i].children].forEach((b, j) => { b.lastElementChild.textContent = namn[j]; });
    });
    sidTips(k);
    const n = k.rad.querySelector('[data-nasta]');
    if (n) n.textContent = sidEfter(k) ? 'Nästa' : 'Till kupongen';
  }
  // Rutorna visar det som står på kupongen; ny: tecknet som nyss kryssades i, vars streck dras.
  function sidTips(k, ny = null) {
    const rad = sidRad(k);
    if (!rad || !rad.querySelector('button.box')) return;
    // (matchbladet under det man läser har samma rutor)
    if (k.lapp && k.sidor.vid) k.lapp.tecken();
    for (const t of k.sidor.tips) {
      for (const b of t.children) {
        const x = b.dataset.tips;
        const pa = rad.querySelector(`[data-s="${x}"]`).getAttribute('aria-pressed') === 'true';
        b.setAttribute('aria-pressed', String(pa));
        const kryss = b.querySelector('.kryss');
        if (kryss) kryss.remove();
        if (!pa || t !== k.sidor.tips[0]) continue;
        b.firstElementChild.insertAdjacentHTML('beforeend', crossSvg(`${rad.dataset.id}${x}`));
        if (x === ny && !calm()) {
          b.querySelectorAll('.kryss path').forEach((p, i) => p.animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], { duration: 120, delay: 170 * i, easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'backwards' }));
        }
      }
    }
  }
  function sidTippa(k, x) {
    if (!duNu()) {
      lagenUt(true);
      lasa(k, 0);
      vemForst(k);
      return;
    }
    const rad = sidRad(k);
    const b = rad && rad.querySelector(`button.box[data-s="${x}"]`);
    if (b) tick(b);
  }
  // Raden under som går att tippa; efter den sista är det kupongens tur, där den lämnas in.
  function sidEfter(k) {
    const rader = [...k.el.querySelectorAll('.row')];
    return rader.slice(rader.indexOf(sidRad(k)) + 1).find((r) => r.querySelector('button.box')) || null;
  }
  function sidNasta(k) {
    const r = sidEfter(k);
    if (r) {
      sidVald(k, r.dataset.id);
      // (matchbladet följer med, så att man kommer tillbaka till samma match)
      if (k.lapp) k.lapp.till(r.dataset.id);
      return;
    }
    // (Till kupongen: matchbladet läggs bort)
    lagenUt(true);
    lasa(k, 0);
  }
  // Matchen byts: tidningen och datorn slår upp den. Den man läser tonar över. (delat: datorn slår upp den för sig, sidSnart)
  function sidDator(k, id) {
    const s = k.sidor;
    if (!s || s.dat.hidden || s.id !== id) return;
    R.reg.lana(s.dat.querySelector('.rum-regn'), id);
    const term = s.tips && s.dat.querySelector('.reg-term');
    if (term && !term.contains(s.tips[1])) term.append(s.tips[1]);
  }
  function sidMatch(k, id, delat = false) {
    const s = k.sidor;
    if (!s || !id || s.id === id) return;
    s.id = id;
    const html = hgNumret && window.RumTidning && RumTidning.uppslag ? RumTidning.uppslag(hgNumret, id) : '';
    const hg = s.tid.querySelector('.hg');
    hg.innerHTML = html;
    s.tid.hidden = !html;
    s.tid.firstElementChild.scrollTop = 0;
    s.dat.hidden = !(R.reg && R.reg.lana);
    if (!delat) sidDator(k, id);
    if (s.vid < 0 && !html) lasa(k, 0);
    stallSidor(k);
    const framme = s.vid < 0 ? s.tid : s.vid > 0 ? s.dat : null;
    if (framme && !calm()) framme.firstElementChild.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }
  // Storleken: som kupongen. I telefonen går den man läser ända ut till skärmkanten på sin sida, så att texten blir
  // så stor som möjligt.
  function stallSidor(k, h = held()) {
    const s = k && k.sidor;
    if (!s) return;
    // (på hela kupongen är de utanför fönstret, och behåller storleken på vägen ut)
    if (!sidPa(k)) {
      sidLage(k);
      return;
    }
    // (din egen kupong är bredare än hög på datorn: tidningen och datorn står mitt för den, lika breda som på bladet)
    const { top, height } = h.box;
    const width = k.tippa ? Math.min(h.box.width, height * 1.04) : h.box.width;
    const left = h.box.left + (h.box.width - width) / 2;
    s.ruta = { left, width };
    const ut = R.smal ? 8 : 0;
    const vanster = ut ? Math.min(left, ut) : left;
    const hoger = ut ? Math.max(left + width, innerWidth - ut) : left + width;
    const ruta = (el, x, b) => Object.assign(el.style, { left: `${r1(x)}px`, top: `${r1(top)}px`, width: `${r1(b)}px`, height: `${r1(height)}px` });
    ruta(s.tid, vanster, left + width - vanster);
    ruta(s.dat, left, hoger - left);
    // hur långt det är ut till kanten, åt vänster och åt höger
    const kant = sidMatt().kant;
    s.steg = [left + width - kant, innerWidth - kant - left];
    s.kup = [h.box.left + h.box.width - kant, innerWidth - kant - h.box.left];
    const matt = `${r1(width)}×${r1(height)}×${R.smal}`;
    if (s.matt !== matt || !s.passad) {
      s.matt = matt;
      s.passad = Boolean(s.id);
      s.dat.querySelector('.rum-regn').classList.toggle('tel', Boolean(R.smal));
      if (window.RumTidning) RumTidning.passa(s.tid.querySelector('.hg'), left + width - vanster, height);
      if (R.reg && R.reg.passaLan) R.reg.passaLan();
    }
    // (första gången, också från hela kupongen: in från kanten, inte över kupongen)
    if (!s.stalld) {
      const { inne } = s;
      Object.assign(s, { stalld: true, inne: false });
      R.el.classList.add('sid-drag');
      sidLage(k);
      void s.tid.offsetWidth;
      R.el.classList.remove('sid-drag');
      s.inne = inne;
    }
    // (medan de sveps ställer svepet dem)
    if (!s.ror && !s.drar) sidLage(k);
  }
  // Var de tre står: den som är framme (vid) i mitten och grannen i kanten.
  function sidLage(k) {
    const s = k.sidor;
    if (!s.steg) return;
    s.u = s.vid;
    const [v, hg] = s.steg;
    const inne = s.inne && sidPa(k) && !k.closing;
    const x = (p) => ({ '-2': -v - hg, '-1': -v, 0: 0, 1: hg, 2: v + hg })[p];
    R.el.classList.toggle('sid-still', calm());
    const ut = sidMatt().kant + 30;
    const satt = (el, p, px) => {
      el.style.translate = `${r1(px)}px 0px`;
      el.classList.toggle('framme', inne && p === 0);
      // (den som är två steg bort ligger färdig utanför fönstret, så att den inte behöver ritas när man sveper tillbaka)
      el.classList.toggle('utom', !inne);
      el.lastElementChild.tabIndex = Math.abs(p) > 1 ? -1 : 0;
      el.firstElementChild.inert = !(inne && p === 0);
      if (s.tips && el === s.tid) s.tips[0].inert = el.firstElementChild.inert;
    };
    satt(s.tid, -1 - s.vid, inne ? x(-1 - s.vid) : -v - ut);
    satt(s.dat, 1 - s.vid, inne ? x(1 - s.vid) : hg + ut);
    // (kupongen ligger i scenens mått)
    const kx = inne ? (s.vid > 0 ? -s.kup[0] : s.vid < 0 ? s.kup[1] : 0) : 0;
    k.el.style.translate = kx ? `${r1(kx / (R.k || 1))}px 0px` : '0px 0px';
    k.el.classList.toggle('undan', inne && s.vid !== 0);
  }
  function sidorFram(k) {
    if (!k.sidor || R.kup !== k || k.closing || k.sidor.inne) return;
    // (från sin plats utanför fönstret)
    void k.sidor.tid.offsetWidth;
    k.sidor.inne = true;
    sidLage(k);
  }
  // ---- svepet: de tre följer fingret, eller två fingrar på styrplattan, och glider fram med farten det hade ----
  //
  // u är var man är: -1 tidningen, 0 kupongen, 1 datorn och däremellan på väg. Allt som syns på vägen följer av u
  // (sidPlats), så att mörkret över den man är på väg till lättar i takt med svepet. Fingret ställer dem direkt, och
  // när man släpper glider de med fjädern i rum-svep.js, på grafikkortet. Ett nytt svep tar vid där de är.
  const sidUndan = () => (R.smal ? 0.68 : 0.42); // (som .rum-handen.undan i rum.css)
  function sidPlats(k, u) {
    const s = k.sidor;
    const [v, hg] = s.steg;
    const a = Math.min(1, Math.abs(u));
    const vag = (x0, x1) => x0 + (x1 - x0) * Math.abs(u);
    return u < 0
      ? { tid: vag(-v, 0), dat: vag(hg, v + hg), kup: s.kup[1] * -u, tm: 1 - a, dm: 1, ko: 1 - (1 - sidUndan()) * a }
      : { tid: vag(-v, -v - hg), dat: vag(hg, 0), kup: -s.kup[0] * u, tm: 1, dm: 1 - a, ko: 1 - (1 - sidUndan()) * a };
  }
  const sidLangd = (k, u, hall) => k.sidor.steg[u < 0 || (u === 0 && hall < 0) ? 0 : 1];
  const sidDelar = (k) => [k.sidor.tid, k.sidor.dat, k.el, k.sidor.tid.lastElementChild, k.sidor.dat.lastElementChild];
  const sidBild = (k, p) => [{ translate: `${r1(p.tid)}px 0px` }, { translate: `${r1(p.dat)}px 0px` }, { translate: `${r1(p.kup / (R.k || 1))}px 0px`, opacity: p.ko.toFixed(3) },
    { opacity: p.tm.toFixed(3) }, { opacity: p.dm.toFixed(3) }];
  function sidStall(k, u) {
    k.sidor.u = u;
    const bild = sidBild(k, sidPlats(k, u));
    sidDelar(k).forEach((el, i) => { Object.assign(el.style, bild[i], { transition: 'none' }); });
  }
  // Glidningen stannar där den är.
  function sidFanga(k) {
    const s = k.sidor;
    const r = s.ror;
    if (!r) return;
    s.ror = null;
    sidStall(k, r.vid + r.f.at(Number(r.ror[0].currentTime) || 0) / r.l);
    for (const a of r.ror) a.cancel();
  }
  // Svepet är klart: klasserna i rum.css tar över.
  function sidLugn(k) {
    const s = k.sidor;
    if (!s) return;
    if (s.ror) for (const a of s.ror.ror) a.cancel();
    s.ror = null;
    s.drar = false;
    sidLage(k);
    const delar = sidDelar(k);
    for (const el of delar) Object.assign(el.style, { opacity: '', transition: 'none' });
    requestAnimationFrame(() => { if (!s.ror && !s.drar) for (const el of delar) el.style.transition = ''; });
  }
  // De glider till vid. fart: fingrets i sidled, i bildpunkter per millisekund.
  function sidGlid(k, fart = 0) {
    const s = k.sidor;
    const { vid } = s;
    s.drar = false;
    if (s.ror) sidFanga(k);
    const u = s.u;
    if (calm() || Math.abs(u - vid) < 0.002) {
      sidLugn(k);
      return;
    }
    const l = sidLangd(k, Math.abs(u) > Math.abs(vid) ? u : vid, 0);
    const f = RumSvep.fjader((u - vid) * l, -fart);
    const bilder = f.prov.map((x) => sidBild(k, sidPlats(k, vid + x / l)));
    const o = { duration: f.ms, easing: 'linear', fill: 'both' };
    const r = { f, l, vid, ror: sidDelar(k).map((el, i) => el.animate(bilder.map((b) => b[i]), o)) };
    // (det animeringarna slutar i står under dem)
    sidStall(k, vid);
    s.ror = r;
    r.ror[0].finished.then(() => { if (s.ror === r && k.sidor === s) sidLugn(k); }, () => {});
    // (det som kommer fram går att röra vid så snart rörelsen är i gång)
    RumSvep.efter(() => {
      if (s.ror !== r || k.sidor !== s) return;
      const framme = vid < 0 ? s.tid : vid > 0 ? s.dat : null;
      if (!framme) return;
      framme.classList.add('framme');
      framme.firstElementChild.inert = false;
      if (s.tips && framme === s.tid) s.tips[0].inert = false;
    });
  }
  const sidFinns = (k, vid) => Math.abs(vid) <= 1 && !(vid < 0 && k.sidor.tid.hidden) && !(vid > 0 && k.sidor.dat.hidden);
  // Ett svep börjar, från där de är. → u
  function sidBorja(k) {
    sidNu(k);
    sidFanga(k);
    k.sidor.drar = true;
    return k.sidor.u;
  }
  // px: fingrets väg i sidled sedan u0. Finns inget mer åt det hållet följer de med bara lite.
  function sidDra(k, u0, px) {
    const s = k.sidor;
    let u = u0 - px / sidLangd(k, u0, -px);
    const kant = [s.vid - 1, s.vid + 1].map((v) => (sidFinns(k, v) ? v : s.vid));
    if (u < kant[0]) u = kant[0] - (kant[0] === s.vid ? Math.min(0.12, (kant[0] - u) * 0.2) : 0);
    else if (u > kant[1]) u = kant[1] + (kant[1] === s.vid ? Math.min(0.12, (u - kant[1]) * 0.2) : 0);
    sidStall(k, u);
  }
  // Tidningen (-1), kupongen (0) eller datorn (1) tas fram. fart: med ett svep, i den farten. → om något hände.
  function lasa(k, vid, fart = null) {
    const s = k && k.sidor;
    if (!s || !s.inne || k.closing || vid === s.vid || Math.abs(vid) > 1) return false;
    // (matchbladet ovanpå kupongen ligger kvar och följer med åt sidan)
    if (k.lapp && !k.lapp.fri()) return false;
    sidNu(k);
    if ((vid && !sidPa(k)) || !sidFinns(k, vid)) return false;
    s.vid = vid;
    if (vid) lager('sida', () => lasa(k, 0));
    else lagerUt('sida');
    sidGlid(k, fart || 0);
    const resten = () => {
      if (R.kup !== k || k.closing || k.sidor !== s || s.vid !== vid) return;
      // (din egen kupong: orden byts, och ställer sig under det som är framme)
      if (k.tippa && k.rad.classList.contains('laser') !== Boolean(vid)) {
        k.rad.classList.toggle('laser', Boolean(vid));
        k.msg.textContent = '';
        placeRow(held());
        if (!calm()) k.rad.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 80, easing: 'ease-out', fill: 'backwards' });
      }
      if (!vid) (k.lapp ? k.lapp.el : k.el).focus({ preventScroll: true });
    };
    // (efter ett svep när rörelsen är i gång, så att den inte får vänta)
    if (fart == null || calm()) resten();
    else RumSvep.efter(resten);
    return true;
  }
  // Kupongen läggs tillbaka: kanterna glider ut, och datorn får tillbaka sin terminal.
  function sidorUt(k, nu) {
    const s = k.sidor;
    if (!s) return;
    clearTimeout(s.t);
    if (s.vid) lagerUt('sida');
    if (k.snart) k.snart.av();
    k.snart = null;
    if (s.ror || s.drar) {
      sidFanga(k);
      s.drar = false;
      for (const el of sidDelar(k)) Object.assign(el.style, { opacity: '', transition: '' });
      void k.el.offsetWidth;
    }
    s.vid = 0;
    s.inne = false;
    sidLage(k);
    if (nu) sidorBort(k);
  }
  function sidorBort(k) {
    const s = k.sidor;
    if (!s) return;
    k.sidor = null;
    if (s.tips) s.tips[1].remove();
    if (R.reg && R.reg.lana) R.reg.lana(null);
    R.el.removeEventListener('wheel', s.hjul, true);
    R.el.classList.remove('sid-drag', 'sid-still');
    s.tid.remove();
    s.dat.remove();
  }
  const sidFri = () => {
    const k = R.kup;
    return k && k.sidor && k.sidor.inne && sidPa(k) && !k.closing ? k : null;
  };
  // Två fingrar åt sidan på styrplattan: ett steg per svep, och de tre följer med från början (hjul i rum-svep.js).
  function sidHjul() {
    let u0 = 0;
    const f = RumSvep.hjul({
      matt: (e) => {
        const k = sidFri();
        return k && !(k.sidor.drar && k.sidor.finger) ? { l: e.deltaX * (e.deltaMode ? 16 : 1), t: e.deltaY * (e.deltaMode ? 24 : 1.5) } : null;
      },
      borja: () => {
        const k = sidFri();
        if (k.lapp && !k.lapp.fri()) return false;
        u0 = sidBorja(k);
        return true;
      },
      finns: (n) => { const k = sidFri(); return Boolean(k) && sidFinns(k, k.sidor.vid + n); },
      dra: (s) => { const k = sidFri(); if (k) sidDra(k, u0, -s); },
      slapp: (n, fart) => {
        const k = sidFri();
        if (k && (!n || !lasa(k, k.sidor.vid + n, -fart))) sidGlid(k);
      },
    });
    R.el.addEventListener('wheel', f, { passive: false, capture: true });
    return f;
  }
  // Fingret: de tre följer det åt sidan och stannar på den man drog fram. Upp och ner rullar som vanligt.
  function sidSvep(el) {
    const D = { id: null, drar: false, tyst: 0 };
    const slut = (e, vidare) => {
      if (e.pointerId !== D.id) return;
      D.id = null;
      if (!D.drar) return;
      D.drar = false;
      D.tyst = e.timeStamp;
      const k = sidFri();
      if (!k) return;
      const s = k.sidor;
      s.finger = false;
      const dx = e.clientX - D.x;
      const [t0, x0] = D.spar[0];
      const fart = (e.clientX - x0) / Math.max(16, e.timeStamp - t0);
      // ett kast räcker långt; släpper man lugnt avgör det hur långt de har kommit
      let at = 0;
      if (vidare && Math.abs(fart) > 0.3) at = Math.abs(dx) > 18 && Math.sign(fart) === Math.sign(dx) ? -Math.sign(dx) : 0;
      else if (vidare && Math.abs(s.u - s.vid) * s.steg[0] > 70) at = Math.sign(s.u - s.vid);
      if (!at || !lasa(k, s.vid + at, fart)) sidGlid(k, fart);
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || !e.isPrimary || !sidFri() || e.target.closest('.rum-hdr, #rum-hand, input')) return;
      Object.assign(D, { id: e.pointerId, x: e.clientX, y: e.clientY, spar: [[e.timeStamp, e.clientX]], drar: false });
    }, true);
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== D.id) return;
      const k = sidFri();
      const dx = e.clientX - D.x;
      const dy = e.clientY - D.y;
      if (!D.drar) {
        if (Math.hypot(dx, dy) < 7) return;
        // (matchbladet är redan på väg upp eller ner)
        if (!k || Math.abs(dx) <= Math.abs(dy) || (k.lapp && !k.lapp.fri())) { D.id = null; return; }
        D.drar = true;
        D.u0 = sidBorja(k);
        k.sidor.finger = true;
        // (vägen innan det var ett drag räknas inte, så att de inte hoppar till)
        D.fran = D.x + Math.sign(dx) * Math.min(12, Math.abs(dx) - 1);
      }
      if (!k) return;
      D.spar.push([e.timeStamp, e.clientX]);
      while (D.spar.length > 2 && e.timeStamp - D.spar[0][0] > 70) D.spar.shift();
      sidDra(k, D.u0, e.clientX - D.fran);
    }, true);
    el.addEventListener('pointerup', (e) => slut(e, true), true);
    el.addEventListener('pointercancel', (e) => slut(e, false), true);
    // (ett svep som börjar på en ruta kryssar inte i den)
    el.addEventListener('click', (e) => {
      if (!D.tyst || e.timeStamp - D.tyst > 350) return;
      D.tyst = 0;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  // Kupongen i handen byts på plats mellan den renskrivna och den att fylla i (Ändra), och tillbaka när
  // den är sparad. Skyltarna kommer och går med den som går att fylla i.
  function bytKupong(k, ifyll) {
    const p = pult();
    if (!p || k.closing) return;
    R.ifyll = ifyll ? p.s.id : null;
    const v = view(p, 'gang');
    if (!v || v.ren === k.ren) return;
    ordUt(k);
    lagenUt(true);
    // (renskriven finns ingen match att läsa på om: tidningen och datorn läggs undan)
    if (v.ren) sidorUt(k, true);
    clearTimeout(k.idle);
    k.ren = v.ren;
    k.en = false;
    k.blada = false;
    k.tecken = { ...v.tecken };
    k.fram = couponHtml(k.rd, roundRows(k.rd), v, true);
    k.el.innerHTML = k.fram;
    k.el.classList.toggle('ren', k.ren);
    k.el.classList.remove('en', 'need', 'need-vem');
    k.pen = k.el.querySelector('.pencil');
    const msg = k.msg.textContent;
    k.rad.innerHTML = handRow(p, v);
    k.msg = k.rad.querySelector('.msg');
    k.msg.textContent = msg;
    k.go = k.rad.querySelector('[data-gang]');
    k.gw = k.rad.querySelector('.hoger');
    if (k.ren && k.skyltar) {
      clearTimeout(k.skyltar.t);
      k.skyltar.el.remove();
      k.skyltar = null;
    } else if (!k.ren && v.g.open && !k.skyltar) skyltar(k);
    flyttaHand(k);
    sidorFram(k);
    k.at = PEN_VILA;
    Object.assign(k.pen.style, penAt(PEN_VILA));
    k.el.focus({ preventScroll: true });
  }

  // Någon annan kryssade på gängets kupong (gängets kupong i realtid, samtal.js):
  // kryssen, bockarna och foten följer med, på kupongen i handen och den på pulten.
  // I handen syns den som kryssade i sin färg en stund runt rutan, matchen ni pratar om
  // följer den som tog fram en annan (markera), och pennan går dit.
  addEventListener('gangets-kupong', (e) => {
    if (!R.el || !R.on) return;
    const k = R.kup;
    if (k && k.slag === 'gang' && !k.closing) gangLive(k, e.detail);
    else if (!k) gangPult();
  });
  function gangLive(k, { av, vald }) {
    const g = Samtal.pult.gang();
    if (!g) return;
    // (den renskrivna visar den sparade kupongen: rutorna följer med när någon har sparat en ändring)
    if (k.ren) {
      const v = view(pult(), 'gang');
      for (const row of v ? k.el.querySelectorAll('.row') : []) {
        const sign = (v.ren ? v.tecken : g.sparad || g.val)[row.dataset.id] || '';
        [...row.querySelectorAll('.box')].forEach((b, j) => b.classList.toggle('x', sign.includes(SIGNS[j])));
      }
      return;
    }
    const andrade = setSigns(g.val, true);
    // (någon tog fram en annan match, eller kryssade i en)
    markera(k);
    let klubbat = false;
    for (const row of k.el.querySelectorAll('.row')) {
      const id = row.dataset.id;
      const sk = row.querySelector('.skal');
      if (sk) sk.innerHTML = skal(g, id, g.val);
      const pa = g.klar.includes(id);
      if (pa === row.classList.contains('klubbad')) continue;
      klubbat = true;
      row.classList.toggle('klubbad', pa);
      const nr = row.querySelector('.pp-nr');
      const b = nr.querySelector('.rum-bock');
      if (pa && !b) nr.insertAdjacentHTML('beforeend', bockSvg(id));
      else if (!pa && b) b.remove();
    }
    if (klubbat) bladLage(k);
    if (av != null && !calm()) {
      for (const b of andrade) {
        b.style.setProperty('--ink-andrad', INK[av % INK.length]);
        clearTimeout(b.andradT);
        b.classList.remove('rum-andrad');
        void b.offsetWidth;
        b.classList.add('rum-andrad');
        b.andradT = setTimeout(() => b.classList.remove('rum-andrad'), 1900);
      }
    }
    k.next = null;
    if (!k.busy) gangState();
    if (klubbat || vald) {
      clearTimeout(k.idle);
      k.idle = setTimeout(() => vanta(k), klubbat ? 1800 : 300);
    }
  }
  function gangPult() {
    const rd = round();
    const p = pult(rd);
    const e = document.getElementById('rum-kupong');
    if (!rd || !p || !p.gang || !e || !R.rows) return;
    const html = couponHtml(rd, R.rows, view(p, 'gang'));
    if (e.skrivet === html) return;
    e.skrivet = html;
    e.innerHTML = html;
  }

  // Spela hos Svenska Spel: länken öppnar Stryktipset med gängets tecken i en
  // ny flik, och kupongen skjuts över disken – den sjunker ner mot disken och
  // glider bort – och ligger sedan på pulten igen.
  function lamnaOver(k) {
    if (calm() || !k.anim) {
      closeCoupon(true);
      return;
    }
    k.busy = true;
    clearTimeout(k.idle);
    const h = held();
    if (k.pen) k.pen.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    k.show.reverse();
    k.fade.reverse();
    k.anim.cancel();
    k.el.animate([
      { transform: T(h.dx, h.dy, 0, 0, 0, h.z), boxShadow: glow(0, '0 34px 80px rgba(0, 0, 0, 0.6)'), opacity: 1, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
      { offset: 0.3, transform: T(h.dx, h.dy + 24, 0, 24, 0, h.z * 0.97), boxShadow: glow(0, '0 20px 40px rgba(0, 0, 0, 0.55)'), opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' },
      { transform: T(h.dx + 30, h.dy - 230, -520, 64, -4, h.z * 0.5), boxShadow: glow(0, '0 8px 14px rgba(0, 0, 0, 0.4)'), opacity: 0 },
    ], { duration: 820, fill: 'forwards' }).finished.then(() => closeCoupon(true), () => closeCoupon(true));
  }
  // Svenska Spels omgång har hämtats (spela.js): gängets kupong i handen får
  // Spela hos Svenska Spel om den går att spela.
  addEventListener('spela', () => {
    const k = R.kup;
    if (k && k.slag === 'gang' && !k.busy && !k.closing) gangState(k.msg.textContent);
  });

  // Gängets kupong i handen efter ett kryss: fälten i foten, guldordet (Spara
  // gängets kupong, Spara ändringen eller Sparad) och Börja om.
  function gangState(msg = '') {
    const k = R.kup;
    const g = Samtal.pult.gang();
    if (!g) return;
    k.tecken = g.val;
    const f = k.el.querySelector('.fot .pp-fields');
    if (f) f.outerHTML = Samtal.pult.fields(g.val, true);
    if (k.gw && (k.go || k.skyltar)) {
      k.gw.innerHTML = k.en ? klubbaHtml(k) : gangHtml(g);
      k.go = k.gw.querySelector('[data-gang]');
    }
    const r = k.rad.querySelector('[data-borjaom]');
    if (r) r.hidden = Boolean(k.en) || !g.reset;
    const hela = k.rad.querySelector('[data-hela]');
    if (hela) hela.hidden = !k.en;
    if (!k.el.querySelector('.row.tom button.box')) k.el.classList.remove('need');
    k.msg.textContent = msg;
  }

  // Rutorna ställs som tecknen i want (Ångra, Börja om, någon annan kryssade):
  // kryss som inte ska stå där suddas ut, och de som saknas dras igen, ett i
  // taget. → rutorna som ändrades.
  function setSigns(want, kula = false) {
    let n = 0;
    const andrade = [];
    for (const row of R.kup.el.querySelectorAll('.row')) {
      const w = want[row.dataset.id] || '';
      const boxes = row.querySelectorAll('button.box');
      for (const b of boxes) {
        const on = w.includes(b.dataset.s);
        if ((b.getAttribute('aria-pressed') === 'true') === on) continue;
        andrade.push(b);
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('x', on);
        if (!on) {
          eraseCross(b);
          continue;
        }
        b.insertAdjacentHTML('beforeend', crossSvg(`${row.dataset.id}${b.dataset.s}`, kula));
        if (!calm()) {
          [...b.lastElementChild.querySelectorAll('path')].forEach((path, i) => path.animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }],
            { duration: 120, delay: 240 + n * 90 + i * 130, easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'backwards' }));
        }
        n += 1;
      }
      if (boxes.length) row.classList.toggle('tom', !w);
    }
    return andrade;
  }

  // Börja om: tecknen som fler än hälften har med, som på papperet.
  function startOver() {
    const k = R.kup;
    if (k.busy) return;
    Samtal.pult.besluta(null);
    const g = Samtal.pult.gang();
    if (g) setSigns(g.val, true);
    k.next = null;
    gangState();
    // förslaget igen: inget är klubbat (Samtal.pult.besluta), och pennan
    // väntar vid den första
    for (const row of k.el.querySelectorAll('.row.klubbad')) {
      row.classList.remove('klubbad');
      const b = row.querySelector('.rum-bock');
      if (b) b.remove();
    }
    markera(k);
    clearTimeout(k.idle);
    k.idle = setTimeout(() => vanta(k), 1200);
  }

  // Din inlämnade kupong: Ångra och Lämna in ändringen tänds när något är
  // ändrat – ett tecken eller en motivering.
  function dirty() {
    const k = R.kup;
    if (!k.andra) return;
    const same = (a, b) => Object.keys({ ...a, ...b }).every((id) => String(a[id] || '').trim() === String(b[id] || '').trim());
    const changed = !same(k.orig, k.tecken) || !same(k.origNot, k.not);
    for (const b of k.rad.querySelectorAll('[data-angra], [data-lamna]')) b.disabled = !changed || k.busy;
  }

  // Ångra: dina inlämnade tecken och motiveringar igen, som på papperet.
  function undo() {
    const k = R.kup;
    if (k.busy) return;
    setSigns(k.orig);
    hasseAndrade(null);
    k.tecken = { ...k.orig };
    k.not = { ...k.origNot };
    for (const f of k.el.querySelectorAll('input[data-not]')) {
      f.value = k.not[f.dataset.not] || '';
      penShown(f.closest('.row'));
    }
    const f = k.el.querySelector('.fot .pp-fields');
    if (f) f.outerHTML = Samtal.pult.fields(k.tecken);
    k.msg.textContent = '';
    dirty();
  }

  // Spara utan att lämna in, som på papperet: de andra ser hur långt du har
  // kommit (tårtbiten vid ditt porträtt), och ordet blir Sparad tills du
  // ändrar något.
  async function save() {
    const k = R.kup;
    const p = pult();
    if (!p || k.busy) return;
    if (!p.vem) {
      k.el.classList.add('need-vem');
      k.msg.textContent = 'Vem är du?';
      return;
    }
    k.busy = true;
    k.rad.querySelector('[data-spara]').disabled = true;
    k.msg.textContent = 'Sparar …';
    const out = await Samtal.pult.spara();
    if (R.kup !== k) return;
    k.busy = false;
    k.msg.textContent = out.ok ? '' : out.error || 'Ingen kontakt med servern.';
    refreshSpara();
  }
  function refreshSpara() {
    const b = R.kup && R.kup.rad.querySelector('[data-spara]');
    const p = pult();
    if (b && p) b.outerHTML = sparaHtml(p);
  }

  // Gängets kupong sparas, som guldordet i uppgörelsen på papperet
  // (Samtal.pult.sparaGang). Saknar matcher tecken, följer kupongen inte
  // regeln eller är matcher låsta säger raden det, och guldordet blir Spara
  // ändå; har någon annan hunnit före blir det Spara
  // över den (gängets kupong) eller Spara ändå (en kupong till samma dag).
  // Utan tjänsten öppnas Ny kupong (eller Ändra) med tecknen ifyllda.
  async function saveGang() {
    const k = R.kup;
    if (!k || k.busy) return;
    k.busy = true;
    k.go.disabled = true;
    k.msg.textContent = 'Sparar …';
    const out = await Samtal.pult.sparaGang(k.next || {});
    if (R.kup !== k) return;
    k.busy = false;
    k.next = null;
    if (out.ok) {
      gangState('Sparad · syns för alla om några minuter.');
      // kupongen är sparad: det som inte hann klubbas är klubbat, och pennan lägger sig
      // (Samtal.pult.sparaGang har klubbat dem hos alla)
      const open = [...k.el.querySelectorAll('.row:not(.klubbad)')];
      if (open.length) {
        open.forEach((row) => bocka(k, row));
        vanta(k);
      }
      // (matcherna är igång: kupongen renskrivs)
      setTimeout(() => { if (R.kup === k && !k.closing && !k.busy) bytKupong(k, false); }, calm() ? 0 : 900);
      return;
    }
    const n = out.ask || 0;
    const ask = Boolean(out.text);
    if (n) k.el.classList.add('need');
    k.next = ask || out.over ? { again: true } : out.igen ? { again: true, anyway: true } : out.offline ? { again: true } : null;
    gangState(ask ? out.text : out.error || 'Det gick inte att spara.');
    if (k.next && k.go) {
      k.go.textContent = ask || out.igen ? 'Spara ändå' : out.over ? 'Spara över den' : 'Försök igen';
      k.go.disabled = false;
    }
  }

  // Ta bort omgången: samma fråga som på papperet (Samtal.pult.bort). Sedan
  // faller kupongen ur handen, och på pulten ligger nästa omgångs matcher.
  function removeRound() {
    const k = R.kup;
    Samtal.pult.bort(() => {
      if (R.kup !== k) return;
      if (typeof TP !== 'undefined') TP.round = null;
      const gone = () => {
        closeCoupon(true);
        if (typeof tpLoad === 'function') tpLoad(true).then(() => { if (R.on) fill(); });
      };
      if (calm() || !k.fade) {
        gone();
        return;
      }
      k.busy = true;
      R.el.classList.remove('i-handen');
      urFokus(false);
      k.fade.reverse();
      k.show.reverse();
      if (k.pen) k.pen.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      k.el.animate([{ transform: 'none' }, { transform: 'translate(-60px, 760px) rotate(-26deg)' }],
        { duration: 700, easing: 'cubic-bezier(0.55, 0, 0.9, 0.55)', composite: 'add', fill: 'forwards' }).finished.then(gone, gone);
    });
  }

  // ---------- pennan skriver ----------
  //
  // Motiveringen och kommentaren i efterhand skrivs för hand efter tiden, som
  // på papperet: pennan går dit och följer texten medan du skriver.
  // Motiveringen hamnar i utkastet (eller i ändringen av din inlämnade
  // kupong), kommentaren i efterhand sparas när du lämnar fältet eller
  // trycker Enter – Esc ångrar, och går den inte att spara blir den röd.

  // Pennan för motiveringen syns när matchen är tippad eller har en text –
  // platsen står kvar ändå, så att ingenting flyttar sig.
  function penShown(row) {
    const w = row && row.querySelector('.pen-mot');
    if (!w) return;
    const f = w.querySelector('input');
    w.classList.toggle('gom', row.classList.contains('tom') && !f.value.trim() && document.activeElement !== f);
  }

  // ---------- långt tryck i telefonen ----------
  //
  // Med musen syns motiveringen och kommentaren i efterhand när man pekar på
  // pricken i rutan (seats). I telefonen finns ingen pekare och prickarna
  // är för små för ett finger, så där visar ett långt tryck på rutan samma
  // rader för alla i den, på en lapp ovanför rutan: porträttet, namnet,
  // motiveringen med blyerts och kommentaren i bläck. Rutan kryssas inte av
  // det långa trycket, och nästa tryck tar bort lappen.
  const HALL = 450;
  function wireHold(k, v) {
    const el = k.el;
    let h = null;
    const sluta = () => { if (h) clearTimeout(h.t); h = null; };
    el.addEventListener('pointerdown', (e) => {
      k.holl = false;
      sluta();
      // (ett tryck till på raden lappen hör till tar bara bort den, sagtPa)
      k.ordNyss = null;
      if (!e.target.closest('.rum-ord')) {
        k.ordNyss = k.ord ? k.ord.dataset.id || null : null;
        ordUt(k);
      }
      if (e.pointerType === 'mouse' || !e.isPrimary) return;
      const box = e.target.closest('.box');
      if (!box || !box.querySelector('.sits b[class]')) return;
      h = { id: e.pointerId, x: e.clientX, y: e.clientY };
      h.t = setTimeout(() => {
        h = null;
        if (ordPa(k, v, box)) k.holl = true;
      }, HALL);
    });
    el.addEventListener('pointermove', (e) => {
      if (h && e.pointerId === h.id && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 10) sluta();
    });
    el.addEventListener('pointerup', sluta);
    el.addEventListener('pointercancel', sluta);
    el.addEventListener('contextmenu', (e) => { if (e.target.closest('.box, .rum-ord')) e.preventDefault(); });
  }

  // Lappen ovanför rutan, med högerkanten mot rutans (under den när den inte
  // får plats ovanför). → om det fanns något att visa.
  function ordPa(k, v, box) {
    if (R.kup !== k || k.closing) return false;
    const row = box.closest('.row');
    const id = row.dataset.id;
    const j = [...row.querySelectorAll('.box')].indexOf(box);
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    const who = (v.who && v.who[id] && v.who[id][j]) || [];
    const rader = gang.map((g, i) => [g, i]).filter(([g]) => who.includes(g.id)).map(([g, i]) => {
      const { mot, eft } = said(v, id, g.id);
      const src = photoOf(g.id);
      return `<p class="sm-k${i}">${src ? `<img src="${esc(src)}" alt="" draggable="false">` : ''}<b>${esc(g.id)}</b>` +
        `${mot ? `<span class="ord-mot">${esc(mot)}</span>` : ''}${eft ? `<span class="ord-eft">Efteråt: ${esc(eft)}</span>` : ''}</p>`;
    });
    if (!rader.length) return false;
    ordUt(k);
    const el = document.createElement('div');
    el.className = 'rum-ord';
    el.innerHTML = rader.join('');
    k.el.appendChild(el);
    k.ord = el;
    const o = spot(box);
    el.style.right = `${r1(k.el.offsetWidth - o.x - box.offsetWidth)}px`;
    el.style.maxWidth = `${r1(o.x + box.offsetWidth - 12)}px`;
    const top = o.y - el.offsetHeight - 8;
    el.style.top = `${r1(top > 8 ? top : o.y + box.offsetHeight + 8)}px`;
    if (!calm()) el.animate([{ opacity: 0, transform: 'translateY(6px) scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
    return true;
  }
  function ordUt(k) {
    const el = k.ord;
    if (!el) return;
    k.ord = null;
    // (det du skrev på lappen sparas när fältet lämnas)
    const f = el.querySelector('input:focus');
    if (f) f.blur();
    el.remove();
  }

  // Den renskrivna kupongen: vad var och en har skrivit om matchen, på en lapp under raden (över den
  // längst ner) – motiveringen och kommentaren i efterhand bredvid porträttet, i hens bläck – och ditt
  // eget fält, när matchen har startat. Ett tryck till, eller bredvid, tar bort den. Har ingen skrivit
  // och du inte kan skriva händer inget.
  function sagtPa(k, row) {
    const id = row.dataset.id;
    const samma = k.ordNyss === id || Boolean(k.ord && k.ord.dataset.id === id);
    k.ordNyss = null;
    ordUt(k);
    const p = pult();
    const v = p && view(p, 'gang');
    const m = k.matcher.find((x) => String(x.id) === id);
    if (samma || !v || !m) return;
    const gang = (KP.data && KP.data.samtal && KP.data.samtal.gang) || [];
    // (din egen rad sist: det du öppnade lappen för är vad de andra har skrivit)
    const html = gang.map((g, i) => [g, i]).sort(([a], [b]) => (a.id === v.vem) - (b.id === v.vem)).map(([g, i]) => {
      const { mot, eft } = said(v, id, g.id);
      const min = Boolean(v.skriv && g.id === v.vem);
      const skrivet = (k.osparat && k.osparat[id]) || k.efter[id] || eft;
      const falt = min && (Date.parse(m.kickoff) <= Date.now() || skrivet) ? field('eft', id, skrivet, `${m.home} – ${m.away}`, ` sm-k${i}`) : '';
      const ord = [mot, min ? '' : eft].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('');
      return ord || falt ? `<div class="sm-k${i}">${g.bild ? `<img src="${esc(g.bild)}" alt="${esc(g.namn || g.id)}" draggable="false">` : ''}<p>${ord}${falt}</p></div>` : '';
    }).join('');
    if (!html) return;
    const el = document.createElement('div');
    el.className = 'rum-ord sagt';
    el.dataset.id = id;
    el.innerHTML = html;
    k.el.appendChild(el);
    k.ord = el;
    const o = spot(row);
    const x = spot(row.querySelector('.m')).x;
    el.style.left = `${r1(x - 8)}px`;
    el.style.width = `${r1(o.x + row.offsetWidth - x + 8)}px`;
    const under = o.y + row.offsetHeight - 3;
    el.style.top = `${r1(under + el.offsetHeight < k.el.offsetHeight - 10 ? under : o.y - el.offsetHeight + 3)}px`;
    if (!calm()) el.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
  }

  function wireNotes(k) {
    const el = k.el;
    const field = (e) => (e.target.closest ? e.target.closest('input.pen-in') : null);
    el.addEventListener('focusin', (e) => {
      const f = field(e);
      if (f && !duNu()) {
        f.blur();
        vemForst(k);
      } else if (f) penTo(f, false);
    });
    el.addEventListener('input', (e) => {
      const f = field(e);
      if (!f) return;
      const text = f.value.slice(0, NOTE_MAX);
      if (f.dataset.not != null) {
        if (k.slag === 'fyll') {
          Samtal.pult.motivera(f.dataset.not, text);
          refreshSpara();
        } else {
          if (text.trim()) k.not[f.dataset.not] = text;
          else delete k.not[f.dataset.not];
          dirty();
        }
      } else f.closest('.pen').classList.remove('fel');
      penTo(f, true);
    });
    el.addEventListener('keyup', (e) => {
      const f = field(e);
      if (f && /^(Arrow|Home|End)/.test(e.key)) penTo(f, true);
    });
    el.addEventListener('keydown', (e) => {
      const f = field(e);
      if (!f || (e.key !== 'Enter' && e.key !== 'Escape')) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape' && f.dataset.efter != null) f.value = k.efter[f.dataset.efter] || '';
      f.blur();
    });
    el.addEventListener('focusout', (e) => {
      const f = field(e);
      if (!f) return;
      f.scrollLeft = 0;
      if (f.dataset.efter != null) saveEfter(f);
      else penShown(f.closest('.row'));
      clearTimeout(k.idle);
      k.idle = setTimeout(() => {
        const a = document.activeElement;
        if (R.kup === k && !k.closing && !calm() && !(a && el.contains(a) && a.matches('input.pen-in'))) {
          penGo([{ ...PEN_VILA, l: 0.4, t: 480, e: 'cubic-bezier(0.4, 0, 0.3, 1)' }, { ...PEN_VILA, t: 160, e: 'ease-in' }]);
        }
      }, 1200);
    });
  }

  // Ett klick på matchen – tiden eller det som står efter den, inte lagen
  // (matchbladet, lagen) eller rutorna – och man skriver på raden, med markören sist: kommentaren i
  // efterhand när matchen har startat, annars motiveringen när matchen är
  // tippad. Medan man skriver får texten raden (rum.css).
  function writeOn(t) {
    const row = !t.closest('input, label, button, .box') && t.closest('.row');
    const f = row && row.querySelector('.pen:not(.gom) input.pen-in');
    if (!f) return;
    const n = f.value.length;
    f.setSelectionRange(n, n);
    f.focus({ preventScroll: true });
  }

  // Pennan går till där texten slutar i fältet (vid markören) och hoppar
  // lite för varje tecken som skrivs, som när man skriver för hand.
  const MATT = document.createElement('canvas').getContext('2d');
  function penTo(f, writing) {
    const k = R.kup;
    if (!k || k.closing || calm()) return;
    clearTimeout(k.idle);
    const o = spot(f);
    const cs = getComputedStyle(f);
    MATT.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const pos = f.selectionEnd == null ? f.value.length : f.selectionEnd;
    const w = MATT.measureText(f.value.slice(0, pos)).width - f.scrollLeft;
    const x = o.x + parseFloat(cs.paddingLeft) + Math.max(0, Math.min(f.clientWidth, w));
    const y = o.y + f.offsetHeight * 0.8;
    if (writing) {
      penGo([{ x: (k.at.x + x) / 2, y: y - 3, a: PEN_SKRIV, l: 0.1, t: 45, e: 'ease-out' }, { x, y, a: PEN_SKRIV, l: 0, t: 55, e: 'ease-in' }]);
      return;
    }
    const travel = Math.round(Math.min(340, Math.max(150, Math.hypot(x - k.at.x, y - k.at.y) * 0.9)));
    penGo([{ x, y, a: PEN_SKRIV, l: 0.6, t: travel, e: 'cubic-bezier(0.4, 0, 0.2, 1)' }, { x, y, a: PEN_SKRIV, l: 0, t: 70, e: 'ease-in' }]);
  }

  // Kommentaren i efterhand sparas (Samtal.pult.efter); skrev du vidare
  // medan den sparades sparas den igen.
  async function saveEfter(f) {
    const k = R.kup;
    const id = f.dataset.efter;
    const w = f.closest('.pen');
    const text = f.value.replace(/\s+/g, ' ').trim();
    if (text === (k.efter[id] || '') || w.classList.contains('skickar')) {
      if (text === (k.efter[id] || '')) w.classList.remove('fel');
      return;
    }
    w.classList.add('skickar');
    const out = await Samtal.pult.efter(id, text);
    w.classList.remove('skickar');
    if (out.ok) {
      k.efter[id] = text;
      if (k.osparat) delete k.osparat[id];
      if (k.ren) levande();
      w.classList.remove('fel');
      w.removeAttribute('title');
    } else {
      w.classList.add('fel');
      w.title = out.error || 'Det gick inte att spara.';
      // (på den renskrivna kupongen kan lappen vara borta: texten står kvar till nästa gång den visas)
      if (k.ren) {
        k.osparat = { ...k.osparat, [id]: text };
        k.msg.textContent = w.title;
      }
    }
    if (out.ok && R.kup === k && document.activeElement !== f && f.value.replace(/\s+/g, ' ').trim() !== text) saveEfter(f);
  }

  // Vem är du: ett klick på ditt namn visar de andra (.val), och ett klick på
  // ett av dem skriver det i stället för ditt. Stämpeln säger vem omgången
  // väntar på med dig först, som på papperet.
  function choose(b) {
    const k = R.kup;
    const rad = b.closest('.sm-namnen');
    if (b.getAttribute('aria-pressed') === 'true') {
      rad.classList.toggle('val');
      return;
    }
    if (!Samtal.pult.vem(b.dataset.vem)) return;
    // (den du valde har redan lämnat in, här: kupongen att fylla i läggs ner, och hens ligger i högen)
    if (pult() && pult().inne) {
      k.msg.textContent = '';
      closeCoupon();
      return;
    }
    for (const o of k.el.querySelectorAll('button[data-vem][aria-pressed="true"]')) {
      o.setAttribute('aria-pressed', 'false');
      o.classList.remove('du');
    }
    rad.classList.remove('val');
    b.setAttribute('aria-pressed', 'true');
    b.classList.add('du');
    if (!calm()) {
      const tid = skrivNamn(b, k);
      clearTimeout(k.idle);
      k.idle = setTimeout(() => {
        if (R.kup === k && !k.closing) penGo([{ ...PEN_VILA, l: 0.4, t: 480, e: 'cubic-bezier(0.4, 0, 0.3, 1)' }, { ...PEN_VILA, t: 160, e: 'ease-in' }]);
      }, tid + 900);
    }
    const top = Samtal.pult.top();
    const st = k.el.querySelector('.topp .pp-stamp');
    if (st && top.stamp) st.outerHTML = top.stamp;
    const q = k.el.querySelector('.hd .sm-q');
    if (q) q.outerHTML = '<span>Match</span>';
    k.el.classList.remove('need-vem');
    k.msg.textContent = '';
    refreshSpara();
  }

  // Lämna in: som på papperet under Kupong. Stämpeln slår i, och kupongen
  // vänds och läggs i högen.
  async function handIn() {
    const k = R.kup;
    if (!k || k.busy || k.closing || k.opening) return;
    const p = pult();
    if (!p || !(k.andra ? p.andra : p.fyll)) {
      k.msg.textContent = 'Kupongen går inte att lämna in längre.';
      return;
    }
    if (k.andra) {
      // en ändring får lämna matcher tomma, som på papperet
      if (k.go.disabled) return;
    } else if (!p.vem) {
      k.el.classList.add('need-vem');
      k.msg.textContent = 'Vem är du?';
      return;
    }
    const left = k.andra ? 0 : p.s.matcher.filter((x) => !p.tecken[x.id]).length;
    if (left) {
      k.el.classList.add('need');
      k.msg.textContent = `${left === 1 ? 'En match saknar' : `${left} matcher saknar`} tecken.`;
      return;
    }
    k.busy = true;
    k.go.disabled = true;
    k.msg.textContent = 'Lämnar in …';
    for (const b of k.rad.querySelectorAll('[data-spara], [data-angra]')) b.disabled = true;
    const out = await Samtal.pult.lamnaIn(k.andra ? k.tecken : null, k.andra ? k.not : null);
    if (R.kup !== k) return;
    k.busy = false;
    k.go.disabled = false;
    if (!out.ok) {
      k.msg.textContent = out.error || 'Ingen kontakt med servern.';
      if (k.andra) dirty();
      else refreshSpara();
      return;
    }
    k.msg.textContent = '';
    k.go.disabled = true;
    // (det Hasse hade ändrat var med i den)
    if (k.andra) hasseAndrade(null);
    let st = k.el.querySelector('.stampel');
    if (!st) {
      k.pen.insertAdjacentHTML('beforebegin', '<span class="stampel">Inlämnad</span>');
      st = k.pen.previousElementSibling;
    }
    if (!calm()) {
      st.animate([
        { transform: 'rotate(-8deg) scale(1.9)', opacity: 0 },
        { transform: 'rotate(-8deg) scale(0.95)', opacity: 0.9, offset: 0.75 },
        { transform: 'rotate(-8deg) scale(1)', opacity: 0.82 },
      ], { duration: 260, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' });
    }
    // baksidan med ditt namn, som kupongen visar i högen
    if (!k.vem) {
      k.vem = p.vem;
      k.bak = backHtml(p.vem, p.s.gang.findIndex((g) => g.id === p.vem), p.s.id);
    }
    // omgången läses om, så att gänget vid barbordet ser att du är inne
    if (typeof tpLoad === 'function') tpLoad(true).then(() => { if (R.on) fill(); });
    setTimeout(() => { if (R.kup === k) closeCoupon(); }, calm() ? 700 : 1100);
  }

  // Med fingret (eller musen nedtryckt) ser man sig omkring: scenen följer
  // med där den är större än fönstret, och släpper man den i farten glider
  // den vidare en bit. Nära tv:n, videon och med ett kort ur datorn
  // i handen bläddrar ett svep i sidled i
  // stället, som pilarna. Klicket efter
  // ett drag öppnar ingenting.
  function swipe(el) {
    const P = { id: null };
    const frac = (d, o) => (o > 1 ? d / o : 0);
    el.addEventListener('pointerdown', (e) => {
      R.pek = e.pointerType;
      // (matchbladet på kupongen sköter sig självt: ett svep på det är inget drag, och trycket efter det gäller)
      if (!e.isPrimary || e.button !== 0 || e.target.closest('#rum-vhs, input, .rum-hdr, .rum-ft, .rum-blad')) return;
      cancelAnimationFrame(P.raf);
      Object.assign(P, { id: e.pointerId, x: e.clientX, y: e.clientY, px: R.px, py: R.py, drar: false, spar: [[e.timeStamp, e.clientX, e.clientY]] });
    });
    el.addEventListener('pointermove', (e) => {
      R.pek = e.pointerType;
      if (e.pointerType === 'mouse') {
        // (också nära: dit vrids världen när kameran går tillbaka, vridHem)
        R.mus = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
        if (!nara()) [R.tx, R.ty] = R.mus;
      }
      if (e.pointerId !== P.id) return;
      // (släpptes musen utanför fönstret kom inget pointerup hit)
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
        P.id = null;
        return;
      }
      const dx = e.clientX - P.x;
      const dy = e.clientY - P.y;
      if (!P.drar && Math.hypot(dx, dy) < 8) return;
      P.drar = true;
      if (nara()) return;
      P.spar.push([e.timeStamp, e.clientX, e.clientY]);
      if (P.spar.length > 5) P.spar.shift();
      pan(P.px - frac(dx, R.k * W - innerWidth), P.py - frac(dy, R.k * H - innerHeight), true);
    });
    el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== P.id) return;
      P.id = null;
      if (!P.drar) return;
      P.tyst = e.timeStamp;
      const dx = e.clientX - P.x;
      const dy = e.clientY - P.y;
      if (nara()) {
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        const k = dx < 0 ? 'ArrowRight' : 'ArrowLeft';
        if (R.sak === 'kork') korkVand(dx < 0 ? 1 : -1);
        else if (R.zoom && R.tv) R.tv.key(k);
        else if (R.vnara && R.video) R.video.key(k);
        else if (R.reg && R.reg.on() && el.querySelector('.rum-regn.lyft')) R.reg.key(k);
        return;
      }
      // Hasse Backe sitter till vänster om det man ser: börjar draget där rummets vänstra kant redan
      // syns och går vidare åt det hållet vänder man sig till honom (hos honom drar man tillbaka åt
      // andra hållet, rum-hasse.js)
      if (e.pointerType !== 'mouse' && (R.k * W - innerWidth <= 1 || P.px <= 0.002) && dx >= 64 && dx > 1.5 * Math.abs(dy) && !R.sak && !R.protokoll && !R.kup) {
        tillHasse();
        return;
      }
      // farten de sista bildpunkterna, i bildpunkter per millisekund
      const [t0, x0, y0] = P.spar[0];
      const dt = Math.max(16, e.timeStamp - t0);
      let vx = (e.clientX - x0) / dt;
      let vy = (e.clientY - y0) / dt;
      if (calm() || Math.hypot(vx, vy) < 0.2) return;
      let last = performance.now();
      const step = (t) => {
        const ms = t - last;
        last = t;
        pan(R.px - frac(vx * ms, R.k * W - innerWidth), R.py - frac(vy * ms, R.k * H - innerHeight), true);
        vx *= 0.995 ** ms;
        vy *= 0.995 ** ms;
        if (R.on && !nara() && Math.hypot(vx, vy) > 0.02) P.raf = requestAnimationFrame(step);
      };
      P.raf = requestAnimationFrame(step);
    });
    el.addEventListener('pointercancel', (e) => { if (e.pointerId === P.id) P.id = null; });
    // nära korktavlan bläddrar hjulet: nedåt till de äldre, en sida per tag
    const hjul = { t: 0, sum: 0, klar: false };
    el.addEventListener('wheel', (e) => {
      if (R.sak !== 'kork' || R.protokoll || e.ctrlKey) return;
      if (e.timeStamp - hjul.t > 160) Object.assign(hjul, { sum: 0, klar: false });
      hjul.t = e.timeStamp;
      hjul.sum += e.deltaY;
      if (hjul.klar || Math.abs(hjul.sum) < 30) return;
      hjul.klar = true;
      korkVand(hjul.sum > 0 ? -1 : 1);
    }, { passive: true });
    el.addEventListener('click', (e) => {
      if (!P.tyst || e.timeStamp - P.tyst > 600) return;
      P.tyst = 0;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  // Scenen förskjuten i fönstret: px och py (0–1) säger var i det som inte
  // ryms man står, i sidled och på höjden. drag: fingret drar (eller scenen
  // glider vidare efter det) – då glider scenen dit på 50 ms i Chrome (.drar
  // i rum.css), som kameran efter musen (folj): att flytta den direkt fick
  // Chrome att räkna om alla rummets lager vid varje rörelse.
  function pan(px, py, drag) {
    const ow = R.k * W - innerWidth;
    const oh = R.k * H - innerHeight;
    R.px = ow > 1 ? Math.min(1, Math.max(0, px)) : 0.5;
    R.py = oh > 1 ? Math.min(1, Math.max(0, py)) : 0.5;
    // (har man dragit på höjden står man kvar där, också när fönstret ändras: fit)
    if (drag && oh > 1) R.drog = true;
    R.ox = -ow * R.px;
    // (scenen är lägre än fönstret i telefonen på höjden: mest tak över och lite pult under, så att
    // rummet får bilden och bordet ungefär en tredjedel, men aldrig så lågt att pingklockan hamnar utanför)
    R.oy = oh < -1 ? Math.max(0, Math.min(-oh * TAK_SMAL, innerHeight - 16 - FOT_SMAL * R.k)) : -oh * R.py;
    const s = R.el.querySelector('.rum-stage');
    const glid = drag && R.el.classList.contains('chromium') && !calm();
    if (glid) {
      s.classList.add('drar');
      clearTimeout(R.drar);
      R.drar = setTimeout(() => s.classList.remove('drar'), 150);
    } else if (s.classList.contains('drar')) {
      clearTimeout(R.drar);
      s.classList.remove('drar');
    }
    s.style.transform = `translate(${R.ox.toFixed(1)}px, ${R.oy.toFixed(1)}px) scale(${R.k.toFixed(4)})`;
  }

  // Ett tryck på någon i gänget långt ut i bilden (telefonen, där rummet inte
  // ryms): rummet glider så att hen hamnar mitt i bild och tecknet syns.
  function visa(x) {
    const ow = R.k * W - innerWidth;
    if (ow <= 1 || (x > innerWidth * 0.3 && x < innerWidth * 0.7)) return;
    const s = R.el.querySelector('.rum-stage');
    if (!calm()) {
      s.classList.add('glider');
      clearTimeout(R.gliderT);
      R.gliderT = setTimeout(() => s.classList.remove('glider'), 560);
    }
    pan(R.px + (x - innerWidth / 2) / ow, R.py);
  }

  // Ett klick på någon i gänget: ett tecken (rum-3d.js). I ett rum som står
  // still (minskad rörelse) syns det som en bild en stund.
  function teckna(k) {
    if (!R.fig || !R.fig.tecken) return;
    if (!calm()) {
      R.fig.tecken(k, now());
      return;
    }
    R.fig.tecken(k, now() - 1.1);
    frame();
    clearTimeout(R.tecknaT);
    R.tecknaT = setTimeout(() => { if (R.on) frame(); }, 2300);
  }

  // Saken under t: länken (sel), eller den saken som t är en del av (.rum-del, bredvid länken i
  // samma låda: tv:ns sidor, kåpa och hylla i rum-tv.js). Också i rum-folk.js.
  function sakVid(t, sel) {
    const a = t.closest(sel);
    if (a) return a;
    const d = t.closest('.rum-del');
    return d && d.parentElement.querySelector(`:scope > :is(${sel})`);
  }

  function wire() {
    const el = R.el;
    swipe(el);
    sidSvep(el);
    el.addEventListener('mouseover', (e) => {
      const a = !R.kup && sakVid(e.target, '.rum-sak, .rum-tag');
      hot(a ? a.dataset.nav : null);
      if (a && a.id === 'rum-helgarderat') forberedTidning();
    });
    // tidningen hämtar notiserna och analyserna redan när fingret sätts på den
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#rum-helgarderat')) forberedTidning();
    }, { passive: true });
    el.addEventListener('click', (e) => {
      // Namnet leder till rummet, där man redan är. Som länk blev det en rad i historiken som nästa
      // bakåt stannade på (rum-bak.js).
      if (e.target.closest('.rum-brand')) {
        e.preventDefault();
        zoomTv(false);
        zoomVideo(false);
        return;
      }
      // kupongen i handen: ett klick utanför den lägger tillbaka den
      if (R.kup) {
        // klickets väg, inte var målet sitter nu: ett matchblad som klicket
        // tog bort (lagenUt, nästa blad) sitter inte längre i kupongen
        if (e.composedPath().some((n) => n instanceof Element && n.matches('#rum-handen, #rum-hand, #rum-skyltar, .rum-sida, .rum-hdr'))) return;
        e.preventDefault();
        // medan man läser går klicket till kupongen först, och med matchbladet ovanpå tar det sedan bort bladet
        if (lasa(R.kup, 0)) return;
        if (R.kup.lapp) lagenUt();
        else closeCoupon();
        return;
      }
      // kortregistret sköter sina kort själv (rum-register.js)
      if (R.reg && R.reg.on()) return;
      // nära tv:n sköter den sina knappar och länkar själv (rum-tv.js), utom matchens rad på
      // matchsidan: den lägger fram matchbladet (bladFram)
      const tvMatch = R.zoom && e.target.closest('#rum-tv3 a[href^="#match/"]');
      if (tvMatch && window.RumMatchblad) {
        e.preventDefault();
        bladFram(tvMatch.getAttribute('href').slice(7), 'tv:n');
        return;
      }
      if (R.zoom && e.target.closest('#rum-tv3')) return;
      // nära videon sköter den kassetterna och knapparna själv (rum-video.js);
      // ett klick utanför hörnet går tillbaka
      if (R.vnara) {
        if (!e.target.closest('#rum-vhs, .rum-hdr, .rum-ft')) {
          e.preventDefault();
          zoomVideo(false);
        }
        return;
      }
      // nära en sak: ett klick går tillbaka (utom på namnet och foten) – nära korktavlan tar ett klick
      // på en kupong fram omgångens protokoll (korkProtokoll)
      if (R.sak) {
        if (e.target.closest('.rum-hdr, .rum-ft, [data-radio]')) return;
        e.preventDefault();
        // (pilarna under korktavlan bläddrar i buntarna, och ett klick på en kant som sticker fram går bakåt)
        const pil = R.sak === 'kork' && e.target.closest('[data-kork], .rum-kork .und');
        if (pil) {
          korkVand(Number(pil.dataset.kork) || -1);
          return;
        }
        const lapp = R.sak === 'kork' && e.target.closest('.rum-kork .kup[data-omg]');
        if (!(lapp && korkProtokoll(lapp))) sak(null);
        return;
      }
      // pingklockan: gängets kupong i handen, annars går kameran fram till den
      if (e.target.closest('.rum-tag')) {
        e.preventDefault();
        if (!openCoupon()) sak('kupong');
        return;
      }
      const a = sakVid(e.target, '.rum-sak');
      if (a && el.contains(a)) go(a, e);
      else if (R.zoom && !e.target.closest('.rum-hdr, .rum-ft')) zoomTv(false);
      // där inget går att klicka: du är ingen igen
      else if (tomt(e)) glomDu();
    });
    document.addEventListener('keydown', (e) => {
      if (!R.on || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
      // föremålen är knappar utan adress (KNAPP): Enter och mellanslag klickar
      if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.matches('[role="button"]:not(button)') && R.el.contains(e.target)) {
        e.preventDefault();
        e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return;
      }
      const k = e.key.toLowerCase();
      const fore = R.sak;
      // ute på trottoaren (fasad): Esc går in igen (eller från löpsedelsstället tillbaka ut), och inget annat i
      // rummet går att nå därifrån
      if (R.gym) {
        // (från en affisch: tillbaka in i gymmet)
        if (k === 'escape' && !(R.gym.g && R.gym.g.bak())) gymmet(false);
        // (pilarna vrider blicken åt sidorna)
        else if ((k === 'arrowleft' || k === 'arrowright') && R.gym.g && R.gym.g.titta) {
          e.preventDefault();
          R.gym.g.titta(k === 'arrowleft' ? -1 : 1);
        }
        return;
      }
      if (R.fasad) {
        if (k === 'escape') {
          if (vidSedeln(R.fasad)) fasadSedel(false);
          else fasad(false);
        }
        return;
      }
      if (R.tidning) {
        if (k === 'escape') tidningen(false);
        return;
      }
      if (R.protokoll) {
        // matchbladet efter matchen över protokollet: Esc lägger bort det, och pilarna byter sida
        const blad = R.protokoll.blad;
        if (blad) {
          const steg = { arrowleft: -1, arrowright: 1, arrowup: -1, arrowdown: 1 }[k];
          if (k === 'escape') blad.ut();
          else if (steg) {
            e.preventDefault();
            blad.flik(steg);
          }
          return;
        }
        // Esc tystar Hasse, går från en miss till översikten och lägger sedan tillbaka bladet, H ropar till honom, och
        // ←/→ bläddrar till missen eller, från korktavlan, omgången före och efter
        if (k === 'escape') {
          if (R.protokoll.hk) protHasse(false);
          else if (R.protokoll.miss != null) visaMiss(null);
          else protokollet(false);
        } else if (k === 'h' && !e.repeat) protHasse(!R.protokoll.hk);
        else if ((k === 'arrowleft' || k === 'arrowright') && (R.protokoll.kork || R.protokoll.miss != null)) {
          e.preventDefault();
          stega(k === 'arrowleft' ? -1 : 1);
        }
        return;
      }
      // matchbladet för sig (bladFram): Esc lägger bort det, och pilarna byter sida
      const pil = { arrowleft: -1, arrowright: 1, arrowup: -1, arrowdown: 1 }[k];
      if (R.blad) {
        if (k === 'escape') R.blad.ut();
        else if (pil) {
          e.preventDefault();
          R.blad.flik(pil);
        }
        return;
      }
      // nära en sak: Esc går tillbaka, och K, T, A, R, V, H och N går dit direkt
      if (R.sak && !R.kup) {
        if (k === 'escape') {
          sak(null);
          return;
        }
        if (R.sak === 'kork' && (k === 'arrowleft' || k === 'arrowright')) {
          e.preventDefault();
          korkVand(k === 'arrowleft' ? -1 : 1);
          return;
        }
        if (/^[ktarvhn]$/.test(k)) sak(null, null);
      }
      if (R.kup && R.kup.lapp && !(R.kup.sidor && R.kup.sidor.vid)) {
        // matchbladet: Esc tar bort det, och pilarna byter sida (medan man läser bredvid det gäller nästa)
        if (k === 'escape') lagenUt();
        else if (k === 'k') closeCoupon();
        else if (pil) {
          e.preventDefault();
          R.kup.lapp.flik(pil);
        }
      } else if (R.kup) {
        // på bladet drar ←/→ fram tidningen, kupongen och datorn, och ↑/↓ rullar den man läser (sidor)
        const s = R.kup.sidor;
        if (k === 'escape' && lasa(R.kup, 0)) return;
        if (k === 'k' || k === 'escape') closeCoupon();
        else if (s && (k === 'arrowleft' || k === 'arrowright')) {
          e.preventDefault();
          lasa(R.kup, s.vid + pil);
        } else if (s && s.vid && pil) {
          e.preventDefault();
          (s.vid < 0 ? s.tid.firstElementChild : s.dat.querySelector('.reg-rull')).scrollBy({ top: pil * 90, behavior: calm() ? 'auto' : 'smooth' });
        }
      } else if (R.reg && R.reg.on()) {
        if (R.reg.key(e.key)) e.preventDefault();
        else if (k === 'r' || k === 'escape') register(false);
      } else if (k === 'k') {
        // (K igen nära kupongen på pulten går tillbaka)
        if (!openCoupon() && fore !== 'kupong') sak('kupong');
      } else if (R.zoom && R.tv && R.tv.key(e.key)) e.preventDefault();
      else if (R.vnara && R.video.key(e.key, e.repeat)) e.preventDefault();
      else if (k === 't') zoomTv(!R.zoom);
      else if (k === 'r') register(true);
      else if (k === 'v') zoomVideo(!R.vnara);
      else if (k === 'h' && !R.zoom && !R.vnara) tillHasse();
      else if (k === 'l' && !R.zoom && !R.vnara) oppnaTidning();
      // (han sitter till vänster: pilen dit vänder en också, när inget ligger framme)
      else if (k === 'arrowleft' && !e.repeat && !R.zoom && !R.vnara && !R.sak && !R.protokoll) tillHasse();
      else if (k === 'escape' && R.zoom) zoomTv(false);
      else if (k === 'escape' && R.vnara) zoomVideo(false);
    });
    addEventListener('resize', fit);
    addEventListener('resize', passaProtokoll);
    addEventListener('resize', passaTidning);
    if (window.Spoiler && Spoiler.onChange) Spoiler.onChange(() => { if (R.on) fill(); });
  }

  // Scenen täcker fönstret (1600 × 1000, beskuren i kanterna); det som inte
  // ryms når man med fingret (pan).
  function fit() {
    if (!R.el || R.el.hidden) return;
    // i telefonen på höjden: den smala kupongen, och på bredden orden
    // bredvid kupongen i handen
    const smal = innerWidth < 600 && innerHeight > innerWidth;
    const fyller = Math.max(innerWidth / W, innerHeight / H);
    // På höjden står rummet lite längre bort: alla tre i gänget, neonen och hela kupongen syns utan
    // att man drar. Scenen räcker inte till fönstrets höjd då, så taket och pulten fortsätter utanför
    // (.rum-tak, .rum-pult-mer).
    R.k = smal ? Math.min(fyller, Math.max(innerWidth / 760, innerHeight / 1330)) : fyller;
    // där man står när man kommer in: vid gänget, med kupongen under dem (HEM_SMAL). Har man inte
    // dragit står man kvar där när fönstret ändras (adressraden i telefonen).
    const ow = R.k * W - innerWidth;
    const hem = smal && ow > 1 ? Math.min(1, Math.max(0, (HEM_SMAL * R.k - innerWidth / 2) / ow)) : 0.5;
    if (smal !== Boolean(R.smal) || R.px === R.pxHem) R.px = hem;
    R.pxHem = hem;
    // På en bred skärm skärs både taket och pulten bort, och taket försvann helt (2026-11-16). Därför tas
    // mer av det som inte ryms nertill (TAK_BRED av det hamnar över bilden, inte hälften), utom i telefonen
    // på bredden, där kupongen behöver platsen och man drar själv. Har man dragit står man kvar.
    R.pyHem = innerHeight < 500 && innerWidth > innerHeight ? 0.5 : TAK_BRED;
    if (!R.drog) R.py = R.pyHem;
    pan(R.px, R.py);
    R.lag = innerHeight < 500 && innerWidth > innerHeight;
    R.el.classList.toggle('lag', R.lag);
    if (smal !== Boolean(R.smal)) {
      R.smal = smal;
      R.el.classList.toggle('smal', smal);
      const [pult, vila] = PENNOR[smal ? 'smal' : 'bred'];
      Object.assign(PEN_PULT, pult);
      Object.assign(PEN_VILA, vila);
      if (R.on && !R.kup) fill();
    }
    // tv:n och videon nära: de ryms i det nya fönstret
    if (R.zoom && R.tvMatt) aimTv(null);
    if (R.vnara) {
      // (vriden telefon: på höjden lådan, på bredden tv:n och lådan, R.video.fonster)
      const f = R.video.fonster && R.video.fonster();
      if (f) R.vf = f;
      aimVideo(null);
    }
    // närbilden: saken ryms i det nya fönstret
    if (R.sak) sak(R.sak, null);
    // kupongen i handen står kvar mitt i fönstret
    if (R.kup) flyttaHand(R.kup);
  }

  // ---------- in och ut ----------

  // Taklamporna tänds när man kommer in (en gång per sidvisning, inte utan
  // rörelser): mörkt medan gänget, inredningen och sakerna laddas (three), minst
  // 0,7 och högst 2,6 sekunder i Safari, 3 på datorn och 4,5 i telefonen, där de
  // startar en i taget (tur), och sedan två klick: fläktens kupor och spotarna (.rum-mork i rum.css).
  function tand(ready) {
    const m = document.getElementById('rum-mork');
    if (!m || R.tant || calm() || (window.RumFolk && RumFolk.nattGrad && RumFolk.nattGrad() > 0)) return;
    R.tant = true;
    const t0 = performance.now();
    m.classList.add('start');
    const tands = () => { m.classList.remove('start'); m.classList.add('tands'); };
    // (också om något gick fel i datan: annars förblev rummet mörkt)
    Promise.race([ready, new Promise((r) => setTimeout(r, WEBKIT ? 2600 : LATT ? 4500 : 3000))])
      .catch((err) => console.warn('Rummet: datan kunde inte visas', err))
      .then(() => setTimeout(tands, Math.max(0, 700 - (performance.now() - t0))));
    m.addEventListener('animationend', (e) => { if (e.animationName === 'rum-tands') m.classList.remove('tands'); });
  }

  // Affären är hela sajten (2026-11-28): den står i alla fönster. (Förut gick de allra minsta
  // fönstren till den vanliga förstasidan.)
  const fits = () => true;

  function show() {
    // ?rum-mat: mätningen i den riktiga telefonen (rum-mat.js)
    if (R.q.has('rum-mat') && !R.mat) {
      R.mat = true;
      R.kvalLas = true;
      const m = document.createElement('script');
      m.src = 'rum-mat.js';
      m.onload = () => window.RumMat(R);
      document.head.append(m);
    }
    // ?rum-fel: felrutan i den riktiga telefonen (rum-fel.js)
    if (R.q.has('rum-fel') && !R.fel) {
      R.fel = true;
      const f = document.createElement('script');
      f.src = 'rum-fel.js';
      f.onload = () => window.RumFel(R);
      document.head.append(f);
    }
    forhamta();
    if (!R.built) build();
    const q = R.q;
    if (q.has('rum-t')) R.frozen = parseFloat(q.get('rum-t')) || 0;
    if (q.has('rum-mx')) R.mx = R.tx = parseFloat(q.get('rum-mx'));
    if (q.has('rum-my')) R.my = R.ty = parseFloat(q.get('rum-my'));
    R.el.hidden = false;
    document.documentElement.classList.add('i-rummet');
    R.on = true;
    document.documentElement.classList.add('rum-pa');
    if (window.RumFolk) RumFolk.on(true);
    if (window.RumBild) RumBild.on(true);
    fit();
    kval(R.kval);
    zoomTv(false);
    zoomVideo(false);
    hot(null);
    const data = load();
    // I telefonen syns världen först när filtren är bakade, datan ifylld och
    // typsnitten laddade (rummet är mörkt så länge, tand): annars ritas allt
    // en gång till medan det laddas, och minnet räckte inte.
    if (LATT && !R.visad) {
      R.visad = true;
      R.el.classList.add('laddar');
      Promise.race([Promise.all([R.bakat, data, document.fonts.ready]), new Promise((r) => setTimeout(r, 4000))])
        .catch(() => {})
        .then(() => new Promise((r) => requestAnimationFrame(r)))
        .then(() => {
          R.el.classList.remove('laddar');
          // 3D-delarna när rummet har ritats (och i Safari städat efter sig; i Chrome
          // väntade gänget förut 400 ms i mörkret)
          turPaus().then(() => {
            R.turStart = true;
            nasta();
          });
        });
    } else if (!R.turStart) {
      R.turStart = true;
      nasta();
    }
    // Gänget klär sig efter vädret: vänta lite på det (i en fast bild tills det är hämtat). Finns
    // vädret sparat från de senaste tre timmarna (Vader.alder) klär de sig efter det, och byter
    // bara om det nya vädret kräver andra kläder (fig.ute): förut väntade gänget på Open-Meteo
    // vid varje besök efter en kvart, på datorn en halv sekund eller mer i mörkret.
    const vantaVader = still() ? 9000 : window.Vader && Vader.alder && Vader.alder() < 3 * 36e5 ? 250 : 1500;
    const ready = Promise.all([data, Promise.race([ute(), new Promise((r) => setTimeout(r, vantaVader))]).then(three), R.bakat]);
    tand(ready);
    // Farten bedöms (kanna) först när också datorn på disken har startat, eller efter tjugo sekunder. I datorn
    // räknades förut hacket medan delarna startade, och en dator som hade mycket annat att göra gick ner till
    // det enklaste i onödan, för tre dagar.
    Promise.race([ready.catch(() => {}).then(turTom), new Promise((r) => setTimeout(r, 20000))]).then(() => { R.framme = true; });
    if (still()) {
      // en fast bild: allt på samma tid, och klar när datan och gänget är
      // ritade (och i telefonen resten av 3D-delarna, tur)
      ready.then(turTom).then(() => R.fig && R.fig.uttryck && R.fig.uttryck(now())).then(() => {
        freezeCss(R.frozen);
        if (q.has('rum-video')) zoomVideo(true);
        if (q.has('rum-sak')) sak(q.get('rum-sak'), null);
        if (q.has('rum-fasad') || q.get('rum-sak') === 'dorr') fasad(true, false);
        if (q.get('rum-fasad') === 'sedel') fasadSedel(true, false);
        if (q.has('rum-gym') && fasad(true, false)) gymmet(true, false);
        if (q.has('rum-register') && R.reg) {
          R.reg.wait().then(() => {
            register(true);
            if (q.get('rum-register')) setTimeout(() => R.reg.lift(q.get('rum-register')), 50);
          });
        }
        frame();
        document.body.dataset.rumKlar = '1';
      });
    } else if (calm()) {
      // utan rörelser: en bild, och en ny när datan ändras
      // (inte then(frame): frame tar emot dt, och kameran blev NaN så att gänget inte syntes)
      ready.then(() => frame());
    } else loop();
    if (!still() && q.has('rum-gym')) ready.then(() => { if (R.on && fasad(true, false)) gymmet(true, false); });
    if (!still() && (q.has('rum-fasad') || q.get('rum-sak') === 'dorr')) ready.then(() => { if (R.on && fasad(true, false) && q.get('rum-fasad') === 'sedel') setTimeout(() => fasadSedel(true), 1200); });
    clearInterval(R.poll);
    // omgången och liveställningen kan ändras medan rummet står öppet
    // (inte i en dold flik: varje gång är en fråga till tjänsten, samtal.js)
    R.poll = setInterval(() => { if (R.on && !document.hidden) { load(); ute(); } }, 60000);
  }

  function hide() {
    if (!R.on) return;
    if (R.blad) R.blad.ut(true);
    closeCoupon(true);
    protokollet(false, true);
    register(false);
    if (R.video) R.video.stop();
    zoomVideo(false);
    sak(null, null);
    gymmet(false, false);
    fasad(false, false);
    if (window.RumBak) RumBak.rensa();
    R.on = false;
    document.documentElement.classList.remove('rum-pa');
    if (window.RumFolk) RumFolk.on(false);
    if (window.RumBild) RumBild.on(false);
    // (med tv:n som följer med ritas text-tv:n om varje minut också nu)
    if (R.tv) tvKoll();
    cancelAnimationFrame(R.raf);
    clearTimeout(R.vila);
    clearInterval(R.poll);
    R.el.hidden = true;
    document.documentElement.classList.remove('i-rummet');
  }

  // kval: rummets steg (KVAL), som Hasse Backe också ritas efter (rum-hasse.js)
  // Din kupong hos Hasse Backe (rum-hasse-kupong.js): samma kupong som på pulten, medan den går att fylla i
  // eller, inlämnad, att ändra.
  //   html()         kupongen, som på pulten (null om den inte går att fylla i eller ändra)
  //   kryss(key, h)  ett kryss (h: bara hans; annars hans om han har skrivit det), drag(key) hans drag
  //   skrev(key, ja) krysset är hans, eller inte längre, ritaOm() pulten igen, penna() var pennan ligger
  //   andring(alla)  det han har ändrat i din inlämnade och inte lämnat in, andrat(t) det nu ({} = inget)
  const kupong = {
    html() {
      const p = pult();
      const v = !p ? null : p.fyll ? view(p, 'fyll') : p.andra ? view(p, 'din', p.vem) : null;
      if (!v) return null;
      if (v.slag === 'din') v.tecken = { ...v.tecken, ...hassesAndring(p) };
      const rd = { id: p.s.id, ids: p.s.matcher.map((x) => String(x.id)), gang: p.s.gang, name: (window.Samtal && Samtal.name()) || null, spel: Boolean(p.s.spel) };
      return couponHtml(rd, roundRows(rd), v);
    },
    andring: (alla = false) => hassesAndring(pult(), alla),
    andrat: (t) => hasseAndrade(pult(), t),
    kryss(key, h = false) {
      const p = pult();
      return crossSvg(key, false, h || Boolean(p && hassesKryss(p.s.id)[key]));
    },
    drag: (key) => slarv(key),
    skrev(key, ja) {
      const p = pult();
      if (p) hasseSkrev(p.s.id, key, ja);
    },
    ritaOm() { if (R.on) fill(); },
    penna: () => ({ x: PEN_PULT.x, y: PEN_PULT.y, a: PEN_PULT.a }),
  };
  // Matchbladet för sig, mitt i rummet (RumMatchblad.fram): från matchens rad på tv:ns matchsida.
  // Matcherna är kupongens, som när bladet läggs på kupongen i handen.
  function bladFram(id, tillbaka) {
    if (R.blad || !R.el) return;
    const c = bladet();
    let matcher = c ? c.matcher : [];
    if (!matcher.some((m) => String(m.id) === String(id))) {
      const m = state.all ? state.all.matches.find((x) => String(x.id) === String(id)) : null;
      matcher = m ? [m] : [];
    }
    if (!matcher.length) return;
    R.blad = RumMatchblad.fram({ inom: R.el, matcher, id: String(id), kupong: c ? c.kupong : 'Kupong', tillbaka, smal: () => Boolean(R.smal), calm, tips: bladTips(),
      nar: () => { R.blad = null; } });
  }

  // Matchbladet hos Hasse Backe (rum-hasse.js): omgångens matcher i kupongens ordning och kupongens
  // namn, som när bladet läggs på kupongen i handen (lagen). (smal: kupongen är den smala.)
  function bladet() {
    const p = pult();
    if (!p) return null;
    const rd = { id: p.s.id, ids: p.s.matcher.map((x) => String(x.id)), spel: Boolean(p.s.spel) };
    const rows = roundRows(rd);
    const nr = typeof couponNumber === 'function' ? couponNumber(rd.ids) : null;
    return { matcher: rd.ids.map((id) => rows.find((x) => x.id === id)).filter(Boolean).map((x) => x.m), kupong: nr ? `Kupong ${nr}` : 'Kupong' };
  }
  // summa: sammanställningen så länge protokollet ligger på pulten (Hasses domar i rum-hasse.js), annars null
  // (lopsedel: veckans löpsedel, färdigritad, som hänger hos Hasse Backe, rum-hasse.js; null innan sakerna är ritade)
  // (bladTips: tecknen i matchbladet hos Hasse Backe)
  return { fits, show, hide, kupong, bladet, bladTips: () => bladTips(), summa: () => R.summa || null, lopsedel: () => (R.saker && R.saker.sedel ? R.saker.sedel() : null),
    // Helgarderats senaste nummer, samma som på pulten (Hasse Backe läser det ibland, rum-hasse.js). → Promise: upplagan eller null
    numret: hamtaTidning, smal: () => Boolean(R.smal),
    // fram till tv:n var man än är (den lilla tv:n som följer med, rum-bild.js; → var fronten hamnar,
    // tillTv), tillbaka från den (Ta med tv:n), och tv:n utan rummet (tvUtan)
    tv: tillTv, tvUt: () => { if (R.on && R.zoom) zoomTv(false); },
    tvUtan, redraw: () => { if (R.on) fill(); }, taGang, skriv: skrivPult, kval: () => R.kval, vila: (v) => {
      R.vilar = Boolean(v);
      // (rummet kommer tillbaka rakt: rum-hasse.js rätar upp det på vägen dit)
      if (!v) { R.mx = R.my = 0; setCam(0, 0); }
    } };
})();
