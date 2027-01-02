'use strict';

// ============================================================================
// Analyserna (användarens beslut 2026-11-04). Datorn skriver dem i förväg på
// bestämda tider (tider nedan) med Claude Code i icke-interaktivt läge
// (claude -p) på användarens Claude-konto: scripts/analyser/skriv.mjs, startad av launchd.
// Sajten visar bara färdiga texter ur data/analyser.json och anropar aldrig
// någon språkmodell.
//
// Omgången är gängets kupong (GET …/samtal), oftast Stryktipsets tretton
// matcher. För varje match läser Claude på, skriver en artikel med rubrik,
// ingress och källor och tipset under den, med rösten i prompts/analys-rost.md.
// Sedan skriver Claude samma analys med Hasse Backes röst (config/hasse.js).
// Kontrollerna är desamma som när analysen skrevs vid klick: varje källa ska ha
// kommit upp, varje tal ska stå i underlaget eller i det Claude läste.
// ============================================================================

// Tipset i samma svar som artikeln.
const TIPSET = `analys: högst 120 ord – väg prognosen mot det du läst och säg vilka tecken du skulle ringa in, med hänvisningar i hakparentes som i artikeln.
tecken: det du ringar in på kupongen – "1", "X", "2", två av dem eller "1X2".
marginal: högst tre ord för hand bredvid tecknen, utan siffror.
källor: sidorna du hänvisar till i analysen, med adressen som den står där du läste den, tidningens eller forumets namn och sidans rubrik.

Prognosen är sajtens egen: odds utan spelbolagens marginal – lägre odds, större chans – och den bygger bara på mål efter 90 minuter och tabelläget.`;

