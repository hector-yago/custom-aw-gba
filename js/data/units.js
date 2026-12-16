// Tropas propias. dmg[atacante][defensor] = daño base en % (matriz propia, no copiada de ningún juego).
// move: tipo de desplazamiento; mv: puntos; vis: visión; range [min,max]; indirect: no mueve y dispara.
export const UNITS = {
  infantry:  { name: 'Fusilero',    cost: 1000,  mv: 3, move: 'foot',  vis: 2, range: [1, 1], capture: true,  layer: 'land', build: 'land',  desc: 'Barato; captura propiedades.' },
  bazooka:   { name: 'Lanzacohetes', cost: 3000, mv: 2, move: 'foot',  vis: 2, range: [1, 1], capture: true,  layer: 'land', build: 'land',  desc: 'Lento pero letal contra blindados.' },
  recon:     { name: 'Explorador',  cost: 4000,  mv: 8, move: 'wheel', vis: 6, range: [1, 1], layer: 'land', build: 'land', desc: 'Muy rápido y gran visión; frágil.' },
  tank:      { name: 'Tanque',      cost: 7000,  mv: 6, move: 'tread', vis: 3, range: [1, 1], layer: 'land', build: 'land', desc: 'Equilibrado.' },
  heavy:     { name: 'Acorazado',   cost: 13000, mv: 5, move: 'tread', vis: 2, range: [1, 1], layer: 'land', build: 'land', desc: 'Casi inmune al suelo; lento y caro.' },
  artillery: { name: 'Mortero',     cost: 6000,  mv: 5, move: 'tread', vis: 2, range: [2, 3], indirect: true, layer: 'land', build: 'land', desc: 'Dispara de lejos; no tras mover.' },
  aa:        { name: 'Antiaéreo',   cost: 8000,  mv: 6, move: 'tread', vis: 3, range: [1, 1], layer: 'land', build: 'land', desc: 'Barre aviones y helicópteros.' },
  copter:    { name: 'Helicóptero', cost: 9000,  mv: 6, move: 'air',   vis: 4, range: [1, 1], layer: 'air',  build: 'land', desc: 'Vuela; fuerte contra tierra ligera.' },
  fighter:   { name: 'Caza',        cost: 18000, mv: 9, move: 'air',   vis: 5, range: [1, 1], layer: 'air',  build: 'land', desc: 'Domina el aire.' },
  bomber:    { name: 'Bombardero',  cost: 20000, mv: 7, move: 'air',   vis: 3, range: [1, 1], layer: 'air',  build: 'land', desc: 'Destruye tierra y mar; indefenso en el aire.' },
  gunboat:   { name: 'Lancha',      cost: 7000,  mv: 7, move: 'sea',   vis: 4, range: [1, 1], layer: 'sea',  build: 'sea',  desc: 'Barca rápida de costa.' },
  cruiser:   { name: 'Crucero',     cost: 16000, mv: 6, move: 'sea',   vis: 5, range: [1, 1], layer: 'sea',  build: 'sea',  desc: 'Anti-aéreo y anti-naval.' },
};
export const UNIT_IDS = Object.keys(UNITS);

const D = (o) => o;
export const DMG = {
  infantry:  D({ infantry: 55, bazooka: 45, recon: 12, tank: 5, heavy: 1, artillery: 15, aa: 5, copter: 8, gunboat: 1, cruiser: 1 }),
  bazooka:   D({ infantry: 65, bazooka: 55, recon: 85, tank: 55, heavy: 25, artillery: 70, aa: 65, gunboat: 15, cruiser: 10 }),
  recon:     D({ infantry: 70, bazooka: 55, recon: 35, tank: 6, heavy: 1, artillery: 45, aa: 4, copter: 10, gunboat: 1, cruiser: 1 }),
  tank:      D({ infantry: 75, bazooka: 70, recon: 85, tank: 55, heavy: 15, artillery: 70, aa: 65, gunboat: 12, cruiser: 6 }),
  heavy:     D({ infantry: 105, bazooka: 95, recon: 105, tank: 75, heavy: 55, artillery: 105, aa: 85, gunboat: 22, cruiser: 12 }),
  artillery: D({ infantry: 90, bazooka: 85, recon: 80, tank: 70, heavy: 45, artillery: 75, aa: 75, gunboat: 55, cruiser: 40 }),
  aa:        D({ infantry: 45, bazooka: 40, recon: 60, tank: 8, heavy: 3, artillery: 45, aa: 40, copter: 110, fighter: 70, bomber: 90 }),
  copter:    D({ infantry: 75, bazooka: 70, recon: 60, tank: 45, heavy: 12, artillery: 55, aa: 8, copter: 60, gunboat: 25, cruiser: 5 }),
  fighter:   D({ copter: 100, fighter: 55, bomber: 110 }),
  bomber:    D({ infantry: 110, bazooka: 105, recon: 105, tank: 95, heavy: 60, artillery: 105, aa: 50, gunboat: 95, cruiser: 80 }),
  gunboat:   D({ infantry: 40, bazooka: 35, recon: 40, tank: 25, heavy: 8, artillery: 40, aa: 30, copter: 20, gunboat: 55, cruiser: 12 }),
  cruiser:   D({ infantry: 30, bazooka: 28, recon: 35, tank: 20, heavy: 8, artillery: 35, aa: 25, copter: 85, fighter: 65, bomber: 80, gunboat: 90, cruiser: 50 }),
};

export const baseDamage = (att, def) => DMG[att]?.[def] ?? null;
export const canHit = (att, def) => baseDamage(att, def) != null;
export const isDirect = (t) => !UNITS[t].indirect;
