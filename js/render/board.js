// Tablero en Canvas: cámara (arrastrar/pellizcar), terreno, tropas, niebla, resaltados y animaciones.
import { unitSprite, terrainTile, propTile } from './sprites.js';
import { UNITS } from '../data/units.js';
import { TERRAIN } from '../data/terrain.js';
import { FACTIONS, NEUTRAL } from '../data/factions.js';
import { PALETTES } from '../data/shop.js';
import { idx, hpDisplay, rankOf } from '../core/rules.js';

export class Board {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.z = 3; this.ox = 0; this.oy = 0; // z = píxeles de pantalla por píxel de sprite (tile = 16 z)
    this.hl = { move: new Set(), attack: new Set(), path: [] };
    this.inset = { t: 0, b: 0, l: 0, r: 0 }; this.sel = null; this.cursor = null; this.vis = null; this.state = null; this.palette = 'base';
    this.over = new Map(); this.fx = []; this.popups = []; this.frame = 0; this.dirty = true;
    this.resize();
    const loop = () => { this.frame++; if (this.dirty || this.fx.length || this.popups.length || this.frame % 20 === 0 || this.hl.move.size || this.hl.attack.size || this.threat || this.sel || (this.state && (this.state.weather?.kind ?? 'clear') !== 'clear' && this.state.weather.kind !== 'night')) this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  teamStyle(owner) {
    if (owner < 0) return { color: NEUTRAL, dark: '#5a5f66', light: '#c4c8cc' };
    const f = this.state.players[owner].faction;
    const base = FACTIONS[f];
    const pal = PALETTES[this.palette]?.[f];
    return { color: pal ?? base.color, dark: base.dark, light: base.light };
  }
  setState(s) { this.state = s; this.fit(); this.dirty = true; }
  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.cv.width = Math.floor(this.cv.clientWidth * dpr); this.cv.height = Math.floor(this.cv.clientHeight * dpr);
    this.dpr = dpr; if (this.state) this.fit(); this.dirty = true;
  }
  get tile() { return 16 * this.z * this.dpr; }
  /** Zona del lienzo que no tapa el HUD, en píxeles de dispositivo. */
  get area() { const d = this.dpr, n = this.inset; return { l: n.l * d, t: n.t * d, w: this.cv.width - (n.l + n.r) * d, h: this.cv.height - (n.t + n.b) * d }; }
  setInset(t, bo) { if (this.inset.t === t && this.inset.b === bo) return; this.inset = { ...this.inset, t, b: bo }; if (this.state) { this.fit(); this.dirty = true; } }
  fit() {
    const s = this.state, A = this.area, pad = 10 * this.dpr;
    const zx = (A.w - pad * 2) / (s.w * 16), zy = (A.h - pad * 2) / (s.h * 16);
    this.zMin = Math.min(zx, zy) / this.dpr;
    this.z = Math.max(this.zMin, Math.min(this.z, 8));
    if (!this.fitted) { this.z = Math.max(this.zMin, Math.min(zx / this.dpr, 3.2)); this.fitted = true; }
    this.center();
  }
  center() {
    const s = this.state, A = this.area, pad = 10 * this.dpr, tw = s.w * this.tile, th = s.h * this.tile;
    this.ox = tw <= A.w - pad * 2 ? A.l + (A.w - tw) / 2 : Math.min(A.l + pad, Math.max(A.l + A.w - tw - pad, this.ox));
    this.oy = th <= A.h - pad * 2 ? A.t + (A.h - th) / 2 : Math.min(A.t + pad, Math.max(A.t + A.h - th - pad, this.oy));
  }
  pan(dx, dy) { this.ox += dx * this.dpr; this.oy += dy * this.dpr; this.center(); this.dirty = true; this.onView?.(); }
  zoomAt(factor, cx, cy) {
    const nz = Math.max(this.zMin, Math.min(8, this.z * factor));
    const k = nz / this.z; const px = cx * this.dpr, py = cy * this.dpr;
    this.ox = px - (px - this.ox) * k; this.oy = py - (py - this.oy) * k; this.z = nz; this.center(); this.dirty = true; this.onView?.();
  }
  toTile(cx, cy) {
    const x = Math.floor((cx * this.dpr - this.ox) / this.tile), y = Math.floor((cy * this.dpr - this.oy) / this.tile);
    return x >= 0 && y >= 0 && x < this.state.w && y < this.state.h ? { x, y } : null;
  }
  /** Desplaza la cámara lo justo para que (x, y) quede a la vista, lejos de los bordes y del panel inferior. */
  reveal(x, y) {
    const T = this.tile, A = this.area, m = T * 1.2, px = x * T + this.ox, py = y * T + this.oy;
    if (px < A.l + m) this.ox += A.l + m - px; else if (px + T > A.l + A.w - m) this.ox -= px + T - (A.l + A.w - m);
    if (py < A.t + m) this.oy += A.t + m - py; else if (py + T > A.t + A.h - m) this.oy -= py + T - (A.t + A.h - m);
    this.center(); this.dirty = true; this.onView?.();
  }
  focus(x, y) { const A = this.area; this.ox = A.l + A.w / 2 - (x + 0.5) * this.tile; this.oy = A.t + A.h / 2 - (y + 0.5) * this.tile; this.center(); this.dirty = true; }
  popup(x, y, text, color = '#fff') { this.popups.push({ x, y, text, color, t: 0 }); }
  boom(x, y) { this.fx.push({ x, y, t: 0 }); }

