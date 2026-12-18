# Recursos de NÚCLEO · Última luz

## Código, narrativa y arte

La entrega v5 amplía el proyecto local existente de NÚCLEO. Se mantienen HTML, CSS, JavaScript, Canvas 2D y Web Audio. Los capítulos, conversaciones de AURA, objetivos y composiciones de amenazas están escritos específicamente para esta campaña en `js/campaign.js`.

Reactor, torreta, enemigos, sombras, materiales y efectos: dibujo procedural de `js/renderer.js`, ampliado por `js/presentation.js`. Los cinco escenarios, interferidores, equipo de refrigeración, terminales de control y vista del taller son dibujos locales. No se añadieron fotografías, sprites descargados ni imágenes generadas externas.

Avatar de AURA: formas CSS originales en `css/campaign.css`. Iconos de interfaz: SVG incluidos en `js/config.js`. Iconos de instalación: archivos SVG/PNG existentes en `assets/`.

Tipografía: Bahnschrift, Segoe UI y alternativas del sistema. No se descargan fuentes.

## Audio

Música y efectos: síntesis Web Audio local de `js/audio.js` y secuenciación de `js/presentation.js`. Última luz, Entre circuitos, Protocolo activo, Cerco, Centinela y Amanecer son nombres de arreglos originales de esta entrega; no contienen grabaciones de canciones comerciales.

La voz de AURA usa SpeechSynthesis y una voz española con `localService=true` que proporcione el sistema/navegador. No se distribuye ni se genera un archivo de voz. La voz del sistema conserva sus condiciones de uso propias. Si no existe o falla, el juego utiliza subtítulos y una señal sintetizada.

No se incorporaron grabaciones, bancos de sonidos ni música de terceros.

## Dependencias

Para jugar: ninguna dependencia de ejecución, CDN, API, clave, telemetría o servicio externo.

Para pruebas de desarrollo: Playwright (licencia Apache-2.0), declarado en package.json; las pruebas de esta sesión usaron Microsoft Edge instalado en el equipo. El navegador y sus voces no forman parte de los recursos del juego.

Se conserva la atribución del proyecto base y sus recursos existentes. El respaldo original de esta sesión está en `respaldos/antes-campana-20261113-141624/`.

