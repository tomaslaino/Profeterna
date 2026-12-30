// Håller isär det som inte får gå in i varandra i gymmet (rum-gym.js). Ställningarna säger var händerna och fötterna ska
// vara, och ingen av dem vet hur tjock kroppen är. Därför rättas det här, sist av allt innan figuren ställs (visa):
//
//   isar(G) → {
//     bal(o1, m), huvud(o1, m)   var bålen och huvudet är i den här bilden (m: deras matriser)
//     handen(o1, p, r)           en hand (mitten p, radien r) i bålen flyttas ut genom den sida den är närmast. → p
//     armbagen(S, W, K, r)       armbågen K vrids runt linjen från axeln S till handleden W tills armen (radien r) går
//                                utanför bålen och huvudet. Handen är kvar där den är. → K
//     fotterna(A, X, lyft)       fotlederna A (två) hålls isär i sidled (X: åt höger), så att benen inte går genom varandra
//                                när hen vänder sig. Det är den fot som är i luften som flyttas (lyft: hur högt var och en är).
//     kanten(x, z, H)            hur högt en fot som är i luften måste vara för att gå fri från det som står på golvet
//   }
//
// Allt är mjukt (inga gränser där något slår till), annars rycker det.

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const mer = (x, w) => (x + Math.sqrt(x * x + w * w)) / 2; // (max(0, x), men rundad: w hur mycket)

export function isar({ THREE }) {
  const V = () => new THREE.Vector3();
  const bM = new THREE.Matrix4(); const bI = new THREE.Matrix4(); const hM = new THREE.Matrix4(); const hI = new THREE.Matrix4(); let F = null;
  const l = V(); const n = V(); const d = V(); const u = V(); const q = V(); const c = V(); const sum = V();
  function bal(o1, m) { F = o1.F; bM.copy(m); bI.copy(m).invert(); }
  function huvud(o1, m) { hM.copy(m); hI.copy(m).invert(); }
  // hur djupt p är i bålen (med r utanpå), och åt vilket håll det är ut (n, i rummets axlar)
  function iBal(p, r) {
    l.copy(p).applyMatrix4(bI); const h = F.torso; if (l.y < -8 - r || l.y > h + r) return 0;
    const a = F.w * 0.98 + r; const b = F.depth * 0.98 + r; const e = Math.hypot(l.x / a, l.z / b); if (e >= 1) return 0;
    // (axlarna är rundade: upptill är det inget att gå in i. e nära noll är mitt i, och då är det framåt som är ut)
    n.set(l.x / (a * a), 0, l.z / (b * b)); const g = n.length(); if (g < 1e-5) n.set(0, 0, 1); else n.multiplyScalar(1 / g);
    const ut = e < 1e-3 ? b : (1 - e) / (g / e); n.transformDirection(bM);
    return Math.min(ut, 40) * mjuk((l.y + 8 + r) / 10) * mjuk((h - 3 + r - l.y) / 9);
  }
  function iHuvud(p, r) {
    l.copy(p).applyMatrix4(hI); const H = F.head; const a = H.rx + r; const b = H.ry + r; const k = H.rz + r; const e = Math.hypot(l.x / a, l.y / b, l.z / k); if (e >= 1) return 0;
    n.set(l.x / (a * a), l.y / (b * b), l.z / (k * k)); const g = n.length(); if (g < 1e-5) return 0; n.multiplyScalar(1 / g).transformDirection(hM);
    return Math.min((1 - e) / (g / Math.max(e, 0.05)), 40);
  }
  function handen(p, r) { for (let i = 0; i < 2; i++) { const x = iBal(p, r); if (x < 0.02) break; p.addScaledVector(n, x); } return p; }
  function armbagen(S, W, K, r) {
    d.subVectors(W, S); const L = d.length(); if (L < 1) return K; d.multiplyScalar(1 / L);
    c.copy(S).addScaledVector(d, u.subVectors(K, S).dot(d)); u.subVectors(K, c); const R = u.length(); if (R < 1.5) return K; // (rak arm)
    for (let v = 0; v < 6; v++) {
      sum.set(0, 0, 0); let mest = 0;
      // (underarmen från armbågen nästan fram till handen, och överarmen närmast armbågen: resten sitter i axeln)
      for (let i = 0; i < 7; i++) {
        const t = i < 5 ? 1 - i * 0.2 : i === 5 ? 0.8 : 0.6; if (i < 5) q.lerpVectors(W, K, t); else q.lerpVectors(S, K, t);
        for (const x of [iBal(q, r), 0]) { const y = x || iHuvud(q, r); if (y > 0) { sum.addScaledVector(n, y * t); mest = Math.max(mest, y); } if (x) break; }
      }
      if (mest < 0.05) break; const s = sum.length(); if (s < 1e-4) break;
      u.subVectors(K, c).addScaledVector(sum, (0.9 * mest) / s); u.addScaledVector(d, -u.dot(d)); const g = u.length(); if (g < 1e-3) break; K.copy(c).addScaledVector(u, R / g);
    }
    return K;
  }
  const BREDD = 23; // skornas bredd (de är 39 långa)
  function fotterna(A, X, lyft) {
    d.subVectors(A[1], A[0]); const x = d.x * X.x + d.z * X.z; const f = Math.abs(d.x * X.z - d.z * X.x);
    // (är den ena långt framför den andra får de gå i samma spår, och är den ena högt uppe får den vara över den andra)
    const m = 1 - mjuk((f - 12) / 26); if (m <= 0) return; const ut = m * mer(BREDD * m - x, 3); if (ut < 0.05) return;
    const s = (lyft[1] + 0.6) / (lyft[0] + lyft[1] + 1.2);
    A[1].x += X.x * ut * s; A[1].z += X.z * ut * s; A[0].x -= X.x * ut * (1 - s); A[0].z -= X.z * ut * (1 - s);
  }
  // lador: [{ x, z, vr, b, d, h }] mitten, vridningen, halva bredden och djupet, och höjden. Skon når 25 framför fotleden:
  // full höjd tills hela skon är utanför, och sedan ner.
  function kanten(x, z, lador) {
    let h = 0; for (const o of lador) { const dx = x - o.x; const dz = z - o.z; const cs = Math.cos(o.vr); const sn = Math.sin(o.vr); const a = Math.abs(dx * cs - dz * sn) - o.b; const b = Math.abs(dx * sn + dz * cs) - o.d; const ut = Math.hypot(Math.max(0, a), Math.max(0, b)); h = Math.max(h, o.h * (1 - mjuk((ut - 17) / 15))); }
    return h;
  }
  return { bal, huvud, handen, armbagen, fotterna, kanten };
}
