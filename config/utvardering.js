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
//      missade. Claude får det som var känt före avspark, chanserna
//      och matchrapporten med alla avslut och referatet, och skriver förklaringen
//      och vad som hade gått att göra annorlunda. Sedan läses alla texterna igenom
//      tillsammans i ett anrop, som också skriver slutsatsen om omgången.
//   2. Lärdomarna (src/analyser/lardomar.mjs): de som finns prövas på omgången,
//      och högst nyaPerOmgang nya föreslås och prövas direkt på äldre omgångar.
//      De som gäller går in i underlaget till nästa analyser.
//
// Efterklokhet är den stora risken: Claude vet hur det gick. Därför
//   - räknar koden domen över varje miss ur chanserna före avspark (domen i
//     utvardering.mjs), och Claude skriver bara förklaringen till den,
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

  // ---------- missarna ----------
  // Bara för en match utan både avslut och referat i matchrapporten.
  tools: ['WebSearch', 'WebFetch'],
  ord: { forklaring: 45, annorlunda: 30 },
  // Domarna, som de står på sajten. Felgarderat: med lika många garderingar, lagda där chanserna
  // sa att de gjorde mest nytta, hade tecknet som kom varit med.
  domar: { otur: 'Otur', rimligt: 'Rimligt', chansning: 'Chansning', fel: 'Felgarderat' },
  // Ett val som kostade färre väntade rätt än så var inte fel, bara ett annat.
  kostar: 0.05,
  // Otur: kupongens tecken hade minst så stor chans (procent).
  oturFran: 60,
  // Chansning: under den gränsen, och valet kostade minst så många väntade rätt. Annars var valet rimligt.
  chansning: 0.1,

  missPrompt: `Matchfixarna är ett gäng svenska kompisar som tippar engelsk fotboll tillsammans. Omgången är spelad, och du går igenom en match som de missade. De såg den inte. De vill veta varför de hade fel om matchen, och om något de visste före avspark talade emot dem.

Du får JSON:
- före_avspark: det enda som var känt när de tippade – chanserna i procent, analysen de läste och deras egna anteckningar.
- tecknen: gängets kupong, var och ens eget tips, analysens tips, och vad matchen hade fått om lika många garderingar hade lagts där chanserna sa att de gjorde mest nytta.
- domen: "Felgarderat" (garderingarna låg fel efter chanserna, och rätt lagda hade de täckt tecknet som kom), "Otur" (kupongens tecken var klart troligast), "Chansning" (kupongens tecken hade klart mindre chans än ett annat) eller "Rimligt" (inget annat val var bättre med det de visste). Den är uträknad ur det som var känt före avspark och ligger fast.
- matchen: matchrapporten – målen, korten, startelvorna, statistiken, alla avslut minut för minut och oftast ett referat.

Finns varken avslut eller referat läser du först ett referat, med högst 3 sökningar och 2 öppnade sidor: lokaltidningarna och klubbarnas sajter. Läs inte spelbolag och tipssajter. Hittar du inget räcker resten av matchrapporten. Säger referatet emot avsluten gäller avsluten.

Svara till sist bara med JSON, utan något före eller efter:
{"förklaring": "…", "annorlunda": "…", "källor": [{"n": 1, "url": "…", "källa": "…", "rubrik": "…"}]}

förklaring: varför vi hade fel om matchen, två eller tre meningar, högst 45 ord. Börja med vad vi tippade, gärna med det i analysen som matchen bekräftade eller motbevisade. Säg sedan vad som avgjorde. Välj det enda eller de två saker som betydde mest, inte hela händelseförloppet, och skriv ingenting om vad du har läst eller inte läst. Det som hände i matchen kommer bara ur matchrapporten eller en sida du har öppnat, med hänvisning i hakparentes efter det som kommer ur ett referat: "enligt tränaren [1]". Referatet i matchrapporten räknas som en källa, med sin url.

annorlunda: om vi borde ha tippat på något annat sätt, en eller två meningar, högst 30 ord. Leta först i analysen, anteckningarna och chanserna efter något som talade för tecknet som kom, och säg det konkret. Hitta inte på en varning i efterhand: den ska stå där. Sedan domen, med egna ord:
- Felgarderat: hur vi borde ha tippat. Säg precis det som står under "med lika många garderingar, lagda efter chanserna": 1X2 är att helgardera, 12 är att halvgardera med ettan och tvåan. Föreslå inget annat, även om du vet vilket tecken som kom. Garderingen hade fått tas från en annan match, men det tas upp för sig, så det skriver du inte om.
- Otur eller Rimligt: att vi kan stå för valet, och varför. Inte att det var rimligt eftersom det var troligast, det säger ingenting. Hade analysen eller någon i gänget tecknet som kom får du säga det, men inte som ett fel vi gjorde.
- Chansning: vad vi valde bort, och att det hade varit klokare.

Akta dig för efterklokhet. Du vet hur det gick, men det visste inte vi. Ett utfall med 30 procents chans kommer nästan var tredje gång utan att någon har tänkt fel.

{SPRAK}

Så här kan det låta (en påhittad match):
{"förklaring": "Vi spikade ettan, och analysen litade på Norwichs form på hemmaplan. Norwich hade bollen men kom sällan in i straffområdet, och Luton avgjorde på sin enda hörna.", "annorlunda": "I analysen stod det att Norwich hade vunnit flera matcher med mer tur än spel. Ettan var inte säker nog för en spik, och vi borde ha helgarderat."}`,

  // Språket i texterna, för både den som skriver och den som läser igenom.
  sprak: `Språket: skriv som när ni pratar igenom matchen dagen efter, lugnt och rakt på sak. "Vi" är gänget. Vanlig svenska i hela meningar, inte översatt engelska och inte protokollsvenska.
- Vi valde tecknen, men skälen i analysen är analysens. Varför vi tippade som vi gjorde vet du bara om det står i anteckningarna. Skriv alltså "Vi spikade ettan, och analysen trodde också på Stoke", inte "Vi spikade ettan eftersom Wrexham hade många skadade".
- Överdriv inte. Två matcher är inte "brukar", tre av fem är inte "nästan alltid", och 40 procent mot 31 är inte "lika gärna".
- Den som läser såg inte matchen. Presentera en spelare med vad han gjorde, och nämn högst två spelare.
- Säg vem som gjorde vad. "Det", "den" och "de" ska bara kunna syfta på en sak.
- Välj verb framför substantiv: "vi borde ha helgarderat", inte "kupongen borde ha haft helgardering".
- Rak ordföljd: "vi kan stå för tvåan", inte "tvåan står vi för". Skriv ut har och hade: "Lincoln hade ofta spelat oavgjort", inte "Lincoln ofta spelat oavgjort".
- Fotbollssvenska: ett lag håller nollan eller släpper in mål i varje match, det har inte "matcher utan nolla". Försvarare täcker skott, de gör inga "block". Målvakten räddar allt som kommer på mål. Skriv den här säsongen, inte i år.
- Tecknen heter ettan, krysset och tvåan. Att täcka två heter att halvgardera, alla tre att helgardera, ett enda att spika.
- Undvik orden utfall, sannolikhet, scenario, leverera, dominera, straffa (om annat än straffsparkar), "mot spelets gång", "i slutändan" och "när det kom till".
- Högst ett tal i varje text, bara när det säger mer än ord, och bara så som det står i underlaget. Aldrig xG. Inga skämt, inga råd om nästa omgång, inga listor och inget semikolon. Citera inte, och använd inga citattecken i texterna.`,
  // Ord som ger en omskrivning.
  undvik: ['utfall\\w*', 'sannolikhet\\w*', 'scenario\\w*', 'levere\\w+', 'dominera\\w*', 'xG', 'mot spelets gång', 'i slutändan', 'när det kom till', 'block', 'hemmafavorit\\w*', 'bortafavorit\\w*', 'utan nolla', ';'],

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
    prompt: `Du är redaktör. Matchfixarna, ett gäng svenska kompisar som tippar engelsk fotboll tillsammans, vill veta varför de missade de matcher de missade. Någon har skrivit om varje missad match för sig. Du läser alla texterna i följd, som en i gänget som inte såg matcherna, gör språket bättre och skriver slutsatsen om hela omgången.

Du får JSON:
- omgången: hur många rätt kupongen gav, hur många chanserna före avspark gav vid handen (väntat), och vad det hade blivit om lika många garderingar hade lagts där chanserna sa att de gjorde mest nytta: rätt, och vilka matcher vi då hade tagit och vilka vi hade missat i stället.
- träffar_med_tur: matcher som vi hade rätt på fast chansen var liten.
- tidigare_omgångar: samma siffror för omgångarna före.
- missarna: texterna. domen är uträknad och ligger fast: Felgarderat, Otur, Chansning eller Rimligt.

Svara bara med JSON:
{"slutsats": "…", "texter": [{"nr": 6, "förklaring": "…", "annorlunda": "…"}]}

texter: alla missarna, i samma ordning. Skriv om det som är stelt, otydligt eller låter översatt, och låt det som redan är bra stå. Uppgifterna får inte ändras, och inget nytt får läggas till. Stryk hellre en detalj än att klämma in den. Säger flera texter samma sak med samma ord formulerar du om någon av dem, men aldrig så att det blir krångligare: ett vanligt ord två gånger är bättre än en vänd mening. Står det borde_ha_varit under en miss är det så vi borde ha tippat (1X2 är att helgardera), och det ska framgå av annorlunda. förklaring högst 45 ord, annorlunda högst 30. annorlunda står direkt efter domen, så upprepa inte det ordet.

slutsats: vad omgången säger om hur vi tippade, en eller två korta meningar, högst 38 ord. Säger den ena allt räcker den. Den står överst, före texterna, och antalet rätt och det väntade antalet står redan bredvid, så upprepa inte dem. Välj det viktigaste:
- Skiljer rätt och väntat mindre än ett och ett halvt gick det ungefär som det brukar. Då ska du inte låta besviken eller nöjd.
- Vad missarna har gemensamt, bara om det är något man kan ha nytta av att veta. Oftast finns det inget sådant, och då säger du inget om det.
- Om bättre lagda garderingar hade hjälpt. Hade de gett lika många rätt säger du det rakt ut, och varför: vi hade tagit några matcher men tappat lika många andra. Nämn dem vid hemmalagets namn om de är högst tre åt varje håll.
- Träffarna som vi hade tur med, om de väger upp missarna.
- Tidigare omgångar bara när samma sak syns i minst tre av dem.
Lova ingenting och ge inga råd.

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
- något i annorlunda som inte var känt före avspark
- ett råd i annorlunda som inte är det som står under "med lika många garderingar, lagda efter chanserna" (1X2 är att helgardera), när domen är Felgarderat

Svara bara med JSON:
{"fel": ["…"], "förklaring": "…", "annorlunda": "…"}

Finns inget sakfel är fel en tom lista, och texterna står kvar precis som de var. Annars rättar du dem med så få ändrade ord som möjligt, och inte längre än förut: högst 45 ord i förklaring och 30 i annorlunda. Tycke och smak rättar du inte. Läs till sist om den mening du har ändrat, så att den är lika lätt att läsa som förut.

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
    perAnrop: 26,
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
    ordMening: 20,

    nyaPrompt: `Du hjälper ett gäng svenska kompisar, Matchfixarna, att tippa engelsk fotboll bättre. Före varje omgång skriver någon en analys per match, med ett tips. Nu är en omgång spelad, och du letar efter lärdomar som kan göra nästa omgångs analyser mer träffsäkra.

