# NÚCLEO · Horizonte — Versión 4

Versión completa del juego de defensa de base. HTML, CSS y JavaScript, sin frameworks, sin Supabase y sin cuentas. La lógica, la música y los efectos funcionan en el dispositivo del jugador.

## 1. Cómo abrirlo en Visual Studio Code

1. Extrae el ZIP completo. No ejecutes el juego dentro del archivo comprimido.
2. Abre la carpeta `nucleo-v4` desde **Archivo → Abrir carpeta**.
3. Abre `index.html` con **Live Server**.
4. Pulsa **Iniciar defensa**.

No necesitas `npm install`, base de datos, claves de API ni descargar sonidos para jugar.

También puedes abrir directamente `index.html` con doble clic. El combate y la música funcionan, pero la instalación PWA y el caché offline requieren un servidor y un contexto compatible. Para probar guardado y audio de manera consistente, usa Live Server.

### Alternativa con Node.js, sin instalar paquetes

Abre la terminal dentro de `nucleo-v4`:

```bash
node server.cjs
```

Luego abre `http://localhost:3000`. También puedes ejecutar `npm start`. Detén el servidor con Ctrl+C.

### Si vienes de la versión anterior

Esta entrega tiene una estructura nueva. Conserva una copia de tu proyecto anterior y prueba primero esta carpeta completa.

Si deseas reemplazar tu proyecto, copia juntos `index.html`, `css`, `js`, `assets`, `manifest.webmanifest` y `sw.js`. No mezcles el HTML nuevo con el antiguo `game.js`. El nuevo HTML carga siete archivos JavaScript en un orden definido.

Los archivos de pruebas y documentos no son necesarios para jugar. `server.cjs` y `package.json` son opcionales.

## 2. Qué incluye

### Interfaz y pantallas

- Inicio, combate, taller y resultados separados dentro de una sola página.
- Ventanas de ajustes, ayuda, historial y confirmación.
- Diseño para escritorio, celular vertical y celular horizontal.
- Canvas a pantalla completa con una zona circular de combate íntegra.
- Ningún borde de aparición cambia al girar el teléfono: las coordenadas de la simulación son fijas.
- Botones táctiles grandes y opción para zurdos.
- Pantalla completa real cuando el navegador permite la API.
- Intento de orientación horizontal en dispositivos táctiles compatibles; alternativa manual cuando no está disponible.
- Acceso a pantalla completa desde el inicio y desde la pausa.
- Pausa automática al cambiar de pestaña, perder el foco o cambiar entre vertical y horizontal.
- Joystick táctil opcional para apuntar; el segundo dedo puede activar el pulso.
- Mira automática con prioridades y marcado de un enemigo mediante toque/clic.

### Combate y progresión

- Tres dificultades: Relax, Normal e Intenso.
- Oleadas con presupuesto de amenaza y composición variable.
- Apariciones individuales al inicio y grupos de 2, 3 y 4 a partir de las oleadas 4, 12 y 24.
- Exploradores, veloces, tiradores, tanques, divisores y soportes.
- Fragmentos generados por los divisores.
- Un Centinela cada cinco oleadas, con tres fases.
- Disparos enemigos que el pulso puede destruir.
- Señales de aparición y líneas de aviso antes de ataques a distancia.
- Mejoras de potencia, cadencia, blindaje, amplificador del pulso y reparación.
- Reparación del 45% de la vida máxima: su precio depende de la oleada, no de cuántas veces hayas reparado.
- Elección de un módulo después de derrotar a cada jefe.
- Cinco módulos: perforación, arco eléctrico, pulso criogénico, satélite y escudo de emergencia.
- Máximo de tres niveles por módulo. Si todos están completos, ya no se ofrece una elección.
- Estadísticas finales y consejo según el tipo de enemigo que más daño causó.

### Audio y rendimiento

