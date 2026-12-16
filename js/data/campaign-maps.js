// Mapas de campaña hechos a mano, dibujados en ASCII. Se escribe solo media pantalla y se completa por simetría
// (reparto justo). Leyenda: . llanura · f bosque · m montaña · r río · ~ mar · = carretera (sobre río = puente)
//   S estación (neutral) · e/g/h estación de 1/2/3 · # vía férrea
//   c ciudad · F fábrica · P puerto (neutrales) · a/b/d ciudad, A/B/D fábrica, x/y/z cuartel de los jugadores 1/2/3 · p/q puerto de 1/2
const SW_H = { e: 'g', g: 'e', a: 'b', b: 'a', A: 'B', B: 'A', x: 'y', y: 'x', p: 'q', q: 'p' };
const SW_V = { g: 'h', h: 'g', b: 'd', d: 'b', B: 'D', D: 'B', y: 'z', z: 'y' };
const KIND = { a: ['c', 1], b: ['c', 2], d: ['c', 3], A: ['F', 1], B: ['F', 2], D: ['F', 3], x: ['H', 1], y: ['H', 2], z: ['H', 3], p: ['P', 1], q: ['P', 2], e: ['S', 1], g: ['S', 2], h: ['S', 3] };

/** mode: 'h' (espejo izquierda/derecha; la columna central es única), 'rot' (giro de 180°), 'v' (espejo arriba/abajo), 'none'. */
export function ascii(name, { rows, mode = 'none', units = [], origins = [] }) {
  const sw = (m, c) => (m[c] ?? c);
  let grid;
  if (mode === 'h') grid = rows.map((r) => [...r, ...[...r].slice(0, -1).reverse().map((c) => sw(SW_H, c))]);
  else if (mode === 'rot') {
    const H = rows.length, c = rows[0].length - 1, W = 2 * c + 1;
    grid = rows.map((r) => [...r, ...Array(c).fill('.')]);
    for (let y = 0; y < H; y++) for (let x = 0; x < c; x++) grid[y][W - 1 - x] = sw(SW_H, rows[H - 1 - y][x]);
    for (let y = 0; y < H; y++) if (sw(SW_H, rows[H - 1 - y][c]) !== rows[y][c]) throw new Error(`«${name}»: la columna central no es simétrica en la fila ${y}`);
  } else if (mode === 'v') grid = [...rows.map((r) => [...r]), ...rows.slice(0, -1).reverse().map((r) => [...r].map((c) => sw(SW_V, c)))];
  else grid = rows.map((r) => [...r]);
  const H = grid.length, W = grid[0].length;
  grid.forEach((r, y) => { if (r.length !== W) throw new Error(`«${name}»: la fila ${y} mide ${r.length} y debería medir ${W}`); });
  const hqs = [], own = [];
  const out = grid.map((r, y) => { own.push(''); return r.map((c, x) => { const k = KIND[c]; own[y] += k ? k[1] : '.'; if (c === 'x' || c === 'y' || c === 'z') hqs[k[1] - 1] = { x, y }; return k ? k[0] : c; }).join(''); });
  const all = [];
  for (const u of units) {
    all.push({ t: u.t, o: u.o, x: u.x, y: u.y });
    if (!u.m) continue;
    if (mode === 'h') all.push({ t: u.t, o: 1 - u.o, x: W - 1 - u.x, y: u.y });
    else if (mode === 'rot') all.push({ t: u.t, o: 1 - u.o, x: W - 1 - u.x, y: H - 1 - u.y });
    else if (mode === 'v') all.push({ t: u.t, o: u.o === 1 ? 2 : u.o, x: u.x, y: H - 1 - u.y });
  }
  // fábricas de otra facción: {x,y,f,m?,f2?} (m = también en el lado espejo, con f2 si allí es otra facción)
  const orig = [];
  for (const o of origins) {
    orig.push({ x: o.x, y: o.y, f: o.f });
    if (!o.m) continue;
    const [mx, my] = mode === 'h' ? [W - 1 - o.x, o.y] : mode === 'rot' ? [W - 1 - o.x, H - 1 - o.y] : [o.x, H - 1 - o.y];
    orig.push({ x: mx, y: my, f: o.f2 ?? o.f });
  }
  return { name, rows: out, own, units: all, hqs, origins: orig };
}

const I = (o, x, y, m = true) => ({ t: 'infantry', o, x, y, m });
const B = (o, x, y, m = true) => ({ t: 'bazooka', o, x, y, m });

