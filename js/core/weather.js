// Tiempo atmosférico: puro y determinista (sin reloj ni azar oculto). Afecta a visión y movimiento.
import { rng } from './rng.js';

/** vis = cambio de visión (con niebla); slow = coste extra de movimiento por tipo en llanura/bosque; mv = cambio de puntos de movimiento. */
export const WEATHER = {
  clear: { name: 'Despejado', icon: '☀', vis: 0, slow: {}, mv: {}, desc: 'Sin efectos.' },
  rain: { name: 'Lluvia', icon: '🌧', vis: -1, slow: { wheel: 1 }, mv: {}, range: -1, desc: 'Visión −1. Las ruedas gastan +1 en llanura y bosque. La artillería alcanza 1 casilla menos y los bosques no arden.' },
  snow: { name: 'Nieve', icon: '❄', vis: -1, slow: { wheel: 1, tread: 1 }, mv: {}, atk: { infantry: -10 }, desc: 'Visión −1. Ruedas y orugas gastan +1 en llanura y bosque. Infantería −10 % de ataque.' },
  night: { name: 'Noche', icon: '🌙', vis: -2, slow: {}, mv: {}, atk: { infantry: 10 }, desc: 'Visión −2 (mínimo 1). Infantería +10 % de ataque (emboscadas).' },
  mist: { name: 'Bruma', icon: '🌫', vis: -2, slow: {}, mv: {}, range: -1, desc: 'Visión −2 (mínimo 1). La artillería alcanza 1 casilla menos.' },
  wind: { name: 'Viento', icon: '💨', vis: 0, slow: {}, mv: { air: -1, sea: 1 }, atk: { air: 15 }, desc: 'Aviones y helicópteros −1 de movimiento; barcos +1. Aviación +15 % de ataque.' },
};
export const WEATHER_IDS = Object.keys(WEATHER);
export const weatherOf = (s) => WEATHER[s.weather?.kind] ?? WEATHER.clear;
/** Coste extra de pisar un terreno con un tipo de movimiento. */
export const weatherSlow = (s, moveType, terrainId) => ((terrainId === 'plain' || terrainId === 'forest') ? (weatherOf(s).slow[moveType] ?? 0) : 0);
export const weatherMove = (s, moveType) => weatherOf(s).mv[moveType] ?? 0;
export const visWithWeather = (s, base) => Math.max(1, base + weatherOf(s).vis);

/** Estado inicial del tiempo: un tipo fijo o 'cycle' (cambia cada 2-3 días con semilla). */
export function initWeather(kind = 'clear', seed = 1) {
  if (kind === 'cycle') return { kind: pick(seed, 0), cycle: true, seed };
  return { kind: WEATHER[kind] ? kind : 'clear', cycle: false, seed };
}
const pick = (seed, day) => { const r = rng((seed * 7919 + day * 104729) >>> 0)(); return r < 0.4 ? 'clear' : r < 0.6 ? 'rain' : r < 0.72 ? 'wind' : r < 0.82 ? 'mist' : r < 0.92 ? 'night' : 'snow'; };
/** Llamar al empezar cada día nuevo. Devuelve true si cambió. */
export function advanceWeather(s) {
  if (!s.weather?.cycle || s.day % 2 === 0) return false;
  const k = pick(s.weather.seed, s.day);
  const changed = k !== s.weather.kind; s.weather.kind = k; return changed;
}
/** Bono de ataque (%) del tiempo para unas clases de tropa. */
export const weatherAtk = (s, classes) => classes.reduce((a, c) => a + (weatherOf(s).atk?.[c] ?? 0), 0);
/** Cambio del alcance máximo de la artillería. */
export const weatherRange = (s) => weatherOf(s).range ?? 0;
export const canBurn = (s) => !['rain', 'snow'].includes(s.weather?.kind);
export const pickWeather = (rnd) => WEATHER_IDS[Math.floor(rnd() * WEATHER_IDS.length)];
