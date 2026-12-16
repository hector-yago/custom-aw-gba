// Reglas puras: movimiento, combate, captura, producción, niebla, victoria y turnos.
import { TERRAIN, INCOME_PER_PROP } from '../data/terrain.js';
import { UNITS, baseDamage, canHit } from '../data/units.js';
import { FACTIONS, METER_MAX, rosterOf, skinMod, skinCost, cmdOf as cmdOfFaction } from '../data/factions.js';
import { addUnit } from './state.js';
import { weatherMove, weatherSlow, visWithWeather, advanceWeather, weatherAtk, weatherRange, canBurn, pickWeather } from './weather.js';
import { EFFECTS, CARD_IDS, ORDER_IDS, ORDER_COST, CARD_EVERY, fxModSum, fxVision, buildPrice, pickN } from './fx.js';
import { tallyLoss } from './rank.js';

export const idx = (s, x, y) => y * s.w + x;
export const inb = (s, x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h;
export const unitAt = (s, x, y) => s.units.find((u) => u.x === x && u.y === y) ?? null;
export const unitById = (s, id) => s.units.find((u) => u.id === id) ?? null;
export const terrainAt = (s, x, y) => TERRAIN[s.t[y][x]];
export const propAt = (s, x, y) => s.props[idx(s, x, y)] ?? null;
/** Facción de origen de una tropa (decide nombre, aspecto y mejoras propias). */
export const skinOf = (s, u) => u.skin ?? s.players[u.owner].faction;
/** Facción de una fábrica o puerto: la que lo construyó; una capturada sigue produciendo sus tropas. */
export const factoryOrigin = (s, x, y) => propAt(s, x, y)?.origin ?? s.players[propAt(s, x, y)?.owner ?? s.current]?.faction;
/** Qué puede producir el jugador p en esa casilla y a qué precio: [{type, price}]. */
export function buildOptions(s, p, x, y) {
  const ter = terrainAt(s, x, y), pr = propAt(s, x, y);
  if (!pr || pr.owner !== p || !ter.builds) return [];
  const origin = factoryOrigin(s, x, y), allowed = s.rules.allowed?.[p];
  return rosterOf(origin).filter((t) => UNITS[t].build === ter.builds && (!allowed || allowed.includes(t)))
    .map((t) => ({ type: t, price: buildPrice(s, p, Math.round(UNITS[t].cost * skinCost(origin) / 100) * 100) }));
}
export const hpDisplay = (u) => Math.ceil(u.hp / 10);
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const isEnemy = (s, a, b) => s.players[a].team !== s.players[b].team;
const NB = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function classesOf(type) {
  const u = UNITS[type];
  const c = [u.layer];
  if (u.move === 'foot') c.push('infantry');
  if (u.move === 'tread') c.push('tread');
  return c;
}
const cmdOf = (s, p) => cmdOfFaction(s.players[p].faction, s.players[p].cmd);
function sumMod(s, owner, type, key) {
  const cmd = cmdOf(s, owner);
  const pl = s.players[owner];
  let v = 0;
  for (const c of classesOf(type)) {
    v += cmd.passive[key]?.[c] ?? 0;
    if (pl.powerOn) v += cmd.power[key]?.[c] ?? 0;
  }
  return v + fxModSum(s, owner, key, classesOf(type));
}
export const moveBonus = (s, u) => sumMod(s, u.owner, u.type, 'moveBonus');
export const movePoints = (s, u) => Math.max(1, UNITS[u.type].mv + moveBonus(s, u) + weatherMove(s, UNITS[u.type].move));
export const captureRate = (s, u) => Math.ceil(u.hp / 10 * (cmdOf(s, u.owner).passive.capture ?? 1));

// ---------- Niebla ----------
export function visibleSet(s, player) {
  const vis = new Set();
  if (!s.fog || fxVision(s, player)) {
    for (let i = 0; i < s.w * s.h; i++) vis.add(i);
    return vis;
  }
  const team = s.players[player].team;
  const add = (cx, cy, r) => {
    for (let y = Math.max(0, cy - r); y <= Math.min(s.h - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(s.w - 1, cx + r); x++)
        if (Math.abs(x - cx) + Math.abs(y - cy) <= r) vis.add(idx(s, x, y));
  };
  for (const u of s.units) if (s.players[u.owner].team === team) add(u.x, u.y, visWithWeather(s, UNITS[u.type].vis + (s.t[u.y][u.x] === 'mountain' ? 2 : 0)));
  for (const [k, p] of Object.entries(s.props)) if (p.owner >= 0 && s.players[p.owner].team === team) add(k % s.w, Math.floor(k / s.w), visWithWeather(s, 2));
  return vis;
}
/** Tropas enemigas que el jugador ve (bosque oculta salvo adyacente a algo propio). */
export function canSee(s, player, vis, u) {
  if (u.owner === player || !isEnemy(s, player, u.owner)) return true;
  if (!vis.has(idx(s, u.x, u.y))) return false;
  if (!s.fog || !terrainAt(s, u.x, u.y).hides || UNITS[u.type].layer === 'air') return true;
  const team = s.players[player].team;
  return s.units.some((m) => s.players[m.owner].team === team && dist(m, u) <= 1) ||
    Object.entries(s.props).some(([k, p]) => p.owner >= 0 && s.players[p.owner].team === team && dist({ x: k % s.w, y: Math.floor(k / s.w) }, u) <= 1);
}

// ---------- Movimiento ----------
/** Casillas alcanzables: Map idx → {cost, prev}. `seen`(u) decide qué enemigos bloquean; por defecto todos. */
export function reach(s, u, seen = () => true) {
  const mt = UNITS[u.type].move;
  const mp = movePoints(s, u);
  const best = new Map([[idx(s, u.x, u.y), { cost: 0, prev: -1 }]]);
  const open = [[0, u.x, u.y]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = open.shift();
    if (c > best.get(idx(s, x, y)).cost) continue;
    for (const [dx, dy] of NB) {
      const nx = x + dx, ny = y + dy;
      if (!inb(s, nx, ny)) continue;
      const base = TERRAIN[s.t[ny][nx]].cost[mt];
      if (base == null) continue;
      const step = base + weatherSlow(s, mt, s.t[ny][nx]);
      const occ = unitAt(s, nx, ny);
      if (occ && occ.owner !== u.owner && isEnemy(s, u.owner, occ.owner) && seen(occ)) continue;
      const nc = c + step;
      if (nc > mp) continue;
      const k = idx(s, nx, ny);
      if (!best.has(k) || nc < best.get(k).cost) {
        best.set(k, { cost: nc, prev: idx(s, x, y) });
        open.push([nc, nx, ny]);
      }
    }
  }
  return best;
}
/** Destinos válidos (acabar el movimiento): sin otra tropa encima (salvo la propia). */
/** ¿Puede `u` unirse a `t`? Misma tropa y dueño, y `t` herida (la vida sobrante se devuelve en fondos). */
export const canJoin = (u, t) => !!t && t !== u && t.owner === u.owner && t.type === u.type && t.hp < 100;
/** join = incluir las casillas con una tropa propia igual y herida (para la acción Unir). */
export function destinations(s, u, seen, join = false) {
  const r = reach(s, u, seen);
  const out = new Map();
  for (const [k, v] of r) {
    const x = k % s.w, y = Math.floor(k / s.w);
    const occ = unitAt(s, x, y);
    if (occ && occ !== u) { if (join && canJoin(u, occ)) out.set(k, { ...v, join: true }); continue; }
    out.set(k, v);
  }
  return { all: r, ok: out };
}
/** Tren: una tropa de tierra sobre una estación propia puede viajar por la vía a otra estación propia libre conectada (gasta su acción). */
export function trainDestinations(s, u, x = u.x, y = u.y) {
  if (UNITS[u.type].layer !== 'land' || s.t[y]?.[x] !== 'station' || propAt(s, x, y)?.owner !== u.owner) return [];
  const prev = new Map([[idx(s, x, y), -1]]), q = [[x, y]], out = [];
  while (q.length) {
    const [cx, cy] = q.shift();
    for (const [dx, dy] of NB) {
      const nx = cx + dx, ny = cy + dy, id = s.t[ny]?.[nx], k = idx(s, nx, ny);
      if (!inb(s, nx, ny) || (id !== 'rail' && id !== 'station') || prev.has(k)) continue;
      const o = unitAt(s, nx, ny);
      if (o && o !== u && isEnemy(s, u.owner, o.owner)) continue; // un enemigo sobre la vía la corta
      prev.set(k, idx(s, cx, cy)); q.push([nx, ny]);
      if (id === 'station' && propAt(s, nx, ny)?.owner === u.owner && !o) {
        const path = []; for (let c = k; c !== -1; c = prev.get(c)) path.unshift({ x: c % s.w, y: Math.floor(c / s.w) });
        out.push({ x: nx, y: ny, path });
      }
    }
  }
  return out;
}
export function pathTo(s, reachMap, x, y) {
  const path = [];
  let k = idx(s, x, y);
  while (k !== -1 && reachMap.has(k)) {
    path.unshift({ x: k % s.w, y: Math.floor(k / s.w) });
    k = reachMap.get(k).prev;
  }
  return path;
}

// ---------- Experiencia y críticos ----------
// La experiencia (xp) sube al atacar y defender; cada rango da +5 % de ataque y defensa y más probabilidad de golpe crítico (x1,5).
export const RANKS = [{ name: 'Recluta', xp: 0 }, { name: 'Curtido', xp: 8 }, { name: 'Veterano', xp: 20 }, { name: 'Élite', xp: 40 }];
export const rankOf = (u) => { const x = u.xp ?? 0; return x >= 40 ? 3 : x >= 20 ? 2 : x >= 8 ? 1 : 0; };
export const critChance = (u) => 0.04 + 0.06 * rankOf(u);
/** Azar con semilla guardada en el estado (reproducible y serializable): mulberry32. */
export function roll(s) {
  let a = (s.rs = ((s.rs ?? 1) + 0x6D2B79F5) >>> 0), t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------- Combate ----------
export function damageHp(s, att, def, atX = att.x, atY = att.y, defTerrainOverride) {
  const base = baseDamage(att.type, def.type);
  if (base == null) return 0;
  const atkMod = 1 + (sumMod(s, att.owner, att.type, 'atk') + 5 * rankOf(att) + weatherAtk(s, classesOf(att.type)) + (att.sup === false ? -15 : 0) + skinMod(skinOf(s, att), 'atk')) / 100;
  const defMod = 1 + (sumMod(s, def.owner, def.type, 'def') + 5 * rankOf(def) + skinMod(skinOf(s, def), 'def')) / 100;
  const stars = UNITS[def.type].layer === 'air' ? 0 : (defTerrainOverride ?? TERRAIN[s.t[def.y][def.x]].def);
  const v = base * atkMod * (att.hp / 100) * (1 - 0.1 * stars * (def.hp / 100)) / defMod;
  return Math.max(base > 0 ? 1 : 0, Math.min(def.hp, Math.round(v)));
}
/** Casillas que una tropa puede amenazar: alcance de movimiento + rango de tiro. Las de tiro indirecto, solo desde su casilla. */
/** Alcance máximo de tiro (la lluvia y la bruma acortan la artillería). */
export const maxRange = (s, u) => { const d = UNITS[u.type]; return d.indirect ? Math.max(d.range[0], d.range[1] + weatherRange(s)) : d.range[1]; };
export function threatTiles(s, u, seen) {
  const d = UNITS[u.type], out = new Set(), R = maxRange(s, u);
  const from = d.indirect ? [[u.x, u.y]] : [...reach(s, u, seen).keys()].map((k) => [k % s.w, Math.floor(k / s.w)]).filter(([x, y]) => { const o = unitAt(s, x, y); return !o || o === u; });
  for (const [ox, oy] of from) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const n = Math.abs(dx) + Math.abs(dy), x = ox + dx, y = oy + dy;
    if (n >= d.range[0] && n <= R && x >= 0 && y >= 0 && x < s.w && y < s.h) out.add(idx(s, x, y));
  }
  return out;
}
/** ¿Le queda algo por hacer al jugador en su turno? (mover tropas, producir con fondos suficientes o activar el poder). */
export function actionsLeft(s, p) {
  const pl = s.players[p];
  if (s.units.some((u) => u.owner === p && !u.acted)) return true;
  if (pl.meter >= METER_MAX && !pl.powerOn) return true;
  if (pl.offer) return true;
  for (const [k, pr] of Object.entries(s.props)) {
    if (pr.owner !== p) continue;
    const x = k % s.w, y = Math.floor(k / s.w);
    if (!TERRAIN[s.t[y][x]].builds || unitAt(s, x, y)) continue;
    if (buildOptions(s, p, x, y).some((o) => o.price <= pl.funds)) return true;
  }
  return false;
}
export function targetsFrom(s, u, x, y, canSeeFn = () => true) {
  const d = UNITS[u.type];
  if (d.indirect && (x !== u.x || y !== u.y)) return [];
  return s.units.filter((e) => isEnemy(s, u.owner, e.owner) && canHit(u.type, e.type) && canSeeFn(e) &&
    Math.abs(e.x - x) + Math.abs(e.y - y) >= d.range[0] && Math.abs(e.x - x) + Math.abs(e.y - y) <= maxRange(s, u));
}
const gainMeter = (s, p, v) => { const pl = s.players[p]; if (!pl.powerOn) pl.meter = Math.min(METER_MAX, pl.meter + v); };
/** Resuelve un ataque (y contraataque). Devuelve el evento. */
export function resolveAttack(s, att, def) {
  const ev = { e: 'attack', att: att.id, def: def.id, dmg: 0, counter: 0, killed: [] };
  const before = [rankOf(att), rankOf(def)];
  let d1 = damageHp(s, att, def);
  if (d1 > 0 && roll(s) < critChance(att)) { d1 = Math.min(def.hp, Math.round(d1 * 1.5)); ev.crit = true; }
  def.hp -= d1;
  ev.dmg = d1;
  if (canBurn(s) && s.t[def.y][def.x] === 'forest' && d1 >= 30 && (UNITS[att.type].indirect || att.type === 'bomber')) { s.t[def.y][def.x] = 'plain'; ev.burn = { x: def.x, y: def.y }; }
  att.xp = (att.xp ?? 0) + 1 + Math.floor(d1 / 10) + (def.hp <= 0 ? 3 : 0);
  const val = (u, hp) => UNITS[u.type].cost * hp / 100;
  gainMeter(s, att.owner, val(def, d1) / 200);
  gainMeter(s, def.owner, val(def, d1) / 100);
  if (def.hp <= 0) ev.killed.push(def.id);
  else if (!UNITS[def.type].indirect && canHit(def.type, att.type) && Math.abs(def.x - att.x) + Math.abs(def.y - att.y) === 1) {
    let d2 = damageHp(s, def, att);
    if (d2 > 0 && roll(s) < critChance(def)) { d2 = Math.min(att.hp, Math.round(d2 * 1.5)); ev.counterCrit = true; }
    att.hp -= d2;
    ev.counter = d2;
    def.xp = (def.xp ?? 0) + 1 + Math.floor(d2 / 10) + (att.hp <= 0 ? 3 : 0);
    gainMeter(s, def.owner, val(att, d2) / 200);
    gainMeter(s, att.owner, val(att, d2) / 100);
    if (att.hp <= 0) ev.killed.push(att.id);
  }
  const ups = [];
  if (!ev.killed.includes(att.id) && rankOf(att) > before[0]) ups.push({ id: att.id, rank: rankOf(att) });
  if (!ev.killed.includes(def.id) && rankOf(def) > before[1]) ups.push({ id: def.id, rank: rankOf(def) });
  if (ups.length) ev.rank = ups;
  for (const id of ev.killed) removeUnit(s, id);
  return ev;
}
function removeUnit(s, id) {
  const i = s.units.findIndex((u) => u.id === id);
  if (i >= 0) { tallyLoss(s, s.units[i].owner); s.units.splice(i, 1); }
}

// ---------- Acciones ----------
export const canAct = (s, u) => u.owner === s.current && !u.acted && !s.winner;
export function canCaptureHere(s, u, x, y) {
  if (!UNITS[u.type].capture) return false;
  const p = propAt(s, x, y);
  return !!p && (p.owner < 0 || isEnemy(s, u.owner, p.owner));
}

/** Aplica una acción y devuelve eventos. Lanza Error si no es legal. */
export function apply(s, a) {
  if (s.winner) throw new Error('Partida terminada');
  const ev = [];
  if (a.type === 'end') { endTurn(s, ev); return ev; }
  if (a.type === 'power') {
    const pl = s.players[s.current];
    if (pl.meter < METER_MAX || pl.powerOn) throw new Error('Poder no listo');
    pl.meter = 0; pl.powerOn = true;
    const pw = cmdOf(s, s.current).power;
    if (pw.funds) pl.funds += pw.funds;
    if (pw.heal) for (const u of s.units) if (u.owner === s.current) for (const c of classesOf(u.type)) if (pw.heal[c]) { u.hp = Math.min(100, u.hp + pw.heal[c]); break; }
    ev.push({ e: 'power', player: s.current });
    return ev;
  }
  if (a.type === 'card') {
    const pl = s.players[s.current];
    if (!pl.offer || !(a.pick >= 0 && a.pick < pl.offer.length)) throw new Error('No hay carta que elegir');
    const options = pl.offer, id = options[a.pick]; pl.offer = null;
    ev.push({ e: 'card', player: s.current, id, options, pick: a.pick });
    useEffect(s, s.current, id, ev);
    return ev;
  }
  if (a.type === 'order') {
    const pl = s.players[s.current];
    if (!pl.orders?.includes(a.id) || pl.orderUsed) throw new Error('Orden no disponible');
    if (pl.meter < ORDER_COST) throw new Error('Medidor insuficiente');
    if (!pl.powerOn) pl.meter -= ORDER_COST; // con el poder activo el medidor está a 0 y no recarga: la orden sale gratis
    pl.orderUsed = true;
    ev.push({ e: 'order', player: s.current, id: a.id });
    useEffect(s, s.current, a.id, ev);
    return ev;
  }
  if (a.type === 'build') {
    const pr = propAt(s, a.x, a.y);
    const def = UNITS[a.unit];
    const ter = terrainAt(s, a.x, a.y);
    const pl = s.players[s.current];
    if (!pr || pr.owner !== s.current || !ter.builds || def?.build !== ter.builds) throw new Error('No se puede producir aquí');
    const opt = buildOptions(s, s.current, a.x, a.y).find((o) => o.type === a.unit);
    if (!opt) throw new Error('Tropa no disponible en esta fábrica');
    if (unitAt(s, a.x, a.y)) throw new Error('Casilla ocupada');
    const price = opt.price;
    if (pl.funds < price) throw new Error('Fondos insuficientes');
    if (a.unit && s.rules.allowed && !s.rules.allowed[s.current]?.includes(a.unit)) throw new Error('Tropa no disponible');
    pl.funds -= price;
    const u = addUnit(s, a.unit, s.current, a.x, a.y, 100, factoryOrigin(s, a.x, a.y));
    u.moved = true; u.acted = true;
    ev.push({ e: 'build', id: u.id });
    return ev;
  }
  if (a.type === 'unit') {
    const u = unitById(s, a.id);
    if (!u || !canAct(s, u)) throw new Error('Tropa no disponible');
    const { all, ok } = destinations(s, u, a.seen, a.act === 'join');
    const dk = idx(s, a.x, a.y);
    if (!ok.has(dk)) throw new Error('Destino no alcanzable');
    const joinTo = a.act === 'join' ? unitAt(s, a.x, a.y) : null;
    if (a.act === 'join' && !canJoin(u, joinTo)) throw new Error('No se pueden unir');
    const path = pathTo(s, all, a.x, a.y);
    // Emboscada: una tropa oculta en el camino detiene el avance.
    let stop = path.length;
    for (let i = 1; i < path.length; i++) {
      const o = unitAt(s, path[i].x, path[i].y);
      if (o && o !== u && isEnemy(s, u.owner, o.owner)) { stop = i; break; }
    }
    const ambushed = stop < path.length;
    const fin = path[stop - 1];
    const origin = idx(s, u.x, u.y);
    if (path.length > 1) {
      if (s.props[origin]) s.props[origin].cap = 20;
      ev.push({ e: 'move', id: u.id, path: path.slice(0, stop) });
      u.x = fin.x; u.y = fin.y; u.moved = true;
    }
    if (ambushed) { u.acted = true; ev.push({ e: 'ambush', id: u.id }); return ev; }
    if (a.act === 'join') {
      const total = joinTo.hp + u.hp, excess = Math.max(0, total - 100), refund = Math.round(UNITS[u.type].cost * excess / 100);
      joinTo.xp = Math.round(((joinTo.xp ?? 0) * joinTo.hp + (u.xp ?? 0) * u.hp) / total); joinTo.hp = Math.min(100, total); joinTo.acted = true; joinTo.moved = true; s.players[u.owner].funds += refund;
      s.units = s.units.filter((q) => q !== u);
      ev.push({ e: 'join', id: u.id, into: joinTo.id, hp: joinTo.hp, refund });
      return ev;
    }
    if (a.act === 'train') {
      const d = trainDestinations(s, u).find((q) => q.x === a.to?.x && q.y === a.to?.y);
      if (!d) throw new Error('Destino de tren no válido');
      const o = idx(s, u.x, u.y); if (s.props[o]) s.props[o].cap = 20;
      ev.push({ e: 'move', id: u.id, path: d.path, train: true });
      u.x = d.x; u.y = d.y; u.moved = true; u.acted = true;
      return ev;
    }
    if (a.act === 'attack') {
      const tgt = unitById(s, a.target);
      if (!tgt || !targetsFrom(s, u, u.x, u.y).includes(tgt)) throw new Error('Objetivo no válido');
      ev.push(resolveAttack(s, u, tgt));
    } else if (a.act === 'capture') {
      if (!canCaptureHere(s, u, u.x, u.y)) throw new Error('No se puede capturar');
      const p = propAt(s, u.x, u.y);
      p.cap -= captureRate(s, u);
      ev.push({ e: 'capture', id: u.id, left: Math.max(0, p.cap) });
      if (p.cap <= 0) {
        const prev = p.owner;
        p.owner = u.owner; p.cap = 20; p.origin ??= s.players[u.owner].faction;
        const loot = cmdOf(s, u.owner).passive.loot ?? 0; if (loot && prev >= -1) { s.players[u.owner].funds += loot; ev.push({ e: 'loot', player: u.owner, amount: loot, x: u.x, y: u.y }); }
        ev.push({ e: 'captured', x: u.x, y: u.y, owner: u.owner, prev, hq: s.t[u.y][u.x] === 'hq' });
        const rep = repairRoads(s, u.x, u.y); if (rep.length) ev.push({ e: 'terrain', tiles: rep, why: 'repair' });
        refreshSupply(s);
        if (s.t[u.y][u.x] === 'hq' && prev >= 0 && s.rules.hq) eliminate(s, prev, ev);
      }
    }
    u.acted = true;
    checkWin(s, ev);
    return ev;
  }
  throw new Error('Acción desconocida');
}

// ---------- Efectos, suministro y terreno cambiante ----------
/** Aplica una carta u orden: instantánea o temporal (propia o global). */
export function useEffect(s, p, id, ev) {
  const fx = EFFECTS[id], pl = s.players[p], rnd = () => roll(s);
  if (!fx) throw new Error('Efecto desconocido');
  if (fx.instant) {
    if (id === 'suministros') pl.funds += 4000;
    else if (id === 'racion') pl.funds += 2000;
    else if (id === 'intendencia' || id === 'auxilio') { const n = id === 'intendencia' ? 30 : 20; for (const u of s.units) if (u.owner === p) u.hp = Math.min(100, u.hp + n); }
    else if (id === 'tiempo') { let k; do k = pickWeather(rnd); while (k === s.weather.kind); s.weather.kind = k; ev.push({ e: 'weather', kind: k }); }
    else if (id === 'reservas') {
      const hq = Object.entries(s.props).find(([k, pr]) => pr.owner === p && s.t[Math.floor(k / s.w)][k % s.w] === 'hq')?.[0];
      if (hq != null) {
        const sx = hq % s.w, sy = Math.floor(hq / s.w), seen = new Set([+hq]), q = [[sx, sy]]; let n = 0;
        while (q.length && n < 2) { const [x, y] = q.shift(); if (!unitAt(s, x, y) && TERRAIN[s.t[y][x]].cost.foot != null) { addUnit(s, 'infantry', p, x, y); n++; }
          for (const [dx, dy] of NB) { const nx = x + dx, ny = y + dy, k = ny * s.w + nx; if (inb(s, nx, ny) && !seen.has(k) && TERRAIN[s.t[ny][nx]].cost.foot != null) { seen.add(k); q.push([nx, ny]); } } }
      }
    }
  } else if (fx.scope === 'all') (s.gfx ??= []).push({ id, left: fx.turns, owner: p });
  else (pl.fx ??= []).push({ id, left: fx.turns, owner: p });
  refreshSupply(s);
}
const LINE = new Set(['road', 'rail', 'station', 'city', 'factory', 'hq', 'port']);
/** Marca cada tropa terrestre con u.sup: ¿está dentro de la red de suministro de su equipo? (propiedades a 3 casillas y vías conectadas a 2). */
export function refreshSupply(s) {
  const byTeam = new Map();
  for (const team of new Set(s.players.map((p) => p.team))) {
    const set = new Set(), line = new Set(), q = [];
    const mark = (cx, cy, r) => { for (let y = Math.max(0, cy - r); y <= Math.min(s.h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(s.w - 1, cx + r); x++) if (Math.abs(x - cx) + Math.abs(y - cy) <= r) set.add(y * s.w + x); };
    for (const [k, pr] of Object.entries(s.props)) if (pr.owner >= 0 && s.players[pr.owner].team === team) { q.push(+k); line.add(+k); mark(k % s.w, Math.floor(k / s.w), 3); }
    while (q.length) {
      const k = q.shift(), x = k % s.w, y = Math.floor(k / s.w);
      for (const [dx, dy] of NB) {
        const nx = x + dx, ny = y + dy, nk = ny * s.w + nx;
        if (!inb(s, nx, ny) || line.has(nk) || !LINE.has(s.t[ny][nx])) continue;
        const o = unitAt(s, nx, ny); if (o && s.players[o.owner].team !== team) continue; // un enemigo sobre la vía la corta
        line.add(nk); q.push(nk); mark(nx, ny, 2);
      }
    }
    byTeam.set(team, set.size ? set : null); // sin propiedades no hay red que cortar
  }
  for (const u of s.units) u.sup = UNITS[u.type].layer !== 'land' || (byTeam.get(s.players[u.owner].team)?.has(u.y * s.w + u.x) ?? true);
}
/** Terreno que cambia: al capturar una propiedad, la llanura contigua que ya toca una carretera se pavimenta. */
function repairRoads(s, x, y) {
  const out = [];
  for (const [dx, dy] of NB) {
    const nx = x + dx, ny = y + dy;
    if (!inb(s, nx, ny) || s.t[ny][nx] !== 'plain') continue;
    if (NB.some(([ex, ey]) => { const mx = nx + ex, my = ny + ey; return !(mx === x && my === y) && inb(s, mx, my) && s.t[my][mx] === 'road'; })) out.push({ x: nx, y: ny, to: 'road' });
  }
  for (const t of out) s.t[t.y][t.x] = 'road';
  return out;
}

// ---------- Turnos y victoria ----------
function eliminate(s, p, ev) {
  const pl = s.players[p];
  if (!pl.alive) return;
  pl.alive = false;
  s.units = s.units.filter((u) => u.owner !== p);
  for (const pr of Object.values(s.props)) if (pr.owner === p) pr.owner = -1;
  ev.push({ e: 'eliminated', player: p });
}
export function score(s, p) {
  return Object.values(s.props).filter((x) => x.owner === p).length * 1000 + s.units.filter((u) => u.owner === p).reduce((a, u) => a + UNITS[u.type].cost * u.hp / 100, 0);
}
export function checkWin(s, ev = []) {
  if (s.rules.rout) {
    for (const pl of s.players) {
      if (!pl.alive || s.units.some((u) => u.owner === pl.id)) continue;
      // Sin tropas: eliminado si además no tiene fábricas ni puertos donde producir.
      const canBuild = Object.entries(s.props).some(([k, x]) => x.owner === pl.id && TERRAIN[s.t[Math.floor(k / s.w)][k % s.w]].builds);
      if (!canBuild) eliminate(s, pl.id, ev);
    }
  }
  const teams = new Set(s.players.filter((p) => p.alive).map((p) => p.team));
  if (teams.size <= 1) {
    s.winner = { team: [...teams][0] ?? null, reason: 'victory' };
    ev.push({ e: 'win', ...s.winner });
  }
  return ev;
}
export function endTurn(s, ev = []) {
  const prev = s.players[s.current];
  prev.powerOn = false;
  const n = s.players.length;
  let next = s.current;
  do {
    next = (next + 1) % n;
    if (next === 0) { s.day++; s.gfx = (s.gfx ?? []).map((f) => ({ ...f, left: f.left - 1 })).filter((f) => f.left > 0); if (advanceWeather(s)) ev.push({ e: 'weather', kind: s.weather.kind }); }
  } while (!s.players[next].alive);
  s.current = next;
  // Fin por días
  const alivePlayers = s.players.filter((p) => p.alive);
  if (s.rules.surviveDays && s.day > s.rules.surviveDays && s.players[0].alive) {
    s.winner = { team: s.players[0].team, reason: 'survive' };
    ev.push({ e: 'win', ...s.winner });
    return ev;
  }
  if (s.rules.maxDays && s.day > s.rules.maxDays) {
    const best = alivePlayers.map((p) => ({ team: p.team, sc: score(s, p.id) })).sort((a, b) => b.sc - a.sc)[0];
    s.winner = { team: best.team, reason: 'days' };
    ev.push({ e: 'win', ...s.winner });
    return ev;
  }
  startTurn(s, ev);
  return ev;
}
export function startTurn(s, ev = []) {
  const p = s.current;
  const pl = s.players[p];
  const mine = Object.entries(s.props).filter(([, x]) => x.owner === p).length;
  const cmd = cmdOf(s, p);
  pl.funds += mine * INCOME_PER_PROP + (cmd.passive.incomeBonus ?? 0);
  const regen = cmd.passive.regen ?? 0;
  for (const u of s.units) {
    if (u.owner !== p) continue;
    u.moved = false; u.acted = false;
    if (regen && u.hp < 100) u.hp = Math.min(100, u.hp + regen);
    const pr = propAt(s, u.x, u.y);
    const ter = terrainAt(s, u.x, u.y);
    const layer = UNITS[u.type].layer;
    if (pr && pr.owner === p && u.hp < 100 && (layer === 'air' || (layer === 'sea' ? ter.builds === 'sea' : true))) {
      const heal = Math.min(20, 100 - u.hp);
      const price = Math.round(UNITS[u.type].cost * heal / 100);
      if (pl.funds >= price) { pl.funds -= price; u.hp += heal; }
    }
  }
  // efectos propios: duran sus turnos; órdenes y carta de evento (cada 5 días)
  pl.fx = (pl.fx ?? []).map((f) => ({ ...f, left: f.left - 1 })).filter((f) => f.left > 0);
  pl.orderUsed = false; pl.orders = pickN(ORDER_IDS, 3, () => roll(s));
  if (s.day % CARD_EVERY === 0 && pl.lastCardDay !== s.day) { pl.lastCardDay = s.day; pl.offer = pickN(CARD_IDS, 3, () => roll(s)); ev.push({ e: 'offer', player: p }); }
  refreshSupply(s);
  ev.push({ e: 'turn', player: p, day: s.day });
  return ev;
}
