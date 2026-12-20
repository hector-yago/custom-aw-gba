# custom-aw-gba (Chroma Front)
- perfil: web-spa · estándares: v0.2.0 (excepción: sin build ni dependencias, JS plano, como gym-record)
- PWA personal para iPhone: estrategia por turnos original (género tipo «Advance Wars», contenido 100 % propio). Proyecto **nuevo**, contexto **personal**, sin venta.

## Excepciones y comandos propios
- Servidor local: `node serve.mjs 8100` (`npm start`); tests: `npm test`; simulación IA vs IA: `npm run sim`.
- Cada módulo JS nuevo se añade a `SHELL` en `sw.js` (un test lo comprueba).
- Reglas del juego en `js/core` sin DOM ni reloj ni azar oculto (azar solo con semilla); datos en `js/data`.
- Prohibido copiar nombres, personajes, sprites, mapas, textos o música de «Advance Wars» (ver `docs/legal.md`).
- Subir a GitHub Pages (`git push`) requiere autorización expresa.

## Más información
- Reglas y balance: `docs/reglas.md` · decisiones: `docs/adr/`.
