// Calificación de misión (S/A/B/C). Pura: sin DOM ni reloj ni azar. Fórmula en docs/reglas.md.
export const RANK_ORDER = ['C', 'B', 'A', 'S'];
export const RANK_MIN = { S: 90, A: 75, B: 55, C: 0 };
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Cuenta una baja (para el rango): suma al dueño de la tropa caída. */
export function tallyLoss(s, owner) { ((s.tally ??= {})[owner] ??= { lost: 0 }).lost++; }

export const rankFor = (score) => RANK_ORDER.slice().reverse().find((r) => score >= RANK_MIN[r]);
export const betterRank = (a, b) => (RANK_ORDER.indexOf(a) >= RANK_ORDER.indexOf(b) ? a : b);

/**
 * input: { days, par, limit, lost, killed, props, totalProps }
 *  - Rapidez (40): hasta `par` días, todo; baja en lineal hasta 0 en `limit`. Sin límite de días (limit<=par) cuenta completa.
 *  - Bajas propias (30): 30 − 3 por tropa perdida (mín. 0).
 *  - Destrucción (20): 2 por tropa enemiga destruida (máx. 20).
 *  - Propiedades (10): proporción de propiedades del mapa que acabas teniendo.
 */
export function missionScore({ days, par, limit, lost, killed, props, totalProps }) {
  const speed = limit > par ? 40 * clamp01((limit - days) / (limit - par)) : 40;
  const survival = Math.max(0, 30 - 3 * lost);
  const destruction = Math.min(20, 2 * killed);
  const economy = totalProps > 0 ? 10 * clamp01(props / totalProps) : 10;
  const parts = { speed: Math.round(speed), survival, destruction, economy: Math.round(economy) };
  const score = parts.speed + parts.survival + parts.destruction + parts.economy;
  return { parts, score, rank: rankFor(score) };
}

/** Estadísticas de la partida acabada para el jugador humano 0 (campaña). */
export function missionStats(s, mission) {
  const me = s.players[0], tally = s.tally ?? {};
  const lost = tally[0]?.lost ?? 0;
  const killed = s.players.filter((p) => p.team !== me.team).reduce((a, p) => a + (tally[p.id]?.lost ?? 0), 0);
  const limit = mission.rules?.maxDays ?? mission.rules?.surviveDays ?? 0;
  const par = mission.rules?.surviveDays ? limit : Math.ceil(limit * 0.5);
  const totalProps = Object.keys(s.props).length, props = Object.values(s.props).filter((p) => p.owner === 0).length;
  return { days: s.day, par, limit, lost, killed, props, totalProps };
}

/** Rango medio de la campaña a partir de las puntuaciones guardadas. */
export function averageRank(ranks, ids) {
  const sc = ids.map((id) => ranks[id]?.score).filter((x) => x != null);
  if (!sc.length) return null;
  const avg = Math.round(sc.reduce((a, b) => a + b, 0) / sc.length);
  return { score: avg, rank: rankFor(avg) };
}
