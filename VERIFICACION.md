# Verificación de diseño visual y escala · 17 de noviembre de 2026

## Estado y alcance

Se trabajó directamente en `C:\Users\GONZALO APAZA\Desktop\Nucleo`. El proyecto ya contenía una implementación anterior de esta fase: suelo simplificado en cinco ambientes, siluetas diferenciadas, reactor ampliado, selector de modalidad, HUD y taller reorganizados. Se revisó esa implementación y se corrigieron los problemas reales encontrados. No se utilizó Git ni se publicó el proyecto.

Respaldo nuevo, creado antes de editar: `respaldos/antes-revision-visual-20261117-191739/`. Contiene fuentes, estilos, HTML, Service Worker, pruebas y documentación del estado recibido. Se conservan los respaldos anteriores.

## Estructura confirmada

- `js/renderer.js`: Canvas 2D, transformación, encuadre, reactor, cuerpos de enemigos, proyectiles, retícula, apariciones, impactos y restos.
- `js/presentation.js`: cinco ambientes, equipo auxiliar, enlaces, antenas de interferidores, mejoras visibles y vista del taller. También contiene los arreglos musicales existentes, sin cambios en esta revisión.
- `js/app.js`: menú, HUD, taller, diálogos, entradas, compras y coordinación de pantallas.
- `css/styles.css`, `css/campaign.css` y `css/visual.css`: estilos base, campaña/LITH y distribución final adaptable.
- `js/lith.js`, `js/aura.js` y `assets/LITH/web/`: retratos aprobados, expresiones, subtítulos y asistencia. Sus recursos y lógica se conservaron.

## Presentación terminada

Los cinco sectores conservan superficies oscuras de contraste bajo y detalles periféricos: reactor azul/turquesa, refrigeración gris fría, comunicaciones violetas, fundición cálida y exterior con ruinas y amanecer. No vuelve el anillo industrial ni los conductos que cruzaban el campo.

Se conservaron las siluetas propias de explorador, interceptor, tanque, tirador, divisor, soporte y jefe. Se reforzaron los contornos cuando baja la escala; el interferidor tiene un símbolo de señal distinto de la cruz de reparación del soporte, además de sus antenas. Los enemigos dirigidos a C-02 orientan su cuerpo y cañón hacia ese objetivo, coincidiendo con su línea de aviso. La retícula mantiene un radio mínimo de 8 píxeles CSS y un trazo legible en pantallas pequeñas. El marcado de prioridad también conserva grosor visible.

El reactor mantiene su cámara central de radio 34 frente a los 23 del diseño industrial (+48 %). Los cascos comunes aprovechan aproximadamente un 22–30 % más de su radio de dibujo inicial; se mantiene la tolerancia de seis unidades que ya utiliza el disparo. Cañones, antenas y anclajes se leen como detalles exteriores. No se cambiaron colisiones para agrandar unidades.

El menú conserva las acciones de la modalidad seleccionada y su guardado junto a Continuar. Se verificó también con guardados presentes, incluyendo altura útil de 680 px. El taller conserva tarjetas con nivel, efecto actual/siguiente, precio y motivo de bloqueo, compra por teclado y desplazamiento sin una barra inferior encima del contenido.

El HUD distingue FASE de OLEADA según la modalidad. En horizontal compacto se elimina la fase repetida en misión y el anuncio duplicado de oleada. Misión/LITH y jefe/avisos ocupan columnas opuestas y se reflejan para zurdos. Durante la asistencia, la prioridad ocupa el lugar del botón de activación en ese diseño compacto. Los detalles de objetivo son breves. En vertical, notificaciones, retrato/subtítulo y habilidades tienen bandas separadas. Los ojos rojos y los retratos aprobados de LITH se conservan.

## Escala, encuadre y apuntado

`Renderer.layout()` reserva el radio real de aparición, 294, más 50 unidades de margen para el cuerpo del jefe, salud y avisos. Utiliza una sola escala uniforme. El campo relevante se conserva completo; no se amplió mediante un zoom que recorte apariciones.

El encuadre mide las cajas reales del jefe, asistencia, joystick, pulso y escudo. En escritorio, si un control ocupa una esquina, busca un centro que aproveche el espacio libre antes de reducir el campo. En horizontal compacto refleja las reservas según la mano elegida. En vertical reserva el espacio real de LITH y una banda para las notificaciones. La búsqueda ocurre al cambiar la distribución, no en cada fotograma.