export const m2 = () => ascii('Rutas de suministro', { mode: 'h', rows: [
  'ff..mm.r',
  'fxA===fr',
  'f=a.=.cr',
  '.=======',
  'f...=.fr',
  'mm.f=.mr',
  'f..f=..r',
  '.=======',
  'f.c.=.fr',
  'f.m.=F.r',
  'ff..=.mr',
], units: [I(0, 3, 2), I(0, 2, 3), I(0, 5, 3), B(0, 3, 3)] });

export const m3 = () => ascii('Bosque cerrado', { mode: 'rot', rows: [
  'ff..ffff',
  'fxA=ffff',
  'f.a=.fff',
  'f..===ff',
  'ff..f=.f',
  'f.c=====',
  'ff.=.fff',
  'f.c=.mff',
  'f..f.fff',
  'ff..ffff',
  'fff.ffff',
], units: [I(0, 2, 3), I(0, 4, 3), I(0, 3, 4), B(0, 2, 4)] });

export const m4 = () => ascii('La Muralla', { mode: 'h', rows: [
  'ff...mmr',
  'f.a.f.mr',
  'e==ff..r',
  '#A=..f.r',
  '#.=.f.mr',
  '#x======',
  '#.=.f.mr',
  '#A=..f.r',
  'e==ff..r',
  'f.a.f.mr',
  'ff...mmr',
], units: [I(0, 3, 4), I(0, 3, 6), I(0, 4, 5), B(0, 3, 5)] });

export const m5 = () => ascii('Cielos cubiertos', { mode: 'h', rows: [
  'ff.m.f..',
  'f.c=..m.',
  'f..=cf..',
  'm..===.f',
  '...f.=~~',
  '.xA===~~',
  '...f.=~~',
  'm..===.f',
  'f..=cf..',
  'f.c=..m.',
  'ff.m.f..',
], units: [I(0, 2, 4), I(0, 2, 6), I(0, 3, 5), B(0, 4, 5)] });

export const m6 = () => ascii('Relevo aéreo', { mode: 'h', rows: [
  'ff.m====',
  'fxA==fff',
  'f.a=.~~~',
  'm..=.~~~',
  'f..=p~~~',
  '..c=.~~~',
  'f..=.~~~',
  'f..=P~~~',
  'ff.=.~~~',
  'f.c=f~~~',
  'ff.=ff~~',
], units: [I(0, 2, 3), I(0, 2, 5), B(0, 3, 4), { t: 'cruiser', o: 1, x: 8, y: 5 }, { t: 'gunboat', o: 1, x: 8, y: 7 }] });

export const m7 = () => ascii('Costa de Marfil', { mode: 'h', rows: [
  'fmm.======',
  'fxA==fffff',
  'e=a=.m~~~~',
  '#..=..~~~~',
  '#..==p~~~~',
  '#f.==c~~~~',
  '#..=F.~~~~',
  '#.c=..~~~~',
  '#..==P~~~~',
  '#f.=.f~~~~',
  'e=c=.m~~~~',
  'ffm=ff~~~~',
  'fff=ffm~~~',
], units: [I(0, 2, 3), I(0, 2, 5), I(0, 4, 4), B(0, 4, 6), { t: 'cruiser', o: 1, x: 8, y: 6 }, { t: 'gunboat', o: 1, x: 8, y: 8 }, { t: 'gunboat', o: 1, x: 8, y: 4 }] });

// Tres bandos: tú (izquierda) contra dos aliados (arriba y abajo a la derecha). Espejo vertical entre los dos aliados.
const L = (l, c, r) => l + c + r;
export const m8 = () => ascii('El último color', { mode: 'v', rows: [
  L('ffm...ffm', 'r', 'ff..m..ff'),
  L('f.c=.ff..', 'r', 'ff.b=.fff'),
  L('ff.=..mmf', 'r', 'f..==By.f'),
  L('f..======', '=', '=====.ff.'),
  L('f.a=f...m', 'r', 'f.c.f..mf'),
  L('f..=.f..f', 'r', 'f.f.m..ff'),
  L('.xA======', '=', '==F..ff.m'),
], units: [
  I(0, 2, 5, false), I(0, 4, 5, false), I(0, 4, 7, false), I(0, 2, 7, false), B(0, 3, 6, false),
  I(1, 14, 3), I(1, 15, 3), I(1, 14, 2), B(1, 13, 3),
] });

