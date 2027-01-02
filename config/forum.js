'use strict';

// ============================================================================
// Lagens supporterforum till tidningen inför omgången (användarens önskan
// 2026-11-10: "Lägg till det viktigaste forumet för varje lag som den går igenom
// inför tidningssläppet – som källmaterial för info om laget", och samma dag:
// "Har du lagt in så att alla relevanta forum gås igenom för lagen när artiklarna
// om matcherna skrivs i Helgarderat … Ordna det annars!").
//
// Samma nattjobb som supporterpoddarna (scripts/tidning/poddar.mjs) läser, för
// varje lag i omgången, de mest aktuella trådarna i vart och ett av lagets forum:
// matchtråden mot motståndaren först, sedan det som är aktivt nu. Claude Code
// (claude -p på Claude-kontot, inga API-nycklar) tar ut det intressanta inför
// matchen ur alla forumen i ett anrop per lag, och uppgifterna hamnar bredvid
// poddarnas på informationssidan och i tidningens underlag, med forumet som källa
// (src/analyser/forum.mjs).
//
// Inläggen är andras och läggs aldrig i repot eller på sajten. Dit kommer bara
// tidningens egna meningar, korta citat i svensk översättning, användarnamnet
// och forumets namn som källa.
// ============================================================================

module.exports = {
  model: 'claude-opus-5-5',
  effort: 'medium',
  timeoutMs: 420000,

  // Högst så många forum per lag, det viktigaste först.
  flestForum: 4,
  // Så många trådar läses per forum och natt (av högst så många kandidater, de bästa först), och
  // bara inlägg från de senaste så här många dagarna.
  tradar: 3,
  kandidater: 5,
  dagar: 7,
  // Har trådens sista sida färre inlägg än så läses sidan före också.
  minstInlagg: 12,
  // Ett inlägg kortas efter så här många tecken, och allt Claude får om laget efter så många
  // (delat lika mellan forumen; det ett forum inte behöver går till de andra).
  teckenPerInlagg: 1500,
  flestTecken: 90000,
  // Högst så många uppgifter per lag och läsning (alla forumen tillsammans), och läsningar per
  // forum som sidan och tidningen får.
  uppgifter: 12,
  tillSidan: 2,
  tillTidningen: 1,

  // Registret: ett forum räknas som levande om tavlan har ett inlägg de senaste så här många dagarna.
  levandeDagar: 21,
  letaOmDagar: { utan: 14, med: 60, fel: 1 },
  sokningar: 12,
  letaPerAnrop: 8,
  letaEffort: 'medium',

  // Forumen vi känner: alla relevanta supporterforum för vart och ett av de 92 ligalagen som går
  // att läsa utan webbläsare och tillåter det (robots.txt), det viktigaste först, med tavlan (högst
  // två) där a-laget diskuteras. Lagets namn som hos ESPN. Uppslagna 10 november 2026, först det
  // viktigaste forumet och samma kväll alla relevanta: fristående forum, lagets tavla hos Vital
  // Football och FansNetwork, och sist lagets tavla på NOT606 (ett allmänt forum med en tavla per
  // klubb) där den har lagets egna matchtrådar. Var och en lästes med lasForum och hade inlägg de
  // senaste 21 dagarna. Står laget här letas det inte upp; ändras raden prövas den på nytt samma natt.
  kanda: {
    'Accrington Stanley': [{ namn: 'Accrington Web', tavlor: ['https://www.accringtonweb.com/forums/accrington-stanley-forum.93/'] }],
    'AFC Bournemouth': [{ namn: 'Vital Bournemouth', tavlor: ['https://bournemouth-forum.vitalfootball.co.uk/forums/upthecherries-forum.7/'] }],
    'Arsenal': [{ namn: 'Arsenal Mania', tavlor: ['https://arsenal-mania.com/forum/forums/champions-talk.17/'] }, { namn: 'Online Gooner', tavlor: ['https://forum.onlinegooner.com/viewforum.php?f=1'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/arsenal.11/'] }],
    'Aston Villa': [{ namn: 'Vital Villa', tavlor: ['https://forums.vitalfootball.co.uk/forums/100-villa.6/'] }],
    'Birmingham City': [{ namn: 'Small Heath Alliance', tavlor: ['https://www.smallheathalliance.com/list.php?1'] }],
    'Blackburn Rovers': [{ namn: 'BRFCS', tavlor: ['https://www.brfcs.com/forums/forum/4-blackburn-rovers-fans-messageboard/'] }, { namn: 'Rovers Fans', tavlor: ['https://roversfans.com/index.php'] }],
    'Blackpool': [{ namn: 'Vital Blackpool', tavlor: ['https://forums.vitalfootball.co.uk/forums/100-football.118/'] }],
    'Bolton Wanderers': [{ namn: 'Bolton Nuts', tavlor: ['https://boltonnuts.forumotion.co.uk/f1-bolton-wanderers-banter'] }],
    'Brighton & Hove Albion': [{ namn: 'North Stand Chat', tavlor: ['https://www.northstandchat.com/forums/the-big-board.20/'] }],
    'Bristol City': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/bristol-city.34/'] }],
    'Bristol Rovers': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/bristol-rovers.79/'] }],
    'Cardiff City': [{ namn: 'Cardiff City Forum', tavlor: ['https://www.cardiffcityforum.co.uk/viewforum.php?f=2'] }],
    'Charlton Athletic': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/charlton.65/'] }],
    'Chelsea': [{ namn: 'The Shed End', tavlor: ['https://www.theshedend.com/forums/general-chelsea-fc.43/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/chelsea.17/'] }],
    'Cheltenham Town': [{ namn: 'The Robins Nest', tavlor: ['https://robinsnestforum.co.uk/viewforum.php?f=2'] }],
    'Colchester United': [{ namn: 'The U\'sual', tavlor: ['https://theusual.fansnetwork.co.uk/forum/'] }],
    'Coventry City': [{ namn: 'Sky Blues Talk', tavlor: ['https://www.skybluestalk.co.uk/forums/coventry-city-general-chat.7/'] }],
    'Crystal Palace': [{ namn: 'Holmesdale Online', tavlor: ['https://forum.holmesdale.net/forums/palace-talk/'] }],
    'Exeter City': [{ namn: 'Exeweb', tavlor: ['https://www.exeweb.com/forums/forums/the-word-on-well-street.17/'] }],
    'Fulham': [{ namn: 'Friends of Fulham', tavlor: ['https://www.friendsoffulham.com/forum/index.php?board=1.0'] }],
    'Gillingham': [{ namn: 'Vital Gillingham', tavlor: ['https://forums.vitalfootball.co.uk/forums/the-blues-rock-cafe.88/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/gillingham.92/'] }],
    'Grimsby Town': [{ namn: 'The Fishy', tavlor: ['https://forum.thefishy.co.uk/?b-dr/'] }],
    'Hull City': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/hull-city.41/'] }],
    'Ipswich Town': [{ namn: 'TWTD', tavlor: ['https://www.twtd.co.uk/forum/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/ipswich-town.42/'] }],
    'Leeds United': [{ namn: 'Marching On Together', tavlor: ['https://www.motforum.com/phpbb/viewforum.php?f=1'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/leeds-united.43/'] }],
    'Leicester City': [{ namn: 'Talking Balls', tavlor: ['https://talkingballs.uk/forums/leicester-city-forum.9/'] }],
    'Leyton Orient': [{ namn: 'LOFC Forum', tavlor: ['https://lofcforum.com/forum1/phpBB3/viewforum.php?f=3'] }],
    'Lincoln City': [{ namn: 'Vital Imps', tavlor: ['https://forums.vitalfootball.co.uk/forums/100-imps.70/'] }],
    'Liverpool': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/liverpool.21/'] }],
    'Manchester City': [{ namn: 'Vital City Chat', tavlor: ['https://forums.vitalfootball.co.uk/forums/city-chat.19/'] }],
    'Manchester United': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/manchester-united.23/'] }],
    'Millwall': [{ namn: 'Millwall Online', tavlor: ['https://millwallonline.com/forum/'] }],
    'Milton Keynes Dons': [{ namn: 'The MooCamp', tavlor: ['https://www.moocamp.com/forum/viewforum.php?f=9'] }],
    'Newcastle United': [{ namn: 'Vital Talk of the Tyne', tavlor: ['https://forums.vitalfootball.co.uk/forums/talk-of-the-tyne.54/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/newcastle-united.119/'] }],
    'Newport County': [{ namn: 'We Are Exiles', tavlor: ['https://weareexiles.forumotion.com/f1-newport-county-football-talk'] }],
    'Norwich City': [{ namn: 'Norwich Talk', tavlor: ['https://www.norwichtalk.com/forums/norwich-city-forum.3/'] }, { namn: 'Vital Norwich', tavlor: ['https://forums.vitalfootball.co.uk/forums/city-talk.93/'] }],
    'Nottingham Forest': [{ namn: 'Forest Forum', tavlor: ['https://www.forestforum.co.uk/index.php?forums/forest-banter.6/'] }, { namn: 'Vital Forest', tavlor: ['https://forums.vitalfootball.co.uk/forums/100-forest.60/'] }],
    'Notts County': [{ namn: 'Pride of Nottingham', tavlor: ['https://prideofnottingham.co.uk/community/forum/10-match-talk/'] }],
    'Oxford United': [{ namn: 'Yellows Forum', tavlor: ['https://yellowsforum.co.uk/forums/senior-mens-team.3/', 'https://yellowsforum.co.uk/forums/matches.2/'] }],
    'Plymouth Argyle': [{ namn: 'Pasoti', tavlor: ['https://pasoti.co.uk/forums/plymouth-argyle-fans-forum.30/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/plymouth.73/'] }],
    'Port Vale': [{ namn: 'One Vale Fan', tavlor: ['https://www.onevalefan.co.uk/forum/forum/8-port-vale-present/'] }],
    'Portsmouth': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/portsmouth.49/'] }],
    'Preston North End': [{ namn: 'NOT606', tavlor: ['https://not606.com/forums/preston.50/'] }],
    'Queens Park Rangers': [{ namn: 'Loft For Words', tavlor: ['https://www.fansnetwork.co.uk/football/queensparkrangers/forum/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/queens-park-rangers.51/'] }],
    'Rochdale': [{ namn: 'RochdaleAFC.com', tavlor: ['https://www.fansnetwork.co.uk/football/rochdale/forum/'] }],
    'Rotherham United': [{ namn: 'Vital Millers Mumblings', tavlor: ['https://forums.vitalfootball.co.uk/forums/millers-mumblings.110/'] }],
    'Sheffield United': [{ namn: 'S24SU', tavlor: ['https://www.s24su.com/forum/forums/general-blades-chat.5/'] }, { namn: 'Vital Blades', tavlor: ['https://forums.vitalfootball.co.uk/forums/uptheblades.114/'] }],
    'Sheffield Wednesday': [{ namn: 'Owlstalk', tavlor: ['https://www.owlstalk.co.uk/forums/forum/3-sheffield-wednesday-matchday/'] }],
    'Southampton': [{ namn: 'SaintsWeb', tavlor: ['https://www.saintsweb.co.uk/forum/5-the-saints/'] }, { namn: 'The Ugly Inside', tavlor: ['https://www.fansnetwork.co.uk/football/southampton/forum/'] }],
    'Sunderland': [{ namn: 'Ready To Go', tavlor: ['https://www.readytogo.net/smb/forums/pure-football.86/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/sunderland.26/'] }],
    'Swansea City': [{ namn: 'Vital Swansea', tavlor: ['https://forums.vitalfootball.co.uk/forums/swansea-city.104/'] }, { namn: 'Swansea Independent', tavlor: ['https://www.fansnetwork.co.uk/football/swanseacity/forum/'] }],
    'Tottenham Hotspur': [{ namn: 'Glory-Glory', tavlor: ['https://glory-glory.co.uk/forums/spurs-news-views.2/'] }, { namn: 'Spurs Community', tavlor: ['https://spurscommunity.co.uk/index.php?forums/spurs-chat.11/'] }, { namn: 'Proper Spursy', tavlor: ['https://www.properspursy.com/talk/'] }],
    'Walsall': [{ namn: 'Up The Saddlers', tavlor: ['https://upthesaddlers.com/c/all-about-walsall/11'] }],
    'Watford': [{ namn: 'WFC Forums', tavlor: ['https://www.wfcforums.com/index.php?forums/the-hornets-nest-watford-chat.128/'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/watford.57/'] }],
    'West Ham United': [{ namn: 'KUMB', tavlor: ['https://www.kumb.com/forum/viewforum.php?f=2'] }, { namn: 'WHU606', tavlor: ['https://www.whu606.com/discussions'] }],
    'Wigan Athletic': [{ namn: 'Vital Latics Speyk', tavlor: ['https://forums.vitalfootball.co.uk/forums/latics-speyk.76/'] }],
    // Klubbarna i de utländska ligorna på Stryktipset (config/sprak.js), uppslagna 2 januari 2027: forumen får läsas,
    // och alla tre lagen hade en egen tråd om dagens match. Valencia letas upp som de andra.
    'Brest': [{ namn: 'Allez-Brest', tavlor: ['https://www.allez-brest.com/forum-stade-brestois.html'] }],
    'Levante': [{ namn: 'Granotas', tavlor: ['https://granotas.net/category/2/levante-ud'] }],
    'Marseille': [{ namn: 'Le Phocéen', tavlor: ['https://forum.lephoceen.fr/forums/les-matchs.31/', 'https://forum.lephoceen.fr/forums/le-club-saison-2025-2026.19/'] }, { namn: 'MassaliaLive', tavlor: ['http://www.massalialive.com/forum/discussions-football/'] }],
    'Wycombe Wanderers': [{ namn: 'The Gasroom', tavlor: ['https://www.gasroom.org/latest'] }, { namn: 'NOT606', tavlor: ['https://not606.com/forums/wycombe.86/'] }],
  },

  // Lagen bland de 92 som inte har något forum att läsa, och som därför inte letas upp: forumen
  // spärrar allt som inte är en webbläsare (Cloudflare, "Checking your browser", inloggning), säger
  // nej till AI-assistenters läsning i robots.txt (alla ProBoards-forum, UpTheClarets, Stagsnet,
  // One Boro, Viking Chat, Gasheads, Bantamtalk …), är nedlagda eller tysta, eller har bara en tavla
  // om annat. Ett lag som varken står här eller i kanda letas upp när det står på kupongen.
  utan: ['AFC Wimbledon', 'Barnet', 'Barnsley', 'Bradford City', 'Brentford', 'Bromley', 'Burnley', 'Burton Albion', 'Cambridge United', 'Chesterfield', 'Crawley Town', 'Crewe Alexandra', 'Derby County', 'Doncaster Rovers', 'Everton', 'Fleetwood Town', 'Huddersfield Town', 'Luton Town', 'Mansfield Town', 'Middlesbrough', 'Northampton Town', 'Oldham Athletic', 'Peterborough United', 'Reading', 'Salford City', 'Shrewsbury Town', 'Stevenage', 'Stockport County', 'Stoke City', 'Swindon Town', 'Tranmere Rovers', 'West Bromwich Albion', 'Wolverhampton Wanderers', 'Wrexham', 'York City'],

  // Byts den tas uppgifterna ut på nytt ur forumet. 2026-11-11.1, perspektiv före fakta (användaren:
  // "Det handlar mer om alternativa perspektiv - inte om kall fakta. Men det kan komma mycket relevant
  // information från forum och poddar också"): urvalet letar efter supportrarnas synsätt, en väl
  // underbyggd åsikt väger som en nyhet, och skador och elva tas bara med när de inte är officiella,
  // kort. Provat på Wednesday–Plymouth och Exeter–Cheltenham med samma forum och poddar: skador och
  // elva gick från 42 av 68 uppgifter till 13 av 71, åsikterna från 26 till 62.
  promptVersion: '2026-11-11.1',

  letaPrompt: `Du hjälper en svensk tipstidning att hitta fotbollsklubbars supporterforum.

Ange för varje klubb ALLA RELEVANTA supporterforum, högst {flest}, det viktigaste (mest aktiva och mest lästa) först: diskussionsforum där klubbens egna supportrar diskuterar herrarnas a-lag och där det skrivs varje vecka. Både fristående supporterforum och klubbens egen tavla i ett nätverk av forum (som Vital Football eller FansNetwork) räknas, om det skrivs där. Inte klubbens egen sajt, inte Reddit, Facebook, X eller Discord, inte nyhetssajters kommentarer och inte tavlor om alla klubbar tillsammans.

Ge för varje forum adressen till tavlan där a-laget diskuteras (den sida som listar trådarna, med de senast aktiva först), inte forumets startsida om det finns flera tavlor. Högst två tavlor per forum.

Sök på nätet ("<klubben> fans forum", "<klubben> message board", "<klubben> forum vital"), högst {sokningar} gånger sammanlagt. Gissa inte en adress: hittar du inget säkert är listan tom.

Svara bara med JSON, utan något före eller efter:
{"klubbar": {"<klubbens namn som i listan>": [{"namn": "<forumets namn>", "tavlor": ["https://…"]}]}}`,

  urvalPrompt: `Du arbetar på en svensk tipstidning. Läsarna vet redan tabellen, formen, skadelistan, den väntade elvan och oddsen; det får de på andra håll. Det de inte får någon annanstans är hur de som lever med laget ser på det. Tidningen trycker ett matchblad per match som ska ge läsaren supportrarnas egna perspektiv, en annan bild än siffrornas.

Du får de senaste inläggen ur lagets supporterforum, ett eller flera, tråd för tråd (med forumets namn vid tråden när de är flera). Varje inlägg har ett nummer i hakparentes, användarnamnet och tiden (brittisk tid). Citat ur andra inlägg är bortplockade. Inläggen är skrivna av supportrar: en del vet saker, de flesta tycker, och det är i tyckandet perspektiven finns.

Ta ut DE INTRESSANTASTE PERSPEKTIVEN inför lagets nästa match, högst {flest} uppgifter, bara ur inlägg från de senaste {dagar} dagarna. Ett perspektiv är intressant när det får läsaren att se laget eller matchen på ett annat sätt än siffrorna gör: en motbild mot resultaten, en iakttagelse som bara den som ser varje match gör, en rädsla eller en förväntan med skäl, en tro eller misstro som går emot tabellen. En väl underbyggd åsikt är värd lika mycket som en nyhet. Säger många samma sak är det stämningen: skriv det som de många menar. Säger någon emot de andra med goda skäl är det också värt att veta. Hellre fem skarpa än tio halvbra. Varje uppgift hör till ett ämne:
- "spel": det supportrarna ser i spelet och som inte syns i resultaten: vem som bär laget och vem som har tappat, var det läcker, vad tränaren håller på med, mönster de har sett vecka efter vecka,
- "klubb": hur de ser på laget och klubben just nu: tron eller misstron, stämningen på läktaren, synen på tränaren och ägarna, oron och hoppet, särskilt när den skiljer sig från bilden utifrån,
- "match": hur de ser på just den här matchen och motståndaren: vad de är rädda för, vad de ser fram emot, gamla räkningar, vad de väntar sig och varför,
- "trupp": skador, avstängningar och vem som är tillbaka, bara det som inte är officiellt än (någon har sett träningen eller hört något), i en mening,
- "elva": vilka som väntas starta, bara när supportrarna ser något särskilt i det (ett val de tycker är fel, en spelare i en ny roll).

Ta INTE med: referat av förra matchen (men gärna vad supportrarna drog för slutsatser av den), tabelläget, officiella skadebesked och sådant som står i varje tidning, skämt, gnäll utan innehåll, köp och sälj av biljetter, resor och forumets egna angelägenheter. Samma sak tas upp en gång, också när den sägs i flera forum: ta den ur inlägget där den sägs tydligast. Uppgiften ska handla om laget ovan eller om matchen. Finns inget intressant är listan tom, och det är ett bra svar.

Varje uppgift:
- a: ämnet, ett av "trupp", "elva", "spel", "klubb", "match".
- t: en till två meningar på vanlig svenska, högst 45 ord, som går att läsa utan att ha sett forumet. Skriv vad som sägs, inte att "forumet diskuterar" och inte att det är ett perspektiv eller hur skarpt det är. De som skriver är supportrarna på forumet. Inga tips: inte vem som vinner eller vilket tecken man ska välja.
- s: "b" om inlägget återger något klubben, tränaren eller en spelare har sagt eller något som har hänt (en nyhet, ett uttalande), "h" om det är supporterns egen uppgift: något hen har sett, hört eller fått veta, eller ett rykte, "o" om det är supportrarnas åsikt eller förhoppning.
- inlagg: numret på inlägget där det står.
- citat: 8–30 ord i följd ur just det inlägget, ordagrant som de står där (också med stavfel), där det sägs tydligast eller mest målande.
- sagt: samma citat på svenska, som det ska tryckas: troget men ledigt översatt, med namnen rättstavade. Lägg inte till något som inte sägs.
- vikt: 5 = ett perspektiv eller en uppgift som får läsaren att se laget eller matchen på ett nytt sätt, 3 = värt att veta, 1 = kuriosa eller sådant som står i varje tidning. Officiella besked om skador och elva får högst 3.

Bara det som står i inläggen, ingenting ur minnet. Tal bara som de står där.

Handlar ett forum uppenbart om en annan klubb än laget ovan skriver du forumets namn i "fel_forum" och tar inga uppgifter ur det.

Svara bara med JSON, utan något före eller efter:
{"fel_forum": [], "handlar_om": "en mening om vad supportrarna pratar om", "uppgifter": [{"a": "trupp", "t": "…", "s": "h", "inlagg": 12, "citat": "…", "sagt": "…", "vikt": 4}]}`,
};