- Música electrónica original sintetizada en tiempo real, con ambientes de menú/taller, combate y jefe.
- Efectos diferenciados para disparos, destrucción, daño, compras, pulso, escudo, fin de oleada y derrota.
- Volúmenes independientes para música y efectos.
- Audio iniciado a partir de una interacción del jugador.
- Animaciones cortas de entrada y compra, partículas, rayos, anillos y retroceso.
- Ajuste de movimiento reducido y respeto por la preferencia del dispositivo.
- Calidad alta, ahorro y automática.
- La calidad automática reduce el presupuesto gráfico si detecta lentitud sostenida. No cambia la dificultad.
- Simulación fija a 120 pasos por segundo; el dibujo usa la frecuencia disponible.
- Límites de enemigos, partículas y voces de audio.

### Persistencia y plataforma

- Guardado automático al llegar al taller, comprar y elegir un módulo.
- Continuación desde el último taller al recargar o volver al inicio.
- Récord por dificultad y últimas diez partidas terminadas.
- Preferencias locales persistentes.
- Soporte de combate con mando estándar.
- Mantener la pantalla encendida durante el combate cuando Wake Lock está disponible.
- Manifest, iconos y Service Worker para instalación y caché offline.
- Sin telemetría, anuncios, dependencias de CDN ni llamadas a servicios externos durante el juego.

## 3. Controles

| Acción | Escritorio | Celular | Mando estándar |
|---|---|---|---|
| Apuntar/disparar | Mantener clic en modo manual | Joystick; o mantener dedo si se desactiva el joystick | Stick derecho apunta; RT dispara |
| Mira automática/manual | A o botones | Botones Auto/Manual | Y |
| Pulso | Espacio o botón | Botón Pulso, también con segundo dedo | A |
| Pausa | P, Escape o botón | Botón superior | Start |
| Pantalla completa | F o botón | Inicio o menú de pausa | Desde interfaz |
| Marcar enemigo | Clic en modo automático | Toque en modo automático | Usar prioridades automáticas |

Los atajos no actúan dentro de diálogos ni al editar ajustes. Espacio activa un botón si ese botón tiene foco, en lugar de activar el pulso.

El mando se usa para el combate. Los menús se manejan con ratón, teclado o pantalla táctil. Los nombres físicos de botones pueden variar entre marcas; se usa el mapeo estándar del navegador.

## 4. Enemigos y estrategia

| Tipo | Desde | Función |
|---|---:|---|
| Explorador | 1 | Avanza directamente al núcleo. |
| Veloz | 3 | Prepara una aceleración y después vuelve a su velocidad normal. |
| Tirador | 4 | Se detiene a distancia, anuncia y dispara proyectiles. |
| Centinela | Cada 5 | Dispara incluso durante su avance; se acerca más y ataca más rápido al perder vida. |
| Tanque | 6 | Reduce un 40% el daño de disparos recibido por aliados a menos de 62 unidades. No protege otros tanques ni al jefe. |
| Divisor | 8 | Genera dos fragmentos pequeños al morir. |
| Soporte | 10 | Recupera un 6% de la vida máxima de aliados cercanos cada 2,5 s. |

Las prioridades automáticas son:

- **Cercano:** menor distancia al núcleo.
- **Débil:** menor vida restante.
- **Peligroso:** estimación que combina cercanía, velocidad, daño y tipo de enemigo.

Un enemigo marcado tiene prioridad. Los disparos respetan la primera intersección del rayo: un enemigo alineado delante puede recibir el impacto antes. Perforación ayuda a atravesar estos grupos.

El pulso alcanza 210 unidades alrededor del núcleo; empuja, daña y destruye proyectiles próximos. No se puede usar para alcanzar cualquier punto del mapa. El amplificador aumenta su daño y reduce la recarga; al superar una oleada se descuentan cinco segundos de recarga.

## 5. Guardado: qué conserva y qué no

Se guarda el estado al terminar la oleada y después de cada compra/elección del taller. Si cierras el navegador durante el combate, vuelves al taller previo; no se guardan enemigos a mitad de una oleada.

- Solo existe una partida en curso guardada.
- Iniciar otra defensa pide confirmación si hay una guardada.
- Reiniciar elimina el taller de esa partida, pero conserva récords e historial.
- Al perder se elimina la partida en curso y se registra el resultado.
- No hay guardado antes del primer taller.
- Los datos pertenecen al navegador y origen utilizados. Cambiar entre `localhost`, una IP, `file://` y otro puerto puede mostrar datos diferentes.
- Si el navegador bloquea o llena el almacenamiento, el juego avisa y continúa en memoria.
- No es sincronización en la nube. No hay Supabase.

