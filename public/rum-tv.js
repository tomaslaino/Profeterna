// Tv:n i tobaksaffären (rum.js): en mörkgrå Panasonic från nittiotalet som
// står på en hylla på en arm från högra väggen, vriden ut mot rummet men
// mest mot pulten. Lådan är byggd i CSS 3D (rum-tv.css) i samma värld som
// resten av rummet, så att högersidan och hyllan under syns och följer
// musen, och bakom den sticker bildrörets kåpa ut. Armen går till en platta
// på väggen, och sladden hänger i en kort båge till uttaget under den. På taket står
// kaninöronen, det ena med en bit folie för bättre bild. Till höger om rutan
// sitter panelen: den gröna displayen med sidnumret, knappsatsen (1–9, ▼ 0
// ▲), högtalargallret och strömbrytaren. När man går fram till tv:n (T)
// vrids den mot en.
//
// Text-tv som SVT:s: 40 × 25 tecken, rubrikraden med sidnumret, datumet och
// klockan som tickar, ett blått band med rubriken i mosaikgrafik, text i sju
// färger, dubbelhöga rader och snabbvalen i rött, grönt, gult och cyanblått
// längst ner – samma fyra på alla sidor: Matcher (331), Tabeller (371),
// Skyttar (381) och Innehåll (300).
//
//   300       innehållet: alla sidor med sina nummer
//   331       omgångens matcher, en rad per match som leder till matchens sida
//   332–369   en sida per match: avsparken eller ställningen, oddsen,
//             prognosen som en stapel och lagen sida vid sida (tabelläget,
//             hemma- och bortaraden), ur matchens fil (data/match/<id>.json).
//             Formen, vilan, skadorna, xG och resten om lagen står i
//             datorn (rum-register.js).
//             En landskamp har marknadens procent (inte modellens) och lagen
//             sida vid sida med gruppen, Nations League, formen i
//             landskamperna och de senaste mötena.
//   371–374   tabellerna (data/teams/<division>.json): spelade, vunna,
//             oavgjorda, förlorade, målskillnad och poäng; 24 lag = två undersidor
//   375       Nations Leagues grupper (data/landslag.json), fyra per
//             undersida: omgångens grupper först, sedan de andra
//   377       Stryktipset matcher live: kupongens matcher med avspark eller
//             ställning och tecknet, i Stryktipsets ordning när omgången är
//             Stryktipset; tv:n står på den när man kommer in
//   381–384   skytteligorna (data/players/<division>.json)
//   MÅL       ett mål som går åt rätt håll för någon i gänget fyller rutan i åtta
//             sekunder (mal, från firaMal i rum.js); sedan är sidan tillbaka
//   AV        gänget i bild (rum-bild.js): tv:ns AV-ingång, där de i gänget
//             som visar sig med kameran syns medan vi pratar i telefon. TV/AV
//             i knappsatsen och raden Gänget i bild på 300 tar fram den, och
//             en sida, en siffra eller ▲ ▼ går tillbaka till text-tv:n.
//
// Filerna hämtas när sidan visas första gången. Byter man sida söker tv:n som
// förr: sidnumret i rubrikraden rullar fram tills sidan kommer, och den ritas
// uppifrån och ner. Dolda resultat (Spoiler) står som ?, och har en division
// dolda matcher visar tabellen och skytteligan bara det, med Visa ändå.
//
// Sidbyten när tv:n är nära: ▲ ▼ och piltangenterna (nästa sida i
// nummerordning, undersidorna först), snabbvalen, raderna som leder vidare,
// divisionerna i bandet eller tre siffror på knappsatsen eller tangentbordet.
// På håll bläddrar undersidorna själva var tolfte sekund.
//
// RumTv.html() → tv:n (i planet -470 i rum.js)
// RumTv.mount(el, { calm, short, kort, wd, hm, matches, avVal, pa }) → { fill(rows, { spel, next }), tittar(on), matt(rekt) → frontens mått, zoom(on), key(k),
//   av(on) → AV-ingången (rum-bild.js ritar i avEl), avEl, avPa(), glas → rutan, pa() → på eller av,
//   ute(on, glid) → tv:n följer med (rum-bild.js): rutan står i den lilla tv:n och går också när rummet är dolt,
//     och tv:n är borta från hyllan i rummet (glid: tonar bort eller fram), med() → om den följer med,
//   rot(el) → tv:n har flyttats till el (rum.js: byggd utan rummet, sedan in i rummet) }
// avVal(on): den som tittar bytte själv mellan text-tv:n och AV på tv:n. pa(on): tv:n slogs av eller på.
// med(on): tv:n följer med eller står på sin hylla igen.

