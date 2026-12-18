# NÚCLEO · Última luz · v5

Juego local de defensa del reactor R-04 con campaña de cinco capítulos, compañera LITH y supervivencia independiente. HTML, CSS, JavaScript, Canvas 2D y Web Audio; sin framework, cuentas ni servicios externos.

## Abrir y jugar

Abre **index.html** con doble clic. También puedes ejecutar `node server.cjs` o `npm start` y entrar a http://localhost:3000. No necesitas instalar paquetes para jugar.

Elige Relax, Normal o Intenso y después Nueva campaña o Nueva supervivencia. La dificultad es independiente de la modalidad. Continuar aparece solo cuando existe un checkpoint válido. Una campaña en curso requiere confirmación para reemplazarla.

## Campaña

El reactor principal permanece en el refugio. El operador transfiere el control a nodos defensivos de sectores conectados a R-04. Cada capítulo tiene tres fases, introducción omisible, intervenciones de LITH, cierre y resultado con estadísticas reales.

| Capítulo | Sector | Objetivo |
|---|---|---|
| Despertar | Cámara principal del reactor | Completar el arranque y resistir tres oleadas; guía de apuntado, pulso y LITH. |
| Bajo presión | Refrigeración | Mantener operativos el nodo y el equipo auxiliar cercano; perder cualquiera causa derrota. |
| La señal | Comunicaciones | Transmitir al 100 %. Los interferidores con antenas rosas detienen el progreso mientras están activos. |
| Protocolo roto | Fundición y control industrial | Recuperar tres enlaces en orden; cada enlace activa su terminal y cableado azul. El último tiene un Centinela con soporte y blindados. |
| Última luz | Nodo exterior y amanecer | Completar la evacuación y destruir al controlador de tres fases; ambas condiciones son necesarias, además de despejar las amenazas. |

El protocolo de contención defectuoso y la respuesta del exterior se revelan en las escenas. Los objetivos usan tiempo de simulación: pausa, talleres, escenas y pestaña oculta no los hacen avanzar. Llegan refuerzos cuando falta completar un objetivo tras despejar una formación.

Después de cada fase hay un taller seguro. Al completar un capítulo, la pantalla de resultado lleva a un taller antes de transferir al sector siguiente. Las mejoras, módulos, estadísticas, economía y carga de LITH continúan entre capítulos. La refrigeración solo existe en su sector.

La selección de capítulos permite repetir los desbloqueados con equipamiento prefijado según el capítulo. Esas partidas no escriben checkpoints, créditos, desbloqueos, historial ni récords de la campaña principal.

## Controles

| Acción | Ratón / teclado | Táctil | Mando estándar |
|---|---|---|---|
| Apuntar | Ratón sobre el campo; flechas para ocho direcciones | Joystick o dedo sobre el campo si se desactiva el joystick | Stick derecho |
| Disparar manualmente | Mantener clic o X | Arrastrar joystick o mantener dedo | RT |
| Asistencia LITH | A o botón LITH | Botón LITH | Y |
| Priorizar durante LITH | Clic en una máquina | Toque en una máquina | Selector de prioridad de la interfaz |
| Pulso | Espacio o botón | Botón; admite un segundo dedo | A |
| Pausa | P / Esc o botón | Botón | Start |
| Pantalla completa | F o botón | Inicio / pausa | Interfaz |
| Disparo sostenido opcional | Activar el ajuste y alternar con J; sigue la retícula manual | Mantener joystick | Mantener RT |

El disparo sostenido no selecciona objetivos. Menús, pérdida de foco, pausa y fin de asistencia liberan las entradas. Las coordenadas de apuntado se recalculan al cambiar tamaño o pantalla completa. Los menús admiten Tab, Enter y Espacio, con foco visible.

## Asistencia LITH

- Cada partida nueva comienza al 100 %. Solo se activa con carga completa.
- Controla apuntado y disparo durante **8 segundos**, con el daño, cadencia, alcance e intersecciones del arma normal.
- Avisa a falta de tres segundos y devuelve el control manual sin disparo retenido.
- Recarga en **35 segundos de combate activo**, fuera de la asistencia.
- No acumula duración, no se reactiva sola ni se rellena al abrir pantallas. La carga se conserva en checkpoints y entre fases/capítulos.
- El pulso y el marcado de prioridad siguen disponibles durante su intervención.
- Estados visibles: LISTA, ACTIVA con segundos, RECARGANDO con porcentaje.

Ajustes → Accesibilidad permite asistencia permanente. Activarla marca la partida como asistida, incluso si luego se desactiva. Los récords asistidos y estándar están separados por modalidad y dificultad.