Esta edición usa claves `nucleo-v4-*`. Las puntuaciones antiguas no se mezclan con las nuevas porque cambió el balance. Las claves de récord de versiones anteriores no se borran. Se recuperan algunas preferencias de `nucleo-preferences-v1` cuando existen.

## 6. Pantalla completa, orientación e instalación

Usa el botón de pantalla completa antes de empezar, o desde la pausa. En móvil se intenta bloquear la orientación en horizontal cuando el navegador permite hacerlo.

No es posible garantizar el bloqueo automático en todos los navegadores, especialmente en todas las variantes de Safari/iOS. Si se rechaza, gira el dispositivo manualmente. No se utiliza una rotación CSS artificial del juego.

La pantalla completa incluye los diálogos y controles. Al salir se libera el bloqueo de orientación, si estaba activo.

El fondo ocupa la pantalla; el área circular de combate conserva su proporción. El espacio lateral se aprovecha para controles. No se estira ni recorta la simulación para llenar un rectángulo de otra proporción.

### Modo offline y PWA

- En HTTPS se intenta registrar el Service Worker automáticamente.
- En `localhost` se desactiva por defecto para que el caché no interfiera mientras editas con Live Server.
- Para probarlo localmente, abre `http://localhost:3000/?offline=1` y espera a que termine la carga. Después puedes probar sin conexión.
- Debe haberse descargado el conjunto completo de archivos antes de cerrar la conexión.
- En navegadores compatibles aparece **Instalar juego** cuando el navegador ofrece la instalación. En otros, utiliza la opción de instalación o añadir a inicio de su propio menú.
- En `file://` no se registra el Service Worker. La carpeta descargada sigue permitiendo jugar directamente sin red.
- La PWA no obliga a jugar en horizontal: conserva la alternativa vertical.
- Al detectar un nuevo Service Worker se ofrece **Actualizar versión** en el inicio. La recarga se confirma y conserva el último taller.

Cuando publiques una versión modificada, cambia `BUILD` en `sw.js`. El Service Worker entrega un conjunto coherente de archivos de la misma versión hasta que se active la actualización.

## 7. Estructura y dónde modificar

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Pantallas, botones, diálogos y orden de carga. |
| `css/styles.css` | Diseño, responsive, animaciones y accesibilidad visual. |
| `js/config.js` | Enemigos, dificultades, mejoras, fórmulas y módulos. |
| `js/storage.js` | Preferencias, récords, historial y validación del taller guardado. |
| `js/audio.js` | Síntesis de música y efectos; volúmenes y mezcla. |
| `js/engine.js` | Combate, oleadas, enemigos, compras y estados. No depende del DOM. |
| `js/renderer.js` | Dibujo Canvas, cámara, partículas y conversión del puntero. |
| `js/platform.js` | Pantalla completa, orientación, Wake Lock, PWA y mando. |
| `js/app.js` | Interfaz, eventos, entradas y bucle principal. |
| `manifest.webmanifest` | Nombre, iconos e instalación. |
| `sw.js` | Caché offline y actualizaciones. |
| `assets/` | Iconos originales SVG y PNG. |
| `server.cjs` | Servidor estático opcional, sin dependencias. |
| `tests/` | Pruebas del motor y del navegador. |

Se mantienen scripts clásicos, en lugar de módulos ES, para permitir abrir el HTML directamente. Comparten el espacio de nombres `window.Nucleo`.

Para inspeccionar durante desarrollo, `Nucleo.app` expone motor, renderizador, audio, plataforma y preferencias. Es solo diagnóstico local. Los récords locales son modificables desde las herramientas del navegador y no deben considerarse resultados verificados para un futuro ranking online.

## 8. Ajustar la dificultad

La vida base aumenta suavemente en las primeras cinco oleadas y más rápido después:

```js
22 * 1.12 ** Math.min(oleada - 1, 4)
   * 1.17 ** Math.max(0, oleada - 5)
```

