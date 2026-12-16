import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, SIZES } from '../js/gen/mapgen.js';
import { createState } from '../js/core/state.js';

test('mapas aleatorios: deterministas por semilla, tamaño correcto y jugables', () => {
  for (const size of Object.keys(SIZES)) for (const players of [2, 3, 4]) for (let seed = 1; seed <= 25; seed++) {
    const m = generateMap({ seed, size, players });
    assert.deepEqual(m, generateMap({ seed, size, players }));
    assert.equal(m.rows.length, SIZES[size][1]);
    assert.equal(m.rows[0].length, SIZES[size][0]);
    const s = createState({ map: m, players: Array.from({ length: players }, () => ({ faction: 'ocre' })) });
    const hq = Object.entries(s.props).filter(([k, p]) => p.owner >= 0 && s.t[Math.floor(k / s.w)][k % s.w] === 'hq');
    assert.equal(hq.length, players, `cuarteles ${size}/${players}/${seed}`);
    // reparto justo: mismas propiedades por jugador
    const counts = Array.from({ length: players }, (_, p) => Object.values(s.props).filter((x) => x.owner === p).length);
    assert.ok(counts.every((c) => c === counts[0]), `reparto ${counts}`);
  }
});
