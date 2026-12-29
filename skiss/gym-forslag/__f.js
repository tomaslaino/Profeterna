// SKISSER: a kvällsljuset, b nere vid mattan, c stången ni lastar tillsammans
export default async function skiss(f, o = {}) {
  const G = window.__gym; const { THREE, V, L, folk, kam, varld, sp, SK, TU } = G; const X = L.x; const [DL, DT, DJ] = folk; const VI = G.vilor;
  const TEL = innerHeight > innerWidth; const MATT = G.MATT; const KR = '#eef0e6';
  await document.fonts.load('700 40px Caveat');
  const kvall = (s1, s2, s3, s4) => { X.L1.intensity *= s1; X.hemi.intensity *= s2; X.framf.intensity *= s3; X.kant.intensity *= s4; X.L1.color.set('#ffe3b0'); X.kant.color.set('#ffdca0'); X.framf.color.set('#ffdfae'); };
  // ljuset som syns i dammet under lampan
  const kagla = (x, z, y, r0, r1, a) => {
    const h = y; const t = X.canvasTex(256, 256, (g) => { const im = g.createImageData(256, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const u = (i / 255) * 2 - 1; const v = j / 255; const half = (r0 + (r1 - r0) * v) / r1; const k = Math.max(0, 1 - Math.abs(u) / half); const p = (j * 256 + i) * 4; im.data[p] = 255; im.data[p + 1] = 226; im.data[p + 2] = 172; im.data[p + 3] = 255 * a * (k * k * (3 - 2 * k)) * (1 - v) ** 1.3; } g.putImageData(im, 0, 0); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r1, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.set(x, y - h / 2, z); m.castShadow = false; L.ror.add(m);
  };
  const tavla = (rita) => { const g = X.tc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, X.tc.width, X.tc.height); g.setTransform(X.tk, 0, 0, X.tk, 0, 0); g.fillStyle = g.strokeStyle = KR; g.lineCap = 'round'; rita(g, X.tw, X.th); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.45)'; for (const s of X.slit) g.fillRect(...s); g.globalCompositeOperation = 'source-over'; X.tT.needsUpdate = true; };
  const sta = (o1, S, arm = VI.HANG, u = 0, min = 'bas') => { Object.assign(o1, S); o1.flas = 0; o1.slut = 0; o1.bw = 0; o1.P = G.star(o1, arm, u); G.minen(o1, min); };
  const titta = (o1, x, y, z) => G.blickMot(o1, x, y, z);
  document.querySelectorAll('.gym-knapp').forEach((b) => { b.style.display = 'none'; });

  if (f === 'a') {
    kvall(1.25, 0.4, 0.42, 1.5);
    for (const [x, z] of MATT.lampor) kagla(x, z - 30, MATT.lampY, 40, TEL ? 180 : 230, 0.24);
  }
  if (f === 'b') {
    // o.vem gör sina tio; de två andra står på var sin sida och räknar
    const o1 = DJ; const andra = [DL, DT];
    SK.ko.push(o1); let n = 0; while (n++ < 30 * 90 && !(SK.nu === o1 && SK.antal === 6)) G.steg(1 / 30);
    for (let i = 0; i < 60 * 2 && SK.antal < 7; i++) G.steg(1 / 60);
    for (let i = 0; i < (o.till || 6); i++) G.steg(1 / 60);
    const P = o1.P; const d = TEL ? 128 : 178;
    sta(andra[0], { x: -d - 6, z: TEL ? -40 : 36, vr: 0.62 }, VI.PEPP, 0.8, 'skratt'); sta(andra[1], { x: d + 4, z: TEL ? -52 : 24, vr: -0.62 }, VI.APPLAD, 0.55, 'skratt');
    titta(andra[0], 0, 60, 230); titta(andra[1], 0, 60, 230);
    o1.P = P; Object.assign(G.St, { y: MATT.bank.krok.y, z: MATT.bank.krok.z, snett: 0 });
    G.scen.traverse((m) => { if (m.isInstancedMesh || m.isPoints) m.visible = false; });
    // bänken, plattformen och det andra som rör sig är i mörkret
    if (TEL) { G.stangB.visible = false; L.ror.children.forEach((c) => { if (c.position.x > 600) c.visible = false; }); }
    kvall(0.95, 0.5, 0.62, 1.3); X.L1.position.set(20, 760, 330); X.L1.target.position.set(0, 0, 90);
    kagla(0, 60, MATT.lampY, 40, 250, 0.13);
    tavla((g, w, h) => {
      g.textAlign = 'center'; g.font = `700 ${TEL ? 900 : 640}px Caveat`; g.fillText('7', w / 2 - 10, TEL ? h / 2 + 285 : 480);
    });
  }
  if (f === 'c') {
    const kg = o.kg || 340;
    // en enda lång stång: allt ni har gjort, tio kilo för varje tia
    const last = o.last; const st = L.stang(last, o.L || 330, o.halv || 205); const Z = o.z ?? 300; st.position.set(0, 44, Z); if (o.fov) { kam.fov = o.fov; kam.updateProjectionMatrix(); }
    if (o.lyfter) {
      if (G.stangT) G.stangT.visible = false;
      const TR0 = { ...G.TR }; Object.assign(G.St, { y: MATT.bank.krok.y, z: MATT.bank.krok.z, snett: 0 }); const mitt = [DL, DT, DJ]; const y = Math.min(...mitt.map((x) => G.lyftHojd(x, 1))) + (o.dy || 0); window.__y = mitt.map((x) => G.lyftHojd(x, 1)); if (TEL) { let k = 0; for (const h of L.ror.children) if (h.children.length === 2 && h !== st && h !== G.stangB && k < 2) { h.visible = false; k++; } }
      mitt.forEach((o1, i) => {
        const F = o1.F; o1.flas = 0; o1.slut = 0; o1.bw = 0; const topp = G.lyftHojd(o1, 1); const u = Math.min(1, (y - 44) / (topp - 44));
        Object.assign(o1, { x: (i - 1) * (o.isar || 132), z: Z, vr: 0 }); Object.assign(G.TR, { x: o1.x, z: Z, vr: 0 });
        o1.P = G.marklyft(o1, u, 0); G.minen(o1, o.min ? o.min[i] : 'kamp');
      });
      Object.assign(G.TR, TR0);
      st.position.y = y;
      // stången böjer sig under tyngden
      const bo = o.boj ?? 14; const inre = (o.halv || 205);
      st.traverse((m) => { if (!m.isMesh) return; m.geometry = m.geometry.clone(); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const a = Math.max(0, Math.abs(x) - 150) / (inre + 60 - 150); p.setY(i, p.getY(i) - bo * a * a * 0.55); } p.needsUpdate = true; m.geometry.computeVertexNormals(); });
    }
    if (o.lyfter) tavla((g, w, h) => { g.textAlign = 'center'; g.font = `700 ${TEL ? 400 : 330}px Caveat`; g.fillText(`${kg} kg`, w / 2, TEL ? h / 2 + 110 : 330); });
    window.__st = st;
  }
  // (rita utan att ställa om någon)
  for (const x of folk) x.klickt = null;
  if (f !== 'a' && f !== 'nu') { G.rita(); } else G.bild();
  return `${f} ok ${SK.antal} ${window.__y || ''}`;
}
