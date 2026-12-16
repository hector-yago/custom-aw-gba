import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, addUnit } from '../js/core/state.js';
import { actionsLeft, destinations, apply, reach, damageHp, unitAt, targetsFrom, visibleSet, canSee, idx, endTurn } from '../js/core/rules.js';

const mk = (rows, own, units, extra = {}) => createState({
  map: { name: 't', rows, own, units },
  players: [{ faction: 'ocre' }, { faction: 'cobalto' }], funds: 10000, ...extra,
});

test('movimiento: coste de terreno y bloqueo por enemigos', () => {
  const s = mk(['.....', '.m...', '.....'], null, [{ t: 'tank', o: 0, x: 0, y: 0 }, { t: 'infantry', o: 1, x: 2, y: 0 }]);
  const tank = s.units[0];
  const r = reach(s, tank);
  assert.ok(!r.has(idx(s, 1, 1)), 'tanque no cruza montaña');
  assert.ok(r.has(idx(s, 0, 2)));
  const inf = s.units[1];
  assert.equal(reach(s, inf).get(idx(s, 1, 1)).cost, 3, 'la infantería llega a la montaña (1+2)');
});

test('combate: daño determinista, contraataque y artillería sin contra', () => {
  const s = mk(['....', '....'], null, [{ t: 'tank', o: 0, x: 0, y: 0 }, { t: 'infantry', o: 1, x: 1, y: 0 }, { t: 'artillery', o: 0, x: 0, y: 1 }]);
  const d = damageHp(s, s.units[0], s.units[1]);
  assert.ok(d >= 60 && d <= 80, `daño ${d}`);
  const ev = apply(s, { type: 'unit', id: 1, x: 0, y: 0, act: 'attack', target: 2 });
  const att = ev.find((e) => e.e === 'attack');
  assert.ok(att.dmg > 0 && att.counter >= 0);
  assert.equal(s.units.find((u) => u.id === 1).acted, true);
});

test('artillería: no dispara tras mover y rango 2-3', () => {
  const s = mk(['......'], null, [{ t: 'artillery', o: 0, x: 0, y: 0 }, { t: 'infantry', o: 1, x: 2, y: 0 }]);
  const a = s.units[0];
  assert.equal(targetsFrom(s, a, 0, 0).length, 1);
  assert.equal(targetsFrom(s, a, 1, 0).length, 0, 'moviendo no apunta');
});

test('captura: dos turnos con infantería sana y propiedad cambia de dueño', () => {
  const s = mk(['Hc..', '....'], ['1...', '....'], [{ t: 'infantry', o: 1, x: 1, y: 0 }, { t: 'infantry', o: 0, x: 3, y: 1 }]);
  apply(s, { type: 'end' }); // turno de jugador 1
  apply(s, { type: 'unit', id: 1, x: 1, y: 0, act: 'capture' });
  assert.equal(s.props[idx(s, 1, 0)].cap, 10, 'cobalto no tiene bonus de captura');
  apply(s, { type: 'end' }); apply(s, { type: 'end' });
  apply(s, { type: 'unit', id: 1, x: 1, y: 0, act: 'capture' });
  assert.equal(s.props[idx(s, 1, 0)].owner, 1);
});

test('capturar el cuartel enemigo elimina al jugador y da la victoria', () => {
  const s = mk(['H.H'], ['1.2'], [{ t: 'infantry', o: 0, x: 2, y: 0 }]);
  s.props[idx(s, 2, 0)].cap = 5;
  const ev = apply(s, { type: 'unit', id: 1, x: 2, y: 0, act: 'capture' });
  assert.ok(ev.some((e) => e.e === 'eliminated'));
  assert.equal(s.winner.team, 0);
});

test('producción: coste, ocupación y fondos', () => {
  const s = mk(['F..'], ['1..'], []);
  apply(s, { type: 'build', x: 0, y: 0, unit: 'tank' });
  assert.equal(s.players[0].funds, 10000 + 1000 - 7000);
  assert.throws(() => apply(s, { type: 'build', x: 0, y: 0, unit: 'tank' }), /ocupada/);
  assert.throws(() => apply(s, { type: 'build', x: 0, y: 0, unit: 'cruiser' }), /No se puede/);
});

