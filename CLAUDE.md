# CLAUDE.md · NÚCLEO · Última luz

## El juego

1. Defensa de un reactor en el navegador: HTML, CSS, JavaScript clásico, Canvas 2D y Web Audio. Sin frameworks, compilación ni dependencias de ejecución.
2. El jugador maneja una torreta central fija: apunta, dispara y usa el pulso (área con recarga) y la asistencia de LITH (8 s de puntería automática, 35 s de recarga).
3. Campaña: 5 capítulos × 3 fases con objetivos (arranque, refrigeración, señal, enlaces y evacuación con jefe). Supervivencia: oleadas sin fin y un jefe cada 5.
4. Entre fases hay un taller con 5 mejoras numéricas, y los jefes dejan módulos. Los guardados son locales (`localStorage`, claves `nucleo-v5-*`).
5. Estado: técnicamente sólido, pero corto y sin desafío (ver `docs/ANALISIS.md`). Las próximas órdenes buscan decisiones reales y dificultad.

## Mapa de archivos

- `index.html` carga, en orden: `js/config.js` → `campaign.js` → `storage.js` → `audio.js` → `engine.js` → `renderer.js` → `platform.js` → `presentation.js` → `lith-companion.js` → `lith.js` → `app.js`. Todos cuelgan de `window.Nucleo` (`N`).
- `engine.js`: simulación determinista, sin DOM. `storage.js`: guardado y migraciones. `campaign.js`: datos de los capítulos. `app.js`: interfaz y bucle a 120 Hz. `renderer.js` + `presentation.js`: dibujo.
- `css/styles.css` → `campaign.css` → `visual.css` (la última gana). `sw.js`: caché sin conexión.
- `tests/`: pruebas (`fixtures/` con guardados reales). `tools/analisis/`: simulador y mediciones. `docs/`: DESARROLLO, CHANGELOG y ANALISIS. `fuente-arte/`: PNG originales, no se publican.
- Detalle completo: `docs/DESARROLLO.md`.

## Comandos

- `npm start`: juego en http://localhost:3000.
- `npm test`: lógica (segundos).
- `npm run test:all`: todo, incluido el navegador (unos 2,5 min; usa Edge o `NUCLEO_BROWSER_PATH`).
- `node tools/analisis/simular.cjs 10`: rehace la línea base en `docs/analisis-datos/simulacion.md`; compara con `git diff`.

## Línea base (v5.1, `simular.cjs` con 10 semillas, Normal salvo que se indique)

1. **Derrotas en campaña:** 0 en 120 partidas (perfiles 90 %, 60 % y 35 % de aciertos, este también sin LITH; Relax, Normal e Intenso). Peor vida mínima: 43 %.
2. **Vida mínima por perfil** (buena / media / mala / mala sin LITH): 92 / 92 / 83 / 85 %. En Intenso, la mala baja al 75 %.
3. **Duración de la campaña:** 225 / 228 / 242 / 253 s de combate. La prueba `npm test` da 222,95 s y 128 bajas.
4. **Duración por capítulo** (perfil medio): C1 36 s · C2 33 · C3 49 · C4 36 · C5 72 (fijo por el temporizador de evacuación).
5. **Enemigos vivos a la vez** (máximo, perfil medio): 2 en C1–C4 y 6 en C5. Perfil malo en Intenso: 4–7.
6. **Tiempo esperando al objetivo** (perfil medio): C1 1 % · C2 0 % · C3 33 % · C4 17 % · C5 54 %.
7. **Jefes vivos:** Centinela (C4) 2,6 s · Controlador (C5) 5,7 s.
8. **Compras** (perfil medio): 14 talleres, 2.461 ¢. Niveles finales Potencia/Cadencia/Blindaje/Amplificador = 9/7/6/0. Una sola elección de módulo; el del jefe final no se elige nunca.
9. **Estrategias:** solo Cadencia completa 0/10 campañas; Amplificador primero, 6/10; resto, 10/10. Potencia domina en valor por crédito. DPS ×24 frente a vida enemiga ×2,09.
10. **Supervivencia, oleada de derrota** (mediana): buena 30 · media 25 · mala 5 · mala sin LITH 5. 47 de 120 partidas mueren en la oleada 5.

## Flujo de trabajo

- Cada orden se hace en una rama nueva: `orden-NN-tema` (por ejemplo, `orden-03-balance`).
- Al terminar: `npm run test:all` en verde, actualizar `docs/CHANGELOG.md`, merge a `main` y `git push origin main`.
- Nunca `git push --force`.
- El repositorio de GitHub es **público**: no subir datos personales, rutas con nombres ni secretos.

## Reglas

- No cambiar el formato de guardado sin migración (y su prueba con datos antiguos en `tests/fixtures/`), ni usar `localStorage.clear()`.
- Todo cambio del motor lleva su prueba en `tests/`.
- No añadir dependencias de ejecución sin preguntar al autor.
- Mensajes de commit en español.
- Si cambia un archivo de la lista `FILES` de `sw.js`, cambiar `BUILD`.

## Decisiones de diseño

