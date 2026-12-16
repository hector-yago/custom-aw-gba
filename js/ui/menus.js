// Pantallas de menú: título, campaña, escaramuza/aleatorio, tienda, comandantes, ajustes y ayuda.
import { h, $, money, toast, portraitImg } from './dom.js';
import { FACTIONS, FACTION_IDS, unitName, cmdOf } from '../data/factions.js';
import { RANKS, rankOf } from '../core/rules.js';
import { UNITS, UNIT_IDS } from '../data/units.js';
import { MISSIONS, buildMission } from '../data/campaign.js';
import { SHOP, SKIRMISH_MAPS, PALETTES } from '../data/shop.js';
import { TRACKS } from '../audio/synth.js';
import { generateMap, SIZES } from '../gen/mapgen.js';
import { createState } from '../core/state.js';
import { buy, owned, hasCmd, exportJson, importJson, defaults } from '../store/save.js';
import { VERSION } from '../version.js';
import { WEATHER, WEATHER_IDS } from '../core/weather.js';

const LEVEL_NAMES = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil (sin niebla para la IA)' };
const REWARD = { easy: 150, normal: 250, hard: 400 };

export class Menus {
  constructor(app) { this.app = app; this.root = $('#screen'); }
  get p() { return this.app.profile; }
  show(...kids) { this.root.replaceChildren(...kids); $('#hud').hidden = true; }
  clear() { this.root.replaceChildren(); }
  save() { this.app.persist(); }
  back(to = () => this.title()) { return h('button', { class: 'back', onclick: () => { this.app.synth.sfxPlay('select'); to(); } }, '← Volver'); }
  coinsBadge() { return h('div', { class: 'row' }, h('span', { class: 'chip' }, h('span', { class: 'coins' }, `${this.p.coins} monedas`))); }

