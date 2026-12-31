// Banden och kanalerna till stereon i gymmet (rum-gym-stereo.js): musik att träna till, och inget nyare än nittiotalet.
//
// Banden är konserter som någon satt och spelade in på den tiden, ur Internet Archives samling av konserter som banden själva har gett
// lov till (Live Music Archive). Bänkblandningen är hopklippt av dem. Varje låt: [filen i arkivet, sekunder].
// nytt: så många decibel starkare eller svagare bandet spelas, så att alla låter lika starkt (mätt 2026-12-31).
export const ARKIV = 'https://archive.org/download/';
export const NIVA = { 'tsp1996-04-19.fm.flac16': 0, '311-1997-11-28.sbd.flac16': -1, 'localh1999-06-24-fm103.flac16': -2, 'candlebox1996-01-24.WW1.flac16': -3.5, 'mudhoney1989-03-30.lma': -4, 'Fugazi1995-04-04.flac16': 5, 'fugazi1997-05-03.flac16': 0.5, 'tsool1998-01-30.fm.flac16': -2.5, 'fishbone1989-05-27.flac16': 0.5, 'ssuckers1995-08-07.shfn': 0, 'bm1995-09-12.sbd': -4 };
export const BAND = [
  { id: 'blandning', namn: 'Bänkblandning', sidor: [
    [['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t01.mp3', 180], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t06.mp3', 182], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t06.mp3', 313], ['fugazi1997-05-03.flac16/fugazi1997-05-03t09.mp3', 238], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t10.mp3', 152], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t18.mp3', 225], ['fishbone1989-05-27.flac16/fishbone1989-05-27d1t06.mp3', 254], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t04.mp3', 314]],
    [['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t02.mp3', 203], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t05.mp3', 282], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t01.mp3', 265], ['ssuckers1995-08-07.shfn/ssuckers1995-08-07d1t02.mp3', 199], ['bm1995-09-12.sbd/bm19950912track15.mp3', 163], ['fishbone1989-05-27.flac16/fishbone1989-05-27d1t12.mp3', 257], ['localh1999-06-24-fm103.flac16/localh1999-06-24d2/localh1999-06-24d2t02.mp3', 429], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t07.mp3', 305]],
  ] },
  { id: 'pumpkins', namn: 'Smashing Pumpkins −96', sidor: [
    [['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t01.mp3', 290], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t02.mp3', 236], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t03.mp3', 217], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t04.mp3', 314], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t05.mp3', 472], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t06.mp3', 311], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t07.mp3', 305], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t08.mp3', 206], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d1t10.mp3', 260]],
    [['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t01.mp3', 180], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t02.mp3', 383], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t03.mp3', 267], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t04.mp3', 651], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t05.mp3', 282], ['tsp1996-04-19.fm.flac16/tsp1996-04-19.fm.d2t06.mp3', 350]],
  ] },
  { id: '311', namn: '311 −97', sidor: [
    [['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t01.mp3', 56], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t02.mp3', 203], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t03.mp3', 234], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t04.mp3', 182], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t05.mp3', 211], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t06.mp3', 158], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t07.mp3', 179], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t08.mp3', 177], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t09.mp3', 260], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t10.mp3', 237], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d1t11.mp3', 326]],
    [['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t01.mp3', 196], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t02.mp3', 154], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t03.mp3', 162], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t04.mp3', 166], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t05.mp3', 203], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t06.mp3', 182], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t07.mp3', 251], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t08.mp3', 240], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t09.mp3', 286], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t10.mp3', 331], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t11.mp3', 234], ['311-1997-11-28.sbd.flac16/311-1997-11-28.sbd.flac16/311-1997-11-28d2t12.mp3', 229]],
  ] },
  { id: 'localh', namn: 'Local H −99', sidor: [
    [['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t10.mp3', 272], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t11.mp3', 227], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t12.mp3', 336], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t13.mp3', 200], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t14.mp3', 260], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t15.mp3', 207], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t16.mp3', 200], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t17.mp3', 146], ['localh1999-06-24-fm103.flac16/localh1999-06-24d1/localh1999-06-24d1t18.mp3', 225]],
    [['localh1999-06-24-fm103.flac16/localh1999-06-24d2/localh1999-06-24d2t01.mp3', 330], ['localh1999-06-24-fm103.flac16/localh1999-06-24d2/localh1999-06-24d2t02.mp3', 429], ['localh1999-06-24-fm103.flac16/localh1999-06-24d2/localh1999-06-24d2t04.mp3', 689]],
  ] },
  { id: 'candlebox', namn: 'Candlebox −96', sidor: [
    [['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t01.mp3', 265], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t02.mp3', 275], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t03.mp3', 281], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t04.mp3', 285]],
    [['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t05.mp3', 189], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t06.mp3', 313], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t07.mp3', 180], ['candlebox1996-01-24.WW1.flac16/candlebox1996-01-24-westwood_one_live-t08.mp3', 368]],
  ] },
  { id: 'mudhoney', namn: 'Mudhoney −89', sidor: [
    [['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t01.mp3', 83], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t02.mp3', 219], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t03.mp3', 223], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t04.mp3', 174], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t05.mp3', 250], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t06.mp3', 348], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t07.mp3', 313], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t08.mp3', 196], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t09.mp3', 204]],
    [['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t11.mp3', 132], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t12.mp3', 329], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t14.mp3', 190], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t15.mp3', 128], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t16.mp3', 462], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t17.mp3', 145], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t18.mp3', 164], ['mudhoney1989-03-30.lma/Mudhoney 1989-03-30 Koln, Germany/Mudhoney 1989-03-30_t19.mp3', 547]],
  ] },
  { id: 'fugazi', namn: 'Fugazi −95', sidor: [
    [['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t02.mp3', 236], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t03.mp3', 162], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t04.mp3', 137], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t05.mp3', 144], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t06.mp3', 158], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t07.mp3', 287], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t08.mp3', 252], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t09.mp3', 250], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t10.mp3', 153], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t11.mp3', 273], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t12.mp3', 450], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d1t13.mp3', 228]],
    [['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t01.mp3', 101], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t02.mp3', 174], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t03.mp3', 223], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t04.mp3', 329], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t05.mp3', 170], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t06.mp3', 207], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t07.mp3', 172], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t08.mp3', 181], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t09.mp3', 167], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t10.mp3', 259], ['Fugazi1995-04-04.flac16/fugazi1995-04-04d2t11.mp3', 456]],
  ] },
  { id: 'soundtrack', namn: 'Soundtrack of Our Lives −98', sidor: [
    [['tsool1998-01-30.fm.flac16/tsool1998-01-30t01.mp3', 298], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t02.mp3', 271], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t03.mp3', 220], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t04.mp3', 171], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t05.mp3', 265]],
    [['tsool1998-01-30.fm.flac16/tsool1998-01-30t06.mp3', 233], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t07.mp3', 291], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t08.mp3', 379], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t09.mp3', 203], ['tsool1998-01-30.fm.flac16/tsool1998-01-30t10.mp3', 152]],
  ] },
];

