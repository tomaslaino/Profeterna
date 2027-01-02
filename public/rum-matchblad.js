'use strict';

// Matchbladet i tobaksaffären: ett blad per match som man kikar i, på
// kupongens papper och i kupongens mått. Det är samma blad var man än tar fram
// det – ett klick på lagen i en rad på kupongen i handen lägger det ovanpå
// kupongen (lagen i rum.js), och Matchbladet hos Hasse Backe (bladet i
// rum-hasse.js) och matchens rad på tv:ns matchsida (bladFram i rum.js) lägger
// fram det mitt i fönstret (fram).
//
// Flikarna under lagen är bladets sidor, i den ordning man behöver dem inför
// ett tecken, och alla är byggda av samma delar (rum-matchblad.css överst). Allt
// är samma tal under samma namn som på resten av sajten, ur samma filer:
//   Lagen       oddsen som matchbladet visar dem (bookOdds i app.js) i kupongens
//               rutor, med chansen utan marginalen i stapeln under (.tug-stack),
//               som på Prognos; Mål
//               och xG i ligan hittills som i Lagen sida vid sida (ESPN, och xG
//               ur samma källa som raden xG där: Understat i Premier League,
//               annars football-data.co.uk); och de tio senaste matcherna i
//               alla tävlingar, nyast till vänster, i formens stämplade rutor
//               (grön vinst, röd förlust, grå oavgjort, efter 90 minuter) –
//               hemmamatcherna i övre raden och bortamatcherna i den undre, med
//               ställningen i rutan och lagets och motståndarnas xG under
//   Prognos     sajtens prognos som i matchbladets flik Prognos: 1 X 2 i
//               kupongens rutor med chansen i stapeln under, som på Lagen,
//               förväntade mål, de tre troligaste resultaten och Vad drog åt
//               vilket håll
//   Analys      den färdiga analysen (data/analyser.json) med tipset under,
//               som fliken Analysera; källorna står som text, utan länkar ut
//   Startelvor  matchrutans startelvor (matchruta.js): 365Scores, annars den
//               beräknade elvan, här med en planhalva per lag sida vid sida och
//               varje lags avbytare och frånvaro under sin halva
//   Tabellen    ligatabellen (data/teams/<division>.json) runt de två lagen
//   Mötena      samma möten som kortet i kortregistret (rum-register.js), med
//               ställningen i formens rutor sedd från hemmalaget på bladet
// Lagets siffror först, motståndarnas sedan, som på resten av sajten. Dolda
// resultat (Spoiler) står som ?.
//
// Bladen ligger under varandra i kupongens ordning (2026-12-28): ett svep med fingret eller med två
// fingrar på styrplattan för fram nästa match nerifrån eller förra uppifrån, med samma sida framme
// (svepet i oppna). Går sidan att rulla rullar den först, och nästa svep vid kanten byter match.
// Sidan man har framme följer också med nästa gång bladet tas fram under besöket.
//
// Efter matchen (efter: protokollet, ett klick på en rad i protokollet i rum.js) är det
// samma blad med sidor om hur det gick, i den ordning man vill veta det:
//   Rättningen  allas tips i matchen i protokollets ordning – kupongen, gänget och Hasse –
//               och sedan datorns tecken och analysens tips, med tecknet överstruket med
//               märkpennan när det satt, datorns chans för det, poängen och spelkassan
//               (RumBlock.match räknar som protokollet); under dem datorn och spelbolagen
//               före avspark i kupongens rutor, med facit överstruket
//   Matchen     matchrutans Matchen (matchruta.js): målen, korten, bytena och
//               statistiken från ESPN
//   Prognos, Analys (tipset rättat), Startelvor och Tabellen som förut
// Sidan man har framme efter matchen följer med på samma sätt, för sig.
//
// En tidigare match (tidigare, sedan 2026-12-28): ett klick på en ruta i Form på Lagen lägger
// ett eget blad om den matchen ovanpå, på samma papper och med samma delar:
//   Matchen     målen med assist, utvisningarna och hur länge laget fick spela med en man
//               mindre, missade straffar och dem som byttes ut skadade, runt ställningen i
//               mitten; xG, stora chanser, skott och bollinnehav; och oddsen före avspark med
//               facit överstruket (Matchruta.tidigare i matchruta.js)
//   Startelvor  matchrutans startelvor med betygen, som efter matchen
// Krysset, Esc, bakåt och ett klick utanför lägger bort det översta bladet, och man är kvar
// i Form där man var. Rutan i formen behöver bara data-tidigare="h:0" (laget och platsen i
// d.teams.<lag>.senaste) och matchens match ur src/matches.js.
//
// RumMatchblad.load(id) → Promise med matchens fil (null om den inte går att hämta)
// RumMatchblad.fram({ inom, matcher, id, kupong, tillbaka, smal, calm, nar, efter, tips }) → blad: bladet för sig,
//   mitt i fönstret (hos Hasse Backe, från tv:n och från protokollet), se fram nedan
// RumMatchblad.oppna({ host, matcher, id, kupong, tillbaka, ut, calm, efter, bytt, tips }) → blad
//   host      där bladet läggs (kupongen i handen, eller lagret över baren)
//   matcher   omgångens matcher i kupongens ordning ({ id, home, away, kickoff, comp }),
//             för matchens nummer i bandet
//   tillbaka  dit krysset i bandet leder (kupongen, Hasse), ut() när man trycker på det
//   efter     protokollets sammanställning (RumBlock), matcher i dess ordning: bladet efter matchen
//   bytt(id)  när ett svep har tagit fram en annan match
//   tips      omgångens tecken (bladTips i rum.js), så att det går att tippa under alla flikar (rutorna nedan):
//             spel (hos Svenska Spel, eller null), las(id) → { tecken, kan: går att ändra, klar: klubbad } eller
//             null när matchen inte är med, tippa(id, s) → om det gick, kryss(id, s, klar) → krysset, klar() när
//             bladet är borta
//   blad.flik(n)  nästa eller förra sida, blad.ut(nu)  tar bort bladet, blad.el  bladet,
//   blad.id  dess match, blad.bak()  lägger bort en tidigare match som ligger ovanpå (sant om det fanns en),
//   blad.till(id)  byter match på plats, blad.tecken()  visar tecknen som de står på kupongen,
//   blad.fri()  om ett svep i sidled kan börja (fingret håller inte i bladet)

