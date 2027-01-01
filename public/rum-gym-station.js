// Stationerna i gymmet (rum-gym.js). Ett klick på någon, och sedan ett på en station: hen lägger ifrån sig det hen har, går dit
// och tränar. Inget ritas i rummet för valet (till 2026-12-31 var det kritringar på golvet):
//
//   bank     bänkpressen (den av de andra som är ledig passar)
//   platt    stången på plattformen
//   rep      hopprepet
//   sack     boxningssäcken
//   spegel   spänner sig framför spegeln
//   matta    situps
//   hantlar  hantlarna på golvet, två övningar
//
// Står någon annan där slutar hen efter repetitionen och flyttar på sig. Det man bad om sist gäller, och efteråt tränar hen
// vidare som vanligt. Är det någon som ska göra sina tio, eller ska ni lyfta er stång, går det före.
//
// Tre saker på var och en säger vad som gäller (liv, trana och brytTredje i rum-gym.js läser dem):
//   o1.vill  dit hen är skickad men inte har börjat gå
//   o1.bad   det hen gör för att någon bad om det: då är det inte hens tur i bänken
//   o1.gor   stationen hen har just nu, av sig själv eller inte
//
//   stationer(G) → { valj(o1), vald(), skicka(o1, namn), kan(o1), hos(o1), undan(o1), ivagen(o1), plats(o1), … }

import { arFram, tillFram } from './rum-gym-fram.js';

const NARA = 104; // så nära stationen får ingen annan stå
const KVAR = 15; // så länge är hen vald om man inte väljer någon station, i sekunder

// nod: platserna i nätet (rum-gym-ihop.js) som ska vara fria. ring: golvet som hör dit (mitten och halva bredden och djupet, i cm). sak: det som
// står där (x, y och z från och till), så att det också går att trycka på.
const STATIONER = {
  bank: { etikett: 'Bänkpressen', nod: ['bank'], ring: [324, 84, 78, 62], sak: [228, 508, 0, 150, -80, 50] },
  platt: { etikett: 'Skivstången', nod: ['tredje'], ring: [-416, 124, 116, 44], sak: [-596, -236, 0, 92, -20, 160] },
  rep: { etikett: 'Hopprepet', nod: ['rep'], ring: [-350, 273, 60, 46], sak: [-390, -310, 0, 12, 238, 313] },
  sack: { etikett: 'Boxningssäcken', nod: ['sack', 'handskar'], ring: [-190, -112, 66, 58], sak: [-231, -149, 50, 320, -122, -122] },
  spegel: { etikett: 'Spegeln', nod: ['spegel'], ring: [-400, -200, 78, 62], sak: [-450, -266, 48, 392, -322, -322] },
  hantlar: { etikett: 'Hantlarna', nod: ['hantlar'], ring: [414, 292, 92, 40], sak: [340, 490, 0, 26, 262, 308] },
  matta: { etikett: 'Situps på mattan', nod: [], ring: [0, 128, 62, 84], sak: [-85, 85, 0, 8, 2, 250] },
};

