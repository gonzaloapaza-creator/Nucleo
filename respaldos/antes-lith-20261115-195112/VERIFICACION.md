# Verificación de NÚCLEO · Última luz v5

Fecha: 13 de noviembre de 2026. Proyecto confirmado en `C:\Users\GONZALO APAZA\Desktop\Nucleo`.

## Resultado

Se ejecutaron correctamente **39 pruebas de lógica** con `npm test`:

- 17 pruebas del motor anterior: oleadas, pausa, compras, pulso, tiradores, protección de tanques, divisores, soporte, fases del jefe, módulos, escudo, estadísticas, validación, topes de dificultad y simulación con cadencias de 30/60/144 FPS.
- 15 pruebas de campaña/AURA: manual por defecto; carga completa y duración de ocho segundos; rechazo de reactivación; regreso sin disparo retenido; recarga de 35 segundos activos; congelación por pausa, taller y documento oculto; interferencia y restauración de señal; derrota por refrigeración; necesidad de resolver el jefe además de evacuar; checkpoint exacto; slots independientes; repetición sin recompensas persistentes; migración v4 con originales conservados; datos corruptos; resultados asistidos separados; recorrido completo; progresión por tiempo de simulación; derrota y repetición de cada capítulo; idempotencia, alcance del arma y blindaje de transición que impide omitir fases del controlador.
- 7 pruebas de compañera/voz: ausencia de voz, prioridades, límite/caducidad/enfriamientos, descarte de consejos inválidos, pausa y limpieza, selección de voz española local, una intervención a la vez, atenuación/restauración, fallo de síntesis, ausencia de evento de final y consejos mínimos.

La batería anterior utiliza asistencia permanente de forma explícita para conservar sus supuestos de tiro automático. Las pruebas nuevas verifican por separado las reglas estándar manuales.

## Navegador

Se utilizó Microsoft Edge instalado en el equipo, mediante Playwright con perfiles temporales y sin interfaz visible. No se abrió ni modificó el almacenamiento de un perfil personal del navegador.

`tests/browser.test.cjs`: **17 grupos correctos**, adaptados a los controles v5. Cubren tutorial, pausa/ajustes sin reanudación accidental, compra y recuperación, ratón, selección de módulo, derrota/historial, pantalla completa, controles y taller en seis tamaños, pausa al girar y recarga offline mediante Service Worker.

`tests/campaign-browser.test.cjs`: recorrido adicional de la aplicación con estos resultados:

- Inicio manual y continuación visible únicamente con guardado válido.
- Escenas omitidas sin bloquear el combate.
- AURA activa temporalmente; pulsaciones repetidas no aumentan la duración; pausa congela el estado; vuelta a manual.
- Cinco capítulos completados por entradas de apuntado/disparo, pulso, asistencia temporal y compras con el saldo realmente ganado.
- Recuperación exacta del checkpoint de taller después de recargar.
- Taller entre capítulos, módulos y transferencia al siguiente sector.
- Desbloqueo de los cinco capítulos al completarlos.
- Inicio de una repetición sin modificar el checkpoint principal.
- Asistencia permanente explícita conservada al reintentar.
- Recuperación clásica desde la interfaz, con confirmación, resultado identificado y récord separado.
- Un único temporizador de audio tras desbloquearlo, pausar y reanudar repetidamente; límite de voces conservado.
- Carga sin SpeechSynthesis disponible: subtítulos y partida funcional.
- Objetivo, HUD y controles dentro de la pantalla; joystick y pulso simultáneos; liberación de entradas; acceso a ajustes y taller.
- Apertura directa `file://`, campaña y checkpoint válido.
- Sin excepciones JavaScript en los recorridos.

Tamaños emulados: **390×844, 844×390, 360×640, 640×360, 768×1024 y 320×568**. También se revisó escritorio a 1366×768.

Tras el último ajuste de distribución se repitieron las entradas simultáneas de joystick y pulso, tanto a la izquierda como a la derecha, en 640×360 y 768×1024. Se comprobó además que AURA y pulso no quedan debajo del joystick y que los puntos permanecen visibles en horizontal de poca altura.

Las capturas quedan en `test-results/campaign/` y `test-results/`. Se inspeccionaron visualmente inicio, escena, combate, pausa, taller, capítulos bloqueados/desbloqueados, ajustes y cierre. Se corrigieron el solapamiento AURA/joystick en vertical estrecha, el panel de compañera sobre el taller, la distribución del HUD y la correspondencia del auxiliar de refrigeración con su radio de contacto.

Se verificaron además 154 identificadores HTML únicos, 15 referencias locales y 19 recursos de caché existentes. El Service Worker incorpora todos los scripts y hojas de estilo de v5. No hay llamadas a `localStorage.clear()`.

## Alcance del recorrido de campaña

El recorrido determinista de Normal utiliza una estrategia que apunta al interferidor/soporte y después a la amenaza cercana, activa el pulso en grupos/proyectiles y compra potencia, cadencia y blindaje con créditos disponibles. Terminó los cinco capítulos en unos **223 segundos de simulación activa**, con **128 eliminaciones** en la semilla de la prueba. Ese tiempo excluye lectura y decisiones de taller.

No se modificaron vida, créditos, enemigos ni condiciones de victoria para ganar ese recorrido. Las comprobaciones unitarias de condiciones límite y algunas inspecciones antiguas de módulos sí construyen estados específicos: no se presentan como evidencia de balance.

También se completaron las cinco repeticiones desde sus equipos prefijados. La estrategia automática de prueba tiene buena puntería y no sustituye una evaluación humana de comodidad o dificultad.

## Cómo repetir las comprobaciones

```powershell
npm test
$env:NUCLEO_BROWSER_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
npm run test:browser
npm run test:campaign:browser
```

Las baterías de navegador abren servidores estáticos temporales propios y los cierran al terminar. Playwright solo se necesita para probar, no para jugar.

## Límites reales

- No se escuchó la mezcla en altavoces o auriculares. Se verificaron funcionamiento de Web Audio, estados, volúmenes, límite y secuenciador, no calidad perceptual.
- La voz real española depende de las voces locales instaladas y de su funcionamiento en el navegador. Se probaron selección/fallos con dobles y ausencia real en el recorrido de navegador; no se certifica una voz hablada offline en todos los equipos.
- No se usó un mando físico ni un teléfono real. La emulación táctil y el mapeo estándar no los sustituyen.
- No se midieron FPS ni consumo sostenido en el portátil del usuario. Se conservan calidad automática, caché de fondos y límites de efectos/audio.
- La campaña se completó mediante entradas simuladas; falta valorar el balance con jugadores humanos. En pantallas muy pequeñas el campo se reduce; horizontal ofrece más superficie.
- Wake Lock, instalación PWA y orientación dependen de las capacidades del navegador y dispositivo.
- El guardado es local. No hay sincronización entre navegadores, perfiles u orígenes ni ranking remoto.

## Respaldo y alcance de cambios

Respaldo previo a las ediciones: `respaldos/antes-campana-20261113-141624/`. Incluye los archivos originales del proyecto, documentación y pruebas, sin copiar node_modules ni respaldos anteriores.

Se trabajó en el proyecto local; no se utilizó Git, no se hicieron commits ni se publicó o conectó el juego a servicios externos.