window.RumMatchblad = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dec = (x, d = 1) => (x == null ? '–' : x.toFixed(d).replace('.', ','));
  const crest = (name) => (window.Skoldar ? Skoldar.img(name) : '');
  const RES = { V: 'Vinst', O: 'Oavgjort', F: 'Förlust' };
  const MAN = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const dag = (s) => `${Number(s.slice(8, 10))} ${MAN[Number(s.slice(5, 7)) - 1]}`;
  const ar = (s) => `${dag(s)} ${s.slice(0, 4)}`;
  const fDag = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', day: 'numeric', month: 'long' });
  const dagen = (s) => (Number.isFinite(Date.parse(s)) ? fDag.format(new Date(s)) : '');
  const hides = (date) => Boolean(window.Spoiler && Spoiler.hidesDay && Spoiler.hidesDay(date));
  const g = (name) => (typeof window[name] === 'function' ? window[name] : null);
  const TZ = 'Europe/Stockholm';
  const fNar = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const fSkriven = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // Sidorna, i bladets ordning. Alla står alltid där, så att flikarna står still.
  const SIDOR = [['lagen', 'Lagen'], ['prognos', 'Prognos'], ['analys', 'Analys'], ['elvor', 'Startelvor'], ['tabellen', 'Tabellen'], ['moten', 'Mötena']];
  // efter matchen, från protokollet: hur det gick först
  const EFTER = [['rattning', 'Rättningen'], ['matchen', 'Matchen'], ['prognos', 'Prognos'], ['analys', 'Analys'], ['elvor', 'Startelvor'], ['tabellen', 'Tabellen']];
  // en tidigare match, från Form: alltid Matchen först
  const TIDIGARE = [['matchen', 'Matchen'], ['elvor', 'Startelvor']];
  let flik = 'lagen';
  let flikEfter = 'rattning';
  // bladets sidor och den som är framme, före eller efter matchen
  const sidor = (ctx) => (ctx.tidigare ? TIDIGARE : ctx.efter ? EFTER : SIDOR);
  const vald = (ctx) => (ctx.tidigare ? ctx.flik : ctx.efter ? flikEfter : flik);
  const valj = (ctx, id) => {
    if (ctx.tidigare) ctx.flik = id;
    else if (ctx.efter) flikEfter = id;
    else flik = id;
  };

  // Landskamperna (type 'intl'): gruppen i Nations League i stället för ligan, Nations League
  // hittills utan xG (finns inte för landslagen), marknadens prognos märkt som marknadens och
  // gruppens tabell ur data/landslag.json.
  const LAND = new Set(['unl', 'emk', 'vsk']);
  const arLand = (m, d) => Boolean((d && d.match && d.match.type === 'intl') || (m && LAND.has(m.comp)));
  // En ligamatch utanför England (type 'utland', UTLANDET i config/competitions.js): marknadens prognos,
  // ligans tabell ur matchens fil (ligatabell) och bara mötena i ligan.
  const arUtland = (d) => Boolean(d && d.match && d.match.type === 'utland');
  let landslag = null;
  const loadLandslag = () => {
    if (!landslag) {
      landslag = fetch('data/landslag.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
      landslag.catch(() => { landslag = null; });
    }
    return landslag;
  };

  const cache = new Map();
  const hamtad = new Map(); // (filerna som har kommit: ett blad som görs i ordning i förväg ritas då på en gång)
  function load(id) {
    if (!cache.has(id)) {
      const p = fetch(`data/match/${encodeURIComponent(id)}.json`, { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
        .then((d) => {
          if (!d) cache.delete(id);
          else hamtad.set(id, d);
          return d;
        });
      cache.set(id, p);
    }
    return cache.get(id);
  }

  // Hela procent som summerar till 100 (pct3 i app.js, samma regel som bygget).
  function hela(ps) {
    if (g('pct3')) return pct3(ps);
    const raw = ps.map((p) => p * 100);
    const out = raw.map(Math.floor);
    let left = 100 - out.reduce((a, b) => a + b, 0);
    raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
    return out;
  }
  // Odds som i matchbladet (fmtOdds och pctOdds i app.js).
  const fmt = (o) => (g('fmtOdds') ? fmtOdds(o) : o >= 100 ? String(Math.round(o)) : o.toFixed(2).replace('.', ','));
  const ur = (v) => (v ? fmt(100 / v) : '–');
  const tom = (t) => `<p class="rb-tom">${esc(t)}</p>`;
  // Laget i bladets snäva rader: i telefonen på höjden det kortare namnet, som på den smala
  // kupongen (.kort i rum-matchblad.css). form = till exempel genitiv, på båda namnen.
  const lagnamn = (n, form = (x) => x) => `<span class="lang">${esc(form(n))}</span><span class="kort">${esc(form(window.Papper ? Papper.kort(n) : n))}</span>`;

  // Bladets alla sidor är byggda av samma delar (rum-matchblad.css): en del börjar med
  // rubriken till vänster och det den säger till höger, och en hårlinje skiljer delarna åt.
  const rubrad = (t, hoger = '', title = '') => `<div class="rl-rubrad"><span class="rl-rub"${title ? ` title="${esc(title)}"` : ''}>${esc(t)}</span>` +
    `${hoger ? `<span class="rl-hoger">${hoger}</span>` : ''}</div>`;
  const del = (inne, cls = '') => `<section class="rl-del${cls ? ` ${cls}` : ''}">${inne}</section>`;
  const prick = (cls) => `<i class="rl-prick ${cls}"></i>`;

  // 1 X 2 ser likadant ut på Lagen och Prognos: kupongens tre rutor med oddset stort,
  // och under dem chansen i procent i stapeln. Efter matchen (facit: 0–2) är det protokollets
  // färger och inga andra: facit överstruket med märkpennan och de andra två rutorna svagare,
  // och chansen på skrivmaskin under varje ruta i stället för den färgade stapeln.
  function trio(lab, tal, p, facit = null, key = '') {
    const cls = (i) => (facit == null ? '' : i === facit ? ' ratt' : ' fel');
    const mp = (i) => (i === facit && window.RumBlock ? RumBlock.strykning(`${key}${i}`, 3) : '');
    const rutor = `<div class="rb-rutor">${tal.map((v, i) => `<span class="rb-ruta${cls(i)}" title="${esc(`${lab[i]}: ${p[i]} %${i === facit ? ' – facit' : ''}`)}">${mp(i)}<i>${'1X2'[i]}</i><b>${v}</b></span>`).join('')}</div>`;
    if (facit != null) return rutor + `<div class="rb-chanser">${p.map((v, i) => `<span${cls(i) ? ` class="${cls(i).trim()}"` : ''}>${v}&nbsp;%</span>`).join('')}</div>`;
    return rutor +
      `<div class="tug-stack">${p.map((v, i) => `<span class="s${i}" style="flex:${v} 1 0">${v >= 6 ? `${v}&nbsp;%` : ''}</span>`).join('')}</div>`;
  }

  // ---------- Lagen ----------

  // Chansen ur oddsen: spelbolagens odds som matchbladet visar dem, med
  // marginalen bortdragen i proportion (som marknaden i src/teamstats.js).
  function oddsen(d, m) {
    const b = g('bookOdds') ? bookOdds(d) : null;
    if (!b || !b.x || !b.x.every((x) => x > 1)) {
      const note = d.odds && d.odds.note;
      return del(`${rubrad('Spelbolagen')}<p class="rb-inga">${esc(note || 'Inga odds för matchen.')}</p>`);
    }
    const inv = b.x.map((x) => 1 / x);
    const sum = inv[0] + inv[1] + inv[2];
    const p = hela(inv.map((x) => x / sum));
    const odd = (x) => (g('odds') ? odds(x) : dec(x, 2));
    return del(rubrad(b.name, '', b.title) + trio([m.home, 'Oavgjort', m.away], b.x.map(odd), p));
  }

  // Mål och xG i ligan hittills, sida vid sida: lagets först, motståndarnas sedan.
  // xG kan sakna den senaste omgången (football-data.co.uk släpar), och då står
  // antalet matcher det gäller till höger om rubriken.
  function ligan(d, veil) {
    const T = [d.teams.home, d.teams.away];
    const land = arLand(null, d);
    const rec = (t) => t.record && t.record.all;
    const mal = (t, i) => {
      const r = rec(t);
      if (!r || !r.n) return '–';
      return veil[i] ? '?' : `${r.gf}–${r.ga}`;
    };
    const xg = (t, i) => {
      const x = t.xg;
      if (!x || !x.n) return '–';
      return veil[i] ? '?' : `${dec(x.f)}–${dec(x.a)}`;
    };
    // (landslagen och de utländska ligorna: vinster, oavgjorda och förluster i stället för xG)
    const vof = (t, i) => {
      const r = rec(t);
      if (!r || !r.n) return '–';
      return veil[i] ? '?' : `${r.w}–${r.d}–${r.l}`;
    };
    const kort = T.map((t, i) => {
      const r = rec(t);
      return t.xg && t.xg.n && !veil[i] && r && r.n !== t.xg.n ? t.xg.n : null;
    });
    const n = land ? [] : kort.filter(Boolean);
    const efter = !n.length ? ''
      : n.length === 1 ? `xG för ${esc(kort[0] ? d.match.home : d.match.away)}: ${n[0]} matcher`
        : n[0] === n[1] ? `xG: ${n[0]} matcher` : `xG: ${n[0]} och ${n[1]} matcher`;
    const rad = (label, f) => `<span class="rl-spegel"><span class="h">${f(T[0], 0)}</span><span class="mid">${label}</span><span class="a">${f(T[1], 1)}</span></span>`;
    const lg = T.map((t) => (t.league ? t.league.name : null));
    const liga = lg[0] !== lg[1] ? rad('Liga', (t) => esc(t.league ? t.league.name : 'okänd')) : '';
    const src = T.map((t) => t.xg && t.xg.source && t.xg.source.provider).filter(Boolean);
    const title = src.length ? ` title="${esc(`xG: ${[...new Set(src)].join(' och ')}`)}"` : '';
    if (arUtland(d) && !T.some((t) => t.xg && t.xg.n)) return del(rubrad('Ligan hittills') + liga + `<div class="rl-halvor">${rad('Mål', mal)}${rad('V–O–F', vof)}</div>`);
    if (land) return del(rubrad('Nations League hittills') + liga + `<div class="rl-halvor">${rad('Mål', mal)}${rad('V–O–F', vof)}</div>`, 'rl-landet');
    return del(rubrad('Ligan hittills', efter) + liga + `<div class="rl-halvor">${rad('Mål', mal)}${rad(`<span${title}>xG</span>`, xg)}</div>`);
  }

  // Lagnamnen i formen: korta nog för en kolumn. Är namnet ändå för långt skrivs det lite mindre (passa).
  const FORM_KORT = { 'Nottingham Forest': 'Forest', 'Crystal Palace': 'Palace', 'Bristol Rovers': 'Bristol R', 'Bristol City': 'Bristol C', 'Paris Saint-Germain': 'PSG',
    'Borussia Dortmund': 'Dortmund', 'Universitatea Craiova': 'Craiova', 'Plymouth Parkway': 'Parkway', 'AFC Rushden & Diamonds': 'Rushden', 'AFC Hornchurch': 'Hornchurch',
    'TSG Hoffenheim': 'Hoffenheim', 'SK Sturm Graz': 'Sturm Graz', Internazionale: 'Inter', 'Förenade Arabemiraten': 'Emiraten' };
  const formnamn = (n) => {
    const k = FORM_KORT[n] || Papper.kort(n);
    return k.length > 14 ? k.split(' ')[0] : k;
  };
  const passa = (txt, max) => `<span${txt.length > max ? ` style="font-size:${(max / txt.length).toFixed(2)}em"` : ''}>${esc(txt)}</span>`;

  // Formen: en kolumn per match, nyast till vänster; hemmamatcherna i övre raden och bortamatcherna i den undre, med
  // motståndaren ovanför. Blev någon utvisad får matchen en ram, och i den tomma änden sitter ett kort med laget,
  // spelaren och minuten: fyllt när laget själv blev en man kort, bara ram när motståndaren blev det. I telefonen ryms
  // bara lagets förkortning och minuten, och spelaren står på en rad under matcherna. En ruta leder till bladet om matchen.
  function form(name, t, cls, kod) {
    const list = (t && t.senaste) || [];
    const eget = formnamn(name);
    const bokst = (n, k) => (k && k.length < 5 ? k : String(n || '').slice(0, 3).toUpperCase());
    const laget = (r, x) => (r.v ? eget : formnamn(x.opponent));
    const korten = (x) => {
      const ett = x.rott.length === 1;
      return [1, 0].map((v) => {
        const rs = x.rott.filter((r) => r.v === v);
        if (!rs.length) return '';
        const rader = ett ? `<i>${passa(rs[0].n, 11.5)}</i><i>${passa(`utvisad ${rs[0].m}′`, 12)}</i>` : rs.map((r) => `<i>${passa(`${r.n} ${r.m}′`, 11.5)}</i>`).join('');
        return `<span class="rl-kort ${v ? 'v' : 'h'}"><span class="lang"><b>${passa(laget(rs[0], x), 9.2)}</b>${rader}</span>` +
          `<span class="kort"><b>${esc(v ? bokst(name, kod) : bokst(x.opponent, x.kod))}</b>${rs.map((r) => `<i>${r.m}′</i>`).join('')}</span></span>`;
      }).join('');
    };
    const ruta = (x, i) => {
      const where = `${x.home ? 'hemma' : 'borta'}${x.opponent ? ` mot ${x.opponent}` : ''}`;
      const at = `grid-column:${i + 2};grid-row:${x.home ? 1 : 2}`;
      const ut = !hides(x.date) && x.rott && x.rott.length ? x.rott : null;
      const mot = x.opponent ? `<em class="rl-mot"><span class="lang">${passa(formnamn(x.opponent), ut ? 10.8 : 11.5)}</span><span class="kort">${esc(bokst(x.opponent, x.kod))}</span></em>` : '';
      if (hides(x.date)) return `<span class="rl-m" style="${at}" title="Dold – du har valt att dölja resultat.">${mot}<b class="sp">?</b></span>`;
      const score = x.gf == null ? '' : `${x.gf}–${x.ga}`;
      const tip = `${dag(x.date)} · ${x.comp} · ${where}${score ? ` · ${score}` : ''}` +
        `${x.decided ? `, avgjord ${x.decided === 'straffar' ? 'på straffar' : 'i förlängning'}` : ''}` +
        `${x.xg ? ` · xG ${dec(x.xg[0])}–${dec(x.xg[1])}` : ''}${ut ? ut.map((r) => ` · ${r.v ? name : x.opponent}: ${r.n} utvisad ${r.m}′`).join('') : ''}`;
      const [tagg, till] = x.match && score && window.Matchruta && Matchruta.tidigare ? ['button', ` type="button" data-tidigare="${cls}:${i}"`] : ['span', ''];
      return `<${tagg} class="rl-m${ut ? ` utv ${x.home ? 'upp' : 'ner'}` : ''}"${till} style="${at}" title="${esc(`${RES[x.result] || 'Resultat saknas'}: ${tip}`)}">${mot}` +
        `<b class="${x.result || ''}">${score || '?'}</b>${x.xg ? `<small>${dec(x.xg[0])}–${dec(x.xg[1])}</small>` : ''}` +
        `${ut ? `<span class="rl-korten">${korten(x)}</span>` : ''}</${tagg}>`;
    };
    const bada = (home) => list.some((x) => x.home === home && x.rott && !hides(x.date) && new Set(x.rott.map((r) => r.v)).size > 1);
    const banor = list.length
      ? '<span class="rl-bana" style="grid-row:1">Hemma</span><span class="rl-bana" style="grid-row:2">Borta</span>' + list.map(ruta).join('')
      : '<span class="rl-inga">Inga tidigare matcher</span>';
    const rader = list.filter((x) => x.rott && !hides(x.date))
      .flatMap((x) => x.rott.map((r) => `<p>${esc(laget(r, x))}: ${esc(r.n)} utvisad ${r.m}′${r.v ? ` mot ${esc(formnamn(x.opponent))}` : ''}</p>`)).join('');
    return `<div class="rl-lag ${cls}"><span class="rl-namn">${prick(cls)}${esc(name)}</span><div class="rl-banor${bada(true) ? ' tva-upp' : ''}${bada(false) ? ' tva-ner' : ''}">${banor}</div>${rader ? `<div class="rl-utv">${rader}</div>` : ''}</div>`;
  }

  // (medRutor: oddsen står i rutorna under flikarna)
  function lagen(d, m, medRutor = false) {
    const T = [d.teams.home, d.teams.away];
    const veil = T.map((t) => (t.senaste || []).some((x) => hides(x.date)));
    return (medRutor ? '' : oddsen(d, m)) + ligan(d, veil) + del(rubrad('Form') + form(m.home, T[0], 'h', T[0].kod) + form(m.away, T[1], 'a', T[1].kod));
  }

  // ---------- Prognos ----------

  // Som matchbladets flik Prognos (forecastCard, journalCard och stepsCard i app.js):
  // en spelad match med prognos före avspark visar den, annars prognosen efter 90 minuter.
  // Efter matchen (från protokollet) är facit överstruket, och resultatet bland de troligaste.
  function prognos(d, m, ctx = {}) {
    const j = d.journal && d.journal.counted;
    const fore = Boolean(m.completed && j);
    const p = fore ? j : d.prediction;
    if (!p) return tom('Prognosmotorn gav ingen prognos för matchen.');
    if (p.status !== 'ok') return tom((p.reasons && p.reasons[0]) || 'Prognosen är okänd för matchen.');
    const w = hela(p.p);
    const goals = p.goals ? `${dec(p.goals[0])}–${dec(p.goals[1])}` : '–';
    const top = p.scores && p.scores.top ? p.scores.top.slice(0, 3) : [];
    const res = ctx.efter && fore ? facitAv(ctx) : null;
    const rad = res == null ? null : ctx.efter.sum.rader[ctx.efter.i];
    const blev = (t) => Boolean(rad && rad.mal === `${t.home}–${t.away}`);
    const mp = (t) => (blev(t) && window.RumBlock ? RumBlock.strykning(`topp${m.id}`, 2) : '');
    const tva = '<div class="rl-halvor">' +
      `<div>${rubrad('Förväntade mål')}<b class="rl-tal">${goals}</b></div>` +
      (top.length ? `<div>${rubrad('Troligast')}<span class="rb-topp">${top.map((t) => `<span class="rl-m${blev(t) ? ' blev' : ''}"><b>${mp(t)}<span>${t.home}–${t.away}</span></b><small>${fmt(1 / t.p)}</small></span>`).join('')}</span></div>` : '') +
      '</div>';
    // landskamperna och de utländska ligorna: marknadens prognos (oddsen utan spelbolagets marginal), inte modellens
    if (p.kind === 'marknaden') {
      const bolag = d.odds && d.odds.espn && d.odds.espn.provider;
      return del(rubrad('Marknadens prognos', esc(bolag ? `${bolag} utan marginal` : 'oddsen utan marginal')) + trio([m.home, 'Oavgjort', m.away], w.map(ur), w, res, `prog${m.id}`)) +
        del(tva) + del('<p class="rb-inga">Modellen räknar bara på klubblagen i England. ' + `${arUtland(d) ? 'Här' : 'För landskamperna'} är prognosen marknadens: ` +
          'oddsen utan spelbolagets marginal, och målen ur en Poissonmodell som stämmer med dem.</p>');
    }
    return del(rubrad(fore ? 'Prognos före avspark' : 'Prognos efter 90 minuter') + trio([m.home, 'Oavgjort', m.away], w.map(ur), w, res, `prog${m.id}`)) +
      del(tva) + (fore ? '' : steg(d, m));
  }

  // Vad drog åt vilket håll: startläget och sedan en stapel per del av modellen
  // åt det lag den hjälper (procentenheter på segerchansen), som stepsCard.
  function steg(d, m) {
    const st = d.prediction && d.prediction.steps;
    if (!st || st.length < 2) return '';
    const pulls = st.map((x, i) => {
      if (!i) return null;
      const d1 = x.p[0] - st[i - 1].p[0];
      const d2 = x.p[2] - st[i - 1].p[2];
      return { home: d1 >= d2, v: Math.round(Math.max(d1, d2) * 100) };
    });
    const skala = Math.max(8, ...pulls.map((p) => (p ? p.v : 0)));
    const gen = (n) => (/[sxz]$/i.test(n) ? n : `${n}s`);
    const start = hela(st[0].p);
    const rader = st.slice(1).map((x, k) => {
      const p = pulls[k + 1];
      let label = esc(x.label);
      if (x.label === 'Hemmaplan') label = `${lagnamn(m.home)} spelar hemma`;
      else if (x.label === m.home || x.label === m.away) label = `${lagnamn(x.label, gen)} anfall och försvar`;
      let spar = '<i class="rb-mitt"></i>';
      if (p.v >= 1) {
        const bredd = (p.v / skala) * 38;
        const [sida, cls, lag] = p.home ? ['right', 'h', m.home] : ['left', 'a', m.away];
        spar += `<i class="rb-drag ${cls}" style="${sida}:50%;width:${bredd.toFixed(1)}%"></i>` +
          `<b style="${sida}:calc(50% + ${bredd.toFixed(1)}% + 4px)" title="${esc(lag)}s segerchans +${p.v} procentenheter">+${p.v}</b>`;
      } else spar += '<b class="noll">±0</b>';
      return `<span class="rb-steg${p.v >= 1 ? '' : ' none'}"><span>${label}</span><span class="rb-spar">${spar}</span></span>`;
    }).join('');
    return del(rubrad('Vad drog åt vilket håll') +
      `<span class="rb-steg start"><span>Startpunkt</span><span class="tug-stack">${start.map((v, i) => `<span class="s${i}" style="flex:${v} 1 0">${v >= 14 ? ur(v) : ''}</span>`).join('')}</span></span>` +
      `<span class="rb-steg axel"><span></span><span class="rb-sidor"><span>← hjälper ${lagnamn(m.home)}</span><span>hjälper ${lagnamn(m.away)} →</span></span></span>${rader}`, 'rb-drar');
  }

  // ---------- Analys ----------

  // Fliken finns när matchen har en analys, och före avspark för omgångens matcher
  // (articleOn i app.js); här står sidan alltid, med en rad när analysen saknas.
  async function analysen(id) {
    try {
      return g('analysOf') ? await analysOf(id) : null;
    } catch {
      return null;
    }
  }
  const REF = /\[(\d+(?:, \d+)*)\]/g;
  function refs(t, sources) {
    const src = new Map((sources || []).map((s) => [String(s.n), s]));
    return esc(t).replace(REF, (x, ks) => `<sup>${ks.split(', ').map((k) => {
      const s = src.get(k);
      return s ? `<span title="${esc(`${s.source}: ${s.title}`)}">${k}</span>` : k;
    }).join(',')}</sup>`).replace(/(\d) %/g, '$1&nbsp;%');
  }
  function analys(d, m, a, ctx = {}) {
    if (a === undefined) return '<p class="rl-vant">Hämtar …</p>';
    if (!a) {
      const kommer = !m.completed && Date.parse(m.kickoff) > Date.now();
      return tom(kommer
        ? 'Analysen är inte klar än. Nya analyser skrivs måndag 17, onsdag 16, fredag 16 och lördag 11, så titta in igen då.'
        : 'Ingen analys av matchen.');
    }
    const skriven = a.writtenAt ? fSkriven.format(new Date(a.writtenAt)) : null;
    const kallor = (a.sources || []).length
      ? `<ol class="rb-kallor">${a.sources.map((s) => `<li value="${s.n}">${esc(s.title)} <span>${esc(s.source)}</span></li>`).join('')}</ol>` : '';
    let tips = '';
    const t = a.tip;
    const kommande = !m.completed && m.status === 'STATUS_SCHEDULED' && Date.parse(m.kickoff) > Date.now() && d.prediction && d.prediction.status === 'ok';
    // efter matchen (från protokollet): tipset står kvar när det skrevs före avspark, rättat – facit
    // överstruket med märkpennan som i protokollet, och om det satt till höger om rubriken
    const res = ctx.efter && tipsetAv(a, m) ? facitAv(ctx) : null;
    if (t && (kommande || res != null)) {
      const alla = t.signs && t.signs.length === 3;
      const ring = (i) => (!alla && t.signs.includes(i) && window.Papper ? Papper.ring(`penna${m.id}${i}`, 'rb-ring', 23) : '');
      const cls = (i) => (res == null ? '' : i === res ? ' ratt' : ' fel');
      const mp = (i) => (i === res && window.RumBlock ? RumBlock.strykning(`tips${m.id}${i}`, 1) : '');
      // raden i marginalen efter rutorna: vid ett av två intilliggande tecken skulle nästa ruta täcka den
      const rutor = `<span class="rb-tecken">${[0, 1, 2].map((i) => `<span class="rb-tecknet${cls(i)}">${mp(i)}<b>${'1X2'[i]}</b>${ring(i)}</span>`).join('')}` +
        `${t.note ? `<em>${esc(t.note)}</em>` : ''}</span>`;
      const text = t.text.split(/\n\s*\n/).filter((x) => x.trim()).map((x) => `<p>${refs(x.trim(), t.sources)}</p>`).join('');
      const dom = res == null ? '' : `Facit <b>${'1X2'[res]}</b> · ${t.signs.includes(res) ? 'satt' : 'satt inte'}`;
      tips = del(rubrad('Tipset', dom) + (t.signs && t.signs.length ? rutor : '') + text, 'rb-tipset');
    }
    const art = del(rubrad(a.author ? `Av ${a.author}` : 'Analysen', skriven ? esc(skriven) : '') +
      `<h3>${esc(a.title)}</h3>${a.lead ? `<p class="rb-ingress">${refs(a.lead, a.sources)}</p>` : ''}` +
      (a.paragraphs || []).map((x) => `<p>${refs(x, a.sources)}</p>`).join('') + kallor, 'rb-art');
    // (efter matchen vill man först se hur tipset gick)
    return res != null ? tips + art : art + tips;
  }

  // ---------- Startelvor ----------

  // Matchrutans flik (matchruta.js): planen med elvorna, och under den avbytarna och
  // vilka som saknas. Domaren står sist, som i matchrutan.
  function elvor(d, m) {
    if (!window.Matchruta) return tom('Startelvorna går inte att visa just nu.');
    const alt = d.teams && !d.tidigare && g('absentees') ? absentees(d) : null;
    const dom = d.referee && !d.referee.unknown && d.referee.name ? `<p class="rb-domare"><span>Domare</span> ${esc(d.referee.name)}</p>` : '';
    return Matchruta.lineupPane(m, alt) + dom;
  }

  // ---------- Tabellen ----------

  // Ligatabellen runt lagen: två lag på var sida om dem, och ligger de långt ifrån
  // varandra ett utdrag kring vart och ett. Samma rader som Tabellen i matchrutan
  // (leagueTable i app.js).
  function utdrag(rows, at) {
    const spann = [];
    for (const i of [...new Set(at)].filter((x) => x >= 0).sort((a, b) => a - b)) {
      const s = [Math.max(0, i - 2), Math.min(rows.length, i + 3)];
      const sist = spann[spann.length - 1];
      if (sist && s[0] <= sist[1] + 1) sist[1] = Math.max(sist[1], s[1]);
      else spann.push(s);
    }
    return spann;
  }
  function tabell(T, keys) {
    const rows = T.teams;
    const at = keys.map((k) => rows.findIndex((r) => r.key === k));
    const spann = utdrag(rows, at);
    if (!spann.length) return '';
    const gap = '<tr class="gap"><td colspan="9">⋯</td></tr>';
    let body = spann[0][0] > 0 ? gap : '';
    spann.forEach(([a, b], k) => {
      if (k) body += gap;
      for (const r of rows.slice(a, b)) {
        const mine = keys.indexOf(r.key);
        const gd = r.gd > 0 ? `+${r.gd}` : r.gd < 0 ? `−${-r.gd}` : '0';
        body += `<tr${mine >= 0 ? ` class="mine ${mine ? 'a' : 'h'}"` : ''}><td class="c">${r.rank}</td><td class="lag">${mine >= 0 ? prick(mine ? 'a' : 'h') : ''}${esc(r.name)}</td>` +
          `<td>${r.m}</td><td class="sm">${r.w}</td><td class="sm">${r.d}</td><td class="sm">${r.l}</td><td class="sm">${r.gf}–${r.ga}</td><td>${gd}</td>` +
          `<td class="p">${r.pts}${r.ded ? `<sup title="${r.ded} poängs avdrag">*</sup>` : ''}</td></tr>`;
      }
    });
    if (spann[spann.length - 1][1] < rows.length) body += gap;
    return `<table class="rb-tabell"><thead><tr><th class="lag" colspan="2">${esc(T.name)}</th><th title="Spelade">S</th><th class="sm" title="Vunna">V</th>` +
      `<th class="sm" title="Oavgjorda">O</th><th class="sm" title="Förlorade">F</th><th class="sm">Mål</th><th title="Målskillnad">+/−</th><th title="Poäng">P</th></tr></thead><tbody>${body}</tbody></table>`;
  }
  // Landskamperna: gruppen i Nations League (data/landslag.json), hela, med lagen markerade.
  async function gruppen(d) {
    const T = [d.teams.home, d.teams.away];
    const keys = T.map((t) => t.key);
    const ids = [...new Set(T.map((t) => (t.table && t.table.group) || (t.land && t.land.grupp)).filter(Boolean))];
    if (!ids.length) return tom('Lagen har ingen grupp i Nations League.');
    try {
      const L = await loadLandslag();
      const out = ids.map((id) => {
        const G = (L.grupper || []).find((x) => x.id === id);
        if (!G) return '';
        return tabell({
          name: `Nations League · ${G.namn}`,
          teams: G.lag.map((x) => ({ key: `land:${x.espnId}`, rank: x.rank, name: x.lag, m: x.played, w: x.won, d: x.drawn, l: x.lost, gf: x.gf, ga: x.ga, gd: x.gd, pts: x.points })),
        }, keys);
      }).join('');
      return out || tom('Gruppens tabell är okänd.');
    } catch {
      return tom('Tabellen går inte att hämta just nu.');
    }
  }
  async function tabellen(d) {
    if (arLand(null, d)) return gruppen(d);
    const egen = arUtland(d) ? d.ligatabell : null;
    const ids = egen ? [egen.comp] : g('tableDivs') ? tableDivs(d) : [];
    if (!ids.length) return tom('Lagen spelar inte i någon av ligorna som har en tabell här.');
    const keys = [d.teams.home.key, d.teams.away.key];
    try {
      const files = egen ? [egen] : await Promise.all(ids.map((id) => (g('loadTable') ? loadTable(id) : Promise.reject(new Error('saknas')))));
      const ms = window.Spoiler && Spoiler.on() ? await Spoiler.matches() : null;
      return files.map((T, i) => {
        if (T.unknown || !T.teams) return `${rubrad(T.name || ids[i])}${tom('Tabellen är okänd.')}`;
        if (ms) {
          const recent = ms.filter((x) => x.comp === T.comp && Spoiler.hides(x.kickoff));
          const n = recent.filter(Spoiler.hidden).length;
          const key = `div:${T.comp}:${recent.map((x) => x.id).sort().join(',')}`;
          if (n && !Spoiler.isShown(key)) {
            return `<div class="rb-dolt"><p>${n} ${n === 1 ? 'match' : 'matcher'} i ${esc(T.name)} är dolda, och tabellen räknar med resultaten.</p>` +
              `<button type="button" class="rl-vag" data-visa="${esc(key)}">Visa ändå</button></div>`;
          }
        }
        return tabell(T, keys);
      }).join('');
    } catch (err) {
      return tom('Tabellen går inte att hämta just nu.');
    }
  }

  // ---------- Mötena ----------

  // Samma möten som kortet i kortregistret (motet i rum-register.js): säsongens och
  // de tidigare de senaste fem åren, de senaste först, och hemmalagets V–O–F i dem.
  function moten(d, m) {
    const list = [
      ...(d.meetings || []).filter((x) => x.score).map((x) => ({ t: Date.parse(x.kickoff), x, when: x.kickoff.slice(0, 10), comp: x.compShort, hide: hides(x.kickoff.slice(0, 10)) })),
      ...((d.pastMeetings && d.pastMeetings.list) || []).filter((x) => x.score).map((x) => ({ t: Date.parse(x.date), x, when: x.date, comp: x.compShort, hide: false })),
    ].sort((a, b) => b.t - a.t);
    if (!list.length && arUtland(d)) return tom(d.pastMeetings ? 'Lagen har inte mötts i ligan de senaste fem åren.' : 'Lagen har inte mötts i ligan i år, och de äldre mötena är okända.');
    if (!list.length) return tom('Lagen har inte mötts de senaste fem åren.');
    const n = { V: 0, O: 0, F: 0 };
    const letter = (x) => {
      const s = x.score90 || x.score;
      const [f, a] = x.home === m.home ? [s.home, s.away] : [s.away, s.home];
      return f > a ? 'V' : f < a ? 'F' : 'O';
    };
    // Laget i lagens färg, och ställningen i formens stämplade ruta sedd från hemmalaget på bladet.
    const lag = (namn) => (namn === m.home ? prick('h') : namn === m.away ? prick('a') : '');
    const rows = list.map(({ x, when, comp, hide }) => {
      const res = letter(x);
      if (!hide) n[res]++;
      return `<span class="rb-mote"><span class="nar">${esc(ar(when))}</span><span class="tav">${esc(comp || '')}</span><span class="h"><span>${lagnamn(x.home)}</span>${lag(x.home)}</span>` +
        `<b class="${hide ? 'sp' : res}">${hide ? '?' : `${x.score.home}–${x.score.away}`}</b><span class="a">${lag(x.away)}<span>${lagnamn(x.away)}</span></span></span>`;
    }).join('');
    return `<div class="rb-moten">${rubrad('Tidigare möten', `${prick('h')}${lagnamn(m.home)} <b>${n.V} V · ${n.O} O · ${n.F} F</b>`)}${rows}</div>`;
  }

  // ---------- efter matchen: Rättningen ----------

  // Facit i matchen bladet gäller (0–2), eller null.
  const facitAv = (ctx) => {
    const r = ctx.efter && ctx.efter.sum.rader[ctx.efter.i];
    return r && r.res != null ? r.res : null;
  };
  // Analysens tecken ('1X') när tipset är skrivet före avspark – då står det för något –, annars ''.
  function tipsetAv(a, m) {
    const t = a && a.tip;
    if (!t || !Array.isArray(t.signs) || !t.signs.length) return '';
    return Date.parse(a.writtenAt) < Date.parse(a.avspark || m.kickoff) ? t.signs.map((n) => '1X2'[n]).join('') : '';
  }
  const procent = (p) => `${Math.round(p * 100)}&nbsp;%`;

  // Allas tips i matchen (RumBlock.match): en rad per spalt i protokollet, i samma ordning, och sedan datorns
  // tecken och analysens tips som jämförelse. Tecknet på skrivmaskin, överstruket med märkpennan när det satt
  // och svagare när det inte satt, som i protokollet. Ingen rödpenna här: att ingen annan i gänget hade rätt står
  // bara när man pekar på raden.
  function tipsen(ctx, x, a) {
    const { sum } = ctx.efter;
    const key = `${sum.id || sum.nr || ''}:${x.r.nr}:`;
    const sp = (t, title) => `<span class="rr-h"${title ? ` title="${esc(title)}"` : ''}>${t}</span>`;
    // rubriken och hur många som hade rätt står på samma rad som kolumnernas namn
    const ratt = x.r.tecken && x.av ? `<span class="rr-av">${x.ratt} av ${x.av} rätt</span>` : '';
    const huvud = `<span class="rr-rad rr-huvud"><span class="rr-rub"><span class="rl-rub">Tipsen</span>${ratt}</span>${sp('Tecken')}` +
      `${sp('Chans', 'Datorns chans för tecknet före avspark')}${sp('Poäng', 'Så stor del av svenska folket som resultatet slog ut, minus vad tecknen kostade')}${sp('Kassan', '10 kr på tipset till datorns odds')}</span>`;
    const forfattare = String((a && a.author) || 'analysen').replace(/\s*\(påhittad\)\s*$/, '');
    const rad = (t, k) => {
      const vem = t.id === 'D' ? '<span class="rr-ik dator" aria-hidden="true"><i></i></span>'
        : t.id === 'A' ? '<span class="rr-ik art" aria-hidden="true"></span>' : RumBlock.portratt(sum, t);
      const tecken = t.t ? `${t.ok ? RumBlock.strykning(`${key}${t.id}`, t.t.length) : ''}<i>${esc(t.t)}</i>` : '<i>–</i>';
      const chans = t.prob == null ? '' : t.schablon ? `<span title="Datorn gav ingen prognos för matchen, så chansen är schablonen">≈${procent(t.prob)}</span>` : procent(t.prob);
      const om = !t.t ? `${t.namn}: inget tips`
        : `${t.id === 'A' ? `Tipset av ${forfattare}` : t.namn}: ${t.t} – ${t.ok ? 'satt' : t.fel ? 'satt inte' : 'inte avgjord'}${t.ensam ? ', ensam rätt i gänget' : ''}`;
      const forsta = t.jmf && !(x.tips[k - 1] || {}).jmf;
      return `<span class="rr-rad${t.id === 'K' ? ' k' : ''}${forsta ? ' jmf' : ''}${t.t ? '' : ' tom'}" title="${esc(om)}">` +
        `<span class="rr-vem">${vem}<span class="rr-namn">${esc(t.namn)}</span></span>` +
        `<span class="rr-t${t.ok ? ' ratt' : ''}${t.fel ? ' fel' : ''}">${tecken}</span><span class="rr-ch">${chans}</span>` +
        `<span class="rr-po">${t.pts == null ? '' : RumBlock.poang(t.pts)}</span><span class="rr-kr">${t.kassa == null ? '' : `${RumBlock.kr(t.kassa)}&nbsp;kr`}</span></span>`;
    };
    return del(`<div class="rr-tips">${huvud}${x.tips.map(rad).join('')}</div>`, 'rr-tipsen');
  }

  // Spelbolagens odds före avspark (b = { name, title, x: [1, X, 2] }) i kupongens rutor, med
  // facit (res 0–2) överstruket och vad det betalade till höger om rubriken.
  function bolagen(b, lab, res, key) {
    const inv = b.x.map((v) => 1 / v);
    const sum = inv[0] + inv[1] + inv[2];
    const odd = (v) => (g('odds') ? odds(v) : dec(v, 2));
    return rubrad(b.name, res == null ? '' : `<b>${'1X2'[res]}</b> betalade ${odd(b.x[res])}`, b.title) +
      trio(lab, b.x.map(odd), hela(inv.map((v) => v / sum)), res, key);
  }

  // Datorn och spelbolagen före avspark, sida vid sida i kupongens rutor (som på Prognos och Lagen), med facit
  // överstruket: hur troligt datorn tyckte att det var, och vad det betalade.
  function fore(ctx, x, d) {
    const { m } = ctx;
    const res = x.r.res;
    const lab = [m.home, 'Oavgjort', m.away];
    const key = `${ctx.efter.sum.id || ''}:${x.r.nr}:`;
    const dator = x.pr
      ? rubrad('Datorn', res == null ? '' : `<b>${'1X2'[res]}</b> fick ${x.pr[res]}&nbsp;%`, 'Datorns prognos före avspark') + trio(lab, x.pr.map(ur), x.pr, res, `${key}d`)
      : rubrad('Datorn') + '<p class="rb-inga">Datorn gav ingen prognos för matchen.</p>';
    let bolag;
    if (d === undefined) bolag = `${rubrad('Spelbolagen')}<p class="rb-inga">Hämtar …</p>`;
    else {
      const b = d && g('bookOdds') ? bookOdds(d) : null;
      if (!b || !b.x || !b.x.every((v) => v > 1)) bolag = `${rubrad('Spelbolagen')}<p class="rb-inga">${esc((d && d.odds && d.odds.note) || 'Inga odds för matchen.')}</p>`;
      else bolag = bolagen(b, lab, res, `${key}b`);
    }
    return del(`<div class="rl-halvor rr-fore"><div>${dator}</div><div>${bolag}</div></div>`);
  }

  function rattningen(ctx, d, a) {
    const x = window.RumBlock && RumBlock.match ? RumBlock.match(ctx.efter.sum, ctx.efter.i, { analysen: tipsetAv(a, ctx.m) }) : null;
    if (!x) return tom('Rättningen går inte att visa just nu.');
    return tipsen(ctx, x, a) + fore(ctx, x, d);
  }

  // ---------- efter matchen: Matchen ----------

  // Matchrutans flik Matchen (matchruta.js): målen, korten, bytena och statistiken från ESPN, hämtade när
  // sidan tas fram. Utan matchens fil räcker matchen själv.
  function matchenSida(sida, ctx, d) {
    const { m } = ctx;
    const c = g('compOf') ? compOf(m.comp) : null;
    if (!window.Matchruta || !c || !c.espn) {
      sida.innerHTML = tom('Matchen går inte att visa här.');
      return;
    }
    sida.innerHTML = Matchruta.eventsPane(d && d.match ? d.match : m);
    ctx.lever = () => Matchruta.hydrate(sida, d && d.match ? d : { match: m, squads: {} }, c.espn);
    if (!ctx.vantar) ctx.lever();
    else Matchruta.forbered(sida, d && d.match ? d : { match: m, squads: {} }, c.espn);
  }

  // ---------- en tidigare match, från Form ----------

  // Matchen som en rad i formen gäller, med det som bladet behöver. t = lagets del i
  // matchens fil, namn = laget på bladet, x = raden i t.senaste.
  function tidigareMatch(t, namn, x) {
    const s = x.match.slut || (x.home ? [x.gf, x.ga] : [x.ga, x.gf]);
    const xg = x.xg && (x.home ? x.xg : [x.xg[1], x.xg[0]]);
    return {
      id: x.match.id, comp: x.match.comp, espn: x.match.espn, kickoff: x.match.kickoff, land: Boolean(t.land),
      home: x.home ? namn : x.opponent, away: x.home ? x.opponent : namn,
      completed: true, status: 'STATUS_FULL_TIME', score: { home: s[0], away: s[1] },
      // efter 90 minuter, som tipset rättas: 0–2
      res: x.result === 'O' ? 1 : (x.result === 'V') === x.home ? 0 : 2,
      namn: x.match.namn, avgjord: x.decided, straffar: x.match.straffar || null, xg: xg || null,
    };
  }

  // Händelserna runt ställningen: hemmalagets till vänster och bortalagets till höger, i
  // tidsordning, med halvtid (och förlängningen) som en linje.
  function forloppet(m, lista) {
    const slut = m.avgjord ? 120 : 90;
    const ute = { true: 0, false: 0 };
    const MAN_KVAR = ['tio man', 'nio man', 'åtta man', 'sju man'];
    const linje = (t) => `<div class="rt-linje"><span>${t}</span></div>`;
    const IK = {
      mal: '<i class="mr-b goal"></i>', sjalvmal: '<i class="mr-b goal own"></i>', rott: '<i class="mr-b rc"></i>', andra: '<i class="mr-b rc rt-andra" title="Andra gula kortet"></i>',
      miss: '<i class="rt-miss"></i>', skada: '<i class="rt-skada"></i>',
    };
    const rad = (e) => {
      let under = '';
      if (e.typ === 'mal') under = e.sjalvmal ? 'självmål' : e.straff ? 'straff' : e.assist ? `assist ${esc(e.assist)}` : '';
      else if (e.typ === 'miss') under = 'missad straff';
      else if (e.typ === 'skada') under = 'skadad';
      else {
        const kvar = slut - e.bas;
        const man = MAN_KVAR[ute[e.hemma]++] || '';
        if (man && kvar > 0) under = `${man} i ${kvar} min`;
      }
      const cell = `<div class="rt-cell">${IK[e.sjalvmal ? 'sjalvmal' : e.andra ? 'andra' : e.typ]}<span class="rt-min">${esc(e.min)}′</span>` +
        `<span class="rt-text"><b>${esc(e.namn)}</b>${under ? `<small>${under}</small>` : ''}</span></div>`;
      return `<div class="rt-rad ${e.hemma ? 'h' : 'a'}">${e.hemma ? cell : '<div></div>'}<b class="rt-st">${e.typ === 'mal' ? `${e.h}–${e.a}` : ''}</b>${e.hemma ? '<div></div>' : cell}</div>`;
    };
    let h = '';
    let delat = 0;
    for (const e of lista) {
      if (delat < 1 && e.bas > 45) { h += linje('Halvtid'); delat = 1; }
      if (delat < 2 && e.bas > 90) { h += linje('Förlängning'); delat = 2; }
      h += rad(e);
    }
    if (delat < 1) h += linje('Halvtid');
    if (m.avgjord && delat < 2) h += linje('Förlängning');
    if (m.straffar) h += linje(`Straffar ${m.straffar[0]}–${m.straffar[1]}`);
    const mal = m.score.home + m.score.away;
    return !lista.some((e) => e.typ === 'mal') && mal ? '<p class="rb-inga">Målen går inte att hämta för matchen.</p>' + (lista.length ? h : '') : h;
  }

  // Lagens siffror mot varandra, med en stapel åt var sitt håll: hur stor del av båda lagens
  // som var lagets. Den som hade mest är mörk.
  function siffrorna(m, s) {
    const rader = [['xG', m.xg || s.xg, 2], ['Stora chanser', s.chanser], ['Skott', s.skott], ['Skott på mål', s.mal], ['Bollinnehav', s.boll, null]];
    const tal = (v, d) => (d === null ? `${Math.round(v)}&nbsp;%` : d ? dec(v, d) : String(v));
    return rader.filter(([, v]) => v).map(([namn, [h, a], d]) => {
      const del1 = (v) => (h + a > 0 ? (v / (h + a)) * 100 : 0).toFixed(1);
      return `<div class="rt-siffra${h > a ? ' h' : a > h ? ' a' : ''}"><i><u style="width:${del1(h)}%"></u></i><b>${tal(h, d)}</b><span>${namn}</span><b>${tal(a, d)}</b><i><u style="width:${del1(a)}%"></u></i></div>`;
    }).join('');
  }

  function tidigareSida(ctx) {
    const { m, r, d } = ctx;
    if (!r || r.error) return tom('Matchen går inte att hämta just nu.');
    const sif = siffrorna(m, r.stats);
    const b = (d && g('bookOdds') && bookOdds(d)) || (r.odds ? { name: 'Spelbolagen', x: r.odds } : null);
    return del(forloppet(m, r.handelser), 'rt-forlopp') + (sif ? del(rubrad('Statistik') + sif) : '') +
      (b && b.x && b.x.every((v) => v > 1) ? del(bolagen(b, [m.home, 'Oavgjort', m.away], m.res, `tid${m.id}`)) : '');
  }

  // ---------- rutorna: tippa under alla flikar ----------
  //
  // Under flikarna, på alla sidor (2026-12-28, "välja hur man ska betta på matchen under alla de här flikarna"):
  // oddsen i rutorna 1, X och 2 som går att kryssa i, och under dem Favoritskap och Svenska folket som två
  // staplar, så att det syns var de skiljer sig åt. Kryssen är kupongens egna. Siffrorna är Svenska Spels, samma
  // som på gängets kupong (Folket i folket.js); saknas de är oddsen och favoritskapet spelbolagens. Rutorna tar
  // platsen från spelbolagens del på Lagen, som bara står där när matchen inte är med i omgången.
  function siffrorna1X2(ctx) {
    const { spel } = ctx.tips;
    const i = spel && window.Folket ? Folket.info(spel) : null;
    const x = (i && i.rader[String(ctx.m.id)]) || {};
    const vantar = Boolean(spel && window.Folket && !i);
    const b = !vantar && ctx.d && g('bookOdds') ? bookOdds(ctx.d) : null;
    const bx = b && b.x && b.x.every((v) => v > 1) ? b.x : null;
    const sum = bx ? bx.reduce((s, v) => s + 1 / v, 0) : 0;
    const titlar = window.Folket && Folket.titlar ? Folket.titlar(i) : [];
    return {
      odds: x.odds || bx,
      fav: x.fav || (x.odds || !bx ? null : hela(bx.map((v) => 1 / v / sum))),
      folket: x.folket || null,
      titel: [x.odds ? titlar[1] : bx ? b.title || b.name : '', titlar[2] || '', titlar[0] || ''],
    };
  }
  const stapel = (v) => (v ? v.map((t, i) => {
    const n = Math.round(t);
    return `<span class="s${i}${n < 10 ? ' liten' : ''}" style="flex:${t} 1 0">${n >= 2 ? `${n}<u>&nbsp;%</u>` : ''}</span>`;
  }).join('') : '');
  function rutorna(ctx) {
    const { m, tips } = ctx;
    const nu = tips && tips.las(String(m.id));
    if (!nu) return '';
    const lab = [m.home, 'Oavgjort', m.away];
    const tagg = nu.kan ? 'button type="button"' : 'span';
    const ruta = (s, i) => `<${tagg} class="bt-ruta" data-tips="${s}" aria-label="${esc(`${s}: ${lab[i]}`)}"><i>${s}</i><b></b></${nu.kan ? 'button' : 'span'}>`;
    return `<div class="rb-tippa" role="group" aria-label="Tecknen">` +
      `<span class="bt-ord">Odds</span>${[...'1X2'].map(ruta).join('')}` +
      '<span class="bt-ord">Favoritskap</span><span class="tug-stack" data-tal="fav"></span>' +
      `${tips.spel ? '<span class="bt-ord">Svenska folket</span><span class="tug-stack" data-tal="folket"></span>' : ''}</div>`;
  }
  // Siffrorna i rutorna och staplarna: platsen finns från början, så att inget flyttar sig när de kommer.
  function stallSiffror(el, ctx) {
    const t = el.querySelector('.rb-tippa');
    if (!t) return;
    const x = siffrorna1X2(ctx);
    const odd = (v) => (g('odds') ? odds(v) : dec(v, 2));
    t.querySelectorAll('.bt-ruta b').forEach((b, i) => { b.textContent = x.odds ? odd(x.odds[i]) : ''; });
    for (const s of t.querySelectorAll('[data-tal]')) s.innerHTML = stapel(x[s.dataset.tal]);
    t.querySelectorAll('.bt-ord').forEach((o, i) => { o.title = x.titel[i]; });
  }
  // Kryssen som de står på kupongen; ny: tecknet som nyss kryssades i, vars streck dras.
  function stallTecken(el, ctx, ny = null, still = true) {
    const t = el.querySelector('.rb-tippa');
    const nu = t && ctx.tips.las(String(ctx.m.id));
    if (!nu) return;
    for (const r of t.querySelectorAll('.bt-ruta')) {
      const s = r.dataset.tips;
      const pa = nu.tecken.includes(s);
      r.classList.toggle('pa', pa);
      if (r.tagName === 'BUTTON') r.setAttribute('aria-pressed', String(pa));
      const gammalt = r.querySelector('.kryss:not(.ut)');
      if (gammalt && pa && gammalt.classList.contains('kula') === Boolean(nu.klar)) continue;
      if (gammalt && (pa || still)) gammalt.remove();
      else if (gammalt) {
        gammalt.classList.add('ut');
        gammalt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).finished.then(() => gammalt.remove(), () => gammalt.remove());
      }
      if (!pa) continue;
      r.firstElementChild.insertAdjacentHTML('beforeend', ctx.tips.kryss(String(ctx.m.id), s, nu.klar));
      if (s !== ny || still) continue;
      r.querySelectorAll('.kryss:not(.ut) path').forEach((p, i) => p.animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], { duration: 120, delay: 170 * i, easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'backwards' }));
    }
  }

  // ---------- bladet ----------

  // Mellan lagen: tiden och tävlingen, och över dem resultatet när matchen är spelad
  // (inte när resultaten är dolda), som i biljetten överst i matchbladet.
  function mellan(m) {
    const comp = g('compOf') ? compOf(m.comp) : null;
    // (en match ur ett gammalt protokoll kan sakna avsparken)
    const t = Date.parse(m.kickoff);
    const klart = m.completed && m.score && !(window.Spoiler && Spoiler.hidden(m));
    // en tidigare match: dagen står i bandet, och hur den avgjordes om det inte var på 90 minuter
    if (m.espn) return `<b>${m.score.home}–${m.score.away}</b><small>${esc(m.avgjord === 'straffar' ? 'efter straffar' : m.avgjord ? 'efter förlängning' : Number.isFinite(t) ? fNar.format(new Date(t)) : '')}</small>`;
    // en landskamp: tävlingen och gruppen utskrivna (Nations League · Grupp B4) under tiden
    if (arLand(m) && comp) {
      const grupp = [comp.name, m.round || m.group || ''].filter(Boolean).join(' · ');
      return `${klart ? `<b>${m.score.home}–${m.score.away}</b>` : `<small>${esc(Number.isFinite(t) ? fNar.format(new Date(t)) : '')}</small>`}` +
        `<small class="rl-grupp">${esc(grupp)}</small>`;
    }
    const nar = [Number.isFinite(t) ? fNar.format(new Date(t)) : '', comp && comp.short ? comp.short : ''].filter(Boolean).join(' · ');
    return `${klart ? `<b>${m.score.home}–${m.score.away}</b>` : ''}<small>${esc(nar)}</small>`;
  }

  // Ett lagnamn som inte ryms överst (Bosnien & Hercegovina bredvid tävlingen och gruppen) står
  // med det kortare namnet, som i telefonen.
  function trangt(el) {
    for (const b of el.querySelectorAll('.rl-t b')) {
      b.classList.remove('trang');
      if (b.scrollWidth > b.clientWidth + 1) b.classList.add('trang');
    }
  }

  function topp(ctx) {
    const { m, nr, kupong } = ctx;
    // (en tidigare match: tävlingen och dagen, kortare i telefonen)
    const tavling = esc((m.namn || 'Tidigare match').toUpperCase());
    const band = ctx.tidigare
      ? `<small><span class="lang">MATCHFIXARNA · ${tavling}</span><span class="kort">${tavling}</span></small><b><span class="lang">${esc(dagen(m.kickoff))}</span><span class="kort">${esc(dag(m.kickoff))}</span></b>`
      : `<small>MATCHFIXARNA · ${esc(kupong ? kupong.toUpperCase() : 'KUPONG')}</small><b>Match ${nr}</b>`;
    return `<span class="band">${band}` +
      `<button type="button" class="rl-stang" data-ut aria-label="${esc(`Tillbaka till ${ctx.tillbaka}`)}" title="${esc(`Tillbaka till ${ctx.tillbaka}`)}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg></button></span>` +
      `<div class="rl-topp"><span class="rl-t h">${crest(m.home)}<b>${lagnamn(m.home)}</b></span>` +
      `<span class="rl-nar">${mellan(m)}</span><span class="rl-t a"><b>${lagnamn(m.away)}</b>${crest(m.away)}</span></div>` +
      `<div class="rb-flikar${ctx.efter ? ' efter' : ''}${ctx.tidigare ? ' tva' : ''}" role="tablist" aria-label="Matchbladet">${sidor(ctx).map(([id, namn]) =>
        `<button type="button" role="tab" data-flik="${id}" aria-selected="${id === vald(ctx)}"${id === vald(ctx) ? '' : ' tabindex="-1"'}>${namn}</button>`).join('')}</div>${rutorna(ctx)}` +
      '<div class="rb-sida" role="tabpanel" tabindex="-1"></div>';
  }

  // Sidan som är framme: först det som finns (Hämtar … medan matchens fil kommer),
  // sedan det som hämtas för just den sidan.
  async function rita(el, ctx) {
    const sida = el.querySelector('.rb-sida');
    const nu = vald(ctx);
    const m = ctx.m;
    // (det som uppdaterar elvorna och händelserna, om sidan har dem. Matchruta har en åt gången, och det är bladet
    // som är framme: ett blad i väntan får sina när det kommer fram, svepet i oppna)
    ctx.lever = null;
    sida.dataset.sida = nu;
    sida.scrollTop = 0;
    el.querySelector('.rl-nar').innerHTML = mellan(m);
    for (const b of el.querySelectorAll('[data-flik]')) {
      const on = b.dataset.flik === nu;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    const kvar = () => el.isConnected && sida.dataset.sida === nu;
    const d = ctx.d;
    // efter matchen: Rättningen räknas ur protokollet och står direkt, och spelbolagen och analysens tips
    // fylls i när matchens fil och analyserna har kommit; Matchen hämtar sitt själv
    if (nu === 'rattning') {
      sida.innerHTML = rattningen(ctx, d, ctx.a);
      if (ctx.a !== undefined) return;
      ctx.a = await analysen(m.id);
      if (kvar()) sida.innerHTML = rattningen(ctx, ctx.d, ctx.a);
      return;
    }
    if (nu === 'matchen' && ctx.tidigare) {
      sida.innerHTML = ctx.r === undefined ? '<p class="rl-vant">Hämtar …</p>' : tidigareSida(ctx);
      return;
    }
    if (nu === 'matchen') {
      matchenSida(sida, ctx, d);
      return;
    }
    if (d === undefined) sida.innerHTML = '<p class="rl-vant">Hämtar …</p>';
    else if (!ctx.tidigare && (!d || !d.teams)) sida.innerHTML = '<p class="rl-vant">Siffrorna går inte att hämta just nu.</p>';
    if (!d || !(d.teams || ctx.tidigare)) return;
    if (nu === 'lagen') sida.innerHTML = lagen(d, m, Boolean(el.querySelector('.rb-tippa')));
    else if (nu === 'prognos') sida.innerHTML = prognos(d, m, ctx);
    else if (nu === 'moten') sida.innerHTML = moten(d, m);
    else if (nu === 'elvor') {
      // en spelad match med dolt resultat: elvorna har målen och korten (som rubriken i matchrutan)
      if (m.completed && window.Spoiler && Spoiler.hidden(m)) {
        sida.innerHTML = `<div class="rb-dolt"><p>Resultatet är dolt, och elvorna visar målen.</p><button type="button" class="rl-vag" data-visa="${esc(m.id)}">Visa ändå</button></div>`;
        return;
      }
      sida.innerHTML = elvor(d, m);
      const c = g('compOf') ? compOf(m.comp) : {};
      ctx.lever = () => { if (window.Matchruta) Matchruta.hydrate(sida, d, m.espn || c.espn); };
      if (!ctx.vantar) ctx.lever();
      else if (window.Matchruta) Matchruta.forbered(sida, d, m.espn || c.espn);
    } else if (nu === 'analys') {
      sida.innerHTML = analys(d, m, undefined, ctx);
      const a = await analysen(m.id);
      if (kvar()) sida.innerHTML = analys(d, m, a, ctx);
    } else if (nu === 'tabellen') {
      sida.innerHTML = '<p class="rl-vant">Hämtar …</p>';
      const html = await tabellen(d);
      if (kvar()) sida.innerHTML = html;
    }
  }

  // Matchrutan ska inte längre uppdatera en sida som är borta (matchrutan på den vanliga
  // sidan tar över själv när den öppnas).
  function slappElvor() {
    if (window.Matchruta && !document.querySelector('dialog.mr-modal[open]')) Matchruta.stop();
  }

  function oppna({ host, matcher, id, kupong, tillbaka, ut, calm = () => false, efter = null, tidigare = false, bytt = null, tips = null }) {
    const B = { el: null, id: null, ctx: null, i: -1, over: null };
    const lager = tidigare ? 'tidigare' : 'blad';
    const av = new AbortController(); // lyssnarna på host, som är kvar när bladet är borta
    // (ligger bladet på en kupong mörknar den medan man sveper, slöjan)
    const papper = host.children.length > 0;
    // Matchens blad, lagt i host. vantar: bladet ovanför eller under, som görs i ordning innan man sveper dit.
    // Bladet ligger snett i sin plats (.rb-plats), och det är platsen som flyttas: då är texten lika skarp som förut,
    // och rörelsen sköts av grafikkortet utan att något ritas om.
    function bygg(i, vantar = false) {
      const m = matcher[i];
      const id = String(m.id);
      const ctx = { m, nr: i + 1, kupong, tillbaka, vantar, d: undefined, efter: efter ? { sum: efter, i } : null, a: undefined, tidigare, flik: 'matchen', r: undefined, tips: efter || tidigare ? null : tips };
      if (!tidigare && hamtad.has(id)) ctx.d = hamtad.get(id);
      const el = document.createElement('div');
      el.className = `rum-blad${tidigare ? ' tidigare' : ''}`;
      el.tabIndex = -1;
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', `${tidigare ? 'Tidigare match' : efter ? 'Efter matchen' : 'Matchbladet'}: ${m.home} – ${m.away}`);
      el.dataset.id = id;
      el.innerHTML = topp(ctx);
      el.inert = vantar;
      const plats = document.createElement('div');
      plats.className = 'rb-plats';
      plats.append(el);
      const b = { el, plats, id, ctx, i, kan: kanTippa(ctx) };
      S.blad.set(i, b);
      if (vantar) stallBlad(b, S.y);
      host.appendChild(plats);
      stallSiffror(el, ctx);
      stallTecken(el, ctx);
      if (ctx.tips && ctx.tips.spel && window.Folket) Folket.hamta(ctx.tips.spel).then(() => { if (el.isConnected) stallSiffror(el, ctx); });
      trangt(el);
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (el.isConnected) trangt(el); });
      if (!vantar) Object.assign(B, { el, id, ctx, i });
      koppla(el, ctx);
      const klar = ctx.d !== undefined;
      rita(el, ctx);
      if (klar) return b;
      // (en tidigare match: rapporten och matchens fil, som har oddsen vid avspark, på en gång,
      // så att sidan inte hoppar; Europacuperna och de äldre landskamperna har ingen fil)
      const rapport = tidigare ? Matchruta.tidigare(m).catch((err) => ({ error: String(err) })) : null;
      Promise.all([load(id), rapport]).then(([d, r]) => {
        if (!el.isConnected) return;
        ctx.d = tidigare ? { ...(d || { squads: {} }), match: m, tidigare: true } : d;
        ctx.r = r;
        rita(el, ctx);
        stallSiffror(el, ctx);
        if (B.el === el) vila();
      });
      return b;
    }
    function lagg() {
      const i = matcher.findIndex((x) => String(x.id) === String(id));
      if (i < 0) return;
      const { el } = bygg(i);
      S.anmald = B.id;
      el.focus({ preventScroll: true });
      if (!calm()) {
        const snett = getComputedStyle(el).transform;
        el.animate([{ opacity: 0, transform: 'translate(0, 64px) rotate(2.4deg)' }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: snett }],
          { duration: 440, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
      }
      setTimeout(vila, 500);
    }
    function koppla(el, ctx) {
      el.addEventListener('click', (e) => {
        if (B.el !== el) return;
        const f = e.target.closest('[data-flik]');
        if (f) {
          if (f.dataset.flik !== vald(ctx)) {
            valj(ctx, f.dataset.flik);
            rita(el, ctx);
            vila();
          }
          return;
        }
        if (e.target.closest('[data-ut]')) {
          ut();
          return;
        }
        const t = e.target.closest('button[data-tips]');
        if (t) {
          if (ctx.tips.tippa(ctx.m.id, t.dataset.tips) && B.el === el) stallTecken(el, ctx, t.dataset.tips, calm());
          return;
        }
        // en ruta i formen: bladet om den matchen
        const f2 = e.target.closest('[data-tidigare]');
        if (f2) {
          tidigareFram(f2, ctx);
          return;
        }
        // dolda resultat i tabellen: Visa ändå
        const v = e.target.closest('[data-visa]');
        if (v && window.Spoiler) {
          Spoiler.show(v.dataset.visa.split(' '));
          rita(el, ctx);
        }
      });
    }

    // ---------- svepet mellan matcherna ----------
    //
    // Bladen ligger som i en remsa, nästa match under och förra ovanför, och remsan följer fingret eller två fingrar
    // på styrplattan från den första rörelsen. Släpper man glider den fram med den fart den hade (fjader i
    // rum-svep.js). De två grannarna görs i ordning när inget händer (vila), så att de redan är ritade när man sveper,
    // och ett nytt svep tar vid mitt i det förra. I kanterna av fönstret tonar bladen, så att bara det som är
    // framme syns när remsan står still. Kupongen under är mörk på vägen (slöjan), och orden runt den är borta,
    // eftersom bladen passerar under dem.
    //   blad: bladen i ordning, matchens nummer → { el, plats, id, ctx, i }, y: remsans väg i bladets mått från att B
    //   är framme, z: dess skala i fönstret, steg: mellan bladen, ror: glidningen, drar: fingret håller i remsan,
    //   pa: remsan är på väg, anmald: matchen som resten av rummet vet om
    const S = { blad: new Map(), y: 0, z: 1, steg: 1, ror: null, drar: false, pa: false, slojan: null, anmald: null, hall: 1, ledig: null, fokus: false };
    const LUFT = 26; // mellan bladen, i fönstrets bildpunkter
    const TONAR = 0.14; // så stor del av steget tonar ett blad i kanten
    const rum = host.closest('.rum');
    const finns = (n) => Boolean(!tidigare && B.el && !B.over && matcher[B.i + n]);
    const kanTippa = (ctx) => { const t = ctx.tips && ctx.tips.las(String(ctx.m.id)); return Boolean(t && t.kan); };
    const synligt = (v) => Math.max(0, Math.min(1, (1 - Math.abs(v) / S.steg) / TONAR));
    const mork = (y) => Math.min(1, Math.min(Math.abs(y), Math.abs(S.steg - Math.abs(y))) / 50);
    function matta() {
      const h = host.offsetHeight;
      S.z = host.getBoundingClientRect().height / h || 1;
      S.steg = h + LUFT / S.z;
    }
    const laget = (b, y) => y + (b.i - B.i) * S.steg;
    function stallBlad(b, y) {
      const v = laget(b, y);
      b.plats.style.translate = `0px ${v.toFixed(1)}px`;
      b.plats.style.opacity = synligt(v).toFixed(3);
    }
    function stall(y) {
      S.y = y;
      for (const b of S.blad.values()) stallBlad(b, y);
      if (S.slojan) S.slojan.style.opacity = mork(y).toFixed(3);
    }
    // Orden under kupongen och namnet överst: klassen på dem själva, annars räknas hela rummets stil om.
    const ord = rum ? ['rum-hand', 'rum-hdr'].map((c) => rum.getElementsByClassName(c)) : [];
    function orden(bort) {
      for (const o of ord) if (o[0]) o[0].classList.toggle('svep', bort);
    }
    // Bladet n steg bort, i ordning: byggt, med samma sida framme och rätt rutor.
    const iOrdning = (b) => Boolean(b && b.el.querySelector('.rb-sida').dataset.sida === vald(b.ctx) && b.kan === kanTippa(b.ctx));
    function granne(n) {
      const i = B.i + n;
      const b = S.blad.get(i);
      if (iOrdning(b)) return b;
      if (b && b.kan === kanTippa(b.ctx)) {
        rita(b.el, b.ctx);
        return b;
      }
      if (b) b.plats.remove();
      return bygg(i, true);
    }
    function sloja() {
      if (!papper || S.slojan) return;
      S.slojan = document.createElement('i');
      S.slojan.className = 'rb-sloja';
      host.insertBefore(S.slojan, S.blad.get(B.i).plats);
    }
    // Ett blad åt gången när inget annat händer, åt hållet man är på väg först.
    function vila() {
      if (S.ledig) S.ledig();
      S.ledig = tidigare || matcher.length < 2 ? null : RumSvep.ledig(() => {
        S.ledig = null;
        if (!B.el || S.pa || B.over) return;
        matta();
        sloja();
        if (S.fokus && !B.el.contains(document.activeElement)) B.el.focus({ preventScroll: true });
        S.fokus = false;
        for (const n of [S.hall, -S.hall]) {
          if (!finns(n) || iOrdning(S.blad.get(B.i + n))) continue;
          granne(n);
          vila();
          return;
        }
        // (filerna för matcherna därefter)
        for (const n of [2, -2]) if (matcher[B.i + n]) load(String(matcher[B.i + n].id));
      });
    }
    function borja() {
      if (S.ledig) S.ledig();
      S.ledig = null;
      if (S.ror) fanga();
      else matta();
      sloja();
      orden(true);
      S.pa = true;
    }
    // Remsan flyttas till y. Finns ingen match åt det hållet följer bladet bara med lite.
    function dra(y) {
      const n = y < 0 ? 1 : -1;
      if (finns(n)) {
        granne(n);
        stall(Math.max(-S.steg, Math.min(S.steg, y)));
      } else stall(y * 0.2);
    }
    // Glidningen stannar där den är, och remsan ligger kvar i handen.
    function fanga() {
      const r = S.ror;
      if (!r) return;
      S.ror = null;
      const y = r.f.at(Number(r.ror[0].currentTime) || 0);
      clearTimeout(r.t);
      stall(y);
      for (const a of r.ror) a.cancel();
    }
    // Remsan släpps: n steg vidare (1 nästa match, -1 förra) eller tillbaka (0). fart i fönstrets bildpunkter per
    // millisekund. Bladet det bär till är det som gäller på en gång, resten görs när rörelsen har kommit i gång (landa).
    function slapp(n, fart = 0) {
      S.drar = false;
      const g = n && finns(n) ? granne(n) : null;
      if (g) {
        S.y += n * S.steg;
        S.hall = n;
        B.ctx.vantar = true;
        g.ctx.vantar = false;
        g.el.inert = false;
        Object.assign(B, { el: g.el, id: g.id, ctx: g.ctx, i: g.i });
      }
      const fran = S.y;
      if (calm() || Math.abs(fran) < 0.5) {
        stall(0);
        landa();
        return;
      }
      const f = RumSvep.fjader(fran, fart / S.z);
      const o = { duration: f.ms, easing: 'linear', fill: 'both' };
      const r = { f, ror: [], t: 0 };
      for (const b of S.blad.values()) {
        const vag = f.prov.map((y) => laget(b, y));
        if (vag.every((v) => !synligt(v))) continue;
        r.ror.push(b.plats.animate(vag.map((v) => ({ translate: `0px ${v.toFixed(1)}px`, opacity: synligt(v).toFixed(3) })), o));
      }
      if (S.slojan) r.ror.push(S.slojan.animate(f.prov.map((y) => ({ opacity: mork(y).toFixed(3) })), o));
      // (det animeringarna slutar i står under dem, så att inget händer när de tas bort)
      stall(0);
      S.ror = r;
      r.t = setTimeout(() => orden(false), f.nara);
      // (bladet därefter byggs medan det här glider, så att det finns när man sveper igen direkt)
      if (g) RumSvep.efter(() => { if (S.ror === r && finns(n)) granne(n); });
      r.ror[0].finished.then(() => {
        if (S.ror !== r) return;
        S.ror = null;
        landa();
        for (const a of r.ror) a.cancel();
      }, () => {});
    }
    // Remsan står still: bladen som är för långt bort tas undan, och rummet får veta vilken match det är.
    function landa(fokus = true) {
      S.pa = false;
      orden(false);
      if (!B.el) return;
      for (const [i, b] of S.blad) {
        if (Math.abs(i - B.i) > 1) {
          b.plats.remove();
          S.blad.delete(i);
        } else if (b.el !== B.el) b.el.inert = true;
      }
      S.fokus = fokus;
      anmal();
      vila();
    }
    function anmal() {
      if (S.anmald === B.id) return;
      S.anmald = B.id;
      if (B.ctx.lever) B.ctx.lever();
      if (bytt) bytt(B.id);
    }
    // Går sidan att rulla åt det hållet, där fingret eller pekaren är?
    function rullar(mal, n) {
      const sida = B.el.querySelector('.rb-sida');
      if (!sida.contains(mal)) return false;
      const rest = sida.scrollHeight - sida.clientHeight;
      if (rest <= 6) return false;
      return (n > 0 ? rest - sida.scrollTop : sida.scrollTop) > 2;
    }
    // Fingret. Den första rörelsen avgör om det är sidan eller remsan som följer med: har webbläsaren börjat
    // rulla går det inte att ta över, och därför touchmove och inte pekarens händelser. Lyssnarna sitter på host, så
    // att det går att ta tag i remsan medan den glider, vilket blad fingret än hamnar på.
    if (!tidigare && matcher.length > 1) {
      let F = null;
      const pa = (e) => e.target.closest && e.target.closest('.rb-plats');
      host.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) {
          if (F && F.drar) slapp(0);
          F = null;
          return;
        }
        const t = e.touches[0];
        F = B.el && !B.over && pa(e) ? { x: t.clientX, y: t.clientY, mal: e.target, drar: false, spar: [[e.timeStamp, t.clientY]] } : null;
      }, { passive: true, signal: av.signal });
      host.addEventListener('touchmove', (e) => {
        if (!F) return;
        // (bladet lades bort under fingret)
        if (!B.el || B.over) {
          F = null;
          return;
        }
        const t = e.touches[0];
        const dx = t.clientX - F.x;
        const dy = t.clientY - F.y;
        if (!F.drar) {
          if (Math.hypot(dx, dy) < 5) return;
          if (!e.cancelable || Math.abs(dy) < Math.abs(dx) || (!S.ror && rullar(F.mal, dy < 0 ? 1 : -1))) {
            F = null;
            return;
          }
          borja();
          S.drar = true;
          F.drar = true;
          F.y0 = S.y;
          // (vägen innan det var ett drag räknas inte, så att bladet inte hoppar till)
          F.fran = F.y + Math.sign(dy) * Math.min(12, Math.abs(dy) - 1);
        }
        e.preventDefault();
        F.spar.push([e.timeStamp, t.clientY]);
        while (F.spar.length > 2 && e.timeStamp - F.spar[0][0] > 70) F.spar.shift();
        dra(F.y0 + (t.clientY - F.fran) / S.z);
      }, { passive: false, signal: av.signal });
      const slut = (e) => {
        const f = F;
        F = null;
        if (!f || !f.drar || !B.el) return;
        if (e.cancelable) e.preventDefault();
        const [t0, y0] = f.spar[0];
        const [, y1] = f.spar[f.spar.length - 1];
        const fart = (y1 - y0) / Math.max(16, e.timeStamp - t0);
        const vag = y1 - f.y;
        // ett kast räcker långt; släpper man lugnt avgör det hur långt remsan har kommit
        let n = 0;
        if (e.type === 'touchend') {
          if (Math.abs(fart) > 0.3) n = Math.abs(vag) > 18 && Math.sign(fart) === Math.sign(vag) ? -Math.sign(fart) : 0;
          else if (Math.abs(S.y * S.z) > Math.min(110, innerHeight * 0.15)) n = -Math.sign(S.y);
        }
        slapp(n, fart);
      };
      host.addEventListener('touchend', slut, { passive: false, signal: av.signal });
      host.addEventListener('touchcancel', slut, { signal: av.signal });
      // Två fingrar på styrplattan, eller hjulet: en match per svep.
      let y0 = 0;
      document.addEventListener('wheel', RumSvep.hjul({
        matt: (e) => {
          // (bladet ligger åt sidan medan man läser i tidningen eller datorn: där rullar hjulet det man läser)
          if (!B.el || B.over || S.drar || e.ctrlKey || host.classList.contains('undan') || document.querySelector('dialog[open]')) return null;
          const k = e.deltaMode ? 16 : 1;
          return { l: e.deltaY * k, t: e.deltaX * k };
        },
        borja: (e, n) => {
          if (!S.ror && rullar(e.target, n)) return false;
          borja();
          y0 = S.y;
          return true;
        },
        finns,
        dra: (s) => dra(y0 - s / S.z),
        slapp: (n, fart) => { if (B.el) slapp(n, -fart); },
      }), { passive: false, capture: true, signal: av.signal });
      // (ett annat fönster: lagren ritas skarpa i den nya storleken)
      let vid = 0;
      addEventListener('resize', () => {
        clearTimeout(vid);
        host.classList.add('rb-ny');
        vid = setTimeout(() => {
          host.classList.remove('rb-ny');
          if (!B.el || S.pa) return;
          matta();
          stall(0);
        }, 250);
      }, { signal: av.signal });
    }
    // gängets kupong: någon annan kryssade eller klubbade (rum.js har redan fört in det på kupongen)
    const andras = () => { for (const b of S.blad.values()) stallTecken(b.el, b.ctx, null, b.el !== B.el || calm()); };
    if (tips && !efter && !tidigare) addEventListener('gangets-kupong', andras, { signal: av.signal });

    // En tidigare match ovanpå bladet, som ligger kvar under och inte går att klicka på så länge
    // (ett klick på det som sticker fram räknas som utanför).
    function tidigareFram(knapp, ctx) {
      if (B.over || !ctx.d || !ctx.d.teams) return;
      const [cls, i] = knapp.dataset.tidigare.split(':');
      const t = ctx.d.teams[cls === 'h' ? 'home' : 'away'];
      const x = t && t.senaste && t.senaste[Number(i)];
      if (!x || !x.match) return;
      const m = tidigareMatch(t, cls === 'h' ? ctx.m.home : ctx.m.away, x);
      B.el.inert = true;
      B.over = oppna({ host, matcher: [m], id: m.id, tillbaka: 'formen', ut: (nu) => B.bak(nu), calm, tidigare: true });
      B.fran = knapp;
    }
    B.bak = (nu = false) => {
      const o = B.over;
      if (!o) return false;
      B.over = null;
      o.ut(nu);
      if (B.el) {
        B.el.inert = false;
        const k = B.fran && B.fran.isConnected ? B.fran : B.el;
        k.focus({ preventScroll: true });
      }
      return true;
    };
    // Svepet i sidled till tidningen och datorn (sidSvep i rum.js): går det att börja? Inte medan fingret drar remsan,
    // men gärna medan den glider färdigt av sig själv.
    B.fri = () => {
      if (S.drar) return false;
      if (B.el) anmal();
      return true;
    };
    // Tecknen har ändrats på kupongen (i tidningen eller datorn bredvid).
    B.tecken = () => { for (const b of S.blad.values()) stallTecken(b.el, b.ctx, null, true); };
    // Bladet byts på plats mot en annan match, med samma sida framme (Nästa i tidningen eller datorn).
    B.till = (ny) => {
      B.bak(true);
      if (S.ror) fanga();
      const i = matcher.findIndex((x) => String(x.id) === String(ny));
      if (!B.el || i < 0 || i === B.i) return;
      const b = iOrdning(S.blad.get(i)) ? S.blad.get(i) : granne(i - B.i);
      S.hall = i > B.i ? 1 : -1;
      B.ctx.vantar = true;
      b.ctx.vantar = false;
      b.el.inert = false;
      Object.assign(B, { el: b.el, id: b.id, ctx: b.ctx, i });
      S.anmald = b.id;
      if (b.ctx.lever) b.ctx.lever();
      stall(0);
      landa(false);
    };
    // piltangenterna (rum.js och rum-hasse.js): förra eller nästa sida
    B.flik = (n) => {
      if (B.over) {
        B.over.flik(n);
        return;
      }
      if (!B.el) return;
      const S = sidor(B.ctx);
      const i = S.findIndex(([s]) => s === vald(B.ctx)) + n;
      if (i < 0 || i >= S.length) return;
      valj(B.ctx, S[i][0]);
      rita(B.el, B.ctx);
      vila();
    };
    B.ut = (nu = false) => {
      av.abort();
      if (tips && tips.klar) tips.klar();
      B.bak(true);
      if (S.ledig) S.ledig();
      S.ledig = null;
      if (S.ror) fanga();
      stall(0);
      orden(false);
      host.classList.remove('rb-ny');
      if (window.RumBak) RumBak.bort(lager);
      const el = B.el;
      const plats = el && el.parentNode;
      for (const b of S.blad.values()) if (b.el !== el) b.plats.remove();
      if (S.slojan) S.slojan.remove();
      S.slojan = null;
      B.el = null;
      slappElvor();
      if (!el) return;
      if (nu || calm()) {
        plats.remove();
        return;
      }
      el.animate([{ opacity: 1, transform: getComputedStyle(el).transform }, { opacity: 0, transform: 'translate(0, 48px) rotate(2deg)' }],
        { duration: 240, easing: 'ease-in', fill: 'forwards' }).finished.then(() => plats.remove(), () => plats.remove());
    };
    lagg();
    // bakåt (rum-bak.js) lägger bort bladet, som krysset
    if (window.RumBak) RumBak.fram(lager, (nu) => ut(nu));
    return B;
  }

  // Bladet för sig, när ingen kupong är i handen (Matchbladet hos Hasse Backe, matchens rad på
  // tv:n, en rad i protokollet): i kupongens mått (KUP i rum.js) och lika stort som kupongen i handen (held i rum.js),
  // mitt i fönstret över ett mörker. Det läggs bort med krysset i bandet, Esc eller ett klick
  // utanför, och då är man kvar där man var. Klick och pekare stannar i lagret.
  //   inom      där lagret läggs (hans vy, rummet), smal()  kupongen är den smala (telefonen på höjden)
  //   nar ut    efter att bladet har lagts bort (till exempel för att flytta fokus)
  function fram({ inom, matcher, id, kupong, tillbaka, smal = false, calm = () => false, nar = null, efter = null, tips = null }) {
    const lager = document.createElement('div');
    lager.className = 'rum-bladlager';
    lager.innerHTML = '<i class="rum-bladdimma"></i><div class="rum-bladhand"></div>';
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'mouseover', 'wheel', 'touchstart', 'touchmove']) lager.addEventListener(n, (e) => e.stopPropagation());
    inom.append(lager);
    const hand = lager.lastChild;
    const passa = () => {
      const sm = typeof smal === 'function' ? smal() : smal;
      const [w, h] = sm ? [420, 620] : [660, 470];
      // (i telefonen på bredden får bladet hela höjden, som kupongen i handen: R.lag och held i rum.js)
      const lag = innerHeight < 500 && innerWidth > innerHeight;
      const z = Math.min(2.2, (innerHeight - (lag ? 28 : sm ? 154 : 162)) / h, (innerWidth * (sm ? 0.94 : 0.8)) / w);
      Object.assign(hand.style, { width: `${w}px`, height: `${h}px`, transform: `translate(-50%, -50%) scale(${z.toFixed(4)})` });
    };
    passa();
    addEventListener('resize', passa);
    if (!calm()) lager.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    let B = null;
    const ut = (nu = false) => {
      if (!B || B.borta || (!nu && inre.bak())) return;
      B.borta = true;
      removeEventListener('resize', passa);
      inre.ut(nu);
      const bort = () => lager.remove();
      if (nu || calm()) bort();
      else lager.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).finished.then(bort, bort);
      if (nar) nar(B.id);
    };
    lager.addEventListener('click', (e) => {
      e.stopPropagation();
      // klickets väg, inte var målet sitter nu: Visa ändå ritar om sidan under klicket
      if (!e.composedPath().some((n) => n instanceof Element && n.matches('.rum-blad'))) ut();
    });
    const inre = oppna({ host: hand, matcher, id, kupong, tillbaka, ut: (nu) => ut(nu), calm, efter, tips });
    B = {
      flik: (n) => inre.flik(n),
      ut,
      get id() { return inre.id; },
      get el() { return inre.el; },
    };
    return B;
  }

  return { load, oppna, fram };
})();
