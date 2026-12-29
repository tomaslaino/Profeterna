// Hasse Backe i tobaksaffären: han sitter i baren till vänster utanför bilden, och längst ut på
// pulten står hans kaffe vid notan (rum.js), där hans hand ligger (rum-hasse-hand.js). Ett klick på
// dem (eller H) och kameran slår åt vänster, till honom. Där sitter han vid pultens hörn, vänd mot en:
// pulten går fram längs ens högra sida och viker av förbi honom, med kaffet och notan vid hans vänstra
// hand i hörnet och cigarren i askkoppen vid den högra (rum-hasse-3d.js). Samtalet står bredvid honom
// (på höjden under honom).
//
// Panoreringen: rummet och hans bild ligger bredvid varandra, med hans till vänster, och allt glider
// åt höger på en halv sekund med vågrät rörelseoskärpa, störst när bilderna byter plats; kameran
// kommer mjukt i gång och stannar mjukt. Tillbaka går det likadant åt andra hållet. Oskärpan ligger på
// ett omslag utanför rummets 3D-värld (.rh-pan). Hans bild är en egen värld där rummet inte syns: kameran
// står framför honom vid pulten (rum-hasse-scen.js), och kaffet, notan och handen på pulten i rummet är
// samma som i hörnet.
//
// Hans bild görs i ordning i förväg och utom synhåll (forbered): den står parkerad strax till vänster om
// rummet, där panoreringen hämtar den, från det att man pekar på handen eller kaffet eller sätter fingret
// på dem. Ett klick behöver då inte vänta på något. Är den inte klar (första gången utan att ha pekat,
// eller på en långsam förbindelse) börjar kameran ändå vrida sig direkt, en aning, och svänger när bilden
// är framme (luta).
//
// Samma sida: det är bara kameran som svänger. Namnet och foten står kvar på vägen och hos honom
// (Tillbaka där Vanlig sida stod), neonskyltens röda sken faller in från affären till höger som över
// gänget i rummet (--neon), och man vänder sig med samma drag som man ser sig omkring med: i rummet
// åt höger från dess vänstra kant (swipe i rum.js) eller pilen åt vänster, hos honom åt andra hållet.
//
// Grafiken: panoreringen är färdiga mellanbilder som grafikprocessen spelar upp själv. Väggen bakom
// honom är en färdig bild, disken ritas en gång på en egen duk och figuren på en duk som bara är så
// stor som han och det han gör. Figuren finns bara medan man tittar på honom; då står rummet still och
// ritas inte (Rum.vila), och en stund efter att man har gått lämnas figurens grafik tillbaka. På
// rummets lägre steg (Rum.kval) ritas han med färre bildpunkter och glesare när han bara sitter och
// andas.
//
// ?rum-hasse öppnar direkt (för bilder).
window.RumHasse = (() => {
  // Panoreringen: tiden (ms), mellanbilderna, mellanrummet mellan bilderna (av bredden, rummets vägg som
  // far förbi) och oskärpan (av bredden, störst mitt i). Oskärpan är vågrät: omslaget dras ut K gånger
  // på bredden och suddas.
  // LUT: så långt (av bredden) kameran hinner vrida sig medan hans bild görs i ordning, och på hur lång tid.
  const PAN = { TID: 500, BILDER: 36, GLIPA: 0.12, OSKARPA: 0.044, K: 40, LUT: 0.016, LUT_TID: 320 };
  // Kameran kommer mjukt i gång, går fortast strax före mitten och bromsar in länge och mjukt (0 → 1): farten
  // och dess ändring är noll i båda ändar, så att inget rycker. (Förut ett ryck i början på 0,42 s, med nästan
  // dubbla farten mitt i.)
  const glid = (t) => { const x = t ** 0.8; return x * x * x * (x * (x * 6 - 15) + 10); };
  // slipsknuten (världens mått, som MATT i rum-hasse-3d.js): dit går samtalet i telefonen när texten är lång (tillKragen)
  const KRAGE = [0, 200, 120];
  const H = { on: false, rum: null, fig: null, last: null, t0: 0, T: 0, raf: 0, tal: 0, talMal: 0, mun: 0, ko: [], klipp: null, trum: 0, vanaT: 0, vanaNasta: null, senast: {}, vill: null };
  // (frågorna ställs en gång och svaret läses av: de frågas i varje bild, och varje matchMedia är en ny fråga)
  const RORELSE_AV = matchMedia('(prefers-reduced-motion: reduce)');
  const LATT_MQ = matchMedia('(max-width: 700px), (max-height: 500px)');
  const calm = () => RORELSE_AV.matches;
  const hog = () => innerWidth / innerHeight < 1.15;
  const latt = () => LATT_MQ.matches;
  const $ = (s) => H.rum.querySelector(s);
  // rummets steg (rum.js, KVAL): 0 allt, 3 det enklaste
  const steg = () => Math.max(0, Math.min(3, window.Rum && Rum.kval ? Rum.kval() : latt() ? 1 : 0));
  const pixlar = () => Math.min(devicePixelRatio || 1, [2, 1.5, 1.25, 1][steg()]);
  // minsta tid mellan bilderna (ms) när han rör sig och när han bara andas: högst 60 bilder i sekunden (på en
  // skärm med 120 Hz ritades han förut 120 gånger i sekunden när han rörde sig), och i vilan 30, 30, 20 och 15. Lite
  // under en hel skärmbilds tid, så att ett ryck i webbläsarens takt inte hoppar över en bild (förut 33 ms, och
  // 32,9 ms mellan två skärmbilder blev ibland 50 ms).
  const takt = (ror) => (ror ? [12, 12, 31, 31] : [31, 31, 48, 64])[steg()];

  // Rummet är ledigt: ingen närbild, ingen kupong i handen.
  function ledigt() {
    if (!H.rum || H.rum.hidden || H.on) return false;
    if (H.rum.classList.contains('sak-nara') || document.getElementById('rum-handen')) return false;
    const k = document.getElementById('rum-kamera');
    return !k || !/scale\((?!1\))/.test(k.style.transform);
  }

  function mount(rum) {
    H.rum = rum;
    const stage = rum.querySelector('.rum-stage');
    // rummet och hans bild bredvid varandra i ett omslag som kan glida och suddas (panoreringen)
    const sving = document.createElement('div');
    sving.className = 'rum-sving';
    sving.innerHTML = '<div class="rh-pan"><div class="rh-pan-in"><div class="rum-front"></div><i class="rh-glipa"></i></div></div>';
    stage.before(sving);
    H.pan = sving.querySelector('.rh-pan');
    H.panIn = sving.querySelector('.rh-pan-in');
    H.front = sving.querySelector('.rum-front');
    H.glipa = sving.querySelector('.rh-glipa');
    H.front.append(stage);
    H.sving = sving;
    // (rummets värld i tre lager, build i rum.js: de vrids lika)
    H.world = [...stage.querySelectorAll('.rum-world')];
    const vy = document.createElement('div');
    vy.className = 'rum-hasse-vy';
    vy.id = 'rum-hasse-vy';
    vy.hidden = true;
    vy.setAttribute('aria-label', 'Hasse Backe');
    vy.innerHTML = '<div class="rh-scen"><img class="rh-bak" alt="" draggable="false"><img class="rh-bak rh-lys" alt="" draggable="false"><canvas class="rh-bak rh-vagg"></canvas><div class="rh-bron" aria-hidden="true"><canvas class="rh-trafik"></canvas></div><canvas class="rh-pynt" hidden></canvas><button type="button" class="rh-lop" hidden></button><canvas class="rh-disk"></canvas><div class="rh-pulten" aria-hidden="true"></div><canvas class="rh-nota"></canvas><i class="rh-mork"></i></div>' +
      '<canvas class="rh-duk"></canvas><i class="rh-ton" aria-hidden="true"></i><i class="rh-slackt" aria-hidden="true"><i></i></i>' +
      '<div class="rh-rakna"><h2 class="rh-inled"></h2><b class="rh-siffra"></b></div>' +
      '<div class="rh-samtal"></div><div class="rh-fot"></div>';
    H.panIn.append(vy);
    H.vy = vy;
    // Namnet uppe i hörnet går undan över matchbladet, kupongen i handen och löpsedeln inzoomad (.undan i rum-hasse.css).
    // Båda läggs och tas bort på flera ställen (rum-matchblad.js, rum-hasse-kupong.js), så vyn bevakas.
    const hdr = sving.parentElement && sving.parentElement.querySelector(':scope > .rum-hdr');
    if (hdr && window.MutationObserver) {
      new MutationObserver(() => hdr.classList.toggle('undan', Boolean(vy.querySelector('.rum-bladlager, .rh-kupong.over, .rh-lop-nara'))))
        .observe(vy, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    }
    // det som händer i samtalet stannar där (knapparna byter ut sig själva)
    vy.querySelector('.rh-samtal').addEventListener('click', (e) => e.stopPropagation());
    // (byts samtalet ut går det ned under honom igen, om inte den nya texten också behöver kragen: tillKragen)
    // (och ljuset i baren tänds igen när skrällarna lämnas: skrallen)
    new MutationObserver(() => {
      if (vy.classList.contains('skrall') && !vy.querySelector('.rh-samtal > .rh-skal')) {
        vy.classList.remove('skrall', 'raknar', 'sager', 'tavla');
        H.raknar = null;
        H.slaget = null;
      }
      if (vy.classList.contains('kragen') && !vy.querySelector('.rh-samtal > .rh-text.kragen')) {
        vy.classList.remove('kragen');
        vy.querySelector('.rh-samtal').scrollTop = 0;
        samtalet();
      }
    }).observe(vy.querySelector('.rh-samtal'), { childList: true });
    // Matchbladet: samma blad som på kupongen i rummet läggs fram över baren (bladet)
    vy.querySelector('.rh-samtal').addEventListener('click', (e) => {
      const a = e.target.closest('a.rh-vag[href^="#match/"]');
      if (!a || !window.RumMatchblad) return;
      e.preventDefault();
      bladet(a.getAttribute('href').slice(7));
    });
    // i hans vy är det han som gäller: inget når rummets svep och klick
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'mouseover', 'wheel', 'touchstart', 'touchmove']) vy.addEventListener(n, (e) => e.stopPropagation());
    // och medan hans bild görs i ordning och kameran svänger når inget varken rummet eller honom
    for (const n of ['click', 'dblclick', 'contextmenu', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) {
      sving.addEventListener(n, (e) => { if (H.oppnar || H.svanger) e.stopPropagation(); }, true);
    }
    vy.addEventListener('click', (e) => {
      e.stopPropagation();
      stang();
    });
    // utom på kaffet, askkoppen och de andra sakerna på disken: då gör han det man pekar på (sakerna nedan).
    // (Samtalets spalt når över tändaren i datorn: där den är tom gäller saken under.)
    const iSamtalet = (t) => t.closest('.rh-fot, .rh-kupong, a, button, input') || (t.closest('.rh-samtal') && !t.matches('.rh-samtal'));
    vy.addEventListener('click', (e) => {
      if (!H.on || H.blad || calm() || (H.kupong && H.kupong.fas === 'hand') || iSamtalet(e.target)) return;
      const sak = sakVid(e.clientX, e.clientY, e.pointerType === 'mouse' ? 6 : 14);
      if (!sak) return;
      e.stopImmediatePropagation();
      vakna();
      vill(sak);
    }, true);
    vy.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const pa = H.on && !H.blad && !calm() && !iSamtalet(e.target) && Boolean(sakVid(e.clientX, e.clientY, 6));
      vy.classList.toggle('rh-pa-sak', pa);
    });
    // Samma drag som i rummet (swipe i rum.js): där drar man bilden åt höger för att se åt vänster, och
    // längst till vänster sitter han. Här drar man den åt vänster och vänder sig tillbaka mot rummet.
    let drag = null;
    vy.addEventListener('pointerdown', (e) => { drag = e.isPrimary && e.pointerType !== 'mouse' && !e.target.closest('.rh-kupong, .rum-blad, input') ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; });
    vy.addEventListener('pointercancel', () => { drag = null; });
    vy.addEventListener('pointerup', (e) => {
      const d = drag;
      drag = null;
      if (!d || e.pointerId !== d.id || H.blad) return;
      const dx = e.clientX - d.x;
      if (dx <= -64 && -dx > 1.5 * Math.abs(e.clientY - d.y)) stang();
    });
    // veckans löpsedel på bardiskens front: ett klick visar den inzoomad (lopNara), och man är kvar hos honom
    vy.querySelector('.rh-lop').addEventListener('click', (e) => {
      e.stopPropagation();
      if (H.on && !H.svanger) lopNara();
    });
    // namnet står kvar hos honom (rum-hasse.css) och leder som i rummet dit: tillbaka
    const namn = rum.querySelector('.rum-brand');
    if (namn) namn.addEventListener('click', () => { if (H.on) stang(); });
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!H.on) return;
      // spelarkortet ovanpå bladets startelvor sköter sig självt: Esc stänger bara det, som i rummet
      if (document.querySelector('dialog[open]')) return;
      e.stopPropagation();
      // med löpsedeln inzoomad: Esc lägger bort den (och man är kvar hos honom)
      if (H.lop) {
        if (e.key === 'Escape') lopUt();
        return;
      }
      // med matchbladet framme: Esc lägger bort det, och pilarna byter sida
      if (H.blad) {
        const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
        if (e.key === 'Escape') bladetUt();
        else if (n) {
          e.preventDefault();
          H.blad.flik(n);
        }
        return;
      }
      // Esc, eller pilen åt höger: man vänder sig tillbaka mot rummet (dit kom man med pilen åt vänster, rum.js)
      if (e.key === 'Escape' || (e.key === 'ArrowRight' && !e.repeat && !(e.target instanceof Element && e.target.closest('input, textarea, select')))) stang();
    }, true);
    // ljuset medan man sitter hos honom (ljusNu), och det som ligger på pulten om det har ändrats i rummet
    setInterval(() => {
      if (!H.on || H.svanger || document.hidden) return;
      ljusNu();
      pultPapper();
      lopsedel();
      pynt();
    }, 60000);
    addEventListener('resize', () => {
      if (!H.on) return;
      // (vriden telefon: han sitter på ett annat sätt, och bygg byter figuren och bilden)
      if (hog() !== H.hog) bygg();
      else passa();
      // (rummet lägger pulten på sitt sätt i det nya fönstret, .rum.smal, i sin egen resize)
      requestAnimationFrame(() => { if (H.on) pultPapper(); });
    });
    // pekar man på kaffet och notan, eller sätter fingret på dem eller på handen, görs hans bild i ordning (forbered)
    // (först när musen har stannat där en stund: bara på väg förbi byggdes hela figuren, och bilden stod stilla en
    // tiondels sekund flera gånger om varje gång musen for över pultens hörn)
    const over = (e) => {
      if (e.pointerType !== 'mouse') return;
      if (e.target.closest && e.target.closest('#rum-hasse, .rum-hasse-knapp')) stannar(e);
      else avbryt();
    };
    rum.addEventListener('pointerover', over);
    rum.addEventListener('pointermove', (e) => { if (H.stannar) over(e); });
    rum.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('#rum-hasse, .rum-hasse-knapp') && ledigt()) forbered(); }, true);
    // I telefonen vänder man sig oftast till honom med ett drag åt höger från rummets vänstra kant (swipe i
    // rum.js), utan att ha rört handen: så snart ett sådant drag har börjat görs hans bild i ordning, så att
    // den är framme, eller nästan, när fingret lyfts.
    let dra = null;
    rum.addEventListener('pointerdown', (e) => {
      dra = null;
      if (e.pointerType === 'mouse' || !e.isPrimary || !ledigt()) return;
      // (handen syns: rummets vänstra kant är framme)
      const b = rum.querySelector('.rum-hasse-knapp');
      const r = b && b.getBoundingClientRect();
      if (r && r.right > 0 && r.left < innerWidth * 0.5) dra = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }, true);
    rum.addEventListener('pointermove', (e) => {
      if (!dra || e.pointerId !== dra.id) return;
      const dx = e.clientX - dra.x;
      if (dx < 20 || dx <= 1.5 * Math.abs(e.clientY - dra.y)) return;
      dra = null;
      if (ledigt()) forbered();
    }, true);
    // handen läggs på pulten när rummet är klart, sist av allt (och när ljuset har tänts, tand i rum.js: i datorn
    // byggdes den förut mitt i det som ljuset väntar på)
    const vanta = setInterval(() => {
      if (!rum.querySelector('canvas.rum-saker') || rum.querySelector('.rum-mork.start')) return;
      clearInterval(vanta);
      setTimeout(() => { H.handP = H.handP || hand(); }, 500);
      // och hans bilder och kod hämtas i lugn och ro, så att det första klicket inte väntar på nätet
      setTimeout(() => {
        if (window.requestIdleCallback) requestIdleCallback(hamtaForst, { timeout: 5000 });
        else hamtaForst();
      }, 4000);
    }, 200);
    if (/[?&]rum-hasse\b/.test(location.search)) setTimeout(oppna, 1500);
  }

  // Hans hand på pulten, bredvid kaffet (rum-hasse-hand.js). Den går att trycka på, och pekar man på
  // den eller på kaffet trummar han med fingrarna; då och då gör han det ändå.
  async function hand() {
    const plan = [...H.rum.querySelectorAll('.rum-world > .rum-pl')].at(-1);
    if (!plan) return;
    try {
      const a = await import('./rum-hasse-hand.js');
      H.pulten = await a.armen(plan, { hand: { x: 92, y: 772 }, kopp: { x: 268, y: 708 }, pr: Math.min(devicePixelRatio || 1, [2, 1.5, 1.25, 1][steg()]) * 1.25, ljus: ljuset() });
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rum-hasse-knapp';
      b.setAttribute('aria-label', 'Hasse Backe');
      plan.append(b);
      H.pulten.knapp(b);
      b.addEventListener('click', (e) => {
        if (!ledigt()) return;
        e.stopPropagation();
        e.preventDefault();
        oppna();
      });
      const kaffe = H.rum.querySelector('#rum-hasse');
      for (const x of [kaffe, b]) if (x) x.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && ledigt()) { H.pulten.trumma(); stannar(e); } });
      if (!calm()) {
        const vantan = () => {
          H.vant = setTimeout(() => {
            if (!H.on && !H.rum.hidden && !document.hidden && ledigt()) H.pulten.trumma();
            vantan();
          }, 7000 + Math.random() * 9000);
        };
        vantan();
      }
    } catch (e) {
      // utan three.js eller nätet: rummet står kvar som det var
    }
  }

  // väggen bakom honom (scripts/hasse/bak.html), med sina mått i rum-hasse-scen.js (BAK): på natten bara
  // neonskyltens och gatans sken, annars också i lysrörets ljus (ljuset nedan); dagsljuset genom fönstret är en egen bild.
  // Bakom honom är väggen ett stort glasparti, genomskinligt i bilderna, och där syns utsikten mot S:t Eriksbron
  // och Fridhemsplan i rummets väder (rum-hasse-ute.js, ute nedan).
  const hogt = () => (hog() ? '-hog' : '');
  const bakbild = (lys = false) => `rum/hasse-bak${lys ? '-lys' : ''}${hogt()}.webp`;
  const dagbild = () => `rum/hasse-bak-dag${hogt()}.webp`;
  // Ljuset i baren som i rummet (rum.js, rum-folk.js, rum-ute.js): lysröret i affärens tak dämpas långsamt
  // från elva på kvällen, är släckt från midnatt och tänds lika långsamt från sex till sju (RumFolk.nattGrad),
  // och dagsljuset faller in genom affärens stora fönster till höger efter klockan och vädret. k: hur tänt
  // lysröret är (0–1), lys: mer tänt än släckt, dag: hur ljust det är ute (0–1), f: fönsterljusets styrka,
  // c: dess färg.
  // Färgen är himlens nere vid taken, men vitare, som ögat ser dagsljus inne; solen gör den varmare och
  // starkare, låg sol gyllene, och i den blå timmen blåare. Mulet blir den grå och svagare, i regn mer.
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  function ljuset() {
    const v = window.Vader ? Vader.nu() : null;
    const L = v && window.RumUte ? RumUte.light(v) : null;
    const R = window.RumFolk;
    const k = R ? 1 - (R.nattGrad ? R.nattGrad() : R.natt() ? 1 : 0) : 1;
    const ut = { lys: k >= 0.5, k, dag: L ? L.dag : 0, f: 0, c: [1, 1, 1] };
    if (!L || L.dag < 0.01) return ut;
    const a = hex(L.sky[1]);
    const b = hex(L.sky[2]);
    const norm = (c) => { const m = Math.max(...c, 1e-3); return c.map((x) => x / m); };
    let c = norm(a.map((x, i) => 0.4 * x + 0.6 * b[i])).map((x) => 0.4 + 0.6 * x);
    const sol = [1, 0.93, 0.82].map((x, i) => x + ([1, 0.74, 0.5][i] - x) * L.guld);
    c = c.map((x, i) => x + (sol[i] - x) * 0.5 * L.sol);
    c = c.map((x, i) => x + ([0.62, 0.72, 1][i] - x) * 0.45 * L.bla);
    // (svalare än barens varma lampor, som dagsljus ser ut bredvid glödljus)
    ut.c = norm(c.map((x, i) => x * [0.86, 0.95, 1.08][i]));
    ut.f = L.dag * (1 + 0.4 * L.sol);
    return ut;
  }
  function tand() {
    const l = ljuset();
    H.ljus = l;
    H.vy.classList.toggle('lys', l.lys);
    H.vy.style.setProperty('--natt', ((1 - l.k) * (1 - l.dag)).toFixed(3));
    // neonskyltens sken från affären till höger (.rh-ton i rum-hasse.css): som i rummet starkast när det är
    // mörkt ute och lysröret är släckt, och nästan borta i dagsljus
    H.vy.style.setProperty('--neon', ((1 - 0.85 * l.dag) * (1 - 0.4 * l.k)).toFixed(3));
    if (H.m && H.m.DAG) {
      // fönstret i figurens ljus (rum-hasse-arm.js), och lysröret så tänt som det är
      H.m.DAG.value.set(...l.c.map((x) => x * l.f * 0.8), l.dag);
      H.m.LYS.value.set(0.587 * l.k, 0.593 * l.k, 0.606 * l.k, 0.75 * l.k);
    }
    return l;
  }
  // (medan lysröret dämpas eller tänds behövs båda bilderna av väggen)
  const blandar = (l) => l.k > 0.002 && l.k < 0.998;
  // väggens bilder: den som syns, och båda medan lysröret tonas (bara de som inte redan är där)
  function bilder(l) {
    const satt = (sel, u) => { const i = $(sel); if (!i.src || !i.src.endsWith(u)) i.src = u; };
    if (l.lys || blandar(l)) satt('img.rh-lys', bakbild(true));
    if (!l.lys || blandar(l)) satt('img.rh-bak:not(.rh-lys)', bakbild(false));
  }
  // Medan man sitter hos honom följer ljuset klockan (en gång i minuten, som rummet): lysröret dämpas
  // och tänds långsamt, och dagsljuset ändras. Väggen och disken ritas om när det har ändrats.
  async function ljusNu() {
    const forr = H.ljus;
    const l = ljuset();
    // (och utsikten när vädret har ändrats)
    if (forr && vaggSom(l)) return;
    tand();
    bilder(H.ljus);
    const v = await vagg();
    if (!H.on || H.svanger) return;
    H.vaggBild = v;
    H.vaggLjus = { hog: H.hog, k: l.k, f: l.f, dag: l.dag, somn: somn() };
    // (disken speglar väggen: ritas om med den nya)
    H.vaggNr = (H.vaggNr || 0) + 1;
    passa();
  }
  // Trafiken på S:t Eriksbron (gangare, cyklist och fordon i rum-hasse-ute.js): de som går på gångbanan närmast, de
  // som cyklar i cykelbanorna på båda sidor, bilarna i båda filerna och bussarna, blåa 4:an och röda 3:an eller
  // 77:an, lika mycket som på gatan i rummet vid samma tid (RumUte.trafik: rusning vardagsmorgnar och
  // -eftermiddagar, lugnare på kvällen och helgmorgnar, lite på natten, cyklisterna inte i snön eller i ösregn och
  // flest på sommaren) och bussarna ungefär så ofta som de går (broTakt). Var och en ritas en gång till en egen
  // bild, och sedan läggs de alla i en duk som bara täcker bandet där bron går (.rh-trafik i .rh-bron, broRita), i
  // hans takt när han ritas (loop): som allt i rummet som rör sig hela tiden ritas i gängets takt. Som animeringar
  // på grafikkortet (prövat först) räknades de om var för sig i varje skärmbild, och skärmen ritades om 60 gånger i
  // sekunden fast han bara ritas 15–30 gånger när han sitter still. Duken klipps efter rutorna, så att trafiken syns bara genom
  // glaset och går bakom posterna och honom. När man kommer är trafiken redan i gång: det som har hunnit en bit ut
  // på bron står där det har hunnit (bronGa räknar fram från en minut tillbaka). Alla i en fil åker lika fort och
  // håller avstånd, så att ingen kör igenom någon annan, och högst BRO_MAX är ute på en gång (färre på rummets
  // lägre steg). Ingen trafik när man har bett om minskad rörelse eller i en fast bild (?rum-t).
  const BRO_MAX = { ga: [5, 4, 3, 2], fil: [5, 4, 3, 2], cykel: [4, 3, 3, 2] };
  const STROMMAR = ['ga', 'm0', 'b0', 'b1', 'f0', 'f1', 't0', 't1', 'c2', 'c3'];
  // Samma gata (2026-11-19): bron är gatan framför affären, som går upp på den till höger om huset, så det som rör sig
  // här är det som rör sig där. Gatans tidtabell (rummets modell i rum-ute.js, densamma som utanför: RumFasadGatan.kommer
  // och folket.kommer i rum-fasad.js) läses i förväg. Gatan är enkelriktad från bron, så allt som kör hitåt över bron
  // (m0, i stället för b0, f0 och t0) är just de bilar, taxibilar och bussar som strax kör förbi affären, i samma lack
  // och i den ordningen, och de lämnar bron när de kommer in på gatan. De som går är sällskap därifrån: den som har gått
  // förbi affären mot bron går ut på den, och den som snart kommer därifrån är redan på väg hitåt (broVem). Filen bort
  // och cyklisterna lottas som förut. Utan rummets modell lottas allt som förut.
  const gatan = () => {
    const el = document.getElementById('rum-ute');
    const M = el && el._fram;
    const FG = window.RumFasadGatan;
    return M && M.S && M.folk && M.folk.kommer && FG && FG.kommer && FG.fordon.som ? M : null;
  };
  // hur långt fram tidtabellen läses (s): längre än något fordon är på bron
  const MOT_FRAM = 34;
  // Det som kommer in på gatan de närmaste MOT_FRAM sekunderna läggs ut på bron, så att det är framme när det kommer
  // in där: det börjar tiden över bron (sek) före, eller så snart den framför har hunnit undan. → när nästa läses (ms)
  function motKom(M, n, nu) {
    const B = H.bro;
    if (!M || !H.ute.fordon) return nu + 5000;
    const lage = uteLage();
    for (const b of RumFasadGatan.kommer(M.S, B.motSist, nu / 1000 + MOT_FRAM)) {
      // (lastbilarna och det som har två hjul, sedan 2026-11-19 på gatan, har ingen form för bron: de kommer bara där,
      // och räknas inte heller in i hur tätt filen bort går)
      if (b.typ === 'lastbil' || (b.F && b.F.sadel)) continue;
      // (hur tätt de kommer, jämnat över de senaste: lika tätt går filen bort, broIntervall)
      const lucka = Math.min(240, b.t0 - B.motSist);
      B.motLucka = B.motLucka ? 0.75 * B.motLucka + 0.25 * lucka : Math.max(lucka, 20);
      B.motSist = b.t0;
      const ifil = B.aktiva.filter((x) => x.fil === 0 && nu - x.t0 < x.sek * 1000);
      if (ifil.length >= BRO_MAX.fil[steg()]) continue;
      if (!ifil.length) B.fart[0] = broFart(n.T);
      // (plogbilen har ingen form för bron)
      if (b.typ === 'plog') continue;
      const g = H.ute.fordon(n.v, n.L, lage, b.typ, 0, n.T, b);
      if (!g) continue;
      const sek = g.vag / B.fart[0];
      const t0 = Math.max(b.t0 * 1000 - sek * 1000, B.fri[0]);
      if (nu - t0 >= sek * 1000) continue;
      B.fri[0] = t0 + ((g.meter + 8) / B.fart[0]) * 1000;
      B.aktiva.push({ k: 'm0', fil: 0, g, lage, t0, sek });
    }
    return nu + 2000;
  }
  // Vilka som går ut på bron vid tiden tt (s): det sällskap ur gatans tidtabell som passar bäst, högst tolv sekunder
  // sent eller åtta tidigt. Den som har gått åt höger förbi affären går ut på bron när den har lämnat gatan (slut), och
  // den som kommer från höger går ut i andra änden så långt i förväg som det tar att gå över (gangSek). → { vem, mot,
  // ts } eller null när ingen passar.
  function broVem(M, tt) {
    const B = H.bro;
    if (B.gaFolk !== M.folk) { B.gaFolk = M.folk; B.gaTagna = new Set(); }
    let bast = null;
    for (const l of M.folk.kommer(tt - 12, tt + 300)) {
      if (B.gaTagna.has(l.id)) continue;
      const mot = l.dir < 0;
      const ts = mot ? l.start - H.ute.gangSek(l.vem) : l.slut;
      if (ts - tt < -12 || ts - tt > 8) continue;
      if (!bast || Math.abs(ts - tt) < Math.abs(bast.ts - tt)) bast = { vem: l.vem, mot, ts, id: l.id };
    }
    if (bast) {
      B.gaTagna.add(bast.id);
      if (B.gaTagna.size > 80) B.gaTagna.delete(B.gaTagna.values().next().value);
    }
    return bast;
  }
  // hur ofta något kommer: de som går, bilarna och cyklisterna (s, i medeltal), bussarna i var riktning (min mellan
  // turerna)
  function broTakt(T) {
    const h = T.h;
    return {
      // (hälften så många som på gatan, där var och en går fram och tillbaka på ungefär 90 s; över bron tar det en och
      // en halv till tre minuter, så att det ändå brukar vara någon ute när det är folk i rörelse)
      ga: 180 / Math.max(1, T.gaende),
      bil: (T.varv[0] + T.varv[1]) / 2 / T.bilar,
      // (i var riktning: flest när man cyklar till och från jobbet, då en var tionde sekund på sommaren, färre på
      // helgen, ännu färre på kvällen och tidigt på morgonen, och färre på vintern)
      cykel: !T.cyklar ? 0 : (T.rusning ? 30 : T.dag ? (T.helg ? 60 : 75) : 150) / T.cyklar,
      // (4:an är stombussen med flest resenärer: var 5:e minut i rusningen, var 6:e på dagen)
      fyra: !T.bussar ? 0 : T.helg ? (h < 9 || h >= 20 ? 12 : 8) : T.rusning ? 5 : h < 19 ? 6 : 10,
      tre: !T.bussar ? 0 : T.helg ? 15 : T.rusning ? 8 : h < 19 ? 10 : 15,
    };
  }
  function broNu() {
    const u = uteNu();
    if (!u) return null;
    const T = RumUte.trafik ? RumUte.trafik.nu(u.v)
      : { h: u.v.timme, helg: false, rusning: false, natt: u.v.timme < 5, bilar: 1, varv: [42, 52], gaende: 4, cyklar: 0, bussar: u.v.timme > 5 };
    return { ...u, T, takt: broTakt(T) };
  }
  // tills nästa (s): de som går, bilarna och cyklisterna när som helst (i medeltal takt), bussarna ungefär efter
  // tidtabellen
  function broIntervall(k, takt) {
    const ex = (m) => -Math.log(1 - Math.random()) * m;
    if (k === 'ga') return Math.max(4, ex(takt.ga));
    // (filen bort har inte mer trafik än gatan, när dess fordon kör hitåt: motKom)
    if (k === 'b1' && H.bro && H.bro.motLucka && gatan()) return Math.max(1.6, ex(Math.max(takt.bil, H.bro.motLucka)));
    if (k[0] === 'b') return Math.max(1.6, ex(takt.bil));
    if (k[0] === 'c') return takt.cykel ? Math.max(2.5, ex(takt.cykel)) : 120;
    const m = (k[0] === 'f' ? takt.fyra : takt.tre) * 60;
    return m ? m * (0.75 + Math.random() * 0.5) : 300;
  }
  // filens fart (m/s): lugnare i rusningen, fortare på natten
  const broFart = (T) => (T.natt ? 47 : T.rusning ? 33 : 41) / 3.6 * (0.93 + Math.random() * 0.14);
  // cykelbanans: 17–24 km/h
  const broCykelFart = () => (17 + Math.random() * 7) / 3.6;
  function bronSnart(forst = false) {
    clearTimeout(H.bronT);
    if (!H.on || calm() || /[?&]rum-t\b/.test(location.search)) return;
    const n = broNu();
    if (!n) return;
    const nu = performance.now();
    const B = H.bro || (H.bro = { aktiva: [] });
    // (första gången, och efter en lång stund i en annan flik: från en minut tillbaka)
    if (forst || !B.nasta || nu - Math.min(...STROMMAR.map((k) => B.nasta[k])) > 120000) {
      const t0 = nu - 60000;
      B.nasta = {};
      for (const k of STROMMAR) B.nasta[k] = t0 + broIntervall(k, n.takt) * (k[0] === 'f' || k[0] === 't' ? Math.random() : 1) * 1000;
      B.fri = [0, 0, 0, 0];
      B.fart = [broFart(n.T), broFart(n.T), broCykelFart(), broCykelFart()];
      B.nasta.m0 = nu;
      B.motSist = nu / 1000;
      B.motLucka = 0;
      B.geo = null;
    }
    bronGa();
  }
  function bronGa() {
    clearTimeout(H.bronT);
    const n = broNu();
    if (!H.on || !n || !H.bro || !H.bro.nasta) return;
    if (H.svanger || !H.ute || !H.ute.gangare || !H.v || document.hidden) { H.bronT = setTimeout(bronGa, 1500); return; }
    const B = H.bro;
    const nu = performance.now();
    if (!B.geo) B.geo = [H.v.cx, H.v.ey, H.v.s, uteLage()].join();
    // (duken, om utsikten kom efter att bilden lades)
    if (!H.broDuk) { const b = H.m.BAK[uteLage()]; broDuk(H.v, b, H.v.s / b.S, uteLage()); }
    // allt som skulle ha kommit fram till nu, i tur och ordning
    for (let i = 0; i < 400; i++) {
      let k = null;
      for (const s of STROMMAR) if (B.nasta[s] <= nu && (!k || B.nasta[s] < B.nasta[k])) k = s;
      if (!k) break;
      const t = B.nasta[k];
      // (filen hitåt: gatans egna fordon när rummets modell finns, annars lottade som förut)
      const M = gatan();
      if (k === 'm0') { B.nasta.m0 = motKom(M, n, nu); continue; }
      if (M && (k === 'b0' || k === 'f0' || k === 't0')) { B.nasta[k] = nu + 5000; continue; }
      const fil = k === 'ga' ? -1 : +k[1];
      // (i filen håller man avstånd till den framför)
      if (fil >= 0 && t < B.fri[fil]) { B.nasta[k] = B.fri[fil] + 100; continue; }
      const tom = (k[0] === 'f' && !n.takt.fyra) || (k[0] === 't' && !n.takt.tre) || (k[0] === 'c' && !n.takt.cykel);
      if (!tom) {
        const kom = broKom(k, n, (nu - t) / 1000);
        // (fullt: försök igen om en stund)
        if (!kom) { B.nasta[k] = t + 2000; continue; }
        if (fil >= 0) B.fri[fil] = t + ((kom.meter + (k[0] === 'c' ? 3 : 8)) / B.fart[fil]) * 1000;
        // (ingen på gatan passade just då: se efter igen om en stund)
        if (kom.tom) { B.nasta[k] = t + 6000; continue; }
      }
      B.nasta[k] = t + broIntervall(k, n.takt) * 1000;
    }
    // (också när han inte ritas, som medan kameran svänger: då står trafiken där den står så länge)
    broRita(nu);
    H.bronT = setTimeout(bronGa, Math.max(100, Math.min(...STROMMAR.map((s) => B.nasta[s])) - nu));
  }
  // någon eller något kommer ut på bron, forbi s in på vägen; → { meter } (också när det redan har hunnit förbi),
  // eller null när det är fullt
  function broKom(k, n, forbi) {
    const B = H.bro;
    const lage = uteLage();
    const nu = performance.now();
    const aktiva = B.aktiva.filter((x) => nu - x.t0 < x.sek * 1000);
    if (k === 'ga') {
      if (forbi > 60) return { meter: 0 };
      if (aktiva.filter((x) => x.k === 'ga').length >= BRO_MAX.ga[steg()]) return null;
      // (gatans egna sällskap när rummets modell finns, annars lottat som förut)
      const M = H.ute.gangSek ? gatan() : null;
      const val = M ? broVem(M, nu / 1000 - forbi) : null;
      if (M && !val) return { meter: 0, tom: true };
      const g = H.ute.gangare(n.v, n.L, lage, Math.random, val ? val.vem : null);
      if (val) g.mot = val.mot;
      const t0 = val ? val.ts * 1000 : nu - forbi * 1000;
      // (i gångens fart, som framför affären; den gamla figuren på 42–60 s)
      const sek = g.sek || 42 + Math.random() * 18;
      if (nu - t0 >= sek * 1000) return { meter: 0 };
      B.aktiva.push({ k, g, lage, t0, sek });
      return { meter: 0 };
    }
    const fil = +k[1];
    const cykel = k[0] === 'c';
    const buss = k[0] === 'f' || k[0] === 't';
    const meter = k[0] === 'f' ? 18.1 : k[0] === 't' ? 12.1 : cykel ? 1.75 : 4.8;
    if (forbi > (cykel ? 60 : 40) || !(cykel ? H.ute.cyklist : H.ute.fordon) || !RumUte.trafik || (!cykel && !window.RumFasadGatan)) return { meter };
    const ifil = aktiva.filter((x) => x.fil === fil);
    if (ifil.length >= (cykel ? BRO_MAX.cykel : BRO_MAX.fil)[steg()]) return null;
    // (en tom fil får nytt tempo efter klockan)
    if (!ifil.length) B.fart[fil] = cykel ? broCykelFart() : broFart(n.T);
    let g;
    if (cykel) g = H.ute.cyklist(n.v, n.L, lage, fil);
    // (fasadens fordon, rum-fasad-gatan.js: fyran är ledbussen, trean och 77:an de röda)
    else g = H.ute.fordon(n.v, n.L, lage, !buss ? null : k[0] === 'f' ? 'ledbuss' : 'buss', fil, n.T);
    if (!g) return { meter };
    const sek = g.vag / B.fart[fil];
    if (forbi < sek) B.aktiva.push({ k, fil, g, lage, t0: nu - forbi * 1000, sek });
    return { meter: g.meter };
  }
  function bronBort() {
    clearTimeout(H.bronT);
    if (!H.bro) return;
    H.bro.aktiva = [];
    H.bro.nasta = null;
    broRita(0);
  }
  // Duken över bandet där trafiken går (H.ute.broRam), i skärmens bildpunkter men högst 1,5 per punkt (allt är
  // oskarpt), och rutornas glas som klippning: sätts när bilden ändras (passa). Oskärpan (H.ute.oskarpa, nästan som
  // utsiktens) ligger på hela duken, så att den är lika stor längs hela bron; glaset klipper då ramen runt duken
  // (.rh-bron), så att det oskarpa inte breder ut sig över posterna. Utan path() i clip-path klipps duken som förut.
  const KLIPP_CSS = (() => { try { return CSS.supports('clip-path', 'path("M0 0 L1 0 L1 1 Z")'); } catch { return false; } })();
  function broDuk(v, b, f, lage) {
    const el = $('.rh-trafik');
    if (!el || !H.ute || !H.ute.broRam) return;
    const tx = v.cx - b.px * f;
    const ty = v.ey - b.py * f;
    const [x0, y0, x1, y1] = H.ute.broRam(lage);
    const rutor = H.ute.rutor(lage).map((q) => q.map(([x, y]) => [tx + x * f, ty + y * f]));
    const allt = rutor.flat();
    const X0 = Math.floor(Math.max(0, tx + x0 * f, Math.min(...allt.map((p) => p[0]))));
    const X1 = Math.ceil(Math.min(innerWidth, tx + x1 * f, Math.max(...allt.map((p) => p[0]))));
    const Y0 = Math.floor(Math.max(0, ty + y0 * f, Math.min(...allt.map((p) => p[1]))));
    const Y1 = Math.ceil(Math.min(innerHeight, ty + y1 * f, Math.max(...allt.map((p) => p[1]))));
    const res = Math.min(devicePixelRatio || 1, 1.5) * (steg() >= 2 ? 0.75 : 1);
    const w = Math.max(1, X1 - X0);
    const h = Math.max(1, Y1 - Y0);
    el.width = Math.ceil(w * res);
    el.height = Math.ceil(h * res);
    Object.assign(el.style, { left: `${X0}px`, top: `${Y0}px`, width: `${w}px`, height: `${h}px` });
    const sudd = H.ute.oskarpa ? H.ute.oskarpa(lage) * f : 0;
    el.style.filter = sudd >= 0.3 ? `blur(${sudd.toFixed(2)}px)` : '';
    let klipp = null;
    if (KLIPP_CSS) {
      const d = rutor.map((q) => `${q.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')} Z`).join(' ');
      el.parentElement.style.clipPath = `path('${d}')`;
    } else {
      klipp = new Path2D();
      for (const q of rutor) {
        q.forEach(([x, y], i) => (i ? klipp.lineTo(x - X0, y - Y0) : klipp.moveTo(x - X0, y - Y0)));
        klipp.closePath();
      }
    }
    H.broDuk = { el, x: el.getContext('2d'), res, X0, Y0, tx, ty, f, klipp, tom: false };
  }
  // Trafiken som den står vid ms: de bortre filerna först (FIL: lag), och i varje fil det som är längst bort först.
  // Cyklisterna trampar (två bilder om vartannat), och deras bilder står i kors, så att den tvärs över ritas först.
  function broRita(ms) {
    const D = H.broDuk;
    if (!D) return;
    const x = D.x;
    const B = H.bro;
    const levande = B && B.aktiva.length ? B.aktiva.filter((y) => ms >= y.t0 && ms - y.t0 < y.sek * 1000 && y.lage === uteLage()) : [];
    if (B) B.aktiva = B.aktiva.filter((y) => ms - y.t0 < y.sek * 1000);
    if (!levande.length && D.tom) return;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, D.el.width, D.el.height);
    D.tom = !levande.length;
    if (D.tom) return;
    x.save();
    x.setTransform(D.res, 0, 0, D.res, 0, 0);
    if (D.klipp) x.clip(D.klipp);
    const r = D.res;
    const f = D.f;
    const ox = D.tx - D.X0;
    const oy = D.ty - D.Y0;
    const lagg = (m) => x.setTransform(r * f * m[0], r * f * m[1], r * f * m[2], r * f * m[3], r * (f * m[4] + ox), r * (f * m[5] + oy));
    const ordning = [];
    for (const y of levande) {
      const p = Math.min(1, Math.max(0, (ms - y.t0) / (y.sek * 1000)));
      if (y.k === 'ga') ordning.push({ y, p, z: 9e6 });
      else {
        const q = y.g.vid(p);
        const fil = H.ute.FIL[y.fil];
        ordning.push({ y, p, q, z: (fil.lag + 1) * 1e6 + (fil.bort ? 1 - p : p) * 1e5 });
      }
    }
    ordning.sort((a, b2) => a.z - b2.z);
    for (const { y, p, q } of ordning) {
      if (q) {
        const g = y.g;
        const andra = g.tramp && Math.floor((ms - y.t0) / g.tramp) % 2;
        x.globalAlpha = q.op;
        // (fordonen: sidan, änden och ovansidans bitar i den ordning de ska ritas)
        if (q.lista) { for (const [c, m] of q.lista) { lagg(m); x.drawImage(c, 0, 0); } continue; }
        if (g.kors) { lagg(q.ande); x.drawImage(andra ? g.ande2 : g.ande, 0, 0); }
        lagg(q.sida);
        x.drawImage(andra ? g.sida2 : g.sida, 0, 0);
        if (!g.kors) { lagg(q.ande); x.drawImage(g.ande, 0, 0); }
        continue;
      }
      // den som går: vägen i 20 steg, de två stegen i figuren om vartannat, tonas fram och bort i första och sista steget
      const g = y.g;
      const st = g.mot ? g.steg : [...g.steg].reverse();
      const n = st.length - 1;
      const i = Math.min(n - 1, Math.floor(p * n));
      const t = p * n - i;
      const [ax, ay, ah] = st[i];
      const [bx, by, bh] = st[i + 1];
      const sc = (r * f * (ah + (bh - ah) * t)) / g.U;
      x.globalAlpha = Math.min(1, p * n, (1 - p) * n);
      x.setTransform(g.mot ? sc : -sc, 0, 0, sc, r * (f * (ax + (bx - ax) * t) + ox), r * (f * (ay + (by - ay) * t) + oy));
      // (fasadens människor: FOLK_N ställningar i gångens takt; den gamla figuren byter steg var 0,55:e sekund)
      const k = g.N ? Math.floor((((ms - y.t0) / 1000) * g.takt * g.N) % g.N) : Math.floor((ms - y.t0) / 550) % 2;
      x.drawImage(g.duk, k * g.B, 0, g.B, g.H, -g.fot[0], -g.fot[1], g.B, g.H);
    }
    x.restore();
    x.globalAlpha = 1;
  }
  // Utsikten genom fönstren, underst på väggens duk: ritad en gång per väder och ljus (rum-hasse-ute.js), förstorad
  // till bildens mått, glaset med dropparna, snön och frosten, och affären som speglas i glaset när det är mörkare
  // ute än inne (affaren: lysröret, furan och gänget vid bordet, efter hur tänt röret är och om gänget sover).
  // Utan den: himlen i rummets färger.
  const uteLage = () => (H.hog ? 'hog' : 'bred');
  const uteNu = () => {
    const v = window.Vader ? Vader.nu() : null;
    return v && window.RumUte && RumUte.farg ? { v, L: RumUte.light(v) } : null;
  };
  function uteSig() {
    const u = H.ute && uteNu();
    return u ? H.ute.sig(u.v, u.L) : H.uteSig;
  }
  const somn = () => Boolean(window.RumFolk && RumFolk.somn && RumFolk.somn());
  function ute(x, W, Hh, l) {
    const u = uteNu();
    if (H.ute && u) {
      try {
        const d = H.ute.utsikt(u.v, u.L, uteLage());
        x.imageSmoothingQuality = 'high';
        x.drawImage(d, 0, 0, W, Hh);
        H.ute.glas(x, u.v, u.L, uteLage(), W, Hh);
        H.uteSig = H.ute.sig(u.v, u.L);
        try {
          if (H.ute.affaren) H.ute.affaren(x, u.L, l, somn(), uteLage(), W, Hh);
        } catch (e) {
          // utsikten står kvar utan spegelbilden
        }
        return;
      } catch (e) {
        // som utan utsikten
      }
    }
    const s = u ? u.L.sky : ['#0a1020', '#141c31', '#1a2236'];
    const g = x.createLinearGradient(0, 0, 0, Hh * 0.4);
    g.addColorStop(0, s[0]);
    g.addColorStop(1, s[2]);
    x.fillStyle = g;
    x.fillRect(0, 0, W, Hh);
  }
  // Väggen: utsikten underst (ute), bilden i lysrörets eller nattens ljus ovanpå – medan lysröret dämpas eller
  // tänds båda, den tända ovanpå så tänd som röret är – och fönsterljuset (bakat för sig i vitt) överst i
  // fönstrets färg och styrka, som ljus läggs till ljus, på en duk. Disken speglar samma duk. Ritas när han
  // öppnas och när ljuset eller vädret ändras (ljusNu).
  async function vagg() {
    const l = H.ljus;
    const tant = $('img.rh-lys');
    const mork = $('img.rh-bak:not(.rh-lys)');
    const bas = l.lys ? tant : mork;
    await bas.decode().catch(() => {});
    const blanda = blandar(l) && (await (l.lys ? mork : tant).decode().then(() => true, () => false));
    if (!bas.naturalWidth) {
      H.vy.classList.remove('vagg');
      return bas;
    }
    const dag = l.f >= 0.02;
    if (dag && (!H.dag || H.dag.src.indexOf(dagbild()) < 0)) {
      H.dag = new Image();
      H.dag.src = dagbild();
    }
    const medDag = dag && (await H.dag.decode().then(() => true, () => false));
    const W = bas.naturalWidth;
    const Hh = bas.naturalHeight;
    const fl = await flaggForbered(W, Hh, blanda ? [mork, tant] : [bas], medDag ? H.dag : null);
    const t = H.dagDuk || (H.dagDuk = document.createElement('canvas'));
    if (medDag) {
      t.width = W;
      t.height = Hh;
      const tx = t.getContext('2d');
      tx.drawImage(H.dag, 0, 0, W, Hh);
      tx.globalCompositeOperation = 'multiply';
      tx.fillStyle = `rgb(${l.c.map((x) => Math.round(x * 255)).join(',')})`;
      tx.fillRect(0, 0, W, Hh);
      // (multiply fyller också fönstren, där bilden är genomskinlig: där ska inget ljus läggas på utsikten)
      tx.globalCompositeOperation = 'destination-in';
      tx.drawImage(H.dag, 0, 0, W, Hh);
      tx.globalCompositeOperation = 'source-over';
    }
    const c = $('.rh-vagg');
    c.width = W;
    c.height = Hh;
    const x = c.getContext('2d');
    ute(x, W, Hh, l);
    if (blanda) {
      x.drawImage(mork, 0, 0, W, Hh);
      x.globalAlpha = l.k;
      x.drawImage(tant, 0, 0, W, Hh);
      x.globalAlpha = 1;
    } else x.drawImage(bas, 0, 0, W, Hh);
    x.globalCompositeOperation = 'lighter';
    for (let k = medDag ? l.f * 0.45 : 0; k > 0.005; k -= 1) {
      x.globalAlpha = Math.min(1, k);
      x.drawImage(t, 0, 0);
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    // Nacionals flagga, i ljuset på fronten där: väggen i små prov (flaggForbered), lagd ihop som bilderna läggs på
    // duken här (nattens bild och lysrörets så tänt som det är, och dagsljuset i fönstrets färg ovanpå)
    if (fl) {
      const [a, b] = fl.prov;
      const v = new Float32Array(a.length);
      const F = fl.dag ? l.f * 0.45 : 0;
      for (let i = 0; i < a.length; i++) {
        const s = b ? a[i] + (b[i] - a[i]) * l.k : a[i];
        v[i] = Math.min(255, s + (fl.dag ? fl.dag[i] * l.c[i % 3] * F : 0));
      }
      flagga(x, fl, v);
    }
    rok(x, W, Hh, l);
    H.vy.classList.add('vagg');
    H.vaggNr = (H.vaggNr || 0) + 1;
    return c;
  }
  // Röken som i rummet (rok i rum.js): ett tunt dis som är tätast upptill, moln och ett tunt skikt där och lite
  // ljus från lysröret, på väggens duk bakom honom när den ritas, så att inget nytt lager behövs och inget ritas
  // om. Diset målas en gång i en fjärdedels upplösning (det är mjukt ändå) och läggs sedan på som en bild.
  // Molnen är lika stora i bild som rummets (bilden på höjden visas större), och på natten, när lysröret är
  // släckt, är röken lika mörk som allt annat här (natten() i rum-hasse-arm.js).
  function rok(x, W, Hh, l) {
    let d = H.rokDuk;
    if (!d || d.som !== `${W}x${Hh}`) {
      const k = 0.25;
      d = H.rokDuk = document.createElement('canvas');
      d.som = `${W}x${Hh}`;
      d.width = Math.ceil(W * k);
      d.height = Math.ceil(Hh * k);
      const r = d.getContext('2d');
      r.scale(k, k);
      const u = H.hog ? 1.6 : 1;
      let fro = 7;
      const slump = () => (fro = (fro * 1664525 + 1013904223) >>> 0) / 4294967296;
      const moln = (cx, cy, rx, ry, a, f = '198, 202, 208') => {
        r.save();
        r.translate(cx, cy);
        r.scale(rx, ry);
        const g = r.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(${f}, ${a})`);
        g.addColorStop(0.5, `rgba(${f}, ${a * 0.45})`);
        g.addColorStop(1, `rgba(${f}, 0)`);
        r.fillStyle = g;
        r.fillRect(-1, -1, 2, 2);
        r.restore();
      };
      const dis = r.createLinearGradient(0, 0, 0, Hh * 0.55);
      dis.addColorStop(0, 'rgba(190, 196, 206, 0.11)');
      dis.addColorStop(0.6, 'rgba(190, 196, 206, 0.055)');
      dis.addColorStop(1, 'rgba(190, 196, 206, 0)');
      r.fillStyle = dis;
      r.fillRect(0, 0, W, Hh * 0.55);
      for (let i = 0; i < 7; i++) moln(W * (i + 0.5) / 7 + (slump() - 0.5) * 0.05 * W, Hh * (0.04 + 0.08 * slump()), (140 + 60 * slump()) * u, (26 + 14 * slump()) * u, 0.14 * (0.6 + 0.4 * slump()));
      const y = Hh * 0.1;
      const fas = slump() * 6;
      for (let cx = -60 * u; cx < W + 60 * u; cx += (12 + 14 * slump()) * u) {
        moln(cx, y + Math.sin(cx / (78 * u) + fas) * 5 * u + (slump() - 0.5) * 4 * u, (32 + 50 * slump()) * u, 8 * u * (0.6 + 0.8 * slump()), 0.06 * (0.5 + 0.7 * slump()));
      }
      moln(W * 0.55, 0, 260 * u, 45 * u, 0.08, '245, 242, 228');
    }
    x.globalAlpha = 1 - 0.58 * (1 - l.k) * (1 - l.dag);
    x.drawImage(d, 0, 0, W, Hh);
    x.globalAlpha = 1;
  }
  // Väggen står som den ska: samma fönster (på bredden eller höjden), ljus och väder som när den ritades.
  const vaggSom = (l) => { const f = H.vaggLjus; return Boolean(f && H.vaggBild && f.hog === H.hog && Math.abs(l.k - f.k) < 0.004 && Math.abs(l.f - f.f) < 0.01 && Math.abs(l.dag - f.dag) < 0.01 && f.somn === somn() && uteSig() === H.uteSig); };
  async function vaggNu(l) {
    H.vaggBild = await vagg();
    H.vaggLjus = { hog: H.hog, k: l.k, f: l.f, dag: l.dag, somn: somn() };
  }
  // En stund efter att rummet har kommit i gång hämtas hans bilder och kod till webbläsarens cache, utan att
  // något byggs eller packas upp: då väntar det första klicket inte på nätet. (I telefonen pekar man inte på
  // kaffet först, så där hämtades förut allt vid klicket.)
  function hamtaForst() {
    if (H.bilder || H.hamtat || document.hidden || !H.rum || H.rum.hidden) return;
    H.hamtat = true;
    const l = ljuset();
    for (const u of [bakbild(l.lys), 'rum/hasse-atlas.webp', ...(l.f >= 0.02 ? [dagbild()] : [])]) new Image().src = u;
    for (const u of ['rum-hasse-3d.js', 'rum-hasse-ute.js']) {
      const k = document.createElement('link');
      k.rel = 'modulepreload';
      k.href = u;
      document.head.append(k);
    }
  }
  // hans bilder och figuren hämtas först när någon pekar på kaffet eller klickar
  function forladda() {
    if (!H.bilder) {
      const l = ljuset();
      H.bilder = [bakbild(l.lys), ...(blandar(l) ? [bakbild(!l.lys)] : []), 'rum/hasse-atlas.webp', ...(l.f >= 0.02 ? [dagbild()] : [])].map((u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); });
      // (Nacionals flagga på väggen: flagga)
      H.flagga = new Image();
      H.flagga.src = 'rum/hasse-flagga.webp';
      H.flaggLjus = fetch('rum/hasse-flagga.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
      H.bilder.push(import('./rum-hasse-3d.js').then((m) => { H.m = m; }));
      H.bilder.push(import('./rum-hasse-ute.js').then((m) => { H.ute = m; }, () => {}));
    }
    return H.bilder;
  }

  // Hans storlek och plats i fönstret: s bildpunkter på en enhet på avståndet D och (cx, ey) där
  // kamerans axel träffar fönstret. Han fyller höjden från hjässan till disken, med samtalet i en spalt
  // till vänster om honom; på höjden står han överst och samtalet under händerna. Kaffet och notan till
  // höger får gärna hamna utanför bilden i smala fönster.
  function matt() {
    const { MATT, BORD, NOTAN, iBild } = H.m;
    const W = innerWidth;
    const Hj = innerHeight;
    const o = { cx: 0, ey: 0, s: 1 };
    const topp = iBild(o, ...MATT.topp)[1];
    const kant = iBild(o, 0, BORD.Y, BORD.Z)[1];
    const mitt = iBild(o, 40, 0, 120)[0];
    const vans = iBild(o, ...MATT.vanster)[0];
    const v = { W, H: Hj };
    if (H.hog) {
      v.s = Math.min((0.36 * Hj) / (kant - topp), W / 1080);
      // Samtalet börjar under händerna och notan, men högst vid 60 % av höjden (sa.top nedan). Når notan längre
      // ned blir bilden så mycket mindre att den slutar ovanför samtalet, i stället för att texten står på den.
      const lagst = Math.max(iBild(o, 0, BORD.Y, 900)[1], ...(NOTAN ? NOTAN.horn : []).map((q) => iBild(o, ...q)[1]));
      v.s = Math.min(v.s, (Hj * 0.57 - 10) / (lagst - topp));
      v.cx = W * 0.5 - mitt * v.s;
      v.ey = Hj * 0.03 - topp * v.s;
    } else {
      // hjässan nära överkanten och pultens inre hörn nära underkanten, så att man ser att han sitter vid
      // hörnet och pulten går vidare mot en, och mitten av honom vid 60 % av bredden; mindre om samtalet
      // inte får plats
      // (utan hörnet: en äldre rum-hasse-3d.js i webbläsarens cache, några minuter efter en publicering)
      const horn = MATT.horn ? iBild(o, ...MATT.horn)[1] : topp + ((kant - topp) * 0.86) / 0.7;
      const sitt = (s) => ({ s, cx: W * 0.6 - mitt * s, ey: Hj * 0.04 - topp * s });
      let x = sitt((0.86 * Hj) / (horn - topp));
      for (let i = 0; i < 30 && x.cx + vans * x.s < 400; i++) x = sitt(x.s * 0.96);
      Object.assign(v, x);
    }
    v.kant = iBild(v, 0, BORD.Y, BORD.Z)[1];
    v.vanster = iBild(v, ...MATT.vanster)[0];
    // händerna, och notan framför dem, på disken (utan NOTAN: en äldre rum-hasse-3d.js i cachen)
    v.hand = Math.max(iBild(v, 0, BORD.Y, 900)[1], ...(NOTAN ? NOTAN.horn : []).map((q) => iBild(v, ...q)[1]));
    // duken: det han gör ska rymmas, inom fönstret
    const p = MATT.ram(H.hog).map((q) => iBild(v, ...q));
    v.x = Math.max(0, Math.floor(Math.min(...p.map((q) => q[0]))));
    v.y = Math.max(0, Math.floor(Math.min(...p.map((q) => q[1]))));
    v.w = Math.min(W, Math.ceil(Math.max(...p.map((q) => q[0])))) - v.x;
    v.h = Math.min(Hj, Math.ceil(Math.max(...p.map((q) => q[1])))) - v.y;
    return v;
  }

  function passa() {
    const v = matt();
    H.v = v;
    if (H.fig) H.fig.kamera(v);
    const s = H.vy.style;
    s.setProperty('--hx', `${v.cx.toFixed(0)}px`);
    // (händerna på disken och ansiktet, i ljuset medan han räknar ned: .rh-slackt)
    s.setProperty('--hy', `${H.m.iBild(v, 0, H.m.BORD.Y, 700)[1].toFixed(0)}px`);
    s.setProperty('--fy', `${((H.m.iBild(v, ...H.m.MATT.topp)[1] + H.m.iBild(v, ...KRAGE)[1]) / 2).toFixed(0)}px`);
    // väggen: bilden från samma kamera, lagd så att den passar (scripts/hasse/bak.html)
    const b = H.m.BAK[H.hog ? 'hog' : 'bred'];
    const f = v.s / b.S;
    for (const i of H.vy.querySelectorAll('.rh-bak')) Object.assign(i.style, { left: `${(v.cx - b.px * f).toFixed(1)}px`, top: `${(v.ey - b.py * f).toFixed(1)}px`, width: `${(b.W * f).toFixed(1)}px`, height: `${(b.H * f).toFixed(1)}px` });
    // trafiken på bron syns bara genom glaset (rutorna, broDuk ovan); när fönstret ändras börjar den om där den var
    if (H.ute && H.ute.rutor) {
      broDuk(v, b, f, H.hog ? 'hog' : 'bred');
      broRita(performance.now());
    }
    if (H.bro && H.bro.geo && H.bro.geo !== [v.cx, v.ey, v.s, uteLage()].join()) { bronBort(); bronSnart(true); }
    // pulten: ritas en gång, med väggen i träets glans (medan fönstret ändras först när det har stannat)
    let disk = Promise.resolve();
    if (H.fig) {
      // (väggen med dagsljuset, eller bilden som den är; ny: duken har ritats om sedan disken ritades)
      const bild = H.vaggBild || $(H.ljus && H.ljus.lys ? 'img.rh-lys' : 'img.rh-bak:not(.rh-lys)');
      // (bara när något har ändrats: samma figur, fönster, vägg och dag ger samma disk, och den tar en tiondels
      // sekund att rita – så länge fick varje nytt besök vänta på den)
      const som = [H.figNr, v.W, v.H, v.cx.toFixed(2), v.ey.toFixed(2), v.s.toFixed(5), H.vaggNr, new Date().toDateString()].join();
      if (som !== H.diskSom) {
        const n = ++H.diskNr;
        const rita = () => (bild.complete === false ? bild.decode() : Promise.resolve()).then(() => {
          if (n !== H.diskNr || !H.fig) return;
          const ny = H.diskVagg !== H.vaggNr;
          H.diskVagg = H.vaggNr;
          H.diskSom = null;
          return Promise.resolve(H.fig.diskBild($('.rh-disk'), v, { bild, ny, ...b, nota: $('.rh-nota') })).then(() => { if (n === H.diskNr) H.diskSom = som; });
        }).catch(() => {});
        clearTimeout(H.diskT);
        if (H.on) H.diskT = setTimeout(rita, 150);
        else disk = rita();
      }
    }
    samtalet(v);
    if (H.vy.classList.contains('kragen') || $('.rh-skal')) tillKragen();
    if (H.kupong) H.kupong.passa();
    pultPapper();
    lopsedel();
    pynt();
    passaSpalter();
    return disk;
  }

  // Högtidspyntet bakom honom (pyntBild i rum-hasse-3d.js, pyntet i rum-pynt.js): det som hänger i glaspartiet
  // och står på bardisken när det är högtid, samma saker som i affären. Det ritas när bilden passas in (fönstret,
  // figuren och ljuset), bara när något av det har ändrats, och en stund efter disken, så att det inte står i
  // vägen för svängen hit.
  function pynt() {
    const ut = $('.rh-pynt');
    if (!ut || !H.fig || !H.fig.pyntBild || !H.v) return;
    clearTimeout(H.pyntT);
    H.pyntT = setTimeout(async () => {
      try {
        const P = await import('./rum-pynt.js');
        const namn = P.pyntet(window.Vader ? Vader.nu() : null);
        const l = H.ljus || null;
        const v = H.v;
        const som = [namn, H.figNr, H.hog, v.W, v.H, v.cx.toFixed(1), v.ey.toFixed(1), v.s.toFixed(5), l ? [l.k, l.dag, l.f].map((x) => x.toFixed(2)).join('/') : ''].join();
        if (som === H.pyntSom) return;
        H.pyntSom = som;
        await H.fig.pyntBild(ut, v, { namn, hog: H.hog, ljus: l, bak: H.m.BAK[H.hog ? 'hog' : 'bred'] });
      } catch (e) {
        // (utan pyntet: väggen som vanligt)
        ut.hidden = true;
      }
    }, 400);
  }

  // Samtalet: på höjden under honom, annars i en spalt till vänster om honom. På höjden går det upp till
  // kragen när hans text inte får plats under honom (tillKragen).
  function samtalet(v = H.v) {
    if (!v) return;
    const s = H.vy.style;
    const sa = $('.rh-samtal').style;
    const fo = $('.rh-fot').style;
    if (H.hog) {
      const topp = Math.min(v.hand + 10, v.H * 0.6);
      // (vid kragen, eller så mycket lägre som texten inte behöver: H.krage)
      const krage = Math.min(topp, H.m.iBild(v, ...KRAGE)[1] + 22 + (H.krage || 0));
      sa.top = `${(H.vy.classList.contains('kragen') ? krage : topp).toFixed(0)}px`;
      sa.left = sa.width = fo.left = fo.width = '';
      s.setProperty('--mork', `${(topp - 46).toFixed(0)}px`);
      s.setProperty('--mork-krage', `${(krage - 36).toFixed(0)}px`);
    } else {
      const hoger = v.vanster - 28;
      const bredd = Math.min(hoger - 28, Math.max(340, v.W * 0.3), 620);
      const vanster = Math.max(28, (hoger - bredd) * 0.5);
      sa.top = '';
      sa.left = fo.left = `${vanster.toFixed(0)}px`;
      sa.width = fo.width = `${bredd.toFixed(0)}px`;
      s.setProperty('--samtal-x', `${vanster.toFixed(0)}px`);
      s.setProperty('--samtal-b', `${bredd.toFixed(0)}px`);
      s.setProperty('--mork', `${(hoger + 70).toFixed(0)}px`);
      // (diskens kant: efter omgången står gänget mitt emellan den och samtalets överkant, .rh-gang i rum-hasse.css)
      s.setProperty('--kant', `${v.kant.toFixed(0)}px`);
    }
  }
  // I telefonen på höjden fick hans text om matchen en och en halv rad under domen, rutorna och svaren. Får den
  // inte plats går samtalet nu upp mot kragen och mörkret med det, så att den går att läsa i ett svep; ansiktet
  // syns kvar. Inte högre än texten behöver (H.krage), och raden över rutorna, där han frågar om kupongen, har
  // sin plats från början (rum-hasse.css), så att inget flyttar sig när han säger det. I telefonen på bredden
  // (lågt fönster) räcker höjden inte ens till texten, och där fick den en rad: där rullar hela samtalet i
  // stället, med texten hel och rutorna och svaren under den. Prövas när texten har skrivits (svara, tidigare)
  // och när fönstret ändras, och släpps när samtalet byts ut (mount).
  const lagt = () => matchMedia('(max-height: 500px)').matches;
  function tillKragen() {
    const s = $('.rh-samtal');
    const tx = s.querySelector(':scope > .rh-text');
    H.vy.classList.remove('kragen');
    H.krage = 0;
    if (tx) tx.classList.remove('kragen');
    samtalet();
    const skal = Boolean(tx && tx.classList.contains('rh-skal'));
    if (skal) {
      // (datorn, i ett lågt fönster: skrällens text blir lite mindre i stället för att gömma de sista raderna)
      tx.style.fontSize = '';
      if (!(H.hog || lagt())) for (let k = 1.09; k >= 0.94 && tx.scrollHeight > tx.clientHeight + 1; k -= 0.03) tx.style.fontSize = `${k.toFixed(2)}em`;
    }
    if (!tx || tx.scrollHeight <= tx.clientHeight + (skal && !H.hog ? 1 : 4)) {
      if (tx) tx.classList.remove('mer');
      return;
    }
    if (!(H.hog || lagt())) {
      if (skal) tonaKanten(tx);
      return;
    }
    tx.classList.add('kragen');
    H.vy.classList.add('kragen');
    // (skrällarna bläddrar man mellan: där står knapparna kvar och bara texten rullar)
    const rull = H.hog || tx.classList.contains('rh-skal') ? tx : s;
    if (H.hog) {
      samtalet();
      // (texten själv: scrollHeight blir aldrig mindre än rutan)
      const r = document.createRange();
      r.selectNodeContents(tx);
      H.krage = Math.max(0, Math.floor(tx.clientHeight - r.getBoundingClientRect().height - 2));
      if (H.krage) samtalet();
    }
    tx.scrollTop = s.scrollTop = 0;
    tonaKanten(rull);
  }
  // Står det mer under kanten tonas den sista raden ut i stället för att skäras av mitt i.
  function tonaKanten(rull) {
    const mer = () => rull.classList.toggle('mer', rull.scrollTop + rull.clientHeight < rull.scrollHeight - 4);
    if (!rull.dataset.mer) {
      rull.dataset.mer = '1';
      rull.addEventListener('scroll', mer, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(mer).observe(rull);
    }
    mer();
  }

  // ---------- det som ligger på pulten ----------
  //
  // Det som ligger på pulten i rummet ligger där också här: kupongen, efter omgången protokollet, och Helgarderat,
  // på pultens arm som går fram längs ens högra sida (papper i rum-hasse-3d.js). Samma papper med samma innehåll,
  // i rummets ordning (tidningen under kupongen), under notan, koppen och hans händer. Var de ligger räknas ur
  // rummet, ur pappret och transformerna i rummets plan, så att det stämmer också i telefonen, där rummet lägger dem
  // annorlunda (.rum.smal). Kupongen är borta från pulten medan han har den (din kupong, rum-hasse-kupong.js), och när
  // han lämnar tillbaka den ritas rummet om först (omRum), så att hans kryss syns på den. Förut var pultens arm tom här,
  // fast protokollet låg där i rummet (ändrat 2026-11-10).
  function pultPapper(omRum = false) {
    const c = $('.rh-pulten');
    // (utan papper: en äldre rum-hasse-3d.js i webbläsarens cache)
    if (!c || !H.v || !H.m || !H.m.papper) return;
    if (omRum && window.Rum && Rum.redraw) Rum.redraw();
    const kup = H.rum.querySelector('#rum-kupong');
    const blad = kup && kup.querySelector(':scope > .rum-block');
    const tidning = H.rum.querySelector('#rum-helgarderat');
    const lista = [
      tidning && tidning.childElementCount && !tidning.classList.contains('uppe') ? ['hg', tidning, tidning.innerHTML] : null,
      blad ? (H.rum.classList.contains('protokoll-uppe') ? null : ['blad', blad, blad.outerHTML])
        : kup && kup.childElementCount && !kup.querySelector('.rum-vand') ? ['kup', kup, kup.innerHTML] : null,
    ].filter(Boolean);
    H.papper = H.papper || {};
    const kvar = new Set();
    for (const [kl, fran, html] of lista) {
      const s = iScenen(fran);
      const p = s && H.m.papper(H.v, s.hornen, s.w, s.h);
      if (!p) continue;
      let e = H.papper[kl];
      if (!e || e.html !== html) {
        if (e) e.remove();
        e = document.createElement('div');
        e.className = `rh-pa ${kl}`;
        e.innerHTML = kl === 'kup' ? `<span class="rum-kup rh-pa-kup">${html}</span>` : kl === 'hg' ? `<span class="rh-pa-hg">${html}</span>` : html;
        e.html = html;
        H.papper[kl] = e;
      }
      Object.assign(e.style, { width: `${s.w}px`, height: `${s.h}px`, transform: p.form, clipPath: p.klipp });
      // (i rummets ordning: tidningen underst)
      c.append(e);
      kvar.add(kl);
    }
    for (const kl of Object.keys(H.papper)) {
      if (kvar.has(kl)) continue;
      H.papper[kl].remove();
      delete H.papper[kl];
    }
  }
  // Ett papper i rummet: dess hörn i rummets scen, genom dess och föräldrarnas transformer upp till planet det ligger
  // i (planet står i vila i scenens bildpunkter). → { w, h, hornen }, eller null
  function iScenen(el) {
    const plan = el.closest('.rum-pl');
    const kedja = [];
    for (let e = el; e !== plan; e = e.offsetParent) {
      if (!e) return null;
      kedja.unshift(e);
    }
    let M = new DOMMatrix();
    for (const e of kedja) {
      const cs = getComputedStyle(e);
      const [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat);
      M = M.translate(e.offsetLeft + ox, e.offsetTop + oy).multiply(new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform)).translate(-ox, -oy);
    }
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return null;
    const hornen = [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => {
      const q = M.transformPoint(new DOMPoint(x, y));
      return [q.x / q.w, q.y / q.w];
    });
    return { w, h, hornen };
  }

  // ---------- veckans löpsedel ----------
  //
  // Veckans löpsedel (rum-affischer.js, som ritar den åt rummet) hänger här, i en smal svart ram bakom glas, i
  // mässingskroken i fältet på bardiskens front nedanför till höger om honom (SCEN.LOPSEDEL), i en tunn tråd, så
  // att ramen lutar lite ut från fronten upptill (2026-11-13: "sätt den här löpsedeln nedanför till höger om
  // hasse backe – där nere på väggen – på ett snyggt sätt istället"; förut stod den i ett ställ utanför
  // affärens dörr). Den hör till hans bild: samma kamera (lopsedel i rum-hasse-3d.js), lika oskarp som väggen,
  // och i det ljus som faller på fronten där, läst ur väggens bild (lopLjus), så att den inte tar mer plats än
  // det andra på väggen. Pulten ligger framför den. Ett klick visar den inzoomad och skarp (lopNara).
  // Ramen i sina egna bildpunkter: sedeln (100 × 140) RAM in från kanten, och tråden till kroken ovanför.
  const LOP = { RAM: 4, W: 108, H: 148 };
  // Tråden: från kroken (NED över ramen, i ramens mått) ned till fästena på ramens baksida, en bit in från
  // sidorna och under överkanten, så att det som syns är ett smalt V från kroken till överkanten.
  const LOP_TRAD = (() => {
    const ned = 92 / (600 / LOP.W);
    const fast = [40, 14];
    const ut = (fast[0] * ned) / (ned + fast[1]);
    const m = LOP.W / 2;
    return { ned, d: `M${(m - ut).toFixed(2)} ${ned.toFixed(2)} L${m} 0.4 L${(m + ut).toFixed(2)} ${ned.toFixed(2)}` };
  })();
  function lopsedel() {
    const knapp = $('.rh-lop');
    const sedel = window.Rum && Rum.lopsedel ? Rum.lopsedel() : null;
    // (utan sedel: rummets saker är inte ritade än; utan lopsedel: en äldre rum-hasse-3d.js i cachen)
    clearTimeout(H.lopT);
    if (!knapp || !H.v || !H.m || !H.m.lopsedel || !sedel || !sedel.childElementCount) {
      if (knapp) knapp.hidden = true;
      // (rummets saker ritas efter figurerna, och i telefonen hinner man hit först: igen strax, medan hans bild syns)
      if (knapp && H.m && H.m.lopsedel) H.lopT = setTimeout(() => { if (!H.vy.hidden) lopsedel(); }, 2500);
      return;
    }
    // samma sedel som i rummets ritning, kopierad när den har ändrats (rubriken, numret, slitaget)
    const html = sedel.outerHTML;
    if (html !== H.lopHtml) {
      H.lopHtml = html;
      knapp.innerHTML = `<svg class="rh-lop-trad" viewBox="0 0 ${LOP.W} ${LOP_TRAD.ned.toFixed(2)}" aria-hidden="true"><path d="${LOP_TRAD.d}"/></svg>` +
        `<span class="rh-lop-ram">${html}<i class="rh-lop-glas"></i></span><i class="rh-lop-ljus"></i>`;
      knapp.setAttribute('aria-label', `${sedel.title || 'Veckans löpsedel'}. Visa den.`);
    }
    const b = H.m.BAK[H.hog ? 'hog' : 'bred'];
    const p = H.m.lopsedel(H.v, LOP.W, LOP.H, b);
    knapp.style.transform = p.form;
    knapp.style.setProperty('--oskarp', `${(p.oskarp / p.skala).toFixed(2)}px`);
    // ljuset ändras med väggen (lysröret, dagsljuset och vädret: vagg) och med fönstret (var ramen syns i bilden)
    const som = `${H.vaggNr}|${p.ruta.flat().map((x) => x.toFixed(0)).join()}`;
    if (som !== H.lopLjusSom) {
      H.lopLjusSom = som;
      const l = lopLjus(p.ruta);
      knapp.style.setProperty('--lop-ljus', l ? l[0] : '');
      knapp.style.setProperty('--lop-ljus2', l ? l[1] : '');
    }
    knapp.hidden = false;
  }
  // Ljuset på bardiskens front där ramen hänger, läst ur väggens bild (scripts/hasse/bak.html): bilden är trä i
  // ljus, tonat (aces efter 0,7 gånger ljuset) och gammakorrigerat, så att ljuset är bildpunkten tillbaka genom
  // tonen, delat med träets färg (barTra i bak.html, fronten i genomsnitt). Samma ljus på sedelns papper ger dess
  // färg i bilden, och den läggs över ramen som multiplikation (--lop-ljus överst och --lop-ljus2 nederst, där
  // fronten ofta är mörkare under skivan). Ingen bild av väggen: inget (rum-hasse.css har en dämpad ton).
  // Papperet reflekterar ungefär tio gånger så mycket som den mörka mahognyn, och i det ljus som träet visar blev
  // sedeln nästan vit och det ljusaste på väggen. Den ska inte ta uppmärksamheten (2026-11-13: "inte på ett sätt
  // som stjäl för mycket uppmärksamhet"), så ljuset dämpas (DAMPA) och gulnar som glaset i en bar där det röks
  // cigarr: den hänger också i skuggan under skivans kant, som bara delvis syns i träet bredvid.
  const TRA = [0.08, 0.0284, 0.0113];
  const DAMPA = [0.42, 0.38, 0.32];
  const PAPPER = [241, 232, 213].map((x) => x / 255);
  function lopLjus(ruta) {
    const c = H.vy.classList.contains('vagg') ? $('.rh-vagg') : null;
    if (!c || !c.width) return null;
    const xs = ruta.map((q) => q[0]);
    const ys = ruta.map((q) => q[1]);
    // (inom ramen, en bit in från kanterna)
    const x0 = Math.max(0, Math.min(...xs));
    const x1 = Math.min(c.width, Math.max(...xs));
    const y0 = Math.max(0, Math.min(...ys));
    const y1 = Math.min(c.height, Math.max(...ys));
    if (!(x1 - x0 > 4 && y1 - y0 > 4)) return null;
    // (en liten kopia av rutan, så att väggens duk inte behöver läsas tillbaka från grafikkortet)
    const N = 12;
    const k = H.lopDuk || (H.lopDuk = document.createElement('canvas'));
    k.width = N;
    k.height = N;
    const kx = k.getContext('2d', { willReadFrequently: true });
    let d;
    try {
      kx.clearRect(0, 0, N, N);
      kx.drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, N, N);
      d = kx.getImageData(0, 0, N, N).data;
    } catch (e) {
      return null;
    }
    const lin = (x) => (x / 255) ** 2.2;
    // aces tillbaka: y = x(2,51x + 0,03) / (x(2,43x + 0,59) + 0,14)
    const tillbaka = (y) => {
      const v = Math.min(0.985, y);
      const a = 2.51 - 2.43 * v;
      const bb = 0.03 - 0.59 * v;
      return (-bb + Math.sqrt(bb * bb + 4 * a * 0.14 * v)) / (2 * a);
    };
    const aces = (x) => (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    const halva = (r0, r1) => {
      const s = [0, 0, 0];
      let n = 0;
      for (let y = r0; y < r1; y++) for (let x = 0; x < N; x++) {
        const i = (y * N + x) * 4;
        if (d[i + 3] < 200) continue;
        for (let j = 0; j < 3; j++) s[j] += lin(d[i + j]);
        n++;
      }
      if (!n) return null;
      // ljuset på fronten, och papperet i det (högst så ljust som papperet självt)
      const ljus = s.map((x, j) => (tillbaka(x / n) / 0.7 / TRA[j]) * DAMPA[j]);
      const ton = ljus.map((e, j) => Math.min(1, aces(0.7 * e * lin(PAPPER[j] * 255)) ** (1 / 2.2) / PAPPER[j]));
      return `rgb(${ton.map((x) => Math.round(x * 255)).join(', ')})`;
    };
    const o = halva(0, N / 2);
    const u = halva(N / 2, N);
    return o && u ? [o, u] : null;
  }

  // ---------- Nacionals flagga ----------
  //
  // DL:s lag (2026-11-16: "lägg in en flagga som tillhör Nacional där nere på Hasse Backes vägg. Det får sannolikt
  // inte plats helt - men delvis", "På ett snyggt och patinasätt"): en gammal flagga, blekt och gulnad av röken, med
  // veck där den har legat hopvikt, 150 × 90 cm ("De brukar ju vara stora"), fäst under bardiskens skiva till höger
  // om löpsedeln och ut över krokarna (SCEN.FLAGGA), och ut ur bilden till höger. Bilden (scripts/hasse/flagga.mjs)
  // är tyget i neutralt ljus, med vecken, krokarna under och skuggan på fronten, och lika oskarp som väggen; det som
  // skivan skymmer är genomskinligt. Den läggs på väggens duk när den ritas (vagg), genom hans kamera (flaggan i
  // rum-hasse-3d.js, exakt i perspektiv bildpunkt för bildpunkt), i det ljus som faller på fronten där: läst ur
  // väggen före flaggan och tonat som bakningen (aces efter 0,7 gånger ljuset), som löpsedeln (lopLjus). Så hör den till väggen: inget eget lager, röken ligger över den och disken speglar den.
  // FLAGG_DAMPA: som löpsedeln ska den inte ta uppmärksamheten, och tyget är ljusare än mahognyn runt om.
  const FLAGG_DAMPA = [0.4, 0.37, 0.32];
  const acesUt = (x) => (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  const acesIn = (y) => {
    const v = Math.min(0.985, y);
    const a = 2.51 - 2.43 * v;
    const bb = 0.03 - 0.59 * v;
    return (-bb + Math.sqrt(bb * bb + 4 * a * 0.14 * v)) / (2 * a);
  };
  const LIN8 = new Float32Array(256).map((_, i) => (i / 255) ** 2.2);
  const GAMMA = new Uint8ClampedArray(16384).map((_, i) => Math.round(255 * (i / 16383) ** (1 / 2.2)));
  // Var flaggan hamnar på väggens duk (W × Hh, väggens bild): rutan (x0, y0, w × h) och vägen tillbaka från duken
  // till flaggans bild (planet genom kameran är en homografi, inv), och rutan i bilden (r)
  function flaggLage(W, Hh) {
    const { BAK } = H.m;
    const b = Math.abs(W - BAK.hog.W) < Math.abs(W - BAK.bred.W) ? BAK.hog : BAK.bred;
    const k = W / b.W;
    const pa = H.m.flaggan(b, 1, 1);
    if (!pa) return null;
    const [[q0x, q0y], [q1x, q1y], [q2x, q2y], [q3x, q3y]] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => pa(u, v).map((z) => z * k));
    const dx1 = q1x - q2x;
    const dx2 = q3x - q2x;
    const dx3 = q0x - q1x + q2x - q3x;
    const dy1 = q1y - q2y;
    const dy2 = q3y - q2y;
    const dy3 = q0y - q1y + q2y - q3y;
    const den = dx1 * dy2 - dx2 * dy1;
    if (!den) return null;
    const g = (dx3 * dy2 - dx2 * dy3) / den;
    const hh = (dx1 * dy3 - dx3 * dy1) / den;
    const a = q1x - q0x + g * q1x;
    const bq = q3x - q0x + hh * q3x;
    const d = q1y - q0y + g * q1y;
    const e = q3y - q0y + hh * q3y;
    const inv = [e - q0y * hh, q0x * hh - bq, bq * q0y - q0x * e, q0y * g - d, a - q0x * g, q0x * d - a * q0y, d * hh - e * g, bq * g - a * hh, a * e - bq * d];
    const xs = [q0x, q1x, q2x, q3x];
    const ys = [q0y, q1y, q2y, q3y];
    const x0 = Math.max(0, Math.floor(Math.min(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys)));
    const w = Math.min(W, Math.ceil(Math.max(...xs))) - x0;
    const h = Math.min(Hh, Math.ceil(Math.max(...ys))) - y0;
    if (w < 2 || h < 2) return null;
    return { x0, y0, w, h, inv, r: [x0 / k, y0 / k, w / k, h / k], sort: b === BAK.hog ? 'hog' : 'bred' };
  }
  // Det som behövs innan väggen ritas: flaggans bildpunkter (en gång) och väggen där den hänger i små prov
  // (FLAGG_PROV, RGB), ur rum/hasse-flagga.json (scripts/hasse/flagga.mjs läser väggens sex bilder i förväg). Att
  // läsa dem här, ur väggens duk eller ur bilderna, höll huvudtråden 50–80 ms med fyra gånger långsammare processor.
  // Är proven gamla (rutan stämmer inte, väggen har fått nya mått) läses bilden här i stället, en gång per bild.
  // bilder: väggen (en, eller två medan lysröret tonas), dag: dagsljusets bild eller null.
  // → { x0, y0, w, h, inv, r, sort, prov: [RGB, …], dag: RGB eller null } eller null
  const FLAGG_PROV = [16, 12];
  async function flaggForbered(W, Hh, bilder, dag) {
    const f = H.flagga;
    if (!f || !H.m || !H.m.flaggan) return null;
    try {
      if (!H.flaggTex || H.flaggTex.src !== f.src) {
        await f.decode();
        const bm = window.createImageBitmap ? await createImageBitmap(f) : f;
        const t = document.createElement('canvas');
        t.width = f.naturalWidth;
        t.height = f.naturalHeight;
        const tx = t.getContext('2d', { willReadFrequently: true });
        tx.drawImage(bm, 0, 0);
        H.flaggTex = { src: f.src, w: t.width, h: t.height, d: tx.getImageData(0, 0, t.width, t.height).data };
      }
    } catch (e) {
      return null;
    }
    const som = `${W}x${Hh}`;
    if (!H.flaggLagen || H.flaggLagen.som !== som) H.flaggLagen = { ...(flaggLage(W, Hh) || {}), som };
    const lage = H.flaggLagen;
    if (!lage.inv) return null;
    const { r } = lage;
    const fardiga = H.flaggLjus ? await H.flaggLjus : null;
    const rf = fardiga && fardiga.r && fardiga.r[lage.sort];
    const stammer = rf && rf.every((v, i) => Math.abs(v - r[i]) < 0.5);
    H.flaggProv = H.flaggProv || new Map();
    const prov = (img) => {
      const namn = img.src.split('/').pop().split('?')[0];
      if (stammer && fardiga.prov && fardiga.prov[namn]) return Uint8Array.from(atob(fardiga.prov[namn]), (c) => c.charCodeAt(0));
      const nyckel = `${img.src}|${r.join()}`;
      if (!H.flaggProv.has(nyckel)) {
        const [n, m] = FLAGG_PROV;
        H.flaggProv.set(nyckel, (async () => {
          const k2 = document.createElement('canvas');
          k2.width = n;
          k2.height = m;
          const kx = k2.getContext('2d', { willReadFrequently: true });
          try {
            kx.drawImage(await createImageBitmap(img, r[0], r[1], r[2], r[3], { resizeWidth: n, resizeHeight: m, resizeQuality: 'medium' }), 0, 0, n, m);
          } catch (e) {
            kx.drawImage(img, r[0], r[1], r[2], r[3], 0, 0, n, m);
          }
          const d = kx.getImageData(0, 0, n, m).data;
          return Uint8Array.from({ length: n * m * 3 }, (_, i) => d[((i / 3) | 0) * 4 + (i % 3)]);
        })().catch(() => null));
      }
      return H.flaggProv.get(nyckel);
    };
    const [p, d] = await Promise.all([Promise.all(bilder.map(prov)), dag ? prov(dag) : null]);
    if (!p.every(Boolean)) return null;
    return { ...lage, prov: p, dag: d };
  }
  function flagga(x, fl, vaggen) {
    const T = H.flaggTex;
    const { x0, y0, w, h } = fl;
    const [iA, iB, iC, iD, iE, iF, iG, iH, iI] = fl.inv;
    const ljus = frontLjus(vaggen, w, h);
    if (!ljus) return;
    const o = H.flaggDuk || (H.flaggDuk = document.createElement('canvas'));
    o.width = w;
    o.height = h;
    const ox = o.getContext('2d');
    const ut = ox.createImageData(w, h);
    const p = ut.data;
    const td = T.d;
    const L = [0, 0, 0];
    for (let py = 0; py < h; py++) {
      const Y = y0 + py + 0.5;
      for (let px = 0; px < w; px++) {
        const X = x0 + px + 0.5;
        const n = iG * X + iH * Y + iI;
        const u = (iA * X + iB * Y + iC) / n;
        const v = (iD * X + iE * Y + iF) / n;
        if (!(u > 0 && u < 1 && v > 0 && v < 1)) continue;
        // bilinjärt, med färgen vägd efter täckningen (så att det genomskinliga inte svärtar kanterna)
        const fx = Math.min(T.w - 1.001, Math.max(0, u * T.w - 0.5));
        const fy = Math.min(T.h - 1.001, Math.max(0, v * T.h - 0.5));
        const ix = fx | 0;
        const iy = fy | 0;
        const sx = fx - ix;
        const sy = fy - iy;
        let r = 0;
        let gg = 0;
        let bb = 0;
        let al = 0;
        for (let q = 0; q < 4; q++) {
          const wq = (q & 1 ? sx : 1 - sx) * (q & 2 ? sy : 1 - sy);
          const i = ((iy + (q >> 1)) * T.w + ix + (q & 1)) * 4;
          const aw = wq * td[i + 3];
          r += aw * td[i];
          gg += aw * td[i + 1];
          bb += aw * td[i + 2];
          al += aw;
        }
        if (al < 1) continue;
        ljus(px, py, L);
        const j = (py * w + px) * 4;
        p[j] = GAMMA[Math.min(16383, (acesUt(L[0] * LIN8[Math.round(r / al)]) * 16383) | 0)];
        p[j + 1] = GAMMA[Math.min(16383, (acesUt(L[1] * LIN8[Math.round(gg / al)]) * 16383) | 0)];
        p[j + 2] = GAMMA[Math.min(16383, (acesUt(L[2] * LIN8[Math.round(bb / al)]) * 16383) | 0)];
        p[j + 3] = al;
      }
    }
    ox.putImageData(ut, 0, 0);
    x.drawImage(o, x0, y0);
  }
  // Ljuset på fronten där flaggan hänger (w × h på duken), som löpsedelns (lopLjus), på ett grovt rutnät ur väggen i
  // små prov (v: RGB, FLAGG_PROV): varje ruta en bit under mitten av sina prov, så att mässingen i kroken och glansen
  // i träet inte lyser upp tyget. → ljus(px, py, ut): 0,7 gånger ljuset gånger FLAGG_DAMPA i (px, py) på duken inom
  // rutan, bilinjärt mellan rutorna.
  function frontLjus(v, w, h) {
    const GX = 8;
    const GY = 6;
    const S = FLAGG_PROV[0] / GX;
    const N = FLAGG_PROV[0];
    const celler = [];
    for (let gy = 0; gy < GY; gy++) {
      for (let gx = 0; gx < GX; gx++) {
        const prov = [];
        for (let yy = 0; yy < S; yy++) {
          for (let xx = 0; xx < S; xx++) {
            const i = ((gy * S + yy) * N + gx * S + xx) * 3;
            prov.push([0, 1, 2].map((j) => acesIn(((v[i + j] || 0) / 255) ** 2.2) / 0.7 / TRA[j]));
          }
        }
        prov.sort((s, t) => s[0] + s[1] + s[2] - t[0] - t[1] - t[2]);
        celler.push(prov.length ? prov[Math.floor(prov.length * 0.4)] : null);
      }
    }
    const bra = celler.filter(Boolean);
    if (!bra.length) return null;
    const medel = [0, 1, 2].map((j) => bra.reduce((s, q) => s + q[j], 0) / bra.length);
    const M = celler.map((q) => (q || medel).map((e, j) => 0.7 * e * FLAGG_DAMPA[j]));
    return (px, py, ut) => {
      const fx = Math.min(GX - 1, Math.max(0, ((px + 0.5) / w) * GX - 0.5));
      const fy = Math.min(GY - 1, Math.max(0, ((py + 0.5) / h) * GY - 0.5));
      const ix = Math.min(GX - 2, fx | 0);
      const iy = Math.min(GY - 2, fy | 0);
      const sx = fx - ix;
      const sy = fy - iy;
      const m00 = M[iy * GX + ix];
      const m10 = M[iy * GX + ix + 1];
      const m01 = M[(iy + 1) * GX + ix];
      const m11 = M[(iy + 1) * GX + ix + 1];
      for (let j = 0; j < 3; j++) ut[j] = (m00[j] * (1 - sx) + m10[j] * sx) * (1 - sy) + (m01[j] * (1 - sx) + m11[j] * sx) * sy;
    };
  }
  // Närbilden: löpsedeln förstoras från där den hänger till mitt i bilden, skarp och i fullt ljus, över baren
  // som mörknar bakom. Ett klick, Esc eller bakåt lägger tillbaka den, och man är kvar hos honom. Med minskad
  // rörelse tonar den bara in och ut.
  function lopNara() {
    const knapp = $('.rh-lop');
    if (H.lop || !knapp || knapp.hidden || !H.lopHtml) return;
    const ram = knapp.querySelector('.rh-lop-ram');
    const fran = ram.getBoundingClientRect();
    const n = document.createElement('div');
    n.className = 'rh-lop-nara';
    n.setAttribute('role', 'dialog');
    n.setAttribute('aria-label', knapp.getAttribute('aria-label').replace(/\. Visa den\.$/, ''));
    n.tabIndex = -1;
    // (ordet Tillbaka i foten lägger bort den som bakåt: RumBak.ned)
    n.innerHTML = `<i class="rh-lop-fond"></i><div class="rh-lop-bild"><span class="rh-lop-ram">${H.lopHtml}<i class="rh-lop-glas"></i></span></div>`;
    H.vy.append(n);
    const bild = n.querySelector('.rh-lop-bild');
    // så stor som ryms: det mesta av höjden, och inom bredden
    const k = Math.min((innerHeight * 0.84) / LOP.H, (innerWidth * 0.9) / LOP.W);
    bild.style.setProperty('--k', k.toFixed(3));
    const ut = () => lopUt();
    n.addEventListener('click', (e) => {
      e.stopPropagation();
      ut();
    });
    H.lop = { n, knapp };
    knapp.classList.add('nara');
    if (window.RumBak) RumBak.fram('hasse-lop', (nu) => lopUt(nu));
    n.focus({ preventScroll: true });
    const fond = n.querySelector('.rh-lop-fond');
    if (calm()) {
      n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      return;
    }
    // från ramen på fronten (dess ruta i fönstret) till mitten
    const mal = bild.getBoundingClientRect();
    const s = fran.height / mal.height;
    const dx = fran.left + fran.width / 2 - (mal.left + mal.width / 2);
    const dy = fran.top + fran.height / 2 - (mal.top + mal.height / 2);
    bild.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, filter: 'brightness(0.55)' }, { transform: 'none', filter: 'brightness(1)' }],
      { duration: 460, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    fond.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
    H.lop.fran = [dx, dy, s];
  }
  // tillbaka till fronten (nu: direkt, utan rörelse)
  function lopUt(nu = false) {
    const L = H.lop;
    if (!L) return;
    H.lop = null;
    if (window.RumBak) RumBak.bort('hasse-lop');
    const klar = () => {
      L.n.remove();
      L.knapp.classList.remove('nara');
    };
    if (nu || (window.RumBak && RumBak.snabbt)) {
      klar();
      return;
    }
    if (H.on) L.knapp.focus({ preventScroll: true });
    L.n.style.pointerEvents = 'none';
    if (calm() || !L.fran) {
      L.n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.then(klar, klar);
      return;
    }
    const [dx, dy, s] = L.fran;
    L.n.querySelector('.rh-lop-fond').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
    L.n.querySelector('.rh-lop-bild').animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})`, filter: 'brightness(0.55)' }],
      { duration: 340, easing: 'cubic-bezier(0.5, 0, 0.75, 0.6)', fill: 'forwards' }).finished.then(klar, klar);
  }

  async function bygg() {
    H.hog = hog();
    H.vy.classList.toggle('hog', H.hog);
    await Promise.all(forladda());
    H.m = H.m || await import('./rum-hasse-3d.js');
    Object.assign(GEST, H.m.KLIPP);
    // väggen i lysrörets ljus, eller i nattens (bara den som syns hämtas, båda medan lysröret tonas)
    const l = tand();
    bilder(l);
    // och dagsljuset genom fönstret på den (om ljuset, vädret eller fönstret har ändrats sedan den ritades)
    if (!vaggSom(l)) await vaggNu(l);
    // (fönstret har vridits sedan sist: han sitter på ett annat sätt)
    if (H.fig && H.figHog !== H.hog) borta();
    let ny = false;
    if (!H.fig) {
      H.figHog = H.hog;
      H.fig = await H.m.figuren($('.rh-duk'), { hog: H.hog, latt: latt() || steg() >= 2, pr: pixlar() });
      H.figNr = (H.figNr || 0) + 1;
      ny = true;
    }
    // cigarren som den var, eller slocknad om han har låtit den ligga sedan sist
    cigarrIgen();
    // och tidningen, om han läser när man kommer (Helgarderat i en ny figur: hg)
    const hg = tidningKlar();
    // (disken och Helgarderat hinner ritas innan kameran slår dit, men dem väntar man inte länge på)
    await Promise.race([Promise.all([passa(), hg]), new Promise((ok) => setTimeout(ok, 1500))]);
    // (en ny figur ritas en gång redan här, utom synhåll: grafikprogrammen görs i ordning nu och inte när
    // kameran ska svänga)
    if (ny && H.fig && !H.on) H.fig.rita(0, performance.now() / 1000);
  }
  H.diskNr = 0;
  function borta() {
    H.fig.borta();
    H.fig = null;
    const c = $('.rh-duk');
    c.replaceWith(c.cloneNode(false));
  }

  // ---------- hans bild görs i ordning i förväg ----------
  //
  // Hans bild står parkerad strax till vänster om rummet medan den görs i ordning och tills kameran hämtar
  // den (.parkerad i rum-hasse.css): framme i sidan, i ett eget lager som grafikkortet redan har ritat när
  // svängen börjar, men utom synhåll och utan att gå att nå. Förut lades den rakt över rummet medan figuren
  // byggdes (rummet försvann bakom hans vägg i upp till en sekund och kom sedan tillbaka, innan kameran
  // svängde), och varje sväng väntade en eller ett par tiondelar på att lagren skulle ritas.
  function parkera() {
    H.vy.classList.add('parkerad');
    H.vy.inert = true;
    H.vy.hidden = false;
  }
  // Byggena går i tur och ordning: ett klick mitt i en förberedelse väntar på den, och ser sedan bara efter
  // vad som har ändrats (ljuset, pappren på pulten).
  function byggTur() {
    const p = (H.byggs || Promise.resolve()).then(() => bygg(), () => bygg());
    H.byggs = p;
    H.byggN = (H.byggN || 0) + 1;
    const klar = () => { H.byggN -= 1; };
    p.then(klar, klar);
    return p;
  }
  // När man pekar på handen eller kaffet, eller sätter fingret på dem: allt görs klart, så att klicket inte
  // behöver vänta. Blir det inget klick lämnas figuren tillbaka efter en stund (slappSen).
  // musen står still på honom (inom åtta bildpunkter i STANNAR ms): då är det nog han som ska fram
  const STANNAR = 120;
  function stannar(e) {
    if (H.stannar && Math.hypot(e.clientX - H.stannarX, e.clientY - H.stannarY) < 8) return;
    avbryt();
    H.stannarX = e.clientX;
    H.stannarY = e.clientY;
    H.stannar = setTimeout(() => {
      H.stannar = 0;
      if (ledigt()) forbered();
    }, STANNAR);
  }
  function avbryt() {
    clearTimeout(H.stannar);
    H.stannar = 0;
  }
  function forbered() {
    if (H.on || H.oppnar || H.svanger || H.byggN) return;
    // (redan framme: den får stå kvar en stund till)
    if (H.fig && !H.vy.hidden && H.figHog === hog()) { slappSen(); return; }
    clearTimeout(H.ner);
    parkera();
    const ledig = () => !H.on && !H.oppnar && !H.svanger;
    byggTur().then(() => { if (ledig()) slappSen(); }, () => { if (ledig()) H.vy.hidden = true; });
  }

  // Medan hans bild görs i ordning vrider sig kameran redan en aning åt hans håll: rummet glider en bit åt
  // höger och stannar mjukt, med väggen som skymtar till vänster, och panoreringen tar vid där det står
  // (lutat i panorera). Grafikprocessen flyttar bilden, så det går mjukt fast huvudtråden bygger figuren.
  function luta() {
    if (H.lut || calm()) return;
    const W = innerWidth;
    const a = PAN.LUT * W;
    const g = PAN.GLIPA * W;
    H.glipa.style.width = `${g.toFixed(1)}px`;
    const opt = { duration: PAN.LUT_TID, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)', fill: 'forwards' };
    H.lut = [
      H.front.animate([{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(${a.toFixed(1)}px, 0, 0)` }], opt),
      H.glipa.animate([{ transform: `translate3d(${(-g).toFixed(1)}px, 0, 0)` }, { transform: `translate3d(${(a - g).toFixed(1)}px, 0, 0)` }], opt),
    ];
  }
  // så långt har den hunnit (bildpunkter); animeringen släpps, och det som kommer sedan tar vid där
  function lutat() {
    if (!H.lut) return 0;
    const x = new DOMMatrix(getComputedStyle(H.front).transform).m41 || 0;
    for (const a of H.lut) a.cancel();
    H.lut = null;
    return x;
  }
  // det blev ingen sväng (hans bild gick inte att hämta, eller man hann backa): kameran går tillbaka
  function lutaAter() {
    const x = lutat();
    const stad = () => { if (!H.on && !H.oppnar && !H.svanger) H.rum.classList.remove('hasse-pan'); };
    if (!x) { stad(); return; }
    const g = PAN.GLIPA * innerWidth;
    const opt = { duration: 220, easing: 'ease-out' };
    const a = H.front.animate([{ transform: `translate3d(${x.toFixed(1)}px, 0, 0)` }, { transform: 'translate3d(0, 0, 0)' }], opt);
    H.glipa.animate([{ transform: `translate3d(${(x - g).toFixed(1)}px, 0, 0)` }, { transform: `translate3d(${(-g).toFixed(1)}px, 0, 0)` }], opt);
    a.finished.then(stad, stad);
  }

  // Panoreringen till honom (till = 1) eller tillbaka (0): rummet och hans bild bredvid varandra med en
  // glipa emellan, och allt glider åt höger (åt vänster tillbaka). Oskärpan följer farten. Färdiga
  // mellanbilder som grafikprocessen spelar upp själv.
  function panorera(till, sen) {
    const W = innerWidth;
    const L = W * (1 + PAN.GLIPA);
    const n = PAN.BILDER;
    // (till honom börjar den där kameran står, om den har hunnit vrida sig lite medan bilden gjordes i ordning)
    const x0 = till ? lutat() : 0;
    const q = (i) => { const p = glid(i / n); return till ? p : 1 - p; };
    const fart = (i) => Math.abs(q(Math.min(n, i + 1)) - q(Math.max(0, i - 1))) * (n / (Math.min(n, i + 1) - Math.max(0, i - 1)));
    const vmax = Math.max(...Array.from({ length: n + 1 }, (_, i) => fart(i)));
    const rum = [];
    const vy = [];
    const glipa = [];
    const sudd = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + q(i) * (L - x0);
      rum.push({ transform: `translate3d(${x.toFixed(1)}px, 0, 0)` });
      vy.push({ transform: `translate3d(${(x - L).toFixed(1)}px, 0, 0)` });
      glipa.push({ transform: `translate3d(${(x - L + W).toFixed(1)}px, 0, 0)` });
      sudd.push({ filter: `blur(${((PAN.OSKARPA * W * fart(i)) / vmax / PAN.K).toFixed(3)}px)` });
    }
    const opt = { duration: PAN.TID, easing: 'linear', fill: 'forwards' };
    Object.assign(H.pan.style, { transform: `scaleX(${PAN.K})` });
    Object.assign(H.panIn.style, { transform: `scaleX(${1 / PAN.K})` });
    const x = H.front.animate(rum, opt);
    H.glipa.style.width = `${(L - W).toFixed(1)}px`;
    const anim = [x, H.vy.animate(vy, opt), H.glipa.animate(glipa, opt), H.pan.animate(sudd, opt)];
    // (?rum-hasse-pan=0.5: står still där på vägen, för bilder)
    const frys = /[?&]rum-hasse-pan=([\d.]+)/.exec(location.search);
    if (frys) { for (const a of anim) { a.pause(); a.currentTime = PAN.TID * +frys[1]; } return; }
    let klar = false;
    const slut = () => {
      if (klar) return;
      klar = true;
      clearTimeout(H.sv);
      for (const el of [H.front, H.vy, H.glipa, H.pan]) for (const a of el.getAnimations()) a.cancel();
      H.pan.style.transform = H.panIn.style.transform = '';
      sen();
    };
    x.finished.then(slut, slut);
    H.sv = setTimeout(slut, PAN.TID + 400);
  }
  // Med minskad rörelse: en kort övertoning.
  function tona(till, sen) {
    // (hans bild står parkerad till vänster: den läggs över rummet i samma stund som toningen börjar)
    if (till) H.vy.classList.remove('parkerad');
    const a = H.vy.animate([{ opacity: 1 - till }, { opacity: till }], { duration: 260, easing: 'ease-out' });
    let klar = false;
    const slut = () => { if (!klar) { klar = true; clearTimeout(H.sv); a.cancel(); sen(); } };
    a.finished.then(slut, slut);
    H.sv = setTimeout(slut, 700);
  }

  async function oppna() {
    if (H.on || H.oppnar || H.svanger) return;
    H.oppnar = true;
    H.utSen = false;
    skrallfilen();
    if (window.RumBak) RumBak.fram('hasse', bak);
    vakna();
    clearTimeout(H.ner);
    // Är hans bild inte framme (ingen har pekat på handen, eller figuren har lämnats tillbaka) börjar kameran
    // vrida sig direkt, medan bilden görs i ordning utom synhåll (luta, parkera)
    const kall = !H.fig || H.vy.hidden || Boolean(H.byggN);
    const fritt = ledigt();
    parkera();
    H.rum.classList.add('hasse-pan');
    if (kall) luta();
    let gick = true;
    try {
      // (på en förbindelse som har fastnat väntar man inte för evigt)
      await Promise.race([byggTur(), new Promise((ok, nej) => setTimeout(nej, 8000))]);
    } catch (e) {
      gick = false;
    }
    // han gick inte att hämta, eller så hann man backa eller öppna något annat medan han hämtades: ingen sväng
    if (!gick || H.utSen || (fritt && !ledigt())) {
      H.oppnar = false;
      lutaAter();
      if (!gick) H.vy.hidden = true;
      if (window.RumBak) RumBak.bort('hasse');
      slappSen();
      return;
    }
    fraga();
    H.on = true;
    H.oppnar = false;
    H.T = 0;
    bronSnart(true);
    // (ibland läser han redan när man kommer, aldrig alltid: oftare när det har gått dåligt för honom, LAS_UPPTAGEN, än
    // av vana, LAS_VANA; har det gått dåligt och han inte läser tar han fram tidningen efter en stund, LAS_PAUS)
    if (Math.random() < (H.upptagen ? LAS_UPPTAGEN : LAS_VANA)) lasNu(!H.upptagen);
    else if (H.upptagen) H.lasT = performance.now() + LAS_PAUS[0] + Math.random() * (LAS_PAUS[1] - LAS_PAUS[0]);
    // rummet står still medan man tittar åt hans håll, och rätar upp sig efter musen på vägen
    if (window.Rum && Rum.vila) Rum.vila(true);
    for (const w of H.world) Object.assign(w.style, { transition: 'transform 0.2s ease-out, translate 0.2s ease-out, rotate 0.2s ease-out', translate: 'none', rotate: 'none', transform: 'translateZ(-330px) rotateX(0deg) rotateY(0deg) translateZ(330px)' });
    H.fig.rita(H.T, performance.now() / 1000);
    H.svanger = true;
    if (calm()) { tona(1, framme); return; }
    requestAnimationFrame(() => panorera(1, framme));
  }

  // Framme: han börjar röra sig, och rummet ritas inte. Det står kvar som det var, utan att något av det
  // släpps.
  function framme() {
    H.svanger = false;
    H.vy.classList.remove('parkerad');
    H.vy.inert = false;
    H.rum.classList.remove('hasse-pan');
    H.rum.classList.add('hasse-framme');
    H.last = null;
    H.t0 = performance.now();
    H.trum = H.t0 + 4000 + Math.random() * 5000;
    H.vanaT = H.t0 + VANA[0] * 0.4 + Math.random() * VANA[0] * 0.3;
    loop();
    if (H.utSen) stang();
    else if (/[?&]rum-lop\b/.test(location.search) && !H.lopVisad) {
      H.lopVisad = true;
      lopNara();
    }
  }
  // Bakåt (rum-bak.js): på väg dit vänder man när man är framme, annars går man tillbaka (nu: direkt).
  function bak(nu) {
    if (H.oppnar || H.svanger) H.utSen = true;
    else stang(nu);
  }

  function loop() {
    cancelAnimationFrame(H.raf);
    let last = 0;
    const tick = (ms) => {
      if (!H.on) return;
      // någon har lämnat rummet (bakåt i webbläsaren, en länk): direkt hem
      if (H.rum.hidden) {
        lopUt(true);
        bladetUt(true);
        H.on = false;
        bronBort();
        H.fraga = null;
        if (H.kupong) H.kupong.stang();
        hemma();
        return;
      }
      H.raf = requestAnimationFrame(tick);
      if (!H.fig) return;
      // det man har klickat på (sakerna), så snart han kan
      if (H.vill) villSteg(ms);
      // då och då gör han något litet medan han väntar på en: trummar med fingrarna, tittar bort, nickar
      // för sig själv, suckar (smatt)
      if (ms > H.trum) {
        H.trum = ms + SMATT[0] + Math.random() * (SMATT[1] - SMATT[0]);
        if (!calm() && !H.klipp && !H.ko.length && !H.fig.ror() && (!H.sagt || H.sagt.klar) && ['fraga', 'val', 'klar'].includes(H.fas)) smatt();
      }
      // och när det har gått dåligt för honom tar han fram tidningen igen efter en stund (upptagen)
      if (H.upptagen && ms > H.lasT && !H.klipp && !H.ko.length && !H.fig.ror() && (!H.sagt || H.sagt.klar) && ['fraga', 'val', 'klar'].includes(H.fas)) {
        H.lasT = ms + 1e9;
        gest(lasaNamn());
      }
      // och ibland njuter han av kaffet eller tar cigarren ur askkoppen, varannan gång
      if (ms > H.vanaT && !H.klipp && !H.ko.length && !H.fig.ror() && (!H.sagt || H.sagt.klar) && ['fraga', 'val', 'klar'].includes(H.fas)) {
        H.vanaT = ms + VANA[0] + Math.random() * (VANA[1] - VANA[0]);
        vana();
      }
      // cigarren slocknar om han låter den ligga
      slocknar(ms);
      // mitt i omgången: har ställningen ändrats sedan sist (stallningSteg)
      if (ms > (H.stallningT || 0)) {
        H.stallningT = ms + 5000;
        stallningSteg();
      }
      // (för bilder: ?rum-hasse-klipp=lasa3 spelar klippet om och om, och &rum-hasse-kt=4.2 står still 4,2 s in i det)
      if (H.prov !== undefined ? H.prov : (H.prov = provKlipp())) {
        const p = H.prov;
        if (!H.klipp || H.klipp.fran !== GEST[p.namn].fran) { H.klipp = { ...GEST[p.namn] }; H.T = H.klipp.fran; tidningKlar(); if (H.fig.blad) H.fig.blad(p.hg ? 'hg' : null); }
        if (p.t != null) H.T = H.klipp.fran + p.t;
        else if ((H.T += Math.min(0.1, (ms - (last || ms)) / 1000)) >= H.klipp.till) H.T = H.klipp.fran;
        last = ms;
        H.fig.rita(H.T, p.t != null ? p.t : ms / 1000, 0, 0, H.klipp);
        return;
      }
      const ror = H.klipp || H.ko.length || (H.sagt && !H.sagt.klar) || H.fig.ror();
      if (ms - last < takt(ror)) return;
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0;
      last = ms;
      figurSteg(dt);
      if (H.kupong) H.kupong.steg();
      pratSteg(ms);
      talSteg(ms);
      H.tal += (H.talMal - H.tal) * Math.min(1, dt * 12);
      // munnen följer talet
      H.mun += (H.tal - H.mun) * Math.min(1, dt * 30);
      H.fig.rita(H.T, ms / 1000, H.tal, H.mun, H.klipp);
      // (trafiken på bron i samma takt)
      if (H.bro && H.bro.aktiva.length) broRita(ms);
    };
    H.raf = requestAnimationFrame(tick);
  }

  async function stang(nu = false) {
    if (!H.on || H.svanger) return;
    if (window.RumBak) RumBak.bort('hasse');
    lopUt(true);
    bladetUt(true);
    H.on = false;
    bronBort();
    H.fraga = null;
    if (H.kupong) H.kupong.stang();
    cancelAnimationFrame(H.raf);
    H.klipp = null;
    H.ko.length = 0;
    H.vill = null;
    H.vy.classList.remove('rh-pa-sak');
    // Han sitter som han satt medan kameran vänder sig bort (nästa gång sitter han med armarna på disken:
    // oppna). Förut ritades han om i vilan i samma stund som kameran började röra sig, så att tidningen
    // eller koppen försvann ur handen i bilden innan.
    H.T = 0;
    H.svanger = true;
    H.rum.classList.remove('hasse-framme');
    H.rum.classList.add('hasse-pan');
    if (nu) { hemma(); return; }
    if (calm()) { tona(0, hemma); return; }
    requestAnimationFrame(() => panorera(0, hemma));
  }

  function hemma() {
    H.svanger = false;
    if (window.Rum && Rum.vila) Rum.vila(false);
    for (const w of H.world) w.style.transition = '';
    H.rum.classList.remove('hasse-pan', 'hasse-framme');
    // hans bild står kvar utom synhåll en stund (parkera), så att man kan vända sig tillbaka direkt
    parkera();
    slappSen();
  }
  // figuren lämnas tillbaka efter en stund och hans bild tas ur sidan, så att de inte tar minne i onödan
  function slappSen() {
    clearTimeout(H.ner);
    H.ner = setTimeout(() => {
      if (H.on || H.oppnar || H.svanger || H.byggN) return;
      if (H.fig) borta();
      H.vy.hidden = true;
    }, latt() ? 20000 : 90000);
  }

  // ---------- matchbladet ----------

  // Matchbladet i samtalet lägger fram samma blad som ett klick på lagen på kupongen i rummet
  // (RumMatchblad.fram i rum-matchblad.js): i kupongens mått, lika stort som kupongen i handen,
  // över baren som mörknar bakom. Det läggs bort med krysset i bandet, Esc eller ett klick utanför,
  // och man är kvar hos honom.
  function bladet(id) {
    if (H.blad) return;
    const c = window.Rum && Rum.bladet ? Rum.bladet() : null;
    let matcher = c ? c.matcher : [];
    if (!matcher.some((m) => String(m.id) === id)) {
      const m = typeof state !== 'undefined' && state.all ? state.all.matches.find((x) => String(x.id) === id) : null;
      matcher = m ? [m] : [];
    }
    if (!matcher.length) return;
    H.blad = RumMatchblad.fram({ inom: H.vy, matcher, id, kupong: c ? c.kupong : 'Kupong', tillbaka: 'Hasse', smal: () => Boolean(window.Rum && Rum.smal && Rum.smal()), calm,
      tips: window.Rum && Rum.bladTips ? Rum.bladTips() : null,
      nar: (mid) => {
        H.blad = null;
        const a = H.vy.querySelector(`.rh-samtal a.rh-vag[href="#match/${mid}"]`);
        if (a && H.on) a.focus({ preventScroll: true });
      } });
  }
  function bladetUt(nu = false) {
    if (H.blad) H.blad.ut(nu);
  }

  // ---------- samtalet ----------
  //
  // Man ber honom bara analysera en match på kupongen, men det är ett samtal: han
  // frågar, man väljer en match och han frågar tillbaka. Ber man om analysen står den
  // direkt, och han slår domen i pulten medan man läser. Sist
  // säger han vad han tycker om det du själv har på kupongen, och han minns vad du har
  // frågat om. Det han säger runt omkring står i rum-hasse-repliker.js.
  //
  // Allt är skrivet i förväg (scripts/analyser/skriv.mjs, data/analyser.json): artikeln,
  // tipset och hans röst (svara). Tecknen och resultatet har han
  // bestämt själv när han skrev (hasse.tecken, hasse.resultat); saknas hans röst står
  // analysen i skrift med tipsets tecken.
  const TECKEN = ['Etta', 'Kryss', 'Tvåa'];
  const KORT = ['1', 'X', '2'];
  function domen(signs) {
    const s = [...signs].sort();
    return s.length === 3 ? 'Helgardera.' : `${s.map((n, i) => (i ? TECKEN[n].toLowerCase() : TECKEN[n])).join(', ')}.`;
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const REP = () => window.HasseRepliker;
  const fyll = (t, o = {}) => t.replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? '' : o[k]));
  // Lottar utan att samma rad kommer två gånger innan alla har varit med, och inte heller två gånger i
  // rad när alla har varit med och det börjar om. Med duger: den första av de kvarvarande som duger, och
  // duger ingen av dem en annan ur listan som duger (annars den kortaste).
  const pasar = new WeakMap();
  const sist = new WeakMap();
  function lott(lista, duger) {
    let p = pasar.get(lista);
    if (!p || !p.length) {
      p = [...lista].sort(() => Math.random() - 0.5);
      if (p.length > 1 && p[p.length - 1] === sist.get(lista)) [p[0], p[p.length - 1]] = [p[p.length - 1], p[0]];
      pasar.set(lista, p);
    }
    let i = p.length - 1;
    if (duger) while (i >= 0 && !duger(p[i])) i--;
    if (duger && i < 0) return [...lista].sort(() => Math.random() - 0.5).find(duger) || lista.reduce((a, b) => (b.length < a.length ? b : a));
    const [x] = p.splice(i, 1);
    sist.set(lista, x);
    return x;
  }

  // Kupongens matcher, i kupongens ordning.
  function kupongen() {
    const p = window.Samtal && Samtal.pult ? Samtal.pult.state() : null;
    const r = p ? p.s : typeof TP !== 'undefined' ? TP.round : null;
    if (r && r.matcher && r.matcher.length) return r.matcher.map((x) => ({ id: String(x.id), namn: x.match, avspark: x.avspark }));
    const c = typeof currentCoupon === 'function' ? currentCoupon() : null;
    const alla = (typeof state !== 'undefined' && state.all && state.all.matches) || [];
    if (c) return c.matches.map((x) => { const m = alla.find((y) => String(y.id) === String(x.id)); return m ? { id: String(x.id), namn: `${m.home} – ${m.away}`, avspark: m.kickoff } : null; }).filter(Boolean);
    return [];
  }
  // Landskamperna (README, Landskamperna): matchen i matches.json när tävlingen är en landslagsturnering
  // (type intl i meta.json), annars null. Lagen heter som hos Svenska Spel.
  function landskamp(id) {
    const alla = (typeof state !== 'undefined' && state.all && state.all.matches) || [];
    const m = alla.find((y) => String(y.id) === String(id));
    if (!m) return null;
    const c = typeof state !== 'undefined' && state.comps ? state.comps.get(m.comp) : null;
    return (c ? c.type === 'intl' : ['unl', 'emk', 'vsk'].includes(m.comp)) ? m : null;
  }
  const GRANNAR = ['Norge', 'Danmark'];
  const spelar = (m, lag) => Boolean(m) && (lag.includes(m.home) || lag.includes(m.away));
  // Det han säger om landskamperna (land i rum-hasse-repliker.js): för en vald match (id) hans rader om den,
  // annars det han kan säga medan han väntar, med de vanliga raderna. Samma lista varje gång för samma
  // kupong, så att lott inte upprepar sig. → en lista, eller null när det inte är en landskamp.
  const landListor = new Map();
  function landRader(lista, id) {
    const l = REP().land;
    if (!l) return null;
    if (id != null) {
      const m = landskamp(id);
      return !m ? null : spelar(m, ['Sverige']) ? l.sverige : spelar(m, GRANNAR) ? l.granne : l.val;
    }
    const land = lista.map((x) => landskamp(x.id)).filter(Boolean);
    if (!land.length) return null;
    const sv = land.some((m) => spelar(m, ['Sverige']));
    const gr = land.some((m) => spelar(m, GRANNAR));
    const k = `${sv}${gr}`;
    if (!landListor.has(k)) landListor.set(k, [...REP().ledig, ...l.ledig, ...(sv ? l.ledigSverige : []), ...(gr ? l.ledigGranne : [])]);
    return landListor.get(k);
  }
  // Den färdiga analysen (analysOf i app.js), eller null.
  const analysen = (id) => (typeof analysOf === 'function' ? analysOf(id) : Promise.resolve(null)).catch(() => null);
  // Modellens prognos för matchen, samma fil som matchbladet läser (data/match/<id>.json), eller null.
  const prognoser = new Map();
  function prognosen(id) {
    if (!prognoser.has(id)) {
      const p = typeof getJSON === 'function' ? getJSON(`data/match/${encodeURIComponent(id)}.json`).then((d) => (d && d.prediction) || null) : Promise.resolve(null);
      prognoser.set(id, p.catch(() => { prognoser.delete(id); return null; }));
    }
    return prognoser.get(id);
  }
  // Hans tecken: de han valde när han skrev sin text, annars tipsets (äldre texter).
  const hans = (a) => a.hasse && a.hasse.stycken && Array.isArray(a.hasse.tecken) && a.hasse.tecken.length;
  const hansTecken = (a) => (hans(a) ? a.hasse.tecken : a.tip.signs);
  // Resultatet han säger: hans eget, annars (äldre texter, eller analysen i skrift) det
  // troligaste i modellens resultatmatris (0–4 mål per lag) bland utfallen han har ringat
  // in, så att det aldrig går emot tecknen. Hemma–borta, eller null.
  function resultatet(p, signs, a) {
    if (hans(a) && /^[0-4]–[0-4]$/.test(a.hasse.resultat || '')) return a.hasse.resultat;
    const g = p && p.scores && p.scores.grid;
    if (!Array.isArray(g)) return null;
    let bast = null;
    g.forEach((rad, h) => rad.forEach((q, b) => {
      const utfall = h > b ? 0 : h === b ? 1 : 2;
      if (signs.includes(utfall) && (!bast || q > bast.q)) bast = { h, b, q };
    }));
    return bast ? `${bast.h}–${bast.b}` : null;
  }

  // Det han minns: vilka matcher du har frågat om och vad han svarade (på enheten,
  // för den här kupongen). Bara tecken du själv har bett om står på raderna. Det han sa
  // sparas också (SAGT: styckena och när analysen skrevs), så att matchen står direkt nästa
  // gång, som han sa den, också när analysen har skrivits om sedan dess.
  const MINNE = 'profeterna.hasse.fragat';
  const SAGT = 'profeterna.hasse.sagt';
  const nyckel = (lista) => (lista.length ? `${lista[0].id}:${lista.length}` : '');
  // (sparar enheten inget minns han det bara nu)
  const bara = new Map();
  function las(namn, lista) {
    let j = null;
    try { j = JSON.parse(localStorage.getItem(namn)); } catch (e) { /* bara nu */ }
    j = j || bara.get(namn);
    return j && j.k === nyckel(lista) ? j.m || {} : {};
  }
  function skriv(namn, lista, m) {
    const j = { k: nyckel(lista), m };
    bara.set(namn, j);
    try { localStorage.setItem(namn, JSON.stringify(j)); } catch (e) { /* bara nu */ }
  }
  const minns = (lista) => las(MINNE, lista);
  function minnas(lista, id, signs, res, sagt) {
    const m = minns(lista);
    m[id] = [...signs].sort().map((n) => KORT[n]).join('') + (res ? ` ${res}` : '');
    skriv(MINNE, lista, m);
    const s = las(SAGT, lista);
    s[id] = sagt;
    skriv(SAGT, lista, s);
  }
  // När analysen (och hans text till den) skrevs.
  const skriven = (a) => (a.hasse && a.hasse.writtenAt) || a.writtenAt || '';
  // Replikerna som stycken, som de stod.
  const stycken = (lista) => lista.reduce((ut, r, i) => {
    if (i && r.ny === false) ut[ut.length - 1] += ` ${r.text}`;
    else ut.push(r.text);
    return ut;
  }, []);

  // Du, om kupongen vet vem du är: det vi kallas (Tippoang.kallas: efternamnet, Dogge för Johansson).
  function dittNamn() {
    const p = window.Samtal && Samtal.pult ? Samtal.pult.state() : null;
    const g = p && p.vem && p.s.gang && p.s.gang.find((x) => x.id === p.vem);
    return g && g.namn ? Tippoang.kallas(g) : '';
  }
  // Vad han kallar dig just nu: i nio fall av tio ett fel namn, ett nytt varje gång (lott: alla hans felnamn för
  // dig innan något kommer igen, och aldrig samma två gånger i rad). Tomas 2026-11-19: "Det känns som att Hasse
  // alltid kallar en samma smeknamn". Förut fastnade felet en omgång, och samma omgång gav Laitinen, Tegnér och
  // Mogge varje gång han sa något.
  const kalla = (namn) => {
    const fel = namn && Math.random() < 0.9 ? felLista(namn) : null;
    return fel ? bytSista(namn, lott(fel)) : namn;
  };
  // Ibland talar han till dig med namn när han säger hur det går (efter.namn och stallning.namn i
  // rum-hasse-repliker.js, Tomas 2026-11-16) och efter en analys (nastaNamn, 2026-11-17): med chansen chans, när
  // kupongen vet vem du är, och högst en gång på två minuter (också räknat från när han hälsade med namn), så att det
  // inte blir tjat. → raden med namnet, eller null (då tar man en vanlig rad)
  const TILLTAL_MS = 120000;
  // Hur ofta han hälsar med namn när kupongen vet vem du är (oppningNamn och tillbakaNamn i forstaRad).
  const HALSA_NAMN = 0.65;
  function tilltal(lista, chans) {
    if (!Array.isArray(lista) || !lista.length || Math.random() >= chans) return null;
    const nu = performance.now();
    if (H.tilltal && nu - H.tilltal < TILLTAL_MS) return null;
    const namn = dittNamn();
    if (!namn) return null;
    H.tilltal = nu;
    return fyll(lott(lista), { namn: kalla(namn) });
  }
  // Vem i gänget enheten står på, eller null.
  function duId() {
    const p = window.Samtal && Samtal.pult ? Samtal.pult.state() : null;
    return (p && p.vem) || null;
  }
  // Vad klockan säger när man kommer: 'bradskar' när det är mindre än 90 minuter till första avsparken,
  // 'natt' 00–05, 'morgon' 05–08, 'kvall' 22–24 (i Stockholm), annars null.
  function tidNu(lista) {
    const nu = Date.now();
    const forsta = Math.min(...lista.map((m) => Date.parse(m.avspark)));
    if (forsta > nu && forsta - nu < 90 * 60000) return 'bradskar';
    const h = Number(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', hourCycle: 'h23' }).format(nu));
    return h < 5 ? 'natt' : h < 8 ? 'morgon' : h >= 22 ? 'kvall' : null;
  }
  // När spelstoppet är: på lördag, i morgon, i dag. Tomt om det är passerat.
  function spelstopp(lista) {
    const nu = Date.now();
    const t = Math.min(...lista.map((m) => Date.parse(m.avspark)).filter((x) => x > nu));
    if (!Number.isFinite(t)) return '';
    const dag = (x) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', dateStyle: 'short' }).format(x);
    if (dag(t) === dag(nu)) return 'i dag';
    if (dag(t) === dag(nu + 86400000)) return 'i morgon';
    if (t - nu > 6 * 86400000) return '';
    return `på ${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', weekday: 'long' }).format(t)}`;
  }
  // Det han säger då och då medan han väntar på en (pratSteg): n rader ur listan, den första efter forst ms
  // och sedan en var 20:e sekund. De lottas när de sägs, så att han inte upprepar sig förrän alla har varit
  // med, också om man går och kommer tillbaka. Utan dag hoppar han över raderna med {dag}.
  // (en äldre rum-hasse-repliker.js i cachen kan sakna listan)
  function vantar(lista, n, forst, dag = '') {
    if (!lista || !lista.length) return null;
    const nasta = () => {
      let t = lott(lista);
      for (let i = lista.length; !dag && t.includes('{dag}') && i > 0; i--) t = lott(lista);
      return fyll(t, { dag });
    };
    return { rader: Array(n).fill(nasta), i: 0, nasta: performance.now() + forst, gang: 20000 };
  }

  // Rörelserna: klipp på tidslinjen (KLIPP i rum-hasse-3d.js, hit när figuren hämtas). fran: var det
  // börjar (måste vara där han står, utom fri), till: var det slutar, vila: där han står sedan, grupp:
  // domen, kaffet, cigarren eller småsakerna, och han lottar bland klippen i gruppen.
  const GEST = {};
  const GRUPP = {};
  const grupp = (g) => (GRUPP[g] = GRUPP[g] && GRUPP[g].length ? GRUPP[g] : Object.keys(GEST).filter((n) => GEST[n].grupp === g));
  const ettAv = (g, annars) => lott(grupp(g)) || annars;
  // Kaffet, cigarren eller tidningen, det han känner för: det som var längst sedan lockar mest (sedan han tog det
  // själv eller man klickade på det), så att det oftast blir omväxlande men inte varannan gång som ett urverk.
  // Tidningen lockar mindre (VANA_TIDNING), och inte alls när han redan läser för att det har gått dåligt (upptagen).
  // (Det han har tänkt på, vanaNasta, går före: den slocknade cigarren när han har sagt sitt.)
  function vana() {
    const nu = performance.now();
    let sak = H.vanaNasta;
    H.vanaNasta = null;
    if (!sak) {
      const sedan = (s) => nu - (H.senast[s] == null ? nu - 60000 : H.senast[s]);
      const k = sedan('kaffe') ** 1.5;
      const c = sedan('cigarr') ** 1.5;
      const t = H.upptagen || !H.m || !H.m.dagens ? 0 : VANA_TIDNING * sedan('tidning') ** 1.5;
      const r = Math.random() * (k + c + t);
      sak = r < k ? 'kaffe' : r < k + c ? 'cigarr' : 'tidning';
    }
    H.senast[sak] = nu;
    if (sak === 'tidning') {
      tidningKlar();
      gest(lott(VANA_LAS));
    } else gest(sak === 'kaffe' ? ettAv('kaffe', 'klunk') : cigarrGest());
  }

  // ---------- sakerna på disken ----------
  //
  // Kaffet, askkoppen med cigarren, tändsticksstället, tändaren och notan går att klicka på, och då gör han det:
  // dricker kaffet på ett av sina sätt, röker cigarren (har den slocknat tänder han den, med stickorna eller
  // tändaren om det var dem man klickade på), eller tittar på notan och skakar på huvudet. Han gör färdigt det
  // han håller på med först (det som går att skynda på går fortare, tidningen läggs ned vid nästa gräns), och
  // pratar han säger han det färdigt; blir det inte av inom VILL_TID ms glömmer han det. Det som redan är på
  // gång (han dricker redan) gör han inte en gång till. Annars tar han dem när han känner för det (vana).
  const VILL_TID = 25000;
  // Var sakerna står på disken (KOPP, ASK, STALL_P, TANDARE_P och NOTAN i rum-hasse-3d.js), som punkter i
  // figurens värld runt var och en; i bilden blir de ett hölje (holje). De minsta först, så att de vinner där
  // de ligger nära varandra, och notan sist, under koppen.
  function sakPunkter() {
    const m = H.m;
    if (!m || !m.KOPP || !m.ASK || !m.BORD) return [];
    const Y = m.BORD.Y;
    const ring = ([x, , z], r, y, n = 12) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y, z + r * Math.sin((i / n) * 2 * Math.PI)]);
    const ut = [];
    // stället med stickorna som sticker upp
    if (m.STALL_P) ut.push({ sak: 'stall', p: [...ring(m.STALL_P, 34, Y), ...ring(m.STALL_P, 34, Y + 130)] });
    // tändaren ligger från TANDARE_P och bakåt, vriden 0,75 från att peka mot en
    if (m.TANDARE_P) {
      const c = [m.TANDARE_P[0] - 0.68 * 44, Y, m.TANDARE_P[2] - 0.73 * 44];
      ut.push({ sak: 'tandare', p: [...ring(c, 58, Y), ...ring(c, 58, Y + 26)] });
    }
    // fatet, koppens kant och örat
    ut.push({ sak: 'kaffe', p: [...ring(m.KOPP, 120, Y), ...ring(m.KOPP, 64, Y + 126), [m.KOPP[0] + 92, Y + 74, m.KOPP[2]]] });
    // askkoppen och cigarren i den, som går ut ur urtaget mot hans mitt (ASKV i figuren)
    const cig = [m.ASK[0] + 0.97 * 200, Y, m.ASK[2] - 0.25 * 200];
    ut.push({ sak: 'cigarr', p: [...ring(m.ASK, 96, Y), ...ring(m.ASK, 96, Y + 36), ...ring(cig, 18, Y), ...ring(cig, 18, Y + 42)] });
    if (m.NOTAN) ut.push({ sak: 'notan', p: m.NOTAN.horn });
    return ut;
  }
  // det konvexa höljet kring punkterna i bilden
  function holje(p) {
    const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const kors = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const halva = (l) => {
      const h = [];
      for (const q of l) {
        while (h.length >= 2 && kors(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
        h.push(q);
      }
      h.pop();
      return h;
    };
    return [...halva(s), ...halva([...s].reverse())];
  }
  // inne i höljet, eller högst pad bildpunkter utanför
  function iHoljet(h, x, y, pad) {
    let inne = h.length > 2;
    let d = Infinity;
    for (let i = 0; i < h.length; i++) {
      const [ax, ay] = h[i];
      const [bx, by] = h[(i + 1) % h.length];
      const ex = bx - ax;
      const ey = by - ay;
      if (ex * (y - ay) - ey * (x - ax) < 0) inne = false;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(x - ax - t * ex, y - ay - t * ey));
    }
    return inne || d <= pad;
  }
  // saken under (x, y) i fönstret, eller null
  function sakVid(x, y, pad = 6) {
    if (!H.m || !H.v || !H.m.iBild) return null;
    if (!H.sakH || H.sakH.v !== H.v) H.sakH = { v: H.v, l: sakPunkter().map((s) => ({ sak: s.sak, h: holje(s.p.map((q) => H.m.iBild(H.v, ...q))) })) };
    const s = H.sakH.l.find((q) => iHoljet(q.h, x, y, pad));
    return s ? s.sak : null;
  }
  // det han gör med saken, och vad som räknas som samma sak (grupperna i KLIPP)
  const SAK_GRUPP = { kaffe: ['kaffe', 'lasa'], cigarr: ['cigarr', 'tanda'], stall: ['cigarr', 'tanda'], tandare: ['cigarr', 'tanda'] };
  const ELD = {};
  function sakKlipp(sak) {
    if (sak === 'kaffe') return ettAv('kaffe', 'klunk');
    if (sak === 'notan') return GEST.notan ? 'notan' : null;
    const c = cigarren();
    // den brinner: han röker den, vad man än pekade på
    if (c.tand) return ettAv('cigarr', 'cigarr');
    // slocknad: med det man pekade på (tändaren när stickorna är slut), eller som han brukar
    const sort = sak === 'tandare' || (sak === 'stall' && c.kvar <= 0) ? 'tandare' : sak === 'stall' ? 'sticka' : null;
    if (!sort) return cigarrGest();
    if (!ELD[sort] || !ELD[sort].length) ELD[sort] = grupp('tanda').filter((n) => GEST[n].tander === sort);
    return lott(ELD[sort]) || cigarrGest();
  }
  function gorRedan(sak) {
    const g = SAK_GRUPP[sak];
    return [H.klipp, ...H.ko].some((k) => k && (g ? g.includes(k.grupp) && (k.grupp !== 'lasa' || k.fran === (GEST.tomKopp || {}).fran) : GEST.notan && k.fran === GEST.notan.fran));
  }
  function vill(sak) {
    if (calm() || gorRedan(sak)) return;
    H.vill = { sak, till: performance.now() + VILL_TID };
    villSteg(performance.now());
  }
  // Så snart han kan: inte mitt i det han säger, med kupongen i handen eller medan han skriver på den, och
  // inte medan matchbladet ligger framme eller fingrarna trummar. Det som väntar på sin tur går först.
  function villSteg(ms) {
    const w = H.vill;
    if (!w || !H.fig) return;
    if (ms > w.till) { H.vill = null; return; }
    const k = H.kupong;
    if ((H.sagt && !H.sagt.klar) || H.blad || H.ko.length || H.fig.ror() || (k && (k.skriver || ['hand', 'fram', 'ut'].includes(k.fas)))) return;
    H.vill = null;
    if (gorRedan(w.sak)) return;
    const namn = sakKlipp(w.sak);
    if (!namn || !GEST[namn]) return;
    // tillbaka till vilan först, om han står kvar där han pratade
    if (GEST.hem && Math.abs((H.klipp ? H.klipp.vila : H.T) - GEST.hem.vila) > 0.01) spela('hem');
    spela(namn);
    if (w.sak !== 'notan') H.senast[w.sak === 'kaffe' ? 'kaffe' : 'cigarr'] = ms;
    // och sedan dröjer det en stund innan han tar något av sig själv
    H.vanaT = Math.max(H.vanaT, ms + VANA[0] * 0.6);
  }
  // Cigarren (H.cig): tänd eller slocknad i askkoppen, när han rökte den sist (rokT, ms) och hur länge den
  // brinner av sig själv sedan (liv, ms), och tändstickorna kvar i stället och de brända i askkoppen
  // (rum-hasse-eld.js). Låter han den ligga slocknar den (CIG_LIV), och nästa gång han tar den tänder han den
  // (gruppen tanda i rum-hasse-3d.js, med stickorna eller tändaren) i stället för att röka; den slocknade drar
  // han bara på när den verkligen har slocknat (slocknad, när han verkar upptagen). När man kommer har den
  // ibland slocknat (CIG_SLOCKNAD); med minskad rörelse brinner den. Stället fylls på när man inte tittar.
  const CIG_LIV = [150000, 280000];
  const CIG_SLOCKNAD = 0.45;
  const CIG_ANTAL = 9;
  const cigLiv = () => CIG_LIV[0] + Math.random() * (CIG_LIV[1] - CIG_LIV[0]);
  function cigarren() {
    if (!H.cig) {
      const tand = calm() || Math.random() >= CIG_SLOCKNAD;
      H.cig = { tand, rokT: performance.now() - (tand ? Math.random() * CIG_LIV[0] * 0.6 : 0), liv: cigLiv(), kvar: CIG_ANTAL - Math.floor(Math.random() * 3), branda: Math.floor(Math.random() * 3) };
    }
    return H.cig;
  }
  // till figuren: som den är, direkt (när han har hämtats, och när man kommer tillbaka)
  function cigarrIgen() {
    const c = cigarren();
    if (c.tand && !calm() && performance.now() - c.rokT > c.liv) c.tand = false;
    if (c.kvar < 3 && !H.on) c.kvar = CIG_ANTAL;
    if (H.fig && H.fig.cigarr) H.fig.cigarr({ tand: c.tand, direkt: true, kvar: c.kvar, branda: c.branda });
  }
  // den slocknar sakta medan man tittar (glöden och röken tonar ut)
  function slocknar(ms) {
    const c = cigarren();
    if (!c.tand || calm() || H.klipp || ms - c.rokT < c.liv) return;
    c.tand = false;
    if (H.fig && H.fig.cigarr) H.fig.cigarr({ tand: false });
  }
  // efter ett cigarrklipp: han har rökt, och har han tänt den brinner den (en sticka till i askkoppen)
  function rokt(k) {
    const c = cigarren();
    c.rokT = performance.now();
    c.liv = cigLiv();
    if (!k.tander) return;
    c.tand = true;
    if (k.tander === 'sticka') {
      c.kvar = Math.max(0, c.kvar - 1);
      c.branda = Math.min(4, c.branda + 1);
    }
    cigarrIgen();
  }
  // röker den, eller tänder den om den har slocknat: med tändaren när stickorna är slut
  function cigarrGest() {
    const c = cigarren();
    if (c.tand) return ettAv('cigarr', 'cigarr');
    const alla = grupp('tanda');
    if (!alla.length) return 'cigarr';
    for (let i = 0; i < alla.length; i++) {
      const namn = ettAv('tanda');
      if (c.kvar > 0 || GEST[namn].tander !== 'sticka') return namn;
    }
    return alla.find((n) => GEST[n].tander !== 'sticka') || alla[0];
  }
  // Det han gör när han verkar upptagen (gruppen lasa), men han drar inte på cigarren som om den har slocknat
  // när den brinner (slocknad); när man just kommer (forst) kan den ha slocknat.
  function lasaNamn(forst = false) {
    const c = cigarren();
    let namn = ettAv('lasa', 'lasa');
    if (namn !== 'slocknad' || !c.tand) return namn;
    if (forst && !calm()) {
      c.tand = false;
      cigarrIgen();
      return namn;
    }
    namn = ettAv('lasa', 'lasa');
    return namn === 'slocknad' ? 'lasa' : namn;
  }
  // Medan han väntar på en tar han kaffet och cigarren varannan gång då och då (minst och längst i ms
  // mellan gångerna). Ska något spelas medan han håller cigarren (skynda) lägger han tillbaka den fortare.
  const VANA = [45000, 80000];
  // Och emellanåt gör han något litet (minst och längst i ms mellan gångerna): fingrarna trummar (på ett
  // av sätten, oftast med höger hand), eller ett av klippen i gruppen smatt (han tittar bort, nickar för
  // sig själv, suckar, sträcker på nacken …), lottade. Fingrarna kommer dubbelt så ofta som ett klipp.
  const SMATT = [5000, 11000];
  const TRUMSATT = ['varv', 'varv', 'fort', 'lugnt', 'peka'];
  const SMATT_L = [];
  // Din kupong: när den ligger framför honom spanar han på den ibland (gruppen spana, med en lottad min),
  // och när han har sagt vad han tycker om den tittar han på den med en min som passar (H.spana,
  // omKupongen). Utan en kupong att titta på, eller ord om den, tittar han inte ned på en.
  const SPANA_OFTA = 0.4;
  function spana() {
    const k = H.kupong;
    // (bara från vilan: minen väntar om han står kvar där han pratade)
    if (!k || k.skriver || k.fas === 'hand' || k.fas === 'fram' || k.fas === 'ut' || Math.abs(H.T) > 0.01) return false;
    let namn = H.spana;
    if (namn) H.spana = null;
    else if (k.fas === 'disk' && Math.random() < SPANA_OFTA) namn = ettAv('spana');
    if (namn) gest(namn);
    return Boolean(namn);
  }
  function smatt() {
    if (spana()) return;
    // när radion spelar musik trummar han med fingrarna eller nickar med oftare
    const r = radioNu();
    if (r && r.musik && Math.random() < 0.6) {
      if (Math.random() < 0.7) H.fig.trumma(Math.random() < 0.5 ? 'varv' : 'lugnt', 'B');
      else gest('nicka');
      return;
    }
    if (!SMATT_L.length) SMATT_L.push('trumma', 'trumma', ...grupp('smatt'));
    const namn = lott(SMATT_L);
    if (namn === 'trumma') H.fig.trumma(TRUMSATT[Math.floor(Math.random() * TRUMSATT.length)], 'B');
    else gest(namn);
  }
  // Måste spelas: väntar på sin tur. vid: [T, gör] när tidslinjen når T.
  function spela(namn, o = {}) {
    if (calm()) {
      if (o.vid) o.vid[1]();
      if (o.sen) o.sen();
      return;
    }
    H.ko.push({ ...GEST[namn], ...o });
  }
  // Under tiden han pratar: bara om han står still där gesten börjar.
  function gest(namn) {
    const k = GEST[namn];
    if (!k || calm() || H.klipp || H.ko.length) return;
    if (!k.fri && Math.abs(H.T - k.fran) > 0.01 && Math.abs(H.T - k.vila) > 0.01) return;
    H.ko.push({ ...k });
  }
  // Varje gång ett klipp spelas går det lite olika fort (fart), och i småsakerna går huvudet och kroppen lite
  // olika långt (styrka, rita i rum-hasse-3d.js): förut var varje gång exakt likadan som förra. Inte domen och
  // det han gör vid ett bestämt ord (de följer orden), tidningen eller kupongen.
  const FART = new Set(['kaffe', 'cigarr', 'smatt', 'spana', 'tal', 'tanda']);
  const STYRKA = new Set(['smatt', 'spana']);
  function figurSteg(dt) {
    if (!H.klipp) {
      if (!H.ko.length) return;
      H.klipp = H.ko.shift();
      H.T = H.klipp.fran;
      H.klipp.fart = FART.has(H.klipp.grupp) ? 0.9 + 0.22 * Math.random() : 1;
      H.klipp.styrka = STYRKA.has(H.klipp.grupp) ? 0.85 + 0.27 * Math.random() : 1;
      valjTidning(H.klipp);
      if (H.klipp.forst) H.klipp.forst();
    }
    const k = H.klipp;
    const T0 = H.T;
    // (det som ska undan går 2,5 gånger så fort när något annat väntar, och småsakerna också när han
    // börjar prata)
    // (och inför att han skriver på din kupong, och när han suddar ut det han skrev)
    const fort = (k.skynda && (H.ko.length || ((k.grupp === 'smatt' || k.grupp === 'spana') && H.sagt && !H.sagt.klar))) || (H.ko.length && H.ko[0].brad) || k.bort;
    H.T = Math.min(k.till, H.T + dt * (fort ? 2.5 : 1) * (k.fart || 1));
    // Tidningen: väntar något annat lägger han ned den vid nästa gräns mellan bitarna (slag), där han läser
    // som vanligt, och hoppar direkt till ned (lasa i rum-hasse-3d.js).
    if (k.slag && H.ko.length && !k.nerNu) {
      const a = T0 - k.fran;
      const b = H.T - k.fran;
      const g = k.slag.find((s) => s > a && s <= b);
      if (g != null) H.T = k.fran + k.ner + (b - g);
      if (g != null || b >= k.ner) k.nerNu = true;
    }
    // slagen i disken och koppen på fatet: bilden rycker till, och det hörs
    for (const e of H.fig.handelser(T0, H.T)) hands(e);
    if (k.vid && H.T >= k.vid[0]) {
      const f = k.vid[1];
      k.vid = null;
      f();
    }
    if (H.T >= k.till) {
      H.T = k.vila;
      H.klipp = null;
      if (k.grupp === 'cigarr' || k.tander) rokt(k);
      if (k.grupp === 'lasa') H.lasT = performance.now() + LAS_PAUS[0] + Math.random() * (LAS_PAUS[1] - LAS_PAUS[0]);
      if (k.sen) k.sen();
    }
  }

  // ---------- ljudet ----------
  //
  // Han pratar inte högt (rösten är borttagen, Tomas 2026-11-17): det han säger står i skriftens takt.
  // Knappen för ljudet i foten är borttagen (Tomas 2026-11-19), så ljudet är av.
  const V = { ctx: null, av: true };

  // Ljud får bara börja efter ett klick eller en tangent: då väcks det.
  function vakna() {
    if (V.av) return;
    try {
      if (!V.ctx) V.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (V.ctx.state === 'suspended') Promise.resolve(V.ctx.resume()).catch(() => {});
      ljudet();
    } catch (e) {
      V.ctx = null;
    }
  }


  // Det som händer på disken (handelser i rum-hasse-3d.js): vid varje slag rycker hela bilden till, också
  // rummet i hörnet, mer ju hårdare han slår, och när ljudet är på hörs handen i disken och koppen som
  // klirrar på fatet (rum-hasse-ljud.js, hämtas när ljudet slås på).
  const ljudet = () => (V.fx = V.fx || import('./rum-hasse-ljud.js').catch(() => { V.fx = null; return null; }));
  function hands(e) {
    if (calm()) return;
    if (e.typ === 'dunk') {
      const v = H.sving;
      v.style.setProperty('--slag', `${(9 * Math.min(1.5, e.styrka)).toFixed(1)}px`);
      v.classList.remove('rh-slag');
      void v.offsetWidth;
      v.classList.add('rh-slag');
      if (H.slaget) H.slaget();
    }
    if (V.av || !V.ctx || V.ctx.state !== 'running') return;
    ljudet().then((m) => { if (m && !V.av && V.ctx) m.spela(V.ctx, e); });
  }

  // ---------- replikerna ----------
  //
  // repliker(lista, { i, sen, direkt }): han säger en replik i taget, ord för ord
  // med munnen i takt, och väntar lite innan nästa. Platsen är reserverad från
  // början, så inget flyttar sig. Ett klick (eller mellanslag) visar hela repliken,
  // nästa klick går vidare, och hoppa tar resten på en gång.
  //   lista: [{ text, gest?: namn i GEST, vid?(i): när repliken börjar,
  //             ny?: false = samma stycke som förra, skrift?: visas utan att sägas }]
  //   i: rutan (.rh-text om inget annat sägs), sen: när allt är sagt,
  //   direkt: allt på en gång, rad: repliken står direkt i rutan, utan stycke.
  const ORD_MS = 44;
  const ordTid = (w) => ORD_MS * (w.length + 1) + (/[,:;]$/.test(w) ? 170 : 0);
  function repliker(lista, { i: ruta = $('.rh-text'), sen = null, direkt = calm(), rad: somRad = false } = {}) {
    const x = { lista, ruta, sen, somRad, i: -1, ord: [], n: 0, tid: 0, klar: false, tyst: true, p: null, el: null };
    H.sagt = x;
    if (direkt) hoppa();
    return x;
  }
  function ordI(el, text) {
    return text.split(/\s+/).filter(Boolean).map((w, i) => {
      if (i) el.append(' ');
      const o = document.createElement('span');
      o.className = 'rh-o';
      o.textContent = w;
      el.append(o);
      return o;
    });
  }
  function pausEfter(x) {
    const r = x.lista[x.i];
    const n = x.lista[x.i + 1];
    if (!n) return 250;
    if (r.paus) return r.paus;
    if (n.ny !== false) return 850;
    // en paus innan poängen
    return n.text.length < 30 || /…$/.test(r.text) ? 800 : 400;
  }
  function nastaReplik(x, ms, tyst = false) {
    if (x.el) x.el.classList.remove('nu');
    x.i++;
    if (x.i >= x.lista.length) {
      x.klar = true;
      H.talMal = 0;
      x.ruta.classList.add('rh-klar');
      if (x.sen) x.sen();
      return;
    }
    const r = x.lista[x.i];
    const nere = x.ruta.scrollHeight - x.ruta.scrollTop - x.ruta.clientHeight < 40;
    if (x.somRad) x.ruta.textContent = '';
    else if (r.ny !== false || !x.p) {
      x.p = document.createElement('p');
      x.ruta.append(x.p);
    } else x.p.append(' ');
    const el = document.createElement('span');
    el.className = 'rh-rep nu';
    (x.somRad ? x.ruta : x.p).append(el);
    x.el = el;
    x.ord = ordI(el, r.text);
    x.n = 0;
    x.tyst = false;
    x.tid = ms;
    // följer med om man inte själv har rullat tillbaka
    if (nere && !r.skrift) x.ruta.scrollTop = x.ruta.scrollHeight;
    if (r.vid) r.vid(x.i);
    if (r.skrift) {
      x.ord.forEach((o) => o.classList.add('s'));
      x.n = x.ord.length;
      x.tyst = true;
    } else if (!tyst && r.gest) gest(r.gest);
  }
  function talSteg(ms) {
    const x = H.sagt;
    if (!x || x.klar) return;
    if (ms < x.tid) return;
    if (x.n < x.ord.length) {
      const o = x.ord[x.n++];
      o.classList.add('s');
      H.talMal = 1;
      x.tid = ms + ordTid(o.textContent);
      return;
    }
    if (!x.tyst && x.i >= 0) {
      x.tyst = true;
      H.talMal = 0;
      x.tid = ms + pausEfter(x);
      return;
    }
    nastaReplik(x, ms);
  }
  function framat() {
    if (H.raknar) { H.raknar(); return; }
    const x = H.sagt;
    if (!x || x.klar) return;
    vakna();
    const nu = performance.now();
    if (x.n < x.ord.length) {
      while (x.n < x.ord.length) x.ord[x.n++].classList.add('s');
      H.talMal = 0;
      x.tyst = true;
      // tid att läsa det man hoppade fram till
      x.tid = nu + Math.max(pausEfter(x), x.el.textContent.length * 22);
      return;
    }
    nastaReplik(x, nu);
  }
  function hoppa() {
    const x = H.sagt;
    if (!x) return;
    const nu = performance.now();
    while (!x.klar) {
      while (x.n < x.ord.length) x.ord[x.n++].classList.add('s');
      x.tyst = true;
      nastaReplik(x, nu, true);
    }
    H.talMal = 0;
  }
  // En rad överst: det han frågar eller säger mellan analyserna.
  const rad = (text, sen) => repliker([{ text }], { i: $('.rh-sagt'), sen, rad: true, direkt: calm() });
  // Rader som kommer med jämna mellanrum medan han väntar på en.
  // En rad kan vara en funktion, som tar fram texten när den sägs: en text, eller { lista, gest } med flera
  // repliker efter varandra och en gest efteråt (ställningen nedan), eller null om det inte finns något att
  // säga just då. Ett mål medan man sitter där (H.malKo) går före, så snart han har sagt klart.
  function pratSteg(ms) {
    if (H.klipp || H.ko.length || (H.sagt && !H.sagt.klar)) return;
    const v = H.prat;
    if (H.malKo && H.malKo.length) {
      sagRader(H.malKo.shift());
      if (v) v.nasta = Math.max(v.nasta, ms + v.gang);
      return;
    }
    if (!v || ms < v.nasta) return;
    if (v.i >= v.rader.length) {
      // (mitt i omgången fortsätter han, glesare, så länge någon av hans matcher pågår: igen i lagetNu)
      const mer = v.igen && v.igen();
      if (!mer) { H.prat = null; return; }
      Object.assign(v, mer, { i: 0 });
    }
    // (går radion i rummet säger han något om den, en gång per station, i stället för nästa rad)
    const radio = omRadion();
    if (radio) {
      sagRader(radio);
      v.nasta = ms + v.gang;
      return;
    }
    const r = v.rader[v.i++];
    const x = typeof r === 'function' ? r() : r;
    if (x) sagRader(x);
    v.nasta = ms + (x ? v.gang : 500);
  }
  // Radion på fönsterbänken (rum-radio.js) hörs också här. Står den på en station säger han något om den
  // (radio i rum-hasse-repliker.js) och nickar med, och mellan stationerna något om bruset; en gång per
  // station så länge sidan är öppen. → { lista, gest } eller null
  function radioNu() {
    const R = window.RumRadio;
    const l = R && R.lage ? R.lage() : null;
    if (!l || l.band === 'av') return null;
    if (!l.kanal) return { id: 'brus', musik: false };
    const k = (R.KANALER || []).find((x) => x.id === l.kanal);
    return l.hors && k ? { id: k.id, musik: Boolean(k.musik) } : null;
  }
  function omRadion() {
    const r = radioNu();
    const rader = r && REP().radio && REP().radio[r.id];
    if (!rader || !rader.length) return null;
    H.radioSagt = H.radioSagt || new Set();
    if (H.radioSagt.has(r.id)) return null;
    H.radioSagt.add(r.id);
    return { lista: [{ text: lott(rader) }], gest: r.musik ? 'nicka' : 'brynet' };
  }
  function sagRader(x) {
    if (typeof x === 'string') { rad(x); return; }
    repliker(x.lista, { i: $('.rh-sagt'), rad: true, direkt: calm(), sen: x.gest ? () => gest(x.gest) : null });
  }

  // ---------- en match i taget ----------

  // En text i meningar: inte vid "J. Smith", "t.ex." eller 2,56.
  // (rum-hasse-meningar.js)
  const meningar = (t) => window.HasseMeningar(t);
  // Styckena som repliker, med en gest där det passar: alltid vid de bestämda
  // orden (fingret och armarna, något i disken eller en annan gest), annars då och då vid en
  // lång mening. Bielsa får honom att slå ut med armarna. I disken är det en av de korta, bestämda
  // gesterna (gruppen bestamt i KLIPP: handflatan med höger eller vänster hand, knogarna, handkanten
  // eller pekfingret), lottade så att det inte blir samma varje gång.
  const BIELSA = /rotasiones|intensid|verticalid|transisiones|presj[oó]n|ombre libre/i;
  const BESTAMT = /nej nej nej|glöm det|äsch|aldrig|varningens finger|solklart|självklart|så är det|köper jag|skriv upp|punkt slut/i;
  const FINGRET = /nej nej nej|varningens finger/i;
  // Gesterna medan han pratar (gruppen tal i KLIPP) lottas, utom att vissa ord ibland har sin egen:
  // han räknar till två, lägger handen på bröstet när han själv tycker något och lugnar med händerna.
  const ORDGEST = [
    [/\btvå\b|\bdels\b|för det andra/i, 'tva'],
    [/\b(tror|säger|vet|köper|lovar) jag\b|\bjag (tror|säger|vet|lovar)\b/i, 'brost'],
    [/\blugn|organis|kontroll|ordning/i, 'lugnt'],
  ];
  function talGest(text) {
    const o = ORDGEST.find(([re]) => re.test(text));
    return o && GEST[o[1]] && Math.random() < 0.6 ? o[1] : ettAv('tal', 'armar');
  }
  function somRepliker(stycken) {
    const ut = [];
    stycken.forEach((st) => meningar(st).forEach((text, i) => ut.push({ text, ny: i === 0 })));
    return medGester(ut);
  }
  function medGester(ut) {
    let sedan = 1;
    ut.forEach((r) => {
      sedan++;
      if (BIELSA.test(r.text)) { r.gest = 'slag'; sedan = 0; } else if (sedan >= 2 && BESTAMT.test(r.text)) { r.gest = FINGRET.test(r.text) ? 'armar' : Math.random() < 0.55 ? ettAv('bestamt', 'dunka') : talGest(r.text); sedan = 0; } else if (sedan >= 3 && r.text.length > 50) { r.gest = talGest(r.text); sedan = 0; }
    });
    return ut;
  }

  // Vad han säger om det du har på kupongen. null om du inte har någon att tala om.
  // (tecknen i ord står i rum-hasse-repliker.js)
  const iOrd = (t) => (t.length === 3 ? 'helgardering' : t.map((c) => REP().tecken[c].du).join(' och '));
  function omKupongen(m, signs) {
    const p = window.Samtal && Samtal.pult ? Samtal.pult.state() : null;
    if (!p || !p.s) return null;
    const k = REP().kupong;
    // (med det han har ändrat i din inlämnade och inte lämnat in än)
    const du = K().din(m.id).split('');
    const han = signs.map((n) => KORT[n]);
    if (!du.length) return null;
    const bada = du.filter((c) => han.includes(c));
    const sort = (a) => [...a].sort((x, y) => KORT.indexOf(x) - KORT.indexOf(y));
    const o = { du: iOrd(sort(du)) };
    // (och efter orden tittar han på den med en min som passar: spana)
    if (!bada.length) { H.spana = 'spanaBlund'; return fyll(lott(k.skilda), o); }
    if (bada.length === du.length && bada.length === han.length) { H.spana = 'spanaNojd'; return lott(k.samma); }
    if (bada.length === du.length) { H.spana = 'spanaBryn'; return fyll(lott(k.farre), o); }
    H.spana = 'spanaSkaka';
    if (bada.length === han.length) return fyll(lott(k.fler), o);
    // två tecken var och ett gemensamt: "Ettan kan du behålla"
    return fyll(lott(k.korsar), { ...o, Bada: REP().tecken[bada[0]].bestamd.replace(/^./, (c) => c.toUpperCase()) });
  }

  // Han frågar. Första gången eller när man kommer igen; annars nästa match.
  function fraga() {
    const s = $('.rh-samtal');
    const forst = !H.on;
    if (forst) {
      H.klipp = null;
      H.ko = [];
      H.spana = null;
      H.tal = 0;
      H.talMal = 0;
      H.mun = 0;
      H.T = 0;
      // (domarna du hörde förra gången står inte kvar i listan)
      H.nyss = null;
    }
    H.fraga = {};
    H.fas = 'fraga';
    H.prat = null;
    H.upptagen = false;
    // efter omgången dömer han gänget (domarna nedan)
    if (gangLista(summan())) return;
    const lista = kupongen();
    const fragat = minns(lista);
    const nu = Date.now();
    const igang = lista.some((m) => Date.parse(m.avspark) <= nu);
    const borjat = lista.length && !lista.some((m) => Date.parse(m.avspark) > nu);
    s.innerHTML = '<h2 class="rh-sagt"></h2><div class="rh-lista"></div>';
    const forsta = listan(lista, fragat);
    // Mitt i omgången, när det finns en ställning att tala om, säger han hur det står (stallningen nedan) i
    // stället för att be en välja match. Spelstoppet har då varit: Stryktipset stänger vid första avsparken.
    const iSpel = igang && !borjat && pagarNagot(lista);
    const forstaText = iSpel ? null : forstaRad(lista, fragat, forst);
    if (forstaText) rad(forstaText);
    const dag = igang ? '' : spelstopp(lista);
    // (med landskamper på kupongen säger han ibland något om dem)
    const ledigt = () => (lista.length && forsta ? vantar(landRader(lista) || REP().ledig, 8, 14000, dag) : null);
    H.prat = iSpel ? null : ledigt();
    // När omgången har börjat står alla hans tips på raderna (hansRader), och när alla matcher har börjat
    // säger han hur det gick. Öppnar man honom medan rummet laddas kan matcherna och säsongen komma
    // efter samtalet: då ritas listan om, och han säger det först då.
    const vem = H.fraga;
    H.listan = null;
    const vanta = datan(igang);
    const fram = (tips) => {
      if (H.fraga !== vem || H.fas !== 'fraga') return;
      const l = $('.rh-lista');
      const topp = l.scrollTop;
      listan(lista, fragat, tips);
      l.scrollTop = topp;
      // (ställningen följs medan han sitter där: stallningSteg)
      if (igang) {
        H.listan = { vem, lista, fragat, tips, borjat };
        stallningSteg();
      }
      // (efter omgången säger han inget om hur det gick för honom: då dömer han gänget)
      if (borjat && !summan()) efterat(lista, tips);
      else if (iSpel && !lagetNu(lista, tips)) {
        rad(forstaRad(lista, fragat, forst));
        H.prat = ledigt();
      }
    };
    // (raden till skrällarna finns efter första avsparken bara när han har pekat ut några)
    if (igang) Promise.resolve(vanta).then(() => Promise.all([hansRader(lista, fragat), skrallarna(lista)])).then(([tips]) => fram(tips));
    else if (vanta) vanta.then(() => fram(fragat));
    klick();
  }
  // Det som hämtas medan rummet laddas: matcherna (Facit) och, när det behövs, säsongen (hans kupong).
  // → Promise tills det är framme, eller null om det redan är det.
  function datan(sasong) {
    const v = [];
    if (typeof state !== 'undefined' && !state.all && !state.matchesForsokt && typeof whenMatches === 'function') v.push(whenMatches());
    if (sasong && typeof TP !== 'undefined' && !TP.season && typeof tpLoadSeason === 'function') v.push(tpLoadSeason());
    return v.length ? Promise.all(v) : null;
  }
  // Raderna när omgången har börjat. Före första avspark syns bara det du själv har frågat om, men sedan
  // är tipsen ingen hemlighet (också var och ens egna har stängt): alla matcher står ifyllda, också de som
  // inte har startat än, som 18:30-matchen. Tecknen är hans kupong i tävlingen om han spelar den, annars
  // det han säger i sin text. Resultatet är hans eget, och har han inget (eller inget som stämmer med
  // tecknen) det troligaste i modellen. → Promise med {matchens id: "X2 0–2"}, som minnet (fragat).
  async function hansRader(lista, fragat) {
    const kupong = hansKupong(lista);
    const ut = { ...fragat };
    await Promise.all(lista.map(async (m) => {
      const a = await analysen(m.id);
      const egna = a && (hans(a) || a.tip) ? [...hansTecken(a)].sort().map((n) => KORT[n]).join('') : '';
      const tecken = kupong[m.id] || egna;
      if (!tecken) return;
      const signs = KORT.map((k, n) => (tecken.includes(k) ? n : -1)).filter((n) => n >= 0);
      const sagt = a ? resultatet(null, signs, a) : null;
      const [h, b] = String(sagt).split('–').map(Number);
      const res = sagt && signs.includes(h > b ? 0 : h === b ? 1 : 2) ? sagt : resultatet(await prognosen(m.id), signs, {});
      ut[m.id] = tecken + (res ? ` ${res}` : '');
    }));
    return ut;
  }
  // Raderna och spalthuvudet. tips: det som står på raderna (hansRader), annars det du har frågat om.
  // → nästa match du inte har frågat om.
  function listan(lista, fragat, tips = fragat) {
    const s = $('.rh-samtal');
    const l = s.querySelector('.rh-lista');
    const nu = Date.now();
    // (hur matchen slutade, eller ställningen i en match som pågår)
    const facit = new Map(lista.map((m) => [m.id, slutade(m, nu) || star(m, nu)]));
    const kol = s.querySelector('.rh-kol');
    if (kol) kol.remove();
    l.insertAdjacentHTML('beforebegin', spalter(lista, tips, facit));
    l.textContent = '';
    let forsta = null;
    const vag = skrallraden(lista);
    if (vag) l.append(vag);
    lista.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      const f = facit.get(m.id);
      b.innerHTML = raden(m, tips[m.id], f);
      b.disabled = Date.parse(m.avspark) <= nu;
      // (en match som har börjat går inte att fråga om, men hans tips ska gå att läsa)
      b.classList.toggle('spelad', Boolean(f) || b.disabled);
      b.dataset.id = m.id;
      // har du redan fått svaret står det direkt, och han erbjuder sig att titta igen
      b.addEventListener('click', (e) => {
        H.listaTopp = l.scrollTop;
        if (fragat[m.id]) tidigare(m, lista, e);
        else valj(m, lista, e);
      });
      l.append(b);
      if (!forsta && !b.disabled && !fragat[m.id]) forsta = b;
    });
    passaSpalter();
    // (typsnitten kan komma efter: då mäts namnen igen)
    if (document.fonts) document.fonts.ready.then(passaSpalter);
    // nästa match man inte har frågat om syns utan att man rullar
    if (forsta) l.scrollTop = Math.max(0, forsta.offsetTop - l.offsetTop - 40);
    return forsta;
  }
  // En rad som tavlan i matchlistan: hans tecken längst till vänster i guld, hemmalaget, resultatet i mitten,
  // bortalaget och det du har längst till höger i din handstil. Ytterspalterna är lika breda, så att mitten
  // står mitt i listan. I mitten står hans resultat (guld, kursivt) tills matchen börjar, sedan ställningen
  // (kursivt) och när den har slutat resultatet, i guld om han sa precis det. När matchen har slutat lyser
  // tecknet som kom in och resten tonas ned (av); satt inget av tecknen stryks de (fel). f: slutade eller star.
  function raden(m, minne, f) {
    const [tecken = '', res = ''] = String(minne || '').split(' ');
    const slut = f && !f.star ? f : null;
    const lag = String(m.namn || '').split(/\s+[–-]\s+/);
    const [hemma, borta] = lag.length === 2 ? lag.map(namnKort) : [m.namn, ''];
    const du = K().kan() ? K().din(m.id) : '';
    let mitt = '<b class="rh-mitt tom"><i></i>–<i></i></b>';
    if (f) mitt = resultat(f.h, f.b, f.star ? 'star' : res === `${f.h}–${f.b}` ? 'exakt' : '', f.star ? 'Står ' : 'Slutade ');
    else if (res.includes('–')) mitt = resultat(...res.split('–'), 'gissat', 'Hasse tror ');
    return `${tecknen(tecken, slut, 'b')}<span class="rh-lag hemma">${esc(hemma)}</span>${mitt}<span class="rh-lag borta">${esc(borta)}</span>${tecknen(du, slut, 'u')}`;
  }
  const namnKort = (n) => (window.Papper && Papper.kort ? Papper.kort(n) : n);
  const resultat = (h, b, klass, vh) => `<b class="rh-mitt${klass ? ` ${klass}` : ''}"><span class="rh-vh">${vh}</span><i>${esc(h)}</i>–<i>${esc(b)}</i></b>`;
  // Hans tecken (b, rh-hans) eller ditt (u), rättade när matchen har slutat.
  function tecknen(t, slut, tag) {
    const kom = slut ? KORT[slut.utfall] : null;
    const fel = Boolean(kom && t && !t.includes(kom));
    const em = [...t].map((k) => `<em${kom && !fel && k !== kom ? ' class="av"' : ''}>${esc(k)}</em>`).join('');
    const klass = [tag === 'b' && 'rh-hans', fel && 'fel'].filter(Boolean).join(' ');
    return `<${tag}${klass ? ` class="${klass}"` : ''}>${em}</${tag}>`;
  }
  // Hur matchen slutade efter 90 minuter, som tipsen rättas: { h, b, utfall: 0–2 }. null om den inte har
  // slutat, eller om du har valt att dölja den (gradeRow i kupong.js).
  function slutade(m, nu = Date.now()) {
    if (typeof gradeRow !== 'function') return null;
    const r = gradeRow({ id: m.id, sign: '1X2', label: m.namn }, nu);
    const s = r.state === 'final' && r.res != null && ((r.m && r.m.score90) || r.score);
    return s ? { h: s.home, b: s.away, utfall: r.res } : null;
  }
  // Ställningen i en match som pågår: { h, b, star: true }, eller null (inte i gång, slut eller dold).
  function star(m, nu = Date.now()) {
    if (typeof gradeRow !== 'function') return null;
    const r = gradeRow({ id: m.id, sign: '1X2', label: m.namn }, nu);
    return r.state === 'live' && r.score ? { h: r.score.home, b: r.score.away, star: true } : null;
  }
  // Vem som säger vad, överst i listan: Hasse (porträtt och namn i guld) längst till vänster över hans
  // tecken, du (porträtt i din färg och namnet i din handstil, som på kupongen) längst till höger över
  // ditt, och under namnen hur många rätt ni har när någon match har slutat. Ditt huvud kommer först när
  // du har tippat något (annars stod det över en tom spalt), men spalten står kvar, så att inget flyttar sig.
  function spalter(lista, tips, facit) {
    const hans = (m) => String(tips[m.id] || '').split(' ')[0];
    const din = (m) => (K().kan() ? K().din(m.id) : '');
    const han = lista.some(hans);
    const du = lista.some(din);
    if (!han && !du) return '';
    // (rätt räknas bara på matcher som har slutat och där det finns ett tecken; Dölj resultat följer med)
    const ratt = (t) => {
      const spelade = lista.filter((m) => { const f = facit.get(m.id); return f && !f.star && t(m); });
      if (!spelade.length) return '';
      const n = spelade.filter((m) => t(m).includes(KORT[facit.get(m.id).utfall])).length;
      return `<span class="rh-ratt">${n} rätt</span>`;
    };
    const vanster = han ? `<span class="rh-vem hasse"><span class="rh-ans"></span><span><span class="rh-namn">Hasse</span>${ratt(hans)}</span></span>` : '<span></span>';
    let hoger = '';
    if (du) {
      // (porträtten står i gängets uppgifter i kuponger.json, KP i kupong.js, som rum.js läser dem)
      const p = Samtal.pult.state();
      const gang = (typeof KP !== 'undefined' && KP.data && KP.data.samtal && KP.data.samtal.gang) || p.s.gang || [];
      const i = p.vem ? gang.findIndex((g) => g.id === p.vem) : -1;
      const g = i >= 0 ? gang[i] : null;
      const namn = dittNamn();
      hoger = g && namn
        ? `<span class="rh-vem du k${i}"><span class="rh-ans"${g.bild ? ` style="background-image: url('${esc(g.bild)}')"` : ''}></span><span><span class="rh-namn">${esc(namn)}</span>${ratt(din)}</span></span>`
        : `<span class="rh-vem du"><span><span class="rh-namn">Du</span>${ratt(din)}</span></span>`;
    }
    return `<div class="rh-kol" aria-hidden="true">${vanster}${hoger}</div>`;
  }
  // Huvudet lika brett som raderna (en rullningslist tar plats i listan), och lagnamn som inte ryms krymper,
  // båda på raden lika mycket, så att tavlan står symmetrisk. (Först nollställs alla, sedan mäts alla och sist
  // sätts storlekarna, så att sidan bara räknas om en gång.)
  function passaSpalter() {
    const k = $('.rh-kol');
    const l = $('.rh-lista');
    if (!l || !l.offsetWidth) return;
    if (k) k.style.paddingRight = `${l.offsetWidth - l.clientWidth}px`;
    const rader = [...l.children].map((b) => [...b.querySelectorAll('.rh-lag')]);
    for (const lag of rader) for (const x of lag) x.style.fontSize = '';
    const skala = rader.map((lag) => Math.min(1, ...lag.map((x) => (x.scrollWidth > x.clientWidth ? x.clientWidth / x.scrollWidth : 1))));
    rader.forEach((lag, i) => {
      if (skala[i] < 1) for (const x of lag) x.style.fontSize = `${Math.max(0.7, skala[i] - 0.01).toFixed(3)}em`;
    });
  }
  function forstaRad(lista, fragat, forst) {
    const r = REP();
    // (en äldre rum-hasse-repliker.js i cachen har en enda rad i stället för en lista)
    const enAv = (x) => (Array.isArray(x) ? lott(x) : x);
    if (!lista.length) return r.ingenKupong;
    const nu = Date.now();
    const oppna = lista.filter((m) => Date.parse(m.avspark) > nu);
    // när alla matcher har börjat säger han hur det gick (efterat)
    if (!oppna.length) return null;
    const n = lista.filter((m) => fragat[m.id]).length;
    // (det som är kvar räknas bara på matcher som går att fråga om: de som har börjat är inte kvar, och
    // har någon börjat är det inte hela kupongen längre)
    const kvar = oppna.filter((m) => !fragat[m.id]).length;
    const hela = oppna.length === lista.length;
    if (forst) {
      if (!kvar) return hela || !r.allaKvar ? lott(r.allaIgen) : enAv(r.allaKvar);
      // (vad klockan är: strax före spelstopp alltid, annars ibland)
      const tid = hela && tidNu(oppna);
      if (tid && r.tid && r.tid[tid] && (tid === 'bradskar' || Math.random() < 0.5)) return lott(r.tid[tid]);
      // (när kupongen vet vem du är hälsar han oftast med namn, Tomas 2026-11-17: "inte alltid, men ofta"; i nio fall
      // av tio fel, och ett nytt fel varje gång, se kalla; och sedan dröjer det innan han säger det igen, se tilltal)
      const namn = Math.random() < HALSA_NAMN ? dittNamn() : '';
      const medNamn = (l) => {
        H.tilltal = performance.now();
        return fyll(lott(l), { namn: kalla(namn) });
      };
      if (n) return namn ? medNamn(r.tillbakaNamn) : lott(r.tillbaka);
      // (är kupongen full av landskamper säger han det ibland)
      if (r.land && oppna.filter((m) => landskamp(m.id)).length >= 3 && Math.random() < 0.35) return lott(r.land.oppning);
      return namn ? medNamn(r.oppningNamn) : lott(r.oppning);
    }
    if (!kvar) return enAv(hela || !r.allaKvar ? r.alla : r.allaKvar);
    if (kvar === 1) return enAv(r.enKvar);
    if (hela && n === Math.ceil(oppna.length / 2)) return lott(r.halva);
    // (ibland med ditt namn, Tomas 2026-11-17: nastaNamn)
    return tilltal(r.nastaNamn, 0.3) || lott(r.antal[n] || r.nasta);
  }

  // ---------- hur det gick ----------
  //
  // När alla matcher har börjat säger han hur det gick för honom, på sitt sätt (efter i
  // rum-hasse-repliker.js). Det som räknas är hans kupong i tävlingen om han spelade omgången
  // (data/tippare.json), annars det han sa om matcherna, alltså raderna i listan. Rättningen är
  // poängtavlans (tpRows i tippare.js), så om matcher du har valt att dölja säger han inget. Hur det gick
  // följer poängen, mot vad som var att vänta (i standardavvikelser, Tippoang.utslag): på en hel kupong med
  // garderingar är nio rätt av tretton dåligt, och på sex ensamma tecken är fyra rätt bra. Bra kräver också
  // fler rätt än fel, även när skrällarna satt.
  const BRA = 0.6;
  // Hans tecken i tävlingen i de här matcherna: {matchens id: tecken}.
  function hansKupong(lista) {
    const t = typeof TP !== 'undefined' && TP.season;
    if (!t || typeof Tippoang === 'undefined') return {};
    const alla = { ...t.hasse };
    for (const r of t.rounds || []) for (const m of r.matches || []) if (m.tips && m.tips[Tippoang.HASSE.id]) alla[m.id] = m.tips[Tippoang.HASSE.id];
    return Object.fromEntries(lista.filter((m) => alla[m.id]).map((m) => [m.id, alla[m.id]]));
  }
  // Hans plats i gänget när omgången är klar: 'best', 'worst' eller inget.
  function hansPlats(lista) {
    const ids = new Set(lista.map((m) => m.id));
    const r = ((TP.season && TP.season.rounds) || []).find((x) => (x.matches || []).some((m) => ids.has(String(m.id))));
    const nu = TP.round && TP.round.matcher && TP.round.matcher.some((m) => ids.has(String(m.id)));
    const folk = r ? r.people : nu && typeof tpScore === 'function' ? tpScore(TP.round, Date.now()).ranked : null;
    const han = (folk || []).find((p) => p.id === Tippoang.HASSE.id);
    return han ? han.award : null;
  }
  // Resultatet i någon av raderna i listan som han sa exakt, eller null. Matcher du döljer räknas inte.
  function sagtExakt(lista, tips) {
    for (const m of lista) {
      const res = String(tips[m.id] || '').split(' ')[1];
      const f = res ? slutade(m) : null;
      if (f && `${f.h}–${f.b}` === res) return res;
    }
    return null;
  }
  // → { lage: en av listorna i efter, ok, n, plats, exakt } eller null om det inte går att säga något.
  function hurDetGick(lista, tips) {
    if (typeof tpRows !== 'function' || typeof Tippoang === 'undefined') return null;
    const kupong = hansKupong(lista);
    const spelade = Object.keys(kupong).length > 0;
    const tecken = spelade ? kupong : Object.fromEntries(lista.filter((m) => tips[m.id]).map((m) => [m.id, tips[m.id].split(' ')[0]]));
    if (!Object.keys(tecken).length) return { lage: 'ofragad' };
    const rader = tpRows({ matcher: lista.map((m) => ({ id: m.id, match: m.namn })) }, tecken, Date.now())
      .filter((r) => r && r.state !== 'off' && r.state !== 'missing');
    if (!rader.length) return null;
    if (rader.some((r) => r.state === 'hidden')) return { lage: 'dolt' };
    if (rader.some((r) => r.pts == null)) return { lage: 'pagar' };
    const { n, ok } = Tippoang.tally(rader);
    const z = Tippoang.utslag(rader);
    const lage = n >= 3 && !ok ? 'inget' : n >= 3 && ok === n && rader.some((r) => r.prob < 1) ? 'alla' : z >= BRA && ok * 2 > n ? 'bra' : z <= -BRA ? 'daligt' : 'mitten';
    return { lage, n, ok, plats: spelade ? hansPlats(lista) : null, exakt: sagtExakt(lista, tips) };
  }
  // Vad han gör när han har sagt sitt.
  const EFTER_GEST = { alla: 'skrocka', bra: 'blinka', mitten: 'brynet', daligt: 'suck', inget: 'suck', pagar: 'smacka', dolt: 'brynet', ofragad: 'notan' };
  function efterat(lista, tips) {
    const e = REP().efter;
    // (en äldre rum-hasse-repliker.js i cachen har inga rader om det)
    const g = e && hurDetGick(lista, tips);
    if (!g) return;
    // medan matcherna pågår säger han hur det står (ställningen nedan)
    if (g.lage === 'pagar' && lagetNu(lista, tips, e.pagar)) {
      H.upptagen = false;
      return;
    }
    // har det gått dåligt läser han tidningen (tidningen nedan)
    upptagen(g.lage === 'inget' ? 'inget' : g.plats === 'worst' ? 'sist' : g.lage === 'daligt' ? 'daligt' : null);
    const rader = e[g.lage];
    const plats = g.plats === 'best' ? e.forst : g.plats === 'worst' ? e.sist : null;
    // (ibland med ditt namn, men inte i raden om var han kom, som han säger till er alla)
    const medNamn = e.namn && e.namn[g.lage];
    const sagt = [];
    // (en stund att läsa hur många rätt han hade, innan poängen kommer; lottat, med egna rader för alla rätt och
    // inga rätt från två matcher, och en äldre rum-hasse-repliker.js i cachen har en enda rad)
    const omRatt = (g.n >= 2 && g.ok === g.n && e.rattAlla) || (g.n >= 2 && g.ok === 0 && e.rattNoll) || e.ratt;
    if (g.ok != null) sagt.push({ text: fyll(Array.isArray(omRatt) ? lott(omRatt) : omRatt, { ratt: REP().tal[g.ok], av: REP().tal[g.n] }), paus: 1500 });
    sagt.push({ text: (!plats && tilltal(medNamn, 0.3)) || lott(plats || rader) });
    repliker(sagt, { i: $('.rh-sagt'), rad: true, direkt: calm(), sen: () => gest(EFTER_GEST[g.lage]) });
    // och efter en stund: det exakta resultatet, om han sa något, och mer om hur det gick (lottat när det sägs)
    const sedan = g.exakt ? [fyll(lott(e.exakt), { res: g.exakt })] : [];
    for (let i = plats ? 4 : 3; i > 0; i--) sedan.push(() => tilltal(medNamn, 0.25) || lott(rader));
    H.prat = { rader: sedan, i: 0, nasta: performance.now() + 20000, gang: 20000 };
  }

  // ---------- ställningen ----------
  //
  // Medan matcherna pågår (liveställningen, KP.live i kupong.js) står ställningen i listan, och han säger hur
  // många av hans tecken som sitter just nu och vad han tycker om det (stallning.ratt och läget), och sedan
  // då och då ställningen i en match i taget med en kommentar. Går det emot honom är det matchen som har
  // fel. Blir det mål i någon av hans matcher medan man sitter där säger han det så snart han har pratat
  // klart (malKo i pratSteg). Ställningen i ord står med korta lagnamn. Har du valt att dölja resultat säger
  // han inget om det.
  const SAGT_KORT = { "Nott'm Forest": 'Forest', 'Man City': 'City', 'Man Utd': 'United', 'Sheffield U': 'Sheffield United', 'Sheffield W': 'Sheffield Wednesday' };
  const lagKort = (n) => {
    const k = window.Papper && Papper.kort ? Papper.kort(n) : String(n || '');
    return SAGT_KORT[k] || k;
  };
  // (Birmingham–Swansea, men West Brom – Millwall; ordfogarna runt strecket håller ihop raden)
  const matchNamn = (h, b) => (/\s/.test(h + b) ? `${h} – ${b}` : `${h}\u2060–\u2060${b}`);
  // Har någon match i listan en ställning (pågår eller har slutat) som inte är dold?
  function pagarNagot(lista) {
    if (typeof gradeRow !== 'function') return false;
    const nu = Date.now();
    return lista.some((m) => {
      const r = gradeRow({ id: m.id, sign: '1X2', label: m.namn }, nu);
      return (r.state === 'live' || r.state === 'final') && r.score;
    });
  }
  // Hans rader med en ställning: { rader: [{ m, r, pa, live }], ratt, av, live }, { dolt: true } om någon
  // av dem är dold, eller null.
  function levande(lista, tips) {
    if (typeof gradeRow !== 'function') return null;
    const nu = Date.now();
    const rader = [];
    for (const m of lista) {
      const tecken = String(tips[m.id] || '').split(' ')[0];
      if (!tecken) continue;
      const r = gradeRow({ id: m.id, sign: tecken, label: m.namn }, nu);
      if (r.state === 'hidden') return { dolt: true };
      if ((r.state === 'live' || r.state === 'final') && r.score && r.res != null && r.m) rader.push({ m, r, pa: Boolean(r.hit), live: r.state === 'live' });
    }
    return { rader, ratt: rader.filter((x) => x.pa).length, av: rader.length, live: rader.filter((x) => x.live) };
  }
  // Hur det står till, som i hurDetGick: rätten mot vad chanserna var värda.
  function stallningsLage(l) {
    if (l.av >= 2 && l.ratt === l.av) return 'alla';
    const p = l.rader.map((x) => Math.min(0.99, Math.max(0.01, (x.r.p == null ? 50 : x.r.p) / 100)));
    const spridning = Math.sqrt(p.reduce((a, q) => a + q * (1 - q), 0));
    const z = spridning ? (l.ratt - p.reduce((a, q) => a + q, 0)) / spridning : 0;
    return z >= BRA && l.ratt * 2 > l.av ? 'bra' : z <= -BRA ? 'daligt' : 'mitten';
  }
  // Matchminuten ur liveställningen (ESPN skriver 67', 45'+2' och HT). → { min, paus } eller null
  function matchTid(r) {
    const c = String((r && r.clock) || '');
    if (/^HT\b|half/i.test(c)) return { min: 45, paus: true };
    const m = /^(\d+)'/.exec(c);
    return m ? { min: Number(m[1]), paus: false } : null;
  }
  // (haller och hallerLika ihop, samma lista varje gång så att lott inte upprepar sig)
  const IHOP = new WeakMap();
  function ihop(a, b) {
    const l = IHOP.get(a);
    if (l && l.b === b) return l.lista;
    const lista = [...a, ...b];
    IHOP.set(a, { b, lista });
    return lista;
  }
  // Vad han säger om ställningen: haller eller emot, eller ibland en lista för var i matchen man är. Slut,
  // halvtid och slutminuterna har alltid sin egen lista (där passar inte "Matchen är inte slut än"), de
  // andra lägena bara ibland, så att de vanliga raderna också hörs. → en lista ur stallning
  function kommentar(x, lika) {
    const S = REP().stallning;
    const s = x.r.score;
    const bas = x.pa ? (lika && x.r.sign.length === 1 ? ihop(S.haller, S.hallerLika) : S.haller) : lika ? S.emotLika : S.emot;
    const egen = (k) => (Array.isArray(S[k]) && S[k].length ? S[k] : bas);
    const t = matchTid(x.r);
    if (!x.live) return egen(x.pa ? 'slutRatt' : 'slutFel');
    if (t && t.paus) return egen(x.pa ? 'halvtidHaller' : 'halvtidEmot');
    if (t && t.min >= 80) return egen(x.pa ? 'sentHaller' : 'sentEmot');
    if (Math.random() < 0.3) return bas;
    if (t && t.min <= 20) return egen(x.pa ? 'tidigtHaller' : 'tidigtEmot');
    // (spelbolagen gav hans ensamma tecken under 30 procent; ett kryss är ingen skräll förrän i andra halvlek)
    if (x.pa && x.r.sign.length === 1 && x.r.p != null && x.r.p < 30 && (!lika || (t && t.min >= 60))) return egen('skrall');
    if (!lika && Math.abs(s.home - s.away) >= 2) return egen(x.pa ? 'storHaller' : 'storEmot');
    return bas;
  }
  // Ställningen i en match och hans kommentar. → { lista, gest }
  function omMatchen(x) {
    const S = REP().stallning;
    const s = x.r.score;
    const h = lagKort(x.r.m.home);
    const b = lagKort(x.r.m.away);
    const lika = s.home === s.away;
    const o = {
      match: matchNamn(h, b), lag: s.home > s.away ? h : b, mot: s.home > s.away ? b : h,
      // (den som leder först: Burnley leder med 2–0)
      res: lika ? `${s.home}–${s.away}` : `${Math.max(s.home, s.away)}–${Math.min(s.home, s.away)}`,
    };
    // (är matchen slut säger han hur den slutade: Burnley vann med 2–0 mot Leeds)
    const stand = !x.live && S.vann && S.slutLika ? (lika ? S.slutLika : S.vann) : lika ? S.lika : S.leder;
    // (medan matchen pågår ibland med ditt namn)
    const namn = x.live && S.namn ? tilltal(S.namn[x.pa ? 'haller' : 'emot'], 0.2) : null;
    return { lista: [{ text: fyll(lott(stand), o), paus: 1400 }, { text: namn || lott(kommentar(x, lika)) }] };
  }
  // En match i taget, helst en som pågår och som han inte har tagit nyss. → { lista } eller null
  function enMatch(lista, tips) {
    const l = levande(lista, tips);
    if (!l || l.dolt || !l.av) return null;
    const val = l.live.length ? l.live : l.rader;
    H.stallningSagt = H.stallningSagt || new Set();
    let kvar = val.filter((x) => !H.stallningSagt.has(x.m.id));
    if (!kvar.length) {
      H.stallningSagt.clear();
      kvar = val;
    }
    const x = kvar[Math.floor(Math.random() * kvar.length)];
    H.stallningSagt.add(x.m.id);
    return omMatchen(x);
  }
  // Han säger hur det står och pratar sedan om en match i taget, med extra (efter.pagar) emellan.
  // → false om det inte finns någon ställning att tala om.
  function lagetNu(lista, tips, extra = null) {
    const S = REP().stallning;
    // (en äldre rum-hasse-repliker.js i cachen har inga rader om det)
    const l = S && levande(lista, tips);
    if (!l || l.dolt || !l.av) return false;
    const lage = stallningsLage(l);
    const tal = REP().tal;
    // (är det bara några minuter kvar, eller pågår ingen av hans matcher just nu, passar inget om andra
    // halvlek eller gott om tid: mittenSent och daligtSent)
    const sent = l.live.every((x) => { const t = matchTid(x.r); return t && !t.paus && t.min >= 75; });
    const omLaget = (sent && S[`${lage}Sent`]) || S[lage];
    // (med en enda match att räkna blir det "ett rätt av ett": då tar han den matchen direkt)
    if (l.av < 2) sagRader(enMatch(lista, tips));
    else {
      // (alla rätt och inga rätt har egna rader, rattAlla och rattNoll; en äldre replikfil har bara ratt)
      const omRatt = (l.ratt === l.av && S.rattAlla) || (l.ratt === 0 && S.rattNoll) || S.ratt;
      // (ibland med ditt namn: stallning.namn)
      const medNamn = tilltal(S.namn && S.namn[lage], 0.3);
      repliker([{ text: fyll(lott(omRatt), { ratt: tal[l.ratt], av: tal[l.av] }), paus: 1500 }, { text: medNamn || lott(omLaget) }],
        { i: $('.rh-sagt'), rad: true, direkt: calm(), sen: () => gest({ alla: 'skrocka', bra: 'blinka', mitten: 'brynet', daligt: 'suck' }[lage]) });
    }
    const match = () => enMatch(lista, tips) || (extra ? lott(extra) : null);
    const rader = [match, match, extra ? () => lott(extra) : match, match, match, match];
    // När de är sagda fortsätter han med en match i taget var 40:e sekund, så länge någon av hans matcher
    // pågår (pratSteg). Mål och slutsignaler säger han ändå direkt (malKo).
    const igen = [match, match, extra ? () => lott(extra) : match];
    const pagar = () => { const n = levande(lista, tips); return Boolean(n && !n.dolt && n.live.length); };
    H.prat = { rader, i: 0, nasta: performance.now() + 20000, gang: 20000, igen: () => (pagar() ? { rader: igen, gang: 40000 } : null) };
    return true;
  }
  // Var femte sekund medan listan syns mitt i omgången: har något ändrats ritas listan om, och har det blivit
  // mål i någon av hans matcher säger han det. När den sista matchen har slutat säger han hur det gick.
  function stallningSteg() {
    const v = H.listan;
    if (!v || !H.on || H.fraga !== v.vem || H.fas !== 'fraga' || !REP().stallning) return;
    const l = levande(v.lista, v.tips);
    if (!l || l.dolt) return;
    const ny = new Map(l.rader.map((x) => [x.m.id, { h: x.r.score.home, b: x.r.score.away, live: x.live }]));
    const forut = v.stand;
    v.stand = ny;
    if (!forut) return;
    let andrat = ny.size !== forut.size;
    let mal = null;
    let slut = null;
    for (const x of l.rader) {
      const a = forut.get(x.m.id);
      const b = ny.get(x.m.id);
      if (!a || a.h !== b.h || a.b !== b.b || a.live !== b.live) andrat = true;
      // (mål i en match som har hunnit sluta säger han inget om: då säger han hur det gick)
      if (a && b.live && b.h + b.b > a.h + a.b) mal = { x, a, b };
      if (a && a.live && !b.live) slut = { x, b };
    }
    if (!andrat) return;
    const lst = $('.rh-lista');
    if (lst) {
      const topp = lst.scrollTop;
      listan(v.lista, v.fragat, v.tips);
      lst.scrollTop = topp;
    }
    if (mal) {
      // Hur många mål som fattas till hans tecken (in) och till något annat (ut), före och efter målet: för
      // honom när det fattas färre till hans tecken eller fler till något annat, lugn när tecknet sitter ändå,
      // och fel annars.
      const S = REP().stallning;
      const { x, a, b } = mal;
      const avstand = (s, o) => (o === 0 ? Math.max(0, s.b - s.h + 1) : o === 1 ? Math.abs(s.h - s.b) : Math.max(0, s.h - s.b + 1));
      const fattas = (s, hans) => Math.min(Infinity, ...[0, 1, 2].filter((o) => x.r.sign.includes(KORT[o]) === hans).map((o) => avstand(s, o)));
      const hur = fattas(b, true) < fattas(a, true) || (!fattas(b, true) && fattas(b, false) > fattas(a, false)) ? 'malBra' : !fattas(b, true) ? 'malLugn' : 'malFel';
      const match = matchNamn(lagKort(x.r.m.home), lagKort(x.r.m.away));
      H.malKo = [{ lista: [{ text: fyll(lott(S.mal), { match, res: `${b.h}–${b.b}` }), paus: 1400 }, { text: lott(S[hur]) }], gest: { malBra: 'skrocka', malLugn: 'smacka', malFel: 'brynet' }[hur] }];
    }
    // En match har slutat medan andra pågår: slutsignalen och vad han tycker om resultatet, efter ett mål.
    const S = REP().stallning;
    if (slut && S.slutsignal && S.slutRatt && S.slutFel) {
      const { x, b } = slut;
      const match = matchNamn(lagKort(x.r.m.home), lagKort(x.r.m.away));
      H.malKo = [...(mal ? H.malKo : []), { lista: [{ text: fyll(lott(S.slutsignal), { match, res: `${b.h}–${b.b}` }), paus: 1400 }, { text: lott(x.pa ? S.slutRatt : S.slutFel) }], gest: x.pa ? 'skrocka' : 'brynet' }];
    }
    // den sista matchen har slutat: hur det gick (efterat), en gång
    const pagade = [...forut.values()].some((x) => x.live);
    if (v.borjat && pagade && !l.live.length && !summan()) {
      H.malKo = null;
      efterat(v.lista, v.tips);
    }
  }

  // ---------- tidningen ----------
  //
  // När det har gått dåligt för honom gömmer han sig bakom tidningen, skyldig men nöjd med sig själv: han
  // läser, tittar upp över den på en ibland och läser vidare (klippen lasa i rum-hasse-3d.js), och har man
  // just kommit läser han ibland redan (LAS_UPPTAGEN) och tittar upp på en just när man är framme (kom i klippen).
  // Tidningen är oftast
  // Helgarderat (HG_ANDEL), annars dagens DN eller SvD (dagens i rum-hasse-tidning.js), och han läser alltid med
  // glasögonen på. Mellan gångerna gör han annat en stund (LAS_PAUS, ms), och behöver han händerna lägger han ned den
  // direkt.
  // Han har fler sätt att verka upptagen (samma grupp lasa: raknar, tomKopp, slocknad, putsa, vissla, naglar),
  // och i dem blir han ertappad och låtsas som ingenting; har man just kommit håller han ibland redan på (fram).
  // Dåligt: inte ett rätt (inget), sämst i gänget (sist) eller rätten långt under vad chanserna var värda
  // (daligt, som i hurDetGick). Med minskad rörelse läser han inte.
  const LAS_PAUS = [4000, 10000];
  // Oftast (HG_ANDEL av gångerna) läser han Helgarderat, det senaste numret, samma som på pulten (Rum.numret i rum.js;
  // 2026-11-13, användarens önskemål: "Jag tycker att hasse ibland ska läsa senaste numret av helgarderat", och
  // 2026-11-18: "Han ska ffa läsa helgarderat"). Omslaget är mot en, och på baksidan står hans egen krönika
  // (rum-hasse-tidning.js). Annars, och utan nummer, DN eller SvD.
  const HG_ANDEL = 3 / 4;
  // Han läser också av gammal vana, utan att det har gått dåligt (2026-11-18, användarens önskemål): ibland läser han
  // redan när man kommer (LAS_VANA av gångerna), och medan han väntar tar han tidningen då och då som kaffet och
  // cigarren (vana, med vikten VANA_TIDNING). Då bara de klipp där inget i tidningen säger att han hade fel (VANA_LAS;
  // lasa6–lasa8 är gjorda för det: han blinkar åt en, skrattar tyst, funderar och blir imponerad).
  // Att han redan läser när man kommer gör han bara ibland, också när det har gått dåligt (LAS_UPPTAGEN): "Det här gör
  // han ibland - absolut inte alltid!" (2026-11-18; förut varannan gång av vana, och alltid när det hade gått dåligt).
  const LAS_VANA = 1 / 4;
  const LAS_UPPTAGEN = 1 / 2;
  const VANA_TIDNING = 0.5;
  const VANA_LAS = ['lasa', 'lasa2', 'lasa6', 'lasa7', 'lasa8'];
  // Tidningen i ordning i hans figur: dagens tryck (en gång om dagen, och igen i en ny figur) och Helgarderat (när ett
  // nytt nummer har kommit, och igen i en ny figur). Görs när figuren byggs, och bygget väntar en stund på Helgarderat
  // (som visas först när typsnitten och porträttet har kommit), så att det finns när han läser redan när man kommer;
  // förut kom det någon sekund för sent, och han läste DN eller SvD. → Promise tills Helgarderat är klart i en ny
  // figur, annars null.
  function tidningKlar() {
    const fig = H.fig;
    if (!fig || !H.m || !H.m.dagens || calm()) return null;
    const d = H.m.dagens();
    if (H.lasDag !== d.dag || H.lasFig !== fig) {
      H.lasDag = d.dag;
      H.lasFig = fig;
      fig.tidning(d);
    }
    if (!fig.helgarderat || !window.Rum || !Rum.numret) return null;
    const ny = H.hgFig !== fig;
    const klar = Rum.numret().then((u) => {
      if (!u || H.fig !== fig || (H.hgNummer === u && H.hgFig === fig)) return null;
      H.hgNummer = u;
      H.hgFig = fig;
      return fig.helgarderat(u);
    }).catch(() => null);
    return ny ? klar : null;
  }
  function upptagen(lage) {
    H.upptagen = Boolean(lage) && !calm() && Boolean(H.fig && H.m && H.m.dagens);
    if (!H.upptagen) return;
    tidningKlar();
    H.lasT = performance.now() + (H.on ? 1500 : 0);
  }
  // ?rum-hasse-klipp=namn[&rum-hasse-kt=s][&rum-hasse-hg] → { namn, t, hg } eller null (bara för bilder av klippen)
  function provKlipp() {
    const q = new URLSearchParams(location.search);
    const namn = q.get('rum-hasse-klipp');
    if (!namn || !GEST[namn]) return null;
    return { namn, t: q.has('rum-hasse-kt') ? parseFloat(q.get('rum-hasse-kt')) : null, hg: q.has('rum-hasse-hg') };
  }
  // Tidningen han tar upp den här gången: oftast Helgarderat (HG_ANDEL), annars klippets egen (DN eller SvD).
  function valjTidning(k) {
    if (k && k.tidning && H.fig && H.fig.blad) H.fig.blad(Math.random() < HG_ANDEL ? 'hg' : null);
  }
  // Han läser redan och tittar upp på en just när man är framme (kom), eller håller redan på med något annat, strax
  // innan man ertappar honom (fram). vana: han läser av vana (VANA_LAS), inte för att det har gått dåligt.
  function lasNu(vana = false) {
    if (calm()) return;
    const k = GEST[vana ? lott(VANA_LAS) : lasaNamn(true)];
    if (!k) return;
    if (vana) {
      tidningKlar();
      H.senast.tidning = performance.now();
    }
    H.klipp = { ...k };
    H.T = k.fran + (k.fram ?? k.kom ?? H.m.LAS_START);
    valjTidning(H.klipp);
  }
  // Hans omgång i sammanställningen: tävlingskupongen om han spelade, annars det han sa. → { lage, ok, n }
  // (lage null när det inte gick dåligt), eller null.
  function hansOmgang(sum) {
    const p = (sum.folk || []).find((x) => x.id === 'HB' && !x.none && x.n);
    let ok;
    let n;
    let z;
    let sist = false;
    if (p) {
      ({ ok, n } = p);
      z = Tippoang.utslag(p.rows || []);
      sist = p.award === 'worst';
    } else if (sum.backe && sum.backe.n) {
      ({ ok, n } = sum.backe);
      z = sum.backe.utslag;
    } else return null;
    return { lage: n >= 3 && !ok ? 'inget' : sist ? 'sist' : z <= -BRA ? 'daligt' : null, ok, n };
  }

  // ---------- domarna efter omgången ----------
  //
  // När omgången är spelad och protokollet ligger på pulten (Rum.summa, tills nästa Stryktips kommer
  // måndagen efter kl. 16) dömer han gänget. Listan har var och ens porträtt och namn i gängets ordning, som
  // på kupongen, utan siffror. Den man väljer får sin dom slagen i disken i guld, som domen över en match, och
  // några stycken om sin kupong: hur det gick, det som sticker ut på den med vad han tycker om det, och ett slut
  // (domar och domord i rum-hasse-repliker.js, läget i RumBlock.gang och sakerna i RumBlock.saker). Kupongen
  // visar han inte. Om sig själv säger han inget här. Raderna väljs efter omgången och personen, så att domen
  // är densamma varje gång och på alla enheter.
  const summan = () => (window.Rum && Rum.summa && window.RumBlock && RumBlock.gang && REP().domar ? Rum.summa() : null);
  // Samma rad för samma nyckel: ett tal ur nyckeln, inte slumpen. Talet blandas om ordentligt (FNV-1a och
  // murmurs slutblandning): förut var det h·31 + tecknet, och eftersom 31 ger rest 1 vid delning med 2, 3, 5,
  // 6, 10 och 30 blev valet i stort sett teckensumman. DT och DJ (T och J ligger tio steg isär) fick då alltid
  // samma lott, så att Tejder och Dogge båda hörde sina riktiga namn i omgången 2026-11-14.
  function fast(lista, nyckel) {
    let h = 2166136261;
    for (const c of nyckel) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return lista[((h ^ (h >>> 16)) >>> 0) % lista.length];
  }
  const versal = (t) => t.replace(/^./, (c) => c.toUpperCase());
  // Han dömer två gånger: när omgången är spelad, och en gång till morgonen efter den sista avsparken kl. 8, när
  // han har sovit på saken (Tomas 2026-11-15). Däremellan står domen sig, varje gång och på alla enheter, också
  // namnet han säger fel (domNamn). På morgonen har han glömt det och säger ett annat.
  function domFro(sum) {
    if (!sum.sista) return '';
    const morgon = new Date(sum.sista);
    morgon.setDate(morgon.getDate() + 1);
    morgon.setHours(8, 0, 0, 0);
    return Date.now() >= morgon.getTime() ? ':morgon' : '';
  }
  // Ordet i guld: ett av många för läget (domord i rum-hasse-repliker.js), samma för samma omgång, person och
  // dom, så att det som slås i disken också står under namnet i listan.
  const domOrd = (p, sum) => fast(REP().domord[p.lage] || [''], `${sum.id}${domFro(sum)}:${p.id}:ord`) || '';
  // Namnen sitter inte riktigt (felnamn i rum-hasse-repliker.js), och han rättar sig aldrig. Han kan inte heller
  // bestämma sig för vilket fel namn det är: när han hälsar och talar till dig blir det ett nytt varje gång
  // (kalla), och i domen ett för varje dom (domNamn). → listan med felnamn för namnet vi kallas, eller null.
  function felLista(namn) {
    const ord = String(namn).trim().split(/\s+/);
    const fel = (REP().felnamn || {})[ord[ord.length - 1]];
    return fel && fel.length ? fel : null;
  }
  // namn med det sista ordet bytt mot fel
  function bytSista(namn, fel) {
    const ord = String(namn).trim().split(/\s+/);
    return [...ord.slice(0, -1), fel].join(' ');
  }
  // Vad han kallar någon i domen. Han säger fel om var och en i nio domar av tio, också om den som vann. I var
  // nionde dom med fel börjar han rätt och tappar namnet efter första meningen
  // med det, som om han slutade lyssna. Samma dom (omgång, kväll eller morgon, och person) ger samma svar, så att
  // domen är densamma varje gång och på alla enheter. På morgonen säger han ett annat fel namn än på kvällen.
  // → { forst, sedan }: namnet i första meningen med namnet, och i resten.
  function domNamn(p, sum) {
    const nyckel = `${sum.id}${domFro(sum)}:${p.id}`;
    const fel = felLista(p.namn);
    if (!fel || fast([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], `${nyckel}:fel`) === 0) return { forst: p.namn, sedan: p.namn };
    const kvall = domFro(sum) && fel.length > 1 ? fast(fel, `${sum.id}:${p.id}:namn`) : null;
    const namn = bytSista(p.namn, fast(fel.filter((x) => x !== kvall), `${nyckel}:namn`));
    return { forst: fast([0, 1, 2, 3, 4, 5, 6, 7, 8], `${nyckel}:tappar`) ? namn : p.namn, sedan: namn };
  }
  // Vilka i gänget du har hört domen över, på enheten för den omgången: han vet vem han har dömt, också nästa
  // gång du kommer.
  const HORT = 'profeterna.hasse.domar';
  function hort(id) {
    if (!H.hort || H.hort.id !== id) {
      let vem = [];
      try {
        const j = JSON.parse(localStorage.getItem(HORT));
        if (j && j.id === id && Array.isArray(j.vem)) vem = j.vem;
      } catch (e) { /* då har du inte hört någon */ }
      H.hort = { id, vem };
    }
    return H.hort.vem;
  }
  function hora(id, vem) {
    const v = hort(id);
    if (v.includes(vem)) return;
    v.push(vem);
    try { localStorage.setItem(HORT, JSON.stringify({ id, vem: v })); } catch (e) { /* bara den här gången */ }
  }
  // Vilka du har hört domen över sedan du kom fram till honom: bara deras ord står i guld i listan. Nästa gång
  // står platserna tomma tills du trycker igen, och har du hört alla säger han att han gärna upprepar sig
  // (domar.glomt). sist: den du nyss hörde, vars ord slås i listan när du kommer tillbaka till den.
  function nyss(id) {
    if (!H.nyss || H.nyss.id !== id) H.nyss = { id, vem: [], sist: null };
    return H.nyss;
  }
  // Porträttet i personens färg (som på kupongen).
  const ansikte = (p) => `<span class="rh-ans"${p.bild ? ` style="background-image: url('${esc(p.bild)}')"` : ''}></span>`;
  // Gänget i sin ordning, så att var och en står på samma plats varje omgång.
  const iOrdning = (sum) => RumBlock.gang(sum).sort((a, b) => a.hand - b.hand);

  // Listan: var och ens porträtt och namn, och ordet i guld under dem man har hört om den här gången. → false om
  // det inte finns någon att döma.
  function gangLista(sum) {
    const folk = sum ? iOrdning(sum) : [];
    if (!folk.length) return false;
    // om sig själv säger han inget, men har det gått dåligt läser han tidningen (tidningen nedan)
    const han = hansOmgang(sum);
    if (han) upptagen(han.lage);
    const s = $('.rh-samtal');
    const r = REP();
    const h = hort(sum.id);
    const nu = nyss(sum.id);
    s.innerHTML = '<h2 class="rh-sagt"></h2><div class="rh-gang"></div>';
    const l = s.querySelector('.rh-gang');
    for (const p of folk) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `k${p.hand}${p.none ? ' inget' : ''}`;
      const ord = nu.vem.includes(p.id) ? domOrd(p, sum) : '';
      b.innerHTML = `${ansikte(p)}<span class="rh-namn">${esc(p.namn)}</span><em${ord && p.id === nu.sist ? ' class="ny"' : ''}>${esc(ord)}</em>`;
      b.setAttribute('aria-label', ord ? `${p.namn}, ${ord}` : p.namn);
      b.addEventListener('click', () => doma(p.id));
      l.append(b);
    }
    nu.sist = null;
    const n = folk.filter((p) => h.includes(p.id)).length;
    // (vet han vem du är och har du lämnat in, börjar han med din kupong; ditt namn som i domen)
    const du = folk.find((p) => p.id === duId() && !p.none);
    const d = r.domar;
    // (har du hört alla förut men inte nu, erbjuder han sig att säga det igen)
    const lista = folk.every((p) => nu.vem.includes(p.id)) ? d.alla : n === folk.length && d.glomt ? d.glomt
      : du && d.du ? (!n ? d.du.forst : h.includes(du.id) ? d.du.hort : d.du.inte) : n ? d.igen : d.fraga;
    // (som i domen, och efter din dom har han tappat namnet om han tappar det där)
    const ditt = du ? domNamn(du, sum) : null;
    rad(fyll(lott(lista), { namn: ditt ? (h.includes(du.id) ? ditt.sedan : ditt.forst) : '' }));
    // (Revisorn och Semesterfiraren bara när det finns någon de kan vara)
    const extra = [folk.some((p) => p.lage === 'forsakring') && r.domar.revisorn, folk.some((p) => p.none) && r.domar.borta].filter(Boolean);
    const prat = extra.length ? (H.domPrat && H.domPrat.id === `${sum.id}:${extra.length}` ? H.domPrat.lista : [...r.domar.ledig, ...extra.flat()]) : r.domar.ledig;
    if (extra.length) H.domPrat = { id: `${sum.id}:${extra.length}`, lista: prat };
    H.prat = vantar(prat, 4, 20000);
    klick();
    return true;
  }

  // Domen, i stycken: en inledning efter läget, det som sticker ut på kupongen med vad han tycker om det
  // (RumBlock.saker: de två viktigaste, var och en i sitt stycke) och ett slut. Den som vann på helgarderingar
  // får sin rad om det i inledningen och bara en sak. Varje rad är en mening. → [{ text, ny }], där ny är den
  // första meningen i ett stycke.
  function domText(p, sum) {
    const r = REP();
    const d = r.domar;
    const s = d.sak;
    const tal = (n) => r.tal[n] || String(n);
    // (nästan alltid kallar han er fel, se domNamn. Namnet sätts in sist, när meningarna står
    // i ordning, så att det kan bytas efter den första meningen med namnet, men aldrig mitt i en mening)
    const { forst, sedan } = domNamn(p, sum);
    const NAMN = '\u0001';
    // (raden väljs efter omgången och delen, och var och en i gänget får nästa rad i listan: samma sak i samma
    // omgång låter olika för er)
    const mening = (lista, del, o = {}) => fyll(lista[(lista.indexOf(fast(lista, `${sum.id}${domFro(sum)}:${del}`)) + p.hand) % lista.length], { namn: NAMN, ...o });
    const antal = (n) => ({ antal: tal(n), Antal: versal(tal(n)) });
    const spik = () => {
      const k = d.spik;
      if (!p.spik) return mening(k.ingen, 'spik');
      if (p.spik === 1) return mening(p.spikRatt ? k.enda : k.endaInte, 'spik');
      if (p.spikRatt === p.spik) return mening(k.alla, 'spik');
      if (!p.spikRatt) return mening(k.inga, 'spik');
      return mening(p.spikRatt === 1 ? k.en : k.fler, 'spik', antal(p.spikRatt));
    };
    // En sak: vad det är, och sedan vad han tycker om det. En spik står i bestämd form (krysset, och sedan det;
    // ettan och den) och en halvgardering med tecknen (etta och kryss).
    const sak = (x) => {
      const o = {};
      if (x.r) Object.assign(o, { match: `${x.r.h} mot ${x.r.b}`, res: x.r.mal, pct: Math.round((x.chans != null ? x.chans : x.prob) * 100) });
      if (x.t && x.t.length === 1) Object.assign(o, { tecknet: r.tecken[x.t].bestamd, Tecknet: versal(r.tecken[x.t].bestamd), den: x.t === 'X' ? 'det' : 'den' });
      if (x.t && x.t.length === 2) o.tecknen = iOrd(x.t.split(''));
      const k = x.typ;
      const om = (lista) => mening(lista, `${k}:om`);
      const slag = (l) => (x.spik ? l.spik : l.halv);
      if (k === 'skrall') return [mening(x.ensam ? s.skrall.ensam : slag(s.skrall), k, o), om(x.ensam ? s.ensam.om : s.skrall.om)];
      if (k === 'miss') return [mening(slag(s.miss), k, o), om(s.miss.om)];
      if (k === 'ensam') return [x.r ? mening(s.ensam.en, k, o) : mening(s.ensam.fler, k, antal(x.antal)), om(s.ensam.om)];
      if (k === 'raddad') return [mening(s.raddad.fakta, k, o), om(s.raddad.om)];
      if (k === 'spikar') return [spik(), om(x.alla ? s.spikar.alla : s.spikar.sprack)];
      if (k === 'datorn') return [mening(x.fler ? s.datorn.fler : s.datorn.farre, k, antal(x.vantat)), om(x.fler ? s.datorn.omFler : s.datorn.omFarre)];
      return [spik()];
    };
    const forsakring = p.lage === 'forsakring';
    // (spikarna i allmänhet bara när inget annat sticker ut)
    const alla = p.lage === 'inget' ? [] : RumBlock.saker(sum, p.id);
    const saker = alla.filter((x) => x.typ !== 'spik' || alla.length === 1).slice(0, forsakring ? 1 : 2).map(sak);
    const stycken = [[mening(d.in[forsakring ? 'forst' : p.lage], 'in'), forsakring && mening(d.forsakring, 'forsakring')].filter(Boolean), ...saker, [mening(d.ut[p.lage], 'ut')]];
    let sagt = false;
    return stycken.flatMap((st) => st.map((rad, i) => {
      const text = rad.split(NAMN).join(sagt ? sedan : forst);
      if (rad.includes(NAMN)) sagt = true;
      return { text, ny: i === 0 };
    }));
  }

  // Du väljer någon i gänget: domen slås i disken (som i svara), och texten står direkt och går att läsa upp.
  // Tillbaka leder till hela gänget.
  function doma(id) {
    const sum = summan();
    const folk = sum ? iOrdning(sum) : [];
    const p = folk.find((x) => x.id === id);
    if (!p) { fraga(); return; }
    const s = $('.rh-samtal');
    vakna();
    H.fraga = {};
    H.fas = 'klar';
    H.prat = null;
    H.sagt = null;
    H.talMal = 0;
    hora(sum.id, p.id);
    const nu = nyss(sum.id);
    if (!nu.vem.includes(p.id)) nu.vem.push(p.id);
    nu.sist = p.id;
    const d = domOrd(p, sum);
    s.innerHTML = `<div class="rh-match rh-gvem k${p.hand}">${ansikte(p)}<span class="rh-namn">${esc(p.namn)}</span></div>` +
      `<div class="rh-dom vantar${d.length > 7 ? ' lang' : ''}">${esc(d)}</div>` +
      '<div class="rh-text rh-domen"></div>' +
      '<div class="rh-slut"><button type="button" class="rh-knapp huvud rh-tillbaka">Tillbaka</button></div>';
    const ruta = repliker(domText(p, sum), { i: s.querySelector('.rh-text'), direkt: true }).ruta;
    ruta.scrollTop = 0;
    // (i telefonen går domen upp mot kragen när den inte får plats under honom, som hans text om en match:
    // förut fick den ett par rader ovanpå den ljusa kupongen på pulten, där mörkret bara hade börjat)
    tillKragen();
    const dom = s.querySelector('.rh-dom');
    const visa = () => dom.classList.remove('vantar');
    const slag = ettAv('dom', 'slag');
    spela(slag, { vid: [(GEST[slag] ? GEST[slag].dom : 5) - 0.02, visa] });
    // (har han något annat i händerna står domen där ändå efter en stund)
    setTimeout(visa, 3000);
    const sist = H.ko.length ? H.ko[H.ko.length - 1] : H.klipp;
    if (Math.abs((sist ? sist.vila : H.T) - GEST.hem.vila) > 0.01) spela('hem');
    const slut = s.querySelector('.rh-slut');
    slut.querySelector('.rh-tillbaka').addEventListener('click', () => fraga());
    klick();
  }

  // ---------- skrällarna ----------
  //
  // Hans tre bästa skrällchanser på kupongen, utvalda och motiverade i förväg (data/skrallar.json, README, Hasses
  // tre skrällar). Vägen dit är den första raden i listan. Där räknar han ned med den bästa sist (användarens val
  // 2026-12-29): det blir mörkt i baren med ljuset på honom, han säger något om det som kommer, siffran står i mörkret
  // medan han slår i disken, och i det sista slaget kommer ljuset och laget i guld som domen. Sist står alla på en
  // tavla, där man läser om dem igen. Skrällarna ligger på samma plats (rh-bunt), så att inget flyttar sig. När
  // matcherna har börjat kommer tavlan direkt, med hur det går; döljer du resultat är det som före avspark.
  //
  // Ingen nedräkning ska bli den förra lik ("hasse-backe-aktig och … varierad", 2026-12-29). Varje gång lottas hur
  // siffrorna ser ut (RAKNESTIL), vad han säger inför var och en, vilket slag han tar (RAKNESLAG, slag han redan hade:
  // tre korta för trean och de tyngsta för ettan), om han gör något först (skrallar.saker: slipsen, kaffet, en blick
  // mot affären) och ibland om han börjar på en siffra för mycket (skrallar.falsk). Det senaste minns enheten, så att
  // det blir något annat nästa gång (annat).
  const RAKNESLAG = { 3: ['treslag', 'knogar', 'pekar'], 2: ['hugg', 'fingret', 'vanster', 'slag'], 1: ['bada', 'naven', 'trycker'] };
  const RAKNESTIL = ['guld', 'neon', 'lapp'];
  // (och efter ettan är han nöjd med sig själv, och över tavlan gör han en min som passar)
  const NOJD = ['gnida', 'nojd', 'tummen', 'oppna'];
  const TAVELGEST = { fore: ['myser', 'blinka', 'nicka'], pagar: ['smacka', 'hakan'], alla: ['skrocka', 'myser'], nagra: ['brynet', 'nicka'], inga: ['suck', 'notan'] };
  let sakerna = null;
  const SAKER = () => (sakerna = sakerna || Object.keys(REP().skrallar.saker).filter((k) => GEST[k]));
  const stor = (t) => t[0].toUpperCase() + t.slice(1);
  const RAKNESAK = 0.8;
  const RAKNEFALSK = 0.2;
  const RAKNAT = 'profeterna.hasse.raknat';
  function annat(vad, lista) {
    if (!H.raknade) {
      try { H.raknade = JSON.parse(localStorage.getItem(RAKNAT)); } catch (e) { /* bara nu */ }
      if (!H.raknade || typeof H.raknade !== 'object') H.raknade = {};
    }
    const x = lott(lista, (r) => r !== H.raknade[vad]);
    H.raknade[vad] = x;
    try { localStorage.setItem(RAKNAT, JSON.stringify(H.raknade)); } catch (e) { /* bara nu */ }
    return x;
  }
  const SKRALL_MS = 5 * 60000;
  let skrallAt = 0;
  let skrallReq = null;
  function skrallfilen() {
    if (skrallReq && Date.now() - skrallAt < SKRALL_MS) return skrallReq;
    skrallAt = Date.now();
    skrallReq = typeof getJSON === 'function' ? getJSON('data/skrallar.json').catch(() => null) : Promise.resolve(null);
    return skrallReq;
  }
  // Gängets omgång på kupongen: dess id, eller tomt när kupongen är en annan (då finns inga skrällar).
  function omgangen() {
    const p = window.Samtal && Samtal.pult ? Samtal.pult.state() : null;
    const r = p ? p.s : typeof TP !== 'undefined' ? TP.round : null;
    return r && r.matcher && r.matcher.length && r.id ? String(r.id) : '';
  }
  // → [{ …ur filen, m: matchen i listan }], tom när han inte ser någon, eller null när de inte är valda än. Bara de
  // som han också tippar: medan hans texter skrivs om kan de vara äldre än valet.
  async function skrallarna(lista) {
    const f = await skrallfilen();
    const id = omgangen();
    let ut = null;
    if (id && f && f.omgang === id && Array.isArray(f.skrallar)) {
      const alla = await Promise.all(f.skrallar.map(async (x) => {
        const m = lista.find((y) => y.id === String(x.id));
        const a = m ? await analysen(m.id) : null;
        const t = a && a.tip ? hansTecken(a) : [];
        return t.includes(x.tecken) && !t.includes(x.favorit) ? { ...x, m } : null;
      }));
      ut = alla.filter(Boolean);
      if (alla.length && !ut.length) ut = null;
    }
    H.skrallar = { id, ut };
    return ut;
  }
  // Hur det går för skrällen: { slut, sitter, res, ord: listan i REP().skrallar }, eller null före avspark och när resultatet är dolt.
  function skrallfacit(x) {
    const f = slutade(x.m) || star(x.m);
    if (!f) return null;
    const utfall = f.star ? (f.h > f.b ? 0 : f.h === f.b ? 1 : 2) : f.utfall;
    const slut = !f.star;
    const sitter = utfall === x.tecken;
    return { slut, sitter, res: `${f.h}–${f.b}`, ord: !slut ? (sitter ? 'leder' : 'vantar') : sitter ? 'gickIn' : utfall === 1 ? 'kryss' : 'sprack' };
  }
  // Raden i listan. Före avspark finns den alltid, så att den inte dyker upp sedan: är de inte valda säger han det.
  function skrallraden(lista) {
    const id = omgangen();
    if (!id) return null;
    const ut = H.skrallar && H.skrallar.id === id ? H.skrallar.ut : null;
    if (!(ut && ut.length) && lista.some((m) => Date.parse(m.avspark) <= Date.now())) return null;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rh-skvag';
    b.textContent = 'Hasses skrällar';
    b.addEventListener('click', (e) => {
      H.listaTopp = $('.rh-lista').scrollTop;
      skrallen(lista, e);
    });
    return b;
  }
  async function skrallen(lista, tryck) {
    const fran = H.fraga;
    vakna();
    const sk = await skrallarna(lista);
    if (H.fraga !== fran) return;
    if (!sk || !sk.length) {
      rad(lott(sk ? REP().skrallar.inga : REP().skrallar.ejKlara));
      if (H.prat) H.prat.nasta = performance.now() + H.prat.gang;
      return;
    }
    const s = $('.rh-samtal');
    H.fraga = {};
    H.fas = 'klar';
    H.prat = null;
    H.sagt = null;
    H.talMal = 0;
    const id = H.skrallar.id;
    const n = sk.length;
    const tal = REP().tal;
    const pct = (x) => `${Math.round(x * 100)}\u00a0%`;
    const odds = (x) => x.odds.toFixed(2).replace('.', ',');
    // (raden över laget: vilken i ordningen, och hur det går)
    const vilken = (x, i, f) => (n === 1 ? (f ? 'Skrällen' : 'Den enda skrällen') : `Skräll nummer ${tal[i + 1]}`) +
      (!f ? '' : f.slut ? (f.sitter ? ' gick in' : ' sprack') : f.sitter ? ' är på väg in' : ' har inte kommit än');
    const om = (x, f) => [`${x.tecken === 0 ? 'hemma' : 'borta'} mot ${lagKort(x.mot)}`, `odds\u00a0${odds(x)}`,
      f ? `${f.slut ? 'slutade' : 'står'}\u00a0${f.res}` : x.folket != null ? `folket\u00a0${pct(x.folket)}` : ''].filter(Boolean).join(' · ');
    const facit = sk.map((x) => skrallfacit(x));
    const borjat = facit.some(Boolean);
    const sprucken = (f) => Boolean(f && f.slut && !f.sitter);
    const bunt = (del) => sk.map((x, i) => `<div${sprucken(facit[i]) ? ' class="fel"' : ''}>${del(x, i, facit[i])}</div>`).join('');
    // Tavlan med alla på en gång, när han har räknat ned: laget och oddset, och sedan matcherna har börjat ställningen
    // eller resultatet. Under dem vad det blir om alla går in, så länge det fortfarande kan bli så.
    const slut = facit.filter((f) => f && f.slut);
    const inne = slut.filter((f) => f.sitter).length;
    const lage = !borjat ? 'fore' : slut.length < n ? 'pagar' : inne === n ? 'alla' : inne ? 'nagra' : 'inga';
    const ganger = `<b>${Math.round(sk.reduce((a, x) => a * x.odds, 1))}\u00a0gånger</b> pengarna`;
    const trippel = slut.length > inne ? '' : lage === 'alla' ? `${n === 2 ? 'Båda' : 'Alla tre'} gick in: ${ganger}.` : `Går ${n === 2 ? 'båda' : 'alla tre'} in är det ${ganger}.`;
    const tavlan = n === 1 ? '' : `<div class="rh-tavla"><h2>${esc(lott(REP().skrallar.tavla[lage]))}</h2>${sk.map((x, i) => {
      const f = facit[i];
      return `<button type="button" class="rh-rad${sprucken(f) ? ' fel' : f && !f.slut ? ' star' : ''}"><i>${i + 1}</i><b>${esc(lagKort(x.lag))}</b><span><span class="rh-vh">${f ? (f.slut ? 'slutade' : 'står') : 'odds'} </span>${f ? f.res : odds(x)}</span></button>`;
    }).join('')}${trippel ? `<p>${trippel}</p>` : ''}</div>`;
    s.innerHTML = `<div class="rh-match rh-bunt">${bunt((x, i, f) => esc(vilken(x, i, f)))}</div>` +
      `<div class="rh-dom rh-bunt vantar">${bunt((x) => esc(lagKort(x.lag)))}</div>` +
      `<div class="rh-text rh-bunt rh-skal">${bunt((x, i, f) => `<p>${esc(om(x, f))}</p>${f ? `<p>${esc(lott(REP().skrallar[f.ord]))}</p>` : ''}${String(x.skal).split(/\n+/).map((t) => `<p>${esc(t)}</p>`).join('')}`)}</div>${tavlan}` +
      `<div class="rh-slut">${n > 1 ? '<button type="button" class="rh-knapp huvud rh-nasta"></button>' : ''}<button type="button" class="rh-knapp${n > 1 ? '' : ' huvud'} rh-alla">Alla matcher</button></div>`;
    const dom = s.querySelector('.rh-dom');
    const text = s.querySelector('.rh-text');
    const nasta = s.querySelector('.rh-nasta');
    const inled = H.vy.querySelector('.rh-inled');
    const siffra = H.vy.querySelector('.rh-siffra');
    // (ett långt lagnamn krymper, som i listan)
    for (const x of [...dom.children, ...s.querySelectorAll('.rh-rad > b')]) if (x.scrollWidth > x.clientWidth) x.style.fontSize = `${(x.clientWidth / x.scrollWidth - 0.01).toFixed(3)}em`;
    // i: skrällen som visas. tavla: alla på en gång. ned: han räknar ned, och knappen går till nästa siffra.
    let i = n - 1;
    let tavla = false;
    let ned = false;
    const visa = () => {
      H.vy.classList.toggle('tavla', tavla);
      for (const b of s.querySelectorAll('.rh-bunt')) [...b.children].forEach((x, j) => x.classList.toggle('nu', j === i && !tavla));
      text.classList.remove('sen');
      text.scrollTop = 0;
      if (!nasta) return;
      nasta.hidden = tavla && borjat;
      nasta.textContent = tavla ? 'Räkna ned igen' : ned && i > 0 ? `Nummer ${tal[i]}` : n === 2 ? 'Båda två' : 'Alla tre';
    };
    // En siffra i nedräkningen: det han säger i mörkret, siffran medan han slår i disken, och laget i det sista
    // slaget. ny: nedräkningen börjar här ('igen' när man bad om den en gång till). H.raknar visar laget direkt
    // (framat: ett klick eller mellanslag, eller knappen).
    const R = REP().skrallar;
    let stil = '';
    let sak = -1;
    const rakna = (j, ny = '') => {
      i = j;
      tavla = false;
      ned = n > 1;
      if (j === 0) H.raknat = id;
      dom.classList.add('vantar');
      visa();
      const fram = () => {
        if (H.raknar !== fram) return;
        H.raknar = null;
        H.slaget = null;
        H.sagt = null;
        H.talMal = 0;
        H.vy.classList.remove('raknar', 'sager');
        dom.classList.remove('vantar');
        text.classList.add('sen');
      };
      H.raknar = fram;
      if (calm()) { fram(); return; }
      // (det han hade kvar att göra efter förra siffran får vara)
      H.ko = H.ko.filter((k) => !k.skrall);
      const sedan = (ms, f) => setTimeout(() => { if (H.raknar === fram) f(); }, ms);
      const staende = () => { const k = H.ko[H.ko.length - 1] || H.klipp; return k ? k.vila : H.T; };
      const visaSiffran = (t) => {
        siffra.textContent = t;
        siffra.className = `rh-siffra ${stil}`;
        H.vy.classList.remove('sager');
        const tand = () => siffra.classList.add('nu');
        H.slaget = () => {
          tand();
          siffra.classList.remove('slag');
          void siffra.offsetWidth;
          siffra.classList.add('slag');
        };
        // (har han något annat i händerna kommer siffran ändå efter en stund)
        sedan(900, tand);
        return () => { if (H.raknar === fram) tand(); };
      };
      // Han säger något, med ljuset på ansiktet, och gör det som hör till; sedan en paus, olika lång.
      const saga = (t, gor, f) => {
        siffra.className = 'rh-siffra';
        H.vy.classList.add('sager');
        let kvar = gor ? 2 : 1;
        const klar = () => { if (--kvar === 0) sedan(350 + Math.random() * 650, f); };
        if (gor) {
          if (GEST.hem && Math.abs(staende() - GEST.hem.vila) > 0.01) spela('hem', { skrall: true });
          spela(gor, { skynda: false, brad: true, skrall: true, sen: klar });
        } else if (H.klipp || H.ko.length) {
          // (det han har i händerna lägger han ifrån sig medan han pratar)
          const v = staende();
          kvar++;
          H.ko.push({ fran: v, till: v, vila: v, brad: true, skrall: true, sen: klar });
        }
        repliker([{ text: t }], { i: inled, rad: true, sen: klar });
      };
      const slaget = () => {
        const tand = visaSiffran(n > 1 ? j + 1 : '');
        const namn = annat(`slag${j + 1}`, RAKNESLAG[n > 1 ? j + 1 : 1]);
        const slag = GEST[namn] ? namn : ettAv('dom', 'slag');
        spela(slag, { vid: [(GEST[slag] ? GEST[slag].dom : 5) - 0.02, fram], forst: tand, brad: true, skrall: true });
        spela(j ? talGest(sk[j].skal) : annat('nojd', NOJD), { skrall: true });
        spela('hem', { skrall: true });
        sedan(4500, fram);
      };
      inled.textContent = '';
      siffra.className = 'rh-siffra';
      H.vy.classList.add('raknar');
      if (ny) {
        stil = n > 1 ? annat('stil', RAKNESTIL) : '';
        // (inför en av de sista gör han något först, men inte inför den första)
        sak = Math.random() < RAKNESAK ? Math.floor(Math.random() * (n - 1)) : -1;
        // (typsnitten till siffrorna hämtas medan han pratar)
        if (document.fonts && document.fonts.load) for (const f of ['400 99px "Mr Dafoe"', '400 99px "Alfa Slab One"']) document.fonts.load(f, '1234').catch(() => {});
        if (n > 1 && GEST.fingret && Math.random() < RAKNEFALSK) {
          // en siffra för mycket: den ramlar ned, och han säger att den inte finns
          const tand = visaSiffran(n + 1);
          const bort = () => {
            sedan(900, () => siffra.classList.add('bort'));
            sedan(1600, () => saga(fyll(annat('falsk', R.falsk), { talet: REP().siffror[n + 1], Talet: stor(REP().siffror[n + 1]), forsta: REP().siffror[n] }), null, slaget));
          };
          spela('fingret', { vid: [GEST.fingret.dom, bort], forst: tand, brad: true, skrall: true });
          return;
        }
        saga(annat('forst', n === 1 ? R.enda : ny === 'igen' ? R.igen : n === 3 && Math.random() < 0.5 ? R.infor[3] : R.forst), null, slaget);
        return;
      }
      if (sak === j) {
        const gor = annat('sak', SAKER());
        saga(annat('saken', R.saker[gor]), gor, slaget);
      } else saga(annat(`infor${j + 1}`, R.infor[j + 1]), null, slaget);
    };
    const alla = (gor = true) => {
      ned = false;
      tavla = true;
      dom.classList.remove('vantar');
      visa();
      if (gor) gest(lott(TAVELGEST[lage]));
    };
    H.vy.classList.add('skrall');
    visa();
    tillKragen();
    // Första gången du frågar räknar han ned, sedan och när matcherna har börjat står tavlan där direkt.
    if (n > 1 && (borjat || H.raknat === id)) alla();
    else if (borjat || H.raknat === id) dom.classList.remove('vantar');
    else rakna(n - 1, 'forst');
    if (nasta) nasta.addEventListener('click', (e) => {
      if (H.vy.classList.contains('raknar')) { framat(); return; }
      if (tavla) rakna(n - 1, 'igen');
      else if (ned && i > 0) rakna(i - 1);
      else {
        const fran = ned ? null : s.querySelectorAll('.rh-rad')[i];
        alla(ned);
        if (!e.detail && fran) fran.focus({ preventScroll: true });
      }
    });
    s.querySelectorAll('.rh-rad').forEach((b, j) => b.addEventListener('click', (e) => {
      i = j;
      tavla = false;
      visa();
      if (!e.detail) nasta.focus({ preventScroll: true });
      gest(talGest(sk[i].skal));
    }));
    s.querySelector('.rh-alla').addEventListener('click', (e) => {
      fraga();
      const l = $('.rh-lista');
      if (!l) return;
      l.scrollTop = H.listaTopp || 0;
      const b = l.querySelector('.rh-skvag');
      if (b && !e.detail) b.focus({ preventScroll: true });
    });
    klick();
    if (!tryck.detail) s.querySelector('.rh-slut > button:not([hidden])').focus({ preventScroll: true });
  }

  // Du pekar ut en match och han frågar tillbaka. Först när du ber om det kommer analysen
  // (svara), så att ett felklick inte visar ett tips. Matchen och det han säger står där de
  // står under analysen. Dina svar står direkt under hans fråga, som har sin plats från
  // början (osynlig tills han säger den), så att de inte flyttar sig.
  function valj(m, lista, klick) {
    const s = $('.rh-samtal');
    const vem = {};
    const r = REP();
    const fragan = lott(r.fragaTillbaka);
    H.fraga = vem;
    H.fas = 'val';
    H.prat = null;
    vakna();
    H.sagt = null;
    H.talMal = 0;
    // (1 X 2 kommer först när du har bett honom om hjälp, i svara)
    s.innerHTML = `<div class="rh-match">${esc(m.namn)}?</div><h2 class="rh-sagt"></h2><p class="rh-fragan"><span class="rh-o">${esc(fragan)}</span></p>` +
      `<div class="rh-svar"><div><button type="button" class="rh-knapp huvud">${esc(lott(r.lar))}</button><button type="button" class="rh-knapp rh-gissa"></button></div></div>`;
    const svar = s.querySelector('.rh-svar');
    const ja = svar.querySelector('.huvud');
    // Knappen bredvid (tillbaka till alla matcher) lottas bland dem som får plats på samma rad
    // (i en smal telefon står de på var sin rad ändå).
    const egen = svar.querySelector('.rh-gissa');
    egen.textContent = lott(r.angra, (t) => {
      egen.textContent = t;
      return egen.offsetTop === ja.offsetTop;
    });
    // ett dubbelklick på raden får inte landa på knappen som nu ligger under pekaren
    const t0 = performance.now();
    svar.addEventListener('click', (e) => {
      if (performance.now() - t0 >= 500) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    ja.addEventListener('click', () => svara(m, lista));
    svar.querySelector('.rh-gissa').addEventListener('click', (e) => gissa(m, e));
    if (!klick.detail) ja.focus({ preventScroll: true });
    analysen(m.id).then((a) => {
      if (H.fraga !== vem) return;
      // (en landskamp: ibland något om landslagen i stället)
      const land = landRader([], m.id);
      rad(lott(land && Math.random() < 0.5 ? land : a ? r.valLasa : r.val), () => {
        if (H.fraga !== vem) return;
        repliker([{ text: fragan }], { i: s.querySelector('.rh-fragan'), rad: true }).tid = performance.now() + 450;
      });
      // och svarar du inte säger han något om det
      H.prat = vantar(r.valVanta, 3, 18000);
    });
  }
  // Du ångrar dig: tillbaka till listan, där du var.
  function gissa(m, e) {
    if (H.kupong && H.kupong.paDisken) H.kupong.borta();
    fraga();
    const l = $('.rh-lista');
    // (har omgången hunnit bli spelad står gänget där i stället)
    if (!l) return;
    l.scrollTop = H.listaTopp || 0;
    rad(lott(REP().gissar));
    if (!e.detail) {
      const b = [...l.children].find((x) => x.dataset.id === m.id);
      if (b) b.focus({ preventScroll: true });
    }
  }

  // Det han säger om matchen: hans text (eller analysen i skrift, om han inte har någon), med
  // helgarderingen först och resultatet sist.
  function hansText(a, res) {
    const egen = a.hasse && a.hasse.stycken;
    const ut = egen ? somRepliker(egen)
      : [a.lead, ...a.paragraphs, a.tip.text].filter(Boolean).map((text) => ({ text: text.replace(/\s*\[\d+(?:\s*[,;]\s*\d+)*\]/g, ''), skrift: true }));
    if (hansTecken(a).length === 3 && egen) ut.unshift({ text: REP().helgardera });
    if (res) ut.push({ text: fyll(lott(REP().resultat), { res }) });
    return ut;
  }

  // Han svarar direkt: domen, hans text och resultatet står på en gång, och sist vad han tycker om
  // det du har på kupongen. Medan man läser slår han domen i disken på ett av sina sätt, och domen
  // står i guld när handen träffar (platsen är hållen från början, så att texten står still). Också
  // när du har bett honom titta igen.
  async function svara(m, lista) {
    const s = $('.rh-samtal');
    const vem = {};
    vakna();
    H.fraga = vem;
    H.prat = null;
    H.sagt = null;
    H.talMal = 0;
    const prog = prognosen(m.id);
    const a = await analysen(m.id);
    if (H.fraga !== vem) return;
    H.fas = 'klar';
    const fylla = K().kan() ? K().rutor(m.id) : '';
    if (!a || !a.tip) {
      s.innerHTML = `<div class="rh-match">${esc(m.namn)}?</div><h2 class="rh-sagt"></h2><div class="rh-text"></div>${fylla}<div class="rh-slut"></div>`;
      rad(lott(REP().ejKlar));
      slutet(m, lista);
      return;
    }
    const signs = hansTecken(a);
    // sist resultatet, och efter det vad han tycker om din kupong (det sparas inte: kupongen ändras)
    const res = resultatet(await prog, signs, a);
    if (H.fraga !== vem) return;
    const texten = hansText(a, res);
    const sagt = { at: skriven(a), st: stycken(texten) };
    if (!(a.hasse && a.hasse.stycken)) texten.unshift({ text: REP().utanRost });
    // (har du inget på raden föreslår han efter det här att fylla i den, under texten)
    const om = omKupongen(m, signs);
    if (om) texten.push({ text: om });
    minnas(lista, m.id, signs, res, sagt);
    const d = domen(signs);
    s.innerHTML = `<div class="rh-match">${esc(m.namn)}?</div><div class="rh-dom vantar${d.length > 7 ? ' lang' : ''}">${esc(d)}</div>` +
      `<div class="rh-text"></div><p class="rh-fragan"></p>${fylla}<div class="rh-slut"></div>`;
    repliker(texten, { i: s.querySelector('.rh-text'), direkt: true }).ruta.scrollTop = 0;
    const dom = s.querySelector('.rh-dom');
    const visa = () => dom.classList.remove('vantar');
    const slag = ettAv('dom', 'slag');
    // (har han något annat i händerna står domen där ändå efter en stund)
    const slaget = new Promise((ok) => {
      spela(slag, { vid: [(GEST[slag] ? GEST[slag].dom : 5) - 0.02, visa], sen: ok });
      setTimeout(visa, 3000);
      setTimeout(ok, 4500);
    });
    slutet(m, lista, signs, slaget);
    // (när svaren står under rutorna: de tar plats)
    tillKragen();
  }

  // En match du redan har frågat om: det han sa står direkt, under domen, som han sa det (också
  // om analysen har skrivits om sedan dess), och sist vad han tycker om din kupong nu. Sedan
  // erbjuder han sig att titta igen, ödmjukt på sitt sätt, och säger till om analysen har skrivits
  // om sedan han sa det. Titta igen ger hela analysen (svara), Alla matcher listan.
  async function tidigare(m, lista, klick) {
    const s = $('.rh-samtal');
    const vem = {};
    const r = REP();
    H.fraga = vem;
    H.fas = 'klar';
    H.prat = null;
    vakna();
    H.sagt = null;
    H.talMal = 0;
    const [tecken = '', res] = String(minns(lista)[m.id] || '').split(' ');
    const signs = KORT.map((k, n) => (tecken.includes(k) ? n : -1)).filter((n) => n >= 0);
    let sagt = las(SAGT, lista)[m.id];
    const a = await analysen(m.id);
    if (H.fraga !== vem) return;
    const nu = a && a.tip ? a : null;
    // (sparat innan han sparade sin text: dagens analys, om den har samma tecken)
    if (!sagt && nu && hansTecken(nu).length === signs.length && hansTecken(nu).every((n) => signs.includes(n))) {
      sagt = { at: skriven(nu), st: stycken(hansText(nu, res)) };
      minnas(lista, m.id, signs, res, sagt);
    }
    const st = sagt ? sagt.st : res ? [fyll(lott(r.resultat), { res })] : [];
    const om = omKupongen(m, signs);
    const d = domen(signs);
    // (erbjudandet har sin plats från början, osynligt tills han säger det, som frågan i valj)
    const nytt = nu && (sagt && sagt.at ? skriven(nu) > sagt.at : !sagt);
    const erbjud = nu ? lott(nytt ? r.erbjudNytt : r.erbjud) : '';
    // (1 X 2 stort, som efter en analys: du kan fylla i eller byta, också mot det han sa)
    const fylla = K().kan();
    s.innerHTML = `<div class="rh-match">${esc(m.namn)}?</div><div class="rh-dom${d.length > 7 ? ' lang' : ''}">${esc(d)}</div>` +
      `<div class="rh-text"></div>${nu ? `<p class="rh-fragan"><span class="rh-o">${esc(erbjud)}</span></p>` : ''}${fylla ? K().rutor(m.id) : ''}` +
      `<div class="rh-slut">${knappar(!!nu)}</div>`;
    // (texten läses från början, också när den inte får plats: i telefonen)
    const ruta = repliker([...st, om].filter(Boolean).map((text) => ({ text })), { i: s.querySelector('.rh-text'), direkt: true }).ruta;
    ruta.scrollTop = 0;
    tillKragen();
    const slut = s.querySelector('.rh-slut');
    kopplaKnappar(slut, m, lista);
    if (fylla) {
      const t = s.querySelector('.rh-tecken');
      // (det han säger om kupongen står där erbjudandet stod, sag)
      K().kopplaRutor(t, m, (sign) => K().vems(t, () => fyllIn(m, lista, sign, null, signs)), signs.map((n) => KORT[n]));
    }
    if (klick && !klick.detail) slut.querySelector('.huvud').focus({ preventScroll: true });
    if (!nu) return;
    repliker([{ text: erbjud }], { i: s.querySelector('.rh-fragan'), rad: true }).tid = performance.now() + 700;
  }

  // Han har sagt sitt. Har du inget på raden föreslår han att fylla i det han har sagt, med hans tecken
  // i guld i rutorna, och du väljer: Fyll i den, ett eget tecken eller Alla matcher. Han tar aldrig
  // kupongen själv. Är förslaget besvarat står Titta igen och Alla matcher som efter en analys.
  // Knapparna står direkt; förslaget säger han när slaget är över (efter).
  function slutet(m, lista, signs = null, efter = null) {
    const s = $('.rh-samtal');
    const vem = H.fraga;
    H.fas = 'klar';
    // har cigarren slocknat tänder han den gärna när han har sagt sitt
    if (!cigarren().tand && Math.random() < 0.5) {
      H.vanaNasta = 'cigarr';
      H.vanaT = Math.min(H.vanaT, performance.now() + 2500 + Math.random() * 4000);
    }
    // tillbaka till vilan efter det han håller på med, om det inte slutar där
    const sist = H.ko.length ? H.ko[H.ko.length - 1] : H.klipp;
    if (Math.abs((sist ? sist.vila : H.T) - GEST.hem.vila) > 0.01) spela('hem');
    const slut = s.querySelector('.rh-slut');
    const ruta = s.querySelector('.rh-text');
    const t = s.querySelector('.rh-tecken');
    const han = (signs || []).map((n) => KORT[n]);
    // (Matchbladet står inte längre under svaren, Tomas 2026-11-19: Hasse ska synas)
    const blad = '';
    const svaren = (fokus = false) => {
      slut.innerHTML = `${knappar(han.length > 0)}${blad}`;
      kopplaKnappar(slut, m, lista);
      if (fokus) slut.querySelector('.huvud').focus({ preventScroll: true });
    };
    // (en äldre rum-hasse-kupong.js i cachen har inget förslag)
    let forslag = Boolean(t && han.length && K().foreslar && REP().fyller.foreslar && K().foreslar(m.id));
    if (forslag) {
      slut.innerHTML = `<button type="button" class="rh-knapp huvud rh-fyll">Fyll i den</button><button type="button" class="rh-knapp rh-alla">Alla matcher</button>${blad}`;
      slut.querySelector('.rh-alla').addEventListener('click', fraga);
      slut.querySelector('.rh-fyll').addEventListener('click', (e) => {
        forslag = false;
        svaren(!e.detail);
        // (och vet kupongen inte vem du är frågar han först)
        K().vems(t, () => {
          if (H.fraga !== vem) return;
          const sagt = lott(han.length > 1 ? REP().fyller.gardera : REP().fyller.skriver[han[0]]);
          // (står det redan något på raden, på kupongen du just valde, säger han vad han tycker om det)
          if (!K().sjalv(m.id, han, { sagt, tok: () => H.fraga === vem })) {
            const om = omKupongen(m, signs);
            if (om) sag(om);
          }
        });
      });
      // (texten ska läsas från början: förslaget rullar den inte till slutet, i telefonen)
      const foresla = () => {
        if (!forslag || H.fraga !== vem) return;
        sag(lott(REP().fyller.foreslar), null, false);
      };
      if (efter) efter.then(foresla);
      else foresla();
    } else svaren();
    if (!t) return;
    K().kopplaRutor(t, m, (sign) => {
      // väljer du själv är förslaget besvarat
      if (forslag) { forslag = false; svaren(); }
      K().vems(t, () => fyllIn(m, lista, sign, null, signs));
    }, han);
  }
  // Du väljer ett tecken: han tar kupongen (om han inte redan har den) och skriver det. Har han sagt något
  // annat i analysen (dom) svarar han på det.
  function fyllIn(m, lista, sign, sen = null, dom = null) {
    const r = REP().fyller;
    const vem = H.fraga;
    const f = minns(lista)[m.id];
    const hans = dom ? dom.map((n) => KORT[n]) : f ? f.split(' ')[0].replace(/[^1X2]/g, '').split('') : null;
    const sagt = hans ? lott(hans.includes(sign) ? r.medhall : r.emot) : lott(r.skriver[sign]);
    K().valt(m.id, sign, { sagt, suddat: lott(r.suddar), tok: () => H.fraga === vem, sen });
  }
  // Svaren när han har sagt sitt: Titta igen (hela analysen en gång till) först, där den finns,
  // och Alla matcher (listan) bredvid. Står Alla matcher ensam är det den man väntar på.
  const knappar = (igen) => (igen ? '<button type="button" class="rh-knapp huvud rh-igen">Titta igen</button>' : '') +
    `<button type="button" class="rh-knapp${igen ? '' : ' huvud'} rh-alla">Alla matcher</button>`;
  function kopplaKnappar(slut, m, lista) {
    const igen = slut.querySelector('.rh-igen');
    if (igen) igen.addEventListener('click', () => svara(m, lista));
    slut.querySelector('.rh-alla').addEventListener('click', fraga);
  }
  // Det han säger om kupongen: överst, på raden direkt ovanför svaren när den syns (en match du
  // redan har frågat om: där han erbjöd sig att titta igen; efter en analys: under texten), eller
  // sist i texten (i telefonen), som rullas fram dit om inte rulla är false.
  function sag(text, sen = null, rulla = true) {
    const r = $('.rh-sagt');
    const f = $('.rh-samtal .rh-fragan');
    const tx = $('.rh-text');
    if (r) rad(text, sen);
    else if (f && f.offsetParent) repliker([{ text }], { i: f, sen, rad: true });
    else if (tx) {
      if (rulla) tx.scrollTop = tx.scrollHeight;
      repliker([{ text }], { i: tx, sen, direkt: calm() });
    }
  }
  // Din kupong hos honom (rum-hasse-kupong.js)
  function K() {
    if (!H.kupong) H.kupong = window.RumHasseKupong({ H, $, calm, spela, sag, lott, REP, ljud: hands, pulten: () => pultPapper(true) });
    return H.kupong;
  }

  // Ett klick på bilden, utanför samtalet, går härifrån (som Esc), och under en match går ett
  // klick i samtalet framåt.
  function klick() {
    if (H.klickar) return;
    H.klickar = true;
    H.vy.addEventListener('click', (e) => {
      // kupongen i handen: ett klick tar den med sig
      if (H.kupong && H.kupong.klickUtanfor(e)) { e.stopImmediatePropagation(); return; }
      if (H.fas === 'fraga' || e.target.closest('a, button, .rh-kupong') || !e.target.closest('.rh-samtal')) return;
      e.stopImmediatePropagation();
      framat();
    }, true);
    document.addEventListener('keydown', (e) => {
      if (!H.on || H.fas === 'fraga' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (![' ', 'Enter', 'ArrowRight'].includes(e.key) || (document.activeElement && document.activeElement.closest('a, button'))) return;
      e.preventDefault();
      framat();
    }, true);
  }

  // tobaksaffären byggs när den visas första gången
  function vanta() {
    const r = document.getElementById('rum-section');
    if (r) { mount(r); return; }
    const o = new MutationObserver(() => {
      const x = document.getElementById('rum-section');
      if (x) { o.disconnect(); mount(x); }
    });
    o.observe(document.querySelector('main') || document.body, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vanta);
  else vanta();

  // (för bilder, som ?rum-hasse-klipp: prova('lasa3', 4.2) står still 4,2 s in i klippet, prova(null) slutar)
  const prova = (namn, t = null, hg = false) => { H.prov = namn && GEST[namn] ? { namn, t, hg } : null; H.klipp = null; if (!H.prov) H.T = 0; };
  return { oppna, stang, repliker, framat, hoppa, prova, gester: GEST };
})();