Du får JSON:
- matcherna: för varje match chanserna före avspark i procent, analysens tips och om det satt, resultatet, statistiken och, för missarna, förklaringen.
- gäller: lärdomarna som redan finns, med hur de har klarat sig.
- strukna: lärdomar som inte höll när de prövades, eller som nästan aldrig gällde någon match (varför).

En lärdom är en regel för en sorts match: när något känt före avspark ser ut på ett visst sätt kommer ett visst tecken oftare än chanserna säger.

Svara bara med JSON:
{"nya": [{"när": "…", "då": "…", "mening": "…", "matcher": [3, 7]}]}

när: hur man känner igen matchen före avspark, som en hel mening, högst 25 ord: "Favoriten har bytt tränare den senaste månaden." Det ska gå att avgöra med ja eller nej ur det en analys brukar ha: chanserna, tabellen, xG, formen, skadorna, avstängningarna, tränarbyten, vilan och oddsen.
då: vilket tecken som är troligare än chanserna säger, och varför, som en hel mening, högst 25 ord. Ett enda tecken: hemmalaget vinner, det blir oavgjort eller bortalaget vinner. Det ska framgå av när vilket det blir.
mening: hela lärdomen i en enda mening, högst 20 ord, så som man säger den till en kompis som inte har läst resten: "Favoriter som nyss har bytt tränare spelar oavgjort oftare än oddsen säger." Börja med laget det handlar om och säg vad som händer det: vinner, förlorar eller spelar oavgjort. Står villkoret i vägen för verbet kommer det sist: "Favoriter förlorar oftare än oddsen säger när de har haft tur med målen tidigare." Bara när och vilket tecken, inte varför. Hemmafavorit betyder något annat på svenska: skriv att hemmalaget är favorit.
matcher: numren på matcherna i omgången som lärdomen kommer ur.

