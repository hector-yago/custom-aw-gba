// Facciones y comandantes originales. Cada comandante: pasiva (siempre) y poder (medidor lleno, dura hasta tu próximo turno).
// Modificadores en % sobre ataque (atk) y defensa (def) por clase de unidad: land | air | sea | infantry | tread.
export const FACTIONS = {
  ocre: {
    name: 'Legión Ocre', color: '#d99a3d', dark: '#8a5a14', light: '#f6d08c',
    cmd: { name: 'Mateo', title: 'El Cabo Testarudo', style: 'Infantería y captura',
      bio: 'Un cabo de pueblo que ascendió a mando por no retirarse nunca. Su gente captura más rápido y la tropa a pie rinde más.',
      pros: 'Captura x1,15 (sin bonus de ataque).', cons: 'Tierra -12 % de ataque y -5 % de defensa.',
      passive: { atk: { land: -8, infantry: 10 }, def: { land: -5 } },
      power: { name: 'Leva Relámpago', desc: 'Infantería +40 % ataque, +30 % defensa y +1 de movimiento; cura 20.', atk: { infantry: 40 }, def: { infantry: 30 }, moveBonus: { infantry: 1 }, heal: { infantry: 20 } } },
  },
  cobalto: {
    name: 'Acorazados Cobalto', color: '#3d78d9', dark: '#173f86', light: '#9ec0f3',
    cmd: { name: 'Irene', title: 'La Muralla de Acero', style: 'Blindados',
      bio: 'Ingeniera de campaña convertida en general. Cree que un tanque bien colocado vale más que un regimiento.',
      pros: 'Tanques y acorazados +15 % de ataque y +10 % de defensa.', cons: 'Aire -15 % de ataque; infantería -10 %.',
      passive: { atk: { tread: 15, air: -15, infantry: -5 }, def: { tread: 10 } },
      power: { name: 'Ariete', desc: 'Blindados +35 % ataque y +1 de movimiento.', atk: { tread: 35 }, def: { tread: 15 }, moveBonus: { tread: 1 } } },
  },
  verde: {
    name: 'Alas Verdes', color: '#4cae5a', dark: '#1f6a2c', light: '#a5dba9',
    cmd: { name: 'Tomás', title: 'El Halcón', style: 'Fuerza aérea',
      bio: 'Piloto de pruebas que odia el barro. Su aviación golpea primero y desde lejos.',
      pros: 'Aviones +25 % de ataque y +1 de movimiento en vuelo.', cons: 'Tierra -5 % de defensa.',
      passive: { atk: { air: 25 }, def: { land: -5 }, moveBonus: { air: 1 } },
      power: { name: 'Cielo Abierto', desc: 'Aire +35 % ataque y +2 de movimiento; cura 30 al aire.', atk: { air: 35 }, def: { air: 20 }, moveBonus: { air: 2 }, heal: { air: 30 } } },
  },
  marfil: {
    name: 'Flota Marfil', color: '#d8d2c2', dark: '#7a7566', light: '#f4f0e4',
    cmd: { name: 'Lía', title: 'La Gran Mareante', style: 'Naval y economía',
      bio: 'Comerciante de puertos que armó una flota para proteger sus rutas. El dinero también gana guerras.',
      pros: 'Naval +25 % de ataque; +500 de ingresos por turno.', cons: 'Tierra -10 % de ataque.',
      passive: { atk: { sea: 25, land: -5 }, def: { sea: 10 }, incomeBonus: 500 },
      power: { name: 'Marea Alta', desc: 'Obtienes 4000 y todo +20 % ataque; naval +2 movimiento.', atk: { sea: 20, land: 20, air: 20 }, def: { sea: 20 }, moveBonus: { sea: 2 }, funds: 4000 } },
  },
  plaga: {
    name: 'Plaga Gris', color: '#a3b86c', dark: '#5c6e2e', light: '#d4e2a4', kind: 'No muertos',
    units: ['infantry','bazooka','recon','tank','heavy','artillery','aa','gunboat'],
    skin: {def:-5,'costMul':0.7},
    names: {infantry:'Caminante',bazooka:'Putrefacto',recon:'Carroñero',tank:'Abominación',heavy:'Coloso',artillery:'Escupidor',aa:'Aullador',copter:'Barca fantasma'},
    cmd: { name: 'Lázaro', title: 'El Que Volvió', style: 'Horda imparable',
      bio: 'Murió dos veces y las dos de aburrimiento. Su ejército no se cansa ni se asusta, y lo que cae a veces se levanta.',
      pros: 'Sus tropas se regeneran 1 de vida por turno y cuestan un 30 % menos.', cons: 'Sin aviación y -10 % de defensa en tierra.',
      passive: {atk:{},def:{land:-10},regen:10},
      power: {name:'Levantamiento',desc:'Todas sus tropas curan 40 de vida y la infantería ataca +25 %.',atk:{infantry:25},def:{},heal:{land:40,sea:40,air:40}} },
  },
  enjambre: {
    name: 'Enjambre Violeta', color: '#b05ce0', dark: '#6a2a94', light: '#dcaaf6', kind: 'Alienígenas',
    units: ['infantry','bazooka','recon','tank','artillery','aa','copter','fighter','bomber'],
    skin: {atk:15,'costMul':0.8},
    names: {infantry:'Dron',bazooka:'Lanzador',recon:'Zángano explorador',tank:'Escarabajo',artillery:'Cañón de espinas',aa:'Pulso',copter:'Avispa',fighter:'Nodriza'},
    cmd: { name: 'Xylo', title: 'La Mente Colmena', style: 'Aire y rapidez',
      bio: 'No es uno: es todos a la vez. Llegó en una roca caliente y cree que el planeta es un nido por ocupar.',
      pros: 'Aire +30 % de ataque y +1 de movimiento; tropas +15 % de ataque y un 20 % más baratas.', cons: 'Sin acorazados ni barcos grandes.',
      passive: {atk:{air:30},def:{},'moveBonus':{air:1}},
      power: {name:'Enjambre',desc:'Aire +30 % de ataque y +2 de movimiento; infantería +20 % y +1.',atk:{air:30,infantry:20},def:{},'moveBonus':{air:2,infantry:1}} },
  },
  horda: {
    name: 'Horda Escarlata', color: '#d8483c', dark: '#8a1f18', light: '#f4a49c', kind: 'Orcos',
    units: ['infantry','bazooka','recon','tank','heavy','artillery','gunboat'],
    skin: {atk:10,'costMul':0.85},
    names: {infantry:'Matón',bazooka:'Lanzahachas',recon:'Jinete de lobo',tank:'Ariete',heavy:'Troll',artillery:'Catapulta',gunboat:'Barcaza'},
    cmd: { name: 'Grok', title: 'El Jefe de Guerra', style: 'Fuerza bruta',
      bio: 'Gana las discusiones con el hacha y las batallas por cansancio ajeno. Su horda no pregunta por qué.',
      pros: 'Infantería +20 % y blindados +10 % de ataque; tropas -15 % de coste.', cons: 'Sin aviación y infantería -5 % de defensa.',
      passive: {atk:{infantry:20,tread:10},def:{infantry:-5}},
      power: {name:'Furia',desc:'Tierra +40 % de ataque y la infantería +1 de movimiento.',atk:{land:40},def:{},'moveBonus':{infantry:1}} },
  },
  cromo: {
    name: 'Legión Cromo', color: '#59d0d0', dark: '#1c7a80', light: '#a8ecec', kind: 'Máquinas',
    units: ['infantry','bazooka','recon','tank','heavy','artillery','aa','copter','fighter','gunboat','cruiser'],
    skin: {def:-10,'costMul':1.25},
    names: {infantry:'Autómata',bazooka:'Lanzamisiles',recon:'Sonda',tank:'Carro',heavy:'Titán',artillery:'Mortero láser',aa:'Escudo AA',copter:'Dron rotor',fighter:'Interceptor',bomber:'Bombardero',gunboat:'Patrullera',cruiser:'Fragata'},
    cmd: { name: 'Nexo', title: 'El Algoritmo', style: 'Defensa total',
      bio: 'Calcula cada batalla mil veces antes de librarla. Siempre sale lo mismo: ganan ellos.',
      pros: 'Catálogo muy completo de máquinas (sin bombarderos); poder de sobrecarga y curación.', cons: 'Tropas un 25 % más caras, -10 % de defensa y -5 % de ataque en tierra.',
      passive: {atk:{land:-5},def:{}},
      power: {name:'Sobrecarga',desc:'+25 % de ataque y +15 % de defensa a todo; cura 20.',atk:{land:25,air:25,sea:25},def:{land:15,air:15,sea:15},heal:{land:20,air:20,sea:20}} },
  },
  corsarios: {
    name: 'Corsarios Negros', color: '#5a5670', dark: '#26232f', light: '#a6a0c0', kind: 'Piratas',
    units: ['infantry','bazooka','recon','tank','artillery','copter','gunboat','cruiser'],
    skin: {atk:5},
    names: {infantry:'Bucanero',bazooka:'Arcabucero',recon:'Contrabandista',tank:'Carro blindado',artillery:'Cañón de cubierta',copter:'Autogiro',gunboat:'Balandra',cruiser:'Galeón'},
    cmd: { name: 'Ismael', title: 'El Lobo de Mar', style: 'Botín y mar',
      bio: 'Un capitán que cobra por todo, también por perdonar. Cada puerto capturado le paga la ronda.',
      pros: 'Naval +15 % de ataque; cada propiedad capturada da 1000 ₡ de botín.', cons: 'Tierra -5 % de defensa.',
      passive: {atk:{sea:15},def:{land:-5},loot:1000},
      power: {name:'Abordaje',desc:'Naval +30 % y infantería +20 % de ataque; consigue 3000 ₡.',atk:{sea:30,infantry:20},def:{},'moveBonus':{sea:1},funds:3000} },
  },
  silfides: {
    name: 'Guardia Sílfide', color: '#e07aa8', dark: '#9a3a68', light: '#f6b8d4', kind: 'Elfos',
    units: ['infantry','bazooka','recon','tank','artillery','aa','copter','fighter','gunboat'],
    skin: {'costMul':1.1},
    names: {infantry:'Arquera',bazooka:'Ballestera',recon:'Jinete de ciervo',tank:'Ent',artillery:'Maga',aa:'Centinela',copter:'Grifo',fighter:'Águila',gunboat:'Barca élfica'},
    cmd: { name: 'Elara', title: 'La Guardiana del Bosque', style: 'Infantería ágil',
      bio: 'Lleva siglos vigilando el mismo bosque y no piensa permitir que lo pise nadie más.',
      pros: 'Infantería +5 % de defensa; poder defensivo que cura a la infantería.', cons: 'Tierra -5 % de ataque, tropas un 10 % más caras y sin acorazados ni bombarderos.',
      passive: {atk:{land:-5},def:{infantry:5}},
      power: {name:'Furia del Bosque',desc:'Defensa +30 % en tierra, infantería +30 % y aire +20 % de ataque; cura 30 a la infantería.',atk:{infantry:30,air:20},def:{land:30},heal:{infantry:30}} },
  },
};
import { EXTRA_CMDS } from './commanders.js';
// Cada facción tiene 3 comandantes: cmds[0] es el original (cmd) y los otros 2 vienen de commanders.js.
for (const [id, F] of Object.entries(FACTIONS)) F.cmds = [F.cmd, ...(EXTRA_CMDS[id] ?? [])];
/** Comandante de una facción por índice (0–2). */
export const cmdOf = (faction, idx = 0) => FACTIONS[faction].cmds[idx] ?? FACTIONS[faction].cmd;
export const CMD_COUNT = 3;
export const FACTION_IDS = Object.keys(FACTIONS);
export const METER_MAX = 100;
// Neutral (sin dueño)
export const NEUTRAL = '#8e949c';

import { UNITS, UNIT_IDS } from './units.js';
/** Tropas que produce una fábrica según su facción de origen (las 4 primeras facciones: todas). */
export const rosterOf = (faction) => FACTIONS[faction]?.units ?? UNIT_IDS;
/** Nombre de una tropa según su facción (skin) de origen. */
export const unitName = (type, skin) => FACTIONS[skin]?.names?.[type] ?? UNITS[type].name;
export const skinMod = (skin, key) => FACTIONS[skin]?.skin?.[key] ?? 0;
export const skinCost = (skin) => FACTIONS[skin]?.skin?.costMul ?? 1;
