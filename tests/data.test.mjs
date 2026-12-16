import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, buildMission } from '../js/data/campaign.js';
import { SKIRMISH_MAPS, SHOP } from '../js/data/shop.js';
import { createState } from '../js/core/state.js';
import { generateMap } from '../js/gen/mapgen.js';
import { defaults, migrate, buy, hasCmd, exportJson, importJson } from '../js/store/save.js';
import { nextAction } from '../js/ai/ai.js';
import { apply } from '../js/core/rules.js';
import { rng } from '../js/core/rng.js';

test('todas las misiones cargan y la IA juega algunos turnos sin errores', () => {
  for (const m of MISSIONS) {
    const s = createState({ map: buildMission(m), players: m.players, fog: m.fog, funds: 3000, rules: m.rules });
    const r = rng(7);
    for (let i = 0; i < 300 && !s.winner; i++) {
      const a = nextAction(s, m.level, r, {});
      assert.doesNotThrow(() => apply(s, a), `${m.id} ${JSON.stringify(a).slice(0, 80)}`);
    }
  }
});
test('mapas de escaramuza válidos y con precio coherente', () => {
  for (const m of SKIRMISH_MAPS) assert.ok(generateMap({ seed: m.seed, size: m.size, sea: m.sea }).rows.length > 5);
  assert.ok(SHOP.every((i) => i.price > 0));
});
test('guardado: migración, compra y exportar/importar', () => {
  const p = migrate({ coins: 5 });
  assert.equal(p.coins, 5); assert.ok(p.unlocked.cmds.includes('ocre'));
  const item = SHOP.find((i) => i.id === 'cmd-verde');
  assert.equal(buy(p, item), 'monedas');
  p.coins = 1000;
  assert.equal(buy(p, item), 'ok'); assert.equal(p.coins, 400); assert.equal(buy(p, item), 'ya');
  assert.deepEqual(importJson(exportJson(p)).unlocked, p.unlocked);
  assert.throws(() => importJson('{"x":1}'));
  assert.deepEqual(defaults().game, null);
});
test('comandantes extra: 20 en la tienda, se compran aparte y los guardados antiguos migran', () => {
  const xs = SHOP.filter((i) => i.kind === 'xcmd');
  assert.equal(xs.length, 20);
  const old = migrate({ v: 1, coins: 5000, unlocked: { cmds: ['ocre', 'cobalto', 'verde'], maps: [], palettes: ['base'], music: ['marcha'] } });
  assert.deepEqual(old.unlocked.xcmds, []); assert.ok(old.unlocked.cmds.includes('verde'));
  assert.ok(hasCmd(old, 'ocre', 0)); assert.ok(!hasCmd(old, 'ocre', 1)); assert.ok(!hasCmd(old, 'marfil', 0));
  const it = xs.find((i) => i.ref === 'ocre:1');
  assert.equal(buy(old, it), 'ok'); assert.ok(hasCmd(old, 'ocre', 1)); assert.ok(!hasCmd(old, 'ocre', 2)); assert.equal(buy(old, it), 'ya');
  assert.ok(!hasCmd(old, 'verde', 1));
});
