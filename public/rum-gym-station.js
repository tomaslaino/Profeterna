// Stationerna i gymmet (rum-gym.js). Ett klick på någon och det ritas ringar med krita på golvet: en under hen, och en vid
// varje station. Ett tryck på en ring, eller på det som står där, och hen lägger ifrån sig det hen har, går dit och tränar:
//
//   bank     bänkpressen (den av de andra som är ledig passar)
//   platt    stången på plattformen; i telefonen hantlarna och hopprepet, som ligger på samma ställe
//   rep      hopprepet
//   sack     boxningssäcken
//   spegel   spänner sig framför spegeln
//   matta    situps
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

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const NARA = 104; // så nära stationen får ingen annan stå
const KVAR = 15; // så länge ringarna ligger kvar om man inte väljer, i sekunder

// nod: platserna i nätet (rum-gym-ihop.js) som ska vara fria. ring: mitten och halva bredden och djupet, i cm. sak: det som
// står där (x, y och z från och till), så att det också går att trycka på.
const STATIONER = {
  dator: {
    bank: { etikett: 'Bänkpressen', nod: ['bank'], ring: [292, 84, 78, 62], sak: [196, 476, 0, 150, -80, 50] },
    platt: { etikett: 'Skivstången', nod: ['tredje'], ring: [-420, 104, 116, 44], sak: [-600, -240, 0, 92, -40, 140] },
    rep: { etikett: 'Hopprepet', nod: ['rep'], ring: [-290, 250, 60, 46], sak: [-330, -250, 0, 12, 215, 290] },
    sack: { etikett: 'Boxningssäcken', nod: ['sack', 'handskar'], ring: [-187, -100, 66, 58], sak: [-228, -146, 50, 320, -110, -110] },
    spegel: { etikett: 'Spegeln', nod: ['spegel'], ring: [-492, -196, 78, 62], sak: [-572, -400, 47, 377, -322, -322] },
    matta: { etikett: 'Situps på mattan', nod: [], ring: [0, 128, 62, 84], sak: [-85, 85, 0, 8, 2, 250] },
  },
  tel: {
    bank: { etikett: 'Bänkpressen', nod: ['bank'], ring: [60, 26, 62, 50], sak: [-10, 156, 0, 150, -150, 0] },
    platt: { etikett: 'Hantlarna och hopprepet', nod: ['tredje'], ring: [-144, 34, 70, 52], sak: [-214, -76, 0, 34, -20, 70] },
    spegel: { etikett: 'Spegeln', nod: ['spegel'], ring: [-160, -196, 60, 52], sak: [-245, -95, 70, 396, -307, -307] },
    matta: { etikett: 'Situps på mattan', nod: [], ring: [0, 206, 62, 84], sak: [-85, 85, 0, 8, 75, 322] },
  },
};

