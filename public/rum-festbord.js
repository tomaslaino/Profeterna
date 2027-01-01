// Festbordet: det som står på gängets runda bord på själva högtidsdagen (rum-stunder.js säger vilken dag och hur
// långt kvällen har gått, rum-3d.js ställer det på bordet). Maten tar slut: steg 0 är nydukat och 4 nästan uppätet.
//
//   pask       ett stort pappägg med godis, ett fat äggalvor med kaviar och dill, och en skål med målade ägg
//   midsommar  jordgubbstårta, ett fat med sill och lök, färskpotatis med dill och tre nubbar
//   kraftor    ett berg av kräftor med dillkronor, ost, tre nubbar och skalen på ett fat
//   jul        griljerad skinka som skärs upp, ett pepparkakshus och en skål med köttbullar och prinskorv
//   nyar       en tårta med det nya årets siffror, champagne på kylning och tre glas
//   lucia      lussekatter, pepparkakor, glögg och ett levande ljus
//
// Byggt i centimeter med y uppåt från skivan och z mot betraktaren; gruppen skalas med K. Platsen är bordets främre
// halva (rum-3d.js, PLATSER): bakom den ligger händerna, flaskorna och kupongerna, till vänster står pennkoppen och
// växten. Allt har färgen i hörnen och slås ihop till två delar, en blank och en matt, och glaset för sig: högst tre
// ritanrop hur mycket som än står där.
//
// festbord({ mat, mesh }) → bygg({ namn, steg, ar }) → gruppen (userData.eld: lågorna att fladdra, [x, y, z] i gruppen)

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const K = 2.75;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const V2 = (x, y) => new THREE.Vector2(x, y);
const PI = Math.PI;
// samma slump varje gång (frö s)
const slump = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function festbord({ mat, mesh }) {
  const M = {};
  const blankMat = () => (M.blank ||= mat('#ffffff', { vertexColors: true, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.2 }));
  const mattMat = () => (M.matt ||= mat('#ffffff', { vertexColors: true, roughness: 0.78, clearcoat: 0.06, side: THREE.DoubleSide }));
  const glasMat = () => (M.glas ||= new THREE.MeshPhysicalMaterial({ color: '#eef4f2', transparent: true, opacity: 0.3, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false }));

  // ---------- byggklossarna ----------

  // En samling delar: blank, matt och glas, som slås ihop i slutet.
  function samling() {
    const B = { blank: [], matt: [], glas: [], eld: [] };
    // färgen i hörnen, med lite skiftning (ojamn) så att inget ser gjutet ut
    const lagg = (sort) => (g, farg, { ojamn = 0, farg2 = null, hur = null } = {}) => {
      const x = g.index ? g.toNonIndexed() : g;
      if (sort !== 'glas') {
        const p = x.attributes.position;
        const a = new THREE.Color(farg);
        const b = farg2 ? new THREE.Color(farg2) : null;
        const c = new THREE.Color();
        const ut = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const X = p.getX(i); const Y = p.getY(i); const Z = p.getZ(i);
          c.copy(a);
          if (b) c.lerp(b, Math.max(0, Math.min(1, hur(X, Y, Z))));
          if (ojamn) {
            const n = Math.sin(X * 2.1 + Z * 1.3) * Math.sin(Y * 2.7 + X * 0.9) * Math.sin(Z * 2.3 - Y * 1.1) + 0.5 * Math.sin(X * 5.3 + Y * 4.1 + Z * 6.7);
            c.multiplyScalar(1 + ojamn * n);
          }
          ut[i * 3] = c.r; ut[i * 3 + 1] = c.g; ut[i * 3 + 2] = c.b;
        }
        x.setAttribute('color', new THREE.BufferAttribute(ut, 3));
      }
      for (const n of Object.keys(x.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) x.deleteAttribute(n);
      B[sort].push(x);
      return x;
    };
    return { B, blank: lagg('blank'), matt: lagg('matt'), glas: lagg('glas'), eld: (x, y, z) => B.eld.push([x, y, z]) };
  }
  const klot = (r, n = 14, m = 10) => new THREE.SphereGeometry(r, n, m);
  const svarv = (pts, n = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), n);
  const kon = (r0, r1, h, n = 16, oppen = false) => new THREE.CylinderGeometry(r1, r0, h, n, 1, oppen);
  const ror = (pts, r, n = 24, m = 7, slutet = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, slutet), n, r, m, slutet);
  // flyttar och vrider: p läget, v vinklarna, s storleken
  const vid = (g, p, v = [0, 0, 0], s = 1) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...v, 'YXZ'));
    return g.applyMatrix4(new THREE.Matrix4().compose(V(...p), q, typeof s === 'number' ? V(s, s, s) : V(...s)));
  };
  // en sak som byggs i egna axlar och ställs på bordet: fn(lägg) och sedan plats (x, z), vridning och skala
  function stall(S, fn, [x, z], vrid = 0, k = 1, y = 0) {
    const T = samling();
    fn(T);
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), vrid), V(k, k, k));
    for (const s of ['blank', 'matt', 'glas']) for (const g of T.B[s]) S.B[s].push(g.applyMatrix4(m));
    for (const e of T.B.eld) S.B.eld.push(V(...e).applyMatrix4(m).toArray());
  }

  // ---------- porslinet och glaset ----------

  const fat = (T, R, { farg = '#f6f3ec', rand = '#2c55a0', djup = 1 } = {}) => {
    T.blank(svarv([[0, 0], [R * 0.6, 0], [R * 0.66, 0.15], [R * 0.78, 0.7 * djup], [R * 0.97, 1.35 * djup], [R, 1.55 * djup], [R * 0.985, 1.72 * djup], [R * 0.78, 1.0 * djup], [R * 0.62, 0.5], [0, 0.45]], 56), farg);
    if (rand) T.blank(vid(new THREE.TorusGeometry(R * 0.945, 0.14, 5, 64), [0, 1.52 * djup, 0], [PI / 2, 0, 0], [1, 1, 0.5]), rand);
  };
  const skal = (T, R, H, { farg = '#f6f3ec', rand = null } = {}) => {
    T.blank(svarv([[0, 0], [R * 0.42, 0], [R * 0.46, 0.5], [R * 0.72, H * 0.3], [R * 0.93, H * 0.7], [R, H], [R * 0.97, H + 0.16], [R * 0.93, H], [R * 0.86, H * 0.7], [R * 0.65, H * 0.36], [0, H * 0.22]], 48), farg);
    if (rand) T.blank(vid(new THREE.TorusGeometry(R * 0.985, 0.13, 5, 56), [0, H - 0.25, 0], [PI / 2, 0, 0]), rand);
  };
  // nubben: ett snapsglas på fot, full eller urdrucken
  const nubbe = (T, full = true) => {
    T.glas(svarv([[0, 0], [1.75, 0], [1.75, 0.22], [0.3, 0.55], [0.26, 3.1], [0.9, 3.8], [1.45, 5.2], [1.5, 7.2], [1.38, 7.2], [1.3, 5.3], [0.7, 4.1], [0, 3.9]], 22));
    if (full) T.blank(vid(svarv([[0, 0], [0.7, 0.2], [1.24, 1.4], [1.3, 2.5], [0, 2.5]], 18), [0, 3.95, 0]), '#efe2a6');
  };

  // ---------- det gröna ----------

  // en kvist dill: stjälken och fina strån åt sidorna
  const dill = (T, p, rikt, l, q, farg = '#5f8f32') => {
    const d = V(...rikt).normalize();
    const a = V(...p);
    const b = a.clone().addScaledVector(d, l).add(V(0, -l * 0.12, 0));
    T.matt(ror([a, a.clone().lerp(b, 0.5).add(V(0, l * 0.1, 0)), b], 0.09, 8, 4), farg);
    for (let i = 0; i < 12; i++) {
      const c = a.clone().lerp(b, 0.25 + 0.75 * (i / 11)).add(V(0, l * 0.07 * Math.sin((PI * i) / 11), 0));
      const s = i % 2 ? 1 : -1;
      const u = V(-d.z * s, 0.35 + 0.4 * q(), d.x * s).addScaledVector(d, 0.8).normalize().multiplyScalar(l * (0.22 + 0.12 * q()));
      T.matt(ror([c, c.clone().add(u)], 0.05, 3, 3), i % 3 ? farg : '#7bab45');
    }
  };
  // en dillkrona: skaftet och ett paraply av frön
  const dillkrona = (T, p, rikt, l, q) => {
    const d = V(...rikt).normalize();
    const a = V(...p);
    const t = a.clone().addScaledVector(d, l);
    T.matt(ror([a, a.clone().lerp(t, 0.5).add(V(0, l * 0.08, 0)), t], 0.13, 8, 5), '#6c8f3a');
    const e1 = V(0, 1, 0).cross(d).normalize();
    const e2 = d.clone().cross(e1).normalize();
    for (let i = 0; i < 11; i++) {
      const v = (i / 11) * 2 * PI;
      const u = t.clone().addScaledVector(d, l * 0.16).addScaledVector(e1, Math.cos(v) * l * 0.26).addScaledVector(e2, Math.sin(v) * l * 0.26);
      T.matt(ror([t, u], 0.05, 2, 3), '#86a83f');
      for (let j = 0; j < 4; j++) T.matt(vid(klot(0.2, 5, 4), [u.x + (q() - 0.5) * 0.8, u.y + (q() - 0.5) * 0.5, u.z + (q() - 0.5) * 0.8]), j % 2 ? '#b9b23a' : '#98a83a');
    }
  };
  const blad = (l, b) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(b, l * 0.4, 0, l);
    s.quadraticCurveTo(-b, l * 0.4, 0, 0);
    return new THREE.ShapeGeometry(s, 6);
  };

  // ---------- påsken ----------

  const AGGFORM = (r, l) => {
    // ägget längs y, med den spetsiga änden upp
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * PI;
      const y = -Math.cos(a);
      pts.push([Math.max(0.0001, Math.sin(a) * r * (1 - 0.16 * y)), y * l]);
    }
    return pts;
  };
  const GODIS = ['#e8413c', '#f2b81f', '#3f9f4b', '#f07fa8', '#f4efe2', '#7a4a2a', '#ef7d22', '#5a8fd0', '#8e4ba8'];
  function paskagg(T, steg) {
    const q = slump(77);
    const R = 7.4;
    const L = 11.5;
    // skalet på sidan, gult med röda ränder och vita prickar: undre halvan står på bordet, den övre är locket
    const halva = (ned, k = 1, m = 72) => {
      const P = [];
      for (let i = 0; i <= m; i++) { const a = (i / m) * PI; const y = -Math.cos(a); P.push(V2(Math.max(0.0001, Math.sin(a) * R * k * (1 - 0.16 * y)), y * L * k)); }
      const g = new THREE.LatheGeometry(P, 40, ned ? 0 : PI, PI);
      g.rotateZ(-PI / 2);
      return g;
    };
    const rander = { farg2: '#d5322b', hur: (x) => (Math.abs((((x + 30.2) % 5.8) - 2.9)) < 0.5 ? 1 : 0) };
    // prickarna är små platta klot som ligger på skalet
    const prickar = (ned) => {
      const ut = [];
      for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) {
        const x = -11.1 + i * 5.8 + 2.7 * 0 + 0.2;
        const a = ((j + (i % 2) * 0.5 + 0.25) / 7) * PI * (ned ? 1 : -1);
        const y = x / L;
        if (Math.abs(y) > 0.96) continue;
        const rr = Math.sqrt(1 - y * y) * R * (1 - 0.16 * y);
        const g = klot(0.72, 10, 6).scale(1, 0.16, 1);
        const n = V(0, -Math.sin(a), Math.cos(a));
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n));
        g.translate(x, n.y * rr, n.z * rr);
        ut.push(g);
      }
      return ut;
    };
    const bas = halva(true);
    // (lägst vid bordet: skalets botten)
    const ned = (g) => { g.computeBoundingBox(); return -g.boundingBox.min.y; };
    const y0 = ned(bas) + 0.05;
    T.matt(bas.translate(0, y0, 0), '#f4c61e', rander);
    for (const g of prickar(true)) T.matt(g.translate(0, y0, 0), '#fffaf0');
    // kanten runt öppningen
    const oval = (k, h, n = 60) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; const y = -Math.cos(a); return V(y * L * k, h, Math.sin(a) * R * (1 - 0.16 * y) * k); });
    T.matt(ror(oval(1, y0), 0.32, 90, 6, true), '#fffaf0');
    // pappersgräset och godiset
    T.matt(vid(new THREE.ShapeGeometry(new THREE.Shape(oval(0.96, 0).map((p) => V2(p.x, p.z))), 20), [0, y0 - 1.6, 0], [PI / 2, 0, 0]), '#5f9a3c');
    for (let i = 0; i < 70; i++) {
      const a = q() * 2 * PI; const r = 0.96 * Math.sqrt(0.55 + 0.45 * q());
      const y = -Math.cos(a);
      const p = V(y * L * r, y0 - 1.2, Math.sin(a) * R * (1 - 0.16 * y) * r);
      T.matt(ror([p, p.clone().add(V((q() - 0.5) * 1.6, 1.2 + q() * 1.1, (q() - 0.5) * 1.6)), p.clone().add(V((q() - 0.5) * 3, 0.9 + q(), (q() - 0.5) * 3))], 0.09, 5, 3), q() < 0.5 ? '#6fae45' : '#4e8a30');
    }
    const antal = [34, 26, 17, 9, 3][steg];
    for (let i = 0; i < antal; i++) {
      const a = q() * 2 * PI; const r = 0.78 * Math.sqrt(q());
      const y = -Math.cos(a);
      const x = y * L * r; const z = Math.sin(a) * R * (1 - 0.16 * y) * r;
      const h = y0 - 0.9 + (1 - r) * 2.6 * (antal / 34) + q() * 0.5;
      const f = GODIS[i % GODIS.length];
      const s = i % 4;
      const v = [q() * 3, q() * 3, q() * 3];
      // geléägg, chokladägg i folie, skumbitar och klubbor utan pinne
      if (s === 0) T.blank(vid(klot(1, 12, 9), [x, h, z], v, [0.95, 0.95, 1.35]), f);
      else if (s === 1) T.blank(vid(klot(1, 12, 9), [x, h, z], v, [1.2, 1.2, 1.55]), ['#d8a326', '#c23a6a', '#3a7fc2', '#4fa05a'][i % 4], { ojamn: 0.16 });
      else if (s === 2) T.matt(vid(new RoundedBoxGeometry(2.1, 1.2, 1.5, 2, 0.45), [x, h, z], v), f);
      else T.blank(vid(new THREE.TorusGeometry(0.8, 0.42, 7, 16), [x, h, z], v), f);
    }
    // locket lutat bakom, med insidan mot en
    const lk = (g) => vid(g, [1.2, R * 0.9, -R * 1.0], [-1.12, 0.06, 0]);
    T.matt(lk(halva(false)), '#f4c61e', rander);
    T.matt(lk(halva(false, 0.965, 30)), '#fff1cf');
    for (const g of prickar(false)) T.matt(lk(g), '#fffaf0');
    const kant = ror(oval(1, 0), 0.3, 90, 6, true);
    T.matt(lk(kant), '#fffaf0');
    // ett gult sidenband
    const ros = [1.2, y0 + 0.2, R * 0.98];
    for (const s of [-1, 1]) T.blank(vid(new THREE.TorusGeometry(1.15, 0.3, 6, 18), [ros[0] + s * 1.25, ros[1] + 0.25, ros[2]], [0, 0, s * 0.5], [1, 0.62, 1.5]), '#d5322b');
    T.blank(vid(klot(0.55, 10, 8), ros), '#b3231f');
    for (const s of [-1, 1]) T.blank(ror([V(...ros), V(ros[0] + s * 1.1, ros[1] - 1.6, ros[2] + 0.1), V(ros[0] + s * 1.5, ros[1] - 3.2, ros[2] - 0.5)], 0.24, 8, 5), '#d5322b');
  }
  // ägghalvorna: vitan, gulan, en krusad kaviarsträng och en dillkvist
  function aggfat(T, steg) {
    const q = slump(31);
    fat(T, 11.5, { rand: '#d9a92c' });
    const n = [9, 7, 5, 3, 1][steg];
    const platser = [...Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * 2 * PI + 0.3) * 6.9, Math.sin((i / 6) * 2 * PI + 0.3) * 6.9]), [-1.6, 1.4], [1.9, 0.6], [-0.1, -2.1]];
    // (de främsta äts först)
    const ordning = platser.map((p, i) => [p, i]).sort((a, b) => a[0][1] - b[0][1]).slice(0, n);
    for (const [[x, z], i] of ordning) {
      const v = Math.atan2(x, z) + (q() - 0.5) * 0.5;
      const halv = (T2) => {
        T2.blank(vid(new THREE.SphereGeometry(1, 20, 10, 0, 2 * PI, PI / 2, PI / 2), [0, 1.75, 0], [0, 0, 0], [2.15, 1.75, 2.75]), '#fbf9f2');
        T2.blank(vid(new THREE.CircleGeometry(1, 26), [0, 1.76, 0], [-PI / 2, 0, 0], [2.15, 2.75, 1]), '#fdfbf5');
        T2.matt(vid(klot(1, 14, 8), [0, 1.66, -0.15], [0, 0, 0], [1.28, 0.42, 1.35]), '#f2b526', { ojamn: 0.05 });
        // kaviaren: ett orangerosa krus
        const krus = Array.from({ length: 22 }, (_, j) => { const a = j * 0.85; const r = 0.85 * (1 - j / 26); return V(Math.cos(a) * r, 2.1 + j * 0.045, Math.sin(a) * r * 1.2); });
        T2.blank(ror(krus, 0.24, 44, 5), '#e8805a', { ojamn: 0.1 });
        dill(T2, [0.2, 2.5, -0.3], [0.5, 0.5, -0.8], 2.2, q);
      };
      const U = samling();
      halv(U);
      const m = new THREE.Matrix4().compose(V(x, 0.75, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), v), V(1, 1, 1));
      for (const s of ['blank', 'matt']) for (const g of U.B[s]) T.B[s].push(g.applyMatrix4(m));
      void i;
    }
  }
  // de målade äggen i en skål med halm – samma som man pickar med – och skalen efter dem man redan har knäckt
  function maladeAgg(T, steg) {
    const q = slump(53);
    skal(T, 6.2, 3.4, { farg: '#dfe9ee', rand: '#3d78b4' });
    for (let i = 0; i < 46; i++) {
      const a = q() * 2 * PI; const r = 4.6 + q() * 1.1;
      const p = V(Math.cos(a) * r, 2.7 + q() * 0.8, Math.sin(a) * r);
      T.matt(ror([p, V(Math.cos(a + 0.5) * (r + 0.4), 3.5 + q() * 0.7, Math.sin(a + 0.5) * (r + 0.4)), V(Math.cos(a + 1) * r, 3.1 + q() * 0.7, Math.sin(a + 1) * r)], 0.1, 6, 3), q() < 0.5 ? '#e6c26a' : '#cfa64e');
    }
    const F = [['#d5322b', '#fff6e2'], ['#2f74b8', '#f7d547'], ['#3f9a4a', '#fff6e2'], ['#efb61c', '#c5322b'], ['#8a4aa0', '#f4e6a0']];
    const n = [5, 5, 4, 3, 2][steg];
    for (let i = 0; i < n; i++) {
      const a = i === 4 ? 0 : (i / 4) * 2 * PI + 0.5;
      const r = i === 4 ? 0 : 2.9;
      const P = AGGFORM(2.15, 2.85).map(([x, y]) => V2(x, y));
      const g = new THREE.LatheGeometry(P, 30);
      const [f1, f2] = F[i];
      const band = (X, Y) => (Math.abs(Y) < 0.42 || Math.abs(Math.abs(Y) - 1.35) < 0.2 || (Math.abs(Math.abs(Y) - 0.9) < 0.3 && Math.cos(Math.atan2(X, 0.001) * 6) > 0.2) ? 1 : 0);
      T.blank(g, f1, { farg2: f2, hur: band });
      vid(g, [0, 0, 0]);
      const x = T.B.blank[T.B.blank.length - 1];
      vid(x, [Math.cos(a) * r, i === 4 ? 5 : 3.9, Math.sin(a) * r], [0.7 + q() * 0.5, a + q(), 0.5 * (q() - 0.5)]);
    }
    for (let i = 0; i < [0, 3, 6, 9, 12][steg]; i++) {
      const a = -0.5 + q() * 2.6; const r = 7.4 + q() * 2.6;
      T.matt(vid(new THREE.SphereGeometry(1.3, 7, 4, q() * 6, 1.5, 0.6, 0.9), [Math.cos(a) * r, 0.1, Math.sin(a) * r], [q() * 0.8, q() * 6, PI * (q() < 0.5)], 0.8), F[i % 5][0]);
    }
  }

  // ---------- midsommar ----------

  const jordgubbe = (T, p, k, v, q) => {
    const g = svarv([[0, -1.5], [0.42, -1.25], [0.85, -0.55], [1.05, 0.15], [0.92, 0.65], [0.5, 0.9], [0, 0.92]], 14);
    T.blank(vid(g, p, v, k), '#d3202a', { farg2: '#e8604a', hur: (X, Y) => (Y - p[1] - 0.45 * k) / (0.6 * k) });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4; const y = -0.9 + (i / 9) * 1.5;
      const r = 1.03 * Math.sqrt(Math.max(0, 1 - ((y + 0.1) / 1.6) ** 2));
      const f = V(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(k).applyEuler(new THREE.Euler(...v, 'YXZ'));
      T.matt(vid(klot(0.085 * k, 4, 3), [p[0] + f.x, p[1] + f.y, p[2] + f.z]), '#f3d67a');
    }
    void q;
  };
  // tårtan i tio bitar: botten, sylt, kräm, grädde, och jordgubbar överst; de som är kvar ligger bakåt
  function jordgubbstarta(T, steg) {
    const q = slump(19);
    fat(T, 14.5, { rand: '#3f8a48' });
    const R = 11;
    const H = 6.6;
    const kvar = [10, 8, 6, 4, 2][steg];
    const bit = (2 * PI) / 10;
    // (den första biten tas framifrån höger)
    const start = -PI / 2 - (kvar * bit) / 2;
    const LAGER = [[0, 1.5, '#e3b765'], [1.5, 1.85, '#b3202c'], [1.85, 3.1, '#e8c071'], [3.1, 3.9, '#f6e3a4'], [3.9, 5.3, '#e3b765'], [5.3, H, '#fffaf0']];
    const y0 = 0.6;
    const vinkel = kvar * bit;
    const hel = kvar === 10;
    // grädden utanpå (aningen ojämn) och locket
    const kant = new THREE.CylinderGeometry(R, R * 1.01, H, 90, 6, true, PI / 2 - start - vinkel, hel ? 2 * PI : vinkel);
    const kp = kant.attributes.position;
    for (let i = 0; i < kp.count; i++) { const a = Math.atan2(kp.getZ(i), kp.getX(i)); const k = 1 + 0.008 * Math.sin(a * 23) + 0.007 * Math.sin(kp.getY(i) * 3.1 + a * 7); kp.setX(i, kp.getX(i) * k); kp.setZ(i, kp.getZ(i) * k); }
    kant.computeVertexNormals();
    T.matt(vid(kant, [0, y0 + H / 2, 0]), '#fffaf0');
    T.matt(vid(new THREE.CylinderGeometry(R * 1.005, R * 1.005, 0.5, 90, 1, false, PI / 2 - start - vinkel, hel ? 2 * PI : vinkel), [0, y0 + H, 0]), '#fffaf0');
    // snitten
    if (!hel) {
      for (const a of [start, start + vinkel]) {
        for (const [a0, a1, f] of LAGER) T.matt(vid(new THREE.PlaneGeometry(R - 0.15, a1 - a0), [Math.cos(a) * (R / 2), y0 + (a0 + a1) / 2, Math.sin(a) * (R / 2)], [0, -a, 0]), f, { ojamn: f === '#fffaf0' ? 0 : 0.08 });
      }
      for (let i = 0; i < 9; i++) T.matt(vid(klot(0.18 + 0.2 * q(), 5, 4), [(q() - 0.5) * 9, 0.7, 4 + q() * 5]), '#e3b765');
    }
    const pa = (x, z) => { const a = Math.atan2(z, x); const d = ((a - start) % (2 * PI) + 2 * PI) % (2 * PI); return hel || (d > 0.1 && d < vinkel - 0.1); };
    // krusen av grädde runt kanten
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 2 * PI + 0.16;
      const x = Math.cos(a) * (R - 1.2); const z = Math.sin(a) * (R - 1.2);
      if (!pa(x, z)) continue;
      for (let j = 0; j < 3; j++) T.matt(vid(new THREE.TorusGeometry(0.72 - j * 0.22, 0.42 - j * 0.07, 6, 12), [x, y0 + H + 0.42 + j * 0.48, z], [PI / 2, 0, 0]), '#fffdf6');
      T.matt(vid(kon(0.3, 0.02, 0.7, 8), [x, y0 + H + 1.75, z]), '#fffdf6');
    }
    // jordgubbarna, tätt i en kulle
    for (const [ring, n, h, k] of [[6.9, 13, 0.9, 1.15], [4.3, 8, 1.35, 1.25], [1.8, 4, 1.8, 1.25]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI + ring;
        const x = Math.cos(a) * ring; const z = Math.sin(a) * ring;
        if (pa(x, z)) jordgubbe(T, [x, y0 + H + h, z], k * (0.92 + 0.16 * q()), [PI - 0.35 + 0.5 * q(), a + q(), 0.4 * (q() - 0.5)], q);
      }
    }
    // och halverade runt om, med snittet utåt
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 2 * PI + 0.05;
      const x = Math.cos(a) * (R + 0.12); const z = Math.sin(a) * (R + 0.12);
      if (!pa(x, z)) continue;
      const halv = (k, d) => vid(new THREE.SphereGeometry(1, 14, 8), [x + Math.cos(a) * d, y0 + 1.75, z + Math.sin(a) * d], [0, PI / 2 - a, 0], [1.05 * k, 1.4 * k, 0.22]);
      T.blank(halv(1, 0), '#cf1f2a');
      T.matt(halv(0.72, 0.1), '#f2a08c');
      T.matt(halv(0.34, 0.2), '#fbe0d2');
    }
    // citronmeliss i mitten
    if (kvar > 4) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; T.matt(vid(blad(2.4, 1.1), [Math.cos(a) * 0.3, y0 + H + 3.1, Math.sin(a) * 0.3], [0.9, -a + PI / 2, 0]), i % 2 ? '#4f9440' : '#6bb04f'); }
  }
  // sillen: blanka bitar i rad med lök och dill på ett avlångt fat
  function sillfat(T, steg) {
    const q = slump(23);
    const P = samling();
    fat(P, 10, { rand: '#2c55a0' });
    for (const s of ['blank', 'matt']) for (const g of P.B[s]) T.B[s].push(g.scale(1.1, 1, 0.66));
    const n = [12, 9, 7, 4, 2][steg];
    for (let i = 0; i < n; i++) {
      const rad = i % 2;
      const x = -7 + Math.floor(i / 2) * 2.6 + (q() - 0.5) * 0.3;
      const z = rad ? 2 : -2;
      T.blank(vid(new RoundedBoxGeometry(2.1, 1.1, 3.1, 3, 0.42), [x, 1.15, z], [0.1 * (q() - 0.5), 0.25 * (q() - 0.5), 0.12]), '#b9c0c6', { farg2: '#e9dcd2', hur: (X, Y) => (Y - 1.0) * 1.6 });
      T.blank(vid(new RoundedBoxGeometry(2.0, 0.24, 2.9, 2, 0.1), [x, 1.68, z], [0.05, 0.2 * (q() - 0.5), 0.12]), i % 3 ? '#5b6f86' : '#8496a8');
    }
    for (let i = 0; i < n; i++) T.blank(vid(new THREE.TorusGeometry(0.85 + 0.4 * q(), 0.15, 5, 20), [-6.6 + q() * (n * 1.15), 2 + q() * 0.3, (q() - 0.5) * 4.4], [PI / 2 + 0.5 * (q() - 0.5), 0.5 * q(), 0]), i % 2 ? '#b8508c' : '#e6c6da');
    for (let i = 0; i < 3; i++) dill(T, [-7.5 + i * 5, 1.9, (q() - 0.5) * 3], [0.9, 0.2, q() - 0.5], 4.4, q);
  }
  function potatis(T, steg) {
    const q = slump(67);
    skal(T, 6.6, 4.2, { farg: '#f4efe4', rand: '#3f8a48' });
    T.matt(vid(new THREE.CircleGeometry(4.7, 28), [0, 2.1, 0], [-PI / 2, 0, 0]), '#dcc27c');
    const n = [15, 12, 9, 5, 2][steg];
    for (let i = 0; i < n; i++) {
      const lag = i < 7 ? 0 : i < 12 ? 1 : 2;
      const a = i * 2.4 + lag; const r = [3.6, 2.5, 0.8][lag] * (i === 0 ? 0.1 : 1);
      T.blank(vid(klot(1, 14, 10), [Math.cos(a) * r, 2.9 + lag * 1.45 + q() * 0.3, Math.sin(a) * r], [q() * 3, q() * 3, 0], [1.25 + 0.2 * q(), 1.1, 1.55 + 0.25 * q()]), '#ead08a', { ojamn: 0.07 });
    }
    for (let i = 0; i < 4; i++) dill(T, [(q() - 0.5) * 4, 4.2 - steg * 0.35 + q() * 0.8, (q() - 0.5) * 4], [Math.cos(i * 1.7), 0.3, Math.sin(i * 1.7)], 3.6, q);
  }

  // ---------- kräftorna ----------

  // En kokt kräfta: ryggskölden, stjärten i fem leder med solfjädern, klorna, benen, ögonen och spröten
  function krafta(T, p, v, k, q) {
    const U = samling();
    const R = ['#c62b18', '#b32311', '#d43c22'][Math.floor(q() * 3)];
    const R2 = '#8f1a0d';
    const ljus = { farg2: '#ee7a4c', hur: (X, Y) => 0.55 - Y * 0.5 };
    U.blank(vid(klot(1, 14, 10), [0, 1.15, 1.9], [0.06, 0, 0], [1.3, 1.05, 2.5]), R, ljus);
    U.blank(vid(kon(0.45, 0.05, 1.5, 8), [0, 1.5, 4.7], [PI / 2 - 0.1, 0, 0]), R2);
    U.blank(vid(new THREE.TorusGeometry(1.12, 0.09, 5, 18, PI), [0, 1.15, 1.3], [0, 0, 0]), R2);
    for (let i = 0; i < 5; i++) {
      const b = i / 4;
      U.blank(vid(klot(1, 12, 8), [0, 1.05 - b * 0.45 - b * b * 0.25, -0.9 - i * 1.02], [-0.16 - b * 0.4, 0, 0], [1.16 - b * 0.28, 0.86 - b * 0.2, 0.78]), i % 2 ? R : R2, ljus);
    }
    for (let i = -2; i <= 2; i++) U.blank(vid(klot(1, 9, 6), [i * 0.55, 0.32, -6.2 + Math.abs(i) * 0.28], [0, -i * 0.42, 0], [0.42, 0.13, 1.05]), R);
    for (const s of [-1, 1]) {
      U.blank(ror([V(s * 0.9, 1, 3.3), V(s * 2.1, 1.25, 4.4), V(s * 2.5, 1.1, 6)], 0.38, 10, 7), R);
      // klon: en stor och en liten del, med mörka spetsar
      U.blank(vid(klot(1, 12, 9), [s * 2.55, 1.1, 7.4], [0, s * -0.12, 0], [0.92, 0.55, 1.7]), R, ljus);
      U.blank(vid(kon(0.5, 0.08, 2.5, 8), [s * 2.2, 1.1, 9.7], [PI / 2, s * 0.18, 0], [1, 1, 0.8]), R2);
      U.blank(vid(kon(0.34, 0.06, 2.2, 8), [s * 3.05, 1.1, 9.3], [PI / 2, s * -0.16, 0], [1, 1, 0.8]), R);
      for (let j = 0; j < 4; j++) U.blank(ror([V(s * 1.0, 0.8, 2.6 - j * 0.75), V(s * 2.4, 0.95, 2.9 - j * 1.0), V(s * 3.1, 0.12, 2.7 - j * 1.25)], 0.13, 7, 4), R);
      U.blank(ror([V(s * 0.35, 1.6, 4.5), V(s * 1.3, 2.5, 7.4), V(s * 3.4, 1.7, 11.2)], 0.06, 12, 3), '#c8442c');
      U.blank(vid(klot(0.2, 8, 6), [s * 0.5, 1.75, 4.15]), '#14100e');
    }
    const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...v, 'YXZ')), V(k, k, k));
    for (const g of U.B.blank) T.B.blank.push(g.applyMatrix4(m));
  }
  function kraftfat(T, steg) {
    const q = slump(61);
    fat(T, 15.5, { rand: '#2c55a0', djup: 1.25 });
    const PL = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.2; PL.push([Math.cos(a) * 8.6, 1.4, Math.sin(a) * 8.6, -a - PI / 2, -0.1]); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.6; PL.push([Math.cos(a) * 4.6, 3.3, Math.sin(a) * 4.6, -a + 0.7, -0.22]); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.2; PL.push([Math.cos(a) * 1.9, 5.3, Math.sin(a) * 1.9, -a + 1.9, 0.12]); }
    for (const [x, y, z, v, lut] of PL.slice(0, [16, 13, 9, 5, 2][steg])) krafta(T, [x, y, z], [lut, v, 0.16 * (q() - 0.5)], 0.86 + 0.08 * q(), q);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.5; dillkrona(T, [Math.cos(a) * 8, 2.4 + (steg < 2 ? 1.2 : 0), Math.sin(a) * 8], [Math.cos(a + 0.6), 0.42, Math.sin(a + 0.6)], 6.2, q); }
  }
  // skalen som blir över, allt fler
  function skalfat(T, steg) {
    const q = slump(41);
    fat(T, 8.2, { rand: '#2c55a0' });
    for (let i = 0; i < [0, 7, 15, 24, 32][steg]; i++) {
      const a = q() * 2 * PI; const r = 5.4 * Math.sqrt(q());
      const p = [Math.cos(a) * r, 0.9 + (1 - r / 6) * 0.055 * i, Math.sin(a) * r];
      const v = [q() * 3, q() * 6, q() * 3];
      const f = q() < 0.5 ? '#c8321e' : '#a5260f';
      if (i % 3 === 0) T.blank(vid(klot(1, 9, 7), p, v, [0.8, 0.45, 1.5]), f);
      else if (i % 3 === 1) T.blank(vid(new THREE.SphereGeometry(1.15, 10, 6, 0, PI), p, v, [1, 0.8, 1.5]), f);
      else T.blank(vid(kon(0.45, 0.08, 2.2, 7), p, v), f);
    }
  }
  // västerbottensosten: en kil med gul massa och mörk vaxad kant
  function ost(T, steg) {
    T.matt(vid(new RoundedBoxGeometry(17, 1.3, 11, 2, 0.5), [0, 0.65, 0]), '#9a6a3a', { ojamn: 0.1 });
    const l = [1, 0.85, 0.68, 0.45, 0.28][steg];
    const form = new THREE.Shape();
    form.moveTo(0, 0); form.lineTo(11 * l, -3.6 * l); form.lineTo(11 * l, 3.6 * l); form.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(form, { depth: 4.2, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 2 });
    T.matt(vid(g, [-5.6, 1.45, 0], [-PI / 2, 0, 0]), '#eec765', { ojamn: 0.05 });
    T.blank(vid(new RoundedBoxGeometry(0.5, 4.3, 7.3 * l, 2, 0.2), [-5.6 + 11.1 * l, 3.6, 0]), '#7a2a1c');
    const q = slump(9);
    for (let i = 0; i < 13; i++) T.matt(vid(klot(0.16 + 0.16 * q(), 6, 5), [-5.6 + (3 + q() * 7.6) * l, 5.74, (q() - 0.5) * 3.4 * l], [0, 0, 0], [1, 0.3, 1]), '#c99c3c');
    // osthyveln
    T.blank(vid(kon(0.55, 0.5, 5.4, 12), [5.6, 1.95, 3.9], [PI / 2, 1.25, 0]), '#5a3018');
    T.blank(vid(new RoundedBoxGeometry(3.4, 0.16, 4.6, 1, 0.07), [0.6, 1.65, 4.6], [0.05, 1.25, 0]), '#d3d6d8');
  }

  // ---------- jul ----------

  // skinkan: griljerad med kryddnejlikor, den skurna ytan rosa med en fettrand, och skivorna framför
  function skinka(T, steg) {
    const q = slump(83);
    T.matt(vid(new RoundedBoxGeometry(30, 1.6, 17, 3, 0.7), [0, 0.8, 0]), '#8a5a2e', { ojamn: 0.12 });
    const L = [19, 16.5, 13.5, 9.5, 6][steg];
    const R = 7;
    const x0 = -12.5;
    // kroppen längs x: rundad till vänster, rakt skuren till höger
    const P = [];
    for (let i = 0; i <= 22; i++) { const u = i / 22; P.push(V2(Math.max(0.001, R * (1 - (1 - Math.min(1, u * 1.75)) ** 2.8) ** 0.62 * (1 - 0.03 * Math.sin(u * 7))), u * L)); }
    const g = new THREE.LatheGeometry(P, 48);
    g.rotateZ(-PI / 2);
    const gp = g.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const y = gp.getY(i); const z = gp.getZ(i); const x = gp.getX(i);
      const k = 1 + 0.02 * Math.sin(x * 1.9 + z * 1.1) * Math.sin(y * 1.7 + x) + 0.012 * Math.sin(x * 5 + y * 4.3 + z * 6.1);
      gp.setY(i, y * k * 0.92); gp.setZ(i, z * k);
    }
    g.computeVertexNormals();
    const y1 = 1.6 + R * 0.9;
    T.matt(vid(g, [x0, y1, 0]), '#c98a3c', { ojamn: 0.2, farg2: '#8a4e1e', hur: (X, Y, Z) => 0.3 + 0.35 * Math.sin(X * 2.3 + Z * 1.9) * Math.sin(Y * 2.9 + Z) - 0.1 * (Y - y1) });
    // kryddnejlikorna i rutor
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const x = x0 + 3.5 + i * 2.7 + (j % 2) * 1.3;
      if (x > x0 + L - 0.8) continue;
      const a = -0.1 + j * 0.42;
      const u = (x - x0) / L;
      const r = R * (1 - (1 - Math.min(1, u * 1.75)) ** 2.8) ** 0.62 * (1 - 0.03 * Math.sin(u * 7));
      T.matt(vid(klot(0.3, 6, 5), [x, y1 + Math.sin(a) * r * 0.925, Math.cos(a) * r * 1.005], [0, 0, 0]), '#3a1e10');
    }
    // snittytan: svålen, fettet och köttet, med en ljusare muskelrand
    const yta = (T2, x, y, z, v, k = 1) => {
      const sk = (r, d, f, o = 0.05, dy = 0) => T2.blank(vid(vid(new THREE.CylinderGeometry(r, r, d, 40), [0, 0, 0], [0, 0, 0], [0.92, 1, 1]), [x, y + dy, z], v, k), f, { ojamn: o });
      sk(R * 1.0, 0.5, '#a8662a', 0.15);
      sk(R * 0.975, 0.56, '#f4e2d2', 0.03);
      sk(R * 0.84, 0.62, '#de8b86', 0.07, -0.25);
    };
    yta(T, x0 + L, y1, 0, [0, 0, PI / 2]);
    T.blank(vid(ror([V(0, 4.2, -2.8), V(0, 1.4, -0.6), V(0, -2.2, 0.8), V(0, -4.4, 3.2)], 0.2, 20, 5), [x0 + L + 0.3, y1, 0]), '#f0b9b2');
    // skivorna som väntar
    const n = [1, 3, 4, 3, 1][steg];
    for (let i = 0; i < n; i++) yta(T, 9.4 - i * 1.1, 2.1 + i * 0.42, 2.6 - i * 0.25, [0.06, i * 0.5, -0.07 - i * 0.02], 0.72);
    // kniven och senapen
    T.blank(vid(new RoundedBoxGeometry(11, 0.2, 1.7, 1, 0.08), [2, 1.85, 7.6], [0, 0.1, 0]), '#d6d9db');
    T.blank(vid(new RoundedBoxGeometry(6, 1, 1.4, 3, 0.45), [10.2, 2.1, 6.8], [0, 0.1, 0]), '#1e1a18');
    // grönkål och apelsinskivor runt om
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI + PI * 0.02;
      const px = -4 - Math.cos(a) * 9.5; const pz = 5.6 + (q() - 0.5) * 1.6;
      if (px > 3) continue;
      T.matt(vid(blad(2.8, 1.5), [px, 1.7, pz], [0.95 + q() * 0.4, (q() - 0.5) * 2, 0]), q() < 0.5 ? '#5f9a3c' : '#7ab04e', { ojamn: 0.15 });
    }
  }
  // pepparkakshuset: väggar och tak med glasyr, fönster som lyser, polkagrisar och snö på takkanten
  function pepparkakshus(T, steg) {
    const q = slump(29);
    const kaka = '#8f4a1d';
    const gl = '#fffaf0';
    const B = 11; const D = 9; const H = 6.5; const TH = 5.6;
    T.matt(vid(new THREE.CylinderGeometry(10.6, 11, 0.9, 40), [0, 0.45, 0]), '#f7f7f4');
    // gaveln: fram och bak
    const gavel = new THREE.Shape();
    gavel.moveTo(-B / 2, 0); gavel.lineTo(B / 2, 0); gavel.lineTo(B / 2, H); gavel.lineTo(0, H + TH); gavel.lineTo(-B / 2, H); gavel.lineTo(-B / 2, 0);
    const gv = (z) => T.matt(vid(new THREE.ExtrudeGeometry(gavel, { depth: 0.7, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 }), [0, 0.9, z]), kaka, { ojamn: 0.13 });
    gv(-D / 2); gv(D / 2 - 0.7);
    for (const s of [-1, 1]) T.matt(vid(new RoundedBoxGeometry(0.7, H, D - 1, 1, 0.1), [s * (B / 2 - 0.35), 0.9 + H / 2, 0]), kaka, { ojamn: 0.13 });
    // taket: två halvor, den högra äts upp bit för bit
    const lut = Math.atan2(TH, B / 2);
    const tl = Math.hypot(TH, B / 2) + 1.5;
    const tak = (s, fran, till) => {
      const l = D + 2.2;
      const z0 = -l / 2 + l * fran; const z1 = -l / 2 + l * till;
      const c = [s * (Math.cos(lut) * (tl / 2 - 0.1)), 0.9 + H + TH - Math.sin(lut) * (tl / 2 - 0.1) + 0.45, (z0 + z1) / 2];
      T.matt(vid(new RoundedBoxGeometry(tl, 0.75, z1 - z0, 1, 0.15), c, [0, 0, -s * lut]), '#7c3e17', { ojamn: 0.13 });
      // glasyren i bågar och snön längs kanten
      const pa = (u, w) => V(s * Math.cos(lut) * u, 0.9 + H + TH - Math.sin(lut) * u + 0.95, z0 + (z1 - z0) * w);
      for (let r = 0; r < 4; r++) {
        const pts = [];
        const n = Math.max(2, Math.round((z1 - z0) / 1.1));
        for (let i = 0; i <= n * 4; i++) pts.push(pa(1.3 + r * 1.75 + 0.55 * Math.abs(Math.sin((i / 4) * PI)), 0.03 + (0.94 * i) / (n * 4)));
        T.blank(ror(pts, 0.16, n * 8, 5), gl);
      }
      for (let i = 0; i < Math.round((z1 - z0) * 1.3); i++) { const p = pa(tl - 0.35, (i + 0.5) / Math.round((z1 - z0) * 1.3)); T.blank(vid(kon(0.02, 0.28, 0.9 + 0.9 * q(), 7), [p.x + s * 0.1, p.y - 0.9, p.z]), gl); T.blank(vid(klot(0.5, 8, 6), [p.x, p.y - 0.25, p.z]), gl); }
      for (let i = 0; i < 6; i++) { const p = pa(2.1 + (i % 3) * 1.75, (Math.floor(i / 3) + 0.5) / 2 + 0.05 * (i % 2)); T.blank(vid(klot(0.5, 10, 8), [p.x, p.y, p.z], [0, 0, 0], [1, 0.7, 1]), ['#d5322b', '#3f9a4a', '#f2b81f', '#ef7da4'][i % 4]); }
    };
    tak(-1, 0, steg >= 4 ? 0.5 : 1);
    if (steg < 3) tak(1, 0, [1, 1, 0.55][steg]);
    if (steg < 4) for (let i = 0; i < 12; i++) T.blank(vid(klot(0.62, 9, 7), [(q() - 0.5) * 0.4, 0.9 + H + TH + 0.95, -5 + i * 0.91]), gl);
    // dörren, fönstren (som lyser) och glasyren runt dem
    const f = D / 2 + 0.16;
    T.matt(vid(new RoundedBoxGeometry(2.5, 4.1, 0.3, 1, 0.14), [0, 2.95, f]), '#5f2c10');
    T.blank(ror([V(-1.35, 0.95, f + 0.2), V(-1.35, 4, f + 0.2), V(0, 5.5, f + 0.2), V(1.35, 4, f + 0.2), V(1.35, 0.95, f + 0.2)], 0.17, 26, 5), gl);
    T.blank(vid(klot(0.22, 7, 6), [0.8, 2.9, f + 0.2]), '#f2b81f');
    const ruta = (x, y, z, v, b = 1.9) => {
      T.blank(vid(new THREE.PlaneGeometry(b, b), [x, y, z], [0, v, 0]), '#ffcf5a');
      const c = Math.cos(v); const s = Math.sin(v); const h = b / 2;
      const p = (a, d) => V(x + a * c + 0.14 * s, y + d, z - a * s + 0.14 * c);
      T.blank(ror([p(-h, -h), p(-h, h), p(h, h), p(h, -h)], 0.14, 24, 5, true), gl);
      T.blank(ror([p(0, -h), p(0, h)], 0.1, 3, 4), gl);
      T.blank(ror([p(-h, 0), p(h, 0)], 0.1, 3, 4), gl);
    };
    ruta(-3.5, 4.2, f, 0); ruta(3.5, 4.2, f, 0); ruta(0, 8.3, f, 0, 1.6);
    ruta(B / 2 + 0.1, 4.2, -1.9, PI / 2); ruta(B / 2 + 0.1, 4.2, 1.9, PI / 2);
    T.blank(ror([V(-B / 2, H + 0.9, f + 0.1), V(0, H + TH + 0.8, f + 0.1), V(B / 2, H + 0.9, f + 0.1)], 0.2, 2, 5), gl);
    // polkagrisarna vid dörren och granarna i strösocker
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) T.blank(vid(kon(0.34, 0.34, 0.42, 9), [s * 2.35, 1.1 + i * 0.4, f + 1.3]), i % 2 ? '#d5322b' : '#fffdf8');
      T.blank(vid(new THREE.TorusGeometry(0.62, 0.34, 7, 12, PI), [s * 2.35 - s * 0.62, 4.5, f + 1.3]), '#d5322b');
    }
    for (const [x, z, k] of [[-7.6, 3.4, 1], [7.4, 4.6, 0.8], [-6.4, 6.2, 0.62]]) for (let i = 0; i < 4; i++) T.matt(vid(kon((2.1 - i * 0.45) * k, 0.1, 2.1 * k, 12), [x, 0.9 + (1 + i * 1.3) * k, z]), '#2f6b35', { farg2: '#f2f5ef', hur: (X, Y) => (Math.sin(X * 9 + Y * 5) > 0.72 ? 0.9 : 0) });
  }
  function kottbullar(T, steg) {
    const q = slump(37);
    skal(T, 7, 3.6, { farg: '#f4efe4', rand: '#a8242c' });
    const n = [24, 19, 13, 7, 2][steg];
    for (let i = 0; i < n; i++) {
      const lag = i < 12 ? 0 : i < 20 ? 1 : 2;
      const a = i * 2.4 + lag * 0.7; const r = [4.3, 2.8, 1][lag] * (0.55 + 0.45 * q());
      const p = [Math.cos(a) * r, 2.5 + lag * 1.35 + q() * 0.3, Math.sin(a) * r];
      // prinskorvarna är snittade i ändarna, så att de krullar sig
      if (i % 3 === 2) {
        const v = q() * 6;
        T.blank(vid(new THREE.CapsuleGeometry(0.62, 2, 5, 10), p, [PI / 2 + 0.2, v, 0]), '#b4532c', { ojamn: 0.14 });
      } else T.matt(vid(klot(1.15 + 0.15 * q(), 12, 9), p), '#6e3a1c', { ojamn: 0.25 });
    }
    for (let i = 0; i < 5; i++) T.matt(vid(blad(1.5, 0.8), [(q() - 0.5) * 5, 4.6 - steg * 0.5, (q() - 0.5) * 5], [1.1, q() * 6, 0]), '#4f8a3a');
  }

  // ---------- nyår ----------

  // siffrorna på tårtan, som krökta rör i en ruta 1 × 1,6
  const SIFFRA = {
    0: [[0.5, 1.6], [0.02, 1.2], [0.02, 0.4], [0.5, 0], [0.98, 0.4], [0.98, 1.2], [0.5, 1.6]],
    1: [[0.15, 1.2], [0.55, 1.6], [0.55, 0.8], [0.55, 0]],
    2: [[0.05, 1.2], [0.45, 1.6], [0.95, 1.2], [0.6, 0.7], [0.03, 0.02], [0.5, 0.02], [1, 0.02]],
    3: [[0.05, 1.45], [0.6, 1.58], [0.9, 1.2], [0.45, 0.85], [0.95, 0.45], [0.55, 0], [0.03, 0.18]],
    4: [[0.75, 0], [0.75, 0.9], [0.75, 1.6], [0.05, 0.5], [0.6, 0.45], [1, 0.45]],
    5: [[0.92, 1.58], [0.18, 1.58], [0.12, 0.92], [0.6, 1.02], [0.97, 0.5], [0.55, 0], [0.03, 0.15]],
    6: [[0.8, 1.55], [0.25, 1.15], [0.03, 0.45], [0.5, 0], [0.95, 0.42], [0.5, 0.85], [0.1, 0.5]],
    7: [[0.03, 1.58], [0.5, 1.58], [0.97, 1.58], [0.6, 0.8], [0.35, 0]],
    8: [[0.5, 0.85], [0.1, 1.2], [0.5, 1.6], [0.9, 1.2], [0.5, 0.85], [0.03, 0.42], [0.5, 0], [0.97, 0.42], [0.5, 0.85]],
    9: [[0.9, 1.1], [0.5, 0.78], [0.06, 1.15], [0.5, 1.6], [0.95, 1.2], [0.8, 0.5], [0.4, 0]],
  };
  // chokladtårtan med guldströssel, årtalet i guld och fyra tomtebloss (eld: lågorna, rum-3d.js)
  function nyarstarta(T, steg, ar) {
    const q = slump(47);
    fat(T, 13.5, { rand: '#c79a3a' });
    const R = 10;
    const H = 7;
    const kvar = [12, 11, 9, 7, 5][steg];
    const bit = (2 * PI) / 12;
    const start = -PI / 2 - (kvar * bit) / 2;
    const vinkel = kvar * bit;
    const hel = kvar === 12;
    const t0 = PI / 2 - start - vinkel;
    T.blank(vid(new THREE.CylinderGeometry(R, R, H, 80, 1, true, t0, hel ? 2 * PI : vinkel), [0, 0.6 + H / 2, 0]), '#2b1410');
    T.blank(vid(new THREE.CylinderGeometry(R, R, 0.4, 80, 1, false, t0, hel ? 2 * PI : vinkel), [0, 0.6 + H, 0]), '#34180f');
    if (!hel) for (const a of [start, start + vinkel]) for (const [a0, a1, f] of [[0, 1.9, '#4a2413'], [1.9, 2.5, '#f3e3c4'], [2.5, 4.3, '#4a2413'], [4.3, 4.9, '#f3e3c4'], [4.9, 7, '#4a2413']]) T.matt(vid(new THREE.PlaneGeometry(R - 0.1, a1 - a0), [Math.cos(a) * (R / 2), 0.6 + (a0 + a1) / 2, Math.sin(a) * (R / 2)], [0, -a, 0]), f, { ojamn: 0.1 });
    const pa = (x, z) => { const d = ((Math.atan2(z, x) - start) % (2 * PI) + 2 * PI) % (2 * PI); return hel || (d > 0.1 && d < vinkel - 0.1); };
    // guldströsslet i nederkanten och överst
    for (let i = 0; i < 150; i++) {
      const a = q() * 2 * PI; const y = 0.7 + 4.4 * q() ** 2.4;
      const x = Math.cos(a) * (R + 0.05); const z = Math.sin(a) * (R + 0.05);
      if (pa(x, z)) T.blank(vid(klot(0.13 + 0.14 * q(), 5, 4), [x, y, z]), q() < 0.3 ? '#fff0c0' : '#dba63a');
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * PI + 0.1; const x = Math.cos(a) * (R - 1); const z = Math.sin(a) * (R - 1);
      if (pa(x, z)) T.blank(vid(klot(0.8, 12, 9), [x, 0.6 + H + 0.75, z]), i % 2 ? '#e3b04a' : '#f6ead2');
    }
    // årtalet, stående framåt på kakan
    const B = 2.7;
    String(ar).split('').forEach((c, i) => {
      const P = SIFFRA[c].map(([x, y]) => V((i - 2) * (B + 0.85) + 0.42 + x * B, 0.6 + H + 1.0 + y * 3.4, -1.2));
      T.blank(ror(P, 0.5, 60, 9), '#e9b84a');
      for (const e of [P[0], P[P.length - 1]]) T.blank(vid(klot(0.5, 9, 7), e.toArray()), '#e9b84a');
      T.blank(ror([V(P[0].x * 0 + (i - 2) * (B + 0.85) + 0.42 + B / 2, 0.6 + H, -1.2), V((i - 2) * (B + 0.85) + 0.42 + B / 2, 0.6 + H + 1.3, -1.2)], 0.12, 2, 5), '#f6ead2');
    });
    for (const [x, z] of [[-7, -3.4], [7, -3.4], [-3.4, -6.6], [3.4, -6.6]]) {
      const l = 8 - steg * 0.4;
      T.blank(ror([V(x, 0.6 + H, z), V(x * 1.06, 0.6 + H + l, z * 1.05)], 0.11, 3, 5), '#8d8f92');
      T.matt(ror([V(x * 1.02, 0.6 + H + l * 0.4, z * 1.02), V(x * 1.06, 0.6 + H + l, z * 1.05)], 0.22, 3, 6), '#6d6f72');
      T.eld(x * 1.06, 0.6 + H + l, z * 1.05);
    }
  }
  // champagnen i en ishink
  function ishink(T, steg) {
    const q = slump(13);
    const P = [[0, 0.2], [5.4, 0.2], [5.6, 0.5], [6.1, 3], [6.7, 8], [7, 11.2], [7.5, 11.5], [7.5, 11.9], [6.9, 11.9], [6.5, 8.4], [5.9, 3], [0, 2.4]];
    T.blank(svarv(P, 48), '#c9ced2', { farg2: '#7f868c', hur: (X, Y, Z) => 0.5 + 0.5 * Math.sin(Math.atan2(X, Z) * 3 + 0.8) });
    for (const s of [-1, 1]) T.blank(vid(new THREE.TorusGeometry(1.5, 0.32, 8, 20), [s * 7.3, 8.8, 0], [0, 0, 0], [0.8, 1, 1]), '#aab0b5');
    for (let i = 0; i < 30; i++) { const a = q() * 2 * PI; const r = 5.9 * Math.sqrt(q()); T.blank(vid(new RoundedBoxGeometry(1.9, 1.7, 1.8, 2, 0.35), [Math.cos(a) * r, 10.4 + q() * 1.5, Math.sin(a) * r], [q() * 3, q() * 3, q() * 3]), q() < 0.5 ? '#dceaf2' : '#f4fafc'); }
    const fl = (g, f, o) => T.blank(vid(g, [1, 5.5, -0.6], [-0.1, 0.3, -0.2]), f, o);
    fl(svarv([[0, 0], [4, 0], [4.1, 0.6], [4.1, 12], [3.7, 14.6], [2, 18.2], [1.5, 20.4], [1.45, 23.5]], 30), '#16351f');
    fl(svarv([[1.55, 19.2], [1.75, 20], [1.68, 23], [1.95, 24.6], [1.9, 26], [1.2, 26.7], [0, 26.8]], 24), '#d9a93c', { ojamn: 0.12 });
    fl(vid(new THREE.CylinderGeometry(4.16, 4.16, 5.6, 30, 1, true), [0, 8.2, 0]), '#f3ead2');
    fl(vid(new THREE.CylinderGeometry(4.19, 4.19, 1.2, 30, 1, true), [0, 8.4, 0]), '#b58a30');
    // servetten över kanten
    T.matt(vid(new RoundedBoxGeometry(6.4, 6.6, 0.5, 3, 0.22), [-0.6, 9.2, 7.2], [-0.12, -0.06, 0.05]), '#f7f5ef');
    void steg;
  }
  // champagneglaset: en flöjt med bubblor
  const flojt = (T, full = true) => {
    T.glas(svarv([[0, 0], [2.3, 0], [2.3, 0.18], [0.3, 0.6], [0.24, 6], [0.8, 7.4], [1.55, 10], [1.7, 13], [1.5, 15.6], [1.42, 15.6], [1.6, 13], [1.45, 10.1], [0.7, 7.8], [0, 7.3]], 24));
    if (!full) return;
    T.blank(vid(svarv([[0, 0], [0.66, 0.5], [1.38, 2.8], [1.52, 5], [1.5, 6], [0, 6]], 20), [0, 7.4, 0]), '#ecc765');
    const q = slump(5);
    for (let i = 0; i < 12; i++) { const a = q() * 2 * PI; T.blank(vid(klot(0.11, 5, 4), [Math.cos(a) * 1.2, 13.4, Math.sin(a) * 1.2]), '#fff6da'); }
  };

  // ---------- lucia ----------

  function lussekatt(T, p, v, q) {
    // ett S av deg, blankt av ägget, med ett russin i varje krok
    const P = [];
    for (let i = 0; i <= 46; i++) {
      const u = i / 46;
      const s = u < 0.5 ? 1 : -1;
      const w = u < 0.5 ? u * 2 : (1 - u) * 2;
      const a = (1 - w) * 2 * PI * 1.15;
      const r = 0.5 + 1.75 * w;
      const c = V(s * 1.95, 0, 0);
      P.push(V(c.x - s * Math.cos(a) * r * (0.5 + 0.5 * w) - s * 0.15 * w, 0.95 + 0.25 * (1 - w), s * Math.sin(a) * r * 0.9));
    }
    const U = samling();
    U.blank(ror(P, 0.92, 80, 9), '#e09a24', { ojamn: 0.1, farg2: '#a8601a', hur: (X, Y) => (Y - 1.25) * 0.55 });
    for (const s of [-1, 1]) U.blank(vid(klot(0.5, 9, 7), [s * 1.9, 1.95, 0], [0, q() * 3, 0], [1, 0.7, 0.8]), '#2a130d');
    const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...v, 'YXZ')), V(1.12, 1.12, 1.12));
    for (const g of U.B.blank) T.B.blank.push(g.applyMatrix4(m));
  }
  function lussefat(T, steg) {
    const q = slump(71);
    fat(T, 14.5, { rand: '#a8242c' });
    // (lutade mot en, så att man ser att de är kringlade: främst, mitten, bak)
    const PL = [[-6.4, 2.1, 7.2, 0.3], [0.2, 2.1, 8.6, 0], [6.6, 2.1, 7, -0.3], [-9, 2.2, 0.6, 0.7], [9, 2.2, 0.4, -0.7], [-3.4, 4.4, 3.4, 0.15], [3.5, 4.4, 3.2, -0.15], [-7, 4.3, -3.6, 0.3], [7, 4.3, -3.8, -0.3], [0.1, 6.7, -0.8, 0.05], [-3.8, 6.4, -5, 0.2], [4, 6.4, -5.2, -0.2]];
    const ordning = [11, 10, 9, 8, 6, 2, 7, 4, 5, 1, 3];
    const borta = new Set(ordning.slice(0, [0, 2, 5, 8, 11][steg]));
    PL.forEach(([x, y, z, v], i) => {
      const lut = 0.82 + 0.1 * (q() - 0.5); const sned = 0.16 * (q() - 0.5);
      if (!borta.has(i)) lussekatt(T, [x, y, z], [lut, v, sned], q);
    });
  }
  function pepparkakor(T, steg) {
    const q = slump(59);
    skal(T, 6.8, 3.6, { farg: '#f4efe4', rand: '#2f6b35' });
    const hjarta = new THREE.Shape();
    hjarta.moveTo(0, -1.9); hjarta.bezierCurveTo(-3.2, 0.4, -1.9, 2.4, 0, 1.1); hjarta.bezierCurveTo(1.9, 2.4, 3.2, 0.4, 0, -1.9);
    const stj = new THREE.Shape();
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2 * PI + PI / 2; const r = i % 2 ? 1.15 : 2.35; stj[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    // (stående i skålen, lutade bakåt, de bakre högre upp)
    const n = [15, 12, 8, 4, 2][steg];
    for (let i = 14; i > 14 - n; i--) {
      const rad = Math.floor(i / 5); const k = i % 5;
      const p = [(k - 2) * 2.25 + (q() - 0.5) * 0.6, 4.1 + (2 - rad) * 0.85 + q() * 0.5, -2.6 + rad * 2.1];
      const v = [-0.38 + 0.2 * (q() - 0.5), (q() - 0.5) * 0.7, (q() - 0.5) * 1.2];
      const sort = (i + rad) % 2;
      const d = vid(new THREE.ExtrudeGeometry(sort ? hjarta : stj, { depth: 0.38, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 8 }), p, v, 1.12);
      T.matt(d, '#8a451c', { ojamn: 0.14 });
      // glasyren
      const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...v, 'YXZ')), V(1.12, 1.12, 1.12));
      const linje = (sort ? hjarta : stj).getSpacedPoints(30).map((c) => V(c.x * 0.74, c.y * 0.74 + (sort ? 0.05 : 0), 0.56).applyMatrix4(m));
      if (i % 3) T.blank(ror(linje.slice(0, -1), 0.1, 50, 4, true), '#fffaf0');
    }
  }
  function glogg(T, full) {
    T.blank(svarv([[0, 0], [2, 0], [2.25, 0.4], [2.5, 2.6], [2.6, 5], [2.72, 5.2], [2.5, 5.2], [2.35, 2.8], [1.9, 0.8], [0, 0.7]], 28), '#a51d28');
    T.blank(ror([V(2.4, 4.3, 0), V(4, 4, 0), V(4.1, 2.2, 0), V(2.35, 1.5, 0)], 0.34, 18, 7), '#a51d28');
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; T.blank(vid(klot(0.26, 6, 5), [Math.cos(a) * 2.5, 3.2, Math.sin(a) * 2.5]), '#fffaf0'); }
    if (!full) return;
    T.blank(vid(new THREE.CircleGeometry(2.4, 24), [0, 4.4, 0], [-PI / 2, 0, 0]), '#4a0a12');
    for (const [x, z] of [[0.6, 0.5], [-0.8, 0.2], [0.1, -0.9]]) T.matt(vid(klot(0.42, 7, 5), [x, 4.45, z], [0.3, x * 3, 0], [1.3, 0.5, 0.8]), '#ecd2a4');
  }
  // blockljuset på fat med lingonris
  function ljus(T, steg) {
    const q = slump(7);
    fat(T, 6, { farg: '#c9a04a', rand: null });
    const h = 11 - steg * 1.5;
    T.matt(svarv([[0, 0.5], [2.5, 0.5], [2.5, h], [2.2, h + 0.25], [1.5, h - 0.3], [0, h - 0.5]], 30), '#f4ead2', { farg2: '#ffdf9a', hur: (X, Y) => (Y - h + 3.4) / 3.4 });
    T.matt(ror([V(0, h - 0.6, 0), V(0.05, h + 0.3, 0), V(0.15, h + 0.8, 0)], 0.1, 4, 4), '#2a1a10');
    T.eld(0.15, h + 0.9, 0);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * 2 * PI + q() * 0.2; const r = 3.3 + q() * 1.3;
      T.matt(vid(blad(1.3, 0.75), [Math.cos(a) * r, 1.1 + q() * 0.9, Math.sin(a) * r], [q() * 1.2 - 0.4, q() * 6, 0]), q() < 0.5 ? '#2f5f2c' : '#4b8040');
      if (i % 3 === 0) T.blank(vid(klot(0.45, 8, 6), [Math.cos(a) * (r + 0.2), 1.5 + q() * 0.6, Math.sin(a) * (r + 0.2)]), '#c31f26');
    }
  }

  // ---------- dukningen ----------

  // Platserna på bordet i centimeter (bordets axlar delade med K): den stora saken i mitten fram, den andra till
  // höger och småsakerna emellan. z växer mot en.
  const DUKA = {
    pask(S, steg) {
      stall(S, (T) => paskagg(T, steg), [1, 13.5], 0.16, 1.02);
      stall(S, (T) => aggfat(T, steg), [25.5, 12.5], 0.2, 0.86);
      stall(S, (T) => maladeAgg(T, steg), [14.5, 28], 0.1, 0.82);
    },
    midsommar(S, steg) {
      stall(S, (T) => jordgubbstarta(T, steg), [0.5, 15.5], 0.15, 0.92);
      stall(S, (T) => sillfat(T, steg), [14.5, 31.5], 0.22, 0.86);
      stall(S, (T) => potatis(T, steg), [25.5, 14.5], 0, 0.95);
      [[14.6, 20.2], [-9.5, 30.5], [16.5, 4.5]].forEach((p, i) => stall(S, (T) => nubbe(T, steg < 3 || i === 1), p));
    },
    kraftor(S, steg) {
      stall(S, (T) => kraftfat(T, steg), [1, 14.5], 0.1, 0.98);
      stall(S, (T) => ost(T, steg), [26.5, 11.5], -0.5, 0.72);
      stall(S, (T) => skalfat(T, steg), [18, 28], 0, 0.84);
      [[16.5, 18.8], [-8, 32], [4.5, 33.5]].forEach((p, i) => stall(S, (T) => nubbe(T, steg < 2 || i !== 0), p));
    },
    jul(S, steg) {
      stall(S, (T) => skinka(T, steg), [0.5, 17], -0.78, 0.92);
      stall(S, (T) => pepparkakshus(T, steg), [22.5, 9.5], -0.42, 0.86);
      stall(S, (T) => kottbullar(T, steg), [19.5, 27.5], 0, 0.8);
    },
    nyar(S, steg, ar) {
      stall(S, (T) => nyarstarta(T, steg, ar), [0.5, 15.5], 0.06, 0.95);
      stall(S, (T) => ishink(T, steg), [25, 11], 0.3, 0.78);
      [[15.2, 21.5], [-9, 31], [20.5, 25.5]].forEach((p, i) => stall(S, (T) => flojt(T, steg < 4 || i === 1), p, 0, 0.92));
    },
    lucia(S, steg) {
      stall(S, (T) => lussefat(T, steg), [0.5, 15], 0, 0.94);
      stall(S, (T) => ljus(T, steg), [23, 7.5], 0, 0.95);
      stall(S, (T) => pepparkakor(T, steg), [20.5, 22], 0, 0.84);
      [[10.5, 31.5], [-9.5, 30.5], [30.5, 15.5]].forEach((p, i) => stall(S, (T) => glogg(T, steg < 3 || i === 0), p, i * 1.9 - 0.4, 0.9));
    },
  };

  // ---------- elden ----------

  const duk = (w, h, rita) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    rita(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const SP = {};
  const sprite = (map, farg) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color: farg, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  function glod(farg, k) {
    SP.glod ||= duk(64, 64, (c, w) => {
      const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.25, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, w);
    });
    const s = sprite(SP.glod, farg);
    s.scale.set(k, k, 1);
    s.renderOrder = 4;
    return s;
  }
  function laga() {
    SP.laga ||= duk(48, 96, (c, w, h) => {
      const form = (k, y0) => { c.beginPath(); c.moveTo(w / 2, h * (1 - 0.94 * k) + y0); c.bezierCurveTo(w * (0.5 + 0.42 * k), h * 0.55, w * (0.5 + 0.4 * k), h * 0.95, w / 2, h * 0.96); c.bezierCurveTo(w * (0.5 - 0.4 * k), h * 0.95, w * (0.5 - 0.42 * k), h * 0.55, w / 2, h * (1 - 0.94 * k) + y0); c.fill(); };
      c.filter = 'blur(2px)';
      c.fillStyle = '#ff9a2a'; form(1, 2);
      c.fillStyle = '#ffd76a'; form(0.78, 0);
      c.fillStyle = '#fff7dc'; form(0.5, 0);
    });
    const s = sprite(SP.laga, '#ffffff');
    s.material.blending = THREE.NormalBlending;
    s.scale.set(1.6, 3.4, 1);
    s.renderOrder = 5;
    return s;
  }
  const PER = 42;
  function gnistor(n) {
    SP.glod || glod('#fff', 1);
    const geo = new THREE.BufferGeometry();
    const P = new Float32Array(n * PER * 3);
    const C = new Float32Array(n * PER * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: SP.glod, size: 5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.frustumCulled = false;
    p.renderOrder = 5;
    const h = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
    return {
      p,
      ror(t, bloss, eld) {
        p.visible = bloss > 0.01;
        if (!p.visible) return;
        for (let i = 0; i < n; i++) for (let j = 0; j < PER; j++) {
          const o = (i * PER + j) * 3;
          const liv = 0.34 + 0.3 * h(j + 0.3);
          const f = t / liv + h(i * 50 + j);
          const nr = Math.floor(f); const u = f - nr;
          const a = h(nr * 3.1 + j + i * 7) * 2 * PI; const b = h(nr * 1.7 + j * 2.3 + i) * 2 - 0.75;
          const d = (1.5 + 5 * h(nr + j * 5.1)) * (1 - (1 - u) ** 2);
          const e = eld[i];
          P[o] = e.x + Math.cos(a) * d; P[o + 1] = e.y + b * d - 3.2 * u * u; P[o + 2] = e.z + Math.sin(a) * d;
          const k = bloss * (1 - u) * (h(nr + j) < 0.85 ? 1 : 0);
          C[o] = k; C[o + 1] = k * (0.9 - 0.3 * u); C[o + 2] = k * (0.7 - 0.55 * u);
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
      },
    };
  }

  return function bygg({ namn, steg = 0, ar = 2027 }) {
    const g = new THREE.Group();
    g.userData.fest = true;
    g.scale.setScalar(K);
    const S = samling();
    DUKA[namn](S, steg, ar);
    for (const [sort, m] of [['blank', blankMat], ['matt', mattMat], ['glas', glasMat]]) {
      if (!S.B[sort].length) continue;
      const geo = mergeGeometries(S.B[sort]);
      for (const x of S.B[sort]) x.dispose();
      const x = mesh(geo, m(), g);
      if (sort === 'glas') { x.castShadow = false; x.renderOrder = 3; }
    }
    // Lågan på ljuset fladdrar, och tomteblossen sprakar när de är tända (bloss 0–1, vid tolvslaget):
    // gnistorna är punkter med fast längd som föds i spetsen och faller, efter klockan t.
    const eld = S.B.eld.map(([x, y, z], i) => {
      const nya = [glod(namn === 'lucia' ? '#ffb14a' : '#ffe6b0', namn === 'lucia' ? 9 : 7)];
      if (namn === 'lucia') nya.push(laga());
      for (const s of nya) { s.position.set(x, y + (namn === 'lucia' ? 1.1 : 0), z); g.add(s); }
      return { x, y, z, i, glod: nya[0], laga: nya[1] };
    });
    const gn = namn === 'nyar' ? gnistor(eld.length) : null;
    if (gn) g.add(gn.p);
    g.userData.ror = eld.length > 0;
    g.userData.tick = (t, bloss = 0) => {
      for (const e of eld) {
        const f = 0.5 + 0.28 * Math.sin(t * 9.1 + e.i * 2) * Math.sin(t * 5.3) + 0.22 * Math.sin(t * 17.3 + e.i);
        if (e.laga) {
          e.laga.scale.set(1.5 + 0.12 * f, 3.1 + 0.55 * f, 1);
          e.laga.position.x = e.x + 0.12 * Math.sin(t * 2.3) * Math.sin(t * 0.7);
          e.glod.material.opacity = 0.42 + 0.1 * f;
        } else {
          e.glod.visible = bloss > 0.01;
          e.glod.material.opacity = bloss * (0.5 + 0.4 * Math.abs(Math.sin(t * 31 + e.i * 1.7)));
        }
      }
      if (gn) gn.ror(t, bloss, eld);
    };
    g.userData.tick(0);
    return g;
  };
}
