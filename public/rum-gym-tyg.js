// Tygerna i gymmet (rum-gym-klader.js): det gänget har på sig målas på en duk en gång, när figuren byggs, och läggs runt
// bålen och benen. Hud målas på samma duk som tyget: linnenas djupa ärmhål och trikåernas urringning är hål ner till den.
//
//   tyger(v, kast)                v: verkstaden i rum-3d.js; kast: det som gymmet slänger när man går
//     troja(kla, F, hud)          → materialet till bålen: snittet, mönstret och trycket fram och bak
//     byxa(kla, F, L, s)          → materialet till låret, vaden och höften på benet s (-1, 1): { lar, vad, hoft }
//     vidben(len, r, del)         vida byxben (0: låret, 1: vaden med resår nertill); lycra(th, r): cykelbyxans ben
//     strumpa(len, r)             hopkorvad strumpa
//     magvaska(F, farg, farg2, krom, p)
//
// På bålen är x vinkeln från bröstbenet (grader, åt figurens vänster) och y höjden (0: fållen, 1: axlarna). På benen är
// mitten av duken utsidan, och y går från höften ner till foten.

export function tyger(v, kast) {
  const { THREE, LATT } = v;
  const nat = (g, m, p) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };
  const slump = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // ---------- bilden runt kroppen ----------

  // Läses ur var på plagget man är, inte ur nätets egna koordinater: då följer mönstret med ut på musklerna och magen
  // (rum-gym-visar.js, rum-gym-spegelposer.js), som är egna bitar av samma tyg. matt: [bredd, höjd, djup] som plagget
  // räknas i; vand: hur bilden är vriden; y0: var den börjar; varv: hur många gånger den går runt.
  function runt(m, bild, { matt, vand = 0.5, y0 = 0, varv = 1 }) {
    const fore = m.onBeforeCompile; kast.push(bild);
    m.onBeforeCompile = (sh, r) => {
      fore.call(m, sh, r); Object.assign(sh.uniforms, { uTyg: { value: bild }, uMatt: { value: new THREE.Vector3(...matt) }, uLagg: { value: new THREE.Vector3(vand, y0, varv) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uMatt; varying vec3 vTroja;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTroja = position / uMatt;');
      // (mitt bak hoppar vinkeln ett helt varv: där mäts lutningen på en vinkel som hoppar någon annanstans, annars syns en söm)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTyg; uniform vec3 uLagg; varying vec3 vTroja;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float ta = atan( vTroja.x, vTroja.z ) / 6.2831853; float tb = fract( ta + 1.0 ); vec2 da = vec2( dFdx( ta ), dFdy( ta ) ), db = vec2( dFdx( tb ), dFdy( tb ) ); vec2 d = dot( da, da ) < dot( db, db ) ? da : db;
          float ty = vTroja.y + uLagg.y; diffuseColor.rgb *= textureGrad( uTyg, vec2( ta * uLagg.z + uLagg.x, 1.0 - ty ), vec2( d.x * uLagg.z, -dFdx( ty ) ), vec2( d.y * uLagg.z, -dFdy( ty ) ) ).rgb; }`);
    };
    m.customProgramCacheKey = () => 'gymtyg';
    return m;
  }
  const duk = (w, h, rita) => { const k = LATT ? 0.5 : 1; const t = v.canvasTex(Math.round(w * k), Math.round(h * k), (g) => { g.scale(k, k); rita(g, w, h); }); t.wrapS = THREE.RepeatWrapping; return t; };

  // ---------- mönstren ----------

  // Alla går ihop runt om (x), och fyller [0, w] × [0, h]. px: så många punkter som går på en längdenhet av plagget.
  const fyll = (g, w, h, farg) => { g.fillStyle = farg; g.fillRect(0, 0, w, h); };
  // Bårder som böljar runt benet, smalnar av till spetsar och löper ihop: zebra, och tiger med glesare och smalare. tat: hur
  // många på ett varv av bredden; vass: hur mycket tjockleken växlar; smal: tunnare rätt igenom
  function djur(g, w, h, [bas, rand], { tat, vass, fro, smal = 0.05 }) {
    const c = document.createElement('canvas'); const W = c.width = 256; const H = c.height = Math.round((256 * h) / w); const q = c.getContext('2d'); const b = q.createImageData(W, H);
    const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const [A, B] = [rgb(bas), rgb(rand)]; const r = slump(fro); const f = [...Array(9)].map(() => r() * 6.283);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x / W) * 6.2832; const z = y / W;
      const bol = 1.5 * Math.sin(u + f[0] + z * 4) + 0.8 * Math.sin(2 * u + f[1] - z * 7) + 0.35 * Math.sin(4 * u + f[2] + z * 13) + 0.5 * Math.sin(z * 11 + f[8]);
      const tjock = smal + vass * (0.75 * Math.sin(2 * u + f[3] + z * 15) + 0.6 * Math.sin(3 * u + f[4] - z * 12) + 0.35 * Math.sin(5 * u + f[5] + z * 29));
      const k = Math.min(1, Math.max(0, (Math.sin(z * tat * 6.2832 + bol) - tjock) * 2.6 + 0.5)); const i = (y * W + x) * 4;
      for (let n = 0; n < 3; n++) b.data[i + n] = A[n] + (B[n] - A[n]) * k; b.data[i + 3] = 255;
    }
    q.putImageData(b, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h);
  }
  // Trianglar, sicksack, prickar och krumelurer huller om buller, som på affischen från SM 1994
  function konfetti(g, w, h, [bas, ...f], { px, fro = 7, tat = 1 }) {
    fyll(g, w, h, bas); const r = slump(fro); const n = Math.round(((w * h) / (px * px) / 170) * tat); const lagda = [];
    for (let i = 0, forsok = 0; i < n && forsok < n * 30; forsok++) {
      const x = r() * w; const y = r() * h; const s = px * (4.2 + r() * 3.4); if (lagda.some(([a, b, d]) => Math.hypot(Math.min(Math.abs(a - x), w - Math.abs(a - x)), b - y) < (s + d) * 0.98)) continue;
      lagda.push([x, y, s]); const a = r() * 6.283; const c = f[i % f.length]; const sort = i % 5; i++;
      for (const dx of [-w, 0, w]) {
        g.save(); g.translate(x + dx, y); g.rotate(a); g.fillStyle = g.strokeStyle = c; g.lineWidth = px * 1.5; g.lineJoin = 'miter'; g.lineCap = 'butt'; g.beginPath();
        if (sort === 0) { g.moveTo(0, -s); g.lineTo(s * 0.95, s * 0.75); g.lineTo(-s * 0.95, s * 0.75); g.closePath(); g.fill(); }
        else if (sort === 1) { for (let k = 0; k < 6; k++) g[k ? 'lineTo' : 'moveTo']((k - 2.5) * s * 0.48, (k % 2 ? 1 : -1) * s * 0.36); g.stroke(); }
        else if (sort === 2) { g.arc(0, 0, s * 0.52, 0, 7); g.lineWidth = px * 1.3; g.stroke(); }
        else if (sort === 3) { g.moveTo(-s, 0); g.bezierCurveTo(-s * 0.4, -s * 1.3, s * 0.4, s * 1.3, s, 0); g.lineCap = 'round'; g.stroke(); }
        else g.fillRect(-s * 0.9, -s * 0.2, s * 1.8, s * 0.4);
        g.restore();
      }
    }
  }

  // ---------- tröjorna ----------

  // En mjuk linje genom punkterna
  function kurva(g, p) { for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } }
  // Snitten: ärmhålet från armhålan och upp längs framsidan och baksidan, och urringningen från mitten och upp [grader, höjd]
  const SNITT = {
    linne: { fram: [[90, 0.57], [68, 0.64], [57, 0.78], [53, 0.92], [50, 1.08]], bak: [[90, 0.57], [112, 0.64], [122, 0.78], [126, 0.92], [130, 1.08]], hals: [[0, 0.84], [16, 0.87], [27, 0.95], [31, 1.08]], nack: [[0, 0.91], [16, 0.93], [27, 0.98], [31, 1.08]] },
    // (byggarlinnet: smala band, och ryggen som ett Y)
    bygg: { fram: [[90, 0.3], [66, 0.38], [45, 0.58], [38, 0.8], [40, 1.08]], bak: [[90, 0.3], [118, 0.38], [150, 0.54], [157, 0.7], [147, 0.88], [142, 1.08]], hals: [[0, 0.62], [13, 0.66], [23, 0.8], [29, 0.95], [31, 1.08]], nack: [[0, 0.76], [9, 0.79], [20, 0.9], [28, 1.0], [31, 1.08]] },
    trika: { fram: [[90, 0.42], [70, 0.48], [52, 0.64], [44, 0.82], [44, 1.08]], bak: [[90, 0.42], [110, 0.48], [128, 0.64], [136, 0.82], [138, 1.08]], hals: [[0, 0.5], [15, 0.54], [24, 0.7], [27, 0.88], [28, 1.08]], nack: [[0, 0.58], [15, 0.62], [24, 0.76], [27, 0.9], [28, 1.08]] },
    // (t-tröjan med halsen avklippt)
    klippt: { hals: [[0, 0.83], [20, 0.855], [38, 0.93], [47, 1.08]], nack: [[0, 0.9], [20, 0.915], [38, 0.965], [47, 1.08]] },
  };
  const RITA = {
    // (bröstet: två bågar och en fåra; och håret på det)
    kropp(g, X, Y, u, har) {
      g.strokeStyle = 'rgba(96,44,24,.20)'; g.lineCap = 'round'; g.lineWidth = 1.5 * u;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * 4), Y(0.665)); g.quadraticCurveTo(X(s * 26), Y(0.6), X(s * 46), Y(0.7)); g.stroke(); }
      g.beginPath(); g.moveTo(X(0), Y(0.68)); g.lineTo(X(0), Y(0.86)); g.stroke();
      if (!har) return; const r = slump(31); g.strokeStyle = har; g.lineWidth = 0.42 * u;
      for (let i = 0; i < 210; i++) { const a = (r() + r() + r() - 1.5) * 44; const h = 0.77 + (r() + r() - 1) * 0.15 - Math.abs(a) * 0.0012; const w = (r() - 0.5) * 7; g.globalAlpha = 0.45 + 0.4 * r(); g.beginPath(); g.moveTo(X(a), Y(h)); g.quadraticCurveTo(X(a + w), Y(h - 0.012), X(a + w * 0.4), Y(h - 0.034)); g.stroke(); } g.globalAlpha = 1;
    },
  };
  function troja(kla, F, hud) {
    const T = F.torso * 1.06; const omk = 2 * Math.PI * F.w; const W = 1024; const u = W / omk; const H = Math.round(T * u); const S = SNITT[kla.snitt];
    const bild = duk(W, H, (g) => {
      const X = (a) => W / 2 + (a / 360) * W; const Y = (h) => H - ((h + 0.02) / 1.06) * H;
      const M = { g, W, H, X, Y, u, F, konfetti: (f, o) => konfetti(g, W, H, f, { px: u, ...o }), djur: (f, o) => djur(g, W, H, f, o) };
      fyll(g, W, H, kla.troja); if (kla.monster) kla.monster(M);
      // (trycket: text i rader mitt på bröstet eller ryggen, [text, storlek, höjd, färg, typsnitt])
      const text = (rader, a) => { for (const [s, st, h, c, ty = '"Alfa Slab One"', lut = 0] of rader || []) { g.save(); g.translate(X(a), Y(h)); g.scale(1, 1.06); g.transform(1, lut * 0.6, -lut, 1, 0, 0); g.font = `${st * u}px ${ty}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); } };
      text(kla.tryck, 0); text(kla.rygg, 180); if (kla.rygg) text(kla.rygg, -180);
      // hålen ner till huden, med skuggan av kanten på den och kanten sydd runt om
      if (!S) return;
      const hal = [];
      if (S.fram) for (const s of [-1, 1]) hal.push([...S.bak.map(([a, h]) => [X(s * a), Y(h)]).reverse(), ...S.fram.slice(1).map(([a, h]) => [X(s * a), Y(h)])]);
      for (const [q, mitt] of [[S.hals, [0]], [S.nack, [180, -180]]]) for (const m of mitt) hal.push([...q.map(([a, h]) => [X(m - a), Y(h)]).reverse(), ...q.slice(1).map(([a, h]) => [X(m + a), Y(h)])]);
      const spar = (p) => { g.beginPath(); g.moveTo(...p[0]); kurva(g, p); };
      g.save(); g.beginPath(); for (const p of hal) { g.moveTo(...p[0]); kurva(g, p); g.closePath(); } g.clip(); fyll(g, W, H, hud);
      RITA.kropp(g, X, Y, u, kla.har); g.lineJoin = 'round';
      for (const [b, a] of [[9, 0.07], [6, 0.1], [4, 0.13]]) { g.strokeStyle = `rgba(60,24,10,${a})`; g.lineWidth = b * u; for (const p of hal) { spar(p); g.stroke(); } } g.restore();
      g.strokeStyle = kla.kant || kla.troja; g.lineWidth = (kla.snitt === 'klippt' ? 1.1 : 2.3) * u; for (const p of hal) { spar(p); g.stroke(); }
    });
    return runt(v.mat('#ffffff', kla.blank ? { roughness: 0.34, clearcoat: 0.7 } : { bumpMap: v.knit, bumpScale: 0.6 }, 'tyg'), bild, { matt: [F.w, -T, F.w], y0: 1 - 0.02 / 1.06 });
  }

  // ---------- byxorna ----------

  const varv = (p, seg = 32) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(Math.max(0, a), b)), seg);
  // Tyget faller ut över knät och ner över resåren vid foten. Vaden börjar innanför låret, annars flimrar de mot varandra i knät. (+y är neråt, som i lem i rum-gym-kropp.js)
  function vidben(len, r, del) {
    const p = []; const N = 6; const y0 = -len / 2;
    if (!del) { for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; p.push([r * 1.5 * Math.sin(a), y0 - r * 1.5 * Math.cos(a)]); } p.push([r * 1.55, y0 + len * 0.4], [r * 1.56, y0 + len * 0.8]); for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; p.push([r * 1.56 * Math.cos(a), len / 2 + r * 1.56 * Math.sin(a)]); } return varv(p); }
    for (const [u, k] of [[0, 1.46], [0.12, 1.54], [0.3, 1.62], [0.52, 1.66], [0.64, 1.6], [0.7, 1.52], [0.735, 1.57], [0.77, 1.5], [0.81, 1.36], [0.835, 1.4], [0.865, 1.27], [0.885, 1.2], [0.9, 1.22], [0.97, 1.22], [0.985, 1.14], [0.985, 0.8]]) p.push([r * k, y0 + len * u]);
    return varv(p);
  }
  function lycra(th, r) {
    const p = []; const R = r * 1.42; const N = 6; const ner = th * 0.82; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; p.push([R * Math.sin(a), -R * Math.cos(a)]); }
    p.push([r * 1.36, ner * 0.35], [r * 1.24, ner * 0.75], [r * 1.18, ner - 0.6], [r * 1.12, ner], [r * 0.95, ner]); return varv(p);
  }
  function strumpa(len, r) {
    const p = [[r * 0.95, len / 2]]; const n = Math.max(2, Math.round(len / 5)); for (let i = 0; i <= n * 6; i++) { const q = i / (n * 6); p.push([r * (1.13 + 0.13 * (0.5 - 0.5 * Math.cos(q * n * 6.2832)) * (0.7 + 0.5 * q)), len / 2 - q * len]); } p.push([r * 1.02, -len / 2 - 0.4]);
    return varv(p.reverse(), 24);
  }
  // Målar benet en gång och delar det på låret, vaden och höften. L: låret + vaden; s: vilket ben, så att mitten hamnar på utsidan
  function byxa(kla, F, th, sh) {
    const b = kla.byxa; const r = F.leg * (b.vid ? 1.55 : 1.25); const omk = 2 * Math.PI * r; const L = th + sh + r; const W = 384; const u = W / omk; const H = Math.round(L * u);
    const bild = duk(W, H, (g) => { fyll(g, W, H, b.farg); if (b.monster) b.monster({ g, W, H, u, L, konfetti: (f, o) => konfetti(g, W, H, f, { px: u, ...o }), djur: (f, o) => djur(g, W, H, f, o) }); });
    const yta = b.blank ? { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 } : b.lycra ? { roughness: 0.3, clearcoat: 0.8 } : { bumpMap: v.knit, bumpScale: 0.6 };
    const m = (o) => runt(v.mat('#ffffff', yta, 'tyg'), bild, o);
    const utsida = (s) => (s < 0 ? 0.25 : 0.75);
    return {
      // (låret börjar vid -th/2 och vaden vid -sh/2 i sina egna axlar; cykelbyxans ben börjar i höften)
      lar: (s) => m({ matt: [1, L, 1], vand: utsida(s), y0: (th / 2 + r * 0.5) / L }), vad: (s) => m({ matt: [1, L, 1], vand: utsida(s), y0: (th + sh / 2 + r * 0.5) / L }), kort: (s) => m({ matt: [1, L, 1], vand: utsida(s), y0: (r * 0.5) / L }),
      hoft: () => (b.slat ? v.mat(b.farg, yta, 'tyg') : m({ matt: [1, -L, 1], vand: 0.5, y0: 0.3, varv: 3 })),
    };
  }

  // ---------- magväskan ----------

  function magvaska(F, farg, farg2, krom, p) {
    const z = (F.depth / F.w) * 1.03; const r = F.w * 0.9 + 1.6; const m = v.mat(farg, { roughness: 0.42, clearcoat: 0.5 }, 'tyg'); const m2 = v.mat(farg2, { roughness: 0.6 });
    const b = nat(varv([[r - 4, 15], [r, 15.6], [r, 19.6], [r - 4, 20.2]], 56), m2, p); b.scale.z = z;
    // (framme på magen och lite åt sidan, buktig nertill, med blixtlås och spänne)
    const g = new THREE.Group(); g.rotation.y = 0.2; const a = 0.2; const R = 1 / Math.hypot(Math.sin(a) / r, Math.cos(a) / (r * z)); g.position.set(Math.sin(a) * R, 15.4, Math.cos(a) * R); p.add(g);
    const vask = new v.RoundedBoxGeometry(F.w * 0.74, 15, 9, 5, 4.2); const q = vask.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) / (F.w * 0.37); const y = q.getY(i) / 7.5; q.setX(i, q.getX(i) * (1 - 0.13 * Math.max(0, -y))); q.setZ(i, q.getZ(i) * (1 - 0.18 * y) - x * x * 3.4); } vask.computeVertexNormals();
    const v1 = nat(vask, m, g); v1.position.z = 2.2;
    const las = nat(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-F.w * 0.29, 3.4, 4.6), new THREE.Vector3(0, 3.4, 7.4), new THREE.Vector3(F.w * 0.29, 3.4, 4.6)), 14, 0.75, 6), m2, g); las.castShadow = false;
    const drag = nat(new v.RoundedBoxGeometry(1.7, 4.4, 1.1, 2, 0.5), krom, g); drag.position.set(F.w * 0.2, 1.6, 6.4); drag.castShadow = false;
    return [b, g];
  }

  return { troja, byxa, vidben, lycra, strumpa, magvaska };
}
