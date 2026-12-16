// Simulación IA vs IA en bloque: detecta bloqueos y mide el balance entre facciones.
// Uso: node tools/simulate.mjs [partidas=40] [nivel=normal]
import { createState } from '../js/core/state.js';
import { apply } from '../js/core/rules.js';
import { nextAction } from '../js/ai/ai.js';
import { generateMap } from '../js/gen/mapgen.js';
import { rng } from '../js/core/rng.js';
import { FACTION_IDS } from '../js/data/factions.js';

export function playMatch(seed, fa, fb, level = 'normal', { size = 'medium', fog = false, maxDays = 40 } = {}) {
  const map = generateMap({ seed, size, players: 2 });
  const s = createState({ map, players: [{ faction: fa, cmd: (seed ?? 0) % 3, ai: level }, { faction: fb, cmd: ((seed ?? 0) >> 1) % 3, ai: level }], fog, funds: 3000, rules: { maxDays } });
  const rnd = rng(seed ^ 0x9e3779b9);
  let guard = 0, memo = {};
  while (!s.winner && guard++ < 20000) {
    const a = nextAction(s, level, rnd, memo);
    try { apply(s, a); } catch (e) { return { error: `${e.message} ${JSON.stringify(a).slice(0, 120)}`, seed }; }
    if (a.type === 'end') memo = {};
  }
  return { winner: s.winner?.team ?? null, reason: s.winner?.reason ?? 'bloqueo', days: s.day, seed };
}

if (process.argv[1]?.endsWith('simulate.mjs')) {
  const n = Number(process.argv[2] ?? 40), level = process.argv[3] ?? 'normal';
  const wins = Object.fromEntries(FACTION_IDS.map((f) => [f, { w: 0, g: 0 }]));
  let draws = 0, errors = 0, days = 0;
  for (let i = 0; i < n; i++) {
    const a = FACTION_IDS[i % FACTION_IDS.length], b = FACTION_IDS[(i + 1 + Math.floor(i / FACTION_IDS.length)) % FACTION_IDS.length];
    if (a === b) continue;
    const r = playMatch(1000 + i, a, b, level);
    if (r.error) { errors++; console.log('ERROR', r); continue; }
    days += r.days;
    wins[a].g++; wins[b].g++;
    if (r.winner === 0) wins[a].w++; else if (r.winner === 1) wins[b].w++; else draws++;
  }
  console.log({ n, level, draws, errors, mediaDias: (days / n).toFixed(1) }, wins);
}