  draw() {
    const s = this.state, g = this.g; if (!s) return;
    this.dirty = false;
    const T = this.tile;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0e1424'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.fillStyle = '#131b30'; for (let yy = 0; yy < this.cv.height; yy += 24 * this.dpr) for (let xx = (yy / (24 * this.dpr)) % 2 ? 12 * this.dpr : 0; xx < this.cv.width; xx += 24 * this.dpr) g.fillRect(xx, yy, 2 * this.dpr, 2 * this.dpr);
    const fw = 3 * this.dpr; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(this.ox - fw + fw * 1.5, this.oy - fw + fw * 1.5, s.w * T + fw * 2, s.h * T + fw * 2);
    g.fillStyle = '#f4f0d0'; g.fillRect(this.ox - fw - 1, this.oy - fw - 1, s.w * T + fw * 2 + 2, s.h * T + fw * 2 + 2); g.fillStyle = '#1c2233'; g.fillRect(this.ox - fw + 1, this.oy - fw + 1, s.w * T + fw * 2 - 2, s.h * T + fw * 2 - 2);
    g.save(); g.translate(this.ox, this.oy); g.beginPath(); g.rect(0, 0, s.w * T, s.h * T); g.clip();
    const anim = Math.floor(this.frame / 30) % 2;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const id = s.t[y][x];
      const nb = [s.t[y - 1]?.[x], s.t[y]?.[x + 1], s.t[y + 1]?.[x], s.t[y]?.[x - 1]];
      if (id === 'river') [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => { if (nb[i] === 'road' && ['river', 'sea'].includes(s.t[y + 2 * dy]?.[x + 2 * dx])) nb[i] = 'river'; }); // el río pasa bajo los puentes
      g.drawImage(terrainTile(id, (x * 7 + y * 13) % 5, nb, anim), x * T, y * T, T, T);
      const pr = s.props[idx(s, x, y)];
      if (pr) {
        const st = this.teamStyle(pr.owner);
        if (TERRAIN[id].prop) g.drawImage(propTile(id, st, pr.origin ?? '', pr.origin ? FACTIONS[pr.origin] : null), x * T, y * T, T, T);
        if (pr.cap < 20) { g.fillStyle = '#000a'; g.fillRect(x * T, (y + 0.85) * T, T, T * 0.15); g.fillStyle = '#ffd84a'; g.fillRect(x * T, (y + 0.85) * T, T * pr.cap / 20, T * 0.15); }
      }
    }
    // resaltados
    const hl = (set, fill, stroke) => { for (const k of set) { const x = k % s.w, y = Math.floor(k / s.w); g.fillStyle = fill; g.fillRect(x * T, y * T, T, T); g.strokeStyle = stroke; g.lineWidth = Math.max(1, T / 16); g.strokeRect(x * T + 1, y * T + 1, T - 2, T - 2); } };
    const pulse = 0.5 + 0.5 * Math.sin(this.frame / 9);
    hl(this.hl.move, `rgba(70,150,255,${0.28 + pulse * 0.14})`, `rgba(170,215,255,${0.7 + pulse * 0.3})`);
    hl(this.threat ?? [], 'rgba(255,60,60,.34)', 'rgba(255,150,150,.85)');
    hl(this.hl.attack, `rgba(255,60,60,${0.32 + pulse * 0.16})`, 'rgba(255,170,170,.95)');
    if (this.hl.path.length > 1) { // flecha de ruta con cuadraditos
      const P = this.hl.path, q = Math.max(2, T / 8);
      P.forEach((p, i) => { if (!i) return; const cx = (p.x + 0.5) * T, cy = (p.y + 0.5) * T; g.fillStyle = '#1c2233'; g.fillRect(cx - q * 1.4, cy - q * 1.4, q * 2.8, q * 2.8); g.fillStyle = i === P.length - 1 ? '#f8d838' : '#ffffff'; g.fillRect(cx - q, cy - q, q * 2, q * 2); });
    }
    // tropas
    const units = [...s.units].sort((a, b) => a.y - b.y);
    const me = this.viewer;
    for (const u of units) {
      if (this.hiddenIds?.has(u.id)) continue;
      const o = this.over.get(u.id);
      const ux = o?.x ?? u.x, uy = o?.y ?? u.y;
      const st = this.teamStyle(u.owner);
      const bob = (!u.acted && !o) ? (Math.floor((this.frame + u.id * 19) / 28) % 2 ? -T / 16 : 0) : (o ? -Math.abs(Math.sin((ux + uy) * Math.PI)) * T * 0.12 : 0);
      const air = UNITS[u.type].move === 'air', lift = air ? T * 0.06 : 0;
      g.fillStyle = 'rgba(28,34,51,.3)'; g.beginPath(); g.ellipse((ux + 0.5) * T, (uy + 0.9) * T, T * (air ? 0.2 : 0.34), T * 0.06, 0, 0, 7); g.fill();
      const done = u.acted && u.owner === s.current && !o, step = o ? (Math.floor(this.frame / 5) % 2 ? 'walk' : '') : '';
      g.drawImage(unitSprite(u.type, st, done ? 'done' : step, u.skin), ux * T, uy * T + bob - lift, T, T);
      g.globalAlpha = 1;
      if (u.hp < 100) { const n = hpDisplay(u); g.fillStyle = '#14171f'; g.fillRect((ux + 0.58) * T, (uy + 0.68) * T, T * 0.4, T * 0.3); g.fillStyle = '#fff'; g.font = `bold ${Math.floor(T * 0.26)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), (ux + 0.78) * T, (uy + 0.84) * T); }
      if (u.sup === false && u.owner === s.current) { g.fillStyle = '#14171f'; g.fillRect((ux + 0.74) * T, (uy + 0.04) * T, T * 0.22, T * 0.22); g.fillStyle = '#ff6a4a'; g.fillRect((ux + 0.78) * T, (uy + 0.08) * T, T * 0.14, T * 0.14); }
      // rango: galones dorados apilados arriba a la izquierda
      for (let q = 0; q < rankOf(u); q++) { const cx = (ux + 0.2) * T, cy = (uy + 0.14) * T + q * T * 0.13, w = T * 0.12; g.fillStyle = '#14171f'; g.beginPath(); g.moveTo(cx - w - 1, cy + w * 0.5 + 1); g.lineTo(cx, cy - w * 0.6 - 1); g.lineTo(cx + w + 1, cy + w * 0.5 + 1); g.closePath(); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(cx - w, cy + w * 0.5); g.lineTo(cx, cy - w * 0.6); g.lineTo(cx + w, cy + w * 0.5); g.closePath(); g.fill(); }
      // marca de color-ciego: contorno con forma distinta por jugador
      g.fillStyle = st.color; const m = T * 0.14; const bx = ux * T + T * 0.02, by = uy * T + T * 0.02;
      if (u.owner % 4 === 0) g.fillRect(bx, by, m, m);
      else if (u.owner % 4 === 1) { g.beginPath(); g.moveTo(bx, by + m); g.lineTo(bx + m / 2, by); g.lineTo(bx + m, by + m); g.fill(); }
      else if (u.owner % 4 === 2) { g.beginPath(); g.arc(bx + m / 2, by + m / 2, m / 2, 0, 7); g.fill(); }
      else { g.beginPath(); g.moveTo(bx + m / 2, by); g.lineTo(bx + m, by + m / 2); g.lineTo(bx + m / 2, by + m); g.lineTo(bx, by + m / 2); g.fill(); }
    }
    if (this.cursor && this.kb) { const c = this.cursor, p = (Math.sin(this.frame / 8) + 1) / 2, m = T * (0.04 + p * 0.04), L = T * 0.28; g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, T / 9); g.lineCap = 'square'; for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) { const x0 = (c.x + cx) * T + sx * m, y0 = (c.y + cy) * T + sy * m; g.beginPath(); g.moveTo(x0 + sx * L, y0); g.lineTo(x0, y0); g.lineTo(x0, y0 + sy * L); g.stroke(); } }
    if (this.sel) { g.strokeStyle = '#ffd84a'; g.lineWidth = Math.max(2, T / 10); g.strokeRect(this.sel.x * T + 1, this.sel.y * T + 1, T - 2, T - 2); }
    if (this.ghost) { g.globalAlpha = 0.75; const st = this.teamStyle(this.ghost.owner); g.drawImage(unitSprite(this.ghost.type, st, '', this.ghost.skin), this.ghost.x * T, this.ghost.y * T, T, T); g.globalAlpha = 1; }
    // daño previsto
    for (const [k, txt] of this.preview ?? []) { const x = k % s.w, y = Math.floor(k / s.w); g.fillStyle = '#14171fd0'; g.fillRect(x * T + T * 0.05, y * T + T * 0.05, T * 0.9, T * 0.3); g.fillStyle = '#ffe36a'; g.font = `bold ${Math.floor(T * 0.24)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, (x + 0.5) * T, (y + 0.2) * T); }
    // niebla
    if (this.vis) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!this.vis.has(idx(s, x, y))) { g.fillStyle = 'rgba(8,12,22,.62)'; g.fillRect(x * T, y * T, T, T); }
    // efectos
    for (const f of this.fx) { f.t++; const k = f.t / 18, cx = (f.x + 0.5) * T, cy = (f.y + 0.5) * T, sz = Math.max(2, T * 0.17 * (1.1 - k)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.4, r = k * T * 0.62 * (i % 2 ? 0.8 : 1); g.fillStyle = ['#ffffff', '#f8d838', '#f89038', '#e04838'][(i + Math.floor(f.t / 3)) % 4]; g.fillRect(cx + Math.cos(a) * r - sz / 2, cy + Math.sin(a) * r - sz / 2, sz, sz); } g.fillStyle = k < 0.5 ? '#fff6c0' : '#f89038'; const c0 = T * 0.3 * (1 - k * 0.6); g.fillRect(cx - c0 / 2, cy - c0 / 2, c0, c0); }
    this.fx = this.fx.filter((f) => f.t < 18);
    for (const p of this.popups) { p.t++; g.fillStyle = p.color; g.strokeStyle = '#14171f'; g.lineWidth = 3; g.font = `bold ${Math.floor(T * 0.34)}px sans-serif`; g.textAlign = 'center'; const y = (p.y + 0.3) * T - p.t * T * 0.012; g.strokeText(p.text, (p.x + 0.5) * T, y); g.fillText(p.text, (p.x + 0.5) * T, y); }
    this.popups = this.popups.filter((p) => p.t < 45);
    g.restore();
    this.drawWeather(g);
  }

  /** Efectos de tiempo en pantalla: lluvia, nieve, niebla, viento y noche. */
  drawWeather(g) {
    const k = this.state.weather?.kind ?? 'clear', W = this.cv.width, H = this.cv.height, d = this.dpr, f = this.frame;
    if (k === 'clear') return;
    const A = this.area, x0 = this.ox, y0 = this.oy, w = this.state.w * this.tile, h = this.state.h * this.tile;
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    const rnd = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    if (k === 'night') { g.fillStyle = 'rgba(12,20,70,.42)'; g.fillRect(x0, y0, w, h); }
    else if (k === 'mist') { g.fillStyle = 'rgba(225,232,245,.30)'; g.fillRect(x0, y0, w, h); for (let i = 0; i < 6; i++) { const px = x0 + ((rnd(i, 1) * w + f * (0.25 + rnd(i, 2) * 0.3) * d) % (w + 200 * d)) - 100 * d; g.fillStyle = 'rgba(240,244,252,.16)'; g.fillRect(px, y0 + rnd(i, 3) * h, 160 * d, 26 * d); } }
    else if (k === 'rain') { g.fillStyle = 'rgba(40,60,100,.18)'; g.fillRect(x0, y0, w, h); g.strokeStyle = 'rgba(190,215,255,.75)'; g.lineWidth = Math.max(1, d); g.beginPath(); for (let i = 0; i < 90; i++) { const px = x0 + ((rnd(i, 4) * (w + 60 * d) + f * 3 * d) % (w + 60 * d)), py = y0 + ((rnd(i, 5) * h + f * 14 * d + i * 37) % h); g.moveTo(px, py); g.lineTo(px - 4 * d, py + 11 * d); } g.stroke(); }
    else if (k === 'snow') { g.fillStyle = 'rgba(230,240,255,.14)'; g.fillRect(x0, y0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const px = x0 + ((rnd(i, 6) * w + Math.sin((f + i * 9) / 30) * 12 * d + w) % w), py = y0 + ((rnd(i, 7) * h + f * 1.6 * d + i * 11) % h); g.fillRect(px, py, 2 * d, 2 * d); } }
    else if (k === 'wind') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, d); g.beginPath(); for (let i = 0; i < 16; i++) { const py = y0 + rnd(i, 8) * h, px = x0 + ((rnd(i, 9) * w + f * (5 + rnd(i, 10) * 4) * d) % (w + 80 * d)) - 40 * d, l = (24 + rnd(i, 11) * 30) * d; g.moveTo(px, py); g.lineTo(px + l, py + Math.sin(f / 12 + i) * 3 * d); } g.stroke(); }
    g.restore();
  }
}