// Kanalerna: riktiga webbradiokanaler som spelar nittiotal, på påhittade frekvenser. Alla är CORS-öppna (kontrollerat
// 2026-12-31). Adresserna går direkt till servern: streams.90s90s.de skickar okända namn till en kanal med nyare musik.
//   logg      [vems, kanalens nummer] i kanalernas egen lista över vad som spelas just nu
//   reserv    liknande kanaler från åttiotalet, i tur och ordning: när den första inte svarar, och när den spelar något
//             som är nyare än nittiotalet (NYA)
const R = 'https://regiocast.streamabc.net/regc-';
const ROCK80 = { url: `${R}80s80srock2191507-mp3-192-4255750`, logg: ['80s80s', 440] };
const HIPHOP80 = { url: `${R}80s80shiphop3449572-mp3-192-3635250`, logg: ['80s80s', 647] };
const DANS80 = { url: `${R}80s80sdance2523717-mp3-192-6754296`, logg: ['80s80s', 673] };
const TECHNO80 = { url: `${R}80s80stechno-mp3-192-6907852`, logg: ['80s80s', 780] };
export const KANALER = [
  { id: 'rock', f: 89.1, namn: 'Rock', url: `${R}90s90srock1436287-mp3-192-2191420`, reserv: [ROCK80], logg: ['90s90s', 652] },
  { id: 'grunge', f: 91.6, namn: 'Grunge', url: `${R}90s90sgrunge7540920-mp3-192-4353468`, reserv: [ROCK80], logg: ['90s90s', 253] },
  { id: 'hardrock', f: 94.2, namn: 'Hårdrock', url: `${R}bobhairmetal-mp3-192-1656252`, reserv: [ROCK80], logg: ['bob', 790] },
  { id: 'hiphop', f: 96.8, namn: 'Hiphop', url: `${R}90s90shiphop9858510-mp3-192-3156332`, reserv: [HIPHOP80], logg: ['90s90s', 265] },
  { id: 'eurodance', f: 99.3, namn: 'Eurodance', url: `${R}90s90seurodance7558633-mp3-192-3419489`, reserv: [DANS80, HIPHOP80], logg: ['90s90s', 188] },
  { id: 'techno', f: 101.9, namn: 'Techno', url: `${R}90s90stechno2195701-mp3-192-2408420`, reserv: [TECHNO80, HIPHOP80], logg: ['90s90s', 261] },
  { id: 'rave', f: 104.4, namn: 'Rave', url: `${R}90s90srave-mp3-192-2687569`, reserv: [TECHNO80, HIPHOP80], logg: ['90s90s', 705] },
  { id: 'house', f: 106.9, namn: 'House', url: `${R}90s90shouse9480822-mp3-192-5444193`, reserv: [DANS80, HIPHOP80], logg: ['90s90s', 655] },
];
// En låt som den skrivs i NYA: artistens och låtens namn utan gäster, versioner och skiljetecken
const rent = (s) => String(s || '').toLowerCase().replace(/\s*[([].*$/, '').replace(/\s+(feat|ft|featuring|vs|pres|with)\b.*$/, '').replace(/[^\p{L}\p{N}]+/gu, '');
export const latnyckel = (artist, lat) => `${rent(artist)}|${rent(lat)}`;
// Låtarna som kanalerna spelar fast de är från 2000 eller senare, nyinspelningar och nya remixer inräknade, och några där
// året inte går att belägga. Ur sexton dagars listor (sex för reserverna), varje låt uppslagen för sig, 2026-12-31.
export const NYA = new Set([
  '3doorsdown|kryptonite', 'guanoapes|biginjapan', 'daysofthenew|runningknees', 'delasoul|allgood', 'foxybrown|candy',
  'gurusjazzmatazz|keepyourworries', 'jurassic5|whatsgolden', 'juvenile|slowmotion', 'mop|anteup',
  'peterock|grownmansport', 'atc|aroundtheworld', 'atc|myheartbeatslikeadrum', 'frenchaffair|myheartgoesboom',
  'loft|summersummer2022', 'loft|freeme', 'go|letsallchantclubchant', 'odyssey|talktome', 'prezioso|tellmewhymix',
  'carlcox|iwantyouforever', 'djmisjahdjtim|access', 'cosmicgate|firewire', 'lexykpaul|thegreatestdj',
  'mellowtrax|outaspace', 'tomcraft|prosac', 'vernon|wonderer', 'elektrochemielk|bassheavy', 'hex|alrighttolove',
  'raygod|releaseoffantasy', 'spiritofsound|combinationofsound', 'happyravers|hardcoredreams', 'powernation|myhouse',
  'mallinaga|sunrise', 'crashdïet|generationwild', 'heat|nationwide', 'heat|neverletgo',
  'hardcoresuperstar|moonshine', 'hollywoodrose|recklesslife', 'johndivatherocketsoflove|lolita',
  'johndivatherocketsoflove|voodoosexandvampires', 'johndivatherocketsoflove|wildlife', 'kissindynamite|ecstasy',
  'kissindynamite|glorydays', 'kissindynamite|ivegotthefire', 'kissindynamite|moneysexpower',
  'kissindynamite|queenofthenight', 'steelpanther|deathtoallbutmetal', 'steelpanther|eyesofapanther',
  'thedarkness|ibelieveinathingcalledlove', 'thedarkness|japaneseprisoneroflove', 'thedarkness|motorheart',
  'thedarkness|rockandrollpartycowboy', 'thepoodles|metalwillstandtall', 'thepoodles|nightofpassion',
  'petshopboys|westendgirls', 'jamieprincipalpetetongjulesbuckleytheheritageorchestra|yourlove',
  'artfuldodgerrominajohnson|movingtoofast', 'blacklegend|youseethetrouble', 'daftpunk|onemoretime',
  'modjo|lady', 'eddieamador|housemusic', 'windowsmashers|freetobe', 'dee|feelinghmpapaapaaa',
  'djjeanperan|letyourselfgo',
  'spiller|groovejet',
]);
