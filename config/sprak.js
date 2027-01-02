'use strict';

// ============================================================================
// Supporterpoddar och forum på andra språk än engelska till Helgarderat
// (2027-01-02, användarens önskemål: "Du får gärna lägga till forum och poddar
// till helgarderat oxå", när La Liga, Ligue 1, Serie A och Bundesliga kom med på
// Stryktipset). Klubbarna i de ligorna (sprak i UTLANDET, config/competitions.js)
// läses som de engelska i nattjobbet (scripts/tidning/poddar.mjs): deras
// poddar söks i landets Apple Podcasts och skrivs ut på sitt språk, och forumens
// trådar och datum läses på språket. Det som trycks är på svenska, som förut.
//
//   land      landets butik hos Apple Podcasts
//   namn      språket som det står i frågorna till Claude ("på spanska")
//   podd      vad podden kallas ("en spansk supporterpodd")
//   klubbar   klubbarna i frågan om poddar ("spanska fotbollsklubbar")
//   sokPodd   orden efter lagets namn när Apple söks
//   sokForum  så söks forumen på nätet
//   ledtrad   det Whisper får före utskriften, på språket (namnen stavas då bättre)
//   idag, igar och manader: så skriver forumen datum (gemener utan accenter)
//   infor     ord i ett avsnitts rubrik som säger att det handlar om nästa match
//   annat     trådar som inte handlar om a-laget, match och viktigt: de som gör det
//             (jämförs med rubriken i gemener utan accenter)
//   kort      kortnamn och smeknamn som lagen har i rubrikerna
// ============================================================================

