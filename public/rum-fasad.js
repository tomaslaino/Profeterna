'use strict';

// ---------- fasaden: tobaksaffären utifrån ----------
//
// Ett klick på namnet på dörren (rum.js) och man står ute på trottoaren och ser affären utifrån, där
// baren Bron ligger vid S:t Eriksbron: det laxrosa huset med den ljusa bottenvåningen, skylten
// MATCHFIXARNA över skyltfönstret och dörren, och till höger brons gröna räcke med stan på andra sidan.
// Det är samma klocka, ljus och väder som genom fönstret inifrån (Vader.nu, RumUte.light och
// RumUte.farg i rum-ute.js) och samma trafik (RumUte.trafik): himlen, molnen, regnet och snön, de som går
// förbi, lyktorna som tänds och bilarna och bussarna som kör förbi på gatan mellan en själv och affären
// (rum-fasad-gatan.js) och syns som speglingar i glaset.
//
// Genom skyltfönstret syns rummet, vagt: gänget vid barbordet bakifrån, ritat i 3D av samma scen som
// inne, i gängets egen duk som rummet lånar ut till fönstret (glas, utifran i rum-3d.js), med neonskylten Tobak, som läses rätt härifrån, skivan med
// löpsedlarna med baksidan ut, där Svenska Spels affischer från 90-talet sitter (reklam), och rummet bakom i ljuset från lysröret – eller i neonens och tv:ns sken
// när lysröret är släckt på natten (RumFolk.nattGrad). På dagen speglar glaset himlen och gatan, och
// rummet syns svagare; på kvällen lyser det ut på trottoaren. Guldet på dörren står rättvänt, och
// skylten på sugproppen säger ÖPPET på den här sidan.
//
// Scenen ritas i meter-skala på fasaden (M enheter per meter) och den del som syns (vy) väljs efter
// fönstrets form: skyltfönstret, dörren och skylten syns alltid, och i ett brett fönster bron och himlen,
// i ett högt fler våningar och mer trottoar. Med mus går resten av gatan att dra fram (vida, drag). Det som står still är en SVG per lager som ritas om bara när
// ljuset eller vädret ändras (sig); det som rör sig (de som går, speglingarna, regnet och snön, molnen och
// barberarens stång) ritas i tre dukar i en takt (TAKT), och står still med prefers-reduced-motion. De som bor
// ovanför affären, i fönstren, har en egen duk (rum-fasad-grannar.js).
//
//   RumFasad.bygg(rum, o) → { el, ny(), ut(), glas(duk), nara(pa, glid) } bygger fasaden i rum (.rum) och ritar den;
//     nara(true) går kameran fram till löpsedelsstället, nara(false) tillbaka, nara() står den där; glas(duk)
//     ställer gängets duk (rum-3d.js) i skyltfönstret, glas(null) tar bort den igen (rum.js ställer tillbaka den);
//     o.gang({ w, h }) ritar gänget i den duken med w × h bildpunkter (false utan), o.takt() hur många gånger i sekunden (som inne),
//     o.neon() neonen tänd just nu, o.natt() 0…1 hur släckt lysröret är, o.pynt(namn, { w, h, dag }) högtidspyntet
//     i fönstret ('pyntF') eller på dörren ('pyntP') sett utifrån, en duk w × h eller null (pyntUtifran i
//     rum-inredning.js), o.sedel() veckans löpsedel, färdigritad (rum-affischer.js), som står i löpsedelsstället
//     på trottoaren (null innan rummets saker är ritade), o.calm() utan rörelser
//     (prefers-reduced-motion), o.still en fast bild på den tiden (s, ?rum-t i rum.js): allt som rör sig
//     står där det är då

window.RumFasad = (() => {
  const r1 = (x) => Math.round(x * 10) / 10;
  function rng(a) {
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pick = (R, a) => a[(R() * a.length) | 0];
  // (färgerna och ljuset ur rum-ute.js, så att det är samma himmel som inifrån)
  const U = () => window.RumUte;
  // (också korta färger som #222: utan det blev blandningen ogiltig, och delen fick färgen före sig)
  const rgb = (c) => (c.length === 4 ? [1, 2, 3].map((i) => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const hx = (a) => `#${a.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;
  const mix = (a, b, t) => { const A = rgb(a); const B = rgb(b); return hx(A.map((x, i) => x + (B[i] - x) * t)); };
  const LATT = matchMedia('(max-width: 700px), (max-height: 500px)').matches;
  // Gänget i fönstret ur fokus (ögat är ställt på glaset, oskärpan på .rf-gang i rum-fasad.css). I telefonen en
  // bildpunkt per px i gängets duk (rita), inte två: oskärpan döljer det, och det är en fjärdedel av arbetet.
  const GANG_LATT = 1;

  // ---------- måtten ----------
  //
  // M enheter per meter på fasaden. MARK: trottoaren vid fasaden; HOR: ögonhöjden (1,6 m), dit
  // trottoarens fogar löper; OGA_X ögat i sidled; AVST: hur långt från fasaden man står (m).
  // FON skyltfönstrets glas och DORR dörrens glas (glaset i rum-3d.js, FONSTER, har samma form som FON).
  const M = 207;
  const MARK = 860;
  const HOR = MARK - 1.6 * M;
  const OGA_X = 820;
  const AVST = 5;
  const FON = { x: 430, y: 404, w: 520, h: 333 };
  const DORR = { x: 990, y: 404, w: 124, h: 440 };
  const KARM = 12;
  const SKYLT = { x: 398, y: 296, w: 748, h: 84 };
  const HORN = 1250;
  // stupröret: mellan fönstren på våningarna, så att det syns också i en telefon
  const STUPROR = 1180;
  // gatuskylten: på väggen mellan gesimsen och skyltens tak, mellan den högra svanhalsen (och dess skugga) och
  // stupröret (inte bakom röret), högerkanten i linje med skyltens tak, så att den syns hel också i en telefon
  const GATSKYLT = { x: 1012, y: 252, w: 144, h: 30, fs: 17 };
  const RACKE = MARK - 1.1 * M;
  // Världens kanter, och porten till gymmet AK Tretton (rum-gym.js): det som vyn måste rymma (x0 till x1, med affärens dörr), skylten över
  // valvet och ytan som tar emot klicket.
  const PORT = { x0: 34, x1: 1166, skylt: { x: 52, y: 256, w: 226, h: 54 }, knapp: { x: 52, y: 256, w: 226, h: 588 } };
  const VARLD = { x0: -900, x1: 2900, y0: -1100, y1: 1400 };
  // en punkt på marken d meter ut från fasaden: dess höjd i bilden och skalan där
  const markY = (d) => HOR + (MARK - HOR) * AVST / (AVST - d);
  const skala = (d) => AVST / (AVST - d);

  // Den del av världen som syns i ett fönster med formen a (bredd / höjd).
  function vy(a) {
    // (porten till gymmet till vänster om affären ska alltid synas, också i telefonen: från PORT.x0 till dörren)
    const minW = PORT.x1 - PORT.x0;
    let h = Math.max(940, minW / a);
    // (mer höjd: två tredjedelar uppåt, fler våningar, och resten trottoar)
    const extra = h - 940;
    let y = Math.max(VARLD.y0, 40 - extra * 0.66);
    // (och gatan ut till den närmre filen, rum-fasad-gatan.js: det som fattas nertill i ett brett fönster tas hälften
    // genom att visa mer och hälften från överkanten)
    const brist = GATA() ? markY(GATA().SYNS) - (y + h) : 0;
    if (brist > 0) {
      h += brist / 2;
      y += brist / 2;
    }
    const w = h * a;
    let x = 860 - w / 2;
    x = Math.max(PORT.x1 - w, Math.min(PORT.x0, x));
    x = Math.max(VARLD.x0, Math.min(VARLD.x1 - w, x));
    return { x: r1(x), y: r1(y), w: r1(w), h: r1(h) };
  }
  // Med mus går det att ta tag i gatan och dra den åt sidorna (dragning i bygg): från husväggen till vänster om
  // barberarens stång till lyftkranarna bortom bron, och MJUK till på var sida, där den tar emot. vida: den del av
  // världen som då ritas, för fönstret V (utan mus, som i telefonen, bara V, så att den inte tar mer minne).
  const DRA = { x0: -460, x1: 2560, MJUK: 50 };
  const MUS = matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
  function vida(V) {
    if (!MUS) return V;
    const x0 = Math.max(VARLD.x0, Math.min(V.x, DRA.x0) - DRA.MJUK);
    const x1 = Math.min(VARLD.x1, Math.max(V.x + V.w, DRA.x1) + DRA.MJUK);
    return { x: r1(x0), y: V.y, w: r1(x1 - x0), h: V.h };
  }

  // ---------- ljuset ----------

  // Färgen i gatans ljus för det som står i det: dag → natt, och lite varmt i gatlyktornas sken.
  function tone(c, L, varm = 0.1) {
    return mix(mix('#07080b', c, 0.16 + 0.84 * L.dag), '#ffb060', varm * (1 - L.dag));
  }
  // Puts och sten: som husen inifrån (RumUte.farg.facade), dämpat i mulet och blåaktigt i skymningen.
  const puts = (dag, natt, L) => U().farg.facade(dag, natt, L);
  const snoC = (L) => U().farg.sno(L);

  // Ljuset inne är detsamma som inifrån (ljusKlockan i rum.js): fläktens kupor lyser på gängets bord, och runt
  // käglan sjunker rummet in i dunkel, mest i kanterna, dag som kväll; på kvällen (kvall: när dagsljuset går) är
  // det mörkare runt käglan, men inte i den. Från elva dämpas lysröret till natten (tant, RumFolk.nattGrad).
  // tant: hur tända kuporna är (1 … 0,22 släckta); inne: hur mycket rummet lyser ut (glaset, skivan, trottoaren),
  // lite mindre på kvällen (KVALL_INNE), när bara käglan och lamporna är ljusa.
  const KVALL_INNE = 0.25;
  const kvall = (L) => 1 - sm(0.12, 0.45, L.dag);
  const tant = (o) => 1 - 0.78 * Math.max(0, Math.min(1, o.natt ? o.natt() : 0));
  function inne(o, L) {
    return Math.min(tant(o), 1 - KVALL_INNE * kvall(L));
  }
  // dunklet i mitten (käglan), halvvägs ut och i kanterna, som DUNKEL i rum.js
  const DUNKEL = [0.1, 0.2, 0.42];

  // Ljuset utanför (rum-ute.js), med kvällshimlen i samma blå ljus som huset (styrkor i rum-fasad-ljus.js): också när
  // det är mulet, då den annars är brun av stadens lampor. De som går får ljus av den (klarL).
  const NATTHIMMEL = ['#0c1322', '#162039', '#27354f'];
  function ljuset(v) {
    const L = U().light(v);
    const natt = Math.max(0, 1 - L.dag / 0.5);
    return natt ? { ...L, sky: L.sky.map((c, i) => mix(c, NATTHIMMEL[i], 0.75 * natt)), natt: '#0d1320', nattf: 0.4 } : L;
  }

  // ---------- himlen ----------

  function himmel(V, v, L) {
    const [a, b, c] = L.sky;
    let s = `<defs><linearGradient id="rf-sky" gradientUnits="userSpaceOnUse" x1="0" y1="${V.y}" x2="0" y2="${HOR + 60}"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      <radialGradient id="rf-mane" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8eef8" stop-opacity=".55"/><stop offset="1" stop-color="#e8eef8" stop-opacity="0"/></radialGradient>
      <radialGradient id="rf-solsken" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4d6" stop-opacity=".75"/><stop offset=".35" stop-color="#ffd9a0" stop-opacity=".25"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs>
      <rect x="${V.x}" y="${V.y}" width="${V.w}" height="${V.h}" fill="url(#rf-sky)"/>`;
    // stjärnorna, svaga i stadens ljus
    const st = (1 - sm(-9, -6, v.sol)) * (1 - sm(0.15, 0.55, L.m));
    if (st > 0.02) {
      const R = rng(43);
      for (let i = 0; i < 70; i++) {
        const x = HORN + R() * 1700;
        const y = V.y + R() * (HOR - 120 - V.y);
        s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(1 + R() * 1.6)}" fill="#f2f4ff" opacity="${r1(st * (0.2 + R() * 0.5))}"/>`;
      }
    }
    // månen, när den är uppe
    const mo = v.mane;
    const mv = sm(2, 8, mo.h) * (1 - sm(-3, 2, v.sol)) * (1 - sm(0.45, 0.85, L.m));
    if (mv > 0.03 && mo.fas > 0.04 && mo.fas < 0.96) {
      const cx = 1560; const cy = Math.max(V.y + 120, 120); const r = 22;
      const wax = mo.fas < 0.5;
      const k = (1 - Math.cos(2 * Math.PI * mo.fas)) / 2;
      const rx = r1(r * Math.abs(Math.cos(2 * Math.PI * mo.fas)));
      s += `<circle cx="${cx}" cy="${cy}" r="${r * 5}" fill="url(#rf-mane)" opacity="${r1(mv * (0.3 + 0.7 * k))}"/>` +
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#1c2233" opacity="${r1(mv * 0.5)}"/>` +
        `<path d="M${cx} ${cy - r} A${r} ${r} 0 0 ${wax ? 1 : 0} ${cx} ${cy + r} A${rx} ${r} 0 0 ${wax === k > 0.5 ? 1 : 0} ${cx} ${cy - r} Z" fill="#eef1e6" opacity="${r1(mv)}"/>`;
    }
    // låg sol bakom stan: ett sken över taken
    if (L.sol > 0.05 && L.guld > 0.05) s += `<ellipse cx="1750" cy="${HOR - 40}" rx="520" ry="260" fill="url(#rf-solsken)" opacity="${r1(L.guld * L.sol)}"/>`;
    return s;
  }

  // ---------- bortom bron ----------
  //
  // Till höger om huset börjar S:t Eriksbron: bortom räcket stupar det ned mot spåren, och där syns
  // trädtopparna, kontaktledningarnas stolpar och stan på andra sidan, långt bort i diset vid ögonhöjden.

  const lovet = (v) => (v.manad === 5 ? 'ljus' : v.manad >= 6 && v.manad <= 8 ? 'gron'
    : (v.manad === 9 && v.dag >= 20) || v.manad === 10 || (v.manad === 11 && v.dag <= 25) ? 'host'
      : v.manad === 9 ? 'gron' : 'kal');

  function bortom(V, v, L) {
    let s = '';
    const dis = (c, t) => mix(c, L.sky[2], t);
    const sno = v.snotackt ? snoC(L) : null;
    const fern = mix(mix('#0b0e16', L.sky[2], 0.3 + 0.35 * L.dag), '#4a5262', 0.2 * L.dag);
    const R = rng(71);
    // stan: en rad låga hus vid ögonhöjden, en kyrkspira och två lyftkranar
    let x = HORN - 40;
    let rad = `M${x} ${HOR + 40}`;
    const tanda = [];
    while (x < VARLD.x1) {
      const w = 40 + R() * 90;
      const t = HOR - 14 - R() * 46;
      rad += ` V${r1(t)} H${r1(x + w)}`;
      if (L.tand > 0.02) for (let i = 0; i < 4; i++) if (R() < L.tand * 1.4) tanda.push([x + 6 + R() * (w - 12), t + 8 + R() * (HOR + 30 - t)]);
      x += w;
    }
    rad += ` V${HOR + 40} Z`;
    const hus = dis(puts('#c99a6a', '#0d1017', L), 0.38);
    s += `<path d="${rad}" fill="${hus}"/>`;
    s += `<path d="M1720 ${HOR - 56} L1734 ${HOR - 150} L1748 ${HOR - 56} Z" fill="${dis(mix(fern, '#6f9484', 0.4 * L.dag), 0.2)}"/><rect x="1722" y="${HOR - 58}" width="24" height="50" fill="${dis(fern, 0.15)}"/>`;
    const kran = dis(mix('#0d0f14', '#c7a43a', L.dag * 0.8), 0.35);
    s += `<g stroke="${kran}" stroke-width="3" fill="none"><path d="M1980 ${HOR - 30} V${HOR - 230} M1890 ${HOR - 222} H2120 M1980 ${HOR - 230} L1930 ${HOR - 222} M1980 ${HOR - 230} L2060 ${HOR - 222}"/><path d="M2330 ${HOR - 20} V${HOR - 190} M2260 ${HOR - 184} H2440" stroke-width="2.4"/></g>`;
    if (L.lampor) s += `<circle cx="1980" cy="${HOR - 232}" r="3" fill="#ff3b30"/><circle cx="1980" cy="${HOR - 232}" r="10" fill="#ff3b30" opacity=".35"/>`;
    if (L.dag < 0.7 && tanda.length) s += `<g fill="#ffd58a" opacity="${r1(0.85 * (1 - L.dag / 0.7))}">${tanda.map(([a, b]) => `<rect x="${r1(a)}" y="${r1(b)}" width="5" height="6"/>`).join('')}</g>`;
    // slänten ned mot spåren, bakom räcket
    s += `<rect x="${HORN}" y="${HOR + 34}" width="${VARLD.x1 - HORN}" height="${MARK - HOR}" fill="${dis(mix('#06080a', mix('#3a4a34', '#6a6a5e', 0.3 * L.m), L.dag), 0.12)}"/>`;
    // kontaktledningarnas stolpar och tråden över spåren
    const ledn = dis(mix('#0c0e12', '#59606a', L.dag), 0.25);
    s += `<g stroke="${ledn}" fill="none"><path d="M1420 ${RACKE + 30} V${HOR + 16} M1408 ${HOR + 22} H1520 M1880 ${RACKE + 30} V${HOR + 6} M1866 ${HOR + 12} H1990 M2380 ${RACKE + 30} V${HOR + 4} M2366 ${HOR + 10} H2490" stroke-width="5"/><path d="M${HORN} ${HOR + 30} Q1650 ${HOR + 40} 2900 ${HOR + 26}" stroke-width="1.6" opacity=".7"/></g>`;
    // trädtopparna nedanför bron, i årstidens färg
    const lov = lovet(v);
    const tc = { ljus: ['#6f9a48', '#86ad55'], gron: ['#2f5a34', '#3f6d3c'], host: ['#b8792e', '#c99a3a'], kal: ['#5e5650', '#6e665e'] }[lov];
    const tm = (c) => {
      const t = mix('#07090c', mix(c, '#7f8894', 0.25 * L.m), Math.pow(L.dag, 1.1));
      return sno && lov === 'kal' ? mix(t, sno, 0.35) : t;
    };
    const RT = rng(37);
    let trad = '';
    for (const [tx, top, tw] of [[1330, HOR + 40, 260], [1560, HOR + 28, 300], [1830, HOR + 46, 200], [2080, HOR + 34, 320], [2400, HOR + 44, 260], [2700, HOR + 36, 300]]) {
      trad += `<rect x="${r1(tx - tw * 0.42)}" y="${top + 30}" width="${r1(tw * 0.84)}" height="${RACKE + 60 - top}" fill="${tm(tc[0])}"/>`;
      for (let j = 0; j < 5; j++) trad += `<ellipse cx="${r1(tx + (j / 4 - 0.5) * tw * 0.7)}" cy="${r1(top + 26 + RT() * 16)}" rx="${r1(tw * (0.18 + RT() * 0.08))}" ry="${r1(28 + RT() * 14)}" fill="${tm(tc[j % 2])}"/>`;
    }
    s += lov === 'kal' ? `<g opacity=".7">${trad}</g>` : trad;
    // dimman tar det som är långt borta
    if (L.dimma > 0.05) s += `<rect x="${HORN}" y="${V.y}" width="${VARLD.x1 - HORN}" height="${RACKE + 40 - V.y}" fill="${mix('#2a2622', '#aeb3b6', L.dag)}" opacity="${r1(0.75 * L.dimma)}"/>`;
    return s;
  }

  // ---------- rummet genom glaset ----------
  //
  // Det som syns bakom gänget: rummet i samma ljus som inifrån, lite ur skärpa – hyllan med cigarettpaketen går
  // att se, men gänget i 3D framför står ut; Hasse vagare bakom dörren. Sett utifrån är rummets högra vägg (tv:n,
  // Tipsligan och cigarettpaketen) till vänster och pulten där Hasse Backe står till höger, under lampan med den
  // gröna skärmen som hänger över hans nota och kaffe (LAMPA i rum.js).
  //
  // Ljuset (inne ovan): väggarna i kupornas ljus (tant), och över dem dunklet runt käglan över gängets bord, med
  // kvällens mörker. Det som lyser ritas ovanpå dunklet: kuporna och deras sken i det gulnade undertaket, lampan
  // över Hasse (tänd också på natten, som inifrån), neonens röda sken (mer på kvällen) och tv:ns blå.

  function rummet(v, L, o) {
    const ljus = tant(o);
    // (kuporna: 1 tända … 0 släckta)
    const pa = (ljus - 0.22) / 0.78;
    const kv = kvall(L);
    const vagg = mix('#2a1a10', '#8a6440', ljus);
    const tak = mix('#16120c', '#7a6a4e', ljus);
    const disk = mix('#140c07', '#4a2c18', ljus);
    const { x, y, w, h } = FON;
    const d = DORR;
    // ett rum för fönstret och ett för dörren: de har samma vägg och samma ljus
    const ett = (X, Y, W, H, hela) => {
      let s = `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="${vagg}"/>`;
      // träpanelen
      let p = '';
      for (let px = X + 8; px < X + W; px += 26) p += `M${px} ${Y} V${Y + H}`;
      s += `<path d="${p}" stroke="#000" stroke-opacity=".14" stroke-width="3"/>`;
      // undertaket: gulnade plattor i ett bärverk av vitlackerad plåt, och vinkellisten mot väggen
      const th = r1(H * 0.11);
      let b = `M${X} ${r1(Y + th * 0.45)} H${X + W}`;
      for (let px = X + 30; px < X + W; px += 64) b += `M${px} ${Y} V${r1(Y + th)}`;
      s += `<rect x="${X}" y="${Y}" width="${W}" height="${th}" fill="${tak}"/><path d="${b}" stroke="${mix('#2a261e', '#d8d0b8', ljus)}" stroke-opacity=".45" stroke-width="1.5"/><path d="M${X} ${r1(Y + th)} H${X + W}" stroke="${mix('#2a261e', '#d8d0b8', ljus)}" stroke-opacity=".6" stroke-width="2"/>`;
      if (hela) {
        // hyllan med cigarettpaketen bakom disken
        const R = rng(19);
        let pk = '';
        for (const hy of [0.3, 0.42]) {
          s += `<rect x="${r1(X + W * 0.3)}" y="${r1(Y + H * hy + 26)}" width="${r1(W * 0.52)}" height="5" fill="${mix(disk, '#000000', 0.2)}"/>`;
          for (let px = X + W * 0.31; px < X + W * 0.8; px += 12) pk += `<rect x="${r1(px)}" y="${r1(Y + H * hy + 6)}" width="9" height="20" fill="${pick(R, ['#9a3a2c', '#d8ceb8', '#34507a', '#b8903a', '#3a5e44', '#2a2622'])}"/>`;
        }
        s += `<g opacity="${r1(0.35 + 0.5 * ljus)}">${pk}</g>`;
        // den högra väggen (till vänster härifrån), med tv:n och Tipsligan
        s += `<polygon points="${X},${Y + H * 0.1} ${r1(X + W * 0.16)},${r1(Y + H * 0.2)} ${r1(X + W * 0.16)},${r1(Y + H * 0.82)} ${X},${Y + H}" fill="${mix(vagg, '#000000', 0.3)}"/>`;
        s += `<rect x="${r1(X + W * 0.05)}" y="${r1(Y + H * 0.42)}" width="${r1(W * 0.075)}" height="${r1(H * 0.11)}" fill="#141414" opacity=".8"/>`;
      }
      // pulten och bardisken längs väggen, i höjd med sitsarna
      s += `<rect x="${X}" y="${r1(Y + H * 0.62)}" width="${W}" height="${r1(H * 0.06)}" fill="${mix(disk, '#ffffff', 0.08 * ljus)}"/><rect x="${X}" y="${r1(Y + H * 0.68)}" width="${W}" height="${r1(H * 0.6)}" fill="${disk}"/>`;
      return s;
    };
    const glod = (id, c, a) => `<radialGradient id="${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".5" stop-color="${c}" stop-opacity="${r1(a * 0.35)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    // Dunklet runt käglan över gängets bord (K): DUNKEL dag som kväll, och kvällens mörker ovanpå, utom i käglan
    // – när kuporna är släckta också där.
    const K = { x: x + w * 0.47, y: y + h * 0.62, r: w * 0.82 };
    const morkt = [0.15 + 0.85 * (1 - pa), 0.6 + 0.4 * (1 - pa), 1].map((e, i) => r1(1 - (1 - DUNKEL[i]) * (1 - 0.5 * kv * e)));
    const fx = x + w * 0.48;
    const fy = y + h * 0.065;
    const hx = d.x + d.w * 0.55;
    const hy = d.y + d.h * 0.62;
    // lampan över Hasse: under guldet på dörren och ÖPPET-skylten, ovanför Hasse
    const lx = hx + 4;
    const ly = d.y + 70;
    let s = `<defs>${glod('rf-g-varm', '#ffd8a0', 0.6)}${glod('rf-g-bla', '#6a8cff', 0.5)}${glod('rf-g-rod', '#ff3a26', 0.55)}<filter id="rf-inne-b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2"/></filter><filter id="rf-inne-h" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
      <radialGradient id="rf-dunkel" gradientUnits="userSpaceOnUse" cx="${r1(K.x)}" cy="${r1(K.y)}" r="${r1(K.r)}"><stop offset="0" stop-color="#140b05" stop-opacity="${morkt[0]}"/><stop offset=".45" stop-color="#140b05" stop-opacity="${morkt[1]}"/><stop offset="1" stop-color="#140b05" stop-opacity="${morkt[2]}"/></radialGradient>
      <clipPath id="rf-inne-k"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><rect x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}"/></clipPath></defs>`;
    s += `<g clip-path="url(#rf-inne-k)"><g filter="url(#rf-inne-b)">${ett(x - 10, y - 10, w + 20, h + 20, true)}${ett(d.x - 10, d.y - 10, d.w + 20, d.h + 20, false)}`;
    // Hasse Backe vid pulten, en mörk gestalt i kostym genom dörren, med huvudet i lampans ljus
    s += `<g fill="${mix('#0c0c10', '#2a2c38', ljus)}" filter="url(#rf-inne-h)"><path d="M${r1(hx - 30)} ${r1(hy + 30)} Q${r1(hx - 32)} ${r1(hy - 58)} ${hx} ${r1(hy - 60)} Q${r1(hx + 32)} ${r1(hy - 58)} ${r1(hx + 30)} ${r1(hy + 30)} Z"/><circle cx="${hx}" cy="${r1(hy - 82)}" r="17" fill="${mix('#1a120c', '#c49a7a', Math.max(0.6, ljus * 0.8))}"/><path d="M${r1(hx - 16)} ${r1(hy - 88)} Q${hx} ${r1(hy - 104)} ${r1(hx + 16)} ${r1(hy - 88)} Z" fill="${mix('#0a0a0a', '#d8d8d4', Math.max(0.6, ljus * 0.8))}"/></g>`;
    // dunklet
    s += `<rect x="${x - 10}" y="${y - 10}" width="${d.x + d.w - x + 20}" height="${Math.max(h, d.h) + 20}" fill="url(#rf-dunkel)"/>`;
    // det som lyser: kuporna (dämpade varmare) och deras sken i taket och på väggen, mer på kvällen, när det är
    // mörkare runt omkring (som inifrån), och inte när de är släckta
    const lampa = mix('#3a3a36', mix('#fff1d6', '#ffd49a', kv), ljus);
    s += `<path d="M${r1(fx - w * 0.16)} ${r1(fy)} L${r1(fx + w * 0.16)} ${r1(fy + 3)}" stroke="#24160c" stroke-width="5" stroke-linecap="round"/>`;
    for (const k of [-0.045, -0.015, 0.015, 0.045]) s += `<ellipse cx="${r1(fx + w * k)}" cy="${r1(fy + 13)}" rx="7" ry="5" fill="${lampa}"/>`;
    if (pa > 0.05) s += `<ellipse cx="${r1(fx)}" cy="${r1(fy + 6)}" rx="${r1(w * 0.42)}" ry="${r1(h * 0.16)}" fill="url(#rf-g-varm)" opacity="${r1(0.55 * (0.6 + 0.4 * kv) * pa)}"/>`;
    // lampan över Hasse: en grön emaljskärm med kåpa i mässing, sedd lite underifrån, och ljuset ned över honom
    s += `<path d="M${lx} ${d.y - 10} V${ly - 9}" stroke="#141010" stroke-width="1.5"/><rect x="${lx - 3}" y="${ly - 10}" width="6" height="5" fill="${mix('#3a2e14', '#b8923a', 0.4 + 0.4 * ljus)}"/>`;
    s += `<path d="M${lx - 4} ${ly - 5} C${lx - 6} ${ly + 1} ${lx - 15} ${ly + 5} ${lx - 21} ${ly + 9} L${lx + 21} ${ly + 9} C${lx + 15} ${ly + 5} ${lx + 6} ${ly + 1} ${lx + 4} ${ly - 5} Z" fill="${mix('#0e1c13', '#2f6040', 0.3 + 0.5 * ljus)}"/>`;
    s += `<ellipse cx="${lx}" cy="${ly + 9}" rx="20" ry="3" fill="#ffe9c0"/>`;
    s += `<ellipse cx="${lx}" cy="${r1(ly + 60)}" rx="62" ry="${r1(d.h * 0.24)}" fill="url(#rf-g-varm)" opacity="${r1(0.3 + 0.35 * kv)}"/>`;
    s += `<ellipse cx="${lx}" cy="${ly + 12}" rx="30" ry="12" fill="url(#rf-g-varm)" opacity="${r1(0.5 + 0.3 * kv)}"/>`;
    // tv:n på den högra väggen (till vänster härifrån) lyser blått
    s += `<rect x="${r1(x - 10 + (w + 20) * 0.04)}" y="${r1(y - 10 + (h + 20) * 0.2)}" width="${r1((w + 20) * 0.08)}" height="${r1((h + 20) * 0.12)}" fill="#5a7ac8" opacity="${r1(0.3 + 0.2 * kv + 0.2 * (1 - pa))}"/>`;
    s += `<ellipse cx="${r1(x + w * 0.1)}" cy="${r1(y + h * 0.3)}" rx="${r1(w * 0.22)}" ry="${r1(h * 0.32)}" fill="url(#rf-g-bla)" opacity="${r1(0.25 + 0.25 * kv + 0.25 * (1 - pa))}"/>`;
    // neonens röda sken i rummet, mer på kvällen och natten
    s += `<ellipse cx="${r1(x + w * 0.76)}" cy="${r1(y + h * 0.22)}" rx="${r1(w * 0.5)}" ry="${r1(h * 0.55)}" fill="url(#rf-g-rod)" opacity="${r1(0.2 + 0.25 * kv + 0.3 * (1 - pa))}"/>`;
    s += '</g>';
    // gänget sitter i käglan: allt bakom dem mörkare än de själva
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" opacity="${r1(0.12 + 0.3 * (1 - ljus))}"/></g>`;
    return s;
  }

  // Det som hänger i fönstret framför gänget: skivan med löpsedlarna (baksidan, i ståltråd från karmen)
  // och neonskylten Tobak, som läses rätt härifrån (i ett eget lager: den glappar).
  function iFonstret(v, L, o) {
    const ljus = inne(o, L);
    const { x, y, w, h } = FON;
    // skivan: till höger inifrån, alltså till vänster härifrån
    const sx = x + w * 0.015;
    const sw = w * 0.23;
    const sy = y + h * 0.1;
    const sh = h * 0.68;
    const tra = mix('#1a120a', '#6a4a2c', 0.25 + 0.6 * ljus);
    let s = `<path d="M${r1(sx + sw * 0.2)} ${y} V${r1(sy)} M${r1(sx + sw * 0.8)} ${y} V${r1(sy)}" stroke="${mix('#222', '#9a9a96', ljus)}" stroke-width="1.6"/>`;
    s += `<rect x="${r1(sx)}" y="${r1(sy)}" width="${r1(sw)}" height="${r1(sh)}" fill="${tra}"/>`;
    s += `<rect x="${r1(sx)}" y="${r1(sy)}" width="${r1(sw)}" height="${r1(sh)}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3"/>`;
    // (de fyra sedlarna lyser svagt igenom papperet där de sitter)
    s += `<g fill="#f3ead9" opacity="${r1(0.05 + 0.05 * ljus)}"><rect x="${r1(sx + 6)}" y="${r1(sy + 6)}" width="${r1(sw / 2 - 9)}" height="${r1(sh / 2 - 9)}"/><rect x="${r1(sx + sw / 2 + 3)}" y="${r1(sy + 6)}" width="${r1(sw / 2 - 9)}" height="${r1(sh / 2 - 9)}"/><rect x="${r1(sx + 6)}" y="${r1(sy + sh / 2 + 3)}" width="${r1(sw / 2 - 9)}" height="${r1(sh / 2 - 9)}"/><rect x="${r1(sx + sw / 2 + 3)}" y="${r1(sy + sh / 2 + 3)}" width="${r1(sw / 2 - 9)}" height="${r1(sh / 2 - 9)}"/></g>`;
    return `<g filter="url(#rf-mjuk)">${s}</g>${reklam(sx, sy, sw, sh, L)}`;
  }

  // Svenska Spels reklam på skivans baksida, mot gatan, som i en tobaksaffär på 90-talet: Stryktipset överst
  // (bollen i en solfjäder, kursiv rubrik med kontur och skugga och en stjärna med 13 rätt), Triss och Lotto
  // under (jackpotten skriven för hand med tuschpenna) och ombudsdekalen på glaset nedanför. Allt har suttit
  // där i åratal: rött och gult har bleknat i solen (blått står sig), rastret syns, tejpen har gulnat, ett hörn
  // har släppt och vikit sig och stora affischen har ett veck. Affischerna sitter mot glaset och är skarpa
  // (skivan bakom är ur fokus), och på kvällen ligger de i svanhalsarnas sken (kvallsljus). Inifrån syns de inte:
  // där är skivans framsida med löpsedlarna (rum-affischer.js). Egna affischer i tidens anda, inte Svenska
  // Spels märken.
  function reklam(sx, sy, sw, sh, L) {
    const sol = (c, t = 0.22) => mix(c, '#efe2c6', t);
    const morkt = r1(0.3 * (1 - L.dag));
    const ANTON = 'font-family="Anton, Impact, sans-serif"';
    const SLAB = 'font-family="\'Alfa Slab One\', Georgia, serif"';
    const FRAUN = 'font-family="Fraunces, Georgia, serif" font-style="italic"';
    const bla = sol('#1d3b8f', 0.1);
    const gul = sol('#ffd21f', 0.25);
    const vit = '#f8f1e2';
    const stjarna = (cx, cy, R, r, n) => {
      let d = '';
      for (let i = 0; i < n * 2; i++) {
        const v = (i * Math.PI) / n - Math.PI / 2;
        const rr = i % 2 ? r : R;
        d += `${i ? 'L' : 'M'}${r1(cx + rr * Math.cos(v))} ${r1(cy + rr * Math.sin(v))}`;
      }
      return `${d}Z`;
    };
    let s = `<defs><pattern id="rf-raster" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.2" cy="1.2" r=".5" fill="#000"/></pattern>
      <linearGradient id="rf-stryk" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${sol('#ff8a1c')}"/><stop offset=".5" stop-color="${sol('#e8361e', 0.26)}"/><stop offset="1" stop-color="${sol('#a8141c', 0.2)}"/></linearGradient>
      <linearGradient id="rf-triss" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${sol('#2a3a9a', 0.12)}"/><stop offset="1" stop-color="${sol('#6a1f80', 0.18)}"/></linearGradient>
      <linearGradient id="rf-baksida" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6dcc4"/><stop offset="1" stop-color="#9a8e74"/></linearGradient>
      <linearGradient id="rf-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e2e6"/><stop offset=".5" stop-color="#a9a9b2"/><stop offset="1" stop-color="#d4d4da"/></linearGradient>
      <clipPath id="rf-boll-k"><circle cx="0" cy="0" r="15"/></clipPath></defs>`;
    // en affisch: skuggan, papperet, rastret, solen, kvällens mörker, ett hörn som har släppt (horn) och tejpen
    // (gulnad; den som höll hörnet är borta)
    const affisch = (r, vrid, inner, horn = false) => {
      const c = 9;
      const tejp = [[1, -2, -8], [r.w - 15, -2, 7], [1, r.h - 3, 6], ...(horn ? [] : [[r.w - 15, r.h - 3, -9]])]
        .map(([tx, ty, tv]) => `<rect x="${tx}" y="${ty}" width="14" height="5" fill="#e6cf86" opacity=".55" stroke="#a8925a" stroke-opacity=".35" stroke-width=".4" transform="rotate(${tv} ${tx + 7} ${ty + 2.5})"/>`).join('');
      let g = `<g transform="translate(${r1(r.x)} ${r1(r.y)}) rotate(${vrid} ${r1(r.w / 2)} ${r1(r.h / 2)})">`;
      g += `<path d="M1.5 2 H${r1(r.w + 1.5)} V${r1(r.h + 2 - (horn ? c : 0))} L${r1(r.w + 1.5 - (horn ? c : 0))} ${r1(r.h + 2)} H1.5 Z" fill="#000" opacity=".32"/>`;
      g += `<g${horn ? ` clip-path="url(#rf-horn-${r.id})"` : ''}>${inner}`;
      g += `<rect width="${r1(r.w)}" height="${r1(r.h)}" fill="url(#rf-raster)" opacity=".07"/><rect width="${r1(r.w)}" height="${r1(r.h)}" fill="#fff4dc" opacity=".08"/></g>`;
      if (horn) {
        g = `<defs><clipPath id="rf-horn-${r.id}"><path d="M0 0 H${r1(r.w)} V${r1(r.h - c)} L${r1(r.w - c)} ${r1(r.h)} H0 Z"/></clipPath></defs>${g}`;
        g += `<path d="M${r1(r.w - c)} ${r1(r.h)} L${r1(r.w)} ${r1(r.h - c)} L${r1(r.w - c - 1)} ${r1(r.h - c - 1)} Z" fill="url(#rf-baksida)"/>`;
        g += `<path d="M${r1(r.w - c)} ${r1(r.h)} L${r1(r.w - c - 1)} ${r1(r.h - c - 1)}" stroke="#000" stroke-opacity=".25" stroke-width=".6"/>`;
      }
      if (morkt > 0) g += `<rect width="${r1(r.w)}" height="${r1(r.h)}" fill="#000" opacity="${morkt}"/>`;
      return `${g}${tejp}</g>`;
    };

    // Stryktipset
    const a = { id: 'a', x: sx + 4, y: sy + 5, w: sw - 8, h: sh * 0.64 };
    const bx = a.w * 0.76;
    const by = 27;
    let A = `<rect width="${r1(a.w)}" height="${r1(a.h)}" fill="url(#rf-stryk)"/>`;
    // (solfjädern bakom bollen)
    let fj = '';
    for (let i = 0; i < 18; i += 2) {
      const v0 = (i * Math.PI) / 9;
      const v1 = ((i + 1) * Math.PI) / 9;
      fj += `M${r1(bx)} ${by} L${r1(bx + 160 * Math.cos(v0))} ${r1(by + 160 * Math.sin(v0))} L${r1(bx + 160 * Math.cos(v1))} ${r1(by + 160 * Math.sin(v1))} Z`;
    }
    A += `<svg width="${r1(a.w)}" height="${r1(a.h)}" overflow="hidden"><path d="${fj}" fill="${gul}" opacity=".16"/></svg>`;
    // (bollen, med fartränder)
    A += `<path d="M${r1(bx - 22)} ${by - 6} h-14 M${r1(bx - 21)} ${by} h-20 M${r1(bx - 22)} ${by + 6} h-12" stroke="${vit}" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
    let boll = '<circle r="15" fill="#f7f3ea"/>';
    const fem = (cx, cy, r, rot) => {
      let d = '';
      for (let i = 0; i < 5; i++) {
        const v = rot + (i * 2 * Math.PI) / 5 - Math.PI / 2;
        d += `${i ? 'L' : 'M'}${r1(cx + r * Math.cos(v))} ${r1(cy + r * Math.sin(v))}`;
      }
      return `${d}Z`;
    };
    boll += `<path d="${fem(0, 0, 5.4, 0.2)}" fill="#1a1a1a"/>`;
    for (let i = 0; i < 5; i++) {
      const v = 0.2 + (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const ux = Math.cos(v);
      const uy = Math.sin(v);
      boll += `<path d="M${r1(5.4 * ux)} ${r1(5.4 * uy)} L${r1(9.5 * ux)} ${r1(9.5 * uy)}" stroke="#1a1a1a" stroke-width=".8"/>`;
      boll += `<path d="${fem(14.5 * Math.cos(v + Math.PI / 5), 14.5 * Math.sin(v + Math.PI / 5), 5, v + Math.PI / 5 + Math.PI)}" fill="#1a1a1a"/>`;
    }
    A += `<g transform="translate(${r1(bx)} ${by}) rotate(-12)"><g clip-path="url(#rf-boll-k)">${boll}</g><circle r="15" fill="none" stroke="#1a1a1a" stroke-width=".9"/><circle cx="-5" cy="-6" r="5" fill="#fff" opacity=".35"/></g>`;
    // (rubriken: kursiv, gul med blå kontur och skugga)
    const rubrik = (t, y, fs) => `<g transform="translate(6 ${y}) skewX(-11)"><text x="2" y="2" ${ANTON} font-size="${fs}" fill="#3a0a0a" opacity=".55">${t}</text><text ${ANTON} font-size="${fs}" fill="${gul}" stroke="${bla}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke">${t}</text></g>`;
    A += rubrik('STRYK', 54, 25) + rubrik('TIPSET', 79, 25);
    A += [['VEM BLIR', 97], ['VECKANS', 108], ['MILJONÄR?', 119]].map(([t, y]) => `<text transform="translate(8 ${y}) skewX(-8)" ${ANTON} font-size="9.5" letter-spacing=".4" fill="${vit}">${t}</text>`).join('');
    // (stjärnan: 13 rätt)
    const scx = a.w * 0.75;
    const scy = 104;
    A += `<path d="${stjarna(scx + 1.5, scy + 2, 21, 15, 14)}" fill="#000" opacity=".3"/><path d="${stjarna(scx, scy, 21, 15, 14)}" fill="${gul}" stroke="${sol('#c8161c', 0.15)}" stroke-width=".7"/>`;
    A += `<g transform="rotate(-10 ${r1(scx)} ${scy})" text-anchor="middle"><text x="${r1(scx)}" y="${scy + 4}" ${SLAB} font-size="16" fill="${sol('#c8161c', 0.15)}">13</text><text x="${r1(scx)}" y="${scy + 12}" ${ANTON} font-size="6.4" letter-spacing=".6" fill="${bla}">RÄTT!</text></g>`;
    // (det blå bandet nertill, som står sig i solen)
    A += `<rect y="${r1(a.h - 22)}" width="${r1(a.w)}" height="1.6" fill="${gul}"/><rect y="${r1(a.h - 20.4)}" width="${r1(a.w)}" height="20.4" fill="${bla}"/>`;
    A += `<text x="${r1(a.w / 2)}" y="${r1(a.h - 9.5)}" text-anchor="middle" ${ANTON} font-size="8.5" letter-spacing="2.4" fill="${vit}">SVENSKA SPEL</text>`;
    A += `<text x="${r1(a.w / 2)}" y="${r1(a.h - 3)}" text-anchor="middle" ${FRAUN} font-size="5" fill="${vit}" opacity=".85">Spelstopp lördag 15.59</text>`;
    // (vecket, där den har legat vikt)
    A += `<path d="M0 ${r1(a.h * 0.47)} L${r1(a.w)} ${r1(a.h * 0.45)}" stroke="#fff" stroke-opacity=".22" stroke-width="1"/><path d="M0 ${r1(a.h * 0.47 + 0.9)} L${r1(a.w)} ${r1(a.h * 0.45 + 0.9)}" stroke="#000" stroke-opacity=".12" stroke-width=".8"/>`;

    // Triss och Lotto under, sida vid sida
    const ny = a.y + a.h + 5;
    const nh = sh - a.h - 12;
    const nw = (sw - 11) / 2;
    const b = { id: 'b', x: sx + 3.5, y: ny, w: nw, h: nh };
    let B = `<rect width="${r1(b.w)}" height="${r1(b.h)}" fill="url(#rf-triss)"/>`;
    B += `<path d="${stjarna(b.w - 9, 9, 6, 2.4, 4)}" fill="${gul}" opacity=".7"/><path d="${stjarna(8, b.h - 24, 4, 1.6, 4)}" fill="#fff" opacity=".5"/>`;
    B += `<text x="${r1(b.w / 2)}" y="21" text-anchor="middle" ${SLAB} font-size="15.5" fill="${sol('#f5c842', 0.12)}" stroke="#1a0f3a" stroke-width="1.4" paint-order="stroke">TRISS</text>`;
    B += `<text x="${r1(b.w / 2)}" y="31" text-anchor="middle" ${ANTON} font-size="7.2" letter-spacing=".5" fill="${vit}">SKRAPA &amp; VINN!</text>`;
    // (tre fält: två skrapade med en stjärna, det tredje silver med skrapmärken)
    [0, 1, 2].forEach((i) => {
      const fx = b.w / 2 + (i - 1) * 15;
      const fy = 44;
      if (i < 2) {
        B += `<circle cx="${r1(fx)}" cy="${fy}" r="6.4" fill="${vit}"/><path d="${stjarna(fx, fy, 4.6, 1.9, 5)}" fill="${sol('#e8361e', 0.1)}"/>`;
        B += `<circle cx="${r1(fx)}" cy="${fy}" r="6.4" fill="none" stroke="url(#rf-silver)" stroke-width="1.4" stroke-dasharray="3 2"/>`;
      } else {
        B += `<circle cx="${r1(fx)}" cy="${fy}" r="6.4" fill="url(#rf-silver)"/><path d="M${r1(fx - 3)} ${fy - 2} l5 3 M${r1(fx - 2)} ${fy + 2} l4 -2" stroke="#7a7a84" stroke-width=".7"/>`;
      }
    });
    B += `<text x="${r1(b.w / 2)}" y="${r1(b.h - 5)}" text-anchor="middle" ${FRAUN} font-size="5" fill="${vit}" opacity=".85">Tre lika – du vinner!</text>`;

    const c = { id: 'c', x: sx + 7.5 + nw, y: ny + 1.5, w: nw, h: nh - 1.5 };
    let C = `<rect width="${r1(c.w)}" height="${r1(c.h)}" fill="${sol('#f6efda', 0.1)}"/>`;
    C += `<rect width="${r1(c.w)}" height="18" fill="${sol('#d4201c', 0.24)}"/>`;
    C += `<text x="${r1(c.w / 2)}" y="14" text-anchor="middle" ${SLAB} font-size="12.5" fill="${vit}">LOTTO</text>`;
    [['#f2c230', 9], ['#2a6ac8', 28], ['#3a9a4a', 47]].forEach(([fg, kx]) => {
      C += `<circle cx="${kx}" cy="23.5" r="3" fill="${sol(fg, 0.2)}"/><circle cx="${kx - 0.9}" cy="22.6" r=".9" fill="#fff" opacity=".6"/>`;
    });
    C += `<text x="${r1(c.w / 2)}" y="37" text-anchor="middle" ${ANTON} font-size="9.5" letter-spacing=".8" fill="${bla}">JACKPOT</text>`;
    C += `<rect x="5" y="40" width="${r1(c.w - 10)}" height="17" fill="none" stroke="${bla}" stroke-width=".5" stroke-dasharray="1.5 1.2"/>`;
    // (för hand, med blå tuschpenna, och inringat med röd)
    C += `<text x="${r1(c.w / 2)}" y="53.5" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="14" fill="#1b2a9a" transform="rotate(-5 ${r1(c.w / 2)} 50)">25 milj!</text>`;
    C += `<path d="M${r1(c.w - 6)} 43 C${r1(c.w + 1)} 49 ${r1(c.w - 9)} 59.5 ${r1(c.w / 2)} 58.5 C8 58 1 51 8 44.5 C14 39.5 ${r1(c.w - 14)} 38.5 ${r1(c.w - 4)} 45" fill="none" stroke="#c8201c" stroke-width=".9" stroke-linecap="round" opacity=".8"/>`;
    C += `<text x="${r1(c.w / 2)}" y="${r1(c.h - 4)}" text-anchor="middle" ${FRAUN} font-size="5" fill="#3a3630">Dragning lördag</text>`;

    s += affisch(a, -1.4, A) + affisch(b, -2.2, B) + affisch(c, 2.6, C, true);

    // Ombudsdekalen på glaset under skivan: blå med gul text, solblekt och med en kant som har släppt
    const dx = FON.x + 8;
    const dy = sy + sh + 13;
    const dw = 128;
    let D = `<rect x="${r1(dx)}" y="${r1(dy)}" width="${dw}" height="17" rx="3" fill="${sol('#1d3b8f', 0.2)}"/>`;
    D += `<rect x="${r1(dx + 2)}" y="${r1(dy + 2)}" width="${dw - 4}" height="13" rx="2" fill="none" stroke="${gul}" stroke-width=".6" opacity=".8"/>`;
    D += `<text x="${r1(dx + dw / 2)}" y="${r1(dy + 11.8)}" text-anchor="middle" ${ANTON} font-size="8.4" letter-spacing="1.3" fill="${gul}">OMBUD FÖR SVENSKA SPEL</text>`;
    D += `<path d="M${r1(dx + dw - 6)} ${r1(dy)} h3 a3 3 0 0 1 3 3 v3 Z" fill="#e8dfc8" opacity=".55"/>`;
    s += `<g opacity="${r1(0.62 + 0.28 * L.dag)}">${D}</g>`;
    return s;
  }
  function neonSkylt() {
    const { x, y, w, h } = FON;
    const cx = x + w * 0.76;
    const cy = y + h * 0.17;
    // kedjorna från karmen, listen och transformatorn
    let s = `<path d="M${r1(cx - 68)} ${y} V${r1(cy - 38)} M${r1(cx + 68)} ${y} V${r1(cy - 38)}" stroke="#3a3a3a" stroke-width="2" stroke-dasharray="3 2"/><rect x="${r1(cx - 84)}" y="${r1(cy - 40)}" width="168" height="6" fill="#141414"/>`;
    const text = `<text x="${r1(cx)}" y="${r1(cy + 16)}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-weight="300" font-size="58">Tobak</text>`;
    s += `<g class="rf-neon"><g fill="none" stroke="#ff3a2a" stroke-width="10" opacity=".35" filter="url(#rf-neon-b)">${text}</g>`;
    s += `<g fill="none" stroke="#ff5a3c" stroke-width="3.4" stroke-linejoin="round">${text}</g><g fill="none" stroke="#ffd9c8" stroke-width="1.2">${text}</g></g>`;
    s += `<g class="rf-neon-av" fill="none" stroke="#5a2a24" stroke-width="3.4">${text}</g>`;
    return s;
  }

  // Glaset: himlen och gatan bakom en speglas på dagen och rummet syns svagare; på kvällen mest rummet.
  // Glaset sitter djupt i karmen (skugga upptill och till vänster), imma nertill när det är kallt ute (varmt
  // inne), droppar efter regn – små linser med mörk kant och en ljusprick – och några som har runnit och
  // lämnat ett spår, och frost i hörnen när det är kallare än −3°.
  function glaset(v, L, o, hus = false) {
    const ljus = inne(o, L);
    const spegel = (hus ? 0.55 : 1) * Math.min(0.62, 0.12 + 0.5 * L.dag) * (1 - 0.25 * ljus * (1 - L.dag));
    let s = `<defs><linearGradient id="rf-spegel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.sky[0]}"/><stop offset=".45" stop-color="${L.sky[2]}" stop-opacity=".75"/><stop offset=".62" stop-color="${tone('#5a5048', L)}" stop-opacity=".45"/><stop offset="1" stop-color="${tone('#3a3a3c', L)}" stop-opacity=".6"/></linearGradient>
      <linearGradient id="rf-glans" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
    for (const r of [FON, DORR]) {
      s += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="url(#rf-spegel)" opacity="${r1(spegel)}"/>`;
      s += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="url(#rf-glans)" opacity="${r1(0.3 + 0.7 * L.dag)}"/>`;
    }
    // husen mittemot: på kvällen deras tända fönster, svagt
    if (L.dag < 0.5) {
      const R = rng(5);
      let mot = '';
      for (let px = FON.x; px < FON.x + FON.w; px += 44) if (R() < L.tand * 1.6) mot += `<rect x="${px + 8}" y="${r1(FON.y + FON.h * 0.58 + R() * 30)}" width="16" height="20" fill="#ffd58a" opacity="${r1(0.22 * (1 - L.dag / 0.5))}"/>`;
      s += `<g filter="url(#rf-mjuk)">${mot}</g>`;
    }
    // gatlyktorna bakom en, på natten
    if (L.lampor) s += `<circle cx="${r1(DORR.x + DORR.w * 0.45)}" cy="${r1(DORR.y + DORR.h * 0.24)}" r="5" fill="#fff0cc" opacity=".22" filter="url(#rf-mjuk)"/>`;
    // imma, droppar och rännilar
    const regn = v.fall === 'regn' || v.fall === 'blandat';
    const RD = rng(17);
    const imma = v.temp < 14 ? Math.min(1, (14 - v.temp) / 10) * (regn ? 1 : 0.5) * (hus ? 0.6 : 1) : 0;
    const ik = mix('#c9d2d8', '#f0dcc0', 1 - L.dag);
    s += '<defs><linearGradient id="rf-g-topp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient><linearGradient id="rf-g-sida" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      `<linearGradient id="rf-imma" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${ik}" stop-opacity=".5"/><stop offset=".22" stop-color="${ik}" stop-opacity=".16"/><stop offset=".45" stop-color="${ik}" stop-opacity="0"/></linearGradient></defs>`;
    for (const r of [FON, DORR]) {
      if (imma > 0.02) s += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="url(#rf-imma)" opacity="${r1(imma)}"/>`;
      if (regn || v.blott) {
        const n = Math.round((regn ? 1 : 0.4) * r.w * r.h / 1500);
        for (let i = 0; i < n; i++) {
          const dx = r1(r.x + RD() * r.w);
          const dy = r.y + RD() * r.h;
          const rr = 1 + RD() * RD() * 3.6;
          s += `<circle cx="${dx}" cy="${r1(dy + 0.5)}" r="${r1(rr)}" fill="#120c06" opacity=".3"/><circle cx="${dx}" cy="${r1(dy)}" r="${r1(rr * 0.78)}" fill="#ffe7c4" opacity="${r1(0.1 + 0.12 * RD())}"/><ellipse cx="${dx}" cy="${r1(dy + rr * 0.42)}" rx="${r1(rr * 0.5)}" ry="${r1(rr * 0.24)}" fill="#fff3d8" opacity=".45"/><circle cx="${r1(dx - rr * 0.32)}" cy="${r1(dy - rr * 0.34)}" r="${r1(Math.max(0.5, rr * 0.22))}" fill="#fff" opacity=".8"/>`;
        }
        // (rännilarna: en droppe som har runnit och lämnat ett spår)
        const m = regn ? Math.max(2, Math.round(r.w / 40)) : 1;
        for (let j = 0; j < m; j++) {
          const x0 = r.x + 6 + RD() * (r.w - 12);
          const y0 = r.y + RD() * r.h * 0.55;
          const y1 = Math.min(r.y + r.h - 6, y0 + 50 + RD() * r.h * 0.6);
          const w = 1.2 + RD() * 1.6;
          let x = x0;
          let p = `M${r1(x)} ${r1(y0)}`;
          for (let y = y0 + 14; y < y1; y += 12 + RD() * 14) {
            const nx = x + (RD() - 0.5) * 4;
            p += ` Q${r1(x)} ${r1(y - 6)} ${r1(nx)} ${r1(y)}`;
            x = nx;
          }
          s += `<path d="${p}" fill="none" stroke="#120c06" stroke-opacity=".22" stroke-width="${r1(w + 1.4)}" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#fff1d6" stroke-opacity=".3" stroke-width="${r1(w * 0.6)}" stroke-linecap="round" transform="translate(-.5 0)"/>`;
          s += `<circle cx="${r1(x)}" cy="${r1(y1 + 1)}" r="${r1(w * 1.5 + 0.6)}" fill="#120c06" opacity=".3"/><circle cx="${r1(x)}" cy="${r1(y1)}" r="${r1(w * 1.3)}" fill="#ffe7c4" opacity=".2"/><circle cx="${r1(x - w * 0.4)}" cy="${r1(y1 - w * 0.4)}" r="${r1(w * 0.35)}" fill="#fff" opacity=".85"/>`;
        }
      }
      // (glaset sitter djupt i karmen)
      s += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="22" fill="url(#rf-g-topp)"/><rect x="${r.x}" y="${r.y}" width="12" height="${r.h}" fill="url(#rf-g-sida)"/>`;
    }
    // frosten kryper in från hörnen
    if (v.temp < -3) {
      const f = Math.min(1, (-3 - v.temp) / 10);
      s += '<defs><radialGradient id="rf-frost" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#eef6ff" stop-opacity=".5"/><stop offset=".6" stop-color="#eef6ff" stop-opacity=".15"/><stop offset="1" stop-color="#eef6ff" stop-opacity="0"/></radialGradient></defs>';
      for (const r of [FON, DORR]) for (const [cx, cy] of [[r.x, r.y + r.h], [r.x + r.w, r.y + r.h], [r.x, r.y], [r.x + r.w, r.y]]) s += `<circle cx="${cx}" cy="${cy}" r="${r1(70 * (0.5 + f))}" fill="url(#rf-frost)" opacity="${r1(0.4 + 0.4 * f)}"/>`;
    }
    return `<g clip-path="url(#rf-glas-k)">${s}</g>`;
  }

  // ---------- huset ----------

  // Fönstren på våningarna ovanför: mitten (cx), underkanten (yb) och om det är en fransk balkong.
  const FONSTREN = [[178, [-60, 690]], [-302, [330]], [-782, []]].flatMap(([yb, bal]) => [-420, -60, 330, 690, 1050].map((cx) => ({ cx, yb, balkong: bal.includes(cx) })));
  // Ett sådant fönster: karmen, bågarna med spröjs, blecket och balkongräcket. Det som är innanför glaset – rummen, de
  // som bor där, gardinerna och adventsljusen – ritas i en egen duk (rum-fasad-grannar.js, grannarna i rita); utan
  // den är glaset mörkt, med himlen i.
  // ett rinnmärke på putsen, smalare nedåt (toningen rf-rinn står i huset)
  const rinn = (x, y, w, h) => `<path d="M${r1(x - w / 2)} ${y} Q${r1(x - w * 0.3)} ${r1(y + h * 0.6)} ${r1(x - w * 0.08)} ${r1(y + h)} L${r1(x + w * 0.1)} ${r1(y + h * 0.9)} Q${r1(x + w * 0.3)} ${r1(y + h * 0.5)} ${r1(x + w / 2)} ${y} Z" fill="url(#rf-rinn)"/>`;
  function fonster(v, L, cx, yb, balkong) {
    const w = 190;
    const h = 330;
    const x = cx - w / 2;
    const y = yb - h;
    const omf = puts('#eadfca', '#17130f', L);
    let s = `<rect x="${x - 22}" y="${y - 26}" width="${w + 44}" height="${h + 40}" fill="${omf}"/><rect x="${x - 30}" y="${y - 40}" width="${w + 60}" height="16" fill="${omf}"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${mix(mix('#120e11', '#ffffff', 0.03), mix('#26303a', L.sky[1], 0.4), L.dag)}"/>`;
    if (L.dag > 0.2) s += `<path d="M${x} ${y} H${r1(x + w * 0.7)} L${x} ${r1(y + h * 0.6)} Z" fill="${L.sky[0]}" opacity="${r1(0.35 * L.dag)}"/>`;
    const RG = rng(Math.round(cx * 7 - yb * 3) + v.dag * 131 + v.manad * 17 + 7);
    // bågarna: mittpost, tvärpost och spröjs
    const fr = mix('#2a2622', mix('#f4efe4', '#a6abb2', 0.25 * L.m), L.dag);
    const tv = y + h * 0.32;
    s += `<g stroke="${fr}" fill="none"><rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" stroke-width="8"/><path d="M${cx} ${y} V${y + h} M${x} ${r1(tv)} H${x + w}" stroke-width="8"/><path d="M${x} ${r1(tv + (y + h - tv) / 2)} H${x + w}" stroke-width="4"/></g>`;
    // blecket, och snön på det
    s += `<rect x="${x - 26}" y="${yb}" width="${w + 52}" height="12" fill="${mix('#141418', '#d4cfc4', L.dag * (1 - 0.3 * L.m))}"/>`;
    // regnet har runnit av blecket i åratal: mörka märken under ändarna och några under mitten
    s += rinn(x - 22, yb + 12, 12 + RG() * 10, 90 + RG() * 120) + rinn(x + w + 22, yb + 12, 12 + RG() * 10, 90 + RG() * 120) + rinn(x + 20 + RG() * (w - 40), yb + 12, 6 + RG() * 8, 40 + RG() * 80);
    if (v.snotackt) s += `<path d="M${x - 26} ${yb + 1} q${r1((w + 52) / 2)} -12 ${w + 52} 0 Z" fill="${snoC(L)}"/>`;
    if (balkong) {
      const g = mix('#0c0e10', '#3a3e44', L.dag);
      let sp = '';
      for (let px = x - 12; px <= x + w + 12; px += 16) sp += `M${px} ${yb - 90} V${yb}`;
      s += `<g stroke="${g}" fill="none"><path d="${sp}" stroke-width="3"/><path d="M${x - 16} ${yb - 92} H${x + w + 16} M${x - 16} ${yb - 30} H${x + w + 16}" stroke-width="6"/></g>`;
      if (v.snotackt) s += `<rect x="${x - 18}" y="${yb - 98}" width="${w + 36}" height="6" rx="3" fill="${snoC(L)}"/>`;
    }
    return s;
  }

  // Porten till källaren (gymmet AK Tretton, rum-gym.js): en gammal husport som ingen har målat om på länge och som
  // man går förbi utan att ana att det finns något där nere (2026-12-31, användarens önskemål: "något slitnare",
  // "lite mer inkognito" och sedan "liiite för slitet"). Färgen är blekt och har släppt på några ställen, ned till
  // en äldre grön färg och träet, glaset är smutsigt och omfattningen har en fin spricka. På kvällen syns bara en
  // strimma ljus i springan och i titthålet. Allt står still.
  function porten(v, L, list) {
    const px = 60;
    const pw = 210;
    const pt = 340;
    const mx = px + pw / 2;
    const dn = (n, d) => mix(n, d, L.dag);
    const R = rng(97);
    const farg = dn('#0b0907', '#41332a');
    const mork = dn('#040302', '#1d1510');
    const kant = dn('#14100c', '#6a5849');
    const gron = dn('#13140f', '#5f6456');
    const tra = dn('#1d1812', '#85765f');
    const jarn = dn('#111112', '#6f7072');
    // en flaga: en kantig fläck, högre än bred (färgen släpper längs träets ådring)
    const flaga = (x, y, rx, ry) => {
      const n = 8 + Math.floor(R() * 4);
      let d = '';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const k = 0.5 + R() * 0.6;
        d += `${i ? 'L' : 'M'}${r1(x + Math.cos(a) * rx * k)} ${r1(y + Math.sin(a) * ry * k)}`;
      }
      return `${d}Z`;
    };
    let s = `<defs><clipPath id="rf-port-g"><path d="M${px + 12} ${pt + 92} Q${px + 12} ${pt + 14} ${mx} ${pt + 14} Q${px + pw - 12} ${pt + 14} ${px + pw - 12} ${pt + 92} Z"/></clipPath><clipPath id="rf-port-k"><path d="M${px} ${MARK} V${pt + 90} Q${px} ${pt} ${mx} ${pt} Q${px + pw} ${pt} ${px + pw} ${pt + 90} V${MARK} Z"/></clipPath></defs>`;

    // ---- omfattningen i sten: sot upptill, smuts nertill, en fin spricka från valvet
    s += `<rect x="${px - 26}" y="${pt - 30}" width="${pw + 52}" height="${MARK - pt + 30}" fill="${mix(list, '#6b6455', 0.3 * L.dag)}"/>`;
    s += `<rect x="${px - 26}" y="${MARK - 190}" width="${pw + 52}" height="190" fill="url(#rf-fukt)" opacity=".3"/>`;
    s += `<ellipse cx="${mx}" cy="${pt + 6}" rx="150" ry="56" fill="url(#rf-flack)" opacity=".2"/><ellipse cx="${px - 12}" cy="610" rx="22" ry="130" fill="url(#rf-flack)" opacity=".16"/><ellipse cx="${px + pw + 14}" cy="700" rx="20" ry="120" fill="url(#rf-flack)" opacity=".18"/>`;
    s += `<path d="M${px + pw - 22} ${pt + 34} l9 -13 l-3 -11 l12 -14 l4 -14 l9 -7" fill="none" stroke="#000" stroke-opacity=".32" stroke-width="1.4"/>`;

    // ---- portbladen
    s += `<g clip-path="url(#rf-port-k)"><rect x="${px}" y="${pt}" width="${pw}" height="${MARK - pt}" fill="${farg}"/>`;
    s += `<rect x="${mx}" y="${pt + 92}" width="${pw / 2}" height="${MARK - pt - 92}" fill="${dn('#0d0b09', '#4b3d33')}"/>`;
    // blekt av sol och regn nertill
    s += `<rect x="${px}" y="${MARK - 230}" width="${pw}" height="230" fill="url(#rf-port-blek)"/><defs><linearGradient id="rf-port-blek" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tra}" stop-opacity="0"/><stop offset="1" stop-color="${tra}" stop-opacity=".3"/></linearGradient></defs>`;
    // fyllningarna: nedsänkta, med skugga i överkanten och ljus i nederkanten
    const fyll = [[px + 16, pt + 116, 79, 160], [mx + 10, pt + 116, 79, 160], [px + 16, pt + 300, 79, 180], [mx + 10, pt + 300, 79, 180]];
    for (const [x, y, w, h] of fyll) {
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" opacity=".16"/><path d="M${x} ${y + h} V${y} H${x + w}" fill="none" stroke="${mork}" stroke-width="4"/><path d="M${x} ${y + h} H${x + w} V${y}" fill="none" stroke="${kant}" stroke-width="2.4" opacity=".75"/>`;
    }
    // torrsprickor längs ådringen
    let spr = '';
    for (let i = 0; i < 20; i++) spr += `M${r1(px + 4 + R() * (pw - 8))} ${r1(pt + 100 + R() * 360)} v${r1(16 + R() * 74)}`;
    s += `<path d="${spr}" stroke="${mork}" stroke-width="1" opacity=".45"/>`;
    // färgen som har släppt: den gröna färgen under, och träet där också den är borta
    let g1 = '';
    let g2 = '';
    const slapp = (n, x0, x1, y0, y1, a, b) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + R() * (x1 - x0);
        const y = y0 + R() * (y1 - y0);
        const rx = a * (0.4 + R());
        const ry = b * (0.4 + R());
        g1 += flaga(x, y, rx, ry);
        if (R() < 0.75) g2 += flaga(x + (R() - 0.5) * rx * 0.4, y + ry * 0.12, rx * 0.66, ry * 0.7);
      }
    };
    slapp(5, px + 6, px + pw - 6, MARK - 14, MARK - 3, 6, 6);
    slapp(3, px + 20, px + 90, pt + 280, pt + 288, 6, 3);
    slapp(3, mx - 7, mx - 2, pt + 330, MARK - 60, 2, 9);
    slapp(2, px + pw - 5, px + pw - 1, pt + 320, MARK - 80, 2, 11);
    slapp(2, px + 24, px + 88, MARK - 52, MARK - 44, 5, 5);
    s += `<path d="${g1}" fill="#000" opacity=".45" transform="translate(-1 -1.6)"/><path d="${g1}" fill="${gron}"/><path d="${g2}" fill="${tra}"/>`;
    // springan mellan bladen
    s += `<path d="M${mx} ${pt + 92} V${MARK}" stroke="#000" stroke-opacity=".6" stroke-width="3.4"/>`;
    if (L.lampor) s += `<path d="M${mx} ${pt + 300} V${MARK - 6} M${px + 20} ${MARK - 1.5} H${px + pw - 30}" stroke="#ffc873" stroke-width="1.6" opacity="${r1(0.75 * (1 - L.dag))}"/>`;
    // handtaget med långskylten, nött blankt; på det vänstra bladet bara hålet kvar. Titthålet.
    s += `<ellipse cx="${mx + 16}" cy="${pt + 292}" rx="26" ry="34" fill="url(#rf-flack)" opacity=".5"/>`;
    s += `<rect x="${mx + 10}" y="${pt + 262}" width="11" height="50" rx="2" fill="${dn('#141008', '#75633f')}"/><path d="M${mx + 15} ${pt + 280} h24 q4 0 4 5" fill="none" stroke="${dn('#1b160b', '#a8905a')}" stroke-width="5" stroke-linecap="round"/><circle cx="${mx + 15.5}" cy="${pt + 301}" r="2.6" fill="#050403"/>`;
    s += `<circle cx="${mx - 14}" cy="${pt + 286}" r="7" fill="${dn('#0f0c06', '#5e5136')}"/><circle cx="${mx - 14}" cy="${pt + 286}" r="3.2" fill="#040302"/>`;
    s += `<circle cx="${mx + 49}" cy="${pt + 178}" r="4.6" fill="${jarn}"/><circle cx="${mx + 49}" cy="${pt + 178}" r="2.4" fill="${L.lampor ? '#e0a850' : '#050505'}"/>`;

    // ---- överljuset: smutsigt glas
    const glas = `M${px + 12} ${pt + 92} Q${px + 12} ${pt + 14} ${mx} ${pt + 14} Q${px + pw - 12} ${pt + 14} ${px + pw - 12} ${pt + 92} Z`;
    s += `<path d="${glas}" fill="${L.lampor ? dn('#4a3518', '#5a4a30') : dn('#0c0d10', mix('#262a2e', L.sky[1], 0.25))}"/>`;
    s += `<g clip-path="url(#rf-port-g)"><rect x="${px}" y="${pt + 30}" width="${pw}" height="62" fill="url(#rf-fukt)" opacity=".5"/><ellipse cx="${mx - 40}" cy="${pt + 94}" rx="90" ry="40" fill="url(#rf-flack-l)" opacity="${r1(0.05 + 0.15 * L.dag)}"/><ellipse cx="${mx + 64}" cy="${pt + 94}" rx="80" ry="46" fill="url(#rf-flack-l)" opacity="${r1(0.05 + 0.2 * L.dag)}"/></g>`;
    s += `<path d="M${mx} ${pt + 14} V${pt + 92}" stroke="${farg}" stroke-width="6"/><path d="M${px} ${pt + 95} H${px + pw}" stroke="${farg}" stroke-width="9"/><path d="M${px} ${pt + 99.5} H${px + pw}" stroke="#000" stroke-opacity=".5" stroke-width="2"/><path d="${flaga(px + 150, pt + 96, 12, 2.6)}" fill="${gron}"/>`;
    s += '</g>';
    return s;
  }

  // Med huset ur bilderna (husBild): ljuset inifrån gymmet på kvällen, genom överljuset, springan mellan bladen, under dem
  // och i titthålet, och vattnet ur stupröret när det regnar.
  function portLjus(L) {
    if (!L.lampor) return '';
    const a = r1(0.75 * (1 - L.dag));
    return `<g opacity="${a}"><path d="M75 432 Q75 357 165 357 Q255 357 255 432 Z" fill="#c88a3e" opacity=".34"/><path d="M165 640 V${MARK - 9} M82 ${MARK - 8.5} H240" fill="none" stroke="#ffc873" stroke-width="1.6"/><circle cx="214" cy="518" r="2.4" fill="#e0a850"/></g>`;
  }
  function rorVatten(v, L) {
    if (v.fall !== 'regn' && v.fall !== 'blandat') return '';
    const rx = STUPROR;
    return `<g stroke="${L.dag > 0.5 ? '#e6eef8' : '#ffe8cc'}" stroke-linecap="round" fill="none"><path d="M${rx + 16} ${MARK - 26} q8 8 10 30" stroke-width="5" opacity=".3"/><path d="M${rx + 14} ${MARK - 24} q6 8 6 28" stroke-width="2" opacity=".5"/><path d="M${rx + 19} ${MARK - 26} q10 6 14 26" stroke-width="1.4" opacity=".4"/></g>`;
  }
  // Skylten över porten: en liten matt plåtskylt, nästan rakt upphängd, där det förr har suttit en större (det
  // blekare fältet och hålen efter skruvarna). Den lyser inte. Förslag B av tre; de andra var ljuslådan, gulnad,
  // och en kolhandlares gamla skylt.
  function gymSkylten(v, L) {
    const dn = (n, d) => mix(n, d, L.dag);
    const q = PORT.skylt;
    const cx = q.x + q.w / 2;
    const rost = dn('#1c0f08', '#80481f');
    const sno = v.snotackt ? snoC(L) : null;
    let s = `<rect x="${q.x + 4}" y="${q.y + 6}" width="${q.w - 8}" height="${q.h - 12}" fill="${dn('#1d1a15', '#e6ddc6')}" opacity=".22"/><rect x="${q.x + 4}" y="${q.y + 6}" width="${q.w - 8}" height="${q.h - 12}" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="1.6"/>`;
    for (const [x, y] of [[14, 14], [q.w - 14, 14], [14, q.h - 15], [q.w - 14, q.h - 15]]) s += `<circle cx="${q.x + x}" cy="${q.y + y}" r="2.2" fill="#0c0a08" opacity=".8"/>`;
    const w = 134;
    const h = 29;
    s += `<g transform="translate(${cx} ${q.y + q.h / 2}) rotate(-1.4)"><rect x="${-w / 2 + 2}" y="${-h / 2 + 3}" width="${w}" height="${h}" rx="2" fill="#000" opacity=".45"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2" fill="${dn('#4a463a', '#c4bda6')}"/><rect x="${-w / 2 + 3}" y="${-h / 2 + 3}" width="${w - 6}" height="${h - 6}" fill="none" stroke="${dn('#0c0b0a', '#3b3630')}" stroke-width="1.3" opacity=".8"/>` +
      `<text y="5.4" text-anchor="middle" font-family="Alfa Slab One, Georgia, serif" font-size="14.5" letter-spacing="1" fill="${dn('#0b0908', '#38302a')}" opacity=".88">AK TRETTON</text>` +
      `<path d="M${-w / 2} ${-h / 2} h9 l-4 3 l-1 4 l-4 1 Z M${w / 2} ${h / 2} h-13 l4 -4 l4 -1 l2 -5 l3 -1 Z" fill="${rost}"/>` +
      `<circle cx="${w / 2 - 6}" cy="${-h / 2 + 6}" r="1.9" fill="#1a120c"/><circle cx="${-w / 2 + 6}" cy="${-h / 2 + 7}" r="1.9" fill="#1a120c"/>${sno ? `<path d="M${-w / 2} ${-h / 2} q${w / 2} -7 ${w} 0 Z" fill="${sno}"/>` : ''}</g>`;
    s += rinn(cx + w / 2 - 12, q.y + q.h / 2 + 10, 7, 46);
    return s;
  }

  function huset(V, v, L, o) {
    const sno = v.snotackt ? snoC(L) : null;
    const lax = puts('#d9825b', '#160f0d', L);
    const ljusPuts = puts('#dacdb2', '#18150f', L);
    const list = puts('#e8dfcb', '#1c1913', L);
    const granit = puts('#6d6b67', '#0f0f10', L);
    const morkt = puts('#2a2b2c', '#08090a', L);
    let s = '';
    // den laxrosa putsen ovanför bottenvåningen och den ljusa bottenvåningen med sina fogar
    s += `<rect x="${VARLD.x0}" y="${VARLD.y0}" width="${HORN - VARLD.x0}" height="${232 - VARLD.y0}" fill="${lax}"/>`;
    // (lite varmare högt upp i låg sol)
    if (L.sol > 0.05 && L.guld > 0.05) s += `<rect x="${VARLD.x0}" y="${VARLD.y0}" width="${HORN - VARLD.x0}" height="${232 - VARLD.y0}" fill="#f0a46a" opacity="${r1(0.22 * L.guld * L.sol)}"/>`;
    s += `<rect x="${VARLD.x0}" y="232" width="${HORN - VARLD.x0}" height="${MARK - 232}" fill="${ljusPuts}"/>`;
    let fog = '';
    for (let y = 290; y < MARK - 40; y += 46) fog += `M${VARLD.x0} ${y} H${HORN}`;
    s += `<path d="${fog}" stroke="${mix(ljusPuts, '#000000', 0.18)}" stroke-width="3"/>`;
    // Putsen har levt: stora mjuka fläckar, mörkare och ljusare, och fukten nertill där regnet stänker upp
    // (mörkare när stenen är våt). Allt står still och ritas med resten av huset.
    s += '<defs><radialGradient id="rf-flack"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><radialGradient id="rf-flack-l"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="rf-rinn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".35" stop-color="#000" stop-opacity=".09"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="rf-fukt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient></defs>';
    const RP = rng(61);
    let fl = '';
    for (let i = 0; i < 44; i++) {
      const fx = r1(VARLD.x0 + 200 + RP() * (HORN - VARLD.x0 - 200));
      const fy = r1(VARLD.y0 + 300 + RP() * (MARK - VARLD.y0 - 300));
      const ljusF = RP() < 0.3;
      fl += `<ellipse cx="${fx}" cy="${fy}" rx="${r1(60 + RP() * 150)}" ry="${r1(40 + RP() * 110)}" fill="url(#rf-flack${ljusF ? '-l' : ''})" opacity="${r1((ljusF ? 0.05 : 0.08) + RP() * 0.06)}"/>`;
    }
    s += fl;
    const vat = (L.wet || v.blott) && !v.snotackt;
    s += `<rect x="${VARLD.x0}" y="${MARK - 110}" width="${HORN - VARLD.x0}" height="110" fill="url(#rf-fukt)" opacity="${vat ? 0.32 : 0.14}"/>`;
    // gesimsen mellan bottenvåningen och våningarna ovanför
    s += `<rect x="${VARLD.x0}" y="214" width="${HORN - VARLD.x0 + 10}" height="22" fill="${list}"/><rect x="${VARLD.x0}" y="236" width="${HORN - VARLD.x0}" height="12" fill="${mix(ljusPuts, '#000000', 0.25)}" opacity=".6"/>`;
    if (sno) s += `<path d="M${VARLD.x0} 216 H${HORN + 10}" stroke="${sno}" stroke-width="7" stroke-linecap="round"/>`;
    let rg = '';
    for (let x = VARLD.x0 + 20; x < HORN; x += 110 + RP() * 200) rg += rinn(x, 248, 6 + RP() * 10, 40 + RP() * 110);
    s += rg;
    // fönstren på våningarna ovanför (de syns i höga fönster)
    for (const { cx, yb, balkong } of FONSTREN) s += fonster(v, L, cx, yb, balkong);
    // hörnets kedjestenar
    let kedja = '';
    for (let y = VARLD.y0; y < 214; y += 64) kedja += `<rect x="${HORN - 52}" y="${y}" width="${(y / 64) % 2 ? 52 : 40}" height="58" fill="${list}"/>`;
    s += kedja + `<rect x="${HORN - 4}" y="${VARLD.y0}" width="4" height="${MARK - VARLD.y0}" fill="#000" opacity=".25"/>`;
    // sockeln, med en glans i överkanten när den är våt
    s += `<rect x="${VARLD.x0}" y="${MARK - 34}" width="${HORN - VARLD.x0}" height="34" fill="${granit}"/>`;
    if (vat) s += `<rect x="${VARLD.x0}" y="${MARK - 34}" width="${HORN - VARLD.x0}" height="2" fill="${mix('#ffffff', '#ffe2b0', 1 - L.dag)}" opacity="${r1(0.12 + 0.08 * (1 - L.dag))}"/>`;
    // Stupröret mellan fönstren, bredvid gatuskylten: fästen, en böj nertill och vatten som forsar ut när det
    // regnar (bäcken över trottoaren står i marken)
    const ror = mix('#0e0f0f', '#5b605c', L.dag);
    const rx = STUPROR;
    s += `<rect x="${rx - 7}" y="${VARLD.y0}" width="14" height="${MARK - 54 - VARLD.y0}" fill="${ror}"/><rect x="${rx - 7}" y="${VARLD.y0}" width="3" height="${MARK - 54 - VARLD.y0}" fill="${mix(ror, L.dag > 0.5 ? '#ffffff' : '#ffd9a0', 0.18)}"/>`;
    let fasten = '';
    for (let y = VARLD.y0 + 100; y < MARK - 60; y += 170) fasten += `<rect x="${rx - 10}" y="${y}" width="20" height="7" fill="${mix(ror, '#000000', 0.35)}"/>`;
    s += fasten + `<path d="M${rx - 7} ${MARK - 54} Q${rx - 7} ${MARK - 30} ${rx + 10} ${MARK - 22} L${rx + 18} ${MARK - 34} Q${rx + 7} ${MARK - 40} ${rx + 7} ${MARK - 54} Z" fill="${ror}"/><ellipse cx="${rx + 15}" cy="${MARK - 27}" rx="5" ry="8" transform="rotate(-35 ${rx + 15} ${MARK - 27})" fill="#060606"/>`;
    s += rorVatten(v, L);

    s += porten(v, L, list);

    // (barberarens stång längst till vänster snurrar, och är en egen ruta: .rf-barber i rita)
    // gatuskylten vid hörnet, fastskruvad på väggen bredvid stupröret
    // (på kvällen i sken av lampan bredvid: emaljen lyser upp, så att namnet går att läsa)
    const lyst = L.lampor ? 1 - L.dag : 0;
    const bla = mix(mix('#0a1020', '#1f4a8a', 0.2 + 0.8 * L.dag), '#2c4a7e', 0.6 * lyst);
    const vit = mix(mix('#3a3e48', '#f2f2ee', L.dag), '#d8d0bc', 0.7 * lyst);
    const gs = GATSKYLT;
    const gsMitt = gs.y + gs.h / 2;
    s += `<rect x="${gs.x}" y="${gs.y}" width="${gs.w}" height="${gs.h}" rx="3" fill="${bla}"/><rect x="${gs.x + 4}" y="${gs.y + 4}" width="${gs.w - 8}" height="${gs.h - 8}" rx="2" fill="none" stroke="${vit}" stroke-opacity="${r1(1 - 0.4 * lyst)}" stroke-width="1.6"/><text x="${gs.x + gs.w / 2}" y="${r1(gsMitt + 0.42 * gs.fs)}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="600" font-size="${gs.fs}" fill="${vit}">S:t Eriksgatan</text>`;
    s += `<g fill="${mix(bla, vit, 0.55)}">${[gs.x + 8.5, gs.x + gs.w - 8.5].map((x) => `<circle cx="${x}" cy="${gsMitt}" r="1.5"/>`).join('')}</g>`;

    // ---------- butiken ----------
    const ram = mix('#08090a', '#25292a', 0.2 + 0.8 * L.dag);
    const ramLjus = mix(ram, '#ffffff', 0.12);
    // karmen kring fönstret och dörren, med fönsterbänken av sten under fönstret
    const k = KARM;
    s += `<path fill-rule="evenodd" fill="${ram}" d="M${FON.x - k - 8} ${FON.y - k - 8} H${DORR.x + DORR.w + k + 8} V${MARK} H${DORR.x - k} V${FON.y + FON.h + k} H${FON.x - k - 8} Z M${FON.x} ${FON.y} h${FON.w} v${FON.h} h${-FON.w} Z M${DORR.x} ${DORR.y} h${DORR.w} v${DORR.h} h${-DORR.w} Z"/>`;
    s += `<path d="M${FON.x - 2} ${FON.y - 2} h${FON.w + 4} v${FON.h + 4} h${-FON.w - 4} Z M${DORR.x - 2} ${DORR.y - 2} h${DORR.w + 4} v${DORR.h + 4} h${-DORR.w - 4} Z" fill="none" stroke="${ramLjus}" stroke-width="2"/>`;
    // under fönstret: en bröstning av mörk polerad sten och blecket
    s += `<rect x="${FON.x - k - 8}" y="${FON.y + FON.h + k}" width="${FON.w + 2 * k + 16}" height="${MARK - FON.y - FON.h - k}" fill="${morkt}"/>`;
    s += `<rect x="${FON.x - k - 18}" y="${FON.y + FON.h + k - 2}" width="${FON.w + 2 * k + 36}" height="12" fill="${mix(granit, '#ffffff', 0.15)}"/>`;
    s += `<rect x="${FON.x + 16}" y="${FON.y + FON.h + k + 26}" width="${FON.w - 32}" height="${MARK - FON.y - FON.h - k - 56}" fill="none" stroke="${mix(morkt, '#ffffff', 0.08)}" stroke-width="2"/>`;
    if (sno) s += `<path d="M${FON.x - k - 18} ${FON.y + FON.h + k} q${r1((FON.w + 2 * k + 36) / 2)} -14 ${FON.w + 2 * k + 36} 0 Z" fill="${sno}"/>`;
    s += [0.12, 0.31, 0.47, 0.66, 0.84].map((f, i) => rinn(FON.x + FON.w * f, FON.y + FON.h + k + 10, 10, 60 + ((i * 37) % 40))).join('');
    // källarfönstret med galler, nere i bröstningen
    const kx = FON.x + 70;
    const ky = MARK - 62;
    s += `<rect x="${kx - 8}" y="${ky - 8}" width="156" height="58" fill="${mix(morkt, '#ffffff', 0.06)}"/><rect x="${kx}" y="${ky}" width="140" height="44" fill="#060606"/>`;
    s += `<g stroke="${mix('#141312', '#5a5650', L.dag)}" stroke-width="5">${[1, 2, 3, 4, 5, 6].map((i) => `<path d="M${kx + i * 20} ${ky} V${ky + 44}"/>`).join('')}<path d="M${kx} ${ky + 22} H${kx + 140}"/></g>`;
    // dörrens handtag och sparkplåten
    s += `<rect x="${DORR.x + 10}" y="${DORR.y + DORR.h * 0.48}" width="7" height="${r1(DORR.h * 0.2)}" rx="3.5" fill="${mix('#3a3c40', '#c8ccd0', L.dag * 0.8 + 0.1)}"/><rect x="${DORR.x}" y="${DORR.y + DORR.h - 34}" width="${DORR.w}" height="34" fill="${mix('#2a2c30', '#9aa0a6', L.dag * 0.8 + 0.1)}" opacity=".9"/>`;

    // skylten: MATCHFIXARNA i benvitt på mörkt, med en tunn guldlinje
    const sk = SKYLT;
    s += `<rect x="${sk.x}" y="${sk.y}" width="${sk.w}" height="${sk.h}" fill="${mix('#060606', '#151716', 0.3 + 0.7 * L.dag)}"/><rect x="${sk.x + 8}" y="${sk.y + 8}" width="${sk.w - 16}" height="${sk.h - 16}" fill="none" stroke="#c9a25a" stroke-opacity="${r1(0.35 + 0.4 * L.dag)}" stroke-width="2"/>`;
    s += `<rect x="${sk.x - 10}" y="${sk.y - 10}" width="${sk.w + 20}" height="12" fill="${mix('#060606', '#202322', L.dag)}"/>`;
    if (sno) s += `<path d="M${sk.x - 12} ${sk.y - 9} q${sk.w / 2 + 12} -16 ${sk.w + 24} 0 Z" fill="${sno}"/>`;
    // lamporna över skylten, på svanhalsar
    for (const [lx, m] of [[sk.x + sk.w * 0.2, 1], [sk.x + sk.w * 0.8, -1]]) {
      s += `<g transform="translate(${r1(lx)} 0) scale(${m} 1)"><path d="M0 ${sk.y - 4} V${sk.y - 70} q0 -24 26 -24 q30 0 30 36" fill="none" stroke="${mix('#050505', '#2a2c2e', L.dag)}" stroke-width="5"/><path d="M38 ${sk.y - 64} l18 0 l10 22 l-38 0 Z" fill="${mix('#050505', '#2a2c2e', L.dag)}"/>`;
      if (sno) s += `<path d="M38 ${sk.y - 66} q10 -8 18 0 Z" fill="${sno}"/>`;
      s += '</g>';
    }
    // lyktan vid porten
    s += `<path d="M330 330 h22 M341 330 v18" stroke="${mix('#050505', '#25282a', L.dag)}" stroke-width="4"/><path d="M326 348 h30 l-4 50 h-22 Z" fill="${L.lampor ? '#ffcf7a' : mix('#0c0c0e', '#4a4e54', L.dag)}"/><path d="M322 346 h38 l-8 -12 h-22 Z M326 398 h30 v6 h-30 Z" fill="${mix('#050505', '#25282a', L.dag)}"/>`;
    if (sno) s += '<path d="M324 336 q17 -10 34 0 Z" fill="#eef2f5" opacity=".9"/>';
    return s;
  }

  // Texten på skylten och guldet på dörren, för sig (text i en SVG ritas om när något i den ändras). Skyltens
  // bokstäver lyser i lampornas sken på kvällen.
  function texten(v, L, platt = true) {
    const sk = SKYLT;
    const ben = mix(mix('#5a554c', '#f3ead9', 0.15 + 0.85 * L.dag), '#f8e4bc', L.lampor ? 0.9 * (1 - L.dag) : 0);
    // (bokstäverna står ut från skylten: en skugga under, av lamporna på kvällen och solen på dagen)
    let s = platt ? `<text x="${sk.x + sk.w / 2 + 2}" y="${sk.y + 62}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="600" font-size="46" letter-spacing="13" fill="#000" opacity=".5">MATCHFIXARNA</text>` : '';
    if (platt) s += `<text x="${sk.x + sk.w / 2}" y="${sk.y + 57}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="600" font-size="46" letter-spacing="13" fill="${ben}">MATCHFIXARNA</text>`;
    if (platt) s += gymSkylten(v, L);
    // guldet på dörrens glas, rättvänt härifrån
    const d = DORR;
    const cx = d.x + d.w / 2;
    const y0 = d.y + 112;
    s += `<defs><path id="rf-dorrbage" d="M${d.x + 10} ${y0} Q${cx} ${y0 - 18} ${d.x + d.w - 10} ${y0}"/><linearGradient id="rf-guld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e2a8"/><stop offset=".5" stop-color="#d4a54e"/><stop offset="1" stop-color="#a4782c"/></linearGradient></defs>
      <g font-family="Fraunces, Georgia, serif" text-anchor="middle">
      <text font-style="italic" font-weight="700" font-size="17" fill="url(#rf-guld)" stroke="#3a2808" stroke-width=".6" paint-order="stroke"><textPath href="#rf-dorrbage" startOffset="50%">Matchfixarna</textPath></text>
      <line x1="${cx - 34}" y1="${y0 + 8}" x2="${cx + 34}" y2="${y0 + 8}" stroke="url(#rf-guld)" stroke-width="1"/>
      <text x="${cx}" y="${y0 + 21}" font-weight="700" font-size="8.4" letter-spacing="1.9" fill="url(#rf-guld)" stroke="#3a2808" stroke-width=".3" paint-order="stroke">TOBAK &amp; SPEL</text>
      <text x="${cx}" y="${y0 + 33}" font-style="italic" font-size="7.6" fill="#d8b46a" opacity=".9">Öppet till spelstoppet</text></g>`;
    // öppettiderna i guld nertill på dörrens glas, och klistermärkena i fönstrets nedre hörn: korten, tipset och
    // travet, lite blekta (med ljuset inne bakom sig på kvällen)
    const yt = d.y + d.h - 118;
    s += `<g font-family="Fraunces, Georgia, serif" text-anchor="middle" fill="#d8b46a" stroke="#3a2808" stroke-width=".25" paint-order="stroke" opacity=".9"><text x="${cx}" y="${yt}" font-size="7.6" font-weight="700" letter-spacing="1.4">ÖPPETTIDER</text><text x="${cx}" y="${yt + 12}" font-size="7.4" font-style="italic">Vardagar 7–22</text><text x="${cx}" y="${yt + 23}" font-size="7.4" font-style="italic">Lördag 9–22</text><text x="${cx}" y="${yt + 34}" font-size="7.4" font-style="italic">Söndag 10–21</text></g>`;
    let mx = FON.x + 8;
    const my = FON.y + FON.h - 30;
    let mk = '';
    for (const [bg, fg, txt] of [['#1a3a8a', '#f0c040', 'VISA'], ['#c8322a', '#f4eee0', 'EUROCARD'], ['#1f6a3a', '#f4eee0', 'TIPS · LOTTO'], ['#e8c440', '#1a1a1a', 'TRAV']]) {
      const w = r1(10 + txt.length * 5.2);
      mk += `<rect x="${r1(mx)}" y="${my}" width="${w}" height="22" rx="2" fill="${mix(bg, '#f4eee0', 0.18)}"/><text x="${r1(mx + w / 2)}" y="${my + 14.5}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="8.4" fill="${fg}">${txt}</text>`;
      mx += w + 5;
    }
    s += `<g opacity="${r1(0.42 + 0.3 * L.dag)}">${mk}</g>`;
    // skylten på sugproppen: ÖPPET i grönt på den här sidan (STÄNGT i rött inåt)
    const ox = d.x + d.w * 0.62;
    const oy = d.y + 18;
    s += `<g transform="rotate(-4 ${r1(ox)} ${oy})"><circle cx="${r1(ox)}" cy="${oy}" r="4" fill="#d8dde0" opacity=".7"/><path d="M${r1(ox)} ${oy} L${r1(ox - 24)} ${oy + 16} M${r1(ox)} ${oy} L${r1(ox + 24)} ${oy + 16}" stroke="#2a2a2a" stroke-width="1"/>
      <rect x="${r1(ox - 34)}" y="${oy + 16}" width="68" height="24" rx="2" fill="${mix('#3a3630', '#f4eee0', 0.3 + 0.7 * L.dag)}" stroke="#2a7040" stroke-width="2"/><text x="${r1(ox)}" y="${oy + 34}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="14" letter-spacing="1.5" fill="#2a7040">ÖPPET</text></g>`;
    return s;
  }

  // ---------- julen utanför ----------
  //
  // Till jul (2026-11-28; julpyntet inne, o.hogtid: 'jul' eller 'nyar') står en gran i en zinkhink med ett rött band
  // på trottoaren till höger om dörren, framför stupröret och så nära dörren att den syns också i en telefon, och en
  // girlang av granris hänger i bågar under skylten, med röda rosetter vid krokarna. Båda har en slinga varmvita
  // lampor som lyser på kvällen (kvallsljus), och snö på grenarna när det är snötäckt. Allt står still och ritas med
  // resten av fasaden, utan bilder och filter.
  const julUte = (o) => Boolean(o.hogtid && ['jul', 'nyar'].includes(o.hogtid()));
  // granen: x på fasaden, d meter ut från väggen, höjden (utan hinken) och bredden i meter
  const GRAN = { x: 1150, d: 0.22, h: 1.45, b: 0.78, hink: 0.3 };
  function granMatt() {
    const k = skala(GRAN.d);
    const mark = markY(GRAN.d);
    const cx = OGA_X + (GRAN.x - OGA_X) * k;
    const hink = GRAN.hink * M * k;
    const y0 = mark - hink + 4 * k;
    const H = GRAN.h * M * k;
    const W = GRAN.b * M * k;
    return { k, mark, cx, hink, y0, H, W };
  }
  // lamporna i granen: fyra varv i en slinga, nedifrån, inom granens form → [x, y]
  function granLampor() {
    const { cx, y0, H, W } = granMatt();
    const ut = [];
    for (let s = 0; s < 4; s++) {
      const ya = y0 - H * (0.1 + 0.21 * s);
      const yb = ya - H * 0.12;
      const n = 7 - s;
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        const y = ya + (yb - ya) * t + Math.sin(Math.PI * t) * H * 0.035;
        const w = (W / 2) * Math.max(0, 1 - (y0 - y) / H) * 0.86;
        ut.push([r1(cx - w + 2 * w * t), r1(y)]);
      }
    }
    return ut;
  }
  // girlangen under skylten: krokarna och bågarna
  const GIRL = { n: 4, s: 15 };
  function girlBana() {
    const sk = SKYLT;
    const y = sk.y + sk.h - 3;
    const krokar = Array.from({ length: GIRL.n + 1 }, (x, i) => [sk.x + 8 + ((sk.w - 16) * i) / GIRL.n, y]);
    let d = `M${r1(krokar[0][0])} ${y}`;
    for (let i = 0; i < GIRL.n; i++) d += ` Q${r1((krokar[i][0] + krokar[i + 1][0]) / 2)} ${y + 2 * GIRL.s} ${r1(krokar[i + 1][0])} ${y}`;
    return { krokar, d, y };
  }
  function girlLampor() {
    const { krokar, y } = girlBana();
    const ut = [];
    for (let i = 0; i < GIRL.n; i++) {
      const [x0] = krokar[i];
      const [x1] = krokar[i + 1];
      const n = Math.round((x1 - x0) / 15);
      for (let j = 1; j < n; j++) {
        const t = j / n;
        const sag = 2 * GIRL.s * 2 * t * (1 - t);
        ut.push([r1(x0 + (x1 - x0) * t), r1(y + sag + (j % 2 ? -4 : 4.5))]);
      }
    }
    return ut;
  }
  // runda prickar i en enda form (lamporna), r i världens enheter
  const prickar = (lista, r) => lista.map(([x, y]) => `M${r1(x - r)} ${y}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0`).join('');
  function julLjus(o) {
    return julUte(o) ? [...granLampor(), ...girlLampor()] : [];
  }
  function granen(v, L) {
    const sno = v.snotackt ? snoC(L) : null;
    const { k, mark, cx, hink, y0, H, W } = granMatt();
    const R = rng(77);
    const morkG = tone('#0f2a18', L, 0.06);
    const mellan = tone('#22512e', L, 0.08);
    const ljusG = tone('#3d7a45', L, 0.12);
    let s = `<defs><linearGradient id="rf-gran" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${morkG}"/><stop offset=".55" stop-color="${mellan}"/><stop offset="1" stop-color="${ljusG}"/></linearGradient>` +
      `<linearGradient id="rf-hink" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${tone('#6c7276', L)}"/><stop offset=".35" stop-color="${tone('#b9bfc2', L)}"/><stop offset=".7" stop-color="${tone('#878d91', L)}"/><stop offset="1" stop-color="${tone('#5a5f62', L)}"/></linearGradient></defs>`;
    // skuggan på stenen under hinken (och på väggen bakom, i sol)
    s += `<ellipse cx="${r1(cx + 6)}" cy="${r1(mark + 2)}" rx="${r1(hink * 0.85)}" ry="${r1(6 * k)}" fill="#000" opacity="${r1(0.22 + 0.2 * L.dag)}"/>`;
    if (L.sol > 0.05) s += `<path d="M${r1(cx - W * 0.2)} ${r1(y0)} L${r1(cx + W * 0.1)} ${r1(y0 - H)} L${r1(cx + W * 0.62)} ${r1(y0 - H * 0.1)} Z" fill="#000" opacity="${r1(0.08 * L.sol * L.dag)}"/>`;
    // stammen, och grenarna i sju våningar nedifrån: en kil med taggiga kanter som hänger ut i spetsarna, mörk
    // upptill där våningen ovanför skuggar (rf-gran), och ljusare åt höger
    s += `<rect x="${r1(cx - 4 * k)}" y="${r1(y0 - 22 * k)}" width="${r1(8 * k)}" height="${r1(26 * k)}" fill="${tone('#3a2618', L)}"/>`;
    const N = 7;
    let lager = '';
    for (let i = 0; i < N; i++) {
      const bas = y0 - 10 * k - (i / N) * H * 0.86;
      const topp = Math.max(y0 - H, bas - H * 0.3);
      const w = (W / 2) * (1 - (i / N) * 0.9);
      const hang = 9 * k * (1 - i / N * 0.6);
      const pts = [[cx, topp]];
      const tag = (x0, y0_, x1, y1, n, amp) => {
        for (let j = 1; j <= n; j++) {
          const t = j / n;
          const x = x0 + (x1 - x0) * t;
          const y = y0_ + (y1 - y0_) * t;
          const ut = j % 2 ? amp * (0.6 + 0.6 * R()) : -amp * 0.3;
          pts.push([x - ut * 0.5 * Math.sign(x1 - x0 || 1), y + ut * 0.6]);
        }
      };
      tag(cx, topp, cx - w, bas + hang, 7, 5 * k);
      tag(cx - w, bas + hang, cx + w, bas + hang, Math.max(6, Math.round(w / (5 * k))), 5 * k);
      // (botten: mitten lite högre än spetsarna)
      for (const p of pts.slice(-Math.max(6, Math.round(w / (5 * k))))) p[1] -= Math.sin(Math.PI * (p[0] - cx + w) / (2 * w)) * hang * 0.8;
      tag(cx + w, bas + hang, cx, topp, 7, 5 * k);
      const d = `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L')} Z`;
      lager += `<path d="${d}" fill="url(#rf-gran)"/>`;
      // (ljuset från vänster uppifrån: den högra halvan lite mörkare)
      lager += `<path d="M${r1(cx)} ${r1(topp)} L${r1(cx + w)} ${r1(bas + hang * 0.4)} L${r1(cx + w * 0.2)} ${r1(bas)} Z" fill="#000" opacity=".16"/>`;
      if (sno) {
        // (snö på grenarna: små klumpar längs våningens ovansida, mest till vänster)
        for (let j = 0; j < 4; j++) {
          const t = 0.14 + j * 0.22 + R() * 0.05;
          const x = cx - w * 0.8 + 1.6 * w * t;
          const y = topp + (bas + hang * 0.5 - topp) * (Math.abs(x - cx) / w) + 1.5 * k;
          lager += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(Math.min(w * 0.16, (3 + 2 * R()) * k))}" ry="${r1(1.4 * k)}" fill="${sno}" opacity=".85" transform="rotate(${r1((x < cx ? -1 : 1) * 22)} ${r1(x)} ${r1(y)})"/>`;
        }
      }
    }
    s += lager;
    // lamporna (lyser på kvällen: kvallsljus) och sladden mellan dem
    const lampor = granLampor();
    s += `<path d="M${lampor.map(([x, y]) => `${x} ${y}`).join(' L')}" fill="none" stroke="${tone('#1a2a1a', L)}" stroke-width="${r1(0.8 * k)}" opacity=".7"/>`;
    s += `<path d="${prickar(lampor, r1(2.2 * k))}" fill="${mix('#d9d0b4', '#fff3c4', 1 - L.dag)}"/>`;
    // hinken i zink, med två räfflor och öronen för handtaget, och ett rött band med rosett
    const hb = hink * 1.15;
    const ht = y0 - 4 * k;
    s += `<path d="M${r1(cx - hb / 2)} ${r1(ht)} H${r1(cx + hb / 2)} L${r1(cx + hb * 0.42)} ${r1(mark)} H${r1(cx - hb * 0.42)} Z" fill="url(#rf-hink)"/>`;
    s += `<rect x="${r1(cx - hb / 2 - 2 * k)}" y="${r1(ht - 3 * k)}" width="${r1(hb + 4 * k)}" height="${r1(5 * k)}" rx="${r1(2 * k)}" fill="${tone('#a4aaad', L)}"/>`;
    for (const f of [0.3, 0.72]) {
      const y = ht + (mark - ht) * f;
      const b = hb / 2 - (hb / 2 - hb * 0.42) * f;
      s += `<path d="M${r1(cx - b)} ${r1(y)} H${r1(cx + b)}" stroke="${tone('#5e6468', L)}" stroke-width="${r1(1.6 * k)}"/>`;
    }
    const by = ht + (mark - ht) * 0.5;
    const bb = hb / 2 - (hb / 2 - hb * 0.42) * 0.5;
    const rod = tone('#a3121c', L, 0.12);
    s += `<rect x="${r1(cx - bb)}" y="${r1(by - 4 * k)}" width="${r1(2 * bb)}" height="${r1(8 * k)}" fill="${rod}"/>`;
    s += `<g fill="${rod}" stroke="${tone('#5e0a10', L)}" stroke-width="${r1(0.6 * k)}"><ellipse cx="${r1(cx - 7 * k)}" cy="${r1(by - 2 * k)}" rx="${r1(7 * k)}" ry="${r1(4.5 * k)}" transform="rotate(-18 ${r1(cx - 7 * k)} ${r1(by - 2 * k)})"/><ellipse cx="${r1(cx + 7 * k)}" cy="${r1(by - 2 * k)}" rx="${r1(7 * k)}" ry="${r1(4.5 * k)}" transform="rotate(18 ${r1(cx + 7 * k)} ${r1(by - 2 * k)})"/>` +
      `<path d="M${r1(cx - 2 * k)} ${r1(by)} l${r1(-6 * k)} ${r1(16 * k)} l${r1(4 * k)} ${r1(-1 * k)} Z M${r1(cx + 2 * k)} ${r1(by)} l${r1(6 * k)} ${r1(15 * k)} l${r1(-4 * k)} ${r1(-1 * k)} Z"/><circle cx="${r1(cx)}" cy="${r1(by - 1 * k)}" r="${r1(3.2 * k)}"/></g>`;
    for (const sx of [-1, 1]) s += `<circle cx="${r1(cx + sx * (hb / 2 - 3 * k))}" cy="${r1(ht + 8 * k)}" r="${r1(2.4 * k)}" fill="${tone('#4e5356', L)}"/>`;
    return s;
  }
  function girlangen(v, L) {
    const sno = v.snotackt ? snoC(L) : null;
    const { krokar, d } = girlBana();
    let s = `<g fill="none" stroke-linecap="round">` +
      `<path d="${d}" stroke="${tone('#10281a', L, 0.06)}" stroke-width="11"/>` +
      `<path d="${d}" stroke="${tone('#24552f', L, 0.1)}" stroke-width="17" stroke-dasharray="1.4 2.6"/>` +
      `<path d="${d}" stroke="${tone('#3f7d46', L, 0.14)}" stroke-width="13" stroke-dasharray="1 4.4" stroke-dashoffset="2"/>` +
      `<path d="${d}" stroke="#000" stroke-width="5" opacity=".18" transform="translate(0 4)"/>` +
      (sno ? `<path d="${d}" stroke="${sno}" stroke-width="3" stroke-dasharray="14 9 6 12" transform="translate(0 -5)" opacity=".85"/>` : '') +
      '</g>';
    const lampor = girlLampor();
    s += `<path d="${prickar(lampor, 2)}" fill="${mix('#d9d0b4', '#fff3c4', 1 - L.dag)}"/>`;
    // rosetterna vid krokarna
    const rod = tone('#a3121c', L, 0.12);
    const kant = tone('#5e0a10', L);
    for (const [x, y] of krokar) {
      s += `<g fill="${rod}" stroke="${kant}" stroke-width=".7"><ellipse cx="${r1(x - 7)}" cy="${y - 1}" rx="7.5" ry="4.6" transform="rotate(-16 ${r1(x - 7)} ${y - 1})"/><ellipse cx="${r1(x + 7)}" cy="${y - 1}" rx="7.5" ry="4.6" transform="rotate(16 ${r1(x + 7)} ${y - 1})"/>` +
        `<path d="M${r1(x - 2)} ${y + 2} l-5 17 l4 -1.5 Z M${r1(x + 2)} ${y + 2} l6 16 l-4 -1 Z"/><circle cx="${r1(x)}" cy="${y}" r="3.4"/></g>`;
    }
    return s;
  }

  // Ljuset. På dagen skuggor under gesimsen, skylten och svanhalsarna och i porten, så att fasaden får djup.
  // På kvällen är bottenvåningen och trottoaren mörkare (en mask med mjuka hål där något lyser) och ljuset
  // skarpt: käglor från svanhalsarna ned över skylten, en liten gloria kring lyktorna, rummets sken på
  // väggen och trottoaren och, när stenen är våt, ränder av ljus under det som lyser (neonen röd). Uppåt
  // mörknar det, så att blicken stannar vid affären. Inga filter: mjuka kanter med toningar och käglor i
  // lager på lager, så att det ritas lika fort i telefonen.
  function kvallsljus(V, v, L, o, hus = false) {
    const mork = 1 - L.dag;
    const ljus = inne(o, L);
    const sk = SKYLT;
    const lampX = [sk.x + sk.w * 0.2 + 47, sk.x + sk.w * 0.8 - 47];
    let d = '<defs><radialGradient id="rf-glod" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2d2" stop-opacity=".95"/><stop offset=".25" stop-color="#ffd08a" stop-opacity=".45"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="rf-hol" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';
    let s = '';
    // ---- dagen
    const skugga = L.dag * (0.22 + 0.4 * L.sol * (1 - 0.6 * L.m));
    if (skugga > 0.02 && !hus) {
      d += '<linearGradient id="rf-s-ned" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="rf-s-hog" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>';
      const px = 60;
      const pw = 210;
      const pt = 340;
      const valv = (dx, dy) => `M${px + dx} ${MARK} V${pt + 90 + dy} Q${px + dx} ${pt + dy} ${px + pw / 2 + dx} ${pt + dy} Q${px + pw + dx} ${pt + dy} ${px + pw + dx} ${pt + 90 + dy} V${MARK} Z`;
      d += `<clipPath id="rf-s-port"><path d="${valv(0, 0)}"/></clipPath>`;
      let sh = `<rect x="${VARLD.x0}" y="236" width="${HORN - VARLD.x0}" height="34" fill="url(#rf-s-ned)"/>`;
      // stupröret står ut från väggen och kastar en smal skugga; gatuskylten ligger an och kastar nästan ingen
      const gs = GATSKYLT;
      sh += `<rect x="${STUPROR + 7}" y="${VARLD.y0}" width="5" height="${MARK - 54 - VARLD.y0}" fill="#000" opacity=".4"/>`;
      sh += `<path fill-rule="evenodd" d="M${gs.x + 2} ${gs.y + 3} h${gs.w} v${gs.h} h${-gs.w} Z M${gs.x} ${gs.y} h${gs.w} v${gs.h} h${-gs.w} Z" fill="#000" opacity=".5"/>`;
      sh += `<rect x="${sk.x + 16}" y="${sk.y + sk.h}" width="${sk.w}" height="40" fill="url(#rf-s-ned)"/><rect x="${sk.x + sk.w}" y="${sk.y + 10}" width="18" height="${sk.h}" fill="url(#rf-s-hog)"/>`;
      sh += `<rect x="${sk.x + 6}" y="${MARK - 34}" width="${HORN - sk.x}" height="10" fill="#000" opacity=".35"/>`;
      for (const [lx, m] of [[sk.x + sk.w * 0.2, 1], [sk.x + sk.w * 0.8, -1]]) sh += `<g transform="translate(${r1(lx + 10)} 16) scale(${m} 1)" opacity=".38"><path d="M0 ${sk.y - 4} V${sk.y - 70} q0 -24 26 -24 q30 0 30 36" fill="none" stroke="#000" stroke-width="5"/><path d="M38 ${sk.y - 64} l18 0 l10 22 l-38 0 Z" fill="#000"/></g>`;
      sh += `<g clip-path="url(#rf-s-port)"><path fill-rule="evenodd" d="${valv(0, 0)} ${valv(18, 16)}" fill="#000"/></g>`;
      sh += '<path d="M341 361 h30 l-4 50 h-22 Z" fill="#000" opacity=".6"/>';
      s += `<g opacity="${r1(skugga)}">${sh}</g>`;
    }
    if (mork < 0.04 || L.dag > 0.75) return `${d}</defs>${s}`;
    // ---- kvällen: mörkret över bottenvåningen och trottoaren, utom där något lyser
    const hal = [[FON.x + FON.w / 2, FON.y + FON.h / 2, FON.w * 0.78, FON.h * 0.95], [DORR.x + DORR.w / 2, DORR.y + DORR.h / 2, DORR.w * 1.2, DORR.h * 0.7]];
    for (const lx of lampX) hal.push([lx, sk.y + 30, 230, 130]);
    if (L.lampor) hal.push([GATSKYLT.x + GATSKYLT.w / 2, GATSKYLT.y + GATSKYLT.h / 2, 120, 48]);
    if (L.lampor) hal.push([341, 380, 150, 160], [1720, MARK + 30, 330, 120]);
    hal.push([FON.x + FON.w / 2 + 40, MARK + 50, 520, 120]);
    // (granen vid dörren i sina lampors sken)
    if (julUte(o)) {
      const g = granMatt();
      hal.push([g.cx, g.y0 - g.H * 0.45, g.W * 0.95, g.H * 0.75]);
    }
    d += `<mask id="rf-mork-m" maskUnits="userSpaceOnUse" x="${VARLD.x0}" y="${VARLD.y0}" width="${VARLD.x1 - VARLD.x0}" height="${VARLD.y1 - VARLD.y0}"><rect x="${VARLD.x0}" y="${VARLD.y0}" width="${VARLD.x1 - VARLD.x0}" height="${VARLD.y1 - VARLD.y0}" fill="#fff"/>` +
      hal.map(([cx, cy, rx, ry]) => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="url(#rf-hol)"/>`).join('') +
      `<rect x="${FON.x}" y="${FON.y}" width="${FON.w}" height="${FON.h}" fill="#000"/><rect x="${DORR.x}" y="${DORR.y}" width="${DORR.w}" height="${DORR.h}" fill="#000"/></mask>` +
      '<linearGradient id="rf-mork" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="300"><stop offset="0" stop-color="#05060a" stop-opacity="0"/><stop offset="1" stop-color="#05060a"/></linearGradient>' +
      `<linearGradient id="rf-upp" gradientUnits="userSpaceOnUse" x1="0" y1="${V.y}" x2="0" y2="250"><stop offset="0" stop-color="#05060a" stop-opacity=".75"/><stop offset="1" stop-color="#05060a" stop-opacity="0"/></linearGradient>`;
    if (!hus) s += `<path d="M${VARLD.x0} 150 H${HORN} V${MARK} H${VARLD.x1} V${VARLD.y1} H${VARLD.x0} Z" fill="url(#rf-mork)" opacity="${r1(0.62 * mork)}" mask="url(#rf-mork-m)"/>`;
    if (!hus) s += `<rect x="${VARLD.x0}" y="${V.y}" width="${VARLD.x1 - VARLD.x0}" height="${r1(250 - V.y)}" fill="url(#rf-upp)" opacity="${r1(mork)}"/>`;
    // rummet lyser ut på väggen kring fönstret, svagt, och neonens röda sken på karmen över fönstret
    s += `<ellipse cx="${FON.x + FON.w / 2}" cy="${FON.y + FON.h / 2}" rx="${FON.w * 0.7}" ry="${FON.h * 0.82}" fill="url(#rf-glod)" opacity="${r1(0.16 * mork * (0.4 + 0.6 * ljus))}"/>`;
    d += '<radialGradient id="rf-rott" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff4a30" stop-opacity=".7"/><stop offset="1" stop-color="#ff4a30" stop-opacity="0"/></radialGradient>';
    s += `<ellipse class="rf-neon" cx="${r1(FON.x + FON.w * 0.76)}" cy="${FON.y + 4}" rx="170" ry="46" fill="url(#rf-rott)" opacity="${r1(0.45 * mork)}"/>`;
    // (en kägla: samma toning i tre allt bredare lager, så att kanterna blir mjuka)
    const kagla = (id, x, y0, y1, smal, breda, a) => breda.map((b, i) => `<path d="M${r1(x - smal)} ${y0} L${r1(x + smal)} ${y0} L${r1(x + b)} ${y1} L${r1(x - b)} ${y1} Z" fill="url(#${id})" opacity="${r1(a * [0.5, 0.35, 0.22][i])}"/>`).join('');
    if (L.lampor) {
      // svanhalsarnas käglor ned över skylten
      lampX.forEach((lx, i) => {
        d += `<radialGradient id="rf-kon${i}" gradientUnits="userSpaceOnUse" cx="${r1(lx)}" cy="256" r="210"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".9"/><stop offset=".45" stop-color="#ffc47e" stop-opacity=".32"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>`;
        s += kagla(`rf-kon${i}`, lx, 254, 432, 10, [110, 150, 195], mork * (hus ? 0.28 : 1));
        s += `<ellipse cx="${r1(lx)}" cy="258" rx="46" ry="15" fill="url(#rf-glod)" opacity="${r1(0.9 * mork)}"/><ellipse cx="${r1(lx)}" cy="255" rx="15" ry="4" fill="#fffaf0" opacity="${r1(mork)}"/>`;
      });
      // lyktan vid porten: en liten gloria och ljuset på väggen under
      s += `<ellipse cx="341" cy="440" rx="80" ry="120" fill="url(#rf-glod)" opacity="${r1(0.22 * mork)}"/><circle cx="341" cy="374" r="62" fill="url(#rf-glod)" opacity="${r1(0.75 * mork)}"/><path d="M330 352 h22 l-3 40 h-16 Z" fill="#fff4dc" opacity="${r1(0.8 * mork)}"/>`;
      // gatlyktan på bron: en skarp kärna, en mindre gloria och ljuset ned mot trottoaren
      d += `<radialGradient id="rf-gat" gradientUnits="userSpaceOnUse" cx="1720" cy="${LYKTA + 10}" r="${r1(MARK - LYKTA)}"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".35"/><stop offset=".5" stop-color="#ffc47e" stop-opacity=".09"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>`;
      s += kagla('rf-gat', 1720, LYKTA + 14, MARK + 30, 24, [170, 250, 330], 0.3 * mork);
      s += `<circle cx="1720" cy="${LYKTA + 16}" r="${r1(120 * (1 + 0.6 * L.dimma))}" fill="url(#rf-glod)" opacity="${r1(0.8 * mork)}"/><ellipse cx="1720" cy="${LYKTA + 22}" rx="20" ry="7" fill="#fffaf0" opacity="${r1(mork)}"/>`;
      s += `<ellipse cx="1720" cy="${MARK + 34}" rx="300" ry="44" fill="url(#rf-glod)" opacity="${r1(0.3 * mork)}"/>`;
    }
    // julens lampor: en liten gloria och en ljus kärna (granen och girlangen, julUte)
    const jl = julLjus(o);
    if (jl.length) s += `<g opacity="${r1(mork)}">${jl.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#rf-glod)" opacity=".75"/>`).join('')}<path d="${prickar(jl, 1.7)}" fill="#fff8e6"/></g>`;
    // rummets ljus ut på trottoaren, mjukt och kort
    d += '<radialGradient id="rf-pol" cx=".5" cy="0" r=".5"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".75"/><stop offset=".6" stop-color="#ffcf8a" stop-opacity=".2"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>';
    const pol = 0.42 * mork * (0.35 + 0.65 * ljus);
    s += `<rect x="${FON.x - 120}" y="${MARK}" width="${FON.w + 240}" height="${r1(2 * (markY(1.8) - MARK))}" fill="url(#rf-pol)" opacity="${r1(pol)}"/><rect x="${DORR.x - 60}" y="${MARK}" width="${DORR.w + 120}" height="${r1(2 * (markY(1.8) - MARK))}" fill="url(#rf-pol)" opacity="${r1(pol)}"/>`;
    // den våta stenen: ränder av ljus under det som lyser
    if ((L.wet || v.blott) && !v.snotackt) {
      const grad = (id, c) => `<radialGradient id="${id}" cx=".5" cy="0" r="1"><stop offset="0" stop-color="${c}"/><stop offset=".22" stop-color="${c}" stop-opacity=".5"/><stop offset=".5" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
      d += grad('rf-r-v', '#ffcf8a') + grad('rf-r-r', '#ff5a3c') + grad('rf-r-l', '#ffe2b0');
      const RV = rng(41);
      let st = '';
      const rand = (x0, x1, id, a, l0, l1, t0 = 6, t1 = 16, glapp = 26) => {
        for (let x = x0 + RV() * 10; x < x1; x += t0 * 0.6 + RV() * glapp) {
          const w = t0 + RV() * (t1 - t0);
          const l = l0 + RV() * (l1 - l0);
          st += `<rect x="${r1(x - w / 2)}" y="${MARK + 1}" width="${r1(w)}" height="${r1(2 * l)}" fill="url(#${id})" opacity="${r1((hus ? 0.5 : 1) * a * (0.45 + RV() * 0.55))}"/>`;
        }
      };
      rand(FON.x + 6, FON.x + FON.w - 8, 'rf-r-v', 0.55 * (0.4 + 0.6 * ljus), 40, 150);
      rand(DORR.x + 6, DORR.x + DORR.w - 8, 'rf-r-v', 0.5 * (0.4 + 0.6 * ljus), 60, 170);
      rand(FON.x + FON.w * 0.76 - 70, FON.x + FON.w * 0.76 + 70, 'rf-r-r', 0.8, 140, 260, 8, 18, 12);
      if (L.lampor) {
        for (const lx of lampX) rand(lx - 26, lx + 26, 'rf-r-l', 0.6, 80, 200, 6, 12, 12);
        rand(318, 364, 'rf-r-l', 0.7, 90, 220, 6, 12, 10);
        rand(1690, 1750, 'rf-r-l', 0.85, 200, 360, 7, 14, 10);
      }
      s += `<g class="rf-randerna" opacity="${r1(mork)}">${st}</g>`;
    }
    return `${d}</defs>${s}`;
  }

  // ---------- bron ----------

  const LYKTA = -40;
  function bron(V, v, L) {
    const sno = v.snotackt ? snoC(L) : null;
    const gron = mix('#0d1114', mix('#3f7d55', '#6a8a78', 0.3 * L.m), 0.12 + 0.88 * L.dag);
    const granit = puts('#a7a39b', '#121316', L);
    let s = '';
    // räcket: över- och underliggare, en mittre, spjälor och stolpar
    let sp = '';
    for (let x = 1330; x < VARLD.x1; x += 24) sp += `M${x} ${RACKE + 8} V${MARK - 10}`;
    let st = '';
    for (let x = 1500; x < VARLD.x1; x += 360) st += `<rect x="${x - 7}" y="${RACKE - 8}" width="14" height="${MARK - RACKE + 8}"/>`;
    s += `<g fill="${gron}" stroke="${gron}"><path d="${sp}" stroke-width="4" fill="none"/><path d="M1310 ${RACKE + 4} H${VARLD.x1} M1310 ${MARK - 14} H${VARLD.x1}" stroke-width="12" fill="none"/><path d="M1310 ${r1((RACKE + MARK) / 2)} H${VARLD.x1}" stroke-width="5" fill="none"/>${st}</g>`;
    if (sno) s += `<path d="M1310 ${RACKE - 3} H${VARLD.x1}" stroke="${sno}" stroke-width="8" stroke-linecap="round"/>`;
    // stenpelaren där räcket börjar
    s += `<rect x="${HORN + 12}" y="${RACKE - 70}" width="58" height="${MARK - RACKE + 70}" fill="${granit}"/><rect x="${HORN + 4}" y="${RACKE - 84}" width="74" height="16" fill="${mix(granit, '#000000', 0.18)}"/>`;
    if (sno) s += `<rect x="${HORN + 4}" y="${RACKE - 92}" width="74" height="10" rx="5" fill="${sno}"/>`;
    // gatlyktan på bron
    const st2 = mix('#0d0f12', '#3a4a44', L.dag);
    s += `<rect x="1712" y="${LYKTA}" width="16" height="${MARK - LYKTA}" fill="${st2}"/><rect x="1704" y="${MARK - 60}" width="32" height="60" fill="${st2}"/><path d="M1694 ${LYKTA + 6} h52 l-10 -46 h-32 Z" fill="${st2}"/><path d="M1700 ${LYKTA + 6} h40 l-8 26 h-24 Z" fill="${L.lampor ? '#ffe2b0' : mix('#1a1c20', '#b8bec4', L.dag)}"/>`;
    if (sno) s += `<path d="M1702 ${LYKTA - 42} h36 q-18 -12 -36 0 Z" fill="${sno}"/>`;
    // stolpen med parkeringsförbudet och en cykel mot räcket (inte i snön)
    const syn = (c) => mix('#0b0c10', c, 0.15 + 0.85 * L.dag);
    s += `<rect x="1384" y="${RACKE - 170}" width="8" height="${MARK - RACKE + 170}" fill="${syn('#4a4e54')}"/>
      <circle cx="1388" cy="${RACKE - 136}" r="30" fill="${syn('#2a5aa8')}" stroke="${syn('#c8322a')}" stroke-width="7"/><path d="M1368 ${RACKE - 156} L1408 ${RACKE - 116}" stroke="${syn('#c8322a')}" stroke-width="6"/>`;
    if (!v.snotackt) {
      const c = syn('#2b2f36');
      const by = MARK - 48;
      s += `<g fill="none" stroke="${c}" stroke-width="5"><circle cx="1480" cy="${by}" r="46"/><circle cx="1620" cy="${by}" r="46"/><path d="M1480 ${by} L1532 ${by} L1508 ${by - 64} M1532 ${by} L1596 ${by - 64} L1508 ${by - 64} M1596 ${by - 64} L1620 ${by} M1596 ${by - 64} L1600 ${by - 92} M1508 ${by - 64} L1502 ${by - 80}"/><path d="M1588 ${by - 92} h26 M1490 ${by - 82} h26" stroke-width="7"/></g>`;
    }
    return s;
  }

  // ---------- löpsedelsstället ----------
  //
  // Helgarderats löpsedel i ett löpsedelsställ på trottoaren, som utanför en riktig tobaksaffär (2026-11-19,
  // användarens önskemål: "en helgarderat-löpsedel på en skylt utanför tobaksaffären … på ett lämpligt o snyggt
  // ställe"). Det står tätt intill bröstningen till höger under skyltfönstret, en bit från dörren, så att det inte
  // står i vägen in och de som går förbi går framför det. Ramen är svartlackerat stål med sedeln bakom plast, på två
  // ben med fötter som går in mot väggen och ut mot gatan. Sedeln är veckans (Rum.lopsedel, samma som hänger hos
  // Hasse Backe och är samma nummer som tidningen på pulten), kopierad hit (sedeln i bygg), och har gatans ljus: dagen,
  // vädret och på kvällen skenet från fönstret och lamporna. Snö lägger sig på ramen.
  // x: mitten, d: meter ut från fasaden; i meter: PAP sedelns bredd (100 × 140 som papperet), RAM ramens bredd, BEN
  // ramens underkant över marken.
  const STALL = { x: 884, d: 0.12, PAP: 0.42, RAM: 0.032, BEN: 0.3 };
  function stallMatt() {
    const u = M * skala(STALL.d);
    const y0 = markY(STALL.d);
    const pw = STALL.PAP * u;
    const ph = pw * 1.4;
    const b = STALL.RAM * u;
    const rw = pw + 2 * b;
    const rh = ph + 2 * b;
    const rx = STALL.x - rw / 2;
    const ry = y0 - STALL.BEN * u - rh;
    // (rutan för allt: skuggan åt höger och fötterna nedåt)
    const box = { x: rx - 0.08 * u, y: ry - 0.06 * u, w: rw + 0.3 * u, h: y0 + 0.12 * u - (ry - 0.06 * u) };
    return { u, y0, pw, ph, b, rw, rh, rx, ry, box };
  }
  // Ljuset på sedeln, som multiplikation över papperet: på dagen nästan vitt (svalare i mulet), i skymningen och på
  // kvällen mörkare, och varmt där lamporna och fönstret lyser.
  function stallLjus(v, L, o) {
    const dag = mix('#d6dade', '#fdf9f0', Math.max(L.sol, 1 - L.m));
    const natt = mix('#26262c', '#7a6248', (L.lampor ? 0.55 : 0.2) + 0.45 * inne(o, L));
    return mix(natt, dag, L.dag);
  }
  // Ramen, benen och skuggorna (bak: bakom sedeln) och ramens front, plastens blänk och snön (fram: över den), i
  // stället egna mått (box), och var sedeln ska stå.
  function stallet(v, L, o) {
    const S = stallMatt();
    const { u, y0, pw, ph, b, rw, rh, rx, ry, box } = S;
    const stal = mix('#08090a', '#25282a', 0.15 + 0.85 * L.dag);
    const kant = mix(stal, L.dag > 0.5 ? '#dfe6ee' : '#ffd9a0', 0.16 + 0.1 * (1 - L.dag) * (L.lampor ? 1 : 0));
    const mork = mix(stal, '#000000', 0.5);
    // en punkt på marken d m ut från fasaden, rakt ut från x vid stället (fötterna följer perspektivet)
    const pkt = (x, d) => [r1(OGA_X + (OGA_X + (x - OGA_X) / skala(STALL.d) - OGA_X) * skala(d)), r1(markY(d))];
    let bak = '';
    // skuggan på stenen under, och på dagen snett ned åt höger på bröstningen bakom (som skyltens och rörets)
    const skugga = L.dag * (0.22 + 0.4 * L.sol * (1 - 0.6 * L.m));
    bak += `<ellipse cx="${r1(STALL.x + 0.03 * u)}" cy="${r1(y0 + 0.008 * u)}" rx="${r1(rw * 0.58)}" ry="${r1(0.038 * u)}" fill="#000" opacity="${r1(0.16 + 0.16 * skugga)}"/>`;
    // (bara på bröstningen: på glaset syns ingen skugga)
    const brost = FON.y + FON.h + KARM;
    const sy = Math.max(ry + 0.07 * u, brost);
    if (skugga > 0.02 && ry + 0.07 * u + rh > sy) bak += `<rect x="${r1(rx + 0.05 * u)}" y="${r1(sy)}" width="${r1(rw)}" height="${r1(ry + 0.07 * u + rh - sy)}" fill="#000" opacity="${r1(0.3 * skugga)}"/>`;
    // benen: fyrkantsrör under ramens sidor, och fötterna in mot väggen och ut mot gatan
    const bw = 0.024 * u;
    const ben = [rx + b * 0.5, rx + rw - b * 0.5 - bw];
    for (const x of ben) {
      const fx = x + bw / 2;
      const [ax, ay] = pkt(fx - 0.014 * u, STALL.d - 0.11);
      const [bx, by] = pkt(fx + 0.014 * u, STALL.d - 0.11);
      const [cx, cy] = pkt(fx + 0.014 * u, STALL.d + 0.17);
      const [dx, dy] = pkt(fx - 0.014 * u, STALL.d + 0.17);
      bak += `<path d="M${ax} ${ay} L${bx} ${by} L${cx} ${cy} L${dx} ${dy} Z" fill="${mork}"/>`;
      bak += `<rect x="${r1(x)}" y="${r1(ry + rh - 2)}" width="${r1(bw)}" height="${r1(y0 - ry - rh + 2)}" fill="${stal}"/><rect x="${r1(x)}" y="${r1(ry + rh - 2)}" width="${r1(bw * 0.3)}" height="${r1(y0 - ry - rh + 2)}" fill="${kant}" opacity=".7"/>`;
      // (gummitassen där foten möter stenen)
      bak += `<rect x="${r1(fx - 0.02 * u)}" y="${r1(y0 - 0.012 * u)}" width="${r1(0.04 * u)}" height="${r1(0.014 * u)}" rx="1" fill="#050505"/>`;
    }
    // tvärslån mellan benen
    const ty = y0 - 0.12 * u;
    bak += `<rect x="${r1(ben[0])}" y="${r1(ty)}" width="${r1(ben[1] + bw - ben[0])}" height="${r1(0.016 * u)}" fill="${stal}"/>`;
    // bakstycket bakom sedeln (det syns i kanten där plasten slutar)
    bak += `<rect x="${r1(rx)}" y="${r1(ry)}" width="${r1(rw)}" height="${r1(rh)}" rx="1.5" fill="${mork}"/>`;
    // Fram: ramens front, en fas i ljuset upptill och till vänster och mörkt nedtill och till höger, plastens
    // läpp lite in över papperet, och blänket
    const px = rx + b;
    const py = ry + b;
    let fram = `<path fill-rule="evenodd" fill="${stal}" d="M${r1(rx)} ${r1(ry)} h${r1(rw)} v${r1(rh)} h${r1(-rw)} Z M${r1(px + 0.6)} ${r1(py + 0.6)} v${r1(ph - 1.2)} h${r1(pw - 1.2)} v${r1(-ph + 1.2)} Z"/>`;
    fram += `<path d="M${r1(rx + 0.6)} ${r1(ry + rh - 0.6)} V${r1(ry + 0.6)} H${r1(rx + rw - 0.6)}" fill="none" stroke="${kant}" stroke-width="1.2" opacity=".8"/>`;
    fram += `<path d="M${r1(rx + rw - 0.6)} ${r1(ry + 1.2)} V${r1(ry + rh - 0.6)} H${r1(rx + 1.2)}" fill="none" stroke="#000" stroke-width="1.2" opacity=".55"/>`;
    fram += `<rect x="${r1(px)}" y="${r1(py)}" width="${r1(pw)}" height="${r1(ph)}" fill="none" stroke="#000" stroke-width="1.6" opacity=".35"/>`;
    // (plasten speglar himlen på dagen och lamporna på kvällen, snett över och svagt)
    const blank = L.dag > 0.3 ? mix('#ffffff', L.sky ? L.sky[1] : '#ffffff', 0.4) : '#ffe2b0';
    fram += `<defs><linearGradient id="rf-stall-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${blank}" stop-opacity=".22"/><stop offset=".3" stop-color="${blank}" stop-opacity="0"/><stop offset=".62" stop-color="${blank}" stop-opacity="0"/><stop offset=".7" stop-color="${blank}" stop-opacity=".08"/><stop offset=".78" stop-color="${blank}" stop-opacity="0"/></linearGradient></defs>`;
    fram += `<rect x="${r1(px)}" y="${r1(py)}" width="${r1(pw)}" height="${r1(ph)}" fill="url(#rf-stall-g)" opacity="${r1(0.5 + 0.5 * L.dag)}"/>`;
    if (v.snotackt) fram += `<path d="M${r1(rx - 2)} ${r1(ry + 1)} q${r1(rw / 2 + 2)} ${r1(-0.035 * u)} ${r1(rw + 4)} 0 Z" fill="${snoC(L)}"/>`;
    const vb = `${r1(box.x)} ${r1(box.y)} ${r1(box.w)} ${r1(box.h)}`;
    return { S, bak, fram, vb, ljus: stallLjus(v, L, o) };
  }

  // ---------- trottoaren ----------

  function marken(V, v, L) {
    const sno = v.snotackt ? snoC(L) : null;
    const vat = L.wet || v.blott;
    let s = '';
    const plat = sno ? sno : vat ? mix('#1e1f23', '#7c7d80', L.dag) : mix('#1a1b1f', '#a8a6a0', L.dag);
    const fog = mix(plat, '#000000', sno ? 0.08 : 0.22);
    const y1 = V.y + V.h + 10;
    s += `<rect x="${VARLD.x0}" y="${MARK}" width="${VARLD.x1 - VARLD.x0}" height="${y1 - MARK}" fill="${plat}"/>`;
    // fogarna: längs fasaden, tätare långt bort, och mot ögat
    let d = '';
    for (let dm = 0.6; markY(dm) < y1; dm += 0.6) d += `M${VARLD.x0} ${r1(markY(dm))} H${VARLD.x1}`;
    for (let x = -1200; x < 3200; x += 124) {
      const k = (y1 - HOR) / (MARK - HOR);
      d += `M${x} ${MARK} L${r1(OGA_X + (x - OGA_X) * k)} ${r1(y1)}`;
    }
    s += `<path d="${d}" stroke="${fog}" stroke-width="2.4" opacity="${sno ? 0.25 : 0.7}"/>`;
    // sockelns skugga
    s += `<rect x="${VARLD.x0}" y="${MARK}" width="${HORN + 80 - VARLD.x0}" height="10" fill="#000" opacity=".18"/>`;
    if (sno) {
      // trampad snö där folk går, och en vall längst fram
      s += `<rect x="${VARLD.x0}" y="${r1(markY(0.5))}" width="${VARLD.x1 - VARLD.x0}" height="${r1(markY(1.4) - markY(0.5))}" fill="${mix(sno, '#8a8f98', 0.25)}" opacity=".6"/>`;
    } else if (vat) {
      // våt sten speglar himlen på dagen (och affärens ljus på kvällen: kvallsljus)
      if (L.dag > 0.2) s += `<rect x="${VARLD.x0}" y="${MARK}" width="${VARLD.x1 - VARLD.x0}" height="${y1 - MARK}" fill="${L.sky[2]}" opacity="${r1(0.16 * L.dag)}"/>`;
    }
    // bäcken från stupröret ut över trottoaren mot gatan, när det regnar
    if (vat && !sno && (v.fall === 'regn' || v.fall === 'blandat')) {
      let b = '';
      for (let i = 0; i <= 30; i++) {
        // (ned i rännstenen vid trottoarkanten, rum-fasad-gatan.js)
        const dd = 0.06 + (i / 30) * (GATA() ? GATA().KANT + 0.06 : 4);
        const xw = STUPROR + 22 + Math.sin(i * 0.7) * 10 + i * 4;
        b += `${i ? 'L' : 'M'}${r1(OGA_X + (xw - OGA_X) * skala(dd))} ${r1(markY(dd))}`;
      }
      // (en bred mörkare rand där stenen är blötare, och glitter här och där där vattnet rinner)
      s += `<path d="${b}" stroke="#000" stroke-width="22" fill="none" opacity=".1" stroke-linecap="round"/><path d="${b}" stroke="#000" stroke-width="9" fill="none" opacity=".1" stroke-linecap="round"/><path d="${b}" stroke="${L.dag > 0.5 ? '#ffffff' : '#ffe6c0'}" stroke-width="1.6" stroke-dasharray="10 14 4 22 7 18" fill="none" opacity="${r1(0.18 + 0.16 * (1 - L.dag))}" stroke-linecap="round"/>`;
    }
    // höstlöven
    if (lovet(v) === 'host' && !sno) {
      const RL = rng(29);
      const cols = ['#c7682a', '#d99a2b', '#a8452a', '#8a5a2a', '#c9a23a'];
      for (let i = 0; i < Math.round(60 * Math.max(1, V.w / 1600)); i++) {
        const x = r1(V.x + RL() * V.w);
        const dm = RL() * 2;
        const y = r1(markY(dm));
        const k = skala(dm);
        s += `<ellipse cx="${x}" cy="${y}" rx="${r1((5 + RL() * 5) * k)}" ry="${r1((2.6 + RL() * 2) * k)}" fill="${pick(RL, cols)}" opacity="${r1(0.35 + 0.55 * L.dag)}" transform="rotate(${r1(RL() * 180)} ${x} ${y})"/>`;
      }
    }
    return s;
  }

  // ---------- det som rör sig ----------
  //
  // Allt som rör sig hela tiden ritas i dukar, högst TAKT gånger i sekunden och bara när något som rör sig
  // syns: överst (fram) bilarna som speglas i glaset, de som går förbi och deras speglingar i den våta
  // stenen, någon som ibland stannar och tittar in, löven, duvorna och andedräkten (rum-fasad-liv.js), regnet, snön
  // och blixten; bakom huset (bak), där himlen
  // syns, molnen, fåglarna och fyrverkerierna; och barberarens stång i en liten egen duk på väggen. Förut var
  // det ett trettiotal CSS-animeringar, var och en i ett eget lager, och ett tiotal skärmytor lades ihop 60
  // gånger i sekunden.
  const TAKT = LATT ? 24 : 30;
  // (medan en bil eller buss syns: de kör fort, och i 30 bilder i sekunden hoppar de på en stor skärm)
  const TAKT_GATA = LATT ? 30 : 60;
  const GRANN_PX = LATT ? 1e6 : 1.6e6;
  const DEG = Math.PI / 180;
  // fram och tillbaka med mjuka vändningar (som ease-in-out alternate): 0 … 1 … 0 på 2·p sekunder
  const pendel = (t, p) => {
    const x = (((t / p) % 2) + 2) % 2;
    const q = x < 1 ? x : 2 - x;
    return q * q * (3 - 2 * q);
  };
  // något som glider från fran till till på dur sekunder, om och om igen (fas: hur långt det har kommit vid 0)
  const glidX = (g, t) => g.fran + (g.till - g.fran) * (((((t + g.fas) / g.dur) % 1) + 1) % 1);
  // en rundad rektangel (roundRect finns inte i äldre Safari); r: ett tal eller [övre vänster, övre höger, nedre höger, nedre vänster]
  function rund(c, x, y, w, h, r) {
    const [a, b, d, e] = (Array.isArray(r) ? r : [r, r, r, r]).map((q) => Math.min(q, w / 2, h / 2));
    c.moveTo(x + a, y);
    c.arcTo(x + w, y, x + w, y + h, b);
    c.arcTo(x + w, y + h, x, y + h, d);
    c.arcTo(x, y + h, x, y, e);
    c.arcTo(x, y, x + w, y, a);
    c.closePath();
  }
  const ell = (cx, cy, rx, ry) => {
    const p = new Path2D();
    p.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
    return p;
  };

  // ---------- gången ----------
  //
  // De som går förbi går som folk, och var och en på sitt sätt. Foten som står på marken står still mot
  // trottoaren medan kroppen går fram (hälen slår i, foten rullar över till tån och lyfts), höften gungar upp och
  // ner en gång per steg och knät ger efter lite när hälen tar emot. Benet som förs fram följer vinklarna i en
  // människas gång: låret svänger fram tidigt och knät böjs mest strax efter att tån har lämnat marken (ca 60°),
  // sträcks sedan ut och låret dras tillbaka en aning före nästa hälisättning. Armarna pendlar emot benen,
  // överkroppen lutar lite framåt och en lång kappa följer låren. Gångcykeln (två steg) räknas ut en gång per
  // sätt att gå (gangen) och var i den en figur är tas av hur långt den har gått (stalln), så att fötterna
  // står still mot stenen hur ofta duken än ritas om.
  const GANG = { LAR: 45, SMA: 38, HOFT: 90, N: 128 };
  // Sätten att gå (STILAR, var och en olika, gangStil): S två stegs längd (cm), B hur stor del av varvet en fot
  // står i marken, x0 hur långt framför höften hälen sätts i (del av S), lyft fotens vinkel när tån lämnar marken,
  // kna hur mycket knät böjs när benet förs fram (grader), hojd och studs höftens höjd och gung (cm; de raka
  // benen bestämmer hur högt den når), lut hur mycket överkroppen lutar framåt (grader), arm hur mycket armarna
  // pendlar, takt varv (två steg) i sekunden och ficka hur ofta händerna är i fickorna. Farten blir S · takt.
  // Och för de sätt som skiljer sig mer: hal fotens vinkel när den sätts i (grader; −12 är hälen först, nära 0 hela
  // foten), lop att höften är lägst mitt i steget och högst i luften (springa), drive hur långt låret förs fram förbi
  // hälisättningen och dras tillbaka (grader) och larS/knaS var i svingen låret och knät är som längst fram och mest
  // böjda, armar hur armarna går (spring: böjda och pumpar, balans: ut framför kroppen, power: i rät vinkel och
  // pumpar, rygg: händerna på ryggen), rull hur mycket axlarna rullar med armarna och nick hur mycket huvudet nickar
  // med stegen. Hållningen: huvud huvudets lutning (grader, plus är nedåt), hfram och hned hur långt det skjuts fram och
  // dras ner mellan axlarna (cm), axlar hur mycket axlarna dras upp (cm, minus är uppåt), armFram och armBoj var armarna
  // hänger och hur böjda (grader), knack hur mycket armbågen böjs när armen svänger fram. Och rytmen: halta hur mycket
  // den haltar (gangen: kortare tid på det onda benet) och svaj hur mycket överkroppen svajar (på väg hem från krogen).
  // Och: slag hur mycket huvudet nickar ner på varje steg (i takt med musiken, grader), skutt att det är skutt i stället
  // för steg (skuttTab), armSen var i varvet armarna svänger som längst och lutGung hur mycket överkroppen gungar.
  const STILAR = {
    vanlig: { S: 128, B: 0.62, x0: 0.19, lyft: 55, kna: 62, hojd: 88.6, studs: 1.7, lut: 2.5, arm: 1, takt: 0.98, ficka: 0.12 },
    rask: { S: 142, B: 0.6, x0: 0.2, lyft: 58, kna: 65, hojd: 88.4, studs: 2, lut: 5, arm: 1.4, takt: 1.05, ficka: 0 },
    strosar: { S: 108, B: 0.64, x0: 0.19, lyft: 45, kna: 56, hojd: 88.8, studs: 1.3, lut: 0.5, arm: 0.6, takt: 0.86, ficka: 0.55 },
    studsar: { S: 124, B: 0.6, x0: 0.19, lyft: 62, kna: 66, hojd: 87.8, studs: 2.8, lut: 1.5, arm: 1.15, takt: 1, ficka: 0, nick: 0.5 },
    lunkar: { S: 94, B: 0.66, x0: 0.18, lyft: 32, kna: 50, hojd: 87.6, studs: 1, lut: 9, arm: 0.45, takt: 0.92, ficka: 0.3, huvud: 6 },
    rak: { S: 122, B: 0.62, x0: 0.19, lyft: 48, kna: 56, hojd: 89.4, studs: 1.2, lut: -1, arm: 0.75, takt: 0.98, ficka: 0.2, huvud: -2 },
    // (på inlines: två skär per varv, S hur långt de glider på dem; skridTab)
    skrinna: { S: 330, B: 0.5, x0: 0, lyft: 0, kna: 0, hojd: 77, studs: 1.2, lut: 22, arm: 1.7, takt: 0.8, ficka: 0 },
    // korta, snabba steg och små armrörelser
    trippar: { S: 90, B: 0.6, x0: 0.17, lyft: 40, kna: 52, hojd: 88.9, studs: 1.1, lut: 1, arm: 0.5, takt: 1.2, ficka: 0.05 },
    // långa, sega steg, bakåtlutad, armarna svänger löst och axlarna rullar med, huvudet nickar
    slantrar: { S: 132, B: 0.63, x0: 0.2, lyft: 50, kna: 60, hojd: 88.2, studs: 2.3, lut: -2.5, arm: 1.6, takt: 0.84, ficka: 0.15, rull: 1, nick: 1, huvud: -3 },
    // på halkan: korta steg med hela foten i taget, böjda knän, framåtlutad och armarna ute för balansen
    halkar: { S: 76, B: 0.68, x0: 0.26, lyft: 12, kna: 26, knaS: 0.55, larS: 0.7, hojd: 86.4, studs: 0.5, lut: 4, arm: 0.4, takt: 1, ficka: 0, hal: -3, armar: 'balans', huvud: 8 },
    // med käpp: korta, försiktiga steg, framåtböjd; käppen går med det bortre benet (kapp i stalln)
    kapp: { S: 80, B: 0.68, x0: 0.15, lyft: 30, kna: 48, hojd: 87.6, studs: 0.8, lut: 7, arm: 0.35, takt: 0.88, ficka: 0, huvud: 4, hfram: 1.5 },
    // springer (joggar, eller hinner med bussen): i luften mellan stegen, landar på mitten av foten, knät högt fram
    springer: { S: 212, B: 0.36, x0: 0.09, lyft: 52, kna: 112, hojd: 86.6, studs: 3.2, lut: 7, arm: 1, takt: 1.42, ficka: 0, hal: -3, lop: true, drive: 24, larS: 0.56, knaS: 0.38, armar: 'spring' },
    // hasar: släpar fötterna, korta steg nästan utan att lyfta dem och hela foten i marken på en gång, lutar sig fram
    // och tittar ner, armarna hänger
    hasar: { S: 86, B: 0.66, x0: 0.16, lyft: 22, kna: 40, hojd: 87.9, studs: 0.6, lut: 5, arm: 0.3, takt: 1, ficka: 0.4, hal: -4, huvud: 9, hfram: 1 },
    // kliver: långa steg i lugn takt, knät högt fram och raka armar
    kliver: { S: 158, B: 0.6, x0: 0.21, lyft: 66, kna: 68, hojd: 88.6, studs: 2.4, lut: 1.5, arm: 1.3, takt: 0.86, ficka: 0.1, knack: 6, armBoj: -4 },
    // stram: rak i ryggen och hakan upp, hälen i först, armarna raka och långt fram och bak
    stram: { S: 136, B: 0.62, x0: 0.2, lyft: 52, kna: 58, hojd: 89.4, studs: 1.1, lut: -1.5, arm: 1.7, takt: 1.02, ficka: 0, hal: -17, huvud: -5, knack: 3, armBoj: -3, armFram: -3 },
    // vaggar: korta steg, bakåtlutad, armarna lite fram och böjda, och axlarna gungar (rund om magen)
    vaggar: { S: 82, B: 0.66, x0: 0.17, lyft: 34, kna: 46, hojd: 87.8, studs: 0.7, lut: -4.5, arm: 0.6, takt: 0.88, ficka: 0, rull: 1.4, nick: 0.3, armFram: -8, armBoj: -22, huvud: -2 },
    // fryser: axlarna uppdragna och huvudet nere mellan dem och framåt, händerna i fickorna, korta snabba steg
    frusen: { S: 96, B: 0.62, x0: 0.18, lyft: 42, kna: 54, hojd: 88.4, studs: 1, lut: 7, arm: 0.3, takt: 1.16, ficka: 0.85, huvud: 10, hfram: 2.4, hned: 3.2, axlar: -2.6 },
    // powerwalk: långa, snabba steg, armarna böjda i rät vinkel pumpar högt
    power: { S: 150, B: 0.6, x0: 0.21, lyft: 58, kna: 64, hojd: 88.8, studs: 1.4, lut: 4, arm: 1.2, takt: 1.12, ficka: 0, hal: -16, armar: 'power', huvud: -2 },
    // haltar: kortare tid på det onda benet, vars knä inte sträcks; kroppen sjunker och nickar när det tar emot och
    // det goda benet tar ett kort, snabbt steg (gangen)
    haltar: { S: 104, B: 0.62, x0: 0.18, lyft: 46, kna: 56, hojd: 88.4, studs: 1.2, lut: 3, arm: 0.8, takt: 0.9, ficka: 0.1, halta: 1 },
    // vinglar: på väg hem från krogen, överkroppen svajar och armarna slänger
    vinglar: { S: 106, B: 0.64, x0: 0.18, lyft: 44, kna: 56, hojd: 88.2, studs: 1.6, lut: 2, arm: 1.4, takt: 0.88, ficka: 0, nick: 0.7, rull: 0.6, svaj: 1, knack: 14 },
    // (2026-11-19, "alla måste inte gå så fort" och "mer intressanta … inklusive emotioner")
    // flanerar: långsamt och utan mål, ser sig omkring, händerna ofta i fickorna
    flanerar: { S: 100, B: 0.65, x0: 0.18, lyft: 42, kna: 54, hojd: 88.8, studs: 1, lut: 0, arm: 0.45, takt: 0.78, ficka: 0.45, huvud: -1 },
    // stampar: arg, hårda steg med hälen först, framåtlutad med huvudet före, axlarna uppe och armarna stela
    stampar: { S: 120, B: 0.6, x0: 0.2, lyft: 52, kna: 58, hojd: 88.6, studs: 2.3, lut: 6, arm: 1.25, takt: 1.08, ficka: 0, hal: -19, huvud: 4, hfram: 2.2, axlar: -1.4, knack: 4, armBoj: -16, armFram: -2 },
    // deppig: ledsen, långsamt och tungt, huvudet hänger, axlarna faller och armarna hänger nästan stilla
    deppig: { S: 92, B: 0.66, x0: 0.17, lyft: 30, kna: 46, hojd: 87.9, studs: 0.7, lut: 6, arm: 0.22, takt: 0.74, ficka: 0.3, huvud: 15, hfram: 2.6, hned: 1.6, axlar: 1.4 },
    // svavar: förälskad, lätta och studsande steg, hakan upp och armarna svänger fritt
    svavar: { S: 116, B: 0.58, x0: 0.18, lyft: 64, kna: 66, hojd: 88.2, studs: 2.9, lut: -2, arm: 1.2, takt: 0.82, ficka: 0, nick: 0.6, huvud: -5, hal: -7 },
    // dras: hunden drar, lutar sig bakåt med armen sträckt mot kopplet och tar emot med hälen
    dras: { S: 108, B: 0.62, x0: 0.22, lyft: 44, kna: 54, hojd: 88.2, studs: 1.4, lut: -6, arm: 0.6, takt: 0.96, ficka: 0, hal: -20, huvud: -2 },
    // tjurar: barnet som inte vill, släpar fötterna, lutar sig bakåt mot handen och hänger med huvudet
    tjurar: { S: 84, B: 0.7, x0: 0.15, lyft: 14, kna: 30, hojd: 88, studs: 0.6, lut: -10, arm: 0.2, takt: 1, ficka: 0, hal: -3, huvud: 14 },
    // (2026-11-28, "fler naturliga gångstilar")
    // skyndar: har bråttom utan att springa, snabba steg, framåtlutad med huvudet före och armbågarna böjda (i regnet
    // utan paraply också med axlarna uppdragna och blicken ner, gangFor)
    skyndar: { S: 136, B: 0.6, x0: 0.2, lyft: 60, kna: 64, hojd: 88.2, studs: 1.6, lut: 7, arm: 1.2, takt: 1.16, ficka: 0, hal: -14, huvud: 3, hfram: 1.6, armBoj: -32, knack: 16, armFram: -2 },
    // småjoggar: springer en bit i vanliga kläder (efter bussen, undan regnet): kort stund i luften, landar på hela
    // foten, knät inte så högt och armarna böjda men lösa
    smajogg: { S: 164, B: 0.43, x0: 0.05, lyft: 46, kna: 88, hojd: 87.2, studs: 2.2, lut: 5, arm: 0.8, takt: 1.28, ficka: 0, hal: -6, lop: true, drive: 12, larS: 0.6, knaS: 0.4, armar: 'spring', huvud: 2 },
    // stel: stela knän och höfter: korta steg med benen nästan raka, kroppen lyfts över benet som står och gungar fram
    // och tillbaka, framåtböjd med huvudet före och armarna nästan stilla
    stel: { S: 84, B: 0.67, x0: 0.16, lyft: 26, kna: 34, knaS: 0.4, hojd: 89.2, studs: 2, lut: 6, arm: 0.35, takt: 0.86, ficka: 0, hal: -6, huvud: 4, hfram: 1.8, lutGung: 1.5 },
    // grubblar: i tankar, långsamt med blicken i marken och händerna på ryggen
    grubblar: { S: 98, B: 0.65, x0: 0.18, lyft: 40, kna: 52, hojd: 88.6, studs: 1, lut: 4, arm: 0.2, takt: 0.76, ficka: 0, huvud: 13, hfram: 1.4, armar: 'rygg' },
    // trött: på väg hem från jobbet, tunga steg med hälen först, axlarna nere, armarna hänger och huvudet lite fram
    trott: { S: 106, B: 0.64, x0: 0.18, lyft: 40, kna: 50, hojd: 88, studs: 1.5, lut: 3.5, arm: 0.4, takt: 0.84, ficka: 0.25, hal: -9, huvud: 6, hfram: 1.4, axlar: 1.3, nick: 0.4 },
    // takten: med walkman, går i takt till musiken: fjädrar, huvudet nickar ner på varje steg (slag) och axlarna rullar
    takten: { S: 126, B: 0.6, x0: 0.19, lyft: 60, kna: 64, hojd: 88, studs: 2.4, lut: 1, arm: 1.05, takt: 0.96, ficka: 0.2, rull: 0.7, huvud: 1, knack: 14, slag: 6 },
    // skuttar: barnet som skuttar (kliver och hoppar på samma fot, två skutt per varv, skuttTab), knät högt fram och
    // armarna svänger stort
    skuttar: { S: 108, B: 0.5, x0: 0, lyft: 0, kna: 0, hojd: 88.6, studs: 0, lut: 3, arm: 2.4, takt: 1, ficka: 0, armBoj: -24, knack: 24, armSen: -0.26, skutt: true },
    // cyklar: trampar runt (cykelTab), S hur långt cykeln rullar på ett varv med pedalerna, takt varv i sekunden,
    // lut hur framåtböjd (sätts efter cykeln, CYKLAR)
    cyklar: { S: 400, B: 0.5, x0: 0, lyft: 0, kna: 0, hojd: 95, studs: 0, lut: 10, arm: 0, takt: 0.62, ficka: 0 },
  };
  // Ett sätt att gå ur R: vilket, och var och en på sitt eget sätt inom det – det som gör att man känner igen någon på
  // gången: steglängden och takten, gunget, hur hälen sätts i, hur högt foten lyfts, lutningen och hur mycket
  // överkroppen gungar med stegen, huvudets hållning (framskjutet, böjt eller med hakan upp), armarna (hur böjda, var
  // de hänger, hur långt de svänger och i vilken takt, och ofta svänger den ena mindre än den andra), lite axlar som
  // rullar och ett huvud som nickar. Ibland är bara den ena handen i fickan (F den närmre och B den bortre).
  function gangStil(R, o = {}) {
    const namn = o.stil || pick(R, ['vanlig', 'vanlig', 'vanlig', 'rask', 'strosar', 'strosar', 'flanerar', 'flanerar', 'studsar', 'lunkar', 'rak', 'trippar', 'slantrar', 'kliver', 'stram', 'hasar']);
    const s = STILAR[namn];
    const j = (x, d) => x + (R() * 2 - 1) * d;
    const ficka = !o.paraply && !o.hund && !s.armar && namn !== 'kapp' && namn !== 'skrinna' && namn !== 'cyklar' && R() < s.ficka + (o.kalla ? 0.15 : 0);
    const r = R();
    // (det som sitter i benen bara lite för den som springer, halkar, åker inlines eller cyklar: där är det sättet som syns)
    const fri = !['springer', 'smajogg', 'halkar', 'skrinna', 'cyklar', 'skuttar'].includes(namn);
    const v = fri ? 1 : 0.4;
    const st = {
      ...s, namn, S: j(s.S, 9 * v), lyft: j(s.lyft, 7 * v), kna: j(s.kna, 5 * v), hojd: j(s.hojd, 0.4), studs: s.skutt ? 0 : Math.max(0.3, j(s.studs, 0.5 * v)),
      lut: j(s.lut, 2), arm: Math.max(0.15, j(s.arm, 0.25 * v)), takt: j(s.takt, 0.05 * v), x0: j(s.x0, 0.015 * v),
      armBoj: j(s.armBoj ?? -8, 6), armFram: j(s.armFram ?? 0, 4), armSen: j(s.armSen ?? 0.04, 0.04), knack: Math.max(2, j(s.knack ?? 11, 4)),
      lutGung: Math.max(0.15, j(s.lutGung ?? 0.6, 0.4)), huvud: j(s.huvud ?? 0, 3), hfram: Math.max(-0.6, j(s.hfram ?? 0, 0.8)), hned: s.hned ?? 0,
      ficka: ficka ? (r < 0.55 ? 'FB' : r < 0.8 ? 'F' : 'B') : '', tab: null, skrid: namn === 'skrinna', cykel: namn === 'cyklar',
    };
    if (fri) st.hal = j(s.hal ?? -12, s.hal != null ? 1.5 : 5);
    // (den ena armen svänger ofta mindre än den andra; en del rullar lite med axlarna och nickar lite med huvudet)
    const as = R() < 0.35 ? j(0.62, 0.2) : 1;
    st.armA = R() < 0.5 ? [as, 1] : [1, as];
    st.rull = (s.rull || 0) + (R() < 0.3 ? R() * 0.45 : 0);
    st.nick = (s.nick || 0) + R() * 0.35;
    if (s.halta) {
      st.halta = j(0.8, 0.2);
      st.ont = R() < 0.5 ? 'F' : 'B';
    }
    if (s.svaj) st.svajFas = R() * 2 * Math.PI;
    return st;
  }
  // På inlines (skrinna): varje ben skjuter ifrån bakåt med hjulen mot stenen i halva varvet och förs sedan fram,
  // böjt och lite lyft, i den andra. Höften står lägre (knäna böjda), överkroppen lutar fram och fötterna glider
  // med kroppen, som på skridskor. Samma tabell som gångens (gangen): höften och benets vinklar per del av varvet.
  const SKRIDSULA = 15;
  function skridTab(st) {
    const { LAR: L1, SMA: L2, N } = GANG;
    const ss = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
    // fotleden (x framåt, y nedåt från höften) → lår och knä, med knät framåt
    const ik = (x, y) => {
      const d = Math.max(5, Math.min(Math.hypot(x, y), L1 + L2 - 0.5));
      const a = Math.atan2(-x, y) - Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
      const kx = -L1 * Math.sin(a);
      const ky = L1 * Math.cos(a);
      return [a, Math.atan2(-(x - kx), y - ky) - a];
    };
    const FRAM = 20;
    const BAK = -46;
    return [...Array(N)].map((_, i) => {
      const p = i / N;
      const h = st.hojd + st.studs * Math.cos(4 * Math.PI * p);
      let x; let y; let tipp = 0;
      if (p < 0.5) {
        x = FRAM + (BAK - FRAM) * (p / 0.5);
        y = h - SKRIDSULA;
      } else {
        const s = (p - 0.5) / 0.5;
        x = BAK + (FRAM - BAK) * ss(s);
        y = h - SKRIDSULA - 11 * Math.sin(Math.PI * s);
        tipp = 14 * DEG * Math.sin(Math.PI * s);
      }
      const [a, b] = ik(x, y);
      return [0, GANG.HOFT - h, a, b, -(a + b) + tipp];
    });
  }
  // På cykeln (cyklar): höften står still på sadeln och fötterna följer pedalerna runt vevlagret (VEV: mitten i
  // kroppens mått, fötterna i 0 och höften i x 0; r vevarmens längd), benen med IK som på inlines och foten vippar lite
  // med trampet. Ett varv i tabellen är ett varv med pedalerna; den bortre pedalen ett halvt varv efter (stalln).
  const VEV = { x: 16, y: -28, r: 16.5 };
  function cykelTab(st) {
    const { LAR: L1, SMA: L2, N } = GANG;
    const ik = (x, y) => {
      const d = Math.max(5, Math.min(Math.hypot(x, y), L1 + L2 - 0.5));
      const a = Math.atan2(-x, y) - Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
      const kx = -L1 * Math.sin(a);
      const ky = L1 * Math.cos(a);
      return [a, Math.atan2(-(x - kx), y - ky) - a];
    };
    return [...Array(N)].map((_, i) => {
      const th = (2 * Math.PI * i) / N;
      // (fotleden bakom och ovanför pedalen, där trampdynan står)
      const x = VEV.x + VEV.r * Math.cos(th) - 10;
      const y = st.hojd + VEV.y + VEV.r * Math.sin(th) - 7;
      const [a, b] = ik(x, y);
      return [0, GANG.HOFT - st.hojd, a, b, -(a + b) + (5 + 9 * Math.sin(th)) * DEG];
    });
  }
  // Händerna på styret (st.styre, i kroppens mått med fötterna i 0) hur överkroppen än lutar, och blicken framåt fast
  // den lutar sig fram (efter stalln, och igen efter levande, som kan luta den).
  function styret(P, st) {
    const [gx, gy] = st.styre || [50, -104];
    const dx = gx - P.bx;
    const dy = gy - (P.by - GANG.HOFT);
    const c = Math.cos(P.lut);
    const s = Math.sin(P.lut);
    P.aF = armTill(P, dx * c + dy * s, -dx * s + dy * c - GANG.HOFT);
    P.aB = P.aF;
    return P;
  }
  // Barnet som skuttar (skuttar): kliver ner på den ena foten och hoppar på den, kliver ner på den andra och hoppar på
  // den, två skutt per varv. Varje fot står i marken två gånger efter varandra (k1: klivet, k2: där hoppet landar,
  // hopp av S längre fram) med en stund i luften emellan, och förs sedan fram med knät högt medan den andra skuttar.
  // Trampdynan står still i marken medan foten står, och foten landar på den och rullar upp på den igen innan den
  // lämnar marken. Höften är lägst när foten tar emot och högst mitt i hoppet, och aldrig högre än att benet som står
  // når marken. Benet som förs fram följer en bana för fotleden (fot: del av varvet, x framåt och y nedåt från höften,
  // fotens vinkel) och benet följer med IK. Samma tabell som gångens (gangen); det bortre benet ett halvt varv efter.
  const SKUTT = { k1: [0, 0.14], k2: [0.3, 0.43], hopp: 0.25, fram: 0.07, upp: 4.5, fot: [[0.52, -10, 58, 50], [0.62, 6, 51, 34], [0.72, 22, 47, 22], [0.87, 25, 66, 14]] };
  function skuttTab(st) {
    const { LAR: L1, SMA: L2, N } = GANG;
    const { S } = st;
    const [k1a, k1b] = SKUTT.k1;
    const [k2a, k2b] = SKUTT.k2;
    const TA = [16.5, 7];
    const ss = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
    const ik = (x, y) => {
      const d = Math.max(5, Math.min(Math.hypot(x, y), L1 + L2 - 0.5));
      const a = Math.atan2(-x, y) - Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
      const kx = -L1 * Math.sin(a);
      const ky = L1 * Math.cos(a);
      return [a, Math.atan2(-(x - kx), y - ky) - a];
    };
    // Fotleden när trampdynan står i X (cm, där höften var i 0 vid q 0) och foten lutar psi (hälen uppe): [x, höjd]
    const pa = (X, psi) => [X - (TA[0] * Math.cos(psi) - TA[1] * Math.sin(psi)), TA[0] * Math.sin(psi) + TA[1] * Math.cos(psi)];
    const X1 = SKUTT.fram * S + TA[0];
    const X2 = X1 + SKUTT.hopp * S;
    // (landar på trampdynan med hälen lite uppe, sänker hälen, och rullar upp på dynan igen)
    const rull = (u, n0, n1, a0, a1) => (u < n0 ? a0 * (1 - ss(u / n0)) : u < n1 ? 0 : a1 * ss((u - n1) / (1 - n1)));
    const psi1 = (q) => rull((q - k1a) / (k1b - k1a), 0.25, 0.62, 12 * DEG, 32 * DEG);
    const psi2 = (q) => rull((q - k2a) / (k2b - k2a), 0.25, 0.55, 18 * DEG, 48 * DEG);
    // fotleden i världen (x, höjd) och fotens vinkel, för q i k1, i luften och i k2
    const varld = (q) => {
      if (q <= k1b) { const p = psi1(q); return [...pa(X1, p), p]; }
      if (q < k2a) {
        const u = (q - k1b) / (k2a - k1b);
        const A = pa(X1, psi1(k1b));
        const B = pa(X2, psi2(k2a));
        const w = ss(u);
        return [A[0] + (B[0] - A[0]) * w, A[1] + (B[1] - A[1]) * w + SKUTT.upp * Math.sin(Math.PI * u), psi1(k1b) + (psi2(k2a) - psi1(k1b)) * w + 8 * DEG * Math.sin(Math.PI * u)];
      }
      const p = psi2(Math.min(q, k2b));
      return [...pa(X2, p), p];
    };
    // Höften: lägst mitt i varje nedslag, högst mitt i hoppet och lite uppe mellan k2 och nästa kliv (en halv period)
    const hoj = st.hojd;
    const nyck = [[0, hoj - 1.2], [0.07, hoj - 2.2], [0.22, hoj + 3.2], [0.365, hoj - 2.4], [0.465, hoj + 0.6]];
    const bas = (q) => {
      const x = (((q % 0.5) + 0.5) % 0.5);
      for (let k = 0; k < nyck.length; k++) {
        const [q0, v0] = nyck[k];
        const [q1, v1] = k === nyck.length - 1 ? [0.5, nyck[0][1]] : nyck[k + 1];
        if (x >= q0 && x <= q1) return v0 + (v1 - v0) * (1 - Math.cos(Math.PI * (x - q0) / (q1 - q0))) / 2;
      }
      return nyck[0][1];
    };
    // (benet som står i marken når den med knät böjt minst 6°)
    const NA = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(6 * DEG));
    const star = (q) => (q >= k1a && q <= k1b) || (q >= k2a && q <= k2b);
    const ps = [...Array(N)].map((_, i) => i / N);
    // (båda benen: det bortre är ett halvt varv efter, och höften går lika i båda halvorna)
    const tak = ps.map((q) => Math.min(...[q, (q + 0.5) % 1].filter(star).map((u) => {
      const [ax, ah] = varld(u);
      const dx = ax - S * u;
      return ah + Math.sqrt(Math.max(0, NA * NA - dx * dx));
    }), 999));
    let H = ps.map(bas);
    for (let k = 0; k < 30; k++) {
      H = H.map((h, i) => Math.min(h, tak[i]));
      H = H.map((h, i) => (H[(i + N - 1) % N] + 2 * h + H[(i + 1) % N]) / 4);
    }
    H = H.map((h, i) => Math.min(h, tak[i]));
    const Hq = (q) => { const x = (((q % 1) + 1) % 1) * N; const i = Math.floor(x); return H[i] + (H[(i + 1) % N] - H[i]) * (x - i); };
    // fotleden mätt från höften (x framåt, y nedåt) och fotens vinkel, för q i det egna benets varv
    const rel = (q) => { const [ax, ah, p] = varld(q); return [ax - S * q, Hq(q) - ah, p]; };
    // Svingen (k2b … 1): mjuk kurva genom fotledens punkter, från där foten lämnar marken till nästa kliv (rel(0) ett
    // varv längre fram), med farten där den lämnar och där den landar
    const e = 1e-3;
    const R0 = rel(k2b);
    const V0 = rel(k2b - e).map((v, j) => (R0[j] - v) / e);
    const R1 = rel(0);
    const V1 = rel(e).map((v, j) => (v - R1[j]) / e);
    const pk = [[k2b, ...R0], ...SKUTT.fot.map(([q, x, y, a]) => [q, x, y, a * DEG]), [1, ...R1]];
    const tan = pk.map((p, i) => (i === 0 ? V0 : i === pk.length - 1 ? V1 : [1, 2, 3].map((j) => (pk[i + 1][j] - pk[i - 1][j]) / (pk[i + 1][0] - pk[i - 1][0]))));
    const herm = (p0, p1, m0, m1, x) => {
      const x2 = x * x; const x3 = x2 * x;
      return (2 * x3 - 3 * x2 + 1) * p0 + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * p1 + (x3 - x2) * m1;
    };
    const sving = (q) => {
      let i = 0;
      while (i < pk.length - 2 && q > pk[i + 1][0]) i++;
      const h = pk[i + 1][0] - pk[i][0];
      const x = (q - pk[i][0]) / h;
      return [0, 1, 2].map((j) => herm(pk[i][j + 1], pk[i + 1][j + 1], tan[i][j] * h, tan[i + 1][j] * h, x));
    };
    return ps.map((q) => {
      const [x, y, p] = q <= k2b ? rel(q) : sving(q);
      const [a, b] = ik(x, y);
      return [0, GANG.HOFT - Hq(q), a, b, p - (a + b)];
    });
  }
  let gangVanlig = null;
  const stilVanlig = () => gangVanlig || (gangVanlig = gangStil(() => 0.5, { stil: 'vanlig' }));
  // Gångcykeln för sättet st: höftens förskjutning och höjd och benets vinklar per del av varvet, för det närmre benet
  // (st.tab) och, när benen går olika (den som haltar), för det bortre (st.tab2, i dess eget varv, som börjar st.fas2
  // in i det närmres). Annars går det bortre benet som det närmre ett halvt varv senare.
  function gangen(st) {
    if (st.tab) return st.tab;
    if (st.skrid) return (st.tab = skridTab(st));
    if (st.cykel) return (st.tab = cykelTab(st));
    if (st.skutt) return (st.tab = skuttTab(st));
    const { LAR: L1, SMA: L2, N } = GANG;
    const { S } = st;
    // foten från fotleden (x framåt, y nedåt): hälen och tån; vinkeln positiv när hälen lyfts
    const HAL = [-6.5, 7];
    const TA = [16.5, 7];
    const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
    const ss = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
    const herm = (p0, p1, m0, m1, x) => {
      const x2 = x * x; const x3 = x2 * x;
      return (2 * x3 - 3 * x2 + 1) * p0 + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * p1 + (x3 - x2) * m1;
    };
    // Benen: hur stor del av varvet var och ett står i marken (B), var i varvet hälen sätts i (off), och det som
    // styr steget. Den som haltar står kortare tid på det onda benet och sträcker inte knät på det (det böjs mindre
    // när det förs fram och foten lyfts mindre), och det goda benet sätts i tidigare: ett kort, snabbt steg med det
    // goda och ett långt med det onda, och kroppen sjunker (dip) när det onda tar emot.
    const ben0 = { off: 0, B: st.B, x0: st.x0, hal: st.hal ?? -12, lyft: st.lyft, kna: st.kna, knaS: st.knaS, larS: st.larS, drive: st.drive };
    const ben1 = { ...ben0, off: 0.5 };
    let ontI = -1;
    let dip = 0;
    if (st.halta) {
      const g = st.halta;
      const ont = { B: st.B - 0.08 * g, kna: st.kna - 12 * g, lyft: st.lyft - 10 * g };
      const bra = { B: st.B + 0.06 * g };
      if (st.ont === 'F') { Object.assign(ben0, ont); Object.assign(ben1, bra, { off: 0.5 - 0.08 * g }); ontI = 0; }
      else { Object.assign(ben0, bra); Object.assign(ben1, ont, { off: 0.5 + 0.08 * g }); ontI = 1; }
      dip = 3.2 * g;
    }
    // Stödfasen (0 … B): hälen slår i X0 framför höften och foten fälls ner (till 0,08), står platt (till HA)
    // och rullar över tån (till B). Fotleden och fotens vinkel på marken (y 0), där höften var i 0 vid
    // hälisättningen och går S per varv; och fotleden mätt från höften (rel), för benet som är q in i sitt varv.
    const lag = (b) => {
      const X0 = b.x0 * S;
      const HA = b.B - 0.2;
      const PSI0 = b.hal * DEG;
      const PSI1 = b.lyft * DEG;
      const stod = (p) => {
        if (p < 0.08) { const psi = PSI0 * (1 - ss(p / 0.08)); const h = rot(HAL, psi); return [X0 - h[0], -h[1], psi]; }
        if (p < HA) return [X0 - HAL[0], -HAL[1], 0];
        const psi = PSI1 * Math.pow((p - HA) / (b.B - HA), 1.7);
        const q = rot(TA, psi);
        return [X0 - HAL[0] + TA[0] - q[0], -q[1], psi];
      };
      const rel = (q) => { const f = stod(q); return [f[0] - S * q, f[1], f[2]]; };
      // (var i sitt varv benet är vid p, om det står i marken; annars −1)
      const i = (p) => { const q = (((p - b.off) % 1) + 1) % 1; return q < b.B ? q : -1; };
      return { ...b, stod, rel, i };
    };
    const LB = [lag(ben0), lag(ben1)];
    // Höften: högst mitt i steget och lägst när båda fötterna är i marken; aldrig högre än att benen som står når
    // marken med knät lite böjt (minst 5°). Den som springer är tvärtom lägst mitt i steget, när knät tar emot, och
    // högst i luften. Fyra punkter i varvet (mitt i varje steg och mellan dem) med mjuka bågar emellan; när benen går
    // lika blir det en cosinus med två toppar per varv.
    const ps = [...Array(N)].map((_, i) => i / N);
    const t0 = LB[1].off + LB[1].B - 1;
    const sg = st.lop ? -1 : 1;
    const nyck = [[t0 / 2, -1, -1], [(t0 + LB[1].off) / 2, 1, 0], [(LB[1].off + LB[0].B) / 2, -1, -1], [(LB[0].B + 1) / 2, 1, 1]]
      .map(([q, u, i]) => [(((q % 1) + 1) % 1), st.hojd + sg * u * st.studs - (i === ontI ? dip : 0)])
      .sort((a, b) => a[0] - b[0]);
    if (ontI >= 0) st.ontMitt = (((ontI === 0 ? (t0 + LB[1].off) / 2 : (LB[0].B + 1) / 2) % 1) + 1) % 1;
    const bas = (p) => {
      const x = p < nyck[0][0] ? p + 1 : p;
      for (let k = 0; k < 4; k++) {
        const [q0, v0] = nyck[k];
        const q1 = k === 3 ? nyck[0][0] + 1 : nyck[k + 1][0];
        if (x >= q0 && x < q1) return v0 + (nyck[(k + 1) % 4][1] - v0) * (1 - Math.cos(Math.PI * (x - q0) / (q1 - q0))) / 2;
      }
      return nyck[0][1];
    };
    // (mitt i steget på det närmre benet; höften går lite fram och tillbaka kring det, fram)
    const PM = (t0 + LB[1].off) / 2;
    const fram = (p) => -0.7 * Math.sin(4 * Math.PI * (p - PM));
    const NA = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(5 * DEG));
    const tak = ps.map((p) => Math.min(...LB.filter((b) => b.i(p) >= 0).map((b) => {
      const r = b.rel(b.i(p));
      const dx = r[0] - fram(p);
      return Math.sqrt(Math.max(0, NA * NA - dx * dx)) - r[1];
    })));
    let H = ps.map(bas);
    for (let k = 0; k < 40; k++) {
      H = H.map((h, i) => Math.min(h, tak[i]));
      H = H.map((h, i) => (H[(i + N - 1) % N] + 2 * h + H[(i + 1) % N]) / 4);
    }
    H = H.map((h, i) => Math.min(h, tak[i]));
    const Hp = (p) => { const x = (((p % 1) + 1) % 1) * N; const i = Math.floor(x); return H[i] + (H[(i + 1) % N] - H[i]) * (x - i); };
    const NA3 = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(3 * DEG));
    // Ett bens vinklar genom varvet (q i dess eget varv, höften där den är då, vid q + off).
    function tabell(b) {
      // benet som står (IK, knät framåt): lårets, smalbenets och fotens vinklar (radianer, medurs som i duken)
      const ik = (q) => {
        const p = q + b.off;
        const r = b.rel(q);
        const dx = r[0] - fram(p);
        const dy = r[1] + Hp(p);
        const d = Math.min(Math.hypot(dx, dy), L1 + L2 - 1e-6);
        const f1 = Math.atan2(dx, dy) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
        const f2 = Math.atan2(dx - L1 * Math.sin(f1), dy - L1 * Math.cos(f1));
        return [-f1, f1 - f2, r[2] + f2];
      };
      // Benet som förs fram (B … 1, s 0 … 1): mjuka kurvor genom knutar [s, vinkel, lutning], som börjar där och så
      // som benet lämnade marken och slutar där nästa hälisättning börjar. Låret svänger fram och dras tillbaka
      // 3° på slutet, knät böjs mest efter 30 % och sträcks, foten fälls upp till 3° och hålls där. Den som springer
      // för låret långt fram (drive) och drar tillbaka det innan foten tar i, och knät böjs mer och senare (knaS).
      const sw = 1 - b.B;
      const e = 1e-3;
      const a0 = ik(b.B - e);
      const d0 = ik(b.B - 2 * e).map((v, j) => (a0[j] - v) / e * sw);
      const a1 = ik(0);
      const d1 = ik(e).map((v, j) => (v - a1[j]) / e * sw);
      const KM = b.kna * DEG;
      const KS = b.knaS || 0.3;
      const K = [
        [[0, a0[0], d0[0]], [b.larS || 0.84, a1[0] - (b.drive || 1.5) * DEG, 0], [1, a1[0], d1[0]]],
        [[0, a0[1], Math.min(d0[1], 2.5 * (KM - a0[1]) / KS)], [KS, KM, 0], [1, a1[1], 0]],
        [[0, a0[2], d0[2]], [0.45, -5 * DEG, 0], [1, a1[2], 0]],
      ];
      const kurva = (k, s) => {
        const j = s < k[1][0] ? 0 : 1;
        const [s0, y0, m0] = k[j];
        const [s1, y1, m1] = k[j + 1];
        const h = s1 - s0;
        return herm(y0, y1, m0 * h, m1 * h, (s - s0) / h);
      };
      // Det sista av svingen: fotleden sänks ovanifrån mot nästa hälisättning och saktar in (till halva farten),
      // så att hälen sätts i mjukt där den sedan står. Banan blandas in från s 0,62 och benet följer den (IK, knät
      // böjt minst 3°); foten behåller sin vinkel.
      const A1 = b.stod(0);
      // Den som springer (st.lop) och den som går på halkan fäller dessutom upp foten mot nedslaget från halva svingen:
      // med tån nedåt så länge skrapade den i stenen den sista biten före nedslaget (2026-11-28).
      const landa = (q, v) => {
        const w = ss(((q - b.B) / sw - 0.62) / 0.33);
        const wf = st.lop || st.namn === 'halkar' ? ss(((q - b.B) / sw - 0.45) / 0.4) : 0;
        const fot = (f2) => { const psi = v[0] + v[1] + v[2]; return psi + (A1[2] - psi) * wf + f2; };
        if (w <= 0) return wf > 0 ? [v[0], v[1], fot(-(v[0] + v[1]))] : v;
        const p = q + b.off;
        const u = 1 - q;
        const ax = L1 * Math.sin(-v[0]) + L2 * Math.sin(-v[0] - v[1]);
        const ay = L1 * Math.cos(v[0]) + L2 * Math.cos(v[0] + v[1]);
        const tx = S + A1[0] - S * (0.5 * u + 2 * u * u) - S * q - fram(p);
        const ty = Hp(p) + A1[1] - (st.lop ? 700 : 300) * u * u;
        const x = ax + (tx - ax) * w;
        const y = ay + (ty - ay) * w;
        const d = Math.min(Math.hypot(x, y), NA3);
        const f1 = Math.atan2(x, y) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
        const f2 = Math.atan2(x - L1 * Math.sin(f1), y - L1 * Math.cos(f1));
        return [-f1, f1 - f2, fot(f2)];
      };
      // per del av varvet: höftens förskjutning (x, y) och benets vinklar (lår, smalben, fot)
      const T = ps.map((q) => {
        const v = q < b.B ? ik(q) : landa(q, K.map((k) => kurva(k, (q - b.B) / sw)));
        return [fram(q + b.off), GANG.HOFT - Hp(q + b.off), ...v];
      });
      // Foten som förs fram går minst 1,5 cm över stenen (mitt i svingen; mindre strax efter att den lämnat
      // marken och strax före hälisättningen): där den inte gör det böjs knät mer och låret förs fram lite.
      const lagst = (r) => {
        const [, by, th, kn, ft] = r;
        const ky = GANG.HOFT - by - L1 * Math.cos(th);
        const ay = ky - L2 * Math.cos(th + kn);
        const f = th + kn + ft;
        return Math.min(...[[-6.5, 7], [16.5, 7]].map(([x, y]) => ay - (x * Math.sin(f) + y * Math.cos(f))));
      };
      for (let n = 0; n < 8; n++) {
        const brist = ps.map((q, i) => (q < b.B ? 0 : Math.max(0, 1.5 * Math.sin(Math.PI * (q - b.B) / sw) ** 0.7 - lagst(T[i]))));
        if (Math.max(...brist) < 0.05) break;
        const mjuk = brist.map((_, i) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((d) => brist[(i + d + N) % N] * (1 - Math.abs(d) / 4))));
        T.forEach((r, i) => { if (ps[i] >= b.B) { r[3] += mjuk[i] / 30; r[2] -= mjuk[i] / 90; } });
      }
      return T;
    }
    st.tab = tabell(LB[0]);
    if (ontI >= 0) {
      st.tab2 = tabell(LB[1]);
      st.fas2 = LB[1].off;
    }
    return st.tab;
  }
  // Ställningen p in i varvet (0 … 1; det bortre benet och armen ett halvt varv efter, eller st.fas2 när benen går
  // olika) för sättet st: höften (bx, by), benen (F, B: lår, smalben, fot), kappans och kjolens skört (kF, kB: med det
  // främre och det bakre låret), överkroppens lutning (lut), armarna (aF, aB: axel, armbåge; i fickorna nästan
  // stilla), paraplyet (par), och var i varvet (p), hur långt den har gått (d, cm: hjulen rullar efter det) och
  // stegens längd (S: hunden travar efter dem); axlarnas rullning (sF, sB, cm framåt) och höjd (sy, cm), huvudets
  // lutning och nick (nick), var huvudet är (hx, hy: framskjutet och nerdraget, cm) och käppen (kapp: handtaget x, y
  // och vinkeln). p räknas inte om till 0 … 1: svajet hos den som vinglar går över flera varv. STAR: står still.
  const STAR = { bx: 0, by: 0, F: [0, 0, 0], B: [0, 0, 0], kF: 0, kB: 0, lut: 0, aF: [0, -6 * DEG], aB: [0, -6 * DEG], par: 0, p: null, d: 0, S: 128 };
  // käppens längd (cm, från handtaget till spetsen)
  const KAPP = 84;
  function stalln(p, st) {
    const T = gangen(st);
    const N = T.length;
    const tab = (U, q) => {
      const x = ((q % 1) + 1) % 1 * N;
      const i = Math.floor(x);
      const a = U[i]; const b = U[(i + 1) % N]; const w = x - i;
      return a.map((v, j) => v + (b[j] - v) * w);
    };
    const f = tab(T, p);
    const b2 = st.tab2 ? st.fas2 : 0.5;
    const b = tab(st.tab2 || T, p - b2);
    const PM = st.B / 2;
    // (den som vinglar: överkroppen svajar fram och tillbaka i en långsammare takt än stegen, armarna slänger olika
    // mycket och huvudet följer med)
    const svaj = st.svaj ? st.svaj * (Math.sin(2 * Math.PI * p / 2.7 + st.svajFas) + 0.45 * Math.sin(2 * Math.PI * p / 1.3 + 2 * st.svajFas)) : 0;
    // Armarna emot benen: den närmre fram när det närmre benet är bak. I fickan nästan stilla, och då svänger den
    // andra lite mer; ofta svänger den ena mindre än den andra (armA). Den som springer har armarna böjda och pumpar
    // (utom den som bär något i handen, st.hang), den som powerwalkar har dem i rät vinkel och pumpar högt, på halkan
    // hålls de ute framför kroppen och den som har händerna på ryggen har armbågarna bakåt och händerna knäppta
    // nedanför ryggen. Den som bär en kasse eller väska (st.hangTyp, inte stavarna) låter den armen hänga nästan rak och
    // stilla, så att det som hänger i den inte slänger, och den lediga armen svänger lite mer.
    const fi = st.ficka || '';
    const tung = !!st.hangTyp && st.hangTyp !== 'stavar' && !st.armar;
    const A = st.arm * (fi.length === 1 || tung ? 1.15 : 1) * (1 + 0.25 * svaj);
    const AA = st.armA || [1, 1];
    const cos = (q) => Math.cos(2 * Math.PI * (q - st.armSen));
    const arm = (q, ficka, bar, a) => {
      const c = cos(q);
      const Aa = A * a;
      if (ficka) return [(-2 + 2 * c) * DEG, -18 * DEG];
      if (st.armar === 'spring' && bar) return [(Aa * 16 * c - 4) * DEG, (-24 + 6 * c) * DEG];
      if (st.armar === 'spring') return [(Aa * 26 * c - 2) * DEG, (-76 + 12 * c) * DEG];
      if (st.armar === 'power' && !bar) return [(Aa * 22 * c - 8) * DEG, (-86 + 8 * c) * DEG];
      if (st.armar === 'balans') return [(-13 + 4 * Aa * c) * DEG, (-34 + 3 * c) * DEG];
      if (st.armar === 'rygg') return [(53 + 1.5 * c) * DEG, (-63 + c) * DEG];
      if (bar && tung) { const k = st.hangTyp === 'portfolj' ? 0.55 : 0.3; return [(Aa * k * 15 * c + 0.4 * st.armFram) * DEG, (-3 - 4 * k * Aa * (1 - c)) * DEG]; }
      return [(Aa * 15 * c + st.armFram) * DEG, ((st.armBoj ?? -8) - (st.knack ?? 11) * Aa * (1 - c)) * DEG];
    };
    let lut = st.lut + (st.lutGung ?? 0.6) * Math.cos(4 * Math.PI * (p - PM - 0.1)) + 4 * svaj;
    let nick = (st.huvud || 0) + (st.nick ? st.nick * 2.2 * Math.sin(4 * Math.PI * (p - PM + 0.08)) : 0) + 3 * svaj;
    // (den som går i takt till musiken nickar ner på slaget, strax efter att hälen slår i, och tillbaka mjukare)
    if (st.slag) { const u = (((2 * (p - 0.02)) % 1) + 1) % 1; nick += st.slag * (u < 0.12 ? sm(0, 0.12, u) : 1 - sm(0.12, 0.62, u)); }
    // (den som haltar sjunker och nickar en gång per varv, när det onda benet tar emot)
    if (st.halta && st.ontMitt != null) {
      const w = 0.5 + 0.5 * Math.cos(2 * Math.PI * (p - st.ontMitt));
      lut += 2.4 * st.halta * w;
      nick += 4 * st.halta * w;
    }
    lut *= DEG;
    const P = { bx: f[0], by: f[1], F: f.slice(2), B: b.slice(2), kF: 0.7 * Math.min(f[2], b[2]), kB: 0.7 * Math.max(f[2], b[2]),
      lut, aF: arm(p, fi.includes('F'), st.hang === 'F', AA[0]), aB: arm(p - b2, fi.includes('B'), st.hang === 'B', AA[1]),
      par: 1.2 * DEG * Math.sin(4 * Math.PI * (p - PM)), p, d: p * st.S, S: st.S };
    // axlarna rullar med armarna (den närmre fram när dess arm är fram), och huvudet nickar en gång per steg
    if (st.rull) {
      const s = -2.6 * st.rull * cos(p);
      P.sF = s;
      P.sB = -s;
    }
    if (nick) P.nick = nick * DEG;
    if (st.hfram) P.hx = st.hfram;
    if (st.hned) P.hy = st.hned;
    if (st.axlar) P.sy = st.axlar;
    if (st.namn === 'kapp') kappen(P, st, lut);
    if (st.cykel) {
      styret(P, st);
      P.nick = (P.nick || 0) - 0.75 * lut;
    }
    return P;
  }
  // Käppen i den närmre handen går med det bortre benet, som hos den som går med käpp: spetsen sätts i en bit framför
  // där den bortre hälen sätts i, samtidigt, och står still medan kroppen går förbi den; den lyfts lite innan foten
  // lämnar marken och förs fram i en låg båge. Handtaget är där armen når, lite framför axeln, och armen böjs i
  // armbågen så att handen håller det (P.aF).
  function kappen(P, st, lut) {
    const { HOFT } = GANG;
    const hx = P.bx;
    const hy = P.by - HOFT;
    // spetsen: var i det bortre benets varv (q), i figurens mått (den går S på ett varv)
    const q = (((P.p + 0.5) % 1) + 1) % 1;
    const CS = st.B * 0.7;
    const X = st.x0 * st.S + 22;
    const u = q < CS ? 0 : (q - CS) / (1 - CS);
    const tx = X + st.S * (u * u * (3 - 2 * u)) - st.S * q;
    const ty = -5 * Math.sin(Math.PI * u);
    // axeln (överkroppen lutar kring höften) och handtaget lite framför den
    const sx = hx + Math.cos(lut) + 52 * Math.sin(lut);
    const sy = hy + Math.sin(lut) - 52 * Math.cos(lut);
    const dx = Math.max(-0.4 * KAPP, Math.min(0.4 * KAPP, sx + 9 - tx));
    let gx = tx + dx;
    let gy = ty - Math.sqrt(KAPP * KAPP - dx * dx);
    // armen (överarm 29, underarm 31): räcker den inte når handen så långt den kan, och käppen följer med
    const A1 = 29;
    const A2 = 31;
    let vx = gx - sx;
    let vy = gy - sy;
    let d = Math.hypot(vx, vy);
    if (d > A1 + A2 - 0.5) {
      const k = (A1 + A2 - 0.5) / d;
      vx *= k; vy *= k; d = A1 + A2 - 0.5;
      gx = sx + vx; gy = sy + vy;
    }
    // (armbågen bakåt, underarmen fram: vinklarna medurs från rakt ner, som i ritaDelar)
    const g = Math.acos(Math.max(-1, Math.min(1, (A1 * A1 + d * d - A2 * A2) / (2 * A1 * d))));
    const a0 = Math.atan2(-vx, vy) + g;
    const ex = sx - A1 * Math.sin(a0);
    const ey = sy + A1 * Math.cos(a0);
    const w = Math.atan2(-(gx - ex), gy - ey);
    P.aF = [a0, w - a0];
    P.kapp = [gx, gy, Math.atan2(-(tx - gx), ty - gy)];
  }

  // ---------- de som går: kroppen, kläderna och det de har med sig ----------
  //
  // En som går ritas i centimeter (fötterna i 0, vänd åt höger) som delar i den ordning de fylls i, det bortre
  // först: det som dras efter (dragkärran, pulkan), bortre benet och armen, ryggsäcken, närmre benet, kroppen
  // och huvudet, närmre armen och det som hålls i den, och sist det som går före (hunden, barnvagnen, cykeln).
  // Delarnas grupp (g) säger hur de rör sig (ritaDelar): benen i höften, knät och fotleden, armarna i axeln och
  // armbågen, det som hålls med armen i en fast vinkel (fast, GREPP), det som hänger i handen (hang: väskan och
  // påsen hänger rakt ner), paraplyet (par), hundens ben (hund) och kropp (hkropp), och det som står på marken
  // och inte gungar med höften (mark) med hjul som rullar (hjul).
  const LARP = (w) => `M${r1(-7.5 * w)} -6 H${r1(7.5 * w)} Q${r1(8 * w)} 22 ${r1(5.8 * w)} ${GANG.LAR} Q0 ${GANG.LAR + 5} ${r1(-5.6 * w)} ${GANG.LAR} Q${r1(-8 * w)} 22 ${r1(-7.5 * w)} -6 Z`;
  const SMAP = (w) => { const u = w > 1.1 ? 1.8 : 0; return `M${r1(-5.6 * w)} -2 Q0 -5 ${r1(5.8 * w)} -2 L${r1(4.4 * w + u)} ${GANG.SMA - 3 + u} H${r1(-3.6 * w - u)} Z`; };
  const SHORTS = (w) => `M${r1(-8 * w)} -7 H${r1(8 * w)} Q${r1(8.6 * w)} 8 ${r1(7.6 * w)} 19 Q0 22 ${r1(-7.4 * w)} 19 Q${r1(-8.6 * w)} 8 ${r1(-8 * w)} -7 Z`;
  const SKO = 'M-4.6 -4 H4.6 Q15 -3.5 16.5 3 V7 H-6.5 Q-7 1 -4.6 -4 Z';
  const SNEAKER = 'M-5.2 -5 H5 Q15.5 -4 17.4 2 V7 H-7.2 Q-7.8 0 -5.2 -5 Z';
  const KANGA = `M-5.2 ${GANG.SMA - 13} H5.4 L5.8 ${GANG.SMA + 1} H-5.4 Z`;
  const STOVEL = `M-6.2 ${GANG.SMA - 25} H6.4 L6.4 ${GANG.SMA + 1} H-6 Z`;
  const SOCKA = `M-3.9 ${GANG.SMA - 8} H4.5 L4.5 ${GANG.SMA} H-3.9 Z`;
  // (platåskorna, nittiotalets sista år: ovandelen högt upp på en tjock vit sula)
  const PLATA = 'M-5.6 -8.6 H5 Q14.6 -7.8 16.4 -2.2 V-1 H-7 Q-7.6 -5 -5.6 -8.6 Z';
  const PLATA_SULA = 'M-7.6 -1.4 H17 Q18.4 2.8 17.6 7 H-7.8 Q-8.4 2.8 -7.6 -1.4 Z';
  const OVER = 'M-6 0 H6 Q6.4 16 5.4 29 Q0 33.5 -5.2 29 Q-6.4 16 -6 0 Z';
  const ARMEL = 'M-6.6 -1 H6.6 Q7.1 7 6.4 13.5 Q0 16 -6.1 13.5 Q-7.1 7 -6.6 -1 Z';
  const UNDER = 'M-5.2 -2.5 Q0 -5 5.4 -2.5 L4.6 27 H-4.4 Z';
  const HUVUD = 'M-9.5 -163 Q-10.5 -177 0 -178 Q10 -178 10.5 -169 Q11 -166 13.6 -162.5 Q12 -161 10.6 -160.6 Q11.4 -156 7 -154.5 Q2 -153 -3 -154 Q-9 -156 -9.5 -163 Z';
  // Huvudet i profil med en egen näsa och haka (ansiktsDrag), och käken nerfälld d cm när munnen är öppen (pratar,
  // skrattar, gäspar). Näsan från pannan (10.5, −169) till under näsan, hakan därifrån till nacken.
  const NASOR = {
    rak: 'Q11 -166 13.6 -162.5 Q12 -161 10.6 -160.6',
    liten: 'Q11 -165.6 12.6 -162.6 Q11.8 -161.2 10.6 -160.8',
    uppat: 'Q11.4 -165.2 13.4 -163.6 Q13 -161.2 10.6 -160.8',
    stor: 'Q11.8 -166.8 15.4 -162 Q13.6 -160.2 10.6 -160.4',
    krok: 'Q13 -168 14.8 -163.4 Q14.6 -161.2 12.4 -161 Q11.2 -160.8 10.6 -160.6',
    knol: 'Q11 -166.6 12.6 -164.4 Q15 -164 14.6 -161.6 Q13.6 -160 10.6 -160.6',
  };
  function huvudForm(nasa, haka, d = 0) {
    const y = (v) => r1(v + d);
    const nacke = r1(-154 + d * 0.5);
    const k = haka === 'svag' ? `Q10.4 ${y(-156.6)} 6 ${y(-155.2)} Q1.6 ${y(-154)} -3 ${nacke}`
      : haka === 'stark' ? `Q12.2 ${y(-155.6)} 8.6 ${y(-153.4)} Q3 ${y(-152.2)} -3 ${nacke}`
        : haka === 'dubbel' ? `Q11.6 ${y(-156.6)} 8.4 ${y(-155.4)} Q8.8 ${y(-152.6)} 4 ${y(-152)} Q0 ${y(-152.4)} -3 ${nacke}`
          : `Q11.4 ${y(-156)} 7 ${y(-154.5)} Q2 ${y(-153)} -3 ${nacke}`;
    return `M-9.5 -163 Q-10.5 -177 0 -178 Q10 -178 10.5 -169 ${NASOR[nasa] || NASOR.rak} ${k} Q-9 -156 -9.5 -163 Z`;
  }
  // jackans nedre kant (cm över marken, negativt uppåt): kappor till knät, jackor till höften
  const HEM = { kappa: -40, trench: -44, regn: -60, dun: -86, kort: -90, skinn: -93, bomber: -95, jeans: -93, vind: -91, trackdrakt: -92, luv: -88, falt: -80, kavaj: -82, tshirt: -92, skjorta: -90, overall: -90, olje: -78, uniform: -88, arbete: -90, polis: -84, tomte: -80 };
  const HAR = {
    kort: 'M-10 -160 Q-12 -179.5 1 -179.5 Q11 -179 11 -170 Q6 -173 1 -170 Q-3 -166 -5 -160 Q-7 -157 -10 -155 Z',
    gel: 'M-10 -160 Q-12 -178 -6 -181 L-4 -186 L-1 -181.5 L2 -187 L4 -181.5 L7.5 -185.5 L8 -180 Q11.5 -178 11 -170 Q6 -173 1 -170 Q-3 -166 -5 -160 Q-7 -157 -10 -155 Z',
    page: 'M-11 -152 Q-13.5 -166 -10 -175 Q-4 -181.5 3 -180.5 Q11.5 -179 12 -169.5 Q7 -173 2 -170.5 Q-1 -166 0 -158 Q0 -153 -2 -151.5 Q-7 -150 -11 -152 Z',
    lockar: 'M-13 -150 Q-19 -160 -14 -171 Q-12 -183 -1 -184 Q11 -184.5 13 -173 Q14 -169 12 -167.5 Q7 -172 2 -169.5 Q-2 -165 -2 -158 Q-3 -151 -7 -147 Q-11 -146 -13 -150 Z',
    flint: 'M-10 -157 Q-11.5 -167 -7.5 -171 Q-4 -168 -4.5 -162 Q-5 -158 -6.5 -155.5 Z',
    knut: 'M-10 -160 Q-12 -179.5 1 -179.5 Q11 -179 11 -170 Q6 -173 1 -170 Q-3 -166 -5 -160 Q-7 -157 -10 -155 Z M-17.5 -176 a6 5.6 0 1 0 12 0 a6 5.6 0 1 0 -12 0 Z',
    afro: 'M-12 -152 Q-21 -160 -18 -174 Q-14 -190 1 -191 Q15 -191 17 -177 Q18 -170 13.5 -167 Q7 -173 2 -170 Q-2 -165 -3 -158 Q-5 -151 -12 -152 Z',
    // (tuppkammen: en kam av spetsar från pannan till nacken, sidorna rakade)
    tupp: 'M-10 -164 Q-12 -175 -8 -181 L-12 -192 L-3.5 -186 L-3.5 -198 L1.5 -187.5 L5 -197 L6.8 -185.5 L13 -190 L10 -178.5 Q11 -175 10.5 -172 Q5 -177.5 -1 -177.5 Q-6.5 -176.5 -10 -164 Z',
    // (2026-11-28: bakåtkammat med gelé, som på brattarna vid Stureplan, och raggarnas och rockabillykillarnas
    // flottfrilla med luggen i en våg framåt)
    bakat: 'M-10 -160 Q-12.6 -178 -2.5 -180.6 Q7.6 -181.6 11.4 -174 Q8 -175.6 3.4 -174.8 Q-1.6 -173.6 -4.4 -167 Q-6.6 -160 -10 -155 Z',
    flott: 'M-10 -160 Q-12.4 -178.5 -3.4 -183 Q5.6 -187.4 13.2 -183.6 Q15.8 -181 12.6 -178.2 Q11.2 -176 10.8 -172.6 Q6 -175 1.4 -172.4 Q-3 -167 -5 -160 Q-7 -157 -10 -155 Z',
  };
  // håret som syns bakom och under mössan
  const HAR_BAK = {
    lang: 'M-10 -160 Q-13 -150 -9 -139 L-3 -141 Q-6 -150 -5 -160 Z',
    hockey: 'M-10 -161 Q-12.5 -152 -11 -146 Q-8 -144.5 -4.5 -147.5 Q-5.5 -153 -5 -160 Z',
    svans: 'M-9 -173 Q-19 -172 -19.5 -158 Q-19 -149 -15 -146 Q-15.5 -156 -8.5 -165 Z',
  };
  // Håret under en mössa, keps eller hatt: det som syns under kanten (nacken, luggen, lockarna och afron som väller
  // fram bakom och under). Det som annars skulle sticka upp genom kullen trycks ner: tuppkammen och gelens spetsar
  // blir kort hår, knuten sitter lågt i nacken (figurDelar), och sidhåret, lockarna och afron når högst till huvudets topp.
  const HAR_UNDER = {
    kort: HAR.kort, gel: HAR.kort, tupp: HAR.kort, flint: HAR.flint,
    page: 'M-11 -152 Q-13.5 -166 -10 -174.5 Q-4.5 -179.6 2.5 -179 Q10.5 -178.2 11.4 -169.5 Q7 -173 2 -170.5 Q-1 -166 0 -158 Q0 -153 -2 -151.5 Q-7 -150 -11 -152 Z',
    lockar: 'M-13 -150 Q-19 -160 -14.6 -170.5 Q-13 -178.6 -3 -179.4 Q9.6 -179.8 12.2 -172 Q13.4 -169 12 -167.5 Q7 -172 2 -169.5 Q-2 -165 -2 -158 Q-3 -151 -7 -147 Q-11 -146 -13 -150 Z',
    afro: 'M-12 -152 Q-21.5 -158.5 -20 -168 Q-18.6 -177 -9 -178.6 Q4 -180.4 11.4 -175.6 Q14.6 -172 13.5 -167 Q7 -173 2 -170 Q-2 -165 -3 -158 Q-5 -151 -12 -152 Z',
    knut: HAR.kort, bakat: HAR.kort, flott: HAR.kort,
  };
  // Var det man har på huvudet är högst (cm), för bygeln på öronmuffarna och hörlurarna: håret utan mössa, annars
  // mössans kulle
  const HAR_TOPP = { kort: -179.6, gel: -181.4, page: -181.4, lockar: -184, afro: -190.8, flint: -178.2, knut: -179.6, tupp: -179, bakat: -180.8, flott: -186.4 };
  const HATT_TOPP = { mossa: -188.5, oron: -188.5, slak: -189.4, docker: -187.6, pals: -191.4, keps: -180, bakkeps: -180, kepa: -181.4, basker: -184, hatt: -186.6, fiskar: -184, skarm: -185.6, student: -185, tomte: -190 };
  // Armarna som håller något: vinkeln i axeln och armbågen (grader; framåt negativt) och var handen då är
  const GREPP = { koppel: [-12, -35], dras: [-50, -6], handBak: [16, -12], handFram: [-16, -14], barnBak: [30, -6], barnFram: [-80, -6], mobil: [-70, -153], glass: [-14, -96], hand: [-5, -8], vagn: [-40, -30], cykel: [-35, -35], drar: [24, 6], upp: [-134, -71], under: [8, -66], barn: [-78, -10], pizza: [-8, -78], blommor: [-18, -98], rull: [-24, -42], karta: [-30, -70], skid: [-120, -20], bergs: [-175, -74], sack: [-39, -152], stod: [14, -100], brev: [6, -96] };
  const handVid = ([a, b]) => {
    const u = a * DEG; const w = (a + b) * DEG;
    return [1 - 29 * Math.sin(u) + 0.4 * Math.cos(w) - 31 * Math.sin(w), -142 + 29 * Math.cos(u) + 0.4 * Math.sin(w) + 31 * Math.cos(w)];
  };
  // en Path2D förstorad s gånger kring (cx, cy) (barnens huvud), och en ring (däcken)
  function skalad(d, s, cx, cy) {
    const p = new Path2D();
    p.addPath(typeof d === 'string' ? new Path2D(d) : d, new DOMMatrix([s, 0, 0, s, cx * (1 - s), cy * (1 - s)]));
    return p;
  }
  const ring = (cx, cy, r, r2) => {
    const p = new Path2D();
    p.arc(cx, cy, r, 0, 2 * Math.PI);
    p.moveTo(cx + r2, cy);
    p.arc(cx, cy, r2, 0, 2 * Math.PI, true);
    return p;
  };
  // Hundarna (cm, vända åt höger, tassarna i 0, kroppens mitt x0 framför den som går): kroppen [x, y, rx, ry],
  // huvudet [x, y, r], benens bredd, och hur många travsteg de tar på människans dubbelsteg (n); nosen (från
  // huvudets mitt), nostippen (spets), öronen (ora: hängande med längden, uppstående med höjden, collieöron som viker
  // sig, vinthundens bakåtvikta) och svansen.
  const HUNDAR = {
    lab: { kr: [0, -40, 27, 11.5], hu: [31, -54, 9.2], ben: 6.4, n: 2.8, x0: 68, nos: 'M4 -3.5 L15 0 Q16.5 5 12 6 L3 6.5 Z', spets: [15.5, 1], ora: ['hang', 0.95], svans: 'otter' },
    schafer: { kr: [0, -46, 29, 12], hu: [34, -64, 8.8], ben: 6.6, n: 2.5, x0: 72, nos: 'M4 -3.5 L17 2 L15 5.5 L3 5 Z', spets: [16.5, 2.4], ora: ['upp', 10], svans: 'yvig' },
    tax: { kr: [0, -14.5, 22, 6.5], hu: [25, -21, 6], ben: 3.8, n: 6, x0: 62, nos: 'M3 -2.5 L13 1.5 L12 4 L2 4 Z', spets: [12.6, 2], ora: ['hang', 0.95], svans: 'tax' },
    terrier: { kr: [0, -19, 15, 7.5], hu: [18, -28, 6.8], ben: 4.2, n: 4.6, x0: 58, nos: 'M4 -2 L10 1 Q10.5 6.5 5 6.5 Z', spets: [10, 1.6], ora: ['upp', 6], svans: 'upp' },
    pudel: { kr: [0, -31, 15, 8.5], hu: [19, -45, 6.4], ben: 3, n: 3.6, x0: 60, nos: 'M3 -2 L12 1 L11 3.5 L3 3.5 Z', spets: [11.8, 1.6], ora: ['hang', 0.95], svans: 'pompom' },
    // (dalmatinern, nittiotalets hund efter filmen, och cockerspanieln med de långa öronen)
    dalm: { kr: [0, -44, 26, 10.5], hu: [31, -58, 8.4], ben: 5.6, n: 2.7, x0: 68, nos: 'M4 -3.2 L14.6 0.4 Q15.6 4.6 11.6 5.4 L3 5.6 Z', spets: [15.2, 1.4], ora: ['hang', 0.95], svans: 'dalm' },
    cocker: { kr: [0, -26, 18, 8.5], hu: [21, -38, 7], ben: 4.4, n: 4, x0: 60, nos: 'M3 -2.6 L11 0.6 Q11.5 5 7 5.4 L2 5 Z', spets: [10.6, 1.4], ora: ['hang', 1.9], svans: 'cocker' },
    // (2026-11-19: collien med kragen, boxern, mopsen, yorkshireterriern med rosetten, jämthunden med svansen i en
    // ring, whippeten, corgin på sina korta ben och sankt bernhardshunden)
    collie: { kr: [0, -44, 25, 11.5], hu: [31, -60, 7.4], ben: 5, n: 2.6, x0: 70, nos: 'M3 -3 L18 1.6 Q18.6 3.6 17 4.4 L3 5 Z', spets: [17.8, 2.2], ora: ['vik'], svans: 'yvig' },
    boxer: { kr: [0, -45, 24, 12.5], hu: [30, -61, 8.4], ben: 6, n: 2.6, x0: 68, nos: 'M3.5 -3.4 L10.5 -2.4 Q11.8 2 11 6.4 Q7 7.8 3.5 7 Z', spets: [10.8, -1.6], ora: ['hang', 0.55], svans: 'kort' },
    mops: { kr: [0, -20, 13.5, 8.5], hu: [16, -31, 7], ben: 3.6, n: 5, x0: 54, nos: 'M4.5 -2.4 L8.6 -1.4 Q9.2 1.8 8.4 4.2 Q6 5 4.4 4.4 Z', spets: [8.6, -0.8], ora: ['hang', 0.45], svans: 'ring' },
    yorkie: { kr: [0, -15, 10, 5.5], hu: [11.5, -23, 5.2], ben: 2.4, n: 6.2, x0: 50, nos: 'M2.6 -1.8 L8 0.8 L7.6 3 L2.6 3.2 Z', spets: [7.8, 1.3], ora: ['upp', 4.5], svans: 'upp' },
    spets: { kr: [0, -44, 24, 10.5], hu: [29, -58, 7.8], ben: 5.6, n: 2.6, x0: 68, nos: 'M3.4 -3 L14 0.6 L13 4 L3 4.6 Z', spets: [13.8, 1.6], ora: ['upp', 7.5], svans: 'ring' },
    vinthund: { kr: [0, -41, 19, 8], hu: [26, -56, 5.6], ben: 3.2, n: 2.4, x0: 66, nos: 'M2.4 -2.4 L15 0.8 L14 3 L2 3.6 Z', spets: [14.8, 1.4], ora: ['ros'], svans: 'tunn' },
    corgi: { kr: [0, -17, 19, 8], hu: [22, -30, 7], ben: 4.6, n: 5, x0: 58, nos: 'M3 -2.4 L12 1.2 L11 3.6 L2.6 4 Z', spets: [11.8, 1.6], ora: ['upp', 9], svans: 'ingen' },
    bernhard: { kr: [0, -50, 30, 14.5], hu: [37, -66, 10.5], ben: 8.4, n: 2.1, x0: 78, nos: 'M5 -3.4 L15 -1.4 Q17.4 3.4 15 8.6 Q9 10.4 4 9.4 Z', spets: [15.8, -0.6], ora: ['hang', 1.15], svans: 'tung' },
  };
  // Hur hundarna går (hu.gang). Benen: hur stor del av varvet tassen står i marken (st), hur högt den lyfts (ly, del av
  // benets längd), hur långt bakom bogen de står (bak, del av steget: den som drar tar spjärn) och benens ordning (fas:
  // bortre bak, bortre fram, närmre bak, närmre fram; travet diagonalt, skritten ett i taget, valpen och galoppen
  // bakbenen ihop och frambenen ihop). Kroppen: hur mycket den gungar (bob, del av höjden; galopp: en gång per varv),
  // tippar fram (tipp och tippA, grader) och vaggar (vagg, grader), hur mycket lägre den går (ned, cm). Huvudet (hv,
  // grader, plus är nedåt; nickA nickar med stegen, nosar ner mot marken en stund i taget) och svansen (vs hur den hålls,
  // grader, plus är uppåt; va och vf hur mycket och hur fort den viftar). steg: fler och kortare steg än i travet;
  // fram: hur mycket längre fram (cm); koppel: hur mycket kopplet hänger (cm; 0 sträckt).
  const HGANG = {
    trav: { st: 0.5, ly: 0.3, bak: 0, fas: [0.5, 0, 0, 0.5], bob: 0.035, tipp: 0, tippA: 0, vagg: 0, ned: 0, hv: 0, nickA: 0, vs: 0, va: 9, vf: 1.4, steg: 1, fram: 0, koppel: 10 },
    skritt: { st: 0.64, ly: 0.2, bak: 0, fas: [0.5, 0.75, 0, 0.25], bob: 0.014, tipp: 0, tippA: 0, vagg: 1.2, ned: 0, hv: 7, nickA: 3, vs: -12, va: 5, vf: 0.7, steg: 1.35, fram: -6, koppel: 16 },
    tripp: { st: 0.44, ly: 0.42, bak: 0, fas: [0.5, 0, 0, 0.5], bob: 0.065, tipp: 0, tippA: 0, vagg: 0, ned: 0, hv: -3, nickA: 1.5, vs: 12, va: 14, vf: 2.8, steg: 1.25, fram: 0, koppel: 9 },
    drar: { st: 0.6, ly: 0.24, bak: 0.45, fas: [0.5, 0, 0, 0.5], bob: 0.03, tipp: 5, tippA: 0, vagg: 0, ned: 2.5, hv: -6, nickA: 0, vs: 22, va: 2, vf: 1, steg: 1.15, fram: 16, koppel: 0 },
    nosar: { st: 0.58, ly: 0.22, bak: 0, fas: [0.5, 0.75, 0, 0.25], bob: 0.018, tipp: 2, tippA: 0, vagg: 0, ned: 0.5, hv: 10, nickA: 0, vs: 18, va: 12, vf: 2.2, steg: 1.3, fram: -4, koppel: 18, nos: true },
    valp: { st: 0.38, ly: 0.42, bak: 0, fas: [0.06, 0.52, 0, 0.46], bob: 0.1, tipp: 0, tippA: 6, vagg: 0, ned: 0, hv: -5, nickA: 4, vs: 16, va: 22, vf: 4.4, steg: 0.95, fram: -10, koppel: 8, galopp: true },
    galopp: { st: 0.36, ly: 0.36, bak: 0, fas: [0.1, 0.56, 0, 0.46], bob: 0.06, tipp: 0, tippA: 5, vagg: 0, ned: 0, hv: -3, nickA: 3, vs: 6, va: 8, vf: 2, steg: 0.75, fram: 8, koppel: 6, galopp: true },
    vagg: { st: 0.5, ly: 0.26, bak: 0, fas: [0.5, 0, 0, 0.5], bob: 0.025, tipp: 0, tippA: 0, vagg: 4.5, ned: 0, hv: -2, nickA: 2, vs: 0, va: 6, vf: 2, steg: 1.25, fram: 0, koppel: 9 },
  };
  // en Path2D flyttad till (x, y)
  const flytt = (d, x, y) => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([1, 0, 0, 1, x, y])); return p; };

  // Kläderna i ljuset L: på kvällen mörka, men färgerna syns svagt (NATTF) i lyktornas och fönstrens sken,
  // så att en röd dunjacka och en gul regnrock går att skilja från en svart kappa (morkna mörkar dem sedan
  // efter hur långt från ljuset de går).
  // (framför huset i sitt blå kvällsljus, ljuset(), syns de mer)
  const NATTF = 0.24;
  const klarL = (L) => (c) => mix(mix(L.natt || '#07080b', c, (L.nattf || NATTF) + (1 - (L.nattf || NATTF)) * L.dag), '#ffb060', 0.03 * (1 - L.dag));
  // (en kraftig eller smal överkropp: delarna från i0 dras ut på bredden b kring kroppens mitt, utom benen,
  // armarna och det som hålls i dem)
  function bredda(D, i0, b, alla = false) {
    if (!b || b === 1) return;
    const m = new DOMMatrix([b, 0, 0, 1, 0, 0]);
    for (let i = i0; i < D.length; i++) {
      const p = D[i];
      if (!alla && p.g !== '' && p.g !== 'kjolF' && p.g !== 'kjolB') continue;
      const q = new Path2D();
      q.addPath(p.d, m);
      p.d = q;
    }
  }
  // Paraplyets duk sett från sidan, en kupol kring skaftet (x 24): r halva bredden, h höjden och y0 kanten
  // (cm), n kilar runt om (hälften syns). Ger konturen med bågarna mellan spetsarna (duk), varannan kil
  // (kilar, för de tvåfärgade), spröten (sprot), spetsarna (spets) och toppen (topp).
  function parForm(r, h, y0, n) {
    const P = (a, f) => [24 + r * Math.sin(a) * Math.cos(f), y0 - h * Math.cos(a)];
    const pt = ([x, y]) => `${r1(x)} ${r1(y)}`;
    const ner = (f) => [...Array(9)].map((_, i) => P((i / 8) * Math.PI / 2, f));
    const fs = [...Array(n / 2 + 1)].map((_, i) => Math.PI * (1 - i / (n / 2)));
    const spets = fs.map((f) => P(Math.PI / 2, f));
    const bage = (a, b) => `Q${r1((a[0] + b[0]) / 2)} ${r1(y0 - Math.max(2.5, 0.16 * Math.abs(b[0] - a[0])))} ${pt(b)}`;
    const vanster = ner(Math.PI).reverse();
    let duk = `M${vanster.map(pt).join(' L')} L${ner(0).slice(1).map(pt).join(' L')}`;
    for (let i = spets.length - 1; i > 0; i--) duk += ` ${bage(spets[i], spets[i - 1])}`;
    let kilar = '';
    for (let i = 0; i < fs.length - 1; i += 2) {
      kilar += `M${ner(fs[i]).reverse().map(pt).join(' L')} L${ner(fs[i + 1]).slice(1).map(pt).join(' L')} ${bage(spets[i + 1], spets[i])} Z `;
    }
    const sprot = fs.map((f) => `M${ner(f).map(pt).join(' L')}`).join(' ');
    return { duk: `${duk} Z`, kilar, sprot, spets, topp: y0 - h };
  }
  const PARAPLY = {
    golf: parForm(84, 46, -208, 8),
    liten: parForm(50, 26, -204, 12),
    bubbla: parForm(44, 64, -158, 16),
  };

  // Volymen (2026-12-31): varje del av en figur är rundad – ljus från vänster uppifrån, skugga på andra sidan och en
  // svag reflex i kanten – i stället för en platt färg, som sakerna inne. Formens ruta (ruta) räknas ur kurvans punkter,
  // och toningen görs en gång per del, håll och mörker (volym).
  const RUTOR = new Map();
  function ruta(d) {
    if (typeof d !== 'string') return null;
    if (RUTOR.has(d)) return RUTOR.get(d);
    let [x, y, x0, y0, x1, y1, sx, sy] = [0, 0, 1e9, 1e9, -1e9, -1e9, 0, 0];
    const med = (a, b) => { if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; };
    for (const [, k, r] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const n = (r.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
      const K = k.toUpperCase();
      const rel = k !== K;
      const steg = { M: 2, L: 2, T: 2, H: 1, V: 1, Q: 4, S: 4, C: 6, A: 7, Z: 0 }[K];
      if (!steg) { x = sx; y = sy; continue; }
      for (let i = 0; i + steg <= n.length; i += steg) {
        const p = n.slice(i, i + steg);
        const [bx, by] = rel ? [x, y] : [0, 0];
        if (K === 'H') x = bx + p[0];
        else if (K === 'V') y = by + p[0];
        else {
          if (K === 'A') { const [ex, ey] = [bx + p[5], by + p[6]]; const h = Math.hypot(ex - x, ey - y) / 2; if (p[0] > h * 0.98) med((x + ex) / 2, (y + ey) / 2 - p[1]), med((x + ex) / 2, (y + ey) / 2 + p[1]); }
          else for (let q = 0; q < p.length - 2; q += 2) med((x + 2 * (bx + p[q]) + bx + p[p.length - 2]) / 4, (y + 2 * (by + p[q + 1]) + by + p[p.length - 1]) / 4);
          x = bx + p[steg - 2];
          y = by + p[steg - 1];
        }
        if (K === 'M' && !i) { sx = x; sy = y; }
        med(x, y);
      }
    }
    const b = x1 > x0 ? [x0, y0, x1, y1] : null;
    RUTOR.set(d, b);
    return b;
  }
  let HALLET = 1; // åt vilket håll figuren som ritas är vänd (ritaFigur): ljuset kommer alltid från vänster i bilden
  let TON = null;
  function volym(p, f, z) {
    const i = (HALLET > 0 ? 0 : 4) + z;
    if (!p.v) p.v = [];
    if (p.v[i]) return p.v[i];
    if (!TON) TON = document.createElement('canvas').getContext('2d');
    const [x0, y0, x1, y1] = p.b;
    const w = x1 - x0;
    const h = y1 - y0;
    const lj = (k) => mix(f, '#fff3e0', k);
    const mk = (k) => mix(f, '#0a0a12', k);
    let g;
    if (p.g === 'huvud' && w > 9 && h > 9 && h < 2 * w && w < 2.2 * h) {
      const r = Math.max(w, h) * 0.5;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const ljx = cx - HALLET * r * 0.42;
      g = TON.createRadialGradient(ljx, cy - r * 0.45, r * 0.05, cx - HALLET * r * 0.12, cy - r * 0.1, r * 1.35);
      g.addColorStop(0, lj(0.2)); g.addColorStop(0.35, lj(0.07)); g.addColorStop(0.62, f); g.addColorStop(0.9, mk(0.32)); g.addColorStop(1, mk(0.4));
    } else {
      const [a, b] = HALLET > 0 ? [x0, x1] : [x1, x0];
      const ned = Math.min(h, w) * 0.35;
      g = TON.createLinearGradient(a, (y0 + y1) / 2 - ned / 2, b, (y0 + y1) / 2 + ned / 2);
      g.addColorStop(0, lj(0.02)); g.addColorStop(0.2, lj(0.15)); g.addColorStop(0.48, f); g.addColorStop(0.82, mk(0.38)); g.addColorStop(1, mk(0.26));
    }
    p.v[i] = g;
    return g;
  }
  // (det som ligger över något annat lägger en smal skugga på det)
  const OVERDEL = new Set(['armF', 'huvud', 'fast', 'kjolF', 'par']);

  function figurDelar(o, L) {
    const t = klarL(L);
    const bak = (c) => mix(t(c), '#000000', 0.32);
    const D = [];
    const P2 = (d) => (typeof d === 'string' ? new Path2D(d) : d);
    const del = (d, f, g = '', x = {}) => { const b = x.a == null && !x.lys ? ruta(d) : null; D.push({ d: P2(d), f, g, b: b && b[2] - b[0] > 5 && b[3] - b[1] > 4 ? b : null, ...x }); };
    const drag = (d, s, w, x = {}) => D.push({ d: P2(d), s, w, g: '', ...x });
    // (barnen har större huvud)
    const H = o.barn ? (d) => skalad(d, 1.3, 1, -150) : P2;
    // (huvudet för sig: det kan nicka, nick i stalln)
    const hd = (d, f, x = {}) => del(H(d), f, 'huvud', x);
    const hdr = (d, s, w, x = {}) => drag(H(d), s, w, { g: 'huvud', ...x });
    const stil = o.stil || (o.lang ? 'kappa' : 'kort');
    const nere = HEM[stil] ?? -84;
    const lang = nere > -70;
    const skugga = (x, rx) => del(ell(x, 1, rx, 3), '#000000', 'mark', { a: 0.2, inre: true });

    // ett hjul som rullar (däck, fälg, ekrar och nav), mitten r över marken i x
    const hjul = (x, r, c1 = '#1a1a1a', c2 = '#b4b4b4', ek = 8) => {
      del(ring(x, -r, r, r - 2.6), t(c1), 'mark');
      del(ring(x, -r, r - 3.2, r - 4.6), t(c2), 'mark', { inre: true });
      let s = '';
      for (let i = 0; i < ek; i++) {
        const a = (i / ek) * Math.PI;
        const c = Math.cos(a) * (r - 3.6); const sn = Math.sin(a) * (r - 3.6);
        s += `M${r1(-c)} ${r1(-sn)} L${r1(c)} ${r1(sn)} `;
      }
      drag(s, t(c2), 0.7, { g: 'hjul', px: x, py: -r, r, inre: true, a: 0.75 });
      del(ell(x, -r, 2.2, 2.2), t(c2), 'mark', { inre: true });
    };

    // --- det som dras efter (i den bortre handen)
    if (o.vagn && o.vagn.typ === 'karra') {
      const [hx, hy] = handVid(GREPP.drar);
      const ax = -60; const ay = -9;
      const dx = ax - hx; const dy = ay - hy;
      const n = [-dy / Math.hypot(dx, dy), dx / Math.hypot(dx, dy)];
      const Q = (s, w) => `${r1(hx + dx * s + n[0] * w)} ${r1(hy + dy * s + n[1] * w)}`;
      skugga(ax - 4, 14);
      drag(`M${r1(hx)} ${r1(hy)} L${ax} ${ay}`, t('#2a2a2e'), 2.2, { g: 'mark' });
      // (tidningsbudets kärra: buntarna med morgonens tidningar sticker upp ur säcken)
      if (o.vagn.tidn) {
        del(`M${Q(0.17, 2)} L${Q(0.3, 2)} L${Q(0.3, 13)} L${Q(0.19, 13)} Z M${Q(0.2, 14)} L${Q(0.3, 14)} L${Q(0.3, 25)} L${Q(0.22, 25)} Z`, t('#e6e2d4'), 'mark');
        drag(`M${Q(0.18, 7)} L${Q(0.3, 7)} M${Q(0.21, 19)} L${Q(0.3, 19)}`, t('#8a8a84'), 1, { g: 'mark', inre: true });
      }
      del(`M${Q(0.28, 0)} L${Q(0.93, 0)} L${Q(0.93, 25)} Q${Q(0.6, 29)} ${Q(0.26, 27)} Z`, t(o.vagn.f), 'mark');
      drag(`M${Q(0.3, 8)} L${Q(0.9, 8)} M${Q(0.29, 17)} L${Q(0.9, 17)}`, t(o.vagn.f2), 1.6, { g: 'mark', inre: true, a: 0.7 });
      drag(`M${Q(0.5, 0)} L${Q(0.5, 27)} M${Q(0.72, 0)} L${Q(0.72, 26.5)}`, t(o.vagn.f2), 1.1, { g: 'mark', inre: true, a: 0.5 });
      hjul(ax, 9, '#1a1a1a', '#8a8a8a', 4);
    } else if (o.vagn && o.vagn.typ === 'pulka') {
      const [hx, hy] = handVid(GREPP.drar);
      const fx = -82;
      skugga(fx - 38, 40);
      drag(`M${r1(hx)} ${r1(hy)} Q${r1((hx + fx) / 2)} -20 ${fx} -15`, t('#c8c0a8'), 1.2, { g: 'mark' });
      del(`M${fx - 76} -4 Q${fx - 78} -15 ${fx - 70} -16 H${fx - 14} Q${fx - 4} -16 ${fx} -26 Q${fx + 3} -11 ${fx - 10} -2 H${fx - 72} Q${fx - 76} -2 ${fx - 76} -4 Z`, t(o.vagn.f), 'mark');
      // barnet i pulkan: overall, mössa med tofs, stövlar
      del(`M${fx - 64} -15 Q${fx - 67} -44 ${fx - 52} -47 Q${fx - 38} -47 ${fx - 36} -30 L${fx - 34} -15 Z`, t(o.vagn.f2), 'mark');
      del(`M${fx - 40} -25 H${fx - 15} Q${fx - 11} -25 ${fx - 11} -20 V-15 H${fx - 40} Z`, t(o.vagn.f2), 'mark');
      del(ell(fx - 13, -19, 4, 5.5), t('#1a1a1a'), 'mark');
      del(`M${fx - 54} -50 H${fx - 47} V-44 H${fx - 54} Z`, bak(o.vagn.hud), 'mark');
      del(ell(fx - 50, -56, 8, 8.5), t(o.vagn.hud), 'mark');
      del(ell(fx - 44.5, -57, 0.8, 0.8), bak('#2a2018'), 'mark', { inre: true });
      del(`M${fx - 59} -56 Q${fx - 59.5} -70 ${fx - 50} -70 Q${fx - 40.5} -70 ${fx - 41} -57 Z`, t(o.vagn.f3), 'mark');
      del(ell(fx - 50, -72, 3.8, 3.5), t('#f3ead9'), 'mark');
      drag(`M${fx - 46} -40 Q${fx - 34} -33 ${fx - 28} -23`, t(o.vagn.f2), 4.4, { g: 'mark' });
    }

    // --- benen och armarna
    // (en kraftig har kraftigare ben, en smal smalare)
    const lb = 1 + ((o.bred || 1) - 1) * 0.6;
    const ben = (g, f) => {
      const w = (o.vidd || 1) * lb;
      if (o.ben === 'shorts') {
        del(LARP(lb), f(o.hud), g);
        del(SHORTS(w), f(o.byxa), g);
        del(SMAP(lb), f(o.hud), g, { led: 1 });
        if (o.strumpa) del(SOCKA, f(o.strumpa), g, { led: 1 });
      } else {
        const c = o.ben === 'kjol' ? o.strumpa : o.byxa;
        const ww = o.ben === 'kjol' ? 0.9 * lb : w;
        del(LARP(ww), f(c), g);
        del(SMAP(ww), f(c), g, { led: 1 });
      }
      // (hantverkarens byxor: knäskydden i fickorna över knät och tumstocken i benfickan; målarens färgstänk)
      if (o.snickar) {
        del(`M-6.6 ${GANG.LAR - 11} H6.8 V${GANG.LAR + 1} H-6.4 Z`, f('#18181a'), g, { inre: true });
        del('M-5.8 -2 H6.2 V9 H-5.4 Z', f('#18181a'), g, { led: 1, inre: true });
        if (g === 'benF') del('M1.6 11 H5.2 V27 H1.6 Z', f('#e8c020'), g, { inre: true });
      }
      if (o.flackar) {
        drag('M-3 12 h0.1 M4.4 21 h0.1 M-1 31 h0.1 M2 6 h0.1', f(o.flackar), 2.2, { g, inre: true });
        drag('M1 8 h0.1 M-2.4 20 h0.1', f(o.flackar), 1.8, { g, led: 1, inre: true });
      }
      if (o.skoStil === 'inlines') {
        // (inlines: kängan upp över fotleden, skenan och fyra hjul i neon, knäskydd)
        del(`M-6.6 ${GANG.SMA - 15} H6.6 L7.2 ${GANG.SMA + 1} H-6.6 Z`, f(o.sko), g, { led: 1 });
        if (o.skydd) del(ell(2.6, 3, 6.4, 6), f(o.skydd), g, { led: 1 });
        del('M-6.6 -5 H5 Q15.5 -4.5 17 2.5 V6.5 H-7.2 Q-7.6 0 -6.6 -5 Z', f(o.sko), g, { led: 2 });
        del('M-6.5 6 H16 V9.2 H-6.5 Z', f('#3a3a40'), g, { led: 2 });
        const hj = new Path2D();
        for (const x of [-4.2, 2.4, 9, 15]) hj.ellipse(x, 11.8, 3.2, 3.2, 0, 0, 2 * Math.PI);
        del(hj, f(o.hjul || '#e8d84a'), g, { led: 2 });
        return;
      }
      if (o.skoStil === 'stovel') del(STOVEL, f(o.sko), g, { led: 1 });
      else if (o.skoStil === 'kanga') del(KANGA, f(o.sko), g, { led: 1 });
      if (o.skoStil === 'plata') {
        del(PLATA, f(o.sko), g, { led: 2 });
        del(PLATA_SULA, f(o.sula || '#f0ece4'), g, { led: 2 });
        drag('M-7.6 2.6 H17.8', f('#000000'), 0.8, { g, led: 2, inre: true, a: 0.18 });
        return;
      }
      del(o.skoStil === 'sneaker' ? SNEAKER : SKO, f(o.sko), g, { led: 2 });
      if (o.skoStil === 'sneaker') drag('M-7 4.2 H17', f('#8a8a88'), 1.2, { g, led: 2, inre: true });
      if (o.dm) drag('M-6.5 4.2 H16', f('#c8a83a'), 0.8, { g, led: 2, inre: true });
      if (o.skoStil === 'stovel') drag(`M-5.6 ${GANG.SMA - 21} H6`, f('#000000'), 1, { g, led: 1, inre: true, a: 0.3 });
    };
    // något som hänger i handen: plastpåsen och portföljen
    const hanger = (g, f, x) => {
      const h = o.hang;
      const y = { ...x, led: 1, hang: true };
      if (h.typ === 'pase') {
        drag('M-5 7 Q-3 -3 0 -1 Q3 -3 5 7', f(h.f), 1.6, { g, ...y });
        del('M-11 5 H11 Q13 22 11 38 Q0 41 -11 38 Q-13 22 -11 5 Z', f(h.f), g, y);
        del('M-11.8 13 H11.9 V17.5 H-11.9 Z', f(h.f2), g, { ...y, inre: true });
      } else if (h.typ === 'sport') {
        // (bandybagen med två innebandyklubbor som sticker upp bakåt)
        drag('M-14 16 L-58 -26 M-8 18 L-50 -34', f('#1a1a1a'), 1.8, { g, ...y });
        drag('M-58 -26 l-7 2 M-50 -34 l-7 1', f(h.f2), 3.2, { g, ...y });
        drag('M-8 9 Q-6 -1 0 -1 Q6 -1 8 9', f('#141414'), 1.8, { g, ...y });
        del('M-28 7 H26 Q33 7 33 17 Q33 27 26 27 H-28 Q-35 27 -35 17 Q-35 7 -28 7 Z', f(h.f), g, y);
        drag('M-35 17 H33', f(h.f2), 1.6, { g, ...y, inre: true });
      } else if (h.typ === 'klapp') {
        // (en papperskasse med julklappar i, inslagna med snören som sticker upp)
        del('M-10 -3 H1 V9 H-10 Z', f(h.p1), g, y);
        del('M-2 -7 H9 V9 H-2 Z', f(h.p2), g, y);
        drag('M-4.5 -3 V9 M3.5 -7 V9 M-2 -2 H9', f('#e8c84a'), 1, { g, ...y, inre: true });
        drag('M-6 7 Q-4 -2 0 -1 Q4 -2 6 7', f(h.f), 1.4, { g, ...y });
        del('M-12 5 H12 L11 36 H-11 Z', f(h.f), g, y);
        drag('M-12 9 H12', f('#000000'), 1, { g, ...y, inre: true, a: 0.2 });
      } else if (h.typ === 'lada') {
        // (verktygslådan i plåt eller plast, med handtaget och locket)
        drag('M-6 5 Q-6 -1 0 -1 Q6 -1 6 5', f('#1a1a1a'), 2, { g, ...y });
        del('M-17 4 H17 V21 Q17 23 15 23 H-15 Q-17 23 -17 21 Z', f(h.f), g, y);
        drag('M-17 9 H17', f('#000000'), 1.1, { g, ...y, inre: true, a: 0.35 });
        del('M-2 7.4 H2 V11 H-2 Z', f('#b4b4b4'), g, { ...y, inre: true });
      } else if (h.typ === 'hink') {
        // (målarens hink med färg som har runnit över kanten)
        drag('M-9.5 9 Q0 -3 9.5 9', f('#6a6a6a'), 1.2, { g, ...y });
        del('M-9.5 6 H9.5 L8.4 25 H-8.4 Z', f(h.f), g, y);
        del('M-9.5 6 H9.5 V8.6 Q4 8 2.6 12.6 Q1.4 9 -3 9 Q-6 9.4 -9.5 8.6 Z', f(h.f2), g, { ...y, inre: true });
      } else if (h.typ === 'system') {
        // (en brun papperspåse, hopvikt upptill, med flaskhalsarna som sticker upp)
        del('M-4.6 -9 H-0.6 V5 H-4.6 Z', f(h.f2), g, y);
        del('M-4.2 -11.4 H-1 V-8.6 H-4.2 Z', f('#c8a83a'), g, y);
        del('M1.4 -5 H5.2 V5 H1.4 Z', f('#4a1e1a'), g, y);
        del('M-10 3 H10 L10.8 32 H-10.8 Z', f(h.f), g, y);
        drag('M-10 7 H10', f('#000000'), 0.9, { g, ...y, inre: true, a: 0.22 });
      } else if (h.typ === 'stavar') {
        // (skidstavarna, med trissorna nere vid marken)
        drag('M-1 -6 L-15 74 M2 -6 L-9 74', f('#2a2a30'), 1.4, { g, ...y });
        drag('M-17 68 h6 M-11 68 h6', f(h.f), 1.6, { g, ...y });
        del('M-2.5 -9 H3.5 V4 H-2.5 Z', f(h.f), g, y);
      } else {
        drag('M-5 5 Q-5 -1 0 -1 Q5 -1 5 5', f('#141414'), 1.8, { g, ...y });
        del('M-20 4 H20 Q22 4 22 6 V31 Q22 33 20 33 H-20 Q-22 33 -22 31 V6 Q-22 4 -20 4 Z', f(h.f), g, y);
        del(ell(0, 7.5, 1.8, 1.1), f('#b89a4a'), g, { ...y, inre: true });
      }
    };
    // en arm (F närmre, B bortre): pendlar, eller håller något (GREPP); kort ärm, vantar
    const arm = (sida, f) => {
      const gr = sida === 'F' ? o.gF : o.gB;
      const x = gr ? { px: 1, py: -142, rot: GREPP[gr][0], rot2: GREPP[gr][1] } : {};
      const g = gr ? 'fast' : sida === 'F' ? 'armF' : 'armB';
      const kort = stil === 'tshirt';
      del(OVER, f(kort ? o.hud : o.arm), g, x);
      if (kort) del(ARMEL, f(o.arm), g, x);
      if (kort && o.sverige) del('M-6.4 9.6 H6.6 L6.4 13.5 Q0 16 -6.1 13.5 Z', f(o.sverige), g, { ...x, inre: true });
      del(UNDER, f(kort ? o.hud : o.arm), g, { ...x, led: 1 });
      if (o.skydd) del('M-5 19 H5.2 L5 28 H-4.6 Z', f('#1a1a1e'), g, { ...x, led: 1 });
      // (turistkartan uppvikt framför en, med vikarna och en röd ring)
      if (gr === 'karta') {
        const b = { ...x, led: 1, hang: true };
        del('M-6 -22 H24 L23 6 H-5 Z', f('#ece6d2'), g, b);
        drag('M4 -22 L4.5 6 M14 -22 L13.6 6 M-5.5 -8 H23.5', f('#9aa0a8'), 0.8, { g, ...b, inre: true });
        drag('M-2 -16 Q6 -12 9 -4 Q14 0 20 -2', f('#5a8ac8'), 1.2, { g, ...b, inre: true });
        drag(ell(16, -12, 2.6, 2.2), f('#c8322a'), 1, { g, ...b, inre: true });
      }
      if (gr === 'mobil') {
        del('M-3 25 H3.4 V46 H-3 Z', f('#1a1a1e'), g, { ...x, led: 1 });
        drag('M2.4 46 V53', f('#1a1a1e'), 1.2, { g, ...x, led: 1 });
      }
      if (gr === 'glass') del('M-3.3 -3 H3.3 L0 9 Z', f('#c8964a'), g, { ...x, led: 1, hang: true });
      // (brevbärarens bunt med brev, upprätt i handen)
      if (gr === 'brev') {
        const b = { ...x, led: 1, hang: true };
        del('M-1 -12.4 H14.4 V1 H-1 Z', f('#d8dce6'), g, b);
        del('M-3 -10 H13 V3 H-3 Z', f('#ece8de'), g, b);
        drag('M0 -6 H9 M0 -3 H7', f('#7a7a80'), 0.7, { g, ...b, inre: true });
      }
      if (o.mansch) del('M-5 22 H5.3 V27.4 H-4.8 Z', f(o.mansch), g, { ...x, led: 1 });
      // (pizzakartongen på underarmen, blommorna i papper upprätt framför bröstet)
      if (gr === 'pizza') {
        del('M-27 -5.5 H9 V0.5 H-27 Z', f('#ece6d6'), g, { ...x, led: 1, hang: true });
        del('M-27 -3.2 H9 V-1.8 H-27 Z', f(o.pizza || '#c8322a'), g, { ...x, led: 1, hang: true, inre: true });
      }
      if (gr === 'blommor' && o.blommor) {
        const b = { ...x, led: 1, hang: true };
        for (const [bx, by, c] of [[-6, -27, 0], [1, -31, 1], [7, -26, 2], [-1, -24, 2], [4, -33, 0], [-5, -33, 1]]) del(ell(bx, by, 3.6, 3.4), f(o.blommor[c]), g, b);
        del('M-3.5 7 H3.5 L10.5 -24 Q0 -20 -10.5 -24 Z', f(o.blomPapper || '#e8e0cc'), g, b);
        drag('M-9 -23 Q-12 -29 -10 -33 M9 -23 Q12 -29 10 -32', f('#3a6a2a'), 1.6, { g, ...b });
      }
      // (händerna i fickorna, eller bara den ena: underarmen in mot fickan, utan hand; handen syns när den tas upp ur
      // fickan, om: 'fickaF' eller 'fickaB' i levande)
      const iFickan = !gr && (o.ficka || '').includes(sida);
      del(o.vante ? ell(0.4, 31.5, 5.2, 6.4) : ell(0.4, 31, 4.4, 5.6), f(o.vante || o.hud), g, { ...x, led: 1, ...(iFickan ? { om: `ficka${sida}` } : {}) });
      if (gr === 'glass') del(ell(0, -6.5, 4.6, 4.2), f(o.glassF || '#e8a0b0'), g, { ...x, led: 1, hang: true });
      if (o.hang && o.hang.sida === sida) hanger(g, f, x);
    };
    // paraplyets arm (sträckt och förkortad, som förut)
    const parArm = (f) => {
      del('M-6 0 H6 Q6.5 20 4.6 36 H-4.4 Q-6.5 20 -6 0 Z', f(o.arm), 'fast', { px: 3, py: -140, rot: -38 });
      del(ell(0, 39, 4.4, 5.4), f(o.vante || o.hud), 'fast', { px: 3, py: -140, rot: -38 });
    };

    ben('benB', bak);
    if (o.paraply && o.parHand === 'B') parArm(bak);
    else if (!(o.paraply && o.parHand === 'F' && !o.gB && !o.hang)) arm('B', bak);
    // Bergsprängaren på den bortre axeln, bakom huvudet: två högtalare, kassettluckan, handtaget i den bortre
    // handen och antennen
    if (o.bergs) {
      del('M-54 -168 Q-54 -172 -50 -172 H-2 Q2 -172 2 -168 V-148 Q2 -144 -2 -144 H-50 Q-54 -144 -54 -148 Z', t(o.bergs));
      del(ring(-41, -157, 9, 3.8), bak('#141416'), '', { inre: true });
      del(ring(-11, -157, 9, 3.8), bak('#141416'), '', { inre: true });
      del('M-30 -166 H-22 V-150 H-30 Z', bak('#2a2a30'), '', { inre: true });
      drag('M-44 -172 V-179 H-6 V-172', t('#2a2a30'), 2.4);
      drag('M-1 -172 L10 -198', t('#c8c8c8'), 1);
    }
    // skidorna på den bortre axeln, spetsarna framåt och uppåt, och bindningarna
    if (o.skidor) {
      const sk = (dy) => `M${-96} ${-111 + dy} L90 ${-198 + dy} Q99 ${-205 + dy} 101 ${-198 + dy} L91 ${-193 + dy} L-95 ${-106 + dy} Z`;
      del(sk(0), t(o.skidor));
      del(sk(5), bak(o.skidor));
      drag('M-6 -152 L4 -157 M-4 -147 L6 -152', t('#1a1a1a'), 2.4, { inre: true });
    }
    // (härifrån till huvudet: överkroppen, som dras ut på bredden, bredda)
    const iKropp = D.length;
    // gitarren i mjukt fodral på ryggen, halsen upp bakom huvudet
    if (o.gitarr) {
      del('M-33 -80 Q-37 -99 -28 -110 Q-35 -124 -26 -134 L-15 -190 Q-12 -196 -6.5 -193 L-11 -133 Q-3 -123 -9 -110 Q-1 -97 -10 -80 Q-21 -72 -33 -80 Z', t(o.gitarr));
      drag('M-30 -98 Q-20 -95 -11 -97', bak(o.gitarr), 1.2, { inre: true });
    }
    // Säcken på ryggen (lumparens gröna säck på väg hem på permis, tomtens säck med julklapparna): den hänger bakom
    // ryggen från den bortre axeln, och snöret går över axeln till den bortre handen (GREPP.sack)
    if (o.sack) {
      const st = o.sackStor ? 1.14 : 1;
      const S = (d) => skalad(d, st, -20, -158);
      del(S('M-34 -149 Q-37 -160 -25 -162 H-15 Q-6 -160 -7 -149 L-6 -106 Q-7 -96 -19 -95 H-27 Q-37 -96 -37 -106 Z'), t(o.sack));
      del(S('M-36 -128 Q-22 -125 -6.4 -128 L-6.3 -124 Q-22 -121 -36.4 -124 Z'), bak(o.sack), '', { inre: true, a: 0.6 });
      drag(S('M-31 -150 Q-29 -128 -32 -104 M-12 -150 Q-10 -128 -12 -102'), bak(o.sack), 0.9, { inre: true, a: 0.6 });
      del(S('M-24 -163 Q-20 -168 -16 -163 Z'), bak(o.sack));
    }
    // ryggsäcken (fyrkantig, med en rund märkesbricka)
    if (o.ryggsack) {
      del('M-28 -141 Q-28 -146 -23 -146 H-11 V-104 H-23 Q-28 -104 -28 -109 Z', t(o.ryggsack));
      del(ell(-19.5, -132, 2.6, 2.6), t('#e8e0c8'), '', { inre: true });
      drag('M-27 -116 H-12', bak(o.ryggsack), 1.2, { inre: true });
    }
    // Cykeln man sitter på (o.cykel; CYKLAR), mellan benen: hjulen som rullar, den bortre vevarmen, kedjan, ramen
    // (damcykeln med låga dubbelrör, herrcykeln med stång, mountainbiken grov och sluttande i neon, tävlingscykeln
    // tunn med böjt styre), stänkskärmarna, pakethållaren och korgen, sadeln, styret och den närmre vevarmen med pedalen
    // (vev: ett varv på ett varv i trampet). Sadeln under höften, vevlagret i VEV.
    if (o.cykel) {
      const C = o.cykel;
      const fr = t(C.f);
      const f2 = t(C.f2 || C.f);
      const sv = t('#1a1a1a');
      const kr = t('#b4b4b4');
      const m = { g: 'mark' };
      const typ = C.typ;
      const R0 = 33;
      const RA = -28;
      const FA = 78;
      skugga(25, 70);
      const dack = typ === 'mtb' ? 4.6 : typ === 'racer' ? 1.8 : 2.8;
      for (const x of [RA, FA]) {
        del(ring(x, -R0, R0, R0 - dack), sv, 'mark');
        del(ring(x, -R0, R0 - dack - 0.5, R0 - dack - 1.9), kr, 'mark', { inre: true });
        let e = '';
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI;
          const cc = Math.cos(a) * (R0 - dack - 1.2); const sn = Math.sin(a) * (R0 - dack - 1.2);
          e += `M${r1(-cc)} ${r1(-sn)} L${r1(cc)} ${r1(sn)} `;
        }
        drag(e, kr, 0.6, { g: 'hjul', px: x, py: -R0, r: R0, inre: true, a: 0.7 });
        del(ell(x, -R0, 2.4, 2.4), kr, 'mark', { inre: true });
      }
      // (stödhjulen på barnets cykel)
      if (C.stod) {
        drag(`M${RA} ${-R0} L${RA - 5} -9`, kr, 1.6, m);
        del(ring(RA - 5, -9, 9, 6.4), t('#2a2a30'), 'mark');
        del(ell(RA - 5, -9, 6.4, 6.4), t('#e8e4dc'), 'mark', { inre: true });
      }
      const vev = (rot0, f) => {
        del('M-1.8 -1.7 H16.5 V1.7 H-1.8 Z', f, 'vev', { px: VEV.x, py: VEV.y, rot0 });
        del('M13 -2.6 H20.5 V2.6 H13 Z', f, 'vev', { px: VEV.x, py: VEV.y, rot0 });
      };
      vev(Math.PI, bak('#3a3a40'));
      // kedjan och drevet
      del(ring(VEV.x, VEV.y, 9.5, 7.4), t('#5a5a60'), 'mark');
      drag(`M${VEV.x} ${VEV.y - 9.5} L${RA} ${-R0 - 4} M${VEV.x} ${VEV.y + 9.5} L${RA} ${-R0 + 4}`, t('#4a4a50'), 1, m);
      del(ell(RA, -R0, 4.2, 4.2), t('#5a5a60'), 'mark');
      // ramen
      const tj = typ === 'mtb' ? 4 : typ === 'racer' ? 2.4 : 3.2;
      const bb = `${VEV.x} ${VEV.y}`;
      let ram;
      let gaffel = `M66 -70 Q70 -46 ${FA} ${-R0}`;
      if (typ === 'dam' || typ === 'barn') ram = `M-3 -80 L${bb} M63 -79 Q34 -48 ${bb} M64 -73 Q38 -40 18 -27 M${bb} L${RA} ${-R0} M-3 -78 L${RA} ${-R0}`;
      else if (typ === 'herr') ram = `M-3 -80 L${bb} M-3 -79 L63 -81 M64 -74 L${bb} M${bb} L${RA} ${-R0} M-3 -78 L${RA} ${-R0}`;
      else if (typ === 'mtb') { ram = `M-1 -76 L${bb} M-1 -74 L63 -80 M64 -72 L${bb} M${bb} L${RA} ${-R0} M-1 -73 L${RA} ${-R0}`; gaffel = `M66 -70 L${FA} ${-R0}`; } else { ram = `M-3 -82 L64 -84 M-3 -80 L${bb} M65 -78 L${bb} M${bb} L${RA} ${-R0} M-3 -80 L${RA} ${-R0}`; gaffel = `M66 -74 Q69 -50 ${FA} ${-R0}`; }
      drag(ram, fr, tj, m);
      drag(gaffel, fr, tj - 0.4, m);
      drag(typ === 'racer' ? 'M64 -86 L66 -74' : typ === 'mtb' ? 'M63 -82 L66 -70' : 'M62 -85 L66 -70', fr, tj + 1, m);
      // (mountainbikens dekaler och tävlingscykelns rand)
      if (typ === 'mtb') drag('M52 -61 L40 -50 M20 -77.6 L40 -78.8', f2, tj - 1, { g: 'mark', inre: true });
      if (typ === 'racer') drag('M30 -83 L46 -83.5', f2, 1.4, { g: 'mark', inre: true });
      // (stänkskärmarna, kedjeskyddet och pakethållaren på stadscyklarna)
      if (typ === 'dam' || typ === 'herr' || typ === 'barn') {
        drag(`M-62 -42 A36 36 0 0 1 2 -48 M52 -55 A35 35 0 0 1 110 -42`, fr, 2.2, m);
        del(`M${VEV.x} -37 L-24 -39 L-27 -31 L${VEV.x} -20 Z`, t(mix(C.f, '#000000', 0.25)), 'mark');
        if (typ !== 'barn') drag('M-1 -70 L-52 -70 M-46 -70 L-28 -33 M-52 -70 L-58 -46', kr, 1.6, m);
        del(ell(-60, -46, 1.8, 1.4), t('#c8322a'), 'mark');
      }
      if (C.rack === 'portfolj') {
        del('M-50 -82 Q-50 -84 -48 -84 H-8 Q-6 -84 -6 -82 V-70.5 H-50 Z', t('#4a2a18'), 'mark');
        drag('M-50 -78 H-6', t('#2a1a10'), 0.8, { g: 'mark', inre: true });
      } else if (C.rack === 'kasse') del('M-46 -84 H-14 L-12 -70.5 H-48 Z', t('#ece8e0'), 'mark');
      // sadeln och sadelstolpen
      drag(typ === 'mtb' ? 'M-1 -88 L-1 -74' : 'M-3 -88 L-3 -80', kr, 2, m);
      del('M-14 -91 Q-4 -95.4 6 -90.5 Q5 -87.5 0 -87.5 H-12 Q-15 -87.5 -14 -91 Z', t(typ === 'dam' ? '#4a2a18' : '#1a1a1a'), 'mark');
      // styret
      if (typ === 'racer') {
        drag('M64 -86 L70 -88.5', kr, 2.4, m);
        drag('M70 -88.5 Q77.5 -89 77.5 -82 Q77.5 -75 71 -74.5', f2, 2.8, m);
        drag('M65.5 -88.5 L68.5 -94.5', sv, 3.2, m);
      } else if (typ === 'mtb') {
        drag('M63 -82 L58 -98', kr, 2.6, m);
        del(ell(57, -99, 2.8, 2.8), sv, 'mark');
      } else {
        const [gx, gy] = typ === 'herr' ? [48, -104] : [44, -106];
        drag(`M62 -85 L60 -99 Q56 -${-gy + 0.5} ${gx + 6} ${gy}`, kr, 2.2, m);
        drag(`M${gx + 6} ${gy} L${gx - 1} ${gy + 0.3}`, sv, 3.4, m);
        del(ell(67, -88, 2.8, 2.8), t('#e8e4c8'), 'mark');
        // (barnets tofsar i handtagen)
        if (typ === 'barn') drag(`M${gx - 1} ${gy} l-7 5 M${gx - 1} ${gy} l-8 1.5`, t('#e0408a'), 1, m);
      }
      // korgen på damcykeln: brödet, blommorna eller en kasse
      if (C.korg) {
        if (C.korg === 'brod') drag('M70 -103 L80 -119', t('#c8964a'), 4.2, m);
        if (C.korg === 'blommor') for (const [x, y, f] of [[68, -108, '#c8322a'], [73, -111, '#e8b923'], [78, -108, '#e0408a'], [74, -106, '#ece8e0']]) del(ell(x, y, 3, 2.8), t(f), 'mark');
        if (C.korg === 'kasse') del('M66 -103 Q70 -112 79 -110 L81 -103 Z', t('#ece8e0'), 'mark');
        del('M62 -104 H84 L81 -86 H64 Z', t('#8a6a3a'), 'mark');
        drag('M63 -98 H83 M63.6 -92 H82 M70 -104 L69.6 -86 M77 -104 L76.4 -86', bak('#8a6a3a'), 0.9, { g: 'mark', inre: true });
      }
      vev(0, t('#2a2a30'));
    }
    // Sparken (o.spark, sparkStil): medarna längs marken med spetsarna uppåt framtill, stöttorna, sitsen och styret
    // där händerna håller (SPARK.styre); den bortre foten står på den bortre meden och den närmre sparkar ifrån bredvid.
    if (o.spark) {
      const m = { g: 'mark' };
      const st = t('#2a2a2e');
      const tra = t(o.spark.f);
      skugga(14, 70);
      drag('M-58 -1.6 H70 Q86 -1.6 87 -12 Q87.6 -20 80 -22', t('#6a6a70'), 1.8, m);
      drag('M24 -2 L30 -60 Q34 -82 38 -96 Q39.4 -101 44 -101 M62 -2 L64 -58', st, 2.2, m);
      drag('M30 -60 L64 -58', st, 1.4, m);
      del('M25 -64.5 H68 Q69.6 -64.5 69.4 -62.6 L69 -59.4 H25.4 Q23.8 -59.4 24 -61.2 Z', tra, 'mark');
      drag('M26 -62 H67', t('#000000'), 0.7, { g: 'mark', inre: true, a: 0.25 });
      if (o.spark.kasse) del('M34 -64 Q36 -80 46 -80 Q57 -80 59 -64 Z', t(o.spark.kasse), 'mark');
      del(ell(SPARK.styre[0] + 2, SPARK.styre[1], 2.6, 2.6), t('#1a1a1a'), 'mark');
    }
    ben('benF', t);
    // (byxklämman på den som cyklar i kostym)
    if (o.byxklamma) drag(`M-5.4 ${GANG.SMA - 8} H6`, t('#d8d8c8'), 1.8, { g: 'benF', led: 1 });

    // --- kroppen
    // (kjolen och en lång kappas skört följer låren, en gång med det främre och en gång med det bakre, så att de
    // vidgas när benen går isär; bäckenet under korta jackor)
    const skort = (d, f, skugga) => {
      del(d, f, 'kjolF');
      del(d, f, 'kjolB');
      if (skugga) del(skugga, '#000000', 'kjolB', { a: 0.2, inre: true });
    };
    if (o.ben === 'kjol') {
      const kn = o.kjolKort ? -70 : -52;
      skort(`M-14.5 -97 H14.5 Q18 -80 20.5 ${kn} Q0 ${kn + 3} -19.5 ${kn} Q-17.5 -80 -14.5 -97 Z`, t(o.kjol));
    } else if (nere < -86) del('M-14 -102 H14 Q15.5 -90 10 -84 Q0 -80 -11 -84 Q-15.5 -90 -14 -102 Z', t(o.byxa));
    const b = stil === 'dun' ? 3.5 : stil === 'kavaj' || stil === 'polis' ? 1.2 : stil === 'olje' ? 1.6 : stil === 'tomte' ? 2.2 : stil === 'uniform' ? 0.6 : 0;
    const hR = lang ? 19 : 15.5 + b;
    const hL = lang ? -20 : -16.5 - b;
    const sida = stil === 'dun' ? 4 : 0;
    if (lang) {
      skort(`M-15.6 -96 H16.2 L${hR} ${nere} Q0 ${nere + 2.5} ${hL} ${nere} Z`, t(o.rock), `M-15.6 -96 H-12 L-11 ${nere + 1} L${hL} ${nere} Z`);
      del('M-13 -140 Q-16 -151 -7 -152.5 H8 Q16 -151.5 15 -140 L17.2 -84 H-16.9 Z', t(o.rock));
      del('M-13 -140 Q-16 -151 -7 -152.5 L-4 -152 Q-9 -120 -11.6 -84 H-16.9 Z', '#000000', '', { a: 0.2, inre: true });
    } else {
      del(`M${-13 - b} -140 Q${-16 - b} -151 -7 ${r1(-152.5 - b * 0.4)} H8 Q${16 + b} -151.5 ${15 + b} -140 Q${r1(hR + sida)} ${r1((nere - 140) / 2)} ${hR} ${nere} Q0 ${nere + 2.5} ${hL} ${nere} Q${r1(hL - sida)} ${r1((nere - 140) / 2)} ${-13 - b} -140 Z`, t(o.rock));
      del(`M${-13 - b} -140 Q${-16 - b} -151 -7 -152.5 L-4 -152 Q-9 -120 -11 ${nere + 1} L${hL} ${nere} Z`, '#000000', '', { a: 0.2, inre: true });
    }
    // (magen under jackan eller kappan)
    if (o.mage) del(`M13 -141 Q${r1(27 + b)} -124 16.5 -95 L9 -95 L9 -141 Z`, t(o.rock));
    const kant = bak(o.rock);
    if (stil === 'dun') {
      if (o.duo) del(`M${-13 - b} -140 Q${-16 - b} -151 -7 ${r1(-152.5 - b * 0.4)} H8 Q${16 + b} -151.5 ${15 + b} -140 L${r1(15.4 + b)} -126 Q1 -123.5 ${r1(-14.2 - b)} -126 Z`, t(o.duo), '', { inre: true });
      for (const y of [-139, -126, -113, -100]) drag(`M${-15 - b} ${y} Q1 ${y + 2.5} ${16 + b} ${y}`, kant, 1.3, { inre: true });
      del('M-8 -154 H9 V-147 Q1 -145 -8 -147 Z', kant, '', { inre: true });
    } else if (stil === 'vind' || stil === 'trackdrakt') {
      del('M-13 -140 Q-16 -151 -7 -152.5 H8 Q16 -151.5 15 -140 L15.6 -127 Q0 -122 -13.8 -117 Z', t(o.blk[0]), '', { inre: true });
      del('M-14 -112 Q0 -118 15.8 -122 L16 -116.5 Q0 -112.5 -14.2 -106.5 Z', t(o.blk[1]), '', { inre: true });
      drag('M12.5 -151 L15.5 -93', kant, 1, { inre: true });
      drag(`M${hL} ${nere - 3} H${hR}`, kant, 2, { inre: true });
    } else if (stil === 'bomber') {
      del(`M${hL + 0.5} ${nere - 6} H${hR - 0.3} V${nere} Q0 ${nere + 2.5} ${hL + 0.5} ${nere} Z`, kant, '', { inre: true });
      del('M-7 -153.5 H8.5 V-148.5 H-7 Z', kant, '', { inre: true });
      drag('M12 -150 L15 -96', kant, 1, { inre: true });
    } else if (stil === 'skinn') {
      drag('M-4 -152 L5 -138 L10.5 -150.5', kant, 2.2, { inre: true });
      drag('M9 -150 L14.5 -96', t('#9a9a9a'), 0.9, { inre: true, a: 0.6 });
      drag('M-10 -146 Q-12 -125 -12 -100', '#ffffff', 1.6, { inre: true, a: 0.06 + 0.1 * L.dag });
    } else if (stil === 'jeans') {
      drag('M-13 -138 Q1 -134 15.4 -138', kant, 1, { inre: true });
      del('M5 -134 H13 V-126 Q9 -124 5 -126 Z', kant, '', { inre: true });
      drag(`M${hL} ${nere - 4} H${hR}`, kant, 1, { inre: true });
    } else if (stil === 'luv') {
      del('M-15 -151 Q-22 -146 -18 -134 Q-12 -137 -8 -150 Z', kant);
      drag('M3 -112 Q8 -110 14 -111', kant, 1.2, { inre: true });
      drag('M7 -151 V-140 M9.5 -151 V-141', t('#e8e4dc'), 0.8, { inre: true });
    } else if (stil === 'falt') {
      del('M3 -134 H12.5 V-125 H3 Z', kant, '', { inre: true });
      del('M2 -104 H13.5 V-93 H2 Z', kant, '', { inre: true });
      drag('M-5 -152 L2 -136 L9 -151.5', kant, 2, { inre: true });
    } else if (stil === 'kavaj') {
      del('M-1 -152 L5 -137 L9 -151.5 Z', t(o.skjorta || '#e8e4dc'), '', { inre: true });
      if (o.slips) del('M3.2 -150 L5.8 -150 L6.3 -132 L4.5 -129 L3 -132 Z', t(o.slips), '', { inre: true });
      drag('M-3 -152 L4 -136 L6 -112', kant, 1.6, { inre: true });
    } else if (stil === 'tshirt') {
      drag('M-4 -152 Q2 -147 8 -151.5', o.sverige ? t(o.sverige) : kant, o.sverige ? 2.6 : 1.4, { inre: true });
      if (o.tryck) del(ell(6, -128, 5.5, 5.5), t(o.tryck), '', { inre: true });
    } else if (stil === 'skjorta') {
      del('M-3 -153.5 L2.5 -146 L7 -153.5 Z', kant, '', { inre: true });
      drag('M11.5 -150 L14.5 -92', kant, 0.8, { inre: true });
    } else if (stil === 'regn') {
      for (const y of [-140, -126, -112, -98, -84]) del(ell(13.6, y, 0.9, 0.9), kant, '', { inre: true });
      drag('M-11 -144 Q-13 -110 -14 -66', '#ffffff', 1.8, { inre: true, a: 0.08 + 0.12 * L.dag });
    } else if (stil === 'overall') {
      drag('M-12 -135 Q1 -131 15 -135', kant, 1, { inre: true });
    } else if (stil === 'olje') {
      // (den vaxade jackan: manchesterkragen, dragkedjan, de stora fickorna med lock och vaxets matta glans)
      del('M-8.6 -155.4 Q1 -150.6 10.2 -154.8 L11.2 -147.6 Q1 -144.4 -9.2 -148.4 Z', t(o.krage || '#6a4a2a'), '', { inre: true });
      drag('M11 -147 L15 -80', kant, 1.1, { inre: true });
      del('M3.4 -104 H15.6 V-86 Q9 -84.4 3.4 -86 Z', kant, '', { inre: true, a: 0.35 });
      del('M3 -105.6 H16 V-100.4 H3 Z', kant, '', { inre: true });
      drag('M-10 -146 Q-12.4 -122 -12.6 -84', '#ffffff', 1.4, { inre: true, a: 0.04 + 0.08 * L.dag });
    } else if (stil === 'uniform') {
      // (fältuniformen: kragen, bröstfickans lock, axelklaffen och livremmen med spännet)
      del('M-6.4 -154.4 L1 -148 L9.8 -154 L10.4 -149.8 L1 -144.8 L-6.8 -150.4 Z', kant, '', { inre: true });
      del('M3.4 -140 H12.6 V-135.4 H3.4 Z', kant, '', { inre: true });
      drag('M8 -135.4 V-126.6 M-8 -151.4 L4 -152.6', kant, 0.9, { inre: true });
      del('M-14 -104.6 H15.8 V-100.4 H-14 Z', t('#2a2a20'), '', { inre: true });
      del('M3.8 -105.4 H8.4 V-99.6 H3.8 Z', t('#8a8a7a'), '', { inre: true });
    } else if (stil === 'arbete') {
      // (arbetsjackan: oket över axlarna i en annan färg, bröstfickan och dragkedjan; Postens gula posthorn på bröstet)
      del(`M${-13 - b} -140 Q${-16 - b} -151 -7 -152.5 H8 Q${16 + b} -151.5 ${15 + b} -140 L${15.2 + b} -133 Q1 -130 ${-13.6 - b} -133 Z`, t(o.ok || mix(o.rock, '#000000', 0.4)), '', { inre: true });
      del('M4 -128 H13 V-119 H4 Z', kant, '', { inre: true, a: 0.6 });
      drag('M12.6 -151 L15.4 -92', kant, 1, { inre: true });
      if (o.post) {
        del(ell(8.6, -124, 3.4, 3.4), t('#f0c419'), '', { inre: true });
        drag('M6.6 -124.6 Q8.6 -126.6 10.6 -124', t('#1d3a7a'), 0.9, { inre: true });
      }
    } else if (stil === 'polis') {
      // (polisens uniformskavaj: ljusblå skjorta och svart slips, brickan, koppelbältet och hölstret)
      del('M-1 -152 L5 -137 L9 -151.5 Z', t(o.skjorta || '#a8c0dc'), '', { inre: true });
      del('M3.2 -150 L5.8 -150 L6.3 -132 L4.5 -129 L3 -132 Z', t(o.slips || '#141414'), '', { inre: true });
      drag('M-3 -152 L4 -136 L6 -112', kant, 1.6, { inre: true });
      del(ell(11, -132, 1.5, 1.9), t('#c8a83a'), '', { inre: true });
      del('M-14.8 -104.4 H16.8 V-99.8 H-14.8 Z', t('#121214'), '', { inre: true });
      del('M-8 -103 H2 V-86.6 Q-3 -84.6 -8 -86.4 Z', t('#121214'));
    } else if (stil === 'tomte') {
      // (tomtens röda rock: den vita kanten nertill och framtill, och bältet med det blanka spännet)
      del(`M${hL} ${nere - 5.5} H${hR} V${nere} Q0 ${nere + 2.5} ${hL} ${nere} Z`, t('#ece8e0'), '', { inre: true });
      del(`M9.6 -152 H14 L${hR} ${nere - 5} H${r1(hR - 4)} Z`, t('#ece8e0'), '', { inre: true });
      del('M-15 -108 H17.4 V-103.4 H-15 Z', t('#141414'), '', { inre: true });
      del('M5 -109 H10.8 V-102.4 H5 Z', t('#c8a83a'), '', { inre: true });
    } else {
      drag('M-5 -152 L2 -134 L9 -151.5', kant, 2, { inre: true });
    }
    if (stil === 'kappa' || stil === 'trench') del('M-15.5 -101 H17 V-97 H-15.8 Z', kant, '', { inre: true });
    if (stil === 'trench') {
      del('M5 -101.5 H10 V-96.5 H5 Z', t('#2a2018'), '', { inre: true });
      del(ell(11, -131, 1, 1), kant, '', { inre: true });
      del(ell(11, -118, 1, 1), kant, '', { inre: true });
    }
    // (pälskanten på luvan, som ligger nere bak på axlarna)
    if (o.pals) {
      del('M-16.5 -142 Q-21 -152 -12.5 -157.5 Q-6.5 -160.5 -2.5 -156 Q-6 -154.4 -9 -151.4 Q-13 -147.6 -16.5 -142 Z', t(o.pals));
      drag('M-17.5 -146 Q-17.6 -153.6 -11 -157.6', t(o.pals), 1.4, { inre: true, a: 0.6 });
    }
    if (o.sno) del('M-11.5 -151 Q-4 -155.5 4 -154 Q-2 -152 -11.5 -148.5 Z', t('#eef0f2'), '', { inre: true, a: 0.8 });
    if (o.vaska) { drag('M8 -151 L-11 -104', bak(o.vaska), 2.2); del('M-24 -105 Q-24 -108 -21 -108 H-9 Q-6 -108 -6 -105 V-88 Q-6 -85 -9 -85 H-21 Q-24 -85 -24 -88 Z', t(o.vaska)); }
    if (o.ryggsack) drag('M-9 -151.5 Q4 -150 8 -140 Q9.5 -128 6.5 -118', bak(o.ryggsack), 2.4, { inre: true });
    if (o.gitarr) drag('M-8 -152 Q5 -148 10 -132 Q13 -112 8 -96', t('#1a1a1a'), 2, { inre: true });
    // (nitar på skinnjackans axel och krage)
    if (o.nitar) drag('M-10 -149 h0.1 M-6 -150.5 h0.1 M-2 -151 h0.1 M11 -147 h0.1 M12.4 -141 h0.1 M13.4 -135 h0.1', t('#d8d8d8'), 2, { inre: true });
    // Tidningsbudets reflexväst över jackan, med ränderna som lyser i ljuset på morgonen (lys: mörknar inte)
    if (o.vast) {
      del('M-12.5 -146 Q-13.5 -151.5 -6 -152 L-2 -151 L4 -140 L9 -151.5 Q15 -151 14.6 -146 L15.6 -100 Q1 -98 -13.6 -100 Z', t(o.vast));
      del('M-13.2 -124 H15.2 V-120 H-13.3 Z M-13.5 -111 H15.4 V-107 H-13.6 Z', L.dag < 0.5 ? '#c8ccd0' : t('#d8dce0'), '', { inre: true, lys: L.dag < 0.5 });
    }
    // turistens kamera på magen och magväskan (nittiotalets midjeväska) över höften
    if (o.kamera) {
      drag('M-6 -151 Q2 -140 7 -131', t('#1a1a1a'), 1.1, { inre: true });
      del('M4 -133 H17 Q18 -133 18 -132 V-124 Q18 -123 17 -123 H4 Z', t('#1e1e22'));
      del(ell(18.6, -128, 1.8, 3), t('#3a3a44'), '', { inre: true });
    }
    if (o.mag && !lang) {
      drag('M-13 -103 Q0 -101 6 -102', bak(o.mag), 1.8);
      del('M5 -105 Q5 -110 10 -110 H15 Q20.5 -110 20.5 -104 Q20.5 -97.5 14 -97.5 H10 Q5 -97.5 5 -105 Z', t(o.mag));
      drag('M6 -104.5 Q12.5 -102 20 -104.5', bak(o.mag), 0.9, { inre: true });
    }
    // (hantverkarens hängfickor framför låret)
    if (o.snickar) {
      del('M5 -101 H16.6 Q18.2 -90 14.4 -82.6 H6 Q4.2 -92 5 -101 Z', t(mix(o.byxa, '#000000', 0.25)));
      drag('M5.6 -95 H16.8', t('#000000'), 0.8, { inre: true, a: 0.3 });
    }
    // (flanellskjortan knuten om midjan: skjortan hänger bak, ärmarna knutna framtill, rutig)
    if (o.flanell) {
      const [f1, f2] = o.flanell;
      del('M-15.6 -102 Q-20.6 -86 -17.4 -70 L-6.4 -72 Q-8 -88 -5 -100 Z', t(f1));
      del('M-15.6 -103 H16.4 V-97 H-15.6 Z', t(f1));
      del('M9.6 -99 Q13.6 -92 12.6 -82 L9.4 -82 Q10 -90 7.6 -97 Z', t(f1));
      del(ell(10.4, -99.6, 3.6, 3), t(f1));
      drag('M-16 -92 Q-12 -91 -6.4 -92 M-17 -82 Q-12 -81 -7 -82 M-11 -100 L-12 -71 M-15.6 -100 H16 M10.6 -95 L11 -84', t(f2), 0.9, { inre: true, a: 0.7 });
    }
    // (tröjan över axlarna, ärmarna knutna över bröstet)
    if (o.axel) {
      del('M-17.6 -138 Q-20 -152 -9 -156 H6 Q15.8 -155.6 15.6 -148 Q9 -151.6 1 -151.4 Q-8 -151 -11.4 -146 Q-12.6 -141 -12.4 -136 Z', t(o.axel));
      drag('M-16 -147 Q-12 -151.6 -6 -152.6', bak(o.axel), 0.9, { inre: true, a: 0.7 });
      del('M4.6 -151.4 Q12.6 -149 15.4 -140.6 L11.4 -139.4 Q9.6 -145.4 3.6 -148.4 Z', t(o.axel));
      del(ell(13.4, -139.6, 3.4, 2.8), t(o.axel));
      del('M11.6 -138 Q10.4 -134 11.2 -130.4 L13.6 -130.6 Q13.2 -134 14.6 -137.6 Z M14.6 -138 Q16.4 -134.6 16 -131 L18 -131.4 Q18.2 -135 16.6 -138.4 Z', bak(o.axel));
    }
    // (brevbärarens väska på höften, remmen över bröstet, med Postens gula posthorn)
    if (o.postvaska) {
      drag('M9 -151 L-6 -104', t('#1a1a1e'), 2.4);
      del('M-12 -108 Q-12 -111 -9 -111 H11 Q14 -111 14 -108 V-84 Q14 -81 11 -81 H-9 Q-12 -81 -12 -84 Z', t(o.postvaska));
      del('M-12 -108 Q-12 -111 -9 -111 H11 Q14 -111 14 -108 V-98 H-12 Z', bak(o.postvaska), '', { inre: true });
      del(ell(1, -91, 3.4, 3.4), t('#f0c419'), '', { inre: true });
    }
    // (säckens snöre över axeln till handen)
    if (o.sack) drag(skalad('M-20 -162 Q-6 -168 6 -156 L12 -150', o.sackStor ? 1.14 : 1, -20, -158), bak(o.sack), 1.8);
    bredda(D, iKropp, o.bred);
    // Bärselen på bröstet (o.barsele): selen med remmarna över axlarna och runt midjan, barnets ben som hänger ner och
    // kroppen i selen (huvudet ritas efter förälderns, barnHuvud). Den närmre handen under barnet (GREPP.stod).
    if (o.barsele) {
      const B = o.barsele;
      drag('M8 -141 Q0 -156 -12 -150 M9 -110 Q-4 -106 -14 -107', t(B.f), 2.2);
      drag('M18 -108 Q19 -100 21 -93 M25 -108 Q27 -100 30 -94', t(B.ben), 3.6);
      del(ell(21.6, -92, 2.6, 2), t(B.ben));
      del(ell(30.6, -93, 2.6, 2), t(B.ben));
      del('M8.4 -142 Q20 -146.6 30.6 -140.6 Q35 -124 30.6 -108 Q20 -102 10 -106.6 Q6 -124 8.4 -142 Z', t(B.f));
      drag('M10.4 -135.6 Q20 -138.6 30 -135', bak(B.f), 1, { inre: true, a: 0.7 });
    }

    // --- huvudet
    if (HAR_BAK[o.harStil] && o.hatt !== 'luva' && o.hatt !== 'sjal') hd(HAR_BAK[o.harStil], t(o.har));
    hd('M-4.2 -158 H4.2 V-148 H-4.2 Z', bak(o.hud));
    ansiktet(o, hd, hdr, t, bak);
    if (o.skagg) hd('M7.8 -159.6 Q10.5 -161.4 13 -160 Q11 -158.4 7.8 -159 Z', t(o.har), { inre: true });
    // (tomtens vita skägg ner över bröstet, och mustaschen)
    if (o.tomteSkagg) {
      hd('M2.6 -165.6 Q5.6 -161.2 9 -161.4 Q12.2 -161.6 13.8 -159 Q14.8 -153 11.2 -146 Q6 -137.6 -1.4 -138.6 Q-5.4 -146 -5.6 -154 Q-5 -161 2.6 -165.6 Z', t('#f0ece4'));
      hd('M7.4 -161.2 Q10.8 -163 14.4 -160.4 Q12 -158.2 7.4 -159.4 Z', t('#f8f6f0'));
      hdr('M2 -150 Q4 -146 3 -142 M7 -152 Q9 -147 8 -143', t('#c8c4bc'), 0.7, { inre: true, a: 0.6 });
    }
    if (o.harStil === 'svans' && o.hatt !== 'luva' && o.hatt !== 'sjal') hd(ell(-11.5, -169.5, 2.6, 3.3), t(o.snodd || '#d8407a'), { inre: true });
    // Håret: helt utan mössa och under pannbandet och öronmuffarna, annars bara det som syns under kanten (HAR_UNDER);
    // under luvan och sjaletten inget.
    const h = o.hatt;
    if (!h || h === 'pannband' || h === 'muffar') hd(HAR[o.harStil] || HAR.kort, t(o.har));
    else if (h !== 'luva' && h !== 'sjal') {
      hd(HAR_UNDER[o.harStil] || HAR.kort, t(o.har));
      if (o.harStil === 'knut') hd(ell(-12, -163.4, 3.9, 3.7), t(o.har));
    }
    const hc = t(o.mossa || '#2a2a2a');
    const topp = (h && HATT_TOPP[h]) || HAR_TOPP[o.harStil] || HAR_TOPP.kort;
    if (h === 'mossa' || h === 'oron' || h === 'slak') {
      // (stickad mössa med uppvikt kant, lite längre ner i nacken än i pannan så att ögonbrynen syns; den slaka
      // slokar bakåt)
      hd(h === 'slak' ? 'M-10.8 -166.4 Q-12 -175 -16.5 -180.5 Q-19 -188.5 -8 -190 Q11.5 -191 11.6 -171.4 Z' : 'M-10.8 -166.4 Q-11.8 -188.5 0.5 -188.5 Q12 -188.5 11.6 -171.4 Z', hc);
      hd('M-11.2 -170.6 L12 -175 L11.8 -170.4 L-11 -166 Z', bak(o.mossa), { inre: true });
      if (o.mRand) {
        hd('M-10.4 -177.2 Q0.5 -179.6 11.2 -179.8 L11.5 -176.8 Q0.5 -176.6 -10.6 -174.2 Z', t(o.mRand), { inre: true });
        if (o.mRand2) hd('M-8.6 -182 Q0.5 -184.2 9.6 -184 L10.4 -181.6 Q0.5 -181.8 -9.4 -179.6 Z', t(o.mRand), { inre: true });
      }
      if (h === 'oron') {
        hd('M-7.5 -169 Q-9 -157 -3.5 -154.5 Q0.5 -157.5 0 -169 Z', hc);
        // (jokkmokksmössans snören med en liten tofs)
        if (o.snoren) { hdr('M-3.6 -155 Q-5 -150 -4 -145', hc, 1.1); hd(ell(-4, -144, 1.5, 1.8), t(o.tofsF || o.mossa)); }
      }
      if (o.tofs) hd(ell(0.5, -190.5, 4.2, 4), t(o.tofsF || '#f3ead9'));
      if (o.sno) hd('M-8 -186.5 Q0 -191 8 -186.5 Q0 -188.1 -8 -186.5 Z', t('#eef0f2'), { inre: true, a: 0.8 });
    } else if (h === 'docker') {
      // (den korta sjömansmössan högt upp på huvudet, öronen fria)
      hd('M-10.6 -171.8 Q-11.6 -187.6 0.5 -187.6 Q12 -187.6 11.6 -172.6 Z', hc);
      hd('M-11 -176.4 H11.8 V-171.8 H-10.8 Z', bak(o.mossa), { inre: true });
    } else if (h === 'pals') {
      // (pälsmössan, hög med platt topp och uppvikt brätte runt om)
      hd('M-11.5 -169.5 Q-12.8 -184.6 -9.6 -190 Q0.5 -192.5 10.6 -190 Q13.6 -184.6 12.8 -170.5 Z', hc);
      hd('M-12.4 -176 Q0.5 -179.5 13.4 -176 L13 -168.4 Q0.5 -171.6 -12 -168.4 Z', bak(o.mossa));
      if (o.sno) hd('M-8 -187.5 Q0 -192 8 -187.5 Q0 -189.1 -8 -187.5 Z', t('#eef0f2'), { inre: true, a: 0.8 });
    } else if (h === 'muffar') {
      // (öronmuffarna: bygeln över huvudet och en luddig muff över örat)
      hdr(`M-2.4 -166 Q-2.8 ${r1(topp + 6)} -1.2 ${r1(topp - 0.6)}`, bak(o.mossa), 1.4);
      hd(ell(-1.8, -164.5, 4.6, 5.3), hc);
    } else if (h === 'pannband') {
      // (frottébandet runt pannan på den som joggar; i kylan ett stickat pannband som går ner över öronen)
      if (o.stickat) hd('M-11.4 -176 Q-1 -179.6 7.8 -177.2 Q10.8 -174.4 11.6 -169.6 Q6.4 -171 2.6 -169.6 Q2.4 -162.4 -1.4 -160 Q-4.8 -159.8 -5.6 -164 Q-6 -167 -11.6 -168.6 Z', hc);
      else hd('M-11.2 -175.6 Q-1 -179.2 7.8 -177.2 Q10.6 -174.4 11.3 -169.8 Q0.5 -172.8 -11.4 -169.8 Z', hc);
      hdr(o.stickat ? 'M-10.8 -171.4 Q0.5 -174.6 10.9 -172.6' : 'M-10.6 -172.6 Q0.5 -175.8 10.6 -173.4', bak(o.mossa), 0.8, { inre: true, a: 0.5 });
    } else if (h === 'keps') hd('M-10 -167 Q-10 -180 1 -180 Q10.5 -180 11 -171 L19.5 -168.5 Q15 -166 10 -166.5 L-10 -165 Z', hc);
    else if (h === 'kepa') {
      // (sixpence: platt och framåtlutad, med kort skärm)
      hd('M-11 -168.5 Q-12 -178 -3 -180.5 Q9 -182 14 -173.5 L18.5 -170 Q14.5 -168 9.5 -168.6 L-11 -166 Z', hc);
      hdr('M-10 -170.5 Q2 -172.5 13 -172', bak(o.mossa), 0.9, { inre: true });
    } else if (h === 'basker') {
      // (baskern på sned, ner mot ena örat, med en liten stjälk)
      hd('M-12.5 -167 Q-16.5 -176 -7 -181.5 Q3 -186 12 -180.5 Q15.5 -177.5 11 -174 Q1 -171 -12.5 -167 Z', hc);
      // (lumparens basker utan stjälk men med märket framtill)
      if (stil === 'uniform') hd(ell(8.4, -177.4, 1.5, 1.8), t('#c8a83a'), { inre: true });
      else hdr('M0.5 -184.5 L1.5 -188', hc, 1.6);
    }
    else if (h === 'bakkeps') {
      hd('M11 -167 Q11 -180 0 -180 Q-9.5 -180 -10 -171 L-18.5 -168.5 Q-14 -166 -9 -166.5 L11 -165 Z', hc);
      if (o.harStil !== 'flint') hd('M8 -168 Q10 -166 11 -162 Q9 -160.5 7.5 -162 Z', t(o.har), { inre: true });
    } else if (h === 'hatt') {
      hd('M-8 -171 Q-8.5 -187 1.5 -186 Q9.5 -187 9.5 -171 Z', hc);
      hd('M-15 -170.5 Q1 -174.5 18 -170 Q2 -166.5 -15 -170.5 Z', hc);
      hd('M-8 -174 H9.5 V-171 H-8 Z', bak(o.mossa), { inre: true });
    } else if (h === 'fiskar') {
      hd('M-9.5 -170 Q-10 -184 1 -184 Q11.5 -184 11.5 -170 Z', hc);
      hd('M-15 -165.5 L-10 -171.5 H12 L17 -165.5 Q1 -168.5 -15 -165.5 Z', hc);
    } else if (h === 'sydvast') {
      hd('M-10.5 -166 Q-11.5 -185 1 -185 Q12.5 -185 12.5 -168 L16 -166 Q1 -171 -10.5 -166 Z', hc);
      hd('M-10.5 -169 Q-19 -164 -23 -151 Q-15 -156 -7 -162 Z', hc);
      hdr('M4 -167 Q2 -158 6 -154', bak(o.mossa), 1, { inre: true });
    } else if (h === 'luva') {
      hd('M-13 -148 Q-19.5 -163 -13 -179.5 Q-5 -189 5.5 -186.5 Q13.5 -184 13.5 -176 L11.5 -174 Q6 -175.5 4.5 -168.5 Q3.5 -160 5.5 -154.5 Q-2 -150 -13 -148 Z', hc);
      hdr('M11.5 -174 Q6 -175.5 4.5 -168.5 Q3.5 -160 5.5 -154.5', bak(o.mossa), 1.6, { inre: true });
    } else if (h === 'sjal') {
      hd('M-11.5 -156 Q-14.5 -177 -1 -182.5 Q11.5 -183 12 -171 Q8.5 -174 4 -172.5 Q1 -165 3 -156 Q-4 -151 -11.5 -156 Z', hc);
      hd(ell(4.5, -153.5, 2.6, 2.2), bak(o.mossa));
    }
    else if (h === 'skarm') {
      // (polisens skärmmössa: kullen, det svarta bandet, den blanka skärmen och brickan)
      hd('M-10.6 -171.6 Q-12 -181 -6 -184 Q3 -187 12.6 -184.6 Q15.2 -183 13.2 -176 L12.2 -171.6 Z', hc);
      hd('M-10.8 -175.4 H12.6 V-171 H-10.8 Z', t('#121214'));
      hd('M10 -172 L19.6 -169.2 Q15 -167.2 9.6 -168 Z', t('#0e0e10'));
      hd(ell(11.6, -178.8, 1.5, 1.9), t('#c8a83a'), { inre: true });
    } else if (h === 'student') {
      // (studentmössan: den vita kullen, det svarta bandet och skärmen, och kokarden i blått och gult)
      hd('M-10.8 -171.4 Q-11.8 -182.4 -3 -184.6 Q8 -186 12.4 -181.4 Q13.8 -178 12.2 -172.4 Z', t('#f6f3ec'));
      hd('M-10.9 -174.8 H12.4 V-171 H-10.9 Z', t('#121214'));
      hd('M10.4 -172 L19.4 -169.4 Q15 -167.6 10 -168.2 Z', t('#121214'));
      hd(ell(11.2, -177.4, 1.4, 1.7), t('#1d4a9a'), { inre: true });
      hd(ell(11.2, -177.4, 0.7, 0.85), t('#f0c41c'), { inre: true });
    } else if (h === 'tomte') {
      // (tomteluvan: röd med vit kant, toppen som hänger bakåt och tofsen)
      hd('M-11 -168 Q-12.4 -184 0 -186.6 Q10.4 -187.4 12.4 -176 L11.8 -172 Z', hc);
      hd('M-3 -185.6 Q-15.6 -191 -21.6 -179 Q-23.4 -173 -20.4 -168.6 Q-17.4 -176.6 -8 -180.6 Z', hc);
      hd(ell(-20.6, -166.6, 3.6, 3.4), t('#f6f3ec'));
      hd('M-11.8 -173.4 Q0 -177.4 12.4 -175.8 L12.2 -170.4 Q0 -172 -11.6 -168 Z', t('#f6f3ec'));
    }
    if (o.glas) {
      hdr(ell(8.6, -166.4, 3, 2.4), t('#2a2a2a'), 0.8, { inre: true });
      hdr('M5.6 -167 L-2 -166', t('#2a2a2a'), 0.8, { inre: true });
    }
    if (o.sol) {
      hd('M4.5 -169 H12.6 L12.2 -165.2 Q9 -163.4 5.2 -165.2 Z', t('#0e0e10'));
      hdr('M4.6 -168 L-2 -166.5', t('#0e0e10'), 1, { inre: true });
    }
    if (o.walkman) {
      hdr(`M-2.4 -167 Q-2.8 ${r1(topp + 6)} -1.2 ${r1(topp - 0.6)}`, t('#1a1a1a'), 1.6);
      hd(ell(-1.8, -164.5, 3.4, 3.9), t('#e2762a'));
      drag('M-2 -161 Q-6 -140 -8 -104', t('#111111'), 0.6, { inre: true });
      del('M-13 -105 H-5 V-94 H-13 Z', t(o.walkmanF || '#3a3a44'));
    }
    if (o.cigg) {
      hdr('M10.4 -158.4 L17.4 -157.6', t('#ece8e0'), 1.5, { inre: true });
      hd(ell(17.9, -157.6, 0.95, 0.95), '#ff7a2a', { inre: true, lys: true });
      if (L.dag < 0.6) hd(ell(17.9, -157.6, 3.4, 3.4), '#ff8a3a', { inre: true, lys: true, a: 0.25 * (1 - L.dag) });
      hdr('M18 -159.5 q2.5 -6 -0.5 -10 q-3 -5 1 -11', '#cfd3d8', 1.2, { inre: true, a: 0.1 + 0.12 * L.dag });
    }
    // (halsduken följer huvudet när det nickar, men vänder sig inte med det: hals)
    const iHals = D.length;
    if (o.halsduk) {
      // (fram: knuten med en ände fram; bak: änden slängd bakåt över axeln; tva: båda ändarna fram; tjock: lindad
      // tjockt kring halsen)
      const hf = t(o.halsduk);
      const form = o.hForm || 'fram';
      const fram = form === 'fram' || form === 'tva';
      const r2 = o.klubb || o.hRand;
      if (form === 'bak') hd('M-5.5 -153.5 Q-12 -152.5 -14.6 -146 L-16.2 -121.5 L-11.2 -121 L-9.6 -145 Q-8.4 -148.6 -5 -149 Z', hf);
      if (form === 'tva') hd('M0.5 -149 L4.6 -127 L0 -126.4 L-2.6 -148 Z', bak(o.halsduk));
      if (form === 'tjock') {
        hd('M-8 -158.5 Q1 -153.5 10 -158.5 V-145 Q1 -140 -8 -145 Z', hf);
        hdr('M-7.5 -151.6 Q1 -146.8 9.6 -151.6', bak(o.halsduk), 1, { inre: true });
      } else hd('M-7 -156 Q1 -152 9 -156 V-148 Q1 -144 -7 -148 Z', hf);
      if (fram) hd('M4 -149 L10 -121 L4.5 -120 L0.5 -148 Z', hf);
      // (randig: supporterhalsduken i lagets andra färg och andra med ränder, med fransarna; rutig: ett rutmönster)
      if (r2) {
        const f2 = t(r2);
        if (form === 'tjock') hd('M-8 -155 Q1 -150 10 -155 V-153 Q1 -148 -8 -153 Z M-8 -149 Q1 -144 10 -149 V-147 Q1 -142 -8 -147 Z', f2, { inre: true });
        else hd('M-3 -154.6 Q0 -153.4 3 -153.8 V-146 Q0 -145.6 -3 -146.8 Z', f2, { inre: true });
        if (fram) {
          hd('M1.5 -141 H5.7 L6.6 -137 H2.1 Z M2.9 -131 H7.9 L8.7 -127 H3.5 Z', f2, { inre: true });
          hdr('M5 -120 l0.3 3.4 M7 -120.3 l0.3 3.4 M9 -120.6 l0.3 3.4', f2, 1);
        } else if (form === 'bak') {
          hd('M-15.2 -138 L-10.4 -137.6 L-10.6 -133.6 L-15.4 -134 Z M-15.7 -128 L-10.8 -127.6 L-11 -123.6 L-15.9 -124 Z', f2, { inre: true });
          hdr('M-15.6 -121.2 l-0.2 3.4 M-13.6 -121.1 l-0.2 3.4 M-11.6 -121 l-0.2 3.4', f2, 1);
        }
      } else if (o.hRutor) {
        const rut = form === 'tjock' ? 'M-8 -153.6 Q1 -148.6 10 -153.6 M-8 -148.6 Q1 -143.6 10 -148.6 M-4 -157 V-143.4 M3 -155.4 V-142.4'
          : `M-4 -155.2 V-146.8 M3.4 -154.8 V-145.8${fram ? ' M1.6 -143 L6.8 -143.4 M2.6 -135 L8 -135.4 M3.6 -127 L9.2 -127.3 M2.6 -147 L7.4 -121.5' : form === 'bak' ? ' M-15 -140 L-10 -139.6 M-15.5 -131 L-10.6 -130.6 M-13 -147 L-13.6 -121.2' : ''}`;
        hdr(rut, t(o.hRutor), 0.8, { inre: true, a: 0.85 });
      }
    }
    for (let i = iHals; i < D.length; i++) D[i].hals = true;
    if (o.barsele) {
      // (barnet vänt in mot föräldern: bakhuvudet och örat, och mössan när det är kallt)
      const B = o.barsele;
      del(ell(21.6, -146.6, 7, 6.6), t(B.hud));
      if (B.mossa) del('M14.6 -146 Q13.6 -155.6 21.6 -155.4 Q29.8 -155 29 -144 Q25.8 -145 24.4 -143 Q21 -149 14.6 -146 Z', t(B.mossa));
      else del('M15 -148.6 Q15.6 -154.6 21.6 -154 Q28 -153.6 28.6 -145.6 Q26.6 -147 24.4 -148.4 Q19.4 -151 15 -148.6 Z', t(B.har));
      del(ell(23.2, -145.6, 1.5, 2), bak(B.hud), '', { inre: true });
    }

    // --- det som hålls framför och den närmre armen
    if (o.tidning) {
      // (uppslagen över huvudet, den närmre halvan hänger ner mot en, med spalter och rubrikens rött)
      del('M-28 -189 Q2 -205 33 -191 L31 -182 Q2 -194 -26 -180 Z', t('#e6e2d6'));
      drag('M-28 -189 Q2 -205 33 -191', t('#b8b4a8'), 1, { inre: true });
      del('M-4 -196.5 L8 -196.8 L7.6 -192.5 L-3.6 -192.2 Z', t('#c8322a'), '', { inre: true });
      drag('M-21 -186.5 Q-12 -191.5 -6 -192.3 M11 -192.6 Q20 -191.4 27 -187.5 M-20 -183.6 Q-12 -188.4 -6 -189.2 M11 -189.5 Q20 -188.4 26.5 -184.6', t('#8a8a84'), 0.9, { inre: true });
    }
    if (o.skate) {
      del('M-34 -110 Q-40 -110 -40 -103 Q-40 -96 -34 -96 H44 Q50 -96 50 -103 Q50 -110 44 -110 Z', t(o.skate));
      del('M-30 -107 H40 V-105 H-30 Z', t(o.skate2 || '#e8e4dc'), '', { inre: true });
      for (const x of [-22, 32]) {
        del(`M${x - 4} -111 H${x + 4} V-95 H${x - 4} Z`, t('#9a9a9a'), '', { inre: true });
        del(ell(x, -112, 3.6, 2.4), t('#ece8e0'));
        del(ell(x, -94, 3.6, 2.4), t('#ece8e0'));
      }
    }
    // käppen, med handtaget i den närmre handen (som håller om det, och ritas efter)
    if (o.kapp) {
      del(`M-1.3 4 H1.3 V${KAPP - 3} H-1.3 Z`, t(o.kapp), 'kapp');
      del(`M-1.9 ${KAPP - 3.5} H1.9 V${KAPP} H-1.9 Z`, t('#141414'), 'kapp');
      del('M-1.4 5 Q-2.4 -3.6 4.6 -4.6 Q10.4 -5 11.4 -0.6 L8.8 0 Q8 -2.2 4.8 -2 Q0.8 -1.6 1.4 5 Z', t(o.kapp), 'kapp');
    }
    // julgranen i nät under den närmre armen, stammen framåt och toppen efter
    if (o.gran) {
      const A = [44, -114]; const B = [-112, -88];
      const ux = B[0] - A[0]; const uy = B[1] - A[1]; const l = Math.hypot(ux, uy);
      const nx = -uy / l; const ny = ux / l;
      const P = (s, w) => `${r1(A[0] + ux * s + nx * w)} ${r1(A[1] + uy * s + ny * w)}`;
      // (bredast en bit från stammen, och lite taggig av grenarna i nätet)
      const bredd = (s, i) => 25 * (1 - s) * Math.min(1, 0.5 + s * 2.4) * (i % 2 ? 0.86 : 1);
      let kant = `M${P(0.03, 0)}`;
      for (let i = 0; i <= 8; i++) { const s = 0.05 + i * 0.115; kant += ` L${P(s, bredd(s, i))}`; }
      kant += ` L${P(1, 0)}`;
      for (let i = 8; i >= 0; i--) { const s = 0.05 + i * 0.115; kant += ` L${P(s, -bredd(s, i))}`; }
      drag(`M${P(-0.06, 0)} L${P(0.05, 0)}`, t('#5a3a22'), 4.2);
      del(`${kant} Z`, t(o.gran));
      let nat = '';
      for (let i = 0; i < 7; i++) { const s = 0.1 + i * 0.12; nat += `M${P(s, -0.85 * bredd(s, 0))} L${P(s + 0.12, 0.85 * bredd(s + 0.12, 0))} M${P(s, 0.85 * bredd(s, 0))} L${P(s + 0.12, -0.85 * bredd(s + 0.12, 0))} `; }
      drag(nat, t('#d8d2c0'), 0.7, { a: 0.45, inre: true });
    }
    if (o.paraply && o.parHand === 'F') parArm(t);
    else arm('F', t);
    if (o.paraply) {
      const p = t(o.paraply);
      const par = { g: 'par' };
      const typ = PARAPLY[o.parTyp];
      if (typ) {
        // (golfparaplyet i två färger, det lilla hopfällbara och bubblan av genomskinlig plast ner över huvudet)
        const bubbla = o.parTyp === 'bubbla';
        drag(`M24 -110 V${r1(typ.topp)}`, bubbla ? t('#3a3a40') : '#141414', bubbla ? 1.4 : 2, par);
        if (bubbla) drag('M24 -110 V-118', '#141414', 3.6, par);
        else drag('M24 -110 q0 8 -6 8', '#141414', 2.4, par);
        del(typ.duk, bubbla ? t('#dfe9ef') : p, 'par', bubbla ? { a: 0.3 } : {});
        if (o.paraply2) del(typ.kilar, t(o.paraply2), 'par', { inre: true });
        drag(typ.sprot, bubbla ? t('#ffffff') : '#000000', bubbla ? 0.7 : 1.3, { a: bubbla ? 0.35 : 0.22, inre: true, g: 'par' });
        if (bubbla) drag(typ.duk, p, 1.4, { a: 0.85, inre: true, g: 'par' });
        drag(`M24 ${r1(typ.topp)} v-7`, '#141414', 2, par);
        const s = typ.spets;
        if (o.droppar) drag(s.filter((_, i) => i % 2 === 0).map(([x, y]) => `M${r1(x)} ${r1(y + 2)} v${5 + ((x * 7) % 4)}`).join(' '), '#cfdcf0', 1.2, { a: 0.35, inre: true, g: 'par' });
      } else if (o.vand) {
        // (vänt ut och in av vinden)
        drag('M24 -110 V-212', '#141414', 2, par);
        drag('M24 -110 q0 8 -6 8', '#141414', 2.4, par);
        del('M-34 -252 C-26 -226 4 -211 24 -210 C44 -211 74 -226 82 -252 Q66 -240 56 -248 Q44 -236 24 -242 Q4 -236 -8 -248 Q-18 -240 -34 -252 Z', p, 'par');
        drag('M24 -211 L-34 -252 M24 -211 L-8 -248 M24 -211 L56 -248 M24 -211 L82 -252', '#000000', 1.4, { a: 0.3, inre: true, g: 'par' });
      } else {
        drag('M24 -110 V-243', '#141414', 2, par);
        drag('M24 -110 q0 8 -6 8', '#141414', 2.4, par);
        del('M-42 -206 C-38 -229 -8 -243 24 -243 C56 -243 86 -229 90 -206 Q82 -212 74 -206 Q66 -213 57 -206 Q49 -213 41 -206 Q32 -213 24 -206 Q16 -213 7 -206 Q-1 -213 -9 -206 Q-17 -213 -26 -206 Q-34 -212 -42 -206 Z', p, 'par');
        drag('M24 -243 L-42 -206 M24 -243 L-9 -206 M24 -243 L24 -206 M24 -243 L57 -206 M24 -243 L90 -206', '#000000', 1.4, { a: 0.25, inre: true, g: 'par' });
        drag('M24 -243 V-251', '#141414', 2, par);
        drag('M-30 -226 C-14 -238 6 -241 24 -241', '#ffffff', 2.4, { a: 0.06 + 0.16 * L.dag, inre: true, g: 'par' });
        if (o.droppar) drag('M-42 -204 v6 M7 -204 v9 M57 -204 v5 M90 -204 v8', '#cfdcf0', 1.2, { a: 0.35, inre: true, g: 'par' });
      }
    }

    // --- det som går före: hundarna i kopplet, barnvagnen, cykeln
    // En hund (hu) i kopplet, i ordningen i: rasen (HUNDAR) och hur den går (HGANG), i sin storlek s kring kroppens mitt
    // vid marken (hk i ritaDelar). Benen travar, skrittar eller galopperar (hund), kroppen gungar och tippar (hkropp),
    // svansen viftar kring roten (hsvans) och huvudet med halsen nickar, nosar och tittar upp kring halsens rot (hhuvud).
    const ritaHund = (hu, i) => {
      const S = HUNDAR[hu.typ];
      const G = HGANG[hu.gang] || HGANG.trav;
      const s = hu.s || 1;
      const ox = S.x0 + G.fram + (hu.dx || 0);
      const [kx0, ky, rx, ry] = S.kr;
      const kx = kx0 + ox;
      const [hx0, hy, hr] = S.hu;
      const hx = hx0 + ox;
      const c = t(hu.f);
      const cb = bak(hu.f);
      const cBen = hu.fben ? t(hu.fben) : c;
      const cbBen = hu.fben ? bak(hu.fben) : cb;
      const K = {
        i, s, kx, ky, lb: -ky, n: (S.n * G.steg) / s, st: G.st, ly: G.ly, bak: G.bak, bob: G.bob, tipp: G.tipp, tippA: G.tippA,
        vagg: G.vagg, ned: G.ned, galopp: Boolean(G.galopp), hv: G.hv + (hu.hv || 0), nickA: G.nickA, nos: Boolean(G.nos),
        sx: kx - rx * 0.92, sy: ky - ry * 0.45, nx: kx + rx * 0.66, ny: ky - ry * 0.5,
        vs: G.vs + (hu.vs || 0), va: G.va * (hu.va ?? 1), vf: G.vf * (hu.vf ?? 1), ph: hu.ph || 0,
      };
      const kd = (d, f, x = {}) => del(d, f, 'hkropp', { hk: K, ...x });
      const kdr = (d, f, w, x = {}) => drag(d, f, w, { g: 'hkropp', hk: K, ...x });
      const sv = (d, f, x = {}) => del(d, f, 'hsvans', { hk: K, ...x });
      const svr = (d, f, w, x = {}) => drag(d, f, w, { g: 'hsvans', hk: K, ...x });
      const hh = (d, f, x = {}) => del(d, f, 'hhuvud', { hk: K, ...x });
      const hhr = (d, f, w, x = {}) => drag(d, f, w, { g: 'hhuvud', hk: K, ...x });
      skugga(kx + 4 * s, (rx + 12) * s);
      const topp = ky + ry * 0.3;
      const lb = -topp;
      // (frambenet rakt med tassen framåt, bakbenet brett upptill och knyckt i hasen)
      const w = S.ben;
      const tass = `L${r1(0.36 * w)} ${r1(lb - 2.4)} Q${r1(0.36 * w + 2.6)} ${r1(lb - 2.4)} ${r1(0.36 * w + 3)} ${r1(lb)} H${r1(-0.4 * w)}`;
      const fram = `M${r1(-w / 2)} 0 H${r1(w / 2)} ${tass} Z`;
      const bakben = `M${r1(-0.8 * w)} 0 H${r1(0.6 * w)} Q${r1(0.7 * w)} ${r1(0.35 * lb)} ${r1(0.1 * w)} ${r1(0.62 * lb)} ${tass} L${r1(-0.45 * w)} ${r1(0.66 * lb)} Q${r1(-0.95 * w)} ${r1(0.4 * lb)} ${r1(-0.8 * w)} 0 Z`;
      const bx = [kx - rx * 0.68, kx + rx * 0.7];
      const ben = (d, f, x, fas) => del(d, f, 'hund', { px: x, py: topp, hund: { lb, fas }, hk: K });
      // (de bortre benen först, i skuggan)
      ben(bakben, cbBen, bx[0] + 3, G.fas[0]);
      ben(fram, cbBen, bx[1] + 3, G.fas[1]);
      // svansen
      const sw = (v) => r1(v);
      switch (S.svans) {
        case 'yvig': {
          const l = hu.typ === 'collie' ? 1.25 : 1;
          sv(`M${sw(kx - rx * 0.92)} ${sw(ky - ry * 0.5)} Q${sw(kx - rx * (0.92 + 0.4 * l))} ${sw(ky - ry * 0.1)} ${sw(kx - rx * (0.92 + 0.44 * l))} ${sw(ky + ry * 1.6 * l)} Q${sw(kx - rx * (0.92 + 0.28 * l))} ${sw(ky + ry * 1.5 * l)} ${sw(kx - rx * 1.1)} ${sw(ky + ry * 0.4)} Z`, c);
          if (hu.krage) sv(ell(kx - rx * (0.92 + 0.4 * l), ky + ry * 1.45 * l, 2.2, 3), t(hu.krage), { inre: true });
          break;
        }
        case 'upp': svr(`M${sw(kx - rx * 0.88)} ${sw(ky - ry * 0.4)} l${sw(-0.27 * ry)} ${sw(-1.2 * ry)}`, c, 0.43 * ry); break;
        case 'pompom': svr(`M${sw(kx - rx * 0.9)} ${sw(ky - ry * 0.4)} l-5 -9`, c, 1.8); sv(ell(kx - rx * 0.9 - 5.5, ky - ry * 0.4 - 10, 3.6, 3.6), c); break;
        case 'cocker': svr(`M${sw(kx - rx * 0.92)} ${sw(ky - ry * 0.5)} l-6 -4`, c, 3); break;
        case 'kort': svr(`M${sw(kx - rx * 0.93)} ${sw(ky - ry * 0.6)} l-3.4 -5.5`, c, 3.6); break;
        case 'ring':
          if (hu.typ === 'mops') svr(`M${sw(kx - rx * 0.85)} ${sw(ky - ry * 0.8)} c-3 -5 3 -8 4.5 -3.5 c1 3 -2.6 3.6 -3 1.4`, c, 2.6);
          else svr(`M${sw(kx - rx * 0.9)} ${sw(ky - ry * 0.7)} C${sw(kx - rx * 1.25)} ${sw(ky - ry * 2.6)} ${sw(kx - rx * 0.25)} ${sw(ky - ry * 2.7)} ${sw(kx - rx * 0.42)} ${sw(ky - ry * 1.05)}`, c, 4.4);
          break;
        case 'tunn': svr(`M${sw(kx - rx * 0.95)} ${sw(ky - ry * 0.3)} Q${sw(kx - rx * 1.5)} ${sw(ky + ry * 2.2)} ${sw(kx - rx * 1.75)} ${sw(ky + ry * 1.4)}`, c, 1.6); break;
        case 'tung':
          svr(`M${sw(kx - rx * 0.95)} ${sw(ky - ry * 0.3)} Q${sw(kx - rx * 1.32)} ${sw(ky + ry * 0.2)} ${sw(kx - rx * 1.3)} ${sw(ky + ry * 1.6)}`, c, 5.4);
          break;
        case 'ingen': break;
        default: {
          const tax = hu.typ === 'tax';
          svr(`M${sw(kx - rx * 0.95)} ${sw(ky - ry * 0.35)} Q${sw(kx - rx * 1.4)} ${sw(ky - ry * (tax ? 1.2 : 0.1))} ${sw(kx - rx * (tax ? 1.45 : 1.38))} ${sw(ky + ry * (tax ? -0.9 : 1.3))}`, c, tax ? 2 : hu.typ === 'dalm' ? 2.6 : 3.8);
        }
      }
      // kroppen
      kd(`M${r1(kx - rx * 1.07)} ${r1(ky - ry * 0.4)} Q${r1(kx - rx * 1.04)} ${r1(ky - ry * 1.05)} ${r1(kx - rx * 0.74)} ${r1(ky - ry * 1.05)} L${r1(kx + rx * 0.6)} ${r1(ky - ry * 1.12)} Q${r1(kx + rx * 0.96)} ${r1(ky - ry * 1.05)} ${r1(kx + rx * 1.07)} ${r1(ky + ry * 0.15)} Q${r1(kx + rx * 1.07)} ${r1(ky + ry * 0.95)} ${r1(kx + rx * 0.78)} ${r1(ky + ry * 1.05)} Q${r1(kx + rx * 0.2)} ${r1(ky + ry * 0.72)} ${r1(kx - rx * 0.33)} ${r1(ky + ry * 0.72)} Q${r1(kx - rx * 0.67)} ${r1(ky + ry * 1.1)} ${r1(kx - rx * 0.93)} ${r1(ky + ry * 0.9)} Q${r1(kx - rx * 1.15)} ${r1(ky + ry * 0.5)} ${r1(kx - rx * 1.07)} ${r1(ky - ry * 0.4)} Z`, c);
      // (schäferns mörka sadel, sankt bernhardshundens bruna fläck, den ljusa buken och den vita bringan)
      if (hu.sadel) kd(ell(kx - 3, ky - ry * 0.45, rx * 0.78, ry * 0.55), t(hu.sadel), { inre: true });
      if (hu.flack) kd(ell(kx - 2, ky - ry * 0.35, rx * 0.72, ry * 0.66), t(hu.flack), { inre: true });
      if (hu.buk) kd(ell(kx + rx * 0.05, ky + ry * 0.62, rx * 0.72, ry * 0.4), t(hu.buk), { inre: true });
      if (hu.bringa) kd(ell(kx + rx * 0.84, ky + ry * 0.15, rx * 0.2, ry * 0.75), t(hu.bringa), { inre: true });
      // (dalmatinerns prickar)
      if (hu.prickar) {
        const pr = new Path2D();
        for (const [a, b2, r] of [[-0.7, -0.5, 2.4], [-0.35, 0.1, 2], [0, -0.6, 2.6], [0.3, 0.2, 1.8], [0.55, -0.55, 2.2], [-0.15, -0.95, 1.6], [0.8, 0.1, 1.6], [-0.9, 0.2, 1.6]]) {
          const x = kx + rx * a; const y = ky + ry * b2;
          pr.moveTo(x + r, y);
          pr.ellipse(x, y, r, r * 0.8, 0, 0, 2 * Math.PI);
        }
        kd(pr, t(hu.prickar), { inre: true });
      }
      if (hu.typ === 'pudel') kd(ell(kx + rx * 0.55, ky - ry * 0.3, 7, 8), c);
      if (hu.tacke) kd(`M${kx - rx * 0.85} ${ky - ry * 0.2} Q${kx - rx * 0.9} ${ky - ry * 1.18} ${kx} ${ky - ry * 1.18} Q${kx + rx * 0.7} ${ky - ry * 1.18} ${kx + rx * 0.74} ${ky - ry * 0.1} Q${kx} ${ky + ry * 0.5} ${kx - rx * 0.85} ${ky - ry * 0.2} Z`, t(hu.tacke));
      // halsen och huvudet (collien med sin vita krage)
      const ch = hu.fhuvud ? t(hu.fhuvud) : c;
      hh(`M${kx + rx * 0.5} ${ky - ry * 0.8} L${hx - 2} ${hy - hr * 0.6} L${hx + 2} ${hy + hr * 0.6} L${kx + rx * 0.9} ${ky + ry * 0.3} Z`, ch);
      if (hu.krage) hh(ell(kx + rx * 0.86, ky - ry * 0.5, 7.5, 12.5), t(hu.krage));
      hh(ell(hx, hy, hr, hr * 0.92), ch);
      if (hu.prickar) hh(ell(hx, hy - 4, 1.6, 1.3), t(hu.prickar), { inre: true });
      if (hu.flack) hh(ell(hx - 1.5, hy - 2.4, hr * 0.8, hr * 0.62), t(hu.flack), { inre: true });
      if (hu.typ === 'pudel') hh(ell(hx - 1, hy - hr * 0.95, 5, 4.4), c);
      const sp = S.spets;
      hh(flytt(S.nos, hx, hy), hu.mask ? t(hu.mask) : ch);
      // (tungan ute när det är varmt, när den springer och hos valpen)
      if (hu.tunga) {
        const q = hr / 8;
        const mx = hx + sp[0] * 0.55;
        const my = hy + Math.max(3, sp[1] + 3.4);
        hh(`M${r1(mx - 1.5 * q)} ${r1(my)} Q${r1(mx - 1.8 * q)} ${r1(my + 5 * q)} ${r1(mx + 0.4 * q)} ${r1(my + 5.6 * q)} Q${r1(mx + 2.4 * q)} ${r1(my + 5 * q)} ${r1(mx + 1.8 * q)} ${r1(my)} Z`, t('#d8606a'));
      }
      const nr = Math.min(1.6, 0.2 * hr + 0.3);
      hh(ell(hx + sp[0], hy + sp[1], nr, nr * 0.88), t('#0a0a0a'), { inre: true });
      hh(ell(hx + Math.min(2.6, hr * 0.4), hy - Math.min(2.4, hr * 0.36), Math.min(0.9, hr * 0.14), Math.min(0.9, hr * 0.14)), t('#0a0a0a'), { inre: true });
      // öronen
      const [ot, ol] = S.ora;
      const co = hu.oraF ? t(hu.oraF) : null;
      if (ot === 'upp') {
        const q = hr / 8.8;
        hh(`M${r1(hx - 4.5 * q)} ${r1(hy - hr * 0.55)} L${r1(hx - 2.5 * q)} ${r1(hy - hr * 0.6 - ol)} L${r1(hx + 1.5 * q + (hu.typ === 'corgi' ? 1.6 : 0))} ${r1(hy - hr * 0.75)} Z`, co || ch);
      } else if (ot === 'vik') {
        hh(`M${hx - 4} ${r1(hy - hr * 0.6)} L${hx - 2.2} ${r1(hy - hr * 0.6 - 6.5)} L${hx + 2.2} ${r1(hy - hr * 0.6 - 4)} L${hx + 0.8} ${r1(hy - hr * 0.65)} Z`, ch);
      } else if (ot === 'ros') {
        hh(`M${hx - 0.5} ${r1(hy - hr * 0.8)} Q${hx - 5.5} ${r1(hy - hr * 1.05)} ${hx - 7.5} ${r1(hy - hr * 0.15)} Q${hx - 4} ${r1(hy - hr * 0.3)} ${hx + 0.5} ${hy - 1.5} Z`, co || bak(hu.fhuvud || hu.f), { inre: true });
      } else {
        // (hängande öron; cockerns långa och lockiga)
        const ln = ol;
        hh(`M${hx - 1} ${r1(hy - hr * 0.85)} Q${r1(hx - 7 - ln)} ${hy - 3} ${r1(hx - 4.5 - ln)} ${r1(hy + hr * ln)} Q${hx - 0.5} ${r1(hy + hr * (ln + 0.05))} ${hx + 1.5} ${hy - 2} Z`, co || bak(hu.fhuvud || hu.f), { inre: true });
      }
      // (yorkshireterrierns rosett)
      if (hu.rosett) {
        const rx0 = hx - 0.5; const ry0 = hy - hr * 1.05;
        hh(`M${r1(rx0 - 3.2)} ${r1(ry0 - 1.6)} L${r1(rx0)} ${r1(ry0)} L${r1(rx0 - 3.2)} ${r1(ry0 + 1.6)} Z M${r1(rx0 + 3.2)} ${r1(ry0 - 1.6)} L${r1(rx0)} ${r1(ry0)} L${r1(rx0 + 3.2)} ${r1(ry0 + 1.6)} Z`, t(hu.rosett));
      }
      // halsbandet
      hhr(`M${kx + rx * 0.62} ${ky - ry * 1.02} L${kx + rx * 0.9} ${ky + ry * 0.05}`, t(hu.halsband || '#b8322a'), 1.8, { inre: true });
      // de närmre benen
      ben(bakben, cBen, bx[0] - 1, G.fas[2]);
      ben(fram, cBen, bx[1] - 1, G.fas[3]);
      // (yorkshireterrierns långa päls hänger ner över benen, tassarna syns under)
      if (hu.pals) kd(`M${r1(kx - rx * 1.02)} ${r1(ky - ry * 0.2)} L${r1(kx - rx * 1.12)} -3.5 L${r1(kx - rx * 0.7)} -5 L${r1(kx - rx * 0.35)} -2.8 L${r1(kx)} -5 L${r1(kx + rx * 0.4)} -3 L${r1(kx + rx * 0.82)} -5 L${r1(kx + rx * 1.04)} ${r1(ky + ry * 0.2)} Z`, c);
      // kopplet: från handen till halsbandet, i världens mått (hunden är s gånger så stor kring kx); sträckt när den
      // drar, annars hängande
      const cx = kx + s * (rx * 0.76);
      const cy = s * (ky - ry * 0.45 + G.ned);
      const [ax, ay] = handVid(GREPP[o.gF === 'dras' ? 'dras' : 'koppel']);
      if (!G.koppel) drag(`M${r1(ax)} ${r1(ay)} L${r1(cx)} ${r1(cy)}`, t('#1a1a1a'), 1.5);
      else drag(`M${r1(ax)} ${r1(ay)} Q${r1((ax + cx) / 2)} ${r1(Math.max(ay, cy) + G.koppel)} ${r1(cx)} ${r1(cy)}`, t('#1a1a1a'), 1.5);
    };
    (o.hundar || (o.hund ? [o.hund] : [])).forEach(ritaHund);
    if (o.vagn && o.vagn.typ === 'rullator') {
      // (rullatorn: handtagen, ramen ned till fyra hjul, sitsen och korgen med en kasse i)
      const [hx, hy] = handVid(GREPP.rull);
      const x0 = Math.round(hx + 3);
      const x1 = x0 + 50;
      const f = t(o.vagn.f);
      const m = { g: 'mark' };
      skugga((x0 + x1) / 2, 32);
      drag(`M${r1(hx + 4)} ${r1(hy)} L${x0} -10 M${r1(hx + 4)} ${r1(hy + 3)} Q${x0 + 30} ${r1(hy + 6)} ${x1} -10 M${x0 + 2} -52 H${x1 - 13}`, f, 2.6, m);
      del(`M${r1(hx - 5)} ${r1(hy - 2.4)} H${r1(hx + 6)} V${r1(hy + 2.4)} H${r1(hx - 5)} Z`, t('#1a1a1a'), 'mark');
      del(`M${x0 + 4} -55 H${x1 - 16} V-50 H${x0 + 4} Z`, t('#2a2a2e'), 'mark');
      del(`M${x0 + 16} -82 H${x1 - 4} L${x1 - 8} -60 H${x0 + 19} Z`, t(o.vagn.korg), 'mark', { a: 0.85 });
      drag(`M${x0 + 18} -75 H${x1 - 5} M${x0 + 18.5} -68 H${x1 - 6.5} M${x0 + 26} -82 L${x0 + 27} -60 M${x0 + 36} -82 L${x0 + 35} -60`, bak(o.vagn.korg), 0.8, { g: 'mark', inre: true });
      if (o.vagn.kasse) del(`M${x0 + 20} -80 Q${x0 + 24} -94 ${x0 + 31} -92 Q${x0 + 37} -90 ${x1 - 10} -80 Z`, t(o.vagn.kasse), 'mark');
      hjul(x0, 10, '#1a1a1a', '#9a9a9a', 5);
      hjul(x1, 10, '#1a1a1a', '#9a9a9a', 5);
    }
    if (o.vagn && o.vagn.typ === 'barnvagn') {
      const [hx, hy] = handVid(GREPP.vagn);
      const x0 = Math.round(hx + 14);
      const x1 = x0 + 78;
      const f = t(o.vagn.f);
      skugga((x0 + x1) / 2, 46);
      drag(`M${r1(hx)} ${r1(hy)} L${x0 + 6} -86 M${x0 + 8} -58 L${x0 + 14} -17 M${x1 - 8} -58 L${x1 - 12} -17 M${x0 + 14} -32 H${x1 - 12}`, t('#2a2a2e'), 2.4, { g: 'mark' });
      del(`M${r1(hx - 3)} ${r1(hy - 2.6)} H${r1(hx + 4)} V${r1(hy + 2.6)} H${r1(hx - 3)} Z`, t('#1a1a1a'), 'mark');
      del(`M${x0} -90 Q${x0 - 2} -62 ${x0 + 10} -55 H${x1 - 8} Q${x1 + 3} -60 ${x1} -86 Q${x1 - 1} -91 ${x1 - 7} -91 H${x0 + 4} Z`, f, 'mark');
      drag(`M${x0 + 1} -71 H${x1 + 0.5}`, t(o.vagn.f2), 2.2, { g: 'mark', inre: true });
      del(`M${x0 - 1} -90 Q${x0 + 1} -121 ${x0 + 30} -123 Q${x0 + 41} -110 ${x0 + 40} -90 Z`, bak(o.vagn.f), 'mark');
      drag(`M${x0 + 8} -91 Q${x0 + 10} -114 ${x0 + 30} -118 M${x0 + 20} -91 Q${x0 + 21} -108 ${x0 + 33} -113`, '#000000', 1.2, { g: 'mark', a: 0.3, inre: true });
      hjul(x0 + 14, 16, '#1a1a1a', '#c8c8c8', 7);
      hjul(x1 - 12, 16, '#1a1a1a', '#c8c8c8', 7);
      if (o.vagn.skydd) {
        del(`M${x0 - 3} -89 Q${x0 - 1} -126 ${x0 + 30} -127 Q${x0 + 50} -122 ${x1 + 2} -92 Q${x1 + 4} -70 ${x1 - 4} -56 H${x0 + 6} Q${x0 - 5} -62 ${x0 - 3} -89 Z`, t('#d8e6f0'), 'mark', { a: 0.22 });
        drag(`M${x0 + 6} -112 Q${x0 + 20} -122 ${x0 + 36} -121`, '#ffffff', 1.6, { g: 'mark', a: 0.12 + 0.2 * L.dag, inre: true });
      }
    }
    if (o.vagn && o.vagn.typ === 'cykel') {
      const [gx, gy] = handVid(GREPP.cykel);
      const fr = t(o.vagn.f);
      const ml = t('#a8a8a8');
      const m = { g: 'mark' };
      skugga(16, 64);
      hjul(-38, 33, '#1a1a1a', '#b0b0b0', 9);
      hjul(70, 33, '#1a1a1a', '#b0b0b0', 9);
      drag('M-72 -45 A36 36 0 0 1 -8 -53 M36 -45 A36 36 0 0 1 100 -53', fr, 2.6, m);
      drag('M61 -78 Q34 -42 8 -30 M8 -30 L-8 -84 M8 -30 L-38 -33 M-6 -78 L-38 -33 M58 -92 L61 -78 M61 -78 Q66 -55 70 -33', fr, 3.2, m);
      drag(`M58 -92 L57 -100 Q52 -104 ${r1(gx)} ${r1(gy)}`, t('#1a1a1a'), 2.4, m);
      drag('M-8 -84 L-9 -88', ml, 2, m);
      drag('M-6 -80 L-56 -76 M-50 -76 L-38 -33', ml, 1.6, m);
      del('M-20 -89 Q-10 -94 1 -90 Q0 -86 -4 -86 H-18 Q-21 -86 -20 -89 Z', t('#2a1c14'), 'mark');
      del('M-38 -36 Q-15 -39.5 12 -36 Q15 -30 12 -26 Q-14 -27 -38 -30 Z', fr, 'mark');
      drag('M8 -30 L13 -17', ml, 2, m);
      del('M9 -18.5 H18 V-15.5 H9 Z', t('#1a1a1a'), 'mark');
      del(ell(64, -96, 3, 3), t('#d8d8d0'), 'mark');
      if (o.vagn.korg) {
        del('M62 -110 H86 L83 -88 H64 Z', t(o.vagn.korg), 'mark');
        drag('M63 -103 H85 M63.5 -96 H84 M70 -110 L69.5 -88 M78 -110 L77 -88', bak(o.vagn.korg), 0.9, { g: 'mark', inre: true });
      }
    }
    return morkna(D, L);
  }
  // Någon som har stannat framför fönstret och tittar in, med ryggen mot en.
  // (fram: samma figur framifrån, med ansiktet och håret ovanpå, för den som tittar in sedd inifrån, gatan i
  // rum-ute.js)
  function bakDelar(o, L, fram = false) {
    const t = klarL(L);
    const bak = (c) => mix(t(c), '#000000', 0.32);
    const D = [];
    const del = (d, f, x = {}) => D.push({ d: typeof d === 'string' ? new Path2D(d) : d, f, g: '', ...x });
    // (benen och skorna är ett steg mörkare på kvällen, benSteg)
    del('M-11.5 -90 H-1 L-2 -4 H-9.5 Z M1 -90 H11.5 L9.5 -4 H2 Z', t(o.byxa), { nere: true });
    del('M-11 -5 H-1 V0 H-12 Z M1 -5 H11 L12 0 H1 Z', t(o.sko), { nere: true });
    // (en kort jacka slutar vid höften, en kappa vid knäna)
    const nere = o.stil && HEM[o.stil] < -70 ? HEM[o.stil] + 2 : -46;
    del(`M-17 -141 Q-19 -152 -9 -154 H9 Q19 -152 17 -141 L20 ${nere} Q0 ${nere + 4} -20 ${nere} Z`, t(o.rock));
    D.push({ d: new Path2D(`M0 -150 V${nere}`), s: bak(o.rock), w: 1.6, g: '', inre: true });
    del('M-17 -141 Q-23 -112 -20 -84 L-13 -85 Q-15 -112 -12 -136 Z M17 -141 Q23 -112 20 -84 L13 -85 Q15 -112 12 -136 Z', bak(o.rock));
    bredda(D, 0, o.bred);
    del('M-4.6 -159 H4.6 V-150 H-4.6 Z', bak(o.hud));
    del(ell(-10, -166, 2, 3.2), t(o.hud));
    del(ell(10, -166, 2, 3.2), t(o.hud));
    if (fram) {
      del(ell(0, -167, 10, 12), t(o.hud));
      if (o.harStil !== 'flint') del('M-10.4 -169 Q-11.6 -180.5 0 -180.5 Q11.6 -180.5 10.4 -169 Q5 -174.5 0 -174 Q-5 -174.5 -10.4 -169 Z', t(o.har));
    } else del(ell(0, -167, 10, 12), t(o.har));
    if (o.harStil === 'tupp' && !o.mossa) del('M-2.6 -176 L-3.4 -194 L0 -187 L3.4 -195 L2.6 -176 Z', t(o.har));
    if (o.halsduk) del('M-8 -157 Q0 -153 8 -157 V-149 Q0 -145 -8 -149 Z', t(o.halsduk));
    if (o.mossa) { del('M-10.5 -166 Q-11.5 -186 0 -186 Q11.5 -186 10.5 -166 Z', t(o.mossa)); del('M-11 -170 H11 V-165.5 H-11 Z', bak(o.mossa), { inre: true }); }
    return morkna(D, L);
  }

  // Delarna i ställningen P (stalln): allt utom hunden och det på marken gungar med höften, benen vrids i
  // höften, knät och fotleden (led 0, 1, 2), kappans och kjolens skört i höften med låren, överkroppen lutar
  // kring höften, armarna vrids i axeln och armbågen (och hänger lodrätt fast överkroppen lutar), och det som
  // sitter fast har sina egna vinklar. Det som hänger i handen vrids tillbaka så att det hänger rakt ner.
  // Hundens ben travar efter hur långt den har gått (tassen står still halva varvet och lyfts fram i den
  // andra), och hjulen rullar. rand: bara konturen, lineWidth rand (ljuset i kanten), annars fyllt med alfa A
  // (kontur: bara det som syns i siluetten, för speglingen) i mörkersteget z (morkna).
  // (zBen: hur mörka benen, hunden och det på marken är, MORK, när de står framför något mörkare än resten av
  // figuren; annars z som allt annat. Benen hos den som står och tittar in, bakDelar, har nere.)
  const NERE = new Set(['benF', 'benB', 'mark', 'hund', 'hkropp', 'hsvans', 'hhuvud', 'vev']);
  // Hundens kropp i ställningen P (K: hunden, ritaHund): lägre när den drar, gungar upp och ner med stegen (i galoppen
  // en gång per varv), tippar fram och bak och vaggar.
  function hundKropp(c, K, P) {
    if (K.ned) c.translate(0, K.ned);
    if (P.p == null) return;
    const w = 2 * Math.PI * K.n * P.p;
    c.translate(0, -K.bob * K.lb * (K.galopp ? 0.5 - 0.5 * Math.cos(w) : Math.abs(Math.sin(w))));
    const tipp = K.tipp + K.tippA * Math.sin(w);
    if (tipp) { c.translate(K.kx, K.ky); c.rotate(tipp * DEG); c.translate(-K.kx, -K.ky); }
    if (K.vagg) { c.translate(K.kx, 0); c.rotate(K.vagg * Math.sin(w) * DEG); c.translate(-K.kx, 0); }
  }
  // Svansen (radianer, plus är uppåt): hur den hålls och hur den viftar, efter tiden P.t (utan tid står den still);
  // högre och fortare när den nosar.
  function hundSvans(K, P) {
    const t = P.t ?? 0;
    let a = K.vs + K.va * Math.sin(2 * Math.PI * K.vf * t + K.ph);
    if (K.nos && P.t != null) a += 8 * hundNos(K, t) * (1 + Math.sin(2 * Math.PI * 3.4 * t));
    return a * DEG;
  }
  // Hur långt ner nosen är (0 … 1) hos den som nosar: en stund i taget, ett varv om 5,5 s.
  function hundNos(K, t) {
    const u = (((t + K.ph * 2) % 5.5) + 5.5) % 5.5 / 5.5;
    return kupa((u - 0.08) / 0.6, 0.2);
  }
  // Huvudet (radianer, plus är nedåt): hur det hålls, en nick med stegen, och efter tiden: nosen mot marken hos den
  // som nosar (med små snabba sniffningar), och hos de andra ibland en blick upp mot den som håller i kopplet eller en
  // snabb nos mot något på stenen.
  function hundHuvud(K, P) {
    let a = K.hv;
    if (P.p != null && K.nickA) a += K.nickA * Math.sin(4 * Math.PI * K.n * P.p);
    if (P.t != null) {
      const t = P.t;
      if (K.nos) { const e = hundNos(K, t); a += e * (30 + 2.5 * Math.sin(2 * Math.PI * 6 * t)); } else {
        const T = 7;
        const x = t + K.ph * 3;
        const k = Math.floor(x / T);
        const u = (x - k * T) / T;
        const h = hasch(K.ph * 100 + 7, k);
        if (h < 0.4) a -= 16 * kupa((u - 0.35) / 0.28, 0.3);
        else if (h < 0.6) a += 26 * kupa((u - 0.5) / 0.2, 0.3);
      }
    }
    return a * DEG;
  }
  // form: bara formen i den färg som är vald, tät (för kantljuset); kontur: bara de fyllda delarnas form (speglingen)
  function ritaDelar(c, D, P, A, form, kontur = false, z = 0, zBen = null) {
    const ans = P.ans || ANS0;
    for (const p of D) {
      // (ansiktets och händernas varianter: bara den som gäller i bilden, levande)
      if (p.om && !ans[p.om]) continue;
      if ((form || kontur) && p.inre) continue;
      if (kontur && p.s) continue;
      c.save();
      const g = p.g;
      // (hunden i sin storlek, kring kroppens mitt vid marken)
      const K = p.hk;
      if (K && K.s !== 1) { c.translate(K.kx, 0); c.scale(K.s, K.s); c.translate(-K.kx, 0); }
      if (g === 'hund') {
        // Tassen står still i marken en del av varvet (st) och förs fram i resten, lyft ly; hos den som drar står
        // benen bakom bogen (bak) och kroppen går lägre (ned).
        const h = p.hund;
        c.translate(p.px, p.py + K.ned);
        const lb = h.lb - K.ned;
        if (P.p != null) {
          let q = K.n * P.p + h.fas;
          q -= Math.floor(q);
          const E = (K.st * P.S) / (2 * K.n * K.s);
          let x;
          let y = lb;
          if (q < K.st) x = E * (1 - (2 * q) / K.st);
          else {
            const s = (q - K.st) / (1 - K.st);
            x = -E + 2 * E * s * s * (3 - 2 * s);
            y = lb - K.ly * lb * Math.sin(Math.PI * s);
          }
          x -= K.bak * E;
          c.rotate(-Math.atan2(x, y));
          c.scale(1, Math.hypot(x, y) / h.lb);
        } else if (K.ned) c.scale(1, lb / h.lb);
      } else if (g === 'hkropp' || g === 'hsvans' || g === 'hhuvud') {
        hundKropp(c, K, P);
        if (g === 'hsvans') {
          const a = hundSvans(K, P);
          if (a) { c.translate(K.sx, K.sy); c.rotate(a); c.translate(-K.sx, -K.sy); }
        } else if (g === 'hhuvud') {
          const a = hundHuvud(K, P);
          if (a) { c.translate(K.nx, K.ny); c.rotate(a); c.translate(-K.nx, -K.ny); }
        }
      } else if (g === 'vev') {
        // (vevarmen på cykeln: ett varv på ett varv i trampet, den bortre ett halvt varv efter)
        c.translate(p.px, p.py);
        if (P.p != null) c.rotate(2 * Math.PI * P.p + (p.rot0 || 0));
        else if (p.rot0) c.rotate(p.rot0);
      } else if (g === 'hjul') {
        c.translate(p.px, p.py);
        c.rotate(P.d / p.r);
      } else if (g === 'kapp') {
        // (käppen: handtaget och vinkeln räknas i stalln, kappen; stilla lodrätt bredvid)
        if (P.kapp) {
          c.translate(P.kapp[0], P.kapp[1]);
          c.rotate(P.kapp[2]);
        } else c.translate(14, -KAPP);
      } else if (g !== 'mark') {
        c.translate(P.bx, P.by);
        if (g === 'benF' || g === 'benB') {
          const b = g === 'benF' ? P.F : P.B;
          c.translate(0, -GANG.HOFT);
          c.rotate(b[0]);
          if (p.led) { c.translate(0, GANG.LAR); c.rotate(b[1]); }
          if (p.led > 1) { c.translate(0, GANG.SMA); c.rotate(b[2]); }
        } else if (g === 'kjolF' || g === 'kjolB') {
          c.translate(0, -GANG.HOFT);
          c.rotate(g === 'kjolF' ? P.kF : P.kB);
          c.translate(0, GANG.HOFT);
        } else if (P.lut) {
          c.translate(0, -GANG.HOFT);
          c.rotate(P.lut);
          c.translate(0, GANG.HOFT);
        }
        // (huvudet framskjutet eller nerdraget mellan axlarna, och böjt eller med nick; halsen följer med)
        // (och vänt bakåt över axeln, P.vand: huvudet speglat kring halsen, utom halsduken)
        if (g === 'huvud') {
          if (P.hx || P.hy) c.translate(P.hx || 0, P.hy || 0);
          const vand = P.vand != null && P.vand !== 1 && !p.hals;
          if (P.nick || vand) {
            c.translate(0, -152);
            if (vand) c.scale(P.vand, 1);
            if (P.nick) c.rotate(P.nick);
            c.translate(0, 152);
          }
        }
        if (g === 'armF' || g === 'armB') {
          const a = g === 'armF' ? P.aF : P.aB;
          c.translate(1 + ((g === 'armF' ? P.sF : P.sB) || 0), -142 + (P.sy || 0));
          c.rotate(a[0] - P.lut);
          if (p.led) { c.translate(0, 29); c.rotate(a[1]); }
          if (p.hang) { c.translate(0.4, 31); c.rotate(-(a[0] + a[1]) * 0.85); }
        } else if (g === 'fast') {
          c.translate(p.px, p.py + (P.sy || 0));
          c.rotate(p.rot * DEG - P.lut);
          if (p.led) { c.translate(0, 29); c.rotate(p.rot2 * DEG); }
          if (p.hang) { c.translate(0.4, 31); c.rotate(-(p.rot + p.rot2) * DEG); }
        } else if (g === 'par') { c.translate(24, -110); c.rotate(P.par - P.lut); c.translate(-24, 110); }
      }
      if (form) {
        if (p.s) {
          c.lineWidth = p.w;
          c.stroke(p.d);
        } else c.fill(p.d);
      } else if (p.s) {
        c.globalAlpha = A * (p.a == null ? 1 : p.a);
        c.strokeStyle = p.s;
        c.lineWidth = p.w;
        c.stroke(p.d);
      } else {
        c.globalAlpha = A * (p.a == null ? 1 : p.a);
        const zz = zBen != null && (NERE.has(g) || p.nere) ? zBen : z;
        if (p.b) {
          if (OVERDEL.has(g) && !p.inre) {
            c.save();
            c.globalCompositeOperation = 'source-atop';
            c.globalAlpha = A * 0.2;
            c.fillStyle = '#000';
            c.translate(HALLET * 1.7, 1.6);
            c.fill(p.d);
            c.restore();
          }
          c.fillStyle = volym(p, zz && p.fz ? p.fz[zz] : p.f, zz || 0);
        } else c.fillStyle = zz && p.fz ? p.fz[zz] : p.f;
        c.fill(p.d);
      }
      c.restore();
    }
  }

  // På kvällen är den som går lika mörk som mörkret där den går: utan det var en ljus rock i mörkret ljusare än
  // väggen bakom (som kvällens mask mörkar) och såg genomskinlig ut, som ett spöke. Fyra steg av samma färger
  // (MORK, fz på varje del: morkna i figurDelar och bakDelar), från 0 framför fönstret, dörren och lyktorna.
  const MORK = [0, 0.25, 0.45, 0.62];
  // (framför huset i sitt blå kvällsljus, ljuset(), hälften så mycket)
  function morkna(D, L) {
    const [grund, k] = L && L.natt ? [L.natt, 0.5] : ['#030305', 1];
    // (det som lyser, glöden i cigaretten, mörknar inte)
    for (const p of D) if (p.f && !p.lys) p.fz = MORK.map((m) => mix(p.f, grund, m * k));
    return D;
  }
  function morkSteg(x, L) {
    if (L.dag > 0.6) return 0;
    const nara = (a, b, f) => { const d = x < a ? a - x : x > b ? x - b : 0; return Math.max(0, 1 - d / f); };
    let n = Math.max(nara(FON.x, FON.x + FON.w, 160), nara(DORR.x, DORR.x + DORR.w, 120));
    if (L.lampor) n = Math.max(n, 0.6 * nara(300, 380, 150), 0.8 * nara(1640, 1800, 220));
    return Math.round((1 - L.dag / 0.6) * (1 - n) * 3);
  }

  // Benen (och hunden och det på marken) ett steg mörkare än resten på kvällen: skyltfönstrets ljus är bakom
  // överkroppen, men under fönsterbänken är bröstningen mörk, och lyktorna lyser uppifrån. Framför dörren, vars
  // glas går nästan ned till stenen, är benen som resten.
  function benSteg(x, z, L) {
    if (L.dag > 0.4 || z >= 3) return null;
    if (x > DORR.x - 20 && x < DORR.x + DORR.w + 20) return null;
    return z + 1;
  }

  // Hur mycket ljus det är bakom den som går, i kanten (0 … 1): starkast framför fönstret och dörren, lite vid
  // lyktorna, inget på dagen. (Var på figuren: kantRuta.)
  function randLjus(x, L) {
    if (L.dag > 0.6) return 0;
    const nara = (a, b, f) => { const d = x < a ? a - x : x > b ? x - b : 0; return Math.max(0, 1 - d / f); };
    let n = Math.max(nara(FON.x, FON.x + FON.w, 150), nara(DORR.x, DORR.x + DORR.w, 110));
    if (L.lampor) n = Math.max(n, 0.55 * nara(300, 380, 170), 0.6 * nara(1690, 1750, 280));
    return (1 - L.dag / 0.6) * (0.04 + 0.96 * n);
  }
  // under lyktan vid porten eller gatlyktan på bron
  const underLykta = (x, L) => L.lampor && ((x > 140 && x < 540) || (x > 1440 && x < 2000));

  // En figur i världen: fötterna i (x, y), k gånger centimetrarna, dir 1 åt höger och −1 åt vänster; var
  // i gångens varv av hur långt den har gått (x), så att foten i marken står still. spegel: upp och ned i den
  // våta stenen, svagt.
  function ritaFigur(c, f, D, x, y, t, L, ut) {
    const st = f.stil || stilVanlig();
    let P = f.sta ? STAR : stalln((f.dir * x) / (st.S * f.k) + (f.gfas || 0), st);
    // (det de gör och hur de ser ut just nu, levande; inte på gatan inifrån, där de är bakgrund)
    if (ut.liv && f.liv && !f.sta) P = levande(f, t, P);
    // (hundens svans och huvud går efter tiden; cyklisten håller i styret också när levande lutar den)
    if (!f.sta) {
      if (P === STAR) P = { ...STAR };
      P.t = t;
      if (st.cykel && ut.liv && f.liv) styret(P, st);
    }
    c.save();
    if (ut.spegel) {
      c.translate(x, y);
      c.scale(f.dir * f.k, -f.k * 0.85);
      ritaDelar(c, D, P, ut.spegel, 0, true);
      c.restore();
      return;
    }
    const varld = c.getTransform();
    HALLET = f.dir < 0 ? -1 : 1;
    c.translate(x, y);
    c.scale(f.dir * f.k, f.k);
    c.globalAlpha = 0.26 * ut.A;
    c.fillStyle = '#000';
    c.beginPath();
    c.ellipse(f.sta ? 0 : 8, 1, f.sta ? 22 : 28, 3.6, 0, 0, 2 * Math.PI);
    c.fill();
    ritaDelar(c, D, P, ut.A, false, false, ut.z || 0, ut.zBen);
    if (ut.rand > 0.1) kantljus(c, varld, D, P, ut.rand * ut.A, x, y, f.k, ut.lykta);
    c.restore();
  }

  // Kantljuset: ljuset bakom den som går fångas innanför kanten, mest på mössan, håret och axlarna (uppifrån) och
  // svagare längs ryggen och bröstet (från sidorna), bara där ljuset är bakom (kantRuta). Förut var det ett ljust
  // streck utanför hela konturen, lika brett överallt, som en gloria eller ett klistermärke (2026-11-28, "Varför är det
  // som en halo runt alla?"; användaren valde det mjuka av tre förslag). Formen ritas i halv upplösning i en egen
  // duk (KANT[0]); det som finns kvar när formen flyttad ned och åt sidorna har tagits bort ur den (KANT[1]) är kanten,
  // som får ljusets färg och läggs ovanpå med 'lighter'. Halv upplösning gör kanten mjuk och kostar inte mer än det
  // gamla strecket gjorde (en extra omgång av formen per figur i ljuset, några utsnitt; ~0,3–0,5 ms per bild).
  const KANT = [];
  const KANT_H = 0.5;
  function kantljus(c, varld, D, P, r, x, y, k, lykta) {
    const m = c.getTransform();
    const [ma, mb, mc, md, me, mf] = [m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v * KANT_H);
    // (rutan runt figuren med det den har med sig, hunden, cykeln och paraplyet, i den halva upplösningen)
    const hor = [[-130, -250], [130, -250], [-130, 8], [130, 8]].map(([u, v]) => [ma * u + mc * v + me, mb * u + md * v + mf]);
    const bx = Math.floor(Math.min(...hor.map((p) => p[0]))) - 2;
    const by = Math.floor(Math.min(...hor.map((p) => p[1]))) - 2;
    const bw = Math.ceil(Math.max(...hor.map((p) => p[0]))) + 2 - bx;
    const bh = Math.ceil(Math.max(...hor.map((p) => p[1]))) + 2 - by;
    if (!KANT.length) KANT.push(document.createElement('canvas'), document.createElement('canvas'));
    for (const d of KANT) {
      if (d.width < bw) d.width = bw;
      if (d.height < bh) d.height = bh;
    }
    const [A, B] = KANT;
    const a = A.getContext('2d');
    const b = B.getContext('2d');
    a.save();
    a.clearRect(0, 0, bw, bh);
    a.beginPath();
    a.rect(0, 0, bw, bh);
    a.clip();
    a.setTransform(ma, mb, mc, md, me - bx, mf - by);
    ritaDelar(a, D, P, 1, true);
    a.restore();
    // (formen urholkad: flyttad ned (dt) och åt sidorna (ds) och lagd med destination-in; under lyktan bara uppifrån)
    const s = Math.hypot(mc, md);
    const dt = Math.max(1, 1.25 * s);
    const ds = lykta ? 0 : Math.max(0.7, 0.5 * s);
    b.save();
    b.beginPath();
    b.rect(0, 0, bw, bh);
    b.clip();
    b.globalCompositeOperation = 'copy';
    b.drawImage(A, 0, 0, bw, bh, 0, 0, bw, bh);
    b.globalCompositeOperation = 'destination-in';
    b.drawImage(A, 0, 0, bw, bh, 0, dt, bw, bh);
    if (ds) {
      b.drawImage(A, 0, 0, bw, bh, ds, 0, bw, bh);
      b.drawImage(A, 0, 0, bw, bh, -ds, 0, bw, bh);
    }
    b.restore();
    // (kanten = formen utan det urholkade, i ljusets färg: starkast vid huvudet, svag vid fötterna)
    a.save();
    a.beginPath();
    a.rect(0, 0, bw, bh);
    a.clip();
    a.globalCompositeOperation = 'destination-out';
    a.drawImage(B, 0, 0, bw, bh, 0, 0, bw, bh);
    a.globalCompositeOperation = 'source-in';
    const g = a.createLinearGradient(0, md * -185 + mf - by, 0, mf - by);
    g.addColorStop(0, 'rgba(255,214,160,1)');
    g.addColorStop(0.35, 'rgba(255,200,140,0.75)');
    g.addColorStop(1, 'rgba(255,190,130,0.25)');
    a.fillStyle = g;
    a.fillRect(0, 0, bw, bh);
    a.restore();
    c.save();
    c.setTransform(varld.a, varld.b, varld.c, varld.d, varld.e, varld.f);
    kantRuta(c, x, y, k, lykta);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, 0.85 * r);
    c.drawImage(A, 0, 0, bw, bh, bx / KANT_H, by / KANT_H, bw / KANT_H, bh / KANT_H);
    c.restore();
  }

  // Där ljuset är bakom den som går, i världen: skyltfönstrets och dörrens glas, och under en lykta (lykta) en
  // remsa från axlarna och uppåt, så att ljuset uppifrån fångas på huvudet, mössan, axlarna och paraplyet.
  function kantRuta(c, x, y, k, lykta) {
    c.beginPath();
    c.rect(FON.x, FON.y, FON.w, FON.h);
    c.rect(DORR.x, DORR.y, DORR.w, DORR.h);
    if (lykta) c.rect(x - 160 * k, y - 300 * k, 320 * k, 172 * k);
    c.clip();
  }

  // ---------- livet: ansiktet, humöret och det man gör ----------
  //
  // De som går förbi är människor (2026-11-19, användarens önskemål: "större variation på människorna … de får gärna
  // visa någon emotion … något gör att de inte verkar mänskliga och att de verkar helt enformiga"). Var och en har ett
  // eget ansikte – näsan, hakan, ögonen, brynen, skägget, de äldres rynkor och rosiga kinder i kylan (ansiktsDrag) – och
  // ett humör för dagen: glad, lugn, sur, trött, fundersam eller stressad (humor), som syns i munnen, brynen och ögonen
  // och i hur huvudet hålls. Och de lever medan de går (levande): blinkar, vänder sig om och tittar över axeln, tittar
  // upp och ner, och ibland gör de något (AKT) – kollar klockan, vinkar åt någon, gäspar, kliar sig i huvudet, stryker
  // undan håret, nyser, hostar, suckar, ler för sig själva, skrattar till eller sjunger, tittar ner på hunden eller i
  // barnvagnen, skuggar ögonen i regnet, blåser i händerna i kylan, och barnen hoppar och pekar. I sällskap pratar de
  // med varandra (S, samtalet): den som pratar rör munnen och ibland händerna, de som lyssnar vänder sig mot den, nickar
  // och ler, ibland skrattar alla, och supportrarna sjunger med näven i luften. Den som har freestylen nickar i takt
  // och sjunger med, den som har mobilen pratar i den, och den som springer flåsar. Allt räknas ur tiden och figurens
  // egna tal (hasch), så att en stillbild (?rum-t) visar det som händer just då. Bara framför affären (ut.liv i
  // ritaFigur): inifrån och på bron är de bakgrund och går som förut, med sina ansikten.
  const ANS0 = { stangd: 1, oga: 1, bryn: 1, mun: 1 };
  // munnen (stängd) och brynen efter humöret, leendet, de höjda brynen och hur mycket käken fälls ner (cm)
  const MUN = {
    lugn: 'M8.3 -158.7 Q9.6 -158.5 10.9 -158.6',
    glad: 'M7.9 -159.6 Q8.9 -158.3 10.9 -158.6',
    sur: 'M8 -157.8 Q9.1 -159 10.9 -158.6',
    trott: 'M8.3 -158.2 Q9.6 -158.7 10.9 -158.6',
    fundersam: 'M8.5 -158.9 Q9.8 -158.4 10.9 -158.7',
    stressad: 'M8.2 -158.1 Q9.5 -158.9 10.9 -158.6',
    ledsen: 'M8.1 -157.6 Q9.3 -159.1 10.9 -158.3',
  };
  const MUN_LE = 'M7.5 -160.1 Q8.7 -158.1 10.9 -158.6';
  const BRYN = {
    lugn: 'M5.5 -169.5 Q8 -170.6 10 -169.4',
    glad: 'M5.5 -170 Q8 -171.4 10 -170.1',
    sur: 'M5.3 -170.6 Q7.8 -170.4 10.2 -168.5',
    trott: 'M5.5 -169.1 Q7.8 -169.6 10 -170.4',
    fundersam: 'M5.5 -169.3 Q7.6 -170.4 10 -170.6',
    stressad: 'M5.5 -169.2 Q7.8 -169.7 10.1 -170.5',
    ledsen: 'M5.4 -168.9 Q7.9 -169.4 10 -171.2',
  };
  const BRYN_UPP = 'M5.5 -171 Q8 -172.6 10 -171.1';
  const OPPEN = { stangd: 0, prat: 1.3, skratt: 2.8 };
  // skägget: helskägg (och stubb) från polisongen framför örat längs käken och runt hakan med munnen fri, pipskägg
  // under läppen; d: käken nere
  function skaggForm(typ, d) {
    const y = (v) => r1(v + d);
    if (typ === 'pip') return `M8.6 ${y(-157.6)} Q10.4 ${y(-157.4)} 11 ${y(-156.4)} Q11.2 ${y(-154)} 8.6 ${y(-152.8)} Q7.4 ${y(-154.6)} 8.6 ${y(-157.6)} Z`;
    return `M0.6 -167 H2.6 Q2.8 -161.6 4.8 -160.2 Q6.6 -158.8 8.3 -158.9 L8.6 ${y(-157.8)} Q9.8 ${y(-157.3)} 11 ${y(-157.7)} Q12.2 ${y(-154.2)} 8.4 ${y(-152)} Q2.4 ${y(-150.6)} -2.8 ${r1(-153.4 + d * 0.5)} Q0.2 -158 0.6 -167 Z`;
  }
  // Ansiktet i figurDelar (hd, hdr: huvudets delar): huvudet med munnen stängd, pratande och skrattande (käken nere),
  // örat, kinderna, rynkorna, ögat (öppet, den trötta med tunga ögonlock; blundar; kisar), brynen (efter humöret och
  // höjda), munnen (efter humöret, ler; öppen med tänderna när den skrattar) och skägget. om: vilken variant (P.ans).
  function ansiktet(o, hd, hdr, t, bak) {
    const A = o.ans || {};
    const hum = A.hum || 'lugn';
    for (const k of ['stangd', 'prat', 'skratt']) hd(huvudForm(A.nasa, A.haka, OPPEN[k]), t(o.hud), { om: k });
    hd(ell(-1.5, -164, 2, 3), bak(o.hud), { inre: true });
    if (A.kind) hd(ell(5.4, -161.2, 2.7, 2), t('#e05866'), { inre: true, a: A.kind });
    if (A.rynk) {
      hdr('M10 -161.2 Q8.2 -160 8.6 -157.4', bak(o.hud), 0.55, { inre: true, a: 0.75 });
      hdr('M6.6 -172.8 Q8.6 -173.4 10.1 -172.6', bak(o.hud), 0.5, { inre: true, a: 0.55 });
    }
    const og = bak('#2a2018');
    const es = A.oga || 1;
    if (hum === 'trott') {
      hd('M6.5 -166.7 A1.1 1.1 0 0 0 8.7 -166.7 Z', og, { inre: true, om: 'oga' });
      hdr('M6.2 -166.8 Q7.6 -167.4 9 -166.7', bak(o.hud), 0.9, { inre: true, om: 'oga' });
    } else hd(ell(7.6, -166.5, es, es), og, { inre: true, om: 'oga' });
    hdr('M6.4 -166.3 Q7.6 -165.5 8.8 -166.3', og, 0.75, { inre: true, om: 'blund' });
    hdr('M6.4 -165.8 Q7.6 -167.2 8.8 -165.8', og, 0.8, { inre: true, om: 'kisa' });
    const bc = bak(o.har);
    const bw = A.brynW || 1;
    hdr(BRYN[hum] || BRYN.lugn, bc, bw, { inre: true, om: 'bryn' });
    hdr(BRYN_UPP, bc, bw, { inre: true, om: 'brynUpp' });
    const lapp = bak(mix(o.hud, '#5a1e1a', 0.45));
    hdr(MUN[hum] || MUN.lugn, lapp, 0.8, { inre: true, om: 'mun' });
    hdr(MUN_LE, lapp, 0.9, { inre: true, om: 'le' });
    const svalg = t('#2a0c0e');
    hd('M10.9 -159.3 Q8.9 -159.5 8.5 -158.6 Q8.8 -157.9 10.8 -157.9 Z', svalg, { inre: true, om: 'prat' });
    hd('M11 -159.4 Q7.6 -159.9 7.5 -157.9 Q7.9 -156.3 10.7 -156.4 Z', svalg, { inre: true, om: 'skratt' });
    hdr('M10.6 -159.1 L8.4 -159.3', t('#e8e2d6'), 0.6, { inre: true, om: 'skratt', a: 0.85 });
    if (A.skagg === 'polis') hd('M0.6 -167.5 H2.6 L3 -160.5 Q1.8 -159.6 0.8 -160 Z', t(o.har), { inre: true });
    else if (A.skagg) {
      const stubb = A.skagg === 'stubb';
      for (const k of ['stangd', 'prat', 'skratt']) hd(skaggForm(A.skagg, OPPEN[k]), t(o.har), { om: k, inre: stubb || A.skagg === 'pip', ...(stubb ? { a: 0.38 } : {}) });
    }
  }
  // Humöret efter sättet att gå, vädret, klockan och vem det är (den som studsar är oftare glad, den som hasar trött
  // eller sur, den som är blöt utan paraply sur, i kostym stressad, barnen glada, den som har blommor eller pizza glad)
  const HUMOR = ['glad', 'lugn', 'sur', 'trott', 'fundersam', 'stressad', 'ledsen'];
  function humor(R, o, st, W, v) {
    if (st.namn === 'vinglar' || st.namn === 'svavar') return 'glad';
    if (st.namn === 'stampar') return 'sur';
    if (st.namn === 'deppig') return 'ledsen';
    const w = { glad: 1, lugn: 1.5, sur: 0.45, trott: 0.45, fundersam: 0.6, stressad: 0.35, ledsen: 0.1 };
    const n = st.namn;
    if (n === 'flanerar') { w.lugn += 0.6; w.fundersam += 0.4; w.glad += 0.3; }
    if (n === 'dras') { w.stressad += 0.8; w.glad += 0.4; }
    if (n === 'cyklar') { w.glad += 0.6; w.lugn += 0.4; }
    if (n === 'studsar' || n === 'slantrar' || n === 'kliver') w.glad += 1;
    if (n === 'rask' || n === 'stram' || n === 'power' || n === 'springer') w.stressad += 1.1;
    if (n === 'hasar' || n === 'lunkar') { w.trott += 1; w.sur += 0.5; w.fundersam += 0.5; }
    if (n === 'strosar') { w.lugn += 0.5; w.glad += 0.4; w.fundersam += 0.3; }
    if (n === 'frusen' || n === 'halkar') { w.sur += 0.7; w.stressad += 0.3; }
    if (W.regn && !o.paraply && o.stil !== 'regn') w.sur += 1;
    if (W.sol || W.varm) w.glad += 0.7;
    if (v.timme < 8 || v.timme >= 22) w.trott += 0.9;
    if (o.vem === 'kostym') w.stressad += 0.6;
    if (o.vem === 'barn') Object.assign(w, { glad: w.glad + 1.6, sur: 0.15, stressad: 0, trott: 0.2, ledsen: 0.05 });
    if (o.blommor || o.pizza || o.glass) w.glad += 1.2;
    let s = HUMOR.reduce((a, k) => a + w[k], 0) * R();
    for (const k of HUMOR) { s -= w[k]; if (s <= 0) return k; }
    return 'lugn';
  }
  // Ansiktsdragen (o.ans, figurDelar): näsan, hakan (dubbelhaka hos de kraftiga), ögonens storlek (barnens större),
  // brynens tjocklek (buskiga hos äldre män), rynkorna, kinderna (rosiga i kylan och hos barnen), skägget och humöret.
  function ansiktsDrag(R, o, st, W, v) {
    const barn = o.vem === 'barn';
    const aldre = o.vem === 'aldre';
    const A = { hum: o.hum || humor(R, o, st, W, v) };
    A.nasa = barn ? pick(R, ['liten', 'liten', 'uppat', 'rak']) : pick(R, aldre ? ['rak', 'stor', 'krok', 'knol', 'stor', 'liten'] : ['rak', 'rak', 'liten', 'uppat', 'stor', 'krok', 'knol', 'liten']);
    A.haka = barn ? 'svag' : (o.mage || o.bred > 1.14) && R() < 0.7 ? 'dubbel' : pick(R, ['vanlig', 'vanlig', 'svag', 'stark', 'stark']);
    A.oga = barn ? 1.18 : 0.86 + R() * 0.3;
    A.brynW = aldre && !o.kv ? 1.5 : o.kv ? 0.72 + R() * 0.2 : 0.9 + R() * 0.45;
    A.rynk = aldre;
    A.kind = barn ? (W.kall ? 0.45 : 0.24) : W.kall ? 0.32 : W.sval ? 0.12 : 0;
    if (!barn && !o.kv) {
      const r = R();
      A.skagg = r < 0.1 ? 'hel' : r < 0.16 ? 'pip' : r < 0.27 ? 'stubb' : r < 0.32 ? 'polis' : null;
      if (o.vem === 'kostym' && A.skagg === 'stubb') A.skagg = null;
    }
    return A;
  }
  // Det man gör för sig själv (aktNu): hur länge (s). Huvudets hållning efter humöret (grader, plus är nedåt).
  const AKT = { titta: 1.5, upp: 1.7, ner: 1.6, le: 2.6, klocka: 2, vinka: 2.2, gaspa: 2.3, klia: 1.6, haret: 1.2, nysa: 1.5, hosta: 1.3, sucka: 2.1, skratta: 1.5, sjunga: 3, hunden: 2.2, vagnen: 2.4, hoppa: 1.1, peka: 1.8, skydda: 2, blasa: 2.2, torka: 2, muttra: 2.4, vissla: 2.8, fnysa: 1.4 };
  const NICK = { glad: -2, lugn: 0, sur: 3, trott: 5, fundersam: 6, stressad: 1, ledsen: 9 };
  // Livet för en (o, st: sättet att gå) i sällskapet S på platsen roll: vilka händer som är lediga (inte i
  // kopplet, barnets hand, paraplyet, påsen …), hur ofta den blinkar och gör något, och vad den kan göra.
  function livFor(R, o, st, W, v, S, roll) {
    const hum = o.ans.hum;
    const barn = o.vem === 'barn';
    const bunden = st.armar === 'spring' || st.armar === 'power' || st.armar === 'balans' || st.skrid || st.cykel;
    const fri = (s) => !bunden && !(s === 'F' ? o.gF || o.kapp : o.gB) && !(o.paraply && (o.parHand === s || s === 'B')) && !(o.hang && o.hang.sida === s);
    const friF = fri('F');
    const friB = fri('B');
    const V = {
      id: 1 + Math.floor(R() * 9000), fas: R() * 60, bl: 2.6 + R() * 2.6, akP: 6.5 + R() * 6, akt: S ? 0.4 : 0.75,
      hum, barn, S, roll, friF, friB, fickaF: (o.ficka || '').includes('F'), fickaB: (o.ficka || '').includes('B'),
      hNick: (NICK[hum] || 0) + (barn ? -3 : 0), hHx: hum === 'sur' || hum === 'trott' || hum === 'ledsen' ? 0.6 : 0,
      walkman: o.walkman ? 1.6 + R() * 0.6 : 0, mobil: o.gF === 'mobil', flasar: st.namn === 'springer' || st.namn === 'power',
      kisar: W.regn && !o.paraply && !['luva', 'sydvast', 'keps', 'fiskar', 'hatt'].includes(o.hatt) && !o.tidning, regn: W.regn || W.sno,
    };
    const k = [];
    const l = (namn, w, ok = true) => { if (ok && w > 0) k.push([namn, w]); };
    if (st.cykel) { l('titta', 0.8); l('upp', 0.4); l('le', hum === 'glad' ? 1.2 : 0.4); l('vissla', hum === 'glad' ? 0.6 : 0.15); l('sjunga', o.walkman ? 0.8 : 0); } else if (st.namn === 'springer' || st.skrid) { l('titta', 1); l('upp', 0.3); } else {
      l('titta', 1.1);
      l('upp', V.regn ? 1.1 : 0.45);
      l('ner', hum === 'fundersam' || hum === 'trott' || hum === 'ledsen' ? 1 : o.barsele ? 1.6 : 0.35);
      l('le', hum === 'glad' ? 1.3 : 0.4, hum !== 'sur' && hum !== 'ledsen');
      l('klocka', hum === 'stressad' || o.vem === 'kostym' ? 1.5 : 0.35, friF && !barn);
      l('vinka', o.vem === 'ung' || hum === 'glad' ? 0.5 : 0.2, friF && !barn && hum !== 'sur' && hum !== 'ledsen');
      l('gaspa', hum === 'trott' ? 1.3 : v.timme < 8 || v.timme >= 22 ? 0.5 : 0.12);
      l('klia', hum === 'fundersam' ? 0.9 : 0.2, friF);
      l('haret', ['lang', 'page', 'lockar', 'hockey', 'svans', 'afro'].includes(o.harStil) && !o.hatt ? 0.7 : 0, friF);
      l('nysa', W.kall || W.sval ? 0.3 : 0.06);
      l('hosta', o.vem === 'aldre' || o.cigg ? 0.35 : 0.04);
      l('sucka', hum === 'ledsen' ? 1.6 : hum === 'sur' || hum === 'trott' ? 0.8 : 0.15);
      // (den ledsna torkar ögonen, den sura muttrar för sig själv och fnyser, den glada visslar)
      l('torka', hum === 'ledsen' ? 1.3 : 0, friF);
      l('muttra', hum === 'sur' ? (st.namn === 'stampar' ? 1.8 : 0.7) : 0);
      l('fnysa', hum === 'sur' ? 0.6 : 0);
      l('vissla', hum === 'glad' ? 0.7 : hum === 'lugn' ? 0.12 : 0, !barn);
      l('skratta', hum === 'glad' ? 0.3 : 0.05);
      l('sjunga', st.namn === 'vinglar' ? 2 : hum === 'glad' && o.vem === 'ung' ? 0.25 : 0);
      l('hunden', o.hund ? 2.4 : 0);
      l('vagnen', o.vagn && o.vagn.typ === 'barnvagn' ? 2.4 : 0);
      l('hoppa', barn ? 2 + (W.regn || v.blott ? 1.5 : 0) : 0);
      l('peka', barn ? 0.9 : 0, friF || friB);
      l('skydda', V.kisar ? 0.9 : W.sol ? 0.5 : 0, friF);
      l('blasa', W.kall ? (o.vante ? 0.25 : 0.8) : 0, friF && friB);
    }
    V.akter = k;
    V.vikt = k.reduce((a, [, w]) => a + w, 0);
    return V;
  }
  // Ansiktet och livet för var och en i sällskapet sk (o.ans och liv), och samtalet när de är fler än en: hur ofta de
  // är tysta (de som åker inlines långt efter varandra nästan alltid, de äldre ofta), skrattar (de unga och de på väg
  // hem från krogen oftare) och sjunger (supportrarna). Ur en egen följd (efter den förstas längd), så att kläderna
  // och allt annat ur sällskapets följd är som förut.
  function livet(sk, W, v) {
    const R = rng(Math.floor((sk.vem[0].o.h || 1) * 1e7) + sk.vem.length * 7);
    const os = sk.vem.map((m) => m.o);
    let S = null;
    if (os.length > 1) {
      const st0 = sk.vem[0].st;
      S = {
        id: 1 + Math.floor(R() * 9000), n: os.length, fas: R() * 30,
        dx: sk.vem.map((m) => m.dx || 0), barn: os.map((o) => o.vem === 'barn'),
        tyst: st0.skrid ? 0.75 : os.every((o) => o.vem === 'aldre') ? 0.5 : 0.24 + R() * 0.2,
        skratt: st0.namn === 'vinglar' ? 0.26 : os.some((o) => o.vem === 'ung') ? 0.2 : 0.11,
        sjung: os.some((o) => o.klubb) ? 0.22 : 0,
        // (de förälskade tittar på varandra också när de är tysta och skrattar ofta; de som grälar pratar hela tiden)
        kar: Boolean(sk.kar), gral: Boolean(sk.gral),
      };
      if (sk.kar) Object.assign(S, { tyst: 0.32, skratt: 0.3 });
      if (sk.gral) Object.assign(S, { tyst: 0.08, skratt: 0 });
    }
    sk.vem.forEach((m, i) => {
      m.o.ans = ansiktsDrag(R, m.o, m.st, W, v);
      m.liv = livFor(R, m.o, m.st, W, v, S, i);
    });
    return sk;
  }

  // (ett tal 0 … 1 ur a och b; mjukt 0 … 1; en kupa 0 … 1 … 0 över u 0 … 1 med kanterna e; en vinkel −π … π)
  const hasch = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const s01 = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
  const kupa = (u, e) => s01(Math.min(u, 1 - u) / e);
  const nrm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Armen (överarm 29, underarm 31 till handen) från axeln till (x, y) i kroppens mått, med armbågen framåt och nedåt:
  // vinklarna som i stalln (axelns mot lodrätt i världen, armbågens mot överarmen).
  function armTill(P, x, y) {
    const A1 = 29;
    const A2 = 31;
    const sx = 1;
    const sy = -142 + (P.sy || 0);
    let vx = x - sx;
    let vy = y - sy;
    const d0 = Math.hypot(vx, vy) || 1;
    const d = Math.max(A2 - A1 + 0.5, Math.min(A1 + A2 - 0.5, d0));
    vx *= d / d0;
    vy *= d / d0;
    const g = Math.acos(Math.max(-1, Math.min(1, (A1 * A1 + d * d - A2 * A2) / (2 * A1 * d))));
    const a0 = Math.atan2(-vx, vy) + g;
    const ex = sx - A1 * Math.sin(a0);
    const ey = sy + A1 * Math.cos(a0);
    const w = Math.atan2(-(sx + vx - ex), sy + vy - ey);
    return [nrm(a0 + P.lut), nrm(w - a0)];
  }
  // en punkt (x, y) på huvudet i kroppens mått, med huvudets ställning (som i ritaDelar; barnens huvud är större)
  function iHuvud(V, P, x, y) {
    if (V.barn) { x = 1 + 1.3 * (x - 1); y = -150 + 1.3 * (y + 150); }
    const n = P.nick || 0;
    const c = Math.cos(n);
    const s = Math.sin(n);
    const q = y + 152;
    return [(P.hx || 0) + (P.vand ?? 1) * (x * c - q * s), (P.hy || 0) - 152 + x * s + q * c];
  }
  // Det den gör för sig själv just nu (eller null): i varje avsnitt om V.akP s ibland något, lottat efter vikterna, en
  // stund in i avsnittet. tl: hur länge den har hållit på (s), u: hur långt den har kommit (0 … 1).
  function aktNu(V, tau) {
    if (!V.vikt) return null;
    const k = Math.floor(tau / V.akP);
    if (hasch(V.id + 31, k) > V.akt) return null;
    let s = hasch(V.id + 37, k) * V.vikt;
    let namn = V.akter[V.akter.length - 1][0];
    for (const [n, w] of V.akter) { s -= w; if (s <= 0) { namn = n; break; } }
    const d = AKT[namn];
    const tl = tau - (k * V.akP + hasch(V.id + 41, k) * Math.max(0, V.akP - d));
    return tl >= 0 && tl <= d ? { namn, tl, u: tl / d, d } : null;
  }
  // Ställningen P0 (stalln) för figuren f vid tiden t, med livet: huvudet (nick, vand: bakåt över axeln), axlarna (sy),
  // lutningen, hoppet (by), armarna som gör något (aF, aB) och vilka av ansiktets varianter som syns (ans).
  function levande(f, t, P0) {
    const V = f.liv;
    const P = { ...P0 };
    const tau = t + V.fas;
    let nick = V.hNick;
    let bak = 0;
    let mun = V.hum === 'glad' && hasch(V.id, Math.floor(tau / 7)) < 0.5 ? 'le' : 'mun';
    let oga = V.kisar ? 'kisa' : 'oga';
    let bryn = 'bryn';
    let sy = 0;
    let hopp = 0;
    let lut = 0;
    const arm = { F: null, B: null };
    const vikt = { F: 0, B: 0 };
    // (armen: vinklar [axel, armbåge], en punkt i kroppens mått { x, y } eller på huvudet { hx, hy }, med vikten w)
    const gest = (s, a, w) => { if (w > vikt[s]) { arm[s] = a; vikt[s] = w; } };
    const prat = (x) => (hasch(V.id + 3, Math.floor(x * 7)) < 0.62 ? 'prat' : 'mun');
    const tala = (tl) => [(-12 + 6 * Math.sin(2 * Math.PI * 1.3 * tl)) * DEG, (-70 + 16 * Math.sin(2 * Math.PI * 2.1 * tl + 1)) * DEG];
    const skratta = (e, tl) => {
      if (e <= 0) return;
      const sk = Math.abs(Math.sin(2 * Math.PI * 4.2 * tl));
      nick -= e * (7 + 4 * sk);
      sy -= e * 1.5 * sk;
      lut -= e * 2.5;
      if (e > 0.3) { mun = sk > 0.3 ? 'skratt' : 'prat'; oga = 'kisa'; bryn = 'brynUpp'; }
    };
    let upptagen = false;

    // samtalet: avsnitt om 2,4 s, tysta, där någon pratar, där alla skrattar eller där de sjunger
    const S = V.S;
    if (S) {
      const SEG = 2.4;
      const q = (t + S.fas) / SEG;
      const j = Math.floor(q);
      const u = q - j;
      const tl = u * SEG;
      const jag = V.roll;
      const typ = (jj) => { const h = hasch(S.id, jj); return h < S.tyst ? 'tyst' : h < S.tyst + S.skratt ? 'skratt' : h < S.tyst + S.skratt + S.sjung ? 'sjung' : 'prat'; };
      const talare = (jj) => Math.floor(hasch(S.id + 7, jj) * S.n);
      const ty = typ(j);
      // Vem jag tittar på en stund i avsnittet (en blick på 1–1,7 s, sedan framåt igen): den som pratar, oftast, och
      // ibland den jag pratar med; ingen när det är tyst. Går den bakom mig vänder jag mig om, är det ett barn tittar
      // jag ner, och barnet tittar upp.
      let m = null;
      if (ty === 'prat' || ty === 'skratt') {
        const tal = talare(j);
        if (tal !== jag) m = ty === 'skratt' || hasch(S.id + 5 + jag, j) < 0.7 ? tal : null;
        else if (ty === 'prat' && hasch(S.id + 11, j) < 0.6) {
          m = Math.floor(hasch(S.id + 37, j) * (S.n - 1));
          if (m >= jag) m++;
        }
      }
      // (de förälskade tittar på varandra också när det är tyst; i grälet vänder sig den som går först om bara för att
      // säga något, och den som pratar tittar på den andra)
      if (S.kar && m == null && hasch(S.id + 61 + jag, j) < 0.7) m = jag === 0 ? 1 : 0;
      if (S.gral && ty === 'prat') m = talare(j) === jag ? 1 - jag : jag === 0 ? null : m;
      if (m != null) {
        const u0 = 0.05 + 0.25 * hasch(S.id + 29 + jag, j);
        const u1 = Math.min(0.95, u0 + 0.42 + 0.28 * hasch(S.id + 31 + jag, j));
        const e = kupa((u - u0) / (u1 - u0), Math.min(0.45, 0.28 / ((u1 - u0) * SEG)));
        if (S.dx[m] < S.dx[jag] - 4) bak = e;
        if (S.barn[m] && !S.barn[jag]) nick += 13 * e;
        if (!S.barn[m] && S.barn[jag]) nick -= 16 * e;
        if (S.kar && e > 0.35 && ty === 'tyst') { mun = 'le'; nick -= 3 * e; }
      }
      if (ty === 'prat' && talare(j) === jag) {
        upptagen = true;
        if (u > 0.05 && u < 0.93) mun = prat(tau);
        if (!S.gral && hasch(S.id + 17 + jag, j) < 0.3) bryn = 'brynUpp';
        const sida = V.friF ? 'F' : V.friB ? 'B' : null;
        if (S.gral) {
          // (för talan med händerna, handflatorna upp, och skakar dem i takt med orden; hakan fram)
          const k = kupa(u, 0.12);
          const s1 = Math.sin(2 * Math.PI * 2.4 * tl);
          if (V.friF) gest('F', [(-36 + 12 * s1) * DEG, (-60 + 22 * s1) * DEG], k);
          if (V.friB && jag > 0) gest('B', [(-26 - 10 * s1) * DEG, (-50 - 18 * s1) * DEG], k);
          nick -= 3 * k;
          sy -= 0.8 * k;
        } else if (sida && hasch(S.id + 13 + jag, j) < 0.45) gest(sida, tala(tl), kupa(u, 0.14));
      } else if (ty === 'prat') {
        if (hasch(S.id + 19 + jag, j) < 0.4) nick += 3.5 * Math.max(0, Math.sin(2 * Math.PI * 2 * tl)) * kupa(u, 0.2);
        if (u > 0.45 && hasch(S.id + 23 + jag, j) < 0.35) mun = 'le';
      } else if (ty === 'skratt') {
        upptagen = true;
        skratta(kupa((u - 0.05 * jag) / 0.82, 0.22), tl);
      } else if (ty === 'sjung') {
        // (i takt, samma för alla)
        upptagen = true;
        const e = kupa(u, 0.12);
        const s = Math.sin(2 * Math.PI * 2 * t);
        if (e > 0.3) mun = s > 0 ? 'skratt' : 'prat';
        bryn = 'brynUpp';
        nick -= (4 + 2 * s) * e;
        if (V.friF) gest('F', [(-160 + 5 * s) * DEG, (-12 + 12 * s) * DEG], e);
      }
    }
    // mobilen: pratar, lyssnar och nickar, skrattar ibland
    if (V.mobil && !upptagen) {
      upptagen = true;
      const q = tau / 2.6;
      const j = Math.floor(q);
      const u = q - j;
      const tl = u * 2.6;
      const h = hasch(V.id + 47, j);
      nick += 3;
      if (h < 0.5) {
        if (u > 0.05 && u < 0.93) mun = prat(tau);
        if (V.friB && hasch(V.id + 53, j) < 0.4) gest('B', tala(tl), kupa(u, 0.14));
      } else if (h > 0.86) skratta(kupa(u / 0.8, 0.2), tl);
      else if (h > 0.6) nick += 3 * Math.max(0, Math.sin(2 * Math.PI * 2 * tl)) * kupa(u, 0.2);
    }
    // freestylen: nickar i låtens takt och sjunger med ibland
    if (V.walkman && !upptagen) {
      const slag = Math.abs(Math.sin(Math.PI * V.walkman * t + V.id));
      nick += 4.5 * slag * slag * slag - 1.5;
      if (hasch(V.id + 43, Math.floor(tau / 3.4)) < 0.35) mun = slag > 0.55 ? 'prat' : 'mun';
    }
    // (den som springer eller powerwalkar flåsar)
    if (V.flasar && !upptagen) mun = (t * 1.5 + V.fas) % 1 < 0.55 ? 'prat' : 'mun';

    const ak = upptagen ? null : aktNu(V, tau);
    if (ak) {
      const { namn, tl, u, d } = ak;
      const e = kupa(u, Math.min(0.45, 0.3 / d));
      if (namn === 'titta') bak = Math.max(bak, e);
      else if (namn === 'upp') { nick -= 17 * e; if (e > 0.5 && V.regn) oga = 'kisa'; }
      else if (namn === 'ner') nick += 15 * e;
      else if (namn === 'le') { if (e > 0.15) mun = 'le'; nick -= 2 * e; if (u > 0.3 && u < 0.55) oga = 'kisa'; }
      else if (namn === 'klocka') {
        nick += 22 * e;
        gest('F', { x: 31, y: -127 }, e);
        if (u > 0.55 && V.hum !== 'stressad') bryn = 'brynUpp';
      } else if (namn === 'vinka') {
        const s = Math.sin(2 * Math.PI * 2.6 * tl);
        gest('F', [(-152 + 4 * s) * DEG, (-6 + 24 * s) * DEG], e);
        nick -= 5 * e;
        if (e > 0.3) { bryn = 'brynUpp'; mun = u > 0.22 && u < 0.5 ? prat(tau) : 'le'; }
      } else if (namn === 'gaspa') {
        const g = kupa((u - 0.08) / 0.8, 0.28);
        nick -= 15 * g;
        sy -= 1.8 * g;
        lut -= 2 * g;
        if (g > 0.3) { mun = 'skratt'; oga = 'blund'; bryn = 'brynUpp'; }
        if (V.friF) gest('F', { hx: 16, hy: -157 }, kupa((u - 0.15) / 0.7, 0.25));
      } else if (namn === 'klia') {
        nick += 6 * e;
        gest('F', { hx: -1 + 2.4 * Math.sin(2 * Math.PI * 3.5 * tl), hy: -180 }, e);
      } else if (namn === 'haret') {
        nick -= 6 * e;
        gest('F', { hx: 9 - 15 * s01((u - 0.2) / 0.55), hy: -176 }, e);
      } else if (namn === 'nysa') {
        const k1 = s01(u / 0.4) * (1 - s01((u - 0.42) / 0.06));
        const k2 = s01((u - 0.42) / 0.06) * (1 - s01((u - 0.6) / 0.35));
        nick += -10 * k1 + 18 * k2;
        sy -= 1.4 * k1 - 0.6 * k2;
        if (k1 > 0.3) { mun = 'prat'; bryn = 'brynUpp'; oga = 'kisa'; }
        if (k2 > 0.3) { mun = 'skratt'; oga = 'blund'; }
        if (V.friF) gest('F', { hx: 15, hy: -160 }, kupa((u - 0.25) / 0.6, 0.3));
      } else if (namn === 'hosta') {
        const s = Math.max(0, Math.sin(2 * Math.PI * 3 * tl));
        nick += (3 + 7 * s) * e;
        if (s > 0.5 && e > 0.3) { mun = 'prat'; oga = 'blund'; }
        if (V.friF) gest('F', { hx: 14, hy: -158 }, e);
      } else if (namn === 'sucka') {
        const upp = s01(u / 0.35) * (1 - s01((u - 0.42) / 0.16));
        const ner = s01((u - 0.42) / 0.16) * (1 - s01((u - 0.72) / 0.28));
        sy += -2.6 * upp + 0.9 * ner;
        nick += -3 * upp + 8 * ner;
        if (upp > 0.5) bryn = 'brynUpp';
        if (ner > 0.4) { mun = 'prat'; oga = 'blund'; }
      } else if (namn === 'skratta') skratta(kupa(u, 0.2), tl);
      else if (namn === 'torka') {
        // (för handryggen mot ögat och blundar, huvudet sjunker)
        nick += 8 * e;
        gest('F', { hx: 8.5 + 1.2 * Math.sin(2 * Math.PI * 2.2 * tl), hy: -167 }, e);
        if (e > 0.4) oga = 'blund';
      } else if (namn === 'muttra') {
        // (pratar för sig själv och skakar lite på huvudet)
        if (u > 0.08 && u < 0.9) mun = prat(tau * 1.7);
        nick += (2 + 2.5 * Math.sin(2 * Math.PI * 3.1 * tl)) * e;
        bak = Math.max(bak, 0.16 * e * (0.5 + 0.5 * Math.sin(2 * Math.PI * 2.6 * tl)));
      } else if (namn === 'fnysa') {
        // (kastar huvudet bakåt och åt sidan och blundar)
        const k1 = s01(u / 0.25) * (1 - s01((u - 0.45) / 0.5));
        nick -= 10 * k1;
        sy -= 1.2 * k1;
        bak = Math.max(bak, 0.22 * k1);
        if (k1 > 0.4) oga = 'blund';
      } else if (namn === 'vissla') {
        // (läpparna i en trut och huvudet i takt)
        if (e > 0.2) mun = 'prat';
        nick += (-2 + 2.5 * Math.sin(2 * Math.PI * 1.8 * tl)) * e;
        if (e > 0.4) bryn = 'brynUpp';
      }
      else if (namn === 'sjunga') {
        const s = Math.sin(2 * Math.PI * 2.3 * tl);
        if (e > 0.3) { mun = s > 0 ? 'skratt' : 'prat'; bryn = 'brynUpp'; if (s > 0.6) oga = 'blund'; }
        nick -= (6 + 3 * s) * e;
      } else if (namn === 'hunden' || namn === 'vagnen') {
        nick += (namn === 'hunden' ? 20 : 18) * e;
        if (e > 0.3) { mun = u > 0.32 && u < 0.72 ? prat(tau) : 'le'; bryn = 'brynUpp'; }
      } else if (namn === 'hoppa') {
        hopp = 13 * Math.sin(Math.PI * ((tl % 0.55) / 0.55));
        if (hopp > 1) { mun = 'le'; bryn = 'brynUpp'; }
      } else if (namn === 'peka') {
        gest(V.friF ? 'F' : 'B', [-96 * DEG, -6 * DEG], e);
        nick -= 6 * e;
        if (e > 0.3) { bryn = 'brynUpp'; mun = u > 0.3 && u < 0.62 ? prat(tau) : 'le'; }
      } else if (namn === 'skydda') {
        nick -= 5 * e;
        gest('F', { hx: 15, hy: -172 }, e);
        if (e > 0.5) oga = 'kisa';
      } else if (namn === 'blasa') {
        nick += 5 * e;
        sy -= 1.6 * e;
        gest('F', { hx: 15, hy: -158 }, e);
        gest('B', { hx: 13, hy: -156 }, e);
        if (e > 0.5 && Math.sin(2 * Math.PI * 1.1 * tl) > 0.2) mun = 'prat';
      }
    }
    // blinkar: en gång på 2,6–5,2 s, ibland två gånger tätt
    if (oga === 'oga') {
      const k = Math.floor(tau / V.bl);
      const x = tau - k * V.bl - hasch(V.id + 2, k) * (V.bl - 0.6);
      const lang = V.hum === 'trott' ? 0.26 : 0.14;
      if ((x >= 0 && x < lang) || (hasch(V.id + 9, k) < 0.2 && x >= 0.32 && x < 0.32 + lang)) oga = 'blund';
    }

    P.nick = (P0.nick || 0) + nick * DEG;
    if (V.hHx) P.hx = (P0.hx || 0) + V.hHx;
    // (huvudet vänds över axeln: speglas, smalt på vägen så att det ser ut som en vridning)
    if (bak > 0.001) { const s = 1 - 2 * bak; P.vand = s < 0 ? Math.min(-0.2, s) : Math.max(0.2, s); }
    if (sy) P.sy = (P0.sy || 0) + sy;
    if (lut) P.lut = P0.lut + lut * DEG;
    if (hopp) P.by = P0.by - hopp;
    // (armen som gör något: till en punkt går handen dit i en rak linje från där den var, annars vinklarna emellan)
    for (const s of ['F', 'B']) {
      const w = vikt[s];
      if (w <= 0.001) continue;
      const a = arm[s];
      const a0 = s === 'F' ? P0.aF : P0.aB;
      const k = s === 'F' ? 'aF' : 'aB';
      if (a.hx != null || a.x != null) {
        const [x, y] = a.hx != null ? iHuvud(V, P, a.hx, a.hy) : [a.x, a.y];
        const b0 = a0[0] - P0.lut;
        const b1 = b0 + a0[1];
        const hx = 1 - 29 * Math.sin(b0) - 31 * Math.sin(b1);
        const hy = -142 + (P.sy || 0) + 29 * Math.cos(b0) + 31 * Math.cos(b1);
        P[k] = armTill(P, hx + (x - hx) * w, hy + (y - hy) * w);
      } else P[k] = [a0[0] + nrm(a[0] - a0[0]) * w, a0[1] + nrm(a[1] - a0[1]) * w];
    }
    P.ans = {
      stangd: mun === 'mun' || mun === 'le', mun: mun === 'mun', le: mun === 'le', prat: mun === 'prat', skratt: mun === 'skratt',
      oga: oga === 'oga', blund: oga === 'blund', kisa: oga === 'kisa', bryn: bryn === 'bryn', brynUpp: bryn === 'brynUpp',
      fickaF: V.fickaF && vikt.F > 0.08, fickaB: V.fickaB && vikt.B > 0.08,
    };
    return P;
  }

  // ---------- vilka som går förbi ----------
  //
  // Hur många som går förbi: efter gatan inifrån (RumUte.trafik) men färre, färre i ösregn och kyla, nästan ingen
  // mitt i natten. Var och en (eller ett sällskap) går över hela bilden, åt det ena eller andra hållet, på sitt
  // avstånd från fasaden (fötterna där, och lika mycket större), och nästa gång är det någon annan (folket). Det är 90-tal: vindjackor i
  // färgblock, dunjackor, skinnjackor, bomberjackor, trenchcoats, myskläder, vida jeans, bakvända kepsar,
  // freestyle med orange öronkuddar, fyrkantiga ryggsäckar, plastpåsar och en och annan mobiltelefon med
  // antenn. Och klädda efter vädret: paraply, regnrock och sydväst, gummistövlar och regnskydd på
  // barnvagnen i regnet, mössa, halsduk och lovikkavantar i kylan, pulka i snön, shorts och glass i värmen.
  const F90 = {
    kappa: ['#1c1f26', '#2b2f38', '#3a3226', '#20283a', '#5a2a2a', '#6b6458', '#2e3a2e', '#5a2a4a', '#b8a07a', '#2a4a4e'],
    trench: ['#b8a07a', '#a89070', '#7a6a50', '#2a2e38', '#c8b48a'],
    dun: ['#1a1a1e', '#26346a', '#8a1e1e', '#d8a83a', '#4a2a6a', '#1e6a6a', '#b8bcc0', '#2a5a3a', '#c8322a'],
    vind: [['#4a2a6a', '#1e8a8a', '#e8e4dc'], ['#1d3a7a', '#d8407a', '#e8d84a'], ['#1e6a4a', '#4a2a6a', '#f3ead9'], ['#c8322a', '#1d2a4a', '#e8e4dc'], ['#10306a', '#e8b923', '#c8322a'], ['#2a2a30', '#2a8ad0', '#e0408a'], ['#1e8a8a', '#e8e4dc', '#4a2a6a']],
    regn: ['#e8b923', '#1d2a4a', '#c8322a', '#2a5a3a', '#4a4a52', '#e8b923', '#2a5ab0'],
    skinn: ['#121214', '#2a1c14', '#121214', '#3a2418'],
    bomber: ['#3a4430', '#121418', '#1d2a4a', '#5a1e22'],
    jeans: ['#4a6a90', '#5a7aa0', '#34507a'],
    falt: ['#4a5034', '#5a5a3a', '#3a4a3a', '#6a5a3a'],
    luv: ['#7a7a7a', '#1d2a4a', '#5a2a2a', '#2a5a3a', '#d8d4c8', '#1a1a1a', '#8a1e1e', '#4a2a6a'],
    kavaj: ['#2a2e38', '#3a3a40', '#5a4a3a', '#6a2a2a', '#1c2030', '#c8b89a'],
    tshirt: ['#f3ead9', '#e8e4dc', '#1a1a1a', '#c8322a', '#2a5ab0', '#f0c040', '#7ab07a', '#d8407a', '#1e8a8a', '#4a2a6a'],
    skjorta: ['#8a1e1e', '#2a4a6a', '#e8e4dc', '#5a7aa0', '#3a5a3a', '#c8b48a'],
    overall: ['#4a2a6a', '#1e8a8a', '#c8322a', '#d8407a', '#2a5ab0', '#e8b923'],
    barnregn: ['#e8b923', '#c8322a', '#2a5ab0', '#2a8a4a', '#e8b923'],
    byxa: ['#3b4a6a', '#4a6a90', '#1d1d20', '#2a2a2e', '#4a4a50', '#b8a888', '#34405a', '#3a3226'],
    ljusjeans: ['#7a98b8', '#6a8aac', '#3b4a6a', '#1d1d20', '#4a6a90'],
    shorts: ['#d8ccb0', '#3a4a66', '#6a7a5a', '#4a6a90', '#1a1a1a', '#7a98b8'],
    kjol: ['#1a1a1e', '#2a2a40', '#5a2a2a', '#3a3a3a', '#6a5a3a', '#2a4a4e'],
    sneaker: ['#e8e4dc', '#f0ece4', '#d8d4cc', '#1a1a1a'],
    kanga: ['#141414', '#2a1c14', '#3a2a1a', '#141414'],
    stovel: ['#1d3a2a', '#111111', '#c8322a', '#e8b923', '#1d2a4a', '#111111'],
    mossa: ['#8a1e1e', '#1f2a44', '#d8cbb0', '#2a2a2a', '#1e6a6a', '#4a2a6a', '#e8b923', '#c8322a', '#2a5a3a', '#7a7a76', '#e86a1a', '#2a5ab0', '#d8407a', '#5a3a22', '#a8c8d8', '#3a4430'],
    halsduk: ['#c8322a', '#e0c040', '#2a5ab0', '#f3ead9', '#1e6a6a', '#5a2a4a', '#2a2a2a', '#8a1e1e', '#7a7a76', '#e86a1a', '#b8a07a', '#2a5a3a', '#4a2a6a', '#1d2a4a', '#d8407a'],
    vante: ['#1a1a1a', '#3a2a1a', '#8a1e1e', '#2a3a6a', '#7a7a76', '#2a5a3a', '#4a2a6a', '#c8322a'],
    pals: ['#3a2e24', '#5a4a3a', '#1a1a1a', '#8a7a68', '#d8ccb0', '#6a5a48'],
    muffar: ['#ece6da', '#d8407a', '#1a1a1a', '#c8b8a0', '#8a1e1e', '#4a2a6a', '#2a5ab0'],
    hud: ['#e8c4a0', '#c99a72', '#8a5a3a', '#f0d2b4', '#e0b896', '#5a3a26', '#f0d2b4'],
    har: ['#2a1c12', '#6a4a2a', '#c9a46a', '#1a1a1a', '#8a8a86', '#a85a2a', '#d8c08a', '#3a2418'],
    gra: ['#8a8a86', '#c8c8c4', '#6a6a66', '#d8d4cc', '#a8a8a4'],
    paraply: ['#1a1a1e', '#2a3a6a', '#8a1e1e', '#2a5a3a', '#d8b03a', '#1a1a1e', '#4a2a6a', '#1e6a6a'],
    golf: [['#1d2a4a', '#e8e4dc'], ['#c8322a', '#e8e4dc'], ['#1e5a3a', '#e8e4dc'], ['#1a1a1e', '#d8b03a'], ['#2a5ab0', '#e8b923'], ['#c8322a', '#1d2a4a']],
    ryggsack: ['#c8322a', '#2a5ab0', '#2a5a3a', '#e8b923', '#1a1a1a', '#e0408a'],
  };
  // byggnaden (överkroppens bredd, bredda) efter vem: unga oftare smala, äldre oftare runda
  const BYGG = {
    ung: [0.86, 0.9, 0.94, 1, 1, 1.1, 1.18],
    vuxen: [0.88, 0.94, 1, 1, 1.08, 1.16, 1.26],
    aldre: [0.92, 1, 1.08, 1.16, 1.26, 1.26],
    kostym: [0.94, 1, 1.08, 1.16, 1.26],
    barn: [0.9, 1, 1, 1.12],
  };
  // vädret för kläderna
  function vadret(v, L) {
    const regn = v.fall === 'regn' || v.fall === 'blandat';
    return {
      regn, sno: v.fall === 'sno' || v.fall === 'blandat', snoMark: v.snotackt,
      kall: v.kanns < 3, sval: v.kanns >= 3 && v.kanns < 11, varm: v.kanns >= 16, hett: v.kanns >= 21,
      sol: L.sol > 0.4 && L.dag > 0.6,
      // (halt: snö på marken kring nollan, eller blött och minusgrader)
      halt: (v.snotackt && v.temp > -8 && v.temp < 2.5) || (v.blott && v.temp < 0.5),
    };
  }
  // (en annan färg ur listan än c, oftast)
  const annan = (R, a, c) => { const x = pick(R, a); return x === c ? pick(R, a) : x; };
  // Mössan i kylan: stickad mössa (med eller utan tofs och ränder), en som slokar bakåt, den korta sjömansmössan
  // högt på huvudet (docker), jokkmokksmössan med öronlappar (oron), öronmuffar, ett stickat pannband, luvtröjans
  // luva under jackan, rånarluvan på barnen och pälsmössan på de äldre och i sträng kyla.
  function vinterHatt(R, vem, kv, v) {
    if (vem === 'barn') return pick(R, ['mossa', 'mossa', 'mossa', 'oron', 'luva']);
    if (v.kanns < -8 && R() < 0.35) return vem === 'ung' ? 'oron' : pick(R, ['oron', 'pals']);
    const k = vem === 'ung' ? ['mossa', 'mossa', 'slak', 'slak', 'docker', 'oron', 'luva', ...(kv ? ['muffar', 'pannband'] : ['docker', 'luva'])]
      : vem === 'aldre' ? ['mossa', 'mossa', 'pals', ...(kv ? ['muffar'] : ['mossa'])]
        : vem === 'kostym' ? ['mossa', 'pals', 'hatt']
          : ['mossa', 'mossa', 'mossa', 'oron', 'slak', ...(kv ? ['muffar', 'pannband'] : ['docker', 'pals'])];
    return pick(R, k);
  }
  // Kläderna och det man har med sig, för en som är ung, vuxen, gammal, i kostym eller ett barn (vem), i
  // vädret W. x: utanParaply, utanHatt. Ger o till figurDelar (och bakDelar: rock, byxa, sko, hud, har,
  // halsduk, mossa).
  function klad(R, v, L, W, vem = 'vuxen', x = {}) {
    const ung = vem === 'ung';
    const aldre = vem === 'aldre';
    const barn = vem === 'barn';
    const kostym = vem === 'kostym';
    // (kjol, långt hår och sjalett för en del)
    const kv = !kostym && !x.man && R() < 0.5;
    const o = { vem, barn, kv, hud: pick(R, F90.hud) };
    o.har = aldre ? pick(R, F90.gra) : pick(R, F90.har);
    // Längden (del av skalan; kvinnor lite kortare i snitt, äldre lite hopsjunkna) och byggnaden: smal,
    // vanlig, kraftig eller rund med mage (bredden på överkroppen, bredda).
    o.h = barn ? 0.6 + R() * 0.04 : (kv ? 0.95 : 1.01) - (aldre ? 0.025 : 0) + (R() + R() - 1) * 0.065;
    o.bred = pick(R, BYGG[vem] || BYGG.vuxen);
    o.mage = o.bred > 1.15 && !barn && R() < 0.75;
    // (bland de unga en och annan punkare med tuppkam och nitar, eller hårdrockare med långt hår, i skinnjacka)
    const sub = ung && !W.varm && R() < 0.1 ? (R() < 0.5 ? 'punk' : 'hardrock') : null;
    let stil;
    if (barn) stil = W.regn ? 'regn' : W.kall || W.snoMark ? 'overall' : W.varm ? 'tshirt' : pick(R, ['vind', 'dun', 'luv', 'jeans']);
    else if (kostym) stil = W.kall ? pick(R, ['kappa', 'kappa', 'trench']) : W.varm ? 'kavaj' : pick(R, ['trench', 'kappa', 'kavaj']);
    else if (W.kall) stil = pick(R, aldre ? ['kappa', 'kappa', 'dun', 'falt'] : ung ? ['dun', 'dun', 'bomber', 'skinn', 'falt'] : ['kappa', 'dun', 'dun', 'falt', 'kappa', 'skinn', 'trench']);
    else if (W.varm) stil = pick(R, aldre ? ['skjorta', 'kavaj', 'tshirt'] : ung ? ['tshirt', 'tshirt', 'luv', 'skjorta', 'trackdrakt'] : ['tshirt', 'skjorta', 'tshirt', 'kavaj', 'jeans']);
    else if (W.sval) stil = pick(R, aldre ? ['kappa', 'trench', 'falt', 'kavaj', 'kappa'] : ung ? ['vind', 'vind', 'bomber', 'skinn', 'jeans', 'luv', 'trackdrakt', 'dun'] : ['trench', 'kappa', 'skinn', 'vind', 'jeans', 'falt', 'bomber', 'dun', 'kappa']);
    else stil = pick(R, aldre ? ['trench', 'kavaj', 'falt', 'skjorta'] : ung ? ['vind', 'jeans', 'luv', 'trackdrakt', 'skjorta', 'bomber'] : ['jeans', 'vind', 'skinn', 'kavaj', 'trench', 'luv', 'skjorta']);
    if (W.regn && !barn && !kostym && R() < (aldre ? 0.15 : 0.25)) stil = 'regn';
    if (sub) stil = 'skinn';
    o.stil = stil;
    if (stil === 'vind' || stil === 'trackdrakt') {
      const b = pick(R, F90.vind);
      o.rock = b[0];
      o.blk = [b[1], b[2]];
      o.arm = R() < 0.5 ? b[1] : b[0];
    } else {
      o.rock = pick(R, barn && stil === 'regn' ? F90.barnregn : F90[stil]);
      o.arm = o.rock;
    }
    o.lang = HEM[stil] > -70;
    // (dunjackan ibland i två färger med axlarna i den ena, och i kylan pälskanten på luvan som ligger nere bak
    // på dunjackan och fältjackan)
    if (stil === 'dun' && R() < 0.3) { o.duo = annan(R, F90.dun, o.rock); if (R() < 0.5) o.arm = o.duo; }
    if ((stil === 'dun' || stil === 'falt') && W.kall && !barn && R() < 0.3) o.pals = pick(R, F90.pals);
    if (stil === 'kavaj') { o.skjorta = pick(R, ['#e8e4dc', '#c8d8e8', '#f3ead9']); o.slips = kostym ? pick(R, ['#8a1e1e', '#1d2a4a', '#5a2a6a', '#c8a83a']) : null; }
    if (stil === 'tshirt' && R() < 0.4) o.tryck = pick(R, ['#c8322a', '#e8b923', '#2a5ab0', '#1a1a1a', '#e8e4dc']);
    // (landslagströjan i värmen: gul med blå krage och blå kant på ärmarna)
    if (stil === 'tshirt' && !kostym && R() < 0.12) { o.rock = '#f0c41c'; o.arm = o.rock; o.sverige = '#1d4a9a'; o.tryck = null; }
    // byxorna (eller kjolen, eller shorts)
    if (stil === 'trackdrakt' || stil === 'overall' || (barn && stil === 'regn')) o.byxa = o.rock;
    else if (W.varm && !aldre && !kostym && R() < 0.45) { o.ben = 'shorts'; o.byxa = pick(R, F90.shorts); o.strumpa = R() < 0.65 ? '#ece8e0' : null; }
    else if (kv && !ung && !barn && R() < 0.3) { o.ben = 'kjol'; o.kjol = pick(R, F90.kjol); o.kjolKort = R() < 0.4; o.strumpa = W.varm ? o.hud : pick(R, ['#1a1a1e', '#2a2a30', '#3a2a2a']); o.byxa = o.kjol; }
    else {
      o.byxa = kostym ? (stil === 'kavaj' ? o.rock : pick(R, F90.kavaj)) : pick(R, ung || barn ? F90.ljusjeans : F90.byxa);
      if (ung && R() < 0.7) o.vidd = 1.28;
    }
    if (sub) { o.ben = null; o.vidd = 1; o.byxa = sub === 'punk' ? pick(R, ['#1a1a1e', '#6a1a22', '#2a2a30']) : pick(R, ['#3b4a6a', '#1d1d20', '#4a6a90']); }
    // skorna
    if (barn) { o.skoStil = W.regn || W.snoMark ? 'stovel' : 'sneaker'; o.sko = pick(R, o.skoStil === 'stovel' ? F90.stovel : F90.sneaker); }
    else if (W.regn && R() < 0.25) { o.skoStil = 'stovel'; o.sko = pick(R, F90.stovel); }
    else if (W.kall || W.snoMark) { o.skoStil = 'kanga'; o.sko = pick(R, F90.kanga); o.dm = ung && R() < 0.5; }
    else if (ung) { const r = R(); o.skoStil = r < 0.5 ? 'sneaker' : r < 0.8 ? 'kanga' : 'sko'; o.dm = o.skoStil === 'kanga'; o.sko = o.skoStil === 'sneaker' ? pick(R, F90.sneaker) : '#141414'; }
    else if (kostym || aldre) { o.skoStil = 'sko'; o.sko = pick(R, ['#141414', '#3a2a1a']); }
    else { o.skoStil = W.varm && R() < 0.4 ? 'sneaker' : 'sko'; o.sko = o.skoStil === 'sneaker' ? pick(R, F90.sneaker) : pick(R, ['#141414', '#3a2a1a', '#2a1c14']); }
    // håret
    o.harStil = barn ? pick(R, kv ? ['svans', 'page', 'lang'] : ['kort', 'kort', 'page'])
      : aldre ? pick(R, kv ? ['lockar', 'page', 'kort'] : ['flint', 'kort', 'flint'])
        : kv ? pick(R, ['lang', 'svans', 'page', 'lockar', 'lang', 'knut', 'afro']) : pick(R, ung ? ['kort', 'gel', 'hockey', 'lang', 'hockey', 'afro'] : ['kort', 'kort', 'hockey', 'flint', 'lockar', 'afro']);
    if (sub === 'punk') { o.harStil = 'tupp'; o.har = pick(R, ['#d8407a', '#3ab04a', '#e83a2a', '#1a1a1a', '#e8d84a', '#2a6ad8']); }
    else if (sub) o.harStil = 'lang';
    if (sub) { o.skoStil = 'kanga'; o.sko = '#141414'; o.dm = true; o.nitar = sub === 'punk' || R() < 0.4; }
    if (o.harStil === 'svans') o.snodd = pick(R, ['#d8407a', '#1e8a8a', '#e8b923', '#1a1a1a', '#f3ead9', '#4a2a6a']);
    // huvudet
    o.hatt = null;
    const r = R();
    if (x.utanHatt) o.hatt = null;
    else if (stil === 'regn') o.hatt = r < (barn ? 0.45 : 0.3) ? 'sydvast' : 'luva';
    else if (W.kall || W.sno) o.hatt = aldre && r < 0.3 ? pick(R, kv ? ['sjal', 'basker', 'pals'] : ['hatt', 'kepa', 'pals']) : r < (W.sno ? 0.85 : 0.72) ? vinterHatt(R, vem, kv, v) : R() < 0.3 ? 'keps' : null;
    else if (W.regn) o.hatt = ['luv', 'vind', 'dun', 'falt'].includes(stil) && r < 0.45 ? 'luva' : r < 0.6 ? pick(R, aldre ? ['hatt', 'kepa', 'kepa'] : kostym ? ['hatt', 'hatt', 'keps'] : kv ? ['keps', 'mossa', 'basker'] : ['keps', 'mossa', 'keps']) : null;
    else if (W.varm) o.hatt = r < (ung || barn ? 0.4 : 0.18) ? (ung && R() < 0.5 ? 'bakkeps' : R() < 0.75 ? 'keps' : 'fiskar') : aldre && !kv && r < 0.4 ? pick(R, ['hatt', 'kepa']) : null;
    else o.hatt = r < (ung ? 0.4 : 0.15) ? (ung && R() < 0.55 ? 'bakkeps' : R() < 0.8 ? 'keps' : 'fiskar') : (aldre || kostym) && r < 0.4 ? (aldre && !kv ? pick(R, ['hatt', 'kepa', 'kepa']) : 'hatt') : W.sval && r < 0.3 ? (kv && R() < 0.4 ? 'basker' : 'mossa') : null;
    // (luvan under jackan i kylan är luvtröjans eller barnets rånarluva, i regnet jackans egen)
    const egenLuva = o.hatt === 'luva' && stil !== 'regn' && (W.kall || W.sno);
    o.mossa = o.hatt === 'luva' || o.hatt === 'sydvast' ? (egenLuva ? pick(R, barn ? F90.mossa : F90.luv) : o.rock)
      : o.hatt === 'hatt' ? pick(R, ['#1d1d20', '#3a3026', '#2a2e38', '#5a4a3a'])
        : o.hatt === 'kepa' ? pick(R, ['#5a4a3a', '#4a4a46', '#3a3226', '#6a5a44', '#2a2e38'])
          : o.hatt === 'basker' ? pick(R, ['#1a1a1e', '#8a1e1e', '#2a3a6a', '#5a2a4a', '#2a4a3a'])
            : o.hatt === 'sjal' ? pick(R, ['#8a1e1e', '#2a3a6a', '#d8cbb0', '#4a2a4a'])
              : o.hatt === 'pals' ? pick(R, F90.pals) : o.hatt === 'muffar' ? pick(R, F90.muffar) : pick(R, F90.mossa);
    if (sub === 'punk') o.hatt = null;
    // (stickat: en eller två ränder i en annan färg, tofsen i en egen färg och jokkmokksmössans snören)
    const stickad = ['mossa', 'oron', 'docker'].includes(o.hatt);
    o.tofs = (o.hatt === 'mossa' || o.hatt === 'oron') && R() < (barn ? 0.8 : 0.35);
    if (o.tofs && R() < 0.5) o.tofsF = annan(R, F90.mossa, o.mossa);
    if (stickad && o.hatt !== 'docker' && R() < 0.35) { o.mRand = annan(R, F90.mossa, o.mossa); o.mRand2 = R() < 0.4; }
    o.snoren = o.hatt === 'oron' && R() < 0.6;
    if (o.hatt === 'pannband' && (W.kall || W.sno)) o.stickat = true;
    o.halsduk = (W.kall && R() < 0.65) || (W.sval && R() < 0.15) || (W.sno && R() < 0.4) ? pick(R, F90.halsduk) : null;
    // Halsduken: knuten med en ände fram (fram), slängd bakåt över axeln (bak), med båda ändarna fram (tva) eller
    // lindad tjockt kring halsen utan ändar (tjock); randig eller rutig ibland, och ibland i samma färg och
    // ränder som mössan (ett set).
    if (o.halsduk) {
      o.hForm = pick(R, barn ? ['fram', 'tjock'] : ['fram', 'fram', 'bak', 'tva', 'tjock']);
      const m = R();
      if (m < 0.3) o.hRand = annan(R, F90.halsduk, o.halsduk);
      else if (m < 0.45) o.hRutor = annan(R, F90.halsduk, o.halsduk);
      if (stickad && R() < 0.3) { o.halsduk = o.mossa; o.hRand = o.mRand || null; o.hRutor = null; }
    }
    o.vante = W.kall && R() < 0.7 ? (R() < 0.25 ? '#ece6da' : stickad && R() < 0.3 ? o.mossa : pick(R, F90.vante)) : null;
    o.sno = W.sno && v.mangd > 0.2;
    // det man har med sig
    if (barn) o.ryggsack = R() < 0.7 ? pick(R, F90.ryggsack) : null;
    else {
      const oron = ['luva', 'sydvast', 'oron', 'sjal', 'muffar', 'pals'].includes(o.hatt);
      o.walkman = !oron && R() < (ung ? 0.32 : 0.05);
      o.cigg = R() < (aldre ? 0.07 : 0.11);
      o.glas = R() < (aldre ? 0.45 : 0.12);
      o.sol = W.sol && !o.glas && R() < 0.4;
      o.skagg = !kv && R() < (aldre ? 0.3 : 0.14);
      o.mobil = (kostym && R() < 0.35) || (!ung && !aldre && R() < 0.03);
      o.ryggsack = R() < (ung ? 0.35 : aldre ? 0 : 0.08) ? pick(R, F90.ryggsack) : null;
      o.vaska = !o.ryggsack && R() < (kv ? 0.32 : 0.08) ? pick(R, ['#3a2a1a', '#1a1a1a', '#8a6a3a', '#5a1e22']) : null;
      // (magväskan, julklapparna i december)
      o.mag = !kostym && !aldre && R() < (ung ? 0.09 : 0.05) ? pick(R, ['#1a1a1e', '#2a5ab0', '#c8322a', '#e0408a', '#1e8a8a', '#4a2a6a']) : null;
      if (v.manad === 12 && v.dag < 24 && R() < 0.22) o.hang = { typ: 'klapp', f: pick(R, ['#b8322a', '#c8a878', '#1e5a3a', '#ece6d6']), p1: pick(R, ['#c8322a', '#2a5ab0', '#e8b923']), p2: pick(R, ['#1e6a3a', '#d8407a', '#e8e4dc']) };
      else if (kostym && R() < 0.65) o.hang = { typ: 'portfolj', f: pick(R, ['#2a1c14', '#141414', '#4a3020']) };
      else if (!ung && R() < 0.2) o.hang = { typ: 'pase', f: '#ece8e0', f2: pick(R, ['#c8322a', '#2a5ab0', '#e8b923', '#2a8a4a']) };
      else if (ung && R() < 0.1) o.hang = { typ: 'sport', f: pick(R, ['#1a1a1e', '#1d2a4a', '#8a1e1e', '#2a5a3a']), f2: pick(R, ['#e8e4dc', '#e8b923', '#2a8ad0']) };
      // (gitarren på ryggen, pizzan hem på kvällen, blommorna till någon)
      o.gitarr = ung && !o.ryggsack && !o.hang && R() < 0.12 ? pick(R, ['#1a1a1a', '#22242a', '#3a2a1a']) : null;
      if (L.dag < 0.4 && !kostym && R() < 0.08) o.pizza = pick(R, ['#c8322a', '#2a6a3a', '#1d3a7a']);
      else if (!ung && R() < 0.06) {
        o.blommor = [...Array(3)].map(() => pick(R, ['#d8283a', '#e8b923', '#e870a0', '#f3ead9', '#c84a1a', '#8a3ab0']));
        o.blomPapper = pick(R, ['#e8e0cc', '#c8a878', '#d8e6f0']);
      }
      o.glass = W.hett && L.dag > 0.5 && R() < 0.25;
      if (o.glass) o.cigg = false;
      if (o.glass) o.glassF = pick(R, ['#e8a0b0', '#f3ead9', '#7a4a2a', '#c8e0a0']);
      o.skate = ung && !W.regn && !W.sno && !W.snoMark && v.kanns > 4 && R() < 0.14;
      if (o.skate) { o.skate = pick(R, ['#c8322a', '#2a2a30', '#1e8a8a', '#e8b923', '#4a2a6a']); o.skate2 = pick(R, ['#e8e4dc', '#e0408a', '#2a5ab0']); }
    }
    o.paraply = null;
    if (!x.utanParaply && !barn && stil !== 'regn' && o.hatt !== 'luva') {
      if (W.regn && R() < 0.72) { o.paraply = pick(R, F90.paraply); o.vand = v.vind > 9 && R() < 0.3; }
      else if (W.sno && R() < 0.08) o.paraply = pick(R, F90.paraply);
      // (vanligt, golfparaply i två färger, litet hopfällbart eller en genomskinlig bubbla; i blåsten vänds
      // bara det vanliga ut och in)
      if (o.paraply && !o.vand) {
        o.parTyp = pick(R, kostym ? ['vanlig', 'golf', 'golf'] : kv ? ['vanlig', 'liten', 'liten', 'bubbla', 'golf'] : ['vanlig', 'vanlig', 'liten', 'golf', 'liten']);
        if (o.parTyp === 'golf') [o.paraply, o.paraply2] = pick(R, F90.golf);
        if (o.parTyp === 'bubbla') o.paraply = pick(R, ['#c8322a', '#2a5ab0', '#1a1a1e', '#e8b923', '#e0408a']);
      }
    }
    o.droppar = W.regn;
    if (!x.utanNytt) nittiotal(R, o, v, L, W);
    return o;
  }
  // Vad händerna gör: först det som sällskapet kräver (gF, gB: kopplet, barnets hand, barnvagnen …), sedan
  // paraplyet, mobilen, glassen och brädan; påsen och portföljen hänger i en hand som är ledig.
  function hander(o) {
    const fri = (s) => !(s === 'F' ? o.gF || o.kapp : o.gB) && o.parHand !== s;
    if (o.paraply) {
      o.parHand = fri('F') ? 'F' : fri('B') ? 'B' : null;
      if (!o.parHand) o.paraply = null;
    }
    for (const [k, g] of [['mobil', 'mobil'], ['glass', 'glass'], ['skate', 'under'], ['pizza', 'pizza'], ['blommor', 'blommor']]) {
      if (!o[k]) continue;
      if (fri('F')) o.gF = g;
      else o[k] = null;
    }
    if (o.hang) {
      o.hang.sida = fri('B') ? 'B' : fri('F') ? 'F' : null;
      if (!o.hang.sida) o.hang = null;
    }
    return o;
  }
  // Hundarna: rasen, färgen och halsbandet, och hur den går (HGANG): de små trippar, mopsen vaggar, sankt
  // bernhardshunden och de gamla skrittar, valpen studsar, och en del drar i kopplet eller nosar sig fram. Humöret syns
  // i svansen och huvudet (den glada viftar fort med svansen högt, den gamla låter den hänga), tungan hänger ute i
  // värmen, och de små och whippeten har täcke i regn och kyla. x: { typ, gang, inteDra: inte en som drar, inteValp }.
  const HFARG = {
    lab: ['#d8b47a', '#1a1a1a', '#5a3a22', '#e0c8a0', '#c8903a', '#d8a860'], schafer: ['#a8743a'], tax: ['#7a3e1e', '#3a2416', '#8a5a2a'],
    terrier: ['#ece6da', '#e8e0d0'], pudel: ['#1a1a1a', '#ece6da', '#8a6a4a', '#c8c4bc'], dalm: ['#ece8e0'], cocker: ['#8a4a1e', '#c8843a', '#1a1a1a', '#d8b47a'],
    collie: ['#b07028', '#a86a2a', '#1e1a18', '#8a8c94'], boxer: ['#c07a38', '#b8702e', '#6a3e1e'], mops: ['#d8b884', '#d0ac78', '#1a1a1a'],
    yorkie: ['#4a5262', '#565c68'], spets: ['#8a8478', '#7a766c', '#9a8a6a'], vinthund: ['#c8a882', '#7a7a80', '#ece6da', '#5a4030'],
    corgi: ['#c8743a', '#b86a32'], bernhard: ['#ece6da'],
  };
  const LITEN = new Set(['tax', 'terrier', 'pudel', 'cocker', 'mops', 'yorkie', 'corgi']);
  function hundVal(R, W, x = {}) {
    const typ = x.typ || pick(R, ['lab', 'lab', 'tax', 'schafer', 'terrier', 'pudel', 'tax', 'dalm', 'cocker', 'cocker', 'collie', 'boxer', 'mops', 'yorkie', 'spets', 'spets', 'vinthund', 'corgi', 'bernhard', 'lab', 'schafer']);
    const h = { typ, f: pick(R, HFARG[typ]), halsband: pick(R, ['#b8322a', '#2a5ab0', '#1a1a1a', '#e8b923', '#2a8a4a']), ph: R() * 6.28 };
    if (typ === 'schafer') h.sadel = '#1e1812';
    if (typ === 'dalm') h.prickar = '#141414';
    if (typ === 'collie') h.krage = '#ece6da';
    if (typ === 'boxer') { h.mask = '#1a1410'; if (R() < 0.6) h.bringa = '#ece6da'; }
    if (typ === 'mops') { h.mask = h.f === '#1a1a1a' ? null : '#2a2420'; h.oraF = '#2a2420'; }
    if (typ === 'yorkie') { h.fhuvud = '#c8964a'; h.fben = '#c8964a'; h.pals = true; h.rosett = pick(R, ['#e0408a', '#c8322a', '#2a5ab0', '#e8b923']); }
    if (typ === 'spets') h.buk = '#d8d0c0';
    if (typ === 'corgi') { h.bringa = '#ece6da'; h.buk = '#ece6da'; h.fben = '#e8dcc8'; }
    if (typ === 'bernhard') { h.flack = '#9a4a1e'; h.mask = '#ece6da'; }
    const liten = LITEN.has(typ);
    // (hur den går)
    const r = R();
    let gang = x.gang;
    if (!gang) {
      if (typ === 'bernhard') gang = 'skritt';
      else if (typ === 'mops') gang = 'vagg';
      else if (r < 0.12 && !x.inteValp && !['tax', 'yorkie', 'mops'].includes(typ)) gang = 'valp';
      else if (r < 0.27 && !x.inteDra) gang = 'drar';
      else if (r < 0.44) gang = 'nosar';
      else if (r < 0.54 && !liten) gang = 'skritt';
      else gang = liten ? (typ === 'corgi' && R() < 0.5 ? 'vagg' : 'tripp') : 'trav';
    }
    h.gang = gang;
    // (storleken: valpen två tredjedelar, och var och en lite olika)
    h.s = (gang === 'valp' ? 0.6 + R() * 0.12 : 1) * (0.94 + R() * 0.12);
    // (humöret i svansen och huvudet: glad, lugn eller gammal och trött)
    const gammal = gang === 'skritt' && typ !== 'bernhard';
    const glad = gang === 'valp' || (!gammal && R() < 0.45);
    h.vf = glad ? 1.3 + R() * 0.6 : gammal ? 0.6 : 0.8 + R() * 0.4;
    h.va = glad ? 1.3 : gammal ? 0.6 : 1;
    h.vs = glad ? 7 : gammal ? -8 : 0;
    h.hv = gammal ? 5 : glad ? -2 : 0;
    h.tunga = W.varm || gang === 'valp' || gang === 'galopp' || typ === 'mops' || typ === 'bernhard' ? R() < 0.75 : R() < 0.12;
    if ((liten || typ === 'vinthund') && ((W.regn && R() < 0.65) || (W.kall && R() < 0.5))) h.tacke = pick(R, ['#c8322a', '#2a3a6a', '#e8b923', '#2a5a3a', '#4a2a4a']);
    return h;
  }
  // Hunden i kopplet (o.hund) och vilken hand som håller det: den som drar sträcker armen framåt (dras)
  function medHund(R, W, o, x) {
    o.hund = hundVal(R, W, x);
    o.gF = o.hund.gang === 'drar' ? 'dras' : 'koppel';
    o.mobil = null;
    return o;
  }
  // (hur långt fram sällskapet når med hundarna, cm)
  const hundUt = (o) => Math.max(110, ...(o.hundar || [o.hund]).map((h) => { const S = HUNDAR[h.typ]; return (S.x0 + (HGANG[h.gang] || HGANG.trav).fram + (h.dx || 0) + S.hu[0] + S.hu[2] + 16) * (h.s || 1); }));
  // Vem som kommer gående: en ensam, någon med hund, ett par, ett gäng, en förälder med ett barn i handen, en
  // familj, skolbarn i sällskap, med barnvagn, med pulka i snön, en äldre med dragkärra, någon som leder cykeln, någon som skyddar sig
  // med tidningen i regnet, någon som joggar morgon och kväll; efter klockan och vädret.
  function vemGar(R, T, W, v) {
    const h = T.h;
    const dag = h > 8 && h < 19.5;
    // (barnen är ute på dagen och till halv nio, flest på lediga dagar; kvällspromenaden med hunden)
    const barnTid = h > 8 && h < 20.5 ? (h < 19.5 ? 1 : 0.4) * (T.helg ? 1.4 : 1) : 0;
    const kv = [
      ['en', 1.3],
      ['hund', h > 6 && h < 23.5 ? (W.regn ? 0.18 : 0.3) + (h > 19 && h < 22.5 ? 0.14 : 0) : 0.06],
      ['par', 0.16 + (h > 17 ? 0.1 : 0)],
      ['gang', h > 13 && h < 23.5 ? 0.06 : T.natt && T.helg ? 0.14 : 0.02],
      ['barn', 0.2 * barnTid],
      ['familj', 0.14 * barnTid],
      ['skolbarn', !T.helg && ((h > 7.4 && h < 8.4) || (h > 12 && h < 16.5)) ? 0.16 : T.helg && h > 10 && h < 18 ? 0.06 : 0],
      ['vagn', dag && !(W.sno && v.mangd > 0.5) ? 0.09 : 0],
      ['karra', h > 9 && h < 17 && !W.snoMark ? 0.06 : 0],
      ['cykel', !v.snotackt && !(W.regn && v.mangd > 0.6) && h > 6 && h < 23 ? 0.07 : 0],
      ['pulka', v.snotackt && h > 9 && h < 16.5 ? 0.16 : 0],
      ['tidning', W.regn && v.mangd < 0.85 ? 0.07 : 0],
      ['jogg', !v.snotackt && !W.halt && !(W.regn && v.mangd > 0.5) && v.kanns > -6 && ((h > 6 && h < 9.5) || (h > 16.5 && h < 21.5)) ? (W.varm ? 0.05 : 0.03) : 0],
      // (inlines när det är torrt och milt, rullatorn på dagen, supportrarna på väg till eller från matchen,
      // bergsprängaren, julgranen i december, tidningsbudet i gryningen, turisterna på sommaren och skidorna
      // när det har snöat en ledig dag)
      ['inlines', !W.regn && !W.sno && !v.snotackt && v.kanns >= 7 && h > 9 && h < 21 ? (v.arstid === 'sommar' ? 0.07 : 0.035) : 0],
      ['rullator', h > 9 && h < 17 && !(v.snotackt && v.mangd > 0.3) ? 0.07 : 0],
      ['supporter', T.helg ? (h > 11 && h < 19.5 ? 0.16 : 0) : h > 17 && h < 21.5 ? 0.06 : 0],
      ['bergs', !W.regn && !W.sno && v.kanns >= 5 && h > 11 && h < 22 ? 0.05 : 0],
      ['gran', v.manad === 12 && v.dag >= 7 && v.dag <= 23 && h > 10 && h < 20 ? 0.16 : 0],
      ['bud', h >= 4.5 && h < 7 ? 1.4 : 0],
      ['turist', v.manad >= 6 && v.manad <= 8 && h > 10 && h < 19 && !W.regn ? 0.12 : 0],
      ['skidor', v.snotackt && T.helg && h > 8.5 && h < 16.5 ? 0.12 : 0],
      // (powerwalk morgon och kväll, och på helgen på förmiddagen; på väg hem från krogen sent fredag och lördag)
      ['power', !v.snotackt && !W.halt && !(W.regn && v.mangd > 0.4) && v.kanns > -4 && ((h > 6.5 && h < 9.5) || (h > 17 && h < 21) || (T.helg && h > 9 && h < 12)) ? 0.03 : 0],
      ['hemvag', ((v.veckodag === 'fre' || v.veckodag === 'lör') && h >= 22.5) || ((v.veckodag === 'lör' || v.veckodag === 'sön') && h < 3) ? 0.3 : h >= 23 || h < 2 ? 0.05 : 0],
      // (2026-11-19: hundrastaren på dagen, den som joggar med hunden, de förälskade (mest på kvällen), ett par som
      // grälar, barnet som inte vill, någon arg och någon ledsen, och cyklisterna när det inte är snö eller ösregn)
      ['rastare', h > 8 && h < 18 && !(W.regn && v.mangd > 0.6) ? 0.05 : 0],
      ['jogghund', !v.snotackt && !W.halt && !(W.regn && v.mangd > 0.4) && v.kanns > -4 && ((h > 6.5 && h < 9.5) || (h > 16.5 && h < 21)) ? 0.03 : 0],
      ['kar', h > 10 && h < 23.5 ? 0.06 + (h > 17 ? 0.05 : 0) + (W.sol || W.varm ? 0.03 : 0) : 0],
      ['gral', h > 9 && h < 23.5 ? 0.035 : 0],
      ['tjurbarn', 0.08 * barnTid],
      ['arg', 0.04],
      ['ledsen', h > 8 ? 0.035 + (W.regn ? 0.02 : 0) : 0.01],
      ['cyklist', !v.snotackt && !W.halt && !(W.regn && v.mangd > 0.5) && h > 6.5 && h < 22.5 ? (W.varm ? 0.17 : W.kall ? 0.06 : 0.11) : 0],
      // (2026-11-28: brattarna på eftermiddagen och kvällen, mest fredag och lördag, hantverkarna och brevbäraren på
      // vardagarna, lumparna på väg hem på permis på fredagen och tillbaka på söndagen, poliserna, bärselen på dagen,
      // sparken i snön, tomten på julafton och studenterna i juni)
      ['brats', h > 11 && h < 24 ? 0.04 + (v.veckodag === 'fre' || v.veckodag === 'lör' ? 0.04 : 0) : 0],
      ['hantverkare', !T.helg && h > 6.5 && h < 16.5 ? 0.09 : 0],
      ['post', !T.helg && h > 8.5 && h < 14 ? 0.06 : 0],
      ['lumpare', (v.veckodag === 'fre' && h > 12.5 && h < 21) || (v.veckodag === 'sön' && h > 14 && h < 22) ? 0.12 : 0],
      ['polis', h > 8 && h < 24 ? 0.025 : 0],
      ['barsele', dag && !(W.regn && v.mangd > 0.5) ? 0.07 : 0],
      ['spark', v.snotackt && h > 8.5 && h < 17 ? 0.1 : 0],
      ['tomte', v.manad === 12 && v.dag === 24 && h > 11 && h < 18 ? 0.35 : 0],
      ['student', v.manad === 6 && v.dag <= 16 && h > 10 && h < 21 ? 0.3 : 0],
    ];
    let s = kv.reduce((a, [, w]) => a + w, 0) * R();
    for (const [k, w] of kv) { s -= w; if (s <= 0) return k; }
    return 'en';
  }
  // Sättet att gå (STILAR) efter vem det är, eller det sällskapet kräver (namn). På halkan (W.halkar) går de flesta
  // försiktigt, utom barnen och den som springer, och med kjol trippar en del. Den som är rund om magen vaggar ibland,
  // den långa kliver ibland, i kylan fryser en del (axlarna upp och huvudet ner), och en och annan haltar. En del äldre
  // går framåtböjda, de flesta med huvudet lite framskjutet, och den som strosar har ibland händerna på ryggen. En hand
  // i fickan bara när den är ledig: med påsen i den ena handen eller paraplyet kan den andra vara i fickan. Lugnt
  // framför affären (2026-11-17): färre raska och studsande, fler som går vanligt eller strosar. 2026-11-28 ("fler
  // naturliga gångstilar"): den som har bråttom, den som grubblar, den som är trött efter jobbet, äldre med stela knän
  // och barn som skuttar; i regnet utan paraply skyndar en del med axlarna uppe, någon enstaka småjoggar en bit, och
  // den unga med walkman går ibland i takt till musiken.
  const GSTIL = {
    ung: ['vanlig', 'vanlig', 'strosar', 'flanerar', 'studsar', 'lunkar', 'slantrar', 'slantrar', 'hasar', 'hasar', 'kliver', 'trippar', 'stram', 'skyndar', 'grubblar'],
    vuxen: ['vanlig', 'vanlig', 'flanerar', 'flanerar', 'strosar', 'strosar', 'rak', 'rask', 'trippar', 'kliver', 'stram', 'hasar', 'skyndar', 'grubblar', 'trott'],
    aldre: ['strosar', 'strosar', 'flanerar', 'flanerar', 'strosar', 'rak', 'lunkar', 'trippar', 'hasar', 'stram', 'vanlig', 'stel', 'stel', 'stel', 'grubblar'],
    kostym: ['vanlig', 'vanlig', 'rask', 'rak', 'stram', 'stram', 'kliver', 'skyndar', 'skyndar', 'trott'],
    barn: ['studsar', 'studsar', 'vanlig', 'trippar', 'skuttar', 'skuttar'],
  };
  // (?rum-fasad-gang=namn: alla som kan går så, för att prova ett sätt att gå)
  const GANGV = (() => { try { return new URLSearchParams(location.search).get('rum-fasad-gang'); } catch (e) { return null; } })();
  function gangFor(R, o, W, namn) {
    if (W.halkar && o.vem !== 'barn' && !['springer', 'kapp', 'skrinna', 'cyklar'].includes(namn)) namn = 'halkar';
    const vuxen = o.vem !== 'barn';
    // (barnet som håller någon i handen skuttar inte, och den som har händerna fulla grubblar inte med dem på ryggen)
    const ledig = (s) => !(s === 'F' ? o.gF || o.kapp : o.gB) && o.parHand !== s && !(o.hang && o.hang.sida === s);
    const fria = ledig('F') && ledig('B') && !o.paraply && !o.hund && !o.vagn && !o.tidning;
    const blot = W.regn && !o.paraply && o.stil !== 'regn';
    if (!namn && GANGV && STILAR[GANGV] && vuxen) namn = GANGV;
    // (ett barn som går själv och studsar skuttar ibland i stället)
    if (!vuxen && !o.gF && !o.gB && (namn === 'studsar' || (GANGV === 'skuttar' && namn !== 'cyklar')) && (GANGV === 'skuttar' || R() < 0.4)) namn = 'skuttar';
    if (!namn && o.ben === 'kjol' && R() < 0.4) namn = 'trippar';
    else if (!namn && o.mage && R() < 0.2) namn = 'vaggar';
    else if (!namn && vuxen && W.kall && !o.paraply && R() < 0.3) namn = 'frusen';
    else if (!namn && vuxen && blot && R() < 0.4) namn = 'skyndar';
    else if (!namn && vuxen && o.vem !== 'aldre' && fria && R() < (blot ? 0.06 : 0.02)) namn = 'smajogg';
    else if (!namn && o.vem === 'ung' && o.walkman && R() < 0.45) namn = 'takten';
    else if (!namn && vuxen && o.h > 1.04 && R() < 0.3) namn = 'kliver';
    else if (!namn && vuxen && R() < 0.05) namn = 'haltar';
    if (!namn && GSTIL[o.vem]) namn = pick(R, GSTIL[o.vem]);
    if ((namn === 'skuttar' && (o.gF || o.gB)) || (namn === 'grubblar' && !fria)) namn = pick(R, ['vanlig', 'strosar']);
    const st = gangStil(R, { stil: namn, kalla: W.kall });
    if (st.namn === 'skyndar' && blot) {
      st.huvud += 5;
      st.axlar = -1.6;
      st.hned = 1.2;
    }
    st.ficka = o.hund || o.vagn || o.tidning ? '' : [...st.ficka].filter(ledig).join('');
    if (o.vem === 'aldre' && !['kapp', 'springer', 'halkar', 'cyklar'].includes(st.namn)) {
      if (R() < 0.4) st.lut += 4 + R() * 3;
      st.hfram += 0.8 + R() * 1.6;
      if (['strosar', 'flanerar', 'rak', 'stram', 'lunkar'].includes(st.namn) && ledig('F') && ledig('B') && !o.paraply && R() < 0.4) {
        st.armar = 'rygg';
        st.ficka = '';
      }
    }
    o.ficka = st.ficka;
    st.hang = o.hang ? o.hang.sida : '';
    st.hangTyp = o.hang ? o.hang.typ : '';
    return st;
  }
  // Den som joggar: myskläder (vindtyg i färgblock) eller shorts och t-shirt när det är varmt, gympadojor,
  // pannband eller mössa och ibland en gul sportfreestyle; inget i händerna.
  function joggare(R, o, W) {
    const b = pick(R, F90.vind);
    Object.assign(o, { stil: 'trackdrakt', rock: b[0], blk: [b[1], b[2]], arm: R() < 0.5 ? b[1] : b[0], lang: false, ben: null, strumpa: null, vidd: 1 });
    o.byxa = o.rock;
    if (W.varm) {
      Object.assign(o, { stil: 'tshirt', rock: pick(R, F90.tshirt), tryck: R() < 0.4 ? pick(R, ['#c8322a', '#e8b923', '#2a5ab0', '#1a1a1a']) : null, ben: 'shorts', byxa: pick(R, F90.shorts), strumpa: '#ece8e0' });
      o.arm = o.rock;
    }
    Object.assign(o, { skoStil: 'sneaker', sko: pick(R, F90.sneaker), dm: false, bred: Math.min(o.bred, 1.08), mage: false, halsduk: null, sverige: null, nitar: false });
    o.hatt = W.kall || W.sno ? 'mossa' : R() < 0.45 ? 'pannband' : null;
    if (o.hatt) o.mossa = pick(R, F90.mossa);
    Object.assign(o, { tofs: false, mRand: null, snoren: false, stickat: false, duo: null, pals: null, flanell: null, axel: null, sula: null });
    for (const k of ['hang', 'vaska', 'ryggsack', 'gitarr', 'pizza', 'blommor', 'mobil', 'cigg', 'skate', 'glass', 'paraply']) o[k] = null;
    o.walkman = R() < 0.5;
    o.walkmanF = R() < 0.6 ? '#e8b923' : null;
    return o;
  }
  // Var handen som håller något (GREPP) är när överkroppen lutar lut grader: axeln vrids med överkroppen kring
  // höften, och armen hänger i samma vinkel (fast i ritaDelar).
  function handMed(gr, lut = 0) {
    const [x, y] = handVid(gr);
    const a = lut * DEG;
    return [Math.cos(a) + 52 * Math.sin(a) + (x - 1), -90 + Math.sin(a) - 52 * Math.cos(a) + (y + 142)];
  }
  // Cyklarna: var händerna är på styret (cm, fötterna i 0), hur framåtböjd man sitter (grader), hur långt cykeln
  // rullar på ett varv med pedalerna (S, cm), hur många varv i sekunden och ramens färger.
  const CYKLAR = {
    dam: { styre: [44, -106], lut: 7, S: 380, takt: 0.58, f: ['#1d3a2a', '#e8e4dc', '#8a1e22', '#1d2a4a', '#a8c8d8', '#2a2a30'] },
    herr: { styre: [48, -104], lut: 11, S: 400, takt: 0.62, f: ['#1a1a1a', '#1d2a4a', '#5a1e22', '#3a4430', '#6a6a70'] },
    mtb: { styre: [57, -99], lut: 21, S: 400, takt: 0.7, f: ['#e0408a', '#1e8a8a', '#e8d84a', '#4a2a6a', '#2a5ab0', '#1a1a1a'] },
    racer: { styre: [66, -93], lut: 31, S: 520, takt: 0.86, f: ['#c8322a', '#e8e4dc', '#1d3a8a', '#e8d84a', '#1a1a1a'] },
    barn: { styre: [44, -106], lut: 8, S: 200, takt: 1, f: ['#c8322a'] },
  };
  function cykelStil(R, o, slag) {
    const C = CYKLAR[slag];
    const st = gangStil(R, { stil: 'cyklar' });
    Object.assign(st, { S: C.S, takt: C.takt * (0.9 + R() * 0.2), lut: C.lut + (R() * 2 - 1) * 1.5, lutGung: 0.3 + R() * 0.4, styre: C.styre, ficka: '', hang: '', tab: null, nick: R() * 0.2 });
    o.ficka = '';
    return st;
  }
  // Ett sällskap: vem (o, st: sättet att gå, dx: cm före den första, ddm: m närmare en, k: barnets storlek)
  // och hur långt det når fram och bak (ut, cm). Alla går i den förstas fart.
  // Supporterhalsdukarna: lagets två färger (Stockholmslagen och de engelska lag som många höll på)
  const LAGEN = [['#1a1a1a', '#e8c020'], ['#1d4a9a', '#c8322a'], ['#1e7a3a', '#f3ead9'], ['#b8202a', '#f3ead9'], ['#c8202a', '#1a1a1a'], ['#f3ead9', '#1d3a8a'], ['#1d3a8a', '#f3ead9'], ['#1a1a1a', '#f3ead9'], ['#6a1e3a', '#7ab0e0']];

  // ---------- fler sorters stockholmare på nittiotalet (2026-11-28) ----------
  //
  // Användarens önskemål: "ännu fler varianter av människor som går runt utanför butiken … Tänk på att det är stockholm
  // på 90-talet!" och "De ska röra sig naturligt". Bland de unga (nittiotal): grungen med flanellskjortan knuten om
  // midjan och kängorna, synthare i svart, hiphoparen i vida byxor och bakvänd keps och platåskorna mot slutet av
  // decenniet; en papperspåse från Systemet på fredagseftermiddagen. Och nya sällskap (vemGar, sallskap): brattarna från
  // Stureplan i vaxjacka och med tröjan över axlarna, hantverkaren i snickarbyxor med verktygslådan och målaren i vitt,
  // brevbäraren med Postens väska, lumparen på permis med säcken på axeln (fredag och söndag), två poliser till fots,
  // pappan (eller mamman) med bebisen i bärselen, sparken när det är snö, tomten på julafton och studenterna i juni.
  // Alla går med samma gång som de andra (gangFor), det de bär sitter fast i händerna och på kroppen och rör sig med den,
  // och sparken glider medan den närmre foten sparkar ifrån och står still mot stenen (sparkTab).
  const F90N = {
    olje: ['#3a4430', '#2e3a2a', '#4a3a24', '#26302a', '#3e3a2a'],
    manchester: ['#6a4a2a', '#5a3a22', '#7a5a34', '#4a3a22'],
    chinos: ['#c8b48a', '#b8a47a', '#d8c8a0', '#8a7a5a', '#1d2a4a'],
    axel: ['#e8e0c8', '#c8322a', '#1d2a4a', '#e8c84a', '#2a5a3a', '#a8c8e0', '#f3ead9', '#d8407a'],
    flanell: [['#8a1e1e', '#1a1a1a'], ['#1d3a6a', '#1a1a1a'], ['#2a5a3a', '#1a1a1a'], ['#6a4a2a', '#d8c8a0'], ['#4a2a4a', '#1a1a1a'], ['#8a6a2a', '#2a2a2a'], ['#5a6a7a', '#1d2a4a']],
    snickar: ['#1d2a4a', '#1a1a1e', '#2a3a5a', '#3a3a40'],
    arbete: ['#1d2a4a', '#1a1a1e', '#2a3a5a', '#3a4430', '#8a1e1e', '#5a5a60'],
    lada: ['#c8322a', '#2a5ab0', '#e86a1a', '#1a1a1a', '#2a6a3a'],
    uniform: ['#4a5236', '#465034', '#525a3c'],
    basker: ['#1a1a1e', '#2f3a24', '#1a1a1e', '#2a3a24'],
    barsele: ['#1d2a4a', '#8a1e1e', '#1a1a1e', '#2a5ab0', '#3a4a3a', '#d8407a'],
    spark: ['#8a1e1e', '#1d3a2a', '#2a3a6a', '#a8743a', '#1a1a1a', '#b8863a'],
    sula: ['#f0ece4', '#f0ece4', '#1a1a1a', '#e8e0d0'],
  };
  // Nittiotalet bland dem som går för sig själva (klad, sist, med egna lottningar så att resten är som förut).
  function nittiotal(R, o, v, L, W) {
    const r = R();
    if (o.vem === 'ung' && !o.nitar && o.harStil !== 'tupp') {
      if (r < 0.07 && !W.kall) {
        // grunge: flanellskjortan om midjan, långt hår, kängor, slitna jeans och t-shirt eller luvtröja
        o.flanell = pick(R, F90N.flanell);
        if (o.ben === 'kjol' || o.ben === 'shorts') o.ben = null;
        o.byxa = pick(R, F90.ljusjeans);
        o.vidd = 1.12;
        if (!o.kv) o.harStil = 'lang';
        o.skoStil = 'kanga'; o.sko = '#141414'; o.dm = true;
        if (!['tshirt', 'luv', 'skjorta', 'jeans'].includes(o.stil)) { o.stil = W.varm ? 'tshirt' : 'luv'; o.rock = pick(R, F90[o.stil]); o.arm = o.rock; o.lang = false; o.blk = null; o.tryck = null; o.sverige = null; }
      } else if (r < 0.11 && !W.varm) {
        // synthare: allt svart, lång svart rock, svart hår och blek
        Object.assign(o, { stil: R() < 0.6 ? 'kappa' : 'skinn', rock: '#121214', arm: '#121214', byxa: '#141416', ben: null, vidd: 1, skoStil: 'kanga', sko: '#0e0e10', dm: true, har: '#0e0e10', hud: '#f0d8c4', halsduk: null, duo: null, pals: null });
        o.lang = HEM[o.stil] > -70;
        if (o.hatt && o.hatt !== 'luva') o.hatt = null;
        o.harStil = pick(R, o.kv ? ['lang', 'page', 'lang'] : ['lang', 'tupp', 'kort']);
      } else if (r < 0.17) {
        // hiphop: vida byxor, stor jacka eller luvtröja, bakvänd keps och gympaskor
        o.vidd = 1.42;
        if (o.ben === 'kjol' || o.ben === 'shorts') { o.ben = null; o.byxa = pick(R, F90.ljusjeans); }
        o.skoStil = 'sneaker'; o.sko = pick(R, F90.sneaker); o.dm = false;
        if (!W.kall && !W.sno) { o.hatt = 'bakkeps'; o.mossa = pick(R, F90.mossa); }
        if (!['bomber', 'luv', 'dun', 'tshirt'].includes(o.stil)) { o.stil = W.varm ? 'tshirt' : W.kall ? 'dun' : pick(R, ['bomber', 'luv']); o.rock = pick(R, F90[o.stil]); o.arm = o.rock; o.lang = false; o.blk = null; }
      } else if (r < 0.27 && o.kv && v.ar >= 1996 && !W.snoMark && !W.regn) {
        // platåskorna
        o.skoStil = 'plata'; o.sko = pick(R, ['#e8e4dc', '#1a1a1a', '#e0408a', '#a8c8e0', '#e8e4dc']); o.sula = pick(R, F90N.sula); o.dm = false;
      }
    }
    // (en papperspåse från Systemet på fredagseftermiddagen och lördagsförmiddagen)
    const h = v.timme + (v.minut || 0) / 60;
    const system = (v.veckodag === 'fre' && h > 14.5 && h < 19.5) || (v.veckodag === 'lör' && h > 10 && h < 14.5);
    if (system && !o.barn && o.vem !== 'ung' && !o.hang && R() < 0.3) o.hang = { typ: 'system', f: '#b08a58', f2: pick(R, ['#2a4a2a', '#1a2a1a', '#4a1e1a']) };
    return o;
  }
  // Brattarna från Stureplan: vaxjacka med manchesterkrage (eller skjorta och kavaj), tröjan över axlarna, chinos,
  // seglarskor eller loafers, bakåtkammat (hon långt och blont) och solglasögon.
  function bratt(R, o, W, L) {
    o.stil = W.varm ? pick(R, ['skjorta', 'tshirt']) : W.kall ? pick(R, ['olje', 'kappa']) : pick(R, ['olje', 'olje', 'kavaj', 'skjorta']);
    o.rock = o.stil === 'olje' ? pick(R, F90N.olje) : o.stil === 'kavaj' ? pick(R, ['#1c2030', '#2a2e38', '#3a2a22']) : o.stil === 'kappa' ? pick(R, ['#1c1f26', '#3a3226', '#b8a07a']) : pick(R, ['#e8e4dc', '#a8c8e0', '#f3ead9', '#c8322a', '#1d2a4a']);
    o.arm = o.rock;
    o.lang = HEM[o.stil] > -70;
    Object.assign(o, { krage: pick(R, F90N.manchester), skjorta: '#e8e4dc', slips: null, tryck: null, sverige: null, blk: null, duo: null, pals: null, nitar: false });
    if (o.ben !== 'kjol') { o.ben = null; o.byxa = pick(R, F90N.chinos); o.vidd = 1; }
    o.skoStil = 'sko'; o.sko = pick(R, ['#5a3a22', '#3a2416', '#2a1c14']); o.dm = false;
    o.axel = o.stil !== 'olje' && o.stil !== 'kappa' && R() < 0.75 ? pick(R, F90N.axel) : null;
    o.har = pick(R, ['#c9a46a', '#d8c08a', '#c9a46a', '#6a4a2a', '#2a1c12']);
    o.harStil = o.kv ? pick(R, ['lang', 'lang', 'svans', 'page']) : 'bakat';
    if (o.harStil === 'svans') o.snodd = pick(R, ['#1a1a1a', '#1d2a4a', '#8a1e1e']);
    if (!W.kall && !W.sno) o.hatt = null;
    o.sol = L.dag > 0.5 && R() < 0.45;
    if (o.sol) o.glas = false;
    Object.assign(o, { walkman: false, ryggsack: null, gitarr: null, mag: null, skate: null, flanell: null, bergs: null });
    if (!o.kv && R() < 0.2) o.mobil = true;
    return o;
  }
  // Hantverkaren: snickarbyxor med hängfickor, knäskydd och tumstock, arbetsjacka (t-shirt i värmen), keps, kängor
  // och verktygslådan; ibland målaren i vitt med färgstänk och hinken.
  function hantverkare(R, o, W) {
    const malare = R() < 0.25;
    o.stil = W.varm ? 'tshirt' : 'arbete';
    o.rock = malare ? '#ece8e0' : o.stil === 'tshirt' ? pick(R, ['#1a1a1a', '#e8e4dc', '#1d2a4a', '#8a1e1e', '#7a7a7a']) : pick(R, F90N.arbete);
    o.arm = o.rock;
    o.ok = malare ? '#d8d4ca' : null;
    Object.assign(o, { lang: false, ben: null, snickar: !malare, vidd: 1.1, byxa: malare ? '#ece8e0' : pick(R, F90N.snickar), skoStil: 'kanga', sko: pick(R, ['#2a1c14', '#141414', '#3a2a1a']), dm: false, tryck: null, sverige: null, blk: null, duo: null, nitar: false, krage: null, skjorta: null, slips: null });
    if (malare) o.flackar = pick(R, ['#7ab0d8', '#e8c84a', '#c8a0a0', '#8ab08a']);
    if (!o.hatt || o.hatt === 'luva' || o.hatt === 'sjal') { o.hatt = W.kall || W.sno ? 'mossa' : R() < 0.6 ? 'keps' : null; o.mossa = malare ? '#ece8e0' : pick(R, F90.mossa); }
    Object.assign(o, { walkman: false, ryggsack: null, gitarr: null, mag: null, skate: null, vaska: null, mobil: null, axel: null, flanell: null });
    o.hang = malare ? { typ: 'hink', f: '#ece8e0', f2: o.flackar } : R() < 0.75 ? { typ: 'lada', f: pick(R, F90N.lada) } : null;
    o.cigg = R() < 0.25;
    return o;
  }
  // Brevbäraren: Postens blå med det gula posthornet, väskan på höften och en bunt brev i handen.
  function brevbarare(R, o, W) {
    Object.assign(o, { stil: 'arbete', rock: '#1f3a7a', arm: '#1f3a7a', ok: '#18285a', post: true, lang: false, byxa: '#1d2a4a', ben: o.ben === 'kjol' && !W.kall ? 'kjol' : null, kjol: '#1d2a4a', vidd: 1, skoStil: 'kanga', sko: '#141414', dm: false, tryck: null, sverige: null, blk: null, duo: null, pals: null, nitar: false });
    if (o.hatt && !['mossa', 'oron', 'luva', 'keps'].includes(o.hatt)) o.hatt = null;
    if (o.hatt) o.mossa = '#1d2a4a';
    Object.assign(o, { walkman: false, ryggsack: null, gitarr: null, mag: null, skate: null, vaska: null, mobil: null, hang: null, axel: null, flanell: null, cigg: false });
    o.postvaska = '#2a2a30';
    o.gF = 'brev';
    return o;
  }
  // Lumparen på permis: fältuniformen, baskern, kängorna, kortklippt och säcken på axeln.
  function lumpare(R, o) {
    const u = pick(R, F90N.uniform);
    Object.assign(o, { stil: 'uniform', rock: u, arm: u, byxa: u, ben: null, vidd: 1.04, lang: false, skoStil: 'kanga', sko: '#121214', dm: false, harStil: 'kort', hatt: 'basker', mossa: pick(R, F90N.basker), halsduk: null, tryck: null, sverige: null, blk: null, duo: null, pals: null, nitar: false, mage: false, bred: Math.min(o.bred, 1.08) });
    Object.assign(o, { walkman: false, ryggsack: null, gitarr: null, mag: null, skate: null, vaska: null, mobil: null, hang: null, glass: null, pizza: null, blommor: null, paraply: null, axel: null, flanell: null });
    o.sack = '#3e4630';
    o.gB = 'sack';
    o.cigg = R() < 0.2;
    return o;
  }
  // Polisen till fots: uniformskavajen, skärmmössan, koppelbältet; svarta skor och handskar i kylan.
  function polisen(R, o, W) {
    Object.assign(o, { stil: 'polis', rock: '#1a2236', arm: '#1a2236', byxa: '#1a2236', ben: null, vidd: 1, lang: false, skjorta: '#a8c0dc', slips: '#141414', skoStil: 'sko', sko: '#121214', dm: false, hatt: 'skarm', mossa: '#1a2236', halsduk: null, tryck: null, sverige: null, blk: null, duo: null, pals: null, nitar: false });
    if (!o.kv) o.harStil = pick(R, ['kort', 'kort', 'flint']);
    else if (!['knut', 'page', 'kort'].includes(o.harStil)) o.harStil = 'knut';
    o.vante = W.kall ? '#121214' : null;
    Object.assign(o, { walkman: false, ryggsack: null, gitarr: null, mag: null, skate: null, vaska: null, mobil: null, hang: null, glass: null, pizza: null, blommor: null, paraply: null, cigg: false, sol: false, axel: null, flanell: null });
    return o;
  }
  // Tomten på julafton: röd rock och luva, vitt skägg, stövlar och säcken med julklapparna.
  function tomten(R, o) {
    Object.assign(o, { stil: 'tomte', rock: '#b0202a', arm: '#b0202a', byxa: '#a01c26', ben: null, vidd: 1.08, lang: false, mansch: '#ece8e0', skoStil: 'stovel', sko: '#121214', dm: false, hatt: 'tomte', mossa: '#b0202a', har: '#ece8e0', harStil: 'kort', tomteSkagg: true, halsduk: null, skagg: false, tryck: null, sverige: null, blk: null, duo: null, pals: null, nitar: false, vante: null });
    Object.assign(o, { walkman: false, ryggsack: null, gitarr: null, mag: null, skate: null, vaska: null, mobil: null, hang: null, glass: null, pizza: null, blommor: null, paraply: null, cigg: false, sol: false, axel: null, flanell: null });
    o.sack = '#8a6a40';
    o.sackStor = true;
    o.gB = 'sack';
    return o;
  }
  // Sparken: medarna, sitsen (ibland med en kasse) och styret där händerna håller (styre, i kroppens mått), hur långt
  // den glider på en spark (S, cm), hur många sparkar i sekunden, hur framåtlutad och hur högt höften står (lägre än
  // när man går: den bortre foten står på meden med böjt knä, och den närmre når ner till stenen bakom).
  const SPARK = { S: 150, takt: 0.9, lut: 11, hojd: 85, med: 2.4, styre: [42, -101] };
  // Den närmre foten (fram: den bortre, som står på meden): den sätts i stenen en bit framför höften och står still
  // där medan sparken glider förbi (fotleden går bakåt med farten, hälen lyfts mot slutet), förs fram låg och böjd,
  // vilar på meden en stund och sätts i igen. Samma tabell som gångens: höften och benets vinklar per del av varvet.
  function sparkTab(st, bortre) {
    const { LAR: L1, SMA: L2, N } = GANG;
    const ss = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
    const ik = (x, y) => {
      const d = Math.max(5, Math.min(Math.hypot(x, y), L1 + L2 - 0.5));
      const a = Math.atan2(-x, y) - Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
      const kx = -L1 * Math.sin(a);
      const ky = L1 * Math.cos(a);
      return [a, Math.atan2(-(x - kx), y - ky) - a];
    };
    const STO = 0.4;
    const SV = 0.7;
    const VI = 0.86;
    const xs = 17;
    const xe = xs - STO * st.S;
    const xr = 4;
    const med = SPARK.med;
    return [...Array(N)].map((_, i) => {
      const q = i / N;
      // (det bortre knät böjs när den närmre foten sparkar ifrån, så att höften sjunker, och sträcks när den släpper)
      const h = st.hojd - (q < STO ? 4.5 * Math.sin(Math.PI * q / STO) : 0);
      let x; let y; let tipp = 0;
      if (bortre) { x = -2; y = h - 7 - med; } else if (q < STO) {
        x = xs - st.S * q;
        // (hälen lyfts mot slutet av sparken, och foten rullar över tån: fotleden högre)
        const u = ss((q - 0.2) / (STO - 0.2));
        tipp = 30 * DEG * u;
        y = h - 7 - 9 * u;
        x += 4 * u;
      } else if (q < SV) {
        const s = (q - STO) / (SV - STO);
        x = xe + 4 + (xr - xe - 4) * ss(s);
        y = h - 7 - 9 * (1 - ss(s * 2)) - 6 * Math.sin(Math.PI * s) - med * ss(s);
        tipp = 30 * DEG * (1 - ss(s * 1.8));
      } else if (q < VI) {
        x = xr;
        y = h - 7 - med;
      } else {
        const s = (q - VI) / (1 - VI);
        x = xr + (xs - xr) * ss(s);
        y = h - 7 - med * (1 - ss(s)) - 3 * Math.sin(Math.PI * s);
      }
      const [a, b] = ik(x, y);
      return [0, GANG.HOFT - h, a, b, -(a + b) + tipp];
    });
  }
  function sparkStil(R, o) {
    const st = gangStil(R, { stil: 'rak' });
    Object.assign(st, { S: SPARK.S * (0.94 + R() * 0.12), takt: SPARK.takt * (0.9 + R() * 0.2), lut: SPARK.lut + (R() * 2 - 1) * 2.5, lutGung: 0.35, hojd: SPARK.hojd, studs: 0, styre: SPARK.styre, ficka: '', hang: '', cykel: true, spark: true, nick: 0.15, rull: 0 });
    st.tab = sparkTab(st, false);
    st.tab2 = sparkTab(st, true);
    st.fas2 = 0;
    o.ficka = '';
    return st;
  }
  // (det som inte passar ihop med att ha händerna fulla)
  const tomHand = (o) => { o.hang = null; o.mobil = null; o.glass = null; o.pizza = null; o.blommor = null; o.skate = null; o.gitarr = null; return o; };
  function sallskap(R, typ, v, L, W) {
    const en = (vem, x = {}) => klad(R, v, L, W, vem, x);
    const ett = (o, namn, ut = 100) => ({ vem: [{ o, st: gangFor(R, hander(o), W, namn) }], ut });
    if (typ === 'inlines') {
      const vem = pick(R, ['ung', 'ung', 'vuxen']);
      const ut = [];
      for (let i = 0, n = R() < 0.3 ? 2 : 1; i < n; i++) {
        const o = tomHand(en(vem, { utanParaply: true }));
        o.skoStil = 'inlines';
        o.sko = pick(R, ['#1a1a1e', '#e8e4dc', '#2a5ab0', '#1a1a1e', '#4a2a6a']);
        o.hjul = pick(R, ['#e8d84a', '#e0408a', '#7ad8d0', '#f0f0e8', '#8ae04a']);
        o.skydd = R() < 0.7 ? pick(R, ['#1a1a1e', '#2a2a30', '#c8322a', '#2a5ab0']) : null;
        o.ryggsack = R() < 0.3 ? o.ryggsack : null;
        o.cigg = false;
        o.walkman = o.walkman || (!o.hatt && R() < 0.4);
        ut.push({ o, st: gangFor(R, hander(o), W, 'skrinna'), dx: i ? -(70 + R() * 60) : 0, ddm: i ? -0.16 : 0 });
      }
      return { vem: ut, ut: 130 };
    }
    if (typ === 'rullator') {
      const o = en('aldre', { utanParaply: true });
      o.gF = 'rull';
      o.gB = 'rull';
      o.vagn = { typ: 'rullator', f: pick(R, ['#8a1e22', '#2a3a6a', '#3a5a3a', '#6a6a70']), korg: '#3a3a40', kasse: R() < 0.6 ? pick(R, ['#ece8e0', '#c8322a', '#2a5ab0']) : null };
      const st = gangFor(R, hander(o), W, 'strosar');
      st.lut += 6;
      st.S *= 0.85;
      return { vem: [{ o, st }], ut: 110 };
    }
    if (typ === 'supporter') {
      const lag = pick(R, LAGEN);
      const vem = pick(R, ['ung', 'ung', 'vuxen']);
      const namn = pick(R, ['vanlig', 'rask', 'studsar']);
      const ut = [];
      for (let i = 0, n = 2 + (R() < 0.4 ? 1 : 0); i < n; i++) {
        const o = en(vem, { utanParaply: i > 0 || R() < 0.5 });
        o.halsduk = lag[0];
        o.klubb = lag[1];
        Object.assign(o, { hForm: 'fram', hRand: null, hRutor: null });
        o.blommor = null;
        if (o.stil === 'tshirt') { o.rock = lag[0]; o.arm = lag[0]; o.tryck = lag[1]; o.sverige = null; }
        ut.push({ o, st: gangFor(R, hander(o), W, namn), dx: i === 0 ? 0 : i === 1 ? -(16 + R() * 24) : 38 + R() * 16, ddm: i === 1 ? -0.22 : i ? 0.12 : 0 });
      }
      return { vem: ut, ut: 120 };
    }
    if (typ === 'bergs') {
      const o = tomHand(en('ung', { utanParaply: true }));
      o.gB = 'bergs';
      o.bergs = pick(R, ['#b8bcc0', '#1a1a1e', '#2a2a30', '#c8c8cc']);
      o.ryggsack = null;
      o.walkman = false;
      o.vidd = 1.3;
      if (!o.hatt && R() < 0.6) o.hatt = 'bakkeps';
      return ett(o, pick(R, ['studsar', 'lunkar', 'vanlig']));
    }
    if (typ === 'gran') {
      const o = en(pick(R, ['vuxen', 'vuxen', 'aldre', 'ung']), { utanParaply: true });
      o.gF = 'under';
      o.gran = pick(R, ['#24452a', '#2a4e30', '#1e3e26']);
      return ett(o, pick(R, ['vanlig', 'rask']), 150);
    }
    if (typ === 'bud') {
      const o = tomHand(en(pick(R, ['vuxen', 'aldre', 'ung', 'vuxen']), { utanParaply: true }));
      o.gB = 'drar';
      o.vast = '#d8e23a';
      o.vagn = { typ: 'karra', tidn: true, f: pick(R, ['#c8322a', '#1d2a4a', '#2a4a8a', '#e8b923']), f2: pick(R, ['#e8e4dc', '#1a1a1a']) };
      return ett(o, 'rask', 100);
    }
    if (typ === 'turist') {
      const ut = [];
      for (let i = 0, n = R() < 0.5 ? 2 : 1; i < n; i++) {
        const o = tomHand(en('vuxen', { utanParaply: true }));
        o.kamera = i === 0 || R() < 0.4;
        o.mag = R() < 0.6 ? pick(R, ['#1a1a1e', '#2a5ab0', '#c8322a', '#e0408a']) : o.mag;
        if (i === 0) o.gF = 'karta';
        if (!['keps', 'fiskar'].includes(o.hatt) && R() < 0.6) { o.hatt = pick(R, ['fiskar', 'keps', 'fiskar']); o.mossa = pick(R, ['#e8e0c8', '#c8b48a', '#2a5ab0', '#e8e4dc']); }
        if (W.varm && o.ben !== 'kjol') { o.ben = 'shorts'; o.byxa = pick(R, F90.shorts); o.strumpa = '#ece8e0'; o.vidd = 1; }
        ut.push({ o, st: gangFor(R, hander(o), W, 'strosar'), dx: i ? -(18 + R() * 14) : 0, ddm: i ? -0.2 : 0 });
      }
      return { vem: ut, ut: 110 };
    }
    if (typ === 'skidor') {
      const o = tomHand(en(pick(R, ['ung', 'vuxen', 'vuxen']), { utanParaply: true }));
      o.gB = 'skid';
      o.skidor = pick(R, ['#c8322a', '#e8e4dc', '#1d3a8a', '#e8b923', '#1a1a1a', '#e0408a']);
      o.hang = { typ: 'stavar', f: pick(R, ['#1a1a1a', '#c8322a', '#2a5ab0']) };
      o.ryggsack = null;
      if (o.stil !== 'vind' && o.stil !== 'dun') { const b = pick(R, F90.vind); o.stil = 'vind'; o.rock = b[0]; o.blk = [b[1], b[2]]; o.arm = b[0]; o.lang = false; o.pals = null; }
      if (!o.hatt) { o.hatt = 'mossa'; o.mossa = pick(R, F90.mossa); }
      return ett(o, 'vanlig', 130);
    }
    if (typ === 'hund') {
      // (den som hunden drar lutar sig bakåt, med den gamla eller den som nosar går man långsamt)
      const o = medHund(R, W, en(pick(R, ['ung', 'vuxen', 'vuxen', 'aldre'])));
      const g = o.hund.gang;
      const namn = g === 'drar' ? 'dras' : g === 'skritt' || g === 'nosar' || o.vem === 'aldre' ? pick(R, ['flanerar', 'strosar', 'flanerar']) : pick(R, ['vanlig', 'strosar', 'flanerar', 'vanlig', 'rask']);
      return ett(o, namn, hundUt(o));
    }
    // Hundrastaren med två eller tre hundar i rad, kopplen i samma hand; drar någon går hon eller han bakåtlutad.
    if (typ === 'rastare') {
      const o = tomHand(en(pick(R, ['ung', 'ung', 'vuxen'])));
      o.paraply = null;
      o.cigg = false;
      o.hundar = [];
      let fram = 0;
      for (let i = 0, n = R() < 0.6 ? 2 : 3; i < n; i++) {
        const h = hundVal(R, W, { inteValp: true, inteDra: i > 0 });
        const S = HUNDAR[h.typ];
        const G = HGANG[h.gang] || HGANG.trav;
        // (bakdelen en bit framför den förra hundens nos)
        if (i) h.dx = fram + 8 + S.kr[2] * h.s - (S.x0 + G.fram);
        fram = S.x0 + G.fram + (h.dx || 0) + (S.hu[0] + S.hu[2] + 4) * h.s;
        o.hundar.push(h);
      }
      o.hund = o.hundar[0];
      o.gF = o.hund.gang === 'drar' ? 'dras' : 'koppel';
      return ett(o, o.gF === 'dras' ? 'dras' : pick(R, ['rask', 'vanlig']), hundUt(o));
    }
    // Den som joggar med hunden, som galopperar bredvid med tungan ute.
    if (typ === 'jogghund') {
      const o = joggare(R, en(pick(R, ['ung', 'ung', 'vuxen'])), W);
      o.walkman = false;
      medHund(R, W, o, { typ: pick(R, ['lab', 'schafer', 'dalm', 'vinthund', 'collie', 'spets', 'boxer', 'lab']), gang: 'galopp' });
      o.hund.tunga = true;
      o.gF = 'koppel';
      return ett(o, 'springer', hundUt(o));
    }
    // Förälskade: hand i hand och långsamt, lätta steg, de tittar på varandra, ler och skrattar (livet: kar). Den
    // närmre går en bit efter, så att händerna möts mellan dem.
    if (typ === 'kar') {
      const vem = pick(R, ['ung', 'ung', 'vuxen', 'vuxen', 'aldre']);
      const a = tomHand(en(vem));
      const b = tomHand(en(vem, { utanParaply: true }));
      a.gF = 'handBak';
      b.gB = 'handFram';
      const sa = gangFor(R, hander(a), W, vem === 'aldre' ? 'flanerar' : 'svavar');
      const sb = gangFor(R, hander(b), W, vem === 'aldre' ? 'flanerar' : 'svavar');
      const [ax] = handMed(GREPP.handBak, sa.lut);
      const [bx] = handMed(GREPP.handFram, sb.lut);
      return { vem: [{ o: a, st: sa }, { o: b, st: sb, dx: ax * a.h - bx * b.h, ddm: 0.1 }], ut: 110, kar: true };
    }
    // Ett par som grälar: den ena stampar i förväg och vänder sig bara om för att fräsa något, den andra kommer efter
    // och för talan med båda händerna (livet: gral).
    if (typ === 'gral') {
      const vem = pick(R, ['ung', 'vuxen', 'vuxen']);
      const a = en(vem, { utanParaply: true });
      const b = tomHand(en(vem, { utanParaply: true }));
      a.mobil = null;
      a.hum = 'sur';
      b.hum = 'sur';
      return { vem: [{ o: a, st: gangFor(R, hander(a), W, 'stampar') }, { o: b, st: gangFor(R, hander(b), W, 'rask'), dx: -(48 + R() * 30), ddm: 0.08 }], ut: 120, gral: true };
    }
    // Barnet som inte vill: släpar fötterna och hänger i handen bakåt, och föräldern drar och säger något över axeln.
    if (typ === 'tjurbarn') {
      const a = en(pick(R, ['vuxen', 'vuxen', 'ung']), { utanParaply: R() < 0.5 });
      a.mobil = null;
      a.gF = 'barnBak';
      a.hum = pick(R, ['stressad', 'sur', 'trott']);
      const b = tomHand(en('barn', { utanParaply: true }));
      b.gF = 'barnFram';
      b.hum = 'sur';
      const sa = gangFor(R, hander(a), W, 'strosar');
      sa.lut += 5;
      sa.hfram += 1;
      const sb = gangFor(R, hander(b), W, 'tjurar');
      const [ax] = handMed(GREPP.barnBak, sa.lut);
      const [bx] = handMed(GREPP.barnFram, sb.lut);
      return { vem: [{ o: a, st: sa }, { o: b, st: sb, dx: ax - bx * b.h, ddm: 0.14, k: b.h }], ut: 110 };
    }
    // Den som är arg (stampar, muttrar och fräser i mobilen) och den som är ledsen (går tungt med huvudet nere, suckar
    // och torkar ögonen)
    if (typ === 'arg') {
      const o = en(pick(R, ['ung', 'vuxen', 'vuxen', 'kostym']));
      o.hum = 'sur';
      o.glass = null; o.blommor = null; o.pizza = null; o.walkman = false;
      return ett(o, 'stampar');
    }
    if (typ === 'ledsen') {
      const o = en(pick(R, ['ung', 'ung', 'vuxen', 'aldre']));
      o.hum = 'ledsen';
      o.glass = null; o.blommor = null; o.pizza = null; o.mobil = null; o.walkman = false; o.cigg = false;
      return ett(o, 'deppig');
    }
    // Cyklisterna (CYKLAR): damcykeln med korgen, herrcykeln (i kostym med byxklämma och portföljen på pakethållaren),
    // nittiotalets mountainbike i neon, den som tränar på tävlingscykeln i tröja och cykelbyxor, och barnet på sin lilla
    // cykel (ibland med stödhjul) med en förälder som går bredvid.
    if (typ === 'cyklist') {
      let slag = pick(R, ['dam', 'dam', 'herr', 'herr', 'mtb', 'mtb', 'racer', 'barn']);
      if (slag === 'racer' && (W.regn || W.kall || v.kanns < 6)) slag = 'herr';
      const pa = (o) => { tomHand(o); o.paraply = null; o.cigg = false; o.kapp = null; o.tidning = null; o.vaska = null; o.bergs = null; o.skidor = null; return o; };
      if (slag === 'barn') {
        const a = en(pick(R, ['vuxen', 'vuxen', 'ung']));
        a.mobil = null;
        const b = pa(en('barn', { utanParaply: true }));
        b.cykel = { typ: 'barn', f: pick(R, ['#c8322a', '#2a5ab0', '#e0408a', '#e8b923', '#2a8a4a', '#4a2a6a']), stod: R() < 0.5 };
        return { vem: [{ o: a, st: gangFor(R, hander(a), W, pick(R, ['strosar', 'flanerar'])) }, { o: b, st: cykelStil(R, b, 'barn'), dx: 34 + R() * 40, ddm: 0.12, k: b.h }], ut: 130 };
      }
      const o = pa(en(slag === 'mtb' ? 'ung' : slag === 'herr' ? pick(R, ['vuxen', 'kostym', 'aldre', 'vuxen']) : slag === 'dam' ? pick(R, ['vuxen', 'aldre', 'ung', 'vuxen']) : pick(R, ['vuxen', 'ung']), { utanParaply: true }));
      const C = { typ: slag, f: pick(R, CYKLAR[slag].f) };
      if (slag === 'dam') C.korg = pick(R, ['brod', 'blommor', 'kasse', 'tom']);
      if (slag === 'herr' && (o.vem === 'kostym' || R() < 0.3)) C.rack = o.vem === 'kostym' ? 'portfolj' : 'kasse';
      if (slag === 'herr' && o.vem === 'kostym' && o.ben !== 'kjol') o.byxklamma = true;
      if (slag === 'mtb') { C.f2 = pick(R, ['#e8e4dc', '#1a1a1a', '#e8d84a', '#e0408a']); if (!o.hatt && R() < 0.5) { o.hatt = 'bakkeps'; o.mossa = pick(R, F90.mossa); } }
      if (slag === 'racer') {
        // (tröjan i klara färger med en rand, svarta cykelbyxor, vita sockor, kepsen)
        const tr = pick(R, [['#e8d84a', '#1d3a8a'], ['#c8322a', '#e8e4dc'], ['#2a5ab0', '#e8d84a'], ['#e0408a', '#1a1a1a'], ['#1e8a8a', '#e8e4dc']]);
        Object.assign(o, { stil: 'tshirt', rock: tr[0], arm: tr[0], tryck: tr[1], sverige: tr[1], ben: 'shorts', byxa: '#1a1a1e', strumpa: '#ece8e0', skoStil: 'sneaker', sko: '#e8e4dc', lang: false, vidd: 0.92, mage: false, halsduk: null, ryggsack: null, walkman: false, vante: null, flanell: null, axel: null });
        o.hatt = 'keps';
        o.mossa = tr[1];
        C.f2 = tr[1];
      }
      o.cykel = C;
      return { vem: [{ o, st: cykelStil(R, o, slag) }], ut: 125 };
    }
    // (2026-11-28, nittiotalets Stockholm: se fler sorters stockholmare ovan)
    if (typ === 'brats') {
      const ut = [];
      for (let i = 0, n = R() < 0.55 ? 2 : 3; i < n; i++) {
        const o = bratt(R, en('ung', { utanParaply: i > 0, utanNytt: true }), W, L);
        ut.push({ o, st: gangFor(R, hander(o), W, pick(R, ['flanerar', 'strosar', 'vanlig'])), dx: i === 0 ? 0 : i === 1 ? -(16 + R() * 22) : 36 + R() * 16, ddm: i === 1 ? -0.22 : i ? 0.12 : 0 });
      }
      return { vem: ut, ut: 120 };
    }
    if (typ === 'hantverkare') {
      const a = hantverkare(R, en(pick(R, ['vuxen', 'vuxen', 'ung']), { utanParaply: true, utanNytt: true, man: R() < 0.9 }), W);
      const ut = [{ o: a, st: gangFor(R, hander(a), W, pick(R, ['vanlig', 'rak', 'lunkar', 'rask'])) }];
      if (R() < 0.3) {
        const b = hantverkare(R, en('ung', { utanParaply: true, utanNytt: true, man: true }), W);
        ut.push({ o: b, st: gangFor(R, hander(b), W), dx: -(18 + R() * 20), ddm: -0.2 });
      }
      return { vem: ut, ut: 110 };
    }
    if (typ === 'post') return ett(brevbarare(R, en(pick(R, ['vuxen', 'vuxen', 'ung', 'aldre']), { utanParaply: true, utanNytt: true }), W), pick(R, ['rask', 'vanlig', 'rak']));
    if (typ === 'lumpare') {
      const ut = [];
      for (let i = 0, n = R() < 0.35 ? 2 : 1; i < n; i++) {
        const o = lumpare(R, en('ung', { utanParaply: true, utanNytt: true, man: R() < 0.94 }));
        ut.push({ o, st: gangFor(R, hander(o), W, pick(R, ['vanlig', 'rak', 'lunkar', 'kliver'])), dx: i ? -(16 + R() * 18) : 0, ddm: i ? -0.2 : 0 });
      }
      return { vem: ut, ut: 110 };
    }
    // Två poliser till fots, i lugn takt, den ena ofta med händerna på ryggen (aldrig i fickorna).
    if (typ === 'polis') {
      const ut = [];
      for (let i = 0; i < 2; i++) {
        const o = polisen(R, en(pick(R, ['vuxen', 'vuxen', 'ung']), { utanParaply: true, utanHatt: true, utanNytt: true, man: R() < 0.75 }), W);
        const st = gangFor(R, hander(o), W, 'strosar');
        st.ficka = '';
        o.ficka = '';
        if (i === 0 && R() < 0.6 && !st.armar) st.armar = 'rygg';
        ut.push({ o, st, dx: i ? -(16 + R() * 14) : 0, ddm: i ? -0.2 : 0 });
      }
      return { vem: ut, ut: 110 };
    }
    // Bebisen i bärselen, vänd in mot pappan (eller mamman), som har handen under den.
    if (typ === 'barsele') {
      const o = tomHand(en(pick(R, ['vuxen', 'vuxen', 'ung']), { utanParaply: R() < 0.6, utanNytt: true, man: R() < 0.6 }));
      o.barsele = { f: pick(R, F90N.barsele), hud: R() < 0.8 ? o.hud : pick(R, F90.hud), har: pick(R, F90.har), ben: pick(R, F90.overall), mossa: W.kall || W.sval || W.sno ? pick(R, F90.mossa) : null };
      o.gF = 'stod';
      Object.assign(o, { cigg: false, walkman: false, ryggsack: null, gitarr: null, vaska: null, kapp: null });
      return ett(o, pick(R, ['strosar', 'vanlig', 'flanerar']), 110);
    }
    if (typ === 'spark') {
      const o = tomHand(en(pick(R, ['aldre', 'aldre', 'vuxen', 'ung']), { utanParaply: true, utanNytt: true }));
      o.spark = { f: pick(R, F90N.spark), kasse: R() < 0.5 ? pick(R, ['#ece8e0', '#c8322a', '#2a5ab0', '#b08a58']) : null };
      Object.assign(o, { kapp: null, vaska: null, gitarr: null, cigg: false });
      if (o.ben === 'kjol') o.kjolKort = false;
      return { vem: [{ o, st: sparkStil(R, o) }], ut: 110 };
    }
    if (typ === 'tomte') return ett(tomten(R, en(pick(R, ['vuxen', 'aldre', 'vuxen']), { utanParaply: true, utanNytt: true, man: true })), pick(R, ['rask', 'vanlig', 'kliver']), 110);
    if (typ === 'student') {
      const ut = [];
      for (let i = 0, n = 2 + (R() < 0.5 ? 1 : 0); i < n; i++) {
        const o = tomHand(en('ung', { utanParaply: true, utanHatt: true, utanNytt: true }));
        o.hatt = 'student';
        o.mossa = '#f6f3ec';
        if (o.kv) Object.assign(o, { stil: 'tshirt', rock: '#f6f3ec', arm: '#f6f3ec', ben: 'kjol', kjol: '#f6f3ec', kjolKort: R() < 0.5, strumpa: o.hud, byxa: '#f6f3ec', skoStil: 'sko', sko: pick(R, ['#e8e4dc', '#141414']) });
        else Object.assign(o, { stil: 'kavaj', rock: pick(R, ['#1c2030', '#2a2e38', '#c8b89a', '#1d2a4a']), skjorta: '#f6f3ec', slips: pick(R, ['#8a1e1e', '#1d2a4a', '#c8a83a']), ben: null, vidd: 1, skoStil: 'sko', sko: '#141414' });
        if (!o.kv) { o.arm = o.rock; o.byxa = o.rock; }
        Object.assign(o, { lang: false, tryck: null, sverige: null, blk: null, duo: null, halsduk: null, walkman: false, cigg: false, mage: false, ryggsack: null, vaska: null, vante: null });
        if (R() < 0.6) { o.blommor = [...Array(3)].map(() => pick(R, ['#d8283a', '#e8b923', '#e870a0', '#f3ead9', '#8a3ab0'])); o.blomPapper = '#e8e0cc'; }
        ut.push({ o, st: gangFor(R, hander(o), W, pick(R, ['studsar', 'svavar', 'vanlig'])), dx: i === 0 ? 0 : i === 1 ? -(16 + R() * 24) : 36 + R() * 16, ddm: i === 1 ? -0.22 : i ? 0.12 : 0 });
      }
      return { vem: ut, ut: 120 };
    }
    if (typ === 'par' || typ === 'gang') {
      const vem = typ === 'gang' ? 'ung' : pick(R, ['ung', 'vuxen', 'vuxen', 'aldre']);
      const namn = typ === 'gang' ? pick(R, ['vanlig', 'studsar', 'lunkar', 'slantrar']) : vem === 'aldre' ? 'strosar' : pick(R, ['vanlig', 'strosar']);
      const a = en(vem);
      // (ett par går ibland ut med hunden)
      if (typ === 'par' && vem !== 'ung' && R() < 0.22) medHund(R, W, a, { inteDra: true });
      const ut = [{ o: a, st: gangFor(R, hander(a), W, namn) }];
      const n = typ === 'gang' ? 2 + (R() < 0.5 ? 1 : 0) : 2;
      for (let i = 1; i < n; i++) {
        // (under samma paraply som den närmsta, eller under ett eget)
        const b = en(vem, { utanParaply: Boolean(a.paraply) && i === 1 && R() < 0.6 });
        ut.push({ o: b, st: gangFor(R, hander(b), W, typ === 'gang' ? undefined : namn), dx: i === 1 ? -(14 + R() * (typ === 'gang' ? 30 : 12)) : 36 + R() * 16, ddm: i === 1 ? -0.22 : 0.12 });
      }
      return { vem: ut, ut: a.hund ? hundUt(a) : 120 };
    }
    if (typ === 'familj') {
      // (en förälder med barnet i handen, den andra lite efter, ibland med hunden, och ibland ett större barn
      // som studsar i förväg)
      const a = en(pick(R, ['vuxen', 'vuxen', 'ung']));
      a.gF = 'hand';
      a.mobil = null;
      const b = en('barn');
      b.gF = 'barn';
      const [hx] = handVid(GREPP.hand);
      const [bx] = handVid(GREPP.barn);
      const ut = [{ o: a, st: gangFor(R, hander(a), W, 'strosar') }, { o: b, st: gangFor(R, hander(b), W, 'studsar'), dx: hx - bx * b.h, ddm: 0.14, k: b.h }];
      const c = en(a.vem === 'ung' ? 'ung' : 'vuxen', { utanParaply: Boolean(a.paraply) && R() < 0.5 });
      if (R() < 0.35) medHund(R, W, c, { inteDra: true });
      ut.push({ o: c, st: gangFor(R, hander(c), W, 'strosar'), dx: -(22 + R() * 26), ddm: -0.2 });
      if (R() < 0.45) {
        const d = en('barn');
        d.h += 0.06 + R() * 0.06;
        ut.push({ o: d, st: gangFor(R, hander(d), W, pick(R, ['studsar', 'studsar', 'vanlig'])), dx: 60 + R() * 40, ddm: 0.08 });
      }
      return { vem: ut, ut: 170 };
    }
    if (typ === 'skolbarn') {
      // (två eller tre större barn på väg till eller från skolan, med ryggsäckar)
      const ut = [];
      const namn = pick(R, ['studsar', 'vanlig', 'rask']);
      for (let i = 0, n = R() < 0.4 ? 3 : 2; i < n; i++) {
        const o = en('barn', { utanParaply: true });
        o.h = 0.68 + R() * 0.09;
        if (!o.ryggsack || R() < 0.3) o.ryggsack = pick(R, F90.ryggsack);
        ut.push({ o, st: gangFor(R, hander(o), W, i ? undefined : namn), dx: i === 0 ? 0 : i === 1 ? -(16 + R() * 26) : 34 + R() * 18, ddm: i === 1 ? -0.2 : i ? 0.12 : 0 });
      }
      return { vem: ut, ut: 110 };
    }
    if (typ === 'barn') {
      const a = en(pick(R, ['vuxen', 'vuxen', 'ung']));
      a.gF = 'hand';
      a.mobil = null;
      const b = en('barn');
      b.gF = 'barn';
      const [hx] = handVid(GREPP.hand);
      const [bx] = handVid(GREPP.barn);
      return { vem: [{ o: a, st: gangFor(R, hander(a), W, 'strosar') }, { o: b, st: gangFor(R, hander(b), W, 'studsar'), dx: hx - bx * b.h, ddm: 0.14, k: b.h }], ut: 110 };
    }
    if (typ === 'vagn') {
      const o = en(pick(R, ['vuxen', 'vuxen', 'ung']), { utanParaply: true });
      o.gF = 'vagn';
      o.gB = 'vagn';
      o.vagn = { typ: 'barnvagn', f: pick(R, ['#1d2a4a', '#2a3a2a', '#5a1e22', '#2a2a30', '#4a2a4a', '#1e5a6a']), f2: pick(R, ['#e8e4dc', '#c8b48a', '#c8322a']), skydd: W.regn || W.sno };
      return ett(o, pick(R, ['vanlig', 'strosar']), 150);
    }
    if (typ === 'karra') {
      const o = en('aldre');
      o.gB = 'drar';
      o.hang = null;
      o.vagn = { typ: 'karra', f: pick(R, ['#5a1e22', '#1d2a4a', '#2a4a2a', '#3a2a1a']), f2: pick(R, ['#c8a83a', '#e8e4dc', '#c8322a']) };
      return ett(o, 'strosar', 90);
    }
    if (typ === 'cykel') {
      const o = en(pick(R, ['ung', 'vuxen', 'vuxen']), { utanParaply: true });
      o.gF = 'cykel';
      o.vagn = { typ: 'cykel', f: pick(R, ['#8a1e1e', '#1a1a1a', '#1d3a7a', '#2a5a3a', '#a8d0c0', '#e8e4dc', '#4a2a6a']), korg: R() < 0.5 ? pick(R, ['#8a6a3a', '#1a1a1a']) : null };
      return ett(o, 'vanlig', 130);
    }
    if (typ === 'pulka') {
      const o = en(pick(R, ['vuxen', 'vuxen', 'ung']));
      o.gB = 'drar';
      o.hang = null;
      o.vagn = { typ: 'pulka', f: pick(R, ['#c8322a', '#2a5ab0', '#e8b923', '#2a8a4a']), f2: pick(R, F90.overall), f3: pick(R, F90.mossa), hud: pick(R, F90.hud) };
      return ett(o, 'vanlig', 175);
    }
    if (typ === 'tidning') {
      const o = en(pick(R, ['ung', 'vuxen', 'vuxen', 'kostym']), { utanParaply: true, utanHatt: true });
      o.gF = 'upp';
      o.gB = 'upp';
      o.tidning = true;
      o.hang = null;
      o.mobil = null;
      o.glass = null;
      return ett(o, 'rask');
    }
    if (typ === 'jogg') return ett(joggare(R, en(pick(R, ['ung', 'ung', 'vuxen'])), W), 'springer', 110);
    // De som powerwalkar, ofta två och två (den andra pratar i stället för att lyssna på freestylen), i myskläder.
    if (typ === 'power') {
      const vem = pick(R, ['vuxen', 'vuxen', 'vuxen', 'ung', 'aldre']);
      const ut = [];
      for (let i = 0, n = R() < 0.45 ? 2 : 1; i < n; i++) {
        const o = joggare(R, en(vem), W);
        if (i) o.walkman = false;
        ut.push({ o, st: gangFor(R, hander(o), W, 'power'), dx: i ? -(16 + R() * 14) : 0, ddm: i ? -0.2 : 0 });
      }
      return { vem: ut, ut: 120 };
    }
    // På väg hem från krogen: den ena vinglar, och kompisen (om någon) går som vanligt bredvid.
    if (typ === 'hemvag') {
      const vem = pick(R, ['ung', 'ung', 'vuxen']);
      const a = tomHand(en(vem));
      a.paraply = null;
      const ut = [{ o: a, st: gangFor(R, hander(a), W, 'vinglar') }];
      if (R() < 0.4) {
        const b = en(vem, { utanParaply: true });
        ut.push({ o: b, st: gangFor(R, hander(b), W), dx: -(18 + R() * 16), ddm: -0.2 });
      }
      return { vem: ut, ut: 120 };
    }
    const o = en(pick(R, ['ung', 'ung', 'vuxen', 'vuxen', 'vuxen', 'vuxen', 'aldre', 'kostym']));
    // (en del äldre går med käpp)
    if (o.vem === 'aldre' && R() < 0.4) {
      o.kapp = pick(R, ['#3a2416', '#1a1a1a', '#5a3a22', '#9a9a9a']);
      return ett(o, 'kapp');
    }
    // (den som blir blöt skyndar sig, och ibland springer den; i rusningen springer någon till bussen)
    const fort = W.regn && v.mangd > 0.45 && !o.paraply && o.stil !== 'regn';
    const h = v.timme + v.minut / 60;
    const rusar = !o.paraply && !W.halt && ((h > 7 && h < 9) || (h > 16 && h < 18)) && R() < 0.03;
    if ((fort && !W.halt && R() < 0.2) || rusar) {
      o.cigg = false;
      o.glass = null;
      return ett(o, 'springer');
    }
    return ett(o, fort ? 'rask' : undefined);
  }
  // (?rum-fasad-vem=inlines: alla som går förbi är sådana, för bilder och prov; vemGar har namnen)
  const VEM = (() => { try { return new URLSearchParams(location.search).get('rum-fasad-vem'); } catch (e) { return null; } })();
  // Lugnt men levande (2026-11-17, användarens önskemål: "lugnare/mindre stressig än vad den är nu – men också mer
  // levande"): färre går förbi samtidigt och i lugnare takt, men varje gång är det någon ny. Gatan delas i platser (högst
  // LUGN.max), var och en med ett varv om P sekunder, förskjutna jämnt så att de inte kommer i klump. I varje varv kommer
  // ett nytt sällskap (eller ingen, LUGN.tom), lottat ur platsens och varvets nummer, åt det ena eller andra hållet, en
  // stund in i varvet; förut gick samma sällskap (upp till tolv) runt i samma riktning gång på gång. Allt räknas ur
  // tiden, så att en stillbild (?rum-t) visar dem som går just då, och varje sällskap byggs först när dess varv börjar
  // (lopp), medan det ännu är utanför bilden. takt: hur fort de går mot förut (den som springer, åker inlines eller
  // cyklar som förut); stegen är lika långa, så att gången är densamma. 2026-11-19 ("alla måste inte gå så fort"):
  // takt 0,93 → 0,86, och fler som flanerar.
  // (LANGSAM: den som går långsammast, enheter i sekunden)
  const LANGSAM = 60;
  const LUGN = { andel: LATT ? 0.6 : 0.75, max: LATT ? 5 : 6, tom: 0.15, takt: 0.86 };
  function folket(V, v, L) {
    const T = U().trafik.nu(v);
    const fro = v.ar * 389 + v.manad * 37 + v.dag * 3 + (v.timme >> 1);
    const R = rng(fro + 11);
    const W = vadret(v, L);
    // (platserna: som på gatan inifrån och ett till utom på natten, gånger LUGN.andel, och färre i regnet och i
    // snöyran. Varvet: en passage tar 6–12 s och resten är tid utanför bilden, så långt att det i ett brett fönster i
    // snitt syns 0,75 + 0,18 · RumUte.trafik.gaende sällskap: två mitt på dagen och knappt ett och ett halvt en vanlig
    // kväll, med den som stannar)
    const n0 = Math.max(1, Math.min(LUGN.max, Math.round((T.gaende + (T.natt ? 0 : 1)) * LUGN.andel)));
    const n = Math.max(1, Math.round(n0 * (W.regn ? 0.7 : W.sno && v.mangd > 0.5 ? 0.8 : 1)));
    const P = T.natt ? 70 : Math.max(14, Math.min(40, (n0 * 7.6) / (0.75 + 0.18 * T.gaende)));
    const off = [...Array(n)].map((_, i) => ((i + 0.6 * R()) * P) / n);
    const minne = new Map();
    // (så många varv tillbaka kan den ha börjat som ännu syns: den långsammaste över hela gatan)
    const BAK = Math.max(2, Math.ceil((V.w + 700) / (LANGSAM * P)));
    const fron = (i, m) => rng(fro + 977 * (i + 1) + 7919 * m);
    // Sällskapet i varvet m på platsen i, åt vilket håll det går och när (null: ingen kommer), det första ur följden RK
    function vilka(RK, i, m) {
      if (!(RK() > LUGN.tom)) return null;
      // (på halkan går de flesta i ett sällskap försiktigt, halkar i gangFor)
      const sk = sallskap(RK, VEM || vemGar(RK, T, W, v), v, L, W.halt ? { ...W, halkar: RK() < 0.65 } : W);
      for (const x of sk.vem) if (x.st.namn !== 'springer' && x.st.namn !== 'skrinna' && x.st.namn !== 'cyklar') x.st.takt *= LUGN.takt;
      const dm = 0.3 + RK() * 0.4;
      const dir = RK() < 0.5 ? 1 : -1;
      const k0 = skala(dm) * M / 100;
      // (alla går i den förstas fart)
      const st0 = sk.vem[0].st;
      const fart = st0.S * k0 * st0.takt;
      const kant = sk.ut * k0 + 60;
      const tc = (V.w + 2 * kant) / fart;
      const start = m * P + off[i] + RK() * Math.max(0, P - tc);
      livet(sk, W, v);
      return { sk, dm, dir, k0, fart, kant, tc, start };
    }
    const titt = new Map();
    function lopp(i, m) {
      const key = m * 16 + i;
      if (minne.has(key)) return minne.get(key);
      // (vilka de är, kläderna och sättet att gå ur platsens och varvets egen följd)
      const RK = fron(i, m);
      let lap = null;
      const vi = vilka(RK, i, m);
      if (vi) {
        const { sk, dm, dir, k0, fart, kant, tc, start } = vi;
        // (figurerna byggs när sällskapet syns första gången)
        lap = {
          start, slut: start + tc, fart, dir, dm, fran: dir > 0 ? V.x - kant : V.x + V.w + kant, folk: null,
          bygg: () => sk.vem.map((x) => {
            const dmm = Math.min(0.82, Math.max(0.12, dm + (x.ddm || 0)));
            const k = skala(dmm) * M / 100 * (x.k || x.o.h || 1);
            return { D: figurDelar(x.o, L), k, dir, stil: x.st, gfas: RK(), dm: dmm, y: markY(dmm), dx: (x.dx || 0) * k0, o: x.o, and: RK() * 4, liv: x.liv };
          }),
        };
      }
      minne.set(key, lap);
      if (minne.size > (BAK + 2) * n + 4) minne.delete(minne.keys().next().value);
      return lap;
    }
    return {
      // de som går högst så långt ut från väggen (dm) går framför löpsedeln i närbilden av den (ritaNara): tre och ett
      // halvt sällskap i minuten, eller alla när det är glest på gatan
      nara: 0.3 + 0.4 * Math.min(1, 3.5 / ((1 - LUGN.tom) * 60 * n / P)),
      // de som syns vid tiden t: [figuren, delarna, x, y, varvet], de bortre först
      vid(t) {
        const ut = [];
        for (let i = 0; i < n; i++) {
          const m = Math.floor((t - off[i]) / P);
          for (let j = m - BAK; j <= m; j++) {
            const lap = lopp(i, j);
            if (!lap || t < lap.start || t > lap.slut) continue;
            if (!lap.folk) lap.folk = lap.bygg();
            const x0 = lap.fran + lap.dir * lap.fart * (t - lap.start);
            for (const f of lap.folk) {
              const x = x0 + f.dir * f.dx;
              if (x > V.x - 260 && x < V.x + V.w + 260) ut.push([f, f.D, x, f.y, lap]);
            }
          }
        }
        return ut.sort((p, q) => p[0].dm - q[0].dm);
      },
      // De sällskap som går förbi någon gång mellan ta och tb (s), utan att figurerna byggs: { id, start, slut, dir
      // (1: åt höger, mot bron), vem } med vem som i sallskap. För bron bakom Hasse Backe (rum-hasse.js), där de som
      // har gått förbi affären går vidare och de som snart kommer redan är på väg.
      kommer(ta, tb) {
        const ut = [];
        for (let i = 0; i < n; i++) {
          for (let m = Math.floor((ta - off[i]) / P) - BAK; m <= Math.floor((tb - off[i]) / P); m++) {
            const key = m * 16 + i;
            let g = titt.get(key);
            if (g === undefined) {
              const vi = vilka(fron(i, m), i, m);
              g = vi ? { id: key, start: vi.start, slut: vi.start + vi.tc, dir: vi.dir, vem: vi.sk.vem } : null;
              titt.set(key, g);
              if (titt.size > 240) titt.delete(titt.keys().next().value);
            }
            if (g && g.slut > ta && g.start < tb) ut.push(g);
          }
        }
        return ut;
      },
    };
  }

  // Någon stannar ibland framför fönstret och tittar in på oss: kommer gående, står en stund med ryggen mot
  // en vid fönstrets vänstra del (där skivan med löpsedlarna hänger, så att gänget syns), och går vidare. Inte
  // varje gång och inte mitt i natten; klädd efter vädret, utan paraply (det skulle skymma skylten). Sedan
  // 2026-11-17 oftare och längre (16–28 s; förut i sex av tio varv om 170 s och 13 s): den som står stilla och
  // tittar gör gatan levande utan att något far förbi.
  const STANNA = { cykel: 120, start: 18, dm: 0.25 };
  function stannar(V, v, L) {
    const T = U().trafik.nu(v);
    if (T.gaende < 2 || v.timme < 7 || v.timme >= 23) return null;
    const k = skala(STANNA.dm) * M / 100;
    const xs = FON.x + FON.w * 0.11;
    const W = vadret(v, L);
    // (en ny människa varje varv)
    const vem = (n) => {
      const R = rng(n * 131 + v.dag * 7 + v.manad);
      if (R() > 0.72) return null;
      const o = hander(klad(R, v, L, W, pick(R, ['ung', 'vuxen', 'vuxen', 'aldre', 'kostym']), { utanParaply: true }));
      o.walkman = false;
      // (den som stannar strosar, och går försiktigt på halkan)
      const stil = gangFor(R, o, W.halt ? { ...W, halkar: true } : W, 'strosar');
      const bakO = { ...o, mossa: ['mossa', 'oron', 'luva', 'slak', 'docker', 'pals'].includes(o.hatt) ? o.mossa : null };
      const dir = n % 2 ? -1 : 1;
      const xa = dir > 0 ? V.x - 200 : V.x + V.w + 200;
      const xb = dir > 0 ? V.x + V.w + 200 : V.x - 200;
      const kk = k * (o.h || 1);
      const m = livet({ vem: [{ o, st: stil }] }, W, v).vem[0];
      return { o, bakO, dir, xa, xb, liv: m.liv, D: figurDelar(o, L), B: bakDelar(bakO, L), k: kk, stil, fart: stil.S * kk * stil.takt * LUGN.takt, dm: STANNA.dm, sta: 16 + R() * 12 };
    };
    const minne = new Map();
    return (t) => {
      const n = Math.floor(t / STANNA.cykel);
      if (!minne.has(n)) { minne.clear(); minne.set(n, vem(n)); }
      const f = minne.get(n);
      if (!f) return null;
      let tau = t - n * STANNA.cykel - STANNA.start;
      const fart = f.fart;
      const tIn = Math.abs(xs - f.xa) / fart;
      const tUt = Math.abs(f.xb - xs) / fart;
      if (tau < 0 || tau > tIn + f.sta + tUt) return null;
      if (tau < tIn) return { f, x: f.xa + f.dir * fart * tau, sta: false };
      tau -= tIn;
      if (tau < f.sta) return { f, x: xs, sta: true };
      return { f, x: xs + f.dir * fart * (tau - f.sta), sta: false };
    };
  }

  // Bilarna på gatan bakom en syns i glaset: på dagen som mörka skuggor som far förbi, på kvällen
  // baklyktorna. Alla åt vänster, som på gatan (den är enkelriktad, rum-fasad-gatan.js). Bussarna lika, men
  // längre. Samma bil far över fönstret och dörren (glasen sitter i samma plan).
  function bilarna(v, L, px) {
    const T = U().trafik.nu(v);
    const R = rng(v.ar * 131 + v.manad * 17 + v.dag + (v.timme >> 1) + 5);
    const mork = L.lampor || L.dag < 0.35;
    const n = Math.min(4, T.bilar + 1);
    const yk = FON.y + FON.h * 0.54;
    const hk = FON.h * 0.3;
    const ut = [];
    for (let i = 0; i < n; i++) {
      const dir = -1;
      const buss = T.bussar && R() < 0.25;
      const w = buss ? 900 : 360;
      // (glesare och svagare sedan 2026-11-17, som bilarna på gatan)
      const varv = (T.varv[0] + R() * (T.varv[1] - T.varv[0])) * (0.9 + R() * 0.6);
      let bild = null;
      if (!mork) {
        // (kroppen en gång, mjuk: en suddig skugga av en rundad låda)
        const farg = tone(buss ? (R() < 0.5 ? '#b8322a' : '#2a5ab0') : pick(R, ['#16181d', '#e9e8e4', '#9da3aa', '#5a6068', '#1d2b45', '#7a1d1f']), L);
        const m = 40;
        bild = document.createElement('canvas');
        bild.width = Math.max(1, Math.round((w + 2 * m) * px));
        bild.height = Math.max(1, Math.round((hk + 2 * m) * px));
        const g = bild.getContext('2d');
        g.scale(px, px);
        g.fillStyle = farg;
        g.shadowColor = farg;
        g.shadowBlur = LATT ? 0 : 20 * px;
        g.shadowOffsetX = LATT ? 0 : 1e4 * px;
        g.beginPath();
        rund(g, m - (LATT ? 0 : 1e4), m, w, hk, [hk * 0.6, hk * 0.6, hk * 0.2, hk * 0.2]);
        g.fill();
      }
      const fran = dir > 0 ? FON.x - w - 200 : FON.x + FON.w + DORR.w + 300;
      const till = dir > 0 ? FON.x + FON.w + DORR.w + 300 : FON.x - w - 200;
      ut.push({ w, dir, mork, bild, a: LATT ? 0.15 : 0.21, yk, hk, g: { fran, till, dur: varv, fas: R() * varv } });
    }
    return ut;
  }
  function ritaBilar(c, B, t) {
    let syns = false;
    c.save();
    c.beginPath();
    c.rect(FON.x, FON.y, FON.w, FON.h);
    c.rect(DORR.x, DORR.y, DORR.w, DORR.h);
    c.clip();
    for (const b of B) {
      const x = glidX(b.g, t);
      if (x > DORR.x + DORR.w + 100 || x + b.w < FON.x - 100) continue;
      syns = true;
      if (b.bild) {
        c.globalAlpha = b.a;
        c.drawImage(b.bild, x - 40, b.yk - 40, b.w + 80, b.hk + 80);
        continue;
      }
      c.globalAlpha = 1;
      const y = FON.y + FON.h * 0.64;
      const ljus = b.dir > 0 ? [[x + b.w - 40, 85, 'rgba(255,250,232,'], [x + b.w - 140, 85, 'rgba(255,250,232,']] : [[x + 20, 55, 'rgba(255,70,50,'], [x + 110, 55, 'rgba(255,70,50,']];
      for (const [lx, r, f] of ljus) {
        c.save();
        c.translate(lx, y);
        c.scale(1, b.dir > 0 ? 46 / 170 : 34 / 110);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `${f}${b.dir > 0 ? 0.6 : 0.45})`);
        g.addColorStop(0.5, `${f}${b.dir > 0 ? 0.18 : 0.1})`);
        g.addColorStop(1, `${f}0)`);
        c.fillStyle = g;
        c.fillRect(-r, -r, 2 * r, 2 * r);
        c.restore();
      }
    }
    c.restore();
    return syns;
  }

  // ---------- nederbörden ----------
  //
  // Regnet i två lager (långt bort och nära) och snön i två lager som vajar, i fram: strecken och flingorna
  // läggs ut en gång, och var i fallet de är räknas ur tiden.
  function nederbord(V, v) {
    if (!v.fall) return null;
    const R = rng(5);
    const W = Math.ceil(V.w);
    const H = Math.ceil(V.h);
    const slant = Math.min(0.55, 0.08 + v.vind * 0.035);
    const k = v.mangd;
    const yta = (W * H) / (1600 * 1000);
    // (x0: strecken och flingorna är lottade för fönstret där, och följer med gatan när man drar den: ritaNederbord)
    const N = { H, W, x0: V.x, slant, lager: [] };
    const G = vida(V);
    const bred = (G.w + 400) / (V.w + 400);
    const streck = (n, o, l0, l1, wd, dur) => {
      const s = new Float32Array(n * 5);
      for (let i = 0; i < n; i++) s.set([R() * (W + 400), R() * H, l0 + R() * (l1 - l0), o + R() * 0.14, wd + R() * 1.2], i * 5);
      N.lager.push({ typ: 'regn', s, dur, fjarr: o < 0.05 });
    };
    const flingor = (n, r0, r2, o, dur, sway, svaj, fas) => {
      const s = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) s.set([R() * (W + 300), R() * H, r0 + R() * (r2 - r0), o + R() * 0.35], i * 4);
      N.lager.push({ typ: 'sno', s, dur, sway, svaj, fas });
    };
    if (v.fall === 'regn' || v.fall === 'blandat') {
      const part = (v.fall === 'blandat' ? 0.45 : 1) * yta;
      const dugg = v.slag === 'dugg';
      streck(Math.round((dugg ? 260 : 320) * k * part), 0.04, dugg ? 10 : 30, dugg ? 22 : 70, 1, dugg ? 2 : 1.1);
      streck(Math.round((dugg ? 160 : 380) * k * part), 0.06, dugg ? 14 : 40, dugg ? 30 : 100, 1.4, dugg ? 1.4 : 0.65 - 0.12 * k);
      // stänken: på stenen (x i fasadens mått, d meter ut), på fönsterbänkens bleck och skyltens tak (d −1:
      // y står i x-platsen bredvid), och hur fort och när i varvet; inte där snön ligger
      if (!v.snotackt) {
        const RS = rng(7);
        const yMax = V.y + V.h;
        const ut = [];
        const nSten = Math.round((LATT ? 70 : 130) * bred * (0.4 + 0.6 * k) * (dugg ? 0.35 : 1));
        for (let i = 0; i < nSten; i++) {
          const d = 0.03 + Math.pow(RS(), 1.25) * 4;
          const xw = G.x - 200 + RS() * (G.w + 400);
          if (markY(d) < yMax + 10) ut.push(xw, d, 1.2 + RS(), RS());
        }
        const nKant = Math.round((LATT ? 14 : 22) * (0.4 + 0.6 * k) * (dugg ? 0.35 : 1));
        for (let i = 0; i < nKant; i++) ut.push(FON.x - KARM - 14 + RS() * (FON.w + 2 * KARM + 28), -(FON.y + FON.h + KARM - 2), 1.4 + RS() * 0.6, RS());
        for (let i = 0; i < nKant * 0.8; i++) ut.push(SKYLT.x - 8 + RS() * (SKYLT.w + 16), -(SKYLT.y - 10), 1.4 + RS() * 0.6, RS());
        N.stank = new Float32Array(ut);
        N.droppar = !dugg;
      }
    }
    if (v.fall === 'sno' || v.fall === 'blandat') {
      const part = (v.fall === 'blandat' ? 0.4 : 1) * yta;
      const sway = Math.min(120, 20 + v.vind * 10);
      flingor(Math.round(320 * k * part), 1.6, 3.4, 0.3, 16 - 4 * k, sway, 5, 0);
      flingor(Math.round(200 * k * part), 3.4, 6.4, 0.45, 9 - 3 * k, sway * 1.4, 3.6, 1.4);
    }
    // blixten vid åska: två blixtar i otakt (17 och 29 s)
    N.aska = v.slag === 'aska';
    return N;
  }
  // ---------- regnet i ljuset ----------
  //
  // På kvällen syns regnet där något lyser – i svanhalsarnas käglor, framför fönstret och dörren, kring lyktan
  // vid porten och under gatlyktan på bron – och knappt i mörkret, och där det lyser är det varmt. Ljuset
  // räknas ut en gång när scenen ritas (ljusKarta: rutor om RUTA enheter), och varje streck, stänk och droppe
  // tar sitt ljus ur rutan där det är. På dagen syns regnet lika överallt, som förut.
  const RUTA = 24;
  function ljusVid(x, y, L, ljus) {
    const mork = 1 - L.dag;
    if (mork < 0.05) return 0;
    const sk = SKYLT;
    const ruta = (x0, x1, y0, y1, m) => sm(x0 - m, x0 + m * 0.4, x) * (1 - sm(x1 - m * 0.4, x1 + m, x)) * sm(y0 - m, y0 + m * 0.4, y) * (1 - sm(y1 - m * 0.4, y1 + m, y));
    let l = 0;
    if (L.lampor) {
      for (const lx of [sk.x + sk.w * 0.2 + 47, sk.x + sk.w * 0.8 - 47]) {
        if (y > 252 && y < 470) {
          const f = (y - 252) / 190;
          const w = 14 + 170 * f;
          const dx = (x - lx) / w;
          if (dx > -1 && dx < 1) l += (1 - dx * dx) * (1 - 0.5 * f);
        }
        l += Math.max(0, 1 - Math.hypot(x - lx, (y - 256) * 1.4) / 85) * 1.1;
      }
      l += Math.max(0, 1 - Math.hypot(x - 341, (y - 380) * 0.8) / 150) * 0.9;
      if (y > LYKTA) {
        const f = Math.min(1, (y - LYKTA) / (MARK - LYKTA));
        const w = 26 + 330 * f;
        const dx = (x - 1720) / w;
        if (dx > -1 && dx < 1) l += (1 - dx * dx) * 0.7 * (1 - 0.3 * f);
      }
      l += Math.max(0, 1 - Math.hypot(x - 1720, y - LYKTA - 16) / 140) * 1.2;
    }
    // fönstret och dörren lyser bakom regnet, och ut på trottoaren
    const inne = 0.35 + 0.65 * ljus;
    l += inne * (0.55 * ruta(FON.x, FON.x + FON.w, FON.y, FON.y + FON.h + 30, 40) + 0.5 * ruta(DORR.x, DORR.x + DORR.w, DORR.y, DORR.y + DORR.h, 30));
    if (y > MARK - 10) {
      const ned = 1 - sm(MARK, MARK + 260, y);
      l += inne * ned * Math.max(0.8 * sm(FON.x - 90, FON.x + 30, x) * (1 - sm(FON.x + FON.w - 30, FON.x + FON.w + 90, x)),
        0.85 * sm(DORR.x - 60, DORR.x + 10, x) * (1 - sm(DORR.x + DORR.w - 10, DORR.x + DORR.w + 60, x)));
      if (L.lampor) l += Math.max(0.45 * (1 - sm(0, 160, Math.abs(x - 341))) * ned, 0.9 * (1 - sm(0, 330, Math.abs(x - 1720))));
    }
    return mork * l;
  }
  function ljusKarta(V, L, ljus) {
    const nx = Math.ceil((V.w + 400) / RUTA) + 1;
    const ny = Math.ceil(V.h / RUTA) + 2;
    const a = new Float32Array(nx * ny);
    const x0 = V.x - 200;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) a[j * nx + i] = ljusVid(x0 + i * RUTA, V.y + j * RUTA, L, ljus);
    return { a, nx, ny, x0, y0: V.y };
  }
  const iKartan = (K, x, y) => {
    const i = Math.round((x - K.x0) / RUTA);
    const j = Math.round((y - K.y0) / RUTA);
    return i < 0 || j < 0 || i >= K.nx || j >= K.ny ? 0 : K.a[j * K.nx + i];
  };
  // hur starkt i ljuset (0 … 3): de fyra stegen som strecken delas i, och hur mycket starkare de är där
  const ljusSteg = (l) => (l < 0.12 ? 0 : l < 0.35 ? 1 : l < 0.7 ? 2 : 3);
  const STEG_A = [0.3, 0.95, 1.8, 2.8];
  // Stänken där regnet slår ned (en ring som vidgas och en liten krona i början) och dropparna som hänger
  // under skyltens kant, lampskärmarna och lyktan och faller: i ljuset på kvällen, svagt på dagen.
  const DROPPAR = [414, 486, 566, 652, 731, 812, 893, 968, 1046, 1121];
  function ritaStank(c, N, K, t, dag, V) {
    if (!N || !N.stank) return;
    const S = N.stank;
    const bin = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const syn = (x, y) => (K ? ljusSteg(iKartan(K, x, y)) : 1);
    for (let i = 0; i < S.length; i += 4) {
      const fas = (t * S[i + 2] + S[i + 3] * 7) % 1;
      let x; let y; let k;
      if (S[i + 1] >= 0) { const d = S[i + 1]; x = OGA_X + (S[i] - OGA_X) * skala(d); y = markY(d); k = skala(d) * 1.1; } else { x = S[i]; y = -S[i + 1]; k = 0.8; }
      if (x < V.x - 30 || x > V.x + V.w + 30) continue;
      const p = bin[dag > 0.5 ? 1 : syn(x, y - 6)];
      const r = (2.5 + 8 * fas) * k;
      p.moveTo(x + r, y);
      p.ellipse(x, y, r, r * 0.26, 0, 0, 2 * Math.PI);
      if (fas < 0.22) {
        const h = (1.5 + 9 * fas) * k;
        p.moveTo(x - k, y); p.lineTo(x - 2.6 * k, y - h);
        p.moveTo(x + k, y); p.lineTo(x + 2.6 * k, y - h);
      }
    }
    const fall = new Path2D();
    const hang = new Path2D();
    if (N.droppar) {
      const sk = SKYLT;
      const droppe = (p, x, y, l, b) => { p.moveTo(x + b, y); p.ellipse(x, y, b, l, 0, 0, 2 * Math.PI); };
      const rad = (x, y0, y1, fart, seed) => {
        droppe(hang, x, y0 + 2.6, 2.4, 1.8);
        for (let j = 0; j < 2; j++) {
          const q = (t * fart + j / 2 + seed) % 1;
          droppe(fall, x, y0 + 6 + q * q * (y1 - y0), 2.5 + 8 * q, 1.3);
        }
      };
      DROPPAR.forEach((x, i) => rad(x, sk.y + sk.h, FON.y + FON.h + KARM - 6, 0.55 + (i % 3) * 0.06, (i * 0.37) % 1));
      if (dag < 0.5) for (const lx of [sk.x + sk.w * 0.2 + 47, sk.x + sk.w * 0.8 - 47]) { rad(lx - 17, 254, 330, 0.9, 0.2); rad(lx + 17, 254, 330, 0.85, 0.7); }
      rad(334, 404, 520, 0.8, 0.4);
      rad(349, 404, 520, 0.7, 0.9);
    }
    const ljust = dag > 0.5 ? '#e4eaf0' : '#fff1dc';
    c.lineCap = 'round';
    c.lineWidth = 1.1;
    c.strokeStyle = ljust;
    bin.forEach((p, b) => { c.globalAlpha = dag > 0.5 ? 0.16 : [0.05, 0.16, 0.32, 0.5][b]; c.stroke(p); });
    c.fillStyle = ljust;
    c.globalAlpha = dag > 0.5 ? 0.35 : 0.85;
    c.fill(hang);
    c.globalAlpha = dag > 0.5 ? 0.3 : 0.75;
    c.fill(fall);
    c.globalAlpha = 1;
  }

  // blixtens styrka efter p (0 … 1 av varvet): som nyckelbilderna förut
  const BLIXT = [[0, 0], [0.9, 0], [0.906, 0.7], [0.912, 0.06], [0.92, 0.5], [0.94, 0], [1, 0]];
  function blixtA(p) {
    for (let i = 1; i < BLIXT.length; i++) {
      const [x1, y1] = BLIXT[i];
      const [x0, y0] = BLIXT[i - 1];
      if (p <= x1) return y0 + ((y1 - y0) * (p - x0)) / (x1 - x0 || 1);
    }
    return 0;
  }
  function ritaNederbord(c, N, V, t, K, dag = 1) {
    if (!N) return false;
    const { H } = N;
    // (på kvällen fyra steg i ljuset, ljusKarta; på dagen ett)
    const NS = K && dag < 0.95 ? 4 : 1;
    // (var droppen s är i sidled när gatan är dragen: samma plats i världen, och runt igen vid kanten)
    const dragen = V.x - N.x0;
    const isid = (s, P) => V.x - 200 + (dragen ? (((s - dragen) % P) + P) % P : s);
    for (const l of N.lager) {
      const dy = ((((t / l.dur) % 1) + 1) % 1) * H;
      if (l.typ === 'regn') {
        // (tre grupper efter hur starka strecken är och fyra steg i ljuset, så att det blir få anrop)
        const grupp = [];
        for (let i = 0; i < 3 * NS; i++) grupp.push(new Path2D());
        const bredd = [0, 0, 0];
        const antal = [0, 0, 0];
        const n = l.s.length / 5;
        for (let i = 0; i < n; i++) {
          const x = isid(l.s[i * 5], N.W + 400);
          let y = l.s[i * 5 + 1] + dy;
          if (y >= H) y -= H;
          const len = l.s[i * 5 + 2];
          const g = l.fjarr ? (l.s[i * 5 + 3] < 0.09 ? 0 : 1) : l.s[i * 5 + 3] < 0.11 ? 1 : 2;
          bredd[g] += l.s[i * 5 + 4];
          antal[g]++;
          for (const yy of y > H - len ? [y, y - H] : [y]) {
            const p = grupp[g * NS + (NS > 1 ? ljusSteg(iKartan(K, x - len * N.slant * 0.5, V.y + yy + len * 0.5) * (l.fjarr ? 0.75 : 1)) : 0)];
            p.moveTo(x, V.y + yy);
            p.lineTo(x - len * N.slant, V.y + yy + len);
          }
        }
        c.lineCap = 'butt';
        grupp.forEach((p, i) => {
          const g = Math.floor(i / NS);
          const s = i % NS;
          c.strokeStyle = NS > 1 && s > 1 ? '#ffe8cc' : '#c8d6f0';
          c.globalAlpha = (l.fjarr ? 0.8 : 1) * [0.07, 0.12, 0.17][g] * (NS > 1 ? dag + (1 - dag) * STEG_A[s] : 1);
          c.lineWidth = antal[g] ? bredd[g] / antal[g] : 1.4;
          c.stroke(p);
        });
      } else {
        const sx = (-0.5 + pendel(t + l.fas, l.svaj)) * l.sway;
        const grupp = [new Path2D(), new Path2D()];
        const n = l.s.length / 4;
        for (let i = 0; i < n; i++) {
          const x = isid(l.s[i * 4], N.W + 300) + sx;
          let y = l.s[i * 4 + 1] + dy;
          if (y >= H) y -= H;
          const r = l.s[i * 4 + 2];
          const p = grupp[l.s[i * 4 + 3] < 0.5 ? 0 : 1];
          p.moveTo(x + r, V.y + y);
          p.arc(x, V.y + y, r, 0, 2 * Math.PI);
        }
        c.fillStyle = '#f4f7fb';
        grupp.forEach((p, g) => { c.globalAlpha = [0.4, 0.7][g]; c.fill(p); });
      }
    }
    c.globalAlpha = 1;
    if (N.aska) {
      const a = Math.max(blixtA((t / 17) % 1), blixtA(((t + 11) / 29) % 1));
      if (a > 0.005) {
        c.globalAlpha = a;
        c.fillStyle = '#eef3ff';
        c.fillRect(V.x, V.y, V.w, V.h);
        c.globalAlpha = 1;
      }
    }
    return true;
  }

  // ---------- barberarens stång ----------
  //
  // Stången snurrar: ränderna glider uppåt i en liten egen duk på väggen (B: var i världen), under kvällens
  // mörker så att den är lika mörk som väggen omkring.
  const BARBER = { x: -34, y: 556, w: 46, h: 158 };
  function ritaBarber(c, t) {
    const x = -28;
    const y = 560;
    const w = 34;
    const h = 150;
    c.clearRect(BARBER.x, BARBER.y, BARBER.w, BARBER.h);
    c.save();
    c.beginPath();
    rund(c, x, y, w, h, 17);
    c.clip();
    c.fillStyle = '#f3eee4';
    c.fillRect(x, y, w, h);
    // ränderna: röd, vit, blå, vit, snett, 48 i varvet, ett varv på 3 s
    const tan = Math.tan(35 * DEG);
    const band = 58.6 / 4;
    const y0 = y - 2 * 58.6 + ((((t / 3) % 1) + 1) % 1) * 58.6;
    for (let j = 0; y0 + j * band < y + h; j++) {
      if (j % 2) continue;
      const yy = y0 + j * band;
      c.fillStyle = j % 4 ? '#2a4a9a' : '#c8322a';
      c.beginPath();
      c.moveTo(x, yy + w * tan);
      c.lineTo(x + w, yy);
      c.lineTo(x + w, yy + band);
      c.lineTo(x, yy + band + w * tan);
      c.fill();
    }
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(255,255,255,.35)');
    g.addColorStop(0.3, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.35)');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    c.restore();
    c.fillStyle = '#222';
    c.beginPath();
    rund(c, x - 6, y, w + 12, 14, 6);
    rund(c, x - 6, y + h - 14, w + 12, 14, 6);
    c.fill();
  }

  // ---------- himlen som rör sig ----------
  //
  // Molnen som driver (bakom huset), fåglarna och fyrverkerierna, i bak: molnen ritas suddiga en gång var
  // (en egen liten bild), fåglarna slår med vingarna.
  function himmelsliv(V, v, L, px) {
    const R = rng(v.ar * 977 + v.manad * 61 + v.dag * 7 + (v.timme >> 2));
    const H = { moln: [], faglar: [], pang: [] };
    const m = L.m;
    const fran = HORN - 500;
    const till = V.x + V.w + 400;
    if (m > 0.12 && m < 0.92 && v.slag !== 'dimma' && till > HORN) {
      const n = Math.round(2 + m * 5);
      const lit = mix(mix(mix('#1b1916', '#f3f5f7', L.dag), '#f2b08c', 0.55 * L.guld), '#3a4870', 0.5 * L.bla);
      const dark = mix(lit, '#596273', 0.35 + 0.2 * m);
      for (let i = 0; i < n; i++) {
        const w = 280 + R() * 380;
        const y = V.y + 60 + R() * Math.max(80, HOR - 260 - V.y);
        const dur = 240 + R() * 260;
        const blob = [];
        for (let j = 0; j < 5; j++) {
          const bx = (j / 4 - 0.5) * w * 0.7 + (R() - 0.5) * 40;
          blob.push([bx, -(R() * 24) + Math.abs(j - 2) * 9, w * (0.18 + R() * 0.12), 22 + R() * 22, j % 2 ? dark : lit]);
        }
        // (suddigt en gång: skuggan av ovalerna, långt åt sidan, är det som syns)
        const b = document.createElement('canvas');
        const mg = 60;
        b.width = Math.max(1, Math.round((1000 + 2 * mg) * px * 0.5));
        b.height = Math.max(1, Math.round((180 + 2 * mg) * px * 0.5));
        const g = b.getContext('2d');
        const s = px * 0.5;
        g.setTransform(s, 0, 0, s, (500 + mg) * s, (90 + mg) * s);
        g.shadowBlur = 28 * s;
        g.shadowOffsetX = 1e4 * s;
        for (const [bx, by, rx, ry, c] of blob) {
          g.fillStyle = c;
          g.shadowColor = c;
          g.beginPath();
          g.ellipse(bx - 1e4, by, rx, ry, 0, 0, 2 * Math.PI);
          g.fill();
        }
        H.moln.push({ bild: b, y, a: 0.55 + 0.35 * m, mg, g: { fran, till: till + 500, dur, fas: R() * dur } });
      }
    }
    // måsar och kråkor på dagen
    if (L.dag > 0.4 && (!v.fall || v.mangd < 0.5) && till > HORN) {
      const krakor = v.arstid === 'vinter';
      for (let i = 0; i < 2; i++) {
        const dur = 30 + R() * 40;
        const dir = R() < 0.5 ? 1 : -1;
        const col = krakor ? '#15151a' : mix('#6b6f76', '#f2f2ee', L.dag);
        const flock = [];
        const k = 1 + ((R() * 3) | 0);
        for (let j = 0; j < k; j++) flock.push([j * 40 + R() * 16, (R() - 0.5) * 30, 0.5 + R() * 0.4]);
        const a = fran - 200;
        const b = till + 1200;
        const y = V.y + Math.max(40, HOR - 520 - V.y + R() * 260) + 24;
        H.faglar.push({ col, flock, y, g: { fran: dir > 0 ? a : b, till: dir > 0 ? b : a, dur, fas: R() * dur } });
      }
    }
    // fyrverkerierna: nyårsnatten, och lite här och var på nyårsafton
    const nyarsafton = v.manad === 12 && v.dag === 31 && v.timme >= 18;
    if ((v.nyar || nyarsafton) && till > HORN) {
      const n = v.nyar ? 7 : 2;
      const cols = ['#ffd36a', '#ff5a4a', '#7dffb0', '#ffffff', '#7ab8ff', '#ff8ad8'];
      for (let i = 0; i < n; i++) {
        const c = pick(R, cols);
        const x = HORN + 120 + R() * Math.max(200, till - 400 - HORN);
        const y = HOR - 200 - R() * 260;
        const rr = 34 + R() * 40;
        const rays = [];
        for (let j = 0; j < 14; j++) rays.push(j / 14 * 2 * Math.PI + R() * 0.2);
        const dur = (v.nyar ? 2.6 : 9) + R() * 4;
        H.pang.push({ c, x, y, rr, rays, dur, fas: R() * dur });
      }
    }
    return H.moln.length || H.faglar.length || H.pang.length ? H : null;
  }
  const PANG = [[0, 0, 0.15, 0], [0.03, 1, 0.24, 0], [0.28, 0.9, 1, 0], [0.48, 0, 1.08, 8], [1, 0, 1.08, 8]];
  function ritaHimmel(c, H, V, t) {
    let fort = false;
    for (const m of H.moln) {
      const x = glidX(m.g, t);
      c.globalAlpha = m.a;
      c.drawImage(m.bild, x - 500 - m.mg, m.y - 90 - m.mg, 1000 + 2 * m.mg, 180 + 2 * m.mg);
    }
    c.globalAlpha = 1;
    c.lineCap = 'round';
    c.lineWidth = 3;
    for (const f of H.faglar) {
      const x0 = glidX(f.g, t);
      if (x0 > V.x + V.w + 40 || x0 + 160 < V.x) continue;
      fort = true;
      c.strokeStyle = f.col;
      for (const [bx, by, d] of f.flock) {
        const s = 1 - 1.6 * pendel(t, d);
        c.save();
        c.translate(x0 + 20 + bx, f.y + by);
        c.scale(1, s);
        c.beginPath();
        c.moveTo(-14, 0);
        c.quadraticCurveTo(-7, -7, 0, 0);
        c.quadraticCurveTo(7, -7, 14, 0);
        c.stroke();
        c.restore();
      }
    }
    for (const p of H.pang) {
      const q = ((((t + p.fas) / p.dur) % 1) + 1) % 1;
      let i = 1;
      while (i < PANG.length - 1 && q > PANG[i][0]) i++;
      const [x0, a0, s0, y0] = PANG[i - 1];
      const [x1, a1, s1, y1] = PANG[i];
      const u = (q - x0) / (x1 - x0 || 1);
      const a = a0 + (a1 - a0) * u;
      if (a < 0.01) continue;
      fort = true;
      const s = s0 + (s1 - s0) * u;
      c.save();
      c.globalAlpha = a;
      c.translate(p.x, p.y + y0 + (y1 - y0) * u);
      c.scale(s, s);
      c.strokeStyle = p.c;
      c.fillStyle = p.c;
      c.lineWidth = 2.6;
      c.beginPath();
      for (const an of p.rays) {
        c.moveTo(Math.cos(an) * p.rr * 0.25, Math.sin(an) * p.rr * 0.25);
        c.lineTo(Math.cos(an) * p.rr, Math.sin(an) * p.rr + 4);
      }
      c.stroke();
      c.beginPath();
      for (const an of p.rays) { c.moveTo(Math.cos(an) * p.rr + 2, Math.sin(an) * p.rr + 6); c.arc(Math.cos(an) * p.rr, Math.sin(an) * p.rr + 6, 2, 0, 2 * Math.PI); }
      c.fill();
      c.globalAlpha = a * 0.8;
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(0, 0, 8, 0, 2 * Math.PI);
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;
    return fort;
  }

  // De som går förbi vid tiden t och den som har stannat vid fönstret, de bortre först: [figuren, delarna, x, y]
  function deSomGar(R, t) {
    const lista = R.folk ? R.folk.vid(t) : [];
    const st = R.stanna && R.stanna(t);
    if (st) lista.unshift([{ k: st.f.k, dir: st.sta ? 1 : st.f.dir, sta: st.sta, stil: st.f.stil, dm: STANNA.dm, liv: st.f.liv }, st.sta ? st.f.B : st.f.D, st.x, markY(STANNA.dm)]);
    return lista;
  }
  function ritaGaende(c, R, [f, D, x, y], t) {
    const L = R.L;
    const z = morkSteg(x, L);
    ritaFigur(c, f, D, x, y, t, L, { A: R.A, rand: randLjus(x, L), lykta: underLykta(x, L), z, zBen: benSteg(x, z, L), liv: true });
  }
  // (i dimma: samma dis över dem som över allt bakom, bara där något är ritat; r: rutan)
  function dis(c, R, r) {
    if (!R.dimma) return;
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = R.dimma.a;
    c.fillStyle = R.dimma.c;
    c.fillRect(r.x, r.y, r.w, r.h);
    c.restore();
  }

  // De som går förbi framför löpsedeln medan kameran står vid den (naraDuk i bygg): samma människor i samma steg som
  // i hela fasaden, i rutan r som syns därifrån, men bara de sällskap som går närmast väggen (folket.nara: några i
  // minuten). De andra går bakom kameran. Ögat är ställt på sedeln, så de är ur fokus, och lite utdragna åt det håll de
  // går. Oskärpan görs i duken, som är liten (inget filter): bilden läggs ihop med sig själv, förskjuten åt två motsatta
  // håll, om och om igen mellan två dukar (FORBI, i världens mått). Alla kopior på en gång blev fel färg i det mörka:
  // en fjortondel av en mörk färg avrundas till en annan. Går ingen där töms duken en gång.
  const FORBI = [0, 1, 2, 3, 4].map((i) => [1.8 * 0.5 * Math.cos(i * Math.PI / 5), 0.5 * Math.sin(i * Math.PI / 5)]);
  function ritaNara(R, t) {
    const { c, skiss, r, px } = R.nara;
    const lista = deSomGar(R, t).filter(([, , x, , lopp]) => (!lopp || lopp.dm <= R.folk.nara) && x > r.x - 260 && x < r.x + r.w + 260);
    if (!lista.length && R.nara.tom) return;
    const w = c.canvas.width;
    const h = c.canvas.height;
    c.clearRect(0, 0, w, h);
    R.nara.tom = !lista.length;
    if (R.nara.tom) return;
    skiss.setTransform(1, 0, 0, 1, 0, 0);
    skiss.globalCompositeOperation = 'source-over';
    skiss.globalAlpha = 1;
    skiss.clearRect(0, 0, w, h);
    skiss.setTransform(px, 0, 0, px, -r.x * px, -r.y * px);
    for (const g of lista) ritaGaende(skiss, R, g, t);
    dis(skiss, R, r);
    skiss.setTransform(1, 0, 0, 1, 0, 0);
    // (ett udda antal gånger: den sista hamnar i duken som syns)
    let [fran, till] = [skiss, c];
    for (const [dx, dy] of FORBI) {
      till.globalAlpha = 0.5;
      till.globalCompositeOperation = 'copy';
      till.drawImage(fran.canvas, dx * px, dy * px);
      till.globalCompositeOperation = 'lighter';
      till.drawImage(fran.canvas, -dx * px, -dy * px);
      [fran, till] = [till, fran];
    }
  }

  // Det framför, en bild: speglingarna av dem som går i den våta stenen (tonade nedåt), bilarna i glaset,
  // de som går och den som har stannat, bilarna och bussarna på gatan (rum-fasad-gatan.js), regnet, snön och
  // blixten. Syns inget som rör sig töms duken en gång.
  function ritaFram(R, t) {
    const { syn: V, L } = R;
    const c = R.fram;
    const lista = (R.gar = deSomGar(R, t));
    const iBild = (x) => x > V.x - 260 && x < V.x + V.w + 260;
    const bilar = R.bilar.some((b) => { const x = glidX(b.g, t); return x < DORR.x + DORR.w + 100 && x + b.w > FON.x - 100; });
    // (bilarna och bussarna på gatan framför, rum-fasad-gatan.js)
    const gata = R.gata ? GATA().syns(R.gata, t, V) : null;
    R.fortGata = Boolean(gata);
    // (löven, duvorna och andedräkten, rum-fasad-liv.js)
    const liv = R.liv && LIV().syns(R.liv, t) ? R.liv : null;
    if (!lista.length && !bilar && !gata && !R.N && !liv && R.tom) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    R.tom = !lista.length && !bilar && !gata && !R.N && !liv;
    if (R.tom) return;
    c.setTransform(R.px, 0, 0, R.px, -V.x * R.px, -V.y * R.px);
    if (R.vat && lista.length) {
      for (const [f, D, x, y] of lista) if (iBild(x)) ritaFigur(c, f, D, x, y, t, L, { spegel: R.spegelA, liv: true });
      c.save();
      c.globalCompositeOperation = 'destination-out';
      const g = c.createLinearGradient(0, MARK, 0, MARK + 260);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = g;
      c.fillRect(V.x, MARK, V.w, V.y + V.h - MARK);
      c.restore();
    }
    if (bilar) ritaBilar(c, R.bilar, t);
    // (löven närmast fasaden, de som går bakom duvorna, duvorna på stenen, de andra som går, andedräkten, duvorna i
    // luften och löven framför dem)
    if (R.liv) LIV().lov(c, R.liv, t, 0);
    const duvMark = R.liv ? LIV().MARK : 0;
    let i = 0;
    const figur = (g) => { if (iBild(g[2])) ritaGaende(c, R, g, t); };
    for (; i < lista.length && R.liv && lista[i][0].dm < duvMark; i++) figur(lista[i]);
    if (R.liv) LIV().duvor(c, R.liv, t, lista.map(([f, , x]) => [x, f.dm, f.sta ? 0 : f.dir]), false);
    for (; i < lista.length; i++) figur(lista[i]);
    if (R.liv) {
      LIV().ande(c, R.liv, lista, t);
      LIV().duvor(c, R.liv, t, null, true);
      LIV().lov(c, R.liv, t, 1);
    }
    // (stänken på stenen bakom dem som kör förbi, och fordonen framför dem som går)
    if (gata) {
      ritaStank(c, R.N, R.K, t, L.dag, V);
      GATA().rita(c, R.gata, gata, t);
    }
    if (R.liv) LIV().lov(c, R.liv, t, 2);
    dis(c, R, V);
    ritaNederbord(c, R.N, V, t, R.K, L.dag);
    if (!gata) ritaStank(c, R.N, R.K, t, L.dag, V);
  }

  // ---------- att bygga och rita ----------

  // Gatan och trafiken framför affären (rum-fasad-gatan.js) får fasadens mått och hjälpare.
  const GATA = () => window.RumFasadGatan || null;
  let gataG = null;
  const gataMatt = () => gataG || (gataG = { M, MARK, HOR, AVST, OGA_X, VARLD, FON, DORR, markY, skala, tone, mix, rng, pick, r1, sm, snoC, lovet, LATT });
  // Det lilla som lever (rum-fasad-liv.js): löven, andedräkten och duvorna, med samma mått och kantljuset (randLjus).
  const LIV = () => window.RumFasadLiv || null;
  let livG = null;
  const livMatt = () => livG || (livG = { ...gataMatt(), ljus: randLjus });

  // De som bor ovanför affären (rum-fasad-grannar.js): rummen bakom fönstren, vilka som bor där och vad de har för sig.
  const GRANN = () => window.RumFasadGrannar || null;
  // (tiden för dem: dygnets sekunder, så att alla som tittar ser samma sak hända på samma gång)
  const DYGN0 = (performance.timeOrigin / 1000) % 86400;

  // Måtten som huset i 3D byggs efter (scripts/rum/fasad-hus.js), och portbladen som bild (porten, i fullt dagsljus).
  async function hus() {
    const L0 = { dag: 1, sol: 0, guld: 0, bla: 0, m: 0, dimma: 0, wet: 0, lampor: false, tand: 0, sky: ['#8aa0b8', '#a8b8c8', '#c0ccd4'] };
    const im = new Image();
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 330 250 530" width="1000" height="2120"><defs><radialGradient id="rf-flack"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><radialGradient id="rf-flack-l"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="rf-fukt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient></defs>${porten({ snotackt: false }, L0, '#e8dfcb')}</svg>`)}`;
    await im.decode();
    const c = document.createElement('canvas');
    c.width = 1000;
    c.height = 2120;
    c.getContext('2d').drawImage(im, 0, 0);
    return { ...gataMatt(), SKYLT, HORN, FONSTREN, STUPROR, GATSKYLT, PORT, RACKE, LYKTA, KANT: GATA().KANT, RANN: 1.0, MOT: 2.02, LINJE: 1.51,
      girlKrokar: girlBana().krokar, gran: granMatt(), granD: GRAN.d, granLampor: granLampor(), portBild: c };
  }

  const bucket = (x, n) => Math.round(x * n) / n;

  // Dukarnas bildpunkter per enhet i världen: skärmens, högst två miljoner bildpunkter på hela fönstret (B × H).
  const tatheten = (V, B, H) => Math.max(B / V.w, H / V.h) * Math.min(2, devicePixelRatio || 1, Math.sqrt(2e6 / (B * H)));

  // ---------- huset ur de bakade bilderna (rum-fasad-ljus.js) ----------
  //
  // HUS.c är huset som det lyser nu (nyckel), i en duk som passar gatan och skärpan (geo). Den ligger kvar när man går
  // in igen, och läggs ihop i förväg medan man är i rummet (forbered), så att fasaden är färdig när den visas. Ändras
  // ljuset läggs en ny ihop vid sidan av och byts in när den är klar (HUS.klar). Går det inte att hämta bilderna (utan
  // nät) ritas huset som förut, huset, bron, marken och resten.
  const HUS = { c: null, geo: '', sort: '', nyckel: '', pa: '', fel: 0, klar: null };
  function husBild(W, V, v, L, px, o) {
    const jul = julUte(o);
    const i = bucket(inne(o, L), 10);
    const [w, h] = [Math.round(W.w * px), Math.round(W.h * px)];
    const geo = [W.x, W.y, W.w, W.h, w, h].join();
    // (sort: det som pyntet, snön och ljusen som ritas ovanpå måste stämma med)
    const sort = [jul, Boolean(v.snotackt), L.lampor].join();
    const nyckel = [geo, sort, (L.wet || v.blott) && !v.snotackt, bucket(L.dag, 40), bucket(L.sol, 10), bucket(L.guld, 10), bucket(L.m, 10), i, L.dag > 0.03 ? L.sky[0] + L.sky[2] : ''].join();
    if (HUS.nyckel !== nyckel && HUS.pa !== nyckel && Date.now() - HUS.fel > 5 * 60e3) {
      HUS.pa = nyckel;
      const g = granMatt();
      import('./rum-fasad-ljus.js')
        // (kommer bilderna inte fram på en halv minut: huset som förut)
        .then((m) => Promise.race([new Promise((ok) => setTimeout(ok, 30e3, null)), m.husljus({ W, w, h, v, L, inne: i, jul, G: { FON, DORR, MARK, HOR, OGA_X, hink: [g.cx, g.hink * 0.575, g.y0 - 6, g.y0 + g.hink - 3] }, avbruten: () => HUS.pa !== nyckel })]))
        .catch((err) => { console.warn('fasadens hus', err); return null; })
        .then((c) => {
          // (något nyare har begärts under tiden)
          if (HUS.pa !== nyckel) {
            if (c) c.width = c.height = 0;
            return;
          }
          HUS.pa = '';
          const gammal = HUS.c;
          if (c) {
            c.className = 'rf-lager rf-hus';
            Object.assign(HUS, { c, geo, sort, nyckel, fel: 0 });
          } else HUS.fel = Date.now();
          if (HUS.klar) HUS.klar();
          if (c && gammal && gammal !== c) gammal.width = gammal.height = 0;
        });
    }
    return HUS.c && HUS.geo === geo && HUS.sort === sort ? HUS.c : null;
  }
  // (medan man är i rummet: B × H är rummets storlek)
  function forbered(B, H, o) {
    const v = window.Vader ? Vader.nu() : null;
    if (!v || !U() || !GATA()) return;
    const V = vy(B / H);
    husBild(vida(V), V, v, ljuset(v), tatheten(V, B, H), o);
  }
  function sig(V, v, L, o) {
    return [V.x, V.y, V.w, V.h, v.slag, bucket(v.mangd, 5), v.snotackt, v.blott, v.advent, v.arstid, lovet(v), v.timme >> 1, v.nyar,
      bucket(L.dag, 20), bucket(L.sol, 10), bucket(L.guld, 10), bucket(L.m, 10), bucket(L.tand, 30), L.lampor, bucket(L.dimma, 5),
      Math.round(v.temp), Math.round(v.vind / 3), bucket(inne(o, L), 10), o.hogtid ? o.hogtid() : ''].join();
  }

  function svg(V, inner, cls = '') {
    return `<svg class="rf-lager ${cls}" viewBox="${V.x} ${V.y} ${V.w} ${V.h}" width="${V.w}" height="${V.h}" aria-hidden="true">${inner}</svg>`;
  }

  function bygg(rum, o = {}) {
    const el = document.createElement('div');
    el.className = 'rum-fasad';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'Matchfixarna utifrån: affären vid S:t Eriksbron, med gänget i fönstret');
    // (kameran, .rf-kam, går fram till löpsedelsstället: nara)
    // (.rf-tag: handen som håller i gatan medan man drar den)
    el.innerHTML = '<div class="rf-kam"><div class="rf-scen"></div></div><i class="rf-tag"></i>';
    rum.append(el);
    const kam = el.firstChild;
    const scen = kam.firstChild;
    const F = { V: null, W: null, p: 0, sig: '', gl: null, glasR: null, glasPx: null, raf: 0, sist: 0, tider: [], vantar: false, neon: null, klar: false, ro: null, stall: null, nara: false, framme: false };
    const calm = () => Boolean(o.calm && o.calm());
    const tathet = (V) => tatheten(V, el.clientWidth || innerWidth, el.clientHeight || innerHeight);
    // En duk som inte behövs längre lämnar tillbaka sitt minne genast när den blir noll stor (slapp): annars
    // ligger bildpunkterna kvar tills skräpsamlingen hinner dit, och i en telefon hann de bli många – vid
    // varje ombygge av scenen (rita) och varje gång man gick ut och in igen (ut). Scenens dukar, bilarnas och
    // molnens (dukarna).
    const slapp = (c) => { if (c && c.width) { c.width = 0; c.height = 0; } };
    const dukarna = (R) => (R ? [R.fram && R.fram.canvas, R.nara && R.nara.c.canvas, R.nara && R.nara.skiss.canvas, R.bak && R.bak.canvas, R.barber && R.barber.canvas, R.grannar && R.grannar.c && R.grannar.c.canvas,
      ...(R.grannar ? GRANN().dukar() : []),
      ...(R.bilar || []).map((b) => b.bild), ...((R.himlen && R.himlen.moln) || []).map((m) => m.bild)] : []);
    // (scenen i fönstrets punkter: F.k punkter per enhet i världen, passa)
    const duk = (cls, r, px) => `<canvas class="${cls}" width="${Math.max(1, Math.round(r.w * px))}" height="${Math.max(1, Math.round(r.h * px))}" style="left:${r1((r.x - F.W.x) * F.k)}px; top:${r1((r.y - F.W.y) * F.k)}px; width:${r1(r.w * F.k)}px; height:${r1(r.h * F.k)}px"></canvas>`;

    function rita() {
      const a = (el.clientWidth || innerWidth) / (el.clientHeight || innerHeight);
      const V = vy(a);
      const v = window.Vader ? Vader.nu() : null;
      if (!v || !U()) return;
      const L = ljuset(v);
      // (och dukarnas bildpunkter, i steg om en åttondel: storleken på skärmen, tathet)
      const px = tathet(V);
      const s = `${sig(V, v, L, o)},${Math.round(px * 8)}`;
      const W = vida(V);
      const hb = husBild(W, V, v, L, px, o);
      if (s === F.sig) {
        // (grannarna följer klockan och ljuset ändå: någon tänder, någon går och lägger sig)
        const g = F.ro && F.ro.grannar;
        if (g) g.S = GRANN().bygg(F.W, v, L, gataMatt(), FONSTREN) || g.S;
        return;
      }
      // (storleken, snön eller pyntet har ändrats: det som visas står kvar tills huset har lagts ihop)
      if (!hb && F.ro && HUS.pa) return;
      F.sig = s;
      // (V fönstret som det står från början, W hela gatan som ritas: scenen är så bred, och kameran flyttas i den)
      const varX = F.V ? synX() - F.V.x : 0;
      F.V = V;
      F.W = W;
      F.k = Math.max((el.clientWidth || innerWidth) / V.w, (el.clientHeight || innerHeight) / V.h);
      drag.till(V.x + varX);
      const defs = `<defs><filter id="rf-mjuk" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4"/></filter><filter id="rf-neon-b" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
        <clipPath id="rf-glas-k"><rect x="${FON.x}" y="${FON.y}" width="${FON.w}" height="${FON.h}"/><rect x="${DORR.x}" y="${DORR.y}" width="${DORR.w}" height="${DORR.h}"/></clipPath>
        <clipPath id="rf-hal"><path clip-rule="evenodd" d="M${VARLD.x0} ${VARLD.y0} H${VARLD.x1} V${VARLD.y1} H${VARLD.x0} Z M${FON.x} ${FON.y} h${FON.w} v${FON.h} h${-FON.w} Z M${DORR.x} ${DORR.y} h${DORR.w} v${DORR.h} h${-DORR.w} Z"/></clipPath></defs>`;
      const glasX = FON.x - W.x;
      const glasY = FON.y - V.y;
      // (gängets bildpunkter: fönstrets storlek på skärmen, högst 1400 på bredden; i telefonen GANG_LATT per px)
      const k = Math.min(innerWidth / V.w, innerHeight / V.h);
      const pr = LATT ? GANG_LATT : Math.min(2, devicePixelRatio || 1);
      const dw = Math.round(Math.min(1400, FON.w * k * pr));
      F.glasPx = { w: dw, h: Math.round(dw * FON.h / FON.w) };
      const gamla = dukarna(F.ro);
      // det som rör sig: vad, var och hur (inget med prefers-reduced-motion, utom stången som står still)
      const lugn = calm();
      // (går gatan att dra är himlens duk så bred som fönstret, och ställs där man ser, som den framför: rorelse)
      const bred = W.w > V.w;
      const bakX = bred ? W.x : Math.max(V.x, HORN - 520);
      const bakR = { x: bakX, y: V.y, w: bred ? V.w : V.x + V.w - bakX, h: HOR + 60 - V.y };
      const himlen = !lugn && bakR.w > 0 ? himmelsliv(W, v, L, px) : null;
      const barberR = BARBER.x + BARBER.w > W.x && BARBER.x < W.x + W.w ? BARBER : null;
      // (pyntets dukar: som de andra, men högst 1400 bildpunkter på fönstrets bredd)
      const pyntPx = Math.min(px, 1400 / FON.w);
      const pyntBild = pyntBilder(L, pyntPx);
      // (grannarnas duk: över alla fönster som finns i scenen, högst GRANN_PX bildpunkter)
      const grannS = GRANN() ? GRANN().bygg(W, v, L, gataMatt(), FONSTREN) : null;
      const grannPx = grannS ? Math.min(px, Math.sqrt(GRANN_PX / (grannS.R.w * grannS.R.h))) : 0;
      const R = {
        px, V, L, bakR, himlen, bred,
        grannar: grannS ? { S: grannS, r: grannS.R, px: grannPx, c: null } : null,
        // (den del som syns just nu: rorelse)
        syn: { x: V.x, y: V.y, w: V.w, h: V.h },
        folk: lugn ? null : folket(W, v, L),
        stanna: lugn ? null : stannar(W, v, L),
        bilar: lugn ? [] : bilarna(v, L, px),
        gata: lugn || !GATA() ? null : GATA().trafik(v, L, gataMatt()),
        liv: lugn || !LIV() ? null : LIV().liv(W, v, L, livMatt()),
        N: lugn ? null : nederbord(V, v),
        // (ljuset där regnet faller, på kvällen: ljusKarta)
        K: !lugn && (v.fall === 'regn' || v.fall === 'blandat') && L.dag < 0.95 ? ljusKarta(W, L, inne(o, L)) : null,
        vat: (L.wet || v.blott) && !v.snotackt,
        A: 1,
        dimma: L.dimma > 0.05 ? { c: mix('#2a2622', '#aeb3b6', L.dag), a: 0.32 * L.dimma } : null,
        spegelA: 0.14 + 0.1 * (1 - L.dag),
        tom: false,
      };
      // Det som står still är en SVG mellan varje duk (fyra i stället för nio), i fönstrets storlek: förut
      // var de i världens mått och förminskades (i en telefon på höjden till 0,45), och Safari ritar ett lager
      // i dess egen storlek gånger pixeltätheten, så att varje lager tog fem gånger så mycket minne som det
      // syns (ungefär 50 MB i stället för 10 i en iPhone).
      const sk = F.k;
      const pyntDukar = pyntBild.map((b, i) => (b ? duk('rf-pynt', i ? DORR : FON, pyntPx) : '')).join('');
      const framfor = hb ? portLjus(L) + rorVatten(v, L) + texten(v, L, false) : `<g clip-path="url(#rf-hal)">${huset(W, v, L, o)}</g>${bron(W, v, L)}${marken(W, v, L)}${GATA() ? GATA().mark(W, v, L, gataMatt()) : ''}${texten(v, L)}` +
        (julUte(o) ? girlangen(v, L) + granen(v, L) : '');
      let over = null;
      if (F.byts) {
        F.byts = false;
        over = scen.cloneNode(false);
        over.classList.add('rf-over');
        over.append(...scen.childNodes);
        kam.append(over);
      }
      scen.style.transform = '';
      scen.style.width = `${r1(W.w * sk)}px`;
      scen.style.height = `${r1(V.h * sk)}px`;
      scen.innerHTML =
        svg(W, defs + himmel(W, v, L)) +
        (himlen ? duk('rf-bak', bakR, px) : '') +
        svg(W, defs + bortom(W, v, L) + rummet(v, L, o)) +
        // (här står gängets duk, glas; högtidspyntet mellan neonen och glaset, bara när det finns: annars ett lager mindre)
        (pyntDukar
          ? svg(W, `${defs}${iFonstret(v, L, o)}${neonSkylt()}`, 'rf-fonster') + pyntDukar + svg(W, `${defs}${glaset(v, L, o, Boolean(hb))}${framfor}`)
          : svg(W, `${defs}${iFonstret(v, L, o)}${neonSkylt()}${glaset(v, L, o, Boolean(hb))}${framfor}`, 'rf-fonster')) +
        (hb ? '<i class="rf-hus"></i>' : '') +
        (barberR ? duk('rf-barber', barberR, px) : '') +
        (bred ? affarHtml() : '') +
        stallHtml(stallet(v, L, o)) +
        portHtml() +
        svg(W, kvallsljus(W, v, L, o, Boolean(hb))) +
        // (över kvällens mörker, så att det lyser i fönstren, men bakom dimman, regnet och snön)
        (grannS ? duk('rf-grannar', grannS.R, grannPx) : '') +
        (L.dimma > 0.05 ? `<div class="rf-lager rf-dimma" style="background:${mix('#2a2622', '#aeb3b6', L.dag)}; opacity:${r1(0.32 * L.dimma)}"></div>` : '') +
        duk('rf-fram', { x: W.x, y: V.y, w: V.w, h: V.h }, px);
      if (hb) scen.querySelector('.rf-hus').replaceWith(hb);
      F.glasR = { x: r1(glasX * sk), y: r1(glasY * sk), w: r1(FON.w * sk), h: r1(FON.h * sk) };
      placera();
      // (och kameran vid stället igen, om den står där: stället kan ha flyttat sig i en ny vy)
      if (F.nara) kamera(false);
      // (getContext ger null när telefonen inte har mer minne till dukar: då står det som skulle ha ritats
      // där still och resten rör sig ändå – förut kastade det ett fel, och fasaden stod som en fast bild eller
      // gick inte att klicka bort)
      R.fram = scen.querySelector('.rf-fram').getContext('2d');
      R.bak = himlen ? scen.querySelector('.rf-bak').getContext('2d') : null;
      R.barber = barberR ? scen.querySelector('.rf-barber').getContext('2d') : null;
      if (R.grannar) R.grannar.c = scen.querySelector('.rf-grannar').getContext('2d');
      F.ro = R;
      if (F.nara) naraDuk(true, false);
      F.sedelHtml = '';
      sedeln();
      pynt(pyntBild);
      // (en fast bild: allt som rör sig står på samma tid)
      if (o.still != null) for (const an of el.getAnimations({ subtree: true })) { an.pause(); an.currentTime = o.still * 1000; }
      if (over) {
        setTimeout(() => {
          for (const c of gamla) slapp(c);
          over.remove();
        }, 450);
      } else for (const c of gamla) slapp(c);
      F.neon = null;
      el.classList.toggle('dras', bred);
      passa();
      gang();
      rorelse(true);
    }
    // Ett nytt hus är färdigt (husBild): det läggs där det gamla låg. Första gången, om det inte hann bli klart i förväg,
    // tonas det gamla huset bort medan det nya redan står där (over: allt det gamla, i en egen scen ovanpå).
    HUS.klar = () => {
      if (!el.isConnected) return;
      const visat = scen.querySelector('canvas.rf-hus');
      if (HUS.c && visat && visat !== HUS.c && visat.width === HUS.c.width && visat.height === HUS.c.height) visat.replaceWith(HUS.c);
      else {
        F.byts = Boolean(F.ro) && !visat && Boolean(HUS.c) && !calm();
        F.sig = '';
      }
      if (!F.vila) rita();
    };
    // Porten till gymmet: ytan som tar emot klicket (gymmet i rum.js), med skylten.
    function portHtml() {
      const q = PORT.knapp;
      const k = F.k;
      return `<i class="rf-port-knapp" role="button" tabindex="0" aria-label="AK Tretton" style="left:${r1((q.x - F.W.x) * k)}px; top:${r1((q.y - F.W.y) * k)}px; width:${r1(q.w * k)}px; height:${r1(q.h * k)}px"></i>`;
    }
    // Affären: handen pekar där (.rf-affar i rum-fasad.css), och tar tag över resten av gatan.
    function affarHtml() {
      const k = F.k;
      const [x0, x1] = [SKYLT.x, DORR.x + DORR.w + KARM + 8];
      return `<i class="rf-affar" style="left:${r1((x0 - F.W.x) * k)}px; top:${r1((SKYLT.y - F.W.y) * k)}px; width:${r1((x1 - x0) * k)}px; height:${r1((MARK - SKYLT.y) * k)}px"></i>`;
    }
    // Löpsedelsstället (stallet): ramen och benen i två SVG i ställets egen ruta, och sedeln emellan, i scenens
    // punkter. Sedeln läggs i av sedeln, när den finns.
    // Ramen och benen tar emot klicket (rf-stall-knapp, nara), inte skuggan bredvid.
    function stallHtml(st) {
      const { S, bak, fram, vb } = st;
      F.stall = S;
      const k = F.k;
      const box = S.box;
      const lag = (inner, cls) => `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">${inner}</svg>`;
      return `<div class="rf-stall tom" aria-hidden="true" style="left:${r1((box.x - F.W.x) * k)}px; top:${r1((box.y - F.W.y) * k)}px; width:${r1(box.w * k)}px; height:${r1(box.h * k)}px; --ljus:${st.ljus}">` +
        lag(bak, 'rf-stall-bak') +
        `<span class="rf-stall-sedel" style="left:${r1((S.rx + S.b - box.x) * k)}px; top:${r1((S.ry + S.b - box.y) * k)}px; transform:scale(${(S.pw * k / 100).toFixed(4)})"></span>` +
        lag(fram, 'rf-stall-fram') +
        `<i class="rf-stall-knapp" style="left:${r1((S.rx - box.x) * k)}px; top:${r1((S.ry - box.y) * k)}px; width:${r1(S.rw * k)}px; height:${r1((S.y0 - S.ry) * k)}px"></i></div>`;
    }
    // ---------- att dra gatan åt sidorna ----------
    //
    // Fönstret visar bara en bit av gatan, och med musen tar man tag i den och drar fram resten (2026-12-31, användarens
    // önskemål: "att man kan dra skärmen åt sidorna med musen"). Gatan följer handen, glider vidare om man släpper i
    // farten och tar mjukt emot där den tar slut (DRA). Det som står still ligger färdigt i scenen, som är så bred som
    // det går att dra (vida), och kameran flyttas i hela bildpunkter; det som rör sig ritas i dukar som bara är så
    // breda som fönstret och ställs där man ser (rorelse). Ett tryck utan att dra är ett klick som förut.
    //   px() hur långt in i scenen fönstrets vänsterkant står, i px; till(x) ställer den i x i världen; steg(ms) en
    //   bildruta av glidningen; ut() slutar lyssna
    const TRO = 5; // så många px innan det är ett drag och inte ett klick
    const TAU = 0.325; // så fort farten avtar, i sekunder
    const drag = (() => {
      let x = 0; // fönstrets vänsterkant i världen
      let g = 0; // farten, enheter i sekunden
      let ned = null;
      let drog = false;
      let sist = 0;
      const tag = el.lastChild;
      const inom = (q) => Math.min(Math.max(F.V.x + F.V.w, DRA.x1) - F.V.w, Math.max(Math.min(F.V.x, DRA.x0), q));
      const gar = () => Boolean(F.W && F.W.w > F.V.w && !F.nara && !F.kamA && !F.vila);
      // (förbi slutet följer den med allt trögare)
      const mot = (q) => { const i = inom(q); const ut = q - i; return i + Math.sign(ut) * DRA.MJUK * (1 - Math.exp(-Math.abs(ut) / (3 * DRA.MJUK))); };
      const tatt = () => Math.max(1, devicePixelRatio || 1);
      const px = () => (F.W ? Math.round((x - F.W.x) * F.k * tatt()) / tatt() : 0);
      let satt = null;
      const visa = () => {
        if (F.nara || satt === px()) return;
        satt = px();
        kam.style.transform = hemT();
      };
      // (utan glidning ritas inget av sig självt: då följer allt handen direkt)
      const genast = () => { if (calm() || o.still != null) { visa(); rorelse(); dorren(); } };
      function ner(e) {
        drog = false;
        if (!e.isPrimary || e.button || !gar()) return;
        // (ett tryck medan den glider stannar den)
        if (g) { g = 0; drog = true; }
        ned = { id: e.pointerId, x0: e.clientX, y0: e.clientY, fran: x, drar: false, spar: [] };
      }
      function flytta(e) {
        if (!ned || e.pointerId !== ned.id) return;
        // (knappen släpptes utanför fönstret)
        if (e.pointerType === 'mouse' && !(e.buttons & 1)) { upp(e); return; }
        const dx = e.clientX - ned.x0;
        if (!ned.drar) {
          if (Math.abs(dx) < TRO || Math.abs(dx) < Math.abs(e.clientY - ned.y0)) return;
          ned.drar = true;
          drog = true;
          tag.classList.add('drar');
          try { el.setPointerCapture(ned.id); } catch (err) { /* den hann släppas */ }
        }
        x = mot(ned.fran - dx / F.k);
        ned.spar.push([e.timeStamp, x]);
        while (ned.spar.length > 2 && e.timeStamp - ned.spar[0][0] > 90) ned.spar.shift();
        genast();
      }
      function upp(e) {
        if (!ned || e.pointerId !== ned.id) return;
        const { drar, spar } = ned;
        ned = null;
        if (!drar) return;
        tag.classList.remove('drar');
        const [a, b] = [spar[0], spar[spar.length - 1]];
        if (calm() || o.still != null) x = inom(x);
        else if (e.type === 'pointerup' && a && b[0] - a[0] > 8 && e.timeStamp - b[0] < 60) g = Math.max(-4000, Math.min(4000, ((b[1] - a[1]) / (b[0] - a[0])) * 1000));
        genast();
      }
      // (klicket efter ett drag är inget klick på det som råkar vara under handen)
      const klick = (e) => { if (drog && e.detail) { drog = false; e.stopImmediatePropagation(); e.preventDefault(); } };
      if (MUS) for (const [n, f] of [['pointerdown', ner], ['pointermove', flytta], ['pointerup', upp], ['pointercancel', upp], ['click', klick]]) el.addEventListener(n, f, true);
      return {
        px,
        x: () => x,
        till(q) { ned = null; g = 0; tag.classList.remove('drar'); x = inom(q); visa(); },
        stanna() { ned = null; g = 0; tag.classList.remove('drar'); if (F.V) x = inom(x); },
        steg(ms) {
          const dt = Math.min(0.05, Math.max(0, (ms - sist) / 1000));
          sist = ms;
          if (!gar()) return;
          if (!ned || !ned.drar) {
            const i = inom(x);
            if (x !== i) {
              // (tillbaka till slutet av gatan, utan att gunga)
              const w = 12;
              const e = x - i;
              const a = g + w * e;
              const k = Math.exp(-w * dt);
              x = i + (e + a * dt) * k;
              g = (g - w * a * dt) * k;
              if (Math.abs(x - i) < 0.3 && Math.abs(g) < 4) { x = i; g = 0; dorren(); }
            } else if (g) {
              const k = Math.exp(-dt / TAU);
              x += g * TAU * (1 - k);
              g *= k;
              if (Math.abs(g) < 4) { g = 0; dorren(); }
            }
          }
          visa();
        },
      };
    })();
    // var fönstret står i världen just nu, i hela bildpunkter
    function synX() { return F.W.x + drag.px() / F.k; }
    // (translate3d: ett eget lager, så att det som står still inte ritas om när det flyttas)
    function hemT() { return F.W && F.W.w > F.V.w ? `translate3d(${-drag.px()}px, 0, 0)` : ''; }

    // ---------- närbilden av löpsedeln ----------
    //
    // Ett klick på löpsedelsstället och kameran går fram till det, som till affischerna inne (sak i rum.js): samma
    // gata på närmare håll, stället står kvar där det står, och ramen fyller det mesta av höjden mellan namnet och
    // foten, så att rubriken och det lilla trycket går att läsa. Bilarna och regnet går kameran förbi: det framför
    // (.rf-fram) tonar bort och ritas inte medan den står där, och inte heller himlen och stången, som inte syns
    // därifrån. De som går förbi går närmare väggen, mellan kameran och sedeln, och skymmer den när de passerar
    // (2026-12-30, användarens önskemål: "så att de gående ibland hamnar framför affischen": naraDuk). Sedeln får mer
    // ljus på kvällen, som affischerna inne (.nara i rum-fasad.css). Ett klick var som helst, Esc eller Tillbaka går tillbaka till hela fasaden (fasadSedel i rum.js). Förstoringen ändras lika
    // många procent i varje steg, som kamerans väg till tv:n (zoomVag i rum.js). glid: med rörelse (annars genast).
    //   nara() står den vid stället, nara(pa, glid) dit eller tillbaka; sant om den går dit
    const NARA = { topp: 64, fot: 64, h: 0.94, b: 0.9, ms: 600, steg: 24, tat: 0.4 };
    function kamMal() {
      const S = F.stall;
      if (!S || !F.V) return null;
      const W = el.clientWidth || innerWidth;
      const H = el.clientHeight || innerHeight;
      const k = Math.max(W / F.V.w, H / F.V.h) || F.k;
      const x = (S.rx - F.W.x) * k;
      const y = (S.ry - F.W.y) * k;
      const w = S.rw * k;
      const h = S.rh * k;
      const hojd = H - NARA.topp - NARA.fot;
      const z = Math.min((W * NARA.b) / w, (hojd * NARA.h) / h);
      return { dx: W / 2 - z * (x + w / 2), dy: NARA.topp + hojd / 2 - z * (y + h / 2), z, k, W, H };
    }
    const kamT = (m) => `translate(${r1(m.dx)}px, ${r1(m.dy)}px) scale(${+m.z.toFixed(5)})`;
    // där kameran är just nu, också mitt i en glidning
    function kamNu() {
      const n = /matrix\(([^)]+)\)/.exec(getComputedStyle(kam).transform);
      if (!n) return { dx: 0, dy: 0, z: 1 };
      const v = n[1].split(',').map(Number);
      return { dx: v[4], dy: v[5], z: v[0] };
    }
    function kamVag(a, b) {
      const lz = Math.log(b.z / a.z);
      const rak = Math.abs(a.z - b.z) < 1e-3;
      const k = [];
      for (let i = 0; i <= NARA.steg; i++) {
        const s = i / NARA.steg;
        const z = i === NARA.steg ? b.z : a.z * Math.exp(lz * s);
        const u = rak ? s : (a.z - z) / (a.z - b.z);
        k.push({ offset: s, transform: kamT({ dx: a.dx + (b.dx - a.dx) * u, dy: a.dy + (b.dy - a.dy) * u, z }) });
      }
      return k;
    }
    // kameran dit den ska stå (vid stället eller hemma), med glidning eller genast
    function kamera(glid) {
      const mal = F.nara ? kamMal() : null;
      const fran = glid ? kamNu() : null;
      if (F.kamA) F.kamA.cancel();
      F.kamA = null;
      const hem = { dx: -drag.px(), dy: 0, z: 1 };
      kam.style.transform = mal ? kamT(mal) : hemT();
      if (!glid) return;
      const a = (F.kamA = kam.animate(kamVag(fran, mal || hem), { duration: NARA.ms, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }));
      a.finished.then(() => { if (F.kamA === a) F.kamA = null; }, () => {});
    }
    // Duken för dem som går förbi medan kameran står vid sedeln (ritaNara): den del av fasaden som syns därifrån. Den
    // finns bara så länge, och har få bildpunkter (NARA.tat per punkt på skärmen): de är ändå ur fokus. Tonar fram när
    // det andra framför tonar bort, och tvärtom.
    function naraDuk(pa, glid) {
      const R = F.ro;
      if (!R) return;
      const g = R.nara;
      const ton = (n, a, b) => n.animate([{ opacity: a }, { opacity: b }], { duration: 350, easing: 'ease', fill: 'both' });
      const bort = () => {
        g.c.canvas.remove();
        slapp(g.c.canvas);
        slapp(g.skiss.canvas);
        if (R.nara === g) R.nara = null;
      };
      if (!pa) {
        if (!g) return;
        if (glid) ton(g.c.canvas, 1, 0).finished.then(bort, () => {});
        else bort();
        return;
      }
      const m = R.folk ? kamMal() : null;
      if (g) bort();
      if (!m) return;
      const e = m.z * m.k;
      // (lite utanför bilden: där duken slutar blir oskärpan genomskinlig)
      const u = 5;
      const r = { x: F.W.x - m.dx / e - u, y: F.W.y - m.dy / e - u, w: m.W / e + 2 * u, h: m.H / e + 2 * u };
      const px = e * NARA.tat;
      scen.insertAdjacentHTML('beforeend', duk('rf-nara', r, px));
      const c = scen.lastElementChild.getContext('2d');
      const s = document.createElement('canvas');
      s.width = scen.lastElementChild.width;
      s.height = scen.lastElementChild.height;
      const skiss = s.getContext('2d');
      if (!c || !skiss) return;
      R.nara = { c, skiss, r, px, tom: true };
      if (glid) ton(c.canvas, 0, 1);
    }
    function nara(pa, glid = !calm() && o.still == null) {
      if (pa === undefined) return F.nara;
      pa = Boolean(pa);
      if (pa === F.nara || (pa && !kamMal())) return F.nara;
      drag.stanna();
      F.nara = pa;
      clearTimeout(F.naraT);
      el.classList.toggle('nara', pa);
      if (!pa) {
        // (det framför ritas genast igen, innan det tonar fram)
        F.framme = false;
        rorelse(true);
      }
      naraDuk(pa, glid);
      if (pa) rorelse(true);
      kamera(glid);
      // framme: det framför, himlen och stången vilar
      if (pa) F.naraT = setTimeout(() => { if (F.nara) F.framme = true; }, glid ? NARA.ms + 50 : 0);
      return F.nara;
    }
    // Veckans löpsedel i stället (o.sedel: den som rummet har ritat, rum-affischer.js), kopierad när den har ändrats
    // (rubriken, numret, slitaget). Innan rummets saker är ritade finns ingen: då står stället undan och det
    // försöker igen strax.
    const ETIKETT = el.getAttribute('aria-label');
    function sedeln() {
      clearTimeout(F.sedelT);
      const plats = scen.querySelector('.rf-stall-sedel');
      if (!plats) return;
      const s = o.sedel ? o.sedel() : null;
      if (!s || !s.childElementCount) {
        if (o.sedel && el.isConnected) F.sedelT = setTimeout(sedeln, 2500);
        return;
      }
      const html = s.outerHTML;
      if (html === F.sedelHtml) return;
      F.sedelHtml = html;
      plats.innerHTML = `${html}<i class="rf-stall-ljus"></i>`;
      plats.parentNode.classList.remove('tom');
      el.setAttribute('aria-label', `${ETIKETT}. På trottoaren står ${s.title || 'Helgarderats löpsedel'}`);
    }
    // Högtidspyntet i skyltfönstret och på dörren, så som det hänger inne (o.pynt, pyntUtifran i
    // rum-inredning.js): bilderna tas fram innan scenen byggs (rita), så att dukarna och lagret de kräver bara
    // finns när det finns pynt, och ritas en gång på var sin duk framför neonen och bakom glaset, så att
    // speglingen, imman och dropparna ligger över det. Innan rummets 3D-delar är klara finns inget pynt.
    function pyntBilder(L, px) {
      return [['pyntF', FON], ['pyntP', DORR]].map(([namn, r]) => {
        if (!o.pynt) return null;
        try {
          return o.pynt(namn, { w: Math.max(1, Math.round(r.w * px)), h: Math.max(1, Math.round(r.h * px)), dag: L.dag }) || null;
        } catch (err) { return null; /* utan pyntet: glaset som vanligt */ }
      });
    }
    function pynt(bilder) {
      const dukar = scen.querySelectorAll('.rf-pynt');
      let j = 0;
      for (const bild of bilder) {
        if (!bild || !dukar[j]) continue;
        const g = dukar[j++].getContext('2d');
        if (g) g.drawImage(bild, 0, 0);
      }
    }
    // Gängets duk i skyltfönstret (glas i rum.js): rummet lånar ut den medan det inte syns, och den står där
    // gänget syns genom glaset, bakom neonen och glaset. Förut ritades glaset i rummets duk och kopierades
    // hit efter varje bild, ett arbete på grafikkortet som bara fanns ute; nu visar duken själv det som
    // ritas i den, som inne. Den följer med när scenen byggs om (placera). null: rummet tar tillbaka den.
    function glas(c) {
      const g = F.gl;
      F.gl = c || null;
      if (g && g !== F.gl) {
        g.classList.remove('rf-gang');
        g.remove();
      }
      placera();
      if (!F.gl) return;
      gang();
      // (den kommer när rummet bakom har dolts, och tonar fram)
      if (F.gl !== g && !calm() && o.still == null && F.gl.animate) F.gl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
    }
    function placera() {
      const c = F.gl;
      const r = F.glasR;
      if (!c || !r) return;
      c.classList.add('rf-gang');
      Object.assign(c.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      const fore = scen.querySelector('.rf-fonster');
      if (c.parentNode !== scen || c.nextSibling !== fore) scen.insertBefore(c, fore);
    }
    // Scenen täcker fönstret: den byggs i fönstrets storlek (F.k), och när storleken ändras skalas den om så
    // länge, tills den byggs om (storlek). Och dörrens mitt i fönstret, dit man går in och ut.
    function passa() {
      if (!F.V) return;
      const k = Math.max(el.clientWidth / F.V.w, el.clientHeight / F.V.h) || F.k;
      const sk = k / F.k;
      scen.style.transform = Math.abs(sk - 1) < 1e-3 ? '' : `scale(${sk})`;
      if (!F.nara && F.W.w > F.V.w) kam.style.transform = Math.abs(sk - 1) < 1e-3 ? hemT() : `translate3d(${r1(-drag.px() * sk)}px, 0, 0)`;
      dorren(k);
    }
    // Dörrens mitt i fönstret, dit man går in och ut: är den dragen ur bild, kanten åt det hållet.
    const iFonster = (x) => r1(Math.min(el.clientWidth || innerWidth, Math.max(0, x)));
    function dorren(k = F.k) {
      if (!F.V) return;
      el.style.setProperty('--dorr-x', `${iFonster((DORR.x + DORR.w / 2 - synX()) * k)}px`);
      el.style.setProperty('--dorr-y', `${r1((DORR.y + DORR.h * 0.45 - F.V.y) * k)}px`);
    }
    // Gänget i fönstret och neonen: lika ofta som gänget ritas inne (o.takt, efter vad enheten hinner med),
    // men glesare om en bild av gänget tar mer än en fjärdedel av tiden (GANG_ANDEL; F.tider: de senaste,
    // och mitten av dem räknas), så att regnet och de som går förbi inte hackar för gängets skull i en svag
    // telefon eller dator. Gänget ritas direkt efter bildrutan (efter), som inne (efterBild i rum.js): då
    // har det hela tiden till nästa, och det som ritas i bildrutan väntar inte. En gång i en stillbild.
    // Förut ritades hela gängets duk några gånger i sekunden, och då hackade gänget fram; nu ritas bara
    // glaset (utifran i rum-3d.js). Utan duk i fönstret (glas) ritas inget.
    const GANG_ANDEL = 0.25;
    function gangDags(ms) {
      const takt = (o.takt && o.takt()) || (LATT ? 20 : 30);
      const tid = F.tider.length ? [...F.tider].sort((a, b) => a - b)[F.tider.length >> 1] : 0;
      return ms - F.sist >= Math.max(1000 / takt - 4, tid / GANG_ANDEL);
    }
    const efter = new MessageChannel();
    efter.port1.onmessage = () => {
      F.vantar = false;
      if (el.isConnected) gang();
    };
    function gang() {
      const ms = performance.now();
      if (F.gl && F.glasPx && o.gang) o.gang(F.glasPx);
      F.tider.push(performance.now() - ms);
      if (F.tider.length > 9) F.tider.shift();
      const on = o.neon ? o.neon() !== false : true;
      if (on !== F.neon) {
        F.neon = on;
        el.classList.toggle('neon-av', !on);
      }
    }
    // Det som rör sig, i sin takt: det framför och himlen när något fort syns högst TAKT gånger i sekunden,
    // molnen ensamma 8 och stången 15; nu: genast (allt har ritats om). En fast bild på o.still.
    function rorelse(nu = false) {
      const R = F.ro;
      if (!R || F.vila) return;
      const ms = performance.now();
      const t = o.still != null ? o.still : ms / 1000;
      // (vid löpsedelsstället, nara: inget av det syns)
      const dags = (sist, fps) => !F.framme && (nu || ms - (sist || 0) >= 1000 / fps - 4);
      // (dras gatan ritas det som är så brett som fönstret i varje bildruta, och ställs där man ser: stall)
      const p = R.bred ? drag.px() : 0;
      if (R.bred) R.syn.x = F.W.x + p / F.k;
      const stall = (c) => { if (R.bred) c.canvas.style.transform = `translate3d(${p}px, 0, 0)`; };
      if (R.fram && dags(R.sFram, R.pFram !== p ? 60 : R.fortGata ? TAKT_GATA : TAKT)) {
        R.sFram = ms;
        R.pFram = p;
        stall(R.fram);
        ritaFram(R, t);
      }
      // (de som går förbi löpsedeln: nära går de fort över bilden)
      if (R.nara && (nu || ms - (R.nara.sist || 0) >= 1000 / 60 - 4)) {
        R.nara.sist = ms;
        ritaNara(R, t);
      }
      // (himlen syns bara bortom husets hörn)
      if (R.bak && (!R.bred || R.syn.x + R.syn.w > HORN - 60) && dags(R.sBak, R.pBak !== p ? 60 : R.fort ? TAKT : 8)) {
        R.sBak = ms;
        R.pBak = p;
        const c = R.bak;
        stall(c);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, c.canvas.width, c.canvas.height);
        c.setTransform(R.px, 0, 0, R.px, -(R.bred ? R.syn.x : R.bakR.x) * R.px, -R.bakR.y * R.px);
        R.fort = ritaHimmel(c, R.himlen, R.syn, t);
      }
      if (R.barber && dags(R.sBarber, 15)) {
        R.sBarber = ms;
        const c = R.barber;
        c.setTransform(R.px, 0, 0, R.px, -BARBER.x * R.px, -BARBER.y * R.px);
        ritaBarber(c, calm() ? 0 : t);
      }
      // (grannarna: med prefers-reduced-motion står de still, som i en fast bild)
      if (R.grannar && R.grannar.c && dags(R.sGrannar, TAKT)) {
        R.sGrannar = ms;
        const g = R.grannar;
        const still = o.still != null || calm();
        g.c.setTransform(g.px, 0, 0, g.px, -g.r.x * g.px, -g.r.y * g.px);
        GRANN().rita(g.c, g.S, t, o.still != null ? t : t + DYGN0, (t) => (R.gar || deSomGar(R, t)).map(([f, , x]) => [x, f.dir]), { still, nu, syn: R.bred ? R.syn : null });
      }
    }
    function loop() {
      cancelAnimationFrame(F.raf);
      if (calm() || o.still != null) return;
      const tick = (ms) => {
        if (!el.isConnected) return;
        // (nästa bildruta först: ett fel i en bild får inte stoppa allt som rör sig för gott)
        F.raf = requestAnimationFrame(tick);
        // (F.sist: bildrutan som gänget ritades efter)
        if (!F.vantar && gangDags(ms)) {
          F.sist = ms;
          F.vantar = true;
          efter.port2.postMessage(0);
        }
        drag.steg(ms);
        rorelse();
      };
      F.raf = requestAnimationFrame(tick);
    }
    // vädret och ljuset ändras: ritas om när de har ändrats (sig), en gång i minuten
    // (och löpsedeln i stället, om den har ändrats)
    const T = setInterval(() => {
      if (!el.isConnected || F.vila) return;
      rita();
      sedeln();
    }, 60e3);
    // Storleken ändras (telefonen vrids, adressfältet glider in eller ut): scenen skalas om genast så att
    // den täcker fönstret (passa), och byggs om först när storleken har stått still en stund, och bara om
    // vyn eller dukarnas bildpunkter har ändrats (sig). Förut byggdes allt om – alla lager och dukar – vid
    // varje resize, och i en telefon kommer de en per bildruta medan adressfältet glider: 60 i rad tog
    // ungefär 600 MB mer minne (som iPhone i Chromium), och sidan kraschade.
    let storlekT = 0;
    const storlek = () => {
      passa();
      if (F.nara) kamera(false);
      clearTimeout(storlekT);
      storlekT = setTimeout(() => {
        if (!el.isConnected || F.vila) return;
        rita();
        if (F.nara) naraDuk(true, false);
      }, 300);
    };
    addEventListener('resize', storlek);
    // (ett fel när scenen byggs får inte lämna kvar en fasad som inte går att klicka bort: rum.js sätter
    // klicket och Esc först när bygg har kommit tillbaka)
    try {
      rita();
    } catch (err) {
      console.error(err);
    }
    loop();
    return {
      el,
      ny: () => { F.sig = ''; rita(); },
      glas,
      nara,
      // (medan man är i gymmet, gymmet i rum.js: fasaden syns inte och ritas inte, och är som den var när man kommer ut)
      vila(pa) {
        F.vila = Boolean(pa);
        el.classList.toggle('rf-vilar', F.vila);
        // (lagren och dukarna släpps så länge, för telefonens minne, och byggs igen medan det är mörkt)
        if (F.vila) {
          for (const c of dukarna(F.ro)) slapp(c);
          F.ro = null;
          scen.innerHTML = '';
        } else {
          F.sig = '';
          rita();
        }
      },
      // portens mitt i fönstret, dit man går in
      port: () => ({ x: iFonster((PORT.knapp.x + PORT.knapp.w / 2 - synX()) * F.k), y: (PORT.knapp.y + PORT.knapp.h * 0.62 - F.V.y) * F.k }),
      ut() {
        HUS.klar = null;
        cancelAnimationFrame(F.raf);
        clearInterval(T);
        clearTimeout(storlekT);
        clearTimeout(F.sedelT);
        clearTimeout(F.naraT);
        removeEventListener('resize', storlek);
        el.remove();
        for (const c of dukarna(F.ro)) slapp(c);
        F.ro = null;
        // (gängets duk är rummets: rum.js ställer tillbaka den, glas)
        F.gl = null;
      },
    };
  }

  // ---------- samma människor i andra vyer ----------
  //
  // Bron bakom Hasse Backe (gangare i rum-hasse-ute.js) har samma människor som trottoaren framför affären: ett
  // sällskap lottat som här (vemGar och sallskap, efter klockan, dagen och vädret, i samma kläder), var och en med sina
  // delar (figurDelar), sin längd mot en vuxen (k), sitt sätt att gå (st) och sin plats i sällskapet (dx, cm framåt).
  // Den andra vyn ritar var och en i en ställning åt gången (folkRita: p är var i gångens varv, fötterna i 0, vänd åt
  // höger och i centimeter; z hur mörk, MORK).
  function folkNytt(R, v, L) {
    const T = U().trafik.nu(v);
    const W = vadret(v, L);
    const sk = livet(sallskap(R, VEM || vemGar(R, T, W, v), v, L, W.halt ? { ...W, halkar: R() < 0.65 } : W), W, v);
    // (de bortersta först: ddm, m närmare en)
    return folkAv(sk.vem, L);
  }
  // (ett sällskap som redan är lottat, folket.kommer: samma människor som går förbi affären)
  // (fram och bak: hur långt figuren med det den har med sig når framåt och bakåt, cm i sin egen storlek)
  function folkAv(vem, L) {
    return vem.map((m) => ({ D: figurDelar(m.o, L), k: m.k || m.o.h || 1, st: m.st, dx: m.dx || 0, ddm: m.ddm || 0, fram: m.o.cykel ? 115 : m.o.hund ? hundUt(m.o) : 100, bak: m.o.cykel ? 70 : 100 })).sort((p, q) => p.ddm - q.ddm);
  }
  function folkRita(c, m, p, A = 1, z = 0) {
    ritaDelar(c, m.D, stalln(p, m.st), A, 0, false, z);
  }

  // Det som går och kör förbi framför affären, för gatan inifrån (rum-ute.js): samma människor som här i fönstret med
  // formen a (vy: var de går och hur långa varven är beror på den), samma som stannar och tittar in, och måtten som
  // fordonen räknas i (RumFasadGatan.trafik). Allt räknas ur tiden som här, så att det inifrån är samma människor och
  // samma bilar i samma ögonblick.
  function framfor(v, L, a) {
    const V = vida(vy(a));
    return { V, folk: folket(V, v, L), stanna: stannar(V, v, L), G: gataMatt() };
  }
  const framDelar = (o, L) => bakDelar(o, L, true);

  // (gången och huvudet också för dem som går på gatan inifrån, rum-ute.js: samma sätt att gå och samma ställning)
  return {
    bygg, vy, FON, DORR, gang: { stil: gangStil, stalln, KAPP, HUVUD, HAR, HAR_UNDER, GSTIL }, folk: { nytt: folkNytt, av: folkAv, rita: folkRita },
    framfor, ritaFigur, framDelar, skala, M, OGA_X, hus, forbered,
  };
})();
