# Créditos de NÚCLEO · Última luz

## Código y narrativa

HTML, CSS, JavaScript, Canvas 2D y Web Audio, sin frameworks. Los capítulos, las conversaciones de LITH, los objetivos y las composiciones de enemigos están escritos para esta campaña en `js/campaign.js`.

La v5 amplía una versión anterior de NÚCLEO (v4, el modo clásico de supervivencia). **Pendiente (autor):** indicar la autoría y la licencia de esa versión base; hasta ahora este archivo decía conservar su atribución, pero no la recogía.

## Arte

- **Reactor, torreta, enemigos, escenarios, efectos y vista del taller:** dibujo procedural en `js/renderer.js` y `js/presentation.js`. No hay fotografías ni sprites descargados.
- **Retratos de LITH:** imágenes generadas con IA (ver «Uso de IA»). Los PNG originales están en `fuente-arte/` y el juego usa copias WebP en `assets/LITH/web/`.
- **Avatar CSS de LITH** (`css/campaign.css`): formas CSS originales. Solo se muestra si no carga un retrato.
- **Iconos de la interfaz:** SVG incluidos en `js/config.js`.
- **Iconos de instalación** (`assets/icon*`): incluidos en el proyecto, sin autor documentado ni metadatos de procedencia.
- **Tipografía:** fuentes del sistema (Bahnschrift y Segoe UI en Windows; `system-ui` en otros sistemas). No se descargan fuentes.

## Audio

Música y efectos sintetizados con Web Audio en `js/audio.js` y `js/presentation.js`. Última luz, Entre circuitos, Protocolo activo, Cerco, Centinela y Amanecer son arreglos originales; no hay grabaciones, bancos de sonidos ni música de terceros.

La voz de LITH usa SpeechSynthesis con una voz española local (`localService=true`) del sistema o del navegador, con sus propias condiciones de uso. No se distribuye ningún archivo de voz. Si no hay voz, el juego usa subtítulos y una señal sintetizada.

## Uso de IA

### Retratos de LITH

Los 12 retratos de LITH (12 PNG originales y sus 12 WebP) se generaron con **ChatGPT (gpt-image, de OpenAI)**. Lo muestran los metadatos de procedencia C2PA de cada PNG en `fuente-arte/`:
- herramienta: «ChatGPT» / «gpt-image»;
- tipo de origen: `trainedAlgorithmicMedia` (contenido generado por un modelo);
- firma: «OpenAI Media Service API», con marca de agua;
- fechas: 14 y 15 de noviembre de 2026.

Los WebP de `assets/LITH/web/` son copias reducidas y alineadas de esos PNG, hechas con `tools/build-lith-portraits.cjs`. La conversión no conserva los metadatos; por eso se declara aquí.

### Código

- **Pendiente (autor):** [describe cómo usaste asistentes de IA para escribir el código].
- Lo que consta en el repositorio: el análisis de la Orden 1 (`docs/ANALISIS.md`, `tools/analisis/`) y la reorganización de la Orden 2 se hicieron con Claude Code (Anthropic), siguiendo las instrucciones del autor. Esos commits llevan la línea «Co-Authored-By: Claude».

## Dependencias

- **Para jugar:** ninguna. No hay CDN, API, claves, telemetría ni servicios externos.
- **Para desarrollar:** Playwright (licencia Apache-2.0), declarado en `package.json`, para las pruebas de navegador con Edge o Chromium. Ni el navegador ni sus voces forman parte del juego.
