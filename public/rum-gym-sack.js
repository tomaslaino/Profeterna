// Boxningssäcken i gymmet (rum-gym.js). Den som inte ligger i bänken eller passar går ibland dit i stället för att lyfta:
// tar ner handskarna från spiken på väggen, ställer sig i gard och går loss. Alla tre är nybörjare som tror att de är
// duktiga, och ingen av dem ler: blicken är stenhård, garden är inövad framför spegeln hemma, och säcken gör som den vill.
//
//   DL   gammal tungviktare: låg gard, tar sats bakifrån långtradaren och följer själv med
//   DT   studsar oavbrutet, många små jabbar som knappt märks, duckar för slag som ingen slår. Benen når inte fram
//   DJ   har sett en film: bugar, ställer sig i en egen stil och sparkar högre än balansen räcker
//
// Säcken är tung och hänger i en kedja: två massor som håller avståndet till varandra, och en kedja till taket (steg). Ett
// slag är en stöt i den punkt där handsken landar, så ett lågt slag vickar den och ett snett får den att snurra. Slagen
// siktar på säcken där den är just då. Är den utom räckhåll blir det en miss, och då följer kroppen med (snubblar). Den
// kommer alltid tillbaka, och den som inte har sett upp får den på sig (knuffad): ett par steg bakåt, en blick åt sidan om
// någon såg det, och så garden upp igen som om ingenting hade hänt.
//
//   sacken(G) → { finns, lust(o1), boxar(o1, hart, mjukt), steg(dt), stall(), skugga(satt), huvud(o1) }
//
// Kroppen styrs av fjädrar (kanalerna i X.k) mot det läge som slaget eller garden vill ha, så att höften och axeln kommer
// före handen och inget börjar eller slutar tvärt. Fötterna sätts ner i rummet och står kvar där tills de flyttas (fotterna).

import { darr, gung, mj, rull, vinkel } from './rum-gym-gang.js';
import { mer } from './rum-gym-sack-mer.js';

const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, s) => a + (b - a) * s;
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };

const R = 36; // säckens radie
const HL = 130; // halva längden
const RING = HL + 44; // från mitten till ringen där remmarna möts
const PAR = 75; // massorna, så långt från mitten att den vrider sig som en riktig säck
const STUDS = 5; // så högt studsar den som studsar
const LG = 39; // från handleden till knogarna i handsken
const TYNGD = 2300; // (figurerna är tre meter höga, så allt faller fortare än i verkligheten)

// Hur var och en boxas. studs: hur mycket hen studsar på tå, takt: hur fort; huk: hur djupt; bred: mellan fötterna; hur lång
// paus mellan sakerna; mod: hur ofta hen slår utan att säcken är framme; val: vad hen gör, och hur ofta.
const STIL = {
  dl: {
    studs: 0, takt: 0, huk: 8, bred: 1.12, vrid: -0.4, lut: 0.11, D: 180, paus: [0.45, 1.1], mod: 0.35, hojd: 0.1,
    val: { ettva: 2.2, krok: 2, sving: 3.4, smatter: 1.3, front: 1.3, lag: 0.9, ihop: 1, nasa: 0.8, ont: 0 },
    gard: [[-23, -20, 40, 0.5], [27, -25, 58, 0.55]],
  },
  dt: {
    studs: 1, takt: 2.5, huk: 6, bred: 0.92, vrid: -0.46, lut: 0.08, D: 170, paus: [0.25, 0.8], mod: 0.6, hojd: 0,
    val: { jabbar: 4, ettva: 1.6, smatter: 1.6, duckar: 2.4, shuffle: 1.6, lag: 1.5, front: 0.8, nasa: 1, kom: 1 },
    gard: [[-17, -4, 50, 0.95], [20, 0, 60, 0.9]],
  },
  dj: {
    studs: 0.4, takt: 2.05, huk: 14, bred: 1.3, vrid: -0.6, lut: 0.03, D: 192, paus: [0.5, 1.2], mod: 0.3, hojd: 0.05,
    val: { hog: 3.2, front: 2.2, lag: 1.2, ettva: 1.4, krok: 0.8, kata: 1.7, kom: 1.4, sving: 0.6 },
    gard: [[-34, 6, 34, 0.7], [15, -34, 74, 0.2]],
  },
};

// Slagen. upp, ut, hem: tid för satsen, slaget och vägen tillbaka; psi: var på säcken (0 rakt fram, radianer åt armens sida);
// stot: hur hårt; bage: hur mycket det går utåt på vägen; djup: hur långt handsken sjunker in; trott: vad det kostar.
const SLAG = {
  jab: { upp: 0.07, ut: 0.1, hem: 0.2, psi: 0.05, stot: 15, bage: 0, djup: 3.5, trott: 0.025, bak: 0.35 },
  rak: { upp: 0.15, ut: 0.12, hem: 0.3, psi: 0.08, stot: 42, bage: 3, djup: 7, trott: 0.05, bak: 0.8 },
  krok: { upp: 0.2, ut: 0.15, hem: 0.34, psi: 1.0, stot: 52, bage: 20, djup: 8, trott: 0.06, bak: 1 },
  sving: { upp: 0.5, ut: 0.2, hem: 0.5, psi: 0.62, stot: 122, bage: 34, djup: 11, trott: 0.12, bak: 1.6 },
  // underifrån (nara: så långt från säcken måste hen stå), uppifrån över garden, och med handryggen efter ett helt varv.
  // fran: satsen, i bålens axlar; r, z, pole: handskens håll när den tar, i rummets (x åt armens sida); hojd: på bålen
  upper: { upp: 0.2, ut: 0.15, hem: 0.34, psi: 0.12, stot: 62, bage: 0, djup: 7, trott: 0.06, bak: 1, hojd: 0.6, nara: 134, fran: (F, s) => [s * F.w * 0.74, F.torso * 0.1, F.depth + 6], r: [0, 0.78, 0.62], z: [0, -0.62, 0.78], pole: [0.35, -1, -0.25] },
  over: { upp: 0.28, ut: 0.17, hem: 0.4, psi: 0.12, stot: 84, bage: 10, djup: 9, trott: 0.08, bak: 1, hojd: 1.2, over: 26, fran: (F, s) => [s * (F.w + 22), F.torso + 20, -8], r: [-0.12, -0.42, 0.9], z: [0, 0.9, 0.42], pole: [1, 0.35, -0.2] },
  bakhand: { upp: 0.1, ut: 0.09, hem: 0.36, psi: -0.32, stot: 96, bage: 0, djup: 7, trott: 0.1, bak: 0, hojd: 0.98 },
  putt: { upp: 0.22, ut: 0.13, hem: 0.36, psi: 0.42, stot: 0, bage: 0, djup: 3, trott: 0.03, bak: 0.9, hojd: 0.86, r: [0, 0.8, 0.6], z: [0, 0.6, -0.8] },
};

