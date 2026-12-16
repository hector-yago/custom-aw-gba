// Pixel art propio, todo a 16x16 con UNA paleta y UN contorno oscuro común para que el conjunto parezca del mismo juego.
// Tropas: matrices (a/b/l = color de equipo normal/oscuro/claro). Terreno y edificios: dibujados por código con la misma paleta.
export const OUT = '#1c2233';
const P = {
  k: OUT, w: '#f8f8f8', g: '#8890a4', s: '#c8d0e0', d: '#485068', c: '#f8c898', y: '#f8d838', r: '#e04838', n: '#805830', e: '#58b0f8', o: '#f89038',
};
const pad = (rows) => { const r = rows.map((s) => s.padEnd(16, '.').slice(0, 16)); while (r.length < 16) r.unshift('.'.repeat(16)); return r; };

const S = {
  infantry: pad([
    '', '......kkkk', '.....kllllk', '....kllaaaak', '....kaaaaaak', '....kkkkkkkk', '.....kcccck', '.....kcwkck', '......kcck',
    '....kkaaaakk', '...kckaabakkg', '...kcckaabkgg', '....kkaaabk', '.....kbbkbbk', '.....kddkddk', '....kkddkkddk',
  ]),
  bazooka: pad([
    '', '......kkkk', '.....kllllk', '....kllaaaak', '....kaaaaaak', '....kkkkkkkk', '.....kcccck', '.....kcwkck', '..kgggggggggk',
    '..kgsssssssgk', '...kckaabakk', '...kcckaabk', '....kkaaabk', '.....kbbkbbk', '.....kddkddk', '....kkddkkddk',
  ]),
  recon: pad([
    '', '', '', '', '......kkkkk', '.....klleeak', '....klaeeeaak', '..kkkaaaaaaakk', '.kaaaaaaaaaaaak', '.kabbbbbbbbbbak',
    '.kkkkkkkkkkkkkk', '..kddkk..kkddk', '.kdssdk..kdssdk', '.kdssdk..kdssdk', '..kddk....kddk',
  ]),
  tank: pad([
    '', '', '', '......kkkkk', '.....kllaaak', '....klaaaaakkkkkk', '....kaaaaaakgggsk', '..kkkkkkkkkkkkkk', '.kaaaaaaaaaaaaak',
    '.kabbbbbbbbbbbak', '.kkkkkkkkkkkkkk', '.kdsdsdsdsdsdsk', '.kdkdkdkdkdkdkdk', '..kkkkkkkkkkkk',
  ]),
  heavy: pad([
    '', '', '.....kkkkkk', '....kllaaaak', '...klaaaaaakkkkkk', '...kaaaaaaakgggsk', '...kaaaaaaakgggsk', '.kkkkkkkkkkkkkkk', 'kaaaaaaaaaaaaaak',
    'kabbbbbbbbbbbbak', 'kkkkkkkkkkkkkkkk', 'kdsdsdsdsdsdsdsk', 'kdkdkdkdkdkdkdkk', '.kkkkkkkkkkkkkk',
  ]),
  artillery: pad([
    '', '..........kkk', '.........kgsk', '........kgsk', '.......kgsk', '......kgsk', '....kkkgsk', '...kaaakkk', '..kaaaaaak',
    '.kkkkkkkkkkkk', '.kabbbbbbbbak', '.kkkkkkkkkkkk', '.kdsdsdsdsdk', '.kdkdkdkdkdk', '..kkkkkkkkk',
  ]),
  aa: pad([
    '', '....kg..kg', '....ks..ks', '....kg..kg', '....ks..ks', '...kkkkkkkk', '..kaaaaaaaak', '..kaawwwaaak', '.kkkkkkkkkkkk',
    '.kabbbbbbbbak', '.kkkkkkkkkkkk', '.kdsdsdsdsdk', '.kdkdkdkdkdk', '..kkkkkkkkk',
  ]),
  copter: pad([
    'ssssssssssssss', '......kk', '.....kgk', '..kkkkkkkk', '.kaaaaaaaakk', 'kaalleeaaaaakk', 'kaaaaeeaaaaaaak', '.kbbbbbbbbk', '..kkkkkkkk',
    '...kg...kg', '.kgggggggggk', '', '', '', '',
  ]),
  fighter: pad([
    '', '', '.........k', '........kak', '.......kaak', '..kk..kaaak', '.kaakkaaaakk', 'kaaaaaaaeeak', 'kbbbbbbbbbbk', '.kkkkkkkkkk',
    '......kbbk', '.......kk', '', '', '',
  ]),
  bomber: pad([
    '', '.......kk', '......kaak', '......kaak', '.kk...kaak', 'kaakkkkaakkk', 'kaaaaaaaaaaak', 'kbbbbbbbbbbbk', '.kk...kaak',
    '......kaak', '......kaak', '.......kk', '', '', '',
  ]),
  gunboat: pad([
    '', '', '', '', '', '.......kkk', '......kaaak', '.....kaaeak', '..kkkkkaaakkk', '.kaaaaaaaaaaak', '.kbbbbbbbbbbk', '..kkkkkkkkkk', '', '', '',
  ]),
  cruiser: pad([
    '', '', '', '....kk', '...kggkk', '..kkkkaakgk', '....kaaaakkk', '...kaaeeaak', '.kkkkkaaaakkkk', 'kaaaaaaaaaaaaak', 'kbbbbbbbbbbbbk', '.kkkkkkkkkkkk', '', '', '',
  ]),
};
export const UNIT_SPRITE_SIZE = 16;

