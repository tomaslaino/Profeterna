// Det som händer i tobaksaffären på själva högtidsdagen (2027-01-01, användarens val: festbordet, besöket och
// klockslaget, alla tre). Kläderna (rum-fest.js) och pyntet (rum-pynt.js) gäller i dagar eller veckor; det här
// gäller dagen, och det som händer har ett klockslag:
//
//   lucia        13 december: lussekatter och glögg på bordet från morgonen, luciatåget utanför dörren klockan sju
//                (och igen på kvällen), och gänget som sjunger med
//   julafton     julbordet från tolv, tv:n klockan tre, och tomten som knackar på från fyra
//   nyår         nyårsbordet från sex, nedräkningen och tolvslaget med raketerna i fönstret; gänget är vaket till
//                halv två, och grannarna kommer förbi med tomtebloss
//   skärtorsdag  påskkärringarna knackar på mellan tre och halv sju
//   påskafton    ägg och godis på bordet från tolv, och äggpickning från ett
//   midsommar    midsommarafton: sill, potatis och jordgubbstårta från tolv, och små grodorna från tre
//   kräftor      kräftpremiären och fredagar och lördagar i augusti: kräftfatet från sex och snapsvisan från åtta
//   studenten    vardagar i början av juni: studenterna utanför dörren på eftermiddagen
//
// Maten tar slut under kvällen (steg 0–4). Den som kommer in mitt i får se dagens stund strax efter (sen), så att
// man inte måste träffa minuten; tolvslaget är det enda som bara kommer en gång.
//
// bord(v) → { namn, steg, ar } eller null, vaken(v) → gänget sover inte än, tant(v) → ljuset är tänt,
// raketer(v) → 0–1 hur mycket som smäller, dagens(v) → dagens namn
// mount(o) → kör programmet: o = { nu() → Vader.nu(), stund(namn, sen), besok(namn), pa() → rummet syns }
// För bilder: ?rum-bord=pask:2 (steget), ?rum-stund=grodor@3 och ?rum-besok=tomten@5 (sekunder in).
window.RumStunder = (() => {
  const q = new URLSearchParams(location.search);
  const dagNr = (Y, m, d) => Math.round(Date.UTC(Y, m - 1, d) / 864e5);
  const veckodag = (Y, m, d) => new Date(Date.UTC(Y, m - 1, d)).getUTCDay();
  // påskdagen (Gauss/Meeus), som i rum-fika.js
  function pask(Y) {
    const a = Y % 19; const b = Math.floor(Y / 100); const c = Y % 100; const d = Math.floor(b / 4); const e = b % 4;
    const f = Math.floor((b + 8) / 25); const g = Math.floor((b - f + 1) / 3); const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4); const k = c % 4; const l = (32 + 2 * e + 2 * i - h - k) % 7; const m = Math.floor((a + 11 * h + 22 * l) / 451);
    return dagNr(Y, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
  }
  // midsommarafton (fredagen 19–25 juni) och kräftpremiären (andra onsdagen i augusti), som i rum-pynt.js
  const midsommarafton = (Y) => dagNr(Y, 6, 19 + ((12 - veckodag(Y, 6, 19)) % 7));
  const kraftpremiar = (Y) => dagNr(Y, 8, 1 + ((10 - veckodag(Y, 8, 1)) % 7) + 7);

  function dagens(v) {
    if (!v || !v.ar) return null;
    const { ar: Y, manad: m, dag: d } = v;
    const nu = dagNr(Y, m, d);
    const vd = veckodag(Y, m, d);
    if (m === 12 && d === 13) return 'lucia';
    if (m === 12 && d === 24) return 'julafton';
    if (m === 12 && d === 31) return 'nyarsafton';
    if (m === 1 && d === 1) return 'nyarsnatt';
    const p = nu - pask(Y);
    if (p === -3) return 'skartorsdag';
    if (p === -1) return 'paskafton';
    if (nu === midsommarafton(Y)) return 'midsommarafton';
    if (m === 8 && (nu === kraftpremiar(Y) || (nu > kraftpremiar(Y) && (vd === 5 || vd === 6)))) return 'kraftor';
    if (m === 6 && d >= 2 && d <= 12 && vd >= 1 && vd <= 5) return 'studenten';
    return null;
  }

  const min = (v) => v.timme * 60 + (v.minut || 0);
  // Bordet: från och till (minuter på dygnet). Steget går från 0 till 4 medan tiden går.
  const BORD = {
    lucia: ['lucia', 390, 1080],
    julafton: ['jul', 720, 1350],
    nyarsafton: ['nyar', 1080, 1530],
    nyarsnatt: ['nyar', -360, 90],
    paskafton: ['pask', 720, 1350],
    midsommarafton: ['midsommar', 720, 1350],
    kraftor: ['kraftor', 1080, 1350],
  };
  function bord(v) {
    const f = q.get('rum-bord');
    if (f != null) {
      const [namn, s] = f.split(':');
      return Object.values(BORD).some((b) => b[0] === namn) ? { namn, steg: Math.max(0, Math.min(4, Number(s) || 0)), ar: v && v.ar ? v.ar + (v.manad > 6 ? 1 : 0) : 2027 } : null;
    }
    const b = BORD[dagens(v)];
    if (!b) return null;
    const m = min(v);
    if (m < b[1] || m >= b[2]) return null;
    return { namn: b[0], steg: Math.min(4, Math.floor((5 * (m - b[1])) / (b[2] - b[1]))), ar: v.manad > 6 ? v.ar + 1 : v.ar };
  }

  // Nyårsnatten: vakna och med ljuset tänt till halv två (rum-folk.js)
  function vaken(v) {
    const d = dagens(v);
    return (d === 'nyarsafton' && min(v) >= 1080) || (d === 'nyarsnatt' && min(v) < 90);
  }
  // Raketerna i fönstret: några på kvällen, allt vid tolvslaget, och sedan allt glesare till halv två
  function raketer(v) {
    const f = q.get('rum-raketer');
    if (f != null) return Math.max(0, Math.min(1, Number(f) || 0));
    const d = dagens(v);
    const m = v ? min(v) : 0;
    if (d === 'nyarsafton' && m >= 1080) return m >= 1438 ? 0.3 : 0.1;
    if (d === 'nyarsnatt' && m < 90) return m < 12 ? 1 : Math.max(0.08, 1 - (m - 12) / 50);
    return 0;
  }

  // Programmet: [sekund på dygnet, sort, namn]. var: [från, till, var n:te minut] i timmar.
  const hel = (fran, till, steg, sort, namn) => { const ut = []; for (let m = fran * 60; m <= till * 60; m += steg) ut.push([m * 60, sort, namn]); return ut; };
  const PROGRAM = {
    lucia: [...hel(7, 9, 30, 'besok', 'lucia'), ...hel(17, 19, 30, 'besok', 'lucia')],
    julafton: [[15 * 3600, 'stund', 'tretiden'], ...hel(16, 20, 30, 'besok', 'tomten')],
    nyarsafton: [[20 * 3600, 'stund', 'skal'], [22 * 3600, 'stund', 'skal'], [86400 - 16, 'stund', 'nedrakning']],
    nyarsnatt: [[0, 'stund', 'tolvslaget'], [300, 'besok', 'grannarna'], [1500, 'besok', 'grannarna'], [3000, 'besok', 'grannarna']],
    skartorsdag: hel(15, 18.5, 15, 'besok', 'pask'),
    paskafton: hel(13, 20, 20, 'stund', 'aggpick'),
    midsommarafton: hel(15, 21, 20, 'stund', 'grodor'),
    kraftor: hel(20, 22, 15, 'stund', 'snapsvisa'),
    studenten: hel(13, 16.5, 30, 'besok', 'studenter'),
  };
  // (så länge efter klockslaget går det bra att börja, om sidan var dold just då)
  const SLACK = 20;
  // (den som kommer in mitt i får se dagens stund efter så här många sekunder)
  const SEN = 18;

  function mount(o) {
    let tid = 0;
    let gjort = null;
    let sett = '';
    let inne = -1;
    const sek = (v, ms) => min(v) * 60 + ((ms / 1000) % 60);
    // (sen: så många sekunder efter klockslaget det blev, för nedräkningen)
    const gor = (x, dag, sen = 0) => { sett = dag; o[x[1]](x[2], sen); };
    function koll() {
      const v = o.nu();
      const dag = dagens(v);
      const P = PROGRAM[dag];
      // (inget att göra i dag: nästa titt om en halv minut)
      clearTimeout(tid);
      if (!P) { tid = setTimeout(koll, 30000); return; }
      const s = sek(v, v.t);
      if (o.pa()) {
        if (inne < 0) inne = s;
        let i = -1;
        P.forEach((x, j) => { if (s >= x[0] && s < x[0] + SLACK) i = j; });
        const nyckel = `${dag}${i}`;
        if (i >= 0 && gjort !== nyckel) {
          gjort = nyckel;
          gor(P[i], dag, s - P[i][0]);
        } else if (sett !== dag && s - inne >= SEN && i < 0) {
          // mitt i: den senaste av dagens återkommande stunder, om nästa inte är strax
          const fore = P.filter((x) => x[0] <= s).pop();
          const efter = P.find((x) => x[0] > s);
          const igen = fore && P.filter((x) => x[2] === fore[2]).length > 2 && s - fore[0] < 3600;
          if (igen && (!efter || efter[0] - s > 90)) gor(fore, dag);
        }
      } else inne = -1;
      tid = setTimeout(koll, 1000);
    }
    koll();
    return () => clearTimeout(tid);
  }

  return { dagens, bord, vaken, raketer, mount, PROGRAM };
})();
