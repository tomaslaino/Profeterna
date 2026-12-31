// Att se sig om i gymmet (rum-gym.js): rummet är bredare än fönstret, i telefonen mycket och i datorn en bit på var sida.
// Man drar det åt sidorna med fingret eller musen, rullar med styrplattan eller hjulet, eller trycker på pilarna.
// Kameran står kvar och vrids, så bilden av rummet (rum-gym-lokal.js) stämmer hela vägen. Fingret (eller musen) håller i
// det man tog i, släpper man i farten glider det vidare, och vid väggarna tar det mjukt emot.
//
//   svepet(el, o) → { v, mal, grans(), satt(v), till(v, w), titta(n), stanna(), inom(), steg(d), ut() }
//     titta(n)    ett tryck på en pil: en bit åt höger (1) eller vänster (-1). Hålls den nere fortsätter det
//     o.falt()    halva bredden man ser, som tangens av vinkeln
//     o.grans()   hur långt åt sidan det går att vrida (0: inte alls)
//     o.fritt()   om det går att svepa just nu
//     o.vrid()    kameran har vridits
//     o.framme()  den står stilla igen: knapparna läggs om. Så länge den rör sig är ett tryck bara ett stopp
//     o.tag(ja)   man har tagit tag i rummet, eller släppt det
//     o.stilla    utan rörelse: följer fingret, men glider inte
//     v           vinkeln nu, i radianer (+ åt höger); mal: dit den är på väg

const TAU = 0.325; // så fort farten avtar, i sekunder
const TRO = { mouse: 5, touch: 9 }; // så långt innan det är ett svep och inte ett tryck, i bildpunkter
const MINNE = 90; // farten i släppet räknas ur de sista millisekunderna
const PIL = 0.07; // så långt ett tryck på en pil vrider, i radianer
const RAD = 32; // en rad på hjulet, i bildpunkter (webbläsare som räknar i rader)
const kl = (x, a, b) => Math.min(b, Math.max(a, x));

