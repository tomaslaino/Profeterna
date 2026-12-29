'use strict';

// ============================================================================
// Utvärderingen efter omgången och lärdomarna (2026-12-27, gängets önskemål:
// "Varför prickade vi inte de matcher som vi missade. Vad var förklaringen, och
// hur hade vi kunnat göra annorlunda. Slutsatserna ska gå in i en loop-feed som
// påverkar analyserna till kommande matcher").
//
// Datorn skriver den en gång per omgång, när alla matcher är spelade, med Claude
// Code på användarens konto (scripts/analyser/skriv.mjs):
//   1. Missarna (src/analyser/utvardering.mjs): ett anrop per match som gänget
//      missade. Claude får det som gick att veta före avspark (tecknen ur lagens tidigare
//      matcher i src/analyser/tecken.mjs, tidningen, poddarna och analysen), chanserna
//      och matchrapporten med alla avslut och referatet, och skriver en rubrik, hur matchen
//      gick, upp till tre tecken som gänget gick förbi och det som talade för dem. Sedan läses alla
//      texterna igenom tillsammans i ett anrop, som också skriver om träffarna och slutsatsen
//      om omgången.
//   2. Lärdomarna (src/analyser/lardomar.mjs): de som finns prövas på omgången,
//      och högst nyaPerOmgang nya föreslås och prövas direkt på äldre omgångar.
//      De som gäller går in i underlaget till nästa analyser.
//
// Efterklokhet är den stora risken: Claude vet hur det gick. Därför
//   - innehåller underlaget om läget före avspark bara det som var känt då: matcher som
//     var slut, och tidningen och poddarna som de stod i repot när matchen började,
//   - får Claude svara att inget tecken fanns, och då räknar koden domen (otur, rimligt
//     eller chansning) ur chanserna före avspark (domen i utvardering.mjs),
//   - prövas lärdomarna av ett anrop som inte får se resultaten, och rätt och
//     fel räknas av koden mot chansen före avspark, som gängets poäng.
// ============================================================================

