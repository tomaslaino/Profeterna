// Med en skuggkarta kraschar grafikkort av typen PowerVR (Pixel 10 i Chrome):
// alltid vid bild 9–10, med drivrutinen (LoadTextureState) eller med ett
// grafikkort som hänger sig, och all 3D på sidan försvinner. Det spelar ingen
// roll hur ofta skuggorna räknas om, hur de filtreras, om bara bordet tar emot
// dem eller hur fort bilderna ritas; utan skuggkarta håller det. Där ritas 3D-
// delarna (rum-3d.js, rum-saker.js, rum-inredning.js och rum-dator.js)
// därför utan skuggor. ?rum-skuggor visar dem ändå, för att prova nya versioner
// av drivrutinen.
export function utanSkuggor(renderare) {
  if (/[?&]rum-skuggor\b/.test(location.search)) return false;
  return /PowerVR/i.test(grafikkort(renderare));
}

// grafikkortets namn (tomt om det inte går att få veta)
export function grafikkort(renderare) {
  const g = renderare.getContext();
  const d = g.getExtension('WEBGL_debug_renderer_info');
  return d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : '';
}

// three.js frågar efter varje grafikprogram efter dess fellogg (getProgramInfoLog och två
// getShaderInfoLog) och om det gick att länka. Det är frågor som väntar in grafikprocessen:
// under starten, när den har texturer och ritningar i kö, står huvudtråden still tills allt
// före är gjort, för ungefär hundra program i rummet (i en svag telefon 0,7 sekunder sammanlagt,
// 2026-11-18). Loggen behövs bara när något är fel, så den läses bara med ?rum-fel, där
// felrutan (rum-fel.js) visar den.
export function felkoll(renderare) {
  renderare.debug.checkShaderErrors = /[?&]rum-fel\b/.test(location.search);
  // (och hur skarpa texturer kortet klarar: three.js frågar det när den första texturen läggs upp, mitt i kön av
  // allt annat, och kommer ihåg svaret. Här är kön tom)
  renderare.capabilities.getMaxAnisotropy();
}

// Två saker till får huvudtråden att stå och vänta på grafikprocessen under starten, och de väntorna
// blir längre ju mer grafikkortet har att göra med annat (en film, en annan flik, en skärm som speglas):
//
// – Varje gång en duk byter storlek. three.js setPixelRatio och setSize byter den var för sig, bredden och
//   höjden var för sig, alltså fyra gånger innan något har ritats. Med matt() får duken sin storlek innan
//   grafikfönstret öppnas, och sedan sätts allt på en gång till samma storlek, som inte är något byte.
export const matt = (canvas, w, h, pr) => {
  canvas.width = Math.floor(w * pr);
  canvas.height = Math.floor(h * pr);
  return canvas;
};
// – Första gången ett grafikprogram används frågar three.js efter dess variabler, och svaret kommer först
//   när allt som redan står i kö är gjort. Mitt i en bild är det alla ritningar före. Här frågas de färdiga
//   programmen innan något ritas, när kön är tom.
export function fraga(renderare) {
  for (const p of renderare.info.programs || []) {
    try { if (!p.isReady || p.isReady()) p.getUniforms(); } catch (err) { /* då när det används */ }
  }
}
