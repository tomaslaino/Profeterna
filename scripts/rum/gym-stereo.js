// Stereon på hantelstället i gymmet, kassettstället och lappen med kanalerna på väggen bredvid (den bakade bilden, gym.html).
// Måtten och det som är skrivet för hand står i public/rum-gym-stereo.js, och där läggs allt som rör sig ovanpå: visaren,
// skenet i skalan, bandet i luckan, tangenterna och ringen på lappen.
import { svarv } from '/rum-gym-lokal.js';
import { STEREO as S, STALL, LAPP, KASSETT, MHZ, fack, bandX, ryggBild, lappBild } from '/rum-gym-stereo.js';
import { BAND } from '/rum-gym-banden.js';

export function stereon(kit, { THREE, G, duk, karta, papper, flackar, lapp, R }, { MATT }) {
  const { nat, lada, pinne, V, grupp } = kit; const { BAK } = MATT;
  const B = MATT.band; const g = G(B.x, B.y, B.z); const Z = S.z;
  const rund = (profil, seg, m, x, y, z, p = g) => { const q = nat(svarv(THREE, profil, seg), m, p); q.position.set(x, y, z); q.rotation.x = Math.PI / 2; return q; };
  const bild = (w, h, x, y, z, px, rita, o = {}, p = g) => { const q = nat(new THREE.PlaneGeometry(w, h), 'svart', p, false); q.position.set(x, y, z); q.material = karta(duk(Math.round(w * px), Math.round(h * px), (c) => { c.scale(px, px); rita(c, w, h); }), { r: 0.6, ...o }); return q; };

  // Fötterna, hörnen på handtaget och antennen, nedfälld bakom det (lådan är med i stommen)
  for (const s of [-1, 1]) { lada(16, 3, 22, 'gummi', s * 58, 1.5, 0, g, 1); pinne(V(s * 63 - s * 3.4, S.h + 7, -3), V(s * 63 + s * 3.4, S.h + 7, -3), 2.4, 'krom', g, 20); }
  pinne(V(70, S.h + 3, -13), V(-24, S.h + 5, -13), 0.8, 'krom', g, 10); pinne(V(70, S.h + 3, -13), V(20, S.h + 4, -13), 1.2, 'krom', g, 10);

  // Fronten: en ljus plåt upptill och en i mitten
  lada(S.w - 6, 20, 2, 'plastljus', 0, S.skala.y, Z - 0.4, g, 1); lada(60, 58, 2, 'plastljus', 0, 32.5, Z - 0.4, g, 1);
  // skalan, bakom glas i en svart ram
  { const { x, y, w, h } = S.skala; lada(w + 5, h + 3.4, 1.4, 'svart', x, y, Z + 0.7, g, 0.8);
    bild(w, h, x, y, Z + 1.45, 26, (c) => {
      c.fillStyle = '#d9cfae'; c.fillRect(0, 0, w, h); const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(60,40,10,.34)'); l.addColorStop(0.3, 'rgba(60,40,10,0)'); l.addColorStop(1, 'rgba(60,40,10,.12)'); c.fillStyle = l; c.fillRect(0, 0, w, h);
      c.fillStyle = '#231f18'; c.textAlign = 'center'; const px = (f) => S.kant + ((f - MHZ[0]) / (MHZ[1] - MHZ[0])) * (w - 2 * S.kant);
      c.font = '4.6px Anton'; for (let f = 88; f <= 108; f += 4) c.fillText(String(f), px(f), 5.6);
      for (let f = 88; f <= 108; f += 0.5) { const hel = f % 4 === 0; const halv = f % 1 === 0; c.fillRect(px(f) - (hel ? 0.18 : 0.09), 7, hel ? 0.36 : 0.18, hel ? 3.4 : halv ? 2.2 : 1.3); }
      c.fillRect(S.kant - 1, 7, w - 2 * S.kant + 2, 0.16); c.font = '1.9px Anton'; c.textAlign = 'left'; c.fillText('FM', 1.1, 11.7); c.textAlign = 'right'; c.fillText('MHz', w - 1.1, 11.7);
    }, { r: 0.25 }); }
  // strömbrytaren till vänster och volymen till höger, lika stora
  { const k = S.kraft; rund([[k.r - 0.6, 0.2], [k.r + 0.6, 1.2], [k.r + 2, 1.2], [k.r + 2.6, 0]], 72, 'krom', k.x, k.y, Z + 0.6); rund([[0, 2.2], [k.r - 2, 2.2], [k.r - 0.9, 1.4], [k.r - 0.9, 0]], 72, 'svart', k.x, k.y, Z + 0.6);
    bild(8, 8, k.x, k.y, Z + 2.86, 40, (c) => { c.strokeStyle = '#d8d2bd'; c.lineWidth = 0.62; c.lineCap = 'round'; c.beginPath(); c.arc(4, 4.2, 2.2, -Math.PI / 2 + 0.6, 1.5 * Math.PI - 0.6); c.moveTo(4, 1.3); c.lineTo(4, 4); c.stroke(); }, { klar: true }); }
  { const k = S.vol; rund([[k.r - 0.6, 0.2], [k.r + 0.6, 1.2], [k.r + 2, 1.2], [k.r + 2.6, 0]], 72, 'krom', k.x, k.y, Z + 0.6); rund([[0, 5.2], [k.r - 1.6, 5.2], [k.r - 0.9, 4.6], [k.r - 0.7, 0]], 72, 'svart', k.x, k.y, Z + 0.6);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * Math.PI; pinne(V(k.x + Math.cos(a) * (k.r - 0.75), k.y + Math.sin(a) * (k.r - 0.75), Z + 0.8), V(k.x + Math.cos(a) * (k.r - 0.95), k.y + Math.sin(a) * (k.r - 0.95), Z + 4.9), 0.22, 'svart', g, 6); }
    for (let i = 0; i <= 10; i++) { const a = (225 - i * 27) * Math.PI / 180; const r0 = k.r + 3.4; const q = lada(0.34, i % 5 ? 1.1 : 1.9, 0.3, 'krita', k.x + Math.cos(a) * (r0 + 0.6), k.y + Math.sin(a) * (r0 + 0.6), Z + 0.7, g, 0.1); q.rotation.z = a - Math.PI / 2; q.castShadow = false; } }

  // Högtalarna
  for (const s of [-1, 1]) {
    const H = S.hogtalare; const h = G(s * H.x, H.y, Z, g); h.rotation.x = Math.PI / 2; const r = H.r;
    nat(svarv(THREE, [[r - 3.4, 1.5], [r - 1.6, 3.2], [r + 0.6, 3.2], [r + 1.6, 1.6], [r + 1.6, -1]], 96), 'krom', h); nat(svarv(THREE, [[7.4, -2.6], [r - 6, 1.4], [r - 5, 2.7], [r - 3.6, 1.6]], 96), 'svart', h);
    for (const q of [9, 11, 13, 15]) { const t = nat(new THREE.TorusGeometry(q, 0.3, 6, 72), 'gummi', h); t.rotation.x = Math.PI / 2; t.position.y = -2.2 + (q - 7.4) * 0.46; }
    nat(svarv(THREE, [[0, 1.6], [3.4, 1.1], [6.2, -0.6], [7.5, -2.4]], 60), 'plastljus', h);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * Math.PI / 3; const q = G(s * H.x + Math.cos(a) * (r - 0.5), H.y + Math.sin(a) * (r - 0.5), Z + 3.1, g); q.rotation.x = Math.PI / 2; nat(svarv(THREE, [[0, 0.5], [0.8, 0.45], [1, 0]], 12), 'zink', q); }
  }
  // Kassettfacket: ett svart hål (luckan och kassetten ligger ovanpå), och hålen för lysdioderna över det
  { const { x, y, w, h } = S.lucka; lada(w + 2.6, h + 2.6, 1.2, 'plast', x, y, Z + 0.4, g, 0.9); const q = nat(new THREE.PlaneGeometry(w, h), 'svart', g, false); q.position.set(x, y, Z + 1.05); }
  { const { x, y, w, h } = S.vu; lada(w + 1.6, h + 1.2, 1, 'svart', x, y, Z + 0.3, g, 0.4); }
  // Tangenterna: spola bakåt, spela, spola framåt, och stopp (och ut)
  S.tangenter.x.forEach((x, i) => {
    const { y, w, h } = S.tangenter; lada(w + 0.9, h + 1.4, 1.2, 'svart', x, y, Z + 0.3, g, 0.4); lada(w - 0.6, h - 0.4, 4.4, 'tangent', x, y, Z + 2, g, 0.9);
    bild(w - 2, h - 2, x, y, Z + 4.26, 40, (c, W, H) => {
      c.fillStyle = '#1d1c19'; const m = W / 2; const n = H / 2; const tri = (a, b, r) => { c.beginPath(); c.moveTo(a, n - 2); c.lineTo(a + b * r, n); c.lineTo(a, n + 2); c.fill(); };
      if (i === 0) { tri(m, -1, 3); tri(m + 3, -1, 3); } else if (i === 1) tri(m - 1.6, 1, 3.6); else if (i === 2) { tri(m, 1, 3); tri(m - 3, 1, 3); } else { c.fillRect(m - 4.3, n - 1.8, 3.6, 3.6); c.beginPath(); c.moveTo(m + 0.7, n + 0.5); c.lineTo(m + 2.6, n - 1.9); c.lineTo(m + 4.5, n + 0.5); c.fill(); c.fillRect(m + 0.7, n + 1, 3.8, 0.85); }
    }, { klar: true });
  });
  for (const [x, y] of [[-73.5, 5.5], [73.5, 5.5]]) { const q = G(x, y, Z, g); q.rotation.x = Math.PI / 2; nat(svarv(THREE, [[0, 0.8], [1.1, 0.7], [1.4, 0]], 12), 'zink', q); }

  // Sladden, ner bakom hantelstället, och uttaget under kassetterna
  { const ux = B.x + 118; const uy = 36;
    lada(13, 13, 4, 'krita', ux, uy, BAK + 2, grupp, 1.6); const h = nat(svarv(THREE, [[0, 0.6], [4, 0.6], [4.6, 1.4], [5, 0.4]], 32), 'krita'); h.position.set(ux, uy, BAK + 4); h.rotation.x = Math.PI / 2; h.castShadow = false; lada(6, 6, 6, 'plast', ux, uy, BAK + 7, grupp, 2);
    const kurva = new THREE.CatmullRomCurve3([V(B.x + 66, B.y + 8, B.z - 15), V(B.x + 72, B.y - 6, BAK + 8), V(B.x + 74, 60, BAK + 4), V(B.x + 86, 16, BAK + 4), V(ux - 8, 16, BAK + 7), V(ux, uy, BAK + 9)]); nat(new THREE.TubeGeometry(kurva, 90, 0.8, 8), 'svart'); }

  // Banden i stället: ryggen med det som står skrivet (själva banden och stället är med i stommen)
  { const s = G(B.x + STALL.x, STALL.y, BAK, grupp); const px = 26;
    for (let i = 0; i < BAND.length; i++) { const q = nat(new THREE.PlaneGeometry(KASSETT.w - 0.8, KASSETT.t - 0.8), 'svart', s, false); q.position.set(bandX(i), fack(i) - STALL.steg / 2 + 0.5 + KASSETT.t / 2, STALL.d - 0.75); q.receiveShadow = true; q.material = karta(duk(Math.round(KASSETT.w * px), Math.round(KASSETT.t * px), (c, W, H) => ryggBild(c, W, H, i)), { r: 0.6 }); } }
  // Lappen med kanalerna: ett linjerat blad ur ett kollegieblock, uppsatt med tejp
  {
    const { w, h } = LAPP; const px = 24;
    const p = lapp(w, h, B.x + LAPP.x, LAPP.y, 'krita', LAPP.vrid, 2.4); p.material = karta(duk(w * px, h * px, (c, W, H) => {
      papper(c, W, H, '#e9e2cb'); c.fillStyle = 'rgba(70,100,150,.34)'; for (let i = 0; i <= STALL.n; i++) c.fillRect(0, (LAPP.topp + i * STALL.steg) * px, W, 3); c.fillStyle = 'rgba(190,60,50,.4)'; c.fillRect(LAPP.marg * px, 0, 3, H);
      flackar(c, W, H, 3, (a) => `rgba(90,60,20,${a})`, 0.05, 0.14, W * 0.08, W * 0.3); c.save(); c.scale(px, px); lappBild(c); c.restore();
      // (hålen efter pärmen)
      c.globalCompositeOperation = 'destination-out'; for (const y of [0.18, 0.5, 0.82]) { c.beginPath(); c.arc(3 * px, y * H, 1.15 * px, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over';
    }), { r: 0.95 }); p.material.alphaTest = 0.5;
    for (const [q, a] of [[-1, 0.62], [1, -0.7]]) { const k = nat(new THREE.PlaneGeometry(15, 5.4), 'tejp', grupp, false); k.position.set(B.x + LAPP.x + q * (w / 2 - 2), LAPP.y + h / 2 - 1.6, BAK + 2.6); k.rotation.z = a + (R() - 0.5) * 0.1; k.receiveShadow = true; }
  }
}
