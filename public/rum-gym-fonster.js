// Gymmets fönster (rum-gym-lokal.js): källarfönstret ligger i trottoarens höjd, och utanför går samma människor som går
// förbi affären i samma ögonblick (RumFasad.framfor i rum-fasad.js), i samma kläder, ljus och väder, sedda inifrån:
// åt andra hållet, från skorna och upp till bröstet. Barnen och hundarna syns hela.
//
// Rutan är en egen liten duk framför den bakade bilden, bakom gallret. Gatan (golv till tak, suddig) och rutans smuts
// målas en gång och igen när ljuset eller vädret har ändrats; duken ritas om bara medan någon syns i den.
//
//   gatan({ W, H, px, frys, stilla }) → { duk, rita(ms) }
//     W, H: rutan i cm, px: bildpunkter per cm; frys: fast tid i sekunder (?rum-t), stilla: utan människor
//     ljus() → ljuset ute (RumUte.light), eller null innan vädret är hämtat
//     rita(ms) → true när duken har ändrats (ms: performance.now, samma tid som fasaden går efter)

const SKALA = 0.6; // de går en bit ut på trottoaren: så stora är de mot rutan
const PORT = 100; // rutans mitt på fasaden, i fasadens mått: vid porten
const MARK = 5; // fötterna, i cm från rutans nederkant
const TAKT = 1000 / 30;

const slump = (f) => () => { f = (f * 16807) % 2147483647; return f / 2147483647; };
const duk = (W, H) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H)); return c; };