export function stationer(G) {
  const { V, MATT, folk, nu, golv, lokalt, SK, Bk, IH, OV, PO, SA, BRAK, calm } = G;
  const S = STATIONER; const NAMN = Object.keys(S).filter((n) => n !== 'sack' || SA.finns);
  for (const o1 of folk) o1.vill = o1.bad = o1.gor = null;

  // ---------- vem ska vart ----------

  // (på mattan ligger hen längs med: både fötterna och ryggen ska få plats)
  // (fram-dl …: platsen framför kameran, rum-gym-fram.js)
  const pa = (n) => (arFram(n) ? [IH.NAT.noder[n]] : n === 'matta' ? [[MATT.situps.x, MATT.situps.z], lokalt(MATT.situps, 0, 60)] : S[n].nod.map((k) => IH.NAT.noder[k]));
  const hos = (o1) => (Bk.pressar === o1 ? 'bank' : SA.vem === o1 ? 'sack' : PO.vem() === o1 ? 'spegel' : OV.iPar(o1) ? 'matta' : o1.gor);
  const langt = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const tar = (x) => x.ytor || (x === G.slutar() && x.upptar) || [];
  const star = (o1, n) => pa(n).some((p) => [[o1.x, o1.z], ...tar(o1)].some((q) => langt(q, p) < NARA)); // (ytor: den som ligger, rum-gym-slut.js)
  // där de andra står, eller är på väg att ställa sig
  const ledigt = (o1, n) => folk.every((x) => x === o1 || [...tar(x), ...(x.mal ? [x.mal] : []), ...(!x.vart || x.forsta ? [[x.x, x.z]] : [])].every((q) => pa(n).every((p) => langt(p, q) > NARA - 4)));
  // Kan hen börja gå dit nu?
  function kan(o1, n = o1.vill) {
    if (arFram(n)) return !(BRAK.pagar() && BRAK.par().includes(o1)) && ledigt(o1, n);
    if (!n || BRAK.pagar() || !ledigt(o1, n) || (G.upptagen(n) && o1.gor !== n)) return false; // (upptagen: någon är slut just där, rum-gym-slut.js)
    if (n === 'bank') return !Bk.pressar && !OV.pagar();
    if (n === 'rep') return !OV.R.hos;
    if (n === 'sack') return !SA.vem && !(OV.pagar() && OV.PR.vad === 'boll');
    if (n === 'spegel') return !PO.vem();
    return n !== 'matta' || (!OV.pagar() && !OV.ensam.vem);
  }
  // Någon är skickad till det hen har: då slutar hen.
  const undan = (o1) => { const n = hos(o1); return folk.some((x) => x !== o1 && x.vill && (x.vill === n || (x.vill === 'matta' && G.slut() === o1))); };
  // Eller så står hen bara i vägen. (Vill de byta plats med varandra räcker det att den ena flyttar på sig först.)
  const ivagen = (o1) => folk.some((x) => x !== o1 && x.vill && star(o1, x.vill) && !(o1.vill && star(x, o1.vill) && folk.indexOf(o1) < folk.indexOf(x)));
  // → { n, S }: dit hen går så länge, den närmaste platsen där ingen är och ingen ska vara
  function plats(o1) {
    const l = [['andan', MATT.andan], ['vilaF', MATT.vila[1]], ['vilaH', MATT.vila[0]]].filter(([k, P]) => IH.fritt(o1, k) && !folk.some((x) => x !== o1 && x.vill && pa(x.vill).some((p) => langt(p, [P.x, P.z]) < NARA)));
    const [n, P] = l.sort((a, b) => langt([a[1].x, a[1].z], [o1.x, o1.z]) - langt([b[1].x, b[1].z], [o1.x, o1.z]))[0] || []; return n ? { n, S: P } : null;
  }
  // Setet i bänken slutar efter repetitionen: någon av de två ska någon annanstans, eller så är någon annan skickad dit.
  const bankSlut = () => folk.some((x) => x.vill && (x === Bk.pressar || x === Bk.passar || x.vill === 'bank'));
  // och det två gör ihop: den ena är skickad någonstans, eller så behövs mattan eller någon som passar
  const parSlut = () => folk.some((x) => x.vill && (OV.PR.vem.includes(x) || x.vill === 'matta' || x.vill === 'bank' || (x.vill === 'sack' && OV.PR.vad === 'boll')));
  const brakSlut = () => folk.some((x) => x.vill && (BRAK.par().includes(x) || x.vill === 'matta' || x.vill === 'bank'));
  const vantad = (n, o1) => folk.some((x) => x !== o1 && x.vill && x.vill === n);
  const nagon = () => folk.some((x) => x.vill || x.bad);

  // → false om hen redan är där
  function skicka(o1, n) {
    if (hos(o1) === n && !o1.vill) return false;
    for (const x of folk) if (x.vill === n) x.vill = null;
    o1.vill = n; mot.set(o1, n); return true;
  }

  // ---------- den man har valt ----------

  let vald = null; let fran = 0; const mot = new Map(); // (dit var och en är skickad, tills hen är framme)
  function valj(o1) {
    fran = nu(); if (vald === o1) return;
    vald = o1; G.andrad();
  }
  // (så länge man sveper åt sidorna är hen vald)
  function kvar() { if (vald) fran = nu(); }
  function slapp() { if (!vald) return false; vald = null; G.andrad(); return true; }
  // de stationer man kan välja just nu
  const syns = (n) => Boolean(vald) && hos(vald) !== n;
  const framme = (o1, n) => hos(o1) === n && !o1.vill && !o1.vart && pa(n).some((p) => langt(p, [o1.x, o1.z]) < NARA);
  function steg() {
    if (vald && tillFram(vald)) fran = nu(); // (så länge hen står framför en)
    if (vald && !calm && nu() - fran > KVAR) slapp();
    for (const [o1, n] of mot) if (framme(o1, n) || (o1.vill !== n && o1.bad !== n)) mot.delete(o1);
  }

  // Hörnen i rummet, för knapparna: golvet, och golvet med det som står där
  const ring = (n) => { const [x, z, rx, rz] = S[n].ring; const y = golv(x, z); return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => V(x + a * rx, y, z + b * rz)); };
  const hel = (n) => { const s = S[n].sak; return [...ring(n), ...[0, 1].flatMap((i) => [2, 3].flatMap((j) => [4, 5].map((k) => V(s[i], s[j], s[k]))))]; };

  return {
    NAMN, etikett: (n) => S[n].etikett, ring, hel, valj, kvar, slapp, vald: () => vald, syns, steg,
    skicka, kan, hos, undan, ivagen, plats, bankSlut, parSlut, brakSlut, nagon, vantad, mot,
  };
}
