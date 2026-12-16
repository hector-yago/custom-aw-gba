// Retratos de los comandantes: pixel art de 24x24 dibujado por código con la misma paleta y contorno que el resto.
import { FACTIONS } from '../data/factions.js';

const OUT = '#1c2233';
const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const SPEC = {
  ocre: { skin: '#e8b890', skinD: '#c8906a', hair: '#6b4a2a', mouth: 'flat' },
  cobalto: { skin: '#f0c8a8', skinD: '#d0a080', hair: '#2a2a3a', mouth: 'flat' },
  verde: { skin: '#d8a070', skinD: '#b87c50', hair: '#1a1a1a', mouth: 'grin' },
  marfil: { skin: '#f0c0a0', skinD: '#d09c80', hair: '#a8441c', mouth: 'smile' },
  plaga: { skin: '#9cb870', skinD: '#738a4c', hair: '#3a3a2a', mouth: 'grin' },
  enjambre: { skin: '#7ad8b8', skinD: '#4aa888', hair: '#4aa888', mouth: 'flat' },
  horda: { skin: '#6aa84a', skinD: '#4a7c32', hair: '#1a1a1a', mouth: 'grin' },
  cromo: { skin: '#c0c8d8', skinD: '#8a92a8', hair: '#8a92a8', mouth: 'flat' },
  corsarios: { skin: '#d8a070', skinD: '#b07c50', hair: '#1a1a1a', mouth: 'smile' },
  silfides: { skin: '#f4d4c0', skinD: '#d4aa94', hair: '#f0e0a0', mouth: 'smile' },
};
const HEAD = [6, 8, 10, 10, 10, 10, 10, 10, 10, 8, 8, 6]; // anchos por fila (y 5..16), centrados en x=12

