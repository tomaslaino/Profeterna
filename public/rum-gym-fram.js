// Fram till kameran (rum-gym.js): den man klickar på i gymmet nickar, lägger ifrån sig det hen har, kliver över er stång och
// ställer sig mitt framför en, dubbelt så stor i bild. Där visar hen upp sig: tre eller fyra poser, nya varje gång, och går
// sedan tillbaka in i rummet. Klickar man på en till ställer den sig snett bakom, så att alla tre får plats.
//
//   framtill(G) → { klick(o1), visar(o1, bryt), glom(o1), framme(o1) }
//     klick    → false om hen inte kan komma: någon gör sina tio eller ni lyfter er stång, hen sover, ligger på mattan eller är mitt i
//              ett halvbråk. Då spänner hen sig där hen är, om det går (rum-gym-klick.js)
//     visar    hela uppträdandet, en generator som allt annat de gör. bryt(): hen behövs någon annanstans
//     glom     hen ska inte hit längre
//     hem      tillbaka in i rummet, för den som blev avbruten och står kvar (kvar)
//
// Platsen är en station som alla andra (rum-gym-station.js), men var och en har sin egen (fram-dl …) och den läggs när man
// klickar: mitt i det man ser just då, också när rummet är draget åt sidan, och så nära att armarna får plats i fönstret.
//
// Poserna är spegelns (rum-gym-poser.js) och uppvisningens (rum-gym-visar.js), och så de här (NYA) som bara görs för den
// som tittar: armen rakt mot en, armarna i kors och brösten som hoppar, händerna på knäna och sedan upp, fingret mot en, en
// våg genom båda armarna och muskeln som hoppar i takt.

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
export const arFram = (n) => typeof n === 'string' && n.startsWith('fram-');
// är hen på väg hit, eller här?
export const tillFram = (o1) => arFram(o1.vill) || arFram(o1.bad);

// Vad som ska få plats, i cm: från höften till mössan, och armarna rakt ut åt båda hållen. NARA: så nära får ingen annan stå.
const HOG = 195; const BRED = 145; const NARA = 108;
// Var och ens sätt: hur många poser, hur fort hen går fram, och hur det slutar. DL är grundlig, DT gör en till och bugar,
// och DJ kommer på att de andra också är här.
const SATT = {
  dl: { antal: 3, rask: 1.34, slut: ['pys', 'pys', 'bugar'] },
  dt: { antal: 4, rask: 1.42, slut: ['bugar', 'bugar', 'pys'] },
  dj: { antal: 3, rask: 1.36, slut: ['pakommen', 'pys', 'pys'] },
};

