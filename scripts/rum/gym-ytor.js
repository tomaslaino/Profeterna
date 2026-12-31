// Ytorna i gymmet AK Tretton, för bakningen (scripts/rum/gym.html): färg, sträv eller blank, metall och relief räknas i
// grafikkortet ur var i rummet punkten ligger, i cm. Oljefärg som har släppt i sjok, fukt från rören, betong med
// sprickor, plywood, rispat stål. Finns bara här: i sajten är rummet en bild.
export const GLSL = `
float h1(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 h3(vec3 p) { return vec3(h1(p), h1(p + 71.3), h1(p + 153.7)); }
float ns(vec3 p) { vec3 i = floor(p); vec3 f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * ns(p); p = p * 2.03 + 17.1; a *= .5; } return s / .984; }
float f3(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * ns(p); p = p * 2.07 + 9.7; a *= .5; } return s / .875; }
// sprickor: avståndet till närmaste gräns mellan två celler
float cell(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 mg = vec2(0.), mr = vec2(0.); float md = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 r = g + h3(vec3(i + g, 3.)).xy - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  md = 9.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x, y); vec2 r = g + h3(vec3(i + g, 3.)).xy - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); }
  return md; }
uniform float uHus; uniform float uTAK; uniform vec2 uHink; uniform vec2 uPlatt; uniform vec4 uText; uniform sampler2D uTextT; uniform vec2 uBank;
struct Yta { vec3 f; float r; float m; float h; };
vec3 lin(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }

Yta vagg(vec3 p, vec3 n) {
  bool sida = abs(n.x) > .5; vec2 q = sida ? vec2(p.z + 3000. * sign(p.x), p.y) : vec2(p.x, p.y); vec3 s = vec3(q, 4.); float y = p.y;
  Yta o; o.m = 0.;
  float topp = smoothstep(-.35, .35, y - RANDY + (f3(s * .4) - .5) * 1.1);
  vec3 gul = mix(lin(204., 192., 150.), lin(182., 168., 126.), fb(s * .012)); vec3 gron = mix(lin(112., 128., 108.), lin(92., 110., 92.), fb(s * .014 + 5.));
  bool hus = uHus > 0. && !sida && p.z < 0.; float hust = 0.; float husr = 0.; float hush = 0.;
  if (hus) { // ovanför trottoaren samma puts med vågräta fogar som ute, under den husets grund i granit
    hust = step(uHus, y); float gy = fract((y - uHus) / 25.); float fo = smoothstep(.06, .035, min(gy, 1. - gy));
    gul = mix(lin(218., 205., 172.), lin(198., 184., 148.), fb(s * .012)) * (1. - .62 * fo);
    float rad = floor(y / 50.); float bx = q.x / 96. + .5 * mod(rad, 2.) + .16 * (h1(vec3(rad, 3., 1.)) - .5); vec2 bf = vec2(fract(bx), fract(y / 50.)); vec2 bi = vec2(floor(bx), rad); float kn = min(min(bf.x, 1. - bf.x) * 96., min(bf.y, 1. - bf.y) * 50.) + 1.6 * (f3(s * .3) - .5); float ff = smoothstep(2.3, 1.1, kn); float rund = smoothstep(0., 9., kn);
    vec3 gr = mix(lin(168., 161., 146.), lin(138., 133., 122.), h1(vec3(bi, 5.))) * (.78 + .4 * fb(s * .07)); gr *= .82 + .36 * ns(s * 1.7); gr = mix(gr, lin(92., 86., 74.), ff);
    float ba = smoothstep(uHus - 15., uHus - 14., y) * (1. - hust); gr = mix(gr, lin(186., 178., 160.) * (.8 + .3 * fb(s * .07)), ba); gr *= 1. - .55 * smoothstep(3., 0., abs(y - uHus + 15.5)); ff *= 1. - ba; rund = mix(rund, 9., ba);
    gron = gr; topp = hust; hush = mix(1.6 * rund + 1.1 * fb(s * .09) + .25 * ns(s * .9) - .8 * ff, -.12 * fo, hust); husr = mix(.8, .9, hust);
  }
  o.f = mix(gron, gul, topp); o.f *= .9 + .2 * fb(s * .05);
  o.r = mix(.34, .5, topp) + .16 * (fb(s * .09) - .5); o.h = .05 * f3(s * vec3(1.5, 1.1, 1.)); if (hus) { o.r = husr; o.h = hush; }
  // den svarta randen, dragen för hand
  float rand = smoothstep(3.7, 3.2, abs(y - RANDY + (f3(vec3(q.x * .05, 2., 8.)) - .5) * 1.4 + (ns(s * 1.3) - .5) * .5)); if (!hus) o.f = mix(o.f, lin(26., 29., 25.), rand * .93);
  // klubbens namn, målat med schablon och slitet
  if (!sida && p.z < 0. && uText.z > 0.) { vec2 t = (q - uText.xy) / uText.zw + .5; if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) { float a = texture2D(uTextT, t).r; a *= smoothstep(.36, .5, fb(s * .14) + .1) * (.75 + .25 * f3(s * .8)); o.f = mix(o.f, lin(38., 54., 42.), a * .9); o.r = mix(o.r, .7, a); } }
  // smuts: från golvet, i hörnen, och svarta märken efter skivor
  float ned = exp(-y / 34.); o.f *= 1. - .5 * ned * (.5 + fb(s * .06)); o.r += .25 * ned;
  float marke = smoothstep(.6, .9, ns(vec3(q.x * .05 + .6 * ns(s * .04), q.y * .16 + q.x * .012, 21.))) * smoothstep(95., 20., y) * fb(s * .5); o.f *= 1. - .3 * marke;
  float gammal = fb(s * .011 + 40.); o.f *= .84 + .3 * gammal;
  // fukten från rören: ränder ner från taket, med en gul kant
  float k = q.x / 13.; float rin = smoothstep(.5, .82, ns(vec3(k, 1., 7.)) * .8 + .2 * ns(vec3(k * 4., 1., 9.))); float lan = 30. + 330. * pow(ns(vec3(k * .7, 5., 3.)), 1.6);
  float ner = rin * exp(-(uTAK - y) / lan) * (.55 + .45 * ns(vec3(q.x * .7, q.y * .02, 2.)));
  float stor = smoothstep(.5, .72, fb(vec3(q.x * .006, q.y * .008, 90.)) + .22 * smoothstep(uTAK - 210., uTAK, y));
  float vat = clamp(ner * .95 + stor * .5, 0., 1.); float kantv = smoothstep(.1, .3, vat) * smoothstep(.62, .34, vat);
  o.f = mix(o.f, o.f * vec3(.66, .56, .4), vat * .85); o.f *= mix(vec3(1.), vec3(.86, .74, .5), kantv * .55); o.r -= .14 * vat;
  // mögel uppe vid taket och nere i kröken
  float mog = smoothstep(.55, .72, fb(s * .16 + 60.) * .7 + .3 * ns(s * 1.6)) * (smoothstep(uTAK - 120., uTAK, y) * .8 + ned * .7) * smoothstep(.42, .6, fb(s * .012 + 13.)); o.f = mix(o.f, lin(34., 38., 28.), mog * .75);
  // färgen har släppt i sjok: först ett äldre lager, sedan puts, och längst in tegel
  float fl = .74 * fb(s * .0115 + 7.) + .2 * fb(s * .045 + 3.) + .06 * fb(s * .22); fl += .045 * exp(-y / 45.) + .03 * vat - .022 * topp;
  if (!sida && p.z < 0. && uText.z > 0.) { vec2 t = abs((q - uText.xy) / uText.zw); fl -= .12 * smoothstep(.62, .45, max(t.x, t.y)); }
  float T = .628; if (hus) fl -= .2 * (1. - hust) + .03; // (det äldre lagret skymtar bara här och där: en ljus kant runt varje fläck såg ut som ett fel i bilden)
  float glimt = smoothstep(.5, .68, ns(s * .1 + 31.)); float aldre = smoothstep(T - .011 * glimt - .001, T - .007 * glimt + .003, fl); float puts = smoothstep(T - .001, T + .006, fl); float kr = smoothstep(T - .035, T - .012, fl) * (1. - aldre); float te = smoothstep(T + .05, T + .058, fl + .02 * (ns(s * .5) - .5));
  o.f *= 1. + .06 * kr; o.h += .06 * kr;
  o.f = mix(o.f, mix(lin(118., 124., 114.), lin(164., 154., 124.), topp) * (.8 + .3 * fb(s * .1)), aldre); o.h -= .06 * aldre;
  vec3 pf = mix(lin(158., 150., 134.), lin(128., 120., 106.), fb(s * .09)) * (.8 + .4 * f3(s * .9)); o.f = mix(o.f, pf, puts); o.r = mix(o.r, .95, puts); o.h = mix(o.h, -.2 + .2 * fb(s * .5), puts); // (en smal skugga där färgen sticker ut över putsen)
  o.f *= 1. - .3 * puts * smoothstep(T + .016, T + .004, fl);
  vec2 tq = vec2(q.x + 13. * mod(floor(q.y / 8.), 2.), q.y); vec2 tc = floor(tq / vec2(26., 8.)); vec2 tf = fract(tq / vec2(26., 8.)); float fog = smoothstep(.0, .035, min(tf.x, 1. - tf.x)) * smoothstep(0., .11, min(tf.y, 1. - tf.y));
  vec3 tg = mix(lin(140., 102., 82.), lin(112., 82., 68.), h1(vec3(tc, 1.))) * (.7 + .6 * fb(s * .35)); tg = mix(lin(132., 126., 112.), tg, fog); o.f = mix(o.f, tg, te); o.h = mix(o.h, -1. + .55 * fog + .3 * fb(s * .6), te); o.r = mix(o.r, .92, te);
  return o;
}
Yta golv(vec3 p) {
  vec3 s = vec3(p.xz, 1.); Yta o; o.m = 0.; vec2 w = p.xz + 26. * vec2(f3(s * .02), f3(s * .02 + 9.));
  float a = fb(s * .008); float b = fb(s * .045 + 3.); float c = fb(s * .4 + 11.);
  o.f = mix(lin(134., 131., 118.), lin(160., 154., 138.), a) * (.72 + .36 * b + .2 * c);
  // målad en gång, grå: kvar där ingen går
  float farg = smoothstep(.5, .56, fb(s * .013 + 21.) * .7 + .3 * fb(s * .11)); o.f = mix(o.f, lin(118., 121., 112.) * (.85 + .3 * b), farg * .28);
  o.r = mix(.6, .44, farg) + .3 * (c - .5) - .1 * a; o.h = .1 * c - .1 * farg + .05 * f3(s * 1.4);
  float korn = smoothstep(.76, .84, ns(s * .9)); o.f *= 1. - .16 * korn; o.f *= 1. + .12 * smoothstep(.8, .86, ns(s * 1.1 + 40.));
  // sprickorna och fogarna
  float sp = cell(w / 235.) * 235.; float finns = smoothstep(.46, .56, ns(s * .0065 + 4.)); float spr = smoothstep(.75 + .5 * c, .12, sp) * finns; o.f *= 1. - .8 * spr; o.h -= .8 * spr; o.f *= 1. - .16 * smoothstep(7., 0., sp) * finns;
  float fx = abs(mod(p.x + 190., 380.) - 190.); float fz = abs(mod(p.z + 60., 380.) - 190.); float fo = smoothstep(.7, .3, min(fx, fz)); o.f *= 1. - .7 * fo; o.h -= .5 * fo;
  // damm och smuts längs väggarna, krita vid plattformen och bänken, gummimärken
  o.f *= 1. - .35 * smoothstep(70., 0., p.z + 330.) * (.5 + b);
  if (uPlatt.x > -9000.) { float d = length((p.xz - uPlatt - vec2(20., 128.)) * vec2(.55, 1.4)); float kr = exp(-d * d / 5200.) * smoothstep(.36, .7, fb(s * .07 + 31.)); o.f = mix(o.f, lin(214., 210., 198.), kr * .75); o.r = mix(o.r, .95, kr); }
  { float d = length(p.xz - uBank - vec2(-20., 120.)); float kr = exp(-d * d / 5200.) * smoothstep(.45, .75, fb(s * .08 + 51.)); o.f = mix(o.f, lin(210., 206., 194.), kr * .4); }
  { vec2 rk = floor(p.xz / 170.); vec3 rh = h3(vec3(rk, 6.)); float ra = length(p.xz - (rk + rh.xy) * 170. - vec2(0., 120.)) - 120.; float gm = smoothstep(2.2, .6, abs(ra)) * smoothstep(.5, .72, ns(s * .05 + 8.)) * step(.45, rh.z); o.f *= 1. - .3 * gm; }
  // det våta kring hinken
  vec2 v = p.xz - uHink - vec2(8., 26.); float dv = length(v * vec2(.62, 1.15)) + 60. * (fb(s * .025 + 2.) - .5); float fukt = smoothstep(105., 40., dv); float pol = smoothstep(47., 43., dv);
  o.f *= mix(1., .5, fukt); o.r = mix(o.r, .24, fukt * .8); o.r = mix(o.r, .03, pol); o.h = mix(o.h, 0., pol); o.f *= mix(1., .62, pol);
  return o;
}
Yta tak(vec3 p) { vec3 s = vec3(p.xz, 7.); Yta o; o.m = 0.; float br = floor(p.z / 15.); float f = fract(p.z / 15.); o.f = lin(168., 160., 134.) * (.72 + .22 * h1(vec3(br, 1., 1.)) + .3 * (fb(s * vec3(.01, .2, 1.)) - .5) + .3 * (fb(s * .05) - .5)); float fog = smoothstep(.06, .0, min(f, 1. - f)); o.f *= 1. - .4 * fog; o.h = -.5 * fog + .2 * fb(s * .3); o.r = .92;
  float fl = smoothstep(.54, .7, fb(s * .008 + 5.)); o.f *= mix(vec3(1.), vec3(.55, .43, .27), fl); return o; }
Yta trad(vec3 p, vec3 s, vec3 a, vec3 b) { Yta o; o.m = 0.; float r = ns(s) * .6 + .4 * ns(s * vec3(1.3, 6., 6.)); float g = fract(r * 7.); o.f = mix(a, b, smoothstep(.1, .9, g)) * (.8 + .4 * fb(p * .06)); o.f *= .9 + .2 * ns(s * vec3(2., 26., 26.)); o.r = .5 + .2 * g; o.h = .05 * g; return o; }
Yta plattform(vec3 p, vec3 n) {
  vec3 q = p - vec3(uPlatt.x, 0., uPlatt.y); Yta o; float gu = smoothstep(94.6, 95.2, abs(q.x));
  o = trad(p, vec3(p.x * .012, p.z * .16, p.y * .2 + floor(q.z / 61.) * 9.), lin(188., 144., 90.), lin(152., 106., 58.)); o.r = .42;
  float fog = smoothstep(.5, .2, min(abs(q.z - 0.), abs(abs(q.x) - 0.) + 99.)); o.f *= 1. - .75 * fog; o.h -= .5 * fog;
  float slit = fb(vec3(p.xz * .03, 5.)); o.f = mix(o.f, lin(206., 184., 148.), smoothstep(.46, .72, slit) * .5); float kr = smoothstep(.45, .72, fb(vec3(p.xz * .045, 9.))) * exp(-dot(q.xz - vec2(0., 20.), q.xz - vec2(0., 20.)) / 6400.); o.f = mix(o.f, lin(226., 222., 212.), kr * .8); o.r = mix(o.r, .9, kr);
  float ro = smoothstep(.73, .77, ns(vec3(p.x * .05, p.z * .9, 2.))) * .4; o.f *= 1. - ro * .5;
  Yta g; g.m = 0.; g.f = lin(38., 39., 40.) * (.8 + .5 * fb(p * .08)); g.f = mix(g.f, lin(110., 116., 122.), step(.93, ns(p * 1.35)) * .5); g.r = .88; g.h = .06 * f3(p * 1.7); float fg = smoothstep(.5, .2, abs(abs(q.x) - 147.)); g.f *= 1. - .6 * fg; g.h -= .5 * fg; float kv = exp(-pow((abs(q.x) - 128.) / 17., 2.)) * smoothstep(74., 20., abs(q.z - 6.)); g.f = mix(g.f, lin(96., 92., 84.), kv * .55 * fb(p * .1));
  if (abs(n.y) < .5) { g.f *= .8; if (gu < .5) o.f *= .72 + .3 * step(.5, fract(p.y / 2.3)); }
  o.f = mix(o.f, g.f, gu); o.r = mix(o.r, g.r, gu); o.h = mix(o.h, g.h, gu); return o; }
Yta matta(vec3 p, vec3 n) { Yta o; o.m = 0.; vec2 r = fract(p.xz / 5.) - .5; float d = abs(r.x) + abs(r.y); o.f = mix(lin(44., 52., 66.), lin(60., 70., 88.), smoothstep(.2, .42, d)); o.h = .22 * smoothstep(.18, .4, d); o.f *= .75 + .5 * fb(p * .03); o.r = .8; float sl = fb(p * .05 + 70.); o.f = mix(o.f, lin(120., 122., 124.), smoothstep(.5, .78, sl) * .35); return o; }
Yta metall(vec3 p, vec3 f, float r, float skav) { Yta o; o.m = .35; o.f = f * (.86 + .28 * fb(p * .09)); o.r = r + .2 * (fb(p * .3) - .5); o.h = 0.03 * f3(p * 1.2); float c = smoothstep(.7 - skav, .72 - skav, fb(p * .21 + 5.) * .75 + .25 * ns(p * 1.4)); o.f = mix(o.f, mix(lin(110., 70., 44.), lin(150., 152., 150.), ns(p * .8)), c); o.r = mix(o.r, .7, c); o.h -= .12 * c; return o; }
Yta tyg(vec3 p, vec3 f, float r) { Yta o; o.m = 0.; o.f = f * (.82 + .36 * fb(p * .07)); o.r = r + .15 * (fb(p * .2) - .5); o.h = .05 * f3(p * 1.5); return o; }
Yta ytan(vec3 p, vec3 n, vec3 bas) {
#if YTA == 1
  return vagg(p, n);
#elif YTA == 2
  return golv(p);
#elif YTA == 3
  return tak(p);
#elif YTA == 4
  return plattform(p, n);
#elif YTA == 5
  return matta(p, n);
#elif YTA == 6
  Yta o = metall(p, bas, uR, uSkav); o.m = uM; return o;
#elif YTA == 7
  return trad(p, vec3(p.y * .02, p.x * .3, p.z * .3), bas, bas * vec3(.62, .55, .45));
#elif YTA == 8
  return trad(p, vec3(p.x * .02, p.y * .3, p.z * .3), bas, bas * vec3(.62, .55, .45));
#elif YTA == 13
  return trad(p, vec3(p.z * .02, p.x * .3, p.y * .3), bas, bas * vec3(.62, .55, .45));
#elif YTA == 9
  // galonen: små veck, och nött ljusare där man ligger
  Yta o; o.m = 0.; float ce = cell(p.xz * .55 + p.y * .4); o.f = bas * (.8 + .35 * fb(p * .06)); o.f = mix(o.f, bas * 1.7 + .03, smoothstep(.5, .75, fb(p * .05 + 3.)) * .4); o.r = .36 + .15 * (1. - smoothstep(0., .1, ce)); o.h = .06 * smoothstep(0., .14, ce); return o;
#elif YTA == 10
  // tejpen: vävd, i lager
  Yta o; o.m = .3; o.f = bas * (.8 + .3 * fb(p * vec3(.1, .1, .5))); o.r = .42; float la = fract(p.z / 9. + p.x * .012); o.h = .03 * (sin(p.x * 9.) * sin(p.z * 9.)) + .2 * smoothstep(0., .06, la); o.f *= .8 + .2 * smoothstep(0., .05, la); return o;
#elif YTA == 11
  // rören, lindade i väv
  Yta o; o.m = 0.; float v = fract(p.x / 17. + .25 * sin(atan(p.y - uTAK + 34., p.z + 284.))); o.f = bas * (.76 + .4 * fb(p * .05)); float ka = smoothstep(.0, .05, v) * smoothstep(1., .93, v); o.f *= .66 + .34 * ka; o.h = .5 * ka + .08 * f3(p * 1.3); o.r = .95; o.f = mix(o.f, o.f * vec3(.6, .47, .3), smoothstep(.52, .66, fb(p * .014 + 8.))); return o;
#else
  return tyg(p, bas, uR);
#endif
}
`;
export const NR = { vagg: 1, golv: 2, tak: 3, plattform: 4, matta: 5, metall: 6, trastaende: 7, traliggande: 8, galon: 9, tejp: 10, lind: 11, slat: 12, tralangs: 13 };
