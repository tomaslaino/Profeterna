'use strict';

// Spara-knappen för kupongen (Kupong → Ny kupong → Spara): tjänsten på
// Cloudflare som kontrollerar kodordet och committar kupongfilen
// (worker/kupong-proxy.mjs, driftsätts med worker/kupong.toml). Bygget skriver
// adressen i data/kuponger.json. Med enabled: false visar sidan bara
// GitHub-länken.
//
// Samma tjänst håller gängets egna tips inför samtalet (…/samtal,
// worker/samtal.mjs). gang = vilka som tippar, med initialerna som syns i
// samtalsunderlaget; tipsen visas när alla här har lämnat in. bild = porträttet
// som står i rutorna på kupongen och i underlaget i stället för initialerna.
//
// regel = vad en kupong får kosta – var och ens när hen lämnar in, Hasse Backes i
// tävlingen (src/tippare.js) och gängets. Högst pris kronor, i omgångar med så många
// matcher (Stryktipsets tretton); null = ingen regel. Färre tecken går alltid bra, och ger
// bättre poäng när de sitter (public/tippoang.js, som också räknar ut priset). Gängets kupong
// styrs av regeln men stoppas inte: är den för dyr frågar sidan först (gänget kan ha spelat
// något annat).
//
// system = Svenska Spels R-system med tolv rätts garanti: så många helgarderingar och
// halvgarderingar för så många rader à en krona. Fler garderingar går att lägga till som
// i ett vanligt system: dubbla priset för en halvgardering, tredubbla för en
// helgardering. 288 kronor räcker till exempel till 4 helgarderingar och 5
// halvgarderingar, som gängets regel var till 2026-12-27.
//
// efterAvspark = så många minuter efter avsparken som en match går att fylla i
// och ändra på gängets kupong (uppgörelsen, Ny kupong, Ändra och Ladda upp
// system) – så att kupongen kan föras in också när den spelades hos Svenska
// Spel i sista stund. Var och ens egna tips stänger fortfarande vid första
// avsparken, när allas tips visas. Bygget skriver värdet i data/kuponger.json
// och tjänsten (worker/kupong-proxy.mjs) kontrollerar detsamma.
//
// rummet = websocketen till tjänsten profeterna-rummet (worker/rummet.mjs,
// driftsätts med worker/rummet.toml): vilka i gänget som har tobaksaffären
// öppen och vad de pekar på, så att deras figurer tittar dit hos de andra
// (public/rum-folk.js). null = bara din egen figur. Samma tjänst delar gängets
// kupong i realtid (…/kupong, worker/kupongen.mjs, public/samtal.js); utan den
// ser var och en bara sina egna kryss tills kupongen sparas.

module.exports = {
  enabled: true,
  endpoint: 'https://profeterna-kupong.fritid-moln.workers.dev/kupong',
  // Den publicerade sajten, som tjänsten och scripts/analyser/skriv.mjs läser.
  site: 'https://tomaslaino.github.io/Profeterna',
  gang: [
    { id: 'DL', namn: 'Daniel Laino', bild: 'profeterna/laino.jpg' },
    { id: 'DT', namn: 'Daniel Tejder', bild: 'profeterna/teijder.jpg' },
    { id: 'DJ', namn: 'Daniel Johansson', bild: 'profeterna/johansson.jpg' },
  ],
  regel: {
    pris: 288,
    matcher: 13,
    system: [
      { hel: 0, halv: 7, rader: 16 },
      { hel: 3, halv: 3, rader: 24 },
      { hel: 4, halv: 0, rader: 9 },
      { hel: 4, halv: 4, rader: 144 },
    ],
  },
  efterAvspark: 30,
  rummet: 'wss://profeterna-rummet.fritid-moln.workers.dev/rum',
};