export function svepet(el, o) {
  const S = { v: 0, g: 0, mal: null, w: 3 };
  let ned = null; let nytt = false; let drog = false;
  const grans = () => o.grans();
  const vinkel = (x) => { const b = el.getBoundingClientRect(); return Math.atan((((x - b.left) / b.width) * 2 - 1) * o.falt()); };
  // förbi väggen följer den med allt trögare
  const mot = (v) => { const G = grans(); const ut = Math.abs(v) - G; return ut <= 0 ? v : Math.sign(v) * (G + 0.1 * (1 - Math.exp(-ut / 0.25))); };
  const ror = () => S.mal != null || Math.abs(S.g) > 0.12 || Math.abs(S.v) > grans() + 0.004;

  // En fjäder utan sväng mot m, med farten den har (g)
  function dra(m, w, d) { const e = S.v - m; const a = S.g + w * e; const k = Math.exp(-w * d); S.v = m + (e + a * d) * k; S.g = (S.g - w * a * d) * k; }
  function framme() { S.g = 0; S.mal = null; o.framme(); }

  function ner(e) {
    drog = false;
    if (!e.isPrimary || e.button || !o.fritt() || !grans()) return;
    const fart = S.mal == null && ror(); const gled = S.mal != null || S.g;
    S.g = 0; S.mal = null; ned = { id: e.pointerId, typ: e.pointerType, x: e.clientX, y: e.clientY, drar: false, spar: [] };
    if (fart) drog = true;
    if (gled) o.framme();
  }
  function flytta(e) {
    if (!ned || e.pointerId !== ned.id) return;
    if (!ned.drar) {
      const dx = Math.abs(e.clientX - ned.x); const dy = Math.abs(e.clientY - ned.y); if (dx < (TRO[ned.typ] || TRO.touch) || dx < dy) return;
      ned.drar = drog = true; ned.fran = S.v + vinkel(e.clientX); o.tag(true);
      try { el.setPointerCapture(ned.id); } catch { /* fingret hann släppa */ }
    }
    S.v = mot(ned.fran - vinkel(e.clientX)); nytt = true;
    ned.spar.push([e.timeStamp, S.v]); while (ned.spar.length > 2 && e.timeStamp - ned.spar[0][0] > MINNE) ned.spar.shift();
    if (o.stilla) o.vrid();
  }
  function upp(e) {
    if (!ned || e.pointerId !== ned.id) return;
    const { drar, spar } = ned; ned = null; if (!drar) return;
    o.tag(false);
    const a = spar[0]; const b = spar[spar.length - 1]; const ms = b[0] - a[0];
    S.g = e.type === 'pointerup' && ms > 8 && e.timeStamp - b[0] < 60 ? kl(((b[1] - a[1]) / ms) * 1000, -3, 3) : 0;
    if (o.stilla) { S.v = kl(S.v, -grans(), grans()); o.vrid(); framme(); } else if (!S.g && Math.abs(S.v) <= grans()) framme();
  }
  // (klicket efter ett svep är inget tryck på det som råkar vara under fingret)
  const klick = (e) => { if (drog && e.detail) { drog = false; e.stopImmediatePropagation(); e.preventDefault(); } };
  function till(v, w = 3) { const G = grans(); v = kl(v, -G, G); if (o.stilla) { S.v = v; o.vrid(); framme(); return; } if (ned && ned.drar) return; S.mal = v; S.w = w; }
  // Två fingrar på styrplattan, eller hjulet (nedåt: åt höger). Rummet följer tätt efter, och utrullningen är styrplattans
  // egen. Webbläsaren får inget: två fingrar åt sidan hade annars gått bakåt, ut ur gymmet.
  function hjul(e) {
    if (e.ctrlKey) return; // (två fingrar isär: webbläsarens förstoring)
    e.preventDefault(); if (!o.fritt() || !grans() || (ned && ned.drar)) return;
    const l = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? RAD : 1); if (!l) return;
    till((S.mal == null ? S.v : S.mal) + (l / el.clientWidth) * 2 * o.falt(), 18);
  }
  const LYSSNA = [['pointerdown', ner], ['pointermove', flytta], ['pointerup', upp], ['pointercancel', upp], ['click', klick], ['wheel', hjul]];
  for (const [n, f] of LYSSNA) el.addEventListener(n, f, { capture: true, passive: false });

  return {
    grans, till,
    get v() { return S.v; }, get mal() { return S.mal == null ? S.v : S.mal; },
    satt(v) { S.v = v; S.g = 0; S.mal = null; },
    titta(n) { if (o.fritt() && grans()) till((S.mal == null ? S.v : S.mal) + n * PIL, 9); },
    stanna() { if (ned && ned.drar) o.tag(false); ned = null; S.g = 0; S.mal = null; const G = grans(); S.v = kl(S.v, -G, G); },
    // (fönstret har en ny storlek)
    inom() { const G = grans(); S.v = kl(S.v, -G, G); if (S.mal != null) S.mal = kl(S.mal, -G, G); },
    steg(d) {
      if (ned && ned.drar) { if (nytt) o.vrid(); nytt = false; return; }
      const G = grans();
      if (S.mal != null) { dra(S.mal, S.w, d); if (Math.abs(S.v - S.mal) < 0.0004 && Math.abs(S.g) < 0.002) { S.v = S.mal; framme(); } } else if (Math.abs(S.v) > G) { const m = Math.sign(S.v) * G; dra(m, 12, d); if (Math.abs(S.v - m) < 0.0004 && Math.abs(S.g) < 0.004) { S.v = m; framme(); } } else if (S.g) { const k = Math.exp(-d / TAU); S.v += S.g * TAU * (1 - k); S.g *= k; if (Math.abs(S.g) < 0.004) framme(); } else return;
      o.vrid();
    },
    ut() { for (const [n, f] of LYSSNA) el.removeEventListener(n, f, true); },
  };
}