module.exports = {
  es: {
    land: 'es',
    namn: 'spanska',
    podd: 'spansk',
    klubbar: 'spanska',
    sokPodd: ['podcast', 'futbol'],
    sokForum: '"foro <klubben>", "foro aficionados <klubben>", "<klubben> foro hilo jornada"',
    ledtrad: (lag, mot) => `Un podcast de aficionados del ${lag}${mot ? `, antes del partido contra el ${mot}` : ''}.`,
    spelare: 'Jugadores',
    idag: ['hoy'],
    igar: ['ayer'],
    manader: ['ene(?:ro)?', 'feb(?:rero)?', 'mar(?:zo)?', 'abr(?:il)?', 'may(?:o)?', 'jun(?:io)?', 'jul(?:io)?', 'ago(?:sto)?', 'sep(?:t|tiembre)?', 'oct(?:ubre)?', 'nov(?:iembre)?', 'dic(?:iembre)?'],
    infor: 'previa|pre partido|prepartido|antes del partido|antesala',
    annat: 'entradas|abonos?|viajes?|desplazamiento|porras?|quinielas?|femenino|juvenil|cadete|filial|cantera|baloncesto|politica|vendo|compro|apuestas|fantasy|comunio|presentaciones|presentacion de usuarios|normas|off topic|musica|cine|humor|historia|cumpleanos|camisetas?|loteria|gastronomia',
    match: 'partido|jornada|previa|post ?partido|cronica',
    viktigt: 'alineaci\\w*|once|lesi\\w*|bajas?|convocatoria|entrenador|mister|directiva|presidente|accionistas?|fichajes?|mercado|plantilla|sistema|portero|descenso|crisis|dimisi\\w*|vs',
    kort: { 'Athletic Club': ['Athletic', 'Bilbao'], 'Atlético Madrid': ['Atletico', 'Atleti'], 'Real Betis': ['Betis'], 'Celta Vigo': ['Celta'], 'Real Sociedad': ['Real Sociedad', 'Sociedad'], 'Real Madrid': ['Real Madrid', 'Madrid'], Barcelona: ['Barcelona', 'Barca'], 'Rayo Vallecano': ['Rayo'], 'Racing Santander': ['Racing'] },
  },
  fr: {
    land: 'fr',
    namn: 'franska',
    podd: 'fransk',
    klubbar: 'franska',
    sokPodd: ['podcast', 'foot'],
    sokForum: '"forum <klubben>", "forum supporters <klubben>", "<klubben> forum topic match"',
    ledtrad: (lag, mot) => `Un podcast de supporters de ${lag}${mot ? `, avant le match contre ${mot}` : ''}.`,
    spelare: 'Joueurs',
    idag: ['aujourd ?hui', "aujourd['’]hui"],
    igar: ['hier'],
    manader: ['janv(?:ier)?', 'fev(?:r|rier)?', 'mars?', 'avr(?:il)?', 'mai', 'juin', 'juil(?:let)?', 'aou(?:t)?', 'sept?(?:embre)?', 'oct(?:obre)?', 'nov(?:embre)?', 'dec(?:embre)?'],
    infor: 'avant match|avant le match|preview|presentation du match',
    annat: 'billets?|billetterie|abonnements?|deplacements?|covoiturage|pronos?|pronostics?|concours|feminines?|feminin|cfa|n3|reserve|u1\\d|formation|basket|rugby|handball|politique|vends?|achete|presentation des membres|presentez vous|regles|charte|hors sujet|musique|cinema|humour|histoire|anniversaires?|maillots?|paris sportifs|mpg|fantasy',
    match: 'match|journee|avant match|apres match',
    viktigt: 'compos?|composition|blesse\\w*|blessures?|groupe|entraineur|coach|direction|president|actionnaires?|mercato|transferts?|effectif|systeme|gardien|maintien|crise|vs',
    kort: { Marseille: ['Marseille', 'OM'], 'Paris Saint-Germain': ['PSG', 'Paris'], Lyon: ['Lyon', 'OL'], 'AS Monaco': ['Monaco', 'ASM'], 'AJ Auxerre': ['Auxerre', 'AJA'], 'Saint-Étienne': ['Saint Etienne', 'Sainte', 'ASSE'], 'Stade Rennais': ['Rennes'], Nice: ['Nice', 'OGC Nice'], Brest: ['Brest', 'Stade Brestois', 'SB29'] },
  },
  it: {
    land: 'it',
    namn: 'italienska',
    podd: 'italiensk',
    klubbar: 'italienska',
    sokPodd: ['podcast', 'calcio'],
    sokForum: '"forum <klubben>", "forum tifosi <klubben>", "<klubben> forum topic partita"',
    ledtrad: (lag, mot) => `Un podcast di tifosi del ${lag}${mot ? `, prima della partita contro il ${mot}` : ''}.`,
    spelare: 'Giocatori',
    idag: ['oggi'],
    igar: ['ieri'],
    manader: ['gen(?:naio)?', 'feb(?:braio)?', 'mar(?:zo)?', 'apr(?:ile)?', 'mag(?:gio)?', 'giu(?:gno)?', 'lug(?:lio)?', 'ago(?:sto)?', 'set(?:t|tembre)?', 'ott(?:obre)?', 'nov(?:embre)?', 'dic(?:embre)?'],
    infor: 'pre partita|prepartita|prima della partita|anteprima|vigilia|verso',
    annat: 'biglietti|abbonamenti|trasferte|pronostici|scommesse|fantacalcio|femminile|primavera|giovanili|under \\d+|basket|politica|vendo|compro|presentazioni|regolamento|off topic|musica|cinema|barzellette|storia|auguri|compleanno|maglie|cucina',
    match: 'partita|giornata|pre partita|post partita|pagelle',
    viktigt: 'formazion\\w*|infortun\\w*|convocati|allenatore|mister|societa|presidente|dirigenza|calciomercato|mercato|rosa|modulo|portiere|salvezza|esonero|crisi|vs',
    kort: { Internazionale: ['Inter'], 'AC Milan': ['Milan'], 'AS Roma': ['Roma'], Juventus: ['Juventus', 'Juve'], 'Hellas Verona': ['Verona'] },
  },
  de: {
    land: 'de',
    namn: 'tyska',
    podd: 'tysk',
    klubbar: 'tyska',
    sokPodd: ['podcast', 'fussball'],
    sokForum: '"<klubben> forum", "<klubben> fanforum", "<klubben> forum spieltag"',
    ledtrad: (lag, mot) => `Ein Fan-Podcast über ${lag}${mot ? `, vor dem Spiel gegen ${mot}` : ''}.`,
    spelare: 'Spieler',
    idag: ['heute'],
    igar: ['gestern'],
    manader: ['jan(?:uar)?', 'feb(?:ruar)?', 'mar(?:z)?|maerz|mrz', 'apr(?:il)?', 'mai', 'jun(?:i)?', 'jul(?:i)?', 'aug(?:ust)?', 'sep(?:t|tember)?', 'okt(?:ober)?', 'nov(?:ember)?', 'dez(?:ember)?'],
    infor: 'vorschau|vor dem spiel|vorbericht|gegen',
    annat: 'tickets?|karten|dauerkarten?|auswarts(?:fahrt|fahrer)\\w*|mitfahr\\w*|tippspiel|tipprunde|wetten|frauen|damen|jugend|nachwuchs|u\\d\\d|amateure|ii|handball|basketball|politik|verkaufe|suche|vorstellung|regeln|forumsregeln|off topic|musik|filme?|witze|geschichte|geburtstag\\w*|trikots?|comunio|kickbase|fantasy',
    match: 'spieltag|spiel|gegen|nach dem spiel|vor dem spiel|einzelkritik',
    viktigt: 'aufstellung|verletz\\w*|ausf[a-z]*lle|kader|trainer|vorstand|aufsichtsrat|investor\\w*|transfer\\w*|neuzug\\w*|system|taktik|torwart|abstieg\\w*|krise|entlass\\w*|vs',
    kort: { 'Bayern Munich': ['Bayern', 'FCB'], 'Borussia Dortmund': ['Dortmund', 'BVB'], 'Borussia Mönchengladbach': ['Gladbach', 'BMG'], 'Bayer Leverkusen': ['Leverkusen'], 'Eintracht Frankfurt': ['Frankfurt', 'Eintracht', 'SGE'], 'FC Cologne': ['Koln', 'Koeln', 'Effzeh'], 'VfB Stuttgart': ['Stuttgart', 'VfB'], 'Werder Bremen': ['Bremen', 'Werder'], 'Hamburg SV': ['HSV', 'Hamburg'], 'Schalke 04': ['Schalke', 'S04'], 'TSG Hoffenheim': ['Hoffenheim'], 'SC Freiburg': ['Freiburg'], Mainz: ['Mainz'], 'FC Augsburg': ['Augsburg'], 'VfL Wolfsburg': ['Wolfsburg'], 'RB Leipzig': ['Leipzig'] },
  },
};
