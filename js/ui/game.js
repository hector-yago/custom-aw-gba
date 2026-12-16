// Controlador de partida: entrada táctil, menús de acción, animación de eventos y turnos de IA.
import { h, $, money, sleep, toast, navFocus, portraitImg } from './dom.js';
import { unitSprite, terrainTile, propTile } from '../render/sprites.js';
import { UNITS, UNIT_IDS } from '../data/units.js';
import { TERRAIN } from '../data/terrain.js';
import { FACTIONS, METER_MAX, unitName, cmdOf } from '../data/factions.js';
import { apply, actionsLeft, canJoin, threatTiles, destinations, pathTo, idx, unitAt, propAt, targetsFrom, damageHp, visibleSet, canSee, canCaptureHere, hpDisplay, terrainAt, captureRate, isEnemy, RANKS, rankOf, trainDestinations, buildOptions, factoryOrigin, skinOf } from '../core/rules.js';
import { nextAction } from '../ai/ai.js';
import { Board } from '../render/board.js';
import { rng } from '../core/rng.js';
import { WEATHER } from '../core/weather.js';
import { EFFECTS, ORDER_COST, activeFx, buildPrice } from '../core/fx.js';

export class Game {
  /** opts: {state, meta, profile, synth, onEnd(result), onExit(), onSave()} */
  constructor(opts) {
    Object.assign(this, opts);
    this.board = this.board ?? new Board($('#board'));
    this.board.palette = this.profile.settings.palette;
    this.rnd = rng((Math.random() * 2 ** 32) >>> 0); this.lastHuman = -1;
    this.cur = null; this.all = null; this.tgList = []; this.prewalk = null;
    this.mode = 'idle'; this.sel = null; this.dest = null; this.busy = false; this.alive = true; this.memo = {};
    this.viewer = this.state.players.findIndex((p) => !p.ai); if (this.viewer < 0) this.viewer = 0;
    this.buildHud();
    this.board.setState(this.state); this.measure();
    this.bindInput();
    this.refresh();
    this.runLoop();
  }
  get s() { return this.state; }
  get speed() { return this.profile.settings.speed || 1; }
  destroy() { this.alive = false; this.unbind?.(); $('#hud').hidden = true; $('#hud').replaceChildren(); this.board.hl = { move: new Set(), attack: new Set(), path: [] }; this.board.sel = null; this.board.ghost = null; this.board.preview = null; this.board.threat = null; this.board.onView = null; this.board.vis = null; this.board.state = null; this.board.dirty = true; this.board.fitted = false; this.closeModal(); }

