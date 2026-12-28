// Gymmet AK Tretton: bakom porten bredvid affären på fasaden (rum-fasad.js) lyfter gänget skrot. Ett klick på porten
// och man går in (gymmet i rum.js); Tillbaka, Esc och bakåt går ut på gatan igen.
//
// Det gör man här:
//   krittavlan   Skulden. Varje fel på kupongen kostar tio armhävningar, räknat ur säsongens omgångar
//                (data/tippare.json) från och med START. Ett tryck på en rad och den personen går till mattan och gör
//                tio i lugn takt, så att man kan göra dem samtidigt; klockan räknar, och efteråt stryks ett streck på
//                tavlan, hos alla (worker/skulden.mjs). Ett tryck till medan det pågår avbryter, och ett tryck
//                på de strukna strecken tar tillbaka ett.
//   klockan      vilan mellan seten: 1:30 räknas ner efter ett tryck, och piper.
//   bandspelaren samma radio som i affären (rum-radio.js).
//
// Gänget tränar av sig självt och går mellan redskapen: en ligger i bänkpressen, en står på pallen bakom och passar
// (händerna följer stången, och tar i när den sista fastnar), den tredje lyfter för sig själv. Efter varje set byter de:
// den som pressade går runt och passar nästa, den som passade går och lyfter, och den tredje lägger sig på bänken. Var
// och en har sitt eget liv (liv, en generator som ger en ställning i taget), så att det går att avbryta: ropas någon
// till mattan lägger hen först tillbaka stången, och de andra två fortsätter.
//
// En ställning (varld) är i rummets egna axlar: höften, bålen, huvudet, fötterna, knäna och händerna, och benen och
// armarna räknas ut därifrån (ik). Då går vilka två ställningar som helst att blanda (blanda), och ingen hoppar när hen
// byter från en sak till en annan. Ett steg i taget flyttas fötterna (blanda, ga): den som står på golvet glider inte.
// Huvudena är stora och armarna korta, så armarna är ARMAR gånger längre än i affären: annars når ingen stången.
//
// Duken och figurbyggaren är gängets egna (verkstad i rum-3d.js): en WebGL till hade tagit för mycket minne i telefonen.

import { lokal } from './rum-gym-lokal.js';

const DEG = Math.PI / 180;
const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (x) => { const t = kl(x); return t * t * (3 - 2 * t); };
const lerp = (a, b, s) => a + (b - a) * s;
const KEYS = ['DL', 'DT', 'DJ'];

// ---------- skulden ----------

// Skulden räknas från och med den här omgången (den senaste som var spelad när gymmet öppnade).
export const START = '2026-12-26';
const KVAR = 'rum-gym-kvar';

// rounds: säsongens omgångar; gjort: { omgång: { DL: tior … } } → { id: senaste omgången, DL: { kvar, gjort } … } i
// tior. gjort: det som är gjort sedan den senaste omgången (det som står struket på tavlan).
export function skulden(rounds, gjort = {}) {
  const l = (rounds || []).filter((r) => String(r.id || '').slice(0, 10) >= START && (r.matches || []).length && r.matches.every((m) => m.res))
    .sort((a, b) => String(b.to || b.from).localeCompare(String(a.to || a.from)));
  const ut = { id: l.length ? l[0].id : null };
  for (const k of KEYS) {
    let fel = 0;
    for (const r of l) for (const m of r.matches) { const s = m.tips && m.tips[k]; if (s && !String(s).includes(m.res)) fel++; }
    const alla = Object.values(gjort).reduce((s, g) => s + (Number(g && g[k]) || 0), 0);
    ut[k] = { kvar: Math.max(0, fel - alla), gjort: Math.max(0, Number(ut.id && gjort[ut.id] && gjort[ut.id][k]) || 0) };
  }
  return ut;
}

// Tjänsten som minns vad var och en har gjort (GET och POST /skuld, worker/skulden.mjs). Går det inte att spara (utan
// nät) ligger det kvar här och skickas nästa gång.
export function tjanst(adress) {
  const las = () => { try { return JSON.parse(localStorage.getItem(KVAR) || '[]'); } catch { return []; } };
  const skriv = (l) => { try { if (l.length) localStorage.setItem(KVAR, JSON.stringify(l)); else localStorage.removeItem(KVAR); } catch { /* utan */ } };
  const med = (gjort, l) => { const ut = JSON.parse(JSON.stringify(gjort || {})); for (const x of l) { const g = (ut[x.id] = ut[x.id] || {}); g[x.vem] = Math.max(0, (g[x.vem] || 0) + x.steg); } return ut; };
  let id = null; let gjort = {}; let skickar = null;
  async function skicka() {
    for (let l = las(); l.length && adress; l = las()) {
      const r = await fetch(adress, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(l[0]) });
      // (bara det som tjänsten inte kan läsa, 400, kastas; annars ligger det kvar till nästa gång)
      if (!r.ok && r.status !== 400) throw new Error(String(r.status));
      if (r.ok) gjort = (await r.json()).omg || {};
      skriv(las().slice(1));
    }
  }
  const tom = () => (skickar = skickar || skicka().catch(() => {}).finally(() => { skickar = null; }));
  return {
    async data() {
      const [s] = await Promise.all([
        fetch('data/tippare.json', { cache: 'no-cache' }).then((r) => r.json()),
        tom().then(() => (adress ? fetch(adress, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) gjort = d.omg || {}; }) : null)).catch(() => {}),
      ]);
      id = skulden(s.rounds).id;
      return { rounds: s.rounds, gjort: med(gjort, las()) };
    },
    spara(vem, steg) {
      if (!id) return;
      skriv([...las(), { id, vem, steg, n: Math.random().toString(36).slice(2) + Date.now().toString(36) }]);
      tom();
    },
  };
}

// ---------- var allt står ----------

// I cm, med golvet i y = 0 och z mot en. bank: i sina egna axlar (fötterna åt +z). vag: vägarna mellan redskapen, så att
// de går runt sakerna och inte genom varandra: ut från platsen, och vidare till nästa.
export const MATTEN = {
  dator: {
    TAK: 560, BAK: -330, SB: 760, namn: { x: -446, y: 432, fs: 56 }, fonster: { x: 560, y: 452, s: 1 },
    bank: { x: 336, z: -14, vr: -0.42, y: 44, fram: 62, bak: -58, stolpe: 84, krok: { y: 142, z: -66 }, pall: 16, pass: -196 },
    platt: { x: -420, z: 40, w: 400, d: 230, h: 7 }, tredje: { x: -420, z: 62, vr: 0.32 },
    matta: { x: 0, z: 196, w: 170, d: 250 },
    ribbstol: -648, hylla: 0, lutade: [[176, 20], [586, 10], [640, 15]], sack: { x: 700, z: 40, y0: 120, y1: 330 },
    hink: { x: 660, z: -240 }, affisch: { x: 662, y: 300 }, lapp: { x: 512, y: 226 },
    tavla: { x: 0, y: 370, w: 352, h: 288 }, klocka: { x: 268, y: 440, s: 1 }, band: { x: 0, y: 118, z: -296 },
    kamera: { fov: 27, p: [0, 270, 1500], m: [0, 232, 0] }, ljus: { p: [40, 900, 380], m: [0, 0, -30], styrka: 4.4, vinkel: 47 },
    // vägarna mellan redskapen (vagen): höger om bänken till pallen, vänster om den därifrån, från pallen till mattan (hit)
    // och bakom allt till den tredje platsen (fran), och fram därifrån; från mattan till bänken, och bredvid mattan.
    // vila: där man väntar.
    vag: {
      runt: [[470, 112], [522, 10], [548, -92], [512, -204]], vanster: [[262, -232], [186, -130], [190, 0]], hit: [[262, -240], [80, -206], [-84, -40]], fran: [[262, -240], [90, -222], [-150, -190], [-340, -120]],
      fram: [[-310, -76], [-120, -64], [130, 40]], framfor: [[140, 84]], bredvid: [[-310, -78], [-170, -56]],
    },
    vila: [{ x: 556, z: 172, vr: -0.75 }, { x: 206, z: 226, vr: 0.3 }],
  },
  tel: {
    TAK: 800, BAK: -330, SB: 520, namn: null, fonster: { x: 170, y: 660, s: 0.72 },
    bank: { x: 72, z: -80, vr: -0.16, y: 44, fram: 62, bak: -58, stolpe: 80, krok: { y: 142, z: -66 }, pall: 16, pass: -190 },
    platt: null, tredje: { x: -146, z: 10, vr: 0.3 },
    matta: { x: 0, z: 268, w: 170, d: 250 },
    lutade: [[-110, 20]], hink: { x: -236, z: -292 }, sack: null,
    tavla: { x: -84, y: 580, w: 330, h: 270 }, klocka: { x: 172, y: 545, s: 0.96 }, band: { x: 172, y: 372, z: -300, hylla: true },
    kamera: { fov: 34, p: [0, 470, 1540], m: [0, 325, -40] }, ljus: { p: [40, 980, 420], m: [0, 0, -20], styrka: 4.8, vinkel: 32 },
    vag: {
      runt: [[214, 28], [236, -70], [232, -190], [176, -272]], vanster: [[-16, -262], [-70, -190], [-72, -40]], hit: [[-16, -262], [-72, -190], [-78, -40]], fran: [[-50, -278], [-180, -220], [-226, -90]],
      fram: [[-112, 70], [-24, 62]], framfor: [[104, 130]], bredvid: [],
    },
    vila: [{ x: 214, z: 96, vr: -0.6 }, { x: -196, z: 150, vr: 0.5 }],
  },
};

// Kläderna: linnen med klubbens tretton, lyftbälte, pannband, svettband och DJ:s overallsbyxor.
const KLADER = (OV) => ({
  dl: { D: {}, linne: true, troja: '#8f2430', tryck: ['13', '#f0e6cc', 170], balte: true, svett: '#f0ece0', shorts: '#23262c', strumpa: 22, kamp: 'knip' },
  dt: { D: {}, troja: '#c9c4b2', tryck: ['AKT', '#26324f', 120], band: '#c8313a', svett: '#c8313a', shorts: '#2b3448', strumpa: 24, kamp: 'knip' },
  dj: { D: { ben: 'lang', prassel: true, byxa: [OV.dj[0].c[0], OV.dj[0].c[3]] }, linne: true, troja: '#e9e4d6', tryck: ['13', '#1a5cab', 160], svett: '#1a5cab', kamp: 'bit' },
});
const ARMAR = 1.2;
const BENEN = 1.09; // låret och underbenet ihop, i F.legs

