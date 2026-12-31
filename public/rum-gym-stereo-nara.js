// Framme vid stereon i gymmet (rum-gym-stereo.js): vart man tittar, och det man trycker på. Knapparna är genomskinliga och
// ligger över delarna i bilden, som i affären (rum-radio.js).
//
// Lappen till vänster: en rad är en kanal. Stället till höger: ett band flyger in i luckan och spelar. Strömbrytaren, visaren,
// volymen och tangenterna (spola bakåt till förra låten, spela, spola fram till nästa, och stopp – en gång till tar ur bandet).
// Är fönstret så litet att raderna inte går att träffa (telefonen) ser man stereon först, med lappen och stället i kanten:
// ett tryck eller ett svep går fram till dem, och ett band tar en tillbaka till stereon.
//
//   stereonara(o) → { K, steg(d, nara), in(), ut(), bak(), storlek(W, H), rita() }
//     o: { el, MATT, D3: delarna i rummet (stereo3d), LJ: ljudet, still, bild() }
//     K: vyn, för kameran i rum-gym.js: tg() halva höjden som tangens, mitt() hur långt från mitten man tittar, i cm
//     bak(): från lappen eller stället till stereon (annars false)
import { BAND, KANALER } from './rum-gym-banden.js';
import { STEREO, STALL, LAPP, FRAMME, fack, lappRad, skalaX, naraVyn } from './rum-gym-stereo.js';

