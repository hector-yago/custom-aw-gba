// IA por puntuación de acciones. nextAction() devuelve UNA acción; quien llama la aplica y vuelve a pedir (así se anima).
import { UNITS, UNIT_IDS, baseDamage, canHit } from '../data/units.js';
import { TERRAIN } from '../data/terrain.js';
import { METER_MAX } from '../data/factions.js';
import { ORDER_COST, buildPrice } from '../core/fx.js';
import { buildOptions, destinations, targetsFrom, damageHp, visibleSet, canSee, isEnemy, idx, dist, terrainAt, propAt, canCaptureHere, unitAt, canJoin, trainDestinations } from '../core/rules.js';

export const LEVELS = {
  easy:   { cautious: 0.4, noise: 600, power: false, fog: true,  maxBuild: 2, aggression: 0.8 },
  normal: { cautious: 1.0, noise: 120, power: true,  fog: true,  maxBuild: 4, aggression: 1.0 },
  hard:   { cautious: 1.2, noise: 0,   power: true,  fog: false, maxBuild: 9, aggression: 1.15 },
};
const cost = (t) => UNITS[t].cost;

function context(s, level) {
  const L = LEVELS[level] ?? LEVELS.normal;
  const p = s.current;
  const vis = L.fog ? visibleSet(s, p) : null;
  const seeFn = (e) => !vis || canSee(s, p, vis, e);
  const enemies = s.units.filter((u) => isEnemy(s, p, u.owner) && seeFn(u));
  return { L, p, vis, seeFn, enemies };
}

const simulateTargets = (s, u, x, y, seeFn) => targetsFrom(s, u, x, y, seeFn);

function attackScore(s, u, dest, e, L) {
  const ox = u.x, oy = u.y;
  u.x = dest.x; u.y = dest.y;
  const d1 = damageHp(s, u, e);
  let counter = 0;
  const ehp = e.hp - d1;
  if (ehp > 0 && !UNITS[e.type].indirect && canHit(e.type, u.type) && dist(u, e) === 1) {
    const hpBefore = e.hp;
    e.hp = ehp;
    counter = damageHp(s, e, u);
    e.hp = hpBefore;
  }
  u.x = ox; u.y = oy;
  let v = cost(e.type) * d1 / 100 * L.aggression - cost(u.type) * counter / 100 * L.cautious;
  if (d1 >= e.hp) v += cost(e.type) * 0.25;
  v += TERRAIN[s.t[dest.y][dest.x]].def * 40;
  return v;
}

function dangerAt(s, u, x, y, enemies, L) {
  let d = 0;
  for (const e of enemies) {
    const def = UNITS[e.type];
    const reachD = def.indirect ? def.mv + def.range[1] : def.mv + 1;
    if (Math.abs(e.x - x) + Math.abs(e.y - y) <= reachD) {
      const b = baseDamage(e.type, u.type);
      if (b) d += b / 100 * (e.hp / 100) * cost(u.type) * 0.25;
    }
  }
  return d * L.cautious;
}

function goalsFor(s, u, p, enemies) {
  const goals = [];
  if (UNITS[u.type].capture) {
    for (const [k, pr] of Object.entries(s.props)) {
      if (pr.owner === p || (pr.owner >= 0 && !isEnemy(s, p, pr.owner))) continue;
      const x = k % s.w, y = Math.floor(k / s.w);
      if (UNITS[u.type].move === 'foot' && unitAt(s, x, y)?.owner === p && unitAt(s, x, y) !== u) continue;
      goals.push({ x, y, w: s.t[y][x] === 'hq' ? 1.5 : 1 });
    }
  }
  if (!UNITS[u.type].capture || !goals.length) {
    for (const e of enemies) goals.push({ x: e.x, y: e.y, w: 1 });
    for (const [k, pr] of Object.entries(s.props)) {
      if (pr.owner >= 0 && isEnemy(s, p, pr.owner)) goals.push({ x: k % s.w, y: Math.floor(k / s.w), w: s.t[Math.floor(k / s.w)][k % s.w] === 'hq' ? 1.3 : 0.8 });
    }
  }
  return goals;
}

function nearestGoalDist(goals, x, y) {
  let best = 99;
  for (const g of goals) best = Math.min(best, (Math.abs(g.x - x) + Math.abs(g.y - y)) / g.w);
  return best;
}

