# Desarrollo de NÚCLEO · Última luz

Guía para quien modifica el juego. Para jugar basta con el [README](../README.md).

## Principios

- **Sin compilación ni dependencias de ejecución.** HTML, CSS y JavaScript clásico (sin módulos ES), Canvas 2D y Web Audio. `index.html` funciona abierto con doble clic (`file://`).
- **Todo local.** No hay servidor de juego, cuentas, analítica ni descargas de fuentes, imágenes o música. El audio es síntesis Web Audio; los únicos mapas de bits son los retratos de LITH y los iconos.
- **Motor determinista.** `Engine` no toca el DOM ni el sonido; recibe un generador aleatorio y emite eventos. Se prueba en Node sin navegador.
- Playwright es solo una dependencia de desarrollo para las pruebas de navegador.

## Estructura

Todos los scripts cuelgan del espacio global `window.Nucleo` (`N`) y se cargan en este orden desde `index.html`:

| Archivo | Responsabilidad |
|---|---|
| `js/config.js` | Constantes compartidas: mundo, paleta, dificultades, enemigos, mejoras, módulos, iconos y fórmulas de daño, cadencia, pulso y precios |
| `js/campaign.js` | Datos de la campaña: capítulos, fases, diálogos de LITH (`N.LITH_DIALOGUE`) y balance (`N.LITH`, `N.CAMPAIGN_BALANCE`) |
| `js/storage.js` | Guardado: validación, migraciones v4→v5 y aura→lith, slots, historial y récords |
| `js/audio.js` | Mezclador, efectos y secuenciador musical sintetizados |
| `js/engine.js` | Simulación: oleadas, combate, objetivos, jefes, asistencia LITH y checkpoints en memoria |
| `js/renderer.js` | Dibujo en Canvas, encuadre del campo y conversión pantalla↔mundo |
| `js/platform.js` | Capacidades opcionales: Service Worker, pantalla completa, Wake Lock, orientación |
| `js/presentation.js` | Escenarios por capítulo, arreglos musicales y extensiones del renderizador y el audio |
| `js/lith-companion.js` | Compañera LITH: cola de mensajes con prioridades, subtítulos y voz local opcional (`N.LithCompanion`) |
| `js/lith.js` | Retratos y expresiones de LITH |
| `js/app.js` | Pantallas, HUD, entradas (ratón, teclado, táctil, mando), taller y bucle fijo de 120 Hz |

Otros archivos:

- `css/styles.css` (base), `css/campaign.css` (campaña y LITH) y `css/visual.css` (distribución final). Se cargan en ese orden y la última gana; `campaign.css` y `visual.css` tienen una regla por línea.
- `sw.js`: caché sin conexión. `manifest.webmanifest`: instalación como app. `server.cjs`: servidor estático opcional (puerto 3000; escucha en todas las interfaces de red).
- `assets/`: iconos y retratos WebP de LITH (`assets/LITH/web/`). `fuente-arte/`: los PNG originales de los retratos; no se publican.
- `tests/`: pruebas (ver abajo). `tests/fixtures/`: datos de guardado reales para pruebas de compatibilidad.
- `tools/build-lith-portraits.cjs`: genera los WebP desde `fuente-arte/`. `tools/analisis/`: simulador de partidas, tablas de balance, capturas y medición de rendimiento usados en [ANALISIS.md](ANALISIS.md).
- `docs/`: este documento, el [CHANGELOG](CHANGELOG.md) y el análisis.

Flujo de una partida: `Engine.emit(tipo, datos)` → `app.event()` → `renderer.event()`, `companion.event()`, `audio.effect()` y el DOM.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Sirve el juego en http://localhost:3000 |
| `npm test` | Pruebas de lógica en Node: motor, campaña, compañera y guardado (unos segundos) |
| `npm run test:all` | **Todas las pruebas**: lógica, navegador, campaña en navegador y revisión visual (unos 2,5 min). Obligatorio antes de unir a `main` |
| `npm run test:browser` | Interfaz completa en un navegador sin ventana: controles, taller, tamaños, sin conexión |
| `npm run test:campaign:browser` | Campaña de principio a fin en el navegador, guardado, táctil y `file://` |
| `npm run test:visual` | Revisión de diseño en 7 resoluciones; galería en `test-results/diseno/index.html` |
| `node tests/shots.cjs`, `node tests/lith-shots.cjs` | Capturas para revisar a ojo |
| `node tools/build-lith-portraits.cjs` | Regenera los retratos WebP |
| `node tools/analisis/simular.cjs 10` | Simula campañas y supervivencia con varios perfiles de jugador |

Las pruebas de navegador eligen el navegador con `tests/browser-path.cjs`, en este orden:
1. `NUCLEO_BROWSER_PATH`, si está definida (si apunta a un archivo inexistente, la prueba falla con un mensaje claro);
2. Microsoft Edge en su ruta de Windows;
3. el Chromium propio de Playwright, que hay que instalar una vez con `npx playwright install chromium`.

Cada ejecución indica al empezar qué navegador usa. Todas levantan su propio servidor local y usan perfiles temporales; nunca tocan el perfil personal del navegador. Las capturas y los informes van a `test-results/`, que no se versiona.

## Pruebas

