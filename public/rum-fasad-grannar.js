'use strict';

// ---------- grannarna i fönstren ovanför tobaksaffären ----------
//
// Fönstren på våningarna ovanför affären (fonster i rum-fasad.js) är hem där någon bor, dag som kväll (2026-12-31,
// användarens önskemål: "kan du ordna så att det händer mer i de här fönstrena"). Samma människor bor kvar i samma
// fönster, så att man känner igen dem:
//
//   - till vänster tanten med katten: vattnar, spanar bakom gardinen, lutar sig ut över en kudde när vädret är milt,
//     stickar, skakar duken och ställer tillbaka krukan som katten knuffar på;
//   - på balkongen farbrorn med älghornet på väggen: röker (under paraply när det regnar), dricker kaffe, talar i
//     telefon, läser tidningen, fyller i kupongen, dirigerar till radion och piskar mattan;
//   - till höger familjen: barnet ritar i imman på rutan, studsar, gömmer sig bakom gardinen, slår ballongen i luften och
//     vinkar åt dem som går förbi, och någon går av och an med den minsta;
//   - högre upp (i telefonen och i höga fönster) ett par som dansar och hänger upp en tavla, en som gympar, en med kikare,
//     en som putsar fönstret, en student och en som läser.
//
// Tanten och katten följer dem som går på trottoaren med blicken, och tanten och farbrorn pratar ibland med varandra från
// var sitt fönster. På nyårsnatten kommer de fram med hatt och glas och ser på raketerna, nästan alla vid tolvslaget.
//
// Mycket att upptäcka men lugnt (samma dag: "det ska vara fler grejor – men inte mer intensivt"): fönstren på en våning
// turas om, så att det för det mesta händer något i ett fönster i taget och ibland bara i kattens. Det mesta är stillsamt:
// någon står och ser ut, ett ljus brinner, en fågel sätter sig på blecket, nallen får sitta på brädan.
//
// Vad som händer räknas ur klockan (lagt): i block om BLOCK sekunder lottas våningens stunder ur dem som passar timmen,
// vädret och ljuset (nar), en gång var, med pauser emellan. Var och en är en funktion av sin egen tid (q)
// som säger var alla är och vad de gör, så att en stillbild (?rum-t) visar dem som de är då. Bara det som följer
// folket på gatan och lampornas ljus minns något från bild till bild (mjukt).
//
// Allt ritas i en egen duk ovanpå fasadens mörker (rf-grannar), innanför bågarna när fönstret är stängt (rutor), och bara de
// fönster där något rör sig ritas om. Rummen ses nedifrån gatan: den som går längre in sjunker bakom fönsterbrädan (sk, py).
//
//   RumFasadGrannar.bygg(V, v, L, G, fonster) → S (null när inget fönster syns): fonster [{ cx, yb, balkong }]
//   .rita(c, S, t, T, folk, { still, nu, syn }) ritar det som har rört sig: t tiden på gatan, T klockan (s), folk(t) →
//     [[x, dir]] de som går förbi; still: en fast bild, nu: allt, syn: rutan som syns när gatan går att dra
//   .dukar() de färdiga bilderna av rummen (bilden), så att deras minne kan lämnas tillbaka
//   S.R duken i världen { x, y, w, h }

