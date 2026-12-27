import { start } from './gem.mjs';
const c = await start({ W: 1500, H: 722, D: 2, kupong: false, tid: 60000 }); await c.b('../prov/skiss/rum-dat.png');
await c.bild('skiss/pc-raa.png', { x: 1072, y: 340, width: 146, height: 116, scale: 3 }); c.stang();