function draw(id, idx = 0) {
  const F = FACTIONS[id], look = idx > 0 ? F.cmds[idx]?.look : null, sp = { ...SPEC[id], ...(look ?? {}) }, c = document.createElement('canvas');
  c.width = c.height = 24;
  const g = c.getContext('2d');
  // fondo
  px(g, look?.bg === 2 ? '#1c2233' : F.dark, 0, 0, 24, 24);
  const dir = look?.bg === 1 ? -1 : 1;
  for (let i = -24; i < 24; i += 6) for (let k = 0; k < 24; k++) { const x = i + (dir > 0 ? k : 23 - k); if (x >= 0 && x < 24) px(g, (look?.bg === 2 ? F.light : F.color) + '55', x, k); }
  // hombros y uniforme
  const uni = F.color, uniD = F.dark;
  px(g, OUT, 3, 17, 18, 7); px(g, uni, 4, 18, 16, 6); px(g, uniD, 4, 22, 16, 2); px(g, F.light, 4, 18, 16, 1);
  px(g, sp.skinD, 10, 15, 4, 3); px(g, OUT, 10, 17, 4, 1); px(g, sp.skin, 11, 17, 2, 1); // cuello y cuello de camisa
  for (const x of [9, 14]) { px(g, uniD, x, 18, 1, 3); px(g, '#f8f8f8', x === 9 ? 10 : 13, 18, 1, 2); }
  // cabeza
  HEAD.forEach((w, i) => { const x0 = 12 - w / 2; px(g, sp.skin, x0, 5 + i, w, 1); px(g, sp.skinD, x0 + w - 1, 5 + i, 1, 1); px(g, OUT, x0 - 1, 5 + i, 1, 1); px(g, OUT, x0 + w, 5 + i, 1, 1); });
  px(g, OUT, 9, 4, 6, 1); px(g, OUT, 9, 17, 6, 0);
  px(g, sp.skin, 6, 10, 1, 3); px(g, OUT, 5, 10, 1, 3); px(g, sp.skinD, 17, 10, 1, 3); px(g, OUT, 18, 10, 1, 3);
  // ojos, cejas, nariz, boca
  for (const x of [9, 14]) { px(g, '#ffffff', x, 10, 2, 2); px(g, OUT, x + (x < 12 ? 1 : 0), 10, 1, 2); }
  px(g, sp.hair, 9, 8, 3, 1); px(g, sp.hair, 13, 8, 3, 1);
  px(g, sp.skinD, 12, 12, 1, 2);
  if (sp.mouth === 'grin') { px(g, OUT, 10, 14, 5, 1); px(g, '#ffffff', 11, 15, 3, 1); px(g, OUT, 10, 15, 1, 1); px(g, OUT, 14, 15, 1, 1); }
  else if (sp.mouth === 'smile') { px(g, '#a8484c', 10, 14, 4, 1); px(g, '#a8484c', 9, 13, 1, 1); px(g, '#a8484c', 14, 13, 1, 1); }
  else px(g, '#8a3c3c', 10, 14, 4, 1);
  // rasgos de cada personaje
  if (id === 'ocre') { // cabo: gorra de campaña, pecas y galones
    px(g, OUT, 6, 2, 12, 4); px(g, uni, 7, 3, 10, 2); px(g, F.light, 7, 3, 10, 1); px(g, '#f8d838', 11, 4, 2, 1);
    px(g, sp.hair, 7, 6, 10, 1); px(g, sp.skinD, 9, 12, 1, 1); px(g, sp.skinD, 15, 12, 1, 1);
    for (const x of [5, 17]) { px(g, '#f8d838', x, 19, 3, 1); px(g, '#f8d838', x, 21, 3, 1); }
  } else if (id === 'cobalto') { // general: gorra de plato, moño y gafas
    px(g, sp.hair, 10, 0, 4, 3); px(g, '#8890a4', 12, 0, 1, 2);
    px(g, OUT, 6, 2, 12, 5); px(g, uniD, 7, 3, 10, 3); px(g, '#f8d838', 7, 5, 10, 1); px(g, '#f8d838', 11, 3, 2, 2); px(g, '#10163a', 6, 6, 12, 1);
    for (const x of [8, 13]) { px(g, '#f8d838', x, 9, 4, 1); px(g, '#f8d838', x, 12, 4, 1); px(g, '#f8d838', x, 9, 1, 4); px(g, '#f8d838', x + 3, 9, 1, 4); }
    for (const x of [5, 18]) px(g, '#f8d838', x, 18, 1, 3);
  } else if (id === 'verde') { // coronel aviador: gafas en la frente, bufanda y cicatriz
    px(g, sp.hair, 7, 4, 10, 2); px(g, sp.hair, 8, 3, 2, 1); px(g, sp.hair, 12, 3, 3, 1); px(g, '#6b4a2a', 6, 6, 12, 1);
    for (const x of [8, 13]) { px(g, '#f8c838', x, 4, 4, 3); px(g, '#58b0f8', x + 1, 5, 2, 1); }
    px(g, '#8a3c3c', 15, 11, 1, 3); px(g, '#f4f4f4', 8, 16, 8, 2); px(g, '#c8d0e0', 8, 17, 8, 1);
  } else if (id === 'plaga') { // no muerto: capucha raída, puntadas y ojos hundidos
    px(g, OUT, 5, 2, 14, 5); px(g, '#4a4a38', 6, 3, 12, 3); px(g, '#6a6a50', 6, 3, 12, 1); px(g, OUT, 5, 6, 14, 1);
    for (let x = 8; x < 17; x += 2) px(g, OUT, x, 7, 1, 2); px(g, '#a03030', 15, 12, 1, 3);
    for (const x of [9, 14]) { px(g, OUT, x, 10, 2, 2); px(g, '#e04838', x + (x < 12 ? 0 : 1), 10, 1, 1); }
    px(g, '#e8e8b0', 11, 15, 1, 1); px(g, '#e8e8b0', 13, 15, 1, 1); px(g, '#738a4c', 6, 19, 3, 1); px(g, '#738a4c', 16, 21, 3, 1);
  } else if (id === 'enjambre') { // alienígena: antenas y ojos enormes
    px(g, OUT, 8, 1, 1, 4); px(g, OUT, 15, 1, 1, 4); px(g, '#ff58d8', 7, 0, 3, 2); px(g, '#ff58d8', 14, 0, 3, 2);
    px(g, sp.skinD, 8, 5, 8, 1); px(g, sp.skinD, 9, 6, 6, 1);
    for (const x of [8, 14]) { px(g, OUT, x, 9, 3, 5); px(g, '#2a1a4a', x + 1, 10, 2, 3); px(g, '#ffffff', x + (x < 12 ? 1 : 2), 10, 1, 1); }
    px(g, sp.skin, 11, 12, 2, 2); px(g, OUT, 11, 15, 3, 1);
  } else if (id === 'horda') { // orco: casco con cuernos y colmillos
    px(g, OUT, 6, 2, 12, 5); px(g, '#6a6a78', 7, 3, 10, 3); px(g, '#9a9aa8', 7, 3, 10, 1); px(g, '#d8d8e0', 11, 1, 2, 3);
    for (const [x, d] of [[4, -1], [19, 1]]) { px(g, '#f4f0d0', x, 4, 1, 2); px(g, '#f4f0d0', x + d, 2, 1, 2); px(g, OUT, x - 1, 3, 1, 3); }
    px(g, OUT, 8, 8, 4, 1); px(g, OUT, 13, 8, 4, 1);
    px(g, '#f8f8f0', 10, 13, 1, 3); px(g, '#f8f8f0', 14, 13, 1, 3); px(g, '#8a1f18', 5, 20, 14, 1);
  } else if (id === 'cromo') { // robot: visor, antena y remaches
    px(g, OUT, 11, 0, 2, 4); px(g, '#58f8f8', 11, 0, 2, 1); px(g, OUT, 6, 3, 12, 3); px(g, '#8a92a8', 7, 4, 10, 1);
    px(g, OUT, 7, 9, 10, 4); px(g, '#58f8f8', 8, 10, 8, 2); px(g, '#c8f8f8', 8, 10, 3, 1);
    for (let x = 8; x < 17; x += 2) px(g, OUT, x, 14, 1, 2); px(g, '#8a92a8', 5, 8, 1, 1); px(g, '#8a92a8', 18, 8, 1, 1); px(g, '#8a92a8', 6, 17, 2, 1); px(g, '#8a92a8', 16, 17, 2, 1);
  } else if (id === 'corsarios') { // pirata: tricornio con calavera, parche y barba
    px(g, OUT, 3, 4, 18, 3); px(g, '#2a2a38', 4, 3, 16, 3); px(g, OUT, 6, 0, 12, 4); px(g, '#2a2a38', 7, 1, 10, 3);
    px(g, '#f8f8f8', 11, 1, 2, 2); px(g, OUT, 11, 3, 2, 1);
    px(g, OUT, 8, 9, 5, 4); px(g, OUT, 12, 8, 1, 1); px(g, OUT, 7, 8, 5, 1);
    px(g, sp.hair, 8, 14, 9, 4); px(g, sp.hair, 7, 13, 1, 3); px(g, sp.hair, 17, 13, 1, 3); px(g, '#f8d838', 5, 12, 1, 2);
  } else if (id === 'silfides') { // elfa: diadema con gema, orejas largas y melena
    px(g, sp.hair, 5, 6, 2, 12); px(g, sp.hair, 17, 6, 2, 12); px(g, sp.hair, 7, 4, 10, 3); px(g, sp.hair, 8, 3, 8, 1);
    px(g, sp.skin, 3, 8, 2, 2); px(g, sp.skin, 1, 7, 2, 1); px(g, OUT, 0, 7, 1, 1); px(g, sp.skin, 19, 8, 2, 2); px(g, sp.skin, 21, 7, 2, 1);
    px(g, '#f8d838', 7, 6, 10, 1); px(g, '#58d868', 11, 5, 2, 2); px(g, '#d8f8d8', 11, 5, 1, 1);
  } else { // almirante: sombrero blanco con ancla y pelo largo
    px(g, sp.hair, 5, 6, 2, 11); px(g, sp.hair, 17, 6, 2, 11); px(g, sp.hair, 7, 6, 10, 1);
    px(g, OUT, 6, 1, 12, 5); px(g, '#f4f4f4', 7, 2, 10, 3); px(g, '#c8c8d0', 7, 4, 10, 1); px(g, '#f8d838', 11, 2, 2, 2); px(g, OUT, 5, 6, 14, 1); px(g, '#d8d8e0', 6, 5, 12, 1);
    for (const x of [4, 17]) px(g, '#f8d838', x, 18, 3, 2);
  }
  // rasgo propio del comandante (los 2 comandantes extra de cada facción)
  if (look?.trait) {
    const t = look.trait;
    if (t === 'scar') { px(g, '#a03030', 15, 9, 1, 5); px(g, '#e8e8e8', 14, 11, 3, 1); }
    else if (t === 'beard') { px(g, sp.hair, 8, 14, 9, 4); px(g, sp.hair, 7, 12, 1, 3); px(g, sp.hair, 17, 12, 1, 3); px(g, sp.skin, 10, 14, 5, 1); px(g, OUT, 10, 14, 5, 1); }
    else if (t === 'stache') { px(g, sp.hair, 8, 13, 9, 1); px(g, sp.hair, 7, 14, 2, 1); px(g, sp.hair, 16, 14, 2, 1); }
    else if (t === 'patch') { px(g, OUT, 8, 9, 4, 4); px(g, OUT, 7, 8, 5, 1); px(g, OUT, 12, 8, 6, 1); }
    else if (t === 'freckles') { for (const [x, y] of [[8, 12], [10, 13], [14, 13], [16, 12], [9, 13], [15, 12]]) px(g, sp.skinD, x, y); }
    else if (t === 'long') { px(g, sp.hair, 5, 6, 2, 13); px(g, sp.hair, 17, 6, 2, 13); px(g, sp.hair, 7, 5, 10, 2); px(g, sp.hair, 8, 4, 8, 1); }
    else if (t === 'mohawk') { px(g, '#d83a20', 11, 0, 2, 5); px(g, '#d83a20', 10, 3, 4, 2); }
    else if (t === 'bandana') { px(g, F.light, 6, 5, 12, 2); px(g, OUT, 6, 4, 12, 1); px(g, OUT, 6, 7, 12, 1); px(g, F.dark, 17, 6, 3, 3); px(g, OUT, 20, 7, 1, 2); }
    else if (t === 'visor') { px(g, OUT, 7, 9, 10, 4); px(g, '#f8d838', 8, 10, 8, 2); px(g, '#fff8c0', 8, 10, 3, 1); }
  }
  // marco
  px(g, OUT, 0, 0, 24, 1); px(g, OUT, 0, 23, 24, 1); px(g, OUT, 0, 0, 1, 24); px(g, OUT, 23, 0, 1, 24);
  return c;
}
const cache = new Map();
/** Data URL del retrato (24x24); mostrar con image-rendering: pixelated. */
export function portraitURL(id, idx = 0) {
  const k = `${id}:${idx}`;
  if (!cache.has(k)) cache.set(k, draw(id, idx).toDataURL());
  return cache.get(k);
}