const ucache = new Map();
/** Hoja de una tropa para un equipo: canvas 16x16. */
const WALK = { 13: '.....kbbkbbk', 14: '....kddk..kddk', 15: '...kkddk...kddk' };
/** Aspecto por facción de origen: paleta para humanoides (foot) y para vehículos, y rasgos extra sobre la silueta. */
const SKIN = {
  plaga: { foot: { c: '#9cb870', w: '#e8e8a0', e: '#a03030' }, veh: { s: '#8a7c5a', g: '#6a5a40', d: '#3a3020', e: '#a8b860' }, over(g, t, foot) { if (foot) { px(g, '#a03030', 7, 8, 2, 1); px(g, OUT, 6, 6, 1, 1); px(g, OUT, 9, 10, 1, 1); } else { px(g, '#5c6e2e', 4, 9, 2, 1); px(g, '#5c6e2e', 10, 10, 3, 1); } } },
  enjambre: { foot: { c: '#7ad8b8', w: '#1c2233', e: '#ff58d8' }, veh: { s: '#dcaaf6', g: '#8a60c0', d: '#3a2060', e: '#ff58d8' }, over(g, t, foot) { if (foot) { px(g, OUT, 6, 0); px(g, '#ff58d8', 6, 0); px(g, OUT, 9, 0); px(g, '#ff58d8', 9, 0); px(g, OUT, 6, 1); px(g, OUT, 9, 1); } } },
  horda: { foot: { c: '#6aa84a', w: '#f8f8f8', e: '#d8483c' }, veh: { s: '#b89870', g: '#7a5a38', d: '#3a2a18', e: '#e04838' }, over(g, t, foot) { if (foot) { px(g, '#f8f8f8', 6, 8); px(g, '#f8f8f8', 9, 8); } else { px(g, '#d8d0b8', 3, 7, 1, 1); px(g, '#d8d0b8', 12, 7, 1, 1); } } },
  cromo: { foot: { c: '#c0c8d8', w: '#58f8f8', e: '#58f8f8' }, veh: { s: '#d8e4f0', g: '#8aa0b8', d: '#485068', e: '#58f8f8' }, over(g, t, foot) { if (foot) { px(g, '#8a92a8', 6, 8, 4, 1); px(g, '#58f8f8', 6, 7, 4, 1); } } },
  corsarios: { foot: { w: '#1c2233' }, veh: { s: '#a07a50', g: '#6a4a30', d: '#2a1c10' }, over(g, t, foot) { if (foot) { px(g, '#1c2233', 5, 0 + 5, 6, 1); px(g, '#f8f8f8', 8, 4); px(g, '#f8d838', 5, 8); } } },
  silfides: { foot: {}, veh: { s: '#a8743c', g: '#4a8a3a', d: '#3a2a18', e: '#a8f060' }, over(g, t, foot) { if (foot) { px(g, '#f8c898', 4, 7); px(g, '#f8c898', 3, 6); px(g, '#f8c898', 11, 7); px(g, '#f8c898', 12, 6); px(g, OUT, 3, 5); px(g, OUT, 12, 5); px(g, '#58d868', 8, 4); } } },
};
export function unitSprite(type, team, variant = '', skin = '') {
  const key = `${type}|${team.color}|${team.dark}|${team.light}|${variant}|${skin}`;
  if (ucache.has(key)) return ucache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  const sk = SKIN[skin], isFoot = type === 'infantry' || type === 'bazooka';
  const pal = { ...P, ...(sk ? (isFoot ? sk.foot : sk.veh) : {}), a: team.color, b: team.dark, l: team.light };
  const rows = variant === 'walk' && (type === 'infantry' || type === 'bazooka') ? S[type].map((r, y) => (WALK[y] ? WALK[y].padEnd(16, '.') : r)) : S[type];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const up = y ? rows[y - 1][x] : '.';
    g.fillStyle = pal[ch === 'a' && (up === 'k' || up === '.') ? 'l' : ch] ?? OUT; g.fillRect(x, y, 1, 1);
  }));
  if (sk?.over) sk.over(g, type, isFoot);
  if (variant === 'done') { // tropa que ya actuó: se apaga a grises
    const im = g.getImageData(0, 0, 16, 16), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const v = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.72 + 14; d[i] = v; d[i + 1] = v; d[i + 2] = v + 10; }
    g.putImageData(im, 0, 0);
  }
  ucache.set(key, c);
  return c;
}