export function sacken(G) {
  const { THREE, V, E, v, L, MATT, folk, varld, golv, lokalt, sp, slump, handQ, huvudet, nu, stilla, dt, blanda, hall, ga, star, TU, MOT_EN, andas, smack, vag, BENEN } = G;
  const M = MATT.sack;
  if (!M) return { finns: false, lust: () => false, steg() {}, stall() {}, skugga() {}, huvud: () => null, X: null };
  const Q = () => new THREE.Quaternion();
  const UPP = V(0, 1, 0);

  // ---------- säcken ----------

  const mitt0 = (M.y0 + M.y1) / 2; const P0 = V(M.x, MATT.TAK - 6, M.z); const KED = P0.y - mitt0 - RING;
  const p = [V(M.x, mitt0 + PAR, M.z), V(M.x, mitt0 - PAR, M.z)]; const f = [V(0, 0, 0), V(0, 0, 0)]; const fore = [V(0, 0, 0), V(0, 0, 0)];
  const C = V(M.x, mitt0, M.z); const a = V(0, 1, 0); // mitten, och åt vilket håll den hänger (uppåt)
  let vrid = 0; let vridF = 0; let lever = 0; // (lever: så länge räknas den noga)
  let vem = null; // den som boxas
  const n1 = V(0, 0, 0); const n2 = V(0, 0, 0);
  const ner = () => { C.addVectors(p[0], p[1]).multiplyScalar(0.5); a.subVectors(p[0], p[1]).normalize(); };
  const vikt = (s) => [0.5 + s / (2 * PAR), 0.5 - s / (2 * PAR)];

  // En bild fram. klot: det av boxaren som säcken inte får gå igenom.
  function rakna(d, klot) {
    const n = Math.max(1, Math.ceil(d * 240)); const h = d / n; const t = nu(); const drag = 5 * gung(t * 0.83); const drag2 = 4 * gung(t * 0.71 + 2);
    for (let k = 0; k < n; k++) {
      for (const i of [0, 1]) {
        const x = f[i]; x.y -= TYNGD * h; x.x += drag * h; x.z += drag2 * h; x.multiplyScalar(1 - 0.42 * h);
        if (hallen > 0) { x.multiplyScalar(Math.exp(-9 * hallen * h)); x.x += (M.x - p[i].x) * 14 * hallen * h; x.z += (M.z - p[i].z) * 14 * hallen * h; }
        fore[i].copy(p[i]); p[i].addScaledVector(x, h);
      }
      for (let j = 0; j < 3; j++) {
        // kedjan (ringen sitter i förlängningen av de två massorna), och avståndet mellan dem
        const w0 = 0.5 + RING / (2 * PAR); const w1 = 0.5 - RING / (2 * PAR);
        n1.copy(p[0]).multiplyScalar(w0).addScaledVector(p[1], w1).sub(P0); const l = n1.length(); const la = (KED - l) / (w0 * w0 + w1 * w1) / l;
        p[0].addScaledVector(n1, la * w0); p[1].addScaledVector(n1, la * w1);
        n1.subVectors(p[0], p[1]); const l2 = n1.length(); n1.multiplyScalar((2 * PAR - l2) / (2 * l2)); p[0].add(n1); p[1].sub(n1);
      }
      if (klot.length) {
        ner();
        for (const q of klot) {
          const s = kl(n1.subVectors(q.p, C).dot(a), -HL, HL); n1.copy(C).addScaledVector(a, s).sub(q.p); const l = n1.length(); const djup = q.r + R - l;
          if (djup <= 0 || l < 1) continue;
          n1.multiplyScalar(1 / l); const [w0, w1] = vikt(s); const m = djup / (w0 * w0 + w1 * w1);
          const fart = -(w0 * f[0].dot(n1) + w1 * f[1].dot(n1)); if (fart > q.fart) q.fart = fart;
          // (flyttas ut utan att det blir fart av det: den stannar mot kroppen och trycks undan, den studsar inte)
          const ut = Math.max(0, Math.min(45, djup * 9) + fart) * h * (1 / (w0 * w0 + w1 * w1));
          for (const [i, w] of [[0, w0], [1, w1]]) { p[i].addScaledVector(n1, m * w); fore[i].addScaledVector(n1, m * w); p[i].addScaledVector(n1, ut * w); }
        }
      }
      for (const i of [0, 1]) f[i].subVectors(p[i], fore[i]).multiplyScalar(1 / h);
      vridF += (-2.4 * vrid - (0.5 + 6 * hallen) * vridF) * h; vrid += vridF * h;
    }
    ner();
  }
  let hallen = 0; // hur stadigt någon håller i den
  // En stöt i punkten q åt hållet r (enhetsvektor), så hård.
  function stot(q, r, hard) {
    const s = kl(n1.subVectors(q, C).dot(a), -HL, HL); const [w0, w1] = vikt(s);
    f[0].addScaledVector(r, 2 * w0 * hard); f[1].addScaledVector(r, 2 * w1 * hard);
    n1.addScaledVector(a, -s); vridF = kl(vridF + (n1.z * r.x - n1.x * r.z) * hard * 0.0007, -2.6, 2.6); lever = 12;
  }
  // Säckens mitt i höjden y, och ytan där: psi radianer från rakt fram mot den som boxas (S), åt hens vänstra sida (+x)
  const axeln = (y, ut = V(0, 0, 0)) => ut.copy(C).addScaledVector(a, kl((y - C.y) / Math.max(0.6, a.y), -HL + 10, HL - 10));
  function ytan(S, y, psi) {
    const m = axeln(y); const r = V(S.x - m.x, 0, S.z - m.z).normalize(); const sida = V(r.z, 0, -r.x).multiplyScalar(-1);
    const n = r.clone().multiplyScalar(Math.cos(psi)).addScaledVector(sida, Math.sin(psi));
    return { m, n, p: m.clone().addScaledVector(n, R) };
  }
  // hur långt säcken har svängt mot den som boxas (cm), och hur fort
  function mot(S) { n1.set(S.x - M.x, 0, S.z - M.z).normalize(); n2.addVectors(f[0], f[1]).multiplyScalar(0.5); return [(C.x - M.x) * n1.x + (C.z - M.z) * n1.z, n2.x * n1.x + n2.z * n1.z]; }

  // Så här ser den ut: läder i fyra våder med dubbla sömmar, lagad med silvertejp på mitten, och trycket halvt bortslaget.
  const { farga, ihop, stal } = L.smida;
  const grupp = new THREE.Group(); const kedja = new THREE.Group(); L.ror.add(grupp, kedja);
  const buckla = { value: [new THREE.Vector4(), new THREE.Vector4()] };
  const slagna = [{ t: -9, d: 0 }, { t: -9, d: 0 }]; let nasta = 0;
  {
    let fro = 31; const r1 = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
    const px = v.LATT ? 512 : 1024;
    const karta = v.canvasTex(px, px, (g, W) => {
      g.save(); g.scale(W / 1024, W / 1024); const H = 1024; W = 1024;
      g.fillStyle = '#6b3520'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { const x = r1() * W; const y = r1() * H; const s = 20 + r1() * 90; const q = g.createRadialGradient(x, y, 0, x, y, s); const c = r1() < 0.55 ? '40,16,8' : '176,112,72'; q.addColorStop(0, `rgba(${c},${0.05 + r1() * 0.09})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); }
      // trycket, vänt mot rummet
      g.fillStyle = '#d8c9a4'; g.textAlign = 'center'; g.font = '66px "Alfa Slab One"'; g.fillText('TRETTON', W / 2, 306); g.fillRect(W / 2 - 152, 328, 304, 7); g.fillRect(W / 2 - 152, 234, 304, 7);
      // (slaget har nött bort det mesta på mitten: ljust, matt läder och fina sprickor)
      for (let i = 0; i < 620; i++) { const x = W / 2 + (r1() - 0.5) * 380; const y = 222 + r1() * 122; g.strokeStyle = `rgba(${r1() < 0.8 ? '104,52,31' : '62,28,16'},${0.4 + r1() * 0.5})`; g.lineWidth = 0.8 + r1() * 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r1() - 0.5) * 30, y + (r1() - 0.5) * 16); g.stroke(); }
      for (let i = 0; i < 60; i++) { const x = r1() * W; const y = 330 + r1() * 330; const s = 30 + r1() * 70; const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, `rgba(196,140,98,${0.08 + r1() * 0.16})`); q.addColorStop(1, 'rgba(196,140,98,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); }
      for (let i = 0; i < 240; i++) { const x = r1() * W; const y = 300 + r1() * 460; g.strokeStyle = `rgba(44,18,8,${0.12 + r1() * 0.3})`; g.lineWidth = 0.6 + r1(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r1() - 0.5) * 30, y + 8, x + (r1() - 0.5) * 40, y + 10 + r1() * 26); g.stroke(); }
      // sömmarna
      const som = (x0, y0, x1, y1) => { g.setLineDash([]); g.strokeStyle = 'rgba(30,12,6,.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const nx = y1 === y0 ? 0 : 11; const ny = y1 === y0 ? 11 : 0; g.setLineDash([11, 8]); g.strokeStyle = 'rgba(226,204,164,.7)'; g.lineWidth = 2.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x0 + nx * s, y0 + ny * s); g.lineTo(x1 + nx * s, y1 + ny * s); g.stroke(); } g.setLineDash([]); };
      g.fillStyle = 'rgba(34,15,9,.72)'; g.fillRect(0, 0, W, 104); g.fillRect(0, H - 92, W, 92);
      for (const x of [128, 384, 640, 896]) som(x, 104, x, H - 92); som(0, 104, W, 104); som(0, H - 92, W, H - 92);
      // tejpen: några varv, lite snett, med veck
      for (const [y, h, l, c] of [[532, 62, 14, '#8d9294'], [574, 60, -10, '#a3a8a9'], [500, 46, -7, '#989d9e']]) {
        g.save(); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + l, W * 0.7, y - l, W, y); g.lineTo(W, y + h); g.bezierCurveTo(W * 0.7, y + h - l, W * 0.3, y + h + l, 0, y + h); g.closePath(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 7; g.fillStyle = c; g.fill(); g.shadowBlur = 0; g.clip();
        for (let i = 0; i < 70; i++) { const x = r1() * W; g.strokeStyle = r1() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(20,24,26,.24)'; g.lineWidth = 0.8 + r1() * 1.6; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + (r1() - 0.5) * 34, y + h + 14); g.stroke(); }
        g.restore();
      }
      g.restore();
    });
    const lager = new THREE.MeshStandardMaterial({ map: karta, roughness: 0.52, envMapIntensity: 0.75 });
    // bucklan där handsken landar: ytan sjunker in och går tillbaka
    lager.onBeforeCompile = (s) => {
      s.uniforms.uBuckla = buckla;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uBuckla[2];')
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          for (int i = 0; i < 2; i++) { vec3 bd = position - uBuckla[i].xyz; float bw = exp(-dot(bd, bd) / 420.0) * uBuckla[i].w; objectNormal += (bd - normal * dot(bd, normal)) * bw * 0.0068 * -1.0; } objectNormal = normalize(objectNormal);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          for (int i = 0; i < 2; i++) { vec3 bd = position - uBuckla[i].xyz; float bq = dot(bd, bd); transformed -= normal * uBuckla[i].w * (exp(-bq / 420.0) - 0.16 * exp(-pow(sqrt(bq) - 34.0, 2.0) / 160.0)); }`);
    };
    // (sandsäcken har satt sig: en aning tjockare nedtill)
    const rad = (y) => R - 1.1 + 1.8 * Math.exp(-(((y + 62) / 58) ** 2)); const pr = [[0.01, -HL], [R - 9, -HL], [R - 4, -HL + 2.2]]; const N = v.LATT ? 22 : 34;
    for (let i = 0; i <= N; i++) { const y = lerp(-HL + 7, HL - 6, i / N); pr.push([rad(y), y]); } pr.push([R - 4.5, HL - 1.5], [R - 9, HL], [0.01, HL]);
    const g = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), v.LATT ? 30 : 46); const uv = g.attributes.uv; const q = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, (q.getY(i) + HL) / (2 * HL)); g.rotateY(Math.PI);
    const m = new THREE.Mesh(g, lager); m.castShadow = m.receiveShadow = true; grupp.add(m);
    // remmarna till ringen, och kedjan länk för länk
    const lina = (x, y, r2, c) => { const z = new THREE.CylinderGeometry(r2, r2, x.distanceTo(y), 7); z.applyQuaternion(Q().setFromUnitVectors(UPP, y.clone().sub(x).normalize())); const b = x.clone().add(y).multiplyScalar(0.5); return farga(z.translate(b.x, b.y, b.z), c); };
    const ringen = (r2, t, y, c, vr = 0) => farga(new THREE.TorusGeometry(r2, t, 7, 20).rotateY(vr).translate(0, y, 0), c);
    const st = []; for (const v1 of [45, 135, 225, 315]) { const w = (v1 * Math.PI) / 180; const x = Math.cos(w) * (R - 6); const z = Math.sin(w) * (R - 6); st.push(lina(V(x, HL - 3, z), V(Math.cos(w) * 3, RING - 4, Math.sin(w) * 3), 1.25, '#aeb2b1'), farga(new THREE.TorusGeometry(3.6, 1, 6, 14).rotateY(-w).translate(x, HL + 1, z), '#8d9190')); }
    st.push(ringen(5.4, 1.5, RING, '#c3c7c6', 0.6)); ihop(st, stal, grupp);
    const ke = []; const lank = 7.4; const antal = Math.floor((KED - 4) / lank); for (let i = 0; i < antal; i++) ke.push(farga(new THREE.TorusGeometry(2.9, 0.95, v.LATT ? 4 : 5, v.LATT ? 8 : 10).scale(1, 1.5, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(0, -4 - (i + 0.5) * ((KED - 4) / antal), 0), i % 3 ? '#a4a9a8' : '#8d9291'));
    ihop(ke, stal, kedja); kedja.position.copy(P0);
    const fast = new THREE.Group(); fast.position.copy(P0); L.ror.add(fast);
    ihop([farga(new THREE.CylinderGeometry(11, 11, 3, 24).translate(0, 4.4, 0), '#767b7c'), farga(new THREE.TorusGeometry(4.6, 1.4, 7, 18).translate(0, -1, 0), '#9a9f9e'), farga(new THREE.CylinderGeometry(1.7, 1.7, 6, 10).translate(0, 4, 0), '#9a9f9e')], stal, fast);
  }

  // ---------- handskarna ----------

  // Ett par för alla tre. I handens axlar (hand 'vila' i rum-3d.js): handleden i origo, fingrarna längs y, handryggen mot z.
  const KROK = { x: MATT.handskar.x, y: MATT.handskar.y, z: MATT.BAK + 17 };
  const lader = new THREE.MeshStandardMaterial({ roughness: 0.34, envMapIntensity: 1, vertexColors: true });
  function handske(s) {
    const g = new THREE.Group(); const n = v.LATT ? 18 : 26; const RO = '#b3241c'; const KRAM = '#ece2c8';
    const klump = (rx, ry, rz, c, form = null) => { const x = new THREE.SphereGeometry(1, n, Math.round(n * 0.7)); const q = x.attributes.position; for (let i = 0; i < q.count; i++) { let [a1, b1, c1] = [q.getX(i), q.getY(i), q.getZ(i)]; if (form) [a1, b1, c1] = form(a1, b1, c1); q.setXYZ(i, a1 * rx, b1 * ry, c1 * rz); } x.computeVertexNormals(); return farga(x, c); };
    const delar = [
      // näven: bredast vid knogarna, och plattare mot handflatan
      klump(14.6, 19.5, 13.4, RO, (x, y, z) => { const k = 0.86 + 0.16 * mjuk((y + 0.7) / 1.1); return [x * k, y > 0 ? y * 0.94 : y, (z < 0 ? z * 0.84 : z) * k]; }).translate(0, 20, 0),
      klump(5.6, 10.6, 5.8, RO).rotateZ(-s * 0.16).rotateX(0.24).translate(s * 12.6, 15, -5.4),
      farga(new THREE.TorusGeometry(11.6, 1, 6, n).rotateX(Math.PI / 2).translate(0, 6.6, 0), '#6d1510'),
      farga(new THREE.CylinderGeometry(11.7, 12.9, 16, n, 1).translate(0, -1.6, 0), KRAM), farga(new THREE.CylinderGeometry(13.05, 13.15, 3.2, n, 1).translate(0, -9.2, 0), RO),
    ];
    // snörningen på insidan
    for (const y of [-6.5, -2.5, 1.5]) for (const q of [-1, 1]) delar.push(farga(new THREE.CylinderGeometry(0.7, 0.7, 8, 5).rotateZ(q * 0.95).translate(0, y, -12.6), '#fffaf0'));
    const m = ihop(delar, lader, g); m.castShadow = true; g.userData.wrist = V(0, 0, 0); return g;
  }
  const hsk = [-1, 1].map((s) => { const g = handske(s); L.ror.add(g); return g; });
  // (den till vänster hand hänger till vänster för den som står vänd mot väggen: i 1 mot −x)
  const spiken = (i) => ({ p: V(KROK.x - sp(i) * 14.5, KROK.y, KROK.z), y: V(sp(i) * 0.1, -1, 0.05), z: V(0, 0.05, 1) });
  const snoren = new THREE.Group(); L.ror.add(snoren); const LAMPAN = new THREE.Color(0.68, 0.58, 0.42);
  {
    const x = []; const topp = V(KROK.x, KROK.y + 30, MATT.BAK + 5);
    for (const i of [0, 1]) { const q = spiken(i).p; const b = V(q.x, q.y + 9, q.z - 4); for (const d of [-2, 2]) { const u = b.clone().add(V(d, 0, 0)); const g = new THREE.CylinderGeometry(0.55, 0.55, u.distanceTo(topp), 5); g.applyQuaternion(Q().setFromUnitVectors(UPP, topp.clone().sub(u).normalize())); const c = u.add(topp).multiplyScalar(0.5); x.push(farga(g.translate(c.x, c.y, c.z), '#d9cfb4')); } }
    ihop(x, lader, snoren); const sp1 = new THREE.Group(); L.ror.add(sp1); L.ovan(ihop([farga(new THREE.CylinderGeometry(1.3, 1.3, 12, 10).rotateX(Math.PI / 2).translate(topp.x, topp.y, topp.z), '#8d9190'), farga(new THREE.CylinderGeometry(3, 3, 1.4, 12).rotateX(Math.PI / 2).translate(topp.x, topp.y, topp.z + 6), '#a4a9a8')], stal, sp1), null, LAMPAN);
  }
  function hanger() { hsk.forEach((g, i) => { const k = spiken(i); L.ror.add(g); g.position.copy(k.p); g.quaternion.copy(handQ(k.y, k.z)); g.visible = true; }); snoren.visible = true; }
  function tar(o1) { o1.handskar = true; hsk.forEach((g, i) => { o1.g.fig.add(g); o1.arm[i].H.handske = g; }); snoren.visible = false; }
  function slapper(o1) { o1.handskar = false; for (const x of o1.arm) delete x.H.handske; hanger(); }
  hanger();
  // (de hänger kvar när kameran går fram till stereon bredvid)
  for (const x of [...hsk, snoren]) for (const m of [...x.children]) L.ovan(m, () => snoren.visible, LAMPAN);

  // ---------- boxaren ----------

  const KAN = ['vrid', 'lut', 'sida', 'hx', 'hz', 'ner', 'hv', 'hl', 'ax', 'nick', 'sned'];
  // v: 1 med vänster fram, -1 med höger fram (vs: på väg dit). Den främre och den bakre sidan (0 höger, 1 vänster).
  const fram = (X) => (X.v > 0 ? 1 : 0); const bak = (X) => (X.v > 0 ? 0 : 1);
  const torso = (P, x) => x.applyQuaternion(P.q).add(P.h).add(V(0, 3, 0));
  function ny(o1) {
    const S = { x: o1.x, z: o1.z, vr: o1.vr }; const st = STIL[o1.k]; const k = {}; for (const n of KAN) k[n] = [0, 0];
    const r = V(0, 0, 0);
    o1.bx = {
      S, vS: [0, 0, 0], st, k, add: {}, w: 9, fi: Math.atan2(M.x - o1.x, M.z - o1.z), D: st.D, Dn: null, b: 0, studs: 0, studsM: 1,
      fot: o1.P.f.map((x) => { r.set(0, 0, 1).applyQuaternion(x.q); return { x: x.p.x, z: x.p.z, vr: Math.atan2(r.x, r.z), v: 0, y: 0 }; }), steg: null, flykt: null, spark: null, vin: null, sank: 0, sankV: 0, tak: M.fi + 0.52, efter: 0, hopp: 0, und: 0, undV: 0, traff: 0,
      arm: [0, 1].map(() => ({ nu: 'gard', fr: null, f: 1, tid: 0.2, T: nu(), wb: 0, wt: 0, typ: null, y: 0, nar: 9, djup: 0 })), blick: null, forra: [], par: 0, v: 1, vs: 1, val: st.val, tempo: 1,
    };
    return o1.bx;
  }

  // Armens lägen, i bålens axlar (y från höften). s: armens sida, T: sekunder i läget.
  const LAGE = {
    gard(o1, i, s) {
      const { bx: X, F } = o1; const m = (1 - X.vs) / 2; const g1 = X.st.gard[i]; const g2 = X.st.gard[1 - i]; const g = m < 0.001 ? g1 : g1.map((x, n) => lerp(x, n ? g2[n] : -g2[0], m)); const t = nu(); const k = F.w / 50; const tr = 13 * o1.flas; const st = X.studs * Math.sin(2 * Math.PI * (X.b - 0.2));
      return { p: V(g[0] * k + 1.6 * gung(t * 1.3 + i * 2), F.torso + g[1] - tr + 1.6 * gung(t * 1.1 + i) - 2 * st, F.depth + g[2] - 22 + 2 * gung(t * 0.9 + i * 3) - 0.25 * tr), y: V(-s * 0.28, g[3], 1 - g[3] * 0.72), z: V(s * 0.55, 0.45, 0.7), pole: V(s * (o1.k === 'dl' ? 0.75 : 0.4), -1, -0.1).lerp(V(s, 0.25, -0.35), o1.k === 'dj' ? (i ? m : 1 - m) : 0) };
    },
    // armarna rakt ut: hoppsan
    balans: (o1, i, s, T) => ({ p: V(s * (o1.F.w + 47), o1.F.torso - 22 + 13 * Math.sin(T * 9.5 + i * 2.4), 16 + 10 * Math.sin(T * 7 + i)), y: V(s, 0.35 + 0.3 * Math.sin(T * 9.5 + i * 2.4), 0.2), z: V(0, 1, 0.1), pole: V(s * 0.3, -1, -0.3) }),
    // garden för ansiktet, sent omsider
    skydd: (o1, i, s) => ({ p: V(s * 15, o1.F.torso + 6, o1.F.depth + 36), y: V(-s * 0.1, 1, 0.12), z: V(s * 0.3, 0, 1), pole: V(s * 0.6, -1, 0.1) }),
    // torkar sig om näsan med tummen, som man gör
    nasa: (o1, i, s, T) => ({ p: V(s * (17 - 21 * mjuk((T - 0.28) / 0.34)), o1.F.torso + o1.F.neck + 4 + 3 * mjuk((T - 0.28) / 0.34), 71), y: V(-s * 0.25, 1, -0.12), z: V(s * 0.25, 0.1, 1), pole: V(s, -0.75, 0) }),
    // slår ihop handskarna framför bröstet
    ihop: (o1, i, s, T) => { const u = Math.abs(Math.cos(T * 7.2)); return { p: V(s * (30 + 17 * u), o1.F.torso - 30 + (i ? 1.5 : -1.5), o1.F.depth + 25), y: V(-s, 0.3, 0.12), z: V(0, 0.25, 1), pole: V(s, -0.5, -0.1) }; },
    // det gjorde ont: skakar handen nere vid höften, och ser ut som om hen bara känner efter
    ont: (o1, i, s, T) => ({ p: V(s * (o1.F.w - 2 + 3 * Math.sin(T * 29)), o1.F.torso * 0.34 + 2.5 * Math.sin(T * 25 + 1), o1.F.depth + 26), y: V(-s * 0.35 + 0.35 * Math.sin(T * 29), -0.45, 0.8), z: V(s * 0.6, 0.7, 0.2), pole: V(s, -0.3, -0.7) }),
    // kom igen då: den främre handsken vinkar åt säcken
    kom: (o1, i, s, T) => { const u = Math.max(0, Math.sin((T - 0.2) * 8.4)); return { p: V(s * 13, o1.F.torso - 26, o1.F.depth + 44 - 6 * u), y: V(-s * 0.1, 0.25 + 1.1 * u, 1 - 0.9 * u), z: V(0, -1, 0.35), pole: V(s * 0.6, -1, -0.1) }; },
    // garden nere: handskarna vid höfterna, bröstet fram
    stolt: (o1, i, s) => ({ p: V(s * (o1.F.w + 13), o1.F.torso * 0.24, o1.F.depth * 0.75), y: V(-s * 0.5, -0.75, 0.45), z: V(s * 0.6, 0.2, 0.7), pole: V(s, 0.1, -0.6) }),
    // händerna längs sidorna, för bugningen
    rak: (o1, i, s) => ({ p: V(s * (o1.F.w * 0.98), -5, o1.F.depth * 0.5), y: V(-s * 0.05, -1, 0.1), z: V(s, 0, 0), pole: V(s * 0.4, 0, -1) }),
    // stilen från filmen: den ena handen högt bakom, den andra ritar en cirkel
    kata: (o1, i, s, T) => { const w = T * 3.1; return i === fram(o1.bx) ? { p: V(s * (16 + 20 * Math.sin(w)), o1.F.torso - 26 + 20 * Math.cos(w), o1.F.depth + 38), y: V(-s * 0.3, 0.6 + 0.4 * Math.cos(w), 0.7), z: V(s * 0.3, 0.2, 1), pole: V(s, -0.6, -0.1) } : { p: V(s * 46, o1.F.torso + 22, -6), y: V(-s * 0.35, 0.7, 0.65), z: V(s * 0.4, 0.8, -0.2), pole: V(s, 0.5, -0.4) }; },
    // håller i säcken så att den hänger still (i rummets axlar)
    haller(o1, i, s) { const X = o1.bx; const y = o1.P.h.y + o1.F.torso * 0.72; const q = ytan(X.S, y, s * 0.62); return { rum: true, p: q.p.clone().addScaledVector(q.n, 16).add(V(0, -17, 0)), y: V(0, 1, 0).addScaledVector(q.n, -0.35), z: q.n.clone(), pole: sida(X.S.vr, s, -0.9, 0) }; },
  };
  const sida = (vr, x, y, z) => V(x * Math.cos(vr) + z * Math.sin(vr), y, -x * Math.sin(vr) + z * Math.cos(vr));
  // byter läge på en arm (eller båda, i null) på så lång tid
  function byt(o1, i, namn, tid = 0.25) { for (const j of i == null ? [0, 1] : [i]) { const A = o1.bx.arm[j]; if (A.nu === namn) continue; A.fr = A.sist || null; A.nu = namn; A.f = A.fr ? 0 : 1; A.tid = tid; A.T = nu(); } }

  // Var fötterna ska stå: den vänstra fram, den högra bak och vänd utåt
  function platsen(o1, j) { const { bx: X, F } = o1; const b = X.st.bred * (X.par ? 1.05 : 1); const [x, z, y] = X.par ? [sp(j) * F.w * 0.44, 0, sp(j) * 0.2] : j === fram(X) ? [sp(j) * F.w * 0.3 * b, 21, sp(j) * 0.1] : [sp(j) * F.w * 0.44 * b, -23, sp(j) * 0.8]; const [a1, b1] = lokalt(X.S, x, z); return { x: a1, z: b1, vr: X.S.vr + y }; }
  // Fötterna: står där de sattes ner. Den som studsar flyttar dem i luften, annars ett steg i taget.
  // (efter: hur långt benen har blivit efter, 0–1. Då går de fortare och tar längre kliv, och kroppen väntar in dem)
  function fotterna(o1, d) {
    const X = o1.bx; const F = o1.F; X.studs += ((X.spark || X.par ? 0 : X.st.studs * X.studsM) - X.studs) * (1 - Math.exp(-d * (X.spark ? 14 : 5)));
    X.vs += (X.v - X.vs) * (1 - Math.exp(-d * 6));
    if (X.snurr) return runt(o1, d);
    let hopp = 0; if (X.gar && X.efter < 0.12 && !X.steg) { X.gar = false; X.b = Math.floor(X.b) + 0.999; } const studsar = X.studs > 0.12 && !X.gar;
    if (studsar || X.flykt) {
      const b0 = X.b; X.b += d * G.musik().takt(X.b, (X.st.takt || 2) * (1 - 0.25 * o1.flas)) * (1 + 0.45 * X.efter); const n = Math.floor(X.b) > Math.floor(b0); if (n && X.efter > 0.5 && X.st.takt < 2.3) { X.gar = true; X.flykt = null; X.hopp = 0; return fotterna(o1, 0); } const u = X.b - Math.floor(X.b);
      if (n && !X.steg) X.flykt = X.fot.map((x, j) => { const m = platsen(o1, j); const dx = m.x - x.x; const dz = m.z - x.z; const l = Math.hypot(dx, dz); const k = Math.min(1, (34 + 36 * X.efter) / Math.max(l, 1)); return { fr: { ...x }, till: { x: x.x + dx * k, z: x.z + dz * k, vr: x.vr + kl(vinkel(x.vr, m.vr), -0.5, 0.5) } }; });
      // (L1: så stor del av takten är hen i luften, lika länge som ett hopp så högt tar. Annars ser det ut som att hen svävar)
      if (n || !X.L1) X.L1 = kl((X.st.takt || 2) * Math.sqrt((8 * STUDS * X.studs) / 981), 0.12, 0.44) + 0.16 * X.efter; const { L1 } = X; if (X.flykt) {
        const hf = STUDS * X.studs;
        X.fot.forEach((x, j) => { if (X.spark && X.spark.j === j) return; const w = kl((u - (j === fram(X) ? 0 : 0.03)) / L1); const q = X.flykt[j]; const e = mjuk(w); x.x = lerp(q.fr.x, q.till.x, e); x.z = lerp(q.fr.z, q.till.z, e); x.vr = lerp(q.fr.vr, q.till.vr, e); x.y = 4 * hf * w * (1 - w); });
        if (u > L1 + 0.04) X.flykt = null;
        hopp = u < L1 ? 4 * hf * (u / L1) * (1 - u / L1) : 0;
      }
      if (u >= L1) { const x = (u - L1) / (1 - L1); hopp = -4 * STUDS * X.studs * ((1 - L1) / L1) * x * (1 - x); }
    }
    if ((!studsar && !X.flykt) || X.steg) {
      if (!X.steg) {
        let val = null; for (const j of [0, 1]) { if (X.spark && X.spark.j === j) continue; if (X.spark) continue; const m = platsen(o1, j); const x = X.fot[j]; const l = Math.hypot(m.x - x.x, m.z - x.z) + 16 * Math.abs(vinkel(x.vr, m.vr)); if (l > 7 && (!val || l * (j === X.sistF ? 0.7 : 1) > val.l)) val = { j, l, m }; }
        if (val) { const x = X.fot[val.j]; X.steg = { j: val.j, u: 0, fr: { ...x }, tid: (0.17 + 0.0018 * val.l) * (X.kvick || 1 - 0.42 * X.efter), hog: 2.2 + 0.09 * val.l }; X.sistF = val.j; }
      }
      if (X.steg) {
        const s = X.steg; s.u = Math.min(1, s.u + d / s.tid); const m0 = platsen(o1, s.j); const m = s.m || (s.m = { ...m0 }); { const a1 = Math.min(1, Math.max(0, 40 / Math.max(1, Math.hypot(m0.x - m.x, m0.z - m.z)) / 4)); m.x += (m0.x - m.x) * a1; m.z += (m0.z - m.z) * a1; m.vr += vinkel(m.vr, m0.vr) * Math.min(1, d * 20); } const x = X.fot[s.j]; const e = mjuk(s.u); x.x = lerp(s.fr.x, m.x, e); x.z = lerp(s.fr.z, m.z, e); x.vr = s.fr.vr + vinkel(s.fr.vr, m.vr) * e; x.y = s.hog * Math.sin(Math.PI * s.u); if (s.u >= 1) { x.y = 0; X.steg = null; }
      }
    }
    // hälarna: den bakre är alltid lättad, och den som studsar står på tå
    X.fot.forEach((x, j) => { const m = X.par ? 0 : (j === fram(X) ? 0.1 : 0.3) + 0.2 * X.studs + (j === fram(X) ? 0 : X.tryck || 0); x.v += (m - x.v) * (1 - Math.exp(-d * 14)); });
    X.hopp = hopp; return hopp;
  }
  // Ett varv runt: på tå på den främre foten, som står kvar och vrids med kroppen, medan den bakre går runt i en båge.
  function runt(o1, d) {
    const X = o1.bx; const q = X.snurr; const p1 = X.fot[fram(X)]; const j = bak(X); const x = X.fot[j]; if (!q.fr) Object.assign(q, { S0: X.S.vr, p0: p1.vr, fr: { ...x }, T: 0 }); q.T += d;
    p1.vr = q.p0 + X.S.vr - q.S0; p1.v += (0.42 - p1.v) * (1 - Math.exp(-d * 16)); p1.y *= Math.exp(-d * 16); const m = platsen(o1, j); const e = mjuk(q.T / 0.16); x.x = lerp(q.fr.x, m.x, e); x.z = lerp(q.fr.z, m.z, e); x.vr = X.S.vr + lerp(q.fr.vr - q.S0, m.vr - X.S.vr, e); const v = Math.abs(X.S.vr - q.S0) / Math.PI; x.y = 7 * Math.abs(Math.sin(Math.PI * Math.min(v, 2))) ** 0.7; x.v += (0.3 - x.v) * (1 - Math.exp(-d * 14)); X.hopp = (X.hopp || 0) * Math.exp(-d * 11); return X.hopp;
  }
  const fotP = (x) => { const [fa, up] = rull(x.v); return { p: V(x.x + fa * Math.sin(x.vr), 13 + golv(x.x, x.z) + up + x.y, x.z + fa * Math.cos(x.vr)), q: Q().setFromEuler(new THREE.Euler(x.v, x.vr, 0, 'YXZ')) }; };

  // En bild av den som boxas: fjädrarna, fötterna, bålen, benen och armarna. → ställningen i rummet
  function stallning(o1) {
    const X = o1.bx; const { F } = o1; const st = X.st; const t = nu(); const d = Math.min(dt(), 0.05); const an = andas(o1); const fl = o1.flas;
    // var hen står: framför säcken där den brukar hänga, och en aning efter den
    const [om] = mot(X.S); const D = X.Dn == null ? X.D : X.Dn; const mx = M.x + 0.2 * (C.x - M.x); const mz = M.z + 0.2 * (C.z - M.z);
    { const g = inom(M.fi + 9); X.tak += (g - X.tak) * (1 - Math.exp(-d * 2.6)); } const fi = Math.min(X.fi, X.tak); // (och går undan för den som ska förbi)
    const mal = [mx - Math.sin(fi) * D, mz - Math.cos(fi) * D]; const S = X.S; const n = Math.max(1, Math.ceil(d * 120)); const h = d / n; const borta = X.snurr ? 0 : Math.max(...X.fot.map((x, j) => (X.spark && X.spark.j === j ? 0 : Math.hypot(x.x - S.x, x.z - S.z)))); X.efter = mjuk((borta - 44) / 40); const wS = (X.wS || (X.par ? 4 : 5.4)) * (1 - 0.55 * X.efter); if (X.efter && !X.spark) for (const j of [0, 1]) X.vS[j] *= Math.exp(-d * 7 * X.efter); const wV = X.wV || 7;
    for (let i = 0; i < n; i++) {
      for (const [j, namn] of [[0, 'x'], [1, 'z']]) { X.vS[j] += ((mal[j] - S[namn]) * wS * wS - 2 * wS * X.vS[j]) * h; S[namn] += X.vS[j] * h; }
      const mv = Math.atan2(lerp(M.x, C.x, 0.35) - S.x, lerp(M.z, C.z, 0.35) - S.z) + (X.vand || 0); X.vS[2] += (vinkel(S.vr, mv) * wV * wV - 2 * wV * X.vS[2]) * h; S.vr += X.vS[2] * h;
    }
    o1.x = S.x; o1.z = S.z; o1.vr = S.vr;
    const hopp = fotterna(o1, d);
    // bålen
    const ad = X.add; const vg = X.vin ? Math.exp(-2.5 * (t - X.vin.t)) * X.vin.a : 0; const vs = vg ? Math.sin(8.2 * (t - X.vin.t)) : 0; if (X.vin && t - X.vin.t > 2.2) X.vin = null;
    const bas = X.par ? { vrid: 0, lut: 0.03, sida: 0, hx: 0, hz: 0, ner: 1.5, hv: 0, hl: 0, ax: 0, nick: 0, sned: 0 } : { vrid: st.vrid * X.v, lut: st.lut, sida: 0, hx: 0, hz: -2, ner: st.huk + (X.huk || 0), hv: -0.3 * st.vrid * X.v, hl: 0, ax: 2, nick: 0, sned: 0 };
    const liv1 = { vrid: 0.05 * gung(t * 0.9 + o1.fas), lut: 0.014 * an + 0.015 * gung(t * 0.7), sida: 0.02 * gung(t * 1.1 + 1) + 0.17 * vg * vs, hx: 2.6 * gung(t * 0.8 + o1.fas) + 11 * vg * vs, hz: 1.8 * gung(t * 1.05 + 2), ner: 1.2 * gung(t * 0.6), ax: 1.4 * an * (1 + fl) };
    const wk = X.w;
    for (const namn of KAN) { const c = X.k[namn]; const m = bas[namn] + (liv1[namn] || 0) + (ad[namn] || 0); const h2 = d / 3; for (let i = 0; i < 3; i++) { c[1] += ((m - c[0]) * wk * wk - 1.7 * wk * c[1]) * h2; c[0] += c[1] * h2; } }
    const k = (namn) => X.k[namn][0];
    const p1 = { hoft: [o1.hoft - k('ner') + hopp, k('hz')], hx: k('hx'), lut: k('lut') + 0.05 * fl, vrid: k('vrid'), sida: k('sida'), hv: k('hv'), hl: k('hl'), ax: k('ax') + (hopp < 0 ? 0 : 0.4 * hopp), huvud: [0, 0, 0], fot: [], armar: [], kna: [V(-0.35, 0.1, 1), V(0.35, 0.1, 1)] };
    TU.trott(o1, p1);
    const G0 = golv(S.x, S.z); const P = varld(p1, { x: S.x, z: S.z, vr: S.vr, y: G0 }, F);
    P.f = X.fot.map(fotP);
    // (höften aldrig högre än att benen räcker)
    const ben = (o1.th + o1.sh) * 0.992; const sock = (j) => V(sp(j) * F.w * 0.4, 0, 0).applyQuaternion(P.qb).add(P.h);
    let sank = 0; for (const j of [0, 1]) { const fri = X.spark && X.spark.j === j ? 150 * X.spark.u : 0; if (fri > 140) continue; const q = sock(j); const A = P.f[j].p; const l2 = (q.x - A.x) ** 2 + (q.z - A.z) ** 2; const hog = A.y + Math.sqrt(Math.max(100, ben * ben - l2)); const over = q.y - hog - fri; if (over > -3) sank = Math.max(sank, over > 3 ? over : (over + 3) ** 2 / 12); }
    { const w = sank > X.sank ? 24 : 9.5; for (let i = 0; i < 3; i++) { X.sankV += ((sank - X.sank) * w * w - 2 * w * X.sankV) * (d / 3); X.sank += X.sankV * (d / 3); } } P.h.y -= Math.max(0, X.sank);
    // (huvudet aldrig in i säcken: hen stannar mot den. Den som får den på sig hinner inte riktigt undan)
    { const h = huvudet({ F, P }); const m = axeln(h.y); const x = h.x - m.x; const z = h.z - m.z; const l = Math.max(1, Math.hypot(x, z)); const over = R + Math.min(F.head.rx, F.head.rz) - l - (X.med ? 6 : 0); const b = over > 3 ? over : over > -3 ? (over + 3) ** 2 / 12 : 0; const w = b > X.und ? 34 : 12; for (let i = 0; i < 3; i++) { X.undV += ((b - X.und) * w * w - 2 * w * X.undV) * (d / 3); X.und += X.undV * (d / 3); } P.h.x += (x / l) * X.und; P.h.z += (z / l) * X.und; }
    P.kn = X.fot.map((x) => V(Math.sin(x.vr), 0.12, Math.cos(x.vr)));
    if (X.spark) sparkbenet(o1, P);
    armarna(o1, P, d);
    // blicken: säcken, om inget annat är viktigare
    o1.blick = X.blick === 'ner' ? V(S.x + 60 * Math.sin(S.vr), 60, S.z + 60 * Math.cos(S.vr)) : X.blick || axeln(huvudet(o1).y - 26).addScaledVector(n1.set(0, 0, 0), 0);
    X.om = om; return P;
  }

  // Armarna: läget (och bytet mellan två), och ovanpå det slaget: sats (wb), och ut mot säcken (wt).
  function armarna(o1, P, d) {
    const X = o1.bx; const { F } = o1; const t = nu(); const H = huvudet({ F, P });
    P.a = X.arm.map((A, i) => {
      const s = sp(i); const lage = (namn, T) => { const L0 = LAGE[namn](o1, i, s, T); if (L0.rum) return L0; return { p: torso(P, L0.p), y: L0.y.normalize().applyQuaternion(P.q), z: L0.z.applyQuaternion(P.q), pole: L0.pole.applyQuaternion(P.q) }; };
      let q = lage(A.nu, t - A.T);
      if (A.f < 1) {
        A.f = Math.min(1, A.f + d / A.tid); const w = mj(A.f); const fr = A.fr; const fp = torso(P, fr.p.clone()); const l = fp.distanceTo(q.p);
        q = { p: fp.lerp(q.p, w).addScaledVector(sida(X.S.vr, s, 0, 0.7), Math.min(8, l * 0.1) * Math.sin(Math.PI * w)), y: fr.y.clone().applyQuaternion(P.q).lerp(q.y, w), z: fr.z.clone().applyQuaternion(P.q).lerp(q.z, w), pole: fr.pole.clone().applyQuaternion(P.q).lerp(q.pole, w) };
      }
      const axel = V(s * F.w * 0.88, F.torso - 10 + P.bx[2], 0).applyQuaternion(P.q).add(P.h).add(V(0, 3, 0));
      if (A.typ) {
        const T = SLAG[A.typ]; const vid = A.typ === 'sving' || A.typ === 'krok';
        const b = torso(P, T.fran ? V(...T.fran(F, s)) : V(s * (F.w * (vid ? 1.05 : 0.8) + (A.typ === 'sving' ? 26 : 6)), F.torso - 14 + (A.typ === 'sving' ? 4 : 0), A.typ === 'sving' ? -30 : 12)); const by = V(-s * (vid ? 0.2 : 0.1), 0.5, 0.8).applyQuaternion(P.q);
        if (A.wb) { const w = A.wb * Math.min(1, T.bak); q.p.lerp(b, w); q.y.lerp(by, w); q.pole.lerp(sida(X.S.vr, s, vid ? 0.1 : -0.7, -0.6), w); }
        const y = ytan(X.S, A.y, s * T.psi); if (A.luft) y.p.addScaledVector(y.n, A.luft); let r = T.r ? sida(X.S.vr, s * T.r[0], T.r[1], T.r[2]).normalize() : T.psi > 0.5 ? y.n.clone().multiplyScalar(-1).addScaledVector(sida(X.S.vr, -s, 0, 0.25), 0.35).normalize() : y.p.clone().sub(axel).normalize();
        const m = y.p.clone().addScaledVector(r, -LG + A.djup); const l = m.distanceTo(axel); const max = o1.len * 1.24; A.nar = l / max; if (l > max) m.sub(axel).multiplyScalar(max / l).add(axel);
        if (T.psi <= 0.5 && !T.r) r = m.clone().sub(axel).normalize();
        A.r = r; A.m = y.p; const w = A.wt; if (w) { q.p.lerp(m, w).addScaledVector(sida(X.S.vr, s, 0, 0.12), T.bage * Math.sin(Math.PI * Math.min(1, w)) * (A.hem ? 0.45 : 1)); if (T.over) q.p.y += T.over * Math.sin(Math.PI * Math.min(1, w)); q.y.lerp(r, mjuk(w * 1.3)); q.z.lerp(A.z ? A.z : T.z ? sida(X.S.vr, s * T.z[0], T.z[1], T.z[2]) : vid ? V(0, 0.75, 0).add(sida(X.S.vr, 0, 0, 0.6)) : UPP, w); q.pole.lerp(T.pole ? sida(X.S.vr, s * T.pole[0], T.pole[1], T.pole[2]) : vid ? sida(X.S.vr, s, 0.25, -0.35) : sida(X.S.vr, s * 0.6, -1, 0), w); }
      }
      // handsken går utanför huvudet, inte in i det
      const m = q.p.clone().addScaledVector(q.y.normalize(), 20).sub(H).applyQuaternion(q1.copy(P.q).invert()); const g = 13; const e = Math.hypot(m.x / (F.head.rx + g), m.y / (F.head.ry + g), m.z / (F.head.rz + g)); if (e < 1) q.p.add(m.multiplyScalar(1 / Math.max(e, 0.4) - 1).applyQuaternion(P.q));
      q1.copy(P.q).invert(); A.sist = { p: q.p.clone().sub(P.h).sub(V(0, 3, 0)).applyQuaternion(q1), y: q.y.clone().applyQuaternion(q1), z: q.z.clone().applyQuaternion(q1), pole: q.pole.clone().applyQuaternion(q1) };
      return { p: q.p, q: handQ(q.y, q.z), pole: q.pole.normalize(), t: 'vila', led: NOLL };
    });
  }
  const NOLL = V(0, 0, 0); const q1 = Q();

  // Benet som sparkar: upp med knät, ut mot säcken, tillbaka och ner. u: 0 i golvet, 1 knät uppe, 2 framme.
  function sparkbenet(o1, P) {
    const X = o1.bx; const { F } = o1; const K = X.spark; const j = K.j; const s = sp(j); const L0 = o1.th + o1.sh; const vr = X.S.vr;
    const H = V(s * F.w * 0.4, 0, 0).applyQuaternion(P.qb).add(P.h); const golvet = fotP(X.fot[j]);
    if (K.typ === 'kna') { knaet(o1, P, K, j, s, H, golvet); return; }
    const bakat = K.typ === 'bak'; const fr = K.typ === 'front' || bakat; const kn = bakat ? sida(vr, s * 0.1, 0.1, 1) : fr ? sida(vr, s * 0.12, 0.8, 0.65) : sida(vr, s * 0.8, 0.5, 0.6);
    const upp = H.clone().add(bakat ? sida(vr, s * 2, -L0 * 0.4, L0 * 0.16) : fr ? sida(vr, s * 2, -L0 * 0.36, L0 * 0.34) : sida(vr, s * L0 * 0.44, -L0 * 0.3, -L0 * 0.12));
    const y = ytan(X.S, K.y, fr ? s * 0.12 : s * 0.85); const mal = y.p.clone().addScaledVector(y.n, fr ? 11 - K.djup : 9 - K.djup); const l = mal.distanceTo(H); K.nar = l / (L0 * 1.03); if (l > L0) mal.sub(H).multiplyScalar(L0 / l).add(H); K.m = y.p; K.n = y.n;
    const a1 = mj(Math.min(1, K.u)); const b1 = kl(K.u - 1); const A = golvet.p.clone().lerp(upp, a1).lerp(mal, b1);
    // (i en båge ut åt sidan)
    if (!fr) A.addScaledVector(sida(vr, s, 0, 0.3), L0 * 0.2 * Math.sin(Math.PI * b1)); const da = A.clone().sub(H); if (da.length() > L0 * 0.995) A.copy(H).add(da.setLength(L0 * 0.995));
    const pole = V(Math.sin(X.fot[j].vr), 0.12, Math.cos(X.fot[j].vr)).lerp(kn, mjuk(K.u * 1.6)).normalize();
    // foten: häl och tå efter smalbenet, med sträckt vrist; i frontsparken möter sulan säcken
    const knä = v.ik(H.clone(), A.clone(), o1.th, o1.sh, pole.clone()); const smal = A.clone().sub(knä).normalize();
    let zf = pole.clone().addScaledVector(smal, -pole.dot(smal)).normalize(); if (!fr) zf.addScaledVector(smal, 1.1).normalize(); let yf = smal.clone().multiplyScalar(-1).addScaledVector(zf, smal.dot(zf)).normalize();
    if (fr && b1) { yf.lerp(y.n, b1).normalize(); zf = V(0, bakat ? -1 : 1, 0).lerp(zf, 1 - b1); zf.addScaledVector(yf, -zf.dot(yf)).normalize(); }
    const qf = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(yf, zf), yf, zf));
    P.f[j] = { p: A, q: golvet.q.slerp(qf, mjuk(K.u * 1.5)) }; P.kn[j] = pole;
  }

  // Knät: från golvet bakåt och ner (1), och upp i säcken (2). Foten hänger under med sträckt vrist.
  function knaet(o1, P, K, j, s, H, golvet) {
    const vr = o1.bx.S.vr; const a1 = mj(Math.min(1, K.u)); const b1 = kl(K.u - 1); const lar = sida(vr, s * 0.1, -0.82, 0.1).lerp(sida(vr, s * 0.06, 0.2, 1), b1).normalize(); const smal = sida(vr, 0, -0.5, -0.85).lerp(sida(vr, 0, -0.93, -0.36), b1).normalize();
    const kn = H.clone().addScaledVector(lar, o1.th); const upp = kn.clone().addScaledVector(smal, o1.sh * 0.98); const A = golvet.p.clone().lerp(upp, a1); const y = ytan(o1.bx.S, kn.y, s * 0.12); K.m = y.p; K.n = y.n; K.nar = kn.distanceTo(y.p) / 34;
    const pole = V(Math.sin(o1.bx.fot[j].vr), 0.12, Math.cos(o1.bx.fot[j].vr)).lerp(kn.clone().sub(H.clone().add(upp).multiplyScalar(0.5)).normalize(), mjuk(K.u * 1.5)).normalize();
    const k1 = v.ik(H.clone(), A.clone(), o1.th, o1.sh, pole.clone()); const sm = A.clone().sub(k1).normalize(); const zf = pole.clone().addScaledVector(sm, -pole.dot(sm)).normalize().addScaledVector(sm, 0.9).normalize(); const yf = sm.clone().multiplyScalar(-1).addScaledVector(zf, sm.dot(zf)).normalize();
    const qf = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(yf, zf), yf, zf)); P.f[j] = { p: A, q: golvet.q.slerp(qf, mjuk(K.u * 1.5)) }; P.kn[j] = pole;
  }

  // Det av boxaren som säcken tar i: huvudet, bröstet och handskarna i garden
  const KLOT = [0, 1, 2, 3].map(() => ({ p: V(0, 0, 0), r: 0, fart: 0 }));
  function klotet(o1) {
    const X = o1.bx; const ut = []; const lagg = (i, q, r) => { const k = KLOT[i]; k.p.copy(q); k.r = r; k.fart = 0; ut.push(k); };
    lagg(0, huvudet(o1), Math.min(o1.F.head.rx, o1.F.head.rz) * 0.97); lagg(1, V(0, o1.F.torso * 0.6, 0).applyQuaternion(o1.P.q).add(o1.P.h), o1.F.depth + 5);
    o1.P.a.forEach((x, i) => { const A = X.arm[i]; if (A.typ || !['gard', 'skydd'].includes(A.nu) || A.f < 1) return; lagg(2 + i, V(0, 20, 0).applyQuaternion(x.q).add(x.p), 11); });
    return ut;
  }

  function steg(d) {
    if (!d) return; const X = vem && vem.bx && vem.handskar ? vem.bx : null; const klot = X && X.med ? klotet(vem) : [];
    hallen = X ? X.haller || 0 : 0;
    // (hänger den stilla och ingen är där räcker det att den gungar en aning)
    if (X) lever = 12; else lever = Math.max(0, lever - d);
    rakna(d, klot);
    if (X) for (const k of klot) if (k.fart > 12) {
      // (hen ger efter: bakåt med höften och bålen)
      const kraft = Math.min(120, k.fart); X.k.hz[1] -= kraft * 0.5; X.k.lut[1] -= kraft * 0.011; X.k.nick[1] -= kraft * (k === KLOT[0] ? 0.03 : 0.008); if (k !== KLOT[2] && k !== KLOT[3] ? kraft > 26 : kraft > 48) X.traff = Math.max(X.traff, kraft);
    }
    slagna.forEach((s, i) => { const T = nu() - s.t; buckla.value[i].w = T > 1 ? 0 : s.d * (T < 0.035 ? T / 0.035 : Math.exp(-(T - 0.035) / 0.12)); });
  }
  function stall() {
    grupp.position.copy(C); grupp.quaternion.setFromUnitVectors(UPP, a).multiply(q1.setFromAxisAngle(UPP, vrid));
    n1.copy(C).addScaledVector(a, RING).sub(P0).normalize(); kedja.quaternion.setFromUnitVectors(n2.set(0, -1, 0), n1).multiply(q1.setFromAxisAngle(UPP, vrid * 0.5));
  }

  // ---------- det de gör ----------

  const bild = (o1) => { o1.P = stallning(o1); };
  // tid: så länge, och gor(u, s) varje bild
  function* under(o1, tid, gor = null) { const fr = nu(); for (let u = 0; u < 1;) { u = Math.min(1, (nu() - fr + dt()) / tid); if (gor) gor(u, u * tid); bild(o1); yield; } }
  const trog = (o1) => 1 + 0.35 * o1.flas;
  const lugn = (o1) => { const X = o1.bx; X.add = {}; X.w = 9; X.tryck = 0; o1.minNu = 'allvar'; };
  // (avbröts något mitt i: allt som det hade ändrat tillbaka)
  const noll = (X) => { X.vand = 0; X.wS = X.wV = X.kvick = X.snurr = X.spark = X.Dn = X.blick = null; X.haller = 0; X.med = true; X.studsM = 1; for (const A of X.arm) { A.typ = null; A.wt = A.wb = A.luft = 0; A.z = null; } };
  // hur högt slaget siktar: axelhöjd, och en bit upp för den som slår mot huvudet
  const hojden = (o1) => o1.P.h.y + o1.F.torso * (0.92 + o1.bx.st.hojd) + slump(-12, 14);

  // Ett slag med arm i. → träffade det?
  function* sla(o1, i, typ, q = {}) {
    const X = o1.bx; const T = SLAG[typ]; const A = X.arm[i]; const s = sp(i); const tr = trog(o1) * (q.fort || 1); const stor = typ === 'sving' ? 1.5 : typ === 'jab' ? 0.45 : 1;
    if (A.nu !== 'gard') byt(o1, i, 'gard', 0.12); const djupt = q.ner || 0; const D1 = X.Dn;
    if (T.nara && !q.kvar) { X.Dn = T.nara; X.wS = 8; yield* under(o1, 0.24); }
    A.typ = typ; A.y = q.y || (T.hojd ? o1.P.h.y + o1.F.torso * T.hojd + slump(-6, 6) : hojden(o1)) - (djupt ? o1.F.torso * 0.52 : 0); A.wb = A.wt = A.djup = 0; A.hem = false; A.luft = q.luft || 0;
    // satsen: axeln bak och tyngden över på det bakre benet
    X.w = typ === 'sving' ? 8 : 15; X.add = { vrid: s * 0.24 * stor, hz: -5 * stor, ner: 3.5 * stor + djupt + (typ === 'upper' ? 11 : 0), lut: typ === 'sving' ? -0.12 : 0, sida: typ === 'sving' ? -s * 0.1 : 0, nick: typ === 'sving' ? -0.12 : 0 };
    if (typ === 'sving') o1.minNu = 'bit';
    yield* under(o1, T.upp * tr, (u) => { A.wb = mj(u); });
    // ut: höften först, sedan axeln, och handen sist
    X.w = typ === 'sving' ? 17 : 24; X.tryck = i === fram(X) ? 0 : 0.45; X.add = { vrid: -s * (typ === 'jab' ? 0.26 : 0.72 + 0.16 * (stor - 1)), hv: s * 0.12, hz: 9 * stor, ner: typ === 'upper' ? -5 : 1.5 + djupt, lut: typ === 'upper' ? -0.06 : typ === 'over' ? 0.17 : 0.07 * stor, sida: s * 0.04 * stor, hx: -s * 3 * stor, ax: 2, nick: 0.05 };
    if (typ !== 'jab') o1.minNu = typ === 'sving' ? 'vral' : 'bit';
    yield* under(o1, T.ut * tr, (u) => { A.wt = u ** 1.8; });
    o1.flas = Math.min(1, o1.flas + T.trott * (q.kraft || 1)); const kraft = T.stot * (q.kraft || 1) * slump(0.85, 1.12);
    if (A.luft) { X.w = 11; X.add = {}; X.tryck = 0; A.hem = true; yield* under(o1, T.hem * tr, (u) => { A.wt = 1 - mj(u); A.wb = 0; }); A.typ = null; A.luft = 0; if (typ !== 'jab') o1.minNu = 'allvar'; return true; }
    if (A.nar > 1.02) { A.miss = true; X.wS = null; if (T.nara) X.Dn = D1; yield* snubblar(o1, i, T, stor); return false; }
    stot(A.m, A.r, kraft); traffen(A.m, A.r, T.djup * (q.kraft || 1)); smack(kraft / 110);
    // kvar ett ögonblick, så att det syns att det tog, och tillbaka till garden
    const dj = T.djup * (q.kraft || 1); yield* under(o1, 0.055 + 0.02 * stor, (u) => { A.djup = dj * Math.sin(Math.PI * 0.5 * u); });
    X.w = 11; X.add = {}; X.tryck = 0; A.hem = true;
    yield* under(o1, T.hem * tr, (u) => { A.wt = 1 - mj(u); A.djup = dj * (1 - u); A.wb = 0; });
    A.typ = null; if (typ !== 'jab') o1.minNu = 'allvar'; if (T.nara && !q.kvar) { X.Dn = D1; X.wS = null; }
    return true;
  }
  function traffen(p1, r, djup) { const q = q1.copy(grupp.quaternion).invert(); const s = slagna[nasta]; const b = buckla.value[nasta]; nasta = 1 - nasta; n2.copy(p1).sub(C).applyQuaternion(q); b.x = n2.x; b.y = n2.y; b.z = n2.z; s.t = nu(); s.d = djup; }

  // Luft: armen drar med sig hela kroppen ett halvt varv, och så ett kliv för att inte ramla.
  function* snubblar(o1, i, T, stor) {
    const X = o1.bx; const A = X.arm[i]; const s = sp(i); X.w = 10; X.add = { vrid: -s * (0.75 + 0.3 * stor), hz: 16 * stor, lut: 0.16 + 0.12 * stor, sida: s * 0.08 * stor, hx: -s * 8 * stor, ner: 5, nick: 0.12 }; const D0 = X.D; if (stor > 0.9) X.Dn = X.D - 34 * stor;
    if (stor > 0.9) { o1.minNu = 'aj'; byt(o1, 1 - i, 'balans', 0.22); }
    yield* under(o1, 0.16 + 0.14 * stor);
    A.hem = true; X.vin = stor > 0.9 ? { t: nu(), a: 0.75 * stor } : null; X.add = { ner: 5 }; X.w = 8;
    yield* under(o1, T.hem + 0.12, (u) => { A.wt = 1 - mj(u); A.wb = 0; });
    A.typ = null; A.miss = false; X.Dn = null; X.D = D0; byt(o1, null, 'gard', 0.4); lugn(o1);
    if (stor > 0.9 && !X.traff) yield* oberord(o1);
  }

  // Såg någon det där? En blick åt sidan, och så som om ingenting hade hänt.
  function* oberord(o1, lang = slump(0.55, 0.9)) {
    const X = o1.bx; const mal = slump() < 0.5 ? MOT_EN : huvudet(folk.filter((x) => x !== o1)[slump() < 0.5 ? 0 : 1]); lugn(o1); X.studsM = 0;
    yield* under(o1, 0.22); X.blick = mal; yield* under(o1, lang, (u) => { if (X.traff && u > 0.3) X.blick = null; }); X.blick = null; X.studsM = 1;
    if (slump() < 0.55) { byt(o1, bak(X), 'nasa', 0.3); yield* under(o1, 0.72); byt(o1, bak(X), 'gard', 0.28); yield* under(o1, 0.2); }
  }

  // Det där satt. Släpper garden, kliver fram och låter det sjunka in, vänd mot publiken. Säcken är på väg tillbaka.
  function* beundrar(o1) {
    const X = o1.bx; lugn(o1); X.studsM = 0; X.w = 6; X.add = { ner: -3, lut: -0.05 - X.st.lut, vrid: 0.22 * X.v }; X.Dn = R + o1.F.head.rz + 5; const fi = X.fi;
    // (mitt i vägen för den, så klart)
    if (Math.hypot(C.x - M.x, C.z - M.z) > 12) X.fi += kl(vinkel(X.fi, Math.atan2(C.x - M.x, C.z - M.z)), -0.55, 0.55);
    byt(o1, null, 'stolt', 0.5); X.blick = MOT_EN; const fr = nu();
    while (nu() - fr < 2.5 && !X.traff) { const s = nu() - fr; const n = Math.sin(Math.PI * kl((s - 0.75) / 0.5)) + Math.sin(Math.PI * kl((s - 1.3) / 0.45)); X.add.nick = 0.2 * n; bild(o1); yield; }
    X.fi = fi; X.blick = null; X.Dn = null; if (!X.traff) { byt(o1, null, 'gard', 0.4); lugn(o1); X.studsM = 1; yield* under(o1, 0.3); }
  }

  // Säcken kom tillbaka: på hälarna, garden upp för sent, ett par steg bakåt.
  function* knuffad(o1) {
    const X = o1.bx; const v1 = X.traff; X.traff = 0; noll(X);
    const hart = kl((v1 - 26) / 60); X.w = 8; X.add = { lut: -0.12 - 0.12 * hart, hz: -12 - 8 * hart, ner: 5, nick: -0.16 * hart }; X.Dn = X.D + 14 + 20 * hart; X.kvick = 0.62; o1.minNu = hart > 0.25 ? 'aj' : 'bit'; byt(o1, null, hart > 0.5 ? 'balans' : 'skydd', 0.2); if (hart > 0.5) X.vin = { t: nu(), a: 0.6 };
    yield* under(o1, 0.42 + 0.2 * hart); X.kvick = null; byt(o1, null, 'gard', 0.42); lugn(o1); X.traff = 0;
    yield* under(o1, 0.35); X.Dn = null; if (hart > 0.25) { const u = slump(); if (u < 0.5) yield* oberord(o1); else if (u < 0.68) yield* SAKER.pekar(o1); else if (u < 0.86) yield* SAKER.puttar(o1); } X.traff = 0;
  }

  // En spark. lag: smalbenet mot säckens nederkant, hog: så högt det går, front: sulan rakt fram.
  function* sparka(o1, typ) {
    const X = o1.bx; const { F } = o1; const fr = typ === 'front'; const j = fr && slump() < 0.35 ? fram(X) : bak(X); const s = sp(j); const L0 = o1.th + o1.sh; const hog = typ === 'hog';
    // (så nära att benet räcker, tror hen: DT:s ben är för korta)
    X.Dn = fr ? L0 + R + 22 : Math.max(o1.k === 'dt' ? slump(97, 112) : 100, L0 * 1.04 + R * 0.6); X.w = 8; X.add = { lut: -0.03, hx: -s * F.w * 0.2, hz: 4 }; byt(o1, j, 'gard', 0.2);
    yield* under(o1, 0.3); let vantat = 0; const langt = () => Math.max(...X.fot.map((x, k) => { const m = platsen(o1, k); return Math.hypot(m.x - x.x, m.z - x.z); })); while ((Math.hypot(X.S.x - M.x, X.S.z - M.z) - X.Dn > 7 || langt() > 11) && vantat < 1.2) { vantat += dt(); bild(o1); yield; }
    while (X.steg || X.flykt) { bild(o1); yield; }
    const y = fr ? o1.hoft * slump(0.98, 1.1) : hog ? o1.hoft * slump(1.36, 1.5) : Math.max(M.y0 + 14, o1.hoft * 0.84);
    const K = X.spark = { j, typ: fr ? 'front' : 'rund', u: 0, y, djup: 0, nar: 9 }; const st = X.fot[1 - j]; const vr0 = st.vr;
    // knät upp, tyngden över på det andra benet, och bålen lutar emot
    X.w = 9; X.add = { lut: fr ? -0.2 : -0.26, sida: 0, hx: -s * F.w * 0.32, hz: fr ? 2 : 8, ner: -3, hl: s * 0.16, vrid: fr ? 0.2 : -s * 0.1, nick: 0.1 }; byt(o1, j, 'balans', 0.3); if (hog) byt(o1, 1 - j, 'balans', 0.34); o1.minNu = 'bit';
    yield* under(o1, (hog ? 0.36 : 0.27) * trog(o1), (u) => { K.u = u; });
    // och ut: höften vrids in i sparken, och foten hen står på vrids med
    X.w = 16; X.add = { lut: fr ? -0.34 : hog ? -0.66 : -0.36, sida: fr ? 0 : -s * 0.05, hx: -s * F.w * 0.3, hz: fr ? 15 : 13, ner: -5, hl: s * 0.34, vrid: fr ? 0.3 : -s * 0.85, hv: -s * 0.15, nick: 0.24, ax: 4 }; if (hog || fr) o1.minNu = 'vral';
    yield* under(o1, (fr ? 0.18 : 0.21) * trog(o1), (u) => { K.u = 1 + u ** 1.6; if (!fr) st.vr = vr0 - s * 0.7 * mjuk(u); });
    o1.flas = Math.min(1, o1.flas + 0.13); const tog = K.nar < 1.04 && K.y > C.y - HL * a.y - 4; const hard = (fr ? 118 : hog ? 92 : 58) * slump(0.88, 1.1);
    if (tog) { stot(K.m, K.n.clone().multiplyScalar(-1), hard); traffen(K.m, K.n, 8); smack(hard / 90); }
    yield* under(o1, tog ? 0.075 : 0.04, (u) => { K.djup = tog ? 7 * u : 0; });
    // tillbaka och ner. Det är här det svajar.
    X.w = 8; X.add = { lut: -0.1, hx: -s * F.w * 0.24, hz: fr && tog ? -8 : 2, ner: 1, hl: s * 0.1 }; X.vin = { t: nu(), a: hog ? 1.25 : tog ? 0.5 : 0.8 }; o1.minNu = hog ? 'aj' : 'bit';
    yield* under(o1, 0.2 * trog(o1), (u) => { K.u = 2 - mjuk(u); K.djup *= 0.8; });
    const m = platsen(o1, j); Object.assign(X.fot[j], { x: m.x, z: m.z, vr: m.vr, y: 0 });
    X.add = { ner: hog ? 4 : 2, hz: -3 };
    yield* under(o1, 0.27, (u) => { K.u = 1 - u; const q = platsen(o1, j); Object.assign(X.fot[j], { x: q.x, z: q.z, vr: q.vr }); });
    X.spark = null; X.Dn = null; X.add = { ner: 4 };
    // (hoppar till på ett ben innan det bär)
    yield* under(o1, hog ? 0.5 : 0.22); byt(o1, null, 'gard', 0.4); lugn(o1); yield* under(o1, 0.18);
    // DT missade med en decimeter, och är mycket nöjd ändå
    if (fr && tog && !X.traff && slump() < 0.5) { yield* beundrar(o1); return; }
    if (!tog && !X.traff) { X.add = { nick: 0.2 }; yield* under(o1, 0.2); X.add = {}; yield* under(o1, 0.2); } else if (hog && !X.traff && slump() < 0.6) yield* oberord(o1);
  }

  // Väntar tills säcken går att nå, om hen har vett till det.
  function* vantar(o1, max = 1.1) { const X = o1.bx; if (slump() < X.st.mod) return; const fr = nu(); while (nu() - fr < max && !X.traff) { const [om, fart] = mot(X.S); if (om > -7 && om < 16 && fart < 40) return; bild(o1); yield; } }

  const SAKER = {
    *jabbar(o1) { const n = 2 + Math.floor(slump(0, 2.99)); for (let i = 0; i < n && !o1.bx.traff; i++) { yield* sla(o1, fram(o1.bx), 'jab', { fort: 0.92 }); yield* under(o1, slump(0.03, 0.16)); } },
    *ettva(o1) { const b = bak(o1.bx); yield* sla(o1, fram(o1.bx), 'jab'); if (!o1.bx.traff) { const tog = yield* sla(o1, b, 'rak'); if (tog && slump() < 0.22) yield* aj(o1, b); } },
    *krok(o1) { const i = slump() < 0.6 ? fram(o1.bx) : bak(o1.bx); const tog = yield* sla(o1, i, 'krok'); if (tog && !o1.bx.traff && slump() < 0.4) yield* sla(o1, 1 - i, 'krok'); else if (tog && !o1.bx.traff && slump() < 0.3) yield* beundrar(o1); else if (tog && slump() < 0.2) yield* aj(o1, i); },
    // den stora: allt hen har, från golvet och bakifrån
    *sving(o1) { const X = o1.bx; X.add = { ner: 4 }; yield* under(o1, 0.12); const tog = yield* sla(o1, bak(X), 'sving'); if (tog) { const u = slump(); if (u < 0.28) yield* aj(o1, bak(X)); else if (u < 0.56) yield* beundrar(o1); else if (u < 0.7) yield* SAKER.seger(o1); else if (u < 0.8) yield* SAKER.raknar(o1); else { X.add = { nick: 0.22, ner: -2 }; yield* under(o1, 0.24); X.add = {}; yield* under(o1, 0.3); } } },
    // så många slag som möjligt, och sedan är luften slut
    *smatter(o1) {
      const n = 6 + Math.floor(slump(0, 4.99)); o1.minNu = 'bit'; for (let i = 0; i < n && !o1.bx.traff; i++) { o1.minNu = i > n / 2 ? 'vral' : 'bit'; const T = SLAG.jab; const A = o1.bx.arm[i % 2]; const X = o1.bx; const s = sp(i % 2); if (A.nu !== 'gard') byt(o1, i % 2, 'gard', 0.1); A.typ = 'jab'; A.y = hojden(o1) + 6; A.wb = 0; A.hem = false; X.w = 20; X.add = { vrid: 0.4 * X.v - s * 0.24, hz: 6, lut: 0.08, ner: 3 };
        yield* under(o1, 0.085, (u) => { A.wt = u ** 1.4; }); if (A.nar < 1.05) { stot(A.m, A.r, 9); traffen(A.m, A.r, 3); smack(0.12); } A.hem = true; yield* under(o1, 0.075, (u) => { A.wt = 1 - mjuk(u); }); A.typ = null; A.wt = 0; }
      o1.flas = Math.min(1, o1.flas + 0.42); lugn(o1); o1.minNu = 'pust'; o1.bx.studsM = 0; yield* under(o1, slump(0.9, 1.5)); o1.bx.studsM = 1; o1.minNu = 'allvar';
    },
    *lag(o1) { yield* sparka(o1, 'lag'); }, *hog(o1) { yield* sparka(o1, 'hog'); }, *front(o1) { yield* sparka(o1, 'front'); },
    // duckar för ett slag som ingen slog: ner åt ena hållet, under, och upp på andra sidan
    *duckar(o1) { const X = o1.bx; const s = slump() < 0.5 ? 1 : -1; const n = slump() < 0.45 ? 2 : 1; X.studsM = 0; for (let k = 0; k < n; k++) { const q = k ? -s : s; X.w = 13; X.add = { ner: 7, sida: -q * 0.2, hx: q * 9 }; yield* under(o1, 0.15); X.add = { ner: 17, lut: 0.2, sida: 0, hx: 0 }; yield* under(o1, 0.16); X.add = { ner: 5, sida: q * 0.2, hx: -q * 11, lut: 0.06 }; yield* under(o1, 0.2); } lugn(o1); X.studsM = 1; if (!X.traff && slump() < 0.6) yield* sla(o1, bak(X), 'rak'); },
    // fötterna i trumvirvel på stället
    *shuffle(o1) { const X = o1.bx; X.studsM = 0; yield* under(o1, 0.12); X.steg = X.flykt = null; const f0 = X.fot.map((x) => ({ ...x })); const n = 6; for (let i = 0; i < n; i++) { const fr1 = i % 2 ? 1 : -1; const l = f0.map((x) => ({ ...x })); yield* under(o1, 0.115, (u) => { X.steg = null; const e = mjuk(u); X.add = { ner: 2 - 3 * Math.sin(Math.PI * u), hx: 0 }; X.w = 18; X.fot.forEach((x, j) => { const q = platsen(o1, j); const z = (j ? 1 : -1) * fr1 * 13 * (i === n - 1 ? 0 : 1); const [dx, dz] = [Math.sin(X.S.vr) * z, Math.cos(X.S.vr) * z]; x.x = lerp(l[j].x, q.x + dx, e); x.z = lerp(l[j].z, q.z + dz, e); x.y = 3 * Math.sin(Math.PI * u); if (u >= 1) f0[j] = { ...x, y: 0 }; }); }); X.fot.forEach((x) => { x.y = 0; }); } lugn(o1); X.studsM = 1; },
    *nasa(o1) { const b = bak(o1.bx); byt(o1, b, 'nasa', 0.3); o1.bx.add = { nick: -0.08 }; yield* under(o1, 0.74); o1.bx.add = {}; byt(o1, b, 'gard', 0.26); yield* under(o1, 0.2); },
    *ihop(o1) { byt(o1, null, 'ihop', 0.26); const fr = nu(); let sist = -1; yield* under(o1, 1.18, () => { const n = Math.floor(((nu() - o1.bx.arm[0].T) * 7.2 - Math.PI / 2) / Math.PI); if (n > sist && nu() - fr > 0.2) { sist = n; smack(0.1); } }); byt(o1, null, 'gard', 0.28); yield* under(o1, 0.24); },
    *kom(o1) { const f1 = fram(o1.bx); byt(o1, f1, 'kom', 0.26); o1.bx.add = { lut: -0.06, nick: -0.1 }; yield* under(o1, 1.45); lugn(o1); byt(o1, f1, 'gard', 0.26); yield* under(o1, 0.2); },
    *kata(o1) { const X = o1.bx; X.studsM = 0; byt(o1, null, 'kata', 0.5); X.w = 5; X.add = { ner: 10, vrid: -0.12 * X.v, lut: -0.05 }; yield* under(o1, slump(2.1, 2.8)); lugn(o1); byt(o1, null, 'gard', 0.4); X.studsM = 1; yield* under(o1, 0.25); if (!X.traff && slump() < 0.7) yield* sparka(o1, 'hog'); },
  };
  // Fusket: famnen om säcken, kinden mot lädret, och vila. Ser någon det var det bara en paus mellan två slag.
  function* klinch(o1) {
    const X = o1.bx; const FU = G.fusk(); if (!FU.borjar(o1, 'sack')) return; lugn(o1); o1.minNu = 'smyg'; let sag = null; const l = folk.filter((x) => x !== o1);
    for (const x of l) { let sedd = 0; yield* under(o1, slump(0.55, 0.8), () => { X.blick = FU.snegla(o1)(x); if (FU.ser(x, o1)) sedd += dt(); }); if (sedd > 0.3) sag = x; }
    X.blick = null; if (X.traff || (sag && FU.X.tvinga !== 'sack')) { FU.avstar(o1); o1.minNu = 'allvar'; return; }
    // (på den sidan om säcken där ansiktet syns)
    const s = Math.cos(X.S.vr) * (MOT_EN.x - X.S.x) - Math.sin(X.S.vr) * (MOT_EN.z - X.S.z) > 0 ? 1 : -1; const ut = (v) => { const h = huvudet(o1); const w = X.S.vr + s * v; return V(h.x + 200 * Math.sin(w), h.y - 6, h.z + 200 * Math.cos(w)); };
    X.studsM = 0; X.med = false; X.Dn = 104; yield* under(o1, 0.3); byt(o1, null, 'haller', 0.4); yield* under(o1, 0.45, (u) => { X.haller = mjuk(u * 1.4 - 0.4); }); X.haller = 1;
    X.w = 4.5; X.Dn = 96; X.add = { lut: 0.1, sida: -0.1 * s, hx: 20 * s, sned: 0.26 * s, ner: 5 }; o1.minNu = 'pust'; const fr = nu(); const lang = slump(3, 4.2); let vt = 0; let v = 0.5; X.blick = ut(v);
    while (nu() - fr < lang && !FU.marks(o1)) { if (nu() - fr > 1.5) o1.minNu = 'smyg'; if (nu() > vt) { vt = nu() + slump(0.6, 1.1); v = v > 0.7 ? slump(0.35, 0.6) : slump(0.95, 1.25); } X.blick = ut(v); bild(o1); o1.flas *= Math.exp(-dt() * 0.12); yield; }
    const kom = FU.X.kom; X.w = kom ? 13 : 8; X.add = {}; X.haller = 0; byt(o1, null, 'gard', kom ? 0.2 : 0.4); X.Dn = null; X.blick = kom ? huvudet(kom) : null; if (kom) FU.gor(kom, 'nej', 0.4); yield* under(o1, kom ? 0.45 : 0.35);
    X.blick = null; X.studsM = 1; X.med = true; lugn(o1); if (kom) { for (let i = 0; i < 2 && !X.traff; i++) yield* sla(o1, fram(X), 'jab', { fort: 0.92 }); } FU.slutar(o1);
  }
  // Aj. Handen ner och skakas, ansiktet säger det, och så minns hen att det finns folk här.
  function* aj(o1, i) {
    const X = o1.bx; X.studsM = 0; byt(o1, i, 'ont', 0.22); o1.minNu = 'aj'; X.w = 8; X.add = { lut: 0.08, vrid: 0.25 * -sp(i), ner: 3 }; X.blick = 'ner';
    yield* under(o1, slump(0.7, 1)); X.blick = MOT_EN; o1.minNu = 'allvar'; X.add = {}; yield* under(o1, 0.5); X.blick = null; byt(o1, i, 'gard', 0.3); X.studsM = 1; yield* under(o1, 0.25);
  }

  // Hur långt runt säcken hen kan gå: från väggen till rakt från sidan. Dit bara när ingen är på väg till plattformen, för
  // då står hen i vägen.
  const inom = (fi) => kl(fi, M.fi - 0.22, folk.some((x) => x.bx !== o1bx() && (x.x < -190 || (x.mal && x.mal[0] < -190))) ? M.fi + 0.2 : M.fi + 0.52);
  const o1bx = () => (vem ? vem.bx : null);
  // Står i gard och flyttar sig runt säcken. (Kommer den tillbaka duckar den som såg det.)
  function* garde(o1, tid) {
    const X = o1.bx; lugn(o1); X.fi = inom(X.fi + slump(-0.2, 0.2)); X.D = X.st.D + slump(-4, 7); const fr = nu(); let sett = null;
    while (nu() - fr < tid && !X.traff) {
      const [om, fart] = mot(X.S); if (sett == null && om > 6 && fart > 55) { sett = slump() < (o1.k === 'dt' ? 0.6 : 0.35); if (sett) { X.w = 13; const at = slump() < 0.5 ? 1 : -1; X.add = { hx: 15 * at, sida: -0.24 * at, ner: 8, lut: -0.05 }; X.Dn = X.D + 10; yield* under(o1, 0.42); X.Dn = null; lugn(o1); if (!X.traff) { X.add = { nick: 0.16 }; yield* under(o1, 0.2); lugn(o1); } } }
      bild(o1); yield;
    }
  }

  // Bugar för säcken, med fötterna ihop och händerna längs sidorna.
  function* bugar(o1) {
    const X = o1.bx; X.par = 1; X.studsM = 0; byt(o1, null, 'rak', 0.4); lugn(o1); yield* under(o1, 0.5); X.w = 6; X.add = { lut: 0.62, hz: -12, nick: 0.2 }; X.blick = 'ner'; yield* under(o1, 0.85); X.add = {}; X.blick = null; yield* under(o1, 0.6); X.par = 0; X.studsM = 1; byt(o1, null, 'gard', 0.4); yield* under(o1, 0.35);
  }
  // Stannar säcken med båda handskarna och nickar: det var det.
  function* tackar(o1, brattom) {
    const X = o1.bx; lugn(o1); X.studsM = 0; X.med = false; X.Dn = 104; yield* under(o1, 0.2); byt(o1, null, 'haller', 0.38); yield* under(o1, 0.4, (u) => { X.haller = mjuk(u * 1.4 - 0.4); }); X.haller = 1; yield* under(o1, brattom ? 0.35 : 0.75);
    if (!brattom) { X.add = { nick: 0.2 }; yield* under(o1, 0.22); X.add = {}; yield* under(o1, 0.24); X.add = { nick: 0.14 }; yield* under(o1, 0.18); X.add = {}; }
    X.haller = 0; byt(o1, null, 'gard', 0.4); X.Dn = X.st.D; yield* under(o1, 0.3); X.med = false; X.Dn = null;
  }

  // Allt det andra: fler slag och sparkar, hur hen börjar och slutar, och hur rundan är upplagd (rum-gym-sack-mer.js)
  const MER = mer({ THREE, V, M, C, f, nu, dt, slump, sp, kl, lerp, mjuk, v, R, LG, SLAG, LAGE, SAKER, folk, MOT_EN, huvudet, smack, under, bild, sla, sparka, garde, byt, lugn, noll, sida, ytan, axeln, mot, stot, traffen, fram, bak, platsen, inom, beundrar, oberord, aj, bugar, tackar, snurra: (x) => { vridF = kl(vridF + x, -4.5, 4.5); lever = 12; }, vantar, tyngd: 981 });

  // det som inte görs två gånger i rad
  function valj(o1) { const X = o1.bx; if (X.tur && X.tur.length) return X.tur.shift(); const l = Object.entries(X.val).filter(([n, w]) => w && !X.forra.includes(n) && !(o1.flas > 0.75 && MER.TUNGA.has(n))); let r = slump(0, l.reduce((s, x) => s + x[1], 0)); for (const [n, w] of l) { r -= w; if (r <= 0) return n; } return 'nasa'; }

  // Händerna mot spiken, medan hen står vid väggen (u: hur nära, resten är hur hen står)
  function vidSpiken(o1) {
    const P = star(o1); P.a = [0, 1].map((i) => { const k = spiken(i); return { p: k.p, q: handQ(k.y, k.z), pole: sida(o1.vr, sp(i), 0.05, -0.3).normalize(), t: 'vila', led: NOLL }; });
    P.q.multiply(E(0.06, 0, 0)); o1.lag = null; return P;
  }
  // drar åt handskarna framför magen: den ena i taget
  function drarAt(o1, T) {
    const P = star(o1); const F = o1.F; P.a = [0, 1].map((i) => { const s = sp(i); const u = Math.max(0, Math.sin(T * 6 + i * Math.PI)); const y = V(-s * 0.55, 0.35, 0.7).normalize().applyQuaternion(P.q); return { p: torso(P, V(s * (23 + 3 * u), F.torso * 0.42 + 4 * u, F.depth + 19)), q: handQ(y, V(s * 0.4, 0.8, 0.1).applyQuaternion(P.q)), pole: sida(o1.vr, s, -0.6, -0.2).normalize(), t: 'vila', led: NOLL }; }); return P;
  }
  const HS = { x: MATT.handskar.x + 6, z: MATT.BAK + 80, vr: Math.PI - 0.12 };
  const PLATS = { x: M.x - Math.sin(M.fi) * 180, z: M.z - Math.cos(M.fi) * 180, vr: M.fi };
  const sikte = V(M.x, 200, M.z);

  // Hela rundan: handskarna, uppvärmningen, några ronder saker i en ny ordning varje gång, och handskarna tillbaka.
  function* boxar(o1, hart, mjukt = () => false) {
    let borjan = Infinity; const bryt = () => hart() || (nu() - borjan > 17 && mjukt());
    vem = o1; sist = o1; tvungen = null; forstT = nu();
    TU.mina(o1, 'allvar', ['ilska', 'halv', 'pressad', 0, 0]); TU.mina(o1, 'aj', ['oro', 'knip', 'pust', 0.25, 0]);
    if (o1.direkt) { Object.assign(o1, PLATS); tar(o1); o1.P = star(o1); o1.direkt = false; } else {
      const krok = V(KROK.x, KROK.y - 10, KROK.z);
      yield* ga(o1, [...vag(o1, 'handskar'), [HS.x, HS.z]], HS.vr, krok); o1.var = 'handskar'; if (bryt()) { vem = null; return; }
      o1.blick = krok; yield* blanda(o1, () => vidSpiken(o1), 0.85); tar(o1); o1.minNu = 'allvar';
      yield* hall(o1, () => vidSpiken(o1), (s) => s > 0.12); const fr = nu(); yield* blanda(o1, () => drarAt(o1, nu() - fr), 0.6); if (!bryt()) yield* hall(o1, () => drarAt(o1, nu() - fr), (s) => s > 0.7);
      o1.blick = null; if (!bryt()) { yield* ga(o1, [...vag(o1, 'sack'), [PLATS.x, PLATS.z]], PLATS.vr, sikte); }
    }
    if (!bryt()) {
      o1.var = 'sack'; borjan = nu(); const X = ny(o1); X.med = false; X.studsM = 0; o1.minNu = 'allvar';
      yield* blanda(o1, () => stallning(o1), 0.55); X.studsM = 1; X.med = true;
      let fu = G.fusk().nar(o1, 'sack', 6, 2, 5); X.bryt = bryt;
      // gor en sak, och sedan garden upp en stund. (paus: hur länge, som del av den vanliga)
      const gor = function* gor(namn, paus = 1) {
        if (X.traff) yield* knuffad(o1);
        if (fu && !--fu) { yield* klinch(o1); return; }
        const n = namn || valj(o1); X.forra = [n, ...X.forra].slice(0, 4); if (MER.SIKTAR.has(n)) yield* vantar(o1);
        if (!X.traff) yield* SAKER[n](o1);
        if (X.traff) yield* knuffad(o1);
        // (spelar stereon väntar hen in nästa slag i musiken, om det är nära)
        if (paus) { const tid = slump(...X.st.paus) * trog(o1) * paus * X.tempo; const k = G.musik().kvar(tid + 0.16); yield* garde(o1, k && k - tid < 0.75 ? k - 0.16 : tid); }
      };
      yield* MER.runda(o1, gor, bryt);
      if (X.traff) yield* knuffad(o1); X.bryt = null; noll(X);
      if (!hart()) yield* MER.slutar(o1); X.med = false; o1.minNu = 'bas'; o1.blick = null; const P1 = { x: X.S.x, z: X.S.z, vr: X.S.vr };
      o1.fs = X.fot.map((x) => { const dx = x.x - P1.x; const dz = x.z - P1.z; const c = Math.cos(P1.vr); const s = Math.sin(P1.vr); return [dx * c - dz * s, dx * s + dz * c, vinkel(P1.vr, x.vr)]; }); Object.assign(o1, P1); o1.tramp = null; o1.trampT = nu() + 9;
      yield* blanda(o1, () => star(o1), 0.55);
    }
    const krok = V(KROK.x, KROK.y - 10, KROK.z); yield* ga(o1, [...vag(o1, 'handskar'), [HS.x, HS.z]], HS.vr, krok); o1.var = 'handskar'; o1.blick = krok;
    yield* blanda(o1, () => vidSpiken(o1), 0.8); slapper(o1); vem = null; o1.minNu = 'bas';
    yield* hall(o1, () => vidSpiken(o1), (s) => s > 0.1); yield* blanda(o1, () => star(o1), 0.6); o1.blick = null;
  }

  // Har hen lust? Ibland: aldrig samma person två gånger i rad, och inte så att säcken aldrig får vara i fred.
  // (gymmet slumpar annars likadant vid varje besök, och då skulle det alltid dröja lika länge)
  let sist = null; let forstT = -1e9; let tvungen = null;
  function lust(o1) { if (tvungen) return !vem && tvungen === o1; return !vem && sist !== o1 && nu() - forstT > 115 && (stilla ? slump() : Math.random()) < 0.52; }

  // Det huvudet gör utöver blicken: nickar
  const huvud = (o1) => { const X = o1.bx; if (vem !== o1 || !X || o1.var !== 'sack') return null; const n = X.k.nick[0]; return Math.abs(n) < 0.002 ? null : E(n, 0, X.k.sned[0]); };
  // det som skymmer ljuset nära golvet
  function skugga(satt) { satt(axeln(M.y0 + 30), R * 0.94); }

  ner(); stall();
  return { finns: true, lust, boxar, steg, stall, skugga, huvud, ny, stallning, SAKER, MER, LAGE, klinch, sla, sparka, stot, C, a, f, p, M, tar, slapper, bugar, tackar, knuffad, beundrar, garde, get vem() { return vem; }, satt: (o1) => { vem = o1; }, tvinga(o1) { tvungen = o1; } };
}
