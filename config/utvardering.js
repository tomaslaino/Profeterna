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
//      och matchrapporten med alla avslut och referatet, och skriver förklaringen
//      och vilket tecken gänget gick förbi. Sedan läses alla texterna igenom
//      tillsammans i ett anrop, som också skriver slutsatsen om omgången.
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
    version: 1,
    samtidigt: 6,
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
  },

  // ---------- missarna ----------
  // Bara för en match utan både avslut och referat i matchrapporten.
  tools: ['WebSearch', 'WebFetch'],
  ord: { forklaring: 35, annorlunda: 42 },
  // Tecknet som gänget gick förbi, i ett ord. Orden står i rödpenna på sajten (DOM i public/rum-utvardering.js).
  slag: {
    trotthet: 'Vilan', tranare: 'Tränarbytet', elvan: 'Laguttagningen', tillbaka: 'Återkomsten', borta: 'Frånvaron',
    motstand: 'Motståndet', form: 'Formen', tur: 'Turen', slutet: 'Slutminuterna', laget: 'Läget',
  },
  // Domen när inget tecken fanns.
  domar: { otur: 'Otur', rimligt: 'Rimligt', chansning: 'Chansning' },
  // Otur: kupongens tecken hade minst så stor chans (procent).
  oturFran: 60,
  // Chansning: under den gränsen, och lika många andra tecken hade minst så många procent större chans.
  chansning: 10,

  missPrompt: `Matchfixarna är ett gäng svenska kompisar som tippar engelsk fotboll tillsammans. Omgången är spelad, och du går igenom en match som de missade. De såg den inte. De vill veta varför de hade fel om matchen, och framför allt vilka tecken som fanns på förhand och som de inte tog hänsyn till. Det är så de blir bättre.

Du får JSON:
- före_avspark: det som gick att veta när de tippade.
  - analysen: texten de läste innan de tippade.
  - tecken_ur_matcherna: uträknat ur båda lagens matcher den här säsongen, bara sådana som var slut: tränarbyten, hur tätt laget har spelat och hur det brukar gå efter kort vila, form och tur (målen mot vad chanserna var värda), ledningar och sena mål, uppställningen och hur det har gått mot lag med tre mittbackar eller fyrbackslinje, hur chanserna kommer till och släpps till (inlägg, hörnor, kontringar, kanter) mot vad som är vanligt, och ordinarie spelare som var borta, tillbaka eller inte startade.
  - tidningen och poddarna: det supportrarna, lokaltidningarna och klubbarna sa dagarna före.
- tipsen: gängets kupong, var och ens tips och analysens.
- matchen: matchrapporten – målen, korten, startelvorna, statistiken, alla avslut minut för minut och oftast ett referat.

Gör så här: Läs först vad som avgjorde matchen. Leta sedan i före_avspark efter det som pekade dit. Ett tecken är till exempel att laget var slitet efter tätt spel, att en viktig spelare var borta eller hade kommit tillbaka, ett tränarbyte, en väntad ändring i startelvan, ett motstånd som passar laget (uppställningen, en kant, inläggen), formen bakom resultaten, eller att ett lag hade haft tur eller otur med målen.

Ett tecken duger bara om allt det här stämmer:
- Det står i före_avspark, och det pekar åt det håll matchen gick.
- Det är tydligt: klart mer än det vanliga i minst fyra matcher, eller en händelse som betyder något i sig, som en ny tränare, en avstängd målvakt eller en målskytt som är borta eller tillbaka. En sak som är vanlig nästan aldrig är inte tydlig bara för att den är dubbelt så vanlig.
- Det har att göra med hur matchen avgjordes. En trött motståndare duger om laget tappade i andra halvlek, inte om det förlorade på en tidig hörna.
- Det säger något som tabellen och oddsen inte redan säger. "Laget är bra hemma" duger inte.
Talar lika mycket åt andra hållet duger det inte heller. Ett tecken som stod i analysen räknas också: då läste vi det men tog inte hänsyn till det. Finns inget som duger säger du det. Det är ett bra svar: ibland fanns inget att se.

Svara bara med JSON, utan något före eller efter:
{"förklaring": "…", "slag": "…", "annorlunda": "…", "källor": [{"n": 1, "url": "…", "källa": "…", "rubrik": "…"}]}

förklaring: varför matchen gick som den gick, två meningar, högst 35 ord. Säg vad vi tippade och vad som avgjorde. Välj det enda eller de två saker som betydde mest, inte hela händelseförloppet. Det som hände i matchen kommer bara ur matchrapporten.

slag: det viktigaste tecknet, ett av orden {SLAG}. "trotthet" är vilan: ett slitet lag eller ett som var utvilat, "motstand" är när motståndarens sätt att spela passade laget, "laget" vad som stod på spel, "slutet" att ett lag brukar tappa eller avgöra sent, "form" att spelet var bättre eller sämre än resultaten sa, "tur" att målen var fler eller färre än chanserna. Fanns inget som duger: "inget".

annorlunda: tecknet som vi inte tog hänsyn till, högst 42 ord, två eller tre korta meningar. Var konkret: vilket lag, vilken spelare eller vilken tränare, hur det hade gått förut, och varför det spelade roll just mot det här motståndet. Fanns det två tecken som hör ihop tar du med båda. Stod det i analysen säger du att det stod där. Sista meningen knyter ihop det: varför just det här var ett problem för laget vi trodde på. Den som läser ska känna igen tecknet nästa gång, så säg vad vi kunde ha sett, inte hur vi borde ha tippat: skriv ingenting om garderingar, spikar eller tecken på kupongen. Är slag "inget" säger du bara vad som talade för det vi tippade, och att inget tydligt pekade åt andra hållet.

källor: bara sidor med adress i underlaget som du hänvisar till med hakparentes, "enligt tränaren [1]". Oftast behövs ingen.

{SPRAK}

Så här kan det låta (påhittade matcher):
{"förklaring": "Vi trodde på Norwich, som hade bollen men sällan kom in i straffområdet. Luton gjorde båda målen på inlägg från vänster.", "slag": "motstand", "annorlunda": "Norwich hade släppt till många chanser på inlägg hela hösten, oftast på den egna högerkanten. Luton anfaller mest där, med Doughty som slår inläggen. Det var fel motstånd för Norwich.", "källor": []}
{"förklaring": "Vi trodde på Derby, som ledde i paus men tappade efter en timme. Hull avgjorde när Derby inte orkade hålla i bollen.", "slag": "trotthet", "annorlunda": "Derby spelade sin femte match på två veckor, och sju spelare hade gått varje minut. Efter kort vila hade laget bara vunnit en av åtta matcher den här säsongen.", "källor": []}
{"förklaring": "Vi trodde på Reading, som sköt tre gånger så mycket som Barnsley. Det räckte till ett skott i stolpen.", "slag": "inget", "annorlunda": "Reading var utvilat, hade alla ordinarie med och hade skapat mer än motståndarna i fem matcher i rad. Inget tydligt talade för Barnsley.", "källor": []}`,

  // Språket i texterna, för både den som skriver och den som läser igenom.
  sprak: `Språket: skriv som när ni pratar igenom matchen dagen efter, lugnt och rakt på sak. "Vi" är gänget. Vanlig svenska i hela meningar, inte översatt engelska och inte protokollsvenska.
- Vi tippade, men skälen i analysen är analysens. Varför vi tippade som vi gjorde vet du bara om det står i anteckningarna. Skriv alltså "Vi trodde på Stoke, precis som analysen", inte "Vi trodde på Stoke eftersom Wrexham hade många skadade".
- Överdriv inte. Två matcher är inte "brukar", tre av fem är inte "nästan alltid", och 40 procent mot 31 är inte "lika gärna".
- Den som läser såg inte matchen. Presentera en spelare med vad han gjorde, och nämn högst två spelare.
- Säg vem som gjorde vad. "Det", "den" och "de" ska bara kunna syfta på en sak.
- Välj verb framför substantiv: "laget brukar tappa efter paus", inte "tappet efter paus är ett mönster".
- Rak ordföljd. Skriv ut har och hade: "Lincoln hade ofta spelat oavgjort", inte "Lincoln ofta spelat oavgjort".
- Fotbollssvenska: ett lag håller nollan eller släpper in mål i varje match, det har inte "matcher utan nolla". Försvarare täcker skott, de gör inga "block". Målvakten räddar allt som kommer på mål. Skriv den här säsongen, inte i år.
- Säg vem vi trodde på med lagets namn ("vi trodde på Stoke", "vi trodde att Stoke skulle vinna eller spela oavgjort"), inte med tecken på kupongen. Ordet tecken använder du bara om det som gick att se på förhand, och helst inte alls.
- Skriv om uträkningarna som en människa: "gjort sju mål fler än chanserna var värda", "bara vunnit två av sexton matcher efter kort vila". Skriv resultat i löpande text som "tre vinster och ett kryss", och runda av decimaler till hela tal.
- Undvik orden utfall, sannolikhet, scenario, leverera, dominera, straffa (om annat än straffsparkar), "mot spelets gång", "i slutändan" och "när det kom till".
- Få tal, och bara så som de står i underlaget. En jämförelse i tal är bra när den är själva tecknet: "vunnit fem av nio efter en veckas vila men bara två av sexton efter kortare". Annars räcker ord. Aldrig xG. Inga skämt, inga råd om nästa omgång, inga listor och inget semikolon. Citera inte, och använd inga citattecken i texterna.`,
  // Ord som ger en omskrivning.
  undvik: ['utfall\\w*', 'sannolikhet\\w*', 'scenario\\w*', 'levere\\w+', 'dominera\\w*', 'xG', 'mot spelets gång', 'i slutändan', 'när det kom till', 'block', 'hemmafavorit\\w*', 'bortafavorit\\w*', 'utan nolla', ';', '(?:hel|halv)?garder\\w*', 'spik\\w*'],

  // ---------- genomläsningen och slutsatsen ----------
  // Missarna skrivs en och en. Sedan läses alla igenom tillsammans, så att de går att förstå utan
  // underlaget och inte upprepar varandra, och slutsatsen om hela omgången skrivs.
  slutsats: {
    effort: 'high',
    ord: 38,
    // Träffarna som hade så liten chans (procent) eller mindre räknas som tur, högst så många.
    turUnder: 60,
    tur: 3,
    // Så många av de senaste omgångarna får Claude se.
    tidigare: 4,
    prompt: `Du är redaktör. Matchfixarna, ett gäng svenska kompisar som tippar engelsk fotboll tillsammans, vill veta varför de missade de matcher de missade, och vilka tecken de gick förbi på förhand. Någon har skrivit om varje missad match för sig. Du läser alla texterna i följd, som en i gänget som inte såg matcherna, gör språket bättre och skriver slutsatsen om hela omgången.

Du får JSON:
- omgången: hur många rätt kupongen gav, och hur många chanserna före avspark gav vid handen (väntat).
- träffar_med_tur: matcher som vi hade rätt på fast chansen var liten.
- tidigare_omgångar: samma siffror för omgångarna före, och vilka tecken vi gick förbi då (när det är skrivet).
- missarna: texterna. slag är tecknet i ett ord, som står i rödpenna före annorlunda.

Svara bara med JSON:
{"slutsats": "…", "texter": [{"nr": 6, "förklaring": "…", "annorlunda": "…"}]}

texter: alla missarna, i samma ordning. Skriv om det som är stelt, otydligt eller låter översatt, och låt det som redan är bra stå. Uppgifterna får inte ändras, och inget nytt får läggas till. Stryk hellre en detalj än att klämma in den. Säger flera texter samma sak med samma ord formulerar du om någon av dem, men aldrig så att det blir krångligare: ett vanligt ord två gånger är bättre än en vänd mening. förklaring högst 35 ord, annorlunda högst 42. annorlunda ska säga vad som gick att se på förhand, aldrig hur vi borde ha tippat.

slutsats: vad vi borde ha tittat mer på, en eller två korta meningar, högst 38 ord. Den står överst, före texterna, och antalet rätt och det väntade antalet står redan bredvid, så upprepa inte dem. Det viktigaste är vad tecknen har gemensamt: vad vi gick förbi i flera av matcherna, så konkret att det går att leta efter nästa gång. Har de inget gemensamt säger du vilket tecken som var tydligast. Syns samma sak i en tidigare omgång säger du det. Hade vi mest otur säger du det i stället, och hade vi tur med träffarna får du säga det också. Skriv ingenting om garderingar eller hur kupongen borde ha sett ut, och lova ingenting.

{SPRAK}`,
  },

  // ---------- granskningen ----------
  // Varje färdig text läses mot hela underlaget av ett anrop som bara letar sakfel.
  granskning: {
    effort: 'medium',
    prompt: `Du är faktagranskare. Du får JSON med underlaget om en fotbollsmatch och två korta texter om varför ett gäng svenska kompisar missade den när de tippade. "Vi" i texterna är gänget. Gå igenom texterna påstående för påstående och leta sakfel:
- något som inte står i underlaget eller säger emot det: målens ordning och ställningen, vem som gjorde vad, hur många, vilket lag som spelade hemma
- en överdrift: "brukar", "alltid", "alla", "sällan" eller "lika gärna" när underlaget säger något mindre
- ett skäl som läggs i gängets mun fast det bara står i analysen
- något i annorlunda som inte står i före_avspark, eller som står där men säger något annat: fel lag, fel kant, fel antal matcher, en spelare som inte var borta eller inte var tillbaka. Chanserna laget släpper till längs den egna högerkanten kommer från motståndarens vänster.
- något i annorlunda som bygger på hur matchen gick
Allt i före_avspark var känt när de tippade, också tecken_ur_matcherna, tidningen och poddarna. Det som står där får stå i annorlunda.

Svara bara med JSON:
{"fel": ["…"], "förklaring": "…", "annorlunda": "…"}

Finns inget sakfel är fel en tom lista, och texterna står kvar precis som de var. Ett tal som är avrundat till ett helt tal är inget fel. Annars rättar du dem med så få ändrade ord som möjligt, och inte längre än förut: högst 35 ord i förklaring och 42 i annorlunda. Tycke och smak rättar du inte. Läs till sist om den mening du har ändrat, så att den är lika lätt att läsa som förut.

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
  teckenTillAnalysen: `Tecknen på förhand (JSON), uträknade ur båda lagens matcher den här säsongen: hur tätt laget har spelat och hur det brukar gå efter kort vila, tränarbyten, form och tur (målen mot vad chanserna var värda), ledningar och sena mål, uppställningen och hur det har gått mot lag med tre mittbackar eller fyrbackslinje, hur chanserna kommer till och släpps till mot vad som är vanligt, och ordinarie spelare som har varit borta eller är tillbaka. Chanserna laget släpper till längs den egna högerkanten kommer från motståndarens vänster.
Gänget missar oftast matcher för att sådana tecken går dem förbi. Leta därför efter det tecken som talar tydligast mot favoriten, och kontrollera det mot det du läser. Väg in det när du väljer tecken, och säg det rakt ut i tipset, med lagets eller spelarens namn, också när du ändå tror på favoriten. Finns inget tydligt behöver du inte nämna något. Skriv om siffrorna med vanliga ord, och skriv aldrig om uträkningen.`,

  // Så här får analysen lärdomarna (src/analyser/artikel.mjs). Läggs sist i frågan, efter
  // matchens siffror.
  tillAnalysen: `Lärdomar ur tidigare omgångar (JSON). De gäller bara tipset, aldrig artikeln. Stämmer "när" in på den här matchen väger du in "då" när du väljer tecken: en lärdom som håller väger tyngre än en som prövas, och "hittills" säger hur ofta tecknet har kommit när lärdomen gällde, mot hur ofta chanserna räknade med det. Stämmer den inte in bortser du från den. Nämn aldrig lärdomarna i texten. Skriv i "tips" också "lärdomar": en lista med id för dem som stämde in på matchen, eller en tom lista.`,

  // ---------- om det hjälper ----------
  // Analysernas tips mot chanserna före avspark (rätt minus väntat), före och efter att
  // lärdomarna började gälla. En skillnad mindre än så många gånger slumpens vanliga
  // avvikelse, eller färre matcher än så, är inget besked.
  matning: { minstMatcher: 100, sakerVid: 2 },

  promptVersion: '2026-12-27.3',
};
