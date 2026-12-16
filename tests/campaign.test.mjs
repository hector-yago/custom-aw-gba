import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, buildMission } from '../js/data/campaign.js';
import { createState } from '../js/core/state.js';
import { TERRAIN } from '../js/data/terrain.js';
import { UNITS } from '../js/data/units.js';

const players = (m) => m.players.map((p) => ({ faction: p.faction, team: p.team }));

test('cada misión: mapa válido, tropas en casillas transitables y sin solaparse', () => {
  for (const m of MISSIONS) {
    const map = buildMission(m), s = createState({ map, players: players(m), weather: m.weather });
    const seen = new Set();
    for (const u of s.units) {
      assert.ok(TERRAIN[s.t[u.y][u.x]].cost[UNITS[u.type].move] != null, `${m.id}: ${u.type} en ${u.x},${u.y} (${s.t[u.y][u.x]})`);
      assert.ok(!seen.has(u.x + ',' + u.y), `${m.id}: dos tropas en ${u.x},${u.y}`);
      seen.add(u.x + ',' + u.y);
    }
    assert.equal(map.hqs.filter(Boolean).length, m.players.length, `${m.id}: un cuartel por jugador`);
    for (let i = 0; i < m.players.length; i++) assert.ok(s.units.some((u) => u.owner === i), `${m.id}: jugador ${i} sin tropas`);
  }
});

test('cada misión: los cuarteles se alcanzan a pie y el reparto de propiedades es parejo', () => {
  for (const m of MISSIONS) {
    const s = createState({ map: buildMission(m), players: players(m) });
    const map = buildMission(m), start = map.hqs[0];
    const ok = (x, y) => TERRAIN[s.t[y]?.[x]]?.cost.foot != null;
    const vis = new Set([start.x + ',' + start.y]), q = [[start.x, start.y]];
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (ok(x + dx, y + dy) && !vis.has(k)) { vis.add(k); q.push([x + dx, y + dy]); } } }
    for (const h of map.hqs) assert.ok(vis.has(h.x + ',' + h.y), `${m.id}: cuartel ${h.x},${h.y} inalcanzable a pie`);
    const count = (o) => Object.values(s.props).filter((p) => p.owner === o).length;
    if (m.players.length === 2) assert.equal(count(0), count(1), `${m.id}: propiedades iniciales`);
    if (m.id !== 'm1') assert.ok(Object.entries(s.props).some(([k, p]) => p.owner === 0 && s.t[Math.floor(k / s.w)][k % s.w] === 'factory'), `${m.id}: debe haber fábrica propia`);
  }
});

test('cada misión declara un comandante por jugador y los diálogos nombran al correcto', async () => {
  const { FACTIONS } = await import('../js/data/factions.js');
  const names = new Set(MISSIONS.flatMap((m) => m.players.map((p) => `${p.faction}:${p.cmd}`)));
  assert.ok(names.size >= 20, `variedad de comandantes: ${names.size}`);
  for (const m of MISSIONS) {
    const cmds = m.players.map((p) => { assert.ok(Number.isInteger(p.cmd), `${m.id}: falta cmd`); const c = FACTIONS[p.faction].cmds[p.cmd]; assert.ok(c, `${m.id}: cmd inexistente`); return c.name; });
    for (const l of m.intro) {
      const known = Object.values(FACTIONS).some((F) => F.cmds.some((c) => c.name === l.who));
      assert.ok(known, `${m.id}: «${l.who}» no es un comandante`);
      assert.ok(cmds.includes(l.who), `${m.id}: «${l.who}» habla pero no participa (${cmds.join(', ')})`);
    }
  }
  for (let i = 1; i < MISSIONS.length; i++) assert.notDeepEqual(MISSIONS[i].players.map((p) => p.cmd + p.faction), MISSIONS[i - 1].players.map((p) => p.cmd + p.faction));
});

test('rango de misión: fórmula, umbrales y mejor rango', async () => {
  const { missionScore, rankFor, betterRank, averageRank } = await import('../js/core/rank.js');
  const base = { days: 5, par: 10, limit: 20, lost: 0, killed: 10, props: 5, totalProps: 5 };
  assert.deepEqual(missionScore(base), { parts: { speed: 40, survival: 30, destruction: 20, economy: 10 }, score: 100, rank: 'S' });
  assert.equal(missionScore({ ...base, days: 15 }).parts.speed, 20);
  assert.equal(missionScore({ ...base, days: 20 }).parts.speed, 0);
  assert.equal(missionScore({ ...base, lost: 20 }).parts.survival, 0);
  assert.equal(missionScore({ ...base, limit: 0, par: 0 }).parts.speed, 40);
  assert.deepEqual(['S', 'A', 'B', 'C'].map((r) => rankFor({ S: 90, A: 75, B: 55, C: 0 }[r])), ['S', 'A', 'B', 'C']);
  assert.equal(rankFor(89), 'A'); assert.equal(rankFor(54), 'C');
  assert.equal(betterRank('B', 'A'), 'A'); assert.equal(betterRank('C', 'C'), 'C');
  assert.deepEqual(averageRank({ m1: { score: 100 }, m2: { score: 60 } }, ['m1', 'm2', 'm3']), { score: 80, rank: 'A' });
  assert.equal(averageRank({}, ['m1']), null);
});
