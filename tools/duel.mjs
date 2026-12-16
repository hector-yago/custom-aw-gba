// Duelo de una facción contra todas las demás (ambos asientos): node tools/duel.mjs cromo [partidas por rival=6]
import { playMatch } from './simulate.mjs';
import { FACTION_IDS } from '../js/data/factions.js';
const f = process.argv[2], n = Number(process.argv[3] ?? 6); let w = 0, g = 0; const row = {};
for (const o of FACTION_IDS) { if (o === f) continue; let k = 0; for (let i = 0; i < n; i++) { const a = i % 2 ? o : f, b = i % 2 ? f : o; const r = playMatch(5000 + i * 31, a, b); g++; const win = r.winner === (i % 2 ? 1 : 0); if (win) { w++; k++; } } row[o] = `${k}/${n}`; }
console.log(f, `${w}/${g}`, JSON.stringify(row));