// ---------------- Terreno ----------------
function hash(x, y, n) { let h = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const WATER = new Set(['sea', 'port', 'river']);
const ROADLINK = new Set(['road', 'city', 'factory', 'hq', 'port', 'station']);
const RAILLINK = new Set(['rail', 'station']);
const DIRS = ['n', 'e', 's', 'w'];
const C = { g0: '#70c048', g1: '#88d858', g2: '#50a038', w0: '#3c80e0', w1: '#70b8f8', w2: '#2458b8', sand: '#f0d898', sandD: '#c8a868', foam: '#f4faff' };
const BAND = 10, B0 = 3; // las carreteras, los ríos y los puentes comparten el mismo ancho (10 px)

function grass(g, v) {
  px(g, C.g0, 0, 0, 16, 16);
  for (let i = 0; i < 7; i++) px(g, C.g1, Math.floor(hash(i, v, 1) * 15), Math.floor(hash(i, v, 2) * 15), 1, 1);
  for (let i = 0; i < 3; i++) { const x = 1 + Math.floor(hash(i, v, 3) * 13), y = 1 + Math.floor(hash(i, v, 4) * 13); px(g, C.g2, x, y, 1, 1); px(g, C.g2, x + 1, y + 1, 1, 1); }
  const f = (i) => [2 + Math.floor(hash(i, v, 21) * 11), 2 + Math.floor(hash(i, v, 22) * 11)];
  if (v === 1) for (let i = 0; i < 3; i++) { const [x, y] = f(i); px(g, '#ffffff', x, y); px(g, '#f8d838', x, y + 1); }
  else if (v === 2) { const [x, y] = f(0); px(g, OUT, x, y + 1, 3, 1); px(g, '#a8aec0', x, y, 3, 1); px(g, '#7c8298', x + 1, y + 1, 2, 1); }
  else if (v === 3) for (let i = 0; i < 2; i++) { const [x, y] = f(i); px(g, '#e85870', x, y); px(g, '#b83050', x, y + 1); }
  else if (v === 4) { const [x, y] = f(1); for (let k = 0; k < 5; k++) { px(g, '#3f8f38', x + k, y + (k % 2), 1, 2); px(g, '#2f7a30', x + k, y + 2, 1, 1); } }
}
/** Máscara 16x16 de una franja de BAND px con brazos hacia los lados enlazados. */
function bandMask(l) {
  const m = Array.from({ length: 16 }, () => Array(16).fill(false));
  const fill = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) m[y][x] = true; };
  fill(B0, B0, BAND, BAND);
  if (l.n) fill(B0, 0, BAND, B0); if (l.s) fill(B0, B0 + BAND, BAND, 16 - B0 - BAND);
  if (l.w) fill(0, B0, B0, BAND); if (l.e) fill(B0 + BAND, B0, 16 - B0 - BAND, BAND);
  return m;
}
const inMask = (m, x, y) => (x < 0 || y < 0 || x > 15 || y > 15 ? true : m[y][x]);
function paintBand(g, m, fill, edge, f) { // f(x,y) → color opcional de relleno
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!m[y][x]) continue;
    const border = !inMask(m, x - 1, y) || !inMask(m, x + 1, y) || !inMask(m, x, y - 1) || !inMask(m, x, y + 1);
    px(g, border ? edge : (f?.(x, y) ?? fill), x, y);
  }
}
function waterPaint(g, m, frame) {
  paintBand(g, m, C.w0, C.w2, (x, y) => ((x + y * 3 + frame * 2) % 7 === 0 ? C.w1 : null));
}
function tree(g, x, y, v) {
  const rows = ['..kkk..', '.kLLGk.', 'kLLGGGk', 'kLGGGDk', '.kGGDk.', '..kkk..', '...n...'];
  const pal = { k: OUT, L: '#68d058', G: '#38a040', D: '#287030', n: '#805830' };
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') px(g, pal[ch], x + i, y + j); }));
}
function peak(g, cx, top, rows, half, snow, lit, dark) {
  const span = (i) => Math.max(0, Math.round((i + 0.7) * half / rows));
  for (let i = 0; i < rows; i++) {
    const hw = span(i);
    for (let x = cx - hw; x <= cx + hw; x++) px(g, i < snow ? (x <= cx ? '#ffffff' : '#c8d8f0') : (x <= cx ? lit : dark), x, top + i);
    px(g, OUT, cx - hw - 1, top + i); px(g, OUT, cx + hw + 1, top + i);
  }
  px(g, OUT, cx, top - 1); const hb = span(rows - 1); for (let x = cx - hb - 1; x <= cx + hb + 1; x++) px(g, OUT, x, top + rows);
}
function shore(g, l, frame) {
  const S2 = (x, y, w, h) => px(g, C.sand, x, y, w, h), E = (x, y, w, h) => px(g, C.sandD, x, y, w, h), F = (x, y, w, h) => px(g, C.foam, x, y, w, h);
  if (l.n) { S2(0, 0, 16, 2); E(0, 1, 16, 1); F(0, 2, 16, 1); }
  if (l.s) { S2(0, 14, 16, 2); E(0, 14, 16, 1); F(0, 13, 16, 1); }
  if (l.w) { S2(0, 0, 2, 16); E(1, 0, 1, 16); F(2, 0, 1, 16); }
  if (l.e) { S2(14, 0, 2, 16); E(14, 0, 1, 16); F(13, 0, 1, 16); }
}
function seaBase(g, frame) {
  px(g, C.w0, 0, 0, 16, 16);
  for (let r = 0; r < 4; r++) { const x = (r * 5 + frame * 3) % 12; px(g, C.w1, x, r * 4 + 1, 3, 1); px(g, C.w1, x + 1, r * 4, 1, 1); px(g, C.w2, (x + 7) % 13, r * 4 + 3, 2, 1); }
}