window.RumTv = (() => {
  const COLS = 40;
  const INDEX = 300;
  const FIRST = 331;
  const TAB = 371;
  const NL = 375;
  const LIVE = 377;
  const SKY = 381;
  // matcher per undersida på 331 (raderna 5–21), och högst så många
  // matchsidor att de inte når tabellerna
  const PER = 17;
  const MAXM = TAB - FIRST - 2;
  // matcher per undersida på 377 (raderna 10–24)
  const LPER = 15;
  const DIVS = [
    { id: 'pl', short: 'PL', name: 'Premier League', size: 20 },
    { id: 'ch', short: 'CH', name: 'Championship', size: 24 },
    { id: 'l1', short: 'L1', name: 'League One', size: 24 },
    { id: 'l2', short: 'L2', name: 'League Two', size: 24 },
  ];
  // Landskamperna (INTERNATIONAL i config/competitions.js) och Nations Leagues
  // grupper per undersida på 375: en rubrik och fyra lag var (raderna 4–23).
  const INTL = new Set(['unl', 'emk', 'vsk']);
  const GPER = 4;
  // Landslag med för långa namn: högst elva tecken, som fällbladstavlans.
  const LAND = { 'Bosnien & Hercegovina': 'Bosnien-H.', Nordmakedonien: 'N Makedon.', Azerbajdzjan: 'Azerbajdz.', Liechtenstein: 'Liechtenst.' };
  // lag per undersida: hela Premier League på en, 24 lag i två halvor
  const perTable = (n) => (n > 20 ? Math.ceil(n / 2) : 20);
  const TZ = 'Europe/Stockholm';

  // ---------- text-tv ----------

  // En rad: bitar [text, färg, bakgrund, sida] efter varandra, fylld till 40
  // tecken; en bit med sida är en knapp. Färgerna: w vit, y gul, c cyan,
  // g grön, r röd, m magenta, b blå.
  function line(...bits) {
    let n = 0;
    let html = '';
    for (const b of bits) {
      if (b == null || b === '') continue;
      const [text, fg = 'w', bg = '', sida] = Array.isArray(b) ? b : [b];
      const t = String(text).slice(0, COLS - n);
      if (!t) continue;
      n += t.length;
      const cls = `${fg}${bg ? ` b${bg}` : ''}`;
      html += sida ? `<button type="button" class="ln ${cls}" data-sida="${sida}">${esc(t)}</button>` : `<span class="${cls}">${esc(t)}</span>`;
    }
    return html + ' '.repeat(COLS - n);
  }
  const pad = (s, n) => String(s).slice(0, n).padEnd(n, ' ');
  const rpad = (s, n) => String(s).slice(0, n).padStart(n, ' ');

  // Rubriken i mosaikgrafik: bokstäver i 5 × 7 klossar, två klossar breda och
  // tre höga per tecken, så att en bokstav tar tre tecken i bredd.
  const GLYPH = {
    A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
    Å: '..#..|.....|.###.|#...#|#####|#...#|#...#',
    B: '####.|#...#|#...#|####.|#...#|#...#|####.',
    Ä: '#...#|.....|.###.|#...#|#####|#...#|#...#',
    Ö: '#...#|.....|.###.|#...#|#...#|#...#|.###.',
    C: '.###.|#...#|#....|#....|#....|#...#|.###.',
    D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
    E: '#####|#....|#....|####.|#....|#....|#####',
    F: '#####|#....|#....|####.|#....|#....|#....',
    G: '.###.|#...#|#....|#.###|#...#|#...#|.###.',
    H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
    I: '.###.|..#..|..#..|..#..|..#..|..#..|.###.',
    J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
    K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
    L: '#....|#....|#....|#....|#....|#....|#####',
    M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
    N: '#...#|##..#|#.#.#|#.#.#|#..##|#...#|#...#',
    O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
    P: '####.|#...#|#...#|####.|#....|#....|#....',
    Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
    R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
    S: '.####|#....|#....|.###.|....#|....#|####.',
    T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
    U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
    V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
    W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
    X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
    Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
    Z: '#####|....#|...#.|..#..|.#...|#....|#####',
    0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
    1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
    2: '.###.|#...#|....#|..##.|.#...|#....|#####',
    3: '.###.|#...#|....#|..##.|....#|#...#|.###.',
    4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
    5: '#####|#....|####.|....#|....#|#...#|.###.',
    6: '.###.|#....|#....|####.|#...#|#...#|.###.',
    7: '#####|....#|...#.|..#..|..#..|..#..|..#..',
    8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
    9: '.###.|#...#|#...#|.####|....#|....#|.###.',
    '-': '.....|.....|.....|#####|.....|.....|.....',
    "'": '..#..|..#..|.#...|.....|.....|.....|.....',
  };
  function mosaic(word) {
    let s = '';
    [...word].forEach((ch, i) => {
      (GLYPH[ch] || '').split('|').forEach((row, y) => {
        for (const m of row.matchAll(/#+/g)) s += `<rect x="${2 + i * 6 + m.index}" y="${1 + y}" width="${m[0].length}" height="1"/>`;
      });
    });
    return `<svg class="mos" viewBox="0 0 80 9" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
  }

  // Målet (mal i mount), i glasets 192 × 144: MÅL, laget som gjorde det och ställningen i klossar över
  // hela rutan. Ett långt namn får smalare klossar men är lika högt. Med gänget i bild (AV) en remsa
  // längst ner, så att ansiktena syns. Accenter som inte finns bland klossarna tas bort (É blir E).
  const MAL_MS = 8000;
  function malBild(lag, res, remsa) {
    const ord = (str) => [...String(str).toUpperCase().replace(/[–—]/g, '-')].map((c) => (GLYPH[c] ? c : c.normalize('NFD')[0]));
    const rad = (str, cls, y, h, max, x0 = 13, x1 = 179) => {
      const tkn = ord(str);
      const n = tkn.length * 6 - 1;
      const b = Math.min(max, (x1 - x0) / n);
      const x = (x0 + x1 - n * b) / 2;
      const k = h / 7;
      let ut = '';
      tkn.forEach((c, i) => (GLYPH[c] || '').split('|').forEach((row, j) => {
        // (lite överlapp på höjden: annars syns en springa mellan klossarna på håll)
        for (const m of row.matchAll(/#+/g)) ut += `<rect x="${(x + (i * 6 + m.index) * b).toFixed(2)}" y="${(y + j * k).toFixed(2)}" width="${(m[0].length * b).toFixed(2)}" height="${(k + (j < 6 ? 0.25 : 0)).toFixed(2)}"/>`;
      }));
      return `<g class="${cls}">${ut}</g>`;
    };
    const rader = remsa
      ? '<path d="M0 116H192V144H0Z"/>' + rad(lag, 'lag', 121, 16, 2.6, 9, 126) + rad(res, 'res', 121, 16, 2.9, 134, 183)
      : '<path d="M0 0H192V144H0Z"/>' + rad('MÅL', 'mal', 11, 36, 8.4) + rad(lag, 'lag', 56, 35, 5.2) + rad(res, 'res', 100, 33, 8.4);
    return `<svg viewBox="0 0 192 144" preserveAspectRatio="none">${rader}</svg>`;
  }

  // Högtidens ruta (hogtid i mount), i samma klossar: nedräkningen på nyårsafton, en siffra i taget och till sist
  // årtalet, och klockan tre på julafton ljuset som tänds i fönstret. Med gänget i bild (AV) bara siffran, i hörnet.
  function raknaBild(n, remsa) {
    const t = [...String(n)];
    const [x0, x1, y, h] = remsa ? [136, 186, 112, 26] : t.length > 2 ? [12, 180, 44, 56] : [0, 192, 18, 108];
    const b = Math.min(h / 7, (x1 - x0) / (t.length * 6 - 1));
    const x = (x0 + x1 - (t.length * 6 - 1) * b) / 2;
    let s = '';
    t.forEach((c, i) => GLYPH[c].split('|').forEach((row, j) => {
      for (const m of row.matchAll(/#+/g)) s += `<rect x="${(x + (i * 6 + m.index) * b).toFixed(2)}" y="${(y + (j * h) / 7).toFixed(2)}" width="${(m[0].length * b + 0.1).toFixed(2)}" height="${(h / 7 + 0.25).toFixed(2)}"/>`;
    }));
    return `<svg viewBox="0 0 192 144" preserveAspectRatio="none"><path d="${remsa ? 'M130 104H192V144H130Z' : 'M0 0H192V144H0Z'}"/><g class="${t.length > 2 ? 'ar' : 'tal'}">${s}</g></svg>`;
  }
  const LJUS = ['.........R.........', '........RRR........', '........RYR........', '.......RRYRR.......', '.......RYYYR.......', '.......RYWYR.......', '.......RYWYR.......', '........RYR........', '.........S.........', '.......WWWWW.......', '.......WWWWW.......', '.......WWWWW.......', '.......WWWWW.......', '.......WWWWW.......', '.......WWWWW.......', '..GG...WWWWW...GG..', '.GGGGG.WWWWW.GGGGG.', 'GGRGGGGWWWWWGGGGRGG', '.GGGGRGGGGGGGRGGGG.', '...MMMMMMMMMMMMM...', '....MMMMMMMMMMM....'];
  function ljusBild() {
    const K = { R: '#ff5a2c', Y: '#fff23c', W: '#f4f3ec', G: '#35e05a', M: '#c9a13c', S: '#6b6a66' };
    const [b, h] = [7.2, 6];
    let veke = '';
    let laga = '';
    LJUS.forEach((rad, j) => {
      for (const m of rad.matchAll(/([A-Z])\1*/g)) {
        const r = `<rect x="${(96 - 9.5 * b + m.index * b).toFixed(1)}" y="${(9 + j * h).toFixed(1)}" width="${(m[0].length * b + 0.1).toFixed(1)}" height="${h + 0.2}" fill="${K[m[1]]}"/>`;
        if (j < 8) laga += r; else veke += r;
      }
    });
    return `<svg viewBox="0 0 192 144" preserveAspectRatio="none"><path d="M0 0H192V144H0Z" style="fill:#101a4a"/>${veke}<g class="laga">${laga}</g></svg>`;
  }

  // Bandet: raderna 1–3 i blått med rubriken i gula klossar till vänster. En
  // rad är en text eller bitar [text, färg, sida] som står till höger, eller
  // { cols } – text i kolumnerna under (rubrikerna i en tabell).
  function band(title, ...rows) {
    const row = (r) => {
      if (r && r.cols) return line([r.cols, 'w', 'b']);
      const bits = Array.isArray(r) ? r : [[String(r || '')]];
      const n = bits.reduce((a, b) => a + b[0].length, 0);
      return line([' '.repeat(Math.max(0, COLS - 1 - n)), 'w', 'b'], ...bits.map(([t, fg = 'w', sida]) => [t, fg, 'b', sida]), [' ', 'w', 'b']);
    };
    return `<div class="band"><span class="sr">${esc(title)}</span>${[0, 1, 2].map((i) => `<div class="tr">${row(rows[i])}</div>`).join('')}${mosaic(title)}</div>`;
  }
  // Text i bestämda kolumner: [[kolumn, text], …].
  function cols(spec) {
    const a = Array(COLS).fill(' ');
    for (const [c, t] of spec) [...t].forEach((ch, j) => { a[c + j] = ch; });
    return { cols: a.join('') };
  }
  // Divisionerna i bandet: den som visas i gult, de andra leder dit.
  const chooser = (base, k) => DIVS.map((d, i) => [` ${d.short} `, i === k ? 'y' : 'w', i === k ? null : base + i]);
  // Tabellsidorna har Nations League (375) som femte, k = 4.
  const tabChooser = (k) => [...chooser(TAB, k), [' NL ', k === 4 ? 'y' : 'w', k === 4 ? null : NL]];

  const fHead = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const fWhen = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const partsOf = (f, d) => Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value.replace('.', '')]));

  // Stockholms klocka, samma som uret och utsikten (vader.js: ?rum-klocka, och
  // stilla i en fast bild)
  const klockan = () => (window.Vader && Vader.tid ? Vader.tid() : Date.now());

  // Rubrikraden: sidnumret (grönt medan det rullar), namnet, datumet och klockan.
  function head(nr, rolling) {
    const p = partsOf(fHead, new Date(klockan()));
    return line(' ', [String(nr), rolling ? 'g' : 'w'], ' Matchfix Text  ', pad(`${p.weekday} ${p.day} ${p.month}`, 10), ' ', [`${p.hour}:${p.minute}:${p.second}`, 'y']);
  }

  // Snabbvalen längst ner, samma på alla sidor: fyra fält om tio tecken.
  // data-to = föremålet i rummet som tänder snabbvalet (rum.js hot). På en
  // landskamps sida leder Tabeller till gruppen i Nations League (tab, en
  // sida som "375/1": sidan och undersidan).
  const KEYS = [['Matcher', 'r', FIRST, 'matcher'], ['Tabeller', 'g', TAB, 'tabeller'], ['Skyttar', 'y', SKY, 'statistik'], ['Innehåll', 'c', INDEX]];
  function fast(tab) {
    return '<div class="tr fast">' + KEYS.map(([label, fg, to, nav]) =>
      `<button type="button" class="${fg}" data-sida="${to === TAB && tab ? tab : to}"${nav ? ` data-to="${nav}"` : ''}>${esc(pad(` ${label}`, 10))}</button>`).join('') + '</div>';
  }

  // Raderna 4–23: en sträng per rad, null för en tom, eller { html } med
  // dh (dubbelhög, tar två), sida (leder till en sida), href (en länk ut ur
  // rummet) eller visa (visar dolda resultat).
  function body(rows) {
    let out = '';
    let n = 0;
    for (const r of rows) {
      if (n >= 20) break;
      const o = r && typeof r === 'object' ? r : {};
      const html = r == null ? ' '.repeat(COLS) : typeof r === 'string' ? r : r.html;
      const cls = `tr${o.dh ? ' dh' : ''}`;
      const inner = o.dh ? `<span class="in">${html}</span>` : html;
      const at = `style="--i: ${n}"`;
      if (o.href) out += `<a class="${cls}" ${at} href="${esc(o.href)}">${inner}</a>`;
      else if (o.sida || o.visa || o.av) out += `<button type="button" class="${cls}" ${at} ${o.av ? 'data-tv="av"' : o.sida ? `data-sida="${o.sida}"` : `data-visa="${esc(o.visa)}"`}>${inner}</button>`;
      else out += `<div class="${cls}" ${at}>${inner}</div>`;
      n += o.dh ? 2 : 1;
    }
    for (; n < 20; n++) out += `<div class="tr">${' '.repeat(COLS)}</div>`;
    return out;
  }

  // ---------- sidorna ----------

  const done = (g) => g.state === 'final' || g.state === 'live';
  const ord = (n) => `${n}:${/1[12]$/.test(n) || !/[12]$/.test(n) ? 'e' : 'a'}`;
  const dec = (x, d = 2) => (x == null || !Number.isFinite(x) ? '-' : x.toFixed(d).replace('.', ','));
  const signed = (n) => (n > 0 ? `+${n}` : String(n));
  const COMP = { pl: 'Premier League', ch: 'Championship', l1: 'League One', l2: 'League Two', fac: 'FA-cupen', lc: 'Ligacupen', unl: 'Nations League', emk: 'EM-kvalet', vsk: 'Vänskapsmatch', esp: 'La Liga', fra: 'Ligue 1', ita: 'Serie A', ger: 'Bundesliga' };
  const LIGA = { pl: 'PL', ch: 'CH', l1: 'L1', l2: 'L2' };

  // Läget i en kort ruta (331) och i en mening (matchens sida).
  function status(g, long = false) {
    if (g.state === 'off') return [long ? g.off || 'Struken' : 'struken', 'r'];
    if (g.state === 'hidden') return [long ? (g.over ? 'Slut' : 'Pågår') : '?', 'w'];
    if (g.state === 'final') return [long ? `Slut${g.extra ? ` ${g.extra}` : ''}` : g.score ? `${g.score.home}-${g.score.away}` : 'slut', 'w'];
    if (g.state === 'live') {
      const ht = g.clock === 'HT';
      return [long ? (ht ? 'Halvtid' : `Pågår ${g.clock || ''}`.trim()) : `${g.score.home}-${g.score.away} ${ht ? 'paus' : g.clock || ''}`.trim(), 'g'];
    }
    if (g.state === 'started') return [long ? 'Pågår' : 'pågår', 'g'];
    return null;
  }

  // Lagen med vanliga korta namn, eller högst elva tecken var om de inte ryms.
  function teams(T, m, n) {
    const s = `${T.short(m.home)}-${T.short(m.away)}`;
    return s.length <= n ? s : `${T.kort(m.home)}-${T.kort(m.away)}`;
  }
  // Som teams, men på högst n tecken: ett namn i flera ord utan det sista
  // (Bristol C → Bristol) eller med det första kortat (Sheffield U → Sheff U),
  // annars kortas det längre namnet med en punkt (Newcast.).
  function par(T, m, n) {
    const s = teams(T, m, n);
    if (s.length <= n) return s;
    const varianter = (namn) => {
      const k = T.kort(namn);
      const w = k.split(' ');
      return w.length < 2 ? [k] : [k, w.slice(0, -1).join(' '), `${w[0].slice(0, 5)} ${w.slice(1).join(' ')}`].filter((x) => x.length >= 4);
    };
    const H = varianter(m.home);
    const A = varianter(m.away);
    const bud = [];
    H.forEach((h, i) => A.forEach((a, j) => { if (h.length + a.length + 1 <= n) bud.push({ s: `${h}-${a}`, k: i + j }); }));
    bud.sort((x, y) => x.k - y.k || y.s.length - x.s.length);
    if (bud.length) return bud[0].s;
    let h = H[0];
    let a = A[0];
    const H0 = h;
    const A0 = a;
    while (h.length + a.length + 1 > n) {
      if (h.length >= a.length) h = h.slice(0, -1);
      else a = a.slice(0, -1);
    }
    const punkt = (x, x0) => (x === x0 ? x : `${x.slice(0, -1).trim()}.`);
    return `${punkt(h, H0)}-${punkt(a, A0)}`;
  }
  // Ett lag på högst n tecken: det korta namnet, fällbladstavlans eller första ordet.
  const team = (T, name, n) => [T.short(name), T.kort(name), String(name).split(' ')[0]].find((x) => x.length <= n) || String(name).slice(0, n);

  // Har divisionen matcher som döljs just nu räknar tabellen och skytteligan
  // redan med dem – samma nyckel som Tabeller och Statistik (divisioner.js),
  // så att Visa ändå gäller där också.
  function veil(T, dv) {
    const S = window.Spoiler;
    if (!S || !S.on()) return null;
    const recent = T.matches().filter((m) => m.comp === dv.id && S.hides(m.kickoff));
    const n = recent.filter(S.hidden).length;
    if (!n) return null;
    const key = `div:${dv.id}:${recent.map((m) => m.id).sort().join(',')}`;
    return S.isShown(key) ? null : { n, key };
  }
  const veilRows = (v, dv) => [null, line(' ', `${v.n} ${v.n === 1 ? 'match' : 'matcher'} i ${dv.name} är dolda`), null,
    { visa: v.key, html: line(' ', ['Visa ändå', 'c']) }];

  function indexPage() {
    const item = (label, nr, indent = 1) => ({ sida: nr, html: line(' '.repeat(indent), pad(label, 36 - indent), [String(nr), 'y']) });
    const rows = [null, item('Omgångens matcher', FIRST), item('Stryktipset matcher live', LIVE), null, line(' ', ['Tabeller', 'c'])];
    DIVS.forEach((d, k) => rows.push(item(d.name, TAB + k, 3)));
    rows.push(item('Nations League', NL, 3));
    rows.push(null, line(' ', ['Skytteligor', 'c']));
    DIVS.forEach((d, k) => rows.push(item(d.name, SKY + k, 3)));
    // tv:ns AV-ingång: gänget i bild (rum-bild.js)
    rows.push(null, { av: true, html: line(' ', pad('Gänget i bild', 35), ['AV', 'y']) });
    return band('INNEHÅLL') + body(rows) + fast();
  }

  function listPage(T, sub) {
    const subs = Math.max(1, Math.ceil(T.rows.length / PER));
    const list = T.rows.slice(sub * PER, sub * PER + PER);
    const rows = [null];
    T.rows.forEach((x, i) => {
      if (!list.includes(x)) return;
      const k = new Date(x.m.kickoff);
      const [st, fg] = status(x.g) || [`${T.wd(k)} ${T.hm(k)}`, 'c'];
      const nr = i < MAXM ? FIRST + 1 + i : null;
      rows.push({ sida: nr, html: line(' ', pad(teams(T, x.m, 23), 23), ' ', [pad(st, 10), fg], ' ', [nr ? String(nr) : '', 'y']) });
    });
    if (!T.rows.length) rows.push(null, line(' Inga matcher just nu.'));
    return band('MATCHER', subs > 1 ? `${sub + 1}/${subs}` : '', T.rows.length ? `${T.rows.length} matcher` : '') + body(rows) + fast();
  }

  // Stryktipset matcher live: kupongens matcher med numren – i Stryktipsets
  // ordning om omgången är Stryktipset (spel), annars i avsparksordning –
  // avsparken eller ställningen och tecknet, grönt medan matchen pågår och
  // gult när den är slut. Mellan omgångarna de närmaste matcherna, utan nummer.
  // När omgången har börjat och ni ser varandras tips (tips) står i stället
  // era tecken i en spalt var (tipsPage).
  function livePage(T, sub) {
    const { spel, next, tips } = T.live;
    if (tips && !next) return tipsPage(T, sub);
    const at = new Map((spel || []).map((id, i) => [String(id), i]));
    const ix = (x) => (at.has(x.id) ? at.get(x.id) : at.size);
    const all = spel ? T.rows.slice().sort((a, b) => ix(a) - ix(b)) : T.rows;
    const subs = Math.max(1, Math.ceil(all.length / LPER));
    const first = all.length ? new Date(Math.min(...all.map((x) => Date.parse(x.m.kickoff)))) : null;
    const rows = [null, { dh: true, html: line(' ', [next ? 'Nästa matcher' : 'Matcher live', 'y']) },
      first && !next ? line(' Spelstopp ', [`${T.wd(first)} ${T.hm(first)}`, 'c']) : null, null];
    all.slice(sub * LPER, sub * LPER + LPER).forEach((x) => {
      const i = T.rows.indexOf(x);
      const k = new Date(x.m.kickoff);
      const [st, fg] = status(x.g) || [`${T.wd(k)} ${T.hm(k)}`, 'c'];
      const sign = done(x.g) && x.g.res != null ? ['1X2'[x.g.res], x.g.state === 'live' ? 'g' : 'y'] : null;
      rows.push({ sida: i < MAXM ? FIRST + 1 + i : null,
        html: line(rpad(next ? '' : all.indexOf(x) + 1, 3), ' ', pad(teams(T, x.m, 22), 22), ' ', [pad(st, 10), fg], ' ', sign) });
    });
    if (!all.length) rows.push(line(' Inga matcher just nu.'));
    return band('STRYKTIPSET', subs > 1 ? `${sub + 1}/${subs}` : '') + body(rows) + fast();
  }

  // Era tecken: lagen och läget, sedan en spalt för var och en i gänget och
  // gängets kupong (tips: { vem: [{ id, tecken }], gang }). Tecknet som gäller
  // just nu står i negativ – grönt medan matchen pågår, gult när den är slut –
  // så att det syns utan färg. Hur många rätt var och en har håller gänget
  // upp på sina skyltar (rum-3d.js), så den siffran står inte här.
  function tipsPage(T, sub) {
    const { spel, tips } = T.live;
    const at = new Map((spel || []).map((id, i) => [String(id), i]));
    const ix = (x) => (at.has(x.id) ? at.get(x.id) : at.size);
    const all = spel ? T.rows.slice().sort((a, b) => ix(a) - ix(b)) : T.rows;
    const subs = Math.max(1, Math.ceil(all.length / LPER));
    const first = all.length ? new Date(Math.min(...all.map((x) => Date.parse(x.m.kickoff)))) : null;
    const kol = tips.vem.map((v) => ({ namn: v.id, tecken: v.tecken || {} }));
    if (tips.gang && Object.keys(tips.gang).length) kol.push({ namn: 'Gäng', tecken: tips.gang });
    const cols = kol.slice(0, 4);
    const dag = first ? T.wd(first) : '';
    const rows = [null, { dh: true, html: line(' ', ['Matcher live', 'y']) },
      first ? line(' Spelstopp ', [`${T.wd(first)} ${T.hm(first)}`, 'c']) : null,
      line(' '.repeat(24), ...cols.map((c) => (c.namn.length > 3 ? c.namn : ` ${c.namn.padEnd(3)}`)))];
    all.slice(sub * LPER, sub * LPER + LPER).forEach((x) => {
      const i = T.rows.indexOf(x);
      const g = x.g;
      const k = new Date(x.m.kickoff);
      let st;
      if (g.state === 'live') {
        const c = g.clock === 'HT' ? 'paus' : String(g.clock || '').replace(/^(\d+)'\+(\d+)'?$/, '$1+$2');
        st = [`${g.score.home}-${g.score.away} ${c}`.trim(), 'g'];
      } else st = status(g) || [T.wd(k) === dag ? T.hm(k) : T.wd(k), 'c'];
      const nu = done(g) && g.res != null ? '1X2'[g.res] : null;
      const celler = cols.flatMap((c) => {
        const t = String(c.tecken[x.id] || '');
        const ratt = Boolean(nu && t.includes(nu));
        return [' ', [pad(t, 3), ratt ? (g.state === 'live' ? 'g inv' : 'y inv') : 'w']];
      });
      // (laget får 16 tecken, 15 när läget är längre: 1-0 paus, 1-1 90+3)
      const n = 23 - Math.max(7, st[0].length);
      rows.push({ sida: i < MAXM ? FIRST + 1 + i : null,
        html: line(pad(par(T, x.m, n), n), ' ', [pad(st[0], 23 - n), st[1]], ...celler) });
    });
    return band('STRYKTIPSET', subs > 1 ? `${sub + 1}/${subs}` : '') + body(rows) + fast();
  }

  // Prognosen som en stapel i mosaik: 1, X och 2 i sina färger (som siffrorna
  // ovanför), lika långa som sannolikheterna och med ett tecken emellan.
  function bar(p) {
    const W = COLS - 4;
    const raw = p.map((x) => x * W);
    const w = raw.map(Math.floor);
    let left = W - w.reduce((a, b) => a + b, 0);
    raw.map((x, i) => [x - w[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) w[i]++; });
    return line(' ', [' '.repeat(w[0]), 'g bar'], ' ', [' '.repeat(w[1]), 'y bar'], ' ', [' '.repeat(w[2]), 'c bar']);
  }

  // Bitarna i en ruta om 13 tecken, högerställda.
  const cell = (bits) => [' '.repeat(Math.max(0, 13 - bits.reduce((a, b) => a + b[0].length, 0))), ...bits];

  function matchPage(T, i) {
    const { m, g } = T.rows[i];
    if (INTL.has(m.comp)) return landPage(T, i);
    const d = T.json.get(m.id) || null;
    const st = status(g, true);
    const p = partsOf(fWhen, new Date(m.kickoff));
    const score = g.state === 'hidden' ? '?' : done(g) && g.score ? `${g.score.home}-${g.score.away}` : '';
    // i bandet: tävlingen och avsparken eller läget (grönt medan matchen pågår)
    const when = st ? [st[0], st[1] === 'g' ? 'g' : 'w'] : [`${p.weekday} ${p.day} ${p.month} ${p.hour}.${p.minute}`, 'w'];
    const rows = [null, { dh: true, href: `#match/${m.id}`, html: line(' ', pad(teams(T, m, 32), 32), [rpad(score, 6), 'y']) }, null];
    const o = m.odds || [];
    const pr = d && d.prediction && d.prediction.status === 'ok' && d.prediction.p && d.prediction.p.length === 3 ? d.prediction.p : null;
    if (o.length === 3 || pr) {
      rows.push(line(' '.repeat(12), [rpad('1', 8), 'g'], [rpad('X', 8), 'y'], [rpad('2', 8), 'c']));
      if (o.length === 3) rows.push(line(' Odds', ' '.repeat(7), [o.map((x) => rpad(dec(x), 8)).join(''), 'y']));
      if (pr) rows.push(line(' Prognos', ' '.repeat(4), pr.map((x) => rpad(`${Math.round(x * 100)} %`, 8)).join('')), bar(pr));
      rows.push(null);
    }
    // lagen sida vid sida – inte när resultatet är dolt (tabellen kan ha det)
    const t = d && d.teams;
    if (t && t.home && t.away && g.state !== 'hidden') {
      const pair = (label, f) => line(' ', pad(label, 12), ...cell(f(t.home, 'home')), ...cell(f(t.away, 'away')));
      rows.push(line(' '.repeat(13), [rpad(T.kort(m.home), 13) + rpad(T.kort(m.away), 13), 'c']),
        pair('Tabell', (x) => [[x.table ? `${ord(x.table.rank)}${x.league && x.league.id !== m.comp && LIGA[x.league.id] ? ` ${LIGA[x.league.id]}` : ''} ${x.table.points} p` : '-']]),
        pair('Hemma/borta', (x, side) => { const r = x.record && x.record[side]; return [[r ? `${r.w}-${r.d}-${r.l}` : '-']]; }));
    }
    return band('FOTBOLL', (d && d.match && d.match.compName) || COMP[m.comp] || '', [when]) + body(rows) + fast();
  }

  // Formen som bokstäver i färg, senaste först: V grön, O gul, F röd.
  const FORMF = { V: 'g', O: 'y', F: 'r' };
  const formBits = (list) => (list && list.length ? list.slice(0, 5).map((x) => [x.result || '-', FORMF[x.result] || 'w']) : [['-']]);
  // 2026-10-02 → 2/10 2026
  const dag = (iso) => { const [y, mo, da] = String(iso).split('-'); return `${Number(da)}/${Number(mo)} ${y}`; };

  // En landskamp: som en klubbmatch, men procenten är marknadens (oddsen utan
  // spelbolagets marginal – modellen känner bara lagen i England), gruppen
  // står i bandet och lagen sida vid sida har placeringen i gruppen, Nations
  // League hittills (V-O-F), formen i de fem senaste landskamperna och de
  // senaste mötena, så många som ryms.
  function landPage(T, i) {
    const { m, g } = T.rows[i];
    const d = T.json.get(m.id) || null;
    const st = status(g, true);
    const p = partsOf(fWhen, new Date(m.kickoff));
    const score = g.state === 'hidden' ? '?' : done(g) && g.score ? `${g.score.home}-${g.score.away}` : '';
    const when = st ? [st[0], st[1] === 'g' ? 'g' : 'w'] : [`${p.weekday} ${p.day} ${p.month} ${p.hour}.${p.minute}`, 'w'];
    const grp = (d && d.match && d.match.group) || (/^Grupp\s+(\S+)/.exec(m.round || '') || [])[1] || null;
    // gruppens undersida på 375 (bandet och Tabeller leder dit)
    const gsub = grp && m.comp === 'unl' ? groupSub(T, grp) : null;
    const tab = gsub != null ? `${NL}/${gsub}` : null;
    const rows = [null, { dh: true, href: `#match/${m.id}`, html: line(' ', pad(teams(T, m, 32), 32), [rpad(score, 6), 'y']) }, null];
    const o = m.odds || [];
    const pr = d && d.prediction && d.prediction.status === 'ok' && d.prediction.p && d.prediction.p.length === 3 ? d.prediction.p
      : m.f && m.f.p && m.f.p.length === 3 ? m.f.p.map((x) => x / 100) : null;
    if (o.length === 3 || pr) {
      rows.push(line(' '.repeat(12), [rpad('1', 8), 'g'], [rpad('X', 8), 'y'], [rpad('2', 8), 'c']));
      if (o.length === 3) rows.push(line(' Odds', ' '.repeat(7), [o.map((x) => rpad(dec(x), 8)).join(''), 'y']));
      if (pr) rows.push(line(' Marknaden', ' '.repeat(2), pr.map((x) => rpad(`${Math.round(x * 100)} %`, 8)).join('')), bar(pr));
      rows.push(null);
    } else rows.push(line(' Inga odds ännu.'), null);
    const t = d && d.teams;
    if (t && t.home && t.away && g.state !== 'hidden') {
      const pair = (label, f) => line(' ', pad(label, 12), ...cell(f(t.home)), ...cell(f(t.away)));
      rows.push(line(' '.repeat(13), [rpad(T.kort(m.home), 13) + rpad(T.kort(m.away), 13), 'c']),
        pair(grp ? `Grupp ${grp}` : 'Gruppen', (x) => [[x.table ? `${ord(x.table.rank)} ${x.table.points} p` : '-']]),
        pair('Nations L.', (x) => { const r = x.record && x.record.all; return [[r && r.n ? `${r.w}-${r.d}-${r.l}` : '-']]; }),
        pair('Form', (x) => formBits(x.form)));
      // de senaste mötena, så många som ryms (raderna 4–23)
      const mot = (d.pastMeetings && d.pastMeetings.list) || [];
      const plats = 20 - rows.reduce((n, r) => n + (r && r.dh ? 2 : 1), 0) - 2;
      if (mot.length && plats > 0) {
        rows.push(null, line(' ', ['Senaste mötena', 'c']));
        mot.slice(0, plats).forEach((x) => {
          const s = x.score ? `${x.score.home}-${x.score.away}` : '';
          rows.push(line(' ', pad(dag(x.date), 10), ' ', pad(x.compShort || '', 4), ' ',
            pad(`${T.kort(x.home)}-${T.kort(x.away)}`, 18), [rpad(s, 5), 'y']));
        });
      }
    }
    return band('FOTBOLL', (d && d.match && d.match.compName) || COMP[m.comp] || '', grp ? [[`Grupp ${grp}`, 'y', tab]] : [when], grp ? [when] : '') + body(rows) + fast(tab);
  }

  // Färgen på placeringen: uppåt grön, kval och Europa cyan, nedflyttning röd.
  function zone(note) {
    if (/relegation/i.test(note)) return 'r';
    if (/playoff|europa|conference/i.test(note)) return 'c';
    if (/champions league|promotion/i.test(note)) return 'g';
    return 'w';
  }

  function tableSubs(T, dv) {
    const d = T.teams.get(dv.id);
    const n = (d && d.teams && d.teams.length) || dv.size;
    return veil(T, dv) ? 1 : Math.ceil(n / perTable(n));
  }

  function tablePage(T, k, sub) {
    const dv = DIVS[k];
    const d = T.teams.get(dv.id);
    const v = veil(T, dv);
    const list = d && d.teams ? d.teams.slice().sort((a, b) => a.rank - b.rank) : [];
    const per = perTable(list.length || dv.size);
    const subs = v ? 1 : Math.max(1, Math.ceil((list.length || dv.size) / per));
    let rows = [];
    if (v) rows = veilRows(v, dv);
    else if (d === false || (d && !list.length)) rows = [null, line(' Tabellen saknas just nu.')];
    else {
      rows = list.slice(sub * per, sub * per + per).map((x) => line(' ', [rpad(x.rank, 2), zone(x.note)], ' ', pad(team(T, x.name, 15), 15),
        rpad(x.m, 3), rpad(x.w, 3), rpad(x.d, 3), rpad(x.l, 3), rpad(signed(x.gd), 4), [rpad(x.pts, 4), 'y']));
    }
    return band('TABELL', tabChooser(k), `${dv.name}${subs > 1 ? `  ${sub + 1}/${subs}` : ''}`,
      v || !list.length ? '' : cols([[21, 'S'], [24, 'V'], [27, 'O'], [30, 'F'], [32, '+/-'], [38, 'P']])) + body(rows) + fast();
  }

  // Nations Leagues grupper i den ordning 375 visar dem: omgångens grupper
  // (landskamperna bland raderna) först, sedan de andra, i bokstavsordning.
  function groupOrder(T) {
    const d = T.land.get('nl');
    const list = d && d.grupper ? d.grupper.filter((x) => x.id && x.lag && x.lag.length) : [];
    const ids = list.map((x) => x.id).sort();
    const vara = new Set(T.rows.filter((x) => x.m.comp === 'unl').map((x) => (/^Grupp\s+(\S+)/.exec(x.m.round || '') || [])[1]).filter(Boolean));
    const by = new Map(list.map((x) => [x.id, x]));
    return [...ids.filter((id) => vara.has(id)), ...ids.filter((id) => !vara.has(id))].map((id) => ({ ...by.get(id), vara: vara.has(id) }));
  }
  const groupSub = (T, id) => {
    const ix = groupOrder(T).findIndex((x) => x.id === id);
    // (innan filen har kommit: omgångens grupper står först, så undersidan
    // är i regel 0)
    return ix < 0 ? 0 : Math.floor(ix / GPER);
  };
  const NLDIV = { id: 'unl', name: 'Nations League' };
  function nlSubs(T) {
    return veil(T, NLDIV) ? 1 : Math.max(1, Math.ceil(groupOrder(T).length / GPER));
  }

  // Nations Leagues placering i färg efter zonen i ESPN:s not, den del som
  // gäller ligan ("A: Qualifies for QFs; B-D: Promotion"): gruppvinnare och
  // uppflyttning grön, kval cyan, nedflyttning röd.
  function nlZone(note, liga) {
    if (!note) return 'w';
    const del = String(note).split(';').map((x) => x.trim()).find((x) => {
      const [vem] = x.split(':');
      return vem.split(',').some((v) => {
        const [a, b] = v.trim().split('-');
        return b ? liga >= a && liga <= b : liga === a;
      });
    });
    if (!del) return 'w';
    if (/playoff/i.test(del)) return 'c';
    if (/relegation/i.test(del)) return 'r';
    if (/qualif|promotion/i.test(del)) return 'g';
    return 'w';
  }

  function nlPage(T, sub) {
    const d = T.land.get('nl');
    const v = veil(T, NLDIV);
    const order = groupOrder(T);
    const subs = v ? 1 : Math.max(1, Math.ceil(order.length / GPER));
    // ESPN skriver noten bara på en grupp, men reglerna är desamma i alla
    // (uppdelade efter liga i noten): placeringens not ur någon grupp som har den
    const noter = new Map();
    for (const gr of order) for (const x of gr.lag) if (x.note && !noter.has(x.rank)) noter.set(x.rank, x.note);
    let rows = [];
    if (v) rows = veilRows(v, NLDIV);
    else if (d === false || (d && !order.length)) rows = [null, line(' Tabellerna saknas just nu.')];
    else {
      for (const gr of order.slice(sub * GPER, sub * GPER + GPER)) {
        rows.push(line(' ', [pad(gr.namn || `Grupp ${gr.id}`, 20), 'y'], [gr.vara ? rpad('i omgången', 18) : '', 'c']));
        gr.lag.slice().sort((a, b) => a.rank - b.rank).forEach((x) => rows.push(line(' ', [rpad(x.rank, 2), nlZone(x.note || noter.get(x.rank), gr.liga || gr.id[0])], ' ',
          pad(LAND[x.lag] || x.lag, 15), rpad(x.played, 3), rpad(x.won, 3), rpad(x.drawn, 3), rpad(x.lost, 3), rpad(signed(x.gd), 4), [rpad(x.points, 4), 'y'])));
      }
    }
    return band('TABELL', tabChooser(4), `Nations League${subs > 1 ? `  ${sub + 1}/${subs}` : ''}`,
      v || !order.length ? '' : cols([[21, 'S'], [24, 'V'], [27, 'O'], [30, 'F'], [32, '+/-'], [38, 'P']])) + body(rows) + fast();
  }

  // För långa namn: förnamnets initial, eller bara efternamnet.
  function person(name, n) {
    if (name.length <= n) return name;
    const [first, ...rest] = name.split(' ');
    const s = `${first[0]}. ${rest.join(' ')}`;
    return s.length <= n ? s : rest[rest.length - 1] || name;
  }

  function scorerPage(T, k) {
    const dv = DIVS[k];
    const d = T.players.get(dv.id);
    const v = veil(T, dv);
    const list = d && d.players ? d.players.filter((p) => p.g > 0).sort((a, b) => b.g - a.g || (b.a || 0) - (a.a || 0) || a.name.localeCompare(b.name, 'sv')) : [];
    let rows = [];
    if (v) rows = veilRows(v, dv);
    else if (d === false || (d && !list.length)) rows = [null, line(' Skytteligan saknas just nu.')];
    else {
      // delad placering: numret bara på den första
      rows = list.slice(0, 19).map((p, i) => line(' ', rpad(i && list[i - 1].g === p.g ? '' : list.findIndex((x) => x.g === p.g) + 1, 2), ' ',
        pad(person(p.name, 18), 18), ' ', [pad(team(T, p.team, 13), 13), 'c'], [rpad(p.g, 3), 'y']));
    }
    return band('SKYTTAR', chooser(SKY, k), dv.name, v || !list.length ? '' : cols([[36, 'Mål']])) + body(rows) + fast();
  }

  // ---------- sifferdisplayen ----------

  // Sju segment per siffra (a överst, sedan medurs, g i mitten); de släckta
  // syns svagt genom det röda glaset.
  const SEG = { a: [2, 0.6, 8, 1.8], b: [10.4, 2.6, 1.8, 7], c: [10.4, 11.2, 1.8, 7], d: [2, 18.6, 8, 1.8], e: [-0.2, 11.2, 1.8, 7], f: [-0.2, 2.6, 1.8, 7], g: [2, 9.6, 8, 1.8] };
  // (A och V för AV-ingången: V som ett U, som på displayerna då)
  const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', A: 'abcefg', V: 'bcdef' };
  function led(txt) {
    let s = '';
    [...txt].forEach((ch, i) => {
      for (const [k, [x, y, w, h]] of Object.entries(SEG)) s += `<rect${(DIG[ch] || '').includes(k) ? ' class="on"' : ''} x="${i * 15 + x}" y="${y}" width="${w}" height="${h}" rx=".7"/>`;
    });
    return `<svg viewBox="-2 0 46 21" aria-hidden="true"><g transform="skewX(-6)">${s}</g></svg>`;
  }

  // ---------- lådan ----------

  // Knappsatsen i panelen: 1–9, ▼ 0 ▲ och längst ner TV/AV, som byter mellan
  // text-tv:n och AV-ingången (gänget i bild, rum-bild.js).
  const SATS = [...'123456789'].map((d) => [d, d]).concat([['ner', '▼', 'Föregående sida'], ['0', '0'], ['upp', '▲', 'Nästa sida'], ['av', 'TV/AV', 'Gänget i bild']]);

  function html() {
    return '<i class="tv-sken" id="rum-tvsken"></i>' +
      '<div class="rum-tvpos"><div class="tv-fot"><i class="tv-platta"></i><i class="tv-arm"><i class="a-fram"></i><i class="a-under"></i></i><i class="tv-sladd"></i><i class="tv-uttag"></i></div>' +
      '<div class="rum-tv3" id="rum-tv3">' +
      '<i class="tv-antenn"><b class="folie"></b><b></b></i>' +
      // (lådans sidor, kåpan och hyllan hör till tv:n, rum-del: klicket där går till länken på fronten)
      '<i class="tv-hylla rum-del h-botten"></i><i class="tv-hylla rum-del h-fram"></i><i class="tv-hylla rum-del h-vanster"></i><i class="tv-hylla rum-del h-hoger"></i>' +
      '<i class="tv-f rum-del tv-kapa k-topp"></i><i class="tv-f rum-del tv-kapa k-botten"></i><i class="tv-f rum-del tv-kapa k-vanster"></i><i class="tv-f rum-del tv-kapa k-hoger"></i>' +
      '<i class="tv-f rum-del tv-topp"></i><i class="tv-f rum-del tv-botten"></i><i class="tv-f rum-del tv-vanster"></i><i class="tv-f rum-del tv-hoger"></i>' +
      '<div class="tv-front" id="rum-tvfront" inert>' +
      '<div class="tv-ram"><div class="tv-glas" id="rum-ttx"><div class="tt"><div class="tr hd"></div><div class="tb"></div></div>' +
      // AV-ingången: gänget i bild (rum-bild.js), under linjerna och glansen
      '<div class="tv-av" id="rum-tvav" hidden></div>' +
      // ett mål som går åt rätt håll (mal)
      '<div class="tv-mal" id="rum-tvmal" aria-hidden="true" hidden></div>' +
      '<i class="tv-scan"></i><i class="tv-glans"></i></div></div>' +
      `<div class="tv-panel"><span class="tv-led" id="rum-tvled">${led(String(LIVE))}</span>` +
      `<div class="tv-sats">${SATS.map(([k, t, label]) => `<button type="button" class="tv-k${k === 'av' ? ' tvav' : label ? ' pil' : ''}" data-tv="${k}"${label ? ` aria-label="${label}"` : ''}>${t}</button>`).join('')}</div>` +
      '<i class="tv-galler"></i>' +
      '<button type="button" class="tv-pa" data-tv="pa" aria-label="Stäng av tv:n" aria-pressed="true"></button><i class="tv-lampa"></i></div>' +
      '<i class="tv-namn">Panasonic</i><i class="tv-fast">FASTEXT</i></div>' +
      '<a class="rum-tv rum-sak" role="button" tabindex="0" data-nav="tv" aria-label="Text-tv" id="rum-tv"></a>' +
      '</div></div>';
  }

  // ---------- i rummet ----------

  function mount(root, o) {
    let rot = root;
    const T = {
      rows: [], live: { spel: null, next: false }, nr: LIVE, sub: 0, json: new Map(), teams: new Map(), players: new Map(), land: new Map(), typed: '', on: true, near: false, tittar: false, ingang: false, ute: false,
      // landslagen med för långa namn kortas (LAND) där lagen inte ryms
      short: o.short, kort: (n) => LAND[n] || (o.kort || o.short)(n), wd: o.wd, hm: o.hm, matches: o.matches || (() => []),
    };
    const box = root.querySelector('#rum-tv3');
    const pos = box.parentElement;
    const front = root.querySelector('#rum-tvfront');
    const glas = root.querySelector('#rum-ttx');
    const hd = glas.querySelector('.hd');
    const tb = glas.querySelector('.tb');
    const ledEl = root.querySelector('#rum-tvled');
    const sken = root.querySelector('#rum-tvsken');
    const avEl = root.querySelector('#rum-tvav');
    const malEl = root.querySelector('#rum-tvmal');
    const showLed = (txt) => { if (ledEl.dataset.v !== txt) { ledEl.dataset.v = txt; ledEl.innerHTML = led(txt); } };

    // Sidorna i nummerordning, och hur många undersidor en sida har.
    function pages() {
      const out = [INDEX, FIRST];
      for (let i = 0; i < Math.min(T.rows.length, MAXM); i++) out.push(FIRST + 1 + i);
      DIVS.forEach((d, k) => out.push(TAB + k));
      out.push(NL, LIVE);
      DIVS.forEach((d, k) => out.push(SKY + k));
      return out;
    }
    const exists = (nr) => pages().includes(nr);
    function subsOf(nr) {
      if (nr === FIRST) return Math.max(1, Math.ceil(T.rows.length / PER));
      if (nr === LIVE) return Math.max(1, Math.ceil(T.rows.length / LPER));
      if (nr === NL) return nlSubs(T);
      if (nr >= TAB && nr < TAB + DIVS.length) return tableSubs(T, DIVS[nr - TAB]);
      return 1;
    }

    // Filerna hämtas när sidan visas första gången.
    function load(map, id, path) {
      if (map.has(id)) return;
      map.set(id, null);
      getJSON(path).then((d) => { map.set(id, d); }, () => { map.set(id, false); }).then(() => { if (!T.roll) draw(false); });
    }
    function need(nr) {
      const x = T.rows[nr - FIRST - 1];
      if (nr > FIRST && nr < TAB && x) load(T.json, x.m.id, `data/match/${encodeURIComponent(x.m.id)}.json`);
      const dv = DIVS[nr - TAB] || DIVS[nr - SKY];
      if (nr >= TAB && nr < TAB + DIVS.length) load(T.teams, dv.id, `data/teams/${dv.id}.json`);
      if (nr >= SKY && nr < SKY + DIVS.length) load(T.players, dv.id, `data/players/${dv.id}.json`);
      // grupperna: på 375 och på en landskamps sida (gruppens undersida)
      if (nr === NL || (nr > FIRST && nr < TAB && x && x.m.comp === 'unl')) load(T.land, 'nl', 'data/landslag.json');
    }
    function page(nr, sub) {
      if (nr === INDEX) return indexPage();
      if (nr === FIRST) return listPage(T, sub);
      if (nr > FIRST && nr < TAB) return matchPage(T, nr - FIRST - 1);
      if (nr >= TAB && nr < TAB + DIVS.length) return tablePage(T, nr - TAB, sub);
      if (nr === LIVE) return livePage(T, sub);
      if (nr === NL) return nlPage(T, sub);
      return scorerPage(T, nr - SKY);
    }

    // På håll är rutan dämpad (rum-tv.css), utom när gänget tittar på
    // matcherna: medan någon pågår och tv:n står på 377 lyser den fullt.
    // (likaså med gänget i bild: då ska ansiktena synas)
    const direkt = () => box.classList.toggle('direkt', (T.tittar && T.nr === LIVE) || T.ingang || !malEl.hidden);

    // Ett mål som gick åt rätt håll för någon (firaMal i rum.js): det står på rutan en stund, och sedan är
    // sidan tillbaka som den var. Den som trycker på knapparna får sin sida direkt.
    // → om det syns där tv:n hänger (gänget pekar på den, rum-3d.js).
    function malBort() {
      clearTimeout(T.malTid);
      if (malEl.hidden) return;
      malEl.hidden = true;
      malEl.innerHTML = '';
      direkt();
    }
    function mal(lag, res) {
      malBort();
      if (!T.on) return false;
      malEl.innerHTML = malBild(lag, res, T.ingang);
      malEl.hidden = false;
      direkt();
      if (!o.calm()) sken.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
      T.malTid = setTimeout(malBort, MAL_MS);
      return !T.ute;
    }
    // Högtidens ruta (stunder i rum.js): sort 'rakna' med siffran eller årtalet, eller 'ljus', i ms.
    function hogtid(sort, n, ms) {
      if (!T.on || (sort === 'ljus' && T.ingang)) return false;
      malBort();
      malEl.innerHTML = sort === 'ljus' ? ljusBild() : raknaBild(n, T.ingang);
      malEl.hidden = false;
      direkt();
      T.malTid = setTimeout(malBort, ms);
      return !T.ute;
    }

    // Sidan: ritas om bara när den har ändrats; ny = uppifrån och ner.
    function draw(ny) {
      direkt();
      need(T.nr);
      T.sub = Math.min(T.sub, subsOf(T.nr) - 1);
      const h = page(T.nr, T.sub);
      if (h !== tb.dataset.h) {
        tb.innerHTML = h;
        tb.dataset.h = h;
      }
      if (ny && !o.calm()) {
        glas.classList.remove('ny');
        void glas.offsetWidth;
        glas.classList.add('ny');
        sken.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
      }
    }
    function tick() {
      // (i den lilla tv:n som följer med går den också när rummet är dolt)
      if ((rot.hidden && !T.ute) || !T.on || T.ingang) return;
      // medan man slår siffrorna står de där sidnumret står, som på riktig text-tv
      const h = head(T.typed ? T.typed.padEnd(3, '-') : T.roll || T.nr, Boolean(T.roll));
      if (hd.dataset.h !== h) {
        hd.innerHTML = h;
        hd.dataset.h = h;
      }
      // på håll bläddrar undersidorna själva var tolfte sekund
      const subs = subsOf(T.nr);
      if (!T.near && !T.roll && subs > 1) {
        const sub = Math.floor(klockan() / 12000) % subs;
        if (sub !== T.sub) {
          T.sub = sub;
          draw(true);
        }
      }
    }
    setInterval(tick, 250);

    // Sök sidan: numret i rubrikraden rullar fram (som när tv:n väntade på
    // att sidan skulle sändas), och finns den inte går tv:n tillbaka.
    function go(nr, sub = 0) {
      if (!T.on) return;
      malBort();
      tillText();
      clearTimeout(T.timer);
      T.typed = '';
      showLed(String(nr));
      const found = exists(nr);
      const land = () => {
        T.roll = 0;
        T.nr = nr;
        T.sub = sub;
        draw(!o.calm());
        tick();
      };
      if (o.calm()) {
        if (found) land();
        T.roll = 0;
        showLed(String(T.nr));
        draw(false);
        tick();
        return;
      }
      let at = found ? nr - 12 : T.roll || T.nr;
      let left = 30;
      const next = () => {
        at = at >= 399 ? 300 : at + 1;
        T.roll = at;
        left--;
        tick();
        if (found && at === nr) land();
        else if (left <= 0) {
          T.roll = 0;
          showLed(String(T.nr));
          tick();
        } else T.timer = setTimeout(next, 38);
      };
      next();
    }
    // ▲ ▼: undersidorna först, sedan nästa sida i nummerordning (runt).
    function step(d) {
      if (!T.on) return;
      malBort();
      if (tillText()) return;
      const sub = T.sub + d;
      if (!T.roll && sub >= 0 && sub < subsOf(T.nr)) {
        T.sub = sub;
        draw(true);
        return;
      }
      const list = pages();
      const ix = Math.max(0, list.indexOf(T.nr));
      const nr = list[(ix + d + list.length) % list.length];
      go(nr, d < 0 ? subsOf(nr) - 1 : 0);
    }
    // En siffra från knappsatsen eller tangentbordet: tre siffror väljer sida,
    // och displayen visar dem medan man slår dem.
    function digit(d) {
      if (!T.on) return false;
      malBort();
      tillText();
      T.typed += d;
      showLed(T.typed.padEnd(3, '-'));
      if (T.typed.length === 3) go(Number(T.typed));
      else tick();
      return true;
    }
    // ---------- AV-ingången ----------
    //
    // Gänget i bild (rum-bild.js ritar i avEl): text-tv:n släcks och AV står i
    // displayen, och bytet sker som på en tv då – ett ögonblick snö innan
    // bilden kommer. Rutan lyser fullt också på håll (direkt).
    function av(on) {
      on = Boolean(on);
      if (on === T.ingang) return;
      malBort();
      T.ingang = on;
      clearTimeout(T.timer);
      T.roll = 0;
      T.typed = '';
      box.classList.toggle('ingang', on);
      avEl.hidden = !on;
      if (T.on) showLed(on ? ' AV' : String(T.nr));
      direkt();
      if (!on && T.on) {
        draw(false);
        tick();
      }
      if (T.on && !o.calm()) {
        glas.classList.remove('byter');
        void glas.offsetWidth;
        glas.classList.add('byter');
      }
    }
    // Ett sidbyte från AV går tillbaka till text-tv:n (som när man slog ett
    // kanalnummer). → om tv:n stod på AV.
    function tillText() {
      if (!T.ingang) return false;
      av(false);
      if (o.avVal) o.avVal(false);
      return true;
    }
    function power() {
      T.on = !T.on;
      malBort();
      clearTimeout(T.timer);
      T.roll = 0;
      box.classList.toggle('av', !T.on);
      sken.classList.toggle('av', !T.on);
      const b = box.querySelector('[data-tv="pa"]');
      b.setAttribute('aria-pressed', String(T.on));
      b.setAttribute('aria-label', T.on ? 'Stäng av tv:n' : 'Sätt på tv:n');
      showLed(T.on ? (T.ingang ? ' AV' : String(T.nr)) : '   ');
      if (T.on && !T.ingang) {
        draw(false);
        tick();
      }
      if (!o.calm()) {
        glas.classList.remove('slocknar', 'tands');
        void glas.offsetWidth;
        glas.classList.add(T.on ? 'tands' : 'slocknar');
      }
      if (o.pa) o.pa(T.on);
    }

    // Tv:n följer med (rum-bild.js): den tas ner med sin hylla, och armen står kvar på väggen med
    // sladden, som ett fäste utan tv; skenet på väggen slocknar. Tillbaka står den där igen. Delarna
    // tonar var för sig (opacitet på lådan själv plattar till den i 3D, som i tvBort i rum.js) och är
    // sedan dolda, så att inget av tv:n ritas medan den är borta. Skenet tonar med sin egen övergång
    // (rum-tv.css). Länken över fronten står kvar: ett klick där tv:n stod bär tillbaka den.
    function borta(on, glid) {
      const delar = [...box.querySelectorAll(':scope > :not(.rum-tv)')];
      for (const a of T.tona || []) a.cancel();
      T.tona = null;
      sken.classList.toggle('borta', on);
      const ms = glid && !o.calm() ? (on ? 260 : 420) : 0;
      if (!on) box.classList.remove('borta');
      if (!ms) {
        box.classList.toggle('borta', on);
        return;
      }
      const tona = (T.tona = delar.map((d) => d.animate(on ? [{ opacity: 0 }] : [{ opacity: 0, offset: 0 }], { duration: ms, easing: on ? 'ease-in' : 'ease-out', fill: on ? 'forwards' : 'none' })));
      Promise.all(tona.map((a) => a.finished)).then(() => {
        if (T.tona !== tona) return;
        T.tona = null;
        if (on) box.classList.add('borta');
        for (const a of tona) a.cancel();
      }, () => {});
    }

    box.addEventListener('click', (e) => {
      if (!T.near) return;
      const b = e.target.closest('[data-tv], [data-sida], [data-visa]');
      if (!b) return;
      // sidan kan ritas om direkt, och då finns knappen inte kvar när rummet
      // får klicket – det skulle zooma ut
      e.preventDefault();
      e.stopPropagation();
      if (b.dataset.tv === 'pa') power();
      else if (b.dataset.tv === 'av') {
        if (!T.on) return;
        const on = !T.ingang;
        av(on);
        if (o.avVal) o.avVal(on);
      } else if (/^[0-9]$/.test(b.dataset.tv)) digit(b.dataset.tv);
      else if (b.dataset.tv) step(b.dataset.tv === 'upp' ? 1 : -1);
      else if (b.dataset.visa) { if (window.Spoiler) Spoiler.show(b.dataset.visa.split(' ')); }
      else go(...b.dataset.sida.split('/').map(Number));
    });

    return {
      fill(rows, { spel = null, next = false, tips = null } = {}) {
        T.rows = rows;
        T.live = { spel, next, tips };
        if (!exists(T.nr)) {
          T.nr = FIRST;
          T.sub = 0;
        }
        if (!T.roll) draw(false);
        tick();
      },
      // Pågår någon match (gänget tittar på tv:n, rum.js)?
      tittar(on) {
        T.tittar = Boolean(on);
        direkt();
      },
      mal,
      hogtid,
      // Frontens mått när tv:n är vriden fram, mätta med rekt (för kameran i
      // rum.js, som rättar Safaris mått i zoom). Mätningen lägger ut rummet,
      // så rum.js mäter en gång och minns måtten – precis innan tv:n tas fram,
      // så den får sin storlek nära (.skarp) i samma utläggning.
      matt(rekt) {
        const nara = box.classList.contains('nara');
        clearTimeout(T.skarp);
        box.classList.add('mat', 'nara');
        pos.classList.add('skarp');
        const r = rekt(front);
        box.classList.toggle('nara', nara);
        void getComputedStyle(box).opacity;
        box.classList.remove('mat');
        return r;
      },
      // Nära: tv:n vrids mot en och knapparna går att trycka på.
      zoom(on) {
        T.near = on;
        front.inert = !on;
        if (!on && T.typed) {
          T.typed = '';
          showLed(T.on ? (T.ingang ? ' AV' : String(T.nr)) : '   ');
        }
        // Nära ritas tv:n i tre gånger storleken (.skarp, rum-tv.css) och på
        // håll i sin egen. zoom ändrar också måtten i vridningen, så den byts
        // med övergången avstängd: innan tv:n vrids fram, och när den har
        // vridits tillbaka. (Stilen räknas om utan att rummet läggs ut: det
        // görs i nästa bildruta.)
        clearTimeout(T.skarp);
        if (T.skarpVila) (window.cancelIdleCallback || clearTimeout)(T.skarpVila);
        if (on && !pos.classList.contains('skarp')) {
          box.classList.add('mat');
          pos.classList.add('skarp');
          void getComputedStyle(box).opacity;
          box.classList.remove('mat');
        }
        // (vrids när det nya har ritats, som kameran: sedan i rum.js)
        (o.sedan || ((k, f) => f()))('tv', () => box.classList.toggle('nara', on));
        // Tillbaka i sin egen storlek när kameran har stannat hemma och
        // huvudtråden har en stund över: nästa gång tv:n tas fram inom den tiden
        // är den redan skarp, och omritningen kommer inte mitt i glidningen.
        if (!on) {
          T.skarp = setTimeout(() => {
            T.skarpVila = (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(() => {
              T.skarpVila = 0;
              if (T.near) return;
              box.classList.add('mat');
              pos.classList.remove('skarp');
              void getComputedStyle(box).opacity;
              box.classList.remove('mat');
            }, { timeout: 1200 });
          }, 900);
        }
      },
      // AV-ingången (rum-bild.js): på eller av, elementet att rita i och om den är framme.
      av,
      avEl,
      avPa: () => T.ingang,
      glas,
      pa: () => T.on,
      ute(on, glid = false) {
        on = Boolean(on);
        const byt = on !== T.ute;
        T.ute = on;
        if (T.ute && T.on && !T.ingang) {
          draw(false);
          tick();
        }
        if (byt) {
          borta(on, glid);
          if (o.med) o.med(on);
        }
      },
      med: () => T.ute,
      rot(el) { rot = el; },
      // Tangenterna när tv:n är nära: pilarna bläddrar, tre siffror väljer sida.
      key(k) {
        if (/^[0-9]$/.test(k)) return digit(k);
        if (/^Arrow(Up|Right)$/.test(k)) step(1);
        else if (/^Arrow(Down|Left)$/.test(k)) step(-1);
        else return false;
        return true;
      },
    };
  }

  return { html, mount };
})();