export function stationer(G) {
  const { THREE, V, L, MATT, TEL, folk, nu, golv, lokalt, SK, Bk, IH, OV, PO, SA, BRAK, calm } = G;
  const S = STATIONER[TEL ? 'tel' : 'dator']; const NAMN = Object.keys(S).filter((n) => n !== 'sack' || SA.finns);
  for (const o1 of folk) o1.vill = o1.bad = o1.gor = null;

  // ---------- vem ska vart ----------

  // (på mattan ligger hen längs med: både fötterna och ryggen ska få plats)
  const pa = (n) => (n === 'matta' ? [[MATT.situps.x, MATT.situps.z], lokalt(MATT.situps, 0, 60)] : S[n].nod.map((k) => IH.NAT.noder[k]));
  const hos = (o1) => (Bk.pressar === o1 ? 'bank' : SA.vem === o1 ? 'sack' : PO.vem() === o1 ? 'spegel' : OV.iPar(o1) ? 'matta' : o1.gor);
  const langt = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const star = (o1, n) => pa(n).some((p) => [[o1.x, o1.z], ...(o1.ytor || [])].some((q) => langt(q, p) < NARA)); // (ytor: den som ligger, rum-gym-slut.js)
  // där de andra står, eller är på väg att ställa sig
  const ledigt = (o1, n) => folk.every((x) => x === o1 || [...(x.ytor || []), ...(x.mal ? [x.mal] : []), ...(!x.vart || x.forsta ? [[x.x, x.z]] : [])].every((q) => pa(n).every((p) => langt(p, q) > NARA - 4)));
  // Kan hen börja gå dit nu?
  function kan(o1, n = o1.vill) {
    if (!n || BRAK.pagar() || !ledigt(o1, n)) return false;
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
  // (i telefonen står man för nära hantlarna när man speglar sig)
  const vantad = (n, o1) => folk.some((x) => x !== o1 && x.vill && (x.vill === n || (TEL && [n, x.vill].every((k) => k === 'platt' || k === 'spegel'))));
  const nagon = () => folk.some((x) => x.vill || x.bad);

  // → false om hen redan är där
  function skicka(o1, n) {
    if (hos(o1) === n && !o1.vill) return false;
    for (const x of folk) if (x.vill === n) x.vill = null;
    o1.vill = n; mot.set(o1, n); return true;
  }

  // ---------- ringarna ----------

  // Krita: ett drag runt som inte riktigt möts, tunnare i ändarna, och så brett på djupet att det ser lika brett ut runt om
  // fast man ser golvet snett.
  const N = 132; let fro = 5; const R = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
  const duk = document.createElement('canvas'); duk.width = 1024; duk.height = 32;
  {
    const x = duk.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 3, 1024, 26); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 5200; i++) { const y = R() * 32; const kant = Math.abs(y - 16) / 16; x.globalAlpha = 0.25 + 0.6 * R() * kant; const l = 1 + 5 * R() * R(); x.fillRect(R() * 1024, y, l, 0.8 + 1.4 * R()); }
    x.globalAlpha = 1; for (let i = 0; i < 1024; i += 2) { x.fillRect(i, 0, 2, 3 + 3.5 * R()); x.fillRect(i, 32 - 3 - 3.5 * R(), 2, 7); }
  }
  const bild = new THREE.CanvasTexture(duk); bild.anisotropy = 4; bild.wrapS = THREE.RepeatWrapping;
  function ringen(x, z, rx, rz) {
    const p = []; const uv = []; const ix = []; const a0 = -2.1 + 0.8 * R(); const f1 = 6 * R(); const f2 = 6 * R(); const K = MATT.kamera.p; const b = TEL ? 2.9 : 2.5; const bz = Math.min(0.24 * rz, (b * Math.hypot(K[1], K[2] - z)) / K[1]);
    for (let i = 0; i <= N; i++) {
      const u = i / N; const a = a0 + u * (2 * Math.PI + 0.24); const m = 1 + 0.018 * Math.sin(2 * a + f1) + 0.012 * Math.sin(3 * a + f2) + 0.06 * (u - 0.5); const w = Math.min(1, 0.35 + u * 14, 0.2 + (1 - u) * 11); const c = Math.cos(a); const s = Math.sin(a);
      for (const k of [-1, 1]) { p.push(c * (rx * m + k * b * w), 0, s * (rz * m + k * bz * w)); uv.push(u * 1.6, k < 0 ? 0 : 1); }
      if (i < N) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bild, color: '#f4efdf', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    m.position.set(x, golv(x, z) + 0.7, z); m.visible = false; m.renderOrder = 2; L.ror.add(m);
    return { m, p: 0, op: 0, vanta: 0 };
  }
  const ringar = Object.fromEntries(NAMN.map((n) => [n, ringen(...S[n].ring)]));
  const under = ringen(0, 0, 50, 48); // (under den man har valt)

  let vald = null; let fran = 0; let pekad = null; const mot = new Map(); // (dit var och en är skickad, tills hen är framme)
  function valj(o1) {
    if (vald === o1) { fran = nu(); return; }
    if (!vald) NAMN.forEach((n, i) => { if (!ringar[n].op) ringar[n].vanta = 0.12 + 0.07 * i; }); else under.p = under.op = 0;
    vald = o1; fran = nu(); pekad = null; G.andrad();
  }
  function slapp() { if (!vald) return false; vald = null; pekad = null; G.andrad(); return true; }
  // de stationer man kan välja just nu
  const syns = (n) => Boolean(vald) && hos(vald) !== n;
  const framme = (o1, n) => hos(o1) === n && !o1.vill && !o1.vart && pa(n).some((p) => langt(p, [o1.x, o1.z]) < NARA);
  function rita(q, mal, d) {
    if (q.vanta > 0 && mal && !calm) { q.vanta -= d; return; }
    if (calm) { q.op = mal; q.p = 1; } else { q.op += (mal - q.op) * (1 - Math.exp(-d * (mal > q.op ? 14 : 7))); if (mal) q.p = Math.min(1, q.p + d / 0.42); if (!mal && q.op < 0.012) q.op = q.p = 0; }
    q.m.visible = q.op > 0; q.m.material.opacity = q.op; q.m.geometry.setDrawRange(0, 6 * Math.round(N * mjuk(q.p)));
  }
  function steg(d) {
    if (vald && !calm && nu() - fran > KVAR) slapp();
    for (const [o1, n] of mot) if (framme(o1, n) || (o1.vill !== n && o1.bad !== n)) mot.delete(o1);
    const vantas = new Set(mot.values());
    for (const n of NAMN) rita(ringar[n], vantas.has(n) || (syns(n) && pekad === n) ? 0.95 : syns(n) ? 0.68 : 0, d);
    if (vald) under.m.position.set(vald.x, golv(vald.x, vald.z) + 0.7, vald.z); rita(under, vald ? 0.95 : 0, d);
  }

  // Hörnen i rummet, för knapparna: ringen, och ringen med det som står där
  const ring = (n) => { const [x, z, rx, rz] = S[n].ring; const y = golv(x, z); return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => V(x + a * rx, y, z + b * rz)); };
  const hel = (n) => { const s = S[n].sak; return [...ring(n), ...[0, 1].flatMap((i) => [2, 3].flatMap((j) => [4, 5].map((k) => V(s[i], s[j], s[k]))))]; };

  return {
    NAMN, etikett: (n) => S[n].etikett, ring, hel, valj, slapp, vald: () => vald, syns, peka: (n) => { pekad = n; }, steg, ringar,
    skicka, kan, hos, undan, ivagen, plats, bankSlut, parSlut, brakSlut, nagon, vantad, mot,
  };
}
