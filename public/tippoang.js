'use strict';

// ---------- poängen för gängets tips ----------
//
// Delas av sidan (tippare.js: Omgångens och Säsongens tippare) och bygget
// (src/tippare.js, som fryser in avslutade omgångar), så att båda räknar
// likadant. I webbläsaren är den window.Tippoang, i Node module.exports.
//
// Poängen (Tomas 2026-12-27): hur stor del av svenska folket som resultatet slog ut, minus
// vad tecknen kostade. Per match, i hela poäng:
//
//   träff    100 × (1 − folkets andel på resultatet), bara när tipset satt: vann favoriten
//            som 70 % hade är det 30, satt skrällen som 10 % hade är det 90.
//   kostnad  för varje tecken på raden: modellens chans för det × vad det ger om det sitter.
//
// Kostnaden är precis vad tecknen är värda i snitt enligt modellen, så det väntade är 0 vad
// man än tippar. Summan visar alltså hur mycket bättre (plus) eller sämre (minus) än
// modellen man tippade. Varje tecken till kostar, så den som träffar med färre tecken får
// mer: med folket och modellen på 70/20/10 ger skrällen på 10 % 81 poäng på en spik, 65 på en
// halvgardering och 44 på en helgardering, och en helgardering där favoriten vinner ger
// −16. Kostnaden följer modellen och inte folket: folket spelar favoriterna för mycket, så
// annars skulle det alltid löna sig att gå emot dem.
//
// Folkets andel är Svenska Spels siffror som de stod vid spelstoppet (folket i
// data/tippar-historik.json, på sidan folket.js). Saknas de räknas modellens chans i stället,
// och saknas modellen räknas folkets. Finns ingen av dem är alla tre lika troliga.
//
// Hasse Backe förklarar regeln vid protokollet i tobaksaffären (protokoll i
// rum-hasse-repliker.js): ändras den ska hans svar följa med.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Tippoang = factory();
})(typeof self !== 'undefined' ? self : this, () => {
  const SIGNS = ['1', 'X', '2'];
  const BASE = { 1: 0.45, 2: 0.75, 3: 1 };

  // Hasse Backe (fiktiv) tävlar med gänget under samma regel, med en kupong byggd
  // på det han säger vid disken (src/tippare.js), men hör inte till laget: han lämnar
  // inget in, är inte med när tipsen jämförs inför gängets kupong och räknas inte in i den.
  const HASSE = { id: 'HB', namn: 'Hasse Backe' };

  // Han tävlar bara i en omgång som hela gänget har tippat (Tomas 2026-11-16): en omgång
  // som bara han spelar ger honom inget försprång. ids: omgångens gäng, tog(id): om den
  // personen har tippat i omgången. Ingen kan lämna in när tipsen väl visas, så svaret
  // står fast från att omgången skrivs in (worker/samtal.mjs).
  const hasseMed = (ids, tog) => {
    const gang = ids.filter((id) => id !== HASSE.id);
    return gang.length > 0 && gang.every(tog);
  };

  // Vad vi kallar varandra överallt på sidan: efternamnet – alla i gänget heter
  // Daniel – men Dogge för Daniel Johansson. Hela namnet står bara där det måste:
  // Om oss, under autograferna på visitkortet och när man pekar på ett namn.
  // g: {id, namn eller name} eller bara namnet → "Laino", "Dogge", "Backe".
  const SMEKNAMN = [{ id: 'DJ', namn: 'Daniel Johansson', kallas: 'Dogge' }];
  function kallas(g) {
    const o = g && typeof g === 'object' ? g : { namn: g };
    const n = String(o.namn || o.name || o.id || '').trim();
    const s = SMEKNAMN.find((x) => (o.id && x.id === o.id) || x.namn === n);
    if (s) return s.kallas;
    const i = n.indexOf(' ');
    return i > 0 ? n.slice(i + 1) : n;
  }

  // "x1" → "1X"; tomt om inget tecken.
  const sign = (s) => {
    const t = String(s || '').toUpperCase();
    return SIGNS.filter((x) => t.includes(x)).join('');
  };

  // ---------- regeln ----------
  //
  // Vad en kupong får kosta (regel i config/kupong.js) – samma för alla som
  // tippar: på kupongen (samtal.js), på pulten (rum-hasse-kupong.js) och för Hasse
  // Backe (hasseKupong i src/tippare.js). Nya förutsättningar läggs här: en kupong
  // som inte klarar regelKlar spelar han inte.
  //
  // Priset är det billigaste systemet med tolv rätts garanti som raden ryms i: ett av
  // R-systemen i regeln, med fler garderingar i vanligt system ovanpå (varje halvgardering
  // dubblar priset och varje helgardering tredubblar det), eller bara ett vanligt system. En
  // helgardering i systemet täcker också en halvgardering, och en halvgardering en spik.
  // Därför blir en rad aldrig billigare av ett tecken till: två helgarderingar och sex
  // halvgarderingar går in i systemet med sju halvgarderingar och kostar lika mycket som det.

  // Regeln som gäller en omgång med n matcher (lika många som regeln), eller null.
  const regelFor = (r, n) => (r && r.pris > 0 && r.matcher === n ? r : null);
  // Hur många spikar, halvgarderingar och helgarderingar tecknen har. Tomma räknas inte.
  const slag = (signs) => Object.fromEntries(['spik', 'halv', 'hel'].map((k, i) => [k, signs.filter((t) => String(t || '').length === i + 1).length]));
  // Vad precis så många garderingar kostar i det billigaste systemet som har minst
  // R-systemets.
  const systemet = (r, hel, halv) => (r.system || []).reduce(
    (min, s) => (hel >= s.hel && halv >= s.halv ? Math.min(min, s.rader * 3 ** (hel - s.hel) * 2 ** (halv - s.halv)) : min),
    3 ** hel * 2 ** halv,
  );
  const PRISER = new WeakMap(); // regeln → {"hel,halv": priset}
  // Priset i kronor (en rad kostar en krona) för {halv, hel} under regeln r.
  function pris(r, { halv, hel }) {
    if (!PRISER.has(r)) PRISER.set(r, {});
    const minns = PRISER.get(r);
    const k = `${hel},${halv}`;
    if (minns[k] == null) {
      let min = Infinity;
      for (let h = hel; h <= r.matcher; h++) {
        for (let l = Math.max(0, hel + halv - h); h + l <= r.matcher; l++) min = Math.min(min, systemet(r, h, l));
      }
      minns[k] = min;
    }
    return minns[k];
  }
  // Kostar tecknen mer än regeln tillåter? Tomma matcher räknas som spikar: resten går att
  // fylla i utan att det blir dyrare.
  const regelOver = (r, signs) => pris(r, slag(signs)) > r.pris;
  // En färdig kupong: tecken i varje match och inte för dyr. Färre tecken går alltid bra.
  const regelKlar = (r, signs) => signs.every(Boolean) && !regelOver(r, signs);

  // Modellens chans för tecknet i hela procent, ur prognosen [1, X, 2]
  // (hela procent) – eller null om prognosen saknas.
  const pct = (s, model) => (model ? s.split('').reduce((a, x) => a + model[SIGNS.indexOf(x)], 0) : null);

  // Chansen som räknas (0–1): modellens, annars schablonen.
  const chance = (s, p) => (p != null ? p / 100 : BASE[s.length]);

  // Tecknen Hasse Backe sa om en match i analysen (data/analyser.json), när det är skrivet
  // före avspark: det är det han står för, både på sin kupong och i protokollet. Annars tomt.
  const hasseSagt = (a) => {
    const h = a && a.hasse;
    if (!h || !Array.isArray(h.tecken) || !(Date.parse(h.writtenAt) < Date.parse(a.avspark))) return '';
    return sign(h.tecken.map((n) => SIGNS[n]).join(''));
  };

  // Modellens tips: det troligaste utfallet.
  const modelSign = (model) => (model ? SIGNS[model.indexOf(Math.max(...model))] : null);

  // Andelarna [1, X, 2] som delar av 1, med minst en hundradel på varje – eller null.
  const andelar = (v) => {
    if (!Array.isArray(v) || v.length !== 3 || !v.every((x) => Number.isFinite(x) && x >= 0)) return null;
    const w = v.map((x) => Math.max(1, x));
    const sum = w[0] + w[1] + w[2];
    return w.map((x) => x / sum);
  };
  // Ett tips i en match, rättat. t: tecknen ("1X"), res: utfallet (0, 1, 2) eller null när
  // matchen inte är avgjord, model och folk: modellens chans före avspark och Svenska folket,
  // båda [1, X, 2] i procent eller null. → { sign, hit, prob: chansen för tipset (0–1), pts:
  // poängen i hela poäng, varians: hur mycket poängen kunde ha varierat (utslag nedan) }.
  function rattat(t, { res = null, model = null, folk = null } = {}) {
    const prob = chance(t, pct(t, model));
    if (res == null) return { sign: t, hit: null, prob, pts: null };
    const tro = andelar(model) || andelar(folk) || [1 / 3, 1 / 3, 1 / 3];
    const q = andelar(folk) || tro;
    const varde = SIGNS.map((s, i) => (t.includes(s) ? 100 * (1 - q[i]) : 0));
    const kostnad = varde.reduce((a, v, i) => a + tro[i] * v, 0);
    return {
      sign: t,
      hit: t.includes(SIGNS[res]),
      prob,
      pts: Math.round(varde[res] - kostnad) || 0,
      varians: varde.reduce((a, v, i) => a + tro[i] * (v - kostnad) ** 2, 0),
    };
  }

  // Hur bra det gick mot vad som var att vänta: poängen i standardavvikelser (0 är som
  // modellen, plus är bättre). rows: som i tally.
  const utslag = (rows) => {
    const done = rows.filter((r) => r && r.pts != null);
    const v = done.reduce((a, r) => a + (r.varians || 0), 0);
    return v ? done.reduce((a, r) => a + r.pts, 0) / Math.sqrt(v) : 0;
  };

  // rows: [{hit, pts} | null] – null är inget tips, pts null en match som
  // inte är avgjord.
  function tally(rows) {
    const done = rows.filter((r) => r && r.pts != null);
    return { n: done.length, ok: done.filter((r) => r.hit).length, pts: done.reduce((a, r) => a + r.pts, 0) };
  }

  // Poängen som den skrivs ut: hela poäng. Varje match är redan avrundad, så summan av
  // det som står är det som står.
  const runda = (x) => Math.round(x) || 0;

  // Placeringen: poängen, sedan antal rätt.
  const key = (t) => runda(t.pts) * 1000 + t.ok;

  // Tipparna i placeringsordning. Med played (någon match avgjord) får högst
  // award 'best' och lägst 'worst' – bara när det finns en skillnad, och
  // delat vid lika.
  function rank(people, played) {
    const ranked = people.slice().sort((a, b) => key(b) - key(a));
    for (const p of ranked) delete p.award;
    if (ranked.length >= 2 && played) {
      const top = key(ranked[0]);
      const low = key(ranked[ranked.length - 1]);
      if (top !== low) {
        for (const p of ranked) {
          if (key(p) === top) p.award = 'best';
          else if (key(p) === low) p.award = 'worst';
        }
      }
    }
    return ranked;
  }

  // Säsongen ur omgångarnas summeringar:
  //   rounds: [{ people: [{id, name, none?, n, ok, pts, award?}], model: {n, ok, pts} }]
  // En omgång räknas för den som tippade minst en avgjord match i den.
  function season(rounds) {
    const by = new Map();
    const model = { id: 'modellen', name: 'Modellen', model: true, rounds: 0, n: 0, ok: 0, pts: 0 };
    for (const r of rounds) {
      for (const p of r.people || []) {
        if (p.none || !p.n) continue;
        if (!by.has(p.id)) by.set(p.id, { id: p.id, name: p.name, rounds: 0, n: 0, ok: 0, pts: 0, best: 0, worst: 0 });
        const s = by.get(p.id);
        s.name = p.name || s.name;
        s.rounds += 1;
        s.n += p.n;
        s.ok += p.ok;
        s.pts += p.pts;
        if (p.award === 'best') s.best += 1;
        if (p.award === 'worst') s.worst += 1;
      }
      if (r.model && r.model.n) {
        model.rounds += 1;
        model.n += r.model.n;
        model.ok += r.model.ok;
        model.pts += r.model.pts;
      }
    }
    return { people: [...by.values()].sort((a, b) => key(b) - key(a)), model };
  }

  return { SIGNS, BASE, HASSE, hasseMed, kallas, regelFor, slag, pris, regelOver, regelKlar, sign, hasseSagt, pct, chance, modelSign, rattat, utslag, tally, runda, key, rank, season };
});
