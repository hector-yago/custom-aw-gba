// Campaña: 8 misiones con historia propia. Todos los mapas están hechos a mano (ver campaign-maps.js) + ejércitos iniciales.
// Tú eres siempre el jugador 1. `cmd` = índice del comandante en FACTIONS[f].cmds (el nombre de `intro.who` debe ser el suyo). `extra`: tropas iniciales de cada bando en desplazamientos (dx,dy) respecto a su cuartel.
import { generateMap } from '../gen/mapgen.js';
import { m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15, m16 } from './campaign-maps.js';

/** Misión 1 hecha a mano: río de borde a borde (solo se cruza por el puente) y carreteras que llevan a cada ciudad. */
function valley() {
  const W = 13, H = 9, g = Array.from({ length: H }, () => Array(W).fill('.')), o = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, ch, own) => { g[y][x] = ch; if (own) o[y][x] = own; };
  // Bosques: dan cobertura a los flancos y a la entrada de cada base.
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [12, 8], [11, 8], [12, 7], [0, 7], [0, 8], [1, 8], [12, 0], [12, 1], [11, 0], [3, 2], [9, 6], [3, 6], [9, 2], [5, 1], [7, 7], [5, 7], [7, 1]]) set(x, y, 'f');
  // Montañas: custodian el puente (4 de defensa). Quien las ocupa domina el cruce.
  for (const [x, y] of [[5, 3], [5, 5], [7, 3], [7, 5]]) set(x, y, 'm');
  for (let y = 0; y < H; y++) set(6, y, 'r');
  for (let x = 2; x <= 10; x++) set(x, 4, '=');
  for (const [x, y] of [[4, 2], [4, 3], [4, 5], [4, 6], [8, 2], [8, 3], [8, 5], [8, 6], [2, 5], [10, 3]]) set(x, y, '=');
  // Sin fábricas: en esta misión solo hay que aprender a mover, atacar y capturar con las tropas que ya tienes.
  set(1, 4, 'H', '1'); set(11, 4, 'H', '2');
  set(2, 3, 'c', '1'); set(10, 5, 'c', '2'); set(2, 6, 'c', '1'); set(10, 2, 'c', '2');
  for (const [x, y] of [[4, 1], [4, 7], [8, 1], [8, 7]]) set(x, y, 'c');
  const inf = (o2, x, y) => ({ t: 'infantry', o: o2, x, y });
  const units = [inf(0, 3, 3), inf(0, 3, 5), inf(0, 2, 4), { t: 'bazooka', o: 0, x: 3, y: 4 }, inf(1, 9, 5), inf(1, 9, 3), inf(1, 10, 4), { t: 'bazooka', o: 1, x: 9, y: 4 }];
  return { name: 'Un valle tranquilo', rows: g.map((r) => r.join('')), own: o.map((r) => r.join('')), units, hqs: [{ x: 1, y: 4 }, { x: 11, y: 4 }] };
}