/** Dibuja una casilla de edificio sobre fondo transparente. st = {color, dark, light}. */
function blk(g, x, y, w, h, wall, shade) {
  px(g, OUT, x, y, w, h); px(g, wall, x + 1, y + 1, w - 2, h - 2); px(g, shade, x + w - 2, y + 1, 1, h - 2); px(g, shade, x + 1, y + h - 2, w - 2, 1);
}
const BUILD = {
  city(g, st) {
    px(g, 'rgba(28,34,51,.35)', 1, 15, 14, 1);
    for (const [x, y, w, h] of [[1, 7, 4, 8], [5, 2, 6, 13], [11, 8, 4, 7]]) {
      blk(g, x, y, w, h, '#dce0ec', '#a4acc4');
      px(g, st.color, x + 1, y + 1, w - 3, 2); px(g, st.dark, x + 1, y + 2, w - 3, 1);
      for (let wy = y + 4; wy < y + h - 2; wy += 2) for (let wx = x + 1; wx < x + w - 2; wx += 2) px(g, '#58b0f8', wx, wy);
    }
  },
  factory(g, st) {
    px(g, 'rgba(28,34,51,.35)', 1, 15, 14, 1);
    blk(g, 10, 1, 3, 8, '#d06848', '#a04830'); px(g, '#f8f8f8', 10, 0, 2, 1); px(g, '#d8e0f0', 12, 0, 1, 1);
    blk(g, 1, 8, 14, 7, '#c0c6d4', '#8890a8');
    for (let i = 0; i < 3; i++) { const x = 2 + i * 4; px(g, OUT, x, 5, 4, 3); px(g, st.color, x + 1, 6, 2, 2); px(g, st.light, x + 1, 5, 1, 1); px(g, OUT, x + 4, 5, 0, 0); }
    px(g, OUT, 5, 10, 5, 5); px(g, '#404860', 6, 11, 3, 4); px(g, '#f8d838', 6, 10, 3, 1); px(g, '#58b0f8', 11, 10, 2, 2);
  },
  station(g, st) {
    px(g, 'rgba(28,34,51,.35)', 1, 12, 14, 1);
    blk(g, 1, 4, 14, 8, '#f0e8d0', '#c8bc98'); px(g, OUT, 0, 3, 16, 3); px(g, st.color, 1, 3, 14, 2); px(g, st.light, 1, 3, 14, 1); px(g, st.dark, 1, 4, 14, 1);
    px(g, OUT, 6, 1, 4, 3); px(g, '#fff', 7, 2, 2, 1); px(g, '#fff', 7, 1, 2, 0);
    px(g, OUT, 6, 6, 4, 4); px(g, '#fff', 7, 7, 2, 2); px(g, OUT, 8, 7, 0, 2); px(g, '#58b0f8', 2, 7, 3, 3); px(g, '#58b0f8', 11, 7, 3, 3); px(g, '#404860', 6, 10, 4, 2);
  },
  hq(g, st) {
    px(g, 'rgba(28,34,51,.35)', 1, 15, 14, 1);
    px(g, OUT, 8, 0, 1, 4); px(g, st.color, 9, 0, 4, 3); px(g, OUT, 9, 3, 4, 1); px(g, st.dark, 9, 2, 4, 1);
    blk(g, 5, 3, 6, 6, '#f0e8d0', '#c8bc98'); px(g, st.color, 6, 4, 4, 1); px(g, '#58b0f8', 7, 6, 2, 2);
    blk(g, 1, 8, 14, 7, '#f0e8d0', '#c8bc98'); px(g, st.color, 2, 9, 12, 2); px(g, st.dark, 2, 10, 12, 1);
    px(g, '#f8d838', 7, 12, 2, 2); px(g, '#58b0f8', 3, 12, 2, 2); px(g, '#58b0f8', 11, 12, 2, 2); px(g, OUT, 6, 12, 1, 3); px(g, OUT, 9, 12, 1, 3);
  },
};

