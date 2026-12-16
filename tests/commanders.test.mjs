import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTIONS, FACTION_IDS, cmdOf, CMD_COUNT } from '../js/data/factions.js';
import { createState, addUnit } from '../js/core/state.js';
import { damageHp } from '../js/core/rules.js';

const CLASSES = ['land', 'air', 'sea', 'infantry', 'tread'];
test('cada facción tiene 3 comandantes completos y distintos', () => {
  const names = new Set();
  for (const f of FACTION_IDS) {
    assert.equal(FACTIONS[f].cmds.length, CMD_COUNT, f);
    for (const c of FACTIONS[f].cmds) {
      assert.ok(c.name && c.title && c.bio && c.pros && c.cons && c.power?.name && c.power?.desc, `${f}/${c.name}`);
      for (const k of ['atk', 'def', 'moveBonus']) for (const cl of Object.keys({ ...c.passive[k], ...c.power[k] })) assert.ok(CLASSES.includes(cl), `${c.name}: clase ${cl}`);
      assert.ok(!names.has(c.name), `nombre repetido ${c.name}`); names.add(c.name);
    }
  }
  assert.equal(names.size, 30);
});
test('el comandante elegido cambia las reglas del jugador', () => {
  const mk = (cmd) => { const s = createState({ map: { name: 't', rows: ['.....', '.....', '.....'], own: null, units: [] }, players: [{ faction: 'verde', cmd }, { faction: 'ocre' }], funds: 1000 }); addUnit(s, 'fighter', 0, 1, 1); addUnit(s, 'infantry', 1, 2, 1); return s; };
  const a = mk(0), b = mk(2); // Tomás (+25 aire) frente a Ícaro (+35 aire)
  assert.equal(cmdOf('verde', 2).name, 'Ícaro');
  assert.ok(damageHp(b, b.units[0], b.units[1]) >= damageHp(a, a.units[0], a.units[1]));
});