test('niebla: bosque oculta, y se ve de cerca', () => {
  const s = mk(['.....f'], null, [{ t: 'recon', o: 0, x: 0, y: 0 }, { t: 'infantry', o: 1, x: 5, y: 0 }], { fog: true });
  const vis = visibleSet(s, 0);
  assert.equal(vis.has(5), true);
  assert.equal(canSee(s, 0, vis, s.units[1]), false, 'infantería en bosque oculta');
});

test('poder: medidor lleno activa efecto y termina al acabar el turno', () => {
  const s = mk(['F..', '...'], ['1..', '...'], [{ t: 'infantry', o: 0, x: 1, y: 0 }]);
  assert.throws(() => apply(s, { type: 'power' }));
  s.players[0].meter = 100;
  apply(s, { type: 'power' });
  assert.equal(s.players[0].powerOn, true);
  apply(s, { type: 'end' });
  assert.equal(s.players[0].powerOn, false);
});

test('límite de días decide por puntuación', () => {
  const s = mk(['H.H', '...'], ['1.2', '...'], [{ t: 'tank', o: 0, x: 1, y: 0 }, { t: 'infantry', o: 1, x: 1, y: 1 }], { rules: { maxDays: 2 } });
  for (let i = 0; i < 4 && !s.winner; i++) apply(s, { type: 'end' });
  assert.equal(s.winner.reason, 'days');
  assert.equal(s.winner.team, 0);
});

test('unir dos tropas iguales: suma vida, devuelve el exceso y consume la tropa', () => {
  const s = mk(['.....'], null, [{ t: 'infantry', o: 0, x: 0, y: 0, hp: 70 }, { t: 'infantry', o: 0, x: 1, y: 0, hp: 60 }, { t: 'tank', o: 0, x: 2, y: 0, hp: 50 }, { t: 'infantry', o: 1, x: 4, y: 0 }]);
  const [a, b, tank] = s.units;
  assert.ok(destinations(s, a, undefined, true).ok.has(idx(s, 1, 0)), 'la unión es un destino');
  assert.ok(!destinations(s, a, undefined, false).ok.has(idx(s, 1, 0)), 'sin unir, la casilla está ocupada');
  assert.ok(!destinations(s, a, undefined, true).ok.has(idx(s, 2, 0)), 'no se une a otro tipo');
  const f0 = s.players[0].funds;
  const ev = apply(s, { type: 'unit', id: a.id, x: 1, y: 0, act: 'join' });
  assert.equal(b.hp, 100); assert.equal(b.acted, true);
  assert.ok(!s.units.includes(a), 'la tropa que se une desaparece');
  assert.equal(ev.find((e) => e.e === 'join').refund, 300, '30 % de 1000');
  assert.equal(s.players[0].funds, f0 + ev.find((e) => e.e === 'join').refund);
  assert.throws(() => apply(s, { type: 'unit', id: tank.id, x: 1, y: 0, act: 'join' }), /Destino|unir/);
});

test('fin de turno automático: sin tropas por mover, sin poder ni compras posibles', () => {
  const s = mk(['F..'], '1..', [{ t: 'infantry', o: 0, x: 1, y: 0 }], { funds: 0 });
  assert.equal(actionsLeft(s, 0), true, 'hay una tropa sin mover');
  s.units[0].acted = true; s.players[0].funds = 0;
  assert.equal(actionsLeft(s, 0), false, 'sin fondos para producir');
  s.players[0].funds = 5000;
  assert.equal(actionsLeft(s, 0), true, 'con fondos y fábrica libre se puede producir');
  s.players[0].funds = 0; s.players[0].meter = 100;
  assert.equal(actionsLeft(s, 0), true, 'poder listo');
});

import { trainDestinations, rankOf, critChance, roll, resolveAttack } from '../js/core/rules.js';
import { ascii } from '../js/data/campaign-maps.js';

