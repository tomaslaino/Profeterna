// SKISS (grenen gym-tat): tätare möbleringar av gymmet, ?skiss=A|B|C. Ska inte ut på sajten.
const S = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('skiss');
const F = (h, y, a) => ({ fov: (2 * Math.atan(h / 1650) * 180) / Math.PI, p: [0, 272, 1650], m: [0, y, 0], minst: a });
// flyttar punkterna i ett nät: { namn: [x, z] }
const TAB = {
  A: {
    M: (D) => {
      D.SB = 740; D.trappa = { ...D.trappa, x0: -740, x1: -630 };
      D.platt.x = D.tredje.x = -396; D.spegel.x = -364; D.namn.x = -400; D.rep.x = -335; D.boll.x = -160; D.boll.z = 96;
      D.bank.x = 336; D.fonster.x = 548; D.affisch.x = 612; D.lapp.x = 492; D.sten.x = 278; D.klocka.x = 278; D.hink = { ...D.hink, x: 644 }; D.lutade = [[560, 10], [612, 15]];
      D.lampor = [[-372, 50, 500], [0, 50, 500, 0.45], [372, 50, 500]];
      D.kamera = F(336, 250, 1.86); D.hog.kamera = { ...F(1650 * Math.tan(19 * Math.PI / 180), 250, 0.5), kant: 0.375 }; D.hog.start = 0.12;
    },
    N: (x) => (x > 240 ? x - 62 : x < -260 ? x + 80 : x),
  },
  B: {
    M: (D) => {
      D.SB = 620; D.trappa = { ...D.trappa, x0: -620, x1: -510 };
      D.platt.x = D.tredje.x = -290; D.spegel = { ...D.spegel, x: -334, w: 172 }; D.namn = { ...D.namn, x: -342, fs: 34 }; D.rep.x = -236; D.boll.x = -452; D.boll.z = -92; D.sack = { ...D.sack, z: -150 };
      D.matta.w = 140; D.bank.x = 280; D.bank.z = 10; D.fonster.x = 440; D.affisch.x = 466; D.lapp.x = 366; D.sten.x = 256; D.klocka.x = 256;
      D.hink = { ...D.hink, x: 548 }; D.lutade = [[430, 10], [478, 15]];
      D.lampor = [[-310, 50, 500], [0, 50, 500, 0.45], [310, 50, 500]];
      D.kamera = F(326, 250, 1.7); D.hog.kamera = { ...F(1650 * 0.6, 262, 0.5), kant: 0.2 }; D.hog.start = 0;
    },
    N: (x) => (x > 240 ? x - 118 : x < -260 ? x + 186 : x),
  },
  C: { M: (D) => { D.hog.kamera = { ...F(1650 * 0.46, 225, 0.5), kant: 0.44 }; D.hog.start = 0.1; }, N: (x) => x },
}[S];
export function mobla(MATTEN) {
  if (!TAB) return MATTEN; const D = MATTEN.dator; const { N, Z = (x, z) => z } = TAB; const pt = (q) => ({ ...q, x: N(q.x), z: Z(q.x, q.z) });
  D.vila = D.vila.map(pt); for (const k of Object.keys(D.vag)) D.vag[k] = D.vag[k].map(([x, z]) => [N(x), Z(x, z)]);
  TAB.M(D); return MATTEN;
}
export function nat(NAT) {
  if (!TAB) return NAT; const { N, Z = (x, z) => z } = TAB;
  for (const k of Object.keys(NAT.noder)) { const [x, z] = NAT.noder[k]; NAT.noder[k] = [N(x), Z(x, z)]; }
  return NAT;
}
export function vyer(VY) {
  if (S === 'A') VY.dator = { tw: 0.5, th: 0.4, W: 2300 };
  if (S === 'B') VY.dator = { tw: 0.5, th: 0.66, W: 2100 };
  if (S === 'C') VY.dator = { tw: 0.56, th: 0.52, W: 2500 };
  return VY;
}