`screen()` y `world()` comparten escala, desplazamiento, rectángulo real del Canvas y sacudida opcional. La aplicación vuelve a convertir la última posición del puntero si cambia el encuadre durante el combate: la mira sigue bajo el puntero aunque aparezca un elemento del HUD. Cambiar de tamaño o girar conserva la liberación segura de entradas existente.

Se comprobaron por hash, contra el respaldo nuevo, `engine.js`, `storage.js`, `campaign.js`, `config.js`, `audio.js`, `aura.js`, `lith.js` y `presentation.js`: permanecen idénticos. Se conservan combate, distancias, velocidades, alcance, economía, dificultades, objetivos, progresión y formato de guardados.

## Pruebas y capturas

- `npm test`: **39 pruebas correctas** (17 de motor, 15 de campaña/asistencia y 7 de compañera/voz).
- `npm run test:browser`: **17 grupos correctos**, incluidos compras, recuperación, ratón, tacto simultáneo, orientación, pantalla completa y recarga offline con la caché actualizada.
- `npm run test:campaign:browser`: **cinco capítulos completados**, checkpoint restaurado, repeticiones aisladas, recuperación clásica y apertura directa `file://`; sin excepciones JavaScript.
- `npm run test:visual`: **14 variantes y 28 configuraciones correctas**, más cuatro estados con LITH activa para zurdos. Sin excepciones JavaScript, recortes ni superposiciones detectados. Ratón y eventos táctiles reales mediante CDP apuntan y producen impactos después de redimensionar; la retícula conserva el puntero cuando cambia el HUD y la transformación inversa tiene error inferior a `1e-8`.

Comprobación estática: JavaScript válido, **165 identificadores HTML únicos**, 17 referencias locales existentes y recurso visual incluido en la caché.

La prueba visual anterior congelaba las escenas poniendo `phase = paused`, lo que ocultaba el jefe y deshabilitaba los controles. Ahora congela únicamente `engine.update`, conservando el HUD de combate. Exige que el jefe esté visible y que existan ocho avisos reales de aparición; comprueba recortes, paneles sobre el campo y paneles entre sí. Incluye notificaciones del pulso junto a LITH, ambas manos y cambios del HUD sin movimiento nuevo del ratón. Los estados construidos sirven para inspeccionar presentación; no se presentan como evidencia de balance.

Resoluciones: **1920 × 1080, 1366 × 768, 1280 × 720, 1024 × 768, 844 × 390 y 390 × 844**, más **1366 × 680**. Cada una se revisa también con viewport CSS y densidad equivalentes al **125 %**: 14 variantes y 28 configuraciones contando ambas manos.

- Galería comparativa: `test-results/diseno/index.html`.
- Antes de la fase visual: `test-results/diseno/before/`.
- Estado previo a esta revisión: `test-results/diseno/revision-before/`.
- Resultado final: `test-results/diseno/after/`.
- Geometría y errores: `test-results/diseno/after/report.json`.
- Recorrido de campaña y pruebas generales: `test-results/campaign/` y `test-results/`.

`focused/` y `revision-after/` son salidas intermedias dentro de `test-results/diseno/`. La revisión automática bloqueó por política su borrado recursivo; se conservaron. La galería final enlaza `after/`.

Hay **104 capturas finales** de menú, menú con guardado, supervivencia, combate mixto con jefe/interferidor/objetivo secundario/LITH, ambas manos, asistencia activa, taller y ajustes. A 1366 × 768 se incluyen los cinco ambientes, pocos enemigos, grupo numeroso, pulso y varios proyectiles simultáneos.

## Archivos modificados en esta revisión

`index.html`, `js/renderer.js`, `js/app.js`, `css/visual.css`, `sw.js`, `tests/visual-review.cjs`, `README.md` y `VERIFICACION.md`. También se regeneraron capturas, informes y la galería de pruebas. El Service Worker conserva los recursos locales y cambia el identificador de caché a `20261117-diseno-4`.

## Límites de verificación

El 125 % se comprobó con viewport CSS y densidad equivalentes; queda revisar el zoom nativo en una ventana visible. No hubo navegador conectado a la aplicación: se usó Edge sin interfaz visible, mediante las pruebas locales y perfiles temporales. No se utilizaron perfiles personales.

Falta evaluación en teléfono, pantalla táctil o mando físicos, comodidad humana y rendimiento sostenido en el equipo. En horizontal muy corto y vertical con zoom las unidades ocupan menos píxeles para mantener el campo completo; los fragmentos son el límite visual más pequeño. Los menús y el taller permiten desplazamiento cuando hace falta. No se produjeron voces, música ni escenas narrativas nuevas.

---

## Registro anterior de campaña (conservado)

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

