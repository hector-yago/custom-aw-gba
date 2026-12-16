// Cada misión de campaña jugada por IA contra IA: detecta bloqueos y mapas descompensados. Uso: node tools/sim-campaign.mjs
import { MISSIONS, buildMission } from '../js/data/campaign.js';
import { createState } from '../js/core/state.js';
import { apply } from '../js/core/rules.js';
import { nextAction } from '../js/ai/ai.js';
import { rng } from '../js/core/rng.js';

for (const m of MISSIONS) {
  const res = [];
  for (let seed = 1; seed <= 4; seed++) {
    const s = createState({ map: buildMission(m), players: m.players.map((p) => ({ faction: p.faction, cmd: p.cmd, team: p.team, ai: 'normal' })), fog: m.fog, funds: 3000, rules: { maxDays: 40 }, weather: m.weather, seed });
    const rnd = rng(seed * 77); let memo = {}, guard = 0, joins = 0;
    while (!s.winner && guard++ < 30000) {
      const a = nextAction(s, 'normal', rnd, memo);
      if (a.act === 'join') joins++;
      try { apply(s, a); } catch (e) { res.push('ERROR ' + e.message); break; }
      if (a.type === 'end') memo = {};
    }
    res.push(`${s.winner ? 'J' + (s.winner.team + 1) : 'sin ganador'}@d${s.day}${joins ? ' u' + joins : ''}`);
  }
  console.log(m.id, m.name.padEnd(22), res.join(' | '));
}