// ---------- Acto II: criaturas y máquinas (misiones 9 a 16) ----------
const R = (o, x, y, m = true) => ({ t: 'recon', o, x, y, m });
export const m9 = () => ascii('Primera noche', { mode: 'h', rows: [
  'ffff...f',
  'fxA=.f..',
  'f.a=.ff.',
  'f..=====',
  'm..=.f.=',
  '..c=.f.c',
  'm..=.f.=',
  'f..=====',
  'f.a=.ff.',
  'f..f.f..',
  'ffff...f',
], units: [I(0, 2, 3), I(0, 3, 2), I(0, 3, 4), I(0, 4, 3), B(0, 2, 4)] });

export const m10 = () => ascii('El cementerio de hierro', { mode: 'h', origins: [{ x: 7, y: 5, f: 'plaga' }], rows: [
  'f..m.f..',
  'f.a.==..',
  'ff..=.mm',
  '.A===.f.',
  '..m.=.f.',
  '.x=====F',
  '..m.=.f.',
  '.A===.f.',
  'ff..=.mm',
  'f.a.==..',
  'f..m.f..',
], units: [I(0, 3, 4), I(0, 3, 6), I(0, 2, 5), B(0, 3, 5)] });

export const m11 = () => ascii('Lluvia de estrellas', { mode: 'h', rows: [
  'f.m....r',
  'f..c...r',
  'f.A=====',
  'f..=.m.r',
  '..a=.f.r',
  '.x======',
  '..a=.f.r',
  'f..=.m.r',
  'f.A=====',
  'f..c...r',
  'f.m....r',
], units: [I(0, 3, 4), I(0, 3, 6), I(0, 2, 5), B(0, 4, 5)] });

export const m12 = () => ascii('Nido de cristal', { mode: 'h', origins: [{ x: 7, y: 5, f: 'enjambre' }], rows: [
  'ff..f...',
  'fxA=.f.m',
  'f.a=.f..',
  'f..=.m..',
  'ff.=f...',
  'f.c====F',
  'ff.=f...',
  'f..=.m..',
  'f.a=.f..',
  'ff.f..f.',
  'fff..f..',
], units: [I(0, 3, 2), I(0, 2, 4), I(0, 4, 5), B(0, 3, 4)] });

export const m13 = () => ascii('Colmillos y hachas', { mode: 'h', rows: [
  'ff..m.mr',
  'f.a=...r',
  'f.A=====',
  'f..=m.mr',
  'm..=.f.r',
  '.x==.f.r',
  'm..=.f.r',
  'f..=m.mr',
  'f.A=====',
  'f.a=...r',
  'ff..m.mr',
], units: [I(0, 4, 3), I(0, 4, 7), I(0, 2, 5), B(0, 4, 5), { t: 'tank', o: 0, x: 5, y: 5, m: true }] });

export const m14 = () => ascii('El puente de piedra', { mode: 'h', rows: [
  'ffm...mmfr',
  'fxA=..f..r',
  'f.a=.ff..r',
  'f..=....fr',
  'm..=.m..fr',
  'f.c=..f..r',
  'f..=======',
  'f.c=..f..r',
  'm..=.m..fr',
  'f..=....fr',
  'f.a=.ff..r',
  'f.F=..f..r',
  'ffm...mmfr',
], units: [I(0, 2, 3), I(0, 4, 5), I(0, 4, 7), B(0, 4, 4), B(0, 4, 8)] });

export const m15 = () => ascii('Autómatas', { mode: 'h', origins: [{ x: 7, y: 1, f: 'cromo' }], rows: [
  'ff.m====',
  'fxA==ffF',
  'f.a=.~~~',
  'm..=.~~~',
  'f..=p~~~',
  '..c=.~~~',
  'f..=.~~~',
  'f..=P~~~',
  'f.a=.~~~',
  'f..=.f.f',
  'ff.=====',
], units: [I(0, 2, 3), I(0, 2, 5), B(0, 3, 4), { t: 'gunboat', o: 0, x: 5, y: 6, m: true }] });

export const m16 = () => ascii('Convergencia', { mode: 'v', origins: [{ x: 9, y: 3, f: 'plaga', m: true, f2: 'enjambre' }], rows: [
  L('ffm...fmm', '.', 'mf...ffff'),
  L('f.c=.ff..', '.', 'f.=.b.fmf'),
  L('ff.=..mmf', '.', 'f.===By.f'),
  L('f..=....m', 'F', '..=....mf'),
  L('f.a=f...m', '=', '.m=.f....'),
  L('f..=.f..f', '=', '..=..f..m'),
  L('.xA======', '=', '===.f....'),
], units: [
  I(0, 2, 5, false), I(0, 4, 5, false), I(0, 4, 7, false), I(0, 2, 7, false), B(0, 3, 6, false),
  I(1, 14, 3), I(1, 15, 3), I(1, 14, 4), B(1, 13, 3),
] });
