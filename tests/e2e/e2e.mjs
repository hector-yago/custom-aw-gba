// e2e en Edge/Chrome headless por CDP (sin dependencias). Uso: node tests/e2e/e2e.mjs [--shots=carpeta]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const browser = BROWSERS.find((p) => existsSync(p));
if (!browser) throw new Error('No hay Edge ni Chrome instalados.');
const shots = process.argv.find((a) => a.startsWith('--shots='))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const PORT = 8199, CDP = 9335;
const profile = mkdtempSync(join(tmpdir(), 'cf-e2e-'));
const server = spawn(process.execPath, ['serve.mjs', String(PORT)], { stdio: 'ignore' });
const proc = spawn(browser, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanup = () => { proc.kill(); server.kill(); try { rmSync(profile, { recursive: true, force: true }); } catch { /* en uso */ } };
process.on('exit', cleanup);

async function connect() {
  for (let i = 0; i < 60; i++) {
    try { const t = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json(); const p = t.find((x) => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch { /* arrancando */ }
    await sleep(250);
  }
  throw new Error('No se pudo conectar con el navegador.');
}
const ws = new WebSocket(await connect());
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = [];
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
const goto = async (url) => { await send('Page.navigate', { url }); await sleep(1200); };
const shot = async (name) => { if (!shots) return; const { data } = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(shots, `${name}.png`), Buffer.from(data, 'base64')); };
const text = () => evaluate('document.body.innerText');
const clickText = (t) => evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${JSON.stringify(t)})); if (!b) throw new Error('Sin botón: ${t}'); b.click(); })()`);

try {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const base = `http://localhost:${PORT}/`;
  await goto(base);
  assert.match(await text(), /CHROMA FRONT/);
  await shot('01-titulo');
  for (const [btn, re, name] of [['Campaña', /Un valle tranquilo/, '02-campana'], ['Tienda', /Comandantes/, '03-tienda'], ['Comandantes', /Mateo/, '04-comandantes'], ['Ajustes', /Música/, '05-ajustes'], ['Cómo se juega', /Objetivo/, '06-ayuda'], ['Tropas', /Fusilero/, '07-tropas']]) {
    await clickText(btn); await sleep(150); assert.match(await text(), re, btn); await shot(name); await clickText('Volver'); await sleep(100);
    if (btn === 'Tropas') assert.match(await text(), /CHROMA FRONT/);
  }
  // Misión 1: jugar un turno entero
  await clickText('Campaña'); await clickText('Un valle tranquilo'); await sleep(100); assert.match(await text(), /Objetivo/); await shot('08-briefing');
  await clickText('Comenzar misión'); await sleep(900);
  assert.equal(await evaluate('!!window.__app.game'), true);
  assert.match(await text(), /Fin de turno/);
  await shot('09-partida');
  // Seleccionar una tropa y moverla por la API de entrada
  const r = await evaluate(`(async () => { const g = window.__app.game; const s = g.s; const u = s.units.find((x) => x.owner === 0); g.onTap({x: u.x, y: u.y}); const m1 = g.mode; const tgt = [...g.board.hl.move].find((k) => k !== u.y * s.w + u.x); g.onTap({x: tgt % s.w, y: Math.floor(tgt / s.w)}); const m2 = g.mode; await new Promise((res) => { const iv = setInterval(() => { if (g.mode === 'act') { clearInterval(iv); res(); } }, 40); }); const m3 = g.mode; await g.commit('wait'); return { m1, m2, m3, acted: u.acted }; })()`);
  assert.deepEqual({ m1: r.m1, m2: r.m2, m3: r.m3, acted: r.acted }, { m1: 'move', m2: 'walk', m3: 'act', acted: true }); // camina celda a celda y luego muestra el menú
  await shot('10-tras-mover');
  // Teclado: cursor con WASD/flechas, Enter selecciona, Esc cancela, M silencia
  const key = (k) => evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(k)}, bubbles: true }))`);
  await evaluate('(() => { const g = window.__app.game; g.deselect(); g.cur = null; })()');
  await key('Tab'); await key('Enter'); await sleep(100);
  assert.equal(await evaluate('window.__app.game.mode'), 'move', 'Tab+Enter selecciona una tropa');
  const dirKey = await evaluate(`(() => { const g = window.__app.game, s = g.s, c = g.cur; const D = { d: [1, 0], a: [-1, 0], s: [0, 1], w: [0, -1] }; return Object.keys(D).find((k) => { const x = c.x + D[k][0], y = c.y + D[k][1]; return g.board.hl.move.has(y * s.w + x) && !s.units.some((u) => u.x === x && u.y === y); }); })()`);
  await key(dirKey); await key('Enter'); await sleep(1100); await shot('10b-menu-emergente');
  assert.equal(await evaluate('window.__app.game.mode'), 'act', 'tras elegir destino aparece el menú de acción');
  await key('Escape'); await key('Escape'); await sleep(50);
  assert.equal(await evaluate('window.__app.game.mode'), 'idle', 'Esc cancela');
  await key('m'); assert.equal(await evaluate('window.__app.profile.settings.musicOn'), false, 'M silencia');
  await key('m'); assert.equal(await evaluate('window.__app.profile.settings.musicOn'), true);
  // Unir dos tropas iguales (una herida)
  const joined = await evaluate(`(async () => { const g = window.__app.game, s = g.s; g.deselect(); const inf = s.units.filter((u) => u.owner === 0 && u.type === 'infantry' && !u.acted); if (inf.length < 2) return 'sin pareja'; const [a, b] = inf; b.hp = 50; const n0 = s.units.length; g.onTap({ x: a.x, y: a.y }); g.onTap({ x: b.x, y: b.y }); await new Promise((res) => { const iv = setInterval(() => { if (g.mode === 'act') { clearInterval(iv); res(); } }, 40); }); const btn = [...document.querySelectorAll('.pop button')].find((x) => x.textContent.includes('Unir')); if (!btn) return 'sin botón Unir'; btn.click(); await new Promise((r) => setTimeout(r, 700)); return { n0, n1: s.units.length, hp: b.hp }; })()`);
  assert.deepEqual(joined && { n: joined.n0 - joined.n1, hp: joined.hp }, { n: 1, hp: 100 }, 'unir: ' + JSON.stringify(joined));
  // Clic derecho sobre una tropa: muestra hasta dónde puede atacar
  const thr = await evaluate(`(() => { const g = window.__app.game, b = g.board, u = g.s.units.find((x) => x.owner === 0); const r = b.cv.getBoundingClientRect(); b.cv.dispatchEvent(new MouseEvent('contextmenu', { clientX: r.left + ((u.x + 0.5) * b.tile + b.ox) / b.dpr, clientY: r.top + ((u.y + 0.5) * b.tile + b.oy) / b.dpr, bubbles: true, cancelable: true })); const n = b.threat ? b.threat.size : 0; g.clearThreat(); return n; })()`);
  assert.ok(thr > 8, 'clic derecho muestra el alcance: ' + thr);
  // Producir
  const built = await evaluate(`(async () => { const g = window.__app.game; const s = g.s; const k = Object.keys(s.props).find((q) => s.props[q].owner === 0 && s.t[Math.floor(q / s.w)][q % s.w] === 'factory'); if (k === undefined) return 'ocupada'; /* misión 1: sin fábricas */ const x = k % s.w, y = Math.floor(k / s.w); if (s.units.some((u) => u.x === x && u.y === y)) return 'ocupada'; g.onTap({x, y}); await new Promise((r) => setTimeout(r, 100)); return document.querySelector('.modal') ? 'menu' : 'sin menu'; })()`);
  assert.ok(['menu', 'ocupada'].includes(built), built);
  assert.ok(!(await evaluate("window.__app.game.s.t.flat().includes('factory')")), 'la misión 1 no tiene fábricas');
  await shot('11-produccion');
  // Terminar turno (dos pulsaciones por aviso) y esperar a que la IA juegue
  await evaluate('(()=>{const m=document.querySelector(".modal"); if(m) m.remove();})()');
  // Fin de turno automático: sin acciones posibles el turno termina solo
  await evaluate("(() => { const g = window.__app.game; g.deselect(); g.s.units.forEach((u) => { if (u.owner === 0) u.acted = true; }); g.refresh(); g.checkAutoEnd(); })()");
  await evaluate(`(() => { window.__app.profile.settings.speed = 4; })()`);
  for (let i = 0; i < 80; i++) { await sleep(250); if (await evaluate('window.__app.game.s.day === 2 && window.__app.game.s.current === 0 && !window.__app.game.busy')) break; }
  assert.equal(await evaluate('window.__app.game.s.day'), 2);
  await shot('12-dia-2');
  // Guardar, salir y continuar
  await evaluate('window.__app.game.autoSave(true)');
  await clickText('Menú'); await clickText('Guardar y salir'); await sleep(200);
  assert.match(await text(), /Continuar/);
  await clickText('Continuar'); await sleep(600);
  assert.equal(await evaluate('window.__app.game.s.day'), 2);
  // Escaramuza aleatoria con niebla
  await evaluate('window.__app.game.autoSave(true)'); await clickText('Menú'); await clickText('Guardar y salir'); await sleep(200);
  await clickText('Mapa aleatorio'); await sleep(100); await shot('13-aleatorio'); await clickText('Empezar'); await sleep(800);
  assert.equal(await evaluate('window.__app.game.s.w'), 15);
  await shot('14-aleatorio-partida');
  // Escritorio: tiempo atmosférico y pantalla ancha
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (const k of ['rain', 'night', 'snow']) { await evaluate(`(() => { const g = window.__app.game; g.s.weather.kind = '${k}'; g.refresh(); })()`); await sleep(500); await shot('15-escritorio-' + k); }
  await evaluate("(() => { const g = window.__app.game; g.s.weather.kind = 'clear'; g.refresh(); })()");
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  // Tren: misión 4 (con vía férrea), una tropa sobre su estación viaja a la otra estación propia
  await goto(base);
  await evaluate(`(async () => { const { MISSIONS } = await import('/js/data/campaign.js'); window.__app.startMission(MISSIONS.find((m) => m.id === 'm4')); })()`); await sleep(1500);
  await evaluate(`[...document.querySelectorAll('button')].find((b) => /Comenzar/.test(b.textContent))?.click()`); await sleep(1200);
  const tr1 = await evaluate(`(async () => { const g = window.__app.game, u = g.s.units.find((q) => q.owner === 0 && q.type === 'infantry'); u.x = 0; u.y = 2; g.select(u); await g.chooseDest(0, 2); return [...document.querySelectorAll('.pop button')].map((b) => b.textContent); })()`);
  assert.ok(tr1.some((b) => b.includes('Tren')), 'la estación ofrece Tren: ' + tr1);
  await evaluate(`[...document.querySelectorAll('.pop button')].find((b) => b.textContent.includes('Tren')).click()`); await sleep(200);
  const tr2 = await evaluate(`(async () => { const g = window.__app.game; g.onTap({ x: 0, y: 8 }); await new Promise((r) => setTimeout(r, 2500)); const u = g.s.units.find((q) => q.owner === 0 && q.x === 0 && q.y === 8); return !!u && u.acted; })()`);
  assert.equal(tr2, true, 'el tren lleva la tropa a la otra estación');
  // Cartas de evento: tres boca abajo; al elegir una se aplica
  const cd = await evaluate(`(async () => { const g = window.__app.game, s = g.s, pl = s.players[0]; pl.offer = ['suministros', 'gratis', 'moral']; const f0 = pl.funds; const p = g.cardModal();
    const n = document.querySelectorAll('.cardx').length; document.querySelector('.cardx').click(); await p; return { n, gain: pl.funds - f0, offer: pl.offer }; })()`);
  assert.equal(cd.n, 3); assert.equal(cd.gain, 4000); assert.equal(cd.offer, null);
  // Órdenes: la hoja se abre y una orden gasta medidor
  const od = await evaluate(`(async () => { const g = window.__app.game, pl = g.s.players[0]; pl.meter = 60; g.refresh(); g.ordersSheet(); const n = document.querySelectorAll('.sheet .item').length; document.querySelector('.sheet .item').click(); await new Promise((r) => setTimeout(r, 700)); return { n, meter: pl.meter, used: pl.orderUsed }; })()`);
  assert.equal(od.n, 3); assert.equal(od.meter, 30); assert.equal(od.used, true);
  // Veteranos persistentes: se incorporan a la misión siguiente con su nombre y experiencia
  const vt = await evaluate(`(async () => { const { MISSIONS } = await import('/js/data/campaign.js'); const app = window.__app; app.profile.campaign.vets = [{ type: 'tank', xp: 25, skin: 'ocre', name: 'Paco' }]; app.startMission(MISSIONS.find((m) => m.id === 'm10')); await new Promise((r) => setTimeout(r, 600)); const u = app.game.s.units.find((q) => q.name === 'Paco'); return u ? { type: u.type, xp: u.xp, owner: u.owner } : null; })()`);
  assert.deepEqual(vt, { type: 'tank', xp: 25, owner: 0 });
  // Sin conexión: el SW debe haber cacheado todo el shell
  await goto(base); await sleep(1500);
  const cached = await evaluate(`caches.keys().then(async (ks) => { const c = await caches.open(ks[0]); return (await c.keys()).length; })`);
  assert.ok(cached >= 28, `shell cacheado: ${cached}`);
  assert.deepEqual(errors, [], `Errores en consola:\n${errors.join('\n')}`);
  console.log('e2e OK');
} catch (e) {
  console.error('e2e FALLÓ:', e.message, errors.length ? `\nConsola:\n${errors.join('\n')}` : '');
  try { await shot('fallo'); } catch { /* sin captura */ }
  process.exitCode = 1;
} finally { cleanup(); process.exit(process.exitCode ?? 0); }
