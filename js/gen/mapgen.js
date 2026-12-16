// Generador de mapas aleatorios con semilla: simetría en 4 cuadrantes (reparto justo), carreteras que garantizan conexión.
import { rng } from '../core/rng.js';

export const SIZES = { small: [11, 9], medium: [15, 11], large: [19, 13] };
const CORNERS = { 2: [0, 3], 3: [0, 1, 2], 4: [0, 1, 2, 3] };

function noiseField(r, w, h, cell) {
  const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
  const g = Array.from({ length: gh }, () => Array.from({ length: gw }, () => r()));
  return (x, y) => {
    const fx = x / cell, fy = y / cell;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sm = (t) => t * t * (3 - 2 * t);
    const a = g[y0][x0] + (g[y0][x0 + 1] - g[y0][x0]) * sm(tx);
    const b = g[y0 + 1][x0] + (g[y0 + 1][x0 + 1] - g[y0 + 1][x0]) * sm(tx);
    return a + (b - a) * sm(ty);
  };
}

function build(seed, size, players, sea) {
  const [w, h] = SIZES[size] ?? SIZES.medium;
  const r = rng(seed);
  const qw = Math.ceil(w / 2), qh = Math.ceil(h / 2);
  const elev = noiseField(r, qw, qh, 3.2), moist = noiseField(r, qw, qh, 2.6), wind = noiseField(r, qw, qh, 1.5);
  const rs = r(), rv = r();
  const seaT = (sea ?? rs < 0.5) ? 0.24 + rv * 0.08 : 0; // sea: true fuerza mar, false lo evita; sin indicar, 50 %
  const q = Array.from({ length: qh }, (_, y) => Array.from({ length: qw }, (_, x) => {
    const e = elev(x, y), m = moist(x, y);
    const nearHq = Math.abs(x - 1) + Math.abs(y - 1) < 5;
    if (nearHq) return m > 0.7 && e < 0.7 ? 'forest' : 'plain';
    if (e < seaT) return 'sea';
    if (e > 0.76) return 'mountain';
    if (m > 0.6) return 'forest';
    return 'plain';
  }));
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < qw && y < qh) q[y][x] = t; };
  const PROP = ['hq', 'factory', 'city', 'port'];
  // Río largo y sinuoso por el eje central (el espejo lo duplica en una sola corriente); a veces no hay río.
  if (size !== 'small' && r() < 0.6) {
    const vertical = r() < 0.5, len = vertical ? qh : qw;
    for (let i = 0; i < len; i++) { const [x, y] = vertical ? [qw - 1, i] : [i, qh - 1]; if (q[y]?.[x] !== 'sea') set(x, y, 'river'); } // recta y continua de borde a borde (1 casilla en tamaños impares)
  }
  // Propiedades de cada cuadrante
  set(1, 1, 'hq'); set(2, 1, 'factory'); set(1, 2, 'city');
  const used = new Set([[1, 1].join(), [2, 1].join(), [1, 2].join()]);
  const free = (x, y) => !used.has(x + ',' + y) && q[y]?.[x] && x < qw - 1 && y < qh - 1 && !['sea', 'river'].includes(q[y][x]) && Math.abs(x - 1) + Math.abs(y - 1) >= 4;
  const cand = [];
  for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) if (free(x, y)) cand.push([x, y]);
  r.shuffle(cand);
  const nCity = size === 'small' ? 2 : size === 'medium' ? 3 : 5;
  const picked = [];
  for (const [x, y] of cand) {
    if (picked.length >= nCity + 1) break;
    if (picked.every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) >= 3)) picked.push([x, y]);
  }
  picked.forEach(([x, y], i) => set(x, y, i === 0 && size !== 'small' ? 'factory' : 'city'));
  // Puerto si hay costa en el cuadrante
  const coast = [];
  for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) {
    if (x >= qw - 1 || y >= qh - 1 || ['sea', 'river', ...PROP].includes(q[y][x])) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => q[y + dy]?.[x + dx] === 'sea')) coast.push([x, y]);
  }
  if (coast.length) { const [x, y] = r.pick(coast); set(x, y, 'port'); }
  // Casillas de inicio despejadas
  for (const [x, y] of [[2, 2], [3, 1], [1, 3]]) if (!PROP.includes(q[y]?.[x])) set(x, y, 'plain');
  // Carreteras: rutas de coste mínimo (evitan montaña y mar, prefieren llano, cruzan ríos por puentes) que unen
  // todas las propiedades y salen por las costuras del cuadrante para continuar en el espejo.
  const nodes = [];
  for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) if (PROP.includes(q[y][x]) && !(x === 1 && y === 1)) nodes.push([x, y]);
  const edgeOk = (x, y) => q[y]?.[x] && !['sea', ...PROP].includes(q[y][x]);
  const ye = [], xe = [];
  for (let y = 1; y < qh - 1; y++) if (edgeOk(qw - 1, y)) ye.push(y);
  for (let x = 1; x < qw - 1; x++) if (edgeOk(x, qh - 1)) xe.push(x);
  if (ye.length) nodes.push([qw - 1, r.pick(ye)]);
  if (xe.length) nodes.push([r.pick(xe), qh - 1]);
  const noise = Array.from({ length: qh }, (_, y) => Array.from({ length: qw }, (_, x) => wind(x, y)));
  const COST = { plain: 1, forest: 2.4, mountain: 9, river: 2.8, road: 0.25, city: 1, factory: 1, hq: 1, port: 1 };
  const kk = (x, y) => y * qw + x;
  const net = new Set([kk(1, 1)]);
  const route = (sx, sy) => {
    const dist = new Map([[kk(sx, sy), 0]]), prev = new Map(), done = new Set();
    for (;;) {
      let best = -1, bd = Infinity;
      for (const [k, d] of dist) if (!done.has(k) && d < bd) { bd = d; best = k; }
      if (best < 0) return null;
      done.add(best);
      if (net.has(best)) { const p = []; for (let k = best; k !== undefined; k = prev.get(k)) p.push([k % qw, Math.floor(k / qw)]); return p; }
      const x = best % qw, y = Math.floor(best / qw);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= qw || ny >= qh || q[ny][nx] === 'sea') continue;
        const nd = bd + COST[q[ny][nx]] + noise[ny][nx] * 1.1;
        if (nd < (dist.get(kk(nx, ny)) ?? Infinity)) { dist.set(kk(nx, ny), nd); prev.set(kk(nx, ny), best); }
      }
    }
  };
  nodes.sort((p, o) => Math.abs(p[0] - 1) + Math.abs(p[1] - 1) - Math.abs(o[0] - 1) - Math.abs(o[1] - 1));
  for (const [x, y] of nodes) {
    const p = route(x, y);
    if (!p) continue;
    for (const [px, py] of p) { if (!PROP.includes(q[py][px])) set(px, py, 'road'); net.add(kk(px, py)); }
  }
  const corners = CORNERS[players] ?? CORNERS[2];
  const T = Array.from({ length: h }, () => Array(w).fill('plain'));
  const O = Array.from({ length: h }, () => Array(w).fill('.'));
  const units = [];
  const CH = { plain: '.', forest: 'f', mountain: 'm', river: 'r', sea: '~', road: '=', city: 'c', factory: 'F', hq: 'H', port: 'P' };
  for (let c = 0; c < 4; c++) {
    const owner = corners.indexOf(c);
    for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) {
      const tx = c & 1 ? w - 1 - x : x, ty = c & 2 ? h - 1 - y : y;
      let t = q[y][x];
      if (t === 'hq' && owner < 0) t = 'city';
      T[ty][tx] = t;
      if ((t === 'hq' || t === 'factory' || (t === 'city' && x === 1 && y === 2)) && x <= 2 && y <= 2 && owner >= 0) O[ty][tx] = String(owner + 1);
    }
    if (owner >= 0) for (const [x, y] of [[2, 2], [3, 1]]) units.push({ t: 'infantry', o: owner, x: c & 1 ? w - 1 - x : x, y: c & 2 ? h - 1 - y : y });
  }
  const rows = T.map((row) => row.map((t) => CH[t]).join(''));
  const own = O.map((row) => row.join(''));
  return { name: `Aleatorio ${seed}`, rows, own, units, hqs: corners.map((c) => ({ x: c & 1 ? w - 2 : 1, y: c & 2 ? h - 2 : 1 })) };
}

function connected(map, blocked = '~') {
  const h = map.rows.length, w = map.rows[0].length;
  const [a, ...rest] = map.hqs;
  const seen = new Set([`${a.x},${a.y}`]);
  const st = [[a.x, a.y]];
  while (st.length) {
    const [x, y] = st.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen.has(`${nx},${ny}`) || blocked.includes(map.rows[ny][nx])) continue;
      seen.add(`${nx},${ny}`); st.push([nx, ny]);
    }
  }
  return rest.every((p) => seen.has(`${p.x},${p.y}`));
}

/** generateMap({seed,size,players}) → mapa jugable y siempre conectado. */
export function generateMap({ seed = 1, size = 'medium', players = 2, sea } = {}) {
  for (let i = 0; i < 30; i++) {
    const m = build((seed + i * 7919) >>> 0, size, players, sea);
    if (connected(m, '~r') && connected(m, '~rm')) { m.name = `Aleatorio ${seed}`; return m; }
  }
  throw new Error('No se pudo generar un mapa conectado');
}