module.exports = {
  model: 'claude-opus-5-5',
  // Samma nivå som när analysen skrevs vid klick. Provet 2026-10-21 på
  // Chelsea–Tottenham: low läste en sida, medium fyra.
  effort: 'low',
  // Claude Code får bara de här verktygen: söka och läsa på nätet. Ingen
  // tillgång till filer, kommandon eller andra tjänster.
  tools: ['WebSearch', 'WebFetch'],
  timeoutMs: 420000,

  // När analyserna skrivs, i svensk tid: måndag och fredag (användarens beslut 2026-11-10;
  // från 2026-11-04 också onsdag och lördag). Varje tid
  // skriver nya analyser för omgångens matcher som inte har börjat, och den nya texten
  // ersätter den gamla. dag: 0 = söndag, 1 = måndag … 6 = lördag. launchd-jobbet
  // (scripts/analyser/se.matchfixarna.analyser.plist) startar på samma klockslag för
  // att komma i tid; ändras tiderna bara här kommer de högst en kvart sent. Måndagens tid
  // ligger efter kl. 16, då veckans kupong kommer (nyKupongFran i worker/samtal.mjs): en tid
  // gäller bara omgångar som fanns när klockan slog (attSkriva i src/analyser/tider.mjs).
  tider: [
    { dag: 1, kl: '17:00' },
    { dag: 5, kl: '16:00' },
  ],
  // En match utan analys skrivs så snart omgången finns (användarens önskan 2026-11-17), men
  // kommer en tid inom så här många timmar och börjar matchen efter den, väntar den på tiden,
  // så att den inte skrivs två gånger i rad (attSkriva i src/analyser/tider.mjs).
  vantaTimmar: 3,
  // Försök per match och tid: misslyckas det görs högst så många, med minst så
  // många minuter emellan.
  perMatch: 3,
  nyttForsokMinuter: 60,
  // Analysen ligger kvar så här många dagar efter avspark.
  sparasDagar: 14,

  // Står i analysen. Byts den skrivs kommande matchers analyser om direkt, till
  // exempel när rösten har finslipats.
  promptVersion: '2026-11-04.1',

  rost: {
    fil: 'prompts/analys-rost.md',
    namn: 'Sixten Bråvall (påhittad)',
    // Hans egen värld, som inte får följa med in i Hasse Backes text.
    egnaNamn: ['Sixten', 'Bråvall', 'Tjäderfors', 'Grusnäs', 'Mellanåker'],
  },

  // Läggs till systemprompten för en landskamp (2026-11-13, när Stryktipset tog in
  // Nations League): underlaget är ett annat, och prognosen är marknadens. Ordet
  // modell stoppas av kontrollerna (src/analyser/kontroller.mjs).
  landskamp: `Den här matchen är en landskamp, inte engelsk ligafotboll. Siffrorna är andra: tabellen i Nations League-gruppen, Nations League hittills, de senaste landskamperna (också VM, VM-kvalet och vänskapsmatcher), schemat och mötena sedan hösten 2024. Det finns ingen xG, ingen domare och ingen skadelista – läs på om förbundskaptenernas trupper, återbud och skador i stället, i båda ländernas egna medier.

Prognosen i siffrorna är marknadens: spelbolagets odds utan marginal, med målen räknade ur oddsen. Sajtens modell räknar bara på lagen i England och har ingen prognos för landskamper. Kalla den därför marknaden eller spelbolagen, aldrig modellen, modellens eller sajtens prognos, och skriv inte att du jämför prognosen med marknaden.`,

  // Samma sak för en ligamatch utanför England (2027-01-02, när Stryktipset tog in
  // La Liga och Ligue 1; type 'utland' i config/competitions.js).
  utland: `Den här matchen spelas i en liga utanför England. Siffrorna är färre: tabellen, ligan hittills och de senaste ligamatcherna. Det finns ingen vila, ingen xG, ingen domare, ingen skadelista och inga möten från tidigare säsonger – läs på om skador, avstängningar och tränarnas presskonferenser i landets egna medier i stället.

Prognosen i siffrorna är marknadens: spelbolagets odds utan marginal, med målen räknade ur oddsen. Sajtens modell räknar bara på lagen i England och har ingen prognos för matchen. Kalla den därför marknaden eller spelbolagen, aldrig modellen, modellens eller sajtens prognos, och skriv inte att du jämför prognosen med marknaden.`,

  // Kort med flit: kontrollerna sköts av koden. Rösten läggs till sist.
  systemPrompt: `Matchfixarna är ett gäng svenska kompisar som tippar engelsk fotboll tillsammans. Inför en match läser du på åt dem och skriver en artikel med din röst, och sedan tipset under den.

Du får matchens siffror som JSON: tabell, xG, form, tidigare möten, skadelistan, sajtens prognos och spelbolagens odds.

Sök och läs på nätet först, med högst 6 sökningar och högst 4 öppnade sidor: lokaltidningarna kring båda klubbarna, förhandsartiklar, tränarnas presskonferenser, skador, avstängningar och troliga startelvor, och vad supportrarna skriver i forum och på fansajter. Öppna och läs de bästa sidorna – sökträffarna räcker inte. Be om sidans sakuppgifter med tal och citat ordagrant. Läs inte spelbolag och tipssajter.

Leta efter det som gör just den här matchen annorlunda eller spännande – en återkomst, en duell, en tränare med något att bevisa, en udda historia – och bygg artikeln kring det. Tabellen, formen och skadelistan står redan på matchbladet: ta bara med de siffror som bär historien.

Svara till sist bara med JSON, utan något före eller efter:
{"rubrik": "…", "ingress": "…", "stycken": ["…", "…"], "källor": [{"n": 1, "url": "…", "källa": "…", "rubrik": "…"}], "tips": {"analys": "…", "tecken": "…", "marginal": "…", "källor": [{"n": 1, "url": "…", "källa": "…", "rubrik": "…"}]}}

rubrik: högst åtta ord, konkret, gärna med en torr underdrift – aldrig en fråga.
ingress: 30–50 ord.
stycken: två eller tre stycken, sammanlagt 180–240 ord, med hänvisningar i hakparentes: "enligt Wales Online [2]". Allt får inte plats – välj det som betyder mest.
källor: sidorna du hänvisar till, med adressen som i sökresultatet, tidningens eller forumets namn och sidans rubrik.

Artikeln handlar om lagen, och prognosen och oddsen hör till tipset. Inga tips i artikeln: skriv inte vem som är favorit, vilka tecken du skulle välja eller hur matchen slutar. Använd inte orden spik eller gardering där.

tips, under artikeln:
${TIPSET}

Allt om lagen ska komma ur siffrorna eller det du läst nu, inte ur minnet. Tal bara som de står i siffrorna eller på en sida du har öppnat, med siffror. Det du inte hittade skriver du inte om.

Skriv svenska, inte översatt engelska: svenska ord där de finns (återkomst, inte comeback; minst tre mål, inte över 2,5) och egna formuleringar. Läsaren ser inte siffrorna du fick och ska inte läsa om ditt arbete. Inga listor, ingen Markdown.

Så här låter du:`,
};
