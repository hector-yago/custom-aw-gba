// Guardado local con versión de esquema y migraciones; exportar/importar en JSON.
import { START_UNLOCKS } from '../data/shop.js';
export const SCHEMA = 3;
const KEY = 'chromafront.profile';

export const defaults = () => ({
  v: SCHEMA, coins: 0,
  unlocked: structuredClone(START_UNLOCKS),
  campaign: { done: {}, ranks: {} },
  settings: { music: 0.6, sfx: 0.8, speed: 1, palette: 'base', track: 'marcha', fogDefault: false },
  game: null, stats: { played: 0, won: 0 }, persisted: null,
});

// Migraciones: cada una sube un número de versión. Nunca se borra nada sin migrar.
const MIGRATIONS = { 1: (p) => ({ ...p, unlocked: { ...p.unlocked, xcmds: p.unlocked?.xcmds ?? [] } }) }; // v2: comandantes extra comprables aparte
MIGRATIONS[2] = (p) => ({ ...p, campaign: { ...p.campaign, ranks: p.campaign?.ranks ?? {} } }); // v3: mejor rango por misión
export function migrate(p) {
  let cur = p?.v ?? 0;
  while (cur < SCHEMA) { p = MIGRATIONS[cur]?.(p) ?? p; cur++; }
  return { ...defaults(), ...p, v: SCHEMA, settings: { ...defaults().settings, ...p.settings }, unlocked: { ...defaults().unlocked, ...p.unlocked } };
}
export function load(storage = globalThis.localStorage) {
  try { const raw = storage?.getItem(KEY); return raw ? migrate(JSON.parse(raw)) : defaults(); } catch { return defaults(); }
}
export function save(profile, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify(profile)); return true; } catch { return false; }
}
export const exportJson = (p) => JSON.stringify({ app: 'chroma-front', ...p }, null, 1);
export function importJson(text) {
  const p = JSON.parse(text);
  if (p?.app !== 'chroma-front') throw new Error('No es una copia de Chroma Front');
  const { app, ...rest } = p;
  return migrate(rest);
}
export function buy(p, item) {
  const lists = { cmd: 'cmds', xcmd: 'xcmds', map: 'maps', palette: 'palettes', music: 'music' };
  const list = p.unlocked[lists[item.kind]];
  if (list.includes(item.ref)) return 'ya';
  if (p.coins < item.price) return 'monedas';
  p.coins -= item.price; list.push(item.ref);
  return 'ok';
}
// ¿Puede usarse el comandante idx de la facción f? El 0 va con la facción; los extra, comprados aparte.
export const hasCmd = (p, f, idx = 0) => p.unlocked.cmds.includes(f) && (idx === 0 || p.unlocked.xcmds.includes(`${f}:${idx}`));
export const owned = (p, item) => p.unlocked[{ cmd: 'cmds', xcmd: 'xcmds', map: 'maps', palette: 'palettes', music: 'music' }[item.kind]].includes(item.ref);