// o: { v: verkstaden, el, duk, calm, frys: tid eller null, takt(), data(): Promise<{ rounds, gjort }>, spara(vem, steg),
//      radio: { pa(), tryck() } }
export async function gym(o) {
  const { v, el, duk } = o;
  const { THREE, r, LATT, tex, knit, denim } = v;
  const TEL = innerHeight > innerWidth;
  const MATT = TEL ? MATTEN.tel : MATTEN.dator;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Qn = () => new THREE.Quaternion();
  const UPP = V(0, 1, 0);
  const delade = v.delade();
  await Promise.all(['700 40px Caveat', '40px Anton', '40px "Alfa Slab One"', '40px Skrivmaskin', '40px VT323'].map((f) => document.fonts.load(f).catch(() => {})));
  const L = await lokal(v, { TEL, MATT });
  const { scen, ror, kast } = L;

  // ---------- ansiktena när det tar emot ----------

  // Sammanbitna tänder, hopknipna eller uppspärrade ögon, svett och röda kinder, ritat på en kopia av ansiktet.
  function kampa(k, oga) {
    const kopia = (t) => {
      const d = document.createElement('canvas'); d.width = t.image.width; d.height = t.image.height;
      const g = d.getContext('2d'); g.drawImage(t.image, 0, 0); g.setTransform(d.width / 160, 0, 0, d.height / 180, d.width / 2, (100 * d.height) / 180); g.lineCap = g.lineJoin = 'round';
      const n = new THREE.CanvasTexture(d); n.colorSpace = THREE.SRGBColorSpace; n.anisotropy = 4; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.offset.copy(t.offset); n.repeat.copy(t.repeat);
      kast.push(n);
      return [n, g];
    };
    const mun = (g, y, w, h) => {
      const form = () => { g.beginPath(); g.moveTo(-w, y - h * 0.32); g.quadraticCurveTo(0, y - h * 0.72, w, y - h * 0.32); g.quadraticCurveTo(w * 1.12, y + h * 0.1, w * 0.92, y + h * 0.5); g.quadraticCurveTo(0, y + h * 0.36, -w * 0.92, y + h * 0.5); g.quadraticCurveTo(-w * 1.12, y + h * 0.1, -w, y - h * 0.32); g.closePath(); };
      form(); g.fillStyle = '#f4eee2'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(90,60,50,.55)'; g.lineWidth = 1;
      for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * w * 0.235, y - h); g.lineTo(i * w * 0.225, y + h); g.stroke(); }
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w * 1.2, y + h * 0.08); g.quadraticCurveTo(0, y - h * 0.14, w * 1.2, y + h * 0.08); g.stroke(); g.restore();
      form(); g.strokeStyle = '#5a1f1a'; g.lineWidth = 2.6; g.stroke();
    };
    const [t, g] = kopia(tex[k]);
    g.clearRect(-41, -31, 82, 42);
    const bryn = { dj: '#24160e', dt: '#6b442c', dl: '#8a6242' }[k]; const lin = k === 'dj' ? '#24160f' : '#3a2418'; const ry = '#a86a52';
    for (const q of [-1, 1]) {
      g.strokeStyle = bryn; g.lineWidth = k === 'dj' ? 7 : 5; g.beginPath(); g.moveTo(q * 9, -12.5); g.quadraticCurveTo(q * 21, -21, q * 35, -20.5); g.stroke();
      if (oga === 'knip') {
        g.strokeStyle = lin; g.lineWidth = 3.4; g.beginPath(); g.moveTo(q * 33, -7); g.quadraticCurveTo(q * 22, -3.4, q * 12, -1.5); g.quadraticCurveTo(q * 22, 0.5, q * 32, 4.5); g.stroke();
        g.strokeStyle = ry; g.globalAlpha = 0.55; g.lineWidth = 1.5; for (const [a, d] of [[-8, -5], [-1, 0], [5, 5]]) { g.beginPath(); g.moveTo(q * 36, a); g.lineTo(q * 43, a + d * 0.8); g.stroke(); } g.globalAlpha = 1;
      } else {
        g.save(); g.beginPath(); g.moveTo(q * 11, -2); g.quadraticCurveTo(q * 20, -10, q * 34, -6.5); g.quadraticCurveTo(q * 24, 3.5, q * 11, -2); g.closePath(); g.fillStyle = '#f7f1ea'; g.fill(); g.clip();
        for (const [c, x, y, rr] of [[k === 'dj' ? '#5a3a24' : '#6f8ea8', 0.6, -3.4, 5.4], ['#140e0c', 0.6, -3.4, 2.7], ['#ffffff', -1.4, -5.4, 1.4]]) { g.fillStyle = c; g.beginPath(); g.arc(q * 21.5 + x, y, rr, 0, 7); g.fill(); }
        g.restore(); g.strokeStyle = lin; g.lineWidth = 3.1; g.beginPath(); g.moveTo(q * 10, -2.4); g.quadraticCurveTo(q * 20, -11, q * 35, -7); g.stroke();
      }
    }
    g.strokeStyle = ry; g.globalAlpha = 0.6; g.lineWidth = 1.7; for (const x of [-2.6, 2.6]) { g.beginPath(); g.moveTo(x, -20); g.lineTo(x * 0.8, -11); g.stroke(); } g.globalAlpha = 1;
    for (const q of [-1, 1]) { const gr = g.createRadialGradient(q * 32, 17, 0, q * 32, 17, 17); gr.addColorStop(0, 'rgba(214,66,48,.42)'); gr.addColorStop(1, 'rgba(214,66,48,0)'); g.fillStyle = gr; g.fillRect(q * 32 - 17, 0, 34, 34); }
    if (k === 'dl') { g.clearRect(-30, 31.5, 62, 26); g.clearRect(10, 22, 22, 12); g.clearRect(-30, 25, 18, 10); mun(g, 43, 23, 19); } else if (k === 'dt') mun(g, 46, 27.5, 32);
    for (const [x, y, z] of [[-38, -34, 1.1], [30, -40, 1.3], [-14, -46, 0.9], [44, -10, 0.9]]) { g.fillStyle = 'rgba(214,236,248,.9)'; g.beginPath(); g.moveTo(x, y - 5 * z); g.quadraticCurveTo(x + 3.4 * z, y, x, y + 2.6 * z); g.quadraticCurveTo(x - 3.4 * z, y, x, y - 5 * z); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 0.7 * z, y + 0.3, 0.8 * z, 0, 7); g.fill(); }
    let sk = null;
    if (k === 'dj' && tex.dj_skagg) { const [s, q] = kopia(tex.dj_skagg); mun(q, 44, 19, 17); sk = s; }
    return { bas: t, skagg: sk };
  }

  // ---------- vi tre ----------

  const nat = (g, m, p) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };
  const KL = KLADER(v.OVERALLER);
  function figur(i) {
    const F0 = v.sitt(v.FIGS[i], v.PLATSER[i]);
    const F = { ...F0, a: F0.a * ARMAR, b: F0.b * ARMAR, x: 0, z: 0, turn: 0, halsduk: null };
    const k = F.key; const kla = KL[k]; const c = v.CHARS[k];
    const g = v.bygg(F, { n: 0, ben: 'kort', glas: false, ...kla.D });
    // bara kroppen: inte barstolen, benen som dinglar, flaskorna och kupongerna
    const spar = new Set([g.torso]);
    for (const A of g.arms) for (const x of [A.up, A.lo, A.sleeve, A.cuff, A.loS]) if (x) spar.add(x);
    for (const f of g.feet) f.parent.remove(f);
    for (const x of [...g.fig.children]) if (!spar.has(x)) g.fig.remove(x);
    g.earPen.visible = false;
    g.fig.position.set(0, 0, 0); g.fig.rotation.set(0, 0, 0);
    const p = { F, k, vem: k.toUpperCase(), g, kla, fas: i * 2.1 + 0.7, c };
    if (kla.linne) for (const A of g.arms) { A.sleeve.visible = false; A.cuff.visible = false; A.axel = nat(new THREE.SphereGeometry(F.arm * 1.12, 20, 14), g.hud, g.fig); }
    if (kla.troja) g.chest.children[0].material = v.mat(kla.troja, { bumpMap: knit, bumpScale: 0.6 }, 'tyg');
    if (kla.tryck) {
      const T = F.torso;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(F.w * 1.012, F.w * 0.965, T * 0.42, 40, 1, true, -0.62, 1.24), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, map: v.canvasTex(512, 256, (x, W) => { x.fillStyle = kla.tryck[1]; x.textAlign = 'center'; x.font = `${kla.tryck[2]}px "Alfa Slab One"`; x.fillText(kla.tryck[0], W / 2, 168); }) }));
      m.position.y = T * 0.62; m.scale.z = (F.depth / F.w) * 1.02; m.receiveShadow = true; g.chest.add(m);
    }
    if (kla.balte) {
      const b = nat(new THREE.CylinderGeometry(F.w * 0.93, F.w * 0.9, 24, 48, 1, true), L.M('#6b4222', { roughness: 0.5, side: THREE.DoubleSide }), g.chest); b.position.y = 13; b.scale.z = (F.depth / F.w) * 1.06;
      const s = nat(new v.RoundedBoxGeometry(17, 19, 4, 3, 2), L.krom, g.chest); s.position.set(0, 13, F.depth * 0.97 + 2); s.castShadow = false;
    }
    if (kla.band) { const P = F.head; const b = nat(new THREE.TorusGeometry(1, 0.075, 12, 56), v.mat(kla.band, { bumpMap: knit, bumpScale: 1, roughness: 0.95 }), g.hc); b.rotation.x = Math.PI / 2 - 0.14; b.scale.set(P.rx * 0.99, P.rz, 92); b.position.y = P.ry * 0.47; }
    // benen att gå och lyfta med
    const lang = kla.D.ben === 'lang';
    p.th = F.legs * 0.58; p.sh = F.legs * (BENEN - 0.58);
    const tyg = lang ? v.mat(kla.D.byxa[0], { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }, 'tyg') : v.mat(kla.shorts, { bumpMap: c.pants === 'jeans' ? denim : knit, bumpScale: 0.7, side: THREE.DoubleSide }, 'tyg');
    g.torso.children[0].material = tyg;
    p.ben = [-1, 1].map((s, j) => {
      const B = { s, lar: v.rod(p.th, F.leg * (lang ? 1.28 : 1.12), lang ? tyg : g.hud, g.fig), vad: v.rod(p.sh, F.leg * (lang ? 1.25 : 1.02), lang ? tyg : g.hud, g.fig), fot: g.feet[j] };
      if (!lang) { B.kort = nat(new THREE.CylinderGeometry(F.leg * 1.62, F.leg * 1.42, p.th * 0.74, 28, 1, true), tyg, g.fig); B.str = nat(new THREE.CylinderGeometry(F.leg * 1.12, F.leg * 1.12, kla.strumpa, 24), v.mat('#ece8dc', { roughness: 0.9 }), g.fig); }
      g.fig.add(B.fot);
      return B;
    });
    // händerna: ett grepp och en öppen hand per arm, och svettbanden
    p.arm = g.arms.map((A) => {
      const H = { grepp: v.hand('grepp', F.arm, g.hud, g.fig, 3.2), vila: v.hand('vila', F.arm, g.hud, g.fig) };
      return { A, H, svett: nat(new THREE.CylinderGeometry(F.arm * 1.12, F.arm * 1.12, 11, 20), v.mat(kla.svett, { roughness: 0.95, bumpMap: knit }), g.fig), sak: null };
    });
    g.ben = p.ben; g.armar = p.arm;
    v.klar(g);
    scen.add(g.fig);
    const kf = kampa(k, kla.kamp);
    const sk = tex.dj_skagg;
    p.min = { bas: { bas: tex[k], blund: tex[`${k}_blund`], skagg: sk }, kamp: { ...kf, skagg: kf.skagg || sk }, skratt: { bas: tex[`${k}_skratt`] || tex[k], skagg: tex.dj_skagg_skratt || sk } };
    p.ans = { nu: p.min.bas, fran: p.min.bas, f: 1 };
    p.len = (F.a + F.b) * 0.975;
    p.steg = F.legs * 0.55 + 16; p.takt = 1.95 * Math.sqrt(74 / F.legs);
    p.hoft = 13 + F.legs * BENEN * 0.985;
    p.senast = [0, 1, 2][i]; p.flas = 0; p.by = 0; p.bp = 0; p.bw = 0; p.vy = 0; p.vp = 0; p.blick = null;
    return p;
  }
  const folk = [];
  for (const i of [0, 1, 2]) { folk.push(figur(i)); if (o.andas) await o.andas(); }
  const [DL, DT, DJ] = folk;

  // ---------- ställningarna ----------

  let t = 0;
  let dt = 0;
  let fro = 7919;
  const slump = (a = 0, b = 1) => { fro = (fro * 16807) % 2147483647; return a + (b - a) * (fro / 2147483647); };
  const B = MATT.bank;
  const TR = { ...MATT.tredje, vem: null };
  const lokalt = (S, x, z) => [S.x + x * Math.cos(S.vr) + z * Math.sin(S.vr), S.z - x * Math.sin(S.vr) + z * Math.cos(S.vr)];
  // golvets höjd: pallen, plattformen och mattan
  function golv(x, z) {
    const dx = x - B.x; const dz = z - B.z; const bx = dx * Math.cos(B.vr) - dz * Math.sin(B.vr); const bz = dx * Math.sin(B.vr) + dz * Math.cos(B.vr);
    if (Math.abs(bx) < 62 && Math.abs(bz - B.pass) < 28) return B.pall;
    const p = MATT.platt; if (p && Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2) return p.h;
    const m = MATT.matta; if (Math.abs(x - m.x) < m.w / 2 && z < m.z + m.d * 0.22 && z > m.z - m.d * 0.78) return 4;
    return 0;
  }
  const E = (x, y, z, ord = 'XYZ') => Qn().setFromEuler(new THREE.Euler(x, y, z, ord));
  function handQ(y, z) {
    const Y = y.clone().normalize(); const Z = z.clone().addScaledVector(Y, -z.dot(Y)).normalize();
    return Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(Y, Z), Y, Z));
  }
  const GOLV_Y = 44; // stångens höjd när skivorna står i golvet
  // En ställning i platsens axlar (S: x, z, vr och golvets y) → rummets.
  //   hoft [y, z], hx, lut (framåt), vrid, sida; rygg: hur mycket höften följer bålen (1: ligger); huvud [ner, åt sidan, lutat]
  //   fot [[x, z, vinkel, lyft, tå]], kna: åt vilket håll; armar [{ p, y, z, pole, hand }] (grepp: z tas mot axeln)
  function varld(p, S, F) {
    const Y = E(0, S.vr, 0);
    const G = S.y || 0;
    const w = (a) => a.clone().applyQuaternion(Y).add(V(S.x, G, S.z));
    const d = (a) => a.clone().applyQuaternion(Y);
    const ql = E(p.lut || 0, p.vrid || 0, p.sida || 0);
    const ry = p.rygg == null ? 0.35 : p.rygg;
    const h = V(p.hx || 0, p.hoft[0], p.hoft[1]);
    return {
      h: w(h), q: Y.clone().multiply(ql), qb: Y.clone().multiply(E((p.lut || 0) * ry, p.vrid || 0, (p.sida || 0) * ry)), hu: E(...(p.huvud || [0, 0, 0]), 'YXZ'),
      f: p.fot.map((f) => ({ p: w(V(f[0], 13 + (f[3] || 0), f[1])), q: Y.clone().multiply(E(f[4] || 0, f[2] || 0, 0, 'YXZ')) })),
      kn: (p.kna || [V(-0.45, 0.1, 1), V(0.45, 0.1, 1)]).map(d),
      a: p.armar.map((a, i) => {
        let z = a.z;
        if (!z) z = V((i ? 1 : -1) * F.w * 0.88, F.torso - 10, 0).applyQuaternion(ql).add(h).sub(a.p);
        return { p: w(a.p), q: Y.clone().multiply(handQ(a.y, z)), pole: d(a.pole), t: a.hand || 'grepp' };
      }),
    };
  }
  // en punkt i bålens axlar → platsens
  const ur = (p, x, y, z) => V(x, y, z).applyQuaternion(E(p.lut || 0, p.vrid || 0, p.sida || 0)).add(V(p.hx || 0, p.hoft[0] + 3, p.hoft[1]));

  const kopia = (P) => ({ h: P.h.clone(), q: P.q.clone(), qb: P.qb.clone(), hu: P.hu.clone(), f: P.f.map((f) => ({ p: f.p.clone(), q: f.q.clone() })), kn: P.kn.map((x) => x.clone()), a: P.a.map((a) => ({ p: a.p.clone(), q: a.q.clone(), pole: a.pole.clone(), t: a.t })) });
  // Från ställning A till M (s 0–1). Fötterna flyttas en i taget, i en båge (j0 först).
  function mix(A, M, s, j0 = 0) {
    const P = kopia(A);
    P.h.lerp(M.h, s); P.q.slerp(M.q, s); P.qb.slerp(M.qb, s); P.hu.slerp(M.hu, s);
    const lang = A.f.map((f, j) => f.p.distanceTo(M.f[j].p));
    P.f.forEach((f, j) => {
      const w = lang[j] < 2 ? s : mjuk(j === j0 ? s / 0.56 : (s - 0.44) / 0.56);
      f.p.lerp(M.f[j].p, w); f.q.slerp(M.f[j].q, w);
      if (lang[j] >= 2) f.p.y += Math.min(12, lang[j] * 0.28) * Math.sin(Math.PI * w);
      P.kn[j].lerp(M.kn[j], s);
    });
    P.a.forEach((a, i) => { const b = M.a[i]; a.p.lerp(b.p, s); a.q.slerp(b.q, s); a.pole.lerp(b.pole, s); a.t = s < 0.5 ? a.t : b.t; });
    return P;
  }

  const sp = (i) => (i ? 1 : -1);
  const HANG = (p, F) => [0, 1].map((i) => ({ hand: 'vila', p: ur(p, sp(i) * (F.w + 9), F.torso - 10 - (F.a + F.b) * 0.93, 7), y: V(0, -1, 0.14), z: V(sp(i), 0, -0.15), pole: V(sp(i) * 0.35, 0, -1) }));
  const HOFT = (p, F) => [0, 1].map((i) => ({ hand: 'vila', p: ur(p, sp(i) * F.w * 1.03, 10, F.depth * 0.62), y: V(-sp(i) * 0.75, -0.4, 0.3), z: V(sp(i) * 0.4, 0.3, 0.8), pole: V(sp(i), 0, -0.5) }));
  // en hand på höften och en näve som peppar (u 0–1)
  const PEPP = (p, F, u) => { const a = HOFT(p, F); a[0] = { p: ur(p, -F.w * 0.82, F.torso * 0.62 + 16 * u, F.depth + 24 + 6 * u), y: V(1, 0.2, 0), pole: V(-0.8, -1, 0) }; return a; };
  // händerna ihop och isär (u 1 = isär)
  const APPLAD = (p, F, u) => [0, 1].map((i) => ({ hand: 'vila', p: ur(p, sp(i) * (4 + 17 * u), F.torso * 0.5, F.depth + 30), y: V(-sp(i) * 0.12, 0.75, 0.65), z: V(sp(i), 0.1 * sp(i), 0), pole: V(sp(i), -0.7, -0.1) }));

  // Står: andas, byter tyngd. arm: HANG, HOFT … S: var (annars där hen är)
  function star(o1, arm = HANG, u = 0, S = o1) {
    const F = o1.F; const a = Math.sin(t * (1.5 + o1.flas * 2.2) + o1.fas); const w = Math.sin(t * 0.37 + o1.fas * 2) + 0.4 * Math.sin(t * 0.83 + o1.fas);
    const p = { hoft: [o1.hoft - 0.6 - 0.5 * Math.abs(w), 0], hx: 1.8 * w, lut: 0.03 + 0.012 * a + o1.flas * (0.1 + 0.03 * a), sida: 0.012 * w, huvud: [0.02 - 0.015 * a, 0, 0.02 * w], fot: [[-F.w * 0.42, 0, -0.2], [F.w * 0.42, 0, 0.2]] };
    p.armar = arm(p, F, u);
    return varld(p, { x: S.x, z: S.z, vr: S.vr, y: golv(S.x, S.z) }, F);
  }
  // Böjer sig ner med raka armar till höjden y och djupet z i platsens axlar (u: hur upprätt ryggen är, 0–1); höften
  // hamnar där händerna når.
  function boj(o1, y, z, u, g) {
    const F = o1.F; const T = F.torso - 10;
    const ner = Math.sqrt(Math.max(1, o1.len ** 2 - (g - F.w * 0.88) ** 2));
    const lut0 = Math.acos(kl((Math.min(y, GOLV_Y) + ner - 16 - F.legs * 0.62) / T, Math.cos(1.25), 0.98));
    const lut = lerp(lut0, 0.02, u); const hy = Math.min(o1.hoft, y + ner - 3 - Math.cos(lut) * T);
    return { hoft: [hy, z - 3 - Math.sin(lut) * T], lut, huvud: [-lut * 0.86, 0, 0], kna: [V(-0.5, 0, 1), V(0.5, 0, 1)] };
  }
  // Marklyft: u 0 = stången på golvet, 1 = uppe. Stången går rakt upp i z = 0.
  function lyftHojd(o1, u) { const F = o1.F; const topp = o1.hoft + 3 + F.torso - 10 - o1.len + 2; return lerp(GOLV_Y, Math.max(GOLV_Y + 22, topp), u); }
  function marklyft(o1, u, skak = 0) {
    const F = o1.F; const y = lyftHojd(o1, u) + skak; const g = F.w * 1.04;
    const p = boj(o1, y, -4, u, g);
    p.fot = [[-F.w * 0.5, -15, -0.3], [F.w * 0.5, -15, 0.3]];
    p.armar = [0, 1].map((i) => ({ p: V(sp(i) * g, y, 0), y: V(1, 0, 0), pole: V(sp(i), 0, -0.5) }));
    return varld(p, { ...TR, y: golv(TR.x, TR.z) }, F);
  }
  // Hantlarna (i telefonen): från golvet, och en arm i taget upp till axeln (u0, u1)
  const HX = (F) => F.w * 1.18;
  function plocka(o1) {
    const F = o1.F; const p = boj(o1, 15, 6, 0.05, HX(F));
    p.fot = [[-F.w * 0.5, -15, -0.3], [F.w * 0.5, -15, 0.3]];
    p.armar = [0, 1].map((i) => ({ p: V(sp(i) * HX(F), 15, 6), y: V(0, 0, 1), pole: V(sp(i), 0, -0.5) }));
    return varld(p, { ...TR, y: 0 }, F);
  }
  function hantlar(o1, u) {
    const F = o1.F; const m = Math.max(...u);
    const p = { hoft: [o1.hoft - 1, -15], lut: 0.05 - 0.07 * m, sida: 0.03 * (u[1] - u[0]), huvud: [0.04, 0, 0], fot: [[-F.w * 0.5, -15, -0.3], [F.w * 0.5, -15, 0.3]] };
    p.armar = [0, 1].map((i) => {
      const a = lerp(-1.42, 0.95, mjuk(u[i]));
      const e = ur(p, sp(i) * (F.w + 7), F.torso - 10 - F.a * 0.97, 2);
      return { p: e.add(V(-sp(i) * 5 * u[i], Math.sin(a), Math.cos(a)).multiply(V(1, F.b + 6, F.b + 6))), y: V(1, 0, 0.35 * sp(i) * (1 - u[i])), pole: V(sp(i) * 0.3, -0.6, -1) };
    });
    return varld(p, { ...TR, y: 0 }, F);
  }

  // Bänken: sitter på fotändan, ligger, och händerna på stången. St: stången i bänkens axlar.
  const St = { y: B.krok.y, z: B.krok.z, snett: 0 };
  const GREPP = 62; const PGREPP = 30; const AXEL = -30;
  // (huvudet på bänken, en bit upp: ansiktet ska synas mellan armarna)
  const NICK = 0.46;
  const ligg = (F) => B.y + F.depth * 0.84;
  function sitter(o1) {
    const F = o1.F; const a = Math.sin(t * (1.5 + o1.flas * 2.2) + o1.fas);
    const p = { hoft: [B.y + 12, B.fram - 14], lut: 0.12 + o1.flas * (0.2 + 0.04 * a), huvud: [0.05 - 0.02 * a, 0, 0], fot: [[-F.w * 0.4 - 12, B.fram + 24, -0.3], [F.w * 0.4 + 12, B.fram + 24, 0.3]], kna: [V(-0.5, 0.6, 1), V(0.5, 0.6, 1)] };
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * (F.w * 0.4 + 6), B.y + 34, B.fram + 12), y: V(-sp(i) * 0.3, -0.35, 1), z: V(0, 1, 0.3), pole: V(sp(i), 0, -0.4) }));
    return varld(p, { ...B, y: 0 }, F);
  }
  function ligger(o1, { stang = false, nick = NICK } = {}) {
    const F = o1.F; const a = Math.sin(t * (1.5 + o1.flas * 2.2) + o1.fas); const z = AXEL + F.torso - 10;
    const p = { hoft: [ligg(F) - 3 + 0.5 * a, z], lut: -Math.PI / 2 + 0.04, rygg: 1, huvud: [nick, 0, 0], fot: [[-F.w * 0.4 - 15, z + 20, -0.35], [F.w * 0.4 + 15, z + 20, 0.35]], kna: [V(-0.4, 1, 0.5), V(0.4, 1, 0.5)] };
    p.armar = [0, 1].map((i) => (stang
      ? { p: V(sp(i) * GREPP, St.y + sp(i) * St.snett * GREPP, St.z), y: V(1, 0, 0), z: V(sp(i) * 0.25, -1, -0.1), pole: V(sp(i), -0.45, 0.3) }
      : { hand: 'vila', p: V(sp(i) * 19, ligg(F) + F.depth + 5, z - 26), y: V(-sp(i) * 0.95, 0.05, 0.3), z: V(0, 1, 0), pole: V(sp(i), 0.2, 0.2) }));
    return varld(p, { ...B, y: 0 }, F);
  }
  const topp = (o1) => { const F = o1.F; return ligg(F) + Math.sqrt(o1.len ** 2 - (GREPP - F.w * 0.88) ** 2 - 8 ** 2); };
  const botten = (o1) => ligg(o1.F) + o1.F.depth + 5;
  // Passar: står på pallen bakom huvudet, böjer sig precis så långt som händerna behöver, och händerna följer stången
  // en bit under den; w: håller i den.
  function passar(o1, w) {
    const F = o1.F; const a = Math.sin(t * 1.5 + o1.fas); const T = F.torso - 10;
    const mal = V(0, lerp(Math.max(St.y - 9, B.krok.y - 26), St.y, w), lerp(Math.min(St.z - 16, B.krok.z + 12), St.z, w));
    const nar = (l, b) => { const hy = o1.hoft - 2 - F.legs * 0.13 * b; const sy = B.pall + hy + 3 + Math.cos(l) * T; const sz = B.pass - 6 * b + Math.sin(l) * T; return Math.hypot(sy - mal.y, sz - mal.z, F.w * 0.88 - PGREPP) - o1.len; };
    // (den minsta lutningen som räcker till, annars den som kommer närmast)
    const n = (l) => nar(l, mjuk(l)); let l0 = 0.1; let l1 = 0.1; let min = n(0.1);
    for (let l = 0.15; min > 0 && l < 1.25; l += 0.05) { const d = n(l); if (d <= 0) { l0 = l - 0.05; l1 = l; min = 0; } else if (d < min) { min = d; l1 = l0 = l; } }
    for (let i = 0; i < 9 && l1 > l0; i++) { const m = (l0 + l1) / 2; if (n(m) > 0) l0 = m; else l1 = m; }
    o1.lutP = o1.lutP == null ? l1 : o1.lutP + (l1 - o1.lutP) * (1 - Math.exp(-dt * 11));
    const lut = o1.lutP; const b = mjuk(lut);
    const p = { hoft: [o1.hoft - 2 - F.legs * 0.13 * b + 0.4 * a, B.pass - 6 * b], lut, huvud: [0.26 - lut * 0.42 + 0.02 * a, 0, 0], fot: [[-F.w * 0.62, B.pass + 2, -0.3], [F.w * 0.62, B.pass + 2, 0.3]] };
    // (B.pall ligger i platsens y, så händerna räknas därifrån)
    p.armar = [0, 1].map((i) => ({ p: V(sp(i) * PGREPP, mal.y - B.pall, mal.z), y: V(1, 0, 0), pole: V(sp(i), -0.35, -0.2) }));
    return varld(p, { ...B, y: B.pall }, F);
  }

  // Mattan: armhävningen (u 0 = uppe, 1 = nere), på huk med händerna i golvet
  const MA = { x: MATT.matta.x, z: MATT.matta.z, vr: 0 };
  function armhavning(o1, u, skak = 0) {
    const F = o1.F; const Lb = F.legs * BENEN * 0.985; const hel = Lb + F.torso - 10; const gx = F.w * 1.25;
    const upp = 8 + Math.sqrt(o1.len ** 2 - (gx - F.w * 0.88) ** 2) - 3; const ner = F.depth + 13;
    const fi = (y) => Math.asin(kl((y - 19) / hel, -0.9, 0.9));
    const f = fi(lerp(upp, ner, u) + skak); const za = -hel * Math.cos(fi((upp + ner) / 2)) + 3;
    const lut = Math.PI / 2 - f;
    const p = { hoft: [19 + Lb * Math.sin(f), za + Lb * Math.cos(f)], lut, rygg: 1, huvud: [-lut + 0.16 + 0.1 * u, 0, 0], fot: [[-13, za, 0, 6, 1.1], [13, za, 0, 6, 1.1]], kna: [V(0, -1, 0.2), V(0, -1, 0.2)] };
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * gx, 6, 0), y: V(-sp(i) * 0.12, 0, 1), z: V(0, 1, 0), pole: V(sp(i), 0.2, -0.5) }));
    return varld(p, { ...MA, y: 4 }, F);
  }
  const STAR_Z = -52;
  function huk(o1) {
    const F = o1.F; const p = { hoft: [13 + F.legs * 0.5, STAR_Z - 8], lut: 1.08, huvud: [-0.7, 0, 0], fot: [[-F.w * 0.42, STAR_Z, -0.2, 3, 0.35], [F.w * 0.42, STAR_Z, 0.2, 3, 0.35]] };
    p.armar = [0, 1].map((i) => ({ hand: 'vila', p: V(sp(i) * F.w * 1.25, 6, 0), y: V(-sp(i) * 0.12, 0, 1), z: V(0, 1, 0), pole: V(sp(i), 0.2, -0.5) }));
    return varld(p, { ...MA, y: 4 }, F);
  }

  // ---------- från ställningen till figuren ----------

  const v1 = V(0, 0, 0); const q1 = Qn();
  const langst = (S, P, max) => { const d = v1.copy(P).sub(S); const l = d.length(); return l > max ? P.sub(d.multiplyScalar(1 - max / l)) : P; };
  function visa(o1) {
    const P = o1.P; const F = o1.F; const g = o1.g;
    g.torso.position.copy(P.h); g.torso.position.y += 3; g.torso.quaternion.copy(P.q);
    g.hg.quaternion.copy(P.hu).slerp(E(o1.bp, o1.by, 0.05 * Math.sin(o1.by), 'YXZ'), mjuk(o1.bw));
    g.torso.updateMatrix();
    o1.ben.forEach((b, j) => {
      const H = V(b.s * F.w * 0.4, -4, 0).applyQuaternion(P.qb).add(P.h); H.y += 4;
      const A = P.f[j].p.clone();
      const nog = H.distanceTo(A) - (o1.th + o1.sh);
      if (nog > 0) langst(H, A, o1.th + o1.sh - 0.2);
      const K = v.ik(H, A, o1.th, o1.sh, P.kn[j]);
      v.place(b.lar, H, K); v.place(b.vad, K, A);
      if (b.kort) {
        const d = K.clone().sub(H).normalize(); b.kort.position.copy(H).addScaledVector(d, o1.th * 0.34); b.kort.quaternion.setFromUnitVectors(UPP, d.negate());
        const e = A.clone().sub(K).normalize(); b.str.position.copy(A).addScaledVector(e, -o1.kla.strumpa / 2 - 1); b.str.quaternion.setFromUnitVectors(UPP, e);
      }
      b.fot.position.set(0, -5.5, 2).applyQuaternion(P.f[j].q).add(A); b.fot.quaternion.copy(P.f[j].q);
    });
    o1.arm.forEach((x, i) => {
      const a = P.a[i]; const A = x.A; const H = x.H[a.t];
      x.H.grepp.visible = a.t === 'grepp'; x.H.vila.visible = a.t === 'vila';
      const S = A.S.clone().applyMatrix4(g.torso.matrix);
      H.position.copy(a.p); H.quaternion.copy(a.q);
      const W = H.userData.wrist.clone().applyQuaternion(a.q).add(a.p);
      const max = F.a + F.b - 0.4; const d = S.distanceTo(W);
      if (d > max) { const f = W.clone(); langst(S, W, max); H.position.add(W.clone().sub(f)); o1.kort = Math.max(o1.kort || 0, d - max); }
      const K = v.ik(S, W, F.a, F.b, a.pole);
      v.place(A.up, S, K); v.place(A.lo, K, W); if (A.axel) A.axel.position.copy(S);
      const du = K.clone().sub(S).normalize();
      if (!o1.kla.linne) { const s = S.clone().addScaledVector(du, F.a * 0.48); if (A.sleeveKind === 'kort') { v.place(A.sleeve, S, s); A.cuff.position.copy(s); } else { v.place(A.sleeve, S, K); A.cuff.position.copy(K); } A.cuff.quaternion.setFromUnitVectors(V(0, 0, 1), du); }
      const dl = W.clone().sub(K).normalize(); x.svett.position.copy(W).addScaledVector(dl, -10); x.svett.quaternion.setFromUnitVectors(UPP, dl);
      if (x.sak) { x.sak.position.copy(H.position); x.sak.quaternion.copy(H.quaternion); }
    });
    ansiktet(o1);
  }
  // Blicken: huvudet vrids mjukt mot det hen tittar på, så långt halsen räcker. Ansiktet glider över till nästa på en
  // femtedels sekund.
  function folj(o1) {
    const P = o1.P; let bw = 0;
    if (o1.blick) {
      const d = o1.blick.clone().sub(huvudet(o1)).applyQuaternion(q1.copy(P.q).invert());
      const h = Math.min(dt, 0.05);
      o1.vy += ((kl(Math.atan2(d.x, d.z), -1.05, 1.05) - o1.by) * 60 - o1.vy * 15) * h; o1.by += o1.vy * h;
      o1.vp += ((kl(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.6) - o1.bp) * 60 - o1.vp * 15) * h; o1.bp += o1.vp * h; bw = 1;
    }
    o1.bw += (bw - o1.bw) * (1 - Math.exp(-dt * 5));
    const a = o1.ans; const mal = o1.min[o1.minNu || 'bas'];
    if (mal !== a.nu) { a.fran = a.f > 0.5 ? a.nu : a.fran; a.nu = mal; a.f = 0; }
    a.f = Math.min(1, a.f + dt / 0.2);
  }
  // och blinkar
  function ansiktet(o1) {
    const a = o1.ans;
    const b = (t + o1.fas * 1.9) % 4.3; const blink = a.f >= 1 && a.nu.blund && b < 0.13;
    const m = o1.g.face.material; const till = blink ? a.nu.blund : a.nu.bas;
    m.map = a.f >= 1 ? till : a.fran.bas; m.userData.bland.map2.value = till; m.userData.bland.blandF.value = mjuk(a.f);
    if (o1.g.skagg && a.nu.skagg) { const s = o1.g.skagg.material; s.map = a.f >= 1 ? a.nu.skagg : a.fran.skagg; s.userData.bland.map2.value = a.nu.skagg; s.userData.bland.blandF.value = mjuk(a.f); }
  }

  // ---------- det de gör ----------

  // Var och en är en generator: varje yield är en bild, och o1.P är ställningen i den.
  const vinkel = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  function* blanda(o1, mal, tid) {
    const A = kopia(o1.P); let j0 = null;
    for (let u = 0; u < 1;) { u = Math.min(1, u + dt / tid); const M = mal(); if (j0 == null) j0 = A.f[0].p.distanceTo(M.f[0].p) >= A.f[1].p.distanceTo(M.f[1].p) ? 0 : 1; o1.P = mix(A, M, mjuk(u), j0); yield; }
  }
  function* hall(o1, st, klart) { const fran = t; while (!klart(t - fran)) { o1.P = st(t - fran); yield; } }
  const plats = (o1, S) => { o1.x = S.x; o1.z = S.z; o1.vr = S.vr; };

  // Går längs vägen (punkter [x, z]) och ställer sig vänd åt vr. Foten som är i golvet står still där den sattes ner.
  function* ga(o1, vag, vr) {
    const F = o1.F;
    if (o1.direkt) { const [x, z] = vag[vag.length - 1]; plats(o1, { x, z, vr }); o1.P = star(o1); return; }
    const kurva = new THREE.CatmullRomCurve3([V(o1.x, 0, o1.z), ...vag.map(([x, z]) => V(x, 0, z))], false, 'centripetal');
    const D = kurva.getLength();
    if (D < 5) { const S = { x: vag[vag.length - 1][0], z: vag[vag.length - 1][1], vr }; plats(o1, S); yield* blanda(o1, () => star(o1), 0.5); return; }
    const N = Math.max(1, Math.round(D / o1.steg)); const Ls = D / N;
    const slut = { x: vag[vag.length - 1][0], z: vag[vag.length - 1][1], vr };
    const pos = (s) => kurva.getPointAt(kl(s / D));
    const rikt = (s) => { const q = kurva.getTangentAt(kl(s / D)); return Math.atan2(q.x, q.z); };
    const fot = o1.P.f.map((f) => ({ p: f.p.clone(), vr: o1.vr, tip: 0 }));
    const fran = kopia(o1.P);
    // (benet på den sida dit man svänger tar första steget)
    const f0 = vinkel(o1.vr, rikt(0)) > 0 ? 1 : 0;
    let b = 0; let k = 0; let lyft = null; let vf = 0; let G = golv(o1.x, o1.z);
    const mal = (n, j) => {
      if (n >= N) { const [x, z] = lokalt(slut, sp(j) * F.w * 0.42, 0); return { p: V(x, 13 + golv(slut.x, slut.z), z), vr: vr + sp(j) * 0.2 }; }
      const s = (n + 0.5) * Ls; const q = pos(s); const a = rikt(s); const [x, z] = lokalt({ x: q.x, z: q.z, vr: a }, sp(j) * F.w * 0.3, 0);
      return { p: V(x, 13 + golv(x, z), z), vr: a + sp(j) * 0.1 };
    };
    while (b < N + 1) {
      const kvar = N + 1 - b;
      b = Math.min(N + 1, b + dt * o1.takt * Math.min(1, 0.45 + b * 0.8, 0.5 + kvar * 0.6));
      const n = Math.min(N + 1, Math.floor(b) + 1);
      if (n !== k && n <= N + 1) {
        if (lyft) { const f = fot[lyft.j]; f.p.copy(lyft.till.p); f.vr = lyft.till.vr; f.tip = 0; }
        k = n; const j = (n + f0) % 2; lyft = { j, fran: { p: fot[j].p.clone(), vr: fot[j].vr, tip: fot[j].tip }, till: mal(n, j) };
      }
      const s = Ls * (b < N - 0.5 ? b : b > N + 0.5 ? N : N - ((N + 0.5 - b) ** 2) / 2);
      const q = pos(s);
      // (svängen har egen fart, så att den varken börjar eller slutar med ett ryck)
      vf += (kl(vinkel(o1.vr, b < N - 0.4 ? rikt(s + Ls * 0.35) : vr), -1.1, 1.1) * 62 - vf * 15) * Math.min(dt, 0.05); o1.vr += vf * dt;
      o1.x = q.x; o1.z = q.z;
      G += (golv(...lokalt({ x: q.x, z: q.z, vr: o1.vr }, 0, Ls * 0.3)) - G) * (1 - Math.exp(-dt * 7));
      const w = kl((b - (k - 1)) / 0.86); const e = mjuk(w); const lf = fot[lyft.j];
      lf.p.lerpVectors(lyft.fran.p, lyft.till.p, e); lf.p.y += Math.min(11, 4 + lyft.fran.p.distanceTo(lyft.till.p) * 0.12) * Math.sin(Math.PI * w);
      lf.vr = lyft.fran.vr + vinkel(lyft.fran.vr, lyft.till.vr) * e; lf.tip = lyft.fran.tip * (1 - w) - 0.34 * Math.sin(Math.PI * kl(w * 1.6 - 0.6)) * (k <= N ? 1 : 0);
      // hälen på foten bakom lättar innan den lyfts
      const st = fot[1 - lyft.j]; const [bx, bz] = [q.x - st.p.x, q.z - st.p.z]; const bak = (bx * Math.sin(o1.vr) + bz * Math.cos(o1.vr)) / Ls;
      st.tip = 0.75 * mjuk((bak - 0.12) * 2.2); const hal = 7 * mjuk((bak - 0.12) * 2.2);
      const va = Math.PI * (b + f0); const fart = Math.min(1, b, kvar);
      const sv = Math.sin(va + Math.PI / 2) * fart;
      const p = { hoft: [13 + F.legs * BENEN * lerp(0.985, 0.945, fart) - 1.8 * Math.cos(2 * Math.PI * b) * fart, 0], hx: -2.4 * Math.sin(va) * fart, lut: 0.03 + 0.05 * fart + o1.flas * 0.1, vrid: 0.09 * sv, sida: 0.02 * Math.sin(va) * fart, huvud: [0.02, -0.07 * sv, 0], fot: [[0, 0], [0, 0]] };
      p.armar = HANG(p, F);
      p.armar.forEach((a, i) => { const z = -sp(i) * sv * 24; a.p.z += z; a.p.y += Math.abs(z) * 0.22; });
      const P = varld(p, { x: q.x, z: q.z, vr: o1.vr, y: G }, F);
      P.f = fot.map((f, j) => ({ p: f.p.clone().add(V(0, j === 1 - lyft.j ? hal : 0, 0)), q: E(f.tip, f.vr, 0, 'YXZ') }));
      o1.P = b < 1 ? { ...mix(fran, P, mjuk(b)), f: P.f } : P;
      yield;
    }
    plats(o1, slut);
  }

  // Vem gör vad. pressar och passar: de vid bänken; redo: passaren är på plats; hjalp: hur mycket hen håller i stången.
  const Bk = { pressar: null, passar: null, redo: false, hjalp: 0, fas: 'ledig', rep: 0 };
  const SK = { nu: null, ko: [], antal: 0, streck: null, data: null, avbryt: false, fri: 0 };
  const andra = (o1) => folk.filter((x) => x !== o1);
  // setet har inte börjat, och ingen är på väg till pallen
  const utanPass = () => Boolean(Bk.pressar && !Bk.passar && ['pa vag', 'ligger'].includes(Bk.fas));
  const tidigt = () => ['pa vag', 'ligger', 'av', 'pressar'].includes(Bk.fas);
  // näst på tur: den som pressade för längst sedan
  const naste = () => folk.filter((x) => x !== SK.nu).sort((a, b) => a.senast - b.senast)[0];
  // den som ska passa: den av de andra som pressade senast (då är den tredje utvilad och näst på tur)
  const passare = () => Bk.pressar && folk.filter((x) => x !== SK.nu && x !== Bk.pressar).sort((a, b) => b.senast - a.senast)[0];
  const huvudet = (o1) => V(0, o1.F.torso + o1.F.neck + 50, 0).applyQuaternion(o1.P.q).add(o1.P.h);
  const MOT_EN = V(...MATT.kamera.p);

  // Vad den som inte lyfter tittar på: den som har det tyngst, varandra, tavlan och en själv.
  function tittaPa(o1) {
    if (!o1.valT || t > o1.valT) {
      o1.valT = t + slump(1.8, 4.4);
      const val = [];
      if (SK.nu && SK.nu !== o1 && SK.antal) val.push(SK.nu, SK.nu, SK.nu);
      if (Bk.pressar && Bk.pressar !== o1 && Bk.fas !== 'ledig') val.push(Bk.pressar, Bk.pressar);
      for (const x of andra(o1)) val.push(x);
      val.push('en');
      o1.valV = val[Math.floor(slump(0, val.length))];
    }
    o1.blick = o1.valV === 'en' ? MOT_EN : huvudet(o1.valV);
  }

  function* pressa(o1) {
    Bk.pressar = o1; Bk.passar = null; Bk.redo = false; Bk.rep = 0; Bk.fas = 'pa vag';
    const S = { ...B, vr: B.vr };
    const [fx, fz] = lokalt(S, 0, B.fram + 22);
    o1.blick = null;
    yield* ga(o1, o1.direkt ? [[fx, fz]] : [...vagen(o1, 'bank'), [fx, fz]], B.vr);
    yield* blanda(o1, () => sitter(o1), 0.75);
    yield* hall(o1, () => sitter(o1), (s) => s > 0.35);
    yield* blanda(o1, () => ligger(o1), 1.05);
    o1.blick = null;
    yield* blanda(o1, () => ligger(o1, { stang: true }), 0.6);
    Bk.fas = 'ligger';
    yield* hall(o1, () => ligger(o1, { stang: true }), () => Bk.redo || kallad());
    if (Bk.redo && !kallad()) {
      // av krokarna, med passaren i stången
      Bk.fas = 'av';
      const a = { y: St.y, z: St.z }; const T = topp(o1); const N = botten(o1);
      const flytta = function* (y, z, tid, bage = 0, kurva = mjuk) { const f = { y: St.y, z: St.z }; for (let u = 0; u < 1;) { u = Math.min(1, u + dt / tid); const e = kurva(u); St.y = lerp(f.y, y, e) + bage * Math.sin(Math.PI * u); St.z = lerp(f.z, z, e); o1.P = ligger(o1, { stang: true, nick: o1.nick || NICK }); yield; } };
      yield* flytta(T, -38, 0.95, 5);
      Bk.fas = 'pressar';
      const antal = 5 + Math.floor(slump(0, 2.99));
      for (let i = 1; i <= antal; i++) {
        const sist = i === antal; const trott = i / antal;
        yield* flytta(N, -26, 1.15 + 0.25 * trott, 0);
        o1.minNu = trott > 0.55 ? 'kamp' : 'bas';
        o1.flas = Math.min(1, trott);
        if (!sist) yield* flytta(T, -38, 0.72 + 0.45 * trott * trott);
        else {
          // den sista fastnar halvvägs, armarna darrar, och passaren tar i
          Bk.fas = 'fast';
          const nk = o1.nick || NICK;
          const M = lerp(N, T, 0.4);
          yield* flytta(M, -31, 0.95, 0, (u) => 1 - (1 - u) ** 2.2);
          for (let s = 0; s < 1.35;) { s += dt; o1.nick = nk + 0.3 * mjuk(s / 0.5); St.y = M + 0.9 * Math.sin(t * 41) * mjuk(s * 2) - 2.5 * mjuk(s / 1.2); St.snett = 0.018 * Math.sin(t * 5.3) * mjuk(s); if (s > 0.55) Bk.hjalp = Math.min(1, Bk.hjalp + dt / 0.35); o1.P = ligger(o1, { stang: true, nick: o1.nick }); yield; }
          const f = { y: St.y, z: St.z }; const s0 = St.snett;
          for (let u = 0; u < 1;) { u = Math.min(1, u + dt / 1.5); St.y = lerp(f.y, T, mjuk(u)) + 0.5 * Math.sin(t * 38) * (1 - u); St.z = lerp(f.z, -38, mjuk(u)); St.snett = s0 * (1 - u); o1.nick = lerp(nk + 0.3, nk, mjuk(u)); o1.P = ligger(o1, { stang: true, nick: o1.nick }); yield; }
          o1.nick = 0;
        }
        Bk.rep = i;
        if (kallad()) break;
        yield* hall(o1, () => ligger(o1, { stang: true, nick: o1.nick || NICK }), (s) => s > 0.16 + 0.3 * trott);
      }
      Bk.fas = 'hem';
      yield* flytta(a.y + 5, a.z + 1, 0.8, 3); yield* flytta(B.krok.y, B.krok.z, 0.28);
    }
    Bk.fas = 'klar'; o1.senast = t + 10; o1.minNu = 'bas';
    yield* blanda(o1, () => ligger(o1), 0.55);
    yield* hall(o1, () => ligger(o1), (s) => s > 0.4);
    yield* blanda(o1, () => sitter(o1), 0.95);
    tittaPa(o1); o1.minNu = 'skratt';
    yield* hall(o1, () => sitter(o1), (s) => { tittaPa(o1); return s > (SK.nu === o1 ? 0.2 : 1.5); });
    o1.minNu = 'bas';
    plats(o1, { x: fx, z: fz, vr: B.vr });
    yield* blanda(o1, () => star(o1), 0.75);
    Bk.pressar = null; Bk.fas = 'ledig';
    o1.var = 'bank';
  }
  // någon vid bänken har skuld att betala: setet slutar efter repetitionen
  const kallad = () => Boolean(SK.nu && (SK.nu === Bk.pressar || SK.nu === Bk.passar));

  function* passa(o1) {
    Bk.passar = o1; Bk.redo = false; Bk.hjalp = 0;
    const [px, pz] = lokalt(B, 0, B.pass);
    o1.blick = null;
    const med = Bk.pressar;
    yield* ga(o1, o1.direkt ? [[px, pz]] : [...vagen(o1, 'pass'), [px, pz]], B.vr);
    o1.var = 'pass';
    if (Bk.pressar === med) {
      o1.lutP = null;
      yield* blanda(o1, () => passar(o1, 1), 0.7);
      Bk.redo = true;
      let w = 1; let nick = -1;
      while (Bk.pressar === med && ['pa vag', 'ligger', 'av', 'pressar', 'fast', 'hem'].includes(Bk.fas) && !(SK.nu === o1 && ['pa vag', 'ligger'].includes(Bk.fas))) {
        const mal = Bk.fas === 'pressar' ? 0 : Bk.fas === 'fast' ? Bk.hjalp : 1;
        w += (mal - w) * (1 - Math.exp(-dt * (mal ? 9 : 4)));
        o1.minNu = Bk.fas === 'fast' && Bk.hjalp > 0.4 ? 'kamp' : 'bas';
        o1.P = passar(o1, w);
        // räknar med huvudet: en nick för varje repetition
        if (Bk.rep !== nick) { nick = Bk.rep; o1.nickT = t; }
        const n = t - (o1.nickT || -9); if (n < 0.5) o1.P.hu.multiply(E(0.16 * Math.sin((Math.PI * n) / 0.5), 0, 0));
        yield;
      }
      Bk.redo = false; Bk.hjalp = 0; o1.minNu = 'bas';
    }
    plats(o1, { x: px, z: pz, vr: B.vr });
    if (SK.nu !== o1 && Bk.rep > 2) {
      o1.minNu = 'skratt'; if (Bk.pressar) o1.blick = huvudet(Bk.pressar);
      yield* blanda(o1, () => star(o1, APPLAD, 1), 0.5);
      yield* hall(o1, (s) => star(o1, APPLAD, Math.abs(Math.cos(s * 8.2)) ** 0.7), (s) => s > 1.5);
      o1.minNu = 'bas';
    }
    yield* blanda(o1, () => star(o1), 0.45);
    if (Bk.passar === o1) Bk.passar = null;
  }

  // Den tredje: marklyft på plattformen, eller hantlar i telefonen
  const stangT = MATT.platt ? L.stang([25, 20, 10], 176, 96) : null;
  const TH = { y: GOLV_Y };
  const hant = MATT.platt ? [] : [L.hantel(ror), L.hantel(ror)];
  function hantelHem(F) { hant.forEach((h, i) => { const [x, z] = lokalt(TR, sp(i) * HX(F), 6); h.position.set(x, 12, z); h.rotation.set(Math.PI / 2, 0, -TR.vr, 'YXZ'); h.quaternion.copy(E(0, TR.vr, 0).multiply(E(Math.PI / 2, 0, 0))); }); }
  const brytTredje = (o1) => SK.nu === o1 || (naste() === o1 && !Bk.pressar) || (utanPass() && passare() === o1);
  function* tredje(o1) {
    TR.vem = o1; o1.blick = null;
    const [x, z] = lokalt(TR, 0, -15);
    yield* ga(o1, o1.direkt || o1.var === 'tredje' ? [[x, z]] : [...vagen(o1, 'tredje'), [x, z]], TR.vr);
    o1.var = 'tredje'; o1.direkt = false;
    if (!brytTredje(o1)) {
      const antal = 5 + Math.floor(slump(0, 2.5));
      if (MATT.platt) {
        yield* blanda(o1, () => marklyft(o1, 0), 1.0);
        yield* hall(o1, () => marklyft(o1, 0), (s) => s > 0.35);
        for (let i = 1; i <= antal; i++) {
          const tr = i / antal; o1.minNu = tr > 0.3 ? 'kamp' : 'bas'; o1.flas = Math.max(o1.flas, tr * 0.9);
          for (let u = 0; u < 1;) { u = Math.min(1, u + dt / (0.95 + 0.6 * tr * tr)); const e = mjuk(u ** (1 + 0.35 * tr)); TH.y = lyftHojd(o1, e); o1.P = marklyft(o1, e, tr > 0.7 ? 0.5 * Math.sin(t * 39) * Math.sin(Math.PI * u) : 0); yield; }
          yield* hall(o1, () => marklyft(o1, 1), (s) => s > 0.32);
          for (let u = 0; u < 1;) { u = Math.min(1, u + dt / 0.95); const e = 1 - mjuk(u); TH.y = lyftHojd(o1, e); o1.P = marklyft(o1, e); yield; }
          o1.minNu = 'bas';
          yield* hall(o1, () => marklyft(o1, 0), (s) => s > 0.3 + 0.35 * tr);
          if (brytTredje(o1)) break;
        }
      } else {
        yield* blanda(o1, () => plocka(o1), 0.95);
        o1.arm.forEach((a, i) => { a.sak = hant[i]; });
        yield* blanda(o1, () => hantlar(o1, [0, 0]), 0.95);
        for (let i = 1; i <= antal * 2; i++) {
          const j = i % 2; const tr = i / (antal * 2); o1.minNu = tr > 0.5 ? 'kamp' : 'bas'; o1.flas = Math.max(o1.flas, tr * 0.8);
          yield* hall(o1, (s) => { const u = [0, 0]; u[j] = s < 0.85 ? s / 0.85 : 1 - (s - 0.85) / 0.95; return hantlar(o1, u.map((x1) => kl(x1))); }, (s) => s > 1.82);
          if (brytTredje(o1)) break;
        }
        o1.minNu = 'bas';
        yield* blanda(o1, () => plocka(o1), 0.95);
        o1.arm.forEach((a) => { a.sak = null; }); hantelHem(o1.F);
      }
      plats(o1, { x, z, vr: TR.vr }); o1.minNu = 'bas';
      yield* blanda(o1, () => star(o1), 0.8);
    }
    if (!brytTredje(o1)) yield* vilar(o1, slump(5, 9), () => brytTredje(o1));
  }

  // Vilar mellan seten: står med händerna i sidorna, tittar på de andra, och peppar när det är tungt.
  function* vilar(o1, tid, bryt = () => false) {
    const fran = t;
    yield* blanda(o1, () => star(o1, HOFT), 0.6);
    while (t - fran < tid && !bryt()) {
      const tungt = (Bk.fas === 'fast' && Bk.pressar !== o1) || (SK.nu && SK.nu !== o1 && SK.antal >= 6 && SK.antal < 10);
      if (tungt && !o1.peppat) {
        o1.peppat = true; o1.minNu = 'skratt'; o1.valV = Bk.fas === 'fast' ? Bk.pressar : SK.nu; o1.blick = huvudet(o1.valV); o1.valT = t + 3;
        yield* blanda(o1, () => star(o1, PEPP, 0), 0.35);
        yield* hall(o1, (s) => star(o1, PEPP, Math.max(0, Math.sin(s * 9)) ** 0.8), (s) => s > 2.1);
        yield* blanda(o1, () => star(o1, HOFT), 0.45);
        o1.minNu = 'bas';
      }
      if (!tungt) o1.peppat = false;
      tittaPa(o1); o1.P = star(o1, HOFT); yield;
    }
    yield* blanda(o1, () => star(o1), 0.35);
  }

  // Skulden: till mattan, ner, tio armhävningar, och upp igen
  function* betala(o1) {
    o1.blick = null; SK.antal = 0; SK.avbryt = false;
    const [x, z] = lokalt(MA, 0, STAR_Z);
    yield* ga(o1, [...vagen(o1, 'matta'), [x, z]], 0);
    o1.var = 'matta';
    if (!SK.avbryt) {
      yield* blanda(o1, () => huk(o1), 0.85);
      yield* blanda(o1, () => armhavning(o1, 0), 1.05);
      yield* hall(o1, () => armhavning(o1, 0), (s) => s > 0.4);
      for (let i = 1; i <= 10 && !SK.avbryt; i++) {
        const tr = i / 10; o1.minNu = i > 5 ? 'kamp' : 'bas'; o1.flas = tr;
        const sk = () => (i > 7 ? 0.5 * Math.sin(t * 37) : 0);
        for (let u = 0; u < 1;) { u = Math.min(1, u + dt / 0.95); o1.P = armhavning(o1, mjuk(u)); yield; }
        for (let u = 0; u < 1;) { u = Math.min(1, u + dt / (0.72 + 0.35 * tr * tr)); o1.P = armhavning(o1, 1 - mjuk(u), sk() * Math.sin(Math.PI * u)); yield; }
        SK.antal = i; handelse('tio', i);
        yield* hall(o1, () => armhavning(o1, 0), (s) => s > 0.28 + 0.2 * tr);
      }
      const klart = SK.antal >= 10;
      o1.minNu = klart ? 'skratt' : 'bas';
      if (klart) handelse('klar', o1.vem);
      yield* blanda(o1, () => huk(o1), 1.0);
      plats(o1, { x, z, vr: 0 });
      yield* blanda(o1, () => star(o1), 0.85);
      if (klart) { o1.blick = MOT_EN; yield* hall(o1, () => star(o1), (s) => s > 1.1); }
      o1.minNu = 'bas';
    }
    SK.nu = null; SK.antal = 0; SK.fri = t + 1.2;
  }

  // Vägarna: ut från där man är och vidare. runt: från bänkens fotända runt till pallen, fran: från pallen bakom allt till
  // den tredje platsen, fram: därifrån till bänken.
  function vagen(o1, till) {
    const W = MATT.vag; const bak = (l) => [...l].reverse(); const fr = o1.var || 'vila';
    if (TR.vem === o1 && till !== 'tredje') TR.vem = null;
    const T = {
      'bank>pass': W.runt, 'bank>tredje': bak(W.fram),
      'pass>tredje': W.fran, 'pass>bank': W.vanster, 'pass>matta': W.hit,
      'tredje>bank': W.fram, 'tredje>pass': bak(W.fran), 'tredje>matta': W.bredvid,
      'vila>pass': W.runt.slice(1), 'vila>tredje': bak(W.fram),
      'matta>bank': W.framfor, 'matta>pass': bak(W.vanster), 'matta>tredje': bak(W.bredvid),
    };
    return T[`${fr}>${till}`] || [];
  }

  function* liv(o1) {
    for (;;) {
      if (SK.nu === o1) yield* betala(o1);
      else if (!Bk.pressar && naste() === o1) yield* pressa(o1);
      else if (utanPass() && passare() === o1) yield* passa(o1);
      // (den som står på tur väntar vid bänken när setet är nästan slut)
      else if ((!TR.vem || TR.vem === o1) && Bk.pressar && !(utanPass() && passare() === o1) && (naste() !== o1 || tidigt())) yield* tredje(o1);
      else if (o1.var === 'bank') {
        // (upp från bänken och ur vägen för nästa, till den plats där det är tommast)
        const tomt = (S) => Math.min(...andra(o1).map((x) => Math.hypot(x.x - S.x, x.z - S.z)));
        const [A, C] = MATT.vila; const S = tomt(A) > 130 ? A : C; vagen(o1, 'vila'); yield* ga(o1, [[S.x, S.z]], S.vr); o1.var = 'vila';
      } else yield* vilar(o1, 1.2, () => SK.nu === o1);
      o1.direkt = false;
      yield;
    }
  }

  // ---------- början: de är redan i gång ----------

  const stangB = L.stang(TEL ? [20, 5] : [20, 10], TEL ? 150 : 170, 98);
  function stangarna() {
    const [x, z] = lokalt(B, 0, St.z); stangB.position.set(x, St.y, z); stangB.rotation.set(0, B.vr, St.snett, 'YXZ');
    if (stangT) { stangT.position.set(TR.x, golv(TR.x, TR.z) + TH.y, TR.z); stangT.rotation.set(0, TR.vr, 0); }
  }
  hantelHem(DL.F);
  DL.senast = -3; DT.senast = -2; DJ.senast = -1;
  for (const o1 of folk) { plats(o1, { ...MATT.vila[0], vr: 0 }); o1.P = star(o1); o1.direkt = true; o1.liv = liv(o1); o1.var = 'vila'; }

  let handelse = () => {};
  function steg(d) {
    dt = d; t += d;
    if (!SK.nu && SK.ko.length && t > SK.fri) { SK.nu = SK.ko.shift(); SK.avbryt = false; }
    for (const o1 of folk) { o1.liv.next(); o1.flas = Math.max(0, o1.flas - d * 0.045); folj(o1); }
  }
  // (utan att rita: tiden går fort tills någon ligger i bänken och lyfter, eller till den fasta bilden)
  const spola = (s) => { for (let i = 0; i < s * 30; i++) steg(1 / 30); };
  spola(o.frys != null ? o.frys : 9);

  // ---------- kameran och duken ----------

  const kam = new THREE.PerspectiveCamera(MATT.kamera.fov, 1, 10, 6000);
  // Bildpunkterna: så skarpt som enheten orkar, och glesare om bilderna tar för lång tid (kanna)
  let glesare = 1;
  let W = 0; let H = 0;
  function storlek() {
    W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight;
    const a = W / H;
    // (det som ska synas är lika brett hur fönstret än ser ut: är det smalare går kameran bakåt)
    const K = MATT.kamera; const minst = TEL ? 0.47 : 1.8; const bak = a < minst ? minst / a : 1;
    kam.fov = 2 * Math.atan(Math.tan((K.fov * DEG) / 2) * bak) / DEG; kam.aspect = a; kam.updateProjectionMatrix();
    kam.position.set(...K.p); kam.lookAt(...K.m); kam.updateMatrixWorld();
    const pr = Math.min(LATT ? 1.6 : 2, devicePixelRatio || 1, Math.sqrt((LATT ? 0.95e6 : 2.9e6) / (W * H))) * v.takt() * glesare;
    r.setPixelRatio(pr); r.setSize(W, H, false);
    knapparna();
  }
  function rita() {
    r.toneMappingExposure = 1.02;
    stangarna(); L.tick(t);
    for (const o1 of folk) visa(o1);
    r.render(scen, kam);
  }

  // ---------- det man trycker på ----------

  const NAMN = { DL: 'Laino', DT: 'Tejder', DJ: 'Dogge' };
  const kn = {};
  const knapp = (id, gor) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gym-knapp'; b.dataset.gym = id; b.addEventListener('click', (e) => { e.stopPropagation(); gor(); }); el.append(b); kn[id] = b; return b; };
  // (de strukna strecken ligger över raden)
  for (const k of KEYS) { knapp(`rad-${k}`, () => tryckRad(k)); knapp(`gjort-${k}`, () => angra(k)); }
  knapp('klocka', () => tryckKlocka()).setAttribute('aria-label', 'Vilan mellan seten');
  knapp('band', () => tryckBand()).setAttribute('aria-label', 'Bandspelaren');
  // knapparna ligger över det de hör till i bilden
  function lagg(b, horn) {
    const q = horn.map((p) => p.clone().project(kam)); const x = q.map((p) => (p.x + 1) / 2 * W); const y = q.map((p) => (1 - p.y) / 2 * H);
    Object.assign(b.style, { left: `${Math.min(...x)}px`, top: `${Math.min(...y)}px`, width: `${Math.max(...x) - Math.min(...x)}px`, height: `${Math.max(...y) - Math.min(...y)}px` });
  }
  function knapparna() {
    if (!W || !kn.band) return;
    lagg(kn.klocka, L.klocka.ruta()); lagg(kn.band, L.bandspelare.ruta());
    for (const k of KEYS) {
      lagg(kn[`rad-${k}`], L.tavla.ruta(...L.tavla.rad(k)));
      const d = SK.data && SK.data[k]; const g = kn[`gjort-${k}`];
      g.hidden = !d || !d.gjort; if (!g.hidden) lagg(g, L.tavla.ruta(...L.tavla.gjorda(k, d)));
      kn[`rad-${k}`].setAttribute('aria-label', d ? `${NAMN[k]}: ${d.kvar * 10} armhävningar kvar` : NAMN[k]);
      g.setAttribute('aria-label', `${NAMN[k]}: ta tillbaka tio`);
      kn[`rad-${k}`].disabled = !d || !d.kvar;
    }
  }
  function tavlan() { L.tavla.rita(SK.data, SK.streck); knapparna(); }

  let ljud = null;
  function pip(hz = 880, tid = 0.09, styrka = 0.12, om = 0) {
    try {
      ljud = ljud || new (window.AudioContext || window.webkitAudioContext)();
      if (ljud.state === 'suspended') ljud.resume();
      const a = ljud.createOscillator(); const g = ljud.createGain(); const s = ljud.currentTime + om;
      a.type = 'square'; a.frequency.value = hz; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(styrka, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + tid);
      a.connect(g).connect(ljud.destination); a.start(s); a.stop(s + tid + 0.02);
    } catch { /* utan ljud */ }
  }

  function tryckRad(k) {
    const d = SK.data && SK.data[k]; if (!d || !d.kvar) return;
    const o1 = folk.find((x) => x.vem === k);
    pip(520, 0.05, 0.05);
    if (o.calm) { klarade(k); return; }
    if (SK.nu === o1) SK.avbryt = true;
    else if (SK.ko.includes(o1)) SK.ko = SK.ko.filter((x) => x !== o1);
    else SK.ko.push(o1);
    vila.slut = 0;
  }
  function klarade(k) {
    o.spara(k, 1);
    const in1 = () => { const d = SK.data && SK.data[k]; if (d) { d.gjort++; d.kvar = Math.max(0, d.kvar - 1); } SK.streck = null; tavlan(); if (o.calm) bild(); };
    if (o.calm) in1(); else SK.streck = { vem: k, p: 0, fran: t, klart: in1 };
  }
  function angra(k) {
    const d = SK.data && SK.data[k]; if (!d || !d.gjort || SK.streck) return;
    d.gjort--; d.kvar++; o.spara(k, -1); tavlan(); if (o.calm) bild();
  }
  handelse = (vad, x) => { if (vad === 'tio') pip(x === 10 ? 1180 : 760, x === 10 ? 0.22 : 0.06, 0.07); else if (vad === 'klar') klarade(x); };

  const VILA = 90;
  const vila = { slut: 0, pep: 0 };
  function tryckKlocka() { pip(980, 0.05, 0.07); vila.slut = vila.slut ? 0 : performance.now() + VILA * 1000; vila.pep = 0; if (o.calm) stillaKlocka(); }
  // (utan rörelse finns ingen slinga: bara klockan ritas om, en gång i sekunden)
  let stillaT = 0;
  function stillaKlocka() { clearTimeout(stillaT); bild(); if (vila.slut) stillaT = setTimeout(stillaKlocka, 1000); }
  function klockan() {
    const nu = performance.now();
    if (SK.nu && (SK.antal || SK.nu.var === 'matta')) { L.klocka.satt(String(SK.antal)); return; }
    if (vila.slut) {
      const kvar = Math.ceil((vila.slut - nu) / 1000);
      if (kvar > 0) { L.klocka.satt(`${Math.floor(kvar / 60)}:${String(kvar % 60).padStart(2, '0')}`); return; }
      if (!vila.pep) { vila.pep = 1; for (const i of [0, 1, 2]) pip(1180, 0.16, 0.16, i * 0.3); if (navigator.vibrate) navigator.vibrate([220, 120, 220]); }
      if (nu - vila.slut < 3000) { L.klocka.satt('0:00', Math.floor((nu - vila.slut) / 300) % 2 === 1); return; }
      vila.slut = 0;
    }
    L.klocka.satt('1:30');
  }
  function tryckBand() { o.radio.tryck(); L.bandspelare.pa(o.radio.pa()); if (o.calm) bild(); }

  // ---------- slingan ----------

  let raf = 0; let sist = 0; let pa = false; let vaken = null;
  const tider = [];
  function bild() { klockan(); rita(); }
  // Hinner enheten inte med (var bild kommer för sent) ritas det glesare, i två steg.
  function kanna(ms, mal) {
    tider.push(ms); if (tider.length < 45) return;
    const m = tider.sort((a, b) => a - b)[22]; tider.length = 0;
    if (m > mal * 1.45 && glesare > 0.6) { glesare *= 0.8; storlek(); }
  }
  function slinga(ms) {
    if (!pa) return;
    raf = requestAnimationFrame(slinga);
    const mal = 1000 / o.takt();
    if (ms - sist < mal - 4) return;
    const d = Math.min(0.1, (ms - sist) / 1000);
    if (sist && ms - sist < 400) kanna(ms - sist, Math.max(mal, 16.7));
    sist = ms;
    steg(d);
    if (SK.streck) { SK.streck.p = kl((t - SK.streck.fran) / 0.55); if (SK.streck.p >= 1) SK.streck.klart(); else L.tavla.rita(SK.data, SK.streck); }
    if (o.radio.pa() !== L.bandspelare.spelar) L.bandspelare.pa(o.radio.pa());
    bild();
  }
  // Skärmen slocknar inte medan man ligger på golvet och vilar mellan seten.
  async function halls() { try { if (!vaken && navigator.wakeLock && document.visibilityState === 'visible') { vaken = await navigator.wakeLock.request('screen'); vaken.addEventListener('release', () => { vaken = null; }); if (!pa) vaken.release(); } } catch { /* utan */ } }
  const synlig = () => { if (pa) halls(); };

  // Skulden kommer när den är hämtad; det de andra har gjort också (hamta igen var tjugonde sekund).
  let hamtT = 0;
  async function hamta() {
    clearTimeout(hamtT);
    try { const d = await o.data(); if (!SK.streck) { SK.data = skulden(d.rounds, d.gjort); tavlan(); if (o.calm || o.frys != null) bild(); } } catch { /* tavlan står kvar som den var */ }
    if (pa && o.frys == null) hamtT = setTimeout(hamta, 20000);
  }

  storlek();
  L.klocka.satt('1:30'); L.bandspelare.pa(o.radio.pa());
  await hamta();
  try { await r.compileAsync(scen, kam); } catch { /* då byggs de med första bilden */ }
  addEventListener('resize', nyStorlek);
  let nyT = 0;
  function nyStorlek() { clearTimeout(nyT); nyT = setTimeout(() => { if (!pa && !o.calm && o.frys == null) return; storlek(); bild(); }, 120); }

  const prov = /[?&]rum-gym-prov\b/.test(location.search) ? { visa, tavlan, THREE, folk, Bk, SK, TR, St, L, kam, r, scen, spola, steg, bild, storlek, tryckRad, get t() { return t; }, golv, MATT, vila } : null;
  if (prov) window.__gym = prov;

  return {
    start() { pa = true; bild(); if (o.calm || o.frys != null) return; halls(); document.addEventListener('visibilitychange', synlig); raf = requestAnimationFrame(slinga); hamtT = setTimeout(hamta, 20000); },
    ut() {
      pa = false; cancelAnimationFrame(raf); clearTimeout(hamtT); clearTimeout(nyT); clearTimeout(stillaT);
      removeEventListener('resize', nyStorlek); document.removeEventListener('visibilitychange', synlig);
      if (vaken) vaken.release().catch(() => {});
      if (ljud) ljud.close().catch(() => {});
      for (const b of Object.values(kn)) b.remove();
    },
    // (när den svarta skärmen täcker: allt som bara gymmet använde lämnar grafikminnet)
    kasta() {
      scen.traverse((x) => {
        if (x.isLight && x.shadow && x.shadow.map) x.shadow.dispose();
        if (x.geometry) x.geometry.dispose();
        for (const m of [x.material].flat()) if (m) { for (const y of Object.values(m)) if (y && y.isTexture && !delade.has(y)) y.dispose(); m.dispose(); }
      });
      for (const x of kast) x.dispose();
      r.renderLists.dispose();
    },
  };
}