Después se aplican el multiplicador del tipo de enemigo y de la dificultad. La velocidad tiene un límite; la vida, la cantidad programada y el daño continúan creciendo. La cadencia del jugador tiene un mínimo de 0,075 s por disparo, aproximadamente 13,3 disparos/s.

La composición se decide en `buildQueue()`, con presupuesto `6 + oleada * 2.5`. Los jefes tienen una escolta de presupuesto reducido. El límite de enemigos simultáneos evita saturar el navegador: los restantes esperan en la cola.

El ajuste actual se comprobó con simulaciones, pero todavía requiere partidas humanas para afinar comodidad, variedad y duración. Ninguna prueba automática garantiza que todos los estilos de juego estén equilibrados.

## 9. Música y sonidos

Todo el audio incluido se sintetiza en `js/audio.js`: no hay canciones descargadas, dependencias externas ni archivos faltantes. Hay progresión de acordes, bajo, arpegios y percusión; el jefe usa un ritmo más rápido.

La música no es una grabación profesional. Si deseas una banda sonora grabada en otra versión:

1. Selecciona bucles con permisos de uso adecuados para menú, combate y jefe.
2. Guarda los archivos en una nueva carpeta `assets/audio/`.
3. Añade carga y decodificación con Web Audio en `AudioEngine`; no basta con copiar un MP3 a la carpeta actual.
4. Conecta las pistas al bus `music` y los efectos al bus `sfx`, para conservar los ajustes de volumen.
5. Gestiona el cambio de fase y la pausa desde `setMood()`.
6. Añade los archivos al listado `FILES` de `sw.js`, cambia `BUILD` y documenta las licencias.

Para efectos, los paquetes Sci-fi Sounds e Interface Sounds de Kenney son posibles fuentes futuras. No se incluyen ni descargan en esta entrega.

## 10. Pruebas

Pruebas de motor sin instalar nada adicional si tienes Node:

```bash
node tests/engine.test.cjs
```

Pruebas de navegador opcionales, solo para desarrollo:

```bash
npm install
npx playwright install chromium
npm run test:browser
```

Estas últimas crean un servidor temporal local y generan capturas en `test-results`. No añaden dependencias al funcionamiento del juego.

Lee `VERIFICACION.md` para conocer el alcance exacto de lo probado y lo pendiente de comprobar en dispositivos físicos.

## 11. Probar en tu celular

Para una prueba en tu red local, ejecuta `node server.cjs` en la computadora y abre en el celular `http://IP-DE-TU-PC:3000`, usando la IP local que muestra `ipconfig`. Ambos deben estar en la misma red y el firewall debe permitir el servidor.

El combate y responsive pueden probarse por HTTP en la red local. Algunas capacidades como PWA y Wake Lock requieren HTTPS o un origen reconocido como seguro; una IP local HTTP no equivale a `localhost` del propio dispositivo.

Comprueba sonido, giro, controles con dos dedos y pantalla completa en tu teléfono real antes de publicar.

## 12. Próxima versión propuesta

1. Afinar el balance con partidas reales, especialmente desde la oleada 15.
2. Incorporar dos variantes nuevas de jefe con patrones claramente distintos.
3. Añadir desafío diario con semilla reproducible, separado del modo infinito.
4. Incorporar logros, estadísticas por arma y desbloqueos cosméticos.
5. Preparar banda sonora grabada y efectos personalizados con sus licencias.
6. Agregar, cuando lo decidas, ranking online y guardado entre dispositivos con validación de servidor.

Quedan fuera de esta versión multijugador, monetización, cuentas, Supabase, antitrampas de servidor y funciones online. Conviene incorporarlas cuando el combate y el balance estén consolidados.

## 13. Compartir el juego

Para enviarlo a tu equipo, comparte la carpeta o el ZIP completo. No hay que generar `dist`: este proyecto ya es estático.

Si más adelante lo publicas en un hosting estático, la carpeta de publicación es la que contiene `index.html`. Se incluye un `netlify.toml` opcional; no se ha publicado ninguna web con esta entrega. En una conexión HTTPS compatible estarán disponibles más funciones de plataforma que al abrir el archivo directamente.
