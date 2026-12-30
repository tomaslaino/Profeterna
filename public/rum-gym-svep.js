// Att se sig om i gymmet (rum-gym.js) när fönstret är högre än det är brett, som telefonen: rummet är lika stort som i
// datorn, och man sveper åt sidorna. Kameran står kvar och vrids, så bilden av rummet (rum-gym-lokal.js) stämmer hela
// vägen. Fingret håller i det man tog i, släpper man i farten glider det vidare, och vid väggarna tar det mjukt emot.
//
//   svepet(el, o) → { v, mal, grans(), satt(v), till(v, w), stanna(), inom(), steg(d), ut() }
//     o.falt()    halva bredden man ser, som tangens av vinkeln
//     o.grans()   hur långt åt sidan det går att vrida (0: inte alls)
//     o.fritt()   om det går att svepa just nu
//     o.vrid()    kameran har vridits
//     o.framme()  den står stilla igen: knapparna läggs om. Så länge den rör sig är ett tryck bara ett stopp
//     o.stilla    utan rörelse: följer fingret, men glider inte
//     v           vinkeln nu, i radianer (+ åt höger); mal: dit den är på väg

const TAU = 0.325; // så fort farten avtar, i sekunder
const TRO = { mouse: 5, touch: 9 }; // så långt innan det är ett svep och inte ett tryck, i bildpunkter
const MINNE = 90; // farten i släppet räknas ur de sista millisekunderna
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
      ned.drar = drog = true; ned.fran = S.v + vinkel(e.clientX);
      try { el.setPointerCapture(ned.id); } catch { /* fingret hann släppa */ }
    }
    S.v = mot(ned.fran - vinkel(e.clientX)); nytt = true;
    ned.spar.push([e.timeStamp, S.v]); while (ned.spar.length > 2 && e.timeStamp - ned.spar[0][0] > MINNE) ned.spar.shift();
    if (o.stilla) o.vrid();
  }
  function upp(e) {
    if (!ned || e.pointerId !== ned.id) return;
    const { drar, spar } = ned; ned = null; if (!drar) return;
    const a = spar[0]; const b = spar[spar.length - 1]; const ms = b[0] - a[0];
    S.g = e.type === 'pointerup' && ms > 8 && e.timeStamp - b[0] < 60 ? kl(((b[1] - a[1]) / ms) * 1000, -3, 3) : 0;
    if (o.stilla) { S.v = kl(S.v, -grans(), grans()); o.vrid(); framme(); } else if (!S.g && Math.abs(S.v) <= grans()) framme();
  }
  // (klicket efter ett svep är inget tryck på det som råkar vara under fingret)
  const klick = (e) => { if (drog && e.detail) { drog = false; e.stopImmediatePropagation(); e.preventDefault(); } };
  const LYSSNA = [['pointerdown', ner], ['pointermove', flytta], ['pointerup', upp], ['pointercancel', upp], ['click', klick]];
  for (const [n, f] of LYSSNA) el.addEventListener(n, f, true);

  return {
    grans,
    get v() { return S.v; }, get mal() { return S.mal == null ? S.v : S.mal; },
    satt(v) { S.v = v; S.g = 0; S.mal = null; },
    till(v, w = 3) { const G = grans(); v = kl(v, -G, G); if (o.stilla) { S.v = v; o.vrid(); framme(); return; } if (ned && ned.drar) return; S.mal = v; S.w = w; },
    stanna() { ned = null; S.g = 0; S.mal = null; const G = grans(); S.v = kl(S.v, -G, G); },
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
