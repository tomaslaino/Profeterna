// Hur kroppen hänger ihop när gänget rör sig, i affären (rum-3d.js) och i gymmet (rum-gym.js). Ställningarna säger var
// händerna, huvudet och bålen ska vara, och de sätts ihop av många rörelser som börjar och slutar var för sig. Här är det
// som gör att det ser ut som en kropp: ingen vändning är tvär, armbågen hoppar inte, axeln följer med armen upp, handen
// släpar efter handleden, och bålen svarar på det armarna gör. Inget nytt ritas, och allt är bara räkning.
//
//   mjukt({ THREE }) → {
//     folj(M, namn, t, x, w)       talen x (en lista) genom en dämpad fjäder: som x, men utan tvära vändningar.
//                                  w: hur styv (30: en tjugondels sekund efter). M: där den minns, en per figur
//     vrid(M, namn, t, q, w)       samma sak för en vridning (quaternion, ändras): slår den runt på en bild går den dit i en båge
//     armbage(M, namn, t, S, W, K) armbågen K på varvet runt linjen från axeln S till handleden W: byter den sida går den
//                                  dit på en kvarts sekund i stället för att vara där i nästa bild. → K
//     axel(M, i, t, s, d, n)       hur axeln följer med armen: upp när handen lyfts och fram när den sträcks. s: sidan (±1),
//                                  d: från axeln till handen i bålens axlar, n: armens längd. → [x, y, z]
//     slap(M, i, t, p, y, fri)     fingrarna släpar efter handleden p, och svänger förbi när den stannar. y: åt vilket håll
//                                  de pekar (ändras), fri: 0–1, noll när handen håller i något som står
//     svar(M, t, armar, n)         bålens svar på armarna ([{ s, d, f }], som axel, f: 0–1 hur mycket armen räknas):
//                                  { twist, side, lean }
//   }
// Kommer det för lång tid mellan två bilder, eller går klockan bakåt, börjar fjädern om där den ska vara.

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const GLAPP = 0.25;

// Ett tal på väg mot mal: kritiskt dämpat, räknat exakt, så att det blir likadant hur tätt det än ritas.
function mot(s, mal, dt, w) {
  const e = Math.exp(-w * dt); const x = s.x - mal; const y = (s.v + w * x) * dt;
  s.v = (s.v - w * y) * e; s.x = mal + (x + y) * e; return s.x;
}
// Med gung (z < 1): svänger förbi och tillbaka
function gungar(s, mal, dt, w, z) {
  const n = Math.ceil(dt / 0.008); const h = dt / n;
  for (let i = 0; i < n; i++) { s.v += ((mal - s.x) * w * w - 2 * z * w * s.v) * h; s.x += s.v * h; }
  return s.x;
}

