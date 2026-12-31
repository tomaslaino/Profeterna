// Ljudet ur stereon i gymmet (rum-gym-stereo.js): kassetterna och radion, genom Web Audio som radion i affären (rum-radio.js).
//
// Radion: visaren går över kanalerna (KANALER), med brus emellan, och nära en kanal drar den in den. Var tjugonde sekund
// läses kanalens egen lista över vad som spelas: är det en låt som är nyare än nittiotalet (NYA) hörs reservkanalen så länge.
// Bandet: låtarna på en sida efter varandra, och i slutet av sidan vänder det själv. Spolar man går det till nästa eller
// förra låten. Var varje band är sparas, så att det fortsätter där när man sätter i det igen.
//
// Ljudet måste sättas igång av ett tryck. Stereon stängs av när man går upp (tyst), och fortsätter när man kommer ner igen.
//
//   stereoljud()  → { S, start(), kraft(), spela(), spola(±1), stopp(), band(id), ur(), kanal(id), visare(p), drar(ja), stega(±1),
//                     volym(v), niva(), slag(), sen(), hors(), nu(), rull(), tyst(ja), pa(andrat) }
//     S: { pa, lage: 'band' eller 'radio', p: visaren 0–1, vol, i: bandet i luckan (eller null), sida, t }
import { ARKIV, BAND, KANALER, NIVA, NYA, latnyckel } from './rum-gym-banden.js';