  title() {
    const s = this.app.synth; s.unlock(); s.play(this.p.settings.track === 'titulo' ? 'titulo' : 'titulo');
    const g = this.p.game;
    this.app.stopBoard();
    const pending = g ? `Día ${g.state.day} · ${g.meta?.label ?? 'Partida'}` : null;
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' },
      h('div', { class: 'logo' }, 'CHROMA FRONT'), h('p', { class: 'sub' }, 'Estrategia por turnos · Valle Iris'),
      g && h('button', { class: 'pri', onclick: () => this.app.resume() }, `Continuar · ${pending}`),
      h('button', { class: g ? '' : 'pri', onclick: () => this.campaign() }, 'Campaña'),
      h('button', { onclick: () => this.setup('skirmish') }, 'Escaramuza'),
      h('button', { onclick: () => this.setup('random') }, 'Mapa aleatorio'),
      h('button', { onclick: () => this.shop() }, `Tienda · ${this.p.coins} ₡`),
      h('div', { class: 'row' }, h('button', { onclick: () => this.commanders() }, 'Comandantes'), h('button', { onclick: () => this.units() }, 'Tropas')),
      h('div', { class: 'row' }, h('button', { onclick: () => this.settings() }, 'Ajustes'), h('button', { onclick: () => this.help() }, 'Cómo se juega')),
      h('button', { onclick: () => { this.app.toggleAll(); this.title(); } }, this.app.soundOn() ? '🔊 Sonido: activado' : '🔇 Sonido: apagado'),
      h('p', { class: 'mut', style: { textAlign: 'center' } }, `v${VERSION} · datos solo en este dispositivo`))));
  }

  campaign() {
    const done = this.p.campaign.done;
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' }, this.back(), h('h1', {}, 'Campaña'), this.coinsBadge(),
      h('div', { class: 'list' }, ...MISSIONS.map((m, i) => {
        const open = i === 0 || done[MISSIONS[i - 1].id];
        return h('button', { class: 'card', disabled: !open, onclick: () => this.briefing(m) }, h('div', { class: 'item' }, h('div', {}, h('b', {}, `${i + 1}. ${m.name}`), h('div', { class: 'mut' }, open ? `${FACTIONS[m.players[0].faction].name} · ${LEVEL_NAMES[m.level].split(' ')[0]}${m.fog ? ' · niebla' : ''}` : 'Bloqueada: supera la anterior')), h('span', {}, done[m.id] ? h('span', {}, this.p.campaign.ranks?.[m.id] ? h('span', { class: `rank rank-${this.p.campaign.ranks[m.id].rank} sm` }, this.p.campaign.ranks[m.id].rank) : '', ' ✔') : open ? '▶' : '🔒')));
      })))));
  }
  briefing(m) {
    const cmd = cmdOf(m.players[0].faction, m.players[0].cmd);
    this.show(h('div', { class: 'page' }, h('div', { class: 'col dlg' }, this.back(() => this.campaign()), h('h1', {}, m.name),
      h('div', { class: 'card' }, ...m.intro.map((l) => { const f = FACTION_IDS.find((k) => FACTIONS[k].cmds.some((c) => c.name === l.who)); return h('div', { class: 'who-row' }, f && portraitImg(f, 56, FACTIONS[f].cmds.findIndex((c) => c.name === l.who)), h('p', {}, h('span', { class: 'who' }, `${l.who}: `), l.text)); })),
      h('div', { class: 'card' }, h('b', {}, 'Objetivo'), h('p', {}, m.goal), h('p', { class: 'mut' }, `Tiempo: ${WEATHER[m.weather ?? 'clear'].icon} ${WEATHER[m.weather ?? 'clear'].name} (${WEATHER[m.weather ?? 'clear'].desc}) · Comandas: ${cmd.name} (${FACTIONS[m.players[0].faction].name}) · Recompensa: ${m.reward} ₡`)),
      m.id !== 'm1' && (this.p.campaign.vets ?? []).length > 0 && h('div', { class: 'card' }, h('b', {}, '🎖 Veteranos a tu mando'), h('p', { class: 'mut' }, (this.p.campaign.vets).map((v) => `${v.name} (${unitName(v.type, v.skin)}, ${RANKS[rankOf({ xp: v.xp })].name})`).join(' · '))),
      h('button', { class: 'pri', onclick: () => this.app.startMission(m) }, 'Comenzar misión'))));
  }

  // ---------- Escaramuza y aleatorio ----------
  setup(kind) {
    const cfg = this.cfg ??= { n: 2, size: 'medium', seed: Math.floor(Math.random() * 99999), mapId: 'sk-valle', fog: this.p.settings.fogDefault, maxDays: 0, players: [] };
    const unlocked = FACTION_IDS.filter((f) => this.p.unlocked.cmds.includes(f));
    while (cfg.players.length < 4) cfg.players.push({ faction: unlocked[cfg.players.length % unlocked.length], ctl: cfg.players.length === 0 ? 'human' : 'normal' });
    const maps = SKIRMISH_MAPS.filter((m) => this.p.unlocked.maps.includes(m.id));
    if (!maps.some((m) => m.id === cfg.mapId)) cfg.mapId = maps[0].id;
    const rerender = () => this.setup(kind);
    const sel = (opts, val, on) => h('select', { onchange: (e) => { on(e.target.value); } }, ...opts.map(([v, t]) => h('option', { value: v, selected: String(val) === String(v) }, t)));
    const players = cfg.players.slice(0, cfg.n).map((pl, i) => h('div', { class: 'card' }, h('b', {}, `Jugador ${i + 1}`), h('div', { class: 'row' },
      h('label', {}, 'Comandante', sel(unlocked.flatMap((f) => FACTIONS[f].cmds.map((c, i) => [f, i, c]).filter(([, i]) => hasCmd(this.p, f, i)).map(([, i, c]) => [`${f}:${i}`, `${c.name} (${FACTIONS[f].name})`])), `${pl.faction}:${pl.cmd ?? 0}`, (v) => { const [f, i] = v.split(':'); pl.faction = f; pl.cmd = Number(i); })),
      h('label', {}, 'Controla', sel([['human', 'Humano'], ['easy', 'IA fácil'], ['normal', 'IA normal'], ['hard', 'IA difícil']], pl.ctl, (v) => { pl.ctl = v; })))));
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' }, this.back(), h('h1', {}, kind === 'random' ? 'Mapa aleatorio' : 'Escaramuza'), this.coinsBadge(),
      kind === 'random'
        ? h('div', { class: 'card' }, h('div', { class: 'row' }, h('label', {}, 'Tamaño', sel([['small', 'Pequeño 11×9'], ['medium', 'Mediano 15×11'], ['large', 'Grande 19×13']], cfg.size, (v) => { cfg.size = v; })),
          h('label', {}, 'Semilla', h('input', { type: 'number', value: cfg.seed, oninput: (e) => { cfg.seed = Number(e.target.value) || 1; } }))), h('button', { onclick: () => { cfg.seed = Math.floor(Math.random() * 99999); rerender(); } }, '🎲 Otra semilla'), h('p', { class: 'mut' }, 'La misma semilla genera siempre el mismo mapa.'))
        : h('label', {}, 'Mapa', sel(maps.map((m) => [m.id, `${m.name} (${SIZES[m.size].join('×')})`]), cfg.mapId, (v) => { cfg.mapId = v; })),
      h('label', {}, 'Jugadores', sel([[2, '2'], [3, '3'], [4, '4']], cfg.n, (v) => { cfg.n = Number(v); rerender(); })),
      ...players,
      h('div', { class: 'row' }, h('label', {}, 'Niebla de guerra', sel([['0', 'No'], ['1', 'Sí']], cfg.fog ? '1' : '0', (v) => { cfg.fog = v === '1'; })),
        h('label', {}, 'Límite de días', sel([[0, 'Sin límite'], [20, '20'], [30, '30'], [40, '40']], cfg.maxDays, (v) => { cfg.maxDays = Number(v); }))),
      h('label', {}, 'Tiempo', sel([...WEATHER_IDS.map((k) => [k, `${WEATHER[k].icon} ${WEATHER[k].name}`]), ['cycle', '🔀 Cambiante']], cfg.weather ?? 'clear', (v) => { cfg.weather = v; })),
      h('label', {}, 'Fondos iniciales', sel([[0, '0'], [3000, '3.000'], [7000, '7.000']], cfg.funds ?? 3000, (v) => { cfg.funds = Number(v); })),
      h('button', { class: 'pri', onclick: () => this.app.startSkirmish(kind, cfg, REWARD) }, 'Empezar'))));
  }

  // ---------- Tienda ----------
  shop() {
    const sections = [['cmd', 'Facciones'], ['xcmd', 'Comandantes extra'], ['map', 'Mapas'], ['palette', 'Paletas'], ['music', 'Música']];
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' }, this.back(), h('h1', {}, 'Tienda'), h('div', { class: 'card' }, h('span', { class: 'coins' }, `${this.p.coins} monedas`), h('div', { class: 'mut' }, 'Se ganan jugando: victorias en campaña y escaramuza. No hay dinero real.')),
      ...sections.map(([k, t]) => h('div', { class: 'list' }, h('h3', {}, t), ...SHOP.filter((i) => i.kind === k).map((i) => {
        const has = owned(this.p, i);
        return h('div', { class: 'card item' }, h('div', {}, h('b', {}, i.name), h('div', { class: 'mut' }, i.desc)),
          h('button', { class: has ? '' : 'pri', disabled: has || this.p.coins < i.price, onclick: () => { const r = buy(this.p, i); if (r === 'ok') { this.app.synth.sfxPlay('buy'); this.save(); toast(`Comprado: ${i.name}`); this.shop(); } } }, has ? 'Tuyo' : money(i.price).replace('₡', '₡')));
      }))))));
  }

  // ---------- Fichas ----------
  commanders() {
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' }, this.back(), h('h1', {}, 'Comandantes'),
      ...FACTION_IDS.flatMap((f) => FACTIONS[f].cmds.map((c, ci) => {
        const F = FACTIONS[f], has = hasCmd(this.p, f, ci);
        return h('div', { class: 'card' }, h('div', { class: 'who-row' }, portraitImg(f, 72, ci), h('div', {},
          h('h3', {}, c.name, h('span', { class: 'chip', style: { marginLeft: '8px' } }, has ? F.name : this.p.unlocked.cmds.includes(f) ? '🔒 Extra en la tienda' : '🔒 En la tienda')),
          h('div', { class: 'mut' }, `“${c.title}” · ${c.style}`), h('p', {}, c.bio), h('p', {}, h('b', {}, '＋ '), c.pros), h('p', {}, h('b', {}, '－ '), c.cons),
          h('p', {}, h('b', {}, `⚡ ${c.power.name}: `), c.power.desc, ' (se carga infligiendo y recibiendo daño)'))));
      })))));
  }
  units() {
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' }, this.back(), h('h1', {}, 'Tropas'),
      ...UNIT_IDS.map((t) => { const d = UNITS[t]; return h('div', { class: 'card' }, h('div', { class: 'item' }, h('b', {}, d.name), h('span', { class: 'coins' }, money(d.cost))), h('div', { class: 'mut' }, `${d.desc} · Mov ${d.mv} (${{ foot: 'a pie', tread: 'oruga', wheel: 'ruedas', air: 'aire', sea: 'mar' }[d.move]}) · Visión ${d.vis} · Alcance ${d.range[0]}–${d.range[1]}${d.capture ? ' · Captura' : ''}${d.indirect ? ' · Indirecta' : ''}`)); }))));
  }

  // ---------- Ajustes ----------
  settings() {
    const st = this.p.settings, syn = this.app.synth;
    const slider = (label, key) => h('label', {}, `${label}: ${Math.round(st[key] * 100)}%`, h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: st[key], oninput: (e) => { st[key] = Number(e.target.value); this.app.applyAudio(); }, onchange: () => { this.save(); this.settings(); syn.sfxPlay('select'); } }));
    const tracks = Object.keys(TRACKS).filter((k) => k === 'titulo' || this.p.unlocked.music.includes(k));
    const pals = Object.keys(PALETTES).filter((k) => this.p.unlocked.palettes.includes(k));
    const persist = this.p.persisted;
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' }, this.back(), h('h1', {}, 'Ajustes'),
      h('div', { class: 'row' }, h('button', { class: st.musicOn === false ? 'warn' : '', onclick: () => { this.app.toggleSound('music'); this.settings(); } }, st.musicOn === false ? '🔇 Música: apagada' : '🎵 Música: activada'), h('button', { class: st.sfxOn === false ? 'warn' : '', onclick: () => { this.app.toggleSound('sfx'); this.settings(); } }, st.sfxOn === false ? '🔇 Efectos: apagados' : '🔊 Efectos: activados')),
      slider('Volumen de música', 'music'), slider('Volumen de efectos', 'sfx'),
      h('label', {}, 'Pista de batalla', h('select', { onchange: (e) => { st.track = e.target.value; this.save(); syn.play(st.track); } }, ...tracks.filter((k) => k !== 'titulo').map((k) => h('option', { value: k, selected: st.track === k }, TRACKS[k].name)))),
      h('label', {}, 'Velocidad de la IA', h('select', { onchange: (e) => { st.speed = Number(e.target.value); this.save(); } }, ...[[1, 'Normal'], [2, 'Rápida'], [4, 'Muy rápida']].map(([v, t]) => h('option', { value: v, selected: st.speed === v }, t)))),
      h('label', {}, 'Paleta de equipos', h('select', { onchange: (e) => { st.palette = e.target.value; this.save(); } }, ...pals.map((k) => h('option', { value: k, selected: st.palette === k }, k)))),
      h('label', {}, 'Niebla por defecto en escaramuza', h('select', { onchange: (e) => { st.fogDefault = e.target.value === '1'; this.cfg = null; this.save(); } }, h('option', { value: '0', selected: !st.fogDefault }, 'No'), h('option', { value: '1', selected: st.fogDefault }, 'Sí'))),
      h('div', { class: 'card' }, h('b', {}, 'Tus datos'), h('p', { class: 'mut' }, `Almacenamiento persistente: ${persist == null ? 'sin comprobar' : persist ? 'concedido' : 'no concedido (instala la app en la pantalla de inicio)'}.`),
        h('div', { class: 'row' }, h('button', { onclick: () => this.exportData() }, 'Exportar copia'), h('button', { onclick: () => this.importData() }, 'Importar copia')),
        h('button', { class: 'warn', onclick: () => { if (confirm('Se borrará todo el progreso y las compras. ¿Seguro?')) { this.app.profile = defaults(); this.app.persist(); this.title(); } } }, 'Borrar todo el progreso')))));
  }
  exportData() {
    const blob = new Blob([exportJson(this.p)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `chroma-front-${new Date().toISOString().slice(0, 10)}.json` }); document.body.append(a); a.click(); a.remove();
  }
  importData() {
    const inp = h('input', { type: 'file', accept: 'application/json,.json', onchange: async (e) => { try { const f = e.target.files[0]; this.app.profile = importJson(await f.text()); this.app.persist(); toast('Copia importada'); this.settings(); } catch (err) { toast(`No se pudo importar: ${err.message}`, 3000); } } });
    inp.click();
  }

  help() {
    const P = (t, ...b) => h('div', { class: 'card' }, h('h3', {}, t), ...b.map((x) => h('p', {}, x)));
    this.show(h('div', { class: 'page' }, h('div', { class: 'col' }, this.back(), h('h1', {}, 'Cómo se juega'),
      P('Objetivo', 'Destruye todas las tropas enemigas o captura su cuartel. Cada misión indica su objetivo.'),
      P('Tu turno', 'Toca una tropa → toca una casilla azul para moverla → elige Atacar, Capturar o Esperar. Toca una fábrica (o puerto) tuya vacía para producir tropas con tus fondos.'),
      P('Experiencia y críticos', 'Cada ataque o defensa da experiencia. Con ella la tropa sube de rango (Curtido, Veterano, Élite; se ven galones dorados): +5 % de ataque y defensa por rango y más probabilidad de golpe crítico (daño x1,5): 4 % de base, hasta 22 % en Élite. Matar da bonus. Al unir tropas se promedia la experiencia.'),
      P('Cartas de evento', 'Cada 5 días, al empezar tu turno, aparecen tres cartas boca abajo. Elige una y se descubre: puede darte dinero, fabricar gratis un turno, subir los precios para todos (inflación), cambiar el clima, curar tus tropas, reforzar tu flota o darte visión total.'),
      P('Órdenes', 'Una por turno, con el botón 📜 (tecla O): se te ofrecen tres y cada una cuesta el 30 % del medidor de poder (marcha forzada, parapeto, carga, racionamiento, auxilio médico o vigía).'),
      P('Suministro', 'Tus tropas de tierra rinden un 15 % menos si quedan a más de 3 casillas de tus propiedades o a más de 2 de una carretera/vía conectada con ellas (marca ⛽). Un enemigo sobre la carretera corta el suministro.'),
      P('Frente cambiante', 'Capturar una propiedad pavimenta la llanura contigua que toque una carretera. La artillería y los bombarderos queman el bosque donde hacen 3 o más de daño (no con lluvia ni nieve).'),
      P('Facciones y fábricas de origen', 'Hay 10 facciones: humanas, no muertos, alienígenas, orcos, máquinas, piratas y elfos. Cada fábrica o puerto lleva la insignia de su facción de origen (esquina superior izquierda) y produce SUS tropas, con sus nombres, aspecto y precios. Si capturas la fábrica de otra facción, produces las tropas de ella para tu bando. Las fábricas neutrales pasan a producir las de quien las captura.'),
      P('Veteranos', 'Las tropas con experiencia (Curtido o más) que sobreviven a una misión de campaña tienen nombre y se unen a tu ejército en la siguiente (hasta 6).'),
      P('Tren', 'Las estaciones son propiedades (dan ingresos y se capturan). Una tropa de tierra sobre una estación tuya puede elegir 🚂 Tren y viajar por la vía a otra estación tuya libre conectada; gasta la acción. Un enemigo sobre la vía la corta.'),
      P('Unir tropas', 'Mueve una tropa sobre otra igual de tu ejército que esté herida y elige Unir: suman su vida (máximo 10) y el sobrante se te devuelve en fondos.'),
      P('Fin de turno', 'En tu turno puedes mover tropas, producir y usar el poder en el orden que quieras. Cuando no te queda ninguna acción posible, el turno termina solo.'),
      P('Dinero', 'Cada ciudad, fábrica, puerto o cuartel que posees da 1.000 al inicio de tu turno. Los fusileros y lanzacohetes capturan: dos turnos seguidos con vida alta.'),
      P('Combate', 'El daño depende de la tropa, la vida, el terreno (★ defensa) y tu comandante. El que sobrevive contraataca (las tropas de largo alcance no). Un mortero no dispara tras moverse.'),
      P('Niebla', 'Con niebla solo ves lo que tus tropas y propiedades alcanzan. El bosque oculta tropas salvo de cerca. Un enemigo oculto puede detener tu avance (emboscada).'),
      P('Poder', 'Infligir y recibir daño carga la barra. Con ella llena, activa el poder de tu comandante: dura hasta tu próximo turno.'),
      P('Reparación', 'Una tropa herida sobre una propiedad propia recupera hasta 2 de vida al inicio de tu turno, pagando una parte de su coste.'),
      P('Teclado (PC)', 'Flechas o WASD: mover el cursor (o elegir en los menús). Enter, Espacio o J: confirmar. Esc, Retroceso o K: cancelar/atrás/menú. Tab: siguiente tropa sin mover. E: fin de turno. P: poder. M: silenciar. F: pantalla completa. R: encuadrar el mapa. + / −: zoom.'),
      P('Tiempo', 'Cada misión tiene su tiempo (icono arriba): lluvia y nieve frenan a ruedas y orugas, la noche y la bruma reducen la visión con niebla, el viento frena a los aviones y empuja a los barcos. Algunos mapas cambian de tiempo cada pocos días.'),
      P('Cámara', 'Arrastra para desplazar y pellizca para acercar. El botón Encuadrar (o la tecla R) vuelve a mostrar el mapa entero. En PC, el botón de pantalla completa (o F) oculta las barras del navegador.'))));
  }
}
