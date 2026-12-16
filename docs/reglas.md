# Reglas y balance (v0.1.0)

## Turno
Cobras 1.000 por propiedad (+500 de Marfil). Mueves cada tropa una vez (mover → atacar/capturar/esperar). Produces en fábricas (tierra y aire) y puertos (mar); la tropa nueva no actúa ese turno. Las heridas sobre una propiedad propia recuperan 20 % pagando su parte del coste.

## Combate
`daño = base × (1 + ataque%) × vida atacante × (1 − 0,1 × ★ × vida defensor) ÷ (1 + defensa%)`. Sin azar. El defensor superviviente contraataca si es directo y adyacente. Mortero (alcance 2–3): no dispara tras mover y no contraataca. El aire ignora las estrellas del terreno.

## Captura
20 puntos; cada turno resta la vida (1–10). Moverse reinicia. Cuartel capturado = jugador eliminado.

## Niebla
Visión Manhattan por tropa (+2 en montaña) y 2 por propiedad. Bosque oculta salvo adyacente. Si una tropa oculta bloquea tu ruta, avanzas hasta ella y quedas detenido (emboscada).

## Poder
Medidor 0–100: atacante gana valor/200, defensor valor/100 (valor = coste × vida perdida). Poder dura hasta fin de tu turno.

## IA (`js/ai/ai.js`)
Puntúa ataques (daño − contraataque), capturas, avance y retirada. Niveles: fácil (ruido, sin poder), normal, difícil (ignora la niebla).

## Pendiente de balance
Simulación 4×4 (`npm run sim`, 12 partidas por cruce, IA normal): Legión Ocre sigue ganando más que el resto; el primer jugador tiene ventaja (el segundo recibe +1.000 iniciales). Ajustar `js/data/factions.js`.

## Fuera de v0.1.0
Transportes, munición/combustible, multijugador en línea, mapas hechos a mano (campaña y escaramuza usan el generador con semillas fijas).

## Experiencia y críticos (v0.8.0)
- xp: +1 por ataque o defensa, +1 por cada 10 de daño y +3 al destruir. Rangos: Curtido 8, Veterano 20, Élite 40.
- Cada rango: +5 % ataque y defensa. Crítico (x1,5 de daño, con tope en la vida del objetivo): 4 % + 6 % por rango. El azar sale de `state.rs` (mulberry32 con semilla), así las partidas guardadas son reproducibles.
## Tren (v0.8.0)
- Terreno `rail` (vía) y `station` (propiedad). Una tropa terrestre sobre una estación propia viaja por la vía a otra estación propia libre conectada; gasta la acción. Un enemigo sobre la vía la corta. Solo en mapas hechos a mano (campaña desde la misión 4).

## Cartas, órdenes, suministro, terreno y facciones (v0.9.0–0.10.0)
- Cartas de evento (js/core/fx.js): día múltiplo de 5, al empezar su turno cada jugador elige 1 de 3 cartas a ciegas (la IA al azar). Órdenes: 3 al turno, una por turno, cuestan 30 % del medidor.
- Suministro: tropas de tierra a >3 casillas de propiedades propias (o >2 de una carretera/vía conectada) pierden 15 % de ataque.
- Frente cambiante: capturar pavimenta la llanura contigua a una carretera; artillería/bombarderos queman el bosque con ≥3 de daño (no con lluvia/nieve). Clima activo: lluvia/bruma −1 alcance de artillería, nieve −10 % infantería, noche +10 % infantería, viento +15 % aire.
- 10 facciones (js/data/factions.js): roster (units), nombres, skin {atk,def,costMul}. Cada propiedad lleva origin (facción de la fábrica); capturar una fábrica enemiga produce sus tropas; la neutral adopta la del que captura.
- Veteranos: tropas con xp≥8 sobreviven a la misión (máx. 6, profile.campaign.vets) y se unen a la siguiente.
- Balance (simulación 90 partidas, IA vs IA): Cromo sigue siendo la más fuerte (≈65 %); el resto entre 33 % y 61 %. Parte del sesgo es de la IA (no se limita por dinero).

## Comandantes (v0.11.0)
Cada facción tiene 3 comandantes (js/data/factions.js + js/data/commanders.js), 30 en total, cada uno con pasiva, poder y retrato propio. Al desbloquear una facción se desbloquean sus 3. El jugador guarda su índice en players[i].cmd (0–2). Se elige en escaramuza/aleatorio como «Nombre (Facción)».

## Calificación de misión (v0.12.0)
Al ganar una misión de campaña se puntúa de 0 a 100 (`js/core/rank.js`):
- **Rapidez (40)**: todos los puntos hasta la mitad del límite de días de la misión (`par`); baja en lineal hasta 0 en el límite. En misiones de resistir, siempre 40.
- **Bajas propias (30)**: 30 − 3 por cada tropa tuya destruida (mín. 0).
- **Tropas destruidas (20)**: 2 por cada tropa enemiga destruida (máx. 20).
- **Propiedades (10)**: proporción de propiedades del mapa que tienes al acabar.

Rango: **S** ≥ 90 · **A** ≥ 75 · **B** ≥ 55 · **C** resto. Se guarda el mejor por misión (`campaign.ranks`) y se ve en la lista de campaña. Al ganar la misión 16 se muestra la pantalla de campaña completada con el rango medio (media de las mejores puntuaciones). Una derrota no puntúa.
