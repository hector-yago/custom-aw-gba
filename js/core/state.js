// Construcción del estado de partida a partir de una definición de mapa (ASCII) y jugadores.
import { CHARS, TERRAIN } from '../data/terrain.js';
import { UNITS } from '../data/units.js';
import { initWeather } from './weather.js';

/** map = { name, rows:[str], own:[str] (dígitos 1-4 sobre propiedades), units:[{t,o,x,y,hp?}] } */
export function createState({ map, players, fog = false, rules = {}, funds = 0, weather = 'clear', seed = 1 }) {
  const h = map.rows.length;
  const w = map.rows[0].length;
  const t = [];
  const props = {};
  for (let y = 0; y < h; y++) {
    if (map.rows[y].length !== w) throw new Error(`Fila ${y} de ancho distinto en «${map.name}»`);
    t.push([]);
    for (let x = 0; x < w; x++) {
      const id = CHARS[map.rows[y][x]];
      if (!id) throw new Error(`Carácter «${map.rows[y][x]}» desconocido en «${map.name}»`);
      t[y].push(id);
      if (TERRAIN[id].prop) {
        const d = map.own?.[y]?.[x];
        const owner = d && d >= '1' && d <= '9' ? Number(d) - 1 : -1;
        const ow = owner < players.length ? owner : -1;
        props[y * w + x] = { owner: ow, cap: 20, origin: ow >= 0 ? players[ow].faction : null };
      }
    }
  }
  for (const o of map.origins ?? []) { const p = props[o.y * w + o.x]; if (p) p.origin = o.f; } // fábricas de otra facción
  const state = {
    w, h, t, props, units: [], nextId: 1, day: 1, current: 0, fog, winner: null, log: [],
    rules: { hq: true, rout: true, maxDays: null, surviveDays: null, ...rules },
    players: players.map((p, i) => ({ id: i, team: p.team ?? i, faction: p.faction, cmd: p.cmd ?? 0, ai: p.ai ?? null, funds: (p.funds ?? funds) + i * 1000, meter: 0, powerOn: false, alive: true, name: p.name, fx: [], orders: [], orderUsed: false, offer: null, lastCardDay: 0 })),
    mapName: map.name, weather: initWeather(weather, seed), gfx: [], rs: ((seed * 2654435761) >>> 0) || 1,
  };
  for (const u of map.units ?? []) {
    if (u.o >= players.length) continue;
    addUnit(state, u.t, u.o, u.x, u.y, u.hp, u.skin);
  }
  startTurn(state);
  return state;
}

export function addUnit(state, type, owner, x, y, hp = 100, skin = null) {
  if (!UNITS[type]) throw new Error(`Tropa desconocida ${type}`);
  const u = { id: state.nextId++, type, owner, x, y, hp, xp: 0, skin: skin ?? state.players?.[owner]?.faction, moved: false, acted: false };
  state.units.push(u);
  return u;
}

// Importado tarde para evitar ciclos: startTurn vive en rules.js
import { startTurn } from './rules.js';