const TRAFF = 26; // så höga måste raderna vara för att gå att träffa, i bildpunkter
const FINGER = 40; // och så stora görs knapparna, om det finns plats
const KANT = 225; // så långt ut åt sidorna räcker bilden från nära håll, i cm (VY i rum-gym-lokal.js)
const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function stereonara({ el, MATT, D3, LJ, still, bild }) {
  const B = MATT.band; const { D } = FRAMME; let W = 1; let H = 1; let har = 'allt'; let inne = false; let klar = false; const S = STEREO;
  const vy = { x: 0, y: 0, t: 0.24 }; const mal = { x: 0, y: 0, t: 0.24 };
  // En punkt på stereon (z ut från väggen) dit den syns på väggen, sedd härifrån, i cm från mitten av bilden
  const syns = (x, y, z) => { const k = D / (D - z); return [(x - B.x) * k, (y - FRAMME.y) * k]; };
  const FRONT = B.z + S.z - MATT.BAK; const st = (x, y, z = 3) => syns(B.x + x, B.y + y, FRONT + z);
  const lapp = (x, y) => syns(B.x + LAPP.x + x, LAPP.y + y, 1); const stall = (x, y) => syns(B.x + STALL.x + x, STALL.y + y, STALL.d);
  const px = (q, v = mal) => { const s = H / (2 * v.t * D); return [W / 2 + (q[0] - v.x) * s, H / 2 - (q[1] - v.y) * s]; };
  // Vyerna: allt på en gång, och är det för litet en i taget
  function vyer() {
    const a = W / H; const ta = (x, y, hw, hh) => ({ x, y, t: Math.max(hh, hw / a) / D }); const allt = ta(0, 0, 178, 101); if ((STALL.steg * H) / (2 * allt.t * D) >= TRAFF) return { allt };
    const [lx, ly] = lapp(0, 0); const [sx, sy] = stall(0, 0); const t = Math.max(47, 37 / a); const vid = (x) => Math.sign(x) * Math.min(Math.abs(x), Math.max(0, KANT - t * a)); // (inte utanför närbilden)
    return { allt: ta(0, a < 1 ? -4 : 0, 119, 101), lapp: ta(vid(lx), ly, 37, 59), stall: ta(vid(sx), sy, 37, 59) };
  }
  let V = vyer();
  function ga(n, nu = false) { har = V[n] ? n : 'allt'; Object.assign(mal, V[har]); klar = false; if (nu || still) Object.assign(vy, mal); lagg(); if (still && inne) bild(); }

  // ---------- det man trycker på ----------

  const d = document.createElement('div'); d.className = 'gym-stereo'; d.hidden = true;
  const ny = (klass, namn, gor, roll) => { const b = document.createElement(roll ? 'div' : 'button'); if (!roll) b.type = 'button'; b.className = klass; if (namn) b.setAttribute('aria-label', namn); if (roll) { b.setAttribute('role', roll); b.tabIndex = 0; b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', '100'); } if (gor) b.addEventListener('click', (e) => { e.stopPropagation(); if (!svept) gor(); }); d.append(b); return b; };
  // (ytorna under: ett tryck bredvid en knapp går inte härifrån)
  const yta = () => { const b = document.createElement('div'); b.className = 'yta'; b.addEventListener('click', (e) => e.stopPropagation()); d.append(b); return b; };
  const kropp = yta(); const lappy = ny('dit', 'Kanalerna', () => { if (V.lapp && har !== 'lapp') ga('lapp'); }); const stally = ny('dit', 'Kassetterna', () => { if (V.stall && har !== 'stall') ga('stall'); });
  const skala = ny('st skala', 'Visaren', null, 'slider'); const vol = ny('st vol', 'Volymen', null, 'slider');
  const kraft = ny('st', 'På och av', () => LJ.kraft());
  let nere = -1; let nereT = 0; const tryckt = (i) => { nere = i; clearTimeout(nereT); nereT = setTimeout(() => { nere = -1; if (still) rita(); }, 160); };
  const TANG = [['Förra låten', () => LJ.spola(-1)], ['Spela', () => { if (!LJ.spela()) byt(sist); }], ['Nästa låt', () => LJ.spola(1)], ['Stopp', () => { if (LJ.gar() || LJ.spolar() || LJ.S.pa) LJ.stopp(); else { LJ.start(); byt(-1); } }]].map(([n, f], i) => ny('st', n, () => { tryckt(i); f(); }));
  const rader = KANALER.map((k) => ny('st rad', k.namn, () => valj(k.id))); const banden = BAND.map((b, i) => ny('st rad', b.namn, () => { LJ.start(); if (har === 'stall') ga('allt'); byt(i); }));
  // (läggs ovanpå gymmets andra knappar när man går fram, in)

  // Bandet i luckan: det flyger dit, och musiken börjar när luckan har stängts
  let sist = Math.max(0, BAND.findIndex((b) => b.id === LJ.S.i)); let pavag = -1;
  function byt(i) { if (i >= 0) { sist = i; if (D3.iLucka() === i && LJ.S.i === BAND[i].id) { LJ.spela(); return; } } pavag = i; D3.byt(i, still); rita(); }
  D3.satt(LJ.S.i ? sist : -1); D3.bytt((i, in1) => { if (!in1) LJ.ur(pavag >= 0); else if (i >= 0) { pavag = -1; LJ.band(BAND[i].id); } });

  // Visaren följer handen, och släpper man nära en kanal glider den in i den
  let glid = 0; const till = (p) => { cancelAnimationFrame(glid); if (still) { LJ.visare(p); return; } let t0 = 0; const s = (ms) => { const dt = t0 ? Math.min(0.05, (ms - t0) / 1000) : 0.016; t0 = ms; const x = LJ.S.p + (p - LJ.S.p) * (1 - Math.exp(-dt * 11)); const slut = Math.abs(x - p) < 0.0006; LJ.visare(slut ? p : x); if (!slut) glid = requestAnimationFrame(s); else LJ.drar(false); }; LJ.drar(true); glid = requestAnimationFrame(s); };
  const valj = (id) => { valj.p = LJ.pAv(id); clearTimeout(valj.t); valj.t = setTimeout(() => { valj.p = null; }, 900); till(valj.p); LJ.kanal(id); };
  // (piltangenterna: nästa kanal åt det hållet, räknat från den man är på väg till)
  const hoppa = (n) => { LJ.start(); const p = valj.p ?? LJ.S.p; const k = KANALER.filter((x) => (LJ.pAv(x.id) - p) * n > 0.002).sort((a, b) => (a.f - b.f) * n)[0]; if (k) valj(k.id); };
  const dra = (b, ner, flytta, upp) => {
    b.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.focus({ preventScroll: true }); LJ.start(); ner(e); });
    b.addEventListener('pointermove', (e) => { if (b.hasPointerCapture(e.pointerId)) flytta(e); }); const slut = (e) => { if (!b.hasPointerCapture(e.pointerId)) return; b.releasePointerCapture(e.pointerId); upp(); }; b.addEventListener('pointerup', slut); b.addEventListener('pointercancel', slut); b.addEventListener('click', (e) => e.stopPropagation());
  };
  const pVid = (e) => { const r = el.getBoundingClientRect(); const a = px(st(skalaX(0), S.skala.y))[0]; const b = px(st(skalaX(1), S.skala.y))[0]; return kl((e.clientX - r.left - a) / (b - a)); };
  dra(skala, (e) => { cancelAnimationFrame(glid); LJ.drar(true); LJ.radioPa(); LJ.visare(pVid(e)); }, (e) => LJ.visare(pVid(e)), () => { LJ.drar(false); till(LJ.fanga()); });
  // (med musen vrids ratten runt, och med fingret räcker det att dra)
  { let v0 = 0; let a0 = 0; let x0 = 0; let y0 = 0; const vinkel = (e) => { const r = vol.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    dra(vol, (e) => { v0 = LJ.S.vol; a0 = vinkel(e); x0 = e.clientX; y0 = e.clientY; }, (e) => { if (e.pointerType === 'mouse') { const a = vinkel(e); let q = a - a0; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; a0 = a; v0 = kl(v0 + q / (1.5 * Math.PI)); LJ.volym(v0); } else LJ.volym(v0 + (e.clientX - x0 - e.clientY + y0) / 170); }, () => {}); }
  const stega = (n) => { LJ.start(); LJ.radioPa(); const p = kl(LJ.S.p + n * 0.1 / 21); LJ.visare(p); clearTimeout(stega.t); stega.t = setTimeout(() => { if (inne) till(LJ.fanga()); }, 600); }; const hoj = (n) => LJ.volym(LJ.S.vol + n * 0.05);
  const hjul = (e) => { e.preventDefault(); const n = Math.sign(e.deltaY || e.deltaX); if (e.target === vol) hoj(-n); else if (e.target === skala) stega(n); }; d.addEventListener('wheel', hjul, { passive: false });
  const tangent = (e) => { if (!inne || e.metaKey || e.ctrlKey || e.altKey) return; const f = { ArrowLeft: () => hoppa(-1), ArrowRight: () => hoppa(1), ArrowUp: () => hoj(1), ArrowDown: () => hoj(-1) }[e.key]; if (!f) return; e.preventDefault(); f(); };
  document.addEventListener('keydown', tangent);
  // Svepet mellan lappen, stereon och stället, i telefonen
  let ned = null; let svept = false; const ORDNING = ['lapp', 'allt', 'stall'];
  const ner = (e) => { svept = false; ned = inne && V.lapp && e.isPrimary && !e.target.closest('.skala, .vol') ? [e.clientX, e.clientY] : null; }; const upp = (e) => { if (!ned) return; const x = e.clientX - ned[0]; const y = e.clientY - ned[1]; ned = null; if (Math.abs(x) < 36 || Math.abs(x) < 1.4 * Math.abs(y)) return; svept = true; const i = kl(ORDNING.indexOf(har) - Math.sign(x), 0, 2); if (ORDNING[i] !== har) ga(ORDNING[i]); };
  const stopp = (e) => { if (svept && inne) { svept = false; e.stopPropagation(); e.preventDefault(); } };
  el.addEventListener('pointerdown', ner, true); el.addEventListener('pointerup', upp, true); el.addEventListener('click', stopp, true);

  // Knapparna dit delarna hamnar när kameran är framme
  function satt(b, a, c, minst = 0) { const [x0, y0] = px(a); const [x1, y1] = px(c); const w = Math.max(minst, x1 - x0); const h = Math.max(minst, y0 - y1); const mx = (x0 + x1) / 2; const my = (y0 + y1) / 2; Object.assign(b.style, { left: `${(mx - w / 2).toFixed(1)}px`, top: `${(my - h / 2).toFixed(1)}px`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px` }); }
  function lagg() {
    const { kraft: K, vol: Vo, skala: Sk, tangenter: T } = S; const runt = (q) => [st(q.x - q.r - 2, q.y - q.r - 2), st(q.x + q.r + 2, q.y + q.r + 2)];
    satt(kropp, st(-S.w / 2, 0), st(S.w / 2, S.h + 12)); satt(kraft, ...runt(K), FINGER); satt(vol, ...runt(Vo), FINGER); satt(skala, st(Sk.x - Sk.w / 2, Sk.y - 9), st(Sk.x + Sk.w / 2, Sk.y + 9)); TANG.forEach((b, i) => satt(b, st(T.x[i] - 6.7, T.y - 6.5), st(T.x[i] + 6.7, T.y + 6.5)));
    satt(lappy, lapp(-LAPP.w / 2, -LAPP.h / 2), lapp(LAPP.w / 2, LAPP.h / 2)); satt(stally, stall(-STALL.w / 2 - 3, -LAPP.h / 2), stall(STALL.w / 2 + 3, LAPP.h / 2)); const h = STALL.steg / 2;
    rader.forEach((b, i) => satt(b, lapp(-LAPP.w / 2, lappRad(i) - h), lapp(LAPP.w / 2, lappRad(i) + h))); banden.forEach((b, i) => satt(b, stall(-STALL.w / 2, fack(i) - h), stall(STALL.w / 2, fack(i) + h)));
    const ett = Boolean(V.lapp); for (const b of rader) b.hidden = ett && har !== 'lapp'; for (const b of banden) b.hidden = ett && har !== 'stall'; for (const b of [lappy, stally]) b.tabIndex = ett ? 0 : -1; lappy.classList.toggle('yta', !ett || har === 'lapp'); stally.classList.toggle('yta', !ett || har === 'stall');
  }
  const etikett = () => {
    kraft.setAttribute('aria-pressed', String(LJ.S.pa)); vol.setAttribute('aria-valuenow', String(Math.round(LJ.S.vol * 100))); skala.setAttribute('aria-valuenow', String(Math.round(LJ.S.p * 100))); skala.setAttribute('aria-valuetext', `${LJ.frekvens().toFixed(1).replace('.', ',')} MHz`);
    const k = LJ.nu(); rader.forEach((b, i) => b.setAttribute('aria-pressed', String(KANALER[i].id === k))); banden.forEach((b, i) => b.setAttribute('aria-pressed', String(BAND[i].id === LJ.S.i))); TANG[1].setAttribute('aria-pressed', String(LJ.gar()));
  };
  const av = LJ.pa(() => { if (inne) etikett(); if (still) rita(); });

  // ---------- varje bild ----------

  let narm = 0; const lage = () => { const n = LJ.niva(); return { pa: LJ.S.pa, radio: LJ.S.lage === 'radio', p: LJ.S.p, vol: LJ.S.vol, bas: n.bas, tot: n.tot, gar: LJ.gar(), spol: LJ.spolar(), rull: LJ.rull(), sida: LJ.S.sida, kanal: LJ.nu(), nere, nara: narm }; };
  function rita() { D3.steg(0, lage()); if (still) bild(); }
  // (→ true: vyn rör sig)
  function steg(dt, nara) {
    narm = nara; D3.steg(dt, lage()); if (!nara && !inne) return false; const e = Math.max(Math.abs(mal.x - vy.x), Math.abs(mal.y - vy.y), Math.abs(mal.t - vy.t) * D); if (e < 0.05) { if (!klar) { klar = true; Object.assign(vy, mal); return true; } return false; }
    const k = 1 - Math.exp(-dt * 7.5); vy.x += (mal.x - vy.x) * k; vy.y += (mal.y - vy.y) * k; vy.t *= (mal.t / vy.t) ** k; return true;
  }
  return {
    K: { ...naraVyn(MATT), D, tg: () => vy.t, mitt: () => [vy.x, vy.y] }, steg, rita,
    in() { inne = true; el.append(d); V = vyer(); ga('allt', true); d.hidden = false; etikett(); },
    ut() { inne = false; d.hidden = true; clearTimeout(stega.t); },
    bak() { if (!inne || har === 'allt') return false; ga('allt'); return true; },
    storlek(w, h) { W = w; H = h; V = vyer(); ga(V[har] ? har : 'allt', true); },
    lamna() { av(); d.remove(); document.removeEventListener('keydown', tangent); el.removeEventListener('pointerdown', ner, true); el.removeEventListener('pointerup', upp, true); el.removeEventListener('click', stopp, true); cancelAnimationFrame(glid); clearTimeout(stega.t); clearTimeout(nereT); },
  };
}
