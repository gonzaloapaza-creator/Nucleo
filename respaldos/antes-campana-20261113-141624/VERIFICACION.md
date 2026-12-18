# Verificación de NÚCLEO · Horizonte v4

## Pruebas realizadas

Se ejecutaron 17 pruebas automáticas del motor con Node.js:

1. Inicio, primera oleada y transición al taller.
2. Pausa: enemigos, recarga y tiempo permanecen congelados.
3. Compras bloqueadas, descuento de créditos y reparación proporcional.
4. Alcance, empuje, recarga e intercepción del pulso.
5. Tirador: detención y ataque a distancia.
6. Protección del tanque y ausencia de protección circular entre tanques.
7. División en fragmentos y recompensa única.
8. Curación de aliados por soporte.
9. Cambio de fase y permanencia del jefe.
10. Elección de módulo y recuperación desde el taller guardado.
11. Escudo de emergencia y recarga.
12. Perforación, cadena, congelación y satélite.
13. Derrota, récord separado e historial.
14. Rechazo de guardados corruptos y saneamiento de preferencias.
15. Crecimiento de dificultad y topes de velocidad/cadencia.
16. Composición de 100 oleadas y límite de enemigos simultáneos.
17. Consistencia de la simulación con bucles de 30, 60 y 144 FPS.

Se ejecutó también la batería `tests/browser.test.cjs` en Chromium sin interfaz visible, con 16 grupos de comprobaciones:

- Inicio sin excepciones JavaScript.
- Pausa, apertura/cierre de ajustes y reanudación explícita.
- Compra, guardado y recuperación después de recargar.
- Apuntado manual con ratón.
- Elección de módulo tras jefe.
- Resultados, historial y eliminación de la partida guardada al perder.
- Entrada y salida de pantalla completa.
- Seis tamaños de viewport: 390 × 844, 844 × 390, 360 × 640, 640 × 360, 768 × 1024 y 320 × 568.
- En cada tamaño: zona de aparición completa, controles dentro de pantalla, joystick, pulso con un segundo toque, opción para zurdos y acceso al taller.
- Pausa al cambiar entre vertical y horizontal.
- Instalación del Service Worker, recarga sin conexión y comienzo del combate offline.
- Ausencia de excepciones de ejecución en las pantallas recorridas.

Se revisaron capturas del inicio, combate, controles móviles, taller y resultados. Se corrigieron el espacio del título móvil del taller y la permanencia de avisos de combate al cambiar de pantalla.

Se confirmó también el inicio del combate abriendo directamente `index.html` mediante `file://`, con AudioContext activo y sin excepciones JavaScript.

Se comprobaron además los identificadores HTML, referencias de archivos e iconos del manifest. No faltan recursos necesarios para jugar.

## Comprobación del balance

Se ejecutaron simulaciones con una estrategia sencilla: invertir en potencia/cadencia, reparar con poca vida, elegir módulos y activar el pulso cuando se acumulan amenazas. Se ajustaron la vida de enemigos, los grupos de aparición y los ataques del jefe para evitar que la defensa automática eliminara indefinidamente todas las oleadas sin recibir daño.

Con una semilla y esa estrategia, la simulación llegó aproximadamente a la oleada 30 en Relax/Normal y 25 en Intenso antes de perder. Es una comprobación técnica, no una duración garantizada ni una evaluación de todos los estilos de juego. Comprar blindaje, elegir otros módulos o intervenir manualmente cambia el resultado.

## Límites de estas pruebas

- La emulación de tamaño y toques no reemplaza un teléfono físico.
- No se confirmó el bloqueo de orientación en cada versión de Android, Safari o iOS.
- No se probó con un mando físico. Se implementó el mapeo estándar del navegador.
- La disponibilidad de Wake Lock y del aviso de instalación depende del navegador, origen y dispositivo.
- La música se genera mediante Web Audio; la mezcla final debe escucharse en tus altavoces/auriculares para ajustar el volumen a tu gusto.
- No se realizaron pruebas de antitrampas porque los datos son locales y no hay ranking online.

## Revisión breve en tu equipo

1. Abre con Live Server e inicia una partida.
2. Cambia entre Auto y Manual; prueba el pulso.
3. Pausa, abre Ajustes, cierra y verifica que siga en pausa.
4. Termina una oleada, compra y recarga: Continuar debe recuperar el taller.
5. En celular prueba joystick + pulso con dos dedos.
6. Gira el celular durante el combate: debe pausarse y conservar el estado.
7. Activa y sal de pantalla completa, también desde la pausa.
8. Escucha menú, combate y jefe con distintos volúmenes.
9. Si deseas probar offline en localhost, usa `?offline=1` después de cargar los archivos.
10. Juega varias partidas para decidir los ajustes de dificultad de la siguiente versión.

## Edición renovada (2026-11-09)

Comprobado con Node 26 y Microsoft Edge (Playwright, Chromium headless):

- `node tests/engine.test.cjs`: 17 pruebas de lógica en verde (motor sin cambios de balance; solo se añadieron datos a los eventos `hit`, `damage`, `shield`, `enemyShot`, `spawn`, `crash`, `pulse`).
- `tests/browser.test.cjs`: 17 grupos en verde: inicio, tutorial, pausa real y ajustes sin reanudación accidental, compra y recuperación tras recargar, mira manual con ratón, módulo tras jefe, resultados/historial/borrado de checkpoint, pantalla completa, controles táctiles y taller en 390×844, 844×390, 360×640, 640×360, 768×1024 y 320×568, pausa al girar, recarga offline con Service Worker, sin excepciones.
- `tests/shots.cjs`: inicio, tutorial, combate, pausa, taller, derrota, ajustes y ayuda en 1366×768, 1920×1080, 1280×720, 1024×768, 844×390 y 390×844 sin errores de consola.

No comprobado en esta sesión: dispositivos físicos (audio real, mando, Wake Lock), medición de FPS en portátil real.
