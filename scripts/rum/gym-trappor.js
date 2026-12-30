// Skiss: tre trappor som stämmer med gatan utanför fönstret (den ligger precis utanför bakväggen, i höjd med fönstrets
// underkant). Alla går upp inne i huset. SKISS=A|B|C node scripts/rum/gym.mjs … --prov <mapp>. Finns bara på grenen.
//   A  längs väggen: i profil utmed bakväggen och ut genom sidoväggen
//   B  upp till porten: rakt upp till porten i bakväggen, i gatans höjd, genom ett hål i taket
//   C  trapphuset: samma öppning som i dag, men i ett murat trapphus som står inne i rummet
// halen(skiss, …) → { sida, tak }: hål i vänstra sidoväggen { z0, z1, y1 } och i taket { x0, x1, z0, z1 }
export function halen(skiss, { TEL, MATT }) {
  const { BAK, SB } = MATT;
  if (skiss === 'A') return { sida: { s: TEL ? 1 : -1, z0: BAK, z1: BAK + (TEL ? 80 : 95), y1: TEL ? 480 : 345 } };
  if (skiss === 'B' && !TEL) return { tak: { x0: -SB, x1: -636, z0: BAK, z1: -60 } };
  if (skiss === 'C') return { sida: { s: TEL ? 1 : -1, z0: BAK, z1: BAK + 60, y1: 330 } };
  return {};
}
export function trappan(skiss, kit, { THREE, karta, duk, lys }, { TEL, MATT }) {
  const { nat, lada, pinne, V, grupp } = kit; const { BAK, SB, TAK } = MATT;
  if (skiss === 'B' && TEL) skiss = 'A';
  const lj = [];
  // ett steg med järn i kanten; fram: åt vilket håll kanten vetter
  const steg = (w, r, d, x, y, z, fram) => { lada(w, r, d, 'betong', x, y - r / 2, z, grupp, 1.3); if (fram[0]) lada(4, 1.6, d - 3, 'stal', x + fram[0] * (w / 2 - 1.7), y - 0.3, z, grupp, 0.6); else lada(w - 3, 1.6, 4, 'stal', x, y - 0.3, z + d / 2 - 1.7, grupp, 0.6); };
  const ror = (a, b, r = 2.4) => { pinne(a, b, r, 'jarn', grupp, 16); for (const q of [a, b]) { const k = nat(new THREE.SphereGeometry(r, 14, 10), 'jarn'); k.position.copy(q); } };
  if (skiss === 'A') {
    const h = TEL ? 1 : -1; const x0 = TEL ? 174 : -584; const RUN = TEL ? 23 : 25; const RIS = TEL ? 18.5 : 18; const DJ = TEL ? 78 : 92; const zm = BAK + DJ / 2; const N = Math.ceil((SB - Math.abs(x0)) / RUN) + 6;
    for (let i = 0; i < N; i++) { const y = (i + 1) * RIS; const x = x0 + h * (i + 0.5) * RUN; steg(RUN + 0.6, y, DJ, x, y, zm, [-h, 0]); }
    // räcket mot rummet: stolpar, ledstång och en stång mitt på
    const zr = BAK + DJ - 5; const P = (i, o) => V(x0 + h * (i + 0.5) * RUN, (i + 1) * RIS + o, zr);
    ror(P(0, 0), P(0, 98), 2.8); ror(P(0, 92), P(N - 1, 92)); ror(P(0, 48), P(N - 1, 48), 1.5); for (let i = 2; i < N; i += 2) pinne(P(i, 0), P(i, 92), 1.6, 'jarn', grupp, 12);
    // trapphuset bakom sidoväggen, i ljus uppifrån
    const xs = h * SB; const L = (N + 2) * RUN;
    lada(L, 700, 14, 'kalk', xs + h * (L / 2 + 0.3), 350, BAK - 7.2); lada(L, 700, 14, 'kalk', xs + h * (L / 2 + 12), 350, BAK + DJ + 10); lada(14, 700, DJ + 30, 'kalk', xs + h * (L + 60), 350, zm);
    lada(6, 7, DJ + 8, 'jarn', xs - h * 1, (TEL ? 480 : 345) + 3, zm); lada(6, TEL ? 480 : 345, 7, 'jarn', xs - h * 1, (TEL ? 480 : 345) / 2, BAK + DJ + 4);
    lj.push({ p: [xs + h * 190, TEL ? 640 : 440, zm + 4], m: [x0 + h * 60, 30, zm + 10], s: TEL ? 1.5e6 : 1.25e6, v: 0.62 });
  }
  if (skiss === 'B') {
    const G = 415; const x0 = -752; const x1 = -640; const w = x1 - x0; const xm = (x0 + x1) / 2; const N = 20; const RIS = G / N; const RUN = 18.5; const z0 = BAK + 66;
    lada(w, 30, 66, 'betong', xm, G - 15, BAK + 33);
    for (let i = 0; i < N; i++) { const y = G - i * RIS - (i ? 0 : 0.2); const z = z0 + (i - 0.5) * RUN; if (i) steg(w, y, RUN + 0.6, xm, y, z, [0, 1]); }
    // sidan ut mot rummet: putsad mur under stegen
    const sida = new THREE.Shape([[0, 0], [66, 0], [66 + (N - 0.4) * RUN, 0], [66, G - 4], [0, G - 4]].map(([a, b]) => new THREE.Vector2(a, b))); const g = new THREE.ExtrudeGeometry(sida, { depth: 9, bevelEnabled: false }); g.rotateY(-Math.PI / 2); nat(g, 'kalk').position.set(x1 + 9, 0, BAK);
    // räcket
    const xr = x1 + 3; const P = (d, o) => V(xr, G - Math.max(0, d - 66) / RUN * RIS + o, BAK + d);
    const slut = 66 + (N - 1.2) * RUN; ror(P(8, 92), P(66, 92)); ror(P(66, 92), P(slut, 92)); ror(P(66, 46), P(slut, 46), 1.5); for (let d = 66; d < slut + 5; d += RUN * 2.6) pinne(P(d, 0), P(d, 92), 1.6, 'jarn', grupp, 12);
    // schaktet över taket, och porten från insidan: två dörrblad med rutor
    const top = 760; lada(w + 30, top - TAK, 14, 'kalk', xm, (top + TAK) / 2, BAK - 7.2); lada(14, top - TAK, 290, 'kalk', -636 + 7, (top + TAK) / 2 + 1, BAK + 135); lada(14, top - TAK, 290, 'kalk', -SB - 7, (top + TAK) / 2, BAK + 135); lada(w + 30, 14, 290, 'kalk', xm, top, BAK + 135); lada(w + 30, top - TAK, 14, 'kalk', xm, (top + TAK) / 2 + 1, -53);
    const DW = 104; const DH = 212; lada(DW + 16, DH + 8, 8, 'jarn', xm, G + DH / 2 + 4, BAK + 3);
    for (const s of [-1, 1]) {
      const cx = xm + s * DW / 4; lada(DW / 2 - 1.5, DH - 2, 6, 'portgron', cx, G + DH / 2, BAK + 8); lada(DW / 2 - 14, 52, 3, 'portgron', cx, G + 36, BAK + 11.5, grupp, 1.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(DW / 2 - 15, 112), karta(duk(160, 448, (c, W, H) => { const l = c.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#6b5534'); l.addColorStop(0.5, '#e7b770'); l.addColorStop(1, '#d8c39a'); c.fillStyle = l; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(20,16,12,.5)'; c.fillRect(0, H * 0.47, W, 8); }), { lyser: 1.25 })); m.position.set(cx, G + 128, BAK + 11.6); grupp.add(m);
      for (const q of [-1, 1]) lada(3, 116, 4, 'portgron', cx + q * (DW / 4 - 7), G + 128, BAK + 12); for (const y of [70, 186]) lada(DW / 2 - 12, 3, 4, 'portgron', cx, G + y, BAK + 12); lada(DW / 2 - 14, 3, 3, 'portgron', cx, G + 128, BAK + 12);
    }
    pinne(V(xm + 4, G + 92, BAK + 11), V(xm + 4, G + 92, BAK + 18), 2, 'krom', grupp, 14);
    lj.push({ p: [xm + 8, 735, -120], m: [xm, 120, -110], s: 0.75e6, v: 0.85 });
  }
  if (skiss === 'C') {
    const h = TEL ? 1 : -1; const kant = TEL ? 166 : -592; const fram = TEL ? -212 : -86; const oppen = TEL ? [178, 262] : [-736, -614]; const OH = TEL ? 206 : 214; const topp = TEL ? 292 : TAK; const T = 13;
    const bit = (a, b, c, d, y0, y1) => { const x = nat(new THREE.BoxGeometry(b - a, y1 - y0, d - c), 'vagg'); x.position.set((a + b) / 2, (y0 + y1) / 2, (c + d) / 2); return x; };
    const xl = TEL ? kant : -SB; const xr = TEL ? SB : kant;
    bit(xl, oppen[0], fram - T, fram, 0, topp); bit(oppen[1], xr, fram - T, fram, 0, topp); bit(oppen[0], oppen[1], fram - T, fram, OH, topp);
    bit(...(h > 0 ? [kant, kant + T] : [kant - T, kant]), BAK, fram - T, 0, topp); if (TEL) lada(xr - xl + 6, 7, fram - BAK + 5, 'betong', (xl + xr) / 2 - 3, topp + 3, (fram + BAK) / 2 + 2);
    const w = oppen[1] - oppen[0]; const xm = (oppen[0] + oppen[1]) / 2; const N = TEL ? 3 : 7; const RUN = TEL ? 22 : 25; const RIS = 17.5; const zf = fram - T - 8;
    for (let i = 0; i < N; i++) { const y = (i + 1) * RIS; steg(w + 20, y, RUN + 0.6, xm, y, zf - (i + 0.5) * RUN, [0, 1]); }
    // vilplanet, och nästa trapplopp åt sidan längs bakväggen
    const vy = (N + 1) * RIS; const zv = zf - N * RUN; const dv = zv - BAK; lada(w + 40, vy, dv, 'betong', xm, vy / 2, BAK + dv / 2, grupp, 1.3); lada(w + 10, 1.6, 4, 'stal', xm, vy - 0.3, zv - 1.7, grupp, 0.6);
    for (let i = 0; i < 9; i++) { const y = vy + (i + 1) * RIS; steg(RUN + 0.6, y, Math.min(dv, 70), xm + h * (w * 0.12 + (i + 0.5) * RUN), y, BAK + Math.min(dv, 70) / 2, [-h, 0]); }
    lada(6, OH, 5, 'jarn', oppen[0] - 3, OH / 2, fram + 1.4); lada(6, OH, 5, 'jarn', oppen[1] + 3, OH / 2, fram + 1.4); lada(w + 12, 6, 5, 'jarn', xm, OH + 3, fram + 1.4);
    const xs = h * SB; lada(260, 700, 14, 'kalk', xs + h * 130, 350, BAK - 7.2); lada(260, 700, 14, 'kalk', xs + h * 138, 350, BAK + 68); lada(14, 700, 100, 'kalk', xs + h * 330, 350, BAK + 30);
    lj.push({ p: [xm + h * (TEL ? 40 : 30), TEL ? 276 : 520, BAK + (TEL ? 34 : 50)], m: [xm, 20, fram + 20], s: TEL ? 1.6e5 : 6e5, v: 1.0 });
  }
  return lj;
}
