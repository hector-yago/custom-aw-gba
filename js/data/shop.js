import { EXTRA_CMDS } from './commanders.js';
// Tienda: se paga con monedas ganadas jugando (sin dinero real). Todo lo «base» ya viene desbloqueado.
export const SKIRMISH_MAPS = [
  { id: 'sk-llanura', name: 'Llanura abierta', size: 'small', seed: 101, sea: false, price: 0 },
  { id: 'sk-valle', name: 'Valle del Zorzal', size: 'medium', seed: 202, sea: false, price: 0 },
  { id: 'sk-bahia', name: 'Bahía Quieta', size: 'medium', seed: 3, sea: true, price: 0 },
  { id: 'sk-cumbres', name: 'Cumbres Rotas', size: 'medium', seed: 414, sea: false, price: 300 },
  { id: 'sk-archipielago', name: 'Archipiélago', size: 'large', seed: 11, sea: true, price: 500 },
  { id: 'sk-gran-llanura', name: 'La Gran Llanura', size: 'large', seed: 606, sea: false, price: 600 },
  { id: 'sk-fiordo', name: 'Fiordo Helado', size: 'large', seed: 707, sea: true, price: 800 },
];
export const SHOP = [
  { id: 'cmd-verde', kind: 'cmd', ref: 'verde', name: 'Tomás', desc: 'Desbloquea Alas Verdes (con sus 3 comandantes) en escaramuza y aleatorio.', price: 600 },
  { id: 'cmd-marfil', kind: 'cmd', ref: 'marfil', name: 'Lía', desc: 'Desbloquea Flota Marfil en escaramuza y aleatorio.', price: 900 },
  { id: 'cmd-plaga', kind: 'cmd', ref: 'plaga', name: 'Lázaro', desc: 'Plaga Gris (no muertos): tropas baratas que se regeneran. También se desbloquea al vencerla en la campaña.', price: 1200 },
  { id: 'cmd-enjambre', kind: 'cmd', ref: 'enjambre', name: 'Xylo', desc: 'Enjambre Violeta (alienígenas): dominan el aire. También se desbloquea al vencerlo en la campaña.', price: 1400 },
  { id: 'cmd-horda', kind: 'cmd', ref: 'horda', name: 'Grok', desc: 'Horda Escarlata (orcos): fuerza bruta barata. También se desbloquea al vencerla en la campaña.', price: 1200 },
  { id: 'cmd-cromo', kind: 'cmd', ref: 'cromo', name: 'Nexo', desc: 'Legión Cromo (máquinas): defensa total, tropas caras. También se desbloquea al vencerla en la campaña.', price: 1600 },
  { id: 'cmd-corsarios', kind: 'cmd', ref: 'corsarios', name: 'Ismael', desc: 'Corsarios Negros (piratas): botín por captura y mar. También se desbloquea al vencerlos en la campaña.', price: 1300 },
  { id: 'cmd-silfides', kind: 'cmd', ref: 'silfides', name: 'Elara', desc: 'Guardia Sílfide (elfos): infantería ágil y resistente. También se desbloquea al vencerla en la campaña.', price: 1300 },
  // Comandantes extra (2 por facción), a la venta por separado: ref = 'facción:índice'.
  ...Object.entries(EXTRA_CMDS).flatMap(([f, list]) => list.map((c, k) => ({ id: `xcmd-${f}-${k + 1}`, kind: 'xcmd', ref: `${f}:${k + 1}`, name: c.name, desc: `${c.title}: ${c.style}.`, price: k === 0 ? 400 : 600 }))),
  ...SKIRMISH_MAPS.filter((m) => m.price).map((m) => ({ id: m.id, kind: 'map', ref: m.id, name: m.name, desc: `Mapa ${m.size === 'large' ? 'grande' : 'mediano'}${m.sea ? ' con mar' : ''}.`, price: m.price })),
  { id: 'pal-neon', kind: 'palette', ref: 'neon', name: 'Paleta Neón', desc: 'Colores de equipo vivos.', price: 250 },
  { id: 'pal-noche', kind: 'palette', ref: 'noche', name: 'Paleta Noche', desc: 'Tonos oscuros y apagados.', price: 250 },
  { id: 'mus-alba', kind: 'music', ref: 'alba', name: 'Banda sonora: Alba', desc: 'Tema de batalla alegre y rápido.', price: 350 },
  { id: 'mus-asalto', kind: 'music', ref: 'asalto', name: 'Banda sonora: Asalto', desc: 'Tema de combate intenso y rápido.', price: 450 },
  { id: 'mus-bruma', kind: 'music', ref: 'bruma', name: 'Banda sonora: Bruma', desc: 'Tema tenso y misterioso.', price: 350 },
];
export const START_UNLOCKS = { cmds: ['ocre', 'cobalto'], xcmds: [], maps: SKIRMISH_MAPS.filter((m) => !m.price).map((m) => m.id), palettes: ['base'], music: ['marcha'] };
export const PALETTES = {
  base: null,
  neon: { ocre: '#ffb000', cobalto: '#2f8bff', verde: '#2bff6a', marfil: '#fff6e0' },
  noche: { ocre: '#9a6a28', cobalto: '#2a4f93', verde: '#2d7a3a', marfil: '#9d988a' },
};