function bestUnitAction(s, ctx, rnd) {
  const { L, p, enemies, seeFn } = ctx;
  let best = null;
  for (const u of s.units) {
    if (u.owner !== p || u.acted) continue;
    const goals = goalsFor(s, u, p, enemies);
    const { ok } = destinations(s, u, seeFn, u.hp <= 50);
    const standing = propAt(s, u.x, u.y);
    const capturing = standing && standing.cap < 20 && canCaptureHere(s, u, u.x, u.y);
    for (const [k] of ok) {
      const x = k % s.w, y = Math.floor(k / s.w);
      const occ = unitAt(s, x, y);
      if (occ && occ !== u) {
        // Unir: dos tropas iguales muy heridas se funden en una (solo si no sobra casi nada y no se pierde valor).
        if (canJoin(u, occ) && u.hp + occ.hp <= 110) {
          const sc = 700 + (100 - u.hp) * 4 + (propAt(s, x, y)?.owner === p ? 150 : 0);
          if (!best || sc > best.sc) best = { sc, a: { type: 'unit', id: u.id, x, y, act: 'join', seen: seeFn } };
        }
        continue;
      }
      const dest = { x, y };
      const noise = (rnd() - 0.5) * 2 * L.noise;
      // atacar
      const tg = simulateTargets(s, u, x, y, seeFn);
      for (const e of tg) {
        const sc = attackScore(s, u, dest, e, L) + noise;
        if (!best || sc > best.sc) best = { sc, a: { type: 'unit', id: u.id, x, y, act: 'attack', target: e.id, seen: seeFn } };
      }
      // capturar
      if (canCaptureHere(s, u, x, y)) {
        const pr = propAt(s, x, y);
        const hq = s.t[y][x] === 'hq';
        const sc = 2500 + (hq ? 9000 : 0) + (pr.cap < 20 ? 3000 : 0) + (UNITS[u.type].capture ? 0 : -9999) + noise;
        if (!best || sc > best.sc) best = { sc, a: { type: 'unit', id: u.id, x, y, act: 'capture', seen: seeFn } };
      }
      // tren: desde una estación propia, saltar a la estación conectada que más acerque al objetivo
      if (!capturing && TERRAIN[s.t[y][x]].prop && s.t[y][x] === 'station') {
        for (const d of trainDestinations(s, u, x, y)) {
          const sc = -nearestGoalDist(goals, d.x, d.y) * 100 + TERRAIN[s.t[d.y][d.x]].def * 25 - dangerAt(s, u, d.x, d.y, enemies, L) - 400 + noise * 0.3;
          if (!best || sc > best.sc) best = { sc, a: { type: 'unit', id: u.id, x, y, act: 'train', to: { x: d.x, y: d.y }, seen: seeFn }, passive: true };
        }
      }
      // moverse / esperar
      if (!(capturing && (x !== u.x || y !== u.y))) {
        const dn = nearestGoalDist(goals, x, y);
        const stay = x === u.x && y === u.y;
        let sc = -dn * 100 + TERRAIN[s.t[y][x]].def * 25 - dangerAt(s, u, x, y, enemies, L) - 400 + noise * 0.3;
        if (UNITS[u.type].indirect) sc += enemies.some((e) => Math.abs(e.x - x) + Math.abs(e.y - y) <= 1) ? -1500 : 0;
        if (stay) sc -= 5;
        if (u.hp < 40 && propAt(s, x, y)?.owner === p) sc += 800; // retirarse a reparar
        if (!best || sc > best.sc) best = { sc, a: { type: 'unit', id: u.id, x, y, act: 'wait', seen: seeFn }, passive: true };
      }
    }
  }
  return best;
}

function chooseBuild(s, ctx, rnd) {
  const { L, p, enemies } = ctx;
  const pl = s.players[p];
  if ((ctx.builtThisTurn ?? 0) >= L.maxBuild) return null;
  const slots = Object.entries(s.props)
    .filter(([k, pr]) => pr.owner === p && TERRAIN[s.t[Math.floor(k / s.w)][k % s.w]].builds && !unitAt(s, k % s.w, Math.floor(k / s.w)))
    .map(([k]) => ({ x: k % s.w, y: Math.floor(k / s.w), kind: TERRAIN[s.t[Math.floor(k / s.w)][k % s.w]].builds }));
  if (!slots.length) return null;
  const mine = s.units.filter((u) => u.owner === p);
  const capturers = mine.filter((u) => UNITS[u.type].capture).length;
  const free = Object.values(s.props).filter((pr) => pr.owner !== p).length;
  const known = enemies.length ? enemies : s.units.filter((u) => isEnemy(s, p, u.owner));
  let best = null;
  for (const slot of rnd.shuffle(slots)) {
    for (const opt of buildOptions(s, p, slot.x, slot.y)) {
      const t = opt.type, d = { ...UNITS[t], cost: Math.max(500, opt.price) };
      if (opt.price > pl.funds) continue;
      if (slot.kind === 'sea' && !known.some((e) => UNITS[e.type].layer === 'sea') && rnd() < 0.8) continue;
      let sc = 0;
      for (const e of known) sc += (baseDamage(t, e.type) ?? 0) * cost(e.type) / 100 - (baseDamage(e.type, t) ?? 0) * UNITS[t].cost / 400;
      sc = sc / Math.max(1, known.length) / d.cost * 1000 + rnd() * 250 * (1 + L.noise / 200);
      if (d.capture && capturers < Math.max(2, free * 0.7)) sc += 900;
      if (t === 'infantry' && capturers < 2) sc += 1500;
      if (d.cost > pl.funds * 0.9 && L.noise > 0) sc -= 150;
      if (!best || sc > best.sc) best = { sc, a: { type: 'build', x: slot.x, y: slot.y, unit: t } };
    }
  }
  return best?.a ?? null;
}

/** Siguiente acción para s.current o {type:'end'}. `memo` guarda contadores del turno. */
export function nextAction(s, level = 'normal', rnd = Math.random, memo = {}) {
  const ctx = context(s, level);
  const pl = s.players[s.current];
  if (ctx.L.power && pl.meter >= METER_MAX && !pl.powerOn && s.units.some((u) => u.owner === s.current && u.hp > 30)) return { type: 'power' };
  if (pl.offer) return { type: 'card', pick: Math.floor(rnd() * pl.offer.length) };
  if (ctx.L.power && !pl.orderUsed && pl.meter >= ORDER_COST + 50 && !pl.powerOn) { const o = ['carga', 'parapeto', 'marcha', 'auxilio', 'racion'].find((id) => pl.orders?.includes(id)); if (o) return { type: 'order', id: o }; }
  const act = bestUnitAction(s, ctx, rnd);
  if (act) return act.a;
  ctx.builtThisTurn = memo.built ?? 0;
  const b = chooseBuild(s, ctx, Object.assign(rnd, { shuffle: rnd.shuffle ?? ((a) => a.sort(() => rnd() - 0.5)) }));
  if (b) { memo.built = (memo.built ?? 0) + 1; return b; }
  return { type: 'end' };
}
