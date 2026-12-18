# Verificaci?n de dise?o visual y escala ? 15 de noviembre de 2026

## Estado encontrado y trabajo terminado

La campa?a v5, los retratos aprobados de LITH y parte de la distribuci?n del taller ya estaban implementados. La orden de dise?o segu?a pendiente: el renderizador conservaba el gran anillo, conductos, placas y c?rculos permanentes; el inicio mostraba las dos modalidades juntas y los paneles invad?an parte del campo.

Se respald? el estado encontrado en `respaldos/antes-diseno-20261115/` antes de editar. No se us? Git ni se public? el proyecto.

Se sustituy? el fondo industrial dominante por una superficie oscura de contraste bajo, con detalles perif?ricos e identidad crom?tica en los cinco sectores. Las unidades tienen cuerpos y siluetas diferentes: explorador compacto, interceptor direccional, tanque ancho, tirador con ca??n, divisor de dos segmentos, soporte con brazos, interferidor con antenas y jefe con testigos de fase. El casco com?n crece aproximadamente un 22?30 % en unidades de dibujo, dentro del radio real m?s la tolerancia de tiro existente; la c?mara luminosa del reactor pasa de radio 23 a 34 (+48 %). El aumento visible final depende del encuadre de cada pantalla, conservando el campo completo. El fragmento simplifica su forma y procura un di?metro m?nimo de 8 px, limitado por la correspondencia con el impacto.

El inicio tiene selector de modalidad y guardados junto a sus botones; recuperaci?n cl?sica e historial son secundarios. Se acortaron los objetivos del HUD, aument? la tipograf?a, se conservaron los retratos y ojos rojos de LITH y se integr? la carga en su control. El taller muestra nivel, efecto actual/siguiente, precio y motivo de bloqueo; el bot?n de continuar ocupa su propio espacio. En vertical peque?o hay una columna y desplazamiento. El consejo de orientaci?n participa del flujo del men?.

## Escala y entradas

`Renderer.layout()` ajusta un c?rculo de combate con margen alrededor del radio de aparici?n 294. Reserva el lateral para misi?n/LITH en escritorio y horizontal corto, y bandas separadas en vertical. Tiene en cuenta la esquina del pulso para que el campo no pase debajo del bot?n. El fondo perif?rico puede recortarse; el campo relevante mantiene escala uniforme.

`screen()` y `world()` comparten escala, desplazamiento, rect?ngulo real del Canvas y desplazamiento de c?mara. El dibujo emplea esa misma transformaci?n, tambi?n durante la sacudida opcional. Un observador actualiza el encuadre cuando cambia la altura de HUD, misi?n, jefe o controles. No se estira el Canvas.

Los cuerpos se dimensionaron considerando el radio de colisi?n y los seis puntos adicionales de tolerancia que ya emplea el arma. Antenas, anclajes, ca?ones y avisos son detalles de presentaci?n. No se alteraron distancias, velocidades, da?o, alcance, econom?a ni condiciones de victoria. Comparaci?n byte a byte con el respaldo: `engine.js`, `storage.js`, `campaign.js`, `audio.js`, `aura.js` y `lith.js` permanecen id?nticos. `config.js` solo cambia colores de enemigos.

## Pruebas de esta entrega

- `npm test`: **39 pruebas correctas** (17 de motor, 15 de campa?a/asistencia, 7 de compa?era/voz). El recorrido Normal conserva 128 eliminaciones y unos 223 segundos de simulaci?n.
- `npm run test:browser`: **17 grupos correctos**, incluidos compras, restauraci?n, rat?n, controles t?ctiles simult?neos, giro, pantalla completa y recarga offline con Service Worker.
- `npm run test:campaign:browser`: cinco cap?tulos completados mediante entradas y compras reales; checkpoint restaurado, repeticiones aisladas, recuperaci?n cl?sica y apertura directa `file://`; sin excepciones JavaScript.
- `npm run test:visual`: diez variantes de pantalla/zoom; comprobaci?n de geometr?a, acceso a todas las compras y continuar sin elementos encima, compra por teclado, ajustes y selector de modalidad. Rat?n y eventos t?ctiles reales mediante CDP apuntan y producen impactos despu?s de redimensionar a 1366 ? 768, 1024 ? 768 y 1280 ? 720. La transformaci?n inversa tiene error num?rico inferior a 1e-8 unidades.

Resoluciones solicitadas comprobadas: **1920 ? 1080, 1366 ? 768, 1280 ? 720, 1024 ? 768, 844 ? 390 y 390 ? 844**. Se a?adi? **1366 ? 680** para representar altura ?til reducida por las barras del navegador. Zoom equivalente del **125 %**: 1366 ? 768, 1024 ? 768 y 390 ? 844, reduciendo viewport CSS y aumentando densidad en la misma proporci?n. Las bater?as existentes tambi?n revisan 360 ? 640, 640 ? 360, 768 ? 1024 y 320 ? 568.

Capturas de men?, supervivencia, combate mixto con jefe/interferidor/objetivo secundario/LITH, taller y ajustes. A 1366 ? 768 se a?adieron cinco ambientes, pocos enemigos, grupo numeroso, pulso, rayos aliados y varios proyectiles. Los estados de estas capturas se construyen para revisar presentaci?n; no son pruebas de balance. Se inspeccionaron capturas y corrigieron los avisos sobre unidades, la barra del jefe en vertical, LITH/joystick en tablet y el consejo de orientaci?n sobre acciones de inicio.

- Galer?a local de comparaciones: `test-results/diseno/index.html`.
- Antes: `test-results/diseno/before/` (18 PNG del estado encontrado).
- Despu?s: `test-results/diseno/after/`.
- Geometr?a y excepciones: `test-results/diseno/after/report.json`.

El Service Worker incorpora `css/visual.css` y tiene identificador de cach? actualizado. Se conservan ejecuci?n offline y apertura por doble clic. Las pruebas emplearon Edge sin interfaz visible y perfiles temporales.

## Archivos modificados

`index.html`, `js/renderer.js`, `js/presentation.js`, `js/config.js`, `js/app.js`, `css/visual.css` (nuevo), `sw.js`, `package.json`, `tests/browser.test.cjs`, `tests/shots.cjs`, `tests/visual-review.cjs` (nuevo), `README.md` y este documento. No se cambiaron las im?genes de LITH.

## L?mites de la verificaci?n

El zoom se comprob? con viewport CSS y densidad equivalentes; queda revisar el ajuste nativo de zoom en una ventana visible. No se usaron tel?fono, mando ni pantalla t?ctil f?sicos. Falta valoraci?n humana de comodidad y rendimiento sostenido en el equipo del usuario. En horizontal de poca altura las unidades necesariamente ocupan menos p?xeles para conservar las apariciones; en vertical los men?s y el taller permiten desplazarse. No se produjeron nuevas voces, m?sica ni escenas narrativas.

---

## Registro anterior de campa?a (conservado)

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

