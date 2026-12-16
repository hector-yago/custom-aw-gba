// Arranque: perfil, audio, menús, partidas y service worker.
import { load, save } from './store/save.js';
import { Synth } from './audio/synth.js';
import { Menus } from './ui/menus.js';
import { Game } from './ui/game.js';
import { h, $, toast } from './ui/dom.js';
import { createState, addUnit } from './core/state.js';
import { TERRAIN } from './data/terrain.js';
import { UNITS } from './data/units.js';
import { FACTIONS } from './data/factions.js';
import { MISSIONS, buildMission } from './data/campaign.js';
import { missionScore, missionStats, betterRank, averageRank } from './core/rank.js';
import { SKIRMISH_MAPS } from './data/shop.js';
import { generateMap } from './gen/mapgen.js';
import { Board } from './render/board.js';

const app = {
  profile: load(), synth: new Synth(), game: null, board: null,
  persist() { save(this.profile); },
  applyAudio() { const st = this.profile.settings; this.synth.set(st.musicOn === false ? 0 : st.music, st.sfxOn === false ? 0 : st.sfx); },
  soundOn() { const st = this.profile.settings; return st.musicOn !== false || st.sfxOn !== false; },
  toggleAll() { const st = this.profile.settings, on = !this.soundOn(); st.musicOn = on; st.sfxOn = on; this.applyAudio(); this.persist(); return on; },
  toggleSound(kind) { const st = this.profile.settings, k = kind + 'On'; st[k] = st[k] === false; this.applyAudio(); this.persist(); return st[k]; },
  stopBoard() { this.game?.destroy(); this.game = null; this.menus.root.replaceChildren(); },
  begin(state, meta) {
    this.stopBoard();
    this.menus.clear();
    this.applyAudio();
    this.synth.play(this.profile.settings.track);
    this.board ??= new Board($('#board'));
    this.game = new Game({ state, meta, profile: this.profile, synth: this.synth, board: this.board, app: this, onSave: () => this.persist(), onExit: () => this.menus.title(), onEnd: (r) => this.ended(state, meta, r) });
  },
  resume() { const g = this.profile.game; if (g) this.begin(g.state, g.meta); },
  /** Veteranos de la misión anterior: se unen a tu ejército junto al cuartel. */
  addVets(state, m) {
    const vets = this.profile.campaign.vets ?? [];
    if (!vets.length || m.id === 'm1') return [];
    const hq = Object.entries(state.props).find(([k, pr]) => pr.owner === 0 && state.t[Math.floor(k / state.w)][k % state.w] === 'hq')?.[0];
    if (hq == null) return [];
    const placed = [];
    for (const v of vets) {
      const seen = new Set([+hq]), q = [[hq % state.w, Math.floor(hq / state.w)]];
      while (q.length) {
        const [x, y] = q.shift();
        if (TERRAIN[state.t[y][x]].cost[UNITS[v.type].move] != null && !state.units.some((u) => u.x === x && u.y === y)) { const u = addUnit(state, v.type, 0, x, y, 100, v.skin); u.xp = v.xp; u.name = v.name; placed.push(u); break; }
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const nx = x + dx, ny = y + dy, k = ny * state.w + nx; if (nx >= 0 && ny >= 0 && nx < state.w && ny < state.h && !seen.has(k)) { seen.add(k); q.push([nx, ny]); } }
      }
    }
    return placed;
  },
  startMission(m) {
    const state = createState({ map: buildMission(m), players: m.players.map((p, i) => ({ ...p, ai: i === 0 ? null : m.level })), fog: m.fog, funds: 3000, rules: m.rules, weather: m.weather ?? 'clear', seed: m.seed });
    this.addVets(state, m);
    this.begin(state, { kind: 'mission', id: m.id, label: `Misión: ${m.name}` });
  },
  startSkirmish(kind, cfg, REWARD) {
    const map = kind === 'random' ? generateMap({ seed: cfg.seed, size: cfg.size, players: cfg.n }) : (() => { const m = SKIRMISH_MAPS.find((x) => x.id === cfg.mapId); return generateMap({ seed: m.seed, size: m.size, sea: m.sea, players: cfg.n }); })();
    const pl = cfg.players.slice(0, cfg.n).map((p) => ({ faction: p.faction, cmd: p.cmd ?? 0, ai: p.ctl === 'human' ? null : p.ctl }));
    if (!pl.some((p) => !p.ai)) { toast('Al menos un jugador debe ser humano'); return; }
    const level = pl.filter((p) => p.ai).map((p) => p.ai)[0] ?? 'normal';
    const state = createState({ map, players: pl, fog: cfg.fog, funds: cfg.funds ?? 3000, rules: { maxDays: cfg.maxDays || null }, weather: cfg.weather ?? 'clear', seed: cfg.seed });
    this.begin(state, { kind, level, label: kind === 'random' ? `Aleatorio ${cfg.seed}` : map.name, reward: REWARD[level] });
  },
  ended(state, meta, r) {
    const p = this.profile; p.stats.played++;
    let coins = 0, first = false, sc = null;
    if (r.won) {
      p.stats.won++;
      if (meta.kind === 'mission') { const m = MISSIONS.find((x) => x.id === meta.id); sc = missionScore(missionStats(state, m)); const prev = (p.campaign.ranks ??= {})[m.id]; if (!prev || sc.score > prev.score) p.campaign.ranks[m.id] = { rank: betterRank(sc.rank, prev?.rank ?? 'C'), score: sc.score }; first = !p.campaign.done[m.id]; coins = first ? m.reward : Math.round(m.reward * 0.25); p.campaign.done[m.id] = true;
        // los veteranos (con experiencia) sobreviven a la misión y te acompañarán en la siguiente
        const NAMES = ['Paco', 'Lola', 'Nico', 'Marta', 'Dani', 'Rosa', 'Toni', 'Alba', 'Iker', 'Sara', 'Beto', 'Nuria', 'Hugo', 'Pilar', 'Rubén', 'Cleo'];
        p.campaign.vets = state.units.filter((u) => u.owner === 0 && (u.xp ?? 0) >= 8 && UNITS[u.type].layer !== 'sea').sort((x, y) => (y.xp ?? 0) - (x.xp ?? 0)).slice(0, 6)
          .map((u, i) => ({ type: u.type, xp: u.xp, skin: u.skin, name: u.name ?? NAMES[(u.id * 7 + (u.xp ?? 0) + i) % NAMES.length] }));
        for (const q of m.players) if (!p.unlocked.cmds.includes(q.faction)) p.unlocked.cmds.push(q.faction); // vencer a una facción desbloquea a su comandante
      }
      else coins = meta.reward ?? 150;
    } else coins = 40;
    p.coins += coins; this.persist();
    this.synth.stop();
    const m = meta.kind === 'mission' ? MISSIONS.find((x) => x.id === meta.id) : null;
    const next = m && r.won ? MISSIONS[MISSIONS.indexOf(m) + 1] : null;
    const txt = m ? (r.won ? m.win : m.lose) : r.won ? '¡Victoria!' : 'Derrota.';
    const why = { survive: 'Resististe el tiempo necesario.', days: 'Se acabó el tiempo; ganó quien tenía más fuerza.', victory: '' }[r.reason] ?? '';
    const L = { speed: 'Rapidez (máx. 40)', survival: 'Bajas propias (máx. 30)', destruction: 'Tropas destruidas (máx. 20)', economy: 'Propiedades (máx. 10)' };
    const best = m ? p.campaign.ranks?.[m.id] : null;
    const final = m && r.won && m === MISSIONS[MISSIONS.length - 1] ? averageRank(p.campaign.ranks ?? {}, MISSIONS.map((x) => x.id)) : null;
    const sheet = h('div', { class: 'sheet dlg' }, h('h3', {}, r.won ? '🏆 Victoria' : '💀 Derrota'), h('p', {}, txt),
      sc && h('div', { class: 'rankbox' }, h('span', { class: `rank rank-${sc.rank}` }, sc.rank), h('div', {}, h('b', {}, `${sc.score} puntos`), ...Object.entries(sc.parts).map(([k, v]) => h('div', { class: 'mut' }, `${L[k]}: ${v}`)), best && h('div', { class: 'mut' }, `Mejor rango: ${best.rank} (${best.score})`))),
      final && h('div', { class: 'card' }, h('h3', {}, '🎖 ¡Campaña completada!'), h('p', {}, 'Victoria global: los colores respiran. Rango medio de las 16 misiones: ', h('span', { class: `rank rank-${final.rank}` }, final.rank), ` (${final.score} puntos).`)), why && h('p', { class: 'mut' }, why), h('p', {}, `Días: ${r.days} · Monedas ganadas: `, h('b', { class: 'coins' }, `+${coins}`)),
      next && h('button', { class: 'pri', onclick: () => { this.stopBoard(); this.menus.briefing(next); } }, `Siguiente: ${next.name}`),
      h('button', { onclick: () => { this.stopBoard(); this.menus.title(); } }, 'Volver al menú'));
    $('#hud').append(h('div', { class: 'modal center' }, sheet));
  },
};
app.menus = new Menus(app);
window.__app = location.hostname === 'localhost' ? app : undefined; // puerta de pruebas solo en localhost

const boot = async () => {
  app.applyAudio();
  // Datos persistentes (pwa.md): se pide al arrancar y Ajustes muestra el resultado.
  try { app.profile.persisted = (await navigator.storage?.persist?.()) ?? null; app.persist(); } catch { /* sin soporte */ }
  app.menus.title();
  addEventListener('pointerdown', () => app.synth.unlock(), { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) app.game?.autoSave?.(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
};
boot();