export function gatan({ W, H, px, frys = null, stilla = false }) {
  const ut = duk(W * px, H * px); const g = ut.getContext('2d');
  const RF = window.RumFasad; const RU = window.RumUte;
  const vadret = () => (window.Vader ? window.Vader.nu() : null);
  let M = null; let bak = null; let glas = null; let sig = ''; let koll = -1e9; let sist = -1e9; let tom = true; let visad = false;

  // Husen mitt emot, gatan och trottoaren
  function mala(v, L) {
    const { mix, facade, sno } = RU.farg; const R = slump(4177); const N = 1 - L.dag;
    const s = duk(ut.width, ut.height); const c = s.getContext('2d'); c.scale(px, px);
    const fot = H * 0.56;
    c.fillStyle = mix(L.sky[2], '#10131c', 0.35 * N); c.fillRect(0, 0, W, H);
    // bottenvåningarna: puts, sockel, port och skyltfönster
    let x = -14; let i = 0;
    for (const [dag, natt] of [['#c9a36a', '#3b3026'], ['#b9b3a4', '#30302f'], ['#b5705a', '#38241f'], ['#d2c08e', '#3d3526']]) {
      const w = 52 + 8 * R(); c.fillStyle = facade(dag, natt, L); c.fillRect(x, 0, w + 0.5, fot);
      c.fillStyle = mix(facade(dag, natt, L), '#000000', 0.38); c.fillRect(x, fot - 7, w + 0.5, 7); c.fillRect(x + w - 1, 0, 1, fot);
      for (let k = 0; k < 2; k++) {
        const port = k === i % 2; const fx = x + 5 + k * (w / 2 - 1); const tand = N > 0.4 && (port ? i === 2 : i !== 1 || k);
        c.fillStyle = tand ? mix('#ffcf85', '#a8652c', 0.15 + 0.4 * R()) : mix('#0d1017', '#5b6a78', 0.75 * L.dag);
        c.fillRect(fx, port ? 9 : 5, port ? 11 : w / 2 - 9, fot - (port ? 10 : 16));
      }
      x += w; i++;
    }
    // gatan, kantstenen och trottoaren
    const vit = v.snotackt ? sno(L) : null; const vag = vit ? mix(vit, '#2a2c33', 0.5) : mix('#17181c', '#7b7c7d', L.dag); const tr = vit || mix('#2c2a29', '#b3aea4', L.dag);
    c.fillStyle = vag; c.fillRect(0, fot, W, H); c.fillStyle = mix(tr, '#000000', 0.25); c.fillRect(0, H * 0.76, W, 1.6);
    const l = c.createLinearGradient(0, H * 0.78, 0, H); l.addColorStop(0, mix(tr, vag, 0.3)); l.addColorStop(1, tr); c.fillStyle = l; c.fillRect(0, H * 0.76 + 1.6, W, H);
    // gatlyktan: en varm fläck i luften och på marken
    if (L.lampor) for (const [lx, ly, r, a] of [[142, 2, 66, 0.62], [142, H, 74, 0.4]]) { const q = c.createRadialGradient(lx, ly, 0, lx, ly, r); q.addColorStop(0, `rgba(255,205,128,${a})`); q.addColorStop(1, 'rgba(255,176,88,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); }
    // ur skärpa: gatan ligger långt bort, de som går är nära
    const m = duk(ut.width, ut.height); const d = m.getContext('2d'); const b = 1.5 * px;
    if ('filter' in d) { d.filter = `blur(${b}px)`; d.drawImage(s, -3 * b, -3 * b, m.width + 6 * b, m.height + 6 * b); } else { const li = duk(s.width / (b * 1.6), s.height / (b * 1.6)); const e = li.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(s, 0, 0, li.width, li.height); d.imageSmoothingQuality = 'high'; d.drawImage(li, 0, 0, m.width, m.height); }
    bak = m;
    // rutan: smuts i hörnen och längs nederkanten, och snön som ligger mot den
    const o = duk(ut.width, ut.height); const e = o.getContext('2d'); e.scale(px, px);
    const sm = e.createRadialGradient(W / 2, H * 0.42, H * 0.7, W / 2, H * 0.42, W * 0.62); sm.addColorStop(0, 'rgba(20,17,11,0)'); sm.addColorStop(1, 'rgba(20,17,11,.5)'); e.fillStyle = sm; e.fillRect(0, 0, W, H);
    for (let k = 0; k < 16; k++) { const a = R() * W; const y = R() * H; const r = 8 + 26 * R(); const q = e.createRadialGradient(a, y, 0, a, y, r); q.addColorStop(0, `rgba(206,198,176,${0.015 + 0.035 * R()})`); q.addColorStop(1, 'rgba(206,198,176,0)'); e.fillStyle = q; e.fillRect(0, 0, W, H); }
    if (vit) { const q = e.createLinearGradient(0, H - 8, 0, H); q.addColorStop(0, vit); q.addColorStop(1, mix(vit, '#6f7480', 0.35)); e.fillStyle = q; e.beginPath(); e.moveTo(0, H); for (let a = 0; a <= W; a += 3) e.lineTo(a, H - 3.6 - 1.7 * Math.sin(a * 0.055 + 1) - 0.8 * Math.sin(a * 0.19)); e.lineTo(W, H); e.fill(); }
    glas = o;
  }

  // Formen på fasaden (vy i rum-fasad.js) är fönstrets, så att det är samma varv som där ute
  function ny() {
    const v = vadret(); if (!v || !RF || !RF.framfor || !RU) return false;
    const L = RU.light(v); const T = RU.trafik.nu(v); const a = innerWidth / innerHeight;
    const s = JSON.stringify([a.toFixed(3), T, v.dag, v.timme >> 1, v.fall, v.snotackt, v.blott, Math.round(L.dag * 24), L.lampor]);
    if (s === sig) return false;
    sig = s; mala(v, L); M = { L, ...RF.framfor(v, L, a), D: new WeakMap() };
    return true;
  }
  // Kläderna i ljuset härifrån: lite ljusare än ute på kvällen, när gymmets lampor lyser på dem
  const klar = (f, D) => {
    if (!f.o) return D;
    if (!M.D.has(f)) M.D.set(f, RF.folk.av([{ o: f.o, st: f.stil }], { ...M.L, dag: Math.max(M.L.dag, 0.42) })[0].D);
    return M.D.get(f);
  };

  function rita(ms) {
    if (ms - sist < TAKT - 4) return false; sist = ms;
    // (nytt ljus, väder eller klockslag: när ingen är i rutan, så att ingen byts ut mitt i ett steg)
    if (tom && ms - koll > 30000) { koll = ms; if (ny()) visad = false; }
    if (!M) return false;
    const t = frys != null ? frys : ms / 1000; const folk = [];
    if (!stilla) {
      const st = M.stanna && M.stanna(t); const l = M.folk.vid(t).map(([f, D, x]) => [f, D, x]); if (st && !st.sta) l.push([st.f, st.f.D, st.x]);
      for (const [f, D, x] of l) { const q = (SKALA * 100) / (RF.M * RF.skala(f.dm)); const xi = W / 2 - (x - PORT) * q; const bred = (f.o && (f.o.hund || f.o.hundar || f.o.vagn || f.o.cykel) ? 330 : 130) * SKALA; if (xi > -bred && xi < W + bred) folk.push([f, D, x, xi, q]); }
      folk.sort((p, q) => q[0].dm - p[0].dm);
    }
    tom = !folk.length;
    if (tom && visad) return false;
    visad = tom;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(bak, 0, 0);
    for (const [f, D, x, xi, q] of folk) {
      g.setTransform(px, 0, 0, px, 0, 0); g.translate(xi, H - MARK - f.dm * 4); g.scale(-q, q); g.translate(-x, 0);
      RF.ritaFigur(g, f, klar(f, D), x, 0, t, M.L, { A: 1, rand: 0, z: 0 });
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(glas, 0, 0);
    return true;
  }
  ny(); koll = performance.now();
  return { duk: ut, rita, ljus: () => (M ? M.L : null) };
}