Regler:
- Högst {ANTAL} nya. En lärdom behöver inte vara säker: den prövas mot de tidigare omgångarna innan den får någon tyngd. Men den ska ha ett skäl i matcherna, och den ska gå att ha fel om. Bara om omgången inte ger något sådant svarar du med en tom lista.
- Titta lika mycket på det som satt som på det som missades. Säger tre matcher emot lärdomen för varje som talar för den är den ingen lärdom.
- En match där utfallet var otur lär inget. Bygg ingen regel på den.
- Allmän: inga namn på lag, spelare eller tränare. Den ska gälla i en till fyra matcher de flesta omgångar: gäller den sällan går den inte att pröva, och gäller den hälften av matcherna säger den ingenting.
- Leta efter det som chanserna inte fångar: vad analysen skrev om de matcher som gick fel, och om dem som gick rätt. En regel som bara bygger på hur stor chansen var räcker inte.
- Inget som alla redan vet eller som inte går att ha fel om ("en favorit kan förlora", "gardera jämna matcher").
- Inte samma sak som någon som redan gäller eller är struken, inte heller med andra ord.

Skriv vanlig svenska i hela meningar, inte översatt engelska: favoriten och motståndaren, inte underdogen, och skadelistan är lång, inte att oddsen straffar den.`,

    provPrompt: `Du får en lista med lärdomar om fotbollsmatcher och en lista med matcher, med det som var känt om dem före avspark: chanserna i procent och analysen. Du ska avgöra vilka matcher varje lärdom gäller. Du vet inte hur matcherna slutade, och ska inte gissa.