const tcache = new Map();
const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 16; return c; };
const bits = (nb, f) => nb.map((t) => (f(t) ? 1 : 0)).join('');
/** Casilla de terreno. nb = terrenos vecinos [norte, este, sur, oeste] (undefined = fuera del mapa); frame = 0|1 (agua). */
export function terrainTile(id, v = 0, nb = [], frame = 0) {
  let m = '';
  if (id === 'road') m = bits(nb, (t) => t !== undefined && ROADLINK.has(t)) + bits(nb, (t) => t === 'river');
  else if (id === 'rail' || id === 'station') m = bits(nb, (t) => t !== undefined && RAILLINK.has(t));
  else if (id === 'river') m = bits(nb, (t) => t === undefined || WATER.has(t));
  else if (id === 'sea') m = bits(nb, (t) => t !== undefined && !WATER.has(t));
  const anim = id === 'sea' || id === 'river' || (id === 'road' && m.slice(4) !== '0000');
  const k = `${id}|${v}|${m}|${anim ? frame : 0}`;
  if (tcache.has(k)) return tcache.get(k);
  const c = mk(), g = c.getContext('2d');
  const link = {}, riv = {};
  DIRS.forEach((d, i) => { link[d] = nb[i] !== undefined && ROADLINK.has(nb[i]); riv[d] = nb[i] === 'river'; });
  if (id === 'forest') { grass(g, v); const L = [[[0, 1], [8, 0], [4, 8], [10, 9]], [[1, 0], [9, 2], [0, 9], [8, 9]], [[4, 0], [0, 6], [9, 5], [5, 10]]][v % 3]; for (const [x, y] of L.sort((a, b) => a[1] - b[1])) tree(g, x, y, v); }
  else if (id === 'mountain') { grass(g, v); peak(g, 12, 6, 7, 4, 2, '#b8a890', '#8c7c68'); peak(g, 3, 7, 6, 3, 1, '#c0b098', '#94846e'); peak(g, 8, 2, 11, 6, 4, '#c8b8a0', '#988872'); }
  else if (id === 'river') { grass(g, v); const l = {}; DIRS.forEach((d, i) => { l[d] = nb[i] === undefined || WATER.has(nb[i]); }); waterPaint(g, bandMask(l), frame); }
  else if (id === 'sea') { seaBase(g, frame); const l = {}; DIRS.forEach((d, i) => { l[d] = nb[i] !== undefined && !WATER.has(nb[i]); }); shore(g, l, frame); }
  else if (id === 'road') {
    grass(g, v);
    const bh = riv.n && riv.s && !link.n && !link.s, bv = riv.e && riv.w && !link.e && !link.w;
    if (bh || bv) { // puente: el agua cruza por debajo y la calzada la atraviesa con la misma anchura que la carretera
      waterPaint(g, bandMask(bh ? { n: true, s: true } : { e: true, w: true }), frame);
      const dm = bandMask(bh ? { e: true, w: true } : { n: true, s: true });
      paintBand(g, dm, '#c89048', '#6c4420', (x, y) => ((bh ? x : y) % 3 === 0 ? '#a87038' : null));
    } else {
      const rm = bandMask(link);
      paintBand(g, rm, '#9aa2b8', '#5c6480', (x, y) => ((link.e || link.w) && !link.n && !link.s && y === 7 && x % 4 < 2 ? '#f8f0a0' : (link.n || link.s) && !link.e && !link.w && x === 7 && y % 4 < 2 ? '#f8f0a0' : null));
    }
  } else if (id === 'rail') {
    grass(g, v);
    const l = { ...link }; DIRS.forEach((d, i) => { l[d] = nb[i] !== undefined && RAILLINK.has(nb[i]); });
    const hz = l.e || l.w || !(l.n || l.s), vt = l.n || l.s;
    const rm = Array.from({ length: 16 }, () => Array(16).fill(false)); const fillm = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) rm[y][x] = true; };
    fillm(5, 5, 6, 6); if (l.n) fillm(5, 0, 6, 5); if (l.s) fillm(5, 11, 6, 5); if (l.w || (!l.e && !vt)) fillm(0, 5, 5, 6); if (l.e || (!l.w && !vt)) fillm(11, 5, 5, 6);
    paintBand(g, rm, '#b4a88e', '#6a5e4c');
    const x0 = l.w || !l.e && !vt ? 0 : 5, x1 = l.e || !l.w && !vt ? 16 : 11, y0 = l.n ? 0 : 5, y1 = l.s ? 16 : 11;
    if (hz) for (let x = x0 + 1; x < x1 - 1; x += 3) px(g, '#7a5a38', x, 5, 1, 6);
    if (vt) for (let y = y0 + 1; y < y1 - 1; y += 3) px(g, '#7a5a38', 5, y, 6, 1);
    if (hz) { px(g, '#eef2fa', x0, 6, x1 - x0); px(g, '#eef2fa', x0, 9, x1 - x0); px(g, '#8a92a8', x0, 7, x1 - x0, 0); }
    if (vt) { px(g, '#eef2fa', 6, y0, 1, y1 - y0); px(g, '#eef2fa', 9, y0, 1, y1 - y0); }
  } else if (id === 'port') {
    seaBase(g, frame);
    const side = DIRS.find((d, i) => nb[i] !== undefined && !WATER.has(nb[i])) ?? 'w';
    g.save(); g.translate(8, 8); g.rotate({ w: 0, n: 90, e: 180, s: 270 }[side] * Math.PI / 180); g.translate(-8, -8);
    px(g, OUT, 0, 0, 6, 16); px(g, '#b8bccc', 0, 1, 5, 14); px(g, '#8890a8', 4, 1, 1, 14); px(g, OUT, 5, 6, 9, 4); px(g, '#c89048', 5, 7, 8, 2); px(g, '#6c4420', 7, 7, 1, 2); px(g, '#6c4420', 10, 7, 1, 2);
    g.restore();
  } else if (id === 'station') {
    grass(g, v); px(g, '#7c8298', 0, 11, 16, 5); px(g, '#c4c8d4', 0, 12, 16, 4); px(g, '#9aa0b4', 0, 15, 16, 1);
    const e = nb.map((n) => n !== undefined && RAILLINK.has(n));
    if (e[1] || e[3] || !(e[0] || e[2])) { px(g, '#6a5e4c', 0, 13, 16, 1); px(g, '#eef2fa', 0, 14, 16, 1); for (let x = 1; x < 16; x += 3) px(g, '#7a5a38', x, 13, 1, 3); px(g, '#eef2fa', 0, 12, 16, 0); }
    if (e[0]) { px(g, '#b4a88e', 5, 0, 6, 11); px(g, '#6a5e4c', 5, 0, 1, 11); px(g, '#6a5e4c', 10, 0, 1, 11); for (let y = 1; y < 11; y += 3) px(g, '#7a5a38', 5, y, 6, 1); px(g, '#eef2fa', 6, 0, 1, 11); px(g, '#eef2fa', 9, 0, 1, 11); }
  } else if (id === 'city' || id === 'factory' || id === 'hq') { // hierba + losa de hormigón bajo el edificio
    grass(g, v); px(g, '#7c8298', 0, 12, 16, 4); px(g, '#c4c8d4', 0, 13, 16, 3); px(g, '#9aa0b4', 0, 15, 16, 1); for (let x = 3; x < 16; x += 5) px(g, '#aab0c0', x, 14, 1, 1);
  } else grass(g, v);
  tcache.set(k, c);
  return c;
}
/** Edificio (ciudad, fábrica, cuartel) o grúa de puerto con los colores del dueño. */
const GLYPH = {
  ocre: ['.XX.', 'XXXX', '.XX.', '.XX.'], cobalto: ['XXXX', 'X..X', 'X..X', '.XX.'], verde: ['X..X', 'XXXX', '.XX.', '.XX.'], marfil: ['.XX.', '..X.', 'XXXX', '.XX.'],
  plaga: ['.XX.', 'X..X', 'XXXX', '.XX.'], enjambre: ['X..X', '.XX.', 'XXXX', '.XX.'], horda: ['X..X', 'XXXX', 'X..X', '.XX.'], cromo: ['.XX.', 'X..X', 'X..X', '.XX.'],
  corsarios: ['X..X', '.XX.', '.XX.', 'X..X'], silfides: ['..XX', '.XXX', 'XXX.', 'X...'],
};
/** Insignia de la facción de origen en el ángulo superior izquierdo (se ve de quién es la fábrica aunque la hayas capturado). */
function emblem(g, origin, F) {
  const gl = GLYPH[origin]; if (!gl) return;
  px(g, OUT, 0, 0, 6, 6); px(g, F.dark, 1, 1, 4, 4);
  gl.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') px(g, F.light, 1 + x, 1 + y); }));
}
export function propTile(id, st, origin = '', F = null) {
  const k = `prop|${id}|${st.color}|${origin}`;
  if (tcache.has(k)) return tcache.get(k);
  const c = mk(), g = c.getContext('2d');
  if (id === 'port') {
    px(g, OUT, 8, 1, 1, 9); px(g, OUT, 9, 1, 5, 4); px(g, st.color, 9, 2, 4, 2); px(g, st.light, 9, 1, 4, 1); px(g, st.dark, 9, 3, 4, 1);
  } else BUILD[id](g, st);
  if (origin && F && (id === 'factory' || id === 'port')) emblem(g, origin, F);
  tcache.set(k, c);
  return c;
}