const T = (who, text) => ({ who, text });
export const MISSIONS = [
  { id: 'm1', name: 'Un valle tranquilo', size: 'small', seed: 4, hand: valley, weather: 'clear', sea: false, fog: false, level: 'easy', reward: 300,
    players: [{ faction: 'ocre', cmd: 0 }, { faction: 'cobalto', cmd: 0 }], rules: { maxDays: 30 },
    goal: 'Captura el cuartel enemigo o destruye todas sus tropas. No hay fábricas: juegas con lo que tienes.',
    intro: [T('Mateo', 'Nadie pidió esta guerra, pero el Valle Iris no se defiende solo. Fusileros, adelante.'), T('Mateo', 'Hoy no hay fábricas: aprende a mover, atacar y capturar. Las montañas junto al puente dan 4 estrellas de defensa; el río solo se cruza por el puente. Toca una tropa para moverla.')],
    win: 'El primer frente cae. El valle respira.', lose: 'Nos han echado del valle... otra vez.' },
  { id: 'm2', hand: m2, weather: 'clear', name: 'Rutas de suministro', size: 'medium', seed: 12, sea: false, fog: false, level: 'easy', reward: 400,
    players: [{ faction: 'ocre', cmd: 1 }, { faction: 'cobalto', cmd: 1 }], rules: { maxDays: 30 }, extra: [{ o: 0, t: 'tank', dx: 3, dy: 2 }],
    goal: 'Derrota a los Acorazados Cobalto antes del día 30.',
    intro: [T('Brígida', 'Los Cobalto controlan las carreteras. Sin ellas no hay comida ni munición.'), T('Brígida', 'Esta vez hay fábricas: toca una vacía y tuya para producir. Los tanques golpean fuerte pero cuestan caro; los lanzacohetes son la respuesta barata.')],
    win: 'Las rutas son nuestras. Se acabó el hambre.', lose: 'Sin suministros, el frente se rinde.' },
  { id: 'm3', hand: m3, weather: 'rain', name: 'Bosque cerrado', size: 'medium', seed: 31, sea: false, fog: true, level: 'normal', reward: 500,
    players: [{ faction: 'ocre', cmd: 2 }, { faction: 'cobalto', cmd: 2 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'recon', dx: 3, dy: 1 }],
    goal: 'Con niebla de guerra: no verás al enemigo hasta que esté cerca. Usa el explorador.',
    intro: [T('Rufino', 'No veo ni mi sombra. En el bosque, quien no ve primero, pierde primero.'), T('Rufino', 'Las tropas en bosque son invisibles salvo de cerca. Cuidado con las emboscadas.')],
    win: 'Entre los árboles, nos hicimos más listos que ellos.', lose: 'El bosque nos devoró.' },
  { id: 'm4', hand: m4, weather: 'wind', name: 'La Muralla', size: 'medium', seed: 44, sea: false, fog: false, level: 'normal', reward: 600,
    players: [{ faction: 'cobalto', cmd: 0 }, { faction: 'verde', cmd: 1 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'tank', dx: 3, dy: 2 }, { o: 0, t: 'artillery', dx: 2, dy: 3 }],
    goal: 'Mandas los Cobalto. Aguanta el cielo de Alas Verdes y destruye su cuartel.',
    intro: [T('Irene', 'Dejadles bombardear. Mis blindados no se mueven y mi artillería no falla.'), T('Irene', 'Construye antiaéreos: los aviones enemigos van a por tus tanques. Y mira la vía: una tropa de tierra sobre una estación puede viajar en tren a otra estación tuya.')],
    win: 'La Muralla resistió. Alas Verdes retrocede.', lose: 'La Muralla ha caído.' },
  { id: 'm5', hand: m5, weather: 'mist', name: 'Cielos cubiertos', size: 'medium', seed: 57, sea: false, fog: true, level: 'normal', reward: 700,
    players: [{ faction: 'cobalto', cmd: 2 }, { faction: 'verde', cmd: 0 }], rules: { maxDays: 30 }, extra: [{ o: 0, t: 'aa', dx: 2, dy: 2 }, { o: 1, t: 'copter', dx: 3, dy: 2 }],
    goal: 'Niebla y aviación enemiga. Sobrevive y acaba con ellos antes del día 30.',
    intro: [T('Valeria', 'No los vemos venir. Pon a los antiaéreos junto a los tanques.'), T('Tomás', 'Que lluevan helicópteros sobre sus tanques. Los fusileros ni lo notarán.')],
    win: 'Sin cielo, ya no hay Halcón.', lose: 'Nos bombardearon hasta el último tornillo.' },
  { id: 'm6', hand: m6, weather: 'wind', name: 'Relevo aéreo', size: 'medium', seed: 3, sea: true, fog: false, level: 'normal', reward: 800,
    players: [{ faction: 'verde', cmd: 2 }, { faction: 'marfil', cmd: 0 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'fighter', dx: 3, dy: 2 }],
    goal: 'Mandas Alas Verdes. Flota Marfil domina el mar; ataca desde el aire y captura puertos.',
    intro: [T('Ícaro', 'Un barco no vuela. Es toda la ventaja que necesito.'), T('Lía', 'Y un avión no se esconde bajo el agua. Veremos quién gana.')],
    win: 'La Flota Marfil ya no manda en las olas.', lose: 'El mar se traga mi escuadrón.' },
  { id: 'm7', hand: m7, weather: 'rain', name: 'Costa de Marfil', size: 'large', seed: 11, sea: true, fog: false, level: 'hard', reward: 1000, rules: { surviveDays: 10 },
    players: [{ faction: 'verde', cmd: 1 }, { faction: 'marfil', cmd: 2 }], extra: [{ o: 0, t: 'tank', dx: 2, dy: 2 }, { o: 0, t: 'aa', dx: 3, dy: 1 }],
    goal: 'Resiste hasta el final del día 10 sin perder tu cuartel ni todas tus tropas.',
    intro: [T('Nadia', 'Nos atacan con todo. Solo tenemos que durar hasta que lleguen refuerzos.'), T('Nadia', 'Mantén vivo el cuartel diez días. Ni uno menos.')],
    win: 'Llegaron los refuerzos. Costa mantenida.', lose: 'La costa cayó antes del amanecer.' },
  { id: 'm8', hand: m8, weather: 'snow', name: 'El último color', size: 'large', seed: 23, sea: false, fog: true, level: 'hard', reward: 1500,
    players: [{ faction: 'ocre', cmd: 0 }, { faction: 'cobalto', team: 1, cmd: 2 }, { faction: 'marfil', team: 1, cmd: 1 }], rules: { maxDays: 45 }, extra: [{ o: 0, t: 'tank', dx: 2, dy: 2 }, { o: 0, t: 'bazooka', dx: 3, dy: 1 }, { o: 0, t: 'artillery', dx: 1, dy: 3 }],
    goal: 'Dos ejércitos aliados contra ti, con niebla. Elimina a ambos o captura sus cuarteles.',
    intro: [T('Mateo', 'Cobalto y Marfil se han aliado. Dos contra uno. Nunca fue de otra manera.'), T('Mateo', 'Por el valle, por la gente, por la sopa caliente. Adelante, Legión.')],
    win: 'Los colores se juntan por fin. Valle Iris es libre.', lose: 'El valle espera... a otro cabo.' },
  // ---- Acto II: criaturas y máquinas ----
  { id: 'm9', hand: m9, weather: 'night', name: 'Primera noche', size: 'medium', seed: 91, sea: false, fog: true, level: 'normal', reward: 1100,
    players: [{ faction: 'ocre', cmd: 1 }, { faction: 'plaga', cmd: 1 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'tank', dx: 2, dy: 2 }],
    goal: 'De noche y con niebla: la Plaga Gris no se cansa y se regenera. Captura su cuartel o destruye todo lo que se mueva.',
    intro: [T('Brígida', 'Oímos arrastrar pies en la niebla. No son soldados... o ya no lo son.'), T('Morgana', 'Mis caminantes no tienen prisa. Tampoco tienen miedo. Y siempre vuelven.'), T('Brígida', 'Los suyos se curan cada turno: no los dejes a medias, remátalos.')],
    win: 'Amanece sobre el cementerio. Los caminantes dejan de levantarse.', lose: 'La noche fue demasiado larga.' },
  { id: 'm10', hand: m10, weather: 'rain', name: 'El cementerio de hierro', size: 'medium', seed: 92, sea: false, fog: false, level: 'normal', reward: 1200,
    players: [{ faction: 'ocre', cmd: 2 }, { faction: 'plaga', cmd: 2 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'recon', dx: 3, dy: 1 }],
    goal: 'En el centro hay una fábrica abandonada de la Plaga. Captúrala: producirás las tropas de ellos (más baratas) en tu bando.',
    intro: [T('Rufino', 'Una fábrica de la Plaga en medio del campo. Si es nuestra, fabricará sus tropas para nosotros.'), T('Gnash', 'Tómala si te atreves. Lo que sale de ahí no distingue de bandos... todavía.')],
    win: 'Con su propia fábrica los vencimos. El viejo cementerio calla por fin.', lose: 'La fábrica volvió a ser suya, y nosotros también.' },
  { id: 'm11', hand: m11, weather: 'rain', name: 'Lluvia de estrellas', size: 'medium', seed: 93, sea: false, fog: false, level: 'normal', reward: 1300,
    players: [{ faction: 'verde', cmd: 0 }, { faction: 'enjambre', cmd: 0 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'fighter', dx: 3, dy: 2 }, { o: 1, t: 'copter', dx: 3, dy: 2 }],
    goal: 'Mandas Alas Verdes. El Enjambre domina el aire: construye antiaéreos y defiende los puentes.',
    intro: [T('Tomás', 'Cayó una roca del cielo y de la roca salió esto. No me gusta que vuelen más que yo.'), T('Xylo', 'No somos invasores. Somos... la siguiente estación del planeta.'), T('Tomás', 'Los zánganos son frágiles en tierra. Los antiaéreos y los cazas los barren.')],
    win: 'El cielo vuelve a ser verde. De momento.', lose: 'Nos cubrió el enjambre.' },
  { id: 'm12', hand: m12, weather: 'mist', name: 'Nido de cristal', size: 'medium', seed: 94, sea: false, fog: true, level: 'normal', reward: 1400,
    players: [{ faction: 'verde', cmd: 1 }, { faction: 'enjambre', cmd: 1 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'aa', dx: 3, dy: 2 }, { o: 1, t: 'copter', dx: 3, dy: 3 }],
    goal: 'En el centro hay un nido (fábrica) del Enjambre. Si lo capturas, fabricas sus tropas: aviones y avispas a buen precio.',
    intro: [T('Nadia', 'Un nido de cristal en mitad del bosque. Con niebla ni lo veremos hasta tenerlo encima.'), T('Zyra', 'El nido es de todos. Y de nadie. Y de quien llegue primero.')],
    win: 'El nido ahora zumba con nuestro color.', lose: 'El nido cerró sus cristales sobre nosotros.' },
  { id: 'm13', hand: m13, weather: 'wind', name: 'Colmillos y hachas', size: 'medium', seed: 95, sea: false, fog: false, level: 'normal', reward: 1500,
    players: [{ faction: 'cobalto', cmd: 1 }, { faction: 'horda', cmd: 1 }], rules: { maxDays: 35 }, extra: [{ o: 0, t: 'artillery', dx: 2, dy: 3 }],
    goal: 'Mandas Acorazados Cobalto contra la Horda Escarlata: muchos, baratos y brutos. Aguanta en las montañas y contraataca por los puentes.',
    intro: [T('Bruno', 'No tienen aviones ni barcos, solo hachas. Y son miles.'), T('Urzog', 'Miles. Más. Los que mueran los reponemos antes de comer.'), T('Bruno', 'Que vengan. Un tanque bien colocado vale más que cien hachas.')],
    win: 'La Horda se rompe contra la Muralla de acero.', lose: 'Las hachas no se acaban.' },
  { id: 'm14', hand: m14, weather: 'clear', name: 'El puente de piedra', size: 'large', seed: 96, sea: false, fog: false, level: 'hard', reward: 1700,
    players: [{ faction: 'cobalto', cmd: 2 }, { faction: 'horda', cmd: 2 }], rules: { maxDays: 40 }, extra: [{ o: 0, t: 'tank', dx: 3, dy: 2 }, { o: 0, t: 'artillery', dx: 2, dy: 3 }],
    goal: 'Un solo puente cruza el río. Quien lo domine gana: dispara desde las montañas y no dejes pasar a nadie.',
    intro: [T('Valeria', 'Un único puente. Mi tipo de mapa.'), T('Brakka', 'Un puente es una cola. Y yo no sé hacer cola.')],
    win: 'El puente de piedra es nuestro. El otro lado, también.', lose: 'La Horda cruzó y no dejó nada en pie.' },
  { id: 'm15', hand: m15, weather: 'mist', name: 'Autómatas', size: 'medium', seed: 97, sea: true, fog: true, level: 'hard', reward: 1900,
    players: [{ faction: 'marfil', cmd: 2 }, { faction: 'cromo', cmd: 0 }], rules: { maxDays: 40 }, extra: [{ o: 0, t: 'cruiser', dx: 3, dy: 3 }],
    goal: 'Mandas la Flota Marfil. Legión Cromo ya fabrica máquinas de guerra. Hay una fábrica suya en el istmo norte: tómala.',
    intro: [T('Darío', 'Los cálculos de Nexo dicen que ganan ellos. Nunca me han gustado los números.'), T('Nexo', 'Probabilidad de victoria: 97,3 %. Rendición recomendada.'), T('Darío', 'Rendición rechazada. Y el dinero, por cierto, es mío.')],
    win: 'La probabilidad era del 2,7 %. Hoy tocó.', lose: 'Los cálculos tenían razón.' },
  { id: 'm16', hand: m16, weather: 'cycle', name: 'Convergencia', size: 'large', seed: 98, sea: false, fog: true, level: 'hard', reward: 2500,
    players: [{ faction: 'ocre', cmd: 0 }, { faction: 'plaga', team: 1, cmd: 2 }, { faction: 'enjambre', team: 1, cmd: 2 }], rules: { maxDays: 50 }, extra: [{ o: 0, t: 'tank', dx: 2, dy: 2 }, { o: 0, t: 'bazooka', dx: 3, dy: 1 }, { o: 0, t: 'artillery', dx: 1, dy: 3 }],
    goal: 'La Plaga y el Enjambre se han aliado contra ti. En el centro hay dos fábricas suyas: captúralas y haz que luchen con sus propias tropas.',
    intro: [T('Mateo', 'Muertos y alienígenas, juntos. Me falta un orco en esta fiesta.'), T('Gnash', 'La Colmena y la Plaga: nunca hubo mejor acuerdo.'), T('Kree', 'Ocupar. Reproducir. Ocupar. Es un buen plan.'), T('Mateo', 'Por el valle, por la gente, por la sopa caliente. Y ahora por todo lo demás.')],
    win: 'La Convergencia se deshace. Los colores, por fin, respiran.', lose: 'Todo termina donde empezó: en el valle.' },
];

export function buildMission(m) {
  const map = m.hand ? m.hand() : generateMap({ seed: m.seed, size: m.size, players: m.players.length > 2 ? 3 : 2, sea: m.sea });
  const w = map.rows[0].length;
  for (const e of m.extra ?? []) {
    const hq = map.hqs[e.o];
    if (!hq) continue;
    const sx = hq.x < w / 2 ? 1 : -1, sy = hq.y < map.rows.length / 2 ? 1 : -1;
    const x = hq.x + sx * e.dx, y = hq.y + sy * e.dy;
    const ch = map.rows[y]?.[x];
    if (ch && !'~mr'.includes(ch) && !map.units.some((u) => u.x === x && u.y === y)) map.units.push({ t: e.t, o: e.o, x, y });
  }
  // En misiones de 3 bandos, el tercero usa el 3.er cuartel; en las demás hay 2.
  return map;
}
export const missionById = (id) => MISSIONS.find((m) => m.id === id);