module.exports = {
  model: 'claude-opus-5-5',
  effort: 'medium',
  timeoutMs: 420000,
  attempts: 3,

  // Så länge väntar utvärderingen efter att omgången är klar (journalen skriver klar när
  // den sista matchen är avgjord), så att referaten har hunnit komma.
  vantaTimmar: 2,
  // En omgång som är äldre än så skrivs inte av sig själv.
  hogstDagar: 6,

  // ---------- tecknen på förhand ----------
  // Det som gick att veta om lagen före avspark, uträknat ur deras matcher den här säsongen (src/analyser/tecken.mjs).
  tecken: {
    // Höjs när en match sparas i korthet på ett annat sätt.
    version: 2,
    samtidigt: 5,
    pausSek: 40,
    taktMs: 170,
    // Kanterna, inläggen och hörnorna: så många av de senaste matcherna.
    senaste: 10,
    // Kort vila, i dagar.
    kortVila: 4,
    // Ny tränare: tog över för högst så många dagar sedan.
    nyTranare: 60,
    // Ordinarie: har startat minst den andelen av matcherna.
    ordinarie: 0.5,
    // Det vanliga per lag och match.
    // (780 matcher hösten 2026: ligorna, cuperna och Europa)
    snitt: { avslut: 13, inlagg: 2.4, fast: 1.8, nick: 2.3, kontring: 0.4, kant: 2.2 },

    // Vågen (src/analyser/parametrar.mjs): så tydligt ska ett tecken vara för att räknas alls, och för att vara tydligt
    // (standardavvikelser från det vanliga).
    syns: 0.8,
    tydligt: 1.5,
    // En lång resa och ett grannmöte (kilometer fågelvägen), hård vind (kilometer i timmen i byarna) och regn (millimeter på två timmar).
    langResa: 200,
    granne: 30,
    blast: 45,
    regn: 0.6,
    // Det vanliga för ett lag och hur mycket lagen skiljer sig åt (438 matcher och 36 lag hösten 2026).
    vanligt: {
      poang: { sd: 1.3 }, hemma: 0.4, halvor: 0.5, kryss: 0.27, raddning: 0.67, underlage: 0.68, xg: 1.1,
      byten: { snitt: 3.4, sd: 2.4 }, ute: { snitt: 1.6, sd: 0.8 }, kort: { snitt: 2.1, sd: 0.4 }, bank: { snitt: 0.22, sd: 0.1 }, nara: { snitt: 0.655, sd: 0.052 },
      inlagg: { snitt: 2.5, gor: 0.83, slapper: 0.53 }, fast: { snitt: 1.8, gor: 0.54, slapper: 0.37 }, nick: { snitt: 2.3, gor: 0.75, slapper: 0.47 }, kontring: { snitt: 0.42, gor: 0.19, slapper: 0.19 }, kant: { snitt: 2.2, gor: 0.79, slapper: 0.48 },
    },
    // Strecken i tabellen som något står på spel vid: den sista platsen ovanför.
    streck: {
      pl: [{ plats: 1, namn: 'förstaplatsen' }, { plats: 4, namn: 'platserna till Champions League' }, { plats: 17, namn: 'nedflyttningsstrecket' }],
      ch: [{ plats: 2, namn: 'de direkta uppflyttningsplatserna' }, { plats: 8, namn: 'kvalplatserna' }, { plats: 21, namn: 'nedflyttningsstrecket' }],
      l1: [{ plats: 2, namn: 'de direkta uppflyttningsplatserna' }, { plats: 6, namn: 'kvalplatserna' }, { plats: 20, namn: 'nedflyttningsstrecket' }],
      l2: [{ plats: 3, namn: 'de direkta uppflyttningsplatserna' }, { plats: 7, namn: 'kvalplatserna' }, { plats: 22, namn: 'nedflyttningsstrecket' }],
    },
  },

  // ---------- missarna ----------
  // Bara för en match utan både avslut och referat i matchrapporten.
  tools: ['WebSearch', 'WebFetch'],
  ord: { rubrik: 6, forklaring: 60, tecken: 32, emot: 28 },
  // Så många tecken får en miss ha: de som hör ihop med hur matchen avgjordes, det viktigaste först.
  hogstTecken: 3,
  // Tecknet som gänget gick förbi, i ett ord. Orden står i rödpenna på sajten (DOM i public/rum-utvardering.js).
  slag: {
    trotthet: 'Vilan', slitna: 'Speltiden', resan: 'Resan', planen: 'Planen', vadret: 'Vädret', grannar: 'Grannmötet',
    tranare: 'Tränarbytet', elvan: 'Laguttagningen', backlinjen: 'Backlinjen', borta: 'Frånvaron', tillbaka: 'Återkomsten', malskytten: 'Målskytten', malvakten: 'Målvakten', bank: 'Inhopparna',
    form: 'Formen', sviten: 'Sviten', spelet: 'Spelet', tur: 'Turen', spelschemat: 'Spelschemat', nivan: 'Nivån',
    motstand: 'Motståndet', uppstallning: 'Uppställningen', bollen: 'Bollinnehavet', inlagg: 'Inläggen', kanten: 'Kanten', fasta: 'Hörnorna', luften: 'Luftspelet', kontring: 'Kontringarna', lagena: 'Skottlägena',
    forst: 'Första målet', halvlekarna: 'Halvlekarna', slutet: 'Slutminuterna', korten: 'Korten', straffarna: 'Straffarna', domaren: 'Domaren',
    motena: 'Mötena', kryssen: 'Kryssen', laget: 'Tabelläget', nasta: 'Nästa match', oddsen: 'Oddsen', folket: 'Folket',
  },
  // Domen när inget tecken fanns.
  domar: { otur: 'Otur', rimligt: 'Rimligt', chansning: 'Chansning' },
  // Otur: kupongens tecken hade minst så stor chans (procent).
  oturFran: 60,
  // Chansning: under den gränsen, och lika många andra tecken hade minst så många procent större chans.
  chansning: 10,

  missPrompt: `Matchfixarna är ett gäng svenska kompisar som tippar engelsk fotboll tillsammans. Omgången är spelad, och du går igenom en match som de missade. De såg den inte. De vill förstå matchen på riktigt: vad som hände, varför det blev så, och vilka tecken som fanns på förhand och som de gick förbi. De kan sin fotboll, så det självklara ("de var inte tillräckligt effektiva") är bortkastade ord. Berätta något de inte visste.

Du får JSON:
- före_avspark: det som gick att veta när de tippade.
  - vågen: alla tecken som koden har räknat fram ur lagens matcher, vädret, domaren, oddsen och svenska folkets tips, det tydligaste först, med vilket lag vart och ett talar för. Tydligheten säger hur långt från det vanliga det är, inte om det betydde något den här gången.
  - siffrorna: mer om båda lagen, som vågen är räknad på.
  - analysen: texten de läste innan de tippade.
  - tidningen och poddarna: det supportrarna, lokaltidningarna och klubbarna sa dagarna före. Här finns ofta det som ingen siffra visar: bråk, trötthet, en ny roll, en spelare som är halvskadad.
- tipsen: gängets kupong, var och ens tips och analysens.
- matchen: matchrapporten – målen, korten, startelvorna, statistiken, alla avslut minut för minut och oftast ett referat.

Gör så här:
1. Läs först matchen, minut för minut. Vad avgjorde? När vände det, eller varför vände det aldrig? Vem fick lägena, och var kom de ifrån?
2. Gå sedan igenom hela vågen, uppifrån och ned, och tidningen och poddarna. Fråga om varje tecken: syntes det här i matchen? Välj de tecken som hör ihop med det du såg, högst tre. Två tecken som tillsammans förklarar något är mer värda än ett ensamt. Börja överst i vågen: ett tydligt tecken som talade åt det håll matchen gick och som syntes i den går före ett svagare och före ett som du själv räknar fram ur siffrorna. Hoppar du över ett sådant ska det vara för att det inte syntes. Vilan, tränarbytet och turen är inte finare än de andra: var skotten kommer ifrån, målvakten, inhopparna, bollinnehavet, backlinjen, vädret, resan eller vem som brukar göra första målet är minst lika bra när det syntes i matchen.
3. Skriv till sist vad som talade för laget vi trodde på, så att det går att förstå varför vi tippade som vi gjorde.

Ett tecken duger bara om allt det här stämmer:
- Det står i före_avspark, och det pekar åt det håll matchen gick. Vid oavgjort räcker det att det talar mot laget vi trodde på, eller för krysset.
- Det syntes i matchen. En trött motståndare duger om laget tappade i andra halvlek, inte om det förlorade på en tidig hörna. Regnet duger om det märktes, inte för att det regnade.
- Det är tydligt, eller en händelse som betyder något i sig, som en ny tränare eller en målvakt som är borta.
- Det säger något som tabellen och oddsen inte redan säger.
Stod tecknet i analysen räknas det också: då läste vi det men tog inte hänsyn till det, och det säger du. Finns inget som duger är listan tom. Det är ett bra svar: ibland fanns inget att se.

Svara bara med JSON, utan något före eller efter:
{"rubrik": "…", "förklaring": "…", "tecken": [{"slag": "…", "text": "…"}], "emot": "…", "källor": [{"n": 1, "url": "…", "källa": "…", "rubrik": "…"}]}

rubrik: matchen i högst sex ord, som en rubrik i en bra sporttidning: konkret, gärna med en bild eller en siffra, aldrig ett omdöme. "En hörna på hela kvällen", inte "Ineffektivt Stoke föll tungt".

förklaring: hur matchen gick och varför, tre till fyra meningar, högst 60 ord. Börja med det som är mest intressant, inte med vad vi tippade (det står bredvid). Ta med minst en konkret detalj ur matchrapporten som man inte ser i resultatet: en minut, ett läge, en räddning, ett byte, var skotten kom ifrån. Förklara varför det blev så, inte bara att det blev så. Det som hände i matchen kommer bara ur matchrapporten.

tecken: högst tre, det viktigaste först. slag är ett av orden {SLAG}. "motstand" är när lagens sätt att spela passade varandra illa och inget annat ord säger det bättre. Varje slag får bara stå en gång. text: högst 32 ord, en eller två meningar. Säg det uträknade så att det fastnar, och sedan vad det gjorde med just den här matchen. Säg aldrig bara att vi trodde på det andra laget ändå: det vet vi. Den som läser ska känna igen tecknet nästa gång. Var konkret: vilket lag, vilken spelare, hur det hade gått förut. Säg vad som gick att se, inte hur vi borde ha tippat: ingenting om garderingar, spikar eller tecken på kupongen.

emot: det tydligaste som talade för laget vi trodde på, en mening, högst 28 ord. Rakt och utan ursäkter.

källor: bara sidor med adress i underlaget som du hänvisar till med hakparentes, "enligt tränaren [1]". Oftast behövs ingen.

{SPRAK}

Så här kan det låta (påhittade matcher):
{"rubrik": "Fjorton inlägg till ingen", "förklaring": "Norwich slog fjorton inlägg i andra halvlek och nådde en medspelare med två. Luton hade tre mittbackar som stod kvar i straffområdet och nickade undan allt. Båda målen kom i stället från andra hållet: Doughty fick springa fritt på vänsterkanten i den 23:e och den 61:a minuten, bakom en ytterback som var på väg framåt.", "tecken": [{"slag": "kanten", "text": "Norwich hade släppt till fler avslut längs sin högerkant än något annat lag vi hade på kupongen. Luton anfaller mest just där, och båda målen kom den vägen."}, {"slag": "malskytten", "text": "Sargent hade inte gjort mål på åtta matcher. Han var den enda som mötte inläggen, och han vann en nickduell."}], "emot": "Norwich hade vunnit fem av sex hemma och hade alla ordinarie med från start.", "källor": []}
{"rubrik": "Benen tog slut efter en timme", "förklaring": "Derby ledde i paus och hade kunnat göra två till: ett skott i ribban och ett frilägesavslut som målvakten tog med foten. Efter en timme kom laget inte längre ur sin egen planhalva. Hull bytte in tre spelare, och två av dem låg bakom målen i den 74:e och den 88:e minuten.", "tecken": [{"slag": "slitna", "text": "Derby spelade sin femte match på två veckor, och sju av spelarna hade gått varje minut. Det var de sju som jagade bollen den sista halvtimmen."}, {"slag": "bank", "text": "Inhopparna i Hull hade gjort nio mål under hösten, dubbelt så många som i ett vanligt lag. Här kom båda målen från bänken."}], "emot": "Derby hade gjort första målet i fjorton av nitton matcher och nästan alltid vunnit då.", "källor": []}
{"rubrik": "Ett skott i stolpen, ett i mål", "förklaring": "Reading sköt nitton gånger, elva av dem inifrån straffområdet, och träffade stolpen i den 12:e minuten. Barnsley kom över mittlinjen med bollen fyra gånger i andra halvlek. En av gångerna tog skottet på en försvarare och ändrade riktning.", "tecken": [], "emot": "Reading var utvilat, hade alla ordinarie med och hade skapat mer än motståndarna i fem matcher i rad.", "källor": []}`,

  // Språket i texterna, för både den som skriver och den som läser igenom.
  sprak: `Språket: skriv som när ni pratar igenom matchen dagen efter, lugnt och rakt på sak. "Vi" är gänget. Vanlig svenska i hela meningar, inte översatt engelska och inte protokollsvenska.
- Vi tippade, men skälen i analysen är analysens. Varför vi tippade som vi gjorde vet du bara om det står i anteckningarna. Skriv alltså "Vi trodde på Stoke, precis som analysen", inte "Vi trodde på Stoke eftersom Wrexham hade många skadade".
- Överdriv inte. Två matcher är inte "brukar", tre av fem är inte "nästan alltid", och 40 procent mot 31 är inte "lika gärna".
- Den som läser såg inte matchen. Presentera en spelare med vad han gjorde, och nämn högst två spelare i samma text.
- Säg vem som gjorde vad. "Det", "den" och "de" ska bara kunna syfta på en sak.
- Välj verb framför substantiv: "laget brukar tappa efter paus", inte "tappet efter paus är ett mönster".
- Rak ordföljd. Skriv ut har och hade: "Lincoln hade ofta spelat oavgjort", inte "Lincoln ofta spelat oavgjort".
- Fotbollssvenska: ett lag håller nollan eller släpper in mål i varje match, det har inte "matcher utan nolla". Försvarare täcker skott, de gör inga "block". Målvakten räddar allt som kommer på mål. Skriv den här säsongen, inte i år.
- Säg vem vi trodde på med lagets namn ("vi trodde på Stoke", "vi trodde att Stoke skulle vinna eller spela oavgjort"), inte med tecken på kupongen. Ordet tecken använder du bara om det som gick att se på förhand, och helst inte alls.
- Skriv om uträkningarna som en människa: "gjort sju mål fler än chanserna var värda", "bara vunnit två av sexton matcher efter kort vila". Skriv resultat i löpande text som "tre vinster och ett kryss", och runda av decimaler till hela tal.
- Undvik orden utfall, sannolikhet, scenario, leverera, dominera, straffa (om annat än straffsparkar), "mot spelets gång", "i slutändan" och "när det kom till".
- Tal bara så som de står i underlaget, högst två i en mening, och aldrig poäng per match: säg vinster, kryss och förluster. En jämförelse i tal är bra när den är själva tecknet: "vunnit fem av nio efter en veckas vila men bara två av sexton efter kortare". Aldrig xG. Inga skämt, inga råd om nästa omgång, inga listor och inget semikolon. Citera inte, och använd inga citattecken i texterna.`,
  // Ord som ger en omskrivning.
  undvik: ['utfall\\w*', 'sannolikhet\\w*', 'scenario\\w*', 'levere\\w+', 'dominera\\w*', 'xG', 'mot spelets gång', 'i slutändan', 'när det kom till', 'block', 'hemmafavorit\\w*', 'bortafavorit\\w*', 'utan nolla', ';', '(?:hel|halv)?garder\\w*', 'spik\\w*'],

  // ---------- genomläsningen och slutsatsen ----------
  // Missarna skrivs en och en. Sedan läses alla igenom tillsammans, så att de går att förstå utan
  // underlaget och inte upprepar varandra, och slutsatsen om hela omgången skrivs.
  slutsats: {
    effort: 'high',
    ord: { rubrik: 6, slutsats: 65, traff: 30 },
    // Så många träffar berättas det om, där tecknen pekade rätt eller där vi hade tur. Claude väljer bland dem som hade
    // mindre chans än så i procent, och alltid bland minst så många av de osäkraste.
    traffar: 3,
    traffUnder: 70,
    minstTraffar: 5,
    // Så många av de senaste omgångarna får Claude se.
    tidigare: 4,
    prompt: `Du är redaktör. Matchfixarna, ett gäng svenska kompisar som tippar engelsk fotboll tillsammans, läser det här dagen efter omgången. De såg inte matcherna. Någon har skrivit om varje missad match för sig. Du läser alla texterna i följd, gör språket bättre, skriver om träffarna och drar slutsatsen om hela omgången.

Du får JSON:
- omgången: hur många rätt kupongen gav, hur många chanserna före avspark gav vid handen (väntat), och hur det svängde under kvällen: som mest rätt just nu och när, och de sista ändringarna.
- var_och_en: hur många rätt var och en hade på sin egen rad, och vilka av missarna de själva hade rätt på.
- träffarna: matcherna vi hade rätt på, med chansen och tecknen före avspark, det tydligaste först, och vilket lag vart och ett talar för.
- tidigare_omgångar: samma siffror för omgångarna före, och vilka tecken vi gick förbi då (när det är skrivet).
- missarna: texterna.

Svara bara med JSON:
{"rubrik": "…", "slutsats": "…", "träffar": [{"nr": 2, "text": "…"}], "texter": [{"nr": 6, "rubrik": "…", "förklaring": "…", "tecken": [{"slag": "…", "text": "…"}], "emot": "…"}]}

texter: alla missarna, i samma ordning och med samma tecken i samma ordning. Skriv om det som är stelt, otydligt eller låter översatt, och låt det som redan är bra stå. Uppgifterna får inte ändras, och inget nytt får läggas till. Behåll de konkreta detaljerna och namnen: det är de som gör det läsvärt. Byt aldrig ut en spelare mot "en av spelarna", eller en siffra mot "flera". Börjar flera texter likadant, eller säger de samma sak med samma ord, formulerar du om någon av dem. rubrik högst sex ord, förklaring högst 60, varje tecken högst 32, emot högst 28.

träffar: två eller tre av träffarna, de som är mest intressanta: där tecknen före avspark pekade rätt, eller där vi hade tur. En eller två meningar var, högst 30 ord. Säg vad som gick att se, eller att det var tur. Bygg bara på det som står om matchen i träffarna. Nämn det tecken som är roligast att känna till, inte alltid det första.

rubrik: hela omgången i högst sex ord, som en rubrik i en bra sporttidning. Konkret, inget omdöme.

slutsats: vad omgången lär oss, två till fyra meningar, högst 65 ord. Den står överst, och antalet rätt och det väntade antalet står redan bredvid, så upprepa inte dem. Börja med det som var gemensamt för missarna, så konkret att det går att leta efter nästa gång. Har de inget gemensamt säger du det, och vilket tecken som var tydligast. Väg in träffarna: pekade samma sorts tecken rätt där? Syns samma sak i en tidigare omgång säger du det. Var ärlig om turen, åt båda håll. Skriv ingenting om garderingar eller hur kupongen borde ha sett ut, och lova ingenting.

{SPRAK}`,
  },

  // ---------- granskningen ----------
  // Varje färdig text läses mot hela underlaget av ett anrop som bara letar sakfel.
  granskning: {
    effort: 'medium',
    prompt: `Du är faktagranskare. Du får JSON med underlaget om en fotbollsmatch och texterna om varför ett gäng svenska kompisar missade den när de tippade. "Vi" i texterna är gänget. Gå igenom texterna påstående för påstående och leta sakfel:
- något som inte står i underlaget eller säger emot det: målens ordning och ställningen, vem som gjorde vad, minuten, hur många, vilket lag som spelade hemma
- en överdrift: "brukar", "alltid", "alla", "sällan" eller "lika gärna" när underlaget säger något mindre
- ett skäl som läggs i gängets mun fast det bara står i analysen
- något i tecken eller emot om läget före matchen som inte står i före_avspark, eller som står där men säger något annat: fel lag, fel kant, fel antal matcher, en spelare som inte var borta eller inte var tillbaka. Chanserna laget släpper till längs den egna högerkanten kommer från motståndarens vänster.
- ett tecken som sägs ha synts i matchen fast matchrapporten inte visar det
Allt i före_avspark var känt när de tippade, också vågen, siffrorna, tidningen och poddarna. Det som står där får stå i tecken och emot.

Svara bara med JSON:
{"fel": ["…"], "rubrik": "…", "förklaring": "…", "tecken": [{"slag": "…", "text": "…"}], "emot": "…"}

Finns inget sakfel är fel en tom lista, och texterna står kvar precis som de var. Ett tal som är avrundat till ett helt tal är inget fel. Annars rättar du dem med så få ändrade ord som möjligt, och inte längre än förut. Tecknen ska vara lika många, med samma slag i samma ordning. Tycke och smak rättar du inte. Läs till sist om den mening du har ändrat, så att den är lika lätt att läsa som förut.

{SPRAK}`,
  },

  // ---------- lärdomarna ----------
  lardomar: {
    effort: 'medium',
    // Högst så många som gäller samtidigt, och högst så många nya per omgång. Få, så att de
    // får plats i analysen och går att pröva. De flesta idéer håller inte mot de äldre
    // omgångarna, så Claude föreslår fler (forslag) och de bästa av dem som klarar sig sparas.
    hogst: 6,
    forslag: 4,
    nyaPerOmgang: 2,
    // En ny lärdom prövas direkt på så många av de senaste omgångarna, utan den hon kom ur.
    bakatOmgangar: 8,
    // Så många matcher får Claude i taget när en lärdom prövas.
    perAnrop: 14,
    // När en lärdom har gällt så många matcher avgörs den: stryks när tecknet hon pekade på
    // knappt har kommit oftare än chanserna sa (under strykUnder gånger slumpens vanliga
    // avvikelse), och håller när det har kommit klart oftare (minst hallerVid gånger). Hon måste också ha haft rätt oftare än
    // väntat i minst framat matcher efter omgången hon kom ur: den bästa av fyra idéer ser alltid
    // lite för bra ut bakåt. Däremellan prövas hon vidare. Också en som håller kan strykas senare.
    minstMatcher: 8,
    hallerVid: 1,
    strykUnder: 0.25,
    framat: 4,
    // Har hon inte gällt en enda match på så många omgångar stryks hon.
    vilarOmgangar: 6,
    // Så många strukna sparas, så att samma idé inte kommer tillbaka.
    strukna: 30,
    // Flest ord i när och då, och i meningen som står på sajten.
    ord: 25,
    ordMening: 24,
    // Så får facit låta: hur det gick i matcherna, med {N} där sajten skriver "5 av 10".
    facit: [
      'Favoriten vann {N} sådana matcher.', 'Favoriten förlorade {N} sådana matcher.', 'Laget vann {N} sådana matcher.', 'Laget förlorade {N} sådana matcher.',
      'Hemmalaget vann {N} sådana matcher.', 'Bortalaget vann {N} sådana matcher.', 'Det blev oavgjort i {N} sådana matcher.',
    ],
    // Det som gör meningen till statistik i stället för ett råd ger en omskrivning. (Siffrorna står i facit.)
    undvik: ['odds\\w*', 'chanserna (?:säger|sa|var)', 'procent\\w*', 'poäng per', 'villkor\\w*', '\\d+'],

    nyaPrompt: `Du hjälper ett gäng svenska kompisar, Matchfixarna, att tippa engelsk fotboll bättre. Före varje omgång skriver någon en analys per match, med ett tips. Nu är en omgång spelad, och du letar efter lärdomar som kan göra nästa omgångs analyser mer träffsäkra.

Du får JSON:
- matcherna: för varje match chanserna före avspark i procent, analysens tips och om det satt, resultatet, tecknen på förhand (uträknade ur lagens matcher före avspark) och, för gängets missar, tecknet som de gick förbi.
- gäller: lärdomarna som redan finns, med hur de har klarat sig.
- strukna: lärdomar som inte höll när de prövades, eller som nästan aldrig gällde någon match (varför).

En lärdom är en regel för en sorts match: när något känt före avspark ser ut på ett visst sätt kommer ett visst tecken oftare än chanserna säger.

Svara bara med JSON:
{"nya": [{"när": "…", "då": "…", "slag": "…", "mening": "…", "facit": "…", "matcher": [3, 7]}]}

när: hur man känner igen matchen före avspark, som en hel mening, högst 25 ord: "Favoriten har gjort minst fem mål fler än chanserna var värda den här säsongen." Det ska gå att avgöra med ja eller nej ur tecknen på förhand och chanserna, och två personer ska svara lika. Säg därför gränsen: hur många mål, matcher, dagar eller poäng. Går det inte att räkna, som en ny tränare eller en målskytt som är borta, säger du exakt vad som räknas.
då: vilket tecken som är troligare än chanserna säger, och varför, som en hel mening, högst 25 ord. Ett enda tecken: hemmalaget vinner, det blir oavgjort eller bortalaget vinner. Det ska framgå av när vilket det blir.
slag: vad lärdomen handlar om, ett av orden {SLAG}. "trotthet" är vilan, åt båda hållen, "motstand" är när motståndarens sätt att spela passar laget, "laget" vad som står på spel, "slutet" att ett lag brukar tappa eller avgöra sent, "form" att spelet är bättre eller sämre än resultaten, "tur" att målen är fler eller färre än chanserna. Ordet står som rubrik på sajten.

mening och facit är det enda gänget ser av lärdomen. De har inte läst när och då, och de kan ingen statistik. De ska förstå den direkt, första gången de läser den, och veta vad de ska se upp med.

mening: rådet, så som du säger det till en kompis på puben, två korta meningar, högst 24 ord. Säg först vilka lag det gäller och vad det är med dem, och sedan vad som brukar hända. Skälet ska framgå. Inga siffror och ingenting om odds. Gränsen i när gör du om till vanliga ord: minst sju mål fler än chanserna var värda är "har haft tur med målen", fem dagars vila är "har fått vila". Skriv "oftare än man tror", inte "ofta" eller "alltid". Jämför aldrig utan att säga med vad: inte "är sämre efter längre vila" utan "spelar bäst när matcherna kommer tätt".

facit: hur det gick i matcherna som lärdomen gällde. Välj den av de här meningarna som säger samma sak som då, ordagrant och med {N} kvar, så fyller datorn i "5 av 10":
{FACIT}
"Laget" är laget som mening handlar om. "Förlorade" betyder att motståndaren vann, inte att det blev oavgjort.

Så här kan mening och facit låta:
- tur: "Se upp med favoriter som har haft tur med målen. De är sämre än tabellen visar och förlorar oftare än man tror." – "Favoriten förlorade {N} sådana matcher."
- tranare: "Lag som nyss har bytt tränare börjar med att täta försvaret. Därför blir det oavgjort oftare än man tror." – "Det blev oavgjort i {N} sådana matcher."
- borta: "En favorit utan sin bästa målskytt har svårt att få hål på motståndaren. Därför förlorar den oftare än man tror." – "Favoriten förlorade {N} sådana matcher."
- trotthet: "Vissa lag är mycket bättre när de har fått vila. Möter ett utvilat sådant lag en favorit vinner det oftare än man tror." – "Laget vann {N} sådana matcher."
Så här får de inte låta: "Favoriter spelar oavgjort oftare än oddsen säger när de brukar vara sämre efter längre vila." Det är en uträkning, inte ett råd, och ingen förstår den.

matcher: numren på matcherna i omgången som lärdomen kommer ur.

Regler:
- Högst {ANTAL} nya. En lärdom behöver inte vara säker: den prövas mot de tidigare omgångarna innan den får någon tyngd. Men den ska ha ett skäl i matcherna, och den ska gå att ha fel om. Bara om omgången inte ger något sådant svarar du med en tom lista.
- Titta lika mycket på det som satt som på det som missades. Säger tre matcher emot lärdomen för varje som talar för den är den ingen lärdom.
- En match där utfallet var otur lär inget. Bygg ingen regel på den.
- Allmän: inga namn på lag, spelare eller tränare. Den ska gälla i en till fyra matcher de flesta omgångar: gäller den sällan går den inte att pröva, och gäller den hälften av matcherna säger den ingenting.
- Utgå från tecknen som gänget gick förbi, och se efter om samma tecken pekade rätt i de andra matcherna också. En regel som bara bygger på hur stor chansen var räcker inte.
- Välj olika sorters tecken till de olika lärdomarna: vilan, tränarbytet, spelarna som är borta eller tillbaka, uppställningen, inläggen och kanterna, turen, målen efter paus.
- Inget som alla redan vet eller som inte går att ha fel om ("en favorit kan förlora", "gardera jämna matcher").
- Inte samma sak som någon som redan gäller eller är struken, inte heller med andra ord.

Skriv vanlig svenska i hela meningar, inte översatt engelska: favoriten och motståndaren, inte underdogen, och skadelistan är lång, inte att oddsen straffar den.`,

    provPrompt: `Du får en lista med lärdomar om fotbollsmatcher och en lista med matcher, med det som var känt om dem före avspark: chanserna i procent, tecknen på förhand (uträknade ur lagens matcher) och analysen. Du ska avgöra vilka matcher varje lärdom gäller. Du vet inte hur matcherna slutade, och ska inte gissa.

En lärdom gäller en match bara när villkoret (när) är tydligt uppfyllt av det som står om matchen. Står det en gräns i villkoret kontrollerar du talet för varje lag i varje match. Är det oklart, eller står det inget om saken, gäller den inte. De flesta matcher ska inte vara med.

tecken är det enda tecken som lärdomen (då) pekar på i just den matchen: "1" hemmalaget vinner, "X" oavgjort, "2" bortalaget vinner.

Svara bara med JSON, med lärdomens id som nyckel och en tom lista när den inte gäller någon match:
{"L1": [{"match": 4, "tecken": "X"}], "L2": []}`,
  },

  // Så här får analysen tecknen på förhand (src/analyser/artikel.mjs), efter matchens siffror.
  teckenTillAnalysen: `Tecknen på förhand (JSON), uträknade ur båda lagens matcher den här säsongen, vädret, domaren och hur oddsen har rört sig. Under "alla tecken" står allt som sticker ut, det tydligaste först, med laget det talar för: vila och resor, tränare, frånvaro, målvakt, form och tur (målen mot vad chanserna var värda), varifrån skotten kommer, bollinnehav, hörnor och nickar, första målet och slutminuterna, inhopparna, uppställningen, vad som står på spel, vädret, domaren och vad svenska folket tror. Under lagen står detaljerna. Chanserna laget släpper till längs den egna högerkanten kommer från motståndarens vänster.
Gänget missar oftast matcher för att sådana tecken går dem förbi. Leta därför efter det tecken som talar tydligast mot favoriten, och kontrollera det mot det du läser. Väg in det när du väljer tecken, och säg det rakt ut i tipset, med lagets eller spelarens namn, också när du ändå tror på favoriten. Finns inget tydligt behöver du inte nämna något. Skriv om siffrorna med vanliga ord, och skriv aldrig om uträkningen.`,

  // Så här får analysen lärdomarna (src/analyser/artikel.mjs). Läggs sist i frågan, efter
  // matchens siffror.
  tillAnalysen: `Lärdomar ur tidigare omgångar (JSON). De gäller bara tipset, aldrig artikeln. Stämmer "när" in på den här matchen väger du in "då" när du väljer tecken: en lärdom som håller väger tyngre än en som prövas, och "hittills" säger hur ofta tecknet har kommit när lärdomen gällde, mot hur ofta chanserna räknade med det. Stämmer den inte in bortser du från den. Nämn aldrig lärdomarna i texten. Skriv i "tips" också "lärdomar": en lista med id för dem som stämde in på matchen, eller en tom lista.`,

  // ---------- om det hjälper ----------
  // Analysernas tips mot chanserna före avspark (rätt minus väntat), före och efter att
  // lärdomarna började gälla. En skillnad mindre än så många gånger slumpens vanliga
  // avvikelse, eller färre matcher än så, är inget besked.
  matning: { minstMatcher: 100, sakerVid: 2 },

  promptVersion: '2026-12-28.1',
};
