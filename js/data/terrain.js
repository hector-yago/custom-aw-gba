// Terreno. Coste de movimiento por tipo de desplazamiento; null = intransitable. def = estrellas de defensa.
export const MOVE_TYPES = ['foot', 'tread', 'wheel', 'air', 'sea'];

export const TERRAIN = {
  plain:    { name: 'Llanura',  def: 1, cost: { foot: 1, tread: 1, wheel: 2, air: 1, sea: null } },
  forest:   { name: 'Bosque',   def: 2, cost: { foot: 1, tread: 2, wheel: 3, air: 1, sea: null }, hides: true },
  mountain: { name: 'Montaña',  def: 4, cost: { foot: 2, tread: null, wheel: null, air: 1, sea: null } },
  river:    { name: 'Río',      def: 0, cost: { foot: null, tread: null, wheel: null, air: 1, sea: null } },
  sea:      { name: 'Mar',      def: 0, cost: { foot: null, tread: null, wheel: null, air: 1, sea: 1 } },
  road:     { name: 'Carretera', def: 0, cost: { foot: 1, tread: 1, wheel: 1, air: 1, sea: null } },
  rail:     { name: 'Vía férrea', def: 0, cost: { foot: 1, tread: 1, wheel: 1, air: 1, sea: null } },
  station:  { name: 'Estación', def: 2, cost: { foot: 1, tread: 1, wheel: 1, air: 1, sea: null }, prop: true },
  city:     { name: 'Ciudad',   def: 3, cost: { foot: 1, tread: 1, wheel: 1, air: 1, sea: null }, prop: true },
  factory:  { name: 'Fábrica',  def: 3, cost: { foot: 1, tread: 1, wheel: 1, air: 1, sea: null }, prop: true, builds: 'land' },
  hq:       { name: 'Cuartel',  def: 4, cost: { foot: 1, tread: 1, wheel: 1, air: 1, sea: null }, prop: true },
  port:     { name: 'Puerto',   def: 3, cost: { foot: 1, tread: 1, wheel: 1, air: 1, sea: 1 }, prop: true, builds: 'sea' },
};

// Carácter → terreno (mapas ASCII). Mayúsculas = propiedad; el dígito que sigue en la capa de dueños asigna equipo.
export const CHARS = { '.': 'plain', f: 'forest', m: 'mountain', r: 'river', '~': 'sea', '=': 'road', '#': 'rail', S: 'station', c: 'city', F: 'factory', H: 'hq', P: 'port' };
export const CHAR_OF = Object.fromEntries(Object.entries(CHARS).map(([k, v]) => [v, k]));
export const INCOME_PER_PROP = 1000;