- `tests/engine.test.cjs`: oleadas, pausa, compras, pulso, tiradores, tanques, divisores, soporte, fases del jefe, módulos, escudo, validación, topes de dificultad y simulación a 30/60/144 FPS.
- `tests/campaign.test.cjs`: asistencia LITH (8 s, 35 s de recarga, sin acumulación), congelación en pausa y taller, objetivos de cada capítulo, checkpoints exactos, slots independientes, repeticiones sin recompensas, migración v4, datos corruptos, récords asistidos y la campaña completa en Normal (unos 223 s y 128 bajas).
- `tests/lith-companion.test.cjs`: cola, prioridades, caducidad, pausa y voz (selección, fallos y ausencia).
- `tests/storage.test.cjs`: los guardados escritos antes del renombrado aura→lith siguen cargando (fixture real en `tests/fixtures/guardado-v5-aura.json`).
- Las pruebas de navegador cubren además el Service Worker sin conexión, la apertura `file://`, el tacto simultáneo (joystick y pulso), la orientación y la ausencia de excepciones de JavaScript.

Las pruebas que construyen estados a propósito (por ejemplo, la revisión visual) sirven para inspeccionar la presentación, no como evidencia de balance. Para el balance, usa `tools/analisis/simular.cjs`.

## Guardado y compatibilidad

- Claves `nucleo-v5-*`: `campaign-checkpoint`, `survival-checkpoint`, `progress`, `history`, récords por modalidad y asistencia, `classic-records` y la marca `migrated`. Las preferencias siguen en `nucleo-v4-preferences`.
- Se guarda al empezar cada capítulo, en los talleres, tras comprar o elegir módulo y al completar un capítulo. Nunca a mitad de combate.
- Las claves clásicas `nucleo-v4-*` nunca se borran. El checkpoint v4 se copia una vez al slot de Supervivencia; sus récords se muestran como «clásicos».
- **Renombrado aura→lith (v5.1):** el campo `aura` del estado y la preferencia `auraVoice` se traducen al leer (`storage.js` y `engine.restore`); al guardar se escribe `lith` y `lithVoice`. Las claves no cambian.
- Los datos corruptos se rechazan sin bloquear el inicio. Nunca se usa `localStorage.clear()`.
- Los datos dependen del navegador, el perfil y el origen: `file://` y `localhost` tienen guardados distintos.

## Publicación y Service Worker

- Netlify publica la raíz (`netlify.toml`). `/fuente-arte/*` responde 404.
- **Cambia `BUILD` en `sw.js` cada vez que cambie un archivo de la lista `FILES`**; si no, los jugadores conservan la versión anterior. Al añadir un archivo al juego, inclúyelo en `FILES`.
- El prefijo de caché es `nucleo-ultima-luz-<ámbito>-`. Al activarse, el SW borra solo las cachés de este juego en el mismo ámbito, incluidas las del prefijo anterior `nucleo-horizonte-v4-`.
- El SW no se registra con `file://`. En `localhost` solo se registra con `?offline=1`, para no interferir mientras se desarrolla.

## Presentación (notas técnicas)

- `Renderer.layout()` reserva el radio de aparición (294) más 50 unidades y usa una escala uniforme. Mide las cajas reales del HUD y busca un centro libre antes de reducir el campo. Se recalcula al cambiar la distribución (un `ResizeObserver` vigila los paneles), no en cada fotograma.
- `screen()` y `world()` comparten escala, desplazamiento y sacudida. Si el encuadre cambia en combate, la posición del puntero se vuelve a convertir para que la mira no salte.
- Calidad automática, fondo cacheado y límites de partículas y voces de audio (40) mantienen el coste bajo: unos 1,5 ms de dibujo con 110 enemigos (ver [ANALISIS.md](ANALISIS.md), sección H).

## Convenciones

- Textos del juego, comentarios, documentación y mensajes de commit **en español**.
- Nombres: el juego es «NÚCLEO · Última luz» y su id técnico `nucleo-ultima-luz`. La compañera se llama LITH en código y en pantalla.
- Un cambio del motor (`js/engine.js`, `js/storage.js`, `js/campaign.js`) lleva su prueba en `tests/`.
- No cambiar el formato de guardado sin migración ni prueba con datos antiguos.
- No añadir dependencias de ejecución. Playwright y las herramientas de `tools/` son solo de desarrollo.
- Cada orden se trabaja en una rama `orden-NN-tema`; antes de unirla a `main`, `npm run test:all` en verde y el [CHANGELOG](CHANGELOG.md) al día.

## Límites conocidos de la verificación

- No se ha probado en un teléfono, una pantalla táctil ni un mando físicos: el tacto y el mando están emulados.
- El zoom del 125 % se comprobó con un viewport y una densidad equivalentes, no con el zoom nativo de una ventana visible.
- No se ha medido el rendimiento sostenido en móviles ni escuchado la mezcla de audio en altavoces.
- La voz hablada depende de que el sistema tenga una voz española local.
- Wake Lock, instalación como app y orientación dependen del navegador y del dispositivo.
- Los recorridos automáticos tienen buena puntería: no sustituyen la prueba con jugadores (ver [ANALISIS.md](ANALISIS.md), sección C).