const MHZ = [87.5, 108.5];
const LASA = 0.12; const TAPPA = 0.5; const FANGA = 0.8; // så nära (MHz) är kanalen ren, så långt bort är den borta, och så nära dras visaren in
const NYCKEL = 'rum-gym-stereo';
const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mjuk = (a, b, x) => { const t = kl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pAv = (f) => (f - MHZ[0]) / (MHZ[1] - MHZ[0]); const fAv = (p) => MHZ[0] + p * (MHZ[1] - MHZ[0]);
const bandet = (id) => BAND.find((b) => b.id === id) || null;

let enda = null; // (samma stereo varje gång man går ner)
export function stereoljud() { enda = enda || bygg(); return enda; }

function bygg() {
  const S = { pa: false, lage: 'band', p: pAv(KANALER[0].f), vol: 0.6, i: BAND[0].id, sida: 0, t: 0, minns: {} };
  try {
    const x = JSON.parse(localStorage.getItem(NYCKEL) || 'null');
    if (x) {
      if (Number.isFinite(x.p)) S.p = kl(x.p); if (Number.isFinite(x.vol)) S.vol = kl(x.vol); if (x.lage === 'radio') S.lage = 'radio';
      if (x.minns && typeof x.minns === 'object') S.minns = x.minns; S.i = x.i === null ? null : bandet(x.i) ? x.i : BAND[0].id;
      if (!KANALER.some((k) => Math.abs(k.f - fAv(S.p)) < FANGA)) S.p = pAv(KANALER[0].f);
    }
  } catch { /* då börjar den från början */ }
  const plats = (id) => { const m = S.minns[id]; return Array.isArray(m) && (m[0] === 0 || m[0] === 1) && Number.isFinite(m[1]) ? m : [0, 0]; };
  if (S.i) [S.sida, S.t] = plats(S.i);
  let sparaT = 0;
  const spara = () => { clearTimeout(sparaT); sparaT = setTimeout(() => { if (S.i) S.minns[S.i] = [S.sida, Math.round(S.t)]; try { localStorage.setItem(NYCKEL, JSON.stringify({ p: S.p, vol: S.vol, lage: S.lage, i: S.i, minns: S.minns })); } catch { /* bara den här gången */ } }, 400); };
  const lyssnar = new Set(); const sag = () => { for (const f of lyssnar) f(); };

  // ---------- kopplingarna ----------

  let c = null; const A = {}; let tystad = false;
  const param = (x, v, tid = 0.05) => x.setTargetAtTime(v, c.currentTime, tid);
  function start() {
    if (c) { if (c.state !== 'running') c.resume().catch(() => {}); return Boolean(c); }
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return false;
    c = new Ctx();
    const gain = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; };
    const filter = (typ, f, g = 0, q = 0.7) => { const x = c.createBiquadFilter(); x.type = typ; x.frequency.value = f; x.gain.value = g; x.Q.value = q; return x; };
    A.ut = gain(S.vol ** 1.6);
    // (ett tak: starka inspelningar på hög volym slår annars i botten och sprakar)
    const tak = c.createDynamicsCompressor(); for (const [k, v] of Object.entries({ threshold: -1, knee: 0, ratio: 20, attack: 0.002, release: 0.12 })) tak[k].value = v;
    // (lådan: ingen riktig djupbas, och lite av den i stället)
    A.mix = gain(1); const lag = filter('highpass', 42); const kropp = filter('peaking', 95, 2.5, 0.9); A.mix.connect(lag); lag.connect(kropp); kropp.connect(A.ut); A.ut.connect(tak); tak.connect(c.destination);
    A.an = c.createAnalyser(); Object.assign(A.an, { fftSize: 512, smoothingTimeConstant: 0.35, minDecibels: -75, maxDecibels: -15 }); A.mix.connect(A.an); A.buf = new Uint8Array(A.an.frequencyBinCount); A.vag = new Uint8Array(A.an.fftSize);
    // (en till åt takten: utan eftersläpning, så att anslagen syns)
    A.slag = c.createAnalyser(); Object.assign(A.slag, { fftSize: 1024, smoothingTimeConstant: 0, minDecibels: -80, maxDecibels: -12 }); A.mix.connect(A.slag); A.slagen = new Uint8Array(A.slag.frequencyBinCount);
    const spelare = () => { const el = new Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto'; const g = gain(0); c.createMediaElementSource(el).connect(g); const p = el.play(); if (p && p.catch) p.catch(() => {}); return { el, g }; }; // (play: låser upp spelaren i Safari)
    // radion
    A.radio = spelare(); A.radio.g.connect(A.mix);
    // bandet: två spelare turas om, så att nästa låt redan är hämtad. Diskanten är lite trött, som på ett band som har spelats mycket
    A.band = gain(1); const disk = filter('highshelf', 9000, -3); A.band.connect(disk); disk.connect(A.mix); A.par = [spelare(), spelare()]; for (const x of A.par) x.g.connect(A.band);
    // bruset mellan kanalerna, bandbruset och motorn när det spolar
    const vit = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const v = vit.getChannelData(0); for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
    const kalla = () => { const s = c.createBufferSource(); s.buffer = vit; s.loop = true; s.start(0, Math.random() * 3); return s; };
    const brus = (fran, till) => { const h = filter('highpass', fran); const l = filter('lowpass', till); const g = gain(0); kalla().connect(h); h.connect(l); l.connect(g); g.connect(A.mix); return g; };
    A.brus = brus(900, 11000); A.sus = brus(3500, 12000);
    A.motor = gain(0); { const m = c.createOscillator(); m.type = 'sawtooth'; m.frequency.value = 176; const l = filter('bandpass', 700, 0, 1.4); m.connect(l); l.connect(A.motor); const n = filter('bandpass', 2600, 0, 1.2); const d = gain(0.5); kalla().connect(n); n.connect(d); d.connect(A.motor); m.start(); A.motorn = m; } A.motor.connect(A.mix);
    for (const h of ['error', 'ended', 'playing', 'waiting']) A.radio.el.addEventListener(h, () => radioHande(h));
    A.par.forEach((x, n) => { for (const h of ['error', 'ended', 'playing', 'timeupdate', 'loadedmetadata']) x.el.addEventListener(h, () => bandHande(n, h)); });
    return true;
  }
  const tom = (x) => { if (!x || !x.el.getAttribute('src')) return; x.el.pause(); x.el.removeAttribute('src'); x.el.load(); };
  const kor = (el) => { const p = el.play(); if (p && p.catch) p.catch(() => {}); };
  // En tangent (hog: ett ljust klick, annars klonket när bandet eller luckan går i)
  function klick(hog = true) {
    if (!c) return; const tid = hog ? 0.03 : 0.07; const b = c.createBuffer(1, Math.floor(c.sampleRate * tid), c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hog ? 1900 : 620; const g = c.createGain(); g.gain.value = hog ? 0.4 : 0.75; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
  }

  // ---------- radion ----------

  // k: kanalen som är laddad, res: reserven som hörs i stället (0: kanalen själv), sparr: hur länge var och en av dem ska hoppas över,
  // klar: den hörs, haft: den har hörts sedan den valdes
  const Ra = { k: null, res: 0, sparr: [], klar: false, haft: false, drar: false, laddT: 0, omT: 0, vaktT: 0, fel: 0, slappT: 0 };
  function narmast(p = S.p) { const f = fAv(p); let k = null; let d = Infinity; for (const x of KANALER) { const e = Math.abs(x.f - f); if (e < d) { d = e; k = x; } } return { k, d }; }
  const kallan = (k, i) => (i ? k.reserv[i - 1] : k); const antal = (k) => 1 + (k.reserv || []).length;
  // den första som varken är trasig eller spelar något nyare än nittiotalet
  function basta(k) { const n = antal(k); const nu = Date.now(); for (let i = 0; i < n; i++) if (!(Ra.sparr[i] > nu)) return i; return (Ra.res + 1) % n; }
  function ladda(k, res = 0) { clearTimeout(Ra.omT); Ra.k = k; Ra.res = res; Ra.klar = false; A.radio.el.src = kallan(k, res).url; kor(A.radio.el); }
  function slappRadio() { clearTimeout(Ra.laddT); clearTimeout(Ra.omT); clearTimeout(Ra.vaktT); Ra.k = null; Ra.klar = Ra.haft = false; Ra.fel = 0; if (A.radio) tom(A.radio); }
  function radioHande(h) {
    if (!Ra.k || !A.radio.el.getAttribute('src')) return;
    if (h === 'playing') { Ra.klar = Ra.haft = true; Ra.fel = 0; } else Ra.klar = false;
    // (svarar den inte tar nästa över, och efter fem minuter provas den igen)
    if (h === 'error' || h === 'ended') { Ra.fel++; const k = Ra.k; clearTimeout(Ra.omT); Ra.sparr[Ra.res] = Date.now() + 300000; Ra.omT = setTimeout(() => { if (Ra.k === k) ladda(k, basta(k)); }, Ra.fel < 3 ? 50 : 5000); }
    radion();
  }
  // Var visaren står, och vad som ska höras där
  function radion() {
    if (!c) return;
    if (!S.pa || tystad || S.lage !== 'radio') { param(A.radio.g.gain, 0, 0.02); param(A.brus.gain, 0, 0.02); if (Ra.k) slappRadio(); return; }
    const { k, d } = narmast(); const s = 1 - mjuk(LASA, TAPPA, d);
    if (s > 0.02 && Ra.k !== k) { clearTimeout(Ra.laddT); clearTimeout(Ra.slappT); Ra.slappT = 0; const byt = () => { if (!S.pa || tystad || S.lage !== 'radio' || narmast().k !== k || Ra.k === k) return; Ra.haft = false; Ra.fel = 0; Ra.sparr = []; ladda(k); vakta(k); radion(); }; if (Ra.drar) Ra.laddT = setTimeout(byt, 240); else { byt(); return; } } else if (s <= 0.02 && Ra.k && !Ra.slappT) Ra.slappT = setTimeout(() => { Ra.slappT = 0; if (narmast().d > TAPPA) slappRadio(); }, 4000);
    const ratt = Ra.k === k; const hors = ratt && Ra.klar;
    param(A.radio.g.gain, hors ? s : 0, 0.05); param(A.brus.gain, 0.2 * (1 - (ratt && Ra.haft ? s : ratt ? s * 0.8 : 0)), 0.05);
  }
  // Till när det som spelas just nu är nyare än nittiotalet, ur kanalens egen lista (0: det är det inte)
  async function nyTill(logg) {
    try {
      const r = await fetch(`https://iris-${logg[0]}.loverad.io/flow.json?station=${logg[1]}&offset=1&count=2&ts=${Math.floor(Date.now() / 1000)}`); const d = await r.json(); const nu = Date.now();
      for (const e of (d.result && d.result.entry) || []) {
        const l = e.song && e.song.entry && e.song.entry[0]; const a = l && l.artist && l.artist.entry && l.artist.entry[0]; if (!a || !NYA.has(latnyckel(a.name, l.title))) continue;
        const slut = Date.parse(e.airtime) + (Number(e.duration) || 240) * 1000 + 12000; if (slut > nu && slut < nu + 900000) return slut;
      }
    } catch { /* då spelas kanalen som den är */ }
    return 0;
  }
  // En låt som är nyare än nittiotalet: reserven tills den är slut. Reserverna har egna listor, som läses likadant.
  async function vakta(k) {
    clearTimeout(Ra.vaktT); const n = antal(k); if (n < 2) return;
    for (let i = 0; i < n; i++) { const till = await nyTill(kallan(k, i).logg); if (Ra.k !== k) return; if (till) Ra.sparr[i] = Math.max(till, Ra.sparr[i] || 0); if (!(Ra.sparr[i] > Date.now())) break; }
    const i = basta(k); if (i !== Ra.res) { ladda(k, i); radion(); }
    Ra.vaktT = setTimeout(() => vakta(k), 15000);
  }

  // ---------- bandet ----------

  // n: spelaren som hörs, laddat: låten i varje spelare, spol: åt vilket håll det spolar, fel: gånger i rad det inte gick
  const Ba = { n: 0, laddat: [null, null], hopp: [0, 0], spol: 0, spolT: 0, fel: 0, omT: 0, spelar: false };
  const sidan = (sida = S.sida, id = S.i) => { const b = bandet(id); return b ? b.sidor[sida] : []; };
  const langd = (l) => l.reduce((s, x) => s + x[1], 0);
  function lat(t = S.t) { const l = sidan(); let s = 0; for (let j = 0; j < l.length; j++) { if (t < s + l[j][1] - 0.5 || j === l.length - 1) return { j, fran: s, in: Math.max(0, t - s) }; s += l[j][1]; } return { j: 0, fran: 0, in: 0 }; }
  const styrka = (fil) => 10 ** ((NIVA[fil.split('/')[0]] || 0) / 20);
  function hamta(n, fil, hopp) { const x = A.par[n]; if (Ba.laddat[n] === fil && !x.el.error) { if (Math.abs(x.el.currentTime - hopp) > 0.4) { Ba.hopp[n] = hopp; if (x.el.readyState) x.el.currentTime = hopp; } return; } Ba.laddat[n] = fil; Ba.hopp[n] = hopp; x.el.src = ARKIV + fil; x.el.load(); }
  function bandet1() {
    if (!c) return;
    const ska = S.pa && !tystad && S.lage === 'band' && Boolean(S.i) && !Ba.spol; clearTimeout(Ba.omT);
    if (!ska) { for (const x of A.par) { param(x.g.gain, 0, 0.02); x.el.pause(); } param(A.sus.gain, 0, 0.03); param(A.motor.gain, Ba.spol && S.pa && !tystad ? 0.05 : 0, 0.04); if (!S.pa || tystad || S.lage !== 'band') Ba.spelar = false; return; }
    param(A.motor.gain, 0, 0.03); param(A.sus.gain, 0.012, 0.1);
    const l = sidan(); const q = lat(); const fil = l[q.j][0]; if (Ba.laddat[1 - Ba.n] === fil && Ba.laddat[Ba.n] !== fil) Ba.n = 1 - Ba.n;
    const n = Ba.n; hamta(n, fil, q.in); param(A.par[n].g.gain, styrka(fil), 0.03); param(A.par[1 - n].g.gain, 0, 0.02); A.par[1 - n].el.pause(); kor(A.par[n].el);
  }
  function bandHande(n, h) {
    const x = A.par[n]; const fil = Ba.laddat[n]; if (!fil) return;
    if (h === 'loadedmetadata') { if (Ba.hopp[n] > 0.3) x.el.currentTime = Ba.hopp[n]; return; }
    if (h === 'error' && n !== Ba.n) { Ba.laddat[n] = null; return; }
    if (n !== Ba.n || !S.pa || tystad || S.lage !== 'band' || !S.i || Ba.spol) return;
    const l = sidan(); const j = l.findIndex((y) => y[0] === fil); if (j < 0) return;
    const fran = langd(l.slice(0, j));
    if (h === 'playing') { Ba.fel = 0; Ba.spelar = true; sag(); } else if (h === 'timeupdate') {
      if (x.el.seeking || x.el.currentTime < Ba.hopp[n] - 1) return; Ba.hopp[n] = 0; S.t = fran + Math.min(x.el.currentTime, l[j][1] - 0.1); if (Math.floor(S.t) % 5 === 0) spara();
      // (nästa låt hämtas medan den här tonar ut)
      const nasta = l[j + 1]; if (nasta && l[j][1] - x.el.currentTime < 20 && Ba.laddat[1 - n] !== nasta[0]) hamta(1 - n, nasta[0], 0);
    } else if (h === 'ended') vidare(j); else if (h === 'error') {
      // (en gång till, och går det inte hoppas låten över; efter fyra i rad är det nätet som är borta)
      Ba.laddat[n] = null; Ba.spelar = false; Ba.fel++; clearTimeout(Ba.omT); Ba.omT = setTimeout(() => { if (Ba.fel % 2) bandet1(); else if (Ba.fel < 8) vidare(j); else { Ba.fel = 0; stopp(); } }, 1200); sag();
    }
  }
  // Efter låt j: nästa, och efter den sista vänder bandet
  function vidare(j) { const l = sidan(); if (j + 1 < l.length) S.t = langd(l.slice(0, j + 1)); else { S.sida = 1 - S.sida; S.t = 0; klick(false); } spara(); bandet1(); sag(); }

  // ---------- det man gör ----------

  const allt = () => { radion(); bandet1(); spara(); sag(); };
  function spolSlut() { clearTimeout(Ba.spolT); Ba.spol = 0; }
  function kraft() { start(); klick(); spolSlut(); S.pa = !S.pa; if (S.pa && S.lage === 'band' && !S.i) S.lage = 'radio'; allt(); }
  function spela() { start(); klick(); if (!S.i) return false; spolSlut(); S.pa = true; S.lage = 'band'; allt(); return true; }
  // Stopp: bandet eller radion tystnar
  function stopp() { klick(); spolSlut(); S.pa = false; allt(); }
  function spola(n) {
    start(); klick(); if (!S.i) return; const q = lat(); S.pa = true; S.lage = 'band'; clearTimeout(Ba.spolT);
    const l = sidan(); let mal;
    if (n > 0) mal = q.j + 1 < l.length ? [S.sida, langd(l.slice(0, q.j + 1))] : [1 - S.sida, 0]; else if (q.in > 4 || (q.j === 0 && S.sida === 0)) mal = [S.sida, q.fran]; else if (q.j) mal = [S.sida, langd(l.slice(0, q.j - 1))]; else { const f = sidan(0); mal = [0, langd(f.slice(0, -1))]; }
    [S.sida, S.t] = mal; Ba.spol = n; Ba.spelar = false; if (c) { A.motorn.frequency.setValueAtTime(150, c.currentTime); A.motorn.frequency.linearRampToValueAtTime(235, c.currentTime + 0.8); }
    Ba.spolT = setTimeout(() => { Ba.spol = 0; klick(); bandet1(); sag(); }, 850); allt();
  }
  // Ett band är i luckan (spelar: och går igång), eller tas ur
  function band(id, spelar = true) { if (!bandet(id)) return; if (S.i && S.i !== id) S.minns[S.i] = [S.sida, Math.round(S.t)]; spolSlut(); Ba.laddat = [null, null]; S.i = id; [S.sida, S.t] = plats(id); klick(false); if (spelar) { S.pa = true; S.lage = 'band'; } allt(); }
  // (kvar: ett annat band är på väg in, och stereon står på så länge)
  function ur(kvar = false) { if (!S.i) return; S.minns[S.i] = [S.sida, Math.round(S.t)]; spolSlut(); klick(false); S.i = null; if (S.lage === 'band' && !kvar) S.pa = false; allt(); }
  function visare(p) { S.p = kl(p); radion(); spara(); sag(); }
  function kanal(id) { const k = KANALER.find((x) => x.id === id); if (!k) return; start(); klick(); spolSlut(); S.pa = true; S.lage = 'radio'; allt(); }
  function radioPa() { start(); if (S.pa && S.lage === 'radio') return; klick(); spolSlut(); S.pa = true; S.lage = 'radio'; allt(); }
  function volym(v) { S.vol = kl(v); if (c) param(A.ut.gain, S.vol ** 1.6, 0.03); spara(); sag(); }

  // Hur mycket som hörs just nu: basens slag och styrkan, 0–1 (lysdioderna och högtalarna)
  let bas0 = 0; const NOLL = { bas: 0, tot: 0 };
  function niva() {
    if (!c || !S.pa || tystad) return NOLL;
    A.an.getByteTimeDomainData(A.vag); let s = 0; for (let i = 0; i < A.vag.length; i += 2) { const x = (A.vag[i] - 128) / 128; s += x * x; } const rms = Math.sqrt(s / (A.vag.length / 2));
    A.an.getByteFrequencyData(A.buf); const b = (A.buf[0] + A.buf[1] + A.buf[2] + A.buf[3]) / 1020; bas0 += (b - bas0) * 0.04;
    return { bas: kl((b - bas0 * 0.9) * 3.2), tot: kl((20 * Math.log10(rms + 1e-5) + 38) / 30) };
  }
  // Basen, mitten och diskanten just nu, 0–1 var, som takten räknas ur (rum-gym-takt.js), eller null när det är tyst
  function slag() {
    if (!c || !S.pa || tystad || c.state !== 'running') return null;
    A.slag.getByteFrequencyData(A.slagen); const hz = c.sampleRate / A.slag.fftSize; const del = (f0, f1) => { const a = Math.max(1, Math.round(f0 / hz)); const b = Math.round(f1 / hz); let s = 0; for (let i = a; i <= b; i++) s += A.slagen[i]; return s / (255 * (b - a + 1)); };
    return [del(40, 140), del(180, 700), del(1800, 5600)];
  }
  // Kanalen som visaren står på, när radion är på
  const nu = () => { if (!S.pa || S.lage !== 'radio') return null; const { k, d } = narmast(); return d < (LASA + TAPPA) / 2 ? k.id : null; };
  return {
    S, start, kraft, spela, spola, stopp, band, ur, kanal, radioPa, visare, volym, niva, nu, slag,
    // (så mycket senare hörs det än det mäts, i sekunder: det tar en stund till högtalarna, längst med trådlösa)
    sen: () => (c ? Math.min(0.35, c.outputLatency || c.baseLatency || 0) - 0.015 : 0),
    drar(ja) { Ra.drar = ja; if (!ja) radion(); },
    // (dit visaren ska när man släpper den nära en kanal)
    fanga(p = S.p) { const { k, d } = narmast(p); return d < FANGA ? pAv(k.f) : p; },
    pAv: (id) => pAv(KANALER.find((k) => k.id === id).f), frekvens: () => fAv(S.p),
    // Musik: bandet eller kanalen hörs, och inte bara bruset
    hors: () => Boolean(S.pa && !tystad && (S.lage === 'band' ? S.i && !Ba.spol && (Ba.spelar || !c) : Ra.klar && nu())),
    gar: () => Boolean(S.pa && S.lage === 'band' && S.i && !Ba.spol), spolar: () => (S.pa ? Ba.spol : 0),
    // hur mycket av bandet som är kvar på vänster rulle, 0–1
    rull: () => { const l = langd(sidan()); const x = l ? kl(S.t / l) : 0; return S.sida ? x : 1 - x; },
    // man går upp (ja) eller kommer ner igen: då fortsätter det som var på
    tyst(ja) { tystad = ja; spolSlut(); if (!c) { if (!ja) S.pa = false; return; } allt(); if (ja) setTimeout(() => { if (tystad && c.state === 'running') c.suspend().catch(() => {}); }, 300); else if (S.pa) c.resume().catch(() => {}); },
    pa(f) { lyssnar.add(f); return () => lyssnar.delete(f); },
    kolla: () => ({ Ra, Ba, A, c }),
  };
}
