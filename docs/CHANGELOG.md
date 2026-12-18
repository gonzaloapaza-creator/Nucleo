# Cambios

Formato: la entrada más reciente primero. Cada orden de trabajo añade aquí lo que cambió para el jugador y para el desarrollo.

## 5.1.0 · 2026-12-17 · Orden 2: orden del proyecto

Sin cambios de jugabilidad: mismo balance, mismos controles y mismos guardados.

- **Git y GitHub.** Repositorio con rama `main`. El commit «Estado inicial v5» conserva el proyecto tal como estaba, incluidos los respaldos.
- **Limpieza.** Se eliminó `respaldos/`, que queda en el historial. Los 12 PNG originales de LITH pasan a `fuente-arte/`, fuera de la caché y de la publicación.
- **Nombre único.** «NÚCLEO · Última luz», con id técnico `nucleo-ultima-luz`, en `package.json`, `<title>`, el encabezado del menú y la caché del Service Worker. Antes convivían «nucleo-horizonte», «Defensa del reactor» y «Última luz».
- **aura → lith.** La compañera se llama LITH también en el código: `js/lith-companion.js`, `N.LITH`, eventos `lith*`, `s.lith`, `#lith*` y `.lith-*`.
- **Guardados compatibles.** Las partidas guardadas con el nombre anterior se siguen cargando, con prueba propia y datos reales.
- **Service Worker.** Prefijo de caché nuevo; al activarse, también borra las cachés del prefijo anterior.
- **Documentación.** README para jugadores, `docs/DESARROLLO.md` y este registro. `LEEME.md` y `VERIFICACION.md` se fusionaron aquí y se eliminó una ruta personal.
- **Créditos.** `CREDITOS.md` dice ahora la verdad: los 12 retratos de LITH (PNG y WebP) se generaron con ChatGPT (gpt-image), como muestran sus metadatos C2PA. Nueva sección «Uso de IA».
- **Pruebas.** Las de navegador usan `NUCLEO_BROWSER_PATH` si existe; si no, Edge en su ruta de Windows; y si no, el Chromium de Playwright (`tests/browser-path.cjs`). Nuevo `npm run test:all`.
- **CLAUDE.md** con el juego en cinco líneas, la línea base de balance, el flujo de trabajo por ramas y las reglas.

## Orden 1 · 2026-12-17 · Análisis

- [ANALISIS.md](ANALISIS.md): análisis de diseño, balance, presentación, arquitectura, rendimiento y recursos, con backlog priorizado.
- `tools/analisis/`: simulador de partidas, tablas de balance, capturas, arquitectura, recursos y rendimiento. Datos en `docs/analisis-datos/` y capturas en `docs/analisis-capturas/`.

## 5.0 · noviembre de 2026

Reconstruido de los registros de verificación y de los nombres de los respaldos (en el historial, commit «Estado inicial v5»).

- **17 nov · revisión visual.** Encuadre que reserva el radio de aparición, mira estable al cambiar el HUD y distribución para ambas manos. Revisión de diseño automática en 7 resoluciones y al 125 %. Caché `20261117-diseno-4`.
- **15 nov · LITH y diseño.** Retratos de LITH con 12 expresiones, cinco escenarios de suelo limpio, siluetas propias para cada enemigo, reactor ampliado y menú, HUD y taller reorganizados.
- **13 nov · campaña v5.** Campaña de cinco capítulos con objetivos propios, asistencia LITH temporal (8 s de asistencia y 35 s de recarga), compañera con subtítulos y voz local opcional, y slots de guardado independientes. Migración desde v4 sin borrar las claves clásicas. 39 pruebas de lógica y pruebas de navegador.

## 4.x · anterior

Defensa en modo supervivencia («clásico»). Sus guardados, récords e historial (`nucleo-v4-*`) se conservan y se muestran como clásicos.
