// SKISS (grenen gym-luft): olika möbleringar av gymmet, ?skiss=A|B|C. Ska inte ut på sajten.
const Q = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
// svep: telefonen på höjden visar en del av datorns rum, och glider i sidled över samma bild (tangens från mitten)
export const SVEP = Q.has("svep") ? { x: Number(Q.get("svep")), th: Number(Q.get("hojd") || 0.3) } : null;
export function svept(k) {
  if (!SVEP) return; const e = k.projectionMatrix.elements; k.fov = (2 * Math.atan(SVEP.th) * 180) / Math.PI; k.updateProjectionMatrix();
  e[8] = SVEP.x / (SVEP.th * k.aspect); k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
}
export function mobla(MATTEN) {
  const S = new URLSearchParams(location.search).get('skiss'); const D = MATTEN.dator; if (!S) return;
  // gemensamt: spegeln på den fria väggen mellan den som lyfter och säcken, Steinheben under klockan, och bort med
  // burken och skivan som bara stod i vägen
  D.burk = null; D.lutade = [[586, 10], [640, 15]];
  D.sten = { ...D.sten, x: 268, y: 290, vrid: 0.014 }; D.klocka = { ...D.klocka, y: 466 };
  D.sack = { ...D.sack, x: -174 }; D.handskar = { ...D.handskar, x: -112 };
  if (S === 'A') { D.spegel = { x: -330, y: 214, w: 152, h: 334, ut: 8, vr: 0, lut: 0 }; D.namn = { x: -404, y: 446, fs: 45 }; }
  if (S === 'C') { D.spegel = { x: -424, y: 214, w: 340, h: 334, ut: 8, vr: 0, lut: 0 }; D.namn = { x: -424, y: 446, fs: 41 }; }
  if (S === 'B') {
    const V = -70; const H = 62; const sx = (x) => (x > 240 ? x + H : x < -240 ? x + V : x);
    D.SB = 846; D.TAK = 610; D.kamera = { fov: 26, p: [0, 272, 1650], m: [0, 246, 0], minst: 1.8 };
    D.lampor = [[-440, 50, 500], [0, 50, 500, 0.45], [432, 50, 500]];
    for (const k of ['bank', 'platt', 'tredje', 'fonster', 'affisch', 'lapp', 'rep']) D[k] = { ...D[k], x: sx(D[k].x) };
    D.affisch.x += 12; D.hink = { ...D.hink, x: 746 }; D.lutade = [[660, 10], [712, 15]];
    D.trappa = { ...D.trappa, x0: -846, x1: -736 };
    D.vila = D.vila.map((q) => ({ ...q, x: sx(q.x) })); for (const k of Object.keys(D.vag)) D.vag[k] = D.vag[k].map(([x, z]) => [sx(x), z]);
    D.klocka = { x: 290, y: 466, s: 1 }; D.sten.x = 290;
    D.sack.x = -190; D.sack.y1 += 0; D.spegel = { x: -374, y: 220, w: 196, h: 344, ut: 8, vr: 0, lut: 0 }; D.namn = { x: -462, y: 474, fs: 46 };
  }
}
