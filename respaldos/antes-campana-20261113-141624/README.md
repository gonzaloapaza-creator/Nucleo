# NÚCLEO · Defensa del reactor (edición renovada)

Juego de defensa del núcleo frente a oleadas de máquinas. HTML, CSS y JavaScript sin dependencias: se juega abriendo `index.html` directamente (doble clic, `file://`) o con cualquier servidor estático (`node server.cjs` → http://localhost:3000, o Live Server).

## Novedades de esta edición

- Dirección artística industrial: paleta nueva (fondo `#080D16`, energía `#46C7FF`, acentos `#FFAD52`, peligro `#FF526B`, tecnología `#A493FF`), iconos vectoriales propios, sin emojis.
- Escenario con profundidad: placas de suelo, conductos hacia el reactor, maquinaria perimetral, franja de seguridad, lámparas de alerta que cambian con jefes y oleadas, partículas ambientales, huellas de impacto con límite. El fondo se cachea en un canvas fuera de pantalla.
- Reactor rediseñado: base con anclajes, anillos mecánicos contrarrotantes, cámara de energía pulsante, conductos luminosos, torreta con retroceso y fogonazo, arco de integridad, grietas/chispas/humo proporcionales al daño, impactos localizados, escudo con reacción en el punto de impacto y destrucción final.
- Enemigos mecánicos diferenciados: dron (Explorador), interceptor con toberas (Veloz), unidad blindada con orugas y emisor (Tanque), artillería trípode con cañón y aviso (Tirador), cápsula con costura (Divisor), reparador con antenas giratorias (Soporte), esquirla (Fragmento) y fortaleza hexagonal con tres cañones y testigos de fase (Centinela).
- Combate expresivo: trazadores, fogonazo, impactos distintos en blindaje/escudo/casco, chispas, fragmentos, humo, explosiones en capas, onda del pulso que coincide con su alcance (210 u), textos flotantes limitados, vibración de cámara leve y desactivable. Sin ralentizaciones ni pausas de impacto: la simulación no cambia.
- Interfaces rehechas: inicio con el reactor como protagonista, HUD compacto (integridad, oleada/amenazas, créditos/puntos, pausa, auto/manual, prioridad, pulso y escudo con recarga), barra de jefe con fases, pausa sobre la escena congelada sin desplazamiento, taller con tarjetas (nivel, coste, valor actual → siguiente, estado disponible/sin créditos/máximo, bloqueo anti doble compra), derrota con estadísticas reales (puntos, oleada, eliminados, tiempo, disparos, daño infligido, centinelas, récord) y historial con eliminados y tiempo.
- Tutorial breve y omisible en la primera partida, reutilizable desde Ayuda. Guía de máquinas con la misma silueta que en combate.
- Audio: bus general, ambiente del reactor, efectos nuevos (impactos, destrucción grande, alertas, compra denegada), atenuación al pausar y al ocultar la pestaña. Todo sintetizado localmente.
- Accesibilidad y rendimiento: calidad Automática/Alta/Media/Baja, movimiento reducido (respeta `prefers-reduced-motion`), vibración, destellos, partículas y retícula desactivables, foco visible, control de `devicePixelRatio` por calidad, límites de partículas y textos.

## Controles

| Acción | Escritorio | Táctil | Mando estándar |
|---|---|---|---|
| Apuntar y disparar (manual) | Mantener clic en el campo | Joystick o mantener el dedo | Stick derecho + RT |
| Auto / manual | `A` o botones | Botones | `Y` |
| Marcar objetivo (auto) | Clic sobre el enemigo | Toque | Prioridades |
| Pulso | `Espacio` o botón | Botón (también con segundo dedo) | `A` |
| Pausa | `P` / `Esc` o botón | Botón | `Start` |
| Pantalla completa | `F` o botón | Inicio / pausa | — |

Los atajos no actúan dentro de diálogos ni sobre campos de ajustes; `Espacio` sobre un botón enfocado activa ese botón, no el pulso.

## Ajustes nuevos

Volumen general y ambiente, calidad en cuatro niveles, vibración de cámara, destellos de pantalla, partículas intensas y retícula en modo manual. Se guardan en `localStorage` junto con las preferencias anteriores; las partidas, récords e historial previos se conservan (mismo formato `nucleo-v4-*`).

## Pruebas

```bash
node tests/engine.test.cjs           # 17 pruebas de lógica, sin dependencias
npm install && NUCLEO_BROWSER_PATH="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" node tests/browser.test.cjs
node tests/shots.cjs                 # capturas de inspección (opcional)
```

Consulta `LEEME.md` para la documentación completa del proyecto y `VERIFICACION.md` para el alcance de lo comprobado.
