// Takten i musiken ur stereon i gymmet (rum-gym-musik.js): var i slaget låten är just nu, räknat ur det som hörs. Bara
// räkning, ingen three.js och inget ljud, så att det går att pröva för sig.
//
// Varje bild kommer det med hur starkt basen, mitten och diskanten hörs (mata). Det som sticker upp över det som nyss hördes är ett
// anslag: bastrumman, virveln, en ny ton. Sedan lyssnar en rad pendlar, en för varje takt mellan LAG och HOG slag i minuten:
// var och en minns hur anslagen fördelar sig över sitt varv, och glömmer efter några sekunder (MINNE). Faller de alltid på
// samma ställe är det pendelns takt. Vilken som vinner beror också på vad det är för musik (spm: [lägst, högst, vanligast]),
// annars går det inte att skilja 70 från 140.
//
// Slaget som gänget rör sig efter (b) är en egen pendel. Den går hela tiden framåt, aldrig i hopp: är den efter går den lite
// fortare tills den är ikapp. Hörs ingen tydlig takt fortsätter den som den var, i musikens vanligaste takt.
//
//   takten() → { mata(d, ljud, spm), b, spm, sakert }
//     ljud: [bas, mitt, diskant] 0–1, eller null (tyst); b: slagen räknade (heltal: på slaget); sakert: 0–1

const LAG = 72; const HOG = 176; const STEG = 0.8; const N = Math.round((HOG - LAG) / STEG) + 1;
const MINNE = 5.5; // sekunder
const VIKT = [1, 0.8, 0.9]; // hur mycket ett anslag i basen, mitten och diskanten betyder
const SNABB = 0.028; const TROG = 0.13; // (sekunder: det som hörs just nu mot det som nyss hördes)
const EFTER = 0.035; // (så långt efter anslaget sticker det upp som mest)
const kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TVA = 2 * Math.PI;

export function takten() {
  const f = Float64Array.from({ length: N }, (_, i) => (LAG + i * STEG) / 60); const fas = new Float64Array(N); const re = new Float64Array(N); const im = new Float64Array(N); const re2 = new Float64Array(N); const im2 = new Float64Array(N);
  const sn = [0, 0, 0]; const tr = [0, 0, 0]; let inne = 0; let medel = 0; let medelA = 0; let summa = 0; let val = -1; let utmanare = -1; let utT = 0; let valT = 0;
  const S = { b: 0, spm: 118, sakert: 0, fel: 0 };

  function mata(d, ljud, [min, max, vanlig], sen = 0) {
    if (!(d > 0)) return;
    d = Math.min(d, 0.1); let a = 0;
    if (ljud) {
      const u = inne ? 1 - Math.exp(-d / SNABB) : 1; const w = inne ? 1 - Math.exp(-d / TROG) : 1; inne += d;
      for (let i = 0; i < 3; i++) { sn[i] += (ljud[i] - sn[i]) * u; tr[i] += (ljud[i] - tr[i]) * w; const x = Math.max(0, sn[i] - tr[i] - 0.012); a += VIKT[i] * x; }
      // (det som alltid sticker upp lite är brus)
      medel += (a - medel) * (1 - Math.exp(-d / 1.5)); a = Math.max(0, a - medel) * d * 60;
    } else inne = 0;
    medelA = a; const glom = Math.exp(-d / MINNE); summa = summa * glom + a;
    let bast = -1; let hogst = 0;
    for (let i = 0; i < N; i++) {
      const p = fas[i] = (fas[i] + f[i] * d) % 1; const c = Math.cos(TVA * p); const s = Math.sin(TVA * p);
      re[i] = re[i] * glom + a * c; im[i] = im[i] * glom + a * s; re2[i] = re2[i] * glom + a * (c * c - s * s); im2[i] = im2[i] * glom + a * 2 * c * s;
      const spm = f[i] * 60; if (spm < min || spm > max) continue; const u = Math.log2(spm / vanlig) / 0.34;
      const v = (Math.hypot(re[i], im[i]) + 0.35 * Math.hypot(re2[i], im2[i])) * Math.exp(-0.5 * u * u); if (v > hogst) { hogst = v; bast = i; }
    }
    // Den som vann sist får stanna tills en annan har varit klart bättre en stund. En pendel intill får ta över direkt.
    valT += d; const poang = (i) => { const u = Math.log2((f[i] * 60) / vanlig) / 0.34; return (Math.hypot(re[i], im[i]) + 0.35 * Math.hypot(re2[i], im2[i])) * Math.exp(-0.5 * u * u); };
    if (summa > 0.02 && bast >= 0 && ljud) {
      const inom = val >= 0 && f[val] * 60 >= min && f[val] * 60 <= max;
      if (!inom) { val = bast; valT = 0; } else if (Math.abs(bast - val) <= 3) val = bast; else if (hogst > poang(val) * (valT < 6 ? 1.06 : 1.2)) { if (Math.abs(bast - utmanare) > 3) utT = 0; utmanare = bast; utT += d; if (utT > 1.4) { val = bast; utT = 0; valT = 0; } } else utT = Math.max(0, utT - d);
    }
    const r = val >= 0 && summa > 0.02 ? Math.hypot(re[val], im[val]) / summa : 0; S.sakert += ((ljud ? kl((r - 0.1) / 0.3) : 0) - S.sakert) * (1 - Math.exp(-d / 0.8));
    // hur långt pendeln är från slaget (−0,5 till 0,5). sen: så mycket senare (s) hörs det än det mäts
    const mal = val >= 0 && S.sakert > 0.08 ? f[val] : vanlig / 60; S.spm += (mal * 60 - S.spm) * (1 - Math.exp(-d / 0.6)); let e = 0;
    if (val >= 0 && S.sakert > 0.08) { const slag = Math.atan2(im[val], re[val]) / TVA; const nu = fas[val] - slag + (EFTER - sen) * f[val]; e = nu - S.b; e -= Math.round(e); }
    S.fel = e; S.b += d * (S.spm / 60) * (1 + kl(e * 1.5 * S.sakert, -0.22, 0.28));
  }
  return { mata, S, anslag: () => medelA, get b() { return S.b; }, get spm() { return S.spm; }, get sakert() { return S.sakert; } };
}
