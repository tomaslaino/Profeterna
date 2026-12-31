// Framme vid krittavlan i gymmet (rum-gym.js): var och en stryker sina egna streck, utan att figuren behöver gå till mattan.
//
// Ett streck är tio armhävningar. Ett tryck på ett streck stryker det och alla före det, ett tryck till på det sista strukna
// tar tillbaka det, och drar man längs raden följer kritan fingret. Det som ändras sparas när man släpper. Bara det som är gjort sedan den senaste
// omgången går att ta tillbaka: resten är borta från tavlan.
//
//   tavlanara(o) → { K, in(), ut(), lagg(), storlek(W, H), drar(), lamna() }
//     o: { el, MATT, L: rummet (L.tavla), SK: skulden (SK.data), NAMN, framme(): är kameran framme, rita(): tavlan ritas om,
//          tryckt(): ett ljud, andrat(k, n): n tior till för k (minus: tillbaka) }
//     K: vyn, för kameran i rum-gym.js (tg() halva höjden som tangens)
import { TAVLAN } from './rum-gym-lokal.js';

export const MEST = 40; // så många tior per omgång minns tjänsten (worker/skulden.mjs)
const FINGER = 22; // så långt utanför strecken tar ett finger, i bildpunkter
const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function tavlanara({ el, MATT, L, SK, NAMN, framme, rita, tryckt, andrat }) {
  const T = MATT.tavla; const [TW] = L.tavla.matt; let W = 1; let H = 1;
  const tg = () => Math.max(TAVLAN.h / 2, (TAVLAN.w / 2) * (H / W)) / TAVLAN.D;
  // tavlans egna mått till bildpunkter och tillbaka (kritan ligger tio cm ut från väggen)
  const skala = () => (H / (2 * tg() * (TAVLAN.D - 10))) * (T.w / TW);
  const px = (x) => W / 2 + (x - TW / 2) * skala(); const py = (y) => H / 2 + (y - L.tavla.matt[1] / 2) * skala() - TAVLAN.ner * skala() * (TW / T.w);
  const fran = (e) => TW / 2 + (e.clientX - el.getBoundingClientRect().left - W / 2) / skala();

  const d = document.createElement('div'); d.className = 'gym-tavla'; d.hidden = true;
  // (ytan under: ett tryck bredvid strecken går inte härifrån)
  const yta = document.createElement('div'); yta.className = 'yta'; d.append(yta);
  d.addEventListener('click', (e) => e.stopPropagation());

  // hand: den som drar just nu. g0, k0: gjort och kvar när fingret sattes ner, s0: så många strukna som syntes då, j: strecket under fingret.
  let hand = null;
  const satt = (k, g, tot) => { const x = SK.data[k]; const ny = kl(g, 0, Math.min(tot, Math.max(MEST, x.gjort))); if (ny === x.gjort) return; SK.data.tior += ny - x.gjort; x.gjort = ny; x.kvar = tot - ny; rita(); };
  const vilket = (S, x) => Math.floor((x - S.x0) / S.steg + 0.5);
  const rader = Object.keys(NAMN).map((k) => {
    const b = document.createElement('div'); b.className = 'strecken'; b.tabIndex = 0; b.setAttribute('role', 'slider'); b.setAttribute('aria-label', `${NAMN[k]}: gjorda armhävningar`); b.setAttribute('aria-valuemin', '0'); d.append(b);
    const slapp = (angra) => {
      if (!hand || hand.k !== k) return; const h = hand; hand = null; const x = SK.data[k];
      if (angra) satt(k, h.g0, h.tot); else if (x.gjort !== h.g0) andrat(k, x.gjort - h.g0);
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button || hand || !framme() || !SK.data) return; e.preventDefault();
      const x = SK.data[k]; const S = L.tavla.strecken(k, x); if (!S.n) return;
      const j = kl(vilket(S, fran(e)), 0, S.n - 1); hand = { k, id: e.pointerId, g0: x.gjort, tot: x.gjort + x.kvar, s0: S.gjort, S, j }; b.setPointerCapture(e.pointerId); tryckt();
      satt(k, hand.g0 + (j + 1 === S.gjort ? j : j + 1) - S.gjort, hand.tot);
    });
    b.addEventListener('pointermove', (e) => {
      if (!hand || hand.id !== e.pointerId) return; const j = kl(vilket(hand.S, fran(e)), -1, hand.S.n - 1); if (j === hand.j) return;
      hand.j = j; satt(k, hand.g0 + j + 1 - hand.s0, hand.tot);
    });
    b.addEventListener('pointerup', () => slapp(false)); b.addEventListener('pointercancel', () => slapp(true));
    b.addEventListener('keydown', (e) => {
      const n = { ArrowRight: 1, ArrowUp: 1, Enter: 1, ' ': 1, ArrowLeft: -1, ArrowDown: -1, Backspace: -1 }[e.key]; if (!n || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault(); e.stopPropagation(); if (hand || !SK.data || !framme()) return; const x = SK.data[k]; const g0 = x.gjort; satt(k, g0 + n, g0 + x.kvar); if (x.gjort !== g0) { tryckt(); andrat(k, x.gjort - g0); }
    });
    return [k, b];
  });

  // Raderna där strecken är när kameran är framme
  function lagg() {
    if (d.hidden) return; const s = skala(); const ruta = (b, x0, y0, x1, y1) => Object.assign(b.style, { left: `${x0.toFixed(1)}px`, top: `${y0.toFixed(1)}px`, width: `${(x1 - x0).toFixed(1)}px`, height: `${(y1 - y0).toFixed(1)}px` });
    ruta(yta, px(-34), py(-34), px(TW + 34), py(L.tavla.matt[1] + 60));
    for (const [k, b] of rader) {
      const x = SK.data && SK.data[k]; const S = x && L.tavla.strecken(k, x); b.hidden = !S || !S.n; if (b.hidden) continue;
      const m = Math.min(76, Math.max(S.steg * 0.6, FINGER / s)); ruta(b, px(S.x0 - m), py(S.y0), px(S.x0 + (S.n - 1) * S.steg + m), py(S.y1));
      b.setAttribute('aria-valuemax', String((x.gjort + x.kvar) * 10)); b.setAttribute('aria-valuenow', String(x.gjort * 10)); b.setAttribute('aria-valuetext', `${x.gjort * 10} gjorda, ${x.kvar * 10} kvar`);
    }
  }
  return {
    K: { p: [T.x, T.y - TAVLAN.ner, MATT.BAK + TAVLAN.D], m: [T.x, T.y - TAVLAN.ner, MATT.BAK], tg }, lagg, drar: () => Boolean(hand),
    in() { el.append(d); d.hidden = false; lagg(); },
    ut() { if (hand) { const h = hand; hand = null; satt(h.k, h.g0, h.tot); } d.hidden = true; },
    storlek(w, h) { W = w; H = h; lagg(); },
    lamna() { d.remove(); },
  };
}