LITH utiliza mensajes escritos locales con prioridades, enfriamientos, cola de cuatro, caducidad y subtítulos. Su avatar distingue espera, habla, alerta, control y recarga. La voz usa únicamente una voz española local que ofrezca el navegador. Si falta o falla, quedan subtítulos y una señal breve; esa señal no es voz hablada. No se incluye una grabación ni se garantiza que el sistema tenga una voz española instalada.

## Taller y combate

Se conservan potencia, cadencia, blindaje, amplificador y reparación, con precios y efectos visibles. El taller muestra una vista del nodo y una recomendación de LITH según integridad o amenazas. Las compras siempre las decide el jugador.

Se conservan exploradores, interceptores, tanques protectores, tiradores, divisores, soportes, fragmentos, Centinelas, pulso, escudo y los cinco módulos: perforación, arco, criogenia, satélite y escudo. En supervivencia continúa la composición creciente de oleadas y un jefe cada cinco oleadas. La campaña usa composiciones escritas y escalado acotado.

El controlador final protege brevemente el casco durante las transiciones de fase: dispara una descarga, una ráfaga doble y una descarga con interceptores según la fase. Las líneas rojas anticipan sus ataques.

## Guardado y compatibilidad

El guardado v5 usa claves `nucleo-v5-*` y slots independientes de campaña y supervivencia. Guarda al inicio de cada capítulo, en talleres, tras compras/elección de módulo y al completar un capítulo. No guarda enemigos a mitad de combate. Reintentar campaña restaura integridad, créditos, mejoras, módulos, estadísticas y carga del checkpoint; no vuelve a conceder recompensas anteriores. Las escenas no se repiten al reintentar. La preferencia de accesibilidad para asistencia permanente sigue aplicándose al continuar o reintentar.

El checkpoint válido v4 se copia a supervivencia al migrar. Las claves originales `nucleo-v4-*` se conservan. El menú permite recuperar explícitamente ese taller clásico, confirmando el reemplazo del slot de supervivencia. Los récords e historial v4 se identifican como clásicos; las partidas continuadas desde v4 mantienen ese origen y su récord separado, sin competir contra partidas nuevas v5. Las preferencias compatibles se conservan; la antigua preferencia Auto no activa asistencia permanente.

Los datos corruptos se rechazan sin bloquear el inicio. Nunca se usa `localStorage.clear()`. Si el navegador impide guardar, el juego sigue en la pestaña y muestra el fallo. Cambiar de navegador, perfil u origen (por ejemplo, file:// frente a localhost) puede mostrar otros datos locales.

## Gráficos y sonido

Cinco ambientes procedurales: acero azul, refrigeración clara con vapor periférico, comunicaciones violetas, fundición naranja y exterior con ruinas y luz de amanecer. Fondos cacheados; sombras, materiales, mecanismos, torreta separada, avisos de ataque, interferidores reconocibles y mejoras visibles en el nodo.

Seis arreglos originales sintetizados: **Última luz**, **Entre circuitos**, **Protocolo activo**, **Cerco**, **Centinela** y **Amanecer**. Tienen motivos, armonías y ritmos distintos, capas sincronizadas de base/ritmo/tensión, transiciones por compás y atenuación durante la voz. Un solo secuenciador; no se reinicia por cada oleada. Volúmenes independientes: general, música, efectos, ambiente y voz.

Todo funciona sin descargas de fuentes, imágenes o música. El Service Worker incluye el conjunto v5 completo y no se registra bajo file://. En localhost se habilita con `?offline=1`.

## Código y pruebas

- `js/campaign.js`: capítulos, diálogos, reglas de objetivos y balance.
- `js/engine.js`: simulación, combate, objetivos, checkpoints en memoria y asistencia.
- `js/aura.js`: mensajes, voz, cola y estados de compañera.
- `js/storage.js`: validación, migración, slots, historial y récords.
- `js/presentation.js`: escenarios, mejoras visibles, vista del taller y arreglos musicales.
- `js/app.js`: pantallas, entradas, persistencia y único bucle fijo a 120 Hz.

```powershell
npm test
$env:NUCLEO_BROWSER_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
npm run test:browser
npm run test:campaign:browser
```

Las pruebas de navegador requieren Playwright, ya presente en este espacio; no es una dependencia del juego. Ambas baterías crean su propio servidor local y perfiles temporales de prueba. Consulta VERIFICACION.md para resultados y límites.

Respaldo previo a esta entrega: `respaldos/antes-campana-20261113-141624/`. Contiene fuentes, recursos, documentos y pruebas originales; no incluye node_modules ni otros respaldos. No se utilizó Git ni se publicó el proyecto.

