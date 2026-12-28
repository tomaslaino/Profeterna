// porten får en liten ljuslåda ovanför och ett emaljmärke på dörren (skiss)
export default (t) => {
  const sok = "    // (bokstäverna står ut från skylten: en skugga under";
  if (t.split(sok).length !== 2) throw new Error('hittar inte texten()');
  const ny = `    const portSk = \`<defs><radialGradient id="rf-gymsken"><stop offset="0" stop-color="#fff0b8" stop-opacity=".5"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></radialGradient></defs><ellipse cx="165" cy="300" rx="190" ry="120" fill="url(#rf-gymsken)" opacity="\${L.lampor ? 1 : 0}"/><rect x="52" y="258" width="226" height="54" rx="4" fill="#1a1a18"/><rect x="58" y="264" width="214" height="42" rx="2" fill="\${L.lampor ? '#fffbe6' : '#d8d2b8'}"/><text x="165" y="298" text-anchor="middle" font-family="Alfa Slab One, serif" font-size="25" letter-spacing="1" fill="#7a120e">AK TRETTON</text>\`;\n`;
  t = t.replace(sok, ny + sok);
  const s2 = 'let s = `<text x="${sk.x + sk.w / 2 + 2}"';
  if (t.split(s2).length !== 2) throw new Error('hittar inte let s i texten()');
  return t.replace(s2, 'let s = portSk + `<text x="${sk.x + sk.w / 2 + 2}"');
};