window.RumFasadGrannar = (() => {
  const TAU = 2 * Math.PI;
  const CM = 2.07;          // enheter per cm (M i rum-fasad.js)
  const B = 190;            // fönstrets bredd och höjd (fonster i rum-fasad.js)
  const H = 330;
  const TV = -H + H * 0.32; // tvärposten: det under den går att öppna
  const RACK = -92;         // balkongräckets överkant
  const DJUP = 1000;        // hur långt bort ögat är (cm): större än i verkligheten, så att mer av rummen syns
  const OGA = 100;          // golvet över ögat, och fönsterbrädan över golvet (cm)
  const BRADA = 69;
  const LATT = matchMedia('(max-width: 700px), (max-height: 500px)').matches;

  const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const t = kl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mot = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  // upp mellan a och b, ned mellan c och d
  const puls = (t, a, b, c, d) => sm(a, b, t) * (1 - sm(c, d, t));
  // mjukt mellan hållpunkter: [t0, v0, t1, v1, …]
  function K(t, a) {
    if (t <= a[0]) return a[1];
    for (let i = 2; i < a.length; i += 2) {
      if (t < a[i]) return lerp(a[i - 1], a[i + 1], sm(a[i - 2], a[i], t));
    }
    return a[a.length - 1];
  }
  // två långsamma svängningar som aldrig upprepar sig riktigt
  const vaj = (t, w, f = 0) => 0.6 * Math.sin(t * w + f) + 0.4 * Math.sin(t * w * 1.62 + f * 2.3 + 1);
  // munnen på den som pratar, med pauser mellan orden
  const prat = (t, f = 0) => kl(0.35 + 0.45 * Math.sin(t * 11.3 + f) + 0.3 * Math.sin(t * 17.9 + f * 2)) * sm(-0.55, 0.1, Math.sin(t * 1.9 + f) + 0.5 * Math.sin(t * 3.1 + f));

  // ---------- rummen sedda nedifrån ----------
  //
  // d cm in från rutan: skalan (enheter per cm), och höjden i bilden för något h cm över golvet, från fönstrets underkant.
  const sk = (d) => (CM * DJUP) / (DJUP + d);
  const py = (h, d) => -(((OGA + h) * DJUP) / (DJUP + d) - OGA - BRADA) * CM;
  const px = (x, d) => x * sk(d);

  // ---------- färgerna i rummets ljus ----------
  //
  // Färgen c med ljuset (0…1), lampans värme och m mörkare, i steg så att samma färg inte räknas om för varje bild. Hur
  // ljust det är var i rummet: ljusI.
  let G = null;
  const FARG = new Map();
  function ton(c, ljus, varm, m) {
    const l = Math.round(ljus * 40);
    const w = Math.round(varm * 10);
    const n = `${c}${l},${w},${m}`;
    let f = FARG.get(n);
    if (!f) {
      f = G.mix(G.mix('#090a0e', c, l / 40), '#ffb45e', w / 10);
      if (m) f = G.mix(f, '#000000', m);
      if (FARG.size > 6000) FARG.clear();
      FARG.set(n, f);
    }
    return f;
  }

  // ---------- små former ----------

  function rund(c, x, y, w, h, r) {
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  const fyll = (c, f, rita) => { c.fillStyle = f; c.beginPath(); rita(c); c.fill(); };
  const streck = (c, f, w, rita) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); rita(c); c.stroke(); };
  const el = (c, x, y, rx, ry = rx, v = 0) => { c.moveTo(x + rx * Math.cos(v), y + rx * Math.sin(v)); c.ellipse(x, y, rx, ry, v, 0, TAU); };
  const poly = (c, p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
  // en avsmalnande lem mellan två leder
  function lem(c, x0, y0, r0, x1, y1, r1) {
    const a = Math.atan2(y1 - y0, x1 - x0);
    c.moveTo(x0 + r0 * Math.cos(a + Math.PI / 2), y0 + r0 * Math.sin(a + Math.PI / 2));
    c.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2);
    c.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2);
    c.closePath();
  }

  // ---------- människorna ----------
  //
  // Sedda framifrån, i centimeter med golvet i 0 som dem på gatan (figurDelar i rum-fasad.js), samma platta färger. B: hur
  // hen ser ut (k längden mot en vuxen, hk huvudet, ax axlarnas halva bredd, hud, har, fris, kl kläderna, …). P: ställningen –
  // x och d var i rummet (cm), ned hur mycket lägre hen är (sitter, lutar sig fram), lut åt sidan (grader), v huvudet åt
  // sidan (−1…1), n ned (−1…1), tl på sned (grader), h1 och h2 händerna (bildens vänstra och högra) i fönstrets enheter,
  // och ansiktet: oga (0 blundar), bryn, arg, le (−1…1), gap (0…1).

  // kroppens punkt (x, y) i cm → fönstrets enheter
  function pt(P, x, y) {
    const s = sk(P.d) * P.B.k;
    return [px(P.x, P.d) + (x + (P.vagg || 0)) * s, py(0, P.d) + (P.ned || 0) * sk(P.d) + (y + (P.bob || 0)) * s];
  }
  // armarna när de hänger, med gången (arm)
  const ned1 = (P) => pt(P, -P.B.ax - 2 - 0.15 * (P.arm || 0), -92 - 0.4 * Math.abs(P.arm || 0));
  const ned2 = (P) => pt(P, P.B.ax + 2 - 0.15 * (P.arm || 0), -92 - 0.4 * Math.abs(P.arm || 0));

  // Armbågen: ut och ned från kroppen. När handen pekar så att den skulle byta sida rätas armen ut i stället (den går
  // inåt eller utåt i bilden), så att armbågen aldrig hoppar.
  function arm(sx, sy, hx, hy, l1, l2, sida) {
    let dx = hx - sx;
    let dy = hy - sy;
    let D = Math.hypot(dx, dy) || 1e-3;
    const m = (l1 + l2) * 0.995;
    if (D > m) { dx *= m / D; dy *= m / D; D = m; }
    const a = kl((D * D + l1 * l1 - l2 * l2) / (2 * D), -l1, l1);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const ux = -dy / D;
    const uy = dx / D;
    const f = kl((ux * sida * 0.75 + uy * 0.66) * 2.4, -1, 1);
    return [sx + (dx / D) * a + ux * h * f, sy + (dy / D) * a + uy * h * f, sx + dx, sy + dy];
  }

  // Kroppen framifrån (y uppåt negativt): axlarna, midjan och höften
  function balen(c, B, m = 0) {
    const a = B.ax;
    const mg = B.mage || 0;
    c.moveTo(-4.6, -157);
    c.bezierCurveTo(-7, -152.5, -a + 3, -153, -a - 0.5, -146);
    c.bezierCurveTo(-a - 2, -138, -a + 1.5 - m, -128, -a + 2 - mg, -112);
    c.bezierCurveTo(-a + 1 - mg, -98, -a - 0.5 - mg * 0.6, -90, -a - 1, -52);
    c.lineTo(a + 1, -52);
    c.bezierCurveTo(a + 0.5 + mg * 0.6, -90, a - 1 + mg, -98, a - 2 + mg, -112);
    c.bezierCurveTo(a - 1.5 + m, -128, a + 2, -138, a + 0.5, -146);
    c.bezierCurveTo(a - 3, -153, 7, -152.5, 4.6, -157);
    c.closePath();
  }

  function kladerna(c, B, F, v) {
    const K0 = B.kl;
    fyll(c, F(K0.f), (c) => balen(c, B));
    const sk1 = F(K0.f, 0.2);
    const x = v * 3;
    if (K0.typ === 'randig') {
      c.save();
      c.beginPath();
      balen(c, B);
      c.clip();
      c.fillStyle = F(K0.f2);
      for (let y = -146; y < -52; y += 9) c.fillRect(-40, y, 80, 4.2);
      c.restore();
      streck(c, F(K0.f2), 2, (c) => c.arc(x * 0.5, -157, 6.4, 0.25, Math.PI - 0.25));
    } else if (K0.typ === 'kofta') {
      // koftan öppen över blusen, med knappar och halsband
      fyll(c, F(K0.f2), (c) => { c.moveTo(-5 + x * 0.4, -156); c.quadraticCurveTo(x * 0.6, -150, 5 + x * 0.4, -156); c.lineTo(5 + x, -110); c.lineTo(4 + x, -52); c.lineTo(-4 + x, -52); c.lineTo(-5 + x, -110); c.closePath(); });
      streck(c, sk1, 1, (c) => { c.moveTo(-5.5 + x * 0.5, -155); c.quadraticCurveTo(-6.5 + x, -130, -4 + x, -52); c.moveTo(5.5 + x * 0.5, -155); c.quadraticCurveTo(6.5 + x, -130, 4 + x, -52); });
      fyll(c, F('#f1e8d6'), (c) => { for (let i = 0; i < 7; i++) { const a = 0.35 + (i / 6) * (Math.PI - 0.7); el(c, x * 0.6 + Math.cos(a) * 6, -156 + Math.sin(a) * 6.5, 0.9); } });
    } else if (K0.typ === 'rock') {
      // morgonrocken: slagen korsas, och skärpet
      fyll(c, F(B.hud, 0.12), (c) => { c.moveTo(-4.6, -157); c.lineTo(4.6, -157); c.lineTo(x * 0.6, -137); c.closePath(); });
      streck(c, F(K0.f2), 4.2, (c) => { c.moveTo(-6, -156.5); c.quadraticCurveTo(-3 + x * 0.6, -140, 5 + x, -118); c.moveTo(6, -156.5); c.quadraticCurveTo(4 + x * 0.6, -146, x * 0.6 + 0.5, -136); });
      fyll(c, F(K0.f2), (c) => c.rect(-B.ax - 2, -106, 2 * B.ax + 4, 4.6));
      fyll(c, F(K0.f2, 0.12), (c) => { rund(c, 1 + x, -107, 5, 6.5, 1.5); c.rect(2 + x, -101, 2.2, 15); });
    } else if (K0.typ === 'linne') {
      // undertröjan med hängslen
      fyll(c, F(B.hud), (c) => { c.moveTo(-4.6, -157); c.bezierCurveTo(-7, -152.5, -B.ax + 3, -153, -B.ax - 0.5, -146); c.lineTo(-B.ax + 3, -138); c.quadraticCurveTo(-B.ax + 5, -148, -8, -151); c.quadraticCurveTo(x, -141, 8, -151); c.quadraticCurveTo(B.ax - 5, -148, B.ax - 3, -138); c.lineTo(B.ax + 0.5, -146); c.bezierCurveTo(B.ax - 3, -153, 7, -152.5, 4.6, -157); c.closePath(); });
      streck(c, F(K0.f2), 2.6, (c) => { c.moveTo(-9.5, -150.5); c.quadraticCurveTo(-11.5 + x * 0.6, -125, -10.5 + x, -88); c.moveTo(9.5, -150.5); c.quadraticCurveTo(11.5 + x * 0.6, -125, 10.5 + x, -88); });
      fyll(c, F('#3a3f4a'), (c) => c.rect(-B.ax - 3, -90, 2 * B.ax + 6, 40));
    } else if (K0.typ === 'skjorta') {
      fyll(c, F(K0.f2), (c) => { poly(c, [-5, -157, x * 0.5, -150, -7.5, -147.5]); poly(c, [5, -157, x * 0.5, -150, 7.5, -147.5]); });
      streck(c, sk1, 0.9, (c) => { c.moveTo(x * 0.5, -150); c.quadraticCurveTo(x, -120, x, -52); });
      fyll(c, sk1, (c) => { for (let y = -143; y < -60; y += 11) el(c, x * 0.9 + 1.8, y, 0.8); });
    } else if (K0.typ === 'trikå') {
      fyll(c, F(B.hud), (c) => { c.moveTo(-9, -153.5); c.quadraticCurveTo(x, -132, 9, -153.5); c.quadraticCurveTo(0, -158, -9, -153.5); });
      streck(c, F(K0.f2), 2, (c) => { c.moveTo(-B.ax + 2, -118); c.lineTo(B.ax - 2, -122); c.moveTo(-B.ax + 2, -112); c.lineTo(B.ax - 2, -116); });
    } else {
      // en enkel tröja: halslinningen
      streck(c, K0.f2 ? F(K0.f2) : sk1, 2.2, (c) => c.arc(x * 0.5, -157.5, 6.6, 0.2, Math.PI - 0.2));
    }
    if (B.mage) streck(c, sk1, 0.8, (c) => c.arc(x, -112, B.ax * 0.7, 0.5, Math.PI - 0.5));
  }

  // Byxorna och sockorna på den som bärs eller står på brädan, så att hela barnet syns
  function byxorna(c, B, F, f) {
    const a = B.ax;
    fyll(c, F(f), (c) => { c.moveTo(-a - 0.5, -90); c.quadraticCurveTo(0, -86, a + 0.5, -90); c.bezierCurveTo(a + 3, -70, a + 2, -50, a - 3, -30); c.lineTo(a - 12.5, -30); c.quadraticCurveTo(a - 12, -52, 0.6, -70); c.quadraticCurveTo(-a + 10, -52, -a + 11, -28); c.lineTo(-a + 1.5, -28); c.bezierCurveTo(-a - 4, -50, -a - 3, -70, -a - 0.5, -90); c.closePath(); });
    fyll(c, F('#efe9dc'), (c) => { rund(c, a - 13, -31, 10.5, 10, 4); rund(c, -a + 1, -29, 10.5, 10, 4); });
  }

  // Armen: ärmen till handleden (lang), halva överarmen (kort) eller ingen, med en mörk kant mot kroppen
  function armen(c, B, F, a, sida) {
    const [ex, ey, hx, hy, sx, sy] = a;
    const kf = B.kl.arm || B.kl.f;
    const lang = B.kl.arm0 !== 'kort' && B.kl.arm0 !== 'ingen';
    const hud = F(B.hud, 0.06);
    const tyg = F(kf, 0.1);
    const g = B.grov || 1;
    fyll(c, F(lang ? kf : B.hud, 0.42), (c) => { lem(c, sx, sy, 5.9 * g, ex, ey, 5.1 * g); lem(c, ex, ey, 5.1 * g, hx, hy, 3.9 * g); });
    fyll(c, lang ? tyg : hud, (c) => { lem(c, sx, sy, 5.2 * g, ex, ey, 4.4 * g); });
    fyll(c, lang ? tyg : hud, (c) => { lem(c, ex, ey, 4.4 * g, hx, hy, 3.2 * g); });
    if (B.kl.arm0 === 'kort') fyll(c, tyg, (c) => lem(c, sx, sy, 5.9 * g, lerp(sx, ex, 0.55), lerp(sy, ey, 0.55), 5.7 * g));
    return Math.atan2(hy - ey, hx - ex);
  }
  // Handen: handflatan och tummen, riktad som underarmen (oppen: fingrarna spretar, som när någon vinkar)
  function handen(c, B, F, x, y, r, sida, oppen = 0) {
    const g = B.grov || 1;
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(g, g * sida);
    fyll(c, F(B.hud, 0.02), (c) => {
      el(c, 2.6, 0, 4, 3.3);
      lem(c, 1.5, -2, 1.3, 4.5 - oppen, -4.2 - oppen * 1.6, 1.1);
      if (oppen > 0.05) for (const v of [-0.45, -0.15, 0.15, 0.45]) lem(c, 4.6, v * 5, 1.15, 5.5 + oppen * 4.2, v * (5 + oppen * 6.5), 0.95);
    });
    c.restore();
  }

  const HARFORM = {
    // bak: det som syns bakom huvudet, fram: över pannan. x: huvudets vridning, s svaj
    knut: {
      bak: (c, f, x) => fyll(c, f, (c) => { el(c, -x * 4, -13.5, 5.6, 5); el(c, 0, -1.5, 10.9, 11); }),
      fram: (c, f, x) => fyll(c, f, (c) => { c.moveTo(-10.4 - x, 1.5); c.bezierCurveTo(-12, -9, -7, -14, 0, -14); c.bezierCurveTo(7, -14, 12, -9, 10.4 - x, 1.5); c.bezierCurveTo(10 + x, -5, 5 + x * 5, -8.5, x * 5.5, -8.6); c.bezierCurveTo(-5 + x * 5, -8.5, -10 + x, -5, -10.4 - x, 1.5); }),
    },
    flint: {
      fram: (c, f, x) => fyll(c, f, (c) => {
        for (const s of [-1, 1]) {
          const q = s * 9.7 - x * 1.5;
          const w = kl(2.6 - s * x * 3.4, 0.5, 5);
          c.moveTo(q + s * 0.7, 2.6); c.quadraticCurveTo(q + s * 1.6, -5, q - s * 0.8, -6.8); c.quadraticCurveTo(q - s * w, -3, q - s * w * 0.7, 2.2); c.closePath();
        }
      }),
    },
    kort: {
      fram: (c, f, x) => fyll(c, f, (c) => { c.moveTo(-10 - x, 0.5); c.bezierCurveTo(-11.6, -10, -6.5, -14.2, 0.5, -14); c.bezierCurveTo(7.5, -14, 11.6, -9, 10 - x, 0.5); c.lineTo(8.7 + x * 0.8, -3.6); c.bezierCurveTo(8.4 + x * 1.5, -6.6, 5 + x * 4, -7.6, x * 5 + 1, -7); c.bezierCurveTo(-4 + x * 5, -6.4, -7.6 + x * 2, -7.4, -8.7 + x * 0.8, -3.6); c.closePath(); }),
    },
    page: {
      bak: (c, f, x) => fyll(c, f, (c) => { c.moveTo(-11.5, 12); c.bezierCurveTo(-14, -2, -10, -15, 0, -15); c.bezierCurveTo(10, -15, 14, -2, 11.5, 12); c.quadraticCurveTo(0, 14.5, -11.5, 12); }),
      fram: (c, f, x) => fyll(c, f, (c) => { c.moveTo(-11.2 - x, 9); c.bezierCurveTo(-13, -10, -7, -15, 0, -15); c.bezierCurveTo(7, -15, 13, -10, 11.2 - x, 9); c.bezierCurveTo(9.6 + x, 6, 9.8 + x, -2, 7.6 + x * 3, -6); c.quadraticCurveTo(x * 5, -3.4, -7.6 + x * 3, -6); c.bezierCurveTo(-9.8 + x, -2, -9.6 + x, 6, -11.2 - x, 9); }),
    },
    svans: {
      bak: (c, f, x, s) => { fyll(c, f, (c) => el(c, 0, -2, 10.6, 11)); streck(c, f, 5.4, (c) => { c.moveTo(-x * 8, -10); c.bezierCurveTo(-x * 16 - 5 + s, -10, -x * 15 - 8 + s * 2, 4, -x * 12 - 7 + s * 3.5, 13); }); },
      fram: (c, f, x) => HARFORM.knut.fram(c, f, x),
    },
    lockig: {
      bak: (c, f) => fyll(c, f, (c) => { for (let i = 0; i < 11; i++) { const a = Math.PI * (0.86 + (i / 10) * 1.28); el(c, Math.cos(a) * 11.5, -1 + Math.sin(a) * 11.5, 4.8); } for (const s of [-1, 1]) { el(c, s * 12, 4, 4.4); el(c, s * 11, 9, 3.8); } }),
      fram: (c, f, x) => fyll(c, f, (c) => { for (let i = 0; i < 8; i++) { const a = Math.PI * (1.08 + (i / 7) * 0.84); el(c, x * 2 + Math.cos(a) * 9.4, 0.5 + Math.sin(a) * 10.6, 3.6); } }),
    },
    rufs: {
      bak: (c, f) => fyll(c, f, (c) => el(c, 0, -2, 10.6, 11)),
      fram: (c, f, x, s) => fyll(c, f, (c) => { c.moveTo(-10.4 - x, 1); c.bezierCurveTo(-12.4, -9, -8, -14, -4 - s, -14.6); c.lineTo(-2.4 - s, -17.4); c.lineTo(0.6, -14.8); c.lineTo(4 + s, -16.8); c.lineTo(5.4, -13.6); c.bezierCurveTo(10, -12, 12, -7, 10.4 - x, 1); c.lineTo(8.6 + x, -4.4); c.lineTo(5.6 + x * 4, -7); c.lineTo(3.4 + x * 5, -4.2); c.lineTo(0.4 + x * 5, -7.2); c.lineTo(-2.6 + x * 5, -4); c.lineTo(-5.4 + x * 4, -7); c.lineTo(-8.6 + x, -4.2); c.closePath(); }),
    },
    tofsar: {
      bak: (c, f, x, s) => { fyll(c, f, (c) => el(c, 0, -2, 10.6, 11)); for (const q of [-1, 1]) fyll(c, f, (c) => el(c, q * 13.6 - x * 2, -4 + q * s * 0.6 + Math.abs(s), 4, 5.6, q * (0.5 - s * 0.12))); },
      fram: (c, f, x) => HARFORM.page.fram(c, f, x * 0.9),
    },
  };

  // Huvudet, med ansiktet vridet åt sidan (v) och nedåt (n): ögonen, brynen, näsan och munnen glider över det
  function huvudet(c, B, P, F, lager) {
    const v = kl(P.v || 0, -1, 1);
    const n = kl(P.n || 0, -1, 1);
    const s = P.svaj || 0;
    const hf = HARFORM[B.fris] || HARFORM.kort;
    const har = F(B.har);
    if (lager === 'bak') { if (hf.bak) hf.bak(c, F(B.har, 0.22), v, s); return; }
    if (P.rygg) {
      fyll(c, F(B.hud, 0.1), (c) => { for (const q of [-1, 1]) el(c, q * 9.8, 0.6, 1.8, 3); });
      fyll(c, har, (c) => { el(c, 0, -1.4, 9.8, 12.4); if (B.fris === 'page') { rund(c, -11.4, -6, 22.8, 18, 6); } });
      return;
    }
    const hud = F(B.hud);
    const mork = F(B.hud, 0.3);
    const fx = v * 5.4;
    const fy = n * 2.8;
    // öronen, det bortre döljs när huvudet vrids
    for (const q of [-1, 1]) if (q * v < 0.4 && B.fris !== 'page' && B.fris !== 'lockig' && B.fris !== 'tofsar') fyll(c, F(B.hud, 0.1), (c) => el(c, q * 9.6 - v * 3, 0.6 - fy * 0.4, 1.9, 3));
    fyll(c, hud, (c) => {
      const j = v * 2.6;
      c.moveTo(-9.5, -2);
      c.bezierCurveTo(-9.8, -9.6, -5.2, -12.2, 0, -12.2);
      c.bezierCurveTo(5.2, -12.2, 9.8, -9.6, 9.5, -2);
      c.bezierCurveTo(9.3, 5, 5.6 + j, 11, j, 11.8 + fy * 0.3);
      c.bezierCurveTo(-5.6 + j, 11, -9.3, 5, -9.5, -2);
    });
    if (B.kind) { c.globalAlpha *= 0.4; fyll(c, F('#e0605a'), (c) => { for (const q of [-1, 1]) if (q * v < 0.7) el(c, fx * 0.9 + q * 5, 3.6 + fy, 2.4, 1.8); }); c.globalAlpha /= 0.4; }
    // näsan
    const nx = fx * 1.12;
    if (Math.abs(v) > 0.22) fyll(c, F(B.hud, 0.14), (c) => { const q = Math.sign(v); c.moveTo(nx - q * 0.6, -2 + fy); c.quadraticCurveTo(nx + q * 1.6 + v * 2.2, 0.6 + fy, nx + q * 1.4 + v * 2.4, 2.6 + fy); c.quadraticCurveTo(nx + v, 3.9 + fy, nx - q * 0.8, 3.2 + fy); c.closePath(); });
    else streck(c, mork, 0.9, (c) => { c.moveTo(nx - 1.5, 2.6 + fy); c.quadraticCurveTo(nx, 4 + fy, nx + 1.5, 2.6 + fy); });
    // ögonen och brynen
    const oga = P.oga == null ? 1 : P.oga;
    const mk = F('#1f1714');
    const bryn = P.bryn || 0;
    const arg = P.arg || 0;
    const sm1 = 1 - 0.28 * Math.abs(v);
    for (const q of [-1, 1]) {
      const ex = fx + q * 4 * sm1;
      const ey = -1.6 + fy;
      if (Math.abs(ex) > 9.4) continue;
      if (oga > 0.2) fyll(c, mk, (c) => el(c, ex + (P.bx || 0) * 0.6, ey, 1.15 * (B.og || 1), 1.35 * oga * (B.og || 1)));
      else streck(c, mk, 0.85, (c) => { const g = (P.le || 0) > 0.4 ? 1 : -1; c.moveTo(ex - 1.7, ey + 0.4 * g); c.quadraticCurveTo(ex, ey - 0.9 * g, ex + 1.7, ey + 0.4 * g); });
      streck(c, F(B.bryn || B.har, 0.15), B.brynw || 1, (c) => { const y = ey - 3.5 - bryn * 1.7; c.moveTo(ex - q * 1.7, y + arg * 1.1 + 0.2); c.quadraticCurveTo(ex + q * 0.4, y - 0.7, ex + q * 2.1, y - arg * 0.8 + 0.4); });
    }
    if (B.glas) {
      streck(c, F(B.glas), 0.75, (c) => { for (const q of [-1, 1]) el(c, fx + q * 4.1 * sm1, -1.4 + fy, 3.2 * sm1, 3); c.moveTo(fx - 1, -1.8 + fy); c.lineTo(fx + 1, -1.8 + fy); c.moveTo(fx - 7.2 * sm1, -1.8 + fy); c.lineTo(-9.4 - v * 3, -0.6); c.moveTo(fx + 7.2 * sm1, -1.8 + fy); c.lineTo(9.4 - v * 3, -0.6); });
    }
    // munnen: mungiporna (le) och hur öppen den är (gap)
    const le = P.le || 0;
    const gap = kl(P.gap || 0);
    const mx = fx * 1.05;
    const my = 6.7 + fy;
    const mw = (2.7 + 0.7 * Math.abs(le) - 0.5 * gap * (le > 0.3 ? 0 : 1)) * (1 - 0.2 * Math.abs(v)) * (P.trut ? 0.5 : 1);
    if (gap > 0.06) {
      fyll(c, F('#4a1518', 0.2), (c) => { c.moveTo(mx - mw, my - le * 1.1); c.quadraticCurveTo(mx, my - 0.7 + le * 0.4, mx + mw, my - le * 1.1); c.quadraticCurveTo(mx + mw * 0.7, my + 1 + gap * 3.6, mx, my + 0.8 + gap * 3.9); c.quadraticCurveTo(mx - mw * 0.7, my + 1 + gap * 3.6, mx - mw, my - le * 1.1); });
      if (le > 0.35 && gap > 0.25) fyll(c, F('#efe6da'), (c) => { c.moveTo(mx - mw * 0.75, my - le * 0.6); c.quadraticCurveTo(mx, my, mx + mw * 0.75, my - le * 0.6); c.lineTo(mx + mw * 0.6, my + 0.8); c.quadraticCurveTo(mx, my + 1.4, mx - mw * 0.6, my + 0.8); c.closePath(); });
    } else streck(c, F(G.mix(B.hud, '#5a1e1a', 0.6), 0.15), 1, (c) => { c.moveTo(mx - mw, my - le * 1); c.quadraticCurveTo(mx, my + le * 1.3, mx + mw, my - le * 1); });
    if (P.tunga) fyll(c, F('#d9606a'), (c) => { rund(c, mx - 1.5, my + 0.4, 3, 1.2 + 3.6 * P.tunga, 1.4); });
    if (B.mustasch) fyll(c, F(B.mustasch), (c) => { c.moveTo(mx, my - 3); c.bezierCurveTo(mx + 3, -0.5 + my - 3, mx + 5.4 * sm1, my - 1.4, mx + 6 * sm1, my + 0.8); c.quadraticCurveTo(mx + 2.4, my - 0.2, mx, my - 1.1); c.quadraticCurveTo(mx - 2.4, my - 0.2, mx - 6 * sm1, my + 0.8); c.bezierCurveTo(mx - 5.4 * sm1, my - 1.4, mx - 3, my - 3.5, mx, my - 3); });
    if (B.skagg) fyll(c, F(B.skagg), (c) => { const j = v * 2.6; c.moveTo(-9.5, -1); c.bezierCurveTo(-10, 7, -6 + j, 14, j, 14.4); c.bezierCurveTo(6 + j, 14, 10, 7, 9.5, -1); c.bezierCurveTo(8, 3.5, 6 + fx * 0.6, 3.6, mx + 3.6, my - 2.6); c.quadraticCurveTo(mx, my - 3.6, mx - 3.6, my - 2.6); c.bezierCurveTo(-6 + fx * 0.6, 3.6, -8, 3.5, -9.5, -1); c.moveTo(mx - 2.6, my); c.quadraticCurveTo(mx, my + 2.4 + gap * 3, mx + 2.6, my); c.quadraticCurveTo(mx, my - 1.2, mx - 2.6, my); });
    if (P.hatt !== 'mossa' && hf.fram) hf.fram(c, har, v, s);
    if (B.fris === 'flint') { c.globalAlpha *= 0.3; fyll(c, F('#ffffff'), (c) => el(c, -2.5 - v * 2, -9, 2.6, 1.3, -0.4)); c.globalAlpha /= 0.3; }
    if (B.band) fyll(c, F(B.band), (c) => { c.moveTo(-10.5, -6.6); c.quadraticCurveTo(v * 4, -9.6, 10.5, -6.6); c.lineTo(10.3, -3.6); c.quadraticCurveTo(v * 4, -6.4, -10.3, -3.6); c.closePath(); });
    if (B.lurar) { streck(c, F('#1c1c20'), 1.6, (c) => c.arc(0, -1, 12, Math.PI * 1.05, -0.05 * Math.PI)); fyll(c, F('#e8762c'), (c) => { for (const q of [-1, 1]) if (q * v < 0.7) el(c, q * 11 - v * 2, 0.5, 2.4, 3.6); }); }
    if (P.hatt === 'mossa') { fyll(c, F(B.mossa || '#7a2f38'), (c) => { c.moveTo(-10.8, -3); c.bezierCurveTo(-12, -13, -6, -18, 0, -18); c.bezierCurveTo(6, -18, 12, -13, 10.8, -3); c.closePath(); }); fyll(c, F(B.mossa || '#7a2f38', 0.25), (c) => rund(c, -11.4, -6.6, 22.8, 5, 2.4)); fyll(c, F('#e8dfcf'), (c) => el(c, 0, -19, 3)); }
    if (P.hatt === 'strut') { const [f1, f2] = B.strut || ['#c8a03c', '#7a2f58']; fyll(c, F(f1), (c) => poly(c, [-6.4, -10, 6.4, -10, 0.8 + s, -30])); streck(c, F(f2), 1.6, (c) => { c.moveTo(-4.6, -15); c.lineTo(5, -14); c.moveTo(-2.8, -20); c.lineTo(3.4, -19.4); }); fyll(c, F(f2), (c) => el(c, 0.8 + s, -30, 2.2)); }
  }

  // Den som ritas: P (ovan). saker: [[1 eller 2, rita(c, F, vinkel), bakom]] det som hålls i handen, ritat i den i cm.
  function person(c, P, F0) {
    const Bn = P.B;
    const d = P.d;
    const F = (f, m = 0) => F0(f, d + 20, Math.round(kl(m + (P.mork || 0)) * 50) / 50);
    const s = sk(d) * Bn.k;
    const ox = px(P.x, d) + (P.vagg || 0) * s;
    const oy = py(0, d) + (P.ned || 0) * sk(d) + (P.bob || 0) * s;
    const andas = 0.45 * Math.sin((P.t || 0) * 1.7 + (Bn.fas || 0));
    const h = (q, i) => { const u = q || (i < 0 ? ned1(P) : ned2(P)); return [(u[0] - ox) / s, (u[1] - oy) / s]; };
    c.save();
    c.translate(ox, oy);
    c.scale(s, s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const lut = ((P.lut || 0) * Math.PI) / 180;
    const vrid = (x, y) => { const X = x; const Y = y + 92; return [X * Math.cos(lut) - Y * Math.sin(lut), X * Math.sin(lut) + Y * Math.cos(lut) - 92]; };
    const lyft = (P.axlar || 0) + andas;
    const [nx, ny] = vrid(0, -154 - lyft * 0.6);
    const hk = Bn.hk || 1;
    const huvud = (lager) => {
      c.save();
      c.translate(nx, ny);
      c.rotate(lut * 0.6 + ((P.tl || 0) * Math.PI) / 180);
      c.scale(hk, hk);
      c.translate((P.v || 0) * 0.8, -13 + (P.n || 0) * 0.9 + (P.kort || 0));
      huvudet(c, Bn, P, F, lager);
      c.restore();
    };
    const bara = P.bara;
    if (bara !== 'armar') huvud('bak');
    const armar = [[-1, P.h1, P.oppen1], [1, P.h2, P.oppen2]].map(([sida, u, op]) => {
      const [sx, sy] = vrid(sida * (Bn.ax - 3), -146 - lyft);
      const [hx, hy] = h(u, sida);
      const a = arm(sx, sy, hx, hy, 27.5, 24.5, sida);
      return { sida, a: [...a, sx, sy], op: op || 0, bakom: sida < 0 ? P.bak1 : P.bak2 };
    });
    const enArm = (A) => {
      const r = armen(c, Bn, F, A.a, A.sida);
      const [, , hx, hy] = A.a;
      const i = A.sida < 0 ? 1 : 2;
      const sak = (bakom) => { for (const [q, rita, b] of P.saker || []) if (q === i && Boolean(b) === bakom) { c.save(); c.translate(hx, hy); rita(c, F, r); c.restore(); } };
      sak(true);
      handen(c, Bn, F, hx, hy, r, A.sida, A.op);
      sak(false);
    };
    if (bara === 'armar') { for (const A of armar) if (!A.bakom) enArm(A); c.restore(); return; }
    for (const A of armar) if (A.bakom) enArm(A);
    c.save();
    c.translate(0, -92);
    c.rotate(lut);
    c.translate(0, 92 - lyft * 0.5);
    // halsen, i hakans skugga
    fyll(c, F(Bn.hud, 0.22), (c) => { c.rect(-4.4, -160, 8.8, 8); });
    if (P.byxor) { byxorna(c, Bn, F, P.byxor); c.beginPath(); c.rect(-60, -200, 120, 112); c.clip(); }
    kladerna(c, Bn, F, P.v2 == null ? (P.v || 0) * 0.35 : P.v2);
    c.restore();
    huvud('fram');
    if (bara !== 'kropp') for (const A of armar) if (!A.bakom) enArm(A);
    c.restore();
  }

  // ---------- katten ----------
  //
  // Från sidan, i cm med tassarna i 0, vänd åt höger (r = −1: åt vänster), med huvudet vänt ut mot gatan. hy och sy är
  // höftens och bogens höjd: står (22, 22), sitter (9, 24) eller ligger (8, 9); gang var i steget den är (null: står still).
  const KATTF = { f: '#cf8a45', m: '#a8652a', vit: '#f0e6d6', nos: '#d98a80', oga: '#a9b84a' };
  function katten(c, K, F0) {
    const { x, r = 1, hy = 9, sy = 24, len = 15, v = 0, n = 0, t = 0, gang = null, tass = null, oga = 1, slick = 0 } = K;
    const F = (f, m) => F0(f, 14, m);
    c.save();
    c.translate(x, 3 + (K.y || 0));
    c.scale(CM * r, CM);
    c.lineCap = 'round';
    const bx = -len / 2;
    const fx = len / 2;
    const liten = sm(17, 10, sy);
    // svansen, över brädans kant
    const sv = 1.5 * Math.sin(t * 1.3) + (K.sving || 0) * 4 * Math.sin(t * 4.2);
    if (gang == null) streck(c, F(KATTF.f, 0.12), 3, (c) => { c.moveTo(bx - 4, -hy + 4); c.bezierCurveTo(bx - 11, -2, bx - 12, -1, bx - 15 - sv * 0.4, -2.5 - Math.abs(sv) * 0.6); c.quadraticCurveTo(bx - 19 - sv * 0.5, -3 - sv, bx - 20 - sv * 0.4, -7 - sv * 1.4); });
    else streck(c, F(KATTF.f, 0.12), 3, (c) => { c.moveTo(bx - 5, -hy - 1); c.bezierCurveTo(bx - 10, -hy - 4, bx - 10, -hy - 14, bx - 12 + sv * 0.5, -hy - 20); });
    // benen
    const ben = (x0, y0, fas, m) => {
      const a = gang == null ? 0 : Math.sin(gang * TAU + fas);
      const upp = gang == null ? 0 : Math.max(0, Math.cos(gang * TAU + fas)) * 2.4;
      fyll(c, F(KATTF.f, m), (c) => { lem(c, x0, y0, 2.6, x0 + a * 4.5, -1.6 - upp, 1.7); el(c, x0 + a * 4.5 + 1.2, -1.3 - upp, 2.4, 1.5); });
    };
    const sitter = 1 - sm(12, 20, hy);
    if (sitter < 0.98) { c.globalAlpha *= 1 - sitter; ben(bx + 1, -hy + 3, 2.4, 0.3); ben(bx - 1, -hy + 3, 5.5, 0.12); c.globalAlpha /= 1 - sitter; }
    if (liten < 0.98) { ben(fx + 0.5, -sy + 4, 0, 0.3); if (!tass) ben(fx + 3, -sy + 4, 3.1, 0.06); }
    // kroppen, med ränder
    const kropp = (c) => { c.moveTo(bx - 6.6, -hy + 2); c.bezierCurveTo(bx - 7.5, -hy - 8, bx + 2, -hy - 9 - sitter * 2, (bx + fx) / 2, -(hy + sy) / 2 - 7.4); c.bezierCurveTo(fx - 2, -sy - 6.4, fx + 5, -sy - 6, fx + 6, -sy + 1); c.bezierCurveTo(fx + 6.4, -sy + 8 - liten * 4, fx + 2, -Math.max(1, sy - 11), (bx + fx) / 2, -Math.max(0.6, (hy + sy) / 2 - 7.5)); c.bezierCurveTo(bx - 2, -Math.max(0.3, hy - 8), bx - 6.4, -Math.max(0.3, hy - 8), bx - 6.6, -hy + 2); c.closePath(); };
    fyll(c, F(KATTF.f), kropp);
    c.save();
    c.beginPath();
    kropp(c);
    c.clip();
    streck(c, F(KATTF.m), 1.5, (c) => { for (let i = 0; i < 4; i++) { const u = i / 3; const X = lerp(bx - 2, fx - 3, u); const Y = lerp(-hy - 9, -sy - 8, u); c.moveTo(X, Y); c.quadraticCurveTo(X - 1.6, Y + 5, X - 0.4, Y + 8.5); } });
    fyll(c, F(KATTF.vit), (c) => el(c, fx + 5, -sy + 4, 3.6, 7 - liten * 3));
    c.restore();
    if (sitter > 0.02) { c.globalAlpha *= sitter; fyll(c, F(KATTF.f, 0.1), (c) => { el(c, bx - 0.5, -6.6, 6.4, 6.4); el(c, bx + 5.5, -1.4, 4, 1.6); }); c.globalAlpha /= sitter; }
    if (liten > 0.02) { c.globalAlpha *= liten; fyll(c, F(KATTF.vit), (c) => { el(c, fx + 7, -1.6, 4.2, 1.7); el(c, fx + 5, -1.3, 4, 1.4); }); c.globalAlpha /= liten; }
    // tassen: framför huvudet när den lyfts dit (fram), annars bakom hakan
    const tassen = () => { fyll(c, F(KATTF.m, 0.1), (c) => lem(c, fx + 3, -sy + 3, 3.2, tass[0], tass[1], 2.3)); fyll(c, F(KATTF.f), (c) => lem(c, fx + 3, -sy + 3, 2.6, tass[0], tass[1], 1.8)); fyll(c, F(KATTF.vit), (c) => el(c, tass[0] + 0.4, tass[1], 2.4, 2)); };
    if (tass && !K.fram) tassen();
    // huvudet, sett framifrån
    c.save();
    const hx = fx + 4.6 + (K.hdx || 0);
    const hyy = -sy - 8 + liten * 1.5 + (K.hdy || 0);
    c.translate(hx, hyy);
    c.rotate(K.tl || 0);
    c.scale(Math.sign(r) / Math.abs(r), 1);
    const ax = v * 2.4;
    const ay = n * 1.7;
    fyll(c, F(KATTF.f), (c) => { poly(c, [-6.2, -1.5, -6.4 - ax * 0.2, -9.6, -0.8, -5]); poly(c, [6.2, -1.5, 6.4 - ax * 0.2, -9.6, 0.8, -5]); el(c, 0, 0, 7, 6); });
    fyll(c, F(KATTF.nos, 0.2), (c) => { poly(c, [-5.3, -3.6, -5.6, -7.6, -2.6, -5]); poly(c, [5.3, -3.6, 5.6, -7.6, 2.6, -5]); });
    streck(c, F(KATTF.m), 0.9, (c) => { for (const q of [-1.6, 0, 1.6]) { c.moveTo(ax * 0.6 + q, -5.6); c.lineTo(ax * 0.7 + q * 0.8, -3.4); } });
    fyll(c, F(KATTF.vit), (c) => { el(c, ax - 1.3, 2.5 + ay, 2, 1.6); el(c, ax + 1.3, 2.5 + ay, 2, 1.6); el(c, ax, 3.8 + ay, 1.7, 1.2); });
    fyll(c, F(KATTF.nos), (c) => poly(c, [ax - 0.9, 1.2 + ay, ax + 0.9, 1.2 + ay, ax, 2.2 + ay]));
    if (slick > 0.05) fyll(c, F('#e07a80'), (c) => el(c, ax, 4.6 + ay + slick, 0.9, 1.3 * slick));
    for (const q of [-1, 1]) {
      const ex = ax + q * 2.7;
      if (oga > 0.2) { fyll(c, F(KATTF.oga), (c) => el(c, ex, -0.8 + ay, 1.5, 1.4 * oga)); fyll(c, '#0a0a0a', (c) => el(c, ex + v * 0.4, -0.8 + ay, 0.5, 1.2 * oga)); } else streck(c, F('#3a2414'), 0.7, (c) => { c.moveTo(ex - 1.4, -0.7 + ay); c.quadraticCurveTo(ex, 0.3 + ay, ex + 1.4, -0.7 + ay); });
    }
    streck(c, F('#f0e6d6', 0.1), 0.25, (c) => { for (const q of [-1, 1]) for (const k of [-0.5, 0.6]) { c.moveTo(ax + q * 2.6, 2.4 + ay); c.lineTo(ax + q * 9, 2 + ay + k * 2.2); } });
    c.restore();
    if (tass && K.fram) tassen();
    c.restore();
  }

  // ---------- sakerna ----------
  //
  // Det som hålls i handen ritas i den, i cm (saker i person), och det som står på fönsterbrädan i fönstrets enheter.

  const ITEM = {
    kanna: (lut) => (c, F) => {
      c.rotate(lut);
      streck(c, F('#a9693a', 0.25), 1.5, (c) => c.ellipse(-1, 6, 7.5, 8, 0, Math.PI * 1.08, Math.PI * 1.92));
      fyll(c, F('#b9743f'), (c) => { rund(c, -8, 5, 14, 13, 2); poly(c, [-7, 15, -21, 3.5, -20, 1.5, -7, 10]); });
      fyll(c, F('#d8965c'), (c) => { rund(c, -6.5, 6, 2.6, 11, 1.2); poly(c, [-22.6, 4.6, -19.6, 0, -18.6, 1, -21.6, 5.6]); });
    },
    kopp: (lut = 0) => (c, F) => {
      c.rotate(lut);
      c.scale(1.3, 1.3);
      streck(c, F('#2f5a7a', 0.15), 1.3, (c) => c.arc(4.6, -1.2, 2.6, -1.3, 1.5));
      fyll(c, F('#2f5a7a'), (c) => { c.moveTo(-4.4, -5.6); c.lineTo(4.4, -5.6); c.lineTo(3.6, 3.2); c.quadraticCurveTo(0, 4.4, -3.6, 3.2); c.closePath(); });
      fyll(c, F('#efe9dc'), (c) => c.rect(-4.2, -2.8, 8.4, 1.8));
    },
    lur: (sida) => (c, F) => {
      // en trådlös telefon från nittiotalet, med antennen uppdragen
      c.rotate(sida * 0.22);
      streck(c, F('#8a8d92'), 0.8, (c) => { c.moveTo(sida * 1.4, -9); c.lineTo(sida * 1.8, -23); });
      fyll(c, F('#24262b'), (c) => rund(c, -2.4, -10, 4.8, 19, 1.8));
    },
    cigg: (glod, sida) => (c, F) => {
      c.translate(sida * 1.5, -3);
      c.rotate(sida > 0 ? 0.25 : Math.PI - 0.25);
      fyll(c, F('#efe9dc'), (c) => c.rect(0, -0.65, 6.6, 1.3));
      fyll(c, glod > 0.3 ? '#ff8a3a' : '#c8501e', (c) => el(c, 7, 0, 0.8 + 0.35 * glod));
      if (glod > 0.05) { c.globalAlpha *= glod * 0.5; fyll(c, '#ff8a3a', (c) => el(c, 7, 0, 2.6)); c.globalAlpha /= glod * 0.5; }
    },
    borste: (dx) => (c, F) => { c.rotate(-0.1); fyll(c, F('#3f7fae'), (c) => rund(c, -12 + dx, -2.6, 15, 1.5, 0.7)); fyll(c, F('#f4f2ec'), (c) => c.rect(-12 + dx, -4.4, 4, 2)); },
    slev: (r) => (c, F) => { c.rotate(r); fyll(c, F('#c89a62'), (c) => { c.rect(-0.7, -20, 1.4, 22); el(c, 0, -21.5, 2.7, 3.8); }); },
    piska: (r) => (c, F) => { c.rotate(r); streck(c, F('#b98a52'), 1.3, (c) => { c.moveTo(0, 2); c.lineTo(0, -24); el(c, 0, -31, 6.6, 7); el(c, -3, -30, 3.4, 4.6); el(c, 3, -30, 3.4, 4.6); }); },
    glaset: (lut = 0) => (c, F) => { c.rotate(lut); fyll(c, F('#e9c65c'), (c) => { c.moveTo(-1.6, -12); c.lineTo(1.6, -12); c.lineTo(1, -4); c.lineTo(-1, -4); c.closePath(); }); streck(c, F('#eef4f8'), 0.6, (c) => { c.moveTo(-1.9, -14); c.lineTo(-1.1, -4); c.lineTo(1.1, -4); c.lineTo(1.9, -14); c.moveTo(0, -4); c.lineTo(0, 3); c.moveTo(-2, 3.4); c.lineTo(2, 3.4); }); },
    hantel: () => (c, F) => { fyll(c, F('#8a8f98'), (c) => c.rect(-8, -1, 16, 2)); fyll(c, F('#b8452e'), (c) => { rund(c, -10, -4, 4.4, 8, 1.4); rund(c, 5.6, -4, 4.4, 8, 1.4); }); },
    skrapa: () => (c, F) => { fyll(c, F('#3a6ea8'), (c) => c.rect(-1, -9, 2, 10)); fyll(c, F('#2a2c30'), (c) => c.rect(-11, -11, 22, 2.4)); },
    penna: () => (c, F) => { c.rotate(0.6); fyll(c, F('#2b5fae'), (c) => c.rect(-0.5, -8, 1.1, 11)); },
  };

  // en kruka på brädan (x i enheter): vagg bladens svaj, lut krukans lutning, drag när fönstret är öppet
  function krukan(c, K, F0, t, drag) {
    const F = (f, m) => F0(f, 12, m);
    c.save();
    c.translate(K.x + (K.dx || 0), 3);
    c.scale(CM * (K.s || 1), CM * (K.s || 1));
    c.rotate(K.lut || 0);
    const g = (K.vagg || 0) + 0.07 * drag * vaj(t, 1.1, K.x);
    c.lineCap = 'round';
    c.save();
    c.translate(0, -12);
    if (K.typ === 'pelargon') {
      const blad = [[-8, -5], [8, -6], [-5, -12], [5, -13], [0, -9], [-10, -10], [10, -11], [0, -17], [-6, -18], [6, -18.5]];
      streck(c, F('#4a6a36'), 0.9, (c) => { for (const [x, y] of blad) { c.moveTo(0, 0); c.quadraticCurveTo(x * 0.3, y * 0.6, x + y * -g, y); } c.moveTo(0, -4); c.lineTo(-3 + 23 * g, -23); c.moveTo(0, -4); c.lineTo(6 + 22 * g, -22); });
      blad.forEach(([x, y], i) => fyll(c, F(i % 2 ? '#4f7f3e' : '#3f6b35'), (c) => el(c, x - y * g, y, 4.3, 3.3, i)));
      for (const [x, y] of [[-3, -24.5], [6.4, -23.6]]) fyll(c, F('#c9342e'), (c) => { for (let i = 0; i < 6; i++) el(c, x - y * g + Math.cos(i * 1.05) * 2.4, y + Math.sin(i * 1.05) * 2, 1.7); });
    } else if (K.typ === 'amaryllis') {
      fyll(c, F('#4f7f3e'), (c) => { for (const q of [-1, 1]) { c.moveTo(q * 1, 0); c.bezierCurveTo(q * 5, -10, q * 10, -16, q * 13 + 12 * g, -12); c.bezierCurveTo(q * 9, -13, q * 5, -6, q * 3, 0); c.closePath(); } });
      streck(c, F('#6a8f4a'), 2, (c) => { c.moveTo(0, 0); c.quadraticCurveTo(0, -14, 26 * g, -26); });
      c.translate(26 * g, -27);
      fyll(c, F('#c22a2a'), (c) => { for (const a of [-2.5, -1.9, -1.2, -0.6, 0.1, 3.2]) el(c, Math.cos(a) * 5, Math.sin(a) * 4.4, 4.2, 1.9, a); });
      fyll(c, F('#e8d27a'), (c) => el(c, 0, -0.4, 1.2));
    } else if (K.typ === 'kaktus') {
      fyll(c, F('#4a7a4e'), (c) => { rund(c, -3.2, -19, 6.4, 20, 3.2); rund(c, -8.6, -13, 3.4, 8, 1.7); c.rect(-7.4, -8, 5, 3); rund(c, 5.2, -16, 3.4, 8, 1.7); c.rect(2.6, -11, 4.4, 3); });
      streck(c, F('#8ab08a'), 0.4, (c) => { for (const x of [-1.4, 1.4]) { c.moveTo(x, -17.5); c.lineTo(x, -1); } });
      if (K.tomte) { fyll(c, F('#b8262a'), (c) => poly(c, [-4, -17.5, 4, -17.5, 3.4, -25.6])); fyll(c, F('#efe9de'), (c) => { rund(c, -4.4, -19, 8.8, 2.4, 1.2); el(c, 3.6, -25.6, 1.4); }); }
    } else {
      // en stor bladväxt
      streck(c, F('#3f6b35'), 1, (c) => { for (const [x, y] of [[-12, -16], [11, -20], [0, -27], [-6, -24], [7, -11]]) { c.moveTo(0, 0); c.quadraticCurveTo(x * 0.2, y * 0.8, x - y * g, y); } });
      [[-12, -16, -0.5], [11, -20, 0.5], [0, -27, 0], [-6, -24, -0.3], [7, -11, 0.7]].forEach(([x, y, r], i) => fyll(c, F(i % 2 ? '#3f7a48' : '#35683e'), (c) => el(c, x - y * g, y - 2, 4, 7, r)));
    }
    c.restore();
    fyll(c, F(K.f || '#b8683f'), (c) => poly(c, [-6.4, -12, 6.4, -12, 5, 0, -5, 0]));
    fyll(c, F(K.f || '#b8683f', 0.14), (c) => c.rect(-7.2, -13, 14.4, 3.2));
    c.restore();
  }

  // adventsstaken i trä med sju ljus, eller stjärnan i papper, tända (on)
  function staken(c, x, F0, on) {
    const F = (f, m) => F0(f, 10, m);
    c.save();
    c.translate(x, 2);
    const y = [-22, -34, -46, -58, -46, -34, -22];
    if (on > 0.02) { const g = c.createRadialGradient(0, -52, 2, 0, -52, 74); g.addColorStop(0, `rgba(255,196,110,${0.4 * on})`); g.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = g; c.fillRect(-90, -140, 180, 145); }
    fyll(c, F('#c9a878'), (c) => { c.moveTo(-64, 0); c.lineTo(-64, -9); y.forEach((h, i) => { const X = -60 + i * 20; c.lineTo(X - 9, h + 14); c.lineTo(X + 9, h + 14); }); c.lineTo(64, -9); c.lineTo(64, 0); c.closePath(); });
    fyll(c, F('#c9a878', 0.3), (c) => c.rect(-66, -5, 132, 6));
    y.forEach((h, i) => {
      const X = -60 + i * 20;
      fyll(c, F('#f3ecdc'), (c) => c.rect(X - 2.2, h - 2, 4.4, 17));
      fyll(c, on > 0.02 ? '#fff0c4' : F('#e8dcc0'), (c) => { c.moveTo(X, h - 12); c.quadraticCurveTo(X + 3.6, h - 5, X, h - 1.6); c.quadraticCurveTo(X - 3.6, h - 5, X, h - 12); });
    });
    c.restore();
  }
  function stjarnan(c, x, y, F0, on) {
    const F = (f, m) => F0(f, 12, m);
    streck(c, F('#3a3a3a'), 1, (c) => { c.moveTo(x, -H); c.lineTo(x, y - 24); });
    if (on > 0.02) { const g = c.createRadialGradient(x, y, 4, x, y, 76); g.addColorStop(0, `rgba(255,170,90,${0.45 * on})`); g.addColorStop(1, 'rgba(255,150,80,0)'); c.fillStyle = g; c.fillRect(x - 80, y - 80, 160, 160); }
    const f1 = on > 0.02 ? G.mix('#c8482e', '#ffb060', 0.45 * on) : F('#c8482e');
    const f2 = on > 0.02 ? G.mix('#a83420', '#ff8a48', 0.35 * on) : F('#a83420');
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 7;
      const p = (r, b) => [x + Math.cos(a + b) * r, y + Math.sin(a + b) * r];
      fyll(c, f1, (c) => poly(c, [x, y, ...p(12, -TAU / 14), ...p(30, 0)]));
      fyll(c, f2, (c) => poly(c, [x, y, ...p(12, TAU / 14), ...p(30, 0)]));
    }
    if (on > 0.02) fyll(c, 'rgba(255,240,200,.75)', (c) => el(c, x, y, 5));
  }

  // tidningen, uppslagen mellan händerna (a och b), eller hopvikt mot mitten (vik 0…1); rubriken syns utifrån
  function tidningen(c, a, b, F, bladdra, rubrik) {
    const w = b[0] - a[0];
    const h = 74;
    const y = (a[1] + b[1]) / 2 - 22;
    const x = a[0] - 4;
    const W2 = w + 8;
    const m = x + W2 / 2;
    fyll(c, F('#e6e0d0', 0), (c) => { c.moveTo(m, y + 3); c.lineTo(x, y); c.lineTo(x + 1, y + h); c.lineTo(m, y + h + 3); c.lineTo(x + W2 - 1, y + h); c.lineTo(x + W2, y); c.closePath(); });
    fyll(c, F('#e6e0d0', 0.12), (c) => { c.moveTo(m, y + 3); c.lineTo(m, y + h + 3); c.lineTo(m + W2 * 0.08, y + h + 2); c.lineTo(m + W2 * 0.06, y + 2.5); c.closePath(); });
    // sista sidan till vänster, första sidan till höger
    const s0 = F('#2a2622', 0);
    const gr = F('#8a857a', 0);
    fyll(c, F('#7a2f38'), (c) => c.rect(m + W2 * 0.07, y + 7, W2 * 0.36, 7));
    c.fillStyle = s0;
    c.font = `800 ${(W2 * 0.115).toFixed(1)}px Fraunces, Georgia, serif`;
    c.textAlign = 'center';
    rubrik.forEach((r, i) => c.fillText(r, m + W2 * 0.25, y + 26 + i * W2 * 0.105, W2 * 0.37));
    fyll(c, gr, (c) => { for (let i = 0; i < 5; i++) { c.rect(m + W2 * 0.07, y + 50 + i * 4.4, W2 * (i === 4 ? 0.2 : 0.36), 1.6); } for (let i = 0; i < 12; i++) c.rect(x + W2 * 0.06, y + 9 + i * 4.8, W2 * (i % 4 === 3 ? 0.2 : 0.36), 1.6); });
    if (bladdra > 0.01 && bladdra < 0.99) { const q = Math.cos(bladdra * Math.PI); fyll(c, F('#f0eadb', 0.04), (c) => { c.moveTo(m, y + 3); c.quadraticCurveTo(m + q * W2 * 0.25, y - 7, m + q * W2 * 0.48, y - 4 + 4 * Math.abs(q)); c.lineTo(m + q * W2 * 0.48, y + h - 4 + 4 * Math.abs(q)); c.quadraticCurveTo(m + q * W2 * 0.25, y + h - 4, m, y + h + 3); c.closePath(); }); }
  }

  // röken eller ångan: små moln som stiger från (x, y) och driver med vinden; a hur mycket just nu
  function rok(c, x, y, t, a, dr, L, n = 6, st = 1) {
    if (a < 0.02) return;
    const f = L.dag > 0.4 ? '225,228,232' : '205,196,184';
    for (let i = 0; i < n; i++) {
      const u = ((t * 0.33 + i / n) % 1 + 1) % 1;
      c.fillStyle = `rgba(${f},${(a * 0.26 * Math.sin(Math.PI * Math.sqrt(u))).toFixed(3)})`;
      c.beginPath();
      el(c, x + dr * u * 34 + Math.sin(i * 2.4 + u * 5) * 4 * u, y - u * 46 * st, (2.4 + u * 9) * st, (2 + u * 7) * st);
      c.fill();
    }
  }
  // en puff ur munnen vid q0 (s i stunden)
  function puff(c, x, y, q, q0, sida, dr, L) {
    const u = (q - q0) / 3.4;
    if (u <= 0 || u >= 1) return;
    const f = L.dag > 0.4 ? '225,228,232' : '205,196,184';
    for (let i = 0; i < 6; i++) {
      const w = kl(u * 1.25 - i * 0.05);
      if (w <= 0 || w >= 1) continue;
      c.fillStyle = `rgba(${f},${(0.32 * (1 - w) * Math.min(1, w * 8)).toFixed(3)})`;
      c.beginPath();
      el(c, x + sida * (6 + 40 * Math.sqrt(w)) + dr * 30 * w * w + Math.sin(i * 1.9) * 6 * w, y - 4 - 30 * w * w + Math.cos(i * 2.7) * 5 * w, 3 + 13 * w, 2.4 + 9 * w);
      c.fill();
    }
  }

  // ---------- rummen ----------
  //
  // Nedifrån gatan ser man mest taket och överdelen av bakväggen (BAK cm in): lampan, tavlorna och hyllorna högt upp.
  const BAK = 400;
  const VAGG = py(290, BAK);
  const LAMPD = 180;
  const LAMPA = { x: 0, y: py(192, LAMPD) };

  function hylla(c, F, x, y, w, rader, R) {
    const f = ['#7a3b34', '#2f5a6a', '#b08a3c', '#4a6a3e', '#8a8478', '#5a3f6a', '#c9b48a', '#2e3a52'];
    fyll(c, F('#6a4a30', 0.1), (c) => c.rect(x - 3, y - 3, w + 6, rader * 26 + 4));
    for (let r = 0; r < rader; r++) {
      fyll(c, F('#3a281a'), (c) => c.rect(x, y + r * 26, w, 22));
      let X = x + 1;
      while (X < x + w - 6) {
        const b = 3 + R() * 4;
        const h = 14 + R() * 7;
        if (R() < 0.9) { fyll(c, F(f[(R() * 8) | 0]), (c) => c.rect(X, y + r * 26 + 22 - h, b, h)); }
        X += b + 0.6;
      }
    }
  }
  function tavla(c, F, x, y, w, h, f, oval) {
    fyll(c, F('#8a6a34'), (c) => (oval ? el(c, x, y, w / 2 + 3, h / 2 + 3) : c.rect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6)));
    fyll(c, F(f), (c) => (oval ? el(c, x, y, w / 2, h / 2) : c.rect(x - w / 2, y - h / 2, w, h)));
  }
  const RUM = {
    tant: { vagg: '#b9a58a', tak: '#e6dcc8', rita(c, F, w) {
      fyll(c, F('#a08a6e'), (c) => { for (let y = -214; y < 6; y += 22) for (let x = -88 + ((y / 22) & 1) * 11; x < 92; x += 22) { el(c, x, y, 2.6, 1.6, 0.7); el(c, x + 3, y - 4, 1.2); } });
      tavla(c, F, -58, -66, 26, 34, '#5e5346', true);
      fyll(c, F('#c9b094'), (c) => { el(c, -58, -72, 5.4, 6.4); c.rect(-66, -63, 16, 9); });
      tavla(c, F, -20, -78, 22, 28, '#6a5c4c', true);
      fyll(c, F('#c9b094'), (c) => { el(c, -20, -83, 4.6, 5.6); c.rect(-27, -75, 14, 7); });
      // väggklockan, som går rätt
      fyll(c, F('#5a3a22'), (c) => { rund(c, 40, -112, 34, 78, 5); poly(c, [38, -110, 57, -124, 76, -110]); });
      fyll(c, F('#efe6d0'), (c) => el(c, 57, -92, 12.5));
      streck(c, F('#1c140e'), 1.6, (c) => { const v = w.S.v; const a = (v.minut / 60) * TAU; const b = ((v.timme % 12) + v.minut / 60) * (TAU / 12); c.moveTo(57, -92); c.lineTo(57 + Math.sin(a) * 9.5, -92 - Math.cos(a) * 9.5); c.moveTo(57, -92); c.lineTo(57 + Math.sin(b) * 6, -92 - Math.cos(b) * 6); });
      fyll(c, F('#c9a24c'), (c) => el(c, 57, -52, 5));
    } },
    farbror: { vagg: '#7f8a72', tak: '#d8d2c2', rita(c, F, w) {
      // älghornet, med tomteluva i advent
      const x = 30;
      const y = -118;
      fyll(c, F('#5a3b22'), (c) => { rund(c, x - 13, y - 4, 26, 32, 9); });
      fyll(c, F('#c9b48e'), (c) => { for (const q of [-1, 1]) { c.moveTo(x + q * 3, y + 8); c.bezierCurveTo(x + q * 16, y + 8, x + q * 18, y - 2, x + q * 20, y - 6); c.lineTo(x + q * 22, y - 26); c.lineTo(x + q * 28, y - 12); c.lineTo(x + q * 34, y - 30); c.lineTo(x + q * 38, y - 11); c.lineTo(x + q * 47, y - 22); c.lineTo(x + q * 46, y - 2); c.bezierCurveTo(x + q * 40, y + 12, x + q * 22, y + 18, x + q * 3, y + 14); c.closePath(); } el(c, x, y + 11, 5, 6); });
      if (w.S.v.advent) { fyll(c, F('#b8262a'), (c) => { c.moveTo(x - 10, y + 6); c.quadraticCurveTo(x - 6, y - 22, x + 6, y - 26); c.quadraticCurveTo(x + 18, y - 24, x + 21, y - 10); c.quadraticCurveTo(x + 14, y - 16, x + 10, y + 6); c.closePath(); }); fyll(c, F('#efe9de'), (c) => { rund(c, x - 12, y + 2, 24, 6.4, 3); el(c, x + 21, y - 8, 4); }); }
      tavla(c, F, -52, -78, 40, 30, '#4d6a80');
      fyll(c, F('#3e5a3a'), (c) => poly(c, [-72, -63, -72, -74, -60, -80, -48, -72, -36, -78, -32, -74, -32, -63]));
      // radion på hyllan, med skalan tänd
      fyll(c, F('#5a3b22'), (c) => c.rect(-80, -19, 74, 4));
      fyll(c, F('#7a4a28'), (c) => rund(c, -66, -42, 44, 23, 3));
      fyll(c, F('#c9b48a'), (c) => c.rect(-62, -38, 20, 15));
      fyll(c, w.ln > 0.2 ? '#f0c060' : F('#8a7a50'), (c) => c.rect(-38, -37, 13, 5));
    } },
    familj: { vagg: '#d9bd72', tak: '#ece6d6', rita(c, F) {
      const bl = [['#f3efe6', '#c9342e', -58, -80, -0.05], ['#e6edf2', '#2b5fae', -24, -92, 0.04], ['#f4ecd2', '#3f7a48', 12, -76, -0.03]];
      for (const [f, g, x, y, r] of bl) { c.save(); c.translate(x, y); c.rotate(r); fyll(c, F(f), (c) => c.rect(-13, -16, 26, 32)); streck(c, F(g), 1.8, (c) => { if (x < -40) { el(c, 0, -6, 5); c.moveTo(0, -1); c.lineTo(0, 8); c.moveTo(-6, 2); c.lineTo(6, 2); c.moveTo(0, 8); c.lineTo(-5, 14); c.moveTo(0, 8); c.lineTo(5, 14); } else if (x < 0) { c.moveTo(-8, 12); c.lineTo(-8, -2); c.lineTo(0, -10); c.lineTo(8, -2); c.lineTo(8, 12); c.closePath(); } else { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; c.moveTo(-Math.cos(a) * 9, -Math.sin(a) * 9); c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); } } }); c.restore(); }
      fyll(c, F('#efe6d2', 0.1), (c) => c.rect(38, -46, 56, 4));
      fyll(c, F('#c9342e'), (c) => rund(c, 44, -60, 13, 14, 2));
      fyll(c, F('#2b5fae'), (c) => rund(c, 58, -56, 10, 10, 2));
      fyll(c, F('#9a6a3e'), (c) => { el(c, 78, -54, 7, 8); el(c, 78, -67, 6); el(c, 73, -72, 2.4); el(c, 83, -72, 2.4); });
    } },
    par: { vagg: '#8a5a50', tak: '#e2d8c8', rita(c, F, w) { hylla(c, F, 6, -94, 80, 4, G.rng(5)); w.tavla = true; } },
    student: { vagg: '#6f8794', tak: '#dcdcd6', rita(c, F, w) {
      fyll(c, F('#e9d9b0'), (c) => c.rect(-70, -118, 52, 72));
      fyll(c, F('#b8452e'), (c) => el(c, -44, -88, 17));
      fyll(c, F('#2a2622'), (c) => { c.rect(-64, -62, 40, 4); c.rect(-58, -55, 28, 3); });
      const on = w.ln > 0.2;
      streck(c, F('#2a2a2a'), 0.8, (c) => { c.moveTo(-92, -190); c.quadraticCurveTo(-46, -160, 0, -186); c.quadraticCurveTo(46, -160, 92, -190); });
      for (let i = 0; i < 11; i++) { const u = i / 10; const x = -88 + 176 * u; const y = -188 + 23 * Math.abs(Math.sin(u * TAU)); fyll(c, on ? ['#ffd27a', '#ff9a6a', '#9ad0ff'][i % 3] : F('#8a8a80'), (c) => el(c, x, y, 2.4)); }
      hylla(c, F, 20, -58, 66, 2, G.rng(8));
    } },
    gympa: { vagg: '#b98a94', tak: '#e8e0dc', rita(c, F) {
      fyll(c, F('#e8dcd2'), (c) => rund(c, -74, -130, 46, 120, 20)); fyll(c, F('#9aa8b2'), (c) => rund(c, -70, -126, 38, 112, 17));
      fyll(c, F('#f0e6da'), (c) => c.rect(20, -112, 50, 60)); fyll(c, F('#3a6ea8'), (c) => { el(c, 45, -96, 7); lem(c, 45, -88, 5, 45, -70, 3); lem(c, 45, -84, 2, 62, -98, 2); lem(c, 45, -84, 2, 29, -98, 2); });
    } },
    kikare: { vagg: '#7d7a5c', tak: '#dcd6c4', rita(c, F) {
      fyll(c, F('#e6dcc0'), (c) => c.rect(-78, -124, 74, 92));
      [['#7a4a2e', -60, -104], ['#2f5a7a', -36, -108], ['#3a3a3a', -58, -76], ['#8a3a2e', -30, -80], ['#5a6a3a', -50, -50], ['#b08a3c', -22, -52]].forEach(([f, x, y]) => fyll(c, F(f), (c) => { el(c, x, y, 7, 4.6, -0.3); el(c, x + 6, y - 5, 3.2); poly(c, [x - 5, y, x - 14, y + 4, x - 6, y + 3]); }));
      hylla(c, F, 14, -70, 74, 3, G.rng(12));
    } },
    putsar: { vagg: '#c9ccc4', tak: '#e9e8e2', rita(c, F) {
      fyll(c, F('#8fa8a0'), (c) => { rund(c, -90, -128, 84, 66, 2); rund(c, 6, -128, 84, 66, 2); });
      streck(c, F('#8fa8a0', 0.3), 1.6, (c) => { c.moveTo(-48, -128); c.lineTo(-48, -62); c.moveTo(48, -128); c.lineTo(48, -62); });
      streck(c, F('#aab0aa'), 1, (c) => { for (let y = -52; y < 0; y += 16) { c.moveTo(-95, y); c.lineTo(95, y); } for (let x = -88; x < 95; x += 16) { c.moveTo(x, -56); c.lineTo(x, 0); } });
    } },
    laser: { vagg: '#5e6a5a', tak: '#dad4c4', rita(c, F) { hylla(c, F, -92, -150, 184, 6, G.rng(21)); } },
    tom: { vagg: '#8f8a80', tak: '#dcd6ca', rita(c, F) { tavla(c, F, -30, -82, 44, 34, '#6a7a80'); } },
  };

  function lampan(c, w, F, ln) {
    const { x, y } = LAMPA;
    const typ = w.hem.lampa;
    if (!typ) return;
    const f = { skarm: '#e0b878', klot: '#f4eee2', plat: '#7a3a30', kula: '#f0e8d8' }[typ];
    const lyst = (m) => (ln > 0.02 ? G.mix(F(f), typ === 'plat' ? '#a8563e' : '#ffe6b4', m * ln) : F(f));
    streck(c, F('#3a322a'), 1.2, (c) => { c.moveTo(x, -H); c.lineTo(x, y - 14); });
    if (ln > 0.02) {
      const g = w.sken || (w.sken = (() => { const q = c.createRadialGradient(x, y + 4, 6, x, y + 4, 210); q.addColorStop(0, 'rgba(255,214,150,.62)'); q.addColorStop(0.35, 'rgba(255,196,120,.22)'); q.addColorStop(1, 'rgba(255,180,100,0)'); return q; })());
      c.globalAlpha = ln * (0.5 + 0.5 * w.kvall);
      c.fillStyle = g;
      c.fillRect(-B / 2, -H, B, H);
      c.globalAlpha = 1;
    }
    if (typ === 'skarm') { fyll(c, lyst(0.75), (c) => { c.moveTo(x - 15, y - 16); c.quadraticCurveTo(x, y - 20, x + 15, y - 16); c.quadraticCurveTo(x + 22, y - 2, x + 34, y + 8); c.lineTo(x - 34, y + 8); c.quadraticCurveTo(x - 22, y - 2, x - 15, y - 16); }); streck(c, F('#a87a3e'), 1.6, (c) => { for (let i = -33; i <= 33; i += 5.5) { c.moveTo(x + i, y + 8); c.lineTo(x + i, y + 14); } }); }
    else if (typ === 'klot') { fyll(c, lyst(0.85), (c) => el(c, x, y - 4, 27, 25)); streck(c, F('#d8ccb4'), 0.7, (c) => { for (const q of [-16, -8, 0, 8, 16]) { const r = 27 * Math.sqrt(1 - (q / 25) ** 2); c.moveTo(x - r, y - 4 + q); c.quadraticCurveTo(x, y - 1 + q, x + r, y - 4 + q); } }); }
    else if (typ === 'plat') { fyll(c, lyst(0.4), (c) => { c.moveTo(x - 6, y - 18); c.lineTo(x + 6, y - 18); c.quadraticCurveTo(x + 10, y - 4, x + 31, y + 5); c.lineTo(x - 31, y + 5); c.quadraticCurveTo(x - 10, y - 4, x - 6, y - 18); }); fyll(c, ln > 0.02 ? G.mix(F('#cfc6b4'), '#fff2cc', ln) : F('#cfc6b4', 0.2), (c) => el(c, x, y + 5, 26, 3.6)); }
    else fyll(c, lyst(0.85), (c) => el(c, x, y, 15));
  }

  // gardinerna: dg och dh hur mycket de är fördragna (0…1), svaj i draget från det öppna fönstret
  function gardinen(c, w, F0, t, dg, dh, svaj) {
    const g = w.hem.gardin;
    if (!g) return;
    const F = (f, m) => F0(f, 8, m);
    const ljus = w.ln * 0.18 * w.kvall;
    const f = (m) => G.mix(F(g.f, m), '#ffe0b0', ljus);
    if (g.typ !== 'rull') {
      for (const [q, dra] of [[-1, dg], [1, dh]]) {
        const w0 = 25 + 66 * dra;
        const s = svaj * 7 * Math.sin(t * 1.3 + q) + svaj * 3 * Math.sin(t * 2.9);
        const X = (u) => q * (92 - u);
        const n = 5;
        const kant = (y) => w0 * (1 - 0.16 * Math.sin((Math.PI * (y + H)) / H)) - q * s * ((y + H) / H) ** 2;
        fyll(c, f(0), (c) => { c.moveTo(X(-4), -H + 4); c.lineTo(X(w0), -H + 4); c.bezierCurveTo(X(kant(-H * 0.66)), -H * 0.66, X(kant(-H * 0.33)), -H * 0.33, X(kant(0)), 6); c.lineTo(X(-4), 6); c.closePath(); });
        streck(c, f(0.2), 2.2, (c) => { for (let i = 1; i < n; i++) { const u = i / n; c.moveTo(X(w0 * u), -H + 4); c.quadraticCurveTo(X(kant(-H / 2) * u), -H / 2, X(kant(0) * u), 6); } });
        if (g.rand) streck(c, F(g.rand), 3.4, (c) => { c.moveTo(X(w0 - 3), -H + 4); c.bezierCurveTo(X(kant(-H * 0.66) - 3), -H * 0.66, X(kant(-H * 0.33) - 3), -H * 0.33, X(kant(0) - 3), 6); });
        if (g.prick) fyll(c, F(g.prick), (c) => { for (let y = -300; y < 0; y += 26) for (let i = 0; i < 2 + 3 * dra; i++) el(c, X(8 + i * 12 + ((y / 26) & 1) * 5), y, 2.6); });
      }
      if (g.kappa) { fyll(c, f(0.06), (c) => { c.moveTo(-94, -H); c.lineTo(94, -H); c.lineTo(94, -H + 34); for (let i = 0; i < 8; i++) c.quadraticCurveTo(94 - i * 23.5 - 11.7, -H + 50, 94 - (i + 1) * 23.5, -H + 34); c.closePath(); }); streck(c, f(0.24), 1.4, (c) => { c.moveTo(-94, -H + 30); c.lineTo(94, -H + 30); }); }
    } else {
      const y1 = -H + 4 + (H * 0.36) * (1 + dg);
      fyll(c, f(0), (c) => c.rect(-94, -H, 188, y1 + H));
      fyll(c, f(0.24), (c) => { c.rect(-94, y1 - 6, 188, 6); });
      streck(c, f(0.3), 1.4, (c) => { c.moveTo(0, y1); c.lineTo(0, y1 + 14); });
    }
  }

  // ---------- fönstret ----------

  // rutorna mellan bågarna och spröjsen (samma mått som bågarna i rum-fasad.js)
  let RUTOR = null;
  function rutor() {
    if (RUTOR) return RUTOR;
    RUTOR = new Path2D();
    const m = TV + (0 - TV) / 2;
    for (const [y0, y1] of [[-H + 7, TV - 4], [TV + 4, m - 2], [m + 2, -7]]) for (const [x0, x1] of [[-B / 2 + 7, -4], [4, B / 2 - 7]]) RUTOR.rect(x0, y0, x1 - x0, y1 - y0);
    return RUTOR;
  }
  let OPPET = null;
  function oppet() {
    if (OPPET) return OPPET;
    OPPET = new Path2D();
    for (const [x0, x1] of [[-B / 2 + 7, -4], [4, B / 2 - 7]]) OPPET.rect(x0, -H + 7, x1 - x0, TV - 4 - (-H + 7));
    OPPET.rect(-B / 2 + 3, TV + 4, B - 6, -TV - 4);
    return OPPET;
  }
  // de två fönsterbågarna under tvärposten när de står öppna inåt (op 0…1)
  function bagarna(c, w, op) {
    const v = op * 1.42;
    const l = (B / 2 - 3) * Math.cos(v);
    const p = DJUP / (DJUP + 44 * Math.sin(v));
    const y0 = TV + 4;
    const yy = (y, u) => lerp(y, (y - 210) * p + 210, u);
    const f = w.bage;
    // (bågarna är lika smala som i det stängda fönstret när de börjar röra sig, så att inget hoppar)
    const n = sm(0, 0.3, op);
    const r = lerp(0.043, 0.08, n);
    for (const q of [-1, 1]) {
      const X = (u) => q * (B / 2 - 3 - l * u);
      const s = (u0, v0, u1, v1) => { c.moveTo(X(u0), yy(v0, u0)); c.lineTo(X(u1), yy(v0, u1)); c.lineTo(X(u1), yy(v1, u1)); c.lineTo(X(u0), yy(v1, u0)); c.closePath(); };
      c.fillStyle = w.S.L.dag > 0.3 ? `rgba(190,205,220,${0.12 * w.S.L.dag})` : 'rgba(255,220,170,.05)';
      c.beginPath();
      s(0, y0, 1, 0);
      c.fill();
      fyll(c, f, (c) => { s(0, y0, r, 0); s(1 - r, y0, 1, 0); s(0, y0, 1, y0 + 8 * n); s(0, -8, 1, 0); s(0, y0 / 2 - 2, 1, y0 / 2 + 2); });
    }
  }
  function racket(c, w) {
    c.strokeStyle = w.jarn;
    c.lineWidth = 3;
    c.stroke(w.stang);
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-B / 2 - 16, RACK);
    c.lineTo(B / 2 + 16, RACK);
    c.moveTo(-B / 2 - 16, -30);
    c.lineTo(B / 2 + 16, -30);
    c.stroke();
    if (w.S.v.snotackt) fyll(c, w.sno, (c) => rund(c, -B / 2 - 18, RACK - 6, B + 36, 6, 3));
  }

  // ---------- de som bor där ----------

  const TANT = { k: 0.9, ax: 17.5, hud: '#e6bc9c', har: '#cfcbc6', bryn: '#a8a29a', fris: 'knut', glas: '#5a4034', mage: 1, fas: 1, strut: ['#8a6ab0', '#e8c65a'], kl: { typ: 'kofta', f: '#7d689c', f2: '#e9dfc8' } };
  const FARB = { k: 1, ax: 21, hud: '#dba580', har: '#8d857c', fris: 'flint', mustasch: '#8d857c', brynw: 1.6, mage: 4.5, grov: 1.12, fas: 2, mossa: '#2f5a7a', strut: ['#c8a03c', '#2b5fae'], kl: { typ: 'rock', f: '#7a2f38', f2: '#d8b878' } };
  const FARBL = { ...FARB, kl: { typ: 'linne', f: '#ece7da', f2: '#a8342e', arm0: 'ingen' } };
  const BARN = { k: 0.68, hk: 1.3, ax: 14.5, hud: '#efc4a4', har: '#c08a48', fris: 'rufs', kind: true, og: 1.2, fas: 3, strut: ['#3f8a8a', '#e8c65a'], kl: { typ: 'randig', f: '#c9443a', f2: '#f0e8d8' } };
  const PAPPA = { k: 1.02, ax: 20, hud: '#d9a580', har: '#4e3424', fris: 'kort', skagg: '#4e3424', fas: 4, strut: ['#b8452e', '#efe6d0'], kl: { typ: 'skjorta', f: '#54758f', f2: '#6b8ca6' } };
  const MAMMA = { k: 0.95, ax: 17, hud: '#e8bd9c', har: '#6e4226', fris: 'svans', fas: 5, strut: ['#7a2f58', '#e8c65a'], kl: { typ: 'troja', f: '#3f7a68', f2: '#2f5f50' } };
  const HAN = { k: 1.03, ax: 20.5, hud: '#8a5a3c', har: '#1e1612', fris: 'kort', fas: 1.5, kl: { typ: 'skjorta', f: '#e2ddd0', f2: '#f2eee4' } };
  const HON = { k: 0.94, ax: 16.5, hud: '#e8bd9c', har: '#1e1612', fris: 'page', fas: 3.5, kl: { typ: 'troja', f: '#a8342e', arm0: 'kort' } };
  const STUD = { k: 0.96, ax: 16.5, hud: '#c98f68', har: '#2e1e14', fris: 'lockig', fas: 2.5, kl: { typ: 'troja', f: '#d9a03c', f2: '#8a5a1e' } };
  const GYMP = { k: 0.95, ax: 16.5, hud: '#ecc4a4', har: '#d8b060', fris: 'svans', band: '#e84a7a', fas: 0.5, kl: { typ: 'trikå', f: '#3a6ea8', f2: '#f0c43c', arm0: 'ingen' } };
  const KIK = { k: 1.01, ax: 19.5, hud: '#e2b08c', har: '#a8743a', fris: 'kort', skagg: '#a8743a', fas: 4.5, kl: { typ: 'skjorta', f: '#6a6f48', f2: '#7f8458' } };
  const PUTS = { k: 0.94, ax: 17.5, hud: '#e2b08c', har: '#8a4a2a', fris: 'knut', fas: 5.5, kl: { typ: 'troja', f: '#e8dfd0', f2: '#b8a890', arm0: 'kort' } };
  const LAS = { k: 0.98, ax: 19, hud: '#e8bd9c', har: '#e2ded6', fris: 'flint', skagg: '#e2ded6', glas: '#2a2622', brynw: 1.4, fas: 6, kl: { typ: 'kofta', f: '#5a4a34', f2: '#dcd6c8' } };

  // ---------- att gå och öppna ----------

  // Den som går mellan punkterna [[t, x, d], …] i rummet: gungar i takt med stegen, svänger armarna och ser dit hen går.
  function gar(Bn, q, pts, S) {
    let i = 0;
    while (i < pts.length - 2 && q > pts[i + 1][0]) i++;
    const [t0, x0, d0] = pts[i];
    const [t1, x1, d1] = pts[i + 1];
    const u = kl((q - t0) / (t1 - t0));
    const e = u * u * (3 - 2 * u);
    const dx = x1 - x0;
    const dist = Math.hypot(dx, d1 - d0);
    const fart = ((dist / (t1 - t0)) * 6 * u * (1 - u));
    const g = Math.min(1, fart / 40);
    const f = (Math.PI * dist * e) / 32;
    return { B: Bn, t: S.t, x: x0 + dx * e, d: d0 + (d1 - d0) * e, bob: -2.4 * g * Math.abs(Math.sin(f)), vagg: 1.5 * g * Math.sin(f), arm: 9 * g * Math.sin(f), svaj: 1.4 * g * Math.sin(f - 0.6), v: kl((dx / (t1 - t0)) / 34, -0.85, 0.85) * g, n: 0.1 * (1 - g), gang: g };
  }
  // Fönstret öppnas vid ta och stängs vid tb: hur öppet det är, och händerna på bågarna medan de rör sig (nar 0…1)
  const VRED = -98;
  function oppnas(q, ta, tb) {
    const op = puls(q, ta, ta + 1.7, tb, tb + 1.7);
    const l = (B / 2 - 3) * Math.cos(op * 1.42);
    const x = B / 2 - 3 - l;
    return { op, nar: Math.max(puls(q, ta - 0.7, ta, ta + 1, ta + 1.8), puls(q, tb - 0.3, tb + 0.5, tb + 1.7, tb + 2.4)), v: [-Math.max(5, x), VRED], h: [Math.max(5, x), VRED] };
  }
  // händerna på bågarna i stället för där de annars är
  function tarI(P, o) {
    if (o.nar < 0.01) return;
    P.h1 = mot(P.h1 || ned1(P), o.v, o.nar);
    P.h2 = mot(P.h2 || ned2(P), o.h, o.nar);
  }
  // blinkar då och då
  const blink = (t, f) => { const p = 3.1 + (f % 1.7); const u = (t + f * 1.9) % p; return u < 0.16 ? Math.abs(u - 0.08) / 0.08 : 1; };

  // ---------- stunderna ----------
  //
  // dur s, nar(S) hur ofta (0: inte nu), rita(q, S) → { folk: [P], op, gd: [vänster, höger gardin], inne: [[d, rita]], ute: [rita],
  // katt, kruka: [{ dx, lut, vagg }], undan (staken tas undan), imma, ln (lampan) }. S: t tiden, h timmen, fr(i) slump för
  // just den här stunden, folj(P) blicken mot den som går på gatan, regn, sno, temp, dr vinden, B den som bor där.

  const dagtid = (a, b) => (S) => (S.h >= a && S.h < b ? 1 : 0);
  const STUND = {
    // ---- tanten
    vattna: { dur: 20, nar: dagtid(7, 21), rita(q, S) {
      const P = gar(TANT, q, [[0, 88, 170], [3, 6, 62], [8.4, 6, 62], [9.6, 26, 62], [15, 26, 62], [15.4, 26, 62], [20, -96, 190]], S);
      const h1 = puls(q, 3, 4, 7.4, 8.3);
      const h2 = puls(q, 9.6, 10.6, 14, 15);
      const lut = -0.15 - 0.42 * puls(q, 3.9, 4.6, 6.8, 7.5) - 0.42 * puls(q, 10.5, 11.2, 13.5, 14.2);
      P.h1 = mot(mot(pt(P, -13, -108), [-30, -80], h1), [0, -82], h2);
      P.h2 = pt(P, 11, -112);
      P.n = Math.max(P.n, 0.55 * Math.max(h1, h2));
      P.v = lerp(P.v, -0.45, Math.max(h1, h2));
      P.le = 0.4;
      P.saker = [[1, ITEM.kanna(lut), true]];
      const s = sk(P.d) * TANT.k;
      const spets = [P.h1[0] + (-21 * Math.cos(lut) - 2.5 * Math.sin(lut)) * s, P.h1[1] + (-21 * Math.sin(lut) + 2.5 * Math.cos(lut)) * s];
      const rinner = Math.max(puls(q, 4.3, 4.6, 6.7, 7), puls(q, 10.9, 11.2, 13.4, 13.7));
      return { folk: [P], kruka: [{ vagg: 0.05 * h2 * Math.sin(q * 5) }, { vagg: 0.05 * h1 * Math.sin(q * 5) }],
        inne: rinner > 0.02 ? [[20, (c) => { c.globalAlpha = 0.7 * rinner; streck(c, '#cfe2ee', 1.3, (c) => { for (const o of [-1.4, 0.4]) { c.moveTo(spets[0] + o, spets[1]); c.quadraticCurveTo(spets[0] - 6 + o, spets[1] + 6, spets[0] - 8 + o + Math.sin(q * 20 + o), spets[1] + 26); } }); c.globalAlpha = 1; }]] : [] };
    } },
    kudden: { dur: 36, nar: (S) => (S.h >= 9 && S.h < 21 && !S.vat && S.temp > -1 ? (S.temp > 12 ? 3 : 1.4) : 0), rita(q, S) { return utOverKudden(q, S, 36, null); } },
    spana: { dur: 20, nar: (S) => (S.h >= 8 && S.h < 22 ? 1.5 : 0), rita(q, S) {
      const dra = K(q, [0, 0, 1.6, 0.4, 8.9, 0.4, 9.15, 0.22, 11, 0.36, 17.4, 0.36, 19.6, 0]);
      const fram = K(q, [1.4, 0, 3.4, 1, 8.9, 1, 9.2, 0, 11.6, 0, 13.6, 0.8, 16.8, 0.86, 17.8, 0]);
      const kant = -92 + 25 + 66 * dra;
      const P = { B: TANT, t: S.t, d: 26, x: (kant - 26 + 30 * fram) / sk(26), tl: -9 * fram };
      Object.assign(P, S.folj(P, 0.9));
      P.v = Math.max(P.v, 0.05);
      P.bryn = 0.5 * fram + 0.9 * puls(q, 8.5, 8.7, 9.2, 9.4);
      P.le = -0.25;
      P.h2 = [kant + 1, -104 + 3 * Math.sin(q)];
      P.h1 = pt(P, -14, -110);
      return { folk: [P], gd: [dra, 0], handen: fram > 0.05 ? [P.h2, TANT] : null, svaj: 0.5 * puls(q, 9, 9.2, 9.6, 12) };
    } },
    stickar: { dur: 34, nar: (S) => (S.h >= 10 && S.h < 22 ? 1.3 : 0), rita(q, S) {
      const P = gar(TANT, q, [[0, 86, 170], [2.6, 0, 56], [30.4, 0, 56], [34, 90, 170]], S);
      const sit = puls(q, 2.8, 4, 29.6, 30.6);
      P.ned = 9 * sit;
      const visar = puls(q, 21, 22.4, 26, 27.2);
      const w = sit * (1 - visar);
      const a = q * 7.2;
      P.h1 = mot(pt(P, -9 + 1.6 * Math.sin(a), -117 + 1.4 * Math.cos(a)), pt(P, -17, -134), visar);
      P.h2 = mot(pt(P, 9 + 1.6 * Math.cos(a), -117 + 1.2 * Math.sin(a)), pt(P, 17, -134), visar);
      if (sit < 0.05) { P.h1 = pt(P, -10, -116); P.h2 = pt(P, 10, -116); }
      const b = S.folj(P, 0.5);
      const upp = puls(q, 14, 14.6, 17, 17.8);
      P.v = lerp(lerp(P.v, 0.05, sit), b.v, upp);
      P.n = lerp(0.75 * w + 0.35 * visar, 0.35, upp);
      P.le = 0.2 + 0.5 * visar;
      P.tl = 5 * visar;
      const lang = 14 + 14 * sm(4, 28, q);
      const lapp = (c) => {
        const F = S.F;
        const [x0, y0] = P.h1;
        const [x1, y1] = P.h2;
        const h = lang * 2;
        fyll(c, F('#c9443a', 40), (c) => { c.moveTo(x0 + 2, y0); c.lineTo(x1 - 2, y1); c.lineTo(x1 - 1, y1 + h); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + h + 4, x0 + 1, y0 + h); c.closePath(); });
        fyll(c, F('#efe6d6', 40), (c) => { for (let i = 0; i < 3; i++) c.rect(Math.min(x0, x1) + 3, (y0 + y1) / 2 + 9 + i * 14, Math.abs(x1 - x0) - 6, 3.6); });
        streck(c, F('#c9ccd0', 30), 1.7, (c) => { c.moveTo(x0 - 11, y0 - 11 + 2 * Math.sin(a)); c.lineTo(x0 + 13, y0 + 2); c.moveTo(x1 + 11, y1 - 11 + 2 * Math.cos(a)); c.lineTo(x1 - 13, y1 + 2); });
      };
      // garnnystanet på brädan, som katten petar på
      const tass = puls(q, 10, 10.4, 10.7, 11.2) + puls(q, 12.4, 12.7, 13, 13.5) + puls(q, 25, 25.3, 25.6, 26);
      const rull = K(q, [0, 0, 10.4, 0, 11.6, -13, 12.7, -13, 14.4, -24, 25.3, -24, 27, -34, 30, -34, 33, 0]);
      P.saker = [];
      return { folk: [P], inne: [[P.d - 1, lapp]], nystan: { x: 24 + rull, r: rull / 9, till: [P.h2[0], P.h2[1] + 6], a: puls(q, 3.6, 4.4, 30, 31) },
        katt: { r: -1, hy: 9, sy: lerp(9, 17, puls(q, 9, 9.8, 14, 15.4) + puls(q, 24.3, 25, 26.5, 27.5)), tass: tass > 0.03 ? [10 + 4 * tass, -4 - 5 * Math.sin(tass * Math.PI)] : null, v: -0.6, n: 0.8, x: 62 } };
    } },
    duken: { dur: 18, nar: (S) => (S.h >= 8 && S.h < 19 && !S.vat && S.temp > -8 ? 0.8 : 0), rita(q, S) {
      const P = gar(TANT, q, [[0, 88, 170], [2.6, 0, 46], [4.6, 0, 40], [5.4, 0, -8], [12, 0, -8], [12.8, 0, 40], [15, 0, 42], [18, -92, 180]], S);
      const o = oppnas(q, 2.9, 13);
      const ute = puls(q, 5, 5.8, 11.6, 12.4);
      const sk0 = puls(q, 6, 6.6, 10.8, 11.6);
      const y = -70 + 13 * sk0 * Math.sin(q * 8.4);
      P.h1 = mot(pt(P, -9, -116), [-33, y], ute);
      P.h2 = mot(pt(P, 9, -116), [33, y + 2 * sk0 * Math.sin(q * 8.4 + 0.8)], ute);
      tarI(P, o);
      P.ned = 12 * ute;
      P.n = 0.4 * ute;
      P.le = -0.2 * sk0;
      const l = 78 * ute;
      const duk = (c) => {
        if (ute < 0.03) return;
        const F = S.Fu;
        const n = 8;
        const [x0, y0] = P.h1;
        const [x1, y1] = P.h2;
        const kant = (i, u) => { const f = i / n; return [lerp(x0 - 3, x1 + 3, f) + Math.sin(q * 8.4 - u * 2.6 + f * 3) * 5 * u * sk0, lerp(y0, y1, f) + 5 * Math.sin(Math.PI * f) * (1 - u) + l * u + Math.sin(q * 8.4 - 1.4 - u * 2.2 + f * 4) * 8 * u * sk0]; };
        const form = (ua, ub) => (c) => { for (let i = 0; i <= n; i++) { const p = kant(i, ua); if (i) c.lineTo(...p); else c.moveTo(...p); } for (let i = n; i >= 0; i--) c.lineTo(...kant(i, ub)); c.closePath(); };
        fyll(c, F('#f1ece0'), form(0, 1));
        for (const [a, b] of [[0.12, 0.2], [0.42, 0.5], [0.72, 0.8]]) fyll(c, F('#b8342e'), form(a, b));
        streck(c, F('#f1ece0', 0.2), 1.4, (c) => { for (const i of [2, 4, 6]) { c.moveTo(...kant(i, 0.05)); c.quadraticCurveTo(...kant(i, 0.5), ...kant(i, 1)); } });
        fyll(c, F('#d8c49a'), (c) => { for (let i = 0; i < 9; i++) { const u = (q - 6.2 - i * 0.55) / 0.9; if (u > 0 && u < 1) c.rect(-34 + ((i * 29) % 68), y0 + l + 60 * u * u, 1.8, 1.8); } });
      };
      return { folk: [{ ...P, ut: q > 5 && q < 12.6 }], op: o.op, undan: puls(q, 2, 2.8, 14.8, 15.6), ute: [duk] };
    } },
    krukan: { dur: 22, nar: () => 1.1, rita(q, S) {
      // katten knuffar krukan mot kanten, tanten kommer, och katten ser åt ett annat håll
      const slag = [4.6, 6.2, 7.6];
      const dx = -7 * (sm(4.6, 4.9, q) + sm(6.2, 6.5, q) + sm(7.6, 7.9, q)) + 21 * sm(12, 13, q);
      const tass = slag.reduce((a, s) => a + puls(q, s - 0.5, s, s + 0.12, s + 0.6), 0);
      const skak = slag.reduce((a, s) => a + (q > s ? Math.exp(-(q - s) * 3) * Math.sin((q - s) * 15) : 0), 0);
      const kx = K(q, [0.6, 62, 3.4, 4, 17, 4, 20, 62]);
      const gir = q > 0.6 && q < 3.4 ? (62 - kx) / 40 : q > 17 && q < 20 ? (kx - 4) / 40 : null;
      const kom = q > 8.4;
      const P = gar(TANT, q, [[8.6, 88, 150], [10, 22, 48], [17.6, 22, 48], [21.4, 98, 170]], S);
      P.bryn = 0.9 * puls(q, 9.4, 9.8, 12, 13);
      P.gap = Math.max(0.8 * puls(q, 9.5, 9.8, 10.6, 11), prat(q, 2) * puls(q, 13, 13.3, 16.2, 16.6));
      P.arg = 0.6 * puls(q, 12.6, 13, 16, 16.6);
      P.v = lerp(P.v, -0.55, puls(q, 9.6, 10, 16.6, 17.2));
      P.n = 0.6 * puls(q, 9.6, 10, 16.6, 17.2);
      const tar = puls(q, 10.8, 11.9, 13, 14);
      P.h1 = mot(pt(P, -16, -98), [-46 + dx, -20], tar);
      const hyt = puls(q, 13.2, 13.8, 16, 16.8);
      P.h2 = mot(pt(P, 16, -98), pt(P, 15 + 2.4 * Math.sin(q * 9), -140), hyt);
      return { folk: kom ? [P] : [], kruka: [{ dx, lut: -0.05 * skak, vagg: 0.12 * skak }],
        katt: { x: kx, r: q > 16.9 ? 1 : -1, gang: gir, hy: gir != null || q < 0.6 ? 21 : lerp(21, 9, sm(3.4, 3.9, q)), sy: gir != null ? 22 : 24, tass: tass > 0.03 ? [9 + 8 * tass, -20 + 6 * tass] : null, v: kom ? K(q, [8.4, -0.5, 9.2, 0.9, 16, 0.9, 17, 0]) : -0.8, n: kom ? -0.3 : 0.4, oga: puls(q, 13.6, 14, 15.2, 15.6) > 0.5 ? 0 : 1, sving: puls(q, 3.6, 4, 8.6, 9) } };
    } },
    klappar: { dur: 21, nar: dagtid(7, 23), rita(q, S) {
      const P = gar(TANT, q, [[0, -88, 160], [3, 6, 42], [17, 6, 42], [21, -92, 170]], S);
      const n = puls(q, 3, 4, 15.6, 16.6);
      const s = (Math.sin(q * 2.3) + 1) / 2;
      P.h2 = mot(pt(P, 15, -100), [lerp(58, 78, s), lerp(-46, -34, s)], n);
      P.h1 = pt(P, -15, -100);
      P.ned = 12 * n;
      P.lut = 5 * n;
      P.v = lerp(P.v, 0.6, n);
      P.n = 0.65 * n;
      P.le = 0.8 * n;
      P.gap = 0.6 * prat(q, 4) * puls(q, 5, 5.4, 9, 9.6);
      return { folk: [P], katt: { hy: 9 + 2.5 * n * (1 - s), sy: 24 - 1.5 * n, v: -0.35 * n, n: -0.7 * n, oga: n > 0.5 ? 0 : 1, sving: 0.6 * n, hdy: 1.2 * n * Math.sin(q * 2.3) } };
    } },
    tvatten: { dur: 17, nar: () => 0.7, rita(q) {
      const a = puls(q, 1, 1.6, 14.6, 15.4);
      const m = Math.sin(q * 5);
      const ora = puls(q, 5.4, 6, 7.4, 8) + puls(q, 10, 10.6, 12.4, 13);
      return { folk: [], katt: { hy: 9, sy: 24, r: -1, x: 58, tass: a > 0.05 ? [8 + 1.5 * a, lerp(lerp(-14, -26, a), -34 + 3 * m, ora)] : null, v: -0.3 * a, n: a * (0.9 - 0.5 * ora), tl: 0.25 * ora, slick: a * (1 - ora) * Math.max(0, m), oga: a > 0.4 ? 0.1 : 1, hdy: a * (1 - ora) * 0.8 * m, fram: true } };
    } },
    flugan: { dur: 16, nar: (S) => (S.temp > 9 ? 0.8 : S.sno ? 1 : 0), rita(q, S) {
      // en fluga på rutan (när det snöar: en flinga utanför), och katten som inte släpper den med blicken
      const x = 24 + 40 * vaj(q, 1.1, 1) + 8 * Math.sin(q * 3.7);
      const y = -78 + 24 * vaj(q, 1.5, 4) - 40 * sm(11.4, 13, q);
      const hopp = puls(q, 10.6, 10.9, 11.2, 11.9);
      return { folk: [], katt: { x: 50, r: -1, hy: lerp(9, 16, hopp), sy: lerp(24, 33, hopp), tass: hopp > 0.05 ? [lerp(4, 9, hopp), lerp(-10, -52, hopp)] : null, v: kl((x - 40) / 40, -1, 1), n: kl((y + 66) / 30, -1, 1), sving: 0.8, oga: 1, fram: true },
        ute: S.sno ? [(c) => fyll(c, 'rgba(240,245,250,.9)', (c) => el(c, x, y, 2.2))] : [(c) => { c.save(); c.clip(rutor()); fyll(c, S.F('#15120f', 5), (c) => { el(c, x, y, 1.9, 1.4, q); }); c.restore(); }] };
    } },

    // ---- farbrorn
    roker: { dur: 38, nar: (S) => (S.h >= 6.5 && S.h < 24 ? 2.2 : 0.8), rita(q, S) {
      const P = gar(S.B, q, [[0, 80, 170], [2.6, 6, 46], [5, 6, 42], [6.6, 0, -13], [30, 0, -13], [31.6, 4, 42], [33.8, 4, 44], [38, -96, 190]], S);
      const o = oppnas(q, 3, 32);
      const par = S.vat ? puls(q, 5.2, 6.2, 29.6, 30.4) : 0;
      const stod = puls(q, 7, 8.4, 28, 29.4);
      P.ned = 13 * stod;
      if (S.temp < 6) P.hatt = 'mossa';
      P.h1 = S.vat ? mot(ned1(P), [-26, -128 + 13 * stod], par) : mot(ned1(P), [-34 + 8 * stod, RACK - 7], stod);
      const D0 = [10, 16.4, 22.4, 26.6];
      const vid = D0.reduce((a, s) => a + puls(q, s - 0.9, s, s + 0.9, s + 1.8), 0);
      const glod = D0.reduce((a, s) => a + puls(q, s, s + 0.3, s + 0.8, s + 1.3), 0);
      const mun = pt(P, 6.5 + (P.v || 0) * 5, -157);
      const aska = puls(q, 19, 19.2, 19.6, 19.9) + puls(q, 24.6, 24.8, 25.2, 25.5);
      P.h2 = mot(mot(ned2(P), [34, RACK - 10 + aska * 2.4 * Math.sin(q * 26)], stod), mun, Math.min(1, vid));
      tarI(P, o);
      const b = S.folj(P, 0.75);
      P.v = lerp(P.v, b.v * (1 - 0.5 * vid), stod);
      P.n = lerp(0, b.n, stod);
      P.oga = vid > 0.6 ? 0.45 : blink(S.t, 2);
      const [mx, my] = pt(P, (P.v || 0) * 6, -158);
      P.gap = D0.reduce((a, s) => a + 0.35 * puls(q, s + 1.8, s + 2.1, s + 3, s + 3.5), 0);
      const tand = q > 8.8 && q < 28.2;
      P.saker = tand ? [[2, ITEM.cigg(0.25 + 0.75 * glod, 1)]] : [];
      const ute = [];
      if (par > 0.01) ute.push((c) => paraplyet(c, P.h1, par, S.Fu, S));
      ute.push((c) => {
        for (const s of D0) puff(c, mx, my, q, s + 1.9, P.v < -0.1 ? -1 : 1, S.dr, S.L);
        if (tand && vid < 0.4) rok(c, P.h2[0] + 14, P.h2[1] - 4, S.t, 0.55 * (1 - vid), S.dr, S.L, 5, 0.6);
        fyll(c, S.Fu('#c9c4ba'), (c) => { for (const s of [19.2, 24.8]) for (let i = 0; i < 3; i++) { const u = (q - s - i * 0.16) / 1.1; if (u > 0 && u < 1) c.rect(P.h2[0] + 14 + i * 2 + S.dr * 12 * u, P.h2[1] + 88 * u * u, 1.5, 1.5); } });
        if (q > 8.2 && q < 9.2) { const u = puls(q, 8.2, 8.3, 8.9, 9.2); c.fillStyle = `rgba(255,190,90,${0.9 * u})`; c.beginPath(); el(c, mun[0] + 12, mun[1] - 2, 2.2, 3.6); c.fill(); const g = c.createRadialGradient(mun[0], mun[1], 1, mun[0], mun[1], 34); g.addColorStop(0, `rgba(255,180,90,${0.4 * u})`); g.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = g; c.fillRect(mun[0] - 34, mun[1] - 34, 68, 68); }
      });
      return { folk: [{ ...P, ut: q > 5.6 && q < 31.2 }], op: o.op, ute, framme: stod > 0.02 || vid > 0.02 || par > 0.02 };
    } },
    kaffe: { dur: 25, nar: (S) => (S.h >= 6 && S.h < 21 ? (S.h < 11 ? 2 : 1) : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, -86, 170], [3, -2, 48], [20.6, -2, 48], [25, 92, 180]], S);
      const kl0 = [5.6, 10.6, 15.4];
      const dr = kl0.reduce((a, s) => a + puls(q, s - 0.9, s, s + 1, s + 1.9), 0);
      const tom = puls(q, 17.4, 18, 20, 20.6);
      P.h2 = mot(pt(P, 9, -121), pt(P, 2.5 + (P.v || 0) * 5, -152), dr);
      P.h1 = P.gang > 0.3 ? ned1(P) : mot(ned1(P), pt(P, -P.B.ax - 1, -101), sm(3, 4, q) * (1 - sm(20, 20.8, q)));
      const b = S.folj(P, 0.6);
      const st = puls(q, 3, 3.8, 20, 21);
      P.v = lerp(P.v, b.v * (1 - 0.7 * dr) * (1 - tom), st);
      P.n = lerp(0, lerp(b.n * 0.8, -0.35, dr), st) + 0.75 * tom;
      P.oga = dr > 0.7 ? 0 : blink(S.t, 1);
      P.le = 0.35 * (1 - tom) - 0.6 * tom;
      P.bryn = 0.6 * tom;
      const lut = -0.75 * dr * (0.6 + 0.4 * sm(0, 16, q)) - 1.9 * puls(q, 18.4, 18.8, 19.6, 20);
      P.saker = [[2, ITEM.kopp(lut)]];
      return { folk: [P], inne: [[P.d - 2, (c) => rok(c, P.h2[0], P.h2[1] - 12, S.t, 0.8 * (1 - dr) * (1 - sm(12, 17, q)), 0.2, S.L, 5, 0.55)]] };
    } },
    telefon: { dur: 32, nar: (S) => (S.h >= 8 && S.h < 22.5 ? 1.2 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 82, 150], [3.4, -12, 60], [7, -12, 60], [9.6, 14, 76], [13, 14, 76], [16, -8, 50], [26, -8, 50], [26.6, -8, 50], [32, 96, 180]], S);
      const bort = puls(q, 17, 17.4, 21, 21.8);
      const suck = puls(q, 22, 22.8, 25, 26);
      P.h2 = mot(pt(P, 10.5 + 2 * (P.v || 0), -163), pt(P, 33, -160), bort);
      const g = (0.5 + 0.5 * vaj(q, 2.4)) * (1 - bort) * (1 - suck) * sm(-0.2, 0.3, Math.sin(q * 0.9));
      P.h1 = mot(mot(ned1(P), pt(P, -24 - 5 * Math.sin(q * 3.1), -128 - 8 * Math.sin(q * 4.3)), g), pt(P, -2, -166), suck);
      P.gap = prat(q, S.fr(1) * 6) * (1 - bort) * (1 - suck);
      P.v = lerp(P.v, -0.45, bort) + 0.12 * vaj(q, 1.1);
      P.n += 0.25 * suck;
      P.bryn = 0.6 * vaj(q, 1.3, 2) + 0.6 * bort;
      P.arg = 0.4 * bort;
      P.le = 0.15 - 0.6 * bort;
      P.oga = suck > 0.4 ? 0 : bort > 0.4 ? 0.35 : blink(S.t, 3);
      P.saker = [[2, ITEM.lur(1)]];
      return { folk: [P] };
    } },
    tidning: { dur: 30, nar: (S) => (S.h >= 6.5 && S.h < 20 ? 1.4 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 86, 170], [3, 0, 54], [25.6, 0, 54], [30, 92, 180]], S);
      const upp = puls(q, 3, 4.2, 24.4, 25.8);
      const titt = puls(q, 11, 11.7, 14.6, 15.6);
      const skratt = puls(q, 20, 20.4, 22.6, 23.2);
      const y = lerp(-96, -134, upp) + 26 * titt + skratt * 1.4 * Math.sin(q * 17);
      P.h1 = pt(P, lerp(-11, -19.5, upp), y);
      P.h2 = pt(P, lerp(11, 19.5, upp), y);
      const b = S.folj(P, 0.7);
      P.v = lerp(P.v * (1 - upp), b.v, titt) + 0.1 * upp * (1 - titt) * Math.sin(q * 0.8);
      P.n = lerp(0.45 * upp, b.n * 0.6, titt) - 0.5 * skratt;
      P.bryn = 0.9 * titt + 0.5 * vaj(q, 0.7) * upp;
      P.le = 0.8 * skratt - 0.2;
      P.gap = 0.8 * skratt;
      P.oga = skratt > 0.5 ? 0 : blink(S.t, 1);
      const bl = q < 14 ? sm(8, 9, q) : sm(17.4, 18.4, q);
      return { folk: [P], inne: [[P.d - 1, (c) => { if (upp > 0.05) tidningen(c, P.h1, P.h2, (f, m) => S.F(f, P.d, m), bl, S.fr(2) < 0.5 ? ['BORTA', 'BÄST'] : ['KRYSS', 'IGEN']); }], [P.d - 2, (c) => { if (upp > 0.05) { fingrar(c, P.h1, P, S, -1); fingrar(c, P.h2, P, S, 1); } }]] };
    } },
    kupong: { dur: 30, nar: (S) => (S.h >= 9 && S.h < 23 ? 1.2 : 0), rita(q, S) {
      const vinst = S.fr(1) < 0.3;
      const P = gar(S.B, q, [[0, -86, 170], [3, 0, 50], [25.6, 0, 50], [30, 92, 180]], S);
      const las = puls(q, 3, 4, 17, 17.6);
      const klia = puls(q, 8, 8.6, 10.6, 11.4);
      const skriv = puls(q, 4.6, 5.2, 7.4, 8) + puls(q, 11.6, 12.2, 14.6, 15.2);
      P.h1 = pt(P, -7, lerp(-108, -127, las));
      P.h2 = mot(mot(pt(P, 13, -112), pt(P, -3 + 3 * Math.sin(q * 7), -128 + 2.4 * Math.sin(q * 11)), skriv), pt(P, 8 + 1.4 * Math.sin(q * 12), -178), klia);
      P.n = 0.75 * las * (1 - 0.7 * klia) - 0.4 * puls(q, 15.2, 15.6, 16.6, 17);
      P.v = lerp(P.v, 0.25 * klia, las);
      P.arg = 0.35 * las;
      P.bryn = 0.6 * klia;
      let boll = null;
      let kup = 1;
      if (vinst) {
        const j = puls(q, 17.4, 17.8, 22, 23);
        P.h1 = mot(P.h1, pt(P, -25, -192 + 5 * Math.sin(q * 11)), j);
        P.h2 = mot(P.h2, pt(P, 25, -192 - 5 * Math.sin(q * 11)), j);
        P.bob = -5 * j * Math.abs(Math.sin(q * 5.5));
        P.le = j;
        P.gap = 0.95 * j;
        P.oga = j > 0.5 ? 0 : 1;
        P.n = lerp(P.n, -0.5, j);
      } else {
        // knycklar ihop den och kastar den över axeln
        const kny = puls(q, 17.2, 17.8, 19, 19.4);
        kup = 1 - sm(17.3, 18.4, q);
        P.h1 = mot(P.h1, pt(P, -4 + 1.2 * Math.sin(q * 22), -122), kny);
        P.h2 = mot(P.h2, pt(P, 5 - 1.2 * Math.sin(q * 22), -122), kny);
        const kast = puls(q, 19.2, 19.7, 20, 21);
        P.h2 = mot(P.h2, pt(P, 24, -168), kast);
        P.le = -0.8 * puls(q, 16.8, 17.4, 24, 25);
        P.arg += 0.6 * kny;
        const g = puls(q, 21, 21.8, 24, 25);
        P.v += 0.35 * g * Math.sin(q * 5);
        P.oga = g > 0.5 ? 0 : blink(S.t, 1);
        const u = (q - 19.75) / 1.1;
        if (q > 18 && u < 1) boll = u < 0 ? [P.h2[0], P.h2[1] - 6, 1] : [P.h2[0] + 46 * u, P.h2[1] - 90 * u + 170 * u * u, 1 - 0.4 * u];
      }
      const rita = (c, F) => { c.rotate(0.06); fyll(c, F('#f0d668'), (c) => c.rect(-3, -14, 15 * kup, 20)); streck(c, F('#a8342e'), 0.5, (c) => { for (let i = 0; i < 7; i++) { c.moveTo(-1.6, -11 + i * 2.4); c.lineTo(-1.6 + 12 * kup, -11 + i * 2.4); } }); };
      P.saker = [...(kup > 0.05 ? [[1, rita, true]] : []), ...(q > 2.5 && q < 17.4 ? [[2, ITEM.penna()]] : [])];
      return { folk: [P], inne: boll ? [[P.d - 3 + 40 * (q > 19.75 ? 1 : 0), (c) => fyll(c, S.F('#f0d668', P.d), (c) => { const [x, y, s] = boll; poly(c, [x - 6 * s, y, x - 3 * s, y - 6 * s, x + 4 * s, y - 5 * s, x + 6 * s, y + 1 * s, x + 2 * s, y + 6 * s, x - 4 * s, y + 5 * s]); })]] : [] };
    } },
    dirigerar: { dur: 32, nar: (S) => (S.h >= 11 && S.h < 22 ? 1 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 86, 170], [2.8, 0, 56], [27.6, 0, 56], [32, -92, 180]], S);
      const a = puls(q, 3, 4, 26.4, 27.4);
      const stor = 0.45 + 0.55 * sm(6, 22, q);
      const w = q < 13 ? 2.6 * q : 2.6 * 13 + 3.9 * (q - 13);
      const slut = puls(q, 22.6, 23, 24.6, 25);
      const x = Math.sin(w * 0.5);
      const y = Math.abs(Math.sin(w * 0.5 + 0.8));
      P.h2 = mot(pt(P, 15, -104), mot(pt(P, 19 + 9 * x * stor, -138 - 30 * stor * y), pt(P, 22, -194), slut), a);
      P.h1 = mot(pt(P, -15, -104), mot(pt(P, -19 - 8 * Math.sin(w * 0.5 + 0.5) * stor, -134 - 24 * stor * Math.abs(Math.sin(w * 0.5 + 1.2))), pt(P, -22, -190), slut), a);
      P.lut = 4 * a * stor * Math.sin(w * 0.25) * (1 - slut);
      P.v = lerp(P.v, 0.45 * Math.sin(w * 0.25 + 0.6) * (1 - slut), a);
      P.n = a * (-0.35 * stor + 0.35 * Math.sin(w)) * (1 - slut) - 0.6 * slut;
      P.bryn = 0.8 * a * stor;
      P.oga = a > 0.5 && q < 25 ? 0 : blink(S.t, 2);
      const bock = puls(q, 25, 25.5, 26, 26.7);
      P.ned = 20 * bock;
      P.n += bock;
      P.le = 0.3 * a;
      P.saker = [[2, ITEM.slev(-0.25 + 0.5 * x * stor * a)]];
      return { folk: [P] };
    } },
    mattan: { dur: 27, nar: (S) => (S.h >= 9 && S.h < 17 && !S.vat ? 0.9 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 80, 170], [2.6, 0, 46], [4.6, 0, 42], [5.8, 0, -4], [21, 0, -4], [22.4, 0, 42], [24, 0, 44], [27, -94, 180]], S);
      const o = oppnas(q, 2.9, 22.6);
      const pa = puls(q, 5.8, 7.4, 19, 20.6);
      const sl = puls(q, 8, 8.4, 18, 18.6);
      const f = ((q - 8) / 0.95) % 1;
      const slag = sl * (f < 0.62 ? sm(0, 0.62, f) : 1 - sm(0.62, 0.78, f));
      if (S.temp < 6) P.hatt = 'mossa';
      P.h1 = mot(mot(pt(P, -12, -112), [-46, RACK - 5], pa), [-46, RACK - 5], sl);
      P.h2 = mot(mot(pt(P, 12, -112), [46, RACK - 5], pa * (1 - sl)), mot([40, -112], pt(P, 30, -178), slag), sl);
      tarI(P, o);
      P.lut = -3 * sl + 6 * slag;
      P.arg = 0.7 * sl;
      P.n = 0.45 * pa;
      P.le = -0.4 * sl;
      const traff = sl > 0.5 && q > 9 ? Math.exp(-(((f - 0.74 + 1) % 1) * 7)) : 0;
      P.saker = sl > 0.02 ? [[2, ITEM.piska(lerp(-2.2, 0.35, slag))]] : [];
      const matta = (c) => {
        if (pa < 0.02) return;
        const F = S.Fu;
        const y1 = RACK + 96 * pa;
        const bu = 7 * traff;
        fyll(c, F('#8a3a34'), (c) => { c.moveTo(-54, RACK - 4); c.lineTo(34, RACK - 4); c.lineTo(35, y1); c.quadraticCurveTo(-10, y1 + bu, -55, y1); c.closePath(); });
        fyll(c, F('#d8b878'), (c) => { c.rect(-50, RACK + 4, 80, 3); if (y1 > RACK + 14) c.rect(-50, y1 - 8, 80, 3); });
        if (pa > 0.5) fyll(c, F('#2f4a5e'), (c) => { for (const yy of [26, 50, 72]) if (RACK + yy < y1 - 10) for (const x of [-34, -10, 14]) poly(c, [x - 9, RACK + yy, x, RACK + yy - 9, x + 9, RACK + yy, x, RACK + yy + 9]); });
        streck(c, F('#efe6d0'), 1.2, (c) => { for (let x = -53; x < 35; x += 5) { c.moveTo(x, y1); c.lineTo(x + 0.6 * bu * Math.sin(x), y1 + 6); } });
      };
      const damm = (c) => { for (let i = 0; i < 11; i++) { const s = 8.7 + i * 0.95; const u = (q - s) / 1.7; if (u > 0 && u < 1) for (let j = 0; j < 4; j++) { c.fillStyle = `rgba(200,190,172,${(0.26 * (1 - u) * Math.min(1, u * 9)).toFixed(3)})`; c.beginPath(); el(c, -8 + j * 13 + S.dr * 46 * u + 14 * u * Math.sin(j * 2.4 + i), RACK + 32 + 9 * j - 26 * u, 5 + 16 * u, 4 + 12 * u); c.fill(); } } };
      return { folk: [{ ...P, ut: q > 5.2 && q < 22 }], op: o.op, ute: [matta, damm], framme: pa > 0.02 };
    } },
    tander: { dur: 19, nar: (S) => ((S.h >= 6 && S.h < 9.5) || S.h >= 21 ? 1.6 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 86, 160], [2.6, 0, 50], [15, 0, 50], [19, 90, 170]], S);
      const b = puls(q, 2.4, 3.2, 9.4, 10);
      const gurg = puls(q, 10.6, 11.2, 13.4, 14);
      const dx = 2.6 * Math.sin(q * 15) * b * (0.6 + 0.4 * Math.sin(q * 1.1));
      P.h2 = mot(pt(P, 14, -118), pt(P, 13 + dx + (P.v || 0) * 5, -157), b);
      P.h1 = mot(ned1(P), pt(P, -P.B.ax, -101), puls(q, 3, 4, 14, 15));
      const f = S.folj(P, 0.5);
      P.v = lerp(P.v, 0.15 + f.v * 0.7, b);
      P.n = 0.2 * b - 1 * gurg;
      P.gap = 0.3 * b + (0.65 + 0.25 * Math.sin(q * 26)) * gurg;
      P.oga = gurg > 0.5 ? 0 : blink(S.t, 1) * 0.8;
      P.saker = [[2, ITEM.borste(-3)]];
      P.skum = b;
      return { folk: [P], inne: [[P.d - 2, (c) => { const a = Math.max(b, 0.5 * gurg); if (a > 0.05) { const [x, y] = pt(P, P.v * 6, -160 + 0 * P.n); fyll(c, S.F('#f6f4ee', P.d), (c) => { for (const [i, j] of [[-3, 1], [0, 2], [3, 1], [1, 4]]) el(c, x + i * 1.6, y + j * 1.5, 2.6 * a, 2.1 * a); }); } }]] };
    } },
    stracker: { dur: 15, nar: (S) => (S.h >= 5.5 && S.h < 10 ? 1.6 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, -84, 160], [2.8, 0, 50], [11.4, 0, 50], [15, 90, 170]], S);
      const a = puls(q, 3, 4.8, 7, 8.2);
      P.h1 = mot(ned1(P), pt(P, -19 + 2 * Math.sin(q * 1.4), -204), a);
      P.h2 = mot(ned2(P), pt(P, 17, -207), a);
      const k = puls(q, 8.4, 9, 10.6, 11.4);
      P.h2 = mot(P.h2, pt(P, 5 + 3 * Math.sin(q * 9), -106), k);
      P.lut = 5 * a * Math.sin(q * 1.4);
      P.gap = 0.95 * a;
      P.n = -0.5 * a;
      P.oga = a > 0.25 ? 0 : 0.6;
      P.tl = 4 * a;
      return { folk: [P] };
    } },

    // ---- familjen
    imma: { dur: 30, nar: (S) => (S.h >= 7 && S.h < 20.5 ? 1.8 : 0), rita(q, S) {
      const P = gar(BARN, q, [[0, -78, 120], [2.4, -13, 16], [26, -13, 16], [30, -84, 130]], S);
      const andas = puls(q, 2.8, 3.4, 4.6, 5);
      const [form, punkter] = IMMA[(S.fr(1) * IMMA.length) | 0];
      const ta = 5.6;
      const tb = 14.6;
      const u = kl((q - ta) / (tb - ta));
      const p = langs(punkter, u);
      const rit = puls(q, 5, 5.6, 14.6, 15.4);
      const f = [36 + p[0] * 25, -84 + p[1] * 25];
      P.h2 = mot(pt(P, 13, -100), f, rit);
      P.h1 = mot(ned1(P), [-38, -12], puls(q, 3, 3.8, 24.6, 25.6));
      const klart = puls(q, 15.4, 16, 24, 25);
      P.v = lerp(P.v, lerp(0.75, -0.05, klart * (0.5 + 0.5 * Math.sin(q * 1.4))), sm(2.2, 3, q) * (1 - sm(25, 26, q)));
      P.n = 0.1 * rit;
      P.gap = 0.8 * andas + 0.6 * klart * sm(16, 16.4, q) * (1 - sm(18, 19, q));
      P.trut = andas > 0.3;
      P.le = 0.35 + 0.65 * klart;
      P.tl = -4 * rit;
      P.tunga = 0.35 * rit;
      P.bob = P.bob - 5 * klart * Math.abs(Math.sin(q * 6)) * (1 - sm(17.4, 18, q));
      P.oga = blink(S.t, 1);
      return { folk: [P], imma: { x: 36, y: -84, a: sm(3, 4.8, q) * (1 - sm(20, 28, q)), punkter, u: q < ta ? 0 : u, form } };
    } },
    studsar: { dur: 27, nar: (S) => (S.h >= 7 && S.h < 20 ? 1.4 : 0), rita(q, S) {
      const T0 = 0.86;
      const f = (q / T0) % 1;
      const m = Math.max(puls(q, 0, 0.1, 9.2, 9.6), puls(q, 17, 17.4, 26, 26.6));
      const hojd = 4 * f * (1 - f);
      const x = 13 * vaj(q, 0.9) + 14 * sm(16, 18, q);
      const P = { B: BARN, t: S.t, d: 120, x, ned: 34 - 62 * hojd * m, v: 0.4 * vaj(q, 1.7), n: 0.2 - 0.4 * hojd, svaj: 5 * (f - 0.5) * m, le: 0.9, gap: 0.75 * m, oga: blink(S.t, 1), tl: 8 * vaj(q, 1.4) };
      P.h1 = pt(P, -21 - 5 * hojd, -120 - 34 * hojd * m);
      P.h2 = pt(P, 21 + 5 * hojd, -120 - 34 * hojd * m);
      const gom = puls(q, 9.4, 10.2, 16, 16.8);
      if (gom > 0.01) { P.ned = lerp(P.ned, 14, gom); P.x = lerp(P.x, -21, gom); P.v = lerp(P.v, 0.7, gom); P.n = lerp(P.n, -0.35, gom); P.le = lerp(0.9, -0.3, gom); P.gap = 0; P.tl = -7 * gom; P.h1 = mot(P.h1, pt(P, -10, -84), gom); P.h2 = mot(P.h2, pt(P, 10, -84), gom); }
      const folk = [P];
      if (q > 8.4) {
        const M = gar(MAMMA, q, [[8.4, 86, 150], [10, 17, 92], [25, 17, 92], [27, 90, 160]], S);
        const hyt = puls(q, 10.2, 10.8, 13.4, 14);
        const smyg = puls(q, 14.2, 14.6, 16.4, 16.8);
        const hoppar = puls(q, 17.6, 18, 24.4, 25);
        const g = ((q + 0.3) / 0.72) % 1;
        M.ned = -26 * 4 * g * (1 - g) * hoppar;
        M.svaj += 4 * (g - 0.5) * hoppar;
        M.v = lerp(lerp(M.v, -0.55, puls(q, 9.8, 10.2, 14, 14.4)), 0.8 * Math.sin((q - 14.2) * 3), smyg);
        M.n = 0.4 * hyt;
        M.gap = Math.max(prat(q, 1) * hyt, 0.7 * hoppar);
        M.arg = 0.5 * hyt;
        M.le = -0.4 * hyt + 0.9 * hoppar + 0.4 * smyg;
        M.bryn = 0.6 * smyg;
        M.h1 = mot(mot(pt(M, -17, -100), pt(M, -16 + 2.4 * Math.sin(q * 8), -142), hyt), pt(M, -24, -150 - 20 * g), hoppar);
        M.h2 = mot(pt(M, 19, -101), pt(M, 24, -150 - 20 * g), hoppar);
        M.oga = blink(S.t, 2);
        folk.push(M);
      }
      return { folk };
    } },
    kurragomma: { dur: 30, nar: (S) => (S.h >= 8 && S.h < 20 ? 1.3 : 0), rita(q, S) {
      // barnet bakom den högra gardinen, och någon som letar på fel ställe
      const dh = K(q, [0, 0, 1.4, 0.55, 19, 0.55, 19.8, 0, 30, 0]);
      const titt = puls(q, 3, 3.6, 4.8, 5.1) + puls(q, 11, 11.6, 13, 13.3);
      const P = { B: BARN, t: S.t, d: 16, x: lerp(27, 13, titt) + 0.5 * Math.sin(q * 9) * puls(q, 7, 7.4, 9.6, 10), v: -0.5 * titt, le: 0.9, tl: -10 * titt, gap: 0.5 * titt };
      P.h1 = titt > 0.05 ? [92 - 25 - 66 * dh - 2, -56] : pt(P, -9, -108);
      P.h2 = pt(P, 9, -108);
      const hittad = puls(q, 19.2, 19.7, 25.6, 26.4);
      if (q > 19) { P.x = K(q, [19, 27, 20.4, 20, 25.6, 20, 29, 80]); P.d = K(q, [19, 16, 25.6, 24, 29, 120]); P.gap = 0.9 * hittad; P.bob = -7 * hittad * Math.abs(Math.sin(q * 6)); P.h1 = mot(pt(P, -9, -100), pt(P, -22, -170), hittad); P.h2 = mot(pt(P, 9, -100), pt(P, 22, -170), hittad); P.v = -0.4; }
      const folk = [P];
      if (q > 4.4 && q < 29.6) {
        const F = gar(PAPPA, q, [[4.4, -88, 120], [6.8, -12, 90], [9.6, -12, 90], [12, 82, 150], [14, 86, 150], [16.4, -4, 70], [18.4, -10, 52], [25.4, -10, 52], [29.4, 78, 150]], S);
        const letar = puls(q, 6.6, 7.2, 9.4, 9.8);
        F.v = lerp(F.v, 0.8 * Math.sin((q - 6.6) * 2.4), letar);
        const klia = puls(q, 7.4, 7.9, 9.2, 9.6);
        F.h2 = mot(ned2(F), pt(F, 9, -178 + Math.sin(q * 13)), klia);
        F.n = 0.5 * puls(q, 7, 7.6, 8.2, 8.8);
        const ser = puls(q, 16.8, 17.3, 25, 25.8);
        F.v = lerp(F.v, 0.65, ser);
        F.n = lerp(F.n, 0.45, ser);
        F.bryn = 0.9 * puls(q, 16.8, 17.1, 19, 20);
        F.le = 0.2 + 0.7 * ser;
        F.gap = 0.8 * hittad * Math.max(0, Math.sin(q * 5));
        const drar = puls(q, 18, 19, 19.6, 20.2);
        F.h2 = mot(F.h2, [40, -120], drar);
        F.h1 = ned1(F);
        const kram = puls(q, 20.4, 21.2, 25, 25.8);
        if (kram > 0) { F.h2 = mot(F.h2, [54, -84], kram); F.ned = 12 * kram; }
        F.oga = blink(S.t, 2);
        folk.push(F);
      }
      return { folk, gd: [0, dh], svaj: 0.35 * puls(q, 6.8, 7.2, 9.8, 10.2) + 0.6 * puls(q, 19, 19.3, 20, 22) };
    } },
    grimas: { dur: 19, nar: (S) => (S.h >= 7 && S.h < 20.5 ? 1 : 0), rita(q, S) {
      const P = gar(BARN, q, [[0, 70, 120], [2.2, 0, 14], [2.8, 0, 3], [12.6, 0, 3], [15, 0, 20], [19, 78, 130]], S);
      const n = puls(q, 2.6, 3.2, 12.2, 13);
      const ner = puls(q, 11.6, 13.6, 15, 16);
      P.h1 = mot(ned1(P), [-44, -88 + 30 * ner], n);
      P.h2 = mot(ned2(P), [44, -88 + 30 * ner], n);
      P.oppen1 = n;
      P.oppen2 = n;
      P.v = lerp(P.v, 0.25 * vaj(q, 1.6), n);
      P.tl = 7 * n * vaj(q, 1.1, 1);
      P.n = -0.15 * n;
      P.tunga = puls(q, 4, 4.3, 5.4, 5.7) + puls(q, 7.4, 7.7, 10, 10.4);
      P.gap = 0.75 * P.tunga;
      P.le = 0.4 * n;
      P.oga = puls(q, 7.4, 7.7, 10, 10.4) > 0.4 ? 0 : blink(S.t, 1);
      P.bryn = n * vaj(q, 2.3);
      P.ned = 9 * ner;
      const folk = [P];
      if (q > 9.4) {
        const M = gar(MAMMA, q, [[9.4, 88, 130], [11, 10, 52], [15, 10, 52], [19, 92, 150]], S);
        const tar = puls(q, 11, 11.6, 14.8, 15.6);
        M.h1 = mot(ned1(M), pt(P, -10, -146), tar);
        M.h2 = mot(ned2(M), pt(P, 11, -146), tar);
        M.v = lerp(M.v, -0.15, tar);
        M.n = 0.6 * tar;
        M.le = -0.1;
        M.gap = prat(q, 3) * puls(q, 10.4, 10.8, 13, 13.4);
        M.bryn = 0.5;
        M.oga = blink(S.t, 2);
        folk.push(M);
      }
      return { folk };
    } },
    ballong: { dur: 27, nar: (S) => (S.h >= 8 && S.h < 20.5 ? 1.3 : 0), rita(q, S) {
      const T0 = 2.3;
      const i = Math.floor(q / T0);
      const f = q / T0 - i;
      const bx = (n) => 44 * (G.rng(n * 13 + 5)() - 0.5) * 2;
      const slut = q > 23;
      const x = lerp(bx(i), bx(i + 1), f);
      const tag = sm(22.4, 23, q);
      const y = lerp(-128 - 92 * 4 * f * (1 - f) * (1 - 0.25 * f), -176, tag);
      const mal = lerp(bx(i), bx(i + 1), sm(0.15, 0.85, f)) / sk(70) * 0.8;
      const h = Math.max(1 - sm(0, 0.18, f), sm(0.86, 1, f));
      const P = { B: BARN, t: S.t, d: 70, x: slut ? lerp(mal, -10, sm(23, 24, q)) : mal, v: kl((x / 2 - mal) / 20, -0.6, 0.6), n: -0.6, le: 0.8, gap: 0.5 * h, bob: -13 * h * (1 - tag) - 2 * Math.abs(Math.sin(q * 5)) * (1 - h), oga: blink(S.t, 1), svaj: 2 * vaj(q, 3) };
      if (q < 1.6) P.x = lerp(-82, P.x, sm(0, 1.6, q));
      const till = [x, y + 21];
      P.h1 = mot(pt(P, -17, -122), till, x < px(P.x, P.d) ? h * (1 - tag) : 0);
      P.h2 = mot(pt(P, 17, -122), till, x >= px(P.x, P.d) ? h * (1 - tag) : 0);
      const folk = [P];
      if (q > 20) {
        const M = gar(PAPPA, q, [[20, 88, 160], [22.4, 18, 96], [24.6, 18, 96], [27, 92, 160]], S);
        M.h1 = mot(pt(M, -14, -110), [x + 2, y + 16], tag);
        M.h2 = mot(pt(M, 14, -110), [x + 16, y + 12], tag);
        M.v = lerp(M.v, -0.3, tag);
        M.n = -0.1;
        M.le = 0.7;
        M.gap = 0.4 * tag;
        folk.push(M);
        if (q > 24.4) { P.x = lerp(P.x, 84, sm(24.4, 26.8, q)); P.d = lerp(70, 130, sm(24.4, 26.8, q)); }
      }
      const bort = sm(24.6, 27, q) * 190;
      return { folk, inne: [[60, (c) => { const F = S.F; const X = x + bort; streck(c, F('#d8d2c6', 60), 0.8, (c) => { c.moveTo(X, y + 17); c.quadraticCurveTo(X + 5 * Math.sin(q * 3), y + 32, X + 3 * Math.sin(q * 2.2), y + 50); }); fyll(c, F('#c9342e', 60), (c) => { el(c, X, y, 14.5, 17); poly(c, [X - 3, y + 20, X + 3, y + 20, X, y + 15]); }); c.globalAlpha = 0.45; fyll(c, F('#ffffff', 60), (c) => el(c, X - 5, y - 7, 3, 5, 0.4)); c.globalAlpha = 1; }]] };
    } },
    vinkar: { dur: 23, nar: (S) => (S.h >= 7 && S.h < 20.5 ? 1.5 : 0), rita(q, S) {
      const pts = [[0, 88, 160], [3.4, -9, 42], [19, -9, 42], [23, 92, 170]];
      const M = gar(MAMMA, q, pts, S);
      const upp = 1;
      const P = { ...M, B: BARN, x: M.x + 19, d: M.d - 8, ned: -40 * upp, v: M.v, byxor: '#3f5a7e' };
      M.h2 = pt(P, 1, -84);
      M.h1 = pt(P, -13, -100);
      const b = S.folj(P, 0.8);
      const st = puls(q, 3, 4, 18.6, 19.4);
      P.v = lerp(P.v, b.v, st);
      P.n = lerp(0, b.n, st);
      const c2 = S.folj(M, 0.8);
      M.v = lerp(M.v, lerp(c2.v, 0.6, puls(q, 9.6, 10.2, 12.6, 13.2)), st);
      M.n = lerp(0, 0.6 * c2.n, st);
      const vink = puls(q, 4.6, 5.2, 8.6, 9.2) + puls(q, 13.4, 14, 17.4, 18);
      const viw = S.fr(1) < 0.5 ? puls(q, 14.2, 14.8, 17, 17.6) : 0;
      P.h2 = mot(pt(P, 14, -104), pt(P, 21 + 6 * Math.sin(q * 9), -172), vink);
      P.oppen2 = vink;
      P.h1 = pt(P, -13, -116);
      if (viw > 0) { M.h1 = mot(M.h1, pt(M, -24 + 5 * Math.sin(q * 8), -170), viw); M.oppen1 = viw; }
      P.le = 0.5 + 0.4 * vink;
      P.gap = 0.6 * vink;
      M.le = 0.6;
      M.gap = 0.6 * prat(q, 2) * puls(q, 9.6, 10, 12.4, 12.8);
      P.oga = blink(S.t, 1);
      M.oga = blink(S.t, 2);
      return { folk: [M, P] };
    } },
    bebis: { dur: 36, nar: (S) => (S.h >= 18 || S.h < 7 ? (S.natt ? 1.4 : 1) : 0.4), rita(q, S) {
      const P = gar({ ...PAPPA, kl: S.natt ? { typ: 'troja', f: '#8a94a0', f2: '#6a7480' } : PAPPA.kl }, q, [[0, -84, 130], [4.6, 15, 60], [6.4, 15, 60], [11, -17, 78], [12.8, -17, 78], [17.4, 13, 56], [24, 13, 56], [28, -14, 72], [31, -14, 72], [36, 90, 150]], S);
      const klapp = Math.max(0, Math.sin(q * 4.4)) * 2.4;
      P.h2 = pt(P, 6 - klapp * 0.4, -134 + klapp);
      P.h1 = pt(P, 4, -112);
      const gasp = puls(q, 19, 20, 22, 23);
      P.gap = 0.9 * gasp;
      P.oga = gasp > 0.4 ? 0 : 0.55 * blink(S.t, 2) + 0.1;
      P.v = lerp(P.v, 0.5, (1 - P.gang) * (1 - gasp));
      P.n = lerp(0.35, -0.35, gasp);
      P.tl = 5 * (1 - gasp);
      P.vagg = (P.vagg || 0) + 1.4 * Math.sin(q * 1.6);
      P.le = 0.15;
      return { folk: [{ ...P, bara: 'kropp' }], inne: [[P.d - 1, (c) => bebin(c, P, S, q)], [P.d - 2, (c) => person(c, { ...P, bara: 'armar' }, S.F)]], ln: S.natt ? 0.55 : null };
    } },
    bubblor: { dur: 28, nar: (S) => (S.temp > 11 && !S.vat && S.h >= 9 && S.h < 20 ? 2 : 0), rita(q, S) {
      const P = gar(BARN, q, [[0, -78, 120], [2.6, 0, 34], [4.6, 0, 26], [23, 0, 26], [28, 84, 130]], S);
      const o = oppnas(q, 2.8, 23);
      const bl = [6.4, 11.4, 16.6];
      const b = bl.reduce((a, s) => a + puls(q, s - 0.7, s, s + 1.7, s + 2.3), 0);
      P.h2 = mot(pt(P, 13, -112), pt(P, 3 + (P.v || 0) * 4, -146), b);
      P.h1 = pt(P, -10, -112);
      tarI(P, o);
      P.trut = b > 0.4;
      P.gap = 0.4 * b;
      P.n = 0.15 - 0.4 * (1 - b);
      P.v = lerp(P.v, 0.4 * vaj(q, 0.8), 1 - P.gang);
      P.le = 0.8 * (1 - b);
      P.saker = [[2, (c, F) => { streck(c, F('#3f8a8a'), 1, (c) => { c.moveTo(0, 3); c.lineTo(0, -5); el(c, 0, -8, 2.8); }); }]];
      const bub = (c) => { for (const s of bl) for (let i = 0; i < 7; i++) { const R = G.rng(i * 17 + s * 10); const u = (q - s - 0.2 - i * 0.2) / (3 + 3 * R()); if (u <= 0 || u >= 1) continue; const r = (3 + 4.4 * R()) * sm(0, 0.1, u); const x = 4 + (R() - 0.4) * 150 * u + S.dr * 60 * u + 5 * Math.sin(q * 2 + i); const y = -96 - (R() * 110 - 26) * u + 3 * Math.sin(q * 2.6 + i * 2); c.globalAlpha = 0.75 * (1 - sm(0.94, 1, u)); streck(c, '#e6f2fa', 1, (c) => el(c, x, y, r)); streck(c, '#ffffff', 1.3, (c) => c.arc(x, y, r * 0.65, 3.5, 4.5)); streck(c, '#e8a0c8', 0.8, (c) => c.arc(x, y, r * 0.8, 0.4, 1.4)); c.globalAlpha = 1; } };
      return { folk: [P], op: o.op, ute: [bub] };
    } },

    // ---- högre upp
    dansar: { dur: 36, nar: (S) => (S.h >= 17 && S.h < 24 ? 2.4 : 0.4), rita(q, S) {
      const inn = K(q, [0, 1, 4, 0, 31, 0, 36, 1]);
      const v = q * 0.62;
      const cx = 88 * inn * (q < 18 ? -1 : 1) + 10 * Math.sin(q * 0.5);
      const g = Math.sin(q * 2.1);
      const A = { B: HAN, t: S.t, x: cx - 13 * Math.cos(v), d: 82 - 24 * Math.sin(v), vagg: 2 * g, bob: -1.2 * Math.abs(g), v: 0.75 * Math.cos(v), n: 0.35, le: 0.5, oga: Math.sin(q * 0.4) > 0.2 ? 0 : 1, tl: 3 * g };
      const C = { B: HON, t: S.t, x: cx + 13 * Math.cos(v), d: 82 + 24 * Math.sin(v), vagg: 2 * g, bob: -1.2 * Math.abs(g), v: -0.75 * Math.cos(v), n: -0.1, le: 0.7, oga: Math.sin(q * 0.4 + 0.5) > 0.1 ? 0 : 1, tl: 3 * g, svaj: 1.5 * g };
      const s = Math.cos(v) >= 0 ? 1 : -1;
      const nara = Math.abs(Math.cos(v));
      const hop = [px(cx, 60) - 58 * nara, -106 + 3 * g];
      const arm1 = s > 0 ? 'h1' : 'h2';
      A[arm1] = hop;
      C[arm1] = hop;
      const arm2 = s > 0 ? 'h2' : 'h1';
      A[arm2] = pt(C, 0, -120);
      C[arm2] = pt(A, 0, -143);
      return { folk: [A, C] };
    } },
    tavlan: { dur: 32, nar: (S) => (S.h >= 10 && S.h < 21 ? 0.8 : 0), rita(q, S) {
      const A = gar(HAN, q, [[0, 90, 200], [3, 6, 250], [27, 6, 250], [31.4, 96, 190]], S);
      const C = gar(HON, q, [[1, -90, 140], [4, -21, 90], [27.4, -21, 90], [31.6, -92, 150]], S);
      const upp = puls(q, 3.6, 5, 24, 25.2);
      const lut = K(q, [4, 0.22, 7, 0.22, 8, -0.16, 11, -0.16, 12, 0.12, 15, 0.12, 16, -0.05, 19, -0.05, 20, 0]) + (q > 25.4 ? 0.3 * (1 - Math.exp(-(q - 25.4) * 5) * Math.cos((q - 25.4) * 9)) : 0);
      const y = lerp(-62, -128, sm(3.6, 5, q));
      const x = px(6, 250);
      A.rygg = q < 24.6;
      if (A.rygg) { A.v = 0; A.h1 = pt(A, -20, lerp(-130, -186, upp)); A.h2 = pt(A, 20, lerp(-130, -186, upp)); } else { A.h1 = mot(ned1(A), pt(A, -21, -101), sm(25, 25.6, q)); A.h2 = mot(ned2(A), pt(A, 21, -101), sm(25, 25.6, q)); A.le = 0.8; A.v = -0.3; A.n = -0.15; }
      const pek = puls(q, 6, 6.4, 7.6, 8) - puls(q, 10, 10.4, 11.6, 12) + puls(q, 14, 14.4, 15.6, 16);
      C.rygg = q > 4.4 && q < 25.6;
      C.h1 = mot(pt(C, -17, -101), pt(C, -30, -150), Math.max(0, pek));
      C.h2 = mot(pt(C, 17, -101), pt(C, 30, -150), Math.max(0, -pek));
      const tumme = puls(q, 20.6, 21, 23, 23.6);
      C.h2 = mot(C.h2, pt(C, 22, -152), tumme);
      if (!C.rygg) { const g = puls(q, 26, 26.4, 27.4, 28.4); C.h2 = mot(C.h2, pt(C, 1, -166), g); C.oga = g > 0.3 ? 0 : 1; C.le = -0.3; C.v *= 1 - g; }
      return { folk: [A, C], inne: q > 2.4 && q < 40 ? [[262, (c) => { if (q < 3) return; c.save(); c.translate(x + (q < 5 ? 0 : 0), y); c.rotate(lut); fyll(c, S.F('#8a6a34', 200), (c) => c.rect(-30, -22, 60, 44)); fyll(c, S.F('#5a86a0', 200), (c) => c.rect(-26, -18, 52, 36)); fyll(c, S.F('#d8c48a', 200), (c) => { c.rect(-26, 6, 52, 12); el(c, 10, -7, 5); }); c.restore(); }]] : [] };
    } },
    gympar: { dur: 34, nar: (S) => (S.h >= 6.5 && S.h < 21 ? 2 : 0), rita(q, S) {
      const P = gar(GYMP, q, [[0, 88, 150], [2.6, 0, 62], [29.6, 0, 62], [34, -92, 160]], S);
      const a = puls(q, 2.8, 3.6, 23.6, 24.4);
      const w = q * 3.6;
      const s = Math.sin(w);
      const c2 = (1 - Math.cos(w)) / 2;
      const f = q < 10 ? 0 : q < 17 ? 1 : 2;
      const lag = [[pt(P, -30, -146), pt(P, -20, -204)], [pt(P, -16 - 14 * s, -190), pt(P, -16 - 14 * s, -190)], [pt(P, -20, -148), pt(P, -44, -150)]][f];
      const lah = [[pt(P, 30, -146), pt(P, 20, -204)], [pt(P, 16 - 14 * s, -190), pt(P, 16 - 14 * s, -190)], [pt(P, 20, -148), pt(P, 44, -150)]][f];
      const byt = f === 0 ? 1 : f === 1 ? sm(10, 10.6, q) : sm(17, 17.6, q);
      P.h1 = mot(ned1(P), mot(pt(P, -24, -170), mot(lag[0], lag[1], c2), byt), a);
      P.h2 = mot(ned2(P), mot(pt(P, 24, -170), mot(lah[0], lah[1], c2), byt), a);
      P.bob = -4 * a * Math.abs(Math.sin(w / 2 + 0.4));
      P.vagg = 5 * a * Math.sin(w / 2) * (f === 1 ? 0.3 : 1);
      P.lut = f === 1 ? -9 * a * s * byt : 0;
      P.svaj = 4 * a * Math.cos(w);
      P.v = lerp(P.v, 0.15 * Math.sin(w / 2), a);
      const slut = puls(q, 24.6, 25.4, 28.6, 29.6);
      P.ned = 15 * slut;
      P.h1 = mot(P.h1, pt(P, -13, -70), slut);
      P.h2 = mot(P.h2, pt(P, 13, -70), slut);
      P.n = 0.75 * slut;
      P.axlar = 1.8 * slut * Math.sin(q * 8);
      P.gap = 0.7 * slut + 0.3 * a * c2;
      P.le = 0.4 * a;
      P.oga = slut > 0.5 ? 0.4 : blink(S.t, 1);
      return { folk: [P] };
    } },
    kikar: { dur: 28, nar: (S) => (S.h >= 6 && S.h < 23 ? 2 : 0), rita(q, S) {
      const P = gar(KIK, q, [[0, -86, 160], [2.8, 0, 40], [23.6, 0, 40], [28, 90, 170]], S);
      const k = puls(q, 3, 3.8, 11.4, 12) + puls(q, 17.6, 18.2, 22.8, 23.4);
      const skr = puls(q, 12.4, 13.2, 16.6, 17.4);
      const b = S.folj(P, 0.9);
      const st = puls(q, 2.8, 3.4, 23, 23.8);
      P.v = lerp(P.v, lerp(b.v, 0, skr), st);
      P.n = lerp(0, lerp(b.n * 0.8, 0.8, skr), st);
      P.h1 = mot(mot(pt(P, -9, -116), pt(P, -6 + P.v * 5, -166 + 3 * P.n), Math.min(1, k)), pt(P, -7, -118), skr);
      P.h2 = mot(mot(pt(P, 9, -116), pt(P, 6 + P.v * 5, -166 + 3 * P.n), Math.min(1, k)), pt(P, 3 + 2 * Math.sin(q * 9), -120 + Math.sin(q * 13)), skr);
      P.gap = k > 0.5 ? 0.25 : 0;
      P.bryn = 0.7 * puls(q, 11.4, 11.8, 12.6, 13);
      P.oga = blink(S.t, 1);
      return { folk: [P], inne: [[P.d - 1, (c) => {
        const F = (f, m) => S.F(f, P.d, m);
        const mx = (P.h1[0] + P.h2[0]) / 2;
        const my = (P.h1[1] + P.h2[1]) / 2;
        if (skr > 0.05) { c.globalAlpha = Math.min(1, skr * 3); fyll(c, F('#e8dcc0'), (c) => c.rect(P.h1[0] - 8, P.h1[1] - 14, 22, 26)); streck(c, F('#4a4a4a'), 0.8, (c) => { for (let i = 0; i < 4; i++) { c.moveTo(P.h1[0] - 5, P.h1[1] - 9 + i * 5); c.lineTo(P.h1[0] + 11 - (i % 2) * 5, P.h1[1] - 9 + i * 5); } }); c.globalAlpha = 1; }
        const y = skr > 0.05 ? pt(P, 0, -132)[1] : my - 1;
        const x = skr > 0.05 ? pt(P, 0, 0)[0] : mx;
        fyll(c, F('#1c1d20'), (c) => { rund(c, x - 13, y - 9, 11, 18, 4); rund(c, x + 2, y - 9, 11, 18, 4); c.rect(x - 4, y - 5, 8, 7); });
        fyll(c, F('#7a95ac'), (c) => { el(c, x - 7.5, y + 1, 4.2, 4.6); el(c, x + 7.5, y + 1, 4.2, 4.6); });
        if (k > 0.5) { fingrar(c, [P.h1[0] - 7, P.h1[1] + 4], P, S, -1); fingrar(c, [P.h2[0] + 7, P.h2[1] + 4], P, S, 1); }
      }]] };
    } },
    putsar: { dur: 34, nar: (S) => (S.h >= 8 && S.h < 19 ? 2 : 0), rita(q, S) {
      const P = gar(PUTS, q, [[0, 88, 150], [2.6, 4, 34], [30, 4, 34], [34, -92, 160]], S);
      const tva = puls(q, 3, 3.8, 9.6, 10.2);
      const skr = q > 11 && q < 24.4;
      const n = 5;
      const b = 34;
      let h = pt(P, 14, -112);
      const klar = [];
      if (q < 10.4) h = mot(h, [70 * Math.sin(q * 2.3), -112 + 64 * Math.sin(q * 1.34)], tva);
      else if (q < 11) h = mot(h, [0, -206], sm(10.4, 11, q));
      else if (skr) {
        const u = (q - 11) / 2.6;
        const i = Math.min(n - 1, Math.floor(u));
        const f = sm(0.18, 0.86, u - i);
        const x = -72 + i * 36;
        h = [lerp(i ? x - 36 : 0, x, sm(0, 0.16, u - i)), lerp(-206, -16, f) * (u - i > 0.9 ? lerp(1, 1.5, sm(0.9, 1, u - i)) : 1)];
        if (u - i > 0.86) h[1] = lerp(-16, -206, sm(0.86, 1, u - i));
        for (let j = 0; j < n; j++) klar.push([-72 + j * 36, j < i ? 1 : j === i ? (u - i > 0.86 ? 1 : f) : 0]);
      }
      P.h2 = q >= 24.4 ? mot([72, -206], pt(P, 14, -112), sm(24.4, 25.4, q)) : h;
      const hall = puls(q, 3, 3.8, 24.4, 25.8);
      const hx = q >= 24.4 ? 72 : h[0];
      P.h1 = mot(ned1(P), pt(P, -18, -101), puls(q, 3, 4, 28, 29));
      P.x += kl(hx / 5, -9, 9) * hall;
      P.v = lerp(P.v, kl((hx - px(P.x, P.d)) / 90, -0.5, 0.5), hall);
      P.n = kl(((q >= 24.4 ? -206 : h[1]) + 170) / 170, -0.4, 0.5) * hall * sm(10.4, 11, q);
      const nojd = puls(q, 25.4, 26, 29, 30);
      P.le = 0.8 * nojd;
      P.lut = 3 * Math.sin(q * 2.3) * tva;
      P.oga = blink(S.t, 1);
      P.saker = [[2, skr || q > 10.3 ? ITEM.skrapa() : (c, F) => fyll(c, F('#e8c84a'), (c) => rund(c, -6, -5, 12, 9, 2))]];
      const lodd = q < 24.3 ? 0.62 * sm(3.4, 9, q) : 0;
      return { folk: [P], glas: (c) => { if (lodd < 0.02) return; c.fillStyle = `rgba(225,232,238,${(lodd * (0.35 + 0.65 * Math.max(S.L.dag, 0.6))).toFixed(3)})`; c.beginPath(); for (let j = 0; j < n; j++) { const u = klar[j] ? klar[j][1] : 0; const y0 = lerp(-218, 0, u > 0 ? (h[1] + 218) / 218 * (u < 1 ? 1 : 0) + (u >= 1 ? 1 : 0) : 0); if (y0 < -3) c.rect(-90 + j * 36, y0, 36.4, -y0); } c.fill(); fyll(c, `rgba(255,255,255,${(lodd * 0.5).toFixed(3)})`, (c) => { const R = G.rng(3); for (let i = 0; i < 26; i++) { const x = -86 + R() * 172; const y = -212 + R() * 205; const j = kl(Math.floor((x + 90) / 36), 0, n - 1); if (!klar[j] || y > h[1] + 4 && klar[j][1] < 1 || klar[j][1] === 0) el(c, x, y, 1.6 + R() * 3); else R(); } }); } };
    } },
    danslur: { dur: 30, nar: (S) => (S.h >= 9 && S.h < 24 ? 1.6 : 0), rita(q, S) {
      const P = gar({ ...S.B, lurar: true }, q, [[0, -88, 160], [3, -8, 66], [10, 10, 74], [18, -10, 60], [25.6, 4, 66], [30, 92, 160]], S);
      const a = puls(q, 1.6, 2.6, 26, 28);
      const w = q * 4.1;
      const s = Math.sin(w);
      P.bob = -3.4 * a * Math.abs(Math.sin(w / 2));
      P.vagg = 3.4 * a * Math.sin(w / 2);
      P.lut = 5 * a * Math.sin(w / 2 + 0.6);
      P.n = 0.35 * a * Math.cos(w);
      P.tl = 9 * a * Math.sin(w / 2);
      P.svaj = 2 * s;
      const gitarr = puls(q, 11, 11.8, 17.4, 18.2);
      P.h1 = mot(mot(ned1(P), pt(P, -22 - 6 * s, -142 + 10 * Math.cos(w / 2)), a), pt(P, -32, -132 + 2 * s), gitarr);
      P.h2 = mot(mot(ned2(P), pt(P, 22 - 6 * s, -138 - 10 * Math.cos(w / 2)), a), pt(P, 7, -106 + 8 * Math.sin(w * 2)), gitarr);
      P.oga = a > 0.5 && Math.sin(q * 0.7) > -0.4 ? 0 : blink(S.t, 1);
      P.gap = prat(q * 0.8, 3) * a * 0.8;
      P.le = 0.6 * a;
      P.bryn = 0.6 * gitarr;
      return { folk: [P] };
    } },
    laser: { dur: 40, nar: (S) => (S.h >= 9 || S.h < 1 ? 2 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, -88, 150], [3, 0, 58], [36, 0, 58], [40, 90, 160]], S);
      const sit = puls(q, 3, 4.4, 35, 36.2);
      P.ned = 27 * sit;
      P.h1 = pt(P, -13, -117);
      P.h2 = pt(P, 13, -117);
      const som = K(q, [16, 0, 24, 1, 26.6, 1, 26.8, 0, 40, 0]);
      P.n = sit * (0.55 + 0.45 * som) - 0.7 * puls(q, 26.7, 26.9, 27.3, 28);
      P.v = lerp(P.v, 0.12 * Math.sin(q * 1.4) * (1 - som), sit) + 0.6 * puls(q, 27.4, 27.9, 28.6, 29.2) - 0.6 * puls(q, 28.8, 29.3, 30, 30.6);
      P.oga = q > 18 && q < 26.7 ? Math.max(0, 1 - som * 1.6) : puls(q, 26.7, 26.9, 28.4, 29) > 0.5 ? 1.35 : blink(S.t, 1);
      P.bryn = 0.9 * puls(q, 26.7, 26.9, 28.6, 29.4);
      P.tl = 9 * som;
      P.gap = 0.4 * som;
      const bl = q < 11 ? sm(8, 8.8, q) : sm(13.2, 14, q);
      return { folk: [P], inne: [[P.d - 1, (c) => {
        const F = (f, m) => S.F(f, P.d, m);
        const [x0, y0] = P.h1;
        const [x1] = P.h2;
        const y = y0 - 24 + 7 * som;
        const m = (x0 + x1) / 2;
        fyll(c, F('#7a2f38'), (c) => { c.moveTo(m, y + 4); c.lineTo(x0 - 6, y); c.lineTo(x0 - 5, y + 40); c.lineTo(m, y + 44); c.lineTo(x1 + 5, y + 40); c.lineTo(x1 + 6, y); c.closePath(); });
        fyll(c, F('#d8b878'), (c) => { c.rect(m + 9, y + 12, (x1 - m) * 0.6, 3); c.rect(m + 9, y + 18, (x1 - m) * 0.4, 2); });
        if (bl > 0.02 && bl < 0.98) { const z = Math.cos(bl * Math.PI); fyll(c, F('#efe8d8'), (c) => { c.moveTo(m, y + 4); c.quadraticCurveTo(m + z * 14, y - 8, m + z * 27, y - 4); c.lineTo(m + z * 27, y); c.quadraticCurveTo(m + z * 14, y - 2, m, y + 6); c.closePath(); }); }
        fingrar(c, P.h1, P, S, -1);
        fingrar(c, P.h2, P, S, 1);
      }]] };
    } },

    // ---- det stillsamma (2026-12-31, användarens önskemål: fler saker, men inte mer intensivt)
    //
    // tyst: det händer nästan ingenting på en lång stund (ett ljus brinner, nallen sitter kvar), så att något annat får börja
    // i ett annat fönster under tiden.
    titta: { dur: 56, fart: 1, nar: (S) => (S.h >= 6 && S.h < 24 ? 1.5 : 0), rita(q, S) {
      const r = S.fr(3) < 0.5 ? -1 : 1;
      const X = r * (6 + 22 * S.fr(4));
      const P = gar(S.B, q, [[0, r * 90, 170], [4, X, 46], [51, X, 46], [56, r * 92, 180]], S);
      const st = puls(q, 3.4, 5, 49.6, 51);
      const b = S.folj(P, 0.8);
      P.v = lerp(P.v, b.v, st);
      P.n = lerp(0, b.n * 0.8, st);
      const hur = (S.fr(5) * 4) | 0;
      if (hur === 0) { P.h1 = mot(ned1(P), pt(P, 8, -119), st); P.h2 = mot(ned2(P), pt(P, -9, -113), st); }
      else if (hur === 1) { P.bak1 = st > 0.05; P.bak2 = P.bak1; P.h1 = mot(ned1(P), pt(P, -7, -88), st); P.h2 = mot(ned2(P), pt(P, 7, -88), st); }
      else if (hur === 2) { P.ned = 7 * st; P.h1 = mot(ned1(P), [px(X, 46) - 32, -7], st); P.h2 = mot(ned2(P), [px(X, 46) + 32, -7], st); }
      else { P.h1 = mot(ned1(P), pt(P, -5, -112), st); P.h2 = mot(ned2(P), pt(P, 5 + 3 * (P.v || 0), -151), st); P.n += 0.12 * st; P.tl = 3 * st; }
      P.axlar = 1.8 * puls(q, 27, 28.6, 29.4, 31.4);
      P.le = 0.15;
      P.oga = blink(S.t, 2);
      return { folk: [P] };
    } },
    // någon går förbi längre in i rummet
    forbi: { dur: 10, fart: 1, nar: (S) => (S.natt ? 0.6 : 1), rita(q, S) {
      const r = S.fr(3) < 0.5 ? -1 : 1;
      const P = gar(S.B, q, [[0, -98 * r, 210], [10, 98 * r, 236]], S);
      if (S.fr(4) < 0.4) { P.h2 = pt(P, 12, -116); P.saker = [[2, ITEM.kopp(0)]]; }
      return { folk: [P], ln: S.natt ? 0.4 : null };
    } },
    // en fågel på blecket eller på räcket
    fagel: { dur: 30, fart: 1, nar: (S) => (S.L.dag > 0.45 && !S.regn ? 1.2 : 0), rita(q, S) {
      const kallt = S.temp < 6;
      const u = S.fr(1);
      const typ = kallt ? (u < 0.45 ? 'talgoxe' : u < 0.75 ? 'domherre' : 'duva') : u < 0.45 ? 'sparv' : u < 0.7 ? 'talgoxe' : 'duva';
      const y = S.w.balkong ? RACK - 3 : 4;
      const x0 = -58 + 50 * S.fr(2);
      const h = [9, 14.2, 19.6];
      const x = x0 + 13 * sm(9, 9.3, q) + 15 * sm(14.2, 14.5, q) - 12 * sm(19.6, 19.9, q);
      const hopp = h.reduce((a, s) => a + 5 * Math.sin(Math.PI * kl((q - s) / 0.3)), 0);
      const pick = puls(q, 6.4, 6.6, 6.7, 7) + puls(q, 11.4, 11.6, 11.7, 12) + puls(q, 12.4, 12.6, 12.7, 13) + puls(q, 17, 17.2, 17.3, 17.6);
      const bort = 24.4;
      const smyg = puls(q, 18, 21.5, 26, 29);
      return { folk: [], katt: { x: KATTX - 10 * smyg, hy: lerp(9, 12, smyg), sy: lerp(25, 14, smyg), v: kl((x - 40) / 50, -1, 1), n: 0.7, oga: 1, sving: 0.4 + 0.5 * smyg, tass: null },
        ute: [(c) => flygfa(c, S, q, 3.6, bort, [x, y - hopp], typ, q > 14.2 && q < 19.6 ? -1 : 1, pick)] };
    } },
    // katten sträcker på sig, går över till mitten och sover där en stund
    kattbyter: { dur: 62, fart: 1, tyst: true, nar: () => 1, rita(q) {
      const x = K(q, [6.4, KATTX, 11.4, 2, 51, 2, 56.4, KATTX]);
      const gar0 = q > 6.4 && q < 11.4 ? (KATTX - x) / 40 : q > 51 && q < 56.4 ? (x - 2) / 40 : null;
      const upp = puls(q, 1, 1.8, 11.8, 14) + puls(q, 48.4, 49.6, 56.6, 57.6);
      const str = puls(q, 2.2, 3.2, 4.8, 5.8);
      const ligg = puls(q, 12, 14.4, 48, 49.4);
      return { folk: [], katt: { x, r: q > 50.4 && q < 57.4 ? 1 : -1, gang: gar0, len: 15 + 4 * str, hy: lerp(lerp(9, 21, upp), 8, ligg), sy: lerp(lerp(lerp(24, 22, upp), 10, str), 9, ligg), oga: ligg > 0.9 && q > 17 && q < 46 ? 0 : str > 0.4 ? 0.1 : 1, v: -0.3 * ligg, n: 0.3 + 0.4 * ligg, hdy: 0.4 * ligg * Math.sin(q * 1.3), sving: 0, tass: null } };
    } },
    // fönstret på glänt: gardinen rör sig, och ingen är där
    vadrar: { dur: 62, fart: 1, tyst: true, nar: (S) => (S.h >= 7 && S.h < 22 && !S.vat && S.temp > -7 ? 0.8 : 0), rita(q, S) {
      const op = 0.36 * puls(q, 3.8, 5.6, 54.6, 56.4);
      const hx = Math.max(5, B / 2 - 3 - (B / 2 - 3) * Math.cos(op * 1.42));
      const P = q < 30 ? gar(S.B, q, [[0, 88, 170], [3.2, 0, 50], [7.6, 0, 50], [11.6, -92, 180]], S) : gar(S.B, q, [[50, -90, 170], [53.6, 0, 50], [57, 0, 50], [62, 90, 180]], S);
      const n = puls(q, 3, 3.8, 5.6, 6.6) + puls(q, 53.6, 54.5, 56.4, 57.2);
      P.h1 = mot(ned1(P), [-hx, VRED], n);
      P.h2 = mot(ned2(P), [hx, VRED], n);
      P.axlar = 2.2 * puls(q, 5.8, 6.6, 7, 8);
      P.oga = puls(q, 5.8, 6.4, 7.2, 7.8) > 0.4 ? 0 : blink(S.t, 1);
      return { folk: q < 11.6 || q > 50 ? [P] : [], op, undan: puls(q, 1.6, 2.6, 57, 58) };
    } },
    // gardinerna dras för en stund
    fordraget: { dur: 54, fart: 1, tyst: true, nar: (S) => (S.h >= 20.5 || S.h < 8.5 ? 0.8 : 0), rita(q, S) {
      const g = puls(q, 3.6, 6.6, 45, 48);
      const rull = S.w.hem.gardin.typ === 'rull';
      const P = q < 30 ? gar(S.B, q, [[0, 88, 170], [3.2, 0, 46], [8, 0, 46], [12, 90, 180]], S) : gar(S.B, q, [[40, 88, 170], [43.6, 0, 46], [49, 0, 46], [54, -92, 180]], S);
      const n = puls(q, 2.8, 3.6, 6.6, 7.4) + puls(q, 44.2, 45, 48, 48.8);
      const kant = 67 - 62 * g;
      if (rull) P.h2 = mot(ned2(P), [3, -H + 20 + H * 0.36 * (1 + g)], n);
      else { P.h1 = mot(ned1(P), [-kant, -112], n); P.h2 = mot(ned2(P), [kant, -112], n); }
      return { folk: q < 12 || q > 40 ? [P] : [], gd: rull ? [g, 0] : [g, g], svaj: 0.25 * (puls(q, 3.6, 4.4, 7, 9) + puls(q, 45, 46, 48.4, 50.4)) };
    } },
    // ett ljus i fönstret, som tänds, brinner och blåses ut
    ljuset: { dur: 78, fart: 1, tyst: true, nar: (S) => (S.L.dag < 0.3 && (S.h >= 15 || (S.h > 6 && S.h < 9)) ? 1.3 : 0), rita(q, S) {
      const x = S.w.hem.ljus == null ? 26 : S.w.hem.ljus;
      const X = (x - 34) / sk(44);
      const P = q < 40 ? gar(S.B, q, [[0, -88, 170], [3.6, X, 44], [15, X, 44], [19.4, -90, 180]], S) : gar(S.B, q, [[62, -88, 170], [65.6, X, 44], [72, X, 44], [77.6, -92, 180]], S);
      const st = q < 40 ? puls(q, 3.4, 4.2, 14.4, 15.4) : puls(q, 65.4, 66.2, 71.4, 72.4);
      const mitt = [x, -1];
      const bar = pt(P, 13, -108);
      const ned0 = q < 40 ? sm(3.8, 5, q) : 1 - sm(70.6, 71.8, q);
      const var0 = mot(bar, mitt, ned0);
      const tand = puls(q, 6.6, 7.6, 9, 10);
      P.h2 = mot(q < 5.6 || q > 70 ? [var0[0] + 2, var0[1] - 8] : ned2(P), [x + 7, -40], tand);
      if (q >= 5 && q < 6.6) P.h2 = mot([x + 2, -9], pt(P, 12, -112), sm(5, 6.4, q));
      else if (q >= 6.6 && q < 10.4) P.h2 = mot(pt(P, 12, -112), [x + 7, -40], tand);
      else if (q >= 10.4 && q < 40) P.h2 = mot(pt(P, 12, -112), ned2(P), sm(10.4, 12, q));
      else if (q > 62 && q < 70) P.h2 = mot(ned2(P), [x + 2, -9], sm(69, 70, q));
      const blas = puls(q, 67.2, 68, 68.6, 69.2);
      P.ned = 9 * blas;
      P.v = lerp(P.v, 0.5, st);
      P.n = lerp(0, 0.6, st);
      P.trut = blas > 0.3;
      P.gap = 0.35 * blas;
      P.le = 0.35 * (1 - blas);
      P.oga = blink(S.t, 1);
      const brinner = sm(8.8, 9.6, q) * (1 - sm(68.4, 68.6, q));
      const sticka = q > 7 && q < 10 ? puls(q, 7, 7.3, 9.5, 9.9) : 0;
      return { folk: q < 19.4 || q > 62 ? [P] : [], inne: [[ned0 > 0.98 ? 8 : P.d - 2, (c) => {
        if (q > 0.2 && q < 77) ljuslagan(c, S, ned0 > 0.98 ? mitt : var0, brinner);
        if (sticka > 0.02) { c.fillStyle = `rgba(255,200,110,${(0.9 * sticka).toFixed(2)})`; c.beginPath(); el(c, P.h2[0] - 5, P.h2[1] - 7, 1.8, 3.4); c.fill(); }
        if (q > 68.4 && q < 74) rok(c, var0[0], var0[1] - 40, S.t, 0.8 * (1 - sm(69, 73.4, q)), 0.1, S.L, 4, 0.5);
      }]] };
    } },
    blommor: { dur: 40, nar: dagtid(8, 21), rita(q, S) {
      const P = gar(S.B, q, [[0, 88, 170], [3, -8, 46], [35, -8, 46], [40, 92, 180]], S);
      const T0 = [6, 12.6, 19.4];
      const nyp = T0.reduce((a, s) => a + puls(q, s - 1.2, s, s + 0.5, s + 1.6), 0);
      const st = puls(q, 3, 4, 34, 35);
      const mal = [[-42, -46], [-54, -34], [-37, -58]][q < 9.4 ? 0 : q < 16 ? 1 : 2];
      P.h1 = mot(mot(ned1(P), pt(P, -5, -112), st), mal, Math.min(1, nyp));
      P.h2 = mot(ned2(P), pt(P, 7, -108), st);
      const vrid = puls(q, 25, 26, 30, 31);
      P.h1 = mot(P.h1, [-60, -16], vrid);
      P.h2 = mot(P.h2, [-33, -16], vrid);
      P.v = lerp(P.v, -0.5, st);
      P.n = 0.6 * st;
      P.le = 0.35;
      P.gap = 0.5 * prat(q * 0.8, 3) * puls(q, 8.6, 9.2, 11.6, 12.2);
      P.oga = blink(S.t, 1);
      return { folk: [P], kruka: [{ vagg: 0.03 * nyp * Math.sin(q * 6) + 0.03 * vrid * Math.sin(q * 2) }] };
    } },
    korsord: { dur: 64, fart: 1, nar: (S) => (S.h >= 9 && S.h < 22.5 ? 1.1 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, -86, 170], [3.6, 0, 52], [59, 0, 52], [64, 92, 180]], S);
      const st = puls(q, 3.6, 5, 58, 59.4);
      const skriv = puls(q, 9, 9.8, 13, 13.8) + puls(q, 25, 25.8, 29, 29.8) + puls(q, 46, 46.8, 51, 51.8);
      const tank = puls(q, 15, 16.4, 23, 24.2) + puls(q, 32, 33.4, 43.6, 45);
      P.ned = 9 * st;
      P.h1 = mot(pt(P, -9, -108), pt(P, -9, -119), st);
      P.h2 = mot(mot(pt(P, 13, -110), pt(P, -1 + 2.4 * Math.sin(q * 1.7) + 0.8 * Math.sin(q * 7), -121 + 0.8 * Math.sin(q * 9)), skriv), pt(P, 6 + 4 * (P.v || 0), -153), tank);
      const b = S.folj(P, 0.5);
      P.n = st * lerp(0.75, -0.25, tank);
      P.v = lerp(P.v, lerp(-0.05, 0.2 + b.v * 0.6, tank), st);
      P.bryn = 0.6 * tank;
      P.arg = 0.25 * st * (1 - tank);
      P.le = 0.5 * puls(q, 44.6, 45.4, 48, 50);
      P.oga = blink(S.t, 1);
      const bladet = (c, F) => { c.rotate(0.05); fyll(c, F('#e8e2d2'), (c) => c.rect(-5, -15, 21, 25)); fyll(c, F('#6a7f8c'), (c) => c.rect(-3.5, -13.5, 18, 4)); streck(c, F('#4a4640'), 0.45, (c) => { for (let i = 0; i <= 5; i++) { c.moveTo(-3, -8 + i * 3); c.lineTo(14, -8 + i * 3); c.moveTo(-3 + i * 3.4, -8); c.lineTo(-3 + i * 3.4, 7); } }); };
      return { folk: [{ ...P, saker: [[1, bladet, true], [2, ITEM.penna()]] }] };
    } },
    // termometern sitter utanför fönstret (termo)
    termometer: { dur: 21, nar: (S) => (S.h >= 6 && S.h < 22 ? 0.9 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, -88, 170], [3.4, 24, 26], [16, 24, 26], [21, -90, 180]], S);
      const st = puls(q, 3.2, 4.4, 15, 16);
      const knack = puls(q, 6.8, 7.4, 8.6, 9.2);
      P.v = lerp(P.v, 0.75, st);
      P.n = lerp(0, -0.1, st);
      P.oga = st > 0.5 && q < 10.6 ? 0.5 : blink(S.t, 1);
      P.h2 = mot(ned2(P), [62, -122 + 1.6 * Math.sin(q * 12)], knack);
      const kallt = S.temp < 3;
      const e = puls(q, 10.8, 11.6, 14.6, 15.6);
      if (kallt) { P.h1 = mot(ned1(P), pt(P, 10, -122), e); P.h2 = mot(P.h2, pt(P, -10, -118), e); P.vagg += 0.35 * e * Math.sin(q * 26); P.axlar = 2 * e; P.le = -0.4 * e; } else { P.n += 0.3 * e * Math.max(0, Math.sin(q * 4)); P.le = 0.5 * e; }
      P.bryn = 0.5 * e;
      return { folk: [P] };
    } },
    dammar: { dur: 36, nar: dagtid(8, 20), rita(q, S) {
      const Bn = S.w.hem === HEM.familjen ? PAPPA : S.B;
      const P = gar(Bn, q, [[0, 88, 170], [3, 30, 42], [9, 30, 42], [20, -14, 42], [31, -14, 42], [36, -92, 180]], S);
      const st = puls(q, 3, 4.2, 30, 31);
      const x = px(P.x, 42);
      P.ned = 14 * st;
      P.h2 = mot(ned2(P), [x + 20 + 13 * Math.sin(q * 1.9), -15], st);
      P.h1 = mot(ned1(P), [x - 30, -13], st);
      P.v = lerp(P.v, 0.2 + 0.15 * Math.sin(q * 1.9), st);
      P.n = 0.7 * st;
      P.oga = blink(S.t, 1);
      return { folk: [P], undan: puls(q, 1.8, 2.8, 32, 33), inne: [[8, (c) => { if (st > 0.3) fyll(c, S.F('#e2c25a', 10), (c) => { const [a, b] = P.h2; c.moveTo(a - 10, b + 5); c.quadraticCurveTo(a - 8, b - 2, a, b); c.quadraticCurveTo(a + 9, b - 2, a + 11, b + 5); c.closePath(); }); }]] };
    } },
    // tvätten viks, plagg för plagg
    viker: { dur: 50, nar: dagtid(8, 22), rita(q, S) {
      const P = gar(S.B, q, [[0, -88, 170], [3.4, 11, 60], [45, 11, 60], [50, 90, 180]], S);
      const st = puls(q, 3.2, 4.2, 44, 45);
      const i = kl(Math.floor((q - 4) / 13.4), 0, 2);
      const f = kl((q - 4 - i * 13.4) / 13.4);
      const upp = puls(f, 0.02, 0.16, 0.82, 0.95);
      const v1 = sm(0.34, 0.48, f) * (1 - sm(0.94, 1, f));
      const v2 = sm(0.56, 0.68, f);
      const a = pt(P, lerp(-29, -12, v1), lerp(-84, -119, upp));
      const b = pt(P, lerp(29, 12, v1), lerp(-84, -119, upp));
      P.h1 = mot(ned1(P), a, st);
      P.h2 = mot(ned2(P), b, st);
      P.n = st * lerp(0.35, 0.65, Math.max(v2, 1 - upp));
      P.v = lerp(P.v, 0.12 * Math.sin(q * 0.5), st);
      P.oga = blink(S.t, 1);
      P.le = 0.1;
      const farg = ['#c9d6dc', '#b8564a', '#e6dcc4', '#5a7a8c', '#d8b04a', '#8a9a78'][((S.fr(2) * 6) | 0) + i - 6 * Math.floor((((S.fr(2) * 6) | 0) + i) / 6)];
      const h = lerp(80, 38, v2);
      return { folk: [P], inne: [[P.d - 1, (c) => { if (st < 0.5 || upp < 0.03) return; const [x0, y0] = P.h1; const [x1, y1] = P.h2; const F = (f, m) => S.F(f, P.d, m); fyll(c, F(farg), (c) => { c.moveTo(x0 - 3, y0 - 2); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 5 * (1 - v1), x1 + 3, y1 - 2); c.lineTo(x1 + 2, y1 + h); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + h + 2, x0 - 2, y0 + h); c.closePath(); }); streck(c, F(farg, 0.2), 1.3, (c) => { c.moveTo(lerp(x0, x1, 0.3), y0 + 8); c.lineTo(lerp(x0, x1, 0.28), y0 + h - 4); c.moveTo(lerp(x0, x1, 0.72), y0 + 8); c.lineTo(lerp(x0, x1, 0.74), y0 + h - 4); }); fingrar(c, P.h1, P, S, -1); fingrar(c, P.h2, P, S, 1); }]] };
    } },
    // en apelsin skalas och äts, klyfta för klyfta
    apelsin: { dur: 52, fart: 1, nar: (S) => (S.h >= 9 && S.h < 22 && S.temp < 12 ? 1 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, -86, 170], [3.4, 15, 50], [47, 15, 50], [52, 92, 180]], S);
      const st = puls(q, 3.4, 4.4, 46, 47);
      const skal = puls(q, 4.6, 5.6, 17, 18);
      const A0 = [21.4, 26.8, 32.4, 38, 43];
      const at = A0.reduce((a, s) => a + puls(q, s - 1.2, s, s + 0.4, s + 1.6), 0);
      const tugg = A0.reduce((a, s) => a + puls(q, s + 0.4, s + 0.8, s + 3, s + 3.6), 0);
      P.h1 = mot(pt(P, -12, -108), pt(P, -5, -124), st);
      P.h2 = mot(mot(pt(P, 12, -108), pt(P, 5 + 1.4 * skal * Math.sin(q * 2.2), -124 - 1.2 * skal * Math.sin(q * 2.2)), st), pt(P, 3 + 5 * (P.v || 0), -156), at);
      const b = S.folj(P, 0.6);
      P.v = lerp(P.v, b.v * (1 - skal), st);
      P.n = lerp(0, lerp(b.n * 0.7, 0.75, skal), st);
      P.gap = 0.4 * puls(at, 0.6, 0.9, 2, 3) + 0.14 * tugg * (0.5 + 0.5 * Math.sin(q * 6.5));
      P.le = 0.25;
      P.oga = blink(S.t, 1);
      const kvar = 1 - A0.reduce((a, s) => a + (q > s - 1.1 ? 0.17 : 0), 0);
      const sk0 = sm(5, 17, q);
      P.saker = [[1, (c, F) => { const r = 3.9 * Math.sqrt(kvar); fyll(c, F(sk0 > 0.95 ? '#f0b05a' : '#e8862a'), (c) => el(c, 3.4, -1.6, r)); if (sk0 > 0.05 && sk0 <= 0.95) fyll(c, F('#f3c98a'), (c) => c.ellipse(3.4, -1.6, r, r * 0.95, 0, -Math.PI / 2, -Math.PI / 2 + TAU * sk0)); if (sk0 > 0.1 && q < 19) streck(c, F('#e8862a'), 1.5, (c) => { c.moveTo(3.4, 2); c.quadraticCurveTo(5 + Math.sin(q), 5 + 5 * sk0, 2.6, 5 + 10 * sk0); }); }],
        ...(at > 0.3 ? [[2, (c, F) => fyll(c, F('#f0a040'), (c) => el(c, -1, -3.4, 1.9, 1.1, 0.5))]] : [])];
      return { folk: [P] };
    } },

    // ---- farbrorn
    rakar: { dur: 48, fart: 1, nar: (S) => (S.h >= 6 && S.h < 10.5 ? 1.8 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 86, 170], [3.4, 17, 40], [43, 17, 40], [48, 90, 180]], S);
      const st = puls(q, 3.2, 4.4, 41.6, 43);
      const D0 = [[8, -7.6], [14.4, -4], [21, 0], [27.6, 4], [34, 7.6]];
      let dra = 0;
      let mal = pt(P, 8, -150);
      const kvar = D0.map(([s, x]) => { const n = puls(q, s - 1, s, s + 2.2, s + 3.2); if (n > 0) { dra = n; mal = pt(P, x + 3 * (P.v || 0) + 2, lerp(-163, -153, sm(s, s + 2.2, q))); } return 1 - sm(s, s + 2.2, q); });
      P.v = lerp(P.v, K(q, [6, 0, 8, 0.5, 13, 0.5, 15, 0.2, 20, 0, 26, 0, 28, -0.2, 32, -0.2, 34, -0.5, 37, -0.5, 39, 0]), st);
      P.n = -0.25 * st * (1 - puls(q, 38, 39, 41, 42));
      P.h2 = mot(mot(ned2(P), pt(P, 15, -122), st), mal, dra);
      P.h1 = mot(ned1(P), pt(P, -15, -106), st);
      const kanner = puls(q, 38, 38.8, 40.6, 41.4);
      P.h1 = mot(P.h1, pt(P, -8, -154), kanner);
      P.le = 0.5 * kanner;
      P.trut = q > 20 && q < 24;
      P.oga = blink(S.t, 2);
      P.saker = [[2, (c, F) => { c.rotate(0.5); fyll(c, F('#c9ccd0'), (c) => { c.rect(-0.6, -9, 1.2, 10); c.rect(-2.6, -10, 5.2, 1.8); }); }]];
      return { folk: [P], inne: [[P.d - 1, (c) => fyll(c, S.F('#f6f4ee', P.d), (c) => { [[-7.6, -162.4, 3.4, 6], [-5, -157.6, 4.8, 4.4], [0, -156.2, 5, 3.6], [5, -157.6, 4.8, 4.4], [7.6, -162.4, 3.4, 6]].forEach(([x, y, rx, ry], i) => { if (kvar[i] < 0.03) return; const [a, b] = pt(P, x + 2.8 * P.v, y + 2.6 * (P.n || 0)); const s = sk(P.d); el(c, a, b + ry * s * (1 - kvar[i]), rx * s, ry * s * kvar[i]); }); })], [P.d - 2, (c) => person(c, { ...P, bara: 'armar' }, S.F)]] };
    } },
    radion: { dur: 46, fart: 1, nar: (S) => (S.h >= 7 && S.h < 23 ? 1.1 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 90, 200], [4, 12, 250], [15, 12, 250], [19, 2, 62], [41, 2, 62], [46, 92, 180]], S);
      const rattar = puls(q, 4.4, 5.4, 13, 14);
      P.rygg = q > 3.4 && q < 15.6;
      if (P.rygg) { P.v = 0; P.h1 = mot(ned1(P), [-24 + 0.8 * Math.sin(q * 2.4), -27], rattar); P.tl = 5 * rattar; return { folk: [P] }; }
      const lyss = puls(q, 19, 21, 38, 40);
      P.h1 = mot(ned1(P), pt(P, 8, -117), lyss);
      P.h2 = mot(ned2(P), pt(P, -8 + 0.6 * Math.max(0, Math.sin(q * 3.1)), -112), lyss);
      P.oga = lyss > 0.6 ? 0 : blink(S.t, 1);
      P.n = lyss * (0.1 + 0.14 * Math.max(0, Math.sin(q * 3.1)));
      P.tl = 4 * lyss * Math.sin(q * 0.5);
      P.v = lerp(P.v, 0.12 * Math.sin(q * 0.4), lyss);
      P.le = 0.5 * lyss;
      return { folk: [P] };
    } },
    // frön på räcket, och efter en stund kommer fåglarna
    fagelmat: { dur: 74, fart: 1, tyst: true, nar: (S) => (S.temp < 8 && !S.vat && S.h >= 8 && S.L.dag > 0.5 ? 1.6 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 80, 170], [2.8, 4, 46], [5.2, 4, 42], [7, 0, -13], [17.6, 0, -13], [19.2, 4, 42], [21.6, 4, 44], [26, -96, 190]], S);
      const o = oppnas(q, 3.1, 19.6);
      const stod = puls(q, 7.2, 8.6, 15.8, 17.2);
      P.ned = 9 * stod;
      if (S.temp < 6) P.hatt = 'mossa';
      P.h1 = mot(ned1(P), pt(P, -10, -112), Math.min(1, stod + puls(q, 0, 0.3, 6, 7)));
      const x = K(q, [8.4, -46, 11, -14, 13.4, 14, 15.6, 40]);
      P.h2 = mot(ned2(P), [x, RACK - 20 - 1.6 * Math.sin(q * 9)], stod);
      tarI(P, o);
      P.v = lerp(P.v, kl(x / 90, -0.5, 0.5), stod);
      P.n = 0.6 * stod;
      P.oga = blink(S.t, 2);
      P.saker = q < 17.4 ? [[1, (c, F) => { fyll(c, F('#b89a6a'), (c) => rund(c, -5, -9, 10, 13, 1.5)); fyll(c, F('#7a5a34'), (c) => c.rect(-3, -5, 6, 4)); }]] : [];
      const fron = (c) => fyll(c, S.Fu('#6a5034'), (c) => { const n = 18; for (let i = 0; i < n; i++) { const X = -48 + i * 5.2; const u = (q - (8.6 + (i / n) * 6.8)) / 0.35; if (u <= 0) continue; const bort = q > 38 + ((i * 7) % n) * 1.4; if (!bort) c.rect(X + (i % 3), RACK - 5 - 16 * (1 - Math.min(1, u)), 1.8, 1.5); } });
      const pick = (t0) => { const u = (q - t0) % 3.4; return puls(u, 0.6, 0.75, 0.8, 1) + puls(u, 1.3, 1.45, 1.5, 1.7); };
      const f1 = [-34 + 12 * sm(47, 47.3, q), RACK - 3 - 5 * Math.sin(Math.PI * kl((q - 47) / 0.3))];
      return { folk: q < 26 ? [{ ...P, ut: q > 6 && q < 18.6 }] : [], op: o.op, framme: stod > 0.02,
        ute: [fron, (c) => { flygfa(c, S, q, 35, 66, f1, 'talgoxe', 1, q > 36 ? pick(36) : 0); flygfa(c, S, q, 43, 60, [22, RACK - 3], S.fr(1) < 0.5 ? 'domherre' : 'talgoxe', -1, q > 44.4 ? pick(44.4) : 0); }] };
    } },

    // ---- familjen
    teckningen: { dur: 66, fart: 1, nar: (S) => (S.h >= 8 && S.h < 20 ? 1.8 : 0), rita(q, S) {
      const P = gar(BARN, q, [[0, 80, 120], [3.2, 13, 22], [59, 13, 22], [64.6, 88, 130]], S);
      const sit = puls(q, 3.2, 4.6, 57.6, 59);
      const visar = puls(q, 46, 47.4, 56, 57.2);
      const rit = puls(q, 4.8, 6, 44.6, 45.8);
      const tank = puls(q, 16, 17.2, 21, 22) + puls(q, 32, 33.2, 37.4, 38.4);
      const x = px(P.x, P.d);
      P.ned = 11 * sit;
      P.h1 = mot(mot(ned1(P), pt(P, -4, -150), rit), [x - 25, -31], visar);
      P.h2 = mot(mot(ned2(P), [x + 22 + 6 * Math.sin(q * 1.6) + 2 * Math.sin(q * 5.3), -8 + 1.6 * Math.sin(q * 4.1)], rit), [x + 25, -31], visar);
      const b = S.folj(P, 0.7);
      P.v = lerp(lerp(P.v, lerp(0.25, b.v, tank), rit), 0, visar);
      P.n = lerp(rit * lerp(0.8, 0.1, tank), 0.05, visar);
      P.tl = -7 * rit * (1 - visar);
      P.tunga = 0.3 * rit * (1 - tank);
      P.le = 0.2 + 0.7 * visar;
      P.oga = blink(S.t, 1);
      P.saker = q > 2 && q < 46 ? [[2, ITEM.penna()]] : [];
      const m = (S.fr(1) * 4) | 0;
      return { folk: [P], inne: [[P.d - 2, (c) => { if (visar < 0.04) return; const F = (f, k) => S.F(f, 12, k); c.save(); c.translate(x, lerp(20, -31, visar)); c.rotate(0.03 * Math.sin(q * 1.3)); fyll(c, F('#f4f0e6'), (c) => c.rect(-26, -19, 52, 38)); teckning(c, F, m); c.restore(); fingrar(c, P.h1, P, S, -1); fingrar(c, P.h2, P, S, 1); }]] };
    } },
    // nallen får se ut en stund, och hämtas sedan
    nallen: { dur: 72, fart: 1, tyst: true, nar: (S) => (S.h >= 7.5 && S.h < 20 ? 1.4 : 0), rita(q, S) {
      const X = 14;
      const P = q < 40 ? gar(BARN, q, [[0, 88, 120], [3.4, X, 20], [11, X, 20], [15.4, 90, 130]], S) : gar(BARN, q, [[56, 90, 130], [59.4, X, 20], [65, X, 20], [70, 92, 130]], S);
      const plats = [52, -2];
      const famn = pt(P, 3, -104);
      const satt = q < 40 ? sm(3.8, 5.4, q) : 1 - sm(60.4, 62, q);
      const n = mot(famn, plats, satt);
      const haller = q < 40 ? 1 - sm(5.4, 6.4, q) : sm(59.6, 60.4, q);
      const klapp = puls(q, 7, 7.8, 9.4, 10.2);
      P.h1 = mot(ned1(P), [n[0] - 13, n[1] - 16], haller);
      P.h2 = mot(mot(ned2(P), [n[0] + 11, n[1] - 14], haller), [plats[0] - 2, -50 + 2 * Math.sin(q * 5)], klapp);
      const st = q < 40 ? puls(q, 3.6, 4.4, 10.4, 11.2) : puls(q, 59.4, 60, 61.4, 62.4);
      P.v = lerp(P.v, 0.6, st);
      P.n = 0.45 * st;
      P.le = 0.6;
      P.tl = q > 62 ? 8 * puls(q, 62, 63, 64.4, 65.4) : 0;
      P.oga = P.tl > 4 ? 0 : blink(S.t, 1);
      return { folk: q < 15.4 || q > 56 ? [P] : [], inne: [[satt > 0.98 ? 8 : P.d - 2, (c) => { if (q < 0.3 || q > 69.8) return; nallebjorn(c, (f, m) => S.F(f, 14, m), n[0], n[1], 0.1 * sm(24, 30, q) * satt); }]] };
    } },
    // en bil längs fönsterbrädan
    bilen: { dur: 40, fart: 1, nar: (S) => (S.h >= 7.5 && S.h < 20 ? 1.3 : 0), rita(q, S) {
      const X = K(q, [4.6, 14, 10.4, 76, 13, 76, 19, 22, 22, 22, 28.6, 78, 31, 78, 34.6, 44]);
      const fram = puls(q, 3, 4.4, 35.4, 36.6);
      const P = gar(BARN, q, [[0, 84, 120], [3.4, 0, 15], [35.8, 12, 15], [40, 88, 130]], S);
      P.x = lerp(P.x, (X - 24) / sk(15), fram);
      P.ned = 24 * fram;
      P.h2 = mot(pt(P, 10, -106), [X, -15], fram);
      P.h1 = mot(ned1(P), [X - 52, -5], fram);
      P.v = lerp(P.v, 0.35, fram);
      P.n = 0.2 * fram;
      const kor = Math.abs(K(q + 0.1, [4.6, 14, 10.4, 76, 13, 76, 19, 22, 22, 22, 28.6, 78, 31, 78, 34.6, 44]) - X) > 0.3;
      P.trut = kor;
      P.gap = kor ? 0.25 : 0;
      P.le = kor ? 0 : 0.5;
      P.oga = blink(S.t, 1);
      const r = q > 13 && q < 20.4 || q > 31 ? -1 : 1;
      return { folk: [P], inne: [[8, (c) => { if (q < 0.4 || q > 39.4) return; const [x, y] = mot(P.h2, [X, -2], fram); const F = (f, m) => S.F(f, 12, m); c.save(); c.translate(x, y); c.scale(r * 1.9, 1.9); fyll(c, F('#c9342e'), (c) => { rund(c, -8, -5.4, 16, 4.2, 1.4); c.moveTo(-5, -5); c.lineTo(-3.4, -8.6); c.lineTo(2.4, -8.6); c.lineTo(4.6, -5); c.closePath(); }); fyll(c, F('#cfe0ea'), (c) => { poly(c, [-3.6, -5.4, -2.8, -7.8, -0.6, -7.8, -0.6, -5.4]); poly(c, [0.2, -5.4, 0.2, -7.8, 2, -7.8, 3.4, -5.4]); }); fyll(c, F('#1c1c20'), (c) => { el(c, -4.4, -1.5, 1.9); el(c, 4.4, -1.5, 1.9); }); c.restore(); }]] };
    } },
    // godnattsagan
    saga: { dur: 80, fart: 1, nar: (S) => (S.h >= 17.5 && S.h < 20.7 ? 2 : S.h >= 9 && S.h < 17.5 ? 0.5 : 0), rita(q, S) {
      const Bn = S.fr(1) < 0.5 ? MAMMA : PAPPA;
      const A = gar(Bn, q, [[0, 88, 170], [4, -18, 64], [73, -18, 64], [79, 90, 180]], S);
      const C = gar(BARN, q, [[0.6, 92, 150], [5, 20, 54], [72.6, 20, 54], [77.6, 94, 150]], S);
      const st = puls(q, 4.2, 6, 71, 73);
      A.ned = 12 * st;
      C.ned = -8 * st;
      A.h1 = mot(pt(A, -9, -114), pt(A, -11, -127), st);
      A.h2 = mot(pt(A, 9, -114), pt(A, 13, -127), st);
      const ser = puls(q, 27, 28, 30.4, 31.4) + puls(q, 58, 59, 63, 64);
      A.v = lerp(A.v, lerp(0.05, 0.6, ser), st);
      A.n = st * lerp(0.65, 0.35, ser);
      A.gap = 0.75 * prat(q * 0.62, 2) * st * (1 - ser);
      A.le = 0.25 + 0.3 * ser;
      A.bryn = 0.4 * st * vaj(q, 0.8);
      A.oga = blink(S.t, 2);
      const gasp = puls(q, 40, 41, 43, 44);
      const trott = sm(46, 60, q) * (1 - sm(70, 72, q));
      C.v = lerp(C.v, -0.5, st);
      C.n = st * (0.45 + 0.2 * trott - 0.6 * gasp);
      C.tl = -13 * st * (0.4 + 0.6 * trott);
      C.gap = 0.85 * gasp;
      C.le = 0.35 * (1 - trott);
      C.oga = gasp > 0.4 ? 0 : Math.min(blink(S.t, 1), 1 - 0.7 * trott);
      C.h1 = pt(C, -9, -104);
      C.h2 = pt(C, 8, -100);
      const bl = [17, 34, 51].reduce((a, s) => (q > s && q < s + 1.4 ? (q - s) / 1.4 : a), 0);
      return { folk: [A, C], inne: [[53, (c) => boken(c, A, S, bl, '#a8443a')]] };
    } },

    // ---- högre upp
    gitarr: { dur: 62, fart: 1, nar: (S) => (S.h >= 11 && S.h < 23.5 ? 1.6 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 88, 170], [3.6, 2, 58], [57, 2, 58], [62, 92, 180]], S);
      const st = puls(q, 3.4, 5, 55.6, 57);
      const g = [0, 5, 2, 7][(Math.floor(q / 4.2)) % 4];
      const g0 = [0, 5, 2, 7][(Math.floor(q / 4.2) + 3) % 4];
      const grepp = lerp(g0, g, sm(0, 0.35, q % 4.2));
      P.h1 = pt(P, -30 + grepp, -128 + grepp * 0.35);
      P.h2 = mot(pt(P, 10, -108), pt(P, 8, -108 + 3.6 * Math.sin(q * 3)), st);
      P.v = lerp(P.v, -0.35 + 0.25 * Math.sin(q * 0.35), st);
      P.n = st * (0.5 + 0.08 * Math.sin(q * 1.5));
      P.tl = 4 * st * Math.sin(q * 0.75);
      P.oga = Math.sin(q * 0.3) > 0.2 ? 0 : blink(S.t, 1);
      P.gap = 0.3 * prat(q * 0.6, 1) * puls(q, 20, 21, 46, 47);
      return { folk: [{ ...P, bara: 'kropp' }], inne: [[P.d - 1, (c) => gitarren(c, P, S)], [P.d - 2, (c) => person(c, { ...P, bara: 'armar' }, S.F)]] };
    } },
    // de två vid fönstret
    tva: { dur: 68, fart: 1, nar: (S) => (S.h >= 8 && S.h < 24 ? 1.6 : 0), rita(q, S) {
      const A = gar(HAN, q, [[0, -90, 170], [4.4, -13, 52], [62, -13, 52], [67, -94, 180]], S);
      const C = gar(HON, q, [[2.4, 90, 170], [6.8, 12, 45], [62.6, 12, 45], [68, 94, 180]], S);
      const nara = puls(q, 12, 15, 56, 58.6);
      const st = puls(q, 7, 8.4, 60, 61.6);
      A.h2 = mot(ned2(A), pt(C, 13, -132), nara);
      A.h1 = mot(ned1(A), pt(A, -9, -92), st);
      C.h1 = mot(ned1(C), pt(C, -4, -120), Math.min(1, st + puls(q, 2, 2.6, 7, 8)));
      C.h2 = mot(ned2(C), pt(C, 5, -121), Math.min(1, st + puls(q, 2, 2.6, 7, 8)));
      C.saker = [[2, ITEM.kopp(0)]];
      C.x -= 2.5 * nara;
      C.tl = -11 * nara;
      A.tl = 4 * nara;
      const b = S.folj(A, 0.55);
      const ser = puls(q, 26, 27, 32, 33);
      A.v = lerp(A.v, lerp(b.v, 0.5, ser), st);
      A.n = lerp(0, lerp(b.n * 0.6, 0.4, ser), st);
      C.v = lerp(C.v, lerp(b.v, -0.35, ser), st);
      C.n = lerp(0, b.n * 0.6 - 0.15 * ser, st);
      A.gap = 0.6 * prat(q * 0.7, 2) * puls(q, 27, 27.4, 29, 29.4);
      C.gap = 0.6 * prat(q * 0.7, 4) * puls(q, 29.6, 30, 31.6, 32);
      A.le = 0.35;
      C.le = 0.45;
      A.oga = blink(S.t, 2);
      C.oga = nara > 0.9 && q > 40 && q < 50 ? 0 : blink(S.t, 1);
      return { folk: [A, C] };
    } },
    yoga: { dur: 58, fart: 1, nar: (S) => (S.h >= 6.5 && S.h < 22 ? 2.2 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 88, 160], [3.4, 0, 64], [53, 0, 64], [58, -92, 170]], S);
      const u1 = 0.97 * puls(q, 5, 10, 14, 19) + 0.97 * puls(q, 21, 24.6, 29.6, 33);
      const u2 = 0.97 * puls(q, 5, 10, 14, 19) + 0.97 * puls(q, 33, 36.6, 41.6, 45);
      const h = (r, u) => { const v = u * Math.PI; return pt(P, r * (P.B.ax - 1 + 46 * Math.sin(v) + 2), -145 + 50 * Math.cos(v)); };
      const na = puls(q, 45.4, 47, 51, 52.6);
      P.lut = 13 * puls(q, 23, 26, 28.6, 31.4) - 13 * puls(q, 35, 38, 40.6, 43.4);
      P.h1 = mot(h(-1, u1), pt(P, -1.6, -127), na);
      P.h2 = mot(h(1, u2), pt(P, 1.6, -127), na);
      P.oga = q > 5 && q < 51 ? 0 : blink(S.t, 1);
      P.n = 0.5 * na - 0.2 * puls(q, 8, 10, 14, 16);
      P.axlar = 1.2 * Math.sin(q * 0.9);
      P.le = 0.2;
      return { folk: [P] };
    } },
    stryker: { dur: 54, fart: 1, nar: (S) => (S.h >= 8 && S.h < 22 ? 1.4 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, -88, 170], [3.4, 0, 62], [49, 0, 62], [54, 90, 180]], S);
      const st = puls(q, 5, 6.2, 46, 47.2);
      const brada = puls(q, 3.6, 5, 47, 48.4);
      const u = q * 0.95;
      const X = 24 + 26 * Math.sin(u);
      const Y = -48;
      P.h2 = mot(ned2(P), [X + 2, Y - 13], st);
      P.h1 = mot(ned1(P), [-42, Y - 1], st);
      if (brada > 0.02 && st < 0.1) { const n = puls(brada, 0.05, 0.5, 2, 3); P.h1 = mot(ned1(P), [-34, Y + 60 * (1 - brada)], n); P.h2 = mot(ned2(P), [34, Y + 60 * (1 - brada)], n); }
      P.v = lerp(P.v, 0.3 + 0.12 * Math.sin(u), st);
      P.n = 0.65 * st;
      P.ned = 3 * st;
      P.oga = blink(S.t, 1);
      const tyg = ['#dfe6ea', '#b86a5a', '#7f9a86', '#d8c08a'][(S.fr(1) * 4) | 0];
      return { folk: [P], inne: [[P.d - 6, (c) => {
        if (brada < 0.02) return;
        const F = (f, m) => S.F(f, 48, m);
        const y = Y + 60 * (1 - brada);
        fyll(c, F('#a9b2b8'), (c) => { c.moveTo(-88, y); c.lineTo(66, y); c.quadraticCurveTo(84, y + 1, 88, y + 5); c.lineTo(88, y + 7); c.lineTo(-88, y + 7); c.closePath(); });
        if (st > 0.02) fyll(c, F(tyg), (c) => { c.moveTo(-46, y - 1.5); c.lineTo(52, y - 1.5); c.lineTo(56, y + 24 * st); c.quadraticCurveTo(6, y + 27 * st, -50, y + 23 * st); c.closePath(); });
        if (st > 0.3) { c.save(); c.translate(X, y - 2); fyll(c, F('#d9dde0'), (c) => { c.moveTo(-14, 0); c.lineTo(15, 0); c.quadraticCurveTo(13, -6, 3, -8); c.lineTo(-12, -8); c.closePath(); }); streck(c, F('#2f5a7a'), 2.6, (c) => { c.moveTo(-10, -8); c.quadraticCurveTo(-9, -16, 0, -15); c.lineTo(6, -9); }); c.restore(); }
      }], [P.d - 7, (c) => { if (st > 0.5) { fingrar(c, [X, Y - 16], P, S, 1); rok(c, X - 8, Y - 14, S.t, 0.55 * st * sm(0.1, 0.8, Math.sin(u + 0.6)), 0.1, S.L, 4, 0.6); } }]] };
    } },

    // ---- natten: någon är uppe och dricker ett glas vatten
    vatten: { dur: 27, fart: 1, nar: (S) => (S.natt ? 1 : 0), rita(q, S) {
      const P = gar(S.B, q, [[0, 88, 190], [3.8, -8, 84], [21.6, -8, 84], [27, 92, 200]], S);
      const dr = puls(q, 6.4, 7.6, 9.4, 10.6) + puls(q, 15, 16.2, 17.6, 18.8);
      P.h2 = mot(pt(P, 11, -118), pt(P, 2 + 5 * (P.v || 0), -153), dr);
      P.n = 0.1 - 0.4 * dr;
      P.oga = dr > 0.5 ? 0 : 0.6 * blink(S.t, 1);
      const b = S.folj(P, 0.4);
      P.v = lerp(P.v, b.v, puls(q, 4, 5, 20.6, 21.6) * (1 - dr));
      P.saker = [[2, (c, F) => { c.rotate(-0.7 * dr); c.globalAlpha *= 0.75; fyll(c, F('#cfe0ea'), (c) => poly(c, [-2.6, -8, 2.6, -8, 2.1, 2, -2.1, 2])); c.globalAlpha /= 0.75; }]];
      return { folk: [P], ln: 0.45 };
    } },

    // ---- nyårsnatten: de ser på raketerna
    // (hela timmen, det ena varvet efter det andra: de kommer när den börjar och går när den är slut)
    nyar: { dur: 1e9, fart: 1, nar: () => 0, rita(q, S) {
      const slut = S.dur;
      const folk = S.w.hem.nyar.map(([Bn, x, d, ned], i) => {
        const bort = 1 - sm(0.8 * i, 4.4 + 0.8 * i, q) + sm(slut - 6 + i, slut - 1.6 + i, q);
        const P = { B: Bn, t: S.t, x: x + 1.2 * vaj(S.t, 0.3, i) + (x < 0 ? -1 : 1) * 100 * bort, d, ned: ned || 0, hatt: 'strut', n: -0.7 + 0.08 * vaj(S.t, 0.5, i), v: 0.35 * vaj(S.t, 0.2, i * 2 + 1), le: 0.6, tl: 3 * vaj(S.t, 0.3, i), oga: blink(S.t, i + 1) };
        const u = (q + 13 * S.fr(i + 1)) % 64;
        const skal = puls(u, 20 + i, 21 + i, 25 + i, 26.4 + i);
        const oj = puls(u, 42 + i * 0.5, 42.5 + i * 0.5, 44, 45);
        P.gap = Math.max(0.6 * oj, 0.5 * prat(q * 0.7, i * 3) * puls(u, 27, 27.4, 30, 30.6));
        P.bryn = 0.8 * oj;
        if (Bn === BARN) { P.h1 = mot(pt(P, -14, -108), pt(P, -9, -112), 0.5); P.h2 = mot(pt(P, 14, -108), pt(P, 21, -168), oj); } else { const r = x < 0 ? -1 : 1; P[x < 0 ? 'h1' : 'h2'] = mot(pt(P, 13 * r, -122), pt(P, 21 * r, -166), skal); P.saker = [[x < 0 ? 1 : 2, ITEM.glaset(0.06 * vaj(S.t, 0.8, i))]]; }
        return P;
      });
      return { folk, ln: S.v.nyar ? null : 0.8 };
    } },
  };

  // ---------- det som stunderna delar ----------

  // Fingrarna runt det som hålls (tidningen, boken): ovanpå det
  function fingrar(c, p, P, S, sida) {
    const s = sk(P.d) * P.B.k * (P.B.grov || 1);
    fyll(c, S.F(P.B.hud, P.d + 20, 0.04), (c) => { for (let i = 0; i < 4; i++) lem(c, p[0] + sida * 2 * s, p[1] + (i * 1.9 - 2.8) * s, 0.95 * s, p[0] - sida * 1.6 * s, p[1] + (i * 1.8 - 2.6) * s, 0.9 * s); });
  }

  // Tanten lutar sig ut över en kudde på fönsterbrädan och följer folket på gatan med blicken. pratar: vad hon gör när hon
  // talar med farbrorn på balkongen bredvid (samtal), annars null.
  function utOverKudden(q, S, dur, samtal) {
    const P = gar(TANT, q, [[0, 88, 170], [2.6, 0, 46], [5, 0, 42], [7, -2, -6], [dur - 8, -2, -6], [dur - 6, 0, 42], [dur - 4, 0, 44], [dur, -92, 180]], S);
    const o = oppnas(q, 2.8, dur - 6);
    const ute = puls(q, 5.6, 7.4, dur - 8.4, dur - 6.8);
    const kudde = K(q, [4.6, 70, 6, 0, dur - 7.6, 0, dur - 6.2, 70]);
    P.ned = 40 * ute;
    if (S.temp < 3) P.hatt = 'mossa';
    const haka = samtal ? 0 : puls(q, 17, 18, 25, 26);
    const vink = samtal ? 0 : puls(q, 11.6, 12.2, 14.4, 15.2);
    P.h1 = mot(pt(P, -10, -114), [13, -11], ute);
    P.h2 = mot(pt(P, 10, -114), [-13, -9], ute);
    P.h1 = mot(P.h1, pt(P, -4 + 5 * (P.v || 0), -151), haka);
    P.h2 = mot(P.h2, pt(P, 27 + 4 * Math.sin(q * 9), -158), vink);
    P.oppen2 = vink;
    if (q < 7) { const n = puls(q, 4.6, 5, 5.9, 6.6); P.h1 = mot(P.h1, [-34, -8 + kudde], n); P.h2 = mot(P.h2, [34, -8 + kudde], n); } else if (q > dur - 8.4) { const n = puls(q, dur - 8, dur - 7.4, dur - 6.4, dur - 5.8); P.h1 = mot(P.h1, [-34, -8 + kudde], n); P.h2 = mot(P.h2, [34, -8 + kudde], n); }
    tarI(P, o);
    const b = S.folj(P, 1);
    P.v = lerp(P.v, b.v, ute);
    P.n = lerp(P.n, b.n, ute);
    P.le = 0.25 + 0.5 * vink;
    P.oga = blink(S.t, 1);
    if (!samtal) {
      const mut = puls(q, 26.4, 26.8, 28.4, 28.8);
      P.gap = 0.7 * prat(q, 1) * mut;
      P.v += 0.16 * mut * Math.sin(q * 7);
      P.le -= 0.6 * mut;
      P.tl = -6 * haka;
    } else samtal(P, ute);
    const kud = (c) => { if (kudde > 60) return; const F = S.Fu; c.save(); c.beginPath(); c.rect(-120, -60, 240, 76); c.clip(); fyll(c, F('#a8443e'), (c) => { c.moveTo(-56, -5 + kudde); c.quadraticCurveTo(-60, -13 + kudde, -50, -13 + kudde); c.quadraticCurveTo(0, -17 + kudde, 50, -13 + kudde); c.quadraticCurveTo(60, -13 + kudde, 57, -3 + kudde); c.quadraticCurveTo(60, 8 + kudde, 48, 9 + kudde); c.quadraticCurveTo(0, 13 + kudde, -48, 9 + kudde); c.quadraticCurveTo(-60, 8 + kudde, -56, -5 + kudde); }); streck(c, F('#e6d2a8'), 1.3, (c) => { c.moveTo(-50, 4 + kudde); c.quadraticCurveTo(0, 8 + kudde, 50, 4 + kudde); }); fyll(c, F('#e6d2a8'), (c) => { for (const x of [-40, -20, 0, 20, 40]) el(c, x, -2 + kudde, 2.2); }); c.restore(); };
    return { folk: [{ ...P, ut: q > 5.8 && q < dur - 7 }], op: o.op, undan: puls(q, 1.8, 2.6, dur - 4, dur - 3), ute: [], kudde: kud, framme: ute > 0.05 };
  }

  // Samtalet mellan tanten i fönstret och farbrorn på balkongen (samma tid för båda): de turas om att tala, den andra nickar
  const SAMTAL = 38;
  const tur = (q) => (Math.sin(q * 0.92 + 0.7) + 0.35 * Math.sin(q * 2.1) > 0 ? 1 : 0);
  const ordet = (q) => sm(0, 1, (tur(q) + tur(q - 0.12) + tur(q - 0.24) + tur(q - 0.36)) / 4);
  STUND.samtalT = { dur: SAMTAL, nar: () => 0, rita: (q, S) => utOverKudden(q, S, SAMTAL, (P, ute) => {
    const o = ordet(q);
    const g = puls(q, 8.4, 9, SAMTAL - 10, SAMTAL - 9);
    P.v = lerp(P.v, 0.72 + 0.1 * vaj(q, 0.9), g);
    P.n = lerp(P.n, 0.1 + 0.16 * (1 - o) * Math.max(0, Math.sin(q * 3.4)), g);
    P.gap = 0.85 * prat(q, 2) * o * g;
    P.le = 0.3 + 0.5 * puls(q, 22, 22.6, 26, 26.6);
    P.bryn = 0.6 * o * vaj(q, 1.7);
    const gest = o * g * sm(0.1, 0.5, Math.sin(q * 0.55));
    P.h2 = mot(P.h2, pt(P, 27, -128 - 6 * Math.sin(q * 4.2)), gest);
    P.oppen2 = 0.5 * gest;
  }) };
  STUND.samtalF = { dur: SAMTAL, nar: () => 0, rita(q, S) {
    const P = gar(S.B, q, [[0, 80, 170], [3, 6, 46], [5.2, 6, 42], [6.8, -4, -13], [SAMTAL - 7, -4, -13], [SAMTAL - 5.4, 4, 42], [SAMTAL - 3.6, 4, 44], [SAMTAL, -96, 190]], S);
    const o = oppnas(q, 3.2, SAMTAL - 5.2);
    const stod = puls(q, 7, 8.2, SAMTAL - 8.6, SAMTAL - 7.4);
    const tal = 1 - ordet(q);
    P.ned = 17 * stod;
    if (S.temp < 6) P.hatt = 'mossa';
    P.h1 = mot(ned1(P), [-30, RACK - 7], stod);
    const gest = tal * stod * sm(0, 0.4, Math.sin(q * 0.7 + 1));
    P.h2 = mot(mot(ned2(P), [26, RACK - 7], stod), pt(P, 27, -134 - 7 * Math.sin(q * 3.8)), gest);
    P.oppen2 = 0.4 * gest;
    tarI(P, o);
    P.v = lerp(P.v, -0.72 + 0.1 * vaj(q, 0.8, 2), stod);
    P.n = stod * (0.1 + 0.18 * (1 - tal) * Math.max(0, Math.sin(q * 3)));
    const skratt = puls(q, 22, 22.6, 26, 26.6);
    P.gap = Math.max(0.85 * prat(q, 5) * tal * stod, 0.8 * skratt * Math.abs(Math.sin(q * 7)));
    P.le = 0.2 + 0.7 * skratt;
    P.axlar = 1.6 * skratt * Math.abs(Math.sin(q * 7));
    P.n -= 0.35 * skratt;
    P.oga = skratt > 0.5 ? 0 : blink(S.t, 2);
    P.bryn = 0.5 * tal * vaj(q, 1.5, 3);
    return { folk: [{ ...P, ut: q > 5.8 && q < SAMTAL - 6 }], op: o.op, ute: [], framme: stod > 0.02 };
  } };

  // Farbrorns paraply (o hur uppfällt), hållet i handen p
  function paraplyet(c, p, o, F, S) {
    const x = p[0] + 12;
    const y = p[1] - 128 * Math.min(1, o * 1.2);
    const w = 98 * o + 4;
    streck(c, F('#2a2c30'), 3, (c) => { c.moveTo(p[0], p[1] + 16); c.lineTo(x, y + 4); });
    const topp = y - 40 * o - 6;
    fyll(c, F('#1f2a44'), (c) => { c.moveTo(x - w, y + 6); c.bezierCurveTo(x - w * 0.82, topp + 4, x - w * 0.3, topp, x, topp); c.bezierCurveTo(x + w * 0.3, topp, x + w * 0.82, topp + 4, x + w, y + 6); for (let i = 0; i < 6; i++) c.quadraticCurveTo(x + w - (i + 0.5) * w / 3, y - 3, x + w - (i + 1) * w / 3, y + 6); c.closePath(); });
    streck(c, F('#1f2a44', 0.35), 1.3, (c) => { for (const u of [-0.62, -0.32, 0, 0.32, 0.62]) { c.moveTo(x, topp); c.quadraticCurveTo(x + u * w * 0.8, topp + 9, x + u * w * 1.06, y + 3); } });
    if (o > 0.9) fyll(c, S.L.dag > 0.4 ? 'rgba(220,232,244,.6)' : 'rgba(255,226,180,.4)', (c) => { for (let i = 0; i < 6; i++) { const u = (S.t * 1.1 + i * 0.37) % 1; el(c, x - w + (i * w) / 3 + 4, y + 8 + 60 * u * u, 0.9, 2.2); } });
  }

  // Den minsta på axeln: huvudet och en filt
  function bebin(c, P, S, q) {
    const F = (f, m) => S.F(f, P.d, m);
    const [x, y] = pt(P, 9.5, -141);
    const s = sk(P.d) * P.B.k;
    c.save();
    c.translate(x, y + 0.6 * Math.sin(q * 1.7));
    c.scale(s, s);
    c.rotate(-0.12);
    fyll(c, F('#d8dfe6'), (c) => { c.moveTo(-8.5, 0); c.bezierCurveTo(-10, 14, -8, 27, 0, 28); c.bezierCurveTo(8, 27, 9.5, 14, 8, 0); c.quadraticCurveTo(0, -5, -8.5, 0); });
    streck(c, F('#8fa8b8'), 1.4, (c) => { c.moveTo(-9, 8); c.quadraticCurveTo(0, 11, 8.6, 8); c.moveTo(-8.8, 16); c.quadraticCurveTo(0, 19, 8, 16); });
    fyll(c, F('#efc4a8'), (c) => el(c, -0.5, -6, 7, 6.6));
    fyll(c, F('#a8743a', 0.05), (c) => { c.moveTo(-7.4, -7); c.bezierCurveTo(-7, -14, 6, -14.4, 6.6, -7); c.quadraticCurveTo(0, -10.6, -7.4, -7); });
    streck(c, F('#3a2a20'), 0.7, (c) => { c.moveTo(-4, -5); c.quadraticCurveTo(-2.8, -4.1, -1.6, -5); c.moveTo(1.4, -5); c.quadraticCurveTo(2.6, -4.1, 3.8, -5); });
    c.restore();
  }

  // ---- det som de stillsamma stunderna behöver

  // Fåglarna från sidan, i cm med fötterna i 0, vända åt höger (r = −1: åt vänster). pick: näbben mot fröna, flyg: i luften.
  const FAGEL = {
    talgoxe: { s: 1, rygg: '#6f7d55', brost: '#dcc450', hatta: '#17181a', kind: '#f2efe6', vinge: '#5c7286', stjart: '#3a4450', band: '#17181a' },
    domherre: { s: 1.12, rygg: '#7f858c', brost: '#cf5a4e', hatta: '#17181a', vinge: '#2a2c30', stjart: '#17181a' },
    sparv: { s: 1, rygg: '#8a6a48', brost: '#b9b0a0', hatta: '#6a5a4a', kind: '#d8d2c4', vinge: '#6e5236', stjart: '#5a4634' },
    duva: { s: 1.9, rygg: '#8a929c', brost: '#98a0ac', hatta: '#5f6b78', vinge: '#a9b0b8', stjart: '#4e565f' },
  };
  function fageln(c, F, x, y, r, typ, pick, flyg, t) {
    const f = FAGEL[typ];
    c.save();
    c.translate(x, y);
    c.scale(CM * f.s * r, CM * f.s);
    if (flyg < 0.5) streck(c, F('#3a2e28'), 0.5, (c) => { c.moveTo(-0.6, -2.6); c.lineTo(-0.9, 0); c.moveTo(0.9, -2.6); c.lineTo(0.8, 0); });
    c.translate(0, -2.4);
    c.rotate(0.62 * pick - 0.3 * flyg);
    c.translate(0, 2.4);
    fyll(c, F(f.stjart), (c) => poly(c, [-3.8, -5.9, -11.4, -4.6, -11.2, -3, -3.6, -3.7]));
    fyll(c, F(f.rygg), (c) => el(c, -0.6, -5.4, 5, 3.4, -0.35));
    fyll(c, F(f.brost), (c) => el(c, 0.9, -4.9, 3.9, 2.8, -0.55));
    if (f.band) streck(c, F(f.band), 1, (c) => { c.moveTo(3.8, -7); c.quadraticCurveTo(2.6, -4.4, 0.4, -2.8); });
    const v = 0.4 * Math.sin(t * 1.3);
    fyll(c, F(f.hatta), (c) => { el(c, 3.9, -8.7, 2.7, 2.5); });
    if (f.kind) fyll(c, F(f.kind), (c) => el(c, 4 + v * 0.5, -7.9, 1.4, 1.05));
    fyll(c, F(typ === 'duva' ? '#d8a8a0' : '#2a2422'), (c) => poly(c, [6.1, -9.3, 8.2 + v * 0.3, -8.5, 6, -8]));
    fyll(c, F('#f4f0e6'), (c) => el(c, 4.9, -9.2, 0.42));
    if (flyg > 0.5) { const s = Math.sin(t * 46); fyll(c, F(f.vinge), (c) => { c.moveTo(1.6, -6.6); c.quadraticCurveTo(-1, -8 - 9 * s, -5.6, -8.4 - 10 * s); c.quadraticCurveTo(-5, -5, -2.6, -4.6); c.closePath(); }); } else { fyll(c, F(f.vinge), (c) => { c.moveTo(1.8, -6.7); c.bezierCurveTo(-1, -8.2, -5, -7, -7.6, -4.6); c.bezierCurveTo(-4.4, -3.4, 0, -3.4, 1.8, -6.7); }); if (typ === 'duva') streck(c, F('#3e444c'), 0.8, (c) => { c.moveTo(-2, -6.9); c.lineTo(-3.4, -4.1); c.moveTo(-3.8, -6.5); c.lineTo(-5, -4.3); }); }
    c.restore();
  }
  // Fågeln kommer flygande till h vid a och ger sig av vid b
  function flygfa(c, S, q, a, b, h, typ, r, pick) {
    if (q < a - 0.9 || q > b + 0.9) return;
    const u = sm(a - 0.9, a, q);
    const ut = kl((q - b) / 0.9);
    const fran = [h[0] - 74, h[1] - 96];
    const till = [Math.min(146, h[0] + 116), h[1] - 118];
    const p = q < a ? mot(fran, h, u) : mot(h, till, ut * ut);
    c.globalAlpha = Math.min(kl((q - a + 0.9) / 0.25), kl((b + 0.9 - q) / 0.25));
    fageln(c, S.Fu, p[0], p[1] - (q < a ? 14 * Math.sin(Math.PI * u) : 0), q < a || q > b ? 1 : r, typ, pick || 0, q < a || q > b ? 1 : 0, S.t);
    c.globalAlpha = 1;
  }

  // ett stearinljus i en stake av mässing: på nedtill i mitten, on hur mycket det brinner
  function ljuslagan(c, S, p, on) {
    const F = (f, m) => S.F(f, 12, m);
    const [x, y] = p;
    if (on > 0.02) {
      const f = 1 + 0.05 * vaj(S.t, 5.3);
      const g = c.createRadialGradient(x, y - 44, 2, x, y - 44, 84 * f);
      g.addColorStop(0, `rgba(255,206,130,${(0.5 * on).toFixed(3)})`);
      g.addColorStop(0.3, `rgba(255,190,110,${(0.2 * on).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,180,90,0)');
      c.fillStyle = g;
      c.fillRect(x - 90, y - 130, 180, 134);
    }
    fyll(c, on > 0.3 ? G.mix(F('#f3ecdc'), '#ffe6b8', 0.45) : F('#f3ecdc'), (c) => rund(c, x - 3.4, y - 36, 6.8, 31, 1.5));
    fyll(c, F('#b8923f'), (c) => { el(c, x, y - 2, 12, 2.6); c.rect(x - 4.6, y - 9, 9.2, 6); });
    streck(c, F('#2a2420'), 0.9, (c) => { c.moveTo(x, y - 36); c.lineTo(x, y - 39.4); });
    if (on > 0.02) {
      const s = 0.9 * vaj(S.t, 3.1, 2);
      fyll(c, `rgba(255,224,150,${on.toFixed(2)})`, (c) => { c.moveTo(x + s, y - 52 - 1.2 * vaj(S.t, 4.1)); c.quadraticCurveTo(x + 4.6, y - 42, x, y - 37); c.quadraticCurveTo(x - 4.6, y - 42, x + s, y - 52 - 1.2 * vaj(S.t, 4.1)); });
      fyll(c, `rgba(255,250,232,${on.toFixed(2)})`, (c) => el(c, x + s * 0.3, y - 42, 1.5, 3.2));
    }
  }

  // Boken, uppslagen mellan händerna: bl sidan som vänds (0…1), f pärmens färg
  function boken(c, P, S, bl, f) {
    const F = (f, m) => S.F(f, P.d, m);
    const [x0, y0] = P.h1;
    const [x1] = P.h2;
    const y = y0 - 22;
    const m = (x0 + x1) / 2;
    fyll(c, F(f), (c) => { c.moveTo(m, y + 4); c.lineTo(x0 - 5, y); c.lineTo(x0 - 4, y + 36); c.lineTo(m, y + 40); c.lineTo(x1 + 4, y + 36); c.lineTo(x1 + 5, y); c.closePath(); });
    fyll(c, F('#e8d27a'), (c) => { el(c, m + (x1 - m) * 0.55, y + 15, 7, 7); });
    fyll(c, F(f), (c) => { el(c, m + (x1 - m) * 0.55 + 3.4, y + 12.6, 6, 6); });
    if (bl > 0.02 && bl < 0.98) { const z = Math.cos(bl * Math.PI); fyll(c, F('#efe8d8'), (c) => { c.moveTo(m, y + 4); c.quadraticCurveTo(m + z * 14, y - 7, m + z * 25, y - 3); c.lineTo(m + z * 25, y + 1); c.quadraticCurveTo(m + z * 14, y - 2, m, y + 6); c.closePath(); }); }
    fingrar(c, P.h1, P, S, -1);
    fingrar(c, P.h2, P, S, 1);
  }

  // Det barnet har ritat på pappret (52 × 38): huset, katten, bollen eller tomten
  function teckning(c, F, i) {
    c.lineCap = 'round';
    if (i === 0) { streck(c, F('#b8342e'), 2.2, (c) => { c.rect(-14, -3, 20, 15); c.moveTo(-17, -3); c.lineTo(-4, -14); c.lineTo(9, -3); }); streck(c, F('#3f7a48'), 1.8, (c) => { c.moveTo(-23, 13); c.lineTo(23, 13); }); fyll(c, F('#e0a82a'), (c) => el(c, 17, -10, 4.4)); } else if (i === 1) { streck(c, F('#c9742e'), 2.2, (c) => { el(c, -9, 4, 9, 7); el(c, 6, -4, 5.4); c.moveTo(2, -8); c.lineTo(2.4, -14); c.lineTo(6, -9.4); c.moveTo(7, -9.4); c.lineTo(10.6, -14); c.lineTo(10.4, -7); c.moveTo(-18, 4); c.quadraticCurveTo(-24, -2, -20, -9); }); } else if (i === 2) { streck(c, F('#23262a'), 2, (c) => { el(c, 9, 5, 7); c.moveTo(-12, -8); c.lineTo(-12, 3); c.lineTo(-17, 13); c.moveTo(-12, 3); c.lineTo(-5, 11); c.moveTo(-18, -3); c.lineTo(-6, -3); el(c, -12, -11.6, 3.6); }); } else { streck(c, F('#2b5fae'), 2.1, (c) => { el(c, 0, 6, 7.4); el(c, 0, -5, 5); }); fyll(c, F('#c9342e'), (c) => poly(c, [-5, -8.6, 5, -8.6, 1, -17])); streck(c, F('#8a5a30'), 1.7, (c) => { c.moveTo(-7, 3); c.lineTo(-16, -3); c.moveTo(7, 3); c.lineTo(16, -3); }); }
  }

  function nallebjorn(c, F, x, y, lut) {
    c.save();
    c.translate(x, y);
    c.rotate(lut);
    c.scale(1.9, 1.9);
    const f = '#a8743e';
    fyll(c, F(f, 0.12), (c) => { el(c, -4.6, -20.6, 2.6); el(c, 4.6, -20.6, 2.6); el(c, -7, -9.4, 2.4, 4.6, 0.5); el(c, 7, -9.4, 2.4, 4.6, -0.5); });
    fyll(c, F(f), (c) => { el(c, 0, -7, 6.4, 6.8); el(c, 0, -16.4, 6.2, 5.6); });
    fyll(c, F('#d8b080'), (c) => { el(c, 0, -14.8, 2.8, 2.2); el(c, -5, -2.2, 3.1, 2.6); el(c, 5, -2.2, 3.1, 2.6); });
    fyll(c, F('#1c1410'), (c) => { el(c, -2.4, -17.6, 0.75); el(c, 2.4, -17.6, 0.75); el(c, 0, -15.6, 1, 0.75); });
    fyll(c, F('#2b5fae'), (c) => { poly(c, [0, -11, -4, -13, -4, -9]); poly(c, [0, -11, 4, -13, 4, -9]); });
    c.restore();
  }

  function gitarren(c, P, S) {
    const F = (f, m) => S.F(f, P.d, m);
    const s = sk(P.d) * P.B.k;
    const [x, y] = pt(P, 6, -104);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(0.5);
    fyll(c, F('#5a3420'), (c) => c.rect(-62, -2, 56, 4));
    fyll(c, F('#3a2214'), (c) => rund(c, -72, -3.4, 12, 6.8, 1.5));
    fyll(c, F('#c98f4a'), (c) => { el(c, 12, 0, 15, 16.5); el(c, -7, 0, 11, 12.4); });
    fyll(c, F('#2a1a10'), (c) => el(c, -3, 0, 4.6));
    fyll(c, F('#5a3420'), (c) => c.rect(12, -4.5, 3, 9));
    streck(c, F('#f0e6d0'), 0.35, (c) => { for (const q of [-1.2, 0, 1.2]) { c.moveTo(-60, q); c.lineTo(13, q); } });
    c.restore();
  }

  // termometern på karmen utanför, som visar hur kallt det är
  function termometern(c, w) {
    const F = w.S.Fu;
    const x = B / 2 + 1;
    fyll(c, F('#e9e6dc'), (c) => rund(c, x - 4.4, -158, 8.8, 46, 4));
    streck(c, F('#8a8d92'), 0.7, (c) => { for (let y = -150; y < -122; y += 5) { c.moveTo(x + 1.6, y); c.lineTo(x + 3.6, y); } });
    const h = kl((w.S.temp + 25) / 55) * 30 + 2;
    fyll(c, F('#c9342e'), (c) => { el(c, x, -118, 2.6); c.rect(x - 0.9, -118 - h, 1.8, h); });
  }

  // Det barnet ritar i imman (streckade linjer i en ruta från −1 till 1; null lyfter fingret)
  const IMMA = [
    ['hjarta', [0, 0.85, -0.55, 0.25, -0.82, -0.25, -0.6, -0.66, -0.25, -0.62, 0, -0.25, 0.25, -0.62, 0.6, -0.66, 0.82, -0.25, 0.55, 0.25, 0, 0.85]],
    ['1x2', [-0.98, -0.34, -0.78, -0.55, -0.78, 0.5, null, null, -0.36, -0.5, 0.2, 0.5, null, null, 0.2, -0.5, -0.36, 0.5, null, null, 0.5, -0.32, 0.66, -0.54, 0.92, -0.5, 0.98, -0.22, 0.5, 0.5, 1.02, 0.5]],
    ['gubbe', [0, -0.85, 0.6, -0.6, 0.85, 0, 0.6, 0.6, 0, 0.85, -0.6, 0.6, -0.85, 0, -0.6, -0.6, 0, -0.85, null, null, -0.3, -0.36, -0.3, -0.14, null, null, 0.3, -0.36, 0.3, -0.14, null, null, -0.46, 0.22, -0.2, 0.46, 0.2, 0.46, 0.46, 0.22]],
    ['stjarna', [0, -0.9, 0.52, 0.74, -0.86, -0.28, 0.86, -0.28, -0.52, 0.74, 0, -0.9]],
  ];
  const matt = (p) => { if (p.L) return p.L; const L = [0]; for (let i = 2; i < p.length; i += 2) { const a = p[i] == null ? [p[i - 2], p[i - 1]] : p[i - 2] == null ? [p[i - 4], p[i - 3]] : [p[i - 2], p[i - 1]]; L.push(L[L.length - 1] + (p[i] == null ? 0 : Math.hypot(p[i] - a[0], p[i + 1] - a[1]))); } p.L = L; return L; };
  function langs(p, u) {
    const L = matt(p);
    const m = u * L[L.length - 1];
    for (let i = 1; i < L.length; i++) {
      if (p[2 * i] == null || m > L[i]) continue;
      const j = p[2 * i - 2] == null ? i - 2 : i - 1;
      const f = kl((m - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]));
      return [lerp(p[2 * j], p[2 * i], f), lerp(p[2 * j + 1], p[2 * i + 1], f)];
    }
    return [p[p.length - 2], p[p.length - 1]];
  }
  function imman(c, I, F) {
    if (I.a < 0.01) return;
    const g = c.createRadialGradient(I.x, I.y, 4, I.x, I.y, 44);
    g.addColorStop(0, `rgba(226,232,238,${(0.66 * I.a).toFixed(3)})`);
    g.addColorStop(0.62, `rgba(226,232,238,${(0.52 * I.a).toFixed(3)})`);
    g.addColorStop(1, 'rgba(226,232,238,0)');
    c.fillStyle = g;
    c.fillRect(I.x - 46, I.y - 46, 92, 92);
    if (I.u <= 0) return;
    const p = I.punkter;
    const L = matt(p);
    const m = I.u * L[L.length - 1];
    c.globalAlpha = 0.85 * I.a;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    streck(c, F('#2a2a2e', 60), 3.6, (c) => {
      for (let i = 0; i < L.length; i++) {
        if (p[2 * i] == null) continue;
        const q = [I.x + p[2 * i] * 25, I.y + p[2 * i + 1] * 25];
        if (!i || p[2 * i - 2] == null) { if (L[i] <= m) c.moveTo(...q); continue; }
        if (L[i] <= m) c.lineTo(...q);
        else { if (L[i - 1] < m) { const s = langs(p, I.u); c.lineTo(I.x + s[0] * 25, I.y + s[1] * 25); } break; }
      }
    });
    c.globalAlpha = 1;
  }

  // ---------- hemmen ----------

  const GRANNE = { k: 0.99, ax: 19, hud: '#b57d58', har: '#2a1c14', fris: 'kort', mustasch: '#2a1c14', fas: 3.2, strut: ['#3f7a48', '#e8c65a'], kl: { typ: 'troja', f: '#8a7a4a', f2: '#5e5230' } };
  const HEM = {
    tanten: { klad: () => TANT, rum: 'tant', lampa: 'skarm', gardin: { typ: 'lang', f: '#e9e2d2', kappa: true }, katt: true, termo: true, ljus: 14, stjarna: { x: -58, y: -186, s: 0.66 },
      kruk: (S) => [{ typ: S.v.advent ? 'amaryllis' : 'pelargon', x: -46 }, { typ: 'pelargon', x: -76, f: '#a85a34', s: 0.94 }], vaken: [6.5, 22.7],
      stunder: ['vattna', 'kudden', 'spana', 'stickar', 'duken', 'krukan', 'klappar', 'tvatten', 'flugan', 'titta', 'forbi', 'fagel', 'kattbyter', 'vadrar', 'fordraget', 'ljuset', 'blommor', 'korsord', 'termometer', 'viker', 'dammar', 'apelsin'], natt: ['krukan', 'tvatten', 'kattbyter', 'vatten'], par: 'samtalT', nyar: [[TANT, 0, 34]] },
    farbrorn: { klad: (S) => (S.h < 10.5 || S.h >= 21 ? FARB : FARBL), rum: 'farbror', lampa: 'plat', gardin: { typ: 'lang', f: '#6f7f86' }, kruk: (S) => [{ typ: 'kaktus', x: 76, f: '#8a8478', tomte: S.v.advent }], vaken: [6, 24], tv: true,
      stunder: ['roker', 'kaffe', 'telefon', 'tidning', 'kupong', 'dirigerar', 'mattan', 'tander', 'stracker', 'titta', 'forbi', 'fagel', 'fagelmat', 'vadrar', 'fordraget', 'ljuset', 'rakar', 'radion', 'korsord', 'apelsin'], natt: ['roker', 'vatten'], par: 'samtalF', nyar: [[FARB, 0, 32]] },
    familjen: { klad: () => MAMMA, rum: 'familj', lampa: 'klot', gardin: { typ: 'lang', f: '#d8e2e4', prick: '#5a8aa8' }, staken: { x: -34, s: 0.72 }, kruk: () => [], vaken: [6, 22.4],
      stunder: ['imma', 'studsar', 'kurragomma', 'grimas', 'ballong', 'vinkar', 'bebis', 'bubblor', 'titta', 'forbi', 'fagel', 'vadrar', 'fordraget', 'ljuset', 'teckningen', 'nallen', 'bilen', 'viker', 'saga', 'dammar', 'kaffe'], natt: ['bebis', 'vatten'], nyar: [[PAPPA, -20, 66], [MAMMA, 21, 70], [BARN, 2, 26]] },
    grannen: { vikt: 0.5, klad: () => GRANNE, rum: 'tom', lampa: 'kula', gardin: { typ: 'lang', f: '#a8674a' }, kruk: () => [{ typ: 'blad', x: -70 }], vaken: [6.5, 23.3], tv: true,
      stunder: ['kaffe', 'telefon', 'tidning', 'tander', 'stracker', 'kupong', 'titta', 'forbi', 'vadrar', 'fordraget', 'rakar', 'apelsin'], natt: ['vatten'], nyar: [[GRANNE, 0, 34]] },
    kikaren: { termo: true, klad: () => KIK, rum: 'kikare', lampa: 'plat', gardin: { typ: 'lang', f: '#7a6a4a' }, kruk: () => [{ typ: 'blad', x: 72, f: '#4a5a6a' }], vaken: [5.5, 22.5],
      stunder: ['kikar', 'kaffe', 'telefon', 'tidning', 'titta', 'forbi', 'fagel', 'fagelmat', 'vadrar', 'fordraget', 'ljuset', 'termometer'], natt: ['vatten'], nyar: [[KIK, 0, 34]] },
    paret: { klad: (S) => (S.dagnr % 2 ? HAN : HON), rum: 'par', lampa: 'kula', gardin: { typ: 'lang', f: '#5a3a4a' }, kruk: () => [{ typ: 'blad', x: -74 }], stjarna: { x: 62, y: -150, s: 0.7 }, vaken: [7.5, 24],
      stunder: ['dansar', 'tavlan', 'kaffe', 'telefon', 'tander', 'tva', 'titta', 'forbi', 'vadrar', 'fordraget', 'ljuset', 'viker', 'apelsin'], natt: ['vatten'], nyar: [[HAN, -17, 48], [HON, 17, 44]] },
    gympan: { klad: () => GYMP, rum: 'gympa', lampa: 'klot', gardin: { typ: 'rull', f: '#e6d8c8' }, kruk: () => [{ typ: 'blad', x: 74, f: '#b8683f' }], staken: { x: -20, s: 0.7 }, vaken: [6, 22.8], tv: true,
      stunder: ['gympar', 'telefon', 'kaffe', 'tander', 'yoga', 'titta', 'forbi', 'vadrar', 'fordraget', 'ljuset'], natt: ['vatten'], nyar: [[GYMP, 0, 36]] },
    laseren: { klad: () => LAS, rum: 'laser', lampa: 'skarm', gardin: { typ: 'lang', f: '#6a4a34' }, kruk: () => [{ typ: 'pelargon', x: 74 }], stjarna: { x: -56, y: -150, s: 0.7 }, vaken: [7, 24.9],
      stunder: ['laser', 'kaffe', 'tidning', 'titta', 'forbi', 'fagel', 'vadrar', 'ljuset', 'korsord'], natt: ['vatten'], nyar: [[LAS, 0, 36]] },
    putsaren: { klad: () => PUTS, rum: 'putsar', lampa: 'kula', gardin: { typ: 'rull', f: '#c8564a' }, kruk: () => [], staken: { x: 0, s: 0.72 }, vaken: [6, 22.2],
      stunder: ['putsar', 'telefon', 'kaffe', 'stryker', 'viker', 'titta', 'forbi', 'fordraget', 'vadrar'], natt: ['vatten'], nyar: [[PUTS, 0, 36]] },
    studenten: { klad: () => STUD, rum: 'student', lampa: null, gardin: { typ: 'lang', f: '#46566a' }, kruk: () => [{ typ: 'kaktus', x: -72, f: '#d9a03c' }], vaken: [8.5, 25.4],
      stunder: ['danslur', 'telefon', 'kaffe', 'tander', 'gitarr', 'titta', 'forbi', 'vadrar', 'fordraget'], natt: ['vatten'], nyar: [[STUD, -16, 44], [GRANNE, 18, 54]] },
    tomt: { klad: () => GRANNE, rum: 'tom', lampa: 'kula', gardin: { typ: 'lang', f: '#b8ae9a' }, kruk: () => [], stjarna: { x: 0, y: -170, s: 0.9 }, vaken: [16, 22], stunder: [], natt: [], nyar: [] },
  };
  // vilka som bor var (mitten och underkanten i rum-fasad.js)
  const BOR = { '-60,178': 'grannen', '330,178': 'tanten', '690,178': 'farbrorn', '1050,178': 'familjen', '-60,-302': 'laseren', '330,-302': 'kikaren', '690,-302': 'paret', '1050,-302': 'gympan', '330,-782': 'laseren', '690,-782': 'putsaren', '1050,-782': 'studenten' };

  // ---------- vad som händer när ----------
  //
  // Fler saker men aldrig mer på en gång (2026-12-31, användarens önskemål: "det ska vara fler grejor – men inte mer
  // intensivt"): fönstren på en våning turas om. Våningen har en gemensam följd i block om BLOCK sekunder, där allt som
  // passar timmen, vädret och ljuset (nar) lottas in en gång var, sedan en paus, så att det för det mesta händer något i ett
  // fönster i taget och ibland i inget. Aldrig samma fönster två gånger i rad, aldrig samma sak igen på ett tag (ALDER), och
  // det yviga (YVIGT) högst en gång på YGLES stunder. När de flesta har lagt sig blir pauserna långa.
  // Under det som är tyst (ett ljus som brinner, nallen på brädan) får nästa börja i ett annat fönster.
  // Alla går och rör sig i lugn takt: LUGN gånger den tid stunderna är skrivna i (fart för de stunder som har en egen).
  const BLOCK = 2400;
  const FAS = 900;            // (blocken börjar inte på hel timme: inget ska brytas vid tolvslaget)
  const LUGN = 0.8;
  const PAUS = [6, 34];
  const PAUSUPP = [20, 80];   // (högre upp, där flera våningar syns på en gång: i telefonen)
  const NATTPAUS = [110, 300];
  const ALDER = 9;
  const YGLES = 11;
  const YVIGT = new Set(['studsar', 'kurragomma', 'ballong', 'grimas', 'dirigerar', 'mattan', 'gympar', 'danslur', 'duken']);
  const takt = (n) => STUND[n].fart || (YVIGT.has(n) ? 0.92 : LUGN);
  const tiden = (n) => STUND[n].dur / takt(n);

  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  // Våningen V: { yb, dagnr, hus: [{ id, hem, S }] } → stunderna i blocket b: [{ id, n, a, d, fro }]
  function lagt(V, b, forra) {
    const R = G.rng(hash(`${b}|${V.yb}|${V.dagnr}`));
    const L = [];
    const nyar = V.hus.length && V.hus[0].S.v.nyar;
    if (nyar) {
      // nyårsnatten: några i taget kommer fram och ser på raketerna en stund, och vid tolvslaget nästan alla
      for (const { id, hem } of V.hus) {
        if (!hem.nyar.length) continue;
        const r = G.rng(hash(`nyar${id}|${b}`));
        const dygn = 86400;
        for (let t = r() * 160; t < BLOCK - 100;) {
          const kl0 = (((b * BLOCK - FAS + t) % dygn) + dygn) % dygn;
          const tolv = kl0 > dygn - 330 && kl0 < dygn - 30;
          const d = Math.min(BLOCK - t - 90 * r(), tolv ? 420 + 300 * r() : 100 + 130 * r());
          if (tolv || r() < 0.62) L.push({ id, n: 'nyar', a: t, d, fro: (hash(id) % 997) + t | 0 });
          t += d + 60 + 170 * r();
        }
      }
      return L;
    }
    const alla = [];
    let sover = 0;
    for (const h of V.hus) {
      if (h.S.natt) sover++;
      for (const n of h.S.natt ? h.hem.natt : h.hem.stunder) {
        const v = STUND[n].nar(h.S) * (h.hem.vikt || 1);
        if (v > 0) alla.push({ h, n, k: -Math.log(1 - 0.999 * G.rng(hash(`${b}|${h.id}|${n}|${V.dagnr}`))()) / v });
      }
      // (tanten och farbrorn talar med varandra)
      if (h.hem.par === 'samtalT' && h.S.samtal && V.hus.some((x) => x.hem.par === 'samtalF' && !x.S.natt) && !h.S.natt) alla.push({ h, n: 'samtalT', med: V.hus.find((x) => x.hem.par === 'samtalF'), k: -Math.log(1 - 0.999 * G.rng(hash(`${b}|samtal|${V.dagnr}`))()) / 2.4 });
    }
    if (!alla.length) return L;
    alla.sort((x, y) => x.k - y.k);
    const s = V.hus.length ? sover / V.hus.length : 0;
    const P0 = V.yb < 0 ? PAUSUPP : PAUS;
    const vila = [lerp(P0[0], NATTPAUS[0], s * s), lerp(P0[1], NATTPAUS[1], s * s)];
    const forr = forra ? forra.slice(-ALDER).map((x) => ({ id: x.id, n: x.n })) : [];
    let sedan = forra ? forr.length - 1 - forr.map((x) => YVIGT.has(x.n)).lastIndexOf(true) : 4;
    const ledig = {};
    let kvar = alla.slice();
    let t = R() * vila[1] * 0.7;
    while (t < BLOCK - 20) {
      if (!kvar.length) kvar = alla.slice();
      const sist = forr[forr.length - 1];
      const ryms = (x) => t + tiden(x.n) < BLOCK && !((ledig[x.h.id] || 0) > t) && !(x.med && (ledig[x.med.id] || 0) > t);
      const yvig = (x) => YVIGT.has(x.n) && sedan < YGLES;
      let i = kvar.findIndex((x) => ryms(x) && !yvig(x) && !(sist && sist.id === x.h.id) && !forr.some((y) => y.n === x.n));
      if (i < 0) i = kvar.findIndex((x) => ryms(x) && !yvig(x) && !(sist && sist.n === x.n) && (s > 0.5 || !(sist && sist.id === x.h.id)));
      if (i < 0) { if (kvar.length < alla.length) kvar = alla.slice(); t += 12; continue; }
      const x = kvar.splice(i, 1)[0];
      const d = tiden(x.n);
      const fro = (hash(`${b}|${x.h.id}|${x.n}`) % 9973) + (t | 0);
      L.push({ id: x.h.id, n: x.n, a: t, d, fro });
      ledig[x.h.id] = t + d + 8;
      if (x.med) { L.push({ id: x.med.id, n: 'samtalF', a: t, d, fro }); ledig[x.med.id] = t + d + 8; }
      forr.push({ id: x.h.id, n: x.n });
      if (forr.length > ALDER) forr.shift();
      sedan = YVIGT.has(x.n) ? 0 : sedan + 1;
      const r = R();
      t += (STUND[x.n].tyst ? Math.min(d, 22 + 10 * R()) : d) + lerp(vila[0], vila[1], r * r);
    }
    return L;
  }
  function blocket(V, b) {
    let L = V.block.get(b);
    if (!L) {
      L = lagt(V, b, lagt(V, b - 1, null));
      L.av = {};
      for (const x of L) (L.av[x.id] || (L.av[x.id] = [])).push(x);
      if (V.block.size > 3) V.block.clear();
      V.block.set(b, L);
    }
    return L;
  }

  // Det som minns från bild till bild, också när fasaden byggs om: stunden som pågår (den spelas färdigt fast timmen eller
  // vädret ändras), blicken, lampan och katten.
  const MINNE = new Map();
  const minnet = (w) => { let m = MINNE.get(w.id); if (!m) MINNE.set(w.id, (m = { v: {}, nu: null, sist: -1e9 })); return m; };
  function mjukt(w, namn, mal, takt) {
    const m = w.minne.v;
    if (w.still || m[namn] == null || !w.sett) { m[namn] = mal; return mal; }
    m[namn] += (mal - m[namn]) * (1 - Math.exp(-takt * w.dt));
    return m[namn];
  }

  function stunden(w, T) {
    const b = Math.floor((T + FAS) / BLOCK);
    const t0 = b * BLOCK - FAS;
    const u = T - t0;
    const m = w.minne;
    const L = blocket(w.van, b).av[w.id];
    const s = L && L.find((x) => u >= x.a && u < x.a + x.d);
    const ger = (x, a) => ({ n: x.n, q: (T - a) * takt(x.n), fro: x.fro, dur: x.d * takt(x.n) });
    if (w.still) return s ? ger(s, t0 + s.a) : null;
    if (m.nu && T >= m.nu.a && T < m.nu.a + m.nu.d) return ger(m.nu, m.nu.a);
    m.nu = null;
    // (en stund börjar från början, utom när man kommer ut på gatan: då pågår den redan)
    if (s && (!w.sett || u - s.a < 0.6)) { m.nu = { n: s.n, a: t0 + s.a, d: s.d, fro: s.fro }; return ger(s, m.nu.a); }
    return null;
  }

  // ---------- att bygga ----------

  function bygg(V, v, L, matt, fonster) {
    G = matt;
    const syns = fonster.filter((f) => f.cx + 130 > V.x && f.cx - 130 < V.x + V.w && f.yb + 30 > V.y && f.yb - H < V.y + V.h);
    if (!syns.length) return null;
    const h = v.timme + v.minut / 60;
    const regn = v.fall === 'regn' || v.fall === 'blandat';
    const sno = v.fall === 'sno';
    const mork = 1 - L.dag;
    const bas = { v, L, h, regn, sno, vat: regn || sno, temp: v.temp, dagnr: v.ar * 372 + v.manad * 31 + v.dag, dr: -kl((v.vind || 0) / 8, 0.05, 1.2), samtal: h >= 8.5 && h < 21 && !regn && !sno && v.temp > -5 };
    // (nyårsafton är alla uppe längre)
    const sent = v.nyar || (v.manad === 12 && v.dag === 31 && h >= 20);
    const hemma = (id) => {
      const hem = HEM[BOR[id] || 'tomt'];
      const uppe = (a) => a >= hem.vaken[0] && a < hem.vaken[1];
      const S = { ...bas, natt: !sent && !uppe(h) && !uppe(h + 24), w: null };
      S.B = hem.klad(S);
      return { id, hem, S };
    };
    // våningarna, med alla som bor där, också de som inte syns just nu
    const VAN = new Map();
    for (const { yb } of syns) if (!VAN.has(yb)) VAN.set(yb, { yb, dagnr: bas.dagnr, block: new Map(), hus: Object.keys(BOR).filter((id) => id.endsWith(`,${yb}`)).map(hemma) });
    const W = syns.map((f) => {
      const id = `${f.cx},${f.yb}`;
      const van = VAN.get(f.yb);
      const { hem, S } = van.hus.find((x) => x.id === id) || hemma(id);
      const { natt } = S;
      const fro = Math.round(f.cx * 7 - f.yb * 3) + bas.dagnr * 131;
      // hur mörkt det är högt upp på fasaden på kvällen (rf-upp i rum-fasad.js), för det som är utanför fönstret
      const upp = 1 - 0.75 * mork * kl((250 - (f.yb - 60)) / (250 - V.y));
      const w = { ...f, id, hem, S, fro, natt, van, kvall: 1 - sm(0.42, 0.74, L.dag), tv: hem.tv && h >= 18.5 && h < 23.6 && (bas.dagnr + f.cx) % 3 !== 0, minne: null, dt: 0, still: false, sett: false, upp };
      w.minne = minnet(w);
      S.w = w;
      const M2 = (c) => G.mix('#05060a', c, upp);
      w.bage = M2(G.mix('#2a2622', G.mix('#f4efe4', '#a6abb2', 0.25 * L.m), L.dag));
      w.jarn = M2(G.mix('#0c0e10', '#3a3e44', L.dag));
      w.sno = M2(G.snoC(L));
      w.lampmal = natt || v.nyar && !hem.nyar.length ? 0 : w.kvall * (0.42 + 0.58 * mork) * (w.tv && !v.nyar ? 0.5 : 1);
      w.stang = new Path2D();
      for (let x = -B / 2 - 12; x <= B / 2 + 12; x += 16) { w.stang.moveTo(x, -90); w.stang.lineTo(x, 0); }
      w.kruk = hem.kruk(S);
      return w;
    });
    const x0 = Math.max(V.x, Math.min(...syns.map((f) => f.cx)) - 160);
    const x1 = Math.min(V.x + V.w, Math.max(...syns.map((f) => f.cx)) + 160);
    const y0 = Math.max(V.y, Math.min(...syns.map((f) => f.yb)) - H - 50);
    const y1 = Math.min(V.y + V.h, Math.max(...syns.map((f) => f.yb)) + 46);
    return { W, V, v, L, R: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
  }

  // ---------- att rita ----------

  // Ljuset i fönstret: F(c, d, m) färgen c på djupet d (cm), m mörkare. Vid rutan (d < 20) dagsljuset eller, på kvällen,
  // rummets lampa bakifrån; längre in lampan, och på dagen allt mindre av gatans ljus.
  function ljusI(w, ln) {
    const L = w.S.L;
    const mork = 1 - L.dag;
    const ute = kl((0.17 + 0.83 * L.dag) * lerp(w.upp, 1, 0.4) + 0.3 * ln * mork, 0.05, 1);
    const varm = 0.15 * ln * mork + 0.03;
    const dag = Math.pow(L.dag, 1.1);
    return (c, d = 40, m = 0) => {
      const dd = dag * (0.12 + 0.72 * Math.exp(-Math.max(0, d) / 130));
      const inne = kl(dd + 0.84 * ln * (1 - 0.5 * dd), 0.045, 1);
      return ton(c, lerp(ute, inne, sm(-8, 58, d)), varm, m);
    };
  }

  const KATTX = 60;
  function kattNu(w, Z, t) {
    const S = w.S;
    const u = (((t + w.fro) % 97) + 97) % 97;
    const b = S.folj({ d: 20, x: KATTX / sk(20) }, 0.8, 'katt');
    const k = { x: KATTX, r: -1, hy: K(u, [38, 9, 41, 8, 80, 8, 83, 9]), sy: K(u, [38, 24, 41, 9.5, 80, 9.5, 83, 24]), v: b.v, n: 0.6 * b.n, oga: Math.sin(t * 0.31 + w.fro) > 0.86 ? 0.1 : blink(t * 0.6, 2), sving: sm(0.7, 1, Math.sin(t * 0.43 + 1)), ...(Z && Z.katt) };
    for (const [n, takt] of [['hy', 9], ['sy', 9], ['v', 9], ['n', 9], ['r', 13]]) k[n] = mjukt(w, `katt-${n}`, k[n], takt);
    if (Math.abs(k.r) < 0.3) k.r = k.r < 0 ? -0.3 : 0.3;
    k.t = t;
    return k;
  }

  // Det som står still i ett fönster – rummet med lampan, och gardinerna, adventsljusen och krukorna – ritas en gång och
  // läggs på som en bild, tills något i det ändras (nyckel): ett par bilder i stället för alla böcker, prickar och blad
  // för varje bildruta. DUK: dukens bildpunkter per enhet och var den börjar, så att bilden hamnar mitt på bildpunkterna.
  let DUK = { px: 1, e: 0, f: 0 };
  function bilden(c, w, namn, nyckel, rita) {
    const { px, e, f } = DUK;
    const b = w.minne[namn] || (w.minne[namn] = { duk: document.createElement('canvas'), k: '' });
    const x = Math.floor((w.cx - B / 2) * px + e);
    const y = Math.floor((w.yb - H) * px + f);
    const bw = Math.ceil(B * px) + 2;
    const bh = Math.ceil((H + 10) * px) + 2;
    const k = `${nyckel}|${px}|${e}|${f}`;
    if (b.k !== k || b.duk.width !== bw) {
      if (b.duk.width !== bw || b.duk.height !== bh) { b.duk.width = bw; b.duk.height = bh; }
      const q = b.duk.getContext('2d');
      if (!q) { rita(c); return; }
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.clearRect(0, 0, bw, bh);
      q.setTransform(px, 0, 0, px, w.cx * px + e - x, w.yb * px + f - y);
      rita(q);
      b.k = k;
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(b.duk, x, y);
    c.restore();
  }
  // (de dukarna, så att fasaden kan lämna tillbaka deras minne: slapp i rum-fasad.js)
  const dukar = () => [...MINNE.values()].flatMap((m) => [m.rum, m.fram]).filter(Boolean).map((b) => b.duk);

  function ritaFonstret(c, w, t, T, folk) {
    const { S, hem } = w;
    const { L, v } = S;
    S.t = T;
    const s = stunden(w, T);
    // blicken mot den som går närmast på trottoaren, annars lite hit och dit (a hur mycket)
    S.folj = (P, a = 1, namn = 'blick') => {
      const x = w.cx + px(P.x, P.d);
      let nar = null;
      for (const f of folk) if (Math.abs(f[0] - x) < 460 && (nar == null || Math.abs(f[0] - x) < Math.abs(nar - x))) nar = f[0];
      const mv = nar == null ? 0.34 * vaj(T, 0.2, w.fro) : kl((nar - x) / 340, -0.7, 0.7);
      return { v: a * mjukt(w, `${namn}-v`, mv, 1.7), n: a * mjukt(w, `${namn}-n`, nar == null ? 0.3 : 0.6, 1.5) };
    };
    S.dur = s ? s.dur : 0;
    S.fr = (i) => G.rng(w.fro * 3 + (s ? s.fro : 0) * 17 + i * 101)();
    const ln = mjukt(w, 'ln', w.lampmal, 1.4);
    S.F = ljusI(w, ln);
    S.Fu = (f, m = 0) => S.F(f, -20, m);
    let Z = s ? STUND[s.n].rita(s.q, S) : null;
    const lnZ = Z && Z.ln != null ? Math.max(ln, Z.ln * puls(s.q, 0, 1.4, s.dur - 1.4, s.dur)) : ln;
    if (lnZ !== ln) { S.F = ljusI(w, lnZ); Z = STUND[s.n].rita(s.q, S); }
    w.ln = lnZ;
    w.sysslar = Boolean(Z);
    Z = Z || { folk: [] };
    const F = S.F;
    const op = Z.op || 0;
    const inne = [];
    const ute = [];
    for (const P of Z.folk) (P.ut ? ute : inne).push(P);

    c.save();
    c.translate(w.cx, w.yb);
    c.clearRect(-158, -H - 48, 316, H + 92);
    // skenet ut på karmen på kvällen
    if (lnZ > 0.05 && w.kvall > 0.05) {
      const g = w.gloria || (w.gloria = (() => { const q = c.createRadialGradient(0, -H / 2, 60, 0, -H / 2, 215); q.addColorStop(0, 'rgba(255,196,120,.34)'); q.addColorStop(0.55, 'rgba(255,184,110,.12)'); q.addColorStop(1, 'rgba(255,180,100,0)'); return q; })());
      c.globalAlpha = lnZ * w.kvall * 0.7;
      c.save();
      c.scale(0.73, 1);
      c.fillStyle = g;
      c.fillRect(-215, -H - 48, 430, H + 92);
      c.restore();
      c.globalAlpha = 1;
    }
    c.save();
    c.clip(op > 0.004 ? oppet() : rutor());
    // rummet: taket, väggen och det som hänger på den
    const R = RUM[hem.rum];
    const nyckel = `${Math.round(lnZ * 80)}|${Math.round(L.dag * 400)}|${v.timme}|${v.minut}|${v.advent}|${w.natt}`;
    bilden(c, w, 'rum', nyckel, (c) => {
      fyll(c, F(R.tak, 300, 0.06), (c) => c.rect(-B / 2, -H, B, H + VAGG));
      fyll(c, F(R.vagg, 320), (c) => c.rect(-B / 2, VAGG, B, 10 - VAGG));
      fyll(c, F(R.tak, 320, 0.22), (c) => c.rect(-B / 2, VAGG - 3, B, 7));
      R.rita(c, (f, m = 0) => F(f, 330, m), w);
      lampan(c, w, (f, m = 0) => F(f, LAMPD, m), lnZ);
    });
    if (w.tv) {
      // tv:ns sken i taket och på väggen: i mjuka steg, som när bilden växlar
      const n = T * 0.55;
      const i = Math.floor(n);
      const r = (k) => G.rng(k * 31 + w.fro)();
      const a = lerp(r(i), r(i + 1), sm(0, 0.35, n - i));
      c.fillStyle = `rgba(${120 + 50 * r(i + 7) | 0},${160 + 30 * r(i + 3) | 0},255,${(0.09 + 0.1 * a).toFixed(3)})`;
      c.fillRect(-B / 2, -H, B, H + 6);
    }
    const lager = [...inne.map((P) => [P.d, (c) => person(c, P, F)]), ...(Z.inne || [])];
    lager.sort((a, b) => b[0] - a[0]);
    for (const [d, r] of lager) if (d >= 9) r(c);
    const drag = op * (0.35 + 0.1 * Math.min(6, v.vind || 0)) + (Z.svaj || 0);
    const undan = (Z.undan || 0) * 120;
    const [gd0, gd1] = Z.gd || [0, 0];
    const prydnad = (c) => {
      // det som står på fönsterbrädan
      fyll(c, F('#d8d0c0', 10, 0.2), (c) => c.rect(-B / 2, -5, B, 9));
      if (v.advent) {
        const on = w.natt ? 0.75 : 1 - 0.35 * L.dag;
        if (hem.stjarna) { c.save(); const { x, y, s: k } = hem.stjarna; c.translate(x, y); c.scale(k, k); c.translate(-x, -y); stjarnan(c, x, y, F, on); c.restore(); }
        if (hem.staken) { c.save(); c.translate(hem.staken.x, undan); c.scale(hem.staken.s, hem.staken.s); staken(c, 0, F, on); c.restore(); }
      }
      w.kruk.forEach((k, i) => krukan(c, { ...k, ...((Z.kruka && Z.kruka[i]) || {}) }, F, T, drag));
    };
    const stilla = drag < 1e-3 && gd0 < 1e-3 && gd1 < 1e-3 && !undan && !Z.kruka && !Z.handen;
    if (stilla) bilden(c, w, 'fram', nyckel, (c) => { gardinen(c, w, F, T, 0, 0, 0); prydnad(c); });
    else gardinen(c, w, F, T, gd0, gd1, drag);
    if (Z.handen) { const [p, Bn] = Z.handen; c.save(); c.translate(p[0], p[1]); c.scale(1.7, 1.7); handen(c, Bn, (f, m) => F(f, 40, m), 0, 0, Math.PI, 1); c.restore(); }
    if (!stilla) prydnad(c);
    if (Z.nystan && Z.nystan.a > 0.02) {
      const { x, r, till, a } = Z.nystan;
      c.globalAlpha = a;
      streck(c, F('#c9443a', 20), 1, (c) => { c.moveTo(x, -8); c.quadraticCurveTo((x + till[0]) / 2, -4, till[0], till[1]); });
      fyll(c, F('#c9443a', 20), (c) => el(c, x, -6, 9.5));
      streck(c, F('#c9443a', 20, 0.3), 1, (c) => { for (const q of [0, 1, 2]) { c.moveTo(x + 8 * Math.cos(r + q), -6 + 8 * Math.sin(r + q)); c.quadraticCurveTo(x, -6 + q * 2, x - 8 * Math.cos(r + q), -6 - 8 * Math.sin(r + q)); } });
      c.globalAlpha = 1;
    }
    if (hem.katt) katten(c, kattNu(w, Z, T), F);
    for (const [d, r] of lager) if (d < 9) r(c);
    if (Z.glas) Z.glas(c);
    if (Z.imma) imman(c, Z.imma, F);
    // himlen i glaset
    if (op < 0.99 && L.dag > 0.12) {
      c.globalAlpha = 0.24 * L.dag * (1 - op);
      fyll(c, L.sky[0], (c) => poly(c, [-B / 2, -H, B * 0.2, -H, -B / 2, -H * 0.4]));
      c.globalAlpha = 0.1 * L.dag * (1 - op);
      fyll(c, L.sky[2], (c) => poly(c, [B / 2, -H * 0.55, B / 2, 0, -B * 0.1, 0]));
      c.globalAlpha = 1;
    }
    c.restore();
    if (op > 0.004) bagarna(c, w, op);
    // utanför: den som lutar sig ut eller står på balkongen (det under fönsterbrädan syns inte)
    if (hem.termo) termometern(c, w);
    const utom = (rita) => { c.save(); c.beginPath(); c.rect(-150, -H - 48, 300, H + 48 - (Z.kudde ? 9 : 0)); c.clip(); rita(); c.restore(); };
    if (Z.kudde) Z.kudde(c);
    for (const P of ute) utom(() => person(c, Z.framme && w.balkong ? { ...P, bara: 'kropp' } : P, F));
    if (w.balkong) racket(c, w);
    if (Z.ute) for (const r of Z.ute.filter((x, i) => i === 0 && Z.ute.length > 1)) r(c);
    if (Z.framme && w.balkong) for (const P of ute) utom(() => person(c, { ...P, bara: 'armar' }, F));
    if (Z.ute) for (const r of Z.ute.filter((x, i) => !(i === 0 && Z.ute.length > 1))) r(c);
    c.restore();
  }

  // Bara de fönster där något rör sig: var bild när någon är framme, glesare när bara katten eller tv:n rör sig, och
  // annars någon gång då och då (lampan, klockan). nu: alla (fasaden är nybyggd); syn: rutan som syns när gatan går att
  // dra. Den som inte har ritats på ett tag börjar om i det läge som gäller då (sett).
  function rita(c, S, t, T, folkVid, { still = false, nu = false, syn = null } = {}) {
    const ms = performance.now();
    const Tr = c.getTransform();
    DUK = { px: Tr.a, e: Tr.e, f: Tr.f };
    let folk = null;
    for (const w of S.W) {
      if (syn && (w.cx + 158 < syn.x || w.cx - 158 > syn.x + syn.w)) continue;
      const m = w.minne;
      const sedan = ms - m.sist;
      const paus = w.sysslar ? 0 : w.hem.katt ? 60 : w.tv ? 90 : 700;
      w.sett = sedan < 2500;
      // (någon kan vara på väg in, eller lampan på väg att tändas: då ritas det genast)
      if (!nu && !still && sedan < paus && Math.abs((m.v.ln || 0) - w.lampmal) < 0.01 && !stunden(w, T)) continue;
      if (!folk) folk = folkVid ? folkVid(t) : [];
      w.dt = Math.min(0.12, sedan / 1000);
      w.still = still;
      ritaFonstret(c, w, t, T, folk);
      m.sist = ms;
    }
  }

  return { bygg, rita, dukar };
})();
