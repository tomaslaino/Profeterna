// Svepen i handen (2026-12-29, "smidigare/snabbare och grafiskt snyggt"): mellan matcherna på matchbladet
// (rum-matchblad.js, upp och ner) och till tidningen och datorn (sidorna i rum.js, åt sidan). Båda rör sig
// likadant, och här är det de har gemensamt: fjädern som för fram det man släppt, och styrplattan och hjulet.
//
//   fjader(x0, fart)  vägen från x0 till 0 med farten man släppte i (bildpunkter per millisekund) → { ms: hur
//                     länge, nara: när det syns att den är framme, prov: läget var sextiondels sekund, at(t) }.
//                     Kritiskt dämpad: den bromsar mjukt och går aldrig förbi. Läget går att räkna ut när som
//                     helst (at), så ett nytt svep tar vid där det förra är i stället för att vänta på det.
//   hjul(o)           lyssnaren för wheel. Det som sveps följer två fingrar från den första rörelsen, och efter
//                     grans bildpunkter glider det vidare av sig självt: ett steg per svep.
//     o.matt(e)       { l: vägen längs svepet, t: tvärs }, eller null när det inte gäller nu
//     o.borja(e, n)   svepet börjar åt hållet n; falskt: händelserna är någon annans (sidan rullar)
//     o.finns(n)      om det finns något åt det hållet
//     o.dra(s)        vägen hittills, o.slapp(n, fart) släpp: n steg (-1, 0, 1)

window.RumSvep = (() => {
  const STYVHET = 0.022; // per millisekund
  const RUTA = 1000 / 60;

  function fjader(x0, fart = 0) {
    // (går farten mot målet får den vara så hög som fjädern klarar utan att gå förbi)
    const s = x0 < 0 ? -1 : 1;
    const a = Math.abs(x0);
    const v = Math.max(-STYVHET * a, Math.min(0.6, fart * s));
    const at = (t) => s * (a + (v + STYVHET * a) * t) * Math.exp(-STYVHET * t);
    const prov = [x0];
    let nara = 0;
    while (prov.length < 48) {
      const x = at(prov.length * RUTA);
      if (Math.abs(x) < 0.4) break;
      if (Math.abs(x) > 7) nara = prov.length * RUTA;
      prov.push(x);
    }
    prov.push(0);
    const ms = (prov.length - 1) * RUTA;
    return { ms, nara: Math.min(ms, nara + RUTA), prov, at: (t) => (t >= ms ? 0 : at(Math.max(0, t))) };
  }

  // Bara ett svep åt gången: den som har börjat får händelserna tills de tar slut.
  let agare = null;
  let agareT = 0;
  const PAUS = 140;

  function hjul({ matt, borja, finns, dra, slapp, grans = 44 }) {
    const H = { t: 0, lage: '', s: 0, tog: 0, hall: 0, topp: 0, min: 0, ebb: false, mot: 0, vila: 0 };
    const ny = () => Object.assign(H, { lage: '', s: 0, tog: 0, topp: 0, ebb: false, mot: 0 });
    return (e) => {
      const m = matt(e);
      if (!m) return;
      if (agare && agare !== H && e.timeStamp - agareT < PAUS) {
        // (det andra svepets utrullning ska inte rulla något här)
        if (agare.lage !== 'annat' && e.cancelable) e.preventDefault();
        return;
      }
      const glapp = e.timeStamp - H.t;
      if (glapp > PAUS && H.lage !== 'foljer') ny();
      H.t = e.timeStamp;
      // farten i bildpunkter per millisekund: flera händelser kan komma ihopslagna, med längre tid emellan
      const fart = m.l / Math.max(8, Math.min(50, glapp));
      // (hur starkt rullet är nu: det minsta av det händelsen säger och farten, så att varken händelser som kommer
      // ihopslagna eller tätt efter en paus ser ut som ett nytt svep)
      const nu = Math.min(Math.abs(m.l), Math.abs(fart) * 16);
      if (H.lage === 'slappt') {
        // Rullen efter svepet räknas inte. Ökar den igen när den har ebbat ut, eller vänder den, är det ett nytt svep.
        agareT = e.timeStamp;
        H.topp = Math.max(H.topp, nu);
        if (!H.ebb && nu < H.topp * 0.45) Object.assign(H, { ebb: true, min: nu });
        H.min = Math.min(H.min, nu);
        // Vändningen gäller från första stund, och det av den som redan har kommit räknas med. (Fingrar som lyfts kan
        // ge någon bildpunkt åt fel håll.)
        const mot = Math.sign(m.l) !== H.hall && Math.abs(m.l) > Math.abs(m.t);
        H.mot = mot ? H.mot + m.l : 0;
        if (Math.abs(H.mot) > 12) {
          const s = H.mot - m.l;
          ny();
          H.s = s;
        } else if (!mot && e.timeStamp - H.tog > 130 && H.ebb && nu > H.min * 2 + 9) ny();
        else {
          if (e.cancelable) e.preventDefault();
          return;
        }
      }
      if (!H.lage) {
        if (Math.abs(m.l) <= Math.abs(m.t) || !m.l) return;
        H.lage = borja(e, Math.sign(m.l)) ? 'foljer' : 'annat';
        agare = H;
      }
      agareT = e.timeStamp;
      if (H.lage === 'annat') return;
      if (e.cancelable) e.preventDefault();
      H.s += m.l;
      clearTimeout(H.vila);
      const n = Math.sign(H.s);
      const kan = n !== 0 && finns(n);
      if (Math.abs(H.s) >= (kan ? grans : 160)) {
        Object.assign(H, { lage: 'slappt', tog: e.timeStamp, hall: n, topp: nu, ebb: false });
        slapp(kan ? n : 0, fart);
        return;
      }
      dra(H.s);
      // (fingrarna stannade eller lyftes innan det blev ett steg)
      H.vila = setTimeout(() => {
        ny();
        slapp(0, 0);
      }, 110);
    };
  }

  // Det som inte syns i rörelsen görs när den har kommit i gång på grafikkortet, så att den inte får vänta.
  function efter(f) {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(f)));
  }
  // … och det som inte har bråttom när inget annat händer: inte medan någon rör vid skärmen eller styrplattan, för då
  // skulle nästa svep få vänta på det. (Tas det fingret höll i bort kommer inget touchend, därav gränsen.) → avbryt()
  let finger = 0;
  let senast = -1e4;
  const rort = (e) => {
    if (e.touches) finger = e.touches.length;
    senast = performance.now();
  };
  for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'wheel']) addEventListener(t, rort, { passive: true, capture: true });
  const upptagen = () => performance.now() - senast < (finger ? 700 : 180);
  function ledig(f) {
    let id = 0;
    let av = clearTimeout;
    const vanta = () => {
      if (window.requestIdleCallback) [id, av] = [requestIdleCallback(prova, { timeout: 500 }), cancelIdleCallback];
      else [id, av] = [setTimeout(prova, 40), clearTimeout];
    };
    function prova() {
      if (upptagen()) [id, av] = [setTimeout(vanta, 120), clearTimeout];
      else f();
    }
    vanta();
    return () => av.call(window, id);
  }

  return { fjader, hjul, efter, ledig };
})();