test('tren: viaja por la vía a otra estación propia libre; un enemigo sobre la vía la corta', () => {
  const map = ascii('t', { rows: ['e###g', '.....'], units: [] });
  const s = createState({ map, players: [{ faction: 'ocre' }, { faction: 'cobalto' }] });
  s.props[4].owner = 0; // la estación del otro extremo también es tuya
  const u = addUnit(s, 'infantry', 0, 0, 0);
  assert.deepEqual(trainDestinations(s, u).map((d) => [d.x, d.y, d.path.length]), [[4, 0, 5]]);
  const ev = apply(s, { type: 'unit', id: u.id, x: 0, y: 0, act: 'train', to: { x: 4, y: 0 } });
  assert.equal(ev[0].train, true); assert.deepEqual([u.x, u.y, u.acted], [4, 0, true]);
  const v = addUnit(s, 'infantry', 1, 2, 0); u.acted = false; // enemigo en la vía
  assert.equal(trainDestinations(s, u, 4, 0).length, 0); s.units = s.units.filter((q) => q !== v);
  s.props[4].owner = 1; assert.equal(trainDestinations(s, u, 4, 0).length, 0); // estación que ya no es tuya
});

test('experiencia y críticos: rangos, azar con semilla reproducible y xp al combatir', () => {
  const mk = () => { const map = ascii('c', { rows: ['....', '....'], units: [] }); return createState({ map, players: [{ faction: 'ocre' }, { faction: 'cobalto' }], seed: 7 }); };
  const a = mk(), b = mk();
  assert.deepEqual([roll(a), roll(a), roll(a)], [roll(b), roll(b), roll(b)]);
  const x = addUnit(a, 'tank', 0, 0, 0), y = addUnit(a, 'tank', 1, 1, 0);
  assert.equal(rankOf(x), 0); assert.equal(critChance(x), 0.04); x.xp = 40; assert.equal(rankOf(x), 3); assert.ok(Math.abs(critChance(x) - 0.22) < 1e-9);
  x.xp = 0; const ev = resolveAttack(a, x, y);
  assert.ok(x.xp >= 1 && y.xp >= 1 && ev.dmg > 0);
  let crits = 0; for (let i = 0; i < 400; i++) { const t = mk(), p = addUnit(t, 'tank', 0, 0, 0), q = addUnit(t, 'heavy', 1, 1, 0); t.rs = i + 1; p.xp = 40; if (resolveAttack(t, p, q).crit) crits++; }
  assert.ok(crits > 40 && crits < 140, `críticos de élite ≈22 %: ${crits}/400`);
});

import { maxRange, refreshSupply } from '../js/core/rules.js';
import { buildPrice, EFFECTS } from '../js/core/fx.js';

test('cartas cada 5 días: se ofrecen 3, se elige 1 y se aplica; inflación y gratis cambian el precio', () => {
  const map = ascii('f', { rows: ['xAc.', '....', '...y'], units: [I2(0, 1, 1), I2(1, 2, 1)] });
  const s = createState({ map, players: [{ faction: 'ocre' }, { faction: 'cobalto' }], funds: 5000, seed: 3 });
  assert.equal(s.players[0].offer, null); assert.equal(s.players[0].orders.length, 3);
  s.day = 4; endTurn(s); endTurn(s); // pasa al día 5: ofrece carta al jugador 0
  assert.equal(s.day, 5); assert.equal(s.players[0].offer.length, 3);
  assert.equal(actionsLeft(s, 0), true);
  const f0 = s.players[0].funds;
  const id = s.players[0].offer[1]; const ev = apply(s, { type: 'card', pick: 1 });
  assert.equal(ev[0].id, id); assert.equal(s.players[0].offer, null);
  assert.throws(() => apply(s, { type: 'card', pick: 0 }));
  // efectos de precio
  s.gfx = [{ id: 'inflacion', left: 1, owner: 0 }]; assert.equal(buildPrice(s, 0, 1000), 2000);
  s.gfx = []; s.players[0].fx = [{ id: 'gratis', left: 1, owner: 0 }]; assert.equal(buildPrice(s, 0, 7000), 0); assert.equal(buildPrice(s, 1, 7000), 7000);
  void f0;
});