export function mjukt({ THREE }) {
  const V = () => new THREE.Vector3();
  const ax = V(); const c = V(); const rak = V(); const u = V(); const q = V();

  function folj(M, namn, t, x, w) {
    const s = M[namn]; const dt = s ? t - s.t : -1;
    if (!s || dt < 0 || dt > GLAPP || s.k.length !== x.length) { M[namn] = { t, k: x.map((a) => ({ x: a, v: 0 })) }; return x; }
    s.t = t;
    return s.k.map((k, i) => (dt ? mot(k, x[i], dt, w) : k.x));
  }

  const dq = new THREE.Quaternion();
  function vrid(M, namn, t, Q, w) {
    const s = M[namn]; const dt = s ? t - s.t : -1;
    if (!s || dt < 0 || dt > GLAPP) { M[namn] = { t, q: Q.clone(), v: [0, 0, 0] }; return Q; }
    s.t = t; if (!dt) return Q.copy(s.q);
    // (från dit den ska till där den är, som en axel gånger en vinkel)
    dq.copy(Q).invert().premultiply(s.q); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
    const l = Math.hypot(dq.x, dq.y, dq.z); const a = l > 1e-6 ? (2 * Math.atan2(l, dq.w)) / l : 2;
    const e = [dq.x * a, dq.y * a, dq.z * a].map((x, k) => { const m = { x, v: s.v[k] }; mot(m, 0, dt, w); s.v[k] = m.v; return m.x; });
    u.set(e[0], e[1], e[2]); const v = u.length();
    if (v > 1e-6) Q.premultiply(dq.setFromAxisAngle(u.multiplyScalar(1 / v), v));
    s.q.copy(Q); return Q;
  }

  function armbage(M, namn, t, S, W, K, w = 10) {
    ax.subVectors(W, S); const L = ax.length(); if (L < 1) return K; ax.multiplyScalar(1 / L);
    c.copy(S).addScaledVector(ax, u.subVectors(K, S).dot(ax)); rak.subVectors(K, c); const R = rak.length();
    const s = M[namn] || (M[namn] = { t: -1e9, dit: V(), a: { x: 0, v: 0 }, r: { x: 0, v: 0 } }); const dt = t - s.t; s.t = t;
    if (dt < 0 || dt > GLAPP) { s.a.v = s.r.v = 0; s.r.x = R; s.dit.copy(rak).multiplyScalar(R > 0.01 ? 1 / R : 0); return K; }
    // (en nästan rak arm som böjs: armbågen poppade ut åt sidan på en bild)
    if (dt) mot(s.r, R, dt, 22);
    if (R > 0.01) rak.multiplyScalar(1 / R); else rak.copy(s.dit);
    u.copy(s.dit).addScaledVector(ax, -s.dit.dot(ax));
    if (u.lengthSq() > 0.09) {
      // (vinkeln från där den ska vara till där den är)
      s.a.x = Math.atan2(q.crossVectors(rak, u).dot(ax), rak.dot(u));
      if (dt) mot(s.a, 0, dt, w);
      rak.applyAxisAngle(ax, s.a.x);
    } else s.a.v = 0;
    s.dit.copy(rak); return K.copy(c).addScaledVector(rak, Math.max(0, s.r.x));
  }

  // Överarmen kan inte lyftas utan axeln: den går upp och in mot halsen när handen är i höjd med den eller högre, och
  // fram när handen sträcks fram.
  const AXEL = { upp: 6, fram: 4, in: 1.6, w: 12 };
  function axel(M, i, t, s, d, n) {
    const l = Math.max(1, d.length()); const h = mjuk((d.y / l + 0.45) / 1.35) * mjuk((l / n - 0.15) / 0.5); const f = kl(d.z / n, -0.6, 1);
    const [y, z] = folj(M, `axel${i}`, t, [AXEL.upp * h, AXEL.fram * f * mjuk(Math.abs(f) * 1.6) * (1 - 0.4 * h)], AXEL.w);
    return [(-s * AXEL.in * y) / AXEL.upp, y, z];
  }

  const SLAP = { k: 0.0021, mest: 0.42, w: 19, z: 0.42 };
  function slap(M, i, t, p, y, fri = 1) {
    const n = `slap${i}`; let s = M[n]; const dt = s ? t - s.t : -1;
    if (!s || dt < 0 || dt > GLAPP) { s = M[n] = { t, p: p.clone(), v: V(), f: { x: fri, v: 0 }, a: [0, 1, 2].map(() => ({ x: 0, v: 0 })) }; return y; }
    if (dt) {
      // (farten jämnas ut lite: den räknas ur två lägen)
      u.subVectors(p, s.p).multiplyScalar(1 / dt); s.v.lerp(u, 1 - Math.exp(-dt * 40)); s.p.copy(p); s.t = t; mot(s.f, fri, dt, 14);
      u.copy(y).normalize(); q.copy(s.v).addScaledVector(u, -s.v.dot(u)).multiplyScalar(-SLAP.k); const l = q.length(); if (l > SLAP.mest) q.multiplyScalar(SLAP.mest / l);
      s.a.forEach((a, k) => gungar(a, q.getComponent(k), dt, SLAP.w, SLAP.z));
    }
    const f = kl(s.f.x); return y.normalize().add(q.set(s.a[0].x, s.a[1].x, s.a[2].x).multiplyScalar(f)).normalize();
  }

  // Sträcks en arm fram följer axeln på den sidan med, lyfts den tar bålen emot åt andra hållet, och slår handen i luften
  // går det en liten stöt genom kroppen.
  const SVAR = { twist: 0.085, side: 0.04, lean: 0.03, stot: 0.00022, w: 6.5 };
  function svar(M, t, armar, n) {
    let tw = 0; let si = 0; let le = 0; const s = M.svar; const dt = s ? t - s.t : -1; const fore = s && s.d;
    armar.forEach((a, i) => {
      const k = a.f == null ? 1 : a.f; if (!k) return;
      const f = kl(a.d.z / n, -0.5, 1); const h = kl(a.d.y / n + 0.2, 0, 1); tw -= k * a.s * SVAR.twist * f; si += k * a.s * SVAR.side * h; le += k * (SVAR.lean * (f - 0.4) * 0.5 - 0.02 * h);
      if (fore && dt > 0.001 && dt < GLAPP) { const vz = kl((a.d.z - fore[i].z) / dt, -160, 160); const vx = kl((a.d.x - fore[i].x) / dt, -160, 160); tw += k * a.s * SVAR.stot * vz; si += k * SVAR.stot * 0.5 * vx; }
    });
    const [twist, side, lean] = folj(M, 'svarK', t, [tw, si, le], SVAR.w);
    M.svar = { t, d: armar.map((a) => ({ x: a.d.x, y: a.d.y, z: a.d.z })) };
    return { twist, side, lean };
  }

  return { folj, vrid, armbage, axel, slap, svar };
}
