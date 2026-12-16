// Efectos temporales: cartas de evento (cada 5 días) y órdenes de comandante (cuestan medidor de poder).
// Puro y determinista. `mod` suma porcentajes por clase de tropa (land|air|sea|infantry|tread): atk, def, moveBonus.
export const ORDER_COST = 30;
export const CARD_EVERY = 5;

export const EFFECTS = {
  // --- cartas (se eligen a ciegas cada 5 días) ---
  suministros: { kind: 'card', name: 'Cofre de guerra', icon: '💰', desc: 'Recibes 4000 ₡ al instante.', instant: true },
  gratis: { kind: 'card', name: 'Producción gratuita', icon: '🏭', desc: 'Todo lo que fabriques este turno y el siguiente de tu rival sale gratis.', turns: 1, scope: 'self' },
  inflacion: { kind: 'card', name: 'Inflación', icon: '📈', desc: 'Durante 1 día todos los precios de fabricación se duplican (también los del rival).', turns: 1, scope: 'all' },
  marea: { kind: 'card', name: 'Marea viva', icon: '🌊', desc: 'Tu flota: +30 % de ataque y +1 de movimiento durante 3 turnos.', turns: 3, scope: 'self', mod: { atk: { sea: 30 }, moveBonus: { sea: 1 } } },
  tiempo: { kind: 'card', name: 'Cambio de tiempo', icon: '🌦', desc: 'El clima cambia al azar para todos.', instant: true },
  intendencia: { kind: 'card', name: 'Intendencia', icon: '🩹', desc: 'Todas tus tropas recuperan 30 de vida.', instant: true },
  moral: { kind: 'card', name: 'Moral alta', icon: '🎺', desc: '+20 % de ataque a todas tus tropas durante 2 turnos.', turns: 2, scope: 'self', mod: { atk: { land: 20, air: 20, sea: 20 } } },
  satelite: { kind: 'card', name: 'Satélite espía', icon: '🛰', desc: 'Ves todo el mapa (sin niebla) durante 2 turnos.', turns: 2, scope: 'self', vision: true },
  reservas: { kind: 'card', name: 'Reservas', icon: '🪖', desc: 'Dos fusileros aparecen junto a tu cuartel.', instant: true },
  blindaje: { kind: 'card', name: 'Blindaje de campaña', icon: '🛡', desc: '+25 % de defensa a todas tus tropas durante 2 turnos.', turns: 2, scope: 'self', mod: { def: { land: 25, air: 25, sea: 25 } } },
  // --- órdenes (una por turno; cada turno se ofrecen 3 de estas 6) ---
  marcha: { kind: 'order', name: 'Marcha forzada', icon: '👢', desc: '+1 de movimiento a todas tus tropas este turno.', turns: 1, scope: 'self', mod: { moveBonus: { land: 1, air: 1, sea: 1 } } },
  parapeto: { kind: 'order', name: 'Parapeto', icon: '🧱', desc: '+25 % de defensa hasta tu próximo turno.', turns: 1, scope: 'self', mod: { def: { land: 25, air: 25, sea: 25 } } },
  carga: { kind: 'order', name: 'Carga', icon: '⚔', desc: '+20 % de ataque este turno.', turns: 1, scope: 'self', mod: { atk: { land: 20, air: 20, sea: 20 } } },
  racion: { kind: 'order', name: 'Racionamiento', icon: '🥫', desc: 'Obtienes 2000 ₡ al instante.', instant: true },
  auxilio: { kind: 'order', name: 'Auxilio médico', icon: '⛑', desc: 'Todas tus tropas recuperan 20 de vida.', instant: true },
  vigia: { kind: 'order', name: 'Vigía', icon: '🔭', desc: 'Ves todo el mapa este turno.', turns: 1, scope: 'self', vision: true },
};
export const CARD_IDS = Object.keys(EFFECTS).filter((k) => EFFECTS[k].kind === 'card');
export const ORDER_IDS = Object.keys(EFFECTS).filter((k) => EFFECTS[k].kind === 'order');

/** Efectos activos que afectan a `owner`: los suyos y los globales. */
export const activeFx = (s, owner) => [...(s.players[owner]?.fx ?? []), ...(s.gfx ?? [])];
export const fxModSum = (s, owner, key, classes) => {
  let v = 0;
  for (const f of activeFx(s, owner)) for (const c of classes) v += EFFECTS[f.id]?.mod?.[key]?.[c] ?? 0;
  return v;
};
export const fxVision = (s, owner) => activeFx(s, owner).some((f) => EFFECTS[f.id]?.vision);
/** Precio de fabricación: base x multiplicadores de efectos (gratis = 0, inflación = x2). */
export function buildPrice(s, owner, base) {
  let price = base;
  for (const f of activeFx(s, owner)) { if (f.id === 'gratis' && f.owner === owner) return 0; if (f.id === 'inflacion') price *= 2; }
  return price;
}
/** Elige n elementos distintos con un generador () => [0,1). */
export function pickN(list, n, rnd) {
  const a = [...list]; const out = [];
  while (out.length < n && a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]);
  return out;
}