En lärdom gäller en match bara när villkoret (när) är tydligt uppfyllt av det som står om matchen. Är det oklart, eller står det inget om saken, gäller den inte. De flesta matcher ska inte vara med.

tecken är det enda tecken som lärdomen (då) pekar på i just den matchen: "1" hemmalaget vinner, "X" oavgjort, "2" bortalaget vinner.

Svara bara med JSON, med lärdomens id som nyckel och en tom lista när den inte gäller någon match:
{"L1": [{"match": 4, "tecken": "X"}], "L2": []}`,
  },

  // Så här får analysen lärdomarna (src/analyser/artikel.mjs). Läggs sist i frågan, efter
  // matchens siffror.
  tillAnalysen: `Lärdomar ur tidigare omgångar (JSON). De gäller bara tipset, aldrig artikeln. Stämmer "när" in på den här matchen väger du in "då" när du väljer tecken: en lärdom som håller väger tyngre än en som prövas, och "hittills" säger hur ofta tecknet har kommit när lärdomen gällde, mot hur ofta chanserna räknade med det. Stämmer den inte in bortser du från den. Nämn aldrig lärdomarna i texten. Skriv i "tips" också "lärdomar": en lista med id för dem som stämde in på matchen, eller en tom lista.`,

  // ---------- om det hjälper ----------
  // Analysernas tips mot chanserna före avspark (rätt minus väntat), före och efter att
  // lärdomarna började gälla. En skillnad mindre än så många gånger slumpens vanliga
  // avvikelse, eller färre matcher än så, är inget besked.
  matning: { minstMatcher: 100, sakerVid: 2 },

  promptVersion: '2026-12-27.2',
};