export function framtill(G) {
  const { V, ur, sp, slump, folk, nu, MATT, IH, SK, BRAK, PO, ST, HEJ, blanda, hall, ga, star, hoften, MOT_EN } = G; const { KORS, HOFT } = G.armar; const { arm, upp } = PO; const { VI } = HEJ;
  const namn = (o1) => `fram-${o1.k}`;

  // ---------- poserna ----------

  // ett steg fram med foten j, från början av posen (fötterna glider inte medan den hålls)
  const steg = (p, j, l) => { p.fot = p.fot.map((f, n) => (n === j ? [f[0], f[1] + l, ...f.slice(2)] : [f[0], f[1] - l * 0.25, ...f.slice(2)])); p.hoft[1] += l * 0.34; p.hoft[0] -= l * 0.06; };
  // muskeln som hoppar, fortare och fortare
  const hopp = (u) => { const x = u.s * 1.7 + u.s * u.s * 0.34; const y = x - Math.floor(x); return Math.sin(Math.PI * kl(y / 0.62)) ** 1.5; };
  // när hen slår upp armarna
  const smack = (u) => mjuk((u.s - u.tid * 0.4) / 0.3);
  const NYA = {
    // ett steg fram och armen mot en, så nära det går
    linsen: {
      tid: 0.8, lang: 0.5, titt: (s, tid) => (s > 0.25 && s < tid * 0.5 ? 1 : 0),
      arm(p, F, u) { const s = sp(u.i); const k = u.k; steg(p, u.i, 34); p.vrid -= s * (0.46 + 0.14 * k); p.lut += 0.14 + 0.05 * k; p.ax += 1 + 2 * k; const a = [0, 1].map((i) => hoften(p, F, i)); a[u.i] = arm(p, F, u.i, V(s * 0.8, 0.04 + 0.16 * k + 0.012 * u.d, 0.62), V(s * (0.3 - 0.36 * k) + 0.02 * u.d, 1, 0.14), V(-s * 0.4, 0.1, 0.9)); return a; },
      svall: (u, i) => (i === u.i ? 1 : 0),
    },
    // armen upp och helt stilla: det är bara muskeln som rör sig
    hoppar: {
      tid: 0.65, lang: 0.9, titt: (s, tid) => (s > 0.2 && s < tid * 0.7 ? 1 : 0),
      arm(p, F, u) { const s = sp(u.i); p.ax += 2; p.sida -= s * 0.03; p.vrid -= s * 0.14; const a = [0, 1].map((i) => hoften(p, F, i)); a[u.i] = upp(p, F, u.i, { ...u, k: 0.62 + 0.16 * hopp(u) }); return a; },
      svall: (u, i) => (i === u.i ? 0.25 + 0.95 * hopp(u) : 0),
    },
    // armarna i kors, hakan upp, och brösten var för sig
    korsade: {
      tid: 0.75, lang: 0.9, titt: () => 0, min: () => 'fokus',
      arm(p, F, u) { p.ax += 1.5 + 2 * u.k; p.lut -= 0.05 + 0.03 * u.k; return KORS(p, F); },
      brost: (u) => { const x = Math.sin(u.s * 7.5 + u.s * u.s * 0.9); const a = mjuk((u.s - 0.35) * 3); return [a * mjuk(0.5 + 1.1 * x), a * mjuk(0.5 - 1.1 * x)]; }, svall: () => 0.5,
    },
    // nävarna på låren och blicken i en, länge, och så upp med allt
    bock: {
      tid: 0.75, lang: 0.9, titt: () => 0, min: (s, tid) => (s < tid * 0.4 ? 'fokus' : s < tid - 0.3 ? 'kamp' : 'skratt'),
      arm(p, F, u) {
        const e = smack(u); const n = 1 - e; p.lut += 0.36 * n - 0.08 * e * u.k; p.hoft[0] -= 9 * n; p.hoft[1] -= 11 * n; p.ax += 1 + 4 * e * u.k;
        const a = [0, 1].map((i) => upp(p, F, i, u)); if (e >= 1) return a; const ut = 0.9 * Math.sin(Math.PI * e);
        return [0, 1].map((i) => { const s = sp(i); const k = u.k; const b = arm(p, F, i, V(s * 0.5, -0.8, 0.34).lerp(V(s, 0.08 + 0.2 * k, 0.14), e).add(V(s * ut, 0, 0)), V(-s * 0.16, -0.72, 0.7).lerp(V(s * (0.34 - 0.4 * k), 1, 0.16), e).add(V(s * ut, 0, 0.3 * ut)), V(-s * (1 - e), 0.1, s * e + 0.2 * (1 - e))); if (e > 0.8) { const w = mjuk((e - 0.8) / 0.2); b.p.lerp(a[i].p, w); b.pole.lerp(a[i].pole, w); } return b; });
      },
      svall: (u) => smack(u),
    },
    // du: pekar på en, och sedan visar hen vad hen menar
    dig: {
      tid: 0.6, lang: -0.5, kort: true, titt: () => 0, min: () => 'fokus',
      arm(p, F, u, o1) {
        const s = sp(u.i); const st = 5 * Math.max(0, Math.sin(u.s * 8)) * mjuk(u.s * 4); VI.finger(o1, u.i); p.vrid -= s * 0.3; p.lut += 0.07; p.ax += 1; const a = [0, 1].map((i) => hoften(p, F, i));
        const d = V(-s * 0.1, 0.13, 1).normalize(); const W = V(s * F.w * 0.88, F.torso - 10 + p.ax, 0).applyAxisAngle(V(0, 1, 0), -s * 0.3).addScaledVector(d, (F.a + F.b) * F.al * 0.84 + st); const r = V(0, 3 + p.hoft[0], p.hoft[1]);
        a[u.i] = { hand: 'tecken', p: W.add(r), y: d, z: V(0, 1, 0.05), pole: V(s, -0.7, -0.3) }; return a;
      },
      svall: () => 0,
    },
    // en våg genom den ena armen, över axlarna, ut i den andra och tillbaka
    vagen: {
      tid: 0.75, lang: 0.7, titt: () => 0, min: () => 'skratt',
      arm(p, F, u) {
        const T = Math.max(1.6, u.tid - 0.25); const x = kl(u.s / T) * 2; const c = (x < 1 ? -4.6 + 9.2 * x : 4.6 - 9.2 * (x - 1)) * sp(u.i); const A = 21 * mjuk(u.s * 5) * mjuk((u.tid - u.s) * 5); const h = (j) => A * Math.exp(-(((j - c) / 1.05) ** 2));
        p.ax += 1 + 0.25 * (h(-1) + h(1)); p.sida += 0.0035 * (h(-1) - h(1)); p.hx += 0.16 * (h(1) + h(2) - h(-1) - h(-2));
        return [0, 1].map((i) => {
          const s = sp(i); const al = (F.al || 1) * 0.97; const K = V(s * F.w * 0.88, F.torso - 10 + p.ax, 0); const d1 = V(s, (h(2 * s) - h(s)) / 46, 0.16).normalize(); const d2 = V(s, (h(3 * s) - h(2 * s)) / 42, 0.12).normalize(); const M = K.clone().addScaledVector(d1, F.a * al);
          const W = M.clone().addScaledVector(d2, F.b * al); const y = V(s, (h(3.8 * s) - h(3 * s)) / 24, 0.1).normalize(); return { hand: 'vila', p: ur(p, W.x, W.y, W.z), y, z: V(0, 1, 0), pole: M.sub(K.add(W).multiplyScalar(0.5)).add(V(0, 0.6, -0.8)) };
        });
      },
      svall: () => 0,
    },
    // tack, tack: djupt, med ena handen på magen
    bugar: {
      tid: 0.6, lang: 0, titt: () => 0, min: () => 'skratt', blick: (s, mot, o1) => (s > 0.1 && s < 1.15 ? o1.P.h.clone().add(V(0, -40, 170)) : mot()),
      arm(p, F, u) { const s = sp(u.i); const n = mjuk(u.s / 0.55) * (1 - mjuk((u.s - 1.05) / 0.6)); p.lut += 0.06 + 0.6 * n; p.hoft[1] -= 14 * n; p.hoft[0] -= 2 * n; const a = [0, 1].map((i) => hoften(p, F, i)); a[u.i] = { hand: 'vila', p: ur(p, s * F.w * 0.1, F.torso * 0.36, F.depth + 9), y: V(-s, 0.16, -0.05), z: V(0, 0.15, 1), pole: V(s, -0.5, 0.1) }; return a; },
      svall: () => 0,
    },
  };
  const { pekar, orkar } = VI.POSE;
  PO.lana({
    ...NYA, pekar: { ...pekar, arm(p, F, u, o1) { VI.finger(o1, 1 - u.i); return pekar.arm(p, F, u); } },
    orkar: { ...orkar, lang: 0.9, min: (s) => (s > 0.95 ? 'pust' : s > 0.1 ? 'kamp' : 'bas') },
  });

  // ---------- raden ----------

  const FORST = ['linsen', 'korsade', 'bock', 'dig', 'vagen', 'hoppar', 'pekar'];
  const BEN = ['vad', 'lar', 'kna']; // (bara när hela hen syns)
  const blanda1 = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // Nästa ur en lek som blandas om när den är slut, och aldrig samma två gånger i rad. ok(x): passar den nu?
  function dra(L, n, alla, ok = () => true) {
    for (let varv = 0; varv < 2; varv++) {
      if (!L[n] || !L[n].length) { const l = blanda1(alla); if (l[0] === L.sist && l.length > 1) l.push(l.shift()); L[n] = l; }
      const i = L[n].findIndex(ok); if (i >= 0) return (L.sist = L[n].splice(i, 1)[0]); L[n] = null;
    }
    return 'dubbel';
  }
  // Varannan för en själv och varannan av de vanliga, högst en som hen måste vända sig för, och magen sist: efter den är luften slut.
  function raden(o1, n, helt) {
    if (o1.slut > 0.42) return ['orkar']; const L = o1.framL = o1.framL || {}; const vanliga = PO.SATT[o1.k].lek.split(' ').filter((x) => x !== 'vaxlar' || o1.k !== 'dj'); const ut = [];
    while (ut.length < n) ut.push(ut.length % 2 ? dra(L, 'v', vanliga, (x) => PO.ALLA[x] && (helt || !BEN.includes(x)) && !(PO.ALLA[x].vand && ut.some((y) => PO.ALLA[y].vand))) : dra(L, 'f', FORST));
    return ut.sort((a, b) => (a === 'mage') - (b === 'mage')).flatMap((x) => (x === 'dig' ? ['dig', Math.random() < 0.5 ? 'en' : 'dubbel'] : [x]));
  }

  // ---------- platsen ----------

  const langt = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const upptaget = (o1) => folk.filter((x) => x !== o1).flatMap((x) => [...(tillFram(x) && x.fram ? [[x.fram.x, x.fram.z]] : []), ...(x.mal ? [x.mal] : []), ...(!x.vart ? [[x.x, x.z]] : [])]);
  // Mitt framför en, och är det taget snett bakom, på den sida hen kommer ifrån. → { x, z, vr, helt: syns fötterna? }
  function platsen(o1) {
    const { tg, a, v } = G.vy(); const K = MATT.kamera.p; const D = kl(Math.max(HOG / tg, BRED / (tg * a)), 660, 930); const s = v ? Math.sign((o1.x - K[0]) * Math.cos(v) + (o1.z - K[2]) * Math.sin(v)) || 1 : Math.sign(o1.x) || 1; const B = D + 165; const ut = kl(0.6 * tg * a * B, 112, 215);
    const pa = (x, d) => { const P = { x: kl(K[0] + d * Math.sin(v) + x * Math.cos(v), -640, 640), z: K[2] - d * Math.cos(v) + x * Math.sin(v), helt: tg * d > K[1] - 20 }; P.vr = Math.atan2(K[0] - P.x, K[2] - P.z); return P; };
    const l = [pa(0, D), pa(s * ut, B), pa(-s * ut, B)]; const t = upptaget(o1); return l.find((P) => t.every((q) => langt(q, [P.x, P.z]) > NARA)) || l[0];
  }

  // ---------- klicket ----------

  const kan = (o1) => !G.stilla && !o1.sover && !o1.nere && !IH.kallad() && !SK.nu && !SK.ko.length && !IH.KA.mal && !IH.KA.malL && !(BRAK.pagar() && BRAK.upptagen(o1));
  function klick(o1) {
    const F1 = o1.fram;
    // (redan här: ett par till. På väg hit: då kommer hen)
    if (tillFram(o1) && F1 && !F1.gar) { if (F1.inne && F1.rad.length < 4) F1.rad.push(...raden(o1, 2, F1.helt)); return true; }
    if (!kan(o1)) return false;
    const P = platsen(o1); o1.fram = { ...P, rad: raden(o1, SATT[o1.k].antal, P.helt), inne: false, gar: false };
    IH.nod(namn(o1), [P.x, P.z], ['lyft0', 'lyft1', 'lyft2']); ST.skicka(o1, namn(o1)); HEJ.svara(o1, true); return true;
  }
  function glom(o1) { if (arFram(o1.vill)) { o1.vill = null; ST.mot.delete(o1); } }

  // ---------- uppträdandet ----------

  const mot = () => MOT_EN;
  const slappna = (o1) => { PO.slappna(o1); o1.spantM = o1.pumpM = 0; o1.pos = null; o1.minNu = 'bas'; };
  function* avslut(o1, bryt) {
    const Z = SATT[o1.k]; const vad = o1.slut > 0.42 ? 'pys' : Z.slut[Math.floor(Math.random() * Z.slut.length)];
    if (vad === 'bugar') { yield* PO.en(o1, 'bugar', mot, bryt, o1.fram.vr); slappna(o1); } else if (vad === 'pakommen') yield* PO.pakommen(o1, mot); else { yield* PO.pys(o1, mot); if (!bryt()) yield* PO.domen(o1, mot, o1.slut < 0.42); }
  }
  function* visar(o1, bryt) {
    const S = o1.fram; const n = namn(o1); const trott = o1.slut > 0.42; o1.gor = n; G.slapp(o1); o1.gest = -1;
    // (bredare än hen är, och med blicken i en hela vägen)
    o1.rask = trott ? 1 : SATT[o1.k].rask; o1.stirrar = true;
    yield* ga(o1, [...IH.vag(o1, n), [S.x, S.z]], S.vr, MOT_EN, trott ? null : { arm: PO.BRED, u: () => 1 });
    o1.rask = null; o1.stirrar = false; o1.var = 'runda'; S.inne = true; o1.modig = true;
    while (!bryt()) {
      while (S.rad.length && !bryt()) yield* PO.en(o1, S.rad.shift(), mot, bryt, S.vr);
      if (bryt()) break; yield* PO.vander(o1, S.vr, mot); if (bryt()) break;
      yield* avslut(o1, bryt); slappna(o1); if (bryt()) break;
      // (kvar en liten stund, om man vill se mer)
      const arm1 = o1.slut > 0.42 || slump() < 0.6 ? HOFT : KORS; o1.blick = MOT_EN; yield* blanda(o1, () => star(o1, arm1), 0.75);
      yield* hall(o1, () => { o1.blick = MOT_EN; return star(o1, arm1); }, (s) => s > 1.6 || S.rad.length || bryt()); if (!S.rad.length) break;
    }
    slappna(o1); o1.modig = false; o1.blick = null; S.inne = false; S.gar = true;
    yield* hem(o1, bryt);
  }
  // och tillbaka in i rummet, så att det går att se igen. kvar(o1): hen blev avbruten och står här fortfarande
  function* hem(o1, bryt) { for (let i = 0; i < 8 && !bryt(); i++) { const T = G.viloplats(o1); if (T) { yield* G.gar(o1, T.n, T); return; } yield* G.vilar(o1, 1.5, bryt); } }
  const kvar = (o1) => Boolean(o1.fram) && !tillFram(o1) && o1.z > MATT.lagstang.z + 40 && o1.var === 'runda';

  return { klick, visar, glom, hem, kvar, kan, platsen, NYA, FORST, framme: (o1) => Boolean(tillFram(o1) && o1.fram && o1.fram.inne) };
}