test('órdenes: cuestan medidor, una por turno, y dan bonos temporales', () => {
  const map = ascii('o', { rows: ['xA..', '...y'], units: [I2(0, 1, 1), I2(1, 2, 1)] });
  const s = createState({ map, players: [{ faction: 'ocre' }, { faction: 'cobalto' }], seed: 5 });
  const pl = s.players[0], o = pl.orders[0];
  assert.throws(() => apply(s, { type: 'order', id: o }), /Medidor/);
  pl.meter = 50; apply(s, { type: 'order', id: o }); assert.equal(pl.meter, 20); assert.equal(pl.orderUsed, true);
  assert.throws(() => apply(s, { type: 'order', id: pl.orders[1] }));
  assert.ok(pl.fx.length > 0 || EFFECTS[o].instant);
});

test('suministro, lluvia (alcance), frente que cambia (carreteras y bosque quemado)', () => {
  const rows = ['x.......', '.......y'], map = ascii('s', { rows, units: [] });
  const s = createState({ map, players: [{ faction: 'ocre' }, { faction: 'cobalto' }] });
  const near = addUnit(s, 'infantry', 0, 2, 0), far = addUnit(s, 'infantry', 0, 5, 1);
  refreshSupply(s); assert.equal(near.sup, true); assert.equal(far.sup, false);

  const art = addUnit(s, 'artillery', 0, 0, 1); assert.equal(maxRange(s, art), 3); s.weather.kind = 'rain'; assert.equal(maxRange(s, art), 2);
  // bosque quemado
  const m2 = ascii('b', { rows: ['x.f.', '...y'], units: [] }); const t = createState({ map: m2, players: [{ faction: 'ocre' }, { faction: 'cobalto' }] });
  const a = addUnit(t, 'artillery', 0, 0, 1), d = addUnit(t, 'infantry', 1, 2, 0);
  assert.equal(resolveAttack(t, a, d).burn?.x, 2); assert.equal(t.t[0][2], 'plain');
});
function I2(o, x, y) { return { t: 'infantry', o, x, y }; }

import { buildOptions, factoryOrigin, skinOf } from '../js/core/rules.js';
import { FACTION_IDS, FACTIONS, unitName } from '../js/data/factions.js';

test('fábricas de origen: capturar una fábrica enemiga produce las tropas de su facción', () => {
  const map = ascii('o', { rows: ['xAF..', '...By'], units: [] });
  const s = createState({ map, players: [{ faction: 'ocre' }, { faction: 'plaga' }], funds: 9000 });
  assert.equal(factoryOrigin(s, 3, 1), 'plaga');
  const zombies = buildOptions(s, 1, 3, 1); // nadie puede mandar ahí si no es el dueño
  assert.equal(zombies.length, 7); // roster de la plaga en tierra (sin gunboat)
  assert.ok(zombies.every((o) => o.type !== 'fighter'));
  assert.equal(zombies.find((o) => o.type === 'infantry').price, 700); // -30 %
  // el jugador 0 captura la fábrica de la plaga
  s.props[1 * 5 + 3].owner = 0;
  const mine = buildOptions(s, 0, 3, 1);
  assert.equal(mine.find((o) => o.type === 'infantry').price, 700);
  s.current = 0; const ev = apply(s, { type: 'build', x: 3, y: 1, unit: 'infantry' });
  const u = s.units.find((q) => q.id === ev[0].id); assert.equal(u.skin, 'plaga'); assert.equal(u.owner, 0);
  assert.equal(unitName('infantry', skinOf(s, u)), 'Caminante');
  // una fábrica propia sigue dando el catálogo propio completo; una neutral cambia de facción al capturarla
  assert.ok(buildOptions(s, 0, 1, 0).some((o) => o.type === 'fighter'));
});

test('10 facciones con comandante, roster válido y nombres', () => {
  assert.equal(FACTION_IDS.length, 10);
  for (const f of FACTION_IDS) { const F = FACTIONS[f]; assert.ok(F.cmd.name && F.cmd.power.name && F.color, f); assert.ok(F.units?.includes('infantry') || !F.units, f); }
});
