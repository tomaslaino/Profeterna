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
//      och vad som hade gått att göra annorlunda.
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
  effort: 'low',
  timeoutMs: 420000,
  attempts: 2,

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
  domar: { otur: 'Otur', jamnt: 'Jämnt', fel: 'Felgarderat' },
  // Ett val som kostade färre väntade rätt än så var inte fel, bara ett annat.
  kostar: 0.05,
  // Otur: kupongens tecken hade minst så stor chans (procent). Under gränsen var matchen jämn.
  oturFran: 60,

  missPrompt: `Matchfixarna är ett gäng svenska kompisar som tippar engelsk fotboll tillsammans. Omgången är spelad, och du går igenom en match som de missade. De vill veta varför det gick fel och om de hade kunnat göra annorlunda.

Du får JSON:
- före_avspark: det enda som var känt när de tippade – chanserna i procent, analysen de läste och deras egna anteckningar.
- tecknen: gängets kupong, var och ens eget tips, analysens tips, och vad matchen hade fått om lika många garderingar hade lagts där chanserna sa att de gjorde mest nytta.
- domen: "Felgarderat" (garderingarna låg fel efter chanserna, och rätt lagda hade de tagit den här matchen), "Otur" (kupongens tecken var det troliga) eller "Jämnt" (ingen kunde veta). Den är uträknad ur det som var känt före avspark och ligger fast.
- matchen: matchrapporten – målen, korten, startelvorna, statistiken, alla avslut minut för minut och oftast ett referat.

Finns varken avslut eller referat läser du först ett referat, med högst 3 sökningar och 2 öppnade sidor: lokaltidningarna och klubbarnas sajter. Läs inte spelbolag och tipssajter. Hittar du inget räcker resten av matchrapporten. Säger referatet emot avsluten gäller avsluten.

Svara till sist bara med JSON, utan något före eller efter:
{"förklaring": "…", "annorlunda": "…", "källor": [{"n": 1, "url": "…", "källa": "…", "rubrik": "…"}]}

förklaring: varför matchen slutade som den gjorde, två eller tre meningar, högst 45 ord. Det som avgjorde, inte hela händelseförloppet, och ingenting om vad du har läst eller inte läst. Bara det som står i matchrapporten eller på en sida du har öppnat, med hänvisning i hakparentes efter det som kommer ur ett referat: "enligt tränaren [1]". Referatet i matchrapporten räknas som en källa, med sin url.
annorlunda: vad vi hade kunnat göra med det vi visste före avspark, en eller två meningar, högst 30 ord. Den ska stämma med domen:
- Felgarderat: vilket tecken kupongen borde ha haft efter chanserna, och varför. Står det varifrån garderingen hade kunnat tas säger du det, och hade vi då missat den matchen säger du det också.
- Otur eller Jämnt: säg rakt ut att valet var rimligt. Hade analysen eller någon i gänget tecknet som kom får du säga det, men inte som ett fel vi gjorde.

Akta dig för efterklokhet. Du vet hur det gick, men det visste inte vi. Ett utfall med 30 procents chans kommer nästan var tredje gång utan att någon har tänkt fel.

Skriv "vi" om gänget, lugnt och rakt på sak, som ett protokoll bland vänner. Vanlig svenska i hela meningar, inte översatt engelska. Inga skämt, inga råd om nästa omgång, inga listor. Högst två tal i förklaringen, avrundade till hela procent, och säg det hellre med ord: "de hade bollen men kom aldrig till avslut". Tal bara som de står i underlaget eller på en sida du har öppnat. Namn bara när de står där.`,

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
    // inte har kommit oftare än chanserna sa, och håller när det har kommit klart oftare (minst
    // hallerVid gånger slumpens vanliga avvikelse). Hon måste också ha haft rätt oftare än
    // väntat i minst framat matcher efter omgången hon kom ur: den bästa av fyra idéer ser alltid
    // lite för bra ut bakåt. Däremellan prövas hon vidare. Också en som håller kan strykas senare.
    minstMatcher: 8,
    hallerVid: 1,
    framat: 4,
    // Har hon inte gällt en enda match på så många omgångar stryks hon.
    vilarOmgangar: 6,
    // Så många strukna sparas, så att samma idé inte kommer tillbaka.
    strukna: 30,
    // Längsta orden i när och då.
    ord: 25,

    nyaPrompt: `Du hjälper ett gäng svenska kompisar, Matchfixarna, att tippa engelsk fotboll bättre. Före varje omgång skriver någon en analys per match, med ett tips. Nu är en omgång spelad, och du letar efter lärdomar som kan göra nästa omgångs analyser mer träffsäkra.

Du får JSON:
- matcherna: för varje match chanserna före avspark i procent, analysens tips och om det satt, resultatet, statistiken och, för missarna, förklaringen.
- gäller: lärdomarna som redan finns, med hur de har klarat sig.
- strukna: lärdomar som inte höll när de prövades, eller som nästan aldrig gällde någon match (varför).

En lärdom är en regel för en sorts match: när något känt före avspark ser ut på ett visst sätt kommer ett visst tecken oftare än chanserna säger.

Svara bara med JSON:
{"nya": [{"när": "…", "då": "…", "matcher": [3, 7]}]}

när: hur man känner igen matchen före avspark, som en hel mening, högst 25 ord: "Favoriten har bytt tränare den senaste månaden." Det ska gå att avgöra med ja eller nej ur det en analys brukar ha: chanserna, tabellen, xG, formen, skadorna, avstängningarna, tränarbyten, vilan och oddsen.
då: vilket tecken som är troligare än chanserna säger, och varför, som en hel mening, högst 25 ord. Ett enda tecken: hemmalaget vinner, det blir oavgjort eller bortalaget vinner. Det ska framgå av när vilket det blir.
matcher: numren på matcherna i omgången som lärdomen kommer ur.

Regler:
- Högst {ANTAL} nya. En lärdom behöver inte vara säker: den prövas mot de tidigare omgångarna innan den får någon tyngd. Men den ska ha ett skäl i matcherna, och den ska gå att ha fel om. Bara om omgången inte ger något sådant svarar du med en tom lista.
- Titta lika mycket på det som satt som på det som missades. Säger tre matcher emot lärdomen för varje som talar för den är den ingen lärdom.
- En match där utfallet var otur lär inget. Bygg ingen regel på den.
- Allmän: inga namn på lag, spelare eller tränare. Den ska gälla i en till fyra matcher de flesta omgångar: gäller den sällan går den inte att pröva, och gäller den hälften av matcherna säger den ingenting.
- Leta efter det som chanserna inte fångar: vad analysen skrev om de matcher som gick fel, och om dem som gick rätt. En regel som bara bygger på hur stor chansen var räcker inte.
- Inget som alla redan vet eller som inte går att ha fel om ("en favorit kan förlora", "gardera jämna matcher").
- Inte samma sak som någon som redan gäller eller är struken, inte heller med andra ord.

Skriv vanlig svenska i hela meningar, inte översatt engelska: favoriten och motståndaren, inte underdogen.`,

    provPrompt: `Du får en lista med lärdomar om fotbollsmatcher och en lista med matcher, med det som var känt om dem före avspark: chanserna i procent och analysen. Du ska avgöra vilka matcher varje lärdom gäller. Du vet inte hur matcherna slutade, och ska inte gissa.

En lärdom gäller en match bara när villkoret (när) är tydligt uppfyllt av det som står om matchen. Är det oklart, eller står det inget om saken, gäller den inte. De flesta matcher ska inte vara med.

tecken är det enda tecken som lärdomen (då) pekar på i just den matchen: "1" hemmalaget vinner, "X" oavgjort, "2" bortalaget vinner.

Svara bara med JSON, med lärdomens id som nyckel och en tom lista när den inte gäller någon match:
{"L1": [{"match": 4, "tecken": "X"}], "L2": []}`,
  },

  // Så här får analysen lärdomarna (src/analyser/artikel.mjs). Läggs sist i frågan, efter
  // matchens siffror.
  tillAnalysen: `Lärdomar ur tidigare omgångar (JSON). De gäller bara tipset, aldrig artikeln. Stämmer "när" in på den här matchen väger du in "då" när du väljer tecken: en lärdom som håller väger tyngre än en som prövas. Stämmer den inte in bortser du från den. Nämn aldrig lärdomarna i texten. Skriv i "tips" också "lärdomar": en lista med id för dem som stämde in på matchen, eller en tom lista.`,

  // ---------- om det hjälper ----------
  // Analysernas tips mot chanserna före avspark (rätt minus väntat), före och efter att
  // lärdomarna började gälla. En skillnad mindre än så många gånger slumpens vanliga
  // avvikelse, eller färre matcher än så, är inget besked.
  matning: { minstMatcher: 100, sakerVid: 2 },

  promptVersion: '2026-12-27.1',
};