  // ---------- HUD ----------
  buildHud() {
    const hud = $('#hud'); hud.hidden = false; hud.replaceChildren();
    this.el = {
      weather: h('div', { class: 'pill' }), day: h('span', {}), funds: h('span', { class: 'coins' }), power: h('button', { class: 'pri', onclick: () => this.usePower(), style: { display: 'none' } }, '⚡ Poder'),
      info: h('div', { class: 'info' }, 'Toca una tropa para moverla.'), bar: h('div', { class: 'pop' }),
    };
    this.el.cvCard = h('canvas', { width: 16, height: 16 }); this.el.cardName = h('b'); this.el.cardStars = h('div', { class: 'stars' }); this.el.cardHp = h('i'); this.el.cardHpBox = h('div', { class: 'hp' }, this.el.cardHp); this.el.cardTxt = h('div', { class: 'mut' });
    this.el.card = h('div', { class: 'card-info' }, this.el.cvCard, h('div', {}, this.el.cardName, this.el.cardStars, this.el.cardHpBox, this.el.cardTxt));
    this.el.pl = this.s.players.map((p) => { const i = h('i'), nm = h('b'), pw = h('span', { class: 'pw' }, '⚡'), pn = h('span', { class: 'pwn' }), pc = h('span', { class: 'pct' }); return { p, i, nm, pn, pc, root: h('div', { class: 'pl' }, portraitImg(p.faction, 30, p.cmd), h('div', { class: 'pcol' }, nm, h('div', { class: 'meter' }, i), h('div', { class: 'pwl' }, pw, pn, pc))), pw }; });
    this.el.fx = h('div', { class: 'fxbar' });
    this.el.top = h('div', { class: 'top' }, ...this.el.pl.map((e) => e.root), h('div', { class: 'pill' }, this.el.day), h('div', { class: 'pill' }, this.el.funds), this.el.weather, this.el.fx, this.el.power);
    this.el.endBtn = h('button', { class: 'pri', onclick: () => this.endTurn() }, 'Fin de turno');
    this.el.menuBtn = h('button', { onclick: () => this.pauseMenu() }, '☰ Menú');
    const lbl = (ico, txt) => [h('span', { class: 'ico' }, ico), h('span', { class: 'lbl' }, ` ${txt}`)];
    this.el.snd = h('button', { title: 'Sonido (M)', onclick: () => this.toggleSound() }, ...lbl(this.app.soundOn() ? '🔊' : '🔇', 'Sonido'));
    this.el.fs = document.fullscreenEnabled ? h('button', { title: 'Pantalla completa (F)', onclick: () => this.toggleFullscreen() }, ...lbl('⛶', 'Pantalla completa')) : null;
    this.el.fit = h('button', { title: 'Encuadrar todo el mapa (R)', onclick: () => this.zoomFit() }, ...lbl('⤢', 'Encuadrar'));
    this.el.ord = h('button', { title: 'Órdenes de comandante (O)', onclick: () => this.ordersSheet() }, ...lbl('📜', 'Órdenes'));
    this.el.main = h('div', { class: 'bar' }, this.el.menuBtn, this.el.ord, this.el.snd, this.el.fs, this.el.fit, this.el.endBtn);
    hud.append(this.el.top, h('div', { class: 'bottom' }, this.el.card, this.el.info, this.el.main));
    this.board.onView = () => this.placePop();
  }
  refresh() {
    const s = this.s, pl = s.players[s.current], st = this.board.teamStyle(s.current);
    for (const e of this.el.pl) {
      const p = e.p, tc = this.board.teamStyle(p.id).color;
      e.nm.textContent = `${cmdOf(p.faction, p.cmd).name}${p.ai ? ' · IA' : ''}`;
      e.i.style.width = `${Math.min(100, p.meter / METER_MAX * 100)}%`;
      e.root.classList.toggle('cur', p.id === s.current); e.root.classList.toggle('dead', !p.alive); e.root.classList.toggle('full', p.meter >= METER_MAX || p.powerOn);
      e.root.style.setProperty('--tc', tc); const pct = Math.floor(p.meter / METER_MAX * 100); e.pw.textContent = '⚡'; e.pn.textContent = cmdOf(p.faction, p.cmd).power.name; e.pc.textContent = p.powerOn ? 'ACTIVO' : pct >= 100 ? '¡LISTO!' : `${pct} %`;
      e.root.title = `${cmdOf(p.faction, p.cmd).name} · poder ${p.powerOn ? 'ACTIVO' : Math.floor(p.meter / METER_MAX * 100) + ' %'}`;
    }
    this.el.fx.replaceChildren(...activeFx(s, this.viewer ?? s.current).map((f) => { const d = EFFECTS[f.id]; return h('span', { class: 'pill fxp', title: `${d.name}: ${d.desc}` }, `${d.icon} ${d.name}`); }));
    const nfx = this.el.fx.childElementCount; if (nfx !== this.fxN) { this.fxN = nfx; setTimeout(() => this.measure(), 0); }
    { const me = s.players[this.viewer ?? s.current]; this.el.ord.disabled = !!(me.ai || me.orderUsed || (me.meter < ORDER_COST && !me.powerOn) || s.current !== me.id); }
    const wx = WEATHER[s.weather?.kind] ?? WEATHER.clear; this.el.weather.textContent = `${wx.icon} ${wx.name}`; this.el.weather.title = wx.desc;
    this.el.day.textContent = `Día ${s.day}${s.rules.maxDays ? '/' + s.rules.maxDays : s.rules.surviveDays ? '/' + s.rules.surviveDays : ''}`;
    const me = s.players[this.viewer];
    this.el.funds.textContent = money(me.funds);
    const ready = !s.players[s.current].ai && me.id === s.current && me.meter >= METER_MAX && !me.powerOn;
    this.el.power.style.display = ready ? '' : 'none';
    this.el.power.textContent = `⚡ ${cmdOf(me.faction, me.cmd).power.name}`;
    this.board.viewer = this.viewer;
    if (s.fog) { this.board.vis = visibleSet(s, this.viewer); this.board.hiddenIds = new Set(s.units.filter((u) => !canSee(s, this.viewer, this.board.vis, u)).map((u) => u.id)); }
    else { this.board.vis = null; this.board.hiddenIds = null; }
    this.board.dirty = true;
  }
  toggleFullscreen() { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => toast('El navegador no permite pantalla completa aquí.')); }
  /** Reserva el espacio del HUD para que el mapa pueda desplazarse hasta sus bordes reales sin quedar tapado. */
  measure() { const t = this.el.top.offsetHeight, b = $('#hud .bottom')?.offsetHeight ?? 0; this.board.setInset(t, b + 4); }
  toggleSound() { const on = this.app.toggleAll(); this.el.snd.firstChild.textContent = on ? '🔊' : '🔇'; toast(on ? 'Sonido activado' : 'Sonido apagado'); }
  /** Tarjeta de terreno/tropa de la casilla (como la ventana de la esquina en los juegos de la serie). */
  updateCard(x, y) {
    const s = this.s; if (x == null || !s.t[y]?.[x]) return;
    const id = s.t[y][x], T = TERRAIN[id], g = this.el.cvCard.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 16, 16);
    const nb = [s.t[y - 1]?.[x], s.t[y]?.[x + 1], s.t[y + 1]?.[x], s.t[y]?.[x - 1]];
    g.drawImage(terrainTile(id, (x * 7 + y * 13) % 5, nb, 0), 0, 0);
    const pr = s.props[idx(s, x, y)]; if (pr && T.prop) g.drawImage(propTile(id, this.board.teamStyle(pr.owner), pr.origin ?? '', pr.origin ? FACTIONS[pr.origin] : null), 0, 0);
    const u0 = unitAt(s, x, y), u = u0 && !this.board.hiddenIds?.has(u0.id) ? u0 : null;
    if (u) g.drawImage(unitSprite(u.type, this.board.teamStyle(u.owner), '', u.skin), 0, 0);
    this.el.cardName.textContent = u ? `${u.name ? u.name + ' · ' : ''}${unitName(u.type, skinOf(s, u))}${rankOf(u) ? ' · ' + RANKS[rankOf(u)].name : ''}` : T.name;
    this.el.cardStars.replaceChildren('★'.repeat(T.def), h('span', { class: 'off' }, '★'.repeat(4 - T.def)));
    this.el.cardHpBox.style.display = u ? '' : 'none'; if (u) this.el.cardHp.style.width = `${Math.max(4, u.hp)}%`;
    this.el.cardTxt.textContent = u ? `${T.name} · vida ${hpDisplay(u)}/10${u.sup === false ? ' · ⛽ sin suministro' : ''}` : (pr ? (pr.owner < 0 ? 'Sin dueño' : FACTIONS[s.players[pr.owner].faction].name) : `Defensa ${T.def}`);
  }
  say(t) { this.el.info.textContent = t; this.measure(); }
  zoomFit() { this.board.fitted = false; this.board.fit(); this.board.dirty = true; }

  // ---------- Entrada ----------
  bindInput() {
    const cv = this.board.cv; const ptrs = new Map(); let moved = false, start = null, pinch = 0;
    const down = (e) => { if (e.button === 2) return; this.clearThreat(); cv.setPointerCapture(e.pointerId); this.board.kb = false; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false; start = { x: e.clientX, y: e.clientY }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } this.synth.unlock(); };
    const move = (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      if (ptrs.size === 2) { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) this.board.zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d; moved = true; return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
      moved = true; this.board.pan(dx, dy); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const up = (e) => { const had = ptrs.delete(e.pointerId); if (had && !moved && ptrs.size === 0) { const r = cv.getBoundingClientRect(); const t = this.board.toTile(e.clientX - r.left, e.clientY - r.top); if (t) { this.cur = t; this.board.cursor = t; } this.onTap(t); } if (ptrs.size < 2) pinch = 0; };
    const wheel = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); this.board.zoomAt(e.deltaY < 0 ? 1.15 : 0.87, e.clientX - r.left, e.clientY - r.top); };
    const ctx = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); this.showThreat(this.board.toTile(e.clientX - r.left, e.clientY - r.top)); };
    cv.addEventListener('contextmenu', ctx);
    const resize = () => { this.board.resize(); this.measure(); };
    const key = (e) => this.onKey(e);
    addEventListener('keydown', key);
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId)); cv.addEventListener('wheel', wheel, { passive: false });
    addEventListener('resize', resize); addEventListener('orientationchange', resize);
    this.unbind = () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('wheel', wheel); cv.removeEventListener('contextmenu', ctx); removeEventListener('resize', resize); removeEventListener('keydown', key); removeEventListener('orientationchange', resize); };
  }
  get humanTurn() { const p = this.s.players[this.s.current]; return !p.ai && !this.busy && !this.s.winner && this.alive; }
  seen() { const s = this.s; if (!s.fog) return () => true; const vis = visibleSet(s, this.viewer); return (u) => canSee(s, this.viewer, vis, u); }

  onTap(t) {
    if (t) this.updateCard(t.x, t.y);
    if (!t || !this.humanTurn || this.mode === 'walk') return;
    const s = this.s, u = unitAt(s, t.x, t.y), cur = s.current;
    const vis = this.board.hiddenIds;
    const shownUnit = u && !vis?.has(u.id) ? u : null;
    if (this.mode === 'target') {
      const k = idx(s, t.x, t.y);
      if (this.board.hl.attack.has(k) && shownUnit) { this.commit('attack', shownUnit.id); }
      else { this.mode = 'act'; this.board.hl.attack = new Set(); this.board.preview = null; this.showActions(); }
      return;
    }
    if (this.mode === 'train') { const d = this.trainList.find((q) => q.x === t.x && q.y === t.y); if (d) this.commit('train', null, { x: d.x, y: d.y }); else this.backToActions(); return; }
    if (this.mode === 'act') return; // usa los botones
    if (this.mode === 'move') {
      const k = idx(s, t.x, t.y);
      if (this.board.hl.move.has(k)) { this.chooseDest(t.x, t.y); return; }
      if (shownUnit && shownUnit.owner === cur && !shownUnit.acted && shownUnit !== this.sel) { this.select(shownUnit); return; }
      this.deselect(); return;
    }
    // idle
    if (shownUnit && shownUnit.owner === cur && !shownUnit.acted) { this.synth.sfxPlay('select'); this.select(shownUnit); return; }
    const pr = propAt(s, t.x, t.y);
    if (!shownUnit && pr && pr.owner === cur && TERRAIN[s.t[t.y][t.x]].builds) { this.buildMenu(t.x, t.y); return; }
    this.describe(t, shownUnit);
  }
  describe(t, u) {
    const s = this.s, ter = terrainAt(s, t.x, t.y), pr = propAt(s, t.x, t.y);
    let txt = `${ter.name} · defensa ${'★'.repeat(ter.def) || '–'}`;
    if (pr) txt += ` · dueño ${pr.owner < 0 ? 'nadie' : FACTIONS[s.players[pr.owner].faction].name}${pr.cap < 20 ? ` · captura ${pr.cap}/20` : ''}`;
    if (u) { const d = UNITS[u.type]; txt = `${unitName(u.type, skinOf(s, u))} (${FACTIONS[s.players[u.owner].faction].name}) · vida ${hpDisplay(u)}/10 · ${RANKS[rankOf(u)].name}${rankOf(u) < 3 ? ` (${u.xp ?? 0}/${RANKS[rankOf(u) + 1].xp} xp)` : ''} · mov ${d.mv} · alcance ${d.range[0]}–${d.range[1]}. ${d.desc} — ${txt}`; }
    this.say(txt);
  }
  select(u) {
    const s = this.s; this.sel = u; this.mode = 'move'; this.dest = null;
    const { ok, all } = destinations(s, u, this.seen(), true); this.all = all; this.prewalk = null; this.board.over.delete(u.id); this.cur = { x: u.x, y: u.y }; this.board.cursor = this.cur;
    this.board.hl = { move: new Set(ok.keys()), attack: new Set(), path: [] };
    this.board.sel = { x: u.x, y: u.y }; this.board.ghost = null; this.board.dirty = true;
    this.say(`${unitName(u.type, skinOf(s, u))} · vida ${hpDisplay(u)}/10. Toca una casilla azul para moverla (o su casilla para quedarte).`);
    this.setBar([]);
  }
  deselect() { if (this.sel) this.board.over.delete(this.sel.id); this.mode = 'idle'; this.sel = null; this.dest = null; this.board.hl = { move: new Set(), attack: new Set(), path: [] }; this.board.sel = null; this.board.ghost = null; this.board.preview = null; this.board.dirty = true; this.setBar([]); this.say('Toca una tropa para moverla.'); }
  async chooseDest(x, y) {
    const u = this.sel, s = this.s;
    this.dest = { x, y }; this.cur = { x, y }; this.board.cursor = this.cur;
    const path = pathTo(s, this.all, x, y);
    this.board.hl.move = new Set(); this.board.hl.path = []; this.board.ghost = null;
    const moved = x !== u.x || y !== u.y;
    this.mode = 'walk'; this.setBar([]);
    if (moved) {
      this.synth.sfxPlay('move');
      await this.walk(u.id, path.length > 1 ? path : [{ x: u.x, y: u.y }, { x, y }], 75);
      if (!this.alive || this.mode !== 'walk') return;
      this.prewalk = { id: u.id, x, y }; this.board.over.set(u.id, { x, y });
    }
    this.mode = 'act'; this.board.dirty = true;
    this.showActions();
  }
  /** Mueve una tropa celda a celda (con saltito), como en los juegos de la serie. */
  async walk(id, path, per) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], t0 = performance.now();
      await new Promise((res) => {
        const step = (now) => {
          if (!this.alive) return res();
          const f = Math.min(1, ((now ?? performance.now()) - t0) / per);
          this.board.over.set(id, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }); this.board.dirty = true;
          if (f < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step); setTimeout(res, per + 80);
      });
    }
    this.board.over.set(id, { x: path[path.length - 1].x, y: path[path.length - 1].y });
  }
  showActions() {
    const u = this.sel, { x, y } = this.dest, s = this.s;
    const tg = targetsFrom(s, u, x, y, this.seen());
    const btns = [], occ = unitAt(s, x, y);
    if (occ && occ !== u && canJoin(u, occ)) {
      this.setBar([['⛓ Unir', () => this.commit('join'), 'pri'], ['Atrás', () => { this.mode = 'move'; this.select(u); }]]); if (this.board.kb) this.el.bar.querySelector('button')?.focus({ preventScroll: true });
      this.say(`Unir ${unitName(u.type, skinOf(s, u))}: suman vida (máx. 10) y el exceso se devuelve en fondos.`); return;
    }
    if (tg.length) btns.push(['⚔ Atacar', () => this.pickTarget(tg), 'pri']);
    if (canCaptureHere(s, u, x, y)) btns.push([`⚑ Capturar (${captureRate(s, u)})`, () => this.commit('capture'), 'pri']);
    const tr = trainDestinations(s, u, x, y);
    if (tr.length) btns.push(['🚂 Tren', () => this.pickStation(tr), 'pri']);
    btns.push(['Esperar', () => this.commit('wait')], ['Atrás', () => { this.mode = 'move'; this.select(u); }]);
    this.setBar(btns); if (this.board.kb) this.el.bar.querySelector('button')?.focus({ preventScroll: true });
    this.say(`Elige una acción para ${unitName(u.type, skinOf(s, u))}.`);
  }
  /** Elegir la estación de destino del tren (casillas resaltadas; el recorrido se ve al mover el cursor). */
  pickStation(tr) {
    const s = this.s; this.mode = 'train'; this.tgList = tr; this.trainList = tr; this.cur = { x: tr[0].x, y: tr[0].y }; this.board.cursor = this.cur;
    this.board.hl.move = new Set(tr.map((d) => idx(s, d.x, d.y))); this.board.hl.path = tr[0].path;
    this.board.reveal(tr[0].x, tr[0].y); this.board.dirty = true; this.setBar([]);
    this.say('🚂 Toca una estación resaltada para viajar hasta allí (gasta la acción). Una tropa enemiga sobre la vía la corta.');
  }
  backToActions() { this.board.hl.move = new Set(); this.board.hl.path = []; this.mode = 'act'; this.showActions(); }
  pickTarget(tg) {
    const s = this.s, u = this.sel, { x, y } = this.dest;
    this.mode = 'target'; this.tgList = tg; this.cur = { x: tg[0].x, y: tg[0].y }; this.board.cursor = this.cur;
    this.board.hl.attack = new Set(tg.map((e) => idx(s, e.x, e.y)));
    const ox = u.x, oy = u.y; u.x = x; u.y = y;
    this.board.preview = new Map(tg.map((e) => [idx(s, e.x, e.y), `-${(damageHp(s, u, e) / 10).toFixed(1)}`]));
    u.x = ox; u.y = oy;
    this.board.dirty = true;
    this.say('Toca un objetivo rojo. Se muestra el daño previsto (en vidas).');
    this.setBar([]);
  }
  /** Menú emergente de acciones junto a la casilla destino (no tapa el mapa). */
  setBar(btns) {
    const p = this.el.bar;
    if (!btns.length) { p.remove(); return; }
    p.replaceChildren(...btns.map(([t, f, c]) => h('button', { class: c ?? '', onclick: f }, t)));
    if (!p.isConnected) $('#hud').append(p);
    this.placePop();
  }
  placePop() {
    const p = this.el.bar, d = this.dest; if (!p.isConnected || !d) return;
    const b = this.board, r = b.dpr, T = b.tile / r, tx = (d.x * b.tile + b.ox) / r, ty = (d.y * b.tile + b.oy) / r;
    const W = innerWidth, H = innerHeight, w = p.offsetWidth, hh = p.offsetHeight;
    let left = tx + T + 6; if (left + w > W - 8) left = tx - w - 6;
    p.style.left = Math.max(8, left) + 'px'; p.style.top = Math.min(Math.max(56, ty - 4), H - hh - 60) + 'px';
  }
  /** Clic derecho: alcance de ataque de la tropa (movimiento + rango), como en la serie original. */
  showThreat(t) {
    const s = this.s, u = t && unitAt(s, t.x, t.y), b = this.board;
    if (!u || b.hiddenIds?.has(u.id) || (b.threatId === u.id)) { this.clearThreat(); return; }
    b.threat = threatTiles(s, u, this.seen()); b.threatId = u.id; b.dirty = true;
    const d = UNITS[u.type]; this.say(`Alcance de ${unitName(u.type, skinOf(s, u))}: casillas rojas (movimiento ${d.mv} + disparo ${d.range[0]}–${d.range[1]}${d.indirect ? ', sin moverse' : ''}). Clic derecho otra vez para ocultar.`);
  }
  clearThreat() { if (this.board.threat) { this.board.threat = null; this.board.threatId = null; this.board.dirty = true; } }

  async commit(kind, target, to) {
    const u = this.sel, { x, y } = this.dest;
    const a = { type: 'unit', id: u.id, x, y, act: kind, target, to, seen: this.seen() };
    this.deselect();
    await this.do(a);
    this.refresh();
    if (!this.s.winner) { this.autoSave(); this.checkAutoEnd(); }
  }
  buildMenu(x, y) {
    const s = this.s, pl = s.players[s.current], kind = TERRAIN[s.t[y][x]].builds;
    const list = buildOptions(s, s.current, x, y), origin = factoryOrigin(s, x, y);
    const sheet = h('div', { class: 'sheet' }, h('h3', {}, `Producir en ${TERRAIN[s.t[y][x]].name}`), h('div', { class: 'mut' }, `Fábrica de ${FACTIONS[origin].name}: produce sus tropas.`), h('div', { class: 'mut' }, `Fondos: ${money(pl.funds)}`),
      ...list.map(({ type: t, price }) => { const d = UNITS[t]; return h('button', { class: 'item', disabled: pl.funds < price, onclick: async () => { this.closeModal(); await this.do({ type: 'build', x, y, unit: t }); this.refresh(); this.checkAutoEnd(); } }, h('div', {}, h('b', {}, unitName(t, origin)), h('div', { class: 'mut' }, `${d.desc} Mov ${d.mv} · Vis ${d.vis} · Alc ${d.range[0]}-${d.range[1]}`)), h('span', { class: 'coins' }, price !== d.cost ? `${money(price)} (base ${money(d.cost)})` : money(d.cost))); }),
      h('button', { onclick: () => this.closeModal() }, 'Cerrar'));
    this.modal(sheet);
  }
  modal(sheet, center = false) { this.closeModal(); this.mEl = h('div', { class: `modal${center ? ' center' : ''}` }, sheet); $('#hud').append(this.mEl); setTimeout(() => this.mEl?.querySelector('button:not([disabled])')?.focus({ preventScroll: true }), 200); }
  closeModal() { this.mEl?.remove(); this.mEl = null; }
  /** Carta de evento (días múltiplos de 5): tres cartas boca abajo; al elegir una se descubren todas. */
  cardModal() {
    const s = this.s, pl = s.players[s.current], opts = pl.offer;
    return new Promise((res) => {
      let done = false;
      const face = (id) => { const d = EFFECTS[id]; return [h('div', { class: 'ico' }, d.icon), h('b', {}, d.name), h('div', { class: 'mut' }, d.desc)]; };
      const btns = opts.map((id, i) => h('button', { class: 'cardx', onclick: async () => {
        if (done) return; done = true; this.synth.sfxPlay('card');
        btns.forEach((b, j) => { b.classList.add('flip'); if (j === i) b.classList.add('chosen'); b.replaceChildren(...face(opts[j])); });
        await sleep(1600 / Math.min(2, this.speed)); this.closeModal();
        await this.do({ type: 'card', pick: i }); this.refresh(); res();
      } }, h('div', { class: 'ico' }, '🂠'), h('b', {}, 'Carta'), h('div', { class: 'mut' }, 'Boca abajo')));
      this.modal(h('div', { class: 'sheet dlg' }, h('h3', {}, `🃏 Día ${s.day}: carta de evento`), h('p', { class: 'mut' }, 'Elige una carta a ciegas. Su efecto se aplica en cuanto la descubras.'), h('div', { class: 'cards' }, ...btns)), true);
    });
  }
  /** Órdenes de comandante: tres opciones por turno, una por turno, cuestan medidor de poder. */
  ordersSheet() {
    if (!this.humanTurn) return;
    const s = this.s, pl = s.players[s.current];
    const list = (pl.orders ?? []).map((id) => { const d = EFFECTS[id]; return h('button', { class: 'item', disabled: pl.orderUsed || (pl.meter < ORDER_COST && !pl.powerOn), onclick: async () => { this.closeModal(); await this.do({ type: 'order', id }); this.refresh(); this.checkAutoEnd(); } }, h('div', {}, h('b', {}, `${d.icon} ${d.name}`), h('div', { class: 'mut' }, d.desc)), h('span', { class: 'mut' }, pl.powerOn ? 'gratis' : `${ORDER_COST} %`)); });
    this.modal(h('div', { class: 'sheet' }, h('h3', {}, '📜 Órdenes de comandante'), h('div', { class: 'mut' }, `Una por turno. Cuestan ${ORDER_COST} % del medidor de poder (tienes ${Math.floor(pl.meter)} %).${pl.orderUsed ? ' Ya has dado una orden este turno.' : ''}`), ...list, h('button', { onclick: () => this.closeModal() }, 'Cerrar')));
  }
  async usePower() { if (!this.humanTurn) return; await this.do({ type: 'power' }); this.refresh(); this.checkAutoEnd(); }
  /** Si al jugador no le queda ninguna acción (tropas, producción, poder), termina el turno solo tras una breve pausa. */
  async checkAutoEnd() {
    if (!this.humanTurn || this.mEl || this.mode !== 'idle' || actionsLeft(this.s, this.s.current)) return;
    const turn = `${this.s.day}.${this.s.current}`; this.autoFor = turn;
    toast('Sin acciones disponibles: fin de turno.', 1400);
    await sleep(1300);
    if (!this.alive || this.autoFor !== turn || !this.humanTurn || this.mEl || this.mode !== 'idle' || actionsLeft(this.s, this.s.current)) return;
    this.autoFor = null; this.endResolve?.();
  }
  async endTurn() {
    if (!this.humanTurn) return;
    const idle = this.s.units.filter((u) => u.owner === this.s.current && !u.acted).length;
    if (idle && !this.confirmedEnd) { toast(`${idle} tropas sin mover. Pulsa de nuevo para terminar.`); this.confirmedEnd = true; setTimeout(() => (this.confirmedEnd = false), 2500); return; }
    this.confirmedEnd = false; this.deselect();
    this.endResolve?.();
  }
  pauseMenu() {
    if (this.busy && !this.s.players[this.s.current].ai) return;
    const set = this.profile.settings;
    const sheet = h('div', { class: 'sheet' }, h('h3', {}, 'Pausa'),
      h('button', { class: 'pri', onclick: () => this.closeModal() }, 'Continuar'),
      h('button', { onclick: () => { this.autoSave(true); toast('Partida guardada'); } }, 'Guardar'),
      h('button', { onclick: () => { this.autoSave(true); this.onExit(); } }, 'Guardar y salir al menú'),
      h('button', { class: 'warn', onclick: () => this.confirmAbandon() }, 'Abandonar partida'),
      h('label', {}, `Velocidad de la IA: ${['', 'normal', 'rápida'][set.speed] ?? 'normal'}`, h('select', { onchange: (e) => { set.speed = Number(e.target.value); this.onSave(); } }, ...[['1', 'Normal'], ['2', 'Rápida'], ['4', 'Muy rápida']].map(([v, t]) => h('option', { value: v, selected: String(set.speed) === v }, t)))));
    this.modal(sheet);
  }
  confirmAbandon() {
    this.modal(h('div', { class: 'sheet dlg' }, h('h3', {}, 'Abandonar partida'), h('p', {}, 'Se perderá la partida actual sin guardar.'),
      h('button', { class: 'warn', onclick: () => { this.closeModal(); this.profile.game = null; this.onSave(); this.onExit(); } }, 'Abandonar'),
      h('button', { class: 'pri', onclick: () => this.pauseMenu() }, 'Cancelar')), true);
  }
  autoSave(force) {
    if (!force && this.s.winner) return;
    this.profile.game = { state: JSON.parse(JSON.stringify(this.s)), meta: this.meta }; this.onSave();
  }

  // ---------- Teclado ----------
  kbOn() {
    this.board.kb = true;
    if (!this.cur) { const s = this.s, u = s.units.find((q) => q.owner === s.current); this.cur = u ? { x: u.x, y: u.y } : { x: 0, y: 0 }; }
    this.board.cursor = this.cur; this.board.dirty = true;
  }
  syncCursor() {
    const s = this.s, c = this.cur; this.board.cursor = c; this.board.reveal(c.x, c.y); this.updateCard(c.x, c.y);
    if (this.mode === 'idle') { const u = unitAt(s, c.x, c.y); this.describe(c, u && !this.board.hiddenIds?.has(u.id) ? u : null); }
    if (this.mode === 'move') this.board.hl.path = this.board.hl.move.has(idx(s, c.x, c.y)) ? pathTo(s, this.all, c.x, c.y) : [];
    this.board.dirty = true;
  }
  cancel() {
    if (this.board.threat) { this.clearThreat(); return; }
    if (this.mode === 'target') { this.board.hl.attack = new Set(); this.board.preview = null; this.mode = 'act'; this.showActions(); }
    else if (this.mode === 'train') this.backToActions();
    else if (this.mode === 'act') { const u = this.sel; this.select(u); }
    else if (this.mode === 'move') this.deselect();
    else this.pauseMenu();
  }
  nextUnit(d) {
    const s = this.s, hid = this.board.hiddenIds;
    const list = s.units.filter((u) => u.owner === s.current && !u.acted && !hid?.has(u.id)).sort((a, b) => a.y - b.y || a.x - b.x);
    if (!list.length) { toast('No quedan tropas por mover.'); return; }
    const c = this.cur ?? { x: -1, y: -1 }, i = list.findIndex((u) => u.x === c.x && u.y === c.y);
    const n = list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length];
    this.cur = { x: n.x, y: n.y }; this.syncCursor();
  }
  onKey(e) {
    if (!this.alive || e.ctrlKey || e.metaKey || e.altKey || e.target?.matches?.('input,textarea')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (this.mEl) {
      if ((k === 'Escape' || k === 'Backspace') && !this.mEl.firstChild?.classList.contains('dlg')) { e.preventDefault(); this.closeModal(); }
      else navFocus(e, this.mEl);
      return;
    }
    if (this.mode === 'walk') return;
    const act = this.mode === 'act', bar = this.el.bar;
    const D = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[k];
    const confirm = ['Enter', ' ', 'j', 'z'].includes(k), cancel = ['Escape', 'Backspace', 'k', 'x'].includes(k);
    const onBar = act && bar.contains(document.activeElement);
    if (!onBar) document.activeElement?.blur?.();
    if (D) {
      e.preventDefault(); this.kbOn();
      if (act) { navFocus(e, bar); return; }
      if (this.mode === 'target' || this.mode === 'train') {
        const l = this.tgList; if (!l.length) return;
        const step = D[0] + D[1] > 0 ? 1 : -1, i = l.findIndex((t) => t.x === this.cur.x && t.y === this.cur.y);
        const n = l[(i + step + l.length) % l.length]; this.cur = { x: n.x, y: n.y };
        if (this.mode === 'train') this.board.hl.path = n.path;
      } else this.cur = { x: Math.max(0, Math.min(this.s.w - 1, this.cur.x + D[0])), y: Math.max(0, Math.min(this.s.h - 1, this.cur.y + D[1])) };
      this.syncCursor();
    } else if (confirm) {
      if (onBar && (k === 'Enter' || k === ' ')) return; // el botón enfocado actúa solo
      e.preventDefault(); if (e.repeat) return; this.kbOn();
      if (act) bar.querySelector(onBar ? ':focus' : 'button')?.click(); else this.onTap(this.cur);
    } else if (cancel) { e.preventDefault(); if (!e.repeat) { this.kbOn(); this.cancel(); } }
    else if (k === 'Tab' && !act) { e.preventDefault(); this.kbOn(); this.nextUnit(e.shiftKey ? -1 : 1); }
    else if (k === 'e') { e.preventDefault(); this.endTurn(); }
    else if (k === 'p') { e.preventDefault(); this.usePower(); }
    else if (k === 'o') { e.preventDefault(); this.ordersSheet(); }
    else if (k === 'm') { e.preventDefault(); this.toggleSound(); }
    else if (k === 'f') { e.preventDefault(); this.toggleFullscreen(); }
    else if (k === 'r') { e.preventDefault(); this.zoomFit(); }
    else if (k === '+' || k === '=') this.board.zoomAt(1.2, this.board.cv.clientWidth / 2, this.board.cv.clientHeight / 2);
    else if (k === '-') this.board.zoomAt(0.83, this.board.cv.clientWidth / 2, this.board.cv.clientHeight / 2);
  }

  // ---------- Bucle de turnos ----------
  async runLoop() {
    while (this.alive && !this.s.winner) {
      const s = this.s, pl = s.players[s.current];
      const humans = s.players.filter((p) => !p.ai && p.alive);
      if (!pl.ai) {
        if (humans.length > 1 && this.lastHuman !== s.current) { this.board.vis = null; this.board.hiddenIds = null; this.board.dirty = true; await this.handoff(pl); }
        this.lastHuman = s.current;
        this.viewer = s.current; this.refresh();
        this.banner(`Día ${s.day} · ${cmdOf(pl.faction, pl.cmd).name}`, pl.faction, pl.cmd);
        const first = s.units.find((u) => u.owner === s.current) ?? Object.keys(s.props).map((k) => ({ x: k % s.w, y: Math.floor(k / s.w), o: s.props[k].owner })).find((p) => p.o === s.current);
        if (first) { this.board.focus(first.x, first.y); this.cur = { x: first.x, y: first.y }; this.board.cursor = this.cur; this.updateCard(first.x, first.y); }
        if (pl.offer) await this.cardModal();
        this.autoSave();
        this.say('Tu turno. Elige una tropa (toque, clic o Enter); en una fábrica podrás producir.');
        setTimeout(() => this.checkAutoEnd(), 1200);
        await new Promise((r) => (this.endResolve = r));
        if (!this.alive) return;
        await this.do({ type: 'end' });
      } else {
        this.busy = true; this.refresh(); this.banner(`Turno de ${cmdOf(pl.faction, pl.cmd).name}`, pl.faction, pl.cmd); this.say(`Turno de ${FACTIONS[pl.faction].name} (IA ${pl.ai})…`);
        await sleep(400 / this.speed);
        const rnd = this.rnd;
        let guard = 0; this.memo = {};
        while (this.alive && !s.winner && s.current === pl.id && guard++ < 400) {
          const a = nextAction(s, pl.ai, rnd, this.memo);
          await this.do(a);
          if (a.type === 'end') break;
        }
        this.busy = false;
      }
      if (this.alive) this.refresh();
    }
    if (this.alive) this.finish();
  }
  async handoff(pl) {
    await new Promise((res) => {
      this.modal(h('div', { class: 'sheet dlg' }, h('h3', {}, 'Pasa el dispositivo'), portraitImg(pl.faction, 72, pl.cmd), h('p', {}, `Turno de ${cmdOf(pl.faction, pl.cmd).name}. Que nadie más mire la pantalla.`), h('button', { class: 'pri', onclick: () => { this.closeModal(); res(); } }, 'Estoy listo')), true);
    });
  }
  banner(t, f, c) { const b = h('div', { class: 'banner' }, f && portraitImg(f, 64, c), t); $('#hud').append(b); setTimeout(() => b.remove(), 1400 / this.speed); }

  // ---------- Aplicar acción + animar ----------
  async do(a) {
    const s = this.s, snap = new Map(s.units.map((u) => [u.id, { x: u.x, y: u.y, owner: u.owner }]));
    const vis = s.fog ? visibleSet(s, this.viewer) : null;
    const seeTile = (x, y) => !vis || vis.has(idx(s, x, y));
    let ev;
    try { ev = apply(s, a); } catch (e) { this.synth.sfxPlay('error'); toast(e.message); return []; }
    const quick = this.s.players[this.s.current].ai && this.speed >= 4;
    for (const e of ev) {
      if (e.e === 'move') {
        const p = e.path;
        if (!p.some((q) => seeTile(q.x, q.y))) continue;
        this.synth.sfxPlay('move');
        const last = p[p.length - 1], pw = this.prewalk;
        if (pw && pw.id === e.id && pw.x === last.x && pw.y === last.y) { this.board.over.delete(e.id); continue; }
        await this.walk(e.id, p, (quick ? 40 : e.train ? 45 : 90) / this.speed);
        this.board.over.delete(e.id);
      } else if (e.e === 'attack') {
        const d = snap.get(e.def) ?? {}, at = s.units.find((u) => u.id === e.att) ?? snap.get(e.att);
        if (!seeTile(d.x, d.y)) continue;
        this.board.focus && !quick && this.board.popup(d.x, d.y, `-${(e.dmg / 10).toFixed(1)}`, '#ff8a8a');
        this.synth.sfxPlay(e.crit ? 'crit' : 'hit');
        if (e.crit && !quick) this.board.popup(d.x, d.y - 0.4, '¡CRÍTICO!', '#ff4a4a');
        if (e.counterCrit && at && !quick) this.board.popup(at.x, at.y - 0.4, '¡CRÍTICO!', '#ff4a4a');
        for (const rk of e.rank ?? []) { const q = s.units.find((m) => m.id === rk.id); if (q && seeTile(q.x, q.y)) this.board.popup(q.x, q.y - 0.4, `▲ ${RANKS[rk.rank].name}`, '#ffd84a'); }
        if (e.counter && at) this.board.popup(at.x, at.y, `-${(e.counter / 10).toFixed(1)}`, '#ffd08a');
        if (e.burn) { this.board.popup(e.burn.x, e.burn.y - 0.4, '🔥 Bosque arde', '#ff9a4a'); this.board.dirty = true; }
        if (e.killed.length) { for (const id of e.killed) { const q = snap.get(id); const cur = s.units.find((u) => u.id === id); if (q) this.board.boom(q.x, q.y); } this.synth.sfxPlay('boom'); }
        await sleep(450 / this.speed);
      } else if (e.e === 'capture') { const u = s.units.find((q) => q.id === e.id); if (u && seeTile(u.x, u.y)) { this.board.popup(u.x, u.y, `Capturando… ${e.left}`, '#ffe36a'); this.synth.sfxPlay('capture'); await sleep(250 / this.speed); } }
      else if (e.e === 'captured') { this.board.popup(e.x, e.y, e.hq ? '¡Cuartel!' : '¡Capturada!', '#8aff9a'); this.synth.sfxPlay('capture'); await sleep(350 / this.speed); }
      else if (e.e === 'build') this.synth.sfxPlay('build');
      else if (e.e === 'power') { this.synth.sfxPlay('power'); this.banner(`⚡ ${cmdOf(s.players[e.player].faction, s.players[e.player].cmd).power.name}`); await sleep(600 / this.speed); }
      else if (e.e === 'join') { const t = s.units.find((q) => q.id === e.into); if (t) { this.board.popup(t.x, t.y, `Vida ${hpDisplay(t)}${e.refund ? ` · +${e.refund} ₡` : ''}`, '#8aff9a'); } this.synth.sfxPlay('capture'); await sleep(300 / this.speed); }
      else if (e.e === 'weather') { const w = WEATHER[e.kind]; toast(`Cambia el tiempo: ${w.icon} ${w.name}. ${w.desc}`, 2600); this.refresh(); }
      else if (e.e === 'card') { const d = EFFECTS[e.id], who = cmdOf(s.players[e.player].faction, s.players[e.player].cmd).name; this.synth.sfxPlay('card'); this.banner(`🃏 ${d.icon} ${d.name}`); toast(`${who}: ${d.desc}`, 2800); await sleep(700 / this.speed); this.refresh(); }
      else if (e.e === 'order') { const d = EFFECTS[e.id], who = cmdOf(s.players[e.player].faction, s.players[e.player].cmd).name; this.synth.sfxPlay('power'); toast(`${d.icon} ${who}: ${d.name}. ${d.desc}`, 2400); await sleep(350 / this.speed); }
      else if (e.e === 'terrain') { this.board.dirty = true; toast(e.why === 'repair' ? '🛣 La propiedad capturada pavimenta la llanura que la rodea.' : 'El terreno cambia.', 2200); }
      else if (e.e === 'ambush') { toast('¡Emboscada! Una tropa oculta detuvo el avance.'); this.synth.sfxPlay('error'); }
      else if (e.e === 'eliminated') toast(`${FACTIONS[s.players[e.player].faction].name} eliminada`);
    }
    this.prewalk = null; this.board.over.delete(a.id); this.board.dirty = true;
    return ev;
  }

  finish() {
    const s = this.s, w = s.winner;
    const humans = s.players.filter((p) => !p.ai);
    const won = humans.some((p) => p.team === w.team);
    this.synth.sfxPlay(won ? 'win' : 'lose');
    this.profile.game = null;
    const result = { won, reason: w.reason, days: s.day, winnerTeam: w.team };
    this.onEnd(result);
  }
}
