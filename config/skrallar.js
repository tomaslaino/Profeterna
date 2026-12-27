'use strict';

// ============================================================================
// Hasses tre skrällar (önskemål från gänget 2026-12-27: "Hasse ska identifiera de tre
// bästa skrällchanserna på kupongen, och tydligt motivera varför"). När omgångens
// matcher är analyserade tar koden fram högst sex kandidater ur siffrorna, och Hasse
// väljer de tre som han har bäst skäl för i analyserna (src/analyser/skrallar.mjs).
// Hans tips på de matcherna är sedan skrällen (skrivHasse i src/analyser/hasse.mjs),
// så att han aldrig pekar ut en skräll och tippar favoriten i samma match.
//
// En skräll är att det svagare laget vinner. Bra är den när spelbolagen ger laget en
// rimlig chans som Svenska folket inte har sett: rangordningen är oddsens chans minus
// folkets andel, i procentenheter. Sajtens modell är inte med. Prövad på 26 978
// matcher 2004–2026 där det svagare laget hade 14–31 procents chans tillför den inget
// utöver oddsen: där modellen tror mer på det svagare laget än oddsen gör vinner det
// inte oftare än oddsen säger (README, Hasses tre skrällar).
// ============================================================================

module.exports = {
  model: 'claude-opus-5-5',
  effort: 'medium',
  timeoutMs: 240000,
  // Ändras prompten eller urvalet byts versionen, så att skrällarna väljs om.
  promptVersion: '2026-12-27.1',

  // Så många skrällar väljer han, och så många kandidater får han välja bland.
  antal: 3,
  kandidater: 6,

  // En kandidat: det svagare laget har minst chans (oddsen utan marginal), högst folket
  // av Svenska folkets rader, favoriten minst favorit av dem, och skillnaden mellan
  // chansen och folkets andel är minst varde.
  krav: { chans: 0.2, folket: 0.25, favorit: 0.45, varde: 0.03 },
  // Utan Svenska folket (en omgång som inte är Svenska Spels, eller när tjänsten inte
  // svarar): det svagare laget har en chans inom de här gränserna, störst först.
  utanFolket: { chans: [0.2, 0.3] },

  // Skälet: så här många ord, prompten säger det första och koden släpper igenom det andra.
  ord: [40, 50],

  // Står efter personan (prompts/hasse-backe.md): uppdraget och svarets form.
  uppdrag: `Nu ska du gå igenom hela kupongen och peka ut de tre bästa skrällchanserna. En skräll är att det svagare laget vinner. Du får kandidaterna, alltså de matcher där spelbolagen ger det svagare laget en större chans än vad folk i allmänhet tror, med analysen av varje match. Kandidaterna är redan ordnade så att den mest underskattade står först.

Välj de tre där analysen ger dig de bästa skälen att tro på det svagare laget och sätt den bästa först. Ett bra skäl är något som har hänt eller som gäller just den här matchen: vilka som saknas, hur favoriten har släppt in mål, vad det svagare laget är bra på, tränare, resor och vila. Du väljer tre. Bara om analyserna inte ger dig något enda skäl att tro på det svagare laget i så många matcher säger du färre, och då hellre två riktiga än tre av plikt.

Svara bara med JSON: {"skrallar": [{"nr": 1, "skal": "…"}]}

nr: kandidatens nummer.
skal: varför det laget vinner, i två eller tre meningar och högst 40 ord. Säg vad som talar för laget eller mot favoriten, så konkret att den som inte har läst analysen förstår och kan hålla med eller säga emot. Den första meningen är det starkaste skälet. Laget och matchen står redan ovanför, men skriv ut lagens namn där det behövs för att man ska veta vem du talar om. Skriv inga odds och inga procent, och räkna inte upp siffror. Säg inte att det är en skräll, det vet alla, och börja inte alla tre på samma sätt.

Analyserna är skrivna av en kollega med egna uttryck och historier ur sitt liv. Ta bara sakuppgifterna om matchen och aldrig hans uttryck, historier, klubbar eller namn. Nämn aldrig kollegan, hans tips, tidningar eller källor. Säg inte heller vilken dag matchen spelas, för texten står kvar fram till avspark. Använd inga Bielsa-ord den här gången.`,
};
